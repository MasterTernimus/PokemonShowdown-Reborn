'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Tempest Fury local Anger Point and Gyarados distribution', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(species = 'Mew', ability = 'Tempest Fury') {
		const p = { species, ability, moves: ['surf', 'splash'] },
			q = { species: 'Mew', ability: 'No Ability', moves: ['tackle', 'splash'] };
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[p, { ...q }],
			[q, { ...q }],
		]);
		if (b.requestState === 'teampreview') b.makeChoices('team 12', 'team 12');
		for (const side of b.sides) for (const x of side.pokemon) x.hp = x.maxhp = x.baseMaxhp = 5000;
		return [b.p1.active[0], b.p2.active[0]];
	}
	function hit(source, target, crit = false, id = 'tackle') {
		const m = Object.assign(Dex.getActiveMove(id), {
			accuracy: true,
			willCrit: crit,
			basePower: 20,
			secondaries: undefined,
		});
		b.actions.runMove(m, source, source.getLocOf(target), { externalMove: true });
		return b.activeMove;
	}
	it('retains local Anger Point first-hit +1 and later critical maximization', () => {
		const [p, q] = setup();
		hit(q, p);
		assert.equal(p.boosts.atk, 1);
		hit(q, p);
		assert.equal(p.boosts.atk, 1);
		hit(q, p, true);
		assert.equal(p.boosts.atk, 6);
	});
	for (const stage of [-6, 0, 6])
		it('maximizes a surviving critical at the normal cap from ' + stage, () => {
			const [p, q] = setup();
			p.boosts.atk = stage;
			hit(q, p, true);
			assert(p.hp > 0);
			assert.equal(p.boosts.atk, 6);
		});
	it('suppression stops the selected ability component', () => {
		const [p, q] = setup();
		p.addVolatile('gastroacid');
		hit(q, p, true);
		assert.equal(p.boosts.atk, 0);
		p.removeVolatile('gastroacid');
		hit(q, p, true);
		assert.equal(p.boosts.atk, 6);
	});
	it('keeps selected Water critical charge repeatable', () => {
		const [p, q] = setup();
		hit(q, p);
		assert(p.abilityState.charged);
		hit(p, q, false, 'surf');
		assert.equal(p.abilityState.charged, false);
		hit(q, p);
		assert(p.abilityState.charged);
	});
	for (const selected of ['Unleashed Ego', 'Tempest Fury', 'Anger Point'])
		it('composes Mega passive Anger Point exactly once with ' + selected, () => {
			const [p, q] = setup('Gyarados-Mega', selected);
			p.swappedPassives = ['tempestfury'];
			hit(q, p);
			assert.equal(p.boosts.atk, selected === 'Unleashed Ego' ? 2 : 1);
			assert.equal(p.boosts.spa, selected === 'Unleashed Ego' ? 1 : 0);
			assert(p.m.megaTempestAcquired);
			assert(p.m.megaTempestCharged);
			hit(q, p, true);
			assert.equal(p.boosts.atk, 6);
			hit(p, q, false, 'surf');
			assert.equal(p.m.megaTempestCharged, false);
			hit(q, p);
			assert.equal(p.m.megaTempestCharged, false);
		});
	it('retains the established nonsuppressible species-passive policy', () => {
		const [p, q] = setup('Gyarados-Mega', 'Unleashed Ego');
		p.swappedPassives = ['tempestfury'];
		p.addVolatile('gastroacid');
		hit(q, p, true);
		assert.equal(p.boosts.atk, 6);
	});
	it('keeps selectable Intimidate with separate regular and Mega passives', () => {
		assert.deepEqual(Dex.species.get('gyarados').passives, ['stormscales']);
		assert.deepEqual(Dex.species.get('gyaradosmega').passives, ['dreadwake']);
		assert.deepEqual(Dex.species.get('gyarados').abilities, {
			0: 'Unbridled Wrath',
			1: 'Intimidate',
			H: 'Moxie',
		});
		assert.deepEqual(Dex.species.get('gyaradosmega').abilities, { 0: 'Unleashed Ego' });
	});
	it('selected Intimidate triggers once alongside Storm Scales', () => {
		const [p, q] = setup('Gyarados', 'Intimidate');
		assert.equal(q.boosts.atk, -1);
		assert.deepEqual(p.getPassives(), ['stormscales']);
	});
	it('preserves transferred passive charge and Anger Point across the regular-to-Mega transition', () => {
		const [p, q] = setup('Gyarados', 'Intimidate');
		p.swappedPassives = ['tempestfury'];
		hit(q, p);
		assert.equal(p.boosts.atk, 1);
		assert(p.m.megaTempestCharged);
		assert(p.formeChange('Gyarados-Mega', Dex.items.get('gyaradosite'), true));
		assert.deepEqual(p.getPassives(), ['tempestfury']);
		assert.equal(p.ability, 'unleashedego');
		assert(p.m.megaTempestAcquired);
		assert(p.m.megaTempestCharged);
		hit(q, p, true);
		assert.equal(p.boosts.atk, 6);
	});
});
