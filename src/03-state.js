/* ---------- STATE ---------- */
// Bump when a *breaking* schema change needs a one-time transform on load. The defensive
// per-field guards in migrateCharacter() already make old saves forward-compatible; this
// stamp lets future migrations branch on `raw.schemaVersion` if a destructive change ever lands.
// NB: must be declared BEFORE the top-level loadCharacter() call below — migrateCharacter()
// reads it during that call, so a later `const` here would hit the temporal dead zone and throw
// (which silently bricked the whole page for anyone with saved character data).
const CHARACTER_SCHEMA_VERSION = 1;

let char = loadCharacter();
let history = loadHistory();
let journal = loadJournal();

/**
 * True if `obj` looks like a TOR2E character object (not an array, not a primitive,
 * and carrying at least one recognizable character field). Used to gate imports so a
 * malformed/foreign JSON can't overwrite a hero. Intentionally lenient — partial
 * characters and shared deltas are valid (migrateCharacter backfills the rest).
 * @param {*} obj
 * @returns {boolean}
 */
function validCharacterShape(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const markers = ['name', 'culture', 'calling', 'strRating', 'hrtRating', 'witRating', 'skills', 'profs', 'endMax', 'hopeMax'];
  return markers.some(k => k in obj);
}

/**
 * Apply all forward-migrations to a raw (parsed) character object. Pure — no storage I/O —
 * so it can be reused for roster slots, imports, and shared-link payloads. Always returns a
 * complete character (missing fields are backfilled from DEFAULT_CHARACTER).
 * @param {Object} raw  a parsed (possibly partial / legacy) character object
 * @returns {Object} a complete, current-schema character
 */
/** One fixed order for the 18 skills, so a share link can carry them positionally. */
const SKILL_ORDER = ['str', 'hrt', 'wit'].reduce((a, k) => a.concat(SKILLS[k]), []);

function migrateCharacter(raw) {
    {
      // A share link carries the 18 skills positionally as `_sk` ("3F,2,0,…") to stay under the
      // QR gate — expand it back before anything reads char.skills.
      if (raw && typeof raw._sk === 'string') {
        const parts = raw._sk.split(',');
        const skills = { ...(raw.skills || {}) };
        SKILL_ORDER.forEach((n, i) => {
          const tok = String(parts[i] || '0');
          skills[n] = { rating: parseInt(tok) || 0, favoured: /F/i.test(tok) };
        });
        raw = { ...raw, skills };
        delete raw._sk;
      }
      const merged = { ...DEFAULT_CHARACTER, ...raw };
      // Migrate legacy string rewards/virtues into arrays
      if (!Array.isArray(merged.rewardsList)) {
        merged.rewardsList = merged.rewards
          ? [{ name: merged.startingReward || 'Reward', type: '', desc: merged.rewards, appliedTo: '' }]
          : [];
      }
      if (!Array.isArray(merged.virtuesList)) {
        merged.virtuesList = merged.virtues
          ? [{ name: merged.startingVirtue || 'Virtue', desc: merged.virtues }]
          : [];
      }
      // Migrate: combat-tab encounter object added later — old saves won't have it.
      if (!merged.encounter || typeof merged.encounter !== 'object') {
        merged.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
      } else {
        merged.encounter = { ...JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)), ...merged.encounter };
        if (!Array.isArray(merged.encounter.foes)) merged.encounter.foes = [];
        if (!merged.encounter.adv || typeof merged.encounter.adv !== 'object') merged.encounter.adv = { open: false, hope: false, fav: 'normal', extra: 0, keen: false };
      }
      // Migrate: journey object added later — old saves won't have it.
      if (!merged.journey || typeof merged.journey !== 'object') {
        merged.journey = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.journey));
      } else {
        // Defensive: ensure all expected keys exist (in case schema grew)
        merged.journey = { ...DEFAULT_CHARACTER.journey, ...merged.journey };
        if (!merged.journey.roles) merged.journey.roles = { ...DEFAULT_CHARACTER.journey.roles };
        if (!Array.isArray(merged.journey.events)) merged.journey.events = [];
      }
      // Migrate: council object added later.
      if (!merged.council || typeof merged.council !== 'object') {
        merged.council = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.council));
      } else {
        merged.council = { ...DEFAULT_CHARACTER.council, ...merged.council };
        if (!Array.isArray(merged.council.rolls)) merged.council.rolls = [];
      }
      // Migrate: persistent council history array added later.
      if (!Array.isArray(merged.councilHistory)) merged.councilHistory = [];
      if (!Array.isArray(merged.timeline)) merged.timeline = [];
      // Migrate: skillEndeavour object added later.
      if (!merged.skillEndeavour || typeof merged.skillEndeavour !== 'object') {
        merged.skillEndeavour = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.skillEndeavour));
      } else {
        merged.skillEndeavour = { ...DEFAULT_CHARACTER.skillEndeavour, ...merged.skillEndeavour };
        if (!Array.isArray(merged.skillEndeavour.rolls)) merged.skillEndeavour.rolls = [];
      }
      // Migrate: Fellowship Phase fields added later.
      if (!merged.activeFPBonuses || typeof merged.activeFPBonuses !== 'object') {
        merged.activeFPBonuses = { ...DEFAULT_CHARACTER.activeFPBonuses };
      }
      if (!Array.isArray(merged.songs)) merged.songs = [];
      if (!merged.heir || typeof merged.heir !== 'object') merged.heir = { name: '', pe: 0 };
      if (typeof merged.phasesCompleted !== 'number') merged.phasesCompleted = 0;
      if (typeof merged.fpModeActive !== 'boolean') merged.fpModeActive = false;
      if (typeof merged.striderMode !== 'boolean') merged.striderMode = false;
      if (typeof merged.moriaMode !== 'boolean') merged.moriaMode = false;
      if (typeof merged.moriaHopeBonus !== 'number') merged.moriaHopeBonus = 0;
      if (!merged.band || typeof merged.band !== 'object') {
        merged.band = { readiness: 4, dispositions: { expertise: 2, manoeuvre: 2, rally: 2, vigilance: 2, war: 2 }, burden: 'medium', allies: [] };
      } else {
        if (typeof merged.band.readiness !== 'number') merged.band.readiness = 4;
        if (!merged.band.dispositions || typeof merged.band.dispositions !== 'object') merged.band.dispositions = { expertise: 2, manoeuvre: 2, rally: 2, vigilance: 2, war: 2 };
        if (typeof merged.band.burden !== 'string') merged.band.burden = 'medium';
        if (typeof merged.band.sharedCalling !== 'string') merged.band.sharedCalling = '';
        if (typeof merged.band.dispositionFocus !== 'string') merged.band.dispositionFocus = '';
        if (!Array.isArray(merged.band.allies)) merged.band.allies = [];
        merged.band.allies.forEach(a => { if (typeof a.giftWasted !== 'boolean') a.giftWasted = false; if (a.kinglyGift === undefined) a.kinglyGift = null; });
      }
      if (!merged.mission || typeof merged.mission !== 'object') {
        merged.mission = { active: false, objective: '', size: 'medium', warGear: 'prepared', specialisation: '', prevOutcome: '', fpDuration: 'brief', roster: [] };
      } else {
        const md = { active: false, objective: '', size: 'medium', warGear: 'prepared', specialisation: '', prevOutcome: '', fpDuration: 'brief', roster: [] };
        merged.mission = { ...md, ...merged.mission };
        if (!Array.isArray(merged.mission.roster)) merged.mission.roster = [];
      }
      if (typeof merged.huntMod !== 'number') merged.huntMod = 0;
      if (!merged.battle || typeof merged.battle !== 'object') {
        merged.battle = { active: false, scale: '', foeMight: 1, foeResistance: 6, foeResMax: 6, archfoe: 'none', objective: '', objectiveRes: 0, objectiveResMax: 0, advantages: [], complications: [], leaderFocus: 'fight', bandStance: 'balanced', inspired: false, focusBonus: 0, fleeIll: false, round: 0, harried: 0, log: [] };
      } else {
        const bd = { active: false, scale: '', foeMight: 1, foeResistance: 6, foeResMax: 6, archfoe: 'none', objective: '', objectiveRes: 0, objectiveResMax: 0, advantages: [], complications: [], leaderFocus: 'fight', bandStance: 'balanced', inspired: false, focusBonus: 0, fleeIll: false, round: 0, log: [] };
        merged.battle = { ...bd, ...merged.battle };
        if (!Array.isArray(merged.battle.advantages)) merged.battle.advantages = [];
        if (!Array.isArray(merged.battle.complications)) merged.battle.complications = [];
        if (!Array.isArray(merged.battle.log)) merged.battle.log = [];
        merged.battle.harried = parseInt(merged.battle.harried) || 0;   // banked "Harry the Archfoe" dice
      }
      if (typeof merged.eyeAwareness !== 'number') merged.eyeAwareness = 0;
      if (typeof merged.huntRegion !== 'string') merged.huntRegion = 'wild';
      if (typeof merged.experienceMode !== 'string') merged.experienceMode = 'session';
      if (merged.saga && typeof merged.saga === 'object' && merged.saga.lastFpSession === undefined) merged.saga.lastFpSession = 0;
      if (merged.saga && typeof merged.saga === 'object' && !merged.saga.step) merged.saga.step = 'haven';
      if (!merged.saga || typeof merged.saga !== 'object') {
        merged.saga = { started: false, premise: '', sessions: 0, adventures: 0, lastFpSession: 0, ended: false, endedHow: '' };
      }
      if (!merged.fpSpend || typeof merged.fpSpend !== 'object') {
        merged.fpSpend = { skills: {}, profs: {}, valour: 0, wisdom: 0 };
      } else {
        merged.fpSpend = { skills: {}, profs: {}, valour: 0, wisdom: 0, ...merged.fpSpend };
        if (!merged.fpSpend.skills) merged.fpSpend.skills = {};
        if (!merged.fpSpend.profs) merged.fpSpend.profs = {};
      }
      if (!merged.skillNotes || typeof merged.skillNotes !== 'object') merged.skillNotes = {};
      if (!Array.isArray(merged.magicalItems)) merged.magicalItems = [];
      // Backfill `qualities` on Famous items added before this feature.
      merged.magicalItems.forEach(mi => {
        if ((mi.type === 'Famous Weapon' || mi.type === 'Famous Armour') && !Array.isArray(mi.qualities)) {
          mi.qualities = [];
        }
      });
      merged.schemaVersion = CHARACTER_SCHEMA_VERSION;  // stamp the current schema
      return merged;
    }
}

/* ---------- MULTI-CHARACTER ROSTER ---------- */
function genCharId() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function loadRoster() {
  try {
    const r = JSON.parse(localStorage.getItem(ROSTER_KEY));
    if (r && Array.isArray(r.list) && r.list.length) return r;
  } catch(e) {}
  return null;
}
function saveRoster(r) { localStorage.setItem(ROSTER_KEY, JSON.stringify(r)); }

/** Load the active hero: read the roster, migrate the legacy single-character key on first run,
 *  set `activeCharId`, and return a complete (migrated) character. @returns {Object} */
function loadCharacter() {
  let roster = loadRoster();
  if (!roster) {
    // First run under the roster system: migrate the legacy single-character key, or start fresh.
    let raw = null;
    try { const legacy = localStorage.getItem(STORAGE_KEY); if (legacy) raw = JSON.parse(legacy); } catch(e) {}
    const obj = raw ? migrateCharacter(raw) : JSON.parse(JSON.stringify(DEFAULT_CHARACTER));
    const id = genCharId();
    activeCharId = id;
    roster = { activeId: id, list: [{ id, name: obj.name || 'New Hero' }] };
    saveRoster(roster);
    localStorage.setItem(CHAR_PREFIX + id, JSON.stringify(obj));
    // Carry the legacy roll history into this hero's slot.
    try {
      const legacyRolls = localStorage.getItem(ROLLS_PREFIX + 'v1');
      if (legacyRolls && !localStorage.getItem(ROLLS_PREFIX + id)) localStorage.setItem(ROLLS_PREFIX + id, legacyRolls);
    } catch(e) {}
    return obj;
  }
  activeCharId = roster.activeId;
  // Defensive: if the active id is dangling, fall back to the first hero.
  if (!roster.list.some(e => e.id === activeCharId)) {
    activeCharId = roster.list[0].id;
    roster.activeId = activeCharId;
    saveRoster(roster);
  }
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(CHAR_PREFIX + activeCharId)); } catch(e) {}
  if (!raw) return JSON.parse(JSON.stringify(DEFAULT_CHARACTER));
  return migrateCharacter(raw);
}

/** Persist the active hero to its slot (`tor2e-char-<id>`) and keep the roster index + name in sync. */
function saveCharacter() {
  if (!activeCharId) activeCharId = genCharId();
  localStorage.setItem(CHAR_PREFIX + activeCharId, JSON.stringify(char));
  // Keep the roster index + active-hero name in sync.
  let roster = loadRoster() || { activeId: activeCharId, list: [] };
  let entry = roster.list.find(e => e.id === activeCharId);
  if (!entry) { entry = { id: activeCharId, name: '' }; roster.list.push(entry); }
  entry.name = char.name || 'New Hero';
  roster.activeId = activeCharId;
  saveRoster(roster);
  // P3: mirror this hero to the cloud (debounced). No-op unless cloud sync is active.
  // P5: also push the shared encounter if its shared subset changed (dirty-checked inside).
  if (typeof Sync !== 'undefined' && Sync.enabled) { Sync.queuePush(activeCharId); Sync.publishVitals(); Sync.queuePushEncounter(); }
}

function readSlot(id) {
  try { return JSON.parse(localStorage.getItem(CHAR_PREFIX + id)); } catch(e) { return null; }
}

/* ---------- EMPTY HEROES ----------
   Every fresh install — each browser, and on an iPhone the home-screen app separately from
   Safari — starts with a blank hero. With cloud sync on, each of those was uploaded and then
   restored onto every other device, so a roster filled with "Unnamed hero" rows nobody made.
   A hero is EMPTY when nobody has started it: no name, culture or calling, no saga, and nothing
   in its rolls, journal or timeline. Empty heroes are never uploaded, never restored, are
   replaced by the next hero you add, and are cleared away at start-up. */
function isEmptyHero(d, id) {
  if (!d || typeof d !== 'object') return true;
  if (String(d.name || '').trim() || d.culture || d.calling) return false;
  if (d.saga && d.saga.started) return false;
  if (Array.isArray(d.timeline) && d.timeline.length) return false;
  if (id) {
    try { const h = JSON.parse(localStorage.getItem(ROLLS_PREFIX + id)); if (Array.isArray(h) && h.length) return false; } catch (e) {}
    try { const j = JSON.parse(localStorage.getItem(JOURNAL_PREFIX + id)); if (j && Array.isArray(j.entries) && j.entries.length) return false; } catch (e) {}
  }
  return true;
}
function _dropHeroSlots(id) {
  if (typeof Sync !== 'undefined' && Sync.deleteChar) Sync.deleteChar(id);   // and its cloud copy (GOTCHA 41)
  localStorage.removeItem(CHAR_PREFIX + id);
  localStorage.removeItem(ROLLS_PREFIX + id);
  localStorage.removeItem(JOURNAL_PREFIX + id);
}
/** Remove every empty hero except `keepId`. Returns how many went. Never empties the roster. */
function pruneEmptyHeroes(keepId) {
  const r = loadRoster(); if (!r || r.list.length < 2) return 0;
  const drop = r.list.filter(e => e.id !== keepId && isEmptyHero(e.id === activeCharId ? char : readSlot(e.id), e.id));
  if (drop.length >= r.list.length) drop.shift();
  if (!drop.length) return 0;
  drop.forEach(e => _dropHeroSlots(e.id));
  r.list = r.list.filter(e => !drop.includes(e));
  if (!r.list.some(e => e.id === r.activeId)) r.activeId = r.list[0].id;
  saveRoster(r);
  return drop.length;
}
/** A hero nobody has built: no name, culture or calling, and no saga begun. It may carry a few
    test rolls, so it is not "empty" enough to clear on its own — but the player can clear it. */
function isUnbuiltHero(d) {
  if (!d || typeof d !== 'object') return true;
  return !String(d.name || '').trim() && !d.culture && !d.calling && !(d.saga && d.saga.started);
}
/** Ids "Remove empty heroes" would take: every unbuilt hero except the one you end up on. */
function _unbuiltTargets() {
  const r = loadRoster(); if (!r || r.list.length < 2) return { keep: activeCharId, drop: [] };
  const dataOf = e => e.id === activeCharId ? char : readSlot(e.id);
  let keep = activeCharId;
  if (isUnbuiltHero(char)) { const real = r.list.find(e => !isUnbuiltHero(dataOf(e))); if (real) keep = real.id; }
  return { keep, drop: r.list.filter(e => e.id !== keep && isUnbuiltHero(dataOf(e))) };
}
/** Menu → Your heroes (and the GM tab) → Remove empty heroes. If the hero you are on is itself
    unbuilt and a built one exists, you move to the built one. Unbuilt heroes that hold rolls or
    notes are listed and confirmed first; truly empty ones just go. */
async function removeEmptyHeroes() {
  const { keep, drop } = _unbuiltTargets();
  if (!drop.length) { showToast('No empty heroes to remove.'); return 0; }
  const used = drop.filter(e => !isEmptyHero(e.id === activeCharId ? char : readSlot(e.id), e.id));
  if (used.length && !await confirmStyled(`${drop.length} hero${drop.length === 1 ? ' has' : 'es have'} never been built — no name, culture or calling. ${used.length === 1 ? 'One of them has' : used.length + ' of them have'} a few rolls or notes; those go too.`, 'Remove empty heroes', { yes: `Remove ${drop.length}`, no: 'Keep them' })) return 0;
  drop.forEach(e => _dropHeroSlots(e.id));
  const r = loadRoster();
  r.list = r.list.filter(e => !drop.some(d => d.id === e.id));
  const moved = keep !== activeCharId;
  r.activeId = keep; saveRoster(r);
  if (moved) applyActiveCharacter();
  renderRoster();
  showToast(`Removed ${drop.length} empty hero${drop.length === 1 ? '' : 'es'}.`);
  return drop.length;
}
function _emptyHeroCount() { return _unbuiltTargets().drop.length; }

// Re-load the active hero from storage and repaint the whole app.
function applyActiveCharacter() {
  char = loadCharacter();
  history = loadHistory();
  journal = loadJournal();                            // Chronicle is per-hero
  if (typeof clearUndo === 'function') clearUndo();   // undo stack is per-hero
  render();
  renderHistory();
  renderChronicle();
}

