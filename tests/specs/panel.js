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

    checks.push({ ok: errors.length === 0, msg: `no page errors (${errors.slice(0, 3).join(' | ')})` });
    await context.close();
    return { checks };
  }
};
