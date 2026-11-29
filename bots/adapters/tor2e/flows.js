/* tor2e flows — how a bot does each thing in this app, through the screen map (taps and reads
   only, never the app's own code). The session script in index.js strings these together.

   The app's tags (data-bot="…") are listed in index.js → screenMap and in CLAUDE.md. Readings
   live on <body data-bot="app">: the hero's numbers and a ledger of the last rolls. */
const wait = (ctx, ms = 120) => ctx.page.waitForTimeout(ms);

/** The app's readings (body). Numbers come back as strings; num() them. */
async function app(ctx) { return (await ctx.screen.read("app")) || {}; }
const num = (v) => (v === undefined || v === null || v === "" ? null : Number(v));

/* ---------- Dialogs ----------
   Every question the app asks is the styled modal: a title, a body and labelled buttons.
   policy(m) returns a button label (or a RegExp) to press; null = the first non-cancel button. */
async function modal(ctx) {
  if (!(await ctx.screen.has("modal-btn"))) return null;
  const btns = await ctx.screen.all("modal-btn");
  const title = ((await ctx.screen.read("modal-title")) || {}).text || "";
  const body = ((await ctx.screen.read("modal-body")) || {}).text || "";
  const input = await ctx.screen.read("modal-input");
  return { title, body, input, btns };
}

// Answer every open dialog (they can chain: a confirm, then a notice). Returns what was answered.
async function answerDialogs(ctx, bot, policy, max = 8) {
  const done = [];
  for (let n = 0; n < max; n++) {
    await wait(ctx, 80);
    const m = await modal(ctx);
    if (!m) {
      if (await ctx.screen.has("roll-moment", { shown: "1" })) { await ctx.screen.tap("roll-moment", { timeout: 300 }); continue; }
      break;
    }
    let want = policy ? policy(m) : null;
    let pick = null;
    if (want instanceof RegExp) pick = m.btns.find((b) => want.test(b.label));
    else if (typeof want === "string") pick = m.btns.find((b) => b.label === want);
    if (!pick) pick = m.btns.find((b) => !b.cancel) || m.btns[0];
    if (m.input && m.input.text !== undefined && m.input.value === "" && bot && bot._say) await ctx.screen.type("modal-input", bot._say);
    ctx.log(bot, `dialog "${m.title || m.body.slice(0, 70)}" → ${pick.label}`);
    const r = await ctx.screen.tap("modal-btn", { where: { label: pick.label } });
    if (!r.ok) { await ctx.find("stall", `Could not answer the dialog "${m.title}" with "${pick.label}"`, r.why, bot); break; }
    done.push({ title: m.title, body: m.body, answer: pick.label });
  }
  return done;
}

// After a tap: the app may roll (a moment on screen), ask, and tell its beats. Wait it all out.
async function settleScreen(ctx, bot, policy, ms = 900) {
  const end = Date.now() + ms;
  const answered = [];
  do {
    answered.push(...(await answerDialogs(ctx, bot, policy)));
    if (await ctx.screen.has("roll-moment", { shown: "1" })) await ctx.screen.tap("roll-moment", { timeout: 300 });
    await wait(ctx, 120);
  } while (Date.now() < end);
  return answered;
}

// Read the story: tap on through every beat that waits.
async function readBeats(ctx, bot, max = 20) {
  let n = 0;
  while (n < max && (await ctx.screen.has("beat-next"))) { await ctx.screen.tap("beat-next", { timeout: 300 }); n++; await wait(ctx, 60); }
  return n;
}

/* ---------- Menu ---------- */
async function openMenu(ctx, bot) { return ctx.need(bot, "menu-open", null, "Open the menu:"); }

// Strider Mode / the Moria campaign: Menu → Play on your own → the mode → confirm → notice.
async function soloMode(ctx, bot, which) {
  if (which !== "moria" && (await app(ctx)).strider === "true") return true;   // first run already turned it on
  await openMenu(ctx, bot);
  const tag = which === "moria" ? "menu-moria" : "menu-strider";
  if (!(await ctx.need(bot, tag, null, "Turn on solo play:"))) return false;
  await settleScreen(ctx, bot, (m) => (/Cancel/.test(m.btns.map((b) => b.label).join("|")) ? m.btns.find((b) => !b.cancel).label : null), 600);
  const a = await app(ctx);
  return which === "moria" ? a.moria === "true" : a.strider === "true";
}

/* ---------- First run ---------- */
// Pick a ready-made hero card. src: "Player Heroes" (the first row) or another set (under More heroes).
async function pickHero(ctx, bot, wantSrc, alone = true) {
  if (!(await ctx.screen.waitFor("first-hero", null, 3000))) { await ctx.find("stall", "First run: no hero cards to choose from", "", bot); return false; }
  let cards = await ctx.screen.all("first-hero");
  const first = cards[0] && cards[0].src;
  if (wantSrc && wantSrc !== first) { await ctx.screen.tap("first-more", { timeout: 500 }); await wait(ctx, 100); cards = await ctx.screen.all("first-hero"); }
  const pool = cards.filter((c) => (wantSrc ? c.src === wantSrc : true));
  const c = ctx.rng.pick(pool.length ? pool : cards);
  ctx.log(bot, `picks the hero card ${c.text}`);
  if (!(await ctx.need(bot, "first-hero", { where: { i: c.i } }, "Pick a hero:"))) return false;
  bot._say = "";      // keep the patron's suggested reason
  // First run asks how you play: alone (Strider Mode) or at a table.
  await settleScreen(ctx, bot, (m) => (/How will you play/.test(m.title || "") ? (alone ? /On my own/ : /At a table/) : null), 700);
  const a = await app(ctx);
  bot.mem.heroName = a.hero; bot.mem.madeBy = (c.src || "ready-made") + " card";
  return a.saga === "true";
}

/* ---------- ▶ Play ---------- */
async function choices(ctx) {
  if (await ctx.screen.has("choice-more")) await ctx.screen.tap("choice-more", { timeout: 300 });
  return ctx.screen.all("choice");
}

module.exports = { wait, num, app, modal, answerDialogs, settleScreen, readBeats, openMenu, soloMode, pickHero, choices };
