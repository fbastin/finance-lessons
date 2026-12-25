// A book in motion: orders that arrive at random, without any strategy.
// Lesson 03, section 7. A simple version of the models of Smith, Farmer, Gillemot and
// Krishnamurthy (2003) and of Cont, Stoikov and Talreja (2010).
//
// Every order is for 100 shares. Times are in seconds, prices in cents. On each side:
// - limit orders arrive at rate `limit` at each of the `reach` prices nearest to the best
//   opposite price: buys at ask - 1, ..., ask - reach, sells at bid + 1, ..., bid + reach;
// - market orders arrive at rate `market`;
// - each waiting order is cancelled at rate `cancel`.
// All these events are independent Poisson processes: the time to the next event is
// exponential, and its type is drawn in proportion to the rates.

import { MRG32k3a } from '../../lib/random.mjs';
import { OrderBook } from './book.mjs';

export const SIZE = 100;
export const DEFAULT_RATES = { limit: 1, market: 4, cancel: 0.2, reach: 10 };

export class RandomFlow {
  constructor({ rates = {}, seed, start = 1000 } = {}) {
    this.rates = { ...DEFAULT_RATES, ...rates };
    this.rng = new MRG32k3a(seed);
    this.book = new OrderBook();
    this.time = 0;
    this.nextId = 1;
    this.waiting = 0;                      // the number of orders in the book
    this.lastBid = start - 1;              // used when a side of the book is empty
    this.lastAsk = start + 1;
    for (let d = 1; d <= this.rates.reach; d++) {   // the opening: some orders at each price
      for (let i = 0; i < 3; i++) { this.#rest('buy', start - d); this.#rest('sell', start + d); }
    }
    this.resetAverages();
  }

  get bid() { return this.book.bids[0]?.price ?? this.lastBid; }
  get ask() { return this.book.asks[0]?.price ?? this.lastAsk; }
  get mid() { return (this.bid + this.ask) / 2; }

  // Averages over time since the last reset: the spread and the number of waiting orders.
  resetAverages() { this.sums = { time: 0, spread: 0, waiting: 0 }; }
  get averages() {
    const { time, spread, waiting } = this.sums;
    return { time, spread: spread / time, waiting: waiting / time };
  }

  // Plays the next event and returns it: { type, side, price }.
  step() {
    const { limit, market, cancel, reach } = this.rates;
    const rLimit = 2 * limit * reach, rMarket = 2 * market, rCancel = cancel * this.waiting;
    const total = rLimit + rMarket + rCancel;
    const dt = -Math.log(this.rng.uniform()) / total;
    this.sums.time += dt;
    this.sums.spread += dt * (this.ask - this.bid);
    this.sums.waiting += dt * this.waiting;
    this.time += dt;

    const u = this.rng.uniform() * total;
    let event;
    if (u < rLimit) {
      const side = this.rng.uniform() < 0.5 ? 'buy' : 'sell';
      const d = 1 + Math.floor(this.rng.uniform() * reach);
      const price = side === 'buy' ? this.ask - d : this.bid + d;
      this.#rest(side, price);
      event = { type: 'limit', side, price };
    } else if (u < rLimit + rMarket) {
      const side = this.rng.uniform() < 0.5 ? 'buy' : 'sell';
      event = { type: 'market', side, price: this.market(side, SIZE)[0]?.price };
    } else {
      event = this.#cancelOne();
    }
    this.#remember();
    return event;
  }

  // Plays events until at least `seconds` seconds have passed: the last one can fall a
  // little after the end.
  run(seconds, onEvent = () => {}) {
    const end = this.time + seconds;
    while (this.time < end) onEvent(this.step());
  }

  // A market order from outside the random flow, of any multiple of 100 shares.
  market(side, qty) {
    const trades = this.book.market(side, qty);
    this.waiting -= trades.length;   // every waiting order has the same size: each trade removes one
    this.#remember();
    return trades;
  }

  #rest(side, price) {
    this.book.limit(side, price, SIZE, this.nextId++);
    this.waiting++;
  }

  // Cancels one waiting order, each with the same probability.
  #cancelOne() {
    let k = Math.floor(this.rng.uniform() * this.waiting);
    for (const [side, levels] of [['buy', this.book.bids], ['sell', this.book.asks]]) {
      for (const { price, orders } of levels) {
        if (k < orders.length) {
          this.book.cancel(orders[k].id);
          this.waiting--;
          return { type: 'cancel', side, price };
        }
        k -= orders.length;
      }
    }
  }

  #remember() {
    if (this.book.bids.length) this.lastBid = this.book.bids[0].price;
    if (this.book.asks.length) this.lastAsk = this.book.asks[0].price;
  }
}

// The mean number of waiting orders in the long run. What comes in must go out:
// 2 limit reach = 2 market + cancel N. Exact as long as no market order finds an empty side.
export const meanWaiting = ({ limit, market, cancel, reach }) => 2 * (limit * reach - market) / cancel;
