'use strict';
const assert = require('assert').strict,
	{ Battle, Dex } = require('../../../dist/sim');
describe('Approved Moonlit Prowl local component parity', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(ability = 'Moonlit Prowl', species = 'Mew') {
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
	function hit(p, q, id = 'tackle', extra = {}) {
		battle.clearActiveMove();
		battle.actions.useMove(
			Object.assign(
				Dex.getActiveMove(id),
				{ accuracy: true, willCrit: false, noDamageVariance: true },
				extra
			),
			p,
			{ target: q }
		);
	}
	function modified(p, q, id = 'tackle') {
		const m = Dex.getActiveMove(id);
		return battle.runEvent('ModifyMove', p, q, m, m);
	}

	it('registers both full primitive components without importing Rivalry', () => {
		const [p] = setup();
		assert(p.hasAbilityOrPassive('infiltrator'));
		assert(p.hasAbilityOrPassive('limber'));
		assert(!p.hasAbilityOrPassive('rivalry'));
		assert.equal(p.getAbility().flags.breakable, undefined);
		assert(Dex.abilities.get('moonlitprowl').desc.includes('Terrain'));
	});
	it('copies every actual local Limber event hook', () => {
		const moon = Dex.abilities.get('moonlitprowl'),
			limber = Dex.abilities.get('limber');
		for (const key of Object.keys(limber))
			if (key.startsWith('on')) assert.equal(typeof moon[key], typeof limber[key], key);
	});
	it('bypasses Substitute with damaging moves', () => {
		const [p, q] = setup();
		q.addVolatile('substitute');
		q.volatiles.substitute.hp = 1000;
		const hp = q.hp;
		hit(p, q);
		assert(q.hp < hp);
		assert.equal(q.volatiles.substitute.hp, 1000);
	});
	for (const screen of ['reflect', 'lightscreen', 'auroraveil'])
		it('preserves Infiltrator bypass of ' + screen, () => {
			const [p, q] = setup();
			const id = screen === 'lightscreen' ? 'watergun' : 'tackle';
			function calc() {
				const m = modified(p, q, id);
				m.willCrit = false;
				m.noDamageVariance = true;
				return battle.actions.getDamage(p, q, m);
			}
			const plain = calc();
			q.side.addSideCondition(screen, q, Dex.moves.get(screen));
			assert.equal(calc(), plain);
			p.setAbility('No Ability');
			assert(calc() < plain);
		});
	it('bypasses Safeguard and Mist with the actual move flag', () => {
		const [p, q] = setup();
		q.side.addSideCondition('safeguard', q);
		hit(p, q, 'willowisp');
		assert.equal(q.status, 'brn');
		q.side.addSideCondition('mist', q);
		hit(p, q, 'growl');
		assert.equal(q.boosts.atk, -1);
	});
	it('prevents paralysis but allows other statuses', () => {
		const [p, q] = setup();
		hit(q, p, 'thunderwave');
		assert.equal(p.status, '');
		hit(q, p, 'willowisp');
		assert.equal(p.status, 'brn');
	});
	it('cures existing paralysis on acquisition through the local Update event', () => {
		const [p, q] = setup('No Ability');
		hit(q, p, 'thunderwave');
		assert.equal(p.status, 'par');
		p.setAbility('Moonlit Prowl');
		battle.runEvent('Update', p);
		assert.equal(p.status, '');
	});
	it('prevents opposing Speed drops while preserving other drops', () => {
		const [p, q] = setup();
		battle.boost({ spe: -1, def: -1 }, p, q, Dex.moves.get('scaryface'));
		assert.equal(p.boosts.spe, 0);
		assert.equal(p.boosts.def, -1);
	});
	it('prevents Terrain Speed drops even when the holder is supplied as source', () => {
		const [p] = setup();
		const terrain = battle.dex.conditions.get('swampterrain');
		assert.equal(terrain.effectType, 'Terrain');
		battle.boost({ spe: -1 }, p, p, terrain);
		assert.equal(p.boosts.spe, 0);
	});
	it('allows self-inflicted Speed stage drops', () => {
		const [p, q] = setup();
		hit(p, q, 'hammerarm');
		assert.equal(p.boosts.spe, -1);
	});
	it('preserves actual Room Service held-item Speed reduction', () => {
		const [p] = setup();
		p.setItem('Room Service');
		battle.field.addPseudoWeather('trickroom', p, Dex.moves.get('trickroom'));
		assert.equal(p.boosts.spe, -1);
		assert.equal(p.item, '');
	});
	it('preserves held-item Speed multipliers', () => {
		const [p] = setup();
		const before = p.getStat('spe');
		p.setItem('Iron Ball');
		assert.equal(p.getStat('spe'), Math.floor(before / 2));
	});
	it('Gastro Acid suppresses both components then Limber cures on resumption', () => {
		const [p, q] = setup();
		p.addVolatile('gastroacid');
		assert(!modified(p, q).infiltrates);
		hit(q, p, 'thunderwave');
		assert.equal(p.status, 'par');
		battle.boost({ spe: -1 }, p, q, Dex.moves.get('scaryface'));
		assert.equal(p.boosts.spe, -1);
		p.removeVolatile('gastroacid');
		battle.runEvent('Update', p);
		assert.equal(p.status, '');
		assert.equal(modified(p, q).infiltrates, true);
	});
	it('natural Neutralizing Gas suppresses both components and resumption restores them', () => {
		const [p, q] = setup();
		const gas = q.side.active[1];
		gas.setAbility('Neutralizing Gas');
		assert(!modified(p, q).infiltrates);
		hit(q, p, 'thunderwave');
		assert.equal(p.status, 'par');
		gas.setAbility('No Ability');
		battle.runEvent('Update', p);
		assert.equal(p.status, '');
		assert.equal(modified(p, q).infiltrates, true);
	});
	it('Mold Breaker bypasses only Limber with the same behavior as the primitive', () => {
		const [p, q] = setup();
		q.setAbility('Mold Breaker');
		const move = Dex.getActiveMove('scaryface');
		move.ignoreAbility = true;
		battle.setActiveMove(move, q, p);
		battle.boost({ spe: -1 }, p, q, move);
		assert.equal(p.boosts.spe, -1);
		battle.clearActiveMove();
		assert.equal(modified(p, q).infiltrates, true);
	});
	it('Mold Breaker paralysis and subsequent cure match primitive Limber', () => {
		const [p, q] = setup();
		q.setAbility('Mold Breaker');
		hit(q, p, 'thunderwave');
		const composite = p.status;
		battle.destroy();
		battle = null;
		const [a, d] = setup('Limber');
		d.setAbility('Mold Breaker');
		hit(d, a, 'thunderwave');
		assert.equal(a.status, composite);
	});
	it('native Limber overlaps once and survives selected ability suppression', () => {
		const [p, q] = setup('Moonlit Prowl', 'Persian');
		assert(p.getPassives().includes('limber'));
		p.addVolatile('gastroacid');
		hit(q, p, 'thunderwave');
		assert.equal(p.status, '');
		battle.boost({ spe: -1 }, p, q, Dex.moves.get('scaryface'));
		assert.equal(p.boosts.spe, 0);
	});
	it('native Infiltrator overlaps once and survives selected ability suppression', () => {
		const [p, q] = setup('Moonlit Prowl', 'Gengar');
		assert(p.getPassives().includes('infiltrator'));
		p.addVolatile('gastroacid');
		assert.equal(modified(p, q).infiltrates, true);
	});
	it('Delcatty keeps Moonlit Prowl as a passive independent of its selected ability', () => {
		const [p, q] = setup('Prankster', 'Delcatty');
		q.gender = 'N';
		assert.deepEqual(p.getPassives(), ['moonlitprowl']);
		assert.equal(p.ability, 'prankster');
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 1000), 1000);
		assert.equal(
			battle.runEvent('ModifyDamage', q, p.side.active[1], Dex.getActiveMove('tackle'), 4096),
			4096
		);
		p.addVolatile('gastroacid');
		hit(q, p, 'thunderwave');
		assert.equal(p.status, '');
		assert.equal(modified(p, q).infiltrates, true);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 1000), 1000);
		assert.equal(
			battle.runEvent('ModifyDamage', q, p.side.active[1], Dex.getActiveMove('tackle'), 4096),
			4096
		);
	});
});
