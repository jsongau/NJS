// Coach portal: the one door to data. Every screen talks only to the object createData() resolves to
// (docs/coach-portal-data-contract.md). Two adapters implement it: data-demo.js (a made-up client, in memory) and
// data-supabase.js (the real tables). Screens never import either of them.
//
//   const data = await createData();        the demo when ?demo=1 or PORTAL_LIVE is false; otherwise live
//   const data = await createData('demo');  or name the adapter
//
// The adapter also carries `mode` ('demo' or 'supabase') and, when the live adapter could not start, `fallback`
// (the reason, for the console). While `mode` is 'demo' the page must show the Preview ribbon.
import { PortalError } from './errors.js';
import { PORTAL_LIVE } from './portal-config.js';
export { PortalError };

export const wantsDemo = () => { try { return new URLSearchParams(location.search).get('demo') === '1'; } catch { return false; } };

async function demo(fallback) {
  const { createDemoData } = await import('./data-demo.js');
  const adapter = createDemoData();
  adapter.mode = 'demo';
  if (fallback) adapter.fallback = fallback;
  return adapter;
}

export async function createData(mode) {
  const pick = mode || (wantsDemo() || !PORTAL_LIVE ? 'demo' : 'supabase');
  if (pick === 'demo') return demo();
  try {
    const mod = await import('./data-supabase.js');
    const adapter = await mod.createSupabaseData();
    if (!adapter) throw new PortalError('unknown', 'The live portal is not set up.');
    adapter.mode = 'supabase';
    return adapter;
  } catch (err) {
    // No live adapter, or no key in portal-config.js yet: run the preview, and say so with the ribbon.
    return demo(err);
  }
}
