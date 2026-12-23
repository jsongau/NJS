// Coach portal: where the live data lives.
// This repo is PUBLIC. Only the project's publishable key (sb_publishable_..., or the legacy anon key) may ever
// go here: it is safe in a browser because row level security decides what each signed-in person can read.
// Never paste a secret key (sb_secret_...), the service_role key, a database password or an access token.
// While the key is empty the portal runs on the demo data.
export const SUPABASE_URL = 'https://cedunmyttprzgslthuyk.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_3JsLMM8TUkF5G2haa28_6Q_7nPNsgOt';
// The switch. Keep false until the portal database is applied to the live project and the sign-in settings are done
// (docs/coach-portal.md). While false, the page always runs the preview with its ribbon and never calls Supabase.
export const PORTAL_LIVE = false;
