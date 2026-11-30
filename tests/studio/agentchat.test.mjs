import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const FN = read('supabase/functions/agent-chat/index.ts');
const GEN = read('supabase/functions/agent-chat/agents.gen.ts');
const SQL = read('supabase/migrations/20261130160000_agent_chat.sql');
const DATA = JSON.parse(read('partials/studio/agents.json'));

test('agent chat: the function knows every agent the site has', () => {
  for (const id of DATA.order) assert.match(GEN, new RegExp('\\n "' + id + '": \\{'), id);
});

test('agent chat: the key comes from the environment and nothing typed is stored', () => {
  assert.match(FN, /Deno\.env\.get\("ANTHROPIC_API_KEY"\)/);
  assert.doesNotMatch(FN + GEN, /sk-ant-/);
  assert.doesNotMatch(FN, /\.insert\(/, 'the function writes only through the counting rpc');
  assert.doesNotMatch(SQL.replace(/^--.*$/gm, ''), /\b(message|question|content|text)\s+(text|jsonb)\b/i, 'the table holds counts only');
  assert.match(SQL, /enable row level security/);
});

test('agent chat: the model is told the rules the pages promise', () => {
  for (const rule of ['Never state a price', 'Never claim to be a person', 'Do not ask for names']) assert.ok(FN.includes(rule), rule);
});
