# Rules review — solo saga (Tolman Brockhouse)

Reviewer: TOR2E rules lawyer (Core Rules + Strider Mode). Briefed on the owner's settled rulings, so I do not re-flag them.

## 1. Verdict

The dice are right. I re-added all 28 rolls in the app's roll record (26 by the hero, 1 by the wolf, plus the event dice). Every total, every Target Number (TN), every icon count and every success or failure is correct. Favoured keeps the better Feat die. The Eye counts 0. The Rune always succeeds. The TNs follow the rules: 20 − rating while building, 18 − rating once *On my own* turns on Strider Mode (15 / 12 / 13). The attack TN is Strength TN + the foe's Parry. The foe's TN is the hero's Parry. Stances, Hope, special damage, knocked back, the Fellowship Phase's Hope and Fatigue, and the Experience costs all match the book or the owner's rulings.

The faults are around the dice, not in them:
- The Strider hero never received the solo Previous Experience.
- A Dread Shadow gain came with no Shadow test.
- A patron ability is printed on screen and never applied.
- A broken item kept its bonus.
- Long tasks let any skill count.
- The Eye's Hunt threshold ignores where the hero is.

None of these stops play. Most of them make the solo hero stronger than the rules allow (no Shadow test is the one exception). Two leave the player doing a Loremaster's job with no prompt.

## 2. Findings (worst first)

