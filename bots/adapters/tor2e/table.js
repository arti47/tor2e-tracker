/* tor2e table play — a Loremaster bot and 2–3 player bots, each on their own phone. The phones
   share a stand-in Firebase (play-bots' fakefire) that enforces database.rules.json, so a write the
   real rules would refuse is a `sync` finding.

   Heroes by seat: P1 a ready-made hero from the first-run cards · P2 built in the Build wizard ·
   P3 a Shire Starter Set hero. A session: a roll call, a hand-out, a journey (marching tests,
   events, arrival) and a fight (turns by stance, the foes' attacks run on the target's phone).
   After each step the phones are compared: what the Loremaster sees must be what each player has. */
const F = require("./flows");
const ref = require("./referee");
const num = ref.num;

const players = (ctx) => ctx.bots.filter((b) => b.role === "player");
const gmOf = (ctx) => ctx.bots.find((b) => b.role === "gm");

// The answers a bot gives the app's questions at a table.
function policy(v, bot) {
  return (m) => {
    const labels = m.btns.map((b) => b.label);
    if (labels.includes("Roll Protection")) return "Roll Protection";
    if (labels.some((l) => /Hope/.test(l))) { const no = m.btns.find((b) => b.cancel); return no ? no.label : null; }
    const leaves = (b) => /Plan it in full|\btab\b|Take me there|Open the|Go to/i.test(b.label);
    const ok = m.btns.filter((b) => !b.cancel && !leaves(b));
    if (!ok.length) { const stay = m.btns.find((b) => !leaves(b)); return stay ? stay.label : null; }
    return ok[0].label;
  };
}
const settleOn = (v, bot, ms = 500) => F.settleScreen(v, bot, policy(v, bot), ms);

// Everyone's dialogs answered, then the shared database quiet.
async function drain(ctx, ms = 400) {
  for (const b of ctx.bots) await settleOn(ctx.on(b), b, ms);
  await ctx.settle();
  for (const b of ctx.bots) await settleOn(ctx.on(b), b, 150);
}

async function lastSeq(v) { return Number((await F.app(v)).rollSeq || 0); }
async function referee(v, bot, since) {
  const a = await F.app(v);
  let recs = []; try { recs = JSON.parse(a.rolls || "[]"); } catch (_) {}
  for (const r of recs.filter((x) => x.seq > since)) {
    await ref.report(v, bot, ref.roll(r)); await ref.report(v, bot, ref.combat(r));
    v.mem.stats.rolls = (v.mem.stats.rolls || 0) + 1;
  }
}
async function toPlay(v, bot) { if ((await F.app(v)).tab !== "play") await v.need(bot, "nav", { where: { group: "play" } }, "Back to the table:"); }

/* ---------- heroes ---------- */
async function buildHero(v, bot) {
  await v.need(bot, "nav", { where: { group: "hero" } }, "Build a hero:");
  await v.need(bot, "tab", { where: { tab: "build" } }, "Build a hero:");
  const sel = await v.screen.read("culture-pick");
  const cultures = ((sel && sel.options) || []).filter((o) => o.value && !o.disabled);
  if (!cultures.length) { await v.find("stall", "Build: no cultures to choose from", "", bot); return false; }
  const culture = v.rng.pick(cultures);
  await v.screen.choose("culture-pick", culture.value);
  await F.wait(v, 150);
  const sets = ((await v.screen.read("attr-set")) || {}).options || [];
  const set = v.rng.pick(sets.filter((o) => o.value !== "" && o.value !== "-1"));
  if (set) await v.screen.choose("attr-set", set.value);
  if (!(await v.need(bot, "apply-culture", null, "Build:"))) return false;
  await settleOn(v, bot, 500);
  const callings = (((await v.screen.read("calling-pick")) || {}).options || []).filter((o) => o.value && !o.disabled && !/Reclaimers|Pathfinders|Standard-Bearers|Guardians|Vanguards/.test(o.value));
  const calling = v.rng.pick(callings);
  if (calling) { await v.screen.choose("calling-pick", calling.value); await F.wait(v, 120); await v.need(bot, "apply-calling", null, "Build:"); await settleOn(v, bot, 500); }
  // a weapon the hero has ranks in
  // Scrolled down the Build steps, the header folds and its sub-tabs go with it; a person scrolls back
  // up to reach the Gear tab (a "Got it" dialog used to unfold it on the way — those are gone now).
  await v.page.evaluate(() => window.scrollTo(0, 0)); await F.wait(v, 300);
  await v.need(bot, "tab", { where: { tab: "gear" } }, "Arm the hero:");
  if (await v.need(bot, "weapon-add", null, "Arm the hero:")) {
    let profs = {}; try { profs = JSON.parse((await F.app(v)).profs || "{}"); } catch (_) {}
    const opts = (await v.screen.all("weapon-opt")).filter((o) => !o.restricted);
    const good = opts.filter((o) => num(profs[o.prof]) > 0);
    const w = v.rng.pick(good.length ? good : opts);
    if (w) { await v.need(bot, "weapon-opt", { where: { name: w.name } }, "Arm the hero:"); await settleOn(v, bot, 300); }
  }
  await v.screen.closeDialogs(3);
  const a = await F.app(v);
  bot.mem.heroName = a.hero || `${culture.text} ${calling ? calling.text : ""}`.trim();
  bot.mem.madeBy = "Build wizard";
  if (!a.culture) { await v.find("stall", "Build: the culture did not apply", "", bot); return false; }
  return true;
}

