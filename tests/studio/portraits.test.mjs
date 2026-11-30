import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// A portrait loads as an <img>, where one stray closing tag blanks the whole drawing (inline it still renders, so
// the mistake hides). Check every tag is balanced, the contract class is on the root, and the file is not huge.
const DIR = new URL('../../assets/studio/agents/', import.meta.url);
const files = readdirSync(DIR).filter((f) => f.endsWith('.svg'));

for (const f of files) {
  test('portrait ' + f + ' is well formed', () => {
    const id = f.replace('.svg', '');
    const src = readFileSync(new URL(f, DIR), 'utf8').replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');
    const stack = [];
    for (const m of src.matchAll(/<(\/?)([a-zA-Z][\w:-]*)[^>]*?(\/?)>/g)) {
      const [, close, name, self] = m;
      if (self) continue;
      if (close) assert.equal(stack.pop(), name, f + ': </' + name + '> does not close the open tag');
      else stack.push(name);
    }
    assert.equal(stack.length, 0, f + ': unclosed ' + stack.join(', '));
    assert.match(src, new RegExp('^<svg[^>]*class="agp agp-' + id + '"'), f + ': root needs class "agp agp-' + id + '"');
    assert.ok(readFileSync(new URL(f, DIR)).length < 32000, f + ': over the size budget');
  });
}
