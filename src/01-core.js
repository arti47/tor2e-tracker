
/* ============================================
   THE ONE RING 2E — CHARACTER TRACKER
   Pure HTML5 / LocalStorage
   ============================================

   FILE MAP — sections are marked with greppable banners; jump with e.g. grep "---------- COUNCIL".
     • Data constants ...... SKILLS / COMBAT_PROFS / WEAPONS / CULTURES / CALLINGS / PATRONS /
                             REWARDS / VIRTUES_* / FLAWS_BY_PATH / oracle & Moria tables / DEFAULT_CHARACTER
     • State & storage ..... "STATE" (migrateCharacter, schema), "MULTI-CHARACTER ROSTER",
                             "SHARE VIA LINK / QR", per-hero journal block (CHRONICLE)
     • Rendering ........... "RENDERING" (render + the render* family)
     • Solo modes .......... Strider/Moria via isSolo()/isMoria(); "EYE OF MORDOR", Oracle, Band, Battle
     • Subsystems .......... "JOURNEY", "COUNCIL", "SKILL ENDEAVOUR", "FELLOWSHIP PHASE WIZARD",
                             "MAGICAL TREASURE", "PROTECTION ROLL", "WOUND SEVERITY"
     • Build pickers ....... "REWARD APPLY-TO FLOW", "FAVOURED SKILLS", "SPEND XP MODAL",
                             "DISTINCTIVE FEATURES PICKER", "REWARDS/VIRTUES PICKER", "QUICK BUILD"
     • Chronicle ........... journaling — JOURNAL_TYPES, scenes/blocks, clock, combats, export
     • Wiring .............. "INPUT BINDING", "TABS", "MENU", "INIT"

   localStorage keys: tor2e-roster-v1 · tor2e-char-<id> · tor2e-rolls-<id> · tor2e-journal-<id>
                      tor2e-oracle-history · tor2e-theme · tor2e-textsize · tor2e-lasttab · tor2e-compact  (legacy: tor2e-character-v1, tor2e-rolls-v1)
   ============================================ */

const STORAGE_KEY = 'tor2e-character-v1';   // legacy single-character key (migrated into the roster)
const THEME_KEY = 'tor2e-theme';  // 'night' (default) | 'day' | 'hc'; older values map via THEME_LEGACY
// Multi-character roster (added 2026-05-31). The device can hold many heroes:
//   tor2e-roster-v1   → { activeId, list: [{id, name}] }
//   tor2e-char-<id>   → that hero's character JSON
//   tor2e-rolls-<id>  → that hero's roll history (legacy key was tor2e-rolls-v1)
const ROSTER_KEY = 'tor2e-roster-v1';
const CHAR_PREFIX = 'tor2e-char-';
const ROLLS_PREFIX = 'tor2e-rolls-';
const JOURNAL_PREFIX = 'tor2e-journal-';   // per-hero Chronicle (entries/threads/npcs/clock/settings)
let activeCharId = null;

// Apply theme before render so first paint is correct.
// Storybook redesign: three looks. Night (the default — dark, the art carries the colour), Day (the
// same layout on warm paper) and High contrast. Older stored choices map onto them: auto/dark → Night,
// light/Old map → Day.
const THEMES = ['night', 'day', 'hc'];
const THEME_LABELS = { night: 'Night', day: 'Day', hc: 'High contrast' };
const THEME_LEGACY = { auto: 'night', dark: 'night', light: 'day', sepia: 'day' };
function currentThemePref() { const v = localStorage.getItem(THEME_KEY) || 'night'; return THEME_LEGACY[v] || (THEMES.includes(v) ? v : 'night'); }
function applyTheme() {
  const eff = currentThemePref();
  const b = document.body; if (!b) return;
  b.classList.remove('dark', 'night', 'theme-sepia', 'theme-hc', 'day');
  if (eff === 'night') b.classList.add('dark', 'night');
  else if (eff === 'hc') b.classList.add('theme-hc');
  else b.classList.add('day');
  b.classList.add('storybook');
  const tc = document.querySelector('meta[name="theme-color"]');
  if (tc) tc.setAttribute('content', eff === 'night' ? '#11141b' : (eff === 'hc' ? '#ffffff' : '#f3ead8'));
  const btn = document.getElementById('dark-mode-btn');
  if (btn) setMenuLabel(btn, 'Theme', THEME_LABELS[eff]);
}
/* How much play history is kept (raised 2026-12-23 so a problem report can tell the whole game:
   it was 30 rolls a hero, 30 Oracle answers and 200 timeline entries). */
const ROLL_KEEP = 300, ORACLE_KEEP = 300, TIMELINE_KEEP = 500;

/* ---------- CULTURE CRESTS ----------
   A heraldic device for each of the 11 heroic cultures, drawn as inline SVG (no images, works
   offline). Field colour + a device in gold line-work on a shield. cultureCrest() falls back to
   the hero's initial for anything unknown. Used in the header, the hero sheet, pickers and roster. */
const CREST_FIELD = {
  'Bardings': '#7a2a1f', "Dwarves of Durin's Folk": '#3a3f52', 'Elves of Lindon': '#1e4c5c',
  'Hobbits of the Shire': '#3f5a28', 'Men of Bree': '#6b4a27', 'Rangers of the North': '#28362c',
  'Beornings': '#5a3820', 'Elves of Mirkwood': '#2c4a27', 'Woodmen of Wilderland': '#4d5a26',
  'Dwarves of Nogrod and Belegost': '#4b3a4c', 'High Elves of Rivendell': '#343b6c'
};
const _STAR8 = (cx, cy, r) => { let d = ''; for (let i = 0; i < 16; i++) { const a = Math.PI / 8 * i - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); } return d + 'Z'; };
const CREST_DEVICE = {
  // a black arrow on a drawn bow
  'Bardings': '<path d="M24 15 Q45 32 24 49" fill="none"/><path d="M24 15 V49" stroke-width="1.2"/><path d="M16 32 H47 M47 32 l-6 -4 M47 32 l-6 4 M16 32 l-3 -3 M16 32 l-3 3"/>',
  // hammer beneath three stars (the crown of Durin)
  "Dwarves of Durin's Folk": '<rect x="23" y="24" width="18" height="8" rx="1.5" fill="currentColor" stroke="none"/><path d="M32 32 V51"/><circle cx="24" cy="16" r="1.6" fill="currentColor"/><circle cx="32" cy="13" r="1.6" fill="currentColor"/><circle cx="40" cy="16" r="1.6" fill="currentColor"/>',
  // a star over the western sea
  'Elves of Lindon': '<path d="' + _STAR8(32, 25, 10) + '" fill="currentColor" stroke="none"/><path d="M14 44 q4.5 -4 9 0 t9 0 t9 0 t9 0 M18 50 q3.5 -3 7 0 t7 0 t7 0 t7 0" fill="none"/>',
  // a round green door
  'Hobbits of the Shire': '<circle cx="32" cy="33" r="13" fill="none"/><path d="M19 33 H45 M22 26 H42 M22 40 H42" stroke-width="1"/><circle cx="32" cy="33" r="2.2" fill="currentColor"/>',
  // a tankard for the inn of the Prancing Pony
  'Men of Bree': '<path d="M21 20 H39 V47 Q39 50 36 50 H24 Q21 50 21 47 Z" fill="none"/><path d="M39 26 Q47 26 47 33 Q47 40 39 40" fill="none"/><path d="M21 20 Q24 15 30 17 Q34 13 39 18" fill="none"/><path d="M26 27 V44 M31 27 V44 M36 27 V44" stroke-width="1"/>',
  // the star of the Dúnedain
  'Rangers of the North': '<path d="' + _STAR8(32, 32, 16) + '" fill="currentColor" stroke="none"/><circle cx="32" cy="32" r="3.5" fill="none"/>',
  // a bear's paw
  'Beornings': '<ellipse cx="32" cy="38" rx="10" ry="8.5" fill="currentColor" stroke="none"/><circle cx="20" cy="26" r="3.6" fill="currentColor" stroke="none"/><circle cx="27" cy="20" r="3.6" fill="currentColor" stroke="none"/><circle cx="37" cy="20" r="3.6" fill="currentColor" stroke="none"/><circle cx="44" cy="26" r="3.6" fill="currentColor" stroke="none"/>',
  // a beech leaf
  'Elves of Mirkwood': '<path d="M32 12 Q49 26 32 52 Q15 26 32 12 Z" fill="none"/><path d="M32 16 V52 M32 26 L25 21 M32 26 L39 21 M32 34 L24 28 M32 34 L40 28 M32 42 L26 37 M32 42 L38 37" stroke-width="1"/>',
  // a woodsman's axe
  'Woodmen of Wilderland': '<path d="M21 52 L41 14" stroke-width="3"/><path d="M34 13 Q52 12 51 32 Q43 25 31 29 Z" fill="currentColor" stroke="none"/><path d="M14 50 Q18 42 22 50 M44 50 Q48 42 52 50" fill="none" stroke-width="1.2"/>',
  // twin mountains over an anvil
  'Dwarves of Nogrod and Belegost': '<path d="M12 40 L23 21 L31 33 L40 18 L52 40 Z" fill="none"/><path d="M22 45 H42 L39 49 H25 Z" fill="currentColor" stroke="none"/>',
  // a star over the hidden valley
  'High Elves of Rivendell': '<path d="' + _STAR8(32, 22, 9) + '" fill="currentColor" stroke="none"/><path d="M12 50 Q22 34 32 42 Q42 34 52 50" fill="none"/><path d="M32 42 V52" stroke-width="1"/>'
};
function cultureCrest(culture, size, name) {
  const px = size || 32;
  const field = CREST_FIELD[culture] || '#6d5c4b';
  const dev = CREST_DEVICE[culture];
  const initial = String(name || culture || '?').trim().charAt(0).toUpperCase() || '?';
  const body = dev
    ? `<g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" color="#f0d58f">${dev}</g>`
    : `<text x="32" y="41" text-anchor="middle" font-family="EB Garamond, Georgia, serif" font-size="24" font-weight="700" fill="#f0d58f">${initial.replace(/[<&]/g, '')}</text>`;
  return `<svg class="crest" width="${px}" height="${px}" viewBox="0 0 64 64" role="img" aria-label="${(culture || 'Hero').replace(/"/g, '')} crest">` +
    `<path d="M32 3 L57 9 V29 C57 45 46 56 32 61 C18 56 7 45 7 29 V9 Z" fill="${field}" stroke="#c9a14a" stroke-width="2.5"/>` +
    `<path d="M32 7.5 L53 12.5 V29 C53 42.5 43.5 51.5 32 56 C20.5 51.5 11 42.5 11 29 V12.5 Z" fill="none" stroke="#c9a14a" stroke-opacity=".45" stroke-width="1"/>` +
    body + `</svg>`;
}

/* Menu rows: label on the left, current state on the right (no emoji soup). */
function setMenuLabel(btn, label, state) {
  // DOM, not innerHTML+escapeHtml: this runs at boot from applyTheme, before 05-combat-build.js loads.
  btn.textContent = '';
  const a = document.createElement('span'); a.textContent = label; btn.appendChild(a);
  if (state) { const b = document.createElement('span'); b.className = 'm-state'; b.textContent = state; btn.appendChild(b); }
}
function cycleTheme() {
  const next = THEMES[(THEMES.indexOf(currentThemePref()) + 1) % THEMES.length];
  localStorage.setItem(THEME_KEY, next);
  applyTheme();
}


/* Dice results render as three bare coloured boxes. The Feat die is visually distinct but nothing
   NAMES it, so a new player can't tell which die is which — and a screen reader reads only digits.
   Label every die at the point it is built. */
const DIE_GLYPH = {
  eye: '<svg viewBox="0 0 32 20" width="30" height="19" aria-hidden="true"><path d="M1 10 Q16 -4 31 10 Q16 24 1 10 Z" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="16" cy="10" rx="3" ry="7" fill="currentColor"/></svg>',
  rune: '<svg viewBox="0 0 20 28" width="17" height="24" aria-hidden="true"><path d="M6 2 V26 M6 5 L15 11 M6 13 L15 19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
};
/* Empty states: a quiet drawn icon above one line, instead of grey text floating in a card. */
/* Round 5: every empty list is a small drawn vignette, its one line, and the one button that fills it. */
function emptyState(msg, icon, action) {
  const btn = action ? `<button type="button" class="btn btn-secondary es-act" onclick="${action.fn}">${action.label}</button>` : '';
  const art = (typeof EMPTY_ART !== 'undefined' && EMPTY_ART[icon]) ? `<svg class="ea-draw" viewBox="0 0 48 48">${EMPTY_ART[icon]}</svg>` : `<svg class="ic"><use href="#i-${icon || 'scroll'}"/></svg>`;
  return `<div class="empty-state"><span class="empty-art" aria-hidden="true">${art}</span><span>${msg}</span>${btn}</div>`;
}
function _labelFeatDie(el, special) {
  if (!el) return;
  const t = special === 'eye' ? 'Feat die: the Eye of Sauron — counts as 0, and an automatic failure while Miserable'
          : special === 'rune' ? 'Feat die: the Gandalf rune — an automatic success'
          : 'Feat die (d12): ' + (el.textContent || '');
  el.setAttribute('title', t); el.setAttribute('aria-label', t);
}
function _labelSuccessDie(el, value, isIcon) {
  if (!el) return;
  const t = 'Success die: ' + value + (isIcon ? ' — a ✦ success icon' : '');
  el.setAttribute('title', t); el.setAttribute('aria-label', t);
}

// Styled modal — returns a Promise that resolves with the chosen button's value
// (or the input string if input was shown, or null on dismissal).
// Use for high-impact prompts; native confirm/alert/prompt still acceptable for low-stakes.
function showModal(opts) {
  return new Promise((resolve) => {
    const ov = document.getElementById('styled-modal-overlay');
    const titleEl = document.getElementById('styled-modal-title');
    const bodyEl = document.getElementById('styled-modal-body');
    const inputEl = document.getElementById('styled-modal-input');
    const btnsEl = document.getElementById('styled-modal-buttons');
    // Dialog titles are words, not emoji soup: strip a leading emoji the caller may have added.
    titleEl.textContent = String(opts.title || '').replace(/^(?:[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{231A}-\u{23FF}]\uFE0F?\u200D?)+\s*/u, '');
    bodyEl.innerHTML = opts.message || '';  // intentionally HTML — caller controls
    // A dialog always has a name for screen readers: its title, else its first words.
    const dlg = titleEl.closest('[role=dialog]') || ov;
    if (titleEl.textContent.trim()) { dlg.removeAttribute('aria-label'); dlg.setAttribute('aria-labelledby', 'styled-modal-title'); }
    else { dlg.removeAttribute('aria-labelledby'); dlg.setAttribute('aria-label', (bodyEl.textContent || 'Message').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Message'); }
    if (opts.input) {
      inputEl.style.display = 'block';
      inputEl.placeholder = opts.inputPlaceholder || '';
      inputEl.value = opts.inputValue || '';
      // A text box that grows with what is in it: the reason to set out was a one-line box scrolled to
      // its last words, so you could not read the sentence you were given (sweep 2026-12-10).
      const grow = () => { inputEl.style.height = 'auto'; inputEl.style.height = Math.min(inputEl.scrollHeight + 2, 200) + 'px'; };
      inputEl.oninput = grow; requestAnimationFrame(grow);
      // Enter still answers the question, as it did when this was a one-line box.
      inputEl.onkeydown = ev => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); const first = btnsEl.querySelector('button'); if (first) first.click(); } };
    } else {
      inputEl.style.display = 'none';
      inputEl.value = '';
    }
    btnsEl.innerHTML = '';
    // A grid of picture cards (play session S50: the skill list as cards, not 18 text rows).
    btnsEl.classList.toggle('modal-grid', !!opts.grid);
    (opts.buttons || [{label:'OK', value:true}]).forEach(b => {
      const btn = document.createElement('button');
      if (b.html) { btn.innerHTML = b.html; btn.setAttribute('aria-label', b.label); } else btn.textContent = b.label;
      btn.dataset.bot = 'modal-btn'; btn.dataset.botLabel = String(b.label); if (b.cancel || b.value === false || b.value === null) btn.dataset.botCancel = '1';
      if (b.style) btn.style.cssText = b.style;
      btn.className = ((b.cancel || b.value === false || b.secondary) ? 'btn btn-secondary btn-block' : 'btn btn-block') + (b.cls ? ' ' + b.cls : '');
      btn.onclick = () => {
        ov.classList.remove('show');
        if (opts.input) {
          // For prompt-style modals: cancel buttons (value:null) return null; OK buttons return the input value.
          resolve(b.cancel ? null : inputEl.value);
        } else {
          resolve(b.value);
        }
      };
      btnsEl.appendChild(btn);
    });
    ov.classList.add('show');
    if (opts.input) setTimeout(() => inputEl.focus(), 50);
  });
}

// Convenience helpers — async, drop-in for common patterns.
// labels: a verb for the yes button ('Take the rest'), or {yes, no}. Never OK/Cancel —
// a player should be able to read the button and know what it does.
async function confirmStyled(message, title, labels) {
  const L = typeof labels === 'string' ? { yes: labels } : (labels || {});
  const result = await showModal({
    title: title || 'Are you sure?',
    message,
    buttons: [
      {label: L.yes || 'Yes, continue', value:true},
      {label: L.no || 'No, go back', value:false}
    ]
  });
  return !!result;
}

async function alertStyled(message, title) {
  await showModal({
    title: title || '',
    message,
    buttons: [{label:'Got it', value:true}]
  });
}

// Promise-based prompt() replacement. Returns the entered string on OK, null on Cancel.
async function promptStyled(message, defaultValue, title, placeholder, okLabel) {
  return showModal({
    title: title || '',
    message,
    input: true,
    inputValue: defaultValue || '',
    inputPlaceholder: placeholder || '',
    buttons: [
      {label: okLabel || 'Continue'},
      {label:'Cancel', cancel: true}
    ]
  });
}

// Monkey-patch native alert() with a queued styled version. alert() callers don't await
// its return value, so this is safe — sequential alerts are queued to appear in order.
// All confirm()/prompt() calls were migrated to await confirmStyled() / await promptStyled().
(function() {
  const queue = [];
  let active = false;
  function process() {
    if (active || queue.length === 0) return;
    active = true;
    const msg = queue.shift();
    alertStyled(String(msg)).then(() => {
      active = false;
      process();
    }).catch(() => { active = false; process(); });
  }
  // Preserve native fallback in case styled modal infrastructure isn't loaded yet.
  window._nativeAlert = window.alert;
  window.alert = function(msg) {
    // Convert newlines to <br> so the styled modal preserves line breaks.
    const html = String(msg == null ? '' : msg).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
    queue.push(html);
    process();
  };
})();

/* ---------- ATTRIBUTE TARGET NUMBERS — one derivation, one place ----------
   A hero's Attribute TN is `base − Rating`, where base is 20 normally and 18 in Strider
   Mode, PLUS any standing adjustment: the Prowess virtue lowers one TN by 1, and a couple
   of Lifepath Major Events raise one by 1. Those adjustments used to be applied as one-off
   decrements to the stored TN, so ANY later recompute (toggling Strider Mode, re-picking an
   attribute set, applying a lifepath) silently erased them — the sheet went on listing
   "Prowess — Lower one Attribute TN by 1" while the hero rolled against the un-lowered
   number. They are now tracked in `char.tnAdjust` and re-applied on every recompute. */

/** Standing TN adjustment for one attribute ('str' | 'hrt' | 'wit'). */
function tnAdjustFor(key) {
  const t = char.tnAdjust;
  if (t && typeof t === 'object') return parseInt(t[key]) || 0;
  // Legacy heroes saved before tnAdjust existed: derive the Prowess −1 from prowessAttr.
  return (char.prowessAttr === key) ? -1 : 0;
}

/** The TN an attribute Rating should produce right now, adjustments included. */
function attrTN(key, rating) {
  const base = (char.striderMode ? 18 : 20) - (parseInt(rating) || 0);
  return Math.max(1, base + tnAdjustFor(key));
}

/** Re-derive all three Attribute TNs from their Ratings. Safe to call any time. */
function recomputeAttrTNs() {
  if (char.strRating !== '' && char.strRating != null) char.strTN = attrTN('str', char.strRating);
  if (char.hrtRating !== '' && char.hrtRating != null) char.hrtTN = attrTN('hrt', char.hrtRating);
  if (char.witRating !== '' && char.witRating != null) char.witTN = attrTN('wit', char.witRating);
}

