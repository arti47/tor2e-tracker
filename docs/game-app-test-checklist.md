# Game app test checklist

**What this is.** A list of tests for any app that runs a tabletop game: a character sheet, a solo companion, a game-master screen, a digital board or card game. Each test is written so it works for any game system. Under each one is a real example from the TOR2E tracker, where the problem was found, so you can see what a failure looks like.

**Where the examples come from.** Seven agent playtests (runs 1–7), a first-player sweep, an 11-expert panel, first-time-reader bots, UX persona bots, play bots with a rules referee, six design rounds, and one whole game played by the owner with Claude coaching (`docs/PLAY-SESSION-NOTES.md`, items S1–S62, P1–P6, B1–B4). Before that last game, all 950 automated checks were green, and the game still found 72 things.

**For the whole method, templates and ready-to-paste instructions in one file, see `docs/game-app-testing-guide.md`.**

**How to use it.**
1. Copy this file into the other project.
2. Fill in **Translate to your game** (below) first.
3. Go through the tests in order. For each, write *pass*, *fail* (with where) or *can't tell*.
4. Rank what fails: lost work first, then play stops, then confusing words or layout, then polish.
5. Fix one at a time, and prove each fix (test K3).

A paste-in instruction for Claude is at the end.

---

## Translate to your game

The examples use TOR2E words. Before you start, write down your game's version of each:

| TOR2E example | General idea | Your game |
|---|---|---|
| Hero, roster | A player's character; switching between several | |
| Endurance, Hope, Shadow | Resources that go up and down | |
| Attribute TN, Parry | Numbers worked out from other numbers | |
| Journey → place → Fellowship Phase | The game's loop: the steps of one session or adventure | |
| Council, Skill Endeavour, Battle | Sub-scenes with their own rules inside the loop | |
| Oracle, Lore Table, foe suggester | Random generators the story builds on | |
| Foe, Fell ability | Opponents and their special powers | |
| Rune, Eye, ✦ | Special dice results that trigger something | |
| Wounded, Dying, Miserable | Conditions that change what can be done | |
| Chronicle / journal | The record of what happened | |
| Loremaster, table play | A game master and several players on several devices | |
| Strider Mode, Moria Mode | Optional rule variants that change numbers | |

---

## A · Can a session be played at all?

### A1. Play one whole session using only what the screen offers
- **Test:** start a new player, play a full session to its natural end and back again. Press only what the app shows. Find controls by their visible words, not by code.
- **Fails if:** the app describes something it gives no way to do, or play cannot continue without leaving the flow.
- **Example:** run 1 passed all 247 tests and still found 11 such places. A journey event said *"▶ Roll Awareness"* and there was no button to roll. The Story screen claimed *"You never need the other tabs"*, then dead-ended after arriving by the Journey tab.

### A2. Follow every route between two screens that each work alone
- **Test:** for every pair of screens that share a thing (a journey, a fight, a turn), start it on one and finish it on the other, both ways.
- **Fails if:** one screen cannot see what the other started, or overwrites it.
- **Example:** run 3. The Story screen read *"At your home — you are somewhere safe"* during a journey started on the Journey tab, and **Set out** silently destroyed it. Run 1 had fixed only the opposite direction (arriving).

### A3. When two screens run the same subsystem, they must share one piece of code
- **Test:** list every subsystem reachable from more than one screen. Check whether each screen has its own copy of the logic.
- **Fails if:** two copies exist; they will drift apart.
- **Examples:**
  - Run 1: the Story screen and the Journey tab measured one journey in different units (2 per press vs 3 + icons), so one test used up a whole journey.
  - Run 3: Journey events worked on the road out and not on the road home, because each leg had its own copy of the choices.

### A4. A fix applied in one place: look for its twin
- **Test:** for every fix, search the code for the sibling case (the other leg, the other dialog, the cancel path) and play it too.
- **Fails if:** the twin still has the bug.
- **Example:** run 3. A rank-up Reward survived closing the picker (run-2 fix) but was destroyed if the player cancelled the next step, *"Apply to…"*.

