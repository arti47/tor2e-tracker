# QA review: solo saga (stage 1)

Reviewer role: QA tester. I tracked Endurance, Hope, Shadow, Fatigue, days, the Eye and experience points through all 149 steps and compared each screen with the journal dump.

## 1. Verdict

The numbers hold up. I followed every point of Hope (16 → 8 through eight spends, +6 in the Fellowship Phase, then 14 → 13), Endurance (23 → 20 in the fight, back to 23 after camp), Fatigue (0 → 4 Travel Fatigue on the road, 2 kept on arrival, +6 from the long task, +2 home, 10 cleared by the phase), days (1st → 9th → 18th → 25th Astron) and points (SP 4 and AP 2 at the phase match the milestones claimed). None of them jumps without a cause. Where the app fails is the record and the hand-offs. The journal drops a whole scene (the long task) and writes fight lines twice with wrong numbers. Choosing "On my own" quietly changes the hero after the build is closed. An Ill-Fortune result is shown and then never applied. Several labels show old state: counters, the errand, "Start a session". Nothing stopped play, but a player who trusts the journal or the sheet is being misled in places.

### Values tracked (all reconciled)
| Value | Path | Unexplained jumps |
|---|---|---|
| Endurance | 21 → 23 (Hardiness, 034) · 23 → 20 (wolf, 102) · 20 → 23 (camp, 106) | none |
| Hope | 16 → 15 (053) → 14 (060) → 13 (069) → 12 (082) → 11 (084) → 10 (090) → 9 (096) → 8 (103) → 14 (FP, 116) → 13 (141) | none |
| Shadow | 0 → 1 (Despair, 059); "None" chosen in the phase, so it stays 1 | none |
| Fatigue | road 2+2 = 4, arrival sheds 2 → 2 (061); long task +2 ×3 → 8 (081/083/086); road home 3+1 = 4, arrival sheds 2 → 10 (111); phase → 0 | none, but see F4 |
| Days | Bree day 1 → 9; home 9 → 18 (8 stretches + 1 camp); phase +7 → 25 | none; the Bree visit took 0 days |
| Eye | 0 → 1 (Shadow, 059) → 2 (Eye on the arrival roll, 061) → 0 (phase, 122) | none in the numbers, but every change was silent (F6) |
| SP / AP | +1 AP (041), +2 SP (063), +1 SP (075), +1 SP +1 AP (111) = SP 4 / AP 2 at 116; Hunting 0 → 1 costs 4 | none |

## 2. Findings, worst first

### F1. The journal loses the long task and the Fellowship Phase
- **Steps:** 079–087, 114–121, 125, `_journal_dump.txt`
- **Severity:** Confuses
- **What is wrong:** The five-roll Skill Endeavour is missing from the journal: the dig, three failures, +6 Fatigue, and Failure with Woe. There is no task line, no roll and no result. Compare the council, which at least gets a RESULT line. The Fellowship Phase chapter holds one line, "A Fellowship Phase ends.". It does not record the Hope 8 → 14, the Hunting rank bought, or the two undertakings chosen. The council chapter keeps only the Fortune line and the result, not its four rolls. A player who rereads the story will find the Fatigue jump from 2 to 8 has no cause in it.
- **Smallest fix:** When an endeavour closes, write one result line, as the council does ("Task … failed 4/6, +6 Fatigue"). When a phase ends, write one summary line: Hope +N, ranks bought, undertakings.

### F2. Fight lines are written twice, and the numbers in them go stale
- **Steps:** 101–105, journal "A fight with Wild Wolf" and "The road home — afterwards"
- **Severity:** Confuses
- **What is wrong:** The first hit, "Short Sword 16/15 Hit … loses 3 Endurance — 9 left", appears twice: once alone, and once again with "Heavy Blow …" added. The wolf really had 6 left. The round-2 hit is also written twice, and the second copy is split into its own chapter ("The road home — afterwards", one line). On the board, the chip under the portrait still says "−3 Endurance" after the Heavy Blow (102.png). Then "Camp on the road" holds the rest of the journey and the arrival home, so chapter titles no longer match their content.
- **Smallest fix:** Write the blow once, after the ✦ is spent, with the final number ("−6, 6 left"). Keep the killing blow inside the fight chapter.

### F3. "On my own" quietly changes a hero who is already finished
- **Steps:** 012–013, 037 vs 124, 039
- **Severity:** Confuses
- **What is wrong:** At 037 the sheet shows TN 17/14/15 and Fellowship 2. At 124 it shows TN 15/12/13 and Fellowship 3, and a "Strider" feature appears. The only thing in between was the "How will you play?" dialog, which mentions none of these changes. The player reports that solo raises Previous Experience to 15, but only 10 were spent, and the Build tab is now gone (124). Five points are left with no visible way to spend them. That is a state the player cannot get out of without knowing the menu path.
- **Smallest fix:** Ask "How will you play?" before Build step 3, or show a note after answering ("Solo: TNs −2, Fellowship 3, +5 Previous Experience — spend them now") with a button back to step 3.

