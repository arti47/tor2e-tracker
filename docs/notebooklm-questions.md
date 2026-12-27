# Open rule questions for NotebookLM

**How to ask:** send **one question per message**. When all of them went in one message, the notebook answered "not in sources" even for passages it had quoted before. If an answer comes back "not in sources", ask again using the book's own words, or send a photo of the page. **For numbers, a photo of the printed page is best:** the notebook garbles numeric tables (GOTCHA 2).

Paste each answer back with its page number.

1. In Strider Mode, how is a solo hero's Fellowship score set? Is it 3 plus bonuses from Virtues, Cultural Blessings and the Patron, as in the Moria solo rules?
2. Strider Mode's Strider feature makes the hero Inspired on Skill rolls while journeying. Does that apply when a journey is resolved with a single TRAVEL roll instead of the full journey rules?
3. When a journey is resolved with a single TRAVEL roll ("When to use the Journey rules"), what happens if that roll fails?
4. When a hero returns home along the same path without any rolls, do they recover Endurance or Fatigue on the way, or lose anything?
5. Journey events give +1d "along a road". What counts as travelling along a road?
6. In the Moria solo rules, does a Brief or Extended Fellowship Phase heal a Wound or reduce the days an injury needs to mend?
7. In Moria, does the Band make a Fatigue Test after a journey? When?
8. In Moria (p.203), when a Band Endurance Test fails, when is an Injury Severity roll made?
9. Can a ready-made (pre-generated) hero be played in Strider Mode? Must it take Strider Mode's creation changes (extra Previous Experience, TN 18 minus the Attribute)?
10. Can a hero's Attribute ratings ever increase after character creation?
11. In Strider Mode, how much Eye Awareness does a magical display add, and does it depend on how large the display is?
12. How many foes can engage one hero at once, and how does a large creature such as a troll count? (Core Rules p.97)
13. How do opening volleys work at the start of combat: who shoots, against what TN, and what does a shield's Parry bonus do?
14. Nameless Thing Table 8 (Fell Abilities): what happens if the same Fell Ability is rolled twice?
15–20. Ask one at a time, or better, photograph the bestiary entry: the full stat line of the **Orc Soldier**, **Orc Guard**, **Goblin Archer**, **Wild Wolf**, **Barrow-wight** and **Marsh-dweller** (Attribute Level, Endurance, Might, Hate or Resolve, Parry, Armour, each attack with its rating, Damage and Injury, and Fell Abilities).
21. **Starter Set weapons:** the Starter Set booklet is not in the notebook. Photograph the weapons section of each of the eight Starter Set hero sheets.
22. In the Moria solo campaign, does Strider Mode's "Inspired on all Skill rolls while journeying" also apply to a Moria journey, or does Moria replace Strider Mode's journey rules? *(from the 2026-12-10 sweep)*

## For the play bots' rules checks (2026-12-14)

Send one per message. Each asks for the page so the bots can cite it ("Rulebook — <chapter>, p. N").

**Page numbers (Core Rules unless named):**

23. What does the Feat die show, and on which page are its faces (1–10, the Eye, the Gandalf Rune) described?
24. What does a Success die show, and on which page is it described?
25. When a Player-hero rolls the Eye of Sauron on the Feat die, what is its value, and what does the Gandalf rune do? Give the page.
26. How is the result of a roll worked out — the Feat die plus the Success dice against the Target Number? Give the page.
27. What is a success icon (✦) on a Success die, and what are a great success and an extraordinary success? Give the page.
28. What does the Weary condition do to Success dice, and when is a Player-hero Weary? Give the page.
29. What happens when a Miserable Player-hero rolls the Eye on the Feat die? Give the page.
30. How do adversaries read the Feat die — what do the Eye and the Gandalf rune mean for them? Give the page.
31. When may a Player-hero spend Hope on a roll, what does it give, and what does being Inspired change? Give the page.
32. How many Success dice does a skill roll use? Give the page.
33. How are a hero's Attributes chosen from their Heroic Culture's sets? Give the page.
34. How are a hero's maximum Endurance, maximum Hope and Parry worked out from the Attributes and the culture? Give the page.
35. What is the Target Number for a Player-hero's attack roll? Give the page.
36. When a Player-hero's attack hits, how much Endurance does the adversary lose? Give the page.
37. What is the Target Number for an adversary's attack against a Player-hero, and how does a shield count against an opening volley? Give the page.
38. How do the Forward and Defensive stances change an adversary's attack roll? Give the page.
39. When an adversary hits a Player-hero, how much Endurance is lost? Give the page.
40. What is a Piercing Blow, and what happens to the target? Give the page.
41. What happens to a Player-hero at 0 Endurance, and when are they Dying? Give the page.
42. How many days does a journey take — hexes, hard terrain, travelling mounted, a forced march? Give the page (End of the Journey).
43. Strider Mode: when does Eye Awareness rise by 1 on a roll? Give the page.

