# Play-together session notes (started 2026-12-27)

The owner played a new game on an iPhone with Claude coaching one step at a time. Every problem, confusion or question is written down here as it happens: what the owner was doing, what they said, what happened, the way around it, and whether it is fixed. At the end these feed the comprehensive list (`docs/lessons-for-game-apps.md`).

Each entry also says whether a bot could have caught it, and what kind of test would have.

## Found by Claude's own test game before coaching (not seen by the owner)

| # | What happened | Fixed? |
|---|---|---|
| P1 | Reloading while a Piercing Blow's question was open dropped the blow: no Protection roll, no Wound. | No |
| P2 | Bree's hex reads as Wild Land, so the foe suggester offered a Hill-troll "in the Wild Lands" at Bree. | No (map data; owner earlier kept Bree as Wild) |
| P3 | Write a Song with an empty title saves the song as "Untitled" without saying so. | Partly: the title box now has *Give me words* |
| P4 | The Fellowship Phase summary lists Fatigue and Endurance but not the Hope that came back. | No |
| P5 | A first fight against two Highway Robbers took a fresh Hobbit from 20 Endurance to 0 in two rounds. | No (rules are right; a first game needs a warning or an easier suggestion) |
| P6 | The battle board's heading reads "Stance?". | No |

## Surfaced by the owner

