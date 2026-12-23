/* ============================================
   PROBLEM REPORT + RECORD MY TAPS (2026-12-23)
   Menu → Danger zone → "Make a problem report": one plain-text file (or the clipboard) holding
   everything about the game being played, so the player can hand it over when something is wrong.
   Nothing is ever sent anywhere: the player saves or copies it and chooses where it goes.

   "Record my taps" is OFF until the player switches it on. While off, nothing is recorded.
   While on, a red dot sits on the menu button, and screens opened, buttons tapped, messages the
   app showed and errors are kept (never what was typed, only that a box was opened), in their own
   localStorage key, apart from any save. Switching it off keeps what was recorded; resetting the
   hero (the app's erase button) clears it.
   ============================================ */

const TAPLOG_ON_KEY = 'tor2e-taplog-on';
const TAPLOG_KEY = 'tor2e-taplog';
const TAPLOG_MAX = 400;

function taplogOn() { try { return localStorage.getItem(TAPLOG_ON_KEY) === '1'; } catch (e) { return false; } }
function taplogRead() { try { const l = JSON.parse(localStorage.getItem(TAPLOG_KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function taplogAdd(kind, text) {
  if (!taplogOn()) return;
  try {
    const l = taplogRead();
    l.push({ t: Date.now(), k: kind, x: String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 240) });
    while (l.length > TAPLOG_MAX) l.shift();
    localStorage.setItem(TAPLOG_KEY, JSON.stringify(l));
  } catch (e) {}
}
function taplogClear() { try { localStorage.removeItem(TAPLOG_KEY); } catch (e) {} }
function refreshTaplogUI() {
  const on = taplogOn();
  document.body.classList.toggle('taplog-on', on);
  const st = document.getElementById('taplog-state');
  if (st) st.textContent = on ? 'On' : 'Off';
  const b = document.getElementById('taplog-btn');
  if (b) b.setAttribute('aria-checked', on ? 'true' : 'false');
}
function toggleTaplog() {
  const on = !taplogOn();
  if (on) { try { localStorage.setItem(TAPLOG_ON_KEY, '1'); } catch (e) {} taplogAdd('note', 'Recording switched on'); }
  else { taplogAdd('note', 'Recording switched off'); try { localStorage.removeItem(TAPLOG_ON_KEY); } catch (e) {} }
  refreshTaplogUI();
  if (typeof showToast === 'function') showToast(on ? 'Recording your taps. A red dot on the menu button shows it is on.' : 'Recording is off. What was recorded is kept for a report.');
}

/* What a control says: its spoken name, else its words. Never the contents of a text box. */
function _rpLabel(el) {
  if (!el) return '';
  const a = el.getAttribute && el.getAttribute('aria-label');
  const t = a || el.innerText || el.textContent || el.title || '';
  return String(t).replace(/\s+/g, ' ').trim().slice(0, 100);
}
/* Where the player is now, in words: the place, the page, the dialog on top. */
function _rpScreenName() {
  const parts = [];
  try {
    const g = document.querySelector('.bn-item.active, .bn-item[aria-current="page"]');
    if (g) parts.push(_rpLabel(g));
    const tab = document.querySelector('.tab.active');
    if (tab) parts.push(_rpLabel(tab));
    const ov = [...document.querySelectorAll('.menu-overlay.show')].pop();
    if (ov) { const h = ov.querySelector('h2, h3, #styled-modal-title'); parts.push('dialog: ' + (h ? _rpLabel(h) : ov.id)); }
  } catch (e) {}
  return parts.filter(Boolean).join(' › ');
}

let _rpLastScreen = '';
function _rpNoteScreen() {
  const s = _rpScreenName();
  if (s && s !== _rpLastScreen) { _rpLastScreen = s; taplogAdd('screen', s); }
}

function initTaplog() {
  refreshTaplogUI();
  // Taps: the control under the finger, by its words. A text box is recorded as opened, never read.
  document.addEventListener('click', ev => {
    if (!taplogOn()) return;
    const el = ev.target && ev.target.closest && ev.target.closest('button, a, summary, [role=button], [role=switch], label, .ccard');
    if (!el) return;
    if (el.matches('input, textarea, select')) return;
    taplogAdd('tap', _rpLabel(el) || el.id || el.tagName.toLowerCase());
    setTimeout(_rpNoteScreen, 400);
  }, true);
  document.addEventListener('focusin', ev => {
    if (!taplogOn()) return;
    const el = ev.target;
    if (!el || !el.matches || !el.matches('input, textarea, select')) return;
    if (el.type === 'file') return;
    const name = el.getAttribute('aria-label') || el.placeholder || (el.labels && el.labels[0] && el.labels[0].innerText) || el.id || 'a box';
    taplogAdd('box', 'opened a box: ' + String(name).slice(0, 80));
  }, true);
  // Errors.
  window.addEventListener('error', ev => taplogAdd('error', (ev.message || 'error') + (ev.filename ? ` (${String(ev.filename).split('/').pop()}:${ev.lineno})` : '')));
  window.addEventListener('unhandledrejection', ev => taplogAdd('error', 'unhandled: ' + (ev.reason && (ev.reason.message || ev.reason) || '')));
  // Messages the app shows: notes, dialogs, story lines. Wrapped once; the originals still run.
  const wrap = (name, fn) => {
    const orig = window[name];
    if (typeof orig !== 'function' || orig._rpWrapped) return;
    const w = function () { try { fn.apply(null, arguments); } catch (e) {} return orig.apply(this, arguments); };
    w._rpWrapped = true;
    window[name] = w;
  };
  wrap('showToast', m => taplogAdd('message', 'note: ' + _rpPlain(m)));
  wrap('showModal', o => taplogAdd('message', 'dialog: ' + _rpPlain((o && o.title ? o.title + ' — ' : '') + (o && o.message || ''))));
  wrap('playSay', (t, kind) => taplogAdd('message', (kind === 'aside' ? 'story aside: ' : 'story: ') + _rpPlain(t)));
  // Screens: tab and page changes happen through taps (noted above); a dialog can open on its own.
  try {
    new MutationObserver(() => { if (taplogOn()) setTimeout(_rpNoteScreen, 50); })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] , attributeOldValue: false, childList: false });
  } catch (e) {}
}