### A5. Every way out exists, and none is disabled
- **Test:** for every state that blocks play (a condition, a pending choice, an owed roll), find the control that ends it. Check that it is never `disabled`.
- **Fails if:** the only way out is greyed out, hidden, or does nothing.
- **Examples:**
  - Run 2: at the Bout of Madness threshold, *Harden Will* (the only reset) was disabled, so a hero could be locked in Despair for good.
  - Run 1: a player could not choose to end their saga, because the only button waited on a signal that cleared itself.
  - Run 3: the worst wound had 0 days to heal, so *Tend the wound* refused forever.

### A6. Every sub-scene can start again after the last one ended
- **Test:** finish each sub-scene, then start another of the same or a different kind.
- **Fails if:** a finished scene still counts as busy, or its leftovers appear in the new one.
- **Examples:**
  - Run 6: after a long task ended, *Win someone over* opened an empty scene.
  - Run 5: a new Battle opened with the last battle's scale and log.

### A7. A finished fight, scene or phase actually ends
- **Test:** win, lose and flee each kind of encounter.
- **Fails if:** the encounter goes on after its end condition, or ending it needs a hidden button.
- **Examples:**
  - Run 4: slaying the last foe did not end the fight.
  - Before the owner's ruling, a lone hero knocked out was struck every round and nothing ended the fight.
  - Run 7: a Battle could be won by pressing *Resolve Leader Focus* over and over, with no Clash roll.

---

## B · What the app remembers

### B1. Switching player clears everything that belonged to the last one
- **Test:** play player A, switch to B by every route (roster, ready-made, new blank, tutorial, import), and read B's first screen.
- **Fails if:** anything of A's shows.
- **Example:** play session S3. A new hero's first screen said *"Welcome back… you are on the road to Hall 8"*, another hero's game. The story lines lived in memory and were never cleared.

### B2. Reload at every pending moment
- **Test:** list every question the app can ask and every result it shows. Reload at each one.
- **Fails if:** after reopening, the question, its buttons or the last results are gone, or a flow can now run twice.
- **Examples:**
  - Run 4: reloading during a Fellowship Phase locked it (its state lived only in memory).
  - P1: a Piercing Blow's question was lost on reload, so the blow did nothing.
  - S9: an unanswered road event vanished; only *Welcome back* remained.
  - Run 1: earned Clash successes became unspendable after a reload.

### B3. A state written back after it was cleared
- **Test:** for every "reset" step, check that nothing after it writes the old value back (a close handler, an autosave).
- **Fails if:** the next run of the flow still sees the old state.
- **Example:** run 2. Finishing a Fellowship Phase cleared its saved state, then the close handler on the very next line saved it again. No hero could ever take a second phase. This was a regression from a run-1 fix.

### B4. Anything the app generates is written down, in the words the player saw
- **Test:** for every generator, produce a result, reload, and search the saved record for it.
- **Fails if:** it is gone, or stored in rules language rather than story words.
- **Example:** S20. The Oracle's twist words (*Betray · Deceptive · Enemy*) never reached the journal.

### B5. Remembered choices say they were remembered, and keep a short history
- **Test:** wherever the app reuses a past answer, check it says so; mis-tap a shortcut and see if the earlier value survives.
- **Fails if:** a question is silently skipped, or one tap replaces a value with no way back.
- **Examples:**
  - S2: *How will you play?* was skipped because an earlier game on the phone had answered it.
  - S41: one mis-tap replaced the aim the owner meant to type.
  - UX bots: a reload between two first-run steps skipped *How will you play?*, and the hero started on the wrong rules.

### B6. Owed things are visible outside any edit form
- **Test:** make the player owed something (a reward, a choice, a roll). Look for it on the main screens.
- **Fails if:** it shows only inside a hidden form, or is lost if not used at once.
- **Example:** run 2. A rank-up not spent in the moment was lost forever: 16 points spent, nothing received.

### B7. Deleting really deletes, everywhere
- **Test:** delete a player; sign in on another device; restore from cloud.
- **Fails if:** it comes back.
- **Example:** deleted heroes reappeared, because sign-in treated any cloud hero missing on the device as a restore. Now a tombstone is written.