/** Standing Parry adjustment (Lifepath Major Events raise or lower it by 1).
    Same trap as the Attribute TNs: `applyMajorEvent` wrote `char.parry -= 1` directly, and the
    very next `renderDerivedStats()` recomputed Parry from `wit + parryBonus + parryBonusVirtue`
    and wiped it. Tracked here so every recompute re-applies it. */
function parryAdjust() { return parseInt(char.parryAdjust) || 0; }

/** The Parry a hero's Wits Rating should produce right now, adjustments included. */
function derivedParry() {
  const wit = parseInt(char.witRating) || 0;
  const pb = parseInt(char.parryBonus) || 0;
  return Math.max(0, wit + pb + (parseInt(char.parryBonusVirtue) || 0) + parryAdjust());
}

/** Record a standing Parry adjustment and re-derive. */
function addParryAdjust(delta) {
  char.parryAdjust = parryAdjust() + delta;
  if (char.witRating !== '' && char.witRating != null) char.parry = derivedParry();
}

/** Record a standing TN adjustment (negative lowers the TN) and re-derive. */
function addTnAdjust(key, delta) {
  if (!char.tnAdjust || typeof char.tnAdjust !== 'object') char.tnAdjust = { str: 0, hrt: 0, wit: 0 };
  char.tnAdjust[key] = (parseInt(char.tnAdjust[key]) || 0) + delta;
  recomputeAttrTNs();
}

/* ---------- PATRON NAME RESOLUTION ----------
   The official pre-generated sheets spell the Ranger patron "Gilraen, daughter of Dírhael"
   (í with an acute); the PATRONS and PATRON_QUESTS tables were keyed "Dirhael". Five of the
   thirteen pregens therefore carried a Patron the app could not find: Roll a Patron Quest
   refused with "No Patron", `sagaBegin()` could not seed a premise from it, and the Fellowship
   Phase's Meet Patron undertaking pointed at that refusal. Moria likewise wrote 'Balin' against
   a table keyed 'Balin, son of Fundin'.
   Match on a folded form — diacritics stripped, case- and punctuation-insensitive — and accept a
   bare first name ("Balin") as naming the one patron whose full name starts with it. */
/** Possessive form of a name. Pregens include Duinhir 'Eaglenose', so a bare +"'s" produced
    `Duinhir 'Eaglenose''s`. A name already ending in an apostrophe or s takes the bare apostrophe. */
/** A hero's display name for any roster/party/GM list. A blank name used to render as "?",
    which tells a Loremaster reading four rows nothing at all. */
function heroLabel(d) {
  if (!d) return 'Unnamed hero';
  const n = String(d.name || '').trim();
  if (n) return n;
  const what = [d.culture, d.calling].filter(Boolean).join(' ').trim();
  return what || 'Unnamed hero';
}

function possessive(name) {
  const n = String(name == null ? '' : name).trim();
  if (!n) return '';
  // A trailing QUOTE is not a trailing s: `Duinhir 'Eaglenose'` is a name in quotes, and the
  // possessive belongs on the whole thing — `Duinhir 'Eaglenose'’s`. Only a real terminal s
  // (or a name that already ends in an apostrophe-s) takes the bare apostrophe.
  // A name ending in a quoted nickname takes the 's inside the quote: Duinhir 'Eaglenose's, not
  // 'Eaglenose''s, which read as a doubled quote (play session S59).
  if (/['\u2019]$/.test(n)) return n.replace(/['\u2019]$/, '') + '\u2019s';
  return /s$/i.test(n) ? n + '\u2019' : n + '\u2019s';
}