/* ---------- AUTO-BACKUP / RESTORE POINTS (U12) ----------
   Per-hero ring buffer of full-slot snapshots (max 8), separate from the 50-deep in-memory
   undo and from manual export. One auto-snapshot per app load; manual "Snapshot now"; restore
   takes a safety snapshot of the current state first so a restore is itself undoable. */
const BACKUPS_KEY = 'tor2e-backups';
const BACKUPS_MAX = 8;
function loadBackups() { try { return JSON.parse(localStorage.getItem(BACKUPS_KEY)) || {}; } catch (e) { return {}; } }
function saveBackups(b) { try { localStorage.setItem(BACKUPS_KEY, JSON.stringify(b)); } catch (e) {} }
function snapshotHero(id, reason) {
  if (!id) return false;
  let raw; try { raw = localStorage.getItem(CHAR_PREFIX + id); } catch (e) { return false; }
  if (!raw) return false;
  const all = loadBackups();
  const list = all[id] || (all[id] = []);
  if (list.length && list[0].data === raw) return false;   // unchanged since last snapshot
  let name = id; try { name = JSON.parse(raw).name || id; } catch (e) {}
  list.unshift({ ts: Date.now(), reason: reason || 'manual', name, data: raw });
  if (list.length > BACKUPS_MAX) list.length = BACKUPS_MAX;
  saveBackups(all);
  return true;
}
/** Snapshot reasons read as bare slugs — eight rows all saying "load", separable only by clock.
    Say what the snapshot IS, and show the vitals it holds so a row can be recognised. */
const BACKUP_REASONS = {
  load: 'on opening the app',
  manual: 'saved by you',
  'pre-restore': 'taken just before a restore',
  import: 'before an import',
  reset: 'before a reset'
};
/** snapshotHero stores `name` as the hero id when the hero is unnamed, so every Restore Point
    row was headed by a random slug. Read the snapshot itself for something a person recognises. */
function _backupHeroName(snap) {
  try {
    const d = JSON.parse(snap.data);
    const n = heroLabel(d);
    if (n && n !== 'Unnamed hero') return n;
  } catch (e) {}
  const raw = String(snap.name || '');
  return (raw && !/^[a-z0-9]{8,}$/i.test(raw)) ? raw : 'Unnamed hero';
}

function _backupReasonLabel(reason) {
  const r = String(reason || 'manual');
  return BACKUP_REASONS[r] || r;
}
function _backupStateLabel(raw) {
  try {
    const d = JSON.parse(raw);
    const bits = [];
    if (d.endMax != null) bits.push(`\u2764 ${d.endCur ?? '?'}/${d.endMax}`);
    if (d.hopeMax != null) bits.push(`\u2726 ${d.hopeCur ?? '?'}/${d.hopeMax}`);
    const sh = (parseInt(d.shadow) || 0) + (parseInt(d.scars) || 0);
    if (sh) bits.push(`\u{1F311} ${sh}`);
    return bits.length ? ' · ' + bits.join(' · ') : '';
  } catch (e) { return ''; }
}

function backupNow() {
  const ok = snapshotHero(activeCharId, 'manual');
  alert(ok ? 'Snapshot saved.' : 'No change since the last snapshot — nothing new to save.');
  renderRestorePoints();
}
function openRestorePoints() {
  document.getElementById('menu-overlay').classList.remove('show');
  renderRestorePoints();
  document.getElementById('restore-points-overlay').classList.add('show');
}
function closeRestorePoints() { document.getElementById('restore-points-overlay').classList.remove('show'); }
function renderRestorePoints() {
  const body = document.getElementById('restore-points-body'); if (!body) return;
  const list = loadBackups()[activeCharId] || [];
  if (!list.length) { body.innerHTML = '<div class="hint" style="text-align:center;padding:10px">No snapshots yet for this hero.</div>'; return; }
  body.innerHTML = list.map((s, i) =>
    `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)">
      <span style="font-size:var(--fs-xs)"><strong>${escapeHtml(_backupHeroName(s))}</strong><br><span style="color:var(--text-muted)">${new Date(s.ts).toLocaleString()} · ${escapeHtml(_backupReasonLabel(s.reason))}${_backupStateLabel(s.data)}</span></span>
      <button onclick="restoreSnapshot(${i})" style="flex:0 0 auto">Restore</button></div>`).join('');
}
async function restoreSnapshot(idx) {
  const list = loadBackups()[activeCharId] || [];
  const snap = list[idx]; if (!snap) return;
  if (!await confirmStyled(`Roll <strong>this hero</strong> back to the snapshot from <strong>${new Date(snap.ts).toLocaleString()}</strong>?<br><br>A snapshot of the current state is taken first, so this restore is itself undoable.`, '♻️ Restore', {yes:'Restore this snapshot', no:'Keep current'})) return;
  snapshotHero(activeCharId, 'pre-restore');               // safety snapshot of current state
  localStorage.setItem(CHAR_PREFIX + activeCharId, snap.data);
  applyActiveCharacter();
  closeRestorePoints();
  alert('Restored to ' + new Date(snap.ts).toLocaleString() + '.');
}

function switchCharacter(id) {
  if (id === activeCharId) { closeRoster(); return; }
  saveCharacter();                       // persist the hero we're leaving
  const r = loadRoster();
  if (!r || !r.list.some(e => e.id === id)) return;
  r.activeId = id;
  saveRoster(r);
  applyActiveCharacter();
  renderRoster();
  closeRoster();
}

function newCharacter() {
  if (isEmptyHero(char, activeCharId)) {
    closeRoster();
    showToast('This hero is still blank — build it on Hero → Build, or pick a ready-made one.');
    return;
  }
  saveCharacter();                       // persist current hero first
  const id = genCharId();
  activeCharId = id;
  char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER));
  history = [];
  journal = defaultJournal();
  saveCharacter();                       // creates the slot + roster entry, sets it active
  saveHistory();
  saveJournal();
  if (typeof clearUndo === 'function') clearUndo();
  render();
  renderHistory();
  renderChronicle();
  renderRoster();
}

async function renameCharacter(id) {
  const r = loadRoster();
  const entry = r && r.list.find(e => e.id === id);
  if (!entry) return;
  const name = await promptStyled('Rename hero:', entry.name || '', 'Rename');
  if (name === null) return;             // cancelled
  const clean = name.trim() || 'New Hero';
  if (id === activeCharId) {
    char.name = clean;
    saveCharacter();                     // syncs roster entry + header
    render();
  } else {
    const data = readSlot(id);
    if (data) { data.name = clean; localStorage.setItem(CHAR_PREFIX + id, JSON.stringify(data)); }
    entry.name = clean;
    saveRoster(r);
  }
  renderRoster();
}

function duplicateCharacter(id) {
  const data = (id === activeCharId) ? JSON.parse(JSON.stringify(char)) : readSlot(id);
  if (!data) return;
  const r = loadRoster() || { activeId: activeCharId, list: [] };
  const newId = genCharId();
  const baseName = (data.name || 'New Hero');
  data.name = baseName + ' (copy)';
  localStorage.setItem(CHAR_PREFIX + newId, JSON.stringify(data));
  // Insert the copy right after its source in the list.
  const idx = r.list.findIndex(e => e.id === id);
  r.list.splice(idx < 0 ? r.list.length : idx + 1, 0, { id: newId, name: data.name });
  saveRoster(r);
  renderRoster();
}

async function deleteCharacter(id) {
  const r = loadRoster();
  if (!r) return;
  const entry = r.list.find(e => e.id === id);
  if (!entry) return;
  const cloud = typeof Sync !== 'undefined' && Sync.isEnabled && Sync.isEnabled();
  if (!await confirmStyled(`Delete <strong>${escapeHtml(entry.name || 'this hero')}</strong>?<br><br>This permanently removes the character and their roll history${cloud ? ' — from this device <strong>and from the cloud</strong>, so it will not come back on your other devices' : ''}. Export a JSON backup first if you might want them back.`, '🗑️ Delete Hero', {yes:'Delete hero', no:'Keep hero'})) return;
  if (typeof Sync !== 'undefined' && Sync.deleteChar) Sync.deleteChar(id);
  localStorage.removeItem(CHAR_PREFIX + id);
  localStorage.removeItem(ROLLS_PREFIX + id);
  localStorage.removeItem(JOURNAL_PREFIX + id);
  r.list = r.list.filter(e => e.id !== id);
  if (r.list.length === 0) {
    // Never leave the roster empty — spin up a fresh hero.
    const nid = genCharId();
    activeCharId = nid;
    char = JSON.parse(JSON.stringify(DEFAULT_CHARACTER));
    history = [];
    journal = defaultJournal();
    r.list.push({ id: nid, name: char.name || 'New Hero' });
    r.activeId = nid;
    saveRoster(r);
    localStorage.setItem(CHAR_PREFIX + nid, JSON.stringify(char));
    saveHistory();
    saveJournal();
    render();
    renderHistory();
    renderChronicle();
  } else {
    if (id === activeCharId) {
      r.activeId = r.list[0].id;
      saveRoster(r);
      applyActiveCharacter();
    } else {
      saveRoster(r);
    }
  }
  renderRoster();
}

/* ---------- PRE-GENERATED HEROES ---------- */
// Build a full character object from a PREGENS record (skills are stored as {rating,favoured}).
function _pregenToChar(p) {
  const c = JSON.parse(JSON.stringify(DEFAULT_CHARACTER));
  ['name','culture','blessing','calling','shadowPath','patron','standard','age','features'].forEach(k => { c[k] = p[k] || ''; });
  ['strRating','strTN','hrtRating','hrtTN','witRating','witTN','parry','valour','wisdom','armourProt','armourLoad','helmProt','helmLoad','shieldBase','shieldTotal','shieldLoad'].forEach(k => { c[k] = p[k] || 0; });
  c.endMax = p.endMax; c.endCur = p.endMax; c.hopeMax = p.hopeMax; c.hopeCur = p.hopeMax;
  c.armourNotes = p.armourNotes || ''; c.shieldNotes = p.shieldNotes || '';
  c.skills = JSON.parse(JSON.stringify(p.skills || {}));
  c.profs = Object.assign({ Axes: 0, Bows: 0, Spears: 0, Swords: 0 }, p.profs || {});
  c.weapons = JSON.parse(JSON.stringify(p.weapons || []));
  c.rewardsList = JSON.parse(JSON.stringify(p.rewardsList || []));
  c.virtuesList = JSON.parse(JSON.stringify(p.virtuesList || []));
  // Also build the display strings shown in the read-only Rewards/Virtues textareas (render()
  // fills those fields from char.rewards/char.virtues, which the pickers only derive later).
  c.rewards = c.rewardsList.map(r => `${r.name} (${r.type})${r.appliedTo ? ' → ' + r.appliedTo : ''} — ${r.desc}`).join('\n');
  c.virtues = c.virtuesList.map(v => `${v.name} — ${v.desc}`).join('\n');
  c.usefulItems = JSON.parse(JSON.stringify(p.usefulItems || []));
  c.armourRewards = (p.armourRewards || []).slice();
  c.helmRewards = (p.helmRewards || []).slice();
  c.shieldRewards = (p.shieldRewards || []).slice();
  c.prowessAttr = p.prowessAttr || '';
  // Standing Attribute-TN adjustments (Prowess −1, Lifepath Major Event +1). Heroes saved
  // before this existed had the Prowess −1 baked straight into the stored TN, so back-fill
  // it from prowessAttr — the stored TN is already correct, and recomputing now reproduces it.
  if (p.tnAdjust && typeof p.tnAdjust === 'object') {
    c.tnAdjust = { str: parseInt(p.tnAdjust.str) || 0, hrt: parseInt(p.tnAdjust.hrt) || 0, wit: parseInt(p.tnAdjust.wit) || 0 };
  } else {
    c.tnAdjust = { str: 0, hrt: 0, wit: 0 };
    if (c.prowessAttr && c.tnAdjust[c.prowessAttr] !== undefined) c.tnAdjust[c.prowessAttr] = -1;
  }
  // In-flight Fellowship Phase wizard state, so closing the wizard pauses rather than resets.
  c.fpWizardState = (p.fpWizardState && typeof p.fpWizardState === 'object') ? p.fpWizardState : null;
  // Rewards/Virtues earned by a rank-up but not yet chosen (both pickers offer "Skip for now").
  c.pendingRewards = parseInt(p.pendingRewards) || 0;
  c.pendingVirtues = parseInt(p.pendingVirtues) || 0;
  // A Bout of Madness that was triggered but never answered (the prompt is a timed dialog and can
  // be lost). Durable, so the claim control survives a reload — see renderBoutDue.
  c.boutDue = !!p.boutDue;
  c.flyPending = !!p.flyPending;   // a Rearward fall-back whose escape has not been taken yet
  c.flyRound = Number.isFinite(parseInt(p.flyRound)) ? parseInt(p.flyRound) : null;   // …and the round it was taken in
  // Which kind of wound is open: 'severe' (day-counted) · 'moderate' (hours) · 'grievous' (dying).
  c.injuryKind = typeof p.injuryKind === 'string' ? p.injuryKind : (parseInt(p.injuryDays) > 0 ? 'severe' : '');
  c.injuryRested = !!p.injuryRested;
  c.parryAdjust = parseInt(p.parryAdjust) || 0;   // Lifepath Major-Event Parry ±1 (see addParryAdjust)
  c.fellowshipRating = p.patron ? 1 : 0;
  return c;
}
function loadPregen(idx) {
  const p = PREGENS[idx]; if (!p) return;
  saveCharacter();                         // persist the hero we're leaving
  const id = genCharId();
  activeCharId = id;
  char = _pregenToChar(p);
  // TNs follow the one derivation (GOTCHA 19): 20 − Rating at a table, 18 − Rating in Strider Mode,
  // plus standing adjustments (Prowess). The Shire Starter Set sheets print 18 − Rating — the Core
  // Rules' option for short games (p.18) — so loading them as printed gave a table hero solo TNs.
  recomputeAttrTNs();
  history = []; journal = defaultJournal();
  const r = loadRoster() || { activeId: id, list: [] };
  r.list.push({ id, name: char.name }); r.activeId = id; saveRoster(r);
  localStorage.setItem(CHAR_PREFIX + id, JSON.stringify(char));
  saveHistory(); saveJournal();
  if (typeof clearUndo === 'function') clearUndo();
  pruneEmptyHeroes(id);                    // the blank hero it replaces goes
  render(); renderHistory(); renderChronicle();
  const ov = document.getElementById('pregen-overlay'); if (ov) ov.classList.remove('show');
  // On the Story screen the hero card itself shows who you are; the note only covered the choices (understand 2026-12-24).
  const pp = document.getElementById('panel-play');
  if (!(pp && pp.classList.contains('active'))) showToast(char.name + ' is ready to play.');
}
function openPregens() {
  const m = document.getElementById('menu-overlay'); if (m) m.classList.remove('show');
  let ov = document.getElementById('pregen-overlay');
  if (!ov) { ov = document.createElement('div'); ov.id = 'pregen-overlay'; ov.className = 'menu-overlay'; document.body.appendChild(ov); }
  let src = '', items = '';
  PREGENS.forEach((p, i) => {
    if (p.src !== src) { src = p.src; items += `<div class="menu-group" style="margin-top:14px">${escapeHtml(src)}</div>`; }
    const sub = [p.culture, p.calling].filter(Boolean).join(' · ');
    items += `<button onclick="loadPregen(${i})" class="hero-row">
        ${cultureCrest(p.culture, 40, p.name)}
        <span class="hr-txt"><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(sub)}</small>
        <small class="hr-stats">Strength ${p.strRating} · Heart ${p.hrtRating} · Wits ${p.witRating} · Endurance ${p.endMax} · Hope ${p.hopeMax}</small></span></button>`;
  });
  ov.innerHTML = `<div class="menu" style="max-width:420px;width:93%;max-height:90vh;overflow-y:auto">
      <h3 style="margin-top:0">Ready-made heroes</h3>
      <p class="hint" style="text-align:left;margin:0 0 8px">Official ready-made heroes. Tap one to add it to your roster as a new character — your existing heroes aren't affected.</p>
      ${items}
      <button onclick="document.getElementById('pregen-overlay').classList.remove('show')" class="close" style="margin-top:8px">Close</button>
    </div>`;
  ov.classList.add('show');
}

function openRoster() {
  document.getElementById('menu-overlay').classList.remove('show');
  document.getElementById('roster-overlay').classList.add('show');
  renderRoster();
}
function closeRoster() {
  document.getElementById('roster-overlay').classList.remove('show');
}

function renderRoster() {
  const list = document.getElementById('roster-list');
  if (!list) return;
  const r = loadRoster() || { activeId: activeCharId, list: [] };
  const empties = _emptyHeroCount();
  const tidy = document.getElementById('roster-tidy');
  if (tidy) tidy.innerHTML = empties ? `<div class="card callout info roster-tidy"><strong>${empties} empty hero${empties === 1 ? '' : 'es'}</strong> — never built (no name, culture or calling). They come from opening the app on another browser or device.
    <button type="button" class="btn btn-block" onclick="removeEmptyHeroes()">Remove empty heroes</button></div>` : '';
  list.innerHTML = r.list.map(e => {
    const isActive = e.id === r.activeId;
    const data = (e.id === activeCharId) ? char : readSlot(e.id);
    const sub = data ? [data.culture, data.calling].filter(Boolean).join(' · ') : '';
    const endBit = data ? `End ${data.endCur ?? '?'}/${data.endMax ?? '?'} · Hope ${data.hopeCur ?? '?'}/${data.hopeMax ?? '?'}` : '';
    return `<div class="roster-row${isActive ? ' active' : ''}">
      <div style="display:flex;align-items:center;gap:10px">
        ${cultureCrest(data && data.culture, 40, e.name)}
        <div style="flex:1;min-width:0">
          <strong style="font-size:var(--fs-md)">${escapeHtml(e.name || 'New Hero')}</strong>${isActive ? ' <span style="font-size:var(--fs-xs);background:var(--gold);color:#fff;padding:1px 6px;border-radius:var(--r-sm);vertical-align:middle">ACTIVE</span>' : ''}
          ${sub ? `<br><small style="color:var(--text-muted)">${escapeHtml(sub)}</small>` : ''}
          ${endBit ? `<br><small style="color:var(--text-faint)">${escapeHtml(endBit)}</small>` : ''}
        </div>
        ${isActive ? '' : `<button class="btn" onclick="switchCharacter('${e.id}')" style="flex:0 0 auto;margin:0">Play as</button>`}
      </div>
      <div style="display:flex;gap:6px;margin-top:8px">
        <button class="btn btn-secondary" onclick="renameCharacter('${e.id}')" style="flex:1;margin:0">Rename</button>
        <button class="btn btn-secondary" onclick="duplicateCharacter('${e.id}')" style="flex:1;margin:0">Duplicate</button>
        <button class="btn btn-danger" onclick="deleteCharacter('${e.id}')"${r.list.length === 1 ? ' disabled' : ''} style="flex:1;margin:0">Delete</button>
      </div>
    </div>`;
  }).join('');
}

