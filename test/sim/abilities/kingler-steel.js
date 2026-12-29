'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim/dex');

describe('Kingler Water/Steel refinement', () => {
	let battle;
	afterEach(() => { battle?.destroy(); });
	function setup(ability = 'No Ability') {
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [
			[{ species: 'Kingler', ability, moves: ['splash'] }, { species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }, { species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1, 2', 'team 1, 2');
		return battle.p1.active[0];
	}
	function modified(id, source) {
		const move = battle.dex.getActiveMove(id);
		return battle.runEvent('ModifyMove', source, battle.p2.active[0], move, move);
	}
	it('assigns the current base and Gmax kits', () => {
		const kingler = Dex.species.get('Kingler');
		assert.deepEqual(kingler.types, ['Water', 'Steel']);
		assert.deepEqual(kingler.passives, ['titanpincer']);
		assert.deepEqual(kingler.abilities, { 0: 'Reef Armor', 1: 'Tough Claws', H: 'Shellcracker' });
		assert.deepEqual(Dex.species.get('Kingler-Gmax').types, ['Water', 'Steel']);
		assert.equal(Dex.species.get('Kingler-Gmax').abilities[0], 'Crushing Depths');
	});
	it('uses stronger Defense for Crabhammer and physical Steel but not special Steel or other attacks', () => {
		const p = setup(); p.storedStats.def = 500; p.storedStats.atk = 100;
		for (const id of ['crabhammer', 'hammerarm', 'ironhead', 'metalclaw']) assert(modified(id, p).titanPincer);
		for (const id of ['flashcannon', 'waterfall', 'bodyslam']) assert(!modified(id, p).titanPincer);
	});
	it('retains Attack when higher or tied, and considers current defensive stages', () => {
		const p = setup(); p.storedStats.def = 100; p.storedStats.atk = 200;
		const damage = () => {
			const move = modified('ironhead', p);
			move.willCrit = false;
			battle.randomizer = n => n;
			return battle.actions.getDamage(p, battle.p2.active[0], move);
		};
		const baseline = damage();
		p.storedStats.def = 200;
		assert.equal(damage(), baseline);
		p.boosts.def = 1;
		assert(damage() > baseline);
	});
	it('offers Hyper Cutter protection through the Titan Pincer passive', () => {
		const p = setup('Reef Armor');
		battle.boost({ atk: -1 }, p, battle.p2.active[0], battle.dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
		battle.boost({ atk: -1 }, p, p, battle.dex.moves.get('superpower'));
		assert.equal(p.boosts.atk, -1);
	});
});
