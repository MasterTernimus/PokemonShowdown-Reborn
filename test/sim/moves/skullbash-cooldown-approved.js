'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Skull Bash fresh-use cooldown', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(item = '') {
		const p = {
				species: 'Mew',
				ability: 'No Ability',
				item,
				moves: ['skullbash', 'tackle', 'bloodmoon', 'protect'],
			},
			q = {
				species: 'Mew',
				ability: 'No Ability',
				moves: ['splash', 'protect', 'tackle', 'encore'],
			};
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[p, { ...p, item: '' }],
			[q, { ...q }],
		]);
		if (b.requestState === 'teampreview') b.makeChoices('team 12', 'team 12');
		for (const side of b.sides) for (const p of side.pokemon) p.hp = p.maxhp = p.baseMaxhp = 10000;
		return [b.p1.active[0], b.p2.active[0]];
	}
	function request(p, id = 'skullbash') {
		return p.getMoveRequestData().moves.find(m => m.id === id);
	}
	function finish(p, item = '', foe = 'move splash') {
		b.makeChoices('move skullbash', 'move splash');
		if (p.volatiles.twoturnmove) b.makeChoices('move skullbash', foe);
	}
	it('exposes charge -> usable forced release -> disabled fresh use -> another action -> usable again', () => {
		const [p, q] = setup();
		b.makeChoices('move skullbash', 'move splash');
		assert(p.volatiles.skullbash);
		assert(p.volatiles.twoturnmove);
		assert.equal(q.hp, 10000);
		assert(request(p) && !request(p).disabled);
		b.makeChoices('move skullbash', 'move splash');
		assert(q.hp < 10000);
		assert(!p.volatiles.twoturnmove);
		assert(request(p).disabled);
		assert.throws(() => b.choose('p1', 'move skullbash'), /disabled/);
		b.makeChoices('move tackle', 'move splash');
		assert(!request(p).disabled);
		b.makeChoices('move skullbash', 'move splash');
		assert(p.volatiles.twoturnmove);
		assert(request(p) && !request(p).disabled);
		assert.equal(p.boosts.atk, 2);
		assert.equal(p.boosts.def, 2);
		assert.equal(p.boosts.spd, 2);
	});
	it('Power Herb completes immediately, consumes the item and disables only the next fresh use', () => {
		const [p, q] = setup('Power Herb');
		finish(p);
		assert.equal(p.item, '');
		assert(q.hp < 10000);
		assert(!p.volatiles.twoturnmove);
		assert(!p.volatiles.skullbash);
		assert(request(p).disabled);
		b.makeChoices('move tackle', 'move splash');
		assert(!request(p).disabled);
	});
	it('matches Blood Moon following Protect and misses', () => {
		for (const id of ['skullbash', 'bloodmoon'])
			for (const mode of ['protect', 'miss']) {
				const [p, q] = setup();
				if (id === 'skullbash') b.makeChoices('move skullbash', 'move splash');
				if (mode === 'miss') b.onEvent('Accuracy', b.format, () => false);
				b.makeChoices('move ' + id, mode === 'protect' ? 'move protect' : 'move splash');
				assert(p.getMoveData(id).disabled, id + '/' + mode);
				assert(!p.volatiles.twoturnmove);
				b.destroy();
				b = null;
			}
	});
	it('switching resets the selection restriction just like Blood Moon', () => {
		const [p] = setup();
		finish(p);
		assert(request(p).disabled);
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert.equal(b.p1.active[0], p);
		assert(!request(p).disabled);
	});
	it('Choice lock leaves the forced release usable, then falls back to Struggle', () => {
		for (const id of ['skullbash', 'bloodmoon']) {
			const [p] = setup('Choice Scarf');
			b.makeChoices('move ' + id, 'move splash');
			if (id === 'skullbash') {
				assert(request(p) && !request(p).disabled);
				b.makeChoices('move skullbash', 'move splash');
			}
			assert(p.getMoveData(id).disabled);
			assert.equal(p.getMoveRequestData().moves[0].id, 'struggle');
			b.destroy();
			b = null;
		}
	});
	it('Encore does not block the forced release and leaves no selectable consecutive fresh use', () => {
		const [p] = setup();
		b.makeChoices('move skullbash', 'move encore');
		assert(request(p) && !request(p).disabled);
		b.makeChoices('move skullbash', 'move splash');
		assert(p.getMoveData('skullbash').disabled);
		assert.equal(p.getMoveRequestData().moves[0].id, 'struggle');
	});
	it('preserves charge protection instead of sharing Blood Moon hint volatile handling', () => {
		const [p] = setup();
		b.makeChoices('move skullbash', 'move splash');
		assert(p.volatiles.skullbash);
		assert.equal(b.runEvent('ModifyDamage', b.p2.active[0], p, Dex.getActiveMove('tackle'), 100), 80);
	});
});
describe('Approved independent Ursaluna stats', () => {
	it('sets both requested reviewed spreads without changing their kits', () => {
		const regular = Dex.species.get('ursaluna'),
			blood = Dex.species.get('ursalunabloodmoon');
		assert.deepEqual(regular.baseStats, { hp: 130, atk: 140, def: 115, spa: 45, spd: 95, spe: 50 });
		assert.deepEqual(blood.baseStats, { hp: 115, atk: 70, def: 124, spa: 135, spd: 84, spe: 52 });
		assert.equal(regular.bst, 575);
		assert.equal(blood.bst, 580);
		assert.deepEqual(regular.abilities, { 0: 'Raging Beast', 1: 'Bulletproof', H: 'Territorial' });
		assert.deepEqual(blood.abilities, { 0: 'Bloodmoon Gaze', 1: 'Lunar Dread', H: 'Shadow Shield' });
		assert.deepEqual(regular.passives, ['unnerve']);
		assert.deepEqual(blood.passives, ['mindseye']);
	});
});
