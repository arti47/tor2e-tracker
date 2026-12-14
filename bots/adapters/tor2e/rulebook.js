/* tor2e rules checks for `npx play-bots rules` — written from the RULEBOOK (The One Ring 2nd
   Edition, Core Rules), never from the app's code. Every roll goes through the Dice page's real
   Roll button; every hero is made through the Build page. Readings come from the roll ledger on
   <body data-bot="app"> (data-bot-rolls) and the hero's numbers on the same element.

   setDice: the app rolls every die with Math.random (Feat die: 1–10, 11 = the Eye, 12 = the
   Gandalf Rune; Success die: 1–6). The hook queues the next values, so [[12, 11], [6, 6]] is an
   Eye and a 6. Nothing in the app changes. */

// ---- the book's numbers (Core Rules) ----
// Heroic Cultures: Endurance = Strength + n, Hope = Heart + n, Parry = Wits + n. The six Core
// Rules cultures in full. The supplement cultures from the notebook's reading of the books
// (2026-12-14): a number the text came through garbled is null and not checked until the
// printed page is read (Peoples of Wilderland; Moria p. 187; Rivendell).
const CULTURE_BONUS = {
  "Bardings": [20, 8, 12],
  "Dwarves of Durin's Folk": [22, 8, 10],
  "Elves of Lindon": [20, 8, 12],
  "Hobbits of the Shire": [18, 10, 12],
  "Men of Bree": [20, 10, 10],
  "Rangers of the North": [20, 6, 14],
  "Beornings": [22, 6, 12],
  "Elves of Mirkwood": [null, null, 14],
  "Woodmen of Wilderland": [22, null, null],
  "Dwarves of Nogrod and Belegost": [22, null, null],
  "High Elves of Rivendell": [22, 6, null],
};
// The supplement cultures' entries, for planted changes to the numbers the books gave clean.
const lb = (names) => "(?<=(?:" + names.map((n) => "'" + n + "'").join("|") + "): \\{[^}]*?)";
// Only inside the six Core cultures' entries in the data file (a look-behind back to the name).
const CORE = "(?<=(?:'Bardings'|Durin's Folk\"|'Elves of Lindon'|'Hobbits of the Shire'|'Men of Bree'|'Rangers of the North'): \\{[^}]*?)";
// Each culture's attribute sets add up to 14; Rangers (Kings of Men) and High Elves add 1 more.
const PLUS_ONE = new Set(["Rangers of the North", "High Elves of Rivendell"]);

// Feat die as a rank from worst to best: the Eye, 1 … 10, the Rune (1 … 12).
const rank = (f) => (f === "eye" ? 1 : f === "rune" ? 12 : f === "gw" ? 12 : Number(f) + 1);
const faceNo = (f) => (f === "eye" ? 11 : f === "rune" ? 12 : Number(f));
const keepBest = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [String(i + 1), ((i + 1) ** 2 - i ** 2) / 144]));
const keepWorst = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [String(i + 1), ((12 - i) ** 2 - (11 - i) ** 2) / 144]));

// The chance of a normal roll with n Success dice reaching tn (the Eye 0, the Rune a success).
function chance(n, tn) {
  let dist = { 0: 1 };
  for (let k = 0; k < n; k++) {
    const nx = {};
    for (const [s, p] of Object.entries(dist)) for (let v = 1; v <= 6; v++) nx[+s + v] = (nx[+s + v] || 0) + p / 6;
    dist = nx;
  }
  let p = 1 / 12;                                       // the Rune
  for (const f of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const [s, q] of Object.entries(dist)) if (f + +s >= tn) p += q / 12;
  return p;
}

