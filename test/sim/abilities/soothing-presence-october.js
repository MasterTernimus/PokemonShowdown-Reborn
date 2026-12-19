'use strict';
const assert = require('assert').strict,
	common = require('../../common');
const { Dex } = require('../../../dist/sim/dex');
const { abilityIncludesComponent } = require('../../../dist/data/ability-components');
describe('Soothing Presence', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function setup(format) {
		const p = { species: 'Sylveon', ability: 'Soothing Presence', moves: ['splash'] },
			f = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		const ids = {
			singles: 'gen9nofieldsinglesgame',
			doubles: 'gen9nofielddoublesbattle',
			ffa: 'gen9freeforall4pmistyfieldadrienn',
		};
		const teams =
			format === 'ffa' ?
				[[p], [f], [f], [f]] :
				format === 'doubles' ?
					[
						[p, f],
						[f, f],
					] :
					[[p], [f]];
		battle = common.createBattle({ formatid: ids[format] }, teams);
		battle.makeChoices(...teams.map(t => (t.length === 2 ? 'team 12' : 'team 1')));
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('keeps Aroma Veil in Soothing Presence and offers Natural Cure separately', () => {
		assert.deepEqual(Dex.species.get('Sylveon').abilities, {
			0: 'Chasing Stars',
			1: 'Soothing Presence',
			H: 'Natural Cure',
		});
		assert(abilityIncludesComponent('Soothing Presence', 'Friend Guard'));
		assert(abilityIncludesComponent('Soothing Presence', 'Aroma Veil'));
	});
	for (const format of ['singles', 'doubles', 'ffa'])
		it(
			format + ' protects its holder from all Aroma Veil conditions, without self damage reduction',
			() => {
				const [p, t] = setup(format);
				for (const status of ['attract', 'disable', 'encore', 'healblock', 'taunt', 'torment'])
					assert.equal(
						battle.runEvent(
							'TryAddVolatile',
							p,
							t,
							battle.dex.moves.get(status),
							battle.dex.conditions.get(status)
						),
						null,
						status
					);
				const move = battle.dex.getActiveMove('tackle');
				assert.equal(battle.runEvent('ModifyDamage', t, p, move, 100), 100);
				assert.equal(
					battle.runEvent(
						'TryAddVolatile',
						t,
						p,
						battle.dex.moves.get('taunt'),
						battle.dex.conditions.get('taunt')
					).id,
					'taunt'
				);
			}
		);
	it('protects a Doubles ally from disruption and reduces its attack damage by 25%', () => {
		const [p, t] = setup('doubles'),
			ally = battle.p1.active[1];
		assert.equal(
			battle.runEvent('ModifyDamage', t, ally, battle.dex.getActiveMove('tackle'), 100),
			75
		);
		assert.equal(
			battle.runEvent(
				'TryAddVolatile',
				ally,
				t,
				battle.dex.moves.get('taunt'),
				battle.dex.conditions.get('taunt')
			),
			null
		);
	});
	it('gives no damage reduction or Aroma Veil to opposing FFA trainers', () => {
		const [p, t] = setup('ffa');
		for (const side of battle.sides.slice(1)) {
			const foe = side.active[0];
			assert.equal(
				battle.runEvent('ModifyDamage', p, foe, battle.dex.getActiveMove('tackle'), 100),
				100
			);
			assert.equal(
				battle.runEvent(
					'TryAddVolatile',
					foe,
					p,
					battle.dex.moves.get('taunt'),
					battle.dex.conditions.get('taunt')
				).id,
				'taunt'
			);
		}
	});
	it('blocks an actual Taunt in Singles and allows it when suppressed', () => {
		const [p, t] = setup('singles');
		battle.actions.useMove('taunt', t, { target: p });
		assert(!p.volatiles.taunt);
		p.addVolatile('gastroacid');
		battle.actions.useMove('taunt', t, { target: p });
		assert(p.volatiles.taunt);
	});
});
