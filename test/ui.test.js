import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const pagesDir = join(import.meta.dirname, '..', 'agent', 'pages');
const pages = readdirSync(pagesDir).map((name) => ({
  name,
  source: readFileSync(join(pagesDir, name, 'index.ink'), 'utf8'),
}));

// 户外单绿色屏上，小于 14px 的字基本看不清（官方单色规范正文为 14px）。
test('no text on any page is smaller than 14px', () => {
  for (const { name, source } of pages) {
    const sizes = [...source.matchAll(/font-size:\s*(\d+)px/g)].map((m) => Number(m[1]));
    assert.ok(sizes.length > 0, name);
    for (const size of sizes) assert.ok(size >= 14, `${name} has ${size}px text`);
  }
});

test('the unreviewed-content notice is shown on the home page', () => {
  const home = pages.find((p) => p.name === 'home').source;
  assert.match(home, /unreviewed/);
});