// ---- through the screen ----
async function answer(u, prefer, max = 8) {
  for (let k = 0; k < max; k++) {
    await u.wait(150);
    const btns = await u.all("modal-btn");
    if (!btns.length) { if (k) break; continue; }
    const b = (prefer && btns.find((x) => prefer.test(x.label))) || btns.find((x) => !x.cancel) || btns[0];
    await u.tap("modal-btn", { where: { label: b.label } });
  }
}
// A ready-made hero, played at a table (no solo Eye or Fortune offers on every roll).
async function hero(u) {
  await u.waitFor("first-hero", null, 4000);
  await u.tap("first-hero", { where: { i: "0" } });
  await answer(u, /At a table/);
  await u.closeDialogs();
  await u.wait(200);
}
async function openDice(u) {
  await u.tap("menu-open");
  await u.tap("tool-dice");
  await u.wait(300);
  await u.eval(() => { const d = document.getElementById("dice-manual"); if (d && !d.open) d.querySelector("summary").click(); });
}
async function setup(u, { n = 1, fav = "normal", tn = "str", weary = false, miserable = false } = {}) {
  await hero(u); await openDice(u);
  await u.tap(`dice-n-${n}`); await u.tap(`feat-${fav}`); await u.tap(`tn-${tn}`);
  const on = await u.eval(() => ({ w: document.getElementById("weary-tog").classList.contains("active"), m: document.getElementById("miser-tog").classList.contains("active") }));
  if (on.w !== weary) await u.tap("weary-tog");
  if (on.m !== miserable) await u.tap("miser-tog");
}
// Press Roll and read the record the roll left in the ledger.
async function roll(u) {
  const seq = await u.eval(() => document.body.dataset.botRollSeq || "0");
  await u.tap("roll-dice");
  for (let k = 0; k < 40; k++) {
    const r = await u.eval((s) => { const d = document.body.dataset; if ((d.botRollSeq || "0") === s) return null; const a = JSON.parse(d.botRolls || "[]"); return a[a.length - 1]; }, seq);
    if (r) { await u.closeDialogs(); return r; }
    await u.wait(25);
  }
  throw new Error("Pressed Roll Dice and no roll was recorded");
}
const ok = (r) => /^SUCCESS/.test(r.outcome);

// Success dice that add up to `sum` (each 1–6), `n` of them.
function diceFor(sum, n) { const out = []; for (let i = 0; i < n; i++) { const left = n - i - 1; const v = Math.max(1, Math.min(6, sum - left)); out.push(v); sum -= v; } return out; }
// A roll whose total is exactly `total` from a numbered Feat die and two Success dice.
function exactly(total) { const f = Math.max(1, Math.min(10, total - 2)); return [[12, f], ...diceFor(total - f, 2).map((v) => [6, v])]; }

const tnNow = (u) => u.eval(() => Number(document.body.dataset.botStrtn));

const CITE = "Core Rules — Action Resolution";
const edge = (id, rule, opts, body, expect, cite = CITE) => ({ id, rule, kind: "edge", cite, setup: (u) => setup(u, opts), run: body, expect });

