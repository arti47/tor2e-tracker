# Findings — solo playthrough (first-time player, hero built by hand)

**Verdict:** the saga played from first launch to "The tale is told". Play never stalled: every screen offered something that moved the story on. Session 1 covered hero creation, the errand, a full journey to Bree (2 events), arrival, a council, a long task, a search, a full journey home (1 event plus a fight with a Wild Wolf), a Fellowship Phase, the hero sheet and the journal, and ending the session. Session 2 (app closed and reopened one day later) covered a welcome-back recap, a second adventure on a one-roll road, a quiet road home and ending the saga. No page errors were recorded.

Every dice pool I checked against the roll ledger matched the rules as the app states them: Strider TNs of 18 − rating, Favoured keeping the better Feat die, +1d on a road, +1d from Hope (+2d when Inspired on a journey), and gear dice. The foe attacked against my Parry (17) and got +1d for my Forward stance.

Step numbers refer to `NNN.txt` / `NNN.png`. Ranked roughly by how much each one gets in the way.

## 1. Things the app changed or left without telling me

- **Previous Experience: 5 points left unspent, never mentioned, and no route back (steps 012, 039, 124).** I spent the 10-point budget in Build step 3. "How will you play?" is only asked afterwards, at Begin (039). Choosing **On my own** raised the budget to 15 (read-only check: `getPEBudget()` = 15). Nothing said I now had 5 more points. By step 124 the Build tab had gone from the Hero group (only Character and Gear remain), so there was no visible place to spend them.
- **Eye of Mordor moves silently (058, 060, 121).** The header chip went 0→1 when I gained Shadow, 1→2 when an Eye came up on my arrival roll, and back to 0 during the Fellowship Phase. No story line mentioned any of these changes, and nothing in play explains what the chip is.
- **Bilbo's patron ability did not apply (120–121).** Bilbo's card says "Raise Fellowship by +1 when choosing Meet Patron undertaking to visit Bilbo". I chose Meet Patron, but my Fellowship rating stayed 3 (read-only check after the phase). This may be a rule that was never implemented.
- **Ill-Fortune and Fortune results change nothing and give no control (061, 071).** The Ill-Fortune result was "A favoured weapon or item is lost, broken, or sacrificed." The app does not take an item away or ask which one. I decided my Sunstone cracked, but it still gave +1d on later Travel rolls (094: two Success dice). The Fortune result "You find a moment of comfort or safety" has no effect and no hint of how to use it.

## 2. Gaps and errors in the record (the journal)

Source: `_journal_dump.txt`.

