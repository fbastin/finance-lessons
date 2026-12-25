// The two figures of lesson 02: the calculator of a series of returns, and the simulation
// of many investments (expected wealth against median wealth).
import { start, onLang, L, h, pct, num, money, slider, math } from '../../shared/lesson.mjs';
import { lineChart, legend } from '../../shared/chart.mjs';
import {
  arithmeticMean, geometricMean, geometricApprox, wealthPath, toLog,
  simulatePaths, summarize, lognormalTheory,
} from './means.mjs';

start();

// ---------- the calculator ----------

const PRESETS = [
  { label: { fr: '+50 %, −50 %', en: '+50%, −50%' }, value: '50, -50' },
  { label: { fr: '+100 %, −50 %', en: '+100%, −50%' }, value: '100, -50' },
  { label: { fr: 'Dix années fictives', en: 'Ten made-up years' }, value: '12, -8, 21, 15, -18, 26, 9, 4, -11, 19' },
  { label: { fr: 'Toujours 7 %', en: 'Always 7%' }, value: '7, 7, 7, 7, 7' },
  { label: { fr: 'Très volatil', en: 'Very volatile' }, value: '60, -40, 55, -35, 70, -45' },
];

function calculator(fig) {
  const body = fig.querySelector('.fig-body');
  const input = h('input', { type: 'text', class: 'series', value: PRESETS[0].value, spellcheck: 'false', inputmode: 'decimal' });
  const label = h('label', { class: 'series-label' });
  const presets = h('div', { class: 'presets' });
  const table = h('table', { class: 'results' });
  const chart = h('div', { class: 'chart-host' });
  const leg = h('div', { class: 'legend' });
  const msg = h('p', { class: 'fig-msg', 'aria-live': 'polite' });
  label.append(h('span'), input);
  body.append(label, presets, msg, table, chart, leg);

  const parse = s => s.split(/[\s;,]+/).filter(Boolean).map(x => Number(x.replace('−', '-')) / 100);

  function paint() {
    label.firstChild.textContent = L({
      fr: 'Rendements, en %, séparés par des virgules ou des espaces :',
      en: 'Returns, in %, separated by commas or spaces:',
    });
    presets.replaceChildren(...PRESETS.map(p => h('button', { type: 'button', onclick: () => { input.value = p.value; paint(); } }, L(p.label))));
    const R = parse(input.value);
    msg.textContent = '';
    if (R.length === 0 || R.some(x => !Number.isFinite(x))) {
      msg.textContent = L({ fr: 'Entrez des nombres, par exemple 12, -8, 21.', en: 'Enter numbers, for example 12, -8, 21.' });
      return;
    }
    if (R.some(x => x <= -1)) {
      msg.textContent = L({
        fr: 'Une perte de 100 % ou plus ruine le placement : la moyenne géométrique n’existe plus.',
        en: 'A loss of 100% or more wipes the investment out: the geometric mean no longer exists.',
      });
      return;
    }
    const A = arithmeticMean(R), G = geometricMean(R), approx = geometricApprox(R);
    const W = wealthPath(R, 1000), n = R.length;
    const rows = [
      [{ fr: 'Nombre de périodes', en: 'Number of periods' }, String(n)],
      [{ fr: 'Moyenne arithmétique', en: 'Arithmetic mean' }, '\\(R_A\\)', pct(A)],
      [{ fr: 'Moyenne géométrique', en: 'Geometric mean' }, '\\(R_G\\)', pct(G)],
      [{ fr: 'Approximation', en: 'Approximation' }, '\\(R_A - s^2/2\\)', pct(approx)],
      [{ fr: 'Moyenne des log-rendements', en: 'Mean of the log returns' }, '\\(\\bar r = \\ln(1+R_G)\\)', pct(arithmeticMean(R.map(toLog)))],
      [{ fr: 'Richesse finale, depuis 1000 $', en: 'Final wealth, from $1000' }, '\\(W_n\\)', money(W[n])],
      [{ fr: 'Avec \\(R_A\\) chaque période', en: 'With \\(R_A\\) every period' }, '\\(1000\\,(1+R_A)^n\\)', money(1000 * (1 + A) ** n)],
    ];
    table.replaceChildren(...rows.map(r => {
      const tr = h('tr', {}, h('th', {}, L(r[0])));
      if (r.length === 2) tr.append(h('td'), h('td', {}, r[1]));
      else tr.append(h('td', { class: 'sym' }, r[1]), h('td', {}, r[2]));
      return tr;
    }));
    math(table);

    const pts = f => Array.from({ length: n + 1 }, (_, t) => [t, f(t)]);
    const series = [
      { points: pts(t => 1000 * (1 + A) ** t), cls: 's-arith' },
      { points: pts(t => 1000 * (1 + G) ** t), cls: 's-geom' },
      { points: W.map((w, t) => [t, w]), cls: 's-real' },
    ];
    const ys = series.flatMap(s => s.points.map(p => p[1]));
    const lo = Math.min(...ys), hi = Math.max(...ys), pad = (hi - lo) * 0.08 || 50;
    lineChart(chart, {
      x: [0, n], y: [Math.max(0, lo - pad), hi + pad],
      xTicks: n <= 12 ? Array.from({ length: n + 1 }, (_, t) => t) : undefined,
      xLabel: L({ fr: 'période', en: 'period' }), yLabel: L({ fr: 'richesse ($)', en: 'wealth ($)' }),
      yFormat: v => num(v, 0), series,
      label: L({ fr: 'Richesse au fil des périodes', en: 'Wealth over the periods' }),
    });
    legend(leg, [
      { cls: 's-real', label: L({ fr: 'la série réelle', en: 'the actual series' }) },
      { cls: 's-geom', label: L({ fr: '\\(R_G\\) à chaque période', en: '\\(R_G\\) every period' }) },
      { cls: 's-arith', label: L({ fr: '\\(R_A\\) à chaque période', en: '\\(R_A\\) every period' }) },
    ]);
    math(leg);
  }
  input.addEventListener('input', paint);
  onLang(paint);
  paint();
}

