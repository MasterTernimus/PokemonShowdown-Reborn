/** Shared by the battle dex, exported client and ability selectors. */
export const formSummaries: Record<string, string> = {
	mimecraft: 'Technician. Priority screens heal the weakest ally once per entry.',
	holycow: 'Thick Fat. Two charges let the next hit set Holy. Milk Drink can cure status.',
	steelwingescort: 'Pressure + Sworn Duty. U-turn shields the replacement from hazards.',
	witchbeasttamer: 'Pressure + Unnerve. Hunts one foe for 20% more damage dealt and 20% less taken.',
	frozenpromise: 'Ice Body. First hit deals 25% less. Ice and Fairy hits build toward hail.',
	endlesspursuit: 'Misaligned Stars + Sturdy. A Sturdy save grants two Revisions. Upgrades counters.',
	prismscale: 'Friend Guard + Swift Swim + Mutable Flesh.',
	ironwill: 'Prism Armor + Whiplash. Iron Pressure anchors Steelix and heals on release.',
	sacrededge: 'Dual Wield + Divine Favor. Sharpness replaces the slicing multiplier.',
	heavyartillery: 'Pulse and bullet moves gain 1.75x power, or 2x with Full Output. Includes Counter Battery.',
	expiration: 'Hydra Bond + Berserk. Dark and Dragon hits build to break screens and Taunt.',
	patternshift: 'Protean + Shed Skin.',
	adaptivepower: 'Magic Guard + Huge Power.',
	truedevotion: 'Prankster + Technician.',
	apexarmor: 'Bulletproof + Stalwart. Contact attackers take Rough Skin damage.',
	phalanxform: 'Hydra Bond + Friend Guard. Fighting or Steel hits charge a 3-turn Reflect.',
	relentlesshunt: 'Rough Skin. +1 priority up to 60 BP, or 70 BP on Cold Eclipse.',
	rimeknuckle: 'Iron Fist + Ice Body. Attacks can cause frostbite. KOs restore HP.',
	treasuretitan: 'Absorbs Ground for 1/4 HP. Weight-based moves have at least 120 power.',
	furnaceengine: 'Steam Engine (+6 Speed on Fire or Water hits), Flame Body, Solid Rock and Fire chip.',
	alloycore: 'Magic Guard + Stalwart.',
	fortressshell: 'Tidal Monarch + Stalwart + Friend Guard. Absorbs Electric on certain fields.',
	warship: 'Swift Swim + Strong Jaw.',
	bakedbliss: 'Well-Baked Body, Sweet Veil, Gluttony and Ripen. Berries repair the Raid Barrier.',
	mountainhunger: 'Sap Sipper + Thick Fat. Fortress restores a consumed Berry.',
	auroraresonance: 'Water/Ice hits cure the active team. Aurora Veil boosts those attacks by 20%.',
	irondominion: 'Pressure + Mirror Armor.',
	phantombarrage: 'Clear Body + Levitate + Hydra Bond. Dragon Darts and Spirit Volley gain 20% power.',
	grandmarksman: 'Mega Launcher + Dual Wield. First Water hit per entry raises critical-hit rate.',
	burningcrown: 'Blazing Monarch + Levitate. Moves gain 10% accuracy.',
	tidaljaw: 'Strong Jaw + Swift Swim.',
	grandstriker: 'Striker + Rising Striker. G-Max Fireball gains 40% power.',
	afterlifegate: 'Shadow Shield. Special Ghost/Poison hits can curse every other turn. Own KOs heal.',
};

export function applyFormText(table: Record<Lowercase<string>, { shortDesc?: string, desc?: string }>) {
	for (const [id, shortDesc] of Object.entries(formSummaries)) {
		if (table[id as Lowercase<string>]?.desc) table[id as Lowercase<string>].shortDesc = shortDesc;
	}
	const revise = (id: string, change: (description: string) => string) => {
		const text = table[id as Lowercase<string>];
		if (text?.desc) text.desc = change(text.desc);
	};
	revise('holycow', () => 'Thick Fat. Gain one charge per foe damaged per attack. Switching keeps charges. ' +
		'At two, the next damaging hit sets Holy Field for five turns. Cannot charge during Holy or replace protected fields. ' +
		'Once per entry, Milk Drink cures status if it restores HP.');
	revise('mimecraft', d => 'Technician boosts attacks of 60 power or less by 50%. ' + d);
	revise('prismscale', d => d + ' Mutable Flesh cures status and heals 1/4 HP after surviving a super-effective hit once per entry, ' +
		'then halves damage from that type until switching.');
	for (const id of ['witchbeasttamer', 'steelwingescort', 'froststalker']) {
		revise(id, d => 'Pressure lowers opposing defenses on entry and drains extra PP. ' + d);
	}
	revise('endlesspursuit', d => 'Includes Misaligned Stars against repeated attacks. ' + d);
	for (const id of ['frozenpromise', 'auroradomain']) {
		revise(id, d => 'Ice Body restores HP in hail and can frostbite on contact. ' + d);
	}
	const recovery = ' Heals 1/16 max HP each turn. Immune to sandstorm and hail damage.';
	const reduction = 'Takes 10% less attack damage, or 32.5% less from super-effective attacks.';
	for (const id of ['ironwill', 'alloycore']) revise(id, d => d.replace(recovery, ''));
	for (const id of ['warship', 'tidaljaw', 'rimeknuckle']) {
		revise(id, d => d.replace(reduction, '').replace('  ', ' ').trim());
	}
	revise('sacrededge', d => d.replace(' Entry heals adjacent allies by 1/4 HP (1/3 on Fairy Tale).', ''));
	revise('heavyartillery', d => d.replace('have double power', 'have 1.75x power (2x with Full Output)')
		.replace('Artillery uses its stronger 2x multiplier without stacking.', 'The two power bonuses do not stack.'));
	revise('patternshift', d => d.split(' Ignores target Defense')[0]);
	revise('truedevotion', d => d.replace('Prankster, Serene Grace and Technician', 'Prankster and Technician')
		.replace(/ Doubles move secondary-effect.*?again\./, ''));
	revise('apexarmor', d => d.split(recovery)[0]);
	revise('phalanxform', d => d.replace(/ Prevents critical hits.*?its stats\./, ' '));
	revise('treasuretitan', d => d.replace(/ On entry, lowers adjacent.*?less super-effective attack damage\./, ''));
	revise('furnaceengine', d => d.replace(' Heals 1/16 max HP each turn.', ''));
	revise('fortressshell', d => d.replace(/Guardian Presence boosts.*?by 25%\./, 'Friend Guard reduces damage to allies by 25%.'));
	revise('bakedbliss', d => d.replace(/ Incoming Fire and Ice.*?Immune to hail damage\./, ''));
	revise('mountainhunger', d => d.replace(' Sleep lasts half as long, rounded down.', ''));
	revise('irondominion', d => d.replace(' and heals its ally like Sworn Duty', ''));
	revise('phantombarrage', d => d.replace(/ Moves bypass Substitute.*?and Mist\./, ''));
	revise('grandmarksman', d => d.replace(' Water attacks gain 1.2x power.', ''));
	revise('burningcrown', d => d.replace(/^On entry, lowers adjacent.*?rules\. /, ''));
	revise('grandstriker', d => d.replace(' Defiant grants +2 Attack when an opponent lowers its stats.', ''));
	revise('afterlifegate', d => d.replace(/^Once per turn after/, 'At most once every two turns, after'));
}
