'use strict';
const assert = require('assert').strict,
	{ Dex } = require('../../../dist/sim'),
	{
		buildCalculatorBattle,
		validateScenario,
		calculatorMetadata,
	} = require('../../../dist/sim/custom-calculator');
function input(actor, field = '') {
	return {
		format: 'gen9nofieldsinglesgame',
		field,
		move: 'Tackle',
		samples: 16,
		seed: 42,
		actors: [actor, ...Array.from({ length: 3 }, () => ({ species: 'Mew', ability: 'No Ability' }))],
	};
}
describe('Latest approved calculator engine parity', () => {
	for (const field of ['', 'electricterrain'])
		for (const status of ['par', 'brn', ''])
			it('Ursaring status and field ' + status + '/' + field, () => {
				const { battle, mons } = buildCalculatorBattle(
					validateScenario(
						input(
							{ species: 'Ursaring', ability: 'Savage Resolve', status, boosts: { spe: 1 } },
							field
						)
					),
					0
				);
				try {
					const p = mons[0],
						base = p.storedStats.spe;
					assert.deepEqual(p.getPassives(), ['quickfeet']);
					assert.equal(p.getStat('spe'), Math.floor(Math.floor(base * 1.5) * (field ? 2 : status ? 1.5 : 1)));
					assert.equal(
						battle.runEvent('ModifyAtk', p, mons[1], Dex.getActiveMove('tackle'), 100),
						status ? 150 : 100
					);
				} finally {
					battle.destroy();
				}
			});
	it('generated calculator inventory matches selected and passive identities', () => {
		const m = calculatorMetadata();
		for (const id of [
			'castform',
			'castformsunny',
			'zoroark',
			'zoroarkhisui',
			'meowscarada',
			'nidoking',
			'nidoqueen',
			'arcaninehisui',
			'dragonite',
			'dragonitemega',
			'ursaring',
			'duraludon',
			'murkrow',
			'porygon2',
			'dusclops',
			'gligar',
			'corsolagalar',
			'mightyena',
			'mightyenadeso',
			'toxicroakdeso',
			'cinccinodeso',
			'ursaluna',
			'ursalunabloodmoon',
			'archaludon',
			'tsareena',
			'tsareenaalt',
			'porygonz',
			'medicham',
			'slowbrogalar',
			'sinistcha',
			'sinistchamasterpiece',
			'kangaskhanmega',
		]) {
			const s = Dex.species.get(id),
				row = m.species.find(r => r.name === s.name);
			assert.deepEqual(row.abilities, s.abilities, id);
			assert.deepEqual(row.passives, s.passives, id);
		}
	});
});

describe('Latest calculator native passive damage deduplication', () => {
	for (const [species, ability, move] of [
		['Medicham', 'Pure Power', 'tackle'],
		['Kangaskhan-Mega', 'Parental Bond', 'tackle'],
		['Ursaluna-Bloodmoon', "Mind's Eye", 'psychic'],
	])
		it(species + ' selected primitive adds no second passive damage bonus', () => {
			const { calculateScenario } = require('../../../dist/sim/custom-calculator');
			const a = input({ species, ability });
			a.move = move;
			const active = calculateScenario(a).results;
			a.actors[0].ability = 'No Ability';
			assert.deepEqual(calculateScenario(a).results, active);
		});
	it('exposes Frozen Aura and preserves it over the chosen base field', () => {
		assert(calculatorMetadata().auras.some(a => a.id === 'frozenaura'));
		const x = input({ species: 'Mew', ability: 'No Ability' }, 'factoryterrain');
		x.aura = 'frozenaura';
		const { battle } = buildCalculatorBattle(validateScenario(x), 0);
		try {
			assert.equal(battle.field.terrain, 'factoryterrain');
			assert.equal(battle.field.auraField, 'frozenaura');
		} finally {
			battle.destroy();
		}
	});
});