### 1. The solo hero was built with 10 Previous Experience, not 15
- **Steps:** 012, 039, 124
- **Severity:** Confuses
- **Mark:** rule broken (the app's own Strider rule did not reach this hero)

Strider Mode gives a solo hero more Previous Experience: 15 points instead of 10. The app knows this, because its budget switches to 15 in solo. But the app asks *How will you play?* only after creation (step 039), and the Build tab is gone by then. Tolman plays the whole saga with 5 points he was owed and never saw. At step 012 the player even wrote that he had read solo gives 15.
- **Smallest fix:** when *On my own* is chosen for a hero who is already built, say "Solo heroes get 5 more points" and open step 3 with 5 points waiting. Or ask *How will you play?* before step 3.

### 2. Dread Shadow was applied with no Shadow test. Check the Despair amount
- **Steps:** 058–059
- **Severity:** Confuses
- **Mark:** house ruling to confirm (I believe it is a rule broken)

The Despair event failed. The app added +1 Shadow straight away. The rule as I know it: when a hero gains Shadow from a Dread source, they make a Shadow test (a Valour roll against Heart TN). A success cuts the gain by 1, plus 1 per ✦. The event text itself labels this Shadow "(Dread)". Tolman, at Valour 1 against TN 12, had a fair chance to shed it.

I also remember the Despair row of the Journey Events table giving **2** Shadow to every hero, against Ill Choices' 1. The app gives Despair 1. Please read the printed table before changing the number.
- **Smallest fix:** on a failed Despair or Ill Choices roll, offer the Valour Shadow test before the Shadow lands. The app already has one on the Dice tab. Then confirm Despair's number on the printed page.

### 3. Bilbo's patron ability is printed but never applied
- **Steps:** 009, 120–122, 124
- **Severity:** Annoys
- **Mark:** rule broken (by the app's own patron text)

At step 009 the app says: "Ability: Raise Fellowship by +1 when choosing Meet Patron undertaking to visit Bilbo." At step 120 the player chose Meet Patron. Fellowship stayed at 3 (step 124), and the end-of-phase summary sends the player to a Patron Quest in Menu → Tools instead. A rule the app states and then ignores is worse than one it never mentions.
- **Smallest fix:** when Meet Patron is chosen and the patron is Bilbo, add +1 to the Fellowship rating until the next Fellowship Phase, and say so in the summary.

### 4. Long tasks accept any skill, and the board suggests skills that make no sense
- **Steps:** 080–085
- **Severity:** Confuses
- **Mark:** rule unclear on screen

In a Skill Endeavour, the rule as I know it is that the Loremaster says which skills can help with the task. With no Loremaster, the board fills "Try it with:" with the hero's four best skills: Awareness, Healing, Stealth, Riddle. The task was digging out a collapsed cellar. The player used favoured Awareness (3 dice) three times to shift rubble, and got 4 of his 4 progress from it. The board steered him into it.
- **Smallest fix:** at set-up, ask "Which skills fit this task? Pick 2 or 3." Show only those on the board. Put *Another skill* behind a one-line reminder that it must fit what the hero is doing.

### 5. A failed roll on a Hazardous long task always costs +2 Fatigue
- **Steps:** 081, 083, 085, 086
- **Severity:** Annoys
- **Mark:** house ruling to confirm

Every failed roll on the Hazardous task cost exactly +2 Fatigue. By the end the hero had 8 Fatigue from one evening of digging. As I read the Core Rules, a Hazardous failure brings a consequence that fits the task, chosen by the Loremaster: lost Endurance, Fatigue, Shadow, broken gear, lost time. I do not remember a fixed +2 Fatigue in the book.
- **Smallest fix:** label it as the app's default ("Woe: +2 Fatigue (the app's choice)"), or let the player pick from two or three fitting costs.

### 6. The Hunt threshold stays at 16 (Wild Land) in the Shire
- **Steps:** 040, 041, 122, 132–146
- **Severity:** Annoys
- **Mark:** rule broken (by the app's own map)

The header read "Eye 0/16" at Hobbiton before the hero left, and still did during the whole second adventure inside the Shire. The Hunt threshold depends on the land the hero is in. The app's own map reads the Shire as a Border Land, which is Hunt 18. Bree is Wild, so 16 there is right. The hero's region is never set from the map: it stays on its default, Wild. In a longer saga this brings Revelation Episodes two points early at home.
- **Smallest fix:** take the region from the Safe Haven's hex while at home, and from the current hex while travelling (the app already reads the land of the hex for journey events).

### 7. Ill-Fortune broke the Sunstone, but its +1d stayed
- **Steps:** 061–063, 094–095, 137
- **Severity:** Annoys
- **Mark:** rule broken in effect

Ill-Fortune said "A favoured weapon or item is lost, broken, or sacrificed." The player chose the Sunstone and wrote it down. Every Travel roll afterwards still got the Sunstone's +1d (two dice at a Travel rating of 1). A lost item gives no bonus. The player noticed this at step 095.
- **Smallest fix:** when a Fortune or Ill-Fortune result names an item, offer "Which one?" from the hero's gear and Useful Items, and remove it (with Undo).

### 8. The Eye moves with no word on screen. One of the rises needs confirming
- **Steps:** 059, 061, 122
- **Severity:** Confuses
- **Mark:** rule unclear on screen, plus one house ruling to confirm

The Eye moved three times without a word:
- **Step 061, +1 for an Eye on the arrival roll.** Correct (Strider Mode: +1 when a roll outside combat shows an Eye).
- **Step 122, reset to 0 by the Fellowship Phase.** Correct (settled: Eye Awareness resets at the start of each Adventuring Phase).
- **Step 059, +1 when the hero gained 1 Shadow.** I know the Eye rising on an Eye roll and on displays of magic. I do not recall Strider Mode raising it for every Shadow point. Please confirm this against Strider Mode's list.

Separately, the event table's own Feat die came up an Eye at step 095 (Terrible Misfortune). Eye Awareness did not move. That is defensible, since it is a table roll rather than the hero acting, but it is a choice worth writing down.
- **Smallest fix:** one story line each time the Eye moves, with the reason. For example: "The Eye of Mordor stirs: 1 → 2 (an Eye on your roll)."

### 9. The foe's fell abilities are left to the player with no prompt
- **Steps:** 099–104
- **Severity:** Confuses
- **Mark:** rule unclear on screen

The Wild Wolf has Snake-like Speed: "When targeted, spend 1 Hate to make the attack Ill-favoured." The hero targeted it twice. Nothing asked whether it spends Hate, and the wolf's Hate is never shown. The app says "The app does not apply them for you", but in solo play there is no Loremaster to do it. So the rule simply never happens, and fights are easier than written.
- **Smallest fix:** when the hero targets a foe with an ability like this and the foe has Hate left, ask the Telling Table ("Does it spend Hate?", Likely), or spend it automatically. Show Hate on the foe card.

### 10. Pierce is offered when it is useless, and hidden when it would count
- **Steps:** 101, 104
- **Severity:** Confuses
- **Mark:** rule unclear on screen

The short sword has Keen, so a Piercing Blow comes on a Feat die of 9 or more. In round 1 (Feat 2, 1 ✦), "Pierce: 2 → 3" cannot reach 9, so it is a wasted spend. In round 2 (Feat 7, 2 ✦), two Pierce spends (Swords +1 each) reach 9: a Piercing Blow, which forces the wolf's Protection roll. The button only said "7 → 8" and never mentioned Keen or a Piercing Blow.
- **Smallest fix:** offer Pierce only when the spends can reach a Piercing Blow, and say so in full: "Pierce ×2: 7 → 9 — a Piercing Blow (Keen)."

### 11. The Fellowship Phase's Shadow choices read wrongly, and one is ticked for you
- **Steps:** 115
- **Severity:** Confuses
- **Mark:** rule unclear on screen (check the wording against the book)

The strongest option is labelled "Gained Dark Lord's attention (−3 Shadow)". It reads as a punishment, yet it removes the most Shadow. "Marginal interference (−1)" is ticked before the player chooses. In solo play the player judges their own adventure, so a pre-ticked reduction tilts that judgement towards shedding Shadow.
- **Smallest fix:** reword the top option as something like "Struck a real blow against the Shadow". Start with nothing ticked in solo.

### 12. A free undertaking for the Warden: confirm
- **Steps:** 120–121
- **Severity:** Polish
- **Mark:** house ruling to confirm

In an ordinary phase the app allowed two undertakings: Gather Rumours, "Free for a Warden", plus Meet Patron. I do not remember the Core Rules giving each Calling a free undertaking. If they do not, the hero took two undertakings where the book allows one.
- **Smallest fix:** check the book. If the free undertaking is the app's own idea, label it as such.

### 13. Strider Fellowship rating: 3, not 3 + Bilbo's +2
- **Steps:** 037 (Fellowship 2), 124 (Fellowship 3)
- **Severity:** Polish
- **Mark:** house ruling to confirm (already on the owner's open list)

With Bilbo the core rating was 2 (the patron's +2). Strider Mode then set it to 3, so the patron's bonus is swallowed. The Moria solo rules give "3 plus … your Patron", which would make this 5. I only mention it because this run shows the case where the two readings differ by 2.

### 14. "Complete a patron's mission" is offered for coming home, even after a failed errand
- **Steps:** 146
- **Severity:** Polish
- **Mark:** rule unclear on screen

The scroll was never read and the errand failed. The milestone was offered anyway, because it fires on arriving home. The player rightly declined it.
- **Smallest fix:** word the offer "Did you complete Bilbo's errand?" so the player is asked about the errand, not about getting home.

### 15. An event happens on arrival, and the screen says "before you travel on"
- **Steps:** 056–057
- **Severity:** Polish
- **Mark:** rule unclear on screen

Every Marching Test brings a journey event, so an event on the last leg is correct. The words are not: at 8 of 8 stretches the card says "Resolve it before you travel on", when the hero is already at Bree.
- **Smallest fix:** on the last leg, say "On the last stretch before Bree…".

### 16. An Eye on a roll that still succeeds is not explained
- **Steps:** 061
- **Severity:** Polish
- **Mark:** rule unclear on screen

The pill shows "Travel 12 /12". The Eye counted 0, the four Success dice made 12, and the roll succeeded (it shed 2 Fatigue). The screen never says "success", and the Eye is shown only as bad luck. The player could not tell whether the roll succeeded.
- **Smallest fix:** "Success — the Eye counts 0, but your dice reached 12."

## 3. Keep

1. **The dice engine.** All 28 rolls total correctly: Favoured keeps the better die, Eye = 0, the Rune is an automatic success, icons are 6s, and untrained skills roll the Feat die plus any bonus dice.
2. **The TNs.**
   - Build: 20 − rating (17 / 14 / 15).
   - After Strider: 18 − rating (15 / 12 / 13).
   - Attack TN: Strength TN + foe Parry (15).
   - Foe's TN: the hero's Parry (17).
   - Forward stance: +1d both ways, shown on each pill.
3. **Hope.** It is asked before the roll. It gives +2d on skill rolls on the road (Strider: Inspired while journeying) and +1d on attacks and on rolls off the road. This matches the settled rulings exactly.
4. **Special damage and knocked back.** Heavy Blow = Strength (3). Fend Off with a sword = Parry +2. Pierce with a sword = +1. Knocked back halves the loss, rounding up (3 → 2).
5. **The road and the Fellowship Phase.**
   - Events picked correctly from the Feat die: 3 Ill Choices, 1 Despair, Eye Terrible Misfortune, 8 Short Cut (Strider split).
   - Travel Fatigue per event, shed by 1 + ✦ on arrival.
   - Phase: Hope back by Heart (8 → 14), all Fatigue lifted, one rank per skill, Valour or Wisdom, and the right costs (4 to reach rank 1, 8 for rank 2).

## 4. Doubts to test

1. **Keen + Pierce.** Hit a foe with the Keen short sword on Feat 7 with 2 ✦ and spend Pierce twice. Does the Feat die reach 9, and does the foe then make a Protection roll against the sword's Injury 16? The button only ever showed one step, so I cannot tell whether the app counts Keen's 9+ at all on this path.
2. **The lost solo points.** Choose *On my own* for a hero already built, then open Menu → Heroes → Creation steps → step 3. Are 5 points waiting, does anything tell the player, and does spending them there work after the saga has begun?
