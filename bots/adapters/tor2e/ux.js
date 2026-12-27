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
    { see: "Continue", do: async () => { await u.type("#styled-modal-input", where); await u.tap("Continue"); } },
    { see: "Close by", do: () => u.tap("Close by") },
    { see: "Dangerous lands — the full journey", do: () => u.tap("Dangerous lands — the full journey", { why: "Only dangerous lands need the full journey rules" }) },
    { see: "Part of the way", do: () => u.tap("No road", { why: "The app asks once whether a road runs along the way" }) },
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

// A Hope question, if one is up: a newcomer keeps their Hope.
async function keepHope(u) {
  if (await u.sees("Roll without it")) { await u.tap("Roll without it"); return true; }
  if (await u.sees("Not now") && await u.sees("Spend Hope")) { await u.tap("Roll"); return true; }
  return false;
}
// The label of the first story card that starts with `prefix` ("Roll Awareness", "Roll Craft"…):
// the roll an event asks for changes with the dice, so read it off the screen as a person does.
async function cardStarting(u, prefix) {
  return u.eval((p) => {
    const b = [...document.querySelectorAll("#play-body .ccard, #play-body button")].find((e) => e.checkVisibility && e.checkVisibility() && (e.innerText || "").trim().startsWith(p));
    return b ? (b.innerText || "").trim().split("\n")[0].trim() : null;
  }, prefix);
}
// Walk the road to the end and arrive, meeting whatever the road throws up on the way.
async function travelToArrival(u) {
  for (let i = 0; i < 30; i++) {
    // Arrived: the place offers a council or a long task (a noteworthy encounter on the road also
    // mentions "a long, hard task" in its card's words, so the check reads the choice itself).
    if (await u.eval(() => !!document.querySelector('#play-body [data-bot-act="playCouncil"]'))) return;
    if (await keepHope(u)) continue;
    // A noteworthy encounter: its ways sit on the story's cards (the last one under "More choices").
    if (await u.sees("Fight it out")) { if (await u.sees("It passes")) await u.tap("It passes", { why: "Let the encounter pass" }); else await u.tap("More choices"); continue; }
    if (await u.sees("Not this time")) { await u.tap("Not this time", { why: "A Fortune or Ill-Fortune roll is offered; a newcomer passes" }); continue; }
    if (await u.sees("Got it")) { await u.tap("Got it"); continue; }
    // The story waits for a tap to read on ("2 more ›"); the choices come back after it.
    if (await u.eval(() => { const b = document.querySelector(".story-beat.waiting"); return !!(b && b.checkVisibility()); })) { await u.tap("Read on", { why: "The story says there is more to read" }); continue; }
    if (await u.sees("We have arrived")) { await u.tap("We have arrived", { result: true }); continue; }
    if (await u.sees("It passes")) { await u.tap("It passes"); continue; }          // a noteworthy encounter, met in a line
    if (await u.sees("Something happens on the road")) { await u.tap("Something happens on the road", { result: true }); continue; }
    const roll = await cardStarting(u, "Roll ");
    if (roll && roll !== "Roll a skill") { await u.tap(roll, { result: true, why: "The road asks for a roll" }); continue; }
    if (await u.sees("Travel onward")) { await u.tap("Travel onward", { result: true }); continue; }
    if (await u.sees("More choices")) { await u.tap("More choices"); continue; }
    return;   // nothing a person would recognise: the persona reports where it stalled
  }
}
// The council board's roll buttons, in the order a person would reach for them.
async function sceneRoll(u) {
  for (const l of ["Roll Courtesy", "Roll Awe", "Roll Riddle", "Roll Persuade", "Roll Enhearten", "Roll Insight", "Roll Song"]) if (await u.sees(l)) return l;
  return null;
}
// From a first launch to the place the errand leads to.
async function arrive(u) {
  await begin(u);
  await setOut(u);
  await travelToArrival(u);
}
// Turn on the Moria campaign from the Menu, gather the Band and take the standard plan.
async function moria(u) {
  await begin(u);
  const on = await u.eval(() => document.body.dataset.botMoria === "true");   // a repeat: already in Moria
  await walk(u, [
    ...(on ? [] : [
      { see: "Menu", do: () => u.tap("Menu") },
      { see: "Solo Play: Moria campaign", do: () => u.tap("Solo Play: Moria campaign", { why: "The Menu offers the Moria campaign" }) },
    ]),
    { see: "Start the Moria campaign", do: () => u.tap("Start the Moria campaign") },
    { see: "Got it", do: () => u.tap("Got it") },
    { see: "Gather your Band", do: () => choice(u, "Gather your Band") },
    { see: "Roll my Band of six", do: () => u.tap("Roll my Band of six", { result: true }) },
    { see: "Use a standard plan", do: () => u.tap("Use a standard plan") },
  ], async () => (await u.sees("Continue")) || (await u.sees("Travel onward")) || (await u.eval(() => /Your Band: \d+ dwarves/.test((document.querySelector("#play-body") || {}).innerText || ""))));
}
// One more step along a road already under way: march on, or meet what the road holds first.
async function onTheRoad(u) {
  const pills = () => u.eval(() => document.querySelectorAll("#play-body .roll-pill").length);
  const before = await pills();
  for (let i = 0; i < 8 && (await pills()) <= before; i++) {
    if (await keepHope(u)) continue;
    if (await u.sees("Not this time")) { await u.tap("Not this time"); continue; }
    if (await u.eval(() => { const b = document.querySelector(".story-beat.waiting"); return !!(b && b.checkVisibility()); })) { await u.tap("Read on"); continue; }
    if (await u.sees("Something happens on the road")) { await u.tap("Something happens on the road", { result: true, why: "The road has something waiting" }); continue; }
    const roll = await cardStarting(u, "Roll ");
    if (roll && roll !== "Roll a skill") { await u.tap(roll, { result: true }); continue; }
    if (await u.sees("Travel onward")) { await u.tap("Travel onward", { result: true }); continue; }
    if (await u.sees("It passes")) { await u.tap("It passes"); continue; }
    if (await u.sees("More choices")) { await u.tap("More choices"); continue; }
    break;
  }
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
    // Two questions joined setting out by the owner's rulings (the kind of road, 2026-12-08; is there a road, 2026-12-09).
    { id: "journey", goal: "Set out on a journey and travel the first stretch", budget: { taps: 12, seconds: 50 },
      async run(u) {
        await begin(u);
        await setOut(u);
        if (u.attempt > 1) { await onTheRoad(u); await u.expect(".roll-pill", "The road goes on and says how it went"); return; }
        await u.tap("Travel onward");
        await noHope(u, { result: true });
        await u.expect("stretches", "The road shows how far you have come");
      } },
    { id: "fight", goal: "Something attacks on the road: pick the foe, strike once, and see the foes answer", budget: { taps: 13, seconds: 60 },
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
          { see: "Continue", do: async () => { await u.type("#styled-modal-input", "Is the road safe?"); await u.tap("Continue"); } },
          { see: "Middling", do: () => u.tap("Middling", { result: true, why: "How likely is it? Middling when unsure" }) },
        ], async () => (await u.eval(() => /The answer is/.test(document.body.innerText))));
        await u.expect("The answer is", "The answer shows in the story");
      } },
    { id: "journal", goal: "Write a line about what just happened into your journal", budget: { taps: 8, seconds: 40 },
      async run(u) {
        await begin(u);
        const notes = await u.eval(() => document.querySelectorAll(".beat-note").length);   // lines written on earlier attempts
        await u.tap("Ask around for news", { result: true });
        await walk(u, [
          // After a reload the story's lines are gone: ask around again for something to write about.
          { see: "Ask around for news", do: () => u.tap("Ask around for news", { result: true }) },
          { see: "Write about this in your journal", do: () => u.tap("Write about this in your journal", { why: "The feather beside a story line" }) },
          { see: "Save to journal", do: async () => { await u.type("#play-quill-ta", "I keep my sword close."); await u.tap("Save to journal"); } },
        ], async () => (await u.eval((n) => document.querySelectorAll(".beat-note").length > n, notes)));
        // The chaos persona may write a blank line: the app refuses it, says so, and keeps the box open.
        if (await u.eval((n) => document.querySelectorAll(".beat-note").length <= n && /^\s*$/.test((document.getElementById("play-quill-ta") || {}).value || "x"), notes))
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

    // ---- Deep flows (2026-12-08): what comes after the first hour. ----
    { id: "build-hero", goal: "Make your own hero instead of a ready-made one, then start the story", budget: { taps: 22, seconds: 120 },
      async run(u) {
        // A repeat makes a second hero: the Menu's New blank hero brings the first screen back.
        if (u.attempt > 1 && !(await u.sees("I'll make my own"))) {
          await u.tap("Menu");
          if (!(await u.sees("New blank hero"))) await u.tap("Heroes", { why: "The Menu's Heroes section holds New blank hero" });
          await u.tap("New blank hero");
        }
        await u.tap("I'll make my own", { why: "The first screen offers making your own" });
        if (!(await u.sees("Culture: — Select —")) && (await u.sees("go to step 1 →"))) await u.tap("go to step 1 →");
        await u.tap("Culture: — Select —");
        await u.tap("Bardings");
        await u.tap("Attribute Set: — Pick set");
        await u.tap("Set 4");
        await u.tap("Apply Culture Defaults", { result: true });
        if (await u.sees("Keep my choices")) await u.tap("Apply");
        if (await u.sees("Got it")) await u.tap("Got it");
        await u.tap("Calling: — Select —");
        await u.tap("Warden");
        await u.tap("Apply Calling Defaults", { result: true });
        if (await u.sees("Keep my choices")) await u.tap("Apply");
        if (await u.sees("Got it")) await u.tap("Got it");
        await u.tap("Story", { why: "Done building: back to the story" });
        await walk(u, [
          { see: "Begin — give me a reason to go", do: () => u.tap("Begin — give me a reason to go") },
          { see: "On my own", do: () => u.tap("On my own") },
          { see: "Begin the saga", do: () => u.tap("Begin the saga") },
        ], () => u.sees("Roll a skill"));
        await u.expect("Set out on the road", "Your own hero is in the story");
      } },
    { id: "arrive", goal: "Travel all the way to where the errand leads, whatever happens on the road", budget: { taps: 33, seconds: 160 },
      async run(u) {
        await arrive(u);
        if (!(await u.sees("Win someone over")) && (await u.sees("More choices"))) await u.tap("More choices");
        await u.expect("Win someone over", "You have arrived, and the place offers what to do here");
      } },
    { id: "council", goal: "Arrive somewhere and try to win someone over in a council: make the first roll", budget: { taps: 39, seconds: 190 },
      async run(u) {
        await arrive(u);
        const running = async () => (await u.sees("Begin Council")) || (await sceneRoll(u)) !== null;
        if (await u.sees("Back to the council")) await u.tap("Back to the council");
        if (await u.sees("Done — you won them over")) await u.tap("Done — you won them over", { why: "The last council is over: close it first" });
        if (await u.sees("Start New Council")) await u.tap("Start New Council", { why: "The closed council offers a new one" });
        if (!(await running())) await choice(u, "Win someone over", { why: "A council is how you win people over" });
        if (await u.sees("Begin Council")) await u.tap("Begin Council");
        await u.tap((await sceneRoll(u)) || "Roll Courtesy", { result: true, why: "First impressions: introduce yourself (then, argue your case)" });
        await keepHope(u);
        await u.expect(".roll-pill, #c-log-card", "The introduction's result shows");
      } },
    { id: "long-task", goal: "Arrive somewhere and start a long, hard task: make the first attempt", budget: { taps: 40, seconds: 190 },
      async run(u) {
        await arrive(u);
        if (await u.sees("Back to the task")) await u.tap("Back to the task");
        if (await u.sees("Done — the task is complete")) await u.tap("Done — the task is complete", { why: "The last task is finished: close it first" });
        if (await u.sees("Start New Endeavour")) await u.tap("Start New Endeavour", { why: "The closed task offers a new one" });
        if (!(await u.sees("Begin the long task")) && (await u.sees("Leave this for now — back to the story"))) await u.tap("Leave this for now — back to the story", { why: "The finished task's card leads back to the story" });
        if (!(await u.sees("Begin the long task")) && !(await u.eval(() => !!document.querySelector("#scene-board .sb-skill")))) await choice(u, "A long, hard task");
        if (await u.sees("Begin the long task")) await u.tap("Begin the long task");
        if (await u.sees("Show my best skills instead")) await u.tap("Show my best skills instead", { why: "The task asks which skills fit; take the suggested ones" });
        const roll = await u.eval(() => { const b = document.querySelector("#scene-board .sb-skill:not(.sb-other)"); return b ? b.getAttribute("aria-label") : null; });
        await u.tap(roll || "Roll", { result: true, why: "The task offers your best skills to try it with" });
        await keepHope(u);
        await u.expect(".roll-pill, #se-log-card", "The attempt's result shows");
      } },
    { id: "fellowship", goal: "Take a Fellowship Phase between adventures and finish it", budget: { taps: 16, seconds: 90 },
      async run(u) {
        await begin(u);
        await u.tap("Endurance", { why: "Your hero's circle opens what you can do in play" });
        await u.tap("Fellowship Phase");
        if (await u.sees("Take it anyway")) await u.tap("Take it anyway");
        await u.tap("Ordinary");
        await u.tap("Next →");
        await u.tap("Rest and continue", { result: true });
        await u.tap("Next →");
        await u.tap("Gather Rumours", { why: "Choose one thing to do with the time" });
        await u.tap("Complete Fellowship Phase", { result: true });
        if (await u.sees("Got it")) await u.tap("Got it");
        await u.expect("Set out on the road", "The phase is over and the story goes on");
      } },
    { id: "moria", goal: "Start the Moria campaign: gather your Band, plan the mission and travel the first stretch", budget: { taps: 20, seconds: 110 },
      async run(u) {
        await moria(u);
        if (u.attempt > 1 && (await u.sees("Travel onward") || await u.sees("Something happens on the road"))) { await onTheRoad(u); await u.expect(".roll-pill", "The Band travels on"); return; }
        if (!(await u.sees("Continue"))) await choice(u, "Set out on the road");
        await u.type("#styled-modal-input", "the Dwarrowdelf");
        await u.tap("Continue");
        await u.tap("Close by");
        await u.tap("The Deeps or the Mines", { why: "Moria asks where you go; the Deeps cost a die" });
        await u.tap("Travel onward");
        await keepHope(u);
        await u.expect("stretches", "The road shows how far the Band has come");
      } },
    { id: "battle", goal: "In Moria, fight a Battle with your Band: set it up and make the first Clash roll", budget: { taps: 28, seconds: 130 },   // +2: the Leader Focus and the Clash roll each ask about Hope (playtest 7, L10)
      async run(u) {
        await moria(u);
        if (await u.sees("Cancel")) await u.tap("Cancel");
        await u.tap("Menu");
        if (!(await u.sees("Band against an army"))) await u.tap("Menu", { why: "The Menu did not open on the first tap" });
        await u.tap("Battle", { why: "The Menu's tools include the Battle" });
        if (await u.sees("Roll the War Party")) {
          await u.tap("Roll the War Party", { result: true });
          if (await u.sees("Got it")) await u.tap("Got it");
        }
        if (await u.sees("Begin Battle")) await u.tap("Begin Battle");
        if (await u.sees("Got it")) await u.tap("Got it");
        await u.tap("Command");
        await u.tap("Resolve Leader Focus", { result: true });
        await keepHope(u);   // the focus roll asks about Hope first (playtest 7, L10)
        if (await u.sees("Got it")) await u.tap("Got it");
        await u.tap("Balanced");
        await u.tap("Clash Roll", { result: true });
        await keepHope(u);
        if (await u.sees("Got it")) await u.tap("Got it");
        await u.expect("#b-log, .battle-log, Battle Log", "The Clash's result is in the log");
      } },
    { id: "map-route", goal: "Plan a journey on the map from where you are to Rivendell, and set out", budget: { taps: 12, seconds: 80 },
      async run(u) {
        await begin(u);
        await u.tap("Menu");
        await u.tap("Plan a road", { why: "The Menu's Journey tool" });
        if (u.attempt > 1 && (await u.sees("Abandon this journey"))) {
          await u.tap("Abandon this journey", { why: "The road planned last time is still under way" });
          if (await u.sees("Abandon journey")) await u.tap("Abandon journey");
        }
        await u.tap("Pick on the map");
        await u.type("#map-to", "Rivend");
        await u.tap("Rivendell", { why: "The place the search found" });
        await u.tap("Use this route", { result: true });
        await u.tap("Set out");
        await u.expect("Rivendell", "The journey to Rivendell is under way");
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

  // The rulebook's own words (The One Ring 2E, Core Rules) and what other games call the same thing.
  terms: [
    { use: "Loremaster", not: ["Game Master", "GM", "Dungeon Master", "DM", "referee"] },
    { use: "Company", not: ["party", "group of heroes"] },
    { use: "Endurance", not: ["HP", "hit points"] },
    { use: "Feat die", not: ["d12"] },
    { use: "Success dice", not: ["d6", "skill dice"] },
    { use: "Heroic Culture", not: ["race", "species", "ancestry"] },
    { use: "Calling", not: ["class", "profession"] },
    { use: "Target Number", not: ["DC", "difficulty class"] },
    { use: "adversary", not: ["monster", "mob"] },
    { use: "Fellowship Phase", not: ["downtime"] },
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
    // Accepted 2026-12-14 (play-bots 1.7.0, owner's "accept what is deliberate design"):
    // Build's pick lists are lists to choose from — a culture, an attribute set, a calling.
    { kind: "choice-overload", screen: "^build" }, { kind: "no-primary", screen: "^build" },
    // On the road the story's line folds to two lines under "Where you are" (tap to read it all).
    { kind: "cut-off", screen: "^Play · journey$" },
    // On the road the scene and the route map come first; the choices sit under them.
    { kind: "out-of-thumb", screen: "^Play · journey$" },
    // The map's place names are the map; "Set out" is under it.
    { kind: "attention", screen: "^journey$" },
    // Build's nine step markers share one row on a phone: 34 px wide each, 44 px tall.
    { kind: "small-target", screen: "^build$" },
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
    "Make your own hero from scratch instead of a ready-made one, and start the story",
    "Travel to where your errand leads, then try to win someone over",
    "Take a Fellowship Phase between adventures and finish it",
    "Start the Moria campaign, gather your Band and set out",
  ],
};
