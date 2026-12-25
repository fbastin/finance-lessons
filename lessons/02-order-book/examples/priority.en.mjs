// Three sellers wait in the book. Who sells first?
import { OrderBook } from "../book.mjs";

const dollars = cents => "$" + (cents / 100).toFixed(2);
const book = new OrderBook();

// Prices are in cents: 1001 means $10.01.
book.limit("sell", 1002, 100, "Alice");   // arrives first, but asks for more
book.limit("sell", 1001, 100, "Bruno");
book.limit("sell", 1001, 200, "Chloé");   // same price as Bruno, arrives after him

// A market order to buy 150 shares.
for (const t of book.market("buy", 150)) {
  console.log(`${t.with} sells ${t.qty} shares at ${dollars(t.price)}`);
}
console.log("Sell orders still waiting [price, quantity]:", book.depth("sell"));

// A limit order to buy at $10.01 at most. What is not filled waits.
const trades = book.limit("buy", 1001, 250, "David");
console.log("David buys", trades.reduce((s, t) => s + t.qty, 0), "shares out of 250");
console.log("Buy orders waiting:", book.depth("buy"), " Sell orders waiting:", book.depth("sell"));
