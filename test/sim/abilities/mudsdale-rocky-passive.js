'use strict';
const assert = require('assert').strict,
	common = require('../../common');
const { Dex } = require('../../../dist/sim');
let battle;
function setup(ability = 'Broken Sanctuary', foe = 'No Ability') {
	const set = (species, ability) => ({
		species,
		ability,
		moves: ['tackle', 'headbutt', 'rockwrecker', 'splash'],
	});
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[set('Mudsdale', ability)],
		[set('Mew', foe)],
	]);
	battle.makeChoices('team 1', 'team 1');
	const [p, q] = [battle.p1.active[0], battle.p2.active[0]];
	p.hp = 2000;
	p.maxhp = p.baseMaxhp = 4000;
	q.hp = q.maxhp = q.baseMaxhp = 4000;
	battle.field.startTerrain('rockyterrain');
	battle.random = () => 0;
	return [p, q];
}
function hit(q, p, id = 'tackle', extra = {}) {
	battle.actions.useMove(
		Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, damage: 100 }, extra),
		q,
		{ target: p }
	);
}
describe('Mudsdale passive Stamina on Rocky Terrain', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const ability of ['Unyielding', 'Broken Sanctuary', 'Surefoot'])
		it(ability + ' heals and raises Defense once per turn', () => {
			const [p, q] = setup(ability);
			assert.deepEqual(p.getPassives(), ['stamina']);
			hit(q, p);
			assert.equal(p.hp, 2150);
			assert.equal(p.boosts.def, 1);
			hit(q, p);
			assert.equal(p.hp, 2050);
			assert.equal(p.boosts.def, 1);
			battle.turn++;
			hit(q, p);
			assert.equal(p.hp, 2200);
			assert.equal(p.boosts.def, 2);
		});
	for (const mode of ['plain', 'gastroacid', 'neutralizinggas', 'moldbreaker'])
		it('Rocky flinch and bullet protection after passive activation: ' + mode, () => {
			const [p, q] = setup(
				'Broken Sanctuary',
				mode === 'neutralizinggas' ?
					'Neutralizing Gas' :
					mode === 'moldbreaker' ?
						'Mold Breaker' :
						'No Ability'
			);
			if (mode === 'gastroacid') p.addVolatile('gastroacid', q);
			hit(q, p);
			hit(q, p, 'headbutt', { secondary: { chance: 100, volatileStatus: 'flinch' } });
			assert.equal(p.boosts.def, 1);
			assert.equal(p.hp, 2050);
			assert(!p.volatiles.flinch);
			const hp = p.hp;
			hit(q, p, 'rockwrecker');
			assert.equal(p.hp, hp);
			assert.equal(p.status, '');
			assert.equal(p.boosts.def, 1);
		});
	it('zero Defense does not grant premature Rocky bullet protection', () => {
		const [p, q] = setup();
		hit(q, p, 'rockwrecker', { secondaries: [], secondary: null });
		assert.equal(p.hp, 2150);
		assert.equal(p.boosts.def, 1);
	});
	it('Substitute hits do not activate the passive', () => {
		const [p, q] = setup();
		p.addVolatile('substitute');
		const hp = p.hp;
		hit(q, p);
		assert.equal(p.hp, hp);
		assert.equal(p.boosts.def, 0);
	});
	it('the Rocky benefit ends when Defense is reset', () => {
		const [p, q] = setup();
		hit(q, p);
		p.boosts.def = 0;
		const hp = p.hp;
		hit(q, p, 'rockwrecker', { secondaries: [], secondary: null });
		assert.equal(p.hp, hp - 100);
	});
	it('heals once for a multihit attack and boosts Defense once', () => {
		const [p, q] = setup();
		hit(q, p, 'tackle', { multihit: 3 });
		assert.equal(p.hp, 1950);
		assert.equal(p.boosts.def, 1);
	});
	it('a copied active Stamina does not double the passive', () => {
		const [p, q] = setup();
		p.setAbility('stamina');
		hit(q, p);
		assert.equal(p.hp, 2150);
		assert.equal(p.boosts.def, 1);
		hit(q, p);
		assert.equal(p.hp, 2050);
		assert.equal(p.boosts.def, 1);
	});
	it('does not invent a Rocky Aura', () => {
		assert(!require('../../../dist/data/auras').Auras.rockyterrain);
	});
});