### B8. Empty records don't multiply
- **Test:** install fresh on several devices with sync on.
- **Fails if:** blank placeholder records pile up.
- **Example:** every fresh install made a blank hero, and cloud sync copied each one to every device. The owner had five *"Unnamed hero"* rows.

---

## C · Order and timing

### C1. A result shown in two places agrees
- **Test:** roll, and compare every place that shows that roll (card, story line, history).
- **Fails if:** one shows the previous roll.
- **Example:** S32. The big dice card said **Failure** while the story said *Song 12 vs 12, Success*, because the card read the history before the new roll was added.

### C2. The newest result is the one in view
- **Test:** after every action, check the newest result is on screen without scrolling.
- **Fails if:** it lands above the screen, below the fold, or the scroll resets to the top.
- **Examples:**
  - The Play feed reset to its top on every roll.
  - The understanding bots: the newest result landed above the screen.
  - Run 1: *"Last time"* recapped the three *oldest* events, because the list was newest-first and the code took the end.

### C3. The end of a sequence does not swallow its last result
- **Test:** end each kind of sequence and check its last lines are still read.
- **Fails if:** the final blow, answer or reward is skipped when the screen moves on.
- **Examples:**
  - S28: after *Ask the Oracle* at a foe's fall, the answer was skipped and the screen jumped home.
  - First-player sweep: claiming a milestone hid the rumour words just given.

### C4. A turn that waits says what it waits for
- **Test:** at every hand-over between sides (player, opponent, next player), check the screen says whose turn it is and what it waits on, where the eye already is.
- **Fails if:** it looks as if the other side never acts, or the game stalls silently.
- **Examples:**
  - S26: *"I didn't experience the enemy attack. Why?"* The foe's attack was a small tag.
  - First-player sweep: the battle board stalled after a ✦ was spent, until a hidden button was found.
  - *"I do something else"* seemed to do nothing: the turn passed, but only by greying a card.

### C5. Conditions take effect in the right order
- **Test:** apply two related effects in one step (a wound and a second wound, a condition and a roll).
- **Fails if:** one effect reads the other's result too early.
- **Example:** run 4. A journey's *first* Wound made the hero Dying: the code marked the hero Wounded before asking whether they already were.

### C6. Temporary effects expire
- **Test:** for every "until the end of the round / scene / phase" effect, pass that point.
- **Fails if:** it stays.
- **Example:** run 4. A temporary Battle advantage never expired.

### C7. A delayed prompt checks it is still about the same thing
- **Test:** trigger anything that fires on a timer, then switch player or screen before it fires.
- **Fails if:** it asks the new player about the old one's state.
- **Example:** a Bout of Madness prompt fired 100 ms after its trigger; switching hero in that window asked the new hero for a Flaw from the old one's Shadow Path.

### C8. A one-at-a-time latch can never wedge
- **Test:** for every "only one of these at a time" flag, close its dialog by every route (Escape, backdrop, reload).
- **Fails if:** the feature never fires again.
- **Example:** run 3. The Fortune offer used a "pending" flag; a dialog closed without answering left it set, and the offer never came back.

### C9. A dialog arriving late does not catch the next tap
- **Test:** tap quickly through a flow that shows a dialog after a delay.
- **Fails if:** the dialog appears under the finger and takes a tap meant for something else.
- **Example:** UX bots. The Fortune offer arrived 300 ms late, over the button the player was reaching for. It became a banner in the story.

---

## D · Guiding a newcomer

### D1. Explaining is not guiding: the app does the step
- **Test:** give a newcomer the app with no help. Ask them to play a session.
- **Fails if:** they say *"I don't know how to start"* even though every control explains itself.
- **Example:** sixteen passes added 70 (?) hints, tab intros, a saga card and a loop card, and the owner still said *"I still don't know how to start playing."* What worked was a Story screen that runs the journey and rolls the dice itself.

### D2. A guide changes what can be done, not just a label
- **Test:** turn a guidance feature on and off. Ask what changed for the player.
- **Fails if:** the same buttons stay on screen.
- **Example:** S40. A turn line naming Want · Do · Read · Write was *"not very useful… the buttons are the same"*. Guided turns, which show only the current step's choices, replaced it.

