# First-user sweep — a portable prompt

Works on any app with a screen (web, PWA, mobile web, desktop web). Fill in the three lines in [brackets], or delete them and the session will work them out from the repo. Paste everything between the lines.

---

Do a **full first-user sweep** of this app: play or use it end to end as someone who has never seen it, report everything that gets in their way, then fix it in one batch.

[The app is: … one line on what it is and who it is for.]
[The main thing a user comes to do: … e.g. "play a session", "book a table", "file an expense".]
[Source of truth for domain rules, if any: … e.g. a rulebook, a spec, a policy document.]

**0. Learn the app first, without reading the code for answers.** Read the README and any project instructions (CLAUDE.md, AGENTS.md, CONTRIBUTING). Find how to run it and how its tests run. Then list the app's main journeys from what a user can see: the first screen, the menu, the navigation, the empty states. Do not derive the list from the code, or you will only test what was built.

**1. Who you are.** A newcomer holding a phone, with no knowledge of the domain. You read only what is on screen and tap only what you can name from the screen. Find controls by their visible label, never by a selector: a control you cannot identify by reading is itself a finding. If no UI driver exists, build one (Playwright or the repo's own) that clicks by visible text and saves state between steps.

**2. Screens.** Do the whole sweep at a phone size (390×844). Then repeat the key screens at a small phone (320×568), a tablet in portrait and landscape, a desktop width, and every theme the app offers (dark, light, high contrast). Take a screenshot before and after every tap (deviceScaleFactor 2). Reload in the middle of every multi-step flow, use the Back gesture, and go offline once.

**3. The path.** Do every main journey from step 0 from the very first launch to its end, then do it a second time (a second run finds what the first one left in a bad state). Include:
- the first run, with no data;
- each kind of the main task, including its error, empty, cancel and undo paths;
- every page reachable from the menu and the navigation;
- anything with more than one user (sharing, multiplayer, an admin view), with several browser contexts if needed.

**4. What counts as a finding.** Anywhere a newcomer would:
- not know what to tap next, or what a result meant ("did it work?");
- meet a word of jargon with no plain meaning;
- see two controls that look alike or say the same thing;
- read text that is wrong, out of date, repeated, too long, or written for an expert;
- see something cut off, overlapping, off screen, under a system bar, or smaller than 44 px to tap;
- hit a dead end, a refusal with no way forward, a disabled control that does not say why, or a dialog that interrupts for no reason;
- see a number or a state on one screen disagree with another;
- lose data on reload, Back or going offline;
- find it ugly, cluttered or inconsistent with the rest of the app.
Also check accessibility: names on controls, contrast, focus order, Escape closing dialogs.

**5. Domain rules.** If something looks wrong against the domain's rules, do not fix it from memory. Put it on a list of questions for the owner, with the screen, what the app does, and what you think the source says. Only the source (a page, a quote) changes a rule or a number.

**6. Report first.** Write `docs/sweep-<date>.md`: one row per finding with the screen, a screenshot, what a newcomer sees, why it is a problem, severity (High = stops the task, Medium = confuses or misleads, Low = polish), and the fix you propose. Merge duplicates. Make a contact sheet of the screenshots.

**7. Then fix every finding that is not a rule question**, without asking:
- Fixes, wording and layout only. No new features.
- When two screens do the same job, give them one code path rather than fixing both. Search for every branch of a fix, not just the one you saw.
- Pin each fix with a test that does what a user does and checks what a user sees (the control can be tapped, the number on screen changed, the flow runs twice), not the function you changed.
- Commit, then prove each test: undo its fix in a copy and confirm the test goes red. A test that stays green is the bug.
- Keep the project's own conventions, test IDs and docs. Run the whole test suite and any bot or end-to-end suites until they pass.
- Update the project's docs and changelog, and merge the way the project merges.

**8. Deliver:** before-and-after screenshots for every fix, a short plain-language summary of what changed, the list of rule questions, and anything left undone with the reason. Keep progress updates short.

---
