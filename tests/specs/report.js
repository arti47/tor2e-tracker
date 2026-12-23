// report — "Make a problem report" and "Record my taps" (2026-12-23). Each check does what a player
// does (taps the button, types, saves, copies) and reads what comes out (GOTCHA 20), and each was
// proven to fail with its fix reverted.
const fs = require('fs');
const os = require('os');
const path = require('path');

module.exports = {
  name: 'report',
  async run({ browser, baseUrl, newPage }) {
    const checks = [];
    const { context, page, errors } = await newPage(browser, baseUrl + '/character-tracker.html');
    await page.setViewportSize({ width: 390, height: 844 });
    try { await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseUrl }); } catch (e) {}
    const safe = fn => page.evaluate(async src => { try { return await (new Function('return (async()=>{' + src + '})()'))(); } catch (e) { return { err: String(e && e.message || e) }; } }, fn);
    const closeAll = () => safe(`document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show')); return 1;`);
    // As a player: open the Menu, open the Danger zone, tap the switch.
    const flipSwitch = async () => {
      await safe(`if (!document.getElementById('menu-overlay').classList.contains('show')) toggleMenu(); const d = [...document.querySelectorAll('#menu-overlay details')].find(x => /Danger zone/.test(x.textContent)); if (d) d.open = true; return 1;`);
      await page.waitForTimeout(350);
      await page.getByRole('switch', { name: /Record my taps/ }).click({ timeout: 5000 });
      await page.waitForTimeout(150);
      await closeAll();
    };

    // Another hero on the device, then the hero we play, with a story, rolls and an account-like key.
    await safe(`
      loadPregen(1); char.injury = 'OTHER-HERO-PRIVATE-NOTE'; saveCharacter();
      loadPregen(3); document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show'));
      char.campaignId = 'CAMPAIGN-ID-123'; char.journey.secretThing = { uid: 'USER-UID-999', keep: 'kept' };
      ensureActiveScene(); pushBlock('prose', 'note', 'I set out at dawn.', 'manual');
      for (let i = 0; i < 45; i++) _doInlineRoll(2, 'normal', 14, 'Test roll ' + i);
      saveCharacter(); render(); return 1;`);

    // ---- Where it is: in the Menu, beside the erase button; nothing on the play screen ----
    const place = await safe(`
      toggleMenu();
      const reset = [...document.querySelectorAll('#menu-overlay button')].find(b => /Reset this hero to blank/.test(b.textContent));
      const next = reset && reset.nextElementSibling;
      const sw = document.getElementById('taplog-btn');
      const note = [...reset.parentNode.querySelectorAll('p')].map(p => p.textContent).join(' ');
      const onPlay = [...document.querySelectorAll('#panel-play button')].some(b => /problem report|record my taps/i.test(b.textContent));
      toggleMenu();
      return { next: next && next.textContent.trim(), sw: sw && sw.textContent.replace(/\\s+/g, ' ').trim(), role: sw && sw.getAttribute('role'),
        note: /Nothing is ever sent anywhere/.test(note), onPlay };`);
    checks.push({ ok: !place.err && place.next === 'Make a problem report' && /^Record my taps\s*Off$/.test(place.sw) && place.role === 'switch' && place.note && !place.onPlay,
      msg: `Make a problem report sits beside the erase button, with a Record my taps switch (Off) and a "nothing is sent" note; nothing is added to the play screen (${JSON.stringify(place)})` });

    // ---- Off until switched on: nothing at all is recorded ----
    const off = await safe(`
      localStorage.removeItem('tor2e-taplog'); localStorage.removeItem('tor2e-taplog-on');
      document.querySelector('.bn-item[data-group="hero"]').click(); document.querySelector('.bn-item[data-group="play"]').click();
      showToast('a note'); window.dispatchEvent(new ErrorEvent('error', { message: 'boom-off' }));
      await new Promise(r => setTimeout(r, 500));
      return { n: taplogRead().length, dot: document.body.classList.contains('taplog-on') };`);
    checks.push({ ok: !off.err && off.n === 0 && !off.dot, msg: `Record my taps is off until switched on, and records nothing while off (${JSON.stringify(off)})` });

    // ---- On: a red dot, taps, screens, messages and errors — never what was typed ----
    await flipSwitch();
    const on = await safe(`
      const mb = document.querySelector('.menu-btn[data-bot="menu-open"]');
      const dot = getComputedStyle(mb, '::after').content;
      document.querySelector('.bn-item[data-group="hero"]').click(); document.querySelector('.bn-item[data-group="play"]').click();
      showToast('a recorded note'); window.dispatchEvent(new ErrorEvent('error', { message: 'boom-on' }));
      const box = document.createElement('textarea'); box.setAttribute('aria-label', 'A test box'); document.body.appendChild(box);
      box.focus(); box.value = 'SECRET-TYPED-WORDS'; box.dispatchEvent(new Event('input', { bubbles: true })); box.blur(); box.remove();
      await new Promise(r => setTimeout(r, 600));
      const l = taplogRead(), all = JSON.stringify(l);
      return { state: document.getElementById('taplog-state').textContent, checked: document.getElementById('taplog-btn').getAttribute('aria-checked'),
        dot: dot && dot !== 'none', tap: l.some(e => e.k === 'tap' && /Hero/.test(e.x)), screen: l.some(e => e.k === 'screen'),
        msg: l.some(e => e.k === 'message' && /a recorded note/.test(e.x)), error: l.some(e => e.k === 'error' && /boom-on/.test(e.x)),
        box: l.some(e => e.k === 'box'), typed: /SECRET-TYPED-WORDS/.test(all) };`);
    checks.push({ ok: !on.err && on.state === 'On' && on.checked === 'true' && on.dot && on.tap && on.screen && on.msg && on.error && on.box && !on.typed,
      msg: `Switched on: a red dot shows it, taps/screens/messages/errors are kept, a box is noted as opened but its words never (${JSON.stringify(on)})` });

    // ---- Off again: what was recorded is kept, nothing new is added, the dot goes ----
    await flipSwitch();
    const off2 = await safe(`
      const before = taplogRead().length;
      document.querySelector('.bn-item[data-group="hero"]').click(); document.querySelector('.bn-item[data-group="play"]').click();
      await new Promise(r => setTimeout(r, 500));
      return { before, after: taplogRead().length, dot: document.body.classList.contains('taplog-on'), state: document.getElementById('taplog-state').textContent };`);
    checks.push({ ok: !off2.err && off2.before > 3 && off2.after === off2.before && !off2.dot && off2.state === 'Off',
      msg: `Switched off again: what was recorded stays, nothing new is added, the dot goes (${JSON.stringify(off2)})` });

    // ---- Save as a file, as a player: Menu → Make a problem report → type → Next → Save as a file ----
    const makeReport = async (typed) => {
      await safe(`toggleMenu(); const d = [...document.querySelectorAll('#menu-overlay details')].find(x => /Danger zone/.test(x.textContent)); if (d) d.open = true; return 1;`);
      await page.getByRole('button', { name: /^Make a problem report$/ }).click();
      await page.waitForSelector('#styled-modal-input', { state: 'visible' });
      await page.fill('#styled-modal-input', typed);
      await page.getByRole('button', { name: /^Next$/ }).click();
      await page.getByRole('button', { name: /^Save as a file$/ }).waitFor({ timeout: 5000 });
    };
    let fileText = '', fileName = '';
    try {
      await makeReport('MY-PROBLEM-WORDS');
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.getByRole('button', { name: /^Save as a file$/ }).click()]);
      fileName = dl.suggestedFilename();
      const p = path.join(os.tmpdir(), 'tor2e-report-' + Date.now() + '.txt'); await dl.saveAs(p); fileText = fs.readFileSync(p, 'utf8'); fs.unlinkSync(p);
    } catch (e) { fileText = 'ERR ' + e.message; }
    await closeAll();
    const heads = [...fileText.matchAll(/=+ (\d+)\. /g)].map(m => +m[1]);
    const file = {
      name: fileName, order: heads.join(','), typed: /1\. WHAT THE PLAYER TYPED =+\nMY-PROBLEM-WORDS/.test(fileText),
      sections: ['APP AND DEVICE', 'THE STORY SCREEN NOW', 'CHARACTERS NOW', 'THE GAME NOW', 'THE WHOLE STORY', 'EVERY ROLL', 'SCREENS AND TAPS', 'RAW SAVE'].every(s => fileText.includes(s)),
      story: /YOU WROTE\] I set out at dawn\./.test(fileText), taps: /tap · Hero/.test(fileText), keptRolls: /Dice rolls kept: 45/.test(fileText),
      others: /Other saved heroes on this device \(names only\): Regin/.test(fileText), otherPrivate: /OTHER-HERO-PRIVATE-NOTE/.test(fileText),
      secrets: /CAMPAIGN-ID-123|USER-UID-999/.test(fileText), keptNonSecret: /"keep":"kept"/.test(fileText), typedSecret: /SECRET-TYPED-WORDS/.test(fileText)
    };
    checks.push({ ok: /^tor2e-report-.+\.txt$/.test(file.name) && file.order === '1,2,3,4,5,6,7,8,9,10,11' && file.typed && file.sections && file.story && file.taps && file.keptRolls && file.others && !file.otherPrivate && !file.secrets && file.keptNonSecret && !file.typedSecret,
      msg: `Save as a file writes a plain-text report: the 11 sections in order, my words first, the story, every roll kept (45, more than the old 30), the taps; other heroes by name only; no account keys; nothing typed while recording (${JSON.stringify(file)})` });

    // ---- Copy it all ----
    let copied = '';
    try {
      await makeReport('COPY-WORDS');
      await page.getByRole('button', { name: /^Copy it all$/ }).click();
      await page.waitForTimeout(400);
      copied = await page.evaluate(() => navigator.clipboard.readText());
    } catch (e) { copied = 'ERR ' + e.message; }
    await closeAll();
    checks.push({ ok: /PROBLEM REPORT/.test(copied) && /COPY-WORDS/.test(copied) && /RAW SAVE/.test(copied), msg: `Copy it all puts the whole report on the clipboard (${copied.slice(0, 60).replace(/\n/g, ' ')}…)` });

    // ---- A copy that fails: it says so, keeps my words, and offers the file ----
    const fail = {};
    try {
      await safe(`window._rpRealClip = navigator.clipboard.writeText; navigator.clipboard.writeText = () => Promise.reject(new Error('no')); window._rpRealExec = document.execCommand; document.execCommand = () => false; return 1;`);
      await makeReport('FAIL-WORDS');
      await page.getByRole('button', { name: /^Copy it all$/ }).click();
      await page.waitForTimeout(400);
      Object.assign(fail, await safe(`return { said: /Copying didn.t work/.test(document.getElementById('styled-modal-overlay').textContent), open: document.getElementById('styled-modal-overlay').classList.contains('show'), kept: /FAIL-WORDS/.test(window._lastProblemReport || '') };`));
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.getByRole('button', { name: /^Save as a file$/ }).click()]);
      const p = path.join(os.tmpdir(), 'tor2e-report-fail-' + Date.now() + '.txt'); await dl.saveAs(p); fail.file = /FAIL-WORDS/.test(fs.readFileSync(p, 'utf8')); fs.unlinkSync(p);
    } catch (e) { fail.e = e.message; }
    await safe(`navigator.clipboard.writeText = window._rpRealClip; document.execCommand = window._rpRealExec; return 1;`);
    await closeAll();
    checks.push({ ok: fail.said && fail.open && fail.kept && fail.file, msg: `A copy that fails says so, keeps my words and offers Save as a file, which works (${JSON.stringify(fail)})` });

    // ---- With recording off and nothing recorded, the report still works and says why parts are empty ----
    const plain = await safe(`localStorage.removeItem('tor2e-taplog'); localStorage.removeItem('tor2e-taplog-on'); refreshTaplogUI();
      const t = await buildProblemReport('');
      return { ok: /Record my taps was off, so sections 4, 5 and 10 are empty/.test(t), four: /4\\. LAST SCREEN BEFORE THE MENU =+\\n\\(Record my taps was off/.test(t), typed: /\\(nothing typed\\)/.test(t), raw: /RAW SAVE/.test(t) };`);
    checks.push({ ok: !plain.err && plain.ok && plain.four && plain.typed && plain.raw, msg: `With recording off the report still works and says which parts are empty (${JSON.stringify(plain)})` });

    // ---- At a table: everything the table shows, never account ids ----
    const table = await safe(`
      const realActive = window.tableActive; window.tableActive = () => true;
      const realParty = Table.party; Table.party = { 'UID-OF-PLAYER-77': { role: 'player', online: true, vitals: { name: 'Bofur', endCur: 5, endMax: 20, hopeCur: 7, hopeMax: 12, shadow: 1, stance: 'forward' } } };
      const t = await buildProblemReport('');
      window.tableActive = realActive; Table.party = realParty;
      return { hero: /Bofur: Endurance 5\\/20 · Hope 7\\/12 · Shadow 1 · stance forward/.test(t), uid: /UID-OF-PLAYER-77/.test(t) };`);
    checks.push({ ok: !table.err && table.hero && !table.uid, msg: `At a table the report shows what the table shows (other heroes' numbers), without account ids (${JSON.stringify(table)})` });

    // ---- The raw save loads into a spare copy and it is the same game ----
    const loaded = {};
    try {
      const raw = (fileText.match(/=+ 11\. RAW SAVE[^\n]*\n(.+)\n?$/) || [])[1];
      const me = await safe(`return { char: JSON.stringify(_rpClean(migrateCharacter(JSON.parse(JSON.stringify(char))))), journal: journal.entries.length, rolls: history.length };`);
      const spare = await newPage(browser, baseUrl + '/character-tracker.html');
      await spare.page.evaluate(() => { document.querySelectorAll('.menu-overlay.show').forEach(o => o.classList.remove('show')); });
      const p = path.join(os.tmpdir(), 'tor2e-raw-' + Date.now() + '.json'); fs.writeFileSync(p, raw || '');
      await spare.page.setInputFiles('#import-file', p);
      await spare.page.getByRole('button', { name: /^Replace this hero$/ }).click({ timeout: 5000 });
      await spare.page.waitForTimeout(500);
      Object.assign(loaded, await spare.page.evaluate(() => ({ char: JSON.stringify(_rpClean(char)), journal: journal.entries.length, rolls: history.length })));
      loaded.sameChar = loaded.char === me.char;
      if (!loaded.sameChar) { const A = JSON.parse(me.char), B = JSON.parse(loaded.char); loaded.diff = Object.keys(Object.assign({}, A, B)).filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k])).slice(0, 8); } loaded.sameJournal = loaded.journal === me.journal; loaded.sameRolls = loaded.rolls === me.rolls;
      delete loaded.char; fs.unlinkSync(p); await spare.context.close();
    } catch (e) { loaded.e = e.message; }
    checks.push({ ok: loaded.sameChar && loaded.sameJournal && loaded.sameRolls, msg: `The report's raw save, imported into a spare copy, gives the same hero, story and rolls (${JSON.stringify(loaded)})` });

    // ---- Erasing clears what was recorded ----
    await flipSwitch();
    const erase = {};
    try {
      erase.before = await safe(`document.querySelector('.bn-item[data-group="hero"]').click(); await new Promise(r => setTimeout(r, 300)); return taplogRead().length;`);
      await safe(`resetCharacter(); return 1;`).catch(() => {});
      await page.getByRole('button', { name: /^Erase this hero$/ }).click({ timeout: 5000 });
      await page.waitForTimeout(300);
      erase.after = await safe(`return taplogRead().filter(e => e.k !== 'screen' && e.k !== 'message').length;`);
    } catch (e) { erase.e = e.message; }
    await safe(`localStorage.removeItem('tor2e-taplog-on'); refreshTaplogUI(); return 1;`);
    checks.push({ ok: erase.before > 0 && erase.after === 0, msg: `Reset this hero to blank (the erase button) also clears the recorded taps (${JSON.stringify(erase)})` });

    checks.push({ ok: errors.length === 0, msg: `0 page errors (got ${errors.length}${errors.length ? ': ' + errors[0] : ''})` });
    await context.close();
    return { checks };
  }
};
