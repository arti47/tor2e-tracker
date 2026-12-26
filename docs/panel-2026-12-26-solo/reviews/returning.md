# Review: the returning player (session 2, and what session 1 leaves behind)

Role: I played session 1 weeks ago. I open the app again and need to remember who I am, where I am, what I owe, what I can spend, and what to do first.

## 1. Verdict

Coming back works, but only because this player wrote a good closing line. The Welcome back (132) is one sentence: my own words plus "You are Safe again, at Hobbiton", which repeats the heading above it. It says nothing about the adventure I finished, my Hope and Shadow, the 2 Adventure points I have not spent, the cracked Sunstone, or the Patron task the Fellowship Phase left me. It disappears after one tap. Around it, three things show an old state as if it were now: the saga box still names the mead errand (128), the seal says "1 session" on the new day (132), and the scene text says "Rest, grow, and let the Shadow ebb" after the Fellowship Phase was already taken. The journal records everything, but it is not a memory a returner can use. It has 13 chapters for one adventure, repeated titles, rules lines that read like orders ("Roll Explore. +2 Travel Fatigue."), no mark where a session ends, and the Fellowship Phase is one line. In the screenshots the book page is also cut in half. What works is the end of a session: being asked for one closing line, and next time a gold card that makes the first move obvious. Keep those, and build the recap on them.

## 2. Findings (worst first)

### F1. Welcome back is one line and forgets everything but my last sentence
- Steps: 132 (both phone and tablet), compare 124, 125, 122.
- Severity: Confuses.
- What is wrong: after weeks away I need the shape of the story, not one sentence. The recap only quotes my closing line. It does not say which adventure ended or how. It does not show my state: Hope 14/16, Shadow 1, Fatigue cleared. It does not mention 2 unspent Adventure points (124), the Sunstone I lost (062), the rumour that Bilbo has a new errand (123), or the undone Meet Patron task (122). If a player pressed Cancel on the closing-line box, they would get even less. It is also a beat that is gone after one tap, with no way back to it except the small "The story so far" link, which nothing points to.
- Smallest fix: make Welcome back a short card that stays until the first action. Give it 3 to 5 lines: the adventure just finished (its errand and "done"), your last line, your Hope/Shadow/Endurance only if they are not full, "You have N points to spend at your next Fellowship Phase", and any open task. Add one button: "Read the story so far". Drop the repeated "You are Safe again, at Hobbiton".

### F2. Old state is shown as if it were now
- Steps: 128 (saga box), 132 and 134 (seals), 122 / 132 (scene text), 135 (errand twice).
- Severity: Confuses.
- What is wrong: a returner trusts the screen to say where they are. Three places say something stale:
  - The "Your saga" box still shows the finished mead errand as the current reason (128).
  - The seals read "1 session · 1 adventure" on the next day. They jump to 2 only after "Begin the next adventure" (132 → 135). It looks as if the app did not notice I came back.
  - At home after the Fellowship Phase, the text still says "The adventure is over. Rest, grow, and let the Shadow ebb." That reads as "you still owe a rest". Did I take my Fellowship Phase or not? Only the missing card hints that I did.
  - Then, once adventure 2 starts, the errand prints twice in a row (135: "Your errand:" and "Why you are leaving again:").
- Smallest fix: once the errand is done, the saga box should say "Last errand: … (done). Next: begin a new adventure." Count the new session on load, before the screen draws. After a Fellowship Phase, change the text to "You have rested. When you are ready, begin the next adventure." Print the errand once.

### F3. The journal is a record, not a memory
- Steps: 125, 126, 127, `_journal_dump.txt`.
- Severity: Confuses.
- What is wrong: the journal is the only long memory a returner has, and it is hard to reread.
  - One adventure became 13 chapters: "At Bree — afterwards" twice, "The road home — afterwards" holding only the killing blow, and "Camp on the road".
  - App lines are tagged NOTE / STATUS in capitals and keep the rules wording: "Ill Choices — Disorienting environs — find your way. Roll Explore. +2 Travel Fatigue." Weeks later, "Roll Explore" reads like something I still have to do.
  - Fight lines repeat themselves: the hit line, then the same hit line again with "Heavy Blow" added.
  - My own words are untagged, so they look like the odd ones out (the player said so at 125).
  - The book opens on the last page. Reading from the start of the adventure takes 12 taps on "‹ Earlier".
- Smallest fix: for each event, keep only the outcome sentence ("You lost your way among the hills, and found it again"). Drop "Roll X" and the Fatigue arithmetic from the stored line. Merge "— afterwards" chapters into the chapter they follow. Mark the player's lines as "You wrote" rather than marking every app line NOTE. Put a "From the start of this adventure" jump next to the page buttons.