**Numbers (a photo of the culture's page is best):**

44. Beornings: maximum Endurance = Strength + ?, maximum Hope = Heart + ?, Parry = Wits + ? (Peoples of Wilderland). Give the page.
45. Elves of Mirkwood: the same three numbers. Give the page.
46. Woodmen of Wilderland: the same three numbers. Give the page.
47. Dwarves of Nogrod and Belegost: the same three numbers. Give the page.
48. High Elves of Rivendell: the same three numbers. Give the page.

**Wording:**

49. Character Lifepaths: what die is rolled to pick a backstory, and what does the book call it?
50. Moria, Mission Planning: what does the book call the group sent on a mission and its size — a party, a company, a band?

**Answered 2026-12-14 (one message, the notebook's own reading):** pages for 13 rules went into `bots/adapters/tor2e/rules.js` (success icons p. 18, Special Success p. 19; Weary p. 22 and p. 69; Miserable p. 22; Heroic Cultures pp. 28–29; attack TN, damage and a foe's TN p. 98; Opening Volleys p. 94; stances pp. 95–96; Piercing Blows p. 99; 0 Endurance p. 69, Wounds p. 101; journey days pp. 110–111). The Feat die, Success die and the first rules of action resolution came back with no page ("before p. 18"), and so did Strider's Eye Awareness. **Supplement cultures:** Beornings 22/6/12 came through clean; the others only in part (Mirkwood Parry 14; Woodmen and Nogrod Endurance 22; High Elves Endurance 22 and Hope 6). The rest is garbled, so **photograph the culture pages** (Peoples of Wilderland; Moria p. 187; Rivendell). Every clean number matches the app. **Stances:** Forward/Defensive change only *close-combat* attacks aimed at you; the app now follows that. **Wording:** the Lifepaths book says "roll on the backstory table … six entries" and does not name a d6 die; Moria calls the group a **Band** (Small 1–4, Medium 5–8, Large 9–12), not a party.

## From the expert panel, stage 1 (2026-12-26) — ask one per message

51. Strider Mode: does the Hunt threshold follow the land the hero is standing in at the moment, or the region of the whole adventure? Give the page.
52. Core Rules, Journey Events: when a hero fails a Despair or Ill Choices event roll, may they make a Shadow Test (Valour) against that Shadow? How many Shadow points does Despair give, and how many does Ill Choices give? A photo of the table is best.
53. Strider Mode: does Eye Awareness rise when a solo hero gains Shadow points, or only on an Eye result and on displays of magic? Give the page.
54. Core Rules, Fellowship Phase: does each Calling get one undertaking free of charge? Give the page.
55. Core Rules, Skill Endeavours: what does a failed roll on a Hazardous endeavour cost — a fixed amount, or a consequence the Loremaster chooses? Give the page.

## From the play-together session (2026-12-27) — ask one per message

56. Strider Mode, the Lore Table: to get an Action, an Aspect and a Focus, do you roll the Feat die and a Success die once and read all three words from that one row, or roll separately for each word? Give the page.
