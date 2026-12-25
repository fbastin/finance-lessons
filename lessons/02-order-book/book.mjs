// A limit order book: orders that wait, orders that trade, and what a trade costs.
// Lesson 02, "Limit order book". Every function works in Node and in the
// browser. Prices are integers, in cents (1001 means $10.01): sums of cents are exact, sums
// of 0.01 are not. Quantities are numbers of shares.

import { MRG32k3a } from '../../lib/random.mjs';

// ---------- the book ----------

// Two lists of price levels, the best price first: bids (orders to buy) from the highest
// price down, asks (orders to sell) from the lowest price up. In a level, the orders wait
// in the order they arrived: price priority, then time priority.
export class OrderBook {
  constructor() {
    this.bids = [];   // [{ price, orders: [{ id, qty }] }]
    this.asks = [];
  }

  // An order to 'buy' or 'sell' qty shares at `price` or better. It first trades with the
  // orders already there; what is left waits in the book. Returns the trades.
  limit(side, price, qty, id) {
    checkOrder(side, qty);
    const { trades, left } = this.#match(side, qty, side === 'buy' ? p => p <= price : p => p >= price);
    if (left > 0) this.#rest(side, price, left, id);
    return trades;
  }

  // An order to 'buy' or 'sell' qty shares at once, at the best prices available.
  // What the book cannot fill is dropped.
  market(side, qty) {
    checkOrder(side, qty);
    return this.#match(side, qty, () => true).trades;
  }