function _foldName(x) {
  return String(x || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')   // Dírhael → Dirhael
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** The PATRONS/PATRON_QUESTS key that `name` refers to, or '' if none does. */
function patronKey(name) {
  const want = _foldName(name);
  if (!want) return '';
  const keys = (typeof PATRONS !== 'undefined') ? Object.keys(PATRONS) : [];
  for (const k of keys) if (_foldName(k) === want) return k;          // exact, folded
  for (const k of keys) if (_foldName(k).startsWith(want + ' ')) return k;  // "Balin" → "Balin, son of Fundin"
  return '';
}

/** The patron record for whatever `char.patron` says, or null. */
function patronFor(name) {
  const k = patronKey(name);
  return k ? PATRONS[k] : null;
}

async function toggleStriderMode() {
  document.getElementById('menu-overlay').classList.remove('show');  // close menu so the dialog + result are visible
  const turningOn = !char.striderMode;
  const msg = turningOn
    ? `<strong>Play on your own, with no Loremaster?</strong><br><br>Normally one player is the <em>Loremaster</em>, who describes the world and decides what happens. In Strider Mode <strong>you play both parts</strong>: you act as your hero, and you ask the <strong>Oracle</strong> whenever you don't know what the world does.<br><br>New to solo play? The <strong>Rules</strong> tool (Menu → Tools) has <em>How a solo session runs</em>, step by step.<br><br>Rules changes:<ul style="text-align:left;font-size:var(--fs-xs);padding-left:18px;margin:6px 0"><li>More experience to build your hero with: <strong>15</strong> points, not 10</li><li>Easier rolls: the number to reach (TN) is <strong>18 − Rating</strong>, not 20 − Rating</li><li>Fellowship Rating starts at <strong>3</strong></li><li>Adds free <strong>Strider</strong> Distinctive Feature (Inspired while journeying)</li><li>Opens the <strong>Oracle</strong> (Menu → Tools): dice that answer your questions about the world</li><li>Unlocks <strong>Skirmish stance</strong> + <strong>Gain Ground</strong> combat task</li><li>Tracks the <strong>Eye of Mordor</strong>: how close the Enemy is to noticing you</li></ul>You can switch back any time. Attribute TNs will recalculate.`
    : `<strong>Disable Strider Mode?</strong><br><br>Revert to standard play. Target Numbers go back to 20 − Rating and the PE budget to 10. What Strider Mode added is taken away again — the <strong>Strider</strong> feature, the Fellowship Rating it raised and the XP scheme it chose. Everything your hero <strong>earned</strong> stays: points, ranks, gear, wounds, Shadow. The Oracle tool, Skirmish stance and Eye of Mordor hide (your Eye count is kept for next time).`;
  if (!await confirmStyled(msg, turningOn ? '🗡️ Strider Mode' : 'Disable Strider Mode', {yes: turningOn ? 'Play solo (Strider Mode)' : 'Turn Strider Mode off', no: 'Cancel'})) return;
  setStriderMode(turningOn);
  // A note, not a "Got it" dialog: it landed a moment late, on the button the player reached for next.
  showToast(turningOn ? 'Strider Mode is on. The Oracle is under Menu → Tools, and the Eye of Mordor is in the top corner.' : 'Strider Mode is off. Standard rules restored.');
}
const STRIDER_FEATURE = 'Strider — Inspired on all Skill rolls while journeying';
/** Switch Strider Mode on or off for the active hero — a CLEAN switch, so one hero can go from a
    table game to solo play and back. Only what the mode itself changed is changed back: on the
    way in we record the Fellowship Rating bump, the XP scheme and whether we added the Strider
    feature (char._striderPrev); on the way out exactly those are undone. Everything earned in
    either mode — points, ranks, gear, wounds, Shadow — carries both ways. TNs are derived
    (GOTCHA 19), so recomputeAttrTNs() moves them between 18 − and 20 − Rating by itself. */
function setStriderMode(on) {
  on = !!on;
  if (!!char.striderMode === on) return;
  char.striderMode = on;
  if (on) {
    const prev = { fr: parseInt(char.fellowshipRating) || 0, xp: char.experienceMode || 'session', feature: false };
    // Strider Mode steers solo play away from session XP and toward Experience Milestones;
    // an explicit player choice (switchXpMode) is never overridden.
    if (!char._xpModeChosen) char.experienceMode = 'milestone';
    if (prev.fr < 3) char.fellowshipRating = 3;
    const features = String(char.features || '');
    if (!features.includes('Strider')) { char.features = features ? features + '\n' + STRIDER_FEATURE : STRIDER_FEATURE; prev.feature = true; }
    // The Eye starts where the hero's nature puts it (Strider Mode: Elves and Dúnedain 2, Dwarves 1,
    // +1 at Valour 4, +1 per Famous Weapon or Armour) — it used to start every hero at 0.
    if (!char.moriaMode && typeof calcStartingEyeAwareness === 'function') {
      prev.eye = parseInt(char.eyeAwareness) || 0;
      char.eyeAwareness = Math.max(prev.eye, calcStartingEyeAwareness());
    }
    char._striderPrev = prev;
  } else {
    const p = char._striderPrev;
    // A hero switched on before this record existed still carries the auto-added line; remove that exact line.
    const stripFeature = !p || p.feature;
    if (p) {
      if (p.fr < 3) char.fellowshipRating = Math.max(p.fr, (parseInt(char.fellowshipRating) || 0) - (3 - p.fr));
      if (!char._xpModeChosen) char.experienceMode = p.xp || 'session';
    }
    if (stripFeature) char.features = String(char.features || '').split('\n').filter(l => l.trim() !== STRIDER_FEATURE).join('\n');
    delete char._striderPrev;
  }
  recomputeAttrTNs();   // Prowess / Lifepath adjustments survive (GOTCHA 19)
  saveCharacter();
  render();
  refreshStriderUI();
}

// Moria Solo Mode (Moria — Through the Doors of Durin solo campaign). Self-contained solo
// mode that takes precedence over Strider on shared surfaces. Independent boolean — can be
// on alongside Strider (for overland travel outside Moria).
/** The ready-made Balin (a Dwarf named Balin) leads the expedition himself: in Moria he has no Patron
    — he cannot be his own — and the missions are his own (the owner's ruling, 2026-12-09). */
function isBalinHimself(h) {
  h = h || char;
  return typeof isDwarfCulture === 'function' && isDwarfCulture(h.culture) && /^balin\b/.test(_foldName(h.name));
}
/** Moria wording that names Balin, or speaks to Balin himself. */
function balinWord(other, self) { return isBalinHimself() ? self : other; }
async function toggleMoriaMode() {
  document.getElementById('menu-overlay').classList.remove('show');  // close menu so the dialog + result are visible
  const turningOn = !char.moriaMode;
  const msg = turningOn
    ? `<strong>Play the Moria campaign on your own?</strong><br><br>You lead a <strong>Band</strong> of dwarves into Moria for ${isBalinHimself() ? 'your own expedition' : "Balin's expedition"}. The app plays the world for you, with Moria's own journeys, battles and oracle.<br><br>Your hero gets <strong>+5 Hope</strong>, and <strong>15</strong> points of experience to build with instead of 10. You can switch back any time.<details class="dlg-more"><summary>What changes</summary><ul><li>More experience to build your hero with: <strong>15</strong> points, not 10</li><li><strong>+5 max Hope</strong> (support of your Band)</li>${isBalinHimself() ? `<li>You <strong>lead the expedition</strong>: you have no Patron here, and the missions are your own. Your current Patron is remembered and restored if you switch back.</li><li>Fellowship Rating starts at <strong>3</strong></li>` : `<li>Patron becomes <strong>Balin</strong> — <em>Balin's Counsel</em>: spend Fellowship to make a combat/battle roll Favoured. Your current Patron is remembered and restored if you switch back.</li><li>Fellowship Rating starts at <strong>3</strong> (+1 from Balin)</li>`}<li>Safe Haven → <strong>Moria — First Hall</strong> (likewise restored)</li><li>Journeys use the <strong>Moria</strong> event table (Dark Land, Ill-Favoured)</li><li>Opens the <strong>Oracle</strong> and the <strong>Eye of Mordor</strong> (how close the Enemy is to noticing you)</li><li>Adds <strong>The Band</strong> and <strong>Battle</strong> to Menu → Tools, and Moria's own oracle tables (chambers, orc-bands, Moria Lore)</li></ul></details>`
    : `<strong>Disable Moria Solo Mode?</strong><br><br>Revert to standard play. The +5 Hope band bonus is removed; journeys/oracle return to normal (or Strider, if that's still on).`;
  if (!await confirmStyled(msg, turningOn ? '⛏️ Moria Solo Mode' : 'Disable Moria Solo Mode', {yes: turningOn ? 'Start the Moria campaign' : 'Turn Moria mode off', no: 'Cancel'})) return;
  char.moriaMode = turningOn;
  if (turningOn) {
    // +5 max Hope (band support) — applied as a tracked, reversible delta.
    if (!char.moriaHopeBonus) {
      char.moriaHopeBonus = 5;
      char.hopeMax = (parseInt(char.hopeMax) || 0) + 5;
      char.hopeCur = (parseInt(char.hopeCur) || 0) + 5;
    }
    // Moria solo: "you have a Fellowship score equal to 3 plus any additional bonuses from Virtues,
    // Cultural Blessings, and your Patron" — 3 + Balin's +1 (+1 more with Three is Company). It
    // used to stop at 3, though the dialog promised "+1 from Balin". Restored on the way out.
    const frBefore = parseInt(char.fellowshipRating) || 0;
    const balinFp = isBalinHimself() ? 0 : (((typeof PATRONS !== 'undefined' && PATRONS['Balin, son of Fundin']) || {}).fpBonus || 0);
    const virtueFp = (typeof hasVirtue === 'function' && hasVirtue('Three is Company')) ? 1 : 0;
    char.fellowshipRating = 3 + virtueFp + balinFp;
    // The dialog promises Balin as Patron and the First Hall as Safe Haven. Deliver both —
    // stashing whatever was there so disabling the mode puts the hero back as they were.
    if (char._moriaPrev === undefined || char._moriaPrev === null) {
      char._moriaPrev = { patron: char.patron || '', safeHaven: char.safeHaven || '', huntRegion: char.huntRegion || '', fr: frBefore };
    }
    char.patron = isBalinHimself() ? '' : 'Balin, son of Fundin';   // the table's own key — 'Balin' matched nothing; Balin is no one's patron but others'
    char.safeHaven = 'Moria — First Hall';
    char.huntRegion = 'dark';  // Moria is a Dark Land; huntBase() gives it Moria's own base, 14 (Moria p.201)
    if (!char.eyeAwareness) char.eyeAwareness = 0;
    // A saga already under way had an errand from outside Moria (a Ranger quest), and the standard
    // plan then made that Balin's mission. In Moria the reason to go is Balin's mission: give one,
    // and keep the old errand to put back if Moria is switched off again (sweep 2026-12-10).
    const sg = char.saga;
    if (sg && sg.started && !sg.ended && !(char.mission && char.mission.objective) && typeof _moriaMissionSeed === 'function') {
      const m = _moriaMissionSeed();
      if (m) {
        char._moriaPrev.premise = sg.premise || '';
        sg.premise = m; _setMoriaObjective(m);
        if (typeof playSay === 'function') playSay(`${balinWord('Balin gives you a mission', 'You set yourself a mission')}: <em>${escapeHtml(m)}</em>`);
      }
    }
  } else {
    // Revert the Hope bonus.
    const bonus = parseInt(char.moriaHopeBonus) || 0;
    if (bonus) {
      char.hopeMax = Math.max(0, (parseInt(char.hopeMax) || 0) - bonus);
      if ((parseInt(char.hopeCur) || 0) > char.hopeMax) char.hopeCur = char.hopeMax;
      char.moriaHopeBonus = 0;
    }
    // Put back the Patron / Haven / region Moria mode took over. Leaving huntRegion on
    // 'dark' stranded ex-Moria heroes on a Dark Land's Hunt 12 for the rest of the campaign.
    const prev = char._moriaPrev;
    if (prev && typeof prev === 'object') {
      if (char.patron === 'Balin, son of Fundin' || char.patron === 'Balin') char.patron = prev.patron || '';
      if (char.safeHaven === 'Moria — First Hall') char.safeHaven = prev.safeHaven || '';
      if (char.huntRegion === 'dark') char.huntRegion = prev.huntRegion || 'wild';
      if (prev.fr !== undefined) char.fellowshipRating = prev.fr;
      if (prev.premise !== undefined && char.saga && char.mission && char.saga.premise === char.mission.objective) char.saga.premise = prev.premise;
      char._moriaPrev = null;
    } else if (char.huntRegion === 'dark') {
      char.huntRegion = 'wild';
    }
  }
  saveCharacter();
  render();
  refreshStriderUI();
  showToast(turningOn
    ? (isBalinHimself() ? 'The Moria campaign is on: +5 max Hope, and you lead the expedition. Gather your Band on the Story screen.' : 'The Moria campaign is on: +5 max Hope, Balin is your Patron. Gather your Band on the Story screen.')
    : 'The Moria campaign is off. The Band\'s Hope bonus is removed.');
}

// Moria-Madness: a Dwarf-hero in Moria may follow the Moria-Madness Shadow Path instead of
// their Calling's path (Moria solo rules p.43). Reversible — restores the original path.
async function toggleMoriaMadnessPath() {
  const onMoria = char.shadowPath === 'Moria-Madness';
  if (onMoria) {
    if (!await confirmStyled('Restore your original Shadow Path?<br><br>Switches back from Moria-Madness to <strong>' + escapeHtml(char.shadowPathOrig || '(none)') + '</strong>.', undefined, {yes:'Restore my Shadow Path'})) return;
    char.shadowPath = char.shadowPathOrig || '';
    char.shadowPathOrig = '';
  } else {
    if (!await confirmStyled('Follow the <strong>Moria-Madness</strong> Shadow Path?<br><br>A Dwarf overcome by the sacred memory of Khazad-dûm may suffer Moria-Madness — Flaws: <em>Distracted, Mistrustful, Blinded, Jealous</em> — instead of the Flaws of "' + escapeHtml(char.shadowPath || '(none)') + '". Reversible.', '⛏️ Moria-Madness', {yes:'Follow Moria-Madness', no:'Keep my path'})) return;
    char.shadowPathOrig = char.shadowPath || '';
    char.shadowPath = 'Moria-Madness';
  }
  saveCharacter();
  render();
}

// Shared Shadow on band losses (Moria solo rules): +1 per ally Severe/Grievous, +2 per ally lost.
// Routes through adj('shadow') so caps, Miserable/Bout triggers, and EA (if Strider) all apply.
function gainBandShadow(n, reason) {
  if (n <= 0) return '';
  adj('shadow', n);
  return `<br><span class="result-tag" style="background:var(--btn-alert-bg);color:white">🌑 +${n} Shadow — ${reason}</span>`;
}

/* ---------- SOLO JOURNEY EVENT DETAILS (Strider Mode supplement) ---------- */
// Rolled with one Success die after the main Solo Journey Event is determined.
// Each entry has the imagined event + the skill to roll + outcome description.
const SOLO_EVENT_DETAILS = {
  terrible: [
    { event: 'Dire confrontation',  skill: 'Noteworthy', outcome: 'Noteworthy Encounter' },
    { event: 'Rival predator',      skill: 'Hunting',    outcome: 'avoid becoming the hunted' },
    { event: 'Violent weather',     skill: 'Explore',    outcome: 'find shelter' },
    { event: 'Hidden hazard',       skill: 'Awareness',  outcome: 'avoid stumbling into danger' },
    { event: 'Dangerous terrain',   skill: 'Explore',    outcome: 'find a safer route' },
    { event: 'Stalking enemy',      skill: 'Awareness',  outcome: 'spot the foul presence' }
  ],
  despair: [
    { event: 'Servants of the Enemy', skill: 'Noteworthy', outcome: 'Noteworthy Encounter' },
    { event: 'Torrential weather',    skill: 'Explore',    outcome: 'find the least exposed path' },
    { event: 'Nightmarish presence',  skill: 'Awareness',  outcome: 'sense the danger' },
    { event: 'Fading vigour',         skill: 'Hunting',    outcome: 'gain sustenance' },
    { event: 'Corrupted site',        skill: 'Explore',    outcome: 'find your way out' },
    { event: 'Grisly scene / foreboding portent', skill: 'Awareness', outcome: 'be forewarned' }
  ],
  ill: [
    { event: 'Mismanaged provisions', skill: 'Hunting',   outcome: 'replenish stores' },
    { event: 'Wayward path',          skill: 'Explore',   outcome: 'retrace your steps' },
    { event: 'Overlooked hazard',     skill: 'Awareness', outcome: 'escape safely' },
    { event: 'Lost quarry',           skill: 'Hunting',   outcome: 'follow its tracks' },
    { event: 'Disorienting environs', skill: 'Explore',   outcome: 'find your way' },
    { event: 'Haunting visions',      skill: 'Awareness', outcome: 'overcome darkness' }
  ],
  mishap: [
    { event: 'Sparse wildlife',  skill: 'Hunting',   outcome: 'forage what you can' },
    { event: 'Lost direction',   skill: 'Explore',   outcome: 'find your way' },
    { event: 'Obstructed path',  skill: 'Awareness', outcome: 'spot a way around' },
    { event: 'Elusive quarry',   skill: 'Hunting',   outcome: 'track it down' },
    { event: 'Rough terrain',    skill: 'Explore',   outcome: 'safely traverse' },
    { event: 'Wandering enemies',skill: 'Awareness', outcome: 'sense their coming' }
  ],
  shortcut: [
    { event: 'Game trail',          skill: 'Hunting',   outcome: 'traverse the path' },
    { event: 'Secluded path',       skill: 'Explore',   outcome: 'navigate the wilds' },
    { event: 'Helpful tracks',      skill: 'Awareness', outcome: 'follow the tracks' },
    { event: 'Animal guide',        skill: 'Hunting',   outcome: 'follow at a distance' },
    { event: 'Favourable weather',  skill: 'Explore',   outcome: 'make the most of it' },
    { event: 'Familiar waypoint',   skill: 'Awareness', outcome: 'recognize the landmark' }
  ],
  chance: [
    { event: 'Lone hunter',        skill: 'Hunting',    outcome: 'trade stories' },
    { event: 'Fellow traveller',   skill: 'Explore',    outcome: 'learn about the path ahead' },
    { event: 'Discreet watcher',   skill: 'Awareness',  outcome: 'spot them' },
    { event: 'Noble beast',        skill: 'Hunting',    outcome: 'commune' },
    { event: 'Secluded encampment',skill: 'Explore',    outcome: 'find a way off the beaten path' },
    { event: 'Auspicious gathering',skill:'Noteworthy', outcome: 'Noteworthy Encounter' }
  ],
  joyful: [
    { event: 'Majestic creatures', skill: 'Hunting',   outcome: 'observe without startling them' },
    { event: 'Inspiring vista',    skill: 'Explore',   outcome: 'reach a vantage point' },
    { event: 'Benevolent being',   skill: 'Awareness', outcome: 'sense their presence' },
    { event: 'Abundant foraging',  skill: 'Hunting',   outcome: 'replenish your rations' },
    { event: 'Ancient monument',   skill: 'Awareness', outcome: 'recognize its significance' },
    { event: 'Peaceful sanctuary', skill: 'Noteworthy',outcome: 'Noteworthy Encounter' }
  ]
};

/* ---------- MORIA SOLO JOURNEY EVENTS (Moria solo campaign) ---------- */
// Feat-die keyed. Moria is a Dark Land → the journey-event roll is Ill-Favoured by default
// (unless a foothold has been secured / region set to Border). Skills are Explore / Awareness
// / Craft for the lone hero (Dispositions for the Band arrive in a later phase).
const MORIA_JOURNEY_EVENTS = {
  eye:  { key: 'deadlyDark',      name: 'Deadly Dark 👁',                       fatigue: 3, effect: 'If the roll fails: target is <strong>Wounded</strong>, and <strong>Eye Awareness +1</strong>.' },
  rune: { key: 'dreadWonder',     name: 'Dread and Wonder of Moria ᚱ',          fatigue: 0, effect: 'If the roll fails: <strong>+1 Shadow</strong> (Dread). If it succeeds: everyone regains <strong>+1 Hope</strong>.' },
  e12:  { key: 'longDark',        name: 'The Long Dark of Moria',               fatigue: 2, effect: 'If the roll fails: gain <strong>+2 Shadow</strong> (Dread).' },
  e35:  { key: 'watchfulEyes',    name: 'Watchful Eyes',                        fatigue: 2, effect: 'If the roll fails: target gains <strong>+1 Shadow</strong> (Dread), and <strong>Eye Awareness +1</strong>.' },
  e69:  { key: 'branchingStairs', name: 'Endlessly Branching Stairs & Passages',fatigue: 2, effect: 'If the roll fails: <strong>+1 day</strong> to the journey and target gains +1 Fatigue. <strong>Either way, roll the Random Chamber Generator.</strong>' },
  e10:  { key: 'rightWay',        name: 'The Right Way',                        fatigue: 1, effect: 'If the roll succeeds: <strong>−1 day</strong> to the journey.' }
};
function mapMoriaEvent(r) {
  if (r.featSpecial === 'eye')  return MORIA_JOURNEY_EVENTS.eye;
  if (r.featSpecial === 'rune') return MORIA_JOURNEY_EVENTS.rune;
  const f = r.featValue;
  if (f <= 2) return MORIA_JOURNEY_EVENTS.e12;
  if (f <= 5) return MORIA_JOURNEY_EVENTS.e35;
  if (f <= 9) return MORIA_JOURNEY_EVENTS.e69;
  return MORIA_JOURNEY_EVENTS.e10;  // 10
}

// Event Detail sub-tables (one Success die). Same shape as SOLO_EVENT_DETAILS so the existing
// detail-render path is reused. Keys match MORIA_JOURNEY_EVENTS[*].key.
const MORIA_EVENT_DETAILS = {
  deadlyDark: [
    { event: 'Sudden ambush',     skill: 'Noteworthy', outcome: 'Noteworthy Encounter' },
    { event: 'Smoke and flame',   skill: 'Awareness',  outcome: 'avoid the blistering heat' },
    { event: 'Goblin arrow slits',skill: 'Craft',      outcome: 'spot the hidden alcoves' },
    { event: 'Crumbling ruins',   skill: 'Explore',    outcome: 'escape the chaos' },
    { event: 'Lurking assassin',  skill: 'Awareness',  outcome: 'be forewarned of the attack' },
    { event: 'Noxious air',       skill: 'Craft',      outcome: 'detect the poisonous fumes' }
  ],
  longDark: [
    { event: 'Dark-dwelling foes',skill: 'Noteworthy', outcome: 'Noteworthy Encounter' },
    { event: 'Endless ruination', skill: 'Craft',      outcome: 'glimpse former glories' },
    { event: 'Deepening shadows', skill: 'Explore',    outcome: 'find your way through' },
    { event: 'Oppressive silence',skill: 'Awareness',  outcome: 'remain focused' },
    { event: 'Fallen kin',        skill: 'Craft',      outcome: 'lay them to rest' },
    { event: 'Drums in the deep', skill: 'Explore',    outcome: 'navigate away from the threat' }
  ],
  watchfulEyes: [
    { event: 'Swarming creatures',skill: 'Explore',    outcome: 'avoid their ire' },
    { event: 'Lone scout',        skill: 'Awareness',  outcome: 'silence the sentry' },
    { event: 'They are coming',   skill: 'Craft',      outcome: 'build a barricade / seal the passage' },
    { event: 'Nameless fear',     skill: 'Explore',    outcome: 'outrun the lurking presence' },
    { event: 'Pits and tripwires',skill: 'Awareness',  outcome: 'steer clear of orc-laid hazards' },
    { event: 'Graven image',      skill: 'Craft',      outcome: 'tear it down' }
  ],
  branchingStairs: [
    { event: 'Maddening roads',   skill: 'Awareness',  outcome: 'keep your wits' },
    { event: 'Flooded passage',   skill: 'Craft',      outcome: 'make or find an exit' },
    { event: 'Dizzying heights',  skill: 'Explore',    outcome: 'safely traverse' },
    { event: 'Unstable terrain',  skill: 'Awareness',  outcome: 'keep your footing' },
    { event: 'Collapsed tunnel',  skill: 'Craft',      outcome: 'clear the way' },
    { event: 'Dead-end corridor', skill: 'Explore',    outcome: 'retrace your steps' }
  ],
  rightWay: [
    { event: 'Familiar waypoint', skill: 'Craft',      outcome: 'understand its significance' },
    { event: 'Unspoiled chambers',skill: 'Awareness',  outcome: 'walk unbroken roads' },
    { event: 'Plunging watercourse',skill: 'Explore',  outcome: 'navigate its currents' },
    { event: 'Glimmer in the dark',skill: 'Craft',     outcome: 'illuminate the way' },
    { event: 'Well-trod path',    skill: 'Awareness',  outcome: 'keep to the trail' },
    { event: 'Fellow delvers',    skill: 'Noteworthy', outcome: 'Noteworthy Encounter' }
  ],
  dreadWonder: [
    { event: 'Kingly hall',       skill: 'Explore',    outcome: 'map its confines' },
    { event: 'Buried secrets',    skill: 'Awareness',  outcome: 'spot among the rubble' },
    { event: 'Ancient mechanism', skill: 'Craft',      outcome: 'restore its function' },
    { event: 'Monuments to ancient glories', skill: 'Explore', outcome: 'reveal their grandeur' },
    { event: 'Echoes of forgotten lives', skill: 'Awareness', outcome: 'find their mementos' },
    { event: 'Remote outpost',    skill: 'Noteworthy', outcome: 'Noteworthy Encounter' }
  ]
};

/* ---------- MORIA BAND OF ALLIES (Moria solo campaign) ---------- */
// Dispositions replace skills/combat-profs when rolling for the Band. Rated 0+, default 2,
// rolled vs the Band's Readiness TN (= 20 − readiness).
const DISPOSITIONS = [
  { key: 'expertise', name: 'Expertise', sub: 'Craft · Lore · Healing · Hunting', desc: 'Learned skills & knowledge' },
  { key: 'manoeuvre', name: 'Manoeuvre', sub: 'Athletics · Explore · Travel · Stealth', desc: 'Pace, navigation, speed' },
  { key: 'rally',     name: 'Rally',     sub: 'Enhearten · Endurance & Fatigue tests', desc: 'Hardiness, courage, influence' },
  { key: 'vigilance', name: 'Vigilance', sub: 'Awareness · Insight · Scan', desc: 'Attentiveness, searches' },
  { key: 'war',       name: 'War',       sub: 'Battle · Clash rolls', desc: 'Combined fighting strength' }
];

// Shared Callings (Moria solo p.195) — the Player-hero and Band share one. Disposition Focus =
// the Band is Inspired when testing that Disposition (a Hope spend gives +2d, not +1d). Favoured =
// choose 2 of 3 → Favoured for the hero. Shadow Path = the path you both follow.
const SHARED_CALLINGS = {
  'Reclaimers':       { focus: 'expertise', skills: ['Craft', 'Lore', 'Scan'],          path: 'Dragon-Sickness' },
  'Pathfinders':      { focus: 'manoeuvre', skills: ['Athletics', 'Explore', 'Travel'], path: 'Lure of Secrets' },
  'Standard-Bearers': { focus: 'rally',     skills: ['Enhearten', 'Persuade', 'Song'],  path: 'Lure of Power' },
  'Guardians':        { focus: 'vigilance', skills: ['Awareness', 'Healing', 'Insight'],path: 'Path of Despair' },
  'Vanguards':        { focus: 'war',       skills: ['Awe', 'Battle', 'Stealth'],        path: 'Curse of Vengeance' }
};

// Ally Gifts — roll 1 Success die (band) then 1 Feat die (entry). Each grants +1d when relevant.
const ALLY_GIFTS = {
  lo: { // Success 1-2
    eye:{n:'Goblin-Slayer',d:'fights Orcs, carries trophies'}, 1:{n:'Healer',d:'bandages, herbs, treats wounds'},
    2:{n:'Cook',d:'pot & seasoning, nourishing meals'}, 3:{n:'Stone-Seer',d:'attuned to caves, identifies minerals'},
    4:{n:'Dead-Eye',d:'bow, spots & strikes from afar'}, 5:{n:'Mighty',d:'immense strength, hardier than most'},
    6:{n:'Prowler',d:'at home in shadows, moves unseen'}, 7:{n:'Inheritor',d:'noble name, heirloom armour'},
    8:{n:'Courteous',d:'customs & manners, negotiation'}, 9:{n:'Watchful',d:'keen eyes, always on lookout'},
    10:{n:'Fleet',d:'quick-moving and graceful'}, rune:{n:'Musician',d:'instrument, lifts spirits, keeper of lore'}
  },
  mid: { // Success 3-4
    eye:{n:'Grim Fury',d:'rage inspires fear, uncanny strength'}, 1:{n:'Iron Gut',d:'resists illness, sniffs out rot/poison'},
    2:{n:'Scout',d:'finds safe paths, rarely lost'}, 3:{n:'Artist',d:'charcoal & parchment, identifies symbols'},
    4:{n:'Smith',d:'metalworking tools, identifies items'}, 5:{n:'Cartographer',d:'maps, knows paths & chambers'},
    6:{n:'Climber',d:'rope & pinions, scales walls'}, 7:{n:'Indomitable',d:'immovable, ignores pain'},
    8:{n:'Vaultbreaker',d:'disables traps and locks'}, 9:{n:'Bird-Friend',d:'loyal bird scout/spy'},
    10:{n:'Shield-Bearer',d:'protector, draws enemy focus'}, rune:{n:'Natural Leader',d:'rallies, instils courage'}
  },
  hi: { // Success 5-6
    eye:{n:'Shadow-Touched',d:'deep Shadow knowledge, haunted by visions'}, 1:{n:'Lorekeeper',d:'tome & ledger, recalls lore'},
    2:{n:'Charmer',d:'uncanny charisma, smooth-talker'}, 3:{n:'Gem-Hound',d:'sniffs valuables, mining tools'},
    4:{n:'Beast-Whisperer',d:'commune with beasts'}, 5:{n:'Flame-Tender',d:'keeper of light, exudes warmth'},
    6:{n:'Brew-Master',d:'keg & tankards, pours drinks'}, 7:{n:'Mirthful',d:'pipeweed, song & poem, lifts spirits'},
    8:{n:'Quartermaster',d:'extra supplies, tracks resources'}, 9:{n:'Green Thumb',d:'good with plants, useful herbs'},
    10:{n:'Soothsayer',d:'divining runes, tells fortunes'}, rune:{n:'Battle-Tested',d:'weapon of renown, instils awe'}
  }
};

// Ally Quirks — roll 1 Success die (band) then 1 Feat die (entry).
const ALLY_QUIRKS = {
  lo: { eye:'Always ready with a song', 1:'Bears grisly battle scars', 2:'Braided beard down to their knees',
    3:'Can fall asleep anywhere', 4:'Casual with vulgar language', 5:'Constantly sipping from a flask',
    6:'Fingers adorned with rings', 7:'Obsessed with food', 8:'Prefers to be alone', 9:'Smokes a pipe incessantly',
    10:'Infamous prankster', rune:'Wears an eye patch' },
  mid: { eye:'Carries a prized bag of spices & herbs', 1:'Carries a legendary weapon of forebears', 2:'Hard of hearing',
    3:'Keeps a well-worn tankard on their belt', 4:'Proudly wears a token of another culture', 5:'Shield adorned with battle trophies',
    6:'Speaks only in Khuzdul', 7:'Speaks with a strange, regional accent', 8:'Overly eager to please',
    9:'Weapons/armour encrusted with gems', 10:'Wears a necklace of goblin ears', rune:'Wields a pickaxe as a weapon' },
  hi: { eye:'Always scribbling in a journal', 1:'Constantly covered in soot and grime', 2:'Deeply religious; carries a holy symbol',
    3:'Draped in animal furs', 4:'Dwarf-friend of another culture', 5:'Fiercely guards an old family memento',
    6:'Always expects the worst', 7:'Harbours a fascination with rocks', 8:'Often lost in thought',
    9:'Ready with an old war story at any time', 10:'Wears a fully-enclosed helm; rarely removes it', rune:'Wispy beard shrouds a youthful face' }
};

// Ally Names — roll 1 Feat die (row) then 1 Success die (column: lo 1-2 / mid 3-4 / hi 5-6).
const ALLY_NAMES = {
  eye:['Ánar','Austri','Bári'], 1:['Bildur','Bláin','Blóvur'], 2:['Broc','Brúni','Dári'], 3:['Dolg','Dúrnir','Eitri'],
  4:['Fáin','Fár','Farli'], 5:['Frár','Fridh','Frosti'], 6:['Galar','Grer','Grim'], 7:['Hilding','Hór','Íri'],
  8:['Lítir','Móin','Mondul'], 9:['Munin','Nár','Nyr'], 10:['Regin','Sindri','Tóki'], rune:['Úri','Vár','Vili']
};

// Condition chains + modifiers.
const INJURY_ORDER = ['fleeting', 'moderate', 'severe', 'grievous'];  // worsen chain; 'lingering' is a side-state
const FATIGUE_ORDER = ['fatigued', 'faltering', 'spent', 'collapsed'];
const INJURY_SERIOUS = ['severe', 'grievous', 'lingering'];           // count toward Band Weary
const FATIGUE_SERIOUS = ['spent', 'collapsed'];
const BURDEN_DICE = { light: 1, medium: 0, heavy: -1, overburdened: -2 };  // dice mod on Fatigue Tests
const DAMAGE_THREAT = { bothersome: 0, painful: 1, vicious: 2, dreadful: 3 };
// Immediate-wound / Eye-fail Injury Severity (Feat die).
function rollInjurySeverity(fav) {
  let r = rollFeatOnce();
  // Ill-favoured (Clash Setback: Baneful strike, Ally in Danger): roll twice, keep the worse.
  if (fav === 'ill') {
    const r2 = rollFeatOnce(), sc = x => x.special === 'rune' ? 100 : (x.special === 'eye' ? -100 : x.value);
    if (sc(r2) < sc(r)) r = r2;
  }
  if (r.special === 'eye')  return 'grievous';
  if (r.special === 'rune') return 'fleeting';
  return (r.value <= 3) ? 'severe' : 'moderate';  // 1-3 severe, 4-10 moderate
}

/* ---------- MORIA MISSION PLANNING (Moria solo campaign) ---------- */
// Mission Objective — roll 1 Feat die (row) + 1 Success die (column: 1-3 / 4-6).
const MISSION_OBJECTIVES = {
  eye: ['Repel enemies encroaching upon a reclaimed area', 'Defeat a Champion of the Shadow (Archfoe) and their minions'],
  1:   ['Seek a lost relic thought hidden in Moria', 'Embark beyond Moria to deliver a message home'],
  2:   ["Scout out the enemy's fortifications and report", 'Escort a beleaguered expeditionary group to a safe haven'],
  3:   ['Chart a safe route to a landmark', 'Seek the source of a corruption tainting food and water'],
  4:   ['Reclaim an important landmark', 'Establish a new expeditionary camp'],
  5:   ['Free captives held by enemy minions', 'Capture an enemy spy and discover what they know'],
  6:   ['Deliver an urgent message to another expeditionary group', 'Recover lost records of ancient Dwarves'],
  7:   ['Open up a new road or gate previously blocked', 'Reclaim a captured treasure'],
  8:   ['Fortify the defences in a remote area', 'Find a missing group and escort survivors to safety'],
  9:   ['Investigate rumours of a Nameless Fear', 'Find and secure a hidden passage exploited by the enemy'],
  10:  ['Secure a cache of important resources', 'Secure a storehouse of Mithril ingots'],
  rune:['An ally reveals a personal goal (roll the Lore table for inspiration)', 'Balin trusts you with a mission of personal significance (roll the Lore table)']
};
// Composition modifiers to Dispositions (base 2). War Gear also sets Burden.
const COMP_SIZE = { small: { war: -1, manoeuvre: 1 }, medium: {}, large: { war: 1, manoeuvre: -1 } };
const COMP_WARGEAR = { travellingLight: { war: -1, burden: 'light' }, prepared: { burden: 'medium' }, gearedForWar: { war: 1, burden: 'heavy' } };
const COMP_SPEC = { '': {}, sentinels: { vigilance: 1 }, stalwarts: { rally: 1 }, experts: { expertise: 1 } };
// Eye Awareness mission modifier by Band size; Hunt Threshold modifiers (prev mission + FP duration).
const EA_SIZE_MOD = { small: 0, medium: 2, large: 4 };
const HUNT_MOD_PREV = { '': 0, astounding: 4, qualified: 0, minorFail: -2, devastating: -4 };
const HUNT_MOD_FP = { hurried: 2, brief: 0, extended: -2 };
// Readiness bonus from Hardened allies on the mission (relative to Band size).
function readinessBonus(hardened, bandSize) {
  if (bandSize > 0 && hardened >= bandSize) return 4;
  if (bandSize > 0 && hardened * 2 >= bandSize) return 3;  // half (rounding up) or more
  if (hardened >= 2) return 2;
  if (hardened === 1) return 1;
  return 0;
}

/* ---------- MORIA BATTLES / CLASH SYSTEM (Moria solo campaign) ---------- */
// War Party scale by Feat die (roll Favoured if small band, Ill-Favoured if large).
function mapWarParty(r) {
  if (r.special === 'eye')  return { scale: 'Horde',   might: 3, resistance: 12 };
  if (r.special === 'rune') return { scale: 'Patrol',  might: 0, resistance: 3 };
  if (r.value <= 4)         return { scale: 'Warband', might: 2, resistance: 9 };
  return { scale: 'Pack', might: 1, resistance: 6 };  // 5-10
}
const ARCHFOE_MODS = {
  none:    { dM: 0, dR: 0, label: 'No Archfoe' },
  lesser:  { dM: 0, dR: 1, label: 'Lesser Archfoe (M +0, R +1, −1d clash)' },
  greater: { dM: 1, dR: 3, label: 'Greater Archfoe (M +1, R +3, −1d clash)' }
};
const OBJECTIVE_RES = { '': 0, simple: 3, laborious: 6, daunting: 9, overwhelming: 12 };
const BATTLEFIELD_ASPECTS = {
  eye: 'Barbed and wicked fortifications', 1: 'Cramped passages and chambers', 2: 'Paths leading to high ground',
  3: 'Expansive hall with soaring pillars', 4: 'Fissured or fractured terrain', 5: 'Concealing smoke or steam',
  6: 'Bridge over a chasm or pit', 7: 'Running rivers', 8: 'Improvised barricades', 9: 'Endless stairs',
  10: 'Mine shafts and heavy equipment', rune: 'Sun-lit space'
};
// Clash Setback (Feat die) — fired on a Clash failure showing an Eye. Some effects auto-apply.
const CLASH_SETBACK = {
  eye:  { name: 'Baneful Strike', effect: 'Make an Ill-Favoured Endurance Test. If it fails, the Injury Severity roll is also Ill-Favoured.', auto: null },
  1:    { name: 'Ally in Danger', effect: 'Persistent complication "Ally in Danger". If not removed next clash, an ally is harmed (Ill-Favoured Injury Severity).', auto: { complication: 'Ally in Danger' } },
  2:    { name: 'Unexpected Attack', effect: 'Your Player-hero: make a successful AWARENESS roll or receive a Wound.', auto: null },
  3:    { name: 'Fractured Terrain', effect: 'MANOEUVRE roll to reposition, or make an Endurance Test and add persistent complication "Difficult Ground".', auto: null },
  4:    { name: 'Outflanked', effect: 'Add persistent complication "Outmanoeuvred".', auto: { complication: 'Outmanoeuvred' } },
  5:    { name: 'Obscuring Shadow', effect: 'Add persistent complication "Enduring Darkness".', auto: { complication: 'Enduring Darkness' } },
  6:    { name: 'Cut Off', effect: 'Your next Leader Focus is Ill-Favoured. If duelling, take no benefit from the clash.', auto: null },
  7:    { name: 'Fell Presence', effect: 'Gain 2 Shadow (Dread) and add persistent complication "Hateful Foes".', auto: { shadow: 2, complication: 'Hateful Foes' } },
  8:    { name: 'Escape Blocked', effect: 'For the rest of the battle, Fleeing clash rolls are Ill-Favoured. Rolled again: add persistent complication "They Are Too Many".', auto: null },
  9:    { name: 'Reinforcements', effect: 'Increase the foe\'s Resistance by 3.', auto: { foeRes: 3 } },
  10:   { name: 'An Archfoe Appears', effect: 'An Archfoe enters. If one is already present, they rampage through your Band, and you lose 2d (not 1d) on the next clash.', auto: null },
  rune: { name: 'The Band Falters', effect: 'Make a successful RALLY roll or add persistent complication "Failing Morale".', auto: null }
};

/* ---------- MORIA GENERATORS & TABLES (Moria campaign rules) ---------- */
// Random Chamber Generator (each a Feat die).
const CHAMBER_TYPE = { eye: 'Orc-nest', 1: 'Utility', 2: 'Storeroom', 3: 'Small Dwelling', 4: 'Stairs', 5: 'Well or Watercourse', 6: 'Guard Post or Armoury', 7: 'Forge', 8: 'Workshop', 9: 'Large Dwelling', 10: 'Civic Building', rune: 'Great Hall' };
const CHAMBER_CONDITION = { eye: 'Held by foes', 1: 'Blocked', 2: 'Suspiciously intact', 3: 'Flooded', 4: 'Utterly ruined', 5: 'Goblin-gnawed', 6: 'Shattered by earthquake', 7: 'Burnt', 8: 'Despoiled', 9: 'Ruined by passage of time', 10: 'Mostly intact', rune: 'A safe place to rest' };
const CHAMBER_APPEARANCE = { eye: 'Shunned', 1: 'Unfinished', 2: 'Austere', 3: 'Ancient', 4: 'Simple', 5: 'Heroic', 6: 'Homely', 7: 'Richly decorated', 8: 'Elven', 9: 'Fortified', 10: 'Natural', rune: 'Enchanted' };
const CHAMBER_CHALLENGE = { eye: 'Combat', 1: 'None (Desolation)', 2: 'Athletics', 3: 'Battle', 4: 'Enhearten', 5: 'Healing', 6: 'Hunting', 7: 'Lore', 8: 'Riddle', 9: 'Stealth', 10: 'None (Foreshadowing)', rune: 'Token of hope' };

// Moria Revelation Episodes — four Feat-die (d12) tables; trigger by Success die (1-3 Dire / 4-5 Orc / 6 Terrors); Ghâsh! via escalation.
const REVELATION_MORIA = {
  dire: { label: 'Dire Portents', t: { eye: ['Smoke in the Air', 'You have delved too deep. Next Revelation comes from Ghâsh!, rolled Favoured.'], 1: ['Cave-in', 'Everyone rolls AWARENESS; those who fail suffer a severe loss of Endurance.'], 2: ['The Way is Shut', 'A sealed door. On a Journey: +1 day and an extra event. If foes near, you cannot fly.'], 3: ['Dreadful Dreams', 'All gain 1 Shadow (Dread) and 1 Fatigue.'], 4: ['Misfortune', 'One hero (random) loses a weapon or useful item.'], 5: ['Crack in the Floor', 'A chasm — climb or leap across (ATHLETICS).'], 6: ['Horror of Death', 'You find a corpse. Gain 2 Shadow (Dread).'], 7: ['Lure of the Abyss', 'A hero is tempted by their Flaws.'], 8: ['Goblin-feet', 'Goblins follow and watch. Hunt Threshold −4 until dealt with; next Revelation from Orc Assault.'], 9: ['Eyes in the Dark', 'For the rest of this expedition, all Eye Awareness gains are doubled.'], 10: ['Sudden Darkness', 'Torches are extinguished; unless you have magical light or are near the surface, you are in darkness.'], rune: ['A Light in the Dark', 'Natural light shines from outside; the bright sun dismays creatures of darkness.'] } },
  orc:  { label: 'Orc Assault', t: { eye: ['Smoke in the Air', 'You have awakened a horror. Next Revelation comes from Ghâsh!.'], 1: ['Infamous Orc', 'A group of Orcs escorting a Chief of Moria.'], 2: ['They Have a Cave-troll', 'A host of Orcs and a Cave-troll Slinker attack, aiming to pen you in.'], 3: ['Orc-slavers', 'Orcs capture one of you for interrogation; rescue or abandon them.'], 4: ['Orc-stalkers', 'Orcs corral you; next battle you are Ambushed and Moderately hindered.'], 5: ['Sudden Ambush!', 'Ambushed by Orcs — the AWARENESS roll to avoid surprise loses 1d.'], 6: ['Orc-sentries', 'Orcs patrol ahead — sneak past or fight.'], 7: ['Roaming Cave-troll', 'A Great Cave-troll wanders in at the worst moment.'], 8: ['Sabotage!', 'Goblins spoil food, steal items, or lure you into a peril.'], 9: ['Goblin-sneaks', 'Goblins track you; Hunt Threshold −2 until you lose or hunt them.'], 10: ['Goblin-trap', 'A booby-trap; AWARENESS/SCAN/CRAFT to avert, else a grievous Endurance loss.'], rune: ['Close Encounter', 'You nearly meet a foe but avoid it; roll again to see what you avoided.'] } },
  terrors: { label: 'Terrors of the Dark', t: { eye: ['Doom Approaches', 'You smell smoke. Next Revelation from Ghâsh!, rolled Ill-Favoured.'], 1: ['Stalked by a Nameless Thing', 'A Nameless Thing pursues you; unless thrown off, it attacks at your next rest.'], 2: ['Nightmarish Delusions', 'A hero gains 2 Shadow (Sorcery); if any Shadow, they believe the delusions.'], 3: ['Twisting Paths', 'Tunnels double back. On a Journey: +1 day, an extra event, losing 1d on its skill roll.'], 4: ['Orc-horns', 'Orcs are close! Hunt Threshold −4; next Revelation from Orc Assault.'], 5: ['Unseen Foe', 'Something follows you. Hunt Threshold −2 until driven away.'], 6: ['Missing Companion', 'A hero or companion wanders off and is lost.'], 7: ['Crumbling Masonry', 'A ruined section — passing through is a Skill Endeavour (Resistance 6).'], 8: ['Sight of Horror', 'Something demoralising — gain 2 Shadow (Dread).'], 9: ['The Endless Dark', 'Supplies run low; each hero gains 2 Fatigue.'], 10: ['Led Astray', 'Clues seem to guide you, but lead into a trap.'], rune: ['A Moment of Truth', 'You discover a clue pointing to a Hidden Landmark.'] } },
  ghash: { label: 'Ghâsh!', t: { eye: ["Durin's Bane!", 'The Balrog engages you. Fleeing is the only sane option; one hero may stay behind so the rest can fly.'], 1: ['Nameless Horror', 'A Nameless Thing slithers up from the depths.'], 2: ['Distant Flames', 'You see the Balrog at a distance; flee with a successful AWARENESS roll without fighting.'], 3: ['A Spell of Closing', 'The Balrog seals a portal behind you — sorcery holds it shut.'], 4: ['Distant Roar', 'The Balrog roars. Gain 3 Shadow (Dread).'], 5: ['Power of Udûn!', 'All foes in the next combat gain a Moderate advantage and the Flame of Udûn fell ability.'], 6: ['The Shadow Deepens', 'Shadows impede you — lose 1d on any roll subject to visual impairment.'], 7: ['Choking Fumes', 'Foul fumes rise; climb to cleaner air quickly or suffer a severe Endurance loss.'], 8: ['Unreasoning Terror', 'All gain 2 Shadow (Dread); those who fail feel the urge to flee (ENHEARTEN to reassure).'], 9: ['Leaping Flames', 'Flames explode from a crack; passing through risks a severe Endurance loss.'], 10: ['Malicious Thought', "Durin's Bane bends thought on you — all gain 2 Shadow (Sorcery)."], rune: ['A Foresight Is on Me', 'A hero glimpses the Balrog in dream — they know it is near and retreat is wise.'] } }
};

// Random Orc-Band Generator — Feat die (leader) + 1 Success die per living ally (or hero).
const ORC_BAND_LEADER = { eye: 'A named Orc leader, a Great Orc Chief, or a Great Cave-troll', 1: 'Cave-troll Slinker', 2: 'Cave-troll Slinker', 3: 'Great Orc Bodyguard', 4: 'Great Orc Bodyguard', 5: 'Great Orc Bodyguard', 6: 'Orc-chieftain', 7: 'Orc-chieftain', 8: 'Orc-chieftain', 9: 'Orc-chieftain', 10: 'Orc-chieftain', rune: 'Orc-chieftain (the foes are distracted — you can take them by surprise)' };
const ORC_BAND_MEMBER = { 1: '1 Great Orc Bodyguard', 2: '1 Orc Guard + 1 Goblin Archer', 3: '2 Orc Soldiers', 4: '1 Orc Guard', 5: '1 Orc Soldier', 6: '1 Goblin Archer' };

/* ---------- PATRON QUESTS (Strider Mode supplement) ---------- */
const PATRON_QUESTS = {
  'Balin, son of Fundin': [
    'Dark whispers plague a Dwarven territory. What nameless Shadow lurks in the wilds?',
    'This broken artifact could be a potent weapon against the enemy. What is this item, and who wields the skill to reforge it?',
    'The Dwarven ruins hold great secrets — and weapons against the Enemy. What is the nature of these ruins, and what treasures do they hold?',
    'A powerful comrade has fallen in battle against the Enemy. Who are they, and what did they carry vital to our survival?',
    'A Dwarven stronghold now lies with the Enemy. Who leads these foul creatures, and how have they defiled our sacred site?',
    'A powerful lieutenant of the Enemy grows in power. Who is this shadowy figure, and how have they amassed followers?'
  ],
  'Cirdan the Shipwright': [
    'Supplies wane as the Enemy draws near. What vital resource for the building of ships must you deliver?',
    'An ancient enemy of the Elves has resurfaced and made themselves known. Who are they, and what grudge do they bear?',
    'Hope falters in these dark days; travel to a remote beacon and rekindle its flame. What shadowy presence seeks to prevent this?',
    'Our missives fall into the hands of the Enemy. What fate befalls our messengers?',
    'An artifact of great importance to the Elves is carried by a servant of the Enemy. Who is this creature, and why do they covet the artifact?',
    'The ships of the Grey Havens are fashioned from sacred wood. What malady taints these trees?'
  ],
  'Bilbo Baggins': [
    'This particular delicacy is a rare treat. What is this precious item, and where can it be found?',
    'Scout the area and make a note of significant landmarks to aid cartography. How has the land changed?',
    'The roads grow dark and perilous. What vital missive do you carry, and to whom must it be delivered?',
    'An ancient text confounds attempts to decipher it. What is the nature of this text, and who possesses the knowledge to translate it?',
    'The Enemy holds a map of special significance. What secrets does this map hold, and why is it vital?',
    'An artifact of great importance has resurfaced. What is this item, and why must we find it before the enemy does?'
  ],
  'Gandalf the Grey': [
    'The people need hope in these dark times. Where is this remote settlement, and what good news do you bring?',
    'Carry word of the Enemy\'s movements to our trusted ally. Who is this ally, and how can they aid us?',
    'A possible ally has made themselves known to us. Who is this ally, and what must we do to earn their trust?',
    'Our vision is clouded, our path uncertain. We must capture a servant of the Enemy. Who are they, and what do they know?',
    'News has reached us of a terrible weapon the Enemy means to bear. What is this weapon, and who wields it?',
    'The Shadow has captured an ally. Who is this ally, and where are they imprisoned?'
  ],
  'Gilraen, daughter of Dirhael': [
    'A Ranger has gone missing. What has become of them?',
    'A powerful servant of the Enemy lurks nearby. Who are they, and why do they target our Rangers?',
    'Enemy patrols prowl along the road, targeting merchants and supply wagons. Who leads these deadly patrols?',
    'A settlement has come under the eye of the Shadow. Why is this place significant?',
    'Monstrous servants of the Enemy encroach. What manner of weapon do they carry?',
    'We\'ve received no word from a remote Ranger refuge. What fate has befallen our allies?'
  ],
  'Tom Bombadil and Lady Goldberry': [
    'Creatures of the wilds have come under a dark affliction. What is this sickness, and what rare ingredient holds the key to a cure?',
    'A sacred spring runs black with some malady of the Shadow. What taints this source, and what manner of foul creature guards it?',
    'A group of travellers seeks escort through the wilds. Who are they, and what is their vital mission?',
    'The Shadow corrupts a sacred site. What is this place, and what foul presence now taints it?',
    'A precious flower blooms for the first time in many years. What is this plant, and why is it so vital?',
    'An ancient, sacred tree hosts a foul presence. What is this shadow, and can it be purged?'
  ]
};

// Strider Mode supplement: alternative XP-award scheme. Each milestone grants specified SP/AP.
// Strider Mode Experience Milestones (Strider Mode p.15) — list verified against the book
// 2026-08-24; the sp/ap values still want a look at the printed page (GOTCHA 2).
// Strider Mode, Appendix: Collected Tables, "Experience Milestones" — all ten entries and their
// points confirmed by the owner's rulebook check, 2026-12-07.
const XP_MILESTONES = [
  { name: 'Accept a mission from a patron',         sp: 0, ap: 1 },
  { name: 'Achieve a notable personal goal',        sp: 1, ap: 1 },
  { name: 'Complete a patron\'s mission',           sp: 1, ap: 1 },
  { name: 'Complete a meaningful journey',          sp: 2, ap: 0 },
  { name: 'Face a Noteworthy Encounter (journey)',  sp: 1, ap: 0 },
  { name: 'Reveal a significant location/discovery',sp: 0, ap: 1 },
  { name: 'Overcome a tricky obstacle',             sp: 1, ap: 0 },
  { name: 'Participate in a Council',               sp: 1, ap: 0 },
  { name: 'Survive a dangerous combat',             sp: 0, ap: 1 },
  { name: 'Face a Revelation Episode',              sp: 0, ap: 1 }
];

// Moria solo Experience Milestones (Moria solo rules p.211).
const MORIA_EXP_MILESTONES = [
  { name: 'Reclaim a new Safe Haven within Moria',          sp: 3, ap: 3 },
  { name: 'Achieve a mission or quest',                     sp: 2, ap: 2 },
  { name: 'Achieve a notable personal goal',               sp: 1, ap: 1 },
  { name: 'Retrieve a notable treasure',                   sp: 1, ap: 1 },
  { name: 'Reach or reveal a significant location',        sp: 0, ap: 1 },
  { name: 'Survive a dangerous battle',                    sp: 0, ap: 1 },
  { name: 'Face a Revelation Episode',                     sp: 0, ap: 1 },
  { name: 'Defeat a notable foe',                          sp: 1, ap: 0 },
  { name: 'Overcome a tricky obstacle',                    sp: 1, ap: 0 },
  { name: 'Face a Noteworthy Encounter during a journey',  sp: 1, ap: 0 }
];
// Fellowship Phase Interruption (Moria solo rules p.223) — Feat die, on an Eye during FP.
const FP_INTERRUPTIONS = { eye: 'Orcs attack in force!', 1: "Madness among Balin's folk", 2: 'Orcs test your defences', 3: 'Drums in the deep', 4: 'Supplies run short', 5: 'Saboteurs or assassins strike', 6: 'Orcs encamp nearby', 7: "Strife among Balin's folk", 8: 'Collapsing or unstable environs', 9: 'Squabbles among your band', 10: 'Goblin spies skulking about', rune: 'Dark dreams plague your rest' };

async function openMilestonePicker() {
  const MS = isMoria() ? MORIA_EXP_MILESTONES : XP_MILESTONES;
  const buttons = MS.map((m, i) => {
    const award = (m.sp ? `+${m.sp} SP` : '') + (m.sp && m.ap ? ' ' : '') + (m.ap ? `+${m.ap} AP` : '');
    return {
      label: `${m.name} (${award})`,
      value: i,
      style: 'background:var(--card-bg);color:var(--ink);border:1px solid var(--border);border-radius:var(--r-sm);padding:8px 10px;font-size:var(--fs-xs);font-weight:500;cursor:pointer;text-align:left'
    };
  });
  buttons.push({ label: 'Cancel', value: -1, style: 'background:var(--btn-secondary-bg);color:white;border:1px solid var(--btn-secondary-bg);border-radius:var(--r-sm);padding:10px;font-size:var(--fs-md);cursor:pointer' });
  const pick = await showModal({
    title: '🏆 Award Milestone XP',
    message: (isMoria() ? 'Moria solo campaign milestones. ' : 'Per Strider Mode supplement. ') + 'Pick the milestone your hero achieved. <strong>Pick only one per scene/challenge.</strong>',
    buttons
  });
  if (pick === -1 || pick == null) return;
  const m = MS[pick];
  const sp = parseInt(char.skillPts) || 0;
  const ap = parseInt(char.advPts) || 0;
  char.skillPts = sp + m.sp;
  char.advPts = ap + m.ap;
  char.experienceMode = 'milestone';
  saveCharacter();
  render();
  await alertStyled(`🏆 Milestone: <strong>${m.name}</strong><br>+${m.sp} SP, +${m.ap} AP.<br><br>SP: ${sp} → ${char.skillPts}<br>AP: ${ap} → ${char.advPts}`, 'Milestone Awarded');
}

/* ---------- Milestones offered at the moment they happen ----------
   Solo play earns XP by Experience Milestones, but only the Award-a-milestone list behind the
   portrait gave them: a whole adventure could end at 0 XP. When something matching a milestone
   happens, it is put on the Story screen as "Claim milestone: …"; the player taps to claim it (they judge
   whether it was meaningful). Names must match the active list (XP_MILESTONES / MORIA_…). */
function offerMilestone(name, moriaName) {
  if (!char || char.experienceMode !== 'milestone' || char.retired) return;
  if (typeof tableActive === 'function' && tableActive()) return;
  const moria = typeof isMoria === 'function' && isMoria();
  const want = moria ? moriaName : name; if (!want) return;
  const m = (moria ? MORIA_EXP_MILESTONES : XP_MILESTONES).find(x => x.name === want); if (!m) return;
  const due = char.milestonesDue = Array.isArray(char.milestonesDue) ? char.milestonesDue : [];
  if (due.some(x => x.name === m.name)) return;
  due.push({ name: m.name, sp: m.sp, ap: m.ap });
  saveCharacter();
  // A milestone whose fact is plain (a journey finished, a council held, a fight won…) is claimed
  // at once, with Undo; only the patron's mission needs the player's word, and is asked when you
  // head home (owner's choice 2026-12-26: beginners could not judge nine banners).
  if (milestoneIsPlain(m.name)) { claimMilestone(due.length - 1, true); return; }
  // On ▶ Play the milestone banner already says it; the note is for a player who is elsewhere.
  const onPlay = (() => { const p = document.getElementById('panel-play'); return !!(p && p.classList.contains('active')); })();
  if (onPlay) { if (typeof renderPlay === 'function') renderPlay(); }
  else if (typeof showToast === 'function') showToast(`Milestone reached: ${m.name}. Claim it on the Story screen.`);
}
function milestoneIsPlain(name) {
  if (name !== 'Complete a patron\'s mission') return true;
  return !!(char.saga && char.saga.errandDone === true);   // the player said yes when heading home
}
/** Undo an automatic claim: the points go back, and the milestone is let go. */
function unclaimMilestone(name, sp, ap) {
  char.skillPts = Math.max(0, (parseInt(char.skillPts) || 0) - (sp || 0));
  char.advPts = Math.max(0, (parseInt(char.advPts) || 0) - (ap || 0));
  if (typeof logTimeline === 'function') logTimeline('xp', `Milestone undone: ${name}`);
  // The line's own Undo goes once used, and the line says so.
  try { if (typeof _playFeed !== 'undefined') _playFeed.forEach(f => { if (String(f.text).includes('data-ms-undo="' + escapeHtml(name) + '"')) f.text = String(f.text).replace(/ <button type="button" class="btn-quiet ms-undo"[^>]*>Undo<\/button>/, ' <em>(undone)</em>'); }); } catch (e) {}
  saveCharacter(); render(); if (typeof renderPlay === 'function') renderPlay();
}
function claimMilestone(i, auto) {
  const due = Array.isArray(char.milestonesDue) ? char.milestonesDue : [];
  const m = due[i]; if (!m) return;
  due.splice(i, 1);
  char.skillPts = (parseInt(char.skillPts) || 0) + (m.sp || 0);
  char.advPts = (parseInt(char.advPts) || 0) + (m.ap || 0);
  if (typeof logTimeline === 'function') logTimeline('xp', `Milestone: ${m.name} (+${m.sp || 0} SP, +${m.ap || 0} AP)`);
  saveCharacter();
  const award = [m.sp ? `+${m.sp} Skill point${m.sp > 1 ? 's' : ''}` : '', m.ap ? `+${m.ap} Adventure point${m.ap > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
  // Told beside the beat it belongs to, not as a new beat: a new one hid what you had just been
  // told (the three rumour words vanished the moment you claimed; sweep 2026-12-10).
  const why = (typeof MILESTONE_WHY !== 'undefined' && MILESTONE_WHY[m.name]) || '';
  // A claimed-at-once milestone carries its Undo in its own line: the yellow note with Undo sat over
  // the bottom of the screen and hid the next button (fresh beginners, 2026-12-27).
  const onPlay = typeof playSay === 'function' && char.saga && char.saga.started;
  const undoBtn = auto && onPlay ? ` <button type="button" class="btn-quiet ms-undo" data-ms-undo="${escapeHtml(m.name)}" onclick='event.stopPropagation();unclaimMilestone(${JSON.stringify(m.name).replace(/'/g, "&#39;")}, ${m.sp || 0}, ${m.ap || 0})'>Undo</button>` : '';
  if (onPlay) {
    playSay(`<strong>Milestone:</strong> ${why ? escapeHtml(why) + ' — ' : ''}${award}, to improve your hero later. <small>(${escapeHtml(m.name)})</small>${undoBtn}`, 'aside');
    // Kept through the next clearing of the Story screen: arriving claims the journey's milestone,
    // then the new place clears the screen, and the line was gone (play-together S15).
    try { if (typeof _playFeed !== 'undefined' && _playFeed.length) _playFeed[_playFeed.length - 1].keep = true; } catch (e) {}
    try { if (typeof pushBlock === 'function') pushBlock('auto', 'note', `Milestone: ${m.name}. ${award}.`, 'milestone'); } catch (e) {}
  }
  if (auto && !onPlay && typeof showToast === 'function') {
    const nm = m.name, sp = m.sp, ap = m.ap;
    showToast(`Milestone: ${award}.`, { label: 'Undo', fn: () => unclaimMilestone(nm, sp, ap) });
  }
  render(); if (typeof renderPlay === 'function') renderPlay();
}

/** Let a milestone go: the player judged it did not matter. It can be earned again next time. */
function dismissMilestone(i) {
  const due = Array.isArray(char.milestonesDue) ? char.milestonesDue : [];
  if (!due[i]) return;
  due.splice(i, 1);
  saveCharacter();
  render(); if (typeof renderPlay === 'function') renderPlay();
}

async function rollPatronQuest() {
  const patron = char.patron;
  const pk = (typeof patronKey === 'function') ? patronKey(patron) : patron;
  if (!pk || !PATRON_QUESTS[pk]) {
    await alertStyled('Set your Patron on the Build tab first (Strider Mode supplement quests are available for the 6 Core Rules patrons).', 'No Patron');
    return;
  }
  const quests = PATRON_QUESTS[pk];
  const die = Math.floor(Math.random() * 6) + 1;
  const quest = quests[die - 1];
  await alertStyled(`<strong>Patron Quest from ${patron}</strong> (Success die: ${die})<br><br>${quest}<br><br><small>Treat the open questions as inspiration: imagine the Patron's full briefing, or use the Oracle (Telling / Lore) to flesh out details.</small>`, '📜 Patron Quest');
}

/* ---------- ORACLE TABLES (Strider Mode) ---------- */
const TELLING_THRESHOLDS = { certain: 1, likely: 4, middling: 6, doubtful: 8, unthinkable: 10 };

const LORE_TABLE = {
  // Keys: 'eye' | 'rune' | 1..10 → arrays of 6 rows of {action, aspect, focus}
  'eye': [
    { action:'Abandon',  aspect:'Corrupted',   focus:'Curse' },
    { action:'Attack',   aspect:'Cruel',       focus:'Despair' },
    { action:'Betray',   aspect:'Deceptive',   focus:'Enemy' },
    { action:'Corrupt',  aspect:'Fell',        focus:'Fear' },
    { action:'Defeat',   aspect:'Ruined',      focus:'Shadow' },
    { action:'Weaken',   aspect:'Treacherous', focus:'War' }
  ],
  'rune': [
    { action:'Believe',    aspect:'Flourishing', focus:'Courage' },
    { action:'Bolster',    aspect:'Beautiful',   focus:'Duty' },
    { action:'Defend',     aspect:'Good',        focus:'Fellowship' },
    { action:'Forgive',    aspect:'Kind',        focus:'Hope' },
    { action:'Resist',     aspect:'Gentle',      focus:'Love' },
    { action:'Strengthen', aspect:'Wondrous',    focus:'Peace' }
  ],
  1: [
    { action:'Aid',    aspect:'Active',    focus:'Battle' },
    { action:'Arrive', aspect:'Ancient',   focus:'Border' },
    { action:'Await',  aspect:'Bold',      focus:'Burden' },
    { action:'Breach', aspect:'Bright',    focus:'Council' },
    { action:'Break',  aspect:'Broken',    focus:'Court' },
    { action:'Capture',aspect:'Cheerless', focus:'Creature' }
  ],
  2: [
    { action:'Change', aspect:'Cold',      focus:'Darkness' },
    { action:'Chase',  aspect:'Concealed', focus:'Death' },
    { action:'Command',aspect:'Dangerous', focus:'Defence' },
    { action:'Control',aspect:'Dark',      focus:'Depths' },
    { action:'Create', aspect:'Dead',      focus:'Doubt' },
    { action:'Defy',   aspect:'Defended',  focus:'Dreams' }
  ],
  3: [
    { action:'Demand',  aspect:'Desolate',  focus:'Fate' },
    { action:'Discover',aspect:'Destroyed', focus:'Fire' },
    { action:'Disguise',aspect:'Dreadful',  focus:'Folk' },
    { action:'Endure',  aspect:'Empty',     focus:'Followers' },
    { action:'Escape',  aspect:'Evil',      focus:'Greed' },
    { action:'Evade',   aspect:'Faded',     focus:'Haven' }
  ],
  4: [
    { action:'Explore', aspect:'Far-reaching', focus:'History' },
    { action:'Find',    aspect:'Fierce',       focus:'Honour' },
    { action:'Focus',   aspect:'Foreboding',   focus:'Journey' },
    { action:'Gather',  aspect:'Forgotten',    focus:'Kindred' },
    { action:'Guard',   aspect:'Fragile',      focus:'Knowledge' },
    { action:'Guide',   aspect:'Ghastly',      focus:'Land' }
  ],
  5: [
    { action:'Hide',    aspect:'Gloomy',       focus:'Leader' },
    { action:'Hinder',  aspect:'Growing',      focus:'Legend' },
    { action:'Hoard',   aspect:'Hidden',       focus:'Life' },
    { action:'Hold',    aspect:'Ill-fated',    focus:'Light' },
    { action:'Hunt',    aspect:'Impenetrable', focus:'Luck' },
    { action:'Journey', aspect:'Inspiring',    focus:'Memory' }
  ],
  6: [
    { action:'Lead',  aspect:'Isolated', focus:'Message' },
    { action:'Learn', aspect:'Lofty',    focus:'Might' },
    { action:'Leave', aspect:'Lost',     focus:'Nature' },
    { action:'Lose',  aspect:'Menacing', focus:'Pain' },
    { action:'Mourn', aspect:'Mighty',   focus:'Path' },
    { action:'Move',  aspect:'Mysterious',focus:'Patron' }
  ],
  7: [
    { action:'Persist',  aspect:'Noble',      focus:'Peril' },
    { action:'Preserve', aspect:'Obstructed', focus:'Plan' },
    { action:'Prevent',  aspect:'Old',        focus:'Power' },
    { action:'Refuse',   aspect:'Ominous',    focus:'Prophecy' },
    { action:'Reject',   aspect:'Open',       focus:'Quest' },
    { action:'Remove',   aspect:'Peaceful',   focus:'Refuge' }
  ],
  8: [
    { action:'Replenish',aspect:'Restored', focus:'Riddle' },
    { action:'Restore',  aspect:'Sheltered',focus:'Ruins' },
    { action:'Scheme',   aspect:'Silent',   focus:'Rumour' },
    { action:'Search',   aspect:'Simple',   focus:'Secret' },
    { action:'Seize',    aspect:'Small',    focus:'Skill' },
    { action:'Share',    aspect:'Sombre',   focus:'Song' }
  ],
  9: [
    { action:'Slay',    aspect:'Stony',    focus:'Story' },
    { action:'Steal',   aspect:'Stout',    focus:'Strength' },
    { action:'Summon',  aspect:'Stricken', focus:'Time' },
    { action:'Surrender',aspect:'Stubborn',focus:'Tool' },
    { action:'Surround',aspect:'Twisted',  focus:'Treasure' },
    { action:'Threaten',aspect:'Unnatural',focus:'Trust' }
  ],
  10: [
    { action:'Transform',aspect:'Veiled',   focus:'Truth' },
    { action:'Trap',     aspect:'Vigorous', focus:'Vengeance' },
    { action:'Trick',    aspect:'Weary',    focus:'Wealth' },
    { action:'Uncover',  aspect:'Wild',     focus:'Weapon' },
    { action:'Uphold',   aspect:'Wretched', focus:'Wilds' },
    { action:'Withstand',aspect:'Young',    focus:'Wish' }
  ]
};

// Moria Lore Keywords Matrix (Moria solo rules p.208) — 4 columns: Action / Aspect / Focus / Feature.
// Keys: 'rune' | 'eye' | 1..10 → arrays of 6 rows, each [action, aspect, focus, feature].
const MORIA_LORE = {
  rune: [['Believe','Alluring','Courage','Artefact'],['Bolster','Cheery','Duty','Artwork'],['Defend','Gentle','Fellowship','Illumination'],['Forgive','Good','Hope','Plants'],['Resist','Kind','Love','Shelter'],['Strengthen','Wondrous','Peace','Treasure']],
  eye:  [['Abandon','Corrupted','Curse','Darkness'],['Attack','Cruel','Despair','Ruin'],['Betray','Deceptive','Enemy','Blood'],['Corrupt','Fell','Fear','Bones'],['Defeat','Despoiled','Shadow','Corpse'],['Weaken','Treacherous','War','Trap']],
  1:  [['Aid','Abandoned','Ally','Archive'],['Ambush','Adorned','Border','Armament'],['Arrive','Ancient','Burden','Barricade'],['Await','Blocked','Community','Battlefield'],['Breach','Bold','Council','Bridge'],['Break','Broken','Court','Cave-in']],
  2:  [['Capture','Cheerless','Death','Chill'],['Change','Colossal','Decay','Container'],['Chase','Concealed','Defence','Creature'],['Command','Dangerous','Doubt','Dead-end'],['Control','Dead','Dream','Debris'],['Craft','Defended','Fate','Doorway']],
  3:  [['Defy','Destroyed','Folk','Dust'],['Deliver','Dreadful','Followers','Echoes'],['Demand','Fierce','Fortune','Encampment'],['Discover','Flourishing','Greed','Enchantment'],['Disguise','Foreboding','Haven','Excavation'],['Endure','Forgotten','Health','Fire']],
  4:  [['Escape','Forsaken','History','Fissure'],['Evade','Fragile','Honour','Fortification'],['Explore','Ghastly','Ill-fortune','Gate'],['Fortify','Gloomy','Journey','Ghost'],['Gather','Grand','Kin','Heat'],['Guard','Haunted','Knowledge','Heights']],
  5:  [['Guide','Hidden','Land','Hideaway'],['Hide','Impenetrable','Leader','Illusion'],['Hinder','Imposing','Legend','Inscription'],['Hoard','Inspiring','Life','Lair'],['Hold','Isolated','Memory','Machinery'],['Hunt','Lost','Message','Mist']],
  6:  [['Lead','Menacing','Gift','Monument'],['Learn','Mighty','Nature','Nest'],['Leave','Mysterious','Pain','Opening'],['Lose','Noble','Patron','Person'],['Mourn','Old','Peril','Pillar'],['Move','Ominous','Plan','Pit']],
  7:  [['Persist','Open','Power','Provisions'],['Preserve','Peaceful','Prophecy','Puzzle'],['Prevent','Precious','Quest','Rubbish'],['Reclaim','Restored','Refuge','Runes'],['Reject','Rugged','Riddle','Scratches'],['Remove','Secretive','Rumour','Silence']],
  8:  [['Replenish','Simple','Secret','Smoke'],['Restore','Small','Skill','Sound'],['Scheme','Stout','Song','Stairs'],['Search','Stricken','Story','Stench'],['Seize','Stubborn','Strength','Stone'],['Share','Swift','Survival','Tomb']],
  9:  [['Slay','Towering','Threat','Tool'],['Steal','Tricky','Time','Trail'],['Summon','Twisted','Trust','Vault'],['Surrender','Unfathomable','Truth','Viewpoint'],['Surround','Unnatural','Vengeance','Vision'],['Threaten','Unstable','Wealth','Voice']],
  10: [['Transform','Veiled','Weapon','Wall'],['Travel','Vigorous','Wish','Warren'],['Trick','Weary','Wound','Water'],['Uncover','Wild','Safety','Whispers'],['Uphold','Wretched','Scar','Wind'],['Withstand','Young','Magic','Wood']]
};

const FORTUNE_TABLE = [
  { roll: 'eye',  text: 'The Eye of the Enemy focuses elsewhere. Decrease Eye Awareness by 1.' },
  { roll: 1,  text: 'You may bypass a threat without attracting notice.' },
  { roll: 2,  text: 'You gain the attention of a potential ally.' },
  { roll: 3,  text: 'An enemy inadvertently reveals their position.' },
  { roll: 4,  text: 'You gain favoured ground.' },
  { roll: 5,  text: 'Enemies run afoul of danger.' },
  { roll: 6,  text: 'You locate or learn of a useful item.' },
  { roll: 7,  text: 'Your success instils new hope or renewed resolve.' },
  { roll: 8,  text: 'You find a moment of comfort or safety.' },
  { roll: 9,  text: 'You learn or realize something which gives helpful insight into your mission.' },
  { roll: 10, text: 'You encounter an opportunity suited to your nature or abilities.' },
  { roll: 'rune', text: 'An unexpected ally appears or sends aid.' }
];

const ILL_FORTUNE_TABLE = [
  { roll: 'eye',  text: 'Your actions catch the Eye of the Enemy. Increase Eye Awareness by 2.' },
  { roll: 1,  text: 'You draw unwanted attention.' },
  { roll: 2,  text: 'Your actions are observed by someone of ill-intent.' },
  { roll: 3,  text: 'Unexpected enemies emerge or are sighted.' },
  { roll: 4,  text: 'You are hindered by difficult terrain or an unfavourable environment.' },
  { roll: 5,  text: 'You find yourself ill-equipped for the circumstances.' },
  { roll: 6,  text: 'A favoured weapon or item is lost, broken, or sacrificed.' },
  { roll: 7,  text: 'You are plagued by troubling visions or thoughts.' },
  { roll: 8,  text: 'An old injury or stress resurfaces.' },
  { roll: 9,  text: 'You learn or realize something which adds a new complication to your mission.' },
  { roll: 10, text: 'You face a test which is contrary to your nature or abilities.' },
  { roll: 'rune', text: 'An ally becomes a hindrance or liability.' }
];

let oracleHistory = JSON.parse(localStorage.getItem('tor2e-oracle-history') || '[]');
function saveOracleHistory() {
  oracleHistory = oracleHistory.slice(0, ORACLE_KEEP);
  localStorage.setItem('tor2e-oracle-history', JSON.stringify(oracleHistory));
}
function logOracleRoll(label, result, journalText) {
  oracleHistory.unshift({
    at: Date.now(),
    label, result,
    time: new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})
  });
  saveOracleHistory();
  renderOracleHistory();
  // journalText (optional) lets callers supply Halbarad-style "Q → Tool(odds) → Answer" notation.
  if (typeof journalAuto === 'function') journalAuto('ojc', 'oracle', journalText || `${label} → ${result}`);
}
function renderOracleHistory() {
  const el = document.getElementById('oracle-history');
  if (!el) return;
  if (oracleHistory.length === 0) {
    el.innerHTML = emptyState('No rolls yet.', 'dice', { label: 'Ask the Oracle', fn: "(document.getElementById('ask-q')||{}).focus&&document.getElementById('ask-q').focus();document.getElementById('ask-q')&&document.getElementById('ask-q').scrollIntoView({block:'center'})" });
    return;
  }
  // Round 8: each ask is a small slip; a yes/no answer carries its wax seal
  const sealOf = r => { const t = String(r || ''); if (/^YES/i.test(t)) return /rune|and\b/i.test(t) ? ['Y', 'seal-and'] : ['Y', 'seal-yes']; if (/^NO/i.test(t)) return /eye|worse/i.test(t) ? ['N', 'seal-worse'] : ['N', 'seal-no']; return null; };
  el.innerHTML = oracleHistory.map((h, i) => { const sl = sealOf(h.result); return `<div class="or-slip${sl ? ' has-seal' : ''}">${sl && typeof waxSeal === 'function' ? waxSeal(sl[0], 'or-seal ' + sl[1]) : '<span class="or-quill" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#i-feather"/></svg></span>'}<span class="or-txt"><strong>${h.label}</strong> · ${h.result}</span> <span class="or-time" style="color:var(--text-muted);font-size:var(--fs-xs)">${h.time} <button onclick="deleteOracleRollAt(${i})" aria-label="Delete this oracle roll" title="Delete this roll" style="background:none;border:none;color:var(--text-faint);cursor:pointer;font-size:var(--fs-md);padding:0 0 0 4px;vertical-align:middle">×</button></span></div>`; }).join('');
}
// Delete one oracle roll (× on a row). Rows render in array order, so the index is direct.
function deleteOracleRollAt(i) {
  if (i < 0 || i >= oracleHistory.length) return;
  oracleHistory.splice(i, 1);
  saveOracleHistory();
  renderOracleHistory();
}
// Delete the whole oracle history (🗑 Clear button; confirmed). Device-global, not per-hero.
async function clearOracleHistory() {
  if (!oracleHistory.length) { alert('No oracle rolls to clear.'); return; }
  if (!await confirmStyled(`Delete all ${oracleHistory.length} oracle roll(s)? This history is shared across heroes on this device.`, 'Clear Oracle History', {yes:'Delete oracle history', no:'Keep it'})) return;
  oracleHistory.length = 0;
  saveOracleHistory();
  renderOracleHistory();
}

