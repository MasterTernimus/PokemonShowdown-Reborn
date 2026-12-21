'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Event lineup interactions', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function start(species, ability, moves = ['splash']) {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species, ability, moves }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['tackle', 'splash'] }, { species: 'Ditto', moves: ['splash'] }],
		]);
		if (battle.requestState === 'teampreview') battle.makeChoices('team 1', 'team 1');
		return [battle.p1.active[0], battle.p2.active[0]];
	}

	it('keeps Seeds, Rift Herald and Battle Bond separate', () => {
		for (const species of Dex.species.all()) {
			if (species.id === 'greninjabond') continue;
			for (const [slot, name] of Object.entries(species.abilities)) {
				if (['Ashen Seeds', 'Bad Seeds', 'Rift Herald', 'Battle Bond'].includes(name)) {
					assert.equal(slot, 'S', species.name);
				}
			}
		}
	});

	for (const [species, ability] of [
		['Weavile', 'Witchbeast Tamer'], ['Weavile', 'Infiltrator'], ['Corviknight', 'Steelwing Escort'],
	]) {
		it(species + ' with ' + ability + ' applies Pressure exactly once', () => {
			const [, foe] = start(species, ability);
			assert.equal(foe.boosts.def, -1);
			assert.equal(foe.boosts.spd, -1);
			const pp = foe.moveSlots[0].pp;
			battle.makeChoices('move splash', 'move tackle');
			assert.equal(pp - foe.moveSlots[0].pp, 2);
		});
	}

	for (const [species, ability] of [
		['Honchkrow', 'Witchbeast Tamer'], ['Weavile-Mega', 'Frost Stalker'],
	]) {
		it(species + ' hunts with Unnerve without adding Pressure', () => {
			const [user, foe] = start(species, ability);
			assert(user.hasAbility('unnerve'));
			assert(!user.hasAbilityOrPassive('pressure'));
			assert.equal(foe.boosts.def, 0);
			assert.equal(foe.boosts.spd, 0);
			const pp = foe.moveSlots[0].pp;
			battle.makeChoices('move splash', 'move tackle');
			assert.equal(pp - foe.moveSlots[0].pp, 1);
		});
	}

	it('Scrafty keeps Turnabout and Moxie while running Hot Streak', () => {
		const [user, foe] = start('Scrafty', 'Hot Streak', ['feintattack']);
		assert(user.hasAbilityOrPassive('turnabout'));
		assert(user.hasAbilityOrPassive('moxie'));
		foe.hp = 1;
		battle.makeChoices('move feintattack', 'move splash');
		assert.equal(user.boosts.atk, 1);
	});

	for (const [species, ability, move] of [
		['Mr. Mime', 'Sky Fold', 'swift'], ['Luxray', 'Intimidate', 'bite'],
	]) {
		it(species + ' gets its passive power boost only once', () => {
			const [user, foe] = start(species, ability);
			const active = battle.dex.getActiveMove(move);
			const power = battle.runEvent('BasePower', user, foe, active, 60);
			assert.equal(power, species === 'Luxray' ? 72 : 90);
		});
	}

	for (const [species, ability] of [
		['Milotic', 'Prism Scale'], ['Milotic-Aevian', 'Prism Scale'],
		['Milotic-Terajuma', 'Prism Scale'], ['Milotic-Mega', 'Royal Scales'],
	]) {
		it(species + ' uses Mutable Flesh and only converts Normal moves with Royal Scales', () => {
			const [user, foe] = start(species, ability);
			assert(user.hasAbility('mutableflesh'));
			assert(user.hasAbility('swiftswim'));
			assert(user.hasAbility('friendguard'));
			const move = battle.dex.getActiveMove('tackle');
			battle.runEvent('ModifyType', user, foe, move, move);
			const royal = ability === 'Royal Scales';
			assert.equal(move.type, royal ? 'Dragon' : 'Normal');
			assert.equal(battle.runEvent('BasePower', user, foe, move, 100), royal ? 120 : 100);
			user.hp = Math.floor(user.maxhp / 2);
			user.setStatus('par');
			const before = user.hp;
			const hit = battle.dex.getActiveMove('watergun');
			hit.type = ['Electric', 'Grass', 'Rock', 'Fighting', 'Ground', 'Fairy', 'Poison', 'Ice'].find(
				t => battle.dex.getEffectiveness(t, user) > 0
			);
			hit.basePower = 10;
			battle.actions.useMove(hit, foe, { target: user });
			battle.clearActiveMove();
			assert.equal(user.m.mutableType, hit.type);
			assert.equal(user.status, '');
			assert.equal(user.hp, before - user.getLastAttackedBy().damage + Math.floor(user.baseMaxhp / 4));
			assert.equal(battle.runEvent('ModifyDamage', foe, user, hit, 100), 50);
			assert.equal(battle.runEvent('ModifyDamage', foe, user, battle.dex.getActiveMove('tackle'), 100), 100);
		});
	}

	it('Holy Cow counts two different foes, ignores the ally and banks the payoff on switch', () => {
		const ally = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [
			[{ species: 'Miltank', ability: 'Holy Cow', moves: ['bulldoze'] }, ally, ally], [ally, ally],
		]);
		battle.makeChoices('team 123', 'team 12');
		const [cow] = battle.p1.active;
		battle.makeChoices('move bulldoze, move splash', 'move splash, move splash');
		assert(cow.volatiles.sanctuaryready);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.equal(cow.getSwitchRequestData().bankedPressure, 2);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert(cow.volatiles.sanctuaryready);
		battle.makeChoices('move bulldoze, move splash', 'move splash, move splash');
		assert.equal(battle.field.terrain, 'holyterrain');
	});

	it('Frozen Promise recovers once in hail', () => {
		const [user] = start('Froslass', 'Frozen Promise');
		user.hp -= 100;
		const before = user.hp;
		battle.field.setWeather('hail', user);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(user.hp - before, Math.floor(user.maxhp / 16));
	});

	it('Endless Pursuit remembers repeated attacks and heals on the repeat', () => {
		const [user] = start('Spiritomb', 'Endless Pursuit');
		user.hp -= 100;
		const before = user.hp;
		for (let i = 0; i < 2; i++) {
			const foe = battle.p2.active[0];
			const move = battle.dex.getActiveMove('watergun');
			move.basePower = 5;
			battle.actions.useMove(move, foe, { target: user });
			battle.clearActiveMove();
			battle.makeChoices('move splash', 'move splash');
		}
		assert(user.hp > before);
	});
});
