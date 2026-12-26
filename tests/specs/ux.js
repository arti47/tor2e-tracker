// ux — guards this session's UX features: themes (U10), text size (U9), Reference (U5/6/8),
// roll stats (U13), and remember-last-tab (U4).
module.exports = {
  name: 'ux',
  async run({ browser, baseUrl, newPage }) {
    const checks = [];
    const { context, page, errors } = await newPage(browser, baseUrl + '/character-tracker.html');

    // U10 — theme cycle visits all 5, each with the right body class.
    const themeRun = await page.evaluate(() => {
      localStorage.removeItem('tor2e-theme'); applyTheme();
      const seen = [];
      for (let i = 0; i < 3; i++) {
        const pref = currentThemePref();
        const cls = ['night', 'day', 'theme-hc'].filter(c => document.body.classList.contains(c)).join(',');
        seen.push(pref + ':' + cls);
        cycleTheme();
      }
      localStorage.setItem('tor2e-theme', 'sepia'); const legacy = currentThemePref();
      localStorage.removeItem('tor2e-theme'); applyTheme();
      return { seen, legacy };
    });
    checks.push({ ok: themeRun.seen.join('|') === 'night:night|day:day|hc:theme-hc' && themeRun.legacy === 'day', msg: `three looks: Night (default) → Day → High contrast; an old "Old map" choice opens as Day (${JSON.stringify(themeRun)})` });

    // U9 — text size classes.
    const sizeRun = await page.evaluate(() => {
      const out = {};
      localStorage.setItem('tor2e-textsize', 'small'); applyTextSize(); out.small = document.body.classList.contains('text-small');
      localStorage.setItem('tor2e-textsize', 'large'); applyTextSize(); out.large = document.body.classList.contains('text-large');
      localStorage.removeItem('tor2e-textsize'); applyTextSize(); out.normal = !document.body.classList.contains('text-small') && !document.body.classList.contains('text-large');
      return out;
    });
    checks.push({ ok: sizeRun.small && sizeRun.large && sizeRun.normal, msg: 'text-size applies text-small / text-large / clears' });

    // U5/6/8 — Reference tab renders groups + filter.
    const ref = await page.evaluate(() => {
      document.querySelector('.tab[data-tab="reference"]').click();
      const all = document.getElementById('reference-body').textContent;   // groups are collapsed; the content is all there
      const groups = (document.getElementById('reference-body').innerHTML.match(/<h3/g) || []).length;
      document.getElementById('ref-filter').value = 'stealth'; renderReference();
      const filtered = document.getElementById('reference-body').innerText;   // a search opens matching groups, so innerText sees them
      document.getElementById('ref-filter').value = ''; renderReference();
      return { groups, hasWeary: all.includes('Weary'), hasStealth: all.includes('Stealth'), filterShowsStealth: filtered.includes('Stealth'), filterHidesWeary: !filtered.includes('Weary'),
               hasSolo: all.includes('Playing Solo'), hasLoop: all.includes('How a solo session runs'), hasFavoured: all.includes('Ill-Favoured') };
    });
    checks.push({ ok: ref.groups === 7, msg: `Reference renders 7 groups (got ${ref.groups})` });
    // Onboarding C: the Reference tab must carry solo-play guidance, not just group-play terms.
    checks.push({ ok: ref.hasSolo && ref.hasLoop, msg: 'Reference has a Playing Solo group incl. the session walkthrough' });
    checks.push({ ok: ref.hasFavoured, msg: 'Reference defines Favoured/Ill-Favoured (Dice-tab jargon)' });
    checks.push({ ok: ref.hasWeary && ref.hasStealth, msg: 'Reference includes Conditions (Weary) + Skills (Stealth)' });
    checks.push({ ok: ref.filterShowsStealth && ref.filterHidesWeary, msg: 'Reference search filters (stealth shows, Weary hidden)' });

    // U13 — roll stats math.
    const stats = await page.evaluate(() => {
      const saved = history.slice(); history.length = 0;
      history.push({ label: 'A', total: 16, tn: 15, outcome: 'SUCCESS', icons: 2, time: 'now' });
      history.push({ label: 'B', total: 9, tn: 15, outcome: 'FAIL', icons: 0, time: 'now' });
      history.push({ label: 'C', total: 18, tn: 14, outcome: 'SUCCESS', icons: 1, time: 'now' });
      renderHistory();
      const txt = document.getElementById('roll-stats').innerText.replace(/\s+/g, ' ').trim();
      history.length = 0; saved.forEach(h => history.push(h)); renderHistory();
      return txt;
    });
    checks.push({ ok: /3 rolls/.test(stats) && /67%/.test(stats) && /🌟 1/.test(stats), msg: `roll stats math correct ("${stats}")` });

    // U4 — restoreLastTab respects hidden tabs.
    const tab = await page.evaluate(() => {
      const active = () => document.querySelector('.tab.active')?.dataset.tab;
      document.querySelector('.tab[data-tab="character"]').click();
      localStorage.setItem('tor2e-lasttab', 'dice'); restoreLastTab(); const restored = active();
      document.querySelector('.tab[data-tab="character"]').click();
      localStorage.setItem('tor2e-lasttab', 'oracle'); restoreLastTab(); const afterHidden = active();
      localStorage.removeItem('tor2e-lasttab'); document.querySelector('.tab[data-tab="character"]').click();
      return { restored, afterHidden };
    });
    checks.push({ ok: tab.restored === 'dice' && tab.afterHidden === 'character', msg: 'restoreLastTab reopens visible tab, skips hidden (oracle)' });

    // U12 — auto-backup ring buffer + restore-points UI.
    const backup = await page.evaluate(() => {
      localStorage.removeItem('tor2e-backups');
      const first = snapshotHero(activeCharId, 'test');           // creates a snapshot
      const dupe = snapshotHero(activeCharId, 'test');            // identical → skipped
      // mutate the slot, snapshot again → a 2nd entry
      const raw = JSON.parse(localStorage.getItem(CHAR_PREFIX + activeCharId) || '{}');
      raw.safeHaven = 'Backup Test ' + Date.now();
      localStorage.setItem(CHAR_PREFIX + activeCharId, JSON.stringify(raw));
      const second = snapshotHero(activeCharId, 'test');
      const count = (loadBackups()[activeCharId] || []).length;
      openRestorePoints();
      const overlayShown = document.getElementById('restore-points-overlay').classList.contains('show');
      const rows = document.querySelectorAll('#restore-points-body button[onclick^="restoreSnapshot"]').length;
      closeRestorePoints();
      localStorage.removeItem('tor2e-backups');
      return { first, dupe, second, count, overlayShown, rows };
    });
    checks.push({ ok: backup.first === true && backup.dupe === false && backup.second === true && backup.count === 2, msg: `auto-backup: snapshot + dedupe + 2nd entry (count ${backup.count})` });
    checks.push({ ok: backup.overlayShown && backup.rows === 2, msg: `restore-points UI lists snapshots (${backup.rows} rows)` });

    // U11 — big-screen Table Mode: full-screen dashboard of heroes + active encounter foes.
    const tm = await page.evaluate(() => {
      openTableMode();
      const shown = document.getElementById('table-mode-overlay').classList.contains('show');
      const heroCards = document.querySelectorAll('#table-mode-body .tv-hero:not(.foe)').length;
      ensureEncounterActive();
      enc().foes.push({ id: 'tmf', name: 'TM Foe', source: 'T', endMax: 10, endCur: 7, might: 1, hateMax: 2, hateCur: 2, parry: 1, armour: 0, atkTN: 14, attacks: [{ name: 'a', dice: 2, dmg: 3, inj: 0, special: '' }], engaged: true, wounded: false, slain: false });
      renderTableMode();
      const foeShown = document.getElementById('table-mode-body').innerText.includes('TM Foe');
      const timerOn = !!_tableModeTimer;
      closeTableMode();
      const hidden = !document.getElementById('table-mode-overlay').classList.contains('show');
      const timerOff = !_tableModeTimer;
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)); saveCharacter();
      return { shown, heroCards, foeShown, timerOn, hidden, timerOff };
    });
    checks.push({ ok: tm.shown && tm.heroCards >= 1 && tm.foeShown, msg: `Table Mode shows ${tm.heroCards} hero card(s) + encounter foe` });
    checks.push({ ok: tm.timerOn && tm.hidden && tm.timerOff, msg: 'Table Mode auto-refresh timer starts on open, clears on close' });

    // U15 — campaign timeline: funnel logging via adj (Shadow) + the viewer.
    const tl = await page.evaluate(() => {
      char.timeline = [];
      logTimeline('xp', 'Test session XP');           // direct
      const before = char.shadow;
      adj('shadow', 2);                               // funnel: should log a Shadow beat
      adj('shadow', -2);                              // recovery: should NOT log
      const len = (char.timeline || []).length;       // expect 2 (xp + shadow gain)
      const types = (char.timeline || []).map(e => e.type);
      openTimeline();
      const shown = document.getElementById('timeline-overlay').classList.contains('show');
      const rows = document.querySelectorAll('#timeline-body div').length;
      closeTimeline();
      char.timeline = []; char.shadow = before; saveCharacter();
      return { len, types, shown, rows };
    });
    checks.push({ ok: tl.len === 2 && tl.types.includes('shadow') && tl.types.includes('xp'), msg: `timeline logs xp + Shadow-gain via adj, skips recovery (len ${tl.len}, types ${tl.types.join('/')})` });
    checks.push({ ok: tl.shown && tl.rows === 2, msg: `timeline viewer lists entries (${tl.rows} rows)` });

    // U4-swipe — synthetic touch swipe left switches to the next visible tab.
    const swipe = await page.evaluate(() => {
      document.querySelector('.tab[data-tab="character"]').click();
      const panel = document.querySelector('.panel.active');
      const mk = (x, y) => new Touch({ identifier: 1, target: panel, clientX: x, clientY: y });
      panel.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(300, 300)], changedTouches: [mk(300, 300)], bubbles: true }));
      panel.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [mk(120, 310)], bubbles: true }));
      const after = document.querySelector('.tab.active')?.dataset.tab;
      document.querySelector('.tab[data-tab="character"]').click();
      return { after };
    });
    checks.push({ ok: swipe.after === 'gear', msg: `swipe left advances to next visible tab (got ${swipe.after})` });

    // U3-collapse — tap a card title toggles + persists; aria-expanded flips.
    const col = await page.evaluate(() => {
      localStorage.removeItem('tor2e-collapsed');
      const h = document.querySelector('#panel-character .card h3.card-title.collapsible, #panel-character .card h2.collapsible');
      if (!h) return { found: false };
      const card = h.closest('.card');
      h.click();
      const collapsed = card.classList.contains('collapsed');
      const savedAfter = Object.keys(JSON.parse(localStorage.getItem('tor2e-collapsed') || '{}')).length;
      // the state lives on the title's fold button (a heading may not be a button — play-bots 1.7.0 axe)
      const fb = h.querySelector('.card-fold'); const ariaCollapsed = fb && h.getAttribute('role') !== 'button' ? fb.getAttribute('aria-expanded') : 'wrong';
      h.click();
      const expanded = !card.classList.contains('collapsed');
      const savedCleared = Object.keys(JSON.parse(localStorage.getItem('tor2e-collapsed') || '{}')).length;
      return { found: true, collapsed, savedAfter, ariaCollapsed, expanded, savedCleared };
    });
    checks.push({ ok: col.found && col.collapsed && col.savedAfter === 1 && col.ariaCollapsed === 'false' && col.expanded && col.savedCleared === 0, msg: 'collapsible card toggles, persists, aria-expanded flips' });

    // U7-hints — (?) buttons injected; tapping one opens the styled modal with the term.
    const hint = await page.evaluate(async () => {
      const btns = document.querySelectorAll('#panel-character .hint-q');
      if (!btns.length) return { count: 0 };
      btns[0].click();
      await new Promise(r => setTimeout(r, 80));
      const ov = document.getElementById('styled-modal-overlay');
      const shown = ov.classList.contains('show');
      const body = document.getElementById('styled-modal-body').textContent;
      const ok = document.querySelector('#styled-modal-buttons button'); if (ok) ok.click();
      await new Promise(r => setTimeout(r, 50));
      return { count: btns.length, shown, hasText: body.length > 20 };
    });
    checks.push({ ok: hint.count >= 5 && hint.shown && hint.hasText, msg: `hint (?) buttons injected (${hint.count}) and open a styled explanation` });

    // U14-nudge — 14-day threshold fires once, then throttles; fresh install just stamps a baseline.
    const nudge = await page.evaluate(() => {
      localStorage.removeItem('tor2e-lastexport'); localStorage.removeItem('tor2e-lastnudge');
      const fresh = maybeBackupNudge();                                   // stamps baseline, no toast
      const stamped = !!localStorage.getItem('tor2e-lastexport');
      localStorage.setItem('tor2e-lastexport', String(Date.now() - 20 * 86400000));
      const fires = maybeBackupNudge();
      const throttled = maybeBackupNudge();
      const toast = !!document.querySelector('#toast-wrap div');
      localStorage.removeItem('tor2e-lastexport'); localStorage.removeItem('tor2e-lastnudge');
      return { fresh, stamped, fires, throttled, toast };
    });
    checks.push({ ok: nudge.fresh === false && nudge.stamped && nudge.fires === true && nudge.throttled === false && nudge.toast, msg: 'backup nudge: baseline on fresh, fires at 14d, throttles, toasts' });

    // P8-minor — generated weapon reorder/remove buttons carry aria-labels.
    const wAria = await page.evaluate(() => {
      // round 4: weapons are item cards; reorder shows once there are two to order
      char.weapons = [{ name: 'Spear', dmg: '4', inj: '14', picked: true }, { name: 'Spear', dmg: '4', inj: '14', picked: true }];
      renderWeapons();
      const btns = Array.from(document.querySelectorAll('#weapon-tbody button'));
      const ok = btns.length >= 6 && btns.every(b => (b.getAttribute('aria-label') || '').includes('Spear'));
      char.weapons = []; saveCharacter(); renderWeapons();
      return ok;
    });
    checks.push({ ok: wAria, msg: 'weapon ▲▼× buttons carry aria-labels' });

    // Dice-tab QoL (2026-07-02): quick-roll grid sits right above the Roll button (result is
    // right below it), and roll history is deletable (per-row × + clear-all).
    const diceQol = await page.evaluate(async () => {
      const out = {};
      const qs = document.getElementById('quick-skills');
      const rollBtn = document.querySelector('#panel-dice .roll-btn');
      const result = document.getElementById('roll-result');
      // DOM order: quick-skills → roll button → result
      out.gridAboveBtn = !!(qs.compareDocumentPosition(rollBtn) & Node.DOCUMENT_POSITION_FOLLOWING);
      out.btnAboveResult = !!(rollBtn.compareDocumentPosition(result) & Node.DOCUMENT_POSITION_FOLLOWING);
      // History delete: seed 3 fake rolls, delete one by index, then clear all (confirm stubbed).
      history.length = 0;
      history.push({ label: 'A', total: 10, tn: 14, outcome: 'FAIL', icons: 0, time: '1:00' },
                   { label: 'B', total: 18, tn: 14, outcome: 'SUCCESS', icons: 1, time: '1:01' },
                   { label: 'C', total: 12, tn: 14, outcome: 'FAIL', icons: 0, time: '1:02' });
      saveHistory(); renderHistory();
      out.rowDeleteBtns = document.querySelectorAll('#roll-history .history-item button').length === 3;
      deleteRollAt(1);
      out.afterRowDelete = history.length === 2 && history.every(h => h.label !== 'B');
      const origConfirm = window.confirmStyled; window.confirmStyled = async () => true;
      await clearRollHistory();
      window.confirmStyled = origConfirm;
      out.afterClear = history.length === 0 && /No rolls yet/.test(document.getElementById('roll-history').innerHTML);
      return out;
    });
    checks.push({ ok: diceQol.gridAboveBtn && diceQol.btnAboveResult, msg: 'dice tab order: quick-roll grid → Roll button → result' });
    checks.push({ ok: diceQol.rowDeleteBtns && diceQol.afterRowDelete && diceQol.afterClear, msg: 'roll history: per-row × deletes, 🗑 clear-all empties' });

    // 2026-07-02: skill name leads the visible result summary; oracle history is deletable.
    const oracleDice = await page.evaluate(async () => {
      const out = {};
      // Quick-roll Valour (meta — always in the grid) and check the summary names it.
      renderQuickSkills();
      document.querySelector('#quick-skills .quick-skill').click();
      out.nameInSummary = /Valour/.test(document.getElementById('result-summary').innerHTML);
      history.length = 0; saveHistory(); renderHistory();   // leave dice history clean
      // Oracle history: seed two rolls, per-row × the newest, then clear-all (confirm stubbed).
      oracleHistory.length = 0;
      logOracleRoll('T1', 'YES'); logOracleRoll('T2', 'NO');
      out.rowBtns = document.querySelectorAll('#oracle-history button[aria-label="Delete this oracle roll"]').length === 2;
      deleteOracleRollAt(0);   // newest first (unshift) → removes T2
      out.afterDelete = oracleHistory.length === 1 && oracleHistory[0].label === 'T1';
      const orig = window.confirmStyled; window.confirmStyled = async () => true;
      await clearOracleHistory();
      window.confirmStyled = orig;
      out.afterClear = oracleHistory.length === 0 && /No rolls yet/.test(document.getElementById('oracle-history').innerHTML);
      return out;
    });
    checks.push({ ok: oracleDice.nameInSummary, msg: 'roll result summary leads with the skill name (quick roll)' });
    checks.push({ ok: oracleDice.rowBtns && oracleDice.afterDelete && oracleDice.afterClear, msg: 'oracle history: per-row × deletes, 🗑 clear-all empties' });

    // ---- Onboarding pass (A/B/D/E/F): a newcomer must never hit a blank wall ----
    const onboard = await page.evaluate(async () => {
      const out = {};
      // A: the 'start here' banner shows while the hero has no culture, and hides once built.
      window._newcomerDismissed = false;
      char.culture = ''; renderNewcomerBanner();
      const host = document.getElementById('newcomer-banner');
      out.bannerWhenBlank = host.style.display !== 'none' && /Start here/i.test(host.innerText);
      out.bannerLinksBuild = /Build my hero/.test(host.innerText);
      char.culture = 'Bardings'; renderNewcomerBanner();
      out.bannerHiddenWhenBuilt = host.style.display === 'none';
      char.culture = '';                                   // restore blank for the E check below

      // B: data-hint elements get a (?) that resolves to real Reference text.
      initHintButtons();
      out.hintBtns = document.querySelectorAll('[data-hint] .hint-q').length;
      out.hintResolves = !!hintRow('Ill-Favoured') && !!hintRow('The Oracle') && !!hintRow('Resistance');
      out.hintIdempotent = (initHintButtons(), document.querySelectorAll('[data-hint] .hint-q').length) === out.hintBtns;

      // D: every tab opens with an explanation — all 14, not just the 5 that were bare.
      // Round 3 folded Skills into the hero sheet; ▶ Play is the 14th tab.
      const ALL_TABS = ['play','character','combat','journey','council','gear','dice','reference','oracle','band','battle','chronicle','build','gm'];
      out.intros = ['character','combat','journey','dice','chronicle']
        .filter(t => document.querySelector('#panel-' + t + ' .tab-intro')).length;
      out.introsAll = ALL_TABS.filter(t => {
        const p = document.querySelector('#panel-' + t);
        // reference/skills/etc. explain themselves via their own leading .hint; accept either.
        return p && (p.querySelector('.tab-intro') || (p.querySelector('.card .hint') && p.querySelector('.card .hint').innerText.trim().length > 80));
      }).length;
      // B (deep pass): the jargon-dense solo tabs must carry hints, not just the Character tab.
      out.hintsByTab = {};
      ALL_TABS.forEach(t => {
        const p = document.querySelector('#panel-' + t);
        out.hintsByTab[t] = p ? p.querySelectorAll('[data-hint]').length : 0;
      });
      out.tabsWithHints = Object.values(out.hintsByTab).filter(n => n > 0).length;
      // every data-hint in the document must resolve to real text (no dead (?) buttons)
      out.deadHints = [...document.querySelectorAll('[data-hint]')].map(e => e.dataset.hint).filter(t => !hintRow(t));

      // E: rolling with no hero warns once, then never again.
      let seen = 0; const origAlert = window.alertStyled;
      window.alertStyled = async () => { seen++; };
      window._blankRollWarned = false;
      rollDice(); rollDice();
      window.alertStyled = origAlert;
      out.blankWarnOnce = seen === 1;

      // F: the menu is grouped and the solo entry says what it means.
      out.menuGroups = document.querySelectorAll('#menu-overlay .menu-group').length;
      out.soloLabel = /Solo Play/.test(document.getElementById('strider-mode-btn').textContent);
      return out;
    });
    checks.push({ ok: onboard.bannerWhenBlank && onboard.bannerLinksBuild, msg: 'newcomer banner shows on a blank hero and points at Build' });
    checks.push({ ok: onboard.bannerHiddenWhenBuilt, msg: 'newcomer banner hides once a culture is applied' });
    checks.push({ ok: onboard.hintBtns >= 8, msg: `data-hint (?) buttons attach app-wide (got ${onboard.hintBtns})` });
    checks.push({ ok: onboard.hintResolves, msg: 'hint lookup resolves terms/solo/council vocabulary' });
    checks.push({ ok: onboard.hintIdempotent, msg: 'initHintButtons is idempotent (no duplicate ? buttons)' });
    checks.push({ ok: onboard.intros === 5, msg: `the 5 bare tabs gained an intro card (got ${onboard.intros})` });
    checks.push({ ok: onboard.introsAll === 14, msg: `all 14 tabs open with an explanation (got ${onboard.introsAll})` });
    checks.push({ ok: onboard.tabsWithHints >= 13, msg: `(?) hints reach 13+ of 14 tabs (got ${onboard.tabsWithHints})` });
    checks.push({ ok: onboard.hintsByTab.band >= 10 && onboard.hintsByTab.battle >= 8, msg: `Moria Band/Battle jargon is hinted (band ${onboard.hintsByTab.band}, battle ${onboard.hintsByTab.battle})` });
    checks.push({ ok: onboard.deadHints.length === 0, msg: `no data-hint points at missing text (dead: ${onboard.deadHints.join(', ') || 'none'})` });
    checks.push({ ok: onboard.blankWarnOnce, msg: 'rolling with no hero built warns exactly once' });
    checks.push({ ok: onboard.menuGroups >= 6, msg: `menu is grouped into sections (got ${onboard.menuGroups})` });
    checks.push({ ok: onboard.soloLabel, msg: 'solo toggle is labelled in plain language (Solo Play)' });

    // ---- Sequence-of-play ordering (2026-08-20) ----
    const seq = await page.evaluate(async () => {
      const out = {};
      char.striderMode = true; char.moriaMode = true; saveCharacter(); refreshStriderUI(); render();
      const titles = t => [...document.querySelectorAll('#panel-' + t + ' .card .card-title')].map(e => e.innerText.trim());

      // Band reads in play order: recruit -> plan -> state -> act, numbered on screen.
      const band = titles('band');
      out.bandOrder = /^1 · Allies/.test(band[0]) && /^2 ·/.test(band[1]) && /^3 ·/.test(band[2]) && /^4 · Dispositions/.test(band[3]);

      // Oracle: the two you reach for lead; reactive tables sit below the generators.
      const orc = titles('oracle').join('|');
      out.oracleOrder = orc.indexOf('Telling') < orc.indexOf('Chamber') && orc.indexOf('Chamber') < orc.indexOf('Fortune Table');

      // Chronicle: write first, clock demoted, date still visible up top.
      const chr = titles('chronicle');
      out.clockLast = /Tale of Years/.test(chr[chr.length - 1]);
      out.dateTop = /\d/.test(document.getElementById('ch-date-top').textContent || '');

      // Character: the Eye sits beside Hope, not under Advancement; header pill live in solo.
      const ch = titles('character');
      // card titles are CSS-uppercased, so match case-insensitively
      out.eyeAfterHope = ch.findIndex(t => /eye of mordor/i.test(t)) === ch.findIndex(t => /^hope/i.test(t)) + 1;
      out.eyePill = document.getElementById('eye-pill').style.display !== 'none'
                    && /^(👁|Eye) \d+\/\d+/.test(document.getElementById('eye-pill').textContent);

      // One XP scheme live at a time; one Fellowship Phase route at a time.
      char.experienceMode = 'session'; refreshXpMode();
      const sOn = document.getElementById('xp-session-btn').style.display !== 'none'
               && document.getElementById('xp-milestone-btn').style.display === 'none';
      char.experienceMode = 'milestone'; refreshXpMode();
      const mOn = document.getElementById('xp-milestone-btn').style.display !== 'none'
               && document.getElementById('xp-session-btn').style.display === 'none';
      out.xpExclusive = sOn && mOn;
      refreshFpEntry();
      out.fpMoria = document.getElementById('fp-wizard-btn').style.display === 'none'
                 && document.getElementById('fp-moria-note').style.display !== 'none';
      char.moriaMode = false; refreshFpEntry();
      out.fpCore = document.getElementById('fp-wizard-btn').style.display !== 'none';

      // Guards offer the trip rather than dead-ending.
      char.moriaMode = true; char.band.allies = [];
      let modalText = '';
      const orig = window.showModal;
      window.showModal = async (o) => { modalText = o.message; return null; };
      await enduranceTest();
      window.showModal = orig;
      out.guardOffersJump = /Band/.test(modalText) && /1 · Allies/.test(modalText);
      // eye pill hides outside solo
      char.striderMode = false; char.moriaMode = false; refreshEyeOfMordor();
      out.eyePillHidden = document.getElementById('eye-pill').style.display === 'none';
      return out;
    });
    checks.push({ ok: seq.bandOrder, msg: 'Band tab reads in play order, numbered 1-4' });
    checks.push({ ok: seq.oracleOrder, msg: 'Oracle: active tables lead, reactive tables demoted below generators' });
    checks.push({ ok: seq.clockLast && seq.dateTop, msg: 'Chronicle: write first, clock last, date stamped at top' });
    checks.push({ ok: seq.eyeAfterHope, msg: 'Eye of Mordor card sits directly after Hope' });
    checks.push({ ok: seq.eyePill, msg: 'Eye header pill shows EA/threshold in solo' });
    checks.push({ ok: seq.eyePillHidden, msg: 'Eye header pill hides outside solo modes' });
    checks.push({ ok: seq.xpExclusive, msg: 'only one XP scheme is live at a time' });
    checks.push({ ok: seq.fpMoria && seq.fpCore, msg: 'Fellowship Phase: Moria hides the core wizard, non-Moria restores it' });
    checks.push({ ok: seq.guardOffersJump, msg: 'sequence guard names the step and offers to go there' });

    // ---- Sequence pass 2: the non-solo tabs (2026-08-20) ----
    const seq2 = await page.evaluate(() => {
      const out = {};
      const titles = t => [...document.querySelectorAll('#panel-' + t + ' .card .card-title')].map(e => e.innerText.trim());

      // Build is the creation sequence: checklist leads, then numbered steps 1..9.
      const b = titles('build');
      out.buildChecklistFirst = /progress/i.test(b[0]);
      out.buildNumbered = /^1 ·/.test(b[1]) && b.filter(t => /^\d+ ·/.test(t)).length === 10;   // 10 · Name and home (panel 2026-12-26)
      // must read as optional AND name its relationship to step 1 (it overwrites steps 4-5 if run later)
      out.lifepathOptional = b.some(t => /^optional/i.test(t) && /step 1/i.test(t));
      // the in-play Patron Quest roller moved off Build onto the Oracle tab
      out.pqMoved = !document.querySelector('#panel-build [onclick="rollPatronQuest()"]')
                 && !!document.querySelector('#panel-oracle [onclick="rollPatronQuest()"]');

      // Advancement reads earn -> pools -> spend -> end of phase.
      const card = [...document.querySelectorAll('#panel-character .card')]
        .find(c => /Advancement/i.test((c.querySelector('.card-title') || {}).innerText || ''));
      const steps = [...card.querySelectorAll('.adv-step')].map(e => e.innerText);
      out.advSteps = steps.length === 4 && /earn/i.test(steps[0]) && /pools/i.test(steps[1])
                  && /ranks/i.test(steps[2]) && /adventuring phase/i.test(steps[3]);   // round 4: spending is on the sheet
      const html = card.innerHTML;
      out.earnBeforeSpend = html.indexOf('xp-session-btn') < html.indexOf("openSpendXP('skill')");

      // Dice: quick-roll grid leads, manual controls fold behind a <details>.
      const dice = document.getElementById('panel-dice').innerHTML;
      out.quickBeforeManual = dice.indexOf('quick-skills') < dice.indexOf('dice-manual');
      const dm = document.getElementById('dice-manual');
      out.manualFolds = dm && dm.tagName === 'DETAILS' && !!dm.querySelector('.dice-controls');
      // the manual controls must still be reachable + wired
      out.manualIntact = !!dm.querySelector('#success-count') && !!dm.querySelector('#fav-pick') && !!dm.querySelector('#tn-pick');

      // GM: party dashboard above the occasional group test.
      const gm = document.getElementById('panel-gm').innerHTML;
      out.gmPartyFirst = gm.indexOf('gm-party-body') < gm.indexOf('Group Shadow Test');
      return out;
    });
    checks.push({ ok: seq2.buildChecklistFirst, msg: 'Build leads with the progress checklist' });
    checks.push({ ok: seq2.buildNumbered, msg: 'Build creation steps are numbered 1-10 in order' });
    checks.push({ ok: seq2.lifepathOptional, msg: 'Lifepath reads as optional and names itself an alternative to step 1' });
    checks.push({ ok: seq2.pqMoved, msg: 'Patron Quest moved off Build to the Oracle tab' });
    checks.push({ ok: seq2.advSteps, msg: 'Advancement is split earn → pools → ranks → end phase' });
    checks.push({ ok: seq2.earnBeforeSpend, msg: 'Award XP sits above the Spend buttons' });
    checks.push({ ok: seq2.quickBeforeManual, msg: 'Dice tab leads with quick-rolls, manual controls below' });
    checks.push({ ok: seq2.manualFolds && seq2.manualIntact, msg: 'manual dice controls fold away but stay intact' });
    checks.push({ ok: seq2.gmPartyFirst, msg: 'GM tab leads with the party dashboard' });

    // ---- Idiot-proofing sweep 2: no dead-end guards, no unexplained modal notation ----
    const sweep = await page.evaluate(async () => {
      const out = {};
      char.culture = 'Bardings'; char.calling = 'Warden'; char.weapons = []; char.wounded = false;
      char.journey = { active: true, totalHexes: 6, currentHex: 0, nextEventHex: null, events: [], roles: {} };
      saveCharacter();

      // Every one of these guards must go through requireStep (a modal that offers the trip),
      // never a bare alert that names a place and abandons you there.
      const seen = [];
      const origModal = window.showModal, origAlert = window.alert;
      window.showModal = async (o) => { seen.push({ via: 'modal', msg: o.message, btns: (o.buttons || []).map(b => b.label) }); return null; };
      window.alert = (m) => seen.push({ via: 'alert', msg: String(m) });

      addFoeFromBestiary(0);
      await heroAttackFoe(enc().foes[0].id);   // no weapon equipped
      resolveJourneyEvent();                   // no event scheduled
      rollFirstAid();                          // not Wounded

      window.showModal = origModal; window.alert = origAlert;
      out.guardCount = seen.length;
      out.allViaModal = seen.length > 0 && seen.every(x => x.via === 'modal');
      out.allOfferJump = seen.every(x => (x.btns || []).some(b => /take me there/i.test(b)) || /tap|scroll|card/i.test(x.msg));
      out.noBareAlert = !seen.some(x => x.via === 'alert');

      // Picker modals must define their own notation.
      openWeaponPicker();
      out.weaponLegend = /Dmg/.test(document.getElementById('weapon-list').innerText)
                      && /Endurance taken off/.test(document.getElementById('weapon-list').innerText);
      openArmourPicker();
      out.armourLegend = /Protection dice/.test(document.getElementById('armour-list').innerText);
      openBestiary();
      out.bestiaryLegend = /how monstrous|Might/.test(document.getElementById('bestiary-list').innerText)
                        && /Damage 5, Injury 16/.test(document.getElementById('bestiary-list').innerText);
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));

      // Every overlay must have a visible way out (not just Escape).
      out.noTrap = [...document.querySelectorAll('.menu-overlay')].filter(o => o.id !== 'styled-modal-overlay')
        .every(o => [...o.querySelectorAll('button')].some(b => /close|cancel|skip|done|back|×/i.test(b.textContent || '')));

      out.setupDefaults = ['c-resistance-pick', 'c-attitude-pick', 'se-resistance-pick', 'se-time-pick', 'se-risk-pick']
        .map(id => document.getElementById(id))
        .filter(Boolean)
        .every(row => !!row.querySelector('.seg-btn.active'));

      // The notation terms must resolve for the (?) system too.
      out.termsResolve = ['Damage', 'Injury', 'Protection', 'Might', 'Hate', 'Adversary stat line']
        .every(t => !!hintRow(t));
      return out;
    });
    checks.push({ ok: sweep.guardCount === 3, msg: `sequence guards fire on wrong-order actions (got ${sweep.guardCount})` });
    // Council/Endeavour can't be started unconfigured at all — their setup rows ship with a
    // selected default, so the guard is unreachable. That is the stronger property; pin it.
    checks.push({ ok: sweep.setupDefaults, msg: 'Council + Endeavour setup rows have safe defaults (cannot start unconfigured)' });
    checks.push({ ok: sweep.allViaModal && sweep.noBareAlert, msg: 'no guard falls back to a bare alert()' });
    checks.push({ ok: sweep.allOfferJump, msg: 'every guard names the next step or offers the trip' });
    checks.push({ ok: sweep.weaponLegend, msg: 'weapon picker explains Dmg / Inj / Load' });
    checks.push({ ok: sweep.armourLegend, msg: 'armour picker explains Protection dice' });
    checks.push({ ok: sweep.bestiaryLegend, msg: 'bestiary explains the adversary stat line' });
    checks.push({ ok: sweep.noTrap, msg: 'no overlay traps the user without a visible exit' });
    checks.push({ ok: sweep.termsResolve, msg: 'combat notation terms resolve in the (?) vocabulary' });

    // ---- Dead-hint guard + Combat/GM hint parity ----
    // _attachHint renders NOTHING for a term hintRow() can't resolve, so a typo (or a lookup that
    // is case-sensitive when the markup isn't) silently removes the (?) with no error anywhere.
    // This caught data-hint="Stance" resolving to nothing because STANCE_INFO is keyed lowercase.
    const hints = await page.evaluate(() => {
      char.striderMode = true; char.moriaMode = true;
      localStorage.setItem('tor2e-gm', '1');
      saveCharacter(); refreshStriderUI();
      if (window.refreshGmUI) refreshGmUI();
      render(); initHintButtons();
      const all = [...document.querySelectorAll('[data-hint]')];
      const dead = all.map(e => e.dataset.hint).filter(t => !hintRow(t));
      const rendered = t => document.querySelectorAll('#panel-' + t + ' .hint-q').length;
      return {
        total: all.length,
        dead,
        // every data-hint element must actually carry a rendered (?) button
        allRendered: all.every(e => !!e.querySelector('.hint-q') || !!(e.parentElement && e.parentElement.classList.contains('hint-wrap') && e.parentElement.querySelector(':scope > .hint-q'))),
        combat: rendered('combat'), gear: rendered('gear'), gm: rendered('gm'),
        thinTabs: ['character','gear','combat','journey','council','dice','oracle','band','battle','chronicle','build','gm']
          .filter(t => rendered(t) === 0),
        stanceResolves: !!hintRow('Stance') && !!hintRow('Forward') && !!hintRow('forward')
      };
    });
    checks.push({ ok: hints.dead.length === 0, msg: `every data-hint resolves to real text (dead: ${hints.dead.join(', ') || 'none'})` });
    checks.push({ ok: hints.allRendered, msg: 'every data-hint element renders a (?) button' });
    checks.push({ ok: hints.stanceResolves, msg: 'stance lookup works for Stance/Forward/forward (case-insensitive)' });
    // Round 3 moved War Gear / Armour / Shield (and their hints) from Combat to Hero → Gear.
    checks.push({ ok: hints.combat >= 5 && hints.gear >= 3, msg: `Combat + Gear keep their point-of-use hints (combat ${hints.combat}, gear ${hints.gear})` });
    checks.push({ ok: hints.gm >= 4, msg: `GM tab has point-of-use hints (got ${hints.gm})` });
    // Every jargon-carrying tab must have at least one (?); Reference IS the glossary, Gear is
    // free text, so those two are exempt by design.
    checks.push({ ok: hints.thinTabs.length === 0, msg: `no jargon tab left without a (?) (thin: ${hints.thinTabs.join(', ') || 'none'})` });
    checks.push({ ok: hints.total >= 24, msg: `data-hint coverage held (got ${hints.total})` });

    // ---- Tutorial integrity + sandbox recovery ----
    const tut = await page.evaluate(() => {
      const out = {};
      // Every lesson step must point at a real tab and a resolvable selector, and carry copy.
      out.lessons = TUTORIAL_LESSONS.length;
      out.steps = TUTORIAL_LESSONS.reduce((n, L) => n + L.steps.length, 0);
      const bad = [];
      TUTORIAL_LESSONS.forEach(L => L.steps.forEach((st, i) => {
        if (st.tab && !document.getElementById('panel-' + st.tab)) bad.push(L.id + '#' + i + ' tab');
        if (st.sel) { try { if (!document.querySelector(st.sel)) bad.push(L.id + '#' + i + ' sel'); } catch (e) { bad.push(L.id + '#' + i + ' badsel'); } }
        if (!st.body || st.body.length < 20) bad.push(L.id + '#' + i + ' body');
      }));
      out.bad = bad;
      // The sandbox must be persisted, so closing the app mid-lesson can be unwound.
      char.name = 'RealHero'; saveCharacter();
      const realId = activeCharId;
      openTutorial();
      // round 4: browsing the lesson list must not swap your hero out — only picking a lesson does
      out.menuOnly = !localStorage.getItem('tor2e-tut-sandbox') && activeCharId === realId;
      tutStartLesson(TUTORIAL_LESSONS[0].id);
      _tutClearPoll(); _tutHideSpotlight(); _tutState = null;
      out.persisted = !!localStorage.getItem('tor2e-tut-sandbox');
      out.swapped = activeCharId !== realId;
      const sb = JSON.parse(localStorage.getItem('tor2e-tut-sandbox') || '{}');
      out.remembersReal = sb.prevActiveId === realId;
      // …and cleared once the tutorial is properly exited.
      // Answer the Keep/Discard dialog the way a player does: by pressing the button that says
      // Discard. Stubbing it blind would pass even if the dialog offered no such choice.
      window._tutDialogLabels = [];
      window.showModal = async (opts) => {
        const btns = (opts && opts.buttons) || [];
        window._tutDialogLabels = btns.map(b => b.label);
        const discard = btns.find(b => /discard/i.test(b.label || ''));
        return discard ? discard.value : null;
      };
      return { out, cleanup: true, origSet: true };
    });
    // finish the exit outside the first evaluate so the async dialog can resolve
    const tut2 = await page.evaluate(async () => {
      await _tutExitSandbox();
      return { cleared: !localStorage.getItem('tor2e-tut-sandbox'), back: char.name,
               labels: window._tutDialogLabels || [] };
    });
    checks.push({ ok: tut.out.lessons === 10 && tut.out.steps === 57, msg: `tutorial has 10 lessons / 57 steps (got ${tut.out.lessons}/${tut.out.steps})` });
    checks.push({ ok: tut.out.bad.length === 0, msg: `every tutorial step resolves its tab+selector and has copy (bad: ${tut.out.bad.slice(0, 4).join(', ') || 'none'})` });
    checks.push({ ok: tut.out.menuOnly && tut.out.persisted && tut.out.swapped && tut.out.remembersReal, msg: 'tutorial sandbox starts with a lesson (not the menu), is persisted and remembers the real hero' });
    checks.push({ ok: tut2.cleared, msg: 'exiting the tutorial clears the persisted sandbox' });
    checks.push({ ok: tut2.back === 'RealHero', msg: 'discarding the practice hero restores the real one' });
    checks.push({
      ok: tut2.labels.length === 2 && tut2.labels.some(l => /keep/i.test(l)) && tut2.labels.some(l => /discard/i.test(l)),
      msg: `the practice-hero choice names both outcomes rather than OK/Cancel (got: ${tut2.labels.join(' | ') || 'none'})`
    });

    // ---- Build progress is real, and dice say what they are ----
    const build = await page.evaluate(() => {
      const out = {};
      const txt = () => document.getElementById('build-checklist').innerText;
      // blank hero: nothing ticked (DEFAULT_CHARACTER carries placeholder ratings, which must NOT count)
      char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER)); saveCharacter(); render();
      out.blankTicks = (txt().match(/✓/g) || []).length;
      out.blankShowsTotal = /0 of \d+ done/.test(txt());
      out.hasJumpLinks = /Gear tab/.test(txt()) && /go to step 10/.test(txt());   // name and home are wizard step 10 now (panel 2026-12-26)
      // fully built hero: everything ticked + the done message
      Object.assign(char, { culture: 'Bardings', calling: 'Warden', strRating: 5, hrtRating: 4, witRating: 3,
        name: 'Beran', age: 32, safeHaven: 'Lake-town', features: 'Bold, Fair', featuresPicked: ['Bold', 'Fair'], cultureFavoured: 'Awe', callingFavoured: ['Healing', 'Hunting'], favSeen: true, standard: 'Common',
        weapons: [{ name: 'Sword', dmg: 4 }], armourProt: 2, usefulItems: ['Rope'], skills: { Athletics: 2 } });
      saveCharacter(); render();
      const t = txt();
      out.allTicked = /(\d+) of \1 done/.test(t.replace(/(\d+) of (\d+) done/, (m,a,bb) => a===bb ? '9 of 9 done' : m)) || /11 of 11 done/.test(t);
      out.readyMsg = /hero is ready/i.test(t);
      // dice must name themselves (a newcomer sees three coloured boxes otherwise)
      diceState.success = 2; rollDice('Athletics');
      const dice = [...document.querySelectorAll('#result-dice > div')];
      out.diceCount = dice.length;
      out.allLabelled = dice.every(d => /^(Feat|Success) die/.test(d.getAttribute('aria-label') || ''));
      out.featCarriesValue = /Feat die.*\d|Eye of Sauron|Gandalf rune/.test(dice[0].getAttribute('aria-label') || '');
      out.titlesToo = dice.every(d => !!d.getAttribute('title'));
      return out;
    });
    checks.push({ ok: build.blankTicks === 0 && build.blankShowsTotal, msg: 'build checklist ticks nothing on a blank hero' });
    checks.push({ ok: build.hasJumpLinks, msg: 'build checklist links to the tabs that satisfy each item' });
    checks.push({ ok: build.allTicked && build.readyMsg, msg: 'build checklist completes and says the hero is ready' });
    checks.push({ ok: build.diceCount === 3 && build.allLabelled, msg: 'every rendered die is labelled Feat/Success' });
    checks.push({ ok: build.featCarriesValue && build.titlesToo, msg: 'die labels carry the rolled value (title + aria-label)' });

    // ---- No silent refusals: a tapped button must never do nothing without saying why ----
    const silent = await page.evaluate(async () => {
      const out = {};
      let said = '';
      const oal = window.alertStyled;
      window.alertStyled = async (m, t) => { said = String(t || m); };

      // Previous Experience picker (Build step 3) — the creation step everyone touches.
      Object.assign(char, { culture: 'Bardings', skills: { Athletics: { rating: 4, favoured: false } },
        skillsBaseline: { Athletics: 1 }, peSpent: 0 });
      saveCharacter();
      said = ''; adjPE('skill', 'Athletics', 1);  out.peCap = said;
      char.skills.Athletics.rating = 1;
      said = ''; adjPE('skill', 'Athletics', -1); out.peFloor = said;

      // Favoured pickers (Build step 4) refuse a third pick — they used to do it silently.
      char.callingFavoured = ['Awe', 'Athletics'];
      said = ''; toggleCallingFavoured('Insight'); out.favLimit = said;
      out.favUnchanged = char.callingFavoured.length === 2;
      char.masteryFavoured = ['Awe', 'Athletics'];
      said = ''; toggleMasteryFavoured('Insight'); out.masteryLimit = said;

      // Special-success spends with no icons banked.
      char.striderMode = true; saveCharacter();
      said = ''; applySpecialSuccess('insight'); out.noIcons = said;

      // GM NPC ledger with an empty name field.
      said = ''; if (typeof gmAddNpc === 'function') gmAddNpc(); out.npcNoName = said;

      window.alertStyled = oal;
      return out;
    });
    checks.push({ ok: /cap/i.test(silent.peCap), msg: 'PE picker explains the creation cap instead of ignoring the tap' });
    checks.push({ ok: /minimum|culture/i.test(silent.peFloor), msg: 'PE picker explains the culture minimum' });
    checks.push({ ok: /picked/i.test(silent.favLimit) && silent.favUnchanged, msg: 'Calling favoured picker explains the 2-pick limit' });
    checks.push({ ok: /picked/i.test(silent.masteryLimit), msg: 'Mastery favoured picker explains the 2-pick limit' });
    checks.push({ ok: /icons/i.test(silent.noIcons), msg: 'special-success spend explains when no ✦ icons remain' });
    checks.push({ ok: /name/i.test(silent.npcNoName), msg: 'GM NPC ledger asks for a name instead of ignoring Add' });

    // ---- Glossary hygiene: no duplicate entries, no term left leaning on undefined jargon ----
    // Two passes independently added 'Stance' and 'Eye of Mordor', so the Reference tab rendered
    // each twice with different wording, and hintRow() silently returned whichever came first.
    const gloss = await page.evaluate(() => {
      const groups = ['terms', 'tn', 'conditions', 'solo', 'combatTasks'];
      const all = [];
      groups.forEach(g => (REFERENCE[g] || []).forEach(([t, d]) => all.push({ t, d: String(d) })));
      const seen = {};
      all.forEach(x => { const k = x.t.toLowerCase(); seen[k] = (seen[k] || 0) + 1; });
      return {
        total: all.length,
        dupes: Object.entries(seen).filter(([, v]) => v > 1).map(([k]) => k),
        // the core creation/combat vocabulary other definitions lean on must itself be defined
        coreDefined: ['Reward', 'Virtue', 'Success die', 'Piercing Blow', 'Resolve', 'Combat Task',
                      'Eye Awareness', 'Revelation Episode'].filter(t => !hintRow(t)),
        // no entry may be empty or a stub
        stubs: all.filter(x => x.d.replace(/<[^>]+>/g, '').trim().length < 25).map(x => x.t)
      };
    });
    checks.push({ ok: gloss.dupes.length === 0, msg: `no duplicate glossary terms (dupes: ${gloss.dupes.join(', ') || 'none'})` });
    checks.push({ ok: gloss.coreDefined.length === 0, msg: `core vocabulary is defined (missing: ${gloss.coreDefined.join(', ') || 'none'})` });
    checks.push({ ok: gloss.stubs.length === 0, msg: `no stub definitions (stubs: ${gloss.stubs.join(', ') || 'none'})` });
    checks.push({ ok: gloss.total >= 90, msg: `glossary coverage held (${gloss.total} entries)` });

    // ---- Solo players have no Loremaster and no Company; the copy must not assume otherwise ----
    const solo = await page.evaluate(() => {
      const out = {};
      const council = () => document.querySelector('#council-setup-card .hint').textContent;
      char.striderMode = false; saveCharacter(); refreshStriderUI();
      const group = council();
      char.striderMode = true; saveCharacter(); refreshStriderUI();
      const s = council();
      char.striderMode = false; saveCharacter(); refreshStriderUI();
      out.swaps = group !== s && /Company/.test(group) && !/Company/.test(s);
      out.lossless = council() === group;          // toggling back restores the group wording
      // the Gather Rumours undertaking points a solo player at the Oracle, not a Loremaster
      char.striderMode = true; saveCharacter();
      const u = FP_UNDERTAKINGS.find(x => x.id === 'gather-rumours');
      out.fpSolo = /Oracle/.test(soloWord(u.desc, u.descSolo || u.desc));
      char.striderMode = false; saveCharacter();
      out.fpGroup = /Loremaster/.test(soloWord(u.desc, u.descSolo || u.desc));
      // no solo-visible glossary entry may leave "the Loremaster" unexplained as someone else
      const bad = [];
      ['terms', 'tn', 'conditions', 'solo'].forEach(g => (REFERENCE[g] || []).forEach(([t, d]) => {
        const txt = String(d);
        // A mention is fine when the entry also explains the role to a soloist ("stand-in for the
        // Loremaster", "you in solo play"). It is only a defect when it assumes someone else is there.
        if (/Loremaster/.test(txt) && !/solo|you do|you in solo|stand-in for the Loremaster|with no Loremaster/i.test(txt)) bad.push(t);
      }));
      out.unqualified = bad;
      return out;
    });
    checks.push({ ok: solo.swaps, msg: 'group-play wording swaps to solo wording when solo mode is on' });
    checks.push({ ok: solo.lossless, msg: 'toggling solo off restores the original group wording' });
    checks.push({ ok: solo.fpSolo && solo.fpGroup, msg: 'Gather Rumours points solo players at the Oracle, groups at the Loremaster' });
    checks.push({ ok: solo.unqualified.length === 0, msg: `glossary never assumes a Loremaster exists (bad: ${solo.unqualified.join(', ') || 'none'})` });

    // ---- Sequence pass 3: Council / Gear / Dice read in the order you use them ----
    const seq3 = await page.evaluate(() => {
      const titles = t => [...document.querySelectorAll('#panel-' + t + ' .card .card-title')].map(e => e.innerText.trim());
      const out = {};
      // Council: the two subsystems are two clean runs; the archive sits last.
      const c = titles('council').join('|');
      // round 4: the tab opens on a chooser, then the Council, then the Endeavour
      out.council = c.indexOf('What are you facing?') < c.indexOf('Set up the Council') &&
                    c.indexOf('Council Log') < c.indexOf('Set up the Endeavour') &&
                    c.indexOf('Endeavour Log') < c.indexOf('Past Councils');
      // Gear: opens on something editable, not the read-only summary.
      const g = titles('gear');
      out.gearEditableFirst = !/Useful Items/.test(g[0]) && /Useful Items/.test(g[g.length - 1]);
      // Dice: manual path is self-contained — controls, then modifiers, then Roll, then the result,
      // with the other roll triggers (Combat Tasks, Shadow Tests) below it.
      const html = document.getElementById('panel-dice').innerHTML;
      const at = k => html.indexOf(k);
      out.dice = at('id="quick-skills"') < at('id="dice-manual"') &&
                 at('id="dice-manual"') < at('id="hope-spend-btn"') &&
                 at('id="hope-spend-btn"') < at('rollDice()') &&
                 at('rollDice()') < at('id="combat-tasks-card"') &&
                 // the result no longer sits in the page: it slides up in the drawer from any tab
                 !!document.querySelector('#roll-drawer #roll-result') &&
                 at('id="combat-tasks-card"') < at('id="shadow-test-card"');
      // Round 3: Combat is ONLY the fight (Stance, Encounter); one-time equipment lives on Hero → Gear.
      const cb = titles('combat').join('|'), gr = titles('gear').join('|');
      out.combatPlayFirst = cb.indexOf('Stance') >= 0 && cb.indexOf('Stance') < cb.indexOf('Encounter') &&
        !/War Gear|Armour|Shield/.test(cb) && /War Gear/.test(gr) && /Armour/.test(gr) && /Shield/.test(gr);
      return out;
    });
    checks.push({ ok: seq3.council, msg: 'Council: both subsystems run in order, Past Councils archived last' });
    checks.push({ ok: seq3.gearEditableFirst, msg: 'Gear: opens on an editable card, read-only Useful Items last' });
    checks.push({ ok: seq3.dice, msg: 'Dice: quick-rolls → manual fold → modifiers → Roll → result → other triggers' });
    checks.push({ ok: seq3.combatPlayFirst, msg: 'Combat is the fight only (Stance → Encounter); War Gear/Armour/Shield live on Hero → Gear' });

    // ---- Sequence pass 4: within-card order (Encounter, Moria FP) ----
    const seq4 = await page.evaluate(() => {
      const out = {};
      Object.assign(char, { culture: 'Bardings', strRating: 5, strTN: 15, parry: 15, endMax: 25, endCur: 25,
        weapons: [{ name: 'Sword', dmg: 4, inj: 16, prof: 'Swords' }], profs: { Swords: 2 } });
      char.moriaMode = true; saveCharacter(); refreshStriderUI(); render();
      addFoeFromBestiary(0); render();
      const enc = document.getElementById('encounter-card').innerHTML;
      const at = k => enc.indexOf(k);
      // Bring foes in first, close the fight last.
      out.addBeforeFoes = at('openBestiary()') > -1 && at('openBestiary()') < at('_renderFoeCard') ;
      out.addBeforeEnd = at('openBestiary()') < at('endEncounter()');
      out.endLast = at('endEncounter()') > at('openBestiary()') && /End encounter/.test(enc);
      out.roundStillTop = at('nextRound()') < at('openBestiary()');
      // Moria Fellowship Phase card is numbered 1-3 in play order.
      const band = document.getElementById('panel-band').innerText;
      out.fpNumbered = /1 · How long do you rest\?/.test(band) &&
                       /2 · Was the rest disturbed\?/.test(band) &&
                       /3 · Spend the time/.test(band);
      out.fpMilestoneSeparate = /Fellowship Milestone/.test(band);
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
      char.moriaMode = false; saveCharacter(); refreshStriderUI(); render();
      return out;
    });
    checks.push({ ok: seq4.addBeforeEnd && seq4.endLast, msg: 'Encounter: Add Adversary precedes foes, End encounter closes the card' });
    checks.push({ ok: seq4.roundStillTop, msg: 'Encounter: round counter + Next round stay at the top' });
    checks.push({ ok: seq4.fpNumbered, msg: 'Moria Fellowship Phase card is numbered 1-3 in play order' });
    checks.push({ ok: seq4.fpMilestoneSeparate, msg: 'Refresh FP is separated as a Fellowship Milestone, not a phase step' });

    // ---- Sequence pass 5: pre-roll modifiers, and the journey escape hatch ----
    const seq5 = await page.evaluate(() => {
      const out = {};
      Object.assign(char, { culture: 'Bardings', calling: 'Warden', strRating: 5, strTN: 15,
        hrtRating: 4, hrtTN: 16, witRating: 3, witTN: 17, endMax: 25, endCur: 25, hopeMax: 12, hopeCur: 12, name: 'B' });
      char.journey = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.journey || {}));
      saveCharacter(); render();
      // Skill buttons FIRE the roll, so their modifiers must render above them.
      const at = (card, id) => document.getElementById(card).innerHTML.indexOf('id="' + id + '"');
      out.endeavour = at('se-active-card', 'se-roleplay-pick') < at('se-active-card', 'se-skill-grid');
      // The modifiers belong to the Interaction phase and must render INSIDE it, above the
      // skill buttons — not outside it, where they showed three bare None/+1d/+2d buttons
      // during the Introduction (which does not read them) and left their caption orphaned
      // below the grid attached to an empty box.
      const sec = document.getElementById('c-interaction-section').innerHTML;
      out.council = sec.indexOf('id="c-roleplay-pick"') >= 0
                 && sec.indexOf('id="c-support-btn"') >= 0
                 && sec.indexOf('id="c-roleplay-pick"') < sec.indexOf("rollCouncilAttempt('Enhearten')")
                 && sec.indexOf('id="c-support-btn"') < sec.indexOf("rollCouncilAttempt('Enhearten')")
                 // and nothing may be left behind outside it
                 && !/Roleplay bonus[^<]*<\/label>\s*<\/div>/.test(document.getElementById('council-active-card').innerHTML);
      out.endeavourInside = document.getElementById('se-attempt-section').innerHTML
                              .indexOf('id="se-roleplay-pick"') >= 0;
      // The journey abort must stay reachable once the setup card hides.
      document.querySelector('.tab[data-tab=journey]').click();
      document.getElementById('j-origin').value = 'A';
      document.getElementById('j-destination').value = 'B';
      document.getElementById('j-totalHexes').value = '6';
      startJourney();
      const cb = document.getElementById('j-cancel-btn');
      out.abortReachable = cb.offsetParent !== null;
      out.abortInActiveCard = (cb.closest('.card') || {}).id === 'journey-progress-card';
      // every subsystem keeps its abort inside the card that is visible while it runs
      out.setupHidden = document.getElementById('journey-setup-card').style.display === 'none';
      char.journey = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.journey || {}));
      saveCharacter(); render();
      return out;
    });
    checks.push({ ok: seq5.endeavour, msg: 'Endeavour: roleplay bonus renders above the skill buttons that roll' });
    checks.push({ ok: seq5.council, msg: 'Council: roleplay bonus + support render inside the Interaction phase, above its skills' });
    checks.push({ ok: seq5.endeavourInside, msg: 'Endeavour: roleplay bonus renders with its caption, above the skill grid' });
    checks.push({ ok: seq5.abortReachable && seq5.abortInActiveCard && seq5.setupHidden,
                  msg: 'journey abort stays reachable in the active card once setup hides' });

    // ---- Reachability: shipped UI must actually be reachable ----
    const reach = await page.evaluate(() => {
      const out = {};
      // Fellowship Focus is group-play only. Both elements shipped in the markup but NOTHING
      // referenced them, so the documented solo suppression never fired.
      // NB: check style.display, not offsetParent — these live inside #panel-character, which is
      // itself hidden whenever another tab is active, so offsetParent would be null regardless.
      document.querySelector('.tab[data-tab=character]').click();
      const vis = id => { const e = document.getElementById(id); return !!e && e.style.display !== 'none'; };
      char.striderMode = false; saveCharacter(); refreshStriderUI();
      out.groupShowsPicker = vis('focus-row') && vis('focus-hint') && !vis('focus-strider-hint');
      char.striderMode = true; saveCharacter(); refreshStriderUI();
      out.soloHidesPicker = !vis('focus-row') && !vis('focus-hint') && vis('focus-strider-hint');
      char.striderMode = false; saveCharacter(); refreshStriderUI();
      out.restores = vis('focus-row') && !vis('focus-strider-hint');
      // Every declared tab must be activatable (no tab that can never be shown).
      const tabs = [...document.querySelectorAll('.tab')].map(t => t.dataset.tab);
      out.tabCount = tabs.length;
      out.allPanelsExist = tabs.every(t => !!document.getElementById('panel-' + t));
      return out;
    });
    checks.push({ ok: reach.groupShowsPicker, msg: 'group play shows the Fellowship Focus picker' });
    checks.push({ ok: reach.soloHidesPicker, msg: 'solo hides the Focus picker and shows the explanatory note' });
    checks.push({ ok: reach.restores, msg: 'leaving solo restores the Focus picker' });
    checks.push({ ok: reach.tabCount === 14 && reach.allPanelsExist, msg: `every declared tab has a panel (Skills folded into the sheet) (${reach.tabCount} tabs)` });

    // ---- Reachability pass 2: content, conditional features, and graceful cloud degradation ----
    const reach2 = await page.evaluate(async () => {
      const out = {};
      const opts = id => [...(document.getElementById(id) || { options: [] }).options]
        .map(o => o.text.trim()).filter(t => t && !t.startsWith('—'));
      // Every piece of game content must be offered by some picker.
      out.culturesMissing = Object.keys(CULTURES).filter(x => !opts('culture-pick').includes(x));
      out.callingsMissing = Object.keys(CALLINGS).filter(x => !opts('calling-pick').includes(x));
      const all = allBestiary().map(x => x.name);
      out.bestiaryMissing = [...BESTIARY.map(x => x.name), ...ADVERSARY_DB.map(x => x.name)].filter(n => !all.includes(n));
      out.bestiaryCount = all.length;

      // Virtue-gated dice toggles must appear for an owner and stay hidden otherwise.
      // NB: ownership lives in char.virtuesList (array of {name}), NOT the char.virtues text field.
      Object.assign(char, { culture: 'Bardings', calling: 'Warden', strRating: 5, strTN: 15,
        hrtRating: 4, hrtTN: 16, witRating: 3, witTN: 17, endMax: 25, endCur: 25, hopeMax: 12, hopeCur: 12 });
      const disp = id => (document.getElementById(id) || {}).style?.display;
      char.virtuesList = [{ name: 'Dragon-Slayer' }, { name: 'Dark for Dark Business' }];
      char.weary = false; saveCharacter(); render();
      const on = disp('dragon-slayer-btn') === 'block' && disp('dark-business-btn') === 'block';
      char.virtuesList = []; saveCharacter(); render();
      const off = disp('dragon-slayer-btn') === 'none' && disp('dark-business-btn') === 'none';
      out.virtueToggles = on && off;
      char.virtuesList = [{ name: 'Brave at a Pinch' }]; char.weary = true; saveCharacter(); render();
      const braveOn = disp('brave-btn') === 'block';
      char.weary = false; saveCharacter(); render();
      out.braveGated = braveOn && disp('brave-btn') === 'none';
      char.virtuesList = []; saveCharacter(); render();

      // Cloud-only entry points must explain themselves rather than dead-ending when Sync is off.
      let said = ''; const oal = window.alertStyled;
      window.alertStyled = async (m, t) => { said = String(t || m); };
      openCampaign();
      const ov = document.getElementById('campaign-overlay');
      out.campaignExplains = ov.classList.contains('show') && /not connected/i.test(ov.innerText) && /online/i.test(ov.innerText);
      ov.classList.remove('show');
      said = ''; await Sync.linkGoogle();
      out.linkExplains = /Cloud sync is not active/i.test(said);
      window.alertStyled = oal;
      return out;
    });
    checks.push({ ok: reach2.culturesMissing.length === 0 && reach2.callingsMissing.length === 0,
                  msg: `every culture and calling is offered by a picker (missing: ${[...reach2.culturesMissing, ...reach2.callingsMissing].join(', ') || 'none'})` });
    checks.push({ ok: reach2.bestiaryMissing.length === 0 && reach2.bestiaryCount >= 56,
                  msg: `every adversary reaches the picker (${reach2.bestiaryCount} unified)` });
    checks.push({ ok: reach2.virtueToggles, msg: 'virtue-gated dice toggles show for owners, hide otherwise' });
    checks.push({ ok: reach2.braveGated, msg: 'Brave at a Pinch appears only with the virtue AND a condition' });
    checks.push({ ok: reach2.campaignExplains && reach2.linkExplains, msg: 'cloud entry points explain themselves when Sync is unavailable' });

    // ---- Reachability pass 3: wiring, gear-gated rewards, mode-gated markup ----
    const reach3 = await page.evaluate(() => {
      const out = {};
      // Every data-field input must map to a real schema key, or it silently writes nowhere.
      out.unboundFields = [...document.querySelectorAll('[data-field]')]
        .map(f => f.dataset.field).filter(k => !(k in char));
      out.fieldCount = document.querySelectorAll('[data-field]').length;

      // All 18 skills and 4 proficiencies must render their pip rows.
      render();
      out.skillPips = document.querySelectorAll('#skills-edit [data-skill]').length;
      out.profPips = document.querySelectorAll('#skills-edit [data-prof]').length;

      // Every culture must have cultural virtues to unlock at Wisdom 2+.
      out.culturesWithoutVirtues = Object.keys(CULTURES).filter(k => !(CULTURAL_VIRTUES[k] || []).length);

      // .moria-only markup must reveal in Moria and hide outside it.
      char.culture = 'Bardings'; char.moriaMode = true; saveCharacter(); refreshStriderUI(); render();
      const mo = [...document.querySelectorAll('.moria-only')];
      out.moriaTotal = mo.length;
      out.moriaShown = mo.every(e => e.style.display !== 'none');
      char.moriaMode = false; saveCharacter(); refreshStriderUI(); render();
      out.moriaHidden = [...document.querySelectorAll('.moria-only')].every(e => e.style.display === 'none');

      // Every mode-gated tab must become reachable under the right mode.
      char.striderMode = true; char.moriaMode = true; localStorage.setItem('tor2e-gm', '1');
      saveCharacter(); refreshStriderUI(); if (window.refreshGmUI) refreshGmUI();
      out.tabsStillHidden = ['oracle', 'chronicle', 'band', 'battle', 'gm']
        .filter(t => document.querySelector('.tab[data-tab=' + t + ']').style.display === 'none');
      char.striderMode = false; char.moriaMode = false; localStorage.removeItem('tor2e-gm');
      saveCharacter(); refreshStriderUI(); if (window.refreshGmUI) refreshGmUI();

      // Every Reward must find a gear target once the matching gear is equipped.
      char.weapons = [{ name: 'Sword', dmg: 4, inj: 16, prof: 'Swords' }];
      char.armourProt = 2; char.helmProt = 1; char.shieldBase = 1; char.shieldTotal = 1;
      saveCharacter(); render();
      out.rewardsWithNoTarget = REWARDS.filter(r => getCompatibleTargets(r.name).length === 0).map(r => r.name);
      return out;
    });
    checks.push({ ok: reach3.unboundFields.length === 0, msg: `every data-field maps to a schema key (${reach3.fieldCount} fields)` });
    checks.push({ ok: reach3.skillPips === 18 * 7 && reach3.profPips === 4 * 6, msg: `all 18 skills + 4 profs render pips (${reach3.skillPips}/${reach3.profPips})` });
    checks.push({ ok: reach3.culturesWithoutVirtues.length === 0, msg: 'every culture has cultural virtues to unlock' });
    checks.push({ ok: reach3.moriaTotal > 0 && reach3.moriaShown && reach3.moriaHidden, msg: 'moria-only markup reveals in Moria and hides outside it' });
    checks.push({ ok: reach3.tabsStillHidden.length === 0, msg: 'every mode-gated tab becomes reachable under its mode' });
    checks.push({ ok: reach3.rewardsWithNoTarget.length === 0, msg: 'every Reward finds a target once its gear is equipped' });

    // ---- Reachability pass 4: handler existence, overlay closers, asset wiring ----
    const reach4 = await page.evaluate(async () => {
      const out = {};
      Object.assign(char, { culture: 'Bardings', calling: 'Warden', strRating: 5, strTN: 15,
        hrtRating: 4, hrtTN: 16, witRating: 3, witTN: 17, endMax: 25, endCur: 20, hopeMax: 12, hopeCur: 6,
        name: 'B', skills: { Athletics: { rating: 3, favoured: true } }, profs: { Swords: 2 } });
      char.striderMode = true; char.moriaMode = true; localStorage.setItem('tor2e-gm', '1');
      saveCharacter(); refreshStriderUI(); if (window.refreshGmUI) refreshGmUI(); render();

      // Every inline handler must name a function that exists — a missing one throws on click.
      const missing = new Set();
      document.querySelectorAll('[onclick],[onchange]').forEach(e => {
        const code = (e.getAttribute('onclick') || '') + ';' + (e.getAttribute('onchange') || '');
        (code.match(/([A-Za-z_$][\w$]*)\s*\(/g) || []).forEach(m => {
          const fn = m.replace(/\s*\($/, '');
          if (['if','for','while','switch','return','function','catch','typeof','new'].includes(fn)) return;
          if (typeof window[fn] === 'function') return;
          if (/^(document|window|Sync|JSON|Math|parseInt|String|Number|Array|Object|console|localStorage)$/.test(fn)) return;
          if (new RegExp('\\.' + fn + '\\s*\\(').test(code)) return;   // method call, not a global
          missing.add(fn);
        });
      });
      out.missingHandlers = [...missing];

      // Every overlay must close via a VISIBLE control (hidden ones don't count).
      const bad = [];
      for (const ov of document.querySelectorAll('.menu-overlay')) {
        if (ov.id === 'styled-modal-overlay') continue;
        ov.classList.add('show');
        const cl = [...ov.querySelectorAll('button')].filter(x => x.offsetParent !== null)
          .find(x => /close|cancel|skip|done|back|×/i.test(x.textContent || ''));
        if (!cl) { bad.push(ov.id + ':no-visible-closer'); ov.classList.remove('show'); continue; }
        try { cl.click(); } catch (e) { bad.push(ov.id + ':threw'); }
        await new Promise(r => setTimeout(r, 15));
        if (ov.classList.contains('show')) { bad.push(ov.id + ':stayed-open'); ov.classList.remove('show'); }
      }
      out.badClosers = bad;

      // fpState is null before openFPWizard(); the step controls must not throw on a stray call.
      fpState = null;
      let threw = false;
      try { fpPrevStep(); await fpNextStep(); } catch (e) { threw = true; }
      out.fpGuarded = !threw;
      fpClose();
      char.striderMode = false; char.moriaMode = false; localStorage.removeItem('tor2e-gm');
      saveCharacter(); refreshStriderUI();
      return out;
    });
    checks.push({ ok: reach4.missingHandlers.length === 0, msg: `every inline handler resolves to a real function (missing: ${reach4.missingHandlers.join(', ') || 'none'})` });
    checks.push({ ok: reach4.badClosers.length === 0, msg: `every overlay closes via a visible control (bad: ${reach4.badClosers.join(', ') || 'none'})` });
    checks.push({ ok: reach4.fpGuarded, msg: 'FP wizard step controls are guarded against a null fpState' });

    // ---- The saga: starting, sustaining and ending a campaign ----
    // Every other subsystem explains a control. This is the only thing that explains the GAME —
    // the app owner could not work out how to start, continue or finish a campaign from it.
    const saga = await page.evaluate(async () => {
      const out = {};
      // The saga controls live in Play's collapsible "Your campaign" box — open it, as a player would.
      const txt = () => { const b = document.getElementById('campaign-box'); if (b) b.open = true; return document.getElementById('saga-card').innerText; };
      char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER)); saveCharacter(); render();
      out.offersStart = /not yet begun/i.test(txt()) && /Begin your saga/.test(txt());

      // Beginning without a hero is refused with a route to Build.
      let title = ''; const om = window.showModal;
      window.showModal = async (x) => { title = String(x.title || ''); return null; };
      await sagaBegin();
      out.guardsNoHero = /No hero yet/i.test(title);
      window.showModal = om;

      // With a hero, beginning sets a premise and opens the first scene.
      Object.assign(char, { culture: 'Bardings', calling: 'Warden', strRating: 5, strTN: 15,
        hrtRating: 4, hrtTN: 16, witRating: 3, witTN: 17, endMax: 25, endCur: 25,
        hopeMax: 12, hopeCur: 12, name: 'Beran' });
      char.striderMode = true; saveCharacter(); refreshStriderUI(); render();
      const op = window.promptStyled, oa = window.alertStyled, oc = window.confirmStyled;
      window.promptStyled = async () => 'The road east is no longer safe.';
      window.alertStyled = async () => {};
      window.confirmStyled = async () => true;
      await sagaBegin();
      out.started = char.saga.started === true;
      out.premiseKept = /road east/.test(char.saga.premise);
      out.sceneOpened = journal.entries.some(e => /road east/.test(e.text || ''));

      // Sustaining: sessions count. Strider Mode advises AGAINST session-based XP for solo play
      // (sessions vary from minutes to hours), so a solo hero on Milestones must NOT be auto-awarded.
      await sagaStartSession();
      out.sessionCounted = char.saga.sessions === 1;
      char.experienceMode = 'milestone';
      const spSolo = parseInt(char.skillPts) || 0;
      await sagaEndSession();
      out.soloNoSessionXp = (parseInt(char.skillPts) || 0) === spSolo;
      // Out of solo, on the session scheme, it still banks as the Core Rules intend.
      char.striderMode = false; char.experienceMode = 'session'; saveCharacter(); refreshStriderUI();
      const spGroup = parseInt(char.skillPts) || 0;
      await sagaStartSession();      // a new session: ending the closed one again does nothing (panel 2026-12-26)
      await sagaEndSession();
      out.groupBanksXp = (parseInt(char.skillPts) || 0) > spGroup;
      char.striderMode = true; saveCharacter(); refreshStriderUI();

      // Deciding a story is finished is the PLAYER's call, so the control is always there.
      // The app only adds its own opinion — "This could be an ending" — once one is earned.
      char.valour = 0; char.wisdom = 0; char.scars = 0; saveCharacter(); render();
      out.endAlwaysOffered = /Bring your saga to a close/.test(txt());
      out.noSignalEarly = !/This could be an ending/.test(txt());
      char.valour = 5; saveCharacter(); render();
      out.signalWhenEarned = /This could be an ending/.test(txt()) && /Bring your saga to a close/.test(txt());
      await sagaEnd();
      out.ended = char.saga.ended === true && /ended/i.test(txt());
      await sagaReopen();
      out.reopenable = char.saga.ended === false;

      window.promptStyled = op; window.alertStyled = oa; window.confirmStyled = oc;
      // The Reference tab must explain the arc, not just the controls.
      out.refCovers = ['Your saga', 'Starting a campaign', 'Sustaining a campaign', 'Ending a campaign']
        .every(t => !!hintRow(t));
      return out;
    });
    checks.push({ ok: saga.offersStart && saga.guardsNoHero, msg: 'saga card offers a start, and refuses without a hero' });
    checks.push({ ok: saga.started && saga.premiseKept && saga.sceneOpened, msg: 'beginning a saga sets a premise and opens the first scene' });
    checks.push({ ok: saga.sessionCounted, msg: 'saga counts play sessions' });
    checks.push({ ok: saga.soloNoSessionXp, msg: 'solo play does NOT auto-award session XP (Strider Mode uses Milestones)' });
    checks.push({ ok: saga.groupBanksXp, msg: 'group play on the session scheme still banks session XP' });
    checks.push({ ok: saga.endAlwaysOffered && saga.noSignalEarly, msg: 'you can always choose to end your saga; the app volunteers no signal until one is earned' });
    checks.push({ ok: saga.signalWhenEarned, msg: 'an earned ending is flagged as such alongside the control' });
    checks.push({ ok: saga.ended && saga.reopenable, msg: 'a saga can be ended and reopened without data loss' });
    checks.push({ ok: saga.refCovers, msg: 'Reference explains starting, sustaining and ending a campaign' });

    // ---- Rulebook-verified solo guidance (NotebookLM answers, quoted + cited) ----
    const raw = await page.evaluate(() => {
      const out = {};
      // Strider Mode: a solo hero "is not a member of a Company and therefore does not have a
      // Fellowship Focus … ignore this aspect of character creation."
      document.querySelector('.tab[data-tab=character]').click();
      const vis = id => { const e = document.getElementById(id); return !!e && e.style.display !== 'none'; };
      char.striderMode = true; saveCharacter(); refreshStriderUI();
      out.focusGoneSolo = !vis('focus-row') && vis('focus-strider-hint');
      char.striderMode = false; saveCharacter(); refreshStriderUI();
      out.focusBackInGroup = vis('focus-row');
      // Telling Table guidance must state the phrasing rule and point open questions at Lore.
      const t = document.getElementById('panel-oracle').innerText;
      out.tellingPhrasing = /yes.{0,30}(is|outcome).{0,40}(prefer|want)/i.test(t) && /Lore Table/.test(t);
      out.tellingResolves = /closed/i.test((hintRow('Telling Table') || [])[1] || '');
      return out;
    });
    checks.push({ ok: raw.focusGoneSolo && raw.focusBackInGroup, msg: 'solo removes Fellowship Focus per Strider Mode, group keeps it' });
    checks.push({ ok: raw.tellingPhrasing, msg: 'Telling Table states the yes-is-favourable phrasing rule and defers open questions to Lore' });
    checks.push({ ok: raw.tellingResolves, msg: 'Telling Table glossary entry carries the closed-question rule' });

    // ---- Eye Awareness + oracle triggers, verified against Strider Mode ----
    const eye = await page.evaluate(() => {
      const out = {};
      Object.assign(char, { culture: 'Bardings', strRating: 5, strTN: 15, hrtRating: 4, hrtTN: 16,
        witRating: 3, witTN: 17, endMax: 25, endCur: 25, hopeMax: 12, hopeCur: 12, name: 'B' });
      char.striderMode = true; char.eyeAwareness = 5; char.huntRegion = 'wild';
      saveCharacter(); refreshStriderUI(); render();

      // RAW raises EA on an EYE outside combat. A RUNE must NOT raise it — a Rune instead offers
      // the Fortune table, which can lower EA by 1.
      const runEA = (special) => {
        char.eyeAwareness = 5; saveCharacter();
        const before = char.eyeAwareness;
        const orf = window.rollFeatOnce;
        window.rollFeatOnce = () => ({ value: special === 'eye' ? 0 : 11, label: special === 'eye' ? '👁' : 'ᚱ', special });
        diceState.success = 1; diceState.isAttack = false; diceState.magical = false;
        rollDice('Athletics');
        window.rollFeatOnce = orf;
        return (parseInt(char.eyeAwareness) || 0) - before;
      };
      out.eyeRaises = runEA('eye') === 1;
      out.runeDoesNotRaise = runEA('rune') === 0;

      // Both a Rune and an Eye offer their table, regardless of success or failure.
      out.offersOnRune = (runEA('rune'), !!document.getElementById('strider-fortune-action'));
      out.offersOnEye = (runEA('eye'), !!document.getElementById('strider-fortune-action'));
      out.markedOptional = /Optional/i.test((document.getElementById('strider-fortune-action') || {}).innerText || '');

      // Lore Table must say how to read a result and what to do when it doesn't fit.
      const lore = document.getElementById('panel-oracle').innerText;
      out.loreGuidance = /roll again/i.test(lore) && /adjacent rows|rows next to it/i.test(lore);
      char.striderMode = false; saveCharacter(); refreshStriderUI();
      return out;
    });
    checks.push({ ok: eye.eyeRaises, msg: 'an Eye outside combat raises Eye Awareness by 1' });
    checks.push({ ok: eye.runeDoesNotRaise, msg: 'a Rune does NOT raise Eye Awareness (it offers the Fortune table instead)' });
    checks.push({ ok: eye.offersOnRune && eye.offersOnEye, msg: 'Rune and Eye each offer their table regardless of outcome' });
    checks.push({ ok: eye.markedOptional, msg: 'the Fortune/Ill-Fortune offer is marked optional' });
    checks.push({ ok: eye.loreGuidance, msg: 'Lore Table explains re-rolling and adjacent rows' });

    // Hunt thresholds — five regions, verified with the owner 2026-08-24. The app previously had
    // three and labelled 14 "Dark", which is really the Shadow-lands value.
    const hunt = await page.evaluate(() => ({
      table: JSON.stringify(HUNT_THRESHOLDS),
      picker: [...document.getElementById('eye-region-pick').options].map(o => o.value)
    }));
    checks.push({ ok: hunt.table === JSON.stringify({ free: 20, border: 18, wild: 16, shadow: 14, dark: 12 }),
                  msg: `Hunt thresholds are the five-region table (${hunt.table})` });
    checks.push({ ok: ['free','border','wild','shadow','dark'].every(r => hunt.picker.includes(r)),
                  msg: `region picker offers all five regions (${hunt.picker.join('/')})` });

    // ---- The adventure loop: which subsystem fires, and when ----
    // "After creating a character, I don't know where the journey comes in, when to explore, when
    // combat, when fellowship." The saga card gives the campaign arc; this gives one adventure.
    const loop = await page.evaluate(async () => {
      const out = {};
      Object.assign(char, { culture: 'Bardings', calling: 'Warden', strRating: 5, strTN: 15,
        hrtRating: 4, hrtTN: 16, witRating: 3, witTN: 17, endMax: 25, endCur: 25,
        hopeMax: 12, hopeCur: 12, name: 'Beran' });
      char.saga = { started: true, premise: 'p', sessions: 1, adventures: 1, lastFpSession: 0,
                    step: 'haven', ended: false, endedHow: '' };
      saveCharacter(); render();
      const oa = window.alertStyled; window.alertStyled = async () => {};
      const txt = () => document.getElementById('adventure-loop').innerText;
      out.hiddenBeforeStart = (() => {
        char.saga.started = false; render();
        const h = document.getElementById('adventure-loop').style.display === 'none';
        char.saga.started = true; render(); return h;
      })();
      out.fiveSteps = ADVENTURE_STEPS.length === 5;
      // every step names a real tab
      out.tabsResolve = ADVENTURE_STEPS.every(x => !!document.getElementById('panel-' + x.tab));
      // the loop advances and remembers where you are
      out.startsAtHaven = /1 · At a Safe Haven/.test(txt());
      // Play drives the steps; the card follows where the saga is (it carries no buttons of its own).
      char.saga.step = 'journey'; render();
      out.movesToJourney = /2 · On the road/.test(txt());
      out.noButtons = !document.querySelector('#adventure-loop button, #adventure-loop [onclick]');
      out.namesJourneySubsystem = /Journey/.test(txt()) && /Marching Test/.test(txt());
      char.saga.step = 'location'; render();
      out.locationMentionsCouncil = /Council/.test(txt());
      // a journey under way at the haven is the road, as ▶ Play shows it
      char.saga.step = 'haven'; char.journey = Object.assign(char.journey || {}, { active: true }); render();
      out.followsPlay = /2 · On the road/.test(txt());
      char.journey.active = false; render();
      // the key misconception, stated explicitly
      out.combatIsNotAStep = /Combat is not a step/i.test(txt());
      out.glossary = !!hintRow('The adventure loop');
      window.alertStyled = oa;
      return out;
    });
    checks.push({ ok: loop.fiveSteps && loop.tabsResolve, msg: 'adventure loop has 5 steps, each pointing at a real tab' });
    checks.push({ ok: loop.hiddenBeforeStart, msg: 'adventure loop stays hidden until a saga is begun' });
    checks.push({ ok: loop.startsAtHaven && loop.movesToJourney && loop.noButtons, msg: 'the loop shows the current step and carries no buttons of its own (▶ Play drives the story)' });
    checks.push({ ok: loop.namesJourneySubsystem && loop.locationMentionsCouncil, msg: 'each step names the subsystem it uses (Journey, Council)' });
    checks.push({ ok: loop.followsPlay, msg: 'the loop reads a journey under way at the haven as the road, as ▶ Play does' });
    checks.push({ ok: loop.combatIsNotAStep && loop.glossary, msg: 'the loop states that combat interrupts rather than being a step' });

    // ---- Play mode: the app runs the session, no other tab required ----
    const play = await page.evaluate(async () => {
      const out = {};
      out.isFirstTab = [...document.querySelectorAll('.tab')][0].dataset.tab === 'play';
      // With no hero, Play offers the two ways to get one rather than a dead screen.
      char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER)); saveCharacter(); renderPlay();
      const blank = document.getElementById('play-body').innerText;
      out.blankOffersHero = /ready-made hero/i.test(blank) && /make my own/i.test(blank);

      Object.assign(char, { culture: 'Bardings', calling: 'Warden', strRating: 5, strTN: 15,
        hrtRating: 4, hrtTN: 16, witRating: 3, witTN: 17, endMax: 25, endCur: 20, hopeMax: 12,
        hopeCur: 9, name: 'Beran', safeHaven: 'Lake-town', skills: { Travel: { rating: 2 }, Scan: { rating: 2 } } });
      char.striderMode = true; saveCharacter(); refreshStriderUI(); renderPlay();
      out.unstartedOffersBegin = /Begin/.test(document.getElementById('play-body').innerText);

      const op = window.promptStyled, om = window.showModal, oa = window.alertStyled, oc = window.confirmStyled;
      window.promptStyled = async (m) => /Where are you going/.test(m) ? 'the watchtower' : 'A rumour of orcs.';
      window.showModal = async (o) => (/What do you do/.test(o.title || '') ? 'Scan'
                                    : ((o.buttons && o.buttons[0] && o.buttons[0].value) || null));
      window.alertStyled = async () => {}; window.confirmStyled = async () => true;

      await sagaBegin(); renderPlay();
      out.havenNamesPremise = /orcs/i.test(document.getElementById('play-body').innerText);
      // a whole loop, driven only from this screen
      await playSetOut();
      out.journeyStarted = char.saga.step === 'journey' && char.journey.active && char.journey.totalHexes > 0;
      const day0 = char.journey.daysElapsed;
      await playTravel();
      out.travelAdvances = char.journey.currentHex > 0 && char.journey.daysElapsed > day0;
      while (char.journey.active && char.journey.currentHex < char.journey.totalHexes) await playTravel();
      await playArrive();
      out.arrived = char.saga.step === 'location';
      // Arriving must CLOSE the journey, or every later step thinks the outbound road is live.
      out.arrivalClosesJourney = char.journey.active === false;
      await playAttempt();
      const feed = document.getElementById('play-body').innerText;
      out.attemptNarrates = /Search the place:/.test(feed) && /(You find what is here to be found|You find nothing)/.test(feed);
      out.noEmDashScore = !/roll — vs/.test(feed);       // a Rune must read as a rune, not "—"
      const before = char.saga.adventures;
      playGoStep('home'); playGoStep('fellowship'); await playNextAdventure();
      out.loops = char.saga.adventures === before + 1 && char.saga.step === 'haven';
      // everything narrated is written to the Chronicle for the player
      out.writesChronicle = (journal.entries || []).filter(e => e.source === 'play').length > 0;
      window.promptStyled = op; window.showModal = om; window.alertStyled = oa; window.confirmStyled = oc;
      return out;
    });
    checks.push({ ok: play.isFirstTab, msg: 'Play is the first tab, so the app opens on the game' });
    checks.push({ ok: play.blankOffersHero, msg: 'Play with no hero offers both ways to get one' });
    checks.push({ ok: play.unstartedOffersBegin && play.havenNamesPremise, msg: 'Play offers to begin, then shows the premise' });
    checks.push({ ok: play.journeyStarted && play.travelAdvances && play.arrived, msg: 'a journey can be run entirely from Play' });
    checks.push({ ok: play.attemptNarrates && play.noEmDashScore, msg: 'attempts roll and narrate in plain language' });
    checks.push({ ok: play.loops, msg: 'a full adventure loops back to the haven and counts' });
    checks.push({ ok: play.writesChronicle, msg: 'Play writes the session into the Chronicle automatically' });


    /* ---- The 2026-09-12 playtest findings -------------------------------------
       Sixteen issues a PLAYED session hit that no structural spec could see. Each check
       below fails if its fix is reverted. Fixtures are built by driving the app, never by
       hand-assembling state — a hand-built fixture can prove a function works while the
       path to it stays impossible, which is exactly how these hid behind a green suite. */
    const pt = await page.evaluate(async () => {
      const out = {};
      const op = window.promptStyled, om = window.showModal, oa = window.alertStyled,
            oc = window.confirmStyled, oal = window.alert;
      window.alertStyled = async () => {}; window.confirmStyled = async () => true;
      window.alert = () => {};

      // ---- 3: Strider Mode must not silently delete the Prowess virtue's −1 TN.
      char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER));
      Object.assign(char, { culture: 'Bardings', witRating: 3, strRating: 5, hrtRating: 4 });
      char.striderMode = false; recomputeAttrTNs();
      const witBefore = char.witTN;                       // 20 − 3 = 17
      pickProwess('wit');
      out.prowessApplies = char.witTN === witBefore - 1;
      await toggleStriderMode();                          // → 18 − 3 = 15, minus Prowess = 14
      out.prowessSurvivesStriderOn = char.witTN === 15 - 1;
      await toggleStriderMode();
      out.prowessSurvivesStriderOff = char.witTN === witBefore - 1;
      // Every path that re-derives a TN (rating edit, attribute set, lifepath) funnels through
      // recomputeAttrTNs — so if the adjustment survives that, it survives all of them.
      char.witRating = 4; recomputeAttrTNs();
      out.prowessSurvivesRecompute = char.witTN === (20 - 4) - 1;
      char.witRating = 3; recomputeAttrTNs();

      // ---- 14: the Rangers' printed weakness — half Heart Hope in an ordinary phase.
      char.culture = 'Rangers of the North'; char.hrtRating = 5; char.hopeMax = 20; char.hopeCur = 0;
      openFPWizard(true); fpSetPhaseType('ordinary');
      out.rangersHalved = fpHopeRecovery().amount === 3 && fpHopeRecovery().halved === true;
      fpSetPhaseType('yule');
      out.yuleExempt = fpHopeRecovery().halved === false;
      char.culture = 'Bardings';
      fpSetPhaseType('ordinary');
      out.othersUnhalved = fpHopeRecovery().amount === 5 && fpHopeRecovery().halved === false;

      // ---- 6: the wizard says phase state is preserved. It must be.
      char.hopeCur = 0; char.shadow = 4;
      fpState.step = 2; fpApplyRecovery();
      const shadowAfterOnce = char.shadow;
      fpClose(); openFPWizard();                          // follow the on-screen instruction
      out.fpStateKept = fpState.phaseType === 'ordinary' && fpState.recoveryApplied === true;
      fpApplyRecovery();                                  // a second Recovery must be refused
      out.noDoubleRecovery = char.shadow === shadowAfterOnce;
      fpState.step = 3; fpRenderStep();
      out.fpStep3HasSpend = /fpSpendFromWizard/.test(document.getElementById('fp-step-3').innerHTML);
      fpClose();

      // ---- 10: Shadow Tests / Combat Tasks are roll TRIGGERS, not parts of a result.
      document.querySelector('.tab[data-tab=dice]').click();
      document.getElementById('roll-result').style.display = 'none';   // a freshly loaded Dice tab
      const box = id => document.getElementById(id).getBoundingClientRect();
      out.shadowTestsReachable = box('shadow-test-card').height > 0;
      out.shadowTestOutsideResult = !document.getElementById('roll-result').contains(document.getElementById('shadow-test-card'));
      out.combatTasksOutsideResult = !document.getElementById('roll-result').contains(document.getElementById('combat-tasks-card'));

      // ---- 12: the Hunt-threshold hint must match HUNT_THRESHOLDS.
      const huntHint = document.getElementById('panel-character').innerHTML;
      out.huntHintCurrent = /Free 20/.test(huntHint) && /Dark 12/.test(huntHint) && !/Dark 14/.test(huntHint);

      // ---- 4: Dying must be explained where it happens.
      out.dyingDefined = ((hintRow('Dying') || [])[1] || '').length > 40;
      out.dyingHinted = !!document.querySelector('[data-hint="Dying"]');

      // ---- 9: "Last time" must recap the most recent events, not the first ever.
      // Four entries, so a wrong slice direction actually shows: newest-first storage means
      // the recap must name the first three and never the last.
      char.timeline = [{ text: 'newest' }, { text: 'second' }, { text: 'third' }, { text: 'oldest' }];
      let recap = '';
      window.alertStyled = async (m) => { recap = m; };
      char.saga = Object.assign(sagaState(), { started: true, premise: 'p' });
      await sagaStartSession();
      out.recapNewestFirst = /newest/.test(recap) && /second/.test(recap) && !/oldest/.test(recap);
      window.alertStyled = async () => {};

      // ---- 7: pending Clash successes must survive a re-render.
      char.moriaMode = true; char.band = char.band || {};
      char.battle = Object.assign({}, char.battle, { active: true, round: 1, foeResistance: 5,
        foeMight: 1, advantages: [], complications: [], objectiveResMax: 0, objectiveRes: 0,
        archfoe: 'none', log: [], _pendingSpend: 2 });
      saveCharacter(); renderBattle();
      out.clashSpendSurvives = document.getElementById('b-spend').innerHTML.indexOf('clashSpend(') >= 0;
      char.battle.active = false; char.moriaMode = false;

      window.promptStyled = op; window.showModal = om; window.alertStyled = oa;
      window.confirmStyled = oc; window.alert = oal;
      return out;
    });
    checks.push({ ok: pt.prowessApplies && pt.prowessSurvivesStriderOn && pt.prowessSurvivesStriderOff && pt.prowessSurvivesRecompute,
                  msg: 'Prowess −1 TN survives a Strider toggle and an attribute re-pick' });
    checks.push({ ok: pt.rangersHalved && pt.yuleExempt && pt.othersUnhalved,
                  msg: 'Rangers recover half Heart Hope in an ordinary Fellowship Phase, full at Yule' });
    checks.push({ ok: pt.fpStateKept, msg: 'closing the FP wizard pauses the phase instead of resetting it' });
    checks.push({ ok: pt.noDoubleRecovery, msg: 'Spiritual Recovery cannot be applied twice in one phase' });
    checks.push({ ok: pt.fpStep3HasSpend, msg: 'FP step 3 can spend XP without leaving the wizard' });
    checks.push({ ok: pt.shadowTestsReachable && pt.shadowTestOutsideResult && pt.combatTasksOutsideResult,
                  msg: 'Shadow Tests and Combat Tasks are reachable on a Dice tab with no roll yet' });
    checks.push({ ok: pt.huntHintCurrent, msg: 'the Hunt-threshold hint lists all five regions with current numbers' });
    checks.push({ ok: pt.dyingDefined && pt.dyingHinted, msg: 'Dying is defined in the glossary and hinted where it shows' });
    checks.push({ ok: pt.recapNewestFirst, msg: '"Last time" recaps the most recent events, not the oldest' });
    checks.push({ ok: pt.clashSpendSurvives, msg: 'pending Clash successes stay spendable after a re-render' });

    // ---- 1, 2, 11, 13, 5, 16: routes between surfaces that both already worked.
    const pt2 = await page.evaluate(async () => {
      const out = {};
      const op = window.promptStyled, om = window.showModal, oa = window.alertStyled,
            oc = window.confirmStyled, oal = window.alert;
      window.alertStyled = async () => {}; window.confirmStyled = async () => true; window.alert = () => {};

      char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER));
      Object.assign(char, { culture: 'Bardings', calling: 'Warden', strRating: 5, strTN: 15,
        hrtRating: 4, hrtTN: 16, witRating: 3, witTN: 17, endMax: 25, endCur: 25, hopeMax: 12,
        hopeCur: 12, name: 'B', safeHaven: 'Lake-town', skills: { Travel: { rating: 2 }, Awareness: { rating: 2 } } });
      char.striderMode = true; saveCharacter(); refreshStriderUI();
      char.saga = Object.assign(sagaState(), { started: true, premise: 'p', step: 'journey' });

      // 1 — a journey finished on the JOURNEY tab must not strand the Play tab.
      document.querySelector('.tab[data-tab=journey]').click();
      document.getElementById('j-origin').value = 'Lake-town';
      document.getElementById('j-destination').value = 'the watchtower';
      document.getElementById('j-totalHexes').value = '4';
      startJourney();
      char.journey.currentHex = char.journey.totalHexes;
      await arriveAtDestination();                       // clears journey.active
      renderPlay();
      // Assert the CONTROL, not the prose. An earlier version of this check matched the
      // situation text, which mentions the button — so it passed with the button removed.
      // Since the linkage pass, arriving on the Journey tab moves ▶ Play to the place itself, so
      // it offers what you do there (or, for an older save, the "We have arrived" button).
      out.playRecoversAfterJourneyTab =
        (sagaState().step === 'location' && !!document.querySelector('#play-body button[onclick="playLookAround()"]'))
        || !!document.querySelector('#play-body button[onclick="playArrive()"]');

      // 11 — "the road home" must have a working action, not one that always refuses.
      char.saga.step = 'home'; renderPlay();
      const homeText = document.getElementById('play-body').innerText;
      out.homeOffersSetOut = /Set out for home/.test(homeText);
      // Travel the road (Strider Mode also offers going home along it without rolls — links spec).
      window.showModal = async (o) => (((o.buttons || []).find(b => b.value === 'same') || (o.buttons || [])[0] || {}).value || null);
      await playSetOutHome();
      out.homeJourneyRuns = char.journey.active === true && char.journey.destination === 'Lake-town';

      // 5 — Play and Journey must move a journey by the same rule.
      const hexBefore = char.journey.currentHex;
      await playTravel();
      const moved = char.journey.currentHex - hexBefore;
      out.sameUnits = moved >= 1 && moved <= 6;          // 3 + icons on a success, 1–2 on a failure
      out.travelLogged = (char.journey.events || []).some(e => /Marching Test/.test(e.text));

      // 2 — a journey event that names a skill must bring its own roll.
      // Force the event die: the table's own roll decides which event comes up, and some of them
      // (Short Cut, a Noteworthy Encounter) correctly arm nothing — a check that let the dice
      // choose passed about nine runs in ten. Feat 5 is Mishap, which always names a skill.
      char.journey.nextEventHex = char.journey.currentHex;
      const realInlineJ = window._doInlineRoll;
      window._doInlineRoll = (d, f, tn) => (tn === null)
        ? { total: 5, outcome: 'SUCCESS', icons: 0, featValue: 5, featSpecial: null, featLabel: '5', isAutoSuccess: false }
        : realInlineJ(d, f, tn);
      resolveJourneyEvent();
      window._doInlineRoll = realInlineJ;
      const armed = !!(char.journey.pendingEventRoll && char.journey.pendingEventRoll.skill);
      out.eventArmsRoll = armed;
      if (armed) {
        renderJourney();
        out.eventRollControl = /rollJourneyEvent\(\)/.test(document.getElementById('j-event-roll-row').innerHTML);
        const n = (char.journey.events || []).length;
        await rollJourneyEvent();
        out.eventRollResolves = (char.journey.events || []).length > n && !char.journey.pendingEventRoll;
      }

      // 13 — the Moria dialog promises Balin; enabling must deliver him, reversibly.
      char.patron = 'Gilraen'; char.safeHaven = 'Bree'; char.huntRegion = 'wild'; saveCharacter();
      await toggleMoriaMode();
      // Must be the key PATRONS/PATRON_QUESTS actually use — a bare 'Balin' matched nothing,
      // so Roll a Patron Quest refused on a hero whose sheet named a Patron.
      out.moriaGivesBalin = char.patron === 'Balin, son of Fundin'
        && !!PATRONS[char.patron] && !!PATRON_QUESTS[char.patron]
        && /First Hall/.test(char.safeHaven) && char.huntRegion === 'dark';
      await toggleMoriaMode();
      out.moriaRestores = char.patron === 'Gilraen' && char.safeHaven === 'Bree' && char.huntRegion === 'wild';

      // 16 — a Band of six must not contain the same dwarf twice.
      char.moriaMode = true; char.band = { readiness: 2, dispositions: {}, allies: [] };
      addStartingBand();
      const names = char.band.allies.map(a => a.name);
      out.alliesUnique = new Set(names).size === names.length && names.length === 6;
      char.moriaMode = false;

      window.promptStyled = op; window.showModal = om; window.alertStyled = oa;
      window.confirmStyled = oc; window.alert = oal;
      return out;
    });
    checks.push({ ok: pt2.playRecoversAfterJourneyTab, msg: 'Play offers "We have arrived" after a journey finished on the Journey tab' });
    checks.push({ ok: pt2.homeOffersSetOut && pt2.homeJourneyRuns, msg: 'the road home can actually be travelled' });
    checks.push({ ok: pt2.sameUnits && pt2.travelLogged, msg: 'Play and Journey advance a journey by the same rule' });
    checks.push({ ok: pt2.eventArmsRoll && pt2.eventRollControl && pt2.eventRollResolves,
                  msg: 'a journey event that names a skill supplies the roll and applies its effect' });
    checks.push({ ok: pt2.moriaGivesBalin && pt2.moriaRestores, msg: 'Moria mode grants the Balin/haven it promises, and restores on the way out' });
    checks.push({ ok: pt2.alliesUnique, msg: 'a starting Band of six has six different allies' });

    // ---- RUN-2 playtest findings. GOTCHA 20: assert the OUTCOME a player sees — is the control
    // hit-testable, did the number on screen change, can the flow run twice — not the mechanism.
    const pt3 = await page.evaluate(async () => {
      const out = {};
      const op = window.promptStyled, om = window.showModal, oa = window.alertStyled,
            oc = window.confirmStyled, oal = window.alert;
      window.alertStyled = async () => {}; window.confirmStyled = async () => true; window.alert = () => {};

      const freshHero = () => {
        char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER));
        Object.assign(char, { culture: 'Bardings', calling: 'Warden', strRating: 5, strTN: 15,
          hrtRating: 4, hrtTN: 16, witRating: 3, witTN: 17, endMax: 25, endCur: 25, parry: 3,
          hopeMax: 10, hopeCur: 10, name: 'B', safeHaven: 'Lake-town',
          skills: { Travel: { rating: 2 }, Awareness: { rating: 2 } },
          profs: { Swords: 3, Bows: 2, Axes: 0, Spears: 0 } });
        saveCharacter();
      };

      // 9 — a Bout of Madness you lost must stay claimable, and Harden Will must not be a
      // dead button at exactly the threshold where it is the way out.
      freshHero();
      // Lose the prompt the way a player does: it fires on a timer, and the app is closed or
      // tapped away before it is answered. Nothing here sets boutDue by hand.
      char.shadow = 10; char.scars = 0; char._boutPrompted = false; char.boutDue = false;
      char.shadowPath = 'Path of Despair'; char.flaws = '';
      saveCharacter();
      // The bout now asks with a button list (it used to ask you to type a digit). Losing it is
      // the same player situation either way: the dialog never gets an answer.
      window.promptStyled = () => new Promise(() => {});
      window.showModal = () => new Promise(() => {});       // never answered
      await checkAutoTriggers();
      await new Promise(r => setTimeout(r, 250));           // let the bout's own timer fire
      render();
      const boutHost = document.getElementById('bout-due');
      out.boutClaimVisible = !!boutHost && boutHost.style.display !== 'none'
        && !!boutHost.querySelector('button[onclick="triggerBoutNow()"]');
      const hw = document.getElementById('harden-will-btn');
      out.hardenWillClickable = !!hw && hw.disabled === false;   // hit-testable, so its guard can speak
      // …and it clears once the Shadow is gone, rather than nagging forever.
      char.shadow = 0; saveCharacter(); await checkAutoTriggers(); render();
      out.boutClaimClears = !char.boutDue && document.getElementById('bout-due').style.display === 'none';

      // 10 — a melee weapon must not actually attack from Rearward. Assert the foe's Endurance.
      freshHero();
      char.weapons = [{ name: 'Long Sword', dmg: 5, inj: 16, load: 3, prof: 'Swords' }];
      char.stance = 'rearward';
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
      char.encounter.active = true;
      char.encounter.foes = [{ id: 'f1', name: 'Orc', endMax: 20, endCur: 20, parry: 3, armour: 1,
        might: 0, hateMax: 2, hateCur: 2, atkTN: 14, attacks: [{ name: 'sword', dice: 2, dmg: 4, inj: 14 }],
        fell: '', engaged: true, wounded: false, slain: false }];
      saveCharacter();
      window.confirmStyled = async () => false;           // decline the offered stance change
      // Force every roll that DOES happen to land, so "the foe took no damage" can only mean
      // "no attack was made" — not "the dice missed".
      const realInline0 = window._doInlineRoll;
      window._doInlineRoll = () => ({ total: 99, outcome: 'SUCCESS', icons: 0, featValue: 5, featSpecial: null, isAutoSuccess: false });
      await heroAttackFoe('f1');
      out.rearwardMeleeBlocked = char.encounter.foes[0].endCur === 20;
      window.confirmStyled = async () => true;
      // and a ranged weapon from the same stance still works
      char.weapons = [{ name: 'Bow', dmg: 4, inj: 14, load: 1, prof: 'Bows' }];
      saveCharacter();
      await heroAttackFoe('f1');
      out.rearwardRangedAllowed = char.encounter.foes[0].endCur < 20;
      window._doInlineRoll = realInline0;

      // 11 — the escape roll must be made against the foe's Parry, like every other attack,
      // not five points easier on another tab.
      freshHero();
      char.weapons = [{ name: 'Long Sword', dmg: 5, inj: 16, load: 3, prof: 'Swords' }];
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
      char.encounter.active = true;
      char.encounter.foes = [{ id: 'f1', name: 'Orc', endMax: 20, endCur: 20, parry: 5, armour: 1,
        might: 0, hateMax: 2, hateCur: 2, atkTN: 14, attacks: [{ name: 'sword', dice: 2, dmg: 4, inj: 14 }],
        fell: '', engaged: true, wounded: false, slain: false }];
      saveCharacter();
      const realInline = window._doInlineRoll; let seenTn = null;
      window._doInlineRoll = (d, f, tn) => { seenTn = tn; return realInline(d, f, tn); };
      window.showModal = async () => 'defensive';
      await flyYouFools();
      window._doInlineRoll = realInline;
      out.escapeUsesFoeParry = seenTn === (parseInt(char.strTN) || 0) + 5;
      out.escapeSetsDefensive = char.stance === 'defensive';

      // 12 — what Play writes into the Chronicle must read as prose, not markup leftovers.
      const plain = _playPlainText('You reach the <strong>steading&#39;s</strong> gate.<br>It is shut.');
      out.chronicleProse = plain === "You reach the steading's gate. It is shut."
        && plain.indexOf('&#') === -1;

      // 13 — a rank-up bought through Spend XP must appear in the Campaign Timeline.
      freshHero();
      char.advPts = 40; char.valour = 1; char.timeline = [];
      saveCharacter();
      openSpendXP('adv'); renderSpendXP();
      const valourRow = Array.from(document.querySelectorAll('#spend-xp-list > div'))
        .find(d => /Valour/.test(d.textContent) && d.querySelector('button'));
      const valourBtn = valourRow && valourRow.querySelector('button');
      out.valourRowFound = !!valourBtn && !valourBtn.disabled;
      if (valourBtn && !valourBtn.disabled) valourBtn.click();
      out.rankUpLogged = (char.timeline || []).some(t => /Valour raised to 2/.test(t.text || ''));
      if (typeof closeSpendXP === 'function') closeSpendXP();
      document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));

      // 16 — Moria's Brief phase must halve a Ranger's Hope like the core wizard does.
      freshHero();
      char.culture = 'Rangers of the North'; char.hrtRating = 6; char.hopeMax = 14; char.hopeCur = 2;
      char.moriaMode = true; char.band = { readiness: 2, dispositions: {}, allies: [] };
      char.shadow = 0; saveCharacter();
      await moriaFP('brief');
      out.moriaRangersHalved = char.hopeCur === 5;          // 2 + ceil(6/2)
      char.moriaMode = false; saveCharacter();

      // minor — the PE card must state the budget the app will actually give you.
      freshHero();
      char.striderMode = true; char.skillsBaseline = { Travel: 1 }; saveCharacter();
      renderPECard();
      out.peCardSaysSoloBudget = document.querySelector('#pe-card .pe-budget-n').textContent === String(getPEBudget())
        && getPEBudget() === 15;
      char.striderMode = false; saveCharacter();

      // minor — the Play tab must be able to ask an unlikely question.
      let bands = [];
      window.promptStyled = async () => 'Is the gate unguarded?';
      window.showModal = async (o) => { bands = (o.buttons || []).map(b => b.value); return 'doubtful'; };
      await playAsk();
      out.askOffersOdds = bands.indexOf('doubtful') >= 0 && bands.indexOf('certain') >= 0
        && bands.length >= 4;

      // minor — the vitals bar (every tab, incl. Play) must show a condition the rules have imposed.
      freshHero();
      char.endCur = 3; char.load = 10; char.fatigue = 0; char.weary = false; saveCharacter(); renderHud();
      out.playShowsAutoWeary = /Weary/.test(document.getElementById('hud-chips').innerText);

      // minor — days must pass on the road, not only in bed.
      freshHero();
      char.dayCount = 1; char.wounded = true; char.injuryDays = 9; char.firstAidUsed = true;
      char.journey = { active: true, origin: 'a', destination: 'b', totalHexes: 9, hardTerrainHexes: 0,
        currentHex: 0, season: 'Spring', region: 'wild', forcedMarch: false, mounted: false,
        roles: {}, travelFatigue: 0, daysElapsed: 0, events: [], nextEventHex: null };
      saveCharacter();
      applyMarchingTestResult(true, 1, '', true);
      out.roadAdvancesTheCalendar = (parseInt(char.dayCount) || 1) > 1
        && (parseInt(char.injuryDays) || 0) < 9 && char.firstAidUsed === false;
      char.journey = { active: false }; char.wounded = false; saveCharacter();

      // minor — the share link must carry the hero, not the play record.
      freshHero();
      char.timeline = new Array(40).fill(0).map((_, i) => ({ ts: i, type: 'x', text: 'entry ' + i }));
      char.journey = { active: true, origin: 'a', destination: 'b', totalHexes: 9, currentHex: 3,
        events: new Array(40).fill(0).map((_, i) => ({ day: i, hex: i, text: 'event ' + i })) };
      saveCharacter();
      // Give it a played hero's worth of session state, the way run 3's 6,092-char link had.
      char.saga = { started: true, premise: 'x'.repeat(400), sessions: 3, adventures: 2,
                    ended: true, endedHow: 'y'.repeat(300), step: 'haven', lastFpSession: 1 };
      char.council = { active: true, topic: 'z'.repeat(200), rolls: new Array(20).fill({ t: 1 }) };
      char.skillEndeavour = { active: true, task: 'w'.repeat(200), rolls: new Array(20).fill({ t: 1 }) };
      SKILLS.str.concat(SKILLS.hrt, SKILLS.wit).forEach(n => { char.skills[n] = { rating: 3, favoured: true }; });
      saveCharacter();
      const d = characterDelta(char);
      out.shareDropsPlayLog = d.timeline === undefined && d.journey === undefined
        && d.saga === undefined && d.council === undefined && d.skillEndeavour === undefined
        && d.name === 'B' && d.culture === 'Bardings'
        && typeof d._sk === 'string' && d.skills === undefined;   // skills travel as one compact string
      // Under the gate a QR can actually carry — the whole point of trimming it.
      out.shareLinkLen = encodeShare(d).length;
      out.shareLinkShort = out.shareLinkLen < 1200;
      // …and the hero survives the round trip: the compact skill string must come back as skills.
      const back = migrateCharacter(decodeShare(encodeShare(d)));
      out.shareRoundTrips = back.name === 'B' && back.culture === 'Bardings'
        && back.skills['Awe'] && back.skills['Awe'].rating === 3 && back.skills['Awe'].favoured === true;
      char.journey = { active: false }; char.timeline = []; saveCharacter();

      // 16b — the Moria Revelation must offer the Eye reset in the dialog, as Strider's does,
      // rather than telling the player to go and find a button.
      freshHero();
      char.moriaMode = true; char.eyeAwareness = 12; saveCharacter();
      let revButtons = [];
      window.showModal = async (o) => { revButtons = (o.buttons || []).map(b => b.label); return 'reset'; };
      await rollMoriaRevelation('dire');
      out.moriaRevelationResets = revButtons.some(l => /reset the Eye/i.test(l))
        && (parseInt(char.eyeAwareness) || 0) < 12;
      char.moriaMode = false; saveCharacter();

      // minor — the Play loop must open a Chronicle scene at a break, not pile a campaign
      // into one undifferentiated scene.
      freshHero();
      char.striderMode = true; saveCharacter(); refreshStriderUI();
      const scenesBefore = (journal.scenes || []).length;
      window.promptStyled = async () => 'the ruined watchtower';
      window.showModal = async () => 4;
      await playSetOut();
      out.playOpensScene = (journal.scenes || []).length > scenesBefore
        && /watchtower/i.test((journalActiveScene() || {}).title || '');
      char.journey = { active: false }; char.striderMode = false; saveCharacter(); refreshStriderUI();

      // minor — a name that ends in a quote takes a bare apostrophe.
      // A name in quotes keeps its 's — the earlier version treated the closing quote as a
      // terminal s and produced `Duinhir 'Eaglenose'’`.
      out.possessiveHandlesQuote = possessive("Duinhir 'Eaglenose'") === "Duinhir 'Eaglenose'\u2019s"
        && possessive('Beran') === 'Beran\u2019s'
        && possessive('Elros') === 'Elros\u2019';

      window.promptStyled = op; window.showModal = om; window.alertStyled = oa;
      window.confirmStyled = oc; window.alert = oal;
      return out;
    });
    checks.push({ ok: pt3.boutClaimVisible && pt3.hardenWillClickable && pt3.boutClaimClears,
                  msg: `an unanswered Bout of Madness stays claimable, and Harden Will can still be pressed (visible=${pt3.boutClaimVisible} clickable=${pt3.hardenWillClickable} clears=${pt3.boutClaimClears})` });
    checks.push({ ok: pt3.rearwardMeleeBlocked && pt3.rearwardRangedAllowed,
                  msg: 'a melee weapon cannot attack from Rearward, a ranged one still can' });
    checks.push({ ok: pt3.escapeUsesFoeParry && pt3.escapeSetsDefensive,
                  msg: '"Fly, You Fools!" rolls the escape against the foe\'s Parry, in place' });
    checks.push({ ok: pt3.chronicleProse, msg: 'the Play tab writes plain prose into the Chronicle' });
    checks.push({ ok: pt3.valourRowFound && pt3.rankUpLogged, msg: 'a rank-up bought with Spend XP reaches the Campaign Timeline' });
    checks.push({ ok: pt3.moriaRangersHalved, msg: 'a Moria Fellowship Phase halves a Ranger\'s Hope recovery' });
    checks.push({ ok: pt3.peCardSaysSoloBudget, msg: 'the Previous Experience card states the budget solo play grants' });
    checks.push({ ok: pt3.askOffersOdds, msg: 'the Play tab can set the Telling Table odds, not only Middling' });
    checks.push({ ok: pt3.playShowsAutoWeary, msg: 'the Play vitals show an auto-applied condition' });
    checks.push({ ok: pt3.roadAdvancesTheCalendar, msg: 'days spent travelling advance the day count and injury days' });
    checks.push({ ok: pt3.shareDropsPlayLog && pt3.shareLinkShort && pt3.shareRoundTrips,
                  msg: `a played hero's share link carries the hero alone, fits the QR gate (${pt3.shareLinkLen} chars) and round-trips (drop=${pt3.shareDropsPlayLog} trip=${pt3.shareRoundTrips})` });
    checks.push({ ok: pt3.possessiveHandlesQuote, msg: 'a possessive on a name ending in a quote reads correctly' });
    checks.push({ ok: pt3.moriaRevelationResets, msg: 'the Moria Revelation offers the Eye reset in the dialog' });
    checks.push({ ok: pt3.playOpensScene, msg: 'the Play loop opens a new Chronicle scene at a break' });

    // ---- RUN-3 playtest findings. GOTCHA 23: three of the worst were one earlier fix applied to
    // one branch of two, so these assert BOTH branches wherever a pair exists.
    const pt4 = await page.evaluate(async () => {
      const out = {};
      const op = window.promptStyled, om = window.showModal, oa = window.alertStyled,
            oc = window.confirmStyled, oal = window.alert;
      window.alertStyled = async () => {}; window.confirmStyled = async () => true; window.alert = () => {};
      // Never leave a real modal open mid-run: an unanswered dialog from an incidental roll used
      // to block the Fortune offer these checks are looking for.
      window.showModal = async () => null;

      const hero = () => {
        char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER));
        Object.assign(char, { culture: 'Bardings', calling: 'Warden', strRating: 5, strTN: 15,
          hrtRating: 4, hrtTN: 16, witRating: 3, witTN: 17, endMax: 25, endCur: 25, parry: 3,
          hopeMax: 10, hopeCur: 10, name: 'B', safeHaven: 'Lake-town',
          skills: { Travel: { rating: 2 }, Awareness: { rating: 2 }, Healing: { rating: 2 } },
          profs: { Swords: 3, Bows: 2, Axes: 0, Spears: 0 } });
        char.striderMode = true;
        saveCharacter(); refreshStriderUI();
        char.saga = Object.assign(sagaState(), { started: true, premise: 'p' });
      };
      const labels = () => _playChoices().map(c => c.label).join(' | ');

      // 16 — a Rune on an INLINE roll offers the Fortune table. FIRST, before any other beat
      // here can leave a dialog open: an unanswered dialog holds the one-at-a-time guard.
      // An earlier block can also leave one open across the evaluate boundary — answer it the
      // way a player would, by pressing a button, rather than waiting on it forever.
      for (let i = 0; i < 12; i++) {
        const openBtns = document.querySelectorAll('.menu-overlay.show button');
        if (!openBtns.length) break;
        openBtns.forEach(b => { try { b.click(); } catch (e) {} });
        await new Promise(r => setTimeout(r, 120));
      }
      hero();
      let fortuneOffered = false;
      window.showModal = async (o) => { fortuneOffered = /Fortune/i.test(String(o.title) + ' ' + String(o.message)); return null; };
      _soloEyeFromRoll({ featSpecial: 'rune', featValue: 11, total: 20, outcome: 'SUCCESS', icons: 0 });
      for (let i = 0; i < 30 && !fortuneOffered; i++) await new Promise(r => setTimeout(r, 120));
      out.fortuneOfferedInline = fortuneOffered;
      out.fortuneDbg = `open=${document.querySelectorAll('.menu-overlay.show').length} solo=${isSolo()}`;
      window.showModal = async () => null;

      // 1 — BOTH legs of the journey must stop for an event. The road home had none.
      hero();
      const legHasEvent = (step) => {
        sagaState().step = step;
        char.journey = { active: true, origin: 'a', destination: 'b', totalHexes: 9, currentHex: 4,
          season: 'Spring', region: 'Wild', forcedMarch: false, mounted: false, roles: {},
          travelFatigue: 0, daysElapsed: 4, events: [], nextEventHex: 4, pendingEventRoll: null };
        saveCharacter();
        return /Something happens on the road/.test(labels());
      };
      out.eventsOutbound = legHasEvent('journey');
      out.eventsHomeward = legHasEvent('home');
      // …and reaching home ends the journey rather than leaving it live forever.
      sagaState().step = 'home';
      char.journey.currentHex = char.journey.totalHexes; char.journey.nextEventHex = null;
      saveCharacter();
      await playArriveHome();
      out.homeEndsJourney = !char.journey.active && sagaState().step === 'fellowship';

      // 17 — the event Play narrates must read as prose, not a welded run-on with entities.
      hero();
      sagaState().step = 'journey';
      char.journey = { active: true, origin: 'a', destination: 'b', totalHexes: 9, currentHex: 4,
        season: 'Spring', region: 'Wild', forcedMarch: false, mounted: false, roles: {},
        travelFatigue: 0, daysElapsed: 4, events: [], nextEventHex: 4, pendingEventRoll: null };
      saveCharacter();
      playClearFeed();
      const realInlineE = window._doInlineRoll;
      window._doInlineRoll = (d, f, tn) => (tn === null)
        ? { total: 5, outcome: 'SUCCESS', icons: 0, featValue: 5, featSpecial: null, featLabel: '5', isAutoSuccess: false }
        : realInlineE(d, f, tn);
      await playEvent();
      window._doInlineRoll = realInlineE;
      const evText = _playFeed.map(f => f.text).join(' ');
      const raw = (char.journey.events || [])[0] || { text: '' };
      // The event reaches the feed as ONE card with its parts apart (name / what happens / stakes /
      // what to roll) — not a run-on of rule text, dice and sub-table numbers — and no entity survives.
      renderPlay();
      const card = document.querySelector('#play-body .jev');
      out.eventProse = !!(raw.ev && card) && evText.indexOf('&#') === -1
        && card.querySelector('.jev-name').textContent.trim().endsWith(raw.ev.name)
        && !/Sub-event roll|Feat \d|Land\)/.test(card.textContent)
        && (!raw.ev.detail || !!card.querySelector('.jev-what'));

      // 2 — a live journey is visible from the haven and never silently overwritten.
      hero();
      sagaState().step = 'haven';
      char.journey = { active: true, origin: 'a', destination: 'the watchtower', totalHexes: 8,
        currentHex: 0, season: 'Spring', region: 'Border', forcedMarch: true, mounted: true,
        mountVigour: 4, roles: {}, travelFatigue: 0, daysElapsed: 0, events: [], nextEventHex: null };
      saveCharacter();
      out.havenSeesJourney = /Back to the road/.test(labels());
      let warned = false;
      window.showModal = async (o) => {
        warned = warned || /already on the road/i.test(String(o.title || '') + String(o.message || ''));
        return null;                                                     // player cancels
      };
      window.promptStyled = async () => 'somewhere else';
      await playSetOut();
      out.setOutAsksFirst = warned && char.journey.destination === 'the watchtower'
        && char.journey.totalHexes === 8 && char.journey.forcedMarch === true;

      // 3 — cancelling "Apply to…" must not destroy the Reward you were owed.
      hero();
      char.pendingRewards = 1; char.weapons = [{ name: 'Long Sword', dmg: 5, inj: 16, load: 3, prof: 'Swords' }];
      saveCharacter();
      pickNewReward('Keen');                 // opens the apply-to dialog
      cancelApplyReward();                   // …and the player backs out
      out.rewardSurvivesCancel = (parseInt(char.pendingRewards) || 0) === 1
        && (char.rewardsList || []).length === 0;
      renderOwedPicks();
      out.rewardClaimVisible = /openNewReward\(\)/.test(document.getElementById('owed-picks').innerHTML);

      // 4 — the worst wound must do something, and have a way out.
      hero();
      const realWS = window.rollWoundSeverity;
      window.rollWoundSeverity = () => ({ label: 'Grievous Injury 👁', detail: 'Unconscious & Dying (as if Wounded twice)', days: 0, kind: 'grievous' });
      await _applyWoundFromFail();
      window.rollWoundSeverity = realWS;
      out.grievousIsDying = (parseInt(char.endCur) || 0) === 0 && char.injuryKind === 'grievous';
      refreshFirstAidRow();
      out.woundRowShown = document.getElementById('first-aid-row').style.display !== 'none';
      char.injuryKind = 'moderate'; char.wounded = true; char.endCur = 10; saveCharacter();
      await takeProlongedRest();
      out.moderateHealsOnRest = !char.wounded;

      // 5 — the Bout offers buttons and says what happened; no silent Shadow wipe.
      hero();
      char.shadow = 10; char.scars = 0; char.shadowPath = 'Path of Despair'; char.flaws = '';
      char._boutPrompted = false; char.boutDue = false; saveCharacter();
      let boutButtons = [];
      window.showModal = async (o) => { boutButtons = (o.buttons || []).map(b => b.label); return boutButtons[0]; };
      let said = '';
      window.alert = (m) => { said += String(m); };
      await checkAutoTriggers();
      // The bout fires on a timer: wait for its outcome (up to 2s) rather than a fixed 250ms,
      // which flaked under load (GOTCHA 22 — a probe must not depend on timing luck either).
      for (let i = 0; i < 40 && !said; i++) await new Promise(r => setTimeout(r, 50));
      out.boutOffersButtons = boutButtons.length >= 2 && FLAWS_BY_PATH['Path of Despair'].indexOf(boutButtons[0]) >= 0;
      out.boutTookFlaw = String(char.flaws).indexOf(boutButtons[0]) >= 0 && (parseInt(char.shadow) || 0) === 0;
      out.boutSaidSo = /Flaw|bout passes/i.test(said);
      window.alert = () => {};

      // 6 — a Foolish Disaster stays on screen.
      hero();
      char.skillEndeavour = { active: true, task: 'dig it out', resistance: 6, timeLimit: 4,
        riskLevel: 'foolish', attemptsUsed: 1, successesScored: 0, rolls: [], outcome: null };
      saveCharacter();
      finalizeSkillEndeavour('disaster');
      render();                              // the line that used to hide it
      out.disasterStaysVisible = document.getElementById('se-active-card').style.display !== 'none'
        && /Disaster/i.test(document.getElementById('se-end-message').innerHTML);

      // 7 — Valour is capped against itself.
      hero();
      char.fpModeActive = true; char.fpSpend = { skills: {}, profs: {}, valour: 1, wisdom: 0 };
      saveCharacter();
      out.valourCapped = !!fpSpendBlocker('valour', 'Valour');

      // 8 — the Rearward escape actually disengages the foes.
      hero();
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
      char.encounter.active = true;
      char.encounter.foes = [{ id: 'f1', name: 'Orc', endMax: 12, endCur: 12, parry: 3, armour: 1,
        might: 0, hateMax: 2, hateCur: 2, atkTN: 14, attacks: [{ name: 'sword', dice: 2, dmg: 4, inj: 14 }],
        fell: '', engaged: true, wounded: false, slain: false }];
      saveCharacter();
      window.showModal = async () => 'rearward';
      await flyYouFools();
      out.rearwardArms = char.flyPending === true && char.stance === 'rearward';
      // Playtest 4 M11: falling back IS the round's action — no slipping away in the same turn.
      let sameRound = null;
      window.showModal = async (o) => { sameRound = (o.buttons || []).some(b => /slip away/i.test(b.label)); return null; };
      await flyYouFools();
      out.noSlipSameRound = sameRound !== true && char.encounter.turn !== 'hero';
      char.encounter.round = (parseInt(char.encounter.round) || 1) + 1; char.encounter.turn = 'hero';   // the foes have had their turn
      let slipOffered = false;
      window.showModal = async (o) => {
        slipOffered = (o.buttons || []).some(b => /slip away/i.test(b.label));
        return 'slip';
      };
      await flyYouFools();
      out.rearwardEscapes = slipOffered && !(char.encounter.foes || []).length && !char.flyPending;   // away = the encounter is over

      // 9 — Opening Volley changes the ranged TN it prints.
      hero();
      char.shieldTotal = 3; char.parry = 14; char.openingVolley = true; char.stance = 'open';
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
      char.encounter.active = true;
      char.encounter.foes = [{ id: 'a1', name: 'Archer', endMax: 12, endCur: 12, parry: 3, armour: 1,
        might: 0, hateMax: 2, hateCur: 2, atkTN: 14,
        attacks: [{ name: 'Black bow', dice: 2, dmg: 4, inj: 14 }, { name: 'Short sword', dice: 2, dmg: 4, inj: 14 }],
        fell: '', engaged: true, wounded: false, slain: false }];
      saveCharacter();
      const realInline2 = window._doInlineRoll; const tns = [];
      window._doInlineRoll = (d, f, tn) => { tns.push(tn); return { total: 1, outcome: 'FAIL', icons: 0, featValue: 2, featSpecial: null }; };
      await foeAttackHero('a1', 0);          // ranged — volley applies
      await foeAttackHero('a1', 1);          // melee — it does not
      window._doInlineRoll = realInline2;
      out.volleyApplies = tns[0] === 14 + 3 + 3 && tns[1] === 14 + 3;

      // 10 — Pierce is reachable in the Encounter.
      hero();
      char.weapons = [{ name: 'Bow', dmg: 4, inj: 14, load: 1, prof: 'Bows' }];
      char.stance = 'rearward'; char.flyPending = false;   // a bow shoots only from Rearward (Core Rules pp.96–97)
      char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
      char.encounter.active = true;
      char.encounter.foes = [{ id: 'p1', name: 'Orc', endMax: 30, endCur: 30, parry: 3, armour: 1,
        might: 0, hateMax: 2, hateCur: 2, atkTN: 14, attacks: [{ name: 'sword', dice: 2, dmg: 4, inj: 14 }],
        fell: '', engaged: true, wounded: false, slain: false }];
      saveCharacter();
      const realInline3 = window._doInlineRoll;
      window._doInlineRoll = () => ({ total: 40, outcome: 'SUCCESS', icons: 2, featValue: 8, featSpecial: null });
      await heroAttackFoe('p1');
      window._doInlineRoll = realInline3;
      renderEncounter();
      out.pierceOffered = /encSpecial\('p1','pierce'\)/.test(document.getElementById('encounter-card').innerHTML);
      const featBefore = (_encPierceState['p1'] || {}).feat;
      encPierce('p1');
      out.pierceApplies = featBefore === 8 && !(_encPierceState['p1'] || {}).canPierce
        && /Pierce/.test(_encResults['p1'] || '');

      // 11 — undertakings survive a close (they are persisted on every toggle).
      hero();
      char.fpWizardState = null; saveCharacter();
      openFPWizard();
      fpState.phaseType = 'ordinary';
      fpToggleUndertaking('ponder-maps');
      // Assert what SURVIVES — read the saved slot back, the way a reload does. In memory
      // `fpState` and `char.fpWizardState` can be the same object, so an in-memory check passes
      // even when nothing was ever written.
      const savedFp = JSON.parse(localStorage.getItem('tor2e-char-' + activeCharId) || '{}');
      out.undertakingPersisted = ((savedFp.fpWizardState || {}).selectedUndertakings || []).indexOf('ponder-maps') >= 0;
      fpClose();

      // 13 — Play notices a retired hero.
      hero();
      char.retired = true; char.retiredReason = 'Sailed for Valinor (Shadow)';
      saveCharacter();
      out.playNoticesRetired = !/Something attacks/.test(labels()) && /left the story|Play someone else/i.test(labels());
      char.retired = false; saveCharacter();

      // Eye Awareness stops at the Hunt threshold instead of running to 106.
      hero();
      char.huntRegion = 'wild'; char.huntMod = 0; char.eyeAwareness = 0; saveCharacter();
      window.showModal = async () => null;
      for (let i = 0; i < 40; i++) raiseEye(1);
      await new Promise(r => setTimeout(r, 400));
      out.eyeCapped = (parseInt(char.eyeAwareness) || 0) === huntThreshold();

      // Applying a Culture must leave a NUMBER in the Age field, not the culture's range —
      // assert the field a player reads, not the helper.
      hero();
      char.culture = ''; char.age = ''; saveCharacter();
      document.getElementById('culture-pick').value = 'Bardings';
      document.getElementById('attr-set').value = '0';
      await applyCulture();
      out.ageIsNumber = !isNaN(parseInt(char.age)) && !/[–-]/.test(String(char.age))
        && parseInt(char.age) > 0;
      out.ageSeen = String(char.age);

      // An unnamed hero is named by what it is, everywhere.
      out.heroLabelled = heroLabel({ name: '', culture: 'Bardings', calling: 'Warden' }) === 'Bardings Warden'
        && heroLabel({ name: 'Beran' }) === 'Beran' && heroLabel({}) === 'Unnamed hero';

      window.promptStyled = op; window.showModal = om; window.alertStyled = oa;
      window.confirmStyled = oc; window.alert = oal;
      return out;
    });
    checks.push({ ok: pt4.eventsOutbound && pt4.eventsHomeward && pt4.homeEndsJourney,
                  msg: 'BOTH legs of a journey stop for a Journey Event, and reaching home ends the journey' });
    checks.push({ ok: pt4.eventProse, msg: 'a journey event reaches the Play feed as one tidy card (name, what happens, stakes, roll), not a run-on' });
    checks.push({ ok: pt4.havenSeesJourney && pt4.setOutAsksFirst,
                  msg: 'Play sees a journey started elsewhere and never overwrites one silently' });
    checks.push({ ok: pt4.rewardSurvivesCancel && pt4.rewardClaimVisible,
                  msg: 'cancelling "Apply to…" leaves the Reward still owed' });
    checks.push({ ok: pt4.grievousIsDying && pt4.woundRowShown && pt4.moderateHealsOnRest,
                  msg: 'a Grievous wound applies its effect, and every wound has a way out' });
    checks.push({ ok: pt4.boutOffersButtons && pt4.boutTookFlaw && pt4.boutSaidSo,
                  msg: 'the Bout of Madness picks a Flaw from buttons and reports the outcome' });
    checks.push({ ok: pt4.disasterStaysVisible, msg: 'a Foolish endeavour\'s Disaster stays on screen' });
    checks.push({ ok: pt4.valourCapped, msg: 'a second Valour rank in one Fellowship Phase is refused' });
    checks.push({ ok: pt4.noSlipSameRound === true, msg: 'falling back ends your turn, and Slip away waits for the next round' });
    checks.push({ ok: pt4.rearwardArms && pt4.rearwardEscapes,
                  msg: 'the Rearward escape exists and disengages the foes' });
    checks.push({ ok: pt4.volleyApplies, msg: 'Opening Volley doubles the shield Parry against a ranged attack only' });
    checks.push({ ok: pt4.pierceOffered && pt4.pierceApplies, msg: 'Pierce can be used against an Encounter foe' });
    checks.push({ ok: pt4.undertakingPersisted, msg: 'a Fellowship Phase undertaking survives closing the wizard' });
    checks.push({ ok: pt4.playNoticesRetired, msg: '▶ Play notices a retired hero' });
    checks.push({ ok: pt4.fortuneOfferedInline, msg: 'a Rune on an inline roll offers the Fortune table' });
    checks.push({ ok: pt4.eyeCapped, msg: 'Eye Awareness stops at the Hunt threshold' });
    checks.push({ ok: pt4.ageIsNumber, msg: `applying a Culture writes an age, not its range (got "${pt4.ageSeen}")` });
    checks.push({ ok: pt4.heroLabelled, msg: 'an unnamed hero is named by what it is' });

    // 14 — the printed sheet must carry the CHARACTER, not whatever tabs exist. Emulate print
    // media and read what is actually visible, rather than trusting the stylesheet's list.
    await page.emulateMedia({ media: 'print' });
    const printed = await page.evaluate(() => {
      const vis = id => {
        const el = document.getElementById(id);
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return getComputedStyle(el).display !== 'none' && r.width > 0 && r.height > 0;
      };
      return { play: vis('panel-play'), gm: vis('panel-gm'), dice: vis('panel-dice'),
               character: vis('panel-character'), combat: vis('panel-combat') };
    });
    await page.emulateMedia({ media: null });
    checks.push({
      ok: !printed.play && !printed.gm && !printed.dice && printed.character && printed.combat,
      msg: `the printed sheet is the character, not every tab (play=${printed.play} gm=${printed.gm} char=${printed.character})`
    });

    // A deleted hero stays deleted: the cloud copy is tombstoned, and sign-in does not restore it.
    // The harness blocks the Firebase SDK, so the cloud is a stub that records writes and serves reads.
    const del = await page.evaluate(async () => {
      const saved = { enabled: Sync.enabled, uid: Sync.uid, db: Sync.db, confirm: window.confirmStyled, toast: window.showToast };
      const store = {};
      Sync.enabled = true; Sync.uid = 'u1'; Sync._migrated = true;
      Sync.db = { ref: path => ({
        set: v => { store[path] = v; return Promise.resolve(); },
        orderByChild: () => ({ equalTo: () => ({ once: () => Promise.resolve({ val: () => {
          const out = {}; Object.keys(store).forEach(k => { out[k.replace('characters/', '')] = store[k]; }); return out; } }) }) })
      }) };
      window.confirmStyled = async () => true; window.showToast = () => {};
      // two heroes on this device, both already in the cloud
      const r = loadRoster();
      ['hdel', 'hkeep'].forEach(id => { const c = JSON.parse(JSON.stringify(DEFAULT_CHARACTER)); c.name = id;
        localStorage.setItem(CHAR_PREFIX + id, JSON.stringify(c)); r.list.push({ id, name: id });
        store['characters/' + id] = { owner: 'u1', name: id, data: c }; });
      saveRoster(r);
      await deleteCharacter('hdel');
      const tomb = !!(store['characters/hdel'] && store['characters/hdel'].data && store['characters/hdel'].data._deleted);
      // another device's hero, never seen here, must still restore — the fix may not break real restores
      const other = JSON.parse(JSON.stringify(DEFAULT_CHARACTER)); other.name = 'hother';
      store['characters/hother'] = { owner: 'u1', name: 'hother', data: other };
      Sync._syncDown(); await new Promise(res => setTimeout(res, 50));
      const ids = loadRoster().list.map(e => e.id);
      const out = { tomb, gone: !ids.includes('hdel') && !localStorage.getItem(CHAR_PREFIX + 'hdel'), restored: ids.includes('hother') };
      // tidy up
      const r2 = loadRoster(); r2.list = r2.list.filter(e => !['hkeep', 'hother'].includes(e.id)); saveRoster(r2);
      ['hkeep', 'hother'].forEach(id => localStorage.removeItem(CHAR_PREFIX + id));
      Object.assign(Sync, { enabled: saved.enabled, uid: saved.uid, db: saved.db }); window.confirmStyled = saved.confirm; window.showToast = saved.toast;
      return out;
    });
    checks.push({ ok: del.tomb && del.gone && del.restored, msg: `a deleted hero is tombstoned in the cloud and not restored on sign-in; other heroes still restore (${JSON.stringify(del)})` });

    checks.push({ ok: errors.length === 0, msg: `0 page errors (got ${errors.length})` });
    await context.close();
    return { checks };
  }
};
