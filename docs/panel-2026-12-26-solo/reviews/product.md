# Product owner review: the solo saga (stage 1)

## 1. Verdict

The solo loop can ship. A first-time player started from nothing, built a hero, played two sessions and closed the tale, with no errors and no dead ends. The story screen, the journey, the council and fight boards, the Fellowship Phase, "Welcome back" and the end screen all did their job. What will lose players is not missing features. It is the weight on every screen, and a first hour that asks too much. A hand-built hero takes 36 steps across three tabs. Then the app quietly takes away 5 points the player was owed (039, 124). After that, nearly every roll stops for a Hope question (25 dialogs in about 70 rolls). Milestone banners ask the player to judge their own story nine times. Most screens stack three or four boxes of explanation. Nothing here is broken. It adds up to homework, and homework is why people leave a game app in the first week. Ship it after cutting friction, not after adding anything.

### Product calls

- **What makes a new player stay:**
  - The ready-made hero cards. One tap and the story starts (001).
  - Choices drawn as picture cards, and the next step named for them ("Try this first: Hear the news").
  - Fights you play by tapping the foe (099).
  - The app remembering their own words: "Welcome back. Last time: …" quoting the closing line they wrote (132), and an end screen with their last line (148).
- **What makes a new player leave:**
  - Hand-building a hero (002–036).
  - Being stopped before almost every roll (25 Hope dialogs).
  - Being asked to approve rewards for themselves (9 milestone banners).
  - Screens where the explanation is longer than the choice (061).
  - Not knowing what the app does for them and what they must do themselves (the foe's special abilities, the cost of a failed road roll, the item lost to Ill-Fortune).
- **Three biggest risks:**
  1. **The first hour.** Building by hand is long, spread over three tabs, and leaves a solo hero 5 points short with no warning. A player who chooses "I'll make my own" is the most engaged kind of player, and they get the worst path.
  2. **Too much to read.** The app explains everything all the time: lessons, "Try this first" lines, a subtitle under every card, the same milestone sentence redefining "Adventure point" every time. A newcomer cannot tell what matters. The volume of help is now its own usability problem.
  3. **Unclear split between app and player.** The app tracks the Eye, Fatigue and Shadow for you, but changes the Eye without saying so (059, 061). Then, without warning, it hands rules back: "The app does not apply them for you" (099). Inconsistent automation is worse than none, because the player cannot trust either side.
- **Good enough to ship as it is:**
  - The Story screen loop.
  - Journey events with their stakes shown before the roll (052).
  - The council board.
  - The fight board.
  - The Fellowship Phase wizard.
  - The one-roll and no-roll roads.
  - Session close, Welcome back and the end screen.
  - Zero page errors across 149 steps.
- **Over-built (cost more attention than they return):**
  - A dialog to choose between losing 3 or 2 Endurance (102).
  - Five stances and three ✦ spends shown in full in a newcomer's first fight.
  - The Fellowship Phase undertaking text and the four-step header repeated on every step.
  - "Roll a skill", "The story so far" and "Your campaign" stacked under every screen.
  - Teaching cards that arrive while three other boxes are already open.
  - None of this is wrong. Each item takes attention, and a beginner has little to spare.
- **The single change that helps the most players:** replace the Hope dialog before every roll with a **"Spend Hope" switch on the roll itself**, off by default and reset after each roll. The rule (Hope is chosen before the dice) still holds. Every player, solo or at a table, saves about one tap and one interruption per roll, all game long. The record shows 25 such interruptions in two short sessions. Effort: small.

## 2. Findings, worst first

Ranked by value to players against effort. V = value (H/M/L), E = effort (S/M/L).

**1. A hand-built solo hero silently loses 5 Previous Experience points** — 039, 124 — *Confuses* (a weaker hero, and the player only finds out by reading rules) — V H / E S
"How will you play?" is asked only after the hero is built. Choosing "On my own" raises the budget from 10 to 15. By then the points are spent, nothing says 5 are left, and the Build tab has gone. The player who cared most about their hero gets a worse one. Smallest fix: when "On my own" adds points, add a note to the story screen: "Solo play gives you 5 more experience points — spend them" (opens step 3). Better: ask "On my own / at a table" on the first screen, before any hero is chosen or built.

**2. A Hope question before almost every roll** — 050, 053, 055, 060, 068–072, 081–085, 090, 096, 100, 103, 110, 137, 141 (25 dialogs) — *Annoys* — V H / E S
Each one is a modal over the screen, with the same long sentence about Inspired dice, even for a Travel roll the player does not care about. Smallest fix: a "Spend Hope (+1d)" switch on the choice card, the roll card and the fight board, reset after each roll. Keep one first-time explanation. See "single change" above.

**3. Building a hero by hand: 36 steps across three tabs** — 002–036 — *Confuses* — V H / E M
- The wizard sends you out to Hero → Gear at step 7 and expects you to find your own way back (021, 027–028).
- The name and Safe Haven live on a third tab (034–035).
- The progress list ticked "Distinctive Features" before the step was done (015).
- The Calling list offers five Moria-only callings with no label (002).
- Step 9 ends with "Done — go and play" while two checklist items are still open (034).

Smallest fix:
- Put the gear picks, name, age and haven inside the wizard as their own steps.
- Hide the Moria callings unless Moria is on.
- Make "Done" go to the first open item.

The first screen already leads with ready-made heroes. Keep that the clear default.

**4. Nine milestone banners asking players to approve their own rewards** — 041, 061, 063, 075, 105, 111, 134, 146 — *Annoys* — V H / E S
- Every banner repeats a definition of "Adventure point".
- Every banner asks "if it felt like a real step in your story".
- It appears in the first minute (041).
- "Complete a patron's mission" was offered on coming home from a failed errand (146).

Players will either claim everything or feel judged. Smallest fix:
- Claim automatically when the fact is plain (a journey finished, a council held, a fight won), with a one-line note and an "Undo".
- Ask only for the patron mission, and ask "Did you do what you set out to do?", not about feelings.
- Drop the definition after the first time.

**5. Screens carry three or four boxes of explanation at once** — 041, 049, 061, 099 (see 061.png) — *Confuses* — V H / E M
On arriving at Bree the screen held, under the scene:
- the arrival line;
- the Fatigue rule paragraph;
- the Ill-Fortune offer;
- "Try this first";
- four cards, each with a subtitle;
- a milestone banner;
- three footer links.

On the phone the choices are below the fold. Smallest fix: show at most one message box at a time (lesson, milestone or offer) and queue the rest. Drop card subtitles after the first adventure (keep them for screen readers).

**6. The Eye moves without a word** — 041, 059, 061 — *Confuses* — V M / E S
"Eye 0/16" appears in the header on minute one, unexplained. It went 0→1 with Shadow and 1→2 on an Eye result, and neither change was mentioned. Then it reset after the Fellowship Phase. This is the solo game's main danger meter, and to a newcomer it looks random. Smallest fix: a one-line story aside when it rises ("The Eye of Mordor turns a little closer: 2 of 16. At 16, something finds you."), and a teaching card the first time.

**7. Stopping and ending are hard to find** — 127–128, 132, 143–144, 131, 148 — *Confuses* — V M / E S
- "End this session" lives inside a small "Your campaign" fold.
- That fold also offers "Start a session" while one is running (128).
- The session seal still read "1 session" the next day (132).
- "End the tale" is a card only at home, so from Michel Delving the player had to walk home first (143–144).
- The close-of-session note says "Chronicle", a word used nowhere else (131).
- The end dialog repeats the end screen word for word and points to a menu path instead of its own button (148).

Smallest fix:
- Put "Stop for tonight" and "End the tale" in **More** on every story screen.
- Hide "Start a session" while one is open.
- Update the seal on reopening.
- Cut the end dialog.

**8. Solo players are handed the foe's rules mid-fight** — 099, 102 — *Confuses* — V M / E M
A paragraph of Fell abilities ("Spend 1 Hate…") ends with "The app does not apply them for you". A newcomer does not know what Hate is, and nobody else is there to play the wolf. Smallest fix: for a solo player, fold this under "Foe tricks (optional)", closed by default, with one line saying what Hate is. Applying the common ones later is the bigger fix.

**9. The journal, the keepsake the end screen points to, reads like a log file** — 125, _journal_dump.txt — *Annoys* — V M / E S
- Each blow is written as notation ("Short Sword 16 /15 Hit The Wild Wolf loses 3 Endurance — 9 left. Fwd +1d").
- Each blow is written twice, once more with the Heavy Blow added.
- The killing blow is filed in the next chapter ("The road home — afterwards").
- "At Bree — afterwards" appears twice in the chapter list.
- Every app line carries a capital NOTE label, which makes the player's own lines look like the odd ones out.

Smallest fix: one plain sentence per blow, written once and in its own chapter. Merge chapters that have the same title. Drop the NOTE labels.

**10. Failures that leave the player to judge themselves, with no help** — 139, 143, 061/062 — *Confuses* — V M / E S
- A failed one-roll road says "The rules leave what it costs to the story" (139). The player asked how harsh to be.
- A failed Lore roll got a good list of examples (143). The road failure got none.
- Ill-Fortune said "an item is lost". The player wrote that the Sunstone cracked, but nothing offered to remove it.

Smallest fix:
- Add an "Ask the Oracle what went wrong" button wherever the app hands back a cost.
- Show the same example list on every failure.
- After an Ill-Fortune item loss, offer "Remove an item from your pack".

**11. The long task suggests skills that make no sense** — 080 — *Annoys* — V L / E S
For digging out a cellar it offered Awareness, Healing, Stealth and Riddle (the hero's best skills). The player had to open "Another skill" to find Athletics. Smallest fix: show every skill in one compact grid, best ones marked, instead of four guesses.

**12. The Fellowship Phase Shadow question is confusing and pre-ticked** — 115 — *Confuses* — V M / E S
"Marginal interference (−1 Shadow)" is ticked by default, which hands an unearned reward to anyone who presses Next. "Gained Dark Lord's attention (−3 Shadow)" reads as if Sauron's attention heals you. Smallest fix: no default; plain words, such as "You struck a real blow against the Enemy, and it noticed you (−3)".

**13. The knock-back dialog interrupts the fight to save 1 Endurance** — 102 — *Annoys* — V L / E S
A modal to choose −3 or −2 in round 1 of a one-wolf fight. Smallest fix: ask only when it matters (the blow would knock you out, or would save 3 or more); otherwise take the blow.

**14. Hidden text a screen reader will speak** — 001, 038, 132 (text record; not visible in the pictures) — *Polish* — V L / E S
A stray "Go" ends every screen's text. The header name reads "— your hero, look at the sheet", which the player took for a stuck note. Smallest fix: remove the stray "Go", and shorten the name button's spoken label to "Tolman Brockhouse — open hero".

## 3. Keep

1. **Ready-made heroes first, one tap to a story** (001). The best onboarding decision in the app; protect it.
2. **The story screen's shape:** a painted scene, picture choice cards and a named next step ("Try this first", "Next: Try something"). It made a 149-step game possible without a manual.
3. **The fight board** (099–105): tap the foe, see the hit, foes answer, and the fight ends when the last foe falls.
4. **Stakes shown before the roll** on journey events, with "Let it happen" as an honest alternative (052, 108).
5. **The app remembering the player's words:** the closing line quoted in "Welcome back" (132), the last line on the end screen (148), and the feather beside every beat.

## 4. Doubts to test

1. **Is the Ill-Fortune "lost item" ever removed?** Play to an Eye on arrival, roll Ill-Fortune, get "an item is lost", then open Hero → Arms/Gear and roll Travel. Check whether the Sunstone (+1d Travel) still adds its die. If it does, the app gives the player a bonus the story has taken away.
2. **Did 10 Fatigue make the hero Weary, and was the player told?** After the Hazardous long task (086, Fatigue 8 to 10), compare Endurance with Load + Fatigue on the hero sheet. Make one roll, and check whether its dice show the Weary penalty and whether any screen said "You are Weary".
