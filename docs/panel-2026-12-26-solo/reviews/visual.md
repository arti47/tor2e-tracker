# Visual and UI design review — solo saga

Reviewer role: visual and UI designer. I judged the screenshots first (phone 390 px and tablet 820 px), and used the text files only to check what a screen was.

Note on the pictures: these are full-page captures, so the folded header and the bottom bar sometimes appear pasted in the middle of a page (e.g. 049, 059, 081, 125). I did not count those as faults.

## 1. Verdict

The Story screen at a place (painted scene with a drop-cap title, two-by-two picture cards, one glowing first choice) is a real, good-looking storybook page. It suits Tolkien: night palette, gold, EB Garamond, quiet ornament. But the app keeps that look on only a few screens. As soon as play moves into a system (Build, the Council set-up, the long task's "All the numbers", Spend points, the Fellowship Phase wizard, the Journal), it turns back into a dense dark form: red caps labels, segmented bars, raw notation and three or four button styles on one screen. The worst screen is the Journal, whose book is drawn half-scrolled, with every page cut off on both sides. The tablet gets almost no design of its own. It is the phone layout made wider, with large empty areas (001, 037, 124, 149) and none of the two-pane layouts the app claims. And the art sometimes lies about the place: Bree is drawn as the same hobbit cottage as Hobbiton, Michel Delving as a Moria hall, and the road from Hobbiton to Bree has a line of mountains along it. Fix the Journal and the art choices first. Then bring the form-like screens into the storybook kit.

## 2. Findings, worst first

### 2.1 The Journal book is drawn half-scrolled, so both pages are cut off
- Steps: 125, 126 (phone and tablet).
- Severity: Blocks play (you cannot read your own story here).
- What is wrong: the book shows the right half of one page and the left half of the next. Words are cut at both edges ("n (about", "ns", "ook honey-mead…", "The road to B", "You leave Hobbiton for Bre…"). "Page 1 of 13" is shown over a page that starts mid-word. On a tablet the two-page spread does no better. The auto lines ("NOTE You make good time: 4 str…") are also cut at the right. This is the one place where the player's own writing should look its best, and it is the most broken screen in the record.
- Smallest fix: snap the scroller to a whole page when it is shown and after each page turn (set scrollLeft to page index × page width, after layout). Make each page exactly the track's width. Let auto lines wrap instead of clipping.

### 2.2 The scene art contradicts the place
- Steps: 061, 066–078 (Bree), 138–143 (Michel Delving), 049–059 and 094–109 (the road).
- Severity: Confuses.
- What is wrong:
  - Bree is drawn with the same cottage, tree and hill as Hobbiton (041 vs 061). Arriving somewhere new does not look new, and Bree, a town of Men with a great inn, is drawn as a hobbit house.
  - Michel Delving, a Shire town, is drawn as a dark pillared hall with a hanging lantern (138, 140). That is the Moria picture, probably chosen because of the word "Delving".
  - The route strip between Hobbiton and Bree is studded with grey mountain triangles (049, 054). There are no mountains on that road; a Tolkien reader will notice.
  - The road scene is the same daylight pine forest for both legs and every day.
- Smallest fix: key scene art on the map's land type and a short list of named places, not on words in the name. Add a "town" scene with several roofs and an inn sign for Bree and Michel Delving. Draw the road strip's terrain marks from the map's hexes (plain dots or grass tufts for Border lands, peaks only where the route crosses hills).

### 2.3 The tablet is a stretched phone
- Steps: 001-tablet, 037-tablet, 041-tablet, 061-tablet, 124-tablet, 149-tablet, 049-tablet.
- Severity: Annoys.
- What is wrong:
  - First run (001-tablet): the five hero cards sit left-aligned (they end at about x 650 of 820), while the banner above is full width. It looks unfinished.
  - The hero sheet (037, 124 tablet) shows one page in the top third. Below it the screen is empty, though the Skills, Arms and Traits pages could sit beside it.
  - The Story screen (041, 061 tablet) is one long column. There is no scene-left / choices-right layout.
  - The road map on a tablet (049) is blown up to about 250 px tall with a few triangles in it.
  - The end screen (149) is a small card on an empty page.
- Smallest fix: centre the hero card row. At ≥ 768 px, show the hero pages as two columns, and put the Story screen in two panes: scene and story on the left, choices on the right. Cap the route strip's height.

### 2.4 Screens inside a scene drop the storybook look and turn into forms
- Steps: 066 (Council set-up), 081 (long task "All the numbers"), 012 (Previous Experience), 117 (Spend points), 115–120 (Fellowship wizard), 004–009 (Build).
- Severity: Confuses.
- What is wrong:
  - The painted scene disappears in a council, a long task and a fight (067, 081, 099). You are "at Bree", but the screen no longer shows Bree.
  - The forms use their own type: red all-caps labels ("RESISTANCE", "AUDIENCE ATTITUDE", "STRENGTH SKILLS", "ROLEPLAY BONUS — APPLIES TO YOUR NEXT ROLL"), segmented bars, and dense grey notes.
  - On 081 the drawn board (candles, tally, skill cards) and a form card with the same candles and tallies are stacked one above the other. The page shows the same state twice.
  - The Build culture preview prints formulas ("End: Str+18 · Hope: Hrt+10 · Parry: Wits+12") beside a crest box whose picture area is empty except for a grey figure (004, 009).
- Smallest fix:
  - Keep a short strip of the current scene above every board, as the Fellowship Phase already does.
  - Use the small-caps gold label style from the hero sheet ("PATRON", "SAFE HAVEN") for every form label, instead of red caps.
  - When "All the numbers" is open, hide the drawn board's duplicate candles and tally.
  - Replace the formula line in the culture preview with the three resulting numbers.

### 2.5 Red means too many things
- Steps: throughout. Examples: 012, 041, 081, 117, 124.
- Severity: Confuses.
- What is wrong: the same red is used for:
  - the main action button;
  - Endurance;
  - failures and danger;
  - Favoured skills in the long task's grid (081, where they read as "selected" or "error");
  - section labels;
  - drop caps;
  - "Not this one";
  - the Edit link;
  - the active step pill.

  Skill pips are salmon on Previous Experience (012), red on Spend points (117) and gold on the boards (067, 081): three colours for one thing. A player cannot learn what red means.
- Smallest fix: keep red for the one main action and for harm (Endurance lost, failure). Make Favoured gold, labels small-caps gold or muted, and pips gold everywhere. Make "Not this one" and Edit muted, not red.

### 2.6 Too many primaries and button styles on one screen
- Steps: 117, 074, 041/061/105, 099, 120.
- Severity: Annoys.
- What is wrong:
  - Spend points shows a red "Raise to 1 · 4 pts" on every affordable row (117).
  - The council's done screen has two red "Back to the story" buttons (074).
  - Milestone banners set a dark box button ("Claim it") beside red text ("Not this one") (041, 061, 105, 146).
  - The fight board mixes a pill inside a sentence ("Change weapon" breaks the line in 099), dark boxes ("Skip my attack", "Flee") and a red text link ("All the numbers").
  - The Fellowship wizard has Back / Next / Close in a dark band that does not line up with the card (114, 115, 120).
- Smallest fix: on each screen, make one action primary and the rest the same secondary style. In lists, make the raise buttons secondary until a row is chosen. Show the done screen's "Back to the story" once. Put "Change weapon" on its own line below the cue.

### 2.7 The header name, Eye and portrait are hard to read
- Steps: 016–037 (name), 040 onward (Eye), all screens (portrait).
- Severity: Confuses.
- What is wrong:
  - After the hero is named (035–036), the header still reads "Hobbits of the Shire Warden" in grey italic on the hero sheet (037, both sizes). It only shows the name after the Story screen redraws (040). The hero sheet below says "Tolman Brockhouse", so the screen contradicts itself.
  - The Eye is a thin red lens squiggle beside the word "Eye" (040 onward). It reads as a rendering glitch rather than the Eye of Sauron.
  - At 50 px the portrait's Endurance and Hope rings are a few pixels wide, and the Shadow arc cannot be seen.
- Smallest fix: redraw the header when the name changes. Draw the Eye as a proper lidded eye icon, 20 px or more, with the number beside it. Make the portrait rings 4 px thick in the header.

### 2.8 Broken or cramped text layout in small places
- Steps: 124 (phone), 009, 049-tablet, 066, 125, 099, 115.
- Severity: Polish.
- What is wrong:
  - On the hero sheet, once Shadow is shown, "Edit" wraps one letter per line ("E / d / i / t", 124).
  - The attribute set picker wraps its last digit alone ("Set 1: Str 3 · Hrt 6 · Wit / 5", 009).
  - "0 of 8 stretches" nearly touches the story line on a tablet (049-tablet).
  - Placeholders are cut off ("e.g. Ask for safe passag…" in 066; "supplies…" in 027).
  - The Journal's lined writing box puts the placeholder over the ruled lines, and the feather icon overlaps the words (125).
  - The story-log boxes cut a line in half at their top edge (066, 067, 099, 101).
  - The one-line drop cap "Y" leaves a hole beside the paragraph (114, 115).
- Smallest fix: keep Edit on one line (white-space: nowrap, or move it under the name). Give the picker a two-line label. Snap the log box's scroll to whole lines, or fade its top edge. Use a drop cap only when the paragraph has three lines or more.

### 2.9 The help cards all look like unfinished drop zones
- Steps: 041, 049, 051, 059, 061, 099, 105, 146.
- Severity: Polish.
- What is wrong: lessons, milestones and the Eye offer all use a grey box with a dashed gold border, and two or three of them often stack under the cards. Dashed borders read as "drag something here" or a placeholder, not as parchment. Because all three look alike, a milestone looks no more important than a lesson.
- Smallest fix: draw the milestone as a small sealed scroll or ribbon with a solid border, and the lesson as a quiet margin note with no border. Show at most one of them under the choices at a time.

### 2.10 Big moments get no picture
- Steps: 078/089 (Oracle answer), 148–149 (the end), 038 (story not started), 054 (roll results).
- Severity: Polish.
- What is wrong:
  - On the Story screen, an Oracle answer is a plain line: "The answer is NO." The wax seal and slip exist only in the Oracle tool.
  - The end of the saga is first a dialog, then a plain form card on an empty page (148, 149). There is no scene, no closing illumination, and nothing to mark the moment.
  - The "story hasn't started" screen is a card above a black void (038).
  - Roll results are a tiny green pill ("Explore 17 /13"). Phone players get the drawn dice only for a moment.
- Smallest fix: show the Oracle's wax seal inline in the story beat. Give the end screen the haven's night painting with the last line set as an illuminated quote. Reuse the first-run dusk painting on the not-started screen. Make the result pill one size larger, with the outcome word in it.

### 2.11 The Fellowship Phase shows its steps twice and its title three times
- Steps: 114–121.
- Severity: Polish.
- What is wrong: the board has four step tiles (1 Kind · 2 Rest · 3 Grow · 4 Spend the time), and none of them is marked as current. Under it, the wizard has its own four pills on a dashed path, named differently (Type · Rest · Improve · Undertake). "The Fellowship Phase" appears on the scene, as the wizard title, and as the log heading. On a tablet the scene is cropped so the roof is cut off by the tiles (114-tablet).
- Smallest fix: keep one row of steps, the board's tiles, and highlight the current one. Drop the wizard's title and pills. Use one set of step names.

## 3. Keep

1. The Story screen at a place: painted scene with a drop-cap title on the picture, 2×2 picture cards, the first choice glowing gold, "Try this first" in small caps (041, 061, 078). This is the app's signature. Make every other screen look like it.
2. The night palette with EB Garamond for titles and story prose, and the player's own journal lines in italic serif with a gold rule (067, 074, 114). It feels like Middle-earth without being kitsch.
3. Drawn state on the boards: candles for time, tally marks against a finish line, the foe token with a notched bar, the shield and mail-coat badges for Parry and Armour (067, 074, 099, 037).
4. Gear as item cards with a drawn icon and plain words ("Damage 3 · Injury 16 · Load 1") (027), and the hero sheet's attribute tiles with glyph, number and TN (037).
5. The first-run hero cards with culture figures in coloured rings and "Good at …" lines (001).

## 4. Doubts to test

1. **Does the Journal book always open between two pages?** Open the Journal on a phone and on a tablet with 5 or more chapters, without scrolling. Then press ‹ Earlier and Later ›, rotate the tablet, and change Text size. After each change, check that one whole page (or two on a tablet) is in view and no words are cut at the edges.
2. **Is there a light band at the bottom of long pages?** 004 and 027 end with a cream strip under the bottom bar. On a real phone, scroll to the very bottom of the Build and Gear tabs (and bounce past the end on iOS) and see whether the parchment-coloured page background shows below the dark body.
