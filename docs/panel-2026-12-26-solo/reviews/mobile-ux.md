# Mobile UX review — solo saga (stage 1)

Reviewer role: mobile app UX specialist. Judged from the step texts and the phone (390 px) and tablet (820 px) screenshots.

## 1. Verdict

Once play starts, the Story screen is a sound mobile pattern. It has big picture cards, one gold suggestion, questions in bottom sheets near the thumb, and a compact fight board. Getting there is the problem. Hero creation is a desktop form cut into a wizard. It spreads over three tabs and needs hidden second "Apply" presses. An 11-line checklist takes the whole first screen, and you have to find your own way back from the Gear tab. During play the screen is too tall. A fixed painted scene of about 285 px, plus the road map, pushes the real choices to the bottom edge, often half behind the bottom bar. Banners and lessons then stack under the choices. Every roll costs two taps because the Hope question comes up each time. Important controls are hidden: ending the session sits in a folded "Your campaign" box at the very bottom. The Journal book looked clipped on both phone and tablet. On a tablet the app is the phone layout stretched wide. The game is playable from start to finish, and nothing blocked the player outright. But a newcomer pays a lot of taps and scrolling for every step.

## 2. Findings, worst first

### F1. Creation is spread over three tabs, and you must find your own way back
- Steps: 002, 021–028, 034–036, 124
- Severity: Confuses
- The wizard sends you to Hero → Gear at step 7 and to Character → Edit to set the name. Nothing brings you back. When the page scrolls, the folded header hides the sub-tabs (028), so even the "Build" tab is gone until you scroll up. Once the hero counts as built, the Build tab disappears for good (124). A wizard that leaves its own flow is no longer a wizard. The checklist's eleven links are a symptom of that.
- Smallest fix: put the weapon/armour pickers and the name, age and haven fields inside wizard steps 7 and 10. They can be the same components, shown in place. Keep the Gear and Character tabs for later edits. If that cannot be done now, make the Gear and Edit screens show a sticky "← Back to creation, step 8" bar while creation is unfinished.

### F2. Choosing from a list does nothing until you find a second "Apply" button
- Steps: 004, 007, 008, 009
- Severity: Confuses
- Culture, Calling and Patron each need a pick and then an "Apply … Defaults" press. The Apply button is a quiet secondary button. It appears below a tall info block, out of view. Meanwhile the bright red "Next · Combat skills" stays live and sits fixed at the bottom from the first second (002), before anything is chosen. Patron then takes a confirm dialog *and* a recap dialog for one choice (008–009). The player only noticed because the checklist did not tick.
- Smallest fix: apply on pick, and offer Undo in a note. If Apply must stay, disable Next or show a soft refusal ("Apply your culture first") until step 1 is done. Drop either the "Are you sure?" or the recap dialog. Never use both.

### F3. The scene picture and map push the decision down to the bottom bar
- Steps: 041, 049, 051, 052, 059, 061, 105, 128, 146
- Severity: Annoys (Confuses on small phones)
- On every Story screen the painted scene takes y 80–365, the same picture each time, and on the road a map follows it to about y 560. In the screenshots the first row of choice cards starts at about 590–660 px. The bottom bar starts at about 780. So on an 844-px phone only one row of choices is in view, and the second row (often "Yes or no?" or "Attacked!") is under the bar. At step 052 the event card comes first, so "Roll Explore" starts at about 760, right on the bar. The picture is mood, the choices are the task, and right now mood wins the prime space.
- Smallest fix: shrink the scene to a 120–140 px strip once the player has taken their first action in a place. Show it full size only on arrival. Put the road map inside that strip instead of under it.

### F4. Every roll is a two-tap interrupt, and the dialog's styling favours spending
- Steps: 050, 053, 055, 060, 068–070, 082–085, 090, 096, 100, 103, 110, 137, 141
- Severity: Annoys
- The Hope sheet came up about 18 times in one saga. The player chose "Roll without it" about 12 times, yet "Spend 1 Hope" is always the red primary. The sheet also does not show what is needed to succeed (the TN, how many dice you have), so the player cannot judge the choice (050).
- Smallest fix: make "Roll" the primary and "Spend 1 Hope (+1d)" the secondary. Add one line: "You roll 1 big die + 2 dice, need 12." Add a "Don't ask on ordinary rolls" switch in Menu, with an inline "+Hope" chip on the roll card for players who switch it off.

