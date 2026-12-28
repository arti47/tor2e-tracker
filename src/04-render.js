/* ---------- RENDERING ---------- */
function render() {
  // Before a hero is chosen the header's name and portrait show nothing; hide them (UX bots).
  document.body.classList.toggle('no-hero', !char.culture);
  // Fields
  document.querySelectorAll('[data-field]').forEach(el => {
    const k = el.dataset.field;
    if (el.type === 'checkbox') el.checked = !!char[k];
    else el.value = char[k] !== undefined ? char[k] : '';
  });

  // Print-only title
  const pt = document.getElementById('print-title');
  if (pt) pt.textContent = (char.name || 'Character') + (char.culture ? ' — ' + char.culture : '') + (char.calling ? ' · ' + char.calling : '');

  // Auto-compute Load before rendering counters
  recomputeLoad();
  // Sync rewards/virtues text from arrays
  syncRewardsText();
  syncVirtuesText();

  // Counters
  setText('end-max-v', char.endMax);
  setText('end-cur-v', char.endCur);
  setText('load-v', char.load);
  setText('fat-v', char.fatigue);
  setText('hope-max-v', char.hopeMax);
  setText('hope-cur-v', char.hopeCur);
  setText('shadow-v', char.shadow);
  setText('scar-v', char.scars);
  setText('valour-v', char.valour);
  setText('wisdom-v', char.wisdom);
  setText('fellow-v', char.fellowship);
  setText('skp-v', char.skillPts);
  setText('adv-v', char.advPts);
  setText('tre-v', char.treasure);
  setText('foes-v', char.engagedFoes || 0);
  setText('end-virtue-v', char.endBonusVirtue || 0);
  setText('hope-virtue-v', char.hopeBonusVirtue || 0);
  setText('other-load-v', char.otherLoad || 0);
  setText('fellow-rating-v', char.fellowshipRating || 0);

  // Conditions
  ['weary','miserable','wounded'].forEach(c => {
    const btn = document.querySelector(`[data-cond="${c}"]`);
    btn.classList.toggle('active', !!char[c]);
  });

  renderDerivedStats();
  renderConditionWarnings();
  refreshHardenWillButton();
  renderBoutDue();
  refreshFirstAidRow();
  refreshFPSummary();
  renderJourney();
  renderCouncil();
  renderSkillEndeavour();
  renderBand();
  renderBattle();
  renderMagicalItems();
  refreshStriderUI();
  refreshEyeOfMordor();
  if (typeof renderSaga === 'function') renderSaga();                      // campaign arc: start/sustain/end
  if (typeof renderAdventureLoop === 'function') renderAdventureLoop();   // which subsystem fires, and when
  if (typeof renderPlay === 'function') renderPlay();                     // Play mode: the app runs the session
  if (typeof renderBuildChecklist === 'function') renderBuildChecklist();  // live creation progress
  if (typeof renderOwedPicks === 'function') renderOwedPicks();           // unclaimed Reward/Virtue from a rank-up
  if (typeof refreshXpMode === 'function') refreshXpMode();     // one XP scheme live at a time
  if (typeof refreshFpEntry === 'function') refreshFpEntry();   // Moria FP vs the core wizard
  renderOracleHistory();
  refreshRetiredPill();
  renderFocusOptions();
  renderStance();
  renderFeaturesPicker();
  renderFavouredPicker();
  renderLifepathCard();
  renderCombatProfsPicker();
  renderPECard();
  renderUsefulItemsPicker();
  renderUsefulItemsDisplay();
  if (typeof renderCampSeals === 'function') renderCampSeals();
  renderRewardsPicker();
  renderVirtuesPicker();
  refreshKeenButton();
  refreshBraveButton();
  refreshInvokeDFButton();
  refreshConditionalVirtueButtons();
  renderAgeHint();
  renderNameHint();
  renderGearCount();
  checkAutoTriggers();

  // Skills
  renderSkills();
  renderProfs();
  renderWeapons();
  renderQuickSkills();
  renderProtectionParry();
  renderEncounter();

  if (typeof renderNewcomerBanner === 'function') renderNewcomerBanner();   // A: newcomer 'start here' card
  renderHud();
  renderHeroSheet();
  // Quick Build shows what the hero already is, not "— Select —" (setting .value fires no change
  // event, so nothing is re-applied; the player still has to press Apply to change anything).
  // A different hero (New blank hero, a switch) starts from its own choices: the pickers used to keep
  // the last hero's Culture and Calling (UX bots, a second hero made by hand).
  const forHero = typeof activeCharId !== 'undefined' ? String(activeCharId) : '';
  [['culture-pick', char.culture], ['calling-pick', char.calling], ['patron-pick', char.patron]].forEach(([id, v]) => {
    const sel = document.getElementById(id);
    if (!sel || document.activeElement === sel) return;
    if (sel.dataset.forHero !== forHero) { sel.dataset.forHero = forHero; sel.value = ''; if (typeof syncPickers === 'function') setTimeout(syncPickers, 0); }
    if (!v || sel.value) return;
    const opt = [...sel.options].find(o => o.value === v || o.textContent.trim() === v ||
      (typeof patronKey === 'function' && id === 'patron-pick' && patronKey(o.value) === patronKey(v)));
    if (opt) sel.value = opt.value;
  });
  botSync();
}

function renderDerivedStats() {
  const str = parseInt(char.strRating) || 0;
  const hrt = parseInt(char.hrtRating) || 0;
  const wit = parseInt(char.witRating) || 0;
  const eb = parseInt(char.endBonus) || 0;
  const hb = parseInt(char.hopeBonus) || 0;
  const pb = parseInt(char.parryBonus) || 0;

  // Clamp any pre-existing negative virtue bonuses (legacy data)
  if ((parseInt(char.endBonusVirtue) || 0) < 0) char.endBonusVirtue = 0;
  if ((parseInt(char.hopeBonusVirtue) || 0) < 0) char.hopeBonusVirtue = 0;

  // Defensive recompute for parry when culture is applied
  if (pb > 0 && wit > 0) {
    const computed = derivedParry();   // includes char.parryAdjust — see addParryAdjust()
    if (char.parry !== computed) char.parry = computed;
  }

  const endMax = parseInt(char.endMax) || 0;
  const hopeMax = parseInt(char.hopeMax) || 0;
  const parry = parseInt(char.parry) || 0;

  setText('end-derived', endMax > 0 ? endMax : '—');
  setText('hope-derived', hopeMax > 0 ? hopeMax : '—');
  setText('parry-derived', parry > 0 ? parry : '—');

  document.getElementById('end-formula').textContent = eb > 0 ? `Str ${str} + ${eb} bonus` : 'set Max below ↓';
  document.getElementById('hope-formula').textContent = hb > 0 ? `Hrt ${hrt} + ${hb} bonus` : 'set Max below ↓';
  document.getElementById('parry-formula').textContent = pb > 0 ? `Wit ${wit} + ${pb} bonus` : 'apply culture';

  const anyAuto = eb > 0 || hb > 0 || pb > 0;
  document.getElementById('auto-derive-hint').style.display = anyAuto ? 'block' : 'none';

  // Sync read-only TN inputs (they don't auto-update via data-field render when typing in Rating)
  ['str','hrt','wit'].forEach(a => {
    const tn = document.querySelector(`[data-field="${a}TN"]`);
    if (tn) tn.value = char[a + 'TN'];
  });
}

function renderConditionWarnings() {
  const wearyBtn = document.querySelector('[data-cond="weary"]');
  const miserBtn = document.querySelector('[data-cond="miserable"]');
  const shouldWeary = (parseInt(char.endCur) || 0) <= (parseInt(char.load) || 0) + (parseInt(char.fatigue) || 0);
  // Per RAW: Shadow Scars count as Shadow for all purposes except healing.
  const totalShadow = (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0);
  const shouldMiser = totalShadow >= (parseInt(char.hopeCur) || 0) && char.hopeMax > 0;

  // Remove any existing badge
  wearyBtn.querySelector('.cond-badge')?.remove();
  miserBtn.querySelector('.cond-badge')?.remove();

  if (shouldWeary && !char.weary) {
    const b = document.createElement('div');
    b.className = 'cond-badge';
    b.textContent = '!';
    b.title = 'Endurance ≤ Load + Fatigue';
    wearyBtn.appendChild(b);
  }
  if (shouldMiser && !char.miserable) {
    const b = document.createElement('div');
    b.className = 'cond-badge';
    b.textContent = '!';
    b.title = 'Shadow + Scars ≥ Current Hope';
    miserBtn.appendChild(b);
  }

  // Rest day-tracker status line
  const restStatus = document.getElementById('rest-day-status');
  if (restStatus) {
    const day = parseInt(char.dayCount) || 1;
    const shortTxt = char.shortRestUsedToday
      ? '☀️ Short Rest used'
      : '☀️ Short Rest available';
    const injTxt = (char.wounded && (parseInt(char.injuryDays) || 0) > 0)
      ? ` · 🩹 ${char.injuryDays} injury day(s) left`
      : '';
    restStatus.innerHTML = `📅 Day ${day} · ${shortTxt}${injTxt}`;
    restStatus.style.color = char.shortRestUsedToday ? 'var(--text-muted)' : 'var(--success-text)';
  }
}

async function checkAutoTriggers() {
  // Bout of Madness — Shadow + Scars reaches Max Hope (Scars count per RAW p.137)
  const totalShadow = (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0);
  if (char.hopeMax > 0 && totalShadow >= char.hopeMax && !char._boutPrompted && !char.retired) {
    char._boutPrompted = true;
    // The prompt fires on a timer and can be lost — closing the app, tapping away. `_boutPrompted`
    // latched, Harden Will is disabled at exactly this threshold, and (with the phase bug) no
    // Fellowship Phase could clear the Shadow either: the hero was locked in permanent Despair
    // with no rules route out. `boutDue` keeps the bout claimable until it is actually resolved.
    char.boutDue = true;
    saveCharacter();
    if (typeof renderBoutDue === 'function') renderBoutDue();
    const boutHero = activeCharId;
    setTimeout(async () => {
      // The hero may have changed in the 100ms before this fires (switching heroes, loading a
      // ready-made one). Then it is not this hero's bout: the owed one stays on its own hero
      // as `boutDue`, claimable from its sheet.
      if (activeCharId !== boutHero || !char.boutDue) return;
      const path = char.shadowPath;
      const flaws = FLAWS_BY_PATH[path];
      const scarsBit = (parseInt(char.scars) || 0) > 0 ? ` + ${char.scars} Scar${char.scars>1?'s':''}` : '';
      const flawsField = (char.flaws || '');

      // Per Core Rules p.141: heroes who develop all 4 Flaws of their Shadow Path
      // succumb to the Shadow the *next* time their Shadow score matches Max Hope.
      const ownedFlaws = flaws ? flaws.filter(f => flawsField.includes(f)) : [];
      const allFlawsOwned = flaws && ownedFlaws.length >= 4;

      if (allFlawsOwned) {
        // SUCCUMB TO SHADOW
        const culture = char.culture || '';
        const isElf = culture.includes('Elves');
        const fate = isElf
          ? '🌊 Your hero, an Elf, can no longer bear the Shadow of Middle-earth. They sail for the Uttermost West — Valinor — to be healed of sadness and misery.'
          : '💀 Your hero succumbs completely to madness. Their fate is left for the player and Loremaster to decide together — death by violence, by starvation in a solitary place, forsaken by folk and beasts, or other dark end.';
        alert(`💀 SUCCUMB TO SHADOW\n\nShadow (${char.shadow}${scarsBit}) reached Max Hope (${char.hopeMax}) and you already bear all 4 Flaws of "${path}".\n\n${fate.replace(/[🌊💀]/g, '').trim()}\n\nYour hero is removed from play. Export a JSON backup before resetting — you may want to bring them back as an NPC, raise their Heir, or revisit them in flashback.`);
        char.retired = true;
        char.boutDue = false;
        char.retiredReason = isElf ? 'Sailed for Valinor (Shadow)' : 'Lost to madness (Shadow)';
        char.shadow = 0;  // moot but consistent
        saveCharacter();
        render();
        if (typeof journalAuto === 'function') journalAuto('advancement', 'milestone', `The end of the tale — ${char.retiredReason}.`);
        return;
      }

      let msg = `⚠️ BOUT OF MADNESS\n\nShadow (${char.shadow}${scarsBit}) reached Max Hope (${char.hopeMax}).\n\n`;
      let taken = '';
      if (flaws) {
        const available = flaws.filter(f => !flawsField.includes(f));
        const picked = await showModal({
          title: '⚠️ Bout of Madness',
          message: escapeHtml(msg).replace(/\n/g, '<br>') +
            `<br>Shadow Path: <strong>${escapeHtml(path)}</strong> (${ownedFlaws.length}/4 Flaws acquired).` +
            '<br><br>Which Flaw does this bout leave you with?',
          // Every bout leaves a Flaw (the owner's rulebook answer, 2026-11-30: a bout of madness
          // acquires a Flaw and clears the Shadow). There used to be a "Skip — just clear the
          // Shadow" button: the strictly better outcome, as a plain choice.
          buttons: available.map(f => ({ label: f, value: f }))
        });
        // Not answered (the dialog went away): the bout is still owed, Shadow untouched.
        if (!picked) return;
        if (!flawsField.includes(picked)) {
          taken = picked;
          char.flaws = char.flaws ? (char.flaws + '\n' + picked) : picked;
        }
      } else {
        alert(msg + `(No Shadow Path set — set one in Build tab to enable Flaw picker)`);
      }
      const cleared = parseInt(char.shadow) || 0;
      char.shadow = 0;
      char.boutDue = false;          // resolved
      saveCharacter();
      render();
      // Say what just happened. Skipping the Flaw is the better outcome, so a silent skip
      // rewarded anyone who mistyped and told nobody the bout had been spent.
      alert(taken
        ? `The bout passes. You take the Flaw "${taken}", and your Shadow clears (${cleared} → 0).`
        : `The bout passes. You take no Flaw this time, and your Shadow clears (${cleared} → 0).\n\nA Flaw not taken here is not owed later — the bout is spent.`);
    }, 100);
  }
  if (char.shadow < char.hopeMax && char._boutPrompted) {
    char._boutPrompted = false;
    saveCharacter();
  }
  if (((parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0)) < (parseInt(char.hopeMax) || 0)) {
    if (char.boutDue) { char.boutDue = false; saveCharacter(); }
  }
  if (typeof renderBoutDue === 'function') renderBoutDue();
  // Dying — Endurance reaches 0
  const dyingBadge = document.getElementById('dying-badge');
  if (dyingBadge) { dyingBadge.style.display = (char.endCur === 0) ? 'inline-block' : 'none'; const t = [...dyingBadge.childNodes].find(x => x.nodeType === 3 && x.nodeValue.trim()); if (t) t.nodeValue = char.dying ? 'DYING ' : 'UNCONSCIOUS '; }

  // WEARY pill next to Current — visible when char.weary is set OR auto-trigger condition met
  const wearyPill = document.getElementById('weary-pill');
  if (wearyPill) {
    const shouldWeary = (parseInt(char.endCur) || 0) <= (parseInt(char.load) || 0) + (parseInt(char.fatigue) || 0);
    wearyPill.style.display = (char.weary || shouldWeary) ? 'inline-block' : 'none';
  }

  // Favoured skill overcount warning
  const favBadge = document.getElementById('fav-overcount');
  if (favBadge) {
    const count = Object.values(char.skills || {}).filter(s => s.favoured).length;
    if (count > 3) {
      favBadge.style.display = 'block';
      favBadge.textContent = `⚠ ${count} skills marked Favoured — rules allow max 3 (1 culture + 2 calling)`;
    } else {
      favBadge.style.display = 'none';
    }
  }
}

/** One short line per stance — the Fight tool, the battle board and the table all say the same. */
/** A council's topic or a task's name, or a plain fallback when none was typed. Older saves held the
    placeholder "(no topic set)" / "(no task set)", which leaked into the story (sweep 2026-12-10). */
function _namedOr(t, fb) { t = String(t || '').trim(); return !t || /^\(no (topic|task) set\)$/.test(t) ? fb : t; }
const STANCE_SHORT = { forward: 'your blows get 1 more die; blows at you get 1 more too', open: 'no bonus and no cost', defensive: 'blows at you lose a die; yours lose a die for each foe on you', rearward: 'bows only; foes in close combat cannot reach you', skirmish: 'shoot and slip away; your shots lose a die' };
const STANCE_INFO = {
  forward: '<strong>Forward</strong> — Close-combat attacks against you gain +1d (more likely to hit); shots at you are not changed. Combat Task: <em>Intimidate Foe</em> (AWE) — on success, Might 1 enemies become Weary all round; great success: Might 2.',
  open: '<strong>Open</strong> — Normal combat, no advantage or disadvantage. Combat Task: <em>Rally Comrades</em> (ENHEARTEN) — on success, heroes in Forward gain +1d next round.',
  defensive: '<strong>Defensive</strong> — Close-combat attacks against you lose 1d (shots at you are not changed); your attacks also lose 1d per engaging foe. Combat Task: <em>Protect Companion</em> (ATHLETICS) — protected hero loses 1d next attack +1d per success icon.',
  rearward: '<strong>Rearward</strong> — Ranged attacks only; targeted only with ranged. Combat Task: <em>Prepare Shot</em> (SCAN) — gain +1d on next ranged attack +1d per success icon.',
  skirmish: '<strong>🗡️ Skirmish (Strider Mode)</strong> — Ranged-only. Melee adversaries lose 1d on attacks against you; ranged ones don\'t. You lose 1d on your ranged attacks. To escape combat, roll your ranged attack (no penalty); success = leave the battlefield (no damage). Combat Task: <em>Gain Ground</em> (ATHLETICS or SCAN) — on success, +1d on next ranged attack, +1d per success icon.'
};

function renderStance() {
  document.querySelectorAll('[data-stance]').forEach(btn => {
    btn.classList.toggle('active', char.stance === btn.dataset.stance);
  });
  const desc = document.getElementById('stance-desc');
  if (desc) {
    desc.innerHTML = char.stance ? STANCE_INFO[char.stance] : '';   // the buttons already say what each does
    desc.style.display = char.stance ? '' : 'none';
  }
  renderCombatTasks();
}

function renderCombatTasks() {
  const card = document.getElementById('combat-tasks-card');
  if (!card) return;
  card.style.display = 'block';
  const labels = { forward: 'Forward', open: 'Open', defensive: 'Defensive', rearward: 'Rearward' };
  // Only the task your stance allows is shown — four greyed-out buttons read as four broken ones.
  let shown = 0;
  card.querySelectorAll('button[data-task]').forEach(btn => {
    const matches = btn.dataset.stanceReq === char.stance;
    btn.style.display = matches ? '' : 'none';
    btn.style.opacity = '1';
    if (matches) shown++;
  });
  const grid = document.getElementById('combat-tasks-grid');
  if (grid) grid.style.display = shown ? '' : 'none';
  const hint = document.getElementById('combat-tasks-hint');
  if (hint) {
    hint.textContent = char.stance
      ? (shown ? `Your ${labels[char.stance] || char.stance} stance allows this task.` : `No combat task goes with the ${labels[char.stance] || char.stance} stance.`)
      : 'Choose a stance on the Combat tab — each stance unlocks one combat task.';
  }
}

/* ---------- FELLOWSHIP PHASE WIZARD ---------- */
// Round 7: each undertaking drawn as what it is
const FP_UNDERTAKING_ICON = { 'gather-rumours': 'i-ear', 'meet-patron': 'i-crown', 'ponder-maps': 'i-map', 'strengthen-fellowship': 'i-users',
  'study-magical-items': 'i-gem', 'write-a-song': 'i-harp', 'visiting-treasury': 'i-coins', 'heal-scars': 'i-bandage', 'raise-heir': 'i-home', 'recount-story': 'i-book' };
const FP_UNDERTAKINGS = [
  { id: 'gather-rumours', name: 'Gather Rumours',
    desc: 'Receive a rumour from the Loremaster — story about a person, place, coming event, or specific inquiry related to current adventuring circumstances.',
    descSolo: 'Pick up a rumour — about a person, place, or coming event. With no Loremaster, ask the <strong>Oracle</strong> (Telling for a yes/no, Lore for open-ended) and write down what you hear.',
    freeCalling: 'Warden', yuleOnly: false, narrative: true },
  { id: 'meet-patron', name: 'Meet Patron',
    desc: 'Meet your Patron if available at this location. Ask for help, accept a task, learn the Blessings of a magical item.',
    descSolo: 'Meet your Patron, if they are here. Ask for help, accept a task, or learn what a magical item really is. With no Loremaster, roll a <strong>Patron Quest</strong> in the Oracle (Menu → Tools) for what they want.',
    freeCalling: 'Messenger', yuleOnly: false, narrative: true },
  { id: 'ponder-maps', name: 'Ponder Storied and Figured Maps',
    desc: 'Until your next Fellowship Phase, every journey event is rolled with +1 on the Feat die — you know the land, so the road treats you better.',
    freeCalling: 'Scholar', yuleOnly: false, narrative: false },
  { id: 'strengthen-fellowship', name: 'Strengthen Fellowship',
    desc: 'Raise the Company\'s Fellowship Rating by +1 until next Fellowship Phase.',
    descSolo: 'Raise your Fellowship Rating by +1 until the next Fellowship Phase — the ties that steady you when things go badly.',
    freeCalling: 'Captain', yuleOnly: false, narrative: false },
  { id: 'study-magical-items', name: 'Study Magical Items',
    desc: 'Learn all discoverable qualities/Blessings of every Marvellous Artefact and Wondrous Item the Company currently possesses.',
    descSolo: 'Learn every discoverable quality and Blessing of the Marvellous Artefacts and Wondrous Items you carry.',
    freeCalling: 'Treasure Hunter', yuleOnly: false, narrative: true },
  { id: 'write-a-song', name: 'Write a Song',
    desc: 'Compose a Lay (Councils), Song of Victory (Combat), or Walking-song (Journeys). Sing during a venture (SONG roll) to ignore Weary for that venture. Each song used only once per Adventuring Phase.',
    freeCalling: 'Champion', yuleOnly: false, narrative: false },
  { id: 'visiting-treasury', name: 'Visiting the Treasury',
    desc: 'Leave a piece of war gear with 1+ Rewards as a gift to your folk; in exchange activate an equal number of dormant qualities on a Famous Weapon/Armour. Narrative — adjust gear sheet manually.',
    freeCalling: null, yuleOnly: false, narrative: true },
  { id: 'heal-scars', name: 'Heal Scars',
    desc: 'Spend 5 Adventure Points to remove 1 Shadow Scar.',
    freeCalling: null, yuleOnly: true, narrative: false },
  { id: 'raise-heir', name: 'Raise an Heir',
    desc: 'Spend up to 5 Treasure + an equal number of Adventure Points to add to your heir\'s starting Previous Experience reserve (+1 PE per AP). Heir is ready to take over at 15+ PE.',
    freeCalling: null, yuleOnly: true, narrative: false },
  { id: 'recount-story', name: 'Recount a Story',
    desc: 'Replace one of your current Distinctive Features with a new one (chosen from the list or your own creation) that reflects a trait you displayed in recent adventures.',
    freeCalling: null, yuleOnly: true, narrative: false }
];

let fpState = null;

async function awardSessionXP() {
  const sp = parseInt(char.skillPts) || 0;
  const ap = parseInt(char.advPts) || 0;
  if (!await confirmStyled(`📜 <strong>End Session — award XP</strong><br><br><strong>+3 Skill Points + 3 Adventure Points</strong> per session attended.<br><br>SP: ${sp} → ${sp + 3}<br>AP: ${ap} → ${ap + 3}`, '📜 End Session', {yes:'Award the XP', no:'Not yet'})) return;
  char.skillPts = sp + 3;
  char.advPts = ap + 3;
  saveCharacter();
  render();
  if (typeof journalAuto === 'function') journalAuto('advancement', 'milestone', 'End of session — earned +3 Skill Points and +3 Adventure Points.');
  if (typeof logTimeline === 'function') logTimeline('xp', 'End of session: +3 Skill Points, +3 Adventure Points.');
  alert(`✅ Awarded +3 SP + 3 AP.\n\nSpend them in a Fellowship Phase: one rank per skill or weapon skill, and Valour or Wisdom, not both.`);
}

function _freshFPState() {
  return {
    step: 1,
    phaseType: 'ordinary',  // 'ordinary' | 'yule' — Ordinary is ticked to start (understand 2026-12-24)
    shadowToRemove: 1,
    recoveryApplied: false,
    selectedUndertakings: [],  // ids
    songInput: { type: 'Lay', title: '', lyrics: '' },
    heirInput: { treasure: 0, ap: 0 }
  };
}

/* The wizard's own step 3 tells you to "Close this wizard temporarily to spend XP, then
   re-open to continue with Undertakings. (Phase state is preserved.)" — and it wasn't:
   openFPWizard() rebuilt fpState from scratch every time, so following the instruction on
   screen threw away your phase type and your applied Recovery and dropped you back on step 1.
   Worse, because recoveryApplied reset while the Hope and Shadow changes had already landed,
   Recovery could be applied twice in a single phase. The state now lives on the character
   between openings, and the recovery guard is durable. */
/** Load the phase into fpState: the saved one if a phase is under way, else a new one. */
function _fpLoad(forceNew) {
  const saved = char.fpWizardState;
  if (!forceNew && saved && typeof saved === 'object' && saved.inProgress) {
    fpState = Object.assign(_freshFPState(), saved);
    delete fpState.inProgress;
  } else {
    fpState = _freshFPState();
    // A genuinely new phase: clear the prior phase's per-rank spend tracker, and its Shadow choice.
    char.fpSpend = { skills: {}, profs: {}, valour: 0, wisdom: 0 };
    document.querySelectorAll('input[name="fp-shadow-rm"]').forEach(r => { r.checked = false; });
  }
  char.fpModeActive = true;
  char.fpWizardState = Object.assign({}, fpState, { inProgress: true });
  saveCharacter();
}
/** After a reload fpState is null while the phase's box already sits on ▶ Play (scene 'fp'):
    every wizard control used to throw, and Next fell back to the pop-up — an empty overlay over
    the whole screen with no way out. Every control now picks the saved phase back up first. */
function _fpEnsure() { if (!fpState) _fpLoad(false); return fpState; }
function _fpOnPlay() { const box = document.getElementById('fp-wizard-box'); return !!(box && box.closest('#play-fight')); }
function openFPWizard(forceNew) {
  _fpLoad(forceNew);
  // Opened from ▶ Play (or the phase is already a scene there): not a pop-up over it.
  if ((window._fpInPlay || (char.saga && char.saga.scene === 'fp')) && typeof playOpenScene === 'function') { window._fpInPlay = false; playOpenScene('fp'); fpRenderStep(); return; }
  document.getElementById('fp-wizard-overlay').classList.add('show');
  fpRenderStep();
}

/** Persist the in-flight phase so closing the wizard is a pause, not a reset.
    Does nothing once the phase has been COMPLETED — `fpComplete()` clears both `fpState` and
    `char.fpWizardState`, and it finishes by calling `fpClose()`. Without this guard that close
    wrote the just-finished phase straight back with `recoveryApplied: true`, so the NEXT
    Fellowship Phase opened mid-flight and refused Spiritual Recovery forever. A hero could take
    exactly one phase in their whole life. */
function fpPersist() {
  if (!fpState) return;
  char.fpWizardState = Object.assign({}, fpState, { inProgress: true });
  saveCharacter();
}

function fpClose() {
  document.getElementById('fp-wizard-overlay').classList.remove('show');
  fpPersist();
  // Exit FP spend mode but keep the spend tracker visible for the player's reference.
  char.fpModeActive = false;
  saveCharacter();
  if (char.saga && char.saga.scene === 'fp') { char.saga.scene = null; saveCharacter(); if (typeof renderPlay === 'function') renderPlay(); }
}

function fpSetPhaseType(t) {
  _fpEnsure();
  fpState.phaseType = t;
  fpPersist();
  const status = document.getElementById('fp-type-status');
  status.textContent = t === 'yule' ? 'Yule selected — all heroes age +1, Hope restored, +WITS bonus Skill Points' : 'Ordinary Phase selected';
  // A choice shows as chosen (ticked, outlined) — not by greying out the other one.
  [['fp-type-ord', 'ordinary'], ['fp-type-yule', 'yule']].forEach(([id, v]) => {
    const b = document.getElementById(id); if (!b) return;
    b.classList.toggle('on', t === v); b.setAttribute('aria-pressed', t === v ? 'true' : 'false');
  });
}

function fpRenderStep() {
  const steps = [1, 2, 3, 4];
  [['fp-type-ord', 'ordinary'], ['fp-type-yule', 'yule']].forEach(([id, v]) => {
    const b = document.getElementById(id); if (b) { b.classList.toggle('on', fpState.phaseType === v); b.setAttribute('aria-pressed', fpState.phaseType === v ? 'true' : 'false'); }
  });
  steps.forEach(n => {
    document.getElementById('fp-step-' + n).style.display = fpState.step === n ? 'block' : 'none';
  });
  document.querySelectorAll('.fp-step-pill').forEach(pill => {
    const n = parseInt(pill.dataset.step);
    pill.classList.toggle('active', n === fpState.step);
    pill.classList.toggle('done', n < fpState.step);
  });
  document.getElementById('fp-prev-btn').style.display = fpState.step > 1 ? 'inline-block' : 'none';
  document.getElementById('fp-next-btn').style.display = fpState.step < 4 ? 'inline-block' : 'none';
  // The last step finishes from the bar at the bottom, where Next was: "Complete" used to sit at the
  // foot of a long list, under the bar, and a first-time player reached for Close (understand 2026-12-24).
  const _cb = document.getElementById('fp-complete-btn'); if (_cb) _cb.style.display = fpState.step === 4 ? 'inline-block' : 'none';
  const _applied = fpState.recoveryApplied || (char.fpWizardState && char.fpWizardState.recoveryApplied);
  document.getElementById('fp-next-btn').textContent = fpState.step === 2 && !_applied ? 'Rest and continue\u00a0→' : 'Next\u00a0→';
  const _ab = document.getElementById('fp-recovery-apply'); if (_ab) _ab.style.display = 'none';

  if (fpState.step === 2) fpRenderStep2();
  if (fpState.step === 3) fpRenderStep3();
  if (fpState.step === 4) fpRenderStep4();
}

async function fpNextStep() {
  // fpState is null until openFPWizard() runs. Guard so a stray call can never throw.
  if (!fpState) { if (_fpOnPlay()) _fpEnsure(); else return openFPWizard(); }
  if (fpState.step === 1 && !fpState.phaseType) {
    alertStyled('Choose the phase type first — <strong>Ordinary</strong> (the usual rest between adventures) or <strong>Yule</strong> (the midwinter feast, which recovers more and ages your hero a year). The two buttons are at the top of this step.', '⚠️ Pick a phase type');
    return;
  }
  // Round 4: one tap. Next on the Rest step applies the recovery (it used to ask "Skip recovery?"
  // when the separate Apply button had not been pressed — nobody skips resting on purpose).
  if (fpState.step === 2 && !fpState.recoveryApplied && !(char.fpWizardState && char.fpWizardState.recoveryApplied)) {
    // Nothing is ticked for you: −1 used to be chosen in advance (panel 2026-12-26).
    const sb = document.getElementById('fp-shadow-block');
    if ((parseInt(char.shadow) || 0) > 0 && sb && sb.style.display !== 'none' && !document.querySelector('input[name="fp-shadow-rm"]:checked')) {
      alertStyled('First choose how your adventure went against the Enemy — that decides how much Shadow you shed.', 'Shedding Shadow');
      return;
    }
    fpApplyRecovery();
  }
  fpState.step = Math.min(4, fpState.step + 1);
  fpPersist();
  fpRenderStep();
}

function fpPrevStep() {
  _fpEnsure();
  if (!fpState) return;
  fpState.step = Math.max(1, fpState.step - 1);
  fpRenderStep();
}

/** Hope recovered in a Fellowship Phase.
    The Rangers' Cultural Blessing prints its own cost on the sheet — "Kings of Men … Weakness:
    only ½ Heart Hope recovered during Fellowship Phase (not Yule)" — and the wizard used to
    ignore it, awarding full Heart. Halved (rounded up), Yule exempt. */
/** The Hope a Fellowship Phase restores. `phaseType` overrides the wizard's own state so the
    Moria phases (which never open that wizard) get the same Rangers halving — they used to hand
    Rangers the full Heart, silently ignoring the culture's printed weakness. */
function fpHopeRecovery(phaseType) {
  const heart = parseInt(char.hrtRating) || 1;
  const isYule = (phaseType || (fpState && fpState.phaseType)) === 'yule';
  const curHope = parseInt(char.hopeCur) || 0;
  const maxHope = parseInt(char.hopeMax) || 0;
  const halved = !isYule && /Rangers/i.test(String(char.culture || ''));
  const base = isYule ? (maxHope - curHope) : (halved ? Math.ceil(heart / 2) : heart);
  return { amount: Math.max(0, Math.min(base, maxHope - curHope)), halved, heart, isYule, curHope, maxHope };
}

/** How much Shadow this hero may shed in a Fellowship Phase. Two cultures print a limit on their
    sheet, as the Rangers print their Hope weakness: the Elves of Lindon shed at most 1 Shadow per
    phase, the High Elves of Rivendell shed Shadow only at Yule. Everyone else: no limit (null). */
function fpShadowLimit(phaseType) {
  const c = String(char.culture || '');
  const isYule = (phaseType || (fpState && fpState.phaseType)) === 'yule';
  if (/^Elves of Lindon$/i.test(c)) return { cap: 1, note: 'Elves of Lindon shed at most 1 Shadow in a Fellowship Phase (your culture’s weakness).' };
  if (/High Elves/i.test(c) && !isYule) return { cap: 0, note: 'High Elves of Rivendell shed Shadow only at Yule (Beset by Woe).' };
  return { cap: null, note: '' };
}

function fpRenderStep2() {
  const heart = parseInt(char.hrtRating) || 1;
  const isYule = fpState.phaseType === 'yule';
  const curHope = parseInt(char.hopeCur) || 0;
  const maxHope = parseInt(char.hopeMax) || 0;
  const hr = fpHopeRecovery();
  const hopeAmt = hr.amount;

  // Two facts, not the arithmetic (play session S56): what changes, with the reason behind "Why?".
  const hopeDiv = document.getElementById('fp-hope-recovery');
  const fat = parseInt(char.fatigue) || 0;
  const hopeTo = isYule ? maxHope : Math.min(maxHope, curHope + hopeAmt);
  const why = isYule ? 'At Yule all your Hope returns.'
    : hr.halved ? `You get back half your Heart (${Math.ceil(heart / 2)} of ${heart}): Rangers recover only half their Heart in an ordinary Fellowship Phase.`
    : `You get back as much Hope as your Heart (${heart}), up to your maximum.`;
  hopeDiv.innerHTML = fpState.recoveryApplied
    ? '<div class="fp-change">Already applied this phase.</div>'
    : `<div class="fp-change"><span>${hopeTo > curHope ? `Hope <b>${curHope} → ${hopeTo}</b>` : `Hope stays <b>${curHope}</b> (already full)`}</span>${fat > 0 ? ` <span class="fp-dot">·</span> <span>Fatigue <b>${fat} → 0</b></span>` : ''}</div>
       <details class="fp-why"><summary>Why?</summary><p class="hint" style="text-align:left;margin:4px 0 0">${why}${fat > 0 ? ' A week or more somewhere safe lifts all your Fatigue.' : ''}</p></details>`;
  // No Shadow, no question about shedding it (sweep 2026-12-10: it asked, and then reported −1 of 0).
  const noShadow = (parseInt(char.shadow) || 0) === 0;
  const sb = document.getElementById('fp-shadow-block'), ns = document.getElementById('fp-no-shadow');
  if (sb) sb.style.display = noShadow ? 'none' : '';
  if (ns) ns.style.display = noShadow ? '' : 'none';
  if (noShadow) { const z = document.querySelector('input[name="fp-shadow-rm"][value="0"]'); if (z) z.checked = true; }

  const yuleDiv = document.getElementById('fp-yule-extras');
  if (isYule) {
    const wits = parseInt(char.witRating) || 1;
    const age = parseInt(char.age) || 0;
    yuleDiv.style.display = 'block';
    yuleDiv.innerHTML = `
      <strong>❄️ Yule extras:</strong><br>
      • Age: ${age} → <strong>${age + 1}</strong> (+1 year)<br>
      • Bonus Skill Points: +<strong>${wits}</strong> (your WITS rating)<br>
      • All Hope restored (handled above)
    `;
  } else {
    yuleDiv.style.display = 'none';
  }

  // Cursed item Shadow Taint preview
  const taintedItems = (char.magicalItems || []).filter(mi => mi.cursed && mi.curseType === 'Shadow Taint');
  const taintEl = document.getElementById('fp-shadow-taint');
  if (taintEl) {
    if (taintedItems.length > 0) {
      taintEl.style.display = 'block';
      taintEl.innerHTML = `<strong>⚠️ Shadow Taint:</strong> ${taintedItems.length} cursed item${taintedItems.length>1?'s':''} (${taintedItems.map(i=>i.name).join(', ')}) → <strong>+${taintedItems.length} Shadow</strong> this phase. Applied after the Shadow Removal you choose below.`;
    } else {
      taintEl.style.display = 'none';
    }
  }
  // A culture's own limit on the Shadow shed: grey out what it cannot take, and say why.
  const lim = fpShadowLimit();
  document.querySelectorAll('input[name="fp-shadow-rm"]').forEach(r => {
    const over = lim.cap !== null && (parseInt(r.value) || 0) > lim.cap;
    r.disabled = over; if (r.parentElement) r.parentElement.style.opacity = over ? '.45' : '';
    if (over && r.checked) { const ok = document.querySelector(`input[name="fp-shadow-rm"][value="${lim.cap}"]`); if (ok) ok.checked = true; }
  });
  // Nothing is ticked in advance; until one is, the play bots see the choices as the scene's move.
  const _picked = !!document.querySelector('input[name="fp-shadow-rm"]:checked');
  document.querySelectorAll('input[name="fp-shadow-rm"]').forEach(r => {
    if (!_picked && !r.disabled) { r.dataset.bot = 'scene-act'; r.dataset.botAct = 'fpShadowPick'; } else { delete r.dataset.bot; delete r.dataset.botAct; }
    r.onchange = () => document.querySelectorAll('input[name="fp-shadow-rm"]').forEach(x => { delete x.dataset.bot; delete x.dataset.botAct; });
  });
  let limEl = document.getElementById('fp-shadow-limit');
  const rmBox = document.querySelector('input[name="fp-shadow-rm"]');
  if (!limEl && rmBox && rmBox.parentElement && rmBox.parentElement.parentElement) {
    limEl = document.createElement('div'); limEl.id = 'fp-shadow-limit'; limEl.className = 'hint';
    rmBox.parentElement.parentElement.insertBefore(limEl, rmBox.parentElement);
  }
  if (limEl) { limEl.textContent = lim.note; limEl.style.display = lim.note ? '' : 'none'; }

  document.getElementById('fp-recovery-status').textContent = fpState.recoveryApplied ? '✅ Recovery applied — proceed to next step' : '';
}

function fpApplyRecovery() {
  _fpEnsure();
  if (fpState.recoveryApplied) {
    // The guard is durable by design (run-1 finding 6), so "cancel and reopen to redo" was
    // simply false — reopening restores the same phase, which is the point.
    alert('Spiritual Recovery has already been applied in this Fellowship Phase — Hope and Shadow have moved once, and they only move once per phase.\n\nClosing and reopening the wizard resumes this same phase; it does not undo the recovery. Complete the phase to begin a new one.');
    return;
  }
  const heart = parseInt(char.hrtRating) || 1;
  const wits = parseInt(char.witRating) || 1;
  const isYule = fpState.phaseType === 'yule';
  const curHope = parseInt(char.hopeCur) || 0;
  const maxHope = parseInt(char.hopeMax) || 0;
  if (char.fpWizardState && char.fpWizardState.recoveryApplied) {
    alertStyled('Spiritual Recovery has already been applied in this Fellowship Phase — Hope and Shadow only move once per phase.<br><br>Finish this phase with <strong>Complete Phase</strong> on step 4; the next Fellowship Phase starts fresh.', '✅ Already applied');
    return;
  }
  const hr = fpHopeRecovery();
  const hopeAmt = hr.amount;
  char.hopeCur = Math.min(maxHope, curHope + hopeAmt);

  const lim = fpShadowLimit();
  const shadowAsked = parseInt(document.querySelector('input[name="fp-shadow-rm"]:checked')?.value) || 0;
  const shadowRm = lim.cap === null ? shadowAsked : Math.min(shadowAsked, lim.cap);
  const shadowBefore = parseInt(char.shadow) || 0;
  char.shadow = Math.max(0, shadowBefore - shadowRm);

  // Cursed item Shadow Taint — +1 Shadow per Shadow-Tainted item, applied per RAW p.165.
  const taintedItems = (char.magicalItems || []).filter(mi => mi.cursed && mi.curseType === 'Shadow Taint');
  const taintGain = taintedItems.length;
  if (taintGain > 0) {
    const cap = Math.max(0, (parseInt(char.hopeMax) || 0) - (parseInt(char.scars) || 0));
    char.shadow = Math.min(cap, char.shadow + taintGain);
  }

  const hopeGot = char.hopeCur - curHope, shed = Math.min(shadowRm, shadowBefore);
  let summary = hopeGot > 0 ? `+${hopeGot} Hope (${curHope} → ${char.hopeCur})${hr.halved ? ' — halved by the Kings of Men weakness' : ''}` : `Hope already full (${char.hopeCur})`;
  if (shed > 0) summary += ` · −${shed} Shadow`;
  if (shadowRm < shadowAsked) summary += ` (${lim.note})`;
  if (taintGain > 0) summary += ` · +${taintGain} Shadow (Cursed Taint: ${taintedItems.map(i=>i.name).join(', ')})`;
  if (char.shadow !== shadowBefore) summary += ` (Shadow: ${shadowBefore} → ${char.shadow})`;

  if (isYule) {
    char.age = (parseInt(char.age) || 0) + 1;
    char.skillPts = (parseInt(char.skillPts) || 0) + wits;
    summary += ` · Age +1 (now ${char.age}) · +${wits} Skill Points (Yule WITS bonus)`;
  }

  // Clear any active-FP bonuses from previous phase (they expire at start of new FP).
  // We do this here so the player can still see them while reviewing, but they're reset before this phase's undertakings.
  // Strengthen Fellowship and a patron's Meet Patron bonus each add +1 Fellowship rating "until the
  // next Fellowship Phase": take back what the last phase gave before this phase's undertakings.
  const _prevB = char.activeFPBonuses || {};
  const _undo = (_prevB.strengthenFellowship ? 1 : 0) + (_prevB.patronFellowship ? 1 : 0);
  if (_undo) char.fellowshipRating = Math.max(0, (parseInt(char.fellowshipRating) || 0) - _undo);
  char.activeFPBonuses = { strengthenFellowship: false, ponderMaps: false, patronFellowship: false };
  // Reset song usage flags for the upcoming Adventuring Phase
  if (Array.isArray(char.songs)) char.songs.forEach(s => { s.used = false; });

  fpState.recoveryApplied = true;
  fpState.recoverySaid = String(summary).replace(/<[^>]+>/g, '');
  fpPersist();
  saveCharacter();
  render();
  document.getElementById('fp-recovery-status').innerHTML = `✅ ${summary}`;
  // Next moves straight on, so say what the rest did where it can be seen (round 4)
  if (typeof showToast === 'function') showToast('Rested — ' + String(summary).replace(/<[^>]+>/g, ''));
}

function fpRenderStep3() {
  const sp = parseInt(char.skillPts) || 0;
  const ap = parseInt(char.advPts) || 0;
  document.getElementById('fp-xp-summary').innerHTML = `
    Skill Points: <strong>${sp}</strong> · Adventure Points: <strong>${ap}</strong>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px">
      <button class="add-row-btn" style="font-size:var(--fs-xs)" onclick="fpSpendFromWizard('skill')">Spend Skill Points</button>
      <button class="add-row-btn" style="font-size:var(--fs-xs)" onclick="fpSpendFromWizard('adv')">Spend Adventure Points</button>
    </div>
  `;
}

/** Step 3 used to be a signpost to another tab. Open the Spend XP modal from here instead;
    the wizard stays open underneath and the phase's per-rank caps still apply. */
function fpSpendFromWizard(mode) {
  fpPersist();
  if (typeof openSpendXP === 'function') openSpendXP(mode);
}

/** What an undertaking with no number to change asks of you, in a few words. */
const UNDERTAKING_TELL = {
  'Gather Rumours': 'ask the Oracle what you hear (Yes or no?, or three words), and write it down',
  'Meet Patron': 'roll a Patron Quest in the Oracle (Menu → Tools) for what your patron wants',
  'Study Magical Items': 'you learn what your marvellous things can do',
  'Recount a Story': 'replace one Distinctive Feature with a new one'
};
function fpRenderStep4() {
  const isYule = fpState.phaseType === 'yule';
  const calling = char.calling || '';
  document.getElementById('fp-undertaking-limits').innerHTML = '<strong>Pick one, then press Complete Fellowship Phase</strong> at the bottom. Picking none is fine too.<br>' + (isYule
    ? 'Yule phase: pick <strong>1 individual undertaking</strong> + <strong>1 free undertaking</strong> (only if your Calling unlocks it). Yule-only undertakings (Heal Scars / Raise an Heir / Recount a Story) can stack with another pick.'
    : `Ordinary phase: pick <strong>1 ${isSolo() ? '' : 'group '}undertaking</strong>, plus <strong>1 free one</strong> if your Calling makes it free.`);

  const list = document.getElementById('fp-undertaking-list');
  list.innerHTML = '';
  FP_UNDERTAKINGS.forEach(u => {
    const isYuleOnly = u.yuleOnly;
    const disabled = isYuleOnly && !isYule;
    const isFree = u.freeCalling === calling;
    const selected = fpState.selectedUndertakings.includes(u.id);
    const row = document.createElement('div');
    row.style.cssText = `padding:8px;border:1px solid ${selected ? 'var(--gold)' : 'var(--border)'};border-radius:var(--r-sm);background:${selected ? 'var(--gold-soft)' : (disabled ? 'var(--bg-deep)' : 'var(--pure-white)')};${disabled ? 'border-style:dashed;color:var(--text-muted);' : 'cursor:pointer;'}`;   // readable when locked: its badge says why (panel 2026-12-26)
    if (!disabled) row.onclick = () => fpToggleUndertaking(u.id);
    // A keyboard and a screen reader can pick one too: it was a bare clickable div (playtest 6, L14).
    row.setAttribute('role', 'checkbox'); row.setAttribute('aria-checked', String(selected));
    // Its name is what it shows (the name, a badge, what it does): voice control says the words it sees.
    if (disabled) row.setAttribute('aria-disabled', 'true');
    else { row.tabIndex = 0; row.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fpToggleUndertaking(u.id); } }; }
    row.innerHTML = `
      <div style="display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap">
        <input type="checkbox" ${selected ? 'checked' : ''} ${disabled ? 'disabled' : ''} tabindex="-1" aria-hidden="true" style="margin:0">
        ${FP_UNDERTAKING_ICON[u.id] ? `<svg class="ic und-ic" aria-hidden="true"><use href="#${FP_UNDERTAKING_ICON[u.id]}"/></svg>` : ''}
        <strong style="font-size:var(--fs-sm)">${u.name}</strong>
        ${isFree ? '<span class="free-badge" style="background:var(--gold-soft);color:var(--ink);border:1px solid var(--gold);padding:1px 6px;border-radius:var(--r-sm);font-size:var(--fs-xs)">Free for a ' + calling + '</span>' : ''}
        ${u.yuleOnly ? '<span style="background:var(--bg-deep);color:var(--ink);border:1px solid var(--border);padding:1px 6px;border-radius:var(--r-sm);font-size:var(--fs-xs)">Yule only</span>' : ''}
        ${selected ? '<span class="und-chosen" style="margin-left:auto;font-weight:700;color:var(--success-text);font-size:var(--fs-xs)">✓ Chosen</span>' : ''}
      </div>
      <p class="hint" style="text-align:left;margin:4px 0 0 0">${soloWord(u.desc, u.descSolo || u.desc)}</p>
    `;
    list.appendChild(row);
  });
  fpRenderFollowup();
  // An unused undertaking is not lost silently (play session S58).
  const un = document.getElementById('fp-unused');
  if (un) {
    const picks = fpState.selectedUndertakings.map(x => FP_UNDERTAKINGS.find(y => y.id === x)).filter(Boolean);
    const mainUsed = picks.some(x => !x.yuleOnly && x.freeCalling !== calling);
    un.textContent = mainUsed ? '' : (picks.length ? 'You can still pick one more undertaking before you press Complete.' : '');
    un.style.display = un.textContent ? '' : 'none';
  }
}

function fpToggleUndertaking(id) {
  _fpEnsure();
  const i = fpState.selectedUndertakings.indexOf(id);
  if (i >= 0) {
    fpState.selectedUndertakings.splice(i, 1);
  } else {
    // Enforce limits: count non-yule picks
    const u = FP_UNDERTAKINGS.find(x => x.id === id);
    const calling = char.calling || '';
    const isFreeForMe = u.freeCalling === calling;
    const currentPicks = fpState.selectedUndertakings.map(x => FP_UNDERTAKINGS.find(y => y.id === x));
    const nonYulePicks = currentPicks.filter(x => !x.yuleOnly);
    const nonYuleFree = nonYulePicks.filter(x => x.freeCalling === calling).length;
    const nonYuleMain = nonYulePicks.filter(x => x.freeCalling !== calling).length;
    if (u.yuleOnly) {
      // Yule picks always allowed (stack)
    } else if (isFreeForMe && nonYuleFree >= 1) {
      alert('You can pick only one free Calling-based undertaking per phase.');
      return;
    } else if (!isFreeForMe && nonYuleMain >= 1) {
      alert('You can pick only one main undertaking per phase. (You may add a Calling-free one if your Calling matches.)');
      return;
    }
    fpState.selectedUndertakings.push(id);
  }
  fpPersist();          // the wizard promises picks survive a close — persist on every toggle
  fpRenderStep4();
}

function fpRenderFollowup() {
  const wrap = document.getElementById('fp-undertaking-followup');
  wrap.innerHTML = '';
  const has = id => fpState.selectedUndertakings.includes(id);

  if (has('write-a-song')) {
    wrap.innerHTML += `
      <div style="padding:10px;background:var(--bg-deep);border-radius:var(--r-sm);margin-top:6px">
        <strong style="font-size:var(--fs-xs);color:var(--red-dark)">Write a Song — details</strong>
        <div style="display:flex;gap:6px;margin-top:6px">
          <select id="fp-song-type" style="flex:0 0 110px;padding:4px;font-size:var(--fs-xs)">
            <option>Lay</option><option>Song of Victory</option><option>Walking-song</option>
          </select>
          <input id="fp-song-title" placeholder="Title" style="flex:1;padding:4px;font-size:var(--fs-xs)">
        </div>
        <input id="fp-song-lyrics" placeholder="Lyrics or theme (optional)" style="width:100%;margin-top:6px;padding:4px;font-size:var(--fs-xs)">
        ${sparkRowHtml('words')}
      </div>`;
  }
  if (has('raise-heir')) {
    wrap.innerHTML += `
      <div style="padding:10px;background:var(--bg-deep);border-radius:var(--r-sm);margin-top:6px">
        <strong style="font-size:var(--fs-xs);color:var(--red-dark)">Raise an Heir — spend</strong>
        <div style="display:flex;gap:6px;margin-top:6px;align-items:center">
          <input id="fp-heir-name" placeholder="Heir name" value="${(char.heir && char.heir.name) || ''}" style="flex:1;padding:4px;font-size:var(--fs-xs)">
          <label style="font-size:var(--fs-xs)">AP & Treasure to spend:</label>
          <input id="fp-heir-ap" type="number" min="0" max="5" value="${fpState.heirInput.ap || 0}" style="width:50px;padding:4px;font-size:var(--fs-xs)">
        </div>
        <p class="hint" style="text-align:left;margin:6px 0 0 0">Equal Treasure + AP. Each AP grants +1 PE to heir (current: ${(char.heir && char.heir.pe) || 0}).</p>
        ${sparkRowHtml('name')}
      </div>`;
  }
  // Gather Rumours and Meet Patron told you to go and ask the Oracle elsewhere; the answer is here now.
  if (has('gather-rumours')) {
    wrap.innerHTML += `
      <div style="padding:10px;background:var(--bg-deep);border-radius:var(--r-sm);margin-top:6px">
        <strong style="font-size:var(--fs-xs);color:var(--red-dark)">Gather Rumours — what you hear</strong>
        <p class="hint" style="text-align:left;margin:4px 0 0 0">Read the words as a rumour, and write it down with the feather when the phase is done.</p>
        ${sparkRowHtml('words name')}
      </div>`;
  }
  if (has('meet-patron')) {
    wrap.innerHTML += `
      <div style="padding:10px;background:var(--bg-deep);border-radius:var(--r-sm);margin-top:6px">
        <strong style="font-size:var(--fs-xs);color:var(--red-dark)">Meet your Patron</strong>
        ${sparkRowHtml('patron words')}
      </div>`;
  }
  if (has('recount-story')) {
    wrap.innerHTML += `
      <div style="padding:10px;background:var(--bg-deep);border-radius:var(--r-sm);margin-top:6px">
        <strong style="font-size:var(--fs-xs);color:var(--red-dark)">Recount a Story</strong>
        <p class="hint" style="text-align:left;margin:4px 0 0 0">After completing the phase, edit your Distinctive Features on the Character tab to swap one out.</p>
      </div>`;
  }
}

function refreshFPSummary() {
  const ph = document.getElementById('fp-phases-completed');
  if (ph) ph.textContent = (parseInt(char.phasesCompleted) || 0);
  const sum = document.getElementById('fp-active-bonuses-summary');
  if (sum) {
    const bonuses = [];
    if (char.activeFPBonuses && char.activeFPBonuses.strengthenFellowship) bonuses.push('💪 Strengthen FP');
    if (char.activeFPBonuses && char.activeFPBonuses.ponderMaps) bonuses.push('🗺️ Ponder Maps');
    sum.textContent = bonuses.length > 0 ? `Active: ${bonuses.join(' · ')}` : '';
  }
}

async function fpComplete() {
  _fpEnsure();
  // Reset the Adventuring-Phase session counter that drives the saga card's pacing prompt
  // ("two or three sessions, then a Fellowship Phase" — Core Rules).
  try { const sg = sagaState(); sg.lastFpSession = parseInt(sg.sessions) || 0; sg.fpTaken = true; } catch (e) {}
  // RAW: Eye Awareness "is fully reset to its starting value at the beginning of each Adventuring
  // phase" — which is what completing a Fellowship Phase begins. Was never implemented.
  try {
    if (typeof isSolo === 'function' && isSolo() && typeof resetEyeAwarenessToStarting === 'function') {
      resetEyeAwarenessToStarting(true);
    }
  } catch (e) {}
  if (fpState.selectedUndertakings.length === 0) {
    if (!await confirmStyled('No undertakings selected. Complete phase anyway?', undefined, {yes:'Finish the phase', no:'Pick one first'})) return;
  }
  const log = [];
  if (typeof logTimeline === 'function') logTimeline('fp', 'Fellowship Phase' + (fpState.phaseType === 'yule' ? ' (Yule)' : '') + ' completed.');
  // A Fellowship Phase is a week or more somewhere safe: every night there lifts a point of
  // Fatigue, so all of it is gone by the end.
  if ((parseInt(char.fatigue) || 0) > 0) { log.push(`✅ Rested: all ${char.fatigue} Fatigue lifted`); char.fatigue = 0; }
  // The owner's ruling (2026-11-29), from the book's own pieces: a phase is at least a week of rest,
  // and a Prolonged Rest restores all Endurance (only STRENGTH if Wounded, Core Rules p.71). So the
  // week passes first (wound days tick, and a wound may mend), then the rest is applied once.
  { const woundBefore = !!char.wounded;
    if (typeof advanceDays === 'function') advanceDays(7);
    if (woundBefore && !char.wounded) log.push('✅ A week passes: the wound has mended');
    const endMax = parseInt(char.endMax) || 0, endB = parseInt(char.endCur) || 0;
    const endA = char.wounded ? Math.min(endMax, endB + (parseInt(char.strRating) || 0)) : endMax;
    char.endCur = endA;
    if (endA > endB) log.push(`✅ Rested: Endurance ${endB} → ${endA}${char.wounded ? ' (Wounded: STRENGTH only)' : ''}`);
    if (char.dying && endA > 0) char.dying = false; }

  // for...of (not forEach) so awaits in case bodies actually pause the loop —
  // Visiting Treasury prompts the player and needs the answer before continuing.
  for (const id of fpState.selectedUndertakings) {
    const u = FP_UNDERTAKINGS.find(x => x.id === id);
    switch (id) {
      case 'strengthen-fellowship':
        char.activeFPBonuses.strengthenFellowship = true;
        char.fellowshipRating = (parseInt(char.fellowshipRating) || 0) + 1;
        log.push(`✅ Strengthen Fellowship: +1 Fellowship Rating until next FP`);
        break;
      case 'ponder-maps':
        char.activeFPBonuses.ponderMaps = true;
        log.push(`✅ Ponder Maps: +1 modifier to Journey Event Feat die until next FP`);
        break;
      case 'heal-scars':
        if ((parseInt(char.advPts) || 0) < 5) {
          log.push(`⚠️ Heal Scars skipped: insufficient AP (need 5, have ${char.advPts || 0})`);
        } else if ((parseInt(char.scars) || 0) <= 0) {
          log.push(`⚠️ Heal Scars skipped: no Shadow Scars to heal`);
        } else {
          char.advPts -= 5;
          char.scars = Math.max(0, (parseInt(char.scars) || 0) - 1);
          log.push(`✅ Heal Scars: −5 AP, −1 Scar (now ${char.scars})`);
        }
        break;
      case 'raise-heir':
        const heirName = (document.getElementById('fp-heir-name')?.value || '').trim();
        const heirAp = parseInt(document.getElementById('fp-heir-ap')?.value) || 0;
        const heirCost = Math.min(heirAp, parseInt(char.advPts) || 0, parseInt(char.treasure) || 0, 5);
        if (heirCost > 0) {
          char.advPts -= heirCost;
          char.treasure -= heirCost;
          if (!char.heir) char.heir = { name: '', pe: 0 };
          char.heir.pe = (parseInt(char.heir.pe) || 0) + heirCost;
          if (heirName) char.heir.name = heirName;
          log.push(`✅ Raise an Heir (${char.heir.name || 'unnamed'}): −${heirCost} AP, −${heirCost} Treasure, heir PE now ${char.heir.pe}`);
        } else {
          log.push(`⚠️ Raise an Heir: 0 AP/Treasure spent (insufficient or input was 0)`);
        }
        break;
      case 'write-a-song':
        const songType = document.getElementById('fp-song-type')?.value || 'Lay';
        let songTitle = (document.getElementById('fp-song-title')?.value || '').trim();
        // An empty title was saved as "Untitled" without a word (play-together P3): ask once.
        if (!songTitle) { const t = await promptStyled('Your song has no title yet. What is it called? (Leave it empty to keep it untitled.)', '', 'Name your song', 'e.g. The Lay of the Lonely Hill', 'Save the name'); songTitle = String(t && t.cancel ? '' : (t || '')).trim(); }
        const songLyrics = (document.getElementById('fp-song-lyrics')?.value || '').trim();
        if (!Array.isArray(char.songs)) char.songs = [];
        char.songs.push({ type: songType, title: songTitle || 'Untitled', lyrics: songLyrics, used: false });
        log.push(`✅ Write a Song: "${songTitle || 'Untitled'}" (${songType}) added to song list`);
        break;
      case 'visiting-treasury':
        // Offer to unlock a dormant Famous Weapon/Armour quality (Core Rules p.165).
        const famousWithDormant = (char.magicalItems || []).filter(mi =>
          (mi.type === 'Famous Weapon' || mi.type === 'Famous Armour') &&
          Array.isArray(mi.qualities) && mi.qualities.some(q => !q.active)
        );
        if (famousWithDormant.length === 0) {
          log.push(`📝 Visiting the Treasury: narrative (no Famous Weapon/Armour with dormant qualities to unlock)`);
        } else {
          const pick = await showModal({
            title: '🏛️ Visiting the Treasury',
            message: 'Trade in 1 Reward from a piece of war gear to wake one dormant quality on a Famous Weapon or Armour. Which item?',
            buttons: famousWithDormant.map((mi, idx) => ({
              label: `${mi.name} — ${mi.qualities.filter(q => !q.active).length} dormant`, value: idx + 1
            })).concat([{ label: 'Skip — no unlock this phase', value: 0, cancel: true }])
          });
          if (pick >= 1 && pick <= famousWithDormant.length) {
            const chosen = famousWithDormant[pick - 1];
            const qIdx = chosen.qualities.findIndex(q => !q.active);
            if (qIdx >= 0) {
              chosen.qualities[qIdx].active = true;
              log.push(`✅ Visiting the Treasury: unlocked "${chosen.qualities[qIdx].name}" on ${chosen.name}. Mark off 1 Reward on a piece of war gear gifted to your folk.`);
            }
          } else {
            log.push(`📝 Visiting the Treasury: no unlock selected (narrative)`);
          }
        }
        break;
      case 'meet-patron':
        // Bilbo's printed ability: "Raise Fellowship by +1 when choosing Meet Patron undertaking to visit Bilbo".
        if (patronKey(char.patron) === 'Bilbo Baggins') {
          char.activeFPBonuses.patronFellowship = true;
          char.fellowshipRating = (parseInt(char.fellowshipRating) || 0) + 1;
          log.push(`✅ Meet Patron: you visit Bilbo — +1 Fellowship rating until the next Fellowship Phase`);
        } else log.push(`📝 ${u.name}: ${UNDERTAKING_TELL[u.name] || 'play it out in your story'}`);
        break;
      case 'gather-rumours': {
        // The rumour's three words are rolled for you (play session S57: "Didn't auto do the rumor?").
        const w = typeof sparkWordsText === 'function' ? sparkWordsText() : '';
        if (w) { fpState.rumourWords = w; log.push(`📝 Gather Rumours: you hear — ${w}`); }
        else log.push(`📝 ${u.name}: ${UNDERTAKING_TELL[u.name] || 'play it out in your story'}`);
        break;
      }
      default:
        // Narrative-only undertakings — just record in log
        // Say what to do with it, not "narrative (no mechanical effect)" (sweep 2026-12-10).
        log.push(`📝 ${u.name}: ${UNDERTAKING_TELL[u.name] || 'play it out in your story'}`);
    }
  }

  char.phasesCompleted = (parseInt(char.phasesCompleted) || 0) + 1;
  // Chronicle: a Yule Fellowship Phase turns the year; either way, mark the phase passing.
  if (journal && journal.clock) {
    if (fpState.phaseType === 'yule') { journal.clock.year = (parseInt(journal.clock.year) || 0) + 1; journal.clock.month = 'Afteryule'; journal.clock.day = 1; }
    saveJournal();
  }
  saveCharacter();
  render();
  // What the phase did, in the journal: it used to say only "A Fellowship Phase ends." (panel 2026-12-26).
  const inStory = !!(char.saga && char.saga.started && typeof playSay === 'function' && !(typeof tableActive === 'function' && tableActive()));
  let _fpPlain = '';
  {
    const sp = char.fpSpend || {}, grew = [];
    Object.keys(sp.skills || {}).forEach(k => { if (sp.skills[k]) grew.push(`${k} ${(_heroSkill(k) || {}).rating || ''}`.trim()); });
    Object.keys(sp.profs || {}).forEach(k => { if (sp.profs[k]) grew.push(`${k} ${(char.profs || {})[k] || ''}`.trim()); });
    if (sp.valour) grew.push(`Valour ${char.valour}`); if (sp.wisdom) grew.push(`Wisdom ${char.wisdom}`);
    const parts = [];
    if (fpState.recoverySaid) parts.push('Rest: ' + fpState.recoverySaid.replace(/^✅\s*/, '') + '.');
    if (grew.length) parts.push('You grew: ' + grew.join(', ') + '.');
    log.forEach(l => { const t = l.replace(/✅|⚠️|📝/g, '').trim(); if (t && !/^Rested/.test(t)) parts.push(t.replace(/\.?$/, '.')); });
    _fpPlain = `${fpState.phaseType === 'yule' ? 'A Yule ' : 'A '}Fellowship Phase ends.${parts.length ? ' ' + parts.join(' ') : ''}`;
    // In a saga the summary card below is the journal line; elsewhere the journal gets it here.
    if (!inStory && typeof journalAuto === 'function') journalAuto('advancement', 'milestone', _fpPlain);
  }
  const rumour = fpState.rumourWords || '';
  // The recap named Fatigue and Endurance but not the Hope that came back (play-together P4).
  if (fpState && fpState.recoverySaid && !log.some(l => /Hope/.test(l))) log.unshift('Rest: ' + fpState.recoverySaid.replace(/^✅\s*/, '') + '.');
  // The phase is OVER. Drop the in-flight state before closing, and drop `fpState` too so the
  // `fpClose()` below cannot resurrect it — the next opening must start from a clean step 1.
  fpState = null;
  char.fpWizardState = null;
  saveCharacter();
  fpClose();
  if (typeof tableFpDone === 'function') tableFpDone();   // table play: tell the Loremaster this hero is done
  // A titled recap, not awaited: an untitled "Got it" was a dead end for anyone using a screen reader.
  const lines = log.filter(l => !/Gather Rumours: you hear/.test(l)).map(l => escapeHtml(l.replace(/✅|⚠️|📝/g, '').trim().replace(/^Rest(ed)?:\s*/, '')));
  // The phase ends on its own summary card in the story (play session S57): what the rest did, the
  // Eye, and the rumour's words as their own line to write beside.
  if (inStory) {
    const eye = typeof isSolo === 'function' && isSolo() ? `The Eye's attention fades: back to ${parseInt(char.eyeAwareness) || 0}.` : '';
    playSay(`<div class="fp-sum"><strong>The rest is over.</strong><ul>${lines.map(l => `<li>${l}</li>`).join('')}${eye ? `<li>${escapeHtml(eye)}</li>` : ''}</ul></div>`, 'story', _fpPlain + (eye ? ' ' + eye : ''));
    if (rumour) playSay(`<strong>A rumour reaches you:</strong> ${escapeHtml(rumour)}. <em>Say what it tells you.</em>`, 'story', `A rumour reaches you: ${rumour}.`);
    showToast('The Fellowship Phase is over.');
  } else if (lines.length || rumour) alertStyled(lines.join('<br>') + (rumour ? `<br>A rumour reaches you: ${escapeHtml(rumour)}` : ''), 'The Fellowship Phase is over');
}

/* ---------- SKILL ENDEAVOUR ---------- */
const SE_RESISTANCE_HINTS = {
  3: 'Simple — lengthy but manageable (carry boat up slope, put out a house fire).',
  6: 'Laborious — difficult, time-consuming (search wide area, dig deep trench).',
  9: 'Daunting — hard and complicated (repair rope bridge over chasm, decipher obscure lore).'
};
const SE_RISK_HINTS = {
  standard: 'If you run out of tries, you choose: it simply fails (you lose time), or you succeed at a price.',
  hazardous: 'Every failed roll costs you: +2 Fatigue (and +1 Shadow on an Eye).',
  foolish: 'The first failed roll is a disaster: the task fails for good.'
};

function startSkillEndeavour() {
  if (typeof newcomerNeedsHelp === 'function' && newcomerNeedsHelp()) {
    alertStyled('Build a hero first — pick a <strong>Culture</strong> and <strong>Calling</strong> on the <strong>Build</strong> tab (or load a ready-made hero from ☰ Menu → ✨ Pre-generated Heroes). Until then this subsystem has no skills or attributes to roll against.', '⚠️ No hero built yet');
    return;
  }

  const task = (document.getElementById('se-task').value || '').trim();
  const resBtn = document.querySelector('#se-resistance-pick .seg-btn.active');
  const timeBtn = document.querySelector('#se-time-pick .seg-btn.active');
  const riskBtn = document.querySelector('#se-risk-pick .seg-btn.active');
  if (!resBtn || !timeBtn || !riskBtn) {
    const missing = [!resBtn && 'Resistance (how hard the task is)', !timeBtn && 'Time Limit (how many attempts you get)', !riskBtn && 'Risk Level (what failure costs)'].filter(Boolean);
    return requireStep('Still to choose: <strong>' + missing.join('</strong>, <strong>') + '</strong>.<br><br>Each is a row of buttons in the Skill Endeavour Setup card — tap one option in every row, then Begin.', 'council', 'endeavour-setup-title', '⚠️ Endeavour not set up');
  }
  char.skillEndeavour = {
    active: true,
    task: task || '',
    resistance: parseInt(resBtn.dataset.val) || 3,
    timeLimit: parseInt(timeBtn.dataset.val) || 4,
    riskLevel: riskBtn.dataset.val || 'standard',
    attemptsUsed: 0,
    successesScored: 0,
    rolls: [],
    outcome: null
  };
  saveCharacter();
  renderSkillEndeavour();
}

async function cancelSkillEndeavour() {
  if (!await confirmStyled('Cancel this endeavour? All progress will be discarded.', 'Cancel Endeavour', {yes:'Abandon endeavour', no:'Keep going'})) return;
  char.skillEndeavour.active = false;
  saveCharacter();
  renderSkillEndeavour();
}

/* ---------- Council or Endeavour: choose first (round 4) ----------
   The tab stacked two setups with two primary buttons and a divider under them. Now the player
   picks which one they face; only that setup shows, and whichever is running has the tab. */
let _councilKind = null;
/** A closed council or task (outcome shown, no longer running) gives way when a new one is chosen:
    its finished card otherwise counted as busy and hid the other setup (playtest 6, H1). */
function _clearClosedCouncil(kind) {
  const r = kind === 'council' ? char.council : char.skillEndeavour;
  if (!r || r.active || !r.outcome) return;
  if (kind === 'council') closeCouncilAndReset(); else closeSkillEndeavourAndReset();
}
function pickCouncilKind(kind) { _clearClosedCouncil(kind === 'council' ? 'endeavour' : 'council'); _councilKind = kind; _councilLayout(); const el = document.getElementById(kind === 'council' ? 'council-setup-card' : 'se-setup-card'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'auto' }); }
function _councilLayout() {
  const ch = document.getElementById('council-chooser'); if (!ch) return;
  // The chosen kind lived only in memory, so a reload during set-up on the Story screen hid the
  // set-up (panel 2026-12-26). The open scene remembers which one it was.
  const sc = (typeof char !== 'undefined' && char.saga) ? char.saga.scene : null;
  if (!_councilKind && (sc === 'council' || sc === 'endeavour')) _councilKind = sc;
  const vis = id => { const e = document.getElementById(id); return e && e.style.display !== 'none'; };
  const cRun = vis('council-active-card'), eRun = vis('se-active-card');
  const busy = cRun || eRun;
  ch.style.display = busy ? 'none' : '';
  document.getElementById('council-setup-card').style.display = (!busy && _councilKind === 'council') ? 'block' : 'none';
  document.getElementById('se-setup-card').style.display = (!busy && _councilKind === 'endeavour') ? 'block' : 'none';
  ['council', 'endeavour'].forEach(k => { const b = document.getElementById('pick-' + k); if (b) { b.classList.toggle('on', _councilKind === k); b.setAttribute('aria-pressed', String(_councilKind === k)); } });
  // Past Councils is a record, not a step — it waits below whatever is on screen
  const hist = document.getElementById('council-history-card');
  if (hist && eRun) hist.style.display = 'none';
}

function renderSkillEndeavour() {
  if (window._playSceneKind === 'endeavour' && typeof renderPlay === 'function' && !window._inRenderPlay) setTimeout(renderPlay, 0);
  const setup = document.getElementById('se-setup-card');
  const active = document.getElementById('se-active-card');
  const log = document.getElementById('se-log-card');
  if (!setup) return;
  const e = char.skillEndeavour || {};

  // Update setup hints
  const resPick = document.querySelector('#se-resistance-pick .seg-btn.active');
  const riskPick = document.querySelector('#se-risk-pick .seg-btn.active');
  if (resPick) document.getElementById('se-resistance-hint').textContent = SE_RESISTANCE_HINTS[parseInt(resPick.dataset.val)] || '';
  if (riskPick) document.getElementById('se-risk-hint').textContent = SE_RISK_HINTS[riskPick.dataset.val] || '';

  // A CLOSED endeavour stays on screen with its outcome until the player starts a new one.
  // finalizeSkillEndeavour used to force these cards visible itself, and the render() that runs
  // on the very next line re-hid them — so a Foolish Disaster vanished without a word.
  const showing = e.active || !!e.outcome;
  if (showing) {
    setup.style.display = 'none';
    active.style.display = 'block';
    log.style.display = 'block';

    const riskLabel = { standard: 'Standard', hazardous: 'Hazardous', foolish: 'Foolish' }[e.riskLevel] || e.riskLevel;
    document.getElementById('se-summary').innerHTML =
      `<strong>${escapeHtml(_namedOr(e.task, 'A long, hard task'))}</strong><br>` +
      `Resistance: <strong>${e.resistance}</strong> · Time Limit: <strong>${e.timeLimit}</strong> · Risk: <strong>${riskLabel}</strong>`;

    const succPct = e.resistance > 0 ? Math.min(100, (e.successesScored / e.resistance) * 100) : 0;
    document.getElementById('se-success-bar').style.width = succPct + '%';
    document.getElementById('se-successes-label').textContent = `${e.successesScored} / ${e.resistance}`;
    const attPct = e.timeLimit > 0 ? Math.min(100, (e.attemptsUsed / e.timeLimit) * 100) : 0;
    document.getElementById('se-attempts-bar').style.width = attPct + '%';
    document.getElementById('se-attempts-label').textContent = `${e.attemptsUsed} / ${e.timeLimit}`;
    if (typeof tallyMarks === 'function') { document.getElementById('se-tally').innerHTML = tallyMarks(e.successesScored, e.resistance); document.getElementById('se-candles').innerHTML = candleRow(e.attemptsUsed, e.timeLimit); }

    // Render skill grid (all 18 skills + Valour + Wisdom)
    const grid = document.getElementById('se-skill-grid');
    const allSkills = [
      ...SKILLS.str.map(s => ({name: s, attr: 'str'})),
      ...SKILLS.hrt.map(s => ({name: s, attr: 'hrt'})),
      ...SKILLS.wit.map(s => ({name: s, attr: 'wit'}))
    ];
    grid.innerHTML = allSkills.map(s => {
      // The dice the roll will use, gear included (it read "1d" while rolling 2), and the same Hope
      // question as the board's skill cards (panel 2026-12-26).
      const sk = _heroSkill(s.name);
      const fav = sk.favoured ? ' style="background:var(--gold-soft);border-color:var(--gold)"' : '';
      return `<button class="quick-skill" onclick="storyHope('${s.name}').then(() => rollSkillEndeavourAttempt('${s.name}'))"${fav} style="padding:6px 4px;text-align:center">
        <strong>${s.name}</strong><br><span style="font-size:var(--fs-xs);color:var(--text-muted)">${sk.rating}d · ${s.attr.toUpperCase()}</span>
      </button>`;
    }).join('');

    // End-of-endeavour
    const endSection = document.getElementById('se-end-section');
    const attemptSection = document.getElementById('se-attempt-section');
    const finished = e.successesScored >= e.resistance || e.attemptsUsed >= e.timeLimit;
    if (finished && !e.outcome) {
      attemptSection.style.display = 'none';
      endSection.style.display = 'block';
      const msg = document.getElementById('se-end-message');
      const opts = document.getElementById('se-end-options');
      const won = e.successesScored >= e.resistance;
      if (won) {
        msg.innerHTML = `🎉 <strong>Done</strong> — ${e.successesScored} successes against a Resistance of ${e.resistance}. The task is complete.`;
        opts.innerHTML = `<button class="add-row-btn" data-bot="scene-act" data-bot-act="finalizeSkillEndeavour" data-bot-outcome="success" onclick="finalizeSkillEndeavour('success')" style="width:100%;background:var(--success-text)">Done — the task is complete</button>`;
      } else {
        if (e.riskLevel === 'foolish') {
          msg.innerHTML = `💀 <strong>DISASTER!</strong> Time limit reached on a Foolish-risk endeavour. ${e.successesScored} / ${e.resistance} successes. The endeavour fails completely and cannot be resumed.`;
          opts.innerHTML = `<button class="add-row-btn" data-bot="scene-act" data-bot-act="finalizeSkillEndeavour" data-bot-outcome="disaster" onclick="finalizeSkillEndeavour('disaster')" style="width:100%;background:var(--btn-alert-bg)">Close (Disaster)</button>`;
        } else if (e.riskLevel === 'hazardous') {
          msg.innerHTML = `❌ Time limit reached on a Hazardous endeavour. ${e.successesScored} / ${e.resistance} successes. Each failed roll already imposed a Failure-with-Woe consequence.`;
          opts.innerHTML = `<button class="add-row-btn" data-bot="scene-act" data-bot-act="finalizeSkillEndeavour" data-bot-outcome="failure-with-woe" onclick="finalizeSkillEndeavour('failure-with-woe')" style="width:100%;background:var(--btn-secondary-bg)">Close (Failure with Woe)</button>`;
        } else {
          msg.innerHTML = `⏳ Time limit reached. ${e.successesScored} / ${e.resistance} successes. Choose outcome:`;
          opts.innerHTML = `
            <button class="add-row-btn" data-bot="scene-act" data-bot-act="finalizeSkillEndeavour" data-bot-outcome="simple-failure" onclick="finalizeSkillEndeavour('simple-failure')" style="width:100%;background:var(--btn-secondary-bg);margin-bottom:6px">Simple Failure (delay only)</button>
            <button class="add-row-btn" data-bot="scene-act" data-bot-act="finalizeSkillEndeavour" data-bot-outcome="woe" onclick="finalizeSkillEndeavour('woe')" style="width:100%;background:var(--btn-warn-bg)">Success with Woe (achieve at a price)</button>
          `;
        }
      }
    } else if (e.outcome) {
      attemptSection.style.display = 'none';
      endSection.style.display = 'block';
      const labels = {
        'success': '🎉 Success',
        'simple-failure': '❌ Simple Failure (delay)',
        'woe': '⚠️ Success with Woe',
        'failure-with-woe': '❌ Failure with Woe',
        'disaster': '💀 Disaster'
      };
      document.getElementById('se-end-message').innerHTML = `${labels[e.outcome] || e.outcome} — endeavour closed.`;
      document.getElementById('se-end-options').innerHTML = `<button class="add-row-btn" data-bot="scene-act" data-bot-act="closeSkillEndeavourAndReset" onclick="closeSkillEndeavourAndReset()" style="width:100%">Start New Endeavour</button>`;
    } else {
      attemptSection.style.display = 'block';
      endSection.style.display = 'none';
    }
    const sc = document.getElementById('se-cancel-btn'); if (sc) sc.hidden = endSection.style.display === 'block';

    renderSkillEndeavourLog();
  } else {
    setup.style.display = 'block';
    active.style.display = 'none';
    log.style.display = 'none';
  }
  _councilLayout();
}

/** One Council / Endeavour roll as a log row: number, dice pill, and what came of it in words.
    The rows used to read "#2 Athletics — Feat 6, total 11 vs STR TN 15, 0 ✦. No contribution. FAIL". */
function _skillLogRow(r, num) {
  const d = String(r.detail || '');
  const m = d.match(/total (\S+) vs \w+ TN (\d+)/);
  const total = m ? (m[1] === '★' ? null : parseInt(m[1])) : null, tn = m ? m[2] : '?';
  let said;
  if (r.intro) {
    const tl = (d.match(/Time Limit set to (\d+)/) || [])[1];
    said = r.success ? `A good opening — <strong>${tl || '?'} attempts</strong> to win them over.` : `A poor opening — only <strong>${tl || 3} attempts</strong>.`;
  } else if (r.contributed > 0) said = `<strong>+${r.contributed}</strong> toward the goal.`;
  else said = 'It fails — no progress toward the goal.';
  const extra = [];
  if (r.bonus) extra.push(`roleplay +${r.bonus}d`);
  if (/Support \+1d/.test(d)) extra.push('support +1d');
  const woe = d.match(/Failure-with-Woe auto-applied: ([^<]*?)\.?<\/strong>/);
  if (woe) said += ` <span class="slog-woe">Woe: ${woe[1].replace(/\s*\(now \d+\)/, '')}.</span>`;
  if (/DISASTER/.test(d)) said += ' <span class="slog-woe">Disaster — the task fails for good.</span>';
  return `<div class="slog-row"><span class="slog-n">${num}</span>${rollPillHtml(r.skill, total, tn, !!r.success)}<span class="slog-said">${said}${extra.length ? ` <small>(${extra.join(', ')})</small>` : ''}</span></div>`;
}
/** A council or long-task roll, written into the journal in plain words (they left no line at all:
    a five-roll task and a council's rolls were missing from the Journal, panel 2026-12-26). */
function _journalSkillRow(r) {
  if (!r || typeof journalAuto !== 'function') return;
  const d = String(r.detail || '');
  let said;
  if (r.intro) {
    const tl = (d.match(/Time Limit set to (\d+)/) || [])[1];
    said = r.success ? `The council opens well — ${tl || '?'} attempts to win them over.` : `The council opens poorly — only ${tl || 3} attempts.`;
  } else if (r.contributed > 0) said = `${r.skill}: +${r.contributed} toward the goal.`;
  else said = `${r.skill}: it fails — no progress toward the goal.`;
  const woe = d.match(/Failure-with-Woe auto-applied: ([^<]*?)\.?<\/strong>/);
  if (woe) said += ` It costs you: ${woe[1].replace(/\s*\(now \d+\)/, '')}.`;
  const m = d.match(/total (\S+) vs \w+ TN (\d+)/);
  const tail = m ? ` (${r.skill} roll ${m[1] === '★' ? 'Rune' : m[1]} vs ${m[2]} — ${r.success ? 'success' : 'failure'}.)` : '';
  journalAuto('ojc', 'roll', said + tail);
}
function renderSkillEndeavourLog() {
  const log = document.getElementById('se-roll-log');
  if (!log || !char.skillEndeavour) return;
  const rolls = char.skillEndeavour.rolls || [];
  if (rolls.length === 0) {
    log.innerHTML = '<div style="text-align:center;color:var(--text-faint);padding:10px;font-size:var(--fs-xs)">No attempts yet.</div>';
    return;
  }
  log.innerHTML = rolls.slice().reverse().map((r, i) => _skillLogRow(r, rolls.length - i)).join('');
}

function rollSkillEndeavourAttempt(skillName) {
  const e = char.skillEndeavour;
  if (!e || !e.active) return;
  if (e.attemptsUsed >= e.timeLimit) { alert('Time limit reached.'); return; }
  if (e.successesScored >= e.resistance) { alert('Already succeeded.'); return; }

  const s = char.skills[skillName] || { rating: 0, favoured: false };
  const tnAttr = SKILLS.str.includes(skillName) ? 'str' : (SKILLS.hrt.includes(skillName) ? 'hrt' : 'wit');
  const actualTn = parseInt(char[tnAttr + 'TN']) || 14;
  const roleplayBonus = parseInt(document.querySelector('#se-roleplay-pick .seg-btn.active')?.dataset.val) || 0;
  const successDice = Math.max(0, _heroSkill(skillName).rating + roleplayBonus);
  let fav = s.favoured ? 'fav' : 'normal';
  const r = _doInlineRoll(successDice, fav, actualTn, `${skillName} · Skill Endeavour`);
  let success = r.outcome.startsWith('SUCCESS');
  if (heroIsMiserable() && r.featSpecial === 'eye') success = false;

  e.attemptsUsed += 1;
  const contributed = success ? (1 + r.icons) : 0;
  e.successesScored += contributed;

  let detail = `Feat ${r.featLabel}, total ${r.total ?? '★'} vs ${tnAttr.toUpperCase()} TN ${actualTn}, ${r.icons} ✦.`;
  if (success) detail += ` Contributed +${contributed}.`;
  else detail += ` No contribution.`;

  // Hazardous risk: each failed roll applies a Failure-with-Woe consequence. We auto-apply
  // a default mechanical setback (+2 Fatigue) so the cost is real, not just narrated. The
  // LM can adjust afterwards. Eye-die failures hurt more (+1 Shadow on top).
  let woeApplied = false;
  let disaster = false;
  if (!success && e.riskLevel === 'hazardous') {
    const fatBefore = parseInt(char.fatigue) || 0;
    char.fatigue = fatBefore + 2;
    let woeBits = `+2 Fatigue (now ${char.fatigue})`;
    if (r.featSpecial === 'eye') {
      const cap = Math.max(0, (parseInt(char.hopeMax) || 0) - (parseInt(char.scars) || 0));
      const sBefore = parseInt(char.shadow) || 0;
      char.shadow = Math.min(cap, sBefore + 1);
      woeBits += `, +${char.shadow - sBefore} Shadow (👁)`;
    }
    detail += ` ⚠️ <strong>Failure-with-Woe auto-applied: ${woeBits}.</strong>`;
    woeApplied = true;
  }
  // Foolish risk: a single failed roll is a Disaster — the endeavour ends immediately.
  if (!success && e.riskLevel === 'foolish') {
    detail += ` 💀 <strong>DISASTER on a Foolish endeavour — it fails and cannot be resumed.</strong>`;
    disaster = true;
  }

  e.rolls.push({
    skill: skillName,
    success,
    icons: r.icons,
    contributed,
    bonus: roleplayBonus,
    woeApplied,
    detail
  });
  _journalSkillRow(e.rolls[e.rolls.length - 1]);
  saveCharacter();
  if (disaster) {
    finalizeSkillEndeavour('disaster');  // keeps the active+log cards visible with the outcome
    alertStyled('💀 <strong>Disaster.</strong><br><br>A failed roll on a <strong>Foolish</strong> endeavour ends it outright — ' +
      escapeHtml(_namedOr(char.skillEndeavour.task, 'the task')) + ' fails and <strong>cannot be resumed</strong>. ' +
      'Whatever you were attempting is beyond reach by this route; find another.', '💀 Disaster');
  } else {
    renderSkillEndeavour();
  }
  render();  // Fatigue/Shadow counters changed
  // Reset roleplay bonus to None
  document.querySelectorAll('#se-roleplay-pick .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === '0'));
}

const SE_OUTCOME_WORDS = {
  success: 'you managed it',
  woe: 'you managed it, at a price',
  'simple-failure': 'it failed, and costs you time',
  'failure-with-woe': 'it failed, and it cost you',
  disaster: 'it ended in disaster'
};
function finalizeSkillEndeavour(outcome) {
  if (!char.skillEndeavour || !char.skillEndeavour.active) return;
  if (outcome === 'success' || outcome === 'woe') offerMilestone('Overcome a tricky obstacle', 'Overcome a tricky obstacle');
  char.skillEndeavour.outcome = outcome;
  char.skillEndeavour.active = false;
  const _seSaid = SE_OUTCOME_WORDS[outcome] || String(outcome);
  if (typeof logTimeline === 'function') logTimeline('endeavour', `Skill Endeavour — ${_namedOr(char.skillEndeavour.task, 'a prolonged task')}: ${_seSaid}.`);
  if (typeof journalAuto === 'function') journalAuto('ojc', 'result', `${outcome === 'success' || outcome === 'woe' ? 'The task is done' : 'The task is over'}${_namedOr(char.skillEndeavour.task, '') ? ' — ' + char.skillEndeavour.task : ''}: ${_seSaid}.`);
  if (typeof playNote === 'function') playNote(`<strong>${outcome === 'success' || outcome === 'woe' ? 'The task is done' : 'The task is over'}</strong>${_namedOr(char.skillEndeavour.task, '') ? ' — ' + escapeHtml(char.skillEndeavour.task) : ''}: ${_seSaid}.`);
  saveCharacter();
  renderSkillEndeavour();       // shows the closed endeavour + its outcome (see `showing` there)
  document.getElementById('se-active-card').style.display = 'block';
  document.getElementById('se-log-card').style.display = 'block';
  document.getElementById('se-setup-card').style.display = 'none';
  document.getElementById('se-cancel-btn').style.display = 'none';
  _councilLayout();
}

function closeSkillEndeavourAndReset() {
  char.skillEndeavour = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.skillEndeavour));
  saveCharacter();
  renderSkillEndeavour();
  document.getElementById('se-cancel-btn').style.display = 'block';
}

/* ---------- COUNCIL ---------- */
const COUNCIL_RESISTANCE_HINTS = {
  3: 'Reasonable — folk lose nothing by helping, or you offer equal value.',
  6: 'Bold — goal profits you more than the people you\'re asking.',
  9: 'Outrageous — request is dangerous or has scarce/no reward for them.'
};
const COUNCIL_ATTITUDE_HINTS = {
  reluctant: 'Lose (1d). Audience has reason to be unwilling — prejudice, prior grievance, or similar.',
  open: 'No modifier. Default attitude — general willingness to listen.',
  friendly: 'Gain (1d). Audience is keen to hear you — friend of the family, recommended by note, etc.'
};

function _councilSkillRating(skillName) {
  const s = char.skills[skillName] || { rating: 0, favoured: false };
  return s;
}

function startCouncil() {
  if (typeof newcomerNeedsHelp === 'function' && newcomerNeedsHelp()) {
    alertStyled('Build a hero first — pick a <strong>Culture</strong> and <strong>Calling</strong> on the <strong>Build</strong> tab (or load a ready-made hero from ☰ Menu → ✨ Pre-generated Heroes). Until then this subsystem has no skills or attributes to roll against.', '⚠️ No hero built yet');
    return;
  }

  const topic = (document.getElementById('c-topic').value || '').trim();
  const resBtn = document.querySelector('#c-resistance-pick .seg-btn.active');
  const attBtn = document.querySelector('#c-attitude-pick .seg-btn.active');
  if (!resBtn || !attBtn) {
    const missing = [!resBtn && 'Resistance (how hard they are to sway)', !attBtn && 'Audience Attitude (how they feel about you)'].filter(Boolean);
    return requireStep('Still to choose: <strong>' + missing.join('</strong> and <strong>') + '</strong>.<br><br>Each is a row of buttons in the Council Setup card — tap one option in every row, then Begin.', 'council', 'council-setup-title', '⚠️ Council not set up');
  }
  char.council = {
    active: true,
    topic: topic || '',
    resistance: parseInt(resBtn.dataset.val) || 3,
    attitude: attBtn.dataset.val || 'open',
    introRolled: false,
    timeLimit: 0,
    attemptsUsed: 0,
    successesScored: 0,
    rolls: [],
    outcome: null
  };
  saveCharacter();
  renderCouncil();
}

async function cancelCouncil() {
  if (!await confirmStyled('Cancel this council? All progress will be discarded.', 'Cancel Council', {yes:'Abandon council', no:'Keep going'})) return;
  char.council.active = false;
  saveCharacter();
  renderCouncil();
}

function renderCouncil() {
  if (window._playSceneKind === 'council' && typeof renderPlay === 'function' && !window._inRenderPlay) setTimeout(renderPlay, 0);
  const setup = document.getElementById('council-setup-card');
  const active = document.getElementById('council-active-card');
  const log = document.getElementById('council-log-card');
  if (!setup) return;
  const c = char.council || {};

  // Update setup hints
  const resPick = document.querySelector('#c-resistance-pick .seg-btn.active');
  const attPick = document.querySelector('#c-attitude-pick .seg-btn.active');
  if (resPick) document.getElementById('c-resistance-hint').textContent = COUNCIL_RESISTANCE_HINTS[parseInt(resPick.dataset.val)] || '';
  if (attPick) document.getElementById('c-attitude-hint').textContent = COUNCIL_ATTITUDE_HINTS[attPick.dataset.val] || '';

  if (c.active) {
    setup.style.display = 'none';
    active.style.display = 'block';
    log.style.display = 'block';

    const attLabel = { reluctant: 'Reluctant −1d', open: 'Open', friendly: 'Friendly +1d' }[c.attitude] || c.attitude;
    document.getElementById('c-summary').innerHTML =
      `<strong>${escapeHtml(_namedOr(c.topic, 'Winning someone over'))}</strong><br>` +
      `Resistance: <strong>${c.resistance}</strong> · Attitude: <strong>${attLabel}</strong>` +
      (c.introRolled ? ` · Time Limit: <strong>${c.timeLimit}</strong>` : '');

    // Progress bars
    const succPct = c.resistance > 0 ? Math.min(100, (c.successesScored / c.resistance) * 100) : 0;
    document.getElementById('c-success-bar').style.width = succPct + '%';
    document.getElementById('c-successes-label').textContent = `${c.successesScored} / ${c.resistance}`;
    const attPct = c.timeLimit > 0 ? Math.min(100, (c.attemptsUsed / c.timeLimit) * 100) : 0;
    document.getElementById('c-attempts-bar').style.width = attPct + '%';
    document.getElementById('c-attempts-label').textContent = c.timeLimit > 0 ? `${c.attemptsUsed} / ${c.timeLimit}` : `${c.attemptsUsed} / —`;
    if (typeof tallyMarks === 'function') { document.getElementById('c-tally').innerHTML = tallyMarks(c.successesScored, c.resistance); document.getElementById('c-candles').innerHTML = candleRow(c.attemptsUsed, c.timeLimit); }

    // Phase visibility
    document.getElementById('c-intro-section').style.display = c.introRolled ? 'none' : 'block';
    const interactionDone = c.successesScored >= c.resistance || (c.timeLimit > 0 && c.attemptsUsed >= c.timeLimit);
    document.getElementById('c-interaction-section').style.display = (c.introRolled && !interactionDone) ? 'block' : 'none';

    // Support button state
    const supBtn = document.getElementById('c-support-btn');
    const supHint = document.getElementById('c-support-hint');
    if (supBtn) {
      supBtn.classList.toggle('active', !!c.supportNext);
      supBtn.style.background = c.supportNext ? 'var(--success-text)' : 'var(--btn-secondary-bg)';
      supBtn.textContent = c.supportNext ? '🤝 Support armed — +1d on next roll (tap to cancel)' : '🤝 Companion Support (+1d next roll)';
    }
    if (supHint) {
      supHint.style.display = c.supportNext ? 'block' : 'none';
      supHint.textContent = 'A companion is spending 1 Hope (on their own sheet) to support your next roll.';
    }

    // End-of-council
    const endSection = document.getElementById('c-end-section');
    if (c.introRolled && interactionDone && !c.outcome) {
      endSection.style.display = 'block';
      const won = c.successesScored >= c.resistance;
      const msg = document.getElementById('c-end-message');
      const opts = document.getElementById('c-end-options');
      if (won) {
        msg.innerHTML = `🎉 <strong>Won over</strong> — ${c.successesScored} successes against a Resistance of ${c.resistance}. You get what you asked for.`;
        opts.innerHTML = `<button class="add-row-btn" data-bot="scene-act" data-bot-act="finalizeCouncil" data-bot-outcome="success" onclick="finalizeCouncil('success')" style="width:100%;background:var(--success-text)">Done — you won them over</button>`;
      } else {
        msg.innerHTML = `⏳ Time limit reached. ${c.successesScored} / ${c.resistance} successes. Choose outcome:`;
        opts.innerHTML = `
          <button class="add-row-btn" data-bot="scene-act" data-bot-act="finalizeCouncil" data-bot-outcome="failure" onclick="finalizeCouncil('failure')" style="width:100%;background:var(--btn-secondary-bg);margin-bottom:6px">Accept Failure (refused outright)</button>
          <button class="add-row-btn" data-bot="scene-act" data-bot-act="finalizeCouncil" data-bot-outcome="woe" onclick="finalizeCouncil('woe')" style="width:100%;background:var(--btn-warn-bg)">Success with Woe (achieve the goal at a price)</button>
        `;
      }
    } else if (c.outcome) {
      endSection.style.display = 'block';
      const labels = { success: '🎉 Success', failure: '❌ Failed (refused)', woe: '⚠️ Success with Woe' };
      document.getElementById('c-end-message').innerHTML = `${labels[c.outcome] || c.outcome} — council closed.`;
      document.getElementById('c-end-options').innerHTML = `<button class="add-row-btn" data-bot="scene-act" data-bot-act="closeCouncilAndReset" onclick="closeCouncilAndReset()" style="width:100%">Start New Council</button>`;
    } else {
      endSection.style.display = 'none';
    }
    // Once the council is decided there is nothing left to cancel (sweep 2026-12-10).
    const cc = document.getElementById('c-cancel-btn'); if (cc) cc.hidden = endSection.style.display === 'block';

    renderCouncilLog();
  } else {
    setup.style.display = 'block';
    active.style.display = 'none';
    log.style.display = 'none';
  }
  renderCouncilHistory();
  _councilLayout();
}

function renderCouncilHistory() {
  const card = document.getElementById('council-history-card');
  if (!card) return;
  const hist = Array.isArray(char.councilHistory) ? char.councilHistory : [];
  if (hist.length === 0) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  document.getElementById('c-history-count').textContent = `(${hist.length})`;
  const labels = { success: '🎉 Success', failure: '❌ Failed', woe: '⚠️ Success with Woe' };
  document.getElementById('c-history-list').innerHTML = hist.slice().reverse().map((h, i) => {
    const num = hist.length - i;
    return `<div style="padding:6px 8px;border-bottom:1px solid var(--border)">
      <strong>#${num} ${escapeHtml(_namedOr(h.topic, 'A council'))}</strong>${h.when ? ` <small style="color:var(--text-faint)">${escapeHtml(h.when)}</small>` : ''}<br>
      <small>${labels[h.outcome] || h.outcome} · ${h.successesScored}/${h.resistance} successes in ${h.attemptsUsed} attempt(s)</small>
    </div>`;
  }).join('');
  _councilLayout();
}

async function clearCouncilHistory() {
  if (!await confirmStyled('Clear all saved council summaries? This cannot be undone.', 'Clear Council History', {yes:'Clear summaries', no:'Keep them'})) return;
  char.councilHistory = [];
  saveCharacter();
  renderCouncil();
}

function renderCouncilLog() {
  const log = document.getElementById('c-roll-log');
  if (!log || !char.council) return;
  const rolls = char.council.rolls || [];
  if (rolls.length === 0) {
    log.innerHTML = '<div style="text-align:center;color:var(--text-faint);padding:10px;font-size:var(--fs-xs)">No rolls yet — make the Introduction roll to begin.</div>';
    return;
  }
  log.innerHTML = rolls.slice().reverse().map((r, i) => _skillLogRow(r, rolls.length - i)).join('');
}

function rollCouncilIntro(skillName) {
  const c = char.council;
  if (!c || !c.active) return;
  if (c.introRolled) { alert('Introduction already done.'); return; }
  const s = _councilSkillRating(skillName);
  const tn = parseInt(char.witTN) || 14;  // Introduction skills are Wits-based (Awe is Str, but Courtesy/Riddle are Wits)
  // Better: derive TN from skill's attribute group
  const tnAttr = SKILLS.str.includes(skillName) ? 'str' : (SKILLS.hrt.includes(skillName) ? 'hrt' : 'wit');
  const actualTn = parseInt(char[tnAttr + 'TN']) || 14;
  // Attitude modifier (applied as +1d/-1d on success dice)
  const attMod = c.attitude === 'reluctant' ? -1 : (c.attitude === 'friendly' ? 1 : 0);
  const successDice = Math.max(0, _heroSkill(skillName).rating + attMod);
  let fav = s.favoured ? 'fav' : 'normal';
  const r = _doInlineRoll(successDice, fav, actualTn, `${skillName} · Council introduction`);
  let success = r.outcome.startsWith('SUCCESS');
  if (heroIsMiserable() && r.featSpecial === 'eye') success = false;

  c.introRolled = true;
  c.timeLimit = success ? (4 + r.icons) : 3;
  c.rolls.push({
    skill: skillName,
    success,
    icons: r.icons,
    contributed: 0,
    bonus: 0,
    intro: true,
    detail: `Feat ${r.featLabel}, total ${r.total ?? '★'} vs ${tnAttr.toUpperCase()} TN ${actualTn}, ${r.icons} ✦. Attitude ${c.attitude} (${attMod >= 0 ? '+' : ''}${attMod}d). Time Limit set to ${c.timeLimit}.`
  });
  _journalSkillRow(c.rolls[c.rolls.length - 1]);
  saveCharacter();
  renderCouncil();
  // The opening decides the time you have: say so in the story, not only in the log behind
  // "All the numbers" (playtest 7, L4).
  if (typeof playNote === 'function') playNote(success
    ? `${escapeHtml(skillName)}: <strong>a good opening</strong>. You have ${c.timeLimit} attempts to win them over.`
    : `${escapeHtml(skillName)}: <strong>a poor opening</strong>. Only ${c.timeLimit} attempts to win them over.`);
}

function rollCouncilAttempt(skillName) {
  const c = char.council;
  if (!c || !c.active || !c.introRolled) return;
  if (c.attemptsUsed >= c.timeLimit) { alert('Time limit reached.'); return; }
  if (c.successesScored >= c.resistance) { alert('Already succeeded.'); return; }

  const s = _councilSkillRating(skillName);
  const tnAttr = SKILLS.str.includes(skillName) ? 'str' : (SKILLS.hrt.includes(skillName) ? 'hrt' : 'wit');
  const actualTn = parseInt(char[tnAttr + 'TN']) || 14;
  const attMod = c.attitude === 'reluctant' ? -1 : (c.attitude === 'friendly' ? 1 : 0);
  const roleplayBonus = parseInt(document.querySelector('#c-roleplay-pick .seg-btn.active')?.dataset.val) || 0;
  const supportBonus = c.supportNext ? 1 : 0;
  const successDice = Math.max(0, _heroSkill(skillName).rating + attMod + roleplayBonus + supportBonus);
  let fav = s.favoured ? 'fav' : 'normal';
  const r = _doInlineRoll(successDice, fav, actualTn, `${skillName} · Council`);
  let success = r.outcome.startsWith('SUCCESS');
  if (heroIsMiserable() && r.featSpecial === 'eye') success = false;

  c.attemptsUsed += 1;
  const contributed = success ? (1 + r.icons) : 0;
  c.successesScored += contributed;
  c.rolls.push({
    skill: skillName,
    success,
    icons: r.icons,
    contributed,
    bonus: roleplayBonus,
    intro: false,
    detail: `Feat ${r.featLabel}, total ${r.total ?? '★'} vs ${tnAttr.toUpperCase()} TN ${actualTn}, ${r.icons} ✦. Attitude ${c.attitude} (${attMod >= 0 ? '+' : ''}${attMod}d).${supportBonus ? ' 🤝 Support +1d.' : ''}` + (success ? ` Contributed +${contributed}.` : ` No contribution.`)
  });
  c.supportNext = false;  // support is one-shot
  _journalSkillRow(c.rolls[c.rolls.length - 1]);
  saveCharacter();
  renderCouncil();
  // Reset roleplay bonus to 0 after each attempt (one-shot)
  document.querySelectorAll('#c-roleplay-pick .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === '0'));
}

// Companion Support (Core Rules p.106): a companion spends 1 Hope (on their own sheet) to
// grant the speaker +1d on their next Interaction roll. One-shot; toggle off to cancel.
function toggleCouncilSupport() {
  const c = char.council;
  if (!c || !c.active || !c.introRolled) return;
  c.supportNext = !c.supportNext;
  saveCharacter();
  renderCouncil();
}

function finalizeCouncil(outcome) {
  if (!char.council || !char.council.active) return;
  offerMilestone('Participate in a Council', null);
  char.council.outcome = outcome;
  char.council.active = false;  // mark inactive but keep state visible until reset
  if (typeof logTimeline === 'function') logTimeline('council', `Council — ${_namedOr(char.council.topic, 'a matter of some weight')}: ${outcome}.`);
  const _said = { success: 'you won them over', failure: 'they refused', woe: 'you got your way, at a price' }[outcome] || String(outcome);
  if (typeof playNote === 'function') playNote(`<strong>The council ends</strong>${_namedOr(char.council.topic, '') ? ' — ' + escapeHtml(char.council.topic) : ''}: ${escapeHtml(_said)}.`);
  // Persist a summary to the council history.
  if (!Array.isArray(char.councilHistory)) char.councilHistory = [];
  char.councilHistory.push({
    topic: char.council.topic,
    outcome,
    successesScored: char.council.successesScored,
    resistance: char.council.resistance,
    attemptsUsed: char.council.attemptsUsed,
    when: char.dayCount ? `Day ${char.dayCount}` : ''
  });
  saveCharacter();
  renderCouncil();
  // The choice is made: the outcome buttons go (they stayed on the board — playtest 7, L5).
  { const em = document.getElementById('c-end-message'), eo = document.getElementById('c-end-options');
    const lab = { success: 'Success', failure: 'Failed (refused)', woe: 'Success with Woe' }[outcome] || outcome;
    if (em) em.innerHTML = `${lab} — the council is over.`;
    if (eo) eo.innerHTML = `<button class="add-row-btn" data-bot="scene-act" data-bot-act="closeCouncilAndReset" onclick="closeCouncilAndReset()" style="width:100%">Start New Council</button>`; }
  const _coutcome = { success: 'succeeded', failure: 'failed', woe: 'succeeded at a price' }[outcome] || outcome;
  if (typeof journalAuto === 'function') journalAuto('ojc', 'result', `Council "${_namedOr(char.council.topic, 'a matter of some weight')}" ${_coutcome} (${char.council.successesScored}/${char.council.resistance} successes).`);
  // Show log + outcome until player taps "Start New Council"
  // Need to keep cards visible — override the active toggle
  document.getElementById('council-active-card').style.display = 'block';
  document.getElementById('council-log-card').style.display = 'block';
  document.getElementById('council-setup-card').style.display = 'none';
  document.getElementById('c-cancel-btn').style.display = 'none';
  _councilLayout();
}

function closeCouncilAndReset() {
  char.council = JSON.parse(JSON.stringify(DEFAULT_CHARACTER.council));
  saveCharacter();
  renderCouncil();
  document.getElementById('c-cancel-btn').style.display = 'block';
}

/* ---------- JOURNEY ---------- */
function _doInlineRoll(successDice, fav, tn, label, opts) {
  opts = opts || {};
  const foe = !!opts.foe;   // a foe's dice: none of the hero's states (Despair, Weary) apply to them
  // Hope spent before a story roll (storyHope): its die joins this, the next hero roll.
  if (!foe && window._storyHopeDice) { successDice += window._storyHopeDice; if (label) label += ' · Hope'; window._storyHopeDice = 0; }
  // Inline dice roller used by Journey for Marching Tests / Event Feat dice / Arrival roll.
  // Returns: { featValue, featSpecial, featLabel, total, icons, outcome }
  // Despair (Core Rules p.137): at Shadow + Scars = Max Hope, every Feat die is Ill-Favoured.
  // Layer it against the caller's fav per RAW p.20 (Fav + Ill cancel to Normal).
  if (!foe && shadowDespairActive()) fav = (fav === 'fav') ? 'normal' : 'ill';
  const weary = !foe && heroIsWeary();
  let featRolls;
  // An adversary reads the Feat die the other way round: the Eye is its best result (an automatic
  // success), the Gandalf Rune counts 0. A hero's "Favoured by the Grey Wizard" is no help to a foe.
  const roll1 = () => { const r = rollFeatOnce(); if (!foe) return r;
    if (r.special === 'rune') return { label: 'ᚱ', value: 0, special: 'rune' };
    if (r.special === 'greyWizard') return { label: '1', value: 1 };
    return r; };
  if (fav === 'normal') featRolls = [roll1()];
  else featRolls = [roll1(), roll1()];
  const score = r => foe ? (r.special === 'eye' ? 100 : r.value) : (r.special === 'rune' ? 100 : (r.special === 'eye' ? -100 : r.value));
  featRolls.sort((a, b) => score(b) - score(a));
  const chosen = (fav === 'ill') ? featRolls[featRolls.length - 1] : featRolls[0];
  const successRolls = [];
  for (let i = 0; i < successDice; i++) {
    const v = Math.floor(Math.random() * 6) + 1;
    // Weary: a Success die showing 1, 2 or 3 counts as 0 — on every roll, as on the Dice tab.
    successRolls.push({ value: v, icon: v === 6, wearied: weary && v <= 3 });
  }
  const icons = successRolls.filter(s => s.icon).length;
  const sumSuccess = successRolls.reduce((sum, s) => sum + (s.wearied ? 0 : s.value), 0);
  const autoWin = foe ? chosen.special === 'eye' : chosen.special === 'rune';
  const total = autoWin ? null : chosen.value + sumSuccess;
  let outcome;
  if (tn === null) outcome = 'N/A';
  else if (autoWin) outcome = foe ? 'SUCCESS (Eye)' : 'SUCCESS (Rune)';
  // An Eye counts as 0 on the Feat die; it is an automatic failure only for a Miserable hero —
  // exactly as on the Dice tab. Every other roll (Play, Journey, Council, Endeavour, attacks)
  // used to fail outright on any Eye, however many Success dice came up.
  else if (!foe && chosen.special === 'eye' && heroIsMiserable()) outcome = 'FAIL (Eye)';
  else if (total >= tn) outcome = 'SUCCESS';
  else outcome = 'FAIL';
  const res = { featValue: chosen.value, featSpecial: chosen.special, featLabel: chosen.label, total, icons, outcome, weary, dice: successRolls };
  botRoll({ kind: foe ? 'foe' : 'hero', label: label || '', fav, feats: featRolls.map(botFace), face: botFace(chosen),
    dice: successRolls.map(x => x.value), weary, miserable: !foe && heroIsMiserable(), despair: !foe && shadowDespairActive(), tn, total, icons, outcome });
  if (!foe) _soloEyeFromRoll(res);
  // One record of every roll: rolls made on Play, the Journey, the Council and the Endeavour
  // go into the Dice tab's history too (they used to leave no trace there).
  if (label && tn !== null && typeof history !== 'undefined' && Array.isArray(history)) {
    history.unshift({ at: Date.now(), label, total: chosen.special === 'rune' ? '★' : total, outcome, tn, icons,
      feat: chosen.special || chosen.value, dice: successRolls.map(x => x.value),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
    if (history.length > ROLL_KEEP) history.length = ROLL_KEEP;
    try { saveHistory(); if (typeof renderHistory === 'function') renderHistory(); } catch (e) {}
    if (!foe) showRollMoment(history[0]);
  }
  return res;
}

/** Before a roll the story makes for you: spend 1 Hope for +1 Success die (+2 when Inspired)?
    The rules have Hope spent BEFORE the dice are cast; only "Roll a skill" used to ask, so every
    Travel, event, attempt, healing or council roll went by without the choice. Asked only when
    there is Hope to spend; the die is added to the next hero roll (_doInlineRoll). */
/** The chance a roll succeeds: the Feat die (1–10, the Eye counts 0 and fails a Miserable hero,
    the Rune always succeeds; Favoured keeps the better of two, Ill-favoured the worse) plus `dice`
    Success dice (Weary: 1–3 count 0). Exact, by counting every outcome. */
function rollChance(dice, tn, fav, weary, miserable) {
  dice = Math.max(0, parseInt(dice) || 0); tn = parseInt(tn) || 0;
  let dist = [1];                                   // dist[s] = P(Success dice total = s)
  const face = [1, 2, 3, 4, 5, 6].map(v => weary && v <= 3 ? 0 : v);
  for (let i = 0; i < dice; i++) {
    const nd = []; dist.forEach((p, s) => face.forEach(v => { nd[s + v] = (nd[s + v] || 0) + p / 6; })); dist = nd.map(x => x || 0);
  }
  const atLeast = need => dist.reduce((a, p, s) => a + (s >= need ? p : 0), 0);
  const rank = f => f === 12 ? 13 : f === 11 ? 0 : f;     // Rune best, Eye worst
  const outcome = f => f === 12 ? 1 : f === 11 ? (miserable ? 0 : atLeast(tn)) : atLeast(tn - f);
  let p = 0;
  if (fav === 'fav' || fav === 'ill') {
    for (let a = 1; a <= 12; a++) for (let b = 1; b <= 12; b++) {
      const keep = (fav === 'fav') === (rank(a) >= rank(b)) ? a : b; p += outcome(keep) / 144;
    }
  } else for (let f = 1; f <= 12; f++) p += outcome(f) / 12;
  return p;
}
async function storyHope(what, diceOverride) {
  window._storyHopeDice = 0;
  if (window._storyHopeOff) return 0;                                 // the harness (GOTCHA 47)
  if (typeof tableActive === 'function' && tableActive()) return 0;   // a table sheet has its own rolls
  const hope = parseInt(char.hopeCur) || 0; if (hope <= 0) return 0;
  // Strider Mode's own feature: "Inspired on all Skill rolls while journeying" — every story roll on
  // the road is a skill roll, so a Hope spend there is worth two dice (the Dice tab already did this).
  const roadInsp = !!(char.striderMode && char.journey && char.journey.active);
  const spent = !!(typeof diceState !== 'undefined' && diceState.inspired);
  const insp = spent || roadInsp, n = insp ? 2 : 1;
  // The question shows what is at stake — the target, the dice, the chance with and without Hope —
  // and is not asked when the extra die would change almost nothing (owner's choice 2026-12-26:
  // asked 16–25 times a saga with the odds hidden and "Spend" as the main button).
  let odds = '';
  const isSkill = typeof SKILLS !== 'undefined' && Object.values(SKILLS).some(a => a.includes(what));
  if (isSkill) {
    const sk = _heroSkill(what), dice = diceOverride != null ? diceOverride : sk.rating;
    const despair = typeof shadowDespairActive === 'function' && shadowDespairActive();
    const fav = sk.favoured && !despair ? 'fav' : despair && !sk.favoured ? 'ill' : 'normal';
    const w = heroIsWeary(), m = heroIsMiserable();
    const p0 = rollChance(dice, sk.tn, fav, w, m), p1 = rollChance(dice + n, sk.tn, fav, w, m);
    if (p1 - p0 < 0.03) return 0;                    // it would change almost nothing: no question
    const pc = x => Math.round(x * 100) + '%';
    odds = `<p style="margin:0 0 8px">${escapeHtml(what)}: the big Feat die and ${dice} Success ${dice === 1 ? 'die' : 'dice'}, needing <strong>${sk.tn}</strong> or more.</p>` +
      `<p style="margin:0 0 8px">Chance to succeed: <strong>${pc(p0)}</strong> without Hope · <strong>${pc(p1)}</strong> with it.</p>`;
  }
  const v = await showModal({
    title: `Spend Hope on this ${what} roll?`,
    message: odds + `Spend 1 ${plainTerm('Hope', 'your spirit, spent for an extra die')} for +${n} ${n === 1 ? 'die' : 'dice'}${roadInsp && !spent ? ' — 2 dice, not 1, because a Strider on the road is Inspired' : insp ? ' (you are Inspired)' : char.striderMode ? ' (on the road it would be 2 dice: a Strider travelling is Inspired)' : ''}? You have ${hope} Hope. Spending is up to you. It is chosen before the dice are cast.`,
    buttons: [{ label: 'Roll without it', value: 'no' }, { label: `Spend 1 Hope (+${n}d)`, value: 'hope', secondary: true }]
  });
  if (v !== 'hope') return 0;
  adj('hopeCur', -1);
  if (spent && !roadInsp) { diceState.inspired = false; diceState.inspiredSource = ''; }
  window._storyHopeDice = n;
  return n;
}

/* ---------- The roll moment (storybook stage 2) ----------
   A roll made in the story takes the whole screen for a breath: the dice land large, one word says
   how it went, one line says what was rolled. A tap (or two and a half seconds) returns to the
   story, where the next beat says what it meant. Only on the Story screen, only for the hero's own rolls.
   Deliberately NOT a .menu-overlay: the Fortune offer waits for those (GOTCHA 25). */
function showRollMoment(h) {
  if (!h) return;
  const pp = document.getElementById('panel-play');
  if (!pp || !pp.classList.contains('active')) return;
  if (typeof tableActive === 'function' && tableActive()) return;
  let el = document.getElementById('roll-moment');
  if (!el) {
    el = document.createElement('div'); el.id = 'roll-moment'; el.className = 'roll-moment'; el.dataset.bot = 'roll-moment';
    // A picture of the dice: the story's own line says the result to a screen reader, so this one
    // stays silent (results were announced twice, panel 2026-12-26).
    el.setAttribute('aria-hidden', 'true');
    el.addEventListener('click', closeRollMoment);
    document.body.appendChild(el);
  }
  const ok = String(h.outcome || '').startsWith('SUCCESS');
  const icons = parseInt(h.icons) || 0;
  // A failed Marching Test still covers ground, only less of it: "Failure" read as "you went nowhere"
  // (understand 2026-12-24).
  const march = /Marching Test/.test(String(h.label || ''));
  // "Slow going — you still move on" read as failing and succeeding at once (play-together B2).
  const word = !ok ? (march ? 'Slow going' : 'Failure') : icons >= 2 ? 'Extraordinary success' : icons === 1 ? 'Great success' : 'Success';
  const feat = h.feat === 'eye' ? `<span class="rm-die rm-feat eye">${DIE_GLYPH.eye}</span>`
    : h.feat === 'rune' ? `<span class="rm-die rm-feat rune">${DIE_GLYPH.rune}</span>`
    : `<span class="rm-die rm-feat">${escapeHtml(String(h.feat == null ? '?' : h.feat))}</span>`;
  const dice = (h.dice || []).map((v, i) => `<span class="rm-die rm-succ${v === 6 ? ' icon' : ''}" style="--d:${(i + 1) * 90}ms">${v}${v === 6 ? '<i>✦</i>' : ''}</span>`).join('');
  const score = h.total === '★' || h.total == null ? 'the Rune' : `${h.total} vs ${h.tn}`;
  el.innerHTML = `<div class="rm-card ${ok ? 'ok' : 'bad'}${icons ? ' great' : ''}">
      <div class="rm-dice">${feat}${dice}</div>
      <div class="rm-word">${word}</div>
      <div class="rm-sub">${escapeHtml(String(h.label || '').replace(/\s*·.*$/, ''))} · ${escapeHtml(score)}</div>
</div>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  document.body.classList.add('moment-open');
  el.dataset.botShown = '1';
  if (navigator.vibrate) { try { navigator.vibrate(ok ? 18 : [30, 40, 30]); } catch (e) {} }
  clearTimeout(el._t); el._t = setTimeout(closeRollMoment, 4000);   // it vanished before it could be read (panel 2026-12-26)
}
function closeRollMoment() {
  const el = document.getElementById('roll-moment'); if (!el) return;
  el.classList.remove('show'); document.body.classList.remove('moment-open'); clearTimeout(el._t); el.dataset.botShown = '0';
}

/* The Eye card states the rule plainly: "Raise by 1 for any Eye icon outside combat." That hook
   lived in `rollDice()` alone, so an 👁 in a Council, Journey, Endeavour, Battle or ▶ Play roll —
   every one of which goes through `_doInlineRoll` — did nothing at all. Solo campaigns ran lighter
   than the rules intend on every surface except the Dice tab.
   A Rune does NOT raise it (GOTCHA / Strider Mode: an Eye only); it offers the Fortune table. */
let _inlineEyeSuspended = false;
function _suspendInlineEye(on) { _inlineEyeSuspended = !!on; }
function _soloEyeFromRoll(r) {
  if (_inlineEyeSuspended) return;                         // combat rolls: the Eye ignores blows
  if (typeof isSolo !== 'function' || !isSolo()) return;
  if (!r) return;
  if (r.featSpecial === 'eye') {
    raiseEye(1, 'an Eye on the big die');
  }
  _soloFortuneOffer(r);
}

/** The Oracle tab promises: "When one of your ordinary rolls turns up a ☉ Rune or an 👁 Eye, the
    dice result offers a one-tap button to roll the matching table right there." That was true on
    the Dice tab and nowhere else — a Rune on a Marching Test, a Clash or a Peril was offered
    nothing. Every inline roll comes through here, so the offer belongs here. */
function _soloFortuneOffer(r) {
  if (!r || (r.featSpecial !== 'rune' && r.featSpecial !== 'eye')) return;
  const isIll = r.featSpecial === 'eye';
  // On ▶ Play the offer is a banner in the story, not a dialog that arrives a moment after the roll
  // and lands on the button the player was reaching for (UX bots, 2026-12-08: "blocked").
  const onPlay = (() => { const p = document.getElementById('panel-play'); return !!(p && p.classList.contains('active') && char.saga && char.saga.started && !(typeof tableActive === 'function' && tableActive())); })();
  if (onPlay) {
    // A second Rune or Eye waits behind the first: it used to replace it, so an unanswered
    // Ill-Fortune offer vanished under a later Fortune banner (panel 2026-12-26).
    const sg = sagaState(), k = isIll ? 'eye' : 'rune';
    if (sg.fortuneOffer) { sg.fortuneMore = (sg.fortuneMore || []).concat(k).slice(-3); } else sg.fortuneOffer = k;
    saveCharacter(); if (typeof renderPlay === 'function') setTimeout(renderPlay, 0); return; }
  // Gate on what is actually on screen, not on a flag: a flag survives a dialog that was hidden
  // without resolving (the Escape handler can do that), and then no roll is ever offered a table
  // again for the rest of the session — a silent, permanent loss of the feature.
  setTimeout(async () => {
    for (let i = 0; i < 40 && document.querySelector('.menu-overlay.show'); i++) {
      await new Promise(res => setTimeout(res, 150));
    }
    if (document.querySelector('.menu-overlay.show')) return;     // still busy — let this one go
    try {
      const go = await showModal({
        title: isIll ? '👁 An Eye on that roll' : '☉ A Gandalf Rune on that roll',
        message: (isIll
          ? 'The Enemy\'s luck turns against you. Roll on the <strong>Ill-Fortune</strong> table for a complication to fold into the story?'
          : 'Fortune favours you. Roll on the <strong>Fortune</strong> table for a turn of luck to fold into the story?') +
          '<br><br><em>Optional — for worthy challenges and key actions.</em>',
        buttons: [
          { label: isIll ? '🎲 Roll Ill-Fortune' : '🎲 Roll Fortune', value: 'roll' },
          { label: 'Not this time', value: null, style: 'background:var(--btn-secondary-bg);color:white;border:none;border-radius:var(--r-sm);padding:10px;font-size:var(--fs-md);cursor:pointer' }
        ]
      });
      if (go === 'roll' && typeof fortuneTableRoll === 'function') {
        const out = fortuneTableRoll(isIll);
        const label = isIll ? '🎲 Ill-Fortune' : '🎲 Fortune';
        alert(`${label} (Feat ${out.r.label})\n\n${out.entry.text}`);
        render();
      }
    } catch (e) {}
  }, 300);
}

async function startJourney() {
  if (typeof newcomerNeedsHelp === 'function' && newcomerNeedsHelp()) {
    alertStyled('Build a hero first — pick a <strong>Culture</strong> and <strong>Calling</strong> on the <strong>Build</strong> tab (or load a ready-made hero from ☰ Menu → ✨ Pre-generated Heroes). Until then this subsystem has no skills or attributes to roll against.', '⚠️ No hero built yet');
    return;
  }

  const total = parseInt(document.getElementById('j-totalHexes').value) || 0;
  if (total <= 0) { alert('How far is it? Choose a distance (or pick the road on the map) before you set out.'); return; }
  // Only Moria asks first; elsewhere the journey starts in this same tick (nothing is awaited).
  if (typeof isMoria === 'function' && isMoria() && !await moriaReadyToTravel()) return;
  char.journey = {
    active: true,
    origin: document.getElementById('j-origin').value,
    destination: document.getElementById('j-destination').value,
    totalHexes: total,
    hardTerrainHexes: parseInt(document.getElementById('j-hardTerrainHexes').value) || 0,
    road: (document.getElementById('j-road') || {}).value || 'none',
    currentHex: 0,
    season: document.getElementById('j-season').value,
    region: document.getElementById('j-region').value,
    forcedMarch: document.getElementById('j-forcedMarch').checked,
    mounted: document.getElementById('j-mounted').checked,
    deeps: !!(typeof isMoria === 'function' && isMoria() && document.getElementById('j-deeps') && document.getElementById('j-deeps').checked),
    mountVigour: parseInt(document.getElementById('j-mountVigour').value) || 0,
    roles: {
      guide: document.getElementById('j-role-guide').checked,
      hunter: document.getElementById('j-role-hunter').checked,
      lookout: document.getElementById('j-role-lookout').checked,
      scout: document.getElementById('j-role-scout').checked
    },
    travelFatigue: 0, daysElapsed: 0, events: [], nextEventHex: null,
    perilRating: Math.max(0, parseInt(document.getElementById('j-perilRating').value) || 0),
    perilEventsRemaining: Math.max(0, parseInt(document.getElementById('j-perilRating').value) || 0),
    ...(typeof takePendingRoute === 'function' ? takePendingRoute(total) : {})
  };
  _armRoutePerils(char.journey);
  // ▶ Play follows a journey begun here: out from the haven it is the road there; from the
  // place you went to, it is the road home. (It used to stay "at your home" during the march.)
  if (char.saga && char.saga.started && !char.saga.ended) {
    const st = char.saga.step || 'haven';
    if (st === 'location' || st === 'home') char.saga.step = 'home';
    else if (st !== 'fellowship') char.saga.step = 'journey';
    // The road gets its own chapter: the whole road out used to be filed under the night's rest
    // before it (playtest 6, L4).
    if (typeof playScene === 'function') { const d = (char.journey && char.journey.destination) || ''; playScene(d ? `The road to ${d}` : 'On the road'); }
  }
  saveCharacter();
  renderJourney();
}

async function endJourney() {
  if (!await confirmStyled('Cancel this journey? All progress will be discarded.<br><br><small>(Does not retroactively undo Fatigue / Shadow already applied.)</small>', 'Cancel Journey', {yes:'Abandon journey', no:'Keep travelling'})) return;
  char.journey.active = false;
  char.journey.abandoned = true;   // you never got there: the map's From stays where you set out from
  saveCharacter();
  renderJourney();
}

function renderJourney() {
  const setup = document.getElementById('journey-setup-card');
  const progress = document.getElementById('journey-progress-card');
  const log = document.getElementById('journey-log-card');
  const cancelBtn = document.getElementById('j-cancel-btn');
  if (!setup) return;
  const j = char.journey || {};
  if (j.active) {
    setup.style.display = 'none';
    progress.style.display = 'block';
    log.style.display = 'block';
    if (cancelBtn) cancelBtn.style.display = 'block';   // lives in the active card now, full-width

    const roleLabels = [];
    if (j.roles && j.roles.guide) roleLabels.push('Guide');
    if (j.roles && j.roles.hunter) roleLabels.push('Hunter');
    if (j.roles && j.roles.lookout) roleLabels.push('Look-out');
    if (j.roles && j.roles.scout) roleLabels.push('Scout');
    // Travelling alone, the hero covers every role (Strider Mode) — "none" read as if no-one did.
    const rolesStr = (typeof isSolo === 'function' && isSolo()) ? 'all of them — you travel alone'
      : (roleLabels.length ? roleLabels.join(', ') : '<em>none</em>');
    const fmTag = j.forcedMarch ? ' · <strong>Forced March</strong>' : '';
    const mountTag = j.mounted ? ` · Mounted (Vigour ${j.mountVigour})` : '';
    document.getElementById('j-summary').innerHTML =
      `<strong>${escapeHtml(j.origin || '?')}</strong> → <strong>${escapeHtml(j.destination || '?')}</strong><br>` +
      `${j.season} · ${j.region} Land${fmTag}${mountTag}<br>` +
      `<small>My role(s): ${rolesStr}</small>`;

    const pct = j.totalHexes > 0 ? Math.min(100, (j.currentHex / j.totalHexes) * 100) : 0;
    document.getElementById('j-progress-bar').style.width = pct + '%';
    document.getElementById('j-progress-label').textContent = `${j.currentHex} / ${j.totalHexes} stretches`;
    document.getElementById('j-days-v').textContent = j.daysElapsed || 0;
    document.getElementById('j-travelfat-v').textContent = j.travelFatigue || 0;
    document.getElementById('j-nextevent-v').textContent = (j.nextEventHex !== null && j.nextEventHex !== undefined) ? `stretch ${j.nextEventHex}` : '—';

    const resolveBtn = document.getElementById('j-resolve-event-btn');
    const eventDue = j.nextEventHex !== null && j.nextEventHex !== undefined && j.currentHex >= j.nextEventHex;
    resolveBtn.disabled = false; resolveBtn.setAttribute('aria-disabled', eventDue ? 'false' : 'true');   // never disabled: a tap explains (GOTCHA 21)
    resolveBtn.style.opacity = eventDue ? '1' : '0.4';
    resolveBtn.style.cursor = eventDue ? 'pointer' : 'not-allowed';

    // Perilous Location row
    const perilRow = document.getElementById('j-peril-row');
    if (perilRow) {
      const rem = parseInt(j.perilEventsRemaining) || 0;
      perilRow.style.display = rem > 0 ? 'block' : 'none';
      const remEl = document.getElementById('j-peril-remaining');
      if (remEl) remEl.textContent = rem;
    }

    renderJourneyLog();
    renderJourneyEventRoll();
  } else {
    setup.style.display = 'block';
    progress.style.display = 'none';
    log.style.display = 'none';
    if (cancelBtn) cancelBtn.style.display = 'none';
    // The season is the calendar's (Tale of Years) until the player picks one by hand.
    const se = document.getElementById('j-season');
    if (se && !se.dataset.picked && !(typeof isMoria === 'function' && isMoria())) se.value = calendarSeason();
    // From: the Safe Haven, else the culture's home town, until the player types one.
    const fo = document.getElementById('j-origin');
    if (fo && !fo.value && typeof homePlaceName === 'function') fo.placeholder = homePlaceName() ? 'e.g. ' + homePlaceName() : fo.placeholder;
  }
  if (typeof jSyncGuided === 'function') jSyncGuided();
}

/** The button the journey event asks for, with the effect it promises wired to it. */
function renderJourneyEventRoll() {
  const row = document.getElementById('j-event-roll-row');
  if (!row) return;
  const j = char.journey || {};
  const pend = j.pendingEventRoll;
  if (j.active && j.pendingScene) {
    row.style.display = 'block';
    row.innerHTML = `<div style="font-size:var(--fs-xs);font-weight:600;color:var(--red-dark);margin-bottom:4px">▶ ${escapeHtml(j.pendingScene.detail || j.pendingScene.name)}</div>` +
      `<p class="hint" style="text-align:left;margin:0 0 6px;font-size:var(--fs-xs)">A noteworthy encounter — how do you meet it?</p>` + _sceneButtons() + sparkRowHtml('words name');
    return;
  }
  const chm = j.pendingChamber;
  if (j.active && (!pend || !pend.skill) && chm && !chm.met && (chm.skill || chm.band)) {
    row.style.display = 'block';
    row.innerHTML = `<div style="font-size:var(--fs-xs);font-weight:600;color:var(--red-dark);margin-bottom:4px">▶ Beyond it: the ${escapeHtml(String(chm.type).toLowerCase())}</div>` +
      `<p class="hint" style="text-align:left;margin:0 0 6px;font-size:var(--fs-xs)">${escapeHtml(chamberLine(chm))}</p>` +
      (_chamberBandOpen(chm) ? `<button class="btn" onclick="playChamberFight()">Fight the orc-band</button> <button class="btn btn-secondary" onclick="playChamberSlip();renderJourney()">Try to slip past</button>`
                : `<button class="btn" onclick="playChamberChallenge();renderJourney()">Meet it: roll ${escapeHtml(chm.skill)}</button> <button class="btn btn-secondary" onclick="playChamberPass();renderJourney()">Pass it by</button>`);
    return;
  }
  if (!j.active || !pend || !pend.skill) { row.style.display = 'none'; row.innerHTML = ''; return; }
  const sk = _heroSkill(pend.skill);
  const effect = JOURNEY_EVENT_ROLL_EFFECT[pend.eventKey];
  row.style.display = 'block';
  row.innerHTML =
    `<div style="font-size:var(--fs-xs);font-weight:600;color:var(--red-dark);margin-bottom:4px">▶ ${escapeHtml(pend.eventName)} — roll ${escapeHtml(pend.skill)}</div>` +
    `<p class="hint" style="text-align:left;margin:0 0 6px;font-size:var(--fs-xs);line-height:1.4">` +
    `${escapeHtml(pend.skill)} ${'◆'.repeat(sk.rating)}${'◇'.repeat(Math.max(0, 6 - sk.rating))} vs TN ${sk.tn}` +
    `${sk.favoured ? ' · ★ Favoured' : ''}${pend.hard ? ' · hard terrain −1d' : pend.hard === null ? ' · −1d if the ground is rough here' : ''}` +
    `${effect ? `<br>On a success: <strong>${escapeHtml(effect.label)}</strong>` : ''}` +
    `${effect && effect.onFail ? `<br>On a failure, the app applies the event's cost for you.` : ''}</p>` +
    `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">` +
    `<button class="add-row-btn" style="font-size:var(--fs-xs);background:var(--red)" onclick="rollJourneyEvent()">🎲 Roll ${escapeHtml(pend.skill)}</button>` +
    `<button class="add-row-btn" style="font-size:var(--fs-xs);background:var(--btn-secondary-bg);color:white" onclick="skipJourneyEventRoll()">Skip this roll</button>` +
    `</div>` + sparkRowHtml('words name');
}

/* What a successful event roll actually does. Only the mechanical ones are automated; the
   rest are narrative and say so rather than pretending to apply something. */
const _jDay  = (j, d) => { const was = parseInt(j.daysElapsed) || 0; j.daysElapsed = Math.max(0, was + d); if (j === char.journey) advanceDays(j.daysElapsed - was); return (d < 0 ? '−' : '+') + Math.abs(d) + ' day (now day ' + j.daysElapsed + ')'; };
const _jHope = () => { const before = parseInt(char.hopeCur) || 0, max = parseInt(char.hopeMax) || 0;
  char.hopeCur = Math.min(max, before + 1); return char.hopeCur > before ? `+1 Hope (${before} → ${char.hopeCur})` : 'Hope already full'; };
const _jShadow = (n) => {
  const before = (parseInt(char.shadow) || 0);
  if (typeof adj === 'function') { try { adj('shadow', n); } catch (e) { char.shadow = before + n; } }
  else char.shadow = before + n;
  return `+${n} Shadow (${before} → ${parseInt(char.shadow) || 0})`;
};
const _jFatigue = (n) => { char.fatigue = Math.max(0, (parseInt(char.fatigue) || 0) + n); return `+${n} Fatigue (now ${char.fatigue})`; };
// One Wound, through the one rule (_applyWoundFromFail): it decides whether this is a second
// Wound by reading char.wounded, so nothing may set that flag before it runs. It used to be set
// here first, and every journey-event Wound took a healthy hero straight to Dying.
const _jWound = () => {
  let sev = '';
  try { if (typeof _applyWoundFromFail === 'function') { _applyWoundFromFail(); sev = char.injury ? ` — ${char.injury}` : ''; } } catch (e) {}
  return `you are <strong>Wounded</strong>${sev}`;
};
/* Each event names a consequence for BOTH outcomes. The success half was automated and the
   failure half printed "the event's effect stands" and applied nothing — while the Travel
   Fatigue from the same event WAS applied, so a player had no way to tell which half of an
   event was theirs to do by hand. `onFail` closes that. */
const JOURNEY_EVENT_ROLL_EFFECT = {
  // Core Rules journey events
  shortcut: { label: '−1 day off the journey',    apply: (j) => _jDay(j, -1) },
  chance:   { label: 'a favourable encounter',    apply: () => 'the meeting goes well — play it out as a scene' },
  joyful:   { label: '+1 Hope',                   apply: () => _jHope() },
  mishap:   { label: 'no extra day, no extra Fatigue', apply: () => 'the mishap costs you nothing further',
              onFail: (j) => `${_jDay(j, 1)} and ${_jFatigue(1)}` },
  ill:      { label: 'no Shadow from this',       apply: () => 'you keep your head — no Shadow gained',
              onFail: () => _jShadow(1) },
  despair:  { label: 'no Shadow from this',       apply: () => 'you hold on to your Hope — no Shadow gained',
              onFail: () => _jShadow(1) },
  terrible: { label: 'you are not Wounded',       apply: () => 'you come through it unwounded',
              onFail: () => _jWound() },
  // Moria
  rightWay:        { label: '−1 day off the journey', apply: (j) => _jDay(j, -1) },
  dreadWonder:     { label: '+1 Hope',                apply: () => _jHope(),
                     onFail: () => _jShadow(1) },
  branchingStairs: { label: 'no lost day',            apply: () => 'you pick the right stair — no day lost',
                     onFail: (j) => `${_jDay(j, 1)} and ${_jFatigue(1)}` },
  longDark:        { label: 'no Shadow from this',    apply: () => 'the dark does not reach you — no Shadow gained',
                     onFail: () => _jShadow(2) },
  watchfulEyes:    { label: 'unseen — no Shadow, no Eye', apply: () => 'you pass unseen — no Shadow, and the Eye does not stir',
                     onFail: () => {
                       const sh = _jShadow(1);
                       raiseEye(1, 'watchful eyes saw you');
                       return `${sh}, and the Eye stirs (👁 ${char.eyeAwareness})`;
                     } },
  deadlyDark:      { label: 'you are not Wounded',    apply: () => 'you come through it unwounded, and unnoticed',
                     onFail: () => {
                       const w = _jWound();
                       raiseEye(1, 'the deadly dark');
                       return `${w}, and the Eye stirs (👁 ${char.eyeAwareness})`;
                     } }
};

/** Is the hex an event strikes in rough ground? Core Rules p.113: "If the event takes place in a
    hex suggesting a hard terrain, the Player-hero making the roll loses (1d)" — the event's own hex,
    not the whole journey (every event used to lose a die if any hex of the road was rough). With a
    map route the hex is known; with only a count of rough hexes it is known only when none or all
    are rough, otherwise null (the player is asked at the roll). */
function journeyHexHard(j, hex) {
  if (!j || (parseInt(j.hardTerrainHexes) || 0) <= 0) return false;
  if (Array.isArray(j.route) && j.route.length > 1 && typeof HexMap !== 'undefined') {
    const i = Math.max(1, Math.min(j.route.length - 1, parseInt(hex) || 1));
    const rc = j.route[i];
    try { return !!HexMap.terr(rc[0], rc[1]).hard; } catch (e) { /* fall through */ }
  }
  if ((parseInt(j.hardTerrainHexes) || 0) >= (parseInt(j.totalHexes) || 0)) return true;
  return null;
}

/** A road along the way (Core Rules, journey events: "along a road, the Player-hero gains (1d)").
    The map holds no roads, so the journey records how much of the way follows one: none, some or
    all. With "some", the player is asked at the roll (the owner's choice, 2026-12-09). */
function journeyHexRoad(j) {
  const r = j && j.road;
  if (r === 'all') return true;
  if (r === 'some') return null;
  return false;
}
const ROAD_CHOICES = [
  { label: 'No road', value: 'none' },
  { label: 'Part of the way', value: 'some' },
  { label: 'All the way', value: 'all' }
];
/** Asked once when a full journey sets out on ▶ Play. Not in Moria (no roads under the mountain). */
async function _askRoadAlong() {
  if ((typeof isMoria === 'function' && isMoria()) || window._storyHopeOff) return 'none';
  return await showModal({
    title: 'Is there a road?',
    message: 'Does a road or a beaten track run along the way? When something happens to you on a road, your roll gets 1 more die. You decide, from the story.<br><br><strong>Not sure?</strong> Choose <em>No road</em>.',
    buttons: ROAD_CHOICES.map((c, i) => Object.assign({}, c, i ? { secondary: true } : {})).concat([{ label: 'Cancel', value: null, cancel: true }])
  });
}
async function rollJourneyEvent() {
  const j = char.journey;
  const pend = j && j.pendingEventRoll;
  if (!pend || !pend.skill) return;
  const sk = _heroSkill(pend.skill);
  // Rough ground with no map route behind it: only the player knows whether this stretch is it.
  if (pend.hard === null) {
    pend.hard = window._storyHopeOff ? false : (await showModal({
      title: `Roll ${pend.skill}`,
      message: 'Is the ground rough where this happens — mountains, marsh, thick forest? There the roll loses a die.<br><br><strong>Not sure?</strong> Choose <em>Not rough here</em>.',
      buttons: [{ label: 'Rough ground (−1d)', value: 'hard' }, { label: 'Not rough here', value: 'no' }]
    })) === 'hard';
  }
  if (pend.road === null) {
    pend.road = window._storyHopeOff ? false : (await showModal({
      title: `Roll ${pend.skill}`,
      message: 'Did this happen on the road itself? A roll made on a road gains a die.<br><br><strong>Not sure?</strong> Choose <em>Off the road</em>.',
      buttons: [{ label: 'On the road (+1d)', value: 'road' }, { label: 'Off the road', value: 'no' }]
    })) === 'road';
  }
  const dice = Math.max(0, sk.rating - (pend.hard ? 1 : 0) + (pend.road ? 1 : 0));
  const r = _doInlineRoll(dice, sk.favoured ? 'fav' : 'normal', sk.tn, `${pend.skill} · ${pend.eventName || 'Journey event'}`);
  let ok = String(r.outcome).startsWith('SUCCESS');
  if (heroIsMiserable() && r.featSpecial === 'eye') ok = false;
  const effect = JOURNEY_EVENT_ROLL_EFFECT[pend.eventKey];
  let applied = '';
  if (effect) applied = (ok ? effect.apply(j) : (effect.onFail ? effect.onFail(j) : '')) || '';
  const score = (r.total === null) ? 'a Gandalf rune — automatic success' : `${r.total} vs TN ${sk.tn}`;
  j.events.push({
    day: j.daysElapsed, hex: j.currentHex,
    res: { skill: pend.skill, eventName: pend.eventName, total: r.total, tn: sk.tn, ok, icons: r.icons, applied,
           noPenalty: !!(effect && !effect.onFail) },
    text: `▶ <strong>${escapeHtml(pend.skill)}</strong> roll for ${escapeHtml(pend.eventName)} — ${score}${r.icons ? `, ${r.icons} ✦` : ''}: ` +
          (ok ? `<strong style="color:var(--success-text)">success</strong>${applied ? ' — ' + applied : ''}`
              : `<strong style="color:var(--error-text)">failure</strong>${applied ? ' — ' + applied : (effect && !effect.onFail ? ' — you simply do not get the benefit; nothing worse happens.' : " — the event's effect stands.")}`)
  });
  j.pendingEventRoll = null;
  saveCharacter();
  renderJourney();
  if (typeof journalAuto === 'function') journalAuto('ojc', 'roll', `${pend.skill} roll for ${pend.eventName}: ${ok ? 'success' : 'failure'}${applied ? ' — ' + applied.replace(/<[^>]+>/g, '') : ''}`);
}

/** Not rolling is taking the failure: what the event costs on a failed roll is applied, exactly as
    if the roll had failed (it used to clear the roll and leave the cost untouched). Returns it. */
function skipJourneyEventRoll() {
  const j = char.journey; if (!j) return '';
  const pend = j.pendingEventRoll;
  let applied = '';
  if (pend) {
    const effect = JOURNEY_EVENT_ROLL_EFFECT[pend.eventKey];
    applied = (effect && effect.onFail ? effect.onFail(j) : '') || '';
    j.events.push({
      day: j.daysElapsed, hex: j.currentHex,
      res: { skill: pend.skill, eventName: pend.eventName, total: null, tn: null, ok: false, icons: 0, applied, skipped: true,
             noPenalty: !!(effect && !effect.onFail) },
      text: `You did not roll ${escapeHtml(pend.skill || '')} for ${escapeHtml(pend.eventName || 'the event')}${applied ? ' — ' + applied : ''}.`
    });
    if (typeof journalAuto === 'function') journalAuto('ojc', 'roll', `No roll for ${pend.eventName}${applied ? ' — ' + applied.replace(/<[^>]+>/g, '') : ''}`);
  }
  j.pendingEventRoll = null;
  saveCharacter();
  renderJourney();
  return applied;
}

function renderJourneyLog() {
  const log = document.getElementById('j-event-log');
  if (!log || !char.journey || !char.journey.events) return;
  if (char.journey.events.length === 0) {
    log.innerHTML = '<div style="text-align:center;color:var(--text-faint);padding:10px;font-size:var(--fs-xs)">No events yet — make a Marching Test to begin.</div>';
    return;
  }
  log.innerHTML = char.journey.events.slice().reverse().map(e =>
    `<div class="jlog-row"><div class="jlog-when">Day ${e.day} · stretch ${e.hex}</div>${journeyLogEntry(e)}</div>`
  ).join('');
}

async function rollMarchingTest() {
  const j = char.journey;
  if (!j.active) { alert('No active journey.'); return; }
  if (j.currentHex >= j.totalHexes) { alert('Already at destination — tap Arrive.'); return; }
  if (j.nextEventHex !== null && j.nextEventHex !== undefined && j.currentHex >= j.nextEventHex) {
    return requireStep('Something has happened on the road — resolve it before you march on.<br><br>Tap <strong>🎲 Resolve Event Now</strong> in the Journey in Progress card.', 'journey', 'journey-active-card', '⚠️ Event waiting');
    return;
  }
  if (journeyPerilHolds(j)) {
    return requireStep(`You are in <strong>${escapeHtml(j.inPeril)}</strong>, a perilous area. Before you can leave it, face its events: ${parseInt(j.perilEventsRemaining)} left.<br><br>Tap <strong>🎲 Resolve Peril Event</strong> in the Journey in Progress card.`, 'journey', 'journey-active-card', '⚠️ A perilous area');
  }
  // Solo (Strider or Moria): no roles assigned — the lone hero is the de-facto Guide.
  // Treat as Guide automatically and auto-roll TRAVEL.
  if (!isSolo() && (!j.roles || !j.roles.guide)) {
    const r = await showModal({
      title: 'Marching Test',
      message: 'You are not the Guide. How did the Guide’s TRAVEL roll go?',
      buttons: [
        { label: 'Success', value: 'S0' }, { label: 'Success with 1 ✦', value: 'S1' },
        { label: 'Success with 2 ✦', value: 'S2' }, { label: 'Failure', value: 'F0' },
        { label: 'Cancel', value: null, cancel: true }
      ]
    });
    if (!r) return;
    applyMarchingTestResult(r[0] === 'S', parseInt(r[1]) || 0, 'manual entry');
    return;
  }
  const s = char.skills['Travel'] || { rating: 0, favoured: false };
  const tn = parseInt(char.hrtTN) || 14;
  let fav = s.favoured ? 'fav' : 'normal';
  const r = _doInlineRoll(marchingTravelDice(j), fav, tn, 'Travel · Marching Test');
  // Miserable: an Eye result becomes auto-fail (matches main dice roller)
  let success = r.outcome.startsWith('SUCCESS');
  if (heroIsMiserable() && r.featSpecial === 'eye') success = false;
  applyMarchingTestResult(success, r.icons, `Feat ${r.featLabel}, total ${r.total ?? '★'}, ${r.icons} ✦, vs Heart TN ${tn}${heroIsMiserable() ? ' (Miserable)' : ''}${j.deeps && isMoria() ? ' (−1d: the Deeps/Mines)' : ''}`);
}

/** Moria, Make Marching Tests: "The roll loses (1d) if the Company is in the Deeps or in the Mines
    of Moria regions." Both Marching Test rolls (Journey tab and ▶ Play) take their dice from here. */
function marchingTravelDice(j) {
  const n = _heroSkill('Travel').rating;
  return (j && j.deeps && typeof isMoria === 'function' && isMoria()) ? Math.max(0, n - 1) : n;
}
/** The Marching Test's arithmetic, shared by the hero's own journey and the table journey
    (src/11-table.js) so the two can never disagree: success = 3 + ✦ hexes, failure = 2 in spring
    and summer, 1 otherwise; hard ground adds days in proportion; a forced march halves the days
    and costs 1 Travel Fatigue per day. Mutates j; returns what it did. */
/** Days the first `hexes` of a journey take (Core Rules, Journeys — End of the Journey): "a number
    of days equal to the number of hexes … plus 1 day for each hard terrain hex. If the entire
    Company is travelling on horseback, halve the resulting total (rounding fractions up)." A forced
    march counts "one day for each two hexes … instead of one". Hard terrain is spread evenly along
    the path, since the app does not know where it lies; at the journey's end the total is exact. */
function journeyDaysFor(hexes, j) {
  const total = parseInt(j.totalHexes) || 0, hard = Math.min(parseInt(j.hardTerrainHexes) || 0, total);
  const c = Math.max(0, Math.min(parseInt(hexes) || 0, total || hexes));
  let d = (j.forcedMarch ? Math.ceil(c / 2) : c) + (total > 0 ? Math.round(c * hard / total) : 0);
  if (j.mounted) d = Math.ceil(d / 2);
  return d;
}
/** A mapped road's perilous areas are met where the road enters them, not all at the start: each
    is armed by the march that steps into it (see routePerilsFor). The destination keeps the Peril
    typed on the setup; a road with no map keeps the old way (the destination's events, up front). */
function _armRoutePerils(j) {
  if (!j || !Array.isArray(j.route) || typeof routePerilsFor !== 'function') return;
  const list = routePerilsFor(j.route);
  const total = parseInt(j.totalHexes) || 0, typed = parseInt(j.perilRating) || 0;
  const last = j.route[j.route.length - 1], dt = last && typeof HexMap !== 'undefined' ? HexMap.terr(last[0], last[1]) : null;
  const destIdx = dt && dt.peril ? list.findIndex(p => p.area === dt.area) : -1;
  if (destIdx >= 0) { if (typed > 0) list[destIdx].v = typed; else list.splice(destIdx, 1); }
  else if (typed > 0) list.push({ area: j.destination || 'the place you are going', v: typed, at: total, faced: false });
  j.routePerils = list;
  j.perilEventsRemaining = 0;
  j.inPeril = null;
}
/** The perilous area the Company stands in and has not yet faced in full — it may not march on. */
function journeyPerilHolds(j) {
  return !!(j && j.inPeril && (parseInt(j.perilEventsRemaining) || 0) > 0);
}
function marchAdvance(j, success, icons) {
  // In Moria a failed TRAVEL roll "barely makes any progress, advancing by 2 miles" and a success
  // "6 miles, plus 2 additional miles for each Success icon" (Moria p.34); a hex there is 2 miles.
  const moria = j === char.journey && typeof isMoria === 'function' && isMoria();
  let hexesToNext = success ? 3 + (parseInt(icons) || 0) : (moria ? 1 : ((j.season === 'Spring' || j.season === 'Summer') ? 2 : 1));
  hexesToNext = Math.min(hexesToNext, j.totalHexes - j.currentHex);
  // The Company stops as soon as it enters a perilous area (Core Rules, Perilous Areas).
  const peril = (Array.isArray(j.routePerils) ? j.routePerils : []).find(p => !p.faced && p.at > j.currentHex);
  if (peril) hexesToNext = Math.min(hexesToNext, peril.at - j.currentHex);
  const daysSpent = journeyDaysFor(j.currentHex + hexesToNext, j) - journeyDaysFor(j.currentHex, j);
  j.daysElapsed = (parseInt(j.daysElapsed) || 0) + daysSpent;
  if (j.forcedMarch) j.travelFatigue = (parseInt(j.travelFatigue) || 0) + daysSpent;
  j.currentHex += hexesToNext;
  j.nextEventHex = j.currentHex;  // event happens at landing hex
  let entered = null;
  if (peril && j.currentHex >= peril.at) {
    peril.faced = true;
    j.perilEventsRemaining = (parseInt(j.perilEventsRemaining) || 0) + peril.v;
    j.inPeril = peril.area;
    entered = { area: peril.area, v: peril.v };
  }
  return { hexes: hexesToNext, days: daysSpent, peril: entered };
}

function applyMarchingTestResult(success, icons, detail, quiet) {
  const j = char.journey;
  const m = marchAdvance(j, success, icons);
  const { hexes: hexesToNext, days: daysSpent } = m;
  // The journey kept its own day counter and the hero's calendar never moved — after a nine-day
  // march the Endurance card still read "Day 1", and a Wounded hero's injury days never ticked.
  advanceDays(daysSpent);
  const mt = String(detail || '').match(/total (\S+)/), mtn = String(detail || '').match(/TN (\d+)/);
  j.events.push({
    day: j.daysElapsed,
    hex: j.currentHex,
    march: { ok: !!success, hexes: hexesToNext, days: daysSpent, forced: !!j.forcedMarch,
             total: mt ? (mt[1] === '★' ? null : (isFinite(parseInt(mt[1])) ? parseInt(mt[1]) : undefined)) : undefined, tn: mtn ? parseInt(mtn[1]) : null,
             peril: m.peril || null },
    text: `🚶 Marching Test — <strong>${success ? 'Success' : 'Failure'}</strong> (${detail}). Advanced ${hexesToNext} stretch${hexesToNext!==1?'es':''} in ${daysSpent} day${daysSpent!==1?'s':''}${j.forcedMarch?' (forced march: +'+daysSpent+' Travel Fatigue)':''}. Event resolves at hex ${j.currentHex}.`
  });
  saveCharacter();
  renderJourney();
  if (m.peril && !quiet) {
    setTimeout(() => alert(`You enter ${m.peril.area}, a perilous area (Peril ${m.peril.v}). The road stops here: face ${m.peril.v} peril event${m.peril.v === 1 ? '' : 's'} before you march on.`), 100);
  } else if (j.currentHex >= j.totalHexes && !quiet) {
    setTimeout(() => alert('You\'ve reached the end of the road. Resolve the final event, then tap "Arrive at Destination".'), 100);
  }
  return m;
}

/* ================= MORIA BATTLES / CLASH ================= */
let _setupArchfoe = 'none', _setupObjres = '';

function _skillTN(name) {
  if (SKILLS.str.includes(name)) return parseInt(char.strTN) || 14;
  if (SKILLS.hrt.includes(name)) return parseInt(char.hrtTN) || 14;
  if (SKILLS.wit.includes(name)) return parseInt(char.witTN) || 14;
  return 14;
}
function _heroSkill(name) {
  const s = (char.skills && char.skills[name]) || { rating: 0, favoured: false };
  return { rating: (parseInt(s.rating) || 0) + _skillBonusDice(name), favoured: !!s.favoured, tn: _skillTN(name) };
}
/** The dice a hero's gear adds to a Skill roll — a Useful Item (+1d) and a Marvellous Artefact or
    Wondrous Item blessing that Skill (+2d). The Dice tab always added them; the rolls made on Play,
    the Journey, the Council and the Endeavour did not, so the same hero rolled fewer dice there. */
function _skillBonusDice(name) {
  let d = 0;
  try { if (typeof getUsefulItemForSkill === 'function' && getUsefulItemForSkill(name)) d += 1; } catch (e) {}
  if (Array.isArray(char.magicalItems) && char.magicalItems.some(mi => (mi.type === 'Marvellous Artefact' || mi.type === 'Wondrous Item') && Array.isArray(mi.blessings) && mi.blessings.includes(name))) d += 2;
  return d;
}
/** Weary is a state the rules impose, not a choice: Endurance at or below Load (Fatigue counts
    as Load) makes a hero Weary whether or not the toggle is set. */
// Miserable, the same way: the toggle, or Shadow (+ Scars) at or above current Hope — the rule the
// portrait and the glossary state. Every roll reads this, never char.miserable alone.
function heroIsMiserable() {
  if (char.miserable) return true;
  const shadowT = (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0);
  return char.hopeMax > 0 && shadowT >= (parseInt(char.hopeCur) || 0);
}
function heroIsWeary() {
  if (char.weary) return true;
  const end = parseInt(char.endCur) || 0, load = (parseInt(char.load) || 0) + (parseInt(char.fatigue) || 0);
  return end <= load;
}
function _bestProf() {
  let best = { name: 'Brawling', rating: 0 };
  for (const p of (COMBAT_PROFS || [])) {
    const rt = parseInt((char.profs || {})[p]) || 0;
    if (rt >= best.rating) best = { name: p, rating: rt };
  }
  return best;
}
function battleLog(html) {
  const b = char.battle;
  b.log.unshift({ round: b.round, html });
  if (b.log.length > 40) b.log.length = 40;
}

/* ---- Setup ---- */
function rollWarParty() {
  const bandSize = (char.band.allies || []).filter(a => !a.outOfAction).length;
  const fav = bandSize >= 9 ? 'ill' : (bandSize >= 1 && bandSize <= 4 ? 'fav' : 'normal');
  const wp = mapWarParty(_rollFeatBand(fav));
  document.getElementById('b-scale').value = wp.scale;
  document.getElementById('b-might').value = wp.might;
  document.getElementById('b-resistance').value = wp.resistance;
  // The numbers land in the fields below; a note says what was rolled (a "Got it" dialog was a dead end).
  showToast(`War Party: ${wp.scale} — Might ${wp.might}, Resistance ${wp.resistance}.` + (fav !== 'normal' ? ` (${fav === 'fav' ? 'your Band is small, so the roll was Favoured' : 'your Band is large, so the roll was Ill-Favoured'})` : ''));
}
/** The four War Party sizes, read off the War Party table itself (mapWarParty), smallest first. */
function warPartyScales() {
  return [mapWarParty({ special: 'rune' }), mapWarParty({ value: 5 }), mapWarParty({ value: 1 }), mapWarParty({ special: 'eye' })];
}
/** A band you have already met is not a stranger to roll for: choose the War Party that fits it
    (a chamber's eight orcs and four Great Orc bodyguards rolled a Patrol of Resistance 3). */
function pickWarParty(i) {
  const wp = warPartyScales()[i]; if (!wp) return;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set('b-scale', wp.scale); set('b-might', wp.might); set('b-resistance', wp.resistance);
  if (typeof showToast === 'function') showToast(`War Party: ${wp.scale} — Might ${wp.might}, Resistance ${wp.resistance}.`);
  renderBattle();
}
function _bandScaleHtml(b) {
  if (!b || b.active || !b.fromBand) return '';
  const cur = String((document.getElementById('b-scale') || {}).value || '');
  const n = parseInt(b.fromBand.count) || 0;
  return `<p class="hint" style="text-align:left;margin:0 0 6px">You are fighting <strong>${escapeHtml(b.fromBand.summary)}</strong>${n ? ` — ${n} foes` : ''}. ` +
    `You already know this band, so choose the War Party that fits it:</p>` +
    `<div class="seg-btns" style="margin:0 0 8px">${warPartyScales().map((wp, i) =>
      `<button type="button" class="seg-btn${cur === wp.scale ? ' active' : ''}" data-bot="wp-scale" onclick="pickWarParty(${i})">${wp.scale} <small>Might ${wp.might}, Resistance ${wp.resistance}</small></button>`).join('')}</div>`;
}
function rollArchfoe() {
  const v = Math.floor(Math.random() * 6) + 1;
  _setupArchfoe = v <= 3 ? 'none' : (v <= 5 ? 'lesser' : 'greater');
  renderBattle();
  alert(`🎲 Archfoe (Success ${v}): ${ARCHFOE_MODS[_setupArchfoe].label}`);
}
function rollBattlefield() {
  const r = _rollFeatBand('normal');
  const key = r.special === 'eye' ? 'eye' : (r.special === 'rune' ? 'rune' : r.value);
  document.getElementById('b-battlefield').innerHTML = `<strong>Battlefield:</strong> ${BATTLEFIELD_ASPECTS[key]}`;
}
/** An Orc-band met in the story, fought as a Battle with your Band. The Battle tool used to open on
    whatever the last battle left behind (its scale, its log); now it opens clean and names this
    band, and winning (or ending) the Battle settles the chamber the band was in. */
function _bandBattleOk(band) {
  return !!band && orcBandNames(band).length > 4 && typeof missionAllies === 'function' && missionAllies().length > 0;
}
function prepBandBattle(band, from) {
  if (!band) return;
  const b = char.battle = char.battle || {};
  if (!b.active) {
    Object.assign(b, { scale: '', objective: '', advantages: [], complications: [], log: [], round: 1, harried: 0 });
    b.fromBand = { summary: _orcBandSummary(band), count: orcBandNames(band).length, from: from || '' };
  }
  saveCharacter();
  if (typeof openTool === 'function') openTool('battle');
  ['b-scale', 'b-might', 'b-resistance'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const obj = document.getElementById('b-objective');
  if (obj && !b.active) obj.value = 'Break the orc-band: ' + b.fromBand.summary;
  if (typeof renderBattle === 'function') renderBattle();
  showToast('Choose the War Party that fits this band, then Begin Battle.');
}
function playChamberBattle() {
  if (_playDownGuard()) return;
  const ch = _playChamberHere(); if (!_chamberBandOpen(ch)) return;
  playSay(`<strong>You bring your Band against the orc-band.</strong> ${escapeHtml(_orcBandSummary(ch.band))}: it is fought as a Battle.`);
  prepBandBattle(ch.band, 'chamber');
}
function _bandBattleSettled(how) {
  const b = char.battle || {};
  if (!b.fromBand) return;
  if (b.fromBand.from === 'chamber' && typeof _playChamberHere === 'function') {
    const ch = _playChamberHere(); if (ch && ch.band) _chamberBandSettled(ch);
  }
  if (typeof playNote === 'function') playNote(how === 'won' ? 'The orc-band is broken. The way on is open.' : 'The Battle with the orc-band is over.');
  b.fromBand = null;
}

async function beginBattle() {
  const b = char.battle;
  if (!(char.band.allies || []).length) return requireStep('A Battle is fought by your <strong>Band</strong>, and yours is still empty — there is no one to send into the Clash.<br><br>Roll up a Band first (the Band, Menu → Tools, card <strong>1 · Allies</strong>).', 'band', 'band-allies-card', '⚠️ No Band yet');
  const might = parseInt(document.getElementById('b-might').value) || 0;
  const resistance = parseInt(document.getElementById('b-resistance').value) || 1;
  const af = ARCHFOE_MODS[_setupArchfoe] || ARCHFOE_MODS.none;
  b.scale = document.getElementById('b-scale').value || '';
  b.archfoe = _setupArchfoe;
  b.foeMight = might + af.dM;
  b.foeResistance = resistance + af.dR;
  b.foeResMax = b.foeResistance;
  b.objective = document.getElementById('b-objective').value || '';
  b.objectiveRes = OBJECTIVE_RES[_setupObjres] || 0;
  b.objectiveResMax = b.objectiveRes;
  b.advantages = []; b.complications = []; b.focusBonus = 0; b.inspired = false; b.fleeIll = false;
  b.cutOff = false; b.duelNoClash = false; b.archfoeRampage = false; b.harried = 0;
  b.leaderFocus = 'fight'; b.bandStance = 'balanced'; b.round = 1; b.focusRound = 0; b.log = []; b.active = true;
  // Get in Position — BATTLE roll
  const hs = _heroSkill('Battle');
  // The hero's own roll: asks about Hope, counts automatic Weary, goes in the roll history — as the
  // Leader Focus roll does (checklist run 2026-12-28; run 7 fixed only Leader Focus).
  const r = await _leaderRoll(hs.rating, hs.favoured ? 'fav' : 'normal', hs.tn, 'Battle', 'Get in Position · ');
  if (r.outcome.startsWith('SUCCESS')) {
    b.advantages.push({ name: 'Upper Hand', persistent: r.feat.special === 'rune' });
    battleLog(`Get-in-Position BATTLE — <span class="result-tag tag-success">${outcomeWords(r.outcome)}</span> → ${r.feat.special === 'rune' ? 'persistent' : 'temporary'} Advantage <em>Upper Hand</em>`);
  } else {
    b.complications.push({ name: 'Caught Off Guard', persistent: r.feat.special === 'eye' });
    battleLog(`Get-in-Position BATTLE — <span class="result-tag tag-fail">${outcomeWords(r.outcome)}</span> → ${r.feat.special === 'eye' ? 'persistent' : 'temporary'} Complication <em>Caught Off Guard</em>`);
  }
  document.getElementById('b-clash-result').style.display = 'none';
  saveCharacter(); render();
}

/* ---- Clash loop ---- */
async function resolveLeaderFocus() {
  const b = char.battle;
  if (!b.active) return;
  // One Leader Focus a Clash round (the card's own 1 · Focus → 2 · Stance → 3 · Clash), and only
  // from a hero who can act. It used to be pressable without end, even unconscious (playtest 7, H2).
  if (typeof heroDown === 'function' && heroDown()) {
    alertStyled('You are unconscious and cannot lead. The Band fights on without you: choose its stance and make the Clash roll.', 'You cannot lead now');
    return;
  }
  if ((parseInt(b.focusRound) || 0) === (parseInt(b.round) || 1)) {
    alertStyled('Your Leader Focus for this round is done. Choose the Band\'s stance and make the <strong>Clash roll</strong>; the next round brings a new focus.', 'Already resolved');
    return;
  }
  const focus = b.leaderFocus;
  if (focus === 'duel') {
    if (b.archfoe === 'none') { alert('No Archfoe present to duel. Choose another Focus, or add an Archfoe.'); return; }
    // The Duel used to be an alert telling you to go and fight a foe that did not exist anywhere.
    // Put the Archfoe in the Encounter, carrying the Harry bonus you were told to bank.
    const harried = parseInt(b.harried) || 0;
    const go = await showModal({
      title: '⚔️ Duel the Archfoe',
      message: 'A Duel is three close-quarters rounds against the Archfoe, fought with the ordinary combat rules — then you come back here and make the Clash roll.' +
        (harried ? `<br><br>You have harried them: <strong>+${harried}d</strong> on your attacks in this duel.` : '<br><br>You have not harried them — spend Clash successes on <strong>☠ Harry Archfoe</strong> first to gain dice here.') +
        '<br><br>Put the Archfoe into the Encounter?',
      buttons: [
        { label: '⚔️ Add the Archfoe and go', value: 'go' },
        { label: 'Just note it — I will run it myself', value: 'note' },
        { label: 'Cancel', value: null, cancel: true }
      ]
    });
    if (!go) return;
    if (go === 'go') _battleAddArchfoeToEncounter(harried);
    b.focusRound = parseInt(b.round) || 1;
    battleLog(`Leader Focus: <strong>Duel</strong> — three close-quarters rounds vs the Archfoe${harried ? ` (+${harried}d from Harrying)` : ''}.`);
    saveCharacter(); renderBattle(); return;
  }
  let r, msg;
  // Clash Setback 6: cut off from your Allies, the next Leader Focus roll is Ill-favoured
  // (it cancels with Favoured, as any Ill-favoured roll does).
  const cut = !!b.cutOff;
  b.cutOff = false;
  const lf = (favoured) => cut ? (favoured ? 'normal' : 'ill') : (favoured ? 'fav' : 'normal');
  if (focus === 'command') {
    const hs = _heroSkill('Battle');
    r = await _leaderRoll(hs.rating, lf(hs.favoured), hs.tn, 'Battle');
    if (r.outcome.startsWith('SUCCESS')) { b.focusBonus = 1 + r.icons; msg = `Command (BATTLE) ${outcomeWords(r.outcome)}: +${b.focusBonus}d on the Clash roll`; }
    else { b.complications.push({ name: 'Chaos in the Ranks', persistent: false }); msg = `Command (BATTLE) ${outcomeWords(r.outcome)}: temporary Complication "Chaos in the Ranks"`; }
  } else if (focus === 'inspire') {
    const hs = _heroSkill('Enhearten');
    r = await _leaderRoll(hs.rating, lf(hs.favoured), hs.tn, 'Enhearten');
    if (r.outcome.startsWith('SUCCESS')) { b.inspired = true; msg = `Inspire (ENHEARTEN) ${outcomeWords(r.outcome)}: the Band is Inspired until your next failed Clash` + (r.icons ? ' (and ignores Weary/Miserable)' : ''); }
    else { adj('shadow', 1); msg = `Inspire (ENHEARTEN) ${outcomeWords(r.outcome)}: +1 Shadow`; }
  } else if (focus === 'fight') {
    const p = _bestProf();
    const tn = (parseInt(char.strTN) || 14) + (b.foeMight || 0);
    r = await _leaderRoll(p.rating, lf(false), tn, p.name);
    if (r.outcome.startsWith('SUCCESS')) {
      b.foeResistance = Math.max(0, b.foeResistance - 1);
      if (r.icons > 0) b.focusBonus = (b.focusBonus || 0) + 1;
      msg = `Fight (${p.name} vs TN ${tn}) ${outcomeWords(r.outcome)}: −1 foe Resistance` + (r.icons ? ', +1d Clash (opening)' : '');
    } else {
      const loss = r.dice.reduce((s, d) => s + d.value, 0) || (Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1);
      char.endCur = Math.max(0, (parseInt(char.endCur) || 0) - loss);
      msg = `Fight (${p.name}) ${outcomeWords(r.outcome)}: you lose ${loss} Endurance`;
    }
  }
  b.focusRound = parseInt(b.round) || 1;
  battleLog(`Leader Focus — ${msg}${cut ? ' (Ill-favoured: cut off from your Allies)' : ''}`);
  saveCharacter(); render();
  checkBattleEnd();
}

/** A Leader Focus roll is the hero's own roll: it asks about Hope first, counts the hero's own
    Weary/Miserable/Despair, and goes into the roll history like every other hero roll (playtest 7,
    L10). It is a roll in battle, so the Eye of Mordor does not count it. Returned in bandRoll's shape. */
async function _leaderRoll(dice, fav, tn, label, prefix) {
  await storyHope(label);
  _suspendInlineEye(true);
  let x; try { x = _doInlineRoll(dice, fav, tn, (prefix || 'Leader Focus · ') + label); } finally { _suspendInlineEye(false); }
  return { feat: { special: x.featSpecial, value: x.featValue }, dice: x.dice || [], icons: x.icons, total: x.total, outcome: x.outcome };
}

function clashRoll() {
  const b = char.battle;
  if (!b.active) return;
  const fleeing = b.bandStance === 'fleeing';
  const clashKey = fleeing ? 'manoeuvre' : 'war';
  let preTail = '';
  // Clash Setback 1: an Ally in Danger not rescued in the Clash roll after it is harmed.
  (b.complications || []).filter(c => c.name === 'Ally in Danger' && c.dueRound && (b.round || 1) >= c.dueRound).forEach(c => {
    const ally = (char.band.allies || []).find(a => a.id === c.ally && !a.outOfAction) || _pickLeastInjured();
    preTail += ally ? `<br><small>The Ally in Danger was not saved.</small>` + _injureAllyBySeverity(ally, 'ill') : '';
    battleLog(`Ally in Danger — not saved in time${ally ? `: ${escapeHtml(ally.name)} is harmed` : ''}.`);
    c._done = true;
  });
  b.complications = (b.complications || []).filter(c => !c._done);
  // Harrying the Archfoe "must be used before the next Clash round".
  if ((parseInt(b.harried) || 0) > 0) { preTail += `<br><small>The unused Harry bonus (+${b.harried}d) is gone.</small>`; b.harried = 0; }
  let dice = (char.band.dispositions[clashKey]) || 0;
  dice += b.focusBonus || 0;
  dice += (b.advantages || []).length;
  dice -= (b.complications || []).length;
  // Clash Setback 10 with an Archfoe already present: it rampages, −2d instead of −1d, once.
  if (b.archfoe !== 'none') dice -= b.archfoeRampage ? 2 : 1;
  b.archfoeRampage = false;
  dice += _bandBonusDice('clash', clashKey);  // Ally Gift (+1) + Hope spend (+1/+2 focus)
  dice = Math.max(0, dice);
  let fav = 'normal';
  if (b.bandStance === 'aggressive') fav = 'ill';
  else if (b.bandStance === 'guarded') fav = 'fav';
  if (fleeing && b.fleeIll) fav = 'ill';
  const tn = bandTN() + (b.foeMight || 0);

  // Aggressive: immediately −1 Resistance regardless of outcome
  let aggrNote = '';
  if (b.bandStance === 'aggressive') { b.foeResistance = Math.max(0, b.foeResistance - 1); aggrNote = '<br><small style="color:var(--gold)">Aggressive: −1 Resistance immediately.</small>'; }

  const r = bandRoll(dice, fav, tn, { kinglyWard: _giftKinglyWard('clash') });
  _renderBandRoll(r, tn, `Clash · ${fleeing ? 'Manoeuvre' : 'War'} ${dice}d`, 'b-clash-dice', 'b-clash-total', 'b-clash-summary', 'b-clash-result');
  const sumEl = document.getElementById('b-clash-summary');
  let tail = preTail + aggrNote + _resolveBandExtras(r, 'clash', clashKey);
  const iconsIgnored = (b.bandStance === 'guarded') || fleeing;
  // A temporary Advantage or Complication lasts for the next Clash only (the app's own words when
  // one is added): this Clash has counted it, so it goes. They used to stack forever, and four
  // Clashes in the Band's dice could reach 0 and the Battle could not be won.
  const tempGone = (b.advantages || []).filter(a => !a.persistent).length + (b.complications || []).filter(c => !c.persistent).length;
  b.advantages = (b.advantages || []).filter(a => a.persistent);
  b.complications = (b.complications || []).filter(c => c.persistent);
  if (tempGone) tail += `<br><small>${tempGone} temporary ${tempGone === 1 ? 'effect has' : 'effects have'} passed.</small>`;

  if (r.outcome.startsWith('SUCCESS')) {
    let successes = 1 + (iconsIgnored ? 0 : r.icons);
    // Clash Setback 6 during a Duel: no benefit from this Clash roll.
    if (b.duelNoClash) { successes = 0; tail += '<br><small>Cut off in the Duel: this Clash brings you nothing.</small>'; }
    b._pendingSpend = successes;
    if (successes) tail += `<br><strong>${successes} success${successes > 1 ? 'es' : ''}</strong> to spend below.`;
    battleLog(`Clash (${fleeing ? 'Manoeuvre' : 'War'} ${dice}d) — <span class="result-tag tag-success">${outcomeWords(r.outcome)}</span>, ${successes} success(es)`);
  } else {
    b.advantages = [];  // RAW: a failed Clash loses all Advantages (persistent included)
    b._pendingSpend = 0;
    b.inspired = false;
    // Endurance Test for the Band (Rally vs Readiness TN + Might)
    const etn = bandTN() + (b.foeMight || 0);
    const er = bandRoll(parseInt(char.band.dispositions.rally) || 0, 'normal', etn);
    let etTail;
    if (er.outcome.startsWith('SUCCESS')) etTail = '<br><small style="color:var(--success-text)">Endurance Test passed — no injury.</small>';
    else etTail = '<br><small>Endurance Test failed:</small>' + _applyInjuryFromFail(er);
    tail += `<br><span class="result-tag tag-fail">Clash failed</span> — all Advantages lost.${etTail}`;
    battleLog(`Clash (${fleeing ? 'Manoeuvre' : 'War'} ${dice}d) — <span class="result-tag tag-fail">${outcomeWords(r.outcome)}</span>; Endurance Test ${er.outcome.startsWith('SUCCESS') ? 'passed' : 'failed'}`);
    if (r.feat.special === 'eye') tail += rollClashSetback();
  }
  b.focusBonus = 0;
  b.duelNoClash = false;
  b.round = (b.round || 1) + 1;
  saveCharacter();
  renderBattle();
  document.getElementById('b-clash-result').style.display = 'block';
  document.getElementById('b-clash-summary').innerHTML += tail;
  renderClashSpend();
  checkBattleEnd();
}

/** The Clash Setback table (Moria, Solo Play in Moria p.216). Every row is now played, not only
    the rows that change a number: the rolls it calls for are rolled, and the effects that wait for a
    later moment (Ally in Danger, Cut Off, Escape Blocked, a rampaging Archfoe) are kept on the battle
    and applied there. */
function rollClashSetback() {
  const b = char.battle;
  const r = rollFeatOnce();
  const key = r.special === 'eye' ? 'eye' : (r.special === 'rune' ? 'rune' : r.value);
  const sb = CLASH_SETBACK[key];
  const said = [];
  const comp = (name, extra) => { b.complications.push(Object.assign({ name, persistent: true }, extra || {})); said.push(`persistent complication <em>${escapeHtml(name)}</em>`); };
  const clashET = (fav) => {
    const etn = bandTN() + (b.foeMight || 0);
    const er = bandRoll(parseInt(char.band.dispositions.rally) || 0, fav || 'normal', etn);
    const ok = er.outcome.startsWith('SUCCESS');
    said.push(`${fav === 'ill' ? 'Ill-favoured ' : ''}Endurance Test ${ok ? 'passed' : 'failed'}`);
    return ok ? '' : _applyInjuryFromFail(er, { sevFav: fav });
  };
  const dispRoll = (key, label) => {
    const rr = bandRoll(parseInt(char.band.dispositions[key]) || 0, 'normal', bandTN());
    const ok = rr.outcome.startsWith('SUCCESS');
    said.push(`${label} roll ${ok ? 'succeeds' : 'fails'}`);
    return ok;
  };
  let hurt = '';
  if (key === 'eye') {
    hurt = clashET('ill');
  } else if (key === 1) {
    const living = missionAllies().filter(a => !a.outOfAction);
    const ally = living.length ? living[Math.floor(Math.random() * living.length)] : null;
    // "If you fail to remove this complication in the next Clash roll, the Ally is harmed":
    // it is checked at the Clash after next (b.round moves on once this Clash is done).
    comp('Ally in Danger', { ally: ally ? ally.id : null, dueRound: (b.round || 1) + 2 });
    if (ally) said.push(`${escapeHtml(ally.name)} is in danger`);
  } else if (key === 2) {
    const sk = _heroSkill('Awareness');
    _suspendInlineEye(true);          // a roll in battle: the Eye of Mordor counts rolls outside combat
    let hr; try { hr = _doInlineRoll(sk.rating, sk.favoured ? 'fav' : 'normal', sk.tn, 'Awareness · unexpected attack'); } finally { _suspendInlineEye(false); }
    if (String(hr.outcome).startsWith('SUCCESS')) said.push('your Awareness roll succeeds — the blow misses');
    else { said.push('your Awareness roll fails — you are Wounded'); _applyWoundFromFail(); }
  } else if (key === 3) {
    if (!dispRoll('manoeuvre', 'Manoeuvre')) { hurt = clashET(); comp('Difficult Ground'); }
  } else if (key === 6) {
    if (b.leaderFocus === 'duel') { b.duelNoClash = true; said.push('in the Duel, you take no benefit from the next Clash roll'); }
    else { b.cutOff = true; said.push('your next Leader Focus roll is Ill-favoured'); }
  } else if (key === 8) {
    if (b.fleeIll) comp('They Are Too Many');
    else { b.fleeIll = true; said.push('Fleeing Clash rolls are Ill-favoured for the rest of the Battle'); }
  } else if (key === 10) {
    if (b.archfoe && b.archfoe !== 'none') { b.archfoeRampage = true; said.push('the Archfoe rampages through your Band: −2d on the next Clash roll'); }
    else said.push('choose what kind of Archfoe appears');
  } else if (key === 'rune') {
    if (!dispRoll('rally', 'Rally')) comp('Failing Morale');
  }
  if (sb.auto) {
    if (sb.auto.foeRes) { b.foeResistance += sb.auto.foeRes; b.foeResMax = Math.max(b.foeResMax || 0, b.foeResistance); said.push(`foe Resistance +${sb.auto.foeRes}`); }
    if (sb.auto.shadow) { adj('shadow', sb.auto.shadow); said.push(`+${sb.auto.shadow} Shadow`); }
    if (sb.auto.complication && key !== 1) comp(sb.auto.complication);
  }
  const archfoePick = (key === 10 && !(b.archfoe && b.archfoe !== 'none'))
    ? `<div class="sb-archfoe-pick" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="add-row-btn" onclick="setbackArchfoe('lesser')">A Lesser Archfoe</button><button class="add-row-btn" onclick="setbackArchfoe('greater')">A Greater Archfoe</button></div>` : '';
  battleLog(`👁 Clash Setback — <strong>${sb.name}</strong>: ${said.join('; ')}.`);
  return `<br><span class="result-tag" style="background:var(--btn-alert-bg);color:white">👁 Setback: ${escapeHtml(sb.name)}</span><br><small>${sb.effect}</small><br><small><strong>${said.join('; ')}.</strong></small>${hurt}${archfoePick}`;
}

/** Setback 10 with no Archfoe yet: the player names which kind appears. */
function setbackArchfoe(kind) {
  const b = char.battle;
  if (!b.active || (b.archfoe && b.archfoe !== 'none')) return;
  const af = ARCHFOE_MODS[kind] || ARCHFOE_MODS.lesser;
  b.archfoe = kind;
  b.foeMight = (parseInt(b.foeMight) || 0) + af.dM;
  b.foeResistance = (parseInt(b.foeResistance) || 0) + af.dR;
  b.foeResMax = Math.max(b.foeResMax || 0, b.foeResistance);
  // In words, not "(M +0, R +1, −1d clash)"; and the choice, once made, goes (playtest 7, L9).
  const parts = [af.dM ? `its Might +${af.dM}` : '', af.dR ? `its Resistance +${af.dR}` : '', 'your Clash rolls lose 1 die while it stands'].filter(Boolean);
  battleLog(`☠ A ${kind === 'greater' ? 'Greater' : 'Lesser'} Archfoe appears: ${parts.join(', ')}.`);
  document.querySelectorAll('.sb-archfoe-pick').forEach(el => { el.outerHTML = `<small>A ${kind === 'greater' ? 'Greater' : 'Lesser'} Archfoe appears.</small>`; });
  saveCharacter(); render();
}

function renderClashSpend() {
  const b = char.battle;
  const el = document.getElementById('b-spend');
  if (!el) return;
  const n = b._pendingSpend || 0;
  if (n <= 0) { el.innerHTML = ''; return; }
  const hasObj = b.objectiveResMax > 0 && b.objectiveRes > 0;
  const hasPersistComp = (b.complications || []).some(c => c.persistent);
  el.innerHTML = `<div style="background:var(--gold-soft);border:1px solid var(--gold);border-radius:var(--r-sm);padding:8px">
    <strong style="font-size:var(--fs-xs)">Spend successes: ${n}</strong>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:6px">
      <button class="add-row-btn" style="font-size:var(--fs-xs)" onclick="clashSpend('foe')">⚔ −1 Foe Resistance</button>
      ${hasObj ? `<button class="add-row-btn" style="font-size:var(--fs-xs)" onclick="clashSpend('obj')">🎯 −1 Objective</button>` : ''}
      <button class="add-row-btn" style="font-size:var(--fs-xs);background:var(--btn-secondary-bg)" onclick="clashSpend('adv')">▲ Gain Advantage</button>
      ${n >= 2 ? `<button class="add-row-btn" style="font-size:var(--fs-xs);background:var(--btn-secondary-bg)" onclick="clashSpend('advP')">▲⚓ Persistent (2)</button>` : ''}
      ${hasPersistComp ? `<button class="add-row-btn" style="font-size:var(--fs-xs);background:var(--btn-secondary-bg)" onclick="clashSpend('comp')">✓ Remove Complication</button>` : ''}
      ${b.archfoe !== 'none' ? `<button class="add-row-btn" style="font-size:var(--fs-xs);background:var(--btn-secondary-bg)" onclick="clashSpend('harry')">☠ Harry Archfoe (+1d duel${(parseInt(b.harried) || 0) ? ` · banked +${b.harried}d` : ''})</button>` : ''}
    </div>
  </div>`;
}
function clashSpend(type) {
  const b = char.battle;
  if ((b._pendingSpend || 0) <= 0) {
    alertStyled('Nothing left to spend. Successes to spend come from a <strong>Clash roll</strong> — make one first, then choose what to spend them on.', '⚠️ No successes pending');
    return;
  }
  let cost = 1, log = '';
  if (type === 'foe') { b.foeResistance = Math.max(0, b.foeResistance - 1); log = '−1 Foe Resistance'; }
  else if (type === 'obj') { b.objectiveRes = Math.max(0, b.objectiveRes - 1); log = '−1 Objective Resistance'; }
  else if (type === 'adv') { b.advantages.push({ name: 'Advantage', persistent: false }); log = 'gained temporary Advantage'; }
  else if (type === 'advP') { if ((b._pendingSpend || 0) < 2) return; cost = 2; b.advantages.push({ name: 'Advantage', persistent: true }); log = 'gained persistent Advantage'; }
  else if (type === 'comp') { const i = b.complications.findIndex(c => c.persistent); if (i >= 0) b.complications.splice(i, 1); log = 'removed a persistent Complication'; }
  else if (type === 'harry') {
    // This wrote a log line and stored nothing, so the bonus the app told you to bank did not
    // exist. It is now a real pool the Duel spends.
    b.harried = (parseInt(b.harried) || 0) + 1;
    log = `Harry the Archfoe — the duel bonus is now +${b.harried}d`;
  }
  b._pendingSpend -= cost;
  battleLog(`Spend: ${log}`);
  saveCharacter();
  renderBattle();
  document.getElementById('b-clash-result').style.display = 'block';
  renderClashSpend();
  checkBattleEnd();
}

/** Build the Archfoe as an Encounter foe so the Duel has something to fight, and carry the
    Harry bonus into the hero's attack dice (`enc().adv.extra`). */
function _battleAddArchfoeToEncounter(harried) {
  const b = char.battle || {};
  const greater = b.archfoe === 'greater';
  if (typeof ensureEncounterActive === 'function') ensureEncounterActive();
  const e = enc();
  const id = (typeof _newFoeId === 'function') ? _newFoeId() : ('af' + Date.now());
  e.foes.push({
    id, name: greater ? 'Greater Archfoe' : 'Lesser Archfoe', source: 'Moria Battle',
    endMax: greater ? 40 : 28, endCur: greater ? 40 : 28,
    might: greater ? 2 : 1, hateMax: greater ? 8 : 5, hateCur: greater ? 8 : 5,
    parry: greater ? 6 : 4, armour: greater ? 4 : 3, atkTN: 16,
    attacks: [{ name: greater ? 'Great blade' : 'Heavy blade', dice: greater ? 4 : 3, dmg: greater ? 9 : 7, inj: greater ? 18 : 16, special: '' }],
    fell: 'An Archfoe of the war party — stat line is an editable starting point; set it to the foe your story needs.',
    engaged: true, wounded: false, slain: false, _edit: true
  });
  if (harried > 0) e.adv.extra = (parseInt(e.adv.extra) || 0) + harried;
  if (typeof encDeriveEngaged === 'function') encDeriveEngaged();
  saveCharacter();
  if (typeof renderEncounter === 'function') renderEncounter();
  if (typeof _playFightable === 'function' && _playFightable()) _goTab('play'); else document.querySelector('.tab[data-tab=combat]')?.click();
  alert(`The Archfoe is in the Encounter${typeof _playFightable === 'function' && _playFightable() ? ' on the Story screen' : ' on the Combat tab'}${harried > 0 ? `, and your Harrying is applied as +${harried}d on your attack rolls` : ''}.\n\nIts stat line is a starting point — tap ✎ on the foe to set it to the adversary your story calls for. Fight three rounds, then go on with the Clash.`);
}

/* ---- Advantages / Complications / End ---- */
async function addAdvantagePrompt() {
  const name = await promptStyled('Name this Advantage (e.g. High Ground):', '');
  if (!name) return;
  const persist = await confirmStyled('Make this Advantage <strong>persistent</strong> (lasts until a failed Clash)?<br><br>Cancel = temporary (next Clash only).', undefined, {yes:'Make it persistent', no:'Just this clash'});
  char.battle.advantages.push({ name, persistent: !!persist });
  battleLog(`+ Advantage "${name}"${persist ? ' (persistent)' : ''}`);
  saveCharacter(); renderBattle();
}
async function addComplicationPrompt() {
  const name = await promptStyled('Name this Complication (e.g. Broken Ranks):', '');
  if (!name) return;
  const persist = await confirmStyled('Make this Complication <strong>persistent</strong> (lasts until removed with a success)?<br><br>Cancel = temporary (next Clash only).', undefined, {yes:'Make it persistent', no:'Just this clash'});
  char.battle.complications.push({ name, persistent: !!persist });
  battleLog(`+ Complication "${name}"${persist ? ' (persistent)' : ''}`);
  saveCharacter(); renderBattle();
}
function removeAdv(i) { char.battle.advantages.splice(i, 1); saveCharacter(); renderBattle(); }
function removeComp(i) { char.battle.complications.splice(i, 1); saveCharacter(); renderBattle(); }

function checkBattleEnd() {
  const b = char.battle;
  if (!b.active) return;
  if (b.foeResistance <= 0) {
    b.active = false;
    battleLog('🏆 <strong>VICTORY</strong> — the foe\'s Resistance is broken!');
    offerMilestone(null, 'Survive a dangerous battle');
    _bandBattleSettled('won');
    saveCharacter(); render();
    setTimeout(() => tellPlayer('Victory! The War Party is defeated. Its survivors are slain or flee (ask the Oracle if unsure).'), 60);
  }
}
async function endBattle() {
  if (!await confirmStyled('End this battle? (Use for a successful flight, a surrender, or to abandon the tracker.)', undefined, {yes:'End the battle', no:'Keep fighting'})) return;
  char.battle.active = false;
  battleLog('Battle ended.');
  _bandBattleSettled('ended');
  saveCharacter(); render();
}

function renderBattle() {
  if (window._playFightPlaced && typeof _playFightOn === 'function' && !_playFightOn() && typeof renderPlay === 'function') setTimeout(renderPlay, 0);
  if (!document.getElementById('panel-battle')) return;
  const b = char.battle;
  document.getElementById('battle-setup-card').style.display = b.active ? 'none' : 'block';
  document.getElementById('battle-active-card').style.display = b.active ? 'block' : 'none';
  // Setup segs (transient module vars)
  const bs = document.getElementById('b-band-scale');
  if (bs) { const h = _bandScaleHtml(b); bs.innerHTML = h; bs.hidden = !h; }
  const rw = document.getElementById('b-roll-wp');
  if (rw) rw.textContent = (!b.active && b.fromBand) ? '🎲 Or roll the War Party' : '🎲 Roll the War Party';
  document.querySelectorAll('#b-archfoe-pick .seg-btn').forEach(x => { x.classList.toggle('active', x.dataset.archfoe === _setupArchfoe); x.onclick = () => { _setupArchfoe = x.dataset.archfoe; renderBattle(); }; });
  document.querySelectorAll('#b-objres-pick .seg-btn').forEach(x => { x.classList.toggle('active', (x.dataset.objres || '') === _setupObjres); x.onclick = () => { _setupObjres = x.dataset.objres || ''; renderBattle(); }; });
  if (b.active) {
    setText('b-foeres-v', b.foeResistance);
    setText('b-foemight-v', b.foeMight);
    setText('b-round', 'Round ' + b.round);
    const bb = document.getElementById('b-banners');
    if (bb && typeof battleBanners === 'function') bb.innerHTML = battleBanners(char.band && char.band.sharedCalling ? 'The ' + char.band.sharedCalling : 'Your Band', b.scale || 'The War Party', b.foeResistance, b.foeResMax || b.foeResistance);
    const oc = document.getElementById('b-obj-counter');
    if (b.objectiveResMax > 0) { oc.style.display = ''; setText('b-objres-v', b.objectiveRes); document.getElementById('b-obj-name').textContent = b.objective || 'objective'; }
    else oc.style.display = 'none';
    document.querySelectorAll('#b-focus-pick .seg-btn').forEach(x => { x.classList.toggle('active', x.dataset.focus === b.leaderFocus); x.onclick = () => { b.leaderFocus = x.dataset.focus; saveCharacter(); renderBattle(); }; });
    document.querySelectorAll('#b-stance-pick .seg-btn').forEach(x => { x.classList.toggle('active', x.dataset.stance === b.bandStance); x.onclick = () => { b.bandStance = x.dataset.stance; saveCharacter(); renderBattle(); }; });
    const bg = document.getElementById('b-gift-pick'); if (bg) bg.innerHTML = _giftOptionsHTML('clash');
    renderBattleChips();
    // `_pendingSpend` is saved on the character and survives a reload, but the panel that
    // spends it used to be injected only by clashRoll/clashSpend — so backgrounding the app
    // mid-round left successes you had rolled with no control to spend them.
    renderClashSpend();
  }
  renderBattleLog();
}
function renderBattleChips() {
  const b = char.battle, el = document.getElementById('b-chips');
  if (!el) return;
  const adv = (b.advantages || []).map((a, i) => `<span style="display:inline-block;background:var(--success-bg);color:var(--success-text);border-radius:var(--r-sm);padding:2px 8px;font-size:var(--fs-xs);margin:2px">▲ ${escapeHtml(a.name)}${a.persistent ? ' ⚓' : ''} <span onclick="removeAdv(${i})" style="cursor:pointer;font-weight:700">×</span></span>`).join('');
  const comp = (b.complications || []).map((c, i) => `<span style="display:inline-block;background:var(--error-bg);color:var(--error-text);border-radius:var(--r-sm);padding:2px 8px;font-size:var(--fs-xs);margin:2px">▼ ${escapeHtml(c.name)}${c.persistent ? ' ⚓' : ''} <span onclick="removeComp(${i})" style="cursor:pointer;font-weight:700">×</span></span>`).join('');
  const af = (b.archfoe && b.archfoe !== 'none') ? `<span style="display:inline-block;background:var(--btn-alert-bg);color:white;border-radius:var(--r-sm);padding:2px 8px;font-size:var(--fs-xs);margin:2px">☠ ${b.archfoe} Archfoe (−1d)</span>` : '';
  const insp = b.inspired ? `<span style="display:inline-block;background:var(--green-soft);color:white;border-radius:var(--r-sm);padding:2px 8px;font-size:var(--fs-xs);margin:2px">✨ Inspired</span>` : '';
  el.innerHTML = adv + comp + af + insp || '<span class="hint">No advantages or complications.</span>';
}
function renderBattleLog() {
  const el = document.getElementById('b-log');
  if (!el) return;
  const log = char.battle.log || [];
  el.innerHTML = log.length ? log.map(e => `<div style="padding:3px 0;border-bottom:1px solid var(--border)"><small style="color:var(--text-faint)">R${e.round}</small> ${e.html}</div>`).join('') : '<p class="hint">No clashes yet.</p>';
}

/* ================= MORIA FELLOWSHIP PHASE ================= */
// Duration-based recovery (Moria solo rules p.223). No Yule in Moria.
/** How long each Moria Fellowship Phase lasts. The book says only hours / days / weeks
    (Moria, Setting the Duration); these day counts are the owner's ruling (2026-12-08). */
const MORIA_FP_DAYS = { hurried: 0, brief: 3, extended: 14 };
async function moriaFP(duration) {
  if (!isMoria()) return;
  // One rest per Fellowship Phase: pressing Extended twice used to heal and shed Shadow twice.
  if (char.moriaFpRest) {
    return alertStyled(`You have already taken this phase's rest (<strong>${escapeHtml(char.moriaFpRest)}</strong>). Spend the time on undertakings, then tap <strong>Finish the phase</strong>; the next rest comes after the next mission.`, 'Fellowship Phase');
  }
  // A Dying hero has about an hour: only a HEALING roll saves them (Core Rules, Dying Heroes). A
  // Brief phase used to heal them outright, because it restored Endurance before it looked (playtest 7, M5).
  if (typeof heroDying === 'function' && heroDying()) {
    return alertStyled('You are <strong>Dying</strong>. Only a HEALING roll within the hour can save you — a rest of days cannot. Save your life first (Story screen: <strong>Save your life</strong>).', 'Not now');
  }
  const lines = [];
  const wasDown = (parseInt(char.endCur) || 0) === 0;
  // The rest takes time: the calendar moves and wound days count down (advanceDays only, GOTCHA 60).
  const fpDays = MORIA_FP_DAYS[duration] || 0;
  if (fpDays > 0) {
    advanceDays(fpDays);
    lines.push(fpDays === 14 ? 'Two weeks pass' : `${fpDays} days pass`);
  }
  char.eyesInDark = false;   // back at the Safe Haven: the expedition is over
  // Hope
  if (duration === 'extended') { char.hopeCur = char.hopeMax; lines.push('Hope fully restored'); }
  else if (duration === 'brief') {
    // Through fpHopeRecovery so the Rangers' "only ½ Heart Hope recovered" applies here too
    // (Moria has no Yule, so the exemption never fires).
    const rec = fpHopeRecovery('ordinary');
    char.hopeCur = Math.min(parseInt(char.hopeMax) || 0, (parseInt(char.hopeCur) || 0) + rec.amount);
    lines.push(`+${rec.amount} Hope (${rec.halved ? 'half Heart — Rangers' : 'Heart'})`);
  }
  // Endurance — always fully restored
  char.endCur = parseInt(char.endMax) || 0; lines.push('Endurance fully restored');
  // Hero Wound
  if (char.wounded) {
    // Looked at as the hero came in: Endurance has just been restored above.
    const dying = wasDown;
    if (duration === 'extended' || (duration === 'brief' && !dying)) { char.wounded = false; char.injury = ''; char.injuryDays = 0; lines.push('Wound healed'); }
  }
  // Shadow removal (Brief/Extended) — player decides by impact (1-3)
  const mLim = fpShadowLimit('ordinary');   // a Moria phase is never Yule
  if (duration !== 'hurried' && (parseInt(char.shadow) || 0) > 0 && mLim.cap === 0) lines.push(mLim.note);
  else if (duration !== 'hurried' && (parseInt(char.shadow) || 0) > 0) {
    const n0 = await showModal({
      title: 'Spiritual Recovery',
      message: 'How much did your adventure hurt the Enemy? That is how much Shadow you shed.',
      buttons: [
        { label: '−1 · you interfered with the Shadow', value: 1 },
        { label: '−2 · you damaged the Enemy', value: 2 },
        { label: '−3 · you hurt the Enemy so badly the Dark Lord himself took notice', value: 3 },
        { label: 'None', value: 0, cancel: true }
      ]
    });
    const n = (mLim.cap !== null && n0 > mLim.cap) ? mLim.cap : n0;
    if (n >= 1 && n <= 3) { const rem = Math.min(n, parseInt(char.shadow) || 0); adj('shadow', -rem); lines.push(`−${rem} Shadow` + (n < n0 ? ` (${mLim.note})` : '')); }
  }
  // Band conditions
  let cleared = 0, giftsRecovered = 0;
  (char.band.allies || []).forEach(a => {
    if (a.giftWasted) { a.giftWasted = false; giftsRecovered++; }  // all durations recover wasted Gifts
    if (a.outOfAction) return;
    if (duration === 'extended') { if (a.injury) { a.injury = ''; cleared++; } if (a.fatigue) { a.fatigue = ''; cleared++; } }
    else {
      if (a.injury === 'fleeting' || a.injury === 'moderate') { a.injury = ''; cleared++; }
      if (duration === 'brief' && (a.fatigue === 'fatigued' || a.fatigue === 'faltering')) { a.fatigue = ''; cleared++; }
    }
  });
  if (cleared) lines.push(`Cleared ${cleared} ally condition(s)`);
  if (giftsRecovered) lines.push(`Recovered ${giftsRecovered} wasted Gift(s)`);
  const undertakings = duration === 'extended' ? 2 : (duration === 'brief' ? 1 : 0);
  // RAW: Eye Awareness resets to its starting value at the beginning of each Adventuring phase.
  // The core wizard got this in run 1; the Moria phases did not.
  try {
    if (typeof resetEyeAwarenessToStarting === 'function') { resetEyeAwarenessToStarting(true); lines.push('Eye Awareness reset'); }
  } catch (e) {}
  // The phase is spent in safety at Balin's camp: all the hero's Fatigue lifts.
  try {
    if ((parseInt(char.fatigue) || 0) > 0) { lines.push(`All ${char.fatigue} Fatigue lifted`); char.fatigue = 0; }
  } catch (e) {}
  if (typeof logTimeline === 'function') logTimeline('fp', `Moria Fellowship Phase (${duration}) completed.`);
  char.moriaFpRest = duration; char.moriaFpUndertakings = 0;
  try { const sg = sagaState(); sg.lastFpSession = parseInt(sg.sessions) || 0; sg.fpTaken = true; } catch (e) {}
  saveCharacter(); render();
  tellPlayer(`<strong>${duration.charAt(0).toUpperCase() + duration.slice(1)} Fellowship Phase.</strong> ${lines.join(' · ')}. Undertakings: <strong>${undertakings}</strong>. Now roll for a Fellowship Interruption, then spend the time.`, { html: true, title: 'Fellowship Phase' });
}

/** The end of a Moria Fellowship Phase: the rest is spent, the next adventure is next. */
function moriaFPFinish() {
  if (!isMoria()) return;
  if (!char.moriaFpRest) return alertStyled('Choose how long you rest first (step 1).', 'Fellowship Phase');
  if (char.saga && char.saga.scene === 'mfp') { char.saga.scene = null; }
  saveCharacter();
  if (typeof playNote === 'function') playNote('The Fellowship Phase is over. When you are ready, <strong>begin the next adventure</strong>.');
  if (typeof renderPlay === 'function') renderPlay();
  render();
}

async function rollFPInterruption(duration) {
  if (!isMoria()) return;
  // Extended phases are more exposed → Ill-Favoured trigger roll.
  const trig = (duration === 'extended') ? _rollFeatBand('ill') : rollFeatOnce();
  if (trig.special === 'eye') {
    const ev = rollFeatOnce();
    const key = ev.special === 'eye' ? 'eye' : (ev.special === 'rune' ? 'rune' : ev.value);
    tellPlayer(`<strong>Fellowship Interruption:</strong> ${FP_INTERRUPTIONS[key]} You lose <strong>one undertaking</strong> to it. Play out the crisis as a scene if you wish.`, { html: true, title: 'Interruption' });
  } else {
    tellPlayer(`No interruption. Your rest in ${balinWord('Balin\'s camp', 'your camp')} is undisturbed.`, { title: 'Fellowship Phase' });
  }
}

function refreshFellowship() {
  char.fellowship = parseInt(char.fellowshipRating) || 0;
  saveCharacter(); render();
  alert(`🤝 Fellowship Points refreshed to ${char.fellowship} (a Fellowship Milestone — a meaningful moment shared with others).`);
}

/** A Moria phase's undertakings are limited by its length (the card: "Brief allows 1 undertaking,
    Extended allows 2. Hurried allows none"), and Reclaim needs an Extended phase, once a year.
    Both used to apply on every press. Returns a refusal message, or '' when allowed. */
const MORIA_FP_UNDERTAKINGS = { hurried: 0, brief: 1, extended: 2 };
function moriaUndertakingRefusal(kind) {
  const rest = char.moriaFpRest;
  if (!rest) return 'Choose how long you rest first (step 1) — the length of the phase decides how many undertakings it has room for.';
  const allowed = MORIA_FP_UNDERTAKINGS[rest] || 0, used = parseInt(char.moriaFpUndertakings) || 0;
  if (used >= allowed) return allowed === 0 ? 'A Hurried phase has no time for undertakings.' : `A ${rest} phase allows ${allowed} undertaking${allowed === 1 ? '' : 's'}, and you have taken ${used}.`;
  if (kind === 'reclaim') {
    if (rest !== 'extended') return 'Reclaiming a Safe Haven needs an Extended phase.';
    const yr = (typeof journal !== 'undefined' && journal.clock) ? journal.clock.year : null;
    if (yr != null && char.moriaReclaimYear === yr) return 'A Safe Haven can be reclaimed once a year, and you have done so this year.';
  }
  return '';
}

async function recruitAllies() {
  if (!isMoria()) return;
  const no = moriaUndertakingRefusal('recruit'); if (no) return alertStyled(no, 'Recruit Allies');
  const cur = char.band.allies.length;
  let n;
  if (cur < 4) n = 4 - cur; else n = Math.max(1, parseInt(char.valour) || 1);
  if (!await confirmStyled(`Recruit Allies undertaking:<br><br>${cur < 4 ? `Your Band is below 4 — gain ${n} to reach 4.` : `Gain ${n} ally(ies) — one per Valour rank (Valour ${char.valour || 1}).`}<br><br>Proceed?`, undefined, {yes:'Recruit', no:'Not now'})) return;
  for (let i = 0; i < n; i++) char.band.allies.push(_rollUniqueAlly());
  char.moriaFpUndertakings = (parseInt(char.moriaFpUndertakings) || 0) + 1;
  saveCharacter(); render();
  tellPlayer(`You recruit ${n} new all${n === 1 ? 'y' : 'ies'}. Your Band now numbers ${char.band.allies.length}.`);
}

async function reclaimSafeHavenUndertaking() {
  if (!isMoria()) return;
  const no = moriaUndertakingRefusal('reclaim'); if (no) return alertStyled(no, 'Reclaim a Safe Haven');
  if (!await confirmStyled('Reclaim a Safe Haven (Extended phase, once/year, requires a secured strategic location):<br><br>The points between the existing haven and the new one become a <strong>Wild Land</strong>. You gain <strong>+3 SP and +3 AP</strong> (a milestone).<br><br>Establish the new Safe Haven?', undefined, {yes:'Reclaim it', no:'Not now'})) return;
  char.skillPts = (parseInt(char.skillPts) || 0) + 3;
  char.advPts = (parseInt(char.advPts) || 0) + 3;
  char.huntRegion = 'wild';  // the secured stretch is now a Wild Land (Hunt 16)
  char.moriaFpUndertakings = (parseInt(char.moriaFpUndertakings) || 0) + 1;
  if (typeof journal !== 'undefined' && journal.clock) char.moriaReclaimYear = journal.clock.year;
  saveCharacter(); render();
  alert('🏛️ New Safe Haven reclaimed! +3 SP, +3 AP. The secured region is now a Wild Land (Hunt Threshold 16). Update your Safe Haven name on the Character tab.');
}

/* ---------- Journey setup as three questions (round 4) ----------
   The option cards and chips drive the same inputs the setup always read (j-totalHexes,
   j-mounted, j-forcedMarch, j-season, j-region), so startJourney is unchanged. */
let _jExact = false;
const J_REGION_SAY = { Free: 'Safe lands — the road tends to go your way.', Border: 'Border lands — events lean in your favour.', Wild: 'The wild — neither kind nor cruel.', Shadow: 'Shadow lands — events turn against you.', Dark: 'Dark lands — the Enemy’s own; every event goes hard.' };
function jPickDist(v) {
  if (v === 'map') {
    if (typeof openMapPicker === 'function') openMapPicker();
    else showToast('The map has not loaded — reload the app while online.');
    return;
  }
  window._jPendingRoute = null;
  const inp = document.getElementById('j-totalHexes');
  if (v === 'exact') { _jExact = true; jSyncGuided(); if (inp) inp.focus(); return; }
  _jExact = false; if (inp) inp.value = v; jSyncGuided();
}
function jPickTravel(mode) { const m = document.getElementById('j-mounted'); if (m) m.checked = mode === 'mounted'; jSyncGuided(); }
function jToggleForced() { const f = document.getElementById('j-forcedMarch'); if (f) f.checked = !f.checked; jSyncGuided(); }
function jPickChip(selId, v) { const sel = document.getElementById(selId); if (!sel) return; sel.value = v; sel.dataset.picked = '1'; sel.dispatchEvent(new Event('change', { bubbles: true })); jSyncGuided(); }
function jSyncGuided() {
  const inp = document.getElementById('j-totalHexes'); if (!inp) return;
  const hex = String(inp.value || '');
  const onMap = !!(window._jPendingRoute && String(window._jPendingRoute.hexes) === hex);
  const preset = ['4', '9', '18'].includes(hex) && !_jExact && !onMap;
  document.querySelectorAll('#j-dist .opt-card').forEach(b => { const on = b.dataset.hex === 'map' ? onMap : b.dataset.hex === 'exact' ? (!onMap && !preset && (_jExact || !!hex)) : (preset && b.dataset.hex === hex); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  const ex = document.getElementById('j-exact'); if (ex) ex.hidden = onMap || preset || (!_jExact && !hex);
  const mc = document.querySelector('#j-dist [data-hex="map"]'); if (mc) mc.hidden = !!(typeof isMoria === 'function' && isMoria());
  if (typeof renderMapRouteNote === 'function') renderMapRouteNote();
  const mounted = !!(document.getElementById('j-mounted') || {}).checked, forced = !!(document.getElementById('j-forcedMarch') || {}).checked;
  document.querySelectorAll('#j-travel .opt-card').forEach(b => { const on = b.dataset.mode === 'forced' ? forced : (b.dataset.mode === 'mounted') === mounted; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  const vr = document.getElementById('j-vigour-row'); if (vr) vr.hidden = !mounted;
  [['j-season', 'j-season-chips'], ['j-region', 'j-region-chips']].forEach(([sid, cid]) => {
    const v = (document.getElementById(sid) || {}).value;
    document.querySelectorAll('#' + cid + ' .chip').forEach(c => { c.classList.toggle('on', c.dataset.v === v); c.setAttribute('aria-pressed', String(c.dataset.v === v)); });
  });
  const say = document.getElementById('j-region-say'); if (say) say.textContent = J_REGION_SAY[(document.getElementById('j-region') || {}).value] || '';
}
document.addEventListener('DOMContentLoaded', () => { const i = document.getElementById('j-totalHexes'); if (i) i.addEventListener('input', () => { _jExact = true; jSyncGuided(); }); jSyncGuided(); });

// Moria abstract distance: (2 Success dice) × 4 miles, then ÷2 since each hex = 2 miles.
function rollMoriaDistance() {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const miles = (d1 + d2) * 4;
  const hexes = Math.round(miles / 2);
  const el = document.getElementById('j-totalHexes');
  if (el) el.value = hexes;
  if (typeof jSyncGuided === 'function') { _jExact = true; jSyncGuided(); }
  alert(`🎲 Moria distance: (${d1} + ${d2}) × 4 = ${miles} miles → ${hexes} hexes (1 hex = 2 miles). Set as the journey's length.`);
}

/* ================= MORIA BAND OF ALLIES ================= */
function bandTN() { return 20 - (parseInt(char.band.readiness) || 0); }

function adjReadiness(d) {
  char.band.readiness = Math.max(0, Math.min(10, (parseInt(char.band.readiness) || 0) + d));
  saveCharacter(); renderBand();
}
function adjDisposition(key, d) {
  const cur = parseInt(char.band.dispositions[key]) || 0;
  char.band.dispositions[key] = Math.max(0, Math.min(6, cur + d));
  saveCharacter(); renderBand();
}
function setBurden(b) { char.band.burden = b; saveCharacter(); renderBand(); }

// Allies on the current mission. An empty roster means "the whole Band".
function missionAllies() {
  const all = char.band.allies || [];
  const roster = (char.mission && Array.isArray(char.mission.roster)) ? char.mission.roster : [];
  if (!roster.length) return all;
  const onMission = all.filter(a => roster.includes(a.id));
  return onMission.length ? onMission : all;  // safety: never return empty if the band exists
}

function bandWeary() {
  const allies = missionAllies();
  if (!allies.length) return false;
  const hit = allies.filter(a => a.outOfAction || INJURY_SERIOUS.includes(a.injury) || FATIGUE_SERIOUS.includes(a.fatigue)).length;
  return hit * 2 >= allies.length;  // half or more, rounding up
}

function _rollFeatBand(fav) {
  // Returns a single chosen feat roll honouring Favoured/Ill.
  let rolls = (fav === 'normal') ? [rollFeatOnce()] : [rollFeatOnce(), rollFeatOnce()];
  const score = r => r.special === 'rune' ? 100 : (r.special === 'eye' ? -100 : r.value);
  rolls.sort((a, b) => score(b) - score(a));
  return (fav === 'ill') ? rolls[rolls.length - 1] : rolls[0];
}

// Generic band roll honouring Band Weary (success 1-3 → 0). Returns {feat, dice[], icons, total, outcome}.
// opts: { weary, miserable } override the defaults (band-weary / shared char.miserable).
// Used for hero focus rolls in battle (pass char.weary) as well as Band disposition rolls.
function bandRoll(successDice, fav, tn, opts) {
  opts = opts || {};
  let feat = _rollFeatBand(fav);
  if (opts.kinglyWard && feat.special === 'eye') feat = _rollFeatBand(fav);  // Kingly Gift ward: re-roll one 👁
  const weary = (opts.weary !== undefined) ? opts.weary : bandWeary();
  const miserable = (opts.miserable !== undefined) ? opts.miserable : heroIsMiserable();
  const dice = [];
  for (let i = 0; i < successDice; i++) {
    const v = Math.floor(Math.random() * 6) + 1;
    const wearied = weary && v <= 3;
    dice.push({ value: v, icon: v === 6, wearied });
  }
  const icons = dice.filter(d => d.icon).length;
  const sum = dice.reduce((s, d) => s + (d.wearied ? 0 : d.value), 0);
  const total = feat.special === 'rune' ? null : feat.value + sum;
  let outcome;
  if (feat.special === 'rune') outcome = 'SUCCESS (Rune)';
  else if (feat.special === 'eye' && miserable) outcome = 'FAIL (Eye, Miserable)';  // Eye only auto-fails when Miserable
  else outcome = (total >= tn) ? 'SUCCESS' : 'FAIL';
  return { feat, dice, icons, total, outcome, weary };
}

/** An ally rolls on the Injury Severity table (Ill-favoured when a Clash Setback says so). The
    shared Shadow follows a Severe or Grievous result, as it does for any band injury. */
function _injureAllyBySeverity(a, fav, mark) {
  const sev = rollInjurySeverity(fav);
  if (INJURY_ORDER.indexOf(sev) > INJURY_ORDER.indexOf(a.injury || '')) a.injury = sev;
  let extra = `<br><strong style="color:var(--red)">${mark || ''}${escapeHtml(a.name)} → Injury Severity: ${sev.toUpperCase()}${fav === 'ill' ? ' (Ill-favoured)' : ''}</strong>`;
  if (sev === 'severe' || sev === 'grievous') extra += gainBandShadow(1, `${escapeHtml(a.name)} ${sev}`); else saveCharacter();
  return extra;
}

// Apply an injury to the least-injured living ally after a FAILED band roll, with shared-Shadow
// gain (Phase 3). Returns the HTML tail to append to a result summary. Shared by Endurance Tests
// and Clash failures.
function _applyInjuryFromFail(r, opts) {
  const a = _pickLeastInjured();
  if (!a) return '<br><small style="color:var(--text-muted)">No living ally to take the hit.</small>';
  let extra = '', shadowGain = 0, shadowReason = '';
  if (r.feat.special === 'eye') return _injureAllyBySeverity(a, (opts || {}).sevFav, '👁 ');
  {
    const res = _worsenInjury(a);
    if (res === 'dead') { extra = `<br><strong style="color:var(--red)">${escapeHtml(a.name)} is slain! (out of action)</strong>`; shadowGain = 2; shadowReason = `${escapeHtml(a.name)} lost`; }
    else { extra = `<br><strong style="color:var(--red-dark)">${escapeHtml(a.name)} suffers a ${res} injury</strong>`; if (res === 'severe' || res === 'grievous') { shadowGain = 1; shadowReason = `${escapeHtml(a.name)} ${res}`; } }
  }
  if (shadowGain > 0) extra += gainBandShadow(shadowGain, shadowReason); else saveCharacter();
  return extra;
}

function _renderBandRoll(r, tn, label, diceId, totalId, sumId, resultId) {
  document.getElementById(resultId).style.display = 'block';
  const dd = document.getElementById(diceId); dd.innerHTML = '';
  const fd = document.createElement('div');
  fd.className = 'feat-die' + (r.feat.special === 'eye' ? ' eye' : '') + (r.feat.special === 'rune' ? ' rune' : '');
  fd.textContent = r.feat.label; _labelFeatDie(fd, r.feat.special); dd.appendChild(fd);
  r.dice.forEach(d => {
    const e = document.createElement('div');
    e.className = 'success-die' + (d.icon ? ' icon' : '') + (d.wearied ? ' dim' : '');
    e.textContent = d.value; _labelSuccessDie(e, d.value, !!d.icon); dd.appendChild(e);
  });
  document.getElementById(totalId).textContent = r.feat.special === 'rune' ? '★' : (r.feat.special === 'eye' ? '✗' : r.total);
  let s = `<strong>${label}</strong> vs Readiness TN ${tn} — `;
  s += r.outcome.startsWith('SUCCESS') ? `<span class="result-tag tag-success">${outcomeWords(r.outcome)}</span>` : `<span class="result-tag tag-fail">${outcomeWords(r.outcome)}</span>`;
  if (r.icons > 0) s += ` <small>${r.icons} ✦</small>`;
  if (r.weary) s += `<br><small style="color:var(--warn-orange)">Band Weary: 1-3 counted as 0</small>`;
  document.getElementById(sumId).innerHTML = s;
}

/* What a Disposition roll means for the Band — the tag alone said only SUCCESS / FAIL. */
const DISP_MEANING = {
  expertise: ['Your allies\' skill sees it done.', 'Their skill is not enough this time.'],
  manoeuvre: ['The Band moves where it must, in good order.', 'The Band is slowed, seen or scattered.'],
  rally:     ['The Band holds together.', 'The Band falters.'],
  vigilance: ['The Band sees what is coming.', 'The Band is caught unaware.'],
  war:       ['The Band carries the fight.', 'The Band is beaten back.']
};
function rollDisposition(key) {
  const disp = DISPOSITIONS.find(d => d.key === key);
  const rating = parseInt(char.band.dispositions[key]) || 0;
  const bonus = _bandBonusDice('band', key);
  const r = bandRoll(rating + bonus, 'normal', bandTN(), { kinglyWard: _giftKinglyWard('band') });
  _renderBandRoll(r, bandTN(), disp.name + ' (Band' + (bonus ? ' +' + bonus + 'd' : '') + ')', 'band-roll-dice', 'band-roll-total', 'band-roll-summary', 'band-roll-result');
  document.getElementById('band-roll-summary').innerHTML += _resolveBandExtras(r, 'band', key);
  const dm = DISP_MEANING[key];
  if (dm) document.getElementById('band-roll-summary').innerHTML += `<br><strong>${dm[r.outcome.startsWith('SUCCESS') ? 0 : 1]}</strong>`;
  renderBand();
  return r;
}

function _selectedThreat() {
  const b = document.querySelector('#band-threat-pick .seg-btn.active');
  return b ? b.dataset.threat : 'bothersome';
}

/* ---- Ally Gifts (+1d, wasted on Eye) + Hope spend (+2d on Disposition Focus) ---- */
function _giftOptionsHTML(scope) {
  const curEl = document.getElementById(scope === 'clash' ? 'b-gift-pick' : 'band-gift-pick');
  const cur = curEl ? curEl.value : '';
  let html = '<option value="">No Ally Gift</option>';
  missionAllies().filter(a => !a.outOfAction).forEach(a => {
    if (!a.giftWasted) html += `<option value="${a.id}"${cur === a.id ? ' selected' : ''}>${escapeHtml(a.name)} — ${escapeHtml(a.gift)} (+1d)</option>`;
    if (a.kinglyGift) html += `<option value="${a.id}|kingly"${cur === a.id + '|kingly' ? ' selected' : ''}>${escapeHtml(a.name)} — 👑 ${escapeHtml(a.kinglyGift.name)} (+1d, ward)</option>`;
  });
  return html;
}
function _selectedGift(scope) {
  const el = document.getElementById(scope === 'clash' ? 'b-gift-pick' : 'band-gift-pick');
  if (!el || !el.value) return null;
  const [id, kind] = el.value.split('|');
  return { allyId: id, kingly: kind === 'kingly' };
}
function _selectedHope(scope) {
  const el = document.getElementById(scope === 'clash' ? 'b-hope-spend' : 'band-hope-spend');
  return !!(el && el.checked && (parseInt(char.hopeCur) || 0) > 0);
}
// Extra success dice from a selected Gift (+1) and a Hope spend (+1, or +2 on the Disposition Focus).
function _bandBonusDice(scope, dispKey) {
  let bonus = 0;
  if (_selectedGift(scope)) bonus += 1;
  if (_selectedHope(scope)) bonus += (dispKey && dispKey === char.band.dispositionFocus) ? 2 : 1;
  return bonus;
}
function _giftKinglyWard(scope) { const g = _selectedGift(scope); return !!(g && g.kingly); }
// Resolve a roll's Gift + Hope side-effects; returns HTML tail. Resets the pickers afterward.
function _resolveBandExtras(r, scope, dispKey) {
  let html = '';
  if (_selectedHope(scope)) {
    char.hopeCur = Math.max(0, (parseInt(char.hopeCur) || 0) - 1);
    const focus = dispKey && dispKey === char.band.dispositionFocus;
    html += `<br><span class="result-tag" style="background:var(--gold);color:white">✨ Hope spent (+${focus ? 2 : 1}d${focus ? ' · Disposition Focus' : ''})</span>`;
  }
  const gift = _selectedGift(scope);
  if (gift && gift.allyId) {
    const a = char.band.allies.find(x => x.id === gift.allyId);
    if (a) {
      if (gift.kingly) {
        html += `<br><small style="color:var(--gold)">👑 ${escapeHtml(possessive(a.name))} Kingly Gift aided the roll (+1d · re-rolls one 👁)</small>`;
      } else if (r.feat.special === 'eye') {
        a.giftWasted = true;
        html += `<br><span class="result-tag" style="background:var(--btn-warn-bg);color:white">⚠ ${escapeHtml(possessive(a.name))} Gift is wasted (👁) — recovers next Fellowship Phase</span>`;
      } else {
        html += `<br><small style="color:var(--gold)">${escapeHtml(possessive(a.name))} Gift aided the roll (+1d)</small>`;
      }
    }
  }
  // Reset pickers for the next roll
  const ge = document.getElementById(scope === 'clash' ? 'b-gift-pick' : 'band-gift-pick'); if (ge) ge.value = '';
  const he = document.getElementById(scope === 'clash' ? 'b-hope-spend' : 'band-hope-spend'); if (he) he.checked = false;
  saveCharacter();
  return html;
}

/* ---- Solo tools: Hero-or-Band, Desperate Stand ---- */
function rollHeroOrBand() {
  const v = Math.floor(Math.random() * 6) + 1;
  const who = (v % 2 === 1) ? 'the <strong>Band</strong> (odd)' : 'your <strong>Player-hero</strong> (even)';
  const el = document.getElementById('solo-tool-result');
  el.style.display = 'block';
  el.innerHTML = `🎲 Success die: <strong>${v}</strong> → the outcome affects ${who}.`;
}
async function desperateStand() {
  const living = missionAllies().filter(a => !a.outOfAction);
  if (!living.length) { await alertStyled('No living ally on the mission to make a Desperate Stand.', '🛡️ Desperate Stand'); return; }
  const buttons = living.map((a, i) => ({ label: `${escapeHtml(a.name)} — ${escapeHtml(a.gift)}`, value: i, style: 'background:var(--card-bg);color:var(--ink);border:1px solid var(--border);border-radius:var(--r-sm);padding:8px 10px;font-size:var(--fs-xs);cursor:pointer;text-align:left' }));
  buttons.push({ label: 'Cancel', value: -1, style: 'background:var(--btn-secondary-bg);color:white;border:none;border-radius:var(--r-sm);padding:10px;font-size:var(--fs-md);cursor:pointer' });
  const pick = await showModal({ title: '🛡️ Desperate Stand', message: 'After a failed roll, an Ally steps into the fray. The re-roll is <strong>Favoured & Inspired</strong>; if an 👁 appears the Ally survives, otherwise they are lost — the ultimate sacrifice. Choose who steps forward:', buttons });
  if (pick === -1 || pick == null) return;
  const a = living[pick];
  // Favoured: roll 2 Feat dice. Survival if EITHER shows an Eye.
  const f1 = rollFeatOnce(), f2 = rollFeatOnce();
  const survives = (f1.special === 'eye' || f2.special === 'eye');
  const el = document.getElementById('solo-tool-result');
  el.style.display = 'block';
  let msg = `🛡️ <strong>${escapeHtml(a.name)}</strong> makes a Desperate Stand (Favoured & Inspired — re-roll your failed action with +2 success dice on a Hope spend).<br>Feat dice: ${f1.label} · ${f2.label}.<br>`;
  if (survives) {
    msg += `<strong style="color:var(--success-text)">An 👁 appears — ${escapeHtml(a.name)} survives the sacrifice!</strong>`;
  } else {
    a.outOfAction = true;
    msg += `<strong style="color:var(--red)">${escapeHtml(a.name)} is lost, having given everything for their fellows.</strong>` + gainBandShadow(2, `${escapeHtml(a.name)} lost (Desperate Stand)`);
  }
  el.innerHTML = msg;
  saveCharacter(); renderBand();
}

function _pickLeastInjured() {
  const living = missionAllies().filter(a => !a.outOfAction);
  if (!living.length) return null;
  const rank = a => a.injury ? (INJURY_ORDER.indexOf(a.injury) + 1) : 0;  // uninjured = 0
  return living.slice().sort((a, b) => rank(a) - rank(b))[0];
}
function _pickLeastFatigued() {
  const living = missionAllies().filter(a => !a.outOfAction);
  if (!living.length) return null;
  const rank = a => a.fatigue ? (FATIGUE_ORDER.indexOf(a.fatigue) + 1) : 0;
  return living.slice().sort((a, b) => rank(a) - rank(b))[0];
}
function _worsenInjury(a) {
  if (!a.injury) { a.injury = 'fleeting'; return 'fleeting'; }
  if (a.injury === 'grievous' || a.injury === 'lingering') { a.outOfAction = true; return 'dead'; }
  const i = INJURY_ORDER.indexOf(a.injury);
  a.injury = INJURY_ORDER[Math.min(i + 1, INJURY_ORDER.length - 1)];
  return a.injury;
}
function _worsenFatigue(a) {
  if (!a.fatigue) { a.fatigue = 'fatigued'; return 'fatigued'; }
  const i = FATIGUE_ORDER.indexOf(a.fatigue);
  a.fatigue = FATIGUE_ORDER[Math.min(i + 1, FATIGUE_ORDER.length - 1)];
  return a.fatigue;
}

async function enduranceTest(threatArg) {
  if (!(char.band.allies || []).length) return requireStep('An Endurance Test asks which ally takes the hit — your Band is still empty.<br><br>Roll up a Band on the <strong>Band</strong> tab first (card <strong>1 · Allies</strong>).', 'band', 'band-allies-card', '⚠️ No Band yet');
  const threat = (threatArg && DAMAGE_THREAT[threatArg] !== undefined) ? threatArg : _selectedThreat();
  const tn = bandTN() + (DAMAGE_THREAT[threat] || 0);
  const r = bandRoll(parseInt(char.band.dispositions.rally) || 0, 'normal', tn);
  let extra = '';
  if (!r.outcome.startsWith('SUCCESS')) extra = _applyInjuryFromFail(r);
  else extra = '<br><small style="color:var(--success-text)">The Band emerges unscathed.</small>';
  _renderBandRoll(r, tn, 'Endurance Test (Rally, ' + threat + ')', 'band-test-dice', 'band-test-total', 'band-test-summary', 'band-test-result');
  document.getElementById('band-test-summary').innerHTML += extra;
  renderBand();
  return { r, tn, extra };
}

async function fatigueTest(ptsArg) {
  if (!(char.band.allies || []).length) return requireStep('A Fatigue Test wears down an ally — your Band is still empty.<br><br>Roll up a Band on the <strong>Band</strong> tab first (card <strong>1 · Allies</strong>).', 'band', 'band-allies-card', '⚠️ No Band yet');
  const pts = (typeof ptsArg === 'number') ? ptsArg : (parseInt(document.getElementById('band-fatigue-pts').value) || 0);
  const tn = bandTN() + pts;
  const burdenMod = BURDEN_DICE[char.band.burden] || 0;  // +1 light, −1 heavy, −2 over
  let rating = (parseInt(char.band.dispositions.rally) || 0) + Math.max(0, burdenMod);
  // For Light burden, the +1d aids; for Heavy/Over the loss is modelled as Ill-Favoured-ish: subtract dice.
  if (burdenMod < 0) rating = Math.max(0, rating + burdenMod);
  const r = bandRoll(rating, 'normal', tn);
  let extra = '';
  if (!r.outcome.startsWith('SUCCESS')) {
    const a = _pickLeastFatigued();
    if (a) {
      if (r.feat.special === 'eye') {
        // Eye fail: jump to faltering if unaffected, else +2 ranks.
        if (!a.fatigue) a.fatigue = 'faltering';
        else { const i = FATIGUE_ORDER.indexOf(a.fatigue); a.fatigue = FATIGUE_ORDER[Math.min(i + 2, FATIGUE_ORDER.length - 1)]; }
        extra = `<br><strong style="color:var(--red)">👁 ${escapeHtml(a.name)} → ${a.fatigue.toUpperCase()}</strong>`;
      } else {
        const res = _worsenFatigue(a);
        extra = `<br><strong style="color:var(--red-dark)">${escapeHtml(a.name)} is now ${res.toUpperCase()}</strong>`;
      }
      saveCharacter();
    }
  } else {
    extra = '<br><small style="color:var(--success-text)">The Band bears the hardship.</small>';
  }
  const burdenNote = burdenMod ? ` · Burden ${char.band.burden} ${burdenMod > 0 ? '+' : ''}${burdenMod}d` : '';
  _renderBandRoll(r, tn, 'Fatigue Test (Rally +' + pts + burdenNote + ')', 'band-test-dice', 'band-test-total', 'band-test-summary', 'band-test-result');
  document.getElementById('band-test-summary').innerHTML += extra;
  renderBand();
  return { r, tn, extra };
}

/* ---- Ally generation & roster ---- */
function _featKey() { const r = rollFeatOnce(); return r.special === 'eye' ? 'eye' : (r.special === 'rune' ? 'rune' : r.value); }
function _succBand() { const v = Math.floor(Math.random() * 6) + 1; return v <= 2 ? 'lo' : (v <= 4 ? 'mid' : 'hi'); }
function _succCol() { const v = Math.floor(Math.random() * 6) + 1; return v <= 2 ? 0 : (v <= 4 ? 1 : 2); }

function _rollAlly() {
  const g = ALLY_GIFTS[_succBand()][_featKey()];
  const q = ALLY_QUIRKS[_succBand()][_featKey()];
  const name = ALLY_NAMES[_featKey()][_succCol()];
  return { id: 'a' + Date.now() + Math.floor(Math.random() * 1000), name, gift: g.n, giftDesc: g.d, quirk: q, hardened: false, injury: '', fatigue: '', outOfAction: false, kinglyGift: null, giftWasted: false };
}
function generateAlly() {
  char.band.allies.push(_rollUniqueAlly());
  saveCharacter(); renderBand();
}
function addStartingBand() {
  // _rollAlly draws a name at random, so a starting Band of six routinely arrived with the
  // same dwarf in it twice. Re-roll a clashing name a few times before giving up and
  // disambiguating, so the roster stays readable.
  while (char.band.allies.length < 6) char.band.allies.push(_rollUniqueAlly());
  saveCharacter(); renderBand();
}

/** An ally whose name isn't already in the Band. */
function _rollUniqueAlly() {
  const taken = new Set((char.band.allies || []).map(a => String(a.name || '').toLowerCase()));
  let a = null;
  for (let i = 0; i < 12; i++) {
    a = _rollAlly();
    if (!taken.has(String(a.name || '').toLowerCase())) return a;
  }
  // Every name in the table is spoken for — tell them apart rather than shipping twins.
  let n = 2;
  const base = String(a.name || 'Ally');
  while (taken.has((base + ' the ' + _ordinalWord(n)).toLowerCase())) n++;
  a.name = base + ' the ' + _ordinalWord(n);
  return a;
}
function _ordinalWord(n) {
  return ['', '', 'Younger', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'][n] || ('#' + n);
}
async function removeAlly(id) {
  if (!await confirmStyled('Remove this ally from the Band?', undefined, {yes:'Remove ally', no:'Keep ally'})) return;
  char.band.allies = char.band.allies.filter(a => a.id !== id);
  saveCharacter(); renderBand();
}
function setAllyField(id, field, val) {
  const a = char.band.allies.find(x => x.id === id); if (!a) return;
  if (field === 'outOfAction') a.outOfAction = val;
  else if (field === 'hardened') a.hardened = val;
  else a[field] = val;
  saveCharacter(); renderBand();
}

// Mission roster: toggle whether an ally is on the current mission. An empty roster means
// "the whole Band"; the first toggle materialises the full list so the change is explicit.
function setAllyOnMission(id, on) {
  let roster = (char.mission.roster && char.mission.roster.length) ? char.mission.roster.slice() : char.band.allies.map(a => a.id);
  if (on) { if (!roster.includes(id)) roster.push(id); }
  else { roster = roster.filter(x => x !== id); }
  // If everyone is back on the mission, collapse to the "whole Band" default (empty).
  const allIds = char.band.allies.map(a => a.id);
  char.mission.roster = (roster.length === allIds.length && allIds.every(i => roster.includes(i))) ? [] : roster;
  saveCharacter(); render();
}

// Kingly Gift — give a Hardened ally a Famous Weapon/Armour as a second Gift (Moria solo p.224).
async function giveKinglyGift(id) {
  const a = char.band.allies.find(x => x.id === id); if (!a) return;
  const famous = (char.magicalItems || []).filter(mi => mi.type === 'Famous Weapon' || mi.type === 'Famous Armour');
  if (!famous.length) { await alertStyled('No Famous Weapons or Armour in your Magical Treasure (Gear tab) to give. Recover one first, then grant it here.', '👑 Kingly Gift'); return; }
  const buttons = famous.map((mi, i) => ({ label: `${mi.type === 'Famous Armour' ? '🛡️' : '⚔️'} ${mi.name}`, value: i, style: 'background:var(--card-bg);color:var(--ink);border:1px solid var(--border);border-radius:var(--r-sm);padding:8px 10px;font-size:var(--fs-xs);cursor:pointer;text-align:left' }));
  buttons.push({ label: 'Cancel', value: -1, style: 'background:var(--btn-secondary-bg);color:white;border:none;border-radius:var(--r-sm);padding:10px;font-size:var(--fs-md);cursor:pointer' });
  const pick = await showModal({ title: '👑 Kingly Gift', message: `Grant a Famous item to <strong>${escapeHtml(a.name)}</strong>. It becomes a second Gift (a (1d) bonus when it aids the Band) and wards against the Shadow — re-roll one 👁 on the Feat die when the gift aids a roll.<br><br>Note: a Famous item carried by an ally also raises your starting Eye Awareness on a mission (+1 each).`, buttons });
  if (pick === -1 || pick == null) return;
  a.kinglyGift = { name: famous[pick].name };
  saveCharacter(); renderBand();
  await alertStyled(`👑 ${escapeHtml(famous[pick].name)} granted to <strong>${escapeHtml(a.name)}</strong> as a Kingly Gift.`, 'Kingly Gift');
}
async function removeKinglyGift(id) {
  const a = char.band.allies.find(x => x.id === id); if (!a) return;
  if (!await confirmStyled('Reclaim this Kingly Gift from the ally?', undefined, {yes:'Take it back', no:'Leave it'})) return;
  a.kinglyGift = null;
  saveCharacter(); renderBand();
}

/* ---- Mission planning ---- */
function rollMissionObjective() {
  const fk = _featKey();
  const col = (Math.floor(Math.random() * 6) + 1) <= 3 ? 0 : 1;
  const obj = MISSION_OBJECTIVES[fk][col];
  char.mission.objective = obj;
  const el = document.getElementById('m-objective'); if (el) el.value = obj;
  saveCharacter(); renderMission();
  alert('🎲 Mission Objective: ' + obj);
}

// Compute Dispositions/Burden/Readiness/EA/Hunt from current (un-applied) mission selections.
function _compPreview() {
  const m = char.mission;
  const base = { expertise: 2, manoeuvre: 2, rally: 2, vigilance: 2, war: 2 };
  const apply = mods => { for (const k in mods) if (k !== 'burden') base[k] = (base[k] || 0) + mods[k]; };
  apply(COMP_SIZE[m.size] || {});
  apply(COMP_WARGEAR[m.warGear] || {});
  apply(COMP_SPEC[m.specialisation] || {});
  for (const k in base) base[k] = Math.max(0, base[k]);
  const burden = (COMP_WARGEAR[m.warGear] || {}).burden || 'medium';
  const onMission = missionAllies();  // roster, or whole Band if none selected
  const hardened = onMission.filter(a => a.hardened).length;
  const bandSize = onMission.length;
  const readiness = 4 + readinessBonus(hardened, bandSize);
  const ea = calcStartingEyeAwareness() + (EA_SIZE_MOD[m.size] || 0);
  const huntMod = (HUNT_MOD_PREV[m.prevOutcome] || 0) + (HUNT_MOD_FP[m.fpDuration] || 0);
  const hunt = huntBase('dark', { moriaMode: true }) + huntMod;  // Moria = Dark Land, base 14 (Moria p.201)
  return { base, burden, readiness, ea, huntMod, hunt, hardened, bandSize };
}

function renderMissionPreview() {
  const el = document.getElementById('m-preview'); if (!el) return;
  const p = _compPreview(), d = p.base;
  const total = (char.band.allies || []).length;
  const rosterNote = (char.mission.roster && char.mission.roster.length) ? `${p.bandSize} of ${total}` : `whole Band (${total})`;
  el.innerHTML = `<strong>Preview →</strong> Roster: <strong>${rosterNote}</strong> on mission<br>`
    + `Dispositions: Exp ${d.expertise} · Man ${d.manoeuvre} · Rally ${d.rally} · Vig ${d.vigilance} · War ${d.war}<br>`
    + `Burden: <strong>${p.burden}</strong> · Readiness: <strong>${p.readiness}</strong> (TN ${20 - p.readiness}) <small>[${p.hardened}/${p.bandSize} hardened]</small><br>`
    // The base and the number beside it must come from one place, or the preview reads
    // "Hunt Threshold: 12 (14 +0)" — a number next to its own contradiction.
    + `Eye Awareness: <strong>${p.ea}</strong> · Hunt Threshold: <strong>${p.hunt}</strong> <small>(${huntBase('dark', { moriaMode: true })} ${p.huntMod >= 0 ? '+' : ''}${p.huntMod})</small>`;
}

/** The mission as it stands, in words — shown on the Band tab, the hero sheet and ▶ Play once planned. */
const MISSION_LABEL = {
  size: { small: 'Small Band', medium: 'Medium Band', large: 'Large Band' },
  warGear: { travellingLight: 'travelling light', prepared: 'prepared', gearedForWar: 'geared for war' },
  spec: { sentinels: 'Sentinels', stalwarts: 'Stalwarts', experts: 'Experts' },
  outcome: { astounding: 'Astounding success', qualified: 'Qualified success', minorFail: 'Minor failure', devastating: 'Devastating failure' }
};
function missionActive() { return typeof isMoria === 'function' && isMoria() && !!(char.mission && char.mission.active); }
function missionParty() {
  const m = char.mission || {};
  return [MISSION_LABEL.size[m.size] || 'Medium Band', MISSION_LABEL.warGear[m.warGear] || 'prepared', MISSION_LABEL.spec[m.specialisation]].filter(Boolean).join(', ');
}
/** The Band size a mission was planned for (Small 1–4, Medium 5–8, Large 9–12) against how many
    allies it actually takes. They disagreed silently: "Small Band · 6 dwarves on the mission". */
const MISSION_SIZE_RANGE = { small: [1, 4], medium: [5, 8], large: [9, 12] };
function missionSizeFor(n) { return n >= 9 ? 'large' : n >= 5 ? 'medium' : 'small'; }
function _missionSizeNote(size, n) {
  const r = MISSION_SIZE_RANGE[size]; if (!r || !n || (n >= r[0] && n <= r[1])) return '';
  const fit = missionSizeFor(n);
  return `<div class="mn-row mn-warn">${n} ${n === 1 ? 'dwarf goes' : 'dwarves go'} — that is a ${MISSION_LABEL.size[fit].replace(/^./, c => c.toLowerCase())} (${MISSION_SIZE_RANGE[fit].join('–')}), not a ${MISSION_LABEL.size[size].replace(/^./, c => c.toLowerCase())}. Re-plan, or choose who goes.</div>`;
}
function missionSummaryHtml() {
  if (!missionActive()) return '';
  const m = char.mission, b = char.band || {};
  const on = missionAllies().filter(a => !a.outOfAction).length;
  const hunt = typeof huntThreshold === 'function' ? huntThreshold(char) : (HUNT_THRESHOLDS.dark + (parseInt(char.huntMod) || 0));
  return `<div class="mission-now" id="mission-now">
    <div class="mn-head"><small>Mission under way</small><strong>${m.objective ? escapeHtml(m.objective) : 'No objective set yet'}</strong></div>
    <div class="mn-row">${escapeHtml(missionParty())} · ${on} ${on === 1 ? 'dwarf' : 'dwarves'} on the mission</div>
    ${_missionSizeNote(m.size, missionAllies().length)}
    <div class="mn-row">Readiness ${parseInt(b.readiness) || 0} (TN ${typeof bandTN === 'function' ? bandTN() : 20 - (parseInt(b.readiness) || 0)}) · Burden ${escapeHtml(b.burden || 'medium')} · Eye ${parseInt(char.eyeAwareness) || 0} of ${hunt}</div>
  </div>`;
}
async function endMission() {
  if (!missionActive()) return;
  const keys = Object.keys(MISSION_LABEL.outcome);
  const pick = await showModal({
    title: 'End the mission',
    message: `How did it go${char.mission.objective ? ` — <em>${escapeHtml(char.mission.objective)}</em>` : ''}? The outcome sets the Hunt Threshold for your next mission.`,
    buttons: keys.map(k => ({ label: MISSION_LABEL.outcome[k] + ` (Hunt ${HUNT_MOD_PREV[k] >= 0 ? '+' : ''}${HUNT_MOD_PREV[k]})`, value: k }))
      .concat([{ label: 'Not yet', value: null, cancel: true, style: 'background:var(--btn-secondary-bg);color:white;border:none;border-radius:var(--r-sm);padding:10px;font-size:var(--fs-md);cursor:pointer' }])
  });
  if (!pick || !MISSION_LABEL.outcome[pick]) return;
  const m = char.mission;
  m.lastObjective = m.objective || ''; m.lastOutcome = pick;
  m.prevOutcome = pick; m.active = false; m.objective = '';
  if (pick === 'astounding' || pick === 'qualified') offerMilestone(null, 'Achieve a mission or quest');
  char.eyesInDark = false;   // the expedition is over ("Eyes in the Dark" lasts for the rest of it)
  if (typeof logTimeline === 'function') logTimeline('mission', `Mission ended — ${MISSION_LABEL.outcome[pick]}${m.lastObjective ? ': ' + m.lastObjective : ''}`);
  if (typeof journalAuto === 'function') journalAuto('advancement', 'mission', `Mission ended — ${MISSION_LABEL.outcome[pick]}`);
  saveCharacter(); render();
  showToast(`Mission ended — ${MISSION_LABEL.outcome[pick]}. The next plan starts from it.`);
}
function applyMissionSetup(quiet) {
  const p = _compPreview();
  char.band.dispositions = { ...p.base };
  char.band.burden = p.burden;
  char.band.readiness = p.readiness;
  char.eyeAwareness = p.ea;
  char.huntRegion = 'dark';
  char.huntMod = p.huntMod;
  char.mission.active = true;
  char.moriaFpRest = ''; char.moriaFpUndertakings = 0;   // a new mission is a new Adventuring phase: the next rest is owed again
  char.eyesInDark = false;   // a new expedition
  saveCharacter(); render();
  if (quiet) return p;
  alert(`🗺️ Mission setup applied.\n\nReadiness ${p.readiness} (TN ${20 - p.readiness}) · Burden ${p.burden}\nDispositions — Exp ${p.base.expertise}, Man ${p.base.manoeuvre}, Rally ${p.base.rally}, Vig ${p.base.vigilance}, War ${p.base.war}\nEye Awareness ${p.ea} · Hunt Threshold ${p.hunt}`);
}

function renderMission() {
  if (!document.getElementById('panel-band')) return;
  const m = char.mission;
  const obj = document.getElementById('m-objective');
  if (obj && document.activeElement !== obj) obj.value = m.objective || '';
  const bindSeg = (sel, field, attr) => {
    document.querySelectorAll(sel + ' .seg-btn').forEach(b => {
      b.classList.toggle('active', (b.dataset[attr] || '') === (m[field] || ''));
      b.onclick = () => { m[field] = b.dataset[attr] || ''; saveCharacter(); renderMission(); };
    });
  };
  bindSeg('#m-size-pick', 'size', 'size');
  bindSeg('#m-wargear-pick', 'warGear', 'wargear');
  bindSeg('#m-spec-pick', 'specialisation', 'spec');
  bindSeg('#m-prev-pick', 'prevOutcome', 'prev');
  bindSeg('#m-fp-pick', 'fpDuration', 'fp');
  renderMissionPreview();
  const cur = document.getElementById('m-current');
  if (cur) cur.innerHTML = missionActive() ? missionSummaryHtml() + '<button type="button" class="btn btn-secondary" style="width:100%;margin:6px 0 10px" onclick="endMission()">End the mission…</button><p class="hint" style="text-align:left;margin:0 0 8px">To change the plan, adjust the choices below and apply them again.</p>' : '';
  const ap = document.getElementById('m-apply-btn');
  if (ap) ap.textContent = missionActive() ? '✅ Re-plan with these choices' : '✅ Apply Mission Setup';
}

/* Round 8: each Band step says, while folded, where it stands — and ticks when it is done. */
function renderBandStatus() {
  const b = char.band || {}, m = char.mission || {};
  const allies = (b.allies || []), hurt = allies.filter(a => a.injury || a.outOfAction).length;
  const dispSum = Object.values(b.dispositions || {}).reduce((t, v) => t + (parseInt(v) || 0), 0);
  const cap = x => String(x || '').replace(/^./, c => c.toUpperCase());
  const rows = [
    ['Allies', 'i-users', allies.length ? `${allies.length} ${allies.length === 1 ? 'ally' : 'allies'}${hurt ? ` · ${hurt} hurt` : ''}` : 'none yet', allies.length > 0],
    ['Mission Planning', 'i-map', m.active ? (m.objective ? String(m.objective).slice(0, 40) : 'set') : 'not set', !!m.active],
    ['Band of Allies', 'i-flag', `Readiness ${parseInt(b.readiness) || 0} · TN ${bandTN()}`, false],
    ['Dispositions', 'i-scales', b.dispositionFocus ? `Focus: ${cap(b.dispositionFocus)}` : (dispSum ? `${dispSum} points` : 'not set'), dispSum > 0],
    ['Tests', 'i-dice', allies.length ? 'ready' : 'needs allies', false],
    ['Solo Tools', 'i-tools', '', false],
    ['Fellowship Phase (Moria)', 'i-hearth', 'after a mission', false]
  ];
  document.querySelectorAll('#panel-band .card > h3.card-title').forEach(h => {
    const txt = h.textContent.replace(/\s+/g, ' ');
    const bare = txt.replace(/^\s*\d+\s*·\s*/, '');
    const r = rows.find(([n]) => bare.startsWith(n)); if (!r) return;
    const all = [...h.querySelectorAll('.card-status')];
    let st = all.shift(); all.forEach(x => x.remove());
    if (!st) st = document.createElement('span');
    st.className = 'card-status' + (st.classList.contains('done') ? ' done' : '');
    if (st.parentNode !== h || h.lastElementChild !== st) h.appendChild(st);
    const numbered = !!h.querySelector('.step-med') || /^\s*\d/.test(txt);
    st.innerHTML = `${numbered ? '' : `<svg class="ic cs-ic" aria-hidden="true"><use href="#${r[1]}"/></svg>`}${r[2] ? `<span class="cs-t">${escapeHtml(r[2])}</span>` : ''}${r[3] ? '<svg class="ic cs-done" aria-label="done"><use href="#i-check"/></svg>' : ''}`;
    st.classList.toggle('done', !!r[3]);
  });
}
function renderBand() {
  const panel = document.getElementById('panel-band');
  if (!panel) return;
  renderMission();
  try { renderBandStatus(); } catch (e) {}
  setText('band-readiness-v', char.band.readiness);
  setText('band-tn-v', bandTN());
  // Burden seg
  document.querySelectorAll('#band-burden-pick .seg-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.burden === char.band.burden);
    b.onclick = () => setBurden(b.dataset.burden);
  });
  // Threat seg (local UI only)
  document.querySelectorAll('#band-threat-pick .seg-btn').forEach(b => {
    b.onclick = () => { document.querySelectorAll('#band-threat-pick .seg-btn').forEach(x => x.classList.remove('active')); b.classList.add('active'); };
  });
  const weary = bandWeary();
  const wp = document.getElementById('band-weary-pill'); if (wp) wp.style.display = weary ? 'inline-block' : 'none';
  // Disposition Focus note + gift dropdown
  const focusNote = document.getElementById('band-focus-note');
  if (focusNote) {
    const f = char.band.dispositionFocus;
    focusNote.innerHTML = f ? `Disposition Focus: <strong>${(DISPOSITIONS.find(d => d.key === f) || {}).name || f}</strong> (Band Inspired — Hope spend = +2d).` : '';
  }
  const giftSel = document.getElementById('band-gift-pick');
  if (giftSel) giftSel.innerHTML = _giftOptionsHTML('band');
  // Dispositions
  const dc = document.getElementById('band-dispositions');
  if (dc) {
    dc.innerHTML = DISPOSITIONS.map(d => {
      const rating = parseInt(char.band.dispositions[d.key]) || 0;
      const isFocus = char.band.dispositionFocus === d.key;
      return `<div class="disp-row" style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border)">
        ${typeof DISP_GLYPH !== 'undefined' && DISP_GLYPH[d.key] ? `<svg class="ic disp-ic" aria-hidden="true"><use href="#${DISP_GLYPH[d.key]}"/></svg>` : ''}
        <div style="flex:1">
          <strong>${d.name}</strong>${isFocus ? ' <span style="color:var(--gold)">★</span>' : ''} <span style="color:var(--text-muted);font-size:var(--fs-xs)">${d.sub}</span>
        </div>
        <button class="counter-buttons-btn" onclick="adjDisposition('${d.key}',-1)" style="width:26px;height:26px;border:1px solid var(--red);background:var(--pure-white);color:var(--red);border-radius:var(--r-sm);font-weight:700;cursor:pointer">−</button>
        <span style="min-width:18px;text-align:center;font-weight:700;font-size:var(--fs-md)">${rating}</span>
        <button class="counter-buttons-btn" onclick="adjDisposition('${d.key}',1)" style="width:26px;height:26px;border:1px solid var(--red);background:var(--pure-white);color:var(--red);border-radius:var(--r-sm);font-weight:700;cursor:pointer">+</button>
        <button class="add-row-btn" onclick="rollDisposition('${d.key}')" style="padding:6px 10px;font-size:var(--fs-xs)">🎲</button>
      </div>`;
    }).join('');
  }
  // Allies
  const ac = document.getElementById('band-allies');
  const cnt = document.getElementById('band-ally-count');
  if (cnt) cnt.textContent = `(${char.band.allies.length})`;
  if (ac) {
    if (!char.band.allies.length) {
      ac.innerHTML = emptyState('No allies yet. Tap “Roll 6 Starting Allies” to begin your Band.', 'users', { label: 'Roll 6 Starting Allies', fn: 'addStartingBand()' });
    } else {
      const injOpts = ['', ...INJURY_ORDER, 'lingering'];
      const fatOpts = ['', ...FATIGUE_ORDER];
      const roster = char.mission.roster || [];
      ac.innerHTML = char.band.allies.map(a => {
        const serious = a.outOfAction || INJURY_SERIOUS.includes(a.injury) || FATIGUE_SERIOUS.includes(a.fatigue);
        const border = a.outOfAction ? 'var(--btn-alert-bg)' : (serious ? 'var(--warn-orange)' : 'var(--border)');
        const injSel = injOpts.map(o => `<option value="${o}"${o === a.injury ? ' selected' : ''}>${o ? o : 'no injury'}</option>`).join('');
        const fatSel = fatOpts.map(o => `<option value="${o}"${o === a.fatigue ? ' selected' : ''}>${o ? o : 'no fatigue'}</option>`).join('');
        const onMission = !roster.length || roster.includes(a.id);
        const kg = a.kinglyGift;
        const kgLine = kg
          ? `<div style="font-size:var(--fs-xs);margin-top:2px;background:var(--gold-soft);border-radius:var(--r-sm);padding:3px 6px"><strong style="color:var(--gold)">👑 Kingly Gift:</strong> ${escapeHtml(kg.name)} <span style="color:var(--text-muted)">— 2nd Gift (+1d) &amp; ward: re-roll one 👁 when it aids a roll</span> <span onclick="removeKinglyGift('${a.id}')" style="cursor:pointer;color:var(--red);font-weight:700;float:right">×</span></div>`
          : '';
        const kgBtn = (a.hardened && !kg) ? `<button onclick="giveKinglyGift('${a.id}')" style="font-size:var(--fs-xs);background:var(--gold-soft);border:1px solid var(--gold);color:var(--ink);border-radius:var(--r-sm);padding:3px 8px;cursor:pointer">👑 Kingly Gift</button>` : '';
        const sil = typeof cultureSilhouette === 'function' ? cultureSilhouette(a.hardened ? 'Dwarves of Nogrod & Belegost' : "Dwarves of Durin's Folk").replace('class="silhouette"', 'class="silhouette ally-sil"') : '';
        return `<div class="ally-card" style="border:1.5px solid ${border};border-radius:var(--r-sm);padding:8px;margin-bottom:8px;${a.outOfAction ? 'opacity:0.6' : ''}${!onMission ? ';opacity:0.5' : ''}">${sil}
          <div style="display:flex;align-items:center;gap:6px">
            <input value="${escapeHtml(a.name)}" onchange="setAllyField('${a.id}','name',this.value)" style="flex:1;font-weight:700;border:none;background:transparent;color:var(--ink);font-size:var(--fs-md)">
            ${a.hardened ? '<span style="background:var(--gold);color:white;font-size:var(--fs-xs);font-weight:700;padding:1px 6px;border-radius:var(--r-sm)">HARDENED</span>' : ''}
            <button onclick="removeAlly('${a.id}')" style="background:none;border:none;color:var(--red);font-size:var(--fs-md);cursor:pointer">×</button>
          </div>
          <div style="font-size:var(--fs-xs);margin-top:2px"><strong style="color:var(--gold)">Gift:</strong> ${escapeHtml(a.gift)} <span style="color:var(--text-muted)">— ${escapeHtml(a.giftDesc || '')}</span>${a.giftWasted ? ' <span style="background:var(--btn-warn-bg);color:white;font-size:var(--fs-xs);font-weight:700;padding:1px 5px;border-radius:var(--r-sm);cursor:pointer" onclick="setAllyField(\'' + a.id + '\',\'giftWasted\',false)">WASTED ✕</span>' : ''}</div>
          <div style="font-size:var(--fs-xs)"><strong style="color:var(--red-dark)">Quirk:</strong> <span style="color:var(--text-muted)">${escapeHtml(a.quirk)}</span></div>
          ${kgLine}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center">
            <select onchange="setAllyField('${a.id}','injury',this.value)" style="font-size:var(--fs-xs);padding:3px 4px">${injSel}</select>
            <select onchange="setAllyField('${a.id}','fatigue',this.value)" style="font-size:var(--fs-xs);padding:3px 4px">${fatSel}</select>
            <label style="font-size:var(--fs-xs);display:flex;align-items:center;gap:3px"><input type="checkbox"${onMission ? ' checked' : ''} onchange="setAllyOnMission('${a.id}',this.checked)" style="width:auto">On mission</label>
            <label style="font-size:var(--fs-xs);display:flex;align-items:center;gap:3px"><input type="checkbox"${a.hardened ? ' checked' : ''} onchange="setAllyField('${a.id}','hardened',this.checked)" style="width:auto">Hardened</label>
            <label style="font-size:var(--fs-xs);display:flex;align-items:center;gap:3px"><input type="checkbox"${a.outOfAction ? ' checked' : ''} onchange="setAllyField('${a.id}','outOfAction',this.checked)" style="width:auto">Out of action</label>
            ${kgBtn}
          </div>
        </div>`;
      }).join('');
    }
  }
}

/** The Journey Event a Feat die picks (Core Rules; Strider Mode splits 4–10 differently). Shared by
    the hero's own journey and the table journey (src/11-table.js). */
function journeyEventFor(r, solo) {
  let event;
  const f = r.featValue;
  if (r.featSpecial === 'eye') {
    event = { key: 'terrible', name: 'Terrible Misfortune 👁', fatigue: 3, effect: 'If the skill roll fails: target is <strong>Wounded</strong>' };
  } else if (r.featSpecial === 'rune') {
    event = { key: 'joyful', name: 'Joyful Sight ᚱ', fatigue: 0, effect: 'If the skill roll succeeds: every hero recovers <strong>+1 Hope</strong>' };
  } else if (f === 1) {
    event = { key: 'despair', name: 'Despair', fatigue: 2, effect: 'If the skill roll fails: <strong>every hero present</strong> gains +1 Shadow (Dread)' };
  } else if (f >= 2 && f <= 3) {
    event = { key: 'ill', name: 'Ill Choices', fatigue: 2, effect: 'If the skill roll fails: <strong>target</strong> gains +1 Shadow (Dread)' };
  } else if (solo ? (f >= 4 && f <= 7) : (f >= 4 && f <= 9)) {
    event = { key: 'mishap', name: 'Mishap', fatigue: 2, effect: 'If the skill roll fails: +1 day to journey length, target gains +1 additional Fatigue' };
  } else if (solo && f >= 8 && f <= 9) {
    event = { key: 'shortcut', name: 'Short Cut', fatigue: 1, effect: 'If the skill roll succeeds: −1 day to journey' };
  } else if (solo && f === 10) {
    event = { key: 'chance', name: 'Chance-meeting', fatigue: 1, effect: 'If the skill roll succeeds: no Fatigue, favourable encounter' };
  } else if (!solo && f === 10) {
    event = { key: 'shortcut', name: 'Short Cut / Chance-meeting', fatigue: 1, effect: 'If the skill roll succeeds: −1 day to journey OR a favourable encounter — your choice' };
  } else {
    event = { key: 'unknown', name: 'Event ('+f+')', fatigue: 1, effect: 'GM adjudicates' };
  }
  return event;
}

/* ---------- Journey events, told plainly ----------
   An event used to be one run-on string: name, Feat die, land, roll, Fatigue, the rule text,
   the sub-table entry, its die, its skill, the chamber, and "▶ Roll X" — all in one paragraph,
   on Play and on the Journey log alike. Events now carry their parts (`e.ev`, `e.res`) and both
   surfaces draw them through ONE renderer, so they read the same everywhere (GOTCHA 24). */
function _eventStakes(effectHtml, solo) {
  let t = String(effectHtml || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  if (solo) t = t.replace(/\btarget is\b/g, 'you are').replace(/\btarget gains\b/g, 'you gain')
                 .replace(/\bevery hero present gains\b/g, 'you gain').replace(/\bevery hero (recovers|regains)\b/g, 'you $1')
                 .replace(/\beveryone regains\b/g, 'you regain').replace(/\byou (recovers|regains)\b/g, (m, v) => 'you ' + v.slice(0, -1));
  const out = { fail: '', ok: '' };
  t.split(/(?=If (?:the (?:skill )?roll|it) (?:fails|succeeds):)|(?=Either way)/).forEach(part => {
    const m = part.match(/^If (?:the (?:skill )?roll|it) (fails|succeeds):\s*(.*)$/);
    if (!m) return;
    // "gain +2 Shadow" / "you gain +1 Shadow" → "+2 Shadow": the label already says who.
    const txt = m[2].replace(/\.\s*$/, '').replace(/^(?:you |target )?gains?\s+(?=[+−-]?\d)/i, '').trim();
    if (m[1] === 'fails') out.fail = txt; else out.ok = txt;
  });
  return out;
}
function _sentence(s) { s = String(s || '').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/[.\s]*$/, '.') : ''; }
/** One Journey Event as a small card: what it is, what you see, what is at stake, what to roll. */
function journeyEventCard(e) {
  const v = e && e.ev;
  if (!v) return `<div class="jev-legacy">${e && e.text || ''}</div>`;
  const chips = [];
  if (v.noteworthy) chips.push('<span class="jev-chip warn">Noteworthy encounter — play it out as a scene</span>');
  else if (v.skill) chips.push(`<span class="jev-chip">Roll ${escapeHtml(v.skill)}${v.hard ? ' (−1d, rough ground)' : v.hard === null ? ' (−1d if rough ground)' : ''}${v.road ? ' (+1d, on the road)' : v.road === null ? ' (+1d if on the road)' : ''}</span>`);
  if (v.fatigue) chips.push(`<span class="jev-chip">+${v.fatigue} Travel Fatigue</span>`);
  const st = v.stakes || {};
  return `<div class="jev${v.peril ? ' peril' : ''}">
    <div class="jev-name">${v.peril ? '<span class="jev-tag">Perilous area</span><span class="sr-only">: </span> ' : ''}${escapeHtml(v.name)}</div>
    ${v.detail ? `<div class="jev-what">${escapeHtml(_sentence(v.detail))}</div>` : ''}
    ${chips.length ? `<div class="jev-chips">${chips.join('')}</div>` : ''}
    ${v.noteworthy ? '<div class="jev-scene">No single roll decides this. Meet it as a scene: fight, talk, or overcome it — choose below.</div>'
      : (st.fail || st.ok) ? `<ul class="jev-stakes">${st.ok ? `<li class="ok"><b>If it goes well</b><span>${escapeHtml(_sentence(st.ok))}</span></li>` : ''}${st.fail ? `<li class="bad"><b>If it fails</b><span>${escapeHtml(_sentence(st.fail))}</span></li>` : ''}</ul>` : ''}
    ${v.chamber ? `<div class="jev-find"><b>Then</b> ${escapeHtml(chamberLine(v.chamber))}${v.chamber.chal && !/^None|hope/i.test(v.chamber.chal) ? ' <span class="jev-chip">You meet it next</span>' : ''}</div>` : ''}
  </div>`;
}
/** A Moria chamber as one sentence: "You come to an ancient storeroom, goblin-gnawed. It will test your Battle." */
function chamberLine(c) {
  const lc = w => String(w || '').replace(/^\w/, m => m.toLowerCase());
  const appr = /^Elven$/.test(c.appr) ? c.appr : lc(c.appr);
  const plural = /[^s]s$/i.test(String(c.type || ''));   // "Stairs": no article ("an austere stairs")
  const art = plural ? '' : /^[aeiou]/i.test(appr) ? 'an' : 'a';
  const chal = String(c.chal || '');
  const held = /held by foes/i.test(String(c.cond || ''));
  const test = /^Combat$/i.test(chal) ? 'It means a fight.'
    : held ? (/^None/i.test(chal) ? 'It means a fight.'
      : /hope/i.test(chal) ? 'It means a fight — and past the foes, a token of hope.'
      : `It means a fight — and past the foes, it will test your ${chal}.`)
    : /^None/i.test(chal) ? `Nothing here tests you${/\((.*)\)/.test(chal) ? ' — ' + lc(chal.match(/\((.*)\)/)[1]) : ''}.`
    : /hope/i.test(chal) ? 'Something here lifts your heart — a token of hope.'
    : `It will test your ${chal}.`;
  // The whole room type in lower case: "guard Post or Armoury" read like a typo.
  return `You come to ${art ? art + ' ' : ''}${appr} ${String(c.type || '').toLowerCase()}, ${lc(c.cond)}. ${test}`;
}
/** The same event as one plain line, for the Chronicle. */
function journeyEventPlain(e) {
  const v = e && e.ev; if (!v) return _playPlainText(e && e.text || '');
  const bits = [v.name + (v.detail ? ' — ' + String(v.detail).replace(/\.$/, '') : '') + '.'];
  if (v.chamber) bits.push(chamberLine(v.chamber));
  if (v.skill && !v.noteworthy) bits.push(`Roll ${v.skill}.`);
  if (v.fatigue) bits.push(`+${v.fatigue} Travel Fatigue.`);
  return (v.peril ? 'Perilous area: ' : '') + bits.join(' ');
}
/** "+1 Shadow (0 → 1), and the Eye stirs (👁 2)" → "+1 Shadow, and the Eye stirs". The running
    totals are on the vitals bar already; in a sentence they are noise. */
function _tidyApplied(s) {
  return String(s || '').replace(/<[^>]+>/g, '').replace(/\s*\((?:[^()]*→[^()]*|👁\s*\d+)\)/g, '').replace(/\s+/g, ' ').trim();
}
/** A roll's result as the dice pill the feeds share: "(Craft roll 8 vs 15 — failure.)" */
function _pillText(skill, total, tn, ok) {
  return `(${skill} roll ${total === null || total === undefined ? 'Rune' : total} vs ${tn} — ${ok ? 'success' : 'failure'}.)`;
}
/** A Marching Test as one line: the pill, then how far and how long. */
function journeyMarchLine(e) {
  const v = e.march;
  const pill = v.total === undefined ? '<span class="jev-chip">Guide’s roll</span>' : rollPillHtml('Travel', v.total, v.tn, v.ok);
  return `<div class="jev-res">${pill} <span>${v.ok ? 'Good going' : 'Hard going'}: ${v.hexes} stretch${v.hexes === 1 ? '' : 'es'} in ${v.days} day${v.days === 1 ? '' : 's'}.${v.forced ? ` Forced march: +${v.days} Travel Fatigue.` : ''}${v.peril ? ` <strong>You enter ${escapeHtml(v.peril.area)}, a perilous area — ${v.peril.v} event${v.peril.v === 1 ? '' : 's'} to face before you go on.</strong>` : ''}</span></div>`;
}
/** Arriving, as one line: the arrival roll and the Fatigue that stays with you. */
function journeyArriveLine(e) {
  const v = e.arr;
  return `<div class="jev-res"><strong>Arrived at ${escapeHtml(v.place)}.</strong> ${rollPillHtml('Travel', v.roll.total, v.roll.tn, v.roll.ok)} <span>${v.left ? `${v.left} Fatigue stays with you (now ${v.after}) — each night somewhere sheltered and safe clears 1.` : 'You shake off the road’s weariness.'}</span></div>`;
}
/** Any journey log entry, drawn by the renderer that fits it. */
function journeyLogEntry(e) {
  return e.ev ? journeyEventCard(e) : e.res ? journeyRollLine(e) : e.march ? journeyMarchLine(e) : e.arr ? journeyArriveLine(e) : `<div class="jev-legacy">${e.text}</div>`;
}
/** One event roll's result as a line: the pill, then what came of it. */
function journeyRollLine(e) {
  const v = e && e.res; if (!v) return `<div class="jev-legacy">${e && e.text || ''}</div>`;
  const what = v.applied ? _sentence(_tidyApplied(v.applied)) : (v.ok ? '' : (v.noPenalty ? 'You simply miss the benefit; nothing worse happens.' : ''));
  if (v.skipped) return `<div class="jev-res"><span>You let it happen without a roll. ${escapeHtml(what)}</span></div>`;
  return `<div class="jev-res">${_rollPills(_pillText(v.skill, v.total, v.tn, v.ok))} <span>${v.ok ? 'You manage it.' : 'It goes against you.'} ${escapeHtml(what)}</span></div>`;
}

function resolveJourneyEvent(isPeril) {
  const j = char.journey;
  if (isPeril) {
    if ((parseInt(j.perilEventsRemaining) || 0) <= 0) { alert('No peril events remaining.'); return; }
  } else {
    if (j.nextEventHex === null || j.nextEventHex === undefined) return requireStep('No event is due yet — events are scheduled by marching.<br><br>Tap <strong>🚶 Marching Test</strong> in the Journey in Progress card first.', 'journey', 'journey-active-card', '⚠️ Nothing to resolve');
    if (j.currentHex < j.nextEventHex) { alert(`Not yet. The next event comes at stretch ${j.nextEventHex}; you are at stretch ${j.currentHex || 0}. Make a Marching Test to travel on.`); return; }
  }

  const solo = isSolo();
  const moria = isMoria();

  // Step 1: target role (CORE ONLY). In solo play the lone hero has no roles — the
  // skill to roll comes straight from the Event Detail sub-table, so we skip this roll.
  let targetRole = null, targetSkill = null, roleKey = null;
  if (!solo) {
    const tgt = Math.floor(Math.random() * 6) + 1;
    if (tgt <= 2) { targetRole = 'Scout'; targetSkill = 'Explore'; roleKey = 'scout'; }
    else if (tgt <= 4) { targetRole = 'Look-out'; targetSkill = 'Awareness'; roleKey = 'lookout'; }
    else { targetRole = 'Hunter'; targetSkill = 'Hunting'; roleKey = 'hunter'; }
  }

  // Step 2: event Feat die, region-modified. With a map route the land is the hex the event
  // strikes in, so the danger rises as the road goes deeper (journeyRegionNow, src/10-map.js).
  const region = (!moria && typeof journeyRegionNow === 'function') ? journeyRegionNow(j, isPeril ? j.currentHex : (j.nextEventHex || j.currentHex)) : j.region;
  let featFav = 'normal';
  if (moria) {
    // Moria is a Dark Land → Ill-Favoured, unless a foothold makes this leg a Border region.
    featFav = (j.region === 'Border') ? 'normal' : 'ill';
  } else if (region === 'Free' || region === 'Border') featFav = 'fav';
  else if (region === 'Shadow' || region === 'Dark') featFav = 'ill';
  // The EVENT feat die is the table's own die, not a roll the hero made — an Eye here selects
  // "Terrible Misfortune", it is not the player drawing the Eye's attention.
  _suspendInlineEye(true);
  const r = _doInlineRoll(0, featFav, null);
  _suspendInlineEye(false);

  // Ponder Storied & Figured Maps undertaking: +1 to Feat result on Journey Events (Core Rules p.121).
  // Eye → 1 (Despair); 10 → still 10 (cap); Rune stays Rune.
  let ponderApplied = false;
  if (char.activeFPBonuses && char.activeFPBonuses.ponderMaps && r.featSpecial !== 'rune') {
    if (r.featSpecial === 'eye') {
      r.featValue = 1;
      r.featSpecial = null;
      r.featLabel = '👁→1';
    } else if (r.featValue < 10) {
      r.featValue += 1;
      r.featLabel = '+1→' + r.featValue;
    }
    ponderApplied = true;
  }

  // Step 3: map Feat → event.
  let event;
  const f = r.featValue;
  if (moria) {
    // Moria solo journey events table (👁 Deadly Dark / 1-2 Long Dark / 3-5 Watchful Eyes /
    // 6-9 Branching Stairs / 10 Right Way / ᚱ Dread & Wonder).
    event = mapMoriaEvent(r);
  } else {
    event = journeyEventFor(r, solo);
  }

  // Solo: roll the Event Detail sub-table to envision the specific event.
  const detailTable = moria ? MORIA_EVENT_DETAILS : SOLO_EVENT_DETAILS;
  let detailLine = '', detailRec = null, chamberRec = null;
  if (solo && detailTable[event.key]) {
    const die = Math.floor(Math.random() * 6) + 1;
    const detail = detailTable[event.key][die - 1];
    detailRec = detail;
    // Override targetSkill if the sub-table specifies a different one
    if (detail.skill && detail.skill !== 'Noteworthy') {
      targetSkill = detail.skill;
    }
    const noteworthyTag = detail.outcome === 'Noteworthy Encounter'
      ? `<br><span style="background:var(--btn-alert-bg);color:white;padding:1px 6px;border-radius:var(--r-sm);font-size:var(--fs-xs);font-weight:700">⭐ NOTEWORTHY ENCOUNTER</span> resolve as an extended scene (multiple rolls, possibly combat / council / endeavour). Award XP as a milestone afterwards.`
      : `<br><small style="color:var(--text-muted)">Sub-event roll: ${die} · Skill: ${detail.skill || targetSkill}</small>`;
    detailLine = `<br><em>${escapeHtml(detail.event)}</em> — <small>${escapeHtml(detail.outcome)}</small>${noteworthyTag}`;
  }
  // Branching Stairs (Moria): always roll the Random Chamber Generator.
  if (moria && event.key === 'branchingStairs') {
    const c = genChamber();
    chamberRec = c;
    detailLine += `<br><span style="color:var(--gold)">⛏️ Chamber: <strong>${c.appr} ${c.type}</strong> — ${c.cond} · Challenge: ${c.chal}</span>`;
  }

  j.travelFatigue += event.fatigue;

  const evHex = isPeril ? j.currentHex : j.nextEventHex;
  const evHard = journeyHexHard(j, evHex);
  const evRoad = journeyHexRoad(j);
  const terrainHint = evHard ? ' (rough ground: −1d)' : '';
  let playerHint, rollClause;
  if (solo) {
    // Strider Mode: the skill comes from the Event Detail table. No roles.
    if (targetSkill) {
      playerHint = `<br><strong style="color:var(--red-dark)">▶ Roll ${targetSkill}${terrainHint}.</strong>`;
      rollClause = `Roll: ${targetSkill}.`;
    } else {
      playerHint = '';  // Noteworthy Encounter — the badge already explains; no single skill roll
      rollClause = '';
    }
  } else {
    const playerCovers = !!(j.roles && j.roles[roleKey]);
    playerHint = playerCovers
      ? `<br><strong style="color:var(--red-dark)">▶ You cover ${targetRole}: roll ${targetSkill}${terrainHint}.</strong>`
      : `<br><small style="color:var(--text-muted)">Target: ${targetRole} (rolled by another player)</small>`;
    rollClause = `Target: ${targetRole} → ${targetSkill} roll.`;
  }
  const featSym = r.featSpecial === 'eye' ? '👁' : (r.featSpecial === 'rune' ? 'ᚱ' : r.featValue);

  const ponderTag = ponderApplied ? ' 🗺️ Ponder Maps +1' : '';
  // Append the detail line if we rolled one (Strider Mode)
  const detailSuffix = detailLine || '';
  const perilPrefix = isPeril ? '⚠️ <strong>[Peril]</strong> ' : '';
  const noteworthy = !!(detailRec && detailRec.outcome === 'Noteworthy Encounter');
  j.events.push({
    day: j.daysElapsed,
    hex: isPeril ? j.currentHex : j.nextEventHex,
    ev: { name: String(event.name).replace(/\s*[👁ᚱ]\s*$/u, ''), key: event.key, peril: !!isPeril, fatigue: event.fatigue,
          skill: noteworthy ? null : (targetSkill || null), hard: evHard, road: evRoad, noteworthy,
          detail: detailRec ? (noteworthy ? detailRec.event : `${detailRec.event} — ${detailRec.outcome}`) : '',
          chamber: chamberRec ? { appr: chamberRec.appr, type: chamberRec.type, cond: chamberRec.cond, chal: chamberRec.chal } : null,
          stakes: _eventStakes(event.effect, solo), feat: featSym, land: region },
    text: `${perilPrefix}🎲 <strong>${event.name}</strong> (Feat ${featSym}${ponderTag}, ${region} Land). ${rollClause} <strong>+${event.fatigue} Travel Fatigue</strong>. <em>${event.effect}</em>${detailSuffix}${playerHint}`
  });
  if (isPeril) {
    j.perilEventsRemaining = Math.max(0, (parseInt(j.perilEventsRemaining) || 0) - 1);
    if (!j.perilEventsRemaining) j.inPeril = null;   // faced in full: the road goes on
  } else {
    j.nextEventHex = null;
  }
  // The event has just told the player to roll something. Arm the control that does it —
  // every other subsystem in the app (Council, Endeavour, Battle, Encounter) rolls its own
  // skill in place, and the journey log was the one place that asked and then offered nothing.
  const mine = solo || !!(j.roles && j.roles[roleKey]);
  j.pendingEventRoll = (targetSkill && mine && !noteworthy)
    ? { skill: targetSkill, eventKey: event.key, eventName: event.name, hard: evHard, road: evRoad }
    : null;
  // A Noteworthy Encounter is played out as a scene — fight, council or endeavour. It used to arm
  // nothing and print the parent event's "If it fails", with no roll anywhere to fail.
  j.pendingScene = (noteworthy && mine) ? { name: String(event.name).replace(/\s*[👁ᚱ]\s*$/u, ''), detail: detailRec.event } : null;
  // Branching Stairs: "Either way, roll the Random Chamber Generator" — the passage leads to a
  // chamber, and that chamber is the next thing met on the road (after the event's own roll).
  // It used to be printed as "Further on" and then forgotten; ▶ Play now offers it before
  // "Travel onward", with the same choices as a chamber at the destination.
  j.pendingChamber = chamberRec ? _newChamber(chamberRec, 'road') : null;
  saveCharacter();
  renderJourney();
  // ▶ Play writes its own line for the event (journeyEventPlain): one line, not two (playtest 6, L4).
  if (typeof journalAuto === 'function' && !window._playTellsEvent) journalAuto('ojc', 'oracle', `${isPeril ? '[Peril] ' : ''}Journey event — ${event.name}${event.effect ? ' (' + event.effect.replace(/<[^>]+>/g, '') + ')' : ''}`);
}

async function arriveAtDestination() {
  const j = char.journey;
  if (!j || !j.active) return;
  // The road is walked, not skipped: a perilous area holds the Company until its events are faced
  // (Core Rules, Perilous Areas), and the hexes still ahead cost their days. ▶ Play and the Marching
  // Test already refused both; this button used to arrive from anywhere (playtest 7, H1).
  if (journeyPerilHolds(j)) {
    alertStyled(`You are in <strong>${escapeHtml(j.inPeril || 'a perilous area')}</strong>. Before you can leave it, face its events: <strong>${parseInt(j.perilEventsRemaining) || 0} left</strong>.`, 'Not yet');
    return false;
  }
  const left = (parseInt(j.totalHexes) || 0) - (parseInt(j.currentHex) || 0);
  if (left <= 0 && (parseInt(j.perilEventsRemaining) || 0) > 0) {
    alertStyled(`${escapeHtml(j.destination || 'The place you are going')} is perilous: face its events before you arrive (<strong>${parseInt(j.perilEventsRemaining)} left</strong>, the <strong>Resolve Peril Event</strong> button).`, 'Not yet');
    return false;
  }
  if (left > 0) {
    alertStyled(`<strong>${left} ${left === 1 ? 'stretch' : 'stretches'}</strong> of road are still ahead of you. Make a Marching Test for each stretch until you reach ${escapeHtml(j.destination || 'the end of the road')}. To give up the road instead, use <strong>Abandon this journey</strong>.`, 'Not there yet');
    return false;
  }
  if (!await confirmStyled('Arrive at destination?<br><br>This applies end-of-journey Fatigue reduction (mount Vigour + your TRAVEL roll), adds lingering Fatigue to your regular Fatigue counter, then closes the journey.', '🏁 Arrive', {yes:'We have arrived', no:'Not yet'})) return;

  let totalFat = j.travelFatigue;
  const lines = [`Travel Fatigue accumulated: <strong>${totalFat}</strong>.`];

  if (j.mounted && j.mountVigour > 0) {
    const reduction = Math.min(totalFat, j.mountVigour);
    totalFat -= reduction;
    lines.push(`Mount Vigour ${j.mountVigour}: −${reduction} → ${totalFat}.`);
  }

  // Arrival TRAVEL roll
  const s = char.skills['Travel'] || { rating: 0, favoured: false };
  const tn = parseInt(char.hrtTN) || 14;
  const fav = s.favoured ? 'fav' : 'normal';
  await storyHope('Travel');   // asked like every other story roll (playtest 6, L1)
  const r = _doInlineRoll(_heroSkill('Travel').rating, fav, tn, 'Travel · Arrival');
  let success = r.outcome.startsWith('SUCCESS');
  if (heroIsMiserable() && r.featSpecial === 'eye') success = false;
  if (success) {
    const reduce = 1 + r.icons;
    const applied = Math.min(totalFat, reduce);
    totalFat -= applied;
    lines.push(`Arrival TRAVEL roll: <strong>${outcomeWords(r.outcome)}</strong> (Feat ${r.featLabel}, ${r.icons} ✦, total ${r.total ?? '★'} vs Heart TN ${tn}) → −${applied} → ${totalFat}.`);
  } else {
    lines.push(`Arrival TRAVEL roll: <strong>${outcomeWords(r.outcome)}</strong> (Feat ${r.featLabel}, total ${r.total ?? '✗'} vs Heart TN ${tn}) → no reduction.`);
  }

  // Lingering Fatigue → add to regular Fatigue (clears 1/Prolonged Rest in Safe Haven)
  const before = parseInt(char.fatigue) || 0;
  char.fatigue = before + totalFat;
  lines.push(`Lingering <strong>${totalFat}</strong> Fatigue added to character Fatigue (${before} → ${char.fatigue}). Clears at 1 per night somewhere sheltered and safe, and all of it in a Fellowship Phase.`);

  j.events.push({
    day: j.daysElapsed,
    hex: j.totalHexes,
    arr: { place: j.destination || 'the destination', travel: j.travelFatigue, left: totalFat, before, after: char.fatigue,
           roll: { total: r.total, tn, ok: success } },
    text: `🏁 <strong>Arrived at ${j.destination || 'destination'}!</strong><br>${lines.join('<br>')}`
  });
  j.active = false;
  // ▶ Play follows an arrival made here: the road there ends at the place; the road home ends home.
  if (char.saga && char.saga.started && !char.saga.ended) {
    if (char.saga.step === 'journey') offerMilestone('Complete a meaningful journey', 'Reach or reveal a significant location');
    else if (char.saga.step === 'home' && char.patron && char.saga.errandDone !== false) offerMilestone('Complete a patron\'s mission', null);
    if (char.saga.step === 'journey') char.saga.step = 'location';
    else if (char.saga.step === 'home') { char.saga.step = 'fellowship'; char.saga.fpTaken = false; }
  }
  // The Chronicle clock already moved day by day on the road (advanceDays) — adding the whole
  // journey again here counted every day twice.
  saveCharacter();
  renderJourney();
  renderConditionWarnings();
  setText('fat-v', char.fatigue);
  if (typeof journalAuto === 'function') journalAuto('ojc', 'milestone', `Arrived at ${j.destination || 'the destination'} after ${j.daysElapsed || '?'} days (from ${j.origin || '?'}).`);
  if (typeof logTimeline === 'function') logTimeline('journey', `Journey: ${j.origin || 'home'} → ${j.destination || 'the destination'}, ${j.daysElapsed || '?'} days, ${j.totalHexes || '?'} stretches.`);
  // A short recap — the arithmetic (Feat, ✦, TN, Vigour, before → after) is in the Journey log.
  const recap = `You reach ${j.destination || 'the destination'}. Your arrival Travel roll: ${r.total ?? 'a Gandalf rune'} against ${tn} — ${success ? 'success' : 'failure'}.\n` +
    (totalFat ? `${totalFat} Fatigue stays with you (now ${char.fatigue}).` : 'You shake off the road’s weariness.');
  // In solo play, offer to open a fresh "at the landmark" scene in the Chronicle (montage → play hand-off).
  const dest = j.destination || 'the destination';
  if (isSolo() && await confirmStyled(escapeHtml(recap).replace(/\n/g, '<br>') + `<br><br>Start a Chronicle scene at <strong>${escapeHtml(dest)}</strong>?`, '🏁 Arrived', {yes:'Open a scene', no:'Not now'})) {
    const sc = { id: genCharId(), title: `At ${dest}`, date: { ...journal.clock }, ts: nowStamp(), state: captureState(), adv: _curAdv() };
    journal.scenes.push(sc);
    journal.activeSceneId = sc.id;
    saveJournal();
    document.querySelector('.tab[data-tab="chronicle"]')?.click();
    renderChronicle();
    const ta = document.getElementById('ch-compose'); if (ta) ta.focus();
  } else {
    alert(recap);
  }
}

function refreshRetiredPill() {
  const pill = document.getElementById('retired-pill');
  if (!pill) return;
  if (char.retired) {
    pill.style.display = 'inline-block';
    pill.textContent = 'RETIRED';
    pill.title = char.retiredReason || 'Hero retired from play';
  } else {
    pill.style.display = 'none';
  }
}

async function takeShortRest() {
  const str = parseInt(char.strRating) || 1;
  const cur = parseInt(char.endCur) || 0;
  const max = parseInt(char.endMax) || 0;
  if (cur >= max) { alert('Endurance already at maximum.'); return; }
  if (char.wounded) {
    alert('☀️ Short Rest while Wounded: no Endurance recovered.');
    return;
  }
  // Frequency: one Short Rest per day (Core Rules p.71). Allow an explicit override.
  if (char.shortRestUsedToday) {
    if (!await confirmStyled(`You have already taken a Short Rest on Day ${char.dayCount || 1}.<br><br>The rules allow one Short Rest per day. Take another anyway?`, '☀️ Already Rested Today', {yes:'Rest again anyway', no:'Don’t rest'})) return;
  }
  const recovered = Math.min(str, max - cur);
  // Reversible, so it just happens — with Undo — instead of asking first.
  if (typeof snapshot === 'function') snapshot();
  char.endCur = cur + recovered;
  char.shortRestUsedToday = true;
  saveCharacter();
  render();
  showToast(`Short rest: +${recovered} Endurance (${cur} → ${cur + recovered}).`, { label: 'Undo', fn: () => undoLast() });
}

async function takeProlongedRest(opts) {
  opts = opts || {};
  if (typeof heroDying === 'function' && heroDying()) { alert('No rest saves a Dying hero. ' + dyingLine()); return; }
  const str = parseInt(char.strRating) || 1;
  const cur = parseInt(char.endCur) || 0;
  const max = parseInt(char.endMax) || 0;
  const hopeCur = parseInt(char.hopeCur) || 0;
  const hopeMax = parseInt(char.hopeMax) || 0;
  const fat = parseInt(char.fatigue) || 0;

  const endRecover = char.wounded ? Math.min(str, max - cur) : (max - cur);
  const hopeRecover = (hopeCur === 0 && hopeMax > 0) ? 1 : 0;
  const wouldClearFatigue = fat > 0;

  // Ask Safe Haven question only if there's Fatigue to clear
  let inSafeHaven = false;
  if (typeof opts.safeHaven === 'boolean') {
    // The caller knows where the hero is (▶ Play: at home, or camped on the road). Lingering
    // Fatigue only lifts in a Safe Haven — a night in the wild must not clear it.
    inSafeHaven = opts.safeHaven;
  } else if (wouldClearFatigue) {
    inSafeHaven = await confirmStyled(`🌙 Prolonged Rest (a night's sleep)\n\nEndurance recovery: +${endRecover}\n${hopeRecover ? 'Hope recovery: +1 (you were at 0)\n' : ''}\nYou have ${fat} Fatigue. A night in a sheltered, safe place off the road — an inn, a hut, a friendly village, a Safe Haven — lifts 1. Camping in the wild or sleeping rough lifts none. Where are you sleeping?`, undefined, {yes:'Somewhere sheltered and safe', no:'Camped in the wild'});
  } else if (!opts.noConfirm) {
    if (!await confirmStyled(`🌙 Prolonged Rest (a night's sleep)\n\nEndurance recovery: +${endRecover}${char.wounded ? ' (Wounded: STRENGTH only)' : ' (full)'}\n${hopeRecover ? 'Hope recovery: +1 (you were at 0)' : ''}\n\nOne Prolonged Rest per day.`, undefined, {yes:'Sleep', no:'Not now'})) return;
  }

  char.endCur = Math.min(max, cur + endRecover);
  if (hopeRecover > 0) char.hopeCur = Math.min(hopeMax, hopeCur + hopeRecover);
  let fatigueRemoved = 0;
  if (inSafeHaven && fat > 0) {
    fatigueRemoved = 1;
    char.fatigue = fat - 1;
  }
  // A Prolonged Rest is the night's sleep that ends the day: advance the day-count,
  // clear the per-day Short-Rest flag, and tick a Wounded hero's injury days down by 1.
  char.dayCount = (parseInt(char.dayCount) || 1) + 1;
  char.shortRestUsedToday = false;
  // Advance the Chronicle clock by a day (the night passes) — through the calendar, so day 30
  // rolls into the next month (it used to read "31 Astron", "32 Astron"…).
  if (typeof advanceChronicleDay === 'function' && journal && journal.clock) advanceChronicleDay(1);
  _syncJourneySeason();
  // A night in camp is a day of the journey too: the road strip's "Day n" used to fall behind the calendar.
  if (char.journey && char.journey.active) char.journey.daysElapsed = (parseInt(char.journey.daysElapsed) || 0) + 1;
  let injuryTicked = 0;
  let moderateHealed = false;
  // A Moderate Injury's own printed text is "Uncheck Wounded in a few hours" — a night's sleep
  // is those hours, so do what the app said rather than leaving the player to find the checkbox.
  if (char.wounded && char.injuryKind === 'moderate') {
    char.wounded = false; char.injury = ''; char.injuryKind = ''; char.firstAidUsed = false; char.firstAidDone = false;
    moderateHealed = true;
  }
  if (char.wounded) char.injuryRested = true;      // a Grievous wound can now be cleared
  if (char.wounded && (parseInt(char.injuryDays) || 0) > 0) {
    const before = parseInt(char.injuryDays) || 0;
    char.injuryDays = before - 1;
    char.firstAidUsed = false;  // a new day — First Aid may be attempted again
    injuryTicked = 1;
  }
  saveCharacter();
  render();
  // Brief recap
  let recap = `🌙 Prolonged Rest applied. A new day dawns (Day ${char.dayCount}).\n\nEndurance: +${endRecover} → ${char.endCur} / ${max}`;
  if (hopeRecover > 0) recap += `\nHope: +${hopeRecover} → ${char.hopeCur} / ${hopeMax}`;
  if (fatigueRemoved > 0) recap += `\nFatigue: −${fatigueRemoved} (a sheltered rest) → ${char.fatigue}`;
  if (moderateHealed) recap += `\nThe Moderate Injury has closed — you are no longer Wounded.`;
  if (injuryTicked > 0) recap += `\nInjury: ${char.injuryDays + 1} → ${char.injuryDays} day(s) remaining` + (char.injuryDays === 0 ? ' — the wound has run its course; you may clear Wounded.' : '');
  if (opts.quiet) return {
    hope: hopeRecover > 0 ? `+${hopeRecover} → ${char.hopeCur}` : '', healed: moderateHealed,
    injury: injuryTicked > 0 ? `The wound: ${char.injuryDays} day${char.injuryDays === 1 ? '' : 's'} left.` : ''
  };
  alertStyled(recap, 'A night\'s rest');   // not awaited: callers that await the rest must not wait on the dialog (as with alert())
}

/* ---------- MAGICAL TREASURE ---------- */
const HOARD_TIERS = {
  lesser:     { sDice: 1, fDice: 2, label: 'Lesser (Solitary Troll, Goblin plunder, bandit hoard)' },
  greater:    { sDice: 2, fDice: 4, label: 'Greater (Old hoard, Dwarf-hoard)' },
  marvellous: { sDice: 3, fDice: 6, label: 'Marvellous (Ancient hoard, Dwarven city treasury, Dragon-hoard)' }
};

const GREED_SHADOW = {
  'Marvellous Artefact': 1,
  'Wondrous Item': 2,
  'Famous Weapon': 3,
  'Famous Armour': 3
};

// Curated Treasure Index — canonical Middle-earth magical items from The One Ring lore + Core Rules examples.
// Pre-fills the Add Magical Item modal when the player picks one. Loremaster can override anything.
const TREASURE_INDEX = [
  { name: 'Glamdring, Foe-Hammer',     type: 'Famous Weapon', craft: 'Elven, Beleriand',
    qualities: [{name:'Foe-Slaying', desc:'Bane: Orcs. Piercing Blow on Orcs → foe Protection roll Ill-favoured.'}, {name:'Cleaving', desc:'Kill a foe → immediately attack another engaged adversary.'}, {name:'Superior Fell', desc:'Elven: +4 Injury.'}],
    notes:'The sword of Turgon, found in a troll-hoard by Gandalf.' },
  { name: 'Orcrist, Goblin-Cleaver',   type: 'Famous Weapon', craft: 'Elven, Beleriand',
    qualities: [{name:'Foe-Slaying', desc:'Bane: Orcs. Piercing Blow on Orcs → foe Protection roll Ill-favoured.'}, {name:'Superior Fell', desc:'Elven: +4 Injury.'}],
    notes:'Brother-blade to Glamdring. Carried by Thorin Oakenshield.' },
  { name: 'Sting',                     type: 'Famous Weapon', craft: 'Elven, Beleriand',
    qualities: [{name:'Foe-Slaying', desc:'Bane: Spiders. Piercing Blow on Spiders → foe Protection roll Ill-favoured.'}, {name:'Keen', desc:'Piercing Blow on Feat 9-10.'}],
    notes:'Elven knife/short-sword. Glows blue when Orcs are near.' },
  { name: 'Andúril, Flame of the West', type: 'Famous Weapon', craft: 'Númenórean',
    qualities: [{name:'Superior Fell', desc:'Númenórean: +2 Injury (or +Valour vs Bane).'}, {name:'Foe-Slaying', desc:'Bane: Servants of the Enemy.'}, {name:'Cleaving', desc:'Kill a foe → immediately attack another engaged adversary.'}],
    notes:'Reforged from the shards of Narsil. The sword of Elendil and his heir.' },
  { name: 'Mithril Coat (Bilbo\'s)',   type: 'Famous Armour', craft: 'Dwarven, Khazad-dûm',
    qualities: [{name:'Ancient Cunning Make', desc:'Armour: −3 Load (or −Valour, min 0).'}, {name:'Superior Cunning Make', desc:'Armour: PROTECTION roll +3 (or Valour).'}],
    notes:'A mail-shirt of mithril rings. Light as a feather, hard as dragon-scale.' },
  { name: 'Helm of Hammerhand',        type: 'Famous Armour', craft: 'Dwarven, Erebor',
    qualities: [{name:'Reinforced', desc:'+1 Parry.'}, {name:'Cunning Make', desc:'−2 Load.'}],
    notes:'A great helm of the Kings under the Mountain.' },
  { name: 'Phial of Galadriel',        type: 'Marvellous Artefact', craft: 'Elven, Lórien',
    blessings: ['Awe'], notes:'A small crystal phial filled with the light of Eärendil\'s star. "In dark places, when all other lights go out."' },
  { name: 'The Arkenstone',            type: 'Marvellous Artefact', craft: 'Dwarven, Erebor',
    blessings: ['Awe'], notes:'The Heart of the Mountain. A great white gem that holds the light of the stars within itself.' },
  { name: 'Horn of Boromir',           type: 'Marvellous Artefact', craft: 'Númenórean',
    blessings: ['Awe'], notes:'A great horn of the wild ox of Araw, tipped with silver, that sounds defiance across hill and dale.' },
  { name: 'Elven Cloak',               type: 'Wondrous Item',    craft: 'Elven, Lórien',
    blessings: ['Stealth', 'Travel'], notes:'A grey cloak that shifts colour with the surroundings — granted by the Lady of the Wood.' },
  { name: 'Elven Rope',                type: 'Wondrous Item',    craft: 'Elven, Lórien',
    blessings: ['Athletics', 'Travel'], notes:'A slender silver rope, strong beyond measure and seemingly mindful of its owner.' },
  { name: 'Cram (Bardings)',           type: 'Marvellous Artefact', craft: 'Mannish',
    blessings: ['Travel'], notes:'A nourishing biscuit-cake baked in Dale for long journeys.' },
  { name: 'Black Arrow',               type: 'Marvellous Artefact', craft: 'Dwarven, Erebor',
    blessings: ['Hunting'], notes:'A great arrow that has slain a Dragon. Never lost; always recovered.' },
  { name: 'Horn of the Mark',          type: 'Marvellous Artefact', craft: 'Mannish',
    blessings: ['Enhearten'], notes:'A war-horn of the Rohirrim — when sounded, fills the heart of friends with courage and the foe with dread.' },
  { name: 'Drinking Horn of Thranduil', type: 'Marvellous Artefact', craft: 'Elven, Mirkwood',
    blessings: ['Courtesy'], notes:'A wine-horn of the Elvenking, set with silver and shaped like a slim hunting-horn.' }
];

// Curated catalog of Enchanted Rewards + ordinary Rewards that can appear on Famous Weapons/Armour
// (Core Rules pp.79, 163-167). Descriptions are condensed.
const ENCHANTED_REWARDS = [
  // Enchanted Rewards (magical, for Famous items)
  { name: 'Ancient Cunning Make',  enchanted: true,  desc: 'Armour/Helm/Shield: −3 Load (or −Valour, whichever is higher; min 0).' },
  { name: 'Superior Cunning Make', enchanted: true,  desc: 'Armour/Helm: PROTECTION roll adds 3 (or Valour, whichever is higher).' },
  { name: 'Cleaving',              enchanted: true,  desc: 'Close combat weapon: kill a foe → immediately attack another engaged adversary.' },
  { name: 'Flame of Hope',         enchanted: true,  desc: 'Dwarven close combat: hit target → Company (you included) recovers 1 Endurance +1/icon.' },
  { name: 'Foe-Slaying',           enchanted: true,  desc: 'Elven/Númenórean weapon with Bane: Piercing Blow on Bane creature → foe\'s Protection roll is Ill-favoured.' },
  { name: 'Superior Fell',         enchanted: true,  desc: 'Elven: +4 Injury. Númenórean: +2 Injury (or +Valour vs Bane).' },
  { name: 'Reflective',            enchanted: true,  desc: 'Shield: doubled Parry vs ranged attacks (always, not just first volley).' },
  // Ordinary Rewards (can also appear on Famous items)
  { name: 'Close-fitting',         enchanted: false, desc: 'Armour/Helm: +2 to Protection roll result (stacks).' },
  { name: 'Cunning Make',          enchanted: false, desc: 'Armour/Helm/Shield: −2 Load (min 0).' },
  { name: 'Fell',                  enchanted: false, desc: 'Weapon: +2 Injury rating.' },
  { name: 'Grievous',              enchanted: false, desc: 'Weapon: +1 Damage rating.' },
  { name: 'Keen',                  enchanted: false, desc: 'Weapon: Piercing Blow on Feat 9-10 (not just 10).' },
  { name: 'Reinforced',            enchanted: false, desc: 'Shield: +1 Parry.' }
];

let hoardState = null;  // { tier, tainted, partySize, results: [...] }
let pendingMagicalItem = null;  // for Add Magical Item modal

function openHoardRoller() {
  document.getElementById('hoard-roller-overlay').classList.add('show');
  document.getElementById('hoard-setup').style.display = 'block';
  document.getElementById('hoard-result').style.display = 'none';
  // Default the split to the party you actually have. The markup used to ship value="4", which
  // made the `|| (isSolo() ? 1 : 4)` fallback below unreachable — a lone hero silently took a
  // quarter share. The field stays editable either way.
  const ps = document.getElementById('hoard-party-size');
  if (ps && !ps.value) ps.value = (typeof isSolo === 'function' && isSolo()) ? 1 : 4;
  fpHoardSetupHint();
}

function fpHoardSetupHint() {
  const tierBtn = document.querySelector('#hoard-tier-pick .seg-btn.active');
  if (!tierBtn) {
    alertStyled('Choose a hoard size first — <strong>Lesser</strong>, <strong>Greater</strong> or <strong>Marvellous</strong> — using the buttons above. It sets how many dice are rolled for treasure and for magical finds.', '⚠️ Pick a hoard size');
    return;
  }
  const tier = HOARD_TIERS[tierBtn.dataset.val];
  document.getElementById('hoard-tier-hint').textContent = `${tier.label} · Treasure: roll ${tier.sDice} Success die${tier.sDice>1?'s':''} × party size · Magical: roll ${tier.fDice} Feat dice`;
}

function hoardClose() {
  document.getElementById('hoard-roller-overlay').classList.remove('show');
  hoardState = null;
}

function rollHoard() {
  const tierBtn = document.querySelector('#hoard-tier-pick .seg-btn.active');
  if (!tierBtn) return;
  const tierKey = tierBtn.dataset.val;
  const tier = HOARD_TIERS[tierKey];
  const partySize = parseInt(document.getElementById('hoard-party-size').value) || (isSolo() ? 1 : 4);
  const tainted = document.getElementById('hoard-tainted').checked;

  // Treasure dice
  let treasurePerHero = 0;
  const treasureRolls = [];
  for (let i = 0; i < tier.sDice; i++) {
    const v = Math.floor(Math.random() * 6) + 1;
    treasureRolls.push(v);
    treasurePerHero += v;
  }
  const totalTreasure = treasurePerHero * partySize;

  // Magical Treasure dice (Feat dice)
  const magicalTypes = [];
  for (let i = 0; i < tier.fDice; i++) {
    const r = rollFeatOnce();
    if (r.special === 'eye' || r.special === 'rune') {
      // Roll a Success die to determine type
      const t = Math.floor(Math.random() * 6) + 1;
      let type;
      if (t <= 3) type = 'Marvellous Artefact';
      else if (t <= 5) type = 'Wondrous Item';
      else type = 'Famous Weapon';  // could be armour; player chooses on add
      magicalTypes.push({ found: true, type, featLabel: r.label });
    } else {
      magicalTypes.push({ found: false, featLabel: r.label });
    }
  }

  hoardState = { tier: tierKey, tainted, partySize, treasureRolls, treasurePerHero, totalTreasure, magicalTypes };

  // Render result
  document.getElementById('hoard-setup').style.display = 'none';
  document.getElementById('hoard-result').style.display = 'block';
  const taintedTag = tainted ? ' <span style="color:var(--red);font-weight:600">⚠ TAINTED</span>' : '';
  let html = `<strong>Tier:</strong> ${tier.label}${taintedTag}<br>` +
    `<strong>Treasure rolls:</strong> ${treasureRolls.join(', ')} = ${treasurePerHero} per hero (× ${partySize} heroes = ${totalTreasure} total Treasure points)<br>` +
    `<button class="add-row-btn" onclick="hoardTakeTreasureShare()" style="background:var(--gold);width:100%;margin-top:8px">💰 Take My Share (+${treasurePerHero} Treasure)</button>`;
  document.getElementById('hoard-result-content').innerHTML = html;

  const finds = magicalTypes.filter(x => x.found);
  let mhtml = `<strong>Magical Treasure roll:</strong> ${magicalTypes.length} Feat dice → ${finds.length} magical find${finds.length===1?'':'s'} (Eye/Rune triggers)<br>`;
  if (finds.length > 0) {
    mhtml += '<div style="margin-top:8px;display:flex;flex-direction:column;gap:6px">';
    finds.forEach((f, i) => {
      mhtml += `<div style="padding:8px;background:var(--gold-soft);border:1px solid var(--gold);border-radius:var(--r-sm)">
        <strong>✨ ${f.type}</strong> <small style="color:var(--text-muted)">(Feat ${f.featLabel})</small>
        <button onclick="hoardTakeMagicalItem('${f.type}', ${tainted})" style="background:var(--gold);color:white;border:none;border-radius:var(--r-sm);padding:4px 8px;font-size:var(--fs-xs);font-weight:600;cursor:pointer;margin-left:8px">Take Item</button>
      </div>`;
    });
    mhtml += '</div>';
  } else {
    mhtml += '<p class="hint" style="text-align:left">No magical treasure this hoard. The riches are mundane gold and gems.</p>';
  }
  if (tainted && finds.length > 0) {
    mhtml += `<p class="hint" style="text-align:left;color:var(--red);font-weight:600;margin-top:8px">⚠ Tainted hoard: each magical item taken triggers a Greed Shadow Test (Wisdom).</p>`;
  }
  document.getElementById('hoard-magical-finds').innerHTML = mhtml;
}

async function hoardTakeTreasureShare() {
  if (!hoardState) return;
  const before = parseInt(char.treasure) || 0;
  char.treasure = before + hoardState.treasurePerHero;
  saveCharacter();
  render();  // adj() handles SoL auto-promote; we bypass adj() but call render — explicit SoL check
  // Manually check SoL promote since we didn't go through adj()
  const curRank = SOL_RANK[char.standard] !== undefined ? SOL_RANK[char.standard] : 1;
  for (const tier of SOL_THRESHOLDS) {
    if (char.treasure >= tier.treasure && before < tier.treasure && SOL_RANK[tier.sol] > curRank) {
      setTimeout(async () => {
        if (await confirmStyled(`💰 Treasure (${char.treasure}) crossed ${tier.sol}'s threshold (${tier.treasure}).\n\nPromote Standard of Living from ${char.standard || '(none)'} to ${tier.sol}?`, undefined, {yes:'Raise my Standard of Living', no:'Keep it as is'})) {
          char.standard = tier.sol;
          saveCharacter();
          render();
        }
      }, 50);
      break;
    }
  }
  alert(`+${hoardState.treasurePerHero} Treasure (${before} → ${char.treasure}). ${hoardState.treasurePerHero} Load also added.`);
}

function hoardTakeMagicalItem(type, tainted) {
  // Pre-populate the Add Magical Item modal with the type + tainted flag
  document.getElementById('mi-type').value = type;
  document.getElementById('mi-name').value = '';
  document.getElementById('mi-craft').value = '';
  document.getElementById('mi-notes').value = '';
  document.getElementById('mi-tainted').checked = !!tainted;
  document.getElementById('mi-cursed').checked = false;
  document.getElementById('mi-curse-type-row').style.display = 'none';
  renderMagicalItemForm();
  document.getElementById('add-magical-item-overlay').classList.add('show');
}

function openTreasureIndexPicker() {
  const list = document.getElementById('treasure-index-list');
  list.innerHTML = TREASURE_INDEX.map((entry, idx) => {
    const typeEmoji = entry.type === 'Marvellous Artefact' ? '✨' : (entry.type === 'Wondrous Item' ? '💎' : '⚔️');
    const subline = entry.blessings ? `Blessings: ${entry.blessings.join(', ')}` :
                     (entry.qualities ? `${entry.qualities.length} qualit${entry.qualities.length===1?'y':'ies'}` : '');
    return `<button onclick="applyTreasureIndex(${idx})" style="background:var(--card-bg);color:var(--ink);text-align:left;padding:10px 12px;font-size:var(--fs-sm);border:1px solid var(--border);border-radius:var(--r-sm);cursor:pointer;display:block;width:100%;line-height:1.4">
      <strong>${typeEmoji} ${escapeHtml(entry.name)}</strong> <small style="color:var(--text-muted)">${entry.type} · ${entry.craft || ''}</small>
      <br><small style="color:var(--gold);font-weight:600">${subline}</small>
      <br><small style="color:var(--text-muted)">${escapeHtml(entry.notes || '')}</small>
    </button>`;
  }).join('');
  document.getElementById('treasure-index-overlay').classList.add('show');
}

function applyTreasureIndex(idx) {
  const entry = TREASURE_INDEX[idx];
  if (!entry) return;
  // Set type FIRST so renderMagicalItemForm builds the right Blessing/quality slots
  document.getElementById('mi-type').value = entry.type;
  renderMagicalItemForm();
  // Now populate the fields
  document.getElementById('mi-name').value = entry.name;
  document.getElementById('mi-craft').value = entry.craft || '';
  document.getElementById('mi-notes').value = entry.notes || '';
  if (entry.blessings) {
    const b1 = document.getElementById('mi-blessing-1');
    const b2 = document.getElementById('mi-blessing-2');
    if (b1 && entry.blessings[0]) b1.value = entry.blessings[0];
    if (b2 && entry.blessings[1]) b2.value = entry.blessings[1];
  }
  if (entry.qualities) {
    entry.qualities.forEach((q, i) => {
      const n = i + 1;
      const nameEl = document.getElementById('mi-q' + n + '-name');
      const descEl = document.getElementById('mi-q' + n + '-desc');
      if (nameEl) nameEl.value = q.name;
      if (descEl) descEl.value = q.desc || '';
    });
  }
  document.getElementById('treasure-index-overlay').classList.remove('show');
}

function openAddMagicalItem() {
  document.getElementById('mi-type').value = 'Marvellous Artefact';
  document.getElementById('mi-name').value = '';
  document.getElementById('mi-craft').value = '';
  document.getElementById('mi-notes').value = '';
  document.getElementById('mi-tainted').checked = false;
  document.getElementById('mi-cursed').checked = false;
  document.getElementById('mi-curse-type-row').style.display = 'none';
  renderMagicalItemForm();
  document.getElementById('add-magical-item-overlay').classList.add('show');
}

function renderMagicalItemForm() {
  const type = document.getElementById('mi-type').value;
  const section = document.getElementById('mi-blessings-section');
  const allSkills = [
    ...SKILLS.str.map(s => ({name: s, attr: 'str'})),
    ...SKILLS.hrt.map(s => ({name: s, attr: 'hrt'})),
    ...SKILLS.wit.map(s => ({name: s, attr: 'wit'}))
  ];
  const skillOpts = '<option value="">— None —</option>' + allSkills.map(s => `<option value="${s.name}">${s.name} (${s.attr.toUpperCase()})</option>`).join('');
  if (type === 'Marvellous Artefact') {
    section.innerHTML = `<div class="field"><label style="flex:0 0 100px">Blessing</label><select id="mi-blessing-1">${skillOpts}</select></div>
      <p class="hint" style="text-align:left">Bearer gains <strong>+2d</strong> on rolls of this Skill and can achieve a Magical Success.</p>`;
  } else if (type === 'Wondrous Item') {
    section.innerHTML = `<div class="field"><label style="flex:0 0 100px">Blessing 1</label><select id="mi-blessing-1">${skillOpts}</select></div>
      <div class="field"><label style="flex:0 0 100px">Blessing 2</label><select id="mi-blessing-2">${skillOpts}</select></div>
      <p class="hint" style="text-align:left">Bearer gains <strong>+2d</strong> on rolls of either Skill and can achieve a Magical Success.</p>`;
  } else {
    // Famous Weapon / Armour — up to 3 qualities. First active, rest dormant.
    const rewardOpts = '<option value="">— Custom / leave blank —</option>' +
      ENCHANTED_REWARDS.map(r => `<option value="${r.name}" data-desc="${escapeHtml(r.desc)}">${r.enchanted ? '✨ ' : ''}${r.name}</option>`).join('');
    section.innerHTML = `<p class="hint" style="text-align:left;line-height:1.5;margin-bottom:8px">Famous Weapons/Armour have up to <strong>3 qualities</strong>, with at least 1 Enchanted Reward. Only the <strong>first is active</strong> when found; the rest unlock via new Valour rank or the Visiting the Treasury undertaking.</p>` +
      [1,2,3].map(n => `
        <div style="padding:8px;background:${n===1?'var(--gold-soft)':'var(--bg-deep)'};border:1px solid ${n===1?'var(--gold)':'var(--border)'};border-radius:var(--r-sm);margin-bottom:6px">
          <strong style="font-size:var(--fs-xs);color:var(--red-dark)">Quality ${n} ${n===1 ? '<span style="background:var(--gold);color:white;padding:1px 6px;border-radius:var(--r-sm);font-size:var(--fs-xs)">ACTIVE on find</span>' : '<span style="background:var(--btn-secondary-bg);color:white;padding:1px 6px;border-radius:var(--r-sm);font-size:var(--fs-xs)">DORMANT</span>'}</strong>
          <select id="mi-q${n}-pick" onchange="fpFamousQualityPicked(${n})" style="width:100%;margin-top:4px;padding:4px;font-size:var(--fs-xs)">${rewardOpts}</select>
          <input id="mi-q${n}-name" placeholder="Name (custom if not in dropdown)" style="width:100%;margin-top:4px;padding:4px;font-size:var(--fs-xs)">
          <input id="mi-q${n}-desc" placeholder="Description (auto-filled from dropdown)" style="width:100%;margin-top:4px;padding:4px;font-size:var(--fs-xs)">
        </div>
      `).join('');
  }
}

function fpFamousQualityPicked(n) {
  const sel = document.getElementById('mi-q' + n + '-pick');
  const nameInput = document.getElementById('mi-q' + n + '-name');
  const descInput = document.getElementById('mi-q' + n + '-desc');
  if (!sel || !nameInput || !descInput) return;
  if (!sel.value) return;  // Custom
  const desc = sel.options[sel.selectedIndex].dataset.desc || '';
  nameInput.value = sel.value;
  descInput.value = desc;
}

async function confirmAddMagicalItem() {
  const type = document.getElementById('mi-type').value;
  const name = (document.getElementById('mi-name').value || '').trim();
  if (!name) { alert('Please give the item a name.'); return; }
  const craft = document.getElementById('mi-craft').value;
  const notes = (document.getElementById('mi-notes').value || '').trim();
  const tainted = document.getElementById('mi-tainted').checked;

  let blessings = [];
  let qualities = [];
  if (type === 'Marvellous Artefact') {
    const b1 = document.getElementById('mi-blessing-1').value;
    if (b1) blessings.push(b1);
  } else if (type === 'Wondrous Item') {
    const b1 = document.getElementById('mi-blessing-1').value;
    const b2 = document.getElementById('mi-blessing-2').value;
    if (b1) blessings.push(b1);
    if (b2 && b2 !== b1) blessings.push(b2);
  } else {
    // Famous Weapon / Armour — collect up to 3 qualities. First active on find.
    for (const n of [1, 2, 3]) {
      const qName = (document.getElementById('mi-q' + n + '-name')?.value || '').trim();
      const qDesc = (document.getElementById('mi-q' + n + '-desc')?.value || '').trim();
      if (qName) {
        qualities.push({ name: qName, description: qDesc, active: n === 1 });
      }
    }
  }

  const cursed = document.getElementById('mi-cursed')?.checked || false;
  const curseType = cursed ? (document.getElementById('mi-curse-type')?.value || 'Shadow Taint') : '';

  if (!Array.isArray(char.magicalItems)) char.magicalItems = [];
  const itemRecord = { type, name, blessings, craftsmanship: craft, notes };
  if (qualities.length > 0) itemRecord.qualities = qualities;
  if (cursed) { itemRecord.cursed = true; itemRecord.curseType = curseType; }
  char.magicalItems.push(itemRecord);

  // Add 1 Load per magical item (per RAW p.158)
  char.otherLoad = (parseInt(char.otherLoad) || 0) + 1;

  // Greed Shadow Test if tainted
  let shadowMsg = '';
  if (tainted) {
    const greedAmt = GREED_SHADOW[type] || 1;
    const wisdomRating = parseInt(char.wisdom) || 1;
    const wisdomTN = parseInt(char.witTN) || 14;
    if (await confirmStyled(`⚠ TAINTED HOARD\n\nGreed Shadow gain for ${type}: +${greedAmt} Shadow.\n\nMake a WISDOM Shadow Test now to reduce? Success reduces by 1+icons.`, undefined, {yes:'Take the Greed test'})) {
      const r = _doInlineRoll(wisdomRating, 'normal', wisdomTN, 'Wisdom · Greed (Shadow Test)');
      const success = r.outcome.startsWith('SUCCESS') && !(heroIsMiserable() && r.featSpecial === 'eye');
      const reduction = success ? Math.min(greedAmt, 1 + r.icons) : 0;
      const netGain = greedAmt - reduction;
      const before = parseInt(char.shadow) || 0;
      char.shadow = Math.min((parseInt(char.hopeMax) || 0) - (parseInt(char.scars) || 0), before + netGain);
      shadowMsg = `\n\nWisdom Test: ${success ? 'SUCCESS' : 'FAIL'} (Feat ${r.featLabel}, ${r.icons} ✦ vs Wits TN ${wisdomTN}). Reduction: −${reduction}. Net Shadow gain: ${netGain} (${before} → ${char.shadow}).`;
    } else {
      // No test — full Shadow gain
      const before = parseInt(char.shadow) || 0;
      char.shadow = Math.min((parseInt(char.hopeMax) || 0) - (parseInt(char.scars) || 0), before + greedAmt);
      shadowMsg = `\n\nNo test — full +${greedAmt} Shadow (${before} → ${char.shadow}).`;
    }
  }

  saveCharacter();
  render();
  document.getElementById('add-magical-item-overlay').classList.remove('show');
  const curseMsg = cursed ? `\n\n⚠️ CURSED (${curseType}). ${curseType === 'Shadow Taint' ? 'You will gain +1 Shadow each Fellowship Phase while bearing this item.' : curseType === 'Owned' ? 'You must pass a Wisdom Shadow Test to use this item willingly.' : "Your bearing of this item draws the Enemy's notice (Eye Awareness +1, narrative)."}` : '';
  alert(`✨ ${type} "${name}" added.\nLoad: +1.${shadowMsg}${curseMsg}`);
}

async function removeMagicalItem(i) {
  const item = char.magicalItems[i];
  if (!item) return;
  if (!await confirmStyled(`Remove <strong>"${escapeHtml(item.name)}"</strong>?<br><br>Load will decrease by 1.`, 'Remove Magical Item', {yes:'Remove item', no:'Keep item'})) return;
  char.magicalItems.splice(i, 1);
  char.otherLoad = Math.max(0, (parseInt(char.otherLoad) || 0) - 1);
  saveCharacter();
  render();
}

function renderMagicalItems() {
  const list = document.getElementById('magical-items-list');
  if (!list) return;
  const items = char.magicalItems || [];
  if (items.length === 0) {
    list.innerHTML = emptyState('No magical treasure yet.', 'gem', { label: 'Roll a hoard', fn: 'openHoardRoller()' });
    return;
  }
  list.innerHTML = items.map((item, i) => {
    const typeEmoji = item.type === 'Marvellous Artefact' ? '✨' : (item.type === 'Wondrous Item' ? '💎' : '⚔️');
    const blessingsTag = item.blessings && item.blessings.length > 0
      ? `<br><small style="color:var(--gold);font-weight:600">Blessing${item.blessings.length>1?'s':''}: ${item.blessings.join(', ')} (+2d on those skills)</small>`
      : '';
    const craft = item.craftsmanship ? ` · ${item.craftsmanship}` : '';
    const notes = item.notes ? `<br><small style="color:var(--text-muted)">${escapeHtml(item.notes)}</small>` : '';

    let qualitiesBlock = '';
    if (Array.isArray(item.qualities) && item.qualities.length > 0) {
      const dormantCount = item.qualities.filter(q => !q.active).length;
      qualitiesBlock = '<div style="margin-top:6px;display:flex;flex-direction:column;gap:3px">' +
        item.qualities.map(q => {
          const bg = q.active ? 'var(--gold-soft)' : 'var(--bg-deep)';
          const border = q.active ? 'var(--gold)' : 'var(--border)';
          const color = q.active ? 'var(--red-dark)' : '#888';
          const badge = q.active
            ? '<span style="background:var(--gold);color:white;padding:1px 6px;border-radius:var(--r-sm);font-size:var(--fs-xs);font-weight:700">ACTIVE</span>'
            : '<span style="background:var(--text-faint);color:white;padding:1px 6px;border-radius:var(--r-sm);font-size:var(--fs-xs);font-weight:700">DORMANT</span>';
          const descLine = q.description ? `<br><small style="color:var(--text-muted)">${escapeHtml(q.description)}</small>` : '';
          return `<div style="padding:5px 8px;background:${bg};border:1px solid ${border};border-radius:var(--r-sm);font-size:var(--fs-xs);color:${color}"><strong>${escapeHtml(q.name)}</strong> ${badge}${descLine}</div>`;
        }).join('') +
        '</div>';
      if (dormantCount > 0) {
        qualitiesBlock += `<button onclick="unlockDormantQuality(${i})" style="background:var(--gold);color:white;border:none;border-radius:var(--r-sm);padding:5px 10px;font-size:var(--fs-xs);font-weight:600;cursor:pointer;margin-top:6px;width:100%">🔓 Unlock Next Dormant Quality (${dormantCount} left)</button>`;
      }
    }

    const cursedBorder = item.cursed ? 'var(--red-dark)' : 'var(--gold)';
    const cursedBadge = item.cursed
      ? `<span style="background:var(--btn-alert-bg);color:white;padding:1px 6px;border-radius:var(--r-sm);font-size:var(--fs-xs);font-weight:700;margin-left:4px">⚠️ CURSED · ${escapeHtml(item.curseType || 'Cursed')}</span>`
      : '';

    return `<div style="padding:8px;background:var(--card-bg);border:${item.cursed ? '2px' : '1px'} solid ${cursedBorder};border-radius:var(--r-sm);margin-bottom:6px;display:flex;align-items:flex-start;gap:8px">
      <div style="flex:1">
        <strong>${typeEmoji} ${escapeHtml(item.name || 'Unnamed')}</strong>${cursedBadge}
        <small style="color:var(--text-muted)">— ${item.type}${craft}</small>${blessingsTag}${notes}
        ${qualitiesBlock}
      </div>
      <button onclick="removeMagicalItem(${i})" class="del-btn" style="font-size:var(--fs-md)">×</button>
    </div>`;
  }).join('');
}

async function unlockDormantQuality(itemIdx) {
  const item = char.magicalItems[itemIdx];
  if (!item || !Array.isArray(item.qualities)) return;
  const nextDormantIdx = item.qualities.findIndex(q => !q.active);
  if (nextDormantIdx < 0) { alert('No dormant qualities to unlock.'); return; }
  const q = item.qualities[nextDormantIdx];

  // A choice between two routes is two buttons, not "type 1 or 2".
  const method = await showModal({
    title: '🔓 Wake a dormant quality',
    message: `<strong>${escapeHtml(q.name)}</strong> on ${escapeHtml(item.name)}<br><small>${escapeHtml(q.description || '')}</small><br><br>How are you unlocking it?`,
    buttons: [
      { label: 'With a new Valour rank (instead of a Reward)', value: '1' },
      { label: 'By Visiting the Treasury (give up a Reward)', value: '2' },
      { label: 'Cancel', value: null, cancel: true }
    ]
  });
  if (method !== '1' && method !== '2') return;       // Cancel — nothing changes, nothing to say

  q.active = true;
  const methodLabel = method === '1' ? 'new Valour rank' : 'Visiting the Treasury';
  saveCharacter();
  render();
  alert(`✅ Unlocked: "${q.name}" on ${item.name}.\nMethod: ${methodLabel}.\n\n${q.description || ''}\n\nRemember: if you used Valour rank-up, you've forgone this rank's Reward pick. If Visiting Treasury, mark off the war gear Reward you gifted to your folk.`);
}

/** The Rearward escape is owed only once a round has passed since you fell back: falling back is
    your action for that round, and the foes get their turn before you can slip away. */
function _flyOwed(foes) {
  if (!(char.flyPending && char.stance === 'rearward' && foes.length)) return false;
  const e = (typeof enc === 'function') ? enc() : null;
  const since = parseInt(char.flyRound);
  return !(e && e.active && Number.isFinite(since) && (parseInt(e.round) || 1) <= since);
}
/** Say something to the player: on ▶ Play it is a line in the story (GOTCHA 79); anywhere else,
    the old dialog. The message is plain text with \n\n between sentences, as alert() took it. */
function tellPlayer(msg, opts) {
  opts = opts || {};
  const p = document.getElementById('panel-play');
  const onPlay = !!(p && p.classList.contains('active') && char.saga && char.saga.started && !(typeof tableActive === 'function' && tableActive()));
  if (onPlay && typeof playSay === 'function') {
    playSay(opts.html ? String(msg) : escapeHtml(String(msg)).replace(/\n+/g, ' '));
    if (typeof renderPlay === 'function') renderPlay();
    return;
  }
  if (opts.html) alertStyled(msg, opts.title || '');
  else alert(msg);
}

async function flyYouFools() {
  if (typeof heroDown === 'function' && heroDown()) return _downRefusal('flee');
  // Leaving a fight is the hero's action, made on the hero's turn — Fall back already said so, but
  // Fight clear could be rolled again while the foes were still to act (playtest 7, M1).
  if (typeof encTurnsOn === 'function' && encTurnsOn() && enc().active && encTurn() !== 'hero') {
    tellPlayer('It is the foes\' turn now. When they have attacked, your turn comes and you can try to leave the fight.');
    return;
  }
  // Finding 11: this used to send you to the Dice tab to "roll your attack", where the foe's Parry
  // is not part of the TN — the same swing was TN 12 there and TN 17 here. The escape roll is now
  // made in place, against the engaged foe, with its Parry applied like any other attack.
  const foes = (typeof encEngagedFoes === 'function') ? encEngagedFoes() : [];
  const choice = await showModal({
    title: '🏃 Fly, You Fools!',
    message: 'Two ways to leave a fight:<br><br>' +
      (_flyOwed(foes)
        ? '<strong>You fell back last round</strong> — your escape is owed. Take it now, without a roll.<br><br>'
        : '') +
      '<strong>Rearward</strong> — fall back now, and escape when your turn comes. No roll.<br><br>' +
      '<strong>Defensive</strong> — fight your way clear: make an attack roll. Success and you are away, ' +
      'dealing no damage; failure and you are still engaged.' +
      (foes.length ? '' : '<br><br><em>No foe is engaged with you right now, so the Defensive escape has nothing to roll against — it will just set your stance.</em>'),
    buttons: (_flyOwed(foes)
        ? [{ label: '🏃 Slip away now (you fell back last round)', value: 'slip' }]
        : [])
      .concat([
        { label: '🛡 Fall back (Rearward)', value: 'rearward' },
        { label: '⚔️ Fight clear (Defensive)', value: 'defensive' },
        { label: 'Cancel', value: null, cancel: true }
      ])
  });
  if (choice === 'rearward') {
    char.stance = 'rearward';
    char.flyPending = true;                 // the escape is owed on your next action
    { const e = enc(); char.flyRound = (e && e.active) ? (parseInt(e.round) || 1) : null; }
    // Falling back is this round's action: in a fight with turns, the foes go next.
    if (typeof encTurnsOn === 'function' && encTurnsOn() && enc().active && encTurn() === 'hero') _encHeroDone();
    saveCharacter();
    render(); renderEncounter();
    tellPlayer('You fall back (Rearward). When your turn comes again, you leave the fight without a roll: choose Flee, then Slip away now. Falling back is your whole action this round.');
    return;
  }
  if (choice === 'slip') {
    // The promised escape, actually performed: disengage every foe and leave the encounter.
    const n = foes.length;
    foes.forEach(f => { f.engaged = false; });
    char.flyPending = false; char.flyRound = null;
    if (typeof encDeriveEngaged === 'function') encDeriveEngaged();
    saveCharacter();
    if (typeof encLogRoll === 'function') encLogRoll(`<strong>You</strong> · 🏃 slipped away from the fight — no roll needed (Rearward)`);
    // Away is away: the fight is over for you, so the encounter ends with it.
    await endEncounter({ fled: true });
    tellPlayer(`You get away. You break off from ${n === 1 ? 'your foe' : 'all ' + n + ' foes'} and leave the fight behind.`);
    return;
  }
  if (choice !== 'defensive') return;   // Cancel, Escape, or a stray dismissal: say nothing, change nothing
  char.stance = 'defensive';
  saveCharacter();
  render();
  if (!foes.length) {
    requireStep('Stance set to Defensive — but no foe is engaged with you, so there is nothing to break away from.<br><br>Add the foe under <strong>Encounter</strong>, then tap 🏃 again and the escape roll will be made against it.', 'combat', 'encounter-card-wrap', '🏃 Nothing to escape from');
    return;
  }
  await _flyEscapeRoll(foes[0]);
}

/** The Defensive escape: a real attack roll against the foe, Parry and stance included. */
async function _flyEscapeRoll(foe) {
  const wpns = (typeof _equippedWeapons === 'function') ? _equippedWeapons() : [];
  if (!wpns.length) return requireStep('You need a weapon in hand to fight your way clear.<br><br>Pick one under <strong>War Gear</strong> on Hero → Gear.', 'gear', 'war-gear-card', '⚠️ No weapon equipped');
  const e = enc();
  const w = wpns[Math.min(e.weaponIdx || 0, wpns.length - 1)];
  const prof = w.prof;
  const profRating = (!prof || prof === 'Brawling') ? getBrawlingRating() : (parseInt((char.profs || {})[prof]) || 0);
  const engaged = encEngagedFoes().length;
  const dice = Math.max(0, profRating - engaged);     // Defensive: −1d per engaged foe
  const tn = (parseInt(char.strTN) || 0) + (parseInt(foe.parry) || 0);
  _suspendInlineEye(true);
  const roll = _doInlineRoll(dice, 'normal', tn);
  _suspendInlineEye(false);
  const score = roll.featSpecial === 'rune' ? '★' : (roll.featSpecial === 'eye' ? '✗' : roll.total);
  const escaped = roll.outcome.startsWith('SUCCESS');
  let line = `<strong>You</strong> · escape attempt · ${escapeHtml(w.name)} · ${score} vs TN ${tn} (${char.strTN} Str + Parry ${foe.parry}) · Def −${engaged}d → ${outcomeWords(roll.outcome)}`;
  if (escaped) {
    foe.engaged = false;
    line += ' · 🏃 <strong>you break away</strong> — no damage dealt';
  } else {
    line += ' · you remain engaged';
  }
  encDeriveEngaged();
  saveCharacter();
  encLogRoll(line);
  // Clear of every foe → the fight is over and the encounter ends. Another foe still on you → it goes on.
  const stillOn = encEngagedFoes().filter(f => f !== foe);
  if (escaped && !stillOn.length) {
    await endEncounter({ fled: true });
    tellPlayer(`You get away: ${score} against ${tn}. You fight clear of ${foe.name} and deal no damage.`);
    return;
  }
  // The escape roll is this round's action (GOTCHA 64): win or lose, the foes act next.
  // It used to leave the turn on you, so a failure could be re-rolled until it worked (playtest 6, M2).
  if (typeof encTurnsOn === 'function' && encTurnsOn() && enc().active && encTurn() === 'hero') { _encHeroDone(); saveCharacter(); }
  render(); renderEncounter();
  if (typeof renderBattleBoard === 'function') renderBattleBoard();
  tellPlayer(escaped
    ? `Clear of ${foe.name} (${score} against ${tn}), but ${stillOn.map(f => f.name).join(', ')} ${stillOn.length === 1 ? 'is' : 'are'} still on you. Try again on your next turn.`
    : `You are still engaged: ${score} against ${tn}. ${foe.name} keeps you pinned. You may try again on your next turn.`);
}

async function spendHopeToSupport() {
  const cur = parseInt(char.hopeCur) || 0;
  if (cur <= 0) { alert('No Hope to spend.'); return; }
  const focus = char.fellowshipFocus || '';
  const focusBit = focus ? `\n\nNote: if the ally you're supporting is your Fellowship Focus (${focus}), they gain +2d instead of +1d.` : '';
  // Reversible: it just happens, with Undo (GOTCHA 28).
  if (typeof snapshot === 'function') snapshot();
  char.hopeCur = cur - 1;
  saveCharacter();
  render();
  showToast(`Spent 1 Hope — your ally rolls +1d${focus ? ' (+2d if you are their Focus)' : ''}.`, { label: 'Undo', fn: () => undoLast() });
}

async function spendFPforHope() {
  // At a table the Company's Fellowship points are one shared pool (src/11-table.js).
  if (typeof tableActive === 'function' && tableActive() && !Sync.isLoremaster()) return tableSpendPool();
  const fp = parseInt(char.fellowship) || 0;
  if (fp <= 0) {
    alert('No Fellowship points to spend.\n\nEarned by rest scenes, certain virtues, or Strengthen Fellowship undertaking.');
    return;
  }
  const curHope = parseInt(char.hopeCur) || 0;
  const maxHope = parseInt(char.hopeMax) || 0;
  if (curHope >= maxHope) {
    alert('Hope is already at maximum.');
    return;
  }
  if (typeof snapshot === 'function') snapshot();
  char.fellowship = fp - 1;
  char.hopeCur = Math.min(maxHope, curHope + 1);
  saveCharacter();
  render();
  showToast(`Fellowship point spent: Hope ${curHope} → ${curHope + 1}. (Only during a rest.)`, { label: 'Undo', fn: () => undoLast() });
}

/* ---------- THE SAGA — starting, sustaining and ending a campaign ----------
   Every other subsystem here answers "how does this control work". None of them answered
   "how does a game begin, keep going between sessions, and finish". This does.
   Deliberately action-shaped rather than prose: each state offers the button that does the
   next thing, because fifteen passes of explanatory text did not close this gap. */

function sagaState() {
  if (!char.saga || typeof char.saga !== 'object') {
    char.saga = { started: false, premise: '', sessions: 0, adventures: 0, lastFpSession: 0, ended: false, endedHow: '' };
  }
  if (char.saga.lastFpSession === undefined) char.saga.lastFpSession = 0;
  if (!char.saga.step) char.saga.step = 'haven';
  return char.saga;
}

/* End-conditions worth offering. TOR2E ends a hero's story in a few honest ways; surface them
   only once the character has actually travelled far enough for the offer to mean something. */
function sagaEndSignals() {
  const s = sagaState(), out = [];
  const val = parseInt(char.valour) || 0, wis = parseInt(char.wisdom) || 0;
  if (char.retired) out.push('Your hero has already succumbed — the story has ended itself.');
  // Core Rules: a hero ending the Adventuring Phase with Shadow equal to their maximum Hope
  // "can be considered to have left the Company and are retired from the game." Scars count
  // as Shadow for every trigger (p.137), so they are included here.
  const shadowTotal = (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0);
  const hopeMax = parseInt(char.hopeMax) || 0;
  if (hopeMax && shadowTotal >= hopeMax) {
    out.push(`Shadow ${shadowTotal} has reached your maximum Hope (${hopeMax}) — by the rules your hero may leave the Company and retire.`);
  }
  // Moria states its own finish line, and the app already tracks Hardened allies.
  if (typeof isMoria === 'function' && isMoria()) {
    const hardened = ((char.band && char.band.allies) || []).filter(a => a && a.hardened).length;
    out.push(hardened >= 12
      ? `You have <strong>${hardened} Hardened Allies</strong> — the Band is complete. Undertake one final great mission into the depths, and that is your ending.`
      : `Moria ends when you have built a Band of <strong>twelve Hardened Allies</strong> and made a final great mission into the depths. You have ${hardened}.`);
  }
  if (val >= 5 || wis >= 5) out.push(`Valour ${val} / Wisdom ${wis} — your hero is near the height of what they can become.`);
  return out;
}

/** A suggested errand from the hero's Patron, if they have one. '' otherwise. */
/** In Moria the reason to set out is Balin's mission, rolled on the Mission Objective table — not
    the general Patron Quests (that table is for the rest of Middle-earth). */
function _moriaMissionSeed() {
  if (typeof isMoria !== 'function' || !isMoria() || typeof MISSION_OBJECTIVES === 'undefined') return '';
  const m = char.mission || {};
  if (m.objective) return m.objective;          // already rolled or written (or still under way)
  const fk = _featKey();
  return MISSION_OBJECTIVES[fk][(Math.floor(Math.random() * 6) + 1) <= 3 ? 0 : 1];
}
/** The errand chosen for an adventure: in Moria it is the mission objective as well. */
function _setMoriaObjective(text) {
  if (typeof isMoria !== 'function' || !isMoria() || !text) return;
  char.mission = char.mission || {};
  char.mission.objective = text;   // one errand: the reason to go and the mission are the same words
}
function _patronQuestSeed() {
  const pk = (typeof patronKey === 'function') ? patronKey(char.patron) : char.patron;
  const quests = (typeof PATRON_QUESTS !== 'undefined' && pk) ? PATRON_QUESTS[pk] : null;
  if (!quests || !quests.length) return '';
  // Not the errand you have just done: the next adventure offered the first quest again, word for
  // word (playtest 6, L12). Errands already given are skipped until the table runs out.
  const sg = char.saga || {};
  const used = new Set([sg.premise, ...(sg.pastPremises || [])].filter(Boolean).map(x => String(x).trim()));
  const fresh = quests.filter(q => !used.has(String(q).trim()));
  const pool = fresh.length ? fresh : quests.filter(q => String(q).trim() !== String(sg.premise || '').trim());
  const from = pool.length ? pool : quests;
  return from[Math.floor(Math.random() * from.length)];
}

async function sagaBegin() {
  const s = sagaState();
  if (!char.culture) {
    return requireStep('Build a hero before beginning a saga — a story needs someone to be about.<br><br>Pick a <strong>Culture</strong> and <strong>Calling</strong> on the Build tab, or load a ready-made hero from ☰ Menu → ✨ Pre-generated Heroes.',
      'build', null, '⚠️ No hero yet');
  }
  // A premise comes from the Patron if there is one — that is what Patrons are FOR — otherwise
  // the player writes their own reason to leave home.
  const moria = typeof isMoria === 'function' && isMoria();
  const seed = moria ? _moriaMissionSeed() : _patronQuestSeed();
  const premise = await promptStyled(
    'What sends your hero out?<br><br>' +
    (moria && seed ? `${balinWord('<strong>Balin</strong> sends you out. The mission he gives you', 'You lead the expedition. The mission you set yourself')} (rolled on the Mission Objective table):<br><em>${escapeHtml(seed)}</em><br><br>Keep it, or write your own.`
      : seed ? `Your ${plainTerm('patron', 'the one who sends you on errands')}, <strong>${escapeHtml(char.patron)}</strong>, suggests:<br><em>${escapeHtml(seed)}</em><br><br>Keep it, or write your own.`
          : 'One sentence is enough — a rumour, a debt, a summons, a threat to somewhere you love.'),
    seed, '🗺️ Begin your saga', 'e.g. Word came that the road east is no longer safe…', 'Begin the saga');
  if (premise === null) return;
  s.started = true;
  s.premise = String(premise).trim() || seed || 'The road calls.';
  _setMoriaObjective(s.premise);
  // Beginning the saga is the first session: it used to read "Session 0" for days, since nothing
  // asked a player to start one (understand 2026-12-24).
  s.sessions = 1; s.inSession = true; s.sessionDay = new Date().toDateString();
  s.adventures = 1; s.ended = false; s.endedHow = '';
  logTimeline('saga', 'Saga begins: ' + s.premise);
  if (char.patron) offerMilestone('Accept a mission from a patron', null);
  saveCharacter();
  // In solo play, open the first scene so there is somewhere to write immediately.
  // Open the first scene so there is somewhere to write immediately. ensureActiveScene()/pushBlock()
  // are the real journal API — an earlier draft called a startScene() that does not exist.
  if (typeof isSolo === 'function' && isSolo() && typeof pushBlock === 'function') {
    try {
      const sc = ensureActiveScene();
      sc.title = 'The road begins';
      pushBlock('prose', 'note', s.premise, 'manual');
      saveJournal(); renderChronicle();
    } catch (e) {}
  }
  render();
  // No instruction dialog: the Play screen now shows exactly what to do next, and does the
  // rolling and the writing itself. (The old "Session one" dialog told players to ask the
  // Oracle and write in the Chronicle by hand — the opposite of what Play does for them.)
  if (typeof openNavGroup === 'function') openNavGroup('play');
  if (typeof renderPlay === 'function') renderPlay();
  // No 'Your saga has begun' note: the story already opens on it, and the note sat over the first
  // two choice cards (playtest 6, L10).
}

async function sagaStartSession() {
  const s = sagaState();
  const today = new Date().toDateString();
  // A session already counted today (the saga began, or the app was opened) is this one.
  if (!(s.inSession && s.sessionDay === today)) s.sessions = (parseInt(s.sessions) || 0) + 1;
  s.inSession = true; s.sessionDay = today; s.sessionClosedDay = null;
  saveCharacter(); render();
  // char.timeline is stored NEWEST-FIRST, so the three most recent events are the first
  // three. The old slice(-3).reverse() recapped the three OLDEST events in the campaign.
  const last = (char.timeline || []).slice(0, 3).map(t => '• ' + escapeHtml(t.text)).join('<br>');
  await alertStyled(
    `<strong>Session ${s.sessions}.</strong><br><br>` +
    (s.lastLine ? `Last time: <em>${escapeHtml(s.lastLine)}</em><br><br>` : '') +
    (last ? `${s.lastLine ? 'And before that' : 'Last time'}:<br>${last}<br><br>` : '') +
    `Your reason for being out here:<br><em>${escapeHtml(s.premise || '—')}</em><br><br>` +
    'Open a scene, say where your hero is, and begin.',
    '📖 Session start');
}

async function sagaEndSession() {
  const s = sagaState();
  // Ending twice counted a session that never happened and wrote the closing line twice
  // (expert panel 2026-12-26). A session already closed today stays closed.
  if (!s.inSession && s.sessionClosedDay === new Date().toDateString()) {
    if (typeof showToast === 'function') showToast('This session is already ended. Your story is saved — pick up whenever you like.');
    return;
  }
  const solo = typeof isSolo === 'function' && isSolo();
  const banksXp = char.experienceMode !== 'milestone' && !solo;
  if (!await confirmStyled(
      'Stop playing for today? Your story is saved; next time you pick up where you left off.<br><br>' +
      (banksXp
        ? 'You will get this session\'s experience (+3 Skill points, +3 Adventure points, to improve your hero), and be told whether a '
        : 'Experience comes from the milestones you claim as you play, not from sessions. You will be told whether a ') +
      '<strong>Fellowship Phase</strong> is due — the rest between adventures where your hero heals and grows.',
      '🌙 End session', {yes:'End the session', no:'Keep playing'})) return;
  // Strider Mode advises AGAINST session-based XP for solo play: sessions "might last for a few
  // minutes or a few hours, which can make session-based rewards disconnected from events and
  // achievements in your story" — it recommends Experience Milestones instead. So only award
  // session XP when the hero is actually on that scheme.
  if (typeof awardSessionXP === 'function' && banksXp) {
    const orig = window.confirmStyled; window.confirmStyled = async () => true;
    try { await awardSessionXP(); } finally { window.confirmStyled = orig; }
  }
  // One line to close the chapter; it is read back as "Last time…" when you return.
  const lastLine = await promptStyled('One line to close the chapter: where do things stand?', '', '🌙 Before you go',
    'e.g. Wounded and alone, I wait for dawn at the ford.', 'Write it in my journal');
  if (lastLine && lastLine.trim()) {
    s.lastLine = lastLine.trim();
    try { pushBlock('prose', 'note', s.lastLine, 'manual'); } catch (e) {}
  }
  // A session ended without "Start session" still happened: count it, or the next start repeats
  // its number ("Session 1 closed" … "Session 1").
  if (!s.inSession) s.sessions = (parseInt(s.sessions) || 0) + 1;
  s.inSession = false; s.sessionClosedDay = new Date().toDateString();
  saveCharacter(); render(); if (typeof renderPlay === 'function') renderPlay();
  // Core Rules pacing: "an Adventuring Phase will last two or three sessions of play, followed by
  // a Fellowship Phase". Prompt on that rhythm rather than on an XP threshold.
  const sinceFp = (parseInt(s.sessions) || 0) - (parseInt(s.lastFpSession) || 0);
  const due = sinceFp >= 2;
  await alertStyled(
    `<strong>Session ${s.sessions || 1} closed.</strong><br><br>` +
    (solo && char.experienceMode === 'milestone'
      ? 'Playing solo, award experience by <strong>Milestone</strong> rather than by session — sessions vary too much in length for session rewards to track what your hero actually achieved. Milestones are offered on the Story screen as you reach them (<em>Claim milestone</em>).<br><br>'
      : '') +
    (due
      ? `That is ${sinceFp} sessions of adventuring. An Adventuring Phase normally runs <strong>two or three sessions</strong>, then a <strong>Fellowship Phase</strong> — a week to a season of rest, where Hope returns and experience is spent. This is a good moment for one.`
      : 'Pick up where you left off next time. Your Chronicle holds the thread.') +
    '<br><br>Next time, open the app: the story picks up where you left off, with a reminder of where things stand.',
    '🌙 Until next time');
}

async function sagaEnd() {
  const s = sagaState();
  // A hero who has just died is not asked whether they retired (playtest 6, L9).
  const fell = typeof heroDying === 'function' && heroDying();
  const how = fell
    ? await promptStyled(
      `${escapeHtml(char.name || 'Your hero')} does not survive.<br><br>Write the last line — how they fell, or how they are remembered.` + sparkRowHtml('words'),
      '', '✝ The last line', 'e.g. They laid her under the hill, facing home.')
    : await promptStyled(
    'How does your hero\'s story end?<br><br>' +
    'There is no wrong answer. Common endings: they <em>retire</em> to the safe haven they fought for; ' +
    'they <em>fall</em>, and your journal becomes their memorial; they <em>pass on</em> — sailing West, ' +
    'or going under the Mountain; or they simply <em>stop</em>, because the tale you wanted to tell is told.<br><br>' +
    'Write the last line. (You can reopen the story later if you change your mind.)' + sparkRowHtml('words'),
    '', '🏁 End your saga', 'e.g. They went home, and did not travel again.');
  if (how === null) return;
  s.ended = true;
  s.endedHow = String(how).trim() || (fell ? `${char.name || 'The hero'} fell, and did not rise again.` : 'The tale is told.');
  logTimeline('saga', 'Saga ends: ' + s.endedHow);
  saveCharacter();
  if (typeof isSolo === 'function' && isSolo() && typeof pushBlock === 'function') {
    try {
      journal.activeSceneId = null;            // force a fresh closing scene
      const sc = ensureActiveScene();
      sc.title = 'An ending';
      pushBlock('prose', 'note', s.endedHow, 'manual');
      saveJournal(); renderChronicle();
    } catch (e) {}
  }
  render();
  // The end card says all of this and carries its own buttons; a dialog on top repeated it (play session S60, S61).
  if (typeof renderPlay === 'function') renderPlay();
  if (typeof showToast === 'function') showToast('The tale is told. Nothing is deleted — your hero and journal stay.');
}

async function sagaReopen() {
  if (!await confirmStyled('Continue this saga after all? The ending you wrote stays in your journal.', '↩ Reopen', {yes:'Continue the saga', no:'Leave it ended'})) return;
  const s = sagaState(); s.ended = false;
  // "Last time…" quoted the ending after a reopen (panel 2026-12-26): the ending is not where
  // the story now stands.
  if (s.lastLine && s.lastLine === s.endedHow) s.lastLine = null;
  saveCharacter(); render();
}

/** A Bout of Madness you were owed but never answered. The prompt is a timed dialog; losing it
    used to strand the hero permanently. This puts a standing control on the Character tab. */
function renderBoutDue() {
  const host = document.getElementById('bout-due');
  if (!host) return;
  if (!char.boutDue || char.retired) { host.style.display = 'none'; host.innerHTML = ''; return; }
  host.style.display = 'block';
  host.innerHTML =
    '<p class="hint" style="text-align:left;margin:0 0 6px;line-height:1.5"><strong>⚠️ A Bout of Madness is owed.</strong> ' +
    'Your Shadow and Scars have filled your Hope. Face it: you take a Flaw from your Shadow Path, and your Shadow clears to 0.</p>' +
    '<button class="add-row-btn" style="width:100%;background:var(--btn-alert-bg);color:white" onclick="triggerBoutNow()">🌑 Face the Bout of Madness</button>';
}

/** Re-fire the Bout the player lost. */
async function triggerBoutNow() {
  char._boutPrompted = false;      // let checkAutoTriggers run it again
  saveCharacter();
  await checkAutoTriggers();
}

function renderSaga() {
  const host = document.getElementById('saga-card'); if (!host) return;
  const s = sagaState();
  const B = (fn, label, style) =>
    `<button class="add-row-btn" data-bot="saga-act" data-bot-act="${String(fn).replace(/\(.*$/, '')}" style="width:100%;margin-top:6px;${style || ''}" onclick="${fn}">${label}</button>`;

  if (!s.started) {
    host.innerHTML =
      '<h3 class="card-title" data-hint="Your saga">Your saga — not yet begun</h3>' +
      '<p class="hint" style="text-align:left;line-height:1.55;margin:0 0 8px">' +
      'A hero sheet is not a game. A game needs a <strong>reason to leave home</strong>. ' +
      'This sets one, opens your first scene, and tells you exactly what to do next.</p>' +
      B('sagaBegin()', '▶ Begin your saga', 'background:var(--gold);color:var(--ink)');
    return;
  }
  if (s.ended) {
    host.innerHTML =
      '<h3 class="card-title" data-hint="Your saga">Your saga — ended</h3>' +
      `<p class="hint" style="text-align:left;line-height:1.55;margin:0 0 8px"><em>${escapeHtml(s.endedHow)}</em><br><br>` +
      `${s.sessions || 0} session${s.sessions === 1 ? '' : 's'} · ${s.adventures || 0} adventure${s.adventures === 1 ? '' : 's'}.</p>` +
      B('sagaReopen()', '↩ Actually, continue it', 'background:var(--btn-secondary-bg);color:white');
    return;
  }
  const signals = sagaEndSignals();
  host.innerHTML =
    '<h3 class="card-title" data-hint="Your saga">Your saga</h3>' +
    // Between adventures the errand is the one just finished, not a live one (panel 2026-12-26).
    `<p class="hint" style="text-align:left;line-height:1.55;margin:0 0 4px">${s.step === 'fellowship' ? `<small>${s.errandDone === false ? 'Your last errand (left undone):' : 'Your last errand (finished):'}</small> ` : ''}<em>${escapeHtml(s.premise || '—')}</em></p>` +
    `<p class="hint" style="text-align:left;margin:0 0 8px;color:var(--text-faint)">Session ${s.sessions || 0}</p>` +
    // One of the two, not both: Start while no session is open, End while one is (panel 2026-12-26).
    (s.inSession ? B('sagaEndSession()', '🌙 End this session', 'background:var(--btn-secondary-bg);color:white')
                 : B('sagaStartSession()', '📖 Start a session')) +
    '<div style="border-top:1px dashed var(--border);margin:10px 0 6px"></div>' +
    (signals.length
      ? '<p class="hint" style="text-align:left;line-height:1.5;margin:0 0 6px">' +
        '<strong>This could be an ending.</strong><br>' + signals.map(x => '• ' + escapeHtml(x)).join('<br>') +
        '<br><br>Stopping well is part of playing well — a story that ends is better than one that fades.</p>'
      // The ending control used to render ONLY when the app judged an ending earned, while
      // its own dialog offered "or they simply stop, because the tale you wanted to tell is
      // told". Deciding a story is finished is the player's call, not the tracker's.
      : '<p class="hint" style="text-align:left;line-height:1.5;margin:0 0 6px">' +
        'No ending has been forced on you yet — but you can close the tale whenever you decide it is told.</p>') +
    B('sagaEnd()', '🏁 Bring your saga to a close',
      signals.length ? 'background:var(--btn-alert-bg);color:white' : 'background:var(--btn-secondary-bg);color:white');
}

/* ---------- THE ADVENTURE LOOP — which subsystem fires, and when ----------
   The saga card gives the campaign arc (begin → sessions → end). This gives the layer under it:
   the shape of ONE adventure, and therefore when the Journey / Council / Combat / Fellowship tabs
   are actually meant to come into play. That question — "after creating a character, where does
   the journey come in?" — had no answer anywhere in the app. */

const ADVENTURE_STEPS = [
  { id: 'haven', n: 1, name: 'At a Safe Haven',
    what: 'You start somewhere safe — a town, a hall, a homestead. Here you learn <em>why</em> you are about to leave: a patron\'s errand, a rumour, a threat to someone you care about.',
    doNow: 'Write the reason down in your Chronicle, and decide where it takes you.',
    tab: 'chronicle', tabLabel: 'Chronicle',
    next: 'haven → journey', nextLabel: '▶ We set out — begin the journey' },
  { id: 'journey', n: 2, name: 'On the road',
    what: 'Getting there is <strong>the Journey subsystem</strong>, not a scene you narrate away. Set the origin, destination and distance, then repeat: <strong>Marching Test</strong> to cover ground, <strong>Resolve Event</strong> when the road throws something at you.',
    doNow: 'Open the Journey tab, answer where, how far and how, and tap Set out.',
    tab: 'journey', tabLabel: 'Journey',
    next: 'journey → location', nextLabel: '▶ We have arrived' },
  { id: 'location', n: 3, name: 'At the place you travelled to',
    what: 'This is where the adventure actually happens: search the ruin, meet the people, find the thing. Talking your way through something formal — a plea, a bargain, a warning — is a <strong>Council</strong>. Everything else is a skill roll.',
    doNow: 'Play out scenes in the Chronicle. Use the Dice tab for anything that could fail; the Council tab when the stakes are social and the outcome is in doubt.',
    tab: 'chronicle', tabLabel: 'Chronicle',
    next: 'location → home', nextLabel: '▶ Head home' },
  { id: 'home', n: 4, name: 'The road home',
    what: 'Another Journey, back the way you came or onward to the next place. Same subsystem, and the Shadow you picked up travels with you.',
    doNow: 'Journey tab again — new origin and destination.',
    tab: 'journey', tabLabel: 'Journey',
    next: 'home → fellowship', nextLabel: '▶ We are safe again' },
  { id: 'fellowship', n: 5, name: 'Fellowship Phase',
    what: 'After <strong>two or three sessions</strong> of the above, the adventure closes and your hero rests — a week to a whole season. This is the <em>only</em> time Hope comes back properly and experience is spent.',
    doNow: 'Open the Fellowship Phase wizard from the Advancement card, or the Moria rest card on the Band (Menu → Tools).',
    tab: 'character', tabLabel: 'Character',
    next: 'fellowship → haven', nextLabel: '▶ Begin the next adventure' }
];


/** Where Play is in the adventure. Play treats a journey under way at the haven as the road. */
function _loopStepNow() {
  const s = sagaState(), j = char.journey || {};
  if (j.active && (s.step === 'haven' || !s.step)) return 'journey';
  return s.step || 'haven';
}
/** A map of the adventure, read-only. It used to carry its own "We have arrived" and step buttons,
    which moved the saga on without the journey (3 of 9 hexes walked, the journey left active, a
    pending event skipped) and pointed at tabs ▶ Play no longer needs. Play drives; this shows where. */
function renderAdventureLoop() {
  const host = document.getElementById('adventure-loop'); if (!host) return;
  const s = sagaState();
  if (!s.started || s.ended) { host.style.display = 'none'; host.innerHTML = ''; return; }
  host.style.display = 'block';
  const id = _loopStepNow();
  const cur = ADVENTURE_STEPS.find(x => x.id === id) || ADVENTURE_STEPS[0];
  const dots = ADVENTURE_STEPS.map(x =>
    `<span class="loop-dot${x.id === cur.id ? ' on' : ''}" style="font-size:var(--fs-xs);padding:2px 7px;border-radius:var(--r-sm);margin:0 3px 4px 0;display:inline-block;` +
    (x.id === cur.id ? 'background:var(--gold);color:var(--ink);font-weight:700' : 'background:var(--bg-deep);color:var(--text-muted)') +
    `">${x.n} ${escapeHtml(x.name)}</span>`).join('');
  host.innerHTML =
    '<h3 class="card-title" data-hint="The adventure loop">Where you are in the adventure</h3>' +
    `<div style="margin:0 0 8px">${dots}</div>` +
    `<p class="hint" style="text-align:left;line-height:1.55;margin:0 0 6px"><strong>${cur.n} · ${escapeHtml(cur.name)}</strong><br>${cur.what}</p>` +
    '<p class="hint" style="text-align:left;line-height:1.5;margin:0 0 0">The choices on the Story screen lead you through each step in turn.</p>' +
    '<p class="hint" style="text-align:left;line-height:1.5;margin:10px 0 0;border-top:1px dashed var(--border);padding-top:8px">' +
    '<strong>Combat is not a step.</strong> A fight can break out at any point above — on the road, in the ruin, at the gate. It plays out right here on the Story screen, and then the story carries on where it was. Councils work the same way.</p>';
}

/* ============================================================================
   PLAY MODE — the app runs the session, turn by turn.
   ----------------------------------------------------------------------------
   Everything before this POINTED at tabs ("open the Journey tab and fill it in").
   Three rounds of feedback said the same thing: that is still homework. This screen
   DRIVES instead — it states what is happening in plain language, offers a handful of
   concrete choices, performs the underlying rolls/subsystems itself, narrates the
   outcome, and moves to the next moment. No rulebook, no tab-hunting, no jargon
   required to play a whole session.
   ============================================================================ */

let _playFeed = [];           // narration lines, newest last
let _playBusy = false;

let _playFeedN = 0;           // every line gets a number, so the story can be told one beat at a time
/* The story lines live in memory and belong to one hero. Switching heroes (the roster, a
   ready-made hero, a new blank one, the tutorial's practice hero) used to keep them, so a new
   hero's first screen read "Welcome back… you are on the road to Hall 8" from another hero's
   game (play-together 2026-12-27). Every path that changes the hero passes through here. */
let _playFeedHero = null;
function _playFeedOwn() {
  const id = (typeof activeCharId !== 'undefined') ? activeCharId : null;
  if (_playFeedHero === id) return;
  _playFeedHero = id;
  _playFeed = [];
  window._beatSeen = _playFeedN;
  window._playSceneKey = null;
}
function playSay(text, kind, plain) {
  _playFeedOwn();
  const item = { text, kind: kind || 'story', n: ++_playFeedN };
  _playFeed.push(item);
  if (_playFeed.length > 40) _playFeed.shift();
  // Asides are the app talking to the player ("Read those as a rumour…"), not events in the
  // hero's life. They stay on screen and out of the journal.
  if (kind === 'aside') return;
  // Everything the app narrates is also written into the Chronicle, so the journal
  // fills itself for a player who never opens that tab.
  // Every hero keeps a journal (solo or at a table); the entry's id lets the quill write right after it.
  try { if (typeof pushBlock === 'function') item.bid = pushBlock('auto', 'note', plain || _playPlainText(text), 'play'); } catch (e) {}
}

/* ---------- The quill on each beat (journal woven into play) ----------
   Tap the feather under a beat to write a line about it; it is saved in the Journal straight after
   that beat's own line and shown in the story in italics. The box suggests something to write about. */
const QUILL_SKILL = {
  Awareness: ['What did you notice?', 'What did you miss?'], Athletics: ['How did you manage it?', 'What went wrong — a slip, a fall?'],
  Hunting: ['How did you track it down?', 'How did the trail go cold?'], Explore: ['What way did you find?', 'Where did you go astray?'],
  Scan: ['What did you spot?', 'What slipped past your eyes?'], Lore: ['What did you remember?', 'What could you not recall?'],
  Riddle: ['How did you work it out?', 'What puzzled you?'], Persuade: ['What did you say to win them?', 'Why did your words fail?'],
  Courtesy: ['How did you show your respect?', 'What gave offence?'], Insight: ['What did you read in them?', 'What did they hide from you?'],
  Healing: ['How did you tend it?', 'What went wrong with the healing?'], Craft: ['How did you make or mend it?', 'What broke or would not fit?'],
  Song: ['What did you sing?', 'Why did the song fall flat?'], Enhearten: ['What did you say to lift their hearts?', 'Why did they lose heart?'],
  Awe: ['How did you command them?', 'Why were they not impressed?'], Travel: ['What was the road like?', 'What slowed you on the road?'],
  Battle: ['What did you see of the fight to come?', 'What did you misjudge?']
};
function _quillPrompt(f) {
  if (f.write) return 'What happens now? Pick up the story where you left it.';
  const t = _playPlainText(f.text);
  if (/wound/i.test(t)) return 'What did the wound cost you?';
  if (/slain|falls|you got away|flee/i.test(t)) return 'How did the fight end?';
  if (/\b(hit|miss|attacks? you|blow)\b/i.test(t)) return 'How did the blow land?';
  // Three Oracle words are a prompt, not a skill roll: "Riddle" among them asked "How did you work it out?".
  if (/three words/i.test(t)) return /news/i.test(t) ? 'What is the news? Turn the three words into a rumour.' : 'What do you see here? Turn the three words into something real.';
  // A roll names its skill: ask about that, not a generic "How did you do it?", which read oddly
  // after tracking a lost quarry (play-together S12).
  { const m = t.match(/\b(Awareness|Athletics|Hunting|Explore|Scan|Lore|Riddle|Persuade|Courtesy|Insight|Healing|Craft|Song|Enhearten|Awe|Travel|Battle)\b/);
    if (m && !/\b(hit|miss|attacks? you|blow)\b/i.test(t)) {
      const bad = /fail|goes against|no progress|not enough|falls short/i.test(t);
      const Q = QUILL_SKILL[m[1]]; if (Q) return bad ? Q[1] : Q[0];
    } }
  if (/unseen|noticed|stealth/i.test(t)) return /noticed/i.test(t) ? 'Who saw you, and what now?' : 'How did you slip by?';
  if (/arriv|you reach|safe again/i.test(t)) return 'What do you see as you arrive?';
  if (/night|rest|camp/i.test(t)) return 'What happened in the night?';
  if (/oracle|telling|\b(yes|no)\b/i.test(t)) return 'What does that answer mean for you?';
  if (/council|persuad|won over|listener/i.test(t)) return 'What was said?';
  if (/road|march|stretch|days?\b|journey/i.test(t)) return 'What was the road like?';
  if (/fail|goes against|no progress/i.test(t)) return 'What went wrong?';
  if (/success|you do it|made it/i.test(t)) return 'How did you do it?';
  return 'What happened, in your own words?';
}
function _beatHtml(f, cls) {
  const block = f.kind === 'event' || /<(div|p|ul|ol|table)\b/i.test(String(f.text));
  const body = f.kind === 'event' ? f.text : _rollPills(f.text);
  const old = /beat-old/.test(cls || '');
  const notes = f.notes || [];
  // "Welcome back" is an aside but carries a feather: after reopening it is the only line on the
  // Story screen, and there was nowhere to write (play-together S33). Its words go to the end of the chapter.
  const quiet = f.kind === 'aside' && !f.write;
  const q = (quiet || !f.n) ? '' :
    `<button type="button" class="beat-quill${notes.length ? ' has' : ''}" onclick="event.stopPropagation();playQuill(${f.n})" aria-label="Write in your journal about: ${escapeHtml(_playPlainText(f.text).slice(0, 40))}" title="Write about this"><svg class="ic" aria-hidden="true"><use href="#i-feather"/></svg><span>Write</span></button>`;
  // A spark beside the feather, on the lines on screen: three words, or a name (play-together 2026-12-27).
  const sk = (old || quiet || !f.n) ? '' :
    `<button type="button" class="beat-quill beat-spark" data-spark-kind="words" onclick="event.stopPropagation();playSpark(${f.n},'words')" aria-label="Give me words for this moment" title="Three words from the Lore Table to spark an idea"><svg class="ic" aria-hidden="true"><use href="#i-sparkles"/></svg><span>Words</span></button>` +
    `<button type="button" class="beat-quill beat-spark" data-spark-kind="name" onclick="event.stopPropagation();playSpark(${f.n},'name')" aria-label="Give me a name for someone here" title="A name from the books' lists"><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg><span>Name</span></button>`;
  const line = block ? `<div class="${cls || ''}">${body}${q}${sk}</div>` : `<p class="${cls || ''}">${body}${q}${sk}</p>`;
  const nhtml = notes.map(t => `<div class="beat-note${old ? ' nb-old' : ''}">${escapeHtml(t)}</div>`).join('') +
    (f.sparks || []).map(t => `<div class="beat-spark-out${old ? ' nb-old' : ''}">${t}</div>`).join('');
  const box = (!old && window._playQuillN === f.n) ?
    `<div class="quill-box" onclick="event.stopPropagation()" onkeydown="event.stopPropagation()">
       <textarea id="play-quill-ta" rows="2" placeholder="${escapeHtml(_quillPrompt(f))}" aria-label="Write about this moment" oninput="window._playQuillDraft=this.value"></textarea>
       <div class="qb-row">${_quillIsGuided(f.n) ? '<button type="button" class="btn btn-quiet" data-bot="guided-skip-box" onclick="guidedSkipWrite()">Skip — next turn</button>' : '<button type="button" class="btn btn-quiet" onclick="playQuillCancel()">Cancel</button>'}<button type="button" class="btn btn-secondary" onclick="playQuillSave(${f.n})">Save to journal</button></div>
     </div>` : '';
  return line + nhtml + box;
}
/** The writing box a guided turn opened: its Cancel is "Skip — next turn" (beginners: "Is writing required? There is no Skip here"). */
function _quillIsGuided(n) { try { const t = sagaState().turn; return !!t && t.step === 'write' && t.wn === n && !window._guidedOff && turnLineOn(); } catch (e) { return false; } }
function playQuill(n) {
  window._playQuillN = n; window._playQuillDraft = ''; window._playQuillFocusNext = true;
  if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
  renderPlay();
}
function playQuillCancel() { window._playQuillN = null; window._playQuillDraft = ''; renderPlay(); }
function playQuillSave(n) {
  const ta = document.getElementById('play-quill-ta');
  const text = String((ta && ta.value) || window._playQuillDraft || '').trim();
  const f = _playFeed.find(x => x.n === n);
  if (!text) { showToast('Write something first — the line is empty.'); const t = document.getElementById('play-quill-ta'); if (t) t.focus(); return; }
  if (text && f) {
    journalWriteAfter(f.bid, text);
    (f.notes = f.notes || []).push(text);
    // A written line closes the turn (its note sends the turn line back to Want); five teach it.
    try { const sg = sagaState(); sg.turns = (parseInt(sg.turns) || 0) + 1; saveCharacter(); } catch (e) {}
    if (typeof sfx === 'function') try { sfx('page'); } catch (e) {}
  }
  window._playQuillN = null; window._playQuillDraft = '';
  renderPlay();
}

/** HTML the Play tab narrates → the plain prose the Chronicle stores.
    Stripping tags alone left `&#39;` in the journal and welded sentences together where a
    <br> had been the only separator, so strip to text and then decode the entities. */
function _playPlainText(html) {
  const withBreaks = String(html == null ? '' : html)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6])>/gi, ' ')
    .replace(/<[^>]+>/g, '');
  let out = withBreaks;
  try {
    const d = document.createElement('textarea');
    d.innerHTML = withBreaks;
    out = d.value;
  } catch (e) {
    out = withBreaks
      .replace(/&#0*39;|&apos;|&#x0*27;/gi, "'")
      .replace(/&quot;|&#0*34;/gi, '"')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
      .replace(/&amp;/gi, '&');
  }
  return out.replace(/[ \t]+/g, ' ').trim();
}

function playClearFeed() { const kept = _playFeed.filter(f => f.keep); kept.forEach(f => { delete f.keep; f.kind = 'story'; }); _playFeed = kept; }

/** Open a fresh Chronicle scene at a natural break in the Play loop. A whole campaign played from
    ▶ Play used to land in one undifferentiated scene, because nothing here ever started a new one. */
function playScene(title) {
  if (typeof ensureActiveScene !== 'function' || typeof journal === 'undefined' || !journal) return;
  try {
    const cur = ensureActiveScene();           // guarantees journal.scenes/clock are usable
    if (title && cur && cur.title === String(title).trim()) return;   // already in this chapter
    // A chapter nothing was written in gives way to the next: one adventure left four empty
    // chapters (two "— afterwards", an empty council) in the Journal (playtest 6, L4).
    if (cur && title && !(journal.entries || []).some(b => b.sceneId === cur.id)) {
      // …and when the chapter before it already has this title, carry on in that one: an empty
      // long-task chapter between two "At Bree — afterwards" left the title twice (panel 2026-12-26).
      const idx = journal.scenes.indexOf(cur), prev = idx > 0 ? journal.scenes[idx - 1] : null;
      if (prev && prev.title === String(title).trim()) {
        journal.scenes.splice(idx, 1); journal.activeSceneId = prev.id; saveJournal();
        if (typeof renderChronicle === 'function') renderChronicle();
        return;
      }
      cur.title = String(title).trim(); cur.date = { ...journal.clock }; cur.ts = nowStamp(); cur.state = captureState(); cur.adv = _curAdv();
      saveJournal();
      if (typeof renderChronicle === 'function') renderChronicle();
      return;
    }
    const sc = { id: genCharId(), title: String(title || '').trim() || `${ordinal(journal.clock.day)} ${journal.clock.month}`,
                 date: { ...journal.clock }, ts: nowStamp(), state: captureState(), adv: _curAdv() };
    journal.scenes.push(sc);
    journal.activeSceneId = sc.id;
    saveJournal();
    if (typeof renderChronicle === 'function') renderChronicle();
  } catch (e) {}
}

/* ---- the moment-to-moment script ---------------------------------------- */

/** "a Awareness roll" — the app names skills that start with a vowel. */

function _playSituation() {
  const s = sagaState();
  const where = char.safeHaven || 'your home';
  switch (s.step) {
    case 'haven': {
      const jh = char.journey || {};
      if (jh.active) return { title: 'On the road' + (jh.destination ? ' to ' + (jh.destination) : ''),
        text: `A journey is already under way — <strong>${parseInt(jh.currentHex) || 0}</strong> of <strong>${parseInt(jh.totalHexes) || 0}</strong> stretches covered. ` +
              'Tap <strong>Back to the road</strong> to carry on with it.' };
      return { title: 'At ' + (where),
        text: 'Safe, for now. ' +
              (typeof isMoria === 'function' && isMoria()
                ? (moriaBandReady()
                    ? `Your Band: <strong>${missionAllies().filter(a => !a.outOfAction).length}</strong> dwarves ready${char.mission && char.mission.active ? ', the mission planned' : ' — the mission is not planned yet'}. `
                    : 'You have no Band yet. In Moria nobody goes into the dark alone. ')
                : '') +
              (typeof isMoria === 'function' && isMoria()
                ? ((char.mission && char.mission.objective) ? balinWord('Balin\'s mission for you: ', 'Your mission: ') + '<em>' + escapeHtml(char.mission.objective) + '</em>'
                    : balinWord('Balin has no mission for you yet — plan one, and it will be rolled for you.', 'You have set no mission yet — plan one, and it will be rolled for you.'))
                : (s.premise ? 'Your errand: <em>' + escapeHtml(s.premise) + '</em>' : 'No errand yet. Ask around.')) };
    }
    case 'journey':
      const j = char.journey || {};
      return { title: 'On the road' + (j.destination ? ' to ' + (j.destination) : ''),
        text: j.active
          ? _playRoadLine(j) +
            (_playEventDue() ? ' <strong style="color:var(--error-text)">The road has something waiting for you here.</strong>' : '')
          : (j.destination
              ? 'The road is behind you — you finished this journey on the Journey tab. Tap <strong>We have arrived</strong> to carry on.'
              : 'Ready to travel.') };
    case 'location':
      const j2 = char.journey || {};
      const chm = _playChamberHere();
      return { title: 'At ' + (j2.destination || 'the place you came to'),
        text: (typeof isMoria === 'function' && isMoria())
          ? (chm ? escapeHtml(chamberLine(chm)) + (_chamberBandOpen(chm) && !chm.met ? ' <strong>An Orc-band holds it.</strong>' : '')
                 : 'You have come into the deep places. In Moria you explore <strong>chamber by chamber</strong> — tap <strong>Go on to the next chamber</strong> to see what lies ahead.')
          : (sagaState().actedAt === _playPlaceKey() ? `You are at ${escapeHtml(j2.destination || 'the place you came to')}, where your errand led you.` : 'You have arrived. This is where your errand led you.') };
    case 'home': {
      const jh2 = char.journey || {};
      return { title: 'The road home',
        text: jh2.active
          ? _playRoadLine(jh2) +
            (_playEventDue() ? ' <strong style="color:var(--error-text)">The road has something waiting for you here.</strong>' : '')
          : 'You turn for home.' };
    }
    case 'fellowship':
      return { title: 'Safe again, at ' + (where),
        text: 'The adventure is over. Rest, grow, and let the Shadow ebb.' };
  }
  return { title: 'Somewhere', text: '' };
}

/** The one line under the road's title: Travel Fatigue so far, when there is any. Distance and
    day are the map's caption — they used to be printed here as well, and again in every march. */
function _playRoadLine(j) {
  const tf = parseInt(j.travelFatigue) || 0;
  return tf ? `Travel Fatigue so far: <strong>${tf}</strong> — it lands on you when you arrive.` : '';
}

function _playRetiredSituation() {
  return { title: (char.name || 'Your hero') + ' has left the story',
    text: escapeHtml(char.retiredReason || 'This hero is retired from play.') +
          '<br><br>Nothing more is asked of them. Their tale is on the Hero page, and your journal keeps what they did.' };
}

/** At 0 Endurance a hero can do nothing: no story action, roll or road. Says why, returns true. */
function _playDownGuard() {
  if (typeof heroDown !== 'function' || !heroDown()) return false;
  if (heroDying()) showToast('You are Dying. ' + dyingLine(), char.dyingSaveFailed ? null : { label: 'Save your life', fn: () => playFirstAid() });
  else showToast('You are unconscious — you can do nothing until you come round.', { label: 'Come round', fn: () => heroComeRound() });
  return true;
}

function _playChoices() {
  const C = (label, fn, hint) => ({ label, fn, hint });
  // At 0 Endurance nothing else is the right move. Lead with the things that fix it.
  const lead = [];
  if (heroDying()) {
    if (!char.dyingSaveFailed) lead.push(C('🩹 Save your life — a HEALING roll', 'playFirstAid()', 'One roll, within the hour, or you perish. A success brings you round at 1 Endurance.'));
    lead.push(C('✝ They do not survive', 'sagaEnd()', char.dyingSaveFailed ? 'The Healing roll failed, and there is no time for another.' : 'The tale ends here.'));
  } else if (heroDown()) {
    lead.push(C('⏳ Come round', 'heroComeRound()', 'An hour later you wake with 1 Endurance.'));
  } else if (char.wounded && !char.firstAidDone) {
    lead.push(C('🩹 Tend the wound', 'playFirstAid()', char.injuryKind === 'moderate'
      ? 'A Moderate Injury closes in a few hours; a night\'s rest will see it gone.'
      : 'A HEALING roll takes days off the mending.'));
  }
  // Things the rules owe the hero lead too: they lived only inside the Character tab's Edit
  // form, so a player who never opened Edit never saw them.
  lead.unshift(...owedChoices(C, { noMilestones: true }));
  // Whatever is running on another tab leads here, so Play never forgets a fight, a council or a
  // task you started (it used to carry on as if nothing were happening).
  if (!char.retired) {
    const standing = _playFoesStanding();
    if (standing && !_playFightable()) lead.unshift(C('⚔️ Back to the fight', "playGoTab('combat')", `${standing} foe${standing === 1 ? '' : 's'} still standing.`));
    if (char.council && char.council.active) lead.push(C('🗣 Back to the council', "playOpenScene('council')", _namedOr(char.council.topic, 'The council is still in session.')));
    if (char.skillEndeavour && char.skillEndeavour.active) lead.push(C('🛠 Back to the task', "playOpenScene('endeavour')", _namedOr(char.skillEndeavour.task, 'The task is not done yet.')));
  }
  // At 0 Endurance the story waits: only the choices above (save your life / come round) remain.
  const all = lead.concat(heroDown() ? [] : _playStepChoices());
  // The Oracle is always one tap away on Play: a yes/no question, with the odds you choose.
  if (!char.retired && !all.some(c => c.fn === 'playAsk()')) all.push(C('🔮 Ask the Oracle', 'playAsk()', 'A yes/no question for the world — you choose the odds.'));
  // Ending the saga goes last, behind More: stopping for the night looked like ending the tale,
  // which was the third of four cards at home (panel 2026-12-26). Stopping for tonight is on
  // every Story screen, under the cards.
  const endIdx = all.findIndex(c => c.fn === 'sagaEnd()');
  if (endIdx >= 0) { const [e] = all.splice(endIdx, 1); all.push(Object.assign({}, e, { more: true })); }
  return all;
}
/** What the rules owe the hero right now — a Bout of Madness, a Revelation Episode, a Reward or
    Virtue from a rank already paid for. One list, shown on the Story screen and on the hero sheet. */
function owedChoices(C, opts) {
  C = C || ((label, fn, hint) => ({ label, fn, hint }));
  if (char.retired) return [];
  const out = [];
  if (char.pendingPierce && !window._pierceAsking) out.push(C(`🗡️ Answer the Piercing Blow`, 'resolvePendingPierce()', `The ${escapeHtml(char.pendingPierce.foe)}'s blow found a gap before you stopped. Roll your Protection, or take the Wound.`));
  if (char.boutDue) out.push(C('🌑 Face the Bout of Madness', 'triggerBoutNow()', 'Your Shadow has filled your Hope — take a Flaw, and the Shadow clears.'));
  // Choosing "On my own" after a hand build raises the budget from 10 to 15: say so, and lead there.
  { const left = typeof peLeft === 'function' ? peLeft() : 0;
    if (left > 0) out.push(C(`📜 Spend ${left} creation point${left === 1 ? '' : 's'}`, 'openPeStep()', isSolo() ? 'Heroes who play alone get 15 creation points, not 10. These are still yours to spend on skills.' : 'You have creation points you never spent. Spend them on skills.')); }
  if (typeof isSolo === 'function' && isSolo() && typeof huntThreshold === 'function') {
    const hunt = huntThreshold(char), ea = parseInt(char.eyeAwareness) || 0;
    if (hunt > 0 && ea >= hunt) out.push(C('👁 The Eye finds you', 'rollRevelationEpisode()', `Eye Awareness ${ea} has reached the Hunt (${hunt}) — a Revelation Episode.`));
  }
  const r = parseInt(char.pendingRewards) || 0, v = parseInt(char.pendingVirtues) || 0;
  if (r) out.push(C(`🎁 Choose your Reward${r > 1 ? ` (${r})` : ''}`, 'openNewReward()', 'A rank of Valour you have already earned.'));
  if (v) out.push(C(`✨ Choose your Virtue${v > 1 ? ` (${v})` : ''}`, 'openNewVirtue()', 'A rank of Wisdom you have already earned.'));
  if (!opts || !opts.noMilestones) (Array.isArray(char.milestonesDue) ? char.milestonesDue : []).forEach((m, i) => {
    const award = [m.sp ? `+${m.sp} Skill` : '', m.ap ? `+${m.ap} Adventure` : ''].filter(Boolean).join(', ');
    out.push(C(`🏆 Claim milestone: ${m.name}`, `claimMilestone(${i})`, `${award} points, if it was a meaningful moment for your hero.`));
  });
  return out;
}
/* A milestone is a reward to claim, not the story's next step: on ▶ Play it sits in a quiet banner
   above the choices (it used to be the first, gold card, ahead of "Set out"). */
/** A Rune or an Eye on a story roll: roll Fortune / Ill-Fortune, or let it go. */
function playFortuneBanner() {
  const k = char.saga && char.saga.fortuneOffer; if (!k || char.retired) return '';
  const ill = k === 'eye';
  return `<div class="ms-banner fortune-banner" role="note"><div class="ms-row"><svg class="ic" aria-hidden="true"><use href="#${ill ? 'i-eye' : 'i-star'}"/></svg>` +
    `<span><strong>${ill ? 'An Eye on ' : 'A Gandalf Rune on '}${(char.saga.fortuneMore || []).length ? 'an earlier roll.' : 'that roll.'}</strong> <small>${ill ? 'You may roll on the Ill-Fortune table — a twist of bad luck the Enemy sends.' : 'You may roll on the Fortune table — a turn of good luck.'} ${ill ? 'Why choose bad luck? Because a setback makes the tale: the best stories are the ones where things go wrong.' : 'Why roll? Good luck rarely comes free of a story.'} It is up to you — worth it for the moments that matter.</small></span></div>` +
    `<div class="fb-acts"><button type="button" class="btn btn-secondary" onclick="playFortune(true)">${ill ? 'Roll Ill-Fortune' : 'Roll Fortune'}</button>` +
    `<button type="button" class="btn btn-quiet" onclick="playFortune(false)">Not this time</button></div></div>`;
}
function playFortune(roll) {
  const k = char.saga && char.saga.fortuneOffer; if (!k) return renderPlay();
  const more = char.saga.fortuneMore || [];
  char.saga.fortuneOffer = more.shift() || null; char.saga.fortuneMore = more;
  if (roll && typeof fortuneTableRoll === 'function') {
    const ill = k === 'eye', out = playTells(() => fortuneTableRoll(ill));
    const label = ill ? 'Ill-Fortune' : 'Fortune';
    playSay(`<strong>${label}:</strong> ${escapeHtml(out.entry.text)}`);
    render();
    if (ill && out.entry.roll === 6 && typeof chooseLostItem === 'function') {
      saveCharacter(); renderPlay();
      return chooseLostItem().then(n => { if (n) playSay(`You lose your <strong>${escapeHtml(n)}</strong>.`, 'aside'); saveCharacter(); renderPlay(); });
    }
  }
  saveCharacter(); renderPlay();
}
/** What earned each milestone, in the story's words (the list name stays under it). */
const MILESTONE_WHY = {
  'Accept a mission from a patron': 'You took up your errand',
  'Complete a patron\'s mission': 'You came home with your errand done',
  'Complete a meaningful journey': 'You reached the end of the road',
  'Face a Noteworthy Encounter (journey)': 'You met something on the road',
  'Face a Noteworthy Encounter during a journey': 'You met something on the road',
  'Participate in a Council': 'You held a council',
  'Overcome a tricky obstacle': 'You overcame a hard task',
  'Survive a dangerous combat': 'You won the fight',
  'Defeat a notable foe': 'You won the fight',
  'Face a Revelation Episode': 'The Eye found you, and you faced it',
  'Reach or reveal a significant location': 'You reached the place',
  'Achieve a mission or quest': 'The mission is achieved',
  'Survive a dangerous battle': 'You survived the battle'
};
function playMilestoneBanner() {
  const due = Array.isArray(char.milestonesDue) ? char.milestonesDue : [];
  if (!due.length || char.retired) return '';
  // Each milestone says what earned it, and can be claimed or let go: it used to wait with
  // only a Claim button, so "Accept a mission from a patron", earned the moment the errand was
  // taken, sat over the story from the first screen until claimed (owner, 2026-12-10).
  // Two or more fold into one line, so they do not stack up under the cards (understand 2026-12-24).
  const many = due.length > 1;
  return `${many ? `<details class="ms-fold"><summary class="ms-sum"><svg class="ic" aria-hidden="true"><use href="#i-trophy"/></svg> ${due.length} milestones you can claim <small>— tap to see</small></summary>` : ''}<div class="ms-banner" role="note">${due.map((m, i) => {
    const award = [m.sp ? `+${m.sp} Skill point${m.sp > 1 ? 's' : ''}` : '', m.ap ? `+${m.ap} Adventure point${m.ap > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
    const why = MILESTONE_WHY[m.name] || 'You reached a milestone';
    return `<div class="ms-item"><div class="ms-row"><svg class="ic" aria-hidden="true"><use href="#i-trophy"/></svg><span><strong>${escapeHtml(why)}.</strong> <small>A milestone: ${escapeHtml(m.name)}. Claim ${escapeHtml(award)} (experience you spend to improve your hero) if it felt like a real step in your story — it is your choice.</small></span></div>` +
      `<div class="ms-acts"><button type="button" class="btn btn-secondary ms-claim" data-bot="milestone-claim" onclick="claimMilestone(${i})" aria-label="Claim it — the milestone: ${escapeHtml(m.name)}">Claim it</button>` +
      `<button type="button" class="btn btn-quiet ms-skip" data-bot="milestone-skip" onclick="dismissMilestone(${i})" aria-label="Not this one — let the milestone go: ${escapeHtml(m.name)}">Not this one</button></div></div>`;
  }).join('')}</div>${many ? '</details>' : ''}`;
}
function _playFoesStanding() {
  try { const e = typeof enc === 'function' ? enc() : char.encounter; if (!e || e.active === false) return 0; return (e.foes || []).filter(f => !f.slain).length; } catch (e) { return 0; }
}
function playRollNote(label, total, tn, outcome, icons) {
  const panel = document.getElementById('panel-play');
  if (!panel || !panel.classList.contains('active') || !(char.saga && char.saga.started)) return;
  if (typeof tableActive === 'function' && tableActive()) return;
  const ok = /^SUCCESS/.test(String(outcome));
  playNote(`<strong>${escapeHtml(String(label).replace(/\s+[✨🌲★].*$/, ''))}</strong> — ${total} vs ${tn}: ` +
    (ok ? '<strong style="color:var(--success-text)">success</strong>' : '<strong style="color:var(--error-text)">failure</strong>') + (icons ? ` (${icons} ✦)` : '') + '.');
  if (typeof renderPlay === 'function') renderPlay();
}
function playGoTab(t) { if ((t === 'combat' || t === 'battle') && _playFightable()) t = 'play'; if (typeof _goTab === 'function') _goTab(t); }
/* ---------- Fights and Battles on ▶ Play ----------
   A fight (or a Moria Battle) is run inside Play: the Stance, the Encounter and the Battle cards are
   moved into Play while one is under way and moved back home when it ends or the Combat / Battle tab
   is opened. One set of cards, so every control, guard and renderer is the same as on its own tab. */
function _playFightable() {
  if (!(char.saga && char.saga.started) || char.saga.ended) return false;
  if (typeof tableActive === 'function' && tableActive()) return false;
  if (typeof encShared === 'function' && encShared()) return false;
  return true;
}
function _playFightOn() { return _playFightable() && !char.retired && (_playFoesStanding() > 0 || !!(char.battle && char.battle.active)); }
/* Councils, Skill Endeavours and the Fellowship Phase are scenes on ▶ Play in the same way: their
   cards are moved in while the scene is open (saga.scene) and home again when it closes. */
const PLAY_SCENES = {
  council:   { label: 'A council', ids: ['council-setup-card', 'council-active-card', 'council-log-card'], done: () => !!(char.council && !char.council.active && char.council.outcome) },
  endeavour: { label: 'A long, hard task', ids: ['se-setup-card', 'se-active-card', 'se-log-card'], done: () => !!(char.skillEndeavour && !char.skillEndeavour.active && char.skillEndeavour.outcome) },
  fp:        { label: 'The Fellowship Phase', ids: ['fp-wizard-box'], done: () => false },
  mfp:       { label: 'The Fellowship Phase', ids: ['band-fp-card'], done: () => false }
};
const FIGHT_IDS = ['battle-active-card', 'stance-card', 'encounter-card-wrap'];
function _playSceneNow() {
  if (!_playFightable()) return null;
  if (_playFightOn()) return 'fight';
  const k = sagaState().scene;
  return PLAY_SCENES[k] ? k : null;
}
function playOpenScene(kind) {
  if (!_playFightable()) return playGoTab(kind === 'endeavour' ? 'council' : kind === 'mfp' ? 'band' : kind);
  sagaState().scene = kind; saveCharacter();
  if (kind === 'council' || kind === 'endeavour') {
    // A new council or task from the story: anything finished earlier gives way (H1).
    _clearClosedCouncil('council'); _clearClosedCouncil('endeavour');
    const running = kind === 'council' ? (char.council && char.council.active) : (char.skillEndeavour && char.skillEndeavour.active);
    if (!running && typeof pickCouncilKind === 'function') pickCouncilKind(kind);
  }
  _goTab('play'); renderPlay();
  window.scrollTo(0, 0);
}
function playEndScene() {
  const k = sagaState().scene;
  if (k === 'fp' && document.getElementById('fp-wizard-box') && typeof fpState !== 'undefined' && fpState) { fpClose(); return; }
  sagaState().scene = null; saveCharacter(); renderPlay();
}
/** The setup tabs say so when what they hold is being played on ▶ Play, with one tap back there. */
const ON_PLAY_TABS = {
  combat:  () => _playFoesStanding() > 0 && 'This fight is being fought on the Story screen.',
  battle:  () => !!(char.battle && char.battle.active) && 'This battle is being led on the Story screen.',
  council: () => ((char.council && char.council.active) || (char.skillEndeavour && char.skillEndeavour.active)) && 'This is being played on the Story screen.',
  journey: () => !!(char.journey && char.journey.active) && 'This journey is being travelled on the Story screen.'
};
function renderOnPlayBanner(tab) {
  Object.keys(ON_PLAY_TABS).forEach(t => {
    const panel = document.getElementById('panel-' + t); if (!panel) return;
    let el = panel.querySelector(':scope > .on-play');
    const msg = (t === tab || tab === undefined) && _playFightable() ? ON_PLAY_TABS[t]() : '';
    if (!msg) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.className = 'card callout on-play'; panel.insertBefore(el, panel.firstElementChild); }
    const scene = t === 'council' ? ((char.council && char.council.active) ? "playOpenScene('council')" : "playOpenScene('endeavour')") : "_goTab('play')";
    el.innerHTML = `<span>${msg}</span><button type="button" class="btn" onclick="${scene}">Play it there</button>`;
  });
}
const _fightHomes = {};
function _placeFight() {
  const slot = document.getElementById('play-fight'); if (!slot) return false;
  const act = document.querySelector('.tab.active');
  const kind = (!act || act.dataset.tab === 'play') ? _playSceneNow() : null;
  const want = {};
  FIGHT_IDS.forEach(id => { want[id] = false; });
  Object.values(PLAY_SCENES).forEach(sc => sc.ids.forEach(id => { want[id] = false; }));
  if (kind === 'fight') { want['battle-active-card'] = !!(char.battle && char.battle.active); want['stance-card'] = want['encounter-card-wrap'] = _playFoesStanding() > 0; }
  else if (kind) PLAY_SCENES[kind].ids.forEach(id => { want[id] = true; });
  Object.keys(want).forEach(id => {
    const el = document.getElementById(id); if (!el) return;
    // a marker stays where the card lives, so it always goes back to exactly that place
    if (!_fightHomes[id] && el.parentNode !== slot) { const m = document.createComment('home:' + id); el.parentNode.insertBefore(m, el); _fightHomes[id] = m; }
    // A scene card on Play is always open: the Moria Fellowship Phase arrived folded, and its title
    // (a help term) opened help instead of unfolding it (playtest 6, L5).
    if (want[id]) { if (el.parentNode !== slot) slot.appendChild(el); el.classList.remove('collapsed'); const fb = el.querySelector(':scope > h3.card-title .card-fold'); if (fb) fb.setAttribute('aria-expanded', 'true'); }
    else if (el.parentNode === slot && _fightHomes[id]) _fightHomes[id].parentNode.insertBefore(el, _fightHomes[id]);
  });
  const on = !!kind;
  slot.hidden = !on;
  // What happens on a board (a fight, a council, a long task, a Fellowship Phase) is shown there and in
  // its log; coming back to the story should not replay it as beats to tap through (sweep 2026-12-10).
  if (on && typeof _playFeedN !== 'undefined') window._beatSeen = Math.max(window._beatSeen || 0, _playFeedN);
  const pp = document.getElementById('panel-play');
  if (pp) { pp.classList.toggle('in-fight', on); pp.dataset.scene = kind || ''; }
  window._playFightPlaced = on;
  window._playSceneKind = kind;
  _journalChapterFor(_playSceneNow());
  if (typeof renderBattleBoard === 'function') renderBattleBoard();
  if (typeof renderSceneBoard === 'function') renderSceneBoard();
  if (kind === 'fp' && typeof fpState !== 'undefined' && !fpState) { _fpEnsure(); fpRenderStep(); }   // after a reload
  if (!on) slot.classList.remove('show-numbers');
  return on;
}
/** The Journal follows the story: a fight, a council, a long task or a Fellowship Phase opens a chapter
    of its own, and the story after it opens another. Remembered on the saga so a reload does not repeat it. */
function _journalChapterFor(kind) {
  const s = sagaState(); if (!s.started || s.ended) return;
  if (window._bbHold) return;     // the battle board is still telling the last blow of the fight
  const prev = s.jKind || null; kind = kind || null;
  if (kind === prev) return;
  s.jKind = kind;
  if (kind === 'fight') {
    const foes = (enc().foes || []).filter(f => !f.slain).map(f => f.name);
    const names = [...new Set(foes)];
    playScene(char.battle && char.battle.active ? 'A battle' : names.length ? `A fight with ${names.slice(0, 2).join(' and ')}${names.length > 2 ? ' and others' : ''}` : 'A fight');
  } else if (kind === 'council') playScene(char.council && _namedOr(char.council.topic, '') ? `A council — ${char.council.topic}` : 'A council');
  else if (kind === 'endeavour') playScene(char.skillEndeavour && _namedOr(char.skillEndeavour.task, '') ? `A long task — ${char.skillEndeavour.task}` : 'A long, hard task');
  else if (kind === 'fp' || kind === 'mfp') playScene('The Fellowship Phase');
  else if (prev) { try { playScene(`${_playSituation().title} — afterwards`); } catch (e) {} }
  try { saveCharacter(); } catch (e) {}
}
/** Something that finished on another tab is told in the Play story too. */
function playNote(text) {
  if (typeof _playFeed === 'undefined' || !(char.saga && char.saga.started)) return;
  // Numbered like playSay's lines: an unnumbered line never counts as a new beat, so the story
  // kept showing the line before it as the latest ("The fight ends with you" hidden).
  _playFeed.push({ text, kind: 'story', n: ++_playFeedN });
  if (_playFeed.length > 40) _playFeed.splice(0, _playFeed.length - 40);
}

/** The choices offered while a journey is under way. ONE function for both legs: the outbound
    road and the road home run the same subsystem, and keeping two copies is exactly how the
    return leg ended up with no Journey Events at all while the outbound leg had them. */
function _playRoadChoices(C, homeward) {
  const jc = char.journey || {};
  const camp = C('🔥 Make camp', 'playRest()', 'Sleep the night: your Endurance comes back. Hope and Fatigue stay.');
  // An event due at this hex BLOCKS the road (the Journey tab enforces the same order).
  // Play used to sail past it entirely — `applyMarchingTestResult` sets `nextEventHex`
  // and nothing here read it, so a player taking "you never need the other tabs" at its
  // word never met a single Journey Event: the whole pressure mechanic of TOR2E travel.
  if (_playEventDue()) return [
    C('⚠️ Something happens on the road', 'playEvent()', 'Resolve it before you travel on.'),
    camp
  ];
  // A friendly encounter (a gathering, a sanctuary) leads with talk, the fight last; a hostile one
  // leads with the fight.
  if (jc.pendingScene) {
    const hostile = /confrontation|servants|enemy|ambush|foe/i.test(String(jc.pendingScene.detail || '') + ' ' + String(jc.pendingScene.name || ''));
    const ways = hostile ? SCENE_WAYS : SCENE_WAYS.filter(w => w[0] !== 'fight').concat(SCENE_WAYS.filter(w => w[0] === 'fight'));
    return ways.map(([k, l, h]) => C(l, `meetScene('${k}')`, h));
  }
  if (jc.pendingEventRoll && jc.pendingEventRoll.skill) return [
    C(`🎲 Roll ${jc.pendingEventRoll.skill}`, 'playEventRoll()', 'The road is asking something of you.'),
    C('↷ Let it happen', 'playEventSkip()', 'Skip the roll and take what comes.')
  ];
  const chamberNext = _playRoadChamberChoices(C);
  if (chamberNext) return chamberNext;
  // A Perilous Area set on the Journey tab (or by the map) adds its own events; Play offers them too.
  const peril = parseInt(jc.perilEventsRemaining) || 0;
  const perilC = peril > 0 ? [C(`⚠️ Face the perilous area (${peril} left)`, 'playPeril()', 'A Perilous Area brings extra Journey Events.')] : [];
  // Danger comes from the story, not a standing menu item: the card waits behind More, unless the
  // event just met names an enemy, when the fight leads (owner's choice 2026-12-26).
  const foeNamed = _eventNamesFoe(jc);
  const attack = Object.assign(C(foeNamed ? '⚔️ The enemy attacks!' : '⚔️ Something attacks!', 'playFight()', foeNamed ? 'The road has brought an enemy to you.' : 'Fights can break out on the road too.'), foeNamed ? {} : { more: true });
  if (foeNamed && !journeyPerilHolds(jc) && (parseInt(jc.currentHex) || 0) < (parseInt(jc.totalHexes) || 1)) return [attack, C('🥾 Travel onward', 'playTravel()', 'Leave it behind and cover ground.'), ...perilC, camp];
  // Inside a perilous area the road stops until its events are faced (Core Rules, Perilous Areas).
  if (journeyPerilHolds(jc)) return [C(`⚠️ Face ${jc.inPeril} (${peril} left)`, 'playPeril()', 'You cannot leave a perilous area until its events are faced.'), camp, attack];
  // At the end of the road there is no "onward": arriving leads.
  // A perilous place's extra events come before you arrive: the map promised them "when you get
  // there", and pressing "We have arrived" used to drop them unplayed.
  if ((parseInt(jc.currentHex) || 0) >= (parseInt(jc.totalHexes) || 1)) return peril > 0
    ? [C(`⚠️ The perilous area (${peril} left)`, 'playPeril()', 'It must be faced before you arrive.'), camp, attack]
    : homeward
      ? [C('🏠 We are safe again', 'playArriveHome()', 'You are home.'), camp, attack]
      : [C('🏁 We have arrived', 'playArrive()', 'The place you were making for is in sight.'), camp, attack];
  // Mid-road there is no "we have arrived": one tap used to skip the hexes, the days and the next
  // event (and still award the journey's milestone). The road is walked, or abandoned on the Journey tab.
  return homeward
    ? [C('🥾 Travel onward', 'playTravel()', 'Cover ground on the way back.'), ...perilC, camp, attack]
    : [C('🥾 Travel onward', 'playTravel()', 'Cover ground. The road may interrupt you.'), ...perilC, camp, attack];
}

function _playStepChoices() {
  const s = sagaState();
  const C = (label, fn, hint) => ({ label, fn, hint });
  // In Moria the errand IS the mission: once you are back, say how it ended, here in the story
  // (it used to be only on the Band tab, so the next adventure rolled a new errand over an open mission).
  const endMis = (typeof missionActive === 'function' && missionActive())
    ? [C('⛏️ End the mission', 'endMission()', 'Say how it went; the next plan starts from it.')] : [];
  // A retired hero takes no more actions. Play used to offer "⚔️ Something attacks!" to someone
  // the header was already labelling RETIRED.
  if (char.retired) return [
    C('📖 Read the ending', "document.querySelector('.tab[data-tab=character]').click()", char.retiredReason || 'This hero has left the story.'),
    C('👥 Play someone else', 'openRoster()', 'Switch to another hero, or make a new one.')
  ];
  switch (s.step) {
    case 'haven': {
      // A journey started on the Journey tab leaves the step on 'haven'. Say so here rather than
      // insisting the hero is "somewhere safe" while a march is under way.
      const jh = char.journey || {};
      if (jh.active) return [
        C('🥾 Back to the road', "playGoStep('journey')", `Your journey to ${jh.destination || 'somewhere'} is under way — ${parseInt(jh.currentHex) || 0}/${parseInt(jh.totalHexes) || 0} hexes.`),
        C('👂 Ask around for news', 'playAskAround()', 'The world tells you something you did not know.'),
        C('🌙 Rest here a while', 'playRest()', 'Sleep the night: your Endurance comes back, and somewhere safe 1 Fatigue lifts.')
      ];
      if (typeof isMoria === 'function' && isMoria() && (!moriaBandReady() || !(char.mission && char.mission.active))) return [
        C(moriaBandReady() ? '🗺️ Plan the mission' : '⛏️ Gather your Band', 'playSetOut()',
          moriaBandReady() ? 'How many go, how armed — it sets the Band\'s Dispositions and the Eye.' : 'In Moria you never go alone: roll the dwarves who travel with you.'),
        C('👂 Ask around for news', 'playAskAround()', 'The world tells you something you did not know.'),
        C('🌙 Rest here a while', 'playRest()', 'Sleep the night: your Endurance comes back, and somewhere safe 1 Fatigue lifts.')
      ];
      // The first card is the one the hint above the cards names: the news first, then the road.
      const news = C('👂 Ask around for news', 'playAskAround()', 'The world tells you something you did not know.'),
        go = C('🥾 Set out on the road', 'playSetOut()', 'Begin the journey to wherever this takes you.');
      return [
        ...(s.newsHeard ? [go, news] : [news, go]),
        C('🌙 Rest here a while', 'playRest()', 'Sleep the night: your Endurance comes back, and somewhere safe 1 Fatigue lifts.')
      ];
    }
    case 'journey': {
      const jc = char.journey || {};
      if (jc.active) return _playRoadChoices(C, false);
      // A journey finished on the Journey tab clears `active`. Without this branch the Play
      // tab offered only "Set out" and "Go back", and step 3 was unreachable from the very
      // surface that promises you never need another tab.
      if (jc.destination) return [
        C('🏁 We have arrived', 'playArrive()', 'You finished the road on the Journey tab — carry on from here.'),
        C('🥾 Set out somewhere else', 'playSetOut()', 'Pick a different destination.'),
        C('↩ Go back to the haven', "playGoStep('haven')", '')
      ];
      return [
        C('🥾 Set out on the road', 'playSetOut()', 'Choose where you are going.'),
        C('↩ Go back to the haven', "playGoStep('haven')", '')
      ];
    }
    case 'location': {
      // Look around first at a new place; once you have, the hint and the gold card move to Try something.
      const look = C('👀 Look around', 'playLookAround()', 'What is here? The dice suggest an answer.'),
        tryIt = C('🎯 Try something', 'playAttempt()', 'Search, climb, persuade, sneak — anything that could fail.');
      // Head home is an ordinary choice, never gold and never first: the app cannot know when the
      // errand is done. It led after any one good roll ("Our business here is done") and kept saying
      // "It went your way" after the story had turned against the hero (play-together 2026-12-27;
      // owner's choice). Pressing it asks "Did you do what you set out to do?".
      const homeCard = C('✅ Head home', 'playHeadHome()', 'When your errand is done, or you give it up.');
      return [
      ..._playMoriaChamberChoices(C),
      ...(s.lookedAt && s.lookedAt === _playPlaceKey() ? [tryIt, look] : [look, tryIt]),
      C('🔮 Ask a yes/no question', 'playAsk()', 'When you need the world to decide something.'),
      homeCard,
      C('🗣 Win someone over', "playCouncil('council')", 'A Council — when the stakes are social.'),
      C('🛠 A long, hard task', "playCouncil('endeavour')", 'A Skill Endeavour — search, build, mend over several tries.'),
      Object.assign(C('⚔️ Something attacks!', 'playFight()', 'Pick the foe; the fight is fought right here.'), { more: true }),
      // The Fatigue rule promises a sheltered night lifts 1, but a town offered no way to rest (panel 2026-12-26).
      C('🛏 Rest the night here', 'playRest()', 'Your Endurance comes back. A night somewhere sheltered and safe also lifts 1 Fatigue.'),
      // An errand can lead on from here: Bree → Sarn Ford used to mean going home first (playtest 7, L20).
      C('🥾 Travel on elsewhere', 'playSetOut()', 'Set out for another place before you go home.')
    ]; }
    case 'home': return (char.journey && char.journey.active)
      ? _playRoadChoices(C, true)
      : [
        // Arriving cleared the outbound journey, so "Travel onward" had nothing to travel and
        // answered "You are not travelling yet" every time. Set out for home instead.
        C('🥾 Set out for home', 'playSetOutHome()', 'Begin the road back.'),
        ...endMis
      ];
    case 'fellowship': return [
      // Once taken, it is not offered again until the next adventure ends (playtest 7, L18).
      ...(sagaState().fpTaken ? [] : [C('🌿 Take a Fellowship Phase', 'playFellowship()', 'Rest, recover Hope, spend experience.')]),
      ...endMis,
      C('▶ Begin the next adventure', 'playNextAdventure()', 'Back to the haven, with a new reason to leave.'),
      // Ending the saga lived only in the grey campaign line under the cards (understand 2026-12-24).
      C('📜 End the tale here', 'sagaEnd()', 'Your hero has done enough. Close the story — it can be reopened later.')
    ];
  }
  return [];
}

/* ---- the actions -------------------------------------------------------- */

async function playAskAround() {
  if (_playDownGuard()) return;
  const row = _randomLoreRow();
  const words = `${row.action} · ${row.aspect} · ${row.focus}`;
  try { const sg = sagaState(); if (sg.step === 'haven') sg.newsHeard = true; } catch (e) {}
  playSay(`You listen at the fire and in the doorways. The ${plainTerm('Oracle', 'dice that answer questions about the world')} gives three words for the news you hear: <strong>${escapeHtml(words)}</strong>.`);
  playSay(`<em>Read those as a rumour. If they mean nothing to you, tap again — that is allowed.</em>`, 'aside');
  renderPlay();
}

async function playAsk() {
  // How to find the question (play-together 2026-12-27: "How do I know what questions to ask"): ask
  // about something the hero could check here, start from a few openers, or take three words for an idea.
  const starters = ['Is there…', 'Did … happen here?', 'Can I see or hear…', 'Is someone…'];
  const chips = starters.map(t => `<button type="button" class="ask-chip" onclick="askStarter(${escapeHtml(JSON.stringify(t))})">${escapeHtml(t)}</button>`).join('');
  const q = await promptStyled('Ask the world a <strong>yes or no</strong> question about something your hero could <strong>check here</strong>: what is around them, not what they cannot know.<br><br>Phrase it so that <strong>“yes” is what your hero would want</strong>.' +
    `<div class="ask-help"><div class="ask-lead">Start with:</div><div class="ask-chips">${chips}</div>` +
    '<button type="button" class="btn btn-quiet ask-words" onclick="askWordsIdea(this)">Words for an idea</button><div class="ask-words-out" aria-live="polite"></div></div>',
    '', '🔮 Ask the Oracle', (() => { try { const w = (sagaState().turn || {}).want; return w ? `e.g. Is there something here that helps me ${w}?` : 'e.g. Is the gate unguarded?'; } catch (e) { return 'e.g. Is the gate unguarded?'; } })());
  if (q === null) return;
  // The odds band is the whole point of the Telling Table — the Oracle tab says so — and Play used
  // to hard-code Middling, so from here you could never ask an unlikely question.
  const chance = await showModal({
    title: '🔮 How likely is that?',
    message: `<em>${escapeHtml(q)}</em><br><br>Judge it from the story so far. The less likely, the higher the ${plainTerm('Feat die', 'the big twelve-sided die')} must roll.`,
    buttons: [
      { label: 'Almost certain', value: 'certain' },
      { label: 'Likely', value: 'likely' },
      { label: 'Middling', value: 'middling' },
      { label: 'Doubtful', value: 'doubtful' },
      { label: 'Unthinkable', value: 'unthinkable' }
    ]
  });
  if (!chance) return;
  _markActed();
  // The story line below is what goes into the journal — with the twist words. The table's own
  // rules line ("Telling Table (Middling) → NO (extreme result…)") is kept out of it: it read as
  // rules, and the twist words never reached the journal, so a reload lost them everywhere
  // (play-together 2026-12-27). The Oracle history still records the roll.
  const res = playTells(() => _tellingResult(q, chance));
  // A Rune or an Eye is an extreme answer with a twist; it only said "(extreme result or twist)"
  // with nothing to build the twist from (panel 2026-12-26). Three Oracle words prompt it.
  let tw = '', twPlain = '';
  if (res.r && (res.r.special === 'rune' || res.r.special === 'eye')) {
    const row = typeof _randomLoreRow === 'function' ? _randomLoreRow() : null;
    twPlain = ` ${res.r.special === 'rune' ? 'Yes — and more than you hoped' : 'No — and worse than that'}${row ? `: ${row.action} · ${row.aspect} · ${row.focus}` : ''}.`;
    tw = `<br><strong>${res.r.special === 'rune' ? 'Yes — and more than you hoped.' : 'No — and worse than that.'}</strong> ` +
      `${res.r.special === 'rune' ? 'Something else goes your way' : 'Something turns against you'}${row ? `: <strong>${escapeHtml(row.action)} · ${escapeHtml(row.aspect)} · ${escapeHtml(row.focus)}</strong> — decide what those words mean here` : ''}.`;
  }
  playSay(`You wonder: <em>${escapeHtml(q)}</em> <span style="opacity:.7">(${chance})</span><br>The answer is <strong>${res.answer}</strong>.${tw}`,
    'story', `You asked the Oracle: “${q}” (${chance}). The answer is ${twPlain ? twPlain.trim() : res.answer.charAt(0) + res.answer.slice(1).toLowerCase() + '.'}`);
  renderPlay();
}

/** An opener for the question box: it goes into the box, with the cursor at the gap. */
function askStarter(t) {
  const el = document.getElementById('styled-modal-input'); if (!el) return;
  // "Is there…" → "Is there |"; "Did … happen here?" → "Did | happen here?" (the gap keeps its spaces).
  const src = String(t), gap = src.indexOf('…');
  const end = gap === src.length - 1;
  const txt = end ? src.slice(0, gap).trimEnd() + ' ' : src.replace('…', '');
  el.value = txt; el.dispatchEvent(new Event('input')); el.focus();
  const at = end ? txt.length : gap;
  try { el.setSelectionRange(at, at); } catch (e) {}
}
/** Three Lore words inside the question box, to turn into a question. */
function askWordsIdea(btn) {
  const w = sparkWordsText(); const out = btn && btn.nextElementSibling; if (!out || !w) return;
  out.innerHTML = `<strong>${escapeHtml(w)}</strong> — what question do these words make you want to ask?`;
}
/** "What does it cost?" — three Oracle words for a failure's price, one tap away (a failure handed
    its cost back with no Oracle button, panel 2026-12-26). */
function _oracleCostBtn() { return '<button type="button" class="btn btn-quiet pt-cost" onclick="playOracleCost()">Ask the Oracle what it costs</button>'; }
function playOracleCost() {
  const row = typeof _randomLoreRow === 'function' ? _randomLoreRow() : null; if (!row) return;
  playSay(`<strong>What it costs:</strong> the Oracle gives <strong>${escapeHtml(row.action)} · ${escapeHtml(row.aspect)} · ${escapeHtml(row.focus)}</strong>. Decide what those words take from you here.`);
  renderPlay();
}
/* ---------- SPARKS — words and names wherever you are asked to imagine something ----------
   The owner, at a road event: "There is no spark I can roll on to get ideas on what happened?"
   (play-together 2026-12-27). One source each, so every place gives the same kind of answer:
   words come from the Lore Table (_randomLoreRow, Strider Mode / the Moria book), names from the
   books' lists for each people (NAMES). A spark is a prompt, never a rule, and is not journalled:
   the player's own line (the feather) is what goes into the journal. */
function sparkWordsText() {
  const r = typeof _randomLoreRow === 'function' ? _randomLoreRow() : null;
  return r ? [r.action, r.aspect, r.focus].filter(Boolean).join(' · ') : '';
}
/** A name from one people's list, built the way that people names itself (family name, or a
    Barding patronymic). generateRandomName uses the same builder for the hero's own name. */
function nameFromPeople(people, gender) {
  const data = (typeof NAMES !== 'undefined') && NAMES[people]; if (!data) return '';
  const g = (gender === 'female' || gender === 'male') ? gender : (Math.random() < 0.5 ? 'male' : 'female');
  let name = pickRandom(g === 'female' ? data.female : data.male);
  if (data.family) name += ' ' + pickRandom(data.family);
  else if (people === 'Bardings') name += ', ' + (g === 'female' ? 'daughter' : 'son') + ' of ' + pickRandom(data.male);
  return name;
}
/** Which people the name should come from; the last choice is offered first next time. */
async function askNamePeople() {
  const peoples = Object.keys(NAMES || {});
  const last = window._sparkPeople;
  const order = last && peoples.includes(last) ? [last].concat(peoples.filter(p => p !== last)) : peoples;
  const v = await showModal({ title: 'A name from which people?',
    message: 'Names come from the books\' own lists for each people. Pick the folk this person belongs to.',
    buttons: order.map((p, i) => ({ label: p, value: p, secondary: i > 0 })).concat([{ label: 'Cancel', value: null, cancel: true }]) });
  if (!v) return null;
  window._sparkPeople = v;
  return v;
}
/** Buttons for a form field or a card: the answer appears beside them, for the player to use. */
function sparkRowHtml(kinds) {
  const k = String(kinds || 'words').split(/\s+/);
  const b = (kind, icon, label, aria) => `<button type="button" class="btn btn-quiet spark-btn" data-spark-kind="${kind}" onclick="sparkInto(this,'${kind}')" aria-label="${aria}"><svg class="ic" aria-hidden="true"><use href="#${icon}"/></svg>${label}</button>`;
  return `<div class="spark-row">` +
    (k.includes('words') ? b('words', 'i-sparkles', 'Give me words', 'Give me words — three words from the Lore Table to spark an idea') : '') +
    (k.includes('name') ? b('name', 'i-users', 'Give me a name', 'Give me a name from one of the peoples of Middle-earth') : '') +
    (k.includes('patron') ? b('patron', 'i-scroll', 'What does my patron want?', 'What does my patron want? Rolls a Patron Quest') : '') +
    `<span class="spark-out" aria-live="polite"></span></div>`;
}
async function sparkInto(btn, kind) {
  const row = btn && btn.closest('.spark-row'); const out = row && row.querySelector('.spark-out'); if (!out) return;
  if (kind === 'name') {
    const p = await askNamePeople(); if (!p) return;
    out.innerHTML = `A name: <strong>${escapeHtml(nameFromPeople(p))}</strong> <small>(${escapeHtml(p)})</small>`;
  } else if (kind === 'patron') {
    const pk = (typeof patronKey === 'function') ? patronKey(char.patron) : char.patron;
    const qs = (typeof PATRON_QUESTS !== 'undefined') && pk && PATRON_QUESTS[pk];
    out.innerHTML = qs ? `${escapeHtml(char.patron)} wants: <strong>${escapeHtml(qs[Math.floor(Math.random() * 6)])}</strong>`
      : 'Your hero has no patron with a list of errands.';
  } else {
    out.innerHTML = `Words: <strong>${escapeHtml(sparkWordsText())}</strong> <small>— read them as you like; tap again for others.</small>`;
  }
  if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
}
/** Rows written into the page shell as <div class="spark-row" data-spark="words name"></div>. */
function initSparkRows(root) {
  (root || document).querySelectorAll('.spark-row[data-spark]').forEach(el => {
    const kinds = el.getAttribute('data-spark');
    const tmp = document.createElement('div'); tmp.innerHTML = sparkRowHtml(kinds);
    el.replaceWith(tmp.firstChild);
  });
}
/** On the Story screen a spark belongs to the line it is about, under it, like your own notes. */
function playSpark(n, kind) {
  const f = _playFeed.find(x => x.n === n); if (!f) return;
  const go = async () => {
    let t = '';
    if (kind === 'name') { const p = await askNamePeople(); if (!p) return; t = `A name: <strong>${escapeHtml(nameFromPeople(p))}</strong> <small>(${escapeHtml(p)})</small>`; }
    else t = `Words: <strong>${escapeHtml(sparkWordsText())}</strong> <small class="spark-how">— something your hero sees, hears or remembers</small>`;
    (f.sparks = f.sparks || []).push(t);
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
    renderPlay();
  };
  go();
}

function _markActed() { try { const sg = sagaState(); if (sg.step === 'location') sg.actedAt = _playPlaceKey(); } catch (e) {} }
async function playLookAround() {
  if (_playDownGuard()) return;
  _markActed();
  const row = _randomLoreRow();
  try { const sg = sagaState(); if (sg.step === 'location') sg.lookedAt = _playPlaceKey(); } catch (e) {}
  playSay(`You take the place in. The ${plainTerm('Oracle', 'dice that answer questions about the world')} gives three words for what stands out here: <strong>${escapeHtml(row.action)} · ${escapeHtml(row.aspect)} · ${escapeHtml(row.focus)}</strong>.`);
  playSay('<em>Turn each word into something your hero sees, hears or remembers here. They are a prompt, not a rule.</em>', 'aside');
  renderPlay();
}

/* Plain-language actions mapped to skills, so the player never picks a "skill" —
   they pick a thing a person would do. */
/* Each attempt says what success and failure MEAN for that attempt. "Move unseen — it doesn't"
   left the player asking whether they moved, or were seen, or neither. */
const PLAY_ATTEMPTS = [
  { label: '🔍 Search the place',        skill: 'Scan',      ok: 'You find what is here to be found.',        fail: 'You find nothing — or miss what matters.' },
  { label: '👁 Watch for danger',        skill: 'Awareness', ok: 'You spot the danger before it spots you.',  fail: 'You miss the signs. Trouble may catch you unawares.' },
  { label: '🧗 Climb, force or heave',   skill: 'Athletics', ok: 'You manage it — up, through or aside.',     fail: 'It is too much for you, or you slip.' },
  { label: '🤫 Move unseen',             skill: 'Stealth',   ok: 'You slip by unseen. No one notices you.',  fail: 'You are noticed — someone sees or hears you.' },
  { label: '🗣 Talk them round',         skill: 'Persuade',  ok: 'They come round to your view.',             fail: 'They are not convinced.' },
  { label: '📜 Remember a tale of this', skill: 'Lore',      ok: 'You remember something useful about it.',   fail: 'Nothing useful comes to mind.' },
  { label: '🧭 Find the way',            skill: 'Explore',   ok: 'You find the way.',                          fail: 'You lose your way.' },
  // Someone ELSE's hurts. Your own Wound is First Aid ("Tend the wound"), which has its own rules —
  // this row used to read "Tend a wound", sit beside it, and change nothing for the hero.
  { label: '🩹 Tend someone else',       skill: 'Healing',   ok: 'You ease their hurt — they are better for your care.', fail: 'Your care does not help them this time.' }
];

/* Every skill as something a hero does (play session S38: "I didn't know I need to use the Hunting
   skill"). `act` is the choice in Try something → Something else…; `for` is the short line under the
   skill on the hero's Skills page, so the list you roll from also says what each skill is for. Worded
   after the Rules tool's skill lines (REFERENCE.skills). */
const SKILL_CARD_ICON = { Awe: 'i-crown', Athletics: 'i-climb', Awareness: 'i-eye', Hunting: 'i-bow', Song: 'i-music', Craft: 'i-tools',
  Enhearten: 'i-flame', Travel: 'i-road', Insight: 'i-face-flat', Healing: 'i-bandage', Courtesy: 'i-chalice', Battle: 'i-swords',
  Persuade: 'i-chat', Stealth: 'i-hush', Scan: 'i-search', Explore: 'i-compass', Riddle: 'i-help', Lore: 'i-book' };
const SKILL_ACTIONS = {
  Awe:       { act: 'Impress or frighten someone',      for: 'impressing, frightening' },
  Athletics: { act: 'Climb, run, jump or swim',          for: 'climbing, running, jumping' },
  Awareness: { act: 'Watch for danger',                  for: 'noticing danger, ambushes' },
  Hunting:   { act: 'Follow tracks, or hunt for food',   for: 'tracks, hunting, food' },
  Song:      { act: 'Sing, play or recite',              for: 'music and verse' },
  Craft:     { act: 'Make or mend something',            for: 'making, mending' },
  Enhearten: { act: 'Cheer or rally someone',            for: 'cheering, rallying' },
  Travel:    { act: 'Endure a hard road',                for: 'long roads, the journey' },
  Insight:   { act: 'Read someone, sense their purpose', for: 'reading people' },
  Healing:   { act: 'Tend someone else\u2019s hurts',     for: 'treating wounds' },
  Courtesy:  { act: 'Be polite, mind the customs',       for: 'manners, first impressions' },
  Battle:    { act: 'Read a fight, plan an attack',      for: 'tactics, war' },
  Persuade:  { act: 'Argue your case or bargain',        for: 'convincing, bargaining' },
  Stealth:   { act: 'Sneak or hide',                     for: 'moving unseen' },
  Scan:      { act: 'Search for something hidden',       for: 'searching for details' },
  Explore:   { act: 'Find the way',                      for: 'finding the way' },
  Riddle:    { act: 'Solve a puzzle, or outwit someone', for: 'puzzles, wits, rumours' },
  Lore:      { act: 'Remember what is known of it',      for: 'history and legends' }
};

/* One line of colour after an attempt's result, so ten searches do not read the same (panel
   2026-12-26: "Search the place" ×10 gave two sentences). The result itself does not change.
   Every line is about the hero's own senses, effort or feeling, never a thing in the place: the app
   does not know where you are, so "the glint of steel among the trees" in a stone hall, or "their arms
   stay folded" for someone holding an axe, contradicted the player's scene and invented a fact they
   had not decided (play session S30). The player adds the concrete detail. */
const ATTEMPT_COLOUR = {
  Scan:      { ok: ['Your patience is rewarded.', 'There, just where a careless eye would pass over it.', 'You look again, more slowly, and there it is.'],
               fail: ['Whatever is here, it keeps itself hidden from you.', 'Your eyes slide over it.', 'You look and look, and learn nothing.'] },
  Awareness: { ok: ['Something is wrong here, and you know it a heartbeat early.', 'Every sense you have is suddenly awake.', 'You feel it before you see it.'],
               fail: ['Your thoughts were elsewhere.', 'All seems quiet. Too quiet, perhaps.', 'Nothing warns you.'] },
  Athletics: { ok: ['You find the strength, and it is done.', 'Your body does what you ask of it.', 'It is hard going, but you make it.'],
               fail: ['Your strength gives out.', 'You slip, and must try another way.', 'It is too much for you, for now.'] },
  Stealth:   { ok: ['A shadow among shadows.', 'You hold your breath, and no one notices.', 'You move without a sound.'],
               fail: ['A sound you made carries further than you meant.', 'You are seen.', 'A careless step gives you away.'] },
  Persuade:  { ok: ['Something in your words strikes home.', 'You find the right words.', 'Your words are heard, and weighed, and taken.'],
               fail: ['Your words do not reach them.', 'They hear you out, and are not moved.', 'Your words fall flat.'] },
  Lore:      { ok: ['An old rhyme comes back to you, word for word.', 'You recall a tale told long ago.', 'Something you once read comes back to you.'],
               fail: ['The memory is there, just out of reach.', 'If ever you heard of it, it is gone now.', 'The old tales are silent on this.'] },
  Explore:   { ok: ['You see the way through, as if it had waited for you.', 'You keep your bearings.', 'You find a way, and mark it well.'],
               fail: ['Every way looks like the last.', 'You lose your bearings.', 'You are not where you meant to be.'] },
  Healing:   { ok: ['Your hands know the work.', 'Your care does its work.', 'The worst of it eases under your hands.'],
               fail: ['The hurt is beyond your skill today.', 'You do what you can; it is not enough.', 'Your care is not enough this time.'] }
};
function _attemptColour(skill, ok) {
  const c = ATTEMPT_COLOUR[skill]; if (!c) return '';
  const a = ok ? c.ok : c.fail; return a[Math.floor(Math.random() * a.length)];
}
async function playAttempt() {
  if (_playDownGuard()) return;
  let pick = await showModal({
    title: '🎯 What do you do?',
    message: 'Pick the closest thing. The app works out which dice to roll.',
    buttons: PLAY_ATTEMPTS.map(a => ({ label: a.label, value: a.skill })).concat([
      { label: 'Another skill…', value: '_more', secondary: true },
      { label: 'Never mind', value: null, style: 'background:var(--btn-secondary-bg);color:white;border:1px solid var(--btn-secondary-bg);border-radius:var(--r-sm);padding:10px;font-size:var(--fs-md);cursor:pointer' }
    ])
  });
  if (!pick) return;
  // Another skill…: every skill, as something a hero does (S38). The common eight stay first.
  if (pick === '_more') {
    const base = ['Hunting', 'Craft', 'Insight', 'Riddle', 'Courtesy', 'Enhearten', 'Awe', 'Song', 'Battle', 'Travel',
      'Scan', 'Awareness', 'Athletics', 'Stealth', 'Persuade', 'Lore', 'Explore', 'Healing'];
    // Picture cards, your three best skills first (play session S50).
    const best = base.slice().sort((a, b) => ((_heroSkill(b) || {}).rating || 0) - ((_heroSkill(a) || {}).rating || 0)).slice(0, 3);
    const order = best.concat(base.filter(k => !best.includes(k)));
    const more = await showModal({
      title: 'What do you do?',
      message: 'Every skill, as something a hero does. Your best three come first.',
      grid: true,
      buttons: order.map(k => ({ label: `${SKILL_ACTIONS[k].act} · ${k}`, value: k, secondary: true, cls: 'skill-card' + (best.includes(k) ? ' best' : ''),
        html: `<svg class="ic" aria-hidden="true"><use href="#${SKILL_CARD_ICON[k] || 'i-dice'}"/></svg><strong>${k}</strong><small>${escapeHtml(SKILL_ACTIONS[k].for)}</small>` }))
        .concat([{ label: 'Never mind', value: null }])
    });
    if (!more) return;
    pick = more;
  }
  // A failed attempt is not simply tried again: Core Rules — a roll is repeated only when the
  // circumstances change. Until something else happens (another action, a rest, a new place),
  // the same attempt here waits (owner's choice 2026-12-26).
  const fa = sagaState().failedAt;
  if (fa && fa.skill === pick && fa.place === _playPlaceKey() && fa.n === _playFeedN) {
    const lbl = ((PLAY_ATTEMPTS.find(a => a.skill === pick) || {}).label || pick).replace(/^\S+\s/u, '');
    if (typeof showToast === 'function') showToast(`You just failed at “${lbl}”. Something has to change first — try another way, ask the Oracle, rest, or move on.`);
    return;
  }
  _markActed();
  const sk = _heroSkill(pick);
  await storyHope(pick);
  const r = _doInlineRoll(sk.rating, sk.favoured ? 'fav' : 'normal', sk.tn, `${pick} · ${(PLAY_ATTEMPTS.find(a => a.skill === pick) || {}).label || (SKILL_ACTIONS[pick] || {}).act || pick}`);
  const ok = String(r.outcome).startsWith('SUCCESS');
  // A roll that went your way at the place: the next hint offers the road home (understand 2026-12-24).
  const entry = PLAY_ATTEMPTS.find(a => a.skill === pick)
    || { label: '· ' + ((SKILL_ACTIONS[pick] || {}).act || pick), ok: (ROLL_MEANING[pick] || [])[0], fail: (ROLL_MEANING[pick] || [])[1] };
  // What happened, in words about this attempt; the dice as a pill after it.
  const said = ok ? (entry.ok || 'You succeed.') : (entry.fail || 'You fail.');
  const great = ok && r.icons ? ` ${r.icons >= 2 ? 'An extraordinary success' : 'A great success'} (${r.icons} ✦).` : '';
  playSay(`<strong>${escapeHtml(entry.label.replace(/^\S+\s/u, ''))}:</strong> ` +
    `<strong style="color:var(${ok ? '--success-text' : '--error-text'})">${escapeHtml(said)}</strong>${great} <em>${escapeHtml(_attemptColour(pick, ok))}</em> ${_pillText(pick, r.total, sk.tn, ok)}`);
  // In a guided turn the writing box is already open under the result: say it once (play session S44).
  if (_gtActive()) { if (!ok) playSay('<em>A failure should cost something: it takes far longer, someone notices, something is lost, or the way is shut.</em> ' + _oracleCostBtn(), 'aside'); }
  else playSay(ok
    ? '<em>Say what success looks like — in your head, or with the feather beside the line to write it down — then keep going.</em>'
    : '<em>Say what goes wrong (the feather beside the line writes it down). A failure should cost something or change the situation — it is not just "nothing happens". For example: it takes far longer than you hoped; someone notices you; something is lost or broken; or the way ahead is shut and you must find another.</em> ' + _oracleCostBtn(), 'aside');
  try { sagaState().failedAt = ok ? null : { skill: pick, place: _playPlaceKey(), n: _playFeedN }; saveCharacter(); } catch (e) {}
  renderPlay();
}

async function playTravel() {
  if (_playDownGuard()) return;
  if (!char.journey || !char.journey.active) {
    playSay('You are not travelling yet — tap <strong>Set out</strong> first and say where you are going.', 'aside');
    return renderPlay();
  }
  const j = char.journey;
  if (journeyPerilHolds(j)) {
    playSay(`You are in ${escapeHtml(j.inPeril)}. You cannot leave it until its events are faced.`, 'aside');
    return renderPlay();
  }
  const before = j.currentHex || 0, beforeDay = j.daysElapsed || 0;
  const sk = _heroSkill('Travel');
  await storyHope('Travel', marchingTravelDice(char.journey));
  const r = _doInlineRoll(marchingTravelDice(char.journey), sk.favoured ? 'fav' : 'normal', sk.tn, 'Travel · Marching Test');
  let ok = String(r.outcome).startsWith('SUCCESS');
  if (heroIsMiserable() && r.featSpecial === 'eye') ok = false;
  // Advance through the Journey tab's own Marching Test rule rather than a second,
  // incompatible one. Play used to move 2 hexes a press while a Marching Test moved
  // 3 + icons, so the same journey was two different lengths depending which tab you
  // were standing on — and one test could swallow a whole Play-tab road.
  const m = applyMarchingTestResult(ok, r.icons, `Feat ${r.featLabel}, total ${r.total ?? '★'}, ${r.icons} ✦, vs Heart TN ${sk.tn}`, true) || {};
  const gained = (j.currentHex || 0) - before, days = (j.daysElapsed || 0) - beforeDay;
  // How far and how long, then the dice pill. Where you stand on the road is the map's caption,
  // and the Travel Fatigue running total sits in the scene line — not repeated after every march.
  const dayWord = `${days} day${days === 1 ? '' : 's'}`;
  // Name the outcome: "Travel 12/12" with an Eye never said it had succeeded (panel 2026-12-26).
  // About the traveller, never the weather or the ground: "Rain turns the road to mud" fell in Moria too (S30).
  const mc = ok ? ['The way is kind to you.', 'You find a good pace.', 'Your legs remember the road.', 'The miles pass quickly.'] : ['A wrong turning costs you time.', 'Every step is hard won.', 'Weariness slows you.', 'The way fights you all day.'];
  playSay(`<strong>${ok ? 'Success' : 'Failure'}</strong> — ${ok ? 'you make good time' : 'the going is hard and slow'}. <em>${mc[Math.floor(Math.random() * mc.length)]}</em> ${gained} stretch${gained === 1 ? '' : 'es'} in ${dayWord}. ${_pillText('Travel', r.total, sk.tn, ok)}${_featNotes(r.featSpecial, ok)}`);
  if (m.peril) {
    playSay(`<strong>You enter ${escapeHtml(m.peril.area)}, a perilous area.</strong> The road stops here: ${m.peril.v} event${m.peril.v === 1 ? '' : 's'} to face before you can go on.`);
  } else if (j.currentHex >= (j.totalHexes || 1)) {
    playSay('<strong>The place you were making for is in sight.</strong>');
  }
  renderPlay();
}

/** Is a Journey Event due at the hero's current hex? (Mirrors the Journey tab's own gate.) */
function _playEventDue() {
  const j = char.journey;
  if (!j || !j.active) return false;
  if (j.pendingEventRoll && j.pendingEventRoll.skill) return false;   // already rolled up
  const next = j.nextEventHex;
  if (next === null || next === undefined) return false;
  return (j.currentHex || 0) >= next;
}

/** Resolve the waiting Journey Event, narrated into the Play feed. */
async function playEvent() {
  if (_playDownGuard()) return;
  if (!_playEventDue()) { playSay('Nothing is waiting on the road just now.', 'aside'); return renderPlay(); }
  const before = (char.journey.events || []).length;
  const origAlert = window.alert; window.alert = () => {};
  window._playTellsEvent = true;
  try { resolveJourneyEvent(); } finally { window.alert = origAlert; window._playTellsEvent = false; }
  const ev = (char.journey.events || [])[before];
  // Through _playPlainText, like everything else Play narrates: a bare tag-strip welded the
  // event's clauses into one run-on sentence, in the feed AND in the Chronicle.
  // One card — what happens, what is at stake, what to roll. The roll itself is the first choice
  // below, so the feed no longer repeats "it asks something of you".
  if (ev) playSay(journeyEventCard(ev), 'event', journeyEventPlain(ev));
  const pend = char.journey.pendingEventRoll;
  if (char.journey.pendingScene) playSay('<em>A noteworthy encounter — choose how you meet it below.</em>', 'aside');
  else if (!(pend && pend.skill)) playSay('<em>Nothing to roll for this one — say what it looks like, and travel on.</em>', 'aside');
  renderPlay();
}

/** Make the roll the event asked for, from Play. */
async function playEventRoll() {
  if (_playDownGuard()) return;
  const j = char.journey;
  if (!j || !j.pendingEventRoll) return renderPlay();
  const before = (j.events || []).length;
  if (j.pendingEventRoll.skill) await storyHope(j.pendingEventRoll.skill);
  await playTells(() => rollJourneyEvent());
  const line = (j.events || [])[(j.events || []).length - 1];
  if (line && (j.events || []).length > before) {
    const v = line.res;
    if (v) {
      const what = v.applied ? _sentence(_tidyApplied(v.applied)) : (!v.ok && v.noPenalty ? 'You simply miss the benefit.' : '');
      const evName = String(v.eventName || 'event').replace(/\s*[👁ᚱ]\s*$/u, '');
      // "the Despair goes your way" read oddly: the event is named first, then what the roll did.
      playSay(`${escapeHtml(evName)}: ${v.ok ? `your ${escapeHtml(v.skill)} roll succeeds.` : `your ${escapeHtml(v.skill)} roll fails.`} ${escapeHtml(what)} ${_pillText(v.skill, v.total, v.tn, v.ok)}`.replace(/\s+/g, ' ').trim());
    } else playSay(String(line.text).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
  }
  _playChamberAhead();
  renderPlay();
}
/** Once the event's roll is done, the chamber it led to is what comes next — say so. */
function _playChamberAhead() {
  const ch = (char.journey || {}).pendingChamber;
  if (!ch || ch.met) return;
  playSay(`<strong>Beyond it:</strong> ${escapeHtml(chamberLine(ch))}` +
    (_chamberBandOpen(ch) ? ` <strong>An Orc-band holds it:</strong> ${escapeHtml(_orcBandSummary(ch.band))}.` : ''));
}

function playEventSkip() {
  if (_playDownGuard()) return;
  const pend = char.journey && char.journey.pendingEventRoll;
  const eff = pend && JOURNEY_EVENT_ROLL_EFFECT[pend.eventKey];
  const applied = playTells(() => skipJourneyEventRoll());
  // A good event let go says what was missed: "Let it happen" on a Short Cut never said whether the
  // day was saved (panel 2026-12-26).
  // "Without the roll you do not get it (−1 day off the journey)" read as a penalty (play-together
  // S10): say plainly that a good thing was missed and nothing was lost.
  const missed = !applied && eff && eff.label ? ` You miss what it offered (${escapeHtml(eff.label.replace(/^−1 day off the journey$/, 'a day saved on the journey'))}) — nothing is lost, you just do not gain it.` : '';
  playSay(pend ? `You let it pass without testing yourself against it — ${escapeHtml(/^the /i.test(pend.eventName || '') ? pend.eventName : 'the ' + (pend.eventName || 'event'))} takes its course${applied ? ': ' + _tidyApplied(applied) : ''}.${missed}`
               : 'You let it pass.');
  renderHud();
  _playChamberAhead();
  renderPlay();
}

/* ---------- Moria: the Band and the mission come before the road ----------
   In Moria a hero never sets out alone: the Band of dwarves goes too, and a mission is planned
   first (it sets the Band's Dispositions, its Readiness and how aware the Eye starts). Every way of
   starting a journey asks for both, and can do them on the spot. */
function moriaBandReady() { return ((char.band && char.band.allies) || []).some(a => !a.outOfAction); }
async function moriaReadyToTravel() {
  if (typeof isMoria !== 'function' || !isMoria()) return true;
  if (!moriaBandReady()) {
    const go = await showModal({
      title: 'Your Band comes first',
      message: 'In Moria you never go into the dark alone. Before any journey you gather your <strong>Band</strong> — dwarves of ' + balinWord('Balin\'s company', 'your company') + ' who travel and fight beside you, and who suffer the road with you.<br><br>Roll a Band of six now? You can rename them and see their Gifts on the Band page (Menu → Tools).',
      buttons: [
        { label: 'Roll my Band of six', value: 'roll' },
        { label: 'Take me to the Band page', value: 'band' },
        { label: 'Not now', value: null, cancel: true }
      ]
    });
    if (go === 'band') { requireStepGo('band', 'band-allies-card'); return false; }
    if (go !== 'roll') return false;
    addStartingBand();
    const names = (char.band.allies || []).map(a => a.name).filter(Boolean);
    if (typeof playSay === 'function' && char.saga && char.saga.started)
      playSay(`Your Band gathers: <strong>${names.map(escapeHtml).join(', ')}</strong>.`);
    showToast('Your Band of ' + names.length + ' is gathered.');
  }
  if (!char.mission || !char.mission.active) {
    const go = await showModal({
      title: 'Plan the mission',
      message: 'Before a Moria journey you plan the mission: how many go, how heavily armed, and what they are best at. That sets your Band\'s five <strong>Dispositions</strong>, its <strong>Readiness</strong>, and how aware the <strong>Eye</strong> is of you from the start.<br><br>A standard plan is a prepared Band, sized to the dwarves who go, with no speciality.',
      buttons: [
        { label: 'Use a standard plan', value: 'std' },
        { label: 'Plan it myself (the Band page)', value: 'band' },
        { label: 'Cancel', value: null, cancel: true }
      ]
    });
    if (go === 'band') { requireStepGo('band', 'band-mission-card'); return false; }
    if (go !== 'std') return false;
    const m = char.mission || (char.mission = {});
    m.size = missionSizeFor(missionAllies().length);   // sized to the dwarves who actually go
    if (!m.warGear) m.warGear = 'prepared';
    if (m.specialisation == null) m.specialisation = '';
    // The errand that sent you out is the mission; roll one only when there is none.
    const prem = (sagaState().premise || '').trim();
    if (!m.objective && prem && prem !== m.lastObjective) m.objective = prem;
    if (!m.objective) { const fk = _featKey(); m.objective = MISSION_OBJECTIVES[fk][(Math.floor(Math.random() * 6) + 1) <= 3 ? 0 : 1]; }
    const pv = applyMissionSetup(true);
    showToast(`Mission planned: ${m.objective}. Readiness ${pv.readiness} (TN ${20 - pv.readiness}), Eye ${pv.ea}.`);
  }
  return true;
}
/** Go straight to a card on a tab (the "Take me there" half of requireStep, without asking again). */
function requireStepGo(tabId, cardId) {
  if (typeof openNavGroup === 'function' && typeof navGroupOf === 'function') { const g = navGroupOf(tabId); if (g) openNavGroup(g.id); }
  const t = document.querySelector('.tab[data-tab=' + tabId + ']'); if (t) t.click();
  setTimeout(() => {
    const c = document.getElementById(cardId); if (!c) return;
    const card = c.closest('.card');
    if (card && typeof openCard === 'function' && card.classList.contains('collapsed')) openCard(card);
    c.scrollIntoView({ block: 'center' });
  }, 80);
}

async function playSetOut() {
  if (_playDownGuard()) return;
  // A journey begun on the Journey tab leaves saga.step on 'haven', so Play used to say "you are
  // somewhere safe" during a live march and then overwrite the whole thing — destination, hexes,
  // region, Forced March, mount and Peril — without a word. Never destroy a journey silently.
  const live = char.journey;
  if (live && live.active) {
    const covered = `${parseInt(live.currentHex) || 0} / ${parseInt(live.totalHexes) || 0} stretches`;
    const go = await showModal({
      title: '🥾 You are already on the road',
      message: `A journey to <strong>${escapeHtml(live.destination || 'somewhere')}</strong> is under way — ${covered} covered.` +
               '<br><br>Carry on with it, or abandon it and set out somewhere else? Abandoning discards its progress, region, mount and any Peril.',
      buttons: [
        { label: '▶ Carry on with this journey', value: 'keep' },
        { label: '🗑 Abandon it and set out anew', value: 'new' },
        { label: 'Cancel', value: null, cancel: true }
      ]
    });
    if (go !== 'new') {
      if (go === 'keep') { sagaState().step = 'journey'; saveCharacter(); renderPlay(); }
      return;
    }
  }
  if (!await moriaReadyToTravel()) return;
  // A newcomer knows no place to go: offer the towns nearest home, from the map (sweep 2026-12-10).
  const here0 = (sagaState().step === 'location' && char.journey && char.journey.destination) || (typeof homePlaceName === 'function' && homePlaceName()) || '';
  const moria = typeof isMoria === 'function' && isMoria();
  const near = !moria && typeof nearbyPlaces === 'function' ? nearbyPlaces(here0, 4) : [];
  const chips = near.length ? `<div class="place-chips" role="group" aria-label="Places near ${escapeHtml(here0)}">${near.map(n => `<button type="button" class="seg-chip" data-bot="place-chip" onclick="const t=document.getElementById('styled-modal-input');t.value=this.textContent;t.dispatchEvent(new Event('input'))">${escapeHtml(n)}</button>`).join('')}</div>` : '';
  const dest = await promptStyled(`Where are you going?${near.length ? ' Type a place, or pick one near you:' : ''}${chips}`, '', '🥾 Set out', 'e.g. the ruined watchtower');
  if (dest === null) return;
  // A Ranger's home is Bree: "Set out → Bree" made a four-day road from Bree to Bree (playtest 7, L2).
  // From where you stand: home, or the place an adventure took you (Travel on elsewhere, L20).
  const here = (sagaState().step === 'location' && char.journey && char.journey.destination) || (typeof homePlaceName === 'function' && homePlaceName()) || char.safeHaven || 'home';
  { const norm = x => String(x || '').toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').trim();
    if (here && norm(dest) && norm(dest) === norm(here)) {
      alertStyled(`You are in ${escapeHtml(here)} already. Name the place you are going to.`, 'You are here');
      return;
    } }
  // A place on the map has a known distance: offer it first, so a newcomer need not guess.
  const byMap = !moria && typeof mapStretches === 'function' ? mapStretches(here, dest) : null;
  const far = await showModal({
    title: 'How far is it?',
    message: (byMap ? `By the map, ${escapeHtml(dest)} is ${byMap} stretches from ${escapeHtml(here)}.` : 'Roughly. This only sets how many times you travel before you arrive.') + ' <small>A stretch is about a day\'s walk.</small>',
    buttons: [
      ...(byMap ? [{ label: `By the map — ${byMap} stretches`, value: byMap }] : []),
      // Only the usual answer stands out: five identical red buttons gave no lead (play-together S5).
      { label: 'Close by — a few days', value: 4, secondary: !!byMap },
      { label: 'A fair way — several days', value: 9, secondary: !!byMap },
      { label: 'Far — a long road', value: 18, secondary: !!byMap },
      // Moria's journeys are measured in the dark, not on the map of Middle-earth.
      ...((typeof isMoria === 'function' && isMoria()) ? [] : [{ label: '🗺 Plan it in full — map, mount, lands, peril', value: 'plan', secondary: true }]),
      { label: 'Cancel', value: null, cancel: true }
    ]
  });
  if (!far) return;
  if (far === 'plan') {
    // The Journey tab sets out the same road with everything the rules ask about; ▶ Play
    // picks it up the moment it starts (startJourney moves the story onto the road).
    playGoTab('journey');
    const d = document.getElementById('j-destination'); if (d) { d.value = String(dest).trim(); d.dispatchEvent(new Event('change', { bubbles: true })); }
    const o = document.getElementById('j-origin'); if (o && !o.value && typeof homePlaceName === 'function') o.value = homePlaceName();
    return;
  }
  const kind = await _askRoadKind(here, String(dest).trim());
  if (!kind) return;
  if (kind === 'roll' || kind === 'safe') {
    return playQuickRoad(here, String(dest).trim() || 'somewhere', far, kind, false);
  }
  const road = await _askRoadAlong();
  if (!road) return;
  let deeps = false;
  if (typeof isMoria === 'function' && isMoria()) {
    const where = await showModal({
      title: 'Where in Moria?',
      message: 'The Deeps and the Mines are harder going: your Marching Tests there lose 1 die.',
      buttons: [{ label: 'The upper halls', value: 'up' }, { label: 'The Deeps or the Mines', value: 'deep' }]
    });
    if (!where) return;
    deeps = where === 'deep';
  }
  // The same journey record the Journey tab keeps: it travels in the calendar's season and sets out
  // from the hero's home, so both tabs describe one road.
  const fromHere = here;
  char.journey = { active: true, origin: fromHere, destination: String(dest).trim() || 'somewhere',
    totalHexes: far, hardTerrainHexes: 0, road, currentHex: 0, season: calendarSeason(), region: _regionLabel(char.huntRegion || 'wild'),
    forcedMarch: false, mounted: false, deeps, roles: {}, travelFatigue: 0, daysElapsed: 0, events: [], nextEventHex: null };
  // "By the map" is the map's own road: keep it, so each event uses the land of its hex and the
  // perilous areas it crosses stop the march, as a road picked on the map does (panel 2026-12-26).
  if (byMap && far === byMap && typeof mapRouteFor === 'function') {
    const R = mapRouteFor(here, dest);
    if (R && R.hexes === far) {
      Object.assign(char.journey, { route: R.path, routeLands: R.lands, hardTerrainHexes: R.hard, perilRating: R.destPeril || 0 });
      const counts = {}; R.lands.slice(1).split('').forEach(k => { if (typeof MAP_LAND !== 'undefined' && MAP_LAND[k]) counts[k] = (counts[k] || 0) + 1; });
      const most = Object.keys(counts).sort((x, y) => counts[y] - counts[x])[0];
      if (most) char.journey.region = MAP_LAND[most];
      _armRoutePerils(char.journey);
    }
  }
  sagaState().step = 'journey';
  saveCharacter();
  playClearFeed();
  playScene(`The road to ${char.journey.destination}`);
  playSay(`You leave ${escapeHtml(fromHere)} for <strong>${escapeHtml(char.journey.destination)}</strong>. It is ${calendarSeason().toLowerCase()}.`);
  renderPlay();
}

async function playArrive() {
  if (_playDownGuard()) return;
  const dest = (char.journey || {}).destination || 'the place';
  const fatBefore = parseInt(char.fatigue) || 0;
  if (char.journey && char.journey.active) {
    // Run the real arrival — mount Vigour, the arrival TRAVEL roll, lingering Fatigue —
    // rather than a second, lesser version of it. Answer its own confirm yes, and decline
    // the "jump to the Chronicle" offer: in Play mode you stay here.
    const orig = window.confirmStyled;
    let call = 0;
    window.confirmStyled = async () => (++call === 1);
    const origAlert = window.alert; window.alert = () => {};
    let arrived;
    try { arrived = await arriveAtDestination(); } finally { window.confirmStyled = orig; window.alert = origAlert; }
    if (arrived === false) return;
  }
  sagaState().step = 'location';
  saveCharacter();
  playClearFeed();
  playScene(`At ${dest}`);
  playSay(`You reach <strong>${escapeHtml(dest)}</strong>.`);
  const fatGained = (parseInt(char.fatigue) || 0) - fatBefore;
  // Say how the road's Fatigue became what you carry: the road showed 8, the arrival said +7, and
  // nothing said the arrival Travel roll had shed one (sweep 2026-12-10).
  const ev = ((char.journey || {}).events || []).slice(-1)[0], arr = ev && ev.arr;
  if (arr && arr.travel > 0) {
    const shed = Math.max(0, (parseInt(arr.travel) || 0) - (parseInt(arr.left) || 0));
    const pill = arr.roll ? ' ' + _pillText('Travel', arr.roll.total, arr.roll.tn, arr.roll.ok) : '';
    playSay(`The road gathered <strong>${arr.travel} Travel Fatigue</strong>. ${shed ? `Your arrival roll shed ${shed}` : 'Your arrival roll shed none'}: you carry <strong>+${arr.left} Fatigue</strong>.${pill}`.replace(/\s+/g, ' '), 'aside');
    if (fatGained > 0) playSay('Fatigue makes you tire sooner (you are Weary when Endurance falls to your Load plus Fatigue). Each night somewhere sheltered and safe clears 1; a Fellowship Phase clears it all.', 'aside');
  } else if (fatGained > 0) playSay(`The road has left its mark: <strong>+${fatGained} Fatigue</strong>. Each night somewhere sheltered and safe clears 1; a Fellowship Phase clears it all.`, 'aside');
  renderPlay();
}

/** The Journey tab's region picker writes 'Free'/'Border'/'Wild'/'Shadow'/'Dark' and renders the
    value + " Land"; `char.huntRegion` is lower-case. Without this the return leg read "wild Land". */
function _regionLabel(r) {
  const k = String(r || 'wild').toLowerCase();
  return k.charAt(0).toUpperCase() + k.slice(1);
}

/** Reaching home ends the return journey properly. "🏠 We are safe again" used to just change
    the saga step, leaving `journey.active` true — so the Journey tab described a road the hero
    had finished walking for the rest of the campaign. */
async function playArriveHome() {
  if (_playDownGuard()) return;
  const home = (char.journey || {}).destination || char.safeHaven || 'home';
  const fatBefore = parseInt(char.fatigue) || 0;
  if (char.journey && char.journey.active) {
    const orig = window.confirmStyled;
    let call = 0;
    window.confirmStyled = async () => (++call === 1);     // yes to arrive, no to the Chronicle jump
    const origAlert = window.alert; window.alert = () => {};
    let arrived;
    try { arrived = await arriveAtDestination(); } finally { window.confirmStyled = orig; window.alert = origAlert; }
    if (arrived === false) return;
  }
  sagaState().step = 'fellowship'; sagaState().fpTaken = false;
  saveCharacter();
  playClearFeed();
  playScene(`Home at ${home}`);
  playSay(`You are home at <strong>${escapeHtml(home)}</strong>.`);
  const fatGained = (parseInt(char.fatigue) || 0) - fatBefore;
  if (fatGained > 0) playSay(`The road took its toll: <strong>+${fatGained} Fatigue</strong>.`, 'aside');
  renderPlay();
}

/** When to use the journey rules (Strider Mode, citing Core Rules p.109): "the rules for journey
    resolution should be used when travelling to a specific destination across dangerous lands. If
    there is enough uncertainty or danger to warrant a skill test, but the journey is not worthy of
    the full journey rules, you can see how you fare with a TRAVEL roll. For mundane travel within
    safe territory, or when returning home along the same path, the fate of your journey can be
    resolved without any rolls." Moria keeps its own journey rules. */
function _roadKindsOk() { return !(typeof isMoria === 'function' && isMoria()); }
async function _askRoadKind(from, to) {
  if (!_roadKindsOk()) return 'full';
  const where = from && to ? `The road from <strong>${escapeHtml(from)}</strong> to <strong>${escapeHtml(to)}</strong>. ` : '';
  return await showModal({
    title: 'What kind of road?',
    message: `${where}Dangerous lands are played out stretch by stretch (a stretch is about a day's walk), with things happening on the way. Some risk is settled with one roll; safe lands with none.<br><br><strong>Not sure?</strong> Choose <em>Dangerous lands</em> — the full journey, with its events.`,
    buttons: [
      { label: 'Dangerous lands — the full journey', value: 'full' },
      { label: 'Some risk — one roll to see how the road goes', value: 'roll', secondary: true },
      { label: 'Safe lands — no rolls', value: 'safe', secondary: true },
      { label: 'Cancel', value: null, cancel: true }
    ]
  });
}
/** A road settled without the journey rules: the days pass (one a hex, as on any road), and for a
    risky one a single TRAVEL roll says how you fare. The rules give a failed roll no fixed cost:
    what it means is for the story. */
async function playQuickRoad(from, to, hexes, kind, homeward) {
  const days = journeyDaysFor(hexes, { totalHexes: hexes, hardTerrainHexes: 0 });
  let rollLine = '';
  if (kind === 'roll') {
    const sk = _heroSkill('Travel');
    await storyHope('Travel');
    const r = _doInlineRoll(sk.rating, sk.favoured ? 'fav' : 'normal', sk.tn, 'Travel · the road');
    const ok = String(r.outcome).startsWith('SUCCESS');
    rollLine = (ok ? 'You make your way without trouble.'
      : '<strong>The road goes badly.</strong> What it costs is yours to decide — for example: a lost day, a soaked pack, an injury to pride, a bad night’s sleep. Or let the Oracle say. ' + _oracleCostBtn()) +
      ' ' + _pillText('Travel', r.total, sk.tn, ok);
  }
  const woundBefore = !!char.wounded;
  if (days > 0) advanceDays(days);
  const mended = woundBefore && !char.wounded;
  // Kept as a finished road, so the way back can be the same path, without rolls.
  char.journey = { active: false, origin: from, destination: to, totalHexes: hexes, hardTerrainHexes: 0,
    currentHex: hexes, season: calendarSeason(), region: _regionLabel(char.huntRegion || 'wild'),
    forcedMarch: false, mounted: false, roles: {}, travelFatigue: 0, daysElapsed: days, events: [], nextEventHex: null, quick: kind };
  sagaState().step = homeward ? 'fellowship' : 'location';
  if (homeward && char.patron && sagaState().errandDone !== false) offerMilestone('Complete a patron\'s mission', null);
  if (typeof logTimeline === 'function') logTimeline('journey', `Travelled from ${from} to ${to} (${days} day${days === 1 ? '' : 's'}, ${kind === 'roll' ? 'one Travel roll' : 'no rolls'})`);
  saveCharacter();
  playClearFeed();
  playScene(homeward ? `Home at ${to}` : `At ${to}`);
  playSay(`${kind === 'safe' ? 'The road runs through safe lands.' : 'The road holds some risk, but it is no great journey.'} ` +
    `<strong>${days} day${days === 1 ? '' : 's'}</strong> later you reach <strong>${escapeHtml(to)}</strong>.`);
  if (rollLine) playSay(rollLine);
  if (mended) playSay('Your wound mended on the way.');
  if (typeof renderHud === 'function') renderHud();
  renderPlay();
}

/** Any hero may go home along the same path without rolls (Core Rules p.109, quoted in Strider Mode). Moria keeps its
    own journey rules, so it is not offered there. Offered after a journey out. */
function _quietHomeOk() {
  const j = char.journey || {};
  return !(typeof isMoria === 'function' && isMoria()) && !j.active && (parseInt(j.totalHexes) || 0) > 0;
}
function playQuietHome(home, from) {
  const j = char.journey || {};
  const days = journeyDaysFor(parseInt(j.totalHexes) || 0, Object.assign({}, j, { forcedMarch: false }));
  const woundBefore = !!char.wounded;
  if (days > 0) advanceDays(days);
  const mended = woundBefore && !char.wounded;
  sagaState().step = 'fellowship'; sagaState().fpTaken = false;
  // Home is home, however you got there: the patron's errand is done (the road with rolls offered it).
  if (char.patron && sagaState().errandDone !== false) offerMilestone('Complete a patron\'s mission', null);
  if (typeof logTimeline === 'function') logTimeline('journey', `Went home from ${from} to ${home} by the same road (${days} day${days === 1 ? '' : 's'})`);
  saveCharacter();
  playClearFeed();
  playScene(`Home at ${home}`);
  playSay(`You go back the way you came. The road home passes without trouble: <strong>${days} day${days === 1 ? '' : 's'}</strong>, and you are home at <strong>${escapeHtml(home)}</strong>.`);
  if (mended) playSay('Your wound mended on the way.');
  if (typeof renderHud === 'function') renderHud();
  renderPlay();
}

/** The road back. Same journey machinery, pointed the other way. */
async function playSetOutHome() {
  if (_playDownGuard()) return;
  const home = (typeof homePlaceName === 'function' && homePlaceName()) || 'home';
  const from = (char.journey && char.journey.destination) || 'where you were';
  // "The way we came" is the last road only when it started at home. After travelling on
  // (Dale → Iron Hills → Dol Guldur), it offered the Iron Hills leg as the road to Dale (panel 2026-12-26).
  const norm = t => String(t || '').toLowerCase().replace(/^the\s+/, '').replace(/\s*\(.*\)\s*$/, '').trim();
  const lastFrom = (char.journey || {}).origin;
  const sameWay = !lastFrom || norm(lastFrom) === norm(home) || home === 'home';
  const quiet = sameWay && _quietHomeOk();
  const far = await showModal({
    title: 'The road home',
    message: `From ${escapeHtml(from)} to ${escapeHtml(home)}.<br><br>${quiet ? 'You know the way you came: you can go back <strong>without any rolls</strong> — the days pass and you are home. Or travel it again in full, with its events. If you go home <strong>by another road</strong>, say how far it is.'
      : sameWay ? 'The way you came, or another road — and how far is it?'
      : `You came here from ${escapeHtml(lastFrom)}, not straight from ${escapeHtml(home)} — how far is the road home?`}`,
    buttons: [
      // Strider Mode p.15: "For mundane travel within safe territory, or when returning home along
      // the same path, the fate of your journey can be resolved without any rolls."
      ...(quiet ? [{ label: 'The way we came — no rolls, just the days', value: 'quiet' }] : []),
      ...(sameWay ? [{ label: 'The way we came — travel it in full', value: 'same', secondary: quiet }] : []),
      { label: 'Another road — close by', value: 4, secondary: true },
      { label: 'Another road — several days', value: 9, secondary: true },
      { label: 'Another road — a long way', value: 18, secondary: true },
      { label: 'Cancel', value: null, cancel: true }
    ]
  });
  if (!far) return;
  if (far === 'quiet') return playQuietHome(home, from);
  const hexes = (far === 'same') ? (parseInt((char.journey || {}).totalHexes) || 9) : far;
  // The way you came keeps its road; a new road asks.
  let road = (far === 'same') ? ((char.journey || {}).road || 'none') : 'none';
  if (far !== 'same') {
    const kind = await _askRoadKind(from, home);
    if (!kind) return;
    if (kind === 'roll' || kind === 'safe') return playQuickRoad(from, home, hexes, kind, true);
    road = await _askRoadAlong();
    if (!road) return;
  }
  // "The way we came" means the same road: keep the outbound region rather than silently
  // re-rolling the hero into whatever their Hunt region happens to be. The Journey tab renders
  // `region + ' Land'`, so the value must be capitalised the way its own picker writes it.
  const outboundRegion = (char.journey || {}).region;
  const region = (far === 'same' && outboundRegion) ? outboundRegion : _regionLabel(char.huntRegion || 'wild');
  char.journey = { active: true, origin: from, destination: home,
    totalHexes: hexes, hardTerrainHexes: 0, road, currentHex: 0, season: calendarSeason(),
    region: region, forcedMarch: false, mounted: false, roles: {},
    travelFatigue: 0, daysElapsed: 0, events: [], nextEventHex: null };
  saveCharacter();
  playClearFeed();
  playScene(home && home !== 'home' ? `The road home to ${home}` : 'The road home');
  playSay(`You turn back for <strong>${escapeHtml(home)}</strong>.`);
  renderPlay();
}

/** A HEALING roll against the current injury, run from the Play tab. */
async function playFirstAid() {
  if (heroDying() && char.dyingSaveFailed) {
    playSay('The Healing roll has failed, and there is no time for another. Without help within the hour, your hero dies.', 'aside');
    return renderPlay();
  }
  if (heroDying()) {
    const sk = _heroSkill('Healing');
    await storyHope('Healing');
    const r = _doInlineRoll(sk.rating, sk.favoured ? 'fav' : 'normal', sk.tn, 'Healing · saving a life');
    const ok = String(r.outcome).startsWith('SUCCESS');
    const fa = applyFirstAidResult(ok, r.icons);
    playSay((ok ? `<strong>You are saved.</strong> An hour later you come round, with 1 Endurance. The Wound is still open: ${fa.after} day${fa.after === 1 ? '' : 's'} to mend.`
      : '<strong>The care is not enough.</strong> A failed Healing roll cannot be tried again in time: without help within the hour, your hero dies.') + ' ' + _pillText('Healing', r.total, sk.tn, ok));
    // The portrait is the only vitals display: redraw it, or it reads "Dying" until a reload.
    renderHud();
    return renderPlay();
  }
  if (!char.wounded) { playSay('You are not Wounded — there is nothing to treat.', 'aside'); return renderPlay(); }
  const days = parseInt(char.injuryDays) || 0;
  if (char.firstAidDone) {
    playSay('This wound has had its First Aid — a hero is given a successful First Aid only once. Now it mends with time and rest.', 'aside');
    return renderPlay();
  }
  if (days <= 0 || char.firstAidUsed) {
    // Nothing to roll: name the way out instead of a dialog.
    const kind = char.injuryKind || '';
    playSay(days <= 0
      ? (kind === 'moderate' ? 'This wound closes with a night\'s rest — choose <strong>Rest</strong>.'
        : 'There is no mending time to shorten. Rest under care, then mark the wound as passed from the vitals bar.')
      : 'You have already tended this wound today. Let a day pass, then try again.', 'aside');
    return renderPlay();
  }
  const sk = _heroSkill('Healing');
  await storyHope('Healing');
  const r = _doInlineRoll(sk.rating, sk.favoured ? 'fav' : 'normal', sk.tn, 'Healing · First Aid');
  const ok = String(r.outcome).startsWith('SUCCESS');
  const fa = applyFirstAidResult(ok, r.icons);
  playSay((fa.mended ? '<strong>The wound is mended.</strong> You are no longer Wounded.'
    : ok ? `You tend the wound: ${fa.before} → ${fa.after} days to mend.`
    : 'Your care does not help today. Try again tomorrow.') + ' ' + _pillText('Healing', r.total, sk.tn, ok));
  renderHud();
  renderPlay();
}

async function playRest() {
  if (_playDownGuard()) return;
  const before = parseInt(char.endCur) || 0, fatBefore = parseInt(char.fatigue) || 0;
  // Fatigue lifts by 1 for a night in a sheltered, safe refuge — any place off the road: an inn,
  // a hut, a friendly village as much as a Safe Haven. Camping in the wild lifts none.
  const st = sagaState().step, onRoad = !!(char.journey && char.journey.active);
  let haven = !onRoad && (st === 'haven' || st === 'fellowship');
  if (!onRoad && st === 'location' && fatBefore > 0) {
    const where = await showModal({ title: '🌙 Where do you rest?', message: 'A night somewhere sheltered and safe — an inn, a hut, a friendly village — lifts 1 Fatigue. Camping in the wild or in a draughty ruin lifts none.',
      buttons: [{ label: 'Somewhere sheltered and safe', value: 'haven' }, { label: 'Camped in the wild', value: 'wild' }, { label: 'Not now', value: null, cancel: true }] });
    if (!where) return;
    haven = where === 'haven';
  }
  const restAt = st === 'location' ? ((char.journey && char.journey.destination) || 'a safe place') : (typeof homePlaceName === 'function' ? homePlaceName() : (char.safeHaven || 'home'));
  playScene(onRoad ? 'Camp on the road' : haven ? `A night's rest at ${restAt}` : 'A night in the wild');
  // Told in the story: the rest used to end in a title-less dialog whose only button was "Got it".
  const r = await takeProlongedRest({ safeHaven: haven, noConfirm: true, quiet: true });
  const fatNow = parseInt(char.fatigue) || 0;
  const more = r ? [r.hope ? `Hope ${r.hope}.` : '', r.healed ? 'The wound has closed — you are no longer Wounded.' : '', r.injury || ''].filter(Boolean).join(' ') : '';
  playSay(`You rest through the night. Endurance ${before} → ${char.endCur}.` +
    (fatBefore > fatNow ? ` Fatigue ${fatBefore} → ${fatNow}.` : fatBefore > 0 ? ' <em>Your Fatigue stays — it lifts only for a night somewhere sheltered and safe, off the road.</em>' : '') +
    (more ? ' ' + more : '') +
    // Rest gives back Endurance, not Hope (only a hero at 0 Hope gets 1): say so, or a player
    // waits for Hope that never comes (understand 2026-12-24).
    ((parseInt(char.hopeCur) || 0) < (parseInt(char.hopeMax) || 0) && !(r && r.hope) ? ' <em>Hope does not come back with sleep — it returns in a Fellowship Phase.</em>' : ''));
  renderPlay();
}

/* ---------- Moria: explore chamber by chamber; orcs come as an Orc-band ----------
   The Moria Loremaster chapter builds the deep places one chamber at a time (the Random Chamber
   Generator) and its orcs as a Random Orc-Band. Both lived only on the Oracle tab, so a whole
   session on the Story screen never rolled either. Play now runs them where the story needs them. */
function _playChamberHere() {
  const j = char.journey || {};
  if (j.active && j.pendingChamber && !j.pendingChamber.met) return j.pendingChamber;   // on the road
  const ch = char.saga && char.saga.chamber;
  const here = (char.journey && char.journey.destination) || '';
  return ch && ch.at === here ? ch : null;
}
/** A rolled chamber made ready to meet: an Orc-band for Combat, a skill to test, else nothing to do.
    A chamber "Held by foes" is "occupied by living adversaries … Draw your weapons and prepare to
    fight!" (Moria, Random Chamber Generator), whatever its challenge says — so it brings an
    Orc-band too, and a challenge it also has waits until the foes are dealt with. */
function _newChamber(c, at) {
  const chal = String(c.chal || '');
  const ch = { appr: c.appr, type: c.type, cond: c.cond, chal: c.chal, at, met: false };
  const held = /held by foes/i.test(String(c.cond || ''));
  if (/^Combat$/i.test(chal) || held) ch.band = rollOrcBandData();
  if (!/^Combat$|^None|hope/i.test(chal)) ch.skill = chal;
  if (!ch.band && !ch.skill) ch.met = true;
  return ch;
}
/** The chamber's foes still stand between the hero and it. */
function _chamberBandOpen(ch) { return !!(ch && ch.band && !ch.bandDone); }
/** The foes are fought, slipped past or broken: the chamber is met, unless it still tests a skill. */
function _chamberBandSettled(ch) {
  if (!ch) return;
  ch.bandDone = true;
  if (!ch.skill) ch.met = true;
}
/** The chamber a Branching-Stairs event led to, met before the road goes on. */
function _playRoadChamberChoices(C) {
  const ch = (char.journey || {}).pendingChamber;
  if (!ch || ch.met) return null;
  const pass = C('↷ Pass it by', 'playChamberPass()', 'Leave it untested and go on.');
  if (_chamberBandOpen(ch)) return [
    C('⚔️ Fight the orc-band', 'playChamberFight()', _orcBandSummary(ch.band) + ' — in the chamber ahead.'),
    ...(_bandBattleOk(ch.band) ? [C('🛡️ Fight it as a Battle, with your Band', 'playChamberBattle()', 'A band this size is a lot for one hero.')] : []),
    C('🤫 Try to slip past them', 'playChamberSlip()', 'A Stealth roll. If it fails, they find you.')
  ];
  if (ch.skill) return [C(`🎯 Meet the chamber: ${ch.skill}`, 'playChamberChallenge()', `The ${String(ch.type).toLowerCase()} ahead tests you — the app rolls it.`), pass];
  return null;
}
function playChamberPass() {
  if (_playDownGuard()) return;
  const ch = (char.journey || {}).pendingChamber; if (!ch) return renderPlay();
  ch.met = true; saveCharacter();
  playSay(`You leave the ${escapeHtml(String(ch.type).toLowerCase())} untested and go on.`, 'aside');
  renderPlay();
}
function _playMoriaChamberChoices(C) {
  if (typeof isMoria !== 'function' || !isMoria()) return [];
  const ch = _playChamberHere();
  if (ch && !ch.met) {
    if (_chamberBandOpen(ch)) return [
      C('⚔️ Fight the orc-band', 'playChamberFight()', _orcBandSummary(ch.band) + ' — fought right here.'),
      ...(_bandBattleOk(ch.band) ? [C('🛡️ Fight it as a Battle, with your Band', 'playChamberBattle()', 'A band this size is a lot for one hero.')] : []),
      C('🤫 Try to slip past them', 'playChamberSlip()', 'A Stealth roll. If it fails, they find you.')
    ];
    if (ch.skill) return [C(`🎯 Meet it: ${ch.skill}`, 'playChamberChallenge()', 'The chamber tests you — the app rolls it.')];
  }
  return [C('⛏️ Go on to the next chamber', 'playExploreChamber()', 'The Chamber table says what lies ahead.')];
}
function playExploreChamber() {
  if (_playDownGuard()) return;
  const c = genChamber();
  const chal = String(c.chal || '');
  const ch = _newChamber(c, (char.journey && char.journey.destination) || '');
  sagaState().chamber = ch;
  logOracleRoll('Chamber', `${c.appr} ${c.type} — ${c.cond} — ${c.chal}`);
  playSay(escapeHtml(chamberLine(c)));
  if (ch.band) {
    logOracleRoll('Orc-Band', `${ch.band.leader} — ${_orcBandSummary(ch.band)}`);
    playSay(`<strong>Orcs!</strong> An Orc-band is here: ${escapeHtml(_orcBandSummary(ch.band))}.` +
      (ch.band.surprise ? ' They have not seen you yet.' : ''));
  } else if (/hope/i.test(chal)) {
    playSay('Something here lifts your heart: <strong>a token of hope</strong>.');
    playSay('<em>Say what you find — a sign that Durin\'s folk were here, a carving, a light. It is the story\'s reward for pressing on.</em>', 'aside');
  }
  saveCharacter(); renderPlay();
}
async function playChamberChallenge() {
  if (_playDownGuard()) return;
  const ch = _playChamberHere(); if (!ch || !ch.skill) return;
  const sk = _heroSkill(ch.skill);
  await storyHope(ch.skill);
  const r = _doInlineRoll(sk.rating, sk.favoured ? 'fav' : 'normal', sk.tn, `${ch.skill} · ${ch.appr} ${ch.type}`);
  const ok = String(r.outcome).startsWith('SUCCESS');
  ch.met = true; saveCharacter();
  const said = (typeof rollMeaning === 'function' && rollMeaning(ch.skill, ok)) || (ok ? 'You succeed.' : 'You fail.');
  playSay(`<strong>The ${escapeHtml(String(ch.type).toLowerCase())} tests your ${escapeHtml(ch.skill)}:</strong> ` +
    `<strong style="color:var(${ok ? '--success-text' : '--error-text'})">${escapeHtml(said)}</strong> ${_pillText(ch.skill, r.total, sk.tn, ok)}`);
  playSay(ok ? '<em>Say how you get through, then go on.</em>' : '<em>Say what it costs you — time, a hurt, a lost trail, noise that carries.</em>', 'aside');
  renderPlay();
}
function playChamberFight() {
  if (_playDownGuard()) return;
  const ch = _playChamberHere(); if (!_chamberBandOpen(ch)) return;
  addOrcBandFoes(ch.band);
  if (typeof encDeriveEngaged === 'function') encDeriveEngaged();
  if (typeof _encEnsureGroup === 'function') _encEnsureGroup();
  _chamberBandSettled(ch); saveCharacter();
  if (typeof renderEncounter === 'function') renderEncounter();
  playSay(`<strong>You fall on the orc-band.</strong>${ch.band.surprise ? ' They are caught off guard.' : ''}`);
  playGoTab('combat');
  if (typeof _encRoundFellPrompt === 'function') _encRoundFellPrompt(enc().round || 1);
}
async function playChamberSlip() {
  if (_playDownGuard()) return;
  const ch = _playChamberHere(); if (!_chamberBandOpen(ch)) return;
  const sk = _heroSkill('Stealth');
  await storyHope('Stealth');
  const r = _doInlineRoll(sk.rating, sk.favoured ? 'fav' : 'normal', sk.tn, 'Stealth · past the orc-band');
  const ok = String(r.outcome).startsWith('SUCCESS');
  if (ok) {
    _chamberBandSettled(ch); saveCharacter();
    playSay(`<strong>You slip past the orc-band unseen.</strong> ${_pillText('Stealth', r.total, sk.tn, true)}`);
    return renderPlay();
  }
  playSay(`<strong style="color:var(--error-text)">They see you.</strong> ${_pillText('Stealth', r.total, sk.tn, false)}`);
  ch.band.surprise = false;
  playChamberFight();
}

async function playFight() {
  if (_playDownGuard()) return;
  if (char.journey && char.journey.active) { char.journey.foeMet = char.journey.currentHex; saveCharacter(); }   // the named enemy is met
  playSay('<strong>Something comes at you out of the dark.</strong>');
  playSay('The app suggests a foe from where you are and what just happened — take it, ask for something else, or pick your own. The fight is fought right here; when it is over, the story carries on.', 'aside');
  window._playFightPending = true;      // the first foe picked takes you to the fight
  openBestiary();
  renderPlay();
}
/** Council or Skill Endeavour, set up on the Council tab — Play opens it at the right card. */
function playCouncil(kind) {
  if (_playDownGuard()) return;
  if (_playFightable()) {
    playSay(kind === 'council' ? 'You set out to win someone over. <em>Say who, and what you ask — then roll it here.</em>'
                               : 'You set your hand to a long, hard task. <em>Say what it is — then roll it here.</em>', 'aside');
    return playOpenScene(kind);
  }
  playSay(kind === 'council' ? 'You set out to win someone over. <em>Set up the Council and roll it on the Council tab.</em>'
                             : 'You set your hand to a long, hard task. <em>Set it up and roll it on the Council tab.</em>', 'aside');
  playGoTab('council');
  if (typeof pickCouncilKind === 'function') pickCouncilKind(kind);
}
/** How the hero meets a Noteworthy Encounter: each answer opens the subsystem that runs it. */
/** The last journey event, met at this very stretch, names an enemy: a stalking foe, a predator, a
    dire confrontation, servants of the Enemy. Once acted on (a fight, or travelling on), it is gone. */
function _eventNamesFoe(j) {
  j = j || {}; const evs = j.events || []; const ev = evs[evs.length - 1]; if (!ev || ev.hex !== j.currentHex || j.foeMet === ev.hex) return false;
  const t = [ev.ev && ev.ev.detail, ev.ev && ev.ev.name, ev.text].filter(Boolean).join(' ');
  return /stalking enemy|predator|dire confrontation|servants of the enemy|ambush|orc|wolf|warg|troll|spider|brigand|outlaw/i.test(t);
}
const SCENE_WAYS = [
  ['fight', '⚔️ Fight it out', 'A fight, fought here.'],
  ['council', '🗣️ Talk your way through', 'A Council — win them over.'],
  ['endeavour', '💪 Overcome it', 'A Skill Endeavour — a long, hard task.'],
  ['pass', '↷ It passes', 'Say how it ends, and travel on.']
];
function _sceneButtons() {
  return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${SCENE_WAYS.map(([k, l]) =>
    `<button class="add-row-btn${k === 'fight' ? ' primary' : ''}" style="font-size:var(--fs-xs)" onclick="meetScene('${k}')">${l}</button>`).join('')}</div>`;
}
function meetScene(way) {
  const j = char.journey; if (!j || !j.pendingScene) return;
  offerMilestone('Face a Noteworthy Encounter (journey)', 'Face a Noteworthy Encounter during a journey');
  const sc = j.pendingScene; j.pendingScene = null; saveCharacter();
  if (typeof renderJourney === 'function') renderJourney();
  if (way === 'fight') return playFight();
  if (way === 'council' || way === 'endeavour') return playCouncil(way);
  playSay(`You come through ${escapeHtml(sc.detail || sc.name)} — say how it ends, and travel on.`, 'aside');
  renderPlay();
}
/** One event from the Perilous Area, narrated like any other. */
async function playPeril() {
  if (_playDownGuard()) return;
  const j = char.journey; if (!j || !j.active || !(parseInt(j.perilEventsRemaining) > 0)) return renderPlay();
  const before = (j.events || []).length;
  const origAlert = window.alert; window.alert = () => {};
  window._playTellsEvent = true;
  try { resolveJourneyEvent(true); } finally { window.alert = origAlert; window._playTellsEvent = false; }
  const ev = (j.events || [])[before];
  if (ev) playSay(journeyEventCard(ev), 'event', journeyEventPlain(ev));
  renderPlay();
}

async function playFellowship() {
  if (_playDownGuard()) return;
  if (typeof isMoria === 'function' && isMoria()) {
    if (_playFightable()) return playOpenScene('mfp');
    playSay('Moria rests are on the Band page (Menu → Tools) — pick how long you rest there.', 'aside');
    document.querySelector('.tab[data-tab=band]').click();
    return;
  }
  if (_playFightable()) window._fpInPlay = true;
  openFPWizard();
}

async function playNextAdventure() {
  if (_playDownGuard()) return;
  const s = sagaState();
  s.fpTaken = false; s.newsHeard = false; s.lookedAt = ''; s.wonAt = ''; s.errandDone = null;
  // The button promises "Back to the haven, with a new reason to leave" — so ask for one.
  // Without this the Play tab went on restating the old, already-resolved premise as the
  // hero's motive for the next adventure.
  const moria = typeof isMoria === 'function' && isMoria();
  // An open mission is ended first (or carried on), so the next errand never lands on top of it.
  if (moria && typeof missionActive === 'function' && missionActive()) await endMission();
  const seed = moria ? _moriaMissionSeed() : _patronQuestSeed();
  const reason = await promptStyled(
    'What sends your hero out this time?<br><br>One line is enough — an errand, a rumour, a threat to someone they care about. ' +
    (moria && seed ? `${balinWord('Balin\'s next mission for you', 'Your next mission')}: <em>${escapeHtml(seed)}</em>` : seed ? `Your Patron suggests: <em>${escapeHtml(seed)}</em>` : 'Leave it blank to keep the old reason.'),
    seed || '', '▶ The next adventure', 'e.g. word came that the road east is closed');
  if (reason === null) return;  // cancelled — stay where you are
  const newPremise = String(reason).trim();
  if (newPremise) { if (s.premise) s.pastPremises = (s.pastPremises || []).concat(s.premise).slice(-12); s.premise = newPremise; _setMoriaObjective(newPremise); }
  s.adventures = (parseInt(s.adventures) || 0) + 1;
  char.moriaFpRest = ''; char.moriaFpUndertakings = 0;   // a new Adventuring phase: the next Fellowship Phase may rest again
  if (typeof logTimeline === 'function') logTimeline('saga', `Adventure ${s.adventures} begins${newPremise ? ': ' + newPremise : ''}.`);
  if (char.patron) offerMilestone('Accept a mission from a patron', null);
  s.step = 'haven';
  char.journey = { active: false };
  saveCharacter();
  playClearFeed();
  playScene(`Adventure ${s.adventures}${newPremise ? ' — ' + newPremise : ''}`);
  playSay(`<strong>Adventure ${s.adventures} begins.</strong> You are back at ${escapeHtml(char.safeHaven || 'the haven')}.`);
  // The errand is on the haven's own line ("Your errand: …"); saying it here too printed it twice (panel 2026-12-26).
  renderPlay();
}

/** "Head home": one press goes straight to the way home. It used to open the
    road-home step, which then showed a second "Head home" card (understand 2026-12-24). */
async function playHeadHome() {
  if (_playDownGuard()) return;
  // The app cannot judge whether the errand was done: one good roll offered "done what you came
  // for", and the patron's milestone came even home from a failed errand (panel 2026-12-26). Ask.
  const s = sagaState();
  const ans = await showModal({ title: '🏁 Going home',
    message: `Did you do what you set out to do?<br><br><em>${escapeHtml(s.premise || 'Your errand')}</em>`,
    buttons: [
      { label: 'Yes — it is done', value: 'yes' },
      { label: 'No — but we go home anyway', value: 'no', style: 'background:var(--btn-secondary-bg);color:white' },
      { label: 'Not yet — stay here', value: null, cancel: true, style: 'background:none;color:var(--text-muted)' }
    ] });
  if (!ans) return;
  s.errandDone = ans === 'yes';
  saveCharacter();
  playGoStep('home');
  if (!(char.journey && char.journey.active)) await playSetOutHome();
}
function playGoStep(step) {
  sagaState().step = step;
  saveCharacter();
  playClearFeed();
  renderPlay();
}

/* ---- the screen --------------------------------------------------------- */

/* The Play tab used to print "Endurance 0/26" and offer the same five choices it offered at
   full health — nothing on the surface built to run a session for a newcomer ever said what
   being Dying meant, or that it was urgent. These two helpers say it, in front of everything
   else, and the choice list puts recovery first. */
/** Move the hero's calendar on by `n` days: a new day frees the Short Rest and ticks down a
    Wounded hero's injury days, exactly as a night's Prolonged Rest does. Days pass on the road
    too, which is why this is not private to the rest code. */
/** The Tale of Years' "+1 Day" button: the hero's day, injuries and journey season move with it. */
function passDayByHand() { advanceDays(1); saveCharacter(); render(); }
/** The season of the story's calendar ("Spring"…"Winter"), the one the Journey rules read. */
function calendarSeason() {
  try { if (typeof journal !== 'undefined' && journal && journal.clock && typeof monthSeason === 'function') { const s = monthSeason(journal.clock.month); if (s) return String(s).charAt(0).toUpperCase() + String(s).slice(1).toLowerCase(); } } catch (e) {}
  return 'Spring';
}
/** A journey travels in the season the calendar is in — crossing into Winter on the road makes
    the Marching Tests harder from that day on, as it should. */
function _syncJourneySeason() {
  const j = char.journey;
  if (j && j.active && !(typeof isMoria === 'function' && isMoria())) j.season = calendarSeason();
}
function advanceDays(n) {
  const raw = parseInt(n) || 0;
  // A Short Cut takes a day back off the road: the calendar and the day-count step back with it
  // (injury days already healed stay healed — that time was really spent resting the wound).
  if (raw < 0) {
    char.dayCount = Math.max(1, (parseInt(char.dayCount) || 1) + raw);
    if (typeof advanceChronicleDay === 'function' && typeof journal !== 'undefined' && journal && journal.clock) advanceChronicleDay(raw);
    _syncJourneySeason();
    return;
  }
  const days = Math.max(0, raw);
  if (!days) return;
  // One calendar: the hero's day-count, the Tale of Years in the Chronicle, and the season the
  // journey is travelling in all move together. They used to be three clocks — a nine-day march
  // left the Tale of Years on the day you set out, and a night's rest pushed it to "31 Astron".
  if (typeof advanceChronicleDay === 'function' && typeof journal !== 'undefined' && journal && journal.clock) advanceChronicleDay(days);
  _syncJourneySeason();
  char.dayCount = (parseInt(char.dayCount) || 1) + days;
  char.shortRestUsedToday = false;
  // A Moderate Injury closes "in a few hours": a day that passes closes it, however the day was spent
  // (a road home, a Fellowship Phase). Only a night's Sleep used to (playtest 7, M2). Never a Dying hero.
  if (char.wounded && char.injuryKind === 'moderate' && !char.dying) mendWound();
  if (char.wounded && (parseInt(char.injuryDays) || 0) > 0) {
    const before = parseInt(char.injuryDays) || 0;
    char.injuryDays = Math.max(0, before - days);
    if (char.injuryDays <= 0) mendWound();                      // the mending time has run out
    else if (char.injuryDays < before) char.firstAidUsed = false;   // a new day allows another attempt
  }
}

/* ---------- HERO SHEET (read-only) ----------
   The Character tab opens on a one-screen sheet — crest, identity, attributes, skills, gear,
   traits — the way the paper sheet reads. "Edit" reveals the full form (#char-edit, unchanged,
   so every control, guard and spec still finds it). In-play actions live in the vitals sheet. */
/* Edit opens a short menu of sections, each one screen (round 4). `sec` jumps straight to one —
   anything that targets a control inside the form passes the section that holds it. */
const EDIT_SECTIONS = { name: 'Name & background', numbers: 'Numbers', skills: 'Skill ratings', traits: 'Traits', story: 'Story' };
function editSectionOf(el) { const h = el && el.closest && el.closest('#char-edit [data-sec]'); return h && EDIT_SECTIONS[h.dataset.sec] ? h.dataset.sec : null; }
function setEditSection(sec) {
  const f = document.getElementById('char-edit'); if (!f) return;
  sec = EDIT_SECTIONS[sec] ? sec : null;
  f.dataset.sec = sec || 'menu';
  f.querySelectorAll('[data-sec]').forEach(el => el.classList.toggle('sec-off', el.dataset.sec !== (sec || 'menu')));
  const t = document.getElementById('edit-title');
  if (t) t.innerHTML = sec ? `<strong>${escapeHtml(EDIT_SECTIONS[sec])}</strong>` : 'Editing <strong>your hero</strong>';
  const back = f.querySelector('.edit-back'); if (back) back.hidden = !sec;
  if (sec !== 'skills' && typeof editMode !== 'undefined' && editMode) toggleEditMode();
  if (sec !== 'numbers' && typeof adjustMode !== 'undefined' && adjustMode) toggleAdjustMode(false);
  window.scrollTo(0, 0);
}
function setCharEditing(on, sec) {
  const p = document.getElementById('panel-character'); if (!p) return;
  p.classList.toggle('editing', !!on);
  if (on) setEditSection(sec || null);
  else {
    if (typeof adjustMode !== 'undefined' && adjustMode) toggleAdjustMode(false);
    if (typeof editMode !== 'undefined' && editMode) toggleEditMode();   // Done also locks skill corrections
    window.scrollTo(0, 0);
  }
  renderHeroSheet();
}
function _chips(txt, cls) {
  const parts = String(txt || '').split(/\n|,(?![^(]*\))/).map(x => x.replace(/\s*—.*$/, '').trim()).filter(Boolean);
  return parts.map(x => `<span class="trait ${cls || ''}">${escapeHtml(x)}</span>`).join('');
}
function _pips(n, max) { let h = ''; for (let i = 0; i < (max || 6); i++) h += `<i class="${i < n ? 'on' : ''}"></i>`; return `<span class="pipset">${h}</span>`; }
/* A Spend button with nothing to spend says how points are earned instead of opening an empty
   list (round 4). Never `disabled` — GOTCHA 21: the control must be able to explain itself. */
/* Round 8: points as drawn tokens. A point-bearing token spends; a zero one says how points are earned. */
function _xpToken(kind, label, v, icon) {
  const inner = `<span class="xt-disc"><svg class="ic" aria-hidden="true"><use href="#${icon}"/></svg></span><strong>${v}</strong><small>${label}</small>`;
  if (!kind) return `<div class="xp-token">${inner}</div>`;
  const what = kind === 'skill' ? 'Skill points' : 'Adventure points';
  return v > 0 ? `<button type="button" class="xp-token live" onclick="openSpendXP('${kind}')" aria-label="Spend ${what} · ${v}">${inner}</button>`
    : `<button type="button" class="xp-token none" onclick="explainNoPoints('${kind}')">${inner}<span class="sr-only">No ${what} yet</span></button>`;
}
function _spendOne(sp, ap) {
  if (sp <= 0 && ap <= 0) return '';
  const kind = sp > 0 ? 'skill' : 'adv';
  const label = sp > 0 && ap > 0 ? 'Spend points' : sp > 0 ? `Spend Skill points · ${sp}` : `Spend Adventure points · ${ap}`;
  return `<div class="s-actions"><button class="btn btn-secondary xp-spend" onclick="openSpendXP('${kind}')">${label}</button></div>`;
}
function explainNoPoints(kind) {
  const what = kind === 'skill' ? 'Skill points' : 'Adventure points';
  const how = char.experienceMode === 'milestone' || isSolo()
    ? 'You earn them from <strong>milestones</strong> — a deed worth remembering. Award one from the vitals bar (tap your Endurance and Hope).'
    : 'You earn them at the <strong>end of each session</strong> (+3 each). End a session from the vitals bar (tap your Endurance and Hope).';
  alertStyled(`You have no ${what} to spend yet.<br><br>${how}<br><br>Spend them between adventures, in a Fellowship Phase.`);
}
/** Moria: the Band at a glance on the hero sheet — only once a Band exists. Rolls and tests stay on the Band tab. */
function _sheetBandHtml() {
  if (typeof isMoria !== 'function' || !isMoria()) return '';
  const b = char.band || {}; const allies = b.allies || [];
  if (!allies.length) return '';
  const n = v => parseInt(v) || 0;
  const disp = DISPOSITIONS.map(d => `<div class="sb-disp"><strong>${n((b.dispositions || {})[d.key])}</strong><span>${d.name}${b.dispositionFocus === d.key ? ' <b class="fav" title="Disposition Focus">★</b>' : ''}</span></div>`).join('');
  const state = a => a.outOfAction ? '<span class="sb-out">Out of action</span>'
    : [a.injury && `${a.injury} injury`, a.fatigue && `${a.fatigue} fatigue`].filter(Boolean).map(x => `<span class="sb-hurt">${escapeHtml(x)}</span>`).join('') || '<span class="sb-ok">Ready</span>';
  const rows = allies.map(a => `<div class="sb-ally${a.outOfAction ? ' out' : ''}"><div><strong>${escapeHtml(a.name || 'Dwarf')}</strong>${a.hardened ? ' <small class="sb-hard">Hardened</small>' : ''}<small>${escapeHtml(a.gift || '')}${a.giftWasted ? ' (wasted)' : ''}</small></div><div class="sb-state">${state(a)}</div></div>`).join('');
  const burden = b.burden ? String(b.burden)[0].toUpperCase() + String(b.burden).slice(1) : '—';
  return `<div class="card band-sum" id="sheet-band">
    <h3 class="card-title">Your Band</h3>
    <div class="sb-top"><span><small>Readiness</small><strong>${n(b.readiness)}</strong></span><span><small>TN</small><strong>${typeof bandTN === 'function' ? bandTN() : 20 - n(b.readiness)}</strong></span><span><small>Burden</small><strong>${escapeHtml(burden)}</strong></span><span><small>Allies</small><strong>${allies.filter(a => !a.outOfAction).length}/${allies.length}</strong></span></div>
    ${missionSummaryHtml()}
    <div class="sb-disps">${disp}</div>
    <div class="sb-allies">${rows}</div>
    <button type="button" class="btn btn-secondary" onclick="requireStepGo('band','band-allies-card')">Open the Band page — rolls and tests</button>
  </div>`;
}
function renderHeroSheet() {
  const host = document.getElementById('hero-sheet'); if (!host) return;
  host.innerHTML = char.culture ? heroSheetHtml() : '';
  if (document.getElementById('peek-overlay') && document.getElementById('peek-overlay').classList.contains('show')) renderPeek();
}
function heroSheetHtml() {
  const n = v => parseInt(v) || 0;
  const meta = [
    char.patron && ['Patron', char.patron], char.safeHaven && ['Safe Haven', char.safeHaven],
    char.standard && ['Living', char.standard], char.age && ['Age', char.age]
  ].filter(Boolean).map(([k, v]) => `<span class="meta"><small>${k}</small>${escapeHtml(String(v))}</span>`).join('');
  const attr = (k, label, gloss) => `<div class="s-attr">${typeof ATTR_GLYPH !== 'undefined' ? `<svg class="ic a-ic" aria-hidden="true"><use href="#${ATTR_GLYPH[k]}"/></svg>` : ''}<span class="s-lab">${label}</span><strong>${n(char[k + 'Rating'])}</strong><span class="s-tn">TN ${n(char[k + 'TN'])}</span><span class="s-gl">${gloss}</span></div>`;
  const stat = (label, v, roll) => roll
    ? `<button type="button" class="s-stat s-roll" onclick="rollFromSheet('${label}')" aria-label="Roll ${label}"><strong>${v}</strong><span>${label}</span></button>`
    : `<div class="s-stat"><strong>${v}</strong><span>${label}</span></div>`;
  const skillCol = (k, title) => `<div class="s-skillcol"><div class="s-h">${typeof ATTR_GLYPH !== 'undefined' ? `<svg class="ic a-ic" aria-hidden="true"><use href="#${ATTR_GLYPH[k]}"/></svg>` : ''}${title}</div>` + SKILLS[k].map(sk => {
    const d = (char.skills || {})[sk] || {}; const r = n(d.rating);
    const forLine = (SKILL_ACTIONS[sk] || {}).for;   // what the skill is for, under its name (S38)
    return `<button type="button" class="s-skill${r ? '' : ' zero'}" onclick="rollFromSheet('${sk}')" aria-label="Roll ${escapeHtml(sk)}${forLine ? ' (' + escapeHtml(forLine) + ')' : ''}"><span class="s-nm">${d.favoured ? '<b class="fav" title="Favoured">★</b>' : ''}${escapeHtml(sk)}${forLine ? `<small class="s-for">${escapeHtml(forLine)}</small>` : ''}</span>${_pips(r)}</button>`;
  }).join('') + '</div>';
  const profs = ['Axes', 'Bows', 'Spears', 'Swords'].map(pn => `<button type="button" class="s-skill${n((char.profs || {})[pn]) ? '' : ' zero'}" onclick="rollFromSheet('${pn}')" aria-label="Roll ${pn}"><span>${pn}</span>${_pips(n((char.profs || {})[pn]))}</button>`).join('');
  const weapons = (char.weapons || []).filter(w => w && w.name).map(w =>
    `<div class="s-weapon"><strong>${escapeHtml(w.name)}</strong><span>Damage ${escapeHtml(String(w.dmg ?? '–'))} · Injury ${escapeHtml(String(w.inj ?? '–'))}</span></div>`).join('')
    || '<p class="s-empty">No weapon yet — <a href="#" onclick="openEquipment();return false">equip one</a>.</p>';
  const protection = n(char.armourProt) + n(char.helmProt);
  const armourBits = [char.armourNotes && escapeHtml(char.armourNotes), n(char.helmProt) ? 'helm' : '', char.shieldNotes && escapeHtml(char.shieldNotes)].filter(Boolean).join(' · ');
  const traits = [
    ['Distinctive Features', _chips(char.features)], ['Flaws', _chips(char.flaws, 'flaw')],
    ['Rewards', _chips(char.rewards, 'reward')], ['Virtues', _chips(char.virtues, 'virtue')]
  ].filter(([, h]) => h).map(([t, h]) => `<div class="s-h">${t}</div><div class="traits">${h}</div>`).join('');
  const bandHtml = _sheetBandHtml();
  const owed = owedChoices();
  const owedHtml = owed.length ? `<div class="card owed-card"><h3 class="card-title">Waiting for you</h3>${owed.map(o =>
    `<button type="button" class="btn${o.label.startsWith('🌑') || o.label.startsWith('👁') ? '' : ' btn-secondary'} owed-btn" onclick="${o.fn}">${escapeHtml(o.label)}</button><p class="hint" style="margin:2px 0 8px">${escapeHtml(o.hint)}</p>`).join('')}</div>` : '';
  const v = { end: n(char.endCur), endMax: n(char.endMax), hope: n(char.hopeCur), hopeMax: n(char.hopeMax), sh: n(char.shadow) + n(char.scars) };
  const page = (key, label, body) => `<section class="hp-page" data-page="${key}" aria-label="${label}">${body}</section>`;
  const dots = [['you', 'You'], ['skills', 'Skills'], ['gear', 'Arms'], ['traits', 'Traits']]
    .map(([k, l], i) => `<button type="button" class="hp-dot${i ? '' : ' on'}" onclick="heroPage(this,${i})" aria-label="${l}">${l}</button>`).join('');
  return owedHtml + `<div class="hero-pages">
  <nav class="hp-dots" aria-label="Hero pages">${dots}</nav>
  <div class="hp-track" onscroll="heroPageScrolled(this)">
  ${page('you', 'You', `<div class="card ornate sheet-head hp-you">
    <div class="hp-portrait">${portraitSvg(v, 132)}</div>
    <div class="sh-id">
      <h2 class="sh-name">${escapeHtml(heroLabel(char))}</h2>
      <div class="sh-sub"><span class="sh-crest">${cultureCrest(char.culture, 28, char.name)}</span>${escapeHtml([char.culture, char.calling].filter(Boolean).join(' · '))}</div>
      <div class="hp-vit"><span class="e"><strong>${v.end}</strong>/${v.endMax}<small>Endurance</small></span><span class="h"><strong>${v.hope}</strong>/${v.hopeMax}<small>Hope</small></span>${v.sh ? `<span class="s"><strong>${v.sh}</strong><small>Shadow</small></span>` : ''}${(parseInt(char.fatigue) || 0) > 0 ? `<span class="f" data-bot="hero-fatigue"><strong>${parseInt(char.fatigue)}</strong><small>Fatigue</small></span>` : ''}</div>
    </div>
    <button class="btn btn-quiet sh-edit" onclick="setCharEditing(true)"><svg class="ic" aria-hidden="true"><use href="#i-pencil"/></svg>Edit</button>
  </div>
  <div class="card">
    <div class="s-attrs">${attr('str', 'Strength', 'body')}${attr('hrt', 'Heart', 'spirit')}${attr('wit', 'Wits', 'mind')}</div>
    <div class="s-stats">${stat('Parry', typeof statBadge === 'function' ? statBadge('shield', n(char.parry) + n(char.shieldTotal)) : n(char.parry) + n(char.shieldTotal))}${stat('Armour', typeof statBadge === 'function' ? statBadge('mail', protection + 'd') : protection + 'd')}${stat('Valour', n(char.valour), 1)}${stat('Wisdom', n(char.wisdom), 1)}${stat('Fellowship rating', n(char.fellowshipRating))}</div>
    ${meta ? `<div class="sh-meta">${meta}${char.shadowPath ? `<span class="meta"><small>Shadow path</small>${escapeHtml(char.shadowPath)}</span>` : ''}</div>` : ''}
  </div>`)}
  ${page('skills', 'Skills', `<div class="card">
    <h3 class="card-title">Skills</h3>
    <p class="s-rollhint">Tap to roll.</p>
    <div class="s-skills">${skillCol('str', 'Strength')}${skillCol('hrt', 'Heart')}${skillCol('wit', 'Wits')}</div>
    <div class="s-h">Combat</div><div class="s-profs">${profs}</div>
  </div>`)}
  ${page('gear', 'Gear', `<div class="card">
    <h3 class="card-title">War gear</h3>
    ${weapons}
    <div class="s-armour"><span>Protection <strong>${protection}d</strong></span>${armourBits ? `<span>${armourBits}</span>` : ''}</div>
    <button type="button" class="btn btn-secondary" onclick="openEquipment()">Change gear</button>
  </div>`)}
  ${page('traits', 'Traits', `${bandHtml}
  ${traits ? `<div class="card"><h3 class="card-title">Traits</h3>${traits}</div>` : ''}
  <div class="card">
    <h3 class="card-title">Experience &amp; wealth</h3>
    <div class="xp-tokens">${_xpToken('skill', 'Skill points', n(char.skillPts), 'i-quill')}${_xpToken('adv', 'Adventure pts', n(char.advPts), 'i-swords')}${_xpToken('', 'Treasure', n(char.treasure), 'i-coins')}${_xpToken('', 'Fellowship points left', n(char.fellowship), 'i-link')}</div>
    ${_spendOne(n(char.skillPts), n(char.advPts))}
  </div>
  ${String(char.history || '').trim() ? `<div class="card"><h3 class="card-title">History</h3><p class="s-history">${escapeHtml(char.history)}</p></div>` : ''}`)}
  </div></div>`;
}
/** Hero pages: a dot scrolls its own track (the peek holds a copy without ids). */
function heroPage(btn, i) {
  const root = btn.closest('.hero-pages'); if (!root) return;
  const t = root.querySelector('.hp-track'), pg = t && t.children[i]; if (!pg) return;
  t.scrollTo({ left: pg.offsetLeft - t.offsetLeft, behavior: 'auto' });
  _heroDots(root, i);
}
function heroPageScrolled(t) {
  const i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth));
  _heroDots(t.closest('.hero-pages'), i);
}
function _heroDots(root, i) { if (root) root.querySelectorAll('.hp-dot').forEach((d, k) => { d.classList.toggle('on', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false'); }); }

/* ---------- PEEK: the hero and the Band, over whatever you are doing ----------
   Tap the name in the header (or the Band chip in Moria): the sheet slides up, read-only, and
   tap-to-roll still works. Close it and you are exactly where you were. Edit stays on the Hero tab. */
let _peekSide = 'hero';
function openPeek(side, pageKey) {
  _peekSide = side === 'band' && _trayHasBand() ? 'band' : 'hero';
  renderPeek();
  document.getElementById('peek-overlay').classList.add('show');
  if (pageKey) {
    const body = document.getElementById('peek-body'), pg = body && body.querySelector(`.hp-page[data-page="${pageKey}"]`);
    if (pg) { const i = [...pg.parentNode.children].indexOf(pg); const dot = body.querySelectorAll('.hp-dot')[i]; if (dot) requestAnimationFrame(() => heroPage(dot, i)); }
  }
}
function closePeek() { const o = document.getElementById('peek-overlay'); if (o) o.classList.remove('show'); }
function peekRoll(name) {
  closePeek();
  const onPlay = document.querySelector('.tab.active') && document.querySelector('.tab.active').dataset.tab === 'play';
  if (onPlay && typeof playTrayRoll === 'function') return playTrayRoll(name);
  rollFromSheet(name);
}
function peekGo(where) {
  closePeek();
  if (where === 'edit') { document.querySelector('.tab[data-tab=character]').click(); setCharEditing(true); }
  else if (where === 'heroes') openRoster();
  else if (where === 'band') requireStepGo('band', 'band-allies-card');
  else if (where === 'sheet') { openNavGroup('hero'); document.querySelector('.tab[data-tab=character]').click(); }
}
/** The Band's rolls, in the Band peek: tap a Disposition or a test. */
function _peekBandRolls() {
  const b = char.band, n = v => parseInt(v) || 0;
  const pips = k => `<span class="pt-pips">${Array.from({ length: Math.min(k, 6) }, () => '<i></i>').join('')}</span>`;
  return `<div class="card peek-band-rolls"><h3 class="card-title">Roll for the Band <small>TN ${bandTN()}${bandWeary() ? ' · Weary' : ''}</small></h3>
    <div class="pb-disps">${DISPOSITIONS.map(d => `<button type="button" class="pb-roll${b.dispositionFocus === d.key ? ' fav' : ''}" onclick="closePeek();playBandRoll('${d.key}')">${typeof DISP_GLYPH !== 'undefined' && DISP_GLYPH[d.key] ? `<svg class="ic" aria-hidden="true"><use href="#${DISP_GLYPH[d.key]}"/></svg>` : ''}<span>${b.dispositionFocus === d.key ? '<b class="fav" aria-label="Disposition Focus">★</b>' : ''}${d.name}</span>${pips(n(b.dispositions[d.key]))}</button>`).join('')}</div>
    <div class="pb-tests"><button type="button" class="btn btn-secondary" onclick="closePeek();playBandTest('endurance')">Endurance test</button><button type="button" class="btn btn-secondary" onclick="closePeek();playBandTest('fatigue')">Fatigue test</button></div></div>`;
}
function renderPeek() {
  const body = document.getElementById('peek-body'), tabs = document.getElementById('peek-tabs'), title = document.getElementById('peek-title');
  if (!body) return;
  const band = _trayHasBand();
  if (_peekSide === 'band' && !band) _peekSide = 'hero';
  if (tabs) tabs.innerHTML = band ? `<button type="button" class="${_peekSide === 'hero' ? 'on' : ''}" onclick="_peekSide='hero';renderPeek()">Hero</button><button type="button" class="${_peekSide === 'band' ? 'on' : ''}" onclick="_peekSide='band';renderPeek()">Band</button>` : '';
  if (title) title.textContent = _peekSide === 'band' ? 'Your Band' : 'Your hero';
  if (!char.culture) { body.innerHTML = '<p class="hint">No hero yet.</p><button class="btn btn-block" onclick="peekGo(\'heroes\')">Your heroes</button>'; return; }
  if (_peekSide === 'band') {
    body.innerHTML = _sheetBandHtml().replace(/ id="(sheet-band|mission-now)"/g, '').replace('<h3 class="card-title">Your Band</h3>', '')
      .replace(`onclick="requireStepGo('band','band-allies-card')">Open the Band page — rolls and tests`, `onclick="peekGo('band')">Open the Band page — roster and mission`) +
      _peekBandRolls();
    return;
  }
  // The same sheet as the Hero tab, without its ids (they belong to the tab) and with rolls routed here.
  body.innerHTML = heroSheetHtml()
    .replace(/ id="(?!pt-clip)[^"]*"/g, '')
    .replace(/rollFromSheet\(/g, 'peekRoll(')
    .replace(/onclick="setCharEditing\(true\)"/g, `onclick="peekGo('edit')"`) +
    `<div class="peek-actions"><button type="button" class="btn btn-secondary" onclick="peekGo('heroes')">Switch or add a hero</button><button type="button" class="btn btn-quiet" onclick="peekGo('sheet')">Open the Hero tab</button></div>`;
}
function renderBandPill() {
  const p = document.getElementById('band-pill'); if (!p) return;
  const on = _trayHasBand();
  p.hidden = !on;
  if (!on) return;
  const all = char.band.allies, up = all.filter(a => !a.outOfAction).length;
  // Storybook: the Band is a row of small dwarf faces — dimmed when hurt, struck through when out.
  const sil = typeof cultureSilhouette === 'function' ? cultureSilhouette("Dwarves of Durin's Folk") : '';
  const heads = all.slice(0, 6).map(a => {
    const hurt = (a.injury && a.injury !== 'none') || (a.fatigue && a.fatigue !== 'none');
    return `<span class="bp-head${a.outOfAction ? ' out' : hurt ? ' hurt' : ''}${a.hardened ? ' hard' : ''}" title="${escapeHtml(a.name || 'Ally')}">${sil}</span>`;
  }).join('');
  p.innerHTML = `<span class="bp-heads" aria-hidden="true">${heads}</span><span class="bp-n">Band <strong>${up}/${all.length}</strong></span>`;
  p.setAttribute('aria-label', `Your Band — ${up} of ${all.length} standing. Look at it`);
}

/* ---------- VITALS BAR (header HUD) ----------
   The numbers a player watches in play — Endurance, Hope with Shadow creeping into it,
   the Eye, and any condition the rules impose — on every tab, not only the Character tab.
   Tapping it opens a quick-adjust sheet that routes through adj(), so caps, triggers and
   undo behave exactly as they do on the sheet. */
function _hudConditions() {
  const t = [];
  const end = parseInt(char.endCur) || 0;
  if (end <= 0 && char.culture) t.push({ k: 'dying', label: char.dying ? 'Dying' : 'Unconscious', set: true });
  if (char.wounded) t.push({ k: 'wounded', label: 'Wounded', set: true });
  const autoWeary = end <= (parseInt(char.load) || 0) + (parseInt(char.fatigue) || 0);
  if (char.weary || autoWeary) t.push({ k: 'weary', label: 'Weary', set: !!char.weary });
  if (heroIsMiserable()) t.push({ k: 'miserable', label: 'Miserable', set: !!char.miserable });
  return t;
}
/** Round 5: a change slides the bar from where it was and floats the difference up off it. */
let _hudPrev = null;
function _hudAnimate(now) {
  const prev = _hudPrev; _hudPrev = now;
  if (!prev || prev.id !== now.id) return;
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const one = (hostId, from, to, fromMax, toMax, label, sfrom, sto) => {
    const host = document.getElementById(hostId); if (!host) return;
    const bar = host.querySelector('.m-bar > i:not(.shadow)'), sb = host.querySelector('.m-bar > i.shadow');
    const pct = (v, m) => m > 0 ? Math.max(0, Math.min(100, v / m * 100)) : 0;
    if (!still && bar && (from !== to || fromMax !== toMax)) { const w = bar.style.width; bar.style.transition = 'none'; bar.style.width = pct(from, fromMax) + '%'; void bar.offsetWidth; bar.style.transition = ''; bar.style.width = w; }
    if (!still && sb && sfrom !== sto) { const w = sb.style.width; sb.style.transition = 'none'; sb.style.width = pct(sfrom, fromMax) + '%'; void sb.offsetWidth; sb.style.transition = ''; sb.style.width = w; }
    const d = to - from, ds = (sto || 0) - (sfrom || 0);
    // Round 7: the change is a small pill that takes the label's place in the meter for a moment
    // ("−3 End" says what it is), so it lands on neither the number, the bar, the header name nor the chips.
    const val = host.querySelector('.m-val');
    let pills = null;
    const float = (txt, cls) => {
      if (!pills) { pills = document.createElement('span'); pills.className = 'fd7-wrap'; pills.setAttribute('aria-hidden', 'true'); host.appendChild(pills); host.classList.add('delta-on');
        const mine = pills; clearTimeout(host._fdT); host.querySelectorAll('.fd7-wrap').forEach(w => { if (w !== mine) w.remove(); });
        host._fdT = setTimeout(() => { mine.remove(); host.classList.remove('delta-on'); }, 1500); }
      const f = document.createElement('span'); f.className = 'fdelta fd7 ' + cls; f.textContent = txt; pills.appendChild(f); };
    if (d) { float((d > 0 ? '+' : '−') + Math.abs(d) + ' ' + label, d > 0 ? 'up' : 'down'); portraitDelta((d > 0 ? '+' : '−') + Math.abs(d) + ' ' + label, d > 0 ? 'up' : 'down'); }
    if (ds) { float((ds > 0 ? '+' : '−') + Math.abs(ds) + ' Shadow', ds > 0 ? 'down shadowd' : 'up'); portraitDelta((ds > 0 ? '+' : '−') + Math.abs(ds) + ' Shadow', ds > 0 ? 'down shadowd' : 'up'); }
    if (!still && val && d) {
      const t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 420); const first = val && [...val.childNodes].find(n => n.nodeType === 3); if (first) first.nodeValue = String(Math.round(from + d * k)); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
  };
  one('hud-end', prev.end, now.end, prev.endMax, now.endMax, 'End');
  one('hud-hope', prev.hope, now.hope, prev.hopeMax, now.hopeMax, 'Hope', prev.sh, now.sh);
}
function _meter(label, cur, max, cls, extraPct, icon) {
  const pct = max > 0 ? Math.max(0, Math.min(100, cur / max * 100)) : 0;
  const shadow = extraPct ? `<i class="shadow" style="width:${Math.min(100, extraPct)}%"></i>` : '';
  const ic = icon ? `<svg class="m-ic" aria-hidden="true"><use href="#${icon}"/></svg>` : '';
  return `<span class="m-label">${ic}${label}</span><span class="m-val">${cur}<small>/${max}</small></span>` +
         `<span class="m-bar ${cls}"><i style="width:${pct}%"></i>${shadow}</span>`;
}
function renderHud() {
  const hud = document.getElementById('hud'); if (!hud) return;
  const mono = document.getElementById('hdr-monogram');
  const built = !!char.culture;
  hud.style.display = built ? '' : 'none';
  if (mono) {
    mono.style.display = built ? '' : 'none';
    const key = (char.culture || '') + '|' + (char.name || '');
    if (mono.dataset.key !== key) { mono.dataset.key = key; mono.innerHTML = cultureCrest(char.culture, 36, char.name); }
  }
  renderBandPill();
  const nameEl = document.getElementById('char-name-text');
  if (nameEl) {
    const n = String(char.name || '').trim(); const full = n || (built ? heroLabel(char) : 'Unnamed hero');
    // On a phone the header carries the given name only; the whole name lives on the sheet.
    const short = n ? shortHeroName(n) : full;
    if (short !== full) { nameEl.innerHTML = `<span class="hn-short" aria-hidden="true">${escapeHtml(short)}</span><span class="hn-full">${escapeHtml(full)}</span>`; nameEl.title = full; }
    else { nameEl.textContent = full; nameEl.removeAttribute('title'); }
    nameEl.classList.toggle('unnamed', !n);
  }
  if (!built) { const pt = document.getElementById('hero-portrait'); if (pt) pt.hidden = true; return; }
  const end = parseInt(char.endCur) || 0, endMax = parseInt(char.endMax) || 0;
  const hope = parseInt(char.hopeCur) || 0, hopeMax = parseInt(char.hopeMax) || 0;
  const sh = (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0);
  const weary = end <= (parseInt(char.load) || 0) + (parseInt(char.fatigue) || 0);
  document.getElementById('hud-end').innerHTML = _meter('Endurance', end, endMax, weary ? 'end low' : 'end', 0, 'i-heart');
  document.getElementById('hud-hope').innerHTML = _meter('Hope', hope, hopeMax, 'hope', hopeMax ? sh / hopeMax * 100 : 0, 'i-star');
  renderPortrait({ end, endMax, hope, hopeMax, sh });   // first: it rewrites the portrait, the float goes on top
  _hudAnimate({ id: activeCharId, end, endMax, hope, hopeMax, sh });
  const CIC = { shadow: 'i-moon', weary: 'i-weary', miserable: 'i-rain', wounded: 'i-drop', dying: 'i-skull' };
  const cic = k => `<svg class="chip-ic" aria-hidden="true"><use href="#${CIC[k]}"/></svg>`;
  document.getElementById('hud-chips').innerHTML = (sh ? `<span class="chip shadow" title="Shadow (incl. Scars). When it reaches your Hope you are Miserable.">${cic('shadow')}Shadow ${sh}</span>` : '') + _hudConditions()
    .map(c => `<span class="chip ${c.k}${c.set ? '' : ' auto'}" title="${c.set ? '' : 'The rules say this applies — tap Weary/Miserable on the Character tab to confirm.'}">${cic(c.k)}${c.label}</span>`).join('');
}
/* ---------- HERO PORTRAIT (storybook redesign) ----------
   The hero in a ring: the culture's drawn figure on its field colour; Endurance is the outer red
   ring, Hope the inner gold ring, and Shadow (with Scars) eats into Hope from the other end — when
   they meet the hero is Miserable, which the picture now shows. Conditions sit on the rim as seals;
   a wound cracks the portrait. Tap = the vitals sheet with the numbers and the actions. */
const PORTRAIT_SEALS = { dying: ['#1a1412', 'i-skull'], wounded: ['#a3271b', 'i-drop'], weary: ['#a8741d', 'i-weary'], miserable: ['#3d5470', 'i-rain'] };
function portraitSvg(v, size) {
  const px = size || 56;
  const C = (r, frac, cls, rev) => {
    const len = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac || 0));
    // starts at the top; rev = drawn anticlockwise (Shadow creeping from the far end of Hope)
    return `<circle class="${cls}" cx="32" cy="32" r="${r}" fill="none" stroke-dasharray="${(len * f).toFixed(2)} ${len.toFixed(2)}" transform="rotate(-90 32 32)${rev ? ' scale(1 -1) translate(0 -64)' : ''}"/>`;
  };
  const field = (typeof CREST_FIELD !== 'undefined' && CREST_FIELD[char.culture]) || '#4a4036';
  const sil = (typeof cultureSilhouette === 'function' && cultureSilhouette(char.culture)) || '';
  const fig = sil ? sil.replace('<svg class="silhouette"', '<svg class="silhouette" x="16" y="15" width="32" height="38"') : '';
  const crack = char.wounded ? '<path class="pt-crack" d="M24 14 L29 23 L25 30 L31 38 L28 46 M29 23 L35 25 M31 38 L37 41"/>' : '';
  return `<svg class="portrait-svg" width="${px}" height="${px}" viewBox="0 0 64 64" aria-hidden="true">
    <defs><clipPath id="pt-clip-${px}"><circle cx="32" cy="32" r="21"/></clipPath></defs>
    <circle cx="32" cy="32" r="21" fill="${field}"/>
    <g clip-path="url(#pt-clip-${px})" class="pt-fig">${fig}${crack}</g>
    <circle class="pt-track" cx="32" cy="32" r="29.5" fill="none"/>
    ${C(29.5, v.endMax ? v.end / v.endMax : 0, 'pt-end')}
    <circle class="pt-track" cx="32" cy="32" r="24.8" fill="none"/>
    ${C(24.8, v.hopeMax ? v.hope / v.hopeMax : 0, 'pt-hope')}
    ${v.sh ? C(24.8, v.hopeMax ? v.sh / v.hopeMax : 0, 'pt-shadow', true) : ''}
  </svg>`;
}
function renderPortrait(v) {
  const el = document.getElementById('hero-portrait'); if (!el) return;
  const built = !!char.culture;
  el.hidden = !built;
  if (!built) return;
  const conds = _hudConditions();
  const seals = conds.slice(0, 3).map((c, i) => {
    const [col, ic] = PORTRAIT_SEALS[c.k] || ['#555', 'i-dot'];
    return `<span class="pt-seal${c.set ? '' : ' auto'}" style="--seal:${col};--i:${i}" title="${c.label}"><svg aria-hidden="true"><use href="#${ic}"/></svg></span>`;
  }).join('');
  const key = JSON.stringify([v, conds.map(c => c.k + c.set), char.culture, char.wounded]);
  if (el.dataset.key !== key) {
    el.dataset.key = key;
    el.innerHTML = portraitSvg(v) + seals;
  }
  el.classList.toggle('dying', conds.some(c => c.k === 'dying'));
  el.classList.toggle('hurt', v.endMax > 0 && v.end / v.endMax <= .34);
  el.setAttribute('aria-label', `Endurance ${v.end} of ${v.endMax}, Hope ${v.hope} of ${v.hopeMax}` +
    (v.sh ? `, Shadow ${v.sh}` : '') + (conds.length ? '; ' + conds.map(c => c.label).join(', ') : '') + ' — tap for details');
}
/** A change to Endurance, Hope or Shadow floats off the portrait for a moment. */
function portraitDelta(txt, cls) {
  const el = document.getElementById('hero-portrait'); if (!el || el.hidden) return;
  txt = String(txt).replace(/ End$/, ' Endurance');   // "−27 End" read as "the end" (understand 2026-12-24)
  const f = document.createElement('span'); f.className = 'pt-delta ' + (cls || ''); f.textContent = txt; f.setAttribute('aria-hidden', 'true');
  el.appendChild(f); setTimeout(() => f.remove(), 1700);
}
// Conditions + the in-play actions that used to live on the Character tab form.
function _vitalsConditions() {
  // Weary and Miserable also come by rule (Endurance ≤ Load + Fatigue; Shadow + Scars ≥ Hope). The
  // switch stayed dark while the rule applied (panel 2026-12-26): it now shows lit, saying why.
  const auto = { weary: !char.weary && heroIsWeary(), miserable: !char.miserable && heroIsMiserable() };
  const why = { weary: 'by rule: Endurance is at or below Load + Fatigue', miserable: 'by rule: Shadow + Scars reach your Hope' };
  const c = (k, label, help) => `<button class="v-cond${char[k] || auto[k] ? ' on' : ''}${auto[k] ? ' auto' : ''}" aria-pressed="${!!(char[k] || auto[k])}" onclick="vitalsCondition('${k}')"><strong>${label}</strong><small>${auto[k] ? why[k] : help}</small></button>`;
  const wound = char.wounded ? `<div class="v-wound"><span>${escapeHtml(char.injury || 'Wounded')}</span>
      <button class="btn btn-secondary" onclick="closeVitals();rollFirstAid()">Tend the wound</button>
      ${heroDying() ? '' : '<button class="btn btn-quiet" onclick="closeVitals();clearWound()">The wound has passed</button>'}</div>` : '';
  return `<div class="v-h">Conditions</div><div class="v-conds">${c('weary', 'Weary', '1–3 on success dice count 0')}${c('miserable', 'Miserable', 'an Eye fails the roll')}${c('wounded', 'Wounded', 'needs healing')}</div>${wound}`;
}
/** The vitals sheet's Fellowship Phase: it comes between adventures, so in the middle of one it asks. */
async function vitalsFellowship() {
  const s = char.saga || {};
  if (s.started && !['home', 'fellowship'].includes(s.step || '') && !await confirmStyled('A Fellowship Phase comes between adventures, once you are home. You are in the middle of one.', 'Fellowship Phase', { yes: 'Take it anyway', no: 'Not now' })) return;
  if (char.moriaMode) { openNavGroup('adventure'); document.querySelector('.tab[data-tab=band]')?.click(); }
  else openFPWizard();
}
function vitalsCondition(k) {
  const b = document.querySelector(`#panel-character .cond-btn[data-cond="${k}"]`);
  if (b) b.click();                      // the real toggle: severity roll, snapshot, journal, undo
  setTimeout(renderVitalsBody, 60);
}
function _vitalsActions() {
  const A = (label, fn, sub) => `<button class="v-act" onclick="closeVitals();${fn}"><strong>${label}</strong>${sub ? `<small>${sub}</small>` : ''}</button>`;
  const shadow = (parseInt(char.shadow) || 0);
  return `<div class="v-h">Actions</div><div class="v-acts">` +
    (shadow > 0 ? A('Harden your will', 'hardenWill()', 'Shadow becomes one permanent Scar') : '') +
    // a lone hero has no ally to support and no Company pool to draw on (round 4)
    (!isSolo() ? A('Support an ally', 'spendHopeToSupport()', 'Spend 1 Hope for their roll') : '') +
    (!isSolo() && (parseInt(char.fellowship) || 0) > 0 ? A('Fellowship → Hope', 'spendFPforHope()', 'During a rest') : '') +
    (char.experienceMode === 'milestone' ? A('Award a milestone', 'openMilestonePicker()', 'Experience for a deed you just did') : '') +
    (sagaState().started
      ? A('End the session', 'sagaEndSession()', (char.experienceMode === 'milestone' || isSolo()) ? 'Close for today — a recap waits next time' : '+3 Skill & Adventure points')
      : (char.experienceMode === 'milestone' ? '' : A('End the session', 'awardSessionXP()', '+3 Skill & Adventure points'))) +
    A('Fellowship Phase', 'vitalsFellowship()', 'Rest between adventures') +
    `</div>`;
}
function openVitals() {
  renderVitalsBody();
  document.getElementById('vitals-overlay').classList.add('show');
}
function closeVitals() { document.getElementById('vitals-overlay').classList.remove('show'); }
function vitalsAdj(field, d) { adj(field, d); renderVitalsBody(); }
function renderVitalsBody() {
  const host = document.getElementById('vitals-body'); if (!host) return;
  const row = (label, field, cur, max, help) => `
    <div class="v-row">
      <div class="v-text"><strong>${label}</strong><span>${help}</span></div>
      <button class="v-btn" aria-label="${label} down" onclick="vitalsAdj('${field}',-1)">−</button>
      <span class="v-num">${cur}${max !== null ? `<small>/${max}</small>` : ''}</span>
      <button class="v-btn" aria-label="${label} up" onclick="vitalsAdj('${field}',1)">+</button>
    </div>`;
  const sh = parseInt(char.shadow) || 0, sc = parseInt(char.scars) || 0;
  host.innerHTML =
    row('Endurance', 'endCur', parseInt(char.endCur) || 0, parseInt(char.endMax) || 0, 'Goes down when you are hurt or tire.') +
    row('Hope', 'hopeCur', parseInt(char.hopeCur) || 0, parseInt(char.hopeMax) || 0, 'Spend it for +1 die. A Fellowship Phase restores it.') +
    row('Shadow', 'shadow', sh, null, sc ? `Plus ${sc} permanent Scar${sc > 1 ? 's' : ''}.` : 'Dread and misdeeds add it.') +
    row('Fatigue', 'fatigue', parseInt(char.fatigue) || 0, null, 'From travel. Each night somewhere sheltered and safe clears 1; a Fellowship Phase clears it all.') +
    `<div class="v-actions">
       <button class="btn btn-secondary" onclick="closeVitals();takeShortRest()">Short rest</button>
       <button class="btn btn-secondary" onclick="closeVitals();takeProlongedRest()">Sleep (long rest)</button>
     </div>
     ${_vitalsConditions()}
     ${_vitalsActions()}
     <button class="btn btn-quiet btn-block" onclick="closeVitals();openNavGroup('hero')">Open the full character sheet</button>`;
}

function _playConditionBanner() {
  const down = heroDown(), dying = heroDying();
  const notes = [];
  if (dying) notes.push(char.dyingSaveFailed ? '<strong>You are Dying.</strong> ' + dyingLine() : '<strong>You are Dying.</strong> Unconscious at 0 Endurance and Wounded twice. Only a successful HEALING roll within the hour saves you — then you come round an hour later with 1 Endurance. No rest helps.');
  else if (down) notes.push('<strong>You are unconscious.</strong> Endurance has hit 0: you cannot act, fight or flee. Unless something finishes you, you come round an hour later with 1 Endurance.');
  if (char.wounded && !dying) notes.push('<strong>You are Wounded.</strong> A Wound does not heal with an ordinary rest — it needs treatment and time. A second Wound leaves you Dying.');
  if (!down && heroIsMiserable()) notes.push('<strong>You are Miserable.</strong> Shadow has caught up with you: an 👁 on the Feat die now fails the roll automatically.');
  if (!down && !heroIsMiserable() && heroIsWeary()) notes.push('<strong>You are Weary.</strong> Success dice showing 1–3 count as nothing until you rest.');
  if (!notes.length) return '';
  // The way out sits in the warning itself: "Come round" and "Tend the wound" used to be cards
  // further down, so a first-time player read the red card and saw nothing to press (understand 2026-12-24).
  const acts = [];
  if (dying) { if (!char.dyingSaveFailed) acts.push('<button type="button" class="btn" data-bot="cond-act" onclick="playFirstAid()">Save your life — a HEALING roll</button>'); }
  else if (down) acts.push('<button type="button" class="btn" data-bot="cond-act" onclick="heroComeRound()">Come round</button>');
  else if (char.wounded && !char.firstAidDone) {
    const d = parseInt(char.injuryDays) || 0;
    acts.push(`<button type="button" class="btn btn-secondary" data-bot="cond-act" onclick="playFirstAid()">Tend the wound — a Healing roll${d ? ` (it heals in ${d} day${d === 1 ? '' : 's'})` : ''}</button>`);
  }
  return `<div class="card callout danger">
    <h3 class="card-title"${dying ? ' data-hint="Dying"' : down ? ' data-hint="Unconscious"' : ''}>${dying ? 'You are Dying' : down ? 'You are unconscious' : 'Take care'}</h3>
    <p>${notes.join('</p><p>')}</p>
    ${acts.length ? `<div class="cond-acts">${acts.join('')}</div>` : ''}
  </div>`;
}

/* Wide screens (tablet landscape / desktop): the hero's key numbers beside the story, so a
   player never has to leave Play to check a TN or a skill. Hidden by CSS below 1100px. */
function renderPlayAside() {
  const el = document.getElementById('play-aside'); if (!el) return;
  if (!char.culture) { el.innerHTML = ''; return; }
  const attr = (k, n) => `<div class="pa-attr">${typeof ATTR_GLYPH !== 'undefined' ? `<svg class="ic a-ic" aria-hidden="true"><use href="#${ATTR_GLYPH[k]}"/></svg>` : ''}<span>${n}</span><strong>${parseInt(char[k + 'Rating']) || 0}</strong><small>TN ${parseInt(char[k + 'TN']) || 0}</small></div>`;
  const skills = Object.entries(char.skills || {})
    .map(([n, v]) => ({ n, r: parseInt(v && v.rating) || 0, f: !!(v && v.favoured) }))
    .filter(s => s.r > 0 || s.f).sort((a, b) => b.r - a.r || a.n.localeCompare(b.n)).slice(0, 10);
  const weapons = (char.weapons || []).filter(w => w && w.name);
  el.innerHTML = `<div class="card">
    <div class="eyebrow">Your hero</div>
    <h3 class="card-title">${escapeHtml(heroLabel(char))}</h3>
    <p class="pa-sub">${escapeHtml([char.culture, char.calling].filter(Boolean).join(' · '))}</p>
    <div class="pa-attrs">${attr('str', 'Strength')}${attr('hrt', 'Heart')}${attr('wit', 'Wits')}</div>
    <div class="pa-line"><span>Parry</span><strong>${(parseInt(char.parry) || 0) + (parseInt(char.shieldTotal) || 0)}</strong>
      <span>Armour</span><strong>${(parseInt(char.armourProt) || 0) + (parseInt(char.helmProt) || 0)}d</strong>
      <span>Valour</span><strong>${parseInt(char.valour) || 0}</strong><span>Wisdom</span><strong>${parseInt(char.wisdom) || 0}</strong></div>
    ${skills.length ? `<div class="pa-h">Best skills</div><ul class="pa-skills">${skills.map(s => `<li>${s.f ? '★ ' : ''}${escapeHtml(s.n)}<span>${'◆'.repeat(s.r)}</span></li>`).join('')}</ul>` : ''}
    ${weapons.length ? `<div class="pa-h">Weapons</div><ul class="pa-skills">${weapons.map(w => `<li>${escapeHtml(w.name)}<span>${w.dmg || '–'} / ${w.inj || '–'}</span></li>`).join('')}</ul>` : ''}
  </div>`;
}

/* "(Travel roll 6 vs 15 — failure.)" in the story becomes a small dice pill. */
function _rollPills(html) {
  return String(html).replace(/\((\w[\w ]*?) roll (\d+|ᚱ|Rune) vs (\d+) — (success|failure)\.\)/g,
    (m, sk, a, b, o) => rollPillHtml(sk, a, b, o === 'success'));
}
/** The dice pill every result line shares: label, total, /TN, coloured by how it went for YOU. */
function rollPillHtml(label, total, tn, good, title) {
  const t = (total === null || total === undefined || total === 'ᚱ') ? 'Rune' : total;
  return `<span class="roll-pill ${good ? 'ok' : 'fail'}" title="${escapeHtml(title || `${label} roll ${t} against ${tn}: ${good ? 'success' : 'failure'}`)}"><svg class="ic"><use href="#i-dice"/></svg>${escapeHtml(String(label))} ${t}<small> vs ${tn}</small></span>`;   // "20/12" read like a fraction (panel 2026-12-26)
}
/* The journey as a road: a stone per stretch, the hero's marker, the next event flagged. */
function _roadStrip(cur, total, nextEvent) {
  const n = Math.min(total, 24);
  const at = Math.round(cur / total * n), ev = nextEvent ? Math.round(nextEvent / total * n) : -1;
  let dots = '';
  for (let i = 0; i <= n; i++) dots += `<i class="${i < at ? 'done' : ''}${i === at ? ' here' : ''}${i === ev && i > at ? ' ev' : ''}"></i>`;
  return `<div class="road" role="img" aria-label="${cur} of ${total} stretches travelled"><div class="road-track">${dots}</div>` +
    `<div class="road-ends"><span>Setting out</span><span>${cur} / ${total}</span><span>Journey’s end</span></div></div>`;
}

function renderPlay() {
  _playFeedOwn();
  renderPlayAside();
  const host = document.getElementById('play-body'); if (!host) return;
  const s = sagaState();
  const pp = document.getElementById('panel-play'); if (pp) pp.classList.toggle('no-hero', !char.culture);
  // In a cloud campaign ▶ Play is the table sheet (players) or the table console (Loremaster).
  const atTable = typeof tableActive === 'function' && tableActive();
  if (pp) pp.classList.toggle('table-mode', atTable);
  if (atTable) {
    const tf = document.activeElement && document.activeElement.id === 'tbl-quill-ta';
    renderTablePlay(host);
    const t = document.getElementById('tbl-quill-ta');
    if (t) { t.value = window._tblQuillDraft || ''; if (tf) try { t.focus({ preventScroll: true }); } catch (e) {} }
    return;
  }
  // Re-rendering replaced the whole page, so every roll threw the view back to the top. Keep the
  // reader where they were, and bring the newest line of the story into view when one was added.
  const keepY = window.scrollY, seenFeed = window._playFeedSeen || 0;
  const qFocus = document.activeElement && document.activeElement.id === 'play-quill-ta';
  try { _renderPlayBody(host, s, pp); }
  finally {
    const qt = document.getElementById('play-quill-ta');
    if (qt) { qt.value = window._playQuillDraft || ''; if (qFocus || window._playQuillFocusNext) { window._playQuillFocusNext = false; try { qt.focus({ preventScroll: true }); qt.scrollIntoView({ block: 'nearest' }); } catch (e) {} } }
    const fd = host.querySelector('.play-feed'); if (fd) fd.scrollTop = fd.scrollHeight;   // newest at the bottom, in view
    if (pp && pp.classList.contains('active')) {
      if (Math.abs(window.scrollY - keepY) > 2) window.scrollTo(0, keepY);
      const fresh = _playFeed.length > seenFeed;
      // While a board is up (a fight, a council, a long task) the board itself shows what the roll did;
      // jumping down to the log would carry the board — and its candles and tally — off the screen.
      const pf = document.getElementById('play-fight');
      const boardUp = pf && !pf.hidden && (pf.classList.contains('sboard-on') || pf.classList.contains('board-on'));
      // Bring the first new line of the story to the top of the screen (under the header): "nearest"
      // on the last child stopped as soon as an aside was in view, leaving the result itself above
      // the screen (understand 2026-12-24).
      const first = fresh && !boardUp && (host.querySelector('.play-feed > .beat-cur') || host.querySelector('.play-feed > :last-child'));
      if (first && first.checkVisibility && first.checkVisibility()) {
        const hd = document.querySelector('header'), top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
        const r = first.getBoundingClientRect();
        if (r.top < top + 4 || r.top > window.innerHeight - 80) window.scrollBy(0, r.top - top - 12);
      }
    }
    window._playFeedSeen = _playFeed.length;
  }
}
/* ---------- Beats (storybook stage 2) ----------
   What just happened is told one beat at a time: a line of the story, with the app's asides beside
   it. When several land at once (a march, then an event, then its roll), the first shows with
   "2 more ▸"; a tap moves on, and the choices wait until the last one has been read. A single new
   beat is shown at once and the choices with it. */
function _playBeats() {
  const items = _playFeed.slice(-8);
  const groups = [];
  items.forEach(f => { if (f.kind === 'aside' && groups.length) groups[groups.length - 1].push(f); else groups.push([f]); });
  const seen = window._beatSeen || 0;
  const unseen = groups.filter(g => g[g.length - 1].n > seen);
  if (!unseen.length) return { cur: groups.length ? groups[groups.length - 1] : [], waiting: 0 };
  const cur = unseen[0];
  if (unseen.length === 1) window._beatSeen = cur[cur.length - 1].n;   // shown now; the next render may move on
  return { cur, waiting: unseen.length - 1 };
}
function playNextBeat() {
  const b = _playBeats();
  if (b.cur.length) window._beatSeen = b.cur[b.cur.length - 1].n;
  if (typeof sfx === 'function') sfx('page');
  renderPlay();
}
/* ---------- What to do next (2026-12-09) ----------
   A newcomer at home or at a new place did not know which card to tap. One line above the cards
   names the first (gold) card and says what it is for. Only where the next step is not obvious. */
const NEXT_HINT = {
  playAskAround: ['Try this first', 'You get three words. Read them as a rumour about your errand.'],
  playSetOut: ['Next', 'Head for the place your errand points to.'],
  playLookAround: ['Try this first', 'See what is here before you act.'],
  playAttempt: ['Next', 'Search, climb, sneak or persuade: anything that could fail is a roll.']
};
function _playPlaceKey() { return String((char.journey || {}).destination || 'here'); }
function playNextHint(s, choices, brief) {
  if (!s || !['haven', 'location'].includes(s.step) || !choices || !choices.length || char.retired) return '';
  const c = choices[0], act = (String(c.fn).match(/^[A-Za-z_$][\w$]*/) || [''])[0];
  if (act === 'playSetOut' && s.step !== 'haven') return '';
  const h = NEXT_HINT[act];
  if (!h) return '';
  const lbl = String(c.label).replace(/^(\p{Extended_Pictographic}️?|[▶↩✔✖🏁↷⏳✝])\s*/u, '');
  // The same action can wear another card (Moria's "Gather your Band" runs Set out): then the card's
  // own line says what it is for, not "Head for the place your errand points to" (sweep 2026-12-10).
  const why = act === 'playSetOut' && !/^Set out/i.test(lbl) && c.hint ? c.hint : h[1];
  // Under the turn line's own tip it is one short line: the card, not why (play-together 2026-12-27).
  return `<p class="play-next" data-bot="next-hint"><span class="pn-lead">${h[0]}:</span> <strong>${escapeHtml(choiceShort(lbl))}</strong>.${brief ? '' : ' ' + escapeHtml(why)}</p>`;
}
/* ---------- GUIDED TURNS (play-together 2026-12-27) ----------
   The owner: "there has to be a loop by which the player goes through every turn". A first try put
   the four steps on a line above the cards and changed nothing else: "When I tap.. nothing much
   changes… the buttons are the same and so I'm still confused about what to do for that stage."
   So at a place each step now changes the screen and offers only what that step needs:
     Want  — what does the hero want now? (chips from the story, your own words, or Skip)
     Do    — three cards worded for that want: ask the world, try it (a roll), look for ideas;
             everything else behind "Something else…"
     Read  — the story's own "Read on" (the card waits)
     Write — the writing box opens under the newest result, with Words and Skip
   Saving or skipping starts the next turn at Want. Only at a place; the road, fights, councils and
   the Fellowship Phase are led by their own cards. State lives on char.saga.turn; Menu → Appearance
   turns it off (tor2e-turnline = '0'). The harness turns it off by default (window._guidedOff). */
const TURN_STEPS = [['want', 'Want'], ['do', 'Do'], ['read', 'Read'], ['write', 'Write']];
function turnLineOn() { try { return localStorage.getItem('tor2e-turnline') !== '0'; } catch (e) { return true; } }
function toggleTurnLine() {
  try { localStorage.setItem('tor2e-turnline', turnLineOn() ? '0' : '1'); } catch (e) {}
  refreshTurnLineLabel(); if (typeof renderPlay === 'function') renderPlay();
}
function refreshTurnLineLabel() {
  const b = document.getElementById('turnline-btn'); if (!b) return;
  b.innerHTML = `<span>Guided turns on the Story screen</span><span class="m-state">${turnLineOn() ? 'On' : 'Off'}</span>`;
}
function _choiceAct(c) { return (String((c && c.fn) || '').match(/^[A-Za-z_$][\w$]*/) || [''])[0]; }
function guidedOn(s, choices) {
  if (window._guidedOff || !turnLineOn() || !s || s.step !== 'location' || char.retired || !choices || !choices.length) return false;
  if ((typeof tableActive === 'function' && tableActive()) || (typeof heroDown === 'function' && heroDown())) return false;
  // Something more pressing leads (a fight to go back to, a chamber, a choice owed): no guide then.
  return ['playLookAround', 'playAttempt'].includes(_choiceAct(choices[0]));
}
/** The turn at this place: { key, step, want, base }. A new place starts at Want. */
function guidedTurn(s) {
  const key = 'loc|' + _playPlaceKey();
  let t = s.turn;
  if (!t || t.key !== key) { t = s.turn = { key, step: 'want', want: (t && t.want) || '' }; window._gtBaseKey = null; }
  // The story's line numbers live in memory and start again after a reload, so the line the turn
  // began at is kept in memory too (a saved one left the guide stuck after reopening the app).
  if (window._gtBaseKey !== key) { window._gtBaseKey = key; window._gtBase = _playFeedN; }
  // A result moves on to Write and opens the writing box under it once: after Do, or after a roll
  // made from the skill list while still at Want (the screen said "write it" while the guide said Want).
  const last = [..._playFeed].reverse().find(f => f.n && f.kind !== 'aside');
  if ((t.step === 'do' || t.step === 'want') && last && last.n > (window._gtBase || 0)) {
    t.step = 'write'; t.wn = last.n; window._gtWFrom = last.n; window._playQuillN = last.n; window._playQuillDraft = ''; window._playQuillFocusNext = false;
  }
  if (t.step === 'write') {
    // The Write step follows the newest line (play session S47/S53/S54): a second result (an
    // Ill-Fortune line, a fight) moves the box, Words and Skip to it, and a line written under the
    // turn's result or anything after it ends the turn. The box moves only while it holds no draft.
    const from = Math.min(window._gtWFrom || t.wn, t.wn);
    if (_playFeed.some(f => f.n >= from && (f.notes || []).length)) { t.step = 'want'; window._gtBase = _playFeedN; return t; }
    if (last && last.n > t.wn) {
      const held = window._playQuillN === t.wn && String(window._playQuillDraft || '').trim();
      if (!held && (window._playQuillN == null || window._playQuillN === t.wn)) { window._playQuillN = last.n; window._playQuillDraft = ''; }
      t.wn = last.n;
    }
    if (!_playFeed.some(f => f.n === t.wn)) { t.step = 'want'; window._gtBase = _playFeedN; }
  }
  return t;
}
function _gtSteps(now) {
  const at = TURN_STEPS.findIndex(([k]) => k === now);
  return `<ol class="gt-steps" aria-label="Your turn: step ${at + 1} of 4, ${TURN_STEPS[at][1]}"><li class="gt-lead" aria-hidden="true">Your turn</li>` +
    TURN_STEPS.map(([k, w], i) => `<li class="gt-step${i === at ? ' on' : ''}${i < at ? ' done' : ''}" aria-hidden="true">${i < at ? '✓ ' : ''}${w}</li>`).join('') + '</ol>';
}
function _gtShort(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim().replace(/[.!]+$/, ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; }
function _gtWho() { return escapeHtml(shortHeroName(char.name || 'your hero')); }
function guidedTurnHtml(s, choices) {
  const t = guidedTurn(s), who = _gtWho();
  if (t.step === 'want') {
    const errand = _gtShort(s.premise || '', 70);
    const chips = [];
    // The errand is often worded as news ("Word came that orcs…"), so it is offered as "Follow my
    // errand" with the errand under it, never spliced into "X wants to …" (beginner screens 2026-12-27).
    const ERR = 'follow the errand';
    // "Keep going" carries last turn's aim on in one tap (S43, S48); the two aims before it stay
    // as chips, so one mis-tap loses nothing (S41).
    const past = (s.turnWants || []).filter(w => w && w !== t.want).slice(0, 2);
    if (t.want) chips.push(['Keep going: ' + t.want, t.want, 'what you wanted last turn']);
    past.forEach(w => chips.push(['Back to: ' + w, w]));
    const have = new Set([t.want].concat(past));
    if (errand && !have.has(ERR)) chips.push(['Follow my errand', ERR, errand]);
    // Each suggestion is a different aim ("Follow my errand" and "Find out what happened here" read as the same, beginners 2026-12-27).
    if (!have.has('make sure it is safe here')) chips.push(['Look for danger', 'make sure it is safe here']);
    if (!have.has('meet someone who lives here')) chips.push(['Meet someone here', 'meet someone who lives here']);
    const chipHtml = chips.map(([lbl, want, sub], i) => `<button type="button" class="gt-chip${i === 0 ? ' primary' : ''}" data-bot="guided-want" onclick="guidedWant(${escapeHtml(JSON.stringify(want))})">${escapeHtml(lbl)}${sub ? `<small class="gt-sub">${escapeHtml(sub)}</small>` : ''}</button>`).join('');
    return `<div class="card guided-turn" data-bot="guided-turn" data-step="want">${_gtSteps('want')}
      <h4 class="gt-q">${t.want ? 'New turn. ' : ''}What does ${who} want now?</h4>
      <div class="gt-chips">${chipHtml}</div>
      <div class="gt-own"><input type="text" id="gt-want" autocomplete="off" placeholder="Or in your own words…" aria-label="What your hero wants, in your words" onkeydown="if(event.key==='Enter'){event.preventDefault();guidedWantOwn()}"><button type="button" class="btn btn-secondary" onclick="guidedWantOwn()">Go on</button></div>
      <div class="gt-more"><button type="button" class="btn btn-quiet" data-bot="guided-skip" onclick="guidedWant('')">Skip</button>
        <button type="button" class="btn btn-quiet" onclick="playHeadHome()">Head home</button>
        <button type="button" class="btn btn-quiet" onclick="guidedAll()">Show every choice</button></div>
      ${window._gtAll ? _gtAllHtml(choices, []) : ''}</div>`;
  }
  if (t.step === 'do') {
    const want = t.want;
    const C = (label, fn, hint) => ({ label, fn, hint });
    const three = [
      // Beginners could not tell Ask from Try ("both are dice"): say who acts.
      C('🔮 Ask the world', 'guidedActed();playAsk()', 'You wonder if something is so. The dice say yes or no.'),
      C('🎯 Try it', 'guidedActed();playAttempt()', 'Your hero tries something risky: search, climb, sneak.'),
      C('👀 Look for ideas', 'guidedActed();playLookAround()', 'No plan yet? Three words to imagine what is here.')
    ];
    return `<div class="card guided-turn" data-bot="guided-turn" data-step="do">${_gtSteps('do')}
      <h4 class="gt-q">How will ${who} go about it?</h4>
      <p class="gt-tip">${want ? `Wanting to ${escapeHtml(_gtShort(want, 60))}.` : 'Pick what to do.'} <button type="button" class="gt-change" onclick="guidedBack()">Change</button></p>
      ${playChoiceCards(three)}
      ${_gtAllHtml(choices, ['playAsk', 'playAttempt', 'playLookAround'])}</div>`;
  }
  // write
  const n = t.wn;
  return `<div class="card guided-turn" data-bot="guided-turn" data-step="write">${_gtSteps('write')}
      <h4 class="gt-q">What does that mean for ${who}?</h4>
      ${window._playQuillN === n ? '' : `<p class="gt-tip">Write a line about it, or go on. Writing is optional.</p>`}
      <div class="gt-more"><button type="button" class="btn btn-secondary" onclick="playSpark(${n},'words')">Words for an idea</button>
        ${window._playQuillN === n ? '' : `<button type="button" class="btn btn-secondary" onclick="playQuill(${n})">Write</button><button type="button" class="btn btn-quiet" data-bot="guided-skip" onclick="guidedSkipWrite()">Skip — next turn</button>`}</div></div>`;
}
function _gtAllHtml(choices, drop) {
  const rest = choices.filter(c => !drop.includes(_choiceAct(c)));
  if (!rest.length) return '';
  return `<details class="gt-all"${window._gtAll ? ' open' : ''}><summary>Other choices <small>— head home, rest, a fight… (${rest.length})</small></summary>${playChoiceCards(rest.map(c => Object.assign({}, c, { more: false })))}</details>`;
}
function guidedWant(want) {
  const s = sagaState(), t = guidedTurn(s);
  want = String(want || '').trim().replace(/^(to|wants? to)\s+/i, '').replace(/[.!]+$/, '');
  // The aim goes into the journal once something is done for it (guidedActed), so a mis-tap
  // writes nothing (play session S46). The last three aims are kept as chips (S41).
  if (want) s.turnWants = [want].concat((s.turnWants || []).filter(w => w !== want)).slice(0, 3);
  t.want = want; t.step = 'do'; window._gtBase = _playFeedN; window._gtAll = false;
  saveCharacter(); renderPlay();
}
/** A Do card was pressed: write the aim into the story and the journal, once per aim. */
function guidedActed() {
  const s = sagaState(), t = s.turn;
  if (!t || !t.want || t.loggedWant === t.want) return;
  t.loggedWant = t.want;
  playSay(`${_gtWho()} wants to ${escapeHtml(t.want)}.`, 'story');
  window._gtBase = _playFeedN; saveCharacter();
}
function _gtActive() { try { const s = sagaState(); return !window._guidedOff && turnLineOn() && s.step === 'location' && !!s.turn && s.turn.key === 'loc|' + _playPlaceKey(); } catch (e) { return false; } }
function guidedWantOwn() { const el = document.getElementById('gt-want'); const v = el ? el.value.trim() : ''; if (!v) { if (el) el.focus(); return; } guidedWant(v); }
function guidedBack() { const s = sagaState(), t = guidedTurn(s); t.step = 'want'; window._gtBase = _playFeedN; saveCharacter(); renderPlay(); }
function guidedSkipWrite() { const s = sagaState(), t = guidedTurn(s); t.step = 'want'; window._gtBase = _playFeedN; window._playQuillN = null; saveCharacter(); renderPlay(); }
function guidedAll() { window._gtAll = !window._gtAll; renderPlay(); }
/* ---------- Choice cards (storybook stage 2) ----------
   Two to four big picture cards with a few words each; anything beyond goes behind "More". The
   full wording stays in the button for screen readers and on hover; the card says it short. */
const CHOICE_SHORT = [
  [/^Go back to the haven/, 'Back to haven'], [/^Begin the next adventure/, 'Next adventure'], [/^Back to the fight/, 'Back to the fight'],
  [/^Fight the orc-band/, 'Fight them'], [/^Fight it as a Battle/, 'A Battle'], [/^Something attacks/, 'Attacked!'], [/^Something happens on the road/, 'Something happens'],
  [/^Go on to the next chamber/, 'Next chamber'], [/^They do not survive/, 'They fall'],
  [/^Face the Bout of Madness/, 'Face madness'], [/^Rest here a while/, 'Rest'], [/^Take a Fellowship Phase/, 'Fellowship'],
  [/^We have arrived/, 'Arrive'], [/^We are safe again/, 'Home safe'], [/^The Eye finds you/, 'The Eye'], [/^Ask around for news/, 'Hear the news'],
  [/^Play someone else/, 'Switch hero'], [/^Read the ending/, 'The ending'], [/^Make camp/, 'Camp'], [/^Rest the night/, 'Rest'], [/^Ask (?:a yes\/no question|the Oracle)/, 'Yes or no?'],
  [/^Back to the council/, 'The council'], [/^Win someone over/, 'Persuade'], [/^A long, hard task/, 'Hard task'], [/^Back to the task/, 'The task'],
  [/^Try to slip past them/, 'Slip past'], [/^Back to the road/, 'The road'], [/^Set out for home/, 'Head home'], [/^Set out on the road/, 'Set out'],
  [/^Set out somewhere else/, 'Elsewhere'], [/^Travel onward/, 'Travel on'], [/^Save your life/, 'Save yourself'], [/^Tend the wound/, 'Tend wound'],
  [/^Face the perilous area \((\d+) left\)/, 'Peril ($1)'], [/^Choose your Virtue/, 'Virtue'], [/^Choose your Reward/, 'Reward'],
  [/^Meet (?:it|the chamber): (.+)$/, '$1'], [/^Look around/, 'Look around'], [/^Try something/, 'Try something'], [/^Let it happen/, 'Let it happen'],
  [/^Pass it by/, 'Pass it by'], [/^Come round/, 'Come round'], [/^End the tale here/, 'End the tale']
];
function choiceShort(txt) {
  const t = String(txt).trim();
  for (const [re, out] of CHOICE_SHORT) { const m = t.match(re); if (m) return out.replace(/\$(\d)/g, (_, i) => m[+i] || ''); }
  const w = t.replace(/[—–:(].*$/, '').trim().split(/\s+/);
  return w.length <= 3 ? w.join(' ') : w.slice(0, 3).join(' ');
}
function playChoiceCards(choices) {
  const split = lbl => {
    const m = String(lbl).match(/^(\p{Extended_Pictographic}️?|[▶↩✔✖🏁↷⏳✝])\s*/u);
    return m ? [m[1], lbl.slice(m[0].length)] : ['', lbl];
  };
  const card = (c, i, extra) => {
    const [ico, txt] = split(c.label);
    const icId = (typeof EMOJI_ICON !== 'undefined') && EMOJI_ICON[String(ico).replace('️', '')];
    const short = choiceShort(txt);
    const full = txt + (c.hint ? ' — ' + c.hint : '');
    const act = (String(c.fn).match(/[A-Za-z_$][\w$]*(?=\()/) || [''])[0];
    return `<button type="button" class="choice ccard${i === 0 ? ' primary' : ''}${extra || ''}" data-bot="choice" data-bot-act="${act}" data-bot-short="${escapeHtml(short)}" onclick="${c.fn}" title="${escapeHtml(full)}" aria-label="${escapeHtml(short === full ? full : short + ' — ' + full)}">
        <span class="c-ico" aria-hidden="true">${icId ? `<svg class="ic"><use href="#${icId}"/></svg>` : (ico || '•')}</span>
        <strong class="c-short" aria-hidden="true">${escapeHtml(short)}</strong>
        ${c.hint ? `<small class="c-hint" aria-hidden="true">${escapeHtml(c.hint)}</small>` : ''}
        <span class="c-txt sr-only"><strong>${escapeHtml(txt)}</strong>${c.hint ? `<small>${escapeHtml(c.hint)}</small>` : ''}</span>
      </button>`;
  };
  // A card marked `more` always waits behind More (ending the saga: panel 2026-12-26).
  const front = choices.filter(c => !c.more), later = choices.filter(c => c.more);
  const main = front.length > 4 ? front.slice(0, 3) : front;
  const rest = (front.length > 4 ? front.slice(3) : []).concat(later);
  return `<div class="play-choices ccards" role="group" aria-label="What do you do?">
      ${main.map((c, i) => card(c, i)).join('')}
      ${rest.length ? `<button type="button" class="choice ccard ccard-more" data-bot="choice-more" onclick="this.parentNode.classList.toggle('show-more')" aria-label="More choices"><span class="c-ico" aria-hidden="true"><svg class="ic"><use href="#i-plus"/></svg></span><strong class="c-short">More</strong><small class="c-more-n">${rest.length} more thing${rest.length === 1 ? '' : 's'} to do</small></button>` : ''}
      ${rest.map((c, i) => card(c, i + 3, ' ccard-extra')).join('')}
    </div>`;
}
/* ---------- FIRST RUN (storybook stage 5) ----------
   No form, no dialog: a row of heroes to pick from. One tap loads the hero and asks only the one
   thing a sheet cannot supply — the reason to set out — and the story begins. */
function _pregenFace(p, px) {
  const field = (typeof CREST_FIELD !== 'undefined' && CREST_FIELD[p.culture]) || '#4a4036';
  const sil = (typeof cultureSilhouette === 'function' && cultureSilhouette(p.culture)) || '';
  const fig = sil ? sil.replace('<svg class="silhouette"', '<svg class="silhouette" x="12" y="10" width="40" height="48"') : '';
  return `<svg class="fr-face" width="${px}" height="${px}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="${field}"/><g class="pt-fig">${fig}</g><circle cx="32" cy="32" r="30" fill="none" class="fr-ring"/></svg>`;
}
/** What a ready-made hero is good at, so a newcomer can choose between them (sweep 2026-12-10: the cards
    said only "Captain", "Warden"…). Their three best skills, favoured first — straight from the sheet. */
function _pregenGoodAt(p) {
  const sk = p.skills || {};
  return Object.keys(sk).map(n => [n, (parseInt(sk[n].rating) || 0) + (sk[n].favoured ? .5 : 0)])
    .filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
}
function firstRunHtml() {
  const card = (p, i) => `<button type="button" class="fr-hero" data-bot="first-hero" data-bot-i="${i}" data-bot-src="${escapeHtml(p.src || '')}" onclick="playPickHero(${i})">
      <span class="sr-only">Play </span>${_pregenFace(p, 76)}<strong>${escapeHtml(shortHeroName(p.name))}</strong><small>${escapeHtml(String(p.culture || '').replace(/ of .*$/, ''))}</small>${p.calling ? `<small class="fr-call">${escapeHtml(p.calling)}</small>` : ''}<small class="fr-good">Good at ${escapeHtml(_pregenGoodAt(p).join(', '))}</small></button>`;
  const first = PREGENS[0] && PREGENS[0].src;
  const main = [], more = [];
  PREGENS.forEach((p, i) => (p.src === first ? main : more).push(card(p, i)));
  const art = typeof paintedScene === 'function' ? paintedScene('haven', { time: 'dusk' }) : '';
  return `<div class="first-run">
    <div class="card ornate play-scene story-scene fr-scene">${art}<div class="ss-head"><div class="eyebrow">A tale of Middle-earth</div><h3 class="card-title">Who will you play?</h3></div></div>
    <p class="fr-sub">Pick a ready-made hero. The story starts at once.</p>
    ${_soundAskHtml()}
    <div class="fr-cards">${main.join('')}</div>
    ${more.length ? `<details class="fr-more"><summary data-bot="first-more">More heroes</summary><div class="fr-cards">${more.join('')}</div></details>` : ''}
    <div class="fr-links"><button class="btn btn-secondary" data-bot="first-own" onclick="document.querySelector('.tab[data-tab=build]').click()">I'll make my own</button>
      <button class="btn btn-quiet" onclick="startTutorialFromWelcome()">${typeof tutorialOffered === 'function' && tutorialOffered() ? 'The tutorial' : 'New? Learn with the tutorial'}</button></div>
  </div>`;
}
/* Sound stays on by default, but the first screen asks once (owner's choice 2026-12-26; the
   accessibility expert wanted it off). A row on the page, not a dialog. */
function _soundAskHtml() {
  let asked = true; try { asked = localStorage.getItem('tor2e-sound') !== null || localStorage.getItem('tor2e-sound-asked') === '1'; } catch (e) {}
  if (asked) return '';
  return `<div class="fr-sound" role="group" aria-label="Sound"><span>Play with sound?</span><button type="button" class="btn btn-secondary" data-bot="sound-yes" onclick="soundAnswer(true)">Yes</button><button type="button" class="btn btn-quiet" data-bot="sound-no" onclick="soundAnswer(false)">No</button></div>`;
}
function soundAnswer(on) {
  try { localStorage.setItem('tor2e-sound', on ? '1' : '0'); localStorage.setItem('tor2e-sound-asked', '1'); } catch (e) {}
  if (typeof ambientSync === 'function') try { ambientSync(); } catch (e) {}
  if (typeof refreshSoundLabel === 'function') try { refreshSoundLabel(); } catch (e) {}
  const el = document.querySelector('.fr-sound'); if (el) el.remove();
  if (typeof showToast === 'function') showToast(on ? 'Sound on. Menu → Appearance turns it off.' : 'Sound off. Menu → Appearance turns it on.');
}
async function playPickHero(i) {
  loadPregen(i);
  if (typeof sfx === 'function') try { sfx('page'); } catch (e) {}
  if (await askHowYouPlay() === 'table') return;
  if (!(char.saga && char.saga.started)) await sagaBegin();
}
/** A game word with its plain meaning beside it, for the first screens a newcomer reads. */
function plainTerm(term, plain) { return `<span class="term-gl">${escapeHtml(term)} <small>(${escapeHtml(plain)})</small></span>`; }
/* A hero picked here used to start on table rules though the player was alone. One question:
   alone turns on Strider Mode (the solo rules); a table keeps the core rules. The answer is kept
   on the hero (char.playWhere), because a reload between picking the hero and beginning the saga
   used to drop the question, and the hero then began solo on table rules. Returns 'solo' / 'table'. */
async function askHowYouPlay() {
  const where = await showModal({
    title: 'How will you play?',
    message: `On your own, the app plays the world for you with the solo rules — ${plainTerm('Strider Mode', 'the rules for playing alone')}. At a table, a ${plainTerm('Loremaster', 'the player who runs the game')} tells the story and the others play their own heroes.`,
    buttons: [
      { label: 'On my own', value: 'solo' },
      { label: 'At a table, with a Loremaster', value: 'table' }
    ]
  });
  if (!where) return null;
  char.playWhere = where;
  if (where === 'solo') { setStriderMode(true); saveCharacter(); render(); if (typeof refreshStriderUI === 'function') refreshStriderUI(); }
  // At a table the Loremaster tells the story: no solo saga prompt, straight to joining the table.
  if (where === 'table') { saveCharacter(); render(); if (typeof openCampaign === 'function') openCampaign(); }
  return where;
}
/** The story's "Begin" button: asks how you play first, if this hero was never asked. */
async function playBeginStory() {
  const asked = char.playWhere || char.striderMode || char.moriaMode || (typeof tableActive === 'function' && tableActive());
  if (!asked && await askHowYouPlay() !== 'solo') return renderPlay();
  // The question is skipped when the answer is already known, and nothing said so (play-together S2).
  const remembered = !char.playWhere && (char.striderMode || char.moriaMode) && !(typeof tableActive === 'function' && tableActive());
  if (remembered) { char.playWhere = 'solo'; saveCharacter(); }
  await sagaBegin();
  if (remembered && char.saga && char.saga.started) playSay(`You are playing on your own, with the solo rules — as chosen before. <small>To change it: Menu → Alone or at a table?</small>`, 'aside');
  renderPlay();
}

/* ---------- TEACHING CARDS (storybook stage 5) ----------
   The rules are taught once each, in the first adventure, at the moment they first matter —
   a quiet card above the choices, never a dialog. Seen cards are remembered per hero. */
const TEACH = {
  start:   ['i-feather', 'How to play', 'Every turn has four steps: Want (what does your hero want?), Do (try it, ask the world, or look for ideas), Read what happens, and Write what it means. At a place the app walks you through them. Your hero is in the circle at the top: the red ring is Endurance (your health), the gold ring is Hope (spirit you spend for an extra die).'],
  roll:    ['i-dice', 'A roll', 'One big die and a die for each rank of skill. Reach the Target Number to succeed. An Eye on the big die is bad luck; the Rune is the best there is.'],
  road:    ['i-boot', 'The road', 'Travel a stretch at a time (about a day\'s walk). Each stretch starts with a roll of your Travel skill: it decides how far you get before the next thing happens on the way. Then tap Something happens to meet it. The tiredness of the road (Travel Fatigue) lands on you when you arrive.'],
  fight:   ['i-swords', 'A fight', 'Tap a foe to strike it. Then each foe strikes back. Your stance trades safety for force. At 0 Endurance you fall.'],
  council: ['i-users', 'A council', 'You are winning someone over. Tap a skill to speak. The candles are your time; the tally is how far you have come.'],
  shadow:  ['i-rain', 'Shadow', 'Shadow eats into your Hope (the dark part of the gold ring). When they meet you are Miserable. Rest between adventures washes some away.'],
  wounded: ['i-drop', 'Wounded', 'A Wound takes days to heal and cracks your portrait. A Healing roll helps. A second Wound leaves you Dying; at 0 Endurance you drop unconscious.']
};
const TEACH_KEY = 'tor2e-explained';
function _teachSeen() { try { return (JSON.parse(localStorage.getItem(TEACH_KEY)) || {})[activeCharId] || {}; } catch (e) { return {}; } }
function teachDue(fight) {
  if (!char.culture || (typeof tableActive === 'function' && tableActive())) return null;
  const seen = _teachSeen(), s = sagaState(), j = char.journey || {};
  const order = [
    ['start', !!s.started],
    ['fight', !!fight && !(char.battle && char.battle.active)],
    ['council', window._playSceneKind === 'council'],
    // The roll lesson comes at the first roll: last in the queue, it arrived after two Travel rolls
    // had already been made and read (play-together S11).
    ['roll', !!(history && history.length)],
    ['wounded', !!char.wounded],
    ['shadow', (parseInt(char.shadow) || 0) + (parseInt(char.scars) || 0) > 0],
    ['road', !!j.active && ['journey', 'home'].includes(s.step)]
  ];
  const hit = order.find(([k, on]) => on && !seen['solo_' + k]);
  if (!hit) return null;
  // A lesson is read once the player has moved on from where it appeared: it used to stay on every
  // screen until "Got it" was pressed (understand 2026-12-24). "Got it" still closes it at once.
  const k = hit[0], at = { k, step: s.step || '', n: typeof _playFeedN !== 'undefined' ? _playFeedN : 0 };
  const was = window._teachShownAt;
  if (was && was.k === k && (was.step !== at.step || at.n - was.n >= 4)) { _teachMark(k); return teachDue(fight); }
  // A lesson that was on screen and gives way to a newer one has been read: it must not come back.
  if (was && was.k !== k && !seen['solo_' + was.k]) _teachMark(was.k);
  if (!was || was.k !== k) window._teachShownAt = at;
  return k;
}
function _teachMark(k) {
  let all = {}; try { all = JSON.parse(localStorage.getItem(TEACH_KEY)) || {}; } catch (e) {}
  all[activeCharId] = Object.assign({}, all[activeCharId], { ['solo_' + k]: 1 });
  try { localStorage.setItem(TEACH_KEY, JSON.stringify(all)); } catch (e) {}
  window._teachShownAt = null;
}
function teachCardHtml(fight) {
  const k = teachDue(fight); if (!k) return '';
  const [ic, title, text] = TEACH[k];
  return `<div class="teach-card" role="note" data-teach="${k}"><svg class="ic tc-ic" aria-hidden="true"><use href="#${ic}"/></svg><div><strong>${escapeHtml(title)}</strong><p>${escapeHtml(text)}</p></div><button type="button" class="btn btn-quiet tc-ok" onclick="teachDone('${k}')">Got it</button></div>`;
}
function teachDone(k) {
  _teachMark(k);
  if (typeof renderPlay === 'function') renderPlay();
}

/* ---------- WELCOME BACK (storybook stage 5) ----------
   A returning player goes straight into the scene; the first beat says where the story left off. */
function _recapLine(t) {
  t = String(t || '')
    .replace(/\s*\([^()]*\broll\b[^()]*\)/gi, '')
    .replace(/\s*\bRoll [A-Z][A-Za-z]*\.?/g, '')
    .replace(/\s*[+−-]\d+ (?:Travel )?Fatigue\.?/gi, '')
    .replace(/\s+/g, ' ').trim();
  if (t.length > 160) t = t.slice(0, 157).replace(/\s+\S*$/, '') + '…';
  return t;
}
function playWelcomeBack() {
  const s = sagaState();
  if (!char.culture || !s.started || s.ended || char.retired) return false;
  if (typeof tableActive === 'function' && tableActive()) return false;
  if (_playFeed.length) return false;
  // Opening the app to play again is a new session: count it, so the campaign line does not read
  // "Session 0" after days of play (understand 2026-12-24). A reload in the same session is not.
  const today = new Date().toDateString();
  if (!s.inSession || s.sessionDay !== today) { s.sessions = (parseInt(s.sessions) || 0) + 1; s.inSession = true; s.sessionDay = today; s.sessionClosedDay = null; saveCharacter(); }
  // The session seal was drawn before this count, so it showed the old number (panel 2026-12-26).
  if (typeof renderCampSeals === 'function') renderCampSeals();
  // "Last time" quotes the player's own words when there are any; otherwise the last story line,
  // with the roll in brackets and the rule bits ("Roll Hunting. +2 Travel Fatigue.") taken out —
  // the raw lines put a dice pill and rules text into the first thing a returning player reads.
  const ents = ((typeof journal !== 'undefined' && journal && journal.entries) || [])
    .filter(e => e && e.text && String(e.text).trim() !== String(s.premise || '').trim()
      && !(s.endedHow && String(e.text).trim() === String(s.endedHow).trim()));   // a reopened saga's ending is not 'last time'
  const own = ents.filter(e => e.kind === 'prose');
  const pick = own.length ? own.slice(-1) : ents.filter(e => e.source === 'play').slice(-1);
  const lines = pick.map(e => _recapLine(e.text)).filter(Boolean).map(t => escapeHtml(t));
  const sit = _playSituation();
  if (s.lastLine) lines.splice(0, lines.length, escapeHtml(s.lastLine));
  // What is waiting for you, so a returning player need not have written a good closing line
  // (panel 2026-12-26): a finished adventure, choices owed, points to spend.
  const waiting = [];
  if (s.step === 'fellowship' && !s.fpTaken) waiting.push('your adventure is over, and a Fellowship Phase is due');
  try { (owedChoices() || []).filter(o => !/claimMilestone/.test(o.fn)).forEach(o => waiting.push(String(o.label || '').replace(/^\S+\s/u, '').replace(/<[^>]+>/g, '').toLowerCase())); } catch (e) {}
  const sp = parseInt(char.skillPts) || 0, ap = parseInt(char.advPts) || 0;
  if ((sp || ap) && s.step === 'fellowship') waiting.push(`${sp} Skill and ${ap} Adventure points wait to be spent`);
  // The newest results after your own last line: the Story screen's lines live in memory, so the
  // Stealth success and the Oracle's twist words just before closing the app vanished from it
  // (play-together S19). They are in the journal; say them here too.
  let recent = [];
  if (!s.lastLine) {
    const lastOwn = own.length ? ents.lastIndexOf(own[own.length - 1]) : -1;
    recent = ents.slice(lastOwn + 1).filter(e => e.kind !== 'prose' && e.source === 'play').slice(-3)
      .map(e => _recapLine(e.text)).filter(t => t && !lines.includes(escapeHtml(t)));
  }
  playSay(`<strong>Welcome back.</strong> ${lines.length ? 'Last time: ' + lines.join(' … ').replace(/([^.!?…"'”’])\s*$/, '$1.') + ' ' : ''}You are ${escapeHtml(sit.title).replace(/^At /, 'at ').replace(/^On /, 'on ').replace(/^The /, 'on the ')}.` +
    (recent.length ? `<span class="wb-recent"><small>Just before you stopped:</small><span>${recent.map(t => `<span>${escapeHtml(t)}</span>`).join('')}</span></span>` : '') +
    (waiting.length ? ` <small>Waiting for you: ${escapeHtml(waiting.slice(0, 3).join('; '))}.</small>` : ''), 'aside');
  { const wb = _playFeed[_playFeed.length - 1]; if (wb) wb.write = true; }
  // A road event you had not answered comes back with its card (and its Words / Name), not just a
  // line of recap: reopening the app at a Short Cut showed only "Welcome back" (play-together 2026-12-27).
  // It is shown again, not told again, so the journal does not get it twice.
  try {
    const j = char.journey || {};
    if (j.active && ((j.pendingEventRoll && j.pendingEventRoll.skill) || j.pendingScene)) {
      const ev = (j.events || []).slice().reverse().find(e => e && e.ev);
      if (ev) _playFeed.push({ text: journeyEventCard(ev), kind: 'event', n: ++_playFeedN });
    }
  } catch (e) {}
  if (typeof openNavGroup === 'function') openNavGroup('play');
  if (typeof renderPlay === 'function') renderPlay();
  return true;
}
function _renderPlayBody(host, s, pp) {
  if (!char.culture) { host.innerHTML = firstRunHtml(); return; }
  if (!s.started) {
    host.innerHTML = '<div class="card play-empty"><div class="eyebrow">Ready</div><h3 class="card-title">Your story hasn\'t started</h3>' +
      '<p>You have a hero. Now they need a reason to leave home — that is all a campaign needs to begin.</p>' +
      '<button class="btn btn-block" onclick="playBeginStory()">Begin — give me a reason to go</button>' +
      '<button class="btn btn-secondary btn-block" data-bot="play-join-table" onclick="openCampaign()">Playing at a table? Join it</button></div>';
    return;
  }
  if (s.ended) {
    // The last line, then the ways on: read it back, a new hero, or carry on (understand 2026-12-24).
    host.innerHTML = '<div class="card play-empty"><div class="eyebrow">The end</div><h3 class="card-title">The tale is told</h3>' +
      `<p>The last line of ${escapeHtml(possessive(heroLabel(char)))} story:</p><p><em>${escapeHtml(s.endedHow)}</em></p>` +
      `<p class="hint" style="text-align:left">${parseInt(s.sessions) || 0} session${parseInt(s.sessions) === 1 ? '' : 's'} · ${parseInt(s.adventures) || 0} adventure${parseInt(s.adventures) === 1 ? '' : 's'}. Your journal keeps the whole story.</p>` +
      '<button class="btn btn-block" data-bot="end-new-hero" onclick="openRoster()">Start a new hero</button>' +
      '<button class="btn btn-secondary btn-block" onclick="openNavGroup(\'journal\')">Read the story in your journal</button>' +
      '<button class="btn btn-secondary btn-block" data-bot="end-save" onclick="exportChronicleMarkdown(\'split\')">Save a copy of the story</button>' +
      '<button class="btn btn-quiet btn-block" onclick="sagaReopen().then(renderPlay)">Actually, continue it</button></div>';
    return;
  }

  if (_placeFight() && window._playSceneKind !== 'fight') {
    const k = window._playSceneKind, sc = PLAY_SCENES[k];
    const feedS = _playFeed.slice(-6).map(f => _beatHtml(f, f.kind === 'aside' ? 'aside' : '')).join('');
    const done = sc.done();
    // A Rune or an Eye on a council or task roll is offered now, not after the scene ends.
    host.innerHTML = _playConditionBanner() + playFortuneBanner() +
      teachCardHtml(false) + `<div class="card play-fight-log"><div class="eyebrow">${escapeHtml(sc.label)}</div>
        ${feedS ? `<div class="play-feed" aria-live="polite">${feedS}</div>` : ''}
        <button type="button" class="btn ${done ? '' : 'btn-secondary '}btn-block" data-bot="scene-act" data-bot-act="playEndScene" data-bot-done="${!!done}" onclick="playEndScene()">${done ? 'Back to the story' : 'Leave this for now — back to the story'}</button></div>
      ${k === 'fp' || k === 'mfp' ? '' : playRollAnyHtml()}`;
    return;
  }
  if (window._playFightPlaced) {
    const e = enc(), b = char.battle || {};
    const feedF = _playFeed.slice(-8).map(f => _beatHtml(f, f.kind === 'aside' ? 'aside' : '')).join('');
    host.innerHTML = _playConditionBanner() + playFortuneBanner() + teachCardHtml(true) +
      `<div class="card play-fight-log"><div class="eyebrow">${b.active ? 'A battle' : 'A fight'}${_playFoesStanding() ? ` — round ${parseInt(e.round) || 1}` : ''}</div>
        <p class="hint" style="text-align:left;margin:0 0 6px">${b.active && !_playFoesStanding() ? 'Lead the Band through the Clash here. When the foe is broken, the story goes on.' : 'Fight it out here. When the last foe falls or you get away, the story goes on.'}</p>
        ${feedF ? `<div class="play-feed" aria-live="polite">${feedF}</div>` : ''}</div>
      ${playRollAnyHtml()}`;
    return;
  }
  const sit = char.retired ? _playRetiredSituation() : _playSituation();
  const choices = _playChoices();
  // A guided turn may move to Write and open the writing box under the result: before the story is drawn.
  if (guidedOn(s, choices)) guidedTurn(s);
  const beats = _playBeats();
  const feed = _playFeed.length
    ? _playFeed.slice(-8).map(f => _beatHtml(f, (f.kind === 'aside' ? 'aside ' : '') + (beats.cur.includes(f) ? 'beat-cur' : 'beat-old'))).join('')
    : '';
  const jr = char.journey || {};
  const terrain = typeof sceneTerrain === 'function' ? sceneTerrain() : 'road';
  // A journey planned on the map shows the real map, with you on it; others keep the drawn strip.
  const road = (jr.active && parseInt(jr.totalHexes) > 0)
    ? (Array.isArray(jr.route) && typeof liveRouteMap === 'function') ? liveRouteMap(jr)
    : (typeof routeMap === 'function'
        ? routeMap(parseInt(jr.currentHex) || 0, parseInt(jr.totalHexes), jr.nextEventHex, jr.origin || char.safeHaven, jr.destination, terrain, { log: jr.events, days: parseInt(jr.daysElapsed) || 0 })
        : _roadStrip(parseInt(jr.currentHex) || 0, parseInt(jr.totalHexes), jr.nextEventHex)) : '';
  const opts = _sceneArtOpts(s), mood = _sceneMood(s);
  opts.time = (mood.match(/data-time="([a-z]+)"/) || [])[1]; opts.season = (mood.match(/data-season="([a-z]+)"/) || [])[1];
  opts.hope = char.hopeMax > 0 ? Math.max(0, (parseInt(char.hopeCur) || 0) - (parseInt(char.shadow) || 0) - (parseInt(char.scars) || 0)) / char.hopeMax : 1;
  const art = typeof paintedScene === 'function' ? paintedScene(terrain, opts) : (typeof terrainVignette === 'function' ? terrainVignette(terrain, opts) : '');
  const waiting = beats.waiting > 0;
  host.classList.toggle('beats-waiting', waiting);
  host.innerHTML =
    _playConditionBanner() +
    `<div class="play-left"><div class="card ornate play-scene story-scene${['journey', 'home'].includes(s.step) && (char.journey || {}).active ? ' on-road' : ''}" ${mood}>
       ${art}
       <div class="ss-head"><div class="eyebrow">Where you are</div>
       <h3 class="card-title">${escapeHtml(sit.title)}</h3></div>
     </div>
     <div class="story-body">
       ${sit.text ? `<details class="play-sit-wrap"${_playFeed.length && s.step !== 'haven' ? '' : ' open'}><summary class="play-sit">${sit.text}</summary></details>` : ''}
       ${missionActive() && char.mission.objective && s.step !== 'haven' ? `<p class="play-mission"><small>Mission</small> ${escapeHtml(char.mission.objective)}</p>` : ''}
       ${road}
       ${feed ? `<div class="play-feed story-beat${waiting ? ' waiting' : ''}" aria-live="polite"${waiting ? ' role="button" tabindex="0" onclick="playNextBeat()" onkeydown="if(event.key===\'Enter\'||event.key===\' \')playNextBeat()"' : ''}>${feed}${waiting ? `<span class="beat-next" data-bot="beat-next" aria-label="Read on">Read on · ${beats.waiting} more <svg class="ic" aria-hidden="true"><use href="#i-chev"/></svg></span>` : ''}</div>` : ''}
     </div>${_playStoryCard(!!road)}${typeof heroPlate === 'function' ? heroPlate(!road) : ''}</div>
     ${_playOneBox(s, choices, beats)}
     ${playRollAnyHtml()}${playStorySoFarHtml()}`;
  // Round 8: when the story moves (home → road → place), the scene cross-fades and its heading writes in
  const key = (s.step || '') + '|' + terrain + '|' + (jr.active ? 1 : 0);
  if (window._playSceneKey && window._playSceneKey !== key) { const sc = host.querySelector('.play-scene'); if (sc) sc.classList.add('scene-change'); }
  window._playSceneKey = key;
}
/** Tablet (round 5): under the scene, the story so far from the Chronicle, and the last road
    walked on the map when you are not on one now. Hidden on phones, where the page is already long. */
/** Round 5: the scene takes the colour of the story's season and hour, and dims in dark lands. */
/** Round 6: what the scene art adds on top of the land — the road, mist, the Eye. */
function _sceneArtOpts(s) {
  const jr = char.journey || {};
  const onRoad = ['journey', 'home'].includes(s && s.step) && !!jr.active;
  const region = String(jr.active ? ((typeof journeyRegionNow === 'function' ? journeyRegionNow(jr, parseInt(jr.currentHex) || 0) : '') || jr.region || '') : '').toLowerCase();
  const mist = (typeof isMoria === 'function' && isMoria()) || /dark|shadow/.test(region);
  let eye = 0;
  if (typeof isSolo === 'function' && isSolo() && typeof huntThreshold === 'function') {
    const hunt = huntThreshold(char);
    const ea = parseInt(char.eyeAwareness) || 0;
    if (hunt > 0 && ea >= hunt - 4) eye = Math.min(1, (ea - (hunt - 4)) / 4 + .25);
  }
  // Round 7: weather from the story's season and hour — snow in winter, leaves in autumn, stars at night
  const mood = _sceneMood(s);
  const season = (mood.match(/data-season="([a-z]+)"/) || [])[1], time = (mood.match(/data-time="([a-z]+)"/) || [])[1];
  const weather = (typeof isMoria === 'function' && isMoria()) ? '' : time === 'night' ? 'stars' : season === 'winter' ? 'snow' : season === 'autumn' ? 'leaves' : '';
  return { road: onRoad, mist, eye, weather };
}
function _sceneMood(s) {
  const jr = char.journey || {};
  let season = jr.active && jr.season ? String(jr.season).toLowerCase() : '';
  try { if (!season && typeof journal !== 'undefined' && journal.clock && typeof monthSeason === 'function') season = String(monthSeason(journal.clock.month) || '').toLowerCase(); } catch (e) {}
  const step = s && s.step;
  const time = step === 'fellowship' ? 'night' : (step === 'haven' || step === 'home') && !jr.active ? 'dusk' : 'day';
  const region = String(jr.active ? (typeof journeyRegionNow === 'function' ? (journeyRegionNow(jr, parseInt(jr.currentHex) || 0) || jr.region) : jr.region) : '').toLowerCase();
  const gloom = (typeof isMoria === 'function' && isMoria()) || /dark|shadow/.test(region);
  return `data-season="${escapeHtml(season || 'spring')}" data-time="${time}"${gloom ? ' data-gloom="1"' : ''}`;
}
function shortHeroName(n) {
  const m = String(n).split(/,|\s+(?:son|daughter|child) of\s+|\s+['‘“"(]/i)[0].trim();
  return m || String(n);
}
function _playStoryCard(onRoad) {
  const ents = (typeof journal !== 'undefined' && journal && Array.isArray(journal.entries)) ? journal.entries : [];
  const lines = ents.slice(-6).map(e => {
    const t = (typeof _playPlainText === 'function' ? _playPlainText(e.text) : String(e.text || '')).trim();
    return t ? `<p class="${e.kind === 'auto' ? 'ps-auto' : ''}">${escapeHtml(t.length > 220 ? t.slice(0, 217) + '…' : t)}</p>` : '';
  }).filter(Boolean).join('');
  const jr = char.journey || {};
  const lastRoad = !onRoad && Array.isArray(jr.route) && jr.route.length && typeof liveRouteMap === 'function'
    ? `<div class="eyebrow">The road behind you</div>${liveRouteMap(jr)}` : '';
  if (!lines && !lastRoad) return '<div class="card play-story empty"><div class="eyebrow">The story so far</div><p class="ps-empty">Nothing written yet — what you do here is set down in your Chronicle as you go.</p></div>';
  return `<div class="card play-story">${lines ? `<div class="eyebrow">The story so far</div><div class="ps-lines">${lines}</div>` : ''}${lastRoad}</div>`;
}
/** Pinned quick rolls on Play (round 3): the hero's three strongest skills, plus "Again" for
    the last roll made anywhere — so the common rolls never need a trip to the Roll tab. */
/* ---------- ▶ PLAY ROLL TRAY ----------
   Play is the one screen: every roll a player makes in play — any skill, Valour, Wisdom, a weapon,
   and in Moria the Band's Dispositions and its Endurance and Fatigue tests — sits in one tray pinned
   above the nav on a phone (open beside the choices on a tablet). The result lands in the story feed
   as a dice pill and what it means; "Details" opens the full dice in the drawer. */
function _trayHasBand() { return typeof isMoria === 'function' && isMoria() && ((char.band && char.band.allies) || []).length > 0; }
/** Storybook: no tray. Every skill lives on the hero's Skills page (tap to roll); in Moria the Band's
    Dispositions on its own page. This is the one way in from a story screen. */
/* The cards, with at most one box beside them: up to four stacked under the scene (a lesson, a
   milestone, an offer and "Try this first", panel 2026-12-26). An offer to roll comes first, then a
   milestone, then a lesson; the others wait for the next screen. */
function _playOneBox(s, choices, beats) {
  const fortune = playFortuneBanner();
  const ms = fortune ? '' : playMilestoneBanner();
  const teach = fortune || ms ? '' : teachCardHtml(false);
  // Guided turns at a place: the step's own card replaces the full set of choices.
  if (guidedOn(s, choices)) return fortune + guidedTurnHtml(s, choices) + ms + teach;
  return fortune + playNextHint(s, choices) + playChoiceCards(choices) + ms + teach;
}
function playStorySoFarHtml() {
  const n = (typeof journal !== 'undefined' && journal && journal.entries) ? journal.entries.length : 0;
  const sg = char.saga || {};
  // Stopping for the night was hidden in the portrait sheet and a folded box (panel 2026-12-26).
  const closed = !sg.inSession && sg.sessionClosedDay === new Date().toDateString();
  const stop = sg.started && !sg.ended && !closed && !char.retired && !(typeof tableActive === 'function' && tableActive())
    ? `<button type="button" class="btn btn-quiet" data-bot="play-stop" onclick="sagaEndSession()"><svg class="ic" aria-hidden="true"><use href="#i-moon"/></svg>Stop for tonight</button>` : '';
  if (!n && !stop) return '';
  return `<div class="play-sofar">${n ? `<button type="button" class="btn btn-quiet" onclick="openStorySheet()"><svg class="ic" aria-hidden="true"><use href="#i-book"/></svg>The story so far</button>` : ''}${stop}</div>`;
}
function playRollAnyHtml() {
  if (!char.culture) return '';
  const band = _trayHasBand();
  return `<div class="play-rollany"><button type="button" class="btn btn-secondary" onclick="openPeek('hero','skills')"><svg class="ic" aria-hidden="true"><use href="#i-dice"/></svg>Roll a skill</button>${band ? `<button type="button" class="btn btn-secondary" onclick="openPeek('band')"><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg>Roll for the Band</button>` : ''}</div>`;
}
/** The one question asked before the dice: the real choices (spend Hope, use an ally's Gift).
    Everything the rules apply by themselves is applied and named in the result. Nothing to choose → no question. */
async function _rollPrompt(title, line, opts) {
  if (!opts.length) return { go: true, picks: {} };
  const go = await showModal({
    title, message: `<p style="margin:0 0 10px">${line}</p>` + opts.map(o =>
      `<label class="rp-opt"><input type="${o.radio ? 'radio' : 'checkbox'}" name="${o.radio || o.id}" id="rp-${o.id}" value="${o.id}"${o.checked ? ' checked' : ''}><span>${o.label}</span></label>`).join(''),
    buttons: [{ label: 'Roll', value: true }, { label: 'Not now', value: false, cancel: true }]
  });
  const picks = {};
  opts.forEach(o => { const el = document.getElementById('rp-' + o.id); picks[o.id] = !!(el && el.checked); });
  return { go: !!go, picks };
}
/** A dice result as one line of the story: the pill, a word, what it means, and the full dice one tap away. */
/** What the big die and the hero's state did to a roll, in small words after its line: the Eye,
    the Rune, and Weary (a Weary failure never said why the total was low, panel 2026-12-26). */
function _featNotes(feat, ok) {
  const die = feat === 'rune' ? ' <small>The Rune on the big die: it succeeds whatever the total.</small>'
    : feat === 'eye' ? ` <small>The Eye on the big die counts as nothing${ok ? ' — the other dice carried it' : ' — a bad omen'}.</small>` : '';
  const weary = heroIsWeary() && feat !== 'rune' ? ' <small>You are Weary: Success dice showing 1, 2 or 3 counted as nothing.</small>' : '';
  return die + weary;
}
function _playRollSaid(label, total, tn, ok, icons, meaning, extra, feat) {
  const word = !ok ? 'Failure' : icons >= 2 ? 'Extraordinary success' : icons === 1 ? 'Great success' : 'Success';
  // The Eye, the Rune and the ✦ were never named on the line (understand 2026-12-24).
  const die = _featNotes(feat, ok);
  const great = ok && icons ? ` <small>Each ✦ (a 6) makes it better than an ordinary success: done faster, quieter, or more completely.</small>` : '';
  return `${rollPillHtml(label, total, tn, ok)} <strong>${word}</strong>${meaning ? ' — ' + escapeHtml(meaning) : ''}${die}${great}${extra ? ' ' + extra : ''} <button type="button" class="pt-details" onclick="openRollDrawer()">Details</button>`;
}
function _playAfterRoll() {
  if (typeof renderPlay === 'function') renderPlay();
}
async function playTrayRoll(name) {
  if (_playDownGuard()) return;
  const r = _rollables().find(x => x.item.name === name); if (!r) return;
  const hope = parseInt(char.hopeCur) || 0;
  const tn = parseInt(char[r.item.attr + 'TN']) || 0;
  const fav = r.s.favoured || r.blessingFav;
  const opts = [];
  if (hope > 0) opts.push({ id: 'hope', label: `Spend 1 Hope for +${diceState.inspired ? 2 : 1} ${diceState.inspired ? 'dice (Inspired)' : 'die'} <small>(${hope} Hope left)</small>` });
  // "0 dice against TN 13" said nothing to a beginner (understand 2026-12-24).
  const nr = parseInt(r.s.rating) || 0;
  // Gear adds dice (a Useful Item +1, a blessing +2): the sentence said "1 Success die" while 2 were rolled (panel 2026-12-26).
  const gear = r.item.isProf ? 0 : _skillBonusDice(name), all = nr + gear;
  const gearW = gear ? ` — your ${escapeHtml(name)} rating ${nr} and ${gear} from your gear` : ` (your ${escapeHtml(name)} rating)`;
  const line = (all ? `You roll the big Feat die and ${all} Success ${all === 1 ? 'die' : 'dice'}${gearW}.` : `You have no training in ${escapeHtml(name)}, so you roll only the big Feat die.`) +
    ` Reach <strong>${tn}</strong> or more to succeed — that number is the TN, the target number.${fav ? ' You are Favoured: two Feat dice, keep the better.' : ''}`;
  const p = await _rollPrompt(`Roll ${name}`, line, opts);
  if (!p.go) return;
  diceState.hopeSpend = !!p.picks.hope;
  const before = history.length ? history[0] : null;
  window._inlineToPlay = true;
  try { quickRoll(r.item, r.s); } finally { window._inlineToPlay = false; }
  const h = history[0];
  if (!h || h === before) return;
  const ok = String(h.outcome).startsWith('SUCCESS');
  const meaning = typeof rollMeaning === 'function' ? rollMeaning(name, ok, !!r.item.isProf) : '';
  playNote(_playRollSaid(name, h.total, h.tn, ok, ok ? (parseInt(h.icons) || 0) : 0, meaning, '', h.feat));
  if (_gtActive()) { if (!ok) playSay('<em>A failure should cost something: it takes far longer, someone notices, something is lost, or the way is shut.</em>', 'aside'); }
  else playSay(ok
    ? '<em>Say what this means in the story — in your head, or with the feather beside the line to write it down. Then choose what you do next.</em>'
    : '<em>Say what it costs you — in your head, or with the feather beside the line. For example: it takes far longer; someone notices; something is lost or broken; the way is shut. Then choose what you do next.</em>', 'aside');
  _playAfterRoll();
}
async function playBandRoll(key) {
  if (_playDownGuard()) return;
  const d = DISPOSITIONS.find(x => x.key === key); if (!d) return;
  const hope = parseInt(char.hopeCur) || 0, focus = char.band.dispositionFocus === key;
  const gifts = [];
  missionAllies().filter(a => !a.outOfAction).forEach(a => {
    if (!a.giftWasted && a.gift) gifts.push({ id: 'g_' + a.id, val: a.id, label: `${escapeHtml(a.name)}'s Gift — ${escapeHtml(a.gift)} (+1 die)` });
    if (a.kinglyGift) gifts.push({ id: 'k_' + a.id, val: a.id + '|kingly', label: `${escapeHtml(a.name)}'s Kingly Gift — ${escapeHtml(a.kinglyGift.name)} (+1 die, re-rolls an Eye)` });
  });
  const opts = [];
  if (hope > 0) opts.push({ id: 'hope', label: `Spend 1 Hope for +${focus ? '2 dice (your Disposition Focus)' : '1 die'} <small>(${hope} Hope left)</small>` });
  gifts.forEach(g => opts.push({ id: g.id, radio: 'gift', label: g.label }));
  const p = await _rollPrompt(`Band: ${d.name}`, `${parseInt(char.band.dispositions[key]) || 0} dice against TN ${bandTN()}${bandWeary() ? ' · the Band is Weary' : ''}`, opts);
  if (!p.go) return;
  const gEl = document.getElementById('band-gift-pick'), hEl = document.getElementById('band-hope-spend');
  const g = gifts.find(x => p.picks[x.id]);
  if (gEl) { gEl.innerHTML = _giftOptionsHTML('band'); gEl.value = g ? g.val : ''; }
  if (hEl) hEl.checked = !!p.picks.hope;
  const r = rollDisposition(key);
  if (!r) return;
  const ok = String(r.outcome).startsWith('SUCCESS');
  const sum = document.getElementById('band-roll-summary');
  const extras = sum ? _playPlainText(sum.innerHTML.split('<br>').slice(1).join(' · ')) : '';
  playNote(_playRollSaid('Band ' + d.name, r.total, bandTN(), ok, ok ? r.icons : 0, '', extras ? `<small>${escapeHtml(extras)}</small>` : ''));
  _playAfterRoll();
}
async function playBandTest(kind) {
  if (_playDownGuard()) return;
  if (kind === 'endurance') {
    const t = await showModal({ title: 'Band Endurance test', message: 'How bad was the blow? (the Damage Threat)', buttons: [
      ...Object.keys(DAMAGE_THREAT).map(k => ({ label: `${k[0].toUpperCase() + k.slice(1)} (TN ${bandTN() + DAMAGE_THREAT[k]})`, value: k })),
      { label: 'Not now', value: null, cancel: true }] });
    if (!t) return;
    const out = await enduranceTest(t); if (!out) return;
    playNote(_playRollSaid('Endurance test', out.r.total, out.tn, out.r.outcome.startsWith('SUCCESS'), 0, '', `<small>${escapeHtml(_playPlainText(out.extra))}</small>`));
  } else {
    const v = await showModal({ title: 'Band Fatigue test', message: 'How many Fatigue points does the hardship carry?', input: true, inputValue: '2', buttons: [{ label: 'Roll', value: true }, { label: 'Not now', value: null, cancel: true }] });
    if (v === null || v === undefined) return;
    const out = await fatigueTest(Math.max(0, parseInt(v) || 0)); if (!out) return;
    playNote(_playRollSaid('Fatigue test', out.r.total, out.tn, out.r.outcome.startsWith('SUCCESS'), 0, '', `<small>${escapeHtml(_playPlainText(out.extra))}</small>`));
  }
  _playAfterRoll();
}

/* ---------- SCENE BOARDS (storybook stage 3) ----------
   A Council, a Skill Endeavour and a Fellowship Phase on the Story screen each get a drawn board in place of
   the form: who you face (or what you attempt), candles for the time you have, tally marks toward
   the goal, and the skills you can try as big cards. The full cards — modifiers, logs, outcome
   choices — are one tap away ("All the numbers") and take over again when the scene ends. */
function _skillAttrOf(name) { for (const a of Object.keys(SKILLS)) if ((SKILLS[a] || []).includes(name)) return a; return 'wit'; }
function _sbSkillCard(name, fn, sub) {
  const s = _heroSkill(name), a = _skillAttrOf(name);
  const g = typeof ATTR_GLYPH !== 'undefined' && ATTR_GLYPH[a] ? `<svg class="ic" aria-hidden="true"><use href="#${ATTR_GLYPH[a]}"/></svg>` : '';
  const dots = '◆'.repeat(Math.min(6, s.rating)) + '◇'.repeat(Math.max(0, Math.min(6, 6 - s.rating)));
  return `<button type="button" class="sb-skill${s.favoured ? ' fav' : ''}" data-bot="scene-act" data-bot-act="${String(fn).replace(/\(.*$/, '')}" data-bot-skill="${escapeHtml(name)}" onclick="storyHope('${escapeHtml(name)}').then(() => { ${fn} })" aria-label="Roll ${escapeHtml(name)}${sub ? ' — ' + escapeHtml(sub) : ''}">
      <span class="sb-g">${g}</span><strong>${escapeHtml(name)}</strong><span class="sb-dots" aria-hidden="true">${dots}</span>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}</button>`;
}
/** The last roll of a council or long task, told on the board itself (sweep 2026-12-10: the result
    only reached a log box further down, out of view). */
function _sbLast(rolls) {
  rolls = rolls || []; if (!rolls.length) return '';
  return `<div class="sb-last" data-bot="board-last" aria-live="polite">${_skillLogRow(rolls[rolls.length - 1], rolls.length)}</div>`;
}
/** A council or task that is over says so at the top, with the way back: the outcome used to sit
    in the log, with "Back to the story" at the foot of the page (understand 2026-12-24). */
function _sbDone(title, said) {
  return `<div class="sb-done card"><div class="sb-kicker">Done</div><strong class="sb-title">${escapeHtml(title)}</strong>${said ? `<p>${escapeHtml(said)}</p>` : ''}
    <button type="button" class="btn btn-block" data-bot="scene-done-back" onclick="playEndScene()">Back to the story</button></div>`;
}
/** The listener answers your last roll: the council had no one in it (panel 2026-12-26). Picked by
    the roll's number, so a redraw does not change what they said. */
function _councilReaction(c) {
  const rolls = (c && c.rolls) || []; const last = rolls[rolls.length - 1]; if (!last) return '';
  const R = last.intro
    ? (last.success ? ['“Well met,” they say, warmer than you expected.', 'They make room for you at the table.', 'A guarded smile — but a smile.']
                    : ['They look you up and down, unimpressed.', '“And who might you be?” — not kindly.', 'They barely glance up.'])
    : (last.success ? ['They lean in, listening now.', 'A slow nod.', '“Go on,” they say.', '“There is sense in that.”']
                    : ['They fold their arms.', '“I have heard such talk before.”', 'Their eyes drift to the door.', '“You ask a great deal.”']);
  return `<div class="sb-react"><em>${escapeHtml(R[rolls.length % R.length])}</em></div>`;
}
/* The long task's "which skills fit?" picker (panel 2026-12-26). */
function sbFitToggle(n) {
  const p = window._sbFit = window._sbFit || [];
  const i = p.indexOf(n);
  if (i >= 0) p.splice(i, 1);
  else if (p.length >= 4) { if (typeof showToast === 'function') showToast('Four is enough — untick one to choose another.'); return; }
  else p.push(n);
  renderSceneBoard();
}
function sbFitDone(best) {
  const e = char.skillEndeavour; if (!e) return;
  const p = window._sbFit || [];
  if (!best && !p.length) { if (typeof showToast === 'function') showToast('Tick the skills that fit first, or show your best skills instead.'); return; }
  e.fitSkills = best ? [] : p.slice(); window._sbFit = [];
  saveCharacter(); renderSceneBoard();
}
function renderSceneBoard() {
  const slot = document.getElementById('play-fight'); if (!slot) return;
  let sb = document.getElementById('scene-board');
  const kind = !slot.hidden ? window._playSceneKind : null;
  let html = '';
  if (kind === 'council') {
    const c = char.council || {};
    const done = c.introRolled && (c.successesScored >= c.resistance || (c.timeLimit > 0 && c.attemptsUsed >= c.timeLimit));
    if (c.active && !done && !c.outcome) {
      const face = { reluctant: 'i-face-sad', open: 'i-face-flat', friendly: 'i-face-smile' }[c.attitude] || 'i-face-flat';
      const att = { reluctant: 'Reluctant', open: 'Open', friendly: 'Friendly' }[c.attitude] || 'Open';
      const skills = c.introRolled
        ? [['Persuade', 'rollCouncilAttempt'], ['Courtesy', null], ['Enhearten', 'rollCouncilAttempt'], ['Insight', 'rollCouncilAttempt'], ['Riddle', 'rollCouncilAttempt'], ['Song', 'rollCouncilAttempt']].filter(x => x[1])
        : [['Awe', 'rollCouncilIntro'], ['Courtesy', 'rollCouncilIntro'], ['Riddle', 'rollCouncilIntro']];
      html = `<div class="sb-top"><span class="sb-face att-${escapeHtml(c.attitude || 'open')}"><svg class="ic" aria-hidden="true"><use href="#${face}"/></svg></span>
          <div><div class="sb-kicker">A council · ${att}</div><strong class="sb-title">${escapeHtml(_namedOr(c.topic, 'Winning someone over'))}</strong></div></div>
        <div class="sb-meters"><div><small>Time</small>${c.introRolled && typeof candleRow === 'function' ? candleRow(c.attemptsUsed || 0, c.timeLimit || 0) : '<span class="sb-pending">Your first roll sets how long they listen</span>'}</div>
          <div><small>Won over</small>${typeof tallyMarks === 'function' ? tallyMarks(c.successesScored || 0, c.resistance || 0) : ''}</div></div>
        ${_sbLast(c.rolls)}${_councilReaction(c)}
        <div class="sb-ask">${c.introRolled ? 'Make your case — choose how:' : 'First impressions — introduce yourself:'}</div>
        <div class="sb-skills">${skills.map(([n, f]) => _sbSkillCard(n, `${f}('${n}')`)).join('')}</div>`;
    } else if (c.outcome) html = _sbDone(_namedOr(c.topic, 'The council'), { success: 'You won them over.', failure: 'They refused.', woe: 'You got your way, at a price.' }[c.outcome] || '');
  } else if (kind === 'endeavour') {
    const e = char.skillEndeavour || {};
    const done = (e.successesScored >= e.resistance) || (e.timeLimit > 0 && e.attemptsUsed >= e.timeLimit);
    if (e.active && !done && !e.outcome) {
      const all = Object.values(SKILLS).flat();
      // The skills that fit the task, chosen by the player: it offered the hero's four best — Persuade
      // to repair a boat, Healing to dig out a cellar (panel 2026-12-26).
      const best = Array.isArray(e.fitSkills) && e.fitSkills.length ? e.fitSkills
        : all.map(n => [n, _heroSkill(n)]).sort((a, b) => (b[1].rating + (b[1].favoured ? .5 : 0)) - (a[1].rating + (a[1].favoured ? .5 : 0))).slice(0, 4).map(x => x[0]);
      const risk = { standard: 'Standard', hazardous: 'Hazardous', foolish: 'Foolish' }[e.riskLevel] || 'Standard';
      if (!e.fitSkills) {
        const pick = window._sbFit || [];
        html = `<div class="sb-top"><span class="sb-face task"><svg class="ic" aria-hidden="true"><use href="#i-hammer"/></svg></span>
          <div><div class="sb-kicker">A long task · ${risk}</div><strong class="sb-title">${escapeHtml(_namedOr(e.task, 'A long, hard task'))}</strong></div></div>
          <div class="sb-ask">Which skills fit this task? Pick up to four. <small>(The number is your rating in it.)</small></div>
          <div class="sb-fit" role="group" aria-label="Skills that fit the task">${all.map(n => `<button type="button" class="chip sb-fit-chip${pick.includes(n) ? ' on' : ''}" aria-pressed="${pick.includes(n)}" onclick="sbFitToggle('${n}')">${n} <small>${parseInt(((char.skills || {})[n] || {}).rating) || 0}</small></button>`).join('')}</div>
          <div class="sb-fit-acts"><button type="button" class="btn" data-bot="sb-fit-done" onclick="sbFitDone(false)"${pick.length ? '' : ' aria-disabled="true"'}>These fit</button>
            <button type="button" class="btn btn-quiet" data-bot="scene-act" data-bot-act="sbFitDone" onclick="sbFitDone(true)">Show my best skills instead</button></div>`;
      } else {
      html = `<div class="sb-top"><span class="sb-face task"><svg class="ic" aria-hidden="true"><use href="#i-hammer"/></svg></span>
          <div><div class="sb-kicker">A long task · ${risk}</div><strong class="sb-title">${escapeHtml(_namedOr(e.task, 'A long, hard task'))}</strong></div></div>
        <div class="sb-meters"><div><small>Time</small>${typeof candleRow === 'function' ? candleRow(e.attemptsUsed || 0, e.timeLimit || 0) : ''}</div>
          <div><small>Done</small>${typeof tallyMarks === 'function' ? tallyMarks(e.successesScored || 0, e.resistance || 0) : ''}</div></div>
        ${_sbLast(e.rolls)}
        <div class="sb-ask">Try it with:</div>
        <div class="sb-skills">${best.map(n => _sbSkillCard(n, `rollSkillEndeavourAttempt('${n}')`)).join('')}
          <button type="button" class="sb-skill sb-other" onclick="document.getElementById('play-fight').classList.add('show-numbers')"><span class="sb-g"><svg class="ic" aria-hidden="true"><use href="#i-dot"/></svg></span><strong>Another skill</strong></button></div>`;
      }
    } else if (e.outcome) { const w = SE_OUTCOME_WORDS[e.outcome] || ''; html = _sbDone(_namedOr(e.task, 'The task'), w ? w.charAt(0).toUpperCase() + w.slice(1) + '.' : ''); }
  } else if (kind === 'fp' || kind === 'mfp') {
    html = `<div class="sb-hearth" aria-hidden="true">${typeof paintedScene === 'function' ? paintedScene('haven', { time: 'night', season: (typeof _sceneMood === 'function' ? ((_sceneMood(sagaState()).match(/data-season="([a-z]+)"/) || [])[1]) : '') }) : ''}</div>
      <div class="sb-top hearth"><div><div class="sb-kicker">Between adventures</div><strong class="sb-title">The Fellowship Phase</strong></div></div>
      <ol class="sb-steps"><li><strong>Kind</strong><small>Ordinary or Yule</small></li><li><strong>Rest</strong><small>Hope and heart return</small></li><li><strong>Grow</strong><small>Spend what you earned</small></li><li><strong>Spend the time</strong><small>One thing you do</small></li></ol>`;
  }
  const board = !!html && kind !== 'fp' && kind !== 'mfp' && !/sb-done/.test(html);
  slot.classList.toggle('sboard-on', board);
  if (!html) { if (sb) sb.remove(); return; }
  if (!sb) { sb = document.createElement('div'); sb.id = 'scene-board'; sb.className = 'sboard'; slot.insertBefore(sb, slot.firstChild); }
  sb.className = 'sboard sb-' + kind;
  sb.innerHTML = html + (board ? `<button type="button" class="btn btn-quiet sb-more" onclick="document.getElementById('play-fight').classList.toggle('show-numbers')">All the numbers</button>` : '');
}
