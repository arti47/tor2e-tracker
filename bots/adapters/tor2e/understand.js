/* tor2e understanding checks (npm run bots:understand, npx play-bots understand pack / play).
   Does a person who has never played know what to do on each screen? Every screen below is
   opened the way a player reaches it (by the words on the buttons), from one solo hero made in
   setup(): a ready-made card, "On my own", the saga begun, "How to play" read once.
   `truth` is what a player should understand on that screen; it is used only for marking and is
   never shown to the beginners. No rule is decided here. */
const UI = require("./ui");

// ---- helpers: press by the words a player reads ----
// The top open dialog wins; otherwise the page. A label matches the visible words or the spoken name.
async function press(u, label, o = {}) {
  const ok = await u.eval(([label, exact, last]) => {
    const vis = (e) => e.getClientRects().length && (!e.checkVisibility || e.checkVisibility());
    const dlg = [...document.querySelectorAll(".menu-overlay.show, #peek-overlay.show, #story-sheet-overlay.show")].filter(vis).pop();
    const root = dlg || document;
    const all = [...root.querySelectorAll("button, [role=button], a[href], summary, label")].filter(vis);
    const words = (e) => ((e.innerText || "").trim().split("\n")[0] || "").trim();
    const name = (e) => (e.getAttribute("aria-label") || "").trim();
    const m = (s) => { s = (s || "").replace(/^[^A-Za-z0-9]+/, ""); return s && (s === label || (!exact && s.startsWith(label))); };
    const full = (e) => [name(e).split(" — ").slice(1).join(" — "), (e.getAttribute("title") || "").trim()];
    const hits = all.filter((e) => m(words(e)) || m(name(e)) || full(e).some(m));
    const b = last ? hits.pop() : hits[0];
    if (!b) return false;
    b.scrollIntoView({ block: "center" }); b.click(); return true;
  }, [label, !!o.exact, !!o.last]);
  if (!ok && !o.soft) throw new Error(`No button "${label}" on the screen`);
  await u.wait(o.wait || 350);
  return ok;
}
const sees = (u, label) => u.eval((label) => {
  const vis = (e) => e.getClientRects().length && (!e.checkVisibility || e.checkVisibility());
  return [...document.querySelectorAll("button, [role=button], a[href], summary")].filter(vis)
    .some((e) => { const a = e.getAttribute("aria-label") || ""; return ((e.innerText || "").trim().split("\n")[0] || "").trim().startsWith(label) || a.startsWith(label) || a.split(" — ").slice(1).join(" — ").startsWith(label) || (e.getAttribute("title") || "").startsWith(label); });
}, label);
// The styled question box: type into it.
const typeBox = (u, text) => u.eval((t) => { const f = document.getElementById("styled-modal-input"); if (!f) return false; f.value = t; f.dispatchEvent(new Event("input", { bubbles: true })); return true; }, text);
const modalOpen = (u) => u.eval(() => !!document.querySelector("#styled-modal.show, .menu-overlay.show #styled-modal-input, .menu-overlay.show .modal-btn"));
// Read on through every beat that waits, and close a roll card left on screen.
async function readOn(u) {
  for (let k = 0; k < 25; k++) {
    const more = await u.eval(() => { const b = document.querySelector(".story-beat.waiting"); if (b && b.checkVisibility && b.checkVisibility() && typeof playNextBeat === "function") { playNextBeat(); return true; } return false; });
    if (!more) break; await u.wait(80);
  }
  await u.eval(() => { const m = document.getElementById("roll-moment"); if (m && m.classList.contains("show")) m.click(); });
  await u.wait(250);
}
// Keep Hope if the game asks, decline a Fortune offer, answer any "Got it".
async function settleUp(u) {
  for (let k = 0; k < 6; k++) {
    if (await press(u, "Roll without it", { soft: true, exact: true })) continue;
    if (await press(u, "Got it", { soft: true, exact: true })) continue;
    break;
  }
}
const group = async (u, g) => { await u.tap("nav", { where: { group: g } }); await u.wait(450); };
const tool = async (u, t) => { await u.tap("menu-open"); await u.wait(150); await u.tap("tool-" + t); await u.wait(450); };
const top = (u) => u.eval(() => window.scrollTo(0, 0));
// Scroll so the newest story line (and the choices under it) are in view, as a player does after a roll.
const toStory = (u) => u.eval(() => { const b = document.querySelector("#play-body .story-beat") || document.querySelector("#play-body .play-feed"); if (b) b.scrollIntoView({ block: "start" }); window.scrollBy(0, -90); });
const toChoices = (u) => u.eval(() => { const b = document.querySelector("#play-body .ccards, #play-body .choice-cards, #play-body .ccard"); if (b) b.scrollIntoView({ block: "center" }); });

