// The three figures of lesson 01: simple against compound growth, the effective rate as
// compounding gets more frequent, and the repayment of a loan.
import { start, onLang, L, h, pct, num, money, slider, math } from '../../shared/lesson.mjs';
import { lineChart, legend } from '../../shared/chart.mjs';
import {
  simple, compound, doublingTime, ruleOf72, effectiveRate, mortgageMonthlyRate,
  payment, amortization,
} from './interest.mjs';

start();

const P0 = 10000;

// A table of results: [label, value] rows, the labels in both languages.
function results(table, rows) {
  table.replaceChildren(...rows.map(([lab, v]) => h('tr', {}, h('th', {}, L(lab)), h('td', {}, v))));
  math(table);
}

// ---------- simple against compound ----------

function growth(fig) {
  const body = fig.querySelector('.fig-body');
  const controls = h('div', { class: 'controls' });
  const chart = h('div', { class: 'chart-host' });
  const leg = h('div', { class: 'legend' });
  const table = h('table', { class: 'results' });
  body.append(controls, chart, leg, table);

  const rate = slider({ label: { fr: 'Taux annuel i', en: 'Yearly rate i' }, min: 0.5, max: 15, step: 0.5, value: 6, format: v => pct(v / 100, 1), onInput: paint });
  const yrs = slider({ label: { fr: 'Durée (années)', en: 'Length (years)' }, min: 1, max: 60, step: 1, value: 30, format: v => String(v), onInput: paint });
  controls.append(rate.el, yrs.el);

  function paint() {
    const i = rate.value / 100, n = yrs.value;
    const steps = Math.max(n * 4, 40);
    const pts = f => Array.from({ length: steps + 1 }, (_, k) => { const t = (k / steps) * n; return [t, f(P0, i, t)]; });
    const top = compound(P0, i, n);
    lineChart(chart, {
      x: [0, n], y: [0, top * 1.05],
      xLabel: L({ fr: 'années', en: 'years' }), yLabel: L({ fr: 'valeur ($)', en: 'value ($)' }),
      yFormat: v => num(v, 0),
      hlines: [{ y: P0, cls: 'ref' }],
      series: [
        { points: pts(simple), cls: 's-arith' },
        { points: pts(compound), cls: 's-real' },
      ],
      label: L({ fr: 'Intérêt simple et intérêt composé', en: 'Simple and compound interest' }),
    });
    legend(leg, [
      { cls: 's-real', label: L({ fr: 'intérêt composé, \\(P(1+i)^t\\)', en: 'compound interest, \\(P(1+i)^t\\)' }) },
      { cls: 's-arith', label: L({ fr: 'intérêt simple, \\(P(1+it)\\)', en: 'simple interest, \\(P(1+it)\\)' }) },
    ]);
    math(leg);
    const s = simple(P0, i, n);
    results(table, [
      [{ fr: `Valeur après ${n} ans, intérêt composé`, en: `Value after ${n} years, compound interest` }, money(top)],
      [{ fr: `Valeur après ${n} ans, intérêt simple`, en: `Value after ${n} years, simple interest` }, money(s)],
      [{ fr: 'Intérêts sur les intérêts', en: 'Interest on interest' }, money(top - s)],
      [{ fr: 'Temps de doublement, \\(\\ln 2 / \\ln(1+i)\\)', en: 'Doubling time, \\(\\ln 2 / \\ln(1+i)\\)' }, L({ fr: `${num(doublingTime(i), 2)} ans`, en: `${num(doublingTime(i), 2)} years` })],
      [{ fr: 'Règle de 72', en: 'Rule of 72' }, L({ fr: `${num(ruleOf72(i), 2)} ans`, en: `${num(ruleOf72(i), 2)} years` })],
    ]);
  }
  onLang(paint);
  paint();
}

// ---------- the frequency of compounding ----------

