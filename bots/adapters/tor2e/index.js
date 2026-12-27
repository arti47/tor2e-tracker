/* tor2e adapter for play-bots — The One Ring 2E tracker (this repo). Everything about this game
   and this app; the engine is arti47/play-bots (never edit it here).

   Modes
     solo-strider   one hero, Strider Mode, played through ▶ Play only
     solo-moria     one hero, the Moria campaign (with its Band), through ▶ Play only
     p2-gm-tabs     a Loremaster bot and 2 player bots, a phone each (fakefire + database.rules.json)
     p3-gm-tabs     the same with 3 players
   Heroes: seat 1 a ready-made hero from the first-run cards, seat 2 built in the Build wizard,
   seat 3 a Starter Set hero; solo alternates by seed.
   The referee (referee.js) re-works every roll and every blow from the rules; invariants hold
   after every action. */
const F = require("./flows");
const ref = require("./referee");
const T = require("./table");
const RB = require("./rulebook");
const UI = require("./ui");

/* The real database.rules.json, with one change for play-bots' stand-in Firebase (fakefire):
   `.info/connected` is always readable in real Firebase, but fakefire checks it against the rules
   (a gap to fix in arti47/play-bots, not here). Every other rule — including the owner-filtered
   `query` read of /characters, which fakefire on main now evaluates — is enforced as deployed. */
function fakefireRules() {
  const fs = require("fs"), path = require("path"), os = require("os");
  const rules = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../database.rules.json"), "utf8"));
  rules.rules[".info"] = { ".read": true };
  const out = path.join(os.tmpdir(), "tor2e-bots-rules.json");
  fs.writeFileSync(out, JSON.stringify(rules));
  return out;
}

const SOLO = ["solo-strider", "solo-moria"];   // where the mutants are played (fast; both reach fights)
const MODES = ["solo-strider", "solo-moria", "p2-gm-tabs", "p3-gm-tabs"];
const isTable = (m) => /gm-tabs$/.test(m);
const nPlayers = (m) => (m === "p3-gm-tabs" ? 3 : m === "p2-gm-tabs" ? 2 : 1);

// What each Play choice is, as an intent the play styles weigh.
const INTENT = {
  playFight: "attack", playChamberFight: "attack",
  playAttempt: "try", playChamberChallenge: "try", playEventRoll: "try", playPeril: "try", playChamberSlip: "try",
  playSetOut: "travel", playTravel: "travel", playArrive: "travel", playSetOutHome: "travel", playArriveHome: "travel",
  playEvent: "travel", playNextAdventure: "quest", playExploreChamber: "travel", playOpenScene: "other",
  playRest: "rest", playFirstAid: "rest", heroComeRound: "rest", playFellowship: "rest",
  playAsk: "ask", playAskAround: "ask", playLookAround: "ask", playCouncil: "npc",
  playEventSkip: "other", playChamberPass: "other",
};
// Never picked by a scripted bot: they leave the story (the saga's end, the roster).
const NEVER = new Set(["sagaEnd", "openRoster", "sagaReopen"]);
// Always taken when offered: something the rules say is owed now.
const OWED = new Set(["triggerBoutNow", "rollRevelationEpisode", "heroComeRound"]);

async function lastSeq(ctx) { return Number((await F.app(ctx)).rollSeq || 0); }

// Referee every roll recorded since `since`.
async function refereeRolls(ctx, bot, since) {
  const a = await F.app(ctx);
  let recs = []; try { recs = JSON.parse(a.rolls || "[]"); } catch (_) {}
  for (const r of recs.filter((x) => x.seq > since)) {
    await ref.report(ctx, bot, ref.roll(r)); await ref.report(ctx, bot, ref.combat(r));
    ctx.mem.stats.rolls = (ctx.mem.stats.rolls || 0) + 1;
  }
}

