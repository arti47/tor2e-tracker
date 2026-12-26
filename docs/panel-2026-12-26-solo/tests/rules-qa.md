# Rules lawyer + QA — results

Phone viewport 390×844, server on port 8711, scripts `d1.js`…`d8.js` here (logs `*.log.txt`).
Controls were tapped by visible label. Where I used `page.evaluate` for setup, it says so.
Dice were seeded by queueing `Math.random` values (Feat die and Success dice), as the brief allows.

---

## 1. Keen + Pierce — **Confirmed**

**Steps (A).** I played Duinhir solo. Setup: I gave his Long Sword the Keen reward (evaluate). Then Menu → Tools → Fight → *Orc Soldier* → Story (the battle board). I seeded a Feat die of 7 and Success dice 6, 6, 1, tapped the orc and chose *Attack without it*. Then I tapped Pierce twice.
- The hit was 20 vs TN 13, with 2 ✦. The board offered *"Pierce: the Feat die 7 → 8"*, then *"Pierce: the Feat die 8 → 9"*. Neither button mentions a Piercing Blow. (`d1-03-hit.png`, `d1-04-pierce1.png`)
- After the second Pierce the Feat die was 9. There was **no Piercing Blow and no foe Protection roll** (the roll ledger shows no foe-protection entry). The orc was not Wounded. Because that ✦ was the last one, the foes struck at once. (`d1-04-pierce2.png`)

**Steps (B).** I opened *All the numbers* → *Advanced* and ticked **"Keen (PB 9+)"** by hand, then did the same again. The result was identical: 7 → 8 → 9, no Piercing Blow, no Protection roll, foe not Wounded. (`d1-05-advanced.png`, `d1-06-keenpierce1/2.png`)

**Steps (C), untouched pregen.** Mentha's Short Sword carries Keen from her sheet (*"Attack rolls score a Piercing Blow also on a Feat die result of 9+"*). I seeded a **natural Feat 9** and a hit (21 vs 17).
- There was no Piercing Blow.
- The board offered *"Pierce: the Feat die 9 → 10, a Piercing Blow"* as if the 9 were not already one. (`d1-07-mentha-keen9.png`)

**Cause (source, after seeing it).**
- The board's attack reads Keen only from the Encounter's *Advanced* tick box (`enc().adv.keen`, off by default). It never reads the weapon's Keen reward.
- `encPierce` triggers a Piercing Blow only at `feat >= 10`, and ignores Keen even when the box is ticked.
- The Pierce label says "a Piercing Blow" only when the next value is 10.
- The Dice tool, by contrast, does read the weapon's Keen.

---

## 2. The lost solo points — **Confirmed** (they wait, nothing says so, and they can be spent after the saga starts)

**Steps.**
1. *I'll make my own* → Hobbits of the Shire, Set 1 → *Apply Culture Defaults*.
2. Step 3: I spent all 10 points with the + buttons. The card read *"Budget: 0 / 10 remaining · Spent 10"* (`d2-03-spent.png`).
3. Setup: I gave the hero a name and a Safe Haven (evaluate).
4. On the Story screen I tapped *Begin — give me a reason to go* → **On my own**.

**Seen.**
- The *How will you play?* dialog does not mention extra points. No note or journal line appeared after choosing.
- The hero began at once (`d2-04-begun.png`).
- **Menu → Heroes → Creation steps (Build) → Step 3** then read *"Previous Experience (15 pts) … Budget: 5 / 15 remaining · Spent 10"* (`d2-05-step3-after-saga.png`). So the 5 points are waiting there.
- After the saga had begun I tapped + on Lore. Lore went 0 → 1, the budget went to 4/15, and there was no warning or confirmation (`d2-06-spent-after-saga.png`).

**Verdict.** The points exist, but only a player who reopens a creation screen they think they have finished will find them. Spending them mid-saga is unguarded. That is probably fine for these 5 points, but nothing marks the step as having points left.

---

## 3. The Shire's Hunt threshold — **Confirmed**

**Steps.** Mentha solo, at home. I read the Eye chip, then Set out → *Bree* → *By the map — 8 stretches* → *Dangerous lands* → *No road*, and travelled the whole road with seeded rolls.

