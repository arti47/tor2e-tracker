# Game design review — solo saga (stage 1)

Reviewer role: computer-game designer (mobile and narrative games). Judged from the record (steps 001–149, phone and tablet pictures, journal dump). I did not read findings.md or the code.

## 1. Verdict

The skeleton of a good mobile narrative loop is here: a scene picture, 2–4 big choice cards, a "Try this first" hint, a dice moment, a line written to the journal, repeat. The road map, the event card with its stakes, and the tap-the-foe fight board are the best screens in the app. But as a *game* it has almost no tension and very little payoff. Over two adventures the hero never dropped below 20/23 Endurance, never had more than 1 Shadow, and fought once — a two-round wolf the player summoned himself after the event had already said "you come through unwounded". Failure costs nothing the player can feel: Fatigue piled to 10 with no visible effect, a lost item kept giving its bonus, a failed long task was bypassed by one Search roll a minute later, and a failed road roll "leaves the cost to the story". The reward side is just as flat: every reward is a "claim it if it felt real" banner the player judges himself, and a whole adventure bought one rank in an untrained skill, with 2 Adventure points that could buy nothing. Around this thin loop sits heavy friction: a Hope question before every one of ~22 rolls, 9 "Got it" lesson cards, four questions before a journey, 56 interactions to build a hero by hand, and silent changes to the Eye counter. The second adventure (steps 132–146) is the warning sign: one roll on the road, one failed roll in town, a roll-free walk home, end of saga. The player quit because nothing was happening.

## 2. Findings, worst first

### F1. Danger is opt-in; the game never threatens the hero
- Steps: 097–099, 105, 138–146; Endurance values across the whole record.
- Severity: Blocks play (as a game — it removes the reason to keep playing).
- What is wrong: the only fight happened because the player tapped "Attacked!" after the Terrible Misfortune event had already resolved in his favour (097). No event, no failure and no Eye level ever forced a fight, an ambush or a wound. Lowest Endurance all saga: 20/23. Lowest Hope: 8/16 (and only from spending it). Shadow: 1. In a mobile narrative game the system must push; here the player must invent the threat and then fight it. Self-inflicted danger feels like cheating in reverse, and most players simply won't do it.
- Smallest fix: let failures and bad Feat-die results *trigger* scenes. A failed Terrible Misfortune / Despair event, an Eye on an arrival roll, or the Eye counter reaching a threshold should open the fight board (with the suggested foe) or a wound, not offer an optional button. Keep "Something attacks!" as an extra, not the only door.

### F2. Failure has no teeth, and penalties don't stick
- Steps: 061–062 and 095 (Ill-Fortune "item lost", Sunstone keeps its +1d); 086 then 088–092 (long task fails, jar found anyway with one Search); 086–111 (Fatigue 2 → 10, never Weary, no word on what it does); 139 ("The rules leave what it costs to the story"); 142→146 (errand failed, patron-mission milestone still offered).
- Severity: Blocks play (same reason — no stakes).
- What is wrong: every consequence is either optional (Ill-Fortune is "Optional: worth it for rolls that matter"), unapplied (lost item), invisible (Fatigue with no meter of its threshold), or delegated to the player. The failed Hazardous task gated nothing — the very next action got around it. When outcomes don't change state, rolls stop meaning anything and the player starts skipping them (he did: 108 "Let it happen", 145 "no rolls").
- Smallest fix: (a) apply what the app announces — Ill-Fortune "item lost" opens a pick-the-item sheet and removes it; (b) show Fatigue against its Weary threshold on the portrait ("Weary at 13 — you are at 10"); (c) when a long task or council fails, mark its goal "closed" so the same goal can't be reached by a single roll; (d) offer the patron milestone only if the errand was won (one yes/no question: "Did you do what you set out to do?").

