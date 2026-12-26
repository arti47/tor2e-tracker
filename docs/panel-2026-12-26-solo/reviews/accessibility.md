# Accessibility review — solo saga (stage 1)

Reviewer role: accessibility (WCAG 2.2, screen readers, low vision, motor and cognitive access).
Sources: the 149-step record (text + phone and tablet screenshots), plus a few checks in a headless browser at 390×844 (accessibility tree, focus, contrast, timing). I did not read the source code.

## 1. Verdict

The story screen is in better shape than most hobby apps. Dialogs are real dialogs, focus is visible, the stance and step controls report their state, the portrait has a spoken label with the numbers, and the Night theme passes contrast on the main surfaces. But two things lock people out. First, two steps of hand-building a hero (Distinctive Features and Useful Items) cannot be reached at all by keyboard, switch, voice control or screen reader: the choices are plain text, not controls. Second, a low-vision player cannot make the text big enough: pinch-zoom is switched off on every element, and the app's own "Large" text size is a small bump that leaves 11 px labels at 11 px. Below that, a lot of meaning lives only in pictures (rings, the Eye, notched bars, faded "disabled" boxes), screen-reader users meet dozens of identical buttons ("Write about this in your journal" ×6, "Delete this chapter" ×13), and the cognitive load is high: a Hope question before almost every roll (16 times in this saga), four questions before each journey, and long rules paragraphs at the worst moments.

## 2. Findings, worst first

### F1. Two build steps cannot be operated except by tapping text
- Steps: 015 (failed), 016, 018 (failed), 019.
- Severity: **Blocks play** (for keyboard, switch, voice-control and screen-reader users building by hand).
- What is wrong: In step 5 (Distinctive Features) and step 6 (Useful Items) the choices are plain text spans. I checked in the browser: the only focusable thing in either card is the "Show or hide" fold button. The words "Keen-eyed", "Merry", "Balm to soothe pain" have no button role, no tab stop and no selected state. A screen reader reads them as one line of prose ("Eager Fair-spoken Faithful Honourable…"). The player's own driver could not find them as controls. These users cannot finish creation by hand. (WCAG 2.1.1 Keyboard, 4.1.2 Name, Role, Value.)
- Smallest fix: render each choice as a `<button aria-pressed>` (or a labelled checkbox), the same pattern step 4 already uses ("Stealth ✓"). Announce "Picked 1 of 2".

