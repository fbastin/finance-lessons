// node --test : every example of every lesson runs in Node without error, prints something,
// and exists in both languages (name.fr.mjs and name.en.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lessons = readdirSync(join(root, 'lessons'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);

for (const lesson of lessons) {
  const dir = join(root, 'lessons', lesson, 'examples');
  if (!existsSync(dir)) continue;
  const files = readdirSync(dir).filter(f => f.endsWith('.mjs'));
  for (const f of files) {
    test(`${lesson}/examples/${f} runs`, () => {
      const out = execFileSync(process.execPath, [join(dir, f)], { encoding: 'utf8', timeout: 60000 });
      assert.ok(out.trim().length > 0, 'no output');
    });
    const m = f.match(/^(.*)\.(fr|en)\.mjs$/);
    test(`${lesson}/examples/${f} has its other language`, () => {
      assert.ok(m, 'an example is named name.fr.mjs or name.en.mjs');
      assert.ok(files.includes(`${m[1]}.${m[2] === 'fr' ? 'en' : 'fr'}.mjs`));
    });
  }
}
