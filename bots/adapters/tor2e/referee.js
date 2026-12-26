/* tor2e referee — the rules, worked out again from what the app records, written from the
   RULEBOOK (The One Ring 2nd Edition, Core Rules; Strider Mode), never copied from the app's code.
   Only rules the owner has confirmed are refereed here (see CLAUDE.md, GOTCHA 2):

   A hero's roll (Core Rules, "Action resolution"):
     - The Feat die: the Eye counts 0, the Gandalf Rune is an automatic success.
       Favoured = roll two, keep the best; Ill-Favoured = keep the worst (Rune best, Eye worst).
     - Success dice: each adds its number; a 6 is a success icon (✦).
     - Weary: a Success die showing 1, 2 or 3 counts 0. A hero is Weary when the condition is set
       or when Endurance ≤ Load + Fatigue.
     - Miserable: an Eye on the Feat die is an automatic failure.
     - Despair (Shadow + Scars ≥ Max Hope): every Feat roll is Ill-Favoured (Favoured cancels it).
     - Success when the total ≥ the TN.
   An adversary's roll reads the Feat die the other way round: the Eye is its automatic success,
   the Rune counts 0. No hero condition applies to it.
   Combat:
     - A hero's attack TN = the hero's Strength TN + the foe's Parry. A hit costs the foe the
       weapon's Damage in Endurance (never below 0).
     - A foe's attack TN = the hero's Parry + shield (the shield counts twice against an Opening
       Volley of missiles). The hero's stance moves the foe's dice: Forward +1, Defensive −1.
       A hit costs the hero the attack's Damage in Endurance (never below 0).
   Attribute TNs: 20 − Rating (18 − Rating in Strider Mode), before standing adjustments.

   Each check returns { ruleId: findings } (see sink() below); report() sends them through
   ctx.verify so the rules-coverage matrix counts every check that ran. The inventory is rules.js. */
const num = (v) => (v === undefined || v === null || v === "" ? null : Number(v));
const fv = (f) => (f === "eye" ? 0 : f === "rune" ? 11 : f === "gw" ? 11 : Number(f));   // a hero's face value
const score = (f) => (f === "rune" ? 100 : f === "eye" ? -100 : fv(f));                   // which face is "best" for a hero

function heroWeary(at) { return !!at && (at.wearyFlag || at.end <= at.load + at.fatigue); }

/* Every check reports under a rule id from the inventory (rules.js): the result of a check is
   { ruleId: [findings] } — the id is present whenever the check RAN, with an empty list when the
   app was right, so the coverage matrix counts it as exercised. */
function sink() {
  const by = {};
  return { by, ran: (id) => { by[id] = by[id] || []; }, say: (id, f) => { (by[id] = by[id] || []).push(f); } };
}

