# Expert panel, stage 1: solo play

*2026-12-26. Nothing in the app was changed. This is a ranked list for the owner to choose from.*

## How it was done

1. **One shared playthrough.** A newcomer built a hero by hand: Tolman Brockhouse, a Hobbit Warden whose patron is Bilbo. He played on a phone and touched only what the screen showed. He played two sessions, reaching "The tale is told". That was 149 steps, with 32 tablet screenshots and no page errors. A second run (Tobold Hornwood) was partly lost because both runs wrote into the same folder; its findings are used where they agree with the first.
2. **Eleven experts reviewed the record.** Each saw the same screenshots and screen text:
   - a rules lawyer (the only expert told the owner's settled rulings);
   - an RPG veteran;
   - a game designer;
   - a narrative designer;
   - a mobile UX specialist;
   - an accessibility expert;
   - a visual designer;
   - a first-time player;
   - a returning player;
   - a QA tester;
   - a product owner.
3. **The experts' doubts were tested.** Four test sessions played the app to check them: rules + QA, device + visual + accessibility, story + game design, and newcomer + returner.

Full reviews and test results are in `docs/panel-2026-12-26-solo/`.

**Tags.**
- Experts: **RL** rules lawyer · **RPG** RPG veteran · **GD** game designer · **ND** narrative designer · **UX** mobile UX · **A11y** accessibility · **VD** visual designer · **FT** first-time player · **RT** returning player · **QA** QA tester · **PO** product owner.
- Sources: **P** the playthrough · **T** confirmed in a test session.

## The panel in one paragraph

The dice and every number they produce are right: the rules lawyer re-added all 28 rolls, and QA traced Endurance, Hope, Shadow, Fatigue, days and points through all 149 steps. No one hit a dead end. The problems are around the dice:
- A handful of rules the app states and then does not apply.
- A journal that loses or doubles what happened.
- A first hour that asks too much.
- A Hope question before nearly every roll.
- Stopping and ending the game hidden in the wrong places.
- An Eye counter that moves silently and explains nothing.
- Story text that reports rules rather than events.

## A. The app gets a rule wrong (confirmed)

Ranked by how much each changes play. Each says what the player sees, the smallest fix, and whether it needs the rulebook first.

1. **A Keen weapon never gets its Piercing Blow on a 9.** [RL, T] On the battle board, a natural 9 with a Keen sword gave no Piercing Blow, even with "Keen (PB 9+)" ticked. Pierce raised the Feat die 7 → 8 → 9 and still gave none: the button only calls 10 a Piercing Blow. *Cause:* the fight reads only a manual Keen tick, never the weapon's own Keen reward, and Pierce only counts 10. *Fix:* read the weapon's Keen, and count 9+ as a Piercing Blow for Keen in both places. No rulebook needed (the app's own Keen text says 9+).
2. **"By the map — N stretches" throws the map away.** [T ×2] The default way to set out keeps only the number of stretches. A road to Dol Guldur or across the Barrow-downs loses its lands and its perilous areas, and every event rolls as Wild Land. Only *Plan it in full → Pick on the map* keeps the route. *Fix:* keep the map route (lands and perils) whenever a place on the map was chosen.
3. **The Eye's Hunt threshold ignores where you are.** [RL, RPG, T] It reads 16 (Wild Land) in the Shire, which the map makes Border Land (18). It stays 16 on the Barrow-downs and at Dol Guldur (Dark Land, 12). It comes only from a region picker hidden in Edit → Numbers. *Fix:* take it from the Safe Haven's hex at home and from the current hex on the road; the app already does this for journey events. *Rule to confirm:* does the Hunt threshold follow the land the hero is in at the moment?
4. **A hand-built solo hero gets 10 Previous Experience, not 15, and is not told.** [RL, PO, GD, UX, QA, P, T] *How will you play?* comes after the build. Choosing *On my own* raises the budget, and 5 points sit silently in Build step 3, which has left the Hero tabs by then. *Fix:* ask *How will you play?* before step 3, or say "Solo heroes get 5 more points" and open step 3. (Ready-made heroes are fine: they are asked at tap 2. [T])
5. **An item lost to Ill-Fortune keeps working.** [RL, GD, RPG, ND, QA, PO, T] *"A favoured item is lost, broken or sacrificed"* changes nothing. The cracked Sunstone still gave +1d to Travel. There is no control to mark an item lost, and a ready-made hero cannot change its Useful Items at all, because their names do not match the catalogue. *Fix:* "Which one?" from the hero's gear, removed with Undo, and match ready-made items to the catalogue.
6. **Bilbo's patron ability is printed and never applied.** [RL, P] *"Raise Fellowship by +1 when choosing Meet Patron"*: chosen, and Fellowship stayed 3. *Fix:* apply it until the next Fellowship Phase and say so.
7. **Duinhir's Dour-handed virtue is not applied.** [T] Its text says Heavy Blow +1 and Pierce +1. *Fix:* apply both.
8. **The foe's Fell abilities never happen in solo.** [RL, FT, PO] The Wild Wolf's *Snake-like Speed* (spend Hate to make the attack Ill-favoured) was never asked about. Hate is not shown, and the screen says *"The app does not apply them for you"*, but in solo play no one else is there to apply them. See disagreement 3.
9. **Shadow from a failed Despair event arrives with no Shadow Test.** [RL, T] It is +1 Shadow, the same as Ill Choices. *Rule questions:* does Dread Shadow from a journey event allow a Valour Shadow Test? Is Despair 1 or 2 Shadow? Check the printed table.
10. **Map reading to check:** Rivendell's hex reads as a Dark Land, so a road there ends in six Dark Land hexes. [T] This is map data, to compare by eye with the printed map.

**House rules the panel wants confirmed (not changed):**
- Every failed roll on a Hazardous long task costs a fixed +2 Fatigue. [RL]
- A Warden's "free" undertaking. [RL]
- The Eye rises by 1 for each Shadow point gained. Strider Mode lists an Eye on a roll and magic; the Shadow rise was the app's 2026-05 choice. [RL]
- Strider Fellowship is 3, versus 3 + the patron's bonus. Already on the open list. [RL]

## B. The app loses, doubles or contradicts what happened

11. **The journal does not tell the story that was played.** [RPG, ND, RT, QA, PO, GD, P, T] Eight experts raised this, the most of any finding.
   - The long task is missing entirely: five rolls, three costs and a failure.
   - The council keeps only its result.
   - The Fellowship Phase is one line, *"A Fellowship Phase ends."*
   - Each fight blow is written twice, the first time with a stale number ("9 left" when 6 were left), and the killing blow lands in the next chapter.
   - Chapter titles repeat ("At Bree — afterwards" ×2).
   - Every app line carries a NOTE label and rules text ("Roll Explore. +2 Travel Fatigue.").
   - The Story export keeps all of this too. [T]

   *Fix:* one plain line per event, written once in its own chapter; log the long task, council rolls and the Fellowship Phase; merge chapters with the same title; drop NOTE labels and rules text from the story copy.
12. **Session counts go wrong.** [QA, RT, GD, RPG, T]
   - Reopening the next day leaves the seal on "1 session" until the screen is redrawn, although the saved count is 2.
   - Pressing *End this session* twice invents a session, nudges a Fellowship Phase and writes the closing line twice; after a reload it reads "Session 3" for one real session.
   - *Start a session* is offered during a session.
   - After a reopened ending, *Welcome back* quotes the ending line.
13. **The Journal's page turning misbehaves.** [T ×2] It is not clipped; that was an artifact of the screenshots. But:
   - On a phone, tapping *‹ Earlier* jumped to page 1.
   - On a wide tablet, pages 6 and 7 read "Page 4 of 7", and *‹ Earlier* skips a page.
   - Tabbing from the page buttons scrolls the book back to page 1.
   - Saving a line leaves the book on whatever page you had turned to.
14. **"Head home — done what you came for" after one roll, even after a failure.** [GD, ND, RPG, P] The patron-mission milestone was also offered on coming home from a failed errand. [RL, GD, ND, RT, QA, PO] *Fix:* ask "Did you do what you set out to do?" rather than deciding.
15. **Fight numbers disagree.** [QA, GD, P] After a hit plus Heavy Blow, the board said "−3 Endurance" for a −6 blow, and the story said "9 left" when 6 were left.
16. **Smaller state bugs.** [T]
   - Reloading during Council set-up loses the set-up controls.
   - Ill-Fortune offers vanish when a later Fortune banner arrives.
   - The road home offers "the way we came" to the wrong town (Dale instead of Iron Hills).
   - Fatigue piled up to 53 over three journeys.
   - The Fatigue rule text promises a sheltered night that towns do not offer. [QA]
   - The Weary button does not light up when Weary comes from Fatigue.
   - The roll dialog says "1 Success die" when a Useful Item makes it 2, and the long-task grid says "1d" while rolling 2.

## C. Friction and confusion

17. **The Hope question before nearly every roll.** [PO, GD, RPG, UX, FT, A11y, QA] It came 16–25 times in two sessions. It never shows the target number, the dice or the chance, and "Spend Hope" is styled as the main button although the player declined about 12 times. The full skill grid on a long task skips it. See disagreement 1.
18. **Building a hero by hand.** [UX, FT, PO, GD, A11y, P]
   - It takes 36–56 actions across three tabs.
   - Culture, Calling and Patron each need a second *Apply*.
   - Moria-only callings are offered in an ordinary build.
   - The checklist ticks Features before you choose them.
   - Gear, name and haven sit outside the wizard, with nothing bringing you back.
   - Steps 5 and 6 (Features, Useful Items) are plain text that a keyboard or screen reader cannot use.

   The first-time player would quit at step 2–4. Ready-made heroes are fast: 11 taps to the first die. [T]
19. **Stopping for the night looks like ending the saga.** [FT, PO, UX, GD, T] At home the four cards are Fellowship · Next adventure · **End the tale** · Yes or no?. *End the session* is hidden in the portrait sheet and a folded box; the Menu has no such row. *End the tale* even offers "they simply stop". After ending, the big button is "Start a new hero"; *Actually, continue it* is a quiet link (but it works). *Fix:* a **Stop for tonight** card or More item on every Story screen.
20. **The Eye moves silently and explains nothing.** [all eleven, T]
   - It went 0 → 1 → 2 → 0 with no word.
   - Tapping the chip opens the hero sheet with nothing about the Eye.
   - A long-press does nothing.
   - The `?` key opens Rules at the top.

   *Fix:* one story line per change with its reason ("The Eye stirs: 1 → 2, an Eye on your roll"), and a tap that explains it.
21. **Too much text at once.** [PO, RPG, FT, GD, UX]
   - Up to four boxes stack under the scene: a lesson, a milestone, an offer and "Try this first".
   - Nine milestone banners ask the player to judge their own story.
   - On a 375×667 phone the first choice card is half under the bottom bar after a Travel roll. [UX, T]

   See disagreement 2.
22. **The long task suggests the hero's best skills, not ones that fit.** [RL, RPG, PO, FT, QA] It offered Awareness, Healing, Stealth and Riddle for digging out a cellar. *Fix:* at set-up, ask which skills fit.
23. **Fellowship Phase Shadow choice.** [RL, PO, FT, P] "Gained Dark Lord's attention (−3 Shadow)" reads backwards, and −1 is ticked for you.
24. **Results do not say what happened.** [FT, RL, T]
   - "Travel 20 /12" reads like a fraction.
   - "Travel 12/12" with an Eye never says it succeeded.
   - A Weary roll never says why it failed (10 instead of 15).
   - *Let it happen* on a Short Cut does not say whether the day was saved.
25. **Coming back.** [RT] *Welcome back* is one line, which works only if you wrote a good closing line. It does not mention the finished adventure, unspent points, the lost item or undone undertakings. The saga box still names the finished errand, and the new errand prints twice.

## D. Story quality

26. **Results report rules, not events, and hardly vary.** [ND, RPG, T] *Search the place* ×10 gave 2 sentences, and *Travel onward* ×25 gave 2 templates. Examples: *"You find what is here to be found"*, and *"The rules leave what it costs to the story."* A failure hands the cost back with no Oracle button and no examples (one place has good examples; the others do not). [PO, FT]
27. **Journey events are table names, and Oracle extremes carry no twist.** [ND, RPG, T] "Ill Choices / Disorienting environs" is one line, then a roll. Over 21 Telling Table questions, a Rune or an Eye only adds "(extreme result or twist)", with no prompt.
28. **The council has no one in it.** [ND] Barliman never speaks or reacts.
29. **The scene art shows the wrong places.** [VD] Bree uses Hobbiton's cottage, Michel Delving is drawn as a Moria hall, and the road from Hobbiton to Bree has mountains.

## E. Accessibility and look

30. **Text cannot get big enough.** [A11y, T] *Large* is 113%. The bottom-bar labels, the "Good at" lines and the stat labels stay at 11 px. Pinch-zoom is off, by the owner's choice. At Large, the hero card's Edit breaks into "E / d / it". See disagreement 8.
31. **Screen-reader noise.** [A11y, PO, T]
   - A stray invisible "Go" is the last Tab stop on every screen: it is the floating action button at opacity 0.
   - Controls are indistinguishable: Delete / Rename / Fold ×7, Edit this line ×32, and 8 identical "Write about this in your journal" in one fight.
   - Off-screen journal pages are read aloud.
   - Every result is announced twice.
32. **Choice-card descriptions are only for screen readers.** Sighted players get one to three words. [A11y, T]
33. **Visual consistency.** [VD, UX]
   - Red means the main button, Endurance, failure, Favoured and links.
   - Some screens have several primary buttons.
   - Inside a council, long task or Fellowship Phase the storybook turns into forms.
   - The tablet is the phone layout stretched.
   - Dashed help cards look unfinished.
34. **Smaller.** [A11y]
   - The roll card vanishes after about 1.8 s.
   - Sound is on by default (the owner's choice).
   - Gold small-caps labels are below contrast in the Day and High-contrast themes.
   - Locked choices and their reason fade to near-invisible.

## Tested and found NOT to be problems

- **The Journal book is not clipped:** one whole page on a phone, two on a wide tablet. The record's screenshots were full-page captures. [T]
- **No light band** at the bottom of long pages in this browser. One risk to check on an iPhone: overscroll in Night may show the light page behind. [T]
- **Ready-made path:** solo is asked at tap 2 and applied before the first roll. [T]
- **Weary starts at the right point** (Endurance ≤ Load + Fatigue) and the 1–3 rule is applied; only the explanation is missing. [T]
- **The long task's board and grid roll the same dice** (the label is wrong, the roll is right). [T]
- **Pressing *Start a session* twice is harmless.** [T]

## Where the experts disagree

Each disagreement shows both sides and a suggested middle way. You decide.

1. **The Hope question** (owner's choice in playtest 4: ask before every story roll).
   - *Change it:* PO, GD, UX, FT, RPG, A11y. It interrupts every roll, hides the odds, and makes Hope feel cheap.
   - *Keep it:* the rule says Hope is spent before the roll, and a switch is easy to forget.
   - *Middle way:* keep asking before the roll, but put the target number, the dice and the chance with and without Hope in the question, make "Roll without it" the main button, and ask only when the extra die could change the outcome. A "Spend Hope" switch on the card is the stronger option PO recommends.
2. **Milestones.**
   - *PO:* claim them automatically when the fact is plain.
   - *RPG, FT:* the banners interrupt and ask beginners to judge what they cannot judge.
   - *RL:* the patron mission depends on the errand, not the journey home.
   - *Middle way:* auto-claim journeys, councils, wins and Revelations with one line and Undo. Ask only about the patron's mission: "Did you do what you set out to do?".
3. **The foe's Fell abilities.**
   - *RL:* apply them; otherwise solo fights are easier than written.
   - *PO, FT:* fold them away; a beginner does not know what Hate is.
   - *Middle way:* apply the common triggered ones automatically with a one-line story note ("The wolf twists aside: your attack is Ill-favoured"), show Hate on the foe, and fold the rest.
4. **The knock-back question.**
   - *PO:* over-built, a dialog to save 1 Endurance.
   - *RPG:* one of the best meaningful choices.
   - *Middle way:* ask only when it changes something: when the blow would knock you out, or when it saves 3 or more.
5. **Danger only on request.**
   - *GD:* the game never starts a fight (0 in 23 events); danger is opt-in. *RPG:* a standing "Something attacks!" card makes danger a menu item.
   - *Rules:* TOR2E starts fights through events and the story, not at random. The test found that a "Dire confrontation" does offer a fight, and wounds and Shadow do come on their own.
   - *Middle way:* when an event's detail names a foe ("Stalking enemy", "Rival predator", "Dire confrontation"), lead with the fight as its first choice, and drop the standing card. This stays within the rules.
6. **Fortune and Ill-Fortune as optional rolls.**
   - *FT:* why would anyone choose bad luck?
   - *RPG:* the cracked Sunstone was the best moment of the saga.
   - *Middle way:* keep them optional, give one line on why you might take them (for a worthy moment), and apply what they say (finding 5).
7. **How hard failure should bite.**
   - *GD, RPG:* failures cost nothing that sticks, so a lost goal can be re-rolled at once.
   - *RL:* the fixed +2 Fatigue is itself a house rule, and the book leaves the cost to the story.
   - *Middle way:* offer two or three fitting costs, or *Ask the Oracle what it costs*, at every failure, and remember a failed goal so it cannot be re-rolled at once.
8. **Zoom.**
   - *A11y:* low-vision players need about 200%.
   - *Owner (2026-12-09):* pinch-zoom off, because an accidental pinch made the screen drift.
   - *Middle way:* keep pinch off, and add an Extra-large text size that scales every label, including the 11 px ones.
9. **Sound on by default.** *A11y* says off; the owner chose on. *Middle way:* keep it on, but ask once on first launch.

## If you pick five

Ranked by agreement and harm:

1. **Fix the journal** (finding 11): 8 experts plus a test.
2. **Fix the confirmed rules bugs** (findings 1–7): Keen, the map route, the Hunt threshold, the solo points, the lost item, Bilbo and Dour-handed.
3. **Add Stop for tonight and fix the session counts** (findings 12, 19).
4. **Explain the Eye where it moves and when it is tapped** (finding 20).
5. **Decide the Hope question** (disagreement 1).

## Rule questions for NotebookLM (one per message)

- Does the Hunt threshold follow the land the hero is in at the moment, or the region of the adventure?
- Does Dread Shadow from a failed journey event allow a Valour Shadow Test? How much Shadow does Despair give, compared with Ill Choices?
- Does Eye Awareness rise when a solo hero gains Shadow? (Strider Mode's list of Eye triggers.)
- Does each Calling give a free Fellowship Phase undertaking?
- What does a failed roll on a Hazardous Skill Endeavour cost: a fixed amount, or the Loremaster's choice?
- Does Strider Mode's Fellowship score add the patron's bonus to 3?