// One move on ▶ Play: read the story, pick a choice by play style, see it through.
async function playMove(ctx, bot) {
  if ((await F.app(ctx)).tab !== "play") await ctx.need(bot, "nav", { where: { group: "play" } }, "Back to the story:");
  await F.readBeats(ctx, bot);
  if (await ctx.screen.has("board-foe")) return fightMove(ctx, bot);
  const cards = (await F.choices(ctx)).filter((c) => !c.disabled && !NEVER.has(c.act));
  if (!cards.length && (await ctx.screen.has("scene-act"))) return sceneMove(ctx, bot);
  if (!cards.length) { await ctx.find("stall", "▶ Play offers nothing to do", (await F.app(ctx)).step || "", bot); return false; }
  const owed = cards.find((c) => OWED.has(c.act));
  let pick = owed;
  if (!pick) {
    const by = {};
    for (const c of cards) (by[INTENT[c.act] || "other"] = by[INTENT[c.act] || "other"] || []).push(c);
    // The road is the spine of an adventure: lean on it so a session gets somewhere.
    const intent = ctx.intent(bot, Object.keys(by));
    pick = ctx.rng.pick(by[intent]);
  }
  const since = await lastSeq(ctx);
  ctx.log(bot, `chooses "${pick.short}" (${pick.act})`);
  if (!(await ctx.need(bot, "choice", { where: { act: pick.act } }, "Play:"))) return false;
  bot._say = "";
  // A fight: the app suggests a foe; the cautious ask for an easier one first.
  if (await ctx.screen.waitFor("foe-fight", null, 500)) {
    if (bot.style === "cautious" && (await ctx.screen.has("foe-easier"))) await ctx.screen.tap("foe-easier", { timeout: 300 });
    await ctx.need(bot, "foe-fight", null, "Fight the suggested foe:");
    ctx.mem.stats.fights = (ctx.mem.stats.fights || 0) + 1;
  }
  await F.settleScreen(ctx, bot, dialogPolicy(ctx, bot), 700);
  await F.readBeats(ctx, bot);
  await refereeRolls(ctx, bot, since);
  ctx.mem.stats.moves = (ctx.mem.stats.moves || 0) + 1;
  return true;
}

// How a bot answers the app's questions in play.
function dialogPolicy(ctx, bot) {
  return (m) => {
    const labels = m.btns.map((b) => b.label);
    // A Piercing Blow: roll Protection (the rules say you do).
    if (labels.includes("Roll Protection")) return "Roll Protection";
    // Try something: pick one of the plain-language actions.
    if (/What do you do\?/.test(m.title)) { const opts = m.btns.filter((b) => !b.cancel); return ctx.rng.pick(opts).label; }
    // Hope: the cautious keep it, the rest spend it now and then.
    if (labels.some((l) => /Hope/.test(l))) { const spend = m.btns.find((b) => /Spend|Hope/.test(b.label) && !b.cancel); if (spend && ctx.rng.chance(bot.style === "cautious" ? 0.1 : 0.35)) return spend.label; const no = m.btns.find((b) => b.cancel); return no ? no.label : null; }
    // Anything that would end the saga or delete a hero: no.
    if (/end your saga|delete|retire|abandon/i.test(m.title + " " + m.body)) { const no = m.btns.find((b) => b.cancel); if (no) return no.label; }
    // Otherwise pick at random among the offered routes (a choice dialog), or the yes —
    // never one that leaves ▶ Play for another tab (these bots play through Play only).
    const leaves = (b) => /Plan it in full|\btab\b|\bBand page\b|Take me there|Open the|Go to/i.test(b.label);
    const nonCancel = m.btns.filter((b) => !b.cancel && !leaves(b));
    if (!nonCancel.length) { const stay = m.btns.find((b) => !leaves(b)); return stay ? stay.label : null; }
    return nonCancel.length > 1 ? ctx.rng.pick(nonCancel).label : nonCancel[0].label;
  };
}

