# RPG / Loremaster review — solo saga (stage 1)

Reviewer: veteran TTRPG player and Loremaster, years of solo journaling (Ironsworn, Mythic, Strider Mode).

## 1. Verdict

The bones of The One Ring are here, and several are well judged. A patron sends you out. The road is a drawn route with days, events and Travel Fatigue. Hope is spent before the roll. Fortune and Ill-Fortune show up on a Rune or an Eye. The Fellowship Phase closes an adventure, and the saga can end. A newcomer finished a whole two-adventure saga without leaving the Story screen. That is a real achievement.

But it plays like a well-made rules engine, not yet like a tale. The journal it leaves behind is mostly a dice ledger. The council lost its exchange, the long task vanished from it entirely, and the fight was split across two chapters. The Hope question interrupts almost every roll (16 times), so Hope feels like a nag rather than something heavy. Hobbiton to Bree plays like the Wild (Eye x/16, "Corrupted site", "Terrible Misfortune"), so the Shire's tone is lost. Failure costs little: a failed Hazardous dig was undone by one Search roll a minute later. The Fellowship Phase is a form, and the ending is one line and two numbers.

A seasoned solo player would enjoy the first hour. By the second adventure they would be keeping their own notebook beside the app, because the app's journal does not tell the story they played.

## 2. Findings (worst first)

### F1. The journal does not tell the story that was played
- **Steps:** 073–087, 099–105, 125, 125-tablet, 149, `_journal_dump.txt`
- **Severity:** Confuses. For a journaling player this is the product's core.
- **What is wrong:** Read the final journal as a story and the big scenes are missing or garbled:
  - **The council:** only "Fortune: a moment of comfort" and "Council … succeeded (4/3 successes)". The Riddle opening, the Persuade and the Song with a Rune are not there.
  - **The long task:** digging out the Pony's cellar was five rolls, a Hazardous failure and three Woes. It does not appear in the journal at all. The next line is an Oracle question about "the broken cellar", which now refers to nothing.
  - **The wolf fight:**
    - Each hit is written twice, once without and once with the Heavy Blow.
    - The killing blow lands in a new chapter, "The road home — afterwards".
    - The fight log still says "9 left" when the wolf had 6 left (103).
  - **Rules text in the prose:** "Ill Choices — Disorienting environs — find your way. Roll Explore. +2 Travel Fatigue." That is an instruction, not something that happened.
  - **Too many chapters:** 13 for one errand, including "At Bree — afterwards" twice. Every app line is marked "NOTE", so the hero's own words look like the odd ones out (125).
  - **The tablet book spread is clipped** on both pages ("ook honey-mead…", "NOTE You leave Hobbiton for Bre", 125-tablet).

  In Ironsworn or Strider, the journal is the reward for playing. Here the player's own six lines carry the whole tale, and the app's lines get in the way.
- **Smallest fix:**
  - Every subsystem writes one plain sentence when it **starts** and when it **ends**: council, long task, fight.
  - Never write "Roll X." or "+N Fatigue" into the journal. Keep those in the roll history.
  - Write each blow once, with any ✦ spend folded into the same line.
  - Don't open a new chapter mid-fight or for "afterwards" when the place has not changed.
  - Drop the NOTE label, or show the app's lines quieter than the hero's.