### F5. Ending the session is buried; "Start a session" shows during a session
- Steps: 127, 128, 129–131, 143, 144
- Severity: Confuses
- The player had to hunt for how to stop. "End this session" lives in the folded "Your campaign" link under "Roll a skill" and "The story so far", the last thing on the page. When the box opens it offers "Start a session" while a session is plainly running (128). In session 2 the player looked for the saga's end under "More" and did not find it (143–144). Stopping for the night is a core mobile action: people play in short bursts.
- Smallest fix: add "End for today" to the Menu and as a choice card at any Safe Haven. Hide "Start a session" while one is open.

### F6. The Journal book looks clipped, and a raw calendar editor sits under it
- Steps: 125, 126 (phone and tablet)
- Severity: Confuses
- On both screenshots the book shows a slice of the previous page on the left ("n (about", "ns", "ook") and cuts the right page's lines at the edge ("Travel roll 20 vs 1"). Page 1 of 13 on tablet is offset in the same way. Lines read "NOTE" in capitals and are cut off. Below the book, the "Tale of Years" card shows −/+ steppers for day and year, a month picker, and "+1 Day / Next Month / Mark Yule". One mistap edits the calendar the whole game runs on, and nothing asks first.
- Smallest fix: make each book page exactly the width of its scroll box (snap to 100%, no margin bleed). Wrap the lines instead of cutting them. Move the Tale of Years editor behind "Fix the date by hand" (fold it, or put it in Tools).

### F7. A pile of stacked "Got it" cards and banners on the play screen
- Steps: 041, 049, 051, 059, 061, 066, 099, 105, 146
- Severity: Annoys
- On one screen you can have an Ill-Fortune offer above the choices, a milestone banner below them, a teaching card below that, then "Roll a skill", "The story so far" and "Your campaign". At 061 the choices are sandwiched between two decision banners. Each banner has two buttons of its own, so the screen has three places asking for a decision. In the council set-up (066) a lesson card and a story beat both read "A council".
- Smallest fix: show at most one banner at a time and queue the rest. Put the milestone as a small chip on the portrait or story line ("Milestone: claim?"), not a full card. Show teaching cards once per tab, folded into a single "?" after the first time.

### F8. The long task puts two skill pickers and a destructive button on one screen
- Steps: 080, 081, 083, 084
- Severity: Confuses
- The long-task board shows four suggested skill cards plus "Another skill". "All the numbers" then opens a second, full 18-skill grid on the same 2,400-px page. In that grid the favoured skills are filled red, the same red as primary and destructive buttons, so they read as "selected" or "danger". "Cancel Endeavour" sits right under the grid. The suggested skills were just the highest ratings (Healing to shift rubble, 080).
- Smallest fix: open "Another skill" as a bottom sheet listing all 18 skills, and mark favoured skills with the gold ★ used elsewhere, not red fill. Move Cancel behind a "⋯" or to the header, with a confirm.

### F9. Dialog button styles do not say which choice is the main one
- Steps: 046, 047, 048, 115, 120, 148
- Severity: Annoys
- "How far is it?" shows five identical red buttons (046), which is no hierarchy at all. Elsewhere red means "the suggested one". The Fellowship Phase footer puts Back, the primary and "Close" side by side at equal height (115, 120), and "Complete Fellowship Phase" wraps to three lines. At the end, the "The tale is told" dialog repeats the end screen word for word and points to "Menu → Your heroes → New", although the screen behind it already has "Start a new hero" (148).
- Smallest fix: one red button per sheet, for the suggested answer ("By the map — 8 stretches"), with the rest secondary. In the FP footer, drop "Close" (the sheet already has back/escape) and shorten the label to "Finish phase". Remove the end dialog, because the end screen already says it all.

### F10. Results and changes are silent or far from where you tapped
- Steps: 059, 061, 069, 071, 105, 111, 118, 122
- Severity: Confuses
- The Eye counter moves 0→1→2→0 with no note (059, 061, 122). The header chip reads only "Eye", with no number, unless you are near the Hunt. The Spend Skill Points sheet closes itself after one purchase with no confirmation (118). On a council the board sits at the top while each roll's result appears in the log below it, out of view (069, 071). The killing blow in the fight has no beat: the board just vanishes (105). The arrival roll's dice are not shown (111).
- Smallest fix: float a short delta on the header ("Eye +1") the way Endurance already does. Keep the Spend sheet open and show "Hunting → 1 ✓" with the new points left. Put the last roll's result chip on the council board itself. Give the final blow one beat before the board closes.

