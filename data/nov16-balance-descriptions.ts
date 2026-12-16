import { UltraEgoRivalryDescription } from './ultra-rivalry-description';

export const misalignedStarsEffect = 'Includes Anticipation. Opposing attacks deal 10% less damage. Remembers each opposing move that hits the holder for the rest of the battle, including across switches. Once per turn, a repeat attack deals half damage and heals 1/4 max HP if the holder survives. The first repeat of a remembered attack after switching back in heals 1/8 instead. A repeat targeted status move is blocked without healing. Each multihit attack counts as one use. Against Ultra Ego and Ultra Instinct, the holder ignores their matchup damage bonuses, protection and positive stat stages they grant. Ultra ability bypass cannot stop the Stars.';

/** Current wording for the approved November 16 balance pass. */
export const November16BalanceDescriptions: Record<string, { name?: string, desc: string, shortDesc: string }> = {
	enviousshadow: {
		shortDesc: 'Sky Fold, Void Veil and Misaligned Stars. Dark/Fairy hits charge Void Volley.',
		desc: 'Void Veil grants Ground and allied attack immunity, protection from Gravity and access to beneficial terrain. Misaligned Stars scouts threats and remembers opposing moves across switches.' + ' ' + misalignedStarsEffect + ' Dark or Fairy attacks that damage opposing HP build Envy once per foe per move. The first charge heals 1/16 max HP. At two charges, the next Void Volley hit steals one stage from the foe’s more boosted offense (Attack on ties), or lowers Sp. Atk by one if neither is boosted. Switching banks charges.' +
			' Sky Fold includes Wind Power. The first single-target non-contact hit deals 40% less damage. ' +
			'The next attack ignores screens and defensive boosts. Psychic becomes Thin Ice Breaker, targeting the lower defense. ' +
			'When empowered it breaks screens and rises from 90 to 110 BP. After two turns a Flying or Psychic hit restores the guard.',
	},
	racingspirit: {
		shortDesc: "Rock Head + Flash Fire.",
		desc: "Prevents move recoil except Struggle. Includes Flash Fire: absorbs Fire moves for a 1.5× Fire Boost, with its usual field effects.",
	},
	soulforgedarmor: {
		shortDesc: "Flash Fire; takes 20% less damage from super-effective attacks.",
		desc: "Super-effective attacks deal 20% less damage. Includes Flash Fire: absorbs Fire moves for a 1.5× Fire Boost, with its usual field effects.",
	},
	soulpyre: {
		shortDesc: "Infiltrator; heals after foe burn damage. Ghost hits weaken burned foes.",
		desc: "Bypasses Substitute, screens, Safeguard and Mist. Heals 1/8 max HP at turn end if a foe took burn damage. Once per turn, a Ghost hit lowers an already-burned foe’s Sp. Def by 1.",
	},
	soulsiphon: {
		shortDesc: "Flash Fire. Fire/Ghost hits drain and block healing. Foe burns heal; Ghost hits weaken burned foes.",
		desc: "Includes Flash Fire and its field effects. Fire or Ghost hits to opposing HP block healing through the next turn and restore one third of damage dealt, capped at 1/6 max HP per turn. Delayed attacks do not trigger this effect. Draining moves only grant their own healing. If any foe takes burn damage, a separate heal restores 1/8 max HP at turn end, once across all foes. Once per turn, a damaging Ghost hit lowers an already-burned surviving foe’s Sp. Def by 1.",
	},
	heatreservoir: {
		shortDesc: "First Armor Cannon preserves Sp. Def and shields the next entry from hazard damage.",
		desc: "Once per entry, Armor Cannon lowers only Defense and protects Armarouge from hazard damage the next time it enters. Sticky Web and Toxic Spikes still apply.",
	},
	flashfire: {
		shortDesc: "Absorbs Fire for a 1.5× Fire Boost that carries through Mega Evolution.",
		desc: "Absorbing a Fire move grants Fire Boost, multiplying Fire attacks by 1.5. The boost carries through Mega Evolution and clears on switching. Burning or grounded Volcanic grants it at turn end. Infernal Eclipse grants a temporary charge while the field lasts. Cold Eclipse disables Fire absorption.",
	},
	stalwart: {
		shortDesc: "Moves ignore redirection and hit through Substitute.",
		desc: "Moves ignore redirection and bypass the target’s Substitute. On entry in New World, Starlight Arena, Fairy Tale or Chessboard, raises Sp. Atk by 1.",
	},
	petalrhythm: {
		name: "Petal Rhythm", shortDesc: "The first successful dance each entry restores 1/8 max HP.",
		desc: "The first dance the user successfully performs after switching in restores 1/8 of its maximum HP. Dances copied with Dancer count.",
	},
	splintershell: {
		name: "Splinter Shell", shortDesc: "Blocks critical hits. Contact KOs trigger Aftermath.",
		desc: "Prevents critical hits. A foe that knocks out the holder with a contact move loses 1/4 of its maximum HP, or 1/2 on Corrosive Mist. Damp prevents this damage.",
	},
	ballastplating: {
		name: "Ballast Plating", shortDesc: "Body Press, Heavy Slam and Gyro Ball have 1.2× power.",
		desc: "Multiplies the base power of Body Press, Heavy Slam and Gyro Ball by 1.2.",
	},
	pollenbloom: {
		shortDesc: "Thick Fat + Aroma Veil.",
		desc: "Halves the attacking stat of incoming Fire and Ice moves and protects against hail. Aroma Veil protects the holder and its allies from attraction and move restrictions.",
	},
	sunsovereign: {
		shortDesc: "Drought + Infernal Dominion + White Smoke.",
		desc: "White Smoke and Infernal Dominion work alongside its Drought passive. White Smoke blocks opposing stat drops. On Volcanic Field or Dragon's Den, entry raises Attack and Sp. Atk by 1. Stealth Rock deals no damage to the holder. A direct Fire hit clears sand and grants Molten Guard once per turn to cap the next opposing Rock hit at neutral effectiveness.",
	},
	stormpower: {
		shortDesc: "Rain boosts Attack and Sp. Atk by 1.5×. Costs 1/8 max HP each rain turn.",
		desc: "In rain or heavy rain, Attack and Sp. Atk are multiplied by 1.5. The holder loses 1/8 of its maximum HP at the end of each rain turn.",
	},
	ancientbloom: {
		shortDesc: "Verdant Monarch + Friend Guard; field bonuses and 1.1× accuracy.",
		desc: "Thick Fat and Aroma Veil protect the holder. Aroma Veil protects allies from move restrictions, and Friend Guard reduces damage to allies by 25%. Fairy Tale, New World, Cold Eclipse and Starlight Arena entry grant +1 Defense and Sp. Def. The latter three grant 1.5× move power. All moves have 1.1× accuracy.",
	},
	toxicbloom: {
		shortDesc: "Verdant Monarch + Toxic Sink; 1.1× accuracy.",
		desc: "Includes Thick Fat, Aroma Veil and Toxic Sink. All moves have 1.1× accuracy.",
	},
	"prismscale": {
		"desc": "Friend Guard reduces attack damage to allies by 25%. Swift Swim boosts Speed in rain and its supported water fields.",
		"shortDesc": "Friend Guard + Swift Swim.",
	},
	"pyrousdominion": {
		"desc": "Earth Eater absorbs other Pokémon’s Ground moves and heals 1/4 max HP, with 1/16 healing each turn on Cave and Desert. Limber prevents and cures paralysis and prevents opposing or field-based Speed reductions.",
		"shortDesc": "Earth Eater + Limber.",
	},
	"moonveil": {
		"desc": "It and its allies cannot be poisoned. Gaining this Ability while it or its ally is poisoned cures them. Before an opposing Pokemon uses a Poison-type move, that Pokemon's Attack and Special Attack are lowered by 1 stage. On entry, creates Misty Terrain for 5 turns, or 8 with Amplifield Rock, subject to field and Aura rules.",
		"shortDesc": "Pastel Veil + Misty Surge.",
		"name": "Void Promise",
	},
	"infernaldominion": {
		"desc": "Ignores Stealth Rock damage. A direct Fire attack that damages a foe clears sand and readies Molten Guard once per turn. Until used or the holder leaves, the guard caps the next opposing Rock hit at neutral effectiveness. Later hits of the same move use normal effectiveness.",
		"shortDesc": "A Fire hit readies protection against the next Rock hit. Ignores Stealth Rock.",
	},
	"shadowshield": {
		"desc": "Takes half attack damage at full HP. Ability-ignoring moves cannot bypass this protection; suppression disables it. Immune to hail damage on Cold Eclipse.",
		"shortDesc": "Half attack damage at full HP; no hail damage on Cold Eclipse.",
	},
	"moonlithide": {
		"desc": "Shadow Shield + Magic Guard: Takes half attack damage at full HP. Immune to indirect damage. On entry to Fairy Tale Field, Sp. Def rises one stage. Ability-ignoring moves cannot bypass the damage reductions; suppression disables the ability.",
		"shortDesc": "Half attack damage at full HP. Immune to indirect damage.",
	},
	"voidcraft": {
		"desc": 'Temporal Shift queues a 100-power Future Sight of the user’s primary type on the turn after a damaging move and prevents opposing stat drops. ' + misalignedStarsEffect + ' Fairy attacks gain STAB. Shadow Shield halves attack damage at full HP and protects against hail on Cold Eclipse. Ghost or Fairy attacks that damage opposing HP build Knell once per foe per move, excluding delayed attacks. The first charge heals 1/16 max HP. At two charges, the next Witch Moon hit blocks healing for three turns and restores 1/8 max HP. Switching banks charges.',
		"shortDesc": 'Temporal Shift, Shadow Shield and Fairy STAB. Ghost/Fairy hits charge Witch Moon to block healing.',
	},
	temporalshift: {
		shortDesc: 'Misaligned Stars. Blocks opposing stat drops. Attacking queues a 100-power Future Sight.',
		desc: 'Opposing Pokémon cannot lower the user’s stats. On the turn after it uses a damaging move, it queues a 100-power Future Sight of its primary type against a random foe. Multiple attacks can be queued. ' + misalignedStarsEffect,
	},
	tomeofavarice: {
		name: 'Tome of Avarice',
		shortDesc: 'Immutable + Misaligned Stars. Records attacks for 30% resistance and a PP drain.',
		desc: 'Attacks that previously damaged the user’s HP deal 30% less damage to it for the rest of the battle, including after it switches back in. ' +
			'Forbidden Knowledge: each new attack recorded gives one charge, kept through switches. At two, the next Dark or Ghost hit drains up to 2 PP from each recorded move the surviving foe knows. No drain saves the charges. ' +
			'New records and Forbidden Knowledge earn Revisions for Hollow Paradise. During Perfect Outcome, Greed Gospel clears positive stages. ' +
			'Immutable blocks opposing stat drops and ignores positive defensive stages. At neutral stages, attacks deal 20% less unless the attacker has Divine Favor. In FFAs, the second and third attackers deal 50% and 70% less that turn. ' + misalignedStarsEffect,
	},
	"curseddoll": {
		"desc": "Contact moves have 1.3x power. Takes half attack damage at full HP. This protection cannot be bypassed by ability-ignoring moves, but suppression disables it. Once per battle, surviving an opposing attack at half HP or less grants +1 Attack. Immune to hail on Cold Eclipse.",
		"shortDesc": "Tough Claws + Shadow Shield; surviving an attack at half HP grants +1 Attack once per battle.",
	},
	"afterlifegate": {
		"desc": "Once per turn after a whole special Ghost or Poison attack damages an opposing Pokemon's HP, curses one surviving active foe if it is not already cursed. This ability-sourced Curse deals 1/8 base max HP each turn and costs its user no HP. Once per turn, a foe knocked out by its own attack or its own Afterlife Gate Curse heals it for 1/8 max HP, only while it is alive and active. Other curses and unrelated knockouts do not qualify. Shadow Shield halves attack damage at full HP and prevents hail damage on Cold Eclipse.",
		"shortDesc": "Special Ghost/Poison HP hits curse once per turn; own KOs heal; Shadow Shield.",
	},
	"hellfireeclipse": {
		"desc": "Dark Aura boosts all damaging Dark moves by 4/3, or multiplies them by 0.75 with Aura Break; multiple users do not stack. Immune to hail damage on Cold Eclipse. After a Fire or Dark move damages a foe directly, blocks healing for 2 turns and has a 30% chance to burn. Rolls once per damaged foe per move.",
		"shortDesc": "Dark Aura + Agony Flame.",
	},
	"ultraego": {
		"desc": "Moves ignore bypassable abilities. Survive a direct hit from a foe to gain +1 Attack and Sp. Atk (up to +2 each). Skip the next turn, then the next hit you survive can give the second boost. Switching out resets the two-boost limit. Once per turn, heal 1/16 max HP after surviving a move that deals direct damage to or from a foe. On Ashen Beach and Fairy Tale, the first qualifying physical and special hits also give +1 Defense and Sp. Def respectively. These effects stop on Bewitched Woods, Haunted and Holy Field." + UltraEgoRivalryDescription,
		"shortDesc": "Bypasses abilities. Foe hits can raise Atk/SpA twice per entry. Combat heals 1/16 HP once per turn.",
	},
	"burningego": {
		"desc": "Contact attackers have a 30% burn chance, or 60% on Volcanic. On Infernal Eclipse, Flame Body grants +1 Defense and Sp. Def on entry; Cold Eclipse disables contact burns. Prevents freezing outside Cold Eclipse and cures freeze. Incoming Water and Ice attacks use half the attacker's offensive stat. Dragon's Den and Infernal Eclipse block Fire moves. On Dragon's Den, Volcanic or Infernal Eclipse entry, gains +1 Defense and Sp. Def. Moves ignore bypassable abilities. Survive a direct hit from a foe to gain +1 Attack and Sp. Atk (up to +2 each). Skip the next turn, then the next hit you survive can give the second boost. Switching out resets the two-boost limit. Once per turn, heal 1/16 max HP after surviving a move that deals direct damage to or from a foe. On Ashen Beach and Fairy Tale, the first qualifying physical and special hits also give +1 Defense and Sp. Def respectively. These effects stop on Bewitched Woods, Haunted and Holy Field. On Infernal Eclipse, the two entry effects together give +2 Defense and Sp. Def." + UltraEgoRivalryDescription,
		"shortDesc": "Contact attackers have a 30% burn chance, or 60% on Volcanic.",
	},
	"perfectego": {
		"desc": "Moves ignore bypassable abilities. Survive a direct hit from a foe to gain +1 Attack and Sp. Atk (up to +2 each). Skip the next turn, then the next hit you survive can give the second boost. Switching out resets the two-boost limit. Once per turn, heal 1/16 max HP after surviving a move that deals direct damage to or from a foe. On Ashen Beach and Fairy Tale, the first qualifying physical and special hits also give +1 Defense and Sp. Def respectively. These effects stop on Bewitched Woods, Haunted and Holy Field. Moves cannot miss, including on the suppressing fields." + UltraEgoRivalryDescription,
		"shortDesc": "Never misses; ignores abilities; heals and gains stats in combat.",
	},
	"unleashedego": {
		"desc": "Ultra Ego + Levitate + Raging Storm. Airborne unless grounded. Survive a direct hit from a foe to gain +1 Attack and Sp. Atk (up to +2 each). Skip the next turn, then the next hit you survive can give the second boost. Switching out resets the two-boost limit. Once per turn, heal 1/16 max HP after surviving a move that deals direct damage to or from a foe. On Ashen Beach and Fairy Tale, the first qualifying physical and special hits also give +1 Defense and Sp. Def respectively. Royal Decree or Empress enables 1.3x power (except against Battle Bond) and 0.7x incoming damage unless Neutralization is active. Bewitched Woods, Haunted and Holy fields disable Ultra Ego effects. Raging Storm bypasses abilities, screens, Substitute and defensive stat stages; +1 critical-hit ratio. Attack KOs splash 60% of the recorded hit damage onto remaining foes. Incoming priority damage is halved. Immune to hail; cannot be suppressed." + UltraEgoRivalryDescription,
		"shortDesc": "Ultra Ego boosts/healing; airborne; bypasses defenses; KO splash.",
	},
	"primalego": {
		"desc": "Ignores target Defense/Sp. Def/evasion stages when attacking, and attacker Attack/Defense/Sp. Atk/accuracy stages when defending. Reveals opposing Illusions on entry. Moves ignore bypassable abilities. Survive a direct hit from a foe to gain +1 Attack and Sp. Atk (up to +2 each). Skip the next turn, then the next hit you survive can give the second boost. Switching out resets the two-boost limit. Once per turn, heal 1/16 max HP after surviving a move that deals direct damage to or from a foe. On Ashen Beach and Fairy Tale, the first qualifying physical and special hits also give +1 Defense and Sp. Def respectively. These effects stop on Bewitched Woods, Haunted and Holy Field." + UltraEgoRivalryDescription,
		"shortDesc": "Unaware + Ultra Ego + Mold Breaker.",
	},
	"ashenseeds": {
		"desc": "On entry, sets Ashen Aura for 5 turns (8 with Amplifield Rock). On an empty field or Volcanic Field, sets Infernal Eclipse instead.\n\nAshen Aura boosts Fire attacks by 30%. Two uses of Infernal Parade or Eruption by either side, even on a miss or through Protect, develop the Aura into Infernal Eclipse. Use the temporary field timer plus two turns, or the remaining Aura turns otherwise. On Cold Eclipse, any Pokémon can trigger this change with Eruption, adding two turns to a temporary field timer.\n\nDuring Infernal Eclipse, the holder takes half damage from weaknesses caused by its Fire typing and keeps the field in place until it expires or the holder leaves or is suppressed. Eligible non-Fire contact attackers inherit Ashen Seeds. Non-Fire holders lose 1 Attack and Sp. Atk each turn. If an Eclipse field is already active, one qualifying attack is enough.",
		"shortDesc": "Entry: Ashen Aura/Infernal Eclipse; two qualifying attacks develop its Aura.",
	},
	"badseeds": {
		"desc": "On entry, sets Frozen Aura for 5 turns (8 with Amplifield Rock). On an empty field or Icy Field, sets Cold Eclipse instead.\n\nFrozen Aura boosts Ice attacks by 30% and removes weaknesses from Ice typing on both sides. Two uses of Blizzard, Glaciate or Sheer Cold by either side, even on a miss or through Protect, develop the Aura into Cold Eclipse. Use the temporary field timer plus two turns, or the remaining Aura turns otherwise. On Infernal Eclipse, any Pokémon can trigger this change with Glaciate or Sheer Cold, adding two turns to a temporary field timer.\n\nDuring Cold Eclipse, the holder takes half damage from weaknesses caused by its Ice typing and keeps the field in place until it expires or the holder leaves or is suppressed. Eligible non-Ice contact attackers inherit Bad Seeds. Non-Ice holders lose 1 Attack and Sp. Atk each turn. If an Eclipse field is already active, one qualifying attack is enough.",
		"shortDesc": "Entry: Frozen Aura/Cold Eclipse; two qualifying attacks develop its Aura.",
	},
};