### F2. The Hope question before every roll flattens Hope
- **Steps:** 050, 053, 055, 058, 060, 068, 069, 072, 082, 085, 090, 096, 100, 103, 110, 137 (16 screens)
- **Severity:** Annoys. It also cuts against the game's feel.
- **What is wrong:** In TOR2E, Hope is spent at the moment that matters. Here a dialog opens before routine Travel rolls, arrival rolls and the third attempt at digging. The dialog also does not say the TN or how many dice you have without Hope (050, 060), so it cannot be judged. A veteran stops reading it and taps "Roll without it" by reflex, which is the opposite of weight. The rule is right: Hope must be chosen before the roll, and the +2d Inspired on the road is correctly applied. The delivery is wrong.
- **Smallest fix:** Put a Hope pip on the roll card itself, showing the dice, the TN and a "+1 Hope" toggle. One tap rolls without Hope; toggle first to spend it. Use the modal only for rolls the story marks as decisive (an event roll, a council's last chance), if at all.

### F3. The Shire plays like the Wild Lands
- **Steps:** 041 (Eye 0/16 at Hobbiton), 058 ("Corrupted site" on the East Road), 096 ("Terrible Misfortune — Rival predator"), 098 ("You are in the Wild Lands" between Bree and the Shire)
- **Severity:** Confuses. It breaks the setting's tone.
- **What is wrong:**
  - A Hunt of 16 is the Wild Lands figure.
  - Hobbiton to Bree on the East Road is the gentlest road in Eriador, yet it produced a Despair event and a Terrible Misfortune in eight days.
  - The newcomer noticed it ("a corrupted site on the Shire side of Bree sounds odd").

  TOR2E's whole emotional curve is the safe Shire against the growing dark outside it. If home already feels like Mirkwood, there is no curve. The land a journey is in should shape both the Hunt threshold and how harsh its events are.
- **Smallest fix:** Take the region from the hexes the road actually passes, so the Shire and the East Road are Free or Border Lands. Show the region on the road strip ("Border Lands — the Eye watches at 18"), so the player feels the step into the Wild.

### F4. Failure has no teeth, and a lost goal can be re-rolled at once
- **Steps:** 086–092, 139, 146
- **Severity:** Confuses. It drains meaning from every roll.
- **What is wrong:**
  - **Retrying a lost goal:** the Hazardous dig failed at 4/6. Its only cost was +2 Fatigue per failed try. Two Oracle questions later, one Search roll got the jar (090–092), with the app's own hint pushing "Next: Try something". TOR2E's rule is that you don't repeat an action unless something has changed. The app never asks what changed, so a long task that took five rolls was undone in one.
  - **A failed road costs nothing:** the one-roll road to Michel Delving failed (139). The app correctly leaves the cost to the story, but it gives no help. A beginner said: "I am unsure how harsh I should be on myself."
  - **A failed errand still earns its milestone:** "Complete a patron's mission" was offered after the scroll errand failed (146). The newcomer refused it; a less honest player would not.
- **Smallest fix:**
  - After a failed council or long task, offer a "what changed?" line and the Oracle before the same goal can be rolled again.
  - After a failed one-roll road, offer three sample costs (a day lost, +1 Fatigue, something soaked or lost) and a "Ask the Oracle what went wrong" button.
  - Offer the patron milestone only when the player says the errand was done.

### F5. Journey events are one line, then a roll; the road is a progress bar
- **Steps:** 051–059, 095–109
- **Severity:** Annoys. This is where a veteran reaches for pen and paper.
- **What is wrong:** Each event is a title and five words ("Disorienting environs — find your way"), a roll, and done. Nothing invites the player to picture it. There is no Lore-table prompt, the quill is not suggested, and no story consequence is described. "4 stretches in 4 days" passes with no night and no camp; the road between events is empty. The road lesson says "each stretch is a roll of your Travel skill", but one roll covered four stretches (049 vs 051). "Let it happen" on a Short Cut left the player unsure whether the day was gained (108–109). The drawn route map is lovely (see Keep). The words on top of it are thin.
- **Smallest fix:**
  - With each event, roll three Lore words alongside it ("What do you see?") and open the quill with an event-specific prompt.
  - Say plainly what a let-pass good event gives ("You save a day: 7 days, not 8").
  - Fix the lesson's "each stretch is a roll" wording.

### F6. Skills in councils and long tasks are not tied to the fiction
- **Steps:** 066–073, 079–085
- **Severity:** Annoys.
- **What is wrong:** The long-task board suggests the hero's highest-rated skills, Healing and Riddle, for shifting rubble (080). The player then dug a cellar with Awareness three times, because it had the most dice (082–085). The council was won in four rolls against Resistance 3 with no prompt ever to say what Tolman offers or what Barliman wants (067–073). In TOR2E the Loremaster stops you from Riddling a door open, and in solo play the app is the only voice that can. Here it invites min-maxing.
- **Smallest fix:**
  - At long-task set-up, ask "Which skills fit this task?" and let the player pick two or three. Suggest them from words in the task ("dig" → Athletics, Craft).
  - In a council, put one quill prompt under each roll: "What do you say to Barliman?"

### F7. Ill-Fortune breaks an item, but the item keeps working
- **Steps:** 061–062, 095
- **Severity:** Confuses.
- **What is wrong:** The Eye at Bree's gate gave "A favoured weapon or item is lost, broken". The player wrote that the Sunstone cracked, which was the best story moment of the session. On the road home the Sunstone still added its +1d to Travel (095). The app tells a consequence and then forgets it, which teaches the player that the oracle's words don't matter.
- **Smallest fix:** When an Ill-Fortune result names a lost item, offer "Which item?" with the hero's Useful Items and gear, and strike the chosen one.

### F8. The Fellowship Phase is a form, not a scene
- **Steps:** 113–122
- **Severity:** Annoys.
- **What is wrong:**
  - The undertakings are checkboxes. The recap then sends you elsewhere: "Gather Rumours: ask the Oracle … Meet Patron: roll a Patron Quest in the Oracle (Menu → Tools)" (122).
  - The player had to invent the rumour by hand.
  - Bilbo's visit changed nothing visible (Fellowship still 3).
  - The Eye dropped from 2 to 0 without a word.

  In TOR2E the Fellowship Phase is where the story breathes: you go home, see your patron and hear rumours that seed the next adventure. Done well, it writes the next adventure's hook for you.
- **Smallest fix:**
  - Run each chosen undertaking in place:
    - **Gather Rumours** rolls three Lore words and opens the quill.
    - **Meet Patron** rolls the Patron Quest right there and keeps it as the suggested reason for the next adventure.
  - Say "The Eye of Mordor loses track of you (2 → 0)."

### F9. Milestones arrive as a self-award banner every few minutes
- **Steps:** 041, 061, 063, 075, 105, 111, 134, 146
- **Severity:** Annoys.
- **What is wrong:** Strider milestones are the right scheme, but a banner asking "if it felt like a real step in your story" after each beat makes the player stop and judge themselves. That is odd on minute one (041), and it is noise in the middle of a scene. The player both claimed and declined milestones on feel.
- **Smallest fix:** Collect earned milestones quietly. Show the list at the end of the adventure or session, with each box pre-ticked and the player free to untick.

### F10. The ending is flat
- **Steps:** 146–149
- **Severity:** Annoys. This is the last impression the app leaves.
- **What is wrong:** The end card shows the last line and "2 sessions · 2 adventures". A seasoned player wants an epilogue: the two errands (the mead won, the scroll lost), the places seen, the foe slain, the Shadow carried home, the years on the Tale of Years, and their own best lines. The material is all in the app; it simply isn't gathered. The "tale is told" dialog then repeats the card word for word (148).
- **Smallest fix:** Add an epilogue page that assembles, per adventure, the reason to set out, where it led, how it ended and the hero's own lines, plus the final Hope, Shadow and Scars.

### F11. A standing "Something attacks!" card makes danger a menu item
- **Steps:** 049, 054, 065, 097
- **Severity:** Polish (a design question).
- **What is wrong:**
  - "Attacked!" sits on every road and town screen.
  - After a successful Hunting roll that should have kept the predator off, the player started the fight anyway (097), so the success meant nothing.
  - In the fight, the wolf's fell abilities are printed with "The app does not apply them for you" (099). A solo player has to run the foe with no help deciding when it spends Hate.
- **Smallest fix:**
  - Move "Something attacks" under More, outside events, and note "only if the story calls for it".
  - In a fight, offer "Does the wolf spend Hate?" as a one-tap Telling Table question at the foe's turn.

### F12. Oracle answers are bare
- **Steps:** 078, 089, 122
- **Severity:** Polish.
- **What is wrong:** "The answer is NO." There are no dice, no sign of whether the answer was firm or close, and no hint of an extreme or a twist. Strider's Telling Table can answer "yes, and" or "no, but"; that texture is what makes an oracle feel like a world. The three-word Lore answers are good, but they come without the column names (action · aspect · focus) that help a newcomer read them.
- **Smallest fix:** Show the Feat die beside the answer. On a Rune or an Eye, say "Yes — and more than you hoped" or "No — and something turns against you". Label the three words by column.

### F13. The campaign counters run behind the story
- **Steps:** 128, 132, 134
- **Severity:** Polish.
- **What is wrong:** On day 2 the seals still read "1 session · 1 adventure" after "Adventure 2 begins". The saga box still shows the finished mead errand. Small, but a solo player reads these as the shape of their campaign.
- **Smallest fix:** Update the seals and the errand line the moment a session or adventure begins.

## 3. Keep

1. **Each adventure starts from a patron's prompt that the player rewrites** (040, 133). This is exactly how TOR2E begins a campaign, and it gave the saga its spine.
2. **The quill on every story beat, with the hero's own lines in italics among the app's** (042, 062, 091, 112). This is the right instinct for a journal; it just needs the app's lines to be better company (F1).
3. **The drawn road** (052-tablet): the route, the day flag, the terrain marks and "Travel Fatigue so far: 2 — it lands on you when you arrive". This makes a journey feel like a journey.
4. **Road kinds that follow Strider's rule** (047, 093, 136, 145). Full journey, one roll, or no rolls, plus "the way we came — no rolls". Session 2 was brisk because of this, as it should be.
5. **Fortune and Ill-Fortune offered on a Rune or an Eye as an optional roll** (061, 071). The cracked Sunstone was the best moment of the saga. The knocked-back choice in the fight (102) is the same kind of good, meaningful choice.

## 4. Doubts to test

1. **Is the land judged by the hex you stand in, or fixed per hero?** Plan a full journey from Hobbiton east past Rivendell into the Misty Mountains. Watch whether the Eye chip's threshold ("x/16") and the harshness of the events change as the road leaves the Shire. If the number never moves, F3 is structural, not just a misread of the Shire.
2. **Does the Telling Table ever answer with an extreme or a twist?** Ask 20 Middling questions in a row. Note whether any answer on a Rune or an Eye reads differently from a plain YES or NO, and whether the journal records that difference. Then use *Search, save a copy, clear* → Story export, and check whether the export includes the long task and the council rolls that the in-app book lost (F1).
