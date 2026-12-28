// story — the storybook redesign (2026-10-07): Story · Hero · Journal, the hero portrait with its
// rings, Tools as full pages, and the Night / Day / High-contrast looks. Every check asserts what a
// player sees or can do (GOTCHA 20) and was proven to fail with its fix reverted.
module.exports = {
  name: 'story',
  async run({ browser, baseUrl, newPage }) {
    const checks = [];
    const { context, page, errors } = await newPage(browser, baseUrl + '/character-tracker.html');
    await page.setViewportSize({ width: 390, height: 844 });
    const safe = fn => page.evaluate(async src => { try { return await (new Function('return (async()=>{' + src + '})()'))(); } catch (e) { return { err: String(e && e.message || e) }; } }, fn);
    await safe(`
      loadPregen(0); document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      char.striderMode = true; saveCharacter(); render(); refreshStriderUI(); return 1;`);

    // ---- Night is the look a new player gets ----
    const look = await safe(`localStorage.removeItem('tor2e-theme'); applyTheme();
      return { night: document.body.classList.contains('night'), bg: getComputedStyle(document.body).getPropertyValue('--bg').trim() };`);
    checks.push({ ok: !look.err && look.night && look.bg === '#11141b', msg: `Night is the default look (${JSON.stringify(look)})` });

    // ---- Tools: every tool opens from Menu → Tools as a full page, and Back returns to the story ----
    const tools = await safe(`
      const out = { opened: [], missing: [], shown: TOOLS.filter(t => _tabShown(t.tab)).length };
      openNavGroup('play');
      for (const t of TOOLS) {
        if (!_tabShown(t.tab)) continue;
        toggleMenu();
        const tile = document.querySelector('#menu-tools .tool-tile[data-tool="' + t.tab + '"]');
        if (!tile || !tile.checkVisibility()) { out.missing.push(t.tab); toggleMenu(); continue; }
        tile.click(); await new Promise(r => setTimeout(r, 60));
        const p = document.getElementById('panel-' + t.tab);
        const bar = document.getElementById('tool-bar');
        const strip = document.querySelector('.tabs');
        if (p.classList.contains('active') && bar.checkVisibility() && bar.textContent.includes(t.label) && !strip.checkVisibility()) out.opened.push(t.tab);
        closeTool(); await new Promise(r => setTimeout(r, 30));
      }
      out.back = document.getElementById('panel-play').classList.contains('active');
      return out;`);
    checks.push({ ok: !tools.err && tools.missing.length === 0 && tools.opened.length >= 6 && tools.opened.length === tools.shown && tools.back,
      msg: `each tool opens from Menu → Tools as its own page with a Back bar, and Back returns to the story (${JSON.stringify(tools)})` });

    const back = await safe(`openNavGroup('hero'); openTool('dice'); await new Promise(r => setTimeout(r, 30)); document.querySelector('#tool-bar .tb-back').click();
      return { group: document.body.dataset.group };`);
    checks.push({ ok: !back.err && back.group === 'hero', msg: `Back returns to the place you opened the tool from (${JSON.stringify(back)})` });

    // ---- The portrait: rings show Endurance and Hope, Shadow eats into Hope, a wound cracks it ----
    const pt = await safe(`
      openNavGroup('play');
      const keep = { e: char.endCur, s: char.shadow, w: char.wounded };
      char.endCur = Math.round(char.endMax / 2); char.shadow = 2; char.wounded = false; saveCharacter(); render();
      const dash = sel => { const c = document.querySelector('#hero-portrait ' + sel); if (!c) return null; const [a, b] = c.getAttribute('stroke-dasharray').split(' ').map(Number); return +(a / b).toFixed(2); };
      const r = { end: dash('.pt-end'), hope: dash('.pt-hope'), shadow: dash('.pt-shadow'), crackBefore: !!document.querySelector('#hero-portrait .pt-crack') };
      char.wounded = true; saveCharacter(); render();
      r.crack = !!document.querySelector('#hero-portrait .pt-crack');
      r.label = document.getElementById('hero-portrait').getAttribute('aria-label');
      char.endCur = keep.e; char.shadow = keep.s; char.wounded = keep.w; saveCharacter(); render();
      return r;`);
    checks.push({ ok: !pt.err && Math.abs(pt.end - .5) < .06 && pt.hope > 0 && pt.shadow > 0 && !pt.crackBefore && pt.crack,
      msg: `the portrait's red ring is Endurance, the gold ring Hope with Shadow eating into it, and a wound cracks it (${JSON.stringify(pt)})` });
    checks.push({ ok: !pt.err && /Endurance \d+ of \d+, Hope/.test(pt.label || '') && /Wounded/.test(pt.label || ''),
      msg: `a screen reader hears the numbers the rings show (${JSON.stringify(pt.label)})` });

    // ---- A change floats off the portrait ----
    const fl = await safe(`adj('endCur', -2); await new Promise(r => setTimeout(r, 120));
      const t = [...document.querySelectorAll('#hero-portrait .pt-delta')].map(x => x.textContent); adj('endCur', 2); return { t };`);
    checks.push({ ok: !fl.err && fl.t.some(x => /−2 End/.test(x)), msg: `losing Endurance floats "−2 End" off the portrait (${JSON.stringify(fl)})` });

    // ======== Stage 2: the story screen ========
    await safe(`char.saga = Object.assign(char.saga || {}, { started: true, premise: 'Orcs on the road.', step: 'haven' }); saveCharacter(); openNavGroup('play'); playClearFeed(); renderPlay(); return 1;`);

    // Beats: several things at once are told one at a time; the choices wait for the last.
    const bt = await safe(`
      playSay('First thing.'); playSay('Second thing.'); playSay('Third thing.'); renderPlay();
      const vis = () => [...document.querySelectorAll('#play-body .story-beat p')].filter(p => p.checkVisibility()).map(p => { const c = p.cloneNode(true); c.querySelectorAll('button').forEach(b => b.remove()); return c.textContent; });   // the line's words, not its buttons
      const choicesShown = () => { const c = document.querySelector('#play-body .play-choices'); return !!c && c.checkVisibility(); };
      const r = { a: vis(), more: (document.querySelector('.beat-next') || {}).textContent, choicesA: choicesShown() };
      document.querySelector('#play-body .story-beat').click(); await new Promise(x => setTimeout(x, 20));
      r.b = vis();
      document.querySelector('#play-body .story-beat').click(); await new Promise(x => setTimeout(x, 20));
      r.c = vis(); r.choicesC = choicesShown(); r.waitingC = !!document.querySelector('#play-body .story-beat.waiting');
      return r;`);
    checks.push({ ok: !bt.err && bt.a.join() === 'First thing.' && /2 more/.test(bt.more || '') && !bt.choicesA && bt.b.join() === 'Second thing.' && bt.c.join() === 'Third thing.' && bt.choicesC && !bt.waitingC,
      msg: `what happens is told one beat at a time — tap to go on — and the choices wait for the last beat (${JSON.stringify(bt)})` });

    // Choice cards: at most four, a few words each; the full wording is still there for a screen reader.
    const cc = await safe(`
      char.journey = Object.assign(char.journey || {}, { active: false, destination: 'Bree' }); sagaState().step = 'location'; saveCharacter(); renderPlay();
      const total = _playChoices().length;
      const cards = [...document.querySelectorAll('#play-body .play-choices .ccard')].filter(c => c.checkVisibility());
      const r = { n: cards.length, words: cards.map(c => c.querySelector('.c-short').textContent.trim().split(/\\s+/).length), labels: cards.map(c => c.getAttribute('aria-label') || ''), short: cards.map(c => c.querySelector('.c-short').textContent.trim()) };
      const more = cards.find(c => c.classList.contains('ccard-more'));
      if (more) { more.click(); r.after = [...document.querySelectorAll('#play-body .play-choices .ccard')].filter(c => c.checkVisibility()).length; }
      r.total = total; sagaState().step = 'haven'; saveCharacter(); renderPlay();
      return r;`);
    checks.push({ ok: !cc.err && cc.n >= 2 && cc.n <= 4 && cc.words.every(w => w <= 3) && cc.labels.filter(Boolean).every(l => l.length > 6) && cc.total > 4 && cc.after === cc.total,
      msg: `choices are 2–4 picture cards of 1–3 words, with the full wording kept for screen readers and "More" for the rest (${JSON.stringify(cc).slice(0, 220)})` });

    // The roll moment: a roll in the story takes the screen for a moment, and a tap returns.
    const rm = await safe(`
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      const sk = _heroSkill('Awareness'); _doInlineRoll(sk.rating, 'normal', sk.tn, 'Awareness · test');
      const el = document.getElementById('roll-moment');
      const r = { shown: !!el && el.classList.contains('show') && el.checkVisibility(), word: el && el.querySelector('.rm-word').textContent, dice: el ? el.querySelectorAll('.rm-die').length : 0, sub: el && el.querySelector('.rm-sub').textContent };
      el.click(); r.closed = !el.classList.contains('show');
      openNavGroup('hero'); _doInlineRoll(sk.rating, 'normal', sk.tn, 'Awareness · elsewhere'); r.notElsewhere = !el.classList.contains('show'); openNavGroup('play');
      return r;`);
    checks.push({ ok: !rm.err && rm.shown && /Success|Failure/.test(rm.word || '') && rm.dice >= 1 && /Awareness/.test(rm.sub || '') && rm.closed && rm.notElsewhere,
      msg: `a roll in the story is a full-screen moment — the dice, one word, what was rolled — and a tap goes back (${JSON.stringify(rm)})` });

    // Play session S32: a roll from the skill list on the Story screen shows ITS OWN result on the dice card.
    const rmt = await safe(`
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      const el0 = document.getElementById('roll-moment'); if (el0) el0.classList.remove('show');
      history.length = 0;
      const out = [];
      for (let k = 0; k < 2; k++) {
        const rp = window._rollPrompt; window._rollPrompt = async () => ({ go: true, picks: {} });
        await playTrayRoll('Song'); window._rollPrompt = rp;
        await new Promise(r => setTimeout(r, 30));
        const el = document.getElementById('roll-moment'), h = history[0];
        const want = h.total === '★' ? 'the Rune' : h.total + ' vs ' + h.tn;
        out.push({ shown: !!el && el.classList.contains('show'), sub: el && el.querySelector('.rm-sub').textContent, want,
          wordOk: !!el && (String(h.outcome).startsWith('SUCCESS') ? !/Failure/.test(el.querySelector('.rm-word').textContent) : /Failure/.test(el.querySelector('.rm-word').textContent)) });
        if (el) el.click();
      }
      return out;`);
    checks.push({ ok: !rmt.err && rmt.length === 2 && rmt.every(r => r.shown && r.wordOk && (r.sub || '').includes(r.want)),
      msg: `a roll from the skill list shows its own result on the dice card, not the roll before (${JSON.stringify(rmt).slice(0, 300)})` });

    // The painted scene carries the mood: colour drains with Hope, the edges redden near the Hunt.
    const md = await safe(`
      const keep = { h: char.hopeCur, s: char.shadow, ea: char.eyeAwareness };
      const read = () => { const p = document.querySelector('#play-body .pscene'); return p ? { desat: parseFloat(p.style.getPropertyValue('--desat')), eye: parseFloat(p.style.getPropertyValue('--eye')), sky: !!p.querySelector('#ps-sky') } : null; };
      char.hopeCur = char.hopeMax; char.shadow = 0; char.eyeAwareness = 0; saveCharacter(); renderPlay(); const calm = read();
      char.hopeCur = 2; char.shadow = 1; char.eyeAwareness = huntThreshold(char) - 1; saveCharacter(); renderPlay(); const dark = read();
      char.hopeCur = keep.h; char.shadow = keep.s; char.eyeAwareness = keep.ea; saveCharacter(); renderPlay();
      return { calm, dark };`);
    checks.push({ ok: !md.err && md.calm && md.calm.sky && md.calm.desat === 0 && md.calm.eye === 0 && md.dark.desat > .6 && md.dark.eye > 0,
      msg: `the painted scene drains of colour as Hope runs out and reddens at the edges as the Eye nears the Hunt (${JSON.stringify(md)})` });

    // ======== Stage 3: fights, councils, tasks, the Band ========
    const bb = await safe(`
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      sagaState().step = 'location'; sagaState().scene = null; saveCharacter();
      const B = allBestiary();
      addFoeFromBestiary(B.findIndex(x => /Orc Soldier/.test(x.name))); addFoeFromBestiary(B.findIndex(x => /Warg/.test(x.name)));
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      openNavGroup('play'); renderPlay(); await new Promise(r => setTimeout(r, 50));
      const real = window._doInlineRoll;
      window._doInlineRoll = (d, fav, tn, label, opts) => (opts && opts.foe) ? { featValue: 1, featSpecial: null, featLabel: '1', total: 1, icons: 0, outcome: 'FAIL' } : { featValue: 8, featSpecial: null, featLabel: '8', total: 30, icons: 0, outcome: 'SUCCESS' };
      const r = { tokens: document.querySelectorAll('#battle-board .bb-foe').length, encHidden: !document.getElementById('encounter-card-wrap').checkVisibility(), round0: enc().round };
      const orc = enc().foes.find(f => /Orc/.test(f.name)); const before = orc.endCur;
      document.querySelector('#battle-board .bb-foe:not([disabled])').click();
      for (let i = 0; i < 60 && (enc().round === r.round0); i++) await new Promise(x => setTimeout(x, 100));
      r.hit = orc.endCur < before; r.round1 = enc().round; r.turn = encTurn();
      r.said = [...document.querySelectorAll('#play-body .play-feed .beat-cur, #play-body .play-feed .beat-old')].length > 0;
      document.querySelector('#battle-board .bb-acts .btn-quiet').click(); r.numbers = document.getElementById('encounter-card-wrap').checkVisibility();
      document.getElementById('play-fight').classList.remove('show-numbers');
      window._doInlineRoll = real;
      endEncounter({ fled: true }); renderPlay();
      return r;`);
    checks.push({ ok: !bb.err && bb.tokens === 2 && bb.encHidden && bb.hit && bb.round1 === bb.round0 + 1 && bb.turn === 'hero' && bb.numbers,
      msg: `a fight on ▶ Play is a board: tap a foe to strike it, the foes' turn plays itself, the next round comes back to you, and "All the numbers" opens the full tracker (${JSON.stringify(bb)})` });

    const cb = await safe(`
      char.council = { active: true, topic: 'A boat', resistance: 6, attitude: 'reluctant', introRolled: false, timeLimit: 0, attemptsUsed: 0, successesScored: 0, rolls: [] };
      saveCharacter(); playOpenScene('council'); await new Promise(r => setTimeout(r, 50));
      const names = () => [...document.querySelectorAll('#scene-board .sb-skill strong')].map(x => x.textContent);
      const r = { intro: names(), face: !!document.querySelector('#scene-board .sb-face.att-reluctant'), formHidden: !document.getElementById('council-active-card').checkVisibility() };
      Object.assign(char.council, { introRolled: true, timeLimit: 5, attemptsUsed: 2, successesScored: 1 }); saveCharacter(); renderPlay(); await new Promise(x => setTimeout(x, 20));
      r.talk = names(); r.candles = document.querySelectorAll('#scene-board .candle').length;
      const real = window._doInlineRoll; window._doInlineRoll = () => ({ featValue: 8, featSpecial: null, featLabel: '8', total: 30, icons: 0, outcome: 'SUCCESS' });
      const card = [...document.querySelectorAll('#scene-board .sb-skill')].find(b => /Persuade/.test(b.textContent)); await card.onclick();
      window._doInlineRoll = real;
      r.attempts = char.council.attemptsUsed; r.succ = char.council.successesScored;
      char.council.active = false; sagaState().scene = null; saveCharacter(); renderPlay();
      return r;`);
    checks.push({ ok: !cb.err && cb.intro.join() === 'Awe,Courtesy,Riddle' && cb.face && cb.formHidden && cb.talk.includes('Persuade') && cb.talk.length === 5 && cb.candles === 5 && cb.attempts === 3 && cb.succ > 1,
      msg: `a council on ▶ Play is a board — the listener's face, candles for the time, the skills as cards — and a card makes the attempt (${JSON.stringify(cb)})` });

    const eb = await safe(`
      char.skillEndeavour = { active: true, task: 'Climb the cliff', resistance: 6, timeLimit: 5, riskLevel: 'standard', attemptsUsed: 0, successesScored: 0, rolls: [], fitSkills: [] };   // "show my best skills" chosen
      saveCharacter(); playOpenScene('endeavour'); await new Promise(r => setTimeout(r, 50));
      const r = { cards: document.querySelectorAll('#scene-board .sb-skill').length, other: !!document.querySelector('#scene-board .sb-other') };
      char.skillEndeavour.active = false; sagaState().scene = null; saveCharacter(); renderPlay(); return r;`);
    checks.push({ ok: !eb.err && eb.cards === 5 && eb.other, msg: `a long task on ▶ Play offers the hero's four best skills as cards, and "Another skill" for the rest (${JSON.stringify(eb)})` });

    const band = await safe(`
      const was = char.moriaMode; char.moriaMode = true; char.band.allies = []; addStartingBand();
      char.band.allies[1].injury = 'severe'; char.band.allies[4].outOfAction = true; saveCharacter(); render();
      const p = document.getElementById('band-pill');
      const r = { heads: p.querySelectorAll('.bp-head').length, out: p.querySelectorAll('.bp-head.out').length, hurt: p.querySelectorAll('.bp-head.hurt').length, label: p.getAttribute('aria-label') };
      char.moriaMode = was; char.band.allies = []; saveCharacter(); refreshStriderUI(); render(); return r;`);
    checks.push({ ok: !band.err && band.heads === 6 && band.out === 1 && band.hurt === 1 && /5 of 6/.test(band.label || ''),
      msg: `in Moria the Band is a row of dwarf faces — dimmed when hurt, struck out when lost (${JSON.stringify(band)})` });

    // ---- Stage 4: the hero as four pages you swipe; a dot turns to its page ----
    const hp = await safe(`
      setCharEditing(false); openNavGroup('hero'); document.querySelector('.tab[data-tab="character"]').click(); renderHeroSheet();
      await new Promise(r => setTimeout(r, 450));
      const root = document.querySelector('#hero-sheet .hero-pages'); if (!root) return { err: 'no pages' };
      const keys = [...root.querySelectorAll('.hp-page')].map(p => p.dataset.page);
      const t = root.querySelector('.hp-track'), dots = root.querySelectorAll('.hp-dot');
      dots[2].click(); await new Promise(r => setTimeout(r, 80));
      const g = root.querySelector('.hp-page[data-page="gear"]').getBoundingClientRect(), tr = t.getBoundingClientRect();
      const onGear = Math.abs(g.left - tr.left) < 4 && dots[2].classList.contains('on') && !dots[0].classList.contains('on');
      const you = root.querySelector('.hp-page[data-page="you"]');
      const portrait = !!you.querySelector('.hp-portrait .portrait-svg') && !!you.querySelector('.hp-vit');
      dots[1].click(); await new Promise(r => setTimeout(r, 80));
      const n = history.length; const sk = root.querySelector('.hp-page[data-page="skills"] [onclick^="rollFromSheet"]'); if (sk) sk.click();
      const rolled = history.length > n; closeRollDrawer(); dots[0].click();
      return { keys, onGear, portrait, rolled };`);
    checks.push({ ok: !hp.err && hp.keys.join() === 'you,skills,gear,traits' && hp.onGear && hp.portrait && hp.rolled,
      msg: `the hero is four pages — You (portrait and vitals), Skills (tap to roll), Gear, Traits — and a dot turns to its page (${JSON.stringify(hp)})` });

    // ---- the peek copy of the hero keeps its portrait clipped (ids are stripped there) ----
    const pc = await safe(`openPeek('hero'); const c = document.querySelector('#peek-body .hp-portrait clipPath'); const g = document.querySelector('#peek-body .hp-portrait .pt-fig');
      const ok = !!c && !!g && g.getAttribute('clip-path') === 'url(#' + c.id + ')'; closePeek(); return { ok };`);
    checks.push({ ok: !pc.err && pc.ok, msg: `the hero's portrait stays clipped in the peek copy (${JSON.stringify(pc)})` });

    // ---- the Journal is one flowing story (play-together 2026-12-28: pages left screens of blank) ----
    const bk = await safe(`
      const save = JSON.stringify(journal), saga0 = JSON.stringify(char.saga || null);
      char.saga = Object.assign({}, char.saga || {}, { started: true, adventures: 2 });
      journal.scenes = []; journal.entries = []; journal.combatGroups = []; journal.activeSceneId = null;
      [['Adventure 1 — A Ranger is missing', 1, 4], ['The ford', 1, 1], ['Empty', 1, 0], ['Adventure 2 — The traitor', 2, 1]].forEach(([t, adv, n], i) => {
        const id = 'sc' + i; journal.scenes.push({ id, title: t, adv, date: Object.assign({}, journal.clock) });
        for (let k = 0; k < n; k++) journal.entries.push({ id: 'b' + i + k, sceneId: id, kind: 'prose', text: t + ' line ' + k + '.' });
      });
      journal.entries.splice(1, 0, { id: 'r1', sceneId: 'sc0', kind: 'auto', type: 'dice', text: 'Travel 14 vs 13 — success' });
      journal.activeSceneId = 'sc3'; saveJournal();
      openNavGroup('journal'); document.querySelector('.tab[data-tab="chronicle"]').click(); window._chEdit = false; renderChronicle();
      await new Promise(r => setTimeout(r, 120));
      const tl = document.getElementById('ch-timeline');
      const advs = [...tl.querySelectorAll('.st-adv')].map(h => h.textContent);
      const chap = [...tl.querySelectorAll('.st-chap-t')].map(h => h.textContent);
      const empty = /Empty line/.test(tl.textContent) || chap.includes('Empty');
      const pages = tl.querySelectorAll('.ch-page').length;
      const tools = tl.querySelectorAll('.blk-more, .ch-sc-acts').length;
      const note = tl.querySelector('.st-note'), noteFloat = note && getComputedStyle(note).float;
      // no blank: the story is as tall as its words — the last line ends near the story's bottom
      const st = tl.querySelector('.st-story'), last = [...st.querySelectorAll('.st-line')].pop();
      const gap = st.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom;
      const editBtn = [...tl.querySelectorAll('.st-bar button')].find(b => /^Edit$/.test(b.textContent.trim()));
      editBtn.click();
      const toolsEdit = tl.querySelectorAll('.blk-more').length, renameEdit = tl.querySelectorAll('.ch-sc-acts').length;
      [...tl.querySelectorAll('.st-bar button')].find(b => /Done editing/.test(b.textContent)).click();
      const toc = [...tl.querySelectorAll('.st-contents li button')].map(b => b.textContent);
      document.querySelector('#panel-chronicle .ch-quill-fab').click();
      const quill = document.activeElement && document.activeElement.id === 'ch-compose';
      Object.assign(journal, JSON.parse(save)); char.saga = JSON.parse(saga0); saveCharacter(); saveJournal(); renderChronicle();
      return { advs, chap, empty, pages, tools, noteFloat, gap: Math.round(gap), toolsEdit, renameEdit, toc, quill };`);
    checks.push({ ok: !bk.err && bk.advs.join('|') === 'Adventure I|Adventure II' && bk.chap.join('|') === 'A Ranger is missing|The ford|The traitor'
        && !bk.empty && bk.pages === 0 && bk.tools === 0 && bk.noteFloat === 'right' && bk.gap < 40
        && bk.toolsEdit >= 6 && bk.renameEdit === 4 && bk.toc.includes('Adventure II') && bk.toc.includes('The ford') && bk.quill,
      msg: `the Journal reads as one flowing story — a heading per adventure, no pages and no blank under the words, empty chapters left out, rolls as margin notes, no tools until Edit, a Contents list; the quill goes to the writing box (${JSON.stringify(bk)})` });

    // ---- Stage 5: first run is a row of heroes; one tap and the story starts ----
    const fr = await safe(`
      const was = JSON.stringify(char), wasId = activeCharId;
      char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER)); saveCharacter(); render();
      openNavGroup('play'); renderPlay();
      const cards = document.querySelectorAll('#play-body .fr-hero').length;
      const ps = window.promptStyled; window.promptStyled = async (m, v) => v || 'A summons';
      const sm = window.showModal; let asked = '';
      window.showModal = async (o) => { asked = o.title || ''; return 'solo'; };
      document.querySelector('#play-body .fr-hero').click(); await new Promise(r => setTimeout(r, 200));
      const solo = !!char.striderMode, soloTN = parseInt(char.strTN) === 18 - (parseInt(char.strRating) || 0) + ((char.tnAdjust || {}).str || 0);
      const started = !!(char.saga && char.saga.started), scene = !!document.querySelector('#play-body .story-scene .pscene');
      // …and a hero for a table keeps the core rules.
      char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER)); saveCharacter(); render(); renderPlay();
      window.showModal = async () => 'table';
      document.querySelector('#play-body .fr-hero').click(); await new Promise(r => setTimeout(r, 200));
      const tableCore = !char.striderMode;
      // …and a table player is taken to joining the table, not asked for a solo saga (playtest 5 M16).
      const joining = document.getElementById('campaign-overlay')?.classList.contains('show') && !(char.saga && char.saga.started);
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      window.showModal = sm; window.promptStyled = ps;
      return { cards, started, scene, name: char.name, asked, solo, soloTN, tableCore, joining };`);
    checks.push({ ok: !fr.err && fr.cards >= 5 && fr.started && fr.scene, msg: `first run is a row of ready-made heroes; one tap loads the hero and the story begins (${JSON.stringify(fr)})` });
    checks.push({ ok: !fr.err && /How will you play/.test(fr.asked) && fr.solo && fr.soloTN && fr.tableCore && fr.joining,
      msg: `first run asks how you play: alone turns on the solo rules (TN 18 − rating), a table keeps the core rules (${JSON.stringify(fr)})` });

    // ---- one-time teaching cards: shown once, at the moment they matter ----
    const tc = await safe(`
      // The last hero picked went to a table and has no saga: teaching cards belong to a story under way.
      char.saga = Object.assign(char.saga || {}, { started: true, premise: 'A summons', step: 'haven' }); saveCharacter();
      localStorage.removeItem('tor2e-explained'); playClearFeed(); renderPlay();
      const first = (document.querySelector('#play-body .teach-card') || {}).dataset;
      const k1 = first && first.teach;
      document.querySelector('#play-body .teach-card .tc-ok').click();
      const k2 = ((document.querySelector('#play-body .teach-card') || {}).dataset || {}).teach || null;
      char.wounded = true; saveCharacter(); renderPlay();
      const k3 = ((document.querySelector('#play-body .teach-card') || {}).dataset || {}).teach || null;
      teachDone('wounded'); char.wounded = false; saveCharacter(); renderPlay();
      const again = [...document.querySelectorAll('#play-body .teach-card')].map(c => c.dataset.teach);
      return { k1, k2, k3, again };`);
    checks.push({ ok: !tc.err && tc.k1 === 'start' && tc.k2 !== 'start' && tc.k3 === 'wounded' && !tc.again.includes('start') && !tc.again.includes('wounded'),
      msg: `teaching cards show once each, when their moment comes (${JSON.stringify(tc)})` });

    // ---- quiet help: no (?) on screen, tips only on request, long-press and ? explain ----
    const qh = await safe(`
      // a Fortune/Ill-Fortune offer from an earlier random roll can still be waiting to open: let it, then decline it
      for (let i = 0; i < 16; i++) { const ov = document.getElementById('styled-modal-overlay'); if (ov.classList.contains('show')) [...document.querySelectorAll('#styled-modal-buttons button')].pop().click(); await new Promise(r => setTimeout(r, 150)); }
      localStorage.removeItem('tor2e-tips'); localStorage.removeItem('tor2e-tipson'); sessionStorage.removeItem('tor2e-tip-session');
      openTool('combat'); initHintButtons(); await new Promise(r => setTimeout(r, 100));
      const q = document.querySelector('#panel-combat [data-hint="Protection"] .hint-q');
      initTips();
      const hidden = !!q && q.getBoundingClientRect().width <= 1;
      const intro = document.querySelector('#panel-combat .tab-intro');
      const introHidden = !intro || getComputedStyle(intro).display === 'none';
      const el = document.querySelector('#panel-combat [data-hint="Protection"]'); el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect(); return { hidden, introHidden, x: r.left + 4, y: r.top + r.height / 2 };`);
    await page.mouse.move(qh.x, qh.y); await page.mouse.down(); await page.waitForTimeout(750); await page.mouse.up();
    const lp = await safe(`const o = document.getElementById('styled-modal-overlay'); const shown = o.classList.contains('show') && /Protection/.test(o.textContent);
      const b = document.querySelector('#styled-modal-buttons button'); if (b) b.click(); await new Promise(r => setTimeout(r, 100));
      const el = document.querySelector('#panel-combat [data-hint="Protection"]'); el.setAttribute('tabindex', '0'); el.focus(); return { shown };`);
    await page.keyboard.press('?');
    const key = await safe(`const o = document.getElementById('styled-modal-overlay'); const shown = o.classList.contains('show') && /Protection/.test(o.textContent);
      const b = document.querySelector('#styled-modal-buttons button'); if (b) b.click();
      resetTips(); const intro = document.querySelector('#panel-combat .tab-intro'); const back = !!intro && getComputedStyle(intro).display !== 'none';
      localStorage.removeItem('tor2e-tipson'); applyTipsOn(); closeTool(); return { shown, back };`);
    checks.push({ ok: !qh.err && qh.hidden && qh.introHidden && lp.shown && key.shown && key.back,
      msg: `no (?) or tab tip on screen; a long press or the ? key explains a term; tips come back on request (${JSON.stringify({ qh, lp, key })})` });

    // ---- the Journal is woven into play: a quill on each beat writes straight after it ----
    const qu = await safe(`
      char.striderMode = false; char.saga.started = true; char.saga.ended = false; saveCharacter(); refreshStriderUI();
      openNavGroup('play'); _goTab('play'); playClearFeed(); window._beatSeen = 1e9;
      const before = journal.entries.length;
      playSay('The road climbs into the hills for two days.');
      const logged = journal.entries.length === before + 1;            // every hero, not only solo
      playSay('At dusk a wind rises from the north.');                 // a later line: the words must go between
      window._beatSeen = 0; renderPlay();
      const q = document.querySelector('#play-body .play-feed .beat-cur .beat-quill');
      if (!q) return { logged, noQuill: true };
      q.click();
      const ta = document.getElementById('play-quill-ta');
      const prompt = ta ? ta.placeholder : '';
      ta.value = 'Mist lay in every hollow.'; ta.dispatchEvent(new Event('input'));
      const save = [...document.querySelectorAll('#play-body .quill-box button')].find(b => /Save/.test(b.textContent)); save.click();
      const i = journal.entries.findIndex(e => e.text === 'Mist lay in every hollow.');
      const after = i > 0 && /road climbs/.test(journal.entries[i - 1].text) && journal.entries[i].kind === 'prose';
      const shown = [...document.querySelectorAll('#play-body .play-feed .beat-note')].some(n => /Mist lay/.test(n.textContent) && n.checkVisibility());
      return { logged, prompt, after, shown, boxGone: !document.getElementById('play-quill-ta') };`);
    checks.push({ ok: !qu.err && qu.logged && /road/.test(qu.prompt) && qu.after && qu.shown && qu.boxGone,
      msg: `a quill on the beat writes your line into the Journal right after it, and it shows in the story (${JSON.stringify(qu)})` });

    // ---- the Journal opens chapters by itself: a fight, and the story after it ----
    const ch = await safe(`
      const e = enc(); e.foes = []; e.active = false; char.saga.jKind = null; saveCharacter();
      _pushFoe(allBestiary().find(b => /Orc/.test(b.name))); renderPlay();
      const fightTitle = journalActiveScene() && journalActiveScene().title;
      enc().foes.forEach(f => { f.slain = true; f.endCur = 0; }); saveCharacter(); renderPlay();
      const afterTitle = journalActiveScene() && journalActiveScene().title;
      enc().foes = []; enc().active = false; saveCharacter(); renderPlay();
      return { fightTitle, afterTitle };`);
    checks.push({ ok: !ch.err && /^A fight with .*Orc/.test(ch.fightTitle || '') && /afterwards$/.test(ch.afterTitle || ''),
      msg: `a fight opens its own Journal chapter, and the story after it another (${JSON.stringify(ch)})` });

    // ---- the story so far, read without leaving Play ----
    const sf = await safe(`
      renderPlay();
      const btn = [...document.querySelectorAll('#play-body .play-sofar button')].find(b => /story so far/i.test(b.textContent));
      if (!btn) return { noBtn: true };
      btn.click();
      const ov = document.getElementById('story-sheet-overlay');
      const open = ov.classList.contains('show') && !!ov.querySelector('#ch-timeline .st-story');
      const playStill = document.getElementById('panel-play').classList.contains('active');
      ov.querySelector('button.close').click();
      const home = !!document.querySelector('#panel-chronicle #ch-timeline') && !ov.classList.contains('show');
      return { open, playStill, home };`);
    checks.push({ ok: !sf.err && sf.open && sf.playStill && sf.home,
      msg: `"The story so far" opens the Journal book over Play and puts it back on close (${JSON.stringify(sf)})` });

    // ---- ending a session asks for one closing line, read back as "Last time…" ----
    const cl = await safe(`
      const oc = window.confirmStyled, oa = window.alertStyled, op = window.promptStyled; let said = '';
      window.confirmStyled = async () => true; window.alertStyled = async (m) => { said += m; };
      window.promptStyled = async (m) => /closing|close the chapter/i.test(m) ? 'We wait at the ford for dawn.' : '';
      try { await sagaEndSession(); said = ''; await sagaStartSession(); } finally { window.confirmStyled = oc; window.alertStyled = oa; window.promptStyled = op; }
      return { kept: char.saga.lastLine, written: journal.entries.some(e => e.kind === 'prose' && e.text === 'We wait at the ford for dawn.'), recap: /Last time: <em>We wait at the ford/.test(said) };`);
    checks.push({ ok: !cl.err && cl.kept === 'We wait at the ford for dawn.' && cl.written && cl.recap,
      msg: `ending a session asks for one closing line; it is written down and read back next time (${JSON.stringify(cl)})` });

    // ---- a returning player goes straight back into the scene, with a recap ----
    await safe(`char.saga.started = true; char.saga.ended = false; saveCharacter(); openNavGroup('hero'); try { localStorage.setItem('tor2e-lasttab', 'character'); } catch (e) {} return 1;`);
    await page.reload(); await page.waitForTimeout(900);
    const wb = await safe(`return { group: document.body.dataset.group, said: [...document.querySelectorAll('#play-body .play-feed > *')].some(x => /Welcome back/.test(x.textContent)) };`);
    checks.push({ ok: !wb.err && wb.group === 'play' && wb.said, msg: `a returning player lands in the scene with a "Welcome back" recap (${JSON.stringify(wb)})` });

    checks.push({ ok: errors.length === 0, msg: `0 page errors (got ${errors.length}${errors.length ? ': ' + errors[0] : ''})` });
    await context.close();
    return { checks };
  }
};