/* ---------- joining ---------- */
async function openTableMenu(v, bot) {
  await v.need(bot, "menu-open", null, "Play at a table:");
  return v.need(bot, "menu-table", null, "Play at a table:");
}
async function startTable(v, gm) {
  await openTableMenu(v, gm);
  await v.need(gm, "camp-step", { where: { step: "lm" } }, "Start a table:");
  await v.screen.type("camp-name", "The Bot Fellowship");
  await v.need(gm, "camp-create", null, "Start a table:");
  if (!(await v.screen.waitFor("join-code", null, 6000))) { await v.find("stall", "Starting a table showed no join code", "", gm); return null; }
  const code = (await v.screen.read("join-code")).code;
  v.mem.code = code;
  return code;
}
async function joinTable(v, bot, code) {
  await openTableMenu(v, bot);
  await v.need(bot, "camp-step", { where: { step: "pl" } }, "Join the table:");
  // type it the way a person might: lower case, spaces
  await v.screen.type("camp-code", String(code).toLowerCase().replace(/-/g, " "));
  await v.need(bot, "camp-join", null, "Join the table:");
  await settleOn(v, bot, 800);
}

/* ---------- comparing phones ---------- */
async function compareParty(ctx, label) {
  const gm = gmOf(ctx), gv = ctx.on(gm);
  const rows = await gv.screen.all("gm-party");
  for (const p of players(ctx)) {
    const a = await F.app(ctx.on(p));
    const row = rows.find((r) => r.uid === ctx.on(p).device.uid) || null;
    if (!row) { await gv.find("consistency", `${label}: ${a.hero || p.name} is missing from the Loremaster's table`, rows.map((r) => r.name).join(", "), gm); continue; }
    if (num(row.end) !== num(a.end)) await gv.find("consistency", `${label}: the Loremaster sees ${a.hero} at Endurance ${row.end}, their phone says ${a.end}`, "", gm);
    if (num(row.hope) !== num(a.hope)) await gv.find("consistency", `${label}: the Loremaster sees ${a.hero} at Hope ${row.hope}, their phone says ${a.hope}`, "", gm);
  }
}
async function compareJourney(ctx, label) {
  const states = [];
  for (const b of ctx.bots) { const s = await ctx.on(b).screen.read("journey-state"); if (s) states.push([b, s]); }
  if (states.length < 2) return;
  const [b0, s0] = states[0];
  for (const [b, s] of states.slice(1)) if (s.hex !== s0.hex || s.day !== s0.day) await ctx.find("consistency", `${label}: ${b0.name} sees the Company at hex ${s0.hex}, day ${s0.day}; ${b.name} sees hex ${s.hex}, day ${s.day}`, "", b);
}
async function compareFoes(ctx, label) {
  const gm = gmOf(ctx);
  const gmFoes = await ctx.on(gm).screen.all("gm-foe");
  for (const p of players(ctx)) {
    const mine = await ctx.on(p).screen.all("tfoe");
    for (const f of gmFoes) {
      const m = mine.find((x) => x.id === f.id);
      if (m && num(m.end) !== num(f.end)) await ctx.find("consistency", `${label}: the Loremaster has ${f.name} at Endurance ${f.end}, ${p.name}'s phone shows ${m.end}`, "", p);
    }
  }
}

/* ---------- a session ---------- */
async function answerCalls(ctx, who, label) {
  for (const p of who) {
    await ctx.act(p, `${label}: answers the roll`, async (v) => {
      await toPlay(v, p);
      // a call to "everyone" for one roll closes on the first answer — nothing left to answer is fine
      if (!(await v.screen.waitFor("call-roll", null, 1500))) { v.log(p, "the call is already answered"); return; }
      const since = await lastSeq(v);
      await v.need(p, "call-roll", null, label + ":");
      await settleOn(v, p, 500);
      await referee(v, p, since);
    });
  }
  await drain(ctx);
}