// ---------- the simulation ----------

const PATHS = 5000, DRAWN = 120;

function simulation(fig) {
  const body = fig.querySelector('.fig-body');
  const controls = h('div', { class: 'controls' });
  const chart = h('div', { class: 'chart-host' });
  const leg = h('div', { class: 'legend' });
  const table = h('table', { class: 'results' });
  const redraw = h('button', { type: 'button', class: 'redraw' });
  body.append(controls, chart, leg, table);

  let seedBase = 12345;
  const mu = slider({ label: { fr: 'Rendement espéré μ = E[R]', en: 'Expected return μ = E[R]' }, min: -5, max: 20, step: 0.5, value: 7, format: v => pct(v / 100, 1), onInput: paint });
  const sg = slider({ label: { fr: 'Volatilité σ (log-rendement)', en: 'Volatility σ (log return)' }, min: 0, max: 60, step: 1, value: 20, format: v => pct(v / 100, 0), onInput: paint });
  const yrs = slider({ label: { fr: 'Horizon n (années)', en: 'Horizon n (years)' }, min: 1, max: 50, step: 1, value: 30, format: v => String(v), onInput: paint });
  redraw.addEventListener('click', () => { seedBase += 1; paint(); });
  controls.append(mu.el, sg.el, yrs.el, redraw);

  function paint() {
    redraw.textContent = L({ fr: 'Autre tirage', en: 'New draw' });
    const m = mu.value / 100, s = sg.value / 100, n = yrs.value;
    const seed = [seedBase, 12345, 12345, 12345, 12345, 12345];
    const paths = simulatePaths({ mu: m, sigma: s, years: n, paths: PATHS, seed });
    const sim = summarize(paths.map(p => p[n]));
    const th = lognormalTheory(m, s, n);

    const drawn = paths.slice(0, DRAWN);
    const meanLine = Array.from({ length: n + 1 }, (_, t) => [t, (1 + m) ** t]);
    const medLine = Array.from({ length: n + 1 }, (_, t) => [t, Math.exp(th.m * t)]);
    // The vertical range: the drawn paths between their 2nd and 98th percentiles, and the two lines.
    const finals = drawn.map(p => Math.min(...p)).concat(drawn.map(p => Math.max(...p))).sort((a, b) => a - b);
    const q = f => finals[Math.floor(f * (finals.length - 1))];
    let lo = Math.min(q(0.02), 1, medLine[n][1], meanLine[n][1]);
    let hi = Math.max(q(0.98), 1, meanLine[n][1], medLine[n][1]);
    lo = Math.max(lo / 1.15, 1e-3); hi *= 1.15;
    lineChart(chart, {
      x: [0, n], y: [lo, hi], logY: true,
      xLabel: L({ fr: 'années', en: 'years' }),
      yLabel: L({ fr: 'richesse (départ : 1), échelle log', en: 'wealth (start: 1), log scale' }),
      yFormat: v => num(v, v < 1 ? (v < 0.1 ? 2 : 1) : 0),
      hlines: [{ y: 1, cls: 'ref' }],
      series: [
        ...drawn.map(p => ({ points: Array.from(p, (w, t) => [t, w]), cls: 's-path' })),
        { points: medLine, cls: 's-geom' },
        { points: meanLine, cls: 's-arith' },
      ],
      label: L({ fr: 'Trajectoires simulées de la richesse', en: 'Simulated wealth paths' }),
    });
    legend(leg, [
      { cls: 's-path', label: L({ fr: `${DRAWN} des ${num(PATHS, 0)} trajectoires`, en: `${DRAWN} of the ${num(PATHS, 0)} paths` }) },
      { cls: 's-geom', label: L({ fr: 'médiane : \\(e^{mt}\\)', en: 'median: \\(e^{mt}\\)' }) },
      { cls: 's-arith', label: L({ fr: 'espérance : \\((1+\\mu)^t\\)', en: 'expectation: \\((1+\\mu)^t\\)' }) },
    ]);
    math(leg);

    const head = h('tr', {}, h('th'), h('th', {}, L({ fr: 'simulation', en: 'simulation' })), h('th', {}, L({ fr: 'théorie', en: 'theory' })));
    const row = (lab, a, b) => h('tr', {}, h('th', {}, L(lab)), h('td', {}, a), h('td', {}, b));
    table.replaceChildren(head,
      row({ fr: `Espérance \\(E[W_{${n}}]\\)`, en: `Expectation \\(E[W_{${n}}]\\)` }, num(sim.mean, 3), num(th.mean, 3)),
      row({ fr: `Médiane de \\(W_{${n}}\\)`, en: `Median of \\(W_{${n}}\\)` }, num(sim.median, 3), num(th.median, 3)),
      row({ fr: `\\(P(W_{${n}} < 1)\\), finir sous la mise`, en: `\\(P(W_{${n}} < 1)\\), ending below the stake` }, pct(sim.probLoss, 1), pct(th.probLoss, 1)),
      row({ fr: 'Croissance typique par année, \\(e^m - 1\\)', en: 'Typical growth per year, \\(e^m - 1\\)' }, '', pct(Math.expm1(th.m), 2)),
    );
    math(table);
  }
  onLang(paint);
  paint();
}

for (const fig of document.querySelectorAll('[data-fig="calculator"]')) calculator(fig);
for (const fig of document.querySelectorAll('[data-fig="simulation"]')) simulation(fig);
