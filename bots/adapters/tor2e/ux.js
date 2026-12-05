/* TOR2E UX bots (npx play-bots ux): what a newcomer does from a first launch, step by step, by
   the label they can read on screen. The play-bots personas play these and report where people
   get stuck. Every task starts as a first launch on a fresh device. Budgets are for a newcomer
   (taps a person makes, not the bot's own waits); personas scale them.

   The first launch the app gives a person: ▶ Play opens on "Who will you play?" (ready-made heroes as
   cards) → "How will you play?" (On my own / At a table) → "Begin your saga" (the reason to set
   out, pre-filled from the hero's patron) → the story, with choice cards. */

/* Walk a flow the way a person does: each time, do the furthest step whose control is on screen.
   A reload (the parent-child and chaos personas reload part-way) closes an open question; a person
   then taps whatever way on the screen offers, so the flow picks up from there. A control missing
   with no way back still stalls the task (and the persona reports it). */
async function walk(u, plan, done) {
  for (let i = 0; i < 12; i++) {
    if (await done()) return;
    let step = null;
    for (let k = plan.length - 1; k >= 0 && !step; k--) if (await u.sees(plan[k].see)) step = plan[k];
    if (!step) return;
    // The persona's own reload can land inside a tap: play-bots records it as lost-place (a warn)
    // and the person looks for the way on, which is what the next turn of this loop does.
    try { await step.do(); } catch (e) { if (!(e && e.lost)) throw e; }
  }
}

// First launch as a newcomer playing solo: pick the first ready-made hero, play on your own, begin.
// After a reload between those questions the story offers "Begin — give me a reason to go".
async function begin(u) {
  await walk(u, [
    { see: "Play Geira", do: () => u.tap("Play Geira", { why: "The first screen offers ready-made heroes as cards" }) },
    { see: "Begin — give me a reason to go", do: () => u.tap("Begin — give me a reason to go") },
    { see: "On my own", do: () => u.tap("On my own") },
    { see: "Begin the saga", do: () => u.tap("Begin the saga") },
  ], () => u.sees("Roll a skill"));
}

// On the road to a near place (the story's own "Set out" questions).
async function setOut(u, where = "Bree") {
  await walk(u, [
    { see: "Set out on the road", do: () => u.tap("Set out on the road") },
    { see: "Continue", do: async () => { await u.type("#styled-modal-overlay input", where); await u.tap("Continue"); } },
    { see: "Close by", do: () => u.tap("Close by") },
  ], () => u.sees("Travel onward"));
}

