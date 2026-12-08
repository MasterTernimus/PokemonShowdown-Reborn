'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Aegis Shield Friend Guard replacement', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(foe = 'No Ability') {
		const m = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle'] };
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle', seed: [1, 2, 3, 4] }, [
			[{ ...m, species: 'Chesnaught-Mega', ability: 'Aegis Shield' }, m, m],
			[{ ...m, ability: foe }, m, m],
		]);
		battle.makeChoices('team 123', 'team 123');
		for (const s of battle.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4800;
		return [battle.p1.active[0], battle.p1.active[1], battle.p2.active[0]];
	}
	it('leaves ally damage unchanged after the Friend Guard replacement', () => {
		const [p, a, q] = setup(),
			m = Dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('ModifyDamage', q, a, m, 100), 100);
		assert.equal(battle.runEvent('ModifyDamage', q, p, m, 100), 80);
		assert(p.hasAbility('selfrepair'));
		assert(!p.hasAbility('friendguard'));
	});
	it('suppression disables ally protection', () => {
		const [p, a, q] = setup();
		p.addVolatile('gastroacid');
		assert.equal(battle.runEvent('ModifyDamage', q, a, Dex.getActiveMove('tackle'), 100), 100);
	});
	it('Mold Breaker makes no difference to damage dealt to its ally', () => {
		function hit(ability) {
			const [p, a, q] = setup(ability);
			const hp = a.hp;
			battle.actions.runMove('tackle', q, q.getLocOf(a));
			const loss = hp - a.hp;
			battle.destroy();
			battle = null;
			return loss;
		}
		assert.equal(hit('Mold Breaker'), hit('No Ability'));
	});
	it('uses Self Repair residual healing and Bewitched Woods cure', () => {
		const [p] = setup();
		p.hp = 1200;
		p.setStatus('par');
		battle.field.terrain = 'bewitchedwoodsterrain';
		battle.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp, 1500);
		assert.equal(p.status, '');
	});
	it('uses Self Repair switching cure and healing', () => {
		const [p] = setup();
		p.hp = 1200;
		p.setStatus('par');
		battle.singleEvent('SwitchOut', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp, 1800);
		assert.equal(p.status, '');
	});
	it('inherits Self Repair weather immunity and does not heal on each damage event', () => {
		const [p, a, q] = setup();
		assert(!p.runStatusImmunity('sandstorm'));
		assert(!p.runStatusImmunity('hail'));
		p.hp = 1200;
		const m = Dex.getActiveMove('tackle');
		battle.runEvent('DamagingHit', p, q, m, 100);
		battle.runEvent('DamagingHit', p, q, m, 100);
		assert.equal(p.hp, 1200);
		assert.equal(p.boosts.def, 1);
	});
});