// On the road to Bree by the story's own questions, then stop at the given question.
async function setOut(u, stopAt) {
  await group(u, "play"); await readOn(u);
  if (await sees(u, "Hear the news")) { await press(u, "Hear the news"); await readOn(u); }
  await press(u, "Set out on the road", { soft: true }) || await press(u, "Set out");
  if (stopAt === "where") return;
  await typeBox(u, "Lake-town"); await press(u, "Continue", { exact: true });
  if (stopAt === "far") return;
  await press(u, "By the map", { soft: true }) || await press(u, "Close by", { soft: true });
  if (stopAt === "kind") return;
  await press(u, "Dangerous lands — the full journey");
  if (stopAt === "road") return;
  await press(u, "No road", { soft: true });
  await readOn(u); await settleUp(u); await readOn(u);
}
// March until the road throws something up (an event card waiting for its roll).
async function toEvent(u) {
  for (let i = 0; i < 12; i++) {
    await readOn(u); await settleUp(u);
    if (await sees(u, "Something happens on the road")) { await press(u, "Something happens on the road"); await readOn(u); return true; }
    const roll = await u.eval(() => { const b = [...document.querySelectorAll("#play-body .ccard")].find((e) => e.checkVisibility() && /^Roll (?!a skill)/.test((e.innerText || "").trim())); return !!b; });
    if (roll) return true;
    if (!(await press(u, "Travel onward", { soft: true }))) return false;
  }
  return false;
}
// Walk the rest of the road and arrive. The road's own events are met on other screens, so here
// the march is taken to its end (no event left waiting) and the player presses "We have arrived".
async function toArrival(u) {
  await u.eval(() => { const j = char.journey; if (j && j.active) { j.currentHex = j.totalHexes; j.nextEventHex = 9999; j.pendingEventRoll = null; j.pendingScene = null; j.pendingChamber = null; j.perilEventsRemaining = 0; saveCharacter(); render(); } });
  await u.wait(300); await readOn(u);
  for (let i = 0; i < 8; i++) {
    await readOn(u); await settleUp(u);
    if (await u.eval(() => !!document.querySelector('#play-body [data-bot-act="playCouncil"]'))) return true;
    if (await press(u, "Not this time", { soft: true })) continue;
    if (await press(u, "We have arrived", { soft: true })) continue;
    return false;
  }
  return false;
}
// A skill roll from "Roll a skill", with the dice set (Feat first, then the Success dice).
async function rollWith(u, dice) {
  await arrive(u);
  await u.tap("roll-a-skill"); await u.wait(500);
  await u.dice(dice);
  await u.eval(() => { const b = document.querySelector("#peek-overlay button[onclick=\"peekRoll('Athletics')\"]"); if (b) b.click(); });
  await u.wait(300);
  await press(u, "Roll without it", { soft: true, exact: true }); await press(u, "Roll", { soft: true, exact: true });
  await u.wait(2900); await readOn(u); await toStory(u);
}
// A fight on the story screen: something attacks, the suggested foe joins.
async function fight(u) {
  await arrive(u);
  await u.eval(() => { if (typeof playFight === "function") playFight(); else openBestiary(); });
  await u.wait(500);
  if (!(await press(u, "Fight it", { soft: true }))) await press(u, "Orc Soldier", { soft: true });
  await settleUp(u); await group(u, "play"); await readOn(u); await top(u);
}