// Core Telling-Table resolution — shared by the Oracle tab and the inline Chronicle ask.
// Rolls, logs (structured Q→Tool→Answer into the Chronicle), and returns the result.
function _tellingResult(q, chance) {
  const threshold = TELLING_THRESHOLDS[chance] || 6;
  const r = rollFeatOnce();
  let answer, twist = '';
  if (r.special === 'rune') { answer = 'YES'; twist = ' (extreme result or twist — Gandalf Rune)'; }
  else if (r.special === 'eye') { answer = 'NO'; twist = ' (extreme result or twist — Eye of Sauron)'; }
  else { answer = r.value >= threshold ? 'YES' : 'NO'; }
  const chanceLabel = chance.charAt(0).toUpperCase() + chance.slice(1);
  const jtext = `Q: ${q || '(unstated)'} · Telling Table (${chanceLabel}) → ${answer}${twist}`;
  // No question typed: no empty quotes in the history.
  logOracleRoll(`Telling (${chance})${q ? `: "${q.substring(0,30)}${q.length>30?'…':''}"` : ''}`, `${answer}${twist}`, jtext);
  return { answer, twist, r, threshold };
}
function rollTellingTable() {
  const q = (document.getElementById('oracle-telling-q').value || '').trim();
  const chance = document.getElementById('oracle-telling-chance').value;
  const res = _tellingResult(q, chance);
  const resultEl = document.getElementById('oracle-telling-result');
  resultEl.style.display = 'block';
  resultEl.innerHTML = `<strong>Q:</strong> ${escapeHtml(q || '(no question entered)')}<br>` +
    `<strong>Feat die:</strong> ${res.r.label} · chance: ${chance} (yes if ≥ ${res.threshold})<br>` +
    `<strong style="color:${res.answer==='YES'?'var(--success-text)':'var(--error-text)'};font-size:var(--fs-lg)">→ ${res.answer}${res.twist}</strong>`;
  return Object.assign({ q, chance }, res);
}
// A random Lore row (Action/Aspect/Focus) from the active table — used by Chronicle Lore + random events.
function _randomLoreRow() {
  const moria = isMoria();
  const r = rollFeatOnce();
  const sectionKey = r.special === 'eye' ? 'eye' : (r.special === 'rune' ? 'rune' : r.value);
  const rowIdx = Math.floor(Math.random() * 6);
  if (moria) { const a = (MORIA_LORE[sectionKey] || MORIA_LORE[1])[rowIdx]; return { action: a[0], aspect: a[1], focus: a[2] }; }
  return (LORE_TABLE[sectionKey] || LORE_TABLE[1])[rowIdx];
}

