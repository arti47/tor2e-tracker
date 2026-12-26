# Solo playthrough record — TOR2E Tracker

A first-time player builds a hobbit by hand (Tolman Brockhouse, Hobbits of the Shire, Warden, patron Bilbo), chooses **On my own**, and plays two sessions to the end of the saga.

- Phone 390×844 (deviceScaleFactor 1), full-page screenshots `NNN.png`; tablet 820×1180 `NNN-tablet.png` at key moments.
- Each `NNN.txt`: goal, what was tapped and why, what confused me, the open dialog, the full visible text (innerText) and the buttons on that screen, the driver log, the screen after, and any roll the app recorded (its roll ledger).
- Taps were made by **visible label only** (a few picture-only buttons by their spoken name, marked `aria` in the driver log). App functions were never called to move the game; a few read-only checks of saved values are mentioned in findings.md.
- Fresh first launch with empty storage; service worker and Firebase blocked as in the test harness; the tutorial offer was NOT suppressed and the Hope question was NOT turned off.
- Session 2 = the browser page and context were closed and reopened with the clock moved forward one day.
- `_journal_dump.txt` = the whole journal as stored at the end (oldest first), for checking the record.

See **findings.md** for problems.

| Step | Tablet | Summary |
|---|---|---|
| | | **Session 1 — first launch and hero creation (by hand)** |
| [001](001.txt) | [tablet](001-tablet.png) | First launch: hero picker; chose I'll make my own |
| [002](002.txt) | [tablet](002-tablet.png) | Build wizard step 1; opened the Culture pick sheet |
| [003](003.txt) |  | Culture sheet; chose Hobbits of the Shire |
| [004](004.txt) |  | Chose attribute Set 1; pressed Apply Culture Defaults |
| [005](005.txt) |  | Opened the Calling pick sheet |
| [006](006.txt) |  | Chose Warden calling and Bilbo Baggins as patron |
| [007](007.txt) |  | Pressed Apply Calling Defaults and Apply Patron |
| [008](008.txt) |  | Confirm Patron dialog; chose Choose this Patron |
| [009](009.txt) |  | Patron recap dialog (Got it); Next to step 2 |
| [010](010.txt) |  | Combat Proficiencies: Swords rank 2, +1 Bows |
| [011](011.txt) |  | Next to step 3 Previous Experience |
| [012](012.txt) |  | Spent Previous Experience: Athletics, Awareness, Travel, Healing, Scan, Explore, Lore |
| [013](013.txt) |  | Next to step 4 Favoured skills |
| [014](014.txt) |  | Favoured skills: kept Stealth, Awareness, Healing; Next |
| [015](015.txt) |  | (attempt failed: driver could not tap the plain-text feature row; retried in 016) |
| [016](016.txt) |  | Back to step 5 via the step dots; picked Keen-eyed and Merry |
| [017](017.txt) |  | Next to step 6 Useful Items |
| [018](018.txt) |  | (attempt failed: driver could not match the whole line; retried in 019) |
| [019](019.txt) |  | Useful Items: Balm to soothe pain, Sunstone |
| [020](020.txt) |  | Next to step 7 Starting gear |
| [021](021.txt) |  | Step 7: Equip gear on Hero → Gear |
| [022](022.txt) |  | Gear: opened the weapon picker |
| [023](023.txt) |  | Weapon picker: Short Sword |
| [024](024.txt) |  | Gear: added a Bow |
| [025](025.txt) |  | Opened the armour picker |
| [026](026.txt) |  | Armour: Leather Shirt |
| [027](027.txt) |  | Gear equipped; back to the Build tab |
| [028](028.txt) |  | Scrolled up; opened Build |
| [029](029.txt) |  | Next to step 8 Starting Reward |
| [030](030.txt) |  | Step 8 Starting Reward: picked Keen |
| [031](031.txt) |  | Apply Keen to Short Sword |
| [032](032.txt) |  | Next to step 9 Starting Virtue |
| [033](033.txt) |  | Starting Virtue: Hardiness |
| [034](034.txt) |  | Followed checklist link to name the hero (Character tab) |
| [035](035.txt) | [tablet](035-tablet.png) | Edit Name & background: name Tolman Brockhouse, male, age 33, Safe Haven Hobbiton |
| [036](036.txt) |  | Pressed Done on the edit form |
| | | **Session 1 — the saga begins at Hobbiton** |
| [037](037.txt) | [tablet](037-tablet.png) | Hero sheet (You page) of Tolman Brockhouse; went to Story |
| [038](038.txt) |  | Story screen before the saga: pressed Begin |
| [039](039.txt) |  | How will you play? → On my own |
| [040](040.txt) | [tablet](040-tablet.png) | Begin your saga: wrote the reason to set out; Begin the saga |
| [041](041.txt) | [tablet](041-tablet.png) | Story at Hobbiton: claimed the patron milestone, dismissed the lesson, Hear the news |
| [042](042.txt) |  | Opened the journal feather on the news beat |
| [043](043.txt) |  | Journal line about the rumour saved |
| | | **Session 1 — the journey to Bree (full journey, 2 events)** |
| [044](044.txt) |  | Set out |
| [045](045.txt) |  | Set out: chose Bree |
| [046](046.txt) |  | How far: By the map — 8 stretches |
| [047](047.txt) |  | Road kind: Dangerous lands — the full journey |
| [048](048.txt) |  | Is there a road? All the way |
| [049](049.txt) | [tablet](049-tablet.png) | On the road to Bree 0/8: Got it, Travel on |
| [050](050.txt) |  | Hope question on Travel roll: Roll without it |
| [051](051.txt) |  | Travel roll 20 vs 12 (4 stretches); Got it; Something happens |
| [052](052.txt) | [tablet](052-tablet.png) | Journey event Ill Choices: Roll Explore |
| [053](053.txt) |  | Hope question: Spend 1 Hope (+2d) on Explore |
| [054](054.txt) |  | Explore 17 vs 13 success; Travel on |
| [055](055.txt) |  | Hope question: Roll without it (Travel) |
| [056](056.txt) |  | Travel 17 vs 12, 8/8 stretches; Read on |
| [057](057.txt) |  | Bree in sight; Something happens (second event) |
| [058](058.txt) |  | Second event Despair: Roll Explore without Hope |
| [059](059.txt) |  | Explore 12 vs 13 failed: +1 Shadow (Eye 0→1 silently); Got it; We have arrived |
| | | **Session 1 — at Bree: council, long task, search** |
| [060](060.txt) |  | Arrival Travel roll: Spend 1 Hope (+2d) |
| [061](061.txt) | [tablet](061-tablet.png) | Arrived at Bree (Travel 12 vs 12, Eye; +2 Fatigue); rolled Ill-Fortune; claimed journey milestone |
| [062](062.txt) |  | Wrote journal line: the Sunstone cracked |
| [063](063.txt) |  | Claimed journey milestone; Look around in Bree |
| [064](064.txt) |  | Look around: Bolster · Beautiful · Duty; opened More |
| [065](065.txt) |  | More choices; Win someone over (Council) |
| [066](066.txt) | [tablet](066-tablet.png) | Council set-up: topic, Reasonable (3), Open; Begin Council |
| [067](067.txt) | [tablet](067-tablet.png) | Council introduction: Roll Riddle |
| [068](068.txt) |  | Hope question: Roll without it (Riddle intro) |
| [069](069.txt) |  | Council: Persuade with Hope |
| [070](070.txt) |  | Council: Song without Hope |
| [071](071.txt) |  | Song with a Rune (success); Roll Fortune |
| [072](072.txt) |  | Fortune: a moment of comfort; Council: Riddle without Hope |
| [073](073.txt) |  | Council won (Riddle 25 vs 13, +2); Done — you won them over |
| [074](074.txt) |  | Council done screen; Back to the story |
| [075](075.txt) |  | Claimed council milestone; Yes or no? (Oracle) |
| [076](076.txt) |  | Oracle question typed |
| [077](077.txt) |  | Odds: Middling |
| [078](078.txt) |  | Oracle: NO; More → A long, hard task |
| [079](079.txt) |  | Endeavour set-up: dig out the cellar, Laborious (6), 5 tries, Hazardous; Begin |
| [080](080.txt) |  | Long task board; Another skill |
| [081](081.txt) |  | Long task: +1d roleplay bonus, Athletics |
| [082](082.txt) |  | Long task: Awareness with Hope |
| [083](083.txt) |  | Long task: Craft (from the full list) |
| [084](084.txt) |  | Long task: Awareness with Hope (4th try) |
| [085](085.txt) |  | Long task: last try, Awareness without Hope |
| [086](086.txt) |  | Long task failed 4/6 (Awareness 8 vs 15); Close (Failure with Woe) |
| [087](087.txt) |  | Long task done screen; Back to the story |
| [088](088.txt) |  | Oracle: Is the broken cellar quiet and empty? Likely |
| [089](089.txt) |  | Oracle: YES; Try something |
| [090](090.txt) |  | Try something → Search the place, with Hope |
| [091](091.txt) |  | Journal line: found the jar through a gap |
| | | **Session 1 — the road home (full journey, event, fight with a Wild Wolf)** |
| [092](092.txt) |  | Scan 17 vs 13 success (found the jar); Head home |
| [093](093.txt) |  | Road home: The way we came — travel it in full |
| [094](094.txt) |  | Road home: Travel on, no Hope |
| [095](095.txt) |  | Travel Rune (4 stretches); Not this time; Something happens |
| [096](096.txt) | [tablet](096-tablet.png) | Journey event Terrible Misfortune: Roll Hunting with Hope |
| [097](097.txt) |  | Hunting 16 vs 15 success; Something attacks! |
| [098](098.txt) |  | Add Adversary: suggested Wild Wolf; Fight it |
| [099](099.txt) | [tablet](099-tablet.png) | Fight round 1: Got it, Forward stance, tap the Wild Wolf |
| [100](100.txt) |  | Attack without Hope |
| [101](101.txt) |  | Hit (16 vs 15) for 3; spend ✦ on Heavy Blow |
| [102](102.txt) |  | Wolf hits (29 vs 17); Take it (−3) |
| [103](103.txt) |  | Round 2: tap the wolf, Spend Hope |
| [104](104.txt) |  | Round 2 hit with 2 ✦; Heavy Blow |
| [105](105.txt) |  | Fight won (2 rounds); declined combat milestone; Make camp |
| [106](106.txt) |  | Road home: Travel on (second leg) |
| [107](107.txt) |  | Travel 18 vs 12; Read on; Something happens |
| [108](108.txt) |  | Journey event Short Cut: Let it happen |
| [109](109.txt) |  | Short Cut let pass; Home safe |
| | | **Session 1 — home, Fellowship Phase, hero sheet, journal, ending the session** |
| [110](110.txt) |  | Arrival home Travel roll, no Hope |
| [111](111.txt) | [tablet](111-tablet.png) | Home at Hobbiton (+2 Fatigue); claimed patron mission milestone |
| [112](112.txt) |  | Journal line: Bilbo's mead delivered |
| [113](113.txt) |  | Home: Take a Fellowship Phase |
| [114](114.txt) | [tablet](114-tablet.png) | FP step 1: Ordinary; Next |
| [115](115.txt) |  | FP step 2: Hope 8→14 preview, Shadow: None; Rest and continue |
| [116](116.txt) |  | FP step 3 (pools SP 4, AP 2); Spend Skill Points |
| [117](117.txt) |  | Spend SP: Hunting → 1 (4 pts) |
| [118](118.txt) |  | Hunting raised (SP 0); Spend Adventure Points |
| [119](119.txt) |  | AP: nothing affordable; Close; Next to step 4 |
| [120](120.txt) | [tablet](120-tablet.png) | FP step 4: chose Gather Rumours and Meet Patron |
| [121](121.txt) |  | Complete Fellowship Phase |
| [122](122.txt) |  | After FP: Oracle for Gather Rumours (Likely) |
| [123](123.txt) |  | Oracle YES (rumour); open Hero |
| [124](124.txt) | [tablet](124-tablet.png) | Hero sheet (You/Skills/Arms); open Journal |
| [125](125.txt) | [tablet](125-tablet.png) | Journal (13 chapters); wrote a line in the Write box |
| [126](126.txt) |  | Journal: wrote and saved a closing line |
| [127](127.txt) |  | Story → Your campaign (looking for End session) |
| [128](128.txt) |  | Your campaign box; End this session |
| [129](129.txt) |  | End session dialog; End the session |
| [130](130.txt) |  | Closing line written; Write it in my journal |
| [131](131.txt) |  | Session 1 closed recap; Got it (then app closed) |
| | | **Session 2 — app reopened next day; second adventure to Michel Delving (one-roll road)** |
| [132](132.txt) | [tablet](132-tablet.png) | Session 2 opens: Welcome back recap; Begin the next adventure |
| [133](133.txt) |  | Next adventure reason written; Continue |
| [134](134.txt) |  | Adventure 2 begins; claimed milestone; Read on |
| [135](135.txt) |  | Set out → Michel Delving |
| [136](136.txt) |  | 2 stretches; Some risk — one roll |
| [137](137.txt) |  | One-roll road: Travel, no Hope |
| [138](138.txt) |  | Arrived at Michel Delving after one roll; Read on |
| [139](139.txt) |  | Travel 7 vs 12 failed (cost left to the story); journal line: rain-soaked scroll |
| [140](140.txt) |  | Look around at Michel Delving |
| [141](141.txt) |  | Look around: Mourn · Mighty · Path; Try something → Remember a tale of this, with Hope |
| [142](142.txt) |  | Lore 12 vs 13 failed; journal line: thrown out of the scholar's study |
| [143](143.txt) |  | At Michel Delving, looking for the way to end the saga: More |
| | | **Session 2 — quiet road home and ending the saga** |
| [144](144.txt) |  | More (no end option); Head home |
| [145](145.txt) |  | Road home: The way we came — no rolls |
| [146](146.txt) |  | Home again (quiet road, 2 days); declined patron milestone; End the tale here |
| [147](147.txt) |  | End your saga: wrote the last line; Continue |
| [148](148.txt) | [tablet](148-tablet.png) | The tale is told (dialog + end screen); Got it |
| [149](149.txt) | [tablet](149-tablet.png) | End screen: Read the story in your journal |
