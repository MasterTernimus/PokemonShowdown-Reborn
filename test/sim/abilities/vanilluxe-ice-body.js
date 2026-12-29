'use strict';
const assert = require('assert').strict,
	common = require('../../common');
describe('Vanilluxe Ice Body passive Levitate slot', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(ability = 'Levitate', foe = 'No Ability') {
		const m = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'earthquake'] };
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...m, species: 'Vanilluxe', ability }, m],
			[{ ...m, ability: foe }, m],
		]);
		b.makeChoices('team 12', 'team 12');
		for (const s of b.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4800;
		return [b.p1.active[0], b.p2.active[0]];
	}
	it('preserves typing and other slots', () => {
		const [p] = setup();
		assert.deepEqual(p.species.types, ['Ice', 'Poison']);
		assert.deepEqual(p.species.abilities, {
			0: 'Twin Scoops',
			1: 'Snow Warning',
			H: 'Slush Rush',
			S: 'Frozen Devotion',
		});
		assert.deepEqual(p.getPassives(), ['icebody']);
		assert(!p.hasAbilityOrPassive('overcoat'));
	});
	it('Levitate blocks Ground unless suppressed or bypassed', () => {
		const [p, q] = setup();
		assert.equal(p.isGrounded(), null);
		const hp = p.hp;
		b.actions.runMove('earthquake', q, q.getLocOf(p));
		assert.equal(p.hp, hp);
		q.setAbility('Mold Breaker');
		b.actions.runMove('earthquake', q, q.getLocOf(p));
		assert(p.hp < hp);
		p.addVolatile('gastroacid');
		assert.equal(p.isGrounded(), true);
	});
	for (const ability of ['Levitate', 'Ice Body'])
		it('Ice Body heals once with selected ' + ability, () => {
			const [p] = setup(ability);
			p.hp = 1200;
			b.field.terrain = 'icyterrain';
			b.fieldEvent('Residual');
			assert.equal(p.hp, 1500);
			p.addVolatile('gastroacid');
			b.fieldEvent('Residual');
			assert.equal(p.hp, 1800);
		});
});
