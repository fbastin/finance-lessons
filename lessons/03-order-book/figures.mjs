// The four figures of lesson 03: the levels of the book, a market order that walks through
// the book, a book in motion, and the probability that the price goes up given the two queues.
import { start, onLang, L, h, pct, num, money, slider, math } from '../../shared/lesson.mjs';
import { lineChart, legend } from '../../shared/chart.mjs';
import {
  LESSON_ASKS as ASKS, LESSON_BIDS as BIDS, quote, walk, costPerShare,
  probUp, probUpLimit, simulateRaces, ASK_QUEUES, BID_QUEUES, cumulativeDepth,
} from './book.mjs';
import { RandomFlow, meanWaiting, DEFAULT_RATES, SIZE } from './flow.mjs';

start();

const total = levels => levels.reduce((s, l) => s + l[1], 0);
const MAX_Q = Math.min(total(ASKS), total(BIDS));

// ---------- the levels ----------

function levelsFigure(fig) {
  const body = fig.querySelector('.fig-body');
  const views = h('div', { class: 'presets' });
  const ladder = h('table', { class: 'ladder with-levels' });
  const chart = h('div', { class: 'chart-host' });
  const leg = h('div', { class: 'legend' });
  let view = 2;
  body.append(views, ladder, chart, leg);
  const widest = Math.max(...ASKS.concat(BIDS).map(l => l[1]));
  const sum = qs => qs.reduce((a, b) => a + b, 0);

  function rows(queues, cls) {
    const cum = cumulativeDepth(queues.map(([p, qs]) => [p, sum(qs)]));
    return queues.slice(0, view === 1 ? 1 : undefined).map(([price, qs], i) => {
      const parts = view === 3 ? qs : [sum(qs)];
      const bar = h('div', { class: 'queue', style: `width:${100 * sum(qs) / widest}%` },
        parts.map(q => h('span', { class: `bar ${cls} full`, style: `flex:${q}` })));
      return h('tr', {}, h('td', { class: 'lev' }, String(i + 1)), h('th', { scope: 'row' }, money(price / 100)),
        h('td', { class: 'bar-cell' }, bar), h('td', {}, parts.map(q => num(q, 0)).join(' + ')),
        view === 1 ? null : h('td', { class: 'cum' }, num(cum[i], 0)));
    });
  }

  // The cumulative depth as a staircase, from the best price outwards to the edge of the chart.
  function stairs(levels, edge) {
    const pts = [[levels[0][0] / 100, 0]];
    cumulativeDepth(levels).forEach((Q, i) => {
      pts.push([levels[i][0] / 100, Q], [levels[i + 1] ? levels[i + 1][0] / 100 : edge, Q]);
    });
    return pts;
  }

  function paint() {
    views.replaceChildren(...[1, 2, 3].map(v => h('button', { type: 'button', 'aria-pressed': String(v === view), onclick: () => { view = v; paint(); } },
      L({ fr: `Données de niveau ${v}`, en: `Level ${v} data` }))));
    const cols = view === 1 ? 4 : 5;
    ladder.replaceChildren(
      h('tr', { class: 'head' }, h('td', { class: 'lev' }, L({ fr: 'niv.', en: 'lev.' })), h('th', {}, L({ fr: 'prix', en: 'price' })), h('td'),
        h('td', {}, L({ fr: 'quantité', en: 'quantity' })), view === 1 ? null : h('td', { class: 'cum' }, L({ fr: 'cumul', en: 'total' }))),
      ...rows(ASK_QUEUES, 'ask').reverse(),
      h('tr', { class: 'mid' }, h('td', { colspan: cols }, L({ fr: 'ventes au-dessus, achats au-dessous', en: 'asks above, bids below' }))),
      ...rows(BID_QUEUES, 'bid'),
    );
    const seen = levels => (view === 1 ? levels.slice(0, 1) : levels);
    // With level 1 data, nothing is known beyond the best prices: the staircase stops there.
    const edge = (levels, e) => (view === 1 ? levels[0][0] / 100 : e);
    lineChart(chart, {
      x: [9.93, 10.07], y: [0, 3200], xTicks: [9.94, 9.96, 9.98, 10, 10.02, 10.04, 10.06], xFormat: v => num(v, 2), yFormat: v => num(v, 0),
      xLabel: L({ fr: 'prix ($)', en: 'price ($)' }), yLabel: L({ fr: 'profondeur cumulée', en: 'cumulative depth' }),
      series: [
        { points: stairs(seen(BIDS), edge(BIDS, 9.93)), cls: 's-bid' },
        { points: stairs(seen(ASKS), edge(ASKS, 10.07)), cls: 's-ask' },
      ],
      label: L({ fr: 'Profondeur cumulée à l’achat et à la vente selon le prix', en: 'Cumulative depth of bids and asks against the price' }),
    });
    legend(leg, [
      { cls: 's-bid', label: L({ fr: 'achats (à gauche)', en: 'bids (left)' }) },
      { cls: 's-ask', label: L({ fr: 'ventes (à droite)', en: 'asks (right)' }) },
    ]);
  }
  onLang(paint);
  paint();
}