### F4. The Fatigue rule text promises a night's rest that towns do not offer
- **Steps:** 061, 065, 144, 106
- **Severity:** Confuses
- **What is wrong:** At Bree the screen says "Each night somewhere sheltered and safe clears 1". The full More list at Bree (065) and at Michel Delving (144) has no Rest card. Rest exists only at home (041), and Make camp only on the road, where it clears none. The hero sat at an inn with 8 Fatigue and could not sleep it off. The text describes an action the screen does not offer.
- **Smallest fix:** Add "Rest the night here" at a place you arrive at (one day passes, 1 Fatigue clears), or reword the line to say only home and the Fellowship Phase clear Fatigue.

### F5. An Ill-Fortune result is shown and never applied
- **Steps:** 061–063, 095
- **Severity:** Confuses
- **What is wrong:** Ill-Fortune said "a favoured item is lost". The player chose the Sunstone and wrote that down. The app took nothing away, offered no control to do it, and at 095 still rolled Travel with the Sunstone's +1d (2 dice). The story and the sheet now disagree for the rest of the saga. Also, on screen the arrival line "+2 Fatigue" was replaced by the Ill-Fortune line (061 note), and the journal never records the arrival Fatigue at all.
- **Smallest fix:** After an item-loss result, show "Which item? [list] / Not now", and mark the chosen item lost so it stops adding dice. Keep the arrival line rather than overwriting it.

### F6. The Eye changes three times without a word
- **Steps:** 059, 061, 122, 148
- **Severity:** Confuses
- **What is wrong:** The chip went 0 → 1 on a Shadow gain, 1 → 2 on an Eye, and 2 → 0 in the Fellowship Phase. No line on screen or in the journal says so (the journal only shows "Eye 2" in chapter headers). A tester cannot tell a correct change from a bug. The chip also stays in the header after "The tale is told".
- **Smallest fix:** Add a quiet story aside each time it moves ("The Eye turns your way: 2/16" / "The Eye loses you: 0/16").

### F7. The same skill shows two different dice counts, and the Hope question depends on where you tap
- **Steps:** 080–083
- **Severity:** Confuses
- **What is wrong:** The long-task board shows Healing with 3 dots, while the full grid on the same screen says "Healing 2d". Board rolls asked about Hope (082, 084). The same kind of roll from the full grid did not (081 Athletics, 083 Craft, per the 081 note). Two paths to one action behave differently.
- **Smallest fix:** Compute dice once and show the same number in both places, saying "+1 Balm" if an item adds one. Route grid taps through the same Hope question.

### F8. Counters and the saga box show old state
- **Steps:** 128, 132, 134 vs 135
- **Severity:** Annoys
- **What is wrong:** At 132–134 (a new day, "Adventure 2 begins") the seals still read 1 session · 1 adventure. They jump to 2 · 2 only at 135. The saga box at 128 and 132 still names the finished mead errand. During session 1 it offers "Start a session" next to "End this session".
- **Smallest fix:** Redraw the seals and the saga box when a new adventure or day starts. Hide "Start a session" while a session is open.

### F9. Text that contradicts the state
- **Steps:** 056–057, 075, 122, 135, 146, 131
- **Severity:** Annoys
- **What is wrong:**
  - At 8 of 8 stretches: "Resolve it before you travel on" (057).
  - "Next: Try something" right after the council won what you came for (075).
  - The phase recap says "Yes or no?, or three words", but no three-words card is offered at home after the phase (122).
  - The errand is printed twice in a row (135).
  - "Complete a patron's mission" is offered after the errand failed (146), which is free experience for a failure.
  - "Your Chronicle" in the goodbye (131), where the app says Journal everywhere else.
- **Smallest fix:** Word fixes. Gate the patron milestone on the errand going your way, or word it "You came home — did the errand succeed?".

### F10. Results left unstated
- **Steps:** 108–109, 111
- **Severity:** Polish
- **What is wrong:** "Let it happen" on a Short Cut applied the +1 Travel Fatigue (3 → 4) but not the −1 day (day stays 9), and only says "takes its course". The home arrival shows "+2 Fatigue" with no roll.
- **Smallest fix:** Say "No short cut taken; +1 Travel Fatigue." and show the arrival roll pill.

## 3. Keep
1. **The numbers.** All the tracked values add up step by step, across a reload and a day change. Hope, Endurance, Fatigue, days and points are all right.
2. **The roll ledger.** It snapshots Endurance, Hope, Shadow, Fatigue and Load per roll. That is what made this audit possible.
3. **Journal chapter headers** with an End/Hope/Shadow/Eye snapshot and a date. They are good anchors for checking.
4. **"Welcome back"** quotes the player's own closing line on reopen (132).
5. **Spend-XP refusals** say why ("Costs 8 pts — you have 4"). No silent no-ops.

## 4. Doubts to test
1. **Session count abuse.** In the middle of session 1, tap "Start a session" (Your campaign) twice, then "End this session" twice. Watch the seals, the "Last time" recap and the journal. Do sessions count up for nothing, or does a recap overwrite the closing line?
2. **Dice and Hope on the long task.** Set up an endeavour and roll Healing once from the board card and once from the full grid (the hero has the Balm). Compare the dice counts in the roll ledger (3 vs 2?) and whether the Hope question appears each time. Then do the same with Awareness, to see if the missing Hope question is only on the grid path.
