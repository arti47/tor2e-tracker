# Lessons for game apps — from one game played together

**Where this comes from.** On 2026-12-27/28 the owner played one whole solo game of this TOR2E app on an iPhone, start to finish: Duinhir looked for a missing Ranger, fought at Fornost, came home, rested and ended his tale. Claude coached one step at a time. Every confusion, question and bug was written down as it happened in `docs/PLAY-SESSION-NOTES.md`, which holds 62 owner items (S1–S62), 6 from Claude's own test game (P1–P6) and 4 from two fresh first-time-reader bots (B1–B4).

All 950 automated checks, the play bots, the UX bots and the understanding bots were green before the game started. The game still found 72 things.

**How to use this file.** Each lesson has five parts:

- **The lesson:** the general rule, for any game app.
- **Here:** what happened in this app, with its note number.
- **Could a test catch it?** Which kind of test would have found it before a person did.
- **Fixed here by:** what changed, or *not fixed yet* if it is still on the list.
- **In your app:** what to check.

The complete guide to pass on (method, ranking, checklist, templates, paste-in instructions) is `docs/game-app-testing-guide.md`. For the same lessons as a game-neutral list of tests, with examples from every playthrough (not only this game), see `docs/game-app-test-checklist.md`.

At the end there is a **ranking of test types** by how much of this they would have caught, and a **hand-off instruction** you can paste into another project.

---

## A · What the app remembers

### 1. State shown on screen belongs to one player, and switching must clear it
- **The lesson:** anything the screen holds in memory (a story feed, a half-made choice, a draft) belongs to the hero or player it was made for. Changing hero must drop it, by every route.
- **Here:** S3. A new hero's first screen said *"Welcome back… you are on the road to Hall 8"*, which was another hero's Moria game. The story lines lived in memory and were never cleared when the hero changed.
- **Could a test catch it?** Yes: a flow test that plays hero A, switches to hero B by each route (roster, ready-made, new blank, tutorial) and reads the first screen.
- **Fixed here by:** the lines carry their hero's id and are cleared whenever it differs (v225).
- **In your app:** list every in-memory piece of screen state. For each, ask whose it is and what clears it, then switch users or characters by every route and look.

### 2. Reopening must bring back the moment, not only the record
- **The lesson:** people close the app in the middle of things: a question open, an event unanswered, a result just shown. When they reopen it they must stand where they stood, with the same buttons.
- **Here:**
  - P1: a Piercing Blow's question was lost on reload, so the blow did nothing.
  - S9: an unanswered road event vanished; only *Welcome back* remained.
  - S19: the two newest results were gone from the screen.
  - S33: *Welcome back* had nowhere to write.
- **Could a test catch it?** Yes: reload-mid-moment tests. Make the app ask something, reload, and assert the question, its buttons and the last few results are still there. None of the 950 checks reloaded at a pending moment.
- **Fixed here by:**
  - Pending questions are saved on the character until answered (`char.pendingPierce`).
  - The event card is shown again.
  - *Welcome back* adds *"Just before you stopped"* and carries **Write** (v227–v235).
- **In your app:** list every question your app can ask and every result it shows. For each one, reload at that moment.

### 3. Anything the app generates must be written down
- **The lesson:** a random result the player builds on (Oracle words, a name, a twist) is part of the story. If it lives only on the screen, a reload erases it everywhere.
- **Here:** S20. The Oracle's twist words (*Betray · Deceptive · Enemy*) were never written to the journal. After a reload they were gone, and the journal line was in rules language instead of the story's words.
- **Could a test catch it?** Yes: generate a twist, reload, and search the saved record for the words.
- **Fixed here by:** the Story screen's answer is itself the journal line, in story words, with the twist words. The rules line stays in the roll history (v228).
- **In your app:** for every generator, check where its output is stored and that the stored form reads like what the player saw.

### 4. Don't keep only the last choice
- **The lesson:** when the app offers *"the same as last time"* as a shortcut, one mis-tap replaces it and the earlier choice is gone. Remembered settings should also say they were remembered.
- **Here:**
  - S41: one mis-tap on *Follow my errand* replaced the aim the owner meant to type, and nothing brought it back.
  - S2: *How will you play?* was silently skipped because an earlier game had answered it.