| # | Doing | Owner said / saw | What happened | Way around / fix | Fixed? | Bot could catch? |
|---|---|---|---|---|---|---|
| S1 | Starting a fresh practice game | Tapped Menu → Heroes → Ready-made heroes and got the first-run "Who will you play?" screen | Probably tapped *New blank hero* (next to it); the first-run screen does the same job | Picked a hero there | n/a (likely a mis-tap; the two rows sit together) | Partly: a UX bot can flag look-alike neighbouring rows |
| S2 | Picking Fimbrethil | *How will you play?* never appeared | The question is skipped once the phone has answered it before; Strider Mode was already on | Checked Menu → Play on your own | Not a bug (setting remembered), but nothing says it was remembered | No: needs a returning-device test |
| S3 | New hero's first Story screen | "Fix to allow me erase the previous journey" — the screen said *Welcome back… you are on the road to Hall 8* (another hero's Moria game) | The Story screen's lines lived in memory and were not cleared when the hero changed | **Fixed (v225):** the lines belong to one hero (`_playFeedOwn`) | Yes | Yes, with a test that switches heroes and reads the Story screen; no existing test switched heroes mid-session |
| S4 | Scrolling the Story screen on iPhone | (screenshots) the folded header sat under the clock: portrait over "08:59", name hidden | The folded header ignores the iPhone status bar in home-screen app mode | Scroll up to unfold it | No | No: headless browsers have no status bar / safe area; needs a real phone or a safe-area emulation |
| S5 | *How far is it?* | (screenshot) five identical red buttons | The usual answer (*By the map*) does not stand out | Coached: pick By the map | No | Yes: a "one primary per screen" check on dialogs |
| S6 | Setting out | Dialog said "5 stretches", the map caption "0 of 5 hexes" | Two words for one thing | Coached: same thing | No | Yes: a vocabulary check (one term per concept) |
| S7 | After the Travel roll | "Why need to tap something happens after the travel roll? Is this correct" | It is the rule (the Travel roll decides how far you get before the next event), but the app never says so | Explained | No | No: needs a first-time reader (understanding bots) |
| S8 | At a road event | "There is no spark I can roll on to get ideas on what happened?" | A road event had only the feather; no Oracle words | **Fixed (v226):** *Words* / *Name* on every Story line, and *Give me words / a name* on council, task, battle objective, History, Journey tool, Fellowship undertakings, saga-end prompts and the Loremaster console | Yes | No: a bot cannot want an idea; needs a human or an AI player asked to imagine the scene |
| S9 | (found while preparing the fix for S8) | — | Reopening the app at an unanswered road event showed only *Welcome back*; the event's card and its buttons were gone | **Fixed (v227):** the card is shown again on return | Yes | Yes, with a reload-mid-moment test; no test reloaded at a pending event |
| S10 | After *Let it happen* on a Short Cut | "What does this mean" (circled: "Without the roll you do not get it (−1 day off the journey)") | Reads like a penalty. It means the day you would have saved is not saved; nothing is lost. The *Words* answer under it was also partly covered | Explained | No | No: needs a first-time reader (understanding bots); the words are correct, only unclear |
| S11 | Third roll of the game (a failed Travel roll) | (screenshot) the *A roll* lesson card appeared now | The lesson that explains rolls arrived after two Travel rolls had already been made and read; it waited behind other boxes (one box at a time) | Explained the roll in chat | No | Yes: a first-run walk that asserts each lesson shows at its first moment, not later |
| S12 | Feather on a successful road-event roll | "Strange wording" (prompt: *How did you do it?*) | The prompt is the generic success prompt; it does not name the event (tracking the lost quarry), so it reads oddly | Explained, suggested a line | No | Partly: a check that every quill prompt for an event names what was attempted; judging "strange" needs a reader |
| S13 | Same writing box on iPhone | (screenshot) iOS offered *AutoFill Contact* with the owner's own name above the keyboard | The journal box does not tell the browser it is free text, so iOS guesses it is a name field and offers personal details | Told the owner to ignore the bar | No | Yes: a static check that every free-text box carries `autocomplete="off"` (or a fitting value) |
| S14 | First tap on *Arrive* after saving a journal line | Screen unchanged; second tap worked | Probably the tap landed while the keyboard closed and the page moved; not reproduced | Told to tap again | No | Partly: a test that taps the next card right after saving a quill line on a phone viewport |
| S15 | Arriving at Fornost | (screenshot) no word of a milestone | *Complete a meaningful journey* is claimed during the arrival, its story line is then wiped when Play clears the feed for the new place (`playArrive` → `playClearFeed`); only a brief toast says it | Told the owner in chat | No | Yes: assert that the arrival screen mentions the claimed milestone |
| S16 | First successful roll at Fornost (forcing a barricade) | (screenshot) *Our business here is done: Head home* became the gold card | One success anywhere at the place makes the app suggest the errand is done (`saga.wonAt`), though the story (find the missing Ranger) has barely begun | Coached: stay, the errand is not finished | No | Partly: a check that one roll at a place does not lead with Head home; judging "too soon" needs a reader |
| S17 | Right after a *No — and worse than that* answer | (screenshot) *Our business here is done: Head home — It went your way* still led | The hint keeps saying things went your way after the story has just turned against the hero | Coached: stay | No | Yes: after a bad Oracle answer, assert the hint does not say "It went your way" |
| S18 | Wanting to ask the Oracle again at Fornost | "Where is the button" | *Yes or no?* was a card a minute earlier; when *Head home* took the first slot it moved behind *More*. Cards that move between turns break the player's memory of where things are | Coached: More → Yes or no? | No | Yes: assert core actions (Yes or no?, Try something) keep a stable place, or a check that a card does not vanish from the first four between two consecutive screens of the same step |
| S19 | Reopening the app hours later, mid-scene at Fornost | "I closed the app and the previous window is gone." | The Story screen's lines live only in memory; *Welcome back* quotes the player's last written line, so the two newest results (the Stealth success and the second Oracle twist, *Betray · Deceptive · Enemy*) vanished from the screen. They are still in the Journal, but nothing says so | Told the owner the Journal has them; restated the last answer | No | Yes: reload mid-scene and assert the last few results (or a link to them) are still on the Story screen |
| S20 | Reading *The story so far* after reopening | (screenshot) Oracle lines read "Telling Table (Middling) → NO (extreme result or twist — Eye of Sauron)" | The three twist words the Story screen gave (*Abandon · Corrupted · Curse*, *Betray · Deceptive · Enemy*) were never written to the journal, so after a reload they are gone everywhere; the journal line is in rules language, not story | **Fixed (v228):** the Story screen's answer is now the journal line, in story words, with the twist words; the rules line stays in the Oracle history only | Yes | Yes: after an Eye/Rune Oracle answer on the Story screen, assert its twist words appear in the journal |
| S21 | Trying to add the lost twist words in *The story so far* | "Can't add." (screenshot: the Stealth line had jumped below the second Oracle line, a lone ▲ under it) | A line's *Edit* opens tiny unlabelled ▲ ▼ ✎ × glyphs; the owner pressed ▼ hoping to add, and moved the line instead. There is no "add a line here" in the reading sheet, and after a reload the Story screen's feathers for old lines are gone too, so a player cannot attach a note to an earlier moment | **Fixed (v228):** the tools wrap onto their own line, stay small inside a sheet (each had taken a 266px row, so only ▲ fitted), and read *+ Add a line after · ▲ Up · ▼ Down · ✎ Change it · × Delete*; *Add a line after* works on any line | Yes | Partly: assert every journal tool has a word label and that the reading sheet offers a way to add a line after any entry |

## From the fresh beginners after the spark fix (2 readers, 2 screens: road event, long-task set-up; 0 stuck)

- B1 The feather beside a roll has no words on it, while the new *Words* / *Name* pills do. Not fixed.
- B2 *"Slow going — you still move on"* reads as failing and succeeding at once. Not fixed.
- B3 *Skill Endeavour* / *Endeavour*, *Hazardous*, *Foolish*: words a newcomer would not use; the card also says *A long, hard task*. Not fixed.
- B4 The gold *Read on* pill and a milestone box both seem to want the tap. Not fixed.
- (The packed road-event screen showed the waiting beat, not the event card itself, so the readers did not reach the new pills there.)

## Follow-up questions the owner asked (answers, for the list)

- "Where do the words come from" — the Lore Table in Strider Mode (Feat die → section, Success die → row, Action · Aspect · Focus). Open rule question 56: one row, or a roll per word?
- "Are there other parts of the app where such a function is needed" — 15 places found; all but three minor ones now have it.