/* ---------- PARTY VIEW (read-only) ---------- */
function openPartyView() {
  document.getElementById('menu-overlay').classList.remove('show');
  document.getElementById('party-view-overlay').classList.add('show');
  // In a cloud campaign → show the LIVE Fellowship (all members' vitals); otherwise the local roster.
  if (typeof Sync !== 'undefined' && Sync.isEnabled() && Sync.currentCampaign()) {
    Sync.subscribeParty(renderPartyViewLive);
  } else {
    renderPartyView();
  }
}
function closePartyView() {
  if (typeof Sync !== 'undefined') Sync.unsubscribeParty(renderPartyViewLive);
  document.getElementById('party-view-overlay').classList.remove('show');
}
// Live campaign party — same table shape as renderPartyView, plus an online dot and role.
function renderPartyViewLive(members, err) {
  const body = document.getElementById('party-view-body');
  if (!body) return;
  if (err) { body.innerHTML = '<div class="hint" style="text-align:center;padding:12px">Could not load the party (permission or network).</div>'; return; }
  const th = 'style="padding:6px 8px;border-bottom:2px solid var(--border);text-align:left;white-space:nowrap"';
  const td = 'style="padding:6px 8px;border-bottom:1px solid var(--border);vertical-align:top"';
  const myUid = (typeof Sync !== 'undefined') ? Sync.uid : null;
  const keys = members ? Object.keys(members) : [];
  const rows = keys.map(uid => {
    const m = members[uid] || {}; const v = m.vitals || {};
    const conds = [v.weary && 'Weary', v.miserable && 'Miserable', v.wounded && 'Wounded', v.dying ? 'DYING' : (v.down && 'Unconscious')].filter(Boolean).join(', ') || '—';
    const dot = m.online ? '🟢' : '⚪';
    return `<tr style="${uid === myUid ? 'background:var(--gold-soft)' : ''}">
      <td ${td}>${dot} <strong>${escapeHtml(v.name || m.displayName || 'Hero')}</strong>${uid === myUid ? ' ★' : ''}<br><small style="color:var(--text-muted)">${m.role === 'loremaster' ? '🎲 Loremaster' : 'Player'}</small></td>
      <td ${td}>${v.endCur ?? '?'}/${v.endMax ?? '?'}</td>
      <td ${td}>${v.hopeCur ?? '?'}/${v.hopeMax ?? '?'}</td>
      <td ${td}>${v.shadow ?? 0}</td>
      <td ${td}>V${v.valour ?? '?'} · W${v.wisdom ?? '?'}</td>
      <td ${td}>${escapeHtml(conds)}</td>
    </tr>`;
  }).join('');
  body.innerHTML = `<p class="hint" style="text-align:left;margin:0 0 8px">🏰 Live campaign party — updates in real time (🟢 online · ⚪ offline).</p>
    <table style="width:100%;border-collapse:collapse;font-size:var(--fs-xs);min-width:480px">
    <thead><tr><th ${th}>Hero</th><th ${th}>End</th><th ${th}>Hope</th><th ${th}>Shadow</th><th ${th}>V/W</th><th ${th}>Conditions</th></tr></thead>
    <tbody>${rows || `<tr><td ${td} colspan="6">No members yet.</td></tr>`}</tbody></table>`;
}

