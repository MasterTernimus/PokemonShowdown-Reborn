'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
describe('Swamp specialists and passive packages', () => {
	let b;
	function start(species, ability, doubles = false) {
		const dummy = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle', 'shockwave'] };
		b = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [
			[{ species, ability, moves: ['splash', 'shockwave', 'tackle'] }, dummy, dummy], [dummy, dummy, dummy],
		]);
		b.makeChoices('team 123', 'team 123');
		b.randomChance = (n, d) => n >= d;
		b.field.terrain = '';
		b.randomizer = n => n;
		return [b.p1.active[0], b.p2.active[0]];
	}
	afterEach(() => { b?.destroy(); b = null; });
	it('Crackback blocks crits, protects HP and activates Anger Shell only across half HP', () => {
		const [p, q] = start('Crawdaunt', 'Siege Claw');
		assert.equal(b.runEvent('CriticalHit', p, q, Dex.getActiveMove('slash')), false);
		assert.equal(b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 80);
		b.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
		p.hp = Math.floor(p.maxhp / 2) + 1;
		b.actions.runMove('tackle', q, q.getLocOf(p));
		assert.deepEqual(['atk', 'spa', 'spe', 'def', 'spd'].map(k => p.boosts[k]), [1, 1, 1, -1, -1]);
		b.actions.runMove('tackle', q, q.getLocOf(p));
		assert.equal(p.boosts.atk, 1);
	});
	for (const doubles of [true, false]) {
		it('special Zebstrika can discharge on hit three in ' + (doubles ? 'doubles' : 'singles'), () => {
			const [p, q] = start('Zebstrika', 'Solar Power', doubles);
			q.maxhp = q.hp = 10000;
			for (const id of ['positivecharge', 'polarized']) {
				b.actions.runMove('shockwave', p, p.getLocOf(q));
				assert(q.volatiles[id]);
				if (doubles) assert(!b.p2.active[1].volatiles[id]);
			}
			assert.equal(b.runEvent('BasePower', p, q, Dex.getActiveMove('shockwave'), 100), 150);
			b.actions.runMove('shockwave', p, p.getLocOf(q));
			assert(p.m.amberEarned && !q.volatiles.polarized);
		});
	}
	it('Unseen Fist with Iron Fist grants only one boost on every hit', () => {
		const [p, q] = start('Melmetal', 'Unseen Fist');
		assert(p.hasAbilityOrPassive('ironfist'));
		const move = Dex.getActiveMove('icepunch');
		for (let i = 0; i < 2; i++) assert.equal(b.runEvent('BasePower', p, q, move, 100), 140);
		b.runEvent('ModifyMove', p, q, move, move);
		assert(move.quarterContactProtect);
	});
	it('Mothborn supplies Bug resistances, no weaknesses and no duplicate after type changes', () => {
		const [p] = start('Venomoth', 'No Ability');
		p.setType('Normal');
		for (const id of ['vinewhip', 'mudshot', 'karatechop', 'ember']) {
			const move = Dex.getActiveMove(id);
			assert.equal(p.runEffectiveness(move), Dex.getEffectiveness(move, 'Normal') + (id === 'ember' ? 0 : -1));
		}
		p.setType('Bug');
		assert.equal(p.runEffectiveness(Dex.getActiveMove('mudshot')), -1);
	});
	for (const species of ['Garbodor', 'Garbodor-Gmax']) {
		it(species + ' gets one copy of Byxbysion Touch', () => {
			const [p, q] = start(species, species === 'Garbodor' ? 'Aftermath' : 'Wasting Surge');
			assert.equal(b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('earthquake'), 100), 50);
			const move = Dex.getActiveMove('sludgebomb');
			b.runEvent('ModifyMove', p, q, move, move);
			assert.deepEqual(move.drain, [1, 4]);
		});
	}
	it('Skuntank punishes draining and contact KOs', () => {
		const [p, q] = start('Skuntank', 'Intimidate');
		q.hp = q.baseMaxhp = q.maxhp = 900;
		assert.equal(b.runEvent('TryHeal', q, p, Dex.conditions.get('drain'), 40), 0);
		assert.equal(q.hp, 840);
		p.hp = 1;
		b.actions.runMove('tackle', q, q.getLocOf(p));
		assert.equal(q.hp, 540);
	});
	it('a ranged KO activates the smaller backlash', () => {
		const [p, q] = start('Skuntank', 'Corrosion');
		q.hp = q.baseMaxhp = q.maxhp = 900;
		p.hp = 1;
		b.actions.runMove('shockwave', q, q.getLocOf(p));
		assert.equal(q.hp, 750, b.log.slice(-6).join('\n'));
	});
	it('Unbridled Flight prevents paralysis and Speed drops', () => {
		const [p, q] = start('Pinsir-Mega', 'Unbridled Flight');
		p.trySetStatus('par', q, Dex.moves.get('thunderwave'));
		b.boost({ spe: -1 }, p, q, Dex.moves.get('scaryface'));
		assert(!p.status);
		assert.equal(p.boosts.spe, 0);
	});
	it('Verdant Sanctuary halves Fire and Ice offenses and empowers Olive Press', () => {
		const [p, q] = start('Arboliva-Mega', 'Verdant Sanctuary');
		assert.equal(b.runEvent('ModifyAtk', q, p, Dex.getActiveMove('icepunch'), 100), 50);
		assert.equal(b.runEvent('ModifySpA', q, p, Dex.getActiveMove('ember'), 100), 50);
		assert.equal(Dex.moves.get('olivepress').basePower, 90);
	});
	it('permits the new coverage in both official formats', () => {
		for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
			const validator = TeamValidator.get(format);
			for (const [species, moves] of [['Ampharos-Aevian', ['tailglow']], ['Swalot', ['dreameater']], ['Skuntank', ['willowisp', 'clearsmog']]]) {
				const s = Dex.species.get(species);
				const issues = validator.validateSet({ species, ability: s.abilities[0], moves, evs: { hp: 252, def: 252, spd: 4 } });
				assert(!issues?.length, JSON.stringify(issues));
			}
		}
	});
});