- **Could a test catch it?** S41: yes, tap the wrong chip and look for the earlier one. S2: only a returning-device test.
- **Fixed here by:**
  - S2: the story now says *"playing on your own — as chosen before"* and where to change it (v231).
  - S41: fixed (v243): the last three aims stay as chips (*Keep going*, *Back to*).
- **In your app:** wherever you offer a remembered value, keep a short history, and say when you used a remembered answer.

---

## B · Order and timing

### 5. Show the result that was just made
- **The lesson:** when a screen draws a result before the code has finished recording it, the player sees the previous result. This is the worst kind of bug because the two screens contradict each other.
- **Here:** S32. The big dice card said **Failure** while the story line said *Song 12 vs 12, Success*. The card read the roll history one step before the new roll was added.
- **Could a test catch it?** Yes: roll and compare the result card with the story line and the roll history. A spec that only checked each one alone would pass.
- **Fixed here by:** the card waits until the roll is recorded (v234).
- **In your app:** for every result shown in two places, check that both agree on the same roll, especially when one of them is drawn on a timer or in an animation.

### 6. Teach at the first moment, not later
- **The lesson:** a lesson that explains a mechanic must appear the first time the mechanic happens. One that waits behind other messages arrives after the player has already guessed.
- **Here:** S11. The lesson on rolls came at the third roll, because the app shows one box at a time and it was queued.
- **Could a test catch it?** Yes: a first-run walk that asserts each lesson appears at its first moment.
- **Fixed here by:** the roll lesson comes at the first roll, and a lesson that gave way counts as read (v231).
- **In your app:** for each tutorial card, write down its trigger and check that nothing can delay it past that trigger.

### 7. The end of a sequence must not swallow its last result
- **The lesson:** when a fight, scene or step ends and the screen moves on, the final blow, answer or reward must still be read. Moving on is exactly when results get hidden.
- **Here:**
  - S28: the fight's last blow and an Oracle answer were skipped, and the screen jumped home.
  - S15: the arrival milestone was claimed and then wiped when the new place cleared the screen.
- **Could a test catch it?** Yes: end each kind of sequence and assert its last lines are on screen or still waiting to be read.
- **Fixed here by:** a fight ended from the board replays from the player's last action, and a milestone line survives the screen being cleared (v231–v232).
- **In your app:** find every place your app clears the screen or changes view, and check what was told just before.

### 8. A turn that waits must say what it waits for
- **The lesson:** if the other side's turn (the foe, the AI, the next player) waits on the player's choice, say so where the eye already is. Otherwise it looks as if the other side never acts.
- **Here:**
  - S26: the foe's attack played itself as a small tag, and the owner asked *"I didn't experience the enemy attack. Why?"*
  - S51: after a hit with ✦ the foe waited for the ✦ choice, and the only hint was a line under the hero.
- **Could a test catch it?** Partly. A check can assert the foe's turn is told as a story line. Noticing that it is easy to miss needs a person or a reading bot.
- **Fixed here by:**
  - S26: the foe's attack is its own moment and stays on the board into the next round (v231).
  - S51: fixed (v244): the ✦ choices sit under the foe and say *"strikes back after you choose"*.
- **In your app:** for every hand-over between sides, check that the player can see whose turn it is and what it waits on, from where they are looking.

---

## C · Guiding a newcomer through play

### 9. Naming a step is not guiding: change what can be done
- **The lesson:** the owner asked for a loop to follow each turn. A line that names the step (Want · Do · Read · Write) changes one sentence while the same buttons stay on screen, so the player is still lost. A guide must change the screen: show only what this step needs.
- **Here:**
  - S39 asked for the loop.
  - S40: v239's turn line was judged *"not very useful… the buttons are the same"*.
  - The understanding bots had passed the turn line because they found the gold card. That measured the wrong thing: whether a reader can find a button, not whether the guide helps.
- **Could a test catch it?** No automated test caught it. A person playing did.
- **Fixed here by:** guided turns (v240). Each step shows its own choices: Want asks the aim, Do offers three ways, Write opens the box.
- **In your app:** for any guidance feature, ask a real person to play a turn with it switched on and off, and ask what changed for them.

### 10. A guide must follow the newest thing
- **The lesson:** a step-by-step guide that remembers *"the result this step started with"* breaks as soon as something else happens (a second roll, a fight). It must always point at the newest thing on screen.
- **Here:**
  - S47: the owner wrote under the newest line and stayed stuck on Write.
  - S53: after a fight no box was open.
  - S54: *Words for an idea* landed under a hidden line.
  - All three are Claude's bugs.
