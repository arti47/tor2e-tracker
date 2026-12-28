// links — the linkage + rules pass (2026-10-06): Play, the Journey tab, the Chronicle calendar,
// the Dice history, Combat and the Council are one game, not separate tabs that disagree. Every
// check asserts the outcome a player sees (GOTCHA 20) and was proven to fail with its fix reverted.
module.exports = {
  name: 'links',
  async run({ browser, baseUrl, newPage }) {
    const checks = [];
    const { context, page, errors } = await newPage(browser, baseUrl + '/character-tracker.html');
    await page.setViewportSize({ width: 390, height: 844 });
    const safe = fn => page.evaluate(async src => { try { return await (new Function('return (async()=>{' + src + '})()'))(); } catch (e) { return { err: String(e && e.message || e) }; } }, fn);
    const reset = `
      loadPregen(0); document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      char.striderMode = true; char.saga = Object.assign(char.saga || {}, { started: true, premise: 'Orcs on the East Road.', step: 'haven' });
      char.journey = { active: false }; char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} };
      char.endCur = char.endMax; char.fatigue = 0; char.weary = false; char.miserable = false; char.shadow = 0; char.scars = 0;
      char.pendingRewards = 0; char.pendingVirtues = 0; char.boutDue = false; char.eyeAwareness = 0; char.magicalItems = [];
      saveCharacter(); render(); refreshStriderUI();`;
    await safe(reset + ' return 1;');
    // A deterministic Feat die: stub the one function every roll uses.
    const stubFeat = (o) => `window._realFeat = window._realFeat || rollFeatOnce; rollFeatOnce = () => (${JSON.stringify(o)});`;
    const unstub = `if (window._realFeat) rollFeatOnce = window._realFeat; if (window._realRand) { Math.random = window._realRand; }`;

    // ---- One calendar: a day passed on the road turns the month in the Tale of Years ----
    const cal = await safe(`
      journal.clock.year = 2965; journal.clock.month = SHIRE_MONTHS[3]; journal.clock.day = 30;
      const dc = parseInt(char.dayCount) || 1; advanceDays(1);
      return { month: journal.clock.month, day: journal.clock.day, want: SHIRE_MONTHS[4], dc: char.dayCount - dc };`);
    checks.push({ ok: !cal.err && cal.month === cal.want && cal.day === 1 && cal.dc === 1, msg: `a day passing rolls the Chronicle into the next month and counts on the hero (${JSON.stringify(cal)})` });

    // ---- The journey travels in the calendar's season ----
    const sea = await safe(`
      journal.clock.month = SHIRE_MONTHS[10]; journal.clock.day = 30;
      char.journey = { active: true, season: 'Autumn', totalHexes: 9, currentHex: 2, events: [], roles: {} };
      advanceDays(1); const s = char.journey.season; char.journey = { active: false }; return { s, month: journal.clock.month };`);
    checks.push({ ok: !sea.err && sea.s === 'Winter', msg: `crossing into Foreyule on the road turns the journey's season to Winter (${JSON.stringify(sea)})` });

    // ---- A journey begun on the Journey tab moves ▶ Play onto the road ----
    const jt = await safe(`
      document.getElementById('j-totalHexes').value = 9; document.getElementById('j-destination').value = 'Weathertop';
      char.saga.step = 'haven'; startJourney(); const a = char.saga.step;
      char.journey.active = false; char.saga.step = 'location'; startJourney(); const b = char.saga.step;
      char.journey = { active: false }; saveCharacter(); return { a, b };`);
    checks.push({ ok: !jt.err && jt.a === 'journey' && jt.b === 'home', msg: `the Journey tab's Set out moves Play to the road (out: journey, back: home) (${JSON.stringify(jt)})` });

    // ---- Camping on the road does not lift lingering Fatigue; a Safe Haven does ----
    const rest = await safe(`
      char.journey = { active: true, totalHexes: 9, currentHex: 2, events: [], roles: {} }; char.saga.step = 'journey'; char.fatigue = 2;
      await playRest(); const road = char.fatigue;
      char.journey = { active: false }; char.saga.step = 'haven';
      await playRest(); const haven = char.fatigue; char.fatigue = 0; saveCharacter(); return { road, haven };`);
    checks.push({ ok: !rest.err && rest.road === 2 && rest.haven === 1, msg: `a night on the road keeps Fatigue, a night in a Safe Haven clears 1 (${JSON.stringify(rest)})` });

    // ---- Play leads with whatever is running elsewhere: a fight, a Peril, owed rewards ----
    const lead = await safe(`
      char.encounter = { active: true, round: 1, foes: [{ id: 'f1', name: 'Orc', endCur: 8, endMax: 8, slain: false, attacks: [] }], weaponIdx: 0, adv: {} };
      const wasStarted = char.saga.started; char.saga.started = true;
      openNavGroup('play'); renderPlay();
      const fight = !!document.querySelector('#play-fight #encounter-card-wrap') && !!document.querySelector('#play-fight #stance-card') && !document.getElementById('play-fight').hidden;
      char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} }; renderPlay();
      const home = !!document.querySelector('#panel-combat #encounter-card-wrap') && document.getElementById('play-fight').hidden;
      char.saga.started = wasStarted;
      char.journey = { active: true, totalHexes: 9, currentHex: 2, events: [], roles: {}, perilEventsRemaining: 1 }; char.saga.step = 'journey';
      const road = _playChoices().map(c => c.fn);
      char.journey = { active: false }; char.saga.step = 'haven';
      char.pendingRewards = 1; char.pendingVirtues = 1; char.boutDue = true;
      const owed = _playChoices().map(c => c.fn);
      char.pendingRewards = 0; char.pendingVirtues = 0; char.boutDue = false; saveCharacter();
      return { fight, home, peril: road.includes('playPeril()'), owed: owed.slice(0, 3) };`);
    checks.push({ ok: !lead.err && lead.fight && lead.home, msg: `with a foe standing, the fight (Stance + Encounter) is run inside ▶ Play, and goes back to the Combat tab when it ends (${JSON.stringify(lead)})` });
    checks.push({ ok: !lead.err && lead.peril, msg: `a perilous area on the road is offered on ▶ Play (${JSON.stringify(lead)})` });
    checks.push({ ok: !lead.err && ['triggerBoutNow()', 'openNewReward()', 'openNewVirtue()'].every(f => (lead.owed || []).includes(f)), msg: `an owed Bout, Reward and Virtue lead ▶ Play (${JSON.stringify(lead)})` });

    // ---- The hero sheet shows them too, visibly, without opening Edit ----
    const sheet = await safe(`
      char.pendingRewards = 1; saveCharacter(); setCharEditing(false); renderHeroSheet();
      openNavGroup(navGroupOf('character').id); document.querySelector('.tab[data-tab="character"]').click();
      await new Promise(r => setTimeout(r, 480));
      const b = [...document.querySelectorAll('#hero-sheet button')].find(x => x.getAttribute('onclick') === 'openNewReward()');
      const vis = !!(b && b.checkVisibility()); char.pendingRewards = 0; saveCharacter(); renderHeroSheet(); return { vis };`);
    checks.push({ ok: !sheet.err && sheet.vis, msg: `an owed Reward has a visible button on the hero sheet (${JSON.stringify(sheet)})` });

    // ---- A Revelation due in solo leads ▶ Play ----
    const rev = await safe(`
      char.eyeAwareness = huntThreshold(char); const f = _playChoices().map(c => c.fn); char.eyeAwareness = 0; saveCharacter();
      return { has: f.includes('rollRevelationEpisode()') };`);
    checks.push({ ok: !rev.err && rev.has, msg: `Eye Awareness at the Hunt offers the Revelation on ▶ Play (${JSON.stringify(rev)})` });

    // ---- The fight hand-off: picking a foe from Play opens the Combat tab ----
    const hand = await safe(`
      openNavGroup(navGroupOf('play').id); document.querySelector('.tab[data-tab="play"]').click();
      await playFight(); addFoeFromBestiary(0);
      await new Promise(r => setTimeout(r, 300));
      const on = document.getElementById('panel-play').classList.contains('active') && !!document.querySelector('#play-fight #encounter-card-wrap');
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} }; saveCharacter(); render(); return { on };`);
    checks.push({ ok: !hand.err && hand.on, msg: `a foe picked from ▶ Play's "Something attacks" starts the fight right there on ▶ Play (${JSON.stringify(hand)})` });

    // ---- Every roll on every tab reaches the Dice history ----
    const hist = await safe(`
      const n = history.length; _doInlineRoll(2, 'normal', 14, 'Travel · Marching Test');
      return { grew: history.length === Math.min(ROLL_KEEP, n + 1), label: history[0] && history[0].label };`);
    checks.push({ ok: !hist.err && hist.grew && hist.label === 'Travel · Marching Test', msg: `an inline roll (Journey/Play/Council) is recorded in the Dice history (${JSON.stringify(hist)})` });

    // ---- RULES: an Eye is 0, not a failure, unless the hero is Miserable ----
    const eye = await safe(`
      ${stubFeat({ label: '👁', value: 0, special: 'eye' })} window._realRand = window._realRand || Math.random; Math.random = () => 0.99;
      char.miserable = false; const a = _doInlineRoll(3, 'normal', 10).outcome;
      char.miserable = true; const b = _doInlineRoll(3, 'normal', 10).outcome; char.miserable = false;
      const c = _doInlineRoll(3, 'normal', 10, null, { foe: true }).outcome;
      ${unstub} saveCharacter(); return { a, b, c };`);
    checks.push({ ok: !eye.err && eye.a === 'SUCCESS' && eye.b === 'FAIL (Eye)', msg: `an Eye on an inline roll fails only a Miserable hero (${JSON.stringify(eye)})` });

    // ---- RULES: Weary zeroes Success dice of 1–3 on inline rolls too ----
    const wy = await safe(`
      ${stubFeat({ label: '5', value: 5 })} window._realRand = window._realRand || Math.random; Math.random = () => 0;
      char.weary = false; const fresh = _doInlineRoll(3, 'normal', 30).total;
      char.weary = true; const tired = _doInlineRoll(3, 'normal', 30).total; char.weary = false;
      ${unstub} saveCharacter(); return { fresh, tired };`);
    checks.push({ ok: !wy.err && wy.fresh === 8 && wy.tired === 5, msg: `a Weary hero's 1–3 Success dice count 0 on inline rolls (${JSON.stringify(wy)})` });

    // ---- RULES: a foe's dice ignore the hero's Despair ----
    const dsp = await safe(`
      let calls = 0; window._realFeat = window._realFeat || rollFeatOnce; rollFeatOnce = () => { calls++; return { label: '5', value: 5 }; };
      char.shadow = char.hopeMax; _doInlineRoll(2, 'normal', 30, null, { foe: true }); const foe = calls;
      calls = 0; _doInlineRoll(2, 'normal', 30); const hero = calls;
      char.shadow = 0; ${unstub} saveCharacter(); return { foe, hero };`);
    checks.push({ ok: !dsp.err && dsp.foe === 1 && dsp.hero === 2, msg: `Despair makes the hero's Feat die Ill-Favoured, never the foe's (${JSON.stringify(dsp)})` });

    // ---- RULES: gear dice count on inline skill rolls ----
    const gear = await safe(`
      const base = parseInt((char.skills.Awareness || {}).rating) || 0;
      char.magicalItems = [{ type: 'Marvellous Artefact', name: 'Seeing-glass', blessings: ['Awareness'] }];
      const r = _heroSkill('Awareness').rating; char.magicalItems = []; saveCharacter(); return { base, r };`);
    checks.push({ ok: !gear.err && gear.r === gear.base + 2, msg: `a Blessing adds its +2d to the Journey/Play/Council skill roll (${JSON.stringify(gear)})` });

    // ===== Clarity pass (2026-10-06): results read as a picture and a sentence, not a rules dump =====
    const ev = await safe(`
      ${reset.replace(/\n/g, ' ')}
      char.moriaMode = true; char.saga.step = 'journey'; saveCharacter(); refreshStriderUI();
      char.journey = { active: true, origin: 'Moria — First Hall', destination: 'Third hall', totalHexes: 18, currentHex: 2, hardTerrainHexes: 0,
        season: 'Spring', region: 'Dark', daysElapsed: 2, travelFatigue: 0, events: [{ day: 1, hex: 1, text: '🚶 Marching Test — x' }], nextEventHex: 2, roles: {} };
      saveCharacter(); playClearFeed();
      openNavGroup(navGroupOf('play').id); document.querySelector('.tab[data-tab="play"]').click();
      window._realFeat = window._realFeat || rollFeatOnce; rollFeatOnce = () => ({ label: '8', value: 8 });
      await playEvent();
      ${unstub}
      renderPlay();
      const card = document.querySelector('#play-body .jev');
      const body = document.getElementById('play-body').innerText;
      return { card: !!card, name: card && card.querySelector('.jev-name').textContent.trim(),
               find: !!(card && card.querySelector('.jev-find')), stakes: !!(card && card.querySelector('.jev-stakes li.bad')),
               chips: card ? card.querySelectorAll('.jev-chip').length : 0,
               junk: card ? /Sub-event roll|Feat 8|Dark Land|Either way|▶/.test(card.textContent) : true,
               rc: (document.querySelector('#play-body .route-count')||{}).textContent, stretches: (body.match(/of 18 stretches/g) || []).length, camp: !/camp/.test(((document.querySelector('#play-body .route-count')||{}).textContent||'').trim()),
               asks: /asks something of you/.test(body) };`);
    checks.push({ ok: !ev.err && ev.card && /Branching Stairs/.test(ev.name || '') && ev.find && ev.stakes && ev.chips >= 2 && !ev.junk,
      msg: `a journey event on Play is one card — name, what you find, what failing costs, what to roll — with no dice/table arithmetic (${JSON.stringify(ev)})` });
    checks.push({ ok: !ev.err && ev.stretches === 1 && ev.camp && !ev.asks,
      msg: `Play says where you are on the road once (the map), counts no "camps" you never made, and does not repeat the roll the button offers (${JSON.stringify(ev)})` });

    const res = await safe(`
      const pend = char.journey.pendingEventRoll;
      window._realRand = window._realRand || Math.random; Math.random = () => 0;
      window._realFeat = window._realFeat || rollFeatOnce; rollFeatOnce = () => ({ label: '1', value: 1 });
      await playEventRoll();
      ${unstub}
      renderPlay();
      const ps = [...document.querySelectorAll('#play-body .play-feed p')].filter(p => !/^Beyond it/.test(p.textContent.trim())); const last = ps[ps.length - 1];
      openNavGroup(navGroupOf('journey').id); document.querySelector('.tab[data-tab="journey"]').click(); renderJourney();
      const log = document.getElementById('j-event-log');
      const out = { pend: !!pend, pill: !!(last && last.querySelector('.roll-pill')), arrows: last ? /→|\\(👁/.test(last.textContent) : true,
        logCard: !!log.querySelector('.jev'), logPill: !!log.querySelector('.jev-res .roll-pill'),
        logJunk: /Sub-event roll|Feat \\d|Dark Land/.test(log.textContent) };
      char.moriaMode = false; char.journey = { active: false }; saveCharacter(); refreshStriderUI();
      return out;`);
    checks.push({ ok: !res.err && res.pend && res.pill && !res.arrows,
      msg: `the event roll's result is a dice pill and a sentence, without running totals (${JSON.stringify(res)})` });
    checks.push({ ok: !res.err && res.logCard && res.logPill && !res.logJunk,
      msg: `the Journey log draws the same card and result lines as Play (${JSON.stringify(res)})` });

    const foe = await safe(`
      ensureEncounterActive();
      enc().foes.push({ id: 'cf1', name: 'Test Orc', source: 'T', endMax: 10, endCur: 10, might: 1, hateMax: 2, hateCur: 2, parry: 2, armour: 0, atkTN: 14,
        attacks: [{ name: 'Blade', dice: 2, dmg: 3, inj: 0, special: '' }], engaged: true, wounded: false, slain: false });
      openNavGroup(navGroupOf('combat').id); document.querySelector('.tab[data-tab="combat"]').click();
      await heroAttackFoe('cf1');
      const said = document.querySelector('#encounter-card .foe-said');
      const out = { pill: !!(said && said.querySelector('.roll-pill')), junk: said ? /Str \\+ Parry|vs TN|→ (FAIL|SUCCESS)/.test(said.textContent) : true,
                    log: /Str \\+ Parry/.test(_encResults['cf1'] || '') };
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter(); render();
      return out;`);
    checks.push({ ok: !foe.err && foe.pill && !foe.junk && foe.log,
      msg: `a foe card shows your attack as a pill and a sentence; the TN arithmetic stays in the log (${JSON.stringify(foe)})` });

    const slog = await safe(`
      openNavGroup(navGroupOf('council').id); document.querySelector('.tab[data-tab="council"]').click();
      pickCouncilKind('endeavour'); startSkillEndeavour(); char.skillEndeavour.resistance = 99; char.skillEndeavour.timeLimit = 10; char.skillEndeavour.riskLevel = 'standard'; rollSkillEndeavourAttempt('Athletics'); rollSkillEndeavourAttempt('Awe');
      const log = document.getElementById('se-roll-log');
      const out = { rows: log.querySelectorAll('.slog-row .roll-pill').length, junk: /STR TN|HRT TN|WIT TN|Feat \\d|No contribution/.test(log.textContent) };
      char.skillEndeavour.active = false; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !slog.err && slog.rows === 2 && !slog.junk,
      msg: `Council/Endeavour log rows are a pill and a phrase, not "Feat 6, total 11 vs STR TN 15, 0 ✦. No contribution. FAIL" (${JSON.stringify(slog)})` });

    const ch = await safe(`
      openNavGroup(navGroupOf('chronicle').id); document.querySelector('.tab[data-tab="chronicle"]').click();
      if (typeof ensureActiveScene === 'function') ensureActiveScene();
      pushBlock('auto', 'note', 'A test line.', 'play'); window._chEdit = true; renderChronicle();
      await new Promise(r => setTimeout(r, 50));
      const row = [...document.querySelectorAll('#panel-chronicle .ch-row')].pop();
      const tools = row && row.querySelector('.blk-tools'); const before = !!(tools && tools.checkVisibility());
      row && row.querySelector('.blk-more').click();
      const after = !!(tools && tools.checkVisibility());
      window._chEdit = false; renderChronicle();
      return { before, after };`);
    checks.push({ ok: !ch.err && ch.before === false && ch.after === true,
      msg: `Chronicle line tools (▲ ▼ describe edit ×) sit behind one ⋯ until tapped (${JSON.stringify(ch)})` });

    const misc = await safe(`
      _tellingResult('', 'middling');
      const lab = (oracleHistory[0] || {}).label || '';
      openNavGroup(navGroupOf('oracle').id); document.querySelector('.tab[data-tab="oracle"]').click();
      rollChamber(); const cr = document.getElementById('chamber-result').textContent;
      return { lab, quotes: /""/.test(lab), chamberTyped: /Type:|Appearance:/.test(cr) };`);
    checks.push({ ok: !misc.err && !misc.quotes && !misc.chamberTyped,
      msg: `no empty "" in Oracle history for an unasked question; a chamber reads as one sentence (${JSON.stringify(misc)})` });

    // ---- 2026-10-06 report: healing, noteworthy, arrival, combat turns, scroll, first tap ----
    const heal = await safe(`
      openNavGroup('play');
      const keep = _doInlineRoll;
      Object.assign(char, { wounded: true, injury: 'Severe Injury — 2 days', injuryDays: 2, injuryKind: 'severe', firstAidUsed: false });
      window._doInlineRoll = () => ({ total: 20, outcome: 'SUCCESS', icons: 1, featSpecial: null, featValue: 10 });
      try { await playFirstAid(); } finally { window._doInlineRoll = keep; }
      const afterAid = char.wounded;
      Object.assign(char, { wounded: true, injuryDays: 1, injuryKind: 'severe', firstAidUsed: false });
      advanceDays(1);
      return { afterAid, afterDays: char.wounded };`);
    checks.push({ ok: !heal.err && heal.afterAid === false && heal.afterDays === false,
      msg: `a successful First Aid (or the days running out) mends a Severe Injury and clears Wounded (${JSON.stringify(heal)})` });

    const nw = await safe(`
      openNavGroup('play');
      char.striderMode = true; char.moriaMode = false;
      char.saga = Object.assign({}, char.saga, { started: true, step: 'journey', premise: 'x' });
      char.journey = Object.assign(JSON.parse(JSON.stringify(DEFAULT_CHARACTER.journey)), { active: true, origin: 'Bree', destination: 'Rivendell', totalHexes: 9, currentHex: 3, nextEventHex: 3, region: 'wild', season: 'spring', events: [] });
      const all = Object.values(SOLO_EVENT_DETAILS).flat(); const nwRec = all.find(d => d.outcome === 'Noteworthy Encounter');
      const saved = {}; Object.keys(SOLO_EVENT_DETAILS).forEach(k => { saved[k] = SOLO_EVENT_DETAILS[k]; SOLO_EVENT_DETAILS[k] = Array(6).fill(nwRec); });
      try { await playEvent(); } finally { Object.assign(SOLO_EVENT_DETAILS, saved); }
      const j = char.journey;
      const labels = _playChoices().map(c => c.label);
      const card = [...document.querySelectorAll('#play-body .play-feed .jev')].pop();
      const out = { scene: !!j.pendingScene, roll: !!j.pendingEventRoll, labels, fails: !!(card && /If it fails/.test(card.textContent)) };
      meetScene('pass'); out.cleared = !char.journey.pendingScene;
      return out;`);
    checks.push({ ok: !nw.err && nw.scene && !nw.roll && !nw.fails && nw.labels.some(l => /Fight it out/.test(l)) && nw.labels.some(l => /Talk your way/.test(l)) && nw.cleared,
      msg: `a Noteworthy Encounter offers how to meet it (fight / talk / overcome) instead of an "If it fails" with nothing to roll (${JSON.stringify(nw)})` });

    const arr = await safe(`
      char.journey.currentHex = char.journey.totalHexes; char.journey.nextEventHex = null; char.journey.pendingEventRoll = null;
      char.saga.step = 'journey'; saveCharacter();
      const labels = _playChoices().map(c => c.label);
      char.saga.step = 'home'; const home = _playChoices().map(c => c.label);
      char.journey.active = false; char.saga.step = 'haven'; saveCharacter(); render();
      return { first: labels[0], onward: labels.some(l => /Travel onward/.test(l)), homeOnward: home.some(l => /Travel onward/.test(l)) };`);
    checks.push({ ok: !arr.err && /arrived/.test(arr.first) && !arr.onward && !arr.homeOnward,
      msg: `at the end of the road Play leads with arriving, not "Travel onward" (${JSON.stringify(arr)})` });

    const turn = await safe(`
      openNavGroup('adventure'); document.querySelector('.tab[data-tab="combat"]').click();
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.stance = 'open';
      addFoeFromBestiary(0);
      const keep = _doInlineRoll;
      window._doInlineRoll = () => ({ total: 9, outcome: 'FAIL', icons: 0, featSpecial: 'eye', featValue: 0, featLabel: '👁' });
      const out = {};
      try {
        const e = enc();
        out.r1 = e.round; out.t0 = e.turn || 'hero';
        out.heroOn = !!document.querySelector('.hero-fight-card.turn-on button[onclick^="heroAttackFoe"]');
        const fid = e.foes[0].id;
        await heroAttackFoe(fid);
        out.t1 = enc().turn;
        out.pill = (document.querySelector('.foe-card .foe-said .roll-pill') || {}).textContent || '';
        out.heroOff = !!document.querySelector('.hero-fight-card.turn-off') && !document.querySelector('.hero-fight-card button[onclick^="heroAttackFoe"]');
        out.foeOn = !!document.querySelector('.foe-card.turn-on button[onclick^="foeAttackHero"]');
        out.head = !!document.querySelector('.foe-card .foe-said .fs-head b');
        await foeAttackHero(fid, 0);
        out.r2 = enc().round; out.t2 = enc().turn;
      } finally { window._doInlineRoll = keep; }
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter(); render();
      return out;`);
    checks.push({ ok: !turn.err && turn.t0 === 'hero' && turn.heroOn && turn.t1 === 'foes' && turn.heroOff && turn.foeOn && turn.r2 === turn.r1 + 1 && turn.t2 === 'hero',
      msg: `a fight runs in turns: your card is live on your turn, the foe's on its turn, and the round advances by itself (${JSON.stringify(turn)})` });
    checks.push({ ok: !turn.err && /9/.test(turn.pill) && !/\b0\b/.test(turn.pill) && turn.head,
      msg: `an Eye on your attack shows the real total, not 0, under a bold one-word result (${JSON.stringify(turn.pill)})` });

    const scr = await safe(`
      openNavGroup('play'); playClearFeed();
      char.saga.step = 'haven';
      for (let i = 0; i < 14; i++) playSay('Line ' + i + ' of the story, long enough to take some room on a phone screen.');
      renderPlay(); await new Promise(r => setTimeout(r, 60));
      while (document.querySelector('#play-body .story-beat.waiting')) { playNextBeat(); await new Promise(r => setTimeout(r, 5)); }   // a reader taps through the beats
      window.scrollTo(0, 300); await new Promise(r => setTimeout(r, 60));
      const y0 = window.scrollY;
      playSay('The newest line.'); renderPlay(); await new Promise(r => setTimeout(r, 60));
      const fd = document.querySelector('#play-body .play-feed');
      const last = fd && fd.lastElementChild; const rc = last && last.getBoundingClientRect(); const fr = fd.getBoundingClientRect();
      const visible = !!rc && rc.bottom <= Math.min(window.innerHeight, fr.bottom) + 2 && rc.top >= Math.max(0, fr.top) - 2;
      return { y0, y1: window.scrollY, visible, text: last && last.textContent };`);
    checks.push({ ok: !scr.err && scr.y0 > 0 && scr.y1 > 0 && scr.visible && /newest/.test(scr.text),
      msg: `a new line on Play keeps your place on the page and is scrolled into view (${JSON.stringify(scr)})` });

    const tap = await safe(`
      openNavGroup('play'); document.body.classList.add('hdr-slim');
      document.querySelector('.bn-item[data-group="journal"]').click();
      await new Promise(r => setTimeout(r, 450));
      const g = document.querySelector('.panel.active').id; openNavGroup('play');
      return { panel: g, slim: document.body.classList.contains('hdr-slim') };`);
    checks.push({ ok: !tap.err && tap.panel !== 'panel-play' && !tap.slim,
      msg: `one tap on a nav button works while the header is folded (it used to only unfold it) (${JSON.stringify(tap)})` });

    // ---- Pick a foe for me ----
    const fs = await safe(`
      const missing = []; Object.values(FOE_POOLS).forEach(P => P.t.flat().forEach(n => { if (!_foeExists(n)) missing.push(n); }));
      const top = w => Object.entries(w).sort((a, b) => b[1] - a[1])[0][0];
      const story = top(_foePoolWeights({ terrain: 'forest', land: 'wild', story: 'Servants of the Enemy — Terrible Misfortune', place: '' }));
      const moria = top(_foePoolWeights({ terrain: 'moria', land: 'dark', story: '', place: '' }));
      const freeW = _foePoolWeights({ terrain: 'road', land: 'free', story: '', place: '' });
      const keepEnd = char.endCur, keepJ = JSON.stringify(char.journey);
      char.journey = Object.assign(JSON.parse(JSON.stringify(DEFAULT_CHARACTER.journey)), { active: true, region: 'dark', totalHexes: 9, currentHex: 2, events: [], pendingScene: { name: 'Despair', detail: 'Dire confrontation' } });
      char.endCur = char.endMax; const hard = suggestFoes({ pool: 'orcs' }).tier;
      char.journey.region = 'dark'; char.journey.pendingScene = null; char.endCur = 1; const easy = suggestFoes({ pool: 'bandits' }).tier;
      char.endCur = keepEnd; char.journey = JSON.parse(keepJ); saveCharacter();
      return { missing, story, moria, freeTrolls: 'trolls' in freeW, hard, easy };`);
    checks.push({ ok: !fs.err && !fs.missing.length && fs.story === 'servants' && fs.moria === 'goblins' && !fs.freeTrolls && fs.hard === 2 && fs.easy === 0,
      msg: `"Pick a foe for me" follows the story, the land and the hero: event names the foe, Moria means goblins, no trolls in the Free Lands, a dire Dark-Land fight is deadly, a hurt hero in the Dark Lands gets an ordinary one (${JSON.stringify(fs)})` });

    const fui = await safe(`
      openNavGroup('play'); char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter();
      await playFight();
      const rnd = Math.random; Math.random = () => 0.99;   // a 6 on the count die: ordinary Orcs bring company
      try { renderFoeSuggest({ pool: 'orcs', tier: 0 }); } finally { Math.random = rnd; }
      await new Promise(r => setTimeout(r, 80));
      const card = document.querySelector('#bestiary-overlay.show .foe-sug');
      const btn = card && [...card.querySelectorAll('button')].find(b => /^Fight (it|them)$/.test(b.textContent.trim()));
      const want = window._foeSug ? 1 + window._foeSug.minions.length : -1;
      btn && btn.click(); await new Promise(r => setTimeout(r, 120));
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      const out = { shown: !!card, btn: !!btn, want, got: enc().foes.length, panel: document.querySelector('.panel.active').id,
        closed: !document.getElementById('bestiary-overlay').classList.contains('show') };
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter(); render();
      return out;`);
    checks.push({ ok: !fui.err && fui.shown && fui.btn && fui.want > 1 && fui.got === fui.want && fui.panel === 'panel-play' && fui.closed,
      msg: `"Something attacks!" opens with a suggested foe at the top; one tap on Fight brings it into the fight on ▶ Play (${JSON.stringify(fui)})` });

    const ob = await safe(`
      const keepAlert = window.alert; window.alert = () => {};
      const out = {};
      try {
        for (const [k, L] of [['eye', ORC_BAND_LEADER.eye], ['rune', ORC_BAND_LEADER.rune], ['six', ORC_BAND_LEADER[6]]]) {
          char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
          window._lastOrcBand = { leader: L, tally: { '2 Orc Soldiers': 1, '1 Orc Guard + 1 Goblin Archer': 1 }, n: 2 };
          try { orcBandToEncounter(); out[k] = enc().foes.map(f => f.name).join(','); } catch (e) { out[k] = 'THREW ' + e.message; }
        }
        char.moriaMode = true; char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
        const sg = suggestFoes({ pool: 'goblins' });
        out.moria = { band: !!sg.band, why: sg.why.join(' '), n: 1 + sg.minions.length };
      } finally { window.alert = keepAlert; char.moriaMode = false; char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter(); render(); }
      return out;`);
    const want = 'Orc Soldier,Orc Soldier,Orc Guard,Goblin Archer';
    checks.push({ ok: !ob.err && ob.six === 'Orc-chieftain,' + want && ob.rune === 'Orc-chieftain,' + want && ob.eye === 'Great Orc Chief,' + want,
      msg: `a rolled Orc-Band enters the fight whole: "2 Orc Soldiers" is two, "1 Orc Guard + 1 Goblin Archer" is both, the ᚱ leader no longer throws, the 👁 leader is a Great Orc Chief (${JSON.stringify(ob)})` });
    checks.push({ ok: !ob.err && ob.moria && ob.moria.band && /Orc-Band table/.test(ob.moria.why) && ob.moria.n >= 2,
      msg: `in Moria, a suggested Orc or goblin fight is rolled on the Moria Orc-Band table (${JSON.stringify(ob.moria)})` });

    const words = await safe(`
      openNavGroup('play'); playClearFeed();
      char.saga = Object.assign({}, char.saga, { started: true, step: 'location' });
      const keepRoll = _doInlineRoll, keepModal = showModal;
      const out = {};
      try {
        window.showModal = async () => 'Stealth';
        window._doInlineRoll = () => ({ total: 5, outcome: 'FAIL', icons: 0, featSpecial: null, featValue: 3 });
        await playAttempt();
        out.fail = [...document.querySelectorAll('#play-body .play-feed p')].map(p => p.textContent).filter(t => /Move unseen/.test(t)).pop() || '';
        window._doInlineRoll = () => ({ total: 18, outcome: 'SUCCESS', icons: 1, featSpecial: null, featValue: 9 });
        sagaState().failedAt = null;   // a failed try waits until something changes (owner's choice 2026-12-26)
        await playAttempt();
        out.ok = [...document.querySelectorAll('#play-body .play-feed p')].map(p => p.textContent).filter(t => /Move unseen/.test(t)).pop() || '';
      } finally { window._doInlineRoll = keepRoll; window.showModal = keepModal; }
      out.noVague = !/it works|it doesn.t/i.test(out.fail + out.ok);
      return out;`);
    checks.push({ ok: !words.err && /You are noticed/.test(words.fail) && /slip by unseen/.test(words.ok) && /great success/i.test(words.ok) && words.noVague,
      msg: `a Play attempt says what happened to THAT attempt ("You are noticed…" / "You slip by unseen…"), not "it works" / "it doesn't" (${JSON.stringify(words)})` });

    const rw = await safe(`
      const out = {};
      rollFromSheet('Stealth'); await new Promise(r => setTimeout(r, 60));
      const b = document.getElementById('roll-banner');
      const okRoll = /Success/.test((b.querySelector('.rb-ribbon') || {}).textContent || '');
      out.said = (b.querySelector('.rb-said') || {}).textContent || '';
      out.saidRight = out.said === (okRoll ? ROLL_MEANING.Stealth[0] : ROLL_MEANING.Stealth[1]);
      rollFromSheet('Swords'); await new Promise(r => setTimeout(r, 60));
      out.attack = (document.querySelector('#roll-banner .rb-said') || {}).textContent || '';
      out.history = [...document.querySelectorAll('.hl-out')].slice(0, 3).map(e => e.textContent).join(' | ');
      out.words = [outcomeWords('SUCCESS (Rune!)'), outcomeWords('FAIL (Miserable + Eye)'), outcomeWords('FAIL'), outcomeWords('SUCCESS')];
      return out;`);
    checks.push({ ok: !rw.err && rw.saidRight && /^You (hit|miss)\.$/.test(rw.attack) && !/SUCCESS|FAIL/.test(rw.history) && /Success|Failure/.test(rw.history)
        && rw.words.join('|') === 'Success — the Rune|Failure — the Eye, while Miserable|Failure|Success',
      msg: `every Dice-tab roll says what it means for that skill ("You are noticed." / "You hit."), and no roll shows the raw SUCCESS / FAIL codes (${JSON.stringify(rw)})` });

    // A foe card shows its abilities as names; the rule text opens one at a time on a tap.
    const fc = await safe(`
      const all = allBestiary(); const i = all.findIndex(x => x.name === 'Great Orc Bodyguard');
      addFoeFromBestiary(i); document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      renderEncounter();
      const card = () => [...document.querySelectorAll('.foe-card')].find(c => /Great Orc Bodyguard/.test(c.textContent));
      const out = { chips: [...card().querySelectorAll('.fell-chip')].map(b => b.textContent),
        before: /Unaffected by unarmed attacks/.test(card().textContent), words: (card().querySelector('.foe-words') || {}).textContent || '' };
      const chip = [...card().querySelectorAll('.fell-chip')].find(b => b.textContent === 'Hideous Toughness');
      chip && chip.click();
      out.after = /Unaffected by unarmed attacks/.test((card().querySelector('.fell-desc') || {}).textContent || '');
      out.trait = foeTraits('Hatred (Dwarves). Sunlight-averse.');
      return out;`);
    checks.push({ ok: !fc.err && fc.chips.join('|') === 'Hate Sunlight|Denizen of the Dark|Hideous Toughness' && !fc.before && fc.after && /Fierce, Wary/.test(fc.words)
        && fc.trait.abilities[0].name === 'Hatred' && fc.trait.words[0] === 'Sunlight-averse',
      msg: `a foe card lists its abilities as names and opens one's rule text on a tap, instead of printing every ability in full (${JSON.stringify(fc)})` });

    // "Skip my attack this turn" always moves the fight on — even with no foe engaged.
    const hp = await safe(`
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
      const all = allBestiary(); ['Orc-chieftain', 'Orc Soldier'].forEach(n => addFoeFromBestiary(all.findIndex(x => x.name === n)));
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      const out = {};
      await encHeroPass(); out.t1 = enc().turn;
      await encFoesHold(); out.r1 = enc().round;
      enc().foes.forEach(f => { f.engaged = false; });
      await encHeroPass(); out.r2 = enc().round; out.t2 = enc().turn;
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter(); render();
      return out;`);
    checks.push({ ok: !hp.err && hp.t1 === 'foes' && hp.r2 === hp.r1 + 1 && hp.t2 === 'hero',
      msg: `"Skip my attack this turn" hands the turn to the foes, and with no foe engaged it passes the round instead of doing nothing (${JSON.stringify(hp)})` });

    // After you act, the screen says the foes attack now; old results are marked; stale toasts drop.
    const tv = await safe(`
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
      const all = allBestiary(); ['Orc-chieftain', 'Orc Soldier'].forEach(n => addFoeFromBestiary(all.findIndex(x => x.name === n)));
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      const out = {};
      const f0 = enc().foes[0]; _encStash(f0.id, 'line', null, '<b>It misses you</b>');
      await encHeroPass();
      const over = document.querySelector('.hero-fight-card .hero-turn-over');
      out.over = !!over && /Now the foes attack/.test(over.textContent) && getComputedStyle(over).opacity === '1';
      out.fresh = !document.querySelector('.foe-said.old');
      await encFoesHold();
      out.old = /Last round/.test((document.querySelector('.foe-said.old') || {}).textContent || '');
      document.querySelectorAll('#toast-wrap .toast').forEach(t => t.remove());
      showToast('Round 3 — your turn'); showToast('Round 4 — your turn'); showToast('Round 5 — your turn');
      out.queued = [...document.querySelectorAll('#toast-wrap .toast.queued')].map(t => t.textContent);
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter(); render();
      return out;`);
    checks.push({ ok: !tv.err && tv.over && tv.fresh && tv.old && tv.queued.length === 1 && /Round 5/.test(tv.queued[0]),
      msg: `after your turn the hero card says the foes attack now, last round's results are marked "Last round", and a stale "Round 3" toast never waits behind "Round 5" (${JSON.stringify(tv)})` });

    // The Chronicle can be cleared as a whole, keeps its date, and Undo brings it back.
    const cc = await safe(`
      setStriderMode && !isSolo() && setStriderMode(true);
      pushBlock('prose', 'note', 'We reached the ford at dusk.', 'manual');
      const before = journal.entries.length, clock = JSON.stringify(journal.clock);
      openNavGroup(navGroupOf('chronicle').id); document.querySelector('.tab[data-tab="chronicle"]').click(); renderChronicle();
      const btn = document.getElementById('ch-clear-btn'); const tools = btn.closest('details'); if (tools) tools.open = true;
      const out = { before, shown: !!btn && btn.checkVisibility() };
      btn.click(); await new Promise(r => setTimeout(r, 150));
      const yes = [...document.querySelectorAll('.menu-overlay.show button')].find(b => /Clear the Chronicle/.test(b.textContent));
      yes && yes.click(); await new Promise(r => setTimeout(r, 150));
      out.after = journal.entries.length; out.scenes = journal.scenes.length;
      out.clock = JSON.stringify(journal.clock) === clock;
      out.stored = JSON.parse(localStorage.getItem(journalKey())).entries.length;
      out.hidden = document.getElementById('ch-clear-btn').hidden;
      const undo = [...document.querySelectorAll('#toast-wrap .toast-action')].find(b => b.textContent === 'Undo');
      undo && undo.click();
      out.undone = journal.entries.length === before;
      return out;`);
    checks.push({ ok: !cc.err && cc.before > 0 && cc.shown && cc.after === 0 && cc.scenes === 0 && cc.stored === 0 && cc.clock && cc.hidden && cc.undone,
      msg: `"Clear the Chronicle" empties the journal (and its saved copy), keeps the date, hides itself when empty, and Undo restores it (${JSON.stringify(cc)})` });

    // Moria: setting out asks for the Band and the mission first, and can do both on the spot.
    const mb = await safe(`
      const was = char.moriaMode; char.moriaMode = true;
      char.band.allies = []; char.mission.active = false; saveCharacter();
      const press = async re => { await new Promise(r => setTimeout(r, 120)); const b = [...document.querySelectorAll('.menu-overlay.show button')].find(x => re.test(x.textContent)); if (b) b.click(); return !!b; };
      const out = {};
      out.choice = (_playStepChoices ? '' : '');
      playSetOut();
      out.askedBand = await press(/Roll my Band of six/);
      out.allies = char.band.allies.length;
      out.askedPlan = await press(/Use a standard plan/);
      out.planned = !!char.mission.active;
      out.toWhere = await press(/Cancel/);
      // Ready now: the Journey tab starts without asking again.
      char.journey.active = false; document.getElementById('j-totalHexes').value = 4;
      await startJourney();
      out.started = !!char.journey.active;
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      char.journey.active = false; char.moriaMode = was; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !mb.err && mb.askedBand && mb.allies === 6 && mb.askedPlan && mb.planned && mb.started,
      msg: `in Moria, setting out first gathers the Band and plans the mission, then the journey starts without asking again (${JSON.stringify(mb)})` });

    // Moria on ▶ Play: a location is explored chamber by chamber, and orcs come as an Orc-band.
    const mch = await safe(`
      const was = char.moriaMode; char.moriaMode = true;
      if (!char.saga.started) { char.saga.started = true; char.saga.premise = 'Reclaim the halls'; }
      char.journey.destination = 'the Twenty-first Hall'; char.journey.active = false;
      sagaState().step = 'location'; delete sagaState().chamber;
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter();
      openNavGroup('play'); renderPlay();
      const btn = q => document.querySelector('#panel-play button[onclick="' + q + '"]');
      const out = { explore: !!btn('playExploreChamber()') };
      const real = genChamber;
      genChamber = () => ({ appr: 'Shunned', type: 'Orc-nest', cond: 'Held by foes', chal: 'Combat' });
      btn('playExploreChamber()').click();
      out.band = !!(sagaState().chamber && sagaState().chamber.band);
      out.fightBtn = !!btn('playChamberFight()');
      out.said = /Orc-band/.test(document.getElementById('panel-play').textContent);
      btn('playChamberFight()').click();
      out.foes = enc().foes.length;
      out.fightOnPlay = !!document.querySelector('#play-fight #encounter-card-wrap');
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter();
      openNavGroup('play'); renderPlay();
      genChamber = () => ({ appr: 'Ancient', type: 'Stairs', cond: 'Blocked', chal: 'Athletics' });
      btn('playExploreChamber()').click();
      out.meet = !!btn('playChamberChallenge()');
      await playChamberChallenge();
      out.met = !!sagaState().chamber.met && !!btn('playExploreChamber()');
      genChamber = real;
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.moriaMode = was; delete sagaState().chamber; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !mch.err && mch.explore && mch.band && mch.fightBtn && mch.said && mch.foes >= 2 && mch.fightOnPlay && mch.meet && mch.met,
      msg: `in Moria, ▶ Play explores a location chamber by chamber; a Combat chamber rolls an Orc-band that can be fought, a skill chamber is rolled in place (${JSON.stringify(mch)})` });

    // A chamber reads as a sentence: no "test your Token of hope", no stray capitals mid-name.
    const cl = await safe(`return { hope: chamberLine({ appr: 'Austere', type: 'Guard Post or Armoury', cond: 'Shattered by earthquake', chal: 'Token of hope' }),
      skill: chamberLine({ appr: 'Ancient', type: 'Great Hall', cond: 'Mostly intact', chal: 'Lore' }) };`);
    checks.push({ ok: !cl.err && /guard post or armoury/.test(cl.hope) && !/test your Token/i.test(cl.hope) && /token of hope/.test(cl.hope) && /great hall/.test(cl.skill) && /test your Lore/.test(cl.skill),
      msg: `a chamber reads as a sentence — a token of hope is not a test, and the room type is lower case (${JSON.stringify(cl)})` });

    // Fleeing: getting clear of every foe ends the encounter; clear of one of two does not.
    const fl = await safe(`
      const foe = (id, n) => ({ id, name: n, endMax: 12, endCur: 12, parry: 3, armour: 1, might: 0, hateMax: 2, hateCur: 2, atkTN: 14,
        attacks: [{ name: 'sword', dice: 2, dmg: 4, inj: 14 }], fell: '', engaged: true, wounded: false, slain: false });
      const realRoll = window._doInlineRoll, realModal = window.showModal, realAlert = window.alert;
      window._doInlineRoll = () => ({ total: 20, outcome: 'SUCCESS', icons: 0, featValue: 10, featSpecial: null });
      window.showModal = async () => 'defensive'; window.alert = () => {};
      const out = {};
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.encounter.active = true;
      char.encounter.foes = [foe('a', 'Orc'), foe('b', 'Goblin')]; saveCharacter();
      await flyYouFools();
      out.twoLeft = char.encounter.foes.length === 2 && char.encounter.active === true;
      char.encounter.foes = [foe('c', 'Orc')]; char.encounter.turn = 'hero'; saveCharacter();
      await flyYouFools();
      out.oneEnded = !(char.encounter.foes || []).length;
      window._doInlineRoll = realRoll; window.showModal = realModal; window.alert = realAlert;
      return out;`);
    checks.push({ ok: !fl.err && fl.twoLeft && fl.oneEnded,
      msg: `a successful escape from every foe ends the encounter; getting clear of one while another is still on you does not (${JSON.stringify(fl)})` });

    // Moria: the Band shows on the hero sheet only once a Band exists, and only in Moria.
    const sb = await safe(`
      const was = char.moriaMode, wasBand = JSON.parse(JSON.stringify(char.band));
      const out = {};
      char.moriaMode = false; char.band.allies = [{ id: 'x1', name: 'Fundin', gift: 'Stout', injury: 'moderate', fatigue: '' }]; render();
      out.offMoria = !document.getElementById('sheet-band');
      char.moriaMode = true; char.band.allies = []; render();
      out.noBand = !document.getElementById('sheet-band');
      char.band.allies = [{ id: 'x1', name: 'Fundin', gift: 'Stout', injury: 'moderate', fatigue: '' }, { id: 'x2', name: 'Thrór', gift: 'Keen', outOfAction: true }];
      char.band.readiness = 4; render();
      const el = document.getElementById('sheet-band');
      const t = el ? el.textContent : '';
      out.shown = !!el && /Fundin/.test(t) && /Stout/.test(t) && /moderate injury/.test(t) && /Out of action/.test(t) && /Readiness\s*4/.test(t) && /Rally/.test(t) && t.includes('1/2');
      out.link = !!(el && el.querySelector('button[onclick*="band"]'));
      char.moriaMode = was; char.band = wasBand; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !sb.err && sb.offMoria && sb.noBand && sb.shown && sb.link,
      msg: `the hero sheet shows the Band only in Moria and only once a Band is rolled — Readiness, Dispositions, each dwarf's Gift and state, and a link to the Band tab (${JSON.stringify(sb)})` });

    // Build is in the Hero group only while the hero is not built; afterwards it is reached on purpose.
    const bt = await safe(`
      const save = JSON.stringify(char);
      const vis = () => { const t = document.querySelector('.tab[data-tab="build"]'); return !!t && t.style.display !== 'none'; };
      const out = {};
      document.querySelector('.tab[data-tab="character"]').click();
      char.culture = ''; render(); refreshNav();
      out.blank = vis();
      char.culture = 'Bardings'; char.saga = Object.assign({}, char.saga || {}, { started: true }); render(); refreshNav();
      out.builtHidden = !vis();
      out.inMenu = !!document.querySelector('#menu-overlay button[onclick="openBuild()"]') && !!document.querySelector('#edit-build-row');
      openBuild();
      out.opens = document.querySelector('.tab.active') && document.querySelector('.tab.active').dataset.tab === 'build' && vis();
      document.querySelector('.tab[data-tab="character"]').click();
      out.leaves = !vis();
      Object.assign(char, JSON.parse(save)); saveCharacter(); render(); refreshNav();
      return out;`);
    checks.push({ ok: !bt.err && bt.blank && bt.builtHidden && bt.inMenu && bt.opens && bt.leaves,
      msg: `Build sits in the Hero group only until the hero is built; then Menu → Creation steps or Edit opens it, and it leaves the bar again afterwards (${JSON.stringify(bt)})` });

    // Moria: a planned mission is shown once applied — Band tab, hero sheet and Play — and can be ended with an outcome.
    const mi = await safe(`
      const save = JSON.stringify({ moria: char.moriaMode, band: char.band, mission: char.mission, saga: char.saga, ea: char.eyeAwareness, hm: char.huntMod, hr: char.huntRegion });
      const realModal = window.showModal;
      const out = {};
      char.moriaMode = true;
      char.band.allies = [{ id: 'y1', name: 'Nár', gift: 'Stout' }, { id: 'y2', name: 'Frár', gift: 'Keen' }];
      char.mission = { active: false, objective: 'Reclaim an important landmark', size: 'small', warGear: 'gearedForWar', specialisation: 'sentinels', prevOutcome: '', fpDuration: 'brief', roster: [] };
      render(); renderBand();
      out.before = !document.getElementById('mission-now');
      applyMissionSetup(true); renderBand();
      const cur = document.getElementById('m-current');
      out.band = !!cur && /Reclaim an important landmark/.test(cur.textContent) && /Small Band, geared for war, Sentinels/.test(cur.textContent) && /2 dwarves/.test(cur.textContent);
      const sheet = document.getElementById('sheet-band');
      out.sheet = !!sheet && /Reclaim an important landmark/.test(sheet.textContent);
      char.saga = Object.assign({}, char.saga || {}, { started: true, ended: false }); renderPlay();
      const pm = document.querySelector('#panel-play .play-mission');
      out.play = !!pm && /Reclaim an important landmark/.test(pm.textContent);
      window.showModal = async () => 'qualified';
      await endMission();
      window.showModal = realModal;
      out.ended = char.mission.active === false && char.mission.prevOutcome === 'qualified' && !document.getElementById('mission-now');
      const o = JSON.parse(save);
      char.moriaMode = o.moria; char.band = o.band; char.mission = o.mission; char.saga = o.saga; char.eyeAwareness = o.ea; char.huntMod = o.hm; char.huntRegion = o.hr;
      saveCharacter(); render();
      return out;`);
    checks.push({ ok: !mi.err && mi.before && mi.band && mi.sheet && mi.play && mi.ended,
      msg: `a planned Moria mission shows once applied — objective, party and Band on the Band tab, the hero sheet and Play — and ending it records the outcome for the next plan (${JSON.stringify(mi)})` });

    // ▶ Play is the one screen: the tray rolls a skill or a Band Disposition in place, asks only about Hope / a Gift,
    // and tells the result in the story — the drawer stays shut until Details.
    const tr = await safe(`
      const save = JSON.stringify({ moria: char.moriaMode, band: char.band, saga: char.saga, hope: char.hopeCur });
      const realModal = window.showModal;
      const out = {};
      char.saga = Object.assign({}, char.saga || {}, { started: true, ended: false, step: 'haven' });
      char.hopeCur = 3; playClearFeed(); closeRollDrawer();
      document.querySelector('.bn-item[data-group="play"]').click(); renderPlay();
      out.tray = !document.getElementById('play-tray') && !!document.querySelector('#panel-play .play-rollany button');
      window.showModal = async (o) => { const b = document.getElementById('styled-modal-body'); b.innerHTML = o.message || ''; const h = document.getElementById('rp-hope'); if (h) h.checked = true; return true; };
      document.querySelector('#panel-play .play-rollany button').click();
      const aw = [...document.querySelectorAll('#peek-body [onclick^="peekRoll"]')].find(b => /Awareness/.test(b.textContent));
      if (aw) aw.click(); await new Promise(r => setTimeout(r, 60));
      out.hopeSpent = char.hopeCur === 2;
      const feed = document.querySelector('#panel-play .play-feed');
      out.inFeed = !!feed && /Awareness/.test(feed.textContent) && !!feed.querySelector('.roll-pill') && !!feed.querySelector('.pt-details');
      out.drawerShut = !document.getElementById('roll-drawer').classList.contains('open');
      char.moriaMode = true; char.band.allies = [{ id: 'z1', name: 'Grór', gift: 'Stout' }]; char.band.dispositions = { expertise: 2, manoeuvre: 2, rally: 2, vigilance: 2, war: 3 };
      saveCharacter(); renderPlay();
      const bb = [...document.querySelectorAll('#panel-play .play-rollany button')].find(b => /Band/.test(b.textContent));
      if (bb) bb.click();
      out.bandSide = document.querySelectorAll('#peek-body .pb-roll').length === 5;
      const war = [...document.querySelectorAll('#peek-body .pb-roll')].find(b => /War/.test(b.textContent));
      if (war) war.click(); await new Promise(r => setTimeout(r, 60));
      out.bandFeed = /Band War/.test(document.querySelector('#panel-play .play-feed').textContent);
      window.showModal = async () => 'painful';
      await playBandTest('endurance');
      out.endFeed = /Endurance test/.test(document.querySelector('#panel-play .play-feed').textContent);
      window.showModal = realModal;
      const o = JSON.parse(save); char.moriaMode = o.moria; char.band = o.band; char.saga = o.saga; char.hopeCur = o.hope;
      saveCharacter(); render();
      return out;`);
    checks.push({ ok: !tr.err && tr.tray && tr.hopeSpent && tr.inFeed && tr.drawerShut && tr.bandSide && tr.bandFeed && tr.endFeed,
      msg: `▶ Play's "Roll a skill" / "Roll for the Band" open the hero's and the Band's pages, and a skill (with an optional Hope spend), a Disposition and a test roll in place, and tells each result in the story (${JSON.stringify(tr)})` });

    // Look things up without leaving Play: the header name opens the hero sheet over the page, the Band chip the Band;
    // a skill tapped there rolls into Play's story.
    const pk = await safe(`
      const save = JSON.stringify({ moria: char.moriaMode, band: char.band, saga: char.saga, hope: char.hopeCur });
      const out = {};
      char.saga = Object.assign({}, char.saga || {}, { started: true, ended: false, step: 'haven' });
      char.hopeCur = 0; playClearFeed(); closeRollDrawer();
      char.moriaMode = true; char.band.allies = [{ id: 'q1', name: 'Bofri', gift: 'Stout' }]; saveCharacter(); render();
      document.querySelector('.bn-item[data-group="play"]').click(); renderPlay();
      window.scrollTo(0, 0); if (typeof setSlimHeader === 'function') setSlimHeader(false);
      document.getElementById('char-name').click();
      const ov = document.getElementById('peek-overlay');
      out.hero = ov.classList.contains('show') && document.querySelectorAll('#peek-body .s-skill').length >= 18;
      out.stillPlay = document.querySelector('.tab.active').dataset.tab === 'play';
      const pill = document.getElementById('band-pill');
      out.pill = !!pill && !pill.hidden && pill.textContent.includes('1/1');
      [...document.querySelectorAll('#peek-body .s-skill')].find(b => /Awareness/.test(b.textContent)).click();
      await new Promise(r => setTimeout(r, 50));
      out.closed = !ov.classList.contains('show');
      out.rolledIntoPlay = /Awareness/.test((document.querySelector('#panel-play .play-feed') || {}).textContent || '');
      out.drawerShut = !document.getElementById('roll-drawer').classList.contains('open');
      pill.click();
      out.band = ov.classList.contains('show') && /Bofri/.test(document.getElementById('peek-body').textContent);
      closePeek();
      const o = JSON.parse(save); char.moriaMode = o.moria; char.band = o.band; char.saga = o.saga; char.hopeCur = o.hope; saveCharacter(); render();
      out.pillGone = document.getElementById('band-pill').hidden === !(o.moria && (o.band.allies || []).length);
      return out;`);
    checks.push({ ok: !pk.err && pk.hero && pk.stillPlay && pk.pill && pk.closed && pk.rolledIntoPlay && pk.drawerShut && pk.band && pk.pillGone,
      msg: `the header name opens the hero sheet over Play (a skill tapped there rolls into the story), and in Moria a Band chip opens the Band (${JSON.stringify(pk)})` });

    // A Moria Battle is led from ▶ Play too, and its card goes home when the battle is over.
    const bat = await safe(`
      const save = JSON.stringify({ moria: char.moriaMode, battle: char.battle, saga: char.saga });
      const out = {};
      char.moriaMode = true; char.saga = Object.assign({}, char.saga || {}, { started: true, ended: false });
      char.battle = Object.assign({}, char.battle || {}, { active: true, foeResistance: 9, foeResMax: 9, foeMight: 2, round: 1, log: [], advantages: [], complications: [] });
      saveCharacter(); render(); openNavGroup('play'); renderPlay();
      out.onPlay = !!document.querySelector('#play-fight #battle-active-card') && /A battle/.test(document.querySelector('#play-body').textContent);
      document.querySelector('.tab[data-tab="battle"]') && (document.querySelector('.tab[data-tab="battle"]').style.display = '');
      document.querySelector('.tab[data-tab="battle"]').click();
      out.homeOnTab = !!document.querySelector('#panel-battle #battle-active-card');
      openNavGroup('play'); renderPlay();
      char.battle.active = false; renderBattle(); await new Promise(r => setTimeout(r, 30));
      out.backToStory = !document.querySelector('#play-fight #battle-active-card') && !!document.querySelector('#play-body .play-scene');
      const o = JSON.parse(save); char.moriaMode = o.moria; char.battle = o.battle; char.saga = o.saga; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !bat.err && bat.onPlay && bat.homeOnTab && bat.backToStory,
      msg: `a Moria Battle is led from ▶ Play; the Battle tab still has it when opened, and the story comes back when it ends (${JSON.stringify(bat)})` });

    // Councils, Skill Endeavours and the Fellowship Phase are scenes on ▶ Play: set up, rolled and finished there.
    const scn = await safe(`
      const save = JSON.stringify({ council: char.council, se: char.skillEndeavour, saga: char.saga, moria: char.moriaMode, fpw: char.fpWizardState });
      const out = {};
      char.saga = Object.assign({}, char.saga || {}, { started: true, ended: false, step: 'location', scene: null });
      char.council = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.council)); saveCharacter(); render();
      openNavGroup('play'); renderPlay();
      playCouncil('council');
      out.setupOnPlay = document.querySelector('.tab.active').dataset.tab === 'play' && !!document.querySelector('#play-fight #council-setup-card') && document.getElementById('council-setup-card').style.display !== 'none';
      document.getElementById('c-topic').value = 'Ask the warden for a guide';
      startCouncil(); renderPlay();
      out.activeOnPlay = !!document.querySelector('#play-fight #council-active-card') && document.getElementById('council-active-card').style.display !== 'none';
      finalizeCouncil('success'); renderPlay(); await new Promise(r => setTimeout(r, 20));
      const back = [...document.querySelectorAll('#play-body button')].find(b => /^Back to the story$/.test(b.textContent.trim()));
      out.back = !!back; back && back.click();
      out.home = !!document.querySelector('#panel-council #council-active-card') && !!document.querySelector('#play-body .play-scene');
      // the Fellowship Phase opens on Play, not as a pop-up
      char.moriaMode = false; char.fpWizardState = null; saveCharacter();
      await playFellowship();
      out.fpOnPlay = !!document.querySelector('#play-fight #fp-wizard-box') && !document.getElementById('fp-wizard-overlay').classList.contains('show');
      fpClose(); renderPlay();
      out.fpHome = !!document.querySelector('#fp-wizard-overlay #fp-wizard-box') && !(char.saga.scene);
      const o = JSON.parse(save); char.council = o.council; char.skillEndeavour = o.se; char.saga = o.saga; char.moriaMode = o.moria; char.fpWizardState = o.fpw; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !scn.err && scn.setupOnPlay && scn.activeOnPlay && scn.back && scn.home && scn.fpOnPlay && scn.fpHome,
      msg: `a Council is set up, rolled and finished on ▶ Play and then the story comes back; the Fellowship Phase opens on Play, not as a pop-up (${JSON.stringify(scn)})` });

    // The setup tabs say when what they hold is being played on ▶ Play, and take you back there.
    const opb = await safe(`
      const save = JSON.stringify({ enc: char.encounter, saga: char.saga });
      const out = {};
      char.saga = Object.assign({}, char.saga || {}, { started: true, ended: false, scene: null });
      char.encounter = { active: true, round: 1, foes: [{ id: 'b1', name: 'Orc', endCur: 8, endMax: 8, hateCur: 2, hateMax: 2, parry: 2, armour: 1, slain: false, engaged: true, attacks: [] }], weaponIdx: 0, adv: {} };
      saveCharacter(); render(); openNavGroup('adventure'); document.querySelector('.tab[data-tab="combat"]').click();
      const ban = document.querySelector('#panel-combat > .on-play');
      out.banner = !!ban && /Story screen/.test(ban.textContent) && !!document.querySelector('#panel-combat #encounter-card-wrap');
      ban && ban.querySelector('button').click();
      out.back = document.querySelector('.tab.active').dataset.tab === 'play' && !!document.querySelector('#play-fight #encounter-card-wrap');
      const o = JSON.parse(save); char.encounter = o.enc; char.saga = o.saga; saveCharacter(); render();
      document.querySelector('.tab[data-tab="combat"]').click();
      out.goneWhenOver = !document.querySelector('#panel-combat > .on-play');
      return out;`);
    checks.push({ ok: !opb.err && opb.banner && opb.back && opb.goneWhenOver,
      msg: `the Combat tab says a fight is being fought on ▶ Play and takes you back there; the note goes when the fight is over (${JSON.stringify(opb)})` });

    // RAW: at 0 Endurance a hero drops unconscious — no attack, no flight; a foe hits automatically and
    // only a Protection test stands between them and a Wound. A second Wound makes them Dying; a HEALING
    // roll saves them; otherwise they come round at 1 Endurance.
    const ko = await safe(`
      const save = JSON.stringify(char);
      const realRoll = window._doInlineRoll, realProt = window._protectionRoll, realSev = window.rollWoundSeverity, realAlert = window.alert, realModal = window.showModal;
      window.alert = () => {}; window.showModal = async () => true;
      const foe = { id: 'k1', name: 'Orc', endMax: 12, endCur: 12, parry: 2, armour: 1, might: 0, hateMax: 2, hateCur: 2, atkTN: 14,
        attacks: [{ name: 'scimitar', dice: 2, dmg: 4, inj: 16 }], fell: '', engaged: true, wounded: false, slain: false };
      char.saga = Object.assign({}, char.saga || {}, { started: true, ended: false });
      char.encounter = { active: true, round: 1, turn: 'hero', foes: [foe], weaponIdx: 0, adv: {} };
      char.endCur = 0; char.wounded = false; char.dying = false; saveCharacter(); render();
      const out = {};
      window._doInlineRoll = () => ({ total: 30, outcome: 'SUCCESS', icons: 0, featValue: 9, featSpecial: null });   // any attack made would land
      await heroAttackFoe('k1');
      window._doInlineRoll = realRoll;
      out.noAttack = enc().foes[0].endCur === 12;
      const before = char.flyPending;
      await flyYouFools(); out.noFlee = (char.encounter.foes || []).length === 1;
      let rolled = 0; window._doInlineRoll = (...a) => { rolled++; return realRoll(...a); };
      window._protectionRoll = () => ({ total: 3, outcome: 'FAIL', isAutoSuccess: false, isAutoFail: false });
      window.rollWoundSeverity = () => ({ label: 'Severe Injury', detail: '3 days', days: 3, kind: 'severe' });
      enc().turn = 'foes';
      await foeAttackHero('k1', 0);
      out.autoHit = rolled === 0 && char.wounded === true && !char.dying;
      out.endsFight = !(enc().foes || []).length;   // a lone hero struck down: the fight ends with them
      char.encounter = { active: true, round: 1, turn: 'foes', foes: [Object.assign({}, foe, { acted: false })], weaponIdx: 0, adv: {} }; saveCharacter();
      await foeAttackHero('k1', 0);
      out.secondWoundDying = char.dying === true && heroDying();
      renderPlay();
      out.dyingChoices = !!document.querySelector('#panel-play button[onclick="playFirstAid()"]') && !!document.querySelector('#panel-play button[onclick="sagaEnd()"]');
      window._doInlineRoll = () => ({ total: 20, outcome: 'SUCCESS', icons: 0, featValue: 10, featSpecial: null });
      await playFirstAid();
      out.saved = !char.dying && char.endCur === 1 && char.wounded === true;
      char.endCur = 0; char.dying = false; char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter(); renderPlay();
      out.comeRoundOffered = !!document.querySelector('#panel-play button[onclick="heroComeRound()"]');
      heroComeRound(); out.cameRound = char.endCur === 1;
      window._doInlineRoll = realRoll; window._protectionRoll = realProt; window.rollWoundSeverity = realSev; window.alert = realAlert; window.showModal = realModal;
      Object.assign(char, JSON.parse(save)); saveCharacter(); render();
      return out;`);
    checks.push({ ok: !ko.err && ko.noAttack && ko.noFlee && ko.autoHit && ko.endsFight && ko.secondWoundDying && ko.dyingChoices && ko.saved && ko.comeRoundOffered && ko.cameRound,
      msg: `at 0 Endurance the hero is unconscious: cannot attack or flee, a foe hits without a roll (Protection decides the Wound) and the lone hero's fight ends, a second Wound is Dying, HEALING saves them, otherwise they come round at 1 Endurance (${JSON.stringify(ko)})` });

    // RAW: an adversary reads the Feat die the other way round — the Eye is its best (automatic success,
    // a Piercing Blow), the Rune counts 0.
    const fd = await safe(`
      const real = window.rollFeatOnce; let next = null;
      window.rollFeatOnce = () => next;
      next = { label: '👁', value: 0, special: 'eye' }; const eye = _doInlineRoll(0, 'normal', 30, null, { foe: true });
      next = { label: 'ᚱ', value: 11, special: 'rune' }; const rune = _doInlineRoll(0, 'normal', 1, null, { foe: true });
      next = { label: 'ᚱ', value: 11, special: 'rune' }; const heroRune = _doInlineRoll(0, 'normal', 30, null);
      next = { label: '👁', value: 0, special: 'eye' }; const prot = _foeProtectionRoll({ armour: 0 }, 30);
      window.rollFeatOnce = real;
      return { eyeWins: eye.outcome.startsWith('SUCCESS'), runeZero: rune.total === 0 && rune.outcome === 'FAIL', heroRuneWins: heroRune.outcome.startsWith('SUCCESS'), protEye: prot.outcome.startsWith('SUCCESS') };`);
    checks.push({ ok: !fd.err && fd.eyeWins && fd.runeZero && fd.heroRuneWins && fd.protEye,
      msg: `a foe's Eye is its automatic success and its Rune counts 0 (a hero's Rune still wins); a foe's Protection succeeds on the Eye (${JSON.stringify(fd)})` });

    // Fatigue: any night somewhere sheltered and safe off the road lifts 1; a Fellowship Phase lifts all.
    const fat = await safe(`
      const save = JSON.stringify({ fat: char.fatigue, saga: char.saga, j: char.journey, end: char.endCur });
      const realModal = window.showModal, realAlert = window.alert; window.alert = () => {};
      char.saga = Object.assign({}, char.saga || {}, { started: true, ended: false, step: 'location' });
      char.journey = Object.assign({}, char.journey || {}, { active: false });
      char.fatigue = 3; saveCharacter();
      let asked = '';
      window.showModal = async (o) => { asked = (o.buttons || []).map(b => b.label).join('|'); return 'haven'; };
      await playRest();
      const out = { inn: char.fatigue === 2 && /sheltered and safe/i.test(asked) };
      char.fatigue = 4; saveCharacter();
      out.fpLabel = /Fellowship Phase clears it all/.test(hintRow('Fatigue')[1] || '');
      const realConf = window.confirmStyled; window.confirmStyled = async () => true;
      const wasMoria = char.moriaMode; char.moriaMode = false; char.fpWizardState = null;
      openFPWizard(true); fpState.recoveryApplied = true; fpState.selectedUndertakings = [];
      await fpComplete();
      out.fpClears = (parseInt(char.fatigue) || 0) === 0;
      window.confirmStyled = realConf; char.moriaMode = wasMoria;
      document.getElementById('fp-wizard-overlay').classList.remove('show');
      window.showModal = realModal; window.alert = realAlert;
      const o = JSON.parse(save); char.fatigue = o.fat; char.saga = o.saga; char.journey = o.j; char.endCur = o.end; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !fat.err && fat.inn && fat.fpLabel && fat.fpClears,
      msg: `a night somewhere sheltered and safe off the road (not only a Safe Haven) lifts 1 Fatigue, and finishing a Fellowship Phase clears it all (${JSON.stringify(fat)})` });

    // In Moria the reason to set out is Balin's mission (the Mission Objective table), not a Patron Quest.
    const mr = await safe(`
      const save = JSON.stringify({ moria: char.moriaMode, mission: char.mission, saga: char.saga, band: char.band });
      const realPrompt = window.promptStyled; let shown = '';
      window.promptStyled = async (msg, def) => { shown = msg; return def; };
      char.moriaMode = true; char.band.allies = [{ id: 'm1', name: 'Nár', gift: 'Stout' }];
      char.mission = { active: false, objective: '', size: 'medium', warGear: 'prepared', specialisation: '', prevOutcome: '', fpDuration: 'brief', roster: [] };
      char.saga = { started: false, step: 'haven' }; saveCharacter();
      await sagaBegin();
      const all = Object.values(MISSION_OBJECTIVES).flat();
      const out = { fromTable: all.includes(char.saga.premise), objectiveSet: char.mission.objective === char.saga.premise, saysBalin: /Balin/.test(shown) };
      char.saga.premise = 'Dark whispers plague a Dwarven territory.'; char.mission.objective = 'Establish a new expeditionary camp'; char.saga.step = 'haven'; saveCharacter();
      openNavGroup('play'); renderPlay();
      const t = document.querySelector('#panel-play .play-sit').textContent;
      out.havenShowsMission = /Establish a new expeditionary camp/.test(t) && !/Dark whispers/.test(t);
      window.promptStyled = realPrompt;
      const o = JSON.parse(save); char.moriaMode = o.moria; char.mission = o.mission; char.saga = o.saga; char.band = o.band; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !mr.err && mr.fromTable && mr.objectiveSet && mr.saysBalin && mr.havenShowsMission,
      msg: `in Moria the saga begins with Balin's mission rolled on the Mission Objective table, and the haven shows that mission as the reason to set out (${JSON.stringify(mr)})` });

    // Moria road: the chamber a Branching-Stairs event leads to is the next thing met on Play, after the event's own roll.
    const rch = await safe(`
      const save = JSON.stringify({ moria: char.moriaMode, journey: char.journey, saga: char.saga, band: char.band, mission: char.mission });
      const realMap = window.mapMoriaEvent, realGen = window.genChamber;
      window.mapMoriaEvent = () => MORIA_JOURNEY_EVENTS.e69;
      window.genChamber = () => ({ appr: 'Austere', type: 'Great Hall', cond: 'Flooded', chal: 'Lore' });
      char.moriaMode = true; char.striderMode = char.striderMode || false;
      char.band.allies = [{ id: 'm1', name: 'Nár', gift: 'Stout' }]; char.mission.active = true;
      if (!char.saga.started) { char.saga.started = true; char.saga.premise = 'Reclaim the halls'; }
      sagaState().step = 'journey';
      char.journey = { active: true, origin: 'First Hall', destination: 'Dwarrowdelf', totalHexes: 9, currentHex: 3, hardTerrainHexes: 0,
        region: 'Dark', season: 'Spring', events: [], travelFatigue: 0, daysElapsed: 1, nextEventHex: 3, roles: {} };
      saveCharacter(); openNavGroup('play'); renderPlay();
      const labels = () => [...document.querySelectorAll('#panel-play .play-choice, #panel-play button')].map(b => b.textContent.trim());
      await playEvent();
      const out = { armed: !!(char.journey.pendingChamber && char.journey.pendingChamber.skill === 'Lore') };
      const sk = (char.journey.pendingEventRoll || {}).skill || '#'; out.rollFirst = labels().some(t => t.includes('Roll ' + sk)) && !labels().some(t => /Meet the chamber/.test(t));
      playEventSkip();
      out.chamberNext = labels().some(t => /Meet the chamber: Lore/.test(t)) && !labels().some(t => /Travel onward/.test(t));
      out.said = /Beyond it/.test(document.querySelector('#panel-play').textContent);
      const hist = history.length;
      await playChamberChallenge();
      out.rolled = /Lore.*Great Hall/.test(history[0].label || '');
      out.met = !!char.journey.pendingChamber.met;
      out.onward = labels().some(t => /Travel onward/.test(t));
      window.mapMoriaEvent = realMap; window.genChamber = realGen;
      const o = JSON.parse(save); char.moriaMode = o.moria; char.journey = o.journey; char.saga = o.saga; char.band = o.band; char.mission = o.mission; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !rch.err && rch.armed && rch.rollFirst && rch.chamberNext && rch.said && rch.rolled && rch.met && rch.onward,
      msg: `a Moria road event's chamber ("Then you come to…") is offered on Play after the event roll — Meet it: Lore rolls it, then the road goes on (${JSON.stringify(rch)})` });

    // Play-bots port: three faults the bots found, pinned.
    const pb = await safe(`
      const save = JSON.stringify(char);
      window.confirmStyled = window.confirmStyled || (async () => true);
      const realConfirm = window.confirmStyled, realAlert = window.alertStyled;
      window.confirmStyled = async () => true; window.alertStyled = async () => true;
      const out = {};
      // 1. Protection is Weary when Endurance <= Load + Fatigue (not only with the toggle)
      char.weary = false; char.endCur = 2; char.load = 6; char.fatigue = 0; char.armourProt = 6;
      const realRandom = Math.random; Math.random = () => 0.1;     // every Success die a 1
      const P = _protectionRoll(30, 6); Math.random = realRandom;
      const rec = JSON.parse(document.body.dataset.botRolls || '[]').pop() || {};
      out.protWeary = rec.kind === 'protection' && rec.weary === true && P.total === 2;   // Feat 2 + six wearied 1s
      out.ledger = document.body.dataset.bot === 'app' && Number(document.body.dataset.botRollSeq) > 0;
      // 2. a hero with no weapon strikes bare-handed on the battle board (it says so)
      char.endCur = char.endMax = 20; char.load = 0; char.weapons = []; char.stance = 'open';
      if (!char.saga.started) { char.saga.started = true; char.saga.premise = 'x'; }
      char.encounter = { active: true, round: 1, turn: 'hero', foes: [], weaponIdx: 0, adv: { open: false, hope: false, fav: 'normal', extra: 0, keen: false } };
      addFoeFromBestiary(allBestiary().findIndex(x => x.name === 'Orc Guard'));
      openNavGroup('play'); renderPlay(); if (typeof _placeFight === 'function') _placeFight(); renderBattleBoard();
      const f = enc().foes[0]; f.parry = 0; f.attacks[0].dice = 0; f.attacks[0].dmg = 1;
      out.saysBare = /bare hands/.test((document.getElementById('battle-board') || {}).textContent || '');
      const hist = history.length;
      boardAttack(f.id);                                   // not awaited: a refusal would wait for a tap (GOTCHA 47)
      await new Promise(r => setTimeout(r, 2600));
      out.bareStruck = history.length > hist && JSON.parse(document.body.dataset.botRolls).some(r => r.ctx === 'attack' && r.dmg === 1);
      // 3. the foes' turn has a control that moves it on; a lone hero struck down ends the fight
      //    (owner's ruling 2026-11-29, after Moria's Battle rule p.212) and Play offers the way back
      // the foes' turn after the bare strike can still be playing out its blows: wait for the board to go idle
      for (let k = 0; k < 40 && document.querySelector('[data-bot="board-round"][data-bot-busy="true"]'); k++) await new Promise(r => setTimeout(r, 200));
      char.endCur = 1; char.parry = 0; char.shieldTotal = 0; char.wounded = false; char.dying = false;
      f.attacks[0].dice = 2; f.attacks[0].dmg = 5; f.attacks[0].inj = 0;          // TN 0: it cannot miss
      enc().turn = 'foes'; enc().foes.forEach(x => { x.acted = false; }); saveCharacter(); renderBattleBoard();
      const go = document.querySelector('[data-bot="board-go-on"]');
      out.goOn = !!go;
      const tl = (char.timeline || []).length;
      if (go) { go.click(); await new Promise(r => setTimeout(r, 2500)); }
      out.down = heroDown();
      out.ended = !(enc().foes || []).some(x => !x.slain);
      out.comeRound = _playChoices().some(c => c.fn === 'heroComeRound()');
      out.told = /fight ends with you/.test(document.getElementById('panel-play').textContent);
      out.logged = /Fell in the fight/.test(JSON.stringify((char.timeline || []).slice(0, 5)));
      window.confirmStyled = realConfirm; window.alertStyled = realAlert;
      Object.assign(char, JSON.parse(save)); char.encounter = JSON.parse(save).encounter; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !pb.err && pb.protWeary && pb.ledger && pb.saysBare && pb.bareStruck && pb.goOn && pb.down && pb.ended && pb.comeRound && pb.told && pb.logged,
      msg: `play-bots findings stay fixed: Protection is Weary at Endurance <= Load + Fatigue; a weaponless hero strikes bare-handed on the board; a lone hero struck down ends the fight, and Play offers Come round (${JSON.stringify(pb)})` });

    // A Starter Set hero's TNs come from the one derivation, not the sheet's printed 18 − Rating.
    const ss = await safe(`
      const prevId = activeCharId;
      const i = PREGENS.findIndex(p => p.name === 'Esmeralda Took');
      loadPregen(i);
      const out = { table: [char.strTN, char.hrtTN, char.witTN] };
      setStriderMode(true); out.solo = [char.strTN, char.hrtTN, char.witTN];
      switchCharacter(prevId);
      return out;`);
    checks.push({ ok: !ss.err && JSON.stringify(ss.table) === '[17,13,15]' && JSON.stringify(ss.solo) === '[15,11,13]',
      msg: `a Starter Set hero (Esmeralda: Str 2 with Prowess, Heart 7, Wits 5) plays at 20 − Rating at a table and at her printed 18 − Rating in Strider Mode (${JSON.stringify(ss)})` });

    // Rulebook answers (2026-11-29): journey days, Moria's Hunt base, Eyes in the Dark, the quiet road home.
    const rb = await safe(`
      const save = JSON.stringify(char);
      const om = window.showModal, oa = window.alert, oas = window.alertStyled;
      window.alert = () => {}; window.alertStyled = async () => {};
      const out = {};
      // Days: hexes + hard terrain; all mounted = half, rounded up; forced march = a day per two hexes.
      out.days = [journeyDaysFor(9, { totalHexes: 9, hardTerrainHexes: 3 }),
                  journeyDaysFor(9, { totalHexes: 9, hardTerrainHexes: 3, mounted: true }),
                  journeyDaysFor(9, { totalHexes: 9, hardTerrainHexes: 0, forcedMarch: true })];
      // Marching leg by leg adds up to the same total.
      const j = { totalHexes: 9, hardTerrainHexes: 3, mounted: true, currentHex: 0, daysElapsed: 0, season: 'Spring' };
      while (j.currentHex < j.totalHexes) marchAdvance(j, true, 0);
      out.legsSum = j.daysElapsed;
      // Moria: a failed Marching Test advances 2 miles = 1 hex, whatever the season.
      char.moriaMode = true; char.journey = { active: true, totalHexes: 10, currentHex: 0, daysElapsed: 0, season: 'Summer', hardTerrainHexes: 0, events: [] };
      out.moriaFail = marchAdvance(char.journey, false, 0).hexes;
      // Moria's own Hunt base: 14 (Dark Land), 16 for a reclaimed Wild Land; elsewhere Dark is 12.
      char.huntRegion = 'dark'; char.huntMod = 0;
      out.huntMoria = huntThreshold(char);
      out.huntMoriaWild = huntBase('wild', char);
      out.preview = _compPreview().hunt - _compPreview().huntMod;
      char.moriaMode = false; out.huntCore = huntThreshold(char); char.moriaMode = true;
      // Eyes in the Dark: the Revelation sets it; every gain doubles; ending the mission clears it.
      const rf = window.rollFeatOnce;
      window.rollFeatOnce = () => ({ value: 9, special: null, label: '9' });
      window.showModal = async () => null;
      char.eyeAwareness = 0; char.eyesInDark = false;
      await rollMoriaRevelation('dire');
      window.rollFeatOnce = rf;
      out.flagged = !!char.eyesInDark;
      raiseEye(1); out.doubled = char.eyeAwareness === 2;
      char.mission = Object.assign(char.mission || {}, { active: true, objective: 'x' });
      window.showModal = async (o) => ((o.buttons || []).find(b => b.value === 'qualified') || {}).value || 'qualified';
      await endMission();
      out.cleared = !char.eyesInDark;
      // The quiet road home: any hero (Core Rules p.109), not in Moria; it passes the days and brings you home.
      char.moriaMode = false; char.striderMode = true;
      char.saga = Object.assign(sagaState(), { started: true, premise: 'p', step: 'home' });
      char.safeHaven = 'Bree';   // the way you came is the road from home (panel 2026-12-26)
      char.journey = { active: false, origin: 'Bree', destination: 'Weathertop', totalHexes: 6, hardTerrainHexes: 0, currentHex: 6, events: [] };
      let offered = null;
      window.showModal = async (o) => { offered = (o.buttons || []).map(b => b.value); return 'quiet'; };
      const d0 = parseInt(char.dayCount) || 0;
      await playSetOutHome();
      out.quietOffered = (offered || []).includes('quiet');
      out.quietDays = (parseInt(char.dayCount) || 0) - d0;
      out.quietHome = sagaState().step === 'fellowship' && !(char.journey || {}).active;
      char.moriaMode = true; char.saga.step = 'home'; char.journey = { active: false, totalHexes: 6, events: [] };
      offered = null; window.showModal = async (o) => { offered = (o.buttons || []).map(b => b.value); return null; };
      await playSetOutHome();
      out.notInMoria = !(offered || []).includes('quiet');
      window.showModal = om; window.alert = oa; window.alertStyled = oas;
      char = JSON.parse(save); saveCharacter(); render();
      return out;`);
    checks.push({ ok: !rb.err && JSON.stringify(rb.days) === '[12,6,5]' && rb.legsSum === 6 && rb.moriaFail === 1
        && rb.huntMoria === 14 && rb.huntMoriaWild === 16 && rb.preview === 14 && rb.huntCore === 12
        && rb.flagged && rb.doubled && rb.cleared && rb.quietOffered && rb.quietDays === 6 && rb.quietHome && rb.notInMoria,
      msg: `rulebook answers: journey days (hexes + hard terrain, mounted halves rounding up, forced march a day per two hexes), a Moria failed march is 1 hex, Moria's Hunt base is 14 (Wild 16), Eyes in the Dark doubles Eye gains until the mission ends, and Strider Mode goes home along the same road without rolls (${JSON.stringify(rb)})` });

    // ---- Playtest 4 (2026-11-29): each check is the outcome a player sees, revert-probed red ----
    const p4 = await safe(reset + `
      const out = {};
      const om = window.showModal, oa = window.alert, oas = window.alertStyled, ocs = window.confirmStyled;
      window.alert = () => {}; window.alertStyled = async () => {};
      const realSev = rollWoundSeverity; rollWoundSeverity = () => ({ label: 'Severe Injury (3)', detail: '3 days to mend', days: 3, kind: 'severe' });
      // H1 — a journey's first Wound is a Wound, not Dying.
      char.wounded = false; char.dying = false; char.endCur = 10; saveCharacter();
      _jWound();
      out.h1 = char.wounded === true && !char.dying && char.endCur === 10;
      rollWoundSeverity = realSev;
      // M3 — at 0 Endurance the story waits: no Try something / Travel, and the actions refuse.
      char.wounded = false; char.dying = false; char.endCur = 0; char.saga.step = 'haven'; saveCharacter();
      openNavGroup('play'); renderPlay();
      const fns = [...document.querySelectorAll('#play-body [onclick]')].map(b => b.getAttribute('onclick'));
      out.m3Choices = !fns.some(f => /playAttempt|playTravel|playSetOut\\(|playLookAround/.test(f)) && fns.some(f => /heroComeRound/.test(f));
      let asked = false; window.showModal = async () => { asked = true; return null; };
      await playAttempt(); out.m3Refuses = !asked;
      // M5 — a life saved is shown at once: the portrait leaves "Dying".
      char.endCur = 0; char.wounded = true; char.dying = true; char.injuryDays = 3; char.injuryKind = 'severe'; saveCharacter(); render();
      ${stubFeat({ label: 'ᚱ', value: 10, special: 'rune' })}
      await playFirstAid();
      ${unstub}
      const pt = document.getElementById('hero-portrait');
      out.m5 = char.endCur === 1 && !char.dying && pt && !pt.classList.contains('dying') && /Endurance 1 of/.test(pt.getAttribute('aria-label') || '');
      // M6 — "Let it happen" takes the cost a failed roll would have.
      char.endCur = char.endMax; char.wounded = false; char.dying = false; char.shadow = 0; char.saga.step = 'journey';
      char.journey = { active: true, origin: 'Bree', destination: 'Rivendell', totalHexes: 9, currentHex: 3, daysElapsed: 3, events: [], travelFatigue: 0,
        pendingEventRoll: { skill: 'Awareness', eventName: 'Ill Choices', eventKey: 'ill' } };
      saveCharacter();
      playEventSkip();
      out.m6 = (parseInt(char.shadow) || 0) === 1 && !char.journey.pendingEventRoll;
      // M7 — "Take the blow" on a Piercing Blow wounds you.
      char.journey = { active: false }; char.shadow = 0; char.wounded = false; char.endCur = char.endMax; char.saga.step = 'haven';
      char.encounter = { active: true, round: 1, turn: 'foes', weaponIdx: 0, adv: {}, foes: [{ id: 'fz', name: 'Orc Soldier', endMax: 20, endCur: 20, parry: 1, armour: 1, might: 1,
        hateMax: 2, hateCur: 2, atkTN: 14, attacks: [{ name: 'Scimitar', dice: 2, dmg: 1, inj: 16 }], fell: '', engaged: true, wounded: false, slain: false, acted: false }] };
      saveCharacter();
      window.confirmStyled = async (m, t, o) => (/Piercing/.test(t || '') ? false : true);
      const realIR = _doInlineRoll;
      _doInlineRoll = (d, f, tn, l, o) => (o && o.foe) ? { featValue: 10, featSpecial: null, featLabel: '10', total: 30, icons: 0, outcome: 'SUCCESS' } : realIR(d, f, tn, l, o);
      rollWoundSeverity = () => ({ label: 'Severe Injury (3)', detail: '3 days to mend', days: 3, kind: 'severe' });
      try { await foeAttackHero('fz', 0); } catch (e) { out.m7err = String(e); }
      _doInlineRoll = realIR; rollWoundSeverity = realSev;
      out.m7 = char.wounded === true;
      // M2 — the last foe slain ends the fight: nothing left on the board, the next foe starts fresh.
      char.wounded = false; char.endCur = char.endMax; char.injury = '';
      char.encounter = { active: true, round: 4, turn: 'hero', weaponIdx: 0, adv: {}, foes: [{ id: 'fy', name: 'Orc Soldier', endMax: 1, endCur: 1, parry: 0, armour: 0, might: 1,
        hateMax: 1, hateCur: 1, atkTN: 14, attacks: [{ name: 'Scimitar', dice: 2, dmg: 1, inj: 16 }], fell: '', engaged: true, wounded: false, slain: false, acted: false }] };
      saveCharacter();
      _doInlineRoll = (d, f, tn, l, o) => ({ featValue: 8, featSpecial: null, featLabel: '8', total: 25, icons: 0, outcome: 'SUCCESS' });
      try { await heroAttackFoe('fy'); } catch (e) { out.m2err = String(e); }
      _doInlineRoll = realIR;
      await new Promise(r => setTimeout(r, 120));
      const e2 = enc();
      out.m2 = !(e2.foes || []).length && !e2.active && (char.timeline || []).some(t => /Won the fight/.test(t.text));
      // M11 — falling back is the round's action; Slip away waits for the next round.
      char.encounter = { active: true, round: 2, turn: 'hero', weaponIdx: 0, adv: {}, foes: [{ id: 'fx', name: 'Orc Soldier', endMax: 10, endCur: 10, parry: 0, armour: 0, might: 1,
        hateMax: 1, hateCur: 1, atkTN: 14, attacks: [{ name: 'Scimitar', dice: 2, dmg: 1, inj: 16 }], fell: '', engaged: true, wounded: false, slain: false, acted: false }] };
      char.stance = 'open'; char.flyPending = false; saveCharacter();
      window.showModal = async () => 'rearward'; await flyYouFools();
      let slip = null; window.showModal = async (o) => { slip = (o.buttons || []).some(b => /Slip away/.test(b.label)); return null; };
      await flyYouFools();
      out.m11 = slip !== true && enc().turn !== 'hero';
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.flyPending = false; char.stance = 'open';
      window.showModal = om; window.alert = oa; window.alertStyled = oas; window.confirmStyled = ocs;
      saveCharacter(); render();
      return out;`);
    checks.push({ ok: !p4.err && p4.h1, msg: `playtest 4 H1: a journey's first Wound leaves you Wounded, not Dying (${JSON.stringify(p4)})` });
    checks.push({ ok: !p4.err && p4.m3Choices && p4.m3Refuses, msg: `playtest 4 M3: at 0 Endurance ▶ Play offers only coming round, and story actions refuse (${JSON.stringify(p4)})` });
    checks.push({ ok: !p4.err && p4.m5, msg: `playtest 4 M5: a saved life shows on the portrait at once — 1 Endurance, no longer Dying (${JSON.stringify(p4)})` });
    checks.push({ ok: !p4.err && p4.m6, msg: `playtest 4 M6: "Let it happen" takes the failure's cost (Ill Choices: +1 Shadow) (${JSON.stringify(p4)})` });
    checks.push({ ok: !p4.err && p4.m7, msg: `playtest 4 M7: "Take the blow" on a Piercing Blow wounds you (${JSON.stringify(p4)})` });
    checks.push({ ok: !p4.err && p4.m2, msg: `playtest 4 M2: slaying the last foe ends the fight and records it as won (${JSON.stringify(p4)})` });
    checks.push({ ok: !p4.err && p4.m11, msg: `playtest 4 M11: Fall back ends your turn; Slip away is not offered in the same round (${JSON.stringify(p4)})` });

    const p4b = await safe(reset + `
      const out = {};
      const om = window.showModal, oa = window.alert, oas = window.alertStyled, ocs = window.confirmStyled;
      window.alert = () => {}; window.alertStyled = async () => {};
      // M14 — a note (the fight's or council's last word) is the latest beat, not hidden under one.
      openNavGroup('play'); playClearFeed(); renderPlay();
      playSay('First line.');            // not yet read, as a fight's last blow often is
      playNote('The fight is won.'); renderPlay();
      for (let k = 0; k < 6 && document.querySelector('#play-body .story-beat.waiting'); k++) playNextBeat();   // read on, as a player does
      const cur = document.querySelector('#play-body .story-beat .beat-cur');   // the beat on screen, not the hidden read ones
      out.m14 = !!cur && /The fight is won/.test(cur.textContent);
      // M15 — a place with an apostrophe reads as written.
      char.saga.step = 'journey'; char.journey = { active: true, origin: 'Bree', destination: "Wolf's Tower", totalHexes: 4, currentHex: 1, daysElapsed: 1, events: [] };
      saveCharacter(); renderPlay();
      const head = (document.querySelector('#play-body .card-title') || {}).textContent || '';
      out.m15 = /Wolf's Tower/.test(head) && !/&#39;|&amp;/.test(head);
      char.journey = { active: false }; char.saga.step = 'haven';
      // H5 — before a story roll, Play asks whether to spend Hope; spending adds a die and costs 1.
      window._storyHopeOff = false;
      char.hopeCur = 3; saveCharacter();
      let q = '';
      window.showModal = async (o) => { if (/^Spend Hope on this .+ roll[?]$/.test(o.title || '')) { q = o.title; return 'hope'; } return PLAY_ATTEMPTS[0].skill; };
      const before = (char.hopeCur | 0), dice0 = _heroSkill(PLAY_ATTEMPTS[0].skill).rating;
      ${stubFeat({ label: '5', value: 5 })}
      await playAttempt();
      ${unstub}
      const last = (window._botLedger || []).slice(-1)[0] || {};
      out.h5Asked = /^Spend Hope on this .+ roll[?]$/.test(q);
      out.h5Spent = (char.hopeCur | 0) === before - 1 && /Hope/.test(history[0].label || '') && (history[0].dice || []).length === dice0 + 1;
      char.hopeCur = 0; saveCharacter(); q = '';
      ${stubFeat({ label: '5', value: 5 })}
      await playAttempt();
      ${unstub}
      out.h5NoHopeNoAsk = q === '';
      window._storyHopeOff = true;
      // M10 — a won fight puts a milestone on ▶ Play; claiming it banks the points.
      char.experienceMode = 'milestone'; char.milestonesDue = []; char.skillPts = 0; char.advPts = 0; saveCharacter();
      // A plain milestone claims itself (owner's choice 2026-12-26); the patron's mission is offered to claim.
      offerMilestone('Survive a dangerous combat', 'Defeat a notable foe');
      out.m10Claimed = (char.advPts | 0) === 1 && !(char.milestonesDue || []).length;
      sagaState().errandDone = null; offerMilestone("Complete a patron's mission", null); renderPlay();
      const claim = [...document.querySelectorAll('#play-body [onclick]')].find(b => /claimMilestone\\(/.test(b.getAttribute('onclick')));
      out.m10Offered = !!claim;
      if (claim) claim.click();
      char.milestonesDue = [];
      // M10 — a council that ends gives its milestone.
      const sp0 = char.skillPts | 0, ap0 = char.advPts | 0;
      char.council = { active: true, topic: 'x', rolls: [] }; finalizeCouncil('success');
      out.m10Council = (char.skillPts | 0) + (char.advPts | 0) > sp0 + ap0;
      char.milestonesDue = []; char.council = { active: false };
      // M9 — a Moria rest is taken once per phase.
      const wasM = char.moriaMode; char.moriaMode = true; char.band = char.band || {}; char.band.allies = char.band.allies || [];
      char.moriaFpRest = ''; char.shadow = 2; saveCharacter();
      window.showModal = async () => 0;
      await moriaFP('hurried'); const first = char.moriaFpRest;
      char.endCur = 1; saveCharacter();
      await moriaFP('extended');
      out.m9 = first === 'hurried' && char.endCur === 1;
      moriaFPFinish();
      char.moriaMode = wasM; char.moriaFpRest = '';
      // M12 — a played, ready-made hero fits in a scannable share link, and comes back whole.
      loadPregen(0); document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      char.striderMode = true; saveCharacter();
      const d = characterDelta(char), z = await encodeShareZ(d), back = shareTextFromLists(migrateCharacter(await decodeShareAny(z)));
      out.m12Len = (shareBaseUrl() + '#import=' + z).length;
      out.m12 = out.m12Len < 1200 && back.name === char.name && back.rewards === char.rewards && (back.weapons || []).length === (char.weapons || []).length
        && Array.isArray(back.weapons[0].rewards);
      window.showModal = om; window.alert = oa; window.alertStyled = oas; window.confirmStyled = ocs;
      return out;`);
    checks.push({ ok: !p4b.err && p4b.m14, msg: `playtest 4 M14: the story's last word (a note) shows as the latest beat (${JSON.stringify(p4b)})` });
    checks.push({ ok: !p4b.err && p4b.m15, msg: `playtest 4 M15: a place with an apostrophe reads as written in the Play heading (${JSON.stringify(p4b)})` });
    checks.push({ ok: !p4b.err && p4b.h5Asked && p4b.h5Spent && p4b.h5NoHopeNoAsk, msg: `playtest 4 H5: Play asks to spend Hope before a story roll — +1 die for 1 Hope — and asks nothing at 0 Hope (${JSON.stringify(p4b)})` });
    checks.push({ ok: !p4b.err && p4b.m10Offered && p4b.m10Claimed && p4b.m10Council, msg: `playtest 4 M10: milestones are offered on ▶ Play when they happen and claimed in one tap (${JSON.stringify(p4b)})` });
    checks.push({ ok: !p4b.err && p4b.m9, msg: `playtest 4 M9: a Moria Fellowship Phase rests once (${JSON.stringify(p4b)})` });
    checks.push({ ok: !p4b.err && p4b.m12, msg: `playtest 4 M12: a played ready-made hero's share link is under the 1,200-character QR gate and round-trips (${JSON.stringify(p4b)})` });

    const p4c = await safe(reset + `
      const out = {};
      const om = window.showModal, oas = window.alertStyled, ops = window.promptStyled, ocs = window.confirmStyled;
      // M16 — a mission sized for fewer than go says so.
      out.m16 = /6 dwarves go — that is a medium Band/.test(_missionSizeNote('small', 6)) && _missionSizeNote('medium', 6) === '';
      // M17 — a hurt hero offered a still-deadly fight is told so, not "something you can survive".
      const realCtx = foeContext; foeContext = () => ({ story: 'dire confrontation', land: 'dark', terrain: '', eyeNear: true, hurt: true });
      const sg = suggestFoes({ pool: 'orcs' });   // a pool with deadly foes, so the dice cannot pick the case
      foeContext = realCtx;
      out.m17 = sg.tier === 2 ? (!sg.why.some(w => /something you can survive/.test(w)) && sg.why.some(w => /still deadly/.test(w))) : true;
      out.m17tier = sg.tier;
      // L4 — ending a session you never started still counts it.
      const s = sagaState(); s.sessions = 0; s.inSession = false;
      window.confirmStyled = async () => true; window.promptStyled = async () => ''; window.alertStyled = async () => {};
      await sagaEndSession();
      const afterEnd = s.sessions;
      await sagaStartSession();
      out.l4 = afterEnd === 1 && s.sessions === 2;
      window.showModal = om; window.alertStyled = oas; window.promptStyled = ops; window.confirmStyled = ocs;
      return out;`);
    checks.push({ ok: !p4c.err && p4c.m16, msg: `playtest 4 M16: a mission planned too small for the dwarves who go says so (${JSON.stringify(p4c)})` });
    checks.push({ ok: !p4c.err && p4c.m17 && p4c.m17tier === 2, msg: `playtest 4 M17: a hurt hero offered a deadly fight is told it is still deadly (${JSON.stringify(p4c)})` });
    checks.push({ ok: !p4c.err && p4c.l4, msg: `playtest 4 L4: ending an unstarted session counts it, so the next session has the next number (${JSON.stringify(p4c)})` });

    const p4d = await safe(reset + `
      const out = {};
      const oa = window.alert, oas = window.alertStyled, om = window.showModal; window.alert = () => {}; window.alertStyled = async () => {};
      // H3 — a temporary Advantage or Complication lasts one Clash; a persistent one stays.
      char.band = char.band || {}; char.band.dispositions = { expertise: 2, manoeuvre: 2, rally: 2, vigilance: 2, war: 3 }; char.band.readiness = 4; char.band.allies = char.band.allies || [];
      char.battle = Object.assign({}, char.battle || {}, { active: true, foeMight: 1, foeResistance: 9, foeResMax: 9, archfoe: 'none', bandStance: 'balanced', leaderFocus: 'command',
        advantages: [{ name: 'High ground' }, { name: 'Banner raised', persistent: true }], complications: [{ name: 'Mud' }], log: [] });
      saveCharacter();
      ${stubFeat({ label: 'ᚱ', value: 10, special: 'rune' })}
      try { clashRoll(); } catch (e) { out.h3err = String(e); }
      ${unstub}
      out.h3 = char.battle.advantages.length === 1 && char.battle.advantages[0].name === 'Banner raised' && !char.battle.complications.length;
      char.battle.active = false;
      // H2 — reloading in the middle of a Fellowship Phase on ▶ Play resumes it; the buttons work.
      char.fpWizardState = Object.assign(_freshFPState(), { inProgress: true, step: 2, phaseType: 'ordinary' });
      char.saga.scene = 'fp'; saveCharacter();
      fpState = null;                           // what a reload leaves in memory
      openNavGroup('play'); renderPlay();
      out.h2Resumed = !!fpState && fpState.step === 2 && fpState.phaseType === 'ordinary';
      let threw = '';
      try { fpSetPhaseType('yule'); fpPrevStep(); } catch (e) { threw = String(e); }
      out.h2Works = !threw && !!fpState;
      out.h2err = threw;
      try { fpClose(); } catch (e) {}
      char.saga.scene = null; char.fpWizardState = null; saveCharacter();
      window.alert = oa; window.alertStyled = oas; window.showModal = om;
      return out;`);
    checks.push({ ok: !p4d.err && p4d.h3, msg: `playtest 4 H3: a temporary Battle Advantage/Complication passes after one Clash; a persistent one stays (${JSON.stringify(p4d)})` });
    checks.push({ ok: !p4d.err && p4d.h2Resumed && p4d.h2Works, msg: `playtest 4 H2: a Fellowship Phase interrupted by a reload resumes on ▶ Play and its buttons work (${JSON.stringify(p4d)})` });

    const p4e = await safe(reset + `
      const out = {};
      const om = window.showModal, oa = window.alert, oas = window.alertStyled, ocs = window.confirmStyled, ops = window.promptStyled;
      window.alert = () => {}; window.alertStyled = async () => {}; window.confirmStyled = async () => true; window.promptStyled = async () => '';
      // M4 — Core Rules p.101: one Healing roll to save a Dying hero; a failure cannot be repeated in time.
      char.endCur = 0; char.wounded = true; char.dying = true; char.injuryDays = 4; char.injuryKind = 'severe';
      char.dyingSaveFailed = false; char.firstAidDone = false; char.firstAidUsed = false; saveCharacter();
      openNavGroup('play');
      ${stubFeat({ label: '👁', value: 0, special: 'eye' })}
      const realRand = Math.random; Math.random = () => 0;          // every Success die a 1: the save fails
      await playFirstAid();
      const h1 = history.length;
      await playFirstAid();                                         // a second try: refused, no roll
      Math.random = realRand;
      ${unstub}
      renderPlay();
      const fns = [...document.querySelectorAll('#play-body [onclick]')].map(b => b.getAttribute('onclick'));
      out.m4NoRetry = char.dying && history.length === h1 && !fns.includes('playFirstAid()') && fns.includes('sagaEnd()');
      // …and a successful First Aid is given once per wound; a failed one may be tried the next day.
      char.endCur = 10; char.dying = false; char.dyingSaveFailed = false; char.wounded = true; char.injuryDays = 6; char.firstAidUsed = false; char.firstAidDone = false; saveCharacter();
      ${stubFeat({ label: 'ᚱ', value: 10, special: 'rune' })}
      await playFirstAid();
      const d1 = char.injuryDays;
      char.firstAidUsed = false;                                    // a day has passed
      await playFirstAid();
      ${unstub}
      out.m4Once = d1 < 6 && char.injuryDays === d1;
      // M8 — the owner's ruling: a core Fellowship Phase is a week of rest (Endurance back, the calendar moves on).
      char.wounded = false; char.injuryDays = 0; char.injury = ''; char.endCur = 3; char.strRating = 5; saveCharacter();
      journal.clock = { year: 2965, month: SHIRE_MONTHS[3], day: 10, phase: 'Adventuring' };
      _fpLoad(true); fpState.phaseType = 'ordinary'; fpState.recoveryApplied = true; fpState.selectedUndertakings = [];
      window.showModal = async () => null;
      try { await fpComplete(); } catch (e) { out.m8err = String(e); }
      out.m8End = char.endCur === (parseInt(char.endMax) || 0);
      out.m8Cal = journal.clock.day === 17;
      // Wounded: STRENGTH only.
      char.wounded = true; char.injuryDays = 20; char.injuryKind = 'severe'; char.endCur = 3; saveCharacter();
      _fpLoad(true); fpState.phaseType = 'ordinary'; fpState.recoveryApplied = true; fpState.selectedUndertakings = [];
      try { await fpComplete(); } catch (e) { out.m8err2 = String(e); }
      out.m8Wounded = char.endCur === Math.min(parseInt(char.endMax) || 0, 3 + 5) && char.injuryDays === 13;
      char.wounded = false; char.injuryDays = 0; char.injury = ''; char.fpWizardState = null;
      window.showModal = om; window.alert = oa; window.alertStyled = oas; window.confirmStyled = ocs; window.promptStyled = ops;
      saveCharacter(); render();
      return out;`);
    checks.push({ ok: !p4e.err && p4e.m4NoRetry, msg: `playtest 4 M4: a failed Healing roll to save a Dying hero cannot be retried (Core Rules p.101) (${JSON.stringify(p4e)})` });
    checks.push({ ok: !p4e.err && p4e.m4Once, msg: `playtest 4 M4: a successful First Aid is given once per wound (${JSON.stringify(p4e)})` });
    checks.push({ ok: !p4e.err && p4e.m8End && p4e.m8Cal && p4e.m8Wounded, msg: `playtest 4 M8: a Fellowship Phase is a week of rest — Endurance restored (STRENGTH only if Wounded), the calendar and wound days move on (${JSON.stringify(p4e)})` });

    // ---- Playtest 5 — High findings ----
    const p5h = await safe(`
      ${reset}
      const out = {};
      // H1: Escape on the open Menu closes it and makes no new hero.
      const n0 = loadRoster().list.length; toggleMenu();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      out.h1Menu = !document.getElementById('menu-overlay').classList.contains('show') && loadRoster().list.length === n0;
      // The Fellowship wizard on step 2 closes on Escape rather than stepping back.
      openFPWizard(); fpState.step = 2; try { fpRenderStep(); } catch (e) {}
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      out.h1Fp = !document.getElementById('fp-wizard-overlay').classList.contains('show');
      // The foe list closes on Escape.
      openBestiary();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      out.h1Best = !document.getElementById('bestiary-overlay').classList.contains('show');
      // H2: Shadow at or above Hope makes every roll Miserable — an Eye fails.
      char.miserable = false; char.hopeCur = 2; char.shadow = 3; saveCharacter();
      ${stubFeat({ value: 0, label: '👁', special: 'eye' })}
      const r = _doInlineRoll(6, 'normal', 1, 'Awareness');
      out.h2Inline = r.outcome !== undefined && !String(r.outcome).startsWith('SUCCESS');
      out.h2Prot = !!_protectionRoll(1, 6).isAutoFail;
      ${unstub}
      out.h2Bot = typeof botVitals === 'function' ? botVitals().miserable : null;
      char.shadow = 0; char.hopeCur = char.hopeMax; saveCharacter();
      // H3: a Strider on the road is Inspired — a Hope spend is worth two dice.
      window._storyHopeOff = false; const om = window.showModal; let msg = '';
      window.showModal = async o => { msg = o.message; return 'hope'; };
      char.journey = { active: true, totalHexes: 9, currentHex: 2, events: [], roles: {} };
      const nRoad = await storyHope('Travel');
      char.journey = { active: false }; char.hopeCur = char.hopeMax;
      const nHome = await storyHope('Awareness');
      window.showModal = om; window._storyHopeOff = true; window._storyHopeDice = 0;
      out.h3 = nRoad === 2 && nHome === 1; out.h3msg = /Strider/.test(msg);
      saveCharacter(); render();
      return out;`);
    checks.push({ ok: !p5h.err && p5h.h1Menu, msg: `playtest 5 H1: Escape on the open menu closes it and makes no new hero (${JSON.stringify(p5h)})` });
    checks.push({ ok: !p5h.err && p5h.h1Fp && p5h.h1Best, msg: `playtest 5 H1: Escape closes the Fellowship wizard (not Back) and the foe list (${JSON.stringify(p5h)})` });
    checks.push({ ok: !p5h.err && p5h.h2Inline && p5h.h2Prot && p5h.h2Bot === true, msg: `playtest 5 H2: Shadow at or above Hope makes the hero Miserable on every roll — an Eye fails (${JSON.stringify(p5h)})` });
    checks.push({ ok: !p5h.err && p5h.h3, msg: `playtest 5 H3: a Strider on the road is Inspired, so a Hope spend gives +2d (${JSON.stringify(p5h)})` });

    // ---- Playtest 5 — Medium findings ----
    const p5m = await safe(`
      ${reset}
      const out = {};
      const oa = window.alert, oas = window.alertStyled, om = window.showModal, ocs = window.confirmStyled, ops = window.promptStyled, ost = window.showToast;
      window.alert = () => {}; window.alertStyled = async () => {}; window.showToast = () => {};
      try {
      // M1: an Elf of Lindon sheds at most 1 Shadow in a Fellowship Phase; a High Elf only at Yule.
      const cult = char.culture;
      char.culture = 'Elves of Lindon'; char.shadow = 5; char.hopeCur = 1; char.fpWizardState = null; saveCharacter();
      _fpLoad(true); fpState.phaseType = 'ordinary'; fpState.recoveryApplied = false; char.fpWizardState = null;
      document.querySelector('input[name="fp-shadow-rm"][value="3"]').checked = true;
      fpApplyRecovery(); out.m1Lindon = char.shadow === 4;
      char.culture = 'High Elves of Rivendell'; char.shadow = 5; char.fpWizardState = null;
      _fpLoad(true); fpState.phaseType = 'ordinary'; fpState.recoveryApplied = false; char.fpWizardState = null;
      document.querySelector('input[name="fp-shadow-rm"][value="2"]').checked = true;
      fpApplyRecovery(); out.m1High = char.shadow === 5;
      char.shadow = 5; char.fpWizardState = null; _fpLoad(true); fpState.phaseType = 'yule'; fpState.recoveryApplied = false; char.fpWizardState = null;
      document.querySelector('input[name="fp-shadow-rm"][value="2"]').checked = true;
      fpApplyRecovery(); out.m1Yule = char.shadow === 3;
      char.fpWizardState = null; char.shadow = 0;
      // M2: going solo starts the Eye where the hero's nature puts it (an Elf: 2).
      char.culture = 'Elves of Lindon'; char.striderMode = false; char.eyeAwareness = 0; delete char._striderPrev;
      setStriderMode(true); out.m2 = char.eyeAwareness === calcStartingEyeAwareness() && char.eyeAwareness >= 2;
      char.culture = cult; char.eyeAwareness = 0;
      // M3: a Brief Moria phase allows one undertaking; Reclaim needs an Extended phase.
      char.moriaMode = true; char.band = char.band || {}; char.band.allies = [];
      window.confirmStyled = async () => true;
      char.moriaFpRest = 'brief'; char.moriaFpUndertakings = 0;
      await recruitAllies(); const a1 = char.band.allies.length; await recruitAllies();
      const sp0 = parseInt(char.skillPts) || 0; await reclaimSafeHavenUndertaking();
      out.m3 = a1 > 0 && char.band.allies.length === a1 && (parseInt(char.skillPts) || 0) === sp0;
      char.moriaFpRest = 'extended'; char.moriaFpUndertakings = 0; await reclaimSafeHavenUndertaking();
      out.m3ext = (parseInt(char.skillPts) || 0) === sp0 + 3;
      // M4: the next adventure ends the open mission first; errand and mission stay one.
      char.mission = { active: true, objective: 'Secure a cache of tools' }; char.saga.premise = 'Secure a cache of tools';
      window.showModal = async o => /End the mission/.test(o.title || '') ? 'qualified' : null;
      window.promptStyled = async (msg, def) => def;
      await playNextAdventure();
      out.m4 = !char.mission.active && char.mission.objective === char.saga.premise && char.saga.premise !== 'Secure a cache of tools';
      char.mission.active = true; sagaState().step = 'fellowship';
      out.m4Choice = _playStepChoices().some(c => /End the mission/.test(c.label));
      char.mission = { active: false };
      // M5: a big orc-band chamber offers a Battle; winning it settles the chamber.
      char.band.allies = [{ name: 'Dwalin' }, { name: 'Oin' }];
      const band = { leader: 'Orc Chieftain', members: [], n: 6 };
      const names = orcBandNames; orcBandNames = () => ['Orc Soldier','Orc Soldier','Orc Soldier','Orc Soldier','Orc Soldier','Orc Archer'];
      char.journey = { active: false, destination: 'Dwarrowdelf' };
      sagaState().chamber = { appr: 'A', type: 'Hall', at: 'Dwarrowdelf', band, met: false };
      out.m5Choice = _playMoriaChamberChoices((l, f, h) => ({ label: l, fn: f })).some(c => /Battle/.test(c.label));
      char.battle = { active: false, log: [{ round: 3, html: 'old' }], scale: 'Pack' };
      playChamberBattle();
      out.m5Clean = !char.battle.log.length && !!char.battle.fromBand;
      Object.assign(char.battle, { active: true, foeResistance: 0, advantages: [], complications: [] });
      checkBattleEnd();
      out.m5Met = !!sagaState().chamber.met;
      orcBandNames = names; char.battle = { active: false, log: [] }; sagaState().chamber = null; char.moriaMode = false;
      document.querySelector('.bn-item[data-group="play"]')?.click();
      // M6: Try something offers no second, inert "Tend a wound".
      out.m6 = !PLAY_ATTEMPTS.some(a => /^\\S+ Tend a wound/.test(a.label)) && PLAY_ATTEMPTS.some(a => /someone else/.test(a.label));
      // M7 + M9: mid-road there is no "We have arrived"; at the end a perilous area comes first.
      const C = (label, fn) => ({ label, fn });
      char.journey = { active: true, totalHexes: 9, currentHex: 3, events: [], roles: {}, perilEventsRemaining: 0 };
      out.m9Out = !_playRoadChoices(C, false).some(c => /We have arrived/.test(c.label)) && !_playRoadChoices(C, true).some(c => /safe again/.test(c.label));
      char.journey.currentHex = 9; char.journey.perilEventsRemaining = 2;
      const atEnd = _playRoadChoices(C, false);
      out.m7 = /perilous/.test(atEnd[0].label) && !atEnd.some(c => /We have arrived/.test(c.label));
      char.journey = { active: false, totalHexes: 9 }; sagaState().step = 'home';
      out.m9Home = !_playStepChoices().some(c => /safe again/.test(c.label));
      // M10 + M11: the quiet road home offers the patron's milestone and says the wound mended.
      char.experienceMode = 'milestone'; char.milestonesDue = []; char.patron = char.patron || 'Bilbo Baggins';
      char.wounded = true; char.injuryKind = 'severe'; char.injuryDays = 3; char.injury = 'Severe';
      playClearFeed(); playQuietHome('Bree', 'Tharbad');
      out.m10 = (char.milestonesDue || []).some(m => /patron/.test(m.name));
      out.m11 = !char.wounded && _playFeed.some(f => /wound mended/i.test(f.text));
      char.milestonesDue = [];
      // M12: a Dying hero is not revived by the Endurance +, and the wound cannot "pass".
      char.endCur = 0; char.dying = true; char.wounded = true; char.injuryKind = 'grievous'; char.injuryDays = 0; char.dyingSaveFailed = true;
      adj('endCur', 3); out.m12End = char.endCur === 0;
      await clearWound(); out.m12Wound = char.wounded === true;
      out.m12Line = /failed/.test(dyingLine());
      char.dyingSaveFailed = false; let saveRolled = false; const oq = window.quickRoll; window.quickRoll = () => { saveRolled = true; };
      rollFirstAid(); window.quickRoll = oq; out.m12Save = saveRolled;
      char.dying = false; char.wounded = false; char.injuryKind = ''; char.endCur = char.endMax;
      // M13: a player's fight card offers no bestiary; a new fight id makes old turns not count.
      enc().foes = []; out.m13Add = !/openBestiary/.test(_tcFoesHtml());
      const ts = Table.state; Table.state = { combat: { fight: 'abc' } };
      out.m13Turn = _tcRoundOf(3) === 0 && _tcRoundOf('abc:2') === 2 && _tcRoundOf('old:3') === 0;
      // M15: the Loremaster's console can end the fight and remove a foe.
      enc().active = true; enc().foes = [{ id: 'f1', name: 'Orc Soldier', endCur: 5, endMax: 5, attacks: [] }];
      const gmh = _tblCombatGmHtml(); out.m15 = /tableEndFight\\(\\)/.test(gmh) && /tableRemoveFoe\\('f1'\\)/.test(gmh);
      Table.state = ts; char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} };
      // M14: a player at a table is asked about Hope before a roll from the sheet.
      const ota = window.tableActive, oil = Sync.isLoremaster; window.tableActive = () => true; Sync.isLoremaster = () => false;
      window._storyHopeOff = false; char.hopeCur = 3; let hopeOn = null; const oq2 = window.quickRoll; window.quickRoll = () => { hopeOn = diceState.hopeSpend; };
      window.showModal = async () => 'hope';
      await rollFromSheet('Awareness');
      window.quickRoll = oq2; window.tableActive = ota; Sync.isLoremaster = oil; window._storyHopeOff = true; diceState.hopeSpend = false;
      out.m14 = hopeOn === true;
      // M18: a night in camp counts as a day of the journey too.
      char.journey = { active: true, totalHexes: 9, currentHex: 3, daysElapsed: 2, events: [], roles: {} };
      await takeProlongedRest({ safeHaven: false, noConfirm: true });
      out.m18 = char.journey.daysElapsed === 3;
      char.journey = { active: false };
      } catch (e) { out.err2 = String(e && e.stack || e); }
      window.alert = oa; window.alertStyled = oas; window.showModal = om; window.confirmStyled = ocs; window.promptStyled = ops; window.showToast = ost;
      saveCharacter(); render();
      return out;`);
    const p5mOk = k => !p5m.err && !p5m.err2 && p5m[k];
    checks.push({ ok: p5mOk('m1Lindon') && p5mOk('m1High') && p5mOk('m1Yule'), msg: `playtest 5 M1: Elves of Lindon shed at most 1 Shadow a phase; High Elves only at Yule (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m2'), msg: `playtest 5 M2: going solo sets the starting Eye Awareness (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m3') && p5mOk('m3ext'), msg: `playtest 5 M3: a Moria phase's undertakings are limited by its length; Reclaim needs Extended (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m4') && p5mOk('m4Choice'), msg: `playtest 5 M4: the next adventure ends the open mission first, and errand and mission stay one (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m5Choice') && p5mOk('m5Clean') && p5mOk('m5Met'), msg: `playtest 5 M5: a big orc-band chamber offers a Battle that starts clean and settles the chamber (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m6'), msg: `playtest 5 M6: "Try something" no longer offers an inert Tend a wound (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m7') && p5mOk('m9Out') && p5mOk('m9Home'), msg: `playtest 5 M7/M9: no arriving mid-road, no skipping the road home; a perilous destination's events come first (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m10') && p5mOk('m11'), msg: `playtest 5 M10/M11: the quiet road home offers the patron's milestone and tells you the wound mended (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m12End') && p5mOk('m12Wound') && p5mOk('m12Line') && p5mOk('m12Save'), msg: `playtest 5 M12: a Dying hero has no back doors, and a Grievous wound's save is rolled (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m13Add') && p5mOk('m13Turn') && p5mOk('m15'), msg: `playtest 5 M13/M15: table fights — players add no foes, a new fight starts fresh, the Loremaster can end it (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m14'), msg: `playtest 5 M14: a player at a table may spend Hope before a roll (${JSON.stringify(p5m)})` });
    checks.push({ ok: p5mOk('m18'), msg: `playtest 5 M18: a night in camp is a day of the journey (${JSON.stringify(p5m)})` });

    const p5t = await safe(`
      const om = window.showModal, oc = window.openCampaign, os = window.sagaBegin; let opened = false, saga = false;
      window.showModal = async () => 'table'; window.openCampaign = () => { opened = true; }; window.sagaBegin = async () => { saga = true; };
      try { await playPickHero(0); } finally { window.showModal = om; window.openCampaign = oc; window.sagaBegin = os; }
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      return { opened, saga };`);
    checks.push({ ok: !p5t.err && p5t.opened && !p5t.saga, msg: `playtest 5 M16: choosing "At a table" at first run opens joining a table, not a solo saga prompt (${JSON.stringify(p5t)})` });

    const p5l = await safe(`
      ${reset}
      const out = {};
      const oc = window.confirmStyled, oas = window.alertStyled;
      try {
      out.stairs = !/\\ban austere stairs\\b|\\ba austere stairs/i.test(chamberLine({ appr: 'Austere', type: 'Stairs', cond: 'Blocked', chal: 'Lore' })) && /^You come to austere stairs/.test(chamberLine({ appr: 'Austere', type: 'Stairs', cond: 'Blocked', chal: 'Lore' }));
      const oil = Sync.isLoremaster, nm = char.name; Sync.isLoremaster = () => true; char.name = '';
      out.lmName = _tblMyName() === 'The Loremaster'; Sync.isLoremaster = oil; char.name = nm;
      char.songs = [{ type: 'Lay', title: 'The Lay of the Greyflood Ford', lyrics: 'long words', used: true }];
      const d = characterDelta(char); out.songs = Array.isArray(d.songs) && d.songs[0].title === 'The Lay of the Greyflood Ford' && !d.songs[0].lyrics;
      char.songs = [];
      encLogRoll('Balin&#39;s Axe at <strong>Orc</strong>'); out.ent = !/&#39;/.test(history[0].outcome) && /Balin's Axe/.test(history[0].outcome);
      const band0 = char.band; char.band = Object.assign({}, band0, { allies: [1,2,3,4,5,6].map(i => ({ id: 'a' + i, name: 'D' + i })) }); char.mission = { active: true, roster: ['a1', 'a2'] };
      out.orcDice = rollOrcBandData().n === 2;
      char.mission = { active: false }; char.band = band0;
      let asked = false; window.confirmStyled = async () => { asked = true; return false; };
      sagaState().step = 'location'; await vitalsFellowship(); out.fpAsk = asked;
      } catch (e) { out.err2 = String(e && e.stack || e); }
      window.confirmStyled = oc; window.alertStyled = oas;
      saveCharacter(); render();
      return out;`);
    checks.push({ ok: !p5l.err && !p5l.err2 && p5l.stairs && p5l.lmName && p5l.songs && p5l.ent, msg: `playtest 5 low: "austere stairs", the Loremaster's name, songs in the share link, no &#39; in the combat log (${JSON.stringify(p5l)})` });
    checks.push({ ok: !p5l.err && !p5l.err2 && p5l.orcDice && p5l.fpAsk, msg: `playtest 5 low: an orc-band is rolled for the dwarves on the mission; a Fellowship Phase mid-adventure asks first (${JSON.stringify(p5l)})` });

    // ---- Rulebook answers, round 3 (2026-11-30) ----
    const r3 = await safe(`
      ${reset}
      const out = {};
      const oa = window.alert, oas = window.alertStyled, om = window.showModal, ocs = window.confirmStyled, ost = window.showToast;
      window.alert = () => {}; window.alertStyled = async () => {}; window.showToast = () => {};
      try {
      // Core Rules p.113: −1d only when the event is IN a hard-terrain hex.
      const P = n => { const h = mapFindPlace(n)[0]; return [h[1], h[2]]; };
      const R = HexMap.route([P('Bree'), P('Rivendell')]);
      const soft = R.path.findIndex((rc, i) => i > 0 && !HexMap.terr(rc[0], rc[1]).hard);
      const hard = R.path.findIndex((rc, i) => i > 0 && HexMap.terr(rc[0], rc[1]).hard);
      const j0 = { totalHexes: R.hexes, hardTerrainHexes: R.hard, route: R.path };
      out.routeHard = R.hard > 0 && soft > 0 && hard > 0 && journeyHexHard(j0, soft) === false && journeyHexHard(j0, hard) === true;
      out.noRoute = journeyHexHard({ totalHexes: 9, hardTerrainHexes: 0 }, 3) === false && journeyHexHard({ totalHexes: 9, hardTerrainHexes: 9 }, 3) === true && journeyHexHard({ totalHexes: 9, hardTerrainHexes: 2 }, 3) === null;
      char.journey = { active: true, origin: 'Bree', destination: 'Rivendell', totalHexes: R.hexes, hardTerrainHexes: R.hard, route: R.path, currentHex: soft, nextEventHex: soft, season: 'Spring', region: 'Wild', events: [], roles: {}, travelFatigue: 0, daysElapsed: 0 };
      let tries = 0; do { char.journey.pendingEventRoll = null; char.journey.pendingScene = null; char.journey.nextEventHex = soft; resolveJourneyEvent(false); tries++; } while (!char.journey.pendingEventRoll && tries < 40);
      out.eventSoft = !!char.journey.pendingEventRoll && char.journey.pendingEventRoll.hard === false;
      char.journey = { active: false };
      // A Bout of Madness always leaves a Flaw: no "skip", and an unanswered bout stays owed.
      let btns = []; window.showModal = async o => { btns = (o.buttons || []).map(b => b.label); return null; };
      char.shadowPath = 'Lure of Secrets'; char.flaws = ''; char.retired = false; char._boutPrompted = false; char.boutDue = false;
      char.hopeCur = 2; char.scars = 0; char.shadow = parseInt(char.hopeMax) || 10; saveCharacter();
      await checkAutoTriggers(); await new Promise(r => setTimeout(r, 250));
      out.boutNoSkip = btns.length > 0 && !btns.some(b => /skip/i.test(b));
      out.boutOwed = (parseInt(char.shadow) || 0) === (parseInt(char.hopeMax) || 10) && char.boutDue === true && !char.flaws;
      char.shadow = 0; char.boutDue = false; char._boutPrompted = false; char.hopeCur = char.hopeMax; window.showModal = om;
      // Core Rules pp.96–97: a bow shoots only from Rearward once the lines have met.
      char.weapons = [{ name: 'Bow', prof: 'Bows', dmg: 3, inj: 14, load: 2 }]; char.profs = Object.assign({}, char.profs, { Bows: 2 });
      char.encounter = { active: true, round: 1, foes: [], weaponIdx: 0, adv: {} };
      _pushFoe(allBestiary().find(b => b.name === 'Orc Soldier')); const fid = enc().foes[0].id;
      let rolled = 0; const odr = window._doInlineRoll; window._doInlineRoll = (...a) => { rolled++; return odr(...a); };
      window.confirmStyled = async () => false;
      char.stance = 'forward'; await heroAttackFoe(fid); const fwd = rolled;
      char.stance = 'rearward'; char.flyPending = false; await heroAttackFoe(fid); const rear = rolled;
      window._doInlineRoll = odr;
      out.bow = fwd === 0 && rear === 1;
      // Core Rules p.97: up to three human-sized foes engage one hero; a troll takes a large slot.
      char.stance = 'open';
      char.encounter = { active: true, round: 1, foes: [], weaponIdx: 0, adv: {} };
      for (let i = 0; i < 5; i++) _pushFoe(allBestiary().find(b => b.name === 'Orc Soldier'));
      encDeriveEngaged();
      const eng = () => enc().foes.filter(f => f.engaged && !f.slain).length, wait = () => enc().foes.filter(f => f.waiting).length;
      out.cap = eng() === 3 && wait() === 2 && _encFoesToAct().length === 3;
      enc().foes[0].endCur = 0; enc().foes[0].slain = true; enc().foes[0].engaged = false; encDeriveEngaged();
      out.stepIn = eng() === 3 && wait() === 1;
      const troll = allBestiary().find(b => /troll/i.test(b.name));
      char.encounter = { active: true, round: 1, foes: [], weaponIdx: 0, adv: {} };
      _pushFoe(troll); for (let i = 0; i < 3; i++) _pushFoe(allBestiary().find(b => b.name === 'Orc Soldier'));
      encDeriveEngaged(); out.troll = eng() === 2 && wait() === 2;
      char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} }; char.engagedFoes = 0;
      // Moria solo: Fellowship 3 + Balin's +1, restored on the way out.
      char.moriaMode = false; char._moriaPrev = null; char.fellowshipRating = 1; char.virtuesList = [];
      window.confirmStyled = async () => true;
      await toggleMoriaMode(); out.moriaFr = char.fellowshipRating;
      await toggleMoriaMode(); out.moriaFrBack = char.fellowshipRating;
      } catch (e) { out.err2 = String(e && e.stack || e); }
      window.alert = oa; window.alertStyled = oas; window.showModal = om; window.confirmStyled = ocs; window.showToast = ost;
      char.moriaMode = false; saveCharacter(); render();
      return out;`);
    const r3ok = k => !r3.err && !r3.err2 && r3[k];
    checks.push({ ok: r3ok('routeHard') && r3ok('noRoute') && r3ok('eventSoft'), msg: `rulebook round 3: an event loses a die only in a hard-terrain hex (Core Rules p.113) (${JSON.stringify(r3)})` });
    checks.push({ ok: r3ok('boutNoSkip') && r3ok('boutOwed'), msg: `rulebook round 3: a Bout of Madness always leaves a Flaw — no skip; unanswered, it stays owed (${JSON.stringify(r3)})` });
    checks.push({ ok: r3ok('bow'), msg: `rulebook round 3: a bow shoots only from Rearward (Core Rules pp.96–97) (${JSON.stringify(r3)})` });
    checks.push({ ok: r3ok('cap') && r3ok('stepIn') && r3ok('troll'), msg: `rulebook round 3: three foes (two large) engage one hero; the rest wait and step in (Core Rules p.97) (${JSON.stringify(r3)})` });
    checks.push({ ok: !r3.err && !r3.err2 && r3.moriaFr === 4 && r3.moriaFrBack === 1, msg: `rulebook round 3: Moria solo Fellowship is 3 + Balin's bonus, restored on the way out (${JSON.stringify(r3)})` });

    // ---- UX-bot fixes (play-bots 1.3.1 UX bots, 2026-12-05) ----
    await safe(reset + ' return 1;');
    const ux = await safe(`
      const out = {}, wait = ms => new Promise(r => setTimeout(r, ms));
      const shown = () => document.querySelector('.menu-overlay.show');
      const closeAll = () => document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      openNavGroup('play');
      // 1. A hero never asked "How will you play?" (a reload dropped it) is asked by Begin.
      char.playWhere = ''; char.striderMode = false; char.moriaMode = false; char.saga = { started: false }; saveCharacter(); renderPlay();
      const beginBtn = [...document.querySelectorAll('#play-body button')].find(b => /Begin — give me a reason/.test(b.textContent));
      if (beginBtn) beginBtn.click(); await wait(80);
      out.asked = (document.getElementById('styled-modal-title') || {}).textContent;
      const solo = [...document.querySelectorAll('#styled-modal-buttons button')].find(b => b.textContent === 'On my own');
      if (solo) solo.click(); await wait(80);
      out.strider = !!char.striderMode; out.where = char.playWhere;
      out.saga = (document.getElementById('styled-modal-title') || {}).textContent;
      const cancel = [...document.querySelectorAll('#styled-modal-buttons button')].find(b => /Cancel/.test(b.textContent));
      if (cancel) cancel.click(); await wait(40); closeAll();
      // 2. Plain words beside the game words on the first questions.
      askHowYouPlay(); await wait(50);
      const gtxt = (document.getElementById('styled-modal-body') || {}).textContent || '';
      out.gloss = /Strider Mode \\(the rules for playing alone\\)/.test(gtxt) && /Loremaster \\(the player who runs the game\\)/.test(gtxt); closeAll();
      // 3. A rest on Play is told in the story — no dialog.
      char.saga = Object.assign(char.saga || {}, { started: true, step: 'haven', premise: 'x' }); char.endCur = Math.max(1, char.endMax - 5); saveCharacter(); renderPlay();
      playRest(); await wait(150);
      out.restDialog = !!shown(); out.restSaid = _playFeed.some(f => /You rest through the night/.test(f.text || f.html || ''));
      closeAll();
      // 4. A dialog with no title is still named for screen readers.
      alertStyled('Hello there, traveller.'); await wait(30);
      const ov = document.getElementById('styled-modal-overlay'); out.dlgName = ov.getAttribute('aria-label') || '';
      closeAll();
      // 5. A milestone is a banner to claim, not the first story card.
      char.milestonesDue = [{ name: 'Complete a journey', sp: 0, ap: 1 }]; saveCharacter(); renderPlay();
      const cards = [...document.querySelectorAll('#play-body .ccard[data-bot-act]')].map(c => c.dataset.botAct);
      out.msCard = cards.includes('claimMilestone'); out.msBanner = !!document.querySelector('#play-body .ms-banner .ms-claim');
      char.milestonesDue = []; saveCharacter(); renderPlay();
      // 6. An Undo note does not wait behind a plain one.
      document.querySelectorAll('#toast-wrap .toast').forEach(t => t.remove());
      showToast('Your saga has begun.'); showToast('Short rest: +3 Endurance.', { label: 'Undo', fn: () => {} });
      const live = [...document.querySelectorAll('#toast-wrap .toast:not(.queued)')];
      out.undoNow = live.length === 1 && !!live[0].querySelector('.toast-action');
      document.querySelectorAll('#toast-wrap .toast').forEach(t => t.remove());
      // 7. On the road the situation line is never an empty, nameless control.
      char.journey = { active: true, origin: 'Dale', destination: 'Bree', totalHexes: 4, currentHex: 0, events: [], roles: {}, daysElapsed: 0 };
      char.saga.step = 'journey'; saveCharacter(); renderPlay();
      out.emptySummary = [...document.querySelectorAll('#play-body summary')].some(x => !x.textContent.trim());
      char.journey = { active: false }; char.saga.step = 'haven'; saveCharacter(); renderPlay();
      // 8. Quiet buttons read in the Night theme (4.5:1).
      applyTheme('night');
      const qb = document.createElement('button'); qb.className = 'btn btn-quiet'; qb.textContent = 'Got it'; document.getElementById('play-body').appendChild(qb);
      const rgb = c => (c.match(/[\\d.]+/g) || []).slice(0, 3).map(Number);
      const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const fg = lum(getComputedStyle(qb).color), bg = lum('rgb(17, 20, 27)');
      out.quiet = +(((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)).toFixed(2)); qb.remove();
      // 9. The weapon chip is finger-sized.
      const wc = document.createElement('button'); wc.className = 'bb-weapon'; wc.textContent = 'Sword'; document.getElementById('play-body').appendChild(wc);
      out.chip = Math.round(wc.getBoundingClientRect().height); wc.remove();
      // 10. The page can be zoomed, and has a main region and a heading.
      // (2026-12-09) The page no longer pinch-zooms: pan only, and Safari's gesture is stopped. Text size is the way to bigger text.
      const ge = new Event('gesturestart', { cancelable: true }); document.dispatchEvent(ge);
      out.zoom = getComputedStyle(document.documentElement).touchAction === 'pan-x pan-y' && ge.defaultPrevented && typeof cycleTextSize === 'function';
      out.main = !!document.querySelector('main #panel-play') && !!document.querySelector('main h1');
      // 11. After the app reloads onto a new version, it says so.
      sessionStorage.setItem('tor2e-updated', '1'); out.updated = noteUpdated() && !!document.querySelector('#toast-wrap [data-bot=update-prompt]');
      out.notTwice = !noteUpdated(); document.querySelectorAll('#toast-wrap .toast').forEach(t => t.remove());
      // 12. Saving an empty journal line says so and keeps the box open.
      const readOn = () => { for (let i = 0; i < 20 && document.querySelector('.story-beat.waiting'); i++) playNextBeat(); };
      playSay('You look down the road.'); renderPlay(); readOn(); const n = _playFeed[_playFeed.length - 1].n; playQuill(n);
      const ta = document.getElementById('play-quill-ta'); if (ta) ta.value = '   ';
      let said = ''; const ost = window.showToast; window.showToast = m => { said = m; };
      playQuillSave(n); window.showToast = ost;
      out.blankSaid = /Write something first/.test(said); out.boxOpen = !!document.getElementById('play-quill-ta');
      playQuillCancel();
      // 13. The roll moment leaves the story's choices free to tap.
      const sk = _heroSkill('Athletics'); _doInlineRoll(sk.rating, 'normal', sk.tn, 'Athletics · test'); readOn();
      const card = document.querySelector('#play-body .ccard'); card.scrollIntoView({ block: 'center' });
      const r = card.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      out.momentShown = document.getElementById('roll-moment').classList.contains('show');
      out.cardFree = !!hit && card.contains(hit);
      closeRollMoment();
      return out;`);
    const uxok = k => !ux.err && ux[k];
    checks.push({ ok: !ux.err && ux.asked === 'How will you play?' && ux.strider && ux.where === 'solo' && /Begin your saga/.test(ux.saga || ''), msg: `UX bots: a hero never asked "How will you play?" (a reload dropped it) is asked by Begin, and On my own turns on Strider Mode (${JSON.stringify(ux).slice(0, 200)})` });
    checks.push({ ok: uxok('gloss'), msg: `UX bots: the first questions give Strider Mode and the Loremaster their plain meaning` });
    checks.push({ ok: !ux.err && !ux.restDialog && ux.restSaid, msg: `UX bots: a rest on ▶ Play is told in the story — no "Got it" dialog (${JSON.stringify({ d: ux.restDialog, s: ux.restSaid })})` });
    checks.push({ ok: !ux.err && /Hello there/.test(ux.dlgName), msg: `UX bots: a dialog with no title is named for screen readers by its first words (${ux.dlgName})` });
    checks.push({ ok: !ux.err && !ux.msCard && ux.msBanner, msg: `UX bots: a milestone is a banner to claim above the choices, not the first story card (${JSON.stringify({ c: ux.msCard, b: ux.msBanner })})` });
    checks.push({ ok: uxok('undoNow'), msg: `UX bots: a note with Undo shows at once instead of waiting behind a plain note` });
    checks.push({ ok: !ux.err && ux.emptySummary === false, msg: `UX bots: on the road there is no empty, nameless "where you are" control` });
    checks.push({ ok: !ux.err && ux.quiet >= 4.5, msg: `UX bots: quiet buttons read at 4.5:1 or better in the Night theme (got ${ux.quiet}:1)` });
    checks.push({ ok: !ux.err && ux.chip >= 44, msg: `UX bots: the battle board's weapon chip is 44 px tall (got ${ux.chip})` });
    checks.push({ ok: uxok('zoom') && uxok('main'), msg: `UX bots: the page does not pinch-zoom (pan only, Safari's gesture stopped; Text size instead) and has a main region with a heading (${JSON.stringify({ z: ux.zoom, m: ux.main })})` });
    checks.push({ ok: uxok('updated') && uxok('notTwice'), msg: `UX bots: after reloading onto a new version the app says so, once` });
    checks.push({ ok: uxok('blankSaid') && uxok('boxOpen'), msg: `UX bots: saving an empty journal line says so and keeps the box open` });
    checks.push({ ok: uxok('momentShown') && uxok('cardFree'), msg: `UX bots: the roll moment leaves the story's choices free to tap (${JSON.stringify({ s: ux.momentShown, f: ux.cardFree })})` });

    // ---- UX-bot fixes, round 2 (ease to 95) ----
    await safe(reset + ' return 1;');
    const u2 = await safe(`
      const out = {}, wait = ms => new Promise(r => setTimeout(r, ms));
      openNavGroup('play');
      // No hero yet: the header shows no name or portrait.
      const keep = char.culture; char.culture = ''; render();
      out.noHeroHidden = getComputedStyle(document.getElementById('char-name')).display === 'none';
      char.culture = keep; render(); out.heroShown = getComputedStyle(document.getElementById('char-name')).display !== 'none';
      // A folded header hides the name rather than squeezing it to a sliver.
      document.body.classList.add('hdr-slim'); out.slimName = getComputedStyle(document.getElementById('char-name')).display === 'none'; document.body.classList.remove('hdr-slim');
      // Finger-sized: a folding card title, the journal feather, the roll's Details.
      openTool('reference'); await wait(450);
      const t = document.querySelector('#panel-reference .card-title.collapsible, #panel-reference h3.card-title');
      out.titleH = t ? Math.round(t.getBoundingClientRect().height) : 0;
      out.refH2 = !document.querySelector('#panel-reference > .card > h2');
      closeTool(); openNavGroup('play'); await wait(450);
      const mk = (cls, txt) => { const b = document.createElement('button'); b.className = cls; b.textContent = txt; document.getElementById('play-body').appendChild(b); const r = b.getBoundingClientRect(); b.remove(); return [Math.round(r.width), Math.round(r.height)]; };
      out.quill = mk('beat-quill', ''); out.details = mk('pt-details', 'Details');
      // A note sits on a solid parchment.
      showToast('Your saga has begun.'); const tt = document.querySelector('#toast-wrap .toast');
      out.toastBg = tt ? getComputedStyle(tt).backgroundColor : ''; document.querySelectorAll('#toast-wrap .toast').forEach(x => x.remove());
      // The errand at home reads in full even after the story has begun.
      char.saga = Object.assign(char.saga || {}, { started: true, step: 'haven', premise: 'Orcs on the East Road, long and dark and full of fear and things to do.' }); saveCharacter();
      playSay('You look down the road.'); renderPlay();
      const d = document.querySelector('#play-body details.play-sit-wrap'); out.errandOpen = !!(d && d.open);
      // A hidden heading keeps the heading levels in order (h1 → h2 → h3).
      out.h2 = !!document.querySelector('main > h1 + h2');
      // Plain words: the Hope question, the Oracle's three words, the menu, the first screen.
      let ht = '', hm = ''; const om = window.showModal; window._storyHopeOff = false; char.hopeCur = 3;
      window.showModal = async o => { ht = o.title; hm = o.message; return 'no'; };
      await storyHope('Awareness'); window.showModal = om; window._storyHopeOff = true;
      out.hopeQ = /[?]$/.test(ht) && /Hope <small>[(]your spirit/.test(hm);
      const ps = _playFeed.length; await playAskAround(); await wait(50);
      out.oracleGloss = _playFeed.slice(ps).some(f => /Oracle <small>[(]dice that answer/.test(f.text || ''));
      refreshStriderUI(); out.striderGloss = /the rules for playing alone/.test(document.getElementById('strider-mode-btn').textContent);
      out.oracleTile = (typeof TOOLS !== 'undefined') && TOOLS.some(x => x.tab === 'oracle' && /answer questions/.test(x.sub));
      const keepC = char.culture; char.culture = ''; renderPlay(); out.firstQ = /[?]$/.test((document.querySelector('#play-body .fr-scene .card-title') || {}).textContent || '');
      char.culture = keepC; render(); renderPlay();
      return out;`);
    const u2ok = k => !u2.err && u2[k];
    checks.push({ ok: u2ok('noHeroHidden') && u2ok('heroShown'), msg: `UX bots 2: before a hero exists the header shows no name or portrait (${JSON.stringify(u2).slice(0, 160)})` });
    checks.push({ ok: u2ok('slimName'), msg: `UX bots 2: the folded header hides the name instead of squeezing it` });
    checks.push({ ok: !u2.err && u2.titleH >= 32 && u2.quill[0] >= 36 && u2.quill[1] >= 32 && u2.details[1] >= 32, msg: `UX bots 2: folding titles, the journal feather and Details are finger-sized (title ${u2.titleH}, feather ${u2.quill}, details ${u2.details})` });
    checks.push({ ok: !u2.err && /^rgb[(]/.test(u2.toastBg), msg: `UX bots 2: a note has a solid parchment background (${u2.toastBg})` });
    checks.push({ ok: u2ok('errandOpen'), msg: `UX bots 2: at home the errand reads in full, not cut to two lines` });
    checks.push({ ok: u2ok('h2') && u2ok('refH2'), msg: `UX bots 2: headings step 1 → 2 → 3, and no heading is a button` });
    checks.push({ ok: u2ok('hopeQ') && u2ok('oracleGloss') && u2ok('striderGloss') && u2ok('oracleTile') && u2ok('firstQ'), msg: `UX bots 2: the Hope question, the Oracle, Strider Mode and the first screen speak plainly (${JSON.stringify({ h: u2.hopeQ, o: u2.oracleGloss, s: u2.striderGloss, t: u2.oracleTile, f: u2.firstQ })})` });

    // Core Rules, Dying Heroes: a successful save adds 10 days to the mending time, less the days the
    // Healing roll removed (its own 1 + icons).
    const ds = await safe(`
      char.endCur = 0; char.dying = true; char.wounded = true; char.injuryKind = 'grievous'; char.injuryDays = 0;
      char.dyingSaveFailed = false; char.firstAidDone = false; char.firstAidUsed = false; saveCharacter();
      const a = applyFirstAidResult(true, 2);
      const out = { a: a.after, days: char.injuryDays, end: char.endCur, dying: heroDying(), wounded: char.wounded, txt: char.injury };
      char.endCur = 0; char.dying = true; char.wounded = true; char.injuryKind = 'severe'; char.injuryDays = 4; char.firstAidDone = false; saveCharacter();
      out.b = applyFirstAidResult(true, 0).after;
      mendWound(); char.endCur = char.endMax || 20; saveCharacter(); render();
      return out;`);
    checks.push({ ok: !ds.err && ds.a === 7 && ds.days === 7 && ds.end === 1 && !ds.dying && ds.wounded && /7 days/.test(ds.txt) && ds.b === 13, msg: `A saved Dying hero's wound takes 10 more days to mend, less the Healing roll's days (${JSON.stringify(ds)})` });

    // ---- Playtest 6 (2026-12-07): every finding pinned ----
    const p6 = await safe(reset + `
      const out = {};
      const closeAll = () => document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      // H1: a finished long task, then "Win someone over" on Play shows the council setup.
      char.saga.step = 'location';
      char.skillEndeavour = Object.assign(JSON.parse(JSON.stringify(DEFAULT_CHARACTER.skillEndeavour)), { active: true, task: 'Search the watch-post', resistance: 3, timeLimit: 4 });
      saveCharacter(); finalizeSkillEndeavour('failure-with-woe');
      playOpenScene('council');
      const cs = document.getElementById('council-setup-card');
      out.h1 = !!(cs && cs.style.display === 'block' && cs.closest('#play-fight'));
      out.taskWords = _playFeed.some(f => /The task is over<\\/strong>.*it failed, and it cost you/.test(f.text || ''));
      playEndScene(); closeAll();
      // M3: the Barrow-wight carries the full Dreadful Spells text; no stale "Wight-spell".
      const bw = allBestiary().find(b => b.name === 'Barrow-wight') || {};
      out.m3 = /Dreadful Spells/.test(bw.fell || '') && /SONG/.test(bw.fell || '') && !/Wight-spell/.test(bw.fell || '') && allBestiary().length === 56;
      // M1: a Dying hero's Wounded seal will not turn off.
      char.endCur = 0; char.dying = true; char.wounded = true; char.injuryKind = 'severe'; char.injuryDays = 4; char.dyingSaveFailed = true; saveCharacter(); render();
      const wb = document.querySelector('#panel-character .cond-btn[data-cond="wounded"]'); if (wb) wb.click();
      await new Promise(r => setTimeout(r, 80)); closeAll();
      out.m1 = !!wb && char.wounded === true && char.dyingSaveFailed === true;
      mendWound(); char.endCur = char.endMax; saveCharacter(); render();
      // M2: a failed Defensive escape is the round's action.
      char.stance = 'defensive';
      char.encounter = { active: true, round: 1, turn: 'hero', foes: [{ id: 'p6f', name: 'Orc Soldier', source: 't', endMax: 12, endCur: 12, might: 1, hateMax: 3, hateCur: 3, parry: 1, armour: 2, atkTN: 13, attacks: [{ name: 'Blade', dice: 2, dmg: 3, inj: 14, special: '' }], engaged: true, wounded: false, slain: false }], weaponIdx: 0, adv: {} };
      saveCharacter();
      const realIR = _doInlineRoll; _doInlineRoll = () => ({ featValue: 1, featSpecial: null, featLabel: '1', total: 2, icons: 0, outcome: 'FAIL', dice: [1] });
      try { _flyEscapeRoll(getFoe('p6f')); await new Promise(r => setTimeout(r, 60)); } finally { _doInlineRoll = realIR; }
      out.m2 = enc().turn === 'foes'; closeAll();
      // M4: an attack asks about Hope first and the die joins the roll.
      enc().turn = 'hero'; char.stance = 'open'; char.hopeCur = 3; saveCharacter();
      window._storyHopeOff = false; let title = ''; const om = window.showModal; window.showModal = async o => { title = o.title; return 'hope'; };
      let rolled = -1; _doInlineRoll = (d) => { rolled = d; return { featValue: 1, featSpecial: null, featLabel: '1', total: 2, icons: 0, outcome: 'FAIL', dice: [] }; };
      const w = _equippedWeapons()[0]; const base = (!w.prof || w.prof === 'Brawling') ? getBrawlingRating() : (parseInt(char.profs[w.prof]) || 0);
      try { await heroAttackFoe('p6f'); } finally { _doInlineRoll = realIR; window.showModal = om; window._storyHopeOff = true; }
      out.m4 = /attack[?]$/.test(title) && rolled === base + 1 && char.hopeCur === 2;
      endEncounter({ ended: true }); closeAll();
      // L1: the arrival Travel roll asks about Hope.
      char.journey = { active: true, origin: 'Bree', destination: 'Weathertop', totalHexes: 4, currentHex: 4, travelFatigue: 1, events: [], season: 'spring', region: 'wild', roles: {} };
      char.hopeCur = 3; saveCharacter();
      const titles = []; window._storyHopeOff = false; window.showModal = async o => { titles.push(o.title); return 'no'; };
      const oc = window.confirmStyled; window.confirmStyled = async () => true;
      try { await arriveAtDestination(); } finally { window.showModal = om; window.confirmStyled = oc; window._storyHopeOff = true; }
      out.l1 = titles.some(t => /Travel roll[?]$/.test(t)); closeAll();
      // L4: a chapter nothing was written in gives way; wounds read in words.
      ensureActiveScene(); pushBlock('prose', 'note', 'A line already written.', 'manual'); const n0 = journal.scenes.length; playScene('P6 empty one'); playScene('P6 next one');
      out.l4 = journal.scenes.length === n0 + 1 && journal.scenes[journal.scenes.length - 1].title === 'P6 next one'
        && woundWords({ kind: 'severe', detail: '10 days to mend', label: 'Severe Injury (10)' }) === 'a Severe Injury, 10 days to mend';
      // L9: a Dying hero's ending is asked as a death, not a retirement.
      char.endCur = 0; char.dying = true; char.wounded = true; saveCharacter();
      let pt = ''; const op = window.promptStyled; window.promptStyled = async (m, d, t) => { pt = t; return null; };
      try { await sagaEnd(); } finally { window.promptStyled = op; }
      out.l9 = /last line/.test(pt); mendWound(); char.endCur = char.endMax; saveCharacter();
      // L12: the next errand is not the one just done.
      char.patron = char.patron || 'Gandalf the Grey'; const pk = patronKey(char.patron); const qs = PATRON_QUESTS[pk] || [];
      char.saga.premise = qs[0]; char.saga.pastPremises = [];
      let rep = 0; for (let i = 0; i < 40; i++) if (_patronQuestSeed() === qs[0]) rep++;
      out.l12 = qs.length > 1 && rep === 0;
      // L14: an undertaking is a checkbox a keyboard can reach.
      openFPWizard(); fpState.phaseType = 'ordinary'; fpRenderStep4();
      const row = document.querySelector('#fp-undertaking-list [role="checkbox"]');
      out.l14 = !!row && row.tabIndex === 0 && row.hasAttribute('aria-checked');
      fpClose(); closeAll();
      // L15: arrived, the land is the one at the end of the road.
      char.journey = { active: false, route: [[1,1],[1,2],[1,3]], routeLands: ['b', 'w', 'd'], totalHexes: 2, currentHex: 2, region: 'Border' };
      out.l15 = foeContext().land === String(MAP_LAND.d || '').toLowerCase() && foeContext().land !== 'border';
      char.journey = { active: false }; saveCharacter();
      // L5: a scene card placed on Play is open.
      return out;`);
    const p6ok = k => !p6.err && p6[k];
    checks.push({ ok: p6ok('h1'), msg: `P6 H1: after a finished long task, "Win someone over" on Play shows the council setup (${JSON.stringify(p6).slice(0, 220)})` });
    checks.push({ ok: p6ok('taskWords'), msg: `P6 L7: a failed long task is told in words ("The task is over … it failed, and it cost you")` });
    checks.push({ ok: p6ok('m1'), msg: `P6 M1: a Dying hero's Wounded seal will not turn off (no way round a failed save)` });
    checks.push({ ok: p6ok('m2'), msg: `P6 M2: a failed Defensive escape ends the hero's turn` });
    checks.push({ ok: p6ok('m3'), msg: `P6 M3: the Barrow-wight shows the full Dreadful Spells text` });
    checks.push({ ok: p6ok('m4'), msg: `P6 M4: an attack asks about Hope first, and the die joins the roll` });
    checks.push({ ok: p6ok('l1'), msg: `P6 L1: the arrival Travel roll asks about Hope` });
    checks.push({ ok: p6ok('l4'), msg: `P6 L4: an empty chapter gives way to the next; a wound reads in words` });
    checks.push({ ok: p6ok('l9'), msg: `P6 L9: a Dying hero's ending asks for the last line of a death` });
    checks.push({ ok: p6ok('l12'), msg: `P6 L12: the next adventure does not offer the errand just done` });
    checks.push({ ok: p6ok('l14'), msg: `P6 L14: a Fellowship Phase undertaking is a checkbox a keyboard can reach` });
    checks.push({ ok: p6ok('l15'), msg: `P6 L15: arrived, the foe suggester reads the land at the end of the road` });

    // Rulebook answers, round 5. Core Rules, Perilous Areas: the Company "stops in the Perilous area
    // as soon as it enters it", and must "face a number of Events equal to its Peril rating" before
    // it can leave. Moria, chamber Condition "Held by foes": "Draw your weapons and prepare to fight!"
    const r5 = await safe(reset + `
      const out = {}; const C = (label, fn, hint) => ({ label, fn, hint });
      const oa = window.alert; window.alert = () => {};
      try {
        // Q3: a mapped road that crosses Carn Dûm (Peril 3) on its third hex.
        const t = HexMap.terr(11, 50); out.area = t.area; out.v = t.peril;
        char.journey = { active: true, origin: 'A', destination: 'B', totalHexes: 4, currentHex: 0, hardTerrainHexes: 0,
          season: 'Summer', region: 'Wild', roles: {}, travelFatigue: 0, daysElapsed: 0, events: [], nextEventHex: null,
          perilRating: 0, perilEventsRemaining: 0, route: [[26,42],[26,41],[26,42],[11,50],[26,41]], routeLands: ['b','b','b','d','b'] };
        _armRoutePerils(char.journey); saveCharacter();
        const j = char.journey;
        out.notUpFront = j.perilEventsRemaining === 0;
        applyMarchingTestResult(true, 3, 'test', true);
        out.stopped = j.currentHex === 3;
        out.armed = j.perilEventsRemaining === t.peril && j.inPeril === t.area;
        j.nextEventHex = null;
        const fns = () => _playRoadChoices(C, false).map(c => c.fn);
        out.blocked = !fns().includes('playTravel()') && fns().includes('playPeril()');
        for (let i = 0; i < t.peril; i++) resolveJourneyEvent(true);
        j.pendingEventRoll = null; j.pendingScene = null; j.pendingChamber = null; j.nextEventHex = null;
        out.free = !j.inPeril && j.perilEventsRemaining === 0 && fns().includes('playTravel()');
        applyMarchingTestResult(true, 3, 'test', true);
        out.onward = j.currentHex === 4 && !j.inPeril;
        char.journey = { active: false };
        // Q2: a chamber held by foes is a fight first, and its own challenge after.
        const ch = _newChamber({ appr: 'Austere', type: 'Great Hall', cond: 'Held by foes', chal: 'Lore' }, 'X');
        out.band = !!ch.band && ch.skill === 'Lore' && !ch.met && /fight/.test(chamberLine(ch));
        char.journey = { active: true, totalHexes: 4, currentHex: 1, events: [], nextEventHex: null, pendingChamber: ch };
        out.fightFirst = _playRoadChamberChoices(C).map(c => c.fn).includes('playChamberFight()') && !_playRoadChamberChoices(C).map(c => c.fn).includes('playChamberChallenge()');
        const od = window._doInlineRoll; window._doInlineRoll = () => ({ outcome: 'SUCCESS', total: 20, icons: 0, featLabel: '8', featSpecial: null });
        try { await playChamberSlip(); } finally { window._doInlineRoll = od; }
        const after = (_playRoadChamberChoices(C) || []).map(c => c.fn);
        out.thenSkill = !ch.met && after.includes('playChamberChallenge()') && !after.includes('playChamberFight()');
        const ch2 = _newChamber({ appr: 'Austere', type: 'Stairs', cond: 'Held by foes', chal: 'None' }, 'X');
        out.noneHeld = !!ch2.band && !ch2.met;
        char.journey = { active: false }; saveCharacter();
      } finally { window.alert = oa; }
      return out;`);
    const r5ok = k => !r5.err && r5[k];
    checks.push({ ok: r5ok('notUpFront') && r5ok('stopped') && r5ok('armed'), msg: `R5 Q3: a mapped road stops where it enters a perilous area and arms its Peril there (${JSON.stringify(r5).slice(0, 240)})` });
    checks.push({ ok: r5ok('blocked'), msg: `R5 Q3: inside a perilous area, Play offers its events and no "Travel onward"` });
    checks.push({ ok: r5ok('free') && r5ok('onward'), msg: `R5 Q3: once its events are faced, the road goes on` });
    checks.push({ ok: r5ok('band') && r5ok('noneHeld'), msg: `R5 Q2: a chamber "Held by foes" brings an Orc-band, whatever its challenge` });
    checks.push({ ok: r5ok('fightFirst') && r5ok('thenSkill'), msg: `R5 Q2: the foes come first; the chamber's own test after them` });

    // UX bots, deep flows (2026-12-08): what the deep-flow personas got stuck on.
    const dx = await safe(reset + `
      const out = {}; const closeAll = () => document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      // A blank hero: applying a culture asks nothing (there is nothing to overwrite).
      newCharacter(); closeAll();
      let asked = false; const oc = window.confirmStyled; window.confirmStyled = async () => { asked = true; return true; };
      try {
        document.getElementById('culture-pick').value = 'Bardings'; document.getElementById('culture-pick').dispatchEvent(new Event('change'));
        document.getElementById('attr-set').value = '3';
        await applyCulture();
      } finally { window.confirmStyled = oc; }
      out.noConfirm = !asked && char.culture === 'Bardings';
      closeAll();
      return out;`);
    const dx2 = await safe(reset + `
      const out = {}; const closeAll = () => document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      // A chosen undertaking says so in words.
      openFPWizard(); fpState.phaseType = 'ordinary'; fpRenderStep4();
      fpToggleUndertaking(FP_UNDERTAKINGS.find(u => !u.yuleOnly).id);
      out.chosen = /Chosen/.test(document.getElementById('fp-undertaking-list').innerText);
      fpClose(); closeAll();
      // A Rune on a story roll, on Play: a banner in the story, no dialog.
      document.querySelector('.tab[data-tab=play]').click(); renderPlay();
      _soloFortuneOffer({ featSpecial: 'rune' });
      await new Promise(r => setTimeout(r, 700));
      out.banner = !!document.querySelector('#play-body .fortune-banner') && !document.querySelector('#styled-modal-overlay.show');
      playFortune(false);
      out.gone = !document.querySelector('#play-body .fortune-banner');
      // The Fellowship Phase recap is told in the story.
      const n0 = (typeof _playFeed !== 'undefined' ? _playFeed.length : 0);
      openFPWizard(); fpState.phaseType = 'ordinary';
      const oa = window.alertStyled; let dlg = false; window.alertStyled = () => { dlg = true; };
      try { await fpComplete(); } finally { window.alertStyled = oa; }
      out.recap = !dlg && _playFeed.some(l => /The rest is over/.test(l.text || ''));
      closeAll();
      // The folded header keeps the Menu.
      document.body.classList.add('hdr-slim');
      const mb = document.querySelector('.header-row [data-bot=menu-open]');
      out.menu = !!mb && mb.checkVisibility() && mb.getBoundingClientRect().width >= 30;
      document.body.classList.remove('hdr-slim');
      // Labels a screen reader needs.
      out.labels = document.getElementById('pick-list').getAttribute('aria-labelledby') === 'pick-title' && !!document.querySelector('label[for=j-hardTerrainHexes]');
      return out;`);
    // Round 2 of the deep flows: the Fortune banner fits the phone; the Menu holds its place as the
    // header folds; no "Got it" dialog on the paths the personas walked.
    const dx3 = await safe(reset + `
      const out = {}; const closeAll = () => document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      document.querySelector('.tab[data-tab=play]').click(); renderPlay();
      sagaState().fortuneOffer = 'eye'; renderPlay();
      const W = document.documentElement.clientWidth;
      const bs = [...document.querySelectorAll('#play-body .fortune-banner button')];
      out.fits = bs.length === 2 && bs.every(b => b.getBoundingClientRect().right <= W + 1) && document.documentElement.scrollWidth <= W + 1;
      playFortune(false);
      const at = slim => { document.body.classList.toggle('hdr-slim', slim); const r = document.querySelector('[data-bot=menu-open]').getBoundingClientRect(); return Math.round(r.x + r.width / 2); };
      const a = at(false), b = at(true); document.body.classList.remove('hdr-slim');
      const hit = el => !!(el && el.closest('[data-bot=menu-open]'));
      document.body.classList.add('hdr-slim'); const r1 = document.querySelector('[data-bot=menu-open]').getBoundingClientRect();
      const hs = hit(document.elementFromPoint(r1.x + r1.width / 2, r1.y + r1.height / 2)); document.body.classList.remove('hdr-slim');
      out.menuStays = Math.abs(a - b) <= 2 && hs;
      let dialogs = 0; const oa = window.alertStyled, ol = window.alert; window.alertStyled = () => { dialogs++; }; window.alert = () => { dialogs++; };
      try {
        resetEyeAwarenessToStarting(true);
        await _applyWoundFromFail();
        mendWound(); char.endCur = char.endMax; char.dying = false; saveCharacter();
        char.encounter = { active: true, round: 1, foes: [{ id: 'f1', name: 'Wight', endMax: 9, endCur: 9, fell: 'At the start of each round it chills you.', attacks: [] }], weaponIdx: 0, adv: {} };
        await _encRoundFellPrompt(1);
        char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} };
      } finally { window.alertStyled = oa; window.alert = ol; }
      out.noDialogs = dialogs === 0;
      document.querySelectorAll('.toast').forEach(t => t.remove());
      char.experienceMode = 'milestone'; char.milestonesDue = [];
      sagaState().errandDone = null; offerMilestone("Complete a patron's mission", null);   // the one milestone still offered as a banner
      out.noToastOnPlay = (char.milestonesDue || []).length === 1 && ![...document.querySelectorAll('.toast')].some(t => /Milestone reached/.test(t.textContent));
      char.milestonesDue = []; saveCharacter(); closeAll();
      return out;`);
    const dx3ok = k => !dx3.err && dx3[k];
    checks.push({ ok: dx3ok('fits'), msg: `UXD: the Fortune banner's two answers fit the phone (${JSON.stringify(dx3).slice(0, 200)})` });
    checks.push({ ok: dx3ok('menuStays'), msg: `UXD: the Menu button keeps its place as the header folds, and takes the tap` });
    checks.push({ ok: dx3ok('noDialogs'), msg: `UXD: on Play, the Eye reset, a wound and a fell ability open no "Got it" dialog` });
    checks.push({ ok: dx3ok('noToastOnPlay'), msg: `UXD: a milestone on Play is the banner, not a note as well` });
    // Round 3 of the deep flows: the Battle screen.
    const dx4 = await safe(reset + `
      const out = {}; const closeAll = () => document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      const bb = document.createElement('div'); bb.style.width = '324px'; bb.innerHTML = battleBanners('Your Band', 'Warband', 6, 9);
      document.getElementById('panel-play').appendChild(bb);
      const fl = [...bb.querySelectorAll('svg.bb-flag')].map(f => f.getBoundingClientRect().width);
      out.flags = fl.length === 2 && fl.every(w => w <= 41) && bb.querySelector('.battle-banners').getBoundingClientRect().right <= bb.getBoundingClientRect().right + 1;
      bb.remove();
      let dlg = 0; const oa = window.alert, os = window.alertStyled; window.alert = () => { dlg++; }; window.alertStyled = () => { dlg++; };
      try { char.band = char.band || {}; char.band.allies = char.band.allies || []; rollWarParty(); } finally { window.alert = oa; window.alertStyled = os; }
      out.wpNoDialog = dlg === 0 && !!document.getElementById('b-might').value;
      out.labels = ['b-might', 'b-resistance', 'b-objective'].every(id => !!document.querySelector('label[for=' + id + ']'));
      const tq = [...document.querySelectorAll('.collapsible .hq-title')];
      out.titleQ = tq.length > 0 && tq.every(q => q.tagName !== 'BUTTON' && q.tabIndex === -1 && q.getAttribute('aria-hidden') === 'true');
      // A tool page with the header folded: the Back bar must not run past the phone's edge.
      const wasMoria = char.moriaMode, wasBand = JSON.parse(JSON.stringify(char.band || {}));
      char.moriaMode = true; char.band = char.band || {}; char.band.allies = Array.from({ length: 6 }, (_, i) => ({ id: 'a' + i, name: 'Dwarf ' + i, injury: '', fatigue: '', hardened: false, outOfAction: false }));
      saveCharacter(); render(); refreshStriderUI();
      openTool('battle'); document.body.classList.add('hdr-slim');
      out.slimTool = document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
      document.body.classList.remove('hdr-slim'); closeTool();
      char.moriaMode = wasMoria; char.band = wasBand; saveCharacter(); render(); refreshStriderUI();
      // A tap on a hinted label's words opens nothing (it used to click the (?) inside it).
      const lab = document.createElement('label'); lab.dataset.hint = 'Leader Focus'; lab.textContent = '1 · Leader Focus';
      document.getElementById('panel-play').appendChild(lab); initHintButtons();
      let opened = 0; const oh = window.hintFor; window.hintFor = () => { opened++; };
      try { lab.firstChild.nodeType === 3 ? lab.click() : lab.click(); } finally { window.hintFor = oh; }
      out.labelTap = !!lab.querySelector('.hint-q') && opened === 0;
      lab.remove();
      closeAll();
      return out;`);
    const dx4ok = k => !dx4.err && dx4[k];
    checks.push({ ok: dx4ok('flags'), msg: `UXD: the Battle banners' flags stay 40px wide (the board's .bb-foe class no longer widens the foe's flag) (${JSON.stringify(dx4).slice(0, 200)})` });
    checks.push({ ok: dx4ok('wpNoDialog'), msg: `UXD: rolling the War Party fills the fields without a "Got it" dialog` });
    checks.push({ ok: dx4ok('labels'), msg: `UXD: the Battle setup's Might, Resistance and Objective fields have names` });
    checks.push({ ok: dx4ok('titleQ'), msg: `UXD: a card title's (?) is not a button (no button inside a button)` });
    checks.push({ ok: dx4ok('labelTap'), msg: `UXD: a tap on a hinted label's words does not open its explanation` });
    checks.push({ ok: dx4ok('slimTool'), msg: `UXD: a tool page with the header folded does not scroll sideways` });
    const dxok = k => !dx.err && dx[k], dx2ok = k => !dx2.err && dx2[k];
    checks.push({ ok: dxok('noConfirm'), msg: `UXD: a blank hero takes its culture without an "Are you sure?" (${JSON.stringify(dx).slice(0, 200)})` });
    checks.push({ ok: dx2ok('chosen'), msg: `UXD: a chosen Fellowship undertaking says "Chosen" (${JSON.stringify(dx2).slice(0, 200)})` });
    checks.push({ ok: dx2ok('banner') && dx2ok('gone'), msg: `UXD: a Rune on a story roll is offered as a banner on Play, not a late dialog` });
    checks.push({ ok: dx2ok('recap'), msg: `UXD: the Fellowship Phase recap is told in the story, not a "Got it" dialog` });
    checks.push({ ok: dx2ok('menu'), msg: `UXD: the folded header keeps the Menu button` });
    checks.push({ ok: dx2ok('labels'), msg: `UXD: the pick list and the rough-ground box have names` });

    // Moria, Make Marching Tests: "The roll loses (1d) if the Company is in the Deeps or in the
    // Mines of Moria regions." Both roll sites, and ▶ Play asks where in Moria you go.
    const dp = await safe(`
      const was = char.moriaMode, wasBand = JSON.parse(JSON.stringify(char.band)), wasMission = JSON.parse(JSON.stringify(char.mission));
      const wasSkill = JSON.parse(JSON.stringify(char.skills['Travel'] || {rating:0}));
      char.moriaMode = true; char.skills['Travel'] = { rating: 3, favoured: false };
      char.band.allies = Array.from({ length: 6 }, (_, i) => ({ id: 'd' + i, name: 'D' + i, injury: '', fatigue: '', hardened: false, outOfAction: false }));
      char.mission.active = true; saveCharacter();
      const oRoll = window._doInlineRoll; let dice = [];
      window._doInlineRoll = (d, ...rest) => { dice.push(d); return oRoll(d, ...rest); };
      const out = {};
      try {
        for (const deep of [false, true]) {
          char.journey = { active: true, origin: 'A', destination: 'B', totalHexes: 30, hardTerrainHexes: 0, currentHex: 0, season: 'Summer', region: 'Dark', deeps: deep, roles: {}, travelFatigue: 0, daysElapsed: 0, events: [], nextEventHex: null };
          await rollMarchingTest();
        }
        out.tab = dice.slice();
        dice = [];
        const oM = window.showModal, oP = window.promptStyled;
        let asked = false;
        window.promptStyled = async () => 'the Mines';
        window.showModal = async (o) => { if (/Where in Moria/.test(o.title || '')) { asked = true; return 'deep'; } if (/How far/.test(o.title || '')) return 9; return (o.buttons && o.buttons[0] && o.buttons[0].value) || null; };
        char.journey.active = false;
        try { await playSetOut(); } finally { window.showModal = oM; window.promptStyled = oP; }
        out.asked = asked; out.deeps = !!char.journey.deeps;
        await playTravel();
        out.play = dice.slice();
      } finally {
        window._doInlineRoll = oRoll;
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        char.journey.active = false; char.moriaMode = was; char.band = wasBand; char.mission = wasMission; char.skills['Travel'] = wasSkill;
        saveCharacter(); render();
      }
      return out;`);
    checks.push({ ok: !dp.err && dp.tab && dp.tab[1] === dp.tab[0] - 1,
      msg: `Moria: a Marching Test in the Deeps or the Mines loses 1 die (one die fewer than the upper halls) (${JSON.stringify(dp)})` });
    checks.push({ ok: !dp.err && dp.asked && dp.deeps && dp.play && dp.tab && dp.play[0] === dp.tab[0] - 1,
      msg: `Moria on ▶ Play: setting out asks where in Moria, and travelling in the Mines loses 1 die` });

    // Owner's ruling 2026-12-08: a Moria Fellowship Phase passes time — Hurried none, Brief 3 days,
    // Extended 2 weeks — through advanceDays, so the calendar moves with it.
    const mfd = await safe(`
      const was = char.moriaMode, oA = window.alertStyled, oM = window.showModal;
      window.alertStyled = async () => {}; window.showModal = async () => 0;
      const out = {};
      try {
        char.moriaMode = true; char.shadow = 0;
        for (const d of ['hurried', 'brief', 'extended']) {
          char.moriaFpRest = '';
          const before = parseInt(char.dayCount) || 1, cBefore = journal.clock ? ((parseInt(journal.clock.year) * 12 + SHIRE_MONTHS.indexOf(journal.clock.month)) * 30 + parseInt(journal.clock.day)) : null;
          await moriaFP(d);
          out[d] = (parseInt(char.dayCount) || 1) - before;
          if (d === 'extended' && cBefore !== null) out.clock = ((parseInt(journal.clock.year) * 12 + SHIRE_MONTHS.indexOf(journal.clock.month)) * 30 + parseInt(journal.clock.day)) - cBefore;
        }
      } finally {
        window.alertStyled = oA; window.showModal = oM;
        char.moriaFpRest = ''; char.moriaMode = was; saveCharacter(); render();
      }
      return out;`);
    checks.push({ ok: !mfd.err && mfd.hurried === 0 && mfd.brief === 3 && mfd.extended === 14 && mfd.clock === 14,
      msg: `Moria: a Fellowship Phase passes time — Hurried 0, Brief 3 days, Extended 2 weeks (${JSON.stringify(mfd)})` });

    // When to use the journey rules (Strider Mode, citing Core Rules p.109): dangerous lands take the
    // full journey; some risk, one Travel roll; safe lands (or home the same way), no rolls.
    const rk = await safe(`
      const save = JSON.stringify(char), om = window.showModal, op = window.promptStyled, oRoll = window._doInlineRoll;
      const out = {};
      let asked = 0, rolls = [];
      window._doInlineRoll = (d, f, tn, label, o) => { rolls.push(label || ''); return oRoll(d, f, tn, label, o); };
      const run = async (kind, moria) => {
        char.moriaMode = !!moria; char.striderMode = !moria;
        char.saga = Object.assign(sagaState(), { started: true, premise: 'p', step: 'haven' });
        char.journey = { active: false, events: [] };
        if (moria) { char.band.allies = Array.from({ length: 6 }, (_, i) => ({ id: 'q' + i, name: 'Q' + i })); char.mission = Object.assign(char.mission || {}, { active: true }); }
        rolls = []; asked = 0;
        window.promptStyled = async () => 'Archet';
        window.showModal = async (o) => {
          if (/What kind of road/.test(o.title || '')) { asked++; return kind; }
          if (/How far/.test(o.title || '')) return 4;
          return (o.buttons && o.buttons[0] && o.buttons[0].value) || null;
        };
        const d0 = parseInt(char.dayCount) || 0;
        await playSetOut();
        return { asked, days: (parseInt(char.dayCount) || 0) - d0, step: sagaState().step, active: !!(char.journey || {}).active, rolls: rolls.slice(), hexes: (char.journey || {}).totalHexes };
      };
      try {
        out.safe = await run('safe');
        out.roll = await run('roll');
        out.full = await run('full');
        out.moria = await run('safe', true);
        // Home again a different way, through safe lands: no rolls, home.
        char.moriaMode = false; char.striderMode = true;
        char.saga.step = 'home'; char.journey = { active: false, origin: 'Bree', destination: 'Archet', totalHexes: 4, events: [] };
        rolls = [];
        window.showModal = async (o) => /What kind of road/.test(o.title || '') ? 'safe' : (/How far is the road back|The road home/.test(o.title || '') ? 9 : null);
        await playSetOutHome();
        out.home = { step: sagaState().step, active: !!(char.journey || {}).active, rolls: rolls.length };
      } finally {
        window.showModal = om; window.promptStyled = op; window._doInlineRoll = oRoll;
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        char = JSON.parse(save); saveCharacter(); render();
      }
      return out;`);
    const rkok = !rk.err && rk.safe && rk.roll && rk.full && rk.moria && rk.home;
    checks.push({ ok: rkok && rk.safe.asked === 1 && rk.safe.days === 4 && rk.safe.step === 'location' && !rk.safe.active && rk.safe.rolls.length === 0 && rk.safe.hexes === 4,
      msg: `Core p.109: a road through safe lands needs no rolls — the days pass and you are there (${JSON.stringify(rk).slice(0, 260)})` });
    checks.push({ ok: rkok && rk.roll.rolls.length === 1 && /Travel/.test(rk.roll.rolls[0]) && rk.roll.step === 'location' && !rk.roll.active,
      msg: `Core p.109: a road with some risk is settled by one Travel roll` });
    checks.push({ ok: rkok && rk.full.active && rk.full.step === 'journey' && rk.full.rolls.length === 0,
      msg: `Core p.109: dangerous lands start the full journey` });
    checks.push({ ok: rkok && rk.moria.asked === 0 && rk.moria.active,
      msg: `Moria keeps its own journeys: the road-kind question is not asked there` });
    checks.push({ ok: rkok && rk.home.step === 'fellowship' && !rk.home.active && rk.home.rolls === 0,
      msg: `Core p.109: the road home through safe lands also needs no rolls` });

    // Moria p.216, the Clash Setback table: every row is played, not only the ones that change a number.
    const cs = await safe(`
      const save = JSON.stringify(char);
      const oF = window.rollFeatOnce, oB = window.bandRoll, oI = window._doInlineRoll, oW = window._applyWoundFromFail, oM = window.showModal;
      const out = {};
      let calls = [], bandOk = true;
      const fake = (ok) => ({ feat: { value: ok ? 9 : 1, special: null, label: ok ? '9' : '1' }, dice: [], icons: 0, total: ok ? 30 : 1, outcome: ok ? 'SUCCESS' : 'FAIL', weary: false });
      window.bandRoll = (d, fav, tn, o) => { calls.push({ d, fav }); return fake(bandOk); };
      window.showModal = async () => null;
      const setback = (key) => {
        let first = true;
        window.rollFeatOnce = () => { if (first) { first = false; return key === 'eye' ? { value: 0, special: 'eye', label: 'Eye' } : key === 'rune' ? { value: 10, special: 'rune', label: 'Rune' } : { value: key, special: null, label: String(key) }; } return oF(); };
        try { return rollClashSetback(); } finally { window.rollFeatOnce = oF; }
      };
      const fresh = () => {
        char.moriaMode = true;
        char.band.allies = Array.from({ length: 6 }, (_, i) => ({ id: 'cs' + i, name: 'Dwarf ' + i, injury: '', fatigue: '', outOfAction: false }));
        char.band.dispositions = { expertise: 2, manoeuvre: 2, rally: 2, vigilance: 2, war: 3 };
        char.mission = Object.assign(char.mission || {}, { roster: [] });
        char.battle = Object.assign(char.battle || {}, { active: true, foeMight: 1, foeResistance: 6, foeResMax: 6, archfoe: 'none', advantages: [], complications: [], leaderFocus: 'fight', bandStance: 'balanced', focusBonus: 0, fleeIll: false, round: 1, harried: 0, log: [], cutOff: false, duelNoClash: false, archfoeRampage: false, focusRound: 0 });
        char.endCur = Math.max(1, parseInt(char.endCur) || 0);
        calls = []; bandOk = true;
      };
      try {
        // 8: Escape blocked, then They Are Too Many when rolled again.
        fresh(); setback(8); out.flee1 = char.battle.fleeIll; setback(8); out.tooMany = char.battle.complications.some(c => c.name === 'They Are Too Many');
        // 6: the next Leader Focus is Ill-favoured, once.
        fresh(); setback(6); out.cut = char.battle.cutOff; calls = [];
        { const rI = window._doInlineRoll; window._doInlineRoll = (d, fav, tn, l, o) => { calls.push({ d, fav }); return rI(d, fav, tn, l, o); };
          try { await resolveLeaderFocus(); } finally { window._doInlineRoll = rI; } }
        out.cutFav = (calls[0] || {}).fav; out.cutCleared = !char.battle.cutOff;
        // 6 in a Duel: no benefit from the next Clash roll.
        fresh(); char.battle.leaderFocus = 'duel'; setback(6); clashRoll(); out.duelSpend = char.battle._pendingSpend;
        // 10: an Archfoe appears (chosen), or rampages: -2d on the next Clash.
        fresh(); setback(10); setbackArchfoe('greater'); out.af = [char.battle.archfoe, char.battle.foeResistance, char.battle.foeMight];
        fresh(); char.battle.archfoe = 'lesser'; setback(10); calls = []; clashRoll(); out.rampageDice = (calls[0] || {}).d; calls = []; clashRoll(); out.afterDice = (calls[0] || {}).d;
        // 1: Ally in Danger not removed in the next Clash roll: the ally is harmed (Ill-favoured).
        fresh(); setback(1); char.battle.round = 2; /* the failed Clash that rolled it moves the round on */ const comp1 = char.battle.complications.find(c => c.name === 'Ally in Danger'); out.danger = !!(comp1 && comp1.ally);
        clashRoll(); out.stillThere = char.battle.complications.some(c => c.name === 'Ally in Danger');
        clashRoll(); out.harmed = char.band.allies.some(a => a.id === comp1.ally && a.injury) && !char.battle.complications.some(c => c.name === 'Ally in Danger');
        // 2: the hero's Awareness roll fails: Wounded.
        fresh(); let wounded = 0; window._applyWoundFromFail = () => { wounded++; };
        window._doInlineRoll = () => ({ outcome: 'FAIL', total: 3, icons: 0 }); setback(2); out.wound = wounded === 1;
        window._doInlineRoll = () => ({ outcome: 'SUCCESS', total: 20, icons: 0 }); setback(2); out.noWound = wounded === 1;
        // 3: Manoeuvre fails: an Endurance Test and Difficult Ground.
        fresh(); bandOk = false; calls = []; setback(3); out.ground = char.battle.complications.some(c => c.name === 'Difficult Ground') && calls.length === 2;
        // Rune: Rally fails -> Failing Morale; succeeds -> nothing.
        fresh(); bandOk = false; setback('rune'); out.morale = char.battle.complications.some(c => c.name === 'Failing Morale');
        fresh(); bandOk = true; setback('rune'); out.noMorale = !char.battle.complications.some(c => c.name === 'Failing Morale');
        // Eye: an Ill-favoured Endurance Test.
        fresh(); calls = []; setback('eye'); out.baneful = (calls[0] || {}).fav;
        // Harry: unused bonus dice are gone at the next Clash.
        fresh(); char.battle.harried = 2; clashRoll(); out.harryGone = !char.battle.harried;
      } finally {
        window.rollFeatOnce = oF; window.bandRoll = oB; window._doInlineRoll = oI; window._applyWoundFromFail = oW; window.showModal = oM;
        char = JSON.parse(save); saveCharacter(); render();
      }
      return out;`);
    const csok = !cs.err;
    checks.push({ ok: csok && cs.flee1 === true && cs.tooMany, msg: `p.216 Setback 8: Fleeing is Ill-favoured, and a second Escape Blocked adds "They Are Too Many" (${JSON.stringify(cs).slice(0, 300)})` });
    checks.push({ ok: csok && cs.cut && cs.cutFav === 'ill' && cs.cutCleared && cs.duelSpend === 0, msg: `p.216 Setback 6: the next Leader Focus is Ill-favoured; in a Duel the next Clash brings nothing` });
    checks.push({ ok: csok && JSON.stringify(cs.af) === '["greater",9,2]' && cs.rampageDice === 1 && cs.afterDice === 2, msg: `p.216 Setback 10: an Archfoe appears (Resistance and Might as chosen); one already there rampages for −2d once` });
    checks.push({ ok: csok && cs.danger && cs.stillThere && cs.harmed, msg: `p.216 Setback 1: an Ally in Danger not saved in the next Clash roll is harmed` });
    checks.push({ ok: csok && cs.wound && cs.noWound, msg: `p.216 Setback 2: a failed Awareness roll Wounds your hero` });
    checks.push({ ok: csok && cs.ground && cs.morale && cs.noMorale && cs.baneful === 'ill' && cs.harryGone,
      msg: `p.216 Setbacks 3, Rune and Eye: Manoeuvre/Rally rolls and an Ill-favoured Endurance Test are made; Harry dice expire at the next Clash` });

    // Nameless Thing (appendix Tables 6–8, the owner's photo, 2026-12-08). Expected rows copied from the
    // printed page here, not from the app's tables, so a mistyped number fails.
    const nt = await safe(`
      const PRINTED = [[12,5,120,3,4,5],[11,4,110,3,3,4],[10,4,100,3,3,4],[9,3,90,2,3,3],[8,3,80,2,3,3],[7,3,70,2,3,2],[6,2,60,2,2,2]];
      const ATK = { Crush: [0, 12, 'Break Shield'], Bite: [2, 14, 'Pierce'], Rend: [2, 16, 'Seize'] };
      const bad = []; const seenRows = new Set(); const seenAtk = new Set(); const seenFell = new Set();
      for (let i = 0; i < 600; i++) {
        const t = rollNamelessThingData(2); const f = t.foe;
        const row = [t.al, f.armour, f.end, f.might, f.attacks[0].dice, t.fell.length];
        const k = JSON.stringify(row); if (!PRINTED.some(r => JSON.stringify(r) === k)) bad.push('row ' + k); seenRows.add(k);
        if (f.hate !== t.al || f.parry !== 2) bad.push('hate/parry');
        f.attacks.forEach(a => { const n = a.name.split(' ')[0]; const e = ATK[n]; seenAtk.add(n);
          if (!e || a.dmg !== t.al - e[0] || a.inj !== e[1] || a.special !== e[2] || a.dice !== row[4]) bad.push('atk ' + JSON.stringify(a)); });
        if (f.attacks.length !== 2) bad.push('two attacks');
        const names = t.fell.map(x => x.name); names.forEach(n => seenFell.add(n));
        if (new Set(names).size !== names.length) bad.push('dup fell');
      }
      const out = { bad: bad.slice(0, 5), rows: seenRows.size, atk: seenAtk.size, fell: seenFell.size,
        deadly: (NAMELESS_FELL[1] || [])[1], fire: (NAMELESS_FELL.rune || [])[0], terror: (NAMELESS_FELL.eye || [])[0] };
      ${reset}
      openBestiary();
      out.btn = [...document.querySelectorAll('#bestiary-overlay button')].some(b => /Roll a Nameless Thing/.test(b.textContent));
      return out;`);
    const ntok = !nt.err;
    checks.push({ ok: ntok && nt.bad.length === 0 && nt.rows === 7 && nt.atk === 3 && nt.fell === 12 && /Ill-favoured Feat die/.test(nt.deadly || '')
      && nt.fire === 'Fear of Fire' && nt.terror === 'Thing of Terror',
      msg: `Nameless Thing: every roll is a printed row of Table 6, its two attacks follow Table 7, and its Fell abilities are distinct Table 8 entries (${JSON.stringify(nt).slice(0, 300)})` });
    // From the Add Adversary sheet, as a player does it: tap, choose how it moves, and it is in the fight.
    let ntUi = { err: 'not run' };
    try {
      await page.locator('#bestiary-overlay button', { hasText: 'Roll a Nameless Thing' }).click();
      await page.locator('.menu-overlay.show button', { hasText: 'Nimble — Parry +2' }).click();
      await page.waitForTimeout(300);
      ntUi = await safe(`const f = (enc().foes || []).find(x => x.name === 'Nameless Thing');
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        return { found: !!f, parry: f && f.parry, end: f && f.endCur, fell: f && f.fell };`);
    } catch (e) { ntUi = { err: String(e.message || e).slice(0, 200) }; }
    checks.push({ ok: !ntUi.err && ntUi.found && ntUi.parry === 2 && ntUi.end >= 60 && /:/.test(ntUi.fell || ''),
      msg: `Nameless Thing from the Add Adversary sheet: one tap and a Parry choice put it in the Encounter (${JSON.stringify(ntUi).slice(0, 200)})` });

    // ---- Playtest 7 fixes ----
    const p7 = await Promise.race([safe(`
      const oA = window.alertStyled, oC = window.confirmStyled, oM = window.showModal, oI = window._doInlineRoll, oP = window.promptStyled, oAl = window.alert;
      let said = []; window.alertStyled = async (m) => { said.push(String(m)); }; window.alert = (m) => { said.push(String(m)); };
      const out = {};
      const foe = (id, atk) => ({ id, name: 'Orc', endMax: 12, endCur: 12, parry: 1, armour: 1, might: 0, hateMax: 2, hateCur: 2, atkTN: 14,
        attacks: [atk || { name: 'sword', dice: 2, dmg: 4, inj: 14 }], fell: '', engaged: true, wounded: false, slain: false, acted: false });
      try {
        window._p7step = 'H1';
        // H1 — Arrive refuses inside a perilous area and with road still ahead.
        char.journey = Object.assign(JSON.parse(JSON.stringify(DEFAULT_CHARACTER.journey)), { active: true, destination: 'Tharbad', totalHexes: 11, currentHex: 2, inPeril: 'Barrow-downs', perilEventsRemaining: 3, travelFatigue: 0, events: [] });
        window.confirmStyled = async () => false;   // a refusal must not depend on the dialog being answered
        out.h1peril = (await arriveAtDestination()) === false && char.journey.active;
        char.journey.inPeril = null; char.journey.perilEventsRemaining = 0;
        out.h1road = (await arriveAtDestination()) === false && char.journey.active;
        char.journey.currentHex = 11; { let n = 0; window.confirmStyled = async () => (++n === 1); }   /* yes to arrive, no to the Chronicle jump */
        await arriveAtDestination(); out.h1end = !char.journey.active;
        window.confirmStyled = oC;
        window._p7step = 'H2';
        // H2 + L10 — one Leader Focus a round, none while unconscious, and it is in the roll history.
        char.endCur = Math.max(5, parseInt(char.endCur) || 0);
        char.battle = Object.assign(char.battle || {}, { active: true, foeMight: 0, foeResistance: 9, foeResMax: 9, archfoe: 'none', advantages: [], complications: [], leaderFocus: 'fight', bandStance: 'balanced', focusBonus: 0, round: 3, focusRound: 0, log: [], cutOff: false });
        const hist0 = history.length;
        await resolveLeaderFocus(); await resolveLeaderFocus(); await resolveLeaderFocus();
        out.h2once = history.length === hist0 + 1 && /Leader Focus/.test((history[0] || {}).label || '');
        char.battle.round = 4; char.endCur = 0;
        const hist1 = history.length; await resolveLeaderFocus(); out.h2down = history.length === hist1;
        char.endCur = 10; char.battle.active = false; char.battle.focusRound = 0;
        window._p7step = 'M1';
        // M1 — no Flee on the foes' turn.
        char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.encounter.active = true; char.encounter.turn = 'foes';
        char.encounter.foes = [foe('m1')]; saveCharacter();
        let asked = false; window.showModal = async () => { asked = true; return null; };
        await flyYouFools(); out.m1 = !asked;
        window.showModal = oM;
        window._p7step = 'Q4';
        // Q4 — a lone hero in Rearward is out of a melee foe's reach; a foe with a bow shoots.
        char.stance = 'rearward'; const end0 = parseInt(char.endCur);
        await foeAttackHero('m1', 0); out.q4melee = parseInt(char.endCur) === end0 && /cannot reach/.test(_encResults.m1 || '');
        char.encounter.turn = 'foes'; char.encounter.foes = [foe('m2', { name: 'bow', dice: 2, dmg: 4, inj: 14 })];
        let rolled = false; window._doInlineRoll = () => { rolled = true; return { total: 0, outcome: 'FAIL', icons: 0, featValue: 1, featSpecial: null, featLabel: '1', dice: [] }; };   /* a miss: no wound, no dialog */
        await foeAttackHero('m2', 0); out.q4bow = rolled;
        window._doInlineRoll = oI; char.stance = 'open';
        window._p7step = 'M4';
        // M4 — the board waits for a Pierce after a hit with ✦ to spare.
        char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.encounter.active = true; char.encounter.turn = 'hero';
        char.encounter.foes = [foe('p1')]; char.encounter.foes[0].endMax = 40; char.encounter.foes[0].endCur = 40;
        char.weapons = [{ name: 'Sword', dmg: 4, inj: '16', load: 2, prof: 'Swords' }]; char.profs = Object.assign(char.profs || {}, { Swords: 2 }); char.encounter.weaponIdx = 0;
        saveCharacter();
        window._doInlineRoll = (d, fav, tn, l, o) => (o && o.foe) ? oI(d, fav, tn, l, o) : ({ total: 25, outcome: 'SUCCESS', icons: 2, featValue: 5, featSpecial: null, featLabel: '5', dice: [] });
        await boardAttack('p1');
        window._doInlineRoll = oI;
        out.m4wait = !!_encPierceState.p1 && !char.encounter.foes[0].acted && encTurn() === 'foes';
        const ft = _encPierceState.p1 && _encPierceState.p1.feat; boardSpecial('p1', 'pierce');
        out.m4pierce = !_encPierceState.p1 || _encPierceState.p1.feat > ft;
        char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter();
        window._p7step = 'M2';
        // M2 — a Moderate Injury closes when a day passes; never on a Dying hero.
        char.wounded = true; char.injuryKind = 'moderate'; char.dying = false; char.injury = 'Moderate'; advanceDays(1);
        out.m2 = !char.wounded;
        window._p7step = 'M3';
        // M3 — Thing of Terror is put in front of the player at round 1.
        char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.encounter.active = true;
        char.encounter.foes = [Object.assign(foe('t1'), { name: 'Nameless Thing', fell: 'Thing of Terror: ' + NAMELESS_FELL.eye[1] })];
        said = []; await _encRoundFellPrompt(1); const td = _fellTerrorDue(); out.m3 = said.some(x => /Thing of Terror/.test(x)) || _playFeed.slice(-3).some(f => /Thing of Terror/.test(f.text)) || !!(td && td.ab.name === 'Thing of Terror' && td.ab.kind === 'Dread' && td.ab.n === 3);
        char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter();
        window._p7step = 'M5';
        // M5 — a Dying hero cannot rest death off in a Moria phase.
        const wasM = char.moriaMode; char.moriaMode = true; char.culture = char.culture || 'Bardings';
        char.endCur = 0; char.dying = true; char.wounded = true; char.injuryKind = 'severe'; char.injuryDays = 10; char.moriaFpRest = '';
        await moriaFP('brief'); out.m5 = parseInt(char.endCur) === 0 && char.wounded && char.dying;
        mendWound(); char.endCur = parseInt(char.endMax) || 20; char.moriaMode = wasM;
        window._p7step = 'M6';
        // M6 — leaving a page closes the roll drawer.
        openRollDrawer(); const op = document.getElementById('roll-drawer').classList.contains('open');
        openNavGroup('play'); out.m6 = op && !document.getElementById('roll-drawer').classList.contains('open');
        window._p7step = 'M7';
        // M7 — a table journey's days reach a player's calendar.
        const oG = window.tableIsGm; window.tableIsGm = () => false; const d0 = parseInt(char.dayCount) || 1;
        Table.state.journey = { id: 777, daysElapsed: 3 }; delete char._tjDays; _tjSyncDays();
        Table.state.journey = { id: 777, daysElapsed: 5 }; _tjSyncDays();
        out.m7 = (parseInt(char.dayCount) || 1) === d0 + 5; Table.state.journey = {}; window.tableIsGm = oG;
        window._p7step = 'L18';
        // L18 · L20 · L2
        const sg = sagaState(); const st0 = sg.step;
        sg.step = 'fellowship'; sg.fpTaken = true; out.l18 = !_playStepChoices().some(c => /playFellowship/.test(c.fn));
        sg.fpTaken = false; out.l18b = _playStepChoices().some(c => /playFellowship/.test(c.fn));
        sg.step = 'location'; out.l20 = _playStepChoices().some(c => c.fn === 'playSetOut()');
        sg.step = 'haven'; char.journey = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.journey));
        window.promptStyled = async () => homePlaceName(); window.showModal = async () => null; said = [];
        await playSetOut(); out.l2 = !char.journey.active && said.some(x => /already/.test(x));
        sg.step = st0;
      } catch (e) { out.err = String(e && e.message || e); }
      window.alertStyled = oA; window.confirmStyled = oC; window.showModal = oM; window._doInlineRoll = oI; window.promptStyled = oP; window.alert = oAl;
      saveCharacter();
      return out;`), new Promise(r => setTimeout(() => r(null), 90000))]) || { err: 'hung at ' + await page.evaluate(() => window._p7step).catch(() => '?') };
    const p7k = (k) => !p7.err && p7[k] === true;
    checks.push({ ok: p7k('h1peril') && p7k('h1road') && p7k('h1end'), msg: `playtest 7 H1: Arrive refuses inside a perilous area and with road still ahead; at the end it arrives (${JSON.stringify(p7)})` });
    checks.push({ ok: p7k('h2once') && p7k('h2down'), msg: 'playtest 7 H2 + L10: one Leader Focus a round, none while unconscious, and it goes into the roll history' });
    checks.push({ ok: p7k('m1'), msg: 'playtest 7 M1: Flee is not offered on the foes\' turn' });
    checks.push({ ok: p7k('q4melee') && p7k('q4bow'), msg: 'rule (Core Rules, More Enemies than Heroes): a hero in Rearward cannot be engaged — a melee foe cannot strike, a foe with a bow shoots' });
    checks.push({ ok: p7k('m4wait') && p7k('m4pierce'), msg: 'playtest 7 M4: on the battle board a hit with ✦ to spare waits for a Pierce before the foes strike' });
    checks.push({ ok: p7k('m2'), msg: 'playtest 7 M2: a Moderate Injury closes once a day has passed' });
    checks.push({ ok: p7k('m3'), msg: 'playtest 7 M3: a Nameless Thing\'s Thing of Terror is announced at the start of round 1' });
    checks.push({ ok: p7k('m5'), msg: 'playtest 7 M5: a Dying hero cannot rest death off in a Moria Fellowship Phase' });
    checks.push({ ok: p7k('m6'), msg: 'playtest 7 M6: leaving a page closes the dice result drawer' });
    checks.push({ ok: p7k('m7'), msg: 'playtest 7 M7: a table journey\'s days move a player\'s own calendar' });
    checks.push({ ok: p7k('l18') && p7k('l18b') && p7k('l20') && p7k('l2'), msg: 'playtest 7 L18/L20/L2: no second Fellowship Phase offer, a way on from a location, and no road to where you already are' });

    // Core Rules, Special Damage (the owner's photo of the page): every ✦ on a hit buys Heavy Blow,
    // Fend Off, Pierce or Shield Thrust, and the effects reach the foe's next attack.
    const sd = await Promise.race([safe(`
      const oI = window._doInlineRoll; const out = {};
      try {
        char.strRating = 5; char.parry = 14; char.shieldBase = 2; char.shieldTotal = 2; char.stance = 'open'; char.endCur = Math.max(20, parseInt(char.endCur) || 0);
        char.weapons = [{ name: 'Sword', dmg: 5, inj: '16', load: 2, prof: 'Swords', grip: '1h' }];
        char.profs = Object.assign(char.profs || {}, { Swords: 2 });
        char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.encounter.active = true; char.encounter.turn = 'hero'; char.encounter.weaponIdx = 0;
        char.encounter.foes = [{ id: 'sd1', name: 'Orc', endMax: 40, endCur: 40, parry: 1, armour: 1, might: 1, hateMax: 3, hateCur: 3, atkTN: 13, attributeLevel: 3,
          attacks: [{ name: 'scimitar', dice: 3, dmg: 4, inj: 14 }], fell: '', engaged: true, wounded: false, slain: false }];
        saveCharacter();
        window._doInlineRoll = (d, fav, tn, l, o) => (o && o.foe) ? oI(d, fav, tn, l, o) : ({ total: 25, outcome: 'SUCCESS', icons: 3, featValue: 5, featSpecial: null, featLabel: '5', dice: [] });
        await heroAttackFoe('sd1');
        window._doInlineRoll = oI;
        out.kinds = encSpecialOptions('sd1').map(o => o.kind).join(',');
        const f = getFoe('sd1'); const e0 = f.endCur;
        encSpecial('sd1', 'heavy'); out.heavy = e0 - f.endCur;
        encSpecial('sd1', 'fend'); out.fend = (char.fendOff || {}).bonus;
        encSpecial('sd1', 'thrust'); out.thrust = f.thrustRound === (parseInt(enc().round) || 1);
        out.spent = !_encPierceState.sd1;
        let seen = null; window._doInlineRoll = (d, fav, tn, l, o) => { if (o && o.foe) seen = { d, tn }; return { total: 0, outcome: 'FAIL', icons: 0, featValue: 1, featSpecial: null, featLabel: '1', dice: [] }; };
        await foeAttackHero('sd1', 0); out.foe = seen;
        window._doInlineRoll = oI;
        // Strength no greater than the foe's Attribute Level: no Shield Thrust.
        char.strRating = 3; char.encounter.turn = 'hero'; char.encounter.round = 2; f.acted = false; f.thrustRound = null; saveCharacter();
        window._doInlineRoll = (d, fav, tn, l, o) => (o && o.foe) ? oI(d, fav, tn, l, o) : ({ total: 25, outcome: 'SUCCESS', icons: 1, featValue: 5, featSpecial: null, featLabel: '5', dice: [] });
        await heroAttackFoe('sd1');
        out.kinds2 = encSpecialOptions('sd1').map(o => o.kind).join(',');
      } catch (e) { out.err = String(e && e.message || e); }
      window._doInlineRoll = oI;
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.fendOff = null; saveCharacter();
      return out;`), new Promise(r => setTimeout(() => r({ err: 'hung' }), 60000))]);
    checks.push({ ok: !sd.err && sd.kinds === 'heavy,fend,thrust,pierce' && sd.heavy === 5 && sd.fend === 2 && sd.thrust === true && sd.spent
      && sd.foe && sd.foe.tn === 14 + 2 + 2 && sd.foe.d === 2 && !/thrust/.test(sd.kinds2 || 'thrust'),
      msg: `Core Rules, Special Damage: a ✦ buys Heavy Blow (+Strength), Fend Off (Parry +2 with a sword), Pierce or Shield Thrust (the foe −1d, only when Strength beats its Attribute Level), and the foe's attack feels them (${JSON.stringify(sd)})` });

    // ---- Playtest 7 leftovers: L6, L13, L16, L19 and the council Ill-Fortune offer ----
    const p8 = await Promise.race([safe(reset + `
      const out = {}; window._p8step = 'start';
      const oP = window.promptStyled, oI = window._doInlineRoll, oA = window.alertStyled;
      const closeAll = () => document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      try {
        // L6a: a journey event's roll on Play writes one journal line for the result, not two.
        window._p8step = 'l6event';
        char.journey = { active: true, origin: 'Bree', destination: 'Rivendell', totalHexes: 9, currentHex: 3, daysElapsed: 3, events: [], region: 'wild', season: 'spring',
          pendingEventRoll: { skill: 'Awareness', eventName: 'Ill Choices', eventKey: 'illchoices' } };
        saveCharacter();
        let n0 = journal.entries.length;
        await playEventRoll();
        out.l6event = journal.entries.length - n0;
        // L6b: Fortune on Play: one line.
        window._p8step = 'l6fortune';
        char.saga.fortuneOffer = 'rune'; saveCharacter();
        n0 = journal.entries.length; playFortune(true); out.l6fortune = journal.entries.length - n0;
        // L6c: a board blow and the foe's blow: one line each.
        window._p8step = 'l6board';
        char.journey = { active: false };
        char.encounter = { active: true, round: 1, turn: 'hero', weaponIdx: 0, adv: {}, foes: [{ id: 'p8f', name: 'Orc Soldier', source: 't', endMax: 30, endCur: 30, might: 1, hateMax: 3, hateCur: 3, parry: 1, armour: 2, atkTN: 13,
          attacks: [{ name: 'Blade', dice: 2, dmg: 3, inj: 14, special: '' }], engaged: true, wounded: false, slain: false }] };
        saveCharacter();
        window._doInlineRoll = () => ({ featValue: 1, featSpecial: null, featLabel: '1', total: 2, icons: 0, outcome: 'FAIL', dice: [1] });
        n0 = journal.entries.length;
        await boardAttack('p8f');
        out.l6board = journal.entries.slice(n0).filter(e => e.source !== 'manual' && !/^(A fight|The fight)/.test(e.text)).length;
        window._doInlineRoll = oI;
        char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} }; saveCharacter();
        // L6d: "Adventure N begins" is written once.
        window._p8step = 'l6adv';
        window.promptStyled = async () => 'A letter from Rivendell';
        char.saga.step = 'fellowship'; saveCharacter();
        await playNextAdventure();
        out.l6adv = journal.entries.filter(e => /Adventure \\d+ begins/.test(e.text)).length;
        window.promptStyled = oP;
        // L13: a long place name is shortened at a word; a map alias leaves the journey's name.
        window._p8step = 'l13';
        const rm = routeMap(1, 4, null, 'Dimrill Dale', 'the Bridge of Khazad-dûm', 'road', {});
        const rm2 = routeMap(1, 4, null, 'Bree', 'The Ruined Watchtower of the Old North Road', 'road', {});
        out.l13route = /Bridge of Khazad-dûm</.test(rm) && !/Khazad-d</.test(rm);
        const full = 'Ruined Watchtower of the Old North Road';
        const lab2 = ((rm2.match(/class="rm-place" text-anchor="end">([^<]*)</) || [])[1] || '');
        const stem = lab2.replace(/…$/, '');
        out.l13cut = lab2.endsWith('…') && stem.length > 8 && full.startsWith(stem) && full[stem.length] === ' ';
        MapPick.fromName = 'Bree'; MapPick.toName = 'Weathertop (Amon Sûl)';
        MapPick.result = { hexes: 5, hard: 0, destPeril: 0, lands: 'BBWWW', path: [[1, 1], [1, 2]] };
        useMapRoute();
        out.l13alias = document.getElementById('j-destination').value === 'Weathertop';
        window._jPendingRoute = null; MapPick.result = null;
        const card = document.createElement('div');
        card.innerHTML = journeyEventCard({ ev: { name: 'Short Cut', peril: true, detail: '', skill: 'Explore', fatigue: 1 } });
        out.l13peril = /Perilous area:\\s+Short Cut/.test(card.textContent);
        // L16: a hero's line at the table has no "You", and an attack that left a line is not doubled.
        window._p8step = 'l16';
        const posted = [];
        const oTA = window.tableActive, oRef = Table._ref, oCF = window._tblCallForMe, oFA = window.foeAttackHero, oToast = window.showToast;
        const oCalls = Table.calls, oFeed = Table.feed;
        try {
          window.tableActive = () => true;
          Table._ref = () => ({ push: e => { posted.push(e); return Promise.resolve(); } });
          Table.calls = { c1: { kind: 'foe-attack', skill: 'Warg', who: 'me', foeId: 'x', attackIdx: 0 } }; Table.feed = [];
          window._tblCallForMe = () => true;
          window.showToast = () => {};
          window.foeAttackHero = async () => { tablePostLine('You · Sword at Warg · 14 vs 15: miss'); };
          try { localStorage.removeItem(HANDOUT_DONE_KEY); } catch (e) {}
          await _tcRunFoeAttacks();
        } finally {
          window.tableActive = oTA; Table._ref = oRef; window._tblCallForMe = oCF; window.foeAttackHero = oFA; window.showToast = oToast;
          Table.calls = oCalls; Table.feed = oFeed; Table._posted = {};
        }
        out.l16 = posted.length === 1 && /^Sword at Warg/.test(posted[0].text);
        // L19: an orc-band met in the story: choose the War Party that fits it.
        window._p8step = 'l19';
        char.battle = Object.assign(char.battle || {}, { active: false });
        prepBandBattle({ leader: 'Orc-chieftain', tally: { '2 Orc Soldiers': 4 }, n: 4, surprise: false }, 'chamber');
        const bs = document.getElementById('b-band-scale');
        out.l19offer = !!bs && !bs.hidden && bs.querySelectorAll('[data-bot="wp-scale"]').length === 4 && /9 foes/.test(bs.textContent);
        pickWarParty(2);
        out.l19pick = document.getElementById('b-scale').value === 'Warband' && document.getElementById('b-resistance').value === '9';
        char.battle.fromBand = null; saveCharacter(); renderBattle();
        out.l19gone = bs.hidden === true;
        if (typeof closeTool === 'function') closeTool();
        // The council Ill-Fortune offer shows during the council, not after it.
        window._p8step = 'council';
        if (typeof openNavGroup === 'function') openNavGroup('play');
        char.saga.step = 'location'; saveCharacter();
        playOpenScene('council');
        char.saga.fortuneOffer = 'eye'; saveCharacter(); renderPlay();
        const fb = document.querySelector('#panel-play .fortune-banner');
        out.council = !!fb && fb.checkVisibility() && window._playSceneKind === 'council';
        char.saga.fortuneOffer = null; playEndScene(); closeAll();
        // L6e: a quick roll made while ▶ Play is open: one line (Play's note), not two.
        window._p8step = 'l6dice';
        if (typeof openNavGroup === 'function') openNavGroup('play');
        n0 = journal.entries.length;
        await rollDice('Awareness');
        out.l6dice = journal.entries.length - n0;
        if (typeof closeRollDrawer === 'function') closeRollDrawer();
        closeAll();
      } catch (e) { out.err = String(e && e.message || e); }
      window.promptStyled = oP; window._doInlineRoll = oI; window.alertStyled = oA;
      char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} }; saveCharacter();
      return out;`), new Promise(r => setTimeout(() => r(null), 90000))]) || { err: 'hung at ' + await page.evaluate(() => window._p8step).catch(() => '?') };
    const p8k = (k, v) => !p8.err && (v === undefined ? p8[k] === true : p8[k] === v);
    checks.push({ ok: p8k('l6event', 1) && p8k('l6fortune', 1) && p8k('l6board', 2) && p8k('l6adv', 1) && p8k('l6dice', 1), msg: `playtest 7 L6: the journal writes a journey roll, a Fortune, each blow and a new adventure once (${JSON.stringify(p8)})` });
    checks.push({ ok: p8k('l13route') && p8k('l13cut') && p8k('l13alias') && p8k('l13peril'), msg: 'playtest 7 L13: route labels shortened at a word, no alias in a mapped journey, the peril tag read apart from the event' });
    checks.push({ ok: p8k('l16'), msg: 'playtest 7 L16: the table feed has no "You" after the name and no second "faced" line' });
    checks.push({ ok: p8k('l19offer') && p8k('l19pick') && p8k('l19gone'), msg: 'playtest 7 L19: a Battle against a known orc-band offers the War Party sizes to choose from' });
    checks.push({ ok: p8k('council'), msg: 'playtest 7 L4: an Eye in a council offers Ill-Fortune during the council' });

    // ---- The owner's three decisions (2026-12-09): knock-back, Balin in Moria, roads ----
    const dz = await Promise.race([safe(reset + `
      const out = {}; window._dzstep = 'knock';
      const oM = window.showModal, oI = window._doInlineRoll, oC = window.confirmStyled;
      try {
        // Knocked back: halve the loss (rounding up), once a round, and the next turn goes on finding your feet.
        char.stance = 'open'; char.endCur = 20; char.endMax = Math.max(20, char.endMax || 20); char.knockBack = null; char.dying = false;
        char.encounter = { active: true, round: 1, turn: 'foes', weaponIdx: 0, adv: {}, foes: [
          { id: 'kz1', name: 'Orc', endMax: 30, endCur: 30, parry: 1, armour: 1, might: 1, hateMax: 3, hateCur: 3, atkTN: 13, attacks: [{ name: 'Blade', dice: 2, dmg: 6, inj: 0 }], engaged: true, slain: false },
          { id: 'kz2', name: 'Orc two', endMax: 30, endCur: 30, parry: 1, armour: 1, might: 1, hateMax: 3, hateCur: 3, atkTN: 13, attacks: [{ name: 'Blade', dice: 2, dmg: 6, inj: 0 }], engaged: true, slain: false }] };
        saveCharacter();
        window._knockOff = false;
        let asked = 0;
        window.showModal = async (o) => { if (/hits you/.test(o.title || '')) { asked++; return 'knock'; } return null; };
        window._doInlineRoll = (d, fav, tn, l, o) => ({ featValue: 5, featSpecial: null, featLabel: '5', total: 30, icons: 0, outcome: 'SUCCESS', dice: [6, 6] });
        await foeAttackHero('kz1', 0);
        out.half = char.endCur === 20 - 3;
        await foeAttackHero('kz2', 0);
        out.once = asked === 1 && char.endCur === 17 - 6;
        out.lost = enc().turn === 'foes' && enc().round === 2 && char.knockBack && char.knockBack.spent === true;
        // Declined: the full blow.
        window._dzstep = 'take';
        char.knockBack = null; char.endCur = 20; enc().turn = 'foes'; enc().round = 5; enc().foes.forEach(f => { f.acted = false; }); saveCharacter();
        window.showModal = async (o) => /hits you/.test(o.title || '') ? 'take' : null;
        await foeAttackHero('kz1', 0);
        out.take = char.endCur === 14;
        // A blow of 1 asks nothing (halving changes nothing).
        let asked1 = 0; char.knockBack = null; enc().foes[0].attacks[0].dmg = 1;
        window.showModal = async (o) => { if (/hits you/.test(o.title || '')) asked1++; return 'knock'; };
        await foeAttackHero('kz1', 0);
        out.small = asked1 === 0;
        window._doInlineRoll = oI; window.showModal = oM; window._knockOff = true;
        char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} }; char.knockBack = null; char.endCur = char.endMax; saveCharacter();
        // At a table, the next turn shows "Find my feet".
        window._dzstep = 'table';
        const oTA = window.tableActive, oPh = window._tblPhase, oNow = window.tableTurnNow, oOrd = window._tcOrderHtml, oFoes = window._tcFoesHtml, oFid = window.tableFightId;
        try {
          window.tableActive = () => true; window._tblPhase = () => 'combat'; window.tableTurnNow = () => ({ uid: Sync.uid });
          window._tcOrderHtml = () => ''; window._tcFoesHtml = () => ''; window.tableFightId = () => 'fz';
          char.encounter = { active: true, round: 3, foes: [], weaponIdx: 0, adv: {} };
          char.knockBack = { round: 2, spent: false, fight: 'fz' };
          out.table = /Find my feet/.test(_tblCombatPlayerHtml());
          char.knockBack = { round: 2, spent: false, fight: 'old' };
          out.tableOld = !/Find my feet/.test(_tblCombatPlayerHtml());
        } finally {
          window.tableActive = oTA; window._tblPhase = oPh; window.tableTurnNow = oNow; window._tcOrderHtml = oOrd; window._tcFoesHtml = oFoes; window.tableFightId = oFid;
          char.knockBack = null; char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} }; saveCharacter();
        }
        // Ready-made Balin in Moria leads the expedition: no Patron, no Balin bonus, his own missions.
        window._dzstep = 'balin';
        const bi = PREGENS.findIndex(p => /^Balin/.test(p.name));
        loadPregen(bi); document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        window.confirmStyled = async () => true;
        const hasTiC = hasVirtue('Three is Company') ? 1 : 0;
        await toggleMoriaMode();
        out.balinPatron = char.patron === '' && char.fellowshipRating === 3 + hasTiC && isBalinHimself();
        char.saga = Object.assign(char.saga || {}, { started: true, step: 'haven' }); char.mission = Object.assign(char.mission || {}, { objective: 'Find the lost forge' }); saveCharacter();
        const sit = _playSituation();
        out.balinWords = /Your mission/.test(sit.text || '') && !/Balin's mission/.test(sit.text || '');
        await toggleMoriaMode();
        window.confirmStyled = oC;
        // Roads: "along a road, the Player-hero gains (1d)".
      } catch (e) { out.err = String(e && e.message || e); }
      window.showModal = oM; window._doInlineRoll = oI; window.confirmStyled = oC; window._knockOff = true;
      return out;`), new Promise(r => setTimeout(() => r(null), 90000))]) || { err: 'hung at ' + await page.evaluate(() => window._dzstep).catch(() => '?') };
    const road = await Promise.race([safe(reset + `
      const out = {}; const oM = window.showModal, oI = window._doInlineRoll;
      try {
        const sk = _heroSkill('Awareness');
        let dice = null; window._doInlineRoll = (d) => { dice = d; return { featValue: 5, featSpecial: null, featLabel: '5', total: 20, icons: 0, outcome: 'SUCCESS', dice: [] }; };
        const arm = (road) => { char.journey = { active: true, destination: 'Bree', totalHexes: 6, currentHex: 2, hardTerrainHexes: 0, road, events: [], region: 'Wild',
          pendingEventRoll: { skill: 'Awareness', eventKey: 'illchoices', eventName: 'Ill Choices', hard: false, road: journeyHexRoad({ road }) } }; saveCharacter(); };
        arm('all'); await rollJourneyEvent(); out.all = dice === sk.rating + 1;
        arm('none'); await rollJourneyEvent(); out.none = dice === sk.rating;
        window._storyHopeOff = false; let asked = 0;
        window.showModal = async (o) => { if (/on the road/i.test(o.message || '')) { asked++; return 'road'; } return null; };
        arm('some'); await rollJourneyEvent(); out.some = dice === sk.rating + 1 && asked === 1;
        window.showModal = async (o) => /Is there a road/.test(o.title || '') ? 'some' : null;
        out.ask = (await _askRoadAlong()) === 'some';
        window._storyHopeOff = true;
        // The Journey tab's road field reaches the journey.
        const r = document.getElementById('j-road'); r.value = 'all';
        document.getElementById('j-totalHexes').value = 5;
        char.journey = { active: false }; saveCharacter();
        await startJourney();
        out.tab = char.journey.road === 'all';
        r.value = 'none';
      } catch (e) { out.err = String(e && e.message || e); }
      window.showModal = oM; window._doInlineRoll = oI; window._storyHopeOff = true;
      char.journey = { active: false }; saveCharacter();
      return out;`), new Promise(r => setTimeout(() => r({ err: 'hung' }), 60000))]);
    const dzk = (o, k) => !o.err && o[k] === true;
    checks.push({ ok: dzk(dz, 'half') && dzk(dz, 'once') && dzk(dz, 'lost') && dzk(dz, 'take') && dzk(dz, 'small'), msg: `Knocked back (Core Rules, Special Damage): half the loss rounding up, once a round, the next turn spent finding your feet; declined is the full blow; a 1-point blow asks nothing (${JSON.stringify(dz)})` });
    checks.push({ ok: dzk(dz, 'table') && dzk(dz, 'tableOld'), msg: 'At a table a knocked-back hero\'s next turn is "Find my feet" (and only in the fight it happened in)' });
    checks.push({ ok: dzk(dz, 'balinPatron') && dzk(dz, 'balinWords'), msg: 'The ready-made Balin leads the Moria expedition: no Patron, Fellowship 3, the mission is his own' });
    checks.push({ ok: dzk(road, 'all') && dzk(road, 'none') && dzk(road, 'some') && dzk(road, 'ask') && dzk(road, 'tab'), msg: `Roads (Core Rules, journey events): +1d along a road — all the way, never, or asked at the roll for part of the way (${JSON.stringify(road)})` });

    // ---- The home screen says what to tap first (2026-12-09, from the owner's phone) ----
    const nx = await safe(`
      const out = {}; const saved = JSON.stringify(char.saga || {}), jr = JSON.stringify(char.journey || {});
      try {
        const s = sagaState(); s.started = true; s.step = 'haven'; s.newsHeard = false; char.journey = { active: false }; saveCharacter();
        openNavGroup('play'); renderPlay();
        const shorts = () => [...document.querySelectorAll('#play-body .ccard .c-short')].map(e => e.textContent);
        const hint = () => (document.querySelector('#play-body .play-next') || {}).textContent || '';
        out.names = shorts().includes('Hear the news') && shorts().includes('Yes or no?') && !shorts().includes('Ask') && !shorts().includes('Ask around');
        out.first = shorts()[0] === 'Hear the news' && /Try this first: Hear the news/.test(hint());
        playAskAround();
        out.after = shorts()[0] === 'Set out' && /Next: Set out/.test(hint());
        s.step = 'location'; s.lookedAt = ''; char.journey = { active: false, destination: 'Bree' }; saveCharacter(); renderPlay();
        out.loc = shorts()[0] === 'Look around' && /Try this first: Look around/.test(hint());
        playLookAround();
        out.locAfter = shorts()[0] === 'Try something' && /Next: Try something/.test(hint());
        s.step = 'journey'; char.journey = { active: true, destination: 'Bree', totalHexes: 4, currentHex: 0 }; saveCharacter(); renderPlay();
        out.noRoad = !document.querySelector('#play-body .play-next');
      } catch (e) { out.err = String(e && e.message || e); }
      char.saga = JSON.parse(saved); char.journey = JSON.parse(jr); saveCharacter(); renderPlay();
      return out;`);
    const nxk = k => !nx.err && nx[k] === true;
    checks.push({ ok: nxk('names'), msg: `Play's cards say what they do: "Hear the news" and "Yes or no?", not two cards called Ask (${JSON.stringify(nx)})` });
    checks.push({ ok: nxk('first') && nxk('after') && nxk('loc') && nxk('locAfter') && nxk('noRoad'), msg: `Play says what to tap first: the news, then Set out; at a new place Look around, then Try something; and no hint on the road (${JSON.stringify(nx)})` });

    // ---- A milestone can be let go; "Welcome back" reads as story (2026-12-10, the owner's phone) ----
    const msw = await safe(`
      const out = {}; const saved = JSON.stringify(char.saga || {}), mode = char.experienceMode, ap = char.advPts, sp = char.skillPts;
      const jr = JSON.stringify(journal.entries);
      try {
        char.experienceMode = 'milestone'; char.milestonesDue = [];
        const s = sagaState(); s.started = true; s.step = 'haven'; s.lastLine = ''; s.errandDone = null;
        offerMilestone("Complete a patron's mission", null);   // the one still offered as a banner (2026-12-26)
        openNavGroup('play'); renderPlay();
        const b = document.querySelector('#play-body .ms-banner');
        out.why = !!b && /You came home with your errand done/.test(b.textContent);
        const skip = b && [...b.querySelectorAll('button')].find(x => /Not this one/.test(x.textContent));
        out.skipBtn = !!skip;
        if (skip) skip.click();
        out.gone = !(char.milestonesDue || []).length && !document.querySelector('#play-body .ms-banner') && char.advPts === ap && char.skillPts === sp;
        // Welcome back: the last story line without its roll or its rule bits.
        _playFeed.length = 0;
        pushBlock('auto', 'note', 'You make good time: 4 stretches in 4 days. (Travel roll 15 vs 15 — success.)', 'play');
        pushBlock('auto', 'note', 'Ill Choices — Lost quarry — follow its tracks. Roll Hunting. +2 Travel Fatigue.', 'play');
        playWelcomeBack();
        const w = (_playFeed[_playFeed.length - 1] || {}).text || '';
        out.clean = /Lost quarry/.test(w) && !/roll \\d+ vs|Roll Hunting|Fatigue/.test(w);
        // The player's own words come first.
        _playFeed.length = 0; pushBlock('prose', 'note', 'I lost the trail in the rain.', 'manual');
        pushBlock('auto', 'note', 'You make camp for the night.', 'play');
        playWelcomeBack();
        out.own = /I lost the trail in the rain/.test((_playFeed[_playFeed.length - 1] || {}).text || '');
      } catch (e) { out.err = String(e && e.message || e); }
      char.saga = JSON.parse(saved); char.experienceMode = mode; char.milestonesDue = []; journal.entries = JSON.parse(jr); _playFeed.length = 0;
      saveCharacter(); renderPlay();
      return out;`);
    const mwk = k => !msw.err && msw[k] === true;
    checks.push({ ok: mwk('why') && mwk('skipBtn') && mwk('gone'), msg: `A milestone says what earned it ("You took up your errand") and can be let go with "Not this one", giving nothing (${JSON.stringify(msw)})` });
    checks.push({ ok: mwk('clean') && mwk('own'), msg: `"Welcome back" quotes your own words first, else the last story line without its roll or rule bits (${JSON.stringify(msw)})` });

    // ---- First-player sweep 2026-12-10: what a newcomer met, fixed ----
    const swB = await safe(`
      const out = {}; const oI = window._doInlineRoll;
      const foe = id => ({ id, name: 'Orc', endMax: 40, endCur: 40, parry: 1, armour: 1, might: 0, hateMax: 2, hateCur: 2, atkTN: 14,
        attacks: [{ name: 'sword', dice: 2, dmg: 4, inj: 14 }], fell: '', engaged: true, wounded: false, slain: false, acted: false });
      try {
        const s = sagaState(); s.started = true; s.step = 'location';
        char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.encounter.active = true; char.encounter.turn = 'hero'; char.encounter.round = 1;
        char.encounter.foes = [foe('sw1')]; char.weapons = [{ name: 'Sword', dmg: 4, inj: '16', load: 2, prof: 'Swords' }];
        char.profs = Object.assign(char.profs || {}, { Swords: 2 }); char.encounter.weaponIdx = 0; char.stance = 'open'; char.endCur = parseInt(char.endMax) || 20;
        saveCharacter(); openNavGroup('play'); renderPlay();
        out.stanceSay = /no bonus and no cost/.test((document.querySelector('#battle-board .bb-st-say') || {}).textContent || '');
        // a hit with one ✦; the foes always miss, so nothing waits on a dialog
        window._doInlineRoll = (d, fav, tn, l, o) => (o && o.foe) ? { total: 0, outcome: 'FAIL', icons: 0, featValue: 1, featSpecial: null, featLabel: '1', dice: [] } : { total: 25, outcome: 'SUCCESS', icons: 1, featValue: 5, featSpecial: null, featLabel: '5', dice: [] };
        await boardAttack('sw1');
        const bb = document.getElementById('battle-board');
        out.head = (bb.querySelector('.bb-round strong') || {}).textContent;
        out.mine = (bb.querySelector('.bb-mine') || {}).textContent || '';
        const heavy = [...bb.querySelectorAll('button')].find(b => /Heavy Blow/.test(b.textContent));
        out.heavy = !!heavy;
        if (heavy) await boardSpecial('sw1', 'heavy');
        const f = char.encounter.foes[0];
        out.after = { turn: encTurn(), round: parseInt(char.encounter.round), acted: f.acted, goOn: !!document.querySelector('#battle-board [data-bot=board-go-on]') };
      } catch (e) { out.err = String(e && e.message || e); }
      window._doInlineRoll = oI; char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter(); renderPlay();
      return out;`);
    checks.push({ ok: !swB.err && swB.stanceSay && swB.head === 'Your blow lands' && /You hit the Orc/.test(swB.mine) && swB.heavy && swB.after && (swB.after.round > 1 || swB.after.turn === 'hero') && !swB.after.goOn,
      msg: `Battle board: says what the stance does, keeps your own blow under you, reads "Your blow lands" while ✦ wait, and spending the last ✦ lets the foes strike without "The fight goes on" (${JSON.stringify(swB)})` });

    // ---- Play session S51/S52: the ✦ choices under the foe, who strikes back, a Pierce that cannot pierce ----
    const s51 = await safe(`
      const out = {}; const oI = window._doInlineRoll;
      try {
        const s = sagaState(); s.started = true; s.step = 'location';
        char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); char.encounter.active = true; char.encounter.turn = 'hero'; char.encounter.round = 1;
        char.encounter.foes = [{ id: 'rc1', name: 'Ruffian Chief', endMax: 40, endCur: 40, parry: 1, armour: 1, might: 0, hateMax: 2, hateCur: 2, atkTN: 14,
          attacks: [{ name: 'sword', dice: 2, dmg: 4, inj: 14 }], fell: '', engaged: true, wounded: false, slain: false, acted: false }];
        char.weapons = [{ name: 'Sword', dmg: 4, inj: '16', load: 2, prof: 'Swords' }]; char.profs = Object.assign(char.profs || {}, { Swords: 2 });
        char.encounter.weaponIdx = 0; char.stance = 'open'; char.endCur = parseInt(char.endMax) || 20;
        saveCharacter(); openNavGroup('play'); renderPlay();
        window._doInlineRoll = (d, fav, tn, l, o) => (o && o.foe) ? { total: 0, outcome: 'FAIL', icons: 0, featValue: 1, featSpecial: null, featLabel: '1', dice: [] } : { total: 25, outcome: 'SUCCESS', icons: 1, featValue: 5, featSpecial: null, featLabel: '5', dice: [] };
        await boardAttack('rc1');
        const bb = document.getElementById('battle-board'), kids = [...bb.children];
        const sp = bb.querySelector('.bb-spend');
        out.under = !!sp && kids.indexOf(sp) === kids.indexOf(bb.querySelector('.bb-foes')) + 1;
        out.back = (bb.querySelector('.bb-spend .bb-back') || {}).textContent || '';
        const btns = sp ? [...sp.querySelectorAll('[data-bot="special"]')].map(b => b.textContent) : [];
        out.pierce = btns.find(t => /^Pierce/.test(t)) || ''; out.pierceLast = /^Pierce/.test(btns[btns.length - 1] || '');
        out.done = !!(sp && sp.querySelector('[data-bot="board-go-on"]'));
      } catch (e) { out.err = String(e && e.message || e); }
      window._doInlineRoll = oI; char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter(); renderPlay();
      return out;`);
    checks.push({ ok: !s51.err && s51.under && /The Ruffian Chief strikes back after you choose/.test(s51.back) && /no Piercing Blow — it needs 10/.test(s51.pierce) && s51.pierceLast && s51.done,
      msg: `Battle board: the ✦ choices sit right under the foe and say who strikes back after you choose; a Pierce that cannot reach a Piercing Blow says so and comes last (${JSON.stringify(s51)})` });

    const swC = await safe(`
      const out = {};
      try {
        const s = sagaState(); s.started = true; s.step = 'location';
        char.council = { active: true, topic: '(no topic set)', resistance: 3, attitude: 'open', introRolled: false, timeLimit: 0, attemptsUsed: 0, successesScored: 0, rolls: [], outcome: null };
        saveCharacter(); playOpenScene('council'); renderPlay();
        const sb = () => document.getElementById('scene-board');
        out.title = (sb().querySelector('.sb-title') || {}).textContent;
        out.pending = !!sb().querySelector('.sb-pending');
        char.council.introRolled = true; char.council.timeLimit = 4;
        char.council.rolls = [{ skill: 'Riddle', success: true, intro: true, detail: 'total 15 vs Wits TN 12 · Time Limit set to 4' }];
        renderSceneBoard();
        out.last = (sb().querySelector('.sb-last') || {}).textContent || '';
        char.council.successesScored = 3; char.council.attemptsUsed = 4; renderCouncil();
        const cc = document.getElementById('c-cancel-btn'); out.cancelHidden = !!cc && cc.hidden;
        out.done = /Done — you won them over/.test(document.getElementById('c-end-options').textContent);
        finalizeCouncil('success');
        out.note = _playFeed.map(f => f.text).join(' | ');
      } catch (e) { out.err = String(e && e.message || e); }
      char.council = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.council || {})); sagaState().scene = null; saveCharacter(); renderPlay();
      return out;`);
    checks.push({ ok: !swC.err && swC.title === 'Winning someone over' && swC.pending && /good opening/.test(swC.last) && swC.cancelHidden && swC.done && /council ends/.test(swC.note) && !/no topic set/.test(swC.note),
      msg: `Council: a blank topic reads "Winning someone over" (never "(no topic set)"), the board shows its time and its last roll, and once decided it offers "Done" with no "Cancel Council" (${JSON.stringify(swC)})` });

    const swS = await safe(`
      const out = {};
      try {
        const s = sagaState(); s.started = true; s.step = 'haven'; s.scene = null; char.experienceMode = 'milestone';
        _playFeed.length = 0; window._beatSeen = 0;
        playSay('The Oracle gives three words: <strong>Strengthen · Wondrous · Peace</strong>.');
        offerMilestone('Accept a mission from a patron', null); renderPlay();   // the rumour is read now
        claimMilestone(0);
        out.shown = (document.querySelector('#play-body .play-feed') || {}).innerText || '';   // what is on screen, not hidden old beats
        const keepFeed = _playFeed.slice(); _playFeed.length = 0; playWelcomeBack(); out.recap = (_playFeed.find(f => /Welcome back/.test(f.text)) || {}).text || 'none'; _playFeed.length = 0; keepFeed.forEach(f => _playFeed.push(f));
        // a waiting beat: "Read on", and the next-step hint hides with the cards
        playSay('One.'); playSay('Two.'); window._beatSeen = _playFeedN - 2; renderPlay();
        out.readOn = /Read on/.test((document.querySelector('.beat-next') || {}).textContent || '');
        const hint = document.querySelector('#play-body .play-next');
        out.hintHidden = !hint || getComputedStyle(hint).display === 'none';
        // a board's lines are not replayed as beats afterwards
        char.council = { active: true, topic: 'x', resistance: 3, attitude: 'open', introRolled: false, timeLimit: 0, attemptsUsed: 0, successesScored: 0, rolls: [], outcome: null };
        playOpenScene('council'); playSay('A line told on the council board.'); renderPlay();
        char.council = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.council || {})); s.scene = null; renderPlay();
        out.noWait = !document.querySelector('.story-beat.waiting');
      } catch (e) { out.err = String(e && e.message || e); }
      char.milestonesDue = []; sagaState().scene = null; _playFeed.length = 0; saveCharacter(); renderPlay();
      return out;`);
    checks.push({ ok: !swS.err && /Strengthen/.test(swS.shown) && /Milestone:/.test(swS.shown) && /Strengthen/.test(swS.recap) && !/Milestone/.test(swS.recap) && swS.readOn && swS.hintHidden && swS.noWait,
      msg: `Story: claiming a milestone keeps what you were just told on screen; a waiting beat says "Read on" and hides the next-step hint; a council's lines are not replayed as beats after it (${JSON.stringify(swS)})` });

    const swR = await safe(`
      const out = {}; const oM = window.showModal;
      try {
        const s = sagaState(); s.started = true; s.step = 'haven'; s.scene = null; char.journey = Object.assign({}, char.journey, { active: false });
        char.moriaMode = false; char.safeHaven = 'Hobbiton';
        const seen = []; let n = 0;
        window.showModal = async o => { seen.push(o); n++; return n === 1 ? 'Bree' : null; };
        await playSetOut();
        out.chips = (String(seen[0] && seen[0].message).match(/data-bot="place-chip"/g) || []).length;
        out.byMap = ((seen[1] && seen[1].buttons) || []).map(b => b.label).find(l => /By the map/.test(l)) || '';
      } catch (e) { out.err = String(e && e.message || e); }
      window.showModal = oM; return out;`);
    checks.push({ ok: !swR.err && swR.chips >= 3 && /By the map — \d+ stretches/.test(swR.byMap),
      msg: `Setting out offers towns near home to pick, and a place on the map gets its distance ("By the map — N stretches") (${JSON.stringify(swR)})` });

    const swA = await safe(`
      const out = {}; const oI = window._doInlineRoll;
      try {
        const s = sagaState(); s.started = true; s.step = 'journey'; s.scene = null;
        char.fatigue = 0;
        char.journey = Object.assign(JSON.parse(JSON.stringify(DEFAULT_CHARACTER.journey)), { active: true, destination: 'Bree', origin: 'Hobbiton', totalHexes: 4, currentHex: 4, travelFatigue: 5, events: [] });
        window._doInlineRoll = () => ({ total: 15, outcome: 'SUCCESS', icons: 0, featValue: 8, featSpecial: null, featLabel: '8', dice: [] });
        _playFeed.length = 0;
        await playArrive();
        out.text = _playFeed.map(f => _playPlainText(f.text)).join(' | ');
        out.fat = char.fatigue;
      } catch (e) { out.err = String(e && e.message || e); }
      window._doInlineRoll = oI; char.fatigue = 0; _playFeed.length = 0; saveCharacter(); renderPlay();
      return out;`);
    checks.push({ ok: !swA.err && /5 Travel Fatigue/.test(swA.text) && /shed 1/.test(swA.text) && /\+4 Fatigue/.test(swA.text) && swA.fat === 4,
      msg: `Arriving says how the road's Fatigue became what you carry (5 on the road, the arrival roll shed 1, +4) (${JSON.stringify(swA)})` });

    const swH = await safe(`
      const out = {};
      try {
        char.fatigue = 3; render(); openNavGroup('hero');
        const sheet = document.getElementById('hero-sheet');
        out.dots = [...sheet.querySelectorAll('.hp-dot')].map(d => d.textContent);
        out.fat = /3\\s*Fatigue/.test((sheet.querySelector('.hp-vit') || {}).textContent || '');
      } catch (e) { out.err = String(e && e.message || e); }
      char.fatigue = 0; render(); openNavGroup('play');
      return out;`);
    checks.push({ ok: !swH.err && swH.dots.join() === 'You,Skills,Arms,Traits' && swH.fat,
      msg: `Hero pages: one "Gear" only (the page is "Arms"), and the You page shows the Fatigue you carry (${JSON.stringify(swH)})` });

    const swF = await safe(`
      const out = {}; const oT = window.showToast; let toast = '';
      try {
        window.showToast = m => { toast += String(m); };
        char.shadow = 0; char.fatigue = 2;
        openFPWizard(true); fpState.phaseType = 'ordinary'; fpRenderStep2();
        out.asked = getComputedStyle(document.getElementById('fp-shadow-block')).display !== 'none';
        out.noShadowNote = getComputedStyle(document.getElementById('fp-no-shadow')).display !== 'none';
        out.fatNote = /Fatigue 2 → 0/.test(document.getElementById('fp-hope-recovery').textContent);
        fpApplyRecovery(); out.toast = toast;
        out.steps = [...document.querySelectorAll('#scene-board .sb-steps li, .sb-steps li')].length;
        char.fpModeActive = true; openSpendXP('skill'); out.xor = /XOR/.test(document.getElementById('spend-xp-overlay').textContent);
        document.getElementById('spend-xp-overlay').classList.remove('show'); char.fpModeActive = false;
        out.tell = typeof UNDERTAKING_TELL === 'object' && /Oracle/.test(UNDERTAKING_TELL['Gather Rumours'] || '');
        fpClose();
      } catch (e) { out.err = String(e && e.message || e); }
      window.showToast = oT; char.fatigue = 0; char.fpWizardState = null; saveCharacter();
      return out;`);
    checks.push({ ok: !swF.err && !swF.asked && swF.noShadowNote && swF.fatNote && !/Shadow/.test(swF.toast) && !swF.xor && swF.tell,
      msg: `Fellowship Phase: with no Shadow it does not ask how much to shed (nor claim −1 of 0), says the Fatigue will lift, Spend XP has no "XOR", and Gather Rumours says what to do (${JSON.stringify(swF)})` });

    const swJ = await safe(`
      const out = {}; const sc0 = JSON.stringify(journal.scenes), en0 = JSON.stringify(journal.entries), act0 = journal.activeSceneId;
      try {
        openNavGroup('play');
        journal.scenes = []; journal.entries = [];
        for (let i = 1; i <= 4; i++) { const id = 'swj' + i; journal.scenes.push({ id, title: 'Scene ' + i, date: journal.clock ? Object.assign({}, journal.clock) : {} }); journal.entries.push({ id: 'e' + i, sceneId: id, kind: 'prose', text: 'Line ' + i }); }
        journal.activeSceneId = 'swj4';
        renderChronicleTimeline();         // drawn while the Journal is hidden
        openNavGroup('journal');
        await new Promise(r => setTimeout(r, 400));
        const last = [...document.querySelectorAll('#ch-timeline .st-line')].pop();
        out.last = last && last.textContent;
      } catch (e) { out.err = String(e && e.message || e); }
      journal.scenes = JSON.parse(sc0); journal.entries = JSON.parse(en0); journal.activeSceneId = act0; saveJournal && saveJournal(); openNavGroup('play');
      return out;`);
    checks.push({ ok: !swJ.err && swJ.last === 'Line 4', msg: `The Journal, drawn while hidden, shows the whole story to its newest line (${JSON.stringify(swJ)})` });

    const swM = await safe(`
      const out = {}; const saved = JSON.stringify({ saga: char.saga, mission: char.mission, moria: char.moriaMode, patron: char.patron, haven: char.safeHaven, hope: char.hopeMax, hc: char.hopeCur, fr: char.fellowshipRating, prev: char._moriaPrev, mb: char.moriaHopeBonus, hr: char.huntRegion });
      const oC = window.confirmStyled;
      try {
        window.confirmStyled = async () => true;
        const s = sagaState(); s.started = true; s.ended = false; s.premise = 'A powerful servant of the Enemy lurks nearby.';
        char.mission = {}; char.moriaMode = false;
        await toggleMoriaMode();
        out.premise = s.premise; out.mission = (char.mission || {}).objective;
        out.odds = [...document.querySelectorAll('#ask-odds .seg-btn')].map(b => b.textContent).join(',');
      } catch (e) { out.err = String(e && e.message || e); }
      window.confirmStyled = oC;
      const v = JSON.parse(saved); char.saga = v.saga; char.mission = v.mission; char.moriaMode = v.moria; char.patron = v.patron; char.safeHaven = v.haven; char.hopeMax = v.hope; char.hopeCur = v.hc; char.fellowshipRating = v.fr; char._moriaPrev = v.prev; char.moriaHopeBonus = v.mb; char.huntRegion = v.hr;
      saveCharacter(); render(); refreshStriderUI(); renderPlay();
      return out;`);
    checks.push({ ok: !swM.err && swM.premise && swM.premise === swM.mission && !/servant of the Enemy lurks/.test(swM.premise) && /Middling/.test(swM.odds) && /Unthinkable/.test(swM.odds) && !/Even|Unlikely/.test(swM.odds),
      msg: `Turning Moria on mid-saga gives Balin's own mission as the errand; the Oracle's odds use the book's names (Middling, Unthinkable) (${JSON.stringify(swM)})` });

    const swV = await safe(`
      const out = {};
      try {
        const cs = el => getComputedStyle(el);
        const lum = c => { const m = c.match(/\\d+(\\.\\d+)?/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
        const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
        const was = localStorage.getItem('tor2e-theme');
        localStorage.setItem('tor2e-theme', 'hc'); applyTheme(); render(); openNavGroup('hero');
        const dot = document.querySelector('#hero-sheet .hp-dot.on');
        out.hc = dot ? +ratio(cs(dot).color, cs(dot).backgroundColor).toFixed(2) : null;
        if (was === null) localStorage.removeItem('tor2e-theme'); else localStorage.setItem('tor2e-theme', was); applyTheme(); openNavGroup('play');
        const fr = document.createElement('div'); fr.innerHTML = firstRunHtml(); out.good = [...fr.querySelectorAll('.fr-good')].filter(e => /^Good at [A-Z]/.test(e.textContent)).length;
      } catch (e) { out.err = String(e && e.message || e); }
      return out;`);
    checks.push({ ok: !swV.err && swV.hc >= 4.5 && swV.good >= 5, msg: `High contrast: the open hero page tab is readable (≥4.5:1); each ready-made hero says what it is good at (${JSON.stringify(swV)})` });

    await page.setViewportSize({ width: 1180, height: 820 });
    await page.waitForTimeout(300);
    const swD = await page.evaluate(() => { const all = [...document.querySelectorAll('.menu-btn')].map(m => { const r = m.getBoundingClientRect(); return { id: m.id, cls: m.className, right: Math.round(r.right), w: Math.round(r.width) }; }); const m = all.find(x => x.w > 0); return m ? { right: m.right, w: innerWidth, all } : { right: 0, w: innerWidth, all, slim: document.body.className }; });
    await page.setViewportSize({ width: 390, height: 844 });
    checks.push({ ok: !!swD && swD.right > swD.w - 60, msg: `On a desktop the header's menu button sits at the right edge, not mid-screen (${JSON.stringify(swD)})` });

    // ---- play-bots 1.7.0 findings (2026-12-14): each a fix the bots found, pinned here ----
    const pbA = await safe(`
      const out = {};
      try {
        const closeAll = () => document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        // The rulebook's word: Loremaster, not Game Master (the first question, the Rules groups, Moria's start).
        const groups = [...document.querySelectorAll('#panel-reference *')].map(e => e.textContent).join(' ');
        renderReference && renderReference();
        out.gm = /Game Master/.test(document.getElementById('panel-reference').textContent + firstRunHtml());
        // Voice control: a name starts with the words the control shows.
        char.milestonesDue = [{ name: 'Complete a meaningful journey', core: true }]; saveCharacter();
        const mb = document.createElement('div'); mb.innerHTML = playMilestoneBanner ? playMilestoneBanner() : '';
        const claim = mb.querySelector('[data-bot=milestone-claim]'), skip = mb.querySelector('[data-bot=milestone-skip]');
        out.claim = claim ? claim.getAttribute('aria-label').startsWith(claim.textContent.trim()) : 'none';
        out.skip = skip ? skip.getAttribute('aria-label').startsWith(skip.textContent.trim()) : 'none';
        char.milestonesDue = []; saveCharacter();
        const fr = document.createElement('div'); fr.innerHTML = firstRunHtml();
        const card = fr.querySelector('.fr-hero');
        out.heroCard = card && !card.getAttribute('aria-label') && /^Play /.test(card.textContent.trim());
        const hn = document.getElementById('char-name');
        out.header = hn && !hn.getAttribute('aria-label');
        // A heading is not a button: the fold is a real button inside the title.
        out.headRole = document.querySelectorAll('h2[role=button], h3[role=button]').length;
        out.folds = document.querySelectorAll('.card-title > .card-fold[aria-expanded]').length;
        // The pick sheet's choices are ordinary buttons, each a Tab stop (no listbox/option).
        out.pickRole = (document.getElementById('pick-list').getAttribute('role') || '') + '|' + (typeof openPicker === 'function');
        closeAll();
      } catch (e) { out.err = String(e && e.message || e); }
      return out;`);
    checks.push({ ok: !pbA.err && pbA.gm === false && pbA.claim === true && pbA.skip === true && pbA.heroCard === true && pbA.header === true && pbA.headRole === 0 && pbA.folds > 5 && /^group\|/.test(pbA.pickRole),
      msg: `Loremaster, not Game Master; spoken names start with the words shown; card titles fold through a real button; the pick list is plain buttons (${JSON.stringify(pbA)})` });

    // A new blank hero's Build page starts from its own choices, not the last hero's.
    const pbHero = await safe(`
      const out = {};
      try {
        loadPregen(0); render();
        document.getElementById('culture-pick').value = 'Bardings'; render();
        newCharacter(); render();
        out.culture = document.getElementById('culture-pick').value;
        out.calling = document.getElementById('calling-pick').value;
      } catch (e) { out.err = String(e && e.message || e); }
      return out;`);
    checks.push({ ok: !pbHero.err && pbHero.culture === '' && pbHero.calling === '', msg: `After New blank hero, Build's Culture and Calling pickers start empty (${JSON.stringify(pbHero)})` });
    await safe(reset + ' return 1;');

    // The map: an abandoned journey leaves you where you set out; a road to where you are is no road.
    const pbMap = await safe(`
      const out = {};
      try {
        char.journey = { active: true, origin: 'Bree', destination: 'Rivendell', totalHexes: 16, currentHex: 2 };
        window.confirmStyled = async () => true; await endJourney();
        out.abandoned = !!char.journey.abandoned;
        MapPick.from = null; MapPick.to = null; document.getElementById('j-origin').value = '';
        if (typeof openMapPicker === 'function') openMapPicker();
        out.from = MapPick.fromName || '';
        const hit = mapFindPlace('Bree')[0];
        MapPick.setting = 'to'; mapTapHex([hit[1], hit[2]], hit[0]);
        out.useDisabled = !!(document.getElementById('map-use') || {}).disabled;
        out.said = (document.getElementById('map-summary') || {}).textContent || '';
        document.getElementById('map-overlay').classList.remove('show');
      } catch (e) { out.err = String(e && e.message || e); }
      return out;`);
    await safe(reset + ' return 1;');
    checks.push({ ok: !pbMap.err && pbMap.abandoned && /Bree/.test(pbMap.from) && !/Rivendell/.test(pbMap.from) && pbMap.useDisabled && /already at/.test(pbMap.said),
      msg: `Abandoning a journey keeps the map's From where you set out; a road to where you already are is refused in words (${JSON.stringify(pbMap)})` });

    // Night: the small red text reads; finger-sized targets; a long typed place name wraps.
    const pbLook = await safe(`
      const out = {};
      try {
        const lum = c => { const m = c.match(/\\d+(\\.\\d+)?/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
        const chip = document.createElement('span'); chip.className = 'jev-chip warn'; chip.textContent = 'Noteworthy encounter'; document.getElementById('play-body').appendChild(chip);
        out.chip = getComputedStyle(chip).color === getComputedStyle(document.body).getPropertyValue('--red-light').trim() || getComputedStyle(chip).color;
        const bodyBg = 'rgb(17, 20, 27)';
        out.chipRatio = +((Math.max(lum(getComputedStyle(chip).color), lum(bodyBg)) + .05) / (Math.min(lum(getComputedStyle(chip).color), lum(bodyBg)) + .05)).toFixed(2);
        chip.remove();
        openNavGroup('hero'); document.querySelector('.tab[data-tab=build]') && (document.querySelector('.tab[data-tab=build]').style.display = '');
        if (typeof openBuild === 'function') openBuild();
        await new Promise(r => setTimeout(r, 300));
        const dot = [...document.querySelectorAll('.bs-dot')].find(d => d.checkVisibility());
        out.dotH = dot ? Math.round(dot.getBoundingClientRect().height) : null;
        openNavGroup('play');
        playSay('You leave Dale for ' + 'x'.repeat(120) + '.'); render();
        await new Promise(r => setTimeout(r, 200));
        out.wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      } catch (e) { out.err = String(e && e.message || e); }
      return out;`);
    await safe(reset + ' return 1;');
    checks.push({ ok: !pbLook.err && pbLook.chipRatio >= 4.5 && pbLook.dotH >= 44 && pbLook.wide <= 2,
      msg: `Night's small red text reads (≥4.5:1), Build's step dots are finger-sized, a long typed place name wraps (${JSON.stringify(pbLook)})` });

    // A long dialog keeps its answers on screen (the Moria start on a 320×568 phone).
    // On its own page: dialogs left waiting by earlier checks queue in front of a new one.
    const dlgPage = (await newPage(browser, baseUrl + '/character-tracker.html')).page;
    await dlgPage.setViewportSize({ width: 320, height: 568 });
    await dlgPage.evaluate(() => { loadPregen(0); document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show')); render(); });
    await dlgPage.waitForTimeout(300);
    const pbDlg = await dlgPage.evaluate(async () => {
      const out = {};
      try {
        document.querySelectorAll('.menu-overlay.show').forEach(o => { const c = o.querySelector('[data-bot-cancel], button.close'); if (c) c.click(); o.classList.remove('show'); });
        await new Promise(r => setTimeout(r, 300));
        char.moriaMode = false; toggleMoriaMode();
        await new Promise(r => setTimeout(r, 400));
        out.title = document.getElementById('styled-modal-title').textContent;
        const body = document.getElementById('styled-modal-body');
        out.listShown = [...body.querySelectorAll('li')].filter(x => x.checkVisibility()).length;   // the details start folded
        out.text = body.innerText.length;
        const det = body.querySelector('details'); if (det) det.open = true;                          // open them: now it is long
        await new Promise(r => setTimeout(r, 100));
        const b = [...document.querySelectorAll('#styled-modal-buttons button')];
        out.n = b.length; out.inView = b.filter(x => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }).length;
        out.tall = document.querySelector('#styled-modal-overlay .menu').scrollHeight > innerHeight;
        out.gm = /Game Master/.test(document.getElementById('styled-modal-body').textContent);
        const no = b.find(x => /Cancel/.test(x.textContent)); if (no) no.click();
      } catch (e) { out.err = String(e && e.message || e); }
      return out;
    });
    await dlgPage.close();
    checks.push({ ok: !pbDlg.err && pbDlg.n >= 2 && pbDlg.inView === pbDlg.n && pbDlg.tall && !pbDlg.gm && pbDlg.listShown === 0 && pbDlg.text < 420,
      msg: `The Moria start dialog is short and its buttons stay on screen on a small phone (${JSON.stringify(pbDlg)})` });

    // The hero sheet lays out by its own width: no skill spills out of its card on a wide screen,
    // and the Play peek keeps each skill's name apart from its dots.
    await page.setViewportSize({ width: 1180, height: 820 });
    const pbSheet = await page.evaluate(async () => {
      const out = {};
      try {
        openNavGroup('hero'); await new Promise(r => setTimeout(r, 500));
        let worst = 0;
        document.querySelectorAll('#hero-sheet .s-skills button.s-skill').forEach(b => { const c = b.closest('.card').getBoundingClientRect(), r = b.getBoundingClientRect(); worst = Math.max(worst, r.right - c.right, c.left - r.left); });
        out.spill = Math.round(worst);
        openNavGroup('play');
      } catch (e) { out.err = String(e && e.message || e); }
      return out;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const pbPeek = await page.evaluate(async () => {
      const out = {};
      try {
        openPeek('hero', 'skills'); await new Promise(r => setTimeout(r, 400));
        const b = [...document.querySelectorAll('#peek-overlay button.s-skill')].find(x => x.checkVisibility());
        if (b) { const n = b.firstElementChild.getBoundingClientRect(), pips = b.children[1].getBoundingClientRect(); out.gap = Math.round(pips.left - n.right); out.display = getComputedStyle(b).display; }
        if (typeof closePeek === 'function') closePeek();
      } catch (e) { out.err = String(e && e.message || e); }
      return out;
    });
    checks.push({ ok: !pbSheet.err && pbSheet.spill <= 1 && !pbPeek.err && pbPeek.display === 'flex' && pbPeek.gap > 20,
      msg: `On a wide screen no skill spills out of the hero sheet's card; the Play peek keeps a skill's name apart from its dots (${JSON.stringify({ pbSheet, pbPeek })})` });

    // Core Rules pp. 95–96: Forward / Defensive change only close-combat attacks aimed at the hero.
    // A foe that shoots rolls its own dice whatever the stance.
    const stDice = await page.evaluate(async () => {
      const out = {};
      const save = JSON.stringify(char), realRoll = window._doInlineRoll, realKnock = window._knockOff;
      try {
        window._knockOff = true;
        let dice = null; window._doInlineRoll = (n) => { dice = n; return { total: 0, outcome: 'FAIL', icons: 0, featValue: 1, featSpecial: null }; };
        const foe = (atk) => ({ id: 'sd1', name: 'Goblin', endMax: 9, endCur: 9, parry: 1, armour: 1, might: 1, hateMax: 2, hateCur: 2, atkTN: 13,
          attacks: [atk], fell: '', engaged: true, wounded: false, slain: false });
        const one = async (stance, atk) => {
          char.stance = stance; char.endCur = 20; char.wounded = false; char.dying = false;
          char.encounter = { active: true, round: 1, turn: 'foes', foes: [foe(atk)], weaponIdx: 0, adv: {} };
          dice = null; await foeAttackHero('sd1', 0); return dice;
        };
        const blade = { name: 'Scimitar', dice: 2, dmg: 4, inj: 14 }, bow = { name: 'Bow', dice: 2, dmg: 3, inj: 14 };
        out.fwdBlade = await one('forward', blade); out.fwdBow = await one('forward', bow);
        out.defBlade = await one('defensive', blade); out.defBow = await one('defensive', bow);
      } catch (e) { out.err = String(e && e.message || e); }
      window._doInlineRoll = realRoll; window._knockOff = realKnock;
      char = JSON.parse(save); saveCharacter(); render();
      return out;
    });
    // The app does not pinch-zoom anywhere: not over a box that scrolls (where html's
    // touch-action stopped reaching), not with two fingers; the map still pinches; one finger scrolls.
    const noZoom = await page.evaluate(() => {
      const out = {};
      try {
        const inner = document.querySelector('#panel-play .story-beat, #panel-play button, #panel-play p') || document.body;
        out.taInner = getComputedStyle(inner).touchAction;
        const mv = document.querySelector('.map-view'); out.taMap = mv ? getComputedStyle(mv).touchAction : 'none';
        out.bounce = getComputedStyle(document.documentElement).overscrollBehaviorY;
        const move = (el, n) => {
          const ts = Array.from({ length: n }, (_, i) => new Touch({ identifier: i + 1, target: el, clientX: 50 + 40 * i, clientY: 100 }));
          const ev = new TouchEvent('touchmove', { touches: ts, targetTouches: ts, changedTouches: ts, bubbles: true, cancelable: true });
          el.dispatchEvent(ev); return ev.defaultPrevented;
        };
        out.two = move(inner, 2); out.one = move(inner, 1);
        const mapEl = document.createElement('div'); mapEl.className = 'map-view'; document.body.appendChild(mapEl);
        out.twoMap = move(mapEl, 2); mapEl.remove();
      } catch (e) { out.err = String(e && e.message || e); }
      return out;
    });
    checks.push({ ok: !noZoom.err && noZoom.taInner === 'pan-x pan-y' && noZoom.taMap === 'none' && noZoom.two && !noZoom.one && !noZoom.twoMap && noZoom.bounce === 'none',
      msg: `No pinch-zoom anywhere but the map; one finger scrolls; the page does not bounce (${JSON.stringify(noZoom)})` });

    // The books' words: Moria's mission group is a Band (Small/Medium/Large); the Lifepath
    // backstory is "one of six" entries (the book names no d6).
    const bookWords = await page.evaluate(() => ({
      sizes: Object.values(MISSION_LABEL.size).join(','),
      note: _missionSizeNote('small', 6).replace(/<[^>]+>/g, ''),
      backstory: [...document.querySelectorAll('#lifepath-rollers strong')].map(x => x.textContent).join(' | '),
    }));
    checks.push({ ok: bookWords.sizes === 'Small Band,Medium Band,Large Band' && /that is a medium Band/.test(bookWords.note) && /Backstory \(one of six\)/.test(bookWords.backstory) && !/d6/.test(bookWords.backstory),
      msg: `The books' words: Moria's mission group is a Band, a Lifepath backstory is one of six (no d6) (${JSON.stringify(bookWords)})` });

    checks.push({ ok: !stDice.err && stDice.fwdBlade === 3 && stDice.defBlade === 1 && stDice.fwdBow === 2 && stDice.defBow === 2,
      msg: `Forward/Defensive move a close-combat foe's dice (2 → 3 / 1) but not a foe that shoots (stays 2) (${JSON.stringify(stDice)})` });

    // A new hero's Story screen must not carry the last hero's story lines (play-together 2026-12-27:
    // "Welcome back… you are on the road to Hall 8" showed for a hero who had just been picked).
    const feedSwitch = await page.evaluate(async () => {
      const out = {};
      try {
        const firstId = activeCharId;
        playSay('<strong>Welcome back.</strong> You are on the road to Hall 8.', 'aside');
        openNavGroup('play'); renderPlay();
        out.before = /Hall 8/.test(document.getElementById('play-body').textContent);
        loadPregen(1); renderPlay();
        out.afterPregen = /Hall 8/.test(document.getElementById('play-body').textContent);
        playSay('A line for the new hero.', 'aside'); renderPlay();
        const r = loadRoster(); r.activeId = firstId; saveRoster(r); activeCharId = firstId;
        applyActiveCharacter(); renderPlay();
        out.afterSwitch = /A line for the new hero/.test(document.getElementById('play-body').textContent);
      } catch (e) { out.err = String(e && e.message || e); }
      return out;
    });
    checks.push({ ok: !feedSwitch.err && feedSwitch.before && !feedSwitch.afterPregen && !feedSwitch.afterSwitch,
      msg: `A new or switched-to hero's Story screen shows none of the last hero's lines (${JSON.stringify(feedSwitch)})` });

    // Play-together S33: after reopening, "Welcome back" was the only line and carried no Write.
    const wbWrite = await page.evaluate(async () => {
      const out = {};
      const wait = ms => new Promise(r => setTimeout(r, ms));
      try {
        loadPregen(4);
        const s = sagaState(); s.started = true; s.premise = 'A Ranger has gone missing.'; s.step = 'location'; s.inSession = false; saveCharacter();
        _playFeed.length = 0; window._beatSeen = 0;
        out.shown = playWelcomeBack();
        renderPlay(); await wait(50);
        while (document.querySelector('.story-beat.waiting')) playNextBeat();
        const line = [...document.querySelectorAll('#play-body p, #play-body div')].find(el => /Welcome back/.test(el.textContent) && el.querySelector(':scope > .beat-quill'));
        const q = line && [...line.querySelectorAll(':scope > .beat-quill')].find(b => !b.classList.contains('beat-spark'));
        out.hasWrite = !!q;
        if (q) {
          q.click(); await wait(50);
          const ta = document.getElementById('play-quill-ta');
          out.box = !!ta; out.prompt = ta && ta.placeholder;
          if (ta) { ta.value = 'Jóra fits the silver star into the stone.'; ta.dispatchEvent(new Event('input')); }
          const save = [...document.querySelectorAll('.quill-box button')].find(b => /Save/.test(b.textContent));
          if (save) save.click(); await wait(50);
          const last = journal.entries[journal.entries.length - 1];
          out.saved = last && last.text === 'Jóra fits the silver star into the stone.' && last.kind === 'prose';
        }
      } catch (e) { out.err = String(e && e.message || e); }
      return out;
    });
    checks.push({ ok: !wbWrite.err && wbWrite.shown && wbWrite.hasWrite && wbWrite.box && wbWrite.saved,
      msg: `"Welcome back" carries Write, and its words go into the journal (${JSON.stringify(wbWrite)})` });

    // Sparks: words and names wherever the player is asked to imagine something (play-together
    // 2026-12-27: "There is no spark I can roll on to get ideas on what happened?").
    const spark = await page.evaluate(async () => {
      const out = {};
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const pickPeople = async (people) => { for (let i = 0; i < 20; i++) { const b = [...document.querySelectorAll('.menu-overlay.show button')].find(x => x.textContent.trim() === people); if (b) { b.click(); return true; } await wait(50); } return false; };
      try {
        loadPregen(4);
        const s = sagaState(); s.started = true; s.premise = 'A Ranger has gone missing.'; s.step = 'home'; saveCharacter();
        openNavGroup('play'); playSay('The first line.'); playSay('You leave Bree for Fornost.'); renderPlay();
        while (document.querySelector('.story-beat.waiting')) playNextBeat();
        const vis = el => el && el.checkVisibility();
        const cur = [...document.querySelectorAll('#play-body .beat-spark')].filter(vis);
        out.curButtons = cur.map(b => b.getAttribute('data-spark-kind')).join(',');
        out.oldButtons = document.querySelectorAll('#play-body .beat-old .beat-spark').length;
        const words = cur.find(b => b.getAttribute('data-spark-kind') === 'words');
        words.click(); await wait(80);
        const wl = [...document.querySelectorAll('#play-body .beat-spark-out')].filter(vis).map(x => x.textContent);
        out.wordsLine = wl[0] || '';
        const w3 = out.wordsLine.replace(/^Words:\s*/, '').replace(/\s+—.*$/, '').split(' · ');
        const inTable = (typeof LORE_TABLE !== 'undefined') && Object.values(LORE_TABLE).some(rows => rows.some(r => r.action === w3[0] && r.aspect === w3[1] && r.focus === w3[2]));
        out.fromLore = inTable;
        const name = [...document.querySelectorAll('#play-body .beat-spark')].filter(vis).find(b => b.getAttribute('data-spark-kind') === 'name');
        name.click(); await wait(80);
        out.picked = await pickPeople('Hobbits of the Shire'); await wait(80);
        const nl = [...document.querySelectorAll('#play-body .beat-spark-out')].filter(vis).map(x => x.textContent).find(t => /^A name/.test(t)) || '';
        out.nameLine = nl;
        const first = (nl.match(/A name: (\S+)/) || [])[1] || '';
        out.hobbitName = NAMES['Hobbits of the Shire'].male.concat(NAMES['Hobbits of the Shire'].female).includes(first);
        // Form fields carry the same sparks, and they answer beside the field.
        const rowOf = id => { const el = document.getElementById(id) || document.querySelector(id); const card = el && el.closest('.card'); return card && card.querySelector('.spark-row'); };
        out.rows = ['c-topic', 'se-task', 'b-objective', '[data-field=history]'].map(id => { const r = rowOf(id); return r ? [...r.querySelectorAll('.spark-btn')].map(b => b.getAttribute('data-spark-kind')).join('+') : 'none'; }).join(' | ');
        const tr = rowOf('se-task'); tr.querySelector('.spark-btn').click(); await wait(60);
        out.taskOut = tr.querySelector('.spark-out').textContent;
        // The Journey tool's event row, and the Fellowship Phase follow-ups.
        out.jrowHas = typeof sparkRowHtml === 'function' && /spark-row/.test((() => { char.journey = Object.assign(char.journey || {}, { active: true, pendingEventRoll: { skill: 'Explore', eventName: 'Mishap', eventKey: 'mishap' } }); renderJourneyEventRoll(); return document.getElementById('j-event-roll-row').innerHTML; })());
        char.journey.active = false; char.journey.pendingEventRoll = null; saveCharacter();
        if (typeof openFPWizard === 'function') { await openFPWizard(); }
        fpState.selectedUndertakings = ['gather-rumours', 'meet-patron']; fpRenderFollowup();
        const fw = document.getElementById('fp-undertaking-followup');
        out.fpKinds = [...fw.querySelectorAll('.spark-btn')].map(b => b.getAttribute('data-spark-kind')).join(',');
        const pb = fw.querySelector('.spark-btn[data-spark-kind=patron]'); pb.click(); await wait(60);
        out.patronOut = pb.closest('.spark-row').querySelector('.spark-out').textContent;
        if (typeof fpClose === 'function') fpClose();
        // The hero's own name comes from the same builder.
        char.culture = 'Bardings'; char.gender = 'female'; await generateRandomName();
        out.barding = char.name;
      } catch (e) { out.err = String(e && e.message || e); }
      return out;
    });
    checks.push({ ok: !spark.err && spark.curButtons === 'words,name' && spark.oldButtons === 0 && /^Words: /.test(spark.wordsLine) && spark.fromLore
        && spark.picked && spark.hobbitName && spark.rows === 'words+name | words | words | words+name' && /^Words: /.test(spark.taskOut)
        && spark.jrowHas && spark.fpKinds === 'words,name,words,patron' && /wants: /.test(spark.patronOut) && /, daughter of /.test(spark.barding),
      msg: `Sparks: the line on screen offers Words (from the Lore Table) and a Name (from the chosen people's list), under that line; council, task, battle objective, history, the Journey tool and Gather Rumours / Meet Patron offer them too (${JSON.stringify(spark)})` });

    // Reopening the app at an unanswered road event shows the event again, with its Words / Name.
    // Its own fresh page: earlier checks leave stubs and state behind.
    const rp = await newPage(browser, baseUrl + '/character-tracker.html');
    await rp.page.setViewportSize({ width: 390, height: 844 });
    const rsetup = await rp.page.evaluate(async () => {
      try { loadPregen(4); setStriderMode(true); const s = sagaState(); s.started = true; s.premise = 'A Ranger has gone missing.'; s.step = 'home'; saveCharacter(); openNavGroup('play');
        document.getElementById('j-destination').value = 'Fornost'; document.getElementById('j-totalHexes').value = 5; await startJourney();
        for (let i = 0; i < 12 && !(char.journey.pendingEventRoll && char.journey.pendingEventRoll.skill); i++) { char.journey.nextEventHex = char.journey.currentHex; char.journey.pendingEventRoll = null; char.journey.pendingScene = null; saveCharacter(); await playEvent(); }
        return { pend: !!(char.journey.pendingEventRoll && char.journey.pendingEventRoll.skill) };
      } catch (e) { return { err: String(e && e.message || e) }; }
    });
    await rp.page.reload({ waitUntil: 'load' });
    await rp.page.waitForFunction(() => typeof window.renderReference === 'function', { timeout: 8000 }).catch(() => {});
    await rp.page.waitForTimeout(800);
    const reopen = await rp.page.evaluate(() => {
      const out = {}; try {
        out.pending = !!(char.journey && char.journey.pendingEventRoll && char.journey.pendingEventRoll.skill);
        for (let i = 0; i < 6 && document.querySelector('.story-beat.waiting'); i++) playNextBeat();
        const vis = el => el && el.checkVisibility();
        out.card = !!vis(document.querySelector('#play-body .story-beat [class^=jev]'));
        out.sparks = [...document.querySelectorAll('#play-body .beat-spark')].filter(vis).length;
      } catch (e) { out.err = String(e && e.message || e); } return out; });
    reopen.setup = rsetup;
    await rp.context.close();
    checks.push({ ok: !reopen.err && reopen.pending && reopen.card && reopen.sparks === 2,
      msg: `Reopening the app at a road event you had not answered shows the event again, with Words and Name (${JSON.stringify(reopen)})` });

    // The Oracle's twist words reach the journal, and an earlier line can be added to from the
    // reading sheet: the tools fit a phone and say what they do (play-together 2026-12-27).
    const jp = await newPage(browser, baseUrl + '/character-tracker.html');
    await jp.page.setViewportSize({ width: 390, height: 844 });
    const twist = await jp.page.evaluate(async () => {
      const out = {}; try {
        loadPregen(4); setStriderMode(true); const s = sagaState(); s.started = true; s.step = 'location'; saveCharacter(); openNavGroup('play'); renderPlay();
        const orig = rollFeatOnce; let n = 0; rollFeatOnce = () => (n++ === 0 ? { special: 'eye', value: 0, label: 'Eye' } : orig());
        promptStyled = async () => 'Is he here?'; showModal = async () => 'middling';
        const before = journal.entries.length; await playAsk(); rollFeatOnce = orig;
        const added = journal.entries.slice(before).map(e => e.text);
        out.added = added;
        out.words = added.some(t => /Is he here\?/.test(t) && /worse than that: \S+ · \S+ · \S+/.test(t));
        out.rules = added.some(t => /Telling Table/.test(t));
        out.history = /Telling/.test((oracleHistory[0] || {}).label || '');
      } catch (e) { out.err = String(e && e.message || e); } return out; });
    checks.push({ ok: !twist.err && twist.words && !twist.rules && twist.history,
      msg: `A Rune/Eye answer on the Story screen writes its twist words into the journal, once, in story words; the Oracle history still has the roll (${JSON.stringify(twist)})` });
    const jsheet = await jp.page.evaluate(async () => {
      const out = {}; try {
        playSay('First line here.'); playSay('Second line here.'); renderPlay();
        window._chEdit = true; openStorySheet(); await new Promise(r => setTimeout(r, 400));
        const rows = [...document.querySelectorAll('#story-sheet-overlay .ch-row')].filter(r => r.checkVisibility());
        const first = rows.find(r => /First line here/.test(r.textContent));
        first.querySelector('.blk-more').click();
        const tools = [...first.querySelectorAll('.blk-tools button')];
        out.labels = tools.map(b => b.textContent.trim());
        out.fit = tools.every(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.right <= innerWidth && r.width < 200; });
        const add = tools.find(b => /Add a line after/.test(b.textContent)); add.click();
        const ta = document.querySelector('#story-sheet-overlay textarea[id^="ch-desc-"]');
        out.box = !!(ta && ta.checkVisibility());
        ta.value = 'My own words.'; [...document.querySelectorAll('#story-sheet-overlay button')].find(b => /Add this line/.test(b.textContent)).click();
        const i = journal.entries.findIndex(e => /First line here/.test(e.text));
        out.after = (journal.entries[i + 1] || {}).text;
        closeStorySheet();
      } catch (e) { out.err = String(e && e.message || e); } return out; });
    await jp.context.close();
    checks.push({ ok: !jsheet.err && jsheet.fit && jsheet.box && jsheet.after === 'My own words.' && jsheet.labels.every(l => /[a-z]{2}/i.test(l)),
      msg: `In The story so far, a line's tools fit a phone, each says what it does, and "Add a line after" puts your words straight after that line (${JSON.stringify(jsheet)})` });

    // ---- A foe's powers are played on the battle board (play-together 2026-12-27) ----
    // The Barrow-wight's Thing of Terror was a paragraph nobody understood ("Why roll Valour???"), and its
    // attack passed in a blink ("I'm not even sure the enemy is attacking"). Now its terror asks for the
    // Valour roll before you may strike, its attack is its own moment that stays on the board, its Hate
    // powers carry a button, and a Deathless foe asks when it falls.
    const fell = await safe(reset + `
      const out = {};
      const real = window._doInlineRoll;
      window._doInlineRoll = (d, fav, tn, label, opts) => (opts && opts.foe) ? { featValue: 1, featSpecial: null, featLabel: '1', total: 2, icons: 0, outcome: 'FAIL' } : { featValue: 8, featSpecial: null, featLabel: '8', total: 30, icons: 0, outcome: 'SUCCESS' };
      try {
        char.saga.step = 'location'; char.shadow = 0; saveCharacter(); openNavGroup('play');
        addFoeFromBestiary(allBestiary().findIndex(x => /Barrow-wight/.test(x.name)));
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        openNavGroup('play'); renderPlay(); await new Promise(r => setTimeout(r, 100));
        const bb = () => document.getElementById('battle-board');
        out.terror = !!bb().querySelector('[data-bot="board-fell-roll"]') && /Valour/.test(bb().querySelector('[data-bot="board-fell"]').textContent);
        out.lockedFirst = !bb().querySelector('[data-bot="board-foe"][onclick]');
        bb().querySelector('[data-bot="board-fell-roll"]').click(); await new Promise(r => setTimeout(r, 300));
        out.shadow = char.shadow;
        out.free = !!bb().querySelector('[data-bot="board-foe"][onclick]');
        out.powers = !!bb().querySelector('[data-bot="board-powers"]') && /Deathless/.test(bb().querySelector('[data-bot="board-powers"]').textContent);
        const wight = enc().foes[0]; const h0 = parseInt(wight.hateCur); const s0 = char.shadow;
        const use = bb().querySelector('[data-bot="board-fell-use"]'); out.useBtn = !!use;
        use.click(); await new Promise(r => setTimeout(r, 300));
        out.hateSpent = h0 - parseInt(wight.hateCur); out.spellShadow = char.shadow - s0;
        const heads = new Set();
        bb().querySelector('[data-bot="board-foe"][onclick]').click();
        for (let k = 0; k < 50 && encTurn() !== 'hero' || k < 3; k++) { if (bb()) heads.add(bb().innerText.split('\\n')[1]); await new Promise(r => setTimeout(r, 100)); }
        out.heads = [...heads];
        out.theirs = (bb().querySelector('[data-bot="board-theirs"]') || {}).textContent || '';
        // Deathless: when it falls, the app asks; "It rises again" brings it back at full Endurance for 1 Hate.
        for (let k = 0; k < 40 && !bb().querySelector('[data-bot="board-foe"][onclick]'); k++) await new Promise(r => setTimeout(r, 100));
        out.lastRound = (bb().querySelector('[data-bot="board-theirs"]') || {}).textContent || '';
        window._fellAskOff = false;
        const h1 = parseInt(wight.hateCur); wight.endCur = 1; saveCharacter(); renderBattleBoard();
        bb().querySelector('[data-bot="board-foe"][onclick]').click();
        let btn = null; for (let k = 0; k < 30 && !btn; k++) { await new Promise(r => setTimeout(r, 100)); btn = [...document.querySelectorAll('.menu-overlay.show button')].find(b => /rises again/.test(b.textContent)); }
        out.asked = !!btn; if (btn) btn.click(); await new Promise(r => setTimeout(r, 300));
        out.rose = !wight.slain && wight.endCur === wight.endMax && h1 - parseInt(wight.hateCur) === 1;
      } catch (e) { out.err = String(e && e.message || e); }
      window._fellAskOff = true; window._doInlineRoll = real;
      for (let k = 0; k < 40 && window._bbBusy; k++) await new Promise(r => setTimeout(r, 100));
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      endEncounter({ fled: true }); renderPlay();
      return out;`);
    checks.push({ ok: !fell.err && fell.terror && fell.lockedFirst && fell.shadow === 2 && fell.free,
      msg: `A Barrow-wight's Thing of Terror asks for the Valour roll before you may strike, and a pass takes 1 Shadow off its 3 (${JSON.stringify(fell)})` });
    checks.push({ ok: !fell.err && fell.powers && fell.useBtn && fell.hateSpent === 1 && fell.spellShadow === 2,
      msg: `The foe's powers are listed on the board, and "It uses Dreadful Spells" spends its Hate and asks your Wisdom roll (${JSON.stringify(fell)})` });
    checks.push({ ok: !fell.err && fell.heads.some(h => /Barrow-wight attacks/.test(h)) && /The Barrow-wight attacks: it misses you/.test(fell.theirs) && /^Last round: The Barrow-wight attacks/.test(fell.lastRound),
      msg: `The foe's attack is its own moment ("The Barrow-wight attacks"), and what it did stays on the board (${JSON.stringify(fell)})` });
    checks.push({ ok: !fell.err && fell.asked && fell.rose,
      msg: `A Deathless foe asks when it falls, and "It rises again" brings it back at full Endurance for 1 Hate (${JSON.stringify(fell)})` });

    // ---- A Piercing Blow survives a reload (play-together P1) ----
    // Reloading while its question was open dropped the blow: no Protection roll, no Wound. The blow is
    // kept on the hero until answered, and the battle board offers it again.
    const pierce = await safe(reset + `
      const out = {};
      try {
        char.saga.step = 'location'; saveCharacter(); openNavGroup('play');
        addFoeFromBestiary(allBestiary().findIndex(x => /Orc Soldier/.test(x.name)));
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        // the state a reload leaves: the question was asked (and saved), never answered
        const realC = window.confirmStyled; window.confirmStyled = () => new Promise(() => {});
        const f = enc().foes[0]; f.attacks[0].inj = 14;
        const realR = window._doInlineRoll; window._doInlineRoll = (d, fav, tn, l, o) => (o && o.foe) ? { featValue: 10, featSpecial: null, featLabel: '10', total: 30, icons: 0, outcome: 'SUCCESS' } : realR(d, fav, tn, l, o);
        foeAttackHero(f.id, 0); await new Promise(r => setTimeout(r, 200));
        window._doInlineRoll = realR; window.confirmStyled = realC; window._pierceAsking = false;
        out.saved = !!(JSON.parse(localStorage.getItem('tor2e-char-' + activeCharId) || '{}').pendingPierce);
        openNavGroup('play'); renderPlay(); await new Promise(r => setTimeout(r, 200));
        const btn = [...document.querySelectorAll('#panel-play button')].find(b => /Answer the Piercing Blow/.test(b.textContent));
        out.offered = !!(btn && btn.checkVisibility());
        out.locked = !document.querySelector('#battle-board [data-bot="board-foe"][onclick]');
        // answer "Take the blow" (an earlier check leaves confirmStyled stubbed, so answer it the same way)
        let asked = ''; window.confirmStyled = async (msg, title, L) => { asked = (L && L.no) || ''; return false; };
        btn.click(); await new Promise(r => setTimeout(r, 500));
        window.confirmStyled = realC; out.asked = asked === 'Take the blow';
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        out.wounded = !!char.wounded; out.cleared = !char.pendingPierce;
      } catch (e) { out.err = String(e && e.message || e); }
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      endEncounter({ fled: true }); char.wounded = false; saveCharacter(); renderPlay();
      return out;`);
    checks.push({ ok: !pierce.err && pierce.saved && pierce.offered && pierce.locked && pierce.asked && pierce.wounded && pierce.cleared,
      msg: `A Piercing Blow left unanswered by a reload is kept, offered again on the battle board, and taken as a Wound when answered (${JSON.stringify(pierce)})` });

    // ---- "Fix everything" from the play-together session (2026-12-27): each a player-visible check ----
    await page.setViewportSize({ width: 340, height: 800 });
    const fx = await safe(reset + `
      const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
      const realRand = Math.random, realModal = window.showModal, realPrompt = window.promptStyled, realAlert = window.alertStyled;
      try {
        char.saga.step = 'location'; char.experienceMode = 'milestone'; char.timeline = []; saveCharacter(); openNavGroup('play');
        // S25 — the suggester reads the story's own words (a crypt, a curse) as well as the land
        const w0 = (_foePoolWeights(foeContext()).undead || 0);
        pushBlock('prose', 'note', 'We enter the crypt; a curse hangs on the stones.', 'manual');
        const w1 = (_foePoolWeights(foeContext()).undead || 0);
        out.s25 = w1 - w0 >= 20;
        // P5 — a first fight warns and offers Easier, even for an ordinary fight with followers
        Math.random = () => 0.99;
        const sgFirst = suggestFoes({ pool: 'bandits', tier: 0 });
        out.p5warn = sgFirst.minions.length > 0 && sgFirst.why.some(x => /first fight/i.test(x));
        openBestiary(); await wait(100);
        renderFoeSuggest({ pool: 'bandits', tier: 0 }); await wait(50);
        const easier = document.querySelector('#foe-suggest [data-bot="foe-easier"]');
        out.p5easier = !!(easier && !easier.hidden);
        if (easier) easier.click(); await wait(50);
        out.p5alone = window._foeSug && window._foeSug.minions.length === 0;
        // S24 — "Something else" never breaks inside a word (all three buttons shown, on a narrow phone)
        renderFoeSuggest({ pool: 'bandits', tier: 1 }); await wait(50);
        const se = [...document.querySelectorAll('#foe-suggest .foe-sug-row button')].find(b => /Something/.test(b.textContent));
        const tn = [...se.childNodes].find(n => n.nodeType === 3 && /Something/.test(n.textContent));
        const rg = document.createRange(); const i0 = tn.textContent.indexOf('Something'); rg.setStart(tn, i0); rg.setEnd(tn, i0 + 9);
        out.s24 = rg.getClientRects().length === 1; out.s24w = se.getBoundingClientRect().width;
        Math.random = realRand;
        logTimeline('combat', 'Won the fight after 2 rounds — Orc Soldier (1 slain).');
        out.p5later = !suggestFoes({ pool: 'bandits', tier: 1 }).why.some(x => /first fight/i.test(x));
        document.getElementById('bestiary-overlay').classList.remove('show');
        // S12 — the feather asks about the skill rolled
        out.s12 = _quillPrompt({ text: 'Your Hunting roll succeeds — the Mishap goes your way.' }) === 'How did you track it down?';
        // B1 — the feather says what it does
        playSay('A line to write about.'); renderPlay(); await wait(50);
        const q = [...document.querySelectorAll('#play-body .beat-quill:not(.beat-spark)')].pop();
        out.b1 = !!q && /Write/.test(q.textContent);
        // S15 — a milestone claimed just before the screen clears for a new place survives the clearing
        playSay('You reach the gate.');
        offerMilestone('Complete a meaningful journey'); playClearFeed();
        out.s15 = _playFeed.some(f => /Milestone/.test(f.text));
        // B4 — while lines wait, the milestone box does not compete with Read on
        char.milestonesDue = [{ name: "Complete a patron's mission", sp: 1, ap: 1 }]; saveCharacter();
        playSay('One.'); playSay('Two.'); playSay('Three.'); renderPlay(); await wait(50);
        const ms = document.querySelector('#play-body .ms-banner, #play-body .ms-fold');
        out.b4 = document.getElementById('play-body').classList.contains('beats-waiting') && (!ms || !ms.checkVisibility());
        char.milestonesDue = []; for (let k = 0; k < 10 && document.querySelector('.story-beat.waiting'); k++) playNextBeat();
        // S19 — reopening the app: the newest results after your own last line are on the Story screen
        playSay('The Oracle answers: No — and worse. Betray · Deceptive · Enemy.', 'story', 'The Oracle answers No: Betray · Deceptive · Enemy.');
        _playFeed.length = 0; sagaState().sessionDay = new Date().toDateString(); sagaState().inSession = true; sagaState().lastLine = null;
        playWelcomeBack(); await wait(50);
        out.s19 = _playFeed.some(f => /Just before you stopped/.test(f.text) && /Betray/.test(f.text));
        // B2 — a failed Marching Test reads "Slow going", not failing and succeeding at once
        showRollMoment({ label: 'Travel · Marching Test', outcome: 'FAIL', total: 8, tn: 13, feat: 4, dice: [2, 3] }); await wait(30);
        out.b2 = ((document.querySelector('#roll-moment .rm-word') || {}).textContent || '') === 'Slow going';
        if (typeof closeRollMoment === 'function') closeRollMoment();
        // S11 — the roll lesson comes at the first roll, before the road's
        { const all = JSON.parse(localStorage.getItem('tor2e-explained') || '{}'); all[activeCharId] = { solo_start: 1 }; localStorage.setItem('tor2e-explained', JSON.stringify(all)); }
        window._teachShownAt = null; const st0 = sagaState().step; sagaState().step = 'journey'; char.journey = Object.assign({}, char.journey, { active: true });
        if (!history.length) history.unshift({ label: 'Travel', outcome: 'FAIL', total: 8, tn: 13 });
        out.s11k = teachDue(false); out.s11 = out.s11k === 'roll';
        out.s7 = /decides how far you get/.test(TEACH.road[2]);
        sagaState().step = st0; char.journey.active = false;
        // S5 — "How far is it?" leads with the map's distance; the rest step back
        let farBtns = null;
        window.promptStyled = async () => 'Rivendell';
        window.showModal = async (o) => { if (/How far/.test(o.title || '')) { farBtns = o.buttons; } return null; };
        char.journey = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.journey)); sagaState().step = 'haven'; char.safeHaven = 'Bree'; saveCharacter();
        await playSetOut();
        out.s5 = !!farBtns && farBtns.filter(b => !b.secondary && !b.cancel && b.value !== null).length === 1 && /By the map/.test(farBtns[0].label);
        window.showModal = realModal; window.promptStyled = realPrompt;
        // B3 — the long task's risk choices say what they cost, in plain words
        out.b3 = /each miss hurts/.test(document.querySelector('#se-risk-pick [data-val="hazardous"]').textContent) && /Begin the long task/.test(document.querySelector('#se-setup-card').textContent);
        // S13 — the journal box is not an autofill field
        openNavGroup('journal'); await wait(100);
        const ta = document.querySelector('#panel-chronicle textarea'); ta.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); ta.focus();
        out.s13 = ta.getAttribute('autocomplete') === 'off'; ta.blur(); openNavGroup('play');
        // S23 — the Rest card's bed is drawn, not an emoji
        out.s23 = !!EMOJI_ICON['🛏'];
        // S1 — the two hero rows say what each does
        out.s1 = [...document.querySelectorAll('#menu-overlay button, .menu button')].some(b => /New blank hero/.test(b.textContent) && /build your own/.test(b.textContent));
        // S4 — the header covers the status bar when the page scrolls under it
        out.s4 = [...document.styleSheets].some(ss => { try { return [...ss.cssRules].some(r => /\\.header/.test(r.selectorText || '') && /safe-top/.test(r.style && r.style.marginTop || '')); } catch (e) { return false; } });
      } catch (e) { out.err = String(e && e.stack || e).slice(0, 300); }
      Math.random = realRand; window.showModal = realModal; window.promptStyled = realPrompt; window.alertStyled = realAlert;
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      return out;`);
    await page.setViewportSize({ width: 390, height: 844 });
    const fxk = k => !fx.err && fx[k] === true;
    checks.push({ ok: fxk('s25'), msg: `S25: the foe suggester reads the story's own words — a crypt and a curse point to the restless dead (${JSON.stringify(fx)})` });
    checks.push({ ok: fxk('p5warn') && fxk('p5easier') && fxk('p5alone') && fxk('p5later'), msg: 'P5: a first fight warns, and Easier (even on an ordinary fight with followers) brings one foe; later fights do not warn' });
    checks.push({ ok: fxk('s24'), msg: 'S24: "Something else" under the foe suggestion never breaks inside the word' });
    checks.push({ ok: fxk('s12') && fxk('b1'), msg: 'S12 + B1: the feather says "Write" and asks about the skill rolled ("How did you track it down?")' });
    checks.push({ ok: fxk('s15') && fxk('b4'), msg: 'S15 + B4: a milestone claimed as you arrive survives the new place clearing the screen, and waits while lines are still to read' });
    checks.push({ ok: fxk('s19'), msg: 'S19: reopening the app shows the newest results "just before you stopped", not only your last own line' });
    checks.push({ ok: fxk('b2') && fxk('s11') && fxk('s7'), msg: 'B2 + S7 + S11: a failed march reads "Slow going", the road lesson says why the Travel roll comes first, and the roll lesson comes at the first roll (' + JSON.stringify({ b2: fx.b2, s11: fx.s11, k: fx.s11k, s7: fx.s7 }) + ')' });
    checks.push({ ok: fxk('s5') && fxk('b3'), msg: 'S5 + B3: "How far is it?" leads with the map\'s distance only, and the long task\'s risks say what they cost' });
    checks.push({ ok: fxk('s13') && fxk('s23') && fxk('s1') && fxk('s4'), msg: 'S13 + S23 + S1 + S4: no autofill on the journal box, the bed is drawn, the hero rows say what they do, the header covers the status bar' });

    // ---- "Fix everything", part 2: the Fellowship Phase recap and song title, a remembered choice, one fold arrow ----
    const fx2 = await safe(reset + `
      const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
      const oa = window.alertStyled, op = window.promptStyled, om = window.showModal, osb = window.sagaBegin;
      try {
        openNavGroup('play');
        // P4 + P3 — the recap names the Hope that came back; an untitled song is asked for its name
        char.hopeCur = 1; saveCharacter();
        openFPWizard(true); fpState.phaseType = 'ordinary';
        fpApplyRecovery();
        fpState.selectedUndertakings = ['write-a-song'];
        let asked = false; window.promptStyled = async (msg) => { if (/no title/.test(msg)) { asked = true; return 'The Lay of the Lonely Hill'; } return null; };
        window.alertStyled = () => {};
        await fpComplete();
        const recap = (_playFeed.filter(l => /The rest is over/.test(l.text || '')).pop() || {}).text || '';
        out.p4 = /Hope/.test(recap);
        out.p3 = asked && (char.songs || []).some(s => s.title === 'The Lay of the Lonely Hill');
        window.promptStyled = op; window.alertStyled = oa;
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        // S2 — beginning the story with the answer already known says so
        char.playWhere = ''; char.saga.started = false; char.striderMode = true; saveCharacter();
        window.sagaBegin = async () => { char.saga.started = true; saveCharacter(); };
        _playFeed.length = 0; await playBeginStory();
        out.s2 = _playFeed.some(f => /as chosen before/.test(f.text));
        window.sagaBegin = osb;
        // A milestone claimed at once carries its own Undo in the story line: the yellow note with Undo
        // sat over the bottom of the screen and hid the next button (fresh beginners, 2026-12-27)
        char.experienceMode = 'milestone'; char.milestonesDue = []; char.skillPts = 0; char.saga.started = true; saveCharacter();
        document.querySelectorAll('.toast').forEach(t => t.remove());
        playSay('You win through.'); offerMilestone('Survive a dangerous combat'); renderPlay(); await wait(80);
        const sp1 = (parseInt(char.skillPts) || 0) + (parseInt(char.advPts) || 0);
        out.msToast = [...document.querySelectorAll('.toast')].some(t => /Milestone/.test(t.textContent));
        const ub = [...document.querySelectorAll('#play-body .ms-undo')].pop();
        out.msUndo = !!ub; if (ub) ub.click(); await wait(80);
        out.msBack = (parseInt(char.skillPts) || 0) + (parseInt(char.advPts) || 0) < sp1 && !document.querySelector('#play-body .ms-undo');
        // One fold arrow beside a card title on the Story screen's fight (the title's own and the button's)
        addFoeFromBestiary(allBestiary().findIndex(x => /Orc Soldier/.test(x.name)));
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        openNavGroup('play'); renderPlay(); await wait(100);
        document.querySelector('#battle-board .bb-acts .btn-quiet').click(); await wait(100);
        const h = [...document.querySelectorAll('#panel-play .card-title')].find(e => /Encounter/.test(e.textContent));
        const arrows = h ? [h, ...h.querySelectorAll('*')].filter(e => ['::before', '::after'].some(pe => /⌄/.test(getComputedStyle(e, pe).content))).length : -1;
        out.arrows = arrows; out.oneArrow = arrows === 1;
        document.getElementById('play-fight').classList.remove('show-numbers');
        endEncounter({ fled: true });
      } catch (e) { out.err = String(e && e.stack || e).slice(0, 300); }
      window.alertStyled = oa; window.promptStyled = op; window.showModal = om; window.sagaBegin = osb;
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      return out;`);
    checks.push({ ok: !fx2.err && fx2.p4 && fx2.p3, msg: `P4 + P3: the Fellowship Phase recap names the Hope that came back, and a song with no title is asked for one (${JSON.stringify(fx2)})` });
    checks.push({ ok: !fx2.err && fx2.msUndo && !fx2.msToast && fx2.msBack, msg: `A milestone claimed at once has Undo in its own story line (no note over the buttons), and Undo takes the points back (${JSON.stringify({ u: fx2.msUndo, t: fx2.msToast, b: fx2.msBack })})` });
    checks.push({ ok: !fx2.err && fx2.s2, msg: 'S2: beginning the story when the phone already knows you play alone says so, and where to change it' });
    checks.push({ ok: !fx2.err && fx2.oneArrow, msg: `One fold arrow beside a card title (the title's own arrow and the fold button's used to show together) (${fx2.arrows})` });

    // ---- The end of a fight is read, not hidden (play-together 2026-12-27) ----
    // The final blow and the Oracle's "it stays down" were counted as read when the board went, so the
    // Story screen jumped to "The fight is won". The Oracle's answer was also written twice in the journal.
    const fend = await safe(reset + `
      const out = {}; const wait = ms => new Promise(r => setTimeout(r, ms));
      const real = window._doInlineRoll, realT = window._tellingResult;
      try {
        char.saga.step = 'location'; char.experienceMode = 'milestone'; saveCharacter(); openNavGroup('play');
        addFoeFromBestiary(allBestiary().findIndex(x => /Barrow-wight/.test(x.name)));
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        openNavGroup('play'); renderPlay(); await wait(100);
        const f = enc().foes[0]; enc().terrorDone = {}; enc().terrorDone[f.id + ':0'] = true; f.endCur = 1; saveCharacter(); renderBattleBoard();
        window._fellAskOff = false;
        window._doInlineRoll = (d, fav, tn, l, o) => (o && o.foe) ? real(d, fav, tn, l, o) : { featValue: 8, featSpecial: null, featLabel: '8', total: 20, icons: 0, outcome: 'SUCCESS', dice: [6, 5] };
        window._tellingResult = (q, c) => { const r = realT(q, c); r.answer = 'NO'; return r; };
        const j0 = journal.entries.length;
        document.querySelector('#battle-board [data-bot="board-foe"][onclick]').click();
        let btn = null; for (let k = 0; k < 30 && !btn; k++) { await wait(100); btn = [...document.querySelectorAll('.menu-overlay.show button')].find(b => /Ask the Oracle/.test(b.textContent)); }
        btn.click(); await wait(600);
        window._doInlineRoll = real; window._tellingResult = realT;
        renderPlay(); await wait(80);
        const seen = [];
        for (let k = 0; k < 6; k++) { seen.push([...document.querySelectorAll('#play-body .play-feed .beat-cur')].map(e => e.innerText).join(' / ')); if (!document.querySelector('.story-beat.waiting')) break; playNextBeat(); await wait(40); }
        out.blowFirst = /Slain/.test(seen[0] || '');
        out.oracleSeen = seen.some(t => /does it rise again\\? No/.test(t));
        out.wonLast = /fight is won/.test(seen[seen.length - 1] || '');
        const added = journal.entries.slice(j0).map(e => e.text);
        out.oracleOnce = added.filter(t => /rise again/i.test(t)).length === 1 && !added.some(t => /Telling Table|dice that answer/.test(t));
      } catch (e) { out.err = String(e && e.message || e); }
      window._fellAskOff = true; window._doInlineRoll = real; window._tellingResult = realT;
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      if (enc().foes && enc().foes.length) endEncounter({ fled: true });
      return out;`);
    checks.push({ ok: !fend.err && fend.blowFirst && fend.oracleSeen && fend.wonLast, msg: `When a fight ends on the board, the final blow and the Oracle's answer are read before "The fight is won" (${JSON.stringify(fend)})` });
    checks.push({ ok: !fend.err && fend.oracleOnce, msg: 'A Deathless Oracle answer is written once in the journal, in story words (no rules line, no gloss)' });

    // On a phone, every text box is at least 16px, even one with an inline font-size: iPhone zooms in on
    // a smaller box, and with pinch-zoom off the page stayed zoomed and pushed sideways (2026-12-27).
    const tctx = await browser.newContext({ serviceWorkers: 'block', hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    await tctx.addInitScript(() => { try { localStorage.setItem('tor2e-tutorial', JSON.stringify({ offered: true })); } catch (e) {} window._storyHopeOff = true; window._knockOff = true; window._fellAskOff = true; });
    await tctx.route('**/sw.js', r => r.abort()); await tctx.route(/firebasejs/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    const tp = await tctx.newPage();
    await tp.goto(baseUrl + '/character-tracker.html', { waitUntil: 'load' });
    await tp.waitForFunction(() => typeof window.renderReference === 'function', { timeout: 8000 }).catch(() => {});
    const touchFont = await tp.evaluate(async () => {
      const out = {}; try {
        out.coarse = matchMedia('(pointer: coarse)').matches;
        loadPregen(4); setStriderMode(true); const s = sagaState(); s.started = true; s.step = 'location'; saveCharacter(); openNavGroup('play');
        playSay('A line to write about.'); renderPlay(); window._chEdit = true; openNavGroup('journal'); renderChronicle(); await new Promise(r => setTimeout(r, 400));
        const row = [...document.querySelectorAll('#ch-timeline .ch-row')].filter(r => r.checkVisibility()).pop();
        row.querySelector('.blk-more').click();
        [...row.querySelectorAll('.blk-tools button')].find(b => /Add a line/.test(b.textContent)).click();
        await new Promise(r => setTimeout(r, 200));
        const ta = document.querySelector('#ch-timeline textarea[id^="ch-desc-"]');
        out.inline = ta.style.fontSize; out.px = parseFloat(getComputedStyle(ta).fontSize);
        out.small = [...document.querySelectorAll('input, textarea, select')].filter(e => e.checkVisibility() && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id || e.className).slice(0, 5);
      } catch (e) { out.err = String(e && e.message || e); } return out; });
    await tctx.close();
    checks.push({ ok: !touchFont.err && touchFont.coarse && touchFont.px >= 16 && !touchFont.small.length,
      msg: `On a phone the journal's writing box (and every visible text box) is at least 16px, so iPhone does not zoom in on it (${JSON.stringify(touchFont)})` });

    // The folded fight heading in "The story so far" (a sheet): `.menu button` made the rename pencil a
    // full-width block, the title was squeezed to nothing and ran over its summary (play session S34);
    // and a fight line read "Slain!: The Barrow-wight falls" (S35).
    const cgHead = await page.evaluate(async () => {
      const out = {}; try {
        loadPregen(4); setStriderMode(true); const s = sagaState(); s.started = true; s.step = 'location'; saveCharacter();
        const sc = ensureActiveScene();
        journal.combatGroups = [{ id: 'cgT', sceneId: sc.id, title: '⚔️ Combat vs Barrow-wight', renamed: false, collapsed: false, ongoing: false, summary: '1 foe · 1 slain · 3 rounds', startSnap: {} }];
        journal.activeCombatId = 'cgT'; pushBlock('auto', 'dice', 'A blow lands.'); journal.activeCombatId = null; saveJournal();
        openNavGroup('play'); renderPlay(); openStorySheet(); await new Promise(r => setTimeout(r, 400));
        const head = [...document.querySelectorAll('#story-sheet-overlay .st-fight > summary')].pop();
        const t = head.querySelector('.st-fight-t').getBoundingClientRect(), m = head.querySelector('.st-fight-s').getBoundingClientRect();
        const ov = !(t.right <= m.left + 1 || m.right <= t.left + 1 || t.bottom <= m.top + 1 || m.bottom <= t.top + 1);
        out.titleW = Math.round(t.width); out.overlap = ov;
        closeStorySheet();
        out.plain = _bbPlain('<b>Slain!</b> The Barrow-wight falls', 'Barrow-wight');
        out.plainHit = _bbPlain('<b>Hit</b> The Barrow-wight loses 6 Endurance', 'Barrow-wight');
      } catch (e) { out.err = String(e && e.message || e); } return out; });
    checks.push({ ok: !cgHead.err && cgHead.titleW >= 80 && !cgHead.overlap && !/!:/.test(cgHead.plain) && /^Hit: /.test(cgHead.plainHit),
      msg: `In "The story so far" the fight heading has room and does not run over its summary; a fight line never reads "Slain!:" (${JSON.stringify(cgHead)})` });

    // A colour line after a roll is about the hero, never a thing in the place: the app does not know
    // where you are, so "the glint of steel among the trees" in a stone hall, "their arms stay folded"
    // or "rain turns the road to mud" in Moria contradicted the scene and invented facts (play session S30).
    const colour = await page.evaluate(() => {
      const lines = [];
      Object.values(ATTEMPT_COLOUR).forEach(c => lines.push(...c.ok, ...c.fail));
      const m = String(playTravel).match(/const mc = ok \? \[([^\]]*)\] : \[([^\]]*)\]/);
      const march = m ? (m[1] + ',' + m[2]).match(/'[^']*'/g).map(t => t.slice(1, -1)) : [];
      const place = /\b(trees?|birds?|twig|dog|deer|hills?|dusk|steel|arms|rain|wind|weather|mud|dust|leaf|fire|light|stone|grunt|heave|fever|bleeding|breathing)\b/i;
      const all = lines.concat(march);
      return { n: lines.length, march: march.length, bad: all.filter(t => place.test(t)) };
    });
    checks.push({ ok: colour.n === 48 && colour.march === 8 && !colour.bad.length,
      msg: `Colour lines after a roll name no thing in the place (48 attempt lines, 8 march lines) (${JSON.stringify(colour)})` });

    // Try something → Something else… lists every skill as something a hero does, and the Skills page says
    // what each skill is for (play session S38: "I didn't know I need to use the Hunting skill").
    const skillHelp = await page.evaluate(async () => {
      const out = {}; try {
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        loadPregen(4); setStriderMode(true); const s = sagaState(); s.started = true; s.step = 'location'; s.failedAt = null; saveCharacter(); render();
        openNavGroup('play'); renderPlay();
        playAttempt(); await new Promise(r => setTimeout(r, 250));
        const btns = () => [...document.querySelectorAll('.menu-overlay.show button')];
        const more = btns().find(b => /Another skill/.test(b.textContent));
        out.more = !!more; if (!more) return out;
        more.click(); await new Promise(r => setTimeout(r, 250));
        const labels = btns().map(b => (b.getAttribute('aria-label') || b.textContent).trim());
        out.n = labels.filter(t => / · [A-Z]/.test(t)).length;
        const hunt = btns().find(b => /Follow tracks.* · Hunting/.test(b.getAttribute('aria-label') || b.textContent));
        out.hunt = !!hunt; if (!hunt) return out;
        hunt.click(); await new Promise(r => setTimeout(r, 400));
        while (document.querySelector('.story-beat.waiting')) { playNextBeat(); await new Promise(r => setTimeout(r, 30)); }
        const line = [...document.querySelectorAll('#play-body .play-feed > *')].map(e => e.innerText).filter(t => /Follow tracks/.test(t)).pop() || '';
        out.line = line.slice(0, 120);
        out.meaning = /pick up the trail|trail goes cold/.test(line);
        out.food = /nothing to eat/.test(line);
        openPeek('hero', 'skills'); await new Promise(r => setTimeout(r, 400));
        const rows = [...document.querySelectorAll('.menu-overlay.show button.s-skill')].filter(b => !/^(Axes|Bows|Spears|Swords)/.test(b.textContent.trim()));
        out.rows = rows.length;
        out.withFor = rows.filter(b => { const f = b.querySelector('.s-for'); return f && f.textContent.trim().length > 3 && f.getBoundingClientRect().top > b.querySelector('.s-nm').getBoundingClientRect().top + 4; }).length;
        out.huntFor = (rows.find(b => /Hunting/.test(b.textContent)) || {}).textContent || '';
        if (typeof closePeek === 'function') closePeek();
      } catch (e) { out.err = String(e && e.message || e); } return out; });
    // Play session S50: the skill list as picture cards — 2 a row on a phone, 4 on a tablet, best first
    const cardGrid = async () => page.evaluate(async () => {
      const out = {}; try {
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        loadPregen(4); setStriderMode(true); const s = sagaState(); s.started = true; s.step = 'location'; s.failedAt = null; saveCharacter(); render();
        openNavGroup('play'); renderPlay();
        playAttempt(); await new Promise(r => setTimeout(r, 250));
        const more = [...document.querySelectorAll('.menu-overlay.show button')].find(b => /Another skill/.test(b.textContent));
        more.click(); await new Promise(r => setTimeout(r, 250));
        const cards = [...document.querySelectorAll('.menu-overlay.show .skill-card')];
        out.n = cards.length;
        out.cols = new Set(cards.map(c => Math.round(c.getBoundingClientRect().left))).size;
        out.full = cards.every(c => c.querySelector('svg use') && c.querySelector('strong') && (c.querySelector('small') || {}).textContent);
        const r = k => (_heroSkill(k) || {}).rating || 0;
        const names = cards.map(c => c.querySelector('strong').textContent);
        out.bestFirst = cards.slice(0, 3).every(c => c.classList.contains('best')) && r(names[0]) >= Math.max(...names.slice(3).map(r));
        out.fits = cards.every(c => { const b = c.getBoundingClientRect(); return b.right <= innerWidth + 1 && c.scrollWidth <= c.clientWidth + 2; });
        const nm = [...document.querySelectorAll('.menu-overlay.show button')].find(b => b.textContent.trim() === 'Never mind'); nm && nm.click();
      } catch (e) { out.err = String(e && e.message || e); } return out; });
    const cgPhone = await cardGrid();
    await page.setViewportSize({ width: 820, height: 1180 });
    const cgTab = await cardGrid();
    await page.setViewportSize({ width: 390, height: 844 });
    checks.push({ ok: !cgPhone.err && !cgTab.err && cgPhone.n === 18 && cgPhone.cols === 2 && cgTab.cols === 4 && cgPhone.full && cgPhone.bestFirst && cgPhone.fits && cgTab.fits,
      msg: `Another skill… shows 18 picture cards (icon, name, what it is for), 2 a row on a phone and 4 on a tablet, your best three first (${JSON.stringify({ cgPhone, cgTab })})` });
    checks.push({ ok: !skillHelp.err && skillHelp.more && skillHelp.n === 18 && skillHelp.hunt && skillHelp.meaning && !skillHelp.food && skillHelp.rows === 18 && skillHelp.withFor === 18 && /track/.test(skillHelp.huntFor),
      msg: `Try something → Another skill… lists all 18 skills as actions, the roll says what it means, and every skill on the Skills page says what it is for, under its name (${JSON.stringify(skillHelp)})` });

    // ---- Guided turns: each step of a turn at a place is its own card (play-together 2026-12-27) ----
    const tline = await page.evaluate(async () => {
      const out = {}; const saved = JSON.stringify(char.saga || {}), jr = JSON.stringify(char.journey || {});
      const wait = ms => new Promise(r => setTimeout(r, ms));
      try {
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        window._guidedOff = false; try { localStorage.removeItem('tor2e-turnline'); } catch (e) {}
        const s = sagaState(); s.started = true; s.step = 'location'; s.scene = null; s.turn = null; s.lookedAt = '';
        s.premise = 'Find the missing Ranger';
        char.journey = { active: false, destination: 'Bree' }; saveCharacter();
        _playFeed.length = 0; window._beatSeen = 0; openNavGroup('play'); renderPlay();
        const card = () => document.querySelector('#play-body [data-bot="guided-turn"]');
        const step = () => (card() || { dataset: {} }).dataset.step || 'none';
        const cards = () => [...document.querySelectorAll('#play-body .guided-turn > .play-choices button.ccard')].map(b => b.dataset.botShort);
        // Want: the story's wants as chips, your own words, Skip — and none of the usual cards
        out.want = step(); out.wantChips = [...card().querySelectorAll('.gt-chip')].map(b => b.textContent);
        out.noCards = document.querySelectorAll('#play-body > .play-choices').length === 0;
        out.lit = (card().querySelector('.gt-step.on') || {}).textContent;
        card().querySelector('.gt-chip.primary').click(); await wait(30);
        out.wantNotYet = !/wants to follow the errand/.test(_playFeed.map(f => f.text).join(' '));
        // Do: three cards worded for the want, the rest behind "Something else…"
        out.do = step(); out.doCards = cards();
        out.doWant = /follow the errand/.test(card().textContent);
        out.rest = (card().querySelector('.gt-all summary') || {}).textContent || '';
        out.restHasHome = !!card().querySelector('.gt-all button[onclick="playHeadHome()"]');
        // the result moves on to Write and opens the writing box under it
        card().querySelector('button.ccard[onclick*="playLookAround"]').click(); await wait(60);
        while (document.querySelector('.story-beat.waiting')) { playNextBeat(); await wait(20); }
        out.wantLine = /wants to follow the errand/.test(_playFeed.map(f => f.text).join(' '));
        out.write = step(); out.box = !!document.getElementById('play-quill-ta');
        out.boxPrompt = (document.getElementById('play-quill-ta') || {}).placeholder || '';
        out.writeSkip = !card().querySelector('[data-bot="guided-skip"]') && !!document.querySelector('.quill-box [data-bot="guided-skip-box"]');
        // writing a line ends the turn: back to Want, and the want carries on ("Still: …")
        document.getElementById('play-quill-ta').value = 'Old cart tracks lead north.';
        playQuillSave(window._playQuillN); await wait(30);
        out.after = step(); out.still = /^Keep going: follow the errand/.test((card().querySelector('.gt-chip.primary') || {}).textContent || '');
        out.journal = journal.entries.some(e => /Old cart tracks lead north/.test(e.text || ''));
        // keeping the same want does not write it into the journal again
        const nWant = _playFeed.filter(f => /wants to follow the errand/.test(f.text)).length;
        card().querySelector('.gt-chip.primary').click(); await wait(30);
        out.noRepeat = _playFeed.filter(f => /wants to follow the errand/.test(f.text)).length === nWant;
        // Skip on Write goes on to the next turn; your own words work too
        card().querySelector('button.ccard[onclick*="playLookAround"]').click(); await wait(60);
        while (document.querySelector('.story-beat.waiting')) { playNextBeat(); await wait(20); }
        document.querySelector('.quill-box [data-bot="guided-skip-box"]').click(); await wait(30);
        out.skipped = step() === 'want' && !document.getElementById('play-quill-ta');
        document.getElementById('gt-want').value = 'learn who broke the sword'; guidedWantOwn(); await wait(30);
        out.own = step() === 'do' && /learn who broke the sword/.test(card().textContent);
        // a roll from the skill list at Want also moves on to Write; after a reload the guide still follows
        guidedSkipWrite(); await wait(20); guidedBack(); await wait(20);
        playSay('Your Athletics roll: you climb the wall.'); renderPlay(); await wait(20);
        out.trayWrite = step() === 'write';
        guidedSkipWrite(); await wait(20);
        sagaState().turn.step = 'do'; window._gtBaseKey = undefined; _playFeed.length = 0; _playFeedN = 0; window._beatSeen = 0; renderPlay();
        playSay('After the reload, a result.'); renderPlay(); await wait(20);
        out.reload = step() === 'write';
        guidedSkipWrite(); await wait(20);
        // not on the road, not when the menu turns it off; the first lesson names the four steps
        s.step = 'journey'; char.journey = { active: true, destination: 'Bree', totalHexes: 4, currentHex: 1 }; saveCharacter(); renderPlay();
        out.road = !card();
        s.step = 'location'; char.journey = { active: false, destination: 'Bree' }; saveCharacter();
        toggleTurnLine(); out.off = !card() && document.querySelectorAll('#play-body > .play-choices button.ccard').length > 3;
        toggleTurnLine(); out.on = !!card();
        // a new place starts at Want
        char.journey = { active: false, destination: 'Weathertop' }; saveCharacter(); renderPlay();
        out.newPlace = step();
        out.teach = /four steps/.test(TEACH.start[2]) && /Want/.test(TEACH.start[2]) && /Write/.test(TEACH.start[2]);
        // Yes or no? shows openers that start the question, and three words for an idea
        playAsk(); await wait(250);
        const chips = [...document.querySelectorAll('.menu-overlay.show .ask-chip')];
        out.chips = chips.map(c => c.textContent);
        const dlg = document.querySelector('.menu-overlay.show .menu') || document.querySelector('.menu-overlay.show');
        out.narrow = chips.length > 0 && chips.every(c => c.getBoundingClientRect().width < dlg.getBoundingClientRect().width * 0.7);
        const did = chips.find(c => /^Did/.test(c.textContent)); did && did.click();
        const inp = document.getElementById('styled-modal-input'); out.input = [inp.value, inp.selectionStart];
        document.querySelector('.menu-overlay.show .ask-words').click();
        out.words = /·.*·/.test((document.querySelector('.menu-overlay.show .ask-words-out') || {}).textContent || '');
        out.checkHere = /check here/.test((document.querySelector('.menu-overlay.show') || {}).textContent || '');
        const cancel = [...document.querySelectorAll('.menu-overlay.show button')].find(b => b.textContent.trim() === 'Cancel'); cancel && cancel.click();
        await wait(50);
      } catch (e) { out.err = String(e && e.message || e); }
      window._guidedOff = true; window._playQuillN = null;
      char.saga = JSON.parse(saved); char.journey = JSON.parse(jr); _playFeed.length = 0; saveCharacter(); renderPlay();
      return out; });
    const tk = !tline.err;
    checks.push({ ok: tk && tline.want === 'want' && tline.lit === 'Want' && tline.noCards && tline.wantChips.length >= 3 && /^Follow my errand\s*Find the missing Ranger/.test(tline.wantChips[0]) && tline.wantLine &&
        tline.do === 'do' && tline.doCards.join(',') === 'Ask the world,Try it,Look for ideas' && tline.doWant && /Other choices/.test(tline.rest) && tline.wantNotYet && tline.restHasHome,
      msg: `Guided turns at a place: Want asks what the hero wants (the errand first) instead of showing every card; Do then offers three cards for it, the rest behind "Something else…" (${JSON.stringify(tline)})` });
    checks.push({ ok: tk && tline.write === 'write' && tline.box && /three words/.test(tline.boxPrompt) && tline.writeSkip && tline.after === 'want' && tline.still && tline.journal && tline.noRepeat && tline.skipped && tline.own,
      msg: `A result opens the writing box under it (Write, with Skip); writing or skipping starts the next turn at Want, the want carries on, and your own words work (${JSON.stringify(tline)})` });
    checks.push({ ok: tk && tline.road && tline.off && tline.on && tline.newPlace === 'want' && tline.teach && tline.trayWrite && tline.reload,
      msg: `Guided turns stay off the road, can be switched off in the menu, start at Want in a new place, follow a roll from the skill list and a reload, and the first lesson names the four steps (${JSON.stringify(tline)})` });
    // ---- The Write step follows the newest line (play session S47, S53, S54) ----
    const gnew = await page.evaluate(async () => {
      const out = {}; const saved = JSON.stringify(char.saga || {}), jr = JSON.stringify(char.journey || {});
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const read = async () => { while (document.querySelector('.story-beat.waiting')) { playNextBeat(); await wait(15); } };
      try {
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        window._guidedOff = false; try { localStorage.removeItem('tor2e-turnline'); } catch (e) {}
        const s = sagaState(); s.started = true; s.step = 'location'; s.scene = null; s.turn = null; s.premise = 'Find the missing Ranger';
        char.journey = { active: false, destination: 'Fornost' }; saveCharacter();
        _playFeed.length = 0; window._beatSeen = 0; window._playQuillN = null; openNavGroup('play'); renderPlay();
        const card = () => document.querySelector('#play-body [data-bot="guided-turn"]');
        const step = () => (card() || { dataset: {} }).dataset.step || 'none';
        card().querySelector('.gt-chip.primary').click(); await wait(30);
        // a result, then a second line after it (an Ill-Fortune roll): the box and Words move to the newest
        playSay('Your Stealth roll fails.'); renderPlay(); await read();
        const first = window._playQuillN;
        playSay('Ill-Fortune: a loose stone clatters.'); renderPlay(); await read();
        const newest = _playFeedN; out.newest = newest;
        out.moved = window._playQuillN === newest && first !== newest;
        out.wordsAt = (card().querySelector('button[onclick^="playSpark"]') || { getAttribute: () => '' }).getAttribute('onclick');
        out.boxUnderNewest = !!document.querySelector(`[data-n="${newest}"] #play-quill-ta`) || (document.getElementById('play-quill-ta') && window._playQuillN === newest);
        // writing under the newest line ends the turn
        document.getElementById('play-quill-ta').value = 'A voice inside calls out.'; playQuillSave(window._playQuillN); await wait(30);
        out.after = step();
        // after a fight: the box was closed; the line that ends the fight gets the box
        card().querySelector('.gt-chip.primary').click(); await wait(30);
        playSay('Your Persuade roll fails.'); renderPlay(); await read();
        window._playQuillN = null; playSay('The fight is won.'); renderPlay(); await read();
        out.fightBox = !!document.getElementById('play-quill-ta') && window._playQuillN === _playFeedN;
        out.fightStep = step();
        // a draft in the box is never moved away from under you
        document.getElementById('play-quill-ta').value = 'half a thought'; window._playQuillDraft = 'half a thought';
        const held = window._playQuillN; playSay('Something else happens.'); renderPlay(); await read();
        out.heldStays = window._playQuillN === held;
      } catch (e) { out.err = String(e && e.message || e); }
      window._guidedOff = true; window._playQuillN = null; window._playQuillDraft = '';
      char.saga = JSON.parse(saved); char.journey = JSON.parse(jr); _playFeed.length = 0; saveCharacter(); renderPlay();
      return out; });
    checks.push({ ok: !gnew.err && gnew.moved && gnew.wordsAt === `playSpark(${gnew.newest},'words')` && gnew.boxUnderNewest && gnew.after === 'want' && gnew.fightBox && gnew.fightStep === 'write' && gnew.heldStays,
      msg: `The guided Write step follows the newest line: a second result moves the box and Words to it, writing under it ends the turn, the box opens after a fight, and a draft is never moved (${JSON.stringify(gnew)})` });
    // ---- Guided-turn flow and words (play session S41, S43–S46, S48, S49) ----
    const gflow = await page.evaluate(async () => {
      const out = {}; const saved = JSON.stringify(char.saga || {}), jr = JSON.stringify(char.journey || {});
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const read = async () => { while (document.querySelector('.story-beat.waiting')) { playNextBeat(); await wait(15); } };
      const oM = window.showModal, oR = window._doInlineRoll;
      try {
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        window._guidedOff = false; try { localStorage.removeItem('tor2e-turnline'); } catch (e) {}
        const s = sagaState(); s.started = true; s.step = 'location'; s.scene = null; s.turn = null; s.turnWants = []; s.premise = 'Find the missing Ranger';
        char.journey = { active: false, destination: 'Amon Sul' }; saveCharacter();
        _playFeed.length = 0; window._beatSeen = 0; window._playQuillN = null; openNavGroup('play'); renderPlay();
        const card = () => document.querySelector('#play-body [data-bot="guided-turn"]');
        const chips = () => [...card().querySelectorAll('.gt-chip')].map(b => b.textContent);
        out.noSelfSafe = !card().innerHTML.includes('I am safe');
        // a mis-tap writes nothing into the story or the journal
        [...card().querySelectorAll('.gt-chip')].find(b => /Look for danger/.test(b.textContent)).click(); await wait(20);
        out.misTapSilent = !_playFeed.some(f => /wants to/.test(f.text));
        guidedBack(); await wait(20);
        document.getElementById('gt-want').value = 'find out if the Ranger is alive'; guidedWantOwn(); await wait(20);
        guidedBack(); await wait(20);
        out.chips = chips();
        out.heading = (card().querySelector('.gt-q') || {}).textContent;
        // Keep going goes straight on to Do; acting writes the aim once
        card().querySelector('.gt-chip.primary').click(); await wait(20);
        out.doStep = card().dataset.step;
        out.otherChoices = (card().querySelector('.gt-all summary') || {}).textContent || '';
        window.showModal = async () => 'Awareness';
        window._doInlineRoll = () => ({ outcome: 'SUCCESS', total: 20, tn: 14, icons: 0, feat: 7, dice: [4, 5] });
        card().querySelector('button.ccard[onclick*="playAttempt"]').click(); await wait(80); await read();
        out.aimLines = _playFeed.filter(f => /wants to find out if the Ranger is alive/.test(f.text)).length;
        out.okAside = _playFeed.some(f => /feather beside|Say what success/.test(f.text));
        // the Write step: one Skip (in the box), no second instruction
        out.writeStep = card().dataset.step;
        out.skips = document.querySelectorAll('#play-body [data-bot="guided-skip"], #play-body [data-bot="guided-skip-box"]').length;
        out.cardTip = !!card().querySelector('.gt-tip');
        guidedSkipWrite(); await wait(20);
        card().querySelector('.gt-chip.primary').click(); await wait(20);
        window._doInlineRoll = () => ({ outcome: 'FAIL', total: 6, tn: 14, icons: 0, feat: 3, dice: [1, 2] });
        window.showModal = async () => 'Scan';
        card().querySelector('button.ccard[onclick*="playAttempt"]').click(); await wait(80); await read();
        out.failAside = _playFeed.filter(f => f.kind === 'aside').map(f => f.text).pop() || '';
        out.aimLinesAfter = _playFeed.filter(f => /wants to find out if the Ranger is alive/.test(f.text)).length;
      } catch (e) { out.err = String(e && e.message || e); }
      window.showModal = oM; window._doInlineRoll = oR;
      window._guidedOff = true; window._playQuillN = null; window._playQuillDraft = '';
      char.saga = JSON.parse(saved); char.journey = JSON.parse(jr); _playFeed.length = 0; saveCharacter(); renderPlay();
      return out; });
    checks.push({ ok: !gflow.err && gflow.noSelfSafe && gflow.misTapSilent && /^Keep going: find out if the Ranger is alive/.test(gflow.chips[0] || '') && gflow.chips.some(c => /^Back to: make sure it is safe here/.test(c)) &&
        /^New turn\./.test(gflow.heading || '') && gflow.doStep === 'do' && /^Other choices/.test(gflow.otherChoices) && gflow.aimLines === 1 && gflow.aimLinesAfter === 1 &&
        !gflow.okAside && gflow.writeStep === 'write' && gflow.skips === 1 && !gflow.cardTip && /should cost something/.test(gflow.failAside) && !/feather beside/.test(gflow.failAside),
      msg: `Guided turns: "Keep going" carries the aim, earlier aims stay as "Back to", a mis-tap writes nothing and the aim is written once when acted on, "it is safe here", one Skip and one instruction on Write, "Other choices" (${JSON.stringify(gflow)})` });
    // ---- The Fellowship Phase in short lines, ending on a summary card (play session S55–S58) ----
    const fps = await page.evaluate(async () => {
      const out = {}; const saved = JSON.stringify(char.saga || {});
      const wait = ms => new Promise(r => setTimeout(r, ms));
      try {
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        const s = sagaState(); s.started = true; s.step = 'fellowship'; s.scene = null;
        char.hopeCur = Math.max(0, (parseInt(char.hopeMax) || 10) - 3); char.fatigue = 3; char.shadow = 0; char.fpWizardState = null; saveCharacter();
        _playFeed.length = 0; window._beatSeen = 0; openNavGroup('play');
        openFPWizard(true); await wait(60);
        const st1 = document.getElementById('fp-step-1');
        const above = [...st1.querySelectorAll(':scope > p')].filter(e => e.compareDocumentPosition(st1.querySelector('.opt-card')) & Node.DOCUMENT_POSITION_FOLLOWING).map(e => e.textContent).join(' ');
        out.step1Words = above.split(/\s+/).filter(Boolean).length;
        out.yuleFold = !!st1.querySelector('details.fp-why summary');
        fpSetPhaseType('ordinary'); fpState.step = 2; fpRenderStep(); fpRenderStep2(); await wait(20);
        out.change = (document.querySelector('#fp-hope-recovery .fp-change') || {}).textContent || '';
        out.why = !!document.querySelector('#fp-hope-recovery details.fp-why');
        out.noArith = !/will become|Current:/.test(document.getElementById('fp-hope-recovery').textContent);
        fpState.selectedUndertakings = ['gather-rumours']; fpState.step = 4; fpRenderStep(); fpRenderStep4(); await wait(20);
        const un = document.getElementById('fp-unused');
        out.unused = un && un.style.display !== 'none' ? un.textContent : '';
        const before = journal.entries.length;
        await fpComplete(); await wait(60);
        const feed = _playFeed.map(f => ({ k: f.kind, t: String(f.text) }));
        out.summary = feed.some(f => f.k === 'story' && /fp-sum/.test(f.t) && /The rest is over/.test(f.t));
        out.rumour = (feed.find(f => /A rumour reaches you:/.test(f.t)) || {}).t || '';
        const added = journal.entries.slice(before).map(e => e.text || '');
        out.journalEnds = added.filter(t => /Fellowship Phase ends/.test(t)).length;
        out.journalRumour = added.some(t => /A rumour reaches you: \S+ · \S+/.test(t));
      } catch (e) { out.err = String(e && e.message || e); }
      try { fpClose(); } catch (e) {}
      char.saga = JSON.parse(saved); _playFeed.length = 0; saveCharacter(); renderPlay();
      return out; });
    checks.push({ ok: !fps.err && fps.step1Words <= 14 && fps.yuleFold && /^Hope \d+ → \d+\s*·\s*Fatigue 3 → 0/.test(fps.change.trim()) && fps.why && fps.noArith &&
        /pick one more/.test(fps.unused) && fps.summary && /reaches you:(<\/strong>)? \S+ · \S+ · \S+/.test(fps.rumour) && fps.journalEnds === 1 && fps.journalRumour,
      msg: `Fellowship Phase: one line on Ordinary/Yule (details folded), the rest says only what changes (the reason behind Why?), an unused undertaking is pointed out, Gather Rumours rolls its words, and the phase ends on a summary card, journalled once (${JSON.stringify(fps)})` });
    checks.push({ ok: tk && tline.chips.length === 4 && tline.narrow && tline.input[0] === 'Did  happen here?' && tline.input[1] === 4 && tline.words && tline.checkHere,
      msg: `Yes or no? says to ask about what your hero could check, offers openers that start the question (cursor in the gap) and three words for an idea (${JSON.stringify(tline)})` });

    // Wording from the play session: S29, S36, S42, S59–S61.
    const wd = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const out = {}; const saved = JSON.stringify(char.saga || {}); const savedJ = JSON.stringify(char.journey || {});
      const g0 = window._guidedOff; window._guidedOff = true;
      try {
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        out.poss = possessive("Duinhir 'Eaglenose'");
        const s = sagaState(); s.started = true; s.ended = false; s.step = 'location'; s.scene = null; s.actedAt = null;
        char.journey = Object.assign({}, char.journey || {}, { destination: 'Fornost', active: false }); saveCharacter();
        out.before = _playSituation().text;
        _playFeed.length = 0; window._beatSeen = 0;
        await playLookAround(); await wait(20);
        out.after = _playSituation().text;
        out.lookAside = _playFeed.map(f => String(f.text)).filter(t => /prompt, not a rule/.test(t)).join(' ');
        // Words on a line say what to do with them.
        playSay('A test line.'); const n = _playFeed[_playFeed.length - 1].n;
        playSpark(n, 'words'); await wait(40);
        out.spark = (_playFeed[_playFeed.length - 1].sparks || []).join(' ');
        // Welcome back closes "Last time" with a full stop.
        const sid = ensureActiveScene(); pushBlock('prose', 'note', 'Duinhir turned for home');
        _playFeed.length = 0; playWelcomeBack(); await wait(20);
        out.wb = String((_playFeed.find(f => /Welcome back/.test(String(f.text))) || {}).text || '');
        // The end: one card, no dialog on top, with a way to save the story.
        s.ended = true; s.endedHow = 'Duinhir never found the traitor.';
        char.name = "Duinhir 'Eaglenose'";
        openNavGroup('play'); renderPlay(); await wait(30);
        const body = document.getElementById('play-body');
        out.endTxt = body.textContent;
        out.endSave = !!body.querySelector('[data-bot="end-save"]');
        s.ended = false; s.endedHow = '';
        const pend = sagaEnd(); await wait(400);
        out.dialog = !!document.querySelector('#styled-modal.show, .menu-overlay.show');
        document.querySelectorAll('.menu-overlay.show').forEach(o => { const b = o.querySelector('#styled-modal-input'); if (b) b.value = 'An ending.'; });
      } catch (e) { out.err = String(e && e.message || e); }
      return out; });
    // sagaEnd asks for the last line first — answer it, then look for a second dialog.
    let wdEnd = {};
    try {
      await page.evaluate(() => { const b = [...document.querySelectorAll('.menu-overlay.show button')]; const ok = b.find(x => /^Continue$/.test(x.textContent.trim())); if (ok) ok.click(); });
      await page.waitForTimeout(400);
      wdEnd = await page.evaluate(() => ({ ended: !!(char.saga && char.saga.ended), dialog: [...document.querySelectorAll('.menu-overlay.show')].map(o => o.id).join(','), card: /The tale is told/.test((document.getElementById('play-body') || {}).textContent || '') }));
    } catch (e) { wdEnd.err = String(e && e.message || e); }
    checks.push({ ok: !wd.err && wd.poss === "Duinhir 'Eaglenose\u2019s" && /You have arrived/.test(wd.before) && /You are at Fornost, where your errand led you/.test(wd.after) &&
        /sees, hears or remembers/.test(wd.lookAside) && /sees, hears or remembers/.test(wd.spark) && /Last time: .*for home\. You are/.test(wd.wb) &&
        /Eaglenose\u2019s story/.test(wd.endTxt) && !/''s/.test(wd.endTxt) && wd.endSave,
      msg: `Wording: one possessive for a quoted name, "You are at X" once you have acted there, Oracle words say how to use them, "Last time" ends with a full stop, and the end card has Save a copy (${JSON.stringify(wd)})` });
    checks.push({ ok: !wdEnd.err && wdEnd.ended && wdEnd.card && !wdEnd.dialog,
      msg: `Ending the saga leaves the end card, with no dialog repeating it on top (${JSON.stringify(wdEnd)})` });

    // Checklist run 2026-12-28: the five fixes, each done as a player.
    const ck = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const out = {}; const savedChar = JSON.stringify(char);
      try {
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        // 1 · Get in Position is the hero's roll: Hope asked, automatic Weary, in the roll history.
        if (!(char.band.allies || []).length) addStartingBand();
        char.battle = Object.assign({}, char.battle || {}, { active: false });
        char.weary = false; char.fatigue = 60; saveCharacter();
        const asked = []; const origHope = window.storyHope; window.storyHope = async l => { asked.push(l); };
        const before = history.length;
        try { await beginBattle(); } finally { window.storyHope = origHope; }
        out.hopeAsked = asked.includes('Battle');
        out.inHistory = history.length > before && /Get in Position · Battle/.test(history[0].label);
        const led = JSON.parse(document.body.dataset.botRolls || '[]').slice(-1)[0] || {};
        out.weary = led.weary === true && /Get in Position/.test(led.label || '');
        char.battle.active = false; char.fatigue = 0; saveCharacter();
        // 2 · Build step 3: −/+ are never disabled, finger-sized, and a tap at a limit explains.
        const ce = JSON.parse(savedChar);
        if (!char.culture) { char.culture = 'Bardings'; }
        char.skillsBaseline = char.skillsBaseline && Object.keys(char.skillsBaseline).length ? char.skillsBaseline : { Awe: 0 };
        renderPECard(); await wait(20);
        const peBtns = [...document.querySelectorAll('#pe-list button')];
        out.peCount = peBtns.length;
        out.peDisabled = peBtns.filter(b => b.disabled).length;
        out.peSmall = peBtns.filter(b => parseFloat(b.style.width) < 40).length;
        const off = peBtns.find(b => b.getAttribute('aria-disabled') === 'true');
        if (off) { off.click(); await wait(120); out.peExplains = !!document.querySelector('.menu-overlay.show'); document.querySelectorAll('.menu-overlay.show').forEach(o => { const c = o.querySelector('button'); if (c) c.click(); }); await wait(60); }
        else out.peExplains = 'no limit reached';
        // 3 · The Journey tool counts stretches, not hexes.
        const jt = document.getElementById('panel-journey');
        out.journeyHexWords = (jt.textContent.match(/\b\d+\s+hexes\b|\bHexes\b|\bhex \d/g) || []);
        out.stretchLabel = /Stretches/.test(jt.textContent);
        // 4 · Resolve Event is never disabled; tapping it early says why.
        char.journey = Object.assign({}, char.journey || {}, { active: true, totalHexes: 9, currentHex: 1, nextEventHex: 4, destination: 'Bree' }); saveCharacter(); renderJourney();
        const rb = document.getElementById('j-resolve-event-btn');
        out.resolveDisabled = rb.disabled;
        const msgs = []; const oa = window.alert; window.alert = m => msgs.push(String(m));
        try { resolveJourneyEvent(); } finally { window.alert = oa; }
        out.resolveSays = msgs.join(' ');
        char.journey.active = false; saveCharacter();
        // Spend XP rows you cannot buy are not disabled, and a tap says why.
        char.skillPoints = 0; saveCharacter(); openSpendXP('skill'); await wait(60);
        const xb = [...document.querySelectorAll('.xp-buy.off')];
        out.xpDisabled = xb.filter(b => b.disabled).length; out.xpOff = xb.length;
        const tb = document.querySelectorAll('.toast').length;
        if (xb[0]) { xb[0].click(); await wait(80); }
        out.xpToast = [...document.querySelectorAll('.toast, .toast-strip')].map(t => t.textContent).join(' | ');
        document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
        // 5 · Every visible −/+ on the Combat tool and the Character edit form has a spoken name.
        openTool('combat'); await wait(60);
        const vis = e => e.checkVisibility();
        out.unnamed = [...document.querySelectorAll('#panel-combat button, #panel-character button')].filter(vis)
          .filter(b => /^[−+▲▼×-]$/.test(b.textContent.trim()) && !b.getAttribute('aria-label')).length;
        const ef = [...document.querySelectorAll('#panel-combat button')].find(b => (b.getAttribute('onclick') || '') === "adj('engagedFoes',1)");
        out.efLabel = ef ? ef.getAttribute('aria-label') : null;
        out.stepperLabel = (([...document.querySelectorAll('button')].find(b => b.textContent.trim() === '−' && /adj\('fatigue',-1\)/.test(b.getAttribute('onclick') || '')) || {}).getAttribute || (() => null)).call([...document.querySelectorAll('button')].find(b => /adj\('fatigue',-1\)/.test(b.getAttribute('onclick') || '')), 'aria-label');
      } catch (e) { out.err = String(e && e.message || e); }
      const keep = JSON.parse(savedChar); Object.keys(char).forEach(k => delete char[k]); Object.assign(char, keep); saveCharacter(); render();
      return out; });
    checks.push({ ok: !ck.err && ck.hopeAsked && ck.inHistory && ck.weary,
      msg: `The Battle's Get in Position roll asks about Hope, counts automatic Weary and goes in the roll history, as the Leader Focus roll does (${JSON.stringify({ h: ck.hopeAsked, i: ck.inHistory, w: ck.weary, e: ck.err })})` });
    checks.push({ ok: !ck.err && ck.peCount > 0 && ck.peDisabled === 0 && ck.peSmall === 0 && ck.peExplains !== false,
      msg: `Build step 3's − / + are never disabled, are finger-sized, and a tap at a limit explains itself (${JSON.stringify({ n: ck.peCount, d: ck.peDisabled, s: ck.peSmall, x: ck.peExplains })})` });
    checks.push({ ok: !ck.err && ck.journeyHexWords.length === 0 && ck.stretchLabel,
      msg: `The Journey tool counts stretches, the Story screen's word, not hexes (${JSON.stringify(ck.journeyHexWords)})` });
    checks.push({ ok: !ck.err && ck.resolveDisabled === false && /stretch 4/.test(ck.resolveSays) && /Marching Test/.test(ck.resolveSays) && ck.xpOff > 0 && ck.xpDisabled === 0 && /pts|Costs|point/i.test(ck.xpToast),
      msg: `Resolve Event and the Spend XP rows you cannot buy are never disabled; a tap says why (${JSON.stringify({ r: ck.resolveDisabled, s: ck.resolveSays, x: ck.xpOff, d: ck.xpDisabled, t: ck.xpToast })})` });
    checks.push({ ok: !ck.err && ck.unnamed === 0 && /engaged foe/i.test(ck.efLabel || '') && /Fatigue/i.test(ck.stepperLabel || ''),
      msg: `Every − / + on the Combat tool and the hero form has a spoken name (${JSON.stringify({ u: ck.unnamed, ef: ck.efLabel, f: ck.stepperLabel })})` });

    checks.push({ ok: errors.length === 0, msg: `0 page errors (got ${errors.length}${errors.length ? ': ' + errors[0] : ''})` });
    await context.close();
    return { checks };
  }
};