### D3. A guide follows the newest thing
- **Test:** inside a guided step, make two events happen (two rolls, a fight).
- **Fails if:** the guide stays on the first.
- **Example:** S47, S53, S54. The Write step stayed under an older line, so writing under the newest one changed nothing.

### D4. Teach at the first moment
- **Test:** on a first run, note when each lesson appears.
- **Fails if:** it comes after the mechanic has already happened.
- **Example:** S11. The roll lesson came at the third roll, queued behind other messages.

### D5. Don't ask again what the story already answered; say each thing once
- **Test:** count the instructions on each screen; follow a turn where the next move is obvious.
- **Fails if:** one action is described more than once, or the app asks for a decision the story just made.
- **Example:** S44. The writing box, an aside and the guide card all said *write a line*, with two Skip buttons.

### D6. The app does not pretend to judge the story
- **Test:** look for anything the app infers about meaning (a goal met, a scene over).
- **Fails if:** one roll is treated as the story's verdict.
- **Example:** S16. One good roll made *Our business here is done* the bright card, and it stayed after the Oracle turned against the hero.

### D7. Every intent has a way in
- **Test:** list things a player might want to do. Check each has a visible route to the mechanic.
- **Fails if:** a player cannot find the rule that does what they want.
- **Example:** S38. *"I didn't know I need to use the Hunting skill"*: only 8 of 18 skills were offered as actions.

### D8. Help when stuck: a question, an idea, a name
- **Test:** at every point that needs the player's imagination, look for a spark.
- **Fails if:** an empty box is all there is.
- **Example:** S8. *"There is no spark I can roll on to get ideas?"* Every story line now carries Words and Name.

### D9. A warning carries its way out
- **Test:** trigger every warning banner.
- **Fails if:** it says what is wrong but has no button to deal with it.
- **Example:** the understanding bots. *You are unconscious*, *Wounded* and a refusal note had no button; they now carry *Come round*, *Tend the wound* and the way past.

---

## E · Rules

### E1. Every number comes from one place
- **Test:** for each derived number, find every place that works it out.
- **Fails if:** there is more than one.
- **Example:** run 1. Nine places computed an Attribute TN, and the Prowess virtue's −1 was a one-off change to the stored value, so switching to Strider Mode erased it while the sheet still listed the virtue. Two rolls in the session used the wrong number.

### E2. A condition shown is a condition applied
- **Test:** for every condition the app can show automatically, roll with it.
- **Fails if:** the roll reads only the manual switch.
- **Example:** run 5. Miserable was shown by its rule (Shadow + Scars ≥ Hope) but every roll read the toggle alone. Protection rolls ignored automatic Weary the same way.

### E3. Every roll path applies the same rules
- **Test:** make the same roll from every screen that can make it.
- **Fails if:** the results use different rules or numbers.
- **Examples:**
  - Run 2: the same escape attack was TN 17 on the Combat tab and TN 12 on the Dice tab.
  - Run 2: Eye Awareness rose only on Dice-tab rolls, not on rolls in councils, journeys or Play.
  - Linkage pass: inline rolls auto-failed on every Eye; only the Dice tab knew the Eye fails only a Miserable hero.

### E4. A rule that needs a roll asks for it at that moment
- **Test:** search the rules text for *"at the start of"*, *"when"*, *"must"*. Each is a trigger.
- **Fails if:** it is printed as text and never asked for.
- **Example:** S27. The Barrow-wight's *Thing of Terror* was a paragraph saying *"The app does not apply them for you."* *"As a newcomer I have no idea I need or can roll that."*

### E5. What the app says matches what it does
- **Test:** read every statement the app makes about its own rules, and test it.
- **Fails if:** the text and the behaviour disagree.
- **Examples:**
  - Run 2: Skirmish stance said *"melee cannot attack"*, then allowed it at full effect.
  - Run 1: the Fellowship wizard said *"(Phase state is preserved.)"*; it wasn't, and Recovery could be taken twice.
  - Understanding bots: rest buttons promised Hope back that a rest does not give.

### E6. Don't offer a useless choice; warn about an unused one
- **Test:** for every spendable option, check it can achieve something; before every *Complete*, check for unspent allowances.
- **Fails if:** a spend that cannot work is offered, or an allowance goes unused silently.
- **Example:** S52. *Pierce 5 → 7* was offered though only 10 makes a Piercing Blow. S58: the main undertaking slot went unused with no warning.