// A story choice that may sit under "More choices" (folded again after a reload).
async function choice(u, label, opts) {
  if (!(await u.sees(label)) && (await u.sees("More choices"))) await u.tap("More choices");
  await u.tap(label, opts);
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
        await walk(u, [
          { see: "Roll a skill", do: () => u.tap("Roll a skill") },
          { see: "Roll Athletics", do: () => u.tap("Roll Athletics") },
          { see: "Not now", do: () => u.tap("Roll", { result: true, why: "The roll asks about Hope first; Roll keeps it" }) },
        ], async () => (await u.eval(() => [...document.querySelectorAll("#play-body .roll-pill")].some((e) => /Athletics/.test(e.textContent)))));
        if (await u.sees("Close")) await u.tap("Close");   // a reload can leave the hero sheet open over the story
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
        // Into the fight: the foe sheet, then the battle board (a reload can close either).
        await walk(u, [
          { see: "More choices", do: () => choice(u, "Something attacks") },
          { see: "Something attacks", do: () => choice(u, "Something attacks") },
          { see: "Fight it", do: () => u.tap("Fight it", { why: "The foe sheet suggests a foe for you" }) },
          { see: "Fight them", do: () => u.tap("Fight them", { why: "The foe sheet suggests foes for you" }) },
        ], async () => (await u.eval(() => !!document.querySelector("[data-bot=board-foe]:not([disabled])"))));
        await u.tap("Attack", { result: true, why: "Tap a foe to strike it" });
        await u.wait(2500);   // the foes answer on their own, one blow at a time
        await u.expect("[data-bot=board-round], [data-bot=choice]", "The fight goes on (or is won) and says what's next");
      } },
    { id: "rest", goal: "Rest at home to get your strength back", budget: { taps: 6, seconds: 30 },
      async run(u) {
        await begin(u);
        await walk(u, [
          { see: "More choices", do: () => choice(u, "Rest here a while", { result: true }) },
          { see: "Rest here a while", do: () => choice(u, "Rest here a while", { result: true }) },
        ], async () => (await u.eval(() => /You rest through the night/.test(document.body.innerText))));
        await u.expect("Endurance", "The rest says what it gave back");
      } },
    { id: "oracle", goal: "Ask the Oracle a yes-or-no question about the world", budget: { taps: 8, seconds: 40 },
      async run(u) {
        await begin(u);
        await walk(u, [
          { see: "Ask the Oracle", do: () => choice(u, "Ask the Oracle") },
          { see: "More choices", do: () => choice(u, "Ask the Oracle") },
          { see: "Continue", do: async () => { await u.type("#styled-modal-overlay input", "Is the road safe?"); await u.tap("Continue"); } },
          { see: "Middling", do: () => u.tap("Middling", { result: true, why: "How likely is it? Middling when unsure" }) },
        ], async () => (await u.eval(() => /The answer is/.test(document.body.innerText))));
        await u.expect("The answer is", "The answer shows in the story");
      } },
    { id: "journal", goal: "Write a line about what just happened into your journal", budget: { taps: 8, seconds: 40 },
      async run(u) {
        await begin(u);
        await u.tap("Ask around for news", { result: true });
        await walk(u, [
          // After a reload the story's lines are gone: ask around again for something to write about.
          { see: "Ask around for news", do: () => u.tap("Ask around for news", { result: true }) },
          { see: "Write about this in your journal", do: () => u.tap("Write about this in your journal", { why: "The feather beside a story line" }) },
          { see: "Save to journal", do: async () => { await u.type("#play-quill-ta", "I keep my sword close."); await u.tap("Save to journal"); } },
        ], async () => (await u.eval(() => !!document.querySelector(".beat-note"))));
        // The chaos persona may write a blank line: the app refuses it, says so, and keeps the box open.
        if (await u.eval(() => !document.querySelector(".beat-note") && /^\s*$/.test((document.getElementById("play-quill-ta") || {}).value || "x")))
          await u.expect("#play-quill-ta", "A blank line is refused and the box stays open to write in");
        else await u.expect(".beat-note", "Your line shows in the story");
      } },
    { id: "look-up", goal: "Look up what Shadow means", budget: { taps: 6, seconds: 30 },
      async run(u) {
        await begin(u);
        await walk(u, [
          { see: "Menu", do: () => u.tap("Menu") },
          { see: "Rules reference", do: () => u.tap("Rules reference") },
        ], async () => (await u.eval(() => { const e = document.querySelector("#ref-filter"); return !!(e && e.offsetParent); })));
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
  // .term-gl: a game word printed with its plain meaning beside it; .teach-card: the one-time lesson
  // that says what Endurance and Hope are; .ms-banner: a milestone explained as experience; .ccard: a
  // story choice carries its own one-line meaning; .tool-tile: each tool says what it is for.
  explained: ".gloss, [data-hint], .title-term, .counter-label, .attr h4, .term-gl, .teach-card, .ms-banner, .ccard, .tool-tile",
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
  // Accepted with the owner's agreement (2026-12-05), each a design choice, not a fault:
  accept: [
    // The Menu is a list of places to go; the hero sheet's skill page lists every skill to roll; the
    // Rules reference opens on its contents. Choosing one of many equal rows is what they are for.
    { kind: "choice-overload", screen: "Menu|Your hero|^Rules" },
    { kind: "no-primary", screen: "Menu|Your hero|^Rules" },
    // On the battle board the foes stand at the top, as in the scene; you strike by tapping them.
    { kind: "out-of-thumb", screen: "Play · fight" },
    // The first screen asks "Who will you play?" with five ready-made heroes: choosing one is the point.
    { kind: "choice-overload", screen: "^Play · first run$" },
    // A reload closes an open question (the story itself is saved); the story then offers the way on.
    { kind: "lost-place" },
  ],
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