async function rollCall(ctx) {
  const gm = gmOf(ctx);
  await ctx.act(gm, "asks everyone for a roll", async (v) => {
    await toPlay(v, gm);
    const chips = await v.screen.all("gm-quick");
    const c = v.rng.pick(chips);
    await v.need(gm, "gm-quick", { where: { skill: c.skill } }, "Ask for a roll:");
    await v.screen.choose("gm-call-who", "all");
    await v.need(gm, "gm-call", null, "Ask for a roll:");
    v.mem.callSkill = c.skill;
  });
  await drain(ctx);
  await answerCalls(ctx, players(ctx), "Roll call");
  await ctx.act(gm, "reads the answers", async (v) => {
    const row = (await v.screen.all("gm-callrow")).find((r) => r.skill === v.mem.callSkill);
    if (!row) return v.find("sync", "The roll call vanished from the Loremaster's console", "", gm);
    if (num(row.waiting) > 0) await v.find("sync", `The Loremaster still waits for ${row.waiting} answer(s) to the ${row.skill} roll`, row.answers, gm);
    let ans = []; try { ans = JSON.parse(row.answers || "[]"); } catch (_) {}
    for (const p of players(ctx)) {
      const pv = ctx.on(p); let recs = []; try { recs = JSON.parse((await F.app(pv)).rolls || "[]"); } catch (_) {}
      const mine = recs.filter((r) => r.kind === "hero").pop();
      const a = ans.find((x) => x.uid === pv.device.uid);
      if (mine && a && String(mine.outcome).startsWith("SUCCESS") !== String(a.outcome).startsWith("SUCCESS")) await v.find("consistency", `${p.name} rolled ${mine.outcome} but the Loremaster sees ${a.outcome}`, "", gm);
    }
    await v.screen.tap("gm-call-done", { where: { id: row.id } });
  });
  await drain(ctx);
}

async function handout(ctx) {
  const gm = gmOf(ctx);
  const before = {};
  for (const p of players(ctx)) before[p.id] = await F.app(ctx.on(p));
  const amount = ctx.rng.int(1, 3);
  await ctx.act(gm, `hands out ${amount} Endurance damage to everyone`, async (v) => {
    await v.screen.choose("gm-ho-who", "all");
    await v.screen.choose("gm-ho-kind", "damage");
    await v.screen.type("gm-ho-amt", amount);
    await v.need(gm, "gm-handout", null, "Hand out:");
  });
  await drain(ctx);
  for (const p of players(ctx)) {
    const a = await F.app(ctx.on(p)), b = before[p.id];
    const want = Math.max(0, num(b.end) - amount);
    if (num(a.end) !== want) await ctx.find("sync", `A hand-out of ${amount} damage: ${a.hero} went ${b.end} → ${a.end}, should be ${want}`, "", p);
  }
  await compareParty(ctx, "After the hand-out");
}

async function journey(ctx) {
  const gm = gmOf(ctx), ps = players(ctx);
  const hexes = ctx.rng.int(3, 6);
  await ctx.act(gm, `sets out with the Company (${hexes} hexes)`, async (v) => {
    await v.need(gm, "phase", { where: { phase: "journey" } }, "The journey:");
    await F.wait(v, 200);
    await v.screen.type("gm-j-from", "Bree"); await v.screen.type("gm-j-to", "Weathertop");
    await v.screen.type("gm-j-hexes", hexes);
    await v.need(gm, "gm-j-start", null, "The journey:");
  });
  await drain(ctx);
  const roles = ["guide", "hunter", "lookout", "scout"];
  for (const [i, p] of ps.entries()) await ctx.act(p, `takes the ${roles[i % 4]} role`, async (v) => { await toPlay(v, p); await v.need(p, "jrole", { where: { role: roles[i % 4] } }, "Journey role:"); });
  await drain(ctx);
  let lastHex = 0;
  for (let k = 0; k < 14; k++) {
    const gv = ctx.on(gm);
    const s = await gv.screen.read("journey-state");
    if (!s || s.active !== "true") break;
    if (num(s.hex) < lastHex) await ctx.find("invariant", `The Company went back on the road: hex ${lastHex} → ${s.hex}`, "", gm);
    lastHex = num(s.hex);
    let what = null;
    if (await gv.screen.has("gm-j-arrive")) what = "gm-j-arrive";
    else if (await gv.screen.has("gm-j-event")) what = "gm-j-event";
    else if (await gv.screen.has("gm-j-march")) what = "gm-j-march";
    if (!what) { await gv.find("stall", "The journey: the Loremaster has nothing to press", JSON.stringify(s), gm); break; }
    await ctx.act(gm, { "gm-j-arrive": "calls the arrival", "gm-j-event": "rolls a journey event", "gm-j-march": "calls a Marching Test" }[what], (v) => v.need(gm, what, null, "The journey:"));
    await drain(ctx);
    // whoever was asked answers
    const asked = [];
    for (const p of ps) if (await ctx.on(p).screen.has("call-roll")) asked.push(p);
    if (!asked.length) await ctx.find("sync", "The journey: the Loremaster's call reached nobody", what, gm);
    await answerCalls(ctx, asked, "The journey");
    await compareJourney(ctx, "On the road");
    v_stats(ctx).marches = (v_stats(ctx).marches || 0) + 1;
    if (what === "gm-j-arrive") break;
  }
  await compareParty(ctx, "After the journey");
}
const v_stats = (ctx) => (ctx.mem.stats = ctx.mem.stats || {});