### E7. Check rules against the book, never memory
- **Test:** for every rule you implemented from memory or a summary, find the page.
- **Fails if:** you can't.
- **Examples:**
  - The saga feature was built from Claude's guesses; three were wrong (session XP in solo, Fellowship Phase pacing, how a campaign ends).
  - A Rune raised Eye Awareness; only an Eye should.
  - Riding never shortened a journey.
  - A foe's Feat die was read the hero's way round (for adversaries the Eye is the best result).

### E8. Numbers in tables come from the printed page
- **Test:** check every table against an image of the page, not a text extract or an AI summary.
- **Fails if:** a table looks suspiciously regular.
- **Example:** NotebookLM read the XP cost table as a clean 4/8/12/16/20/24; the page says 4/8/12/20/26/30. The Hunt threshold ladder (20/18/16/14/12) had the same suspicious shape, and Moria's own book printed 14 instead of 12 for its Dark Land.

### E9. Ask a rules source one question at a time
- **Test:** when using an AI over the rulebooks, send each question alone.
- **Fails if:** you batch them.
- **Example:** 16 questions in one message all came back *"not in sources"*, including two the notebook had quoted with page numbers before.

### E10. Write a referee from the book and let a bot check every roll
- **Test:** a bot plays; an independent referee (written from the rules, not the code) checks each roll's dice, target and outcome.
- **Fails if:** the referee was written from the app's code (it would agree with the bugs).
- **Example:** the play bots found that Protection rolls ignored automatic Weary, a hero with no weapon could not fight on the battle board, and a knocked-out hero froze the fight. Planted bugs (mutants) check the referee itself: 10 of 10 caught.

---

## F · Words

### F1. One term per thing, in plain words
- **Test:** keep a glossary of every on-screen term; search for synonyms.
- **Fails if:** one thing has two names, or jargon has no plain gloss where it first appears.
- **Example:** S6. *Stretches* and *hexes* meant the same thing. B3: *Endeavour*, *Hazardous*.

### F2. No two controls on one screen share a label
- **Test:** list labels per screen.
- **Fails if:** two different actions read the same.
- **Examples:**
  - Two cards both read *Ask* (rumours and yes/no).
  - S49: two different *Something else…* buttons.
  - *Spend SP* and *Spend AP* looked alike.

### F3. Every result says what it means for that action
- **Test:** make each kind of roll fail and succeed. Read the result.
- **Fails if:** it says only *Success* or *Failure*, or shows internal codes.
- **Examples:**
  - *"Move unseen — Stealth roll 5 vs 13: it doesn't."* Did you move? Were you seen? It now reads *"You are noticed — someone sees or hears you."*
  - Raw codes like `SUCCESS` and `FAIL (Miserable + Eye)` were shown in the history and logs.

### F4. Built sentences fit every input
- **Test:** generate every template with odd inputs: names with quotes, names ending in s, empty values, plural counts of 1.
- **Fails if:** grammar, punctuation or possessives break.
- **Examples:**
  - *'Eaglenose''s* (a doubled apostrophe).
  - *Slain!:*
  - *1 camps*, *A Orc Soldier*, *the The Long Dark*.
  - *"Duinhir wants to make sure I am safe here"* (first person after a name).

### F5. Random flavour never contradicts the scene
- **Test:** generate flavour lines in every kind of place.
- **Fails if:** a line names something that isn't there.
- **Example:** S30. *"You catch the glint of steel among the trees"* in a stone hall, and *"Rain turns the road to mud"* underground. Flavour lines now describe only the hero's own senses and feelings.

### F6. Data shapes don't leak into text
- **Test:** after every flow, with every kind of saved data, scan the page for `[object`, `undefined`, `NaN`, `null`, `&#39;`.
- **Fails if:** any appear.
- **Examples:**
  - S31: *Which is lost?* showed *[object Object]* for a ready-made hero's item.
  - Run 2: the journal filled with *steading&#39;s*.
  - A march pill read *Travel NaN/15*.