function rollLoreTable() {
  const colsBtn = document.querySelector('#oracle-lore-cols .seg-btn.active');
  let cols = colsBtn ? colsBtn.dataset.val : 'all';
  const moria = isMoria();
  if (cols === 'feature' && !moria) cols = 'all';  // safety: Feature only exists in Moria
  const r = rollFeatOnce();
  const sectionKey = r.special === 'eye' ? 'eye' : (r.special === 'rune' ? 'rune' : r.value);
  const rowIdx = Math.floor(Math.random() * 6);
  let row;
  if (moria) {
    const a = (MORIA_LORE[sectionKey] || MORIA_LORE[1])[rowIdx];
    row = { action: a[0], aspect: a[1], focus: a[2], feature: a[3] };
  } else {
    row = (LORE_TABLE[sectionKey] || LORE_TABLE[1])[rowIdx];
  }
  const parts = [];
  if (cols === 'action' || cols === 'all') parts.push(`<strong>Action:</strong> ${row.action}`);
  if (cols === 'aspect' || cols === 'all') parts.push(`<strong>Aspect:</strong> ${row.aspect}`);
  if (cols === 'focus'  || cols === 'all') parts.push(`<strong>Focus:</strong> ${row.focus}`);
  if (moria && (cols === 'feature' || cols === 'all')) parts.push(`<strong>Feature:</strong> ${row.feature}`);
  const phrase = parts.map(p => p.replace(/<[^>]+>/g, '').replace(/^\w+:\s*/, '')).filter(Boolean).join(' / ');
  const resultEl = document.getElementById('oracle-lore-result');
  resultEl.style.display = 'block';
  resultEl.innerHTML = `<strong>Feat ${r.label} / Success ${rowIdx + 1}</strong>${moria ? ' <small style="color:var(--gold)">(Moria)</small>' : ''}<br>` + parts.join('<br>') + `<br><br><em>Phrase: <strong>"${phrase}"</strong></em>`;
  logOracleRoll(`Lore (${cols})`, phrase);
  return { phrase, row, cols, r, moria };
}

