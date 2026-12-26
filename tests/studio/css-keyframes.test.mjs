// Two @keyframes with one name in the same page: the later one wins everywhere, so an old animation silently starts
// playing the new one's moves. That broke the "Why a fixed day" drawing on 2026-12-25 (the arena reused ar-ring).
// Studio and Fitness pages load studio.css, fitness.css and booker.css together, so a name must be unique across them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const FILES = ['studio.css', 'fitness.css', 'booker.css'];

test('css: every @keyframes name is defined once across the shared stylesheets', () => {
  const seen = new Map(); const twice = [];
  for (const f of FILES) {
    const css = readFileSync(join(ROOT, 'assets/studio', f), 'utf8');
    for (const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
      const line = css.slice(0, m.index).split('\n').length;
      if (seen.has(m[1])) twice.push(m[1] + ' (' + seen.get(m[1]) + ' and ' + f + ':' + line + ')'); else seen.set(m[1], f + ':' + line);
    }
  }
  assert.deepEqual(twice, [], 'rename the newer one: ' + twice.join(', '));
});
