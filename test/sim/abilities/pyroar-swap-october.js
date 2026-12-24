'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim/dex');
describe('Approved Pyroar ability swap', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(gender = 'M', ffa = false) {
		const p = {
				species: 'Pyroar',
				gender,
				ability: 'No Ability',
				item: 'Pyroarite',
				moves: ['splash', 'solarbeam'],
			},
			f = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'nastyplot'] };
		battle = common.createBattle(
			{ formatid: ffa ? 'gen9freeforall4pdragonsden' : 'gen9nofieldsinglesgame' },
			ffa ? [[p], [f], [f], [f]] : [[p], [f]]
		);
		battle.makeChoices(...Array(ffa ? 4 : 2).fill('team 1'));
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('base Pyroar replaces only its Supreme Overlord slot', () => {
		assert.deepEqual(Dex.species.get('pyroar').abilities, {
			0: 'Fire Mane',
			1: 'Royal Decree',
			H: 'Pridecall',
			S: 'Colourless King',
		});
		assert.equal(Dex.species.get('pyroarmega').abilities[0], 'Royal Sun');
	});
	for (const gender of ['M', 'F'])
		it(
			gender +
			' Pyroar has Royal Decree before Mega Evolution and only Unnerve/Supreme Overlord afterward',
			() => {
				const [p, t] = setup(gender);
				t.boosts.atk = 2;
				t.side.addSideCondition('reflect', t);
				p.setAbility('Royal Decree');
				assert.equal(t.boosts.atk, 0);
				assert(!t.side.getSideCondition('reflect'));
				battle.makeChoices('move splash mega', 'move splash');
				assert.equal(p.ability, 'royalsun');
				assert(p.hasAbility('unnerve'));
				assert(!p.hasAbility('drought'));
				assert(p.hasAbility('supremeoverlord'));
				assert(!p.hasAbility('royaldecree'));
				assert.equal(battle.field.weather, '');
			}
		);
	for (const ffa of [false, true])
		it(
			'Royal Sun recovers after five actual faints without clearing foes or screens in ' +
			(ffa ? 'FFA' : 'Singles'),
			() => {
				const [p, t] = setup('M', ffa);
				p.side.totalFainted = ffa ? 3 : 5;
				t.boosts.atk = 2;
				t.side.addSideCondition('reflect', t);
				p.hp = 1;
				p.setAbility('Royal Sun');
				assert.equal(p.hp, ffa ? 1 : 1 + Math.floor(p.baseMaxhp / 4));
				assert.equal(p.boosts.atk, 0);
				assert.equal(p.boosts.spa, 0);
				assert.equal(t.boosts.atk, 2);
				assert(t.side.getSideCondition('reflect'));
				assert(t.side.addSideCondition('lightscreen', t));
				battle.boost({ spa: 2 }, t, t, battle.dex.moves.get('nastyplot'));
				assert.equal(t.boosts.spa, 2);
			}
		);
	it('Royal Sun loses Decree charge skipping and Chessboard bulk', () => {
		const [p, t] = setup();
		p.setAbility('Royal Sun');
		battle.field.terrain = 'chessboardterrain';
		assert.equal(battle.runEvent('ModifyDef', p, t, null, 100), 100);
		assert.equal(battle.runEvent('ModifySpD', p, t, null, 100), 100);
		const m = battle.dex.getActiveMove('solarbeam');
		battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, t);
		assert(m.flags.charge);
	});
	it('Authority Clause no longer counts Royal Sun as Royal Decree or double-counts a base Pyroar Mega set', () => {
		const rule = Dex.formats.get('authorityclause'),
			ctx = { dex: Dex, toID: s => s.toLowerCase().replace(/[^a-z0-9]/g, '') };
		assert.equal(
			rule.onValidateTeam.call(ctx, [
				{ species: 'Pyroar', ability: 'Royal Decree', item: 'Pyroarite' },
			]),
			undefined
		);
		assert.equal(
			rule.onValidateTeam.call(ctx, [
				{ species: 'Pyroar-Mega', ability: 'Royal Sun', item: '' },
				{ species: 'Nidoking', ability: 'Royal Decree', item: '' },
			]),
			undefined
		);
	});
});
