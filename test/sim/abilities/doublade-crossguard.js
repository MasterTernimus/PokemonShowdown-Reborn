'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Doublade’s paired blades', () => {
	let battle, blade, foe;
	const set = ability => ({ species: 'Doublade', ability, moves: ['sacredsword', 'shadowclaw', 'ironhead'], nature: 'Adamant', evs: { hp: 252, atk: 252, spd: 4 } });
	function start(ability = 'Crossguard') {
		const partner = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle([[set(ability), partner], [partner]]);
		blade = battle.p1.active[0];
		foe = battle.p2.active[0];
		for (const p of [blade, foe]) p.hp = p.maxhp = p.baseMaxhp = 3000;
	}
	const attack = (move, source = blade, target = foe) => battle.actions.useMove(move, source, { target });
	afterEach(() => battle?.destroy());

	it('offers a legal Crossguard set and gives Doublade passive Dual Wield', () => {
		assert.deepEqual(Dex.species.get('doublade').abilities, {
			0: 'No Guard', 1: 'Spirit Knight', H: 'Crossguard', S: 'Azure Flash',
		});
		assert.deepEqual(Dex.species.get('doublade').passives, ['dualwield']);
		assert.deepEqual(Dex.species.get('honedge').passives, []);
		assert.deepEqual(Dex.species.get('aegislash').passives, ['stancechange']);
		const errors = TeamValidator.get('gen9nofieldsinglesgame').validateSet(set('Crossguard')) || [];
		assert.deepEqual(errors, []);
	});
	for (const ability of ['No Guard', 'Sharpness', 'Crossguard']) {
		it('lands two slicing hits with ' + ability, () => {
			start(ability);
			battle.boost({ atk: -1 }, blade, foe, Dex.abilities.get('intimidate'));
			assert.equal(blade.boosts.atk, -1);
			attack('sacredsword');
			assert(battle.log.some(line => line.startsWith('|-hitcount|') && line.endsWith('|2')));
			assert.equal(!!blade.volatiles.crossguard, ability === 'Crossguard');
		});
	}
	it('stores one guard and reduces only the first hit of a multi-hit attack', () => {
		start();
		attack('sacredsword');
		attack('shadowclaw');
		assert(blade.volatiles.crossguard);
		assert.equal(battle.log.filter(l => l.includes('|-start|') && l.includes('Crossguard')).length, 1);
		const move = { ...Dex.getActiveMove('watergun'), accuracy: true, damage: 40, multihit: 3 };
		const before = blade.hp;
		attack(move, foe, blade);
		assert.equal(before - blade.hp, 30 + 40 + 40);
		assert(!blade.volatiles.crossguard);
		attack('sacredsword');
		assert(blade.volatiles.crossguard);
	});
	it('requires a direct slicing hit on a foe and clears a ready guard on switch', () => {
		start();
		attack('ironhead');
		assert(!blade.volatiles.crossguard);
		foe.addVolatile('protect');
		attack('sacredsword');
		assert(!blade.volatiles.crossguard);
		foe.removeVolatile('protect');
		foe.addVolatile('substitute');
		attack('sacredsword');
		assert(!blade.volatiles.crossguard);
		foe.removeVolatile('substitute');
		attack('shadowclaw');
		battle.damage(40, blade, foe, Dex.conditions.get('brn'));
		assert(blade.volatiles.crossguard);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(battle.p1.active[0], blade);
		assert(!blade.volatiles.crossguard);
	});
});