function renderPartyView() {
  const body = document.getElementById('party-view-body');
  if (!body) return;
  const r = loadRoster() || { activeId: activeCharId, list: [] };
  const th = 'style="padding:6px 8px;border-bottom:2px solid var(--border);text-align:left;white-space:nowrap"';
  const td = 'style="padding:6px 8px;border-bottom:1px solid var(--border);vertical-align:top"';
  const rows = r.list.map(e => {
    const d = (e.id === activeCharId) ? char : readSlot(e.id);
    if (!d) return '';
    const totalShadow = (parseInt(d.shadow) || 0) + (parseInt(d.scars) || 0);
    const scarsBit = (parseInt(d.scars) || 0) > 0 ? ` <small style="color:var(--text-faint)">(${d.scars}🗡)</small>` : '';
    const conds = [d.weary && 'Weary', d.miserable && 'Miserable', d.wounded && 'Wounded'].filter(Boolean).join(', ') || '—';
    const active = e.id === r.activeId;
    const sub = [d.culture, d.calling].filter(Boolean).join(' · ');
    return `<tr style="${active ? 'background:var(--gold-soft)' : ''}">
      <td ${td}><strong>${escapeHtml(heroLabel(d))}</strong>${active ? ' ★' : ''}${sub ? `<br><small style="color:var(--text-muted)">${escapeHtml(sub)}</small>` : ''}</td>
      <td ${td}>${d.endCur ?? '?'}/${d.endMax ?? '?'}</td>
      <td ${td}>${d.hopeCur ?? '?'}/${d.hopeMax ?? '?'}</td>
      <td ${td}>${totalShadow}${scarsBit}</td>
      <td ${td}>V${d.valour ?? '?'} · W${d.wisdom ?? '?'}</td>
      <td ${td}>${escapeHtml(conds)}</td>
    </tr>`;
  }).join('');
  body.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:var(--fs-xs);min-width:480px">
    <thead><tr>
      <th ${th}>Hero</th><th ${th}>End</th><th ${th}>Hope</th><th ${th}>Shadow</th><th ${th}>V/W</th><th ${th}>Conditions</th>
    </tr></thead><tbody>${rows}</tbody></table>`;
}

/* ---------- TOAST (P6 — broadcast arrivals & cloud notices) ---------- */
// action (optional): { label, fn } — e.g. an Undo button, so a reversible action can simply
// happen instead of asking "are you sure?" first.
function showToast(msg, action) {
  let wrap = document.getElementById('toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'toast-wrap';
    wrap.className = 'toast-strip';
    document.body.appendChild(wrap);
  }
  const t = document.createElement('div');
  t.setAttribute('role', 'status');
  t.className = 'toast';
  // Round 6: a parchment note with a drawn mark for what it is about
  const m = String(msg), icId = /shadow|dread|despair/i.test(m) ? 'i-moon' : /hope/i.test(m) ? 'i-sparkles' : /endurance|rest|heal|wound/i.test(m) ? 'i-heart'
    : /sav|backup|export|restor/i.test(m) ? 'i-save' : /roll|dice/i.test(m) ? 'i-dice' : /journey|road|travel/i.test(m) ? 'i-road' : /loremaster|table|player/i.test(m) ? 'i-users' : 'i-feather';
  const ic = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ic.setAttribute('class', 'ic toast-ic'); ic.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#' + icId); ic.appendChild(u); t.appendChild(ic);
  const span = document.createElement('span'); span.textContent = m; t.appendChild(span);
  if (action && typeof action.fn === 'function') {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-action'; b.textContent = action.label || 'Undo';
    b.onclick = () => { try { action.fn(); } finally { const w = t.parentNode; t.remove(); const next = w && w.querySelector('.toast.queued'); if (next && next._start) next._start(); } };
    t.appendChild(b); t.style.pointerEvents = 'auto';
  }
  // Round 7: one note at a time — later ones wait their turn, and their clock starts when shown.
  let timer = null, ended = false;
  t._end = () => {
    if (ended) return; ended = true; clearTimeout(timer);
    t.classList.remove('in'); setTimeout(() => { t.remove(); const next = wrap.querySelector('.toast.queued'); if (next && next._start) next._start(); }, 300);
  };
  t._start = () => {
    t.classList.remove('queued');
    requestAnimationFrame(() => { t.classList.add('in'); });
    timer = setTimeout(t._end, action ? 6500 : 4000);
  };
  const shown = wrap.querySelector('.toast:not(.queued)');
  const busy = !!shown;
  if (busy) {
    // A note is news only while it is current: "Round 3 — your turn" must not surface in round 5.
    // Waiting notes without a button are dropped, and a plain note on screen gives way soon.
    wrap.querySelectorAll('.toast.queued').forEach(q => { if (!q.querySelector('.toast-action')) q.remove(); });
    // A note with a button (Undo) is the one to act on now: a plain note on screen gives way at
    // once. It used to wait behind "Your saga has begun." while the mistake it undoes sat there.
    if (action && !shown.querySelector('.toast-action')) { shown.remove(); wrap.appendChild(t); t._start(); return; }
    if (!shown.querySelector('.toast-action') && shown._end) setTimeout(shown._end, 700);
    t.classList.add('queued');
  }
  wrap.appendChild(t);
  if (!busy) t._start();
}

/* ---------- FELLOWSHIP CAMPAIGN (P4) — create/join/leave + live party ---------- */
const _CAMP_INPUT = 'width:100%;padding:7px 9px;margin:4px 0;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--card-bg);color:var(--ink);font-size:var(--fs-md)';
function openCampaign() {
  document.getElementById('menu-overlay').classList.remove('show');
  document.getElementById('campaign-overlay').classList.add('show');
  renderCampaign();
}
function closeCampaign() {
  if (typeof Sync !== 'undefined') Sync.unsubscribeParty(renderCampaignMembers);
  document.getElementById('campaign-overlay').classList.remove('show');
}
function _campRole() { const el = document.getElementById('camp-role'); return el ? el.value : 'player'; }
/** A join code as a person types it: any case, spaces or dashes — "lonely raven 30" works. */
function normJoinCode(raw) { return String(raw || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
function campaignInfo() { try { return JSON.parse(localStorage.getItem('tor2e-campaign-v1')) || {}; } catch (e) { return {}; } }
function joinLink(code) { return location.origin + location.pathname + '#join=' + encodeURIComponent(code || campaignInfo().code || ''); }
function _goToTable() {
  document.getElementById('campaign-overlay').classList.remove('show');
  if (typeof openNavGroup === 'function') openNavGroup('play');
  if (typeof renderPlay === 'function') renderPlay();
}
async function campaignCreate() {
  const name = String((document.getElementById('camp-name') || {}).value || '').trim() || 'Our Fellowship';
  const btn = document.getElementById('camp-create-btn'); if (btn) btn.disabled = true;
  try {
    await Sync.createCampaign(name, 'loremaster');
    _goToTable();
    showToast('Your table is ready. Show the players the code on screen.');
  } catch (e) { alertStyled('The table could not be started: ' + (e && e.message ? e.message : e) + '<br><br>Check that this device is online, then try again.', 'Start a table'); }
  finally { if (btn) btn.disabled = false; renderCampaign(); }
}
async function campaignJoin() {
  const code = normJoinCode((document.getElementById('camp-code') || {}).value);
  if (!code) return alertStyled('Type the code your Loremaster shows you — for example <strong>LONELY-RAVEN-30</strong>. Capitals and dashes do not matter.', 'Join a table');
  const btn = document.getElementById('camp-join-btn'); if (btn) btn.disabled = true;
  try {
    await Sync.joinCampaign(code, _campRole());
    _goToTable();
    showToast(Sync.isLoremaster() ? 'You are a Loremaster at this table.' : 'You are at the table. Keep this screen open — the Loremaster will ask you for rolls here.');
    if (typeof offerTableRules === 'function') await offerTableRules();
  } catch (e) {
    const msg = String(e && e.message ? e.message : e);
    alertStyled(/No campaign found/.test(msg)
      ? `There is no table with the code <strong>${escapeHtml(code)}</strong>. Check it with your Loremaster — every word and the number must match.`
      : 'You could not join: ' + escapeHtml(msg) + '<br><br>Check that this device is online, then try again.', 'Join a table');
  } finally { if (btn) btn.disabled = false; renderCampaign(); }
}
async function campaignLeave() {
  if (!(await confirmStyled('Leave this table? Your hero stays on your phone, and you can join again with the same code.', 'Leave the table', {yes:'Leave the table', no:'Stay'}))) return;
  Sync.leaveCampaign(); renderCampaign(); if (typeof renderPlay === 'function') renderPlay();
}
async function campaignDelete() {
  if (!(await confirmStyled('End this table for everyone? The code stops working and every player is sent back to playing alone. This cannot be undone.', 'End the table', {yes:'End it for everyone', no:'Keep the table'}))) return;
  try { await Sync.deleteCampaign(); renderCampaign(); if (typeof renderPlay === 'function') renderPlay(); }
  catch (e) { alertStyled('Could not end the table: ' + (e && e.message ? e.message : e)); }
}
function campStep(which) {
  ['lm', 'pl'].forEach(k => { const f = document.getElementById('camp-form-' + k); if (f) f.hidden = k !== which; });
  document.querySelectorAll('#campaign-body .camp-choose .opt-card').forEach(b => { const on = b.dataset.step === which; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  const f = document.getElementById(which === 'lm' ? 'camp-name' : 'camp-code'); if (f) setTimeout(() => f.focus(), 30);
}
/** The join code, drawn as a QR code players can scan with their phone camera. */
function renderJoinQr(box, code, size) {
  if (!box) return;
  box.innerHTML = '';
  if (typeof QRCode === 'undefined' || !code) return;
  try { new QRCode(box, { text: joinLink(code), width: size || 160, height: size || 160, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L }); } catch (e) {}
}
function copyJoin(what) {
  const code = campaignInfo().code || '';
  const text = what === 'link' ? joinLink(code) : code;
  const done = () => showToast(what === 'link' ? 'Invite link copied — send it to the players.' : 'Code copied: ' + code);
  try { navigator.clipboard.writeText(text).then(done, () => alertStyled(escapeHtml(text), 'Copy this')); } catch (e) { alertStyled(escapeHtml(text), 'Copy this'); }
}
function renderCampaign() {
  if (typeof refreshPartyPill === 'function') refreshPartyPill();   // keep the header pill in sync
  if (typeof refreshGmUI === 'function') refreshGmUI();             // P6: GM tab is role-controlled in a campaign
  if (typeof tableApplyRole === 'function') tableApplyRole();
  const body = document.getElementById('campaign-body'); if (!body) return;
  const hint = document.getElementById('campaign-cloud-hint');
  const active = (typeof Sync !== 'undefined') && Sync.isEnabled();
  if (hint) hint.textContent = '';
  if (!active) {
    body.innerHTML = `<div class="camp-offline"><strong>This device is not connected.</strong>
      <p>Playing at a table needs every phone online, and the app opened from its web address (not from a saved file). Check the Wi-Fi, then open this again.</p></div>`;
    return;
  }
  const cid = Sync.currentCampaign();
  if (cid) {
    const info = campaignInfo();
    const code = info.code || '';
    const lm = Sync.isLoremaster();
    const name = (typeof Table !== 'undefined' && Table.meta && Table.meta.name) || info.name || 'Your table';
    body.innerHTML = `
      <div class="camp-here">
        <div class="eyebrow">${lm ? 'You are the Loremaster' : 'You are a player'}</div>
        <div class="camp-name">${escapeHtml(name)}</div>
        <div class="camp-code-big" data-bot="join-code" data-bot-code="${escapeHtml(code)}" aria-label="Join code">${escapeHtml(code || '—')}</div>
        <div class="camp-qr" id="camp-qr"></div>
        <p class="hint">${lm ? 'Players scan this, or type the code in <em>Menu → Play at a table</em>.' : 'Others can join with this code too.'}</p>
        <div class="camp-row"><button type="button" class="btn btn-secondary" onclick="copyJoin('code')">Copy code</button><button type="button" class="btn btn-secondary" onclick="copyJoin('link')">Copy invite link</button></div>
        <button type="button" class="btn btn-block" data-bot="camp-go" onclick="_goToTable()">Go to the table</button>
      </div>
      <div class="card"><h3 class="card-title">Who is here</h3><div id="campaign-members"><div class="skel-list" aria-label="Loading"><span class="skel w80"></span><span class="skel w60"></span><span class="skel w40"></span></div></div></div>
      <div class="card"><h3 class="card-title">From the Loremaster</h3><div id="campaign-bcast"><div class="hint">Nothing yet.</div></div></div>
      <details class="camp-danger"><summary>Leave${Sync.isCampaignOwner() ? ' or end' : ''} the table</summary>
        <button type="button" class="btn btn-secondary btn-block" onclick="campaignLeave()">Leave the table</button>
        ${Sync.isCampaignOwner() ? '<button type="button" class="btn btn-quiet btn-block danger" onclick="campaignDelete()">End the table for everyone</button>' : ''}
      </details>`;
    renderJoinQr(document.getElementById('camp-qr'), code, 150);
    Sync.subscribeParty(renderCampaignMembers);
    renderBroadcastFeed(Sync.lastBroadcasts ? Sync.lastBroadcasts() : []);
  } else {
    body.innerHTML = `
      <p class="camp-lead">One person tells the story — the <strong>Loremaster</strong>. Everyone else plays a hero on their own phone.</p>
      <div class="camp-choose">
        <button type="button" class="opt-card" data-bot="camp-step" data-bot-step="lm" data-step="lm" aria-pressed="false" onclick="campStep('lm')"><strong>I tell the story</strong><small>Start a table and invite the players</small></button>
        <button type="button" class="opt-card" data-bot="camp-step" data-bot-step="pl" data-step="pl" aria-pressed="false" onclick="campStep('pl')"><strong>I play a hero</strong><small>Join with the code your Loremaster shows you</small></button>
      </div>
      <div id="camp-form-lm" class="camp-form" hidden>
        <label for="camp-name">Name your table</label>
        <input type="text" id="camp-name" data-bot="camp-name" placeholder="e.g. The Lonely Mountain" autocomplete="off">
        <button type="button" class="btn btn-block" id="camp-create-btn" data-bot="camp-create" onclick="campaignCreate()">Start the table</button>
        <p class="hint">You get a code and a QR code to show the players.</p>
      </div>
      <div id="camp-form-pl" class="camp-form" hidden>
        <label for="camp-code">The code on the Loremaster's screen</label>
        <input type="text" id="camp-code" data-bot="camp-code" placeholder="e.g. LONELY-RAVEN-30" autocomplete="off" autocapitalize="characters" spellcheck="false">
        <button type="button" class="btn btn-block" id="camp-join-btn" data-bot="camp-join" onclick="campaignJoin()">Join the table</button>
        <p class="hint">${(typeof isUnbuiltHero === 'function' && isUnbuiltHero(char))
          ? 'You have no hero yet: you choose one as soon as you join.'
          : `Your hero comes with you: <strong>${escapeHtml(typeof heroLabel === 'function' ? heroLabel(char) : (char.name || 'your hero'))}</strong>. Switch heroes first in <em>Menu → Your heroes</em> if you want another.`}</p>
        <details class="camp-more"><summary>I am a second Loremaster</summary>
          <select id="camp-role" data-native><option value="player">Join as a player</option><option value="loremaster">Join as a Loremaster</option></select>
        </details>
      </div>`;
  }
}
// Header pill: live "🏰 online/total" while in a campaign; hidden otherwise. Persistent subscription.
function updatePartyPill(members) {
  const pill = document.getElementById('campaign-pill'); if (!pill) return;
  const inC = (typeof Sync !== 'undefined') && Sync.isEnabled() && Sync.currentCampaign();
  if (!inC || !members) { pill.style.display = 'none'; return; }
  const keys = Object.keys(members);
  const online = keys.filter(k => members[k] && members[k].online).length;
  pill.style.display = '';
  pill.textContent = '🏰 ' + online + '/' + keys.length;
  pill.title = 'Fellowship campaign — ' + online + ' online of ' + keys.length + ' member(s). Tap to open.';
}
function refreshPartyPill() {
  if (typeof Sync === 'undefined') return;
  const pill = document.getElementById('campaign-pill');
  if (Sync.isEnabled() && Sync.currentCampaign()) { Sync.subscribeParty(updatePartyPill); }
  else { Sync.unsubscribeParty(updatePartyPill); if (pill) pill.style.display = 'none'; }
}

// P6: broadcast feed (rendered into the campaign overlay and the GM tab, whichever is open).
function renderBroadcastFeed(msgs) {
  const boxes = [document.getElementById('campaign-bcast'), document.getElementById('gm-bcast-feed')].filter(Boolean);
  if (!boxes.length) return;
  const html = (msgs && msgs.length)
    ? msgs.slice().reverse().map(m => `<div style="padding:5px 0;border-bottom:1px solid var(--border)">
        <span style="font-size:var(--fs-xs);color:var(--text-muted)">${m.ts ? new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''} · ${escapeHtml(m.from || 'Loremaster')}</span><br>
        <span style="font-size:var(--fs-sm)">${escapeHtml(m.text || '')}</span></div>`).join('')
    : '<div class="hint">No broadcasts yet.</div>';
  boxes.forEach(b => { b.innerHTML = html; });
}

function renderCampaignMembers(members, err) {
  const box = document.getElementById('campaign-members'); if (!box) return;
  if (err) { box.innerHTML = '<div class="hint">Could not load who is here (check the connection).</div>'; return; }
  const keys = members ? Object.keys(members) : [];
  if (!keys.length) { box.innerHTML = '<div class="hint">Nobody yet.</div>'; return; }
  const myUid = (typeof Sync !== 'undefined') ? Sync.uid : null;
  keys.sort((a, b) => ((members[b] || {}).role === 'loremaster') - ((members[a] || {}).role === 'loremaster'));
  box.innerHTML = keys.map(uid => {
    const m = members[uid] || {}; const v = m.vitals || {};
    const lm = m.role === 'loremaster';
    return `<div class="camp-member${m.online === false ? ' off' : ''}"><span class="dot" aria-hidden="true"></span>
      <span><strong>${lm ? 'Loremaster' : escapeHtml(v.name || m.displayName || 'Hero')}</strong>${uid === myUid ? ' <em>(you)</em>' : ''}
      <small>${lm ? 'tells the story' : `Endurance ${v.endCur ?? '?'}/${v.endMax ?? '?'} · Hope ${v.hopeCur ?? '?'}/${v.hopeMax ?? '?'}`}${m.online === false ? ' · away' : ''}</small></span></div>`;
  }).join('');
}

/* ---------- BIG-SCREEN TABLE MODE (U11) ----------
   Full-screen display for a TV or a tablet in the middle of the table. At a table (a campaign) it
   shows what the table is doing: the phase and the Loremaster's words, rolls being asked for,
   every hero, the fight or the road, the latest rolls, and the join code. Out of a campaign it
   shows the heroes on this device and the encounter. Leaving must always be possible: a Back
   button at the top (below the phone's status bar — the old Close sat under it on an iPhone in
   app mode, where it could not be tapped) and at the bottom, Escape, and the phone's own Back. */
let _tableModeTimer = null;
function openTableMode() {
  document.getElementById('menu-overlay').classList.remove('show');
  renderTableMode();
  document.getElementById('table-mode-overlay').classList.add('show');
  document.body.classList.add('bigscreen-on');
  clearInterval(_tableModeTimer);
  _tableModeTimer = setInterval(renderTableMode, 2000);
  try { window.history.pushState({ tor2eBigScreen: 1 }, ''); } catch (e) {}
}
function closeTableMode() {
  const wasOpen = document.getElementById('table-mode-overlay').classList.contains('show');
  document.getElementById('table-mode-overlay').classList.remove('show');
  document.body.classList.remove('bigscreen-on');
  clearInterval(_tableModeTimer); _tableModeTimer = null;
  if (wasOpen) { try { if (window.history.state && window.history.state.tor2eBigScreen) window.history.back(); } catch (e) {} }
}
// The phone's own Back gesture closes the big screen instead of leaving the app.
window.addEventListener('popstate', () => {
  const ov = document.getElementById('table-mode-overlay');
  if (ov && ov.classList.contains('show')) { ov.classList.remove('show'); document.body.classList.remove('bigscreen-on'); clearInterval(_tableModeTimer); _tableModeTimer = null; }
});
function _bsMeter(cls, cur, max, extra) {
  const c = parseInt(cur) || 0, m = Math.max(1, parseInt(max) || 0);
  return `<div class="tv-meter ${cls}"><div class="tv-fill" style="width:${Math.max(0, Math.min(100, 100 * c / m))}%"></div>${extra || ''}<span>${cur ?? '?'}<small>/${max ?? '?'}</small></span></div>`;
}
function _bsHero(name, v, opts) {
  const o = opts || {};
  const sh = parseInt(v.shadow) || 0, hm = Math.max(1, parseInt(v.hopeMax) || 0);
  const dying = !!v.dying, down = v.down || (parseInt(v.endCur) || 0) <= 0;
  const chips = [dying ? 'Dying' : down && 'Unconscious', v.weary && 'Weary', v.miserable && 'Miserable', v.wounded && 'Wounded'].filter(Boolean)
    .map(t => `<span class="tv-chip">${t}</span>`).join('');
  // Round 8: a portrait oval with the culture's figure beside the name and meters
  const sil = v.culture && typeof cultureSilhouette === 'function' ? cultureSilhouette(v.culture).replace('class="silhouette"', 'class="silhouette tv-sil"') : '';
  return `<div class="tv-hero${o.now ? ' now' : ''}${o.off ? ' off' : ''}${sil ? ' has-portrait' : ''}">${sil ? `<div class="tv-portrait" aria-hidden="true">${sil}</div>` : ''}<div class="tv-body">
    <div class="tv-name">${v.culture && typeof cultureCrest === 'function' ? `<span class="tv-crest" aria-hidden="true">${cultureCrest(v.culture, 30, name)}</span>` : ''}${escapeHtml(name)}${o.tag ? `<small>${escapeHtml(o.tag)}</small>` : ''}</div>
    <div class="tv-lab">Endurance</div>${_bsMeter('end', v.endCur, v.endMax)}
    <div class="tv-lab">Hope${sh ? ` · Shadow ${sh}` : ''}</div>${_bsMeter('hope', v.hopeCur, v.hopeMax, sh ? `<div class="tv-shadow" style="width:${Math.min(100, 100 * sh / hm)}%"></div>` : '')}
    ${chips ? `<div class="tv-chips">${chips}</div>` : ''}${o.now ? '<div class="tv-now">Acting now</div>' : ''}</div></div>`;
}
function renderTableMode() {
  const body = document.getElementById('table-mode-body'); if (!body) return;
  const titleEl = document.getElementById('tv-title');
  const atTable = typeof tableActive === 'function' && tableActive();
  const en = (typeof enc === 'function') ? enc() : (char.encounter || {});
  const foes = (en && en.active && (en.foes || [])) || [];
  let html = '';
  if (atTable) {
    const info = campaignInfo();
    if (titleEl) titleEl.textContent = (Table.meta && Table.meta.name) || info.name || 'The table';
    const ph = TABLE_PHASES[_tblPhase()];
    html += `<div class="tv-phase">${typeof phaseArt === 'function' ? phaseArt(_tblPhase()) : ''}<div class="tv-eyebrow">Now</div><div class="tv-phase-name">${escapeHtml(ph.label)}</div>
      ${Table.state.note ? `<div class="tv-note">“${escapeHtml(Table.state.note)}”</div>` : ''}</div>`;
    // A roll call everyone has answered is over: the big screen kept the arrival's Travel call up
    // into the Fellowship Phase (playtest 6, L3).
    const _answered = c => { const n = new Set(Table.feed.filter(f => f.callId === c.id).map(f => f.uid || f.name)).size; return n >= (c.who === 'all' ? Math.max(1, _tblPlayers().length) : 1); };
    const calls = Object.keys(Table.calls).map(id => Object.assign({ id }, Table.calls[id])).filter(c => !c.closed && c.kind !== 'foe-attack' && !_answered(c));
    if (calls.length) html += `<div class="tv-calls">${calls.map(c => {
      const who = c.who === 'all' ? 'Everyone' : _tblPlayerName(c.who);
      const done = Table.feed.filter(f => f.callId === c.id).map(f => `${escapeHtml(f.name)} ${/SUCCESS/.test(f.outcome || '') ? '✓' : '✗'}`).join(' · ');
      return `<div class="tv-call"><strong>Roll ${escapeHtml(c.skill)}</strong> <span>${escapeHtml(who)}</span>${done ? `<small>${done}</small>` : ''}</div>`;
    }).join('')}</div>`;
    const inFight = _tblPhase() === 'combat' || en.active;
    const now = inFight && typeof tableTurnNow === 'function' ? tableTurnNow() : null;
    const players = _tblPlayers();
    html += `<div class="tv-grid">${players.map(m => _bsHero((m.vitals || {}).name || m.displayName || 'Hero', m.vitals || {}, { now: now && now.uid === m.uid, off: m.online === false, tag: inFight && (m.vitals || {}).stance ? (m.vitals.stance[0].toUpperCase() + m.vitals.stance.slice(1)) : '' })).join('') || '<div class="tv-empty">Waiting for the players to join.</div>'}</div>`;
    const j = _tj();
    if (j.active) html += `<div class="tv-section"><div class="tv-eyebrow">The road</div>${_tjProgressHtml(j)}</div>`;
    const recent = Table.feed.slice(-5).reverse();
    if (recent.length) html += `<div class="tv-section"><div class="tv-eyebrow">Latest rolls</div>${recent.map(f => `<div class="tv-feed"><strong>${escapeHtml(f.name || '')}</strong> ${escapeHtml(f.text || '')}</div>`).join('')}</div>`;
  } else {
    if (titleEl) titleEl.textContent = 'Heroes on this device';
    const r = loadRoster() || { activeId: activeCharId, list: [] };
    html += `<div class="tv-grid">${r.list.map(e => {
      const d = (e.id === activeCharId) ? char : readSlot(e.id); if (!d) return '';
      return _bsHero(heroLabel(d), { endCur: d.endCur, endMax: d.endMax, hopeCur: d.hopeCur, hopeMax: d.hopeMax, shadow: (parseInt(d.shadow) || 0) + (parseInt(d.scars) || 0), weary: d.weary, miserable: d.miserable, wounded: d.wounded, culture: d.culture }, { tag: e.id === activeCharId ? 'playing now' : '' });
    }).join('')}</div>`;
  }
  const living = foes.filter(f => !f.slain);
  if (living.length) html += `<div class="tv-section"><div class="tv-eyebrow">The fight · round ${en.round || 1}</div><div class="tv-grid foes">${living.map(f =>
    `<div class="tv-hero foe has-portrait"><div class="tv-portrait foe-p" aria-hidden="true">${typeof foeSilhouette === 'function' ? foeSilhouette(f, 'tv-foe-sil') : ''}</div><div class="tv-body"><div class="tv-name">${escapeHtml(f.name)}</div><div class="tv-lab">Endurance</div>${_bsMeter('foe', f.endCur, f.endMax)}${(parseInt(f.hateMax) || 0) > 0 ? `<div class="tv-lab">${/resolve/i.test(f.hateLabel || '') ? 'Resolve' : 'Hate'}</div>${_bsMeter('hate', f.hateCur, f.hateMax)}` : ''}${f.wounded ? '<div class="tv-chips"><span class="tv-chip">Wounded</span></div>' : ''}</div></div>`).join('')}</div></div>`;
  if (atTable) html += `<div class="tv-join"><span>Join this table</span><strong>${escapeHtml(campaignInfo().code || '')}</strong><div id="tv-qr"></div></div>`;
  body.innerHTML = html;
  if (atTable) renderJoinQr(document.getElementById('tv-qr'), campaignInfo().code, 120);
}

/* ---------- CAMPAIGN TIMELINE (U15) ----------
   A lightweight, all-modes per-hero event log (separate from the solo Chronicle's prose journal).
   Captured at funnel points (adj → Shadow/Scars/Valour/Wisdom; session XP; Fellowship Phase).
   Stored on char.timeline so it exports/syncs with the hero. */
const TIMELINE_ICON = { xp: '📈', shadow: '🌑', scars: '🗡', rank: '⭐', fp: '🌿', note: '•' };
function logTimeline(type, text) {
  if (!char) return;
  if (!Array.isArray(char.timeline)) char.timeline = [];
  char.timeline.unshift({ ts: Date.now(), type: type || 'note', text: String(text || '') });
  if (char.timeline.length > TIMELINE_KEEP) char.timeline.length = TIMELINE_KEEP;
  saveCharacter();
}
function openTimeline() {
  document.getElementById('menu-overlay').classList.remove('show');
  renderTimeline();
  document.getElementById('timeline-overlay').classList.add('show');
}
function closeTimeline() { document.getElementById('timeline-overlay').classList.remove('show'); }
async function clearTimeline() {
  if (!await confirmStyled('Clear this hero’s entire campaign timeline? This cannot be undone.', 'Clear Timeline', {yes:'Clear timeline', no:'Keep it'})) return;
  char.timeline = []; saveCharacter(); renderTimeline();
}
function renderTimeline() {
  const body = document.getElementById('timeline-body'); if (!body) return;
  const list = Array.isArray(char.timeline) ? char.timeline : [];
  if (!list.length) { body.innerHTML = '<div class="hint" style="text-align:center;padding:10px">No events yet. Session XP, Shadow/Scar gains, Valour/Wisdom rank-ups and Fellowship Phases will appear here.</div>'; return; }
  body.innerHTML = list.map(ev =>
    `<div style="display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--border);font-size:var(--fs-xs)">
      <span style="flex:0 0 auto">${TIMELINE_ICON[ev.type] || '•'}</span>
      <span style="flex:1">${escapeHtml(ev.text)}<br><small style="color:var(--text-muted)">${new Date(ev.ts).toLocaleString()}</small></span></div>`).join('');
}

/* ---------- SHARE VIA LINK / QR ---------- */
// Trim a character down to only the fields that differ from the default schema — keeps the
// shared payload as small as possible.
/** Play records, not the hero: these are what made a played hero's share link 15,000 characters
    (well past the 1,200 the QR gate allows) — the journey's whole event log, the campaign
    timeline, past councils, an in-progress fight. Someone receiving your hero wants the hero. */
const SHARE_OMIT = ['timeline', 'councilHistory', 'encounter', 'rollStats',
  // A share link transfers the HERO. These are the state of a session in progress — a live
  // journey, an open council or endeavour, a battle, the saga's prose — and they kept the link
  // five times over the 1,200-character gate the QR needs, so a played hero could not be shared
  // by code at all. The receiving player starts their own session with this hero.
  'journey', 'council', 'skillEndeavour', 'battle', 'mission', 'saga', 'fpWizardState',
  // …and the play record the redesigns added since: the last few rolls, a fall-back in progress,
  // what this Fellowship Phase has spent. None of it is the hero.
  'recentRolls', 'flyPending', 'flyRound', 'fpSpend', 'fpModeActive', 'milestonesDue', 'moriaFpRest', 'moriaFpUndertakings'];

function characterDelta(c) {
  const d = {};
  for (const k in c) {
    if (k === '_boutPrompted') continue;  // transient UI flag
    if (SHARE_OMIT.indexOf(k) !== -1) continue;
    if (JSON.stringify(c[k]) !== JSON.stringify(DEFAULT_CHARACTER[k])) d[k] = c[k];
  }
  // Skill notes are the player's own marginalia and can run long; keep them, but not the
  // Chronicle-sized ones (the journal already travels separately, in the full JSON export).
  if (d.skillNotes && JSON.stringify(d.skillNotes).length > 600) delete d.skillNotes;
  // A song the hero wrote is the hero's (it is sung in play); its words stay home, its name travels.
  if (Array.isArray(d.songs)) { d.songs = d.songs.map(x => ({ type: x.type, title: x.title })); if (!d.songs.length) delete d.songs; }
  // Skills are 18 objects of {rating, favoured} — around 700 characters of JSON on a played
  // hero, which alone put the link over the QR gate. Ship them as one ordered string instead:
  // "3F,2,0,…" in SKILL_ORDER, decoded by migrateCharacter.
  if (d.skills && typeof d.skills === 'object') {
    d._sk = SKILL_ORDER.map(n => {
      const sk = d.skills[n] || {};
      return (parseInt(sk.rating) || 0) + (sk.favoured ? 'F' : '');
    }).join(',');
    delete d.skills;
  }
  // The Rewards and Virtues text boxes are written from their lists; when they still match, the
  // list alone travels and the import writes the text again (shareTextFromLists).
  if (d.rewards && d.rewards === _rewardsText(c.rewardsList)) delete d.rewards;
  if (d.virtues && d.virtues === _virtuesText(c.virtuesList)) delete d.virtues;
  // Gear rows carry empty notes, descriptions and Reward lists; they travel without them.
  const _bare = o => { const r = {}; for (const k in o) { const v = o[k]; if (v === '' || (Array.isArray(v) && !v.length)) continue; r[k] = v; } return r; };
  ['weapons', 'usefulItems'].forEach(k => { if (Array.isArray(d[k])) d[k] = d[k].map(x => (x && typeof x === 'object') ? _bare(x) : x); });
  if (c.name) d.name = c.name;            // always carry the name for the import prompt
  return d;
}
function _rewardsText(list) { return (list || []).map(r => `${r.name} (${r.type})${r.appliedTo ? ' → ' + r.appliedTo : ''} — ${r.desc}`).join('\n'); }
function _virtuesText(list) { return (list || []).map(v => `${v.name} — ${v.desc}`).join('\n'); }
function shareTextFromLists(obj) {
  (obj.weapons || []).forEach(w => { if (w && typeof w === 'object') { if (w.notes === undefined) w.notes = ''; if (!Array.isArray(w.rewards)) w.rewards = []; } });
  (obj.usefulItems || []).forEach(u => { if (u && typeof u === 'object' && u.desc === undefined) u.desc = ''; });
  if (!obj.rewards && (obj.rewardsList || []).length) obj.rewards = _rewardsText(obj.rewardsList);
  if (!obj.virtues && (obj.virtuesList || []).length) obj.virtues = _virtuesText(obj.virtuesList);
  return obj;
}
// UTF-8-safe URL-safe base64.
function encodeShare(obj) {
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeShare(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return JSON.parse(decodeURIComponent(escape(atob(s))));
}
/* A played hero's JSON is ~2,000 characters — base64 alone puts the link over the 1,200 a QR
   can carry. Where the browser can (Safari 16.4+, Chrome 80+), the link is deflated first and
   marked with a leading "z" (plain base64 of JSON always begins "ey", so the two never clash). */
async function encodeShareZ(obj) {
  if (typeof CompressionStream === 'undefined') return encodeShare(obj);
  try {
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    const buf = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return 'z' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch (e) { return encodeShare(obj); }
}
async function decodeShareAny(s) {
  if (s.charAt(0) !== 'z') return decodeShare(s);
  if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot open a compressed share link.');
  let b = s.slice(1).replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
  const bin = atob(b), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const txt = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  return JSON.parse(txt);
}
function shareBaseUrl() {
  // location.origin is "null" for file:// — fall back to the full href minus hash/query.
  if (location.origin && location.origin !== 'null') return location.origin + location.pathname;
  return location.href.split('#')[0].split('?')[0];
}

let _shareCode = '';
async function openShare() {
  document.getElementById('menu-overlay').classList.remove('show');
  _shareCode = await encodeShareZ(characterDelta(char));
  const link = shareBaseUrl() + '#import=' + _shareCode;
  document.getElementById('share-name').textContent = char.name || 'this hero';
  document.getElementById('share-link').value = link;
  const bytes = link.length;
  document.getElementById('share-size').textContent = `Link length: ${bytes} characters`;
  renderShareQR(link, bytes);
  document.getElementById('share-overlay').classList.add('show');
}
function closeShare() { document.getElementById('share-overlay').classList.remove('show'); }

function copyShareLink() { copyToClipboard(document.getElementById('share-link').value, 'Link copied!'); }
function copyShareCode() { copyToClipboard(_shareCode, 'Code copied!'); }

function copyToClipboard(text, okMsg) {
  const done = () => alert(okMsg);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
  } else { fallbackCopy(text, done); }
}
function fallbackCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.focus(); ta.select();
  try { document.execCommand('copy'); done(); } catch(e) { alert('Copy failed — select the text manually.'); }
  document.body.removeChild(ta);
}

function renderShareQR(link, bytes) {
  const wrap = document.getElementById('share-qr-wrap');
  if (!wrap) return;
  wrap.innerHTML = '';
  // QR realistically scans only for modest payloads; beyond that the code is too dense.
  const MAX_QR = 1200;
  if (bytes > MAX_QR) {
    wrap.innerHTML = `<div style="padding:14px;border:1px dashed var(--border);border-radius:var(--r-sm);font-size:var(--fs-xs);color:var(--text-muted)">
      📷 This character is too detailed for a scannable QR code (${bytes} chars). Use <strong>Copy Link</strong> or <strong>Copy Code Only</strong> instead — paste it on the other device's import screen.</div>`;
    return;
  }
  if (typeof QRCode === 'undefined') {
    wrap.innerHTML = `<div style="padding:14px;border:1px dashed var(--border);border-radius:var(--r-sm);font-size:var(--fs-xs);color:var(--text-muted)">QR generator unavailable — use the link or code.</div>`;
    return;
  }
  try {
    const box = document.createElement('div');
    box.style.cssText = 'display:inline-block;padding:10px;background:#fff;border-radius:var(--r-sm)';
    wrap.appendChild(box);
    // Error-correction level L — lowest redundancy → smallest, most-scannable code for link payloads.
    new QRCode(box, {
      text: link,
      width: 260,
      height: 260,
      colorDark: '#000000',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.L
    });
    const cap = document.createElement('div');
    cap.style.cssText = 'font-size:var(--fs-xs);color:var(--text-muted);margin-top:6px';
    cap.textContent = 'Scan to import on another device.';
    wrap.appendChild(cap);
  } catch (e) {
    wrap.innerHTML = `<div style="padding:14px;border:1px dashed var(--border);border-radius:var(--r-sm);font-size:var(--fs-xs);color:var(--text-muted)">This character is too detailed for a scannable QR code — use the link or code instead.</div>`;
  }
}

