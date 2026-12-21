'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
const mon = (species = 'Mew', ability = 'No Ability', item = '') => ({
	species,
	ability,
	item,
	moves: ['tackle', 'surf', 'splash', 'furycutter'],
});
function setup(species = 'Mew', ability = 'No Ability', item = '', mode = 'singles') {
	battle = common.createBattle({ gameType: mode }, [
		[mon(species, ability, item), mon(), mon()],
		[mon(), mon(), mon()],
	]);
	if (battle.requestState === 'teampreview') battle.makeChoices();
	battle.field.terrain = '';
	battle.randomizer = n => n;
	for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 10000;
	return [battle.p1.active[0], battle.p2.active[0]];
}
function use(p, q, id = 'tackle', extra = {}) {
	battle.actions.useMove(
		Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra),
		p,
		{ target: q }
	);
	return battle.activeMove;
}
describe('Approved Cinccino packages', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('exact slots, old import compatibility, Shield Dust and 520 BST', () => {
		assert.deepEqual(Dex.species.get('cinccino').abilities, {
			0: 'Plush Whiplash',
			1: 'Skill Link',
			H: 'Silken Salvo',
			S: 'Loyal Attendant',
		});
		assert.deepEqual(Dex.species.get('cinccinodeso').abilities, {
			0: 'Plush Whiplash',
			1: 'Skill Link',
			H: 'Silken Salvo',
			S: 'Loyal Attendant',
		});
		for (const id of ['cinccino', 'cinccinodeso']) {
			assert.deepEqual(Dex.species.get(id).passives, ['shielddust']);
			assert.equal(
				Object.values(Dex.species.get(id).baseStats).reduce((a, b) => a + b),
				520
			);
		}
		assert.equal(Dex.abilities.get('fluffycraft').id, 'silkensalvo');
	});
	it('Plush uses Technician before Whiplash and retains Super Luck without Fluffy', () => {
		const [p, q] = setup('Mew', 'Plush Whiplash');
		assert.equal(p.boosts.accuracy, 0);
		assert.equal(battle.runEvent('ModifyCritRatio', p, q, battle.dex.getActiveMove('tackle'), 1), 2);
		const m = Object.assign(Dex.getActiveMove('tackle'), { flags: { tail: 1, contact: 1 } });
		assert.equal(battle.runEvent('BasePower', p, q, m, 60), 135);
		assert.equal(battle.runEvent('ModifyDamage', q, p, m, 100), 100);
		m.type = 'Fire';
		assert.equal(battle.runEvent('ModifyDamage', q, p, m, 100), 100);
		m.flags = {};
		assert.equal(battle.runEvent('ModifyDamage', q, p, m, 100), 100);
	});
	it('uses exact distribution and limits secondaries to first two hits', () => {
		const [p, q] = setup('Mew', 'Silken Salvo');
		let sample;
		const old = battle.sample;
		battle.sample = arr => {
			sample = arr;
			return arr[arr.length - 1];
		};
		const m = use(p, q, 'tackle', { secondaries: [{ chance: 100, boosts: { def: -1 } }] });
		battle.sample = old;
		assert.deepEqual(sample, [2, 2, 3, 3, 4, 5]);
		assert.equal(m.hit, 5);
		assert.equal(q.boosts.def, -2);
	});
	it('converts the approved ordinary-damage Fissure', () => {
		const [p, q] = setup('Mew', 'Silken Salvo');
		const m = Dex.getActiveMove('fissure');
		battle.runEvent('ModifyMove', p, q, m, m);
		assert(m.silkenSalvo);
		assert(!m.ohko);
	});
	for (const id of [
		'seismictoss',
		'solarbeam',
		'hyperbeam',
		'explosion',
		'fling',
		'endeavor',
		'beatup',
		'rollout',
		'iceball',
		'uproar',
		'surf',
		'bulletseed',
	])
		it('does not convert ' + id, () => {
			const [p, q] = setup('Mew', 'Silken Salvo');
			const m = Dex.getActiveMove(id);
			battle.runEvent('ModifyMove', p, q, m, m);
			assert(!m.silkenSalvo);
		});
	it('Loaded Dice caps conversions at five but native attacks retain local six', () => {
		const [p, q] = setup('Mew', 'Silken Salvo', 'Loaded Dice');
		const old = battle.random;
		battle.random = (...args) => (args.length === 1 ? args[0] - 1 : old.apply(battle, args));
		assert.equal(use(p, q).hit, 5);
		assert.equal(use(p, q, 'bulletseed').hit, 6);
	});
	it('variable power is reduced before modifiers; chain advances once per whole attack', () => {
		const [p, q] = setup('Mew', 'Silken Salvo', 'Loaded Dice');
		const seen = [];
		const get = battle.actions.getDamage.bind(battle.actions);
		battle.actions.getDamage = (a, b, m, ...rest) => {
			const result = get(a, b, m, ...rest);
			if (m.silkenSalvo) seen.push(m.silkenChainPower);
			return result;
		};
		use(p, q, 'furycutter');
		assert(seen.every(v => v === 40));
		seen.length = 0;
		use(p, q, 'stackingshot');
		assert(seen.every(v => v === 80));
	});
	it('does not retain Natural Cure and suppression removes conversion', () => {
		const [p, q] = setup('Mew', 'Silken Salvo');
		p.setStatus('psn');
		battle.runEvent('SwitchOut', p);
		assert.equal(p.status, 'psn');
		p.addVolatile('gastroacid');
		assert(!use(p, q).silkenSalvo);
	});
	it('one initial accuracy check, independent critical checks and drain on every converted hit', () => {
		const [p, q] = setup('Mew', 'Silken Salvo', 'Loaded Dice');
		p.hp = 100;
		let accuracy = 0,
			crit = 0;
		battle.randomChance = (n, d) => {
			if (d === 100) {
				accuracy++;
				return true;
			}
			crit++;
			return false;
		};
		use(p, q, 'absorb', { accuracy: 37, willCrit: undefined });
		assert.equal(accuracy, 1);
		assert.equal(crit, 5);
		assert.equal(
			battle.log.filter(l => l.startsWith('|-heal|') && l.includes('p1a')).length,
			10,
			'split private/public heal lines for five drains'
		);
	});
	it('calculated variable power rounds before BasePower modifiers', () => {
		const [p, q] = setup('Mew', 'Silken Salvo', 'Loaded Dice');
		const seen = [];
		battle.onEvent('BasePower', battle.format, 100, (power, source, target, move) => {
			if (move.silkenSalvo) seen.push(power);
		});
		use(p, q, 'tackle', {
			basePowerCallback() {
				return 103.75;
			},
		});
		assert.equal(seen.length, 5);
		assert(seen.every(power => power === 41));
	});
});
describe('Approved Furret lifecycle', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('Shed Decoy creates a paid ordinary Substitute on entry only', () => {
		battle = common.createBattle({ gameType: 'singles' }, [
			[mon('Furret', 'Simple'), mon()],
			[mon(), mon()],
		]);
		const p = battle.p1.active[0];
		assert(p.volatiles.substitute);
		assert.equal(p.hp, p.maxhp - Math.floor(p.maxhp / 4));
		p.removeVolatile('substitute');
		p.setAbility('No Ability');
		p.setAbility('Simple');
		assert(!p.volatiles.substitute);
	});
	it('Variety Rush includes Sub damage and survives active ability restart', () => {
		const [p, q] = setup('Mew', 'Variety Rush');
		q.addVolatile('substitute');
		q.volatiles.substitute.hp = 9000;
		use(p, q, 'watergun', { multihit: 3 });
		assert(p.m.varietySpent.Water);
		p.setAbility('No Ability');
		p.setAbility('Variety Rush');
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('watergun'), 100), 100);
	});
	it('Variety misses preserve the boost and allies never receive it', () => {
		const [p, q] = setup('Mew', 'Variety Rush', '', 'doubles');
		use(p, q, 'watergun', { accuracy: 0 });
		assert(!p.m.varietySpent?.Water);
		assert.equal(
			battle.runEvent('BasePower', p, p.side.active[1], Dex.getActiveMove('watergun'), 100),
			100
		);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('watergun'), 100), 140);
	});
	it('Spring Fur rewards opposing Substitute break only after the whole move once per entry', () => {
		const [p, q] = setup('Mew', 'Spring Fur');
		p.addVolatile('substitute');
		p.volatiles.substitute.hp = 1;
		const during = [];
		use(q, p, 'tackle', {
			multihit: 3,
			onAfterHit() {
				during.push(p.boosts.atk);
			},
		});
		assert(during.every(v => v === 0));
		assert.equal(p.boosts.atk, 1);
		p.setAbility('No Ability');
		p.setAbility('Spring Fur');
		p.addVolatile('substitute');
		p.volatiles.substitute.hp = 1;
		use(q, p);
		assert.equal(p.boosts.atk, 1);
	});
	it('Spring Fur does not reward direct HP hits or self removal', () => {
		const [p, q] = setup('Mew', 'Spring Fur');
		use(q, p);
		assert.equal(p.boosts.atk, 0);
		p.addVolatile('substitute');
		p.removeVolatile('substitute');
		use(p, q, 'splash');
		assert.equal(p.boosts.atk, 0);
	});
});
describe('Approved Probopass passive', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('exact slots and passive, grounded only under normal grounding effects', () => {
		const [p, q] = setup('Probopass', 'Magnetic Command');
		assert.deepEqual(p.getPassives(), ['noseformation']);
		assert.deepEqual(p.species.abilities, { 0: 'Magnet Pull', 1: 'Magnetic Command', H: 'Filter' });
		assert.equal(p.isGrounded(), null);
		p.addVolatile('gastroacid');
		assert.equal(p.isGrounded(), null);
		battle.field.addPseudoWeather('gravity', q);
		assert.equal(p.isGrounded(), true);
	});
	it('Filter damage multiplier is supplied once by the selected ability', () => {
		const [p, q] = setup('Probopass', 'Filter');
		const m = Dex.getActiveMove('tackle');
		p.getMoveHitData(m).typeMod = 0;
		assert.equal(battle.runEvent('ModifyDamage', q, p, m, 100), 90);
		p.getMoveHitData(m).typeMod = 1;
		assert.equal(battle.runEvent('ModifyDamage', q, p, m, 100), 67);
	});
	it('one trio after multihit, no recursive trio, retains outer context', () => {
		const [p, q] = setup('Probopass', 'Magnet Pull');
		const m = use(p, q, 'tackle', { multihit: 3 });
		assert.equal(m.id, 'tackle');
		assert.equal(
			battle.log.filter(l => l.startsWith('|move|') && l.includes('|Mini-Nose|')).length,
			3
		);
	});
	it('ally damage does not trigger', () => {
		const [p, q] = setup('Probopass', 'Magnet Pull', '', 'doubles');
		use(p, p.side.active[1]);
		assert(!battle.log.some(l => l.includes('|Mini-Nose|')));
	});
	it('Mini-Noses damage Substitute through ordinary move processing', () => {
		const [p, q] = setup('Probopass', 'Magnet Pull');
		q.addVolatile('substitute');
		q.volatiles.substitute.hp = 9000;
		const hp = q.hp;
		use(p, q);
		assert.equal(q.hp, hp);
		assert.equal(
			battle.log.filter(l => l.startsWith('|move|') && l.includes('|Mini-Nose|')).length,
			3
		);
	});
	it('selected Babiri candidate consumes the berry only during the real announced Mini-Nose', () => {
		const [p, q] = setup('Probopass', 'Magnet Pull');
		q.setType('Fairy');
		q.setItem('Babiri Berry');
		battle.randomChance = () => false;
		let realDamageCalls = 0;
		const damage = battle.actions.getDamage.bind(battle.actions);
		battle.actions.getDamage = (...args) => {
			realDamageCalls++;
			return damage(...args);
		};
		use(p, q);
		const first = battle.log.findIndex(l => l.startsWith('|move|') && l.includes('|Mini-Nose|')),
			berry = battle.log.findIndex(l => l.includes('|-enditem|') && l.includes('Babiri Berry'));
		assert(first >= 0 && berry > first, battle.log.join('\n'));
		assert.equal(realDamageCalls, 4, 'candidate damage runs only on detached snapshots');
		assert.equal(q.item, '');
	});
	it('rejected Steel candidate cannot consume Babiri or advance live RNG', () => {
		const [p, q] = setup('Probopass', 'Magnet Pull');
		q.setType('Water');
		q.setItem('Babiri Berry');
		let rolls = 0;
		const roll = battle.randomChance.bind(battle);
		battle.randomChance = (...args) => {
			rolls++;
			return false;
		};
		use(p, q);
		assert.equal(q.item, 'babiriberry');
		assert.equal(rolls, 3, 'only the three actual critical rolls use live RNG');
		battle.randomChance = roll;
		assert(!battle.log.some(l => l.includes('|-enditem|')));
	});
	for (const ability of ['Lightning Rod', 'Volt Absorb', 'Sap Sipper', 'Storm Drain'])
		it(
			'candidate hit resolution respects ' + ability + ' without triggering rejected effects',
			() => {
				const [p, q] = setup('Probopass', 'Magnet Pull');
				q.setType('Water');
				q.setAbility(ability);
				q.hp = 5000;
				const types = [],
					original = battle.actions.useMove.bind(battle.actions);
				battle.actions.useMove = (move, ...args) => {
					if (move.name === 'Mini-Nose') types.push(move.type);
					return original(move, ...args);
				};
				use(p, q);
				assert.deepEqual(
					types,
					Array(3).fill(['Lightning Rod', 'Volt Absorb'].includes(ability) ? 'Rock' : 'Electric')
				);
				assert.equal(q.boosts.spa, 0);
				assert.equal(q.boosts.atk, 0);
				assert(!battle.log.some(l => l.startsWith('|-heal|')));
			}
		);
	it('detached absorption scoring respects actual Mold Breaker bypass', () => {
		const [p, q] = setup('Probopass', 'Mold Breaker');
		q.setType('Water');
		q.setAbility('Lightning Rod');
		const types = [],
			original = battle.actions.useMove.bind(battle.actions);
		battle.actions.useMove = (move, ...args) => {
			if (move.name === 'Mini-Nose') types.push(move.type);
			return original(move, ...args);
		};
		use(p, q);
		assert.deepEqual(types, ['Electric', 'Electric', 'Electric']);
		assert.equal(q.boosts.spa, 0);
	});
	it('genuine Ground type immunity is not treated as bypassable absorption', () => {
		const [p, q] = setup('Probopass', 'Mold Breaker');
		q.setType(['Water', 'Ground']);
		const types = [],
			original = battle.actions.useMove.bind(battle.actions);
		battle.actions.useMove = (move, ...args) => {
			if (move.name === 'Mini-Nose') types.push(move.type);
			return original(move, ...args);
		};
		use(p, q);
		assert.equal(types.length, 3);
		assert(!types.includes('Electric'));
	});
	it('Ice target rejects berry-reduced Steel without consuming Babiri', () => {
		const [p, q] = setup('Probopass', 'Magnet Pull');
		q.setType('Ice');
		q.setItem('Babiri Berry');
		const types = [],
			original = battle.actions.useMove.bind(battle.actions);
		battle.actions.useMove = (move, ...args) => {
			if (move.name === 'Mini-Nose') types.push(move.type);
			return original(move, ...args);
		};
		use(p, q);
		assert.deepEqual(types, ['Rock', 'Rock', 'Rock']);
		assert.equal(q.item, 'babiriberry');
	});
});
