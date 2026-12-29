import { limitlessSummaries } from './mirrored-techniques';
import { FlygonMeowsticText } from './flygon-meowstic-abilities';
import { UltraInstinctDescription } from './ultra-instinct-description';

/** Player-facing wording only. Full rules remain available in the ability details. */
export const ReadableAbilitySummaries: Record<string, string> = {
	...limitlessSummaries,
	slipstream: 'Airborne; first landed Flying attack each entry sets 3-turn Tailwind.',
	silkward: 'First super-effective hit each entry: half damage; surviving clears negative Speed.',
	bruteforce: 'Reckless + Rock Head.',
	ascendance: 'All attacks gain STAB and bypass type immunities. Holy entry gives +1 Attack and Sp. Atk.',
	crueltag: 'Traps foes; Infiltrator + Bad Dreams. Cannot be suppressed.',
	alchemistsurge: FlygonMeowsticText.alchemistsurge.shortDesc,
	alchemistsight: FlygonMeowsticText.alchemistsight.shortDesc,
	anticipation: 'Reveals dangerous moves; takes 25% less damage from the latest warning.',
	apexarmor: 'Blocks bullets, pulses and Mega Launcher-boosted moves; 20% less attack damage.',
	fossilfrenzy: 'Surviving each opposing attack gives +1 Attack/Speed and confusion. Confusion still hurts.',
	fallenstar: 'Arrows gain priority at 1/4 HP. Takes 25% less after an arrow or 20% less at half HP.',
	voidcommand: 'Insomnia + Super Luck; first successful Z-Move gives +1 higher offense.',
	bewitchingmajesty: 'Priority protection, Silent Reprisal and stronger Mourning Mist. G-Max Smite can create Woods.',
	omenedge: 'Disaster Call + Bloodstained Smile. Razor Wind, bites and slices build Ill Omen.',
	adaptivecell: 'Category-based Fighting/Psychic typing; attacks use 1.3x Sp. Atk; powder/weather immunity.',
	furnaceengine: 'Fire/Water hits: +6 Speed. Contact burns, recovery, damage reduction and Fire chip.',
	sacredpower: 'Normal becomes Dark (1.3x power); Dark/Ghost power 1.3x; Fairy Tale entry: +1 Sp. Def.',
	enviousshadow: 'Void Veil + Misaligned Stars. Dark/Fairy hits charge Void Volley.',
	voidvoice: 'Queenly Majesty + Void Veil + Last Colour. Devotion heals allies and sets Safeguard.',
	forewarn: 'Reveals strongest moves; takes 20% less move damage, or 25% less from the latest warning.',
	galewings: 'Flying: +1 priority at 75%+ HP. In effective Strong Winds: all moves +1 priority at any HP.',
	gulpmissile: 'Surf/Dive loads a counterattack. Firing heals 1/8 HP once a turn and damages the attacker.',
	hydrabond: 'Eligible attacks hit 3 times; maximizes variable hits in singles/doubles; chains after KOs.',
	imperialmandate: 'Normally doubles attack power at 50% HP or more and Speed below 50%. Field bonuses vary.',
	argentdevotion: 'Spirit Knight + Last Colour. First slicing hit readies a contact parry and Veil Slash riposte.',
	reapersgrip: 'Ignores foe boosts; heals 1/16 HP/turn; boosts Dark moves; sets Haunted at half HP/on fainting.',
	neutralization: 'Hits lower higher offense by 1; ends Magic and Wonder Room; locks base fields, not Auras.',
	blademastery: 'Sharpness; low-HP slicing priority; first selected slicing HP hit each entry lowers foe Attack.',
	malicewell: 'Has Flame Body.',
	soulcremation: 'Soul Siphon + Flame Body + World in Ashes.',
	riftdancer: 'Sun Speed, copied dances, Grass power; once-battle half-HP guard; grows Flower Garden.',
	royaldecree: 'Resets stat stages and removes screens. Blocks opposing boosts and skips move charge turns.',
	strikersmomentum: 'Stronger kicks; foe stat drops boost Attack; never misses; changes type; first KO boosts Speed.',
	stormcircuit: 'Electric Surge + Swift Swim + Vital Circuit.',
	ultraego: 'Bypasses abilities. Foe hits raise Atk/SpA twice per entry. Deal damage to heal 1/16 once a turn.',
	territorial: 'Blocks Berries/forced switching; HP hits heal 1/16, +1 Defense once/turn; Intimidate: +1 Attack.',
	ultrainstinct: UltraInstinctDescription.shortDesc,
	empress: 'Royal Decree + Long Reach.',
	toxiccocoon: 'Shield Dust; halves first Special HP attack each entry; poisons first contact attacker.',
	sushitrick: 'Entry: allies heal 1/4 HP and clear confusion; alone, clears own confusion/negative accuracy.',
	railsight: 'Inner Focus; once/entry, surviving a foe HP attack powers the next Electric attack by 1.5x.',
	bloodchallenge: 'First foe hit each entry: 25% less damage. Counter covers both categories; once/entry heals 1/8 HP.',
	silksights: "Keen Eye; Electric bypasses slowed foes' boosts.",
	ringmaster: 'Tough Claws; first Dark attempt +1 priority; Dark hits Taunt; switch-out support.',
	setpiece: 'Court Change/damaging Feint primes next Fire attack: +1 priority, cannot miss. Spent on use.',
	meridianseal: 'Once per entry, Fighting hits suppress a surviving foe for 2 turns; spent only on success.',
	voidsanctum: 'Veil blocks foe stat drops; first exit under Veil extends it 1 turn, once per battle.',
	hydroelectric: 'Water HP hits heal 1/8 once/turn; first Water attack to damage a foe grants +1 Speed afterward.',
	climatereserve: 'Held weather rock sets 5-turn weather on entry; sets default form when weather is ineffective.',
	crescentrend: 'Flying attacks: no contact, ignore screens; excess Substitute damage reaches its owner.',
	familyguardian: 'Friend Guard + Healer. Normal or Fighting hits build to a team cure and 1/6 HP heal.',
	revealinggaze: 'Entry uses Miracle Eye; Psychic ignores marked foes’ positive Sp. Def. Keeps Miracle Eye bonuses.',
	skytyrant: 'Intimidate. Wind boosts higher offense once per turn. Jetstream sets Tailwind and cuts foes’ Atk.',
};

