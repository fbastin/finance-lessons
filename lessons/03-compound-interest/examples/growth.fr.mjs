// 10 000 $ à 6 % par année : intérêt simple et intérêt composé, année par année.
import { simple, compound } from "../interest.mjs";

const P = 10000;     // le capital de départ
const i = 0.06;      // le taux annuel : 0.06 veut dire 6 %
const ans = 30;

const $ = x => x.toLocaleString("fr-CA", { style: "currency", currency: "CAD" }).padStart(14);

console.log("année        simple       composé   intérêts sur intérêts");
for (const t of [0, 1, 2, 3, 5, 10, 20, ans]) {
  const s = simple(P, i, t), c = compound(P, i, t);
  console.log(String(t).padStart(5), $(s), $(c), $(c - s));
}

// L'intérêt de chaque année est celui de l'année précédente, multiplié par 1 + i.
for (const t of [1, 2, 3]) {
  console.log(`Intérêt de l'année ${t} :`, $(compound(P, i, t) - compound(P, i, t - 1)).trim());
}