// ---------- the market order ----------

function walkFigure(fig) {
  const body = fig.querySelector('.fig-body');
  const sides = h('div', { class: 'presets' });
  const controls = h('div', { class: 'controls' });
  const ladder = h('table', { class: 'ladder' });
  const table = h('table', { class: 'results' });
  const chart = h('div', { class: 'chart-host' });
  const leg = h('div', { class: 'legend' });
  let side = 'buy';
  const qty = slider({ label: { fr: 'Quantité Q (actions)', en: 'Quantity Q (shares)' }, min: 100, max: MAX_Q, step: 100, value: 1000, format: v => num(v, 0), onInput: paint });
  controls.append(qty.el);
  body.append(sides, controls, ladder, table, chart, leg);

  const widest = Math.max(...ASKS.concat(BIDS).map(l => l[1]));
  const { mid } = quote(BIDS, ASKS);
  // The two average prices as functions of the quantity do not depend on the controls.
  const steps = Array.from({ length: MAX_Q / 50 }, (_, i) => 50 * (i + 1));
  const averages = levels => steps.map(q => [q, walk(levels, q).average / 100]);

  function row([price, q], cls, taken) {
    const bar = h('div', { class: `bar ${cls}`, style: `width:${100 * q / widest}%` },
      h('div', { class: 'taken', style: `width:${100 * taken / q}%` }));
    return h('tr', {}, h('th', { scope: 'row' }, money(price / 100)), h('td', { class: 'bar-cell' }, bar),
      h('td', {}, taken > 0 ? `${num(taken, 0)} / ${num(q, 0)}` : num(q, 0)));
  }

  function paint() {
    const Q = qty.value;
    sides.replaceChildren(...[['buy', { fr: 'Acheter au marché', en: 'Buy at market' }], ['sell', { fr: 'Vendre au marché', en: 'Sell at market' }]]
      .map(([s, lab]) => h('button', { type: 'button', 'aria-pressed': String(s === side), onclick: () => { side = s; paint(); } }, L(lab))));
    const w = walk(side === 'buy' ? ASKS : BIDS, Q);
    const taken = (s, i) => (s === side ? w.trades[i]?.qty ?? 0 : 0);
    ladder.replaceChildren(
      ...ASKS.map((l, i) => row(l, 'ask', taken('buy', i))).reverse(),
      h('tr', { class: 'mid' }, h('th', { scope: 'row' }, money(mid / 100)), h('td', { colspan: 2 }, L({ fr: 'milieu de la fourchette', en: 'mid-price' }))),
      ...BIDS.map((l, i) => row(l, 'bid', taken('sell', i))),
    );

    const c = costPerShare(side, BIDS, ASKS, Q);
    const back = costPerShare(side === 'buy' ? 'sell' : 'buy', BIDS, ASKS, Q);
    const line = (lab, v) => h('tr', {}, h('th', {}, L(lab)), h('td', {}, v));
    const cents = v => L({ fr: `${num(v, 2)} ¢`, en: `${num(v, 2)}¢` });
    table.replaceChildren(
      line({ fr: 'Prix moyen \\(\\bar p(Q)\\)', en: 'Average price \\(\\bar p(Q)\\)' }, money(w.average / 100, 4)),
      line({ fr: 'Dernier prix touché', en: 'Last price reached' }, money(w.last / 100)),
      line({ fr: 'Coût par action : demi-fourchette', en: 'Cost per share: half-spread' }, cents(c.halfSpread)),
      line({ fr: 'Coût par action : profondeur', en: 'Cost per share: depth' }, cents(c.depth)),
      line({ fr: 'Coût total de l’ordre', en: 'Total cost of the order' }, money(c.total * Q / 100)),
      line({ fr: 'Coût d’un aller-retour immédiat', en: 'Cost of an immediate round trip' }, money((c.total + back.total) * Q / 100)),
    );
    math(table);

    lineChart(chart, {
      x: [0, MAX_Q], y: [9.95, 10.05], yFormat: v => num(v, 2),
      xLabel: L({ fr: 'quantité Q (actions)', en: 'quantity Q (shares)' }), yLabel: L({ fr: 'prix moyen ($)', en: 'average price ($)' }),
      hlines: [{ y: mid / 100, cls: 'ref' }],
      series: [
        { points: [[Q, 9.95], [Q, 10.05]], cls: 's-mark' },
        { points: averages(ASKS), cls: 's-ask' },
        { points: averages(BIDS), cls: 's-bid' },
      ],
      label: L({ fr: 'Prix moyen d’un achat et d’une vente au marché selon la quantité', en: 'Average price of a market buy and of a market sell against the quantity' }),
    });
    legend(leg, [
      { cls: 's-ask', label: L({ fr: 'à l’achat (en haut)', en: 'buying (top)' }) },
      { cls: 's-bid', label: L({ fr: 'à la vente (en bas)', en: 'selling (bottom)' }) },
      { cls: 's-mark', label: L({ fr: 'votre quantité', en: 'your quantity' }) },
    ]);
  }
  onLang(paint);
  paint();
}