### F2. Text cannot be made big enough
- Steps: 001, 037, 041, 124 (every screen); checked live.
- Severity: **Blocks play** for low-vision players.
- What is wrong: every element carries `touch-action: pan-x pan-y`, so pinch-zoom does nothing (the player's phone and my check agree). The only remedy is Menu → Appearance → Text size, which cycles Normal → Small → Large. "Large" enlarges headings and body text a little; the bottom bar labels (Story / Hero / Journal), the hero cards' "Good at…" lines and the hero sheet's stat labels (Endurance, Hope, body, spirit, Parry, Valour, Wisdom) stay at 10.8–11 px. A player who needs 200% has no way to get it. In an installed iPhone app there is no browser text-size menu either. (WCAG 1.4.4 Resize Text.) The Large option is also hidden two levels down, behind a folded "APPEARANCE" group.
- Smallest fix: allow pinch-zoom everywhere except the map (block it only on the map's own surface). Make the text-size setting scale every label (use rem), add an "Extra large" step (about 150–200%), and set a 13 px floor for any label that carries meaning.

### F3. Disabled and unpicked choices are unreadable, and so is the reason
- Steps: 014, 120.
- Severity: **Confuses** (blocks for low vision).
- What is wrong: in 014, once 2 of 2 Calling skills are picked, "Insight" fades to almost black on black. In the screenshot the box looks empty. "Courtesy" is barely visible. Nothing says why ("2 of 2 picked — untick one to change"). In 120 the Yule-only undertakings fade so much that the words "Yule only", which explain why they are off, are themselves unreadable. WCAG exempts disabled controls from contrast, but here the faded text is the only explanation, and a low-vision user cannot tell an empty box from a locked choice.
- Smallest fix: keep disabled text at 4.5:1 or more and mark the state in words ("Insight — limit reached", "Yule only — not this phase"). Show a one-line reason above the group.

### F4. Screen-reader users hear dozens of look-alike or empty controls
- Steps: 099 (6 × "Write about this in your journal"), 125 (13 × "Fold this chapter away", "Rename this chapter", "Delete this chapter", ~40 × "Edit this line"), 120 (undertaking switches scanned as just "checkbox"), 067/080 (skill buttons named "Roll Courtesy"), 001 onward (a stray "Go" button at the end of every page).
- Severity: **Confuses**.
- What is wrong:
  - Repeated names give no clue which beat, chapter or line they act on. A blind player cannot safely use Delete in the journal.
  - The record's scan found no name on the seven Fellowship Phase undertaking switches. If that holds, a screen-reader user hears "checkbox, not checked" seven times and cannot choose.
  - Skill cards on the council and long-task boards show rating pips (◆◆◇◇◇◇), but the aria-label "Roll Courtesy" replaces them, so the rating is never spoken. The target number is shown to nobody.
  - "Go" sits outside the main content on every screen with no purpose. The player noticed it on step 001 too.
- Smallest fix: put the context in each name ("Write about: You make good time", "Delete chapter: The road to Bree", "Roll Courtesy, rating 2, need 13"). Label each undertaking switch with its title. Hide or name the "Go" button.

### F5. The hero's state lives in pictures on the story screen
- Steps: 041, 051, 059, 061, 099, 111, 124.
- Severity: **Confuses**.
- What is wrong:
  - Endurance, Hope and Shadow appear on the story screen only as rings around the portrait. Shadow is "the dark part of the gold ring" (the lesson in 059 says so), a thin colour change that colour-blind and low-vision players will miss. Screen readers do get the numbers from the portrait's label, which is good. Sighted low-vision users get no numbers until they open Hero.
  - Fatigue reached 10 by step 111 and appears in neither the picture nor the spoken label. The player could not tell if they were Weary (086, 111).
  - The Eye chip shows only the word "Eye". The count is hidden, and it rose from 0 to 1 to 2 with no message (059, 061), then fell to 0 in the Fellowship Phase, also silently (121).
  - Foe Endurance on the battle board is a notched bar with no number on screen (099). The spoken label has it.
  - (WCAG 1.4.1 Use of Colour; 1.3.3 Sensory Characteristics.)
- Smallest fix: print small numbers beside the portrait (End 23/23 · Hope 14/16 · Shadow 1 · Fatigue 10). Add Fatigue and conditions to the portrait label. When the Eye moves, say so in the story ("The Eye stirs: 2 of 16"). Put the number on foe bars.

### F6. Sighted players get less than screen-reader players on the choice cards
- Steps: 041, 049, 051, 059.
- Severity: **Confuses** (cognitive).
- What is wrong: each choice card shows one to three words ("Rest", "Camp", "Yes or no?") and an icon. The useful sentence ("Sleep the night: your Endurance comes back. Hope and Fatigue stay.") exists only in the hidden text read by screen readers. A first-time or cognitively impaired sighted player has to guess what "Camp" costs. Icons alone (ear, flame, sparkle) carry little meaning.
- Smallest fix: show the one-line description under the label, at least during the first adventure and always when Text size is Large.

### F7. Too many decisions, with too little information, at every roll
- Steps: 045–048, 050, 053, 055, 060, 068, 082, 084, 096, 100, 103, 115.
- Severity: **Annoys** (Confuses for cognitive access).
- What is wrong:
  - The Hope question opened 16 times in one saga. It never says how many dice you roll without Hope or what number you need, so the choice cannot be judged (050). One sentence ends in a stray question mark ("…because a Strider on the road is Inspired?"). The red primary button is the one that spends the scarce resource.
  - Four separate dialogs come before every journey (where, how far, what kind of road, is there a road).
  - Long rules paragraphs land at the moment of action. The wolf's fell abilities are one dense block in the middle of the fight (099). The Fellowship outcome choices read "Gained Dark Lord's attention (−3 Shadow)" (115), which the player took as a reward.
  - Each extra modal costs motor-impaired and switch users several actions.
- Smallest fix: the Hope question says "Without Hope: 1 big die + 2 dice, need 12" and gets a setting (always ask / only when you could fail / never ask). Put the road questions on one screen with sensible defaults. Fold fell abilities under "What this foe can do".

### F8. Reading order is noisy and results are announced twice
- Steps: every screen (001, 041, 051, 099, 125).
- Severity: **Annoys**.
- What is wrong:
  - Every screen begins with the same hidden h1 "The One Ring — your hero's story" and h2 "The story, your hero and your journal". Then comes the header button "Tolman Brockhouse — your hero, look at the sheet". The player thought that phrase was a stuck note all game (132).
  - Card headings get names like "4 · Favoured Skills Show or hide: 4 · Favoured Skills i ⌄" (stray "i ⌄").
  - A roll result is announced by the roll card (a polite status) and again by the story beat (also polite live), so the screen reader says it twice.
  - The Chronicle is still called "your Chronicle" in one recap (131) and "Journal" everywhere else.
- Smallest fix: give each place a real, distinct h1 ("Story — At Bree"). Drop the "look at the sheet" suffix from the name or move it to a hint. Keep one live announcement per result. Strip glyphs from heading names.

### F9. The roll card vanishes on its own
- Steps: every roll (e.g. 051, 054, 059); measured live.
- Severity: **Annoys**.
- What is wrong: the card with the big dice disappears after about 1.8 seconds unless tapped. The result does stay in the story as a pill ("Travel 13 /12"), so no information is lost, but the dice faces (the Feat die number, the Eye or Rune, each Success die) are shown only on that card. Slow readers and low-vision users cannot read them in time. (WCAG 2.2.1 Timing Adjustable — borderline, because the result persists elsewhere.)
- Smallest fix: keep the card until tapped (or until the next action), or put the dice faces in the story pill's text.

### F10. Sound is on by default, with an ambient wind loop
- Steps: whole saga (the record has no sound, but Menu → Appearance shows "Sound effects On").
- Severity: **Annoys**.
- What is wrong: background audio competes with screen-reader speech, and it distracts players with attention or sensory difficulties. The off switch is two levels deep. (WCAG 1.4.2 Audio Control is met only if the control is easy to find.)
- Smallest fix: off by default, or ask once at first launch. Add a mute button on the story screen.

### F11. Selection state is shown by colour and a tick only
- Steps: 014, 030–031, 066, 079.
- Severity: **Polish**.
- What is wrong: picked options get a lighter box and a "✓". After applying Keen, nothing in words says Keen is chosen (031). Segmented choices in council and long-task set-up rely on fill colour.
- Smallest fix: add a word ("Chosen") or a summary line ("Reward: Keen, on Short Sword"). Expose `aria-pressed` on every toggle-style button.

### F12. Day and High-contrast themes keep the gold small-caps labels
- Steps: not in the record (checked live).
- Severity: **Polish**.
- What is wrong: in Day, "Try this first", "Where you are" and similar gold small-caps labels measure about 3.2:1 at 15 px (needs 4.5:1). The High contrast theme still uses the painted scene, gold labels, a red drop cap and pale icons on pale circles, so it is not really high contrast.
- Smallest fix: in Day and High contrast, darken the label colour to 4.5:1. In High contrast, drop the scene painting and decorative colour.

### F13. Build step dots are pictures to sighted users, and a reload loses the step
- Steps: 016.
- Severity: **Polish**.
- What is wrong: screen readers hear "Step 5: Distinctive Features, tab" (good). Sighted users see nine small icons with no words. A reload drops them back to step 1.
- Smallest fix: show the step name under the current dot (the tablet already names them all), and remember the step.

## 3. Keep

1. **Real dialogs with visible focus.** Every modal I met has a dialog role and a name, the buttons have words, and the keyboard focus ring is a clear 2 px gold outline.
2. **Controls that report their state.** Stances are a group with "pressed"; the build steps are tabs with "selected"; the portrait says "Endurance 23 of 23, Hope 14 of 16, Shadow 1"; foe bars say "Endurance 9 of 12".
3. **Results told as a sentence.** "Despair: your Explore roll fails. +1 Shadow." is in a live region and stays on screen. Nothing on the story screen times out a decision.
4. **Plain-word glosses inline.** "Hope (your spirit, spent for an extra die)", "the Oracle (dice that answer questions about the world)", "TN, the target number". This is exactly right for cognitive access.
5. **Night theme contrast and touch targets.** The main story surfaces pass 4.5:1, the choice cards are large, and a reduced-motion rule exists.

## 4. Doubts to test

1. **Zoom and text size on a real iPhone.** Install the app to the home screen. Try a two-finger pinch on the Story, Hero and Journal screens. Then set iOS Settings → Display → Text Size to the largest, and Menu → Text size → Large. Does any route reach about 200% for the bottom-bar labels and hero stat labels, without content spilling sideways?
2. **The Journal book with a screen reader and at 390 px.** Open Journal and turn to page 2 with "Later ›". Screenshot 125 shows the page text cut off at both edges ("The road to B…", "You leave Hobbiton for Bre…"). Check whether a whole page is ever in view at phone width. With VoiceOver, check whether turning the page moves focus to the new page's text, and whether each "Delete this chapter" can be told apart.
