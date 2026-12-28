# Checklist run — 2026-12-28 (SW v249)

The game-neutral checklist (`docs/game-app-test-checklist.md`) run against this app. The run itself changed nothing.

**Fixed the same day (v250), on the owner's *fix all*:** failures 1–5, each pinned by a links check and proven by breaking its fix (see **Fixes** at the end). Failure 6 needs no code change: it is fixed by hosting on a server that compresses files.

**How it was checked:**
- **The whole harness** (957 checks, all green), **play bots** (3/3 clean) and **two beginner readers** (0 stuck), all run today.
- **A browser probe** in solo, solo at 320 px and Moria, covering:
  - every tab scanned for `[object`, `undefined`, `NaN`, `null` and HTML entities;
  - primary buttons per screen;
  - duplicate labels;
  - disabled buttons;
  - sideways scroll;
  - text boxes under 16 px in phone emulation, including every overlay;
  - what Escape presses on each overlay;
  - switching hero by four routes;
  - reloading at seven pending moments.
- **Code searches** for TN formulas, reads of the condition switches, disabled controls, unit words and the service-worker strategy.

**Translate to your game:** this is the TOR2E app itself, so the table is the identity.

## What failed, ranked

| # | Test | What was found | Where | Test that would catch it | Rank |
|---|---|---|---|---|---|
| 1 | A4, E2, E3 | **The Battle's "Get in Position" roll is the hero's own roll, but it ignores automatic Weary, never asks about Hope, and is not in the roll history.** Run 7 fixed exactly this for Leader Focus (`_leaderRoll`). The twin roll at the start of the same Battle was missed. | `src/04-render.js:2575` (`bandRoll(... { weary: !!char.weary })`) | A flow test: start a Battle with a hero at Endurance ≤ Load + Fatigue, and check the roll treats them as Weary and appears in the history | 2 · a rule applied wrongly |
| 2 | A5, G4 | **Build step 3's − / + buttons are `disabled` at a limit.** The silent-refusal sweep (2026-08-20) gave `adjPE` explanations for the cap, the free baseline and a rank with no cost; a disabled button can never show them (GOTCHA 21). They are also 28 px, under a finger's size. | `src/05-combat-build.js:3290`, `:3292` | A static check for `disabled` on a control whose handler has a refusal message; the tap-target size check on Build | 3 · confusing |
| 3 | F1 | **The Journey tool says "hex / hexes"; the Story screen says "stretch / stretches"** (S6 changed only the Story screen). The tool's own log mixes them: *"Day 2 · stretch 5"* beside *"Next event: hex 7"* and *"Advanced 3 hexes"*. | `src/04-render.js:2050`, `:2293`, `:2413`, `:2420`; `character-tracker.html:1035–1045` | A vocabulary check: one term per concept across player-visible text | 3 · confusing |
| 4 | A5 | **The Journey tool's "Resolve Event" is disabled until the event's stretch, with no word on why.** The Spend XP rows that can't be bought are disabled, with the reason only in a hover title, which a phone never shows. | `src/04-render.js:2054`; `src/05-combat-build.js:3709` | Same static check as #2 | 4 · polish |
| 5 | F2 (spoken names) | **The Combat tool's Engaged Foes and Foe Parry − / + buttons have no spoken name.** A screen reader hears *"minus"*, *"plus"* four times. | Combat tool, the stance card's counters | An a11y check: every icon-only button has an `aria-label` | 4 · polish |
| 6 | G12 | **First load is 2.36 MB of uncompressed code** (known). A host that compresses (Netlify does) cuts it to about a quarter. | all `src/*.js` | play-bots' slow-network persona | 4 · polish, until hosted |

## Can't tell from here

| Test | Why | What would settle it |
|---|---|---|
| H1 | The table-play nodes (`table`, `calls`, `feed`, `handouts`, `pool`) were redeployed by the owner, but never checked against the live server. The harness's stand-in database ignores rules. | Two real devices at one table (open item 2) |
| K8, G2 (part) | The status-bar fix (S4) and autofill fix (S13) cannot be seen in a headless browser. | One try on an iPhone in home-screen mode |
| A1, K1 | The owner's game was played before today's changes to guided turns, the Fellowship Phase, skill cards and the end card. | A short second game, led by the owner |

