'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let b;
function setup(species = 'Gyarados-Mega', ability = 'Unleashed Ego') {
	b = common.createBattle({}, [
		[
			{ species, ability, moves: ['waterfall', 'splash'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
		],
		[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
	]);
	const p = b.p1.active[0],
		q = b.p2.active[0];
	// Exercise the legacy passive independently of the current species assignments.
	if (species.startsWith('Gyarados')) p.swappedPassives = ['tempestfury'];
	for (const mon of [p, q]) mon.hp = mon.maxhp = mon.baseMaxhp = 10000;
	return [p, q];
}
function charge(p, q) {
	b.runEvent('DamagingHit', p, q, Dex.getActiveMove('tackle'), 20);
}
function move(p, q, id = 'waterfall') {
	const m = Dex.getActiveMove(id);
	b.runEvent('ModifyMove', p, q, m, m);
	return m;
}
function spend(p, q) {
	b.runEvent('DamagingHit', q, p, Dex.getActiveMove('waterfall'), 20);
}
describe('Transferred Tempest Fury', () => {
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	it('assigns Storm Scales to Gyarados and Dread Wake to Mega Gyarados; Intimidate remains selectable', () => {
		assert.deepEqual(Dex.species.get('gyaradosmega').passives, ['dreadwake']);
		assert.deepEqual(Dex.species.get('gyarados').passives, ['stormscales']);
		assert.equal(Dex.species.get('gyarados').abilities[1], 'Intimidate');
	});
	it('acquires once, does not stack, consumes and cannot recharge with Unleashed Ego', () => {
		const [p, q] = setup();
		const hit = Object.assign(Dex.getActiveMove('tackle'), { willCrit: false });
		b.actions.useMove(hit, q, { target: p });
		assert(p.m.megaTempestAcquired);
		assert(p.m.megaTempestCharged);
		assert.equal(p.boosts.atk, 2);
		assert.equal(p.boosts.spa, 1);
		charge(p, q);
		b.fieldEvent('Residual');
		assert.equal(p.boosts.atk, 2);
		assert.equal(p.boosts.spa, 1);
		assert(move(p, q).willCrit);
		spend(p, q);
		assert(!p.m.megaTempestCharged);
		charge(p, q);
		assert(!move(p, q).willCrit);
		assert(p.m.megaTempestAcquired);
	});
	it('requires surviving opposing positive direct HP damage', () => {
		const [p, q] = setup();
		charge(p, p);
		assert(!p.m.megaTempestAcquired);
		b.runEvent('DamagingHit', p, q, Dex.getActiveMove('tackle'), 0);
		assert(!p.m.megaTempestAcquired);
		p.hp = 0;
		charge(p, q);
		assert(!p.m.megaTempestAcquired);
	});
	it('does not apply to status or non-Water attacks', () => {
		const [p, q] = setup();
		charge(p, q);
		assert(!move(p, q, 'splash').willCrit);
		assert(!move(p, q, 'tackle').willCrit);
		assert(p.m.megaTempestCharged);
	});
	for (const obstacle of ['miss', 'protect', 'immunity'])
		it('preserves charge through ' + obstacle, () => {
			const [p, q] = setup('Gyarados-Mega', 'No Ability');
			charge(p, q);
			const m = move(p, q);
			if (obstacle === 'miss') m.accuracy = 0;
			if (obstacle === 'protect') q.addVolatile('protect');
			if (obstacle === 'immunity') q.setAbility('Water Absorb');
			b.actions.useMove(m, p, { target: q });
			assert(p.m.megaTempestCharged);
		});
	it('spends charge on actual Substitute damage', () => {
		const [p, q] = setup('Gyarados-Mega', 'No Ability');
		charge(p, q);
		q.addVolatile('substitute');
		b.actions.useMove(move(p, q), p, { target: q });
		assert(!p.m.megaTempestCharged);
	});
	it('normal critical prevention remains and a damaging hit still spends charge', () => {
		const [p, q] = setup('Gyarados-Mega', 'No Ability');
		q.setAbility('Battle Armor');
		charge(p, q);
		const m = move(p, q);
		b.actions.getDamage(p, q, m);
		assert.equal(q.getMoveHitData(m).crit, false);
		b.actions.useMove(m, p, { target: q });
		assert(!p.m.megaTempestCharged);
	});
	it('banks charge across real switches and cannot reacquire after spending and switching', () => {
		const [p, q] = setup();
		charge(p, q);
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert.equal(b.p1.active[0], p);
		assert.deepEqual(p.getPassives(), ['dreadwake']);
		p.swappedPassives = ['tempestfury'];
		assert(move(p, q).willCrit);
		spend(p, q);
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		p.swappedPassives = ['tempestfury'];
		charge(p, q);
		assert(!move(p, q).willCrit);
	});
	it('form cycling preserves the acquisition and unspent charge', () => {
		const [p, q] = setup();
		charge(p, q);
		p.formeChange('Gyarados', null, true);
		assert(move(p, q).willCrit);
		p.formeChange('Gyarados-Mega', null, true);
		assert(move(p, q).willCrit);
		spend(p, q);
		p.formeChange('Gyarados', null, true);
		p.formeChange('Gyarados-Mega', null, true);
		charge(p, q);
		assert(!move(p, q).willCrit);
	});

	it('a copied active Tempest Fury recharges without a native passive', () => {
		const [p, q] = setup('Mew', 'Tempest Fury');
		for (let i = 0; i < 2; i++) {
			charge(p, q);
			assert(move(p, q).willCrit);
			spend(p, q);
			assert(!move(p, q).willCrit);
		}
	});
	it('base passive charge transfers to Mega without a second allowance', () => {
		const [p, q] = setup('Gyarados', 'Intimidate');
		charge(p, q);
		p.formeChange('Gyarados-Mega', null, true);
		assert(move(p, q).willCrit);
		assert(p.m.megaTempestAcquired);
		spend(p, q);
		charge(p, q);
		assert(!move(p, q).willCrit);
	});

	it('active copy and ability toggles cannot bypass the passive limit', () => {
		const [p, q] = setup();
		p.setAbility('Tempest Fury', null, null, true);
		charge(p, q);
		spend(p, q);
		p.setAbility('No Ability', null, null, true);
		p.setAbility('Tempest Fury', null, null, true);
		charge(p, q);
		assert(!move(p, q).willCrit);
	});
});