November16BalanceDescriptions.voidpromise = November16BalanceDescriptions.moonveil;

Object.assign(November16BalanceDescriptions, {
	"solidrock": {
		"desc": "Takes 10% less attack damage, or 32.5% less from super-effective attacks. With Solid Rock, Filter or Prism Armor, only the strongest damage cut from abilities, passives, Mist, Safeguard or Lucky Chant applies.",
		"shortDesc": "10% less attack damage; 32.5% less from super-effective hits. Applies on all fields.",
	},
	"filter": {
		"desc": "Takes 10% less attack damage, or 32.5% less from super-effective attacks. With Solid Rock, Filter or Prism Armor, only the strongest damage cut from abilities, passives, Mist, Safeguard or Lucky Chant applies.",
		"shortDesc": "10% less attack damage; 32.5% less from super-effective hits. Applies on all fields.",
	},
	"primalego": {
		"desc": "Moves ignore bypassable abilities. Survive a direct hit from a foe to gain +1 Attack and Sp. Atk (up to +2 each). Skip the next turn, then the next hit you survive can give the second boost. Switching out resets the two-boost limit. Once per turn, heal 1/16 max HP after surviving a move that deals direct damage to or from a foe. On Ashen Beach and Fairy Tale, the first qualifying physical and special hits also give +1 Defense and Sp. Def respectively. These effects stop on Bewitched Woods, Haunted and Holy Field." + UltraEgoRivalryDescription + " Hospitality heals each adjacent ally by 1/4 max HP on entry.",
		"shortDesc": "Ultra Ego + Hospitality.",
	},
	"verdanthospitality": {
		"name": "Bloom Shelter",
		"desc": "Friend Guard reduces attack damage to allies by 25%. Natural Cure cures its major status on switching out and heals 1/8 max HP if a status was cured. Bewitched Woods also cures its status at turn end.",
		"shortDesc": "Friend Guard + Natural Cure.",
	},
	"waterbarrage": {
		"desc": "Shell Armor prevents critical hits. Rain Dish restores 1/16 max HP at the end of each turn in rain.",
		"shortDesc": "Shell Armor + Rain Dish.",
	},
	"siegelauncher": {
		"desc": "Includes Tidal Monarch (Shell Armor + Rain Dish) and Stalwart. Prevents critical hits, restores 1/16 max HP each turn in rain, and ignores redirection and substitutes.",
		"shortDesc": "Tidal Monarch + Stalwart.",
	},
	"fortressshell": {
		"desc": "Rain Dish restores 1/16 max HP each turn in rain. Shell Armor prevents critical hits and reduces incoming attack damage by 20% outside its restricted fields, and all moves gain 10% accuracy. Shell Armor grants +1 Defense on Fairy Tale and Dragon’s Den entry and +2 Sp. Def after an opposing stat drop. Stalwart bypasses redirection and Substitute, and gives +1 Sp. Atk on New World, Starlight Arena, Fairy Tale or Chessboard entry. Guardian Presence boosts allies move power by 1.3x, or 1.5x on Haunted, Bewitched Woods, Holy and Psychic fields, and reduces their attack damage by 25%. During Electric Aura or Electric Terrain, Murkwater Surface, Water Surface, Underwater, Midnight Zone, Factory and Short-Circuit, redirects and absorbs Electric moves for +1 Attack and Sp. Atk. Fairy Tale, New World, Cold Eclipse and Starlight Arena grant +1 Defense and Sp. Def; the latter three grant 1.5x move power.",
		"shortDesc": "Tidal Monarch + Stalwart + Guardian Presence; field bonuses and Electric absorption.",
	},
});