### F3. Rewards are self-judged and too small to feel
- Steps: 041, 061, 063, 075, 105, 111, 134, 146 (milestone banners); 116–119 (spending).
- Severity: Confuses (and kills motivation).
- What is wrong: every reward arrives as "Claim +1 Adventure point … if it felt like a real step in your story — it is your choice". A newcomer cannot judge that, and asking him to rate his own story at minute one (041) is odd. The player declined two. Then the spend: 4 Skill points bought Hunting 0→1; 2 Adventure points bought nothing ("costs 4 points or more; you have 2"). The Skill list closed itself after one purchase (118), so even that one moment of growth was muted. Net feeling after a full adventure: "I got almost nothing."
- Smallest fix: award milestones automatically with a short reward beat (a seal stamping onto the portrait, "+2 Skill points"), with an Undo for the rare case. In the Fellowship Phase, show a progress bar toward the next affordable rank ("Bows rank 2: 2 / 8") so unspendable points still read as progress. Keep the spend list open after a purchase.

### F4. A Hope question before every roll
- Steps: 050, 053, 055, 058, 060, 068–072, 081–085, 090, 094, 096, 100, 103, 106, 110, 137, 141 (≈22 prompts; 12 × "Roll without it").
- Severity: Annoys (constant friction on the core action).
- What is wrong: the core action is "roll", and it is always two taps plus a reading task. The question does not say the target, the dice or the odds (050, 060), so it isn't a real decision — the player can't judge if spending helps. Over a session it trains "tap Roll without it" on reflex, which also kills the Hope economy.
- Smallest fix: show the chance with and without Hope ("62% → 80%"), and only ask when spending changes the odds meaningfully (or when the roll matters: events, fights, council). Otherwise roll at once with a small "+ Hope" toggle on the choice card.

### F5. Hand-building costs 56 interactions, leaves the wizard, and silently loses 5 points
- Steps: 002–036 (creation), 021/027–028 (out to Gear and back, sub-tabs vanish), 039 (solo asked only now), 124 (Build tab gone, 5 PE never spent).
- Severity: Confuses (and a permanent, silent loss of power).
- What is wrong: from first launch to first die by hand = 56 taps/typed fields to build + 20 more to the first Travel roll = **76 interactions**. Every picker needs a second "Apply" press (007). Step 7 sends you to another tab. Worst: "How will you play?" comes after Previous Experience is spent; solo raises the budget 10 → 15, the 5 extra points are never offered, and then the Build tab disappears. A player who builds by hand is punished for it.
- Smallest fix: ask "On my own / At a table" on the first screen, before anything else. If the budget rises later, put "5 points to spend" in the owed list on the Story screen. Apply on pick (no second Apply button). Pick gear inside step 7.

### F6. The Eye — the main tension meter — moves silently
- Steps: 041 (Eye 0/16 appears, unexplained), 059 (0→1, no word), 061 (1→2, "An Eye on that roll" says nothing of the counter), 122 (2→0 in the Fellowship Phase, no word), 148 (still in the header after the end).
- Severity: Confuses.
- What is wrong: this is the one clock that should build dread across a solo saga, and the player only notices it by accident. A clock you don't see tick creates no tension.
- Smallest fix: every change floats a one-line beat ("The Eye turns toward you — 2 of 16") with the eye animation; at 50% and 75% add a story line ("You feel watched on the road"). Explain it once, the first time it moves.

### F7. The location has no goal model — the player decides when he has won
- Steps: 063–065, 075 ("Next: Try something" after the council was won), 089–092, 140–144.
- Severity: Confuses.
- What is wrong: arriving at the errand's place gives a flat menu of eight actions, including "Our business here is done" from the first second. Nothing tracks the errand: the council win, the failed task and the found jar were all the player's say-so. The hint system doesn't know the errand is done. In session 2 the player wandered through More looking for any way forward (143–144).
- Smallest fix: give each errand one visible objective card at the location ("Get the mead: not yet / done / failed") that the player ticks, and drive the hint from it (won → "Head home"; failed → "Try another way, or go home with nothing"). Same card feeds the milestone (F2d).