### F7. Keys match across tables
- **Test:** for every lookup by name, check every value that can reach it.
- **Fails if:** an accent, alias or spelling makes it miss.
- **Example:** run 2. Every ready-made hero's Patron (*"…Dírhael"*) matched no table (*"…Dirhael"*), which broke three features.

### F8. Short paragraphs above choices
- **Test:** count the words above the first button on each step.
- **Fails if:** more than about 25, or the step shows arithmetic instead of the result.
- **Example:** S55, S56. The Fellowship Phase opened with five-line paragraphs: *"One whole chunk of words again."* It now shows *Hope 9 → 11*, with the reasons folded under *Why?*.

### F9. A dialog doesn't repeat the screen behind it
- **Test:** for every dialog, check whether its text is already visible.
- **Fails if:** it says the same thing again.
- **Example:** S60. Ending the saga showed a dialog repeating the end card.

### F10. A newcomer reads each screen
- **Test:** show each screen to someone (or a reading bot) who has never played. Ask: what do you do next, which button, what happens?
- **Fails if:** they guess or get stuck.
- **Example:** two beginner readers found the Journal's save button below the screen, a feather covering the box, and ‹ › ▾ ✎ ⋯ controls with no words. Round 1 had 7 screens where a beginner was stuck; three rounds later, none.

---

## G · Layout and the device

### G1. Run layout checks in phone emulation, at 390 and 320 wide
- **Test:** for every screen and dialog, check for sideways scroll, overlap, controls wider than their card.
- **Fails if:** anything spills.
- **Example:** the Band tab was 437 px wide on a 390 px phone. The spillage test never saw it, because Band only shows in Moria mode and the card was folded.

### G2. Phone-only traps
- **Test:** on a phone (emulated, then real): text boxes under 16 px, content under the status bar, autofill on free-text boxes, pinch-zoom inside scrolling boxes.
- **Fails if:** any happen.
- **Examples:**
  - S22: an inline 15 px font beat the 16 px rule, the iPhone zoomed in, and with pinch-zoom off it could not zoom back.
  - The big-screen view's only Close sat under the status bar, where taps don't reach.
  - S13: *AutoFill Contact* appeared over the journal box.

### G3. One bright button per screen
- **Test:** count primary buttons per screen and dialog.
- **Fails if:** more than one.
- **Example:** S5. Five identical red buttons: none was suggested. Your attack and the foe's attack were once identical red buttons.

### G4. Whole words, room for headings, readable contrast
- **Test:** check for words broken mid-word, headings squeezed by their own tools, and contrast of 4.5:1 in every theme.
- **Fails if:** any.
- **Examples:**
  - S24: *"Somethin / g else"*.
  - S34: a fight heading squeezed by its rename pencil.
  - Dark mode put white text on a pale red (about 2.8:1).

### G5. Hidden is hidden
- **Test:** for anything with a `hidden` attribute or a hidden parent, check it really is not shown, and that its content isn't needed.
- **Fails if:** CSS overrides `hidden`, or a needed control lives inside a hidden box.
- **Examples:**
  - `.field { display: flex }` beat `hidden`, so a mount's stats showed on foot.
  - Run 1: Shadow Tests lived inside the result box, which was hidden until an unrelated roll.
  - Run 2: Clash spend rendered into a hidden container.

### G6. Overlays stack correctly
- **Test:** open every dialog from inside every other dialog that can open it.
- **Fails if:** the new one opens behind.
- **Example:** run 2. *Spend XP* opened behind the Fellowship wizard (same z-index), so its buttons could not be pressed.

### G7. Escape and the backdrop close safely
- **Test:** press Escape and tap the backdrop on every overlay.
- **Fails if:** it presses a real action.
- **Example:** run 5. Escape on the Menu pressed its first button with "close" in the handler, which was *New blank hero*: it made a hero and switched to it.

### G8. Core actions stay where the player last saw them
- **Test:** compare consecutive screens of one step.
- **Fails if:** a core card moves behind *More*.
- **Example:** S18. *"Where is the button?"* *Yes or no?* moved when *Head home* took its slot.

