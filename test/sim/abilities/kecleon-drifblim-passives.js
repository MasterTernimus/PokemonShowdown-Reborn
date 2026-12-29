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
	for (const ability of ['Shed and Seek', 'Protean'])
		it('Kecleon keeps Sticky Hold with ' + ability + ' and suppression', () => {
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[{ species: 'Kecleon', ability, moves: ['watergun', 'ember'] }],
				[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
			]);
			battle.makeChoices('team 1', 'team 1');
			const p = battle.p1.active[0],
				q = battle.p2.active[0];
			assert.deepEqual(p.getPassives(), ['prismskin']);
			battle.actions.runMove('watergun', p, p.getLocOf(q));
			const type = ability === 'Protean' ? 'Water' : 'Normal';
			assert.deepEqual(p.types, [type]);
			p.addVolatile('gastroacid');
			battle.turn++;
			battle.actions.runMove('ember', p, p.getLocOf(q));
			assert.deepEqual(p.types, [type]);
			assert.deepEqual(p.getPassives(), ['prismskin']);
			assert.equal(
				battle.log.filter(x => x.includes('|-start|') && x.includes('typechange')).length,
				ability === 'Protean' ? 1 : 0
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