// Import a character from a shared #import=… hash on first load.
async function importFromHash() {
  const m = location.hash.match(/[#&]import=([^&]+)/);
  if (!m) return;
  // Clear the hash immediately so a refresh doesn't re-prompt. NOTE: `history` is the global
  // roll-history array in this app — must use window.history here.
  try { window.history.replaceState(null, '', location.pathname + location.search); } catch(e) { location.hash = ''; }
  let payload;
  try { payload = await decodeShareAny(m[1]); } catch(e) { alert('That shared link is invalid or corrupted.'); return; }
  if (!validCharacterShape(payload)) { alert('That shared link does not contain a TOR2E character.'); return; }
  const obj = shareTextFromLists(migrateCharacter(payload));
  if (!await confirmStyled(`Import shared character <strong>${escapeHtml(obj.name || 'New Hero')}</strong>?<br><br>It will be added as a new hero on this device — nothing is overwritten.`, '🔗 Import Shared Character', {yes:'Add this hero', no:'Not now'})) return;
  saveCharacter();                       // persist current hero
  const id = genCharId();
  activeCharId = id;
  char = obj;
  history = [];
  journal = defaultJournal();
  saveCharacter();                       // creates slot + roster entry, makes it active
  saveHistory();
  saveJournal();
  pruneEmptyHeroes(id);                  // the blank hero it replaces goes
  render();
  renderHistory();
  renderChronicle();
  alert(`Imported "${obj.name || 'New Hero'}" and switched to them.`);
}

function historyKey() { return ROLLS_PREFIX + (activeCharId || 'v1'); }

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(historyKey())) || [];
  } catch(e) { return []; }
}

function saveHistory() {
  localStorage.setItem(historyKey(), JSON.stringify(history.slice(0, ROLL_KEEP)));
}

/* ============================================
   CHRONICLE (journaling) — per-hero
   ============================================ */