function _rpPlain(h) {
  try { const d = document.createElement('div'); d.innerHTML = String(h == null ? '' : h).replace(/<br\s*\/?>/gi, ' '); return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
  catch (e) { return String(h || ''); }
}
function _rpTime(t) { try { return new Date(t).toLocaleString(); } catch (e) { return String(t); } }

/* Account details never leave in a report: drop these keys wherever they appear. */
const _RP_SECRET = /^(uid|owner|ownerUid|email|token|idToken|refreshToken|password|apiKey|secret|campaignId|joinCode|code)$/i;
function _rpClean(v) {
  if (Array.isArray(v)) return v.map(_rpClean);
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { if (!_RP_SECRET.test(k)) o[k] = _rpClean(v[k]); }); return o; }
  return v;
}

async function _rpAppVersion() {
  try { if (window.caches) { const k = (await caches.keys()).filter(n => /^tor2e-v\d+/.test(n)).sort((a, b) => parseInt(b.slice(7)) - parseInt(a.slice(7))); if (k[0]) return k[0]; } } catch (e) {}
  return 'unknown (no offline copy on this device yet)';
}

function _rpSettings() {
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  return [
    `theme ${get('tor2e-theme') || 'night'}`, `text size ${get('tor2e-textsize') || 'normal'}`,
    `compact ${get('tor2e-compact') === '1' ? 'on' : 'off'}`, `sound ${get('tor2e-sound') === '0' ? 'off' : 'on'}`,
    `tips ${get('tor2e-tipson') === '1' ? 'on' : 'off'}`, `record my taps ${taplogOn() ? 'on' : 'off'}`
  ].join(' · ');
}