// ---------- the book in motion ----------

const HISTORY = 60;    // seconds shown in the chart
const TICK = 0.1;      // the chart keeps one point every TICK seconds
const HALF = 8;        // prices shown on each side of the centre
const BIG = 1000;      // the reader's order

function flowFigure(fig) {
  const body = fig.querySelector('.fig-body');
  const play = h('button', { type: 'button', class: 'main' });
  const one = h('button', { type: 'button' });
  const buy = h('button', { type: 'button' });
  const sell = h('button', { type: 'button' });
  const reset = h('button', { type: 'button' });
  const msg = h('p', { class: 'flow-msg' });
  const ladder = h('table', { class: 'ladder flow' });
  const chart = h('div', { class: 'chart-host' });
  const leg = h('div', { class: 'legend' });
  const table = h('table', { class: 'results' });
  const controls = h('div', { class: 'controls' });

  const perSecond = v => L({ fr: `${num(v, 1)}/s`, en: `${num(v, 1)}/s` });
  const lam = slider({ label: { fr: 'Ordres à cours limité λ, par prix', en: 'Limit orders λ, per price' }, min: 0.8, max: 2, step: 0.1, value: DEFAULT_RATES.limit, format: perSecond, onInput: setRates });
  const mu = slider({ label: { fr: 'Ordres au marché μ, par côté', en: 'Market orders μ, per side' }, min: 0, max: 7, step: 0.5, value: DEFAULT_RATES.market, format: perSecond, onInput: setRates });
  const th = slider({ label: { fr: 'Annulations θ, par ordre', en: 'Cancellations θ, per order' }, min: 0.1, max: 0.6, step: 0.05, value: DEFAULT_RATES.cancel, format: v => `${num(v, 2)}/s`, onInput: setRates });
  const speed = slider({ label: { fr: 'Vitesse', en: 'Speed' }, min: 1, max: 20, step: 1, value: 2, format: v => `× ${v}`, onInput: () => {} });
  controls.append(lam.el, mu.el, th.el, speed.el);
  body.append(h('div', { class: 'presets' }, play, one, buy, sell, reset), msg, ladder, chart, leg, controls, table);

  let sim, history, marks, centre, seed = 12345, playing = false, visible = true, lastEvent = null, order = null;

  function record() {
    history.push([sim.time, sim.bid / 100, sim.ask / 100]);
    while (history[0][0] < sim.time - HISTORY) history.shift();
    marks = marks.filter(t => t >= sim.time - HISTORY);
  }
  function advance(seconds) {
    for (let k = Math.round(seconds / TICK); k > 0; k--) { sim.run(TICK); record(); }
  }
  const rates = () => ({ ...DEFAULT_RATES, limit: lam.value, market: mu.value, cancel: th.value });
  function setRates() {
    sim.rates = rates();
    sim.resetAverages();   // the averages are those of the current settings
    paint();
  }
  function restart() {
    sim = new RandomFlow({ rates: rates(), seed: [seed++, 12345, 12345, 12345, 12345, 12345] });
    history = []; marks = []; lastEvent = null; order = null;
    centre = Math.round(sim.mid);
    advance(HISTORY);      // the chart starts full
    sim.resetAverages();
    paint();
  }
  function send(side) {
    const before = sim.mid;
    const trades = sim.market(side, BIG);
    if (!trades.length) return;
    record();
    marks.push(sim.time);
    const paid = trades.reduce((s, t) => s + t.price * t.qty, 0), qty = trades.reduce((s, t) => s + t.qty, 0);
    order = { side, qty, average: paid / qty, before, after: sim.mid };
    lastEvent = null;
    paint();
  }

  function message() {
    if (order) {
      const o = order, cost = Math.abs(o.average - o.before);
      return L({
        fr: `Vous avez ${o.side === 'buy' ? 'acheté' : 'vendu'} ${num(o.qty, 0)} actions à ${money(o.average / 100, 3)} en moyenne, à ${num(cost, 1)} ¢ du milieu. Le milieu est passé de ${money(o.before / 100, 3)} à ${money(o.after / 100, 3)}.`,
        en: `You ${o.side === 'buy' ? 'bought' : 'sold'} ${num(o.qty, 0)} shares at ${money(o.average / 100, 3)} on average, ${num(cost, 1)}¢ from the mid-price. The mid-price went from ${money(o.before / 100, 3)} to ${money(o.after / 100, 3)}.`,
      });
    }
    if (lastEvent) {
      const { type, side, price } = lastEvent, p = price === undefined ? '' : money(price / 100), b = side === 'buy';
      if (type === 'limit') return L({ fr: `Nouvel ordre ${b ? 'd’achat' : 'de vente'} à cours limité, ${p}.`, en: `New limit order to ${side} at ${p}.` });
      if (type === 'cancel') return L({ fr: `Un ordre ${b ? 'd’achat' : 'de vente'} à ${p} est annulé.`, en: `An order to ${side} at ${p} is cancelled.` });
      if (!p) return L({ fr: 'Un ordre au marché ne trouve personne en face.', en: 'A market order finds nobody on the other side.' });
      return L({ fr: `${b ? 'Achat' : 'Vente'} au marché de ${SIZE} actions, exécuté à ${p}.`, en: `Market order to ${side} ${SIZE} shares, filled at ${p}.` });
    }
    return L({ fr: 'Lancez la simulation, avancez d’un événement à la fois, ou envoyez un gros ordre.', en: 'Start the simulation, move one event at a time, or send a large order.' });
  }

  function paint() {
    play.textContent = playing ? L({ fr: '❚❚ Pause', en: '❚❚ Pause' }) : L({ fr: '▶ Lancer', en: '▶ Start' });
    one.textContent = L({ fr: 'Un événement', en: 'One event' });
    buy.textContent = L({ fr: `Acheter ${BIG} au marché`, en: `Buy ${BIG} at market` });
    sell.textContent = L({ fr: `Vendre ${BIG} au marché`, en: `Sell ${BIG} at market` });
    reset.textContent = L({ fr: 'Recommencer', en: 'Restart' });
    one.disabled = playing;
    msg.textContent = message();

    // The ladder follows the price only when it moves far enough: the rows stay still.
    if (Math.abs(sim.mid - centre) > HALF / 2) centre = Math.round(sim.mid);
    const depth = new Map([...sim.book.depth('buy').map(([p, q]) => [p, ['bid', q]]), ...sim.book.depth('sell').map(([p, q]) => [p, ['ask', q]])]);
    const rows = [];
    for (let p = centre + HALF; p >= centre - HALF; p--) {
      const [cls, q] = depth.get(p) ?? ['', 0];
      rows.push(h('tr', { class: p > sim.bid && p < sim.ask ? 'inside' : false }, h('th', { scope: 'row' }, money(p / 100)),
        h('td', { class: 'bar-cell' }, h('div', { class: `bar full ${cls}`, style: `width:${Math.min(100, q / 15)}%` })),
        h('td', {}, q ? num(q, 0) : '')));
    }
    ladder.replaceChildren(...rows);

    const ys = history.flatMap(([, b, a]) => [b, a]);
    const lo = Math.min(...ys) - 0.01, hi = Math.max(...ys) + 0.01, t = sim.time;
    // A price holds until the next point: the lines are staircases.
    const stairs = f => history.flatMap((r, i) => (i ? [[r[0] - t, f(history[i - 1])], [r[0] - t, f(r)]] : [[r[0] - t, f(r)]]));
    lineChart(chart, {
      x: [-HISTORY, 0], y: [lo, hi], yFormat: v => num(v, 2), xFormat: v => num(v, 0),
      xLabel: L({ fr: 'temps (secondes)', en: 'time (seconds)' }), yLabel: L({ fr: 'prix ($)', en: 'price ($)' }),
      series: [
        ...marks.map(m => ({ points: [[m - t, lo], [m - t, hi]], cls: 's-mark' })),
        { points: stairs(r => r[2]), cls: 's-ask' },
        { points: stairs(r => r[1]), cls: 's-bid' },
      ],
      label: L({ fr: 'Cours acheteur et cours vendeur pendant la dernière minute', en: 'Bid and ask during the last minute' }),
    });
    legend(leg, [
      { cls: 's-ask', label: L({ fr: 'cours vendeur', en: 'ask' }) },
      { cls: 's-bid', label: L({ fr: 'cours acheteur', en: 'bid' }) },
      { cls: 's-mark', label: L({ fr: 'vos ordres', en: 'your orders' }) },
    ]);

    const avg = sim.averages, seen = avg.time > 0;
    const head = h('tr', {}, h('th'), h('th', {}, L({ fr: 'maintenant', en: 'now' })), h('th', {}, L({ fr: 'moyenne', en: 'average' })), h('th', {}, L({ fr: 'théorie', en: 'theory' })));
    const line = (lab, ...v) => h('tr', {}, h('th', {}, L(lab)), v.map(x => h('td', {}, x)));
    table.replaceChildren(head,
      line({ fr: 'Fourchette (¢)', en: 'Spread (¢)' }, num(sim.ask - sim.bid, 0), seen ? num(avg.spread, 2) : '–', ''),
      line({ fr: 'Ordres en attente', en: 'Waiting orders' }, num(sim.waiting, 0), seen ? num(avg.waiting, 1) : '–', num(meanWaiting(sim.rates), 1)),
    );
  }

  let last = 0, owed = 0;
  function frame(now) {
    if (!playing) return;
    requestAnimationFrame(frame);
    if (now - last < 50) return;            // at most 20 pictures per second
    const dt = Math.min(now - last, 200) / 1000;   // after a pause of the browser, do not catch up
    last = now;
    if (!visible) return;
    owed += dt * speed.value;
    const seconds = Math.floor(owed / TICK) * TICK;
    if (seconds <= 0) return;
    owed -= seconds;
    advance(seconds);
    lastEvent = null;
    paint();
  }
  play.addEventListener('click', () => {
    playing = !playing;
    if (playing) { last = performance.now(); owed = 0; requestAnimationFrame(frame); }
    paint();
  });
  one.addEventListener('click', () => { order = null; lastEvent = sim.step(); record(); paint(); });
  buy.addEventListener('click', () => send('buy'));
  sell.addEventListener('click', () => send('sell'));
  reset.addEventListener('click', restart);
  new IntersectionObserver(es => { visible = es.at(-1).isIntersecting; }).observe(fig);
  onLang(paint);
  restart();
}