**Seen.**
- The Eye chip reads **0/16** at home (`d3-01-home.png`). `char.huntRegion` is `wild`.
- The map gives **Hobbiton, Michel Delving and "The Shire" land `b` = Border**. The app's own table says Border is 18. Bree is `l` = Wild (16).
- The route Hobbiton → Bree reads `bbbllllll` (Border, then Wild).
- At every stretch the chip stayed **x/16** and the threshold did not change. That held whether the hero was in Border or Wild hexes (log `d3.log.txt`, `d3-03-after.png`).
- The threshold only comes from a manual Region picker. Tapping the Eye chip lands on the read-only hero sheet with no picker (`d3-04-eye-tap.png`). The picker is only in **Hero → Edit → Numbers** (`d3-05-eye-card.png`).
- Related: a journey set out from the Story screen *"By the map"* does **not keep the route's lands** (`journey.routeLands` is empty). Journey events therefore use the journey's single region, "Wild", even in the Shire's Border hexes. Only a route picked in the full map picker keeps them.

---

## 4. An item lost to Ill-Fortune — **Confirmed**

**Steps.**
1. Mentha (Useful Items: Rope = +1d Athletics, Reusable Torch = +1d Scan). Menu → Tools → Oracle. Seeded Feat 6, then *Roll on the Ill-Fortune Table*.
2. I looked at Hero → Gear and Creation steps → Step 6.
3. I rolled Athletics from *Roll a skill*.

**Seen.**
- The result was *"A favoured weapon or item is lost, broken, or sacrificed."* It shows as text only, with no follow-up (`d4-01-illfortune.png`).
- The Gear tab's Useful Items list has **no remove or "lost" control**. It says *"Set via Build tab → Useful Items"* (`d4-02-gear.png`).
- In Build step 6 for this ready-made hero, the card reads *"Picked: 2/2"*. **No row is shown ticked, and every row is disabled.** The pregen's items ("Rope", "Reusable Torch") do not match the catalogue names ("Coil of rope w/ grappling hook"…), so they cannot be unticked at all (`d4-04-step6.png`).
- The next Athletics roll still rolled **2 Success dice (rating 1 + Rope)**: ledger `dice:[4,3]`.
- So a lost item keeps giving its die, and a pregen hero has no way to drop it. A hand-built hero could untick it in creation step 6, but nothing points there.

---

## 5. Weary from Fatigue — **Partly**

**Steps.** Mentha (Endurance 20, Load 6). I used the portrait → *How is your hero?* sheet → Fatigue + (`d5-01-vitals.png`).
- Fatigue 10: not Weary (6 + 10 = 16 < 20), which is correct. Weary only starts at Fatigue 14 (`d5.log.txt`).
- At Fatigue 14 the portrait's label gained "; Weary". The Story screen showed **"Take care — You are Weary. Success dice showing 1–3 count as nothing until you rest."** (`d5-03-story-weary.png`). Good.
- The Conditions row's *Weary* button in the same sheet did **not** look active while Weary by rule (`d5-02-fat14.png`).

**The roll.** I rolled Scan with seeded Feat 10/9, dice 2 and 3.
- The rule is applied: total **10** (not 15), *"Scan 10/12 Failure — You do not spot it."* Without Weary this roll would have succeeded.
- But nothing at the roll says why. The pre-roll dialog does not mention Weary. In the result drawer the 2 and 3 dice look like any other dice, with *"Total 10"* and no Weary tag (`d5-04-roll.png`, `d5-05-details.png`).
- So the player is told they are Weary, but not that Weary just turned this success into a failure.

---

## 6. Session count abuse — **Partly** (double Start is harmless; double End invents a session)

**Steps.** Mentha, session 1. *Your campaign* → **Start a session** ×2, then **End this session** ×2 (each time typing the same closing line), then reload → Start a session.

