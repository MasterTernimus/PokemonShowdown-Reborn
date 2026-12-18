'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
describe('Explicit Kecleon and Drifblim passives', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const ability of ['Shed Skin', 'Protean'])
		it('Kecleon Protean works with ' + ability + ' and suppression', () => {
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[{ species: 'Kecleon', ability, moves: ['watergun', 'ember'] }],
				[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
			]);
			battle.makeChoices('team 1', 'team 1');
			const p = battle.p1.active[0],
				q = battle.p2.active[0];
			assert.deepEqual(p.getPassives(), ['protean']);
			p.addVolatile('gastroacid');
			battle.actions.runMove('watergun', p, p.getLocOf(q));
			assert.deepEqual(p.types, ['Water']);
			battle.turn++;
			battle.actions.runMove('ember', p, p.getLocOf(q));
			assert.deepEqual(p.types, ['Fire']);
			assert.equal(
				battle.log.filter(x => x.includes('|-start|') && x.includes('typechange')).length,
				2
			);
		});
	for (const ability of ['Unburden', 'Flare Boost'])
		it('Drifblim Flare Boost applies once with ' + ability, () => {
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[{ species: 'Drifblim', ability, moves: ['ember', 'shadowball'] }],
				[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
			]);
			battle.makeChoices('team 1', 'team 1');
			const p = battle.p1.active[0],
				q = battle.p2.active[0];
			assert.deepEqual(p.getPassives(), ['flareboost']);
			p.setStatus('brn');
			for (const mode of ['active', 'suppressed']) {
				if (mode === 'suppressed') p.addVolatile('gastroacid');
				for (const id of ['ember', 'shadowball'])
					assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove(id), 100), 150);
			}
		});
	it('moves Adaptive Cycle into Kecleon’s second slot', () => {
		assert.equal(Dex.species.get('kecleon').abilities[1], 'Adaptive Cycle');
	});
});
