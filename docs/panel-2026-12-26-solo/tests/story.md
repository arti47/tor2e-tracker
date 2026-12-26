# Story tests — result

Phone 390×844, deviceScaleFactor 1, empty storage, service worker and Firebase blocked. The tutorial offer and the Hope question were left **on** (unlike the harness). I tapped by visible label through a small driver (`d.js`, `c.sh`, `auto.js`, `rep.js`, `ask.js`, `fight.js`, `board.js` in this folder). I did **not** seed `Math.random`; all dice are real. I used `page.evaluate` only to read values (TNs, Hunt threshold, journal entries); none of those reads moved the game. The run was split by a pause, and the browser was lost during it. Doubts 1–4 come from session 1 (Geira). Doubts 5–6 come from session 2 (Geira again, then Mentha).

Logs: `j1.log`, `j2.log`, `j3.log` (the three journeys), `fight1.log`, `search.log`, `ask.log`, `j4.log`, `council.log`, `task.log`, `fight2.log`, `j6.log`, `j6b.log`. Exports: `story-export.md`, `playlog-export.md`.

---

## 1. Ready-made path: taps to the first die, and when solo is set up — **Not a problem** (but there are many questions before the first roll)

Taps from an empty install:
1. **Play Geira**
2. Dialog **"How will you play?"** → **On my own** (`d1-01-after-geira.png`)
3. **Begin the saga** (the patron's errand is pre-filled) (`d1-02.png`)
4. *(optional)* **Hear the news**: the Oracle gives three words. This is the first dice of any kind (`d1-04-news.png`).
5. **Set out**
6. **Iron Hills** (one of the four nearby chips)
7. **Continue**
8. **By the map — 9 stretches**
9. **Dangerous lands — the full journey**
10. **No road**
11. **Travel onward**
12. Dialog **"Spend Hope on this Travel roll?"** → **Roll without it**
→ The first skill die lands: *"Slow going — you still move on · Travel 11 vs 13"* (`d1-07-firstroll.png`).

That is 11 taps to the first skill die if you skip the news, 12 with it. Solo is asked about at tap 2, before any play. Its changes are applied at that tap, before the first roll (values read after the answer):
- TNs go from 15/15/16 to 13/13/14.
- Fellowship goes from 1 to 3.
- The Strider feature is added.
- Experience switches to Milestones.
- Eye Awareness starts at 0 of 16.

The first Travel roll was made against TN 13, and the Hope question offered +2d *"because a Strider on the road is Inspired"*.

Comment: the order is right. Steps 5–10 are six screens of set-out questions in a row, though, before anything happens.

## 2. Does the game start fights or wounds on its own? — **Partly**

I made three full journeys with Geira, rolling every event and never tapping *Something attacks*:
- Dale → Iron Hills (9 stretches)
- Iron Hills → Dol Guldur (26)
- Dol Guldur → Dale (26, *"The way we came — travel it in full"*)

| | J1 | J2 | J3 | Total |
|---|---|---|---|---|
| Journey events | 4 | 9 | 10 | 23 |
| Fights the game started by itself | 0 | 0 | 0 | **0** |
| Fight offered as a choice | 0 | 1 | 0 | 1 |
| Wounds | 0 | 1 (in the fight) | 1 (event) | **2** |
| Shadow gained | 0 | 1 | 2 | **3** |
| Lowest Endurance | 27 | **0** (in the fight) | 6 | 0 |

- **Fights.** The game never put a foe in front of me. One *Terrible Misfortune — "Dire confrontation"* offered **Fight it out / Talk your way through / Overcome it** (`d2-j2-dire.png`). I chose to fight. The suggester gave *"Orc Guard and Orc Soldier · a hard fight … You are in the Wild Lands"* (`d2-j2-foesuggest.png`). Geira went from 27 to 0 in about 4 rounds: one Piercing Blow left a Severe Injury, then *"You fall, and the fight ends with you."* (`d2-fell.png`, `fight1.log`).
- **Wounds and Shadow do come on their own.** *"Terrible Misfortune: your Awareness roll fails. You are Wounded — Severe Injury (1)"* (J3, "Stalking enemy"). Shadow came only from failed Ill Choices / Despair rolls (*"+1 Shadow"*). With Mentha, the Barrow-downs perilous area wounded her on its first event.
- **Endurance outside fights.** Journey events never cost Endurance. After the fight Geira stayed at **6 Endurance for about 45 days** of road, because nights on the road restore nothing unless you choose *Make camp*. The auto-player never camped, but nothing on screen suggests camping either.

Verdict: wounds and Shadow happen on their own. A fight only happens if the player picks it: 1 offer in 23 events, and none were forced.

## 3. Do result lines vary? — **Confirmed** (they hardly vary)

- **Search the place ×10** (`search.log`, `d3-search.png`). There were **2 distinct sentences**:
  - *"Search the place: You find nothing — or miss what matters."* (9 times)
  - *"You find what is here to be found."* (once, on a Rune)

  The same coaching aside (*"Say what goes wrong … A failure should cost something…"*) repeats.
- **Travel onward ×~25** (all journeys). There were **2 templates**:
  - *"The going is hard and slow: N stretches in N days."*
  - *"You make good time: N stretches in N days."*

  Only the numbers change.
- **Fortune / Ill-Fortune results seen.** Only one changed anything:
  - *"The Eye of the Enemy focuses elsewhere. Decrease Eye Awareness by 1."* Eye went from 3 to 2. This is the only one with an effect.
  - *"You locate or learn of a useful item."* (nothing given)
  - *"An ally becomes a hindrance or liability."* (a solo hero has no ally)
  - *"You learn or realize something which adds a new complication to your mission."* (twice)
  - *"An unexpected ally appears or sends aid."*
  - *"You are plagued by troubling visions or thoughts."*

  The others are prompts with no effect and no follow-up.
- During the 10 searches, two Eyes raised Eye Awareness from 0 to 2. At the end only a **Fortune** banner (for the later Rune) was on screen. The Ill-Fortune offers for those Eyes seem to have been replaced, not queued.

## 4. Telling Table extremes — **Partly**

I asked 21 Middling questions (`ask.log`, `d4-telling.png`): 12 YES and 9 NO.
- On the Rune: *"The answer is YES (extreme result or twist — Gandalf Rune)."*
- On the two Eyes: *"The answer is NO (extreme result or twist — Eye of Sauron)."*

So the extremes are marked, but only with a rules tag in brackets. The app does not say whether it is an extreme or a twist, and gives no prompt for what the twist might be. The journal records the same text: *"Q: Question 12 … · Telling Table (Middling) → NO (extreme result or twist — Eye of Sauron)"*. Eye Awareness did not change on oracle Eyes (it stayed 8). Each answer also appears twice in the story feed: once as the beat and once as its read copy, with slightly different spacing.

## 5. The journal as a story — **Confirmed**

Session 2: a 2-stretch journey, a Council (*"Ask the Master of Lake-town for boats"*, won 3/3), a long task (*"Repair the borrowed boat"*, finished), and a fight with 2 Goblin Archers. Then **Journal → Search, save a copy, clear → Story** (download captured as `story-export.md`). A stretch of it:

```
## The road to Lake-town
**Rules Bits**
- **Note:** The going is hard and slow: 2 stretches in 2 days. (Travel roll 5 vs 13 — failure.)
- **Note:** Ill-Fortune: You are plagued by troubling visions or thoughts.
- **Note:** Joyful Sight — Majestic creatures — observe without startling them. Roll Hunting.
- **Note:** Joyful Sight: your Hunting roll succeeds. Hope already full. (Hunting roll 19 vs 13 — success.)
...
## A council
**Rules Bits**
- **Result:** Council "Ask the Master of Lake-town for boats" succeeded (3/3 successes).
...
## A fight with Goblin Archer
### ⚔️ Combat vs Goblin Archer — 2 foes · 2 slain · 4 rounds · −9 End
- **Note:** Sword 18 /13 Hit The Goblin Archer loses 4 Endurance — 4 left. Piercing Blow — it is Wounded.
...
- **Note:** Sword 16 /13 Hit The Goblin Archer loses 4 Endurance — 4 left.

## At Lake-town — afterwards
### ⚔️ Combat vs Goblin Archer — 2 foes · 2 slain · 4 rounds · −9 End
- **Note:** Sword 16 /13 Hit The Goblin Archer loses 4 Endurance — 4 left. Heavy Blow: the Goblin Archer loses 5 more Endurance. It falls.
```

- **Rules rows are kept.** It has the "Rules Bits" heading, a **Note:** label on every line, roll numbers ("Travel roll 5 vs 13", "Sword 18 /13"), "Roll Hunting." and "Hope already full".
- **The council** is one bare "Result:" line, with no rolls or prose.
- **The long task is missing completely**: no chapter, no line. The in-memory journal has no entry for it either.
- **A fight line is doubled.** The last blow appears at the end of the fight chapter and again under a second *"At Lake-town — afterwards"* with a repeated "⚔️ Combat vs Goblin Archer" heading. The second copy adds the Heavy Blow.
- The **Play-log** export (`playlog-export.md`) is almost the same as the Story export, minus the "Rules Bits" heading.

## 6. Does the Hunt threshold change as you leave the Shire? — **Confirmed** (it never changes)

With Mentha, a hobbit:
- At home in the Shire the Eye reads **"Eye 0/16"** (`d6-shire-home.png`). That is the Wild-land value; the Shire is Free (20) or Border (18).
- Hobbiton → Rivendell set up through **Plan it in full → Pick on the map**: the map itself shows lands *"Border → Wild → Dark → Wild → Dark"* and *"Barrow-downs (Peril 3), Trollshaws (Peril 2)"* (`d6-map.png`).
- On the road, at stretch 5 the strip says **"5 of 23 hexes · Dark Land here"**, the perilous area stops the road (*"You enter Barrow-downs, a perilous area … 3 events"*), and the pill still reads **"Eye 0/16"**. A Dark Land should be 12.
- Geira's whole road to **Dol Guldur** also stayed at 16 (`j2.log`).

Worse, the default quick path (**"By the map — N stretches"**, the first option on the Story screen) keeps **no route at all**: no lands, no perilous areas.
- Hobbiton → Rivendell was "23 stretches" with nothing on the way (`j6.log`).
- Iron Hills → Dol Guldur was 26 stretches with no Dol Guldur peril.
- The foe suggester said *"You are in the Wild Lands"* 14 stretches toward Dol Guldur.

The full map plan is the only path that has lands and perils, and even there the Hunt does not follow the land.

---

## New problems met on the way (worst first)

1. **The quick "By the map — N stretches" set-out throws the map away.** It takes only the hex count from the map; region, lands per stretch and perilous areas are all lost. A road into Dol Guldur or across the Barrow-downs plays as plain Wild Land. This is the path the Story screen offers first. To reproduce: Set out → type Dol Guldur → By the map → Dangerous lands → no peril, *"Spring · Wild Land"*.
2. **Fatigue piles up without limit and the hero is Weary for the rest of the road.** Geira reached **Fatigue 53** after three journeys (18 + 19 Travel Fatigue, and the road home has no arrival roll to shed any: *"The road took its toll: +19 Fatigue."*). A Fellowship Phase cleared it. In between, Endurance never recovers while travelling unless the player thinks to Camp.
3. **A long task leaves no trace in the journal** (see 5). Also, the long-task board offered Geira **Persuade** to "Repair the borrowed boat" (it offers her four best skills, whatever the task), and one roll finished it.
4. **A fight's last blow is split into a second chapter and repeated in the export** (see 5).
5. **Ill-Fortune offers for Eyes seem to vanish** when a later roll brings a Fortune banner (see 3).
6. **"The road home" from Dol Guldur says "From Dol Guldur to Dale … The way we came",** but I came from Iron Hills. Choosing *"travel it in full"* then played 26 stretches to Dale.
7. **Some Fortune results do not fit solo play**: *"An ally becomes a hindrance or liability"* for a lone hero.
8. **Small stale labels**:
   - The injury reads *"Severe Injury (9) — 9 days to mend"* after a night when 8 days are left.
   - *"+1 day (now day 3)"* appears while the calendar day-count shows 4.
   - "Your campaign" still says **1 adventure** after *"Adventure 2 begins"*.
   - *Hear the news* rolls the Oracle but writes nothing to the Oracle history.
9. **Things I could not judge here**: a real iPhone, VoiceOver and the on-screen keyboard. My fight play was crude (Open stance, knocked back when offered), so the 27 → 0 defeat against two orcs says more about the fight's danger than about the app.