function rollFortuneTable(ill) {
  const table = ill ? ILL_FORTUNE_TABLE : FORTUNE_TABLE;
  const r = rollFeatOnce();
  let entry;
  if (r.special === 'eye') entry = table[0];
  else if (r.special === 'rune') entry = table[11];
  else entry = table.find(e => e.roll === r.value) || table[0];
  const elId = ill ? 'oracle-illfortune-result' : 'oracle-fortune-result';
  const el = document.getElementById(elId);
  el.style.display = 'block';
  el.innerHTML = `<strong>Feat die:</strong> ${r.label}<br><strong style="color:${ill?'var(--error-text)':'var(--success-text)'}">${entry.text}</strong>`;
  logOracleRoll(ill ? 'Ill-Fortune' : 'Fortune', entry.text.substring(0, 80) + (entry.text.length > 80 ? '…' : ''));
}

/* ---------- EYE OF MORDOR ---------- */
// Hunt thresholds by region (Strider Mode). Verified with the owner 2026-08-24: FIVE regions.
// The app previously carried only three and labelled 14 as "Dark", which is actually the
// Shadow-lands value — Dark lands are 12. See CLAUDE.md for the Moria consequence.
const HUNT_THRESHOLDS = { free: 20, border: 18, wild: 16, shadow: 14, dark: 12 };
const REVELATION_EPISODE_TABLE = [
  { roll: 'eye', name: 'Conflict brews between allies', desc: 'Tensions flare — an ally turns against you or another in your circle.' },
  { roll: 1, name: 'Safe Haven in peril', desc: 'Internal strife or an external threat puts your Safe Haven in danger.' },
  { roll: 2, name: 'Unexpected danger ahead', desc: 'A new threat blocks the path, forcing a new route.' },
  { roll: 3, name: 'Nature corrupted', desc: 'The wilds themselves seem to turn against you.' },
  { roll: 4, name: 'Spies report your mission', desc: 'Servants of the Enemy carry word of your purpose.' },
  { roll: 5, name: 'Ambush', desc: 'Enemy minions launch an attack or lay a trap.' },
  { roll: 6, name: 'On your trail', desc: 'Enemy minions pick up your tracks.' },
  { roll: 7, name: 'Important location lost', desc: 'A place vital to your mission is overtaken by an enemy.' },
  { roll: 8, name: 'Cursed possession', desc: 'An item you carry holds a curse, or is hunted.' },
  { roll: 9, name: 'Temptation', desc: 'You are tempted by something greatly desired.' },
  { roll: 10, name: 'Malicious lies', desc: 'Whispers and false rumours cause others to mistrust or fear you.' },
  { roll: 'rune', name: 'Important ally endangered', desc: 'Someone vital to your story is put in mortal peril.' }
];

function calcStartingEyeAwareness() {
  // Per Strider Mode: Hobbits/Men 0, Dwarves 1, Dúnedain/Elves 2, High Elves 3 + 1 if Valour ≥ 4 + 1 per Famous Weapon/Armour.
  let ea = 0;
  const culture = char.culture || '';
  if (culture.startsWith('High Elves')) ea = 3;        // High Elves of Rivendell
  else if (culture.startsWith('Dwarves')) ea = 1;
  else if (culture.startsWith('Rangers of the North') || culture.startsWith('Elves')) ea = 2;
  if ((parseInt(char.valour) || 0) >= 4) ea += 1;
  const famousCount = (char.magicalItems || []).filter(mi => mi.type === 'Famous Weapon' || mi.type === 'Famous Armour').length;
  ea += famousCount;
  return ea;
}

/** Reset the Eye to its starting value. `quiet` when a larger step does it on the way (a Fellowship
    Phase): the number is on the Eye in the corner, and a "Got it" note on top of the phase's own
    recap was a dead end (UX bots, 2026-12-08). */
function resetEyeAwarenessToStarting(quiet) {
  const ea = calcStartingEyeAwareness();
  const b0 = parseInt(char.eyeAwareness) || 0;
  char.eyeAwareness = ea;
  saveCharacter();
  render();
  if (quiet) { eyeSay(b0, ea, 'it rests at its starting value for the new adventure'); return ea; }
  (typeof tellPlayer === 'function' ? tellPlayer : alert)(`Eye Awareness is back to its starting value: ${ea}.\n\n` + (
    (char.culture && char.culture.startsWith('Dwarves')) ? '+1 culture (Dwarves), ' :
    (char.culture && (char.culture.startsWith('Rangers of the North') || char.culture.startsWith('Elves'))) ? '+2 culture, ' : '+0 culture, '
  ) + `+${(parseInt(char.valour) || 0) >= 4 ? 1 : 0} Valour ≥ 4, +${(char.magicalItems || []).filter(mi => mi.type === 'Famous Weapon' || mi.type === 'Famous Armour').length} Famous item(s).`);
}

function setHuntRegion(region) {
  char.huntRegion = region;
  saveCharacter();
  refreshEyeOfMordor();
}

/* Sequence guard: a prerequisite is missing, so say so AND offer the trip. Replaces bare alert()s
   that named a destination the player then had to find themselves. */
async function requireStep(message, tabId, cardId, title) {
  const go = await showModal({
    title: title || '⚠️ Do this first',
    message,
    buttons: [
      { label: 'Take me there →', value: 'go' },
      { label: 'Stay here', value: null, style: 'background:var(--btn-secondary-bg);color:white;border:1px solid var(--btn-secondary-bg);border-radius:var(--r-sm);padding:10px;font-size:var(--fs-md);cursor:pointer' }
    ]
  });
  if (go === 'go') {
    const t = document.querySelector('.tab[data-tab=' + tabId + ']');
    if (t) t.click();
    if (cardId && tabId === 'build' && typeof buildGoToCard === 'function') buildGoToCard(cardId);
    if (cardId && tabId === 'character' && typeof setCharEditing === 'function') { const c = document.getElementById(cardId); if (c && c.closest('#char-edit')) setCharEditing(true, editSectionOf(c)); }
    if (cardId) setTimeout(() => {
      const c = document.getElementById(cardId); if (!c) return;
      const card = c.closest('.card');   // an accordion (Band) may have the target folded shut
      if (card && typeof openCard === 'function' && card.classList.contains('collapsed')) openCard(card);
      c.scrollIntoView({ block: 'center' });
    }, 60);
  }
  return false;
}

/* ---------- SEQUENCE-OF-PLAY GATING (2026-08-20) ----------
   Three places offered two live buttons for one decision, so a player could pick the wrong route or
   double-apply: the XP scheme (session XOR milestone), and the Fellowship Phase (core wizard vs the
   Moria variant, which has no Yule). Mode/choice now decides which single control is shown. */

/* XP scheme: session XP and Milestone XP are alternatives, not a menu. Show the one this hero uses
   plus a switch link; ask once on first use if nothing has been chosen yet. */
function refreshXpMode() {
  const sBtn = document.getElementById('xp-session-btn');
  const mBtn = document.getElementById('xp-milestone-btn');
  const note = document.getElementById('xp-mode-note');
  if (!sBtn || !mBtn || !note) return;
  const mode = char.experienceMode === 'milestone' ? 'milestone' : 'session';
  sBtn.style.display = mode === 'session' ? '' : 'none';
  mBtn.style.display = mode === 'milestone' ? '' : 'none';
  mBtn.textContent = '🏆 Award Milestone XP';
  note.style.display = '';
  note.innerHTML = (mode === 'session'
      ? 'Earning XP per session. '
      : 'Earning XP per milestone (Strider Mode alternative). ')
    + '<a href="#" onclick="switchXpMode();return false" style="color:var(--gold)">switch</a>';
}
async function switchXpMode() {
  const to = char.experienceMode === 'milestone' ? 'session' : 'milestone';
  const msg = to === 'milestone'
    ? 'Switch to <strong>Milestone XP</strong>?<br><br>The Strider Mode alternative: instead of a flat +3 SP / +3 AP per session, you award XP when your hero achieves specific milestones (completing a journey, facing a Noteworthy Encounter, and so on).'
    : 'Switch to <strong>Session XP</strong>?<br><br>The standard rule: +3 Skill Points and +3 Adventure Points at the end of each play session.';
  if (!await confirmStyled(msg, '🏆 Experience scheme', {yes:'Switch scheme', no:'Keep current'})) return;
  char.experienceMode = to;
  char._xpModeChosen = true;   // an explicit choice is never overridden by a mode toggle
  saveCharacter();
  refreshXpMode();
}

/* Fellowship Phase: Moria has no Yule cycle, so in Moria mode the core 4-step wizard is replaced by
   a pointer to the Band tab's Hurried / Brief / Extended card. One live route at a time. */
function refreshFpEntry() {
  const btn = document.getElementById('fp-wizard-btn');
  const note = document.getElementById('fp-moria-note');
  if (!btn || !note) return;
  if (isMoria()) {
    btn.style.display = 'none';
    note.style.display = '';
    note.innerHTML = 'Moria expeditions use their own recovery (Hurried / Brief / Extended — no Yule). '
      + '<a href="#" onclick="document.querySelector(\'.tab[data-tab=band]\').click();return false" style="color:var(--gold)">Open it on the Band (Menu → Tools) →</a>';
  } else {
    btn.style.display = '';
    note.style.display = 'none';
  }
}

/** The hero's current Hunt threshold — one derivation, so every caller agrees. */
function huntThreshold(c) {
  const h = c || char;
  return huntBase(h.huntRegion, h) + (parseInt(h.huntMod) || 0);
}
/** A region's base Hunt threshold. Moria is a Dark Land but sets its own base: "The base Hunt
    threshold for a Company in Moria is set at 14, as Moria is considered a Dark Land" (Moria
    p.201); a region reclaimed from the Shadow is marked a Wild Land, 16 (p.206). */
const MORIA_HUNT_DARK = 14;
function huntBase(region, h) {
  h = h || char;
  const r = region || (h && h.huntRegion) || 'wild';
  if (h && h.moriaMode && r === 'dark') return MORIA_HUNT_DARK;
  return HUNT_THRESHOLDS[r] || 16;
}

/** Raise Eye Awareness. It has a CEILING: the tally runs to the Hunt threshold, a Revelation
    Episode happens, and the tally begins again. Without this it ran to 106/16 and the Revelation
    never came back — the solo game's pressure clock silently stopped meaning anything. */
function raiseEye(n, why) {
  // Moria's "Eyes in the Dark" Revelation: "For the rest of this expedition into Moria, all Eye
  // Awareness gains are doubled." Ends with the mission or a Fellowship Phase.
  const add = (parseInt(n) || 0) * (char.eyesInDark && char.moriaMode ? 2 : 1);
  if (add <= 0) return;
  const t = huntThreshold();
  const before = parseInt(char.eyeAwareness) || 0;
  char.eyeAwareness = Math.min(t, before + add);
  eyeSay(before, char.eyeAwareness, why);
  if (char.eyeAwareness >= t && before < t) _eyeThresholdReached();
  try { saveCharacter(); if (typeof refreshEyeOfMordor === 'function') refreshEyeOfMordor(); } catch (e) {}
}

/** The Eye moved: say so in the story, with its reason. It went 0 → 1 → 2 → 0 without a word
    (panel 2026-12-26, all eleven experts). Elsewhere the header pill shows it. */
function eyeSay(before, after, why) {
  before = parseInt(before) || 0; after = parseInt(after) || 0;
  if (before === after || typeof isSolo !== 'function' || !isSolo()) return;
  const p = document.getElementById('panel-play');
  if (!(p && p.classList.contains('active') && char.saga && char.saga.started) || typeof playSay !== 'function') return;
  const t = huntThreshold();
  playSay(`<strong>${after > before ? 'The Eye stirs' : 'The Eye looks away'}:</strong> ${before} → ${after} of ${t}${why ? ` — ${why}` : ''}.` +
    (after > before && after < t ? ` <small>At ${t} the Enemy finds you.</small>` : ''), 'aside');
}
/** Tapping the Eye: what it is, why it moves, what happens at the threshold. It opened the hero
    sheet with nothing about the Eye (panel 2026-12-26). */
async function openEyeInfo() {
  const ea = parseInt(char.eyeAwareness) || 0, t = huntThreshold();
  const region = char.huntRegion || 'wild';
  const land = ({ free: 'Free Lands', border: 'Border Lands', wild: 'Wild Lands', shadow: 'Shadow Lands', dark: 'a Dark Land' })[region] || region;
  const v = await showModal({ title: '👁 The Eye of the Enemy',
    message: `<p>How close the Enemy is to noticing you: <strong>${ea} of ${t}</strong>.</p>` +
      '<p><strong>It rises</strong> by 1 when an Eye shows on the big die on a roll outside a fight, by each point of Shadow you take, and when you use magic openly.</p>' +
      `<p><strong>At ${t}</strong> (the Hunt threshold for ${escapeHtml(land)}) a <strong>Revelation Episode</strong> happens — the Enemy acts against you — and the count starts again.</p>` +
      '<p><strong>It falls</strong> back to its starting value when a new adventure begins after a Fellowship Phase, and by 1 on a lucky Fortune roll.</p>',
    buttons: [{ label: 'Close', value: null, cancel: true }, { label: 'Open the Eye card', value: 'card', secondary: true }] });
  if (v === 'card') { const tab = document.querySelector('.tab[data-tab=character]'); if (tab) tab.click(); setTimeout(() => { const c = document.getElementById('eye-of-mordor-card'); if (c) c.scrollIntoView({ block: 'center' }); }, 60); }
}

