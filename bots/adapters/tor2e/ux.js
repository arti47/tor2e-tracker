/* TOR2E UX bots (npx play-bots ux): what a newcomer does from a first launch, step by step, by
   the label they can read on screen. The play-bots personas play these and report where people
   get stuck. Every task starts as a first launch on a fresh device. Budgets are for a newcomer
   (taps a person makes, not the bot's own waits); personas scale them.

   The first launch the app gives a person: ▶ Play opens on "Choose your hero" (ready-made heroes as
   cards) → "How will you play?" (On my own / At a table) → "Begin your saga" (the reason to set
   out, pre-filled from the hero's patron) → the story, with choice cards. */

// First launch as a newcomer playing solo: pick the first ready-made hero, play on your own, begin.
async function begin(u) {
  await u.tap("Play Geira", { why: "The first screen offers ready-made heroes as cards" });
  await u.tap("On my own");
  await u.tap("Begin the saga");
}

// On the road to a near place (the story's own "Set out" questions).
async function setOut(u, where = "Bree") {
  await u.tap("Set out on the road");
  await u.type("#styled-modal-overlay input", where);
  await u.tap("Continue");
  await u.tap("Close by");
}

// The story asks about Hope before a roll; a newcomer keeps their Hope.
async function noHope(u, opts = {}) {
  if (await u.sees("Roll without it")) await u.tap("Roll without it", opts);
  else if (await u.sees("Not now")) await u.tap("Roll", opts);
}

