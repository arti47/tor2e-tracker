// panel — fixes for what the expert panel found in the solo playthrough of 2026-12-26
// (docs/panel-2026-12-26-solo.md). Each check does what a player does and reads what a player
// sees (GOTCHA 20), and was proven to fail with its fix reverted.
module.exports = {
  name: 'panel',
  async run({ browser, baseUrl, newPage }) {
    const checks = [];
    const { context, page, errors } = await newPage(browser, baseUrl + '/character-tracker.html');
    await page.setViewportSize({ width: 390, height: 844 });
    const safe = fn => page.evaluate(async src => { try { return await (new Function('return (async()=>{' + src + '})()'))(); } catch (e) { return { err: String(e && e.message || e) }; } }, fn);
    const shut = `document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));`;
    const reset = `
      loadPregen(0); ${shut}
      char.striderMode = true; char.saga = Object.assign(char.saga || {}, { started: true, premise: 'Orcs on the East Road.', step: 'location', scene: null, ended: false });
      char.journey = { active: false }; char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} };
      char.endCur = char.endMax; char.fatigue = 0; char.weary = false; char.miserable = false; char.shadow = 0; char.scars = 0;
      char.wounded = false; char.dying = false; char.milestonesDue = [];
      saveCharacter(); render(); refreshStriderUI(); openNavGroup('play'); renderPlay();`;

    // ---- A1. A Keen weapon strikes a Piercing Blow on 9 — on a natural 9, and by Pierce ----
    const keen = await safe(reset + `
      const w = char.weapons.find(x => /sword/i.test(x.name)) || char.weapons[0];
      w.rewards = ['Keen']; char.weapons = [w]; enc().weaponIdx = 0; saveCharacter();
      const B = allBestiary(); addFoeFromBestiary(B.findIndex(x => /Orc Soldier/.test(x.name))); ${shut}
      const f = enc().foes[0]; f.endCur = f.endMax = 60; saveCharacter();
      let prot = 0; const realP = window._foeProtectionRoll;
      window._foeProtectionRoll = (...a) => { prot++; return realP(...a); };
      const real = window._doInlineRoll; let feat = 9, icons = 0;
      window._doInlineRoll = (d, fav, tn, label, opts) => (opts && opts.foe) ? { featValue: 1, featSpecial: null, featLabel: '1', total: 1, icons: 0, outcome: 'FAIL' }
        : { featValue: feat, featSpecial: null, featLabel: String(feat), total: 40, icons, outcome: 'SUCCESS' };
      await heroAttackFoe(f.id); const natural = prot;
      prot = 0; feat = 7; icons = 2; enc().turn = 'hero';
      await heroAttackFoe(f.id);
      const label = (encSpecialOptions(f.id).find(o => o.kind === 'pierce') || {}).label || '';
      encSpecial(f.id, 'pierce'); encSpecial(f.id, 'pierce');
      const viaPierce = prot;
      window._doInlineRoll = real; window._foeProtectionRoll = realP; endEncounter({ fled: true });
      return { natural, viaPierce, label };`);
    checks.push({ ok: !keen.err && keen.natural === 1 && keen.viaPierce === 1,
      msg: `a Keen weapon gets its Piercing Blow (the foe's Protection roll) on a natural 9 and when Pierce reaches 9 (${JSON.stringify(keen)})` });
    checks.push({ ok: !keen.err && /reach a Piercing Blow|Piercing Blow/.test(keen.label),
      msg: `the Pierce button says when spending reaches a Piercing Blow (${JSON.stringify(keen.label)})` });

    // ---- A2. Bilbo's Meet Patron +1 Fellowship, for one phase ----
    const bilbo = await safe(reset + `
      char.patron = 'Bilbo Baggins'; char.fellowshipRating = 3; char.activeFPBonuses = {}; char.fpWizardState = null; saveCharacter();
      const rc = window.confirmStyled; window.confirmStyled = async () => true;
      const ra = window.alert; window.alert = () => {};
      openFPWizard(true); fpState.phaseType = 'ordinary'; fpApplyRecovery(); fpState.selectedUndertakings = ['meet-patron'];
      await fpComplete();
      const after = parseInt(char.fellowshipRating);
      openFPWizard(true); fpState.phaseType = 'ordinary'; fpApplyRecovery(); fpState.selectedUndertakings = [];
      await fpComplete();
      const next = parseInt(char.fellowshipRating);
      window.confirmStyled = rc; window.alert = ra; ${shut}
      return { after, next };`);
    checks.push({ ok: !bilbo.err && bilbo.after === 4 && bilbo.next === 3,
      msg: `choosing Meet Patron with Bilbo raises Fellowship by 1 until the next Fellowship Phase (${JSON.stringify(bilbo)})` });

    // ---- A3. A hand-built solo hero is told about its 5 extra creation points ----
    const pe = await safe(reset + `
      char.peSpent = 10; char.skillsBaseline = { Awareness: 1 }; char.striderMode = true; saveCharacter(); render(); renderPlay();
      const owed = [...document.querySelectorAll('#play-body button')].map(b => b.textContent).find(t => /creation point/i.test(t)) || '';
      const built = heroBuilt();
      openPeStep(); await new Promise(r => setTimeout(r, 300));
      const pec = document.getElementById('pe-card');
      const onStep = !!(pec && pec.checkVisibility());
      openNavGroup('play'); char.peSpent = 0; saveCharacter();
      return { owed, built, onStep };`);
    checks.push({ ok: !pe.err && /Spend 5 creation points/.test(pe.owed) && pe.built === false && pe.onStep,
      msg: `a solo hero with 5 unspent creation points is told, and one tap opens Build step 3 (${JSON.stringify(pe)})` });

    // ---- A4. Hand build: picking applies, the checklist does not tick early, rows are buttons ----
    const build = await safe(`
      newCharacter(); ${shut} openBuild(); await new Promise(r => setTimeout(r, 200));
      const cp = document.getElementById('culture-pick'); cp.value = 'Hobbits of the Shire'; cp.dispatchEvent(new Event('change'));
      const as = document.getElementById('attr-set'); as.value = '0'; as.dispatchEvent(new Event('change'));
      await new Promise(r => setTimeout(r, 150));
      const cal = document.getElementById('calling-pick'); cal.value = 'Warden'; cal.dispatchEvent(new Event('change'));
      await new Promise(r => setTimeout(r, 150));
      const pat = document.getElementById('patron-pick'); pat.value = 'Bilbo Baggins'; pat.dispatchEvent(new Event('change'));
      await new Promise(r => setTimeout(r, 150));
      const steps = _buildSteps();
      const featDone = steps.find(s => /Distinctive/.test(s.label)).done;
      const favDone = steps.find(s => /Favoured/.test(s.label)).done;
      renderFeaturesPicker();
      const rows = [...document.querySelectorAll('#features-checklist > *')];
      const buttons = rows.length > 0 && rows.every(r => r.tagName === 'BUTTON' && r.hasAttribute('aria-pressed'));
      return { culture: char.culture, calling: char.calling, patron: char.patron, fel: char.fellowshipRating, featDone, favDone, buttons, rows: rows.length };`);
    checks.push({ ok: !build.err && build.culture === 'Hobbits of the Shire' && build.calling === 'Warden' && build.patron === 'Bilbo Baggins',
      msg: `on a new hero, picking a culture's attribute set, a calling and a patron applies them with no second Apply (${JSON.stringify(build)})` });
    checks.push({ ok: !build.err && build.featDone === false && build.favDone === false,
      msg: `the creation checklist does not tick Distinctive Features or Favoured skills before you choose them (${JSON.stringify(build)})` });
    checks.push({ ok: !build.err && build.buttons,
      msg: `Distinctive Features are buttons a keyboard and a screen reader can use (${JSON.stringify(build)})` });

    // ---- A5. Changing patron replaces its Fellowship bonus; Moria callings hidden outside Moria ----
    const pat = await safe(`
      const rc = window.confirmStyled; window.confirmStyled = async () => true;
      const before = parseInt(char.fellowshipRating) || 0, old = PATRONS[char.patron].fpBonus;
      const pp = document.getElementById('patron-pick'); pp.value = 'Gandalf the Grey'; pp.dispatchEvent(new Event('change'));
      await applyPatron(); window.confirmStyled = rc;
      const after = parseInt(char.fellowshipRating) || 0, want = before - old + PATRONS['Gandalf the Grey'].fpBonus;
      ${shut}
      const btn = document.getElementById('calling-pick').previousElementSibling && document.getElementById('calling-pick').parentElement.querySelector('.pick-btn');
      openPicker(document.getElementById('calling-pick')); await new Promise(r => setTimeout(r, 100));
      const opts = [...document.querySelectorAll('#pick-overlay .pick-opt')].map(b => b.textContent);
      ${shut}
      return { after, want, moria: opts.some(t => /Reclaimers|Pathfinders/.test(t)), n: opts.length };`);
    checks.push({ ok: !pat.err && pat.after === pat.want,
      msg: `changing patron replaces the old patron's Fellowship bonus instead of adding both (${JSON.stringify(pat)})` });
    checks.push({ ok: !pat.err && pat.moria === false && pat.n >= 6,
      msg: `the Moria callings are not offered in an ordinary build (${JSON.stringify(pat)})` });

    // ---- A6. "By the map" keeps the map's road: its lands and perilous areas ----
    const bymap = await safe(reset + `
      char.safeHaven = 'Rhosgobel'; sagaState().step = 'haven'; saveCharacter(); renderPlay();
      const rp = window.promptStyled, rm = window.showModal;
      window.promptStyled = async () => 'Dol Guldur';
      const seq = []; window.showModal = async o => { seq.push(o.title); const b = (o.buttons || []);
        const m = b.find(x => /By the map/.test(x.label)) || b.find(x => x.value === 'full') || b.find(x => x.value === 'none') || b[0]; return m.value; };
      await playSetOut();
      window.promptStyled = rp; window.showModal = rm;
      const j = char.journey || {};
      const out = { hexes: j.totalHexes, route: (j.route || []).length, lands: !!j.routeLands, perils: (j.routePerils || []).map(p => p.area), seq };
      char.journey = { active: false }; saveCharacter();
      return out;`);
    checks.push({ ok: !bymap.err && bymap.route > 1 && bymap.lands && bymap.perils.some(a => /Dol Guldur/.test(a)),
      msg: `setting out "By the map" keeps the road's lands and perilous areas (${JSON.stringify(bymap)})` });

    // ---- A7. An item lost to Ill-Fortune is taken off the sheet; a ready-made hero's items can be changed ----
    const lost = await safe(reset + `
      char.usefulItems = ['Sunstone', 'Rope']; saveCharacter();
      const rm = window.showModal; window.showModal = async o => { const b = o.buttons.find(x => x.label === 'Sunstone'); return b ? b.value : null; };
      const name = await chooseLostItem(); window.showModal = rm;
      const gone = !(char.usefulItems || []).includes('Sunstone');
      openBuild(); buildGoStep(5); renderUsefulItemsPicker();
      const shown = [...document.querySelectorAll('#useful-items-list button')].some(b => /Rope/.test(b.textContent) && b.getAttribute('aria-pressed') === 'true');
      openNavGroup('play');
      return { name, gone, shown };`);
    checks.push({ ok: !lost.err && lost.name === 'Sunstone' && lost.gone,
      msg: `an item lost to Ill-Fortune is chosen and taken off the sheet (${JSON.stringify(lost)})` });
    checks.push({ ok: !lost.err && lost.shown,
      msg: `a hero's own Useful Items show in Build step 6, so they can be changed (${JSON.stringify(lost)})` });

    // Play session S31: a ready-made hero's Useful Item is an object; its button must read its name.
    const lostObj = await safe(reset + `
      char.usefulItems = [{ name: 'Hatchet', skill: 'Craft', desc: '' }]; saveCharacter();
      let labels = [], quiet = false;
      const rm = window.showModal; window.showModal = async o => { labels = o.buttons.map(x => x.label); quiet = o.buttons.slice(0, -1).every(x => x.secondary); const b = o.buttons.find(x => x.label === 'Hatchet'); return b ? b.value : null; };
      const name = await chooseLostItem(); window.showModal = rm;
      return { labels, quiet, name, gone: !(char.usefulItems || []).length };`);
    checks.push({ ok: !lostObj.err && lostObj.labels.includes('Hatchet') && !lostObj.labels.some(l => /object/.test(l)) && lostObj.name === 'Hatchet' && lostObj.gone && lostObj.quiet,
      msg: `a ready-made hero's Useful Item is named in "Which is lost?", every choice one quiet style (${JSON.stringify(lostObj)})` });

    // ---- B1. Council and long-task rolls reach the journal ----
    const jskill = await safe(reset + `
      journal.entries = []; journal.scenes = []; journal.activeSceneId = null; saveJournal();
      const ra = window.alert; window.alert = () => {};
      document.getElementById('se-task').value = 'Mend the bridge';
      startSkillEndeavour(); rollSkillEndeavourAttempt('Craft'); rollSkillEndeavourAttempt('Athletics');
      window.alert = ra; ${shut}
      const lines = journal.entries.map(e => e.text);
      char.skillEndeavour = null; saveCharacter();
      return { n: lines.filter(t => /^(Craft|Athletics): /.test(t)).length, sample: lines.slice(-2) };`);
    checks.push({ ok: !jskill.err && jskill.n === 2,
      msg: `each roll of a long task is written into the journal (${JSON.stringify(jskill)})` });

    // ---- B2. The Fellowship Phase journal line says what the rest did ----
    const fpj = await safe(reset + `
      journal.entries = []; journal.scenes = []; journal.activeSceneId = null; saveJournal();
      char.fpWizardState = null; char.hopeCur = 1; saveCharacter();
      const rc = window.confirmStyled; window.confirmStyled = async () => true;
      const ra = window.alert; window.alert = () => {};
      openFPWizard(true); fpState.phaseType = 'ordinary'; fpApplyRecovery(); fpState.selectedUndertakings = [];
      await fpComplete(); window.confirmStyled = rc; window.alert = ra; ${shut}
      return journal.entries.map(e => e.text).filter(t => /Fellowship Phase/.test(t));`);
    checks.push({ ok: !fpj.err && Array.isArray(fpj) && fpj.some(t => /Rest: /.test(t) && /Hope/.test(t)),
      msg: `the Fellowship Phase journal line says what the rest gave back (${JSON.stringify(fpj)})` });

    // ---- B3. Two chapters in a row with the same title become one ----
    const chap = await safe(reset + `
      journal.entries = []; journal.scenes = []; journal.activeSceneId = null; saveJournal();
      playScene('At Bree — afterwards'); pushBlock('prose', 'note', 'We rest at the inn.', 'manual');
      playScene('A long, hard task'); playScene('At Bree — afterwards');
      return journal.scenes.map(sc => sc.title);`);
    checks.push({ ok: !chap.err && Array.isArray(chap) && chap.filter(t => /afterwards/.test(t)).length === 1,
      msg: `an empty chapter does not leave two chapters with the same title (${JSON.stringify(chap)})` });

    // ---- B4. The story export reads as a tale: no rules ledger ----
    const exp = await safe(reset + `
      journal.entries = []; journal.scenes = []; journal.activeSceneId = null; saveJournal();
      ensureActiveScene(); pushBlock('prose', 'note', 'We walked all night.', 'manual');
      journalAuto('dice', 'roll', 'Awareness 14 vs TN 13 → Success');
      let md = ''; const RB = window.Blob; window.Blob = function (parts) { md = parts.join(''); return new RB(parts); };
      const rc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () {};
      exportChronicleMarkdown('split'); window.Blob = RB; HTMLAnchorElement.prototype.click = rc;
      return md;`);
    checks.push({ ok: typeof exp === 'string' && /We walked all night/.test(exp) && !/vs TN 13/.test(exp) && !/Rules Bits/i.test(exp),
      msg: `the story export keeps the prose and drops the dice ledger (${JSON.stringify(String(exp).slice(0, 200))})` });

    // ---- B5. Journal controls name their line or chapter (screen readers heard 12 identical buttons) ----
    const labels = await safe(reset + `
      journal.entries = []; journal.scenes = []; journal.activeSceneId = null; saveJournal();
      playScene('First chapter'); pushBlock('prose', 'note', 'Line one about the ford.', 'manual');
      playScene('Second chapter'); pushBlock('prose', 'note', 'Line two about the hill.', 'manual');
      openNavGroup('journal'); window._chEdit = true; renderChronicle();
      const L = [...document.querySelectorAll('#ch-timeline [aria-label]')].map(b => b.getAttribute('aria-label'));
      window._chEdit = false; renderChronicle(); openNavGroup('play');
      const dup = L.filter((x, i) => L.indexOf(x) !== i);
      return { n: L.length, dup: [...new Set(dup)].slice(0, 5) };`);
    checks.push({ ok: !labels.err && labels.n > 4 && labels.dup.filter(x => !/^(Earlier|Later|‹|›)/i.test(x)).length === 0,
      msg: `every journal control has its own spoken name (${JSON.stringify(labels)})` });

    // ---- B6. Ending a session twice counts one session; the seal shows the new count on return ----
    const ses = await safe(reset + `
      const s = sagaState(); s.sessions = 3; s.inSession = true; s.sessionDay = new Date().toDateString(); s.sessionClosedDay = null; saveCharacter();
      journal.entries = []; saveJournal();
      const rc = window.confirmStyled, rp = window.promptStyled, ra = window.alertStyled;
      window.confirmStyled = async () => true; window.promptStyled = async () => 'At the ford.'; window.alertStyled = async () => {};
      await sagaEndSession(); await sagaEndSession();
      window.confirmStyled = rc; window.promptStyled = rp; window.alertStyled = ra; ${shut}
      const afterEnd = s.sessions, lines = journal.entries.filter(e => e.text === 'At the ford.').length;
      // next day: opening the app counts a session, and the seal shows it
      s.sessionDay = 'Mon Jan 01 2001'; s.sessionClosedDay = null; s.inSession = false; saveCharacter(); render();
      _playFeed.length = 0; playWelcomeBack();
      const seal = (document.getElementById('camp-seals') || {}).textContent || '';
      return { afterEnd, lines, now: s.sessions, seal };`);
    checks.push({ ok: !ses.err && ses.afterEnd === 3 && ses.lines === 1,
      msg: `ending a session twice counts it once and writes the closing line once (${JSON.stringify(ses)})` });
    checks.push({ ok: !ses.err && ses.now === 4 && /4/.test(ses.seal),
      msg: `opening the app on a new day shows the new session number on the seal (${JSON.stringify(ses)})` });

    // ---- B7. After reopening an ended saga, "Welcome back" does not quote the ending ----
    const reo = await safe(reset + `
      const s = sagaState(); journal.entries = []; journal.scenes = []; journal.activeSceneId = null; saveJournal();
      ensureActiveScene(); pushBlock('prose', 'note', 'I sharpen my sword by the fire.', 'manual');
      s.ended = true; s.endedHow = 'He went home and did not travel again.'; pushBlock('prose', 'note', s.endedHow, 'manual');
      const rc = window.confirmStyled; window.confirmStyled = async () => true; await sagaReopen(); window.confirmStyled = rc;
      s.lastLine = null; s.inSession = false; saveCharacter(); _playFeed.length = 0; playWelcomeBack();
      return _playFeed.map(x => x.html || x.text || String(x)).join(' ');`);
    checks.push({ ok: typeof reo === 'string' && /sharpen my sword/.test(reo) && !/did not travel again/.test(reo),
      msg: `after reopening an ended saga, Welcome back quotes the story, not the ending (${JSON.stringify(String(reo).slice(0, 200))})` });

    // ---- C1. Head home asks whether the errand was done; a failed errand gives no patron milestone ----
    const home = await safe(reset + `
      char.patron = 'Bilbo Baggins'; char.experienceMode = 'milestone'; char.milestonesDue = []; char.safeHaven = 'Hobbiton';
      char.journey = { active: false, origin: 'Hobbiton', destination: 'Bree', totalHexes: 6, currentHex: 6 }; saveCharacter();
      const rm = window.showModal; let asked = '';
      window.showModal = async o => { if (/Going home/.test(o.title)) { asked = o.message; return 'no'; } const q = (o.buttons || []).find(b => b.value === 'quiet'); return q ? q.value : null; };
      await playHeadHome(); window.showModal = rm; ${shut}
      return { asked: /set out to do/.test(asked), step: char.saga.step, ms: (char.milestonesDue || []).map(m => m.name || m) };`);
    // …and "yes" does give it: the check must be able to see the milestone at all (GOTCHA 22).
    const homeYes = await safe(reset + `
      char.patron = 'Bilbo Baggins'; char.experienceMode = 'milestone'; char.milestonesDue = []; char.safeHaven = 'Hobbiton';
      char.journey = { active: false, origin: 'Hobbiton', destination: 'Bree', totalHexes: 6, currentHex: 6 }; saveCharacter();
      const rm = window.showModal;
      window.showModal = async o => { if (/Going home/.test(o.title)) return 'yes'; const q = (o.buttons || []).find(b => b.value === 'quiet'); return q ? q.value : null; };
      const ap0 = (char.advPts | 0) + (char.skillPts | 0);
      await playHeadHome(); window.showModal = rm; ${shut}
      return { gained: (char.advPts | 0) + (char.skillPts | 0) - ap0 };`);   // "yes" makes it plain: claimed at once (2026-12-26)
    home.yes = homeYes;
    checks.push({ ok: !home.err && home.asked && !home.ms.some(m => /patron/.test(JSON.stringify(m))) && home.yes && home.yes.gained > 0,
      msg: `heading home asks "Did you do what you set out to do?", and "no" gives no patron milestone (${JSON.stringify(home)})` });

    // ---- C2. The Council set-up survives a reload ----
    await safe(reset + `char.council = null; saveCharacter(); await playCouncil('council');`);
    await page.reload(); await page.waitForTimeout(1200);
    const creload = await safe(`${shut} openNavGroup('play'); renderPlay();
      const e = document.getElementById('council-setup-card'); return { vis: !!(e && e.checkVisibility()), scene: char.saga.scene };`);
    checks.push({ ok: !creload.err && creload.vis,
      msg: `the Council set-up is still on screen after a reload (${JSON.stringify(creload)})` });
    await safe(`char.saga.scene = null; saveCharacter();`);

    // ---- C3. A second Rune/Eye waits behind the first offer instead of replacing it ----
    const fq = await safe(reset + `
      char.saga.fortuneOffer = null; char.saga.fortuneMore = []; saveCharacter();
      _soloFortuneOffer({ featSpecial: 'eye' }); _soloFortuneOffer({ featSpecial: 'rune' });
      const first = char.saga.fortuneOffer; playFortune(false); const second = char.saga.fortuneOffer; playFortune(false);
      return { first, second, after: char.saga.fortuneOffer };`);
    checks.push({ ok: !fq.err && fq.first === 'eye' && fq.second === 'rune' && !fq.after,
      msg: `an Ill-Fortune offer is not replaced by a later Fortune offer (${JSON.stringify(fq)})` });

    // ---- C4. "The way we came" is only offered when the last road started at home ----
    const way = await safe(reset + `
      char.safeHaven = 'Dale'; char.journey = { active: false, origin: 'Iron Hills', destination: 'Dol Guldur', totalHexes: 26, currentHex: 26 };
      char.saga.step = 'home'; saveCharacter();
      const rm = window.showModal; let labels = [];
      window.showModal = async o => { if (o.title === 'The road home') labels = o.buttons.map(b => b.label); return null; };
      await playSetOutHome(); window.showModal = rm; ${shut}
      return labels;`);
    checks.push({ ok: Array.isArray(way) && way.length && !way.some(l => /way we came/.test(l)),
      msg: `after travelling on from somewhere else, the road home does not offer "the way we came" (${JSON.stringify(way)})` });

    // ---- C5. A town offers a night's rest ----
    const rest = await safe(reset + `renderPlay(); return [...document.querySelectorAll('#play-body .ccard')].some(b => /Rest the night/.test(b.getAttribute('aria-label') || ''));`);
    checks.push({ ok: rest === true, msg: `at a place you reached, the Story screen offers to rest the night (${JSON.stringify(rest)})` });

    // ---- C6. The Weary switch lights up when the rule (not the toggle) makes the hero Weary ----
    const wv = await safe(reset + `
      char.weary = false; char.fatigue = 40; saveCharacter(); openVitals();
      const b = [...document.querySelectorAll('#vitals-body .v-cond')].find(x => /Weary/.test(x.textContent));
      const on = !!(b && b.classList.contains('on')); closeVitals(); char.fatigue = 0; saveCharacter();
      return on;`);
    checks.push({ ok: wv === true, msg: `the Weary switch shows lit when Fatigue makes the hero Weary (${JSON.stringify(wv)})` });

    // ---- C7. The pre-roll sentence counts gear dice ----
    const gd = await safe(reset + `
      char.skills.Athletics = { rating: 1, favoured: false }; char.usefulItems = ['Coil of rope w/ grappling hook']; saveCharacter();
      const rm = window.showModal; let msg = '';
      window.showModal = async o => { msg = o.message; return false; };
      await playTrayRoll('Athletics'); window.showModal = rm; ${shut}
      return msg.replace(/<[^>]+>/g, '');`);
    checks.push({ ok: typeof gd === 'string' && /2 Success dice/.test(gd),
      msg: `the roll question counts the Useful Item's die (${JSON.stringify(String(gd).slice(0, 140))})` });

    // ---- C8. Stop for tonight is on the Story screen, and ending the tale is not one of the first cards ----
    const stop = await safe(reset + `
      char.saga.step = 'fellowship'; char.saga.inSession = true; char.saga.sessionClosedDay = null; saveCharacter(); renderPlay();
      const stopB = [...document.querySelectorAll('#play-body button')].some(b => /Stop for tonight/.test(b.textContent));
      const shown = [...document.querySelectorAll('#play-body .ccard:not(.ccard-extra):not(.ccard-more)')].map(b => b.getAttribute('aria-label') || '');
      return { stopB, endUpFront: shown.some(l => /End the tale/.test(l)) };`);
    checks.push({ ok: !stop.err && stop.stopB && !stop.endUpFront,
      msg: `"Stop for tonight" is on the Story screen and "End the tale" sits behind More (${JSON.stringify(stop)})` });

    // ---- C9. The Eye says when it moves, and a tap explains it ----
    const eye = await safe(reset + `
      char.eyeAwareness = 0; saveCharacter(); _playFeed.length = 0; renderPlay();
      raiseEye(1, 'an Eye on the big die');
      const said = _playFeed.map(x => x.text).join(' ');
      const rm = window.showModal; let info = '';
      window.showModal = async o => { info = o.title + ' ' + o.message; return null; };
      document.getElementById('eye-pill').click(); await new Promise(r => setTimeout(r, 50)); window.showModal = rm;
      return { said, info: info.replace(/<[^>]+>/g, '').slice(0, 700) };`);
    checks.push({ ok: !eye.err && /Eye stirs/.test(eye.said) && /0 → 1/.test(eye.said) && /Eye on the big die/.test(eye.said),
      msg: `when the Eye rises the story says so, with the reason (${JSON.stringify(eye.said)})` });
    checks.push({ ok: !eye.err && /Hunt threshold/.test(eye.info) && /Revelation/.test(eye.info),
      msg: `tapping the Eye explains what it is and what happens at the threshold (${JSON.stringify(eye.info)})` });

    // ---- C10. Results: the pill reads "vs", a Weary roll says why, a let-go Short Cut says what was missed ----
    const res = await safe(reset + `
      const pill = rollPillHtml('Travel', 20, 12, true).replace(/<[^>]+>/g, '');
      char.fatigue = 40; saveCharacter(); const weary = _featNotes(null, false).replace(/<[^>]+>/g, ''); char.fatigue = 0;
      char.journey = { active: true, origin: 'Bree', destination: 'Rivendell', totalHexes: 9, currentHex: 3, daysElapsed: 3, events: [], region: 'wild', season: 'spring',
        pendingEventRoll: { skill: 'Explore', eventName: 'Short Cut', eventKey: 'shortcut' } };
      saveCharacter(); _playFeed.length = 0; playEventSkip();
      const skip = _playFeed.map(x => x.text).join(' ').replace(/<[^>]+>/g, '');
      char.journey = { active: false }; saveCharacter();
      return { pill, weary, skip };`);
    checks.push({ ok: !res.err && /20 vs 12/.test(res.pill), msg: `the dice pill reads "20 vs 12", not a fraction (${JSON.stringify(res.pill)})` });
    checks.push({ ok: !res.err && /Weary/.test(res.weary), msg: `a roll made while Weary says the 1–3s counted as nothing (${JSON.stringify(res.weary)})` });
    checks.push({ ok: !res.err && /nothing is lost/.test(res.skip) && /day saved/.test(res.skip), msg: `letting a Short Cut pass says the day is not saved (${JSON.stringify(res.skip)})` });

    // ---- C11. Welcome back says what is waiting; the new errand is said once ----
    const wb = await safe(reset + `
      char.saga.step = 'fellowship'; char.saga.fpTaken = false; char.skillPts = 3; char.advPts = 2;
      char.saga.inSession = false; char.saga.lastLine = 'Home at last.'; saveCharacter(); _playFeed.length = 0; playWelcomeBack();
      const w = _playFeed.map(x => x.text).join(' ').replace(/<[^>]+>/g, '');
      const rp = window.promptStyled; window.promptStyled = async () => 'A ring of black iron was found at Weathertop.';
      const rc = window.confirmStyled; window.confirmStyled = async () => true;
      _playFeed.length = 0; await playNextAdventure(); window.promptStyled = rp; window.confirmStyled = rc; ${shut} renderPlay();
      for (let i = 0; i < 8 && document.querySelector('.story-beat.waiting'); i++) { playNextBeat(); renderPlay(); }
      const txt = document.getElementById('play-body').innerText + ' ' + _playFeed.map(x => x.text).join(' ');
      return { w, errandTimes: (txt.match(/ring of black iron/g) || []).length };`);
    checks.push({ ok: !wb.err && /Fellowship Phase is due/.test(wb.w) && /Skill and 2 Adventure points/.test(wb.w),
      msg: `Welcome back says a Fellowship Phase is due and points wait to be spent (${JSON.stringify(wb.w)})` });
    checks.push({ ok: !wb.err && wb.errandTimes === 1, msg: `the new errand is shown once on the Story screen (${JSON.stringify(wb)})` });

    // ---- D1. Screen readers: no hidden "Go", no double announcement ----
    const sr = await safe(reset + `
      updateStickyAction(); const bar = document.getElementById('sticky-act');
      const goHidden = !!bar && !bar.classList.contains('show') ? (bar.inert === true) : true;
      const d = document.getElementById('roll-drawer');
      const drawerQuiet = !!d && !d.classList.contains('open') && d.inert === true;
      showRollMoment({ outcome: 'SUCCESS', icons: 0, feat: 7, dice: [3], total: 14, tn: 13, label: 'Scan' });
      const rm = document.getElementById('roll-moment'); const momentQuiet = !!rm && rm.getAttribute('aria-hidden') === 'true' && !rm.getAttribute('aria-live');
      closeRollMoment();
      return { goHidden, drawerQuiet, momentQuiet };`);
    checks.push({ ok: !sr.err && sr.goHidden && sr.drawerQuiet && sr.momentQuiet,
      msg: `the hidden floating button, the closed result drawer and the dice picture stay out of the screen reader (${JSON.stringify(sr)})` });

    // ---- D2. Extra large text, and the small labels grow with it ----
    const ts = await safe(reset + `
      const lab = () => parseFloat(getComputedStyle(document.querySelector('.bn-item')).fontSize);
      localStorage.removeItem('tor2e-textsize'); applyTextSize(); const n = lab();
      localStorage.setItem('tor2e-textsize', 'xl'); applyTextSize(); const xl = lab(); const cls = document.body.classList.contains('text-xl');
      openNavGroup('hero'); await new Promise(r => setTimeout(r, 450));
      const e = document.querySelector('.hp-you .sh-edit'); const edH = e ? e.getBoundingClientRect().height : 0;
      localStorage.removeItem('tor2e-textsize'); applyTextSize(); openNavGroup('play');
      return { n, xl, cls, edH };`);
    checks.push({ ok: !ts.err && ts.cls && ts.xl > ts.n + 2, msg: `there is an Extra large text size, and the bottom-bar labels grow with it (${JSON.stringify(ts)})` });
    checks.push({ ok: !ts.err && ts.edH > 0 && ts.edH < 60, msg: `at Extra large the hero page's Edit stays on one line (${JSON.stringify(ts)})` });

    // ---- D3. One box at a time beside the cards ----
    const box = await safe(reset + `
      char.saga.fortuneOffer = 'eye'; char.experienceMode = 'milestone'; char.milestonesDue = [{ name: 'Overcome a tricky obstacle', sp: 1, ap: 1 }]; saveCharacter(); renderPlay();
      const out = { fortune: !!document.querySelector('#play-body .fortune-banner'), ms: document.querySelectorAll('#play-body .ms-banner:not(.fortune-banner)').length, teach: !!document.querySelector('#play-body .teach-card') };
      char.saga.fortuneOffer = null; char.milestonesDue = []; saveCharacter(); renderPlay(); return out;`);
    checks.push({ ok: !box.err && box.fortune && box.ms === 0 && !box.teach, msg: `with an offer on screen, no milestone or lesson box stacks under the cards (${JSON.stringify(box)})` });

    // ---- D4. A long task asks which skills fit ----
    const fit = await safe(reset + `
      char.skillEndeavour = { active: true, task: 'Repair the borrowed boat', resistance: 6, timeLimit: 5, riskLevel: 'standard', attemptsUsed: 0, successesScored: 0, rolls: [] };
      saveCharacter(); playOpenScene('endeavour'); await new Promise(r => setTimeout(r, 50));
      const asked = !!document.querySelector('#scene-board .sb-fit');
      sbFitToggle('Craft'); sbFitDone(false); await new Promise(r => setTimeout(r, 30));
      const cards = [...document.querySelectorAll('#scene-board .sb-skill:not(.sb-other) strong')].map(x => x.textContent);
      char.skillEndeavour.active = false; char.saga.scene = null; saveCharacter(); renderPlay();
      return { asked, cards };`);
    checks.push({ ok: !fit.err && fit.asked && fit.cards.join() === 'Craft', msg: `a long task asks which skills fit, and offers those (${JSON.stringify(fit)})` });

    // ---- D5. The Fellowship Phase ticks no Shadow choice for you ----
    const fpsh = await safe(reset + `
      char.shadow = 3; char.fpWizardState = null; saveCharacter();
      openFPWizard(true); fpSetPhaseType('ordinary'); await fpNextStep();
      const pre = !!document.querySelector('input[name="fp-shadow-rm"]:checked');
      const ra = window.alertStyled; let told = ''; window.alertStyled = async m => { told = m; };
      await fpNextStep(); window.alertStyled = ra;
      const out = { pre, told: /choose/i.test(told), step: fpState.step, shadow: char.shadow };
      fpClose(); char.fpWizardState = null; char.shadow = 0; char.saga.scene = null; saveCharacter(); ${shut} renderPlay();
      return out;`);
    checks.push({ ok: !fpsh.err && !fpsh.pre && fpsh.told && fpsh.step === 2 && fpsh.shadow === 3,
      msg: `the Fellowship Phase pre-ticks no Shadow choice, and asks for one before resting (${JSON.stringify(fpsh)})` });

    // ---- D6. Story variety: an Oracle twist, a line of colour, an Oracle button for a failure's cost, a council reply ----
    const sv = await safe(reset + `
      const rp = window.promptStyled, rm = window.showModal, rf = window.rollFeatOnce;
      window.promptStyled = async () => 'Is the gate unguarded?'; window.showModal = async () => 'middling';
      window.rollFeatOnce = () => ({ special: 'rune', value: 12, label: 'ᚱ' });
      _playFeed.length = 0; await playAsk(); window.rollFeatOnce = rf;
      const twist = _playFeed.map(x => x.text).join(' ').replace(/<[^>]+>/g, '');
      window.showModal = async () => 'Scan';
      const ri = window._doInlineRoll; window._doInlineRoll = () => ({ featValue: 1, featSpecial: null, featLabel: '1', total: 2, icons: 0, outcome: 'FAIL', dice: [1] });
      _playFeed.length = 0; await playAttempt(); window._doInlineRoll = ri; window.promptStyled = rp; window.showModal = rm;
      const att = _playFeed.map(x => x.text).join(' ');
      const colour = ATTEMPT_COLOUR.Scan.fail.some(t => att.includes(escapeHtml(t)));
      const costBtn = /playOracleCost\\(\\)/.test(att);
      const react = _councilReaction({ rolls: [{ intro: false, success: true }] }).replace(/<[^>]+>/g, '');
      return { twist, colour, costBtn, react };`);
    checks.push({ ok: !sv.err && /more than you hoped/.test(sv.twist) && /·.*·/.test(sv.twist), msg: `a Rune on the Telling Table gives the twist and three words to build it from (${JSON.stringify(sv.twist)})` });
    checks.push({ ok: !sv.err && sv.colour && sv.costBtn, msg: `an attempt's result carries a line of colour, and a failure offers the Oracle for its cost (${JSON.stringify(sv)})` });
    checks.push({ ok: !sv.err && sv.react.length > 5, msg: `the person in a council answers your roll (${JSON.stringify(sv.react)})` });

    // ---- D7. Scene art: Bree is a town, Michel Delving is not Moria ----
    const art = await safe(reset + `
      char.safeHaven = 'Bree'; char.saga.step = 'haven'; saveCharacter(); const bree = sceneTerrain();
      char.saga.step = 'location'; char.journey = { active: false, destination: 'Michel Delving' }; saveCharacter(); const md = sceneTerrain();
      char.journey = { active: false }; saveCharacter(); return { bree, md };`);
    checks.push({ ok: !art.err && art.bree === 'town' && art.md === 'town', msg: `Bree and Michel Delving are drawn as towns, not a hobbit-hole or a Moria hall (${JSON.stringify(art)})` });

    // ---- D8. Choice cards show what they do; the Build wizard holds name and home, and finishes on what is left ----
    const ui = await safe(reset + `
      renderPlay(); const hint = [...document.querySelectorAll('#play-body .ccard .c-hint')].filter(h => h.checkVisibility()).length;
      char.name = ''; char.safeHaven = ''; saveCharacter(); openBuild(); buildGoStep(BUILD_WIZ_STEPS.length - 1);
      const nameBox = !!document.querySelector('#name-home-card input[data-field="name"]') && document.getElementById('name-home-card').checkVisibility()
        && /Name and home/.test((document.querySelector('#build-stepper .bs-label') || {}).textContent || '');
      const fin = [...document.querySelectorAll('#build-step-nav button')].map(b => b.textContent).join(' | ');
      openNavGroup('play'); return { hint, nameBox, fin };`);
    checks.push({ ok: !ui.err && ui.hint > 0, msg: `choice cards show their one-line description on screen (${JSON.stringify(ui)})` });
    checks.push({ ok: !ui.err && ui.nameBox && /Still to do/.test(ui.fin), msg: `the Build wizard has a Name and home step, and its last button goes to what is still to do (${JSON.stringify(ui)})` });

    // ---- D9. A full Favoured pick stays readable and tappable (it explains why) ----
    const fav = await safe(reset + `
      char.calling = 'Warden'; char.callingFavoured = ['Athletics', 'Healing']; saveCharacter(); openBuild(); buildGoStep(3); renderFavouredPicker();
      const b = [...document.querySelectorAll('#favoured-card button')].find(x => x.getAttribute('aria-disabled') === 'true');
      const out = { found: !!b, disabled: b ? b.disabled : null, opacity: b ? getComputedStyle(b).opacity : null };
      openNavGroup('play'); return out;`);
    checks.push({ ok: !fav.err && fav.found && fav.disabled === false && parseFloat(fav.opacity) > .9,
      msg: `a Favoured choice that is full is not a disabled, faded button (${JSON.stringify(fav)})` });

    // ---- E1. The Hope question shows the odds, leads with "Roll without it", and is not asked when Hope changes nothing ----
    const hq = await safe(reset + `
      window._storyHopeOff = false; char.hopeCur = 5; char.skills.Athletics = { rating: 2, favoured: false }; char.strTN = 13; char.journey = { active: false }; saveCharacter();
      const rm = window.showModal; let msg = '', first = '', asked = 0;
      window.showModal = async o => { asked++; msg = o.message; first = (o.buttons[0] || {}).label; return 'no'; };
      await storyHope('Athletics');
      const a1 = asked; char.strTN = 2; saveCharacter(); await storyHope('Athletics');
      window.showModal = rm; window._storyHopeOff = true; char.strTN = 13; saveCharacter();
      return { a1, a2: asked - a1, odds: /\\d+%.*\\d+%/.test(msg.replace(/<[^>]+>/g, '')), first };`);
    checks.push({ ok: !hq.err && hq.a1 === 1 && hq.odds && hq.first === 'Roll without it', msg: `the Hope question shows the chance with and without Hope, and "Roll without it" comes first (${JSON.stringify(hq)})` });
    checks.push({ ok: !hq.err && hq.a2 === 0, msg: `the Hope question is not asked when the extra die would change almost nothing (${JSON.stringify(hq)})` });

    // ---- E2. Plain milestones claim themselves (with Undo); the patron's mission still asks ----
    const msa = await safe(reset + `
      char.experienceMode = 'milestone'; char.milestonesDue = []; char.skillPts = 0; char.advPts = 0; char.saga.errandDone = null; saveCharacter();
      offerMilestone('Survive a dangerous combat', 'Defeat a notable foe');
      const auto = { due: (char.milestonesDue || []).length, ap: char.advPts };
      offerMilestone("Complete a patron's mission", null);
      const patron = (char.milestonesDue || []).length;
      char.milestonesDue = []; saveCharacter();
      return { auto, patron };`);
    checks.push({ ok: !msa.err && msa.auto.due === 0 && msa.auto.ap >= 1 && msa.patron === 1, msg: `a plain milestone is claimed at once, while the patron's mission waits for the player's word (${JSON.stringify(msa)})` });

    // ---- E3. A foe's Fell abilities play themselves in a solo fight ----
    const fell = await safe(reset + `
      const B = allBestiary(); addFoeFromBestiary(B.findIndex(x => /Orc Soldier/.test(x.name))); ${shut}
      const f = enc().foes[0]; f.endCur = f.endMax = 60; f.hateCur = f.hateMax = 4;
      f.fell = 'Snake-like Speed: When targeted, spend 1 Hate to make the attack Ill-favoured · Hatred (Hobbits): When fighting Hobbits, all rolls are Favoured';
      char.culture = 'Hobbits of the Shire'; saveCharacter();
      const real = window._doInlineRoll; const favs = [];
      window._doInlineRoll = (d, fav, tn, label, opts) => { favs.push((opts && opts.foe ? 'foe:' : 'hero:') + fav); return { featValue: 1, featSpecial: null, featLabel: '1', total: 1, icons: 0, outcome: 'FAIL', dice: [] }; };
      await heroAttackFoe(f.id); const hate = f.hateCur; enc().turn = 'foes'; await foeAttackHero(f.id, 0);
      window._doInlineRoll = real; endEncounter({ fled: true });
      return { favs, hate };`);
    checks.push({ ok: !fell.err && fell.favs.includes('hero:ill') && fell.hate === 3, msg: `Snake-like Speed spends 1 Hate and makes your attack Ill-favoured (${JSON.stringify(fell)})` });
    checks.push({ ok: !fell.err && fell.favs.includes('foe:fav'), msg: `a foe's Hatred of your people makes its attack Favoured (${JSON.stringify(fell)})` });

    // ---- E4. The knock-back question only when it matters ----
    const kb = await safe(reset + `
      window._knockOff = false; const rm = window.showModal; let asked = 0; window.showModal = async () => { asked++; return 'take'; };
      const f = { name: 'Orc', id: 'k' }, atk = { name: 'Blade' };
      char.endCur = 20; char.knockBack = null; await _knockBackAsk(f, atk, 3, 1); const small = asked;
      await _knockBackAsk(f, atk, 6, 1); const big = asked - small;
      char.endCur = 2; await _knockBackAsk(f, atk, 3, 1); const ko = asked - small - big;
      window.showModal = rm; window._knockOff = true; char.endCur = char.endMax; saveCharacter();
      return { small, big, ko };`);
    checks.push({ ok: !kb.err && kb.small === 0 && kb.big === 1 && kb.ko === 1, msg: `knock-back is asked when it saves 3 or more, or would keep you standing — not to save 1 (${JSON.stringify(kb)})` });

    // ---- E5. "Something attacks!" waits behind More; an event that names an enemy leads with the fight ----
    const fg = await safe(reset + `
      renderPlay();
      const atkCard = [...document.querySelectorAll('#play-body .ccard')].find(b => /Something attacks/.test(b.getAttribute('aria-label') || ''));
      const behind = !!atkCard && atkCard.classList.contains('ccard-extra');
      char.saga.step = 'journey'; char.journey = { active: true, origin: 'Bree', destination: 'Rivendell', totalHexes: 9, currentHex: 4, daysElapsed: 4, region: 'wild', season: 'Spring',
        events: [{ day: 4, hex: 4, ev: { name: 'Terrible Misfortune', detail: 'Stalking enemy' }, text: 'Stalking enemy' }] };
      saveCharacter(); renderPlay();
      const first = (document.querySelector('#play-body .ccard') || {}).getAttribute ? document.querySelector('#play-body .ccard').getAttribute('aria-label') : '';
      char.journey = { active: false }; char.saga.step = 'location'; saveCharacter(); renderPlay();
      return { behind, first };`);
    checks.push({ ok: !fg.err && fg.behind && /enemy attacks/i.test(fg.first || ''), msg: `"Something attacks!" waits behind More, and a road event naming an enemy leads with the fight (${JSON.stringify(fg)})` });

    // ---- E6. The Fortune offer says why you might take it ----
    const fb = await safe(reset + `char.saga.fortuneOffer = 'eye'; saveCharacter(); const t = playFortuneBanner().replace(/<[^>]+>/g, ''); char.saga.fortuneOffer = null; saveCharacter(); return t;`);
    checks.push({ ok: typeof fb === 'string' && /Why choose bad luck/.test(fb), msg: `the Ill-Fortune offer says why anyone would take it (${JSON.stringify(String(fb).slice(0, 160))})` });

    // ---- E7. A failed attempt is not simply tried again ----
    const fa = await safe(reset + `
      char.saga.failedAt = null; saveCharacter();
      const rm = window.showModal; window.showModal = async () => 'Scan';
      const ri = window._doInlineRoll; let rolls = 0;
      window._doInlineRoll = () => { rolls++; return { featValue: 1, featSpecial: null, featLabel: '1', total: 2, icons: 0, outcome: 'FAIL', dice: [1] }; };
      await playAttempt(); await playAttempt(); const twice = rolls;
      playLookAround(); await playAttempt(); const after = rolls;
      window._doInlineRoll = ri; window.showModal = rm; char.saga.failedAt = null; saveCharacter();
      return { twice, after };`);
    checks.push({ ok: !fa.err && fa.twice === 1 && fa.after === 2, msg: `after a failed attempt the same try waits until something else happens (${JSON.stringify(fa)})` });

    // ---- E8. The first screen asks once about sound ----
    const snd = await safe(`
      localStorage.removeItem('tor2e-sound'); localStorage.removeItem('tor2e-sound-asked');
      const html = firstRunHtml(); const asks = /Play with sound\\?/.test(html);
      document.body.insertAdjacentHTML('beforeend', '<div id="snd-t">' + html + '</div>');
      soundAnswer(false); const off = localStorage.getItem('tor2e-sound') === '0' && !document.querySelector('#snd-t .fr-sound');
      document.getElementById('snd-t').remove(); const again = /Play with sound\\?/.test(firstRunHtml());
      localStorage.removeItem('tor2e-sound'); return { asks, off, again };`);
    checks.push({ ok: !snd.err && snd.asks && snd.off && !snd.again, msg: `the first screen asks once whether to play with sound, and remembers the answer (${JSON.stringify(snd)})` });

    checks.push({ ok: errors.length === 0, msg: `no page errors (${errors.slice(0, 3).join(' | ')})` });
    await context.close();
    return { checks };
  }
};