async function fight(ctx) {
  const gm = gmOf(ctx), ps = players(ctx);
  await ctx.act(gm, "starts a fight", async (v) => {
    await v.need(gm, "phase", { where: { phase: "combat" } }, "The fight:");
    await F.wait(v, 200);
    await v.need(gm, "gm-add-foe", null, "The fight:");
    if (await v.screen.waitFor("foe-fight", null, 1500)) await v.need(gm, "foe-fight", null, "The fight:");
    await settleOn(v, gm, 300);
    await v.screen.closeDialogs(2);
  });
  await drain(ctx);
  for (const p of ps) await ctx.act(p, "takes a stance", async (v) => { await toPlay(v, p); await v.need(p, "tstance", { where: { stance: v.rng.pick(["forward", "open", "defensive"]) } }, "Stance:"); });
  await drain(ctx);
  for (let round = 0; round < 3; round++) {
    // the heroes, in turn order: whoever's phone says "Your turn"
    for (let t = 0; t < ps.length + 1; t++) {
      let acted = false;
      for (const p of ps) {
        const v = ctx.on(p);
        const f = await v.screen.read("tfight");
        if (!f || f.mine !== "true") continue;
        await ctx.act(p, `round ${f.round}: attacks`, async (vv) => {
          const since = await lastSeq(vv);
          const foes = await vv.screen.all("tattack");
          if (foes.length) await vv.need(p, "tattack", { where: { foe: vv.rng.pick(foes).foe } }, "Attack:");
          else await vv.need(p, "tend-turn", null, "End my turn:");
          await settleOn(vv, p, 600);
          await referee(vv, p, since);
        });
        acted = true;
        await drain(ctx);
        break;
      }
      if (!acted) break;
    }
    await compareFoes(ctx, "After the heroes' turn");
    const standing = (await ctx.on(gm).screen.all("gm-foe"));
    if (!standing.length) break;
    // the foes' turn: each attacks a hero; the target's own phone rolls it
    const before = {}; for (const p of ps) before[p.id] = await lastSeq(ctx.on(p));
    for (const f of standing) {
      await ctx.act(gm, `${f.name} attacks`, (v) => v.need(gm, "gm-foe-attack", { where: { id: f.id } }, "The foes attack:"));
      await drain(ctx, 600);
    }
    for (const p of ps) await referee(ctx.on(p), p, before[p.id]);
    await compareParty(ctx, "After the foes' turn");
    await ctx.act(gm, "next round", (v) => v.need(gm, "gm-next-round", null, "The fight:"));
    await drain(ctx);
  }
  await ctx.act(gm, "back to the story", (v) => v.need(gm, "phase", { where: { phase: "story" } }, "The table:"));
  await drain(ctx);
}

module.exports = {
  async setup(ctx) {
    const gm = gmOf(ctx), ps = players(ctx);
    gm.mem.heroName = "(Loremaster)"; gm.mem.madeBy = "—";
    let code = null;
    await ctx.act(gm, "starts a table", async (v) => { code = await startTable(v, gm); });
    if (!code) return;
    for (const p of ps) {
      await ctx.act(p, p.seat === 2 ? "builds a hero" : "picks a ready-made hero", async (v) => {
        if (p.seat === 2) return buildHero(v, p);
        p._say = "";
        return F.pickHero(v, p, p.seat === 3 ? "Shire Starter Set" : "Player Heroes", false);
      });
      await ctx.act(p, "joins the table", (v) => joinTable(v, p, code));
    }
    await drain(ctx);
    await ctx.act(gm, "checks who is here", async (v) => {
      const rows = await v.screen.all("gm-party");
      if (rows.length !== ps.length) await v.find("sync", `The Loremaster's table shows ${rows.length} of ${ps.length} players`, rows.map((r) => r.name).join(", "), gm);
    });
    await compareParty(ctx, "At the start");
  },
  async playSession(ctx) {
    await rollCall(ctx);
    await handout(ctx);
    await journey(ctx);
    await fight(ctx);
  },
  async finish(ctx) {},
};