  // Removes a waiting order. Returns true if it was there.
  cancel(id) {
    for (const levels of [this.bids, this.asks]) {
      for (let i = 0; i < levels.length; i++) {
        const j = levels[i].orders.findIndex(o => o.id === id);
        if (j < 0) continue;
        levels[i].orders.splice(j, 1);
        if (levels[i].orders.length === 0) levels.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  // One side of the book as [[price, total quantity], ...], the best price first.
  depth(side) {
    const levels = side === 'buy' ? this.bids : this.asks;
    return levels.map(l => [l.price, l.orders.reduce((s, o) => s + o.qty, 0)]);
  }

  // One side of the book, order by order: [[price, [quantity, ...]], ...]. In a level, the
  // quantities are in the order of the queue.
  queues(side) {
    const levels = side === 'buy' ? this.bids : this.asks;
    return levels.map(l => [l.price, l.orders.map(o => o.qty)]);
  }

  // Trades against the other side, the best level first and the oldest order first.
  // A trade takes the price of the order that was waiting.
  #match(side, qty, accepts) {
    const levels = side === 'buy' ? this.asks : this.bids;
    const trades = [];
    let left = qty;
    while (left > 0 && levels.length > 0 && accepts(levels[0].price)) {
      const { price, orders } = levels[0];
      const q = Math.min(left, orders[0].qty);
      trades.push({ price, qty: q, with: orders[0].id });
      left -= q;
      orders[0].qty -= q;
      if (orders[0].qty === 0) orders.shift();
      if (orders.length === 0) levels.shift();
    }
    return { trades, left };
  }

  #rest(side, price, qty, id) {
    const levels = side === 'buy' ? this.bids : this.asks;
    let i = levels.findIndex(l => (side === 'buy' ? l.price <= price : l.price >= price));
    if (i < 0) i = levels.length;
    if (levels[i]?.price !== price) levels.splice(i, 0, { price, orders: [] });
    levels[i].orders.push({ id, qty });
  }
}

function checkOrder(side, qty) {
  if (side !== 'buy' && side !== 'sell') throw new Error(`the side is 'buy' or 'sell', not ${side}`);
  if (!(qty > 0)) throw new Error('the quantity must be positive');
}

// The book of the lesson, as depths: [price in cents, shares].
export const LESSON_ASKS = [[1001, 300], [1002, 200], [1004, 400], [1005, 600], [1006, 1500]];
export const LESSON_BIDS = [[999, 200], [998, 400], [997, 500], [995, 800], [994, 1100]];

export function lessonBook() {
  const book = new OrderBook();
  LESSON_ASKS.forEach(([p, q], i) => book.limit('sell', p, q, `ask${i + 1}`));
  LESSON_BIDS.forEach(([p, q], i) => book.limit('buy', p, q, `bid${i + 1}`));
  return book;
}

// The same book order by order: the quantities waiting in the queue of each level.
export const ASK_QUEUES = [[1001, [100, 200]], [1002, [200]], [1004, [100, 100, 200]], [1005, [400, 200]], [1006, [500, 1000]]];
export const BID_QUEUES = [[999, [100, 100]], [998, [300, 100]], [997, [200, 300]], [995, [500, 300]], [994, [600, 500]]];

export function detailedBook() {
  const book = new OrderBook();
  ASK_QUEUES.forEach(([p, qs], i) => qs.forEach((q, j) => book.limit('sell', p, q, `ask${i + 1}.${j + 1}`)));
  BID_QUEUES.forEach(([p, qs], i) => qs.forEach((q, j) => book.limit('buy', p, q, `bid${i + 1}.${j + 1}`)));
  return book;
}

// ---------- levels ----------

// The cumulative depth [Q_1, Q_2, ...]: Q_k shares wait on the k best levels.
export function cumulativeDepth(levels) {
  let s = 0;
  return levels.map(([, q]) => (s += q));
}

// The number of the last level that a market order of qty shares reaches, from 1:
// the smallest k with Q_k >= qty. Infinity if the whole book is not enough.
export function levelReached(levels, qty) {
  const k = cumulativeDepth(levels).findIndex(Q => Q >= qty);
  return k < 0 ? Infinity : k + 1;
}

// The cost of depth per share, level by level: passing from level k to level k + 1 costs
// the gap p_(k+1) - p_k on every share still to be filled, Q - Q_k. The sum of the
// returned parts, for an order that the book can fill, is |average price - best price|.
export function depthCostByLevel(levels, qty) {
  const Q = cumulativeDepth(levels), parts = [];
  for (let k = 0; k + 1 < levels.length && qty > Q[k]; k++) {
    parts.push(Math.abs(levels[k + 1][0] - levels[k][0]) * (qty - Q[k]) / qty);
  }
  return parts;
}

// ---------- prices and costs ----------

// The mid-price (a + b) / 2, the spread a - b, and the mid-price weighted by the sizes at
// the best prices, (qb a + qa b) / (qb + qa): a long bid queue pushes it towards the ask.
export function quote(bids, asks) {
  const [b, qb] = bids[0], [a, qa] = asks[0];
  return { bid: b, ask: a, mid: (a + b) / 2, spread: a - b, weighted: (qb * a + qa * b) / (qb + qa) };
}

// The average price of a list of trades: sum(p q) / sum(q).
export function averagePrice(trades) {
  let cost = 0, qty = 0;
  for (const t of trades) { cost += t.price * t.qty; qty += t.qty; }
  return cost / qty;
}

// What a market order of qty shares would do to one side of the book, without touching it:
// the quantity taken at each level and the average price.
export function walk(levels, qty) {
  const trades = [];
  let left = qty;
  for (const [price, q] of levels) {
    if (left <= 0) break;
    const take = Math.min(left, q);
    trades.push({ price, qty: take });
    left -= take;
  }
  return { trades, filled: qty - left, average: averagePrice(trades), last: trades.at(-1)?.price };
}

// The cost per share of a market order against the mid-price, in two parts:
// the half-spread, paid by any order, and the depth, paid by orders larger than the best level.
export function costPerShare(side, bids, asks, qty) {
  const { mid, spread } = quote(bids, asks);
  const { average } = walk(side === 'buy' ? asks : bids, qty);
  const total = side === 'buy' ? average - mid : mid - average;
  return { total, halfSpread: spread / 2, depth: total - spread / 2 };
}

// ---------- the race of the two queues ----------
//
// The best bid queue holds n orders and the best ask queue p orders, all of the same size.
// At each step, one of four events, each with probability 1/4: a queue gains an order or
// loses one. The price goes up if the ask queue empties first, down if the bid queue does.

// The exact probability that the ask queue empties first:
//   (1/pi) * integral over (0, pi) of sin(n t) cot(t/2) L(t)^p dt,
//   L(t) = 2 - cos t - sqrt((2 - cos t)^2 - 1).
// It is 1 for p = 0, 0 for n = 0, and the average of its four neighbours elsewhere.
// The midpoint rule never evaluates the integrand at t = 0, where cot is infinite.
export function probUp(n, p, points = 4000) {
  if (n === 0 && p === 0) throw new Error('both queues cannot be empty');
  if (n === 0) return 0;
  if (p === 0) return 1;
  let s = 0;
  for (let i = 0; i < points; i++) {
    const t = Math.PI * (i + 0.5) / points;
    const c = 2 - Math.cos(t);
    s += Math.sin(n * t) / Math.tan(t / 2) * (c - Math.sqrt(c * c - 1)) ** p;
  }
  return s / points;
}

// The same probability for long queues: a harmonic function of the quarter plane.
export const probUpLimit = (n, p) => (2 / Math.PI) * Math.atan2(n, p);

// Plays `races` races and returns the share where the ask queue empties first. The length
// of a race has an infinite mean: a race longer than maxSteps is dropped, and counted.
export function simulateRaces({ n, p, races, maxSteps = 1e6, seed }) {
  const rng = new MRG32k3a(seed);
  let up = 0, dropped = 0;
  for (let r = 0; r < races; r++) {
    let bid = n, ask = p, steps = 0;
    while (bid > 0 && ask > 0 && steps < maxSteps) {
      const u = rng.uniform();
      if (u < 0.25) bid++;
      else if (u < 0.5) bid--;
      else if (u < 0.75) ask++;
      else ask--;
      steps++;
    }
    if (ask === 0) up++;
    else if (bid > 0) dropped++;
  }
  return { probUp: up / (races - dropped), dropped };
}
