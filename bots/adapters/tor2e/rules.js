/* tor2e rules inventory — every rule the bots could check, written from the RULEBOOK (The One Ring
   2nd Edition: Core Rules, Strider Mode, Moria) and the owner's rulings recorded in CLAUDE.md,
   never from the referee. status:
     checked — referee.js (or index.js) has a check; it reports through ctx.verify(bot, id, findings)
     gap     — a real rule the bots do not check yet; `why` says what is missing
     manual  — judgement or story, not something a bot can work out
   A pass "covers N of M rules" — the report's matrix says which ones ran. */
module.exports = [
  // ---- Action resolution (Core Rules) ----
  { id: "feat-die", status: "checked", cite: "Rulebook — Core Rules, Action Resolution",
    rule: "The Feat die is a twelve-sided die: 1 to 10, the Eye and the Gandalf Rune, each as likely." },
  { id: "success-die", status: "checked", cite: "Rulebook — Core Rules, Action Resolution",
    rule: "A Success die is a six-sided die, 1 to 6, each as likely." },
  { id: "feat-favour", status: "checked", cite: "Rulebook — Core Rules, Action Resolution, p. 20",
    rule: "Favoured: roll two Feat dice and keep the better (the Rune best, the Eye worst); Ill-Favoured: keep the worse; a normal roll uses one." },
  { id: "feat-eye-rune", status: "checked", cite: "Rulebook — Core Rules, Action Resolution",
    rule: "For a hero the Eye counts 0 on the Feat die and the Gandalf Rune is an automatic success." },
  { id: "roll-total", status: "checked", cite: "Rulebook — Core Rules, Action Resolution",
    rule: "The total is the Feat die plus every Success die; the roll succeeds when the total is at least the Target Number." },
  { id: "success-icons", status: "checked", cite: "Rulebook — Core Rules, Action Resolution, p. 18 (Special Success, p. 19)",
    rule: "A 6 on a Success die is a success icon (✦); one icon is a great success, two an extraordinary one." },
  { id: "weary", status: "checked", cite: "Rulebook — Core Rules, Conditions, p. 22; Endurance, p. 69",
    rule: "A Weary hero's Success dice showing 1, 2 or 3 count 0. A hero is Weary when the condition is set or when Endurance is at or below Load + Fatigue." },
  { id: "miserable-eye", status: "checked", cite: "Rulebook — Core Rules, Conditions, p. 22",
    rule: "A Miserable hero who rolls the Eye on the Feat die fails automatically." },
  { id: "despair", status: "checked", cite: "Rulebook — Core Rules, Shadow (Despair), p. 137",
    rule: "When Shadow + Scars reach Max Hope, every Feat roll is Ill-Favoured (a Favoured roll cancels to normal)." },
  { id: "foe-feat", status: "checked", cite: "Rulebook — Core Rules, Adversaries",
    rule: "An adversary reads the Feat die the other way round: the Eye is its automatic success, the Rune counts 0; no hero condition (Weary, Despair) applies to it." },
  { id: "hope-spend", status: "gap", cite: "Rulebook — Core Rules, Action Resolution",
    rule: "A hero about to roll may spend 1 Hope for +1 Success die (+2 when Inspired), one point per roll.",
    why: "the roll ledger records the dice rolled but not the skill rating or the Hope spent, so the referee cannot tell an extra die from a missing one" },
  { id: "attribute-tn", status: "checked", cite: "Rulebook — Core Rules, Attributes, p. 18; Strider Mode",
    rule: "An Attribute TN is 20 − its rating; in Strider Mode 18 − rating (before standing adjustments such as Prowess)." },
  { id: "skill-dice", status: "gap", cite: "Rulebook — Core Rules, Skills",
    rule: "A skill roll uses one Success die per rank of the skill (plus a Useful Item's or a Blessing's dice).",
    why: "the ledger does not carry the rating the roll was made from" },

  // ---- Making a hero (Core Rules) ----
  { id: "attr-sets", status: "checked", cite: "Rulebook — Core Rules, Heroic Cultures, pp. 28–29",
    rule: "A hero's three Attributes come from one of the culture's six sets, which each add up to 14; Rangers of the North (Kings of Men) and High Elves of Rivendell then add 1 to one Attribute." },
  { id: "derived-stats", status: "checked", cite: "Rulebook — Core Rules, Heroic Cultures, p. 28; Peoples of Wilderland; Moria, p. 187; Rivendell",
    rule: "Max Endurance = Strength + the culture's number, Max Hope = Heart + the culture's number, Parry = Wits + the culture's number (Bardings 20/8/12, Durin's Folk 22/8/10, Lindon 20/8/12, Hobbits 18/10/12, Bree 20/10/10, Rangers 20/6/14; Beornings 22/6/12; and, where the books' text came through clean, Mirkwood Parry 14, Woodmen and Nogrod Endurance 22, High Elves Endurance 22 and Hope 6)." },

  // ---- Combat (Core Rules) ----
  { id: "attack-tn", status: "checked", cite: "Rulebook — Core Rules, Combat (Attack Roll), p. 98",
    rule: "A hero's attack TN is the hero's Strength TN plus the foe's Parry." },
  { id: "attack-damage", status: "checked", cite: "Rulebook — Core Rules, Resolving Attacks, p. 98",
    rule: "A hit costs the foe the weapon's Damage in Endurance (never below 0)." },
  { id: "foe-attack-tn", status: "checked", cite: "Rulebook — Core Rules, Combat, p. 98; Opening Volleys, p. 94",
    rule: "An adversary's attack TN is the hero's Parry plus shield; against an Opening Volley of missiles the shield counts twice; a Fend Off spent this round adds to the Parry (Axes and Brawling +1, Swords +2, Spears +3 per ✦)." },
  { id: "foe-stance-dice", status: "checked", cite: "Rulebook — Core Rules, Close Quarters Rounds (Stances), pp. 95–96; Special Damage",
    rule: "The hero's stance moves a close-combat attacker's dice: Forward +1 Success die, Defensive −1 (a ranged attack is not changed); a foe pushed back by a Shield Thrust this round loses 1 die." },
  { id: "special-damage", status: "gap", cite: "Rulebook — Core Rules, Special Damage (Pierce), p. 99",
    rule: "Each ✦ on a successful attack buys one result: Heavy Blow (extra Endurance loss equal to Strength, +1 two-handed), Fend Off, Pierce (Swords +1, Bows +2, Spears +3 to the Feat die, up to 10) or Shield Thrust (Strength above the foe's Attribute Level: the foe loses 1d for the round, once per foe).",
    why: "the bots do not spend ✦ yet; the harness (links spec) checks each result" },
  { id: "foe-damage", status: "checked", cite: "Rulebook — Core Rules, Resolving Attacks, p. 98",
    rule: "An adversary's hit costs the hero its Damage in Endurance (never below 0); a hero who chooses to be knocked back (once a round, Core Rules, Special Damage) loses half, rounding up." },
  { id: "lone-hero-falls", status: "checked", cite: "Owner's ruling 2026-11-29 (after Moria p.212)",
    rule: "When a lone hero drops to 0 Endurance in a fight, the fight ends with them." },
  { id: "piercing-blow", status: "gap", cite: "Rulebook — Core Rules, Piercing Blows, p. 99",
    rule: "A 10 or the Rune on the attacker's Feat die (the Eye for an adversary) with a hit is a Piercing Blow: the target rolls Protection against the weapon's Injury, and a failure is a Wound.",
    why: "the attack ledger does not link the Protection roll to the blow that caused it" },
  { id: "unconscious", status: "gap", cite: "Rulebook — Core Rules, Endurance, p. 69; Wounds, p. 101",
    rule: "At 0 Endurance a hero is unconscious and cannot act; a second Wound (or a Grievous Injury) makes them Dying.",
    why: "the bots see the refusals but no check compares the condition with the rule yet" },

  // ---- Wounds and healing (Core Rules) ----
  { id: "first-aid-once", status: "gap", cite: "Rulebook — Core Rules, Wounds and Healing, p. 101",
    rule: "A hero may be given a successful First Aid only once; a failed HEALING roll cannot be repeated until a day has passed.",
    why: "covered by the harness (links spec), not by a bot check" },
  { id: "dying-save", status: "gap", cite: "Rulebook — Core Rules, Wounds and Healing (Dying Heroes), p. 101",
    rule: "A Dying hero must receive a successful HEALING roll within about an hour or they die.",
    why: "covered by the harness (links spec), not by a bot check" },
  { id: "prolonged-rest", status: "gap", cite: "Rulebook — Core Rules, Resting, p. 71",
    rule: "A Prolonged Rest restores all Endurance, or STRENGTH points if Wounded.",
    why: "the bots rest, but no check reads Endurance before and after" },

  // ---- Journeys ----
  { id: "journey-days", status: "gap", cite: "Rulebook — Core Rules, End of the Journey, pp. 110–111",
    rule: "Days = hexes + 1 per hard-terrain hex; halved (rounding up) on horseback; a forced march counts a day for each two hexes, +1 Fatigue per day.",
    why: "the journey is checked by invariants and phone-to-phone agreement, not against this formula" },
  { id: "moria-march", status: "gap", cite: "Rulebook — Moria, Make Marching Tests, p. 34",
    rule: "In Moria a failed TRAVEL roll covers 2 miles, a success 6 + 2 per ✦.",
    why: "the march result is not in the ledger" },

  // ---- Shadow and the Eye ----
  { id: "eye-awareness", status: "gap", cite: "Rulebook — Strider Mode, the Eye of Mordor",
    rule: "Eye Awareness rises by 1 whenever a hero's roll outside combat shows the Eye.",
    why: "the ledger does not carry Eye Awareness before and after the roll" },
  { id: "hunt-threshold", status: "gap", cite: "Rulebook — Core Rules, the Eye of Mordor; Moria, p. 201",
    rule: "Hunt thresholds: Free 20, Border 18, Wild 16, Shadow 14, Dark 12; Moria's own base is 14.",
    why: "not read by the bots" },

  // ---- Fellowship Phase ----
  { id: "fp-hope", status: "gap", cite: "Rulebook — Core Rules, the Fellowship Phase, p. 119",
    rule: "Each Fellowship Phase restores Hope equal to HEART; Yule restores it all.",
    why: "the bots run the phase but no check reads Hope before and after" },

  // ---- Judgement ----
  { id: "oracle-reading", status: "manual", cite: "Rulebook — Strider Mode, the Telling and Lore tables",
    rule: "What a Telling or Lore answer means in the story.",
    why: "a reading of the story, not a number" },
  { id: "foe-choice", status: "manual", cite: "—",
    rule: "Which adversaries a scene calls for.",
    why: "the app's foe suggestion is advice; no table decides it" },
];
