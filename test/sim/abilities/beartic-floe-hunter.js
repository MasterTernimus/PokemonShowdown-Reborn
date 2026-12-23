'use strict';
const assert = require('assert').strict,
	common = require('../../common');
const { Dex } = require('../../../dist/sim');
let battle;
function setup(weather = '', field = '') {
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[{ species: 'Beartic', ability: 'Floe Hunter', moves: ['crunch', 'icebeam', 'splash'] }],
		[
			{ species: 'Mew', ability: 'No Ability', moves: ['splash', 'flamethrower'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
		],
	]);
	battle.makeChoices('team 1', 'team 12');
	const p = battle.p1.active[0],
		q = battle.p2.active[0];
	if (weather) battle.field.setWeather(weather, p);
	if (field) {
		battle.field.startTerrain(field);
		battle.field.terrainState.startingField = false;
		battle.field.clearWeather();
	}
	return [p, q];
}
describe('Beartic approved Thick Fat and Floe Hunter', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('retains Thick Fat, the later bulk rebalance, and selectable slots', () => {
		const s = Dex.species.get('beartic'),
			old = require('../../../artifacts/beartic/before.json');
		assert.deepEqual(s.passives, ['thickfat']);
		assert.deepEqual(s.abilities, { ...old.abilities, S: 'Frozen Promise' });
		assert.deepEqual(s.types, old.types);
		assert.deepEqual(s.baseStats, require('./passive-approval-overlays').stats('beartic', old.baseStats));
		assert.equal(s.bst, 525);
	});
	for (const weather of ['hail', 'snow', ''])
		for (const types of [['Water'], ['Water', 'Dragon'], ['Normal']])
			for (const category of ['Physical', 'Special'])
				it('no old generic physical multiplier: ' + weather + '/' + types + '/' + category, () => {
					const [p, q] = setup(weather);
					q.setType(types);
					const m = Object.assign(Dex.getActiveMove('crunch'), { category });
					assert.equal(battle.runEvent('ModifyDamage', p, q, m, 100), 100);
					battle.runEvent('ModifyMove', p, q, m, m);
					assert.notEqual(m.willCrit, true);
				});
	for (const mode of ['gastroacid', 'neutralizinggas', 'cloudnine', 'airlock', 'aura', 'ally'])
		it('no hunting bonus for ' + mode, () => {
			const [p, q] = setup(mode === 'aura' ? '' : 'hail');
			q.setType(['Water']);
			if (mode === 'gastroacid') p.addVolatile('gastroacid', q);
			if (['neutralizinggas', 'cloudnine', 'airlock'].includes(mode)) q.setAbility(mode);
			if (mode === 'aura') battle.field.setAura('frozenaura', 5, p, Dex.moves.get('snowscape'));
			const target = mode === 'ally' ? p : q;
			if (mode === 'ally') p.setType(['Water']);
			assert.equal(
				battle.runEvent('ModifyDamage', p, target, Dex.getActiveMove('crunch'), 100),
				100
			);
		});
	for (const field of ['icyterrain', 'snowymountainterrain', 'coldeclipseterrain'])
		it('retains Slush Rush field Speed on ' + field, () => {
			const [p, q] = setup('', field);
			assert.equal(battle.runEvent('ModifySpe', p, q, null, 100), 200);
			q.setType(['Water']);
			assert.equal(battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove('crunch'), 100), 100);
		});
	for (const ability of ['Floe Hunter', 'Thick Fat'])
		for (const suppressed of [false, true])
			it('Thick Fat passive once with ' + ability + ' suppressed ' + suppressed, () => {
				const [p, q] = setup();
				p.setAbility(ability);
				if (suppressed) p.addVolatile('gastroacid', q);
				assert.equal(
					battle.runEvent('ModifySpA', q, p, Dex.getActiveMove('flamethrower'), 100),
					50
				);
				assert.equal(battle.runEvent('ModifyAtk', q, p, Dex.getActiveMove('icepunch'), 100), 50);
			});
});
