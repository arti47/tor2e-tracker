/* ---------- STRIDER MODE: SPECIAL SUCCESS SPENDS (supplement) ---------- */
// Six post-roll spends shown after a success with ≥1 ✦ icon. Most are narrative-only;
// "Build advantage" queues +1d on the next roll via diceState.queuedAdvantage.
const SPECIAL_SUCCESS_SPENDS = [
  { id: 'insight',   label: '🔍 Gain Insight',     desc: 'Gain additional information, not necessarily related to the task at hand.' },
  { id: 'quietly',   label: '🤫 Go Quietly',        desc: 'Achieve your goal noiselessly or without attracting attention.' },
  { id: 'haste',     label: '⏱️ Make Haste',        desc: 'Complete the task in about half the expected time.' },
  { id: 'influence', label: '🎯 Widen Influence',   desc: 'Influence more than the specific number of subjects originally targeted.' },
  { id: 'advantage', label: '📈 Build Advantage',   desc: 'Carry forward your success — gain +1d on your next Skill roll.' },
  { id: 'cancel',    label: '🤝 Cancel a Failure',  desc: 'Co-op only — help another Player-hero who failed within the same skill roll.' }
];

function renderSpecialSuccessPanel(iconsAvailable) {
  const panel = document.getElementById('strider-special-success');
  if (!panel) return;
  if (!char.striderMode || iconsAvailable <= 0) {
    panel.style.display = 'none';
    return;
  }
  panel.style.display = 'block';
  // Track remaining icons on the panel itself for the spend handler
  panel.dataset.iconsLeft = String(iconsAvailable);
  const grid = panel.querySelector('div[style*="grid-template-columns"]');
  // The whole description, never cut at 60 characters; and "Cancel a Failure" (helping another
  // hero) is not offered to a hero playing alone (understand 2026-12-24).
  const solo = typeof isSolo === 'function' && isSolo();
  grid.innerHTML = SPECIAL_SUCCESS_SPENDS.filter(s => !(solo && s.id === 'cancel')).map(s => {
    return `<button onclick="applySpecialSuccess('${s.id}')" title="${escapeHtml(s.desc)}" style="background:var(--card-bg);color:var(--ink);border:1px solid var(--border);border-radius:var(--r-sm);padding:5px 6px;font-size:var(--fs-xs);cursor:pointer;text-align:left;line-height:1.3"><strong>${s.label}</strong><br><small style="color:var(--text-muted);font-size:var(--fs-xs)">${escapeHtml(s.desc)}</small></button>`;
  }).join('');
  // Status line
  let status = panel.querySelector('.spend-status');
  if (!status) {
    status = document.createElement('div');
    status.className = 'spend-status';
    status.style.cssText = 'margin-top:6px;font-size:var(--fs-xs);color:var(--text-muted);text-align:center';
    panel.appendChild(status);
  }
  status.textContent = `${iconsAvailable} ✦ icon${iconsAvailable>1?'s':''} available to spend`;
}

/** Roll the Fortune / Ill-Fortune table and apply its Eye-Awareness consequences.
    Shared so the offer can be made from ANY solo roll, not only the Dice tab's. */
function fortuneTableRoll(isIll) {
  const table = isIll ? ILL_FORTUNE_TABLE : FORTUNE_TABLE;
  const r = rollFeatOnce();
  let entry;
  if (r.special === 'eye') entry = table[0];
  else if (r.special === 'rune') entry = table[11];
  else entry = table.find(e => e.roll === r.value) || table[0];
  // Special EA hooks: Fortune Eye → −1 EA; Ill-Fortune Eye → +2 EA (solo; Moria reuses the tables).
  if (typeof isSolo === 'function' && isSolo() && r.special === 'eye') {
    if (isIll) raiseEye(2, 'the Ill-Fortune table');
    else {
      const b0 = parseInt(char.eyeAwareness) || 0;
      char.eyeAwareness = Math.max(0, b0 - 1);
      if (typeof eyeSay === 'function') eyeSay(b0, char.eyeAwareness, 'a turn of good Fortune');
      saveCharacter();
      if (typeof refreshEyeOfMordor === 'function') refreshEyeOfMordor();
    }
  }
  logOracleRoll(isIll ? 'Ill-Fortune (auto)' : 'Fortune (auto)', entry.text.substring(0, 80), `${isIll ? 'Ill-Fortune' : 'Fortune'} (Feat ${r.label}): ${entry.text}`);
  return { r, entry };
}

/** Ill-Fortune 6, "A favoured weapon or item is lost, broken, or sacrificed": the app used to print it
    and change nothing, so the lost item went on giving its bonus. Ask which, take it away, offer Undo. */
function _losableItems() {
  const out = [];
  (char.weapons || []).forEach((w, i) => { if (w && w.name) out.push({ label: w.name, kind: 'weapon', i }); });
  if ((parseInt(char.armourProt) || 0) > 0) out.push({ label: char.armourNotes || 'Your armour', kind: 'armour' });
  if ((parseInt(char.helmProt) || 0) > 0) out.push({ label: 'Your helm', kind: 'helm' });
  if ((parseInt(char.shieldBase) || parseInt(char.shieldTotal) || 0) > 0) out.push({ label: char.shieldNotes || 'Your shield', kind: 'shield' });
  // A ready-made hero's Useful Items are {name, skill} objects (play session S31: "[object Object]").
  (char.usefulItems || []).forEach((n, i) => { const nm = (n && typeof n === 'object') ? n.name : n; if (nm) out.push({ label: String(nm), kind: 'useful', i }); });
  (char.magicalItems || []).forEach((m, i) => { if (m && m.name) out.push({ label: m.name, kind: 'magic', i }); });
  return out;
}
async function chooseLostItem() {
  const items = _losableItems();
  if (!items.length) return null;
  const pick = await showModal({ title: 'Which is lost?',
    message: 'Ill-Fortune: a favoured weapon or item is lost, broken or sacrificed. Choose which. It is taken off your sheet (you can undo it).',
    buttons: [...items.map((it, k) => ({ label: it.label, value: String(k), secondary: true })), { label: 'None of these — tell it another way', value: 'none', cancel: true }] });
  if (pick == null || pick === 'none') return null;
  const it = items[parseInt(pick)]; if (!it) return null;
  if (typeof snapshot === 'function') snapshot();
  if (it.kind === 'weapon') char.weapons.splice(it.i, 1);
  else if (it.kind === 'armour') { char.armourProt = 0; char.armourLoad = 0; char.armourNotes = ''; }
  else if (it.kind === 'helm') { char.helmProt = 0; char.helmLoad = 0; }
  else if (it.kind === 'shield') { char.shieldBase = 0; char.shieldTotal = 0; char.shieldLoad = 0; char.shieldNotes = ''; }
  else if (it.kind === 'useful') char.usefulItems.splice(it.i, 1);
  else if (it.kind === 'magic') { char.magicalItems.splice(it.i, 1); char.otherLoad = Math.max(0, (parseInt(char.otherLoad) || 0) - 1); }
  if (typeof recomputeLoad === 'function') recomputeLoad();
  saveCharacter(); render();
  showToast(`${it.label} is lost.`, typeof undoLast === 'function' ? { label: 'Undo', fn: undoLast } : undefined);
  return it.label;
}
function rollAutoFortune(type) {
  // Roll on the Fortune or Ill-Fortune table inline. Same logic as the Oracle tab roller,
  // but result is appended to the dice tab's result summary for in-context narrative.
  const isIll = type === 'illfortune';
  const { r, entry } = fortuneTableRoll(isIll);
  const summaryEl = document.getElementById('result-summary');
  if (summaryEl) {
    const colour = isIll ? 'var(--btn-alert-bg)' : 'var(--gold)';
    summaryEl.innerHTML += `<br><span class="result-tag" style="background:${colour};color:white">${isIll?'🎲 Ill-Fortune':'🎲 Fortune'} (Feat ${r.label}): ${entry.text}</span>`;
  }
  if (isIll && entry.roll === 6) setTimeout(() => chooseLostItem(), 50);
  // Disable the button once used
  const btn = document.getElementById('strider-fortune-action');
  if (btn) btn.remove();
}

function applySpecialSuccess(id) {
  const panel = document.getElementById('strider-special-success');
  if (!panel) return;
  let left = parseInt(panel.dataset.iconsLeft) || 0;
  if (left <= 0) {
    alertStyled('No ✦ success icons left to spend on this roll. Icons come from 6s on your Success dice — roll again to earn more.', '⚠️ No icons left');
    return;
  }
  left -= 1;
  const spend = SPECIAL_SUCCESS_SPENDS.find(s => s.id === id);
  if (!spend) return;
  // Mechanical effect: Build Advantage queues +1d on the next roll
  if (id === 'advantage') {
    diceState.queuedAdvantage = (diceState.queuedAdvantage || 0) + 1;
  }
  // Log to roll history
  history.unshift({
    at: Date.now(),
    label: `${spend.label} (spent ✦)`,
    total: '',
    outcome: spend.desc,
    tn: '',
    icons: 0,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  });
  saveHistory();
  renderHistory();
  // Re-render with new icons left
  renderSpecialSuccessPanel(left);
}

function applyPierce() {
  const p = diceState.pendingPierce;
  if (!p) return;
  const newFeat = Math.min(10, p.oldFeat + p.bonus);
  const delta = newFeat - p.oldFeat;
  const newTotal = p.oldTotal + delta;
  const newIcons = p.oldIcons - 1;

  // Update the kept Feat die in the DOM (the one not dimmed)
  document.querySelectorAll('#result-dice .feat-die').forEach(el => {
    if (el.style.opacity !== '0.4') el.textContent = String(newFeat);
  });
  document.getElementById('result-total').textContent = newTotal;

  // Recompute outcome
  let outcome;
  if (p.isAutoFail) outcome = 'FAIL (Miserable + Eye)';
  else if (newTotal >= p.tn) outcome = 'SUCCESS';
  else outcome = 'FAIL';

  let level = '';
  if (outcome.startsWith('SUCCESS')) {
    if (newIcons === 1) level = 'Great';
    else if (newIcons >= 2) level = 'Extraordinary';
  }
  const at = p.pbAt || 10;
  const piercedNow = newFeat >= at;

  let summary = `<strong>vs TN ${p.tn}</strong> — ` +
    (outcome.startsWith('SUCCESS')
      ? `<span class="result-tag tag-success">${outcomeWords(outcome)}</span>`
      : `<span class="result-tag tag-fail">${outcomeWords(outcome)}</span>`);
  if (level === 'Great') summary += `<span class="result-tag tag-great">Great Success</span>`;
  if (level === 'Extraordinary') summary += `<span class="result-tag tag-extra">Extraordinary</span>`;
  if (newIcons > 0) summary += `<br><small>${newIcons} success icon${newIcons!==1?'s':''} remaining</small>`;
  summary += `<br><span class="result-tag" style="background:var(--warn-orange);color:white">🗡️ Pierce: Feat ${p.oldFeat}→${newFeat} (${p.profName} +${p.bonus}, spent 1 ✦)</span>`;
  if (piercedNow && outcome.startsWith('SUCCESS')) summary += `<br><span class="result-tag tag-pierce">Piercing Blow possible</span>`;
  document.getElementById('result-summary').innerHTML = summary;

  // Chain Pierce if there are still icons + room below 10
  const pierceDiv = document.getElementById('pierce-action');
  if (newFeat < at && newIcons > 0) {
    diceState.pendingPierce = { ...p, oldFeat: newFeat, oldTotal: newTotal, oldIcons: newIcons };
    const next = Math.min(10, newFeat + p.bonus);
    const piercedNext = next >= at ? ' = <strong>Piercing Blow!</strong>' : '';
    pierceDiv.innerHTML = `<button onclick="applyPierce()" style="background:var(--warn-orange);color:white;border:none;border-radius:var(--r-sm);padding:8px 14px;font-size:var(--fs-sm);font-weight:600;cursor:pointer">🗡️ Pierce again: spend 1 ✦ → Feat ${newFeat}→${next}${piercedNext}</button>`;
  } else {
    diceState.pendingPierce = null;
    pierceDiv.innerHTML = '';
  }
}

/** A Severe Injury mends when its day-count runs out — the Wound is gone, not just "minor". */
/* 0 Endurance (Core Rules): the hero drops unconscious at once and can take no action — no attack,
   no stance, no flight — while the fight goes on around them. They come round an hour later with
   1 Endurance. Dying is the worse case: 0 Endurance with a second Wound or a Grievous Injury, and
   then only a HEALING roll within the hour saves them. */
function heroDown() { return !!(char && char.culture) && (parseInt(char.endCur) || 0) <= 0; }
function heroDying() { return heroDown() && !!char.dying; }
/** What can still save a Dying hero — or that nothing can, once the save has failed. */
function dyingLine() {
  return char.dyingSaveFailed
    ? 'The Healing roll to save you has failed, and it cannot be tried again in time.'
    : 'Only a HEALING roll within the hour can save you.';
}
function heroComeRound() {
  if (!heroDown()) return;
  if (heroDying()) { alert('You are Dying, not merely knocked out. ' + dyingLine()); return; }
  char.endCur = 1; saveCharacter();
  if (typeof logTimeline === 'function') logTimeline('status', 'Came round after being knocked out');
  if (typeof playNote === 'function') playNote('An hour later you come round, with <strong>1 Endurance</strong>.');
  render();
}
function _downRefusal(what) {
  alert(`You are unconscious (Endurance 0) and cannot ${what}.

The fight goes on around you. ${heroDying() ? 'You are Dying. ' + dyingLine() : 'You come round an hour later with 1 Endurance.'}`);
}
function mendWound() {
  char.dying = false;
  char.wounded = false;
  char.injury = '';
  char.injuryDays = 0;
  char.injuryKind = '';
  char.injuryRested = false;
  char.firstAidUsed = false;
  char.firstAidDone = false;
  char.dyingSaveFailed = false;
  if (typeof logTimeline === 'function') logTimeline('status', 'The wound mended');
}
/** One First Aid rule for the Dice tab and ▶ Play: a success takes 1 + ✦ days off a Severe
    Injury; at 0 days the Wound is mended. Returns {before, after, mended}. */
function applyFirstAidResult(ok, icons) {
  // A Dying hero's HEALING roll is the save itself: a success revives them (they come round an hour
  // later at 1 Endurance); the Wound stays open and mends as before.
  // Core Rules p.101: a failed HEALING roll cannot be repeated until a day has passed, and a Dying
  // hero must be saved within about an hour — so a failed save is the hero's last chance gone. A
  // successful one is this wound's First Aid ("each hero may be administered a successful First Aid
  // only once").
  // Core Rules, Dying Heroes: "If the roll is a success … they come back to their senses in about
  // 1 hour, at 1 Endurance. If Wounded, heroes must add 10 days to the time required for their
  // injury to mend (minus the days removed by the HEALING roll)" — the roll's own 1 + ✦.
  if (heroDying()) {
    const d = parseInt(char.injuryDays) || 0;
    let after = d;
    if (ok) {
      char.dying = false; char.endCur = 1; char.firstAidDone = true;
      if (char.wounded) {
        after = Math.max(1, d + 10 - Math.max(1, 1 + (icons || 0)));
        char.injuryDays = after;
        char.injuryKind = 'severe';
        char.injury = `Saved from dying — ${after} day${after > 1 ? 's' : ''} to mend`;
      }
      if (typeof logTimeline === 'function') logTimeline('status', 'Saved from dying by a Healing roll');
    }
    else char.dyingSaveFailed = true;
    saveCharacter();
    return { before: d, after, mended: false, revived: !!ok, dyingSave: true };
  }
  char.firstAidUsed = true;   // success or fail, the attempt is spent (a failure may be tried again tomorrow)
  const before = parseInt(char.injuryDays) || 0;
  if (!ok) { saveCharacter(); return { before, after: before, mended: false }; }
  char.firstAidDone = true;   // a successful First Aid is given once per wound (Core Rules p.101)
  const after = Math.max(0, before - Math.max(1, 1 + (icons || 0)));
  if (after <= 0) { mendWound(); saveCharacter(); return { before, after: 0, mended: true }; }
  char.injuryDays = after;
  char.injury = `Severe Injury — ${after} day${after > 1 ? 's' : ''} to mend (First Aid: ${before}→${after})`;
  saveCharacter();
  return { before, after, mended: false };
}

function rollFirstAid() {
  if (!char.wounded) return requireStep('First Aid treats a <strong>Wound</strong>, and your hero doesn\'t have one.<br><br>Wounds are set by the <strong>Wounded</strong> toggle in the Conditions card (a failed Protection roll sets it for you).', 'character', null, '⚠️ Not Wounded');
  const days = parseInt(char.injuryDays) || 0;
  if (heroDying() && char.dyingSaveFailed) {
    alert('The Healing roll to save your hero has already failed.\n\nA failed Healing roll cannot be repeated until a day has passed, and a Dying hero must be saved within about an hour.');
    return;
  }
  // A Dying hero's Healing roll is the save itself, whatever the wound's day-count (a Grievous
  // Injury has none, and the advice used to send the player to a rest that "saves no Dying hero").
  if (days <= 0 && !heroDying()) {
    // This used to be a flat refusal, forever, on the control ▶ Play promotes to the top of the
    // list while you are Wounded — with nothing anywhere naming the way out.
    const kind = char.injuryKind || '';
    alert(kind === 'grievous'
      ? 'A Grievous Injury has no day-count to shorten, and First Aid has done what it can: you were saved.\n\nIt mends with time. When it has passed in your story, tap "The wound has passed" to clear the Wounded condition.'
      : kind === 'moderate'
      ? 'A Moderate Injury has no day-count — it closes on its own after a few hours.\n\nTake a Prolonged Rest from the Endurance card and the Wound clears itself.'
      : 'This injury has no day-count to reduce — First Aid shortens a Severe Injury\'s mending time only.\n\nIf the Wound has passed in the fiction, tap "The wound has passed" below to clear it.');
    return;
  }
  if (char.firstAidDone && !heroDying()) {
    alert('This wound has had its First Aid. A hero may be given a successful First Aid only once — the rest is time.');
    return;
  }
  if (char.firstAidUsed) {
    alert('First Aid already attempted on this injury.\n\na failed HEALING roll cannot be repeated until at least a day has passed. Tap "Reset (next day)" if a day has passed in fiction.');
    return;
  }
  const s = char.skills['Healing'] || { rating: 0, favoured: false };
  const item = {
    name: 'Healing',
    attr: 'hrt',
    firstAid: true,
    displayName: 'First Aid (Healing)'
  };
  quickRoll(item, s);
}

/** Clear a wound that carries no day-count (Moderate, Grievous) — the route the app described
    in the Injury text and then gave no control for. */
async function clearWound() {
  if (!char.wounded) return;
  if (heroDying()) return alertStyled('You are Dying. The Wound cannot pass while you lie dying. ' + dyingLine(), '🩹 Not yet');
  const kind = char.injuryKind || '';
  const ok = await confirmStyled(
    kind === 'grievous'
      ? 'Your hero came through a <strong>Grievous Injury</strong> — unconscious and dying, brought round and mended.<br><br>Clear the <strong>Wounded</strong> condition?'
      : 'Clear the <strong>Wounded</strong> condition? Use this once the injury has passed in the fiction.',
    '🩹 The wound has passed', {yes:'Clear Wounded', no:'Not yet'});
  if (!ok) return;
  char.wounded = false;
  char.injury = '';
  char.injuryDays = 0;
  char.injuryKind = '';
  char.injuryRested = false;
  char.firstAidUsed = false; char.firstAidDone = false;
  saveCharacter();
  render();
  alert('The Wound is closed. You are no longer Wounded.');
}

async function resetFirstAid() {
  if (!await confirmStyled('Reset First Aid for this injury? Use this when a day has passed in fiction and you want to retry a failed Healing roll.', undefined, {yes:'A day has passed', no:'Not yet'})) return;
  char.firstAidUsed = false;
  saveCharacter();
  refreshFirstAidRow();
}

function refreshFirstAidRow() {
  const row = document.getElementById('first-aid-row');
  if (!row) return;
  // Show for ANY wound: a Moderate or Grievous injury has no day-count, and hiding the row left
  // the only routes out of them undiscoverable.
  row.style.display = char.wounded ? 'flex' : 'none';
  if (!char.wounded) return;
  const days = parseInt(char.injuryDays) || 0;
  const btn = document.getElementById('first-aid-btn');
  const status = document.getElementById('first-aid-status');
  const resetBtn = document.getElementById('first-aid-reset-btn');
  const clearBtn = document.getElementById('wound-clear-btn');
  const used = !!char.firstAidUsed || !!char.firstAidDone;
  const canRoll = days > 0 && !used;
  btn.disabled = !canRoll;
  btn.style.opacity = canRoll ? '1' : '0.4';
  btn.style.cursor = canRoll ? 'pointer' : 'not-allowed';
  status.textContent = days > 0
    ? `${days} day${days > 1 ? 's' : ''} to mend` + (used ? ' · First Aid spent' : '')
    : (char.injuryKind === 'grievous' ? 'Grievous — no day-count; rest, then clear it'
       : char.injuryKind === 'moderate' ? 'Moderate — a Prolonged Rest closes it'
       : 'No day-count on this injury');
  resetBtn.style.display = (days > 0 && used) ? 'inline-block' : 'none';
  if (clearBtn) clearBtn.style.display = (days > 0 && !char.injuryRested) ? 'none' : 'inline-block';
}

function rollShadowTest(source) {
  // Dread → Valour vs Heart TN. Greed / Sorcery → Wisdom vs Wits TN.
  const isValour = (source === 'Dread');
  const skill = isValour ? 'Valour' : 'Wisdom';
  const attr = isValour ? 'hrt' : 'wit';
  const ratingSrc = isValour ? 'valour' : 'wisdom';
  const s = { rating: parseInt(char[ratingSrc]) || 1, favoured: false };
  const item = {
    name: skill,
    attr: attr,
    isMeta: true,
    ratingSrc: ratingSrc,
    shadowTest: source,
    displayName: `Shadow Test: ${source} (${skill})`
  };
  quickRoll(item, s);
}

async function hardenWill() {
  const shadow = parseInt(char.shadow) || 0;
  const scars = parseInt(char.scars) || 0;
  if (shadow <= 0) {
    alert('Harden Will: no current Shadow points to clear.');
    return;
  }
  if (shadow + scars >= char.hopeMax) {
    alert('Harden Will is unavailable: your Shadow (' + shadow + ') + Scars (' + scars + ') already matches or exceeds Max Hope (' + char.hopeMax + ').\n\nAt this point only a Bout of Madness can clear your Shadow — face it with the \u201cFace the Bout of Madness\u201d button on this tab, or run a Fellowship Phase to recover Shadow.');
    if (!char.retired) { char.boutDue = true; saveCharacter(); if (typeof renderBoutDue === 'function') renderBoutDue(); }
    return;
  }
  const ok = await confirmStyled(`Clear all <strong>${shadow}</strong> current Shadow → gain <strong>1 permanent Shadow Scar</strong> (now ${scars} → ${scars + 1}).<br><br>A Scar counts as Shadow for Miserable / Bout of Madness, but can only be removed by the Heal Scars undertaking at Yule (5 AP per Scar).`, '🔥 Harden Will', {yes:'Harden my will', no:'Not now'});
  if (!ok) return;
  char.shadow = 0;
  char.scars = scars + 1;
  if (typeof logTimeline === 'function') logTimeline('scars', `Hardened will: cleared ${shadow} Shadow, took a Shadow Scar (now ${scars + 1}).`);
  char._boutPrompted = false;  // reset so future bouts can fire
  saveCharacter();
  render();
}

function refreshHardenWillButton() {
  const btn = document.getElementById('harden-will-btn');
  if (!btn) return;
  const shadow = parseInt(char.shadow) || 0;
  const scars = parseInt(char.scars) || 0;
  const enabled = shadow > 0 && (shadow + scars) < char.hopeMax;
  // Never `disabled`: at exactly the Bout-of-Madness threshold this was the one control that
  // resets `_boutPrompted`, and a disabled button swallows the click — it did nothing and said
  // nothing. It stays clickable so `hardenWill()`'s guards can explain themselves.
  btn.disabled = false;
  btn.setAttribute('aria-disabled', enabled ? 'false' : 'true');
  btn.style.opacity = enabled ? '1' : '0.55';
  btn.style.cursor = 'pointer';
}

function rollCombatTask(btn) {
  const stanceReq = btn.dataset.stanceReq;
  const labels = { forward: 'Forward', open: 'Open', defensive: 'Defensive', rearward: 'Rearward' };
  if (char.stance !== stanceReq) {
    requireStep(`Each Combat Task belongs to one <strong>Stance</strong> — this one needs <strong>${labels[stanceReq]}</strong>, and you are currently in <strong>${char.stance ? labels[char.stance] : 'no stance'}</strong>.<br><br>Set your stance on the Combat tab, then come back and tap the task again.`,
      'combat', null, '⚠️ Wrong stance for this task');
    return;
  }
  const skillName = btn.dataset.skill;
  const taskLabels = {
    intimidate: 'Intimidate Foe',
    rally: 'Rally Comrades',
    protect: 'Protect Companion',
    prepare: 'Prepare Shot',
    'gain-ground': 'Gain Ground'
  };
  const taskName = taskLabels[btn.dataset.task];

  // Look up skill attribute and current rating
  let attr = 'str';
  if (SKILLS.hrt.includes(skillName)) attr = 'hrt';
  else if (SKILLS.wit.includes(skillName)) attr = 'wit';
  const s = char.skills[skillName] || { rating: 0, favoured: false };

  // Build a skill-like item; flag combatTask so quickRoll passes a custom label and tag
  const item = {
    name: skillName,
    attr: attr,
    combatTask: taskName,
    displayName: `${taskName} (${skillName})`
  };
  quickRoll(item, s);
}

/** "18-40" → 29. A culture's age is a printed range; the sheet holds one number. */
function _ageFromRange(range) {
  const m = String(range || '').match(/(\d+)\s*[–-]\s*(\d+)/);
  if (m) return Math.round((parseInt(m[1]) + parseInt(m[2])) / 2);
  const n = parseInt(range);
  return isNaN(n) ? '' : n;
}

function renderAgeHint() {
  const hint = document.getElementById('age-hint');
  if (!hint) return;
  if (char.culture && CULTURES[char.culture]) {
    hint.textContent = `Suggested age for ${char.culture}: ${CULTURES[char.culture].age}`;
    hint.style.display = 'block';
  } else {
    hint.style.display = 'none';
  }
}

function renderNameHint() {
  const hint = document.getElementById('name-hint');
  if (!hint) return;
  if (!char.culture || !NAMES[char.culture]) {
    hint.style.display = 'none';
    return;
  }
  if (!char.gender) {
    hint.innerHTML = '🎲 Tap the dice to generate a random name. <em>Pick Gender first for accurate results.</em>';
  } else {
    const fam = NAMES[char.culture].family ? ` + family name` : (char.culture === 'Bardings' ? ' (Bardings use patronymics)' : '');
    hint.innerHTML = `🎲 Generates a random ${char.gender} name from ${char.culture}${fam}.`;
  }
  hint.style.display = 'block';
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function generateRandomName() {
  if (!char.culture || !NAMES[char.culture]) {
    await requireStep('Names are drawn from your hero\'s people, so pick a <strong>Heroic Culture</strong> first.<br><br>It\'s the first choice on the Build tab.', 'build', null, '⚠️ No culture yet');
    return;
  }
  const data = NAMES[char.culture];
  const gender = (char.gender || '').toLowerCase();
  if (!gender || (gender !== 'male' && gender !== 'female')) {
    if (!await confirmStyled('No Gender set — pick a random name from either list?', undefined, {yes:'Pick from either'})) return;
  }
  // One builder for every name the app gives (the hero's, and Give me a name — play-together 2026-12-27).
  char.name = nameFromPeople(char.culture, gender);
  saveCharacter();
  render();
}

function renderGearCount() {
  const hint = document.getElementById('gear-count-hint');
  if (!hint) return;
  // Count weapons by proficiency (lookup from WEAPONS catalog)
  const counts = { Axes: 0, Bows: 0, Spears: 0, Swords: 0, Brawling: 0 };
  (char.weapons || []).forEach(w => {
    const wp = WEAPONS.find(x => x.name === w.name);
    if (wp && counts[wp.prof] !== undefined) counts[wp.prof]++;
  });
  // Build display: allotted = prof rating, picked = count
  const parts = [];
  let anyAllotted = false;
  COMBAT_PROFS.forEach(p => {
    const allotted = char.profs[p] || 0;
    const picked = counts[p] || 0;
    if (allotted > 0) {
      anyAllotted = true;
      const ok = picked <= allotted;
      parts.push(`${p}: <strong style="color:${ok ? 'var(--red-dark)' : 'var(--red)'}">${picked}/${allotted}</strong>`);
    } else if (picked > 0) {
      parts.push(`${p}: <strong style="color:var(--red)">${picked}/0 ⚠</strong>`);
    }
  });
  if (!anyAllotted && parts.length === 0) {
    hint.innerHTML = '';
    return;
  }
  hint.innerHTML = `Starting gear (1 weapon per Combat Prof rank): ${parts.join(' · ')}`;
}

function renderFocusOptions() {
  const sel = document.getElementById('focus-pick');
  if (!sel) return;
  const current = char.fellowshipFocus || '';
  const allSkills = [...SKILLS.str, ...SKILLS.hrt, ...SKILLS.wit].sort();
  sel.innerHTML = '<option value="">— None —</option>' + allSkills.map(s =>
    `<option ${s === current ? 'selected' : ''}>${s}</option>`
  ).join('');
}

function setText(id, v) {
  const el = document.getElementById(id);
  if (el) el.textContent = v;
}

function renderSkills() {
  if (!char.skillNotes || typeof char.skillNotes !== 'object') char.skillNotes = {};
  ['str','hrt','wit'].forEach(attr => {
    const container = document.getElementById('skills-' + attr);
    container.innerHTML = '';
    SKILLS[attr].forEach(skillName => {
      const s = char.skills[skillName] || {rating: 0, favoured: false};
      const wrap = document.createElement('div');
      wrap.className = 'skill-wrap';
      const row = document.createElement('div');
      row.className = 'pip-row';
      row.innerHTML = `
        <div class="fav-check ${s.favoured ? 'checked' : ''}" data-skill="${skillName}" data-action="fav"></div>
        <div class="pip-name">${skillName}</div>
        <div class="pips">${renderPips(s.rating, skillName, 'skill')}</div>
      `;
      wrap.appendChild(row);
      const note = document.createElement('input');
      note.className = 'skill-note';
      note.placeholder = 'notes…';
      note.value = char.skillNotes[skillName] || '';
      note.addEventListener('change', () => {
        const val = note.value.trim();
        if (val) char.skillNotes[skillName] = val; else delete char.skillNotes[skillName];
        saveCharacter();
      });
      wrap.appendChild(note);
      container.appendChild(wrap);
    });
  });
  bindPipEvents();
}

function renderProfs() {
  const container = document.getElementById('combat-profs');
  container.innerHTML = '';
  COMBAT_PROFS.forEach(prof => {
    const rating = char.profs[prof] || 0;
    const row = document.createElement('div');
    row.className = 'pip-row';
    row.innerHTML = `
      <div style="width:22px;flex-shrink:0"></div>
      <div class="pip-name">${prof}</div>
      <div class="pips">${renderPips(rating, prof, 'prof')}</div>
    `;
    container.appendChild(row);
  });
  bindPipEvents();
}

function renderPips(rating, name, type) {
  let html = '';
  for (let i = 1; i <= 6; i++) {
    html += `<div class="pip ${i <= rating ? 'filled' : ''}" data-${type}="${name}" data-val="${i}" data-action="pip"></div>`;
  }
  return html;
}

let editMode = false;

function toggleEditMode() {
  editMode = !editMode;
  const btn = document.getElementById('edit-mode-btn');
  const card = document.getElementById('edit-mode-card');
  const instructions = document.getElementById('edit-mode-instructions');
  if (btn) btn.textContent = editMode ? 'Done correcting' : 'Allow changes';
  if (card) card.classList.toggle('on', editMode);
  if (instructions) instructions.style.display = editMode ? 'block' : 'none';
  // Re-render skills/profs to refresh interactive state
  renderSkills();
  renderProfs();
}

function bindPipEvents() {
  document.querySelectorAll('[data-action="pip"]').forEach(pip => {
    if (editMode) {
      pip.style.cursor = 'pointer';
      pip.title = 'Tap to set rating';
      pip.onclick = () => {
        const val = parseInt(pip.dataset.val);
        if (pip.dataset.skill) {
          const name = pip.dataset.skill;
          const cur = char.skills[name]?.rating || 0;
          const newVal = (cur === val) ? val - 1 : val;
          char.skills[name] = { ...(char.skills[name] || {favoured: false}), rating: Math.max(0, newVal) };
        } else if (pip.dataset.prof) {
          const name = pip.dataset.prof;
          const cur = char.profs[name] || 0;
          char.profs[name] = (cur === val) ? val - 1 : val;
        }
        saveCharacter(); renderSkills(); renderProfs(); renderQuickSkills();
      };
    } else {
      pip.style.cursor = 'default';
      pip.title = 'Locked — toggle Edit Mode or use Spend XP';
      pip.onclick = null;
    }
  });

  document.querySelectorAll('[data-action="fav"]').forEach(box => {
    if (editMode) {
      box.style.cursor = 'pointer';
      box.style.opacity = '1';
      box.title = 'Tap to toggle Favoured';
      box.onclick = () => {
        const name = box.dataset.skill;
        const cur = char.skills[name] || {rating: 0, favoured: false};
        cur.favoured = !cur.favoured;
        char.skills[name] = cur;
        saveCharacter(); renderSkills(); renderQuickSkills();
      };
    } else {
      box.style.cursor = 'default';
      box.style.opacity = '0.85';
      box.title = 'Locked — set via Build tab Favoured Skills picker';
      box.onclick = null;
    }
  });
}

/* ---------- Gear as item cards (round 4) ----------
   Each weapon, armour, helm and shield is a read-only card: a drawn icon, its numbers in words,
   its Rewards as badges, and Change / Remove. The raw fields sit behind the pencil. */
const _gearEditing = new Set();
const _PROF_ICON = { Swords: 'i-swords', Bows: 'i-bow', Spears: 'i-point', Axes: 'i-pick', Brawling: 'i-arm' };
function _gearBadges(list) { return (list || []).map(r => `<span class="item-badge">${escapeHtml(r)}</span>`).join(''); }
function _itemCard({ icon, title, nums, badges, note, ctl, edit, key }) {
  const open = key && _gearEditing.has(key);
  return `<div class="item-card${open ? ' editing' : ''}">
    <svg class="ic item-ic" aria-hidden="true"><use href="#${icon}"/></svg>
    <div class="item-body"><strong>${title}</strong>${nums ? `<span class="item-nums">${nums}</span>` : ''}${badges ? `<span class="item-badges">${badges}</span>` : ''}${note ? `<small>${note}</small>` : ''}</div>
    <div class="item-ctl">${ctl || ''}</div>
    ${open && edit ? `<div class="item-edit">${edit}</div>` : ''}
  </div>`;
}
function toggleGearEdit(key) { _gearEditing.has(key) ? _gearEditing.delete(key) : _gearEditing.add(key); renderWeapons(); renderGearItems(); }
function renderWeapons() {
  const host = document.getElementById('weapon-tbody'); if (!host) return;
  if (!char.weapons) char.weapons = [];
  const last = char.weapons.length - 1;
  host.innerHTML = char.weapons.map((w, i) => {
    _ensureGripData(w);
    const nm = escapeHtml(w.name || 'weapon');
    const prof = w.prof || (typeof _weaponProf === 'function' ? _weaponProf(w) : '');
    const versatile = !!(w.inj1h && w.inj2h);
    const grip = versatile ? `<button class="chip-btn" onclick="toggleWeaponGrip(${i})" aria-label="Hold ${nm} ${w.grip === '2h' ? 'in one hand' : 'in both hands'}" title="One hand keeps your shield; two hands hit harder">${w.grip === '2h' ? 'Two hands' : 'One hand'}</button>` : '';
    const ro = w.picked ? 'readonly' : '';
    const f = (fld, lab, extra) => `<label class="ie-f"><span>${lab}</span><input value="${escapeHtml(w[fld] || '')}" oninput="updateWeapon(${i},'${fld}',this.value)" ${extra || ''} aria-label="${lab} of ${nm}"></label>`;
    const edit = f('name', 'Name') + f('dmg', 'Damage', ro) + f('inj', 'Injury', ro) + f('load', 'Load', ro) + f('notes', 'Notes') +
      (w.picked ? '<p class="hint" style="margin:4px 0 0">Numbers come from the weapon; Rewards change them for you.</p>' : '');
    const ctl = grip +
      `<button class="icon-btn" onclick="toggleGearEdit('w${i}')" aria-label="Edit ${nm}" title="Edit"><svg class="ic"><use href="#i-pencil"/></svg></button>` +
      (last > 0 ? `<button class="icon-btn" onclick="moveWeapon(${i},-1)" aria-label="Move ${nm} up" title="Move up">▲</button><button class="icon-btn" onclick="moveWeapon(${i},1)" aria-label="Move ${nm} down" title="Move down">▼</button>` : '') +
      `<button class="icon-btn" onclick="removeWeapon(${i})" aria-label="Remove ${nm}" title="Remove"><svg class="ic"><use href="#i-x"/></svg></button>`;
    const nums = [w.dmg !== '' && w.dmg != null ? `Damage ${escapeHtml(String(w.dmg))}` : '', w.inj ? `Injury ${escapeHtml(String(w.inj))}` : '', w.load !== '' && w.load != null ? `Load ${escapeHtml(String(w.load))}` : ''].filter(Boolean).join(' · ');
    const note = String(w.notes || '').replace(/\s*\(currently \dh\)/g, '').trim();
    return _itemCard({ icon: typeof weaponGlyph === 'function' ? weaponGlyph(w, prof) : (_PROF_ICON[prof] || 'i-swords'), title: w.name ? nm : '<em>Unnamed weapon</em>', nums: nums || 'Tap the pencil to fill in its numbers',
      badges: _gearBadges(w.rewards), note: escapeHtml(note), ctl, edit, key: 'w' + i });
  }).join('') || '<p class="s-empty">No weapons yet. You may take one weapon for each rank of its Combat Proficiency.</p>';
  // Any edit box just opened takes the focus of a player who tapped the pencil
  if (typeof renderGearItems === 'function') renderGearItems();
}
function renderGearItems() {
  const ah = document.getElementById('armour-items'), sh = document.getElementById('shield-items');
  if (!ah || !sh) return;
  const n = v => parseInt(v) || 0;
  const pencil = (key, what) => `<button class="icon-btn" onclick="toggleGearEdit('${key}')" aria-label="Edit ${what} by hand" title="Edit"><svg class="ic"><use href="#i-pencil"/></svg></button>`;
  let h = '';
  if (n(char.armourProt) || char.armourNotes) {
    h += _itemCard({ icon: /leather/i.test(char.armourNotes || '') ? 'i-leather' : 'i-mail', title: escapeHtml(char.armourNotes || 'Body armour'), nums: `Protection ${n(char.armourProt)} dice · Load ${n(char.armourLoad)}`,
      badges: _gearBadges(char.armourRewards), key: 'armour',
      ctl: `<button class="chip-btn" onclick="openArmourPicker()">Change</button>${pencil('armour', 'armour')}<button class="icon-btn" onclick="clearArmour()" aria-label="Remove armour" title="Remove"><svg class="ic"><use href="#i-x"/></svg></button>` });
  } else h += `<div class="item-card empty"><svg class="ic item-ic" aria-hidden="true"><use href="#i-mail"/></svg><div class="item-body"><strong>No body armour</strong><small>Armour adds dice to your Protection roll when a blow pierces.</small></div><div class="item-ctl"><button class="chip-btn" onclick="openArmourPicker()">Choose armour</button></div></div>`;
  if (n(char.helmProt)) {
    h += _itemCard({ icon: 'i-helm', title: 'Helm', nums: `Protection +${n(char.helmProt)} die · Load ${n(char.helmLoad)}`, badges: _gearBadges(char.helmRewards), key: 'helm',
      ctl: `<button class="icon-btn" onclick="toggleHelm()" aria-label="Take off the helm" title="Remove"><svg class="ic"><use href="#i-x"/></svg></button>` });
  } else h += `<div class="item-card empty"><svg class="ic item-ic" aria-hidden="true"><use href="#i-helm"/></svg><div class="item-body"><strong>No helm</strong><small>+1 Protection die, Load ${halveForDwarf(4)}.</small></div><div class="item-ctl"><button class="chip-btn" onclick="toggleHelm()">Put on a helm</button></div></div>`;
  ah.innerHTML = h;
  ah.closest('.card').classList.toggle('show-raw', _gearEditing.has('armour'));
  if (n(char.shieldBase) || char.shieldNotes) {
    const bonus = n(char.shieldTotal) - n(char.shieldBase);
    sh.innerHTML = _itemCard({ icon: 'i-shield', title: escapeHtml(char.shieldNotes || 'Shield'), nums: `Parry +${n(char.shieldTotal)}${bonus ? ` (${n(char.shieldBase)} + ${bonus} from Rewards)` : ''} · Load ${n(char.shieldLoad)}`,
      badges: _gearBadges(char.shieldRewards), key: 'shield',
      ctl: `<button class="chip-btn" onclick="openShieldPicker()">Change</button>${pencil('shield', 'shield')}<button class="icon-btn" onclick="clearShield()" aria-label="Remove shield" title="Remove"><svg class="ic"><use href="#i-x"/></svg></button>` });
  } else sh.innerHTML = `<div class="item-card empty"><svg class="ic item-ic" aria-hidden="true"><use href="#i-shield"/></svg><div class="item-body"><strong>No shield</strong><small>A shield raises your Parry — foes need a higher roll to hit you.</small></div><div class="item-ctl"><button class="chip-btn" onclick="openShieldPicker()">Choose a shield</button></div></div>`;
  sh.closest('.card').classList.toggle('show-raw', _gearEditing.has('shield'));
}
// U3 — reorder War Gear rows (touch-friendly ▲/▼; HTML5 drag is unreliable on iOS).
function moveWeapon(i, dir) {
  if (!char.weapons) return;
  const j = i + dir;
  if (j < 0 || j >= char.weapons.length) return;
  const a = char.weapons;
  [a[i], a[j]] = [a[j], a[i]];
  saveCharacter();
  renderWeapons();
}

function toggleWeaponGrip(i) {
  const w = char.weapons[i];
  if (!w || !w.inj1h || !w.inj2h) return;
  const newGrip = w.grip === '2h' ? '1h' : '2h';
  w.grip = newGrip;
  w.inj = newGrip === '2h' ? w.inj2h : w.inj1h;
  // Update notes with current grip indicator
  const baseNotes = (w.notes || '').replace(/\s*\(currently \dh\)/g, '');
  w.notes = baseNotes + (newGrip === '2h' ? ' (currently 2h)' : ' (currently 1h)');
  saveCharacter();
  renderWeapons();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

function addWeapon() {
  if (!char.weapons) char.weapons = [];
  char.weapons.push({name:'', dmg:'', inj:'', load:'', notes:'', picked: false});
  saveCharacter(); renderWeapons();
}

function isWeaponRestricted(weaponName, culture) {
  if (culture === 'Hobbits of the Shire') {
    // Hobbits allowed: axe, bow, club, cudgel, dagger, short sword, short spear, spear
    const allowed = ['Unarmed', 'Dagger', 'Cudgel', 'Club', 'Short Sword', 'Short Spear', 'Spear', 'Axe', 'Bow'];
    if (!allowed.includes(weaponName)) return 'Hobbits cannot use ' + weaponName + ' (cultural restriction).';
  }
  if (isDwarfCulture(culture)) {
    if (['Great Bow', 'Great Spear'].includes(weaponName)) return 'Dwarves cannot use ' + weaponName + ' (Naugrim restriction).';
  }
  return null;
}

function openWeaponPicker() {
  const list = document.getElementById('weapon-list');
  list.innerHTML = '';
  // Legend: the picker prints bare stat notation that means nothing to a new player.
  const legend = document.createElement('p');
  legend.className = 'hint';
  legend.style.cssText = 'text-align:left;margin:0 0 8px 0;line-height:1.45';
  legend.innerHTML = '<strong>Dmg</strong> = Endurance taken off a foe on a hit. <strong>Inj</strong> = how deadly a Piercing Blow is (higher is worse for them; “16/18” = one-handed / two-handed). <strong>Load</strong> = weight — the more you carry, the sooner you tire. You may take one weapon per rank of its Combat Proficiency.';
  list.appendChild(legend);
  // Group by proficiency
  const groups = {};
  WEAPONS.forEach((w, i) => {
    if (!groups[w.prof]) groups[w.prof] = [];
    groups[w.prof].push({...w, idx: i});
  });
  Object.keys(groups).forEach(prof => {
    const h = document.createElement('div');
    h.style.cssText = 'font-size:var(--fs-xs);color:var(--red);text-transform:uppercase;letter-spacing:1px;font-weight:700;padding:6px 2px 2px;';
    h.textContent = prof;
    list.appendChild(h);
    groups[prof].forEach(w => {
      const restriction = isWeaponRestricted(w.name, char.culture);
      const btn = document.createElement('button');
      btn.style.cssText = `background:${restriction?'var(--red-soft)':'var(--pure-white)'};color:${restriction?'#888':'var(--ink)'};text-align:left;padding:10px 12px;font-size:var(--fs-sm);border:1px solid ${restriction?'var(--border)':'var(--border)'};border-radius:var(--r-sm);cursor:pointer;display:block;width:100%;line-height:1.4;`;
      btn.innerHTML =
        `<strong>${w.name}</strong>${restriction ? ' <span style="color:var(--red);font-size:var(--fs-xs)">⚠ restricted</span>' : ''}` +
        `<span style="float:right;color:var(--red);font-weight:600;font-size:var(--fs-xs)">Dmg ${w.dmg} · Inj ${w.inj}</span><br>` +
        `<small style="color:var(--text-muted)">Load ${w.load}${w.notes ? ' · ' + w.notes : ''}</small>`;
      btn.dataset.bot = 'weapon-opt'; btn.dataset.botName = w.name; btn.dataset.botProf = w.prof; btn.dataset.botRestricted = restriction ? '1' : '';
      btn.onclick = () => pickWeapon(w.idx);
      list.appendChild(btn);
    });
  });
  document.getElementById('weapon-picker-overlay').classList.add('show');
}

function closeWeaponPicker() {
  document.getElementById('weapon-picker-overlay').classList.remove('show');
}

async function pickWeapon(i) {
  const w = WEAPONS[i];
  const restriction = isWeaponRestricted(w.name, char.culture);
  if (restriction && !await confirmStyled(`⚠ ${restriction}\n\nEquip anyway?`, undefined, {yes:'Equip anyway', no:'Pick another'})) return;
  if (!char.weapons) char.weapons = [];
  // Versatile weapons have inj like "16/18" — parse into inj1h/inj2h. Default grip '1h'.
  const injStr = String(w.inj);
  const isVersatile = injStr.includes('/');
  const inj1h = isVersatile ? injStr.split('/')[0].trim() : injStr;
  const inj2h = isVersatile ? injStr.split('/')[1].trim() : '';
  const grip = isVersatile ? '1h' : (w.notes && w.notes.includes('2-handed') ? '2h' : '1h');
  char.weapons.push({
    name: w.name,
    dmg: String(w.dmg),
    inj: inj1h,
    inj1h: inj1h,
    inj2h: inj2h,
    grip: grip,
    load: String(w.load),
    notes: w.notes,
    prof: w.prof,
    picked: true
  });
  saveCharacter();
  renderWeapons();
  closeWeaponPicker();
}

function updateWeapon(i, field, val) {
  char.weapons[i][field] = val;
  saveCharacter();
  if (field === 'load') {
    recomputeLoad();
    setText('load-v', char.load);
  }
}

function removeWeapon(i) {
  const w = char.weapons[i]; if (!w) return;
  if (typeof snapshot === 'function') snapshot();
  char.weapons.splice(i, 1); _gearEditing.clear();
  saveCharacter(); renderWeapons();
  if (typeof showToast === 'function') showToast(`${w.name || 'Weapon'} removed`, typeof undoLast === 'function' ? { label: 'Undo', fn: () => { undoLast(); renderWeapons(); } } : undefined);
}

function renderProtectionParry() {
  const armour = parseInt(char.armourProt) || 0;
  const helm = parseInt(char.helmProt) || 0;
  const baseParry = parseInt(char.parry) || 0;
  const shieldBonus = parseInt(char.shieldTotal) || 0;
  // Round 7: drawn as the mail shirt and the shield they come from
  const pv = document.getElementById('prot-v'), yv = document.getElementById('parry-v');
  if (pv) pv.innerHTML = typeof statBadge === 'function' ? statBadge('mail', armour + helm) : String(armour + helm);
  if (yv) yv.innerHTML = typeof statBadge === 'function' ? statBadge('shield', baseParry + shieldBonus) : String(baseParry + shieldBonus);

  // Opening Volleys (Core Rules p.93): when the hero is the aware target of a ranged volley,
  // the shield's Parry bonus is doubled vs ranged for that exchange.
  const ovBtn = document.getElementById('opening-volley-btn');
  const ovInfo = document.getElementById('opening-volley-info');
  if (ovBtn) {
    const on = !!char.openingVolley;
    if (ovBtn.type === 'checkbox') ovBtn.checked = on; else ovBtn.textContent = on ? '🏹 Opening Volley (aware) — ON' : '🏹 Opening Volley (aware) — off';
    if (ovInfo) {
      ovInfo.style.display = on ? 'block' : 'none';
      setText('parry-ranged-v', baseParry + shieldBonus * 2);
    }
  }

  // Helm toggle button label
  const helmBtn = document.getElementById('helm-toggle-btn');
  if (helmBtn) helmBtn.textContent = (helm > 0) ? 'Remove Helm' : 'Add Helm';

  // Dwarven hint
  const dwarfHint = document.getElementById('dwarf-load-hint');
  if (dwarfHint) dwarfHint.style.display = isDwarfCulture() ? 'block' : 'none';
  renderGearItems();
}

/** Is this adversary attack a ranged one? Their attacks are free text, so go by the name —
    the same way `_equippedWeapons` decides a hero's weapon is a bow. */
function _atkIsRanged(atk) {
  const n = String((atk && (atk.name || atk.special)) || '');
  return /bow|arrow|sling|dart|javelin|thrown|hurl|spit|quarrel|crossbow/i.test(n);
}

function toggleOpeningVolley() {
  char.openingVolley = !char.openingVolley;
  saveCharacter();
  renderProtectionParry();
}

// Shadow Test follow-through (Core Rules p.158): apply the net Shadow gain after a test.
// net = max(0, incoming − reduction). Routes through adj() so caps, the Bout/Miserable
// triggers, the solo-mode Eye-Awareness hook, and undo all apply consistently.
function applyShadowTestResult(reduction) {
  const inEl = document.getElementById('shadow-incoming');
  const incoming = Math.max(0, parseInt(inEl && inEl.value) || 0);
  const net = Math.max(0, incoming - (parseInt(reduction) || 0));
  const before = parseInt(char.shadow) || 0;
  if (net > 0) adj('shadow', net);     // adj snapshots (undo), clamps, fires EA hook, re-renders
  const applied = (parseInt(char.shadow) || 0) - before;
  const row = document.getElementById('shadow-apply-row');
  if (row) {
    row.innerHTML = `<span style="color:var(--success-text);font-weight:600">✓ Applied +${applied} Shadow</span>` +
      ` <small style="color:var(--text-muted)">(${incoming} incoming − ${reduction} reduced${applied < net ? ', capped at Max' : ''})</small>`;
  }
}

function halveForDwarf(load) {
  return isDwarfCulture() ? Math.ceil(load / 2) : load;
}

/* ---------- ARMOUR / HELM / SHIELD PICKERS ---------- */
function openArmourPicker() {
  const list = document.getElementById('armour-list');
  list.innerHTML = '';
  // Legend: the picker prints bare stat notation that means nothing to a new player.
  const legend = document.createElement('p');
  legend.className = 'hint';
  legend.style.cssText = 'text-align:left;margin:0 0 8px 0;line-height:1.45';
  legend.innerHTML = '<strong>“3d”</strong> = Protection dice: when something wounds you, you roll that many dice to shrug it off — more is better. <strong>Load</strong> = weight, which drives Fatigue. <strong>min:</strong> = the Standard of Living you need to afford it.';
  list.appendChild(legend);
  ARMOURS.forEach((a, i) => {
    const btn = document.createElement('button');
    btn.style.cssText = 'background:var(--card-bg);color:var(--ink);text-align:left;padding:10px 12px;font-size:var(--fs-sm);border:1px solid var(--border);border-radius:var(--r-sm);cursor:pointer;display:block;width:100%;line-height:1.4;';
    const dwarven = isDwarfCulture();
    const shownLoad = dwarven ? Math.ceil(a.load / 2) : a.load;
    btn.innerHTML =
      `<strong>${a.name}</strong>` +
      `<span style="float:right;color:var(--red);font-weight:600;font-size:var(--fs-xs)">${a.prot}d · Load ${shownLoad}${dwarven ? ' (½)' : ''}</span><br>` +
      `<small style="color:var(--text-muted)">${a.type}${a.min ? ' · min: ' + a.min : ''}</small>`;
    btn.onclick = () => pickArmour(i);
    list.appendChild(btn);
  });
  document.getElementById('armour-picker-overlay').classList.add('show');
}

function closeArmourPicker() {
  document.getElementById('armour-picker-overlay').classList.remove('show');
}

function pickArmour(i) {
  const a = ARMOURS[i];
  char.armourProt = a.prot;
  char.armourLoad = halveForDwarf(a.load);
  char.armourNotes = a.type;
  saveCharacter();
  render();
  closeArmourPicker();
}

async function clearArmour() {
  if (!await confirmStyled('Clear body armour?', undefined, {yes:'Remove armour', no:'Keep it'})) return;
  char.armourProt = 0; char.armourLoad = 0; char.armourNotes = '';
  saveCharacter(); render();
}

function toggleHelm() {
  const hasHelm = (parseInt(char.helmProt) || 0) > 0;
  if (hasHelm) {
    char.helmProt = 0;
    char.helmLoad = 0;
  } else {
    char.helmProt = 1;
    char.helmLoad = halveForDwarf(4);
  }
  saveCharacter();
  render();
}

function openShieldPicker() {
  const list = document.getElementById('shield-list');
  list.innerHTML = '';
  SHIELDS.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.style.cssText = 'background:var(--card-bg);color:var(--ink);text-align:left;padding:10px 12px;font-size:var(--fs-sm);border:1px solid var(--border);border-radius:var(--r-sm);cursor:pointer;display:block;width:100%;line-height:1.4;';
    btn.innerHTML =
      `<strong>${s.name}</strong>` +
      `<span style="float:right;color:var(--red);font-weight:600;font-size:var(--fs-xs)">Parry +${s.parry} · Load ${s.load}</span>` +
      (s.min ? `<br><small style="color:var(--text-muted)">min: ${s.min}</small>` : '');
    btn.onclick = () => pickShield(i);
    list.appendChild(btn);
  });
  document.getElementById('shield-picker-overlay').classList.add('show');
}

function closeShieldPicker() {
  document.getElementById('shield-picker-overlay').classList.remove('show');
}

async function pickShield(i) {
  const s = SHIELDS[i];
  // Hobbits and Dwarves cannot use great shield
  if (s.name === 'Great Shield' && (char.culture === 'Hobbits of the Shire' || isDwarfCulture())) {
    if (!await confirmStyled(`${char.culture} cannot use a Great Shield per cultural restrictions. Equip anyway?`, undefined, {yes:'Equip anyway', no:'Pick another'})) return;
  }
  char.shieldBase = s.parry;
  char.shieldTotal = s.parry;
  char.shieldLoad = s.load;
  char.shieldNotes = s.name;
  saveCharacter();
  render();
  closeShieldPicker();
}

async function clearShield() {
  if (!await confirmStyled('Clear shield?', undefined, {yes:'Remove shield', no:'Keep it'})) return;
  char.shieldBase = 0; char.shieldTotal = 0; char.shieldLoad = 0; char.shieldNotes = '';
  saveCharacter(); render();
}

/* ---------- PROTECTION ROLL ---------- */
// Pure Protection roll: Feat + protDice success dice (+ Close-fitting / Furious / Stone-Hard /
// Skin-Coat bonuses, Weary, Miserable) vs the weapon Injury TN. No DOM, no save — the caller
// (Dice tab or Chronicle foe-attack flow) renders and applies the result. Shared so both match.
function _protectionRoll(tn, protDice, ill) {
  if (protDice == null || isNaN(protDice)) protDice = parseInt(char.armourProt) || 0;
  // Beornings Furious: Wounded → Protection rolls Favoured (roll 2 Feat dice, keep better)
  const furiousFav = (char.culture === 'Beornings' && char.wounded);
  // Stone-Hard (Dwarves of Durin's Folk) — Protection rolls Favoured unless Miserable
  const stoneHardFav = hasVirtue('Stone-Hard') && !heroIsMiserable();
  // Skin-Coat (Beornings) — +1d Protection if wearing Leather armour or no armour
  const armourIsLight = (parseInt(char.armourProt) || 0) === 0 || char.armourNotes === 'Leather armour';
  const skinCoatBonus = (hasVirtue('Skin-Coat') && armourIsLight) ? 1 : 0;
  // `ill`: a foe made this roll Ill-favoured (Horrible Strength); Favoured and Ill-favoured cancel.
  const fav = (furiousFav || stoneHardFav) && !ill;
  const illNet = !!ill && !(furiousFav || stoneHardFav);
  const _feats = fav || illNet ? [rollFeatOnce(), rollFeatOnce()] : [rollFeatOnce()];
  const _fscore = r => r.special === 'rune' ? 100 : (r.special === 'eye' ? -100 : r.value);
  const feat = _feats.length === 2 ? ((_fscore(_feats[0]) >= _fscore(_feats[1])) === !illNet ? _feats[0] : _feats[1]) : _feats[0];
  const dice = [];
  // Weary applies to Protection rolls too — the condition OR Endurance ≤ Load + Fatigue, as on
  // every other roll (it read only the toggle, so a hero worn down to 0 rolled Protection fresh).
  const wearyNow = typeof heroIsWeary === 'function' ? heroIsWeary() : !!char.weary;
  for (let i = 0; i < protDice + skinCoatBonus; i++) {
    const v = Math.floor(Math.random() * 6) + 1;
    const wearied = wearyNow && v < 4;
    dice.push({ value: v, icon: v === 6, wearied });
  }
  const isAutoSuccess = feat.special === 'rune';
  const isAutoFail = feat.special === 'eye' && heroIsMiserable();
  // Close-fitting reward: +2 to Protection roll result
  const closeFittingBonus = (
    ((char.armourRewards || []).includes('Close-fitting') ? 2 : 0) +
    ((char.helmRewards || []).includes('Close-fitting') ? 2 : 0)
  );
  const total = isAutoSuccess ? null : feat.value + dice.reduce((s, d) => s + (d.wearied ? 0 : d.value), 0) + closeFittingBonus;
  let outcome;
  if (isAutoFail) outcome = 'FAIL';
  else if (isAutoSuccess) outcome = 'SUCCESS (Rune!)';
  else outcome = (total >= tn) ? 'SUCCESS' : 'FAIL';
  botRoll({ kind: 'protection', label: 'Protection', fav: fav ? 'fav' : illNet ? 'ill' : 'normal', feats: _feats.map(botFace), face: botFace(feat),
    dice: dice.map(d => d.value), weary: wearyNow, miserable: heroIsMiserable(), despair: shadowDespairActive(), bonus: closeFittingBonus,
    tn, total, icons: dice.filter(d => d.icon).length, outcome });
  return { feat, dice, total, outcome, isAutoSuccess, isAutoFail, closeFittingBonus, furiousFav, stoneHardFav, skinCoatBonus };
}
// Mark Wounded + roll & record Wound Severity (shared by the Dice tab and the foe-attack flow).
// Returns the severity result.
async function _applyWoundFromFail() {
  const second = !!char.wounded;   // Wounded already: a second Wound
  char.wounded = true;
  const r = rollWoundSeverity();
  char.injury = `${r.label} — ${r.detail}`;
  char.injuryDays = r.days;
  char.injuryKind = r.kind;         // severe (day-counted) · moderate (hours) · grievous (dying)
  char.injuryRested = false;        // has a Prolonged Rest happened since this wound?
  char.firstAidUsed = false;        // new injury → First Aid available again
  char.firstAidDone = false;
  let extra = '';
  // The Grievous result's own printed effect — "Unconscious & Dying (as if Wounded twice)" — was
  // rolled, written into the Injury field, and then applied to nothing: the hero kept full
  // Endurance and full agency. It puts you at 0 Endurance, which is what Dying means here.
  if (r.kind === 'grievous' || second) {
    char.endCur = 0; char.dying = true;
    extra = second && r.kind !== 'grievous'
      ? '\n\nYou were already Wounded: a second Wound leaves you Unconscious and Dying. Only a HEALING roll within the hour saves you.'
      : '\n\nYou are Unconscious and Dying — this counts as being Wounded twice. Only a HEALING roll within the hour saves you.';
  } else if (r.kind === 'moderate') {
    extra = '\n\nA few hours will see it closed: take a Prolonged Rest and the Wound clears itself.';
  }
  saveCharacter();
  render();
  // Every caller tells the wound in its own result line (a fight, a journey event, a hand-out), so on
  // ▶ Play or at a table a second, "Got it"-only dialog just stood in the way (UX bots, 2026-12-08).
  const onPlay = (() => { const p = document.getElementById('panel-play'); return !!(p && p.classList.contains('active')); })();
  if (!onPlay && !(typeof tableActive === 'function' && tableActive()))
    alertStyled(`<strong>${escapeHtml(r.label)}</strong><br>${escapeHtml(r.detail)}${escapeHtml(extra).replace(/\n/g, '<br>')}`, 'Wounded');
  return r;
}
async function rollProtection() {
  const tn = parseInt(document.getElementById('prot-injury-tn').value);
  let protDice = parseInt(document.getElementById('prot-dice').value);
  if (!tn) {
    await alertStyled('Fill in the <strong>Injury TN</strong> box above first — it is the <em>Injury</em> number of the weapon that just hit you, which you can read off the adversary\'s stat line (e.g. “sword 2d (5/16)” → Injury <strong>16</strong>).<br><br>Your Protection roll has to beat it to avoid a Wound.', '⚠️ Injury number needed');
    return;
  }

  const R = _protectionRoll(tn, isNaN(protDice) ? null : protDice);
  const { feat, dice, total, outcome, isAutoSuccess, isAutoFail, closeFittingBonus, furiousFav, stoneHardFav, skinCoatBonus } = R;

  // Render
  const resultEl = document.getElementById('prot-result');
  resultEl.style.display = 'block';
  const diceDiv = document.getElementById('prot-dice-display');
  diceDiv.innerHTML = '';
  const fd = document.createElement('div');
  fd.className = 'feat-die' + (feat.special === 'eye' ? ' eye' : '') + (feat.special === 'rune' ? ' rune' : '');
  fd.textContent = feat.label;
  _labelFeatDie(fd, feat.special);
  diceDiv.appendChild(fd);
  dice.forEach(d => {
    const e = document.createElement('div');
    e.className = 'success-die' + (d.icon ? ' icon' : '') + (d.wearied ? ' dim' : '');
    e.textContent = d.value;
    _labelSuccessDie(e, d.value, !!d.icon);
    diceDiv.appendChild(e);
  });
  document.getElementById('prot-total').textContent = isAutoSuccess ? '★' : (isAutoFail ? '✗' : total);

  let summary = `<strong>vs Injury ${tn}</strong> — `;
  summary += outcome.startsWith('SUCCESS')
    ? `<span class="result-tag tag-success">${outcomeWords(outcome)}</span> <strong>${ROLL_MEANING._protection[0]}</strong>`
    : `<span class="result-tag tag-fail">${outcomeWords(outcome)}</span> <strong>${ROLL_MEANING._protection[1]}</strong>`;
  if (closeFittingBonus > 0) summary += `<br><small style="color:var(--gold);font-weight:600">Close-fitting reward: +${closeFittingBonus} to result</small>`;
  if (furiousFav) summary += `<br><small style="color:var(--gold);font-weight:600">Furious (Beornings, Wounded): Favoured</small>`;
  if (stoneHardFav) summary += `<br><small style="color:var(--gold);font-weight:600">Stone-Hard (Dwarves): Favoured</small>`;
  if (skinCoatBonus) summary += `<br><small style="color:var(--gold);font-weight:600">Skin-Coat (Beornings, leather/none): +${skinCoatBonus}d</small>`;
  document.getElementById('prot-summary').innerHTML = summary;

  if (outcome === 'FAIL') {
    if (await confirmStyled('Failed Protection Roll!\n\nMark Wounded and roll Wound Severity?', undefined, {yes:'Mark Wounded', no:'Not now'})) {
      await _applyWoundFromFail();
    }
  }
}

/* ---------- WOUND SEVERITY ---------- */
/** A wound in words: "a Severe Injury, 10 days to mend" — not "Severe Injury (10)" (playtest 6, L4). */
function woundWords(r) {
  if (!r) return 'a wound';
  if (r.kind === 'severe') return `a Severe Injury, ${r.detail}`;
  if (r.kind === 'grievous') return 'a Grievous Injury — unconscious and dying';
  if (r.kind === 'moderate') return 'a Moderate Injury — it passes in a few hours';
  return String(r.label || 'a wound');
}
function rollWoundSeverity() {
  const r = Math.floor(Math.random() * 12) + 1;
  if (r === 11) return { label: 'Grievous Injury 👁', detail: 'Unconscious & Dying (as if Wounded twice)', days: 0, kind: 'grievous' };
  if (r === 12) return { label: 'Moderate Injury ᚱ', detail: 'Uncheck Wounded in a few hours', days: 0, kind: 'moderate' };
  return { label: `Severe Injury (${r})`, detail: `${r} day${r === 1 ? '' : 's'} to mend`, days: r, kind: 'severe' };
}

/* ---------- COMBAT-TAB ENCOUNTER TRACKER ---------- */
let _encResults = {};  // transient inline roll results, keyed by foe id (not persisted)
let _encShows = {};    // the same results as the foe card shows them (a pill and a sentence)
let _encWhen = {};     // the round each shown result belongs to — an older one is labelled, not passed off as new
// P5: in a cloud campaign the encounter is SHARED (Sync mirror of campaigns/{cid}/encounter);
// otherwise it's this hero's local char.encounter, exactly as before.
function encShared() { return typeof Sync !== 'undefined' && Sync.sharedEncActive && Sync.sharedEncActive(); }
// GM-locked controls (add/edit/remove foes, round, end) — everyone in local mode, loremaster in shared.
function encCanGm() { return !encShared() || (Sync.isLoremaster && Sync.isLoremaster()); }
function enc() {
  if (encShared()) return Sync.sharedEnc();
  return char.encounter || (char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter)));
}
function getFoe(id) { return enc().foes.find(f => f.id === id); }
function encEngagedFoes() { return enc().foes.filter(f => f.engaged && !f.slain); }
function ensureEncounterActive() { const e = enc(); if (!e.active) { e.active = true; e.round = 1; if (typeof tableIsGm === 'function' && tableIsGm()) tableNewFight(); } }
function encDeriveEngaged() { const e = enc(); if (e.active) { encEngageCap(); char.engagedFoes = encEngagedFoes().length; } }
/** Core Rules p.97: "player heroes can be engaged in close combat by up to three human sized
    creatures or two large creatures (such as trolls)". In a local fight (one hero) foes beyond
    that wait (`waiting`: not engaged, not attacking) and step in as engaged foes fall; ten orcs
    used to strike one hero in the same round. A troll takes a large slot (1.5 of 3). A foe that
    was disengaged by an escape (engaged false, not waiting) is never pulled back in. */
const ENGAGE_SLOTS = 3;
function _foeSlots(f) { return ((typeof foeKind === 'function' && foeKind(f) === 'troll') || /troll/i.test(String(f && f.name || ''))) ? 1.5 : 1; }
function encEngageCap() {
  const e = enc();
  if (!e || !e.active || typeof encTurnsOn !== 'function' || !encTurnsOn()) return;
  let left = ENGAGE_SLOTS;
  (e.foes || []).forEach(f => {
    if (f.slain) { f.waiting = false; return; }
    if (!f.engaged && !f.waiting) return;
    const s = _foeSlots(f);
    if (s <= left + 1e-9) { if (!f.engaged) f.acted = true; f.engaged = true; f.waiting = false; left -= s; }
    else { f.engaged = false; f.waiting = true; }
  });
}
function _newFoeId() { return 'f' + Date.now() + Math.floor(Math.random() * 1000); }
function _equippedWeapons() { return (char.weapons || []).map((w, i) => ({ ...w, idx: i, prof: _weaponProf(w) })).filter(w => (parseInt(w.dmg) || 0) > 0); }
// Equipped weapons don't always store `prof` (picked weapons historically didn't). Derive it from
// the WEAPONS catalog by name, falling back to any stored prof, then '' (custom → treated as Brawling).
function _weaponProf(w) { if (w && w.prof) return w.prof; const wp = WEAPONS.find(x => x.name === (w && w.name)); return wp ? wp.prof : ''; }

async function nextRound() {
  const e = enc();
  e.round = (parseInt(e.round) || 1) + 1;
  e.turn = 'hero'; (e.foes || []).forEach(f => { f.acted = false; });
  saveCharacter(); renderEncounter();
  await _encRoundFellPrompt(e.round);
}

/* ---------- Turns (solo / local encounter) ----------
   You act first; then every foe still standing attacks once; then the next round begins on its
   own. The round counter used to sit at "Round 1" for a whole fight unless the player found the
   small "Next round" button. A shared campaign encounter keeps its Loremaster-driven flow. */
function encTurnsOn() { return !encShared(); }
function encTurn() { const e = enc(); return encTurnsOn() ? (e.turn || 'hero') : null; }
function _encFoesToAct() { return (enc().foes || []).filter(f => !f.slain && f.engaged !== false && !f.acted); }
/** After you act: the foes' turn, if any of them are still standing. */
function _encHeroDone() {
  if (!encTurnsOn()) return;
  const e = enc();
  (e.foes || []).forEach(f => { f.acted = false; });
  e.turn = (e.foes || []).some(f => !f.slain && f.engaged !== false) ? 'foes' : 'hero';
}
/** After a foe acts: when the last one has, a new round starts with your turn. */
async function _encFoeDone(foeId) {
  if (!encTurnsOn()) return;
  const f = getFoe(foeId); if (f) f.acted = true;
  if (_encFoesToAct().length) return;
  await _encNewRound();
}
async function _encNewRound() {
  if (await _encHeroFell()) return;
  const e = enc();
  e.round = (parseInt(e.round) || 1) + 1;
  _encPierceState = {};   // a Pierce is spent on the blow just struck, not a round later (playtest 7, M4)
  encEngageCap();   // a foe that was waiting steps in where one fell
  const recovering = !heroDown() && knockBackSpend();
  e.turn = (heroDown() || recovering) ? 'foes' : 'hero'; (e.foes || []).forEach(f => { f.acted = false; });
  saveCharacter(); render(); renderEncounter();
  if (recovering) {
    const line = '<strong>You</strong> · knocked back last round — you spend this turn finding your feet';
    if (typeof encLogRoll === 'function') encLogRoll(line);
    if (typeof playNote === 'function') playNote('You were knocked back: this turn goes on finding your feet. Now the foes act.');
  }
  if (typeof showToast === 'function') showToast(heroDown() ? `Round ${e.round} — you lie senseless; the foes act` : recovering ? `Round ${e.round} — you find your feet; the foes act` : `Round ${e.round} — your turn`);
  await _encRoundFellPrompt(e.round);
}
/** The lone hero falls: the fight ends with them (the owner's ruling, 2026-11-29, after Moria's
    Battle rule — a Battle is done when you and your Band are incapacitated, Moria p.212). Before
    this a hero at 0 Endurance lay on the board while the foes struck every round, and nothing
    ended it. A local fight only; a shared table fight is the Loremaster's to end. */
async function _encHeroFell() {
  if (!encTurnsOn() || !heroDown()) return false;
  if (!(enc().foes || []).some(f => !f.slain)) return false;
  await endEncounter({ fell: true });
  return true;
}
/** "I do something else" — a turn spent on anything but an attack (a combat task, a rally…). */
async function encHeroPass() {
  if (heroDown() && enc().turn === 'hero') { _encHeroDone(); saveCharacter(); renderEncounter(); return; }
  _encHeroDone();
  const e = enc();
  if (e.turn === 'foes') {
    saveCharacter(); renderEncounter();
    if (typeof showToast === 'function') showToast('No attack from you this round. Now each foe attacks — tap the weapon on its card to roll it.');
    // Take the player to what happens next; the hero card above is now greyed out.
    const next = document.querySelector('#encounter-card .foe-card.turn-on') || document.querySelector('#encounter-card button[onclick^="allFoesAttack"]');
    if (next && next.scrollIntoView) next.scrollIntoView({ behavior: 'auto', block: 'center' });
    return;
  }
  // No foe is engaged with you (you slipped away, or they all fell back): the round simply passes.
  await _encNewRound();
}
/** The foes' turn can be cut short — they hold back, or the fight moved on. */
async function encFoesHold() { await _encNewRound(); }

/** Fell abilities are free text and cannot be automated, but they were not even surfaced: a foe
    whose ability reads "Start of round 1: all heroes gain 3 Shadow" simply never came up in an app
    that rolls Protection for you. Any ability that names a round trigger is now put in front of
    the player when that round begins — they apply it, but they are told. */
async function _encRoundFellPrompt(round) {
  const e = enc();
  // A Nameless Thing's Thing of Terror reads "At the start of the first round of the battle": it
  // missed this pattern and its 3 Shadow and Dread test went unannounced (playtest 7, M3).
  const due = (e.foes || []).filter(f => !f.slain && f.fell && /\b(start|beginning|end) of (the )?(each |every |any |first )?round\b|\bfirst round of (the )?(battle|combat|fight)\b|\beach round\b|\bevery round\b/i.test(String(f.fell)));
  if (!due.length) return;
  // An ability that names "round 1" on a foe who joined later has already missed its moment —
  // say so, rather than quoting a trigger that has silently not fired.
  const late = round > 1 && due.some(f => /\bround 1\b|\bfirst round\b/i.test(String(f.fell)));
  // On ▶ Play it is told in the story (a dialog over the battle board covered the foe you tap).
  const pp = document.getElementById('panel-play');
  if (pp && pp.classList.contains('active') && typeof playSay === 'function') {
    // A wall of text whose start scrolled out of view (play-together 2026-12-27): the board now asks
    // for the rolls these need and lists every power under "its powers". This is a short pointer.
    if (battleBoardOn()) { if (typeof renderPlay === 'function') renderPlay(); return; }
    playSay(`<strong>Round ${round}: its powers.</strong> ` + due.map(f => `${escapeHtml(f.name)} — ${escapeHtml(f.fell)}`).join(' · ') +
      ' <em>Playing alone, you decide when they apply.</em>', 'aside');
    if (typeof renderPlay === 'function') renderPlay();
    return;
  }
  await alertStyled(
    `<strong>Round ${round}</strong> — these fell abilities are in play. The app does not apply them for you:` +
    due.map(f => `<br><br><strong>${escapeHtml(f.name)}</strong><br>⚜ ${escapeHtml(f.fell)}`).join('') +
    (late ? '<br><br><em>One of these fires at the start of round 1. If that round has already passed, apply it now or decide it was missed — the app does not track it for you.</em>' : ''),
    '⚜ Fell abilities');
}
async function endEncounter(opts) {
  opts = opts || {};
  const e = enc();
  if (e.foes.length && !opts.fled && !opts.fell && !opts.won && !opts.ended && !await confirmStyled('End the encounter and clear all adversaries?', 'End Encounter', {yes:'End encounter', no:'Keep fighting'})) return;
  if (typeof _bbSayHeld === 'function') _bbSayHeld();   // a blow still waiting on its ✦ is told before the fight closes
  char.knockBack = null; window._bbLast = null;   // a knock-back's lost action belongs to this fight only
  // A whole fight used to leave no mark on the Campaign Timeline; record it before it is cleared.
  if (typeof logTimeline === 'function' && e.foes.length) {
    const slain = e.foes.filter(f => f.slain).length;
    const names = e.foes.map(f => f.name).filter(Boolean).join(', ');
    if (opts.won) offerMilestone('Survive a dangerous combat', 'Defeat a notable foe');
    logTimeline('combat', `${opts.fled ? 'Fled the fight' : opts.fell ? 'Fell in the fight' : opts.won ? 'Won the fight' : 'Fight ended'} after ${e.round || 1} round${(e.round || 1) === 1 ? '' : 's'} — ${names}${slain ? ` (${slain} slain)` : ''}.`);
  }
  if (typeof playNote === 'function' && e.foes.length && opts.fell) {
    playNote(`<strong>You fall, and the fight ends with you.</strong> ${heroDying() ? 'You are Dying: only a HEALING roll within the hour saves you.' : 'You lie senseless; unless something finishes you, you come round an hour later with 1 Endurance.'} What the foes do now is for the story — ask the Oracle: do they leave you for dead, take you captive, or strip you of your gear?`);
  } else if (typeof playNote === 'function' && e.foes.length) {
    // What ended the fight is told again as beats to read: the board, which showed it, has gone, and
    // the final blow and the Oracle's "it stays down" were counted as read and hidden (play-together
    // 2026-12-27). From the start of your last action on the board.
    if (window._bbActN != null) window._beatSeen = Math.min(window._beatSeen || 0, window._bbActN);
    const slainN = e.foes.filter(f => f.slain).length;
    playNote(`<strong>${opts.fled ? 'You got away — the fight is over' : opts.won ? 'The fight is won' : 'The fight is over'}</strong> after ${e.round || 1} round${(e.round || 1) === 1 ? '' : 's'}${slainN ? ` — ${slainN} foe${slainN === 1 ? '' : 's'} slain` : ''}. Endurance ${parseInt(char.endCur) || 0}/${parseInt(char.endMax) || 0}.`);
  }
  window._bbActN = null;
  _encFinishGroup();  // finalise the Chronicle combat group (summary) BEFORE clearing the encounter
  _encReset();
  if (typeof renderChronicle === 'function') renderChronicle();
}
function _encReset() {
  if (encShared()) { const m = Sync.sharedEnc(); m.active = false; m.round = 1; m.foes = []; }
  else char.encounter = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.encounter));
  char.engagedFoes = 0; char.flyPending = false; char.flyRound = null;
  _encResults = {}; _encShows = {};
  saveCharacter(); render(); renderEncounter();
}

// ----- bestiary / adding foes -----
function openBestiary() { renderFoeSuggest(); renderBestiaryList(); document.getElementById('bestiary-overlay').classList.add('show'); }
function renderBestiaryList() {
  const q = (document.getElementById('bestiary-filter')?.value || '').toLowerCase().trim();
  const list = document.getElementById('bestiary-list'); if (!list) return;
  let html = '<p class="hint" style="text-align:left;margin:0 0 8px 0;line-height:1.45">Each foe reads <strong>End</strong> (endurance) · <strong>Parry</strong> (how hard to hit) · <strong>Armour</strong> (their Protection dice) · <strong>Might</strong> (how monstrous). An attack like “sword 2d (5/16)” = 2 dice, Damage 5, Injury 16. Every number is editable after you add them.</p>', src = '';
  allBestiary().forEach((b, idx) => {
    if (!b.name.toLowerCase().includes(q)) return;
    if (b.source !== src) { src = b.source; html += `<div style="font-size:var(--fs-xs);font-weight:700;color:var(--text-muted);margin:8px 0 4px">${src}</div>`; }
    html += `<button onclick="addFoeFromBestiary(${idx})" class="add-row-btn" style="width:100%;text-align:left;margin-bottom:4px;background:var(--bg-deep);color:var(--ink);font-size:var(--fs-xs);display:flex;align-items:center">
      ${typeof foeSilhouette === 'function' ? foeSilhouette(b, 'bestiary-sil') : ''}<span style="flex:1;min-width:0"><strong>${escapeHtml(b.name)}</strong> — End ${b.end}, Parry ${b.parry}, Armour ${b.armour}${b.might ? `, Might ${b.might}` : ''}<br>
      <span style="color:var(--text-muted)">${b.attacks.map(a => `${escapeHtml(a.name)} ${a.dice}d (${a.dmg}/${a.inj})`).join(' · ')}</span></span></button>`;
  });
  list.innerHTML = html || '<div style="color:var(--text-faint);text-align:center;padding:10px">No match.</div>';
}
/* ---------- Pick a foe for me (2026-10-06) ----------
   Choosing the adversary was the hardest call of a solo fight. The app suggests one from what the
   story already says: the journey event that started it, the land of the hex you stand in, the
   place you came to, and how close the Eye is. Advice, not a rulebook table — you can re-roll,
   make it harder or easier, or ignore it and pick from the list. */
const FOE_POOLS = {
  bandits:  { label: 'outlaws and ruffians', t: [['Footpad', 'Highway Robber'], ['Ruffian Chief', 'Southerner Raider'], ['Southerner Champion']] },
  orcs:     { label: 'Orcs', t: [['Orc Soldier', 'Goblin Archer'], ['Orc Guard', 'Orc-chieftain'], ['Black Uruk', 'Great Orc Bodyguard']] },
  goblins:  { label: 'goblins of the deep', t: [['Goblin of Moria', 'Goblin Archer'], ['Goblin Captain', 'Orc Guard'], ['Cave-troll Slinker', 'Cave-troll']] },
  wolves:   { label: 'wolves', t: [['Wild Wolf'], ['Warg', 'Wolf-chieftain'], ['Werewolf — Hound of Sauron', 'Werewolf']] },
  spiders:  { label: 'spiders', t: [['Mirkwood Spider'], ['Great Spider'], ['Great Spider']] },
  beasts:   { label: 'a wild beast', t: [['Wild Wolf'], ['Wild Bear'], ['Werewolf']] },
  undead:   { label: 'the restless dead', t: [['Marsh-dweller', 'Forgotten Dead'], ['Ash-wraith'], ['Barrow-wight', 'The Evil in the Shadows']] },
  trolls:   { label: 'trolls', t: [[], [], ['Hill-troll', 'Stone-troll', 'Hill-troll Stalker', 'Stone-troll Robber']] },
  servants: { label: 'servants of the Enemy', t: [['Black Númenórean Spy', 'Orc Soldier'], ['Black Númenórean Sailor', 'Orc Guard', 'Udûn-orc Fanatic'], ['Black Númenórean Soldier', 'Black Uruk', 'Udûn-orc Fire-touched']] }
};
const FOE_WORDS = [
  ['wolves', /wolf|wolves|warg|hound|howl|stalking/], ['spiders', /spider|web/],
  ['undead', /dead|wight|barrow|ghost|haunt|tomb|wraith|crypt|grave|cairn|curse|spirit|corpse/], ['trolls', /troll/],
  ['orcs', /orc|goblin|uruk/], ['servants', /servants of the enemy|spy|spies|assassin|númenórean|sorcer/],
  ['bandits', /bandit|robber|ruffian|thie|outlaw|brigand|ambush/], ['beasts', /bear|beast|boar/]
];
const FOE_TERRAIN = {
  moria: { goblins: 6, orcs: 2, trolls: 1, undead: 1 }, forest: { spiders: 3, wolves: 3, orcs: 2, beasts: 1 },
  hills: { wolves: 3, orcs: 3, bandits: 1, trolls: 1 }, mountains: { orcs: 3, wolves: 2, trolls: 2, goblins: 1 },
  ruins: { undead: 3, bandits: 2, orcs: 2 }, river: { undead: 2, bandits: 2, wolves: 1 },
  road: { bandits: 4, wolves: 2, orcs: 1 }, haven: { bandits: 4, wolves: 1 }
};
const FOE_LAND = {
  free: { bandits: 2, trolls: -9 }, border: { bandits: 1, wolves: 1, trolls: -9 }, wild: { orcs: 1, wolves: 1, trolls: 1 },
  shadow: { orcs: 2, servants: 2, undead: 1 }, dark: { orcs: 3, servants: 3, trolls: 1 }
};
const TIER_NAME = ['an ordinary fight', 'a hard fight', 'a deadly fight'];
const LAND_NAME = { free: 'the Free Lands', border: 'the Border Lands', wild: 'the Wild Lands', shadow: 'the Shadow Lands', dark: 'the Dark Lands' };
/** What the story says right now, read from the journey, the place and the Eye. */
function foeContext() {
  const jr = char.journey || {}, moria = typeof isMoria === 'function' && isMoria();
  const hex = parseInt(jr.currentHex) || 0;
  // Arrived, the land is the one you stand in — the last hex of the road. It used to fall back to
  // the journey's starting region (the Barrow-downs read "the Border Lands", playtest 6, L15).
  const atHex = jr.active ? hex : (parseInt(jr.totalHexes) || hex);
  const land = String((typeof journeyRegionNow === 'function' && (jr.active || Array.isArray(jr.route)) ? journeyRegionNow(jr, atHex) : '') || jr.region || '').toLowerCase();
  const terrain = moria ? 'moria' : (typeof sceneTerrain === 'function' ? sceneTerrain() : 'road');
  const last = jr.pendingScene || (jr.active ? ((jr.events || []).filter(e => e.ev).slice(-1)[0] || {}).ev : null);
  const story = last ? [last.detail, last.name].filter(Boolean).join(' — ') : '';
  let eyeNear = false;
  if (typeof isSolo === 'function' && isSolo() && typeof huntThreshold === 'function') {
    const h = huntThreshold(char); eyeNear = h > 0 && (parseInt(char.eyeAwareness) || 0) >= h - 2;
  }
  const end = parseInt(char.endCur) || 0, endMax = parseInt(char.endMax) || 1;
  // What the player has been told and written lately: the Oracle's words and their own lines. It
  // offered an Orc Guard in a cursed crypt where the story had built up the restless dead
  // (play-together S25), because it read only the land and the journey event.
  let told = '';
  try {
    const sid = journal && journal.activeSceneId;
    told = (journal.entries || []).filter(e => !sid || e.sceneId === sid).slice(-8).map(e => e.text || '').join(' ');
    if (typeof _playFeed !== 'undefined') told += ' ' + _playFeed.slice(-8).map(f => f.text || '').join(' ');
    told = told.replace(/<[^>]+>/g, ' ');
  } catch (e) {}
  const fights = (char.timeline || []).filter(t => t.type === 'combat').length;
  return { land, terrain, story, told, eyeNear, hurt: end < endMax / 2, place: (jr.destination || '').trim(), firstFight: !fights };
}
function _foeExists(n) { return allBestiary().some(b => b.name === n); }
function _foePoolWeights(ctx) {
  const w = {};
  const add = (k, n) => { w[k] = (w[k] || 0) + n; };
  Object.entries(FOE_TERRAIN[ctx.terrain] || FOE_TERRAIN.road).forEach(([k, n]) => add(k, n));
  Object.entries(FOE_LAND[ctx.land] || {}).forEach(([k, n]) => add(k, n));
  const words = (ctx.story + ' ' + ctx.place).toLowerCase();
  FOE_WORDS.forEach(([k, re]) => { if (re.test(words)) add(k === 'orcs' && ctx.terrain === 'moria' ? 'goblins' : k, 30); });
  const told = String(ctx.told || '').toLowerCase();
  FOE_WORDS.forEach(([k, re]) => { if (re.test(told)) add(k === 'orcs' && ctx.terrain === 'moria' ? 'goblins' : k, 20); });
  Object.keys(w).forEach(k => { if (w[k] <= 0 || !FOE_POOLS[k]) delete w[k]; });
  return w;
}
/** One suggestion: {pool, tier, lead, minions, roll, why[]}. `opt.tier` forces the difficulty,
    `opt.pool` keeps the kind of foe, `opt.not` excludes one (for "Something else"). */
function suggestFoes(opt) {
  opt = opt || {};
  const ctx = foeContext();
  const w = _foePoolWeights(ctx);
  if (opt.not && Object.keys(w).length > 1) delete w[opt.not];
  let pool = opt.pool && FOE_POOLS[opt.pool] ? opt.pool : null;
  if (!pool) {
    const total = Object.values(w).reduce((a, b) => a + b, 0) || 1;
    let r = Math.random() * total; pool = Object.keys(w)[0] || 'bandits';
    for (const [k, n] of Object.entries(w)) { r -= n; if (r < 0) { pool = k; break; } }
  }
  const why = [], tierWhy = [];
  if (ctx.story) why.push(`The story: ${ctx.story}.`);
  { const hits = []; const t = String(ctx.told || '');
    FOE_WORDS.forEach(([k, re]) => { const m = t.toLowerCase().match(re); if (m && k === pool) hits.push(m[0]); });
    if (hits.length && !ctx.story) why.push(`Your story so far speaks of ${hits.map(h => `“${h}”`).join(', ')}.`); }
  if (LAND_NAME[ctx.land]) why.push(`You are in ${LAND_NAME[ctx.land]}.`);
  let tier = 0;
  if (opt.tier !== undefined) tier = opt.tier;
  else {
    if (/dire|confrontation|chief|captain|champion/i.test(ctx.story)) tier++;
    if (ctx.land === 'shadow' || ctx.land === 'dark' || ctx.terrain === 'moria') tier++;
    if (ctx.eyeNear) { tier++; tierWhy.push('The Eye is close to finding you.'); }
    if (ctx.hurt) { tier--; tierWhy.push('hurt'); }
  }
  tier = Math.max(0, Math.min(2, tier));
  // The reasons for how hard a fight is belong only to a fight that was sized by them: the Moria
  // Orc-Band table ignores them, and a still-deadly fight is not "something you can survive".
  const _tierReasons = t => tierWhy.map(x => x !== 'hurt' ? x : t < 2
    ? 'You are hurt, so something you can survive.' : 'You are hurt, and this is still deadly — think about avoiding it.');
  // Moria has its own rule for this: the Random Orc-Band table (a leader on the Feat die, one
  // member per Success die). Use it whenever the suggestion is Orcs or goblins there; Easier /
  // Harder (an explicit tier) fall back to single foes from the bestiary.
  if (typeof isMoria === 'function' && isMoria() && (pool === 'orcs' || pool === 'goblins') && opt.tier === undefined && typeof rollOrcBandData === 'function') {
    const band = rollOrcBandData();
    const names = orcBandNames(band).map(n => { const e = _orcBandEntry(n); return e ? e.name : n; });
    why.push(`Rolled on the Moria Orc-Band table (one Success die per hero: ${band.n}).`);
    if (band.surprise) why.push('They are distracted — you can take them by surprise.');
    const bt = /troll|great orc/i.test(names[0]) ? 2 : 1;
    if (ctx.hurt) why.push(bt < 2 ? 'You are hurt; the band is rolled as the table gives it, so think twice.' : 'You are hurt, and this band is deadly — think about avoiding it.');
    const battle = names.length > 4 && typeof missionAllies === 'function' && missionAllies().length > 0;
    if (battle) why.push('A band this size is a lot for one hero. With your Band beside you, you can fight it as a Battle instead.');
    return { pool, tier: bt, lead: names[0], minions: names.slice(1), roll: band.n, why, ctx, band, battle };
  }
  const P = FOE_POOLS[pool], names = t => (P.t[t] || []).filter(_foeExists);
  while (tier < 2 && !names(tier).length) tier++;           // trolls are never an ordinary fight
  while (tier > 0 && !names(tier).length) tier--;
  const list = names(tier);
  const lead = list[Math.floor(Math.random() * list.length)] || 'Orc Soldier';
  const roll = Math.floor(Math.random() * 6) + 1;           // how many: a Success die
  const weak = names(0);
  let minions = [];
  if (opt.alone) minions = [];
  else if (tier === 0) minions = Array(roll >= 6 ? 2 : roll >= 4 ? 1 : 0).fill(lead);
  else if (weak.length && roll >= (tier === 1 ? 5 : 6)) minions = [weak[0]];
  why.push(..._tierReasons(tier));
  // A first fight is a lesson, not a wall: two Highway Robbers took a fresh Hobbit from 20 Endurance
  // to 0 in two rounds (play-together P5). Say so before the fight, and point at Easier.
  if (ctx.firstFight && (tier > 0 || minions.length)) why.push(`Your first fight: one hero against ${minions.length ? 'more than one foe' : TIER_NAME[tier]} can go badly fast. Tap Easier for ${tier > 0 ? 'a gentler foe' : 'just one'}.`);
  if (pool === 'trolls') why.push('Trolls are deadly — think about hiding, fleeing or outwitting it before you fight.');
  return { pool, tier, lead, minions, roll, why, ctx };
}
function _foeSugCount(sg) {
  const names = [sg.lead, ...sg.minions], c = {};
  names.forEach(n => { c[n] = (c[n] || 0) + 1; });
  return Object.entries(c).map(([n, k]) => `${k > 1 ? k + ' × ' : ''}${n}`).join(' and ');
}
function renderFoeSuggest(opt) {
  const host = document.getElementById('foe-suggest'); if (!host) return;
  const sg = window._foeSug = suggestFoes(opt);
  const all = allBestiary(), b = all.find(x => x.name === sg.lead);
  host.innerHTML = `<div class="foe-sug">
    <div class="foe-sug-h">Suggested for you</div>
    <div class="foe-sug-main">${b && typeof foeSilhouette === 'function' ? foeSilhouette(b, 'foe-sug-sil') : ''}
      <div><strong class="foe-sug-names">${escapeHtml(_foeSugCount(sg))}</strong>
      <small>${sg.band ? 'a Moria Orc-Band' : escapeHtml(FOE_POOLS[sg.pool].label)} · ${TIER_NAME[sg.tier]}${b ? ` · Endurance ${b.end}, Parry ${b.parry}` : ''}</small></div></div>
    ${sg.why.length ? `<p class="foe-sug-why">${sg.why.map(escapeHtml).join(' ')}</p>` : ''}
    <button type="button" class="btn btn-block" data-bot="foe-fight" data-bot-tier="${sg.tier}" onclick="fightSuggested()">Fight ${sg.minions.length ? 'them' : 'it'}</button>
    ${sg.battle ? `<button type="button" class="btn btn-secondary btn-block" onclick="document.getElementById('bestiary-overlay').classList.remove('show');prepBandBattle(window._foeSug.band, 'suggest')">Fight it as a Battle, with your Band</button>` : ''}
    <div class="foe-sug-row">
      <button type="button" class="btn btn-secondary" onclick="renderFoeSuggest({not:window._foeSug.pool})">Something else</button>
      <button type="button" class="btn btn-secondary" data-bot="foe-easier" onclick="renderFoeSuggest(window._foeSug.tier === 0 ? {pool:window._foeSug.pool,tier:0,alone:true} : {pool:window._foeSug.pool,tier:window._foeSug.tier-1})"${sg.tier === 0 && !sg.minions.length ? ' hidden' : ''}>Easier</button>
      <button type="button" class="btn btn-secondary" onclick="renderFoeSuggest({pool:window._foeSug.pool,tier:window._foeSug.tier+1})"${sg.tier === 2 ? ' hidden' : ''}>Harder</button>
    </div>
    <div class="foe-sug-or">Or choose any foe yourself:</div></div>`;
}
/** Bring the suggested foes into the fight, through the same path as picking them by hand. */
function fightSuggested() {
  const sg = window._foeSug; if (!sg) return;
  const all = allBestiary();
  const fromPlay = window._playFightPending; window._playFightPending = false;
  if (sg.band) addOrcBandFoes(sg.band);
  else [sg.lead, ...sg.minions].forEach(n => { const i = all.findIndex(b => b.name === n); if (i >= 0) _pushFoe(all[i]); });
  encDeriveEngaged(); _encEnsureGroup(); saveCharacter(); renderEncounter();
  document.getElementById('bestiary-overlay').classList.remove('show');
  if (fromPlay) {
    if (typeof playNote === 'function') playNote(`<strong>${escapeHtml(_foeSugCount(sg))}</strong> attack${sg.minions.length ? '' : 's'}.`);
    if (typeof _goTab === 'function') _goTab(typeof _playFightable === 'function' && _playFightable() ? 'play' : 'combat');
  }
  _encRoundFellPrompt(enc().round || 1);
}
/* Round 8: the empty fight offers the common foes as one-tap picks, each with its silhouette. */
const QUICK_FOES = ['Orc Soldier', 'Goblin Archer', 'Warg', 'Hill-troll', 'Great Spider', 'Barrow-wight'];
function _quickFoesHtml() {
  const all = allBestiary();
  const picks = QUICK_FOES.map(n => ({ n, i: all.findIndex(b => b.name === n) })).filter(x => x.i >= 0);
  if (!picks.length) return '';
  return `<div class="quick-foes-h">Or start with a common foe</div><div class="quick-foes">${picks.map(x =>
    `<button type="button" class="quick-foe" onclick="addFoeFromBestiary(${x.i})">${typeof foeSilhouette === 'function' ? foeSilhouette(all[x.i], 'qf-sil') : ''}<span>${escapeHtml(x.n)}</span></button>`).join('')}</div>`;
}
function _pushFoe(b) {
  // A won fight left behind (every foe slain) is not the start of the next one: it used to open at
  // the old round with the dead still on the board. Clear it quietly first.
  if (encTurnsOn()) { const e0 = enc(); if ((e0.foes || []).length && e0.foes.every(f => f.slain)) _encReset(); }
  ensureEncounterActive();
  enc().foes.push({
    id: _newFoeId(), name: b.name, source: b.source,
    endMax: b.end, endCur: b.end, might: b.might, hateMax: b.hate, hateCur: b.hate,
    parry: b.parry, armour: b.armour, atkTN: b.atkTN, attributeLevel: b.attributeLevel != null ? b.attributeLevel : null,
    attacks: JSON.parse(JSON.stringify(b.attacks)), fell: b.fell,
    engaged: true, wounded: false, slain: false
  });
}
function addFoeFromBestiary(idx) {
  const b = allBestiary()[idx]; if (!b) return;
  _pushFoe(b);
  encDeriveEngaged(); _encEnsureGroup(); saveCharacter(); renderEncounter();
  document.getElementById('bestiary-overlay').classList.remove('show');
  // Picked from ▶ Play's "Something attacks!": take the hero to where the fight is run.
  if (window._playFightPending) {
    window._playFightPending = false;
    if (typeof playNote === 'function') playNote(`${/^[AEIOU]/i.test(b.name) ? 'An' : 'A'} <strong>${escapeHtml(b.name)}</strong> attacks.`);
    if (typeof _goTab === 'function') _goTab(typeof _playFightable === 'function' && _playFightable() ? 'play' : 'combat');
  }
  _encRoundFellPrompt(enc().round || 1);
}
/* ---------- NAMELESS THING GENERATOR (the appendix's Tables 6–8, as printed) ---------- */
// Table 6, by Feat die: [Attribute Level = Hate, Armour dice, Endurance, Might, Combat Proficiency, # of Fell abilities]
const NAMELESS_CHAR = {
  eye: [12, 5, 120, 3, 4, 5], 1: [11, 4, 110, 3, 3, 4], 2: [11, 4, 110, 3, 3, 4], 3: [10, 4, 100, 3, 3, 4], 4: [10, 4, 100, 3, 3, 4],
  5: [9, 3, 90, 2, 3, 3], 6: [9, 3, 90, 2, 3, 3], 7: [8, 3, 80, 2, 3, 3], 8: [8, 3, 80, 2, 3, 3], 9: [7, 3, 70, 2, 3, 2], 10: [7, 3, 70, 2, 3, 2],
  rune: [6, 2, 60, 2, 2, 2]
};
// Table 7, by Success die (rolled twice: primary and secondary attack). Damage is the Attribute Level, less `dmgOff`.
const NAMELESS_ATTACKS = {
  1: ['Crush (hooves, paws)', 0, 12, 'Break Shield'], 2: ['Crush (hooves, paws)', 0, 12, 'Break Shield'],
  3: ['Bite (bite, beak)', 2, 14, 'Pierce'], 4: ['Bite (bite, beak)', 2, 14, 'Pierce'],
  5: ['Rend (fangs, claws)', 2, 16, 'Seize'], 6: ['Rend (fangs, claws)', 2, 16, 'Seize']
};
// Table 8, by Feat die.
const NAMELESS_FELL = {
  eye: ['Thing of Terror', 'At the start of the first round of the battle all Player-heroes in sight of one or more creatures with this ability gain 3 Shadow points (Dread). Those who fail their Shadow test are daunted and cannot spend Hope for the rest of the fight.'],
  1: ['Deadly Wound', 'Wounded targets make an Ill-favoured Feat die roll to determine the severity of the injury.'],
  2: ['Denizen of the Dark', 'All rolls are Favoured while in darkness.'],
  3: ['Great Leap', 'Spend 1 Hate to attack any Player-hero, in any combat stance, including Rearward.'],
  4: ['Horrible Strength', "If the creature hits and causes a Piercing Blow, spend 1 Hate to make the target's Protection roll Ill-favoured."],
  5: ['Poison', 'If an attack results in a Wound, the target is also poisoned.'],
  6: ['Heartless', 'The creature is not affected by the Intimidate Foe combat task, unless a Magical success is obtained.'],
  7: ['Thick Hide', 'Spend 1 Hate point to gain (2d) on a Protection roll.'],
  8: ['Strike Fear', 'Spend 1 Hate to make all Player-heroes in sight gain a number of Shadow points (Dread) equal to the Might rating of the creature. Those who fail their Shadow test are daunted and cannot spend Hope for the rest of the fight.'],
  9: ['Snake-like Speed', 'When targeted by an attack, spend 1 Hate to make the attack roll Ill-favoured.'],
  10: ['Foul Reek', 'Spend 1 Hate point to cause all combatants engaged with the thing to lose (1d) on all rolls for the round.'],
  rune: ['Fear of Fire', 'The thing loses 1 Hate at the start of each round it is engaged in close combat with an adversary wielding a torch or other sort of burning item.']
};
const NAMELESS_PARRY = [
  { v: 0, label: 'Slow and bulky — no Parry modifier' },
  { v: 1, label: 'Quick — Parry +1' },
  { v: 2, label: 'Nimble — Parry +2' },
  { v: 3, label: 'Deftly avoids every blow — Parry +3' }
];
function _ntFeat() { const r = Math.floor(Math.random() * 12) + 1; return r === 11 ? 'eye' : r === 12 ? 'rune' : r; }
function _ntFeatLabel(k) { return k === 'eye' ? '👁' : k === 'rune' ? 'ᚱ' : String(k); }
/** Roll a Nameless Thing on Tables 6–8. `parryMod` is the Loremaster's choice (the book gives +1 to +3
    for a creature that dodges, none for a slow and bulky one). A Fell ability rolled twice is rolled
    again: a creature cannot have the same ability twice (the app's reading — the table does not say). */
function rollNamelessThingData(parryMod) {
  const ck = _ntFeat();
  const [al, arm, end, might, prof, nFell] = NAMELESS_CHAR[ck];
  const atk = [1, 2].map(() => Math.floor(Math.random() * 6) + 1);
  const fell = []; const fellRolls = [];
  for (let guard = 0; fell.length < nFell && guard < 200; guard++) {
    const k = _ntFeat(); if (fell.some(f => f.key === k)) continue;
    fell.push({ key: k, name: NAMELESS_FELL[k][0], desc: NAMELESS_FELL[k][1] }); fellRolls.push(_ntFeatLabel(k));
  }
  const pm = parseInt(parryMod) || 0;
  const attacks = atk.map((d, i) => { const [name, off, inj, special] = NAMELESS_ATTACKS[d];
    return { name: name + (i === 0 ? '' : ' (secondary)'), dice: prof, dmg: al - off, inj, special }; });
  return {
    rolls: { characteristics: _ntFeatLabel(ck), attacks: atk, fell: fellRolls },
    foe: { name: 'Nameless Thing', source: 'Nameless Thing (Tables 6–8)', end, might, hate: al, parry: pm, armour: arm,
      atkTN: 10 + al, attributeLevel: al, attacks, fell: fell.map(f => f.name + ': ' + f.desc).join(' · ') },
    al, fell
  };
}
function namelessThingHtml(t) {
  const f = t.foe;
  return `<strong>${escapeHtml(f.name)}</strong> — Attribute Level ${t.al} · Endurance ${f.end} · Might ${f.might} · Hate ${f.hate} · Parry ${f.parry ? '+' + f.parry : '0'} · Armour ${f.armour}d<br>`
    + f.attacks.map(a => `• ${escapeHtml(a.name)} — ${a.dice} dice, Damage ${a.dmg}, Injury ${a.inj}, ${escapeHtml(a.special)}`).join('<br>')
    + '<br>' + t.fell.map(x => `<strong>${escapeHtml(x.name)}:</strong> ${escapeHtml(x.desc)}`).join('<br>');
}
async function _askNamelessParry() {
  const v = await showModal({ title: 'How does it move?', message: 'A Nameless Thing that deftly avoids its enemies’ attacks gets a Parry bonus; a slow, bulky one does not.',
    buttons: NAMELESS_PARRY.map(p => ({ label: p.label, value: String(p.v) })) });
  return v == null ? null : parseInt(v) || 0;
}
/** From the Add Adversary sheet: ask how it moves, roll it, put it into the Encounter. */
async function addNamelessThing() {
  document.getElementById('bestiary-overlay').classList.remove('show');
  const pm = await _askNamelessParry(); if (pm == null) return;
  const t = rollNamelessThingData(pm);
  _pushFoe(t.foe);
  encDeriveEngaged(); _encEnsureGroup(); saveCharacter(); renderEncounter();
  if (typeof logOracleRoll === 'function') logOracleRoll('Nameless Thing', `${t.foe.end} Endurance, ${t.fell.map(x => x.name).join(', ')}`);
  if (window._playFightPending) {
    window._playFightPending = false;
    if (typeof playNote === 'function') playNote('A <strong>Nameless Thing</strong> attacks: ' + escapeHtml(t.fell.map(x => x.name).join(', ')) + '.');
    if (typeof _goTab === 'function') _goTab(typeof _playFightable === 'function' && _playFightable() ? 'play' : 'combat');
  }
  _encRoundFellPrompt(enc().round || 1);
}
/** The Oracle card: roll it and show it, then offer the Encounter. */
function rollNamelessThing() {
  const pm = parseInt((document.getElementById('nameless-parry') || {}).value) || 0;
  const t = rollNamelessThingData(pm);
  window._lastNameless = t;
  const el = document.getElementById('nameless-result'); if (!el) return t;
  el.style.display = 'block';
  el.innerHTML = namelessThingHtml(t)
    + `<br><button class="add-row-btn" style="width:100%;margin-top:8px;font-size:var(--fs-xs)" onclick="namelessToEncounter()">⚔️ Put it into the Encounter</button>`;
  if (typeof logOracleRoll === 'function') logOracleRoll('Nameless Thing', `${t.foe.end} Endurance, ${t.fell.map(x => x.name).join(', ')}`);
  return t;
}
function namelessToEncounter() {
  const t = window._lastNameless; if (!t) return;
  _pushFoe(t.foe);
  encDeriveEngaged(); _encEnsureGroup(); saveCharacter(); renderEncounter();
  window._lastNameless = null;
  const el = document.getElementById('nameless-result'); if (el) el.querySelector('button')?.remove();
  if (typeof _goTab === 'function') _goTab(typeof _playFightable === 'function' && _playFightable() ? 'play' : 'combat');
}

function addCustomFoe() {
  ensureEncounterActive();
  const f = { id: _newFoeId(), name: 'New foe', source: 'Custom', endMax: 12, endCur: 12, might: 0, hateMax: 2, hateCur: 2, parry: 3, armour: 1, atkTN: 14, attacks: [{ name: 'Attack', dice: 2, dmg: 4, inj: 14, special: '' }], fell: '', engaged: true, wounded: false, slain: false, _edit: true };
  enc().foes.push(f);
  encDeriveEngaged(); saveCharacter(); renderEncounter();
  document.getElementById('bestiary-overlay').classList.remove('show');
  if (window._playFightPending) { window._playFightPending = false; if (typeof _goTab === 'function') _goTab(typeof _playFightable === 'function' && _playFightable() ? 'play' : 'combat'); }
  _encRoundFellPrompt(enc().round || 1);
}
function removeFoe(id) { const e = enc(); e.foes = e.foes.filter(f => f.id !== id); delete _encResults[id]; delete _encShows[id]; encDeriveEngaged(); saveCharacter(); renderEncounter(); }
function adjFoe(id, field, delta) {
  const f = getFoe(id); if (!f) return;
  const max = field === 'endCur' ? f.endMax : (field === 'hateCur' ? f.hateMax : 999);
  f[field] = Math.max(0, Math.min(max, (parseInt(f[field]) || 0) + delta));
  if (field === 'endCur') { if (f.endCur === 0) { f.slain = true; f.engaged = false; } else if (f.slain) f.slain = false; }
  encDeriveEngaged(); saveCharacter(); renderEncounter();
}
function setFoeField(id, field, val) {
  const f = getFoe(id); if (!f) return;
  if (field === 'name' || field === 'fell') f[field] = val;
  else { f[field] = Math.max(0, parseInt(val) || 0); if (field === 'endMax' && f.endCur > f.endMax) f.endCur = f.endMax; }
  saveCharacter(); renderEncounter();
}
function toggleFoeEdit(id) { const f = getFoe(id); if (!f) return; f._edit = !f._edit; renderEncounter(); }
function addFoeAttack(id) { const f = getFoe(id); if (!f) return; (f.attacks = f.attacks || []).push({ name: 'Attack', dice: 2, dmg: 4, inj: 14, special: '' }); saveCharacter(); renderEncounter(); }
function delFoeAttack(id, i) { const f = getFoe(id); if (!f) return; f.attacks.splice(i, 1); saveCharacter(); renderEncounter(); }
function setFoeAttack(id, i, field, val) { const f = getFoe(id); if (!f || !f.attacks[i]) return; if (field === 'name' || field === 'special') f.attacks[i][field] = val; else f.attacks[i][field] = Math.max(0, parseInt(val) || 0); saveCharacter(); renderEncounter(); }

// ----- encounter advanced-roll state + weapon -----
function setEncWeapon(idx) { enc().weaponIdx = parseInt(idx) || 0; saveCharacter(); renderEncounter(); }
function toggleEncAdv() { enc().adv.open = !enc().adv.open; saveCharacter(); renderEncounter(); }
function setEncAdv(field, val) {
  const a = enc().adv;
  if (field === 'fav') a.fav = val;
  else if (field === 'extra') a.extra = parseInt(val) || 0;
  else a[field] = !a[field];
  saveCharacter(); renderEncounter();
}

// ----- Chronicle combat group (folds an encounter's log lines under one collapsible heading) -----
function _encGroupTitle() {
  const names = [...new Set((enc().foes || []).map(f => f.name))];
  return names.length ? '⚔️ Combat vs ' + names.join(', ') : '⚔️ Combat';
}
function _activeCombatGroup() { return (journal.combatGroups || []).find(g => g.id === journal.activeCombatId) || null; }
// Open (or refresh) the combat group so subsequent journal blocks carry its combatId. Solo only.
function _encEnsureGroup() {
  if (typeof isSolo === 'function' && !isSolo()) return;
  if (!journal) return;
  if (journal.activeCombatId && _activeCombatGroup()) { const g = _activeCombatGroup(); if (g && !g.renamed) g.title = _encGroupTitle(); saveJournal(); return; }
  const sc = ensureActiveScene();
  const id = 'cg' + Date.now() + Math.floor(Math.random() * 1000);
  journal.combatGroups = journal.combatGroups || [];
  journal.combatGroups.push({
    id, sceneId: sc.id, title: _encGroupTitle(), renamed: false, collapsed: true, ongoing: true,
    startSnap: { end: parseInt(char.endCur) || 0, hope: parseInt(char.hopeCur) || 0, shadow: (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0) },
    summary: ''
  });
  journal.activeCombatId = id;
  saveJournal();
}
// Finalise the open group: compute the one-line summary, mark not-ongoing, release the id.
function _encFinishGroup() {
  if (!journal || !journal.activeCombatId) return;
  const g = _activeCombatGroup();
  if (g) {
    const e = enc(); const foes = e.foes || [];
    const slain = foes.filter(f => f.slain).length;
    const endLost = (g.startSnap.end || 0) - (parseInt(char.endCur) || 0);
    const hopeD = (parseInt(char.hopeCur) || 0) - (g.startSnap.hope || 0);
    const shadowD = ((parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0)) - (g.startSnap.shadow || 0);
    const parts = [`${foes.length} foe${foes.length !== 1 ? 's' : ''}${slain ? ` · ${slain} slain` : ''}`, `${e.round} round${e.round !== 1 ? 's' : ''}`];
    if (endLost > 0) parts.push(`−${endLost} End`);
    if (char.wounded) parts.push('Wounded');
    if (hopeD) parts.push(`${hopeD > 0 ? '+' : ''}${hopeD} Hope`);
    if (shadowD > 0) parts.push(`+${shadowD} Shadow`);
    g.summary = parts.join(' · ');
    g.ongoing = false;
  }
  journal.activeCombatId = null;
  saveJournal();
}
async function renameCombatGroup(id) {
  const g = (journal.combatGroups || []).find(x => x.id === id); if (!g) return;
  const t = await promptStyled('Name this combat:', g.title || '', 'Rename Combat');
  if (t === null) return;
  g.title = t.trim() || g.title; g.renamed = true; saveJournal(); renderChronicleTimeline();
}

// ----- logging -----
function encLogRoll(plain) {
  // Plain text, entities decoded: "Balin&#39;s Axe" used to be stored in the history, the Journal and the feed.
  const clean = typeof _playPlainText === 'function' ? _playPlainText(plain) : String(plain).replace(/<[^>]+>/g, '');
  history.unshift({ at: Date.now(), label: '⚔️ Combat', total: '', outcome: clean, tn: '', icons: 0, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
  if (history.length > ROLL_KEEP) history.length = ROLL_KEEP;
  saveHistory(); renderHistory();
  _encEnsureGroup();  // open/refresh the group BEFORE logging so the block carries its combatId
  if (typeof journalAuto === 'function') journalAuto('dice', 'roll', clean);
  if (typeof tablePostLine === 'function') tablePostLine(clean);   // group play: the fight shows in the table feed
}
/** Per-foe Pierce offer from the last attack: { feat, icons, bonus, prof, weaponIdx }. */
let _encPierceState = {};

function _encStash(foeId, lineHtml, note, show) {
  const noteStr = note && note.length ? ` <span style="color:var(--text-faint)">[${note.join(' · ')}]</span>` : '';
  _encResults[foeId] = lineHtml + noteStr;          // the log line (history, Chronicle, table feed)
  _encShows[foeId] = show || null;                  // what the foe card shows: a pill and a sentence
  _encWhen[foeId] = parseInt(enc().round) || 1;
}

// ----- foe Protection roll (Feat + foe Armour dice vs weapon Injury) -----
/* ---------- A foe's Fell abilities, played (owner's choice 2026-12-26) ----------
   In solo no Loremaster is there to use them, so the common triggered ones play themselves, each
   from the ability's own text in the bestiary, with a line saying what happened. A foe spends Hate
   (or Resolve) only while it has some to spare (it keeps 1), except where the text needs no Hate.
   A table fight is the Loremaster's, so none of this runs there. */
function _fellOn() { return !(typeof encShared === 'function' && encShared()); }
function _foeAbility(f, name) {
  try { return (foeTraits(f.fell || '').abilities || []).find(a => String(a.name).toLowerCase().startsWith(name.toLowerCase())) || null; } catch (e) { return null; }
}
function _foeSpendHate(f, keep) { const h = parseInt(f.hateCur) || 0; if (h > (keep || 0)) { f.hateCur = h - 1; return true; } return false; }
/** "Hatred (Dwarves)": all the creature's rolls against that people are Favoured. */
function _foeHates(f) {
  const c = String(char.culture || '');
  const peoples = { Dwarves: /^Dwarves/, Hobbits: /^Hobbits/, Elves: /Elves/, 'Dúnedain': /^Rangers/, Rohirrim: /Rohirrim|Riders/ };
  const a = (foeTraits(f.fell || '').abilities || []).find(x => /^Hatred/i.test(x.name) && Object.keys(peoples).some(k => x.name.includes(k) && peoples[k].test(c)));
  return a ? a.name : null;
}
function _foeProtectionRoll(foe, tn) {
  let dice = Math.max(0, parseInt(foe.armour) || 0);
  // Thick Armour / Thick Hide: "Spend 1 Hate to gain (+2d) on a Protection roll."
  const thick = _fellOn() && (_foeAbility(foe, 'Thick Armour') || _foeAbility(foe, 'Thick Hide'));
  if (thick && _foeSpendHate(foe, 0)) { dice += 2; foe._fellSaid = `${thick.name}: it spends 1 Hate for +2 dice on its Protection roll.`; }
  const feat = rollFeatOnce();
  let sum = 0, icons = 0;
  const _botDice = [];
  for (let i = 0; i < dice; i++) { const v = Math.floor(Math.random() * 6) + 1; _botDice.push(v); if (v === 6) icons++; sum += v; }
  // An adversary's Feat die: the Eye is its best result (automatic success), the Rune counts 0.
  const isAutoSuccess = feat.special === 'eye';
  const featVal = feat.special === 'rune' ? 0 : (feat.special === 'greyWizard' ? 1 : feat.value);
  const total = isAutoSuccess ? null : featVal + sum;
  const outcome = isAutoSuccess ? 'SUCCESS (Eye)' : (total >= tn ? 'SUCCESS' : 'FAIL');
  botRoll({ kind: 'foe-protection', label: (foe.name || 'Foe') + ' Protection', fav: 'normal', feats: [botFace(feat)], face: botFace(feat),
    dice: _botDice, weary: false, tn, total, icons, outcome });
  return { total, outcome, isAutoSuccess, isAutoFail: false, icons };
}

// ----- HERO attacks a foe -----
async function heroAttackFoe(foeId, opts) {
  const f = getFoe(foeId); if (!f || f.slain) return;
  if (heroDown()) return _downRefusal('attack');
  let wpns = _equippedWeapons();
  // The battle board says "Tap a foe to strike with bare hands" when nothing is equipped — so a
  // tap there fights unarmed (the catalog's Unarmed: Brawling, Damage 1, no Piercing Blow),
  // rather than refusing and sending the player off Play to the Gear tab.
  if (!wpns.length && opts && opts.bare) { const u = WEAPONS.find(x => x.name === 'Unarmed'); if (u) wpns = [{ ...u, idx: -1 }]; }
  if (!wpns.length) return requireStep('You have nothing to fight with — no weapon is equipped.<br><br>Open <strong>War Gear</strong> on Hero → Gear and tap <strong>+ Pick Weapon</strong>. Unarmed is a valid choice too, if you meant it.', 'gear', 'war-gear-card', '⚠️ No weapon equipped');
  const e = enc();
  const w = wpns[Math.min(e.weaponIdx || 0, wpns.length - 1)];
  const prof = w.prof;
  // Brawling (derived) and custom weapons with no known proficiency both use the Brawling rating.
  const profRating = (!prof || prof === 'Brawling') ? getBrawlingRating() : (parseInt((char.profs || {})[prof]) || 0);
  const a = e.adv;
  let dice = profRating, note = [];
  const isRanged = prof === 'Bows' || /bow/i.test(w.name);
  // Core Rules pp.96–97: Forward, Open and Defensive are close-combat stances; "the Rearward stance
  // is the only one which allows a Player-hero to make Ranged attacks after the opening volleys"
  // (Strider Mode's Skirmish is its solo ranged stance). The board used to let a bow shoot from any.
  if (isRanged && char.stance !== 'rearward' && char.stance !== 'skirmish') {
    const stName = (char.stance || 'open').replace(/^./, m => m.toUpperCase());
    const ok = await confirmStyled(
      `<strong>${escapeHtml(w.name)}</strong> is a ranged weapon. Once the lines have met, only the <strong>Rearward</strong> stance lets a hero shoot — <strong>${escapeHtml(stName)}</strong> is a close-combat stance.<br><br>Fall back to <strong>Rearward</strong> stance, or attack with a close-combat weapon instead.`,
      '⚠️ No shooting from here', { yes: 'Switch to Rearward stance', no: 'Stay here' });
    if (ok) { char.stance = 'rearward'; saveCharacter(); render(); if (typeof renderEncounter === 'function') renderEncounter(); }
    return;
  }
  if (char.stance === 'forward') { dice += 1; note.push('Fwd +1d'); }
  else if (char.stance === 'defensive') { const foes = encEngagedFoes().length; dice = Math.max(0, dice - foes); if (foes) note.push(`Def −${foes}d`); }
  // RAW: from Rearward (and Strider's Skirmish) a melee weapon cannot attack at all. This used to
  // print the note and then roll at full effect — the app said no and did it anyway. It now blocks
  // and offers the way out, because a refusal with no route is the same as a dead button.
  else if ((char.stance === 'rearward' || char.stance === 'skirmish') && !isRanged) {
    const stanceName = char.stance === 'rearward' ? 'Rearward' : 'Skirmish';
    const ok = await confirmStyled(
      `<strong>${escapeHtml(w.name)}</strong> is a melee weapon, and from <strong>${stanceName}</strong> stance melee weapons cannot attack at all — you are too far back to reach the foe.<br><br>` +
      'Your options: attack with a <strong>ranged</strong> weapon instead, or step into a closer stance.<br><br>Switch to <strong>Open</strong> stance now?',
      `⚠️ Cannot attack from ${stanceName}`, {yes:'Switch to Open stance', no:'Stay here'});
    if (ok) { char.stance = 'open'; saveCharacter(); render(); }
    return;
  }
  else if (char.stance === 'skirmish') { dice = Math.max(0, dice - 1); note.push('Skirmish −1d'); }
  let hopeSpent = false;
  if (a.hope && (parseInt(char.hopeCur) || 0) > 0) { dice += 1; note.push('Hope +1d'); hopeSpent = true; }
  // Hope is spent before any roll (Core Rules, Action Resolution), attacks included: the board and
  // the table rolled at once, so an attack could take Hope only under All the numbers (playtest 6, M4).
  else { const hn = await attackHope(w.name); if (hn) { dice += hn; note.push(`Hope +${hn}d`); } }
  dice = Math.max(0, dice + (parseInt(a.extra) || 0));
  // The foe's Fell abilities against your attack: "Snake-like Speed — when targeted, spend 1 Hate to
  // make the attack Ill-favoured"; "Wind-like Speed — all attack rolls against the creature are Ill-favoured".
  let atkFav = a.fav || 'normal'; const fellSaid = [];
  const makeIll = () => { atkFav = atkFav === 'fav' ? 'normal' : 'ill'; };
  if (_fellOn()) {
    if (_foeAbility(f, 'Wind-like Speed')) { makeIll(); fellSaid.push(`Wind-like Speed: the ${escapeHtml(f.name)} is too quick — your attack is Ill-favoured.`); }
    else if (_foeAbility(f, 'Snake-like Speed') && _foeSpendHate(f, 1)) { makeIll(); fellSaid.push(`Snake-like Speed: the ${escapeHtml(f.name)} twists aside — your attack is Ill-favoured (it spends 1 Hate).`); }
  }
  if (atkFav === 'fav') note.push('Favoured'); else if (atkFav === 'ill') note.push('Ill-Favoured');
  const tn = (parseInt(char.strTN) || 0) + (parseInt(f.parry) || 0);
  _suspendInlineEye(true);                       // combat: the Eye rises outside combat only
  const roll = _doInlineRoll(dice, atkFav, tn);
  _suspendInlineEye(false);
  const hit = roll.outcome.startsWith('SUCCESS');
  // A Keen weapon strikes a Piercing Blow on 9 or more (the Keen reward); the Advanced tick still works.
  const pbAt = weaponPbAt(w, a.keen);
  const piercing = hit && (roll.featSpecial === 'rune' || (!roll.featSpecial && roll.featValue >= pbAt));
  const _botBefore = parseInt(f.endCur) || 0;
  if (hopeSpent) char.hopeCur = Math.max(0, (parseInt(char.hopeCur) || 0) - 1);
  const score = roll.featSpecial === 'rune' ? '★' : (roll.featSpecial === 'eye' ? '✗' : roll.total);
  let line = `<strong>You</strong> · ${escapeHtml(w.name)} at ${escapeHtml(f.name)} · ${score} vs TN ${tn} (${char.strTN} Str + Parry ${f.parry}) → ${outcomeWords(roll.outcome)}${roll.icons ? ` (${roll.icons}✦)` : ''}`;
  let said;
  if (hit) {
    const dmg = parseInt(w.dmg) || 0;
    f.endCur = Math.max(0, (parseInt(f.endCur) || 0) - dmg);
    line += ` · −${dmg} End → ${f.endCur}/${f.endMax}`;
    said = [`The ${escapeHtml(f.name)} loses ${dmg} Endurance — ${f.endCur} left.`];
    if (f.endCur === 0) { f.slain = true; f.engaged = false; line += ` · ⚔ <strong>${escapeHtml(f.name)} slain!</strong>`; said = [`The ${escapeHtml(f.name)} falls.`]; }
  } else { line += ` · miss`; said = []; }
  botRollMerge({ ctx: 'attack', strTN: parseInt(char.strTN) || 0, foeParry: parseInt(f.parry) || 0, dmg: parseInt(w.dmg) || 0,
    diceN: dice, profRating, stance: char.stance || '', hope: hopeSpent, extra: parseInt(a.extra) || 0, ranged: isRanged, foe: f.name, foeEndBefore: _botBefore, foeEndAfter: parseInt(f.endCur) || 0, hit });
    if (piercing && !f.slain) { const pb = _encPiercingBlow(f, w); line += pb; if (pb) said.push(_encPierceSaid(pb, f)); }
  if (f._fellSaid) { fellSaid.push(escapeHtml(f._fellSaid)); delete f._fellSaid; }
  if (fellSaid.length) { said = fellSaid.map(t => `<em>${t}</em>`).concat(said); line += ' · ' + fellSaid.join(' · ').replace(/<[^>]+>/g, ''); }
  const show = _fightSaid(rollPillHtml(w.name, roll.total, tn, hit,
    `${w.name}: ${score} against ${tn} (your Strength TN ${char.strTN} + its Parry ${f.parry})`),
    hit ? (f.slain ? 'Slain!' : 'Hit') : 'Miss', said, note.join(' · '), hit);
  // Pierce (Core Rules p.99): spend a remaining ✦ to push the Feat die toward the Piercing
  // window. It was injected only by the Dice tab's rollDice(), so the surface the app tells you
  // to fight on could not use a combat option the app implements.
  // Special damage (Core Rules, Special Damage): each ✦ on a successful attack buys one result —
  // Heavy Blow, Fend Off, Pierce or Shield Thrust, the same one more than once if you like. They are
  // offered on the blow just struck, until the foes act (_encPierceState keeps its old name).
  delete _encPierceState[foeId];
  const pierceBonus = pierceBonusFor(prof);
  if (hit && !f.slain && roll.icons > 0) {
    _encPierceState[foeId] = { feat: roll.featValue, icons: roll.icons, bonus: pierceBonus, prof, weaponIdx: e.weaponIdx || 0, pbAt,
      canPierce: !!pierceBonus && !piercing && !roll.featSpecial && roll.featValue < pbAt && !!w.inj && w.inj !== '—',
      ranged: isRanged, twoH: w.grip === '2h', inj: w.inj };
  }
  a.hope = false;
  _encStash(foeId, line, note, show);
  _encHeroDone();
  encDeriveEngaged(); saveCharacter(); encLogRoll(line);
  render(); renderEncounter();
  // The last foe down: the fight is over. After this tick, so the board can tell the blow first.
  if (encTurnsOn() && (e.foes || []).length && e.foes.every(x => x.slain)) setTimeout(() => _encWon(), 0);
}
/** Every foe slain in a local fight: it ends, as a fall or a flight does. */
async function _encWon() {
  const e = enc();
  if (!encTurnsOn() || !(e.foes || []).length || !e.foes.every(f => f.slain)) return;
  if (Object.keys(window._dlPending || {}).length) return;          // a Deathless question is open
  for (const f of e.foes) { if (await _fellDeathlessAsk(f)) return; }
  if (!e.foes.every(f => f.slain)) return;
  await endEncounter({ won: true });
}

/** A fight result, laid out: the dice pill and one bold word, then a sentence per line. */
function _fightSaid(pill, head, lines, note, good) {
  return `<div class="fs-head">${pill}<b class="${good ? 'ok' : 'bad'}">${head}</b></div>` +
    (lines || []).filter(Boolean).map(l => `<div class="fs-line">${l}</div>`).join('') +
    (note ? `<small class="foe-note">${escapeHtml(note)}</small>` : '');
}

/** The Piercing-Blow log tail as a sentence for the foe card. */
function _encPierceSaid(pb, f) {
  if (!pb) return '';
  if (/SLAIN/.test(pb)) return `Piercing Blow — already wounded, <strong>the ${escapeHtml(f.name)} falls.</strong>`;
  if (/WOUNDED/.test(pb)) return `Piercing Blow — <strong>it is Wounded.</strong>`;
  return 'Piercing Blow — its armour holds.';
}
/** The Piercing-Blow chain against a foe: its Protection vs your weapon's Injury. */
function _encPiercingBlow(f, w) {
  if (!w.inj || w.inj === '—') return '';
  const injTN = parseInt(w.inj) || 14;
  const P = _foeProtectionRoll(f, injTN);
  const pScore = P.isAutoSuccess ? '★' : P.total;
  if (P.outcome.startsWith('SUCCESS')) return ` · Piercing Blow — foe Protection ${pScore} vs ${injTN} → resisted`;
  if (f.wounded) { f.slain = true; f.engaged = false; return ` · Piercing Blow — foe Protection ${pScore} vs ${injTN} → already Wounded → <strong>SLAIN!</strong>`; }
  f.wounded = true;
  return ` · Piercing Blow — foe Protection ${pScore} vs ${injTN} → foe WOUNDED`;
}

/** Spend one ✦ to push the Feat die up (Swords +1 / Bows +2 / Spears +3, capped at 10).
    Reaching 10 opens the Piercing window and resolves it immediately. */
/** The Feat die a weapon needs for a Piercing Blow: 10, or 9 with the Keen reward (or the Advanced tick). */
function weaponPbAt(w, tick) {
  const keen = !!tick || (w && Array.isArray(w.rewards) && w.rewards.includes('Keen'));
  return keen ? 9 : 10;
}
/** What one Pierce adds to the Feat die: Swords +1, Bows +2, Spears +3; the Dour-handed virtue adds 1. */
function pierceBonusFor(prof) {
  const b = ({ Swords: 1, Bows: 2, Spears: 3 })[prof] || 0;
  return b ? b + (typeof hasVirtue === 'function' && hasVirtue('Dour-handed') ? 1 : 0) : 0;
}
/** A Heavy Blow's extra Endurance loss: Strength, +1 two-handed, +1 with the Dour-handed virtue. */
function heavyBlowFor(twoH) {
  return (parseInt(char.strRating) || 0) + (twoH ? 1 : 0) + (typeof hasVirtue === 'function' && hasVirtue('Dour-handed') ? 1 : 0);
}
/** The Attribute Level of a foe: kept from the bestiary when it has one, else read back from its
    attack TN, which the app builds as 10 + Attribute Level (loremasterFoeToEncounter). */
function foeAttrLevel(f) {
  if (f && f.attributeLevel != null && !isNaN(parseInt(f.attributeLevel))) return parseInt(f.attributeLevel);
  return Math.max(0, (parseInt(f && f.atkTN) || 10) - 10);
}
/** What one ✦ can buy on the blow just struck (Core Rules, Special Damage). */
function encSpecialOptions(foeId) {
  const st = _encPierceState[foeId], f = getFoe(foeId);
  if (!st || !f || f.slain || st.icons <= 0) return [];
  const round = parseInt(enc().round) || 1, str = parseInt(char.strRating) || 0;
  const opts = [];
  const heavy = heavyBlowFor(st.twoH);
  opts.push({ kind: 'heavy', label: `Heavy Blow: it loses ${heavy} more Endurance`, title: 'Any weapon: extra Endurance loss equal to your Strength rating (+1 with a two-handed weapon).' });
  if (!st.ranged) {
    const fb = ({ Swords: 2, Spears: 3 })[st.prof] || 1;
    opts.push({ kind: 'fend', label: `Fend Off: your Parry +${fb} this round`, title: 'Any close-combat weapon: Axes and Brawling +1, Swords +2, Spears +3, until the round ends.' });
  }
  let pierceLast = null;
  if (st.canPierce) {
    const nx = Math.min(10, st.feat + st.bonus), at = st.pbAt || 10;
    const left = st.icons > 1 && nx < at ? Math.ceil((at - st.feat) / st.bonus) : 0;
    const reach = nx >= at || (left && left <= st.icons);
    const o = { kind: 'pierce', label: `Pierce: the Feat die ${st.feat} → ${nx}${nx >= at ? ', a Piercing Blow' + (at === 9 ? ' (Keen)' : '') : (reach ? ` (${left} Pierces reach a Piercing Blow)` : ` (no Piercing Blow — it needs ${at})`)}`, title: `Swords +1, Bows +2, Spears +3 to the Feat die, up to 10. A Piercing Blow comes on ${at}${at === 9 ? ' (Keen)' : ''}.` };
    // A Pierce that cannot reach a Piercing Blow would waste the ✦: say so, and list it last (play session S52).
    if (reach) opts.push(o); else pierceLast = o;
  }
  const shield = (parseInt(char.shieldBase) || parseInt(char.shieldTotal) || 0) > 0 && !st.twoH;
  if (shield && str > foeAttrLevel(f) && parseInt(f.thrustRound) !== round)
    opts.push({ kind: 'thrust', label: 'Shield Thrust: it loses 1 die this round', title: 'With a shield, if your Strength is greater than its Attribute Level: it loses (1d) for the round. Once per foe.' });
  if (pierceLast) opts.push(pierceLast);
  return opts;
}
/** The special-damage buttons for one foe, on its card or on the battle board. */
function encSpecialButtons(foeId, board) {
  const st = _encPierceState[foeId], f = getFoe(foeId);
  const opts = encSpecialOptions(foeId);
  if (!opts.length) return '';
  const cls = board ? 'btn btn-secondary btn-block bb-special' : 'btn btn-secondary foe-special';
  const fn = board ? 'boardSpecial' : 'encSpecial';
  return `<div class="enc-special" role="group" aria-label="Spend success icons on ${escapeHtml(f.name)}"><small>${st.icons} ✦ to spend on ${escapeHtml(f.name)}:</small>` +
    opts.map(o => `<button type="button" class="${cls}" data-bot="special" data-bot-kind="${o.kind}" data-bot-id="${foeId}" title="${escapeHtml(o.title)}" onclick="${fn}('${foeId}','${o.kind}')">${escapeHtml(o.label)}</button>`).join('') + `</div>`;
}
/** Spend one ✦ of the blow just struck. */
function encSpecial(foeId, kind) {
  if (kind === 'pierce') return encPierce(foeId);
  const st = _encPierceState[foeId], f = getFoe(foeId);
  if (!st || !f || f.slain || st.icons <= 0) return;
  if (!encSpecialOptions(foeId).some(o => o.kind === kind)) return;
  const round = parseInt(enc().round) || 1;
  let line = '', said = '';
  if (kind === 'heavy') {
    const n = heavyBlowFor(st.twoH);
    f.endCur = Math.max(0, (parseInt(f.endCur) || 0) - n);
    line = ` · 💥 Heavy Blow: −${n} End → ${f.endCur}/${f.endMax}`;
    said = `Heavy Blow: the ${escapeHtml(f.name)} loses ${n} more Endurance — ${f.endCur} left.`;
    if (f.endCur === 0) { f.slain = true; f.engaged = false; line += ` · ⚔ <strong>${escapeHtml(f.name)} slain!</strong>`; said += ` <strong>It falls.</strong>`; }
  } else if (kind === 'fend') {
    const fb = ({ Swords: 2, Spears: 3 })[st.prof] || 1;
    const cur = (char.fendOff && parseInt(char.fendOff.round) === round) ? (parseInt(char.fendOff.bonus) || 0) : 0;
    char.fendOff = { round, bonus: cur + fb };
    line = ` · 🛡 Fend Off: your Parry +${cur + fb} this round`;
    said = `Fend Off: your Parry is ${cur + fb} higher until the round ends.`;
  } else if (kind === 'thrust') {
    f.thrustRound = round;
    line = ` · Shield Thrust: ${escapeHtml(f.name)} loses 1 die this round`;
    said = `Shield Thrust: you push the ${escapeHtml(f.name)} back — it rolls one die fewer this round.`;
  } else return;
  st.icons -= 1;
  if (st.icons <= 0 || f.slain) delete _encPierceState[foeId];
  _encResults[foeId] = (_encResults[foeId] || '') + line;
  if (_encShows[foeId]) _encShows[foeId] += `<div class="fs-line">${said}</div>`;
  encDeriveEngaged(); saveCharacter(); encLogRoll(`<strong>You</strong> · ${line.replace(/^ · /, '')}`);
  render(); renderEncounter();
  if (f.slain && encTurnsOn() && (enc().foes || []).every(x => x.slain)) setTimeout(() => _encWon(), 0);
}

function encPierce(foeId) {
  const st = _encPierceState[foeId];
  const f = getFoe(foeId);
  if (!st || !f || f.slain || !st.canPierce) return;
  const wpns = _equippedWeapons();
  const w = wpns[Math.min(st.weaponIdx, Math.max(0, wpns.length - 1))] || wpns[0];
  if (!w) return;
  st.icons -= 1;
  const before = st.feat;
  st.feat = Math.min(10, st.feat + st.bonus);
  let line = (_encResults[foeId] || '').replace(/ <span style="color:var\(--text-faint\)">\[.*?\]<\/span>$/, '');
  line += ` · 🗡️ Pierce (${st.prof} +${st.bonus}): Feat ${before}→${st.feat}`;
  let said = `Pierce: the Feat die goes ${before} → ${st.feat}.`;
  if (st.feat >= (st.pbAt || 10)) {
    const pb = _encPiercingBlow(f, w);
    line += pb; said += ' ' + _encPierceSaid(pb, f);
    st.canPierce = false;            // the Piercing Blow is struck; any ✦ left buy something else
  }
  if (st.icons <= 0 || f.slain) delete _encPierceState[foeId];
  _encResults[foeId] = line;
  if (_encShows[foeId]) _encShows[foeId] += `<div class="fs-line">${said}</div>`;
  encDeriveEngaged(); saveCharacter(); encLogRoll(line);
  render(); renderEncounter();
}

// ----- a FOE attacks the hero (Piercing → your Protection → Wound) -----
/** A Piercing Blow's question and its outcome (Protection vs Injury, or taken as a Wound). */
async function _pierceResolve(p) {
  window._pierceAsking = true; let out;
  try {
    if (await confirmStyled(`🗡️ <strong>Piercing Blow!</strong> ${escapeHtml(p.foe)}'s ${escapeHtml(p.atk)} finds a gap.${p.ill ? '<br><br><em>Horrible Strength: your Protection roll is Ill-favoured.</em>' : ''}<br><br>Roll your Protection vs Injury <strong>${p.inj}</strong>?`, 'Piercing Blow', {yes:'Roll Protection', no:'Take the blow'})) {
      const protDice = (parseInt(char.armourProt) || 0) + (parseInt(char.helmProt) || 0);
      const P = _protectionRoll(p.inj, protDice, !!p.ill);
      const pScore = P.isAutoSuccess ? '★' : (P.isAutoFail ? '✗' : P.total);
      if (P.outcome.startsWith('SUCCESS')) out = { line: ` · Piercing Blow — Protection ${pScore} vs ${p.inj} → resisted`, said: 'Piercing Blow — your armour holds.' };
      else { const wr = await _applyWoundFromFail(); out = { line: ` · Piercing Blow — Protection ${pScore} vs ${p.inj} → Wounded: ${woundWords(wr)}`, said: `Piercing Blow — <strong>you are Wounded</strong>: ${escapeHtml(woundWords(wr))}.` }; }
    } else {
      // "Take the blow" is accepting the Wound without rolling for it (it used to apply nothing).
      const wr = await _applyWoundFromFail();
      out = { line: ` · Piercing Blow — taken without a Protection roll → Wounded: ${woundWords(wr)}`, said: `Piercing Blow — you take it: <strong>you are Wounded</strong> (${escapeHtml(wr.label)}).` };
    }
  } finally { window._pierceAsking = false; }
  delete char.pendingPierce; saveCharacter();
  return out;
}
/** A Piercing Blow left unanswered by a reload: answer it now, from the Story screen. */
async function resolvePendingPierce() {
  const p = char.pendingPierce; if (!p || window._pierceAsking) return;
  const pr = await _pierceResolve(p);
  if (typeof playSay === 'function') playSay(pr.said, 'story', `The ${p.foe}'s Piercing Blow:${pr.line.replace(/^ · Piercing Blow —/, '')}.`);
  render(); if (typeof renderPlay === "function") renderPlay(); if (typeof renderBattleBoard === "function") renderBattleBoard();
}
async function foeAttackHero(foeId, attackIdx) {
  const f = getFoe(foeId); if (!f || f.slain) return;
  let atk = (f.attacks || [])[attackIdx] || (f.attacks || [])[0];
  if (!atk) return;
  // "Heroes in rearward cannot be engaged" (Core Rules, More Enemies than Heroes): a hero standing
  // back in Rearward is out of reach of close combat. A foe with a ranged attack shoots instead; one
  // without cannot strike. A lone hero who fell back used to be cut down all the same (playtest 7, Q4).
  const foeFell = [];
  // "Great Leap — spend 1 Hate to attack any Player-hero, in any combat stance, including Rearward";
  // "Ghastly Wings — can attack any player-hero, in any stance, including Rearward".
  const leaps = encTurnsOn() && char.stance === 'rearward' && !heroDown() && !_atkIsRanged(atk) && _fellOn() &&
    (_foeAbility(f, 'Ghastly Wings') ? (foeFell.push(`Ghastly Wings: the ${escapeHtml(f.name)} reaches you even standing back.`), true)
      : _foeAbility(f, 'Great Leap') && _foeSpendHate(f, 0) ? (foeFell.push(`Great Leap: the ${escapeHtml(f.name)} leaps at you even standing back (it spends 1 Hate).`), true) : false);
  if (encTurnsOn() && char.stance === 'rearward' && !heroDown() && !_atkIsRanged(atk) && !leaps) {
    const shot = (f.attacks || []).find(_atkIsRanged);
    if (shot) atk = shot;
    else {
      const line = `<strong>${escapeHtml(f.name)}</strong> · cannot reach you — you stand back (Rearward)`;
      _encStash(foeId, line, [], _fightSaid('', 'Out of reach', [`${escapeHtml(f.name)} cannot reach you while you stand back.`], '', true));
      saveCharacter(); encLogRoll(line); render(); renderEncounter();
      await _encFoeDone(foeId);
      return;
    }
  }
  // RAW (§7C-style fix, ported from the loremaster app): an adversary's attack TN against a
  // hero IS the hero's Parry (a full TN incl. shield) — NOT the foe's own atkTN added on top.
  // The foe's skill is its number of attack dice; the targeted hero's stance modifies the FOE's
  // dice as a ±Success die (Forward = easier to hit, +1d; Defensive = harder, −1d), per STANCE_INFO.
  const shield = parseInt(char.shieldTotal) || 0;
  // Opening Volley (Core Rules p.93): an AWARE target of a ranged volley doubles the shield's
  // Parry bonus for that exchange. `char.openingVolley` was rendered on the Combat card and read
  // nowhere else, so the toggle changed a printed number and nothing about the fight.
  const ranged = _atkIsRanged(atk);
  const volley = !!char.openingVolley && ranged && shield > 0;
  _encPierceState = {};   // the foes are acting: the moment to spend ✦ on your blow has passed
  const round = parseInt(enc().round) || 1;
  const fend = (char.fendOff && parseInt(char.fendOff.round) === round) ? (parseInt(char.fendOff.bonus) || 0) : 0;
  const tn = (parseInt(char.parry) || 0) + shield + (volley ? shield : 0) + fend;
  let atkDice = parseInt(atk.dice) || 0;
  let stanceNote = volley ? ' · 🏹 Opening Volley: shield Parry doubled' : '';
  if (fend) stanceNote += ` · Fend Off: your Parry +${fend}`;
  if (parseInt(f.thrustRound) === round) { atkDice = Math.max(0, atkDice - 1); stanceNote += ' · pushed back by your shield −1d'; }
  // Core Rules pp. 95–96: Forward and Defensive change only CLOSE-COMBAT attacks aimed at you —
  // a foe that shoots rolls its own dice whatever your stance.
  if (!ranged && char.stance === 'forward') { atkDice += 1; stanceNote += ' · you Forward +1d'; }
  else if (!ranged && char.stance === 'defensive') { atkDice = Math.max(0, atkDice - 1); stanceNote += ' · you Defensive −1d'; }
  if (heroDown()) {
    // An unconscious hero is struck without a roll to hit; the blow is a Protection test against Wounds.
    const injTN = parseInt(atk.inj) || 0;
    let line = `<strong>${escapeHtml(f.name)}</strong> · ${escapeHtml(atk.name)} · strikes you as you lie senseless → automatic hit`;
    const said = [];
    let pill = '';
    if (injTN > 0) {
      const protDice = (parseInt(char.armourProt) || 0) + (parseInt(char.helmProt) || 0);
      const P = _protectionRoll(injTN, protDice);
      const held = P.outcome.startsWith('SUCCESS');
      pill = rollPillHtml('Protection', P.isAutoSuccess ? 'Rune' : P.total, injTN, held);
      if (held) { line += ` · Protection ${P.total ?? '★'} vs ${injTN} → resisted`; said.push('Your armour holds — no Wound.'); }
      else { const wr = await _applyWoundFromFail(); line += ` · Protection ${P.total ?? '✗'} vs ${injTN} → Wounded: ${woundWords(wr)}`; said.push(`<strong>You are Wounded</strong>: ${escapeHtml(woundWords(wr))}.`); if (heroDying()) said.push('<strong>You are Dying.</strong>'); }
    }
    _encStash(foeId, line, [], _fightSaid(pill, 'It strikes you as you lie there', said, '', false));
    saveCharacter(); encLogRoll(line); render(); renderEncounter();
    if (await _encHeroFell()) return;
    await _encFoeDone(foeId);
    return;
  }
  // "Hatred (Dwarves) — when fighting Dwarves, all the creature's rolls are Favoured";
  // "Fierce — spend 1 Resolve to gain (+1d) and make the attack roll Favoured".
  let foeFav = 'normal';
  if (_fellOn()) {
    const hated = _foeHates(f);
    if (hated) { foeFav = 'fav'; foeFell.push(`${escapeHtml(hated)}: it hates your people — its attack is Favoured.`); }
    else if (_foeAbility(f, 'Fierce') && _foeSpendHate(f, 1)) { foeFav = 'fav'; atkDice += 1; foeFell.push(`Fierce: the ${escapeHtml(f.name)} attacks in a fury — +1 die, Favoured (it spends 1 Resolve).`); }
  }
  _suspendInlineEye(true);
  const roll = _doInlineRoll(atkDice, foeFav, tn, null, { foe: true });
  _suspendInlineEye(false);
  const hit = roll.outcome.startsWith('SUCCESS');
  const _botBefore = parseInt(char.endCur) || 0;
  // An adversary reads the Feat die the other way round: the Eye is its best result (an automatic
  // success and a Piercing Blow, as a 10 is) and the Gandalf Rune counts 0.
  const piercing = hit && (roll.featSpecial === 'eye' || roll.featValue === 10);
  const score = roll.featSpecial === 'eye' ? '👁' : roll.total;
  let line = `<strong>${escapeHtml(f.name)}</strong> · ${escapeHtml(atk.name)} · ${score} vs your Parry ${tn}${stanceNote} → `;
  let said;
  let knock = false;
  if (hit) {
    let dmg = parseInt(atk.dmg) || 0;
    // Core Rules, Special Damage: "Once each round, Player-heroes can halve the Endurance loss caused
    // by a successful attack (rounding up) by choosing to be knocked back: they spend their next main
    // action recovering their fighting position." Asked only when halving changes something.
    if (await _knockBackAsk(f, atk, dmg, round)) {
      knock = true;
      const full = dmg; dmg = Math.ceil(dmg / 2);
      char.knockBack = { round, spent: false, fight: _kbFight() };
      stanceNote += ` · knocked back: −${dmg} instead of −${full}`;
    }
    char.endCur = Math.max(0, (parseInt(char.endCur) || 0) - dmg);
    line += `it hits you${knock ? ' (knocked back)' : ''} · −${dmg} End → ${char.endCur}/${char.endMax}`;
    said = [`You lose ${dmg} Endurance — ${char.endCur} left.`];
    if (knock) said.push('You are knocked back: your next action goes on finding your feet.');
    if (char.endCur === 0) { line += ' · ⚠ you drop unconscious'; said.push('<strong>You drop unconscious.</strong> The fight ends with you.'); }
    saveCharacter();
  } else { line += `miss`; said = []; }
  botRollMerge({ ctx: 'foe-attack', parry: parseInt(char.parry) || 0, shield, volley, fend, thrust: parseInt(f.thrustRound) === round, fierce: foeFell.some(t => /^Fierce/.test(t)), diceN: atkDice, baseDice: parseInt(atk.dice) || 0, ranged,
    stance: char.stance || '', dmg: parseInt(atk.dmg) || 0, foe: f.name, heroEndBefore: _botBefore, heroEndAfter: parseInt(char.endCur) || 0, hit, knock });
  if (piercing && atk.inj && atk.inj !== '—' && parseInt(atk.inj) > 0) {
    const injTN = parseInt(atk.inj) || 14;
    // "Horrible Strength — if the creature scored a Piercing Blow with a close combat attack, spend
    // 1 Hate to make the target's Protection roll Ill-favoured."
    const horrible = !ranged && _fellOn() && _foeAbility(f, 'Horrible Strength') && _foeSpendHate(f, 0);
    if (horrible) foeFell.push(`Horrible Strength: your Protection roll is Ill-favoured (it spends 1 Hate).`);
    // Kept on the hero until answered: a reload while this question was open dropped the blow (no
    // Protection roll, no Wound; play-together P1). Play offers it again from owedChoices().
    char.pendingPierce = { foe: f.name, atk: atk.name, inj: injTN, ill: !!horrible }; saveCharacter();
    const pr = await _pierceResolve(char.pendingPierce);
    line += pr.line; said.push(pr.said);
  }
  if (foeFell.length) { said = foeFell.map(t => `<em>${t}</em>`).concat(said); line += ' · ' + foeFell.join(' · ').replace(/<[^>]+>/g, ''); }
  const show = _fightSaid(rollPillHtml(atk.name, roll.featSpecial === 'eye' ? 'Eye' : roll.total, tn, !hit,
    `${f.name}'s ${atk.name}: ${score} against your Parry ${tn}`),
    hit ? 'It hits you' : 'It misses you', said,
    stanceNote ? stanceNote.replace(/^ · /, '').replace(/🏹 /, '').replace(/you Forward \+1d/, 'Forward stance: +1d to its attack').replace(/you Defensive −1d/, 'Defensive stance: −1d to its attack') : '', !hit);
  _encStash(foeId, line, [], show);
  saveCharacter(); encLogRoll(line);
  render(); renderEncounter();
  if (await _encHeroFell()) return;
  await _encFoeDone(foeId);
}
/** Knocked back (Core Rules, Special Damage): offered once a round, when a blow would cost at least
    2 Endurance (halving 1 changes nothing) and the hero still stands. The choice is the player's,
    on their own phone at a table too. */
function _kbFight() { return (typeof tableActive === 'function' && tableActive() && typeof tableFightId === 'function') ? String(tableFightId() || '') : ''; }
function knockBackAvailable(round, dmg) {
  if (heroDown() || (parseInt(dmg) || 0) < 2) return false;
  const kb = char.knockBack;
  return !(kb && parseInt(kb.round) === parseInt(round) && String(kb.fight || '') === _kbFight());
}
async function _knockBackAsk(f, atk, dmg, round) {
  if (!knockBackAvailable(round, dmg) || window._knockOff) return false;
  const half = Math.ceil(dmg / 2);
  // Asked only when it matters: the blow would knock you out, or knocking back saves 3 or more
  // (owner's choice 2026-12-26 — a dialog to save 1 Endurance was over-built). The rule itself is unchanged.
  if ((parseInt(char.endCur) || 0) - dmg > 0 && dmg - half < 3) return false;
  const go = await showModal({
    title: `${f.name}'s ${atk.name} hits you`,
    message: `It costs you <strong>${dmg} Endurance</strong> (you have ${parseInt(char.endCur) || 0}).<br><br>` +
      `You can be <strong>knocked back</strong> instead: lose only <strong>${half}</strong>, and spend your next action finding your feet. Once a round.`,
    buttons: [{ label: `Take it (−${dmg})`, value: 'take' }, { label: `Knocked back (−${half})`, value: 'knock' }]
  });
  return go === 'knock';
}
/** The action a knock-back costs: the hero's next turn passes while they recover. Returns true
    when it took this turn. */
function knockBackSpend() {
  const kb = char.knockBack;
  if (!kb || kb.spent) return false;
  kb.spent = true; saveCharacter();
  return true;
}
async function allFoesAttack() {
  const foes = encTurnsOn() ? _encFoesToAct() : encEngagedFoes();
  if (!foes.length) { alert('No engaged foes.'); return; }
  for (const f of foes) { await foeAttackHero(f.id, 0); }
}

// ----- render -----
function renderEncounter() {
  const card = document.getElementById('encounter-card');
  if (!card) return;
  // A fight shown on ▶ Play goes home (and the story comes back) the moment it is over.
  if (window._playFightPlaced && typeof _playFightOn === 'function' && !_playFightOn() && typeof renderPlay === 'function') setTimeout(renderPlay, 0);
  const e = enc();
  // The manual Engaged/Foe-Parry counters only matter when no Encounter is running — the
  // Encounter derives both from the foes it holds, so showing them too just invites mistakes.
  const _sc = document.getElementById('stance-counters');
  if (_sc) _sc.style.display = (e.foes || []).some(f => !f.slain) ? 'none' : '';
  const shared = encShared(), canGm = encCanGm();
  const sharedBanner = shared ? `<p class="hint" style="text-align:left;margin:0 0 8px;border:1px solid var(--gold);border-radius:var(--r-sm);padding:5px 8px">🏰 <b>Shared campaign encounter</b> — every member sees this fight live.${canGm ? ' You run it (Loremaster).' : ' The Loremaster runs the foes; roll your own attacks and defences.'}</p>` : '';
  if (!e.active && (!e.foes || e.foes.length === 0)) {
    card.innerHTML = sharedBanner + (canGm
      ? `<p class="hint" style="text-align:left;margin:0 0 8px">Key in adversaries, roll your attacks and theirs, and apply damage — all here. Works in solo or group play.</p>
      ${typeof battlefieldArt === 'function' ? battlefieldArt() : ''}
      <button class="add-row-btn primary" onclick="openBestiary()" style="width:100%">+ Add Adversary</button>
      ${_quickFoesHtml()}`
      : `<p class="hint" style="text-align:center;padding:8px">No active encounter — waiting for the Loremaster to add adversaries.</p>`);
    return;
  }
  const wpns = _equippedWeapons();
  const wIdx = Math.min(e.weaponIdx || 0, Math.max(0, wpns.length - 1));
  const a = e.adv;
  const turnsOn = encTurnsOn(), turn = encTurn();
  const weaponRow = `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:var(--fs-xs);margin-bottom:6px">
      <span>Attack with:</span>
      <select id="enc-weapon-pick" onchange="setEncWeapon(this.value)" style="flex:1;min-width:130px;padding:4px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg-deep);color:var(--ink)">
        ${wpns.length ? wpns.map((w, i) => `<option value="${i}" ${i === wIdx ? 'selected' : ''}>${escapeHtml(w.name)} (${w.dmg}/${w.inj}, ${w.prof || 'Brawling'})</option>`).join('') : '<option>— no weapon equipped —</option>'}
      </select>
      <button onclick="toggleEncAdv()" class="add-row-btn" style="font-size:var(--fs-xs);padding:3px 8px;background:${a.open ? 'var(--gold)' : 'var(--btn-secondary-bg)'};color:${a.open ? 'var(--ink)' : 'white'}">⚙ Advanced</button>
    </div>`;
  let advRow = '';
  if (a.open) {
    advRow = `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:var(--fs-xs);margin:0 0 8px;padding:6px;background:var(--bg-deep);border-radius:var(--r-sm)">
        <label><input type="checkbox" ${a.hope ? 'checked' : ''} onchange="setEncAdv('hope')"> Spend Hope (+1d)</label>
        <label>Roll <select onchange="setEncAdv('fav',this.value)" style="padding:2px 4px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);color:var(--ink)">
          <option value="normal" ${a.fav === 'normal' ? 'selected' : ''}>Normal</option>
          <option value="fav" ${a.fav === 'fav' ? 'selected' : ''}>Favoured</option>
          <option value="ill" ${a.fav === 'ill' ? 'selected' : ''}>Ill-Favoured</option>
        </select></label>
        <label>±dice <input type="number" value="${a.extra || 0}" onchange="setEncAdv('extra',this.value)" style="width:42px;padding:2px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg);color:var(--ink)"></label>
        <label><input type="checkbox" ${a.keen ? 'checked' : ''} onchange="setEncAdv('keen')"> Keen (PB 9+)</label>
      </div>`;
  }
  const turnLine = !turnsOn ? '' : (turn === 'hero' ? '<span class="turn-chip you">Your turn</span>' : '<span class="turn-chip foes">The foes’ turn</span>');
  let html = sharedBanner + `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px">
      <span class="round-banner"><svg viewBox="0 0 120 30" aria-hidden="true"><path d="M8 4h104l-8 11 8 11H8l8-11z"/></svg><strong>Round ${e.round}</strong></span>
      ${turnLine}
      ${canGm && !turnsOn ? `<button onclick="nextRound()" class="add-row-btn" style="font-size:var(--fs-xs);padding:3px 8px;background:var(--btn-secondary-bg);color:white">Next round ▸</button>` : ''}
    </div>`;
  if (turnsOn) html += _renderHeroCard(e, turn === 'hero', weaponRow + advRow);
  else html += weaponRow + advRow;
  // Sequence: bring foes in, fight them, then close the encounter.
  // One primary per screen: bringing foes in leads only while nobody is standing — once a foe
  // is up, "You attack" is the action and "Add Adversary" steps down.
  const _alive = (e.foes || []).some(f => !f.slain);
  if (canGm) html += `<button onclick="openBestiary()" class="add-row-btn${_alive ? '' : ' primary'}" style="width:100%;margin-bottom:8px">+ Add Adversary</button>`;
  if (turnsOn) {
    if (turn === 'foes' && _encFoesToAct().length) html += `<div class="foes-turn-bar">
        ${_encFoesToAct().length > 1 ? '<button onclick="allFoesAttack()" class="btn btn-block">Every foe attacks you</button>' : ''}
        <button onclick="encFoesHold()" class="btn btn-quiet btn-block">They hold back — next round</button></div>`;
  } else if (encEngagedFoes().length > 1) html += `<button onclick="allFoesAttack()" class="btn btn-secondary btn-block" style="margin:0 0 8px">Every engaged foe attacks you</button>`;
  // One primary on screen: the first foe still standing carries it; the others step down (round 4)
  const _lead = turnsOn ? (turn === 'foes' ? _encFoesToAct()[0] : null) : (e.foes || []).find(f => !f.slain);
  (e.foes || []).forEach(f => { html += _renderFoeCard(f, canGm, f === _lead, turnsOn ? turn : null); });
  if (canGm) html += `<button onclick="endEncounter()" class="btn btn-quiet btn-block" style="margin-top:10px">End encounter</button>`;
  card.innerHTML = html;  if (typeof renderBattleBoard === 'function') renderBattleBoard();
}
/** A foe's `fell` line split into its parts: plain features ("Stealthy, Wary") and named
    abilities ("Hideous Toughness: …" or the older "Hatred (Dwarves)."). */
function foeTraits(fell) {
  const txt = String(fell || '').trim();
  if (!txt) return { words: [], abilities: [] };
  let parts = txt.split(/\s+·\s+/);
  if (parts.length === 1 && !/:/.test(txt)) parts = txt.split(/\.\s+/);
  const words = [], abilities = [];
  parts.map(p => p.trim().replace(/\.$/, '')).filter(Boolean).forEach(p => {
    const c = p.indexOf(':');
    if (c > 0 && c < 40) { abilities.push({ name: p.slice(0, c).trim(), desc: p.slice(c + 1).trim() }); return; }
    const m = p.match(/^([^()]{2,40})\s*\((.+)\)$/);
    if (m) { abilities.push({ name: m[1].trim(), desc: m[2].trim() }); return; }
    if (/,/.test(p) && p.length <= 60 && !/\s\w+\s\w+\s\w+\s/.test(p.replace(/,/g, ''))) { p.split(/\s*,\s*/).forEach(w => w && words.push(w)); return; }
    if (p.length <= 32) words.push(p);
    else abilities.push({ name: p.split(/\s+/).slice(0, 3).join(' ') + '…', desc: p });
  });
  return { words, abilities };
}
const _fellOpen = {};
function toggleFell(id, i) { _fellOpen[id] = _fellOpen[id] === i ? null : i; renderEncounter(); }
function _foeTraitsHtml(f) {
  const t = foeTraits(f.fell);
  const stats = `Parry ${f.parry} · Armour ${f.armour}${f.might ? ` · Might ${f.might}` : ''}`;
  let h = `<div class="foe-stats">${stats}${t.words.length ? `<span class="foe-words"> · ${t.words.map(escapeHtml).join(', ')}</span>` : ''}</div>`;
  if (!t.abilities.length) return h;
  const open = _fellOpen[f.id];
  h += `<div class="fell-chips">${t.abilities.map((a, i) => `<button class="fell-chip${open === i ? ' on' : ''}" onclick="toggleFell('${f.id}',${i})" aria-expanded="${open === i}">${escapeHtml(a.name)}</button>`).join('')}</div>`;
  const a = open != null && t.abilities[open];
  if (a && a.desc) h += `<div class="fell-desc"><strong>${escapeHtml(a.name)}.</strong> ${escapeHtml(a.desc)}</div>`;
  return h;
}
function _renderFoeCard(f, canGm = true, lead = true, turn = null) {
  const slain = f.slain;
  const step = (field, d, lbl) => canGm ? `<button class="foe-step" onclick="adjFoe('${f.id}','${field}',${d})" aria-label="${d < 0 ? 'Lower' : 'Raise'} ${field === 'endCur' ? 'Endurance' : 'Hate'} of ${escapeHtml(f.name)}">${lbl}</button>` : '';
  const pct = (c, m) => Math.max(0, Math.min(100, (parseInt(c) || 0) / Math.max(1, parseInt(m) || 1) * 100));
  const off = turn && !slain && (turn === 'hero' || f.acted);
  let h = `<div class="foe-card${slain ? ' slain' : ''}${off ? ' turn-off' : ''}${turn === 'foes' && !slain && !f.acted ? ' turn-on' : ''}">${typeof foeSilhouette === 'function' ? foeSilhouette(f) : ''}
    <div class="foe-head">
      ${typeof foeSilhouette === 'function' ? `<span class="foe-medal" aria-hidden="true">${foeSilhouette(f, 'foe-medal-sil')}</span>` : ''}
      <div class="foe-title"><strong>${escapeHtml(f.name)}</strong>
        ${slain ? '<span class="result-tag tag-fail">SLAIN</span>' : f.waiting ? '<span class="result-tag">Waiting — no room to close in</span>' : (f.wounded ? '<span class="result-tag" style="background:var(--btn-warn-bg);color:white">WOUNDED</span>' : '')}
        <small>${escapeHtml(f.source || '')}</small></div>
      ${canGm ? `<button class="foe-tool" onclick="toggleFoeEdit('${f.id}')" title="Edit stats" aria-label="Edit ${escapeHtml(f.name)}">✎</button>
      <button class="foe-tool" onclick="removeFoe('${f.id}')" title="Remove" aria-label="Remove ${escapeHtml(f.name)}">×</button>` : ''}
    </div>
    <div class="foe-bars foe-bars2">
      <div class="foe-bar"><span>Endurance <strong>${f.endCur}/${f.endMax}</strong></span>${step('endCur', -1, '−')}${step('endCur', 1, '+')}${typeof notchBar === 'function' ? notchBar(f.endCur, f.endMax, 'nb-end', 'Endurance') : `<i><b style="width:${pct(f.endCur, f.endMax)}%"></b></i>`}</div>
      <div class="foe-bar hate"><span>Hate <strong>${f.hateCur}/${f.hateMax}</strong></span>${step('hateCur', -1, '−')}${step('hateCur', 1, '+')}${typeof notchBar === 'function' && (parseInt(f.hateMax) || 0) > 0 ? notchBar(f.hateCur, f.hateMax, 'nb-hate', 'Hate') : `<i><b style="width:${pct(f.hateCur, f.hateMax)}%"></b></i>`}</div>
    </div>
    ${_foeTraitsHtml(f)}`;
  if (!slain && turn) {
    // Turns on: your attacks live on your card; a foe's attacks show on its turn only.
    if (turn === 'foes' && !f.acted) h += `${(f.attacks || []).length ? `<div class="foe-them"><span>${escapeHtml(f.name)} attacks you with:</span>
        ${(f.attacks || []).map((atk, i) => `<button onclick="foeAttackHero('${f.id}',${i})" class="btn${lead && i === 0 ? '' : ' btn-secondary'}">${escapeHtml(atk.name)} · ${atk.dice}d</button>`).join('')}</div>`
        : `<button onclick="_encFoeDone('${f.id}').then(renderEncounter)" class="btn btn-secondary btn-block">It has no attack — pass</button>`}`;
    else h += `<div class="foe-wait">${f.acted ? 'Has attacked this round.' : 'Waits — your turn first.'}</div>`;
  } else if (!slain) {
    // Two turns, two looks: YOUR attack is the one primary button; the foe's attacks sit under
    // "…attacks you" as secondary buttons. They used to be identical red buttons side by side.
    h += `<button onclick="heroAttackFoe('${f.id}')" class="btn btn-block foe-you${lead ? '' : ' btn-secondary'}">⚔ You attack ${escapeHtml(f.name)}</button>
      ${(f.attacks || []).length ? `<div class="foe-them"><span>When ${escapeHtml(f.name)} attacks you:</span>
        ${(f.attacks || []).map((atk, i) => `<button onclick="foeAttackHero('${f.id}',${i})" class="btn btn-secondary">${escapeHtml(atk.name)} · ${atk.dice}d</button>`).join('')}</div>` : ''}`;
  }
  if (_encResults[f.id]) {
    const old = turn && (_encWhen[f.id] || 0) < (parseInt(enc().round) || 1);
    h += `<div class="foe-said${old ? ' old' : ''}">${old ? '<small class="foe-said-when">Last round</small>' : ''}${_encShows[f.id] || _encResults[f.id]}</div>`;
  }
  if (_encPierceState[f.id] && !f.slain) h += encSpecialButtons(f.id, false);
  if (f._edit && canGm) h += _renderFoeEdit(f);
  return h + `</div>`;
}
/** Your card in a fight: who you are, how you stand, and — on your turn — the attacks you can make. */
function _renderHeroCard(e, myTurn, gearHtml) {
  const standing = (e.foes || []).filter(f => !f.slain);
  const end = parseInt(char.endCur) || 0, endMax = parseInt(char.endMax) || 0;
  const hope = parseInt(char.hopeCur) || 0, hopeMax = parseInt(char.hopeMax) || 0;
  const st = char.stance || 'open';
  const stName = ({ forward: 'Forward', open: 'Open', defensive: 'Defensive', rearward: 'Rearward', skirmish: 'Skirmish' })[st] || st;
  const glyph = typeof STANCE_GLYPH !== 'undefined' && STANCE_GLYPH[st] ? `<svg class="ic" aria-hidden="true"><use href="#${STANCE_GLYPH[st]}"/></svg>` : '';
  const parry = (parseInt(char.parry) || 0) + (parseInt(char.shieldTotal) || 0);
  const bar = (c, m, cls, l) => typeof notchBar === 'function' ? notchBar(c, m, cls, l) : '';
  let h = `<div class="hero-fight-card${myTurn ? ' turn-on' : ' turn-off'}">
    <div class="hfc-head">${typeof cultureCrest === 'function' ? cultureCrest(char.culture, 34, char.name) : ''}
      <strong>${escapeHtml(typeof heroLabel === 'function' ? heroLabel(char) : (char.name || 'Your hero'))}</strong>
      <span class="hfc-stance">${glyph}${stName}</span><span class="hfc-parry">Parry ${parry}</span></div>
    <div class="foe-bars">
      <div class="foe-bar"><span>Endurance <strong>${end}/${endMax}</strong></span>${bar(end, endMax, 'nb-end', 'Endurance')}</div>
      <div class="foe-bar"><span>Hope <strong>${hope}/${hopeMax}</strong></span>${bar(hope, hopeMax, 'nb-hope', 'Hope')}</div>
    </div>`;
  if (heroDown()) {
    h += `<div class="hero-down"><strong>${heroDying() ? 'You are Dying' : 'You are unconscious'}</strong> — Endurance 0. You cannot attack, change stance or flee; the fight goes on around you. A foe that strikes you hits at once, and only your armour (a Protection test) stands between you and a Wound.${heroDying() ? ' ' + dyingLine() : ' You come round an hour later with 1 Endurance.'}</div>`;
    if (myTurn) h += `<button onclick="encHeroPass()" class="btn btn-block">Let the foes act</button>`;
    return h + `</div>`;
  }
  if (myTurn) {
    h += gearHtml;
    standing.forEach((f, i) => { h += `<button onclick="heroAttackFoe('${f.id}')" class="btn btn-block foe-you${i ? ' btn-secondary' : ''}">⚔ Attack ${escapeHtml(f.name)}</button>`; });
    h += `<button onclick="encHeroPass()" class="btn btn-quiet btn-block">Skip my attack this turn</button>
      <div class="hfc-skip-why">For a turn spent another way — a Combat Task like Rally or Protect, changing stance, tending a friend. The foes then attack.</div>`;
  } else h += standing.length
    ? `<div class="hero-turn-over">Your turn is over. <strong>Now the foes attack</strong> — on each foe card below, tap the weapon it attacks with (or <em>Every foe attacks you</em> to roll them all).</div>`
    : `<div class="foe-wait">No foe stands against you.</div>`;
  return h + `</div>`;
}
function _renderFoeEdit(f) {
  const inp = (field, val, w) => `<input value="${val}" onchange="setFoeField('${f.id}','${field}',this.value)" style="width:${w || 44}px;padding:2px 4px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg-deep);color:var(--ink);font-size:var(--fs-xs)">`;
  let h = `<div style="margin-top:8px;padding-top:6px;border-top:1px dashed var(--border);font-size:var(--fs-xs)">
      <div style="margin-bottom:5px">Name ${inp('name', escapeHtml(f.name), 120)}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        End ${inp('endMax', f.endMax)} Might ${inp('might', f.might)} Hate ${inp('hateMax', f.hateMax)} Parry ${inp('parry', f.parry)} Armour ${inp('armour', f.armour)} atkTN ${inp('atkTN', f.atkTN)}
      </div>
      <div style="margin-top:5px">Fell ${inp('fell', escapeHtml(f.fell || ''), 210)}</div>
      <div style="margin-top:6px;font-weight:600">Attacks <button onclick="addFoeAttack('${f.id}')" style="font-size:var(--fs-xs);border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg-deep);color:var(--ink);cursor:pointer">+ add</button></div>`;
  (f.attacks || []).forEach((atk, i) => {
    const ai = (field, val, w) => `<input value="${val}" onchange="setFoeAttack('${f.id}',${i},'${field}',this.value)" style="width:${w || 40}px;padding:2px 4px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--bg-deep);color:var(--ink);font-size:var(--fs-xs)">`;
    h += `<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-top:4px">
        ${ai('name', escapeHtml(atk.name), 86)} ${ai('dice', atk.dice, 32)}d Dmg ${ai('dmg', atk.dmg, 32)} Inj ${ai('inj', atk.inj, 32)} ${ai('special', escapeHtml(atk.special || ''), 78)}
        <button onclick="delFoeAttack('${f.id}',${i})" style="background:none;border:none;color:var(--text-faint);cursor:pointer">×</button>
      </div>`;
  });
  return h + `</div>`;
}

/** Roll a skill / proficiency / Valour / Wisdom straight from the hero sheet (round 3 — the
    sheet replaced the Skills tab, so a skill you can read is a skill you can tap to roll). */
function rollFromSheet(name) {
  let item, s;
  if (name === 'Valour' || name === 'Wisdom') {
    item = { name, attr: name === 'Valour' ? 'hrt' : 'wit', isMeta: true, ratingSrc: name.toLowerCase() };
    s = { rating: parseInt(char[item.ratingSrc]) || 1, favoured: false };
  } else if (COMBAT_PROFS.includes(name)) {
    item = { name, attr: 'str', isProf: true }; s = { rating: char.profs[name] || 0, favoured: false };
  } else {
    const attr = ['str', 'hrt', 'wit'].find(a => SKILLS[a].includes(name)); if (!attr) return;
    item = { name, attr }; s = char.skills[name] || { rating: 0, favoured: false };
  }
  // At a table a player may spend Hope before a roll too (the rules: Hope is spent before the dice
  // are cast). The table sheet and the Loremaster's roll calls offered no way to; ask, as ▶ Play does.
  if (_tableHopeAsk()) {
    const answering = typeof Table !== 'undefined' ? Table._answering : null;
    const insp = !!diceState.inspired, n = insp ? 2 : 1;
    return showModal({
      title: `Spend Hope on this ${name} roll?`,
      message: `Spend 1 ${plainTerm('Hope', 'your spirit, spent for an extra die')} for +${n} ${n === 1 ? 'die' : 'dice'}${insp ? ' (you are Inspired)' : ''}? You have ${parseInt(char.hopeCur) || 0} Hope. It is chosen before the dice are cast.`,
      buttons: [{ label: `Spend 1 Hope (+${n}d)`, value: 'hope' }, { label: 'Roll without it', value: 'no', secondary: true }]
    }).then(v => {
      if (v !== 'hope' && v !== 'no') return;          // closed: no roll
      diceState.hopeSpend = v === 'hope';
      if (diceState.hopeSpend) diceState.magical = false;
      if (typeof Table !== 'undefined') Table._answering = answering;
      try { quickRoll(item, s); } finally { if (typeof Table !== 'undefined') Table._answering = null; }
      // The portrait is the vitals display: a Hope spent here showed the old number (playtest 6, L2).
      if (typeof renderHud === 'function') renderHud();
    });
  }
  quickRoll(item, s);
}
/** Ask before an attack whether to spend Hope, as every story roll asks. Returns the dice it adds
    (2 when Inspired), having spent the point. Not asked of a Loremaster, nor in the harness. */
async function attackHope(what) {
  if (window._storyHopeOff) return 0;
  if (enc().active !== false && enc().noHope) return 0;   // a failed Thing of Terror: no Hope this fight
  if (typeof tableActive === 'function' && tableActive() && typeof Sync !== 'undefined' && Sync.isLoremaster && Sync.isLoremaster()) return 0;
  const hope = parseInt(char.hopeCur) || 0; if (hope <= 0) return 0;
  const insp = !!(typeof diceState !== 'undefined' && diceState.inspired), n = insp ? 2 : 1;
  const v = await showModal({
    title: `Spend Hope on this ${what} attack?`,
    message: `Spend 1 ${plainTerm('Hope', 'your spirit, spent for an extra die')} for +${n} ${n === 1 ? 'die' : 'dice'}${insp ? ' (you are Inspired)' : ''}? You have ${hope} Hope. It is chosen before the dice are cast.`,
    buttons: [{ label: `Spend 1 Hope (+${n}d)`, value: 'hope' }, { label: 'Attack without it', value: 'no', secondary: true }]
  });
  if (v !== 'hope') return 0;
  adj('hopeCur', -1);
  if (insp) { diceState.inspired = false; diceState.inspiredSource = ''; }
  return n;
}
function _tableHopeAsk() {
  return !window._storyHopeOff && typeof tableActive === 'function' && tableActive()
    && typeof Sync !== 'undefined' && !Sync.isLoremaster() && (parseInt(char.hopeCur) || 0) > 0 && !diceState.hopeSpend;
}

/** Every rollable thing, with its current dice. Shared by the Dice tab and the "Roll any skill" sheet. */
function _rollables() {
  const all = [
    {name:'Valour', attr:'hrt', isMeta:true, ratingSrc:'valour'},
    {name:'Wisdom', attr:'wit', isMeta:true, ratingSrc:'wisdom'},
    ...SKILLS.str.map(s => ({name:s, attr:'str'})),
    ...SKILLS.hrt.map(s => ({name:s, attr:'hrt'})),
    ...SKILLS.wit.map(s => ({name:s, attr:'wit'})),
    ...COMBAT_PROFS.map(s => ({name:s, attr:'str', isProf: true})),
    // Brawling: derived prof (max(others) − 1) — RAW p.45. Shown when at least one other prof is rated.
    {name:'Brawling', attr:'str', isProf: true, isDerived: true}
  ];
  return all.map(item => {
    let s;
    if (item.isMeta) s = { rating: parseInt(char[item.ratingSrc]) || 1, favoured: false };
    else if (item.isDerived && item.name === 'Brawling') s = { rating: getBrawlingRating(), favoured: false };
    else if (item.isProf) s = { rating: char.profs[item.name] || 0, favoured: false };
    else s = char.skills[item.name] || { rating: 0, favoured: false };
    let blessingFav = false;
    if (item.isMeta) {
      if (item.name === 'Valour' && char.culture === 'Bardings') blessingFav = true;
      if (item.name === 'Wisdom' && char.culture === 'Hobbits of the Shire') blessingFav = true;
    }
    return { item, s, blessingFav, show: item.isMeta || s.rating > 0 || s.favoured };
  });
}
function _quickSkillBtn({ item, s, blessingFav }, after) {
  const btn = document.createElement('div');
  btn.className = 'quick-skill' + (s.favoured || blessingFav ? ' fav' : '');
  btn.setAttribute('role', 'button'); btn.tabIndex = 0;
  if (item.isMeta) btn.classList.add('meta');
  if (item.isDerived) btn.title = 'Brawling: derived from your highest combat prof, minus 1. Use for Unarmed/Dagger/Cudgel/Club.';
  const star = blessingFav ? ' ★' : '';
  const derivedTag = item.isDerived ? ' <small style="color:var(--text-faint);font-size:var(--fs-xs)">bare hands</small>' : '';
  // Round 6: attribute glyph, name, the dice drawn as pips, and the TN it rolls against
  const attrName = ({ str: 'Strength', hrt: 'Heart', wit: 'Wits' })[item.attr] || String(item.attr).toUpperCase();
  const n = parseInt(s.rating) || 0;
  const pips = n > 0 ? Array.from({ length: Math.min(n, 6) }, () => '<i></i>').join('') : '<em>no dice</em>';
  const tn = parseInt(char[item.attr + 'TN']);
  const glyph = (typeof ATTR_GLYPH !== 'undefined' && ATTR_GLYPH[item.attr]) ? `<svg class="ic qs-ic" aria-hidden="true"><use href="#${ATTR_GLYPH[item.attr]}"/></svg>` : '';
  btn.innerHTML = `${glyph}<span class="qs-name">${item.name}${star}${derivedTag}</span>` +
    `<span class="qs-meta"><span class="qs-pips" aria-label="${n} ${n === 1 ? 'die' : 'dice'}">${pips}</span>${tn ? `<span class="qs-tn">TN ${tn}</span>` : ''}</span>` +
    `<span class="rating">${n} ${n === 1 ? 'die' : 'dice'} · ${attrName}</span>`;
  btn.onclick = () => { if (after) after(); quickRoll(item, s); };
  btn.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.onclick(); } };
  if (typeof bindRollPreview === 'function') bindRollPreview(btn, item, s);
  return btn;
}
/** Dice tab (round 5): the rolls you just made and your best ones — not every skill again, which
    the hero sheet already offers. "Roll any skill" opens the whole list in a sheet. */
function renderQuickSkills() {
  const container = document.getElementById('quick-skills');
  if (!container) return;
  container.innerHTML = '';
  const rows = _rollables().filter(r => r.show);
  const byName = n => rows.find(r => r.item.name === n);
  const head = t => { const h = document.createElement('div'); h.className = 'qs-h'; h.textContent = t; container.appendChild(h); };
  const recent = (char.recentRolls || []).map(byName).filter(Boolean).slice(0, 3);
  const used = new Set(recent.map(r => r.item.name));
  const best = rows.filter(r => r.item.isMeta)
    .concat(rows.filter(r => !r.item.isMeta && !used.has(r.item.name))
      .sort((a, b) => ((b.s.rating || 0) + (b.s.favoured ? .5 : 0)) - ((a.s.rating || 0) + (a.s.favoured ? .5 : 0))).slice(0, 4))
    .filter(r => !used.has(r.item.name));
  if (recent.length) { head('Recent'); recent.forEach(r => container.appendChild(_quickSkillBtn(r))); }
  if (best.length) { head('Your best'); best.forEach(r => container.appendChild(_quickSkillBtn(r))); }
  if (!rows.some(r => !r.item.isMeta)) {
    const d = document.createElement('div'); d.style.cssText = 'grid-column:1/-1;text-align:center;color:var(--text-faint);font-size:var(--fs-xs);padding:10px';
    d.textContent = 'Set skill ratings to see quick-roll buttons'; container.appendChild(d);
  }
  const all = document.createElement('button'); all.type = 'button'; all.className = 'btn btn-secondary qs-all';
  all.innerHTML = '<svg class="b-ic lead-t" aria-hidden="true"><use href="#i-dice"/></svg>Roll any skill…'; all.onclick = openAllRolls;
  container.appendChild(all);
}
function _noteRecentRoll(name) {
  if (!name) return;
  const r = (char.recentRolls || []).filter(n => n !== name); r.unshift(name); char.recentRolls = r.slice(0, 4);
}
/** The full list of rolls, grouped by attribute, in a bottom sheet. */
function openAllRolls() {
  let ov = document.getElementById('allroll-overlay');
  if (!ov) {
    ov = document.createElement('div'); ov.id = 'allroll-overlay'; ov.className = 'menu-overlay sheet';
    ov.innerHTML = '<div class="menu"><h3>Roll any skill</h3><div class="quick-skills" id="allroll-grid"></div><button class="close btn btn-secondary" onclick="closeAllRolls()" style="width:100%;margin-top:12px">Close</button></div>';
    document.body.appendChild(ov);
  }
  const grid = ov.querySelector('#allroll-grid'); grid.innerHTML = '';
  const groupOf = it => it.isMeta ? 'Valour & Wisdom' : it.isProf ? 'Combat' : ({ str: 'Strength', hrt: 'Heart', wit: 'Wits' })[it.attr];
  let last = null;
  _rollables().filter(r => r.show).forEach(r => {
    const g = groupOf(r.item);
    if (g !== last) { const h = document.createElement('div'); h.className = 'qs-h'; h.textContent = g; grid.appendChild(h); last = g; }
    grid.appendChild(_quickSkillBtn(r, closeAllRolls));
  });
  ov.classList.add('show');
}
function closeAllRolls() { const ov = document.getElementById('allroll-overlay'); if (ov) ov.classList.remove('show'); }

/* ---------- LOAD AUTO-COMPUTE ---------- */
function recomputeLoad() {
  const armour = parseInt(char.armourLoad) || 0;
  const helm = parseInt(char.helmLoad) || 0;
  const shield = parseInt(char.shieldLoad) || 0;
  const weapons = (char.weapons || []).reduce((sum, w) => sum + (parseInt(w.load) || 0), 0);
  const treasure = parseInt(char.treasure) || 0;
  const other = parseInt(char.otherLoad) || 0;
  char.load = armour + helm + shield + weapons + treasure + other;

  // Update breakdown hint
  const bd = document.getElementById('load-breakdown');
  if (bd) {
    const parts = [];
    if (armour) parts.push(`Arm ${armour}`);
    if (helm) parts.push(`Hlm ${helm}`);
    if (shield) parts.push(`Shd ${shield}`);
    if (weapons) parts.push(`Wpn ${weapons}`);
    if (treasure) parts.push(`Trs ${treasure}`);
    if (other) parts.push(`Oth ${other}`);
    bd.textContent = parts.length ? parts.join(' · ') : 'auto';
  }
}

/* ---------- VIRTUE BONUS ---------- */
function adjVirtueBonus(type, delta) {
  const vField = type === 'end' ? 'endBonusVirtue' : 'hopeBonusVirtue';
  const maxField = type === 'end' ? 'endMax' : 'hopeMax';
  const curField = type === 'end' ? 'endCur' : 'hopeCur';
  const wasAtMax = (parseInt(char[curField]) || 0) === (parseInt(char[maxField]) || 0);

  const newVirtue = (parseInt(char[vField]) || 0) + delta;
  if (newVirtue < 0) return;  // clamp at 0 — no negative virtue bonuses
  char[vField] = newVirtue;
  char[maxField] = Math.max(0, (parseInt(char[maxField]) || 0) + delta);

  if (wasAtMax) char[curField] = char[maxField];
  if ((parseInt(char[curField]) || 0) > char[maxField]) char[curField] = char[maxField];

  // Shadow cannot exceed new Hope Max
  if (type === 'hope' && (parseInt(char.shadow) || 0) > char.hopeMax) char.shadow = char.hopeMax;

  saveCharacter();
  render();
}

/* ---------- COUNTERS ---------- */
// SoL thresholds per Core Rules p.73
const SOL_THRESHOLDS = [
  { sol: 'Common', treasure: 30 },
  { sol: 'Prosperous', treasure: 90 },
  { sol: 'Rich', treasure: 180 },
  { sol: 'Very Rich', treasure: 300 }
];
const SOL_RANK = { 'Poor': 0, 'Frugal': 1, 'Common': 2, 'Prosperous': 3, 'Rich': 4, 'Very Rich': 5 };

/* Hand-edit mode. Numbers the rules own (Valour, Wisdom, Skill/Adventure points, Scars,
   virtue bonuses, extra Load) only move through their proper flows — Spend XP, the
   Fellowship Phase, Harden Will. Their raw −/+ buttons exist for corrections and are hidden
   until the player asks for them, so nobody raises Valour by accident and skips the rules. */
let adjustMode = false;
function toggleAdjustMode(force) {
  adjustMode = typeof force === 'boolean' ? force : !adjustMode;
  document.body.classList.toggle('adjust-mode', adjustMode);
  if (adjustMode && typeof setCharEditing === 'function') { const p = document.getElementById('panel-character'); if (p && !p.classList.contains('editing')) setCharEditing(true, 'numbers'); else if (typeof setEditSection === 'function' && document.getElementById('char-edit').dataset.sec !== 'numbers') setEditSection('numbers'); }
  const b = document.getElementById('adjust-banner'); if (b) b.style.display = adjustMode ? '' : 'none';
  document.querySelectorAll('.adjust-toggle').forEach(t => {
    t.setAttribute('aria-pressed', adjustMode ? 'true' : 'false');
    t.textContent = adjustMode ? 'Done fixing' : 'Fix a number by hand';
  });
  if (adjustMode && b) b.scrollIntoView({ block: 'nearest' });
}
function adj(field, delta) {
  // A Dying hero is not brought back by a + on the Endurance meter: only the Healing roll saves them
  // (or, once it has failed, nothing does). The meter used to revive them in one tap, silently.
  if (field === 'endCur' && delta > 0 && heroDying()) {
    alertStyled('You are Dying. Endurance cannot be added back until you are saved. ' + dyingLine(), 'Dying');
    return;
  }
  snapshot();   // undo support
  let v = Math.max(0, (parseInt(char[field]) || 0) + delta);

  // Upper caps tied to max values
  if (field === 'endCur') v = Math.min(v, parseInt(char.endMax) || 0);
  if (field === 'hopeCur') v = Math.min(v, parseInt(char.hopeMax) || 0);
  // Per RAW: Scars count as Shadow → shadow + scars ≤ hopeMax
  if (field === 'shadow')  v = Math.min(v, Math.max(0, (parseInt(char.hopeMax) || 0) - (parseInt(char.scars) || 0)));
  if (field === 'scars')   v = Math.min(v, Math.max(0, (parseInt(char.hopeMax) || 0) - (parseInt(char.shadow) || 0)));

  const prevValue = parseInt(char[field]) || 0;
  char[field] = v;

  // Solo modes (Strider / Moria): Shadow gain outside combat raises Eye Awareness by the same
  // amount (RAW supplement). Best-effort — the player can manually decrement EA if the gain was
  // from combat. Skipped on negative delta (Shadow recovery doesn't lower EA — different event).
  if (field === 'shadow' && isSolo() && delta > 0) {
    const actualDelta = v - prevValue;  // capped at hopeMax−scars
    if (actualDelta > 0) {
      raiseEye(actualDelta, `the Shadow you took (+${actualDelta})`);
    }
  }

  // Chronicle status beats: Shadow / Scar gains.
  if (typeof journalAuto === 'function' && v !== prevValue) {
    if (field === 'shadow' && v > prevValue) journalAuto('status', 'status', `Gained ${v - prevValue} Shadow (now ${v}).`);
    else if (field === 'scars' && v > prevValue) journalAuto('status', 'status', `Took a Shadow Scar (now ${v}).`);
  }
  // U15 campaign timeline beats (all modes).
  if (typeof logTimeline === 'function' && v > prevValue) {
    if (field === 'shadow') logTimeline('shadow', `Gained ${v - prevValue} Shadow (now ${v}).`);
    else if (field === 'scars') logTimeline('scars', `Took a Shadow Scar (now ${v}).`);
    else if (field === 'valour') logTimeline('rank', `Valour raised to ${v}.`);
    else if (field === 'wisdom') logTimeline('rank', `Wisdom raised to ${v}.`);
  }

  // If a Max was reduced below its Current, snap Current down
  if (field === 'endMax' && (parseInt(char.endCur) || 0) > v) char.endCur = v;
  if (field === 'hopeMax') {
    if ((parseInt(char.hopeCur) || 0) > v) char.hopeCur = v;
    const totalShadow = (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0);
    if (totalShadow > v) {
      // Trim shadow first, then scars if still over
      const overflow = totalShadow - v;
      const shadowReduce = Math.min(overflow, parseInt(char.shadow) || 0);
      char.shadow = (parseInt(char.shadow) || 0) - shadowReduce;
      const remaining = overflow - shadowReduce;
      if (remaining > 0) char.scars = (parseInt(char.scars) || 0) - remaining;
    }
  }

  // Standard of Living auto-promote on Treasure threshold crossing (Core Rules p.73).
  // Only triggers when Treasure goes UP and a threshold is newly crossed.
  // We never auto-downgrade — that'd punish the player.
  if (field === 'treasure' && v > prevValue) {
    const curRank = SOL_RANK[char.standard] !== undefined ? SOL_RANK[char.standard] : 1;
    for (const tier of SOL_THRESHOLDS) {
      if (v >= tier.treasure && prevValue < tier.treasure && SOL_RANK[tier.sol] > curRank) {
        // Crossed this threshold upward and current SoL is below it
        setTimeout(async () => {
          if (await confirmStyled(`💰 Treasure (${v}) crossed ${tier.sol}'s threshold (${tier.treasure}).\n\nPromote your Standard of Living from ${char.standard || '(none)'} to ${tier.sol}?`, undefined, {yes:'Raise my Standard of Living', no:'Keep it as is'})) {
            char.standard = tier.sol;
            saveCharacter();
            render();
          }
        }, 50);
        break;  // only one prompt per adjustment
      }
    }
  }

  saveCharacter();
  render();
}

/* ---------- INPUT BINDING ---------- */
function bindInputs() {
  document.querySelectorAll('[data-field]').forEach(el => {
    el.addEventListener('input', () => {
      const k = el.dataset.field;
      if (el.type === 'checkbox') char[k] = el.checked;
      else if (el.type === 'number') char[k] = el.value === '' ? '' : parseFloat(el.value);
      else char[k] = el.value;

      // Auto-derive Endurance Max / Hope Max / Parry when rating changes (if culture set)
      // Skip if field is empty (user mid-edit) to avoid transient zero values
      if (k === 'strRating' && char.endBonus && char.strRating !== '') {
        const newMax = parseInt(char.strRating) + char.endBonus + (parseInt(char.endBonusVirtue) || 0);
        if (char.endCur === char.endMax) char.endCur = newMax;
        char.endMax = newMax;
        if (char.endCur > newMax) char.endCur = newMax;
      }
      if (k === 'hrtRating' && char.hopeBonus && char.hrtRating !== '') {
        const newMax = parseInt(char.hrtRating) + char.hopeBonus + (parseInt(char.hopeBonusVirtue) || 0) + (parseInt(char.moriaHopeBonus) || 0);
        if (char.hopeCur === char.hopeMax) char.hopeCur = newMax;
        char.hopeMax = newMax;
        if (char.hopeCur > newMax) char.hopeCur = newMax;
        if (char.shadow > newMax) char.shadow = newMax;
      }
      if (k === 'witRating' && char.parryBonus && char.witRating !== '') {
        char.parry = derivedParry();
      }
      // Auto-update TN when rating changes
      if (k === 'strRating' && char.strRating !== '') char.strTN = attrTN('str', char.strRating);
      if (k === 'hrtRating' && char.hrtRating !== '') char.hrtTN = attrTN('hrt', char.hrtRating);
      if (k === 'witRating' && char.witRating !== '') char.witTN = attrTN('wit', char.witRating);

      saveCharacter();
      if (k.endsWith('Prot') || k.endsWith('Total')) renderProtectionParry();
      if (k.endsWith('Rating')) {
        // Lightweight update — avoid full render() rebuild on every keystroke
        setText('end-max-v', char.endMax);
        setText('hope-max-v', char.hopeMax);
        setText('end-cur-v', char.endCur);
        setText('hope-cur-v', char.hopeCur);
        renderDerivedStats();
        renderProtectionParry();
        renderConditionWarnings();
        checkAutoTriggers();
      } else {
        renderConditionWarnings();
        checkAutoTriggers();
      }
    });
  });

  document.querySelectorAll('[data-stance]').forEach(btn => {
    btn.onclick = () => {
      const s = btn.dataset.stance;
      char.stance = (char.stance === s) ? '' : s;  // tap again to clear
      saveCharacter();
      renderStance();
    };
  });

  document.querySelectorAll('[data-cond]').forEach(btn => {
    btn.onclick = async () => {
      const c = btn.dataset.cond;
      // A Dying hero's Wound cannot be wished away: turning it off cleared the failed save and
      // skipped the save's +10 mending days (playtest 6, M1) — the same door as "The wound has passed".
      if (c === 'wounded' && char.wounded && heroDying()) {
        alertStyled('You are Dying. The Wound cannot pass while you lie dying. ' + dyingLine(), 'Not yet');
        return;
      }
      snapshot();   // undo support
      const wasOff = !char[c];
      char[c] = !char[c];

      // Wound severity prompt on first wound
      if (c === 'wounded' && wasOff) {
        if (await confirmStyled('Roll Wound Severity now?', undefined, {yes:'Roll severity', no:'Later'})) {
          // The same Wound as a blow or a hand-out: its kind is kept (a Moderate one closes with
          // rest, a Grievous one is Dying). The seal used to leave the kind empty (playtest 7, L15).
          char.wounded = false;
          await _applyWoundFromFail();
        }
      }
      // Wounded toggled OFF → clear injury tracking
      if (c === 'wounded' && !char.wounded) {
        char.injuryDays = 0;
        char.firstAidUsed = false; char.firstAidDone = false; char.dyingSaveFailed = false;
      }

      if (typeof journalAuto === 'function') {
        const cl = { weary: 'Weary', miserable: 'Miserable', wounded: 'Wounded' }[c] || c;
        journalAuto('status', 'status', char[c] ? `Became ${cl}.` : `No longer ${cl}.`);
      }

      saveCharacter();
      render();
    };
  });
}

/* ---------- USEFUL ITEMS PICKER ---------- */
function renderUsefulItemsPicker() {
  const list = document.getElementById('useful-items-list');
  const budgetEl = document.getElementById('useful-items-budget');
  if (!list || !budgetEl) return;

  const allowed = SOL_USEFUL_ITEM_COUNT[char.standard] !== undefined ? SOL_USEFUL_ITEM_COUNT[char.standard] : 0;
  if (!Array.isArray(char.usefulItems)) char.usefulItems = [];
  const picked = char.usefulItems;

  budgetEl.innerHTML = `Standard of Living: <strong>${char.standard || '— set on Character tab —'}</strong> · Allowed: <strong>${allowed}</strong> · Picked: <strong>${picked.length}/${allowed}</strong>`;

  list.innerHTML = '';
  // A ready-made hero's items are named on its sheet, not from the catalogue: show them too, so they
  // can be taken off (they were invisible, and the full count disabled every catalogue row).
  const known = new Set(USEFUL_ITEMS.map(x => x.name));
  const own = picked.filter(n => !known.has(n)).map(n => ({ name: n, skill: '', desc: 'From your hero\'s sheet.' }));
  [...own, ...USEFUL_ITEMS].forEach(item => {
    const isOn = picked.includes(item.name);
    const disabled = !isOn && picked.length >= allowed;
    const skillTag = item.skillAlt ? `${item.skill} or ${item.skillAlt}` : item.skill;
    const tagHtml = skillTag ? `<span style="color:var(--red);font-size:var(--fs-xs);font-weight:600">+1d ${skillTag}</span>` : '';
    const row = document.createElement('button');
    row.type = 'button'; row.className = 'pick-row';
    row.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    row.style.cssText = `display:flex;align-items:flex-start;gap:10px;padding:10px;width:100%;text-align:left;color:inherit;font:inherit;cursor:pointer;border:1px solid ${isOn?'var(--red)':'var(--border)'};border-radius:var(--r-sm);margin-bottom:6px;background:${isOn?'var(--gold-soft)':disabled?'var(--bg-deep)':'var(--pure-white)'};opacity:${disabled?0.7:1}`;
    row.innerHTML = `
      <span class="fav-check ${isOn ? 'checked' : ''}" aria-hidden="true" style="flex-shrink:0;margin-top:2px"></span>
      <span style="flex:1">
        <strong>${escapeHtml(item.name)}</strong> ${tagHtml}<br>
        <small style="color:var(--text-muted);font-size:var(--fs-xs)">${item.desc}</small>
      </span>
    `;
    row.onclick = () => toggleUsefulItem(item.name);
    list.appendChild(row);
  });
}

function toggleUsefulItem(name) {
  if (!Array.isArray(char.usefulItems)) char.usefulItems = [];
  const idx = char.usefulItems.indexOf(name);
  if (idx >= 0) {
    char.usefulItems.splice(idx, 1);
  } else {
    const allowed = SOL_USEFUL_ITEM_COUNT[char.standard] || 0;
    if (char.usefulItems.length >= allowed) {
      alert(`Standard of Living "${char.standard || 'none'}" allows only ${allowed} Useful Items.`);
      return;
    }
    char.usefulItems.push(name);
  }
  saveCharacter();
  render();
}

function renderUsefulItemsDisplay() {
  const div = document.getElementById('useful-items-display');
  if (!div) return;
  const owned = Array.isArray(char.usefulItems) ? char.usefulItems : [];
  if (owned.length === 0) {
    div.innerHTML = typeof emptyState === 'function' ? emptyState('No Useful Items picked yet. Pick some on the Build tab.', 'pack', { label: 'Open Build', fn: "_goTab('build')" }) : '<p>No Useful Items picked yet. Pick some on the Build tab.</p>';
    return;
  }
  div.innerHTML = owned.map(entry => {
    const isObj = entry && typeof entry === 'object';
    const item = isObj ? entry : USEFUL_ITEMS.find(x => x.name === entry);
    if (!item) return '';
    const skillTag = item.skillAlt ? `${item.skill} or ${item.skillAlt}` : (item.skill || '');
    const ic = typeof itemGlyph === 'function' ? itemGlyph(item.name, item.skill) : 'i-pack';
    return `<div class="item-card useful-item"><svg class="ic item-ic" aria-hidden="true"><use href="#${ic}"/></svg>
      <div class="item-body"><strong>${escapeHtml(item.name)}</strong>${skillTag ? `<span class="item-nums">+1d ${escapeHtml(skillTag)}</span>` : ''}${item.desc ? `<small>${escapeHtml(item.desc)}</small>` : ''}</div></div>`;
  }).join('');
}

// Returns useful item matching the skill (or null). Supports catalog-name strings AND custom
// item objects ({name, skill, skillAlt?, desc?}) used by pre-generated heroes.
function getUsefulItemForSkill(skillName) {
  if (!Array.isArray(char.usefulItems) || !skillName) return null;
  for (const e of char.usefulItems) {
    if (e && typeof e === 'object') { if (e.skill === skillName || e.skillAlt === skillName) return e; }
    else { const it = USEFUL_ITEMS.find(x => x.name === e); if (it && (it.skill === skillName || it.skillAlt === skillName)) return it; }
  }
  return null;
}

/* ---------- LIFEPATHS (Character Lifepaths supplement) ---------- */
function renderLifepathCard() {
  const card = document.getElementById('lifepath-card');
  if (!card) return;
  card.style.display = 'block';

  // Determine whether rollers are enabled based on culture
  const disabledHint = document.getElementById('lifepath-disabled-hint');
  const rollers = document.getElementById('lifepath-rollers');
  if (!char.culture) {
    disabledHint.style.display = 'block';
    disabledHint.innerHTML = '🛈 Pick a <strong>Culture</strong> above (Quick Build) to enable Lifepath rolls.';
    rollers.style.display = 'none';
    return;
  }
  if (!LIFEPATHS[char.culture]) {
    disabledHint.style.display = 'block';
    disabledHint.innerHTML = `🛈 The <em>Character Lifepaths</em> supplement only covers the 6 Core Rules cultures. <strong>${char.culture}</strong> doesn't have lifepath data. Major Events still apply, though:`;
    rollers.style.display = 'block';
    // Hide the backstory section for Wilderland cultures
    const backstoryRow = rollers.querySelector('div[style*="margin-bottom:14px"]');
    if (backstoryRow) backstoryRow.style.display = 'none';
    return;
  }
  // Core Rules culture — full rollers visible
  disabledHint.style.display = 'none';
  rollers.style.display = 'block';
  const backstoryRow = rollers.querySelector('div[style*="margin-bottom:14px"]');
  if (backstoryRow) backstoryRow.style.display = 'block';

  // Render existing backstory result if present
  if (char.backstoryName) {
    const lp = LIFEPATHS[char.culture]?.find(x => x.die === char.backstoryDie);
    const div = document.getElementById('backstory-result');
    if (lp && div) {
      div.style.display = 'block';
      div.innerHTML = `
        <strong style="color:var(--red-dark)">Die ${lp.die}: ${lp.name}</strong><br>
        <em style="color:var(--text-muted)">${lp.story}</em><br><br>
        <strong>Suggested:</strong> Str ${lp.attrs.str} · Hrt ${lp.attrs.hrt} · Wit ${lp.attrs.wit}<br>
        <strong>Favoured skill:</strong> ${lp.favouredSkill}<br>
        <strong>Distinctive features:</strong> ${lp.features.join(', ')}<br>
        <button class="add-row-btn" onclick="applyBackstory(${lp.die})" style="padding:6px 12px;font-size:var(--fs-xs);margin-top:8px">✓ Apply Suggested Stats</button>
      `;
    }
  } else {
    const div = document.getElementById('backstory-result');
    if (div) div.style.display = 'none';
  }

  // Render existing major event if present
  if (char.majorEventName) {
    const me = MAJOR_EVENTS.find(e => String(e.die) === String(char.majorEventDie));
    const div = document.getElementById('major-event-result');
    if (me && div) {
      div.style.display = 'block';
      div.innerHTML = `
        <strong style="color:var(--red-dark)">Feat die ${me.die === 'eye' ? '👁' : me.die === 'rune' ? 'ᚱ' : me.die}: ...${me.name}</strong><br>
        <em style="color:var(--text-muted)">${me.short}</em><br>
        <button class="add-row-btn" onclick="applyMajorEvent('${me.die}')" style="padding:6px 12px;font-size:var(--fs-xs);margin-top:8px">✓ Apply Effects</button>
      `;
    }
  } else {
    const div = document.getElementById('major-event-result');
    if (div) div.style.display = 'none';
  }
}

function rollBackstory() {
  if (!char.culture || !LIFEPATHS[char.culture]) {
    alertStyled('Lifepaths only exist for the six <strong>Core Rules</strong> cultures — the <em>Peoples of Wilderland</em> supplement doesn\'t include them.<br><br>Pick a Core Rules culture in <strong>step 1</strong> above, or build this hero by choosing rather than rolling.', '⚠️ No lifepath for this culture');
    return;
  }
  const die = Math.floor(Math.random() * 6) + 1;
  const lp = LIFEPATHS[char.culture][die - 1];
  char.backstoryDie = die;
  char.backstoryName = lp.name;
  char.backstoryStory = lp.story;
  saveCharacter();
  renderLifepathCard();
}

async function applyBackstory(die) {
  const lp = LIFEPATHS[char.culture]?.find(x => x.die === die);
  if (!lp) return;
  if (!await confirmStyled(`Apply "${lp.name}" lifepath?\n\nThis overwrites:\n• Attributes (Str ${lp.attrs.str} / Hrt ${lp.attrs.hrt} / Wit ${lp.attrs.wit})\n• Culture Favoured (${lp.favouredSkill})\n• Distinctive Features (${lp.features.join(', ')})\n• History (backstory text added)`, undefined, {yes:'Apply lifepath', no:'Keep my hero'})) return;

  char.strRating = lp.attrs.str; char.hrtRating = lp.attrs.hrt; char.witRating = lp.attrs.wit;
  recomputeAttrTNs();

  const c = CULTURES[char.culture];
  if (c.endBonus) {
    char.endMax = lp.attrs.str + c.endBonus + (parseInt(char.endBonusVirtue) || 0);
    char.endCur = char.endMax;
  }
  if (c.hopeBonus) {
    char.hopeMax = lp.attrs.hrt + c.hopeBonus + (parseInt(char.hopeBonusVirtue) || 0);
    char.hopeCur = char.hopeMax;
  }
  if (c.parryBonus) {
    char.parry = derivedParry();
  }

  char.cultureFavoured = lp.favouredSkill;
  char.featuresPicked = lp.features.slice();
  refreshFavoured();
  rebuildFeaturesText();

  // Append story to History (preserve any existing notes)
  const header = `[Lifepath ${die}: ${lp.name}]\n${lp.story}`;
  if (!char.history || !char.history.includes(header)) {
    char.history = header + (char.history ? '\n\n' + char.history : '');
  }

  saveCharacter();
  render();
  alert(`Applied "${lp.name}".`);
}

function rollMajorEvent() {
  // Roll Feat die: 1-10 normal, 11=Rune, 12=Eye (matching rollFeatOnce semantics)
  const r = Math.floor(Math.random() * 12) + 1;
  let die;
  if (r === 11) die = 'eye';
  else if (r === 12) die = 'rune';
  else die = r;
  const me = MAJOR_EVENTS.find(e => String(e.die) === String(die));
  if (!me) return;
  char.majorEventDie = die;
  char.majorEventName = me.name;
  char.majorEventText = me.short;
  saveCharacter();
  renderLifepathCard();
}

async function applyMajorEvent(die) {
  const me = MAJOR_EVENTS.find(e => String(e.die) === String(die));
  if (!me) return;
  if (!await confirmStyled(`Apply major event "...${me.name}"?\n\nEffect: ${me.short}\n\nSome effects may require you to make choices (e.g. which Attribute TN to lower).`, undefined, {yes:'Apply event', no:'Skip'})) return;

  // Apply each effect token
  for (const e of me.effects) {
    if (e === 'scars+1') char.scars = (parseInt(char.scars) || 0) + 1;
    else if (e === 'pe+10') char.peSpent = Math.max(0, (parseInt(char.peSpent) || 0) - 10);  // grants 10 extra PE = reduces spent
    else if (e === 'pe+5') char.peSpent = Math.max(0, (parseInt(char.peSpent) || 0) - 5);
    else if (e === 'pe-5') char.peSpent = (parseInt(char.peSpent) || 0) + 5;
    else if (e === 'sol-1' || e === 'sol+1') {
      const tiers = ['Poor','Frugal','Common','Prosperous','Rich','Very Rich'];
      const cur = tiers.indexOf(char.standard);
      const delta = (e === 'sol+1') ? 1 : -1;
      const idx = Math.max(0, Math.min(tiers.length - 1, (cur < 0 ? 2 : cur) + delta));
      char.standard = tiers[idx];
    }
    else if (e === 'witTN+1') addTnAdjust('wit', 1);
    else if (e === 'hrtTN+1') addTnAdjust('hrt', 1);
    else if (e === 'strTN+1') addTnAdjust('str', 1);
    else if (e === 'attrTN-1') {
      // Through tnAdjust, like every other standing TN change (GOTCHA 19): writing char.xxxTN
      // directly was silently undone by the next recomputeAttrTNs().
      const which = await showModal({
        title: 'Lower one Target Number by 1',
        message: 'A lower TN makes rolls on that Attribute easier.',
        buttons: [{ label: 'Strength', value: 'str' }, { label: 'Heart', value: 'hrt' }, { label: 'Wits', value: 'wit' }]
      });
      if (['str', 'hrt', 'wit'].includes(which)) addTnAdjust(which, -1);
    }
    else if (e === 'fellow-1') char.fellowshipRating = Math.max(0, (parseInt(char.fellowshipRating) || 0) - 1);
    else if (e === 'fellow+1') char.fellowshipRating = (parseInt(char.fellowshipRating) || 0) + 1;
    else if (e === 'fav+1') alert('Mark an additional Skill as Favoured manually via Build tab → Favoured Skills picker or Skills tab Edit Mode.');
    else if (e === 'fav-1') alert('Choose one Favoured Skill to un-mark manually via Build tab → Favoured Skills picker.');
    else if (e === 'fav-2') alert('Choose TWO Favoured Skills to un-mark manually via Build tab → Favoured Skills picker.');
    else if (e === 'end-2') {
      char.endMax = Math.max(0, (parseInt(char.endMax) || 0) - 2);
      if (char.endCur > char.endMax) char.endCur = char.endMax;
    }
    else if (e === 'end+2') {
      char.endMax = (parseInt(char.endMax) || 0) + 2;
      char.endCur = (parseInt(char.endCur) || 0) + 2;
    }
    else if (e === 'parry+1') addParryAdjust(1);    // standing — survives every recompute
    else if (e === 'parry-1') addParryAdjust(-1);
    else if (e === 'hope+2') {
      char.hopeMax = (parseInt(char.hopeMax) || 0) + 2;
      char.hopeCur = (parseInt(char.hopeCur) || 0) + 2;
    }
    else if (e === 'greyWizard') char.greyWizard = true;
    else if (e === 'eyeAwareness+2') {
      // Eye Awareness is LM-side; just note in history
    }
  }

  // Append to history
  const header = `[Major Event: ...${me.name}]\n${me.short}`;
  if (!char.history || !char.history.includes(header)) {
    char.history = (char.history ? char.history + '\n\n' : '') + header;
  }

  saveCharacter();
  render();
  alert('Major event applied. Review your character for any manual follow-ups (Favoured skills, etc.)');
}

/* ---------- COMBAT PROFICIENCY CHOICES (creation) ---------- */
function renderCombatProfsPicker() {
  const card = document.getElementById('combat-profs-card');
  if (!card) return;
  if (!char.culture || !CULTURES[char.culture]) {
    card.style.display = 'none';
    return;
  }
  card.style.display = 'block';

  const c = CULTURES[char.culture];
  const primaryOpts = c.profPrimary;  // e.g. ['Bows', 'Swords']
  const primary = char.primaryProfChoice || primaryOpts[0];
  const secondary = char.secondaryProfChoice || COMBAT_PROFS.find(p => !primaryOpts.includes(p));

  let html = `
    <div style="margin-bottom:14px">
      <strong style="color:var(--red-dark);font-size:var(--fs-sm)">Rank 2 — pick 1 of: ${primaryOpts.join(' OR ')}</strong>
      <div style="display:flex;gap:8px;margin-top:6px">
        ${primaryOpts.map(p => {
          const isOn = primary === p;
          return `<button onclick="setCombatProfs('${p}', '${secondary}')" style="flex:1;padding:10px;border:1px solid ${isOn?'var(--red)':'var(--border)'};background:${isOn?'var(--gold-soft)':'var(--pure-white)'};border-radius:var(--r-sm);cursor:pointer;font-weight:${isOn?700:400}">${p} ◆◆${isOn?' ✓':''}</button>`;
        }).join('')}
      </div>
    </div>
    <div>
      <strong style="color:var(--red-dark);font-size:var(--fs-sm)">+1 — choose any Combat Proficiency</strong>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:6px">
        ${COMBAT_PROFS.map(p => {
          const isOn = secondary === p;
          const stackNote = (p === primary) ? ' <small style="color:var(--text-faint)">(stacks → ◆◆◆)</small>' : '';
          return `<button onclick="setCombatProfs('${primary}', '${p}')" style="padding:10px;border:1px solid ${isOn?'var(--red)':'var(--border)'};background:${isOn?'var(--gold-soft)':'var(--pure-white)'};border-radius:var(--r-sm);cursor:pointer;font-weight:${isOn?700:400}">${p} ◆${isOn?' ✓':''}${stackNote}</button>`;
        }).join('')}
      </div>
    </div>
  `;
  document.getElementById('combat-profs-picker').innerHTML = html;
}

function setCombatProfs(primary, secondary) {
  // Capture PE delta (current minus baseline) to preserve PE upgrades
  const deltas = {};
  COMBAT_PROFS.forEach(p => {
    deltas[p] = (parseInt(char.profs[p]) || 0) - (parseInt(char.profsBaseline?.[p]) || 0);
  });
  // Build new baseline
  const newBaseline = {};
  COMBAT_PROFS.forEach(p => newBaseline[p] = 0);
  newBaseline[primary] = (newBaseline[primary] || 0) + 2;
  newBaseline[secondary] = (newBaseline[secondary] || 0) + 1;  // stacks if same prof
  // Apply baseline + deltas
  COMBAT_PROFS.forEach(p => {
    char.profs[p] = newBaseline[p] + (deltas[p] || 0);
  });
  char.profsBaseline = newBaseline;
  char.primaryProfChoice = primary;
  char.secondaryProfChoice = secondary;
  saveCharacter();
  render();
}

/* ---------- PREVIOUS EXPERIENCE (creation-time XP) ---------- */
function renderPECard() {
  const card = document.getElementById('pe-card');
  if (!card) return;
  if (!char.culture || Object.keys(char.skillsBaseline || {}).length === 0) {
    card.style.display = 'none';
    return;
  }
  card.style.display = 'block';

  const spent = parseInt(char.peSpent) || 0;
  const budget = getPEBudget();
  // The card's own title and blurb said "10 pts" while solo play gets 15 — the heading contradicted
  // the budget bar directly under it.
  document.querySelectorAll('.pe-budget-n').forEach(el => { el.textContent = budget; });
  const remaining = budget - spent;
  const budgetEl = document.getElementById('pe-budget');
  budgetEl.innerHTML = `Budget: <span style="color:${remaining<0?'var(--red)':'var(--red-dark)'}">${remaining} / ${budget}</span> remaining · Spent ${spent}`;

  const list = document.getElementById('pe-list');
  list.innerHTML = '';

  const makeRow = (name, kind) => {
    const cur = kind === 'skill' ? (char.skills[name]?.rating || 0) : (char.profs[name] || 0);
    const base = kind === 'skill' ? (char.skillsBaseline?.[name] || 0) : (char.profsBaseline?.[name] || 0);
    const cap = kind === 'skill' ? 4 : 3;
    const costs = kind === 'skill' ? SKILL_PE_COST : PROF_PE_COST;
    const nextCost = cur < cap ? costs[cur + 1] : null;
    const canPlus = nextCost !== null && nextCost > 0 && (remaining >= nextCost);
    const canMinus = cur > base;
    const refundCost = cur > 0 ? costs[cur] : 0;

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid rgba(0,0,0,0.05)';
    row.innerHTML = `
      <div style="flex:1;font-size:var(--fs-sm)"><strong>${name}</strong></div>
      <button onclick="adjPE('${kind}','${name}',-1)" ${canMinus?'':'aria-disabled="true"'} aria-label="Lower ${name}" style="width:40px;height:40px;border:1px solid var(--red);background:${canMinus?'var(--pure-white)':'var(--bg-deep)'};color:${canMinus?'var(--red)':'var(--text-faint)'};border-radius:var(--r-sm);font-weight:700;cursor:${canMinus?'pointer':'not-allowed'}">−</button>
      <span style="min-width:50px;text-align:center;font-size:var(--fs-sm);color:var(--red-dark)">${'◆'.repeat(cur) || '—'}</span>
      <button onclick="adjPE('${kind}','${name}',1)" ${canPlus?'':'aria-disabled="true"'} aria-label="Raise ${name}" style="width:40px;height:40px;border:1px solid var(--red);background:${canPlus?'var(--pure-white)':'var(--bg-deep)'};color:${canPlus?'var(--red)':'var(--text-faint)'};border-radius:var(--r-sm);font-weight:700;cursor:${canPlus?'pointer':'not-allowed'}">+</button>
      <span style="min-width:42px;font-size:var(--fs-xs);color:var(--text-faint);text-align:right">${nextCost ? `${nextCost}pt` : 'MAX'}</span>
    `;
    list.appendChild(row);
  };

  const header = (text) => {
    const h = document.createElement('div');
    h.style.cssText = 'font-size:var(--fs-xs);color:var(--red);text-transform:uppercase;letter-spacing:1px;font-weight:700;padding:10px 2px 4px';
    h.textContent = text;
    list.appendChild(h);
  };

  header('Strength Skills');
  SKILLS.str.forEach(s => makeRow(s, 'skill'));
  header('Heart Skills');
  SKILLS.hrt.forEach(s => makeRow(s, 'skill'));
  header('Wits Skills');
  SKILLS.wit.forEach(s => makeRow(s, 'skill'));
  header('Combat Proficiencies');
  COMBAT_PROFS.forEach(p => makeRow(p, 'prof'));
}

function adjPE(kind, name, delta) {
  const cur = kind === 'skill' ? (char.skills[name]?.rating || 0) : (char.profs[name] || 0);
  const base = kind === 'skill' ? (char.skillsBaseline?.[name] || 0) : (char.profsBaseline?.[name] || 0);
  const cap = kind === 'skill' ? 4 : 3;
  const costs = kind === 'skill' ? SKILL_PE_COST : PROF_PE_COST;
  const spent = parseInt(char.peSpent) || 0;

  if (delta > 0) {
    const newRank = cur + 1;
    if (newRank > cap) {
      alertStyled('During character creation a ' + (kind === 'skill' ? 'Skill' : 'Combat Proficiency') +
        ' can be raised no higher than <strong>' + cap + '</strong>. <strong>' + escapeHtml(name) + '</strong> is already there.<br><br>' +
        'You can push it further later in play, by spending experience during a Fellowship Phase.', '⚠️ Creation cap reached');
      return;
    }
    const cost = costs[newRank];
    if (cost === 0) {
      alertStyled('<strong>' + escapeHtml(name) + '</strong> cannot be raised any further at character creation.', '⚠️ Not available yet');
      return;
    }
    if (spent + cost > getPEBudget()) {
      alert(`Need ${cost} PE; only ${getPEBudget() - spent} remaining.`);
      return;
    }
    if (kind === 'skill') {
      if (!char.skills[name]) char.skills[name] = { rating: 0, favoured: false };
      char.skills[name].rating = newRank;
    } else {
      char.profs[name] = newRank;
    }
    char.peSpent = spent + cost;
  } else {
    if (cur <= base) {
      alertStyled('<strong>' + escapeHtml(name) + '</strong> is already at the rank your <strong>Heroic Culture</strong> grants for free — you cannot go below it.<br><br>Previous Experience only buys ranks <em>above</em> that starting point.', '⚠️ Culture minimum');
      return;
    }
    const refund = costs[cur];
    if (kind === 'skill') char.skills[name].rating = cur - 1;
    else char.profs[name] = cur - 1;
    char.peSpent = Math.max(0, spent - refund);
  }
  saveCharacter();
  render();
}

async function resetPE() {
  if (!await confirmStyled('Reset all PE spending? Skills and Combat Proficiencies will revert to Culture defaults.', undefined, {yes:'Reset spending', no:'Keep it'})) return;
  Object.keys(char.skillsBaseline || {}).forEach(s => {
    if (char.skills[s]) char.skills[s].rating = char.skillsBaseline[s];
  });
  Object.keys(char.profsBaseline || {}).forEach(p => {
    char.profs[p] = char.profsBaseline[p];
  });
  char.peSpent = 0;
  saveCharacter();
  render();
}

/* ---------- REWARD APPLY-TO FLOW ---------- */
let pendingReward = null;  // { name, source: 'starting' | 'new', rewardObj }

function getCompatibleTargets(rewardName) {
  const w = char.weapons || [];
  const armourEquipped = (parseInt(char.armourProt) || 0) > 0;
  const helmEquipped = (parseInt(char.helmProt) || 0) > 0;
  const shieldEquipped = (parseInt(char.shieldBase) || 0) > 0;
  const targets = [];

  if (['Fell', 'Grievous', 'Keen'].includes(rewardName)) {
    w.forEach((wpn, i) => targets.push({ kind: 'weapon', idx: i, label: wpn.name || `Weapon ${i+1}`, info: `Dmg ${wpn.dmg||'?'} · Inj ${wpn.inj||'?'}` }));
  }
  if (rewardName === 'Close-fitting') {
    if (armourEquipped) targets.push({ kind: 'armour', idx: -1, label: char.armourNotes || 'Body Armour', info: `Prot ${char.armourProt}d` });
    if (helmEquipped) targets.push({ kind: 'helm', idx: -1, label: 'Helm', info: `Prot ${char.helmProt}d` });
  }
  if (rewardName === 'Cunning Make') {
    if (armourEquipped) targets.push({ kind: 'armour', idx: -1, label: char.armourNotes || 'Body Armour', info: `Load ${char.armourLoad}` });
    if (helmEquipped) targets.push({ kind: 'helm', idx: -1, label: 'Helm', info: `Load ${char.helmLoad}` });
    if (shieldEquipped) targets.push({ kind: 'shield', idx: -1, label: char.shieldNotes || 'Shield', info: `Load ${char.shieldLoad}` });
  }
  if (rewardName === 'Reinforced') {
    if (shieldEquipped) targets.push({ kind: 'shield', idx: -1, label: char.shieldNotes || 'Shield', info: `Parry +${char.shieldBase}` });
  }
  return targets;
}

function promptApplyReward(rewardName, source) {
  const r = REWARDS.find(x => x.name === rewardName);
  if (!r) return;
  const targets = getCompatibleTargets(rewardName);
  if (targets.length === 0) {
    requireStep(`<strong>${escapeHtml(rewardName)}</strong> is an upgrade applied to a piece of gear — and you have no <strong>${escapeHtml(r.type)}</strong> equipped for it to improve.<br><br>Equip that gear on <strong>Hero → Gear</strong>, then pick this Reward again.`,
      'gear', 'war-gear-card', '⚠️ Nothing to apply it to');
    return false;
  }
  pendingReward = { name: rewardName, source, rewardObj: r };
  document.getElementById('apply-reward-title').textContent = `Apply ${rewardName} to…`;
  document.getElementById('apply-reward-desc').textContent = r.desc;
  const list = document.getElementById('apply-reward-targets');
  list.innerHTML = '';
  targets.forEach(t => {
    const btn = document.createElement('button');
    btn.style.cssText = 'background:var(--card-bg);color:var(--ink);text-align:left;padding:10px 12px;font-size:var(--fs-sm);border:1px solid var(--border);border-radius:var(--r-sm);cursor:pointer;display:block;width:100%';
    btn.innerHTML = `<strong>${t.label}</strong> <span style="float:right;color:var(--red);font-size:var(--fs-xs)">${t.info}</span><br><small style="color:var(--text-faint);text-transform:uppercase">${t.kind}</small>`;
    btn.onclick = () => confirmApplyReward(t);
    list.appendChild(btn);
  });
  document.getElementById('apply-reward-overlay').classList.add('show');
  return true;
}

function cancelApplyReward() {
  pendingReward = null;
  document.getElementById('apply-reward-overlay').classList.remove('show');
}

function confirmApplyReward(target) {
  if (!pendingReward) return;
  const rewardName = pendingReward.name;
  const r = pendingReward.rewardObj;
  applyRewardStats(rewardName, target);
  // Push to rewardsList
  if (!Array.isArray(char.rewardsList)) char.rewardsList = [];
  char.rewardsList.push({
    name: r.name, type: r.type, desc: r.desc,
    appliedKind: target.kind, appliedIdx: target.idx,
    appliedLabel: target.label
  });
  if (pendingReward.source === 'starting') char.startingReward = rewardName;
  // The claim is spent here, at the moment the Reward is actually received.
  if (pendingReward.source === 'new') char.pendingRewards = Math.max(0, (parseInt(char.pendingRewards) || 0) - 1);
  pendingReward = null;
  document.getElementById('apply-reward-overlay').classList.remove('show');
  saveCharacter();
  render();
}

// Bump injury value, handling "16/18" → "18/20" form
function bumpInjury(str, delta) {
  if (!str) return String(delta);
  const parts = String(str).split('/');
  return parts.map(p => {
    const n = parseInt(p);
    return isNaN(n) ? p : String(n + delta);
  }).join('/');
}

function applyRewardStats(rewardName, target) {
  if (target.kind === 'weapon') {
    const w = char.weapons[target.idx];
    if (!w.rewards) w.rewards = [];
    w.rewards.push(rewardName);
    if (rewardName === 'Fell')     w.inj = bumpInjury(w.inj, 2);
    if (rewardName === 'Grievous') w.dmg = String((parseInt(w.dmg) || 0) + 1);
    // Keen: tag only
  } else if (target.kind === 'armour') {
    if (!Array.isArray(char.armourRewards)) char.armourRewards = [];
    char.armourRewards.push(rewardName);
    if (rewardName === 'Cunning Make') char.armourLoad = Math.max(0, (parseInt(char.armourLoad) || 0) - 2);
    // Close-fitting: tag only
  } else if (target.kind === 'helm') {
    if (!Array.isArray(char.helmRewards)) char.helmRewards = [];
    char.helmRewards.push(rewardName);
    if (rewardName === 'Cunning Make') char.helmLoad = Math.max(0, (parseInt(char.helmLoad) || 0) - 2);
  } else if (target.kind === 'shield') {
    if (!Array.isArray(char.shieldRewards)) char.shieldRewards = [];
    char.shieldRewards.push(rewardName);
    if (rewardName === 'Cunning Make') char.shieldLoad = Math.max(0, (parseInt(char.shieldLoad) || 0) - 2);
    if (rewardName === 'Reinforced') {
      char.shieldBase = (parseInt(char.shieldBase) || 0) + 1;
      char.shieldTotal = (parseInt(char.shieldTotal) || 0) + 1;
    }
  }
}

function revertRewardStats(rewardName, appliedKind, appliedIdx) {
  if (appliedKind === 'weapon') {
    const w = char.weapons[appliedIdx];
    if (!w) return;
    if (Array.isArray(w.rewards)) w.rewards = w.rewards.filter(x => x !== rewardName);
    if (rewardName === 'Fell')     w.inj = bumpInjury(w.inj, -2);
    if (rewardName === 'Grievous') w.dmg = String(Math.max(0, (parseInt(w.dmg) || 0) - 1));
  } else if (appliedKind === 'armour') {
    char.armourRewards = (char.armourRewards || []).filter(x => x !== rewardName);
    if (rewardName === 'Cunning Make') char.armourLoad = (parseInt(char.armourLoad) || 0) + 2;
  } else if (appliedKind === 'helm') {
    char.helmRewards = (char.helmRewards || []).filter(x => x !== rewardName);
    if (rewardName === 'Cunning Make') char.helmLoad = (parseInt(char.helmLoad) || 0) + 2;
  } else if (appliedKind === 'shield') {
    char.shieldRewards = (char.shieldRewards || []).filter(x => x !== rewardName);
    if (rewardName === 'Cunning Make') char.shieldLoad = (parseInt(char.shieldLoad) || 0) + 2;
    if (rewardName === 'Reinforced') {
      char.shieldBase = Math.max(0, (parseInt(char.shieldBase) || 0) - 1);
      char.shieldTotal = Math.max(0, (parseInt(char.shieldTotal) || 0) - 1);
    }
  }
}

function removeRewardByName(name) {
  if (!Array.isArray(char.rewardsList)) return;
  const idx = char.rewardsList.findIndex(r => r.name === name);
  if (idx < 0) return;
  const r = char.rewardsList[idx];
  revertRewardStats(r.name, r.appliedKind, r.appliedIdx);
  char.rewardsList.splice(idx, 1);
}

/* ---------- FAVOURED SKILLS ---------- */
function refreshFavoured() {
  // Clear all existing favoured flags
  Object.keys(char.skills || {}).forEach(name => {
    if (char.skills[name]) char.skills[name].favoured = false;
  });
  // Re-apply from authoritative sources
  const all = []
    .concat(char.cultureFavoured ? [char.cultureFavoured] : [])
    .concat(Array.isArray(char.callingFavoured) ? char.callingFavoured : [])
    .concat(Array.isArray(char.masteryFavoured) ? char.masteryFavoured : []);
  all.forEach(name => {
    if (!char.skills[name]) char.skills[name] = { rating: 0, favoured: true };
    else char.skills[name].favoured = true;
  });
}

function renderFavouredPicker() {
  const card = document.getElementById('favoured-card');
  if (!card) return;
  if (!char.culture && !char.calling && (!char.virtuesList || !char.virtuesList.some(v=>v.name==='Mastery'))) {
    card.style.display = 'none';
    return;
  }
  card.style.display = 'block';

  let html = '';

  // Culture: pick 1 of 2 underlined
  if (char.culture && CULTURES[char.culture]) {
    const opts = CULTURES[char.culture].favouredChoice;
    html += `<div style="margin-bottom:12px"><strong style="color:var(--red-dark);font-size:var(--fs-sm)">Culture Favoured (pick 1)</strong><div style="display:flex;gap:8px;margin-top:6px">`;
    opts.forEach(s => {
      const picked = char.cultureFavoured === s;
      html += `<button onclick="setCultureFavoured('${s}')" style="flex:1;padding:10px;border:1px solid ${picked?'var(--red)':'var(--border)'};background:${picked?'var(--gold-soft)':'var(--pure-white)'};border-radius:var(--r-sm);cursor:pointer;font-weight:${picked?700:400}">${s}${picked?' ✓':''}</button>`;
    });
    html += `</div></div>`;
  }

  // Calling: pick 2 of 3
  if (char.calling && CALLINGS[char.calling]) {
    const opts = CALLINGS[char.calling].favoured;
    const picked = char.callingFavoured || [];
    html += `<div style="margin-bottom:12px"><strong style="color:var(--red-dark);font-size:var(--fs-sm)">Calling Favoured (pick 2)</strong><div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap">`;
    opts.forEach(s => {
      const isOn = picked.includes(s);
      const disabled = !isOn && picked.length >= 2;
      // A full pick is shown dashed, still readable and still tappable: it says why (GOTCHA 21; its
      // words faded to near-invisible, panel 2026-12-26).
      html += `<button ${disabled?'aria-disabled="true"':''} onclick="toggleCallingFavoured('${s}')" style="flex:1;min-width:90px;padding:10px;border:1px ${disabled?'dashed':'solid'} ${isOn?'var(--red)':'var(--border)'};background:${isOn?'var(--gold-soft)':disabled?'var(--bg-deep)':'var(--pure-white)'};color:${disabled?'var(--text-muted)':'inherit'};border-radius:var(--r-sm);cursor:pointer;font-weight:${isOn?700:400}">${s}${isOn?' ✓':''}</button>`;
    });
    html += `</div><p class="hint" style="text-align:left;margin:6px 0">Selected: ${picked.length}/2</p></div>`;
  }

  // Mastery: pick 2 of all 18 skills (only if Mastery virtue owned)
  if (Array.isArray(char.virtuesList) && char.virtuesList.some(v => v.name === 'Mastery')) {
    const picked = char.masteryFavoured || [];
    html += `<div><strong style="color:var(--red-dark);font-size:var(--fs-sm)">Mastery Virtue Favoured (pick 2)</strong><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px;margin-top:6px">`;
    [...SKILLS.str, ...SKILLS.hrt, ...SKILLS.wit].forEach(s => {
      const isOn = picked.includes(s);
      const disabled = !isOn && picked.length >= 2;
      html += `<button ${disabled?'aria-disabled="true"':''} onclick="toggleMasteryFavoured('${s}')" style="padding:8px;border:1px ${disabled?'dashed':'solid'} ${isOn?'var(--red)':'var(--border)'};background:${isOn?'var(--gold-soft)':disabled?'var(--bg-deep)':'var(--pure-white)'};color:${disabled?'var(--text-muted)':'inherit'};border-radius:var(--r-sm);cursor:pointer;font-size:var(--fs-xs);font-weight:${isOn?700:400}">${s}${isOn?' ✓':''}</button>`;
    });
    html += `</div><p class="hint" style="text-align:left;margin:6px 0">Selected: ${picked.length}/2</p></div>`;
  }

  document.getElementById('favoured-content').innerHTML = html;
}

function setCultureFavoured(name) {
  char.cultureFavoured = (char.cultureFavoured === name) ? '' : name;
  refreshFavoured();
  saveCharacter();
  render();
}

function toggleCallingFavoured(name) {
  if (!Array.isArray(char.callingFavoured)) char.callingFavoured = [];
  const idx = char.callingFavoured.indexOf(name);
  if (idx >= 0) char.callingFavoured.splice(idx, 1);
  else if (char.callingFavoured.length < 2) char.callingFavoured.push(name);
  else {
    // Silently refusing the third pick left a new player tapping a dead button with no idea why.
    alertStyled('Your <strong>Calling</strong> grants <strong>2</strong> Favoured skills and you have already chosen both.<br><br>Tap one of your current picks to un-choose it first, then pick this one.', '⚠️ Already picked 2');
    return;
  }
  refreshFavoured();
  saveCharacter();
  render();
}

function toggleMasteryFavoured(name) {
  if (!Array.isArray(char.masteryFavoured)) char.masteryFavoured = [];
  const idx = char.masteryFavoured.indexOf(name);
  if (idx >= 0) char.masteryFavoured.splice(idx, 1);
  else if (char.masteryFavoured.length < 2) char.masteryFavoured.push(name);
  else {
    alertStyled('The <strong>Mastery</strong> virtue grants <strong>2</strong> extra Favoured skills and you have already chosen both.<br><br>Tap one of your current picks to un-choose it first.', '⚠️ Already picked 2');
    return;
  }
  refreshFavoured();
  saveCharacter();
  render();
}

/* ---------- SPEND XP MODAL ---------- */
// In-game XP costs: index = new rank, value = cost. Same scale for Skills/Profs/Valour/Wisdom.
const XP_COST_TO_REACH = [0, 4, 8, 12, 20, 26, 30];

function openSpendXP(mode) {
  document.getElementById('spend-xp-overlay').classList.add('show');
  document.getElementById('spend-xp-title').textContent = mode === 'skill' ? 'Spend Skill Points' : 'Spend Adventure Points';
  renderSpendXP(mode);
}
function closeSpendXP() {
  document.getElementById('spend-xp-overlay').classList.remove('show');
  // Back on the Fellowship wizard's step 3: show the points that are left, not the ones you had.
  if (typeof fpState !== 'undefined' && fpState && fpState.step === 3 && typeof fpRenderStep3 === 'function') fpRenderStep3();
}

function fpSpendBlocker(group, label) {
  // Returns a reason string if blocked, or null if allowed. Only enforces when FP mode is active.
  if (!char.fpModeActive) return null;
  if (!char.fpSpend) char.fpSpend = { skills: {}, profs: {}, valour: 0, wisdom: 0 };
  if (group === 'skill' && char.fpSpend.skills[label]) {
    return `Already raised "${label}" this Fellowship Phase (1 rank per Skill per FP).`;
  }
  if (group === 'prof' && char.fpSpend.profs[label]) {
    return `Already raised "${label}" this Fellowship Phase (1 rank per Combat Proficiency per FP).`;
  }
  if (group === 'valour') {
    if (char.fpSpend.valour > 0) return `Already raised Valour this Fellowship Phase — one rank per phase.`;
    if (char.fpSpend.wisdom > 0) return `Already raised Wisdom this Fellowship Phase — Valour and Wisdom are exclusive per phase.`;
  }
  if (group === 'wisdom') {
    if (char.fpSpend.wisdom > 0) return `Already raised Wisdom this Fellowship Phase — one rank per phase.`;
    if (char.fpSpend.valour > 0) return `Already raised Valour this Fellowship Phase — Valour and Wisdom are exclusive per phase.`;
  }
  return null;
}

function fpSpendRecord(group, label) {
  if (!char.fpModeActive) return;
  if (!char.fpSpend) char.fpSpend = { skills: {}, profs: {}, valour: 0, wisdom: 0 };
  if (group === 'skill') char.fpSpend.skills[label] = true;
  if (group === 'prof') char.fpSpend.profs[label] = true;
  if (group === 'valour') char.fpSpend.valour = (char.fpSpend.valour || 0) + 1;
  if (group === 'wisdom') char.fpSpend.wisdom = (char.fpSpend.wisdom || 0) + 1;
}

function renderSpendXP(mode) {
  const budgetEl = document.getElementById('spend-xp-budget');
  const list = document.getElementById('spend-xp-list');
  list.innerHTML = '';
  const sp = parseInt(char.skillPts) || 0;
  const ap = parseInt(char.advPts) || 0;
  const available = mode === 'skill' ? sp : ap;
  const fpHint = char.fpModeActive
    ? `<br><small style="color:var(--gold);font-weight:600">In this Fellowship Phase you may raise each skill or weapon skill by one rank, and Valour or Wisdom, not both. Already spent: ${Object.keys(char.fpSpend?.skills || {}).length} skill rank(s), ${Object.keys(char.fpSpend?.profs || {}).length} prof rank(s)${char.fpSpend?.valour ? ', Valour' : ''}${char.fpSpend?.wisdom ? ', Wisdom' : ''}.</small>`
    : `<br><small style="color:var(--text-muted)">Outside a Fellowship Phase, so no per-phase limits apply. By the rules, points are spent at the end of an adventure.</small>`;
  // Say why every row reads "Need 4 pts" when you hold 3: the cheapest rank costs 4 (understand 2026-12-24).
  const cheapest = XP_COST_TO_REACH[1];
  const short = available < cheapest ? `<br><small style="color:var(--text-muted)">Raising a ${mode === 'skill' ? 'skill' : 'weapon skill, Valour or Wisdom'} costs ${cheapest} points or more; you have ${available}. Keep them — they add up as you play.</small>` : '';
  budgetEl.innerHTML = (mode === 'skill' ? `Available: ${sp} Skill Points` : `Available: ${ap} Adventure Points`) + short + fpHint;

  const makeRow = (label, currentRank, maxRank, onUpgrade, group) => {
    const newRank = currentRank + 1;
    const cost = (newRank <= maxRank) ? XP_COST_TO_REACH[newRank] : null;
    const fpBlock = cost !== null ? fpSpendBlocker(group, label) : null;
    const can = cost !== null && available >= cost && !fpBlock;
    const row = document.createElement('div');
    row.className = 'xp-row' + (fpBlock ? ' blocked' : '');
    // Say what the button buys, in words: "Raise to 2 · 8 pts" — not a bare "8 pts" bar.
    const pips = n => '<span class="pipset">' + Array.from({ length: Math.max(maxRank, newRank) }, (_, i) =>
      `<i class="${i < currentRank ? 'on' : (i === currentRank && cost !== null ? 'next' : '')}"></i>`).join('') + '</span>';
    let status;
    if (cost === null) status = 'At maximum';
    else if (fpBlock) status = 'Not this phase';
    else if (!can) status = `Costs ${cost} pts — you have ${available}`;
    else status = `Raise to ${newRank} · ${cost} pts`;
    const fpBlockHint = fpBlock ? `<div class="xp-why">${fpBlock}</div>` : '';
    row.innerHTML = `
      <div class="xp-main">
        <div class="xp-name">${label}</div>
        <div class="xp-pips">${pips()}<span class="xp-rank">${currentRank ? 'rank ' + currentRank : 'untrained'}</span></div>
        ${fpBlockHint}
      </div>
      <button class="xp-buy${can ? '' : ' off'}" ${can ? '' : 'aria-disabled="true"'} title="${fpBlock || ''}">${status}</button>
    `;
    const btn = row.querySelector('button');
    // Never disabled (GOTCHA 21): a tap on a row you cannot buy says why.
    if (!can) btn.onclick = () => { if (typeof showToast === 'function') showToast(fpBlock ? String(fpBlock).replace(/<[^>]+>/g, '') : status); };
    if (can) btn.onclick = () => {
      onUpgrade(cost);
      fpSpendRecord(group, label);
      // Rank-ups bought here never touch adj(), so the Campaign Timeline never saw them — an
      // adventure's worth of advancement produced one line. This is the funnel for all four kinds.
      if (typeof logTimeline === 'function') {
        const what = group === 'valour' ? 'Valour' : group === 'wisdom' ? 'Wisdom' : label;
        logTimeline('rank', `${what} raised to ${newRank} (${cost} ${group === 'skill' ? 'Skill' : 'Adventure'} Points).`);
      }
      closeSpendXP();
    };
    list.appendChild(row);
  };

  const header = (txt) => {
    const h = document.createElement('div');
    h.className = 'xp-head';
    h.textContent = txt;
    list.appendChild(h);
  };

  if (mode === 'skill') {
    ['str', 'hrt', 'wit'].forEach(attr => {
      header(({str:'Strength', hrt:'Heart', wit:'Wits'})[attr] + ' Skills');
      SKILLS[attr].forEach(name => {
        const cur = char.skills[name]?.rating || 0;
        makeRow(name, cur, 6, (cost) => {
          char.skillPts = sp - cost;
          if (!char.skills[name]) char.skills[name] = { rating: 0, favoured: false };
          char.skills[name].rating = cur + 1;
          saveCharacter(); render();
        }, 'skill');
      });
    });
  } else {
    header('Combat Proficiencies');
    COMBAT_PROFS.forEach(name => {
      const cur = char.profs[name] || 0;
      makeRow(name, cur, 6, (cost) => {
        char.advPts = ap - cost;
        char.profs[name] = cur + 1;
        saveCharacter(); render();
      }, 'prof');
    });
    header('Valour & Wisdom');
    makeRow('Valour', char.valour || 1, 6, (cost) => {
      char.advPts = ap - cost;
      char.valour = (char.valour || 1) + 1;
      // Owed until actually chosen. Both pickers carry a "Skip for now" button and nothing
      // reopened them, so a rank-up you dismissed cost the AP and gave nothing back.
      char.pendingRewards = (parseInt(char.pendingRewards) || 0) + 1;
      saveCharacter(); render();
      openNewReward();
    }, 'valour');
    makeRow('Wisdom', char.wisdom || 1, 6, (cost) => {
      char.advPts = ap - cost;
      char.wisdom = (char.wisdom || 1) + 1;
      char.pendingVirtues = (parseInt(char.pendingVirtues) || 0) + 1;
      saveCharacter(); render();
      openNewVirtue();
    }, 'wisdom');
  }
}

/** Back-fill the 1h/2h Injury split on a weapon that did not come through `pickWeapon`.
    The split was only ever written by the picker, so every one of the 13 pre-generated heroes
    carried e.g. a Long Sword whose own Notes read "Injury 18 when used 2-handed" and no control
    to do it with — the grip button was gated on data only the picker produced. The catalogue
    knows which weapons are versatile; match by name and fill it in. */
function _ensureGripData(w) {
  if (!w || !w.name || (w.inj1h && w.inj2h)) return;
  const cat = (typeof WEAPONS !== 'undefined') ? WEAPONS.find(x => x.name === w.name) : null;
  if (!cat || !String(cat.inj).includes('/')) return;
  const parts = String(cat.inj).split('/');
  w.inj1h = parts[0].trim();
  w.inj2h = parts[1].trim();
  if (!w.grip) w.grip = (String(w.inj).trim() === w.inj2h) ? '2h' : '1h';
  if (!w.inj) w.inj = w.grip === '2h' ? w.inj2h : w.inj1h;
}

/* ---------- NEW REWARD / VIRTUE PROMPTS ---------- */

/** A rank-up owes you a Reward or a Virtue. Both pickers offer "Skip for now", and until this
    existed nothing anywhere could reopen them — the rank was paid for and the payoff vanished.
    `renderOwedPicks()` puts a standing claim button in the Advancement card until you take it. */
function renderOwedPicks() {
  const host = document.getElementById('owed-picks');
  if (!host) return;
  const r = parseInt(char.pendingRewards) || 0;
  const v = parseInt(char.pendingVirtues) || 0;
  if (r + v <= 0) { host.style.display = 'none'; host.innerHTML = ''; return; }
  host.style.display = 'block';
  host.innerHTML =
    '<p class="hint" style="text-align:left;margin:0 0 6px;line-height:1.5">' +
    `<strong>You have earned ${r ? `${r} Reward${r > 1 ? 's' : ''}` : ''}${r && v ? ' and ' : ''}` +
    `${v ? `${v} Virtue${v > 1 ? 's' : ''}` : ''}</strong> that ${r + v > 1 ? 'have' : 'has'} not been chosen yet. ` +
    'Ranks of Valour grant a Reward; ranks of Wisdom grant a Virtue.</p>' +
    (r ? `<button class="add-row-btn" style="width:100%;background:var(--gold);color:var(--ink);margin-bottom:4px" onclick="openNewReward()">🎁 Choose your Reward${r > 1 ? ` (${r} owed)` : ''}</button>` : '') +
    (v ? `<button class="add-row-btn" style="width:100%;background:var(--gold);color:var(--ink)" onclick="openNewVirtue()">✨ Choose your Virtue${v > 1 ? ` (${v} owed)` : ''}</button>` : '');
}
function openNewReward() {
  const list = document.getElementById('new-reward-list');
  list.innerHTML = '';
  REWARDS.forEach(r => {
    const row = document.createElement('button');
    row.style.cssText = 'background:var(--card-bg);color:var(--ink);text-align:left;padding:10px 12px;font-size:var(--fs-sm);border:1px solid var(--border);border-radius:var(--r-sm);cursor:pointer;display:block;width:100%;line-height:1.4;';
    row.innerHTML = `<strong>${r.name}</strong> <span style="float:right;color:var(--red);font-size:var(--fs-xs)">${r.type}</span><br><small style="color:var(--text-muted)">${r.desc}</small>`;
    row.onclick = () => pickNewReward(r.name);
    list.appendChild(row);
  });
  document.getElementById('new-reward-overlay').classList.add('show');
}
function closeNewReward() { document.getElementById('new-reward-overlay').classList.remove('show'); }

function pickNewReward(name) {
  closeNewReward();
  // Do NOT decrement `pendingRewards` here — the Reward is not yours until the apply step
  // completes, and cancelling that dialog used to leave you with neither the Reward nor the
  // claim. `confirmApplyReward` spends the claim; anything else leaves it standing.
  promptApplyReward(name, 'new');
}

function syncRewardsText() {
  if (!Array.isArray(char.rewardsList)) char.rewardsList = [];
  char.rewards = char.rewardsList.map(r => `${r.name} (${r.type})${r.appliedTo ? ' → '+r.appliedTo : ''} — ${r.desc}`).join('\n');
}

function openNewVirtue() {
  const list = document.getElementById('new-virtue-list');
  list.innerHTML = '';
  const renderGroup = (label, items) => {
    const h = document.createElement('div');
    h.style.cssText = 'font-size:var(--fs-xs);color:var(--red);text-transform:uppercase;letter-spacing:1px;font-weight:700;padding:6px 2px 2px';
    h.textContent = label;
    list.appendChild(h);
    items.forEach(v => {
      // Skip already-owned virtues
      if (Array.isArray(char.virtuesList) && char.virtuesList.some(x => x.name === v.name)) return;
      const row = document.createElement('button');
      row.style.cssText = 'background:var(--card-bg);color:var(--ink);text-align:left;padding:10px 12px;font-size:var(--fs-sm);border:1px solid var(--border);border-radius:var(--r-sm);cursor:pointer;display:block;width:100%;line-height:1.4;';
      row.innerHTML = `<strong>${v.name}</strong><br><small style="color:var(--text-muted)">${v.desc}</small>`;
      row.onclick = () => pickNewVirtue(v.name);
      list.appendChild(row);
    });
  };
  renderGroup('Generic', VIRTUES_GENERIC);
  if (char.culture && CULTURAL_VIRTUES[char.culture]) renderGroup(char.culture, CULTURAL_VIRTUES[char.culture]);
  document.getElementById('new-virtue-overlay').classList.add('show');
}
function closeNewVirtue() { document.getElementById('new-virtue-overlay').classList.remove('show'); }

function pickNewVirtue(name) {
  const v = findVirtue(name);
  if (!v) return;
  if (!Array.isArray(char.virtuesList)) char.virtuesList = [];
  char.virtuesList.push({ name: v.name, desc: v.desc });
  if (v.effect) {
    Object.entries(v.effect).forEach(([k, val]) => {
      char[k] = (parseInt(char[k]) || 0) + val;
      if (k === 'endBonusVirtue') { char.endMax = (parseInt(char.endMax) || 0) + val; char.endCur = (parseInt(char.endCur) || 0) + val; }
      if (k === 'hopeBonusVirtue') { char.hopeMax = (parseInt(char.hopeMax) || 0) + val; char.hopeCur = (parseInt(char.hopeCur) || 0) + val; }
    });
  }
  syncVirtuesText();
  char.pendingVirtues = Math.max(0, (parseInt(char.pendingVirtues) || 0) - 1);
  saveCharacter();
  render();
  closeNewVirtue();
}

function syncVirtuesText() {
  if (!Array.isArray(char.virtuesList)) char.virtuesList = [];
  char.virtues = char.virtuesList.map(v => `${v.name} — ${v.desc}`).join('\n');
}

/* ---------- DISTINCTIVE FEATURES PICKER ---------- */
function renderFeaturesPicker() {
  const card = document.getElementById('features-card');
  if (!card) return;
  if (!char.culture || !CULTURES[char.culture]) { card.style.display = 'none'; return; }
  card.style.display = 'block';

  const c = CULTURES[char.culture];
  const cultureFeats = c.features.split(',').map(s => s.trim());
  const picked = char.featuresPicked || [];

  const list = document.getElementById('features-checklist');
  list.innerHTML = '';
  cultureFeats.forEach(f => {
    const isPicked = picked.includes(f);
    const disabled = !isPicked && picked.length >= 2;
    // A real button (keyboard, switch and screen-reader users could not pick a plain text row).
    // One not allowed yet stays pressable so it can say why (GOTCHA 21).
    const row = document.createElement('button');
    row.type = 'button'; row.className = 'pick-row';
    row.setAttribute('aria-pressed', isPicked ? 'true' : 'false');
    row.style.cssText = `display:flex;align-items:center;gap:10px;padding:8px;width:100%;text-align:left;background:none;border:0;color:inherit;font:inherit;cursor:pointer;opacity:${disabled?0.6:1}`;
    row.innerHTML = `
      <span class="fav-check ${isPicked ? 'checked' : ''}" aria-hidden="true"></span>
      <span style="font-size:var(--fs-md)">${f}</span>
    `;
    row.onclick = () => toggleFeature(f);
    list.appendChild(row);
  });

  // Show calling feature summary
  const summary = document.getElementById('features-summary');
  if (char.calling && CALLINGS[char.calling]) {
    summary.style.display = 'block';
    let callFeat = CALLINGS[char.calling].feature;
    if (char.calling === 'Champion' && char.enemyLore) callFeat = `Enemy-Lore (${char.enemyLore})`;
    summary.innerHTML = `<strong>Auto from ${char.calling}:</strong> ${callFeat}<br><strong>Picked:</strong> ${picked.length ? picked.join(', ') : '— none yet —'} ${picked.length === 2 ? '✓' : `(${picked.length}/2)`}`;

  } else {
    summary.style.display = 'block';
    summary.innerHTML = `<strong>Picked:</strong> ${picked.length ? picked.join(', ') : '— none yet —'} ${picked.length === 2 ? '✓' : `(${picked.length}/2)`}<br><em>Pick a Calling to auto-add its Distinctive Feature.</em>`;
  }

  // Champion Enemy-Lore subject sub-picker (rendered into dedicated container — no duplicates)
  const eloContainer = document.getElementById('enemy-lore-picker');
  if (eloContainer) {
    if (char.calling === 'Champion') {
      eloContainer.innerHTML = '<div style="margin-top:12px;padding:10px;background:var(--gold-soft);border:1px solid var(--gold);border-radius:var(--r-sm)"><strong style="color:var(--red-dark);font-size:var(--fs-sm)">Champion — Enemy-Lore Subject (pick 1)</strong><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' +
        ENEMY_LORE_TYPES.map(e => {
          const isOn = char.enemyLore === e;
          return `<button onclick="setEnemyLore('${e}')" style="padding:8px 10px;border:1px solid ${isOn?'var(--red)':'var(--border)'};background:${isOn?'var(--gold-soft)':'var(--pure-white)'};border-radius:var(--r-sm);font-size:var(--fs-xs);font-weight:${isOn?700:400};cursor:pointer">${e}${isOn?' ✓':''}</button>`;
        }).join('') + '</div></div>';
    } else {
      eloContainer.innerHTML = '';
    }
  }
}

function toggleFeature(f) {
  if (!Array.isArray(char.featuresPicked)) char.featuresPicked = [];
  const idx = char.featuresPicked.indexOf(f);
  if (idx >= 0) char.featuresPicked.splice(idx, 1);
  else if (char.featuresPicked.length < 2) char.featuresPicked.push(f);
  else { alertStyled('Your culture gives you <strong>2</strong> Distinctive Features and you have chosen both.<br><br>Tap one of your picks to un-choose it first, then pick this one.', 'Already picked 2'); return; }
  rebuildFeaturesText();
  saveCharacter();
  renderFeaturesPicker();
  // Reflect on Character tab
  const charField = document.querySelector('[data-field="features"]');
  if (charField) charField.value = char.features;
}

function rebuildFeaturesText() {
  const picked = (char.featuresPicked || []).join(', ');
  let callingFeat = '';
  if (char.calling && CALLINGS[char.calling]) {
    let featText = CALLINGS[char.calling].feature;
    if (char.calling === 'Champion' && char.enemyLore) {
      featText = `Enemy-Lore (${char.enemyLore})`;
    }
    callingFeat = `[${char.calling}: ${featText}]`;
  }
  char.features = [picked, callingFeat].filter(Boolean).join('\n');
}

function setEnemyLore(name) {
  char.enemyLore = (char.enemyLore === name) ? '' : name;
  rebuildFeaturesText();
  saveCharacter();
  render();
}

/* ---------- REWARDS PICKER ---------- */
function renderRewardsPicker() {
  const list = document.getElementById('rewards-list');
  if (!list) return;
  list.innerHTML = '';
  REWARDS.forEach(r => {
    const picked = char.startingReward === r.name;
    const row = document.createElement('div');
    row.style.cssText = `display:flex;align-items:flex-start;gap:10px;padding:10px;cursor:pointer;border:1px solid ${picked?'var(--red)':'var(--border)'};border-radius:var(--r-sm);margin-bottom:6px;background:${picked?'var(--gold-soft)':'var(--pure-white)'}`;
    row.innerHTML = `
      <div class="fav-check ${picked ? 'checked' : ''}" style="flex-shrink:0;margin-top:2px"></div>
      <div style="flex:1">
        <strong>${r.name}</strong> <span style="color:var(--red);font-size:var(--fs-xs)">(${r.type})</span><br>
        <small style="color:var(--text-muted);font-size:var(--fs-xs)">${r.desc}</small>
      </div>
    `;
    row.onclick = () => pickReward(r.name);
    list.appendChild(row);
  });
}

function pickReward(name) {
  if (!Array.isArray(char.rewardsList)) char.rewardsList = [];
  if (char.startingReward === name) {
    // Deselect — revert stats and remove
    removeRewardByName(name);
    char.startingReward = '';
    saveCharacter();
    render();
  } else {
    // Switching — revert old, prompt apply for new
    if (char.startingReward) removeRewardByName(char.startingReward);
    const ok = promptApplyReward(name, 'starting');
    if (!ok) {
      // Could not apply (no gear) — leave startingReward unchanged
      saveCharacter();
      render();
    }
    // confirmApplyReward will set char.startingReward
  }
}

/* ---------- VIRTUES PICKER ---------- */
function renderVirtuesPicker() {
  const list = document.getElementById('virtues-list');
  if (!list) return;
  list.innerHTML = '';

  const renderGroup = (label, virtues) => {
    const hdr = document.createElement('div');
    hdr.style.cssText = 'font-size:var(--fs-xs);color:var(--red);text-transform:uppercase;letter-spacing:1px;font-weight:700;padding:8px 2px 4px';
    hdr.textContent = label;
    list.appendChild(hdr);
    virtues.forEach(v => {
      const picked = char.startingVirtue === v.name;
      const row = document.createElement('div');
      row.style.cssText = `display:flex;align-items:flex-start;gap:10px;padding:10px;cursor:pointer;border:1px solid ${picked?'var(--red)':'var(--border)'};border-radius:var(--r-sm);margin-bottom:6px;background:${picked?'var(--gold-soft)':'var(--pure-white)'}`;
      row.innerHTML = `
        <div class="fav-check ${picked ? 'checked' : ''}" style="flex-shrink:0;margin-top:2px"></div>
        <div style="flex:1">
          <strong>${v.name}</strong><br>
          <small style="color:var(--text-muted);font-size:var(--fs-xs)">${v.desc}</small>
        </div>
      `;
      row.onclick = () => pickVirtue(v.name);
      list.appendChild(row);
    });
  };

  renderGroup('Starting Virtue (pick 1)', VIRTUES_GENERIC);

  // Per rules (book p.81): Cultural Virtues require Wisdom 2+. At creation Wisdom = 1.
  const note = document.createElement('p');
  note.className = 'hint';
  note.style.cssText = 'text-align:left;margin-top:10px;padding:8px;background:var(--bg);border-radius:var(--r-sm)';
  note.innerHTML = '<strong>🔒 Cultural Virtues</strong> (e.g. Dragon-Slayer, Baruk Khazâd!, Elvish Dreams) unlock at <strong>Wisdom 2+</strong>. After your first Wisdom rank-up via Spend XP, the new-Virtue picker will include your culture\'s 6 cultural virtues.';
  list.appendChild(note);
}

function findVirtue(name) {
  for (const v of VIRTUES_GENERIC) if (v.name === name) return v;
  for (const culture in CULTURAL_VIRTUES) {
    for (const v of CULTURAL_VIRTUES[culture]) if (v.name === name) return v;
  }
  return null;
}

function applyVirtueEffect(v, sign) {
  // sign: +1 to apply, -1 to revert
  if (!v) return;
  if (v.effect) {
    Object.entries(v.effect).forEach(([k, val]) => {
      const delta = val * sign;
      char[k] = Math.max(0, (parseInt(char[k]) || 0) + delta);
      if (k === 'endBonusVirtue') { char.endMax = Math.max(0, (parseInt(char.endMax) || 0) + delta); char.endCur = Math.max(0, (parseInt(char.endCur) || 0) + delta); }
      if (k === 'hopeBonusVirtue') { char.hopeMax = Math.max(0, (parseInt(char.hopeMax) || 0) + delta); char.hopeCur = Math.max(0, (parseInt(char.hopeCur) || 0) + delta); }
    });
  }
  // Special virtues with no static effect field
  if (v.name === 'Three is Company') {
    char.fellowshipRating = Math.max(0, (parseInt(char.fellowshipRating) || 0) + (1 * sign));
  }
  if (v.name === 'Prowess') {
    if (sign > 0) {
      setTimeout(() => document.getElementById('prowess-overlay').classList.add('show'), 100);
    } else {
      // Revert previously-chosen TN
      const attr = char.prowessAttr;
      if (attr) {
        addTnAdjust(attr, 1);
        char.prowessAttr = '';
      }
    }
  }
}

function pickKingsOfMen(attr) {
  // Revert previous choice if any
  if (char.kingsOfMenAttr && char.kingsOfMenAttr !== attr) {
    const prev = char.kingsOfMenAttr;
    char[prev + 'Rating'] = Math.max(0, (parseInt(char[prev + 'Rating']) || 0) - 1);
  }
  char.kingsOfMenAttr = attr;
  char[attr + 'Rating'] = (parseInt(char[attr + 'Rating']) || 0) + 1;
  char[attr + 'TN'] = attrTN(attr, char[attr + 'Rating']);

  // Re-derive End / Hope / Parry Max from new ratings
  if (char.endBonus) {
    const wasAtMax = char.endCur === char.endMax;
    char.endMax = char.strRating + char.endBonus + (parseInt(char.endBonusVirtue) || 0);
    if (wasAtMax) char.endCur = char.endMax;
  }
  if (char.hopeBonus) {
    const wasAtMax = char.hopeCur === char.hopeMax;
    char.hopeMax = char.hrtRating + char.hopeBonus + (parseInt(char.hopeBonusVirtue) || 0);
    if (wasAtMax) char.hopeCur = char.hopeMax;
  }
  if (char.parryBonus) {
    char.parry = derivedParry();
  }
  document.getElementById('kings-overlay').classList.remove('show');
  saveCharacter();
  render();
}

function pickProwess(attr) {
  // Sanity: don't double-apply
  if (char.prowessAttr) {
    alert('Prowess already applied to ' + char.prowessAttr.toUpperCase() + '. Remove the virtue first to change.');
    document.getElementById('prowess-overlay').classList.remove('show');
    return;
  }
  char.prowessAttr = attr;
  addTnAdjust(attr, -1);  // standing adjustment — survives every later TN recompute
  document.getElementById('prowess-overlay').classList.remove('show');
  saveCharacter();
  render();
}

function pickVirtue(name) {
  if (!Array.isArray(char.virtuesList)) char.virtuesList = [];
  if (char.startingVirtue === name) {
    // Deselect — remove and revert effect
    const v = findVirtue(name);
    applyVirtueEffect(v, -1);
    char.virtuesList = char.virtuesList.filter(x => x.name !== name);
    char.startingVirtue = '';
    if (name === 'Mastery') { char.masteryFavoured = []; refreshFavoured(); }
  } else {
    // Switching — revert old, apply new
    if (char.startingVirtue) {
      const old = findVirtue(char.startingVirtue);
      applyVirtueEffect(old, -1);
      char.virtuesList = char.virtuesList.filter(x => x.name !== char.startingVirtue);
      if (char.startingVirtue === 'Mastery') { char.masteryFavoured = []; refreshFavoured(); }
    }
    const v = findVirtue(name);
    if (v) {
      char.startingVirtue = name;
      char.virtuesList.push({ name: v.name, desc: v.desc });
      applyVirtueEffect(v, +1);
    }
  }
  syncVirtuesText();
  saveCharacter();
  render();
}

/* ---------- QUICK BUILD ---------- */
function bindBuilder() {
  const culturePick = document.getElementById('culture-pick');
  const callingPick = document.getElementById('calling-pick');
  const patronPick = document.getElementById('patron-pick');

  patronPick.onchange = () => {
    const name = patronPick.value;
    const info = document.getElementById('patron-info');
    const btn = document.getElementById('apply-patron-btn');
    if (!name) { info.style.display = 'none'; btn.style.display = 'none'; return; }
    const p = (typeof patronFor === 'function' ? patronFor(name) : null) || PATRONS[name];
    if (!p) { info.style.display = 'none'; btn.style.display = 'none'; return; }
    const match = char.calling && p.callings.includes(char.calling);
    info.innerHTML = `
      <strong>${name}</strong><br>
      Favoured Callings: ${p.callings.join(', ')}${match ? ' ✓ (matches your Calling)' : ''}<br>
      Fellowship bonus: <strong>+${p.fpBonus}</strong><br>
      <em>${p.ability}</em><br>
      Agenda: ${p.agenda}
    `;
    info.style.display = 'block';
    btn.style.display = 'block';
    if (!char.patron) applyPatron();
  };

  culturePick.onchange = () => {
    const name = culturePick.value;
    const info = document.getElementById('culture-info');
    const btn = document.getElementById('apply-culture-btn');
    const attrRow = document.getElementById('attr-set-row');
    const attrSel = document.getElementById('attr-set');

    if (!name) {
      info.style.display = 'none';
      btn.style.display = 'none';
      attrRow.style.display = 'none';
      return;
    }
    const c = CULTURES[name];

    // Populate attribute set options
    attrSel.innerHTML = '<option value="-1">— Pick set (or roll) —</option>' +
      c.attrSets.map((s, i) => `<option value="${i}">Set ${i+1}: Str ${s[0]} · Hrt ${s[1]} · Wit ${s[2]}</option>`).join('') +
      '<option value="r">🎲 Roll random</option>';
    attrRow.style.display = 'flex';

    // Round 7: the culture shown before you apply it — its crest and its people, drawn large
    const prev = (typeof cultureCrest === 'function' && typeof cultureSilhouette === 'function')
      ? `<div class="cult-preview" aria-hidden="true">${cultureCrest(name, 64, '')}${cultureSilhouette(name).replace('class="silhouette"', 'class="silhouette cp-sil"')}</div>` : '';
    info.innerHTML = prev + `
      <strong>${name}</strong><br>
      <em>${c.blessing}</em><br>
      Standard: ${c.standard} · Age: ${c.age}<br>
      End: Str+${c.endBonus} · Hope: Hrt+${c.hopeBonus} · Parry: Wits+${c.parryBonus}<br>
      Profs: ${c.profPrimary.join(' OR ')} (2) + 1 other<br>
      Favoured choice: <strong>${c.favouredChoice.join(' OR ')}</strong><br>
      Features: ${c.features}${c.weapons ? '<br><span style="color:var(--red)">⚠ '+c.weapons+'</span>' : ''}
    `;
    info.style.display = 'block';
    btn.style.display = 'block';
  };

  callingPick.onchange = () => {
    const name = callingPick.value;
    const info = document.getElementById('calling-info');
    const btn = document.getElementById('apply-calling-btn');
    if (!name) { info.style.display = 'none'; btn.style.display = 'none'; return; }
    const c = CALLINGS[name];
    info.innerHTML = `
      <strong>${name}</strong><br>
      Shadow Path: <em>${c.shadowPath}</em><br>
      Distinctive Feature: <strong>${c.feature}</strong><br>
      Favoured Skills (pick 2): ${c.favoured.join(', ')}
    `;
    info.style.display = 'block';
    btn.style.display = 'block';
    // Picking is the choice: with no calling yet, it takes effect now (no hidden second press).
    if (!char.calling) applyCalling();
  };
  document.getElementById('attr-set').addEventListener('change', e => {
    if (!char.culture && culturePick.value && e.target.value !== '-1') applyCulture();
  });
}

async function applyCulture() {
  const name = document.getElementById('culture-pick').value;
  if (!name) return;
  snapshot();   // undo support — Apply Culture is a big, easy-to-misfire change
  const c = CULTURES[name];

  // Pick attribute set
  let setIdx = document.getElementById('attr-set').value;
  let attrs;
  if (setIdx === 'r') {
    setIdx = Math.floor(Math.random() * 6);
    attrs = c.attrSets[setIdx];
  } else if (setIdx === '-1' || setIdx === '') {
    attrs = c.attrSets[0];
  } else {
    attrs = c.attrSets[parseInt(setIdx)];
  }

  if (char.culture === name && String(char.cultureSet) === String(setIdx)) { showToast(`${name} is already your culture.`); return; }
  // Ask only when there is something to lose: a hero with no culture yet has nothing to overwrite
  // (the UX bots flagged the "Are you sure?" on a brand-new hero as a pointless stop).
  if (char.culture && !await confirmStyled(`Apply ${name} defaults?\n\nThis will overwrite:\n• Culture, Cultural Blessing, Standard, Age\n• Attributes (Str ${attrs[0]} / Hrt ${attrs[1]} / Wit ${attrs[2]})\n• Endurance & Hope max\n• Skills & Combat Proficiencies\n• Distinctive Features list`, undefined, {yes:'Apply', no:'Keep my choices'})) return;

  // Apply
  char.culture = name;
  char.cultureSet = String(setIdx);
  char.blessing = c.blessing;
  char.standard = c.standard;
  // `c.age` is a RANGE ("18-40") — a suggestion, not this hero's age. Take its midpoint as a
  // starting number the player can edit, rather than writing the range into the field.
  char.age = _ageFromRange(c.age);

  char.strRating = attrs[0]; char.hrtRating = attrs[1]; char.witRating = attrs[2];
  recomputeAttrTNs();

  char.endBonus = c.endBonus;
  char.hopeBonus = c.hopeBonus;
  char.parryBonus = c.parryBonus;

  char.endMax = attrs[0] + c.endBonus + (parseInt(char.endBonusVirtue) || 0);
  char.endCur = char.endMax;
  char.hopeMax = attrs[1] + c.hopeBonus + (parseInt(char.hopeBonusVirtue) || 0);
  char.hopeCur = char.hopeMax;
  char.parry = attrs[2] + c.parryBonus;

  // Skills — set ratings; favoured handled by separate cultureFavoured / callingFavoured / masteryFavoured state
  char.skills = {};
  Object.entries(c.skills).forEach(([skill, rating]) => {
    char.skills[skill] = { rating, favoured: false };
  });
  // Snapshot baseline for Previous Experience tracking
  char.skillsBaseline = {};
  Object.entries(c.skills).forEach(([skill, rating]) => { char.skillsBaseline[skill] = rating; });
  // Reset Previous Experience budget
  char.peSpent = 0;
  // Default culture-favoured to first option (user can change via Build tab Favoured picker)
  char.cultureFavoured = c.favouredChoice[0];
  refreshFavoured();

  // Combat profs — defaults: first primary at rank 2, first non-primary at rank 1
  // (user can change via Combat Proficiencies picker on Build tab)
  char.profs = {};
  COMBAT_PROFS.forEach(p => char.profs[p] = 0);
  const defPrimary = c.profPrimary[0];
  const defSecondary = COMBAT_PROFS.find(p => !c.profPrimary.includes(p)) || COMBAT_PROFS[0];
  char.profs[defPrimary] = c.profPrimaryRank;
  char.profs[defSecondary] = (char.profs[defSecondary] || 0) + c.profSecondaryRank;
  char.primaryProfChoice = defPrimary;
  char.secondaryProfChoice = defSecondary;
  char.profsBaseline = { ...char.profs };

  // Reset picked features when culture changes (avoid stacked list bug)
  char.featuresPicked = [];
  char.features = '';

  // Reset Kings of Men choice if switching to a different culture
  char.kingsOfMenAttr = '';

  saveCharacter();
  render();
  // A note, not a "Got it" dialog: the Build is a step-by-step wizard now, and the progress card at
  // the top already lists what is left (the old text said "scroll down on the Build tab").
  showToast(`${name} applied. Next: your Calling, then the steps below — the list at the top shows what is left.`);

  // +1 Attribute blessing — Rangers (Kings of Men) and High Elves (Elven-wise).
  if (name === 'Rangers of the North' || name === 'High Elves of Rivendell') {
    const t = document.getElementById('kings-title');
    const h = document.getElementById('kings-hint');
    if (name === 'High Elves of Rivendell') {
      if (t) t.textContent = '✨ Elven-wise';
      if (h) h.innerHTML = 'High Elves add <strong>+1 to one Attribute</strong>. Choose which:';
    } else {
      if (t) t.textContent = '👑 Kings of Men';
      if (h) h.innerHTML = 'Rangers add <strong>+1 to one Attribute</strong>. Choose which:';
    }
    setTimeout(() => document.getElementById('kings-overlay').classList.add('show'), 100);
  }
}

async function applyPatron() {
  const name = document.getElementById('patron-pick').value;
  if (!name) return;
  const p = (typeof patronFor === 'function' ? patronFor(name) : null) || PATRONS[name];
  if (!p) return;

  const same = typeof patronKey === 'function' ? patronKey(char.patron) === patronKey(name) : char.patron === name;
  if (same) { showToast(`${name} is already your patron.`); return; }
  // Ask only when it replaces a patron (picking the first one is the choice itself: panel 2026-12-26).
  if (char.patron && !await confirmStyled(`Make ${name} your patron instead of ${char.patron}?`, undefined, {yes:'Choose this patron', no:'Keep ' + char.patron})) return;
  // A new patron's Fellowship bonus replaces the old one's (it used to add both).
  const old = char.patron ? ((typeof patronFor === 'function' ? patronFor(char.patron) : null) || PATRONS[char.patron]) : null;
  const delta = p.fpBonus - (old ? (parseInt(old.fpBonus) || 0) : 0);
  char.patron = name;
  char.fellowshipRating = Math.max(0, (parseInt(char.fellowshipRating) || 0) + delta);
  char.fellowship = Math.max(0, (parseInt(char.fellowship) || 0) + delta);

  saveCharacter();
  render();
  showToast(`${name} is your patron: Fellowship +${p.fpBonus}. ${p.ability}.`);
}

async function applyCalling() {
  const name = document.getElementById('calling-pick').value;
  if (!name) return;
  const c = CALLINGS[name];
  if (char.calling === name) { showToast(`${name} is already your calling.`); return; }

  if (char.calling && !await confirmStyled(`Apply ${name} defaults?\n\nThis will overwrite:\n• Calling, Shadow Path\n• First 2 of 3 Favoured skills will be pre-selected (use Favoured Skills picker to adjust)`, undefined, {yes:'Apply', no:'Keep my choices'})) return;

  char.calling = name;
  char.shadowPath = c.shadowPath;

  // Default callingFavoured to first 2 (user can change via Build tab Favoured picker)
  char.callingFavoured = c.favoured.slice(0, 2);
  refreshFavoured();

  // Moria Shared Calling — set the Band's Disposition Focus (Band Inspired in that Disposition).
  if (c.shared && SHARED_CALLINGS[name]) {
    char.band.sharedCalling = name;
    char.band.dispositionFocus = SHARED_CALLINGS[name].focus;
  }

  // Calling distinctive feature is appended via the Features picker (rebuildFeaturesText)
  rebuildFeaturesText();

  saveCharacter();
  render();
  showToast(`${name} applied: ${c.feature} added${c.shared ? ', and your Band is Inspired in ' + SHARED_CALLINGS[name].focus : ''}. Favoured skills: ${c.favoured.slice(0,2).join(', ')} — change them in step 4.`);
}

/* ---------- REFERENCE (U5 rule cards / U6 skill+term reference / U8 cheat-sheet tab) ----------
   Paraphrased, RAW-accurate memory aids (no rulebook prose). Stances reuse the in-app STANCE_INFO
   so there is one source of truth. All content here matches the app's own mechanics. */
const REFERENCE = {
  conditions: [
    ['Weary', 'On your Success dice, results of 1–3 count as 0 (zeroes). You become Weary when your Endurance drops to your Load plus your Fatigue or below (and from some effects).'],
    ['Miserable', 'A ✦ Eye on the Feat die is an automatic failure, whatever the total. Onset when Shadow (+ Scars) ≥ Hope.'],
    ['Wounded', 'A second Wound takes you out of the fight. You recover no Endurance from rest while Wounded — treat it with a Healing roll over days.']
  ],
  combatTasks: [
    ['Intimidate Foe', '<em>Forward</em> · AWE — on success, Might 1 enemies are Weary this round (great success: also Might 2).'],
    ['Rally Comrades', '<em>Open</em> · ENHEARTEN — heroes in Forward stance gain +1d next round.'],
    ['Protect Companion', '<em>Defensive</em> · ATHLETICS — the protected hero’s next attacker loses 1d (+1d per success icon).'],
    ['Prepare Shot', '<em>Rearward</em> · SCAN — +1d on your next ranged attack (+1d per success icon).'],
    ['Gain Ground', '<em>Skirmish (Strider)</em> · ATHLETICS or SCAN — +1d on your next ranged attack (+1d per icon).']
  ],
  tn: [
    ['Target Number (TN)', 'TN = 20 − the governing attribute’s Rating (18 − Rating in Strider Mode). Roll Feat die + Success dice; total ≥ TN = success.'],
    ['Feat die (d12)', '✦ Gandalf rune = automatic success. ✦ Eye = 0 (and an automatic failure while Miserable).'],
    ['Success icons (✦)', 'Each 6 rolled on a Success die is an icon — fuels extra effects, Magical success, and the Piercing Blow window.'],
    ['Great Success', 'Two ✦ icons = Great success; three = Extraordinary — stronger effects and special damage.']
  ],
  terms: [
    ['Endurance', 'Your stamina/health pool. Reduced by damage and Load; restored by rest. At 0 you drop Unconscious; with a second Wound as well you are Dying.'],
    ['Unconscious', 'Endurance has hit 0: you drop unconscious at once. You cannot attack, change stance or flee. When you fight alone the fight ends with you, and what the foes do then is for the story (ask the Oracle). With companions it goes on around you — a foe that strikes you hits automatically, and only a Protection test keeps the blow from Wounding you. If you are not Dying you come round an hour later with 1 Endurance.'],
    ['Dying', 'Unconscious (Endurance 0) and Wounded twice — a second Wound, or a Grievous Injury. Only a successful HEALING roll within the hour saves you; then you come round an hour later with 1 Endurance, and the Wound takes 10 more days to mend (less the days the Healing roll removed). No rest helps.'],
    ['Hope', 'Spend 1 to add +1d to a roll (doubled to +2d if Inspired). Restored in the Fellowship Phase and from Fellowship points.'],
    ['Shadow / Scars', 'Corruption. Shadow + permanent Scars ≥ Hope → Miserable; reaching that point again can trigger a Bout of Madness.'],
    ['Fatigue', 'Weariness from travel. It adds to your Load: when your Endurance is at or below Load + Fatigue you are Weary. Each night somewhere sheltered and safe off the road clears 1; a Fellowship Phase clears it all.'],
    ['Parry', 'Your defence TN — the number an adversary must beat to hit you (plus your shield).'],
    ['Load', 'Total weight carried; high Load drives Fatigue.'],
    ['Valour', 'Martial renown. Each rank grants Valour rolls and unlocks a Reward.'],
    ['Wisdom', 'Spiritual insight. Each rank grants Wisdom rolls, unlocks a Virtue, and helps resist Shadow.'],
    ['Favoured', 'Roll the Feat die <em>twice</em> and keep the better result. Comes from a Favoured skill (★), some Virtues, and cultural blessings.'],
    ['Ill-Favoured', 'Roll the Feat die twice and keep the <em>worse</em> result. If something Favours and something Ill-Favours the same roll, they cancel and you roll normally.'],
    ['Inspired', 'A state, not a bonus by itself: while Inspired, spending 1 Hope gives <strong>+2d</strong> instead of +1d. Spend no Hope and Inspired does nothing.'],
    ['Fellowship Focus', 'The one companion your hero is watching over. Supporting <em>them</em> is worth +2d instead of +1d.'],
    ['Support', 'An ally spends 1 Hope on their sheet to give you +1d (+2d if you are their Fellowship Focus). Record it with the “Receive Support” buttons before you roll.'],
    ['Standard of Living', 'How wealthy your hero lives. Sets how many Useful Items you may carry and rises as Treasure accumulates.'],
    ['Adventuring / Fellowship phase', 'Play alternates: the <strong>Adventuring phase</strong> is the quest (journeys, fights, councils); the <strong>Fellowship phase</strong> is the downtime between adventures, where you heal, spend XP, and undertake long tasks.'],
    ['Heroic Culture', 'The people your hero comes from. It is the single biggest creation choice: it sets your starting attribute options, skills, combat proficiencies, a <strong>Cultural Blessing</strong>, and which Distinctive Features and Virtues you may take.'],
    ['Calling', 'Why your hero adventures — Captain, Champion, Messenger, Scholar, Treasure Hunter, Warden. It grants favoured skills and a Distinctive Feature, and it fixes your <strong>Shadow Path</strong>: the particular way your hero breaks if the Shadow takes them.'],
    ['Distinctive Feature', 'A short phrase describing your hero’s nature (Bold, Fair-spoken, Wary…). Invoke one to become <strong>Inspired</strong> when it plausibly applies — that is its mechanical use.'],
    ['Previous Experience', 'A one-off budget spent during character creation to raise starting skills and combat proficiencies above your culture’s baseline. It uses cheaper creation-time costs than in-play XP, and it is spent once — after that you advance with Skill and Adventure Points.'],
    ['Skill Points / Adventure Points', 'The two XP currencies. <strong>Skill Points</strong> raise the 18 skills; <strong>Adventure Points</strong> raise combat proficiencies, Valour and Wisdom. You earn both at the end of a session and normally spend them in the Fellowship Phase.'],
    ['Marching Test', 'The roll that moves a journey along: the Guide rolls <strong>TRAVEL</strong>, and how well they do decides how many stretches you cover and how much time and Fatigue it costs. In solo play your lone hero is always the Guide.'],
    ['Journey Event', 'What the road throws at you between marches — from a Joyful Sight to a Terrible Misfortune. The Feat die picks the event, modified by the region you are crossing; the targeted role rolls a skill to handle it.'],
    ['Blessing (magical item)', 'A skill named on a Marvellous or Wondrous item. Whenever you roll that skill the item grants <strong>+2d</strong> automatically, and a Magical Success becomes available on that roll.'],
    ['Scene', 'The unit your solo story is written in: a place, a moment, and something you want. Open one, play it out — writing prose and rolling as needed — then close it and open the next. Your rolls and oracle answers file themselves into the open scene.'],
    ['Resistance', 'How much a Council or a long task pushes back — the number of successes you must accumulate to win it (higher = harder).'],
    ['Time Limit', 'How many attempts you get before a Council or Endeavour ends, win or lose.'],
    ['Damage', 'The Endurance a weapon takes off a foe on a hit. Listed as <em>Dmg</em> in the weapon picker.'],
    ['Injury', 'The Target Number a foe must beat on their Protection roll if you land a <strong>Piercing Blow</strong>. Higher is deadlier. Listed as <em>Inj</em>; “16/18” means one-handed / two-handed.'],
    ['Protection', 'Armour is rated in <em>dice</em> (e.g. “3d”): when something wounds you, roll that many Success dice plus a Feat die against the attack’s Injury number to shrug it off.'],
    ['Might', 'A measure of how monstrous a foe is. Might 1 is a tough warrior; Might 2+ shrugs off effects that would stop a lesser creature.'],
    ['Hate', 'An adversary’s version of Hope — the pool spent to make a foe hit harder or resist longer. In a group the Loremaster spends it; playing solo, you do, on the monsters’ behalf. Ordinary people have <em>Resolve</em> instead.'],
    ['Stance', 'How you are fighting this round: <strong>Forward</strong> (aggressive — easier for foes to hit you), <strong>Open</strong> (balanced), <strong>Defensive</strong> (cautious), <strong>Rearward</strong> (ranged only), and <strong>Skirmish</strong> in Strider Mode. Each unlocks its own Combat Task and changes your dice.'],
    ['Engaged Foes', 'How many adversaries are in your face right now. It matters mainly in Defensive stance, where your own attacks lose 1 die per engaged foe. The Encounter tracker keeps this in step automatically.'],
    ['Foe Parry', 'The defence score of whatever you are attacking — it is added to your Target Number, so a well-armoured foe is harder to hit. The Encounter tracker fills this in per foe.'],
    ['Parry Total', 'Your own defence number, Parry plus any shield. An adversary must beat this to hit you.'],
    ['Opening Volley', 'The exchange of arrows before the lines meet. If you are aware of it and braced, your shield counts <strong>double</strong> against that ranged attack.'],
    ['Encounter', 'The fight tracker: add adversaries, attack them, let them attack back, and step the round counter. It applies damage, wounds and Protection rolls for you.'],
    ['NPC Ledger', 'A place to keep the people your heroes meet — name, role, what stands out about them — so a returning face stays consistent between sessions. Device-wide, not tied to one hero.'],
    ['Combat Action Deck', 'A prompt for whoever is running the foes — the Loremaster in a group, you in solo play. Draw a card to decide what an adversary does this round instead of choosing, so enemies don\'t all behave the same way.'],
    ['Group Shadow Test', 'One Shadow test rolled for every hero at once — Dread, Greed or Sorcery. Each hero uses their own Weary and Despair state; failures show a button to hand out the Shadow.'],
    ['Skill', 'What your hero is good at, rated 0–6 in ◆ pips. A ★ marks a <strong>Favoured</strong> skill. You raise skills with Skill Points during a Fellowship Phase, not in the middle of an adventure.'],
    ['Combat Proficiency', 'How well you fight with a class of weapon — Axes, Bows, Spears, Swords. The rating is how many Success dice you roll to attack, and it also sets how many weapons of that type you may carry. <strong>Brawling</strong> is derived: your best proficiency minus 1.'],
    ['Stretches', 'Journeys are measured in <strong>stretches</strong>: one hex of the map, about 20 miles or a day\'s walk. <strong>Stretches</strong> is the distance; <strong>Rough ground</strong> is how many of those are hard going, which costs extra days.'],
    ['Journey Role', 'On a journey each hero takes a job — Guide, Hunter, Look-out, Scout. Playing solo you cover all of them, so the app rolls whichever the event calls for.'],
    ['Roleplay bonus', 'A bonus the Loremaster may grant for a good argument or a well-played moment: +1d for relevant, +2d for brilliant. Playing solo, award it honestly or leave it at none.'],
    ['Tale of Years', 'The campaign calendar, in Shire Reckoning. It stamps each scene with a date and mostly advances itself — a Prolonged Rest adds a day, arriving somewhere adds the travel days, Yule turns the year.'],
    ['Reward', 'A permanent upgrade to a piece of war gear, earned at a new <strong>Valour</strong> rank — a keener blade, tougher armour. Applied to a specific item, and the app adjusts that item\'s numbers for you.'],
    ['Virtue', 'A permanent upgrade to your <em>hero</em> rather than their gear, earned at a new <strong>Wisdom</strong> rank — more Hope, a better Parry, a new trick. Some are open to anyone; others belong to your culture.'],
    ['Success die', 'The six-sided dice you roll alongside the Feat die. How many you roll is the rating of whatever you are using — a Skill, a Combat Proficiency, Valour or Wisdom. A <strong>6</strong> on one is a ✦ success icon.'],
    ['Piercing Blow', 'A hit that finds a gap in the armour. It happens on a Feat die of 10 or the Gandalf rune (9+ with a Keen weapon), and forces the victim to make a <strong>Protection</strong> roll or take a Wound.'],
    ['Resolve', 'The courage of a thinking enemy — a person\'s equivalent of <strong>Hate</strong>, which monsters have instead. Same job: the pool that keeps them fighting.'],
    ['Combat Task', 'Instead of attacking, you can spend your turn helping — intimidating a foe, rallying allies, shielding a companion, lining up a shot. Which one is available depends on your <strong>Stance</strong>.'],
    ['Eye Awareness', 'The number the <strong>Eye of Mordor</strong> tracks. It rises when you draw attention — magic, Shadow, a bad roll — and when it reaches the region\'s Hunt threshold, something finds you.'],
    ['Revelation Episode', 'What happens when Eye Awareness reaches the Hunt threshold: the Enemy acts against you, rolled from a table. Afterwards the Eye resets and starts climbing again.'],
    ['Adversary stat line', 'Reads: <strong>End</strong> (endurance) · <strong>Parry</strong> (how hard to hit) · <strong>Armour</strong> (Protection dice) · <strong>Might</strong>. An attack like “Broad-bladed sword 2d (5/16)” means 2 Success dice, Damage 5, Injury 16.']
  ],
  solo: [
    ['Playing with no Loremaster', 'Normally a <em>Loremaster</em> describes the world and decides what happens. Playing solo, <strong>you do both jobs</strong> — you play your hero, and you ask the app’s <strong>Oracle</strong> whenever you genuinely don’t know what the world does. The Oracle’s job is to surprise you so the story isn’t just what you already planned.'],
    ['Strider Mode', 'The official solo/no-Loremaster rules for one hero. Turn it on in ☰ Menu. It lowers your Target Numbers (18 − Rating instead of 20 − Rating, because nobody is helping you), and unlocks the Oracle, the Eye of Mordor, and the Chronicle.'],
    ['Moria Solo Mode', 'A second, self-contained solo campaign — Balin’s expedition into Moria. Adds your <strong>Band</strong> of dwarf allies and large-scale <strong>Battles</strong>, on top of everything Strider Mode gives you.'],
    ['The Oracle', 'Your stand-in for the Loremaster. Three tools: the <strong>Telling Table</strong> answers a yes/no question, the <strong>Lore Table</strong> throws you three inspiring words when you have no idea what happens, and <strong>Fortune / Ill-Fortune</strong> add a twist when your ordinary rolls come up with a Rune or an Eye.'],
    ['Telling Table', 'For <strong>closed</strong> questions about the world — a place, a person, a creature, an event. Phrase it so <strong>“yes” is what your hero would want</strong>, then pick how likely that feels and roll; you get YES or NO, sometimes with a twist. Only ask when you genuinely don’t know, or when both answers would be interesting — if the story already makes it obvious, just say it. Open-ended questions go to the <strong>Lore Table</strong> instead.'],
    ['Lore Table', 'For the <strong>open-ended</strong> questions the Telling Table cannot take — what happens next, who this is, what is going on. Roll <strong>one</strong> column for a single word, or two or three to build a phrase. Read it literally or as an abstraction, whichever fits your situation; deciding how the riddle applies is the point. If a result doesn\'t fit, <strong>roll again or check the adjacent rows</strong> — you are never stuck with an unusable answer.'],
    ['Eye of Mordor', 'A dread clock. <strong>Eye Awareness</strong> climbs as you use magic, gather Shadow, and roll badly. When it reaches your region’s <strong>Hunt threshold</strong>, the Enemy notices you and a <em>Revelation Episode</em> strikes — then it resets. It is the solo game’s way of applying pressure.'],
    ['Chronicle', 'Your journal, and the real “save file” of a solo game. Play in <em>scenes</em>; write plainly what happens; rolls and oracle answers drop in automatically beside your prose. Export it as Markdown to keep the whole tale.'],
    ['How a solo session runs', 'The loop, start to finish: <strong>1.</strong> Open a scene in the Chronicle and state where you are and what you want. <strong>2.</strong> Say what your hero does. <strong>3.</strong> If the world must answer something you don’t know, ask the <strong>Telling Table</strong> (yes/no) or the <strong>Lore Table</strong> (open-ended). <strong>4.</strong> If your hero attempts something that could fail, <strong>roll it</strong> on the Dice tab. <strong>5.</strong> Write down what happened, in your own words. <strong>6.</strong> Repeat until the scene ends — then open the next one. Journeys, councils and fights are just scenes with their own tab to run them in.'],
    ['Your Band (Moria)', 'In the Moria campaign you don’t travel alone: a <strong>Band</strong> of dwarf allies goes with you. They are tracked as a group, not as individual sheets — their state is the five Dispositions plus each ally’s injury and fatigue.'],
    ['Readiness', 'How prepared your Band is. It sets the Band’s Target Number: <strong>TN = 20 − Readiness</strong>, so higher Readiness makes every Band roll easier.'],
    ['Dispositions', 'The five things your Band is good at — <em>Expertise, Manoeuvre, Rally, Vigilance, War</em>. Each is a dice pool: when the Band must act, you roll the Disposition that fits, against the Band’s TN.'],
    ['Disposition Focus', 'The one Disposition your Shared Calling specialises in. Spending Hope on a roll of that Disposition is worth +2d instead of +1d.'],
    ['Burden', 'How much the Band is carrying or suffering. Higher Burden subtracts dice from Fatigue Tests — it is the Band’s version of Load.'],
    ['Hardened (ally)', 'An ally who has come through hardship and grown tougher. Hardened allies can receive a <strong>Kingly Gift</strong> — a famous item that also wards off one Eye result.'],
    ['Clash', 'One exchange in a large Moria <strong>Battle</strong>. You pick a Leader Focus and a Band Stance, roll War or Manoeuvre, then spend your successes — cutting the enemy’s Resistance, gaining an Advantage, or clearing a Complication. The battle ends when enemy Resistance hits 0.'],
    ['Mission (Moria)', 'Each Moria expedition starts with a <strong>mission</strong> from Balin. You set its objective, then pick the Band’s <em>composition</em> — Size, War Gear, Specialisation. Composition is the trade-off at the heart of the campaign: a bigger, better-armed band is stronger but louder, so it raises your Eye Awareness and lowers the Hunt Threshold.'],
    ['Hunt Threshold', 'The Eye Awareness score at which the Enemy finds you. Region sets the base (Free 20 · Border 18 · Wild 16 · Shadow 14 · Dark 12). Moria is a Dark Land with its own base of 14, and a region of Moria reclaimed from the Shadow counts as a Wild Land, 16. Then mission choices and recent history shift it. Reach it and a Revelation Episode fires.'],
    ['Damage Threat', 'How dangerous the current situation is to your Band. It is added to the Readiness TN on an Endurance Test — the higher the threat, the harder the Band holds together.'],
    ['Endurance Test (Band)', 'Rolled when the Band takes punishment. Roll <strong>Rally</strong> against the Readiness TN + Damage Threat. On a failure one ally on the mission takes an injury (or an existing one worsens).'],
    ['Fatigue Test (Band)', 'Rolled when the Band is worn down. Roll <strong>Rally</strong> against the Readiness TN + accumulated Fatigue points, with dice added or removed by <strong>Burden</strong>. Failure fatigues an ally.'],
    ['Ally Gift / Quirk', 'Every ally is generated with one <strong>Gift</strong> (a mechanical boon you can invoke for +1d on a Band roll) and one <strong>Quirk</strong> (flavour — a personality hook to roleplay). A Gift is <em>wasted</em> if the roll it was spent on comes up with an Eye.'],
    ['Kingly Gift', 'A famous item handed to a <strong>Hardened</strong> ally in the Fellowship Phase. It grants that ally a second Gift and lets them ward off one Eye result by re-rolling it.'],
    ['Desperate Stand', 'A last resort after a failed roll: an ally throws themselves into the breach. Re-roll Favoured and Inspired; if an Eye comes up the ally survives, otherwise they are lost and you gain Shadow.'],
    ['Hero or Band?', 'A solo tie-breaker for “who does this hit?”. Roll one Success die — odd means the Band suffers it, even means your own hero does. Use it whenever the fiction doesn’t make the target obvious.'],
    ['Shared Calling', 'The Moria equivalent of a Calling, describing the Band’s role rather than one hero’s (Reclaimers, Pathfinders, Standard-Bearers, Guardians, Vanguards). It sets your <strong>Disposition Focus</strong> and your favoured skills.'],
    ['War Party (Battle)', 'The enemy force in a Moria <strong>Battle</strong>. Roll or set its <em>Scale</em>, which gives you its two key numbers: <strong>Might</strong> (added to your TN — how hard it is to fight) and <strong>Resistance</strong> (how much punishment it absorbs before it breaks).'],
    ['Might (foe)', 'The enemy’s raw power in a Battle. It is added to your Readiness TN on every Clash roll, so a mightier foe makes each exchange harder.'],
    ['Foe Resistance', 'The Battle’s health bar. Every success you spend on attacking reduces it; drive it to <strong>0</strong> and you win the battle.'],
    ['Archfoe', 'A named enemy leader in the Battle (Lesser or Greater). They worsen your rolls until you spend successes to <em>Harry</em> them. Fighting one personally is a Duel — resolve that on the Combat and Dice tabs.'],
    ['Leader Focus', 'Step 1 of a Clash: how your hero leads this exchange — <em>Command, Inspire, Fight,</em> or <em>Duel</em>. It changes which dice you get and what your successes can buy.'],
    ['Band Stance', 'Step 2 of a Clash: how the Band commits — <em>Aggressive, Balanced, Guarded,</em> or <em>Fleeing</em>. Like a hero’s combat stance, it trades risk against effect.'],
    ['Advantage / Complication', 'Battlefield state you accumulate. An <strong>Advantage</strong> adds dice to later Clashes; a <strong>Complication</strong> subtracts them. Successes can buy an Advantage or clear a Complication instead of damaging the foe — and a failed Clash loses every Advantage you held.'],
    ['Battlefield Aspect', 'A rolled feature of the ground you are fighting over (a bridge, a hall, darkness). It colours the battle and suggests what Advantages are worth pursuing.'],
    ['Moria Fellowship Phase', 'Moria’s downtime has three lengths instead of the usual Yule cycle: <strong>Hurried</strong> (hours — minimal recovery), <strong>Brief</strong> (3 days — 1 undertaking), <strong>Extended</strong> (2 weeks — 2 undertakings, best recovery). Longer rests recover more but cost time, which the Eye notices.'],
    ['Your saga', 'The whole arc of one hero\'s story, as opposed to a single roll or scene. It has three parts the app now walks you through: a <strong>beginning</strong> (a reason to leave home), a <strong>middle</strong> (sessions, with Fellowship Phases between adventures), and an <strong>ending</strong> you choose rather than drift into.'],
    ['Starting a campaign', 'Make one hero, then give them a reason to go. The book puts it as a story "focused on missions assigned by a <strong>Patron</strong>, or on personal goals or problems which compel your character to abandon the comfort of home and hearth". Introducing a Patron is the recommended way to kick off a new character — their quest tables supply both your first adventure and the next goal after it.'],
    ['Sustaining a campaign', 'An <strong>Adventuring Phase</strong> runs about <strong>two or three sessions</strong>, then a <strong>Fellowship Phase</strong> — a week to a whole season of rest, where Hope returns and experience is spent. Roughly every third Fellowship Phase is <strong>Yule</strong>, which ends the year. Playing solo, award experience by <strong>Milestone</strong> rather than per session: solo sessions run from minutes to hours, so session rewards stop matching what your hero actually did.'],
    ['Ending a campaign', 'The rules define three endings: your hero <strong>dies</strong> fighting the Enemy; they <strong>succumb to the Shadow</strong> — a hero ending an Adventuring Phase with Shadow equal to their maximum Hope leaves the Company and is retired; or they <strong>retire willingly</strong>, going home in peace, ideally before sorrow and regret nest too deeply. A Moria campaign has its own finish line: build a Band of <strong>twelve Hardened Allies</strong> and make one final great mission into the depths.'],
    ['The adventure loop', 'One adventure runs: <strong>1</strong> at a Safe Haven you learn why you must leave → <strong>2</strong> a <strong>Journey</strong> to get there → <strong>3</strong> the place itself, where the adventure happens (skill rolls, and a <strong>Council</strong> if the stakes are social) → <strong>4</strong> the Journey home → <strong>5</strong> a <strong>Fellowship Phase</strong> after two or three sessions of that. <strong>Combat is not a step</strong> — a fight can interrupt any of them; run it on the Combat tab and return to where you were.'],
    ['Play mode', 'The <strong>Story</strong> screen runs the session for you. It says what is happening, offers a few things you could do, rolls whatever needs rolling when you pick one, tells you how it went, and writes it into your Chronicle. You can play a whole session without opening any other tab.'],
    ['If you get stuck', 'Ask the Telling Table something small and concrete (“Does anyone come down the road?”). Or tap <strong>🎬 Scene</strong> in the Chronicle for a ready-made Where / Who / What / Mood prompt. Momentum beats planning — take the first answer and keep writing.']
  ],
  skills: {
    Awe: 'Intimidate; commanding presence (STR).', Athletics: 'Run, climb, jump, feats of body (STR).', Awareness: 'Notice danger and ambushes (STR).', Hunting: 'Track quarry and find food in the wild (STR).', Song: 'Lift hearts with music and verse (STR).', Craft: 'Make and repair things (STR).',
    Enhearten: 'Rally and encourage companions (HRT).', Travel: 'Endure journeys; the Guide rolls this (HRT).', Insight: 'Read people’s true intentions (HRT).', Healing: 'Treat wounds; recover Endurance (HRT).', Courtesy: 'Etiquette and good first impressions (HRT).', Battle: 'Tactics and command in war (HRT).',
    Persuade: 'Convince and bargain (WIT).', Stealth: 'Move unseen and unheard (WIT).', Scan: 'Search an area for details (WIT).', Explore: 'Find the way; read terrain (WIT).', Riddle: 'Wits, puzzles, gather rumour (WIT).', Lore: 'Knowledge of history and the world (WIT).'
  }
};
function renderReference() {
  const body = document.getElementById('reference-body'); if (!body) return;
  const q = (document.getElementById('ref-filter')?.value || '').toLowerCase().trim();
  const stanceRows = Object.keys(STANCE_INFO).map(k => [null, STANCE_INFO[k]]);
  const groups = [
    ['Stances (Combat)', stanceRows],
    ['Conditions', REFERENCE.conditions],
    ['Combat Tasks', REFERENCE.combatTasks],
    ['Dice & Target Numbers', REFERENCE.tn],
    ['Key Terms', REFERENCE.terms],
    ['Playing Solo (no Loremaster)', REFERENCE.solo],
    ['Skills (18)', Object.entries(REFERENCE.skills)]
  ];
  let html = '';
  groups.forEach(([title, rows]) => {
    const matched = rows.filter(([t, d]) => !q || title.toLowerCase().includes(q) || (((t || '') + ' ' + (d || '')).toLowerCase().includes(q)));
    if (!matched.length) return;
    // Collapsed by default (the tab was 13 screens long); a search opens every matching group.
    const rIc = ({ 'Stances (Combat)': 'i-st-forward', Conditions: 'i-weary', 'Combat Tasks': 'i-swords', 'Dice & Target Numbers': 'i-dice', 'Key Terms': 'i-book', 'Playing Solo (no Loremaster)': 'i-compass', 'Skills (18)': 'i-star' })[title];
    html += `<details class="ref-group"${q ? ' open' : ''}><summary><h3>${rIc ? `<svg class="ic ref-ic" aria-hidden="true"><use href="#${rIc}"/></svg>` : ''}${title}</h3><span class="ref-count">${matched.length}</span></summary><dl>`;
    matched.forEach(([t, d]) => {
      html += t ? `<dt>${escapeHtml(t)}</dt><dd>${d}</dd>` : `<dd class="solo">${d}</dd>`;
    });
    html += '</dl></details>';
  });
  body.innerHTML = html || '<div class="hint">No match.</div>';
}

/* ---------- BUILD PROGRESS CHECKLIST ----------
   Was a static list of reminders titled "what's left" — it claimed to track progress and didn't.
   This walks the actual character and ticks what is genuinely done, so the Build tab's first card
   tells a newcomer where they are instead of restating the same paragraph forever. */
function _buildSteps() {
  const c = char || {};
  const sol = String(c.standard || '').toLowerCase();
  const itemCap = { poor: 0, frugal: 1, common: 2, prosperous: 3, rich: 4, 'very rich': 4 }[sol];
  const weapons = (c.weapons || []).filter(w => w && w.name);
  return [
    { done: !!c.culture,                       label: 'Pick a <strong>Heroic Culture</strong>', where: 'step 1 below' },
    { done: !!c.culture && !!(c.strRating && c.hrtRating && c.witRating), label: 'Choose an <strong>Attribute set</strong>', where: 'step 1 below' },   // a blank hero already carries placeholder ratings — only counts once a culture is applied
    { done: !!c.calling,                       label: 'Pick a <strong>Calling</strong>', where: 'step 1 below' },
    // Ticked only once the player has chosen: the old tests (any skill object; any features text)
    // were true as soon as a Culture or Calling was applied (panel 2026-12-26).
    { done: !!c.culture && !!c.cultureFavoured && (!c.calling || (c.callingFavoured || []).length >= 2) && (!!c.favSeen || (typeof _buildShowAll === 'function' && _buildShowAll())), label: 'Mark your <strong>Favoured skills</strong>', where: 'step 4 below' },
    { done: (c.featuresPicked || []).length >= 2, label: 'Choose <strong>Distinctive Features</strong>', where: 'step 5 below' },
    { done: weapons.length > 0,                label: 'Equip <strong>War Gear</strong> — at least one weapon', where: 'Gear tab', tab: 'gear' },
    { done: !!c.armourProt || !!c.shieldTotal, label: 'Pick <strong>armour or a shield</strong>', where: 'Gear tab', tab: 'gear' },
    { done: String(c.name || '').trim().length > 0, label: 'Give your hero a <strong>Name</strong>', where: 'step 10 below' },
    { done: !!c.age,                           label: 'Set an <strong>Age</strong>', where: 'step 10 below' },
    { done: String(c.safeHaven || '').trim().length > 0, label: 'Name a <strong>Safe Haven</strong> — where your hero rests', where: 'step 10 below' },
    { done: itemCap === 0 || (c.usefulItems || []).length > 0, label: 'Choose <strong>Useful Items</strong>' + (itemCap != null ? ' (your Standard of Living allows ' + itemCap + ')' : ''), where: 'step 6 below' }
  ];
}
/* ---------- BUILD WIZARD ----------
   Character creation was 22 cards on one 5-screen scroll. It is now one step at a time with
   Back / Next and progress dots; "Show every step" restores the long page for people who
   already know the game (remembered in tor2e-buildall). The cards and their order are
   unchanged — the wizard only decides which step is on screen. */
const BUILD_WIZ_STEPS = [
  { cards: ['quick-build-card', 'lifepath-card'], title: 'Culture, Calling & Patron' },
  { cards: ['combat-profs-card'], title: 'Combat skills' },
  { cards: ['pe-card'], title: 'Previous Experience' },
  { cards: ['favoured-card'], title: 'Favoured skills' },
  { cards: ['features-card'], title: 'Distinctive Features' },
  { cards: ['useful-items-card'], title: 'Useful Items' },
  { cards: ['starting-gear-card'], title: 'Starting gear' },
  { cards: ['rewards-card'], title: 'Starting Reward' },
  { cards: ['virtues-card'], title: 'Starting Virtue' },
  { cards: ['name-home-card'], title: 'Name and home' },
];
// Round 6: each step is a drawn mark, not a bare bar
const BUILD_STEP_ICON = ['i-fleur', 'i-swords', 'i-book', 'i-star', 'i-feather', 'i-pack', 'i-mail', 'i-trophy', 'i-sparkles', 'i-quill'];
let buildStep = 0;
function _buildShowAll() { try { return localStorage.getItem('tor2e-buildall') === '1'; } catch (e) { return false; } }
function buildGoStep(n) {
  buildStep = Math.max(0, Math.min(BUILD_WIZ_STEPS.length - 1, n));
  // The culture and calling pre-pick Favoured skills; the step counts as done once you have seen it.
  if (buildStep === 3 && char && char.culture && !char.favSeen) { char.favSeen = true; saveCharacter(); }
  renderBuildWizard();
  const top = document.getElementById('build-stepper');
  if (top && !_buildShowAll()) top.scrollIntoView({ block: 'start' });
}
function buildGoToCard(cardId) {
  const i = BUILD_WIZ_STEPS.findIndex(s => s.cards.includes(cardId));
  if (i >= 0) { buildStep = i; renderBuildWizard(); }
}
function toggleBuildShowAll() {
  try { localStorage.setItem('tor2e-buildall', _buildShowAll() ? '0' : '1'); } catch (e) {}
  renderBuildWizard();
}
function renderBuildWizard() {
  const panel = document.getElementById('panel-build'); if (!panel) return;
  const all = _buildShowAll();
  let top = document.getElementById('build-stepper'), foot = document.getElementById('build-step-nav');
  const first = document.getElementById(BUILD_WIZ_STEPS[0].cards[0]);
  if (!top && first) {
    top = document.createElement('div'); top.id = 'build-stepper'; top.className = 'build-stepper';
    first.parentNode.insertBefore(top, first);
    foot = document.createElement('div'); foot.id = 'build-step-nav'; foot.className = 'build-step-nav';
    const last = document.getElementById(BUILD_WIZ_STEPS[BUILD_WIZ_STEPS.length - 1].cards.slice(-1)[0]) || document.getElementById('virtues-card');
    (last || first).parentNode.insertBefore(foot, last ? last.nextSibling : null);
  }
  if (!top) return;
  BUILD_WIZ_STEPS.forEach((s, i) => s.cards.forEach(id => {
    const c = document.getElementById(id); if (c) c.classList.toggle('bw-hidden', !all && i !== buildStep);
  }));
  // A step whose cards the app has hidden (e.g. Previous Experience on a ready-made hero, whose
  // experience is already spent) says so instead of showing an empty page.
  const empty = !all && !BUILD_WIZ_STEPS[buildStep].cards.some(id => { const c = document.getElementById(id); return c && c.style.display !== 'none'; });
  const n = BUILD_WIZ_STEPS.length, st = BUILD_WIZ_STEPS[buildStep];
  top.innerHTML = all
    ? `<div class="bs-row"><span class="bs-label">All ${n} steps</span><button class="btn btn-quiet" onclick="toggleBuildShowAll()">One step at a time</button></div>`
    : `<div class="bs-row"><span class="bs-label">Step ${buildStep + 1} of ${n} · <strong>${st.title}</strong></span>` +
      `<button class="btn btn-quiet" onclick="toggleBuildShowAll()">Show every step</button></div>` +
      `<div class="bs-dots" role="tablist" aria-label="Creation steps">${BUILD_WIZ_STEPS.map((s, i) =>
        `<button role="tab" aria-selected="${i === buildStep}" aria-label="Step ${i + 1}: ${s.title}" class="bs-dot${i === buildStep ? ' on' : ''}${i < buildStep ? ' past' : ''}" onclick="buildGoStep(${i})"><svg class="ic bs-ic" aria-hidden="true"><use href="#${BUILD_STEP_ICON[i] || 'i-dot'}"/></svg><span class="bs-name">${i + 1} · ${s.title}</span></button>`).join('')}</div>`;
  foot.style.display = all ? 'none' : '';
  foot.innerHTML = all ? '' :
    (empty ? `<p class="bs-empty">Nothing to choose here for this hero — it is already settled. Carry on.</p>` : '') +
    `<button class="btn btn-secondary" ${buildStep === 0 ? 'disabled' : ''} onclick="buildGoStep(${buildStep - 1})">Back</button>` +
    (buildStep < n - 1
      ? `<button class="btn" onclick="buildGoStep(${buildStep + 1})">Next · ${BUILD_WIZ_STEPS[buildStep + 1].title}</button>`
      : _buildFinishBtn());
}

/* The last step's button: "Done — go and play" only when nothing is left; otherwise it takes you to
   the first thing still to do (it went to play with gear and a name missing, panel 2026-12-26). */
function _buildFinishBtn() {
  const open = _buildSteps().find(s => !s.done);
  if (!open) return `<button class="btn" onclick="openNavGroup('play')">Done — go and play</button>`;
  const stepN = (String(open.where).match(/^step (\d+)/) || [])[1];
  const go = open.tab ? `document.querySelector('.tab[data-tab=${open.tab}]').click()` : stepN ? `buildGoStep(${stepN - 1})` : `openNavGroup('play')`;
  const lbl = String(open.label).replace(/<[^>]+>/g, '').replace(/\s*\(.*\)\s*$/, '');
  return `<button class="btn" onclick="${go}">Still to do: ${escapeHtml(lbl)}</button><button class="btn btn-quiet" onclick="openNavGroup('play')">Play anyway</button>`;
}
function renderBuildChecklist() {
  const host = document.getElementById('build-checklist'); if (!host) return;
  const steps = _buildSteps();
  const done = steps.filter(s => s.done).length;
  const pct = Math.round((done / steps.length) * 100);
  // Only what is still left is listed; finished items collapse into the count above.
  const rows = steps.filter(s => !s.done).map(s => {
    const stepN = (String(s.where).match(/^step (\d+)/) || [])[1];
    const jump = s.tab ? ` <a href="#" onclick="document.querySelector('.tab[data-tab=${s.tab}]').click();${s.tab === 'character' ? "setCharEditing(true,'name');" : ''}return false" style="color:var(--gold)">${escapeHtml(s.where)} →</a>`
               : stepN ? ` <a href="#" onclick="buildGoStep(${stepN - 1});return false" style="color:var(--gold)">go to step ${stepN} →</a>`
                       : ` <span style="color:var(--text-faint)">${escapeHtml(s.where)}</span>`;
    return `<div style="margin:0 0 5px;font-size:var(--fs-sm);line-height:1.5">` +
           `<span style="color:${s.done ? 'var(--success-text,green)' : 'var(--text-faint)'};font-weight:700">${s.done ? '✓' : '○'}</span> ` +
           `${s.done ? '<s>' + s.label + '</s>' : s.label}${s.done ? '' : jump}</div>`;
  }).join('');
  host.innerHTML =
    `<p class="hint" style="text-align:left;margin:0 0 8px 0">The Build tab does most of character creation for you. This ticks itself off as you go — ` +
    `<strong>${done} of ${steps.length}</strong> done.</p>` +
    `<div style="height:6px;background:var(--bg-deep);border-radius:var(--r-sm);overflow:hidden;margin:0 0 10px">` +
    `<div style="height:100%;width:${pct}%;background:var(--gold);transition:width .2s"></div></div>` +
    rows +
    (done === steps.length ? '<p class="hint" style="text-align:left;margin:8px 0 0 0;color:var(--success-text,green)"><strong>Your hero is ready.</strong> Go and play — the Play tab runs the game for you.</p>' : '');
  renderBuildWizard();
}

/* ---------- Round 5: long-press a skill to see the roll before you make it ----------
   Works on the Dice tab's buttons, the Roll-any-skill sheet, Play's quick rolls and every
   tap-to-roll row on the hero sheet. A long press shows dice, Target Number and Favoured;
   the click that follows the press is swallowed so the preview never rolls by accident. */
function bindRollPreview(el, item, s) { if (el) el._roll = { item, s }; }
function _rollOf(el) {
  if (el._roll) return el._roll;
  const m = (el.getAttribute('onclick') || '').match(/rollFromSheet\('([^']+)'\)/);
  if (!m) return null;
  const name = m[1];
  const r = (typeof _rollables === 'function') ? _rollables().find(x => x.item.name === name) : null;
  return r ? { item: r.item, s: r.s, blessingFav: r.blessingFav } : null;
}
function showRollPreview(el) {
  const r = _rollOf(el); if (!r) return;
  const { item, s } = r;
  const attrName = { str: 'Strength', hrt: 'Heart', wit: 'Wits' }[item.attr] || '';
  const tn = parseInt(char[item.attr + 'TN']) || '';
  const fav = s.favoured || r.blessingFav || (item.name === 'Valour' && char.culture === 'Bardings') || (item.name === 'Wisdom' && char.culture === 'Hobbits of the Shire');
  const conds = [heroIsWeary() ? 'Weary: 1–3 on the Success dice count as 0' : '', heroIsMiserable() ? 'Miserable: an Eye fails the roll' : ''].filter(Boolean);
  let pop = document.getElementById('roll-preview');
  if (!pop) { pop = document.createElement('div'); pop.id = 'roll-preview'; pop.className = 'roll-preview'; pop.setAttribute('role', 'status'); document.body.appendChild(pop); }
  pop.innerHTML = `<strong>${escapeHtml(item.name)}</strong>
    <div class="rp-row"><span>Dice</span><b>Feat + ${s.rating} Success</b></div>
    <div class="rp-row"><span>Target</span><b>TN ${tn}${attrName ? ' · ' + attrName : ''}</b></div>
    <div class="rp-row"><span>Feat die</span><b>${fav ? '★ Favoured — best of two' : 'Normal'}</b></div>
    ${conds.map(c => `<div class="rp-note">${escapeHtml(c)}</div>`).join('')}
    <div class="rp-foot">Let go, then tap to roll.</div>`;
  const b = el.getBoundingClientRect();
  pop.classList.add('show');
  const w = pop.offsetWidth, h = pop.offsetHeight;
  const left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2));
  const top = b.top - h - 8 > 60 ? b.top - h - 8 : b.bottom + 8;
  pop.style.left = left + 'px'; pop.style.top = top + 'px';
  try { if (navigator.vibrate) navigator.vibrate(6); } catch (e) {}
}
function hideRollPreview() { const p = document.getElementById('roll-preview'); if (p) p.classList.remove('show'); }
(() => {   // long-press preview wiring
  const SEL = '.quick-skill, .qchip, [onclick^="rollFromSheet"]';
  let t = null, fired = false, sx = 0, sy = 0;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest(SEL); if (!el) return;
    fired = false; sx = e.clientX; sy = e.clientY; clearTimeout(t);
    t = setTimeout(() => { fired = true; showRollPreview(el); }, 480);
  }, true);
  const cancel = () => { clearTimeout(t); };
  document.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 12) cancel(); }, true);
  document.addEventListener('pointerup', () => { cancel(); if (fired) setTimeout(hideRollPreview, 1600); }, true);
  document.addEventListener('pointercancel', () => { cancel(); hideRollPreview(); }, true);
  document.addEventListener('click', e => {
    if (!fired) return;
    const el = e.target.closest && e.target.closest(SEL); fired = false;
    if (el) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest(SEL)) e.preventDefault(); }, true);
})();

/* ---------- BATTLE BOARD (storybook stage 3) ----------
   A fight on the Story screen is a picture: the foes stand across the top, each with its Endurance under it;
   you stand facing them. On your turn you tap a foe to strike it with the weapon shown; then the
   foes' turn plays itself out, one blow at a time, and the next round begins. Every number and
   control the Encounter tracker has is still one tap away ("All the numbers"). Only for a local
   fight — a shared campaign encounter keeps its Loremaster-driven cards. */
const _bbSleep = ms => new Promise(r => setTimeout(r, ms));
let _bbBusy = false;
function battleBoardOn() {
  return encTurnsOn() && !(char.battle && char.battle.active) && (enc().foes || []).some(f => !f.slain);
}
/* A stance's name told a beginner nothing (understand 2026-12-24): two words under each. */
const STANCE_GIST = { forward: 'hit harder', open: 'balanced', defensive: 'guard', rearward: 'bows only', skirmish: 'shoot & slip' };
function renderBattleBoard() {
  const slot = document.getElementById('play-fight'); if (!slot) return;
  let bb = document.getElementById('battle-board');
  const on = !slot.hidden && battleBoardOn();
  slot.classList.toggle('board-on', on);
  if (!on) { if (bb) bb.remove(); return; }
  if (!bb) { bb = document.createElement('div'); bb.id = 'battle-board'; bb.className = 'bboard'; slot.insertBefore(bb, slot.firstChild); }
  const e = enc(), turn = encTurn(), pp = char.pendingPierce && !window._pierceAsking ? char.pendingPierce : null, mine = turn === 'hero' && !heroDown() && !_bbBusy && !_fellTerrorDue() && !pp;
  const wpns = _equippedWeapons(); const w = wpns[Math.min(e.weaponIdx || 0, Math.max(0, wpns.length - 1))];
  const foes = (e.foes || []).map(f => {
    const said = String(_encShows[f.id] || _encResults[f.id] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const word = (said.match(/\b(Slain!|Hit|Miss|It hits you|It misses you|Wounded)\b/) || [])[0] || '';
    const acting = turn === 'foes' && !f.slain && !f.acted && f.engaged !== false;
    return `<button type="button" class="bb-foe${f.slain ? ' slain' : ''}${f.waiting ? ' waiting' : ''}${acting ? ' acting' : ''}${f.wounded ? ' wounded' : ''}" data-bot="board-foe" data-bot-id="${f.id}" data-bot-name="${escapeHtml(f.name)}" data-bot-end="${parseInt(f.endCur) || 0}" data-bot-endmax="${parseInt(f.endMax) || 0}" data-bot-slain="${!!f.slain}" ${mine && !f.slain ? `onclick="boardAttack('${f.id}')"` : 'disabled'}
        aria-label="${f.slain ? escapeHtml(f.name) + ' — slain' : (mine ? 'Attack ' : '') + escapeHtml(f.name) + ` — Endurance ${f.endCur} of ${f.endMax}`}">
        <span class="bb-sil">${typeof foeSilhouette === 'function' ? foeSilhouette(f, 'bb-fs') : ''}</span>
        <strong>${escapeHtml(f.name)}</strong>
        ${typeof notchBar === 'function' ? notchBar(f.endCur, f.endMax, 'nb-end', 'Endurance') : ''}
        ${f.waiting && !f.slain ? '<span class="bb-word">Waits its turn to close in</span>' : ''}
        ${word ? `<span class="bb-word ${/Hit|Slain|Wounded/.test(word) && !/you/.test(word) ? 'good' : /you/.test(word) && /hits/.test(word) ? 'bad' : ''}">${word}</span>` : ''}
      </button>`;
  }).join('');
  const st = char.stance || 'open';
  const stances = ['forward', 'open', 'defensive', 'rearward'].concat(char.striderMode ? ['skirmish'] : []);
  const stName = { forward: 'Forward', open: 'Open', defensive: 'Defensive', rearward: 'Rearward', skirmish: 'Skirmish' };
  const end = parseInt(char.endCur) || 0, endMax = parseInt(char.endMax) || 0, hope = parseInt(char.hopeCur) || 0, hopeMax = parseInt(char.hopeMax) || 0;
  const sh = (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0);
  const spend = turn === 'foes' && !_bbBusy && Object.keys(_encPierceState).length > 0;
  const actingFoe = window._bbActing ? getFoe(window._bbActing) : null;
  const head = heroDown() ? 'You lie senseless' : turn === 'hero' ? 'Your turn' : spend ? 'Your blow lands' : actingFoe ? `The ${escapeHtml(actingFoe.name)} attacks` : 'The foes strike';
  const flb = window._bbFoeLast;
  const foeLast = flb && rndOf(e) - flb.round <= 1 && rndOf(e) >= flb.round ? flb : null;
  const terror = turn === 'hero' ? _fellTerrorDue() : null;
  // Your own last blow stays under your portrait until you strike again: it used to vanish the
  // moment the foes' turn ended the round, so a player never saw whether they had hit (understand 2026-12-24).
  const lb = window._bbLast, rnd = parseInt(e.round) || 1;
  const last = lb && (!lb.foe || getFoe(lb.foe)) && rnd >= lb.round && rnd - lb.round <= 1 ? { good: lb.good, text: (lb.round < rnd ? 'Last round: ' : '') + lb.text } : null;
  // Your blow landed with ✦: the choices sit right under the foes, saying who strikes back after
  // you choose, so the foes' turn is never a mystery (play session S51).
  const standing = (e.foes || []).filter(f => !f.slain && f.engaged !== false && !f.waiting);
  const strikesBack = standing.length === 1 ? `The ${escapeHtml(standing[0].name)} strikes back after you choose.` : standing.length ? 'The foes strike back after you choose.' : '';
  const spendHtml = spend ? `<div class="bb-spend" data-bot="board-spend">${Object.keys(_encPierceState).map(id => encSpecialButtons(id, true)).join('')}
      ${strikesBack ? `<p class="bb-back">${strikesBack}</p>` : ''}
      <button type="button" class="btn btn-secondary btn-block" data-bot="board-go-on" onclick="_boardFoesTurn()">Done — the foes strike</button></div>` : '';
  bb.innerHTML = `
    <div class="bb-round" data-bot="board-round" data-bot-round="${parseInt(e.round) || 1}" data-bot-turn="${turn}" data-bot-busy="${!!_bbBusy}"><span>Round ${parseInt(e.round) || 1}</span><strong>${head}</strong></div>
    <div class="bb-foes">${foes}</div>
    ${spendHtml}
    ${terror ? _fellTerrorBox(terror) : ''}
    ${pp ? `<div class="bb-fell" data-bot="board-pierce"><p><strong>The ${escapeHtml(pp.foe)}'s Piercing Blow is waiting.</strong> Roll your Protection, or take the Wound.</p><button type="button" class="btn" onclick="resolvePendingPierce()">Answer the Piercing Blow</button></div>` : ''}
    <div class="bb-cue">${mine ? _bbCue(w) : terror ? 'First, face its terror — then you strike.' : spend ? '' : actingFoe ? `The ${escapeHtml(actingFoe.name)} attacks you…` : turn === 'foes' ? 'Their blows fall…' : ''}</div>
    ${foeLast ? `<p class="bb-word bb-theirs ${foeLast.bad ? 'bad' : ''}" data-bot="board-theirs">${escapeHtml((flb.round < rndOf(e) ? 'Last round: ' : '') + foeLast.text)}</p>` : ''}
    <div class="bb-hero">${typeof portraitSvg === 'function' ? portraitSvg({ end, endMax, hope, hopeMax, sh }, 76) : ''}<strong>${escapeHtml(typeof heroLabel === 'function' ? heroLabel(char) : (char.name || 'You'))}</strong>${last ? `<span class="bb-word bb-mine ${last.good ? 'good' : ''}" data-bot="board-mine">${escapeHtml(last.text)}</span>` : ''}</div>
    <div class="bb-stances" role="group" aria-label="Stance">${stances.map(s => `<button type="button" class="bb-st${s === st ? ' on' : ''}" data-bot="board-stance" data-bot-stance="${s}" onclick="boardStance('${s}')" aria-pressed="${s === st}" title="${stName[s]}: ${STANCE_SHORT[s] || ''}">${typeof STANCE_GLYPH !== 'undefined' && STANCE_GLYPH[s] ? `<svg class="ic" aria-hidden="true"><use href="#${STANCE_GLYPH[s]}"/></svg>` : ''}<small>${stName[s]}</small><em class="bb-gist">${STANCE_GIST[s] || ''}</em></button>`).join('')}</div>
    <p class="bb-st-say" data-bot="board-stance-say"><strong>${stName[st] || ''}:</strong> ${STANCE_SHORT[st] || ''}</p>
    ${spend ? '' : (!_bbBusy ? Object.keys(_encPierceState).map(id => encSpecialButtons(id, true)).join('') : '')}
    ${turn === 'foes' && !_bbBusy && !spend ? `<button type="button" class="btn btn-block" data-bot="board-go-on" onclick="_boardFoesTurn()">The fight goes on</button>` : ''}
    <div class="bb-acts">
      <button type="button" class="btn btn-secondary" data-bot="board-skip" onclick="boardSkip()"${mine ? '' : ' disabled'}>Skip my attack</button>
      <button type="button" class="btn btn-secondary" data-bot="board-flee" onclick="flyYouFools()">Flee</button>
      <button type="button" class="btn btn-quiet" onclick="document.getElementById('play-fight').classList.toggle('show-numbers')">All the numbers</button>
    </div>
    ${_fellPowersHtml()}`;
}
function rndOf(e) { return parseInt((e || enc()).round) || 1; }
/** What a foe's attack did, kept on the board like your own last blow. */
function _bbRememberFoe(id, endBefore, round) {
  const f = getFoe(id); if (!f) return;
  const t = _encShows[id] || _encResults[id]; if (!t) return;
  let plain = _bbPlain(t, f.name).replace(/\.$/, '');
  const lost = Math.max(0, (parseInt(endBefore) || 0) - (parseInt(char.endCur) || 0));
  if (lost && !/lose \d+ Endurance/i.test(plain)) plain += `. You lose ${lost} Endurance`;
  window._bbFoeLast = { round: round || rndOf(), bad: lost > 0 || /hits you|Wounded/i.test(plain),
    text: `The ${f.name} attacks: ${plain.charAt(0).toLowerCase() + plain.slice(1)}.` };
}
async function _boardFoesTurn() {
  if (encTurn() !== 'foes') { renderBattleBoard(); return; }
  window._bbActN = null;  // the foes' turn: what you did is no longer the fight's last word
  _bbSayHeld();           // a blow whose ✦ were left unspent is told now, once
  _encPierceState = {};   // the moment to Pierce passes when the foes strike back
  _bbBusy = true; renderBattleBoard();
  try {
    await _bbSleep(650);
    for (const f of _encFoesToAct()) {
      if (!battleBoardOn()) break;
      // The foe's attack is its own moment: "The Barrow-wight attacks you…", then what it did, kept on
      // the board beside your own last blow. It used to pass in a blink, shown only as a small tag on
      // its card, and a newcomer did not know they had been attacked (play-together 2026-12-27).
      window._bbActing = f.id; renderBattleBoard(); await _bbSleep(900);
      const endBefore = parseInt(char.endCur) || 0, atRound = rndOf();   // the last foe's attack turns the round
      await playTells(() => foeAttackHero(f.id, 0)); _bbSay(f.id);
      _bbRememberFoe(f.id, endBefore, atRound);
      window._bbActing = null;
      if (typeof renderPlay === 'function') renderPlay();
      renderBattleBoard(); await _bbSleep(900);
    }
  } finally { _bbBusy = false; window._bbActing = null; renderBattleBoard(); }
}
/** What a blow did, told in the story as a beat (the board shows the picture; the story the words). */
/** A blow as a journal sentence: the words first, the dice in brackets (it was flattened pill text,
    "Short Sword 16 /15 Hit The Wild Wolf…", panel 2026-12-26). */
function _bbPlain(t, foeName) {
  t = String(t || '');
  const m = t.match(/<span class="roll-pill[^"]*"[^>]*>[\s\S]*?<\/svg>\s*([\s\S]*?)\s+(\S+)<small>(?:\/| vs )(\d+)<\/small><\/span>/);
  let body = t.replace(/<span class="roll-pill[\s\S]*?<\/span>/, '').replace(/<small class="foe-note">[\s\S]*?<\/small>/g, '');
  // A word that ends in ! or ? takes no colon: "Slain!:" (play session S35).
  body = body.replace(/<b[^>]*>([^<]*)<\/b>/, (m, w) => /[!?.]$/.test(w) ? w : w + ':').replace(/<\/div>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  body = body.replace(/:$/, '');
  if (body === 'Miss' && foeName) body = `You miss the ${foeName}`;   // "Miss:" alone said nothing
  if (body === 'Slain!' && foeName) body = `You slay the ${foeName}`;
  return body.replace(/\.$/, '') + (m ? ` (${m[1].trim()} roll ${m[2]} vs ${m[3]})` : '') + '.';
}
function _bbSay(id) {
  const t = _encShows[id] || _encResults[id];
  if (!t || typeof playSay !== 'function') return;
  const f = getFoe(id);
  playSay(t, 'story', _bbPlain(t, f && f.name));
  // The board has just shown this blow on the foe itself: it goes into the story and the journal,
  // but not as a beat to tap through again afterwards (a fight left 7–8 of them waiting).
  if (typeof _playFeedN !== 'undefined') window._beatSeen = _playFeedN;
}
/* A blow with ✦ to spend is told once, when its ✦ are spent or the foes strike back — it used to be
   told at once and again after each ✦, the first time with a number the Heavy Blow then changed
   (panel 2026-12-26). While the board tells it, the Journal stays in the fight's chapter. */
window._bbHeld = window._bbHeld || {};
function _bbSayHeld() {
  // Only blows struck in this fight: a held blow from a fight cleared some other way is dropped.
  Object.keys(window._bbHeld).forEach(id => { if (getFoe(id)) { _bbSay(id); _bbRemember(id, window._bbHeld[id]); } });
  window._bbHeld = {};
}
async function boardAttack(id) {
  if (_bbBusy || encTurn() !== 'hero') return;
  _bbBusy = true; window._bbHold = true;
  if (typeof _playFeedN !== 'undefined') window._bbActN = _playFeedN;   // what this action tells, from here on
  const f0 = getFoe(id), before = f0 ? parseInt(f0.endCur) || 0 : 0;
  try {
    await playTells(() => heroAttackFoe(id, { bare: true }));
    // Under your portrait at once; told in the story once the ✦ are spent.
    _bbRemember(id, before);
    if (_encPierceState[id]) window._bbHeld[id] = before;
    else _bbSay(id);
  } finally { _bbBusy = false; window._bbHold = false; }
  if (typeof renderPlay === 'function') renderPlay();
  // A hit with ✦ to spare can Pierce (Core Rules p.99): the board waits for that choice instead of
  // letting the foes strike at once. Every ✦ on the board used to go to waste (playtest 7, M4).
  if (_encPierceState[id]) { renderBattleBoard(); return; }
  const fd = getFoe(id); if (fd && fd.slain) await _fellDeathlessAsk(fd);
  if (!battleBoardOn()) return;
  await _boardFoesTurn();
}
/** Your own last blow, kept under your portrait for the round (the foe's card soon shows its reply). */
function _bbRemember(id, before) {
  const f = getFoe(id); if (!f) return;
  const said = String(_encShows[id] || _encResults[id] || '').replace(/<[^>]+>/g, ' ');
  const word = (said.match(/\b(Slain!|Hit|Miss)\b/) || [])[0];
  if (!word) return;
  const lost = Math.max(0, (parseInt(before) || 0) - (parseInt(f.endCur) || 0));
  window._bbLast = { round: parseInt(enc().round) || 1, foe: id, good: word !== 'Miss',
    text: word === 'Miss' ? `You miss the ${f.name}` : word === 'Slain!' ? `You slay the ${f.name}` : `You hit the ${f.name}${lost ? `: it loses ${lost} Endurance` : ''}` };   // "−4 Endurance" under your name read as yours (beginners, 2026-12-26)
}
/** Spend one ✦ of the blow just struck, on the board. When the last ✦ is spent the foes strike —
    the board used to wait on "The fight goes on" with nothing left to choose (sweep 2026-12-10). */
async function boardSpecial(id, kind) {
  if (_bbBusy || !_encPierceState[id]) return;
  window._bbHold = true;
  if (typeof _playFeedN !== 'undefined' && window._bbActN == null) window._bbActN = _playFeedN;
  try {
    playTells(() => encSpecial(id, kind));
    if (!_encPierceState[id]) { const b = window._bbHeld[id]; delete window._bbHeld[id]; _bbSay(id); if (b != null) _bbRemember(id, b); }
  } finally { window._bbHold = false; }
  if (typeof renderPlay === 'function') renderPlay();
  const fd = getFoe(id); if (fd && fd.slain) await _fellDeathlessAsk(fd);
  if (!Object.keys(_encPierceState).length && battleBoardOn()) { await _boardFoesTurn(); return; }
  renderBattleBoard();
}
async function boardSkip() {
  if (_bbBusy || encTurn() !== 'hero') return;
  window._bbLast = { round: parseInt(enc().round) || 1, good: false, text: 'You hold back this round' };
  await encHeroPass();
  await _boardFoesTurn();
}
// The weapon was a pill inside "Tap a foe to strike with [Sword]", and a hurried first-time
// player took it for the attack button (understand 2026-12-25). The foe is the button; the
// weapon is plain words, with its own Change only when there is another to change to.
function _bbCue(w) {
  const up = (enc().foes || []).filter(f => !f.slain && f.engaged !== false);
  const who = up.length === 1 ? 'the ' + escapeHtml(up[0].name) : 'a foe';
  const wn = w ? 'your ' + escapeHtml(w.name) : 'your bare hands';
  return `Tap ${who} above to strike with ${wn}.` + (_equippedWeapons().length > 1
    ? ` <button type="button" class="bb-weapon" onclick="boardWeapon()">Change weapon</button>` : '');
}
function boardWeapon() {
  const n = _equippedWeapons().length; if (n < 2) return;
  enc().weaponIdx = ((enc().weaponIdx || 0) + 1) % n; saveCharacter(); renderEncounter(); renderBattleBoard();
}
/* ---------- A foe's powers, played with the player (play-together 2026-12-27) ----------
   "As a new comer I have no idea I need or can roll that." The powers were one paragraph told once
   ("the app does not apply them"). Now: a power that fires by itself at the start of the fight
   (Thing of Terror) asks for its Shadow test on the board before you strike; a power the foe spends
   Hate on (Dreadful Spells) is a button under "its powers" — playing alone you decide when it uses
   it, as a Loremaster would — and Deathless asks you, when the foe falls, whether it rises. */
function _fellShadowPowers(f) {
  let abs = []; try { abs = (foeTraits(f.fell || '').abilities || []); } catch (e) {}
  return abs.map((a, i) => {
    const m = String(a.desc || '').match(/gain (\d+) Shadow(?: points?)? \((Dread|Sorcery|Greed)\)/i);
    if (!m) return null;
    const cost = String(a.desc).match(/spend (\d+) (Hate|Resolve)/i);
    const auto = !cost && /start of (the )?(first )?round|round 1\b|first round/i.test(a.desc);
    return { i, name: a.name, desc: a.desc, n: parseInt(m[1]), kind: m[2][0].toUpperCase() + m[2].slice(1).toLowerCase(), cost: cost ? parseInt(cost[1]) : 0, auto };
  }).filter(Boolean);
}
function _fellTerrorDue() {
  if (!_fellOn()) return null;
  const e = enc(); if (rndOf(e) !== 1) return null;
  const done = e.terrorDone || {};
  for (const f of (e.foes || [])) {
    if (f.slain) continue;
    const ab = _fellShadowPowers(f).find(a => a.auto && !done[f.id + ':' + a.i]);
    if (ab) return { f, ab };
  }
  return null;
}
function _fellSkill(kind) { return kind === 'Dread' ? { name: 'Valour', attr: 'hrt', src: 'valour' } : { name: 'Wisdom', attr: 'wit', src: 'wisdom' }; }
function _fellTerrorBox(t) {
  const sk = _fellSkill(t.ab.kind);
  const hope = /hope/i.test(t.ab.desc) ? ' Fail, and you cannot spend Hope for the rest of this fight.' : '';
  return `<div class="bb-fell" data-bot="board-fell"><strong>The ${escapeHtml(t.f.name)}'s ${escapeHtml(t.ab.name)}</strong>
    <p>${t.ab.kind === 'Dread' ? 'Dread falls on you' : 'Its power reaches for your mind'}: ${t.ab.n} ${plainTerm('Shadow', 'despair that builds up')}. A <strong>${sk.name}</strong> roll lets you stand firm — pass, and you take 1 less (and 1 less again for each ✦).${hope}</p>
    <button type="button" class="btn btn-block" data-bot="board-fell-roll" onclick="boardFellTest('${t.f.id}', ${t.ab.i})">Make the ${sk.name} roll</button></div>`;
}
async function fellShadowTest(f, ab) {
  const sk = _fellSkill(ab.kind);
  let dice = parseInt(char[sk.src]) || 0;
  const tn = parseInt(char[sk.attr + 'TN']) || 14;
  let fav = 'normal';
  if ((sk.name === 'Valour' && char.culture === 'Bardings') || (sk.name === 'Wisdom' && /^Hobbits/.test(char.culture || ''))) fav = 'fav';
  if (ab.kind === 'Dread' && hasVirtue('Against the Unseen')) fav = 'fav';
  if (ab.kind === 'Dread' && hasVirtue('Strength of Will')) dice += 1;
  if (ab.kind === 'Sorcery' && hasVirtue('Untameable Spirit')) dice += 1;
  if (typeof shadowDespairActive === 'function' && shadowDespairActive()) fav = fav === 'fav' ? 'normal' : 'ill';
  const e = enc();
  if (!e.noHope && typeof storyHope === 'function') await storyHope(sk.name);   // adds its die to the next roll itself
  _suspendInlineEye(true);
  const r = _doInlineRoll(dice, fav, tn, `${sk.name} · Shadow test (${ab.kind})`);
  _suspendInlineEye(false);
  const ok = String(r.outcome).startsWith('SUCCESS');
  const red = ok ? 1 + (parseInt(r.icons) || 0) : 0, gain = Math.max(0, ab.n - red);
  if (gain > 0) adj('shadow', gain);
  const pill = typeof rollPillHtml === 'function' ? rollPillHtml(sk.name, r.total, tn, ok, `${sk.name}: ${r.total} against ${tn}`) + ' ' : '';
  let line = `<strong>${escapeHtml(ab.name)}:</strong> ${ok ? `you stand firm — you take ${gain} Shadow instead of ${ab.n}.` : `${ab.kind === 'Dread' ? 'dread' : 'the spell'} takes hold — you take ${ab.n} Shadow.`}`;
  if (!ok && /hope/i.test(ab.desc)) { e.noHope = true; line += ' You cannot spend Hope for the rest of this fight.'; }
  if (/unconscious/i.test(ab.desc) && (!ok || heroIsMiserable())) line += ' <strong>The spell overcomes you: you fall senseless.</strong> Only a SONG roll can rouse you; otherwise you wake after an hour.';
  saveCharacter();
  if (typeof playSay === 'function') playSay(pill + line, 'story', `${ab.name}: ${ok ? `stood firm, ${gain} Shadow` : `${ab.n} Shadow`} (${sk.name} roll ${r.total} vs ${tn}).`);
  render(); if (typeof renderPlay === 'function') renderPlay();
  return ok;
}
async function boardFellTest(id, i) {
  if (_bbBusy) return;
  const f = getFoe(id); if (!f) return;
  const ab = _fellShadowPowers(f).find(a => a.i === i); if (!ab) return;
  const e = enc(); e.terrorDone = e.terrorDone || {}; e.terrorDone[id + ':' + i] = true; saveCharacter();
  _bbBusy = true;
  try { await fellShadowTest(f, ab); } finally { _bbBusy = false; }
  renderBattleBoard();
}
/** "Its powers": every power in plain words; the ones it spends Hate on carry a button. */
const _FELL_PLAYED = /^(Fierce|Hatred|Snake-like Speed|Wind-like Speed|Horrible Strength|Thick (Armour|Hide)|Great Leap|Ghastly Wings)/i;
function _fellPowersHtml() {
  if (!_fellOn()) return '';
  const foes = (enc().foes || []).filter(f => !f.slain && f.fell);
  if (!foes.length) return '';
  return foes.map(f => {
    let abs = []; try { abs = foeTraits(f.fell || '').abilities || []; } catch (e) {}
    if (!abs.length) return '';
    const shadow = _fellShadowPowers(f), hate = parseInt(f.hateCur) || 0;
    const rows = abs.map((a, i) => {
      const sp = shadow.find(x => x.i === i);
      const tag = sp && sp.auto ? 'Asked of you at the start of the fight.'
        : sp && sp.cost ? '' : /^Deathless/i.test(a.name) ? 'The app asks you when it falls.' : _FELL_PLAYED.test(a.name) ? 'The app plays this for it.' : 'You decide when this applies.';
      const btn = sp && sp.cost ? `<button type="button" class="btn btn-secondary bb-fell-use" data-bot="board-fell-use" onclick="boardFellUse('${f.id}', ${i})">It uses ${escapeHtml(a.name)} (${sp.cost} Hate · it has ${hate})</button>` : '';
      return `<li><strong>${escapeHtml(a.name)}</strong> — ${escapeHtml(a.desc)}${tag ? ` <em>${tag}</em>` : ''}${btn}</li>`;
    }).join('');
    return `<details class="bb-powers" data-bot="board-powers"><summary>What the ${escapeHtml(f.name)} can do</summary><p class="bb-powers-why">Playing alone, you also play the foe's side. The app plays or asks about the ones it can; you decide when the others happen.</p><ul>${rows}</ul></details>`;
  }).join('');
}
async function boardFellUse(id, i) {
  if (_bbBusy) return;
  const f = getFoe(id); if (!f || f.slain) return;
  const ab = _fellShadowPowers(f).find(a => a.i === i); if (!ab) return;
  if ((parseInt(f.hateCur) || 0) < ab.cost) { alertStyled(`The ${escapeHtml(f.name)} has no Hate left to spend on ${escapeHtml(ab.name)}.`, 'No Hate left'); return; }
  f.hateCur = (parseInt(f.hateCur) || 0) - ab.cost; saveCharacter();
  if (typeof playSay === 'function') playSay(`<strong>The ${escapeHtml(f.name)} uses ${escapeHtml(ab.name)}</strong> (${ab.cost} Hate).`);
  _bbBusy = true;
  try { await fellShadowTest(f, ab); } finally { _bbBusy = false; }
  renderEncounter(); renderBattleBoard();
}
/** Deathless: when the foe falls with Hate left, you decide whether it rises (or ask the Oracle). */
window._dlPending = window._dlPending || {};
async function _fellDeathlessAsk(f) {
  if (!f || !f.slain || f._dlAsked || !_fellOn() || !_foeAbility(f, 'Deathless') || (parseInt(f.hateCur) || 0) < 1) return false;
  f._dlAsked = true; saveCharacter();
  if (window._fellAskOff) return false;
  window._dlPending[f.id] = true;
  let rise = false;
  try {
    let v = await showModal({ title: `The ${escapeHtml(f.name)} falls — but it is Deathless`,
      message: `It can spend 1 Hate (it has ${parseInt(f.hateCur) || 0}) to rise again at full Endurance. Playing alone, you decide for it, as a Loremaster would. Not sure? Ask the Oracle.`,
      buttons: [{ label: 'It rises again', value: 'rise' }, { label: 'It stays down', value: 'down', secondary: true }, { label: 'Ask the Oracle', value: 'oracle', secondary: true }] });
    if (v === 'oracle') {
      // One journal line, in story words: the rules line (Telling Table → NO) was written as well, and
      // the plain gloss went into the journal (play-together 2026-12-27).
      const res = typeof playTells === 'function' ? playTells(() => _tellingResult(`Does the ${f.name} rise again?`, 'likely')) : _tellingResult(`Does the ${f.name} rise again?`, 'likely');
      v = res.answer === 'YES' ? 'rise' : 'down';
      const yes = res.answer === 'YES';
      if (typeof playSay === 'function') playSay(`You ask the ${plainTerm('Oracle', 'dice that answer questions about the world')}: does it rise again? <strong>${yes ? 'Yes' : 'No'}.</strong>${yes ? '' : ' It stays down.'}`, 'story',
        `You asked the Oracle whether the ${f.name} would rise again. ${yes ? 'Yes.' : 'No — it stays down.'}`);
    }
    if (v === 'rise') {
      rise = true;
      f.hateCur = (parseInt(f.hateCur) || 0) - 1; f.endCur = parseInt(f.endMax) || 0; f.slain = false; f.engaged = true; f._dlAsked = false;
      delete _encPierceState[f.id];
      encDeriveEngaged(); saveCharacter();
      if (typeof playSay === 'function') playSay(`<strong>The ${escapeHtml(f.name)} rises again</strong> (Deathless, 1 Hate) — back at full Endurance, ${f.endMax}.`);
    }
  } finally { delete window._dlPending[f.id]; }
  render(); renderEncounter(); if (typeof renderPlay === 'function') renderPlay(); renderBattleBoard();
  if (!rise) { const e = enc(); if (encTurnsOn() && (e.foes || []).length && e.foes.every(x => x.slain)) setTimeout(() => _encWon(), 0); }
  return rise;
}
function boardStance(s) {
  char.stance = s; saveCharacter();
  if (typeof renderStance === 'function') renderStance();
  if (typeof encDeriveEngaged === 'function') encDeriveEngaged();
  renderBattleBoard();
}
