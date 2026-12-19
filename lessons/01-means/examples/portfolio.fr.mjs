// Un portefeuille moitié-moitié de deux actifs, sur une période.
// Les rendements simples se combinent avec les poids ; les log-rendements, non.
const poids = [0.5, 0.5];
const R = [0.40, -0.20];                   // rendements simples des deux actifs
const r = R.map(x => Math.log(1 + x));     // leurs log-rendements

// Le vrai rendement du portefeuille : 1000 $ deviennent 500 × 1,40 + 500 × 0,80.
const Rp = poids[0] * R[0] + poids[1] * R[1];
console.log("Rendement simple du portefeuille :", Rp);
console.log("Vérification, 1000 $ deviennent  :", 500 * 1.40 + 500 * 0.80);

// La moyenne pondérée des log-rendements n'est PAS le log-rendement du portefeuille.
const faux = poids[0] * r[0] + poids[1] * r[1];
console.log("Moyenne pondérée des log-rendements :", faux, "→", Math.exp(faux) - 1);
console.log("Vrai log-rendement du portefeuille  :", Math.log(1 + Rp));
