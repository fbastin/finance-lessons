import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MRG32k3a } from './random.mjs';
import { normalCdf } from './normal.mjs';

test('MRG32k3a gives the first draws of RngStreams', () => {
  const g = new MRG32k3a();
  assert.equal(g.uniform(), 0.12701112204657714);
  assert.equal(g.uniform(), 0.3185275653967945);
});

test('Box–Muller normals have mean 0 and variance 1', () => {
  const g = new MRG32k3a(), n = 200000;
  let s = 0, s2 = 0;
  for (let i = 0; i < n; i++) { const z = g.normal(); s += z; s2 += z * z; }
  assert.ok(Math.abs(s / n) < 4 / Math.sqrt(n));
  assert.ok(Math.abs(s2 / n - 1) < 4 * Math.sqrt(2 / n));
});

test('normalCdf', () => {
  assert.ok(Math.abs(normalCdf(0) - 0.5) < 1e-16);
  assert.ok(Math.abs(normalCdf(1.959963984540054) - 0.975) < 1e-15);
  assert.ok(Math.abs(normalCdf(-3) - 0.0013498980316300946) < 1e-15);
  assert.ok(Math.abs(normalCdf(1) + normalCdf(-1) - 1) < 1e-15);
});
