'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Machamp rework', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function start(ability, species = 'Machamp') {
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species, ability, moves: ['splash'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]);
		b.makeChoices('team 1', 'team 1');
		b.randomChance = (n, d) => n >= d;
		b.randomizer = n => n;
		return [b.p1.active[0], b.p2.active[0]];
	}
	function hit(p, t, id, extra = {}) {
		b.clearActiveMove();
		const m = b.dex.getActiveMove(id);
		Object.assign(
			m,
			{ accuracy: true, willCrit: false, basePower: 20, secondaries: undefined },
			extra
		);
		b.actions.useMove(m, p, { target: t });
		const used = b.activeMove;
		b.clearActiveMove();
		return used;
	}
	it('assigns matching alts, form-specific passives and the approved stats', () => {
		for (const id of ['machamp', 'machampalt', 'machampgmax', 'machampgmaxalt']) {
			const s = Dex.species.get(id),
				g = id.includes('gmax');
			assert.deepEqual(s.passives, [g ? 'innerfocus' : 'noguard']);
			assert.deepEqual(s.baseStats, require('./passive-approval-overlays').stats(id, {
				hp: g ? 150 : 100,
				atk: 130,
				def: 90,
				spa: 70,
				spd: 85,
				spe: 75,
			}));
			assert.deepEqual(
				s.abilities,
				g ? { 0: "Titan's Knuckles" } : { 0: 'Guts', 1: 'Inner Focus', H: 'Perfect Form' }
			);
		}
	});
	it('Grit and Glory has Guts, heals on foe attack KOs and grants no Iron Fist', () => {
		const [p, t] = start('Grit and Glory');
		p.setStatus('brn');
		assert.equal(b.runEvent('ModifyAtk', p, t, b.dex.getActiveMove('tackle'), 100), 150);
		assert.equal(b.runEvent('BasePower', p, t, b.dex.getActiveMove('machpunch'), 100), 100);
		p.hp = 100;
		t.hp = 1;
		hit(p, t, 'tackle');
		b.faintMessages();
		assert.equal(p.hp, 100 + Math.floor(p.baseMaxhp / 8));
	});
	it('Fourthhold Guard protects every hit of the first attack only and resets next turn', () => {
		const [p, t] = start('Fourthhold Guard');
		p.hp = p.maxhp = p.baseMaxhp = 2000;
		hit(t, p, 'seismictoss', { damage: 100, multihit: 3 });
		assert.equal(p.hp, 1775);
		hit(t, p, 'seismictoss', { damage: 100, multihit: 3 });
		assert.equal(p.hp, 1475);
		b.turn++;
		hit(t, p, 'seismictoss', { damage: 100 });
		assert.equal(p.hp, 1400);
		assert.equal(b.runEvent('CriticalHit', p, t, b.dex.getActiveMove('tackle')), false);
	});
	it('suppression removes Guard and does not grant protection from allied damage', () => {
		const [p, t] = start('Fourthhold Guard');
		p.hp = p.maxhp = p.baseMaxhp = 1000;
		hit(p, p, 'seismictoss', { damage: 100 });
		assert.equal(p.hp, 900);
		p.addVolatile('gastroacid', t);
		hit(t, p, 'seismictoss', { damage: 100 });
		assert.equal(p.hp, 800);
	});
	it('Perfect Form boosts punches once, bypasses Defense boosts and still checks accuracy', () => {
		const [p, t] = start('Perfect Form');
		assert.equal(b.runEvent('BasePower', p, t, b.dex.getActiveMove('machpunch'), 100), 140);
		t.hp = t.maxhp = t.baseMaxhp = 3000;
		let before = t.hp;
		hit(p, t, 'machpunch');
		const d = before - t.hp;
		t.boosts.def = 6;
		before = t.hp;
		hit(p, t, 'machpunch');
		assert.equal(before - t.hp, d);
		const move = b.dex.getActiveMove('dynamicpunch');
		b.runEvent('ModifyMove', p, t, move, move);
		assert.equal(move.accuracy, 50);
		assert(!hit(p, t, 'tackle').ignorePositiveDefensive);
		p.addVolatile('gastroacid', t);
		assert.equal(b.runEvent('BasePower', p, t, b.dex.getActiveMove('machpunch'), 100), 100);
	});
	it('Titan breaks only the specified screens and heals critical hits once per turn', () => {
		const [p, t] = start("Titan's Knuckles", 'Machamp-Gmax');
		t.hp = t.maxhp = t.baseMaxhp = 3000;
		p.hp = 100;
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) t.side.addSideCondition(id, t);
		hit(p, t, 'machpunch', { willCrit: true });
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) assert(!t.side.sideConditions[id]);
		const firstCharge = Math.floor(p.baseMaxhp / 16);
		const criticalHeal = Math.floor(p.baseMaxhp / 8);
		assert(p.volatiles.titanchicharge);
		assert.equal(p.hp, 100 + firstCharge + criticalHeal);
		hit(p, t, 'machpunch', { willCrit: true });
		assert(p.volatiles.titanchiready);
		assert.equal(p.hp, 100 + firstCharge + criticalHeal);
		b.turn++;
		hit(p, t, 'machpunch', { willCrit: true });
		const releaseHeal = Math.floor(p.baseMaxhp / 8);
		assert(!p.volatiles.titanchiready);
		assert.equal(p.hp, 100 + firstCharge + 2 * criticalHeal + releaseHeal);
	});
	it('blocked punches do not shatter screens or heal; suppression removes both effects', () => {
		const [p, t] = start("Titan's Knuckles", 'Machamp-Gmax');
		p.hp = 100;
		t.side.addSideCondition('reflect', t);
		t.addVolatile('protect');
		hit(p, t, 'machpunch', { willCrit: true });
		assert(t.side.sideConditions.reflect);
		assert.equal(p.hp, 100);
		t.removeVolatile('protect');
		p.addVolatile('gastroacid', t);
		hit(p, t, 'machpunch', { willCrit: true });
		assert(t.side.sideConditions.reflect);
		assert.equal(p.hp, 100);
	});
	it('Guard survives ability changes without refreshing and failed attacks do not consume it', () => {
		const [p, t] = start('Fourthhold Guard');
		p.hp = p.maxhp = p.baseMaxhp = 1000;
		p.addVolatile('protect');
		hit(t, p, 'seismictoss', { damage: 100 });
		assert.equal(p.hp, 1000);
		p.removeVolatile('protect');
		hit(t, p, 'seismictoss', { damage: 100 });
		assert.equal(p.hp, 925);
		p.setAbility('No Ability');
		p.setAbility('Fourthhold Guard');
		hit(t, p, 'seismictoss', { damage: 100 });
		assert.equal(p.hp, 825);
	});
	it('Titan heals through Substitute once even with several critical hits', () => {
		const [p, t] = start("Titan's Knuckles", 'Machamp-Gmax');
		p.hp = 100;
		t.addVolatile('substitute');
		hit(p, t, 'machpunch', { willCrit: true, multihit: 3, basePower: 1 });
		assert.equal(p.hp, 100 + Math.floor(p.baseMaxhp / 8));
		assert.equal(b.runEvent('BasePower', p, t, b.dex.getActiveMove('machpunch'), 100), 140);
	});
	it('Inner Focus prevents flinching and Intimidate when selected', () => {
		const [p, t] = start('Inner Focus');
		assert(!p.addVolatile('flinch', t));
		b.boost({ atk: -1 }, p, t, b.dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
	});
});
