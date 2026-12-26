# Device / visual / accessibility doubts — results

Tester folder: `panel/solo/tests/device/` (screenshots in `shots/`, logs `*.log`, scripts `*.js`). Port 8712. Headless Chromium, deviceScaleFactor 1, viewport screenshots only (one full-page shot taken for doubt 3 as a diagnostic, labelled so).

**How I got a played hero:** first screen → **Play Geira** → **Begin — give me a reason to go** → **On my own** → **Begin the saga** → Hear the news → Set out → Iron Hills → A fair way → Dangerous lands → several Travel on / Something happens / Roll X → We have arrived → Look around → More → Attacked! → Fight it (a Hill-troll) → Flee → Slip away → More → Win someone over → (reload) → Leave this for now → Try something → Search the place → More → Head home → The way we came, in full → travel. That gave **7 journal chapters**. Saved as `state-road.json` (on the road home, "Travel on" showing) and reused by every test. Set-up shortcuts: the harness flag that skips the "Spend Hope?" question (`window._storyHopeOff`) was on, so no Hope dialog appeared before rolls; I did not seed dice.

---

## 1. Is the Journal book clipped?

**Did:** at 390×844, 820×1180 and 1180×820 opened **Journal** from the bottom bar; turned with **‹ Earlier / Later ›**; scrolled the book sideways (mouse wheel, a 30% partial scroll, and a real touch swipe through CDP); typed a line and pressed **Save to the journal**; Menu → Appearance → **Text size** → Large; on phone and portrait tablet also rotated. After each step I measured the book and every page with getBoundingClientRect and checked every text line for crossing the book's left/right edge.

**Saw:**
- **No clipping anywhere.** In every one of ~40 measurements exactly one whole page showed at 390 and 820 (page box = book box, e.g. phone book x54 w286, page x54 w286; tablet book x84 w656), and exactly two whole pages at 1180 (2 × 370 = 740 book). Zero text lines crossed the book's edges. Partial scrolls and swipes snapped to a whole page. Text size Large and rotation kept whole pages. No sideways page overflow (docOverflow 0). Shots: `phone-03-earlier0.png`, `tabP-03-earlier0.png`, `tabL-01-open.png`, `tabL-03-earlier0.png`, `phone-10-large.png`, `phone-j2-rotated.png`.
- **But it is not always the page you wrote on.** Saving always writes into the chapter marked "Writing here" (the last one). If the reader is on any earlier page, the book stays where it is: the line goes to page 7 while page 6 is shown, the box just empties, no toast, nothing announced (`phone-j2-afterSave-viewport.png`, `save-250ms.png`; same at 820 and 1180). At 1180 even with no deliberate turning, the book was on pages 4–5 when the line went to page 7.
- **Wide tablet (1180×820) turning is inconsistent** (`tabL-*.png`, `journal-tabL.log`): showing pages 6+7 the folio says "**Page 4 of 7**" (it counts spreads but says "of 7"); one **‹ Earlier** jumps from pages 6+7 to 3+4, so **page 5 is skipped** (only reachable with Later or a swipe); the next Earlier lands on 1+2; **Later ›** and swipes move one page, not one spread.

**Verdict: Not a problem** for clipping. **Partly** for "is it the page you wrote on" — no at any size if you had turned back, and the save gives no feedback.

## 2. 375×667 phone: first choice after a Travel roll; Begin the saga with a keyboard

**Did (a):** from the road state, tapped **Travel on**, waited for the roll card to fade (3.4 s), measured the first choice card against the bottom bar (bar top = 605). Ran three times (dice differ).
**Saw:**
- Before rolling, "Travel on" sat fully above the bar (498–602).
- After a failed Travel roll: first card "Something happens" is at **518–636** — only its top 87 px of 118 are above the bar, its label is cut by the bar ("Something" visible, second word under the bar) — `s-travel-3_4s-1.png` of the second script run (log in `small.log`).
- With an Eye on the roll: the Ill-Fortune banner fills the space and its "Roll Ill-Fortune" button is at 622 (under the bar); the choice cards are a full screen lower — `s-travel-3_4s-2.png`.
- When the roll finished the road: choices are hidden behind "Read on · 1 more"; that pill is above the bar but no choice card is.
- The situation line above the map is cut with an ellipsis: "The road has something waiting f…".

**Verdict: Confirmed** — after a Travel roll the first choice card is never wholly above the bottom bar at 375×667.