### F11. Asking "alone or at a table" comes after the build it changes
- Steps: 012, 039, 124
- Severity: Confuses
- "On my own" raises the Previous Experience budget from 10 to 15, but the question is asked after creation. The 5 extra points were never offered, and the Build tab is gone by then (124). From a flow point of view, the question that sets the rules must come first.
- Smallest fix: ask "How will you play?" on the first-run screen, before "I'll make my own". If it is changed later, show a "You have 5 unspent points" claim on the hero sheet.

### F12. Many controls are pictures with no words
- Steps: 002, 012, 015, 042, 061, 124
- Severity: Annoys
- The nine wizard step dots are icons only (002). The journal feather has no word (042). The header has an icon-only Undo that appears and disappears (present at 012, gone at 018). When folded, the header's right icon changes from ☰ to a swap-like icon (061, 074, 084). Distinctive Features and Starting Rewards are plain text spans, not buttons (015, 016, 030), so a picked item does not read as picked (032). On the phone hero sheet "Edit" wraps one letter per line (124).
- Smallest fix: label the current step dot ("5 · Features") and show the others as numbers. Give the feather a "Write" label the first few times. Keep the ☰ icon in both header states. Make features and rewards real toggle buttons with a ✓ state. Stop the Edit button from shrinking (no-wrap).

### F13. Tablet is the phone layout stretched
- Steps: 001-tablet, 002-tablet, 037/124-tablet, 041-tablet, 061-tablet, 125-tablet, 149-tablet
- Severity: Polish
- At 820 px portrait nothing uses the width. The choice cards become 360-px slabs, the hero sheet fills the top half and leaves the bottom half empty (124-tablet), the end screen is a card over an empty page (149-tablet), and the Build checklist again takes the first screen. The four hero pages (You / Skills / Arms / Traits) are still tabs, though two would fit side by side.
- Smallest fix: from about 760 px, lay the hero pages out two by two. Put the story column beside a narrow choices/hero column on Play. Cap card width at about 520 px and centre it.

### F14. Small but real
- Polish: a stray "Go" is in the page text on every screen (001 and every step). Hide it from screen readers too, or remove it.
- Polish: the header name button's spoken label reads "… — your hero, look at the sheet" on every screen (038, 132). The player took it for a stuck note.
- Annoys: setting out takes four questions in a row (045–048). Pre-fill the map distance and the likely road kind, and offer "Change" on the road screen.
- Annoys: the council "Done" screen has two "Back to the story" buttons and "Start New Council" (074).
- Confuses: the FP has two step indicators (4 tiles and 1-2-3-4 dots) on the same screen (115, 120).

## 3. Keep

1. **Bottom-sheet questions with plain, specific button labels** ("Roll without it", "The way we came — no rolls, just the days", "Cancel" on every setup question). They sit in the thumb zone and say what each button does.
2. **The 2×2 picture choice cards with one gold "Try this first" suggestion.** They are large targets with a clear next step, and "More · 5 more things to do" keeps the rest out of the way.
3. **The fight board** (099, 101): foe on top, your portrait under it, the stance row with two-word glosses, the result chip under your name, and ✦ spends as plain sentences. All of it fits on one screen.
4. **Candles and tally marks on the council and long-task boards.** Time and progress read at a glance.
5. **The escape hatches**: "Actually, continue it" after ending the saga, "Leave this for now — back to the story", Cancel on road questions, and the journal feather right on each story line.

## 4. Doubts to test

1. **Is the Journal book really clipped, or is it a screenshot artefact?** On a real 390-px iPhone, open Journal and turn from page 1 to page 13 with ‹ › and by swiping. Check that no page shows a slice of its neighbour and that no line is cut at the right edge. Repeat on an iPad in portrait.
2. **Does the first choice stay in view on a small phone, and does the keyboard hide sheet buttons?** On a 375×667 phone (iPhone SE), make a Travel roll on the road and check, without scrolling, whether the first choice card is above the bottom bar. Then open "Begin your saga" (040) and type in the box. Check that "Begin the saga" stays visible above the keyboard.