/** Plain-language explanations, shared by battle data, reference text and client exports. */
export const PlainLanguageAbilityDescriptions: Record<string, { shortDesc: string, desc: string }> = {
	gulpmissile: {
		shortDesc: ReadableAbilitySummaries.gulpmissile,
		desc: 'Surf or Dive loads a projectile. When hit, fire it for 1/4 of the attacker’s max HP. ' +
			'Survive to heal 1/8 max HP once per turn. Arrokuda lowers Defense by one stage. ' +
			'At half HP or less, load Pikachu instead to paralyze. Water Surface and Underwater load Arrokuda on entry. ' +
			'Electric, Factory and Short-Circuit make Surf load Pikachu. Underwater applies Water effectiveness to damage.',
	},
	malicewell: { shortDesc: 'Has Flame Body.', desc: 'Uses Flame Body, including its field effects.' },
	soulcremation: {
		shortDesc: "Soul Siphon + Flame Body + World in Ashes.",
		desc: "Absorbs Fire for a 1.5x Fire boost. Direct Fire and Ghost hits drain 1/3 of damage dealt, capped at 1/6 max HP per turn, and block healing through the following turn. Moves with their own drain keep it. Contact has a 30% burn chance (60% on Volcanic). Cold Eclipse disables contact burns and Fire absorption. Once per turn, a Ghost hit lowers a burned foe's Sp. Def by 1. If a foe takes burn damage, a separate heal restores 1/8 max HP at turn end. Mega Chandelure's Fire and Ghost attacks bypass Soul Fire's absorption.",
	},
	hauntedwick: {
		shortDesc: "Surviving the first opposing attack each entry gives +1 Sp. Atk.",
		desc: "Once per switch-in, gains +1 Sp. Atk after the first opposing damaging move aimed at it finishes, if it survives. A miss, immunity or Protect still counts.",
	},
	undertow: {
		shortDesc: "Water attacks gain Smack Down's grounding effect. Water Absorb.",
		desc: "Water attacks gain Smack Down's grounding effect when they damage a foe directly. A surviving airborne foe is grounded until it switches out, allowing Ground moves to hit it. Substitute and Water immunities still block this effect. Also has Water Absorb, including its field healing.",
	},
	lockinggrip: {
		shortDesc: 'First Bug attack each switch-in applies Torment: the foe cannot repeat its last move.',
		desc: 'Once each switch-in, the first Bug attack that damages a foe directly applies Torment if it survives: it cannot use the same move twice in a row. Hitting a Substitute spends the use without applying Torment. Misses, protection and immunity preserve the use; changing abilities does not reset it.',
	},
	lockjaw: {
		shortDesc: 'Bites gain 50% power and apply 2-turn Torment: the foe cannot repeat its last move.',
		desc: 'Biting moves gain 50% power. A bite that damages a foe directly applies Torment for 2 turns if it survives, preventing it from using the same move twice in a row. The foe can still switch out. Substitute blocks this effect.',
	},
	palmmastery: {
		shortDesc: 'Thick Fat; Force Palm always paralyzes if the target can be paralyzed.',
		desc: 'Has Thick Fat. Force Palm always paralyzes when it hits, provided the target can be paralyzed. This is a primary move effect, so Shield Dust and Covert Cloak do not block the paralysis.',
	},
	falseliberation: {
		shortDesc: 'Mold Breaker; once each switch-in, a Dark hit stops the foe repeating its last move.',
		desc: 'Has Mold Breaker. Once each switch-in, a Dark attack that damages a foe directly applies Torment if it survives: it cannot use the same move twice in a row. Only successfully applying Torment spends the use. It does not refresh an existing Torment.',
	},
	disorientingmind: {
		shortDesc: 'Infiltrator; Psychic hits apply Torment: the foe cannot repeat its last move.',
		desc: 'Has Infiltrator. Psychic attacks that damage a foe directly apply Torment if it survives, preventing it from using the same move twice in a row. Normal Torment protections apply. Can apply Torment again after it ends.',
	},
	deepresonance: {
		shortDesc: 'Soundproof; Psychic Noise lowers the foe\'s higher attacking stat.',
		desc: 'Has Soundproof. After Psychic Noise damages a foe directly, lowers its higher attacking stat by 1 stage if it survives (Attack on a tie). Activates once per target per move. Normal stat-drop protection applies, and Psychic Noise keeps its usual effects.',
	},
	reinflate: {
		shortDesc: 'Punk Rock; damaging a foe with a sound attack heals 1/4 HP, once per turn.',
		desc: 'Sound attacks gain 30% power (50% on Big Top or Cave), and incoming sound damage is halved. Once per turn, heals 1/4 max HP after a sound attack damages a foe directly, if still active and alive. Heal Block applies. Switching or changing abilities does not reset the turn limit.',
	},
	battlespoils: {
		shortDesc: 'Own contact hits or an adjacent ally’s Steel hits heal 1/16 HP once per turn.',
		desc: 'Once per turn, restores 1/16 max HP after its contact attack or an adjacent ally’s Steel attack damages a foe’s HP. Healing occurs after the whole move.',
	},
	scalerhythm: {
		shortDesc: 'Sound attacks that damage a foe raise Defense by 1, up to twice per entry.',
		desc: 'After a sound attack damages a foe’s HP, the user gains 1 Defense stage, up to twice per entry. Each move can grant one boost across all hits and targets. Clanging Scales lowers Defense before this boost.',
	},
	meteorcore: {
		shortDesc: 'Meteor Mash raises Attack after damaging a foe, unless its own boost already triggered.',
		desc: 'After Meteor Mash damages a foe directly, raises Attack by 1 stage if its usual Attack boost did not trigger. Activates once per attack, if still active and alive. Z-Moves, Max Moves and Substitute-only damage do not count. Normal stat-change rules apply.',
	},
	rimebreaker: {
		shortDesc: 'Refrigerate; Ice hits clear your Stealth Rock and one Spikes layer, once per turn.',
		desc: 'Has Refrigerate, including its field bonuses for converted moves. Once per turn, an Ice attack that damages a foe directly removes Stealth Rock and one layer of Spikes from your side. Toxic Spikes and Sticky Web remain. Naturally Ice-type moves do not gain Refrigerate\'s power boost.',
	},
	dredger: {
		shortDesc: 'Ground hits clear one Spikes layer, or Toxic Spikes if none remain, once per turn.',
		desc: 'Once per turn, a Ground attack that damages a foe directly removes one layer of Spikes from your side. If there are no Spikes, removes one layer of Toxic Spikes instead. Other hazards remain. Multiple hits or targets still remove only one layer.',
	},
	pressurekiln: {
		shortDesc: 'Stores half the damage taken; the next Fire hit uses it to heal, up to 1/4 HP.',
		desc: 'Stores half the damage taken from opposing attacks as healing, up to 1/4 max HP. The next Fire attack that damages a foe directly uses all stored healing. This does not reduce incoming damage. Residual, recoil, ally and Substitute-only damage do not fill the reserve. Switching clears it.',
	},
	raisedquills: {
		shortDesc: 'After a status move, poisons the next eligible foe that damages it.',
		desc: 'Successfully using a status move prepares one poison retaliation. The next foe to damage it directly is poisoned if possible, even without contact. The charge lasts until it successfully poisons an attacker. Repeated status moves do not stack it; switching clears it.',
	},
	solarbud: {
		shortDesc: 'End a turn in sun or Grassy Terrain, then land a Grass hit to cure status and heal 1/8 HP.',
		desc: 'Once each switch-in, ending a turn in active sun or on Grassy Terrain prepares a bud. The next Grass attack that damages a foe directly consumes it, curing the holder\'s status and restoring 1/8 base max HP. Misses, protection, immunity and Substitute-only damage preserve the bud.',
	},
	openingoverture: {
		shortDesc: 'First successful sound move each switch-in starts 3-turn Tailwind.',
		desc: 'Once each switch-in, successfully using a sound move starts Tailwind for 3 turns, doubling your side\'s Speed. It does not shorten an existing longer Tailwind.',
	},
	silkward: {
		shortDesc: 'Halves the first super-effective hit each switch-in; clears Speed drops if it survives.',
		desc: 'Once each switch-in, the first super-effective hit deals half damage. After that hit, clears the holder\'s negative Speed stages if it survives, including when the hit damages its Substitute. Positive Speed stages stay unchanged.',
	},
};