- **Could a test catch it?** Yes: roll twice, write under the second result, check the step moves on. Also win a fight inside a guided turn.
- **Fixed here by:** v242: the Write step follows the newest line, and a line written under it or anything after it ends the turn.
- **In your app:** test your guide with two events in one step, and with a sub-flow (a fight, a dialog) inside it.

### 11. Don't ask again what the story already answered, and say things once
- **The lesson:** going back to *"what do you want?"* right after the story made the next move obvious feels like going backwards. Saying the same instruction three times on one screen is noise.
- **Here:**
  - S48: after the traitor shouted *"Die!"* the guide asked for the aim again.
  - S44: the writing box, an aside and the guide card all said *write a line*, with two Skip buttons.
- **Could a test catch it?** S44: yes, count the instructions and duplicate buttons on screen. S48: a reading bot asked what the screen wants.
- **Fixed here by:** v243: *Keep going: …* is one tap, the aim is journalled only once something is done for it, and each step says one thing.
- **In your app:** count the instructions on each screen. More than one for the same action is a finding.

### 12. The app cannot judge the story, so don't let it pretend to
- **The lesson:** the app knows rolls, not meaning. One good roll does not mean the errand is done. Text written for an event must not keep greeting the player after the event.
- **Here:**
  - S16, S17: one success made *Our business here is done* the gold card, and it stayed after the Oracle turned against the hero.
  - S29: *"You have arrived"* stayed for the whole stay.
- **Could a test catch it?** Partly: assert that one roll does not lead with *Head home*, and that the arrival line changes after the first action. Whether wording is *"too soon"* needs a reader.
- **Fixed here by:**
  - S16, S17: *Head home* is an ordinary card that asks *Did you do what you set out to do?* (v230).
  - S29: fixed (v247): once you have acted at a place it reads *"You are at Fornost, where your errand led you."*
- **In your app:** wherever the app infers how the story is going, let the player confirm it instead.

### 13. Help the player decide: intent → mechanic, a question, an idea
- **The lesson:** newcomers know what their character wants, not which rule does it. Give them a way from an intent to a mechanic, help forming a question, and a spark when they are stuck.
- **Here:**
  - S38: *"I didn't know I need to use the Hunting skill"* (only 8 of 18 skills were offered).
  - S39: *"How do I know what questions to ask"*.
  - S36: how to turn Oracle words into clues the hero could know.
  - S8: *"There is no spark I can roll on to get ideas?"*
  - S50: asked for the skills as picture cards.
- **Could a test catch it?** No. A bot does not want ideas. Only a player, or a reading bot asked *"how would you do X?"*.
- **Fixed here by:**
  - All 18 skills as things a hero does, each with a short *for* line (v238).
  - Question openers and *Words for an idea* (v239).
  - **Words** and **Name** on every line (v226).
  - S36: fixed (v247): Oracle words say *"something your hero sees, hears or remembers"*.
  - S50: fixed (v246): *Another skill…* shows picture cards, 2 a row on a phone and 4 on a tablet.
- **In your app:** list the things a player might want to do and check each has a visible way in.

---

## D · Rules the app should run, not just print

### 14. If the rule needs a roll, ask for it at that moment
- **The lesson:** a foe's power, a trigger or a cost printed as a paragraph is a rule nobody plays. The owner: *"As a newcomer I have no idea I need or can roll that."*
- **Here:**
  - S27: the Barrow-wight's *Thing of Terror* (a Dread test at the start of round 1) and *Deathless* were a paragraph saying *"The app does not apply them for you."*
  - S7: the app never said why the Travel roll comes before the event.
- **Could a test catch it?** Yes, against a list of the rules' triggers: start a fight with each such foe and assert the roll is asked for before the first blow.
- **Fixed here by:**
  - S27: the board asks for the Shadow test before you may strike, and *Deathless* asks when the foe falls (v231).
  - S7: the road lesson says why the Travel roll comes first (v231).
- **In your app:** grep your rules text for *"at the start of"*, *"when"* and *"must"*. Each one is a trigger that should be a prompt, not prose.