function _rpMode() {
  const m = [];
  if (char.moriaMode) m.push('Moria solo campaign');
  if (char.striderMode) m.push('Strider Mode (solo)');
  try { if (typeof tableActive === 'function' && tableActive()) m.push('at a table (' + (typeof tableIsGm === 'function' && tableIsGm() ? 'Loremaster' : 'player') + ')'); } catch (e) {}
  if (!m.length) m.push('core rules, no table');
  return m.join(', ');
}

/* Section 3 — the Story (Play) screen as it stands, whatever page is open on top. */
function _rpPlayScreen() {
  const p = document.getElementById('panel-play');
  if (!p) return '(no play screen)';
  const out = [];
  const head = p.querySelector('.ss-head, .play-scene h2, .play-scene h3');
  if (head) out.push('Heading: ' + _rpPlain(head.innerText || head.textContent));
  const sit = p.querySelector('.play-sit');
  if (sit) out.push('Situation: ' + _rpPlain(sit.textContent));
  // With the Story page on screen, only what a player can see counts; from another page, its markup.
  const shown = !p.checkVisibility || p.checkVisibility();
  const vis = el => !el.closest('[hidden], .beat-old') && (!shown || !el.checkVisibility || el.checkVisibility());
  const words = el => _rpPlain(shown ? el.innerText : el.textContent);
  const beat = [...p.querySelectorAll('.story-beat')].filter(vis).map(words).filter(Boolean);
  if (beat.length) out.push('Story on screen: ' + beat.join(' / '));
  ['.play-next-hint', '.milestone-banner', '.fortune-banner', '.teach-card'].forEach(sel => {
    const e = p.querySelector(sel); if (e && vis(e)) out.push(words(e));
  });
  const btns = [...p.querySelectorAll('button')].filter(b => vis(b) && !b.closest('.hero-pages')).map(b => {
    const hi = b.classList.contains('primary') || b.classList.contains('btn') && !b.classList.contains('btn-secondary') && !b.classList.contains('btn-quiet');
    return (hi ? '[highlighted] ' : '') + (_rpLabel(b) || b.id || '?');
  });
  const seen = new Set();
  out.push('Buttons: ' + (btns.filter(x => !seen.has(x) && seen.add(x)).join(' | ') || '(none)'));
  try { if (typeof _playFeed !== 'undefined' && _playFeed.length) out.push('Last lines the game told you (this visit):\n  ' + _playFeed.slice(-12).map(f => (f.kind === 'aside' ? '(aside) ' : '') + _rpPlain(f.text)).join('\n  ')); } catch (e) {}
  return out.join('\n');
}

