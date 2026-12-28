// understand — fixes for what confused first-time players in the understanding test of
// 2026-12-24 (docs/understand-2026-12-24/report.html). Each check does what a player does and
// reads what a player sees (GOTCHA 20), and was proven to fail with its fix reverted.
module.exports = {
  name: 'understand',
  async run({ browser, baseUrl, newPage }) {
    const checks = [];
    const { context, page, errors } = await newPage(browser, baseUrl + '/character-tracker.html');
    await page.setViewportSize({ width: 390, height: 844 });
    const safe = fn => page.evaluate(async src => { try { return await (new Function('return (async()=>{' + src + '})()'))(); } catch (e) { return { err: String(e && e.message || e) }; } }, fn);
    const reset = `
      loadPregen(0); document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      char.striderMode = true; char.saga = Object.assign(char.saga || {}, { started: true, premise: 'Orcs on the East Road.', step: 'haven', scene: null, ended: false });
      char.journey = { active: false }; char.encounter = { active: false, round: 1, foes: [], weaponIdx: 0, adv: {} };
      char.endCur = char.endMax; char.fatigue = 0; char.weary = false; char.miserable = false; char.shadow = 0; char.scars = 0;
      char.wounded = false; char.dying = false; char.injury = ''; char.injuryDays = 0; char.milestonesDue = [];
      saveCharacter(); render(); refreshStriderUI(); openNavGroup('play'); renderPlay();`;
    const shut = `document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));`;
    await safe(reset + ' return 1;');

    // ---- 1. In a fight you see what your own blow did, into the next round ----
    const blow = await safe(reset + `
      sagaState().step = 'location'; saveCharacter();
      const B = allBestiary(); addFoeFromBestiary(B.findIndex(x => /Orc Soldier/.test(x.name))); ${shut}
      openNavGroup('play'); renderPlay(); await new Promise(r => setTimeout(r, 50));
      const real = window._doInlineRoll;
      window._doInlineRoll = (d, fav, tn, label, opts) => (opts && opts.foe) ? { featValue: 1, featSpecial: null, featLabel: '1', total: 1, icons: 0, outcome: 'FAIL' } : { featValue: 8, featSpecial: null, featLabel: '8', total: 30, icons: 0, outcome: 'SUCCESS' };
      const r0 = enc().round;
      document.querySelector('#battle-board .bb-foe:not([disabled])').click();
      for (let i = 0; i < 60 && enc().round === r0; i++) await new Promise(x => setTimeout(x, 100));
      await new Promise(x => setTimeout(x, 100));
      const mine = document.querySelector('#battle-board [data-bot="board-mine"]');
      const out = { round: enc().round, r0, mine: mine ? mine.textContent : null, vis: !!(mine && mine.checkVisibility()) };
      window._doInlineRoll = real; endEncounter({ fled: true }); renderPlay();
      return out;`);
    checks.push({ ok: !blow.err && blow.round === blow.r0 + 1 && blow.vis && /^Last round: You hit the .+: it loses \d+ Endurance$/.test(blow.mine || ''),
      msg: `after the foes strike back and the round turns, your own last blow stays under your portrait, with what it cost the foe (${JSON.stringify(blow)})` });

    // ---- 2. Milestones wait under the choices, not over them ----
    const ms = await safe(reset + `
      sagaState().step = 'location'; char.experienceMode = 'milestone';
      char.milestonesDue = [{ name: 'Accept a mission from a patron', sp: 1, ap: 0 }, { name: 'Complete a meaningful journey', sp: 0, ap: 1 }];
      saveCharacter(); renderPlay();
      const card = document.querySelector('#play-body button.ccard'), ban = document.querySelector('#play-body .ms-banner');
      return { card: !!card, ban: !!ban, cardFirst: !!(card && ban && (card.compareDocumentPosition(ban) & Node.DOCUMENT_POSITION_FOLLOWING)), cardTop: card ? Math.round(card.getBoundingClientRect().top) : null };`);
    checks.push({ ok: !ms.err && ms.card && ms.ban && ms.cardFirst,
      msg: `milestones waiting to be claimed sit under the choice cards, so the choices stay in view (${JSON.stringify(ms)})` });

    // ---- 3. A warning carries its own way out ----
    const warn = await safe(reset + `
      char.endCur = 0; saveCharacter(); renderPlay();
      const cardD = document.querySelector('#play-body .callout.danger');
      const btnD = cardD && [...cardD.querySelectorAll('button')].find(b => /^Come round/.test(b.textContent));
      const out = { downBtn: !!btnD };
      if (btnD) { btnD.click(); out.cameRound = (parseInt(char.endCur) || 0) === 1; }
      char.wounded = true; char.injury = 'Severe Injury'; char.injuryDays = 6; char.injuryKind = 'severe'; char.firstAidDone = false; saveCharacter(); renderPlay();
      const cardW = document.querySelector('#play-body .callout.danger');
      const btnW = cardW && [...cardW.querySelectorAll('button')].find(b => /^Tend the wound/.test(b.textContent));
      out.woundBtn = btnW ? btnW.textContent : null;
      char.endCur = 0; saveCharacter(); renderPlay();
      document.querySelectorAll('#toast-wrap .toast').forEach(t => t.remove());
      _playDownGuard();
      const t = [...document.querySelectorAll('#toast-wrap .toast')].pop();
      out.toastBtn = !!(t && [...t.querySelectorAll('button')].some(b => /Come round/.test(b.textContent)));
      return out;`);
    checks.push({ ok: !warn.err && warn.downBtn && warn.cameRound && /heals in 6 days/.test(warn.woundBtn || '') && warn.toastBtn,
      msg: `"You are unconscious" carries Come round (and it works), "You are Wounded" carries Tend the wound with the days left, and the "come round first" note has the button too (${JSON.stringify(warn)})` });

    // ---- 4. Rest says what it gives ----
    const rest = await safe(reset + `
      char.journey = { active: true, origin: 'Bree', destination: 'Weathertop', totalHexes: 6, currentHex: 2, nextEventHex: 99, events: [], daysElapsed: 1 };
      sagaState().step = 'journey'; char.hopeCur = 3; char.endCur = 5; saveCharacter(); renderPlay();
      const camp = [...document.querySelectorAll('#play-body button.ccard')].find(b => /Make camp/.test(b.getAttribute('aria-label') || ''));
      const hint = camp ? camp.getAttribute('aria-label') + ' ' + (camp.title || '') : '';
      await playRest();
      const said = [...document.querySelectorAll('#play-body .play-feed > *')].map(x => x.textContent).join(' ');
      return { hint, hope: char.hopeCur, said: /Hope does not come back with sleep/.test(said), hopeRow: (typeof row === 'undefined') };`);
    checks.push({ ok: !rest.err && /Hope and Fatigue stay/.test(rest.hint) && !/recover/i.test(rest.hint) && rest.said,
      msg: `"Make camp" says sleep brings back Endurance and Hope and Fatigue stay, and after the night the story says Hope returns in a Fellowship Phase (${JSON.stringify(rest)})` });

    // ---- 5. The newest result is brought into view ----
    // A small phone, where the story is long enough to scroll: on a tall screen the bug cannot show.
    await page.setViewportSize({ width: 375, height: 600 });
    const scr = await safe(reset + `
      sagaState().step = 'location'; char.journey = { active: false, destination: 'Bree' }; saveCharacter(); renderPlay();
      for (let i = 0; i < 6; i++) playSay('Line ' + i + ' of the story so far, long enough to wrap on a phone screen.', 'story');
      window._beatSeen = _playFeedN; renderPlay();
      window.scrollTo(0, document.body.scrollHeight); await new Promise(r => setTimeout(r, 80));
      const btn = [...document.querySelectorAll('button.ccard')].find(b => /Look around/.test(b.getAttribute('aria-label') || ''));
      btn.click(); await new Promise(r => setTimeout(r, 400));
      const first = document.querySelector('#play-body .play-feed > .beat-cur');
      const hd = document.querySelector('header').getBoundingClientRect().bottom;
      const top = first ? first.getBoundingClientRect().top : null;
      return { top: Math.round(top), header: Math.round(hd), inView: top !== null && top >= hd - 2 && top < innerHeight - 60, text: first ? first.textContent.slice(0, 40) : '' };`);
    await page.setViewportSize({ width: 390, height: 844 });
    checks.push({ ok: !scr.err && scr.inView,
      msg: `after Look around, the first new line of the story is on screen, under the header (${JSON.stringify(scr)})` });

    // ---- 6. The story can be ended from the Story screen; sessions are counted ----
    const end = await safe(reset + `
      const op = window.promptStyled; window.promptStyled = async () => 'The road east is no longer safe.';
      char.saga = { started: false }; saveCharacter();
      await sagaBegin(); window.promptStyled = op; ${shut}
      const afterBegin = char.saga.sessions;
      char.saga.sessionDay = 'Mon Jan 01 2001'; _playFeed.length = 0; saveCharacter();
      playWelcomeBack();
      const afterReturn = char.saga.sessions;
      sagaState().step = 'fellowship'; saveCharacter(); renderPlay();
      const all = [...document.querySelectorAll('#play-body button.ccard')].map(b => b.getAttribute('aria-label') || '');
      return { afterBegin, afterReturn, endCard: all.some(a => /^End the tale/.test(a) || / — End the tale here/.test(a)) };`);
    checks.push({ ok: !end.err && end.afterBegin === 1 && end.afterReturn === 2 && end.endCard,
      msg: `beginning the saga is session 1, coming back another day is session 2, and after a Fellowship Phase "End the tale here" is a choice (${JSON.stringify(end)})` });

    // ---- 7. Questions a beginner can't answer suggest an answer ----
    const q = await safe(reset + `
      const msgs = [];
      const real = window.showModal; window.showModal = async o => { msgs.push(o.message || ''); return null; };
      const off = window._storyHopeOff; window._storyHopeOff = false;
      try { await _askRoadKind(); await _askRoadAlong(); } finally { window.showModal = real; window._storyHopeOff = off; }
      return { msgs, ok: msgs.length === 2 && msgs.every(m => /Not sure\\?/.test(m)) };`);
    checks.push({ ok: !q.err && q.ok, msg: `"What kind of road?" and "Is there a road?" each say what to choose when you are not sure (${JSON.stringify(q && q.msgs && q.msgs.map(m => m.slice(-60)))})` });

    // ---- 8. The Fellowship Phase: Ordinary ticked at the start; its last step finishes from the bottom bar ----
    const fp = await safe(reset + `
      char.fpWizardState = null; openFPWizard(true);
      const ord = document.querySelector('#fp-type-ord.on[aria-pressed="true"]');
      fpState.step = 4; fpState.recoveryApplied = true; fpRenderStep && fpRenderStep();
      const cb = document.getElementById('fp-complete-btn'), nx = document.getElementById('fp-next-btn');
      const nav = document.querySelector('.fp-nav');
      const out = { ordinary: !!ord, ordText: ord ? ord.textContent.trim().slice(0, 20) : null, complete: !!(cb && cb.checkVisibility()), inNav: !!(cb && nav && nav.contains(cb)), nextHidden: !!(nx && !nx.checkVisibility()),
        limits: (document.getElementById('fp-undertaking-limits') || {}).textContent || '' };
      fpClose(); ${shut}
      return out;`);
    checks.push({ ok: !fp.err && fp.ordinary && /Ordinary/i.test(fp.ordText || '') && fp.complete && fp.inNav && fp.nextHidden && /^Pick one, then press Complete/.test(fp.limits),
      msg: `a Fellowship Phase starts with Ordinary ticked, and its last step says "Pick one, then Complete" and puts Complete in the bottom bar (${JSON.stringify(fp)})` });

    // ---- 9. A finished long task says so at the top, with the way back ----
    const task = await safe(reset + `
      sagaState().step = 'location'; saveCharacter();
      char.skillEndeavour = { active: true, task: 'Mend the boat', resistance: 3, timeLimit: 4, riskLevel: 'standard', attemptsUsed: 2, successesScored: 3, rolls: [], outcome: null };
      saveCharacter(); playOpenScene('endeavour'); await new Promise(r => setTimeout(r, 50));
      finalizeSkillEndeavour('success'); renderPlay(); await new Promise(r => setTimeout(r, 50));
      const d = document.querySelector('#scene-board .sb-done');
      const b = d && [...d.querySelectorAll('button')].find(x => /^Back to the story/.test(x.textContent));
      const out = { done: !!d, text: d ? d.textContent.replace(/\\s+/g, ' ').trim().slice(0, 80) : null, back: !!b, top: d ? Math.round(d.getBoundingClientRect().top) : null };
      if (b) { b.click(); out.left = !sagaState().scene; }
      const form = document.getElementById('se-setup-card');
      out.notSure = /Not sure\\?/.test(form ? form.textContent : '');
      char.skillEndeavour = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.skillEndeavour)); saveCharacter(); renderPlay();
      return out;`);
    checks.push({ ok: !task.err && task.done && /You managed it/.test(task.text || '') && task.back && task.left && task.notSure,
      msg: `a finished long task says "Done" at the top with Back to the story, and its set-up says to leave the numbers if unsure (${JSON.stringify(task)})` });

    // ---- 10. When a roll goes your way at the place, the next step is the road home, in one press ----
    const home = await safe(reset + `
      sagaState().step = 'location'; char.journey = { active: false, destination: 'Bree' }; saveCharacter();
      const real = window._doInlineRoll; window._doInlineRoll = () => ({ featValue: 9, featSpecial: null, featLabel: '9', total: 30, icons: 0, outcome: 'SUCCESS' });
      const realM = window.showModal; let asked = null;
      window.showModal = async o => { if (/What do you do/i.test(o.title || '')) return (o.buttons.find(b => b.value) || {}).value; if (/Going home/.test(o.title || '')) return 'yes'; asked = o.title; return null; };
      try { await playAttempt(); } finally { window._doInlineRoll = real; }
      renderPlay();
      const first = document.querySelector('#play-body button.ccard');
      const hint = (document.querySelector('#play-body [data-bot="next-hint"]') || {}).textContent || '';
      const homeBtn = document.querySelector('#play-body button.ccard[onclick^="playHeadHome"]');
      const out = { first: first ? first.getAttribute('aria-label') : null, hint, home: homeBtn ? homeBtn.getAttribute('aria-label') : null };
      homeBtn && homeBtn.click(); await new Promise(r => setTimeout(r, 80));
      window.showModal = realM; ${shut}
      out.asked = asked;
      return out;`);
    checks.push({ ok: !home.err && !/Head home|business/i.test(home.first || '') && !/business|went your way/i.test(home.hint) && /Head home/.test(home.home || '') && home.asked === 'The road home',
      msg: `after a roll goes your way at the place, "Head home" is offered but does not lead or claim the errand is done, and one press asks the way home (owner's choice 2026-12-27) (${JSON.stringify(home)})` });

    // ---- 11. The Hope question: the two answers look different ("Roll without it" leads, owner's choice 2026-12-26), and +2 on the road is explained ----
    const hope = await safe(reset + `
      char.hopeCur = 3; char.journey = { active: true, destination: 'Weathertop', totalHexes: 6, currentHex: 2 }; saveCharacter();
      const off = window._storyHopeOff; window._storyHopeOff = false;
      const p = storyHope('Travel'); await new Promise(r => setTimeout(r, 60));
      const btns = [...document.querySelectorAll('#styled-modal-buttons button')].map(b => ({ t: b.textContent, quiet: b.classList.contains('btn-secondary') }));
      const msg = document.getElementById('styled-modal-body').textContent;
      const no = [...document.querySelectorAll('#styled-modal-buttons button')].find(b => /without it/.test(b.textContent)); no && no.click(); await p;
      window._storyHopeOff = off;
      return { btns, msg: msg.slice(0, 700) };`);
    checks.push({ ok: !hope.err && hope.btns.some(b => /Spend 1 Hope/.test(b.t) && b.quiet) && hope.btns.some(b => /without it/.test(b.t) && !b.quiet) && /2 dice, not 1, because a Strider on the road is Inspired/.test(hope.msg),
      msg: `the Hope question's two answers look different, and it says why Hope gives 2 dice on the road (${JSON.stringify(hope)})` });

    // ---- 12. Smaller things ----
    const small = await safe(reset + `
      const out = {};
      toggleMenu(); const mc = document.querySelector('#menu-overlay .menu-close'); out.menuClose = !!(mc && mc.checkVisibility() && /Close/.test(mc.textContent));
      mc && mc.click(); out.menuShut = !document.getElementById('menu-overlay').classList.contains('show');
      char.skillPts = 3; saveCharacter(); openSpendXP('skill');
      out.xp = document.getElementById('spend-xp-budget').textContent;
      out.row = ([...document.querySelectorAll('#spend-xp-list .xp-row')][0] || {}).textContent || '';
      ${shut}
      renderSpecialSuccessPanel(2);
      const sp = document.getElementById('strider-special-success');
      out.special = sp ? sp.textContent : '';
      if (sp) sp.style.display = 'none';
      ensureActiveScene(); pushBlock('prose', 'note', 'We left at dawn.', 'manual'); journal.activeSceneId = null; ensureActiveScene(); pushBlock('prose', 'note', 'Rain at noon.', 'manual');
      renderChronicle && renderChronicle();
      const tl = document.getElementById('ch-timeline');
      out.journal = tl ? tl.innerHTML : '';
      out.compose = (document.getElementById('ch-compose') || {}).placeholder || '';
      return out;`);
    checks.push({ ok: !small.err && small.menuClose && small.menuShut, msg: `the Menu has a Close button you can see, and it closes the Menu (${JSON.stringify({ c: small.menuClose, s: small.menuShut })})` });
    checks.push({ ok: !small.err && /costs 4 points or more; you have 3/.test(small.xp) && !/Need \d+ pts/.test(small.row),
      msg: `with 3 Skill points the Spend sheet says a skill costs 4 or more and you have 3 (${JSON.stringify((small.xp || '').slice(0, 140))})` });
    checks.push({ ok: !small.err && !/Cancel a Failure|Co-op only/.test(small.special) && /not necessarily related to the task at hand/.test(small.special) && !/…/.test(small.special),
      msg: `a solo Special Success offers no co-op spend and shows each description in full (${JSON.stringify((small.special || '').slice(0, 120))})` });
    checks.push({ ok: !small.err && !/>OPEN</.test(small.journal) && />Latest ↓</.test(small.journal) && />Edit</.test(small.journal) && /One line is enough/.test(small.compose),
      msg: `the Journal's buttons have words, no "OPEN" badge, and the writing box gives an idea (${JSON.stringify(small.compose)})` });

    // ---- The Journal: the box and its save button are on the first screen; the floating Write steps aside ----
    const jw = await safe(`
      openNavGroup('journal'); renderChronicle(); window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 250));
      const save = [...document.querySelectorAll('#panel-chronicle button')].find(b => /^Save to the journal/.test(b.textContent));
      const r = save ? save.getBoundingClientRect() : null, fab = document.querySelector('.ch-quill-fab');
      const out = { save: !!save, inView: !!(r && r.top > 0 && r.bottom < innerHeight - 70), fabHidden: !!(fab && !fab.checkVisibility()) };
      window.scrollTo(0, document.body.scrollHeight); await new Promise(r => setTimeout(r, 250));
      out.fabLater = !!(fab && fab.checkVisibility() && /Write/.test(fab.textContent));
      openNavGroup('play');
      return out;`);
    checks.push({ ok: !jw.err && jw.save && jw.inView && jw.fabHidden,
      msg: `opening the Journal, the writing box's "Save to the journal" is on the first screen and the floating Write is out of the way (${JSON.stringify(jw)})` });

    // ---- Round 2: what the beginners still guessed at ----
    const r2 = await safe(reset + `
      const out = {};
      const msgs = []; const realM = window.showModal;
      window.showModal = async o => { msgs.push({ t: o.title, m: o.message || '', b: (o.buttons || []).map(x => ({ l: x.label, sec: !!(x.secondary || x.cancel) })) }); return null; };
      const off = window._storyHopeOff; window._storyHopeOff = false;
      try {
        await _askRoadKind('Bree', 'Lake-town');
        char.journey = { active: false, destination: 'Lake-town', totalHexes: 6 }; sagaState().step = 'home'; saveCharacter();
        await playSetOutHome();
        await playTrayRoll('Awareness');
      } finally { window.showModal = realM; window._storyHopeOff = off; }
      const kind = msgs[0], home = msgs[1], roll = msgs[2];
      out.kindNamed = !!kind && /Bree/.test(kind.m) && /Lake-town/.test(kind.m);
      out.kindOneLoud = !!kind && kind.b.filter(b => !b.sec).length === 1;
      out.homeOther = !!home && home.b.filter(b => /^Another road/.test(b.l)).length === 3 && /without any rolls/.test(home.m);
      out.rollLine = roll ? roll.m.replace(/<[^>]+>/g, '') : null;
      toggleMenu(); out.rulesRow = [...document.querySelectorAll('#menu-overlay .menu > button')].some(b => /Rules reference/.test(b.textContent)); toggleMenu();
      char.striderMode = true; refreshEyeOfMordor(); const ep = document.getElementById('eye-pill');
      out.eyeWord = !!(ep && ep.querySelector('.eye-word') && ep.querySelector('.eye-word').checkVisibility());
      adj('endCur', -2); await new Promise(r => setTimeout(r, 120));
      out.delta = [...document.querySelectorAll('#hero-portrait .pt-delta')].map(x => x.textContent).join('|'); adj('endCur', 2);
      out.seLabels = [...document.querySelectorAll('#se-setup-card label')].map(l => l.textContent).join('|');
      out.yule = [...document.querySelectorAll('#fp-step-1 .hint')].map(e => e.textContent).join(' ');
      out.journalTitle = (document.querySelector('#panel-chronicle [data-hint="Scene"]') || {}).textContent || '';
      return out;`);
    checks.push({ ok: !r2.err && r2.kindNamed && r2.kindOneLoud, msg: `"What kind of road?" names where the road goes, and only the suggested answer stands out (${JSON.stringify({ n: r2.kindNamed, o: r2.kindOneLoud })})` });
    checks.push({ ok: !r2.err && r2.homeOther, msg: `the road home says the way you came needs no rolls, and other roads read "Another road — …" (${r2.homeOther})` });
    checks.push({ ok: !r2.err && /no training in Awareness, so you roll only the big Feat die/.test(r2.rollLine || '') && /Reach \d+ or more to succeed/.test(r2.rollLine || ''),
      msg: `a roll's question says what is rolled and what to reach, in words (${JSON.stringify(r2.rollLine)})` });
    checks.push({ ok: !r2.err && !r2.rulesRow && r2.eyeWord && /−2 Endurance/.test(r2.delta),
      msg: `the Menu lists Rules once (as a tool), the Eye in the header says "Eye", and a change floats as "−2 Endurance" (${JSON.stringify({ rules: r2.rulesRow, eye: r2.eyeWord, d: r2.delta })})` });
    checks.push({ ok: !r2.err && /How hard is it\?/.test(r2.seLabels) && /How many tries/.test(r2.seLabels) && /What does failing cost\?/.test(r2.seLabels) && /undertakings[ —(]+things your hero can do/.test(r2.yule) && /^Your journal/.test(r2.journalTitle.trim()),
      msg: `the long task asks its set-up as questions, Yule explains undertakings, and the Journal is called "Your journal" (${JSON.stringify(r2.seLabels)})` });

    const r3 = await safe(reset + `
      const out = {};
      sagaState().step = 'location'; saveCharacter();
      const B = allBestiary(); addFoeFromBestiary(B.findIndex(x => /Orc Soldier/.test(x.name))); ${shut}
      openNavGroup('play'); renderPlay(); await new Promise(r => setTimeout(r, 50));
      out.gist = [...document.querySelectorAll('#battle-board .bb-st .bb-gist')].map(x => x.textContent).join('|');
      out.cue = (document.querySelector('#battle-board .bb-cue') || {}).textContent || '';
      out.cueBtns = document.querySelectorAll('#battle-board .bb-cue button').length; out.weapons = _equippedWeapons().length;
      endEncounter({ fled: true });
      const msgs = []; const realP = window.promptStyled, realC = window.confirmStyled;
      window.promptStyled = async m => { msgs.push(m); return null; }; window.confirmStyled = async m => { msgs.push(m); return false; };
      try { await sagaEnd(); await sagaEndSession(); } finally { window.promptStyled = realP; window.confirmStyled = realC; }
      out.end = msgs[0] || ''; out.session = msgs[1] || '';
      document.querySelectorAll('#toast-wrap .toast').forEach(t => t.remove());
      openNavGroup('play'); loadPregen(1); ${shut}
      out.toast = [...document.querySelectorAll('#toast-wrap .toast')].some(t => /ready to play/.test(t.textContent));
      return out;`);
    checks.push({ ok: !r3.err && /hit harder/.test(r3.gist) && /guard/.test(r3.gist), msg: `each stance on the battle board says in two words what it does (${JSON.stringify(r3.gist)})` });
    checks.push({ ok: !r3.err && /^Tap the Orc Soldier above to strike with your /.test(r3.cue.trim()) && r3.cueBtns === (r3.weapons > 1 ? 1 : 0),
      msg: `the battle board names the foe to tap, and the weapon is words, not a button that looks like the attack (${JSON.stringify({ cue: r3.cue, btns: r3.cueBtns, w: r3.weapons })})` });
    checks.push({ ok: !r3.err && /reopen the story later/.test(r3.end) && /Your story is saved/.test(r3.session) && !/scheme|session XP/.test(r3.session),
      msg: `ending the saga says it can be reopened, and ending a session says the story is saved, without "scheme" or "session XP" (${JSON.stringify(r3.session.slice(0, 90))})` });
    checks.push({ ok: !r3.err && !r3.toast, msg: `choosing a ready-made hero on the Story screen puts no note over the cards (${r3.toast})` });

    // ---- Round 3 (2026-12-25): what the beginners still guessed at ----
    const r4 = await safe(reset + `
      const out = {};
      const realM = window.showModal, realR = Math.random, off = window._storyHopeOff;
      window.showModal = async () => true; window._storyHopeOff = true;
      const feedText = () => _playFeed.slice(-2).map(f => f.text.replace(/<[^>]+>/g, '')).join(' ¶ ');
      try {
        const rated = _rollables().find(x => !x.item.isProf && parseInt(x.s.rating) > 0).item.name; Math.random = () => 0.999; await playTrayRoll(rated); out.rune = feedText();
        Math.random = () => 0.0001; await playTrayRoll('Awareness'); out.fail = feedText();
      } finally { Math.random = realR; window.showModal = realM; window._storyHopeOff = off; }
      char.milestonesDue = [{ name: XP_MILESTONES[0].name, sp: 1, ap: 0 }, { name: XP_MILESTONES[1].name, sp: 0, ap: 1 }]; saveCharacter(); renderPlay();
      const fold = document.querySelector('#play-body details.ms-fold');
      out.fold = !!fold && !fold.open && /2 milestones you can claim/.test(fold.querySelector('summary').textContent);
      char.milestonesDue = []; saveCharacter();
      openNavGroup('hero'); render();
      const sheet = document.getElementById('hero-sheet'); out.sheet = sheet ? sheet.textContent : '';
      openNavGroup('play'); renderPlay();
      out.seals = [...document.querySelectorAll('#camp-seals .seal-word')].map(x => x.textContent).join('|');
      out.date = dateLabel({ year: 2965, month: SHIRE_MONTHS[3], day: 13 });
      toggleMenu(); const wb = document.getElementById('where-btn'); out.where = wb ? wb.textContent : ''; toggleMenu();
      sagaState().ended = true; sagaState().endedHow = 'She went home to Dale.'; saveCharacter(); renderPlay();
      out.end = (document.getElementById('play-body') || {}).innerText || '';
      out.endBtns = [...document.querySelectorAll('#play-body button')].map(b => b.textContent.trim());
      sagaState().ended = false; saveCharacter(); renderPlay();
      return out;`);
    checks.push({ ok: !r4.err && /The Rune on the big die/.test(r4.rune) && /Each ✦/.test(r4.rune),
      msg: `a roll that shows the Rune says so on the line, and says what a ✦ is (${JSON.stringify((r4.rune || '').slice(0, 160))})` });
    checks.push({ ok: !r4.err && /Failure/.test(r4.fail) && /Say what it costs you/.test(r4.fail) && /someone notices/.test(r4.fail) && /feather/.test(r4.fail),
      msg: `after a failed roll the story suggests what it might cost and points at the feather to write it (${JSON.stringify((r4.fail || '').slice(-180))})` });
    checks.push({ ok: !r4.err && r4.fold, msg: `two milestones fold into one closed line, "2 milestones you can claim" (${r4.fold})` });
    checks.push({ ok: !r4.err && /Fellowship rating/.test(r4.sheet) && /Fellowship points left/.test(r4.sheet),
      msg: `the hero page tells the Fellowship rating apart from the Fellowship points left (${/Fellowship rating/.test(r4.sheet)}, ${/Fellowship points left/.test(r4.sheet)})` });
    checks.push({ ok: !r4.err && /session/.test(r4.seals) && /adventure/.test(r4.seals) && /\(about April\)/.test(r4.date) && /^Alone or at a table\?/.test(r4.where.trim()),
      msg: `the wax seals say what they count, a Shire date gives the month it falls in, and the menu asks "Alone or at a table?" (${JSON.stringify({ s: r4.seals, d: r4.date, w: r4.where })})` });
    checks.push({ ok: !r4.err && /The last line of .+['\u2019]s story/.test(r4.end) && /She went home to Dale\./.test(r4.end) && !/retired/i.test(r4.end)
      && r4.endBtns.includes('Start a new hero') && r4.endBtns.includes('Read the story in your journal'),
      msg: `the end screen shows the story's last line and offers a new hero or the journal (${JSON.stringify(r4.endBtns)})` });

    checks.push({ ok: errors.length === 0, msg: `0 page errors (got ${errors.length}${errors.length ? ': ' + errors[0] : ''})` });
    await context.close();
    return { checks };
  }
};
