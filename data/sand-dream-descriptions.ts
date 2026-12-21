export const SandDreamDescriptions = {
	protocolzgr: {
		name: 'Protocol ZGR',
		shortDesc: 'Uses the higher unboosted offense for both categories, then applies each category’s own stages.',
		desc: 'Uses the higher of Attack and Sp. Atk before boosts. Physical attacks still use Attack stages and special attacks use Sp. Atk stages. Defense-based attacks and Foul Play keep their usual stats.',
	},
	clockworkcore: {
		name: 'Clockwork Core',
		shortDesc: 'Filter. Once a turn, heals 1/6 HP when its own move lowers Attack or Sp. Atk.',
		desc: 'Filter reduces attack damage by 10%, then by another 25% on super-effective hits. Once per turn, restores 1/6 max HP if its own move lowers Attack or Sp. Atk.',
	},
	heavenlyrestriction: {
		name: 'Heavenly Restriction',
		shortDesc: 'Defiant. Itemless: blocks priority attacks and bypasses abilities and screens on contact.',
		desc: 'Defiant gives +2 Attack when a foe lowers a stat, even with a held item. Without an item, this Pokémon blocks opposing priority attacks and its damaging contact moves ignore breakable abilities, Reflect, Light Screen and Aurora Veil. Protect, Substitute and type immunities still apply.',
	},
	mourningmist: {
		name: 'Mourning Mist',
		shortDesc: '3-turn Misty Aura. +5% damage per fallen ally, −3% taken per fallen foe. Faints heal allies.',
		desc: 'Sets Misty Aura for 3 turns on entry. Deals 5% more attack damage per fainted ally and takes 3% less per fainted foe, counting up to five each. After a faint, heals the active team by 1/16 max HP once per turn.',
	},
	leekguard: {
		name: 'Leek Guard',
		shortDesc: 'Sharpness + 1.5× Defense and Sp. Def. Does not stack with Eviolite.',
		desc: 'Sharpness boosts slicing moves by 50% outside Cold Eclipse. Defense and Sp. Def rise by 50% without stacking with Eviolite.',
	},
	cleansweep: {
		name: 'Clean Sweep',
		shortDesc: 'Inner Focus. First crit on a foe per entry clears allied hazards and gives +1 Speed.',
		desc: 'Inner Focus blocks flinching and Intimidate. Once per entry, a critical hit on a foe clears allied hazards and raises Speed by one stage.',
	},
	shelldraw: {
		name: 'Shell Draw',
		shortDesc: 'Slicing attacks get +1 priority on the first turn after entering.',
		desc: 'If its first action after switching in is a damaging slicing move, it gains +1 priority.',
	},
	leafbalm: {
		name: 'Leaf Balm',
		shortDesc: 'Once per entry, a Grass hit cures and heals the weakest active teammate by ⅙ HP.',
		desc: 'Once per entry, damaging a foe with a Grass move cures status and restores ⅙ HP to the active teammate with the lowest HP percentage, including the user. Waits until someone needs aid.',
	},
	spoonbend: {
		name: 'Spoon Bend',
		shortDesc: 'Psychic attacks target the lower of Defense and Sp. Def.',
		desc: 'Psychic attacks use each foe’s lower Defense or Sp. Def after modifiers. The attacking stat and move category stay the same.',
	},
	restlessdrive: {
		name: 'Restless Drive',
		shortDesc: 'Once per entry, +1 Speed after striking back on the turn a foe hits it.',
		desc: 'Once per switch-in, if an opposing attack damages its HP, landing a damaging move on a foe later that turn raises its Speed by one stage.',
	},
	"tripwirekick": {
		"name": "Tripwire Kick",
		"shortDesc": "Hydra Bond. Kicks gain 10% power. Once per entry, a damaging kick clears Sticky Web from its side.",
		"desc": "Kicking moves gain 10% power. Includes Hydra Bond and its singles, doubles and free-for-all hit rules. Once each switch-in, kicking an opponent for HP damage clears Sticky Web from the user's side.",
	},
	"armoredshell": {
		"name": "Armored Shell", "shortDesc": "Water STAB and Water’s resistances, plus Heatproof.",
		"desc": "Water attacks receive STAB. Gains Water’s Fire, Water, Ice and Steel resistances alongside its own typing. Includes Heatproof.",
	},
	"solartrap": {
		"name": "Solar Trap", "shortDesc": "Drains foes it traps, takes 30% less damage from them, and heals half its HP on knocking one out.",
		"desc": "Includes Accumulation and Liquid Ooze. Foes trapped by this Pokémon deal 30% less attack damage to it. Each turn it drains 1/16 of each such foe’s maximum HP. Knocking out one of its trapped foes restores half of the user’s maximum HP.",
	},
	"kindredfury": {
		"name": "Kindred Fury",
		"shortDesc": "Combines Friend Guard and Berserk.",
		"desc": "Combines Friend Guard and Berserk.",
	},
	"dunechorus": {
		"name": "Dune Chorus",
		"shortDesc": "Shares Sand Force with active allies.",
		"desc": "The user and active allies ignore sandstorm damage. Their Rock, Ground and Steel moves gain 30% power in sandstorms, Desert and Ashen Beach.",
	},
	"mineralheart": {
		"name": "Mineral Heart",
		"shortDesc": "Restores 1/16 max HP each turn in sand.",
		"desc": "Restores 1/16 max HP each turn in sand.",
	},
	"abyssalgrip": {
		"name": "Abyssal Grip",
		"shortDesc": "Combines Suction Cups and Infiltrator.",
		"desc": "Combines Suction Cups and Infiltrator.",
	},
	"siegebeak": {
		"name": "Siege Beak",
		"shortDesc": "Rock Head; both defenses ×1.25, ball and blast power ×1.3. Takes less damage before acting.",
		"desc": "Rock Head prevents recoil. Both defenses rise 25%. Ball and blast moves gain 30% power. Opposing attacks before its queued move deal 30% less damage, or 50% less while charging Beak Blast.",
	},
	"crystalbastion": {
		"name": "Crystal Bastion",
		"shortDesc": "Combines Filter and Sturdy.",
		"desc": "Combines Filter and Sturdy.",
	},
	"dreamrefuge": {
		"name": "Dream Refuge",
		"shortDesc": "Telepathy; acts while asleep. Rest makes foes drowsy. Dream Eater hits awake targets.",
		"desc": "Includes Telepathy. The user can act while asleep. Rest makes foes drowsy, and Dream Eater can hit awake targets. When draining an actually sleeping foe, half the excess recovery heals the most injured adjacent ally, up to 1/8 of that ally’s max HP.",
	},
	"fortunatewing": {
		"name": "Fortunate Wing",
		"shortDesc": "Allies gain Serene Grace. Foes roll damage twice, using the lower roll. First crit sets Safeguard.",
		"desc": "Super Luck raises critical-hit rate. Active allies gain Serene Grace. Foes use the lower of two damage rolls against the holder. Once per entry, a critical hit damaging a foe grants at least five turns of Safeguard and cures active allies’ confusion.",
	},
};
