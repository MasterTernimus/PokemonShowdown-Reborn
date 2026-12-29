'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Event lineup interactions', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function start(species, ability, moves = ['splash']) {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species, ability, moves }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['tackle', 'splash'] }, { species: 'Ditto', moves: ['splash'] }],
		]);
		if (battle.requestState === 'teampreview') battle.makeChoices('team 1', 'team 1');
		return [battle.p1.active[0], battle.p2.active[0]];
	}

	for (const [id, ability, move] of [
		['pyukumuku', 'Endless Pursuit', 'counter'], ['spidops', 'Endless Pursuit', 'counter'],
		['farfetchd', 'Hollow Hero', 'nightslash'], ['orbeetle', 'Empty Library', 'psychic'],
		['corsola', 'Broken Sanctuary', 'surf'], ['shiinotic', "Witch's Counsel", 'moonblast'],
		['solrock', "Witch's Counsel", 'psychic'], ['kricketune', 'Bloodstained Smile', 'nightslash'],
		['lurantis', 'Bloodstained Smile', 'nightslash'], ['raticate', 'Witchbeast Tamer', 'beatup'],
		['linoone', 'Merchant of Death', 'return'], ['pachirisu', 'Merchant of Death', 'uturn'],
		['rapidashgalar', 'False Memories', 'healpulse'], ['lunatone', 'Predestined End', 'futuresight'],
		['swoobat', 'Predestined End', 'futuresight'], ['farfetchd', 'Azure Flash', 'nightslash'],
		['spidops', 'Shadow Retainer', 'uturn'], ['delibird', 'Frozen Promise', 'auroraveil'],
		['dewgong', 'Frozen Promise', 'icebeam'],
	]) {
		it(id + ' can select ' + ability + ' in singles and doubles', () => {
			const species = Dex.species.get(id);
			if (id === 'linoone') {
				assert.equal(species.abilities[0], ability);
			} else if (id === 'spidops' && ability === 'Shadow Retainer') {
				assert.equal(species.abilities[1], ability);
			} else if (id === 'farfetchd') {
				assert.equal(species.abilities[ability === 'Hollow Hero' ? 0 : 1], ability);
			} else {
				assert([species.abilities.S, species.abilities.E].includes(ability));
			}
			for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
				const validator = TeamValidator.get(format + '@@@Obtainable Abilities, Obtainable Moves');
				const team = [
					{ species: species.name, ability, moves: [move] },
					{ species: 'Mew', ability: Dex.species.get('mew').abilities[0], moves: ['psychic'] },
				];
				assert.equal(validator.validateTeam(team), null);
			}
		});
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

	it('Mr. Mime gets its passive power boost only once', () => {
		const [user, foe] = start('Mr. Mime', 'Sky Fold');
		assert.equal(battle.runEvent('BasePower', user, foe, Dex.getActiveMove('swift'), 60), 90);
	});

	it('Luxray opens with Intimidate, keeps Unnerve and loses the Rivalry bonus', () => {
		const [user, foe] = start('Luxray', 'Unnerve');
		assert.equal(foe.boosts.atk, -1);
		assert(user.hasAbility('unnerve'));
		assert.equal(battle.runEvent('BasePower', user, foe, Dex.getActiveMove('bite'), 60), 60);
	});

	it('Granbull keeps Rattled alongside Guts and Ego Breaker', () => {
		const bull = Dex.species.get('granbull');
		assert.deepEqual(bull.passives, ['rattled']);
		assert.deepEqual(bull.abilities, { 0: 'Loyal Guard', 1: 'Guts', H: 'Ego Breaker', S: 'Broken Sanctuary' });
	});

	for (const [species, ability] of [['Greedent', 'Cheek Pouch'], ['Raticate-Alola', 'Night Hoard']]) {
		it(species + ' eats its Liechi Berry at half HP with passive Gluttony', () => {
			const [user] = start(species, ability);
			user.setItem('liechiberry');
			user.hp = Math.floor(user.maxhp / 2) + 1;
			battle.runEvent('Update', user);
			assert.equal(user.item, 'liechiberry');
			user.hp--;
			const before = user.hp;
			battle.runEvent('Update', user);
			assert.equal(user.item, '');
			assert.equal(user.boosts.atk, species === 'Raticate-Alola' ? 2 : 1);
			assert(user.hp > before);
		});
	}

	it('Pachirisu heals from Cheek Pouch while running Volt Absorb', () => {
		const [user] = start('Pachirisu', 'Volt Absorb');
		user.setItem('oranberry');
		user.hp = 1;
		battle.runEvent('Update', user);
		assert.equal(user.hp, 11 + Math.floor(user.baseMaxhp / 3));
	});

	it('Kilowattrel absorbs Electric attacks and Hydration cures status in rain', () => {
		const [user, foe] = start('Kilowattrel', 'Hydration');
		user.hp = Math.floor(user.maxhp / 2);
		const before = user.hp;
		battle.actions.useMove('thundershock', foe, { target: user });
		assert(user.hp > before);
		user.setStatus('brn', foe);
		assert.equal(user.status, 'brn');
		battle.field.setWeather('raindance', foe);
		battle.fieldEvent('Residual');
		assert.equal(user.status, '');
	});

	it('Palossand uses Water Compaction and Sand Spit on the same Water hit', () => {
		const [user, foe] = start('Palossand', 'Sand Spit');
		battle.actions.useMove('watergun', foe, { target: user });
		assert.equal(user.boosts.def, 2);
		assert.equal(battle.field.weather, 'sandstorm');
	});

	it('Grumpig halves both Fire and Ice attacks with Own Tempo selected', () => {
		const [user, foe] = start('Grumpig', 'Own Tempo');
		assert(!user.addVolatile('confusion', foe));
		for (const move of ['flamethrower', 'icebeam']) {
			assert.equal(battle.runEvent('ModifySpA', foe, user, Dex.getActiveMove(move), 100), 50);
		}
	});

	it('Bombirdier gets one Rocky Payload modifier with Unnerve', () => {
		const [user, foe] = start('Bombirdier', 'Unnerve');
		const move = Dex.getActiveMove('rockslide');
		assert.equal(battle.runEvent('ModifyAtk', user, foe, move, 100), 150);
		battle.field.terrain = 'mountainterrain';
		assert.equal(battle.runEvent('ModifyAtk', user, foe, move, 100), 200);
	});

	it('Flamigo copies dances and hits Ghosts through passive Scrappy', () => {
		battle = common.createBattle({}, [
			[{ species: 'Flamigo', ability: 'Dancer', moves: ['splash', 'machpunch'] }],
			[{ species: 'Gengar', ability: 'No Ability', moves: ['swordsdance', 'splash'] }],
		]);
		const user = battle.p1.active[0], foe = battle.p2.active[0];
		battle.makeChoices('move 1', 'move 1');
		assert.equal(user.boosts.atk, 2);
		battle.makeChoices('move 2', 'move 2');
		assert(foe.hp < foe.maxhp);
	});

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