/* Section 6 — every character's numbers and state. */
function _rpHero(c) {
  const L = [];
  const n = v => (v == null || v === '' ? '—' : v);
  L.push(`${n(c.name)} — ${n(c.culture)} · ${n(c.calling)} · Shadow path ${n(c.shadowPath)} · Patron ${n(c.patron)} · Safe Haven ${n(c.safeHaven)} · Standard of living ${n(c.standard)}`);
  L.push(`Strength ${c.strRating} (TN ${c.strTN}) · Heart ${c.hrtRating} (TN ${c.hrtTN}) · Wits ${c.witRating} (TN ${c.witTN})`);
  L.push(`Endurance ${c.endCur}/${c.endMax} · Hope ${c.hopeCur}/${c.hopeMax} · Shadow ${c.shadow} · Scars ${c.scars} · Fatigue ${c.fatigue} · Load ${c.load} · Parry ${c.parry}${c.shieldTotal ? ' + shield ' + c.shieldTotal : ''} · Armour ${n(c.armourProt)}d${c.helm ? ' + helm' : ''}`);
  L.push(`Valour ${c.valour} · Wisdom ${c.wisdom} · Fellowship ${c.fellowship} (rating ${c.fellowshipRating}) · Skill points ${c.skillPts} · Adventure points ${c.advPts} · Treasure ${c.treasure}`);
  const cond = [];
  try { if (typeof heroIsWeary === 'function' ? heroIsWeary() : c.weary) cond.push('Weary'); } catch (e) {}
  try { if (typeof heroIsMiserable === 'function' ? heroIsMiserable() : c.miserable) cond.push('Miserable'); } catch (e) {}
  if (c.wounded) cond.push(`Wounded (${n(c.injury)}${c.injuryDays ? ', ' + c.injuryDays + ' days' : ''})`);
  if (c.dying) cond.push('Dying'); if (c.retired) cond.push('Retired: ' + n(c.retiredReason));
  if (parseInt(c.endCur) === 0) cond.push('Unconscious (0 Endurance)');
  L.push(`Conditions: ${cond.join(', ') || 'none'} · Stance ${n(c.stance)} · Day ${c.dayCount}`);
  if (c.skills) L.push('Skills: ' + Object.keys(c.skills).map(k => { const s = c.skills[k] || {}; return `${k} ${s.rating || 0}${s.favoured ? '★' : ''}`; }).join(', '));
  if (c.profs) L.push('Combat proficiencies: ' + Object.keys(c.profs).map(k => `${k} ${(c.profs[k] && c.profs[k].rating) || c.profs[k] || 0}`).join(', '));
  if (Array.isArray(c.weapons) && c.weapons.length) L.push('Weapons: ' + c.weapons.map(w => `${w.name} (Damage ${w.dmg}, Injury ${w.inj}, Load ${w.load})`).join('; '));
  if (c.armourName || c.armour) L.push('Armour: ' + n(c.armourName || c.armour) + (c.shieldName ? ' · Shield: ' + c.shieldName : ''));
  const list = a => (Array.isArray(a) ? a.map(x => (x && x.name) || x).join(', ') : '');
  L.push(`Rewards: ${list(c.rewardsList) || n(c.rewards)} · Virtues: ${list(c.virtuesList) || n(c.virtues)} · Flaws: ${n(c.flaws)}`);
  if (Array.isArray(c.usefulItems) && c.usefulItems.length) L.push('Useful items: ' + list(c.usefulItems));
  if (Array.isArray(c.magicalItems) && c.magicalItems.length) L.push('Magical items: ' + c.magicalItems.map(m => m.name + (m.cursed ? ' (cursed)' : '')).join(', '));
  if (c.striderMode || c.moriaMode) {
    let hunt = ''; try { hunt = typeof huntThreshold === 'function' ? huntThreshold(c) : ''; } catch (e) {}
    L.push(`Eye Awareness ${c.eyeAwareness || 0} / Hunt ${hunt} (region ${n(c.huntRegion)})`);
  }
  return L.join('\n');
}
function _rpCharacters() {
  const out = ['HERO\n' + _rpHero(char)];
  const b = char.band || {};
  if (char.moriaMode && Array.isArray(b.allies) && b.allies.length) {
    out.push(`BAND — Readiness ${b.readiness} · Burden ${b.burden} · Dispositions ${Object.keys(b.dispositions || {}).map(k => k + ' ' + b.dispositions[k]).join(', ')} · Focus ${b.dispositionFocus || '—'}\n` +
      b.allies.map(a => `  ${a.name}: gift ${a.gift}${a.giftWasted ? ' (wasted)' : ''} · quirk ${a.quirk} · injury ${a.injury || 'none'} · fatigue ${a.fatigue || 'none'}${a.hardened ? ' · Hardened' : ''}${a.outOfAction ? ' · out of action' : ''}`).join('\n'));
  }
  try {
    const e = typeof enc === 'function' ? enc() : char.encounter;
    if (e && e.active && Array.isArray(e.foes) && e.foes.length) {
      out.push(`FOES — round ${e.round}, turn ${e.turn || '—'}\n` + e.foes.map(f => `  ${f.name}: Endurance ${f.endCur}/${f.endMax} · Hate ${f.hateCur}/${f.hateMax} · Parry ${f.parry} · Armour ${f.armour}${f.engaged ? ' · engaged' : ''}${f.waiting ? ' · waiting' : ''}${f.wounded ? ' · wounded' : ''}${f.slain ? ' · slain' : ''}${f.acted ? ' · has acted' : ''}`).join('\n'));
    }
  } catch (e) {}
  // At a table: everything the table shows (the owner's choice), never account details.
  try {
    if (typeof tableActive === 'function' && tableActive() && typeof Table !== 'undefined') {
      const rows = Object.values(Table.party || {}).map(m => { const v = m && (m.vitals || m) || {};
        return `  ${v.name || m.name || 'a hero'}${m.role === 'loremaster' ? ' (Loremaster)' : ''}: Endurance ${v.endCur ?? '—'}/${v.endMax ?? '—'} · Hope ${v.hopeCur ?? '—'}/${v.hopeMax ?? '—'} · Shadow ${v.shadow ?? '—'}${v.stance ? ' · stance ' + v.stance : ''}${v.weary ? ' · Weary' : ''}${v.miserable ? ' · Miserable' : ''}${v.wounded ? ' · Wounded' : ''}${v.down ? ' · down' : ''}${m.online === false ? ' · offline' : ''}`; });
      if (rows.length) out.push('THE TABLE\n' + rows.join('\n'));
    }
  } catch (e) {}
  return out.join('\n\n');
}