// These species passives intentionally omit components present in the selectable ability.
export const PlainLanguagePassiveDescriptions: Record<string, { shortDesc: string, desc: string }> = {
	undertow: {
		shortDesc: "Water attacks gain Smack Down's grounding effect.",
		desc: "Water attacks gain Smack Down's grounding effect when they damage a foe directly. A surviving airborne foe is grounded until it switches out, allowing Ground moves to hit it. Substitute and Water immunities still block this effect.",
	},
	lockinggrip: {
		shortDesc: PlainLanguageAbilityDescriptions.lockinggrip.shortDesc,
		desc: 'Once each switch-in, the first Bug attack that damages a foe directly applies Torment if it survives: it cannot use the same move twice in a row. Substitute damage spends the use without applying Torment, including before later hits. Misses, protection and immunity preserve the use. Changing abilities does not reset it.',
	},
	lockjaw: {
		shortDesc: 'Bites apply 2-turn Torment: the foe cannot repeat its last move.',
		desc: 'Biting attacks that damage a foe directly apply Torment for 2 turns if it survives, preventing it from using the same move twice in a row. The foe can still switch out. Substitute blocks this effect.',
	},
	palmmastery: {
		shortDesc: 'Force Palm always paralyzes if the target can be paralyzed.',
		desc: 'Force Palm always paralyzes when it hits, provided the target can be paralyzed. This is a primary move effect, so Shield Dust and Covert Cloak do not block the paralysis.',
	},
};

for (const [id, text] of Object.entries(PlainLanguageAbilityDescriptions)) {
	ReadableAbilitySummaries[id] = text.shortDesc;
}

import { addPrideText } from './pride-if';
addPrideText(PlainLanguageAbilityDescriptions);

import { fossilText } from './fossil-text';
for (const [id, info] of Object.entries(fossilText)) ReadableAbilitySummaries[id] = info.shortDesc;