### 15. Don't offer a useless choice; warn about an unused one; roll what can be rolled
- **The lesson:** offering a spend that cannot work wastes a resource. Leaving an allowance unused without saying so loses it. Asking the player to roll by hand what the app could roll is homework.
- **Here:**
  - S52: *Pierce 5 → 7* was offered though only 10 pierces.
  - S58: the main undertaking slot went unused, silently.
  - S57: *"Didn't auto do the rumor?"*
- **Could a test catch it?** Yes, each with a targeted check.
- **Fixed here by:** v244 (a Pierce that cannot reach a Piercing Blow says so and comes last) and v245 (an unused undertaking is pointed out; Gather Rumours rolls its own words).
- **In your app:** for every spendable choice, check it can achieve something before offering it. Before every *Complete*, warn about what is left unspent.

---

## E · Words

### 16. One term per thing, in plain words, and no two controls with one label
- **The lesson:**
  - Two words for one thing make players think there are two things.
  - Jargon, and correct but unclear phrasing, stop newcomers.
  - One label on two controls that do different things sends them to the wrong one.
- **Here:**
  - S6: *stretches* vs *hexes*.
  - S10: *"Without the roll you do not get it"* read as a penalty.
  - S43: *"Still:"* was unclear.
  - B3: *Endeavour*, *Hazardous*.
  - S49: two different *Something else…* buttons.
  - S23: the coach's words differed from the card's.
- **Could a test catch it?**
  - Yes: a vocabulary check (one term per concept), and a check that no two controls on a screen share a label.
  - Reading bots for the unclear ones.
- **Fixed here by:**
  - Fixed (v231): S6, S10, B3, S23.
  - Also fixed (v243): S43 (*Keep going*), S49 (*Other choices* / *Another skill…*).
- **In your app:** keep a glossary of every on-screen term. Grep for its synonyms, and list duplicate labels per screen.