- **The long task is missing from the journal entirely (078–087).** Five rolls, three Woes (+6 Fatigue) and a Failure with Woe left no line at all. The council left only "Fortune…" and "Council … succeeded (4/3)"; its four rolls are absent.
- **The fight is written twice and split across chapters (100–104).** "Short Sword 16 /15 Hit The Wild Wolf loses 3 Endurance — 9 left" appears twice. The second-round hit also appears twice, once under "A fight with Wild Wolf" and once under "The road home — afterwards". The lines read as flattened pill text ("16 /15 Hit … Fwd +1d").
  - On the board, my own line said "You hit the Wild Wolf — −3 Endurance" after the Heavy Blow had taken 3 more (the wolf's real Endurance was 6, read-only check). The story then said "9 left" before the Heavy Blow line.
- **The Fellowship Phase is one line: "A Fellowship Phase ends."** The +6 Hope and the Hunting rank I bought are not recorded. The Eye reset is not recorded either.
- **Chapter names repeat.** "At Bree — afterwards" appears twice (124). Every app line is labelled NOTE in capitals; my own lines are unlabelled, so they look like the odd ones out.

## 3. Rules or flow that looked wrong or contradictory

- **The "Complete a patron's mission" milestone is offered for coming home, whether or not the errand succeeded (146).** I failed to read the scroll and was still offered it. I declined.
- **Two events at the destination wear odd words (055–057, 107).** At "8 of 8 stretches" the screen says "The place you were making for is in sight", then "Something happens — Resolve it before you travel on". I was not travelling on; I had arrived.
- **A "Despair — Corrupted site" event happened just short of Bree, and the foe picker said "You are in the Wild Lands" on the East Road between Bree and the Shire (057, 097).** This may be correct for the map data; I flag it as surprising for a newcomer.
- **Hope questions are inconsistent:**
  - Rolls from the Skill Endeavour's full skill list did not ask about Hope (081, 083); rolls from the board's skill cards did (082, 084).
  - On the one-roll road the question says "on the road it would be 2 dice" while I was setting out on a road (136).
  - No Hope question ever says what I must roll (the TN) or how many dice I already have (050), so I could not judge whether to spend.
- **The council's success did not count as "done what you came for" (074).** The hint kept saying "Next: Try something" after I won the council. Head home was suggested only after a later Search roll succeeded (090).
- **The Skill Endeavour board suggests my four highest skills whatever the task (080).** For digging out a cellar it offered Awareness, Healing, Stealth and Riddle. The roleplay bonus (+1d/+2d) is mine to award myself, with no guidance on when that is fair (081).
- **Fell abilities: "The app does not apply them for you" (098).** As the only player, I had to decide when the wolf spends Hate, and nothing explains Hate.
- **After the Fellowship Phase, the Gather Rumours undertaking says to ask the Oracle "(Yes or no?, or three words)", but Hear the news is not among the cards at home at that point (121–122).** Meet Patron sends me to "Menu → Tools", outside the story screen.
- **The road-home dialog (144) offers "The way we came — travel it in full" for a road I took with one roll.**

## 4. Hero creation (by hand) — confusion and friction

- **Each picker needs a second Apply (006–007).** I picked Warden, but the checklist still said "Pick a Calling" until I found "Apply Calling Defaults". Apply Patron then needed two dialogs: "Are you sure?" followed by a "Patron set … Got it" recap (008–009).
- **The checklist ticked "Choose Distinctive Features" after Apply Calling (007), yet step 5 showed "Picked: — none yet — (0/2)" (014).**
- **The Moria Shared Callings (Reclaimers, Pathfinders…) are offered in an ordinary build (005).** Only a sub-heading hints at Moria.
- **In step 4, Insight is greyed out with no message (014).** Distinctive Features (015) and Useful Items (018) are plain rows, not buttons, so a screen reader or voice control would not find them.
  - My label-tapper failed on both until it learned to tap plain text. Those attempts are recorded as steps 015 and 018.
- **Creation leaves the wizard (021).** Step 7 sends me to Hero → Gear. When the page is scrolled, the header folds and hides the Build sub-tab, so getting back meant scrolling to the top first (027–028). The name, age and Safe Haven are on yet another tab (034).
- **A reload sends the Build wizard back to step 1 (016, 030).** I had to use the unlabelled step dots, which are only identifiable by their spoken names.
- **"Leather Shirt" became "Leather armour" on the gear card (026).** Applying the Keen reward gave no visible "chosen" state in the reward list (031).
- **The Starting Virtue card contradicts itself (033).** One line says cultural virtues become available once a culture is applied; the next says they unlock at Wisdom 2+.
- **Nothing after Done on the sheet says "your hero is ready — go to Story" (036–037).**

## 5. Wording, labels and display

- **The header's name button reads "Tolman Brockhouse — your hero, look at the sheet" on every screen.** All game long I took it for a stuck notification.
- **The session and adventure seals were stale after reopening the next day (131–133).** They kept showing "1 session · 1 adventure" until a later render showed 2 · 2. The "Your saga" box still named the finished mead errand (127, 132). "Start a session" was offered in the middle of session 1 (127).
- **The session-end recap says "Your Chronicle holds the thread" (130).** The app calls it the Journal everywhere else.
- **The errand is printed twice in a row at the start of adventure 2 (134):** "Your errand: …" and then "Why you are leaving again: …".
- **The home arrival shows no dice for the arrival roll, only "The road took its toll: +2 Fatigue" (110).** On the Bree arrival, the Fatigue explanation was replaced by the Ill-Fortune line (061).
- **"Travel 12/12" with an Eye (060): I could not tell from the screen whether the roll succeeded.** The ledger says success.
- **"Short Cut — the Short Cut takes its course" after Let it happen (108) does not say whether I gained the day.**
- **Fellowship Phase step 2 (115):** "Marginal interference (−1 Shadow)" is pre-ticked. "Gained Dark Lord's attention (−3 Shadow)" reads as if drawing Sauron's notice washes Shadow away.
- **The undertaking checkboxes have no label of their own (120):** a screen reader hears only "checkbox".
- **There is no way to end the saga from the location's More list (143).** "End the tale here" appears only at home, or behind the small "Your campaign" link. I went home to end it.
- **The end dialog repeats the end screen behind it word for word (147).** It points to "Menu → Your heroes → New" although the screen has its own Start a new hero button. The Eye chip stays in the header after the end.
- **A stray word "Go" appears at the bottom of every page's text.** It comes from the floating action bar; it was never visible as a button.

## Not covered

- Combat beyond one ordinary foe: no Wound, no knock-out or Dying, no Piercing Blow taken, no Protection roll.
- Shadow beyond 1: no Miserable, no Bout of Madness.
- Spending Valour or Wisdom, and Rewards or Virtues after creation.
- Yule; Moria; mounted or forced-march travel; perilous areas; the map picker; the Oracle tool page; Dice and Rules tools.
- Whether the oracle's prose was any good: I only checked that play always had somewhere to go.
