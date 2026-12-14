/* tor2e UI checks for `npx play-bots ui` — every main screen, each opened through the screen.
   setup() makes one solo hero (a ready-made card, "On my own", the saga begun); its saved data is
   loaded before every screen except the first run. Dice are set before a roll so the result is
   the same picture every time. */
const RB = require("./rulebook");

async function answer(u, prefer, max = 8) {
  for (let k = 0; k < max; k++) {
    await u.wait(150);
    const btns = await u.all("modal-btn");
    if (!btns.length) { if (k) break; continue; }
    const b = (prefer && btns.find((x) => prefer.test(x.label))) || btns.find((x) => !x.cancel) || btns[0];
    await u.tap("modal-btn", { where: { label: b.label } });
  }
}
// Read on through every beat that waits, and close a roll card left on screen.
async function readOn(u) {
  for (let k = 0; k < 20 && (await u.has("beat-next")); k++) { await u.tap("beat-next"); await u.wait(60); }
  await u.eval(() => { const m = document.getElementById("roll-moment"); if (m && m.classList.contains("show")) m.click(); });
  await u.wait(200);
}
const DAY = "(() => { try { localStorage.setItem('tor2e-theme', 'day'); } catch (_) {} })();";
const HC = "(() => { try { localStorage.setItem('tor2e-theme', 'hc'); } catch (_) {} })();";
const group = async (u, g) => { await u.tap("nav", { where: { group: g } }); await u.wait(450); };   // a page turn runs ~340 ms
const tool = async (u, t) => { await u.tap("menu-open"); await u.wait(150); await u.tap("tool-" + t); await u.wait(450); };
const heroPage = async (u, i) => { await group(u, "hero"); await u.tap(`hero-dot-${i}`); await u.wait(500); };

module.exports = {
  format: "jpeg",
  // The app picks its own theme (Night by default, Day, High contrast in the menu) and ignores the
  // phone's light/dark setting, so the pictures are taken in the app's three themes.
  themes: { night: { colorScheme: "dark" }, day: { colorScheme: "light", init: DAY }, hc: { colorScheme: "dark", init: HC } },
  async setup(u) {
    await u.waitFor("first-hero", null, 4000);
    await u.tap("first-hero", { where: { i: "0" } });
    await answer(u, /On my own/);
    await readOn(u);
    // "How to play" is read once; the screens show the story as a returning player sees it.
    await u.eval(() => { const b = document.querySelector('.teach-card[data-teach="play"] button, .teach-card button'); if (b) b.click(); });
    await u.wait(200);
  },
  // Story text and the roll cards move a little with the clock; the rest is drawn from fixed seeds.
  mask: [".toast-wrap", ".toast"],
  screens: [
    { name: "First run", storage: false, async open(u) { await u.waitFor("first-hero", null, 4000); } },
    { name: "Story · at home", async open(u) { await group(u, "play"); await readOn(u); } },
    { name: "Story · a roll, before", async open(u) { await group(u, "play"); await readOn(u); await u.tap("roll-a-skill"); await u.wait(600); } },
    { name: "Story · a roll, after", async open(u) {
      await group(u, "play"); await readOn(u);
      await u.tap("roll-a-skill"); await u.wait(500);
      await u.dice([[12, 9], [6, 6], [6, 4], [6, 3], [6, 2], [6, 1]]);
      await u.tap("peek-awareness");
      await answer(u, /^Roll$/);   // the Hope question: Roll keeps it ("Not now" would cancel the roll)
      await u.wait(3000); await readOn(u);
      await u.eval(() => { const b = document.querySelector("#play-body .story-beat") || document.querySelector("#play-body .play-feed"); if (b) b.scrollIntoView({ block: "start" }); window.scrollBy(0, -90); });
    } },
    { name: "Story · a fight", async open(u) {
      await tool(u, "combat");
      await u.tap("add-adversary"); await u.waitFor("foe-fight", null, 2000);
      await u.tap("foe-fight"); await answer(u); await u.wait(300);
      await group(u, "play"); await readOn(u); await u.eval(() => window.scrollTo(0, 0));
    } },
    { name: "Hero · You", async open(u) { await heroPage(u, 0); } },
    { name: "Hero · Skills", async open(u) { await heroPage(u, 1); } },
    { name: "Hero · Arms", async open(u) { await heroPage(u, 2); } },
    { name: "Hero · Traits", async open(u) { await heroPage(u, 3); } },
    { name: "Journal", async open(u) { await group(u, "journal"); } },
    { name: "Dice · before a roll", async open(u) { await tool(u, "dice"); } },
    { name: "Dice · after a roll", async open(u) {
      await tool(u, "dice");
      await u.dice([[12, 9], [6, 6], [6, 3]]);
      await u.tap("dice-n-2"); await u.tap("roll-dice"); await u.wait(600);
    } },
    { name: "Rules", async open(u) { await tool(u, "reference"); } },
    { name: "Menu", async open(u) { await u.tap("menu-open"); await u.wait(300); } },
  ],
  screenMap: {
    ...Object.fromEntries([0, 1, 2, 3].map((i) => [`hero-dot-${i}`, { css: `#hero-sheet .hp-dot:nth-child(${i + 1})` }])),
    "tool-reference": { css: '.tool-tile[data-tool="reference"]' },
    "tool-combat": { css: '.tool-tile[data-tool="combat"]' },
    "roll-a-skill": { css: ".play-rollany button[onclick=\"openPeek('hero','skills')\"]" },
    "peek-awareness": { css: "#peek-overlay button[onclick=\"peekRoll('Awareness')\"]" },
    "add-adversary": { css: "#panel-combat button[onclick=\"openBestiary()\"]" },
  },
  accept: [
    // Looked at (2026-12-13): the "Great Success" off the edge is the result heading kept only for
    // screen readers (clipped to 1px); the result's buttons "under" the bottom bar are scrolled inside
    // the drawer, which ends above the bar — nothing a player sees overlaps.
    { kind: "offscreen", screen: "Dice · after a roll", why: "a heading kept only for screen readers" },
    { kind: "overlap", screen: "Dice · after a roll", why: "buttons scrolled inside the result drawer, which stops above the bottom bar" },
  ],
};
void RB;
