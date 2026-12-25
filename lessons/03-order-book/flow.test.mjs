// node --test : the random order flow keeps its accounts, and its long run agrees with theory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RandomFlow, meanWaiting, DEFAULT_RATES } from './flow.mjs';

const count = f => ['buy', 'sell'].flatMap(s => f.book.queues(s)).reduce((n, [, qs]) => n + qs.length, 0);

test('the number of waiting orders is that of the book, and the bid stays below the ask', () => {
  const f = new RandomFlow();
  for (let i = 0; i < 20000; i++) {
    f.step();
    assert.ok(f.bid < f.ask);
    if (i % 500 === 0) assert.equal(f.waiting, count(f));
  }
  f.market('buy', 1000);
  assert.equal(f.waiting, count(f));
});

test('the same seed gives the same market', () => {
  const run = () => { const f = new RandomFlow({ seed: [1, 2, 3, 4, 5, 6] }); f.run(50); return [f.time, f.bid, f.ask, f.waiting]; };
  assert.deepEqual(run(), run());
});

test('the mean number of waiting orders is 2 (limit reach - market) / cancel', () => {
  assert.equal(meanWaiting(DEFAULT_RATES), 60);
  for (const rates of [{}, { market: 1 }, { cancel: 0.4 }]) {
    const f = new RandomFlow({ rates });
    f.run(100);
    f.resetAverages();
    f.run(5000);
    const th = meanWaiting(f.rates);
    assert.ok(Math.abs(f.averages.waiting / th - 1) < 0.03, `${f.averages.waiting} vs ${th}`);
  }
});

test('the page: the more market orders, the wider the spread', () => {
  const spread = market => { const f = new RandomFlow({ rates: { market } }); f.run(100); f.resetAverages(); f.run(3000); return f.averages.spread; };
  const s = [1, 4, 6].map(spread);
  [1.3, 2.7, 3.7].forEach((x, i) => assert.ok(Math.abs(s[i] - x) < 0.2, `${s[i]} vs ${x}`));
});

test('the page: buying 1000 shares moves the mid-price by about 2 cents', () => {
  let jump = 0, later = 0;
  const n = 1500;
  for (let r = 1; r <= n; r++) {
    const f = new RandomFlow({ seed: [r, 2, 3, 4, 5, 6] });
    f.run(30);
    const before = f.mid;
    f.market('buy', 1000);
    jump += (f.mid - before) / n;
    f.run(10);
    later += (f.mid - before) / n;
  }
  assert.ok(Math.abs(jump - 2) < 0.15, String(jump));
  assert.ok(later > 1.4 && later < 2.1, String(later));
});