/** Re-work one roll record. */
function roll(r) {
  const k = sink();
  if (!r || !Array.isArray(r.dice) || !Array.isArray(r.feats)) return k.by;
  const say = (id, m) => k.say(id, { type: "rules", message: `${r.label || r.kind}: ${m}`, detail: JSON.stringify(r) });
  const foe = r.kind === "foe" || r.kind === "foe-protection";
  const hero = !foe;

  // Which Feat face was kept.
  if (r.fav !== "magical") {
    k.ran("feat-favour");
    if (r.feats.length === 1 && r.fav && r.fav !== "normal") say("feat-favour", `rolled one Feat die while ${r.fav === "fav" ? "Favoured" : "Ill-Favoured"} (two are rolled)`);
    if (r.feats.length === 2 && r.fav === "normal") say("feat-favour", "rolled two Feat dice on a normal roll");
    if (hero && r.feats.length === 2) {
      const best = r.feats.reduce((a, b) => (score(b) > score(a) ? b : a));
      const worst = r.feats.reduce((a, b) => (score(b) < score(a) ? b : a));
      const want = r.fav === "ill" ? worst : best;
      if (score(want) !== score(r.face)) say("feat-favour", `kept the Feat die ${r.face} of [${r.feats.join(", ")}] — ${r.fav === "ill" ? "Ill-Favoured keeps the worst" : "Favoured keeps the best"} (${want})`);
    }
  }
  // Despair: a hero's roll is never Favoured while Shadow + Scars ≥ Max Hope.
  if (hero && r.kind === "hero" && r.at && r.at.hopeMax > 0 && r.at.shadow + r.at.scars >= r.at.hopeMax) {
    k.ran("despair");
    if (r.fav === "fav") say("despair", `was Favoured while in Despair (Shadow ${r.at.shadow} + Scars ${r.at.scars} ≥ Max Hope ${r.at.hopeMax}) — Despair makes every Feat roll Ill-Favoured`);
  }

  // Weary is the hero's state at the roll, whichever way the app worked it out.
  const weary = hero && heroWeary(r.at);
  if (hero && r.at) {
    k.ran("weary");
    if (weary !== !!r.weary) say("weary", weary ? `the hero was Weary (Endurance ${r.at.end} ≤ Load ${r.at.load} + Fatigue ${r.at.fatigue}${r.at.wearyFlag ? ", or the condition" : ""}) but the roll was not` : "was rolled Weary though the hero was not");
  }
  if (foe) { k.ran("foe-feat"); if (r.weary) say("foe-feat", "an adversary's dice were rolled Weary"); }

  // Icons and the total.
  const icons = r.dice.filter((v) => v === 6).length;
  k.ran("success-icons");
  if (num(r.icons) !== icons) say("success-icons", `${icons} sixes but ${r.icons} success icons`);
  const counted = r.dice.reduce((s, v) => s + ((hero && weary && v <= 3) ? 0 : v), 0);
  let autoWin, autoFail = false, featVal;
  if (foe) { autoWin = r.face === "eye"; featVal = r.face === "rune" ? 0 : r.face === "gw" ? 1 : Number(r.face); }
  else { autoWin = r.face === "rune"; featVal = fv(r.face); autoFail = r.face === "eye" && (r.at ? r.at.miserable : r.miserable); }
  // A total or outcome that went wrong is put down to the most particular rule in play.
  const rule = foe ? "foe-feat" : autoFail ? "miserable-eye" : (r.face === "eye" || r.face === "rune" || r.face === "gw") ? "feat-eye-rune" : "roll-total";
  k.ran(rule);
  const bonus = num(r.bonus) || 0;
  const total = autoWin ? null : featVal + counted + bonus;
  if (!autoWin && num(r.total) !== total) say(rule, `Feat ${r.face} + dice [${r.dice.join(", ")}]${weary ? " (Weary)" : ""}${bonus ? ` + ${bonus}` : ""} = ${total}, but the app made it ${r.total}`);
  if (r.tn === null || r.tn === undefined) return k.by;
  const ok = autoWin || (!autoFail && total >= r.tn);
  const appOk = String(r.outcome || "").startsWith("SUCCESS");
  if (ok !== appOk) say(rule, `${autoWin ? "an automatic success" : autoFail ? "an Eye while Miserable fails" : `${total} vs TN ${r.tn}`} → ${ok ? "success" : "failure"}, but the app says ${r.outcome}`);
  return k.by;
}

