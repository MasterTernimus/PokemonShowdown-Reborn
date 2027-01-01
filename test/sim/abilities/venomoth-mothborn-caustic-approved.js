'use strict';
const assert = require('assert').strict,
	{ Battle, Dex } = require('../../../dist/sim');
describe('Approved Venomoth Mothborn, Caustic Scales and Prism Wings documentation', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function setup(ability = 'Mothborn', species = 'Mew') {
		const m = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = new Battle({
			formatid: 'gen9nofielddoublesbattle',
			p1: { team: [{ ...m, species, ability }, m, m] },
			p2: { team: [m, m, m] },
		});
		if (battle.requestState === 'teampreview') battle.makeChoices('team 123', 'team 123');
		battle.field.terrain = '';
		for (const s of battle.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 10000;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function hit(q, p, id = 'tackle', extra = {}) {
		battle.clearActiveMove();
		battle.actions.useMove(
			Object.assign(Dex.getActiveMove(id), { basePower: 1, accuracy: true, willCrit: false }, extra),
			q,
			{ target: p }
		);
	}
	function modified(p, q, id) {
		const m = Dex.getActiveMove(id);
		return battle.runEvent('ModifyMove', p, q, m, m);
	}
	function damage(p, q, id = 'bugbuzz') {
		const m = modified(p, q, id);
		m.noDamageVariance = true;
		m.willCrit = false;
		return battle.actions.getDamage(p, q, m);
	}
	it('Venomoth has Poison/Psychic typing, approved selected choices and unique Mothborn passive', () => {
		const [p] = setup('Caustic Scales', 'Venomoth');
		assert.deepEqual(p.getTypes(), ['Poison', 'Psychic']);
		assert.deepEqual(p.getPassives(), ['mothborn']);
		assert.deepEqual(p.species.abilities, { 0: 'Prism Wings', 1: 'Psychic Surge', H: 'Corrosion' });
		assert(p.hasAbilityOrPassive('shielddust'));
		assert(!Dex.species.get('mew').passives.includes('mothborn'));
	});
	it('Mothborn grants Levitate, retaining Bug resistance when grounded', () => {
		const [p, q] = setup('Prism Wings', 'Venomoth');
		assert(p.hasAbilityOrPassive('levitate'));
		assert.equal(p.isGrounded(), null);
		hit(q, p, 'earthpower');
		assert.equal(p.hp, p.maxhp);
		p.setItem('ironball');
		assert.equal(p.isGrounded(), true);
		assert.equal(p.runEffectiveness(Dex.getActiveMove('earthpower')), 0);
		hit(q, p, 'earthpower');
		assert(p.hp < p.maxhp);
	});
	it('Mold Breaker bypasses the Levitate component without removing the passive', () => {
		const [p, q] = setup('Prism Wings', 'Venomoth');
		q.setAbility('Mold Breaker');
		hit(q, p, 'earthpower');
		assert(p.hp < p.maxhp);
		battle.clearActiveMove();
		assert.equal(p.isGrounded(), null);
	});
	it('only damaging Bug moves gain custom STAB, without changing typing', () => {
		const [p, q] = setup();
		for (const id of ['bugbuzz', 'uturn']) assert.equal(modified(p, q, id).forceSTAB, true);
		for (const id of ['tackle', 'psychic', 'quiverdance']) assert(!modified(p, q, id).forceSTAB);
		assert.deepEqual(p.getTypes(), ['Psychic']);
	});
	it('Bug STAB adds one normal multiplier and never stacks on natural Bug typing', () => {
		const [p, q] = setup();
		p.setType(['Poison', 'Psychic']);
		const extra = damage(p, q);
		p.setAbility('No Ability');
		const plain = damage(p, q);
		assert(extra > plain);
		p.setType(['Bug', 'Poison']);
		assert.equal(damage(p, q), extra);
		p.setAbility('Mothborn');
		assert.equal(damage(p, q), extra);
	});
	it('native Mothborn works with Adaptability and respects natural Bug STAB', () => {
		const [p, q] = setup('Adaptability', 'Venomoth');
		const custom = damage(p, q);
		p.setType(['Bug', 'Poison']);
		assert.equal(damage(p, q), custom);
		p.setAbility('No Ability');
		assert(damage(p, q) < custom);
	});
	for (const tera of ['Bug', 'Fire', 'Stellar'])
		it('Tera ' + tera + ' preserves established force-STAB behavior without an extra layer', () => {
			const [p, q] = setup('No Ability', 'Venomoth');
			p.terastallized = tera;
			p.teraType = tera;
			const actual = damage(p, q);
			const control = Dex.getActiveMove('bugbuzz');
			control.forceSTAB = true;
			control.noDamageVariance = true;
			control.willCrit = false;
			assert.equal(actual, battle.actions.getDamage(p, q, control));
		});
	it('selected Mothborn pauses under Gastro Acid while native Mothborn remains independent', () => {
		let [p, q] = setup();
		p.addVolatile('gastroacid');
		assert(!modified(p, q, 'bugbuzz').forceSTAB);
		battle.destroy();
		[p, q] = setup('Mothborn', 'Venomoth');
		p.addVolatile('gastroacid');
		assert.equal(modified(p, q, 'bugbuzz').forceSTAB, true);
	});
	it('native Mothborn follows current form and cannot leak to a changed species', () => {
		const [p, q] = setup('No Ability', 'Venomoth');
		assert.equal(modified(p, q, 'bugbuzz').forceSTAB, true);
		assert(p.formeChange('Mew'));
		assert(!p.getPassives().includes('mothborn'));
		assert(!modified(p, q, 'bugbuzz').forceSTAB);
		assert(p.formeChange('Venomoth'));
		assert.equal(modified(p, q, 'bugbuzz').forceSTAB, true);
	});
	for (const [ability, species] of [
		['Mothborn', 'Mew'],
		['Shield Dust', 'Venomoth'],
		['Mothborn', 'Venomoth'],
	])
		it('Shield Dust blocks target but retains self secondaries: ' + ability + '/' + species, () => {
			const [p, q] = setup(ability, species);
			hit(q, p, 'watergun', {
				secondaries: [
					{ chance: 100, status: 'par' },
					{ chance: 100, self: { boosts: { spa: 1 } } },
				],
			});
			assert.equal(p.status, '');
			assert.equal(q.boosts.spa, 1);
			hit(q, p, 'thunderwave');
			assert.equal(p.status, 'par');
		});
	it('Mold Breaker bypasses Shield Dust but does not suppress Bug STAB', () => {
		const [p, q] = setup('No Ability', 'Venomoth');
		q.setAbility('Mold Breaker');
		hit(q, p, 'watergun', { secondaries: [{ chance: 100, status: 'par' }] });
		assert.equal(p.status, 'par');
		assert.equal(modified(p, q, 'bugbuzz').forceSTAB, true);
	});
	it('selected Mothborn Shield Dust is suppressed and restored normally', () => {
		const [p, q] = setup();
		p.addVolatile('gastroacid');
		hit(q, p, 'watergun', { secondaries: [{ chance: 100, status: 'par' }] });
		assert.equal(p.status, 'par');
		p.cureStatus();
		p.removeVolatile('gastroacid');
		hit(q, p, 'watergun', { secondaries: [{ chance: 100, status: 'par' }] });
		assert.equal(p.status, '');
	});
	it('Caustic contact damage poisons and drops the same attacker Sp. Def once', () => {
		const [p, q] = setup('Caustic Scales');
		hit(q, p);
		assert.equal(q.status, 'psn');
		assert.equal(q.boosts.spd, -1);
		q.cureStatus();
		hit(q, p);
		assert.equal(q.status, '');
		assert.equal(q.boosts.spd, -1);
	});
	it('Caustic poison immunity does not block the drop', () => {
		const [p, q] = setup('Caustic Scales');
		q.setType(['Steel']);
		hit(q, p);
		assert.equal(q.status, '');
		assert.equal(q.boosts.spd, -1);
	});
	it('Caustic Clear Body prevents only the drop', () => {
		const [p, q] = setup('Caustic Scales');
		q.setAbility('Clear Body');
		hit(q, p);
		assert.equal(q.status, 'psn');
		assert.equal(q.boosts.spd, 0);
	});
	it('Caustic drop follows Mirror Armor and Defiant reactions', () => {
		const [p, q] = setup('Caustic Scales');
		q.setAbility('Mirror Armor');
		hit(q, p);
		assert.equal(q.boosts.spd, 0);
		assert.equal(p.boosts.spd, -1);
	});
	it('Caustic drop follows Defiant reaction', () => {
		const [p, q] = setup('Caustic Scales');
		q.setAbility('Defiant');
		hit(q, p);
		assert.equal(q.boosts.spd, -1);
		assert.equal(q.boosts.atk, 2);
	});
	it('noncontact, ally, miss and Substitute-only hits preserve Caustic eligibility', () => {
		const [p, q] = setup('Caustic Scales');
		hit(q, p, 'watergun');
		hit(p.side.active[1], p);
		hit(q, p, 'tackle', { accuracy: 0 });
		p.addVolatile('substitute');
		p.volatiles.substitute.hp = 1000;
		hit(q, p);
		assert.equal(q.status, '');
		assert.equal(q.boosts.spd, 0);
		p.removeVolatile('substitute');
		hit(q, p);
		assert.equal(q.boosts.spd, -1);
	});
	it('Protective Pads avoids both Caustic effects without spending its trigger', () => {
		const [p, q] = setup('Caustic Scales');
		q.setItem('Protective Pads');
		hit(q, p);
		assert.equal(q.status, '');
		assert.equal(q.boosts.spd, 0);
		q.clearItem();
		hit(q, p);
		assert.equal(q.status, 'psn');
		assert.equal(q.boosts.spd, -1);
	});
	it('Caustic multihit spends its trigger exactly once', () => {
		const [p, q] = setup('Caustic Scales');
		hit(q, p, 'tailslap', { multihit: 5 });
		assert.equal(q.boosts.spd, -1);
	});
	it('Caustic suppression and reacquisition do not rearm a spent entry', () => {
		const [p, q] = setup('Caustic Scales');
		hit(q, p);
		p.addVolatile('gastroacid');
		p.removeVolatile('gastroacid');
		hit(q, p);
		assert.equal(q.boosts.spd, -1);
		p.setAbility('No Ability');
		p.setAbility('Caustic Scales');
		hit(q, p);
		assert.equal(q.boosts.spd, -1);
	});
	it('Caustic natural Gas suppression pauses unused eligibility and does not renew spent eligibility', () => {
		const [p, q] = setup('Caustic Scales');
		const gas = q.side.active[1];
		gas.setAbility('Neutralizing Gas');
		hit(q, p);
		assert.equal(q.boosts.spd, 0);
		gas.setAbility('No Ability');
		hit(q, p);
		assert.equal(q.boosts.spd, -1);
		gas.setAbility('Neutralizing Gas');
		gas.setAbility('No Ability');
		hit(q, p);
		assert.equal(q.boosts.spd, -1);
	});
	it('actual switching renews Caustic eligibility', () => {
		const [p, q] = setup('Caustic Scales');
		hit(q, p);
		battle.actions.switchIn(p.side.pokemon[2], 0);
		battle.actions.switchIn(p, 0);
		hit(q, p);
		assert.equal(q.boosts.spd, -2);
	});
	it('Prism Wings documents actual stage, trigger, immediate timing and reactivation', () => {
		const [p, q] = setup('Prism Wings');
		q.setType(['Steel']);
		const m = Dex.abilities.get('prismwings');
		assert(m.shortDesc.includes('+1 Speed'));
		assert(m.desc.includes('Neutralizing Gas'));
		hit(p, q, 'watergun');
		assert.equal(p.boosts.spe, 0);
		hit(p, q, 'pinmissile', { multihit: 5 });
		assert.equal(p.boosts.spe, 1);
		hit(p, q, 'bugbuzz');
		assert.equal(p.boosts.spe, 1);
		p.addVolatile('gastroacid');
		p.removeVolatile('gastroacid');
		hit(p, q, 'bugbuzz');
		assert.equal(p.boosts.spe, 1);
		const gas = q.side.active[1];
		gas.setAbility('Neutralizing Gas');
		hit(p, q, 'bugbuzz');
		assert.equal(p.boosts.spe, 1);
		gas.setAbility('No Ability');
		hit(p, q, 'bugbuzz');
		assert.equal(p.boosts.spe, 2);
	});
});
