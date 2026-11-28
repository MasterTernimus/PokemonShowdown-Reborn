'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');

describe('Roster support moves and ability interactions', () => {
	let battle;
	const set = (species, ability = 'No Ability', moves = ['splash']) => ({ species, ability, moves });

	function start(species, ability, moves, doubles = false) {
		const team = [set(species, ability, moves), set('Mew'), set('Chansey')];
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			team, [set('Mew'), set('Chansey'), set('Slowbro')],
		]);
		battle.field.clearTerrain();
		battle.field.clearWeather();
		return [battle.p1.active[0], battle.p2.active[0]];
	}

	function use(move, user, target = user) {
		battle.actions.useMove(move, user, { target });
		battle.clearActiveMove();
	}

	afterEach(() => battle?.destroy());

	it('Revavroom spends Motor Drive on a successful Spin Out and loses its charge on switching', () => {
		const [car, foe] = start('Revavroom', 'Motor Drive', ['spinout', 'splash']);
		use('thundershock', foe, car);
		assert.equal(car.boosts.spe, 1);
		foe.addVolatile('protect');
		use('spinout', car, foe);
		assert.equal(car.boosts.spe, 1);
		foe.removeVolatile('protect');
		use('spinout', car, foe);
		assert.equal(car.boosts.spe, 0);
		use('spinout', car, foe);
		assert.equal(car.boosts.spe, -2);
		use('thundershock', foe, car);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		use('spinout', car, foe);
		assert.equal(car.boosts.spe, -2);
	});

	it('Salt Crust cures the partner once when Wide Guard actually blocks an opposing spread attack', () => {
		const [salt, foe] = start('Garganacl', 'Salt Crust', ['wideguard'], true);
		const ally = battle.p1.active[1];
		ally.setStatus('brn');
		battle.p1.addSideCondition('wideguard', salt);
		use('pound', foe, ally);
		assert.equal(ally.status, 'brn');
		use('swift', foe, ally);
		assert.equal(ally.status, '');
		ally.setStatus('par');
		use('swift', foe, salt);
		assert.equal(ally.status, 'par');
	});

	it('Gentle Embrace cures burns even at full HP and preserves Life Dew healing on the same use', () => {
		const [goodra] = start('Goodra', 'Gentle Embrace', ['lifedew'], true);
		const ally = battle.p1.active[1];
		for (const p of [goodra, ally]) p.setStatus('brn');
		ally.hp = 1;
		use('lifedew', goodra);
		assert.equal(ally.hp, 1 + Math.round(ally.baseMaxhp / 4));
		assert.equal(goodra.status, '');
		assert.equal(ally.status, '');
		ally.setStatus('brn');
		use('lifedew', goodra);
		assert.equal(ally.status, 'brn');
	});

	it('Heat Reservoir banks one safe entry through damaging hazards while Sticky Web still applies', () => {
		const [armor, foe] = start('Armarouge', 'Heat Reservoir', ['armorcannon', 'splash']);
		use('armorcannon', armor, foe);
		assert.equal(armor.boosts.spd, 0);
		assert.equal(armor.boosts.def, -1);
		battle.makeChoices('switch 2', 'move splash');
		for (const hazard of ['stealthrock', 'spikes', 'stickyweb']) battle.p1.addSideCondition(hazard, foe);
		const before = armor.hp;
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(armor.hp, before);
		assert.equal(armor.boosts.spe, -1);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert(armor.hp < before);
	});

	it('Mineral Grip recovers only on an entry that removes Stealth Rock', () => {
		const [ferro, foe] = start('Ferrothorn', 'Mineral Grip', ['splash']);
		battle.makeChoices('switch 2', 'move splash');
		ferro.hp = 1;
		battle.p1.addSideCondition('stealthrock', foe);
		battle.makeChoices('switch 2', 'move splash');
		const healed = 1 + Math.floor(ferro.baseMaxhp / 8);
		assert.equal(ferro.hp, healed);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(ferro.hp, healed);
	});

	it('Misty Surge clears only positive evasion on the first Strange Steam in Misty Terrain', () => {
		const [weezing, foe] = start('Weezing-Galar', 'Misty Surge', ['strangesteam']);
		foe.hp = foe.baseMaxhp = foe.maxhp = 4000;
		foe.setBoost({ evasion: 4, def: 2 });
		use('strangesteam', weezing, foe);
		assert.equal(foe.boosts.evasion, 4);
		battle.field.setTerrain('mistyterrain', weezing);
		use('strangesteam', weezing, foe);
		assert.equal(foe.boosts.evasion, 0);
		assert.equal(foe.boosts.def, 2);
		foe.setBoost({ evasion: 2 });
		use('strangesteam', weezing, foe);
		assert.equal(foe.boosts.evasion, 2);
	});

	it('Relic Mishap leaves outgoing Dragon and Water damage at full strength', () => {
		const [vish, foe] = start('Dracovish', 'Relic Mishap', ['dragonclaw', 'waterfall']);
		battle.randomizer = damage => damage;
		const damage = id => {
			const move = battle.dex.getActiveMove(id);
			move.willCrit = false;
			return battle.actions.getDamage(vish, foe, move);
		};
		const normal = ['dragonclaw', 'waterfall'].map(damage);
		assert(normal.every(amount => amount > 0));
		vish.setAbility('No Ability');
		assert.deepEqual(['dragonclaw', 'waterfall'].map(damage), normal);
	});
});