// ---------- the race of the queues ----------

const RACES = 2000;

function queuesFigure(fig) {
  const body = fig.querySelector('.fig-body');
  const controls = h('div', { class: 'controls' });
  const table = h('table', { class: 'results' });
  const chart = h('div', { class: 'chart-host' });
  const leg = h('div', { class: 'legend' });
  const redraw = h('button', { type: 'button', class: 'redraw' });
  let seedBase = 12345;
  const nb = slider({ label: { fr: 'File à l’achat n (ordres)', en: 'Bid queue n (orders)' }, min: 1, max: 10, step: 1, value: 8, format: String, onInput: paint });
  const na = slider({ label: { fr: 'File à la vente p (ordres)', en: 'Ask queue p (orders)' }, min: 1, max: 10, step: 1, value: 2, format: String, onInput: paint });
  redraw.addEventListener('click', () => { seedBase += 1; paint(); });
  controls.append(nb.el, na.el, redraw);
  body.append(controls, table, chart, leg);

  const curve = Array.from({ length: 101 }, (_, i) => [i / 100, probUpLimit(i, 100 - i)]);

  function paint() {
    redraw.textContent = L({ fr: 'Autre tirage', en: 'New draw' });
    const n = nb.value, p = na.value, share = n / (n + p);
    const sim = simulateRaces({ n, p, races: RACES, maxSteps: 1e5, seed: [seedBase, 12345, 12345, 12345, 12345, 12345] });
    const exact = probUp(n, p);
    const line = (lab, v) => h('tr', {}, h('th', {}, L(lab)), h('td', {}, v));
    table.replaceChildren(
      line({ fr: 'Probabilité de hausse \\(P(n, p)\\), exacte', en: 'Probability of a rise \\(P(n, p)\\), exact' }, pct(exact, 1)),
      line({ fr: `Simulation de ${num(RACES, 0)} courses`, en: `Simulation of ${num(RACES, 0)} races` }, pct(sim.probUp, 1)),
      line({ fr: 'Limite \\(\\frac{2}{\\pi}\\arctan(n/p)\\)', en: 'Limit \\(\\frac{2}{\\pi}\\arctan(n/p)\\)' }, pct(probUpLimit(n, p), 1)),
      line({ fr: 'Part de la file à l’achat \\(n/(n+p)\\)', en: 'Share of the bid queue \\(n/(n+p)\\)' }, pct(share, 1)),
      line({ fr: 'Gain espéré de l’aller-retour (échelons)', en: 'Expected gain of the round trip (ticks)' }, num(-2 * (1 - exact), 2)),
    );
    math(table);
    lineChart(chart, {
      x: [0, 1], y: [0, 1], yFormat: v => num(v, 1), xTicks: [0, 0.25, 0.5, 0.75, 1], xFormat: v => num(v, 2),
      xLabel: L({ fr: 'part de la file à l’achat, n / (n + p)', en: 'share of the bid queue, n / (n + p)' }),
      yLabel: L({ fr: 'probabilité de hausse', en: 'probability of a rise' }),
      series: [
        { points: [[share, 0], [share, 1]], cls: 's-mark' },
        { points: [[0, 0], [1, 1]], cls: 's-arith' },
        { points: curve, cls: 's-real' },
      ],
      label: L({ fr: 'Probabilité de hausse selon le déséquilibre des files', en: 'Probability of a rise against the imbalance of the queues' }),
    });
    legend(leg, [
      { cls: 's-real', label: '\\(\\frac{2}{\\pi}\\arctan(n/p)\\)' },
      { cls: 's-arith', label: '\\(n/(n+p)\\)' },
      { cls: 's-mark', label: L({ fr: 'vos deux files', en: 'your two queues' }) },
    ]);
    math(leg);
  }
  onLang(paint);
  paint();
}

for (const fig of document.querySelectorAll('[data-fig="levels"]')) levelsFigure(fig);
for (const fig of document.querySelectorAll('[data-fig="walk"]')) walkFigure(fig);
for (const fig of document.querySelectorAll('[data-fig="flow"]')) flowFigure(fig);
for (const fig of document.querySelectorAll('[data-fig="queues"]')) queuesFigure(fig);
