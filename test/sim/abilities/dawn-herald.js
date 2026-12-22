'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { calculatorMetadata } = require('../../../dist/sim/custom-calculator');
describe('Dawn Herald', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function setup(item = '', foeAbility = 'No Ability') {
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [
			[{ species: 'Volcarona', ability: 'Dawn Herald', item, moves: ['splash'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
			[{ species: 'Mew', ability: foeAbility, moves: ['tackle', 'splash'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]);
		battle.makeChoices('team 12', 'team 12');
		return [battle.p1.active[0], battle.p1.active[1], battle.p2.active[0]];
	}
	for (const [item, duration] of [['', 5], ['Heat Rock', 8]]) it('summons sun once for ' + duration + ' turns', () => {
		setup(item);
		assert.equal(battle.field.weather, 'sunnyday');
		assert.equal(battle.field.weatherState.duration, duration);
		assert.equal(battle.log.filter(x => x.startsWith('|-weather|SunnyDay')).length, 1);
		for (let i = 0; i < duration; i++) battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert.equal(battle.field.weather, '');
	});
	it('no longer reduces ally damage', () => {
		const [holder, ally, foe] = setup();
		const move = battle.dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('ModifyDamage', foe, ally, move, 100), 100);
		assert.equal(battle.runEvent('ModifyDamage', foe, holder, move, 100), 100);
		assert.equal(battle.runEvent('ModifyDamage', holder, ally, move, 100), 100);
	});
	it('obeys suppression, Mold Breaker and move-based bypass', () => {
		const [holder, ally, foe] = setup();
		const move = battle.dex.getActiveMove('tackle');
		holder.addVolatile('gastroacid');
		assert.equal(battle.runEvent('ModifyDamage', foe, ally, move, 100), 100);
		battle.field.clearWeather();
		battle.singleEvent('Start', holder.getAbility(), holder.abilityState, holder);
		assert.equal(battle.field.weather, '');
		holder.removeVolatile('gastroacid');
		foe.setAbility('Mold Breaker');
		battle.runEvent('ModifyMove', foe, ally, move, move);
		battle.setActiveMove(move, foe, ally);
		assert.equal(battle.runEvent('ModifyDamage', foe, ally, move, 100), 100);
		foe.setAbility('No Ability');
		move.ignoreAbility = true;
		battle.setActiveMove(move, foe, ally);
		assert.equal(battle.runEvent('ModifyDamage', foe, ally, move, 100), 100);
		battle.clearActiveMove();
	});
	it('does not override primal weather and respects weather suppression', () => {
		const [holder, ally, foe] = setup();
		foe.setAbility('Primordial Sea');
		battle.field.setWeather('primordialsea', foe);
		battle.singleEvent('Start', holder.getAbility(), holder.abilityState, holder);
		assert.equal(battle.field.weather, 'primordialsea');
		battle.field.clearWeather();
		foe.setAbility('Cloud Nine');
		battle.singleEvent('Start', holder.getAbility(), holder.abilityState, holder);
		assert.equal(battle.field.weather, 'sunnyday');
		assert.equal(battle.field.effectiveWeather(), '');
	});
	function hit(user, foe, name = 'strugglebug') {
		const move = Object.assign(battle.dex.getActiveMove(name), { accuracy: true, basePower: 1, willCrit: false });
		battle.actions.useMove(move, user, { target: foe });
		battle.clearActiveMove();
	}
	it('counts spread foes separately, restores lost sun once and leaves a fresh meter', () => {
		const [user, , foe] = setup();
		hit(user, foe, 'tackle');
		assert(!user.volatiles.daybreakcharge);
		hit(user, foe);
		assert(user.volatiles.daybreakready);
		battle.field.setWeather('raindance', foe);
		hit(user, foe);
		assert.equal(battle.field.weather, 'sunnyday');
		assert(!user.volatiles.daybreakready && !user.volatiles.daybreakcharge);
	});
	for (const weather of ['raindance', 'sandstorm', 'hail']) {
		it('earns one charge per foe in ' + weather + ' and grows Flower Garden once on release', () => {
			const [user, , foe] = setup();
			battle.field.setWeather(weather, foe);
			hit(user, foe, 'bugbite');
			assert(user.volatiles.daybreakcharge && !user.volatiles.daybreakready);
			hit(user, foe, 'bugbite');
			assert(user.volatiles.daybreakready);
			battle.field.setTerrain('flowergarden1', foe);
			hit(user, foe, 'bugbite');
			assert.equal(battle.field.weather, 'sunnyday');
			assert.equal(battle.field.flowerGardenStage(), 2);
			assert(!user.volatiles.daybreakready);
		});
	}
	it('keeps Daybreak ready when primordial weather blocks the change', () => {
		const [user, , foe] = setup();
		foe.setAbility('Primordial Sea');
		battle.field.setWeather('primordialsea', foe);
		hit(user, foe, 'bugbite');
		hit(user, foe, 'bugbite');
		hit(user, foe, 'bugbite');
		assert.equal(battle.field.weather, 'primordialsea');
		assert(user.volatiles.daybreakready);
	});
	it('also works for Iron Moth and never boosts a suppressed weather charge', () => {
		const [user, , foe] = setup();
		user.formeChange('Iron Moth');
		foe.setAbility('Cloud Nine');
		battle.field.setWeather('sandstorm', foe);
		hit(user, foe, 'ember');
		assert(user.volatiles.daybreakcharge);
		foe.setAbility('No Ability');
		hit(user, foe, 'ember');
		assert(user.volatiles.daybreakready);
	});
	it('exposes Drought without Friend Guard, and the new Volcarona slots', () => {
		setup();
		const a = battle.dex.abilities.get('dawnherald');
		assert.equal(typeof a.onStart, 'function');
		assert.deepEqual(battle.dex.species.get('volcarona').passives, ['overcoat']);
		assert.match(a.desc, /Daybreak/);
		assert.deepEqual(calculatorMetadata().abilityComponents.dawnherald, ['Drought']);
		assert.deepEqual(battle.dex.species.get('volcarona').abilities, { 0: 'Cinder Scales', 1: 'Shield Dust', H: 'Dawn Herald' });
		assert(!a.onModifySpA);
	});
});
