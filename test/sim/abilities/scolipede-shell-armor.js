'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Mega Scolipede Shell Armor passive', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(species = 'Scolipede-Mega', foe = 'No Ability') {
		const m = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle'] };
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...m, species }, m],
			[{ ...m, ability: foe }, m],
		]);
		b.makeChoices('team 12', 'team 12');
		for (const s of b.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4800;
		return [b.p1.active[0], b.p2.active[0]];
	}
	for (const id of ['scolipedemega', 'scolipedemegaazzy'])
		it(id + ' gets only Shell Armor and preserves Venom Bastion', () => {
			const [p] = setup(id);
			assert.deepEqual(p.getPassives(), ['shellarmor']);
			assert.deepEqual(p.species.abilities, { 0: 'Venom Bastion' });
			assert(!p.hasAbilityOrPassive('merciless'));
		});
	it('preserves ordinary variants', () => {
		for (const id of ['scolipede', 'scolipedeazzy']) {
			assert.deepEqual(Dex.species.get(id).passives, ['merciless']);
			assert.deepEqual(Dex.species.get(id).abilities, {
				0: 'Venom Spurs',
				1: 'Swarm',
				H: 'Speed Boost',
				S: 'Crimson Scorpion',
			});
		}
	});
	for (const suppress of [false, true])
		it('prevents crits and reduces damage once, suppressed=' + suppress, () => {
			const [p, q] = setup();
			if (suppress) p.addVolatile('gastroacid');
			assert.equal(b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 80);
			b.actions.runMove(
				Object.assign(Dex.getActiveMove('tackle'), { accuracy: true, willCrit: true }),
				q,
				q.getLocOf(p)
			);
			assert(!b.log.some(l => l.startsWith('|-crit|')));
		});
	it('Mold Breaker bypasses critical protection', () => {
		const [p, q] = setup('Scolipede-Mega', 'Mold Breaker');
		b.actions.runMove(
			Object.assign(Dex.getActiveMove('tackle'), { accuracy: true, willCrit: true }),
			q,
			q.getLocOf(p)
		);
		assert(b.log.some(l => l.startsWith('|-crit|')));
	});
	it('selected Shell Armor does not double passive reduction', () => {
		const [p, q] = setup();
		p.setAbility('Shell Armor');
		assert.equal(b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 80);
	});
	it('retains Shell Armor entry and stat-drop boosts on Dragon’s Den', () => {
		const [p, q] = setup();
		b.field.terrain = 'dragonsdenterrain';
		b.singleEvent(
			'Start',
			Dex.abilities.get('shellarmor'),
			{ target: p, speciesPassive: 'shellarmor' },
			p
		);
		assert.equal(p.boosts.def, 1);
		b.boost({ atk: -1 }, p, q);
		assert.equal(p.boosts.spd, 2);
	});
});