### G9. Look-alike neighbours
- **Test:** check menu rows that sit together.
- **Fails if:** two similar names are next to each other with no second line.
- **Example:** S1. *New blank hero* was tapped instead of *Ready-made heroes*.

### G10. Gestures tested with real input
- **Test:** drive taps, drags and pinches with real pointer events; resize mid-test.
- **Fails if:** tests call functions instead of tapping.
- **Example:** taps on the map landed 1–2 hexes off once the map box changed shape. Every map check had called functions; none tapped.

### G11. Code and page come from the same version
- **Test:** deploy a change and load the app with an old service worker or cache.
- **Fails if:** new HTML runs with old scripts.
- **Example:** the service worker served HTML network-first but scripts cache-first, so new buttons were wired to old functions that did nothing and reported no error.

### G12. First load on a slow connection
- **Test:** load the app on a throttled connection.
- **Fails if:** it takes too long to be usable.
- **Example:** the app loads 2.1 MB of uncompressed code; play-bots' slow-network persona could not load it in 30 seconds.

---

## H · Several players, several devices

### H1. Every write the app makes is allowed by the real server rules
- **Test:** check each new data path against the deployed security rules, on the real server.
- **Fails if:** a test double that ignores rules is the only check.
- **Example:** table play was tested through an in-memory stand-in database that does not enforce rules. Every new node needed its rule written, deployed by the owner, and checked live.

### H2. A hand-out applies exactly once
- **Test:** send a change to a player's device; reload it; reconnect it.
- **Fails if:** it applies twice or not at all.
- **Example:** hand-outs from the Loremaster apply on the hero's own phone, and the id is remembered before the message is removed, so it can never apply twice.

### H3. A shared pool can't be spent twice
- **Test:** two players spend the last point at the same moment.
- **Fails if:** both succeed.
- **Example:** the Company's Fellowship pool is spent through a transaction.

### H4. Per-player options stay local
- **Test:** change a dice option on one device during a shared fight.
- **Fails if:** it changes on everyone's.
- **Example:** only the fight's shared part (active, round, foes) syncs; each player's dice choices stay on their own phone.

### H5. Removing a listener removes only yours
- **Test:** leave a shared view while another feature still listens on the same path.
- **Fails if:** the other feature stops updating.
- **Example:** detaching a Firebase listener without its callback removes every listener at that path, which would have killed presence.

### H6. A new fight or phase starts clean for everyone
- **Test:** end a shared fight and start another.
- **Fails if:** the new one opens with everyone marked done.
- **Example:** run 5. Each fight now has an id, so a new fight never starts with everyone's turn spent.

---

## J · Content and generators

### J1. Generators read the story, not only the map
- **Test:** set up a story that contradicts the terrain and ask for a suggestion.
- **Fails if:** the suggestion ignores the story.
- **Example:** S25. Orcs were suggested in a cursed crypt with a voice faking the missing Ranger. The suggester now reads recent journal lines and Oracle words.

### J2. The first fight for every starting character is survivable
- **Test:** simulate each starting character's first fight.
- **Fails if:** a fresh character dies fast with no warning.
- **Example:** P5. A fresh hobbit went from 20 Endurance to 0 in two rounds.

### J3. Every piece of content is reachable
- **Test:** for every culture, class, foe, table and item in the data, check a picker offers it.
- **Fails if:** content ships that nobody can reach.
- **Example:** the reachability spec checks all 11 cultures, 56 foes and 13 ready-made heroes are offered, and no function or data table is orphaned.

### J4. Every feature in the rulebook is built (or marked omitted)
- **Test:** list the rulebook's features from the book (never from the code) and map each to the app.
- **Fails if:** a documented feature is missing and nothing says so.
- **Example:** the Moria Clash Setback table was rolled, but only the rows that change a number were applied; the rolls the other rows ask for were never made.

### J5. Summaries match what changed
- **Test:** read every recap against the before/after numbers.
- **Fails if:** something that changed is missing, or something unchanged is reported.
- **Examples:**
  - P4: the rest recap missed the Hope that came back.
  - First-player sweep: *"−1 Shadow (0 → 0)"*.

---

## K · How to test, and how to fix