// Entry types. label = on-screen tag; ascii = portable Lonelog symbol used in Markdown export.
const JOURNAL_TYPES = {
  action:      { ascii: '@',  label: 'Action' },
  question:    { ascii: '?',  label: 'Question' },
  oracle:      { ascii: '~',  label: 'Oracle' },
  roll:        { ascii: 'd:', label: 'Roll' },
  result:      { ascii: '->', label: 'Result' },
  consequence: { ascii: '=>', label: 'Consequence' },
  status:      { ascii: '%',  label: 'Status' },
  milestone:   { ascii: '#',  label: 'Milestone' },
  event:       { ascii: '!',  label: 'Event' },
  prompt:      { ascii: '>',  label: 'Prompt' },
  note:        { ascii: '*',  label: 'Note' }
};
function defaultJournal() {
  return {
    scenes: [],     // { id, title, date:{year,month,day,phase}, ts }
    entries: [],    // blocks: { id, sceneId, kind:'prose'|'auto', type, text, source, ts, date }
    combats: [],    // { id, sceneId, foeName, endMax, endCur, hateMax, hateCur, eaStart, rounds:[{hero,foe}], active, outcome, date } — legacy
    combatGroups: [], // { id, sceneId, title, renamed, collapsed, ongoing, startSnap:{end,hope,shadow}, summary } — folds an encounter's log lines under one heading
    activeCombatId: null, // the open combat group (blocks logged while set get block.combatId = this)
    threads: [],    // { id, title, status:'open'|'closed', notes, opened, closed }
    npcs: [],       // { id, name, where, notes }
    clock: { year: 2965, month: 'Astron', day: 1, phase: 'Adventuring' },
    settings: { ojc: true, dice: true, status: true, advancement: true },  // dice on (every roll logs to the open scene)
    activeSceneId: null
  };
}
// Shire-Reckoning months (12 × 30 days). Season derived from month.
const SHIRE_MONTHS = ['Afteryule','Solmath','Rethe','Astron','Thrimidge','Forelithe','Afterlithe','Wedmath','Halimath','Winterfilth','Blotmath','Foreyule'];
function monthSeason(month) {
  const i = SHIRE_MONTHS.indexOf(month);
  if (i < 0) return 'Spring';
  if (i === 0 || i === 1 || i === 11) return 'Winter';   // Afteryule, Solmath, Foreyule
  if (i <= 4) return 'Spring';                            // Rethe, Astron, Thrimidge
  if (i <= 7) return 'Summer';                            // Forelithe, Afterlithe, Wedmath
  return 'Autumn';                                        // Halimath, Winterfilth, Blotmath
}
function ordinal(n) {
  n = parseInt(n) || 0;
  const s = ['th','st','nd','rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
function journalKey() { return JOURNAL_PREFIX + (activeCharId || 'v1'); }
function loadJournal() {
  try {
    const raw = JSON.parse(localStorage.getItem(journalKey()));
    if (raw && typeof raw === 'object') {
      const j = { ...defaultJournal(), ...raw };
      if (!Array.isArray(j.scenes)) j.scenes = [];
      if (!Array.isArray(j.entries)) j.entries = [];
      if (!Array.isArray(j.combats)) j.combats = [];
      j.combats.forEach(c => { if (!c.foe || typeof c.foe !== 'object') c.foe = { atkDice: 2, atkDmg: 4, atkInj: 14, atkTN: 14 }; });  // adversary attack profile
      if (!Array.isArray(j.combatGroups)) j.combatGroups = [];
      if (j.activeCombatId === undefined) j.activeCombatId = null;
      if (!Array.isArray(j.threads)) j.threads = [];
      if (!Array.isArray(j.npcs)) j.npcs = [];
      j.clock = { ...defaultJournal().clock, ...(j.clock || {}) };
      // Migrate a legacy {year,season,day} clock to {year,month,day}.
      if (!j.clock.month) {
        const seasonMonth = { Winter: 'Afteryule', Spring: 'Astron', Summer: 'Forelithe', Autumn: 'Halimath' };
        j.clock.month = seasonMonth[j.clock.season] || 'Astron';
      }
      delete j.clock.season;
      j.settings = { ...defaultJournal().settings, ...(j.settings || {}) };
      // One-time flip: existing journals had dice-capture off by default; turn it on once so
      // combat & skill rolls log to the scene. Respected afterward (the toggle still saves).
      if (!j._diceOnMigrated) { j.settings.dice = true; j._diceOnMigrated = true; }
      // Migrate flat (pre-scene) entries into one starting scene, in chronological order.
      const orphans = j.entries.filter(e => !e.sceneId);
      if (orphans.length && j.scenes.length === 0) {
        const oldest = orphans[orphans.length - 1];  // legacy entries were stored newest-first
        const sc = { id: genCharId(), title: 'Earlier entries', date: oldest.date || { ...j.clock }, ts: '' };
        j.scenes.push(sc);
        j.entries = orphans.slice().reverse().map(e => ({
          ...e, sceneId: sc.id, kind: (e.source && e.source.startsWith('auto:')) ? 'auto' : 'prose'
        }));
        j.activeSceneId = sc.id;
      }
      j.entries.forEach(e => { if (!e.kind) e.kind = (e.source && e.source.startsWith('auto:')) ? 'auto' : 'prose'; });
      if (!j.activeSceneId && j.scenes.length) j.activeSceneId = j.scenes[j.scenes.length - 1].id;
      return j;
    }
  } catch(e) {}
  return defaultJournal();
}
function saveJournal() {
  try { localStorage.setItem(journalKey(), JSON.stringify(journal)); } catch(e) {}
}

/* ----- scenes & blocks ----- */
function nowStamp() { return new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
// Snapshot of the hero's vitals at scene start (the paper "state line"). Shadow includes Scars.
function captureState() {
  return {
    endCur: parseInt(char.endCur) || 0, endMax: parseInt(char.endMax) || 0,
    hopeCur: parseInt(char.hopeCur) || 0, hopeMax: parseInt(char.hopeMax) || 0,
    shadow: (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0),
    eye: parseInt(char.eyeAwareness) || 0
  };
}
function stateLabel(s) {
  if (!s) return '';
  return `End ${s.endCur}/${s.endMax} · Hope ${s.hopeCur}/${s.hopeMax} · Shadow ${s.shadow} · Eye ${s.eye}`;
}
function journalActiveScene() { return journal.scenes.find(s => s.id === journal.activeSceneId) || null; }
function ensureActiveScene() {
  let sc = journalActiveScene();
  if (!sc) {
    sc = { id: genCharId(), title: `${ordinal(journal.clock.day)} ${journal.clock.month}`, date: { ...journal.clock }, ts: nowStamp(), state: captureState() };
    journal.scenes.push(sc);
    journal.activeSceneId = sc.id;
  }
  return sc;
}
async function newScene() {
  const frame = await promptStyled('Frame the scene — where, when, what’s at stake:', '', 'New Scene', 'e.g. Dusk at the Forsaken Inn — the watcher rises to leave');
  if (frame === null) return;  // cancelled
  const sc = { id: genCharId(), title: (frame.trim() || `${ordinal(journal.clock.day)} ${journal.clock.month}`), date: { ...journal.clock }, ts: nowStamp(), state: captureState() };
  journal.scenes.push(sc);
  journal.activeSceneId = sc.id;
  saveJournal();
  renderChronicle();
  const ta = document.getElementById('ch-compose'); if (ta) ta.focus();
}
function setActiveScene(id) {
  journal.activeSceneId = id;
  saveJournal(); renderChronicle();
  const ta = document.getElementById('ch-compose'); if (ta) ta.focus();
}
function toggleSceneCollapse(id) {
  const sc = journal.scenes.find(s => s.id === id); if (!sc) return;
  sc.collapsed = !sc.collapsed; saveJournal(); renderChronicleTimeline();
}
// Move a block up/down among its scene-siblings in the global entries array.
function moveBlock(id, dir) {
  const e = journal.entries; const i = e.findIndex(b => b.id === id); if (i < 0) return;
  const sid = e[i].sceneId; let j = i + dir;
  while (j >= 0 && j < e.length && e[j].sceneId !== sid) j += dir;
  if (j < 0 || j >= e.length || e[j].sceneId !== sid) return;  // no sibling that way
  const tmp = e[i]; e[i] = e[j]; e[j] = tmp;
  saveJournal(); renderChronicleTimeline();
}
function jumpToScene(id) {
  if (!id) return;
  const sc = journal.scenes.find(s => s.id === id);
  if (sc && sc.collapsed) { sc.collapsed = false; saveJournal(); renderChronicleTimeline(); }
  const el = document.getElementById('ch-scene-' + id);
  const pg = el && el.closest('.ch-page'), b = pg && pg.parentNode;
  if (b) { b.scrollTo({ left: pg.offsetLeft - b.offsetLeft, behavior: 'auto' }); chFolio(); b.scrollIntoView({ block: 'nearest' }); }
  else if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
// Scene generator (a journaling aid, not a Strider Mode rule). Produces a structured Middle-earth
// scene frame — Where · Who/What · Happening · Mood — chosen from a context that reads your state:
// journeying → wilderness/road scenes; otherwise a settled/respite context; and when the Shadow
// runs high or the Eye is near its Hunt threshold, a peril overlay lets dread creep in.
const SCENE_GEN = {
  travel: {
    where: ['a leaning standing-stone where the path forks', 'the dark eaves of an ancient wood', 'a fog-bound fen where the ground is never sure', 'a tumbled bridge above a swift, cold stream', 'an old road half-swallowed by grass and years', 'a windswept ridge with the land laid bare below', 'a hollow beneath the roots of a great fallen tree', 'a deserted wayside shelter, its hearth long cold', 'a ford where the water runs grey and quick', 'a cairn-topped hill that the birds avoid'],
    who: ['a wary stranger who keeps one hand near a blade', 'no one — but fresh tracks crossing your own', 'a frightened beast fleeing something behind it', 'a lone figure watching from a far hilltop', 'travellers who draw together at your approach', 'a hooded wanderer who will not meet your eye', 'birds that scatter all at once, startled by the unseen', 'an old soul who knows this country and its dangers', 'the marks of a camp, abandoned in haste', 'a voice on the wind, too faint to name'],
    what: ['you must find shelter before the light fails', 'the way ahead is blocked, and another must be found', 'you cross sign of those you seek — or those who seek you', 'the weather turns hard against you', 'two paths offer themselves, and neither is kind', 'you stumble on something half-buried and old', 'a small mercy presents itself — will you spare the time?', 'weariness or hunger forces a hard choice', 'you glimpse a light where no light should be', 'the silence itself seems to be waiting'],
    mood: ['weary but watchful', 'a fragile, listening quiet', 'the land feels emptied of its old songs', 'mist and failing half-light', 'cold, and the promise of worse', 'a brief, undeserved beauty']
  },
  rest: {
    where: ['a smoky common-room loud with other folk', 'a quiet chamber lent to you for the night', 'the worn steps before a hall of stone', 'a market lane winding down to dusk', 'a walled garden gone half to seed', 'the gate of the settlement, watched by tired guards', 'a small fire in a sheltered camp, the dark close around', 'a bench beneath an old tree where elders gather', 'a stable or storeroom where you have made your bed', 'a high window that looks back over the land you crossed'],
    who: ['your host, generous but full of questions', 'an old acquaintance you did not expect to find', 'a guarded official who measures every word', 'a teller of rumours eager for a fresh ear', 'a child who has watched you since you came', 'a messenger who has been seeking you by name', 'a weary companion who needs your counsel', 'a stranger whose courtesy hides a colder purpose', 'an old one who remembers the days before the Shadow', 'someone in need, who has no one else to ask'],
    what: ['you are asked for news of the road behind you', 'a rumour reaches you that you cannot ignore', 'an old debt — or an old kindness — is recalled', 'you must win the trust of one who doubts you', 'a quiet hour to mend gear, body, and heart', 'an unwelcome question you would rather not answer', 'a chance to learn what the wise here know', 'a parting, or a promise, before you go on', 'you overhear what was not meant for your ears', 'the comfort here makes the leaving harder'],
    mood: ['warm, but watchful', 'open-handed and kind', 'tense beneath the courtesy', 'a hard-won, fragile peace', 'busy and indifferent to your troubles', 'heavy with things unsaid']
  },
  peril: {
    who: ['a servant of the Enemy, hunting with purpose', 'watching eyes you can feel but cannot place', 'a thing that should be long dead, and is not', 'a fell voice that seems to know your name', 'orc-sign, fresh and far too many', 'a shadow that moves against the wind', 'a creature of the old dark, woken and hungry', 'one who was a friend, now changed and cold'],
    what: ['you are hunted, and the net is drawing tight', 'dread settles on you without visible cause', 'something bars the way that means you only harm', 'a trap closes — flight or a stand, choose now', 'the Shadow reaches for your heart; hold fast', 'you must abandon something, or someone, to live', 'the Enemy’s eye turns this way for a moment', 'a betrayal, small or great, comes to light'],
    mood: ['dread, cold and patient', 'a waiting malice in the air', 'the dark pressing close at the firelight’s edge', 'menace, and no clear way out', 'the weight of the Eye, far off but felt']
  }
};
function rollWritingPrompt() {
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shadow = (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0);
  const hopeMax = parseInt(char.hopeMax) || 0;
  const hunt = typeof huntThreshold === 'function' ? huntThreshold(char) : 16;
  const eye = parseInt(char.eyeAwareness) || 0;
  const solo = (typeof isSolo === 'function') && isSolo();
  const perilous = (hopeMax > 0 && shadow >= Math.ceil(hopeMax * 0.5)) || (solo && eye >= hunt);
  const ctx = (char.journey && char.journey.active) ? SCENE_GEN.travel : SCENE_GEN.rest;
  const src = perilous ? SCENE_GEN.peril : ctx;
  const line = `🎬 Scene — Where: ${pick(ctx.where)}. Who/What: ${pick(src.who)}. Happening: ${pick(src.what)}. Mood: ${pick(src.mood)}.`;
  pushBlock('auto', 'prompt', line, 'manual');  // a describable scene seed (not gated by toggles)
  renderChronicle();
}
// Inline Chronicle oracle — ask the Strider-Mode Telling Table / Lore Table without leaving the tab.
function chronicleAsk() {
  const qEl = document.getElementById('ch-oracle-q');
  const q = (qEl?.value || '').trim();
  const chance = document.getElementById('ch-oracle-chance')?.value || 'middling';
  _tellingResult(q, chance);   // logs the structured line into the open scene
  if (qEl) qEl.value = '';
  renderChronicle();
}
function chronicleLore() {
  const row = _randomLoreRow();
  pushBlock('auto', 'oracle', `Lore → ${row.action} / ${row.aspect} / ${row.focus}`, 'manual');
  renderChronicle();
}
async function renameScene(id) {
  const sc = journal.scenes.find(s => s.id === id); if (!sc) return;
  const t = await promptStyled('Scene title / frame:', sc.title || '', 'Rename Scene');
  if (t === null) return;
  sc.title = t.trim() || sc.title; saveJournal(); renderChronicle();
}
/** Clear the whole Chronicle — every scene and entry — keeping the calendar and settings.
    Download first if you want a copy; Undo puts it all back. */
async function clearChronicle() {
  const n = (journal.entries || []).length, sc = (journal.scenes || []).length;
  if (!n && !sc) { showToast('The Chronicle is already empty.'); return; }
  const ok = await confirmStyled(`This removes all ${sc} scene${sc === 1 ? '' : 's'} and ${n} entr${n === 1 ? 'y' : 'ies'} from ${escapeHtml(typeof heroLabel === 'function' ? heroLabel(char) : (char.name || 'this hero'))}'s Chronicle. The date (Tale of Years) is kept.<br><br>Tap <strong>⬇ Story</strong> first if you want a copy. You can undo straight after.`,
    'Clear the Chronicle', { yes: 'Clear the Chronicle', no: 'Keep it' });
  if (!ok) return;
  const before = JSON.stringify(journal);
  const fresh = defaultJournal();
  fresh.clock = { ...journal.clock }; fresh.settings = { ...journal.settings };
  journal = fresh;
  saveJournal();
  if (typeof playClearFeed === 'function') playClearFeed();
  if (typeof Sync !== 'undefined' && Sync.queuePush) try { Sync.queuePush(activeCharId); } catch (e) {}
  renderChronicle();
  if (typeof render === 'function') render();
  showToast('The Chronicle is cleared.', { label: 'Undo', fn: () => {
    try { journal = JSON.parse(before); } catch (e) { return; }
    saveJournal(); renderChronicle(); if (typeof render === 'function') render();
  } });
}
async function deleteScene(id) {
  if (!await confirmStyled('Delete this whole scene and all its entries?', 'Delete Scene', {yes:'Delete scene', no:'Keep scene'})) return;
  journal.scenes = journal.scenes.filter(s => s.id !== id);
  journal.entries = journal.entries.filter(e => e.sceneId !== id);
  if (journal.activeSceneId === id) journal.activeSceneId = journal.scenes.length ? journal.scenes[journal.scenes.length - 1].id : null;
  saveJournal(); renderChronicle();
}
// Push a block into the open scene (creating one if needed).
function pushBlock(kind, type, text, source) {
  if (!text || !text.trim()) return null;
  const sc = ensureActiveScene();
  journal.entries.push({
    id: genCharId(), sceneId: sc.id, kind,
    type: JOURNAL_TYPES[type] ? type : 'note',
    text: text.trim(), source: source || 'manual',
    combatId: journal.activeCombatId || null,  // folds into the open combat group, if any
    ts: nowStamp(), date: { ...journal.clock }
  });
  if (journal.entries.length > 3000) journal.entries.shift();
  saveJournal();
  return journal.entries[journal.entries.length - 1].id;   // truthy, and lets a later line be written right after it
}
/** Your own words, written straight after a given journal line (or at the end of the open scene). */
function journalWriteAfter(entryId, text) {
  text = String(text || '').trim(); if (!text) return null;
  const idx = entryId ? journal.entries.findIndex(e => e.id === entryId) : -1;
  if (idx < 0) return pushBlock('prose', 'note', text, 'manual');
  const anchor = journal.entries[idx];
  let at = idx + 1;   // after any words already written for that line
  while (at < journal.entries.length && journal.entries[at].kind === 'prose' && journal.entries[at].after === entryId) at++;
  const e = { id: genCharId(), sceneId: anchor.sceneId, kind: 'prose', type: 'note', text, source: 'manual', after: entryId,
              combatId: anchor.combatId || null, ts: nowStamp(), date: anchor.date || { ...journal.clock } };
  journal.entries.splice(at, 0, e);
  saveJournal();
  if (typeof renderChronicle === 'function') try { renderChronicle(); } catch (x) {}
  return e.id;
}
/* "The story so far": the Journal book opened as a sheet over Play. The real book is moved in and
   back again, so turning pages, jumping and editing all work as they do on the Journal tab. */
let _storySheetHome = null;
function openStorySheet() {
  const tl = document.getElementById('ch-timeline'), slot = document.getElementById('story-sheet-slot'), ov = document.getElementById('story-sheet-overlay');
  if (!tl || !slot || !ov) return;
  if (!_storySheetHome) { _storySheetHome = document.createComment('home:ch-timeline'); tl.parentNode.insertBefore(_storySheetHome, tl); }
  slot.appendChild(tl);
  ov.classList.add('show');
  renderChronicleTimeline();
  if (typeof sfx === 'function') try { sfx('page'); } catch (e) {}
}
function closeStorySheet() {
  const tl = document.getElementById('ch-timeline'), ov = document.getElementById('story-sheet-overlay');
  if (tl && _storySheetHome && _storySheetHome.parentNode) _storySheetHome.parentNode.insertBefore(tl, _storySheetHome);
  if (ov) ov.classList.remove('show');
  renderChronicleTimeline();
}
function addProseToScene() {
  const ta = document.getElementById('ch-compose');
  if (!ta || !ta.value.trim()) return;
  pushBlock('prose', 'note', ta.value, 'manual');
  ta.value = '';
  renderChronicle();
  // Show the page the line went onto (the book stayed on whatever page you had turned back to).
  const el = document.getElementById('ch-scene-' + journal.activeSceneId);
  const pg = el && el.closest('.ch-page'), b = pg && pg.parentNode;
  if (b) { b.scrollTo({ left: pg.offsetLeft - b.offsetLeft, behavior: 'auto' }); chFolio(); }
}
/**
 * Auto-capture a mechanical event into the open Chronicle scene as a dimmed `kind:'auto'` block.
 * Gated by the per-bucket toggle in `journal.settings`. Called from the oracle/journey/council,
 * dice, status (Shadow/condition), and advancement paths.
 * @param {('ojc'|'dice'|'status'|'advancement')} bucket  which auto-capture toggle gates this
 * @param {string} type  a JOURNAL_TYPES key (oracle/roll/status/milestone/…)
 * @param {string} text  the line to log
 */
function journalAuto(bucket, type, text) {
  if (!journal || !journal.settings || journal.settings[bucket] === false) return;
  // ▶ Play tells this moment in its own words, and that sentence is the journal line: the roll or
  // oracle line underneath it would write the same thing a second (and third) time.
  if ((window._playTells || 0) > 0 && (bucket === 'ojc' || bucket === 'dice')) return;
  pushBlock('auto', type, text, 'auto:' + bucket);
  const panel = document.getElementById('panel-chronicle');
  if (panel && panel.classList.contains('active')) renderChronicle();
}

/** Run fn while ▶ Play is the one telling it: its roll and oracle lines stay out of the journal
    (Play's own sentence goes in instead). Works for plain and async functions. */
function playTells(fn) {
  window._playTells = (window._playTells || 0) + 1;
  let r;
  try { r = fn(); } catch (e) { window._playTells--; throw e; }
  if (r && typeof r.then === 'function') return r.finally(() => { window._playTells--; });
  window._playTells--;
  return r;
}

/* ----- block edit / delete ----- */
let _editingBlockId = null;
let _describingId = null;
function editBlock(id) { _editingBlockId = id; _describingId = null; renderChronicleTimeline(); const ta = document.getElementById('ch-edit-' + id); if (ta) { ta.focus(); } }
function cancelBlockEdit() { _editingBlockId = null; renderChronicleTimeline(); }
function saveBlockEdit(id) {
  const ta = document.getElementById('ch-edit-' + id);
  if (ta) { const b = journal.entries.find(e => e.id === id); if (b && ta.value.trim()) b.text = ta.value.trim(); }
  _editingBlockId = null; saveJournal(); renderChronicleTimeline();
}
// "Describe" a roll result — opens an inline box and inserts the prose right AFTER that result.
function describeBlock(id) { _describingId = id; _editingBlockId = null; renderChronicleTimeline(); const ta = document.getElementById('ch-desc-' + id); if (ta) ta.focus(); }
function cancelDescribe() { _describingId = null; renderChronicleTimeline(); }
function saveDescribe(id) {
  const ta = document.getElementById('ch-desc-' + id);
  const idx = journal.entries.findIndex(e => e.id === id);
  if (ta && ta.value.trim() && idx >= 0) {
    const anchor = journal.entries[idx];
    journal.entries.splice(idx + 1, 0, {
      id: genCharId(), sceneId: anchor.sceneId, kind: 'prose', type: 'note',
      text: ta.value.trim(), source: 'manual', combatId: anchor.combatId || null, ts: nowStamp(), date: anchor.date || { ...journal.clock }
    });
  }
  _describingId = null; saveJournal(); renderChronicleTimeline();
}
// Opt-in demo so the play-log layout is obvious on first open. The example is normal data — edit or delete freely.
function loadSampleChronicle() {
  const sc = { id: genCharId(), title: 'The Forsaken Inn (example)', date: { ...journal.clock }, ts: nowStamp(), state: captureState() };
  journal.scenes.push(sc); journal.activeSceneId = sc.id;
  const mk = (kind, type, text, source) => ({ id: genCharId(), sceneId: sc.id, kind, type, text, source: source || (kind === 'auto' ? 'auto:ojc' : 'manual'), ts: nowStamp(), date: { ...journal.clock } });
  journal.entries.push(mk('prose', 'note', 'Dusk. The common room empties; a hooded watcher rises to leave.'));
  journal.entries.push(mk('auto', 'oracle', 'Q: Is the yard empty? · Telling Table (Middling) → No, but… a drowsing stablehand', 'auto:ojc'));
  journal.entries.push(mk('prose', 'note', 'I slip out after him, keeping to the shadows along the stable wall.'));
  journal.entries.push(mk('auto', 'roll', 'Stealth 2d WIT — 17 vs 16 → Success (1✦)', 'auto:dice'));
  journal.entries.push(mk('prose', 'note', 'He never marks me. Under his saddle: a folded note in a cipher I half-know.'));
  journal.combats.push({ id: genCharId(), sceneId: sc.id, foeName: 'Footpad', endMax: 8, endCur: 0, hateMax: 2, hateCur: 1,
    rounds: [{ hero: 'Forward · Long sword · 18 → 6 dmg', foe: 'Cudgel · Miss' }, { hero: 'Long sword · 14 → 4 dmg (slain)', foe: '—' }],
    active: false, outcome: 'Foe slain', date: { ...journal.clock } });
  saveJournal(); renderChronicle();
}
async function deleteChronicleEntry(id) {
  if (!await confirmStyled('Delete this entry?', 'Delete Entry', {yes:'Delete entry', no:'Keep entry'})) return;
  journal.entries = journal.entries.filter(e => e.id !== id);
  if (_editingBlockId === id) _editingBlockId = null;
  saveJournal(); renderChronicleTimeline();
}

/* ----- clock (Shire-Reckoning calendar) ----- */
function setChronicleClock() {
  journal.clock.year = Math.max(0, parseInt(document.getElementById('ch-year').value) || 0);
  journal.clock.day = Math.min(30, Math.max(1, parseInt(document.getElementById('ch-day').value) || 1));
  journal.clock.month = document.getElementById('ch-month').value || 'Astron';
  journal.clock.phase = document.getElementById('ch-phase').value || 'Adventuring';
  saveJournal();
  renderChronicle();
}
// Advance N days, rolling over months (30/mo) and the year (after Foreyule).
function advanceChronicleDay(n) {
  let day = (parseInt(journal.clock.day) || 1) + n;
  let mi = SHIRE_MONTHS.indexOf(journal.clock.month); if (mi < 0) mi = 3;
  let year = parseInt(journal.clock.year) || 0;
  while (day > 30) { day -= 30; mi++; if (mi > 11) { mi = 0; year++; } }
  while (day < 1) { day += 30; mi--; if (mi < 0) { mi = 11; year--; } }
  journal.clock.day = day; journal.clock.month = SHIRE_MONTHS[mi]; journal.clock.year = year;
  saveJournal(); renderChronicleClock();
}
function advanceChronicleMonth() {
  let mi = SHIRE_MONTHS.indexOf(journal.clock.month); if (mi < 0) mi = 3;
  mi++; if (mi > 11) { mi = 0; journal.clock.year = (parseInt(journal.clock.year) || 0) + 1; }
  journal.clock.month = SHIRE_MONTHS[mi];
  saveJournal(); renderChronicleClock();
}
function markYule() {
  // Yule turns the year: roll to 1 Afteryule of the next year.
  journal.clock.year = (parseInt(journal.clock.year) || 0) + 1;
  journal.clock.month = 'Afteryule';
  journal.clock.day = 1;
  saveJournal(); renderChronicleClock();
  journalAuto('advancement', 'milestone', `Yule — the year turns. It is now ${journal.clock.year}.`);
}
function setChronicleToggles() {
  journal.settings.ojc = document.getElementById('ch-set-ojc').checked;
  journal.settings.dice = document.getElementById('ch-set-dice').checked;
  journal.settings.status = document.getElementById('ch-set-status').checked;
  journal.settings.advancement = document.getElementById('ch-set-advancement').checked;
  saveJournal();
}

/* ----- render ----- */
function renderChronicle() {
  const _clr = document.getElementById('ch-clear-btn');
  if (_clr) _clr.hidden = !(journal.entries || []).length && !(journal.scenes || []).length;
  renderChronicleClock();
  // "Writing in" label above the compose box
  const lbl = document.getElementById('ch-active-scene');
  if (lbl) {
    const sc = journalActiveScene();
    lbl.innerHTML = sc
      ? `Writing in: <span style="color:var(--ink)">${escapeHtml(sc.title)}</span> <span style="color:var(--text-faint);font-weight:400">· ${dateLabel(sc.date)}</span>`
      : 'No scene open — tap “+ New Scene”, or just write below and a scene begins automatically.';
  }
  renderChronicleTimeline();
  const s = journal.settings || {};
  ['ojc','dice','status','advancement'].forEach(k => {
    const el = document.getElementById('ch-set-' + k);
    if (el) el.checked = s[k] !== false;
  });
}
function renderChronicleClock() {
  const y = document.getElementById('ch-year'); if (!y) return;
  y.value = journal.clock.year;
  document.getElementById('ch-day').value = journal.clock.day;
  const monthSel = document.getElementById('ch-month');
  if (monthSel) {
    if (monthSel.options.length === 0) monthSel.innerHTML = SHIRE_MONTHS.map(m => `<option>${m}</option>`).join('');
    monthSel.value = journal.clock.month;
  }
  document.getElementById('ch-phase').value = journal.clock.phase;
  const readout = document.getElementById('ch-date-readout');
  if (readout) readout.textContent = dateLabel(journal.clock);
  const wheel = document.getElementById('ch-wheel');
  if (wheel && typeof seasonWheel === 'function') {
    const mo = journal.clock.month, mi = typeof mo === 'number' ? mo : (SHIRE_MONTHS.indexOf(mo) + 1);
    wheel.innerHTML = seasonWheel(mi || 1, journal.clock.day) + `<div class="cw-lab"><strong>${escapeHtml(String(mo))}</strong><span>Day ${parseInt(journal.clock.day) || 1} · ${escapeHtml(String(journal.clock.year))}</span></div>`;
  }
  // The clock card now sits at the bottom of the tab (play sequence: write first), so mirror the
  // date into a one-line stamp at the top — the date stays visible without leading with an editor.
  const top = document.getElementById('ch-date-top');
  if (top) top.textContent = '📅 ' + dateLabel(journal.clock);
}
function dateLabel(d) {
  if (!d) return '';
  // New Shire-calendar form {year,month,day}; falls back to legacy {year,season,day}.
  if (d.month) {
    // The Shire's month names mean nothing to a newcomer: give the month it falls in (understand 2026-12-24).
    const i = SHIRE_MONTHS.indexOf(d.month), ours = ['January','February','March','April','May','June','July','August','September','October','November','December'][i];
    return `${monthSeason(d.month)}, ${ordinal(d.day)} ${d.month}${ours ? ` (about ${ours})` : ''} ${d.year}${d.phase === 'Fellowship' ? ' · Fellowship' : ''}`;
  }
  return `${d.season || ''}, Day ${d.day}, Year ${d.year}${d.phase === 'Fellowship' ? ' · Fellowship' : ''}`;
}
function toggleBlkTools(btn) {
  const row = btn.closest('.ch-row'); if (!row) return;
  const on = row.classList.toggle('tools-on');
  btn.setAttribute('aria-expanded', on ? 'true' : 'false');
}
function renderChronicleTimeline() {
  const wrap = document.getElementById('ch-timeline');
  if (!wrap) return;
  const q = (document.getElementById('ch-search')?.value || '').toLowerCase().trim();
  const countEl = document.getElementById('ch-count');
  if (countEl) countEl.textContent = journal.scenes.length ? `(${journal.scenes.length} scene${journal.scenes.length === 1 ? '' : 's'})` : '';
  if (journal.scenes.length === 0) {
    wrap.innerHTML = emptyState('No scenes yet — tap “+ New Scene”, or just start writing below.', 'feather', { label: 'Load an example scene', fn: 'loadSampleChronicle()' });
    return;
  }
  // Jump-to-scene selector (only worth showing past a couple of scenes).
  let html = '';
  if (journal.scenes.length > 2) {
    html += `<select onchange="jumpToScene(this.value);this.selectedIndex=0" style="width:100%;margin-bottom:8px;font-size:var(--fs-xs);padding:4px 6px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg-deep);color:var(--ink)">
      <option value="">↪ Jump to scene…</option>
      ${journal.scenes.slice().reverse().map(s => `<option value="${s.id}">${escapeHtml(s.title)}</option>`).join('')}
    </select>`;
  }
  const editTextarea = (b) => `<div style="padding:4px 8px">
      <textarea id="ch-edit-${b.id}" rows="3" style="width:100%;padding:6px;border:1px solid var(--gold);border-radius:var(--r-sm);background:var(--bg-deep);color:var(--ink);font-size:var(--fs-md);line-height:1.5">${escapeHtml(b.text)}</textarea>
      <div style="display:flex;gap:6px;margin-top:4px">
        <button onclick="saveBlockEdit('${b.id}')" class="add-row-btn" style="background:var(--gold);font-size:var(--fs-xs);flex:1">Save</button>
        <button onclick="cancelBlockEdit()" class="add-row-btn" style="background:var(--btn-secondary-bg);font-size:var(--fs-xs);flex:1">Cancel</button>
      </div>
    </div>`;
  // Five tools under every line (▲ ▼ ✎ describe edit ×) made the journal read like a form. They
  // now sit behind one quiet "⋯" per line (always shown on a device with a mouse, on hover).
  const blkMore = `<button class="blk-more" type="button" aria-label="Edit this line" title="Edit, move or delete this line" aria-expanded="false" onclick="toggleBlkTools(this)">Edit</button>`;
  // The same button on every line: name it by the line's first words, so a screen reader can tell them apart.
  const moreFor = b => blkMore.replace('aria-label="Edit this line"', `aria-label="Edit the line: ${escapeHtml(String(b.text || '').replace(/<[^>]+>/g, '').slice(0, 40))}"`);
  const moveBtns = (id) => `<button onclick="moveBlock('${id}',-1)" title="Move up" style="flex:0 0 auto;background:none;border:none;color:var(--text-faint);cursor:pointer;font-size:var(--fs-xs)">▲</button><button onclick="moveBlock('${id}',1)" title="Move down" style="flex:0 0 auto;background:none;border:none;color:var(--text-faint);cursor:pointer;font-size:var(--fs-xs)">▼</button>`;
  // Storybook: a book — one page per scene, oldest first, opening on the scene being written.
  const pages = [];
  journal.scenes.forEach(sc => {
    const pageStart = html.length;
    const blocks = journal.entries.filter(e => e.sceneId === sc.id);
    const shown = q ? blocks.filter(b => (b.text || '').toLowerCase().includes(q)) : blocks;
    if (q && shown.length === 0 && !sc.title.toLowerCase().includes(q)) return;  // scene filtered out
    const active = sc.id === journal.activeSceneId;
    const collapsed = !!sc.collapsed;
    const sceneCombats = (journal.combats || []).filter(c => c.sceneId === sc.id && !c.active);
    html += `<div id="ch-scene-${sc.id}" class="ch-scene-h" style="margin:10px 0 4px;padding:6px 8px;background:var(--gold-soft);border-radius:var(--r-sm);display:flex;align-items:center;gap:6px">
      <button onclick="toggleSceneCollapse('${sc.id}')" title="${collapsed ? 'Show this chapter' : 'Fold this chapter away'}" aria-label="${collapsed ? 'Show' : 'Fold away'} the chapter ${escapeHtml(sc.title || '')}" style="flex:0 0 auto;background:none;border:none;cursor:pointer;color:var(--ink);font-size:var(--fs-xs)">${collapsed ? '▸ Show' : '▾ Fold'}</button>
      ${typeof dateSeal === 'function' ? dateSeal(sc.date) : ''}
      <div style="flex:1;min-width:0">
        <div class="ch-date">${dateLabel(sc.date)}</div>
        <div class="ch-title" style="font-weight:700;color:var(--ink);font-size:var(--fs-sm)">${escapeHtml(sc.title)}${active && !(char.saga && char.saga.ended) ? ' <span style="font-size:var(--fs-xs);background:var(--gold);color:#fff;padding:1px 5px;border-radius:var(--r-sm);vertical-align:middle;white-space:nowrap">Writing here</span>' : ''}${collapsed ? ` <span style="font-size:var(--fs-xs);color:var(--text-faint);font-weight:400">(${blocks.length})</span>` : ''}</div>
        <div class="ch-state" style="font-size:var(--fs-xs);color:var(--text-faint)">${sc.state ? stateLabel(sc.state) : ''}</div>
      </div>
      <span class="ch-sc-acts">${active ? '' : `<button onclick="setActiveScene('${sc.id}')" title="Write here" aria-label="Write here — in the chapter ${escapeHtml(sc.title || '')}" style="background:none;border:1px solid var(--border);border-radius:var(--r-sm);font-size:var(--fs-xs);padding:2px 6px;cursor:pointer;color:var(--ink)">Write here</button>`}
      <button onclick="renameScene('${sc.id}')" title="Rename this chapter" aria-label="Rename the chapter ${escapeHtml(sc.title || '')}" style="background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:var(--fs-xs)">✎ Rename</button>
      <button onclick="deleteScene('${sc.id}')" title="Delete this chapter" aria-label="Delete the chapter ${escapeHtml(sc.title || '')}" style="background:none;border:none;cursor:pointer;color:var(--text-faint);font-size:var(--fs-xs)">× Delete</button></span>
    </div>`;
    if (collapsed) { pages.push({ id: sc.id, title: sc.title, html: html.slice(pageStart) }); html = html.slice(0, pageStart); return; }
    // Interleaved play-log: blocks in written order — a dimmed roll result, then its description.
    if (shown.length === 0 && sceneCombats.length === 0) {
      html += `<div style="padding:6px 10px;font-size:var(--fs-xs);color:var(--text-faint)">${q ? '(no matching lines)' : 'Nothing written here yet — tap the feather to write the first line, or play on in the Story.'}</div>`;
    }
    // Round 7: the first line of prose in each scene opens with an illuminated letter
    const firstProseId = (shown.find(x => x.kind === 'prose') || {}).id;
    // Render a single block (prose or dimmed auto line), incl. its inline edit/describe boxes.
    const renderOne = (b) => {
      if (_editingBlockId === b.id) return editTextarea(b);
      if (b.kind === 'prose') {
        return `<div class="ch-row" style="display:flex;gap:4px;padding:2px 10px 6px;align-items:flex-start">
          <div class="ch-p${b.id === firstProseId ? ' ch-first' : ''}" style="flex:1;min-width:0;line-height:1.55;white-space:pre-wrap">${escapeHtml(b.text)}</div>
          ${moreFor(b)}<span class="blk-tools">${moveBtns(b.id)}
          <button onclick="editBlock('${b.id}')" title="Edit" style="flex:0 0 auto;background:none;border:none;color:var(--text-faint);cursor:pointer;font-size:var(--fs-xs)">✎</button>
          <button onclick="deleteChronicleEntry('${b.id}')" title="Delete" style="flex:0 0 auto;background:none;border:none;color:var(--text-faint);cursor:pointer;font-size:var(--fs-sm)">×</button></span>
        </div>`;
      }
      const t = JOURNAL_TYPES[b.type] || JOURNAL_TYPES.note;
      let h = `<div class="ch-auto ch-row" style="display:flex;gap:6px;padding:5px 10px 1px;align-items:baseline;opacity:0.72">
          ${['oracle', 'milestone', 'question'].includes(b.type) ? `<span class="ch-tag" style="flex:0 0 auto;font-size:var(--fs-xs);font-weight:700;color:var(--text-muted)">${t.label}</span>` : ''}
          <span style="flex:1;min-width:0;font-size:var(--fs-xs);font-style:italic;color:var(--text-muted)">${escapeHtml(b.text)}</span>
          ${moreFor(b)}<span class="blk-tools">${moveBtns(b.id)}
          <button onclick="describeBlock('${b.id}')" title="Describe below" style="flex:0 0 auto;background:none;border:none;color:var(--text-faint);cursor:pointer;font-size:var(--fs-xs)">✎ describe</button>
          <button onclick="editBlock('${b.id}')" title="Edit line" style="flex:0 0 auto;background:none;border:none;color:var(--text-faint);cursor:pointer;font-size:var(--fs-xs)">edit</button>
          <button onclick="deleteChronicleEntry('${b.id}')" title="Delete" style="flex:0 0 auto;background:none;border:none;color:var(--text-faint);cursor:pointer;font-size:var(--fs-sm)">×</button></span>
        </div>`;
      if (_describingId === b.id) {
        h += `<div style="padding:2px 10px 6px 22px">
            <textarea id="ch-desc-${b.id}" rows="2" placeholder="Describe what happens…" style="width:100%;padding:6px;border:1px solid var(--gold);border-radius:var(--r-sm);background:var(--bg-deep);color:var(--ink);font-size:var(--fs-md);line-height:1.5"></textarea>
            <div style="display:flex;gap:6px;margin-top:4px">
              <button onclick="saveDescribe('${b.id}')" class="add-row-btn" style="background:var(--gold);font-size:var(--fs-xs);flex:1">Add description</button>
              <button onclick="cancelDescribe()" class="add-row-btn" style="background:var(--btn-secondary-bg);font-size:var(--fs-xs);flex:1">Cancel</button>
            </div>
          </div>`;
      }
      return h;
    };
    // Walk blocks in written order, folding each run of same-combatId blocks under one heading.
    let bi = 0;
    while (bi < shown.length) {
      const b = shown[bi];
      const cid = b.combatId;
      if (cid) {
        let bj = bi; const run = [];
        while (bj < shown.length && shown[bj].combatId === cid) { run.push(shown[bj]); bj++; }
        const g = (journal.combatGroups || []).find(x => x.id === cid);
        const title = g ? g.title : '⚔️ Combat';
        const hasOpen = run.some(rb => rb.id === _editingBlockId || rb.id === _describingId);
        const showCollapsed = (g ? g.collapsed !== false : true) && !hasOpen;
        const summary = g && !g.ongoing && g.summary ? g.summary : '';
        html += `<div style="margin:5px 0;border:1px solid var(--gold-soft);border-radius:var(--r-sm);overflow:hidden">
            <div style="display:flex;align-items:center;gap:6px;padding:5px 8px;background:var(--gold-soft);cursor:pointer" onclick="toggleCombatGroup('${cid}')">
              <span style="font-size:var(--fs-xs);color:var(--ink)">${showCollapsed ? '▸' : '▾'}</span>
              <span style="flex:1;min-width:0;font-weight:700;font-size:var(--fs-xs);color:var(--ink)">${escapeHtml(title)}${g && g.ongoing ? ' <span style="font-size:var(--fs-xs);background:var(--red);color:#fff;padding:1px 5px;border-radius:var(--r-sm);vertical-align:middle">LIVE</span>' : ''}</span>
              ${summary ? `<span style="font-size:var(--fs-xs);color:var(--text-muted);text-align:right">${escapeHtml(summary)}</span>` : ''}
              <button onclick="event.stopPropagation();renameCombatGroup('${cid}')" title="Rename" style="background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:var(--fs-xs)">✎</button>
            </div>`;
        if (showCollapsed) html += `<div style="padding:3px 10px;font-size:var(--fs-xs);color:var(--text-faint)">${run.length} line${run.length !== 1 ? 's' : ''} — tap to expand</div>`;
        else { html += `<div style="padding:2px 0">`; run.forEach(rb => { html += renderOne(rb); }); html += `</div>`; }
        html += `</div>`;
        bi = bj;
      } else {
        html += renderOne(b);
        bi++;
      }
    }
    sceneCombats.forEach(c => { html += renderCombatBlock(c); });
    pages.push({ id: sc.id, title: sc.title, html: html.slice(pageStart) }); html = html.slice(0, pageStart);
  });
  if (!pages.length) { wrap.innerHTML = html + `<div style="text-align:center;color:var(--text-faint);padding:14px;font-size:var(--fs-xs)">No matching entries.</div>`; return; }
  const open = Math.max(0, pages.findIndex(p => p.id === journal.activeSceneId) === -1 ? pages.length - 1 : pages.findIndex(p => p.id === journal.activeSceneId));
  // Keep the reader's page only while it is the same book: same pages, same scene being written.
  // A count alone let a different journal of the same length open on a stale page.
  const bookKey = pages.map(p => p.id).join(',') + '|' + (journal.activeSceneId || '');
  const keep = wrap.querySelector('.ch-book'); const prevLeft = keep && keep.dataset.key === bookKey && keep.dataset.placed === '1' ? keep.scrollLeft : null;
  wrap.innerHTML = html + `<div class="ch-pager"><button type="button" class="ch-turn" onclick="chTurn(-1)" aria-label="Earlier page">‹ Earlier</button><span class="ch-folio" aria-live="polite"></span><button type="button" class="ch-turn" onclick="chTurn(1)" aria-label="Later page">Later ›</button></div>
    <div class="ch-book" data-n="${pages.length}" data-key="${escapeHtml(bookKey)}" onscroll="chFolio()">${pages.map((p, i) => `<section class="ch-page" data-i="${i}" aria-label="Page ${i + 1} — ${escapeHtml(p.title)}">${p.html}<div class="ch-pno">${i + 1}</div></section>`).join('')}</div>`;
  const book = wrap.querySelector('.ch-book');
  // The book is often drawn while the Journal is hidden (offsetLeft 0), so it opened on page 1 — the
  // oldest scene. Place it again the first time it is actually on screen (sweep 2026-12-10).
  const go = () => { if (!book.clientWidth) return false; book.scrollLeft = prevLeft !== null ? prevLeft : book.children[open].offsetLeft - book.offsetLeft; book.dataset.placed = '1'; chFolio(); return true; };
  go(); requestAnimationFrame(go);
  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && go()) io.disconnect(); });
    io.observe(book);
  }
}
/** The Chronicle book: which page is open, and turning it. */
/* The page at the book's left edge, measured by the pages themselves: dividing by the book's width
   was wrong when two pages sit side by side (a wide tablet read "Page 4 of 7" on pages 6–7). */
