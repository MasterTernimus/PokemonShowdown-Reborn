'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
function sortedSources(learnset) {
	return Object.fromEntries(
		Object.entries(learnset).map(([id, sources]) => [
			id,
			[...sources].sort(
				(a, b) =>
					Number(b[0]) - Number(a[0]) || 'MTLREVDSC'.indexOf(a[1]) - 'MTLREVDSC'.indexOf(b[1])
			),
		])
	);
}
const levels = {
	icebeam: 0,
	safeguard: 1,
	haze: 1,
	tackle: 1,
	absorb: 5,
	growth: 7,
	iceball: 10,
	helpinghand: 13,
	frustration: 16,
	powdersnow: 20,
	hail: 23,
	iciclecrash: 27,
	snarl: 31,
	frostbreath: 34,
	leechseed: 37,
	terrainpulse: 46,
	darkpulse: 50,
	gigadrain: 52,
	synthesis: 60,
	blizzard: 78,
};
const machine =
	'auroraveil blizzard bulletseed charm chillingwater darkpulse earthpower energyball frostbreath gigadrain grassknot helpinghand icebeam icespinner iciclecrash iciclespear icywind lashout leafstorm magicalleaf nastyplot seedbomb sheercold snarl solarbeam solarblade sunnyday swift synthesis taunt torment weatherball memento freezedry naturepower pollenpuff protect shadowball waterpulse'.split(
		' '
	);
describe('Arboliva-Aevian approved independent form', () => {
	it('heals its partner on entry and recovers a spent berry in sun', () => {
		const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		const battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [
			[filler, filler, { species: 'Arboliva-Aevian', ability: 'Hospitality', item: 'Sitrus Berry', moves: ['protect'] }],
			[filler, filler],
		]);
		try {
			battle.makeChoices('team 123', 'team 12');
			const ally = battle.p1.active[0];
			ally.hp = 100;
			battle.makeChoices('move 1, switch 3', 'move 1, move 1');
			assert.equal(ally.hp, 100 + Math.floor(ally.baseMaxhp / 4));
			const tree = battle.p1.active[1];
			battle.field.setWeather('sunnyday', tree);
			tree.hp -= 10;
			assert(tree.eatItem());
			assert.equal(tree.item, '');
			battle.makeChoices('move 1, move 1', 'move 1, move 1');
			assert.equal(tree.item, 'sitrusberry');
		} finally {
			battle.destroy();
		}
	});
	it('matches ordinary Arboliva display tiers', () => {
		const base = Dex.species.get('arboliva'),
			regional = Dex.species.get('arbolivaaevian');
		for (const field of ['tier', 'doublesTier', 'natDexTier'])
			assert.equal(regional[field], base[field], field);
		assert.equal(regional.tier, 'PU');
	});
	it('has exact stats, typing and only resolved selectable slots', () => {
		const s = Dex.species.get('arbolivaaevian');
		assert(s.exists);
		assert.deepEqual(s.types, ['Ice', 'Dark']);
		assert.deepEqual(s.baseStats, { hp: 78, atk: 69, def: 90, spa: 125, spd: 109, spe: 39 });
		assert.equal(s.bst, 510);
		assert.deepEqual(s.abilities, {
			0: 'Hospitality',
			1: 'Arena Trap',
			H: "Winter's Malice",
			S: 'Bad Seeds',
		});
		assert.deepEqual(s.passives, ['harvest']);
		assert(!s.prevo);
		assert.equal(Dex.species.learnsetParent(s, true), null);
	});
	it('exact level and machine sources; no extra moves or duplicate Weather Ball', () => {
		const l = Dex.species.getLearnsetData('arbolivaaevian').learnset,
			expected = {};
		for (const [id, n] of Object.entries(levels)) expected[id] = ['9L' + n];
		for (const id of machine) (expected[id] ||= []).unshift('9M');
		assert.deepEqual(l, expected);
		assert.deepEqual(l.weatherball, ['9M']);
		for (const id of Object.keys(l)) assert(Dex.moves.get(id).exists, id);
	});
	it('does not inherit normal or pre-evolution moves', () => {
		const l = Dex.species.getFullLearnset('arbolivaaevian');
		assert.deepEqual(
			l.map(x => x.species.id),
			['arbolivaaevian']
		);
		for (const id of ['dazzlinggleam', 'alluringvoice', 'encore'])
			assert(!Dex.species.getLearnsetData('arbolivaaevian').learnset[id]);
	});
	it('keeps normal Arboliva independent with its own coverage additions', () => {
		const before = require('../../../artifacts/arboliva-aevian/normal-before.json');
		assert.deepEqual(JSON.parse(JSON.stringify(Dex.species.get('arboliva'))), before.species);
		assert.deepEqual(JSON.parse(JSON.stringify(Dex.species.getLearnsetData('arboliva'))), {
			...before.learnset,
			learnset: sortedSources({ ...before.learnset.learnset, floralhealing: ['9M'], shadowball: ['9M'], waterpulse: ['9M'] }),
		});
	});
	for (const ability of ['Hospitality', 'Bad Seeds', "Winter's Malice", 'Arena Trap'])
		it('accepts ' + ability + ' in the regional kit', () => {
			const v = new TeamValidator('gen9nofieldsinglesgame@@@Obtainable Abilities');
			const errors = v.validateSet({
				species: 'Arboliva-Aevian',
				ability,
				moves: ['naturepower', 'freezedry', 'pollenpuff', 'protect'],
				nature: 'Modest',
				evs: { hp: 252, spa: 252, spd: 4 },
			});
			assert.equal(errors, null);
		});
});