### F4. Nothing marks where a session ended, and the closing line is asked for twice
- Steps: 125–126 (Write box), 129–130 (End session), `_journal_dump.txt` (the two lines sit back to back), 132.
- Severity: Annoys.
- What is wrong: the journal shows no "Session 1 ended · Session 2 began". The player wrote two near-identical closing lines: one because the Journal's Write box invites it, one because End session asks. The Welcome back is not written into the journal either, so when I reread later I cannot see where I stopped and started.
- Smallest fix: End session should write a small divider into the journal ("End of session 1 — 25th Astron 2965") under the closing line. The next session should open with "Session 2" and the date. If the last journal line was written within the last few minutes, End session can offer it as the closing line instead of asking again.

### F5. The Fellowship Phase leaves almost no trace, and its to-dos vanish
- Steps: 115–122, 124, the journal's "The Fellowship Phase" chapter.
- Severity: Confuses.
- What is wrong: the phase is where the hero grows, and that is what a returner most needs to know. The journal chapter says only "A Fellowship Phase ends." It does not record that Hunting rose to 1, Hope went 8 → 14, Shadow stayed at 1, the Eye went 2 → 0, or which undertakings were chosen. The two undertakings left tasks: "ask the Oracle" and "roll a Patron Quest in the Oracle (Menu → Tools)". These were shown as a story beat (122) that the next answer replaced (123). Meet Patron was never done, and session 2 never mentions it. The Patron's suggestion on "Next adventure" (132) half-covers it, but by luck.
- Smallest fix: write the phase's results into its chapter as one line each. Show an undone undertaking as an owed item, like a milestone: "Meet Patron — roll what Bilbo wants" with a button to do it right there, not in Menu → Tools. The Welcome back should list it until it is done.

### F6. The session instructions contradict each other
- Steps: 128 ("Start a session" shown while session 1 is under way), 131 ("Next session, tap Start session for a recap"), 132 (the recap appeared by itself).
- Severity: Annoys.
- What is wrong: the goodbye tells me to tap Start session. But the app recapped on its own, and "Start a session" sat beside "End this session" the whole time I was playing. A returner who follows the goodbye goes looking in "Your campaign" for a button they do not need.
- Smallest fix: drop "tap Start session" from the goodbye ("Next time the app will remind you where you were."). Show only the button that fits: End this session while a session is going, Start a session only after one has ended.

### F7. The goodbye is a rules lecture, not a "where we stopped"
- Steps: 129, 131.
- Severity: Polish.
- What is wrong: both End session dialogs spend their words on milestones versus session experience. The one useful sentence, "Your Chronicle holds the thread", uses a name the app does not use anywhere else (it is "Journal").
- Smallest fix: "Session 1 closed. Your story is saved in your journal. You have 2 Adventure points to spend at your next Fellowship Phase." Move the milestone explanation to the first time a milestone appears.

### F8. Session 1 leaves loose items the app never brings back
- Steps: 062 (Sunstone cracked), 124 (2 Adventure points; 5 unspent creation points, by the player's note), 146 (patron milestone offered although the errand failed).
- Severity: Annoys.
- What is wrong: the player wrote that the Sunstone cracked, but the app cannot know that, so the item likely stays on the sheet (see Doubt 2). Points earned are never mentioned outside the hero sheet. A returner who does not open Hero does not know they are there. Coming home without the scroll read still offers "Complete a patron's mission", which muddles what the record says happened.
- Smallest fix: when a Fortune/Ill-Fortune result says an item is lost or broken, ask "Which item?" and mark it on the sheet. Mention unspent points in the Welcome back and when a Fellowship Phase opens. Word the home milestone as a question: "Did you do what your patron asked?"

## 3. Keep

1. **Asking for one closing line at End session** ("where do things stand?", 130), and quoting it back as "Last time: …" (132). This is the core of a good return. Build on it; do not replace it.
2. **The gold first card plus "Try this first: …"** (132, 135, 139). A returner never wonders what to press first.
3. **The Patron's suggestion on "Begin the next adventure"** (132). It gives a cold returner a hook without a blank page.
4. **Scene headers that stamp End / Hope / Shadow / Eye** at the start of each journal chapter (125). Rereading, I can see how my hero stood at each point. Keep it, and do the same for the Fellowship Phase.
5. **The quill beside each story line, with my words woven in among the app's lines** (043, 062, 139, 142). After the fact, my own lines are the most memorable part of the journal.

## 4. Doubts to test

1. **The journal page looks cut in half.** In 126.png (phone) and 125-tablet.png, the book shows the right edge of one page and the left edge of the next ("ook honey-mead", "The road to B"). After saving a line it showed "Page 2 of 13", not the page just written on (127). This may be an artefact of the full-page screenshots. Test on a real phone and an iPad at 820 px: open Journal, write and save a line, then check that one whole page shows and that it is the page you wrote on.
2. **Coming back without pressing End session, and the lost item.** Most real returners just close the app. Test: close the app in the middle of a journey (say 4/8 stretches) without End session, move the clock forward a day, and reopen. Check that Welcome back appears, that its recap is readable (no dice pill, no "Roll X"), that the seal counts session 2 at once, and that the road and the next event are shown. Separately, open Hero → Arms/Traits after step 062 and see whether the cracked Sunstone still gives its die.