### K1. Play it with a person, with live notes
- **Test:** after every big change, one person plays a whole session; every *"huh?"* is written down as it happens.
- **Why:** before our game, 950 checks, play bots, UX bots and reading bots were all green. The game still found 72 things. Only a person says *"this doesn't help"* or *"this is clunky"*.

### K2. Test what the player sees, not the code you changed
- **Test:** a check presses the control, reads the number on screen, runs the flow twice.
- **Fails if:** it asserts an internal function ran or a variable was set.
- **Example:** run 2. Three run-1 fixes passed their checks and were broken in play: one asserted a renderer ran (into a hidden box), one asserted a value was cleared (and the next line wrote it back), one added a default that could never be reached.

### K3. Prove each check by breaking its fix
- **Test:** after writing a check, undo the fix and run it. It must fail.
- **Fails if:** it passes; then the check is the bug.
- **Examples of checks that passed on a broken build:**
  - It matched text that *mentioned* the button instead of the button.
  - It depended on the dice (a miss looked like a blocked attack).
  - It compared whole pictures, so a field colour made every crest "different".
  - It measured a box instead of the drawing inside it.
  - `null <= 26` is true in JavaScript, so a missing element passed a size check.
  - It could pass without the saga ever ending.
  - Its search string was not unique, so the sabotage broke the wrong rule.

### K4. Tests never wait on a dialog
- **Test:** check for any test that awaits a function that can end in a dialog.
- **Fails if:** the run hangs instead of failing.
- **Example:** a spec awaited a function whose refusal showed *Got it*; nobody pressed it, and the whole run hung.

### K5. Measure after animations settle and inside the right view
- **Test:** check that layout measurements wait for transitions and open the view first.
- **Fails if:** results are taken mid-animation or from an inactive view.
- **Examples:**
  - Five buttons in one row read as five rows, measured during a page turn.
  - Children of a closed fold kept a layout box, so visibility checks lied.

### K6. Commit before experimenting
- **Example:** undoing a deliberate test change with `git checkout` wiped two files of uncommitted fixes.

### K7. The helper's own mistakes count
- **Example:** about a third of the guided-turn problems in the owner's game were Claude's own bugs. Logging them like the app's put them on the fix list and kept trust.

### K8. Keep a real-device list
- **Test:** before each release, try the status bar, autofill, keyboard timing and zoom on a real phone.
- **Why:** a headless browser cannot pinch, cannot show the status bar, and never offers autofill.

---

## Which tests find the most

From the owner's game (72 items) and the agent runs. Counts overlap.

| Rank | Test type | Best at |
|---|---|---|
| 1 | A person playing a whole game, with notes | Everything, including *"doesn't help"* and *"clunky"* |
| 2 | Flow tests that act like a player (reload mid-moment, switch player, end a sequence, two events in one step, both legs of a route) | State, timing, routes, guides (sections A–C) |
| 3 | Layout checks in phone emulation | Section G |
| 4 | Static and text checks (glossary, duplicate labels, grammar joins, `[object`, word counts, orphans) | Sections F, J3 |
| 5 | First-time reader bots | Unclear but correct wording (F10, D9) |
| 6 | A rules referee written from the book, with planted bugs | Section E |
| 7 | UX persona bots | Look-alike neighbours, too many choices, late dialogs |
| 8 | A real phone | G2, K8 |

**In one line:** once the rules were right, the bugs were in what the app remembers, guides that lose their place, routes between screens that each work alone, and words. Playing finds them; calling functions does not.

---

## Paste-in instruction for another project

> Copy `game-app-test-checklist.md` into this project. First fill in its **Translate to your game** table for this game. Then, for each test in sections A–K:
>
> 1. Does it pass here? Look in the code and, where you can, play it in a browser at phone width. Say *pass*, *fail* or *can't tell*, with the file and line, or what you saw.
> 2. If it fails, say which kind of test (from **Which tests find the most**) would catch it here, and whether this project has one.
> 3. Rank the failures: first those that lose a player's work or progress, then those that stop play, then confusing words or layout, then polish.
>
> Write the result as a table: test · result · where · would-catch test · rank. Then **ask me before changing anything**, one question at a time, starting with the highest-ranked failure. When you fix something, add a check and prove it fails with the fix undone.