/* Section 7 — the state of the game: place, time, open goals, anything being counted. */
function _rpGameState() {
  const L = [];
  const s = char.saga || {};
  L.push(`Mode: ${_rpMode()}`);
  L.push(`Saga: ${s.started ? 'begun' : 'not begun'}${s.ended ? ' — ended (' + (s.endedHow || '') + ')' : ''} · step ${s.step || '—'} · sessions ${s.sessions || 0} · adventures ${s.adventures || 0}`);
  if (s.premise) L.push(`Errand: ${s.premise}`);
  try { if (typeof journal !== 'undefined' && journal.clock && typeof dateLabel === 'function') L.push(`Date: ${dateLabel(journal.clock)} (day ${char.dayCount})`); } catch (e) {}
  const j = char.journey || {};
  if (j.active || j.destination) L.push(`Journey: ${j.active ? 'on the road' : 'not travelling'} · ${j.origin || '?'} → ${j.destination || '?'} · ${j.currentHex || 0} of ${j.totalHexes || 0} stretches · day ${j.daysElapsed || 0} · Travel Fatigue ${j.travelFatigue || 0} · season ${j.season} · lands ${j.region}${j.mounted ? ' · mounted' : ''}${j.forcedMarch ? ' · forced march' : ''}${j.nextEventHex != null ? ' · next event at stretch ' + j.nextEventHex : ''}${j.pendingEventRoll ? ' · an event roll waits' : ''}${j.pendingScene ? ' · a scene waits' : ''}${j.pendingChamber ? ' · a chamber waits' : ''}${j.inPeril ? ' · held in a perilous area' : ''}${j.perilEventsRemaining ? ' · peril events left ' + j.perilEventsRemaining : ''}`);
  const co = char.council || {};
  if (co.active || co.outcome) L.push(`Council: ${co.topic || '(no topic)'} · ${co.successesScored}/${co.resistance} won over · ${co.attemptsUsed}/${co.timeLimit} attempts${co.outcome ? ' · outcome ' + co.outcome : ''}`);
  const se = char.skillEndeavour || {};
  if (se.active || se.outcome) L.push(`Long task: ${se.task || '(no task)'} · ${se.successesScored}/${se.resistance} · ${se.attemptsUsed}/${se.timeLimit} attempts · risk ${se.riskLevel}${se.outcome ? ' · outcome ' + se.outcome : ''}`);
  const b = char.battle || {};
  if (b.active) L.push(`Battle: ${b.scale || ''} · foe Resistance ${b.foeResistance}/${b.foeResMax} · Might ${b.foeMight} · round ${b.round}`);
  const m = char.mission || {};
  if (char.moriaMode && (m.active || m.objective)) L.push(`Mission: ${m.objective || '—'} · ${m.active ? 'under way' : 'not under way'} · size ${m.size} · gear ${m.warGear}`);
  if (char.fpWizardState) L.push('A Fellowship Phase is in progress.');
  try { const owed = owedChoices(); if (owed.length) L.push('Owed to you: ' + owed.map(o => _rpPlain(o.label)).join(', ')); } catch (e) {}
  if (Array.isArray(char.milestonesDue) && char.milestonesDue.length) L.push('Milestones waiting: ' + char.milestonesDue.map(x => x.name || x).join(', '));
  try {
    if (typeof tableActive === 'function' && tableActive() && typeof Table !== 'undefined') {
      const t = Table.state || {};
      L.push(`Table: ${(Table.meta && Table.meta.name) || '—'} · phase ${t.phase || 'story'}${t.note ? ' · note: ' + t.note : ''} · Company Fellowship pool ${Table.pool}`);
      const calls = Object.values(Table.calls || {}).filter(c => !c.done);
      if (calls.length) L.push('Open roll calls: ' + calls.map(c => `${c.skill || c.kind} for ${c.forName || 'everyone'}${c.reason ? ' (' + c.reason + ')' : ''}`).join('; '));
    }
  } catch (e) {}
  return L.join('\n');
}

