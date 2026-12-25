# Finance lessons / Leçons de finance mathématique

Mini-lessons in mathematical finance, in English and French. Each lesson answers one precise
question raised by students, with the model and its assumptions, the derivation, interactive
figures, and JavaScript code that runs in the page and in Node.js. The level goes from high
school to graduate school and is shown for each section.

**Read them:** [slashbin.net/finance](https://www.slashbin.net/finance/)

## The lessons

1. **Compound interest / Les intérêts composés**
   (`lessons/01-compound-interest/`): simple and compound interest, doubling time and the rule
   of 72, nominal and effective rates, continuous compounding and the force of interest, present
   value and annuities, Canadian mortgage payments, real rates, and rates that vary over time.
2. **Arithmetic or geometric mean? / Moyenne arithmétique ou moyenne géométrique ?**
   (`lessons/02-means/`): simple and log returns, the AM–GM inequality, volatility drag,
   which returns add up over time and which across a portfolio, expected against median
   wealth in the lognormal model.
3. **Limit order book / Le carnet d'ordres à cours limité**
   (`lessons/03-order-book/`): the limit order book, price levels and depth, price-time priority, the cost of a market
   order (half-spread and depth), market against limit orders, a simulated market of random orders, and the probability of the next
   price move given the two best queues.

## Running the code

The functions of a lesson are plain ES modules with no dependencies (`lessons/<lesson>/*.mjs`,
`lib/*.mjs`). With Node.js 20 or later:

```sh
npm test                                            # every formula, example and page check
node lessons/02-means/examples/simulation.en.mjs    # one example (.fr.mjs: in French)
```

To read the pages locally, serve the folder (module scripts do not load from `file://`):

```sh
python3 -m http.server 8000     # then open http://localhost:8000/
```

## Files

```
index.html                   The list of lessons
lessons/NN-name/index.html   A lesson: the text, in both languages
lessons/NN-name/*.mjs        Its functions, its figures (figures.mjs) and its tests (*.test.mjs)
lessons/NN-name/examples/    The code blocks of the page, name.fr.mjs and name.en.mjs
lib/                         Shared by the lessons: MRG32k3a random numbers, the normal distribution
shared/                      The page machinery: language, formulas, code that runs, charts, style
shared/vendor/               KaTeX and CodeMirror (MIT, see shared/vendor/README.md)
shared/img/hero.jpg          The picture of the list of lessons (made by tools/hero/)
tools/                       Repository checks, a headless-browser smoke test, the picture's script
deploy.sh                    Copies the lessons into a site folder
```

A lesson depends on `lib/` and `shared/`, never on another lesson.

## Writing a lesson

- Text in both languages: an element with `lang="fr"` or `lang="en"` shows only in that language
  (`tools/lang.test.mjs` checks that both languages have as many elements).
- Formulas: `\( … \)` inline, `\[ … \]` displayed, rendered by KaTeX.
- A code block: `<div class="runnable" data-src="examples/name"></div>` loads
  `examples/name.fr.mjs` or `examples/name.en.mjs`. It runs in a module Web Worker, so its
  relative imports reach the lesson's real modules; `console.log` goes to the page.
- Every formula that the page states should have a test, and a simulation should be compared
  with the theory.
- `python3 tools/smoke-test.py` (needs Playwright) opens every page in both languages and both
  colour schemes, runs every code block and saves screenshots in `tools/screenshots/`.

## License

MIT, see `LICENSE`.