const FREQS = [
  [1, { fr: 'annuelle', en: 'yearly' }],
  [2, { fr: 'semestrielle', en: 'half-yearly' }],
  [4, { fr: 'trimestrielle', en: 'quarterly' }],
  [12, { fr: 'mensuelle', en: 'monthly' }],
  [52, { fr: 'hebdomadaire', en: 'weekly' }],
  [365, { fr: 'quotidienne', en: 'daily' }],
  [Infinity, { fr: 'continue', en: 'continuous' }],
];

function frequency(fig) {
  const body = fig.querySelector('.fig-body');
  const controls = h('div', { class: 'controls' });
  const chart = h('div', { class: 'chart-host' });
  const leg = h('div', { class: 'legend' });
  const table = h('table', { class: 'results freq' });
  body.append(controls, chart, leg, table);

  const rate = slider({ label: { fr: 'Taux nominal annuel j', en: 'Nominal yearly rate j' }, min: 1, max: 30, step: 0.5, value: 6, format: v => pct(v / 100, 1), onInput: paint });
  const yrs = slider({ label: { fr: 'Durée (années)', en: 'Length (years)' }, min: 1, max: 50, step: 1, value: 30, format: v => String(v), onInput: paint });
  controls.append(rate.el, yrs.el);

  function paint() {
    const j = rate.value / 100, n = yrs.value;
    const cont = Math.expm1(j);
    // m from 1 to 10 000 on a log scale: x = log10(m).
    const pts = Array.from({ length: 201 }, (_, k) => { const x = k / 50; return [x, effectiveRate(j, 10 ** x)]; });
    const pad = (cont - j) * 0.12;
    lineChart(chart, {
      x: [0, 4], y: [j - pad, cont + pad],
      xTicks: [1, 2, 4, 12, 52, 365, 1000].map(Math.log10),
      xFormat: x => num(Math.round(10 ** x), 0),
      xLabel: L({ fr: 'nombre m de compositions par année (échelle log)', en: 'number m of compoundings a year (log scale)' }),
      yLabel: L({ fr: 'taux effectif annuel', en: 'effective yearly rate' }),
      yFormat: v => pct(v, 2),
      series: [{ points: [[0, cont], [4, cont]], cls: 's-mark' }, { points: pts, cls: 's-real' }],
      label: L({ fr: 'Le taux effectif selon la fréquence de composition', en: 'The effective rate by frequency of compounding' }),
    });
    legend(leg, [
      { cls: 's-real', label: L({ fr: 'taux effectif \\((1 + j/m)^m - 1\\)', en: 'effective rate \\((1 + j/m)^m - 1\\)' }) },
      { cls: 's-mark', label: L({ fr: 'composition continue, \\(e^j - 1\\)', en: 'continuous compounding, \\(e^j - 1\\)' }) },
    ]);
    math(leg);
    const head = h('tr', {},
      h('th', {}, L({ fr: 'composition', en: 'compounding' })),
      h('th', {}, L({ fr: 'taux par période', en: 'rate per period' })),
      h('th', {}, L({ fr: 'taux effectif', en: 'effective rate' })),
      h('th', {}, L({ fr: `${money(P0, 0)} après ${n} ans`, en: `${money(P0, 0)} after ${n} years` })));
    table.replaceChildren(head, ...FREQS.map(([m, lab]) => {
      const eff = effectiveRate(j, m);
      return h('tr', {},
        h('th', {}, `${L(lab)}${m === Infinity ? '' : ` (m = ${m})`}`),
        h('td', {}, m === Infinity ? '—' : pct(j / m, 4)),
        h('td', {}, pct(eff, 4)),
        h('td', {}, money(compound(P0, eff, n))));
    }));
  }
  onLang(paint);
  paint();
}

// ---------- a loan ----------

