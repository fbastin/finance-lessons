// node --test : in every page, each language has as many elements as the other, and every
// runnable block points to examples that exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = ['index.html', ...readdirSync(join(root, 'lessons')).map(d => join('lessons', d, 'index.html'))]
  .filter(p => existsSync(join(root, p)));

for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8');
  test(`${page}: as many French as English elements`, () => {
    const body = html.slice(html.indexOf('<body'));
    const fr = (body.match(/ lang="fr"/g) || []).length, en = (body.match(/ lang="en"/g) || []).length;
    assert.equal(fr, en);
  });
  test(`${page}: runnable blocks point to existing examples`, () => {
    for (const [, src] of html.matchAll(/data-src="([^"]+)"/g)) {
      for (const l of ['fr', 'en']) assert.ok(existsSync(join(root, dirname(page), `${src}.${l}.mjs`)), `${src}.${l}.mjs`);
    }
  });
}
