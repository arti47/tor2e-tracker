# Narrative review — voice, choices, results, journal

Reviewer: narrative designer / interactive-fiction writer. Judged only from the record (screens, screenshots, `_journal_dump.txt`).

## 1. Verdict

The structure of a story is here, but the app does not tell it. It frames the story well: a patron's errand, a road with named ends, a place, a council, a long task, a fight, the road home, a rest, an ending with a last line. It knows the right shapes. But almost every line the app writes itself is a rules receipt dressed in a short sentence: "Search the place: You find what is here to be found." "Ill Choices — Disorienting environs — find your way. Roll Explore. +2 Travel Fatigue." "Short Sword 16 /15 Hit The Wild Wolf loses 3 Endurance — 9 left. Fwd +1d." The only lines in the whole journal that read as a tale are the seven the player wrote. The app forgets what happened: the errand is never marked won or lost, a failed errand gets the same "You came home from your errand" and the same milestone, and the broken Sunstone still gives its die on the next roll. The journal is a ledger of NOTE / STATUS / MILESTONE rows with a few human lines buried between them. Nobody would reread it as a story. The Tolkien tone is right in the few places it shows: Shire dates, "Spring, 25th Astron", Bilbo's patron prompts, the ending dialog. It is missing from the road, the fight and the results, which is most of the play.

## 2. Findings, worst first

### N1. Results report the rules, not what happened
- **Steps:** 054, 059, 092, 097, 101–105, 139, 142 (and every roll)
- **Severity:** Confuses (for a story app this is the core failure)
- **What is wrong.** A result says the roll and the rule effect, then stops. These are the weakest lines in the app:
  - "Search the place: You find what is here to be found." (092) — a tautology. It says nothing.
  - "Remember a tale of this: Nothing useful comes to mind." (142). The very next line on the same screen tells the player a failure "is not just 'nothing happens'". The app breaks its own rule in the line above.
  - "Terrible Misfortune: your Hunting roll succeeds. You come through it unwounded." (097). The event was a *rival predator hunting you*, and the result never says what became of the predator. A moment later the player taps "Something attacks!" and a wolf appears "out of the dark" at midday, with no link to the predator just escaped.
  - "Ill Choices: your Explore roll succeeds. You keep your head — no Shadow gained." (054). The event was getting lost. The result talks about Shadow, not about finding the way.
  - "The road goes badly. The rules leave what it costs to the story: decide, or ask the Oracle what went wrong." (139). This is the app speaking about itself, not the world. "The rules" should never be the subject of a story line.

  A reader learns the bookkeeping and never learns what the hero did.
- **Smallest fix.** Give each roll outcome one concrete line of fiction from its own event or action, before the numbers. Keep the dice pill as it is. Each result needs a story clause from a small table per event and action, then the mechanical clause. Examples:
  - **Before:** "Search the place: You find what is here to be found."
    **After:** "You go through it inch by inch, and something hidden gives itself up."
  - **Before:** "Remember a tale of this: Nothing useful comes to mind."
    **After:** "The old tales run dry. Worse: your blank face has been noticed."
  - **Before:** "Terrible Misfortune: your Hunting roll succeeds. You come through it unwounded."
    **After:** "Something big is shadowing you through the hedgerows. You double back and lose it in a stream bed — for now."
  - **Before:** "The road goes badly. The rules leave what it costs to the story…"
    **After:** "The road goes badly. What does it cost you? Time, something you carry, or someone's notice — choose, or ask the Oracle."

### N2. The app does not remember the story's outcomes
- **Steps:** 092, 095, 111, 128, 132, 134, 142–146
- **Severity:** Confuses
- **What is wrong.** Player choices do not stick.
  - The scroll errand at Michel Delving *failed* (142: "The scroll stays a mystery"). The app still greets the hero home with "You came home from your errand" and offers "Complete a patron's mission" (146). Success and failure read the same.
  - At Bree the app declares "Done what you came for: Head home. It went your way" after one Search roll (092). The app never held the errand as a goal, so it cannot know. It guessed from one roll.
  - The Ill-Fortune "favoured item is lost, broken" became a cracked Sunstone in the player's own words (062). The next Travel roll still counts the Sunstone's die (095). What the story broke, the sheet ignores.
  - The saga box kept naming the finished mead errand as current (128, 132). The next adventure's errand then printed twice in a row: "Your errand:" and "Why you are leaving again:" (134–135).
  - "Welcome back" (132) quotes the player's closing line, which is good. But it says nothing of what the app itself knows: errand done, Shadow 1, a broken item.

  When the world does not react, choices feel like they do not matter. This is the main promise of interactive fiction, and it is broken.