### F8. Feedback after combat actions is wrong or missing
- Steps: 101–103 (your line says −3 though Heavy Blow took 6; story says "9 left" when the wolf had 6), 105 (no beat for the killing blow; board just vanishes), 102 (Take it / Knocked back both bright red primaries for a 1-point trade).
- Severity: Annoys.
- What is wrong: the fight is the one high-energy moment and its numbers disagree with each other; the climax (the kill) has no moment at all. Feedback must be exact and the win must land.
- Smallest fix: write the line after special damage is spent (one line: "−6 Endurance, 6 left"). Add a 1-second "The Wild Wolf falls" beat with the foe card greying out before the board closes. Make "Take it" the quiet button.

### F9. Journey set-up is four questions plus a Hope prompt before anything happens
- Steps: 044–050; 135–137.
- Severity: Annoys.
- What is wrong: Set out → where → how far → what kind of road → is there a road → lesson card → Travel on → Hope question = ~8 taps before the first die. Once moving, it is good: 8 stretches in 2 rolls with 2 events. The cost is all up front.
- Smallest fix: pre-answer from the map (distance, and road "all the way" for the East Road) and show one summary card: "To Bree — 8 stretches, dangerous lands, on the road. [Set out] [Change]".

### F10. Too many "Got it" cards and sticky labels
- Steps: 041, 049, 051, 066 (two council cards at once), 099, 131; header "— your hero, look at the sheet" on every screen (038, 132).
- Severity: Annoys.
- What is wrong: 9 dismissals, each a paragraph of rules, often stacked under the choices. The stuck header subtitle reads like an unread notification for the whole game. Lessons should arrive at the moment of use and be one sentence.
- Smallest fix: one sentence per lesson, shown inline on the control it explains, gone after first use; remove the header subtitle once the player has opened the sheet.

### F11. The ending is hard to find and lands flat
- Steps: 127–131, 143–144, 146–149.
- Severity: Polish (but it is the last memory of the game).
- What is wrong: "End the tale" only appears at home; More at the location has no end option. The end screen is one line of the player's own text and "2 sessions · 2 adventures", and a dialog repeats it word for word. No look back: no road walked, no foes beaten, no growth, no seals. The session-end recap (131) is a rules paragraph about milestones.
- Smallest fix: an end screen that tells the saga back in numbers and pictures — the map with every road walked, days travelled, foes slain, councils won, skills raised, the milestones as seals — then the last line. Drop the duplicate dialog.

### F12. Progress counters don't move
- Steps: 132, 134 (seals stay "1 session · 1 adventure" on a new day and after "Adventure 2 begins"); 128 (saga box still names the finished errand).
- Severity: Polish.
- What is wrong: visible counters that lag the story tell the player his progress isn't counted.
- Smallest fix: tick the seal with a small animation the moment the new session or adventure starts.

## 3. Keep

1. **The ready-made hero row** (001): one tap to a hero and a story. This is the right first-run.
2. **The road map with the walked line, the day flag and "n of 8 stretches"** (051, 096-tablet). Clear, readable progress; one roll covers several stretches, so journeys move fast.
3. **The event card with explicit stakes** — skill chip, Fatigue chip, "If it fails: You are Wounded" (052, 096). Players know what is at risk before they roll. Build on it (F1, F2).
4. **The fight board: tap the foe, stance icons with two-word meanings, ✦ spent on a named effect** (099, 101). Tactile and readable; it only needs a kill beat and exact numbers.
5. **The quill on every beat and "Welcome back. Last time: …"** (042, 132). Low-cost journaling that turns into a real recap next session.

## 4. Doubts to test

1. **Does the game ever start a fight or a wound on its own?** Start a full journey through Wild or Shadow lands with a pre-made hero, never tap "Attacked!", answer every event by rolling, and count fights and wounds over three journeys. If the answer is zero, F1 is confirmed as a system gap, not bad luck.
2. **How fast is the ready-made path, and does it ask about solo first?** From an empty install, tap Geira and count taps to the first die, and check whether her budget/Strider changes are applied before play. If it is under ~10 taps with solo set first, make that the promoted path and fix F5 only for hand-builders.