## What passed

- **A · Can a session be played at all**
  - A1–A3: the owner's whole game, plus playtests 1–7; Play and the Journey tool share one arrival.
  - A5: no visible disabled control in the solo or Moria scans, apart from #2 and #4.
  - A6, A7: covered by links checks.
- **B · Memory**
  - B1: switching by ready-made, new blank and roster leaves no trace of the last hero. A duplicate keeps the original's lines, which is right for a copy.
  - B2: reload with an owed Reward, a standing foe, a council, a due Bout, a pending Piercing Blow or a Fellowship Phase half done — all came back.
  - B3–B8: covered by existing checks (FP twice, the cloud tombstone, empty heroes).
- **C · Order and timing:** C1–C9 are each pinned by a check added when the bug was fixed (S32, S28, the run-4 Wound order, temporary advantages, the Bout timer, the Fortune latch, the late dialog).
- **D · Guiding:** D1–D9 (guided turns, the first-moment lessons, warnings with their button). The last readers' round had 0 stuck.
- **E · Rules**
  - E1: one TN formula (`attrTN`).
  - E2: every other roll reads `heroIsWeary()` / `heroIsMiserable()`; #1 is the only exception found.
  - E4–E10: covered (Fell abilities asked for, the play bots' referee with 10/10 mutants caught).
- **F · Words**
  - F3: no raw outcome codes anywhere.
  - F4: possessives correct for a quoted name, a name ending in s, an empty name.
  - F6: no `[object`, `undefined`, `NaN`, `null` or entities on any tab in solo or Moria.
  - F7–F10: covered.
- **G · Layout**
  - G1: no sideways scroll on any tab at 320 or 390.
  - G2: no text box under 16 px in phone emulation, including every overlay.
  - G3: at most one primary button on every tab.
  - G5–G11: covered by design, a11y and spillage checks (contrast in four themes, the `[hidden]` rule, overlay stacking, Escape presses only a close, real map taps, network-first code).
- **H · Several devices:** H2–H6 are covered by the `table` spec.
- **J · Content:** J1–J5 (the suggester reads the story, the first-fight warning, reachability with 0 orphans, the summary card).
- **K · Method:** K2–K5 are this project's standing practice; every fix today was revert-probed.

## Notes on the probe itself

- **The tap-target scan first flagged the Oracle and Band jump chips.** They were measured mid page turn (checklist K5, GOTCHA 37); measured after it settles, they are full size.
- **The first Bout reload test set the flag by hand** and reported a failure. Triggering the Bout the way a player does (Shadow reaching max Hope, then reloading) showed it comes back. This is checklist K3 in action: a check that sets state by hand tests the wrong thing.

## Fixes (v250)

1. **Get in Position** now goes through the same roll as Leader Focus (`_leaderRoll`, with a prefix). It asks about Hope, counts automatic Weary, and is saved in the roll history.
2. **Build step 3's − / +** are never `disabled`. They are dimmed with `aria-disabled`, are 40 px, and carry spoken names (*Raise Awe*). A tap at a limit shows the explanation the August sweep wrote.
3. **The Journey tool, the map picker and the table console count stretches.** The glossary entry is now *Stretches* (*one hex of the map, about 20 miles or a day's walk*). "Hex" stays only where it means a cell of the map: correcting a hex, *try a hex nearby*.
4. **Resolve Event** is never disabled. Tapped early, it says *"Not yet. The next event comes at stretch 4; you are at stretch 1. Make a Marching Test to travel on."* Spend XP rows you cannot buy keep their reason on screen, and a tap shows it as a note.
5. **Every lone −, +, ▲, ▼ or × gets a spoken name from the label beside it** (*Raise: Fatigue*, *Move up: …*). `_labelGlyphButtons` (`src/06-tabs-init.js`) runs on every render. The Combat tool's four counters also carry their own names.
