// Buy 1,000 shares with a market order, then sell them back at once.
import { lessonBook, averagePrice, quote } from "../book.mjs";

const Q = 1000;
const book = lessonBook();
const { mid } = quote(book.depth("buy"), book.depth("sell"));
console.log("Mid-price: $" + (mid / 100).toFixed(2));

const buys = book.market("buy", Q);
for (const t of buys) console.log(`  buy ${t.qty} at $${(t.price / 100).toFixed(2)}`);
const sells = book.market("sell", Q);
for (const t of sells) console.log(`  sell ${t.qty} at $${(t.price / 100).toFixed(2)}`);

const pb = averagePrice(buys), ps = averagePrice(sells);
console.log("Average buying price: $" + (pb / 100).toFixed(4));
console.log("Average selling price: $" + (ps / 100).toFixed(4));
console.log("Cost of the round trip: $" + ((pb - ps) * Q / 100).toFixed(2));