/* Section 8 — the whole story, oldest first. */
function _rpStory() {
  const L = [];
  try {
    const J = journal || {};
    const scenes = Array.isArray(J.scenes) ? J.scenes : [];
    const byScene = {};
    (J.entries || []).forEach(e => { (byScene[e.sceneId] = byScene[e.sceneId] || []).push(e); });
    const order = scenes.length ? scenes : [{ id: undefined, title: '(entries)' }];
    order.forEach(sc => {
      const es = byScene[sc.id] || []; if (!es.length && !sc.title) return;
      L.push(`\n— ${sc.title || 'Scene'}${sc.date && typeof dateLabel === 'function' ? ' · ' + dateLabel(sc.date) : ''}`);
      es.forEach(e => {
        const who = e.kind === 'prose' ? 'YOU WROTE' : (e.source === 'play' || e.bucket === 'play' ? 'THE GAME' : (e.type || 'record').toUpperCase());
        L.push(`  [${who}] ${_rpPlain(e.text)}`);
      });
    });
    const loose = (J.entries || []).filter(e => !scenes.some(s => s.id === e.sceneId));
    if (scenes.length && loose.length) { L.push('\n— (entries outside any scene)'); loose.forEach(e => L.push('  ' + _rpPlain(e.text))); }
  } catch (e) { L.push('(the journal could not be read: ' + e.message + ')'); }
  if (!L.length) L.push('(the journal is empty)');
  const tl = Array.isArray(char.timeline) ? char.timeline.slice().reverse() : [];
  if (tl.length) L.push('\nCampaign timeline (oldest first):\n' + tl.map(t => `  ${t.ts ? _rpTime(t.ts) : ''} · ${t.type || ''}: ${_rpPlain(t.text)}`).join('\n'));
  return L.join('\n');
}