- **Smallest fix.** Store an errand outcome: on arrival home, ask "Did you do what you set out to do? Yes / Partly / No". Change the homecoming line and the milestone offer to match. When Ill-Fortune breaks or loses an item, ask which one and strike it from the gear. When an errand ends, clear it from the saga box.

### N3. The journal is a ledger, not a tale
- **Steps:** 125, 149, `_journal_dump.txt`
- **Severity:** Confuses (it is the keepsake the end screen sends you to)
- **What is wrong.**
  - About 50 app rows against 7 player lines. Every app row is labelled NOTE / STATUS / MILESTONE in capitals, so the player's prose looks like the exception.
  - Rules jargon goes straight into the book: "(Travel roll 20 vs 12 — success.)", "+2 Travel Fatigue", "Gained 1 Shadow (now 1)." next to "+1 Shadow." (the same fact twice), "Milestone: … +1 Adventure point."
  - The fight chapter is raw combat log, and it is wrong. The same "Short Sword 16 /15 Hit … 9 left" is written twice, the Heavy Blow is glued on the second copy, and the killing blow lands in a different chapter ("The road home — afterwards").
  - The patron's mission "Adventure 2 — Bilbo has an old elvish scroll he cannot read; I must carry it…" is used as a chapter title. It is a whole sentence.
  - "At Bree — afterwards" appears twice in a row.
  - On the tablet, the two-page spread cuts words off at the page edge ("ook honey-mead", "The road to B", "N (about April) 2965"; 125-tablet). The book is literally unreadable there.
- **Smallest fix.**
  - Add a **"Story only"** view (the default in the end-screen link) that shows the player's lines plus one short story clause per app event. Rolls, milestones and status changes go to a fold or a margin.
  - Drop the NOTE label from app lines and style them as quiet narration instead.
  - Write a fight as one summary line ("Tolman fought a wild wolf on the East Road and killed it in two exchanges, taking a bite to the arm").
  - Cap chapter titles at a few words ("Adventure 2 — The elvish scroll").
  - Merge duplicate "afterwards" chapters. Fix the spread clipping.

### N4. Journey events are labels, not scenes
- **Steps:** 052, 058, 096, 108
- **Severity:** Annoys
- **What is wrong.** An event card is a rule name plus a subtitle: "Ill Choices / Disorienting environs — find your way." "Despair / Corrupted site — find your way out." "Short Cut / Familiar waypoint — recognize the landmark." Players read "Ill Choices" and "Despair" as headings, but these are table names, not things a hobbit sees. The land and the road are known (the East Road, Hobbiton to Bree, spring, "a road all the way"), yet nothing uses them. A "corrupted site" a day short of Bree in spring jars with the place, and the player said so (058).
- **Smallest fix.** Lead the card with one line of place and weather built from what the app already knows (land, season, day, road), then the event as a sight: "Day 8. Fog lies in the Bree-hill hollows. Somewhere off the road something has rotted the trees black — and the path you were on is gone." Keep the table name small, under it.

### N5. Story voice shifts from line to line
- **Steps:** 061, 105, 109, 129–131, 139, 142, 148
- **Severity:** Annoys
- **What is wrong.** The narrator keeps changing who it is. It is a story voice ("Something comes at you out of the dark"), then a tutor ("Say what success looks like — in your head, or with the feather…"), then a rules lawyer ("Playing solo, award experience by Milestone rather than by session — sessions vary too much in length…", 131), then the app talking about itself ("The app does not apply them for you", 099; "The rules leave what it costs to the story", 139). Second and first person also mix: "We have arrived" / "We are safe again" for a lone hobbit, "You came home". Tutoring lines sit in the story feed as if they were story. The goodbye dialog (131) spends its words on XP policy and then calls the journal "your Chronicle", a name used nowhere else.
- **Smallest fix.** Pick one narrator for the feed: second person, past or present, and nothing else. Move tutoring to the teaching cards, which already exist. Use "I" or "you" for a solo hero, never "we". Rewrite 131 as: "Session 1 closed. Tolman rests at Hobbiton. Your journal keeps the thread — pick it up whenever you like."