module.exports = {
  setDice: "(list) => { if (!window.__pbRand) { window.__pbRand = Math.random; Math.random = () => (window.__pbQ && window.__pbQ.length ? window.__pbQ.shift() : window.__pbRand()); } window.__pbQ = list.map(([s, v]) => (v - 0.5) / s); }",

  dice: [
    { id: "feat-die-faces", rule: "feat-die", prepare: (u) => setup(u, { n: 0 }), roll, value: (r) => String(faceNo(r.face)), expect: { faces: 12 } },
    { id: "success-die-faces", rule: "success-die", rolls: 200, prepare: (u) => setup(u, { n: 6 }), roll, value: (r) => r.dice.map(String), expect: { faces: 6 } },
    { id: "favoured-keeps-best", rule: "feat-favour", prepare: (u) => setup(u, { n: 0, fav: "fav" }), roll, value: (r) => String(rank(r.face)), expect: { dist: keepBest } },
    { id: "ill-favoured-keeps-worst", rule: "feat-favour", prepare: (u) => setup(u, { n: 0, fav: "ill" }), roll, value: (r) => String(rank(r.face)), expect: { dist: keepWorst } },
    { id: "success-chance", rule: "roll-total", prepare: (u) => setup(u, { n: 2 }), roll, expect: { p: (r) => chance(2, r.tn), hit: ok } },
  ],

  cases: [
    edge("exactly-on-tn", "roll-total", { n: 2 }, async (u) => { const tn = await tnNow(u); await u.dice(exactly(tn)); return roll(u); },
      (r) => (r.total === r.tn && ok(r) ? [] : [`a total of ${r.total} against TN ${r.tn} should be exactly on it and succeed; the app says ${r.outcome}`])),
    edge("one-short-of-tn", "roll-total", { n: 2 }, async (u) => { const tn = await tnNow(u); await u.dice(exactly(tn - 1)); return roll(u); },
      (r) => (r.total === r.tn - 1 && !ok(r) ? [] : [`a total of ${r.total} against TN ${r.tn} should fail; the app says ${r.outcome}`])),
    edge("rune-always-succeeds", "feat-eye-rune", { n: 2 }, async (u) => { await u.dice([[12, 12], [6, 1], [6, 1]]); return roll(u); },
      (r) => (r.face === "rune" && ok(r) ? [] : [`the Rune with two 1s should succeed; the app says ${r.outcome}`])),
    edge("eye-counts-zero", "feat-eye-rune", { n: 2 }, async (u) => { await u.dice([[12, 11], [6, 5], [6, 4]]); return roll(u); },
      (r) => (r.total === 9 && ok(r) === r.tn <= 9 ? [] : [`the Eye with 5 and 4 should total 9; the app says ${r.total} (${r.outcome})`])),
    edge("best-roll-ten-and-sixes", "roll-total", { n: 2 }, async (u) => { await u.dice([[12, 10], [6, 6], [6, 6]]); return roll(u); },
      (r) => (r.total === 22 && ok(r) && r.icons === 2 ? [] : [`10 + 6 + 6 should total 22 with 2 ✦; the app says ${r.total}, ${r.icons} ✦`])),
    edge("one-icon", "success-icons", { n: 2 }, async (u) => { await u.dice([[12, 10], [6, 6], [6, 5]]); return roll(u); },
      (r) => (r.icons === 1 ? [] : [`one 6 should be one ✦; the app counts ${r.icons}`])),
    edge("five-is-no-icon", "success-icons", { n: 2 }, async (u) => { await u.dice([[12, 10], [6, 5], [6, 5]]); return roll(u); },
      (r) => (r.icons === 0 ? [] : [`5s are not ✦; the app counts ${r.icons}`])),
    edge("favoured-takes-higher", "feat-favour", { n: 1, fav: "fav" }, async (u) => { await u.dice([[12, 3], [12, 9], [6, 1]]); return roll(u); },
      (r) => (String(r.face) === "9" ? [] : [`Favoured with 3 and 9 should keep 9; the app kept ${r.face}`])),
    edge("favoured-eye-and-five", "feat-favour", { n: 1, fav: "fav" }, async (u) => { await u.dice([[12, 11], [12, 5], [6, 1]]); return roll(u); },
      (r) => (String(r.face) === "5" ? [] : [`Favoured with the Eye and 5 should keep 5; the app kept ${r.face}`])),
    edge("ill-favoured-takes-lower", "feat-favour", { n: 1, fav: "ill" }, async (u) => { await u.dice([[12, 3], [12, 9], [6, 1]]); return roll(u); },
      (r) => (String(r.face) === "3" ? [] : [`Ill-Favoured with 3 and 9 should keep 3; the app kept ${r.face}`])),
    edge("ill-favoured-rune-and-one", "feat-favour", { n: 1, fav: "ill" }, async (u) => { await u.dice([[12, 12], [12, 1], [6, 1]]); return roll(u); },
      (r) => (String(r.face) === "1" ? [] : [`Ill-Favoured with the Rune and 1 should keep 1; the app kept ${r.face}`])),
    edge("weary-low-dice-count-nothing", "weary", { n: 2, weary: true }, async (u) => { await u.dice([[12, 10], [6, 3], [6, 1]]); return roll(u); },
      (r) => (r.total === 10 ? [] : [`Weary: 10 with a 3 and a 1 should total 10; the app says ${r.total}`]), "Core Rules — Conditions (Weary)"),
    edge("weary-four-still-counts", "weary", { n: 2, weary: true }, async (u) => { await u.dice([[12, 10], [6, 4], [6, 3]]); return roll(u); },
      (r) => (r.total === 14 ? [] : [`Weary: 10 with a 4 and a 3 should total 14; the app says ${r.total}`]), "Core Rules — Conditions (Weary)"),
    edge("miserable-eye-fails", "miserable-eye", { n: 3, miserable: true }, async (u) => { await u.dice([[12, 11], [6, 6], [6, 6], [6, 6]]); return roll(u); },
      (r) => (!ok(r) ? [] : [`Miserable and the Eye should fail whatever the dice; the app says ${r.outcome} (total ${r.total})`]), "Core Rules — Conditions (Miserable)"),
    edge("miserable-without-eye", "miserable-eye", { n: 3, miserable: true }, async (u) => { await u.dice([[12, 10], [6, 6], [6, 6], [6, 6]]); return roll(u); },
      (r) => (ok(r) ? [] : [`Miserable alone does not fail a 28; the app says ${r.outcome}`]), "Core Rules — Conditions (Miserable)"),
  ],

  random: [
    { id: "built-hero", rule: "derived-stats", rules: ["derived-stats", "attr-sets", "attribute-tn"], count: 44,
      async make(u) {
        u._n = (u._n || 0) + 1;
        if (!(await u.has("culture-pick"))) {
          await u.waitFor("first-hero", null, 4000);
          await u.tap("nav", { where: { group: "hero" } });
          await u.tap("tab", { where: { tab: "build" } });
        }
        const opts = ((await u.read("culture-pick")) || {}).options.filter((o) => o.value && !o.disabled);
        const c = opts[(u._n - 1) % opts.length];
        await u.choose("culture-pick", c.value);
        await u.wait(120);
        const sets = (((await u.read("attr-set")) || {}).options || []).filter((o) => /^\d$/.test(o.value));
        const set = u._n <= opts.length ? sets[0] : sets[Math.floor(Math.random() * sets.length)];
        if (set) await u.choose("attr-set", set.value);
        await u.tap("apply-culture");
        await answer(u, /Apply|Yes|Replace|Overwrite/);
        if (await u.has("kings-str")) await u.tap("kings-str");
        await u.wait(150);
        await u.closeDialogs();
        const d = await u.eval(() => ({ ...document.body.dataset }));
        return { label: `${c.value}, set ${set ? set.text : "?"}`, culture: d.botCulture, str: +d.botStr, hrt: +d.botHrt, wit: +d.botWit,
          strtn: +d.botStrtn, hrttn: +d.botHrttn, wittn: +d.botWittn, endmax: +d.botEndmax, hopemax: +d.botHopemax, parry: +d.botParry, strider: d.botStrider === "true" };
      },
      check(h) {
        const p = [];
        const sum = h.str + h.hrt + h.wit, want = 14 + (PLUS_ONE.has(h.culture) ? 1 : 0);
        if (sum !== want) p.push(`${h.culture}: attributes add up to ${sum}, the book's sets give ${want}`);
        const base = h.strider ? 18 : 20;
        for (const [a, t] of [["str", "strtn"], ["hrt", "hrttn"], ["wit", "wittn"]]) if (h[t] !== base - h[a]) p.push(`${h.culture}: ${a} ${h[a]} should give TN ${base - h[a]}, the app shows ${h[t]}`);
        const b = CULTURE_BONUS[h.culture];
        if (b) {
          if (b[0] != null && h.endmax !== h.str + b[0]) p.push(`${h.culture}: Endurance should be Strength + ${b[0]} = ${h.str + b[0]}, the app shows ${h.endmax}`);
          if (b[1] != null && h.hopemax !== h.hrt + b[1]) p.push(`${h.culture}: Hope should be Heart + ${b[1]} = ${h.hrt + b[1]}, the app shows ${h.hopemax}`);
          if (b[2] != null && h.parry !== h.wit + b[2]) p.push(`${h.culture}: Parry should be Wits + ${b[2]} = ${h.wit + b[2]}, the app shows ${h.parry}`);
        }
        return p;
      } },
  ],

  // Planted changes to the culture numbers: the built-hero check must notice each.
  data: [
    { file: "src/02-data.js", pattern: CORE + "endBonus: (\\d+), hopeBonus" },
    { file: "src/02-data.js", pattern: CORE + "endBonus: \\d+, hopeBonus: (\\d+)" },
    { file: "src/02-data.js", pattern: CORE + "endBonus: \\d+, hopeBonus: \\d+, parryBonus: (\\d+)" },
    { file: "src/02-data.js", pattern: "attrSets: \\[\\[(\\d+)" },
    { file: "src/02-data.js", pattern: lb(["Beornings", "Woodmen of Wilderland", "Dwarves of Nogrod and Belegost", "High Elves of Rivendell"]) + "endBonus: (\\d+), hopeBonus" },
    { file: "src/02-data.js", pattern: lb(["Beornings", "High Elves of Rivendell"]) + "endBonus: \\d+, hopeBonus: (\\d+)" },
    { file: "src/02-data.js", pattern: lb(["Beornings", "Elves of Mirkwood"]) + "endBonus: \\d+, hopeBonus: \\d+, parryBonus: (\\d+)" },
  ],
};

module.exports.screenMap = {
  "tool-dice": { css: '.tool-tile[data-tool="dice"]' },
  "roll-dice": { css: '#panel-dice .roll-btn[onclick="rollDice()"]' },
  "weary-tog": { css: "#weary-tog" },
  "miser-tog": { css: "#miser-tog" },
  "kings-str": { css: "#kings-overlay.show button[onclick=\"pickKingsOfMen('str')\"]" },
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((n) => [`dice-n-${n}`, { css: `#success-count .seg-btn[data-val="${n}"]` }])),
  ...Object.fromEntries(["ill", "normal", "fav"].map((v) => [`feat-${v}`, { css: `#fav-pick .seg-btn[data-val="${v}"]` }])),
  ...Object.fromEntries(["str", "hrt", "wit"].map((v) => [`tn-${v}`, { css: `#tn-pick .seg-btn[data-val="${v}"]` }])),
};