/** An attack's TN and what it cost (the record's ctx part). */
function combat(r) {
  const k = sink();
  if (!r || !r.ctx) return k.by;
  const say = (id, m) => k.say(id, { type: "rules", message: m, detail: JSON.stringify(r) });
  const hit = String(r.outcome || "").startsWith("SUCCESS");
  if (r.ctx === "attack") {
    k.ran("attack-tn"); k.ran("attack-damage");
    if (r.tn !== r.strTN + r.foeParry) say("attack-tn", `Your attack on ${r.foe}: TN ${r.tn}, but Strength TN ${r.strTN} + its Parry ${r.foeParry} = ${r.strTN + r.foeParry}`);
    const want = hit ? Math.max(0, r.foeEndBefore - r.dmg) : r.foeEndBefore;
    if (r.foeEndAfter !== want) say("attack-damage", `Your attack on ${r.foe} ${hit ? `hit for ${r.dmg}` : "missed"}: its Endurance ${r.foeEndBefore} → ${r.foeEndAfter}, the rules say ${want}`);
  }
  if (r.ctx === "foe-attack") {
    k.ran("foe-attack-tn"); k.ran("foe-stance-dice"); k.ran("foe-damage");
    const fend = Number(r.fend) || 0;
    const tn = r.parry + r.shield + (r.volley ? r.shield : 0) + fend;
    if (r.tn !== tn) say("foe-attack-tn", `${r.foe}'s attack: TN ${r.tn}, but your Parry ${r.parry} + shield ${r.shield}${r.volley ? " (doubled, Opening Volley)" : ""}${fend ? ` + Fend Off ${fend}` : ""} = ${tn}`);
    // Core Rules pp. 95–96: Forward and Defensive change only CLOSE-COMBAT attacks aimed at the hero;
    // a foe that shoots rolls its own dice whatever the stance.
    const st = r.ranged ? 0 : (r.stance === "forward" ? 1 : r.stance === "defensive" ? -1 : 0);
    const want = r.baseDice + st - (r.thrust ? 1 : 0) + (r.fierce ? 1 : 0);   // Fierce: "+1d", spent from the foe's Resolve
    if (r.diceN !== Math.max(0, want) || r.dice.length !== Math.max(0, want)) say("foe-stance-dice", `${r.foe} ${r.ranged ? "shot" : "struck"} with ${r.dice.length} dice against a hero in ${r.stance || "no"} stance; its ${r.baseDice}${st > 0 ? " +1" : st < 0 ? " −1" : ""}${r.thrust ? " −1 (Shield Thrust)" : ""} = ${Math.max(0, want)}${r.ranged && st === 0 && /forward|defensive/.test(r.stance) ? " (a ranged attack: the stance does not count)" : ""}`);
    // Knocked back (Core Rules, Special Damage): the hero halves the loss, rounding up.
    const lost = r.knock ? Math.ceil(r.dmg / 2) : r.dmg;
    const end = hit ? Math.max(0, r.heroEndBefore - lost) : r.heroEndBefore;
    if (r.heroEndAfter !== end) say("foe-damage", `${r.foe} ${hit ? `hit you for ${lost}${r.knock ? " (knocked back)" : ""}` : "missed"}: your Endurance ${r.heroEndBefore} → ${r.heroEndAfter}, the rules say ${end}`);
  }
  return k.by;
}

/** Attribute TNs from the ratings (only when no standing adjustment is in play). */
function tns(a) {
  const k = sink();
  if (!a || !a.culture) return k.by;
  k.ran("attribute-tn");
  let adj = {}; try { adj = JSON.parse(a.tnadj || "{}"); } catch (_) {}
  const base = a.strider === "true" ? 18 : 20;
  for (const [key, name] of [["str", "Strength"], ["hrt", "Heart"], ["wit", "Wits"]]) {
    if (num(adj[key])) continue;
    const want = base - num(a[key]);
    // A Shire Starter Set sheet prints 18 − Rating outside Strider Mode: worth a look, not a failure.
    if (num(a[key + "tn"]) === 18 - num(a[key]) && base === 20) { k.say("attribute-tn", { type: "note", message: `${name} TN ${a[key + "tn"]} = 18 − Rating outside Strider Mode (a printed Starter Set TN?)` }); continue; }
    if (num(a[key + "tn"]) !== want) k.say("attribute-tn", { type: "rules", message: `${name} TN is ${a[key + "tn"]} with a rating of ${a[key]}${a.strider === "true" ? " in Strider Mode (18 − Rating)" : " (20 − Rating)"}: should be ${want}` });
  }
  return k.by;
}

/** Report what a check found, through ctx.verify, one rule at a time. */
async function report(v, bot, by) {
  for (const [id, list] of Object.entries(by || {})) await v.verify(bot, id, list);
}

module.exports = { num, roll, combat, tns, heroWeary, report };
