import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

// Coach portal housekeeping, called only by pg_cron through pg_net (see the top of
// supabase/migrations/20261222170000_coach_portal_ops.sql for the setup steps).
// Deploy with JWT verification OFF: this function checks the x-cron-secret header itself and
// answers nothing else. No browser calls it, so there is no CORS.
//   {"job":"digest"}   emails today's unfinished homework to each client whose reminder time is now.
//   {"job":"cleanup"}  removes upload files older than 60 days through the Storage API, then
//                      tells the database those files are gone.
// Privacy: nothing here logs an email address, a name or a homework title. Logs are counts and
// status codes only.
// v1 (2026-12-22).

const PORTAL_URL = "https://nathanjsong.com/fitness/portal";
const BUCKET = "coach-uploads";
const EMAIL_BATCH = 100; // Resend's batch endpoint takes up to 100 emails a call.
const FILE_BATCH = 100; // Storage remove() takes up to 1,000 paths; smaller batches fail smaller.
const KEEP_DAYS = 60;
const MAX_FILES_PER_RUN = 500;

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

type Due = { client_id: string; email: string; display_name: string | null; on_date: string; titles: string[] };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

// Constant-time: both sides are hashed first, so neither the length nor the position of the first
// wrong character changes how long the comparison takes.
export async function sameSecret(given: string | null, expected: string | undefined): Promise<boolean> {
  if (!given || !expected) return false;
  const [a, b] = await Promise.all([sha256(given), sha256(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// One line of plain text: no line breaks or control characters from a title or a name.
function line(v: unknown, max: number): string {
  // deno-lint-ignore no-control-regex
  return String(v ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function titlesOf(raw: unknown): string[] {
  return (Array.isArray(raw) ? raw : []).map((t) => line(t, 80)).filter(Boolean);
}

// "Today: 10 push-ups", "Today: 10 push-ups and 1 more", "Today: 10 push-ups and 2 more".
export function subjectFor(titles: string[]): string {
  const rest = titles.length - 1;
  return "Today: " + titles[0] + (rest > 0 ? ` and ${rest} more` : "");
}

// Plain text, first person, from Nathan. It says what is set for today and where to check it off.
// No streak talk, no guilt, no countdowns: a reminder the client asked for, and how to stop it.
export function bodyFor(name: string | null, titles: string[]): string {
  const who = line(name, 60);
  const hello = who && who !== "New client" ? `Hi ${who},` : "Hi,";
  const what = titles.length === 1
    ? "Here is what I set for you today:"
    : `Here are the ${titles.length} things I set for you today:`;
  return [
    hello,
    "",
    what,
    "",
    ...titles.map((t) => "- " + t),
    "",
    "Check each one off in your portal as you finish it. If something needs changing, message me there and I will adjust it.",
    PORTAL_URL,
    "",
    "Nathan",
    "From your head coach",
    "",
    "You are getting this because you set a daily reminder time. To stop it, open the portal, go to Me and clear the reminder time.",
  ].join("\n");
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Sends up to 100 emails in one request. The idempotency key is made from who and which day, so a
// repeat of the same batch inside 24 hours is dropped by Resend instead of being sent twice.
async function sendBatch(key: string, rows: Due[]): Promise<boolean> {
  const from = Deno.env.get("COACH_DIGEST_FROM") ?? Deno.env.get("NOTIFY_FROM") ?? "leads@nathanjsong.com";
  const replyTo = Deno.env.get("COACH_REPLY_TO");
  const payload = rows.map((r) => ({
    from,
    to: [r.email],
    subject: subjectFor(r.titles),
    text: bodyFor(r.display_name, r.titles),
    ...(replyTo ? { reply_to: replyTo } : {}),
  }));
  const idem = "coach-digest/" + hex(await sha256(rows.map((r) => r.client_id + ":" + r.on_date).sort().join(",")));
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": idem },
        body: JSON.stringify(payload),
      });
      if (r.ok) return true;
      console.error("coach-digest: resend answered", r.status);
      if (r.status !== 429 && r.status < 500) return false;
      const wait = Math.min(Math.max(Number(r.headers.get("retry-after")) || 1, 1), 5);
      await new Promise((done) => setTimeout(done, wait * 1000));
    } catch (_) {
      console.error("coach-digest: resend could not be reached");
    }
  }
  return false;
}

async function digest() {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return json({ sent: 0, reason: "no email key" });

  const { data, error } = await supabase.rpc("coach_digest_due");
  if (error) {
    console.error("coach-digest: coach_digest_due failed", error.code);
    return json({ sent: 0, reason: "db" }, 500);
  }
  const rows: Due[] = (Array.isArray(data) ? data : [])
    .map((r: Record<string, unknown>) => ({
      client_id: String(r.client_id), email: String(r.email ?? ""), on_date: String(r.on_date),
      display_name: typeof r.display_name === "string" ? r.display_name : null, titles: titlesOf(r.titles),
    }))
    .filter((r) => r.email.includes("@") && r.titles.length > 0);

  let sent = 0, failed = 0, unmarked = 0;
  for (let i = 0; i < rows.length; i += EMAIL_BATCH) {
    const chunk = rows.slice(i, i + EMAIL_BATCH);
    if (!(await sendBatch(key, chunk))) { failed += chunk.length; continue; }
    sent += chunk.length;
    // Record each send. If a mark fails the email has still gone; the next 15-minute window is a
    // different one, so it is not sent again, but say so in the counts.
    const marks = await Promise.all(chunk.map((r) =>
      supabase.rpc("coach_digest_mark", { p_client: r.client_id, p_date: r.on_date })));
    unmarked += marks.filter((m) => m.error).length;
  }
  if (unmarked) console.error("coach-digest: sends not recorded", unmarked);
  return json({ due: rows.length, sent, failed, unmarked });
}

async function cleanup() {
  const { data, error } = await supabase.rpc("coach_uploads_expired", { p_days: KEEP_DAYS, p_limit: MAX_FILES_PER_RUN });
  if (error) {
    console.error("coach-digest: coach_uploads_expired failed", error.code);
    return json({ removed: 0, reason: "db" }, 500);
  }
  const paths: string[] = (Array.isArray(data) ? data : [])
    .map((r: Record<string, unknown>) => r.storage_path)
    .filter((p: unknown): p is string => typeof p === "string" && p.length > 0);

  let removed = 0, forgotten = 0, failed = 0;
  for (let i = 0; i < paths.length; i += FILE_BATCH) {
    const chunk = paths.slice(i, i + FILE_BATCH);
    // Through the Storage API, never by SQL: a SQL delete would leave the file in the bucket.
    const gone = await supabase.storage.from(BUCKET).remove(chunk);
    if (gone.error) { failed += chunk.length; console.error("coach-digest: storage remove failed"); continue; }
    removed += gone.data?.length ?? 0;
    // The database keeps the row (with a deleted-file mark) and only for files that really are gone.
    const forgot = await supabase.rpc("coach_uploads_forget", { paths: chunk });
    if (forgot.error) { console.error("coach-digest: coach_uploads_forget failed", forgot.error.code); continue; }
    forgotten += typeof forgot.data === "number" ? forgot.data : 0;
  }
  return json({ expired: paths.length, removed, forgotten, failed, more: paths.length === MAX_FILES_PER_RUN });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!(await sameSecret(req.headers.get("x-cron-secret"), Deno.env.get("CRON_SECRET")))) {
    return json({ error: "unauthorized" }, 401);
  }
  let job: unknown;
  try { job = (await req.json())?.job; } catch (_) { return json({ error: "bad_json" }, 400); }
  try {
    if (job === "digest") return await digest();
    if (job === "cleanup") return await cleanup();
  } catch (_) {
    console.error("coach-digest: job failed");
    return json({ error: "server" }, 500);
  }
  return json({ error: "unknown_job" }, 400);
});
