'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { PressureSignatures } = require('../../../dist/data/pressure-signatures');

describe('Partner Pressure and signature moves', () => {
	let battle;
	const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	afterEach(() => battle?.destroy());
	for (const [species, { ability, name, base }] of Object.entries(PressureSignatures)) {
		it(species + ' converts ' + base + ' only with its matching ability', () => {
			const signature = Dex.moves.get(name);
			const pool = Dex.species.getMovePool(species, true);
			assert(pool.has(base) && !pool.has(signature.id));
			battle = common.createBattle({}, [[{ species, ability, moves: [base] }], [filler]]);
			const user = battle.p1.active[0], target = battle.p2.active[0];
			assert.equal(user.getMoves()[0].move, name);
			assert.equal(user.getMoves()[0].id, base);
			assert.equal(user.getMoves()[0].pp, user.moveSlots[0].maxpp);
			target.hp = target.maxhp = 9999;
			user.setBoost({ spa: 5 });
			battle.actions.useMove(base, user, { target });
			const move = battle.activeMove;
			assert.equal(move.id, base);
			assert.equal(move.name, name);
			assert.equal(move.category, 'Special');
			assert.equal(move.basePower, signature.basePower);
			if (species === 'electivire' || species === 'magmortar') assert.equal(move.basePower, 80);
			assert(move.flags.adaptivecategory);
			if (base === 'chistrike') assert(move.flags.punch && move.accuracy === true && move.critModifier === 2);
			if (base === 'leechlife') assert.deepEqual(move.drain, [3, 4]);
			if (base === 'crunch') assert(move.flags.bite && move.critRatio >= 2);
			battle.clearActiveMove();
			user.setAbility('No Ability');
			const next = base === 'chistrike' ? name : Dex.moves.get(base).name;
			assert.equal(user.getMoves()[0].move, next);
			battle.actions.useMove(base, user, { target });
			assert.equal(battle.activeMove.name, next);
		});
	}
	it('Drapion learns U-turn, gets Bug STAB and banks the hit before leaving', () => {
		assert(Dex.species.getMovePool('drapion', true).has('uturn'));
		const set = { species: 'Drapion', ability: 'Crushing Venom', moves: ['uturn'] };
		battle = common.createBattle({}, [[set, filler], [filler]]);
		const user = battle.p1.active[0];
		const move = Dex.getActiveMove('uturn');
		battle.runEvent('ModifyMove', user, battle.p2.active[0], move, move);
		assert(move.forceSTAB);
		battle.makeChoices('move 1', 'move 1');
		assert(user.volatiles.pincercharge);
		battle.makeChoices('switch 2', '');
		assert.equal(user.getSwitchRequestData().bankedPressure, 1);
		battle.makeChoices('switch 2', 'move 1');
		assert(user.volatiles.pincercharge);
	});
	it('Crushing Venom gives Bug damage one STAB modifier and excludes non-Bug moves', () => {
		const set = { species: 'Drapion', ability: 'Crushing Venom', moves: ['leechlife', 'tackle'] };
		battle = common.createBattle({}, [[set], [filler]]);
		const user = battle.p1.active[0], target = battle.p2.active[0];
		battle.randomizer = damage => damage;
		target.hp = target.maxhp = 9999;
		function damage(id) {
			const before = target.hp;
			battle.actions.useMove(Object.assign(Dex.getActiveMove(id), { willCrit: false }), user, { target });
			battle.clearActiveMove();
			return before - target.hp;
		}
		const bug = damage('leechlife'), normal = damage('tackle');
		user.setAbility('No Ability');
		assert(Math.abs(bug - damage('leechlife') * 1.5) <= 1);
		assert.equal(normal, damage('tackle'));
	});
	it('Mega Excadrill can ready Bedrock by hitting two foes with a single Earthquake', () => {
		const set = { species: 'Excadrill-Mega', ability: 'Deep Bore', moves: ['earthquake'] };
		battle = common.createBattle({ gameType: 'doubles' }, [[set, filler], [filler, filler]]);
		const user = battle.p1.active[0];
		battle.actions.useMove('earthquake', user);
		assert(user.volatiles.bedrockready);
	});
	it('Kingdra spends Deadeye on exactly one critical attack', () => {
		const set = { species: 'Kingdra', ability: 'Abyss Sniper', moves: ['snipeshot'] };
		battle = common.createBattle({}, [[set], [filler]]);
		const user = battle.p1.active[0], target = battle.p2.active[0];
		target.hp = target.maxhp = 9999;
		for (let i = 0; i < 3; i++) battle.makeChoices('move 1', 'move 1');
		assert(user.volatiles.laserfocus);
		const before = battle.log.length;
		battle.makeChoices('move 1', 'move 1');
		assert(battle.log.slice(before).some(line => line.includes('|-crit|')));
		assert(!user.volatiles.laserfocus);
		assert(user.volatiles.deadeyecharge);
	});
	for (const [species, meter] of [['vaporeon', 'deadeye'], ['flareon', 'furnace']]) {
		it(species + ' earns its own signature payoff in battle', () => {
			const { ability, base } = PressureSignatures[species];
			battle = common.createBattle({}, [[{ species, ability, moves: [base] }], [filler]]);
			const user = battle.p1.active[0], foe = battle.p2.active[0];
			foe.hp = foe.maxhp = 9999;
			for (const stage of ['charge', 'ready']) {
				battle.makeChoices('move 1', 'move 1');
				assert(user.volatiles[meter + stage]);
			}
			battle.makeChoices('move 1', 'move 1');
			assert(!user.volatiles[meter + 'ready']);
			if (species === 'flareon') {
				assert(user.side.sideConditions.reflect);
				assert.equal(foe.status, 'brn');
			} else {
				assert(user.volatiles.laserfocus);
				const log = battle.log.length;
				battle.makeChoices('move 1', 'move 1');
				assert(battle.log.slice(log).some(line => line.includes('|-crit|')));
				assert(!user.volatiles.laserfocus);
			}
		});
	}
	for (const [species, meter] of [['goodra', 'dewdrop'], ['goodrahisui', 'shellguard']]) {
		it(species + ' charges once per incoming attack and releases only on offense', () => {
			const { ability, base } = PressureSignatures[species];
			battle = common.createBattle({}, [[{ species, ability, moves: [base] }], [filler]]);
			const user = battle.p1.active[0], foe = battle.p2.active[0];
			user.hp = user.maxhp = foe.hp = foe.maxhp = 4000;
			for (const stage of ['charge', 'ready', 'ready']) {
				battle.actions.useMove(Object.assign(Dex.getActiveMove('tackle'), { multihit: 3 }), foe, { target: user });
				battle.clearActiveMove();
				assert(user.volatiles[meter + stage]);
			}
			battle.actions.useMove(base, user, { target: foe });
			assert(!user.volatiles[meter + 'ready']);
		});
	}
	it('G-Max Chi Strike gives one crit stage per recipient without healing or repeating the salute', () => {
		battle = common.createBattle({ gameType: 'doubles' }, [[
			{ species: 'Machamp', ability: 'No Guard', moves: ['chistrike'], gigantamax: true }, filler,
		], [filler, filler]]);
		const [user, ally] = battle.p1.active;
		const foe = battle.p2.active[0];
		foe.hp = foe.maxhp = 9999;
		ally.hp = 1;
		battle.makeChoices('move 1 1 dynamax, move 1', 'auto');
		assert.equal(user.species.id, 'machampgmax');
		assert.equal(user.ability, 'titansknuckles');
		assert.equal(user.m.raid.role, 'ravager');
		const start = battle.log.length;
		for (let i = 0; i < 2; i++) battle.actions.useMove('gmaxchistrike', user, { target: foe });
		assert(!user.volatiles.titanchicharge && !user.volatiles.titanchiready);
		assert.equal(ally.hp, 1);
		assert(!battle.log.slice(start).some(line => /salute|move: G-Max Chi Strike|Titan Chi|\[from\] undefined/.test(line)));
		assert.equal(battle.log.filter(line => line.includes('four fists')).length, 1);
		assert.equal(ally.volatiles.gmaxchistrike.layers, 1);
		assert.equal(user.volatiles.gmaxchistrike.layers, 1);
		assert(!user.addVolatile('flinch'));
	});
});