// A scene played on ▶ Play (a council, a long task, the Fellowship Phase): its own controls.
async function sceneMove(ctx, bot) {
  const acts = (await ctx.screen.all("scene-act")).filter((a) => !a.disabled);
  const by = (re) => acts.filter((a) => re.test(a.act));
  const pick =
    (ctx.rng.chance(0.5) && by(/^close(Council|SkillEndeavour)AndReset$/)[0]) ||
    by(/^playEndScene$/).find((a) => a.done === "true") ||
    ctx.rng.pick(by(/^(startCouncil|startSkillEndeavour)$/)) ||
    by(/^sbFitDone$/)[0] ||
    ctx.rng.pick(by(/^roll(Council|Endeavour|SkillEndeavour)/)) ||
    ctx.rng.pick(by(/^finalize/)) ||
    ctx.rng.pick(by(/^fpShadowPick$/)) ||
    by(/^fpComplete$/)[0] || by(/^fpNextStep$/)[0] ||
    by(/^playEndScene$/)[0];
  if (!pick) { await ctx.find("stall", "A scene on ▶ Play with nothing to press", acts.map((a) => a.act).join(", "), bot); return false; }
  const since = await lastSeq(ctx);
  ctx.log(bot, `in the scene: ${pick.act}${pick.skill ? " " + pick.skill : ""}${pick.outcome ? " (" + pick.outcome + ")" : ""}`);
  await ctx.need(bot, "scene-act", { where: { act: pick.act, ...(pick.skill ? { skill: pick.skill } : {}), ...(pick.outcome ? { outcome: pick.outcome } : {}) } }, "Scene:");
  await F.settleScreen(ctx, bot, dialogPolicy(ctx, bot), 600);
  await F.readBeats(ctx, bot);
  await refereeRolls(ctx, bot, since);
  ctx.mem.stats.scenes = (ctx.mem.stats.scenes || 0) + 1;
  return true;
}

// A fight on the board: pick a stance now and then, strike a standing foe, let the foes answer.
async function fightMove(ctx, bot) {
  const round = await ctx.screen.read("board-round");
  if (round && round.busy === "true") { await F.wait(ctx, 400); return true; }
  if (round && round.turn !== "hero") {
    const since0 = await lastSeq(ctx);
    if (await ctx.screen.has("board-go-on")) {
      await ctx.need(bot, "board-go-on", null, "Fight:");
      for (let k = 0; k < 30; k++) { await F.settleScreen(ctx, bot, dialogPolicy(ctx, bot), 300); const r = await ctx.screen.read("board-round"); if (!r || r.busy !== "true") break; }
      await refereeRolls(ctx, bot, since0);
      const a = await F.app(ctx);
      // The owner's ruling (2026-11-29, after Moria's Battle rule): a lone hero struck down ends the fight.
      if (a.end === "0") await ctx.verify(bot, "lone-hero-falls", Number(a.foes) > 0 ? [{ type: "rules", message: "The lone hero is down and the fight goes on — it should end with them", detail: `${a.foes} foe(s) still standing; ${a.dying === "true" ? "Dying" : "Unconscious"}` }] : []);
      return true;
    }
    await F.settleScreen(ctx, bot, dialogPolicy(ctx, bot), 900);
    const r2 = await ctx.screen.read("board-round");
    if (r2 && r2.turn !== "hero" && r2.busy !== "true") await ctx.find("stall", "The fight is on the foes' turn and nothing moves it on", "", bot);
    return true;
  }
  const since = await lastSeq(ctx);
  if (ctx.rng.chance(0.2)) {
    const st = ctx.rng.pick(["forward", "open", "defensive"].concat(bot.style === "cautious" ? ["defensive"] : ["forward"]));
    await ctx.screen.tap("board-stance", { where: { stance: st }, timeout: 300 });
  }
  const foes = (await ctx.screen.all("board-foe")).filter((f) => f.slain !== "true" && !f.disabled);
  if (!foes.length) { await F.settleScreen(ctx, bot, dialogPolicy(ctx, bot), 600); return true; }
  const f = ctx.rng.pick(foes);
  ctx.log(bot, `strikes at ${f.name} (End ${f.end}/${f.endmax})`);
  await ctx.need(bot, "board-foe", { where: { id: f.id } }, "Fight:");
  // the foes answer on their own, one blow at a time
  for (let k = 0; k < 30; k++) {
    await F.settleScreen(ctx, bot, dialogPolicy(ctx, bot), 300);
    const r = await ctx.screen.read("board-round");
    if (!r || (r.busy !== "true" && r.turn === "hero")) break;
  }
  await F.readBeats(ctx, bot);
  await refereeRolls(ctx, bot, since);
  { let recs = []; try { recs = JSON.parse((await F.app(ctx)).rolls || "[]"); } catch (_) {}
    const mine = recs.filter((r) => r.seq > since && r.ctx);
    if (!mine.length) await ctx.find("stall", `Struck at ${f.name} and no blow was rolled`, "", bot);
    for (const r of mine) ctx.log(bot, r.ctx === "attack" ? `  you → ${r.foe}: ${r.total ?? "★"} vs ${r.tn}, ${r.hit ? "hit" : "miss"}${r.weary ? " (Weary)" : ""}` : `  ${r.foe} → you: ${r.total ?? "👁"} vs ${r.tn}, ${r.hit ? "hit" : "miss"}`); }
  ctx.mem.stats.blows = (ctx.mem.stats.blows || 0) + 1;
  return true;
}