let _revelationPrompted = false;
function _eyeThresholdReached() {
  if (_revelationPrompted) return;
  _revelationPrompted = true;
  setTimeout(async () => {
    try {
      const go = await showModal({
        title: '👁 The Eye turns your way',
        message: `Eye Awareness has reached the Hunt threshold (<strong>${huntThreshold()}</strong>). ` +
          'A <strong>Revelation Episode</strong> happens now — and afterwards the tally resets and begins again.' +
          '<br><br>Until you resolve it, the Eye cannot rise any further.',
        buttons: [
          { label: '🎲 Roll the Revelation Episode', value: 'roll' },
          { label: 'Later — I will roll it from the Eye card', value: null, style: 'background:var(--btn-secondary-bg);color:white;border:none;border-radius:var(--r-sm);padding:10px;font-size:var(--fs-md);cursor:pointer' }
        ]
      });
      if (go === 'roll') await rollRevelationEpisode();
    } catch (e) {} finally { _revelationPrompted = false; }
  }, 350);
}

function refreshEyeOfMordor() {
  const card = document.getElementById('eye-of-mordor-card');
  if (!card) return;
  card.style.display = isSolo() ? 'block' : 'none';
  // NB: hide the header pill on the way out too — the early return below skips updateEyePill(),
  // which would otherwise leave a stale 👁 pill on screen after leaving solo mode.
  if (!isSolo()) { updateEyePill(0, 0); return; }
  const ea = parseInt(char.eyeAwareness) || 0;
  const region = char.huntRegion || 'wild';
  const huntMod = parseInt(char.huntMod) || 0;  // Moria mission modifiers (prev mission + FP duration)
  const threshold = huntThreshold();          // one derivation (see raiseEye's ceiling)
  setText('eye-aware-v', ea);
  setText('eye-region-v', region.charAt(0).toUpperCase() + region.slice(1) + (huntMod ? (huntMod > 0 ? ' +' + huntMod : ' ' + huntMod) : ''));
  setText('eye-threshold-v', threshold);
  const regionPick = document.getElementById('eye-region-pick');
  if (regionPick) regionPick.value = region;
  const banner = document.getElementById('eye-revelation-banner');
  if (banner) banner.style.display = ea >= threshold ? 'block' : 'none';
  updateEyePill(ea, threshold);
}

/* Header pill: the Eye is the solo game's standing pressure clock, so keep it on screen from every
   tab rather than only on the Character card. Hidden outside solo modes. Tap = jump to the card. */
function updateEyePill(ea, threshold) {
  const pill = document.getElementById('eye-pill');
  if (!pill) return;
  if (!isSolo()) { pill.style.display = 'none'; return; }
  pill.style.display = '';
  const hit = ea >= threshold;
  const open = Math.min(1, ea / Math.max(1, threshold));
  const ry = (3 + open * 5).toFixed(1);   // the lid opens as the Enemy's gaze sharpens
  // Round 7: a drawn iris that warms from amber to fire as the Eye's gaze sharpens, with a slit pupil
  const mix = (a, b) => Math.round(a + (b - a) * open);
  const iris = `rgb(${mix(200, 214)},${mix(150, 52)},${mix(64, 24)})`;
  pill.innerHTML = `<svg class="eye-gauge" viewBox="0 0 32 20" width="22" height="14" aria-hidden="true"><path d="M1 10 Q16 ${10 - ry * 1.5} 31 10 Q16 ${10 + +ry * 1.5} 1 10 Z" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.6"/><ellipse class="eye-iris" cx="16" cy="10" rx="${(1.6 + open * 3).toFixed(1)}" ry="${ry}" fill="${iris}"/><ellipse class="eye-pupil" cx="16" cy="10" rx=".8" ry="${Math.max(1, ry - 1).toFixed(1)}" fill="#140806"/></svg>` +
    '<span class="eye-word">Eye</span> <span class="eye-num">' + ea + '/' + threshold + (hit ? ' <span class="sr-only">— </span>Revelation!' : '') + '</span>';
  pill.title = hit
    ? 'Eye Awareness ' + ea + ' has reached the Hunt threshold ' + threshold + ' — roll a Revelation Episode. Tap to open.'
    : 'Eye Awareness ' + ea + ' of ' + threshold + ' (Hunt threshold). Tap to open.';
  pill.style.opacity = '1';
  // The pill doubles as a gauge: a ring fills toward the Hunt threshold.
  pill.style.setProperty('--p', Math.min(100, Math.round(ea / Math.max(1, threshold) * 100)));
  pill.classList.toggle('hit', hit);
  pill.classList.toggle('near', !hit && threshold - ea <= 2);   // the Eye begins to glow two points out
}

async function rollRevelationEpisode() {
  offerMilestone('Face a Revelation Episode', 'Face a Revelation Episode');
  if (isMoria()) return rollMoriaRevelation();
  // Strider Mode supplement Revelation table.
  const r = rollFeatOnce();
  let entry;
  if (r.special === 'eye') entry = REVELATION_EPISODE_TABLE[0];
  else if (r.special === 'rune') entry = REVELATION_EPISODE_TABLE[11];
  else entry = REVELATION_EPISODE_TABLE.find(e => e.roll === r.value) || REVELATION_EPISODE_TABLE[0];
  // RAW: "Once the Revelation episode is resolved, the Eye Awareness level resets and the tally
  // begins again." Offer the reset here rather than telling the player to go and find a button.
  const doReset = await showModal({
    title: '👁️ Revelation Episode',
    message: `<strong>Revelation Episode</strong> (Feat ${r.label})<br><br><strong>${entry.name}</strong><br><br>${entry.desc}` +
             `<br><br>Play this out. Once it is resolved, Eye Awareness resets and the tally begins again.`,
    buttons: [
      { label: '↺ Resolved — reset the Eye', value: 'reset' },
      { label: 'Not yet', value: null, style: 'background:var(--btn-secondary-bg);color:white;border:1px solid var(--btn-secondary-bg);border-radius:var(--r-sm);padding:10px;font-size:var(--fs-md);cursor:pointer' }
    ]
  });
  if (doReset === 'reset' && typeof resetEyeAwarenessToStarting === 'function') resetEyeAwarenessToStarting();
}

// Moria Revelation Episode — pick a category (Success die 1-3 Dire / 4-5 Orc / 6 Terrors), then Feat die.
async function rollMoriaRevelation(forceCat) {
  offerMilestone('Face a Revelation Episode', 'Face a Revelation Episode');
  let cat = forceCat;
  if (!cat) { const t = Math.floor(Math.random() * 6) + 1; cat = t <= 3 ? 'dire' : (t <= 5 ? 'orc' : 'terrors'); }
  const tbl = REVELATION_MORIA[cat];
  const r = rollFeatOnce();
  const key = r.special === 'eye' ? 'eye' : (r.special === 'rune' ? 'rune' : r.value);
  const [name, effect] = tbl.t[key];
  if (name === 'Eyes in the Dark') { char.eyesInDark = true; saveCharacter(); }
  // Moria was left out of the run-1 fix that put the Eye reset in the dialog: it still told the
  // player to go and find the ↺ button. Same RAW, same offer, one tap.
  const doReset = await showModal({
    title: '👁️ Moria Revelation',
    message: `<strong>${tbl.label}</strong> (Feat ${r.label})<br><br><strong>${name}</strong><br><br>${effect}` +
             `<br><br>Play this out. Once it is resolved, Eye Awareness resets and the tally begins again.` +
             (r.special === 'eye' ? `<br><br><small>An Eye here escalates your <em>next</em> Revelation to the Ghâsh! table.</small>` : ''),
    buttons: [
      { label: '↺ Resolved — reset the Eye', value: 'reset' },
      { label: 'Not yet', value: null, style: 'background:var(--btn-secondary-bg);color:white;border:1px solid var(--btn-secondary-bg);border-radius:var(--r-sm);padding:10px;font-size:var(--fs-md);cursor:pointer' }
    ]
  });
  if (doReset === 'reset' && typeof resetEyeAwarenessToStarting === 'function') resetEyeAwarenessToStarting();
  logOracleRoll('Revelation: ' + tbl.label, name);
}

/* ---- Random Chamber + Orc-Band generators ---- */
function _chamberKey() { const r = rollFeatOnce(); return r.special === 'eye' ? 'eye' : (r.special === 'rune' ? 'rune' : r.value); }
function genChamber() { return { appr: CHAMBER_APPEARANCE[_chamberKey()], type: CHAMBER_TYPE[_chamberKey()], cond: CHAMBER_CONDITION[_chamberKey()], chal: CHAMBER_CHALLENGE[_chamberKey()] }; }
function rollChamber() {
  const c = genChamber();
  const el = document.getElementById('chamber-result');
  el.style.display = 'block';
  // Name once, then one sentence — it used to print the name and then each of its parts again.
  el.innerHTML = `<strong style="color:var(--gold)">${escapeHtml(c.appr)} ${escapeHtml(c.type)}</strong><br>`
    + `<span>${escapeHtml(typeof chamberLine === 'function' ? chamberLine(c) : `${c.cond} · ${c.chal}`)}</span>`;
  logOracleRoll('Chamber', `${c.appr} ${c.type} — ${c.cond} — ${c.chal}`);
}
/** The Moria Random Orc-Band table, rolled: a leader on the Feat die, then one member result
    per Success die. `n` defaults to the heroes in play (your living allies, at least 1). */
function rollOrcBandData(n) {
  // The dwarves on this mission, not the whole Band at home (one Success die per hero in play).
  const pool = (typeof missionAllies === 'function' && char.band && Array.isArray(char.band.allies)) ? missionAllies() : ((char.band && char.band.allies) || []);
  const livingBand = pool.filter(a => !a.outOfAction).length;
  n = (n && n > 0) ? n : Math.max(1, livingBand);
  const leader = ORC_BAND_LEADER[_chamberKey()];
  const tally = {};
  for (let i = 0; i < n; i++) { const m = ORC_BAND_MEMBER[Math.floor(Math.random() * 6) + 1]; tally[m] = (tally[m] || 0) + 1; }
  return { leader, tally, n, surprise: /surprise/i.test(leader) };
}
/** The band as named foes: "2 Orc Soldiers" is two Orc Soldiers, "1 Orc Guard + 1 Goblin Archer"
    is one of each. The 👁 leader ("a named Orc leader, a Great Orc Chief, or a Great Cave-troll")
    defaults to the Great Orc Chief — change it in the Encounter if your story wants another. */
function orcBandNames(band) {
  const names = [];
  const leader = /named Orc leader/i.test(band.leader) ? 'Great Orc Chief' : String(band.leader).replace(/\s*\(.*\)\s*$/, '');
  names.push(leader);
  Object.entries(band.tally).forEach(([label, times]) => {
    String(label).split('+').forEach(part => {
      const m = part.trim().match(/^(\d+)\s+(.+)$/); if (!m) return;
      for (let i = 0; i < parseInt(m[1]) * times; i++) names.push(m[2].trim());
    });
  });
  return names;
}
/** A band name → its bestiary entry ("Orc Soldiers" finds "Orc Soldier"), or null. */
function _orcBandEntry(name) {
  const all = (typeof allBestiary === 'function') ? allBestiary() : [];
  const lc = String(name).toLowerCase();
  return all.find(x => x.name.toLowerCase() === lc) || all.find(x => x.name.toLowerCase() === lc.replace(/s$/, '')) || null;
}
function rollOrcBand() {
  const inp = parseInt((document.getElementById('orcband-count') || {}).value);
  const band = rollOrcBandData(inp);
  // Tally identical entries: "• 2 Orc Soldiers · • 1 Orc Soldier · • 1 Orc Soldier" is a list of
  // die results, not a band you can picture. Count them, then offer to put them in the Encounter.
  const lines = Object.keys(band.tally).map(k => `• ${band.tally[k]} × ${k}`);
  window._lastOrcBand = band;
  const el = document.getElementById('orcband-result');
  el.style.display = 'block';
  el.innerHTML = `<strong>Leader:</strong> ${band.leader}<br><strong>The band (${band.n} Success ${band.n === 1 ? 'die' : 'dice'}):</strong><br>` + lines.join('<br>')
    + `<br><small>In all: ${escapeHtml(_orcBandSummary(band))}</small>`
    + `<br><button class="add-row-btn" style="width:100%;margin-top:8px;font-size:var(--fs-xs)" onclick="orcBandToEncounter()">⚔️ Put this band into the Encounter</button>`;
  logOracleRoll('Orc-Band', band.leader + ' + ' + lines.join(', ').replace(/•\s*/g, ''));
}
function _orcBandSummary(band) {
  const c = {}; orcBandNames(band).forEach(n => { const e = _orcBandEntry(n); const k = e ? e.name : n; c[k] = (c[k] || 0) + 1; });
  return Object.entries(c).map(([n, k]) => `${k > 1 ? k + ' × ' : ''}${n}`).join(', ');
}
/** Put a band's foes into the Encounter: bestiary entries where a name matches, an editable
    custom foe where it does not. Returns how many foes were added. */
function addOrcBandFoes(band) {
  if (typeof ensureEncounterActive !== 'function') return 0;
  ensureEncounterActive();
  const names = orcBandNames(band);
  names.forEach(n => {
    const b = _orcBandEntry(n);
    if (b && typeof _pushFoe === 'function') return _pushFoe(b);
    enc().foes.push({ id: _newFoeId(), name: n, source: 'Orc-Band', endMax: 12, endCur: 12, might: 0, hateMax: 2, hateCur: 2,
      parry: 3, armour: 1, atkTN: 14, attacks: [{ name: 'Attack', dice: 2, dmg: 4, inj: 14, special: '' }],
      fell: '', engaged: true, wounded: false, slain: false, _edit: true });
  });
  return names.length;
}
function orcBandToEncounter() {
  const band = window._lastOrcBand;
  if (!band) return;
  addOrcBandFoes(band);
  if (typeof encDeriveEngaged === 'function') encDeriveEngaged();
  saveCharacter();
  if (typeof renderEncounter === 'function') renderEncounter();
  document.querySelector('.tab[data-tab=combat]')?.click();
  alert('The orc-band is in the Encounter on the Combat tab.' + (band.surprise ? ' They are distracted — you can take them by surprise.' : '')
    + (/named Orc leader/i.test(band.leader) ? ' The leader is a Great Orc Chief; if your story wants a named Orc leader or a Great Cave-troll, remove it and add that one instead.' : ''));
}

function refreshStriderUI() {
  if (typeof refreshWhereLabel === 'function') refreshWhereLabel();
  applySoloWording();   // swap Loremaster/Company phrasing for the solo equivalent
  const solo = isSolo();
  // Fellowship Focus is a group-play concept — a soloist has no Company to focus on. Hide the
  // picker and its Support hint, and surface the explanatory note in their place.
  // (Both elements shipped in the markup but nothing referenced them, so this never fired.)
  const focusRow = document.getElementById('focus-row');
  const focusHint = document.getElementById('focus-hint');
  const focusSolo = document.getElementById('focus-strider-hint');
  if (focusRow)  focusRow.style.display  = solo ? 'none' : '';
  if (focusHint) focusHint.style.display = solo ? 'none' : '';
  if (focusSolo) focusSolo.style.display = solo ? 'block' : 'none';
  // Shared solo surfaces — visible in EITHER Strider or Moria mode.
  const oracleTab = document.querySelector('.tab[data-tab="oracle"]');
  if (oracleTab) oracleTab.style.display = solo ? '' : 'none';
  // Chronicle (journaling) is a SOLO-PLAY feature — visible in either Strider OR Moria solo mode,
  // hidden in normal/group play.
  // Storybook redesign: the Journal is for every hero, solo or at a table.
  const showChronicle = true;
  const chronicleTab = document.querySelector('.tab[data-tab="chronicle"]');
  if (chronicleTab) chronicleTab.style.display = showChronicle ? '' : 'none';
  // If we just hid the Chronicle while its panel was open, fall back to the Character tab
  // so the player isn't stranded on a now-hidden tab.
  if (!showChronicle) {
    const cp = document.getElementById('panel-chronicle');
    if (cp && cp.classList.contains('active')) {
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.getElementById('panel-character')?.classList.add('active');
      document.querySelector('.tab[data-tab="character"]')?.classList.add('active');
    }
  }
  const eomCard = document.getElementById('eye-of-mordor-card');
  if (eomCard) eomCard.style.display = solo ? 'block' : 'none';
  // Journey setup: hide role checkboxes in solo play, show explanatory hint instead.
  const rolesSection = document.getElementById('j-roles-section');
  const rolesHint = document.getElementById('j-roles-strider-hint');
  if (rolesSection) rolesSection.style.display = solo ? 'none' : '';
  if (rolesHint) rolesHint.style.display = solo ? 'block' : 'none';
  // Strider-only surfaces.
  const skirmishBtn = document.querySelector('[data-stance="skirmish"]');
  if (skirmishBtn) skirmishBtn.style.display = char.striderMode ? '' : 'none';
  // Moria-only surfaces.
  const moriaDistBtn = document.getElementById('moria-distance-btn');
  if (moriaDistBtn) moriaDistBtn.style.display = char.moriaMode ? 'block' : 'none';
  const bandTab = document.querySelector('.tab[data-tab="band"]');
  if (bandTab) bandTab.style.display = char.moriaMode ? '' : 'none';
  const battleTab = document.querySelector('.tab[data-tab="battle"]');
  if (battleTab) battleTab.style.display = char.moriaMode ? '' : 'none';
  document.querySelectorAll('.moria-only').forEach(el => { el.style.display = char.moriaMode ? '' : 'none'; });
  const callingShared = document.getElementById('calling-shared-group');
  if (callingShared) callingShared.style.display = char.moriaMode ? '' : 'none';
  // Orc-Band dice count: prefill the living Band size ONLY when the field is empty, so a manual
  // entry always sticks (an empty field means "use band size").
  const obc = document.getElementById('orcband-count');
  if (obc && char.moriaMode && document.activeElement !== obc && obc.value === '') {
    const living = (char.band && Array.isArray(char.band.allies)) ? char.band.allies.filter(a => !a.outOfAction).length : 0;
    if (living > 0) obc.value = living;
  }
  const mmBtn = document.getElementById('moria-madness-btn');
  if (mmBtn) {
    mmBtn.style.display = char.moriaMode ? 'block' : 'none';
    mmBtn.textContent = char.shadowPath === 'Moria-Madness'
      ? '↩ Restore original Shadow Path'
      : '⛏️ Follow the Moria-Madness path';
  }
  // Mode toggle button labels.
  const btn = document.getElementById('strider-mode-btn');
  if (btn) {
    setMenuLabel(btn, 'Solo Play: Strider Mode', char.striderMode ? 'On' : 'Off');
    // The words a newcomer meets here, with their plain meaning (UX bots).
    const g = document.createElement('small'); g.className = 'term-gl menu-gloss'; g.textContent = 'Strider Mode: the rules for playing alone';
    btn.firstChild.appendChild(g);
  }
  const mbtn = document.getElementById('moria-mode-btn');
  if (mbtn) setMenuLabel(mbtn, 'Solo Play: Moria campaign', char.moriaMode ? 'On' : 'Off');
  // GM Screen (P6): device-global toggle, independent of char mode. Keep its tab + label in sync.
  if (typeof refreshGmUI === 'function') refreshGmUI();
  if (typeof refreshNav === 'function') refreshNav();
}

/* Solo players have no Loremaster and no Company, but a lot of RAW-derived copy assumes both.
   soloWord() swaps the group phrasing for the solo equivalent so the text matches the game the
   player is actually running. Group play is unchanged. */
function soloWord(groupText, soloText) {
  return (typeof isSolo === 'function' && isSolo()) ? soloText : groupText;
}
/* Re-write any element carrying data-solo-text="<solo wording>" — its original (group) wording is
   stashed on first run so toggling solo mode back and forth is lossless. */
function applySoloWording() {
  document.querySelectorAll('[data-solo-text]').forEach(el => {
    if (el.dataset.groupText === undefined) el.dataset.groupText = el.innerHTML;
    el.innerHTML = soloWord(el.dataset.groupText, el.dataset.soloText);
  });
}

/* Menu shortcut: jump straight to the Reference tab (and render it). */
function openReferenceTab() {
  const t = document.querySelector('.tab[data-tab=reference]');
  if (t) t.click();
  const m = document.getElementById('menu-overlay');
  if (m) m.classList.remove('show');
}

