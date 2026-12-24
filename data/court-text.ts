const splitSecond = ' Split Second: Azure Flash Ninjask and Shadow Retainer Shedinja each prime the other on a hit. ' +
	'From the following turn, the partner’s next signature has +1 priority once per battle.';

export const CourtText = {
	huskecho: {
		name: 'Husk Echo',
		shortDesc: 'After Wonder Guard blocks a foe, switch out to heal the replacement by 1/8, or 1/4 for Ninjask.',
		desc: 'After Wonder Guard blocks a foe, voluntarily switching out heals the incoming ally by 1/8 of its ' +
			'max HP, or 1/4 for Ninjask. Multiple blocks do not stack.',
	},
	lastcolour: {
		name: 'Last Colour',
		shortDesc: 'Wind attacks pierce screens and Substitute. After an ally falls, the next gains 30% power.',
		desc: 'Fairy Wind becomes Severing Gale. Damaging winds bypass screens and Substitute. After an ally ' +
			'faints, the next wind hit gains 30% power. This does not stack. With a living King, heal 1/16 HP ' +
			'each turn. Once per turn, a wind hit on a marked foe lowers its higher offense by 1. When the last ' +
			'King falls, that wind hit also ignores defensive boosts and gains 10% power per remaining Loyalty. ' +
			'Optional Court member. Does not spend Purge or fill a required role.',
	},
	colourlessking: {
		name: 'Colourless King',
		shortDesc: 'Frisk. Mark foes and inherit perks from living Court allies. Snarl becomes Purge Order.',
		desc: 'Mark the first foe damaged until it faints. Take 10% less from marked foes. Living allies grant ' +
			'20% power (Azure), 20% protection (Shadow), status and hail immunity (Frozen), and 1/16 healing ' +
			'each turn (Attendant). All three roles grant Prankster and two marks in doubles. Gain Loyalty for marks, ' +
			'guard hits on marks, frostbite, healing and joint attacks. Other roles share +1 per turn for hitting a mark. ' +
			'Switch between Court roles for +1 every two turns. At four, an ally can spend Purge on a mark. ' +
			'If the whole Court falls after assembling, heal 1/3, cure status and gain Mold Breaker for three turns. On Chess Board always King. Complete Courts start at 2 Loyalty and first Purge traps for a turn.',
	},
	azureflash: {
		name: 'Azure Flash',
		shortDesc: 'Sharpness. Alternate slicing perks. Night Slash becomes Azure Sever.',
		desc: 'Murasame bypasses Substitute and screens. Masayume always hits and ignores defensive boosts. ' +
			'Switch swords after a successful slice. The next slice against the King’s attacker gains priority. ' +
			'Gain one crit stage against foes disabled by Shadow Retainer. Purge combines both swords and guarantees a crit. Chess Board grants extra Loyalty for the first slice on a mark.' + splitSecond,
	},
	shadowretainer: {
		name: 'Shadow Retainer',
		shortDesc: 'Infiltrator. First hit deals 25% less. U-turn becomes Shadow Passage.',
		desc: 'Once per entry, disable the last attack of a foe that hurt an ally for two turns on hit. ' +
			'A damaging pivot shields the replacement from 25% of its next hit. Enter after Azure Flash hit to heal 1/8. ' +
			'Purge clears a marked foe’s positive stages and disables its last attack. Chess Board pivots block hazards. Bewitched Woods extends Disable one turn.' + splitSecond,
	},
	loyalattendant: {
		name: 'Loyal Attendant',
		shortDesc: 'Natural Cure. Heal replacements by 1/8. Can save the King once. Fake Out becomes Fierce Devotion.',
		desc: 'Below half HP, gain one Speed stage and 20% contact power once per entry. Once per battle, ' +
			'pay 1/4 HP to leave the King at 1 HP against a lethal attack, even from the bench. ' +
			'Heal a Court member to gain Loyalty. Purge heals all surviving members by 1/4. Chess Board halves the rescue cost. In Bewitched Woods the heal clears drops.',
	},
};

export function courtDescriptions(table: Record<Lowercase<string>, { shortDesc?: string, desc?: string }>) {
	for (const id of ['argentdevotion', 'voidvoice'] as const) {
		const entry = table[id];
		const core = id === 'voidvoice' ?
			'Queenly Majesty + Void Veil. Deals 1.5x damage on Fairy Tale and on Chess Board unless the Queen. ' +
			'Devotion charges per foe hit by Fairy or Psychic attacks. First hit heals 1/16 HP. After two charges, ' +
			'the next hit heals active allies and the user by 1/8 and sets Safeguard for three turns. Switching saves charges.' :
			(entry.desc || 'Spirit Knight. First slicing hit readies a parry and Veil Slash riposte.');
		entry.desc = core + ' Last Colour: ' + CourtText.lastcolour.desc;
		if (id === 'voidvoice') {
			entry.shortDesc = 'Void Veil + priority protection + Last Colour. Fairy and Psychic hits build Devotion.';
		}
	}
	const ice = table.frozenpromise.desc || '';
	for (const id of ['frozenpromise', 'auroradomain', 'mourningsnow'] as const) {
		const entry = table[id];
		if (id === 'mourningsnow') {
			entry.shortDesc = 'Frozen Promise + Misaligned Stars. Hail, frostbite, Disable and FFA KO healing.';
			entry.desc = 'Sets eight turns of hail. Aurora Veil lasts eight turns. Attacks have a 30% frostbite chance ' +
				'before hail modifiers. Disables eligible attacks. On faint, curses foes for two end-of-turn ticks of 1/8 max HP each. ' +
				'In Free-for-All only, when another Pokemon faints, heal 1/8 or 1/4 for Ice, hail or Curse. ' + ice;
		}
		entry.desc = (entry.desc || '') + ' Glaciation heals 1/8 at one and guards the next Court hit at two. ' +
			'Court allies crossing half HP grant a charge. The King falling awakens the Beast or extends it by two turns. ' +
			'The awakened Beast protects the Court from hail. Purge inflicts frostbite and fills Glaciation.';
	}
	table.uncheckedassault.shortDesc = 'Vital Spirit + Limber + Loyal Attendant. Fake Out becomes Fierce Devotion.';
	table.uncheckedassault.desc = 'Vital Spirit + Limber + Natural Cure. Heal replacements by 1/8. ' +
		'Below half HP gain one Speed stage per entry. Can sacrifice 1/4 HP to save the King once. Purge heals the Court by 1/4.';
}