module.exports = {
  name: "tor2e-tracker",
  appRoot: ".",
  entry: "/index.html",
  viewport: { width: 390, height: 844 },
  blockRoutes: ["**/firebasejs/**"],
  modes: MODES,
  quickModes: ["solo-strider", "solo-moria", "p2-gm-tabs"],
  quick: { sessions: 1, scenes: 3, beats: 8 },
  // The rules inventory (rules.js, written from the rulebook) and planted bugs that prove the
  // referee catches them: `npx play-bots mutate`. Each mutant breaks one rule in a served file.
  rules: require("./rules"),
  mutants: [
    { id: "favoured-keeps-worst", rule: "feat-favour", file: "src/04-render.js",
      find: "const chosen = (fav === 'ill') ? featRolls[featRolls.length - 1] : featRolls[0];",
      replace: "const chosen = (fav === 'fav') ? featRolls[featRolls.length - 1] : featRolls[0];", modes: SOLO },
    { id: "five-is-an-icon", rule: "success-icons", file: "src/04-render.js",
      find: "successRolls.push({ value: v, icon: v === 6, wearied: weary && v <= 3 });",
      replace: "successRolls.push({ value: v, icon: v >= 5, wearied: weary && v <= 3 });", modes: SOLO },
    // No mutant for miserable-eye or despair: the quick runs never make a hero Miserable or
    // Despairing, so a planted bug there would be missed for want of the moment, not the check.
    { id: "foe-feat-not-reversed", rule: "foe-feat", file: "src/04-render.js",
      find: "const autoWin = foe ? chosen.special === 'eye' : chosen.special === 'rune';",
      replace: "const autoWin = chosen.special === 'rune';", modes: SOLO },
    { id: "weary-ignores-load", rule: "weary", file: "src/04-render.js",
      find: "  return end <= load;",
      replace: "  return false;", modes: SOLO },
    { id: "tn-ignores-strider", rule: "attribute-tn", file: "src/01-core.js",
      find: "const base = (char.striderMode ? 18 : 20) - (parseInt(rating) || 0);",
      replace: "const base = 20 - (parseInt(rating) || 0);", modes: SOLO },
    { id: "attack-tn-no-parry", rule: "attack-tn", file: "src/05-combat-build.js",
      find: "const tn = (parseInt(char.strTN) || 0) + (parseInt(f.parry) || 0);",
      replace: "const tn = (parseInt(char.strTN) || 0);", modes: SOLO },
    { id: "attack-damage-plus-one", rule: "attack-damage", file: "src/05-combat-build.js",
      find: "f.endCur = Math.max(0, (parseInt(f.endCur) || 0) - dmg);",
      replace: "f.endCur = Math.max(0, (parseInt(f.endCur) || 0) - dmg - 1);", modes: SOLO },
    // The Parry, not the shield: most ready-made heroes carry no shield, so a shield bug can hide.
    { id: "foe-tn-no-parry", rule: "foe-attack-tn", file: "src/05-combat-build.js",
      find: "const tn = (parseInt(char.parry) || 0) + shield + (volley ? shield : 0);",
      replace: "const tn = shield + (volley ? shield : 0);", modes: SOLO },
    { id: "forward-gives-no-die", rule: "foe-stance-dice", file: "src/05-combat-build.js",
      find: "if (!ranged && char.stance === 'forward') { atkDice += 1; stanceNote += ' · you Forward +1d'; }",
      replace: "if (!ranged && char.stance === 'forward') { stanceNote += ' · you Forward +1d'; }", modes: SOLO },
    { id: "foe-damage-doubled", rule: "foe-damage", file: "src/05-combat-build.js",
      find: "char.endCur = Math.max(0, (parseInt(char.endCur) || 0) - dmg);",
      replace: "char.endCur = Math.max(0, (parseInt(char.endCur) || 0) - dmg * 2);", modes: SOLO },
  ],
  full: { sessions: 3, scenes: 4, beats: 14 },
  modeLabel: (m) => ({ "solo-strider": "Solo — Strider Mode", "solo-moria": "Solo — the Moria campaign", "p2-gm-tabs": "Table — Loremaster + 2 players, a phone each", "p3-gm-tabs": "Table — Loremaster + 3 players, a phone each" }[m] || m),
  seats: (m) => (isTable(m)
    ? [{ role: "gm", seat: 0, device: 0 }, ...Array.from({ length: nPlayers(m) }, (_, i) => ({ role: "player", seat: i + 1, device: i + 1 }))]
    : [{ role: "player", seat: 1 }]),
  network: (m) => (isTable(m) ? { devices: ["Loremaster's phone", ...Array.from({ length: nPlayers(m) }, (_, i) => `P${i + 1}'s phone`)], rulesFile: fakefireRules(), sdk: "**/firebasejs/**",
    // A join code is read by whoever types it, before they are a member: that is how joining works.
    // Only one code at a time can be read (there is no read rule on /joinCodes itself, so no list).
    public: ["^/joinCodes/"] } : null),

  // Device storage before the app boots: no tutorial offer, no tips, no sound.
  initScript() {
    // Guided turns at a place (Want · Do · Read · Write) replace the cards the play and UX bots tap:
    // off for them; the understanding bots turn them on (bots.guided), since a newcomer meets them.
    return `(() => { try { window._guidedOff = localStorage.getItem("bots.guided") !== "1"; if (localStorage.getItem("bots.init")) return; localStorage.setItem("bots.init", "1");
      localStorage.setItem("tor2e-tutorial", JSON.stringify({ completed: {}, offered: true }));
      localStorage.setItem("tor2e-sound", "0"); } catch (_) {} })();`;
  },

  screenMap: {
    "dialog-close": { css: ".menu-overlay.show button.close" },
    toast: { css: ".toast" },
    ...RB.screenMap,
    ...UI.screenMap,
  },

  styleHints: { fighter: {}, caster: {}, cautious: {}, chaos: {} },

  async setup(ctx) {
    ctx.mem.stats = ctx.mem.stats || {};
    if (isTable(ctx.mode)) return T.setup(ctx);
    const p = ctx.bots[0];
    // Solo alternates the hero source by seed: the first row (Player Heroes) or the Starter Set.
    await ctx.act(p, "picks a ready-made hero", async () => {
      const starter = ctx.seed % 2 === 1;
      const ok = await F.pickHero(ctx, p, starter ? "Shire Starter Set" : "Player Heroes");
      if (!ok) await ctx.find("stall", "Picking a hero did not begin the saga", "", p);
    });
    await ctx.act(p, ctx.mode === "solo-moria" ? "starts the Moria campaign" : "turns on Strider Mode", async () => {
      const ok = await F.soloMode(ctx, p, ctx.mode === "solo-moria" ? "moria" : "strider");
      if (!ok) await ctx.find("stall", "The solo mode did not turn on", "", p);
    });
  },

  async playSession(ctx, si) {
    if (isTable(ctx.mode)) return T.playSession(ctx, si);
    const p = ctx.bots[0];
    const n = ctx.opts.beats * ctx.opts.scenes;
    for (let k = 0; k < n; k++) {
      const a = await F.app(ctx);
      if (a.ended === "true" || a.retired === "true") break;
      await ctx.act(p, `plays (move ${k + 1})`, () => playMove(ctx, p));
    }
  },

  async finish(ctx) { if (isTable(ctx.mode)) return T.finish(ctx); },

  // The story the bots wrote: the Play feed lines.
  async story(ctx) {
    if (isTable(ctx.mode)) {
      const rows = await ctx.page.evaluate(() => [...document.querySelectorAll(".tbl-feed .tbl-frow")].map((e) => (e.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean).reverse()).catch(() => []);
      return rows.map((t) => ({ kind: "table", text: t }));
    }
    const lines = await ctx.page.evaluate(() => [...document.querySelectorAll("#play-body .play-feed p, #play-body .play-feed > div")].map((e) => (e.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean).slice(-60)).catch(() => []);
    return lines.map((t) => ({ kind: "story", text: t }));
  },

  async invariants(ctx) {
    const out = [];
    const wide = await ctx.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 0);
    if (wide > 2) out.push({ message: `The page scrolls sideways (${wide}px)` });
    const a = await F.app(ctx);
    if (!a.culture) return out;
    const n = ref.num;
    if (n(a.end) < 0 || n(a.end) > n(a.endmax)) out.push({ message: `Endurance ${a.end} outside 0–${a.endmax}` });
    if (n(a.hope) < 0 || n(a.hope) > n(a.hopemax)) out.push({ message: `Hope ${a.hope} outside 0–${a.hopemax}` });
    if (n(a.shadow) + n(a.scars) > n(a.hopemax)) out.push({ message: `Shadow ${a.shadow} + Scars ${a.scars} above Max Hope ${a.hopemax}` });
    if (n(a.fatigue) < 0 || n(a.shadow) < 0) out.push({ message: `A negative pool: Fatigue ${a.fatigue}, Shadow ${a.shadow}` });
    if (a.journey === "true" && (n(a.hex) < 0 || n(a.hex) > n(a.hexes))) out.push({ message: `Journey progress ${a.hex} of ${a.hexes}` });
    if (n(a.end) === 0 && a.dying !== "true" && n(a.endmax) > 0) { /* unconscious, not dying: fine */ }
    // Counted as a check that ran; what it found is reported with the invariants (which know the action).
    for (const [id, list] of Object.entries(ref.tns(a))) { await ctx.verify(null, id, []); out.push(...list); }
    if (ctx.mode === "solo-strider" && a.strider !== "true" && ctx.stepNo() > 2) out.push({ message: "Strider Mode turned itself off" });
    if (ctx.mode === "solo-moria" && a.moria !== "true" && ctx.stepNo() > 2) out.push({ message: "The Moria campaign turned itself off" });
    return out;
  },

  ux: require("./ux"),

  // Understanding checks (npm run bots:understand): does a person who has never played know
  // what to do on each screen? Every screen with what is true there (for marking only).
  understand: require("./understand"),

  // Free exploration (npm run bots:explore): random taps reach every screen but these two, which
  // take several deliberate steps (set out, then travel; something attacks, then fight it) — the
  // play bots and the UX tasks reach both.
  explore: { accept: [{ kind: "unreached", screen: "Play · journey" }, { kind: "unreached", screen: "Play · fight" }] },

  // Rules checks (npm run bots:rules): dice odds through the Dice page's Roll button, edge values
  // with set dice, heroes made on the Build page, planted changes to the culture numbers.
  rulebook: { mode: "solo-strider", ...RB, screenMap: undefined },

  // UI checks (npm run bots:ui): every main screen as an approved picture, odd screens, longer text.
  ui: { ...UI, screenMap: undefined },

  drive: {
    route: "() => (document.body.dataset.botTab || 'play')",
    stateLines: "() => { const d = document.body.dataset; return [`${d.botHero || 'no hero'} · End ${d.botEnd}/${d.botEndmax} · Hope ${d.botHope}/${d.botHopemax} · Shadow ${d.botShadow}+${d.botScars} · Fatigue ${d.botFatigue}`, `saga ${d.botSaga} · step ${d.botStep} · journey ${d.botJourney} ${d.botHex}/${d.botHexes} · foes ${d.botFoes}`]; }",
  },
};