/* Section 9 — every roll and table result the app kept, oldest first. */
function _rpRolls() {
  const L = [];
  const h = (typeof history !== 'undefined' && Array.isArray(history)) ? history.slice().reverse() : [];
  L.push(`Dice rolls kept: ${h.length} (up to ${ROLL_KEEP})`);
  h.forEach(r => L.push(`  ${r.at ? _rpTime(r.at) : (r.time || '')} · ${_rpPlain(r.label)} · Feat ${r.feat ?? '—'} · dice ${Array.isArray(r.dice) ? r.dice.map(d => d && d.value != null ? d.value : d).join(' ') : '—'} · total ${r.total} vs TN ${r.tn} · ${r.icons ? r.icons + '✦ · ' : ''}${typeof outcomeWords === 'function' ? outcomeWords(r.outcome) : r.outcome}`));
  const o = (typeof oracleHistory !== 'undefined' && Array.isArray(oracleHistory)) ? oracleHistory.slice().reverse() : [];
  L.push(`\nOracle and table results kept: ${o.length} (up to ${ORACLE_KEEP})`);
  o.forEach(r => L.push(`  ${r.at ? _rpTime(r.at) : (r.time || '')} · ${_rpPlain(r.label)} → ${_rpPlain(r.result)}`));
  const ev = (char.journey && Array.isArray(char.journey.events)) ? char.journey.events : [];
  if (ev.length) L.push('\nThis journey\'s log:\n' + ev.map(e => '  ' + (typeof journeyEventPlain === 'function' && e.ev ? journeyEventPlain(e) : _rpPlain(e.text || e.event || JSON.stringify(e)))).join('\n'));
  try { if (typeof tableActive === 'function' && tableActive() && Table.feed.length) L.push('\nThe table\'s shared feed (latest 30):\n' + Table.feed.map(f => `  ${_rpTime(f.ts)} · ${f.name || ''}: ${_rpPlain(f.text || f.line || '')}`).join('\n')); } catch (e) {}
  return L.join('\n');
}

/* Section 11 — the raw save of this one game, loadable through Menu → Backup & restore →
   Import a hero (file) in a spare copy of the app. Account details are left out. */
function _rpRawSave() {
  return JSON.stringify({
    _tor2e: 'export-v2',
    character: _rpClean(char),
    journal: _rpClean(journal),
    rolls: (typeof history !== 'undefined' && Array.isArray(history)) ? history : [],
    oracle: (typeof oracleHistory !== 'undefined' && Array.isArray(oracleHistory)) ? oracleHistory : []
  });
}