/* ---------- COMPACT MODE ---------- */
const COMPACT_KEY = 'tor2e-compact';   // '1' = compact, unset = normal spacing
function applyCompact() {
  if (!document.body) return;
  const on = localStorage.getItem(COMPACT_KEY) === '1';
  document.body.classList.toggle('compact', on);
  const btn = document.getElementById('compact-mode-btn');
  if (btn) setMenuLabel(btn, 'Compact spacing', on ? 'On' : 'Off');
}
function toggleCompactMode() {
  const on = localStorage.getItem(COMPACT_KEY) === '1';
  if (on) localStorage.removeItem(COMPACT_KEY); else localStorage.setItem(COMPACT_KEY, '1');
  applyCompact();
}
(function bootstrapCompact() {
  if (document.body) applyCompact();
  else document.addEventListener('DOMContentLoaded', applyCompact);
})();

/* ---------- TEXT SIZE (U9) ---------- */
const TEXTSIZE_KEY = 'tor2e-textsize';   // unset = normal | 'small' | 'large'
const TEXTSIZES = ['normal', 'small', 'large', 'xl'];
function applyTextSize() {
  if (!document.body) return;
  const v = localStorage.getItem(TEXTSIZE_KEY) || 'normal';
  document.body.classList.remove('text-small', 'text-large', 'text-xl');
  if (v === 'small') document.body.classList.add('text-small');
  else if (v === 'large') document.body.classList.add('text-large');
  else if (v === 'xl') document.body.classList.add('text-xl');
  const btn = document.getElementById('textsize-btn');
  if (btn) setMenuLabel(btn, 'Text size', v === 'xl' ? 'Extra large' : v.charAt(0).toUpperCase() + v.slice(1));
}
function cycleTextSize() {
  const v = localStorage.getItem(TEXTSIZE_KEY) || 'normal';
  const next = TEXTSIZES[(TEXTSIZES.indexOf(v) + 1) % TEXTSIZES.length];
  if (next === 'normal') localStorage.removeItem(TEXTSIZE_KEY); else localStorage.setItem(TEXTSIZE_KEY, next);
  applyTextSize();
}
(function bootstrapTextSize() {
  if (document.body) applyTextSize();
  else document.addEventListener('DOMContentLoaded', applyTextSize);
})();

/* ---------- UNDO ---------- */
// A bounded stack of pre-mutation character snapshots. snapshot() is called by the
// mutating entry points the user is most likely to fat-finger (counters via adj(),
// condition toggles, Apply Culture). undoLast() restores the most recent snapshot.
let undoStack = [];
function snapshot() {
  try { undoStack.push(JSON.stringify(char)); } catch(e) { return; }
  if (undoStack.length > 50) undoStack.shift();
  refreshUndoButton();
}
function clearUndo() { undoStack = []; refreshUndoButton(); }
function refreshUndoButton() {
  const b = document.getElementById('undo-btn');
  if (b) b.style.display = undoStack.length ? 'inline-flex' : 'none';
}
function undoLast() {
  if (!undoStack.length) return;
  let prev;
  try { prev = JSON.parse(undoStack.pop()); } catch(e) { refreshUndoButton(); return; }
  char = migrateCharacter(prev);
  saveCharacter();
  render();
  renderHistory();
  refreshUndoButton();
}

// Run early — DOM might not be fully parsed yet, so guard against missing body.
(function bootstrapTheme() {
  if (document.body) applyTheme();
  else document.addEventListener('DOMContentLoaded', applyTheme);
})();

const SKILLS = {
  str: ['Awe', 'Athletics', 'Awareness', 'Hunting', 'Song', 'Craft'],
  hrt: ['Enhearten', 'Travel', 'Insight', 'Healing', 'Courtesy', 'Battle'],
  wit: ['Persuade', 'Stealth', 'Scan', 'Explore', 'Riddle', 'Lore']
};

const COMBAT_PROFS = ['Axes', 'Bows', 'Spears', 'Swords'];

// ---------- BESTIARY ----------
// Best-effort adversary stat blocks (Core Rules / Moria / Wilderland). Every field is editable
// after adding — treat these as good starting values, not verified table reproductions.
// Shape: { name, source, end, might, hate, parry, armour, atkTN, attacks:[{name,dice,dmg,inj,special}], fell }
// atkTN = the foe's attack Target Number; its attack roll must reach atkTN + your Parry total to hit.
const BESTIARY = [
  // ----- Core Rules -----
  { name: 'Orc Soldier', source: 'Core', end: 12, might: 1, hate: 2, parry: 3, armour: 2, atkTN: 14,
    attacks: [{ name: 'Broad-bladed sword', dice: 2, dmg: 5, inj: 16, special: '' }, { name: 'Vicious spear', dice: 1, dmg: 4, inj: 14, special: 'Pierce' }], fell: 'Hatred (Dwarves). Sunlight-averse.' },
  { name: 'Orc Guard', source: 'Core', end: 18, might: 1, hate: 4, parry: 4, armour: 3, atkTN: 15,
    attacks: [{ name: 'Orc-axe', dice: 3, dmg: 6, inj: 18, special: 'Fear' }], fell: 'Hatred. Denizen of the Dark.' },
  { name: 'Great Orc (Captain)', source: 'Core', end: 25, might: 2, hate: 6, parry: 5, armour: 3, atkTN: 16,
    attacks: [{ name: 'Cruel sword', dice: 3, dmg: 7, inj: 18, special: 'Heavy Blow' }], fell: 'Commanding Voice (rallies orcs). Hatred.' },
  { name: 'Warg', source: 'Core', end: 16, might: 1, hate: 4, parry: 4, armour: 1, atkTN: 15,
    attacks: [{ name: 'Bite', dice: 3, dmg: 5, inj: 16, special: 'Seize' }], fell: 'Horrible Strength. Hunts in packs.' },
  { name: 'Wild Wolf', source: 'Core', end: 8, might: 0, hate: 0, parry: 4, armour: 1, atkTN: 13,
    attacks: [{ name: 'Bite', dice: 2, dmg: 3, inj: 14, special: '' }], fell: 'Pack hunter.' },
  { name: 'Barrow-wight', source: 'Core', end: 20, might: 2, hate: 6, parry: 5, armour: 2, atkTN: 16,
    attacks: [{ name: 'Cold grip', dice: 2, dmg: 4, inj: 18, special: 'Drains Hope' }], fell: 'Wight-spell (paralysing fear). Dispelled by sunlight.' },
  { name: 'Great Spider', source: 'Core', end: 14, might: 1, hate: 4, parry: 5, armour: 1, atkTN: 15,
    attacks: [{ name: 'Venomous bite', dice: 3, dmg: 4, inj: 16, special: 'Poison' }, { name: 'Web', dice: 2, dmg: 0, inj: 0, special: 'Snare (no damage)' }], fell: 'Evil eye. Drains the doomed.' },
  { name: 'Hill-troll', source: 'Core', end: 50, might: 5, hate: 9, parry: 4, armour: 3, atkTN: 16,
    attacks: [{ name: 'Great club', dice: 4, dmg: 9, inj: 20, special: 'Break Shield' }, { name: 'Grab', dice: 3, dmg: 5, inj: 16, special: 'Seize' }], fell: 'Thick Hide. Turns to stone in sunlight. Hatred.' },
  // ----- Moria -----
  { name: 'Goblin of Moria', source: 'Moria', end: 8, might: 0, hate: 1, parry: 3, armour: 1, atkTN: 13,
    attacks: [{ name: 'Jagged blade', dice: 2, dmg: 4, inj: 14, special: '' }], fell: 'Hatred. Swarms in numbers. Sunlight-averse.' },
  { name: 'Goblin Archer', source: 'Moria', end: 8, might: 0, hate: 1, parry: 3, armour: 1, atkTN: 13,
    attacks: [{ name: 'Black bow', dice: 2, dmg: 4, inj: 14, special: 'Ranged' }], fell: 'Looses from the dark.' },
  { name: 'Goblin Captain', source: 'Moria', end: 20, might: 2, hate: 5, parry: 4, armour: 2, atkTN: 15,
    attacks: [{ name: 'Whip & blade', dice: 3, dmg: 5, inj: 16, special: 'Commanding' }], fell: 'Drives the band on. Hatred.' },
  { name: 'Cave-troll', source: 'Moria', end: 60, might: 6, hate: 9, parry: 4, armour: 4, atkTN: 16,
    attacks: [{ name: 'Stone hammer', dice: 4, dmg: 9, inj: 20, special: 'Break Shield' }, { name: 'Spiked chain', dice: 3, dmg: 6, inj: 18, special: 'Seize' }], fell: 'Thick Hide. Fearsome. Hatred.' },
  { name: 'The Watcher in the Water', source: 'Moria', end: 90, might: 8, hate: 12, parry: 5, armour: 3, atkTN: 17,
    attacks: [{ name: 'Tentacle', dice: 4, dmg: 6, inj: 18, special: 'Seize' }, { name: 'Crushing coils', dice: 3, dmg: 8, inj: 20, special: 'Drags under' }], fell: 'Many tentacles (multiple attacks/round). Lurks unseen.' },
  // ----- Wilderland -----
  { name: 'Stone-troll', source: 'Wilderland', end: 45, might: 5, hate: 8, parry: 3, armour: 4, atkTN: 15,
    attacks: [{ name: 'Heavy club', dice: 4, dmg: 8, inj: 20, special: 'Break Shield' }], fell: 'Thick Hide. Turns to stone in sunlight. Slow-witted.' },
  { name: 'Werewolf', source: 'Wilderland', end: 30, might: 3, hate: 7, parry: 5, armour: 2, atkTN: 16,
    attacks: [{ name: 'Savage bite', dice: 3, dmg: 6, inj: 18, special: 'Seize' }], fell: 'Fell Voice (Howl — Dread test). Denizen of the Dark.' },
  { name: 'Mirkwood Spider', source: 'Wilderland', end: 10, might: 0, hate: 2, parry: 4, armour: 1, atkTN: 14,
    attacks: [{ name: 'Bite', dice: 2, dmg: 3, inj: 14, special: 'Poison' }], fell: 'Hunts in webs. Evil eye.' },
  { name: 'Wild Bear', source: 'Wilderland', end: 22, might: 1, hate: 0, parry: 4, armour: 1, atkTN: 14,
    attacks: [{ name: 'Claws & maw', dice: 3, dmg: 5, inj: 16, special: '' }], fell: 'Great Strength. Not evil — provoked.' },
  { name: 'Marsh-dweller', source: 'Wilderland', end: 12, might: 1, hate: 3, parry: 4, armour: 1, atkTN: 14,
    attacks: [{ name: 'Clammy grasp', dice: 2, dmg: 4, inj: 16, special: 'Drags under' }], fell: 'Lures with pale lights. Lurks in bog-water.' }
];

/* ---------- The Oracle "Ask" box (round 3) ----------
   One question field, one odds choice, two answers: a yes/no from the Telling Table, or a few
   words from the Lore Table. Both run the real table functions (so history and the Chronicle
   log them exactly as before) and the answer comes back as a written slip. */
let _askOdds = 'middling';
function setAskOdds(v) {
  _askOdds = v;
  document.querySelectorAll('#ask-odds .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === v));
}
function _askSlip(html) { const el = document.getElementById('ask-slip'); if (!el) return; _askGlow(); el.innerHTML = html; el.hidden = false; el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh'); }
function _askGlow() {
  const st = document.getElementById('ask-stone'); if (!st) return;
  st.classList.remove('glow'); void st.offsetWidth; st.classList.add('glow');
}
function askYesNo() {
  const q = (document.getElementById('ask-q').value || '').trim();
  document.getElementById('oracle-telling-q').value = q;
  document.getElementById('oracle-telling-chance').value = _askOdds;
  const res = rollTellingTable();
  const yes = res.answer === 'YES';
  const twist = res.twist ? `<div class="slip-twist">${res.r.special === 'rune' ? 'A Gandalf rune — yes, and more than you hoped.' : 'The Eye — no, and worse besides.'}</div>` : '';
  const sealCls = res.twist ? (res.r.special === 'rune' ? 'seal-and' : 'seal-worse') : (yes ? 'seal-yes' : 'seal-no');
  const seal = typeof waxSeal === 'function' ? waxSeal(yes ? 'Y' : 'N', 'slip-seal ' + sealCls) : '';
  _askSlip(`${seal}<div class="slip-a ${yes ? 'yes' : 'no'}">${yes ? 'Yes' : 'No'}</div>${twist}` +
    `<div class="slip-q">${q ? '“' + escapeHtml(q) + '”' : 'Your question'}</div>` +
    `<div class="slip-d">Feat die ${res.r.label} · ${res.chance} odds · yes on ${res.threshold}+</div>`);
}
function askWords() {
  const res = rollLoreTable();
  const q = (document.getElementById('ask-q').value || '').trim();
  const w = [res.row.action, res.row.aspect, res.row.focus].concat(res.moria && res.row.feature ? [res.row.feature] : []);
  _askSlip(`<div class="slip-words">${w.map(x => `<span class="rune-tile">${escapeHtml(x)}</span>`).join('<i>·</i>')}</div>` +
    (q ? `<div class="slip-q">“${escapeHtml(q)}”</div>` : '') +
    `<div class="slip-d">Read them as an action, a quality and a thing — literally or loosely. If they don’t fit, ask again.</div>`);
}

/* ---------- Roll wording (2026-10-06) ----------
   A result says what happened, not just "SUCCESS" / "FAIL". `outcomeWords` turns the internal
   outcome codes into words; `rollMeaning` says what success or failure means for the skill that
   was rolled ("You are noticed.", "You miss."). One place, so every roll surface reads the same. */
function outcomeWords(o) {
  o = String(o || '');
  const m = o.match(/^(SUCCESS|FAIL(?:URE)?)\s*(?:\((.*)\))?/i);
  if (!m) return o;
  const base = /^S/i.test(m[1]) ? 'Success' : 'Failure';
  if (!m[2]) return base;
  const why = m[2].replace(/!/g, '').trim();
  if (/^rune$/i.test(why)) return base + ' — the Rune';
  if (/eye/i.test(why) && /miserable/i.test(why)) return base + ' — the Eye, while Miserable';
  if (/^eye$/i.test(why)) return base + ' — the Eye';
  return base + ' — ' + why.toLowerCase();
}
const ROLL_MEANING = {
  Awe:       ['You impress them — or cow them.', 'They are not moved.'],
  Athletics: ['You manage it — the climb, the leap, the heave.', 'It is too much for you, or you slip.'],
  Awareness: ['You notice what there is to notice.', 'You miss it.'],
  Hunting:   ['You pick up the trail, or find game.', 'The trail goes cold.'],   // tracking or hunting; "nothing to eat" assumed food (S38)
  Song:      ['Your song moves them.', 'Your song falls flat.'],
  Craft:     ['You make or mend it.', 'It will not come right.'],
  Enhearten: ['You lift their spirits.', 'Your words do not lift them.'],
  Travel:    ['You make good going.', 'The going is hard.'],
  Insight:   ['You read their true mood or purpose.', 'You cannot read them.'],
  Healing:   ['Your care helps.', 'Your care does not help this time.'],
  Courtesy:  ['You give no offence and win some goodwill.', 'You give offence, or make no good impression.'],
  Battle:    ['Your eye for war shows you the way.', 'You misjudge it.'],
  Persuade:  ['They come round to your view.', 'They are not convinced.'],
  Stealth:   ['You slip by unseen. No one notices you.', 'You are noticed — someone sees or hears you.'],
  Scan:      ['You spot what you were looking for.', 'You do not spot it.'],
  Explore:   ['You find the way.', 'You lose your way.'],
  Riddle:    ['You work it out.', 'It baffles you.'],
  Lore:      ['You know something useful about it.', 'Nothing useful comes to mind.'],
  Valour:    ['You stand firm.', 'Your courage fails you.'],
  Wisdom:    ['You keep your will and judgement.', 'Your will wavers.'],
  _attack:   ['You hit.', 'You miss.'],
  _protection: ['Your armour holds — no Wound.', 'The blow gets through — you are Wounded.']
};
/** What a success or failure means for this roll, or '' when the label names nothing we know. */
function rollMeaning(label, ok, isAttack) {
  if (isAttack) return ROLL_MEANING._attack[ok ? 0 : 1];
  const s = String(label || '');
  const key = Object.keys(ROLL_MEANING).find(k => k[0] !== '_' && (s === k || s.startsWith(k + ' ') || s.startsWith(k + '·') || new RegExp('\\(' + k + '\\)').test(s)));
  return key ? ROLL_MEANING[key][ok ? 0 : 1] : '';
}

/* ---------- PLAY-BOT READINGS ----------
   Test tags for the play bots (bots/adapters/tor2e, from arti47/play-bots). Players never see
   them. <body data-bot="app"> carries the hero's numbers (botSync, after every render) and a
   record of the last rolls (botRoll): the raw dice, what they were rolled against and the hero's
   numbers at that moment, so the bots' referee can work each result out again from the rules. */
const _botRolls = [];
let _botSeq = 0;
function botVitals() {
  if (typeof char === 'undefined' || !char) return {};
  const n = v => parseInt(v) || 0;
  return { end: n(char.endCur), endMax: n(char.endMax), hope: n(char.hopeCur), hopeMax: n(char.hopeMax),
    shadow: n(char.shadow), scars: n(char.scars), fatigue: n(char.fatigue), load: n(char.load),
    wearyFlag: !!char.weary, miserable: typeof heroIsMiserable === 'function' ? heroIsMiserable() : !!char.miserable, wounded: !!char.wounded };
}
function botRoll(rec) {
  try {
    rec.seq = ++_botSeq;
    if (rec.kind === 'hero' || rec.kind === 'protection') rec.at = botVitals();
    _botRolls.push(rec); if (_botRolls.length > 12) _botRolls.shift();
    const b = document.body; if (!b) return rec;
    b.dataset.botRollSeq = String(_botSeq);
    b.dataset.botRolls = JSON.stringify(_botRolls);
  } catch (e) {}
  return rec;
}
/** Add what a roll was FOR (an attack's TN parts, the damage it dealt) to the last record. */
function botRollMerge(extra) {
  const r = _botRolls[_botRolls.length - 1]; if (!r) return;
  Object.assign(r, extra);
  try { document.body.dataset.botRolls = JSON.stringify(_botRolls); } catch (e) {}
}
/** A Feat die face as the record keeps it: 'eye', 'rune', or the number. */
function botFace(r) { return r ? (r.special === 'eye' ? 'eye' : r.special === 'rune' ? 'rune' : r.special === 'greyWizard' ? 'gw' : r.value) : null; }
function botSync() {
  try {
    const b = document.body; if (!b || typeof char === 'undefined' || !char) return;
    const v = botVitals(), d = b.dataset, n = x => parseInt(x) || 0;
    d.bot = 'app';
    d.botHero = char.name || ''; d.botCulture = char.culture || '';
    d.botEnd = v.end; d.botEndmax = v.endMax; d.botHope = v.hope; d.botHopemax = v.hopeMax;
    d.botShadow = v.shadow; d.botScars = v.scars; d.botFatigue = v.fatigue; d.botLoad = v.load;
    d.botWeary = String(typeof heroIsWeary === 'function' ? heroIsWeary() : v.wearyFlag);
    d.botMiserable = String(v.miserable); d.botWounded = String(v.wounded);
    d.botDying = String(!!char.dying);
    d.botParry = n(char.parry); d.botShield = n(char.shieldTotal);
    d.botStr = n(char.strRating); d.botHrt = n(char.hrtRating); d.botWit = n(char.witRating);
    d.botStrtn = n(char.strTN); d.botHrttn = n(char.hrtTN); d.botWittn = n(char.witTN);
    d.botTnadj = JSON.stringify(char.tnAdjust || {});
    d.botProfs = JSON.stringify(char.profs || {}); d.botWeapons = String((char.weapons || []).length); d.botStance = char.stance || '';
    d.botStrider = String(!!char.striderMode); d.botMoria = String(!!char.moriaMode);
    d.botRetired = String(!!char.retired);
    const j = char.journey || {};
    d.botJourney = String(!!j.active); d.botHex = n(j.currentHex); d.botHexes = n(j.totalHexes);
    const s = char.saga || {};
    d.botSaga = String(!!s.started); d.botStep = s.step || ''; d.botSessions = n(s.sessions); d.botEnded = String(!!s.ended);
    const e = char.encounter || {};
    d.botFoes = String((e.foes || []).filter(f => !f.slain).length);
    const tab = document.querySelector('.tab.active'); d.botTab = tab ? tab.dataset.tab : '';
    d.botRolls = d.botRolls || '[]'; d.botRollSeq = d.botRollSeq || '0';
  } catch (e) {}
}
