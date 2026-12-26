# Newcomer + returning player — test results

Setup: Playwright Chromium, 390×844, deviceScaleFactor 1, app served on port 8714 from my folder (`serve.js`, `daemon.js`, `d3clean.js`). Taps by visible label. The Hope question was left on and answered "Roll without it". Clock jumps were made with an init script that shifts `Date` / `Date.now` (localStorage `__pt_dayoff`). Screenshots are in `shots/`; numbered step files (`shots/NNN.txt/.png`) hold the full screen text.

Hero: Mentha North-Tooks (ready-made) → On my own → Begin the saga.

## Doubt 1 — "Stop for tonight" after arriving home

**Did:** Hear the news → Set out → Bree → Close by → Safe lands. At Bree: Look around → Try something (twice) → Head home → "The way we came — no rolls". Arrived home.

**Saw** (`d1-home-arrived.png`): "Safe again, at your home. The adventure is over." The four cards show only their short names: **Fellowship · Next adventure · End the tale · Yes or no?** The longer lines under each card are not visible on screen (they exist only for screen readers):
- Fellowship: "Take a Fellowship Phase — Rest, recover Hope, spend experience."
- Next adventure: "Begin the next adventure — Back to the haven, with a new reason to leave."
- End the tale: "End the tale here — Your hero has done enough. Close the story — it can be reopened later."
- Yes or no?: "Ask the Oracle…"

Nothing on the visible screen says "stop for tonight". The actual control is hidden in two places:
- Tap the portrait → bottom of the "How is your hero?" sheet: **"End the session — Close for today — a recap waits next time"** (`d1-vitals-sheet-endsession.png`).
- Under the fold: open "Your campaign ›" → "Your saga — Session 1 — Start a session / **End this session** / Bring your saga to a close" (`d1-campaign-box.png`).
- The Menu has no such row. Its only nearby line is "Saved locally on this device." (`d1-menu.png`).

For a non-gamer, "End the tale" is the only visible card that sounds like stopping. **So I tapped it.**
- Dialog "End your saga" (`d1-endtale-dialog.png`): "How does your hero's story end? … they retire… they fall… they pass on… or they simply *stop*, because the tale you wanted to tell is told. Write the last line. (You can reopen the story later if you change your mind.)" "They simply stop" reads like "stopping for now". I wrote "Mentha went to bed. More tomorrow." and tapped Continue.
- Next screen: "The tale is told … Your hero stays in the roster — nothing is deleted — and Menu → Your heroes → New begins the next one". The only button is Got it, with no undo.
- End screen (`d1-end-screen.png`): the big red primary button is **"Start a new hero"**, then "Read the story in your journal" and a quiet link **"Actually, continue it"**. A second "↩ Actually, continue it" sits further down.
- Reloading the next day: the end screen comes back (`d1-ended-nextday.png`).
- "Actually, continue it" asks "↩ Reopen — Continue this saga after all? The ending you wrote stays in your journal." Then "Continue the saga" returns to the home screen with all four cards (`d1-continued.png`). The way back works.

**Verdict: Confirmed.** At the natural stopping point, "End the tale" is the most obvious thing to tap if you want to stop for the night. The real "End the session" is never visible on that screen. After ending, the loudest button is "Start a new hero". Reopening works, and the dialogs say it can be done, but the ending leaves traces:
- The journal keeps a page titled "An ending" with no note that the tale was reopened (`d4-journal-page4.png`).
- The next Welcome back quotes the ending line as "Last time" (see doubt 3).

## Doubt 2 — the Eye chip

**Did:** tapped "Eye" in the header; long-pressed it with a mouse (1 s) and with a CDP touch press (1 s); focused it and pressed `?`; also checked the portrait sheet.

**Saw:**
- **Tap:** jumps to Hero → Character, the hero sheet's "You" page (`d2-eye-tap.png`). There is no Eye card and not one word about the Eye. (The chip's code scrolls to `#eye-of-mordor-card`, which lives in the hidden Edit form, so nothing appears.)
- **Long press:** nothing happens while held (`d2-eye-longpress-mouse.png`). The release then counts as a tap and opens the hero sheet again. This is the same with mouse and touch.
- The chip shows only "Eye" and an eye icon. The number 0/16 is not shown at this level.
- The chip's hover title is "Eye Awareness 0 of 16 (Hunt threshold). Tap to open." A phone never shows hover titles, and the words are jargon anyway.
- The `?` key opens the Rules tool at the top, not on the Eye.
- The portrait sheet ("How is your hero?") has no Eye entry (`d2-vitals-sheet.png`).
- The only plain explanation is in **Menu → Rules → search "Eye"**: "Eye of Mordor — A dread clock. Eye Awareness climbs as you use magic, gather Shadow, and roll badly. When it reaches your region's Hunt threshold, the Enemy notices you and a Revelation Episode strikes — then it resets."

**Verdict: Confirmed.** No screen reached from the chip (tap or long-press) says what the Eye is or what happens when it fills. The explanation exists only if you think to search Rules.

## Doubt 3 — coming back mid-journey without End session