module.exports = {
  firstLaunch: true,
  tasks: [
    { id: "first-roll", goal: "Open the app for the first time, get a hero, make a first roll and carry on with the story", budget: { taps: 8, seconds: 45 },
      async run(u) {
        await begin(u);
        await u.tap("Roll a skill");
        await u.tap("Roll Athletics");
        await u.tap("Roll", { result: true, why: "The roll asks about Hope first; Roll keeps it" });
        await u.tap("Set out on the road", { why: "After the roll, the story's choices are still there" });
        await u.expect("Where are you going?", "Carrying on leads into the journey");
      } },
    { id: "journey", goal: "Set out on a journey and travel the first stretch", budget: { taps: 9, seconds: 50 },
      async run(u) {
        await begin(u);
        await setOut(u);
        await u.tap("Travel onward");
        await noHope(u, { result: true });
        await u.expect("stretches", "The road shows how far you have come");
      } },
    { id: "fight", goal: "Something attacks on the road: pick the foe, strike once, and see the foes answer", budget: { taps: 12, seconds: 60 },
      async run(u) {
        await begin(u);
        await setOut(u);
        await u.tap("More choices");
        await u.tap("Something attacks");
        await u.tap("Fight", { why: "The foe sheet suggests a foe for you" });
        await u.tap("Attack", { result: true, why: "Tap a foe to strike it" });
        await u.wait(2500);   // the foes answer on their own, one blow at a time
        await u.expect("[data-bot=board-round], [data-bot=choice]", "The fight goes on (or is won) and says what's next");
      } },
    { id: "rest", goal: "Rest at home to get your strength back", budget: { taps: 6, seconds: 30 },
      async run(u) {
        await begin(u);
        await u.tap("More choices");
        await u.tap("Rest here a while", { result: true });
        await u.expect("Endurance", "The rest says what it gave back");
      } },
    { id: "oracle", goal: "Ask the Oracle a yes-or-no question about the world", budget: { taps: 8, seconds: 40 },
      async run(u) {
        await begin(u);
        await u.tap("More choices");
        await u.tap("Ask the Oracle");
        await u.type("#styled-modal-overlay input", "Is the road safe?");
        await u.tap("Continue");
        await u.tap("Middling", { result: true, why: "How likely is it? Middling when unsure" });
        await u.expect("The answer is", "The answer shows in the story");
      } },
    { id: "journal", goal: "Write a line about what just happened into your journal", budget: { taps: 8, seconds: 40 },
      async run(u) {
        await begin(u);
        await u.tap("Ask around for news", { result: true });
        await u.tap("Write about this in your journal", { why: "The feather beside a story line" });
        await u.type("#play-quill-ta", "I keep my sword close.");
        await u.tap("Save to journal");
        await u.expect(".beat-note", "Your line shows in the story");
      } },
    { id: "look-up", goal: "Look up what Shadow means", budget: { taps: 6, seconds: 30 },
      async run(u) {
        await begin(u);
        await u.tap("Menu");
        await u.tap("Rules reference");
        await u.type("#ref-filter", "Shadow", { odd: false });
        await u.expect("Shadow", "The reference shows what it found");
      } },
  ],

  // Game words a newcomer meets on the first screens, and what to say instead.
  jargon: [
    { word: "Endurance", plain: "health" }, { word: "Hope", plain: "spirit you spend for an extra die" },
    { word: "Shadow", plain: "creeping despair" }, { word: "Fatigue", plain: "tiredness from travel" },
    { word: "Weary", plain: "tired: low dice count for nothing" }, { word: "Miserable", plain: "despairing: a bad die fails you" },
    { word: "TN", plain: "the number to reach" }, { word: "Feat die", plain: "the big twelve-sided die" },
    { word: "Success dice", plain: "the six-sided dice" }, { word: "Parry", plain: "how hard you are to hit" },
    { word: "Valour", plain: "courage" }, { word: "Wisdom", plain: "good judgement" },
    { word: "Strider Mode", plain: "the rules for playing alone" }, { word: "Oracle", plain: "dice that answer questions about the world" },
    { word: "Milestone", plain: "a deed that earns experience" }, { word: "Adventure points", plain: "experience for combat skills" },
    { word: "Patron", plain: "the person who sends you on errands" }, { word: "Eye of Mordor", plain: "how close the Enemy is to noticing you" },
    { word: "Stance", plain: "how boldly you fight" }, { word: "Favoured", plain: "roll the big die twice, keep the better" },
    { word: "Loremaster", plain: "the game master" }, { word: "Fellowship Phase", plain: "the rest between adventures" },
  ],

  // Words the screen explains: plain glosses under terms, tap/long-press terms, titles with help.
  explained: ".gloss, [data-hint], .title-term, .counter-label, .attr h4",
  // Where a result appears: the roll moment, the dice pill in the story, the Oracle's slip.
  result: ".roll-moment .rm-card, .roll-pill, #ask-slip",
  nav: "#bottom-nav",
  help: ".hint-q, .tab-intro, .teach-card",
  // An open sheet or dialog (the card inside the dim overlay).
  dialog: ".menu-overlay.show > .menu, .menu-overlay.show > [role=dialog], .menu-overlay.show .modal-card",
  screen: "body",
  // Screen name: the open tab (tools included); on ▶ Play, where the story stands (read live:
  // body[data-bot-step] is only refreshed by render(), and Play redraws on its own).
  route: "() => { const p = document.querySelector('.panel.active'); const t = p ? p.id.replace('panel-', '') : 'start'; if (t !== 'play') return ({ character: 'Hero', chronicle: 'Journal', reference: 'Rules' }[t] || t); if (document.querySelector('#battle-board') && document.querySelector('#battle-board').offsetParent) return 'Play · fight'; let sg = null; try { sg = char.saga; } catch (_) {} return 'Play · ' + (sg && sg.started ? (sg.step || 'story') : 'first run'); }",

  undo: [{ id: "short-rest", what: "Take a short rest by mistake (it spends the day's only short rest)",
    async mistake(u) {
      await begin(u);
      await u.tap("Endurance");
      for (let i = 0; i < 3; i++) await u.tap("Endurance down");
      await u.tap("Short rest");
      await u.wait(300);
    }, undo: ["Undo"] }],
  // The app reloads itself onto a new version (sw.js skips waiting; controllerchange reloads).
  // There is no "update available" prompt; this selector names the one a prompt would carry.
  update: { sw: "sw.js", prompt: "[data-bot=update-prompt]" },
  screens: ["Play · first run", "Play · haven", "Play · journey", "Play · fight", "Hero", "Journal", "Rules"],
  ends: [],
  quiz: [
    { q: "How much Endurance does your hero have right now?", answer: "() => document.body.dataset.botEnd + ' of ' + document.body.dataset.botEndmax" },
    { q: "What do you need to roll to succeed at a Strength skill?", answer: "() => 'the Strength TN, ' + document.body.dataset.botStrtn + ', or more on the dice added together'" },
    { q: "What does Hope do?", answer: "() => 'spend 1 before a roll for an extra die'" },
  ],
  strangerGoals: [
    "Get a hero and make your first roll, then carry on with the story",
    "Set out on a journey and travel until something happens",
    "Get into a fight and finish it",
    "Ask the Oracle a question and write what happened in your journal",
  ],
};