async function buildProblemReport(typed) {
  const rec = taplogOn(), log = taplogRead();
  const S = (n, title, body) => `\n\n==================== ${n}. ${title} ====================\n${body}`;
  let others = '';
  try { const r = loadRoster(); others = (r && r.list || []).filter(e => e.id !== r.activeId).map(e => e.name || 'Unnamed hero').join(', '); } catch (e) {}
  const lastScreen = (() => {
    const scr = log.filter(e => e.k === 'screen' && !/dialog: (Menu|Make a problem report|What is the problem)/i.test(e.x));
    return scr.length ? scr[scr.length - 1].x + ' (' + _rpTime(scr[scr.length - 1].t) + ')' : '(nothing recorded)';
  })();
  const errors = log.filter(e => e.k === 'error');
  const noRec = '(Record my taps was off, so this was not recorded.)';
  const anyLog = log.length > 0;
  let out = 'TOR2E CHARACTER TRACKER — PROBLEM REPORT\n' +
    'Nothing in this report was sent anywhere. It holds this game only; account details are left out.\n' +
    (rec ? '' : (anyLog ? 'Record my taps is off now; taps recorded while it was on are included.\n' : 'Record my taps was off, so sections 4, 5 and 10 are empty.\n'));
  out += S(1, 'WHAT THE PLAYER TYPED', typed && typed.trim() ? typed.trim() : '(nothing typed)');
  out += S(2, 'APP AND DEVICE',
    `App version: ${await _rpAppVersion()}\nMade: ${_rpTime(Date.now())}\nDevice: ${navigator.userAgent}\n` +
    `Screen: ${innerWidth}×${innerHeight} at ${devicePixelRatio}x · touch ${navigator.maxTouchPoints > 0 ? 'yes' : 'no'} · installed app ${matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'yes' : 'no'} · online ${navigator.onLine ? 'yes' : 'no'}\n` +
    `Settings: ${_rpSettings()}\nCloud: ${typeof Sync !== 'undefined' && Sync.status ? Sync.status() : '—'}\nMode: ${_rpMode()}\n` +
    `Other saved heroes on this device (names only): ${others || 'none'}`);
  out += S(3, 'THE STORY SCREEN NOW', _rpPlayScreen());
  out += S(4, 'LAST SCREEN BEFORE THE MENU', anyLog ? lastScreen : noRec);
  out += S(5, 'ERRORS', anyLog ? (errors.length ? errors.map(e => `${_rpTime(e.t)} · ${e.x}`).join('\n') : '(none recorded)') : noRec);
  out += S(6, 'CHARACTERS NOW', _rpCharacters());
  out += S(7, 'THE GAME NOW', _rpGameState());
  out += S(8, 'THE WHOLE STORY, OLDEST FIRST', _rpStory());
  out += S(9, 'EVERY ROLL AND TABLE RESULT KEPT, OLDEST FIRST', _rpRolls() +
    `\n\n(Rolls older than the last 30 a hero made before ${'2026-12-23'}, and older Oracle answers, were discarded by earlier versions and cannot be recovered.)`);
  out += S(10, 'SCREENS AND TAPS', anyLog ? log.map(e => `${_rpTime(e.t)} · ${e.k} · ${e.x}`).join('\n') : noRec);
  out += S(11, 'RAW SAVE (load: save the JSON line below as a .json file, then Menu → Backup & restore → Import a hero (file), in a spare copy of the app)', _rpRawSave());
  return out + '\n';
}

function _rpFileName() {
  const d = new Date(), p = x => String(x).padStart(2, '0');
  const who = String(char.name || 'hero').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'hero';
  return `tor2e-report-${who}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.txt`;
}
function saveReportFile(text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = _rpFileName();
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 4000);
}
async function copyReportText(text) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (e) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand && document.execCommand('copy');
    ta.remove();
    return !!ok;
  } catch (e) { return false; }
}

async function makeProblemReport() {
  const menu = document.getElementById('menu-overlay');
  if (menu && menu.classList.contains('show') && typeof toggleMenu === 'function') toggleMenu();
  const typed = await showModal({
    title: 'Make a problem report',
    message: 'What is the problem? (optional)<br><small>Nothing is ever sent anywhere. The report stays on this device until you save it or copy it, and you choose where it goes.</small>',
    input: true,
    inputPlaceholder: 'What happened, or what was confusing',
    buttons: [{ label: 'Next', value: 'next' }, { label: 'Cancel', cancel: true }]
  });
  if (typed === null || typed === undefined) return;
  const text = await buildProblemReport(typed);
  window._lastProblemReport = text;
  let msg = 'Your report is ready. Save it as a file or copy it, then send it however you like.';
  for (;;) {
    const how = await showModal({
      title: 'Your problem report',
      message: msg + '<br><small>Nothing is ever sent anywhere.</small>',
      buttons: [{ label: 'Save as a file', value: 'file' }, { label: 'Copy it all', value: 'copy' }, { label: 'Close', value: null, cancel: true }]
    });
    if (how === 'file') { saveReportFile(text); if (typeof showToast === 'function') showToast('Report saved as a file.'); return; }
    if (how === 'copy') {
      if (await copyReportText(text)) { if (typeof showToast === 'function') showToast('Report copied. Paste it into your message.'); return; }
      msg = 'Copying didn\'t work on this device. Your words are kept in the report. Save it as a file instead.';
      continue;
    }
    return;
  }
}
