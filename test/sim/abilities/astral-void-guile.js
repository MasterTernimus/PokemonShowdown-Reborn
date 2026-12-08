'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Aegis Flame selected abilities and native passive', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup() {
		const m = {
			species: 'Mew',
			ability: 'No Ability',
			moves: ['splash', 'tackle', 'thunderwave', 'spikes', 'earthquake'],
		};
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...m, species: 'Delphox-Mega', ability: 'Aegis Flame' }, m],
			[m, m],
		]);
		battle.makeChoices('team 12', 'team 12');
		for (const s of battle.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4800;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('has only Mega Delphox holder and preserves its passive and other components', () => {
		const [p] = setup();
		for (const id of ['magicguard', 'magician']) assert(p.hasAbility(id));
		for (const id of ['magicbounce', 'voidguile', 'serenegrace', 'infiltrator'])
			assert(!p.hasAbility(id));
		assert.deepEqual(p.getPassives(), ['levitate']);
		assert.deepEqual(
			Dex.species
				.all()
				.filter(s => Object.values(s.abilities).includes('Aegis Flame'))
				.map(s => s.id),
			['delphoxmega']
		);
	});
	it('does not reflect direct status or hazards', () => {
		const [p, q] = setup();
		battle.actions.runMove('thunderwave', q, q.getLocOf(p));
		assert.equal(p.status, 'par');
		assert.equal(q.status, '');
		battle.actions.runMove('spikes', q, q.getLocOf(p));
		assert(p.side.sideConditions.spikes);
		assert(!q.side.sideConditions.spikes);
	});
	it('leaves the target behind Substitute unharmed while applying the existing Magician theft', () => {
		const [p, q] = setup();
		q.setItem('Leftovers');
		q.addVolatile('substitute');
		const hp = q.hp,
			sub = q.volatiles.substitute.hp;
		battle.actions.runMove('tackle', p, p.getLocOf(q));
		assert.equal(q.hp, hp);
		assert(q.volatiles.substitute.hp < sub);
		assert.equal(p.item, 'leftovers');
		assert.equal(q.item, '');
	});
	it('respects normal theft eligibility', () => {
		const [p, q] = setup();
		p.setItem('Sitrus Berry');
		q.setItem('Leftovers');
		battle.actions.runMove('tackle', p, p.getLocOf(q));
		assert.equal(q.item, 'leftovers');
		assert.equal(p.item, 'sitrusberry');
	});
	it('uses Magic Guard and Magician terrain entry bonuses', () => {
		const [p] = setup();
		for (const [terrain, spa, spd] of [
			['fairytaleterrain', 1, 1],
			['newworldterrain', 1, 0],
			['hauntedterrain', 1, 0],
			['mirrorarenaterrain', 0, 0],
		]) {
			p.clearBoosts();
			battle.field.terrain = terrain;
			battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
			assert.equal(p.boosts.spa, spa);
			assert.equal(p.boosts.spd, spd);
			assert.equal(p.boosts.evasion, 0);
		}
	});
	it('uses Magician’s Psychic Terrain status accuracy', () => {
		const [p, q] = setup();
		battle.field.terrain = 'psychicterrain';
		assert.equal(battle.runEvent('ModifyAccuracy', p, q, Dex.getActiveMove('thunderwave'), 90), 50);
	});
	it('retains the original secondary chance and blocks indirect damage', () => {
		const [p, q] = setup();
		const move = Dex.getActiveMove('flamethrower');
		const base = move.secondaries[0].chance;
		battle.runEvent('ModifyMove', p, q, move, move);
		assert.equal(move.secondaries[0].chance, base);
		const hp = p.hp;
		assert(!battle.damage(100, p, q, 'brn'));
		assert.equal(p.hp, hp);
	});
	it('suppression removes new mechanics and Mold Breaker bypasses retained Levitate', () => {
		const [p, q] = setup();
		p.addVolatile('gastroacid');
		const m = Dex.getActiveMove('tackle');
		battle.runEvent('ModifyMove', p, q, m, m);
		assert(!m.infiltrates);
		p.removeVolatile('gastroacid');
		const hp = p.hp;
		battle.actions.runMove('earthquake', q, q.getLocOf(p));
		assert.equal(p.hp, hp);
		q.setAbility('Mold Breaker');
		battle.actions.runMove('earthquake', q, q.getLocOf(p));
		assert(p.hp < hp);
	});
});
