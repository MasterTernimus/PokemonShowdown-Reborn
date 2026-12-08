'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Mega Chesnaught Aegis Shield Stamina replacement', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup() {
		const m = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle'] };
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...m, species: 'Chesnaught-Mega', ability: 'Aegis Shield' }, m],
			[m, m],
		]);
		battle.makeChoices('team 12', 'team 12');
		for (const s of battle.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4800;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('keeps Dauntless Shield and Self Repair selected, and Bulletproof passive', () => {
		const [p] = setup();
		assert(p.hasAbility('dauntlessshield'));
		assert(p.hasAbility('selfrepair'));
		assert(!p.hasAbility('friendguard'));
		assert(!p.hasAbility('stamina'));
		assert.deepEqual(p.getPassives(), ['bulletproof']);
		assert.equal(p.boosts.def, 1);
	});
	it('raises Defense on entry independently of damaging hit count', () => {
		const [p, foe] = setup();
		p.hp = 1200;
		const move = Dex.getActiveMove('tackle');
		for (let i = 0; i < 3; i++) battle.runEvent('DamagingHit', p, foe, move, 100);
		assert.equal(p.hp, 1200);
		assert.equal(p.boosts.def, 1);
	});
	it('suppression prevents new repair effects and preserves the existing stat stage', () => {
		const [p] = setup();
		p.hp = 1200;
		p.addVolatile('gastroacid');
		battle.fieldEvent('Residual');
		assert.equal(p.hp, 1200);
		assert.equal(p.boosts.def, 1);
	});
	for (const field of ['coldeclipseterrain', 'newworldterrain', 'starlightarenaterrain', 'fairytaleterrain']) {
		it('matches native Dauntless Shield entry on ' + field, () => {
			const [p, foe] = setup();
			battle.field.terrain = field;
			foe.setAbility('Dauntless Shield');
			for (const mon of [p, foe]) {
				mon.clearBoosts();
				battle.singleEvent('Start', mon.getAbility(), mon.abilityState, mon);
			}
			assert.deepEqual(p.boosts, foe.boosts);
		});
	}
	it('restores 1/16 max HP once per residual and has ordinary Grass move power', () => {
		const [p, q] = setup();
		p.hp = 1200;
		battle.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp, 1500);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('leafblade'), 100), 100);
	});
});
