// node --test : the matching rules, the numbers of the page, and the race of the queues
// against its exact probability.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  OrderBook, lessonBook, LESSON_ASKS, LESSON_BIDS, quote, averagePrice, walk, costPerShare,
  probUp, probUpLimit, simulateRaces,
  detailedBook, cumulativeDepth, levelReached, depthCostByLevel,
} from './book.mjs';

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} vs ${b}`);

test('the best price first, then the oldest order', () => {
  const b = new OrderBook();
  b.limit('sell', 1002, 100, 'Alice');
  b.limit('sell', 1001, 100, 'Bruno');
  b.limit('sell', 1001, 200, 'Chloé');
  assert.deepEqual(b.market('buy', 150), [
    { price: 1001, qty: 100, with: 'Bruno' }, { price: 1001, qty: 50, with: 'Chloé' },
  ]);
  assert.deepEqual(b.depth('sell'), [[1001, 150], [1002, 100]]);
});

test('a limit order trades up to its price, and what is left waits', () => {
  const b = new OrderBook();
  b.limit('sell', 1001, 150, 's1');
  b.limit('sell', 1002, 100, 's2');
  const trades = b.limit('buy', 1001, 250, 'd');
  assert.equal(trades.reduce((s, t) => s + t.qty, 0), 150);
  assert.deepEqual(b.depth('buy'), [[1001, 100]]);
  assert.deepEqual(b.depth('sell'), [[1002, 100]]);
});

test('a limit order above the ask pays the price of the waiting order', () => {
  const b = new OrderBook();
  b.limit('sell', 1001, 100, 's');
  assert.deepEqual(b.limit('buy', 1010, 100, 'x'), [{ price: 1001, qty: 100, with: 's' }]);
  assert.deepEqual(b.depth('buy'), []);
});

test('levels stay sorted, and a cancelled order leaves', () => {
  const b = new OrderBook();
  for (const p of [998, 1000, 997, 999]) b.limit('buy', p, 10, `b${p}`);
  assert.deepEqual(b.depth('buy').map(l => l[0]), [1000, 999, 998, 997]);
  assert.equal(b.cancel('b999'), true);
  assert.equal(b.cancel('b999'), false);
  assert.deepEqual(b.depth('buy').map(l => l[0]), [1000, 998, 997]);
});

test('cancelling and coming back loses the place in the queue', () => {
  const b = new OrderBook();
  b.limit('buy', 1000, 10, 'first');
  b.limit('buy', 1000, 10, 'second');
  b.cancel('first');
  b.limit('buy', 1000, 10, 'first');
  assert.equal(b.market('sell', 10)[0].with, 'second');
});

test('a market order larger than the book is filled in part', () => {
  const b = new OrderBook();
  b.limit('sell', 1001, 10, 's');
  assert.equal(b.market('buy', 50).reduce((s, t) => s + t.qty, 0), 10);
  assert.deepEqual(b.market('buy', 50), []);
});

test('invalid orders are refused', () => {
  assert.throws(() => new OrderBook().market('achat', 10));
  assert.throws(() => new OrderBook().limit('buy', 1000, 0, 'x'));
});

test('the page: 1000 shares bought at 10.028, sold at 9.978, a round trip of $50', () => {
  const b = lessonBook();
  const buy = averagePrice(b.market('buy', 1000)), sell = averagePrice(b.market('sell', 1000));
  close(buy, 1002.8, 1e-9);
  close(sell, 997.8, 1e-9);
  close((buy - sell) * 1000 / 100, 50, 1e-9);
});

test('walk() gives the same trades as the book itself', () => {
  for (const q of [100, 300, 750, 1000, 3000]) {
    const w = walk(LESSON_ASKS, q), t = lessonBook().market('buy', q);
    assert.deepEqual(w.trades, t.map(({ price, qty }) => ({ price, qty })));
    assert.equal(w.filled, q);
    close(w.average, averagePrice(t), 1e-12);
  }
});

test('the page: the quote, and the cost split in half-spread and depth', () => {
  assert.deepEqual(quote(LESSON_BIDS, LESSON_ASKS), { bid: 999, ask: 1001, mid: 1000, spread: 2, weighted: 999.8 });
  const buy = costPerShare('buy', LESSON_BIDS, LESSON_ASKS, 1000);
  close(buy.total, 2.8, 1e-9); assert.equal(buy.halfSpread, 1); close(buy.depth, 1.8, 1e-9);
  close(costPerShare('sell', LESSON_BIDS, LESSON_ASKS, 1000).total, 2.2, 1e-9);
});

test('the detailed book has the levels of the lesson, order by order', () => {
  const b = detailedBook();
  assert.deepEqual(b.depth('sell'), LESSON_ASKS);
  assert.deepEqual(b.depth('buy'), LESSON_BIDS);
  assert.deepEqual(b.queues('sell')[0], [1001, [100, 200]]);
});

test('the page: cumulative depth and the level reached', () => {
  assert.deepEqual(cumulativeDepth(LESSON_ASKS), [300, 500, 900, 1500, 3000]);
  assert.deepEqual(cumulativeDepth(LESSON_BIDS), [200, 600, 1100, 1900, 3000]);
  assert.deepEqual([300, 301, 1000, 3000, 3001].map(q => levelReached(LESSON_ASKS, q)), [1, 2, 4, 5, Infinity]);
});

test('the page: the cost of depth, level by level, adds up to average - best price', () => {
  const parts = depthCostByLevel(LESSON_ASKS, 1000);
  [0.7, 1, 0.1].forEach((x, i) => close(parts[i], x, 1e-12));
  for (const levels of [LESSON_ASKS, LESSON_BIDS]) for (const q of [50, 200, 700, 1500, 3000]) {
    const sum = depthCostByLevel(levels, q).reduce((a, b) => a + b, 0);
    close(sum, Math.abs(walk(levels, q).average - levels[0][0]), 1e-9, `Q = ${q}`);
  }
});

test('the page and exercise 2: orders create and remove levels', () => {
  const b = detailedBook();
  b.limit('sell', 1000, 100, 'new');
  assert.deepEqual(b.depth('sell')[0], [1000, 100]);
  b.market('buy', 400);
  assert.deepEqual(b.depth('sell')[0], [1002, 200]);
  const c = detailedBook();
  c.limit('buy', 1000, 100, 'x');
  c.limit('sell', 1003, 300, 'y');
  assert.equal(quote(c.depth('buy'), c.depth('sell')).mid, 1000.5);
  assert.equal(c.depth('sell').findIndex(l => l[0] === 1004) + 1, 4);
  assert.equal(levelReached(c.depth('sell'), 1000), 4);
});

test('exercise 1: selling 700 shares', () => {
  close(walk(LESSON_BIDS, 700).average, 998.1428571, 1e-6);
});

test('exercise 4: q shares every tick, an order of k q shares pays (k - 1)/2 ticks above the ask', () => {
  const levels = Array.from({ length: 20 }, (_, i) => [1001 + i, 100]);
  for (const k of [1, 2, 7, 20]) close(walk(levels, 100 * k).average, 1001 + (k - 1) / 2, 1e-9);
});

test('probUp is 1 and 0 on the edges, and the mean of its four neighbours inside', () => {
  for (let n = 1; n <= 8; n++) for (let p = 1; p <= 8; p++) {
    const mean = (probUp(n + 1, p) + probUp(n - 1, p) + probUp(n, p + 1) + probUp(n, p - 1)) / 4;
    close(probUp(n, p), mean, 1e-5, `(${n}, ${p})`);
  }
});

test('the two queues play symmetric parts: P(n, p) + P(p, n) = 1', () => {
  for (const [n, p] of [[1, 1], [8, 2], [3, 7]]) close(probUp(n, p) + probUp(p, n), 1, 1e-5);
  for (const [n, p] of [[1, 1], [8, 2], [3, 7]]) close(probUpLimit(n, p) + probUpLimit(p, n), 1, 1e-14);
});

test('the arctangent is the limit for long queues', () => {
  const gap = k => Math.abs(probUp(8 * k, 2 * k, 40000) - probUpLimit(8, 2));
  assert.ok(gap(1) < 1e-3);
  assert.ok(gap(4) < gap(1) / 8);
});

test('the page: 8 orders against 2', () => {
  close(probUp(8, 2), 0.843, 5e-4);
  close(probUpLimit(8, 2), 0.844, 5e-4);
});

test('the simulation agrees with the exact probability', () => {
  const races = 20000;
  for (const [n, p] of [[1, 1], [6, 4], [2, 8]]) {
    const sim = simulateRaces({ n, p, races }), th = probUp(n, p);
    close(sim.probUp, th, 4 * Math.sqrt(th * (1 - th) / races), `(${n}, ${p})`);
    assert.ok(sim.dropped < 20);
  }
});
