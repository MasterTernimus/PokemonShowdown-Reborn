'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
const { PrideSignatures } = require('../../../dist/data/pride-signatures');

describe('Pride IF', () => {
	let battle, user, foe;
	const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	afterEach(() => { battle?.destroy(); battle = null; });
	function setup(species, doubles = false, bench = [filler]) {
		const route = PrideSignatures[species];
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[{ species, ability: route.ability, moves: [route.base, 'splash', 'tackle', 'heatwave'] }, ...bench],
			[filler, filler],
		]);
		user = battle.p1.active[0];
		foe = battle.p2.active[0];
		for (const p of user.foes()) p.hp = p.baseMaxhp = p.maxhp = 10000;
		user.baseMaxhp = user.maxhp = 1600;
		user.hp = 800;
	}
	function use(id, options = {}, target = foe) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, secondaries: null }, options);
		battle.actions.useMove(move, user, { target });
		battle.clearActiveMove();
	}
	for (const [species, route] of Object.entries(PrideSignatures)) {
		it(species + ' learns and uses ' + route.name, () => {
			const mon = Dex.species.get(species);
			if (species === 'weavile') {
				assert.deepEqual(mon.abilities, { 0: 'Cold Open', 1: 'Pressure', H: 'Witchbeast Tamer', S: 'Bad Seeds' });
			}
			const ability = Dex.abilities.get(route.ability).name;
			assert(Object.values(mon.abilities).includes(ability), species);
			assert(Dex.species.getMovePool(species, true).has(route.base));
			if (!mon.isMega) {
				const errors = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities')
					.validateTeam([{ species: mon.name, ability, moves: [route.base] }]);
				assert(!errors, String(errors));
			}
			setup(species);
			assert.equal(user.getMoves()[0].move, route.name);
			battle.actions.runMove(route.base, user, 1);
			assert.equal(user.lastMoveUsed.name, route.name);
			assert(foe.hp < foe.maxhp);
			assert.equal(user.moveSlots[0].pp, user.moveSlots[0].maxpp - 1);
			if (route.base === 'beatup') {
				assert.equal(user.lastMoveUsed.hit, 3);
				assert.equal(user.m.frenzy, 1);
				assert.equal(foe.boosts.atk + foe.boosts.spa, -1);
			}
		});
	}
	it('Heat Wave earns one charge per foe, no extra from repeated hits or allies', () => {
		setup('chandelure', true);
		use('heatwave');
		assert.equal(user.m.obsession, 2, battle.log.join(' '));
		assert.equal(user.hp, 1000);
		assert(user.volatiles.obsessionguard);
		assert.equal(battle.runEvent('ModifyDamage', foe, user, Dex.getActiveMove('surf'), 1000), 750);
	});
	it('ignores protected, missed and allied targets', () => {
		setup('houndoomvoid', true);
		use('tackle', {}, user.side.active[1]);
		use('heatwave', { accuracy: 0 });
		assert(!user.m.obsession);
		foe.addVolatile('protect');
		use('heatwave');
		assert.equal(user.m.obsession, 1);
	});
	it('burns add a charge, Great Fire has exactly three ticks and cannot repeat', () => {
		setup('houndoomvoid');
		use('tackle', { multihit: 3 });
		assert.equal(user.m.obsession, 1);
		foe.setStatus('brn', user, Dex.moves.get('willowisp'));
		assert.equal(user.m.obsession, 2);
		use('tackle');
		assert(user.volatiles.thegreatfire);
		assert(!battle.heal(100, user, user));
		battle.actions.runMove('willowisp', user, 1);
		assert.equal(user.lastMoveUsed.basePower, 130);
		assert.equal(user.lastMoveUsed.secondaries[0].chance, 100);
		assert(user.lastMoveUsed.forceSTAB && user.lastMoveUsed.ignorePositiveDefensive);
		const hp = user.hp;
		for (let i = 0; i < 3; i++) battle.makeChoices('move splash', 'move splash');
		assert.equal(user.hp, hp - 300);
		assert(!user.volatiles.thegreatfire);
		use('heatwave');
		assert.equal(user.m.obsession, 3);
	});
	it('Cursed Doll heals half once, cures status and guarantees one slicing crit', () => {
		setup('sneasler');
		user.setStatus('brn');
		battle.damage(401, user, foe, Dex.getActiveMove('tackle'));
		battle.eachEvent('Update');
		assert.equal(user.hp, 1199);
		assert(!user.status);
		assert(user.volatiles.dollrevenge);
		foe.hp = 4000;
		battle.actions.runMove('nightslash', user, 1);
		assert(foe.getMoveHitData(user.lastMoveUsed).crit);
		assert.equal(user.hp, 1199 + Math.floor((4000 - foe.hp) / 3));
		assert(!user.volatiles.dollrevenge);
		assert.equal(foe.volatiles.healblock.duration, 2);
		battle.damage(user.hp - 100, user, foe, Dex.getActiveMove('tackle'));
		battle.eachEvent('Update');
		assert.equal(user.hp, 100);
	});
	it('Frenzy banks the mark and adds one hit without recharging itself', () => {
		setup('honchkrow', true);
		use('heatwave');
		assert.equal(user.m.frenzy, 2);
		const hunted = user.m.huntedFoe;
		assert(hunted.volatiles.hunted && hunted.volatiles.packfear);
		assert.equal(battle.runEvent('ModifyDamage', user, hunted, Dex.getActiveMove('surf'), 1000), 1200);
		const strikes = [];
		const original = battle.actions.useMove.bind(battle.actions);
		battle.actions.useMove = (move, ...args) => {
			if (move.name === 'Feeding Frenzy') strikes.push(move.basePower);
			return original(move, ...args);
		};
		use('tackle', {}, hunted);
		assert.deepEqual(strikes, [50]);
		assert.equal(battle.log.filter(line => line.includes('|Feeding Frenzy|')).length, 1);
		assert.equal(user.m.frenzy, 0);
	});
	it('retains the same Hunted Pokémon and one charge across double switches', () => {
		setup('thievul');
		use('tackle');
		battle.makeChoices('switch 2', 'switch 2');
		battle.makeChoices('switch 2', 'switch 2');
		assert.equal(user.m.huntedFoe, foe);
		assert(foe.volatiles.hunted && user.volatiles.frenzycharge);
	});
	for (const form of ['houndoom', 'houndoomvoid']) {
		it(form + ' banks Obsession through Mega Evolution and has both Hellfire and Capital Ablaze', () => {
			setup(form);
			user.setItem('houndoominite');
			user.canMegaEvo = battle.actions.canMegaEvo(user);
			use('tackle');
			assert.equal(user.m.obsession, 1);
			assert(battle.actions.runMegaEvo(user));
			assert.equal(user.species.id, form + 'mega');
			assert.equal(user.ability, 'hellfireeclipse');
			for (const id of ['agonyflame', 'darkaura', 'worldinashes', 'infiltrator']) assert(user.hasAbility(id), id);
			assert(user.volatiles.obsessioncharge);
			assert.equal(user.getMoves()[0].move, 'Capital Ablaze');
			battle.actions.runMove('willowisp', user, 1);
			assert.equal(user.lastMoveUsed.name, 'Capital Ablaze');
			assert(foe.volatiles.healblock);
			assert(user.volatiles.hellfirecharge || user.volatiles.hellfireready);
			if (!user.volatiles.thegreatfire) use('tackle');
			assert(user.volatiles.thegreatfire);
		});
	}
	const trio = [
		['houndoom', 'World in Ashes', 'ember'],
		['seviper', 'Bloodstained Smile', 'slash'],
		['honchkrow', 'Witchbeast Tamer', 'darkpulse'],
	];
	for (const [species, ability, id] of trio) {
		it(ability + ' counts distinct partner roles on the bench and after each falls', () => {
			const partners = trio.filter(([s]) => s !== species).map(([s, a]) => ({ species: s, ability: a, moves: ['splash'] }));
			setup(species, true, partners);
			const power = move => battle.runEvent('BasePower', user, foe, Dex.getActiveMove(move), 100);
			assert.equal(power(id), 110);
			assert.equal(power('tackle'), 100);
			user.side.active[1].faint();
			battle.faintMessages();
			assert.equal(power(id), 115);
			battle.actions.switchIn(user.side.pokemon[2], 1);
			user.side.active[1].faint();
			battle.faintMessages();
			assert.equal(power(id), 120);
			assert.equal(power('tackle'), 100);
		});
	}
	it('does not award extra power for duplicate roles or a lost duplicate with a surviving partner', () => {
		const partner = { species: 'Honchkrow', ability: 'Witchbeast Tamer', moves: ['splash'] };
		setup('seviper', true, [partner, partner]);
		user.side.active[1].faint();
		battle.faintMessages();
		assert.equal(battle.runEvent('BasePower', user, foe, Dex.getActiveMove('slash'), 100), 110);
	});
	it('drains a quarter on ordinary slices without adding a second drain to draining moves', () => {
		setup('seviper');
		use('slash', { damage: 200, willCrit: false });
		assert.equal(user.hp, 850);
		use('slash', { damage: 200, willCrit: false, drain: [1, 2] });
		assert.equal(user.hp, 950);
	});
	it('keeps ability descriptions free of character references', () => {
		for (const id of new Set(Object.values(PrideSignatures).map(route => route.ability))) {
			const ability = Dex.abilities.get(id);
			assert(!/\bElsa\b/i.test(ability.desc + ability.shortDesc));
			assert(ability.desc.includes('Trio:'), id);
		}
	});
	it('credits the fallen Smile ally and heals the last family member only once', () => {
		setup('houndoomvoid', true, [
			{ species: 'Absol', ability: 'Bloodstained Smile', moves: ['splash'] },
			{ species: 'Thievul', ability: 'Witchbeast Tamer', moves: ['splash'] },
		]);
		user.side.active[1].faint();
		battle.faintMessages();
		assert.equal(user.m.obsession, 1);
		battle.actions.switchIn(user.side.pokemon[2], 1);
		user.side.active[1].faint();
		battle.faintMessages();
		assert.equal(user.hp, 1400);
	});
});