**Did (run A, the Mentha game above):** next adventure → Bree by the map, 8 stretches, Dangerous, road all the way. Travel onward, a Mishap (failed Hunting), Travel onward → **4 of 8, day 5, an event waiting**. Then I closed the page and reopened it with the clock **+1 day**, without End session.

**Did (run B, clean, `d3clean.js`):** fresh browser, Duinhir, Rivendell by the map (16 stretches), Dangerous. Travelled to **8 of 16** with one event let happen, then reopened +1 day.

**Saw:**
- Welcome back appears both times, as one small italic line under the road map.
  - Run B (`d3c-after.png`): "**Welcome back.** Last time: The going is hard and slow: 2 stretches in 2 days. You are on the road to Rivendell." Readable, with no dice pill and no "Roll X". But "last time" is a bookkeeping line about the march, not the story.
  - Run A (`d3-after-reload.png`): "Welcome back. Last time: **Mentha went to bed. More tomorrow.** You are on the road to Bree." It quotes the ending line typed before Adventure 2 began (the most recent words *I* wrote), not what happened on the road (two marches and a failed Mishap). That is stale and misleading.
- **Session seal does NOT count session 2.** The Story screen still shows "1 session", and "Your campaign → Your saga" still says "Session 1". This held even after switching tabs and back. In both runs the saved hero has `saga.sessions = 2`, so the screen is simply not redrawn after Welcome back counts it.
- Road and next event are shown: the road map with the day flag ("4 of 8 stretches · day 5"), "Travel Fatigue so far: 2 — it lands on you when you arrive. **The road has something waiting for…**" (cut off by the fold). The first card is "Something happens", so the next event is clearly the next step. The upcoming event marker on the map is not labelled.

**Verdict: Partly.**
- Welcome back works, and its text is clean of dice and rolls.
- The session seal stays at 1 when it should read 2. Confirmed in both runs.
- "Last time" can quote a stale line: an ending line, after reopening.
- With no words of your own, it quotes a march line rather than an event.

## Doubt 4 — the returning player reads the Journal from the start

**Did:** Journal tab, fresh after a reload.

**Saw:**
- The Journal opens on the **Write** card (box, "Save to the journal", "Scene", auto-capture). The book "Your journal (6 scenes)" starts below it; you must scroll about half a screen to the page (`d4-journal-open.png`).
- The book opens on **Page 6 of 6, "The road to Bree"**, marked "Writing here" (`d4-journal-page6.png`). That page does tell you what you were doing:
  - "You leave Hobbiton for Bree. It is spring."
  - "The going is hard and slow: 2 stretches in 2 days. (Travel roll 10 vs 12 — failure.)"
  - "Mishap — Elusive quarry — track it down. Roll Hunting. +2 Travel Fatigue."
  - "Mishap: your Hunting roll fails. +1 day…"
  - Every line is labelled "NOTE", and rules text ("Roll Hunting.", roll numbers) sits in the story.
- **Taps to page 1:** 1 tap on "‹ Earlier" went straight from page 6 to page 1 (`d4-journal-page1.png`). This is a bug, not a shortcut: see the new problem 1 below. Page by page it would be 5 taps. "Jump to scene…" then the first scene is 2 taps.
- Reading in order, page 4 is "**An ending** — Mentha went to bed. More tomorrow." Page 5 is "Adventure 2 — …". Nothing explains that the tale was reopened, so a returning player would be confused.

**Verdict: Partly.** What happened last time is readable once you scroll down to the book, which opens on the latest page. Reaching page 1 is quick, but only because of a bug. The rules text and "NOTE" labels make it read like a log, not a story.

## New problems met on the way (worst first)

1. **Journal "‹ Earlier" always jumps to page 1.** From page 3, 5 or 6, one real tap (Playwright click and a raw mouse click at the button's position) lands on "Page 1 of 6". Calling `chTurn(-1)` directly goes back one page correctly (5 → 4), so something on the real click resets the book. "Later ›" goes forward one page correctly. Steps: Journal → scroll to the book → "Later ›" ×2 → "‹ Earlier" → Page 1.
2. **Session count on screen stays stale after a new-day return.** The seal and "Session 1" show 1 while `saga.sessions` is 2 (both runs, doubt 3). It also did not count a session when I returned the next day to an ended saga and then tapped "Continue the saga".
3. **The Eye chip leads nowhere.** A tap opens the hero sheet with no Eye card, because the card sits inside the hidden Edit form (doubt 2).
4. **After reopening an ended tale ("Actually, continue it"), Welcome back quotes the ending line** as "Last time" (doubt 3, run A).
5. **Card descriptions are invisible.** On the home/Story cards only the 1–3-word labels show. The explanatory line ("Close the story — it can be reopened later") is screen-reader only, so a sighted newcomer never reads that "End the tale" ends the whole saga until the dialog.
6. **The end screen's primary button is "Start a new hero"**, red and on top. A player who ended by mistake is pushed toward abandoning the hero. "Actually, continue it" is a quiet link.
7. Minor: the "Your campaign" line on the Story screen shows "adventure" without its number in text order (the seal is drawn separately). The situation line "The road has something waiting for…" is cut off on a phone.

Not testable here: a real finger long-press on iPhone (iOS may show a callout or magnifier). I tested mouse and CDP touch holds only.