### 17. Sentences the app builds must fit every case
- **The lesson:** text assembled from pieces breaks at the joins, in grammar, punctuation and possessives. Random flavour lines contradict the scene when the app does not know the scene.
- **Here:**
  - S30: *"glint of steel among the trees"* in a stone hall, and *"arms stay folded"* for someone holding an axe.
  - S45: *"Duinhir wants to make sure I am safe here"* (Claude's bug).
  - S42: a missing full stop.
  - S35: *"Slain!:"*.
  - S59: *"'Eaglenose''s"*.
- **Could a test catch it?** Yes: build every combination and check grammar patterns (`!:`, `''s`, a sentence with no stop, first person after a name), and that no flavour line names a thing in the world.
- **Fixed here by:**
  - Fixed: S30 (flavour lines are about the hero's own senses, v237) and S35 (v236).
  - Also fixed: S45 (v243, *make sure it is safe here*), S42 and S59 (v247).
- **In your app:** generate every template with odd inputs: names with quotes, names ending in s, empty values. Read the output.

### 18. Data shapes leak into the screen
- **The lesson:** when one list holds both plain strings and objects, a label built from it shows *[object Object]*.
- **Here:** S31. *Which is lost?* showed *[object Object]* for a ready-made hero's Useful Item, and every choice was the bright main colour.
- **Could a test catch it?** Yes: assert no visible text contains `[object` or `undefined`, using each kind of character (ready-made and hand-built).
- **Fixed here by:** the item's name is used, and the choices are quiet (v233).
- **In your app:** run a page-wide scan for `[object`, `undefined`, `NaN` and `null` after every flow, with every kind of saved data.

### 19. A wizard of paragraphs is a form, not a game
- **The lesson:** after many passes the story screens became pictures and short lines, but the rest wizard still opened with five-line paragraphs and arithmetic. Players need two facts (*Hope 10 → 11*), not the derivation.
- **Here:**
  - S55, S56: *"One whole chunk of words again"*.
  - S57: *Complete* dropped the player back with no clear ending.
- **Could a test catch it?** Yes: a word-count limit on the text above a step's choices.
- **Fixed here by:** v245: one line per step (the reasons fold under *Why?*), changes shown as *Hope 9 → 11*, and the phase ends on a summary card.
- **In your app:** measure the words above the first button on every step. Anything over about 25 is a finding.

---

## F · Layout and the device

### 20. Phones have their own traps that a desktop browser never shows
- **The lesson:** iPhones zoom in on text boxes under 16px (and cannot zoom back if pinch-zoom is off), draw the page under the status bar in home-screen mode, offer your personal details on any box that looks like a name field, and move the page while the keyboard closes.
- **Here:**
  - S22: the page sat zoomed and shifted after typing.
  - S4: the folded header sat under the clock.
  - S13: *AutoFill Contact* appeared over the journal box.
  - S14: the first tap after saving did nothing.
- **Could a test catch it?**
  - S22: a mobile-emulated check of input font sizes. A desktop headless run never sees it.
  - S13: a static check for `autocomplete` on free-text boxes.
  - S4 and S14: only a real phone.
- **Fixed here by:**
  - Fixed: S22 (16px forced, v229), S4 (status bar covered, v231), S13 (autocomplete off, v231).
  - S14: not reproduced.
- **In your app:** run the layout checks in a mobile-emulated context, and try every text box on a real iPhone in home-screen mode.

### 21. One bright button, whole words, room for headings, drawn icons
- **The lesson:**
  - Five equally bright buttons mean none is suggested.
  - A button label that breaks mid-word, or a heading squeezed by its own tools, looks broken.
  - A colour emoji among line icons looks like a mistake.
- **Here:**
  - S5: five identical red buttons.
  - S24: *"Somethin / g else"*.
  - S34: a fight heading squeezed by its rename pencil.
  - S23: a colour bed emoji among drawn icons.
- **Could a test catch it?** Yes, all four with layout checks at phone width: one primary per dialog, no break inside a word, no overlapping boxes, no raw emoji.
- **Fixed here by:** all fixed (v231, v236).
- **In your app:** add those four checks to every screen and dialog at 390px.

### 22. Things must stay where the player last saw them
- **The lesson:** if a card moves behind *More* between two turns because another card took its slot, the player loses it.
- **Here:** S18, *"Where is the button"*: *Yes or no?* moved when *Head home* took a slot.
- **Could a test catch it?** Yes: assert core actions keep their place across consecutive screens of the same step.
- **Fixed here by:** *Head home* no longer takes a front slot (v230).
- **In your app:** pin your core actions to fixed places.

### 23. Reading is not editing, and a dialog should not repeat the screen
- **The lesson:**
  - A journal built as a book of fixed pages left screens of blank space, split one adventure into 11 pages, and put Edit/Rename/Delete on every line.
  - A closing dialog that repeats the card behind it makes the player read the same thing twice.
  - A button described in brackets (*"(Search, save a copy, clear)"*) reads as three actions.
- **Here:** S62 (the Journal), S60 (the end dialog), S61 (the save instruction).
- **Could a test catch it?** S62: partly, by measuring blank space under the last line. *"Clunky"* needs a person. S60: yes, a dialog whose text is already on screen. S61: a reading bot.
- **Fixed here by:**
  - S62: one flowing story, with tools only in Edit mode (v241).
  - S60, S61: fixed (v247): no dialog repeats the end card, and the card has *Save a copy of the story*.
- **In your app:** separate reading and editing modes for anything long. Give each instruction its own button.

### 24. Neighbouring rows that look alike get swapped
- **The lesson:** two menu rows with similar names, one under the other, will be mis-tapped.
- **Here:** S1. *New blank hero* was tapped instead of *Ready-made heroes*.
- **Could a test catch it?** Partly: a UX bot can flag look-alike neighbours.
- **Fixed here by:** each row says what it does (*pick one and play* / *start empty, build your own*, v231).
- **In your app:** give every menu row a second line saying what happens.

---

## G · Content that fits

### 25. Suggestions must read the story, not only the map
- **The lesson:** a generator that picks a foe, place or event from the terrain alone will contradict what the player has built.
- **Here:**
  - S25: Orcs were suggested in a cursed crypt with a voice faking the missing Ranger.
  - P2: a troll was suggested at Bree.
  - P5: a fresh hobbit's first fight took him from 20 Endurance to 0 in two rounds.
- **Could a test catch it?** No for fitting the story; a reader is needed. P5 can be found with a simulated first fight across heroes.
- **Fixed here by:**
  - S25: the suggester reads recent journal lines and Oracle words.
  - P5: a first fight says so and points at *Easier* (both v231).
  - P2: kept by the owner.
- **In your app:** feed your generators the player's own recent words, and check the first fight for every starting character.

### 26. Small gaps people notice
- **Here:**
  - P3: a song saved as *"Untitled"* without asking.
  - P4: the rest recap missed the Hope that came back.
  - B1: the feather had no word on it.
  - B2: *"Slow going — you still move on"* read as both failing and succeeding.
  - B4: two things wanted the tap at once.
- **Fixed here by:** all fixed (v231).
- **In your app:** read every summary against what actually changed.

---

## H · How the work was done

### 27. Play it with a person. Green tests are not a game.
- **The lesson:** 950 checks, play bots with a rules referee, UX bots and first-time-reader bots were all green. One person playing one game found 72 things.
  - The bots catch broken mechanics and missing buttons.
  - Only a player says *"this doesn't help"* (S40), *"this is clunky"* (S62) or *"I didn't know I could roll that"* (S27).
- **Fixed here by:** a play-together session after every big change, with a notes file kept live.
- **In your app:** before calling a feature done, play a real session with it, and write down every *"huh?"* as it happens.

### 28. The coach's own mistakes count
- **The lesson:** the coach (here, Claude) caused or worsened several items: a question the hero could not answer (S37), a first-person want chip (S45), and the Write step that followed the wrong line (S47, S54). Owning them in the moment kept the owner's trust. Logging them put them on the fix list.
- **In your app:** when you guide someone, log your own errors the same way you log the app's.

### 29. Prove each fix by breaking it
- **The lesson:** every fix here carries a check that was run with the fix reverted and went red. Several checks passed on a broken build first:
  - one matched prose instead of the button;
  - one depended on the dice;
  - one measured a box instead of the drawing.
- **In your app:** after writing a test, undo the fix and watch it fail. If it passes, the test is the bug.

### 30. Some things only a real device can show
- **Here:** S4 (status bar), S13 (autofill) and S14 (a tap during the keyboard closing) cannot be seen in a headless browser.
- **In your app:** keep a short real-device list and try it on a phone before every release.

---

## Ranking of test types

By how many of the 72 items each kind of test would have caught. Many items fit more than one type, so the counts overlap. The counts are approximate, from the *"could a test catch it"* column of the notes.

| Rank | Test type | Caught (approx.) | Best at |
|---|---|---|---|
| 1 | **A person playing a whole game, with notes** | all 72 | Whether it helps, feels clunky, is wordy; everything below |
| 2 | **Scripted flow tests that do what a player does** (reload mid-moment, switch hero, end a sequence, two events in a step) | ~24 | State, timing and guide bugs: S3, S9, S15, S19, S20, S28, S32, S47, S53, S54, P1 |
| 3 | **Layout checks at phone width, mobile-emulated** | ~12 | 16px inputs, mid-word breaks, overlaps, one primary, raw emoji, blank space: S5, S22, S24, S34 |
| 4 | **Static and text checks** (vocabulary, duplicate labels, grammar joins, `[object`, autocomplete, word counts) | ~14 | S6, S13, S31, S35, S42, S45, S49, S55, S56, S59 |
| 5 | **First-time reader bots** (understanding) | ~12 | Unclear wording that is correct: S7, S10, S43, S48, S61, B1–B4 |
| 6 | **UX persona bots** | ~4 | Look-alike neighbours, too many choices: S1, S18 |
| 7 | **Play bots with a rules referee** | ~2 | Rules applied wrongly (none in this game; they had already caught theirs) |
| 8 | **A real phone** | ~3 | Status bar, autofill, keyboard timing: S4, S13, S14 |

**What this says:** after the rules are right, the biggest gaps are **state across reloads and switches**, **guides that lose their place**, and **words**. Flow tests that act like a player, and a person playing, find these. Tests that call functions do not.

---

## Hand-off instruction (paste into another project)

> Read `lessons-for-game-apps.md` (copy it into this project first). For each of its 30 lessons, check this app:
>
> 1. Does the problem exist here? Look in the code and, where you can, play it in a browser at phone width. Say *yes*, *no* or *can't tell*, with the file and line, or what you saw.
> 2. If yes, say which test from the ranking table would catch it here, and whether this project already has one.
> 3. Rank the problems you found: first those that lose a player's work or progress, then those that stop play, then confusing words or layout, then polish.
>
> Write the result as a table: lesson · found? · where · would-catch test · rank. Then **ask me before changing anything**, one question at a time, starting with the highest-ranked problem. Do not fix anything until I answer.