function _chPageNow() {
  const b = document.querySelector('#ch-timeline .ch-book'); if (!b || !b.children.length) return 0;
  let best = 0, bd = Infinity;
  [...b.children].forEach((c, i) => { const d = Math.abs(c.offsetLeft - b.offsetLeft - b.scrollLeft); if (d < bd) { bd = d; best = i; } });
  return best;
}
/* Pages off to the side are inert: a keyboard Tab or a screen reader no longer wanders into them,
   which scrolled the book back to page 1 (panel 2026-12-26). */
function _chInert(b) {
  [...b.children].forEach(c => {
    const x = c.offsetLeft - b.offsetLeft - b.scrollLeft;
    c.inert = !(x > -c.offsetWidth / 2 && x < b.clientWidth - c.offsetWidth / 2);
  });
}
function chFolio() {
  const b = document.querySelector('#ch-timeline .ch-book'), f = document.querySelector('#ch-timeline .ch-folio'); if (!b || !f) return;
  const i = _chPageNow(), n = b.children.length;
  _chInert(b);
  const vis = [...b.children].filter(c => !c.inert).length;
  f.textContent = vis > 1 && i + 1 < n ? `Pages ${i + 1}–${Math.min(n, i + vis)} of ${n}` : `Page ${i + 1} of ${n}`;
  const t = document.querySelectorAll('#ch-timeline .ch-turn'); if (t.length === 2) { t[0].disabled = i <= 0; t[1].disabled = i >= n - 1; }
}
function chTurn(d) {
  const b = document.querySelector('#ch-timeline .ch-book'); if (!b) return;
  const i = Math.max(0, Math.min(b.children.length - 1, _chPageNow() + d));
  b.scrollTo({ left: b.children[i].offsetLeft - b.offsetLeft, behavior: 'auto' }); chFolio();
  if (typeof sfx === 'function') try { sfx('page'); } catch (e) {}
}
/* Hide the floating "Write" while the writing box itself is on screen. */
document.addEventListener('DOMContentLoaded', () => {
  const card = document.getElementById('ch-write-card');
  if (!card || typeof IntersectionObserver === 'undefined') return;
  new IntersectionObserver(es => es.forEach(e => document.body.classList.toggle('ch-write-seen', e.isIntersecting))).observe(card);
});
/** The quill: straight to the page you are writing on. */
function chQuill() {
  const box = document.getElementById('ch-compose'); if (!box) return;
  box.closest('.card').scrollIntoView({ block: 'center' }); box.focus();
}
/* ----- combat log ----- */
function activeCombat() { return (journal.combats || []).find(c => c.active) || null; }
async function newCombat() {
  const name = await promptStyled('Foe name:', '', '⚔️ New Combat', 'e.g. The Watcher in the Dark');
  if (name === null) return;
  const endStr = await promptStyled(`Endurance of ${name.trim() || 'the foe'}:`, '20', '⚔️ New Combat');
  if (endStr === null) return;
  const hateStr = await promptStyled('Hate / Resolve:', '5', '⚔️ New Combat');
  if (hateStr === null) return;
  ensureActiveScene();
  (journal.combats || []).forEach(c => { if (c.active) c.active = false; });  // only one active at a time
  const end = Math.max(0, parseInt(endStr) || 0), hate = Math.max(0, parseInt(hateStr) || 0);
  journal.combats.push({
    id: genCharId(), sceneId: journal.activeSceneId, foeName: (name.trim() || 'Foe'),
    endMax: end, endCur: end, hateMax: hate, hateCur: hate, rounds: [], active: true, outcome: '', date: { ...journal.clock },
    // Adversary attack profile for the "Foe Attacks" helper (editable in the card). TOR2E stat-block
    // shape: N success dice (atkDice) · Damage (atkDmg) · Injury TN (atkInj) · the foe's attack TN (atkTN).
    foe: { atkDice: 2, atkDmg: 4, atkInj: 14, atkTN: 14 }
  });
  saveJournal(); renderChronicle();
}
function adjCombat(id, field, delta) {
  const c = (journal.combats || []).find(x => x.id === id); if (!c) return;
  const max = field === 'endCur' ? c.endMax : c.hateMax;
  c[field] = Math.max(0, Math.min(max, (parseInt(c[field]) || 0) + delta));
  saveJournal(); renderChronicleCombat();
}
// Step the hero's Eye Awareness from within the combat card (it lives on char, shared with the Eye of Mordor card).
function adjCombatEye(delta) {
  char.eyeAwareness = Math.max(0, (parseInt(char.eyeAwareness) || 0) + delta);
  saveCharacter();
  if (typeof refreshEyeOfMordor === 'function') refreshEyeOfMordor();
  renderChronicleCombat();
}
function addCombatRound(id) {
  const c = (journal.combats || []).find(x => x.id === id); if (!c) return;
  const heroEl = document.getElementById('ch-rd-hero'), foeEl = document.getElementById('ch-rd-foe');
  const hero = (heroEl?.value || '').trim(), foe = (foeEl?.value || '').trim();
  if (!hero && !foe) return;
  c.rounds.push({ hero, foe });
  if (heroEl) heroEl.value = ''; if (foeEl) foeEl.value = '';
  saveJournal(); renderChronicleCombat();
}
// Edit the foe's stored attack profile (dice / Damage / Injury TN / attack TN).
function setFoeProfile(id, field, val) {
  const c = (journal.combats || []).find(x => x.id === id); if (!c) return;
  if (!c.foe || typeof c.foe !== 'object') c.foe = { atkDice: 2, atkDmg: 4, atkInj: 14, atkTN: 14 };
  c.foe[field] = Math.max(0, parseInt(val) || 0);
  saveJournal();
  renderChronicleCombat();  // refresh the button's TN label
}
// Roll the foe's attack: Feat + atkDice success dice vs (foe attack TN + your Parry total). On a hit,
// subtract the foe's Damage from YOUR Endurance and log the foe side of the round (auto-fills it).
async function foeAttacks(id) {
  const c = (journal.combats || []).find(x => x.id === id); if (!c) return;
  const f = c.foe || { atkDice: 2, atkDmg: 4, atkInj: 14, atkTN: 14 };
  const heroParry = (parseInt(char.parry) || 0) + (parseInt(char.shieldTotal) || 0);
  const tn = (parseInt(f.atkTN) || 0) + heroParry;
  _suspendInlineEye(true);                       // legacy Chronicle combat log — still combat
  const roll = _doInlineRoll(parseInt(f.atkDice) || 0, 'normal', tn, null, { foe: true });
  _suspendInlineEye(false);
  const hit = roll.outcome.startsWith('SUCCESS');
  const score = roll.featSpecial === 'eye' ? '★(Eye)' : roll.total;
  // Piercing Blow: for an adversary the Eye (its best result) or a 10 on the Feat die.
  const piercing = hit && (roll.featSpecial === 'eye' || roll.featValue === 10);
  let line = `${c.foeName} attacks · ${score} vs TN ${tn} (${f.atkTN} + Parry ${heroParry}) → `;
  if (hit) {
    const dmg = parseInt(f.atkDmg) || 0;
    char.endCur = Math.max(0, (parseInt(char.endCur) || 0) - dmg);
    line += `it hits you · −${dmg} End → ${char.endCur}/${char.endMax}`;
    if (char.endCur === 0) line += ' · ⚠ you are Dying';
    saveCharacter();
  } else {
    line += `miss${roll.icons ? ` (${roll.icons}✦)` : ''}`;
  }

  // Piercing Blow → auto-prompt the hero's Protection roll vs the foe's Injury TN; a failure
  // marks Wounded and rolls Wound Severity (shared with the Dice-tab Protection card).
  if (piercing) {
    const injTN = parseInt(f.atkInj) || 14;
    if (await confirmStyled(`🗡️ <strong>Piercing Blow!</strong> ${escapeHtml(possessive(c.foeName))} blow finds a gap.<br><br>Roll your Protection vs Injury <strong>${injTN}</strong>?`, 'Piercing Blow', {yes:'Roll Protection', no:'Take the blow'})) {
      const protDice = (parseInt(char.armourProt) || 0) + (parseInt(char.helmProt) || 0);
      const P = _protectionRoll(injTN, protDice);
      const pScore = P.isAutoSuccess ? '★' : (P.isAutoFail ? '✗' : P.total);
      if (P.outcome.startsWith('SUCCESS')) {
        line += ` · Piercing Blow — Protection ${pScore} vs ${injTN} → resisted`;
      } else {
        line += ` · Piercing Blow — Protection ${pScore} vs ${injTN} → Wounded`;
        const wr = await _applyWoundFromFail();
        line += `: ${woundWords(wr)}`;
      }
    } else {
      line += ` · Piercing Blow — taken without a Protection roll → Wounded`;
      const wr = await _applyWoundFromFail();
      line += `: ${woundWords(wr)}`;
    }
  }

  // Auto-fill the foe slot of the latest round if it's empty; otherwise start a new round.
  const rounds = c.rounds || (c.rounds = []);
  const last = rounds[rounds.length - 1];
  if (last && !last.foe) last.foe = line; else rounds.push({ hero: '', foe: line });
  saveJournal();
  render();                 // reflect the hero's new Endurance + any Dying/Wounded state
  renderChronicleCombat();  // refresh the combat card (rounds + Endurance)
}
async function editCombatRound(id, idx) {
  const c = (journal.combats || []).find(x => x.id === id); if (!c || !c.rounds[idx]) return;
  const hero = await promptStyled('Your round (stance · weapon · roll · result):', c.rounds[idx].hero || '', `Edit Round ${idx + 1}`);
  if (hero === null) return;
  const foe = await promptStyled('Foe — attacks · result (optional):', c.rounds[idx].foe || '', `Edit Round ${idx + 1}`);
  if (foe === null) return;
  c.rounds[idx].hero = hero.trim();
  c.rounds[idx].foe = foe.trim();
  saveJournal(); renderChronicleCombat();
}
function delCombatRound(id, idx) {
  const c = (journal.combats || []).find(x => x.id === id); if (!c) return;
  c.rounds.splice(idx, 1); saveJournal(); renderChronicleCombat();
}
async function endCombat(id) {
  const c = (journal.combats || []).find(x => x.id === id); if (!c) return;
  const outcome = await promptStyled('How did it end?', c.endCur <= 0 ? 'Foe slain' : '', 'End Combat', 'e.g. Foe slain · Escaped · Driven off');
  if (outcome === null) return;
  c.active = false; c.outcome = outcome.trim();
  saveJournal(); renderChronicle();
}
async function deleteCombat(id) {
  if (!await confirmStyled('Delete this combat log?', 'Delete Combat', {yes:'Delete log', no:'Keep log'})) return;
  journal.combats = journal.combats.filter(x => x.id !== id);
  saveJournal(); renderChronicle();
}
// Read-only combat summary shown inside a scene's Rules Bits (for ended/other-scene combats).
function renderCombatBlock(c) {
  let h = `<div style="padding:3px 6px;font-size:var(--fs-xs)">
    <div style="font-weight:700;color:var(--text-muted)">⚔️ ${escapeHtml(c.foeName)} — End ${c.endCur}/${c.endMax}, Hate ${c.hateCur}/${c.hateMax}${c.outcome ? ' · ' + escapeHtml(c.outcome) : ''}${c.active ? ' · <em>ongoing</em>' : ''}
      <button onclick="deleteCombat('${c.id}')" title="Delete" style="background:none;border:none;color:var(--text-faint);cursor:pointer;float:right;font-size:var(--fs-sm)">×</button></div>`;
  (c.rounds || []).forEach((r, i) => {
    h += `<div style="font-style:italic;color:var(--text-muted);padding-left:8px;font-size:var(--fs-xs)">R${i + 1}: ${escapeHtml(r.hero || '—')}${r.foe ? ' | ' + escapeHtml(r.foe) : ''}</div>`;
  });
  return h + `</div>`;
}
// Active-combat editor card at the top of the Chronicle tab.
function renderChronicleCombat() {
  const card = document.getElementById('ch-combat-card');
  if (!card) return;
  const c = activeCombat();
  if (!c) {
    card.innerHTML = `<button class="add-row-btn" onclick="newCombat()" style="width:100%;background:var(--btn-alert-bg)">⚔️ New Combat</button>`;
    return;
  }
  const step = (id, f, d, lbl) => `<button onclick="adjCombat('${id}','${f}',${d})" style="width:26px;height:26px;border:1px solid var(--border);background:var(--card-bg);color:var(--ink);border-radius:var(--r-sm);cursor:pointer">${lbl}</button>`;
  const eaStep = (d, lbl) => `<button onclick="adjCombatEye(${d})" style="width:26px;height:26px;border:1px solid var(--border);background:var(--card-bg);color:var(--ink);border-radius:var(--r-sm);cursor:pointer">${lbl}</button>`;
  const ea = parseInt(char.eyeAwareness) || 0;
  const hunt = huntThreshold(char);
  const f = c.foe || (c.foe = { atkDice: 2, atkDmg: 4, atkInj: 14, atkTN: 14 });
  const heroParry = (parseInt(char.parry) || 0) + (parseInt(char.shieldTotal) || 0);
  const fIn = (field, val) => `<input type="number" min="0" value="${val}" onchange="setFoeProfile('${c.id}','${field}',this.value)" style="width:38px;padding:3px 4px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg-deep);color:var(--ink);font-size:var(--fs-xs)">`;
  let rounds = (c.rounds || []).map((r, i) => `<div style="display:flex;gap:6px;padding:3px 0;border-top:1px solid var(--border);font-size:var(--fs-xs)">
      <span style="flex:0 0 26px;color:var(--text-faint)">R${i + 1}</span>
      <span style="flex:1;min-width:0"><span style="color:var(--ink)">${escapeHtml(r.hero || '—')}</span>${r.foe ? `<br><span style="color:var(--red-dark)">${escapeHtml(r.foe)}</span>` : ''}</span>
      <button onclick="editCombatRound('${c.id}',${i})" title="Edit this round" style="background:none;border:none;color:var(--text-faint);cursor:pointer">✎</button>
      <button onclick="delCombatRound('${c.id}',${i})" style="background:none;border:none;color:var(--text-faint);cursor:pointer">×</button>
    </div>`).join('');
  card.innerHTML = `
    <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
      <strong style="flex:1;font-size:var(--fs-md)">⚔️ ${escapeHtml(c.foeName)}</strong>
      <button onclick="endCombat('${c.id}')" class="add-row-btn" style="font-size:var(--fs-xs);background:var(--btn-secondary-bg);padding:3px 8px">End combat</button>
    </div>
    <div class="row-2" style="gap:10px;font-size:var(--fs-sm)">
      <div style="display:flex;align-items:center;gap:4px">End <strong style="min-width:42px;text-align:center">${c.endCur}/${c.endMax}</strong>${step(c.id,'endCur',-1,'−')}${step(c.id,'endCur',1,'+')}</div>
      <div style="display:flex;align-items:center;gap:4px">Hate <strong style="min-width:36px;text-align:center">${c.hateCur}/${c.hateMax}</strong>${step(c.id,'hateCur',-1,'−')}${step(c.id,'hateCur',1,'+')}</div>
    </div>
    <div style="display:flex;align-items:center;gap:4px;font-size:var(--fs-sm);margin-top:6px">👁️ Eye <strong style="min-width:42px;text-align:center;color:${ea >= hunt ? 'var(--red-dark)' : 'var(--ink)'}">${ea} / ${hunt}</strong>${eaStep(-1,'−')}${eaStep(1,'+')}<span style="font-size:var(--fs-xs);color:var(--text-faint)">vs Hunt</span></div>
    <div style="margin-top:8px;padding-top:7px;border-top:1px solid var(--border)">
      <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:var(--fs-xs);color:var(--ink)">
        <span style="font-weight:600;color:var(--red-dark)">🗡️ Foe attack:</span>
        ${fIn('atkDice', f.atkDice)}<span>dice</span>
        <span>Dmg</span>${fIn('atkDmg', f.atkDmg)}
        <span>Inj</span>${fIn('atkInj', f.atkInj)}
        <span>TN</span>${fIn('atkTN', f.atkTN)}
      </div>
      <button onclick="foeAttacks('${c.id}')" class="add-row-btn" style="width:100%;margin-top:6px;background:var(--btn-alert-bg)">🗡️ ${escapeHtml(c.foeName)} Attacks — roll vs TN ${(parseInt(f.atkTN)||0) + heroParry} (foe ${f.atkTN} + your Parry ${heroParry})</button>
    </div>
    <p class="hint" style="text-align:left;margin:8px 0 2px;color:var(--text-faint)">⚔️ Your attack rolls on the Dice/Combat tab auto-add a round and subtract weapon Damage. 🗡️ Foe Attacks rolls the foe's hit (Feat + dice) and subtracts its Damage from <em>your</em> Endurance. Use the fields below for a manual/narrative round; tap ✎ to edit any round.</p>
    <input id="ch-rd-hero" placeholder="Your round — stance · weapon · roll · result" style="width:100%;margin-top:4px;padding:6px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg-deep);color:var(--ink);font-size:var(--fs-sm)">
    <input id="ch-rd-foe" placeholder="Foe — attacks · result (Piercing Blow, etc.)" style="width:100%;margin-top:4px;padding:6px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg-deep);color:var(--ink);font-size:var(--fs-sm)">
    <button onclick="addCombatRound('${c.id}')" class="add-row-btn" style="width:100%;margin-top:6px;background:var(--gold)">Log Round ${(c.rounds || []).length + 1} manually</button>
    <div style="margin-top:6px">${rounds}</div>`;
}

