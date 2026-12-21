'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Alolan Ninetales Cursed Body passive', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(ability = 'No Ability', foe = 'No Ability') {
		const m = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle', 'shadowball'] };
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [
			[{ ...m, species: 'Ninetales-Alola', ability }, m, m],
			[{ ...m, ability: foe }, m, m],
		]);
		battle.makeChoices('team 123', 'team 123');
		for (const s of battle.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4800;
		return [battle.p1.active[0], battle.p1.active[1], battle.p2.active[0]];
	}
	it('replaces only the ordinary Alolan passive', () => {
		const [p] = setup();
		assert.deepEqual(p.getPassives(), ['cursedbody']);
		assert.deepEqual(Dex.species.get('ninetalesalola').abilities, {
			0: 'Competitive',
			1: 'Clear Body',
			H: 'Snow Warning',
			S: 'Frozen Promise',
			E: 'Frozen Devotion',
		});
		assert(Dex.abilities.get('crystalward').onAllyTryHit);
		assert.deepEqual(Dex.species.get('ninetales').passives, ['flashfire']);
	});
	for (const terrain of ['', 'hauntedterrain', 'holyterrain'])
		it('uses proper Disable chance on ' + (terrain || 'ordinary field'), () => {
			const [p, a, q] = setup();
			battle.field.terrain = terrain;
			let calls = 0;
			battle.randomChance = (n, d) => {
				if (n !== 3 || d !== 10) return n >= d;
				calls++;
				return terrain === '';
			};
			battle.actions.runMove('tackle', q, q.getLocOf(p));
			assert.equal(!!q.volatiles.disable, terrain !== 'holyterrain');
			assert.equal(calls, terrain === 'holyterrain' ? 0 : 1);
		});
	it('remains active under Gastro Acid and Mold Breaker', () => {
		const [p, a, q] = setup('No Ability', 'Mold Breaker');
		p.addVolatile('gastroacid');
		battle.randomChance = () => true;
		battle.actions.runMove('tackle', q, q.getLocOf(p));
		assert(q.volatiles.disable);
	});
	it('deduplicates selected Cursed Body', () => {
		const [p, a, q] = setup('Cursed Body');
		let calls = 0;
		battle.randomChance = (n, d) => {
			if (n === 3 && d === 10) {
				calls++;
				return false;
			}
			return n >= d;
		};
		battle.actions.runMove('tackle', q, q.getLocOf(p));
		assert.equal(calls, 1);
	});
	it('no longer shields holder or ally from ball moves', () => {
		const [p, a, q] = setup();
		battle.randomChance = (n, d) => n >= d;
		for (const target of [p, a]) {
			const hp = target.hp;
			battle.actions.runMove('shadowball', q, q.getLocOf(target));
			assert(target.hp < hp);
		}
	});
	it('curses all active foes on fainting even when suppressed', () => {
		const [p, a, q] = setup();
		p.addVolatile('gastroacid');
		p.faint();
		battle.faintMessages();
		for (const foe of battle.p2.active) assert(foe.volatiles.curse);
	});
});
