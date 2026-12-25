// The same book, seen with three degrees of detail, then two orders that change its levels.
import { detailedBook, cumulativeDepth, levelReached } from "../book.mjs";

const book = detailedBook();   // prices are in cents

console.log("Level 1, the best price on each side [price, quantity]");
console.log("  bid", book.depth("buy")[0], " ask", book.depth("sell")[0]);
console.log("Level 2, the total quantity at each price");
console.log("  ask", book.depth("sell"));
console.log("Level 3, every order, in the order of the queue");
console.log("  ask", book.queues("sell"));

const asks = book.depth("sell");
console.log("Cumulative depth of the asks:", cumulativeDepth(asks));
for (const Q of [300, 301, 1000]) {
  console.log(`Buying ${Q} shares reaches level ${levelReached(asks, Q)}`);
}

// A seller steps inside the spread, which creates a new first level.
book.limit("sell", 1000, 100, "new");
console.log("After a sell order at $10.00:", book.depth("sell").slice(0, 3));
// Buying 400 shares empties the first two levels: they disappear.
book.market("buy", 400);
console.log("After buying 400 shares:     ", book.depth("sell").slice(0, 3));