/* ----- markdown export ----- */
function exportChronicleMarkdown(mode) {
  mode = mode || 'split';  // 'split' = Halbarad (prose then Rules Bits); 'log' = interleaved play-log
  const lines = [];
  lines.push(`# ${char.name || 'Hero'} — Tale of Years`);
  if (char.culture || char.calling) lines.push(`*${[char.culture, char.calling].filter(Boolean).join(' · ')}*`);
  journal.scenes.forEach(sc => {
    lines.push('');
    lines.push(`## ${sc.title}`);
    lines.push(`*${dateLabel(sc.date)}*`);
    lines.push('');
    const blocks = journal.entries.filter(e => e.sceneId === sc.id);
    const combats = (journal.combats || []).filter(c => c.sceneId === sc.id);
    // A combat group → a "### heading" with its lines nested beneath (both export modes).
    const combatHeading = (cid) => { const g = (journal.combatGroups || []).find(x => x.id === cid); lines.push(`### ${g ? g.title : '⚔️ Combat'}${g && g.summary ? ` — ${g.summary}` : ''}`); lines.push(''); };
    const combatLine = (b) => { if (b.kind === 'prose') { lines.push(b.text); lines.push(''); } else { const t = JOURNAL_TYPES[b.type] || JOURNAL_TYPES.note; lines.push(`- **${t.label}:** ${b.text}`); } };
    if (mode === 'log') {
      // Interleaved play-log; combat runs fold under their heading.
      let i = 0;
      while (i < blocks.length) {
        const b = blocks[i];
        if (b.combatId) {
          let j = i; const run = [];
          while (j < blocks.length && blocks[j].combatId === b.combatId) { run.push(blocks[j]); j++; }
          combatHeading(b.combatId); run.forEach(combatLine); lines.push('');
          i = j;
        } else {
          if (b.kind === 'prose') { lines.push(b.text); lines.push(''); }
          else { const t = JOURNAL_TYPES[b.type] || JOURNAL_TYPES.note; lines.push(`**${t.label}:** ${b.text}`); lines.push(''); }
          i++;
        }
      }
    } else if (mode === 'split') {
      // The story copy: the tale in the order it happened, your words and the story's, without the
      // rules — no labels, no dice numbers, no "Roll X.", no bare roll or status lines (it used to
      // keep every one under "Rules Bits": panel 2026-12-26). The play-log copy keeps them all.
      const tale = b => String(b.text || '')
        .replace(/\s*\((?:[^()]*\b(?:roll|vs)\b[^()]*)\)/gi, '')
        .replace(/\s*Roll [A-Z][a-z]+(?: or [A-Z][a-z]+)?\./g, '').replace(/\s*\+\d+ Travel Fatigue\./g, '')
        .replace(/\s*·\s*Telling Table \([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
      let lastCombat = null;
      blocks.forEach(b => {
        if (b.kind !== 'prose' && (String(b.source || '') === 'auto:dice' || b.type === 'status')) return;
        if (b.combatId && b.combatId !== lastCombat) { const g = (journal.combatGroups || []).find(x => x.id === b.combatId); if (g) { lines.push(`### ${g.title.replace(/^⚔️\s*/, '')}`); lines.push(''); } }
        lastCombat = b.combatId || null;
        const t = b.kind === 'prose' ? b.text : tale(b);
        if (t) { lines.push(b.kind === 'prose' ? `*${t}*` : t); lines.push(''); }
      });
    } else {
      // Split (legacy): loose prose first, then a Rules Bits subsection, then combat headings.
      const loose = blocks.filter(b => !b.combatId);
      loose.filter(b => b.kind === 'prose').forEach(b => { lines.push(b.text); lines.push(''); });
      const autos = loose.filter(b => b.kind === 'auto');
      if (autos.length) {
        lines.push('**Rules Bits**'); lines.push('');
        autos.forEach(b => { const t = JOURNAL_TYPES[b.type] || JOURNAL_TYPES.note; lines.push(`- **${t.label}:** ${b.text}`); });
        lines.push('');
      }
      [...new Set(blocks.filter(b => b.combatId).map(b => b.combatId))].forEach(cid => {
        combatHeading(cid); blocks.filter(b => b.combatId === cid).forEach(combatLine); lines.push('');
      });
    }
    // Legacy journal.combats (pre-encounter data) render the same in both modes.
    combats.forEach(c => {
      lines.push(`- **Combat: ${c.foeName}** (End ${c.endCur}/${c.endMax}, Hate ${c.hateCur}/${c.hateMax})${c.outcome ? ' — ' + c.outcome : ''}`);
      (c.rounds || []).forEach((r, i) => { lines.push(`  - R${i + 1}: ${r.hero || '—'}${r.foe ? ' | ' + r.foe : ''}`); });
    });
    lines.push('');
  });
  const md = lines.join('\n');
  const blob = new Blob([md], { type: 'text/markdown' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (char.name || 'character') + (mode === 'log' ? '-playlog' : '-chronicle') + '.md';
  a.click();
}