### N6. Oracle and Fortune answers are left raw
- **Steps:** 041, 064, 072, 078, 089, 141
- **Severity:** Annoys
- **What is wrong.** Three words ("Guard · Fragile · Knowledge", "Mourn · Mighty · Path") and a bare "The answer is NO." The player did beautiful work turning these into fiction ("Old Barliman guards the jar like treasure; it is fragile, and only he knows where it lies"), but the app gave no help: no "what might this mean here?" nudge tied to the scene. "Fortune: You find a moment of comfort or safety" landed in the middle of a council with no link to Barliman or the inn. A beginner with less imagination gets nothing.
- **Smallest fix.** Under each three-word answer, add one prompt keyed to the current scene: "At Bree, with Barliman: what is guarded, what is fragile, who knows?". Under a Fortune result, add one line tying it to the open scene ("In the Pony's common room…"). Under a yes/no answer, ask "So what does that look like?" and open the feather right there.

### N7. The council has no other person in it
- **Steps:** 066–074
- **Severity:** Annoys
- **What is wrong.** The council is with Barliman, named in the topic. The board talks only of Resistance, Attitude, Time Limit, tally marks and "+1 toward the goal". Barliman never speaks, never reacts, never softens. A Rune on Song reads "+1 toward the goal", the same as a plain success. A won council ends with "You get what you asked for". The council is the most social scene in the game, and it plays as a number race.
- **Smallest fix.** After each roll, show one reaction line from the listener, keyed to the attitude and the result: "Barliman wipes the same mug three times and says nothing." / "He laughs despite himself." Give a Rune its own warmer line.

### N8. Small lines that break the spell
- **Steps:** various
- **Severity:** Polish
- The header button reads "Tolman Brockhouse — your hero, look at the sheet" on every screen (132). It reads like a leftover note, not a name.
- "Something comes at you out of the dark" after a daytime Hunting roll on day 4 (097).
- "You let it pass without testing yourself against it — the Short Cut takes its course." (109). Did I save the day or not? The story line should say: "You don't trust the old waymark and keep to the road you know."
- "Rested: all 10 Fatigue lifted · Gather Rumours: ask the Oracle … · Meet Patron: roll a Patron Quest in the Oracle (Menu → Tools)" (122). This is a to-do list where a homecoming should be. Bilbo, the patron the hero just visited, gets no line at all.
- "Gained Dark Lord's attention (−3 Shadow)" as a rest option (115) reads as if Sauron's gaze cleans the soul.
- The ending dialog (148) repeats the end screen word for word and then gives menu paths. Let the last line stand alone.

## 3. Keep

1. **The patron's opening prompts** (040, 133): "This particular delicacy is a rare treat. What is this precious item…" and the elvish-text one. They are in tone, specific to Bilbo, and they start a real story.
2. **The quill under every beat** (042, 062, 091, 112, 139, 142). It is the only reason the journal has a tale in it. The prompt "What happened? What did your hero see, say or feel? One line is enough." is exactly right.
3. **The ending ritual** (147–149): "Write the last line", the list of honest endings (retire, fall, sail West, simply stop), and the end screen that shows that line. This is the best writing in the app.
4. **The closing line read back as "Welcome back. Last time: …"** (132). It is memory done right. Extend it to things the app knows.
5. **Shire-Reckoning dates and the drawn road map** (049, 052, 125): "Spring, 25th Astron (about April) 2965" and the Hobbiton→Bree road with a flag on Day 4. These give place and time a texture that the words should match.

## 4. Doubts to test

1. **Is the journal ever readable as prose?** Open the Journal → "Search, save a copy, clear" and export the story copy of this run. Check whether it removes the NOTE/roll/milestone rows and the doubled fight lines, or whether it keeps the ledger. If the export is also a ledger, N3 is the top fix.
2. **Do results vary, or is every success the same sentence?** Make the same action (Search the place, or Travel onward) ten times in a new saga and count distinct story lines. If "You find what is here to be found" and "You make good time: N stretches in N days" never change, the app needs result tables per action (N1). Do the same for the five Fortune and Ill-Fortune outcomes over a long road.