**Did (b):** fresh hero → Play Geira → On my own → "Begin your saga" sheet; focused the text box; shrank the viewport to 400 and 340 px tall (keyboard stand-in); then typed a long reason.
**Saw:** "**Begin the saga**" stays in view at every height (667: 551–598; 400: 284–331; 340: 224–271) because Begin/Cancel stick to the bottom of the sheet. But they then sit **on top of the focused text box**: at 400 the box is 323–404 with the buttons over it; at 340 the box is 316–397, i.e. almost entirely under the buttons / below the screen. After typing a long reason the text being typed is hidden behind the buttons (`s-saga-400.png`, `s-saga-400-long.png`).
**Verdict: Partly** — the button is reachable, but the box you are typing in is covered. A real iPhone keyboard overlays the page instead of resizing it, so this needs a device check (**can't test the real keyboard here**).

## 3. Light band at the bottom of long pages (Build, Gear)

**Did:** Hero → Gear tab, and Menu → Heroes → Creation steps (Build), scrolled to the end at 390×844 and 820×1180, Night and Day themes, plus a 1600-px-tall window, plus one full-page diagnostic shot.
**Saw:** no light band in any viewport shot (`band-390-gear.png`, `band-390-build.png`, `band-820-*.png`, `band-build-day.png`) nor in the full-page diagnostic (`band-gear-FULLPAGE-diagnostic.png`). The dark body always reaches the bottom (body height = document height; min-height = viewport; 86 px bottom padding). One thing to know: in Night the page *canvas* behind the body is light parchment rgb(243,234,216) while the body is rgb(17,20,27). Anything outside the body — iOS rubber-band overscroll, gaps around the iOS keyboard or toolbars — would show as a light band. The only place I saw it was Chromium's 5-px scrollbar gutter at an artificial 195-px width.
**Verdict: Not a problem** in this browser; **can't test** iPhone overscroll/toolbar behaviour, which is the likely source if someone saw it on a device.

## 4. Text size

**Did:** measured computed font sizes at Text size Small / Normal / Large (`textsize.log`, `ts-*.png`).
**Saw:**
| | Normal | Large |
|---|---|---|
| Body text | 15 px | 17 px (≈113%) |
| Bottom-bar labels (Story/Hero/Journal) | 11 px | **11 px** |
| Hero card "Good at …" (first screen) | 11 px | **11 px** |
| Sheet stat labels Parry / Armour / Valour / Wisdom / Fellowship rating | 11 px | **11 px** |
| Endurance / Hope labels | 10.8 px | 12.5 px |
| Strength / Heart / Wits | 15 px | 17 px |

The largest in-app setting is about 113%; the smallest labels don't grow at all. **200% is not reachable anywhere in the app.** Pinch-zoom is blocked: every element has `touch-action: pan-x pan-y` (the viewport meta itself allows zoom). Desktop browser zoom does work: at the equivalent of 200% (195 css px wide) Story, Hero and Journal reflow with no sideways scroll (`ts-200pct-*.png`). At Large, the hero card's **Edit** button wraps into a vertical "E / d / it" (`ts-hero-Large.png`).
**Verdict: Confirmed** (small labels fixed at 11 px, ~113% max, no route to 200% on a phone). Real-iPhone pinch / Safari page-zoom: **can't test here**.

## 5. Screen reader / keyboard

**Did:** read the accessibility tree through CDP (`Accessibility.getFullAXTree`) and drove the Journal by keyboard (`a11y.log`, `a11y2.log`).
**Saw:**
- **Focus after "Later ›":** stays on the button ("Later page") — good — and the page number is in an `aria-live="polite"` region, so it is announced. But when Later (or Earlier) reaches the last (first) page the button becomes disabled and **focus drops to the page body**. And the very next **Tab** goes to "Fold this chapter away" in **chapter 1**, and the book **scrolls back to page 1**, so a keyboard user loses their place. The pages to either side are not hidden from assistive tech: a screen reader reads all 7 chapters as one stream, and Tab walks through the off-screen pages.
- **Names that can't be told apart:** on the Journal, "Delete this chapter" ×7, "Rename this chapter" ×7, "Fold this chapter away" ×7, "Write here" ×6, "Edit this line" ×32 — none names its chapter or line. On the Story screen in the fight, 8 identical "Write about this in your journal" buttons.
- **Fellowship Phase undertaking switches:** do have names (e.g. "Gather Rumours Pick up a rumour — about a person…"), each with checked state and disabled for the Yule-only ones. They are announced as **checkbox**, though drawn as switches, and the name runs on into the whole description. Acceptable.
- **The stray "Go":** yes. It is the floating sticky-action button (`#sticky-act`), opacity 0 and pointer-events none, so invisible and not clickable, but it **stays in the accessibility tree and the Tab order with the name "Go"**. It is the last Tab stop on every screen tested (Story, Journal). ("Close the result" also showed in my visibility list, but it is `visibility:hidden` and correctly absent from the tree.)
**Verdict: Confirmed** — focus loss at the ends and the jump back to page 1, duplicate names, a phantom "Go". FP switches: **Not a problem**. VoiceOver itself: **can't test here** (AX tree only).

---

## New problems met on the way (worst first)

1. **Journal save gives no sign it worked and lands on another page** (all sizes). Journal → ‹ Earlier → type → Save: box clears, page unchanged, no toast, nothing announced. `phone-j2-afterSave-viewport.png`.
2. **Wide-tablet Journal skips a chapter and mislabels pages** (1180×820): pages 6+7 read "Page 4 of 7"; ‹ Earlier jumps to 3+4 and never shows 5. `tabL-01-open.png`, `tabL-03-earlier0.png`.
3. **Keyboard focus lost / book jumps to page 1** when Tab enters the book (see 5).
4. **Phantom "Go" Tab stop** at the end of every screen (see 5).
5. **Reload during Council set-up loses the set-up:** More → Win someone over → (reload) → the scene shows only "Welcome back…" and "Leave this for now — back to the story"; the Reasonable/Bold/Outrageous and Begin Council controls are gone. `new-council-after-reload.png`.
6. **Hero card "Edit" breaks into vertical letters** at Text size Large (390 wide). `ts-hero-Large.png`.
7. **Placeholder words cut:** the Journal write box's placeholder runs under the feather icon ("What did your hero se[e]…", `phone-01-open.png`); the Gear tab's Travelling Gear box cuts "supplies…" in half (`band-gear-FULLPAGE-diagnostic.png`); the road situation line ends "…waiting f…".
8. **Two chapters with the same title** "At Iron Hills — afterwards" (one after the fight, one after leaving the council) — the Journal's Jump-to list shows it twice.
9. Minor: at Large text the header "Eye" label touches the menu button's focus ring (`phone-10-large.png`); the Ill-Fortune banner's button sits under the bottom bar on a 375×667 phone.
