'use strict';
const assert = require('assert').strict,
	common = require('../../common');
let battle;
function start(ability, species = 'Overqwil') {
	battle = common.createBattle({ gameType: 'singles' }, [
		[{ species, ability, moves: ['splash'] }],
		[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
	]);
	if (battle.requestState === 'teampreview') battle.makeChoices('team 1', 'team 1');
	battle.field.terrain = '';
	battle.randomizer = x => x;
	return [battle.p1.active[0], battle.p2.active[0]];
}
describe('Water Bubble granted STAB removal', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const ability of ['Water Bubble', 'Sea Fiend'])
		for (const species of ['Overqwil', 'Araquanid'])
			for (const category of ['Physical', 'Special'])
				it(ability + ' uses its approved ' + category + ' Water multiplier on ' + species, () => {
					const [p, t] = start(ability, species),
						m = battle.dex.getActiveMove('watergun');
					Object.assign(m, { category, basePower: 60, willCrit: false });
					battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, t);
					assert(!m.forceSTAB);
					const stat = category === 'Physical' ? 'atk' : 'spa',
						multiplier = ability === 'Water Bubble' ? 2 : 1;
					assert.equal(
						battle.runEvent(category === 'Physical' ? 'ModifyAtk' : 'ModifySpA', p, t, m, 1000),
						1000 * multiplier
					);
					const actual = battle.actions.getDamage(p, t, m);
					p.setAbility('No Ability');
					p.storedStats[stat] *= multiplier;
					assert.equal(battle.actions.getDamage(p, t, m), actual);
					if (species === 'Araquanid') {
						p.setType('Normal');
						assert(battle.actions.getDamage(p, t, m) < actual);
					}
				});
	for (const ability of ['Water Bubble', 'Sea Fiend'])
		it(ability + ' preserves independently granted forceSTAB and protective hooks', () => {
			const [p, t] = start(ability),
				m = battle.dex.getActiveMove('watergun');
			m.forceSTAB = true;
			battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, t);
			assert.equal(m.forceSTAB, true);
			const veil = ability === 'Sea Fiend';
			assert.equal(!!p.volatiles.aquaring, veil);
			assert.equal(!!p.trySetStatus('brn', t), !veil);
			assert.equal(p.runStatusImmunity('sandstorm'), !veil);
			assert.equal(p.runStatusImmunity('hail'), !veil);
			for (const category of ['Physical', 'Special']) {
				const fire = battle.dex.getActiveMove('ember');
				fire.category = category;
				assert.equal(
					battle.runEvent(category === 'Physical' ? 'ModifyAtk' : 'ModifySpA', t, p, fire, 1000),
					500
				);
			}
			p.status = 'brn';
			battle.singleEvent('Update', p.getAbility(), p.abilityState, p);
			assert.equal(p.status, veil ? '' : 'brn');
		});
	it('preserves unrelated Water forceSTAB and neither ability gains Water Veil residual healing', () => {
		const [p, t] = start('Divine Mockery'),
			m = battle.dex.getActiveMove('watergun');
		battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, t);
		assert.equal(m.forceSTAB, true);
		p.setAbility('Water Bubble');
		p.status = 'par';
		battle.field.terrain = 'watersurfaceterrain';
		battle.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		assert.equal(p.status, 'par');
		assert.equal(battle.dex.abilities.get('seafiend').onResidual, undefined);
	});
});