function loan(fig) {
  const body = fig.querySelector('.fig-body');
  const modes = h('div', { class: 'presets' });
  const controls = h('div', { class: 'controls' });
  const chart = h('div', { class: 'chart-host' });
  const leg = h('div', { class: 'legend' });
  const table = h('table', { class: 'results' });
  body.append(controls, modes, chart, leg, table);

  let timesPerYear = 2;
  const amount = slider({ label: { fr: 'Montant emprunté', en: 'Amount borrowed' }, min: 50000, max: 1000000, step: 10000, value: 400000, format: v => money(v, 0), onInput: paint });
  const rate = slider({ label: { fr: 'Taux nominal annuel j', en: 'Nominal yearly rate j' }, min: 1, max: 12, step: 0.05, value: 5, format: v => pct(v / 100, 2), onInput: paint });
  const yrs = slider({ label: { fr: 'Amortissement (années)', en: 'Amortization (years)' }, min: 5, max: 30, step: 1, value: 25, format: v => String(v), onInput: paint });
  controls.append(amount.el, rate.el, yrs.el);

  function paint() {
    modes.replaceChildren(...[
      [2, { fr: 'Composé deux fois par année (taux fixe canadien)', en: 'Compounded twice a year (Canadian fixed rate)' }],
      [12, { fr: 'Composé chaque mois', en: 'Compounded monthly' }],
    ].map(([k, lab]) => h('button', { type: 'button', 'aria-pressed': String(k === timesPerYear), onclick: () => { timesPerYear = k; paint(); } }, L(lab))));

    const P = amount.value, j = rate.value / 100, years = yrs.value, n = 12 * years;
    const i = mortgageMonthlyRate(j, timesPerYear);
    const c = payment(P, i, n);
    const rows = amortization(P, i, n);
    const bal = [[0, P / 1000]], cumI = [[0, 0]], cumP = [[0, 0]];
    let si = 0, sp = 0;
    for (const r of rows) {
      si += r.interest; sp += r.principal;
      bal.push([r.k / 12, r.balance / 1000]); cumI.push([r.k / 12, si / 1000]); cumP.push([r.k / 12, sp / 1000]);
    }
    lineChart(chart, {
      x: [0, years], y: [0, Math.max(P, si) / 1000 * 1.05],
      xLabel: L({ fr: 'années', en: 'years' }), yLabel: L({ fr: 'milliers de dollars', en: 'thousands of dollars' }),
      yFormat: v => num(v, 0),
      series: [
        { points: cumI, cls: 's-arith' },
        { points: cumP, cls: 's-geom' },
        { points: bal, cls: 's-real' },
      ],
      label: L({ fr: 'Le remboursement d’un prêt', en: 'The repayment of a loan' }),
    });
    legend(leg, [
      { cls: 's-real', label: L({ fr: 'solde du prêt', en: 'balance of the loan' }) },
      { cls: 's-geom', label: L({ fr: 'capital remboursé', en: 'principal repaid' }) },
      { cls: 's-arith', label: L({ fr: 'intérêts payés', en: 'interest paid' }) },
    ]);
    const cross = rows.findIndex(r => r.principal >= r.interest);
    results(table, [
      [{ fr: 'Taux mensuel', en: 'Monthly rate' }, pct(i, 5)],
      [{ fr: 'Taux effectif annuel', en: 'Effective yearly rate' }, pct(effectiveRate(j, timesPerYear), 4)],
      [{ fr: 'Versement mensuel', en: 'Monthly payment' }, money(c)],
      [{ fr: `Total des ${n} versements`, en: `Total of the ${n} payments` }, money(n * c)],
      [{ fr: 'Intérêts payés en tout', en: 'Total interest paid' }, money(n * c - P)],
      [{ fr: 'Part des intérêts dans le premier versement', en: 'Share of interest in the first payment' }, pct(rows[0].interest / c, 1)],
      [{ fr: 'Le capital l’emporte sur les intérêts à partir du versement', en: 'Principal outweighs interest from payment' },
        cross <= 0 ? '1' : L({ fr: `${cross + 1} (après ${num(cross / 12, 1)} ans)`, en: `${cross + 1} (after ${num(cross / 12, 1)} years)` })],
    ]);
  }
  onLang(paint);
  paint();
}

for (const fig of document.querySelectorAll('[data-fig="growth"]')) growth(fig);
for (const fig of document.querySelectorAll('[data-fig="frequency"]')) frequency(fig);
for (const fig of document.querySelectorAll('[data-fig="loan"]')) loan(fig);
