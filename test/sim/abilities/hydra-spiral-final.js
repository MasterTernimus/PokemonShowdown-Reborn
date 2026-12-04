'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Hydreigon final ability split and Spiral Power Drill', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(species, ability, foe = 'No Ability') {
		const m = {
			species: 'Mew',
			ability: 'No Ability',
			moves: ['splash', 'tackle', 'ficklebeam', 'drillrun', 'megahorn'],
		};
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...m, species, ability }, m],
			[{ ...m, ability: foe }, m],
		]);
		b.makeChoices('team 12', 'team 12');
		for (const s of b.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4800;
		return [b.p1.active[0], b.p2.active[0]];
	}
	it('keeps exact stats and removes Merciless', () => {
		const [p, q] = setup('Hydreigon', 'Strings of Ruin');
		assert.deepEqual(p.species.baseStats, { hp: 92, atk: 105, def: 90, spa: 125, spd: 90, spe: 98 });
		assert(p.hasAbility('berserk'));
		assert(!p.hasAbility('merciless'));
		q.setStatus('psn');
		assert.equal(b.runEvent('ModifyCritRatio', p, q, Dex.getActiveMove('tackle'), 1), 1);
	});
	for (const providers of [[], ['voidomen'], ['lunarorbit'], ['voidomen', 'lunarorbit']])
		it('Fickle Beam rolls only once per head with ' + providers.join('+'), () => {
			const [p, q] = setup('Hydreigon', 'Strings of Ruin'),
				rolls = [];
			b.randomChance = (n, d) => {
				if (d === 10) {
					rolls.push(n);
					return false;
				}
				return n >= d;
			};
			b.actions.runMove(
				Object.assign(Dex.getActiveMove('ficklebeam'), {
					accuracy: true,
					willCrit: false,
					sereneGraceProviders: providers,
				}),
				p,
				p.getLocOf(q)
			);
			assert.deepEqual(rolls, [
				providers.length ? 5 : 3,
				providers.length ? 5 : 3,
				providers.length ? 5 : 3,
			]);
		});
	it('Berserk Dragon Den entry belongs only to Strings of Ruin', () => {
		const [p] = setup('Hydreigon', 'Strings of Ruin');
		b.field.terrain = 'dragonsdenterrain';
		b.singleEvent(
			'Start',
			Dex.abilities.get('hydraflight'),
			{ target: p, speciesPassive: 'hydraflight' },
			p
		);
		assert.equal(p.boosts.spa, 0);
		p.setAbility('Strings of Ruin');
		assert.equal(p.boosts.spa, 0);
		assert.equal(p.boosts.atk, 0);
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert.equal(p.boosts.spa, 1);
		assert.equal(p.boosts.atk, 0);
	});
	for (const id of ['drillrun', 'megahorn'])
		it('Spiral boosts ' + id + ' once normally and on Rocky', () => {
			const [p, q] = setup('Beedrill-Mega', 'Spiral Evolution'),
				m = Dex.getActiveMove(id);
			assert.equal(b.runEvent('BasePower', p, q, m, 100), 150);
			b.field.terrain = 'rockyterrain';
			assert.equal(b.runEvent('BasePower', p, q, m, 100), 200);
			b.runEvent('ModifyMove', p, q, m, m);
			assert(!m.flags.protect);
			assert(!m.ignoreAbility);
			assert(!m.spiralEvolutionBreaksProtect);
		});
	it('Spiral no longer bypasses Levitate and preserves Adaptability and Twineedle', () => {
		const [p, q] = setup('Beedrill-Mega', 'Spiral Evolution', 'Levitate');
		assert(p.hasAbility('powerdrill'));
		assert(!p.hasAbility('moldbreaker'));
		const hp = q.hp;
		b.actions.runMove('drillrun', p, p.getLocOf(q));
		assert.equal(q.hp, hp);
		assert.equal(b.runEvent('ModifySTAB', p, q, Dex.getActiveMove('megahorn'), 1.5), 2);
		assert.equal(b.runEvent('BasePower', p, q, Dex.getActiveMove('twineedle'), 100), 200);
	});
	it('doubles each sting from Mega Beedrill’s Twineedle alongside its drill bonus', () => {
		const [user, target] = setup('Beedrill-Mega', 'Spiral Evolution');
		const converted = Dex.getActiveMove('twineedle');
		b.singleEvent('ModifyMove', converted, {}, converted, user, target);
		assert.equal(converted.name, 'Triple Sting');
		assert.equal(converted.multihit, 3);
		assert.equal(converted.basePower, 50);
		for (const move of [converted, Dex.getActiveMove('triplesting')]) {
			for (const field of ['', 'rockyterrain']) {
				b.field.terrain = field;
				for (const hit of [1, 2, 3]) {
					move.hit = hit;
					assert.equal(b.runEvent('BasePower', user, target, move, move.basePower), field ? 200 : 150);
				}
			}
		}
	});
});
