'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Wraith Procession and Infernal Parade', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(gameType = 'singles', ability = 'Wraith Procession', foeAbility = 'No Ability') {
		const mon = ability => ({
			species: 'Mew',
			ability,
			moves: ['infernalparade', 'flamethrower', 'shadowball', 'splash'],
		});
		const teams = [
			[mon(ability), mon('No Ability')],
			[mon(foeAbility), mon('No Ability')],
		];
		if (gameType === 'freeforall') teams.push([mon('No Ability')], [mon('No Ability')]);
		battle = common.createBattle({ gameType }, teams);
		for (const side of battle.sides)
			for (const p of side.pokemon) {
				p.hp = p.maxhp = p.baseMaxhp = 10000;
				p.getPassives = () => [];
			}
		battle.randomizer = damage => damage;
		battle.randomChance = (n, d) => n >= d;
		battle.random = () => 99;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function hit(p, q, id = 'flamethrower', patch = {}) {
		const damage = [];
		const original = battle.actions.getDamage;
		battle.actions.getDamage = function (source, target, move, ...args) {
			const result = original.call(this, source, target, move, ...args);
			if (source === p && typeof result === 'number')
				damage.push({ target, result, hit: move.hit, status: target.status });
			return result;
		};
		try {
			if (!p.hasMove(id))
				p.moveSlots.push({
					id,
					move: Dex.moves.get(id).name,
					pp: 10,
					maxpp: 10,
					target: 'normal',
					disabled: false,
					used: false,
				});
			battle.actions.runMove(
				Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, patch),
				p,
				p.getLocOf(q)
			);
		} finally {
			battle.actions.getDamage = original;
		}
		return damage;
	}
	function lanternBattle(doubles = false) {
		const user = { species: 'Typhlosion-Hisui', ability: 'Wraith Procession', moves: ['infernalparade', 'heatwave', 'shadowball', 'willowisp'] };
		const mew = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [
			[user, mew], [mew, mew],
		]);
		battle.makeChoices('team 12', 'team 12');
		const p = battle.p1.active[0], q = battle.p2.active[0];
		for (const mon of battle.getAllActive()) mon.hp = mon.maxhp = mon.baseMaxhp = 4096;
		p.hp = 2200;
		battle.randomChance = (n, d) => n >= d;
		const use = (id, props = {}) => {
			battle.actions.useMove(Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, props), p, { target: q });
			battle.clearActiveMove();
			return p.lastMoveUsed;
		};
		return { p, q, use };
	}
	it('charges twice for an existing burn, keeps the status multiplier and never spends on Protect', () => {
		const { p, q, use } = lanternBattle();
		use('willowisp');
		assert.equal(q.status, 'brn');
		assert(!p.volatiles.lanterncharge && !p.volatiles.lanternready);
		use('shadowball');
		assert(p.volatiles.lanternready);
		assert.equal(p.hp, 2456);
		q.addVolatile('protect');
		use('infernalparade');
		assert(p.volatiles.lanternready);
		q.removeVolatile('protect');
		const m = use('infernalparade');
		assert.equal(m.name, 'Lantern Wake');
		assert.equal(m.basePower, 90);
		assert.equal(m.basePowerCallback.call(battle, p, q, m), 180);
		assert.equal(p.hp, 3480);
		assert(!p.volatiles.lanternready && !p.volatiles.lanterncharge);
	});
	it('fills on an attack that burns, then spends the next Wake without charging from its burn', () => {
		const { p, q, use } = lanternBattle();
		use('heatwave', { secondaries: [{ chance: 100, status: 'brn' }] });
		assert.equal(q.status, 'brn');
		assert(p.volatiles.lanternready);
		q.cureStatus();
		const m = use('infernalparade');
		assert.equal(m.basePower, 90);
		assert.equal(q.status, 'brn');
		assert.equal(p.hp, 3480);
		assert(!p.volatiles.lanternready && !p.volatiles.lanterncharge);
		q.cureStatus();
		const regular = use('infernalparade');
		assert.equal(regular.basePower, 70);
		assert.equal(regular.secondaries[0].chance, 30);
		assert(!q.status);
		assert(p.volatiles.lanterncharge);
	});
	it('counts two foes hit by Heat Wave and respects Shield Dust on release', () => {
		const { p, q, use } = lanternBattle(true);
		use('heatwave');
		assert(p.volatiles.lanternready);
		assert.equal(p.hp, 2456);
		q.setAbility('shielddust');
		use('infernalparade');
		assert(!q.status);
		assert(!p.volatiles.lanternready);
		assert.equal(p.hp, 3480);
	});
	it('replaces only Hisuian Typhlosion H and preserves its passive and other choices', () => {
		const s = Dex.species.get('Typhlosion-Hisui');
		assert.deepEqual(s.abilities, {
			0: 'Plasma Awakening',
			1: 'Soul Fire',
			H: 'Wraith Procession',
			S: 'Ashen Seeds',
		});
		assert.deepEqual(s.passives, ['blaze']);
		for (const id of ['typhlosion', 'typhlosionalt'])
			assert.equal(Dex.species.get(id).abilities.H, 'Galvanize');
		assert.equal(Dex.abilities.get('wraithprocession').num, 11984);
		assert.deepEqual(
			new TeamValidator('gen9nofieldsinglesgame').validateSet(
				{ species: s.name, ability: 'Wraith Procession', moves: ['infernalparade'] },
				{}
			) || [],
			[]
		);
	});
	for (const [form, ability, build, base, stage, signature] of [
		['Gardevoir-Void-Mega', 'Envious Shadow', 'darkpulse', 'swift', 'envy', 'Void Volley'],
		['Mismagius-Mega', 'Void Craft', 'shadowball', 'moonblast', 'knell', 'Witch Moon'],
		['Typhlosion-Hisui', 'Wraith Procession', 'flamethrower', 'infernalparade', 'lantern', 'Lantern Wake'],
	]) {
		it(form + ' banks two separate hits and spends them only on its signature', () => {
			const set = (species, ability, moves) => ({ species, ability, moves });
			const bench = set('Mew', 'No Ability', ['splash']);
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[set(form, ability, [base, build, 'splash']), bench], [bench],
			]);
			battle.makeChoices('team 12', 'team 1');
			const p = battle.p1.active[0], q = battle.p2.active[0];
			p.maxhp = p.baseMaxhp = q.maxhp = q.baseMaxhp = q.hp = 4096;
			p.hp = 1000;
			const use = (id, props = {}) => battle.actions.useMove(Object.assign(Dex.getActiveMove(id),
				{ accuracy: true, willCrit: false, secondaries: null }, props), p, { target: q });
			assert.equal(p.getMoves().find(m => m.id === base).move, signature);
			q.addVolatile('protect');
			use(build);
			assert(!p.volatiles[stage + 'charge']);
			q.removeVolatile('protect');
			q.addVolatile('substitute');
			use(build);
			assert(!p.volatiles[stage + 'charge']);
			q.removeVolatile('substitute');
			use(build, { multihit: 2 });
			assert(p.volatiles[stage + 'charge']);
			assert.equal(p.hp, 1256);
			use(build);
			assert(p.volatiles[stage + 'ready']);
			battle.makeChoices('switch 2', 'move splash');
			battle.makeChoices('switch 2', 'move splash');
			assert(p.volatiles[stage + 'ready']);
			use(build);
			assert(p.volatiles[stage + 'ready']);
			q.addVolatile('protect');
			use(base);
			assert(p.volatiles[stage + 'ready']);
			q.removeVolatile('protect');
			q.boosts.atk = 2;
			p.hp = 1000;
			use(base);
			assert(!p.volatiles[stage + 'ready']);
			if (stage === 'envy') {
				assert.equal(q.boosts.atk, 1);
				assert.equal(p.boosts.atk, 1);
			} else if (stage === 'knell') {
				assert.equal(q.volatiles.healblock.duration, 3);
				assert.equal(p.hp, 1512);
			} else {
				assert.equal(p.hp, 2024);
			}
		});
	}
	for (const mode of ['singles', 'doubles', 'freeforall']) {
		it(mode + ': Wraith Procession no longer grants an extra strike', () => {
			const [p, q] = setup(mode);
			for (const id of ['flamethrower', 'shadowball', 'infernalparade']) assert.equal(hit(p, q, id).length, 1);
		});
	}
	it('leaves an intact Focus Sash holder at 1 HP', () => {
		const [p, q] = setup();
		q.hp = q.maxhp = q.baseMaxhp = 100;
		q.setItem('focussash');
		assert.equal(hit(p, q, 'flamethrower', { basePower: 1000 }).length, 1);
		assert.equal(q.hp, 1);
	});
	it('leaves coverage, spread attacks and existing multi-hit moves unchanged', () => {
		const [p, q] = setup();
		assert.equal(hit(p, q, 'watergun').length, 1);
		assert.equal(hit(p, q, 'eruption').length, 1);
		assert.equal(hit(p, q, 'flamethrower', { multihit: 3 }).length, 3);
	});
	it('does not add a strike to status, charging, delayed, OHKO, Z, Max or excluded moves', () => {
		const [p, q] = setup();
		for (const patch of [
			{ category: 'Status' },
			{ flags: { charge: 1 } },
			{ flags: { futuremove: 1 } },
			{ flags: { noparentalbond: 1 } },
			{ ohko: true },
			{ isZ: true },
			{ isMax: true },
		]) {
			const m = Object.assign(Dex.getActiveMove('flamethrower'), patch);
			battle.singleEvent('PrepareHit', p.getAbility(), p.abilityState, p, q, m);
			assert(!m.multihit);
			assert(!m.wraithProcession);
		}
	});
	for (const suppression of ['gastroacid', 'neutralizinggas'])
		it(`respects ${suppression}`, () => {
			const [p, q] = setup(
				'singles',
				'Wraith Procession',
				suppression === 'neutralizinggas' ? 'Neutralizing Gas' : 'No Ability'
			);
			if (suppression === 'gastroacid') p.addVolatile('gastroacid', q);
			assert.equal(hit(p, q).length, 1);
		});
	it('respects Protect, type immunity, ability absorption and misses', () => {
		const [p, q] = setup();
		q.addVolatile('protect');
		hit(p, q);
		assert.equal(q.hp, q.maxhp);
		q.removeVolatile('protect');
		q.setType('Normal');
		hit(p, q, 'shadowball');
		assert.equal(q.hp, q.maxhp);
		q.setAbility('Flash Fire');
		hit(p, q);
		assert.equal(q.hp, q.maxhp);
		q.setAbility('No Ability');
		hit(p, q, 'flamethrower', { accuracy: 0 });
		assert.equal(q.hp, q.maxhp);
	});
	it('Soul Fire alone no longer doubles Infernal Parade; status and other existing qualifications remain', () => {
		const [p, q] = setup('singles', 'Soul Fire');
		const m = Dex.getActiveMove('infernalparade');
		const power = () => m.basePowerCallback.call(battle, p, q, m);
		assert.equal(power(), 65);
		q.setStatus('par');
		assert.equal(power(), 130);
		q.cureStatus();
		q.ability = 'comatose';
		assert.equal(power(), 130);
		q.ability = 'noability';
		p.ability = 'sinisterblaze';
		assert.equal(power(), 130);
		p.ability = 'soulfire';
		battle.field.setTerrain('hauntedterrain', p);
		assert.equal(power(), 130);
	});
});
