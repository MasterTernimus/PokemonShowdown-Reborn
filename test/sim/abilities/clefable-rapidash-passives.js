'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
describe('Clefable and Galarian Rapidash passive updates', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('preserves exact form scope and other slots', () => {
		assert.deepEqual(Dex.species.get('clefable').abilities, {
			0: 'Void Promise',
			S: 'Endless Pursuit',
			1: 'Magic Guard',
			H: 'Unaware',
		});
		assert.deepEqual(Dex.species.get('clefable').passives, ['friendguard']);
		assert.deepEqual(Dex.species.get('clefablemega').passives, ['magicbounce']);
		assert.deepEqual(Dex.species.get('rapidash').passives, ['racingspirit']);
		assert.deepEqual(Dex.species.get('rapidashgalar').passives, ['guidinggallop']);
	});
	it('Magic Guard protects only while selected and active', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Clefable', ability: 'Magic Guard', moves: ['splash'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		const p = battle.p1.active[0],
			hp = p.hp;
		battle.damage(20, p, p, Dex.conditions.get('psn'));
		assert.equal(p.hp, hp);
		p.setAbility('Unaware');
		assert(!p.hasAbilityOrPassive('magicguard'));
		battle.damage(20, p, p, Dex.conditions.get('psn'));
		assert.equal(p.hp, hp - 20);
	});
	for (const ability of ['Speed Boost', 'Pastel Veil'])
		it('Guiding Gallop passive retains Pastel Veil with ' + ability + ' applies once', () => {
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[{ species: 'Rapidash-Galar', ability, moves: ['splash'] }],
				[{ species: 'Mew', ability: 'No Ability', moves: ['sludge'] }],
			]);
			battle.makeChoices('team 1', 'team 1');
			const p = battle.p1.active[0],
				q = battle.p2.active[0];
			p.addVolatile('gastroacid');
			assert(!p.setStatus('tox', q));
			battle.actions.runMove('sludge', q, q.getLocOf(p));
			assert.equal(q.boosts.atk, -1);
			assert.equal(q.boosts.spa, -1);
		});
});