**Seen.**
- **Start ×2:** the same *"Session start — Session 1. Last time: …"* dialog both times. The count stayed 1. No harm done (`d6-02/03`).
- **End #1:** *"Session 1 closed"*. Seals still read 1 session.
- **End #2, with no play between:** *"Session **2** closed … That is 2 sessions of adventuring … This is a good moment for [a Fellowship Phase]."* The seals read **2 sessions** (`d6-05-end2.png`). An empty double-tap invented a session and triggered the Fellowship Phase nudge.
- **The journal got the closing line twice:** entries `["…", "Mentha slept by the fire.", "Mentha slept by the fire."]`.
- **After the reload, Start a session** → *"Session 3. Last time: Mentha slept by the fire."* The seals read 3 sessions, after one real session (`d6-06-recap.png`). The recap itself is right.
- The Campaign Timeline recorded none of the sessions (only "Saga begins").

---

## 7. Long-task dice and Hope — **Partly** (same dice, wrong label, Hope asked only on the board)

**Steps.** Mentha. Menu → Tools → Council → *A long, hard task* → Daunting, 6 tries → Begin → Story → *Back to the task*. I rolled **Athletics** (she has Rope, +1d) from the board card, then from *Another skill* (the full grid).

**Seen.**
- **Board card:** "Athletics ◆◆◇◇◇◇". It asked **"Spend Hope on this Athletics roll?"** and rolled **2 dice** (`dice:[1,2]`) (`d7-02-board.png`).
- **Full grid:** the button reads **"Athletics 1d · STR"**, but the roll was **2 dice** (`[4,4]`). **No Hope question** was asked (`d7-04-grid.png`, `d7-05-after-grid.png`).
- So the Useful Item's die counts on both paths, but the grid's label undercounts it (Scan, which has a Torch, also reads "1d"). The Hope question appears on one path only.

---

## 8. A failed Despair journey event — **Confirmed: straight on, no Shadow Test; amount 1** (amount worth checking)

**Steps.** Mentha on the road to Bree. I seeded the event Feat die to 1, which gave *"Despair — Nightmarish presence — sense the danger. Roll Awareness · +2 Travel Fatigue · If it fails +1 Shadow (Dread)."* (`d8-01-event.png`). Then *Roll Awareness* → *Roll without it*, with a seeded failure (5/16).

**Seen.**
- *"Despair: your Awareness roll fails. +1 Shadow."* Shadow went 0 → 1 at once (and the Eye went 0 → 1 through the solo Shadow hook) (`d8-02-failed.png`).
- **No Shadow Test (Valour) was offered.**
- The app gives **Ill Choices the same +1** as Despair (`journeyEventFor`). Despair is the worse event on the table (Feat 1 vs 2–3), so the amount is worth checking against the printed journey-events table. I am **not** quoting a figure from memory. Whether a "(Dread)" journey event allows a Shadow Test is also a rule question for the book. It is not settled in CLAUDE.md.

---

## New problems met on the way (worst first)

1. **Rivendell reads as a Dark Land on the map.**
   - `HexMap.terr` at Rivendell's hex (26,57) is `d` = Dark (Hunt 12, Ill-Favoured events).
   - The map route Hobbiton → Rivendell ends `…dddddd`. Any journey to Rivendell picked on the map draws its last events as Dark-Land events.
   - This needs checking by eye against the printed map. It looks like a colour misread.
2. **Duinhir's virtue Dour-handed is not applied.** The app's own text says *"Heavy Blow: +1 Strength damage; Pierce: +1 Feat Die"* (data `effect: null`). On the board, Heavy Blow offered 6 (his Strength) and Pierce was +1 (plain Swords). (`d1.log.txt`)
3. **The pre-roll dialog undercounts gear dice.** *"You roll the big Feat die and 1 Success die (your Athletics rating)"* rolled 2 dice (Rope). The same happened with Scan + Torch. The roll is right; the sentence is wrong. (`d4.log.txt`, `d5.log.txt`)
4. **A pregen hero cannot change its Useful Items at all.** See doubt 4: name mismatch, rows disabled at 2/2, none shown as picked.
5. **The Weary condition button in the vitals sheet does not show an imposed Weary** (`d5-02-fat14.png`). The portrait and Story banner do show it.

**Can't test here:** none of the eight doubts needed a real device.
