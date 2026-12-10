# First-player sweep — the prompt

Paste everything between the lines into a new session in this repo.

---

Do a **full first-player sweep** of the TOR2E tracker, then fix what it finds in one batch.

**Who you are while sweeping.** Someone who has never played The One Ring or any tabletop RPG, holding a phone. You read only what is on screen. You tap only what you can name from the screen (GOTCHA 17: find controls by visible label, never by selector).

**Screens and sizes.** Play the whole path at **390×844** (phone, Night theme). Then repeat the key screens at **320×568** (small phone), **820×1180** and **1180×820** (tablet), and once in the **Day** and **High contrast** themes. Take a screenshot (deviceScaleFactor 2) of every screen before and after every tap. Reload the page once in the middle of a journey and once in the middle of a fight.

**The path, in order:**
1. First launch: choose a hero, "How will you play?" (On my own), begin the saga.
2. At home: hear the news, ask a yes/no question, rest.
3. Set out three times: a full journey (with the road and rough-ground questions), a one-roll road, and a safe road with no rolls. On the full journey, meet a journey event, a Noteworthy Encounter and a perilous area.
4. Arrive: look around, try something, win someone over (a council), a long task.
5. A fight on the battle board: be hit, knocked back, Wounded, dropped to 0 Endurance, and come round. Spend ✦ on special damage.
6. The road home (the way you came, and another way), then a Fellowship Phase, then the next adventure.
7. The Hero pages, the Journal book, the Menu and every Tool. Claim and dismiss a milestone, and take a Fortune offer.
8. Moria: start it, gather the Band, plan the mission, a chamber, an orc-band, a Battle.
9. Table play through `tests/fakefb.js`: a Loremaster console and two player phones (join, roll call, hand-out, journey, fight, Fellowship Phase).

**What counts as a finding.** Anything where a first-time player would:
- not know what to tap next, or what a result meant ("did it work?");
- meet a game word with no plain meaning;
- see two controls that look alike or say the same thing;
- see text that is wrong, out of date, repeated, rules jargon, or too long;
- see something cut off, overlapping, off screen, under the status bar or bottom bar, or smaller than 44 px to tap;
- hit a dead end, a refusal with no way forward, or a "Got it" dialog that interrupts play;
- see a number on one screen disagree with another (portrait, sheet, map, journal);
- find it ugly, cluttered, or inconsistent with the rest of the app.

Also note anything that looks unfaithful to the TOR2E rules, but **never change a rule or a number from memory** (GOTCHA 2). Put those on a list of rule questions for the owner instead.

**Report first.** Write `docs/sweep-<date>.md`: one row per finding (screen, screenshot, what a newcomer sees, why it is a problem, severity, the fix you propose). Merge duplicates. Publish the screenshots as a contact sheet.

**Then fix every finding that is not a rule question**, without asking, following CLAUDE.md:
- No new features. Fixes, wording and layout only.
- When two surfaces do the same job, give them one code path (GOTCHA 24). Find every branch of a fix (GOTCHA 23).
- Pin each fix with a check that asserts what the player sees (GOTCHA 20). Commit, then revert-probe each fix in a copy and confirm its check goes red (GOTCHA 22, 51).
- Keep `data-bot` tags. If a button the UX bots tap changes its words, update `bots/adapters/tor2e/ux.js`.
- `npm test` green, `npm run bots:quick` clean, UX bots run on 4 personas.
- Bump `CACHE_VERSION`, copy the HTML shell to `index.html`, update the CLAUDE.md dashboard, merge to `main`.

**Deliver:** before-and-after screenshots for every fix, a short plain-English summary, and the list of rule questions. Report progress only as percentages.

---
