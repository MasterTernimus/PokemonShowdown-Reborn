'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
describe('Ursaring Quick Feet passive', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const ability of ['Savage Resolve', 'Tough Claws', 'Intimidate', 'Quick Feet'])
		for (const status of ['brn', 'psn', 'par', ''])
			for (const electric of [false, true])
				it(ability + '/' + status + '/' + electric, () => {
					battle = common.createBattle([
						[{ species: 'Ursaring', ability, moves: ['splash'] }],
						[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
					]);
					if (battle.requestState === 'teampreview') battle.makeChoices();
					const p = battle.p1.active[0],
						q = battle.p2.active[0];
					battle.field.terrain = electric ? 'electricterrain' : '';
					p.status = status;
					p.storedStats.spe = 200;
					const expected = electric ? 400 : status ? 300 : 200;
					assert.equal(p.getStat('spe'), expected);
					p.boosts.spe = 1;
					assert.equal(p.getStat('spe'), expected * 1.5);
					p.addVolatile('gastroacid', q);
					assert.equal(p.getStat('spe'), expected * 1.5);
					p.status = '';
					p.boosts.spe = 0;
					assert.equal(p.getStat('spe'), electric ? 400 : 200);
				});
	it('keeps approved selected slots and stats', () => {
		const s = Dex.species.get('ursaring');
		assert.deepEqual(s.abilities, { 0: 'Savage Resolve', 1: 'Tough Claws', H: 'Intimidate', S: 'Broken Sanctuary' });
		assert.deepEqual(s.baseStats, { hp: 100, atk: 130, def: 80, spa: 40, spd: 80, spe: 70 });
	});
});