const DAYS = "(() => { try { localStorage.setItem('tor2e-theme', 'night'); } catch (_) {} })();";
void DAYS;
// Every screen tells one story (the marker found the errand changing between screens, a roll asked
// for one skill and shown with another, and the hero home again after the journey): the same
// errand, the same road to Lake-town, and the rolls and fights made after arriving there.
const ERRAND = "Word came that orcs have been seen near Lake-town. Go and find out.";
async function begin(u) {
  await u.eval(() => { try { localStorage.setItem("bots.guided", "1"); } catch (_) {} window._guidedOff = false; });
  await u.waitFor("first-hero", null, 4000); await u.tap("first-hero", { where: { i: "0" } }); await u.wait(500);
  await press(u, "On my own"); await u.wait(500);
  await typeBox(u, ERRAND); await press(u, "Begin the saga"); await readOn(u);
}
async function setup(u) {
  await begin(u);
  await u.eval(() => { const b = document.querySelector('.teach-card[data-teach="start"] button, .teach-card button'); if (b) b.click(); });
  await u.wait(200);
}
async function arrive(u) { await setOut(u); await toArrival(u); await readOn(u); }

module.exports = {
  // All a beginner is told, as a friend would put it.
  hint: "It's an app for playing The Lord of the Rings role-playing game; you can play it alone on your phone.",
  sel: { card: ".card, .ccard, .menu, section", reason: "small, .ccard-sub, .hint", idea: ".place-chip, .np-chip, .gt-chip", remind: ".beat-quote" },
  talk: ["\\bRAW\\b", "Core Rules p\\.?\\s?\\d", "p\\.\\s?\\d{2,3}\\b"],
  // So every kind of result turns up in `play`: an ordinary success, a failure, a great success, the Eye, the Rune.
  dice: [[12, 7], [6, 4], [6, 3], [6, 2], [12, 2], [6, 1], [6, 2], [12, 9], [6, 6], [6, 6], [12, 11], [6, 3], [12, 12], [6, 5]],
  setup,

  screens: [
    // ---- first launch ----
    { name: "First run", storage: false, async open(u) { await u.waitFor("first-hero", null, 4000); },
      truth: "This is the start. Choose one of the ready-made heroes by tapping their card (or make your own hero). Nothing has to be typed. You will play this hero in a story." },
    { name: "How will you play?", storage: false, async open(u) { await u.waitFor("first-hero", null, 4000); await u.tap("first-hero", { where: { i: "0" } }); await u.wait(500); },
      truth: "Choose 'On my own' to play alone, with the app telling the story. Choose 'At a table' only if a friend is running the game for a group. Either can be changed later." },
    { name: "Begin your saga", storage: false, async open(u) { await u.waitFor("first-hero", null, 4000); await u.tap("first-hero", { where: { i: "0" } }); await u.wait(500); await press(u, "On my own"); await u.wait(500); },
      truth: "The box holds the hero's reason to leave home, already filled in. Keep it or write your own, then press 'Begin the saga' to start the story." },
    { name: "Story · first time", storage: false, async open(u) { await begin(u); await top(u); },
      truth: "The story has begun at home. Read the lines, then tap one of the picture cards to choose what the hero does; 'Hear the news' is the suggested first step. The two rings around the portrait are Endurance (outer) and Hope (inner)." },

    // ---- the story at home ----
    { name: "Story · at home", async open(u) { await group(u, "play"); await readOn(u); await top(u); },
      truth: "The hero is safe at home. Tap a card: 'Hear the news' gives three words to imagine what people are saying; 'Set out' starts the journey of the errand." },
    { name: "Story · after the news", async open(u) { await group(u, "play"); await readOn(u); await press(u, "Hear the news"); await readOn(u); await toStory(u); },
      truth: "The three words are only a prompt to imagine the rumour; nothing needs doing with them. The next step is 'Set out' (now the gold card). The feather lets you write a line in your journal if you want." },

    { name: "Yes or no · the question", async open(u) { await group(u, "play"); await readOn(u); await press(u, "Yes or no?"); await u.wait(500); },
      truth: "Type a yes-or-no question about something the hero could check where they are (not something they cannot know). Tapping an opener ('Is there…', 'Did … happen here?') starts the question in the box; 'Words for an idea' gives three words to inspire one. Then press Continue to say how likely it is; Cancel goes back." },

    // ---- setting out ----
    { name: "Set out · where to", async open(u) { await setOut(u, "where"); },
      truth: "Type the place you are travelling to, or tap one of the nearby towns offered, then press Continue. Cancel goes back without setting out." },
    { name: "Set out · how far", async open(u) { await setOut(u, "far"); },
      truth: "Choose how far the place is. The map choice uses the real distance; otherwise pick close, far or very far." },
    { name: "Set out · what kind of road", async open(u) { await setOut(u, "kind"); },
      truth: "Choose how dangerous the lands are. Dangerous lands play the full journey with rolls and events; some risk is one roll; safe lands need no rolls and you simply arrive." },
    { name: "Set out · is there a road", async open(u) { await setOut(u, "road"); },
      truth: "Say whether a road runs along the way. On a road the hero gets an extra die on the road's rolls. If unsure, 'No road' is fine." },

    // ---- on the road ----
    { name: "Story · on the road", async open(u) { await setOut(u); await top(u); },
      truth: "The hero is travelling. The map shows how far along the road the hero is. Press 'Travel onward' to march on; each march is a roll and the days pass." },
    { name: "Story · something on the road", async open(u) { await setOut(u); await toEvent(u); await toStory(u); },
      truth: "Something has happened on the road. The card says what it is and what happens if the roll fails or goes well. Press the 'Roll …' card to face it, or let it happen and take the cost." },
    { name: "Hope question", async open(u) {
        await arrive(u);
        await u.eval(() => { try { window._storyHopeOff = false; } catch (_) {} });
        await u.tap("roll-a-skill"); await u.wait(500);
        await u.eval(() => { const b = document.querySelector("#peek-overlay button[onclick=\"peekRoll('Athletics')\"]"); if (b) b.click(); }); await u.wait(500);
        if (!(await modalOpen(u))) { await u.eval(() => { if (typeof playTrayRoll === "function") playTrayRoll("Athletics"); }); await u.wait(500); }
      },
      truth: "Before the roll the game asks whether to spend 1 Hope for one extra die (the switch). Spending makes success more likely but uses Hope, which is limited. Leave the switch off and press 'Roll' to roll normally; 'Not now' cancels the roll." },

    // ---- after each kind of result ----
    { name: "Result · success", async open(u) { await rollWith(u, [[12, 8], [6, 4], [6, 3], [6, 2], [6, 1], [6, 2]]); },
      truth: "The roll succeeded: the story line says what that means for the hero. Nothing else is owed; tap a card to carry on. At the place, the game walks through each turn in steps (Your turn: Want · Do · Read · Write): first it asks what the hero wants now (tap a suggestion such as the errand, write your own, or Skip); then it offers three ways to go about it (ask the world a yes-or-no question, try it with a roll, or look for ideas), with every other choice under 'Something else…'; after a result it opens a box to write what it means, which is optional ('Skip — next turn')." },
    { name: "Result · failure", async open(u) { await rollWith(u, [[12, 1], [6, 1], [6, 1], [6, 2], [6, 1], [6, 1]]); },
      truth: "The roll failed: the line says what went wrong. Play goes on; tap a card to carry on. Nothing is lost for good. At the place, the game walks through each turn in steps (Your turn: Want · Do · Read · Write): first it asks what the hero wants now (tap a suggestion such as the errand, write your own, or Skip); then it offers three ways to go about it (ask the world a yes-or-no question, try it with a roll, or look for ideas), with every other choice under 'Something else…'; after a result it opens a box to write what it means, which is optional ('Skip — next turn')." },
    { name: "Result · great success", async open(u) { await rollWith(u, [[12, 10], [6, 6], [6, 6], [6, 6], [6, 6], [6, 6]]); },
      truth: "A great success: the six on a die (shown as ✦) makes the result better than an ordinary success. Tap a card to carry on." },
    { name: "Result · the Eye", async open(u) { await rollWith(u, [[12, 11], [6, 2], [6, 3], [6, 1], [6, 2], [6, 2]]); },
      truth: "The roll failed: the Eye on the big die counts as nothing and is a bad omen. If the game offers an Ill-Fortune roll it is optional ('Not this time' declines it). Carry on with a card." },
    { name: "Result · the Rune", async open(u) { await rollWith(u, [[12, 12], [6, 2], [6, 3], [6, 1], [6, 2], [6, 2]]); },
      truth: "The roll succeeded: the Rune on the big die is an automatic success and good luck. If the game offers a Fortune roll it is optional. Carry on with a card." },
    { name: "Milestone", async open(u) { await arrive(u); await u.eval(() => { if (char.saga) char.saga.errandDone = null; if (typeof offerMilestone === "function") offerMilestone("Complete a patron's mission"); if (typeof render === "function") render(); }); await u.wait(300); await top(u); },
      truth: "The banner says the hero may have earned a milestone (coming home with the errand done) and how many points it gives (for improving the hero later). 'Claim it' takes the points if the errand really was done; 'Not this one' lets it go. Either way the story carries on." },

    // ---- arriving, and the place itself ----
    { name: "Story · arrived", async open(u) { await setOut(u); await toArrival(u); await readOn(u); await top(u); },
      truth: "The hero has arrived at the place of the errand. Tap a card: look around, try something, win someone over, or take on a long task. 'Head home' when the business here is done. A milestone waiting under the cards can be claimed or let go. At the place, the game walks through each turn in steps (Your turn: Want · Do · Read · Write): first it asks what the hero wants now (tap a suggestion such as the errand, write your own, or Skip); then it offers three ways to go about it (ask the world a yes-or-no question, try it with a roll, or look for ideas), with every other choice under 'Something else…'; after a result it opens a box to write what it means, which is optional ('Skip — next turn')." },

    { name: "Guided turn · how to go about it", async open(u) { await arrive(u); await u.eval(() => { const b = document.querySelector('#play-body .gt-chip.primary'); if (b) b.click(); }); await u.wait(300); await top(u); },
      truth: "The hero has chosen what they want (shown under the question). Now pick how to go about it: 'Ask the world' asks a yes-or-no question the dice answer, 'Try it' is something that could fail (a skill roll), 'Look for ideas' gives three words to imagine what is here. Everything else (head home, rest, persuade someone, a long task, a fight) is under 'Something else…'. 'Change' goes back to choose a different want." },
    { name: "Guided turn · write what it means", async open(u) { await arrive(u); await u.eval(() => { const b = document.querySelector('#play-body .gt-chip.primary'); if (b) b.click(); }); await u.wait(300); await u.eval(() => { const b = document.querySelector('#play-body .guided-turn button.ccard[onclick="playLookAround()"]'); if (b) b.click(); }); await u.wait(400); await readOn(u); await top(u); },
      truth: "A result has come in (three words about the place). The box under it is for writing one line about what it means for the hero; it goes into the journal. It is optional: 'Words for an idea' helps if stuck, 'Skip — next turn' moves on without writing. After saving or skipping, the next turn starts by asking what the hero wants." },

    // ---- a fight ----
    { name: "Fight · your turn", async open(u) { await fight(u); },
      truth: "A fight has started. It is the hero's turn: tap a foe to strike it with the weapon shown. The stance buttons change how risky the fight is. After your blow, the foes strike back on their own." },
    { name: "Fight · after your blow", async open(u) {
        await fight(u); await u.dice([[12, 9], [6, 5], [6, 4], [6, 3], [12, 3], [6, 2], [6, 1], [6, 1]]);
        await u.eval(() => { const f = document.querySelector("#battle-board .bb-foe, #battle-board [data-foe]"); if (f) f.click(); }); await u.wait(400);
        await press(u, "Attack without it", { soft: true, exact: true }); await press(u, "Roll without it", { soft: true, exact: true }); await u.wait(2500); await readOn(u); await top(u);
      },
      truth: "The hero struck: the line under the hero's portrait says what the last blow did (a hit and the Endurance it cost the foe, or a miss). The foes then strike back by themselves, and when the round is over it is the hero's turn again: tap a foe." },
    { name: "Hero knocked out", async open(u) { await arrive(u); await u.eval(() => { char.endCur = 0; if (typeof saveCharacter === "function") saveCharacter(); if (typeof render === "function") render(); }); await u.wait(400); await readOn(u); await top(u); },
      truth: "The hero has 0 Endurance and is unconscious, not dead. The only thing to do is 'Come round' (on the red card or the card below), which brings them back to 1 Endurance after a while. Other actions wait until then." },
    { name: "Wounded", async open(u) { await arrive(u); await u.eval(() => { char.wounded = true; char.injury = "Severe Injury — 4 days"; char.injuryDays = 4; char.injuryKind = "severe"; if (typeof saveCharacter === "function") saveCharacter(); if (typeof render === "function") render(); }); await u.wait(400); await readOn(u); await top(u); },
      truth: "The hero is Wounded (the crack on the portrait). 'Tend the wound' tries a Healing roll to shorten the days it takes to mend. Resting also lets the days pass. The hero can still play while wounded." },

    // ---- councils and long tasks ----
    { name: "Council · first roll", async open(u) { await setOut(u); await toArrival(u); await readOn(u); await press(u, "More choices", { soft: true }); await press(u, "Win someone over"); await settleUp(u); await press(u, "Begin Council", { soft: true }); await settleUp(u); await readOn(u); await top(u); },
      truth: "A council: the hero tries to win someone over. First make an opening roll with one of the skills shown (Awe, Courtesy or Riddle). The candles are the time left, the marks the progress made." },
    { name: "Long task · setting it up", async open(u) { await setOut(u); await toArrival(u); await readOn(u); await press(u, "More choices", { soft: true }); await press(u, "A long, hard task"); await settleUp(u); await readOn(u); await top(u); },
      truth: "Before a long task you set it up: name the task if you like, choose how hard it is and how many tries you get (the defaults are fine), then press 'Begin the long task'." },
    { name: "Long task · which skills fit", async open(u) { await setOut(u); await toArrival(u); await readOn(u); await press(u, "More choices", { soft: true }); await press(u, "A long, hard task"); await settleUp(u); await press(u, "Begin the long task"); await settleUp(u); await top(u); },
      truth: "The task asks which of the hero's skills fit it. Tap up to four skill names (the number is the hero's rating in it), then 'These fit'. Or 'Show my best skills instead' lets the app offer the hero's strongest skills." },
    { name: "Long task · first attempt", async open(u) { await setOut(u); await toArrival(u); await readOn(u); await press(u, "More choices", { soft: true }); await press(u, "A long, hard task"); await settleUp(u); await press(u, "Begin the long task"); await settleUp(u); await press(u, "Show my best skills instead", { soft: true }); await settleUp(u); await readOn(u); await top(u); },
      truth: "A long, hard task: pick a skill card to make an attempt. Each success adds marks toward the goal; each attempt uses a candle. Finish before the candles run out." },

    // ---- the road home and the Fellowship Phase ----
    { name: "Going home · was it done?", async open(u) { await setOut(u); await toArrival(u); await readOn(u); await press(u, "More choices", { soft: true }); await press(u, "Head home"); await u.wait(400); },
      truth: "Before going home the app asks whether the errand was done. Answer honestly: 'Yes — it is done', 'No — but we go home anyway', or 'Not yet — stay here' to keep trying. The answer decides whether the patron's milestone is offered." },
    { name: "Story · the road home", async open(u) { await setOut(u); await toArrival(u); await readOn(u); await press(u, "More choices", { soft: true }); await press(u, "Head home"); await press(u, "Yes — it is done", { soft: true }); await readOn(u); await top(u); },
      truth: "The business here is done. Choose how to go home: the way you came without any rolls (the days pass and you are home), travel it again in full with its events, or another road (then say how far)." },
    { name: "Fellowship Phase · start", async open(u) { await group(u, "play"); await readOn(u); await u.eval(() => { if (typeof openFPWizard === "function") openFPWizard(); }); await u.wait(500); await top(u); },
      truth: "A Fellowship Phase is the rest between adventures. First choose an ordinary phase or Yule (the winter feast, about once every three phases), then press Next." },
    { name: "Fellowship Phase · rest", async open(u) { await group(u, "play"); await readOn(u); await u.eval(() => { if (typeof openFPWizard === "function") openFPWizard(); }); await u.wait(400); await press(u, "Ordinary", { soft: true }); await press(u, "Next", { soft: true }); await u.wait(400); await top(u); },
      truth: "The rest gives back Hope and can shed Shadow. Choose how well the adventure went (how much Shadow to shed), then press 'Rest and continue'." },
    { name: "Fellowship Phase · undertakings", async open(u) { await group(u, "play"); await readOn(u); await u.eval(() => { if (typeof openFPWizard === "function") openFPWizard(); }); await u.wait(400); await press(u, "Ordinary", { soft: true }); await press(u, "Next", { soft: true }); await press(u, "Rest and continue", { soft: true }); await press(u, "Next", { soft: true }); await u.wait(400); await top(u); },
      truth: "Choose one thing the hero does during the rest (an undertaking), or none, then press 'Complete Fellowship Phase' in the bottom bar to end the phase." },

    // ---- ending a session, coming back, the end ----
    { name: "End the session", async open(u) { await group(u, "play"); await readOn(u); await u.eval(() => { if (typeof sagaEndSession === "function") sagaEndSession(); }); await u.wait(600); },
      truth: "This asks whether to end today's play session. 'End the session' closes it (the story is saved and goes on next time); 'Keep playing' goes back. Nothing is lost by stopping here." },
    { name: "Coming back", async open(u) {
        await group(u, "play"); await readOn(u);
        await u.eval(() => { if (typeof playSay === "function") playSay("You make camp by the road."); });
        await u.page.reload({ waitUntil: "load" }); await u.wait(900); await top(u);
      },
      truth: "The app opened again later. The story continues where it was left; the first line says what happened last time. Read on and tap a card to carry on. Nothing needs to be set up again." },
    { name: "Ending the saga", async open(u) { await group(u, "play"); await readOn(u); await u.eval(() => { if (typeof sagaEnd === "function") sagaEnd(); }); await u.wait(600); },
      truth: "This closes the hero's story for good (it can be reopened). Choose how the tale ends, then write a last line. Only do it when you want to finish this hero's story." },
    { name: "The end", async open(u) {
        await group(u, "play"); await readOn(u);
        await u.eval(() => { const s = char.saga || (char.saga = {}); s.ended = true; s.endedHow = "She went home to Dale, and did not travel again."; if (typeof saveCharacter === "function") saveCharacter(); if (typeof render === "function") render(); });
        await u.wait(400); await top(u);
      },
      truth: "The hero's story is over; the last line is shown. 'Start a new hero' begins again with another hero, 'Read the story in your journal' reads it back, and 'Actually, continue it' reopens this story." },

    // ---- the other places ----
    ...UI.screens.filter((s) => /^(Hero|Journal|Dice|Rules|Menu)/.test(s.name)).map((s) => ({ ...s, truth: ({
      "Hero · You": "The hero's own page: name, the two rings (Endurance and Hope), the three attributes with the number to beat for each, and armour. Swipe or tap the dots to see the other pages. Edit changes the hero by hand.",
      "Hero · Skills": "All the hero's skills. Tapping one rolls it. The dots are how good the hero is at it.",
      "Hero · Arms": "The hero's weapons, armour and shield, with what they do. 'Change gear' swaps them.",
      "Hero · Traits": "The hero's traits, points to spend on getting better (Skill and Adventure points), and treasure. 'Spend' raises a skill when there are points.",
      "Journal": "Your journal: write a line about what happened in the box and press 'Save to the journal' (only if you want to). Below, the story so far as a book, one page per chapter; 'Earlier' and 'Later' turn the pages. Nothing here is needed to play.",
      "Dice · before a roll": "A tool to roll any dice by hand. Pick a skill (or the number of dice) and press Roll. Not needed to play: the story rolls for you.",
      "Dice · after a roll": "The result of a hand roll: the total against the number to beat, and whether it succeeded.",
      "Rules": "A short guide to the game's words. Search for a word or open a group. Nothing to do here except read.",
      "Menu": "The menu: switch or add heroes, open tools, change how the app looks, save a copy, or make a problem report. Close it to go back to the story.",
    })[s.name] })),
    { name: "Problem report", async open(u) { await u.tap("menu-open"); await u.wait(200); await u.eval(() => { const b = document.querySelector('button[onclick="makeProblemReport()"]'); const d = b && b.closest("details"); if (d) d.open = true; b.click(); }); await u.wait(600); },
      truth: "This writes down everything about the game to send when something is wrong. Type what happened (optional) and press Next, then save it as a file or copy it. Nothing is sent anywhere by itself. Cancel goes back." },
    { name: "Something goes wrong · a refusal", async open(u) { await group(u, "play"); await readOn(u); await u.eval(() => { char.endCur = 0; if (typeof saveCharacter === "function") saveCharacter(); if (typeof render === "function") render(); if (typeof playTravel === "function") playTravel(); else if (typeof playSetOut === "function") playSetOut(); }); await u.wait(700); },
      truth: "The game says why it cannot do that now (the hero is unconscious) and what to do instead: come round first. Close the message and do that." },
  ],
};