Object.assign(November16BalanceDescriptions, {
	"terraresolve": {
		"desc": "Opposing attacks that damage HP heal 1/16 max HP once per move. The first each turn raises Defense by 1. Takes 10% less attack damage, or 32.5% less from super-effective hits. Prevents forced switching.",
		"shortDesc": "Stamina + Solid Rock + Suction Cups.",
	},
	"rimeknuckle": {
		"desc": "Takes 10% less attack damage, or 32.5% less from super-effective attacks. Punching moves have 1.4x power. Contact attackers have a 30% chance of frostbite. Heals 1/16 max HP each turn in hail or snow, or on Icy, Snowy Mountain and Cold Eclipse without those weathers; hail on Cold Eclipse heals 1/8 instead. Immune to hail damage. Damaging moves have a 20% chance to cause frostbite (40% on Icy or Snowy Field). KOs restore 1/8 max HP, or 1/4 against Mega, G-Max, Terastallized, Stellar or Z-Move item targets. Ice Body adds a 30% chance to frostbite contact attackers, hail immunity, and healing in hail/snow or on Icy, Snowy Mountain and Cold Eclipse fields. Healing is 1/16 max HP, or 1/8 in hail on Cold Eclipse.",
		"shortDesc": "Frostbite chance; KO healing.",
	},
	"warship": {
		"desc": "Doubles Speed in rain or on Water Surface, Murkwater Surface, Underwater and Midnight Zone. Takes 10% less attack damage, or 32.5% less from super-effective attacks. Biting moves have 1.5x power.",
		"shortDesc": "Swift Swim + Solid Rock + Strong Jaw.",
	},
	"furnaceengine": {
		"desc": "Fire or Water HP hits give +6 Speed. Entry on Burning, Superheated or Volcanic gives +6 Speed; Dragon's Den, Volcanic and Infernal Eclipse give +1 Defense and Sp. Def. Midnight Zone entry makes it Water-type. Water Surface, Underwater and Volcanic give +1 Speed each turn. Contact attackers have a 30% burn chance, or 60% on Volcanic; this cannot burn on Cold Eclipse. Heals 1/16 max HP each turn. Takes 10% less attack damage, or 32.5% less from super-effective attacks. If it dealt Fire- or Rock-type move damage to opposing HP that turn, at the end of the turn opposing Pokemon take Fire-type damage equal to 1/16 max HP, blocked by Fire immunities. Only in Free-for-All does Fire type effectiveness scale this chip.",
		"shortDesc": "Fire/Water hits: +6 Speed. Contact burns, recovery, damage reduction and Fire chip.",
	},
	"tidaljaw": {
		"desc": "Biting moves have 1.5x power. Doubles Speed in rain or on Water Surface, Murkwater Surface, Underwater and Midnight Zone. Takes 10% less attack damage, or 32.5% less from super-effective attacks.",
		"shortDesc": "Strong Jaw + Swift Swim + Filter.",
	},
	"caverndrake": {
		"desc": "Absorbs other Pokemon's Ground moves, healing 1/4 max HP instead of being hit. Heals 1/16 max HP each turn on Cave and Desert. Takes 10% less attack damage, or 32.5% less from super-effective attacks.",
		"shortDesc": "Earth Eater + Solid Rock.",
	},
	"requiem": {
		"desc": "Damaging attacks have a 30% chance to be Disabled, guaranteed on Haunted and blocked on Holy; normal Cursed Body exclusions apply. Takes 10% less attack damage, or 32.5% less from super-effective attacks. Cannot be suppressed.",
		"shortDesc": "Cursed Body disabling + Filter; cannot be suppressed.",
	},
	"nightmarepulse": {
		"desc": "Prevents and cures sleep, blocks Yawn, and gives Dark and Ghost attacks 1.3x power. Takes 10% less attack damage, or 32.5% less from super-effective attacks. Its moves cannot miss. Damaging attacks have a 30% chance to be disabled, guaranteed on Haunted and disabled on Holy Field. Excludes Max moves, delayed attacks and Struggle. On fainting, active foes are cursed for two end-of-turn ticks of 1/8 max HP each, then the curse ends. Sleeping foes, including Comatose users, lose 1/8 max HP each turn. Disabled on Rainbow Field. On entry, sets Haunted Field for 3 turns if field rules allow. Has sleep immunity, accurate moves, damage reduction, disabling attackers, and damage to sleeping foes. Does not bypass screens or Substitute. Field creation or refresh is attempted only once per battle per holder, even if blocked; switching, suppression, revival, or ability changes never reset this use. Its field creation, refresh and conversion last exactly 3 turns; Amplifield Rock does not extend them.",
		"shortDesc": "Moves cannot miss; curses foes on faint; Sleeping foes lose 1/8 HP per turn, except on Rainbow.",
	},
	"absolutezero": {
		"desc": "On entry, it summons Hail. Moves ignore bypassable opposing abilities. Takes 10% less attack damage, or 32.5% less from super-effective attacks.",
		"shortDesc": "Snow Warning + Mold Breaker + Filter.",
	},
	"anchorbridge": {
		"desc": "Immune to OHKO moves; at full HP survives an otherwise fatal direct hit with 1 HP. Takes 0.9x attack damage, or 0.675x from super-effective attacks. Normal ability suppression and Mold Breaker rules apply.",
		"shortDesc": "10% less damage; 32.5% less from super-effective hits.",
	},
	"magneticbulwark": {
		"desc": "Full local Filter: takes 10% less attack damage, or 32.5% less from super-effective attacks.",
		"shortDesc": "Takes 10% less damage; 32.5% less from super-effective hits.",
	},
	"curtaincall": {
		"desc": "Ice Body and Filter. Ice Body has 30% contact frostbite, hail immunity, 1/16 recovery in hail/snow or qualifying cold fields and 1/8 in hail on Cold Eclipse. Filter multiplies non-super-effective attack damage by 0.9 and super-effective attack damage by 0.675; does not permanently change raw defenses.",
		"shortDesc": "Ice Body + Filter.",
	},
	"aevianweb": {
		"desc": "Transforms Galvantula into Bug/Rock Galvantula-Rejuv on entry. Full local Guts gives 1.5x Attack while statused and ignores the burn damage penalty. Keen Eye prevents external accuracy drops, ignores evasion boosts and reveals opposing Illusions; Mirror Arena entry grants +1 accuracy and Laser Focus. Solid Rock reduces attack damage by 10%, or 32.5% total for super-effective attacks.",
		"shortDesc": "Guts + Keen Eye + Solid Rock; Galvantula becomes Rejuv.",
	},
});

import { rosterDescriptions } from './nov18-abilities';
Object.assign(November16BalanceDescriptions, rosterDescriptions);
November16BalanceDescriptions.verdanthospitality.name = 'Verdant Awakening';

November16BalanceDescriptions.mightyjaw = {
	shortDesc: 'Strong Jaw + Intimidate. Biting moves gain +2 priority on the first action after entry.',
	desc: 'On entry, lowers adjacent foes’ Attack with Intimidate. Strong Jaw gives biting moves 1.5x power. Biting moves gain +2 priority on the first action after switching in.',
};
