'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Pressure across switches', () => {
	let battle;
	afterEach(() => battle?.destroy());
	const partner = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	function setup(species, item) {
		battle = common.createBattle({ gameType: 'doubles' }, [
			[{ species, item, moves: ['splash'] }, partner, partner], [partner, partner],
		]);
		const user = battle.p1.active[0];
		assert(battle.actions.runMegaEvo(user));
		for (const side of battle.sides) {
			for (const p of side.pokemon) {
				p.hp = p.baseMaxhp = p.maxhp = 16000;
			}
		}
		return [user, battle.p2.active[0], battle.p1.active[1]];
	}
	function attack(source, target, id) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false });
		battle.actions.useMove(move, source, { target });
		battle.clearActiveMove();
		return source.lastMoveUsed;
	}
	function swapAndReturn(holder, phase) {
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.notEqual(battle.p1.active[0], holder);
		assert.equal(holder.getSwitchRequestData().bankedPressure, phase.endsWith('ready') ? 2 : 1);
		assert(!('bankedPressure' in holder.getSwitchRequestData(true)));
		assert(!battle.p1.active[0].volatiles[phase]);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.equal(battle.p1.active[0], holder);
		assert(!('bankedPressure' in holder.getSwitchRequestData()));
		assert(holder.volatiles[phase], phase);
	}
	for (const [species, stone, move, weather] of [
		['Camerupt', 'Cameruptite', 'earthpower', 'sunnyday'],
		['Sharpedo', 'Sharpedonite', 'crunch', 'raindance'],
	]) {
		it(species + ' grows the garden once when Pressure starts weather in doubles', () => {
			const [p, foe] = setup(species, stone);
			battle.field.startTerrain('flowergarden1');
			for (let i = 0; i < 2; i++) {
				if (species === 'Camerupt') attack(foe, p, 'tackle');
				else attack(p, foe, 'waterpulse');
			}
			assert.equal(battle.field.flowerGardenStage(), 1);
			attack(p, foe, move);
			assert.equal(battle.field.weather, weather);
			assert.equal(battle.field.flowerGardenStage(), 2);
			assert.equal(battle.field.setPressureWeather(weather, p, p.getAbility()), false);
			battle.makeChoices('move splash, move splash', 'move splash, move splash');
			assert.equal(battle.field.flowerGardenStage(), 2);
		});
	}
	it('Pressure rain douses a burning garden and grows the remaining stage once', () => {
		const [p, foe] = setup('Sharpedo', 'Sharpedonite');
		battle.field.startTerrain('flowergarden4');
		battle.field.igniteFlowerGarden(foe, Dex.getActiveMove('incinerate'));
		assert.equal(battle.field.terrain, 'burningterrain');
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert.equal(battle.field.terrainState.gardenBurnTurns, 1);
		p.addVolatile('bloodwakeready');
		attack(p, foe, 'crunch');
		assert.equal(battle.field.weather, 'raindance');
		assert.equal(battle.field.terrain, 'flowergarden4');
	});
	it('Pressure sun respects Mountain duration and New World weather restrictions', () => {
		const [p, foe] = setup('Camerupt', 'Cameruptite');
		battle.field.startTerrain('mountainterrain');
		p.addVolatile('calderaready');
		attack(p, foe, 'earthpower');
		assert.equal(battle.field.weather, 'sunnyday');
		assert.equal(battle.field.weatherState.duration, 8);
		battle.field.clearWeather();
		battle.field.startTerrain('newworldterrain');
		assert.equal(battle.field.setPressureWeather('sunnyday', p, p.getAbility()), false);
		assert.equal(battle.field.weather, '');
	});
	it('Camerupt banks both stages and cannot farm charge healing by re-entering', () => {
		const [p, foe] = setup('Camerupt', 'Cameruptite');
		p.hp = 5000;
		attack(foe, p, 'tackle');
		const before = p.hp;
		assert.equal(battle.runEvent('DragOut', p, foe), null);
		const water = () => battle.runEvent('ModifyDamage', foe, p, Dex.getActiveMove('surf'), 1000);

		swapAndReturn(p, 'calderacharge');
		assert.equal(p.hp, before);
		attack(foe, p, 'tackle');
		swapAndReturn(p, 'calderaready');
		const full = water();
		p.removeVolatile('calderaready');
		const usual = water();
		p.addVolatile('calderaready');
		assert(Math.abs(full - usual * 0.75) <= 1, JSON.stringify({ full, usual }));
		assert.equal(battle.field.weather, '');
		assert.equal(attack(p, foe, 'earthpower').calderaRelease, p);
		assert.equal(battle.field.weather, 'sunnyday');
	});
	it('Sharpedo banks partial and ready charges, then spends them once on a bite', () => {
		const [p, foe] = setup('Sharpedo', 'Sharpedonite');
		const beforeContact = foe.hp;
		attack(foe, p, 'tackle');
		assert.equal(beforeContact - foe.hp, foe.baseMaxhp / 8);
		attack(foe, p, 'waterpulse');
		assert.equal(beforeContact - foe.hp, foe.baseMaxhp / 8);
		assert.deepEqual(p.getPassives(), ['speedboost']);
		assert.equal(battle.field.weather, '');
		attack(p, foe, 'waterpulse');
		swapAndReturn(p, 'bloodwakecharge');
		const damage = id => battle.runEvent('ModifyDamage', foe, p, Dex.getActiveMove(id), 1000);
		assert.equal(damage('quickattack'), 750);
		assert.equal(damage('tackle'), 1000);
		attack(p, foe, 'darkpulse');
		swapAndReturn(p, 'bloodwakeready');
		assert(!p.addVolatile('flinch', foe));
		attack(p, foe, 'waterpulse');
		assert(p.volatiles.bloodwakeready);
		assert.equal(battle.field.weather, '');
		const move = attack(p, foe, 'crunch');
		assert.equal(battle.field.weather, 'raindance');
		assert.equal(battle.field.weatherState.duration, 5);
		assert.equal(move.pressureRelease, p);
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.spa, 0);
		assert.equal(p.boosts.spe, 0);
		assert.equal(battle.runEvent('BasePower', p, foe, move, 1000),
			battle.runEvent('BasePower', p, foe, { ...move, pressureRelease: undefined }, 1000));
		assert(!p.volatiles.bloodwakecharge && !p.volatiles.bloodwakeready);
	});
	it('a blocked sound attack cannot build Pressure, and a blocked release spends it without healing', () => {
		const [p, foe, ally] = setup('Altaria', 'Altarianite');
		foe.addVolatile('protect');
		attack(p, foe, 'disarmingvoice');
		// Disarming Voice also reaches the second opponent, so that successful hit earns one charge.
		assert(p.volatiles.choruscharge);
		for (const opponent of battle.p2.active) opponent.addVolatile('protect');
		attack(p, foe, 'hypervoice');
		assert(p.volatiles.choruscharge);
		for (const opponent of battle.p2.active) opponent.removeVolatile('protect');
		attack(p, foe, 'hypervoice');
		assert(p.volatiles.chorusready);
		for (const opponent of battle.p2.active) opponent.addVolatile('protect');
		p.hp = ally.hp = 5000;
		attack(p, foe, 'hypervoice');
		assert(!p.volatiles.chorusready && !p.volatiles.choruscharge);
		assert.equal(p.hp, 5000);
		assert.equal(ally.hp, 5000);
	});
	for (const reset of ['drop', 'haze', 'copy', 'switch']) it('release preserves other Speed stages after ' + reset, () => {
		const [holder, foe] = setup('Camerupt', 'Cameruptite');
		attack(foe, holder, 'tackle');
		attack(foe, holder, 'tackle');
		assert.deepEqual([holder.boosts.atk, holder.boosts.spa, holder.boosts.spe], [0, 0, 0]);
		if (reset === 'drop') battle.boost({ spe: -2 }, holder, foe);
		if (reset === 'haze') attack(foe, holder, 'haze');
		if (reset === 'copy') attack(holder, foe, 'psychup');
		if (reset === 'switch') swapAndReturn(holder, 'calderaready');
		battle.boost({ spe: 2 }, holder, holder);
		const earned = holder.boosts.spe;
		attack(holder, foe, 'earthpower');
		assert.equal(holder.boosts.spe, earned);
	});
	it('Chorus cleanses each active teammate, then guards Altaria against opposing special moves until release', () => {
		const [p, foe, ally] = setup('Altaria', 'Altarianite');
		for (const mon of [p, ally]) {
			mon.addVolatile('taunt', foe);
			mon.addVolatile('confusion', foe);
		}
		p.hp = 5000;
		p.removeVolatile('confusion'); // Let the first sound attack execute deterministically.
		attack(p, foe, 'round');
		assert.equal(p.hp, 6000);
		assert.equal(p.side.sideConditions.mist.duration, 3);
		assert(!p.volatiles.taunt && !ally.volatiles.taunt && !ally.volatiles.confusion);
		// Use the full damage event so chainModify and ordinary components are applied.
		const incoming = (user, move) => battle.runEvent('ModifyDamage', user, p, Dex.getActiveMove(move), 100);

		attack(p, foe, 'hypervoice');
		assert.equal(p.hp, 7000);
		assert.equal(p.side.sideConditions.safeguard.duration, 3);
		assert.deepEqual([p.boosts.atk, p.boosts.spa, p.boosts.spe], [0, 0, 0]);
		const normal = () => incoming(ally, 'psychic');
		assert.equal(incoming(foe, 'psychic'), Math.round(normal() * 0.8));
		swapAndReturn(p, 'chorusready');
		assert.equal(incoming(foe, 'psychic'), Math.round(normal() * 0.8));
		foe.addVolatile('protect');
		attack(p, foe, 'hypervoice');
		assert.equal(incoming(foe, 'psychic'), normal());
	});
	it('Altaria banks both charges from two foes and heals each active ally once on release', () => {
		const [p, foe, ally] = setup('Altaria', 'Altarianite');
		attack(p, foe, 'hypervoice');
		assert(p.side.sideConditions.mist && p.side.sideConditions.safeguard);
		swapAndReturn(p, 'chorusready');
		ally.hp = p.hp = 5000;
		const move = attack(p, foe, 'hypervoice');
		assert.equal(move.pressureRelease, p);
		const base = battle.runEvent('BasePower', p, foe, { ...move, pressureRelease: undefined }, 1000);
		assert(Math.abs(battle.runEvent('BasePower', p, foe, move, 1000) - base * 1.25) <= 1);
		assert.equal(ally.hp, 7000);
		assert.equal(p.hp, 7000);
		assert(!p.volatiles.choruscharge && !p.volatiles.chorusready);
	});
	for (const field of ['dragonsdenterrain', 'volcanicterrain', 'infernaleclipseterrain']) {
		it('grants Magma Armor once across entry and Mega Evolution on ' + field, () => {
			battle = common.createBattle({ gameType: 'singles' }, [
				[partner,
					{ species: 'Camerupt', ability: 'Magma Armor', item: 'Cameruptite', moves: ['splash'] }],
				[partner],
			]);
			battle.field.startTerrain(field);
			battle.makeChoices('switch 2', 'move splash');
			const p = battle.p1.active[0];
			assert.deepEqual([p.boosts.def, p.boosts.spd], [1, 1]);
			assert(battle.actions.runMegaEvo(p));
			assert.deepEqual([p.boosts.def, p.boosts.spd], [1, 1]);
			// Replacing an active Magma Armor composite must not award its entry boost again.
			p.setAbility('Atrocity');
			assert.deepEqual([p.boosts.def, p.boosts.spd], [1, 1]);
			battle.makeChoices('switch 2', 'move splash');
			battle.makeChoices('switch 2', 'move splash');
			assert.deepEqual([p.boosts.def, p.boosts.spd], [1, 1]);
		});
	}
	it('a blocked Bloodwake release spends the charges without calling rain', () => {
		const [p, foe] = setup('Sharpedo', 'Sharpedonite');
		attack(p, foe, 'waterpulse');
		attack(p, foe, 'crunch');
		foe.addVolatile('protect');
		attack(p, foe, 'crunch');
		assert(!p.volatiles.bloodwakeready);
		assert.equal(battle.field.weather, '');
	});
	for (const [species, stone, release, weather] of [
		['Sharpedo', 'Sharpedonite', 'crunch', 'raindance'],
		['Camerupt', 'Cameruptite', 'earthpower', 'sunnyday'],
	]) {
		it(species + ' pauses through the next two turns, including time on the bench', () => {
			const [p, foe] = setup(species, stone);
			const sharpedo = species === 'Sharpedo';
			const charge = sharpedo ? 'bloodwakecharge' : 'calderacharge';
			const rest = sharpedo ? 'bloodwakecircling' : 'calderaventing';
			const build = () => sharpedo ? attack(p, foe, 'waterpulse') : attack(foe, p, 'doubleslap');
			build();
			build();
			foe.addVolatile('protect');
			attack(p, foe, release);
			foe.removeVolatile('protect');
			assert(p.volatiles[rest]);
			assert(!p.volatiles[sharpedo ? 'feedingcurrent' : 'basaltshell']);
			assert.equal(battle.field.weather, '');
			build();
			assert(!p.volatiles[charge]);
			battle.makeChoices('move splash, move splash', 'move splash, move splash');
			build();
			assert(!p.volatiles[charge]);
			battle.makeChoices('switch 3, move splash', 'move splash, move splash');
			assert.notEqual(battle.p1.active[0], p);
			battle.makeChoices('switch 3, move splash', 'move splash, move splash');
			assert.equal(battle.p1.active[0], p);
			assert(!p.volatiles[rest]);
			assert(!p.volatiles[charge]);
			build();
			assert(p.volatiles[charge]);
		});
		it(species + ' summons weather after damaging a Substitute', () => {
			const [p, foe] = setup(species, stone);
			for (let i = 0; i < 2; i++) {
				if (species === 'Sharpedo') attack(p, foe, 'waterpulse');
				else attack(foe, p, 'tackle');
			}
			assert.equal(battle.field.weather, '');
			foe.addVolatile('substitute', foe);
			const before = foe.hp;
			attack(p, foe, release);
			assert.equal(foe.hp, before);
			assert.equal(battle.field.weather, weather);
			const sharpedo = species === 'Sharpedo';
			const perk = sharpedo ? 'feedingcurrent' : 'basaltshell';
			assert(p.volatiles[perk]);
			assert(!p.volatiles[sharpedo ? 'bloodwakecircling' : 'calderaventing']);
			foe.removeVolatile('substitute');
			if (sharpedo) {
				p.hp = 5000;
				attack(p, foe, 'waterpulse');
				assert.equal(p.hp, 5000);
				const targetHP = foe.hp;
				attack(p, foe, 'crunch');
				assert.equal(p.hp, 5000 + Math.floor((targetHP - foe.hp) / 4));
			} else {
				const damage = move => battle.runEvent('ModifyDamage', foe, p, Dex.getActiveMove(move), 1000);
				const physical = damage('tackle'), special = damage('psychic');
				p.removeVolatile(perk);
				assert(Math.abs(physical - damage('tackle') * 0.75) <= 1);
				assert.equal(special, damage('psychic'));
				p.addVolatile(perk);
			}
			battle.makeChoices('switch 3, move splash', 'move splash, move splash');
			battle.makeChoices('switch 3, move splash', 'move splash, move splash');
			assert(p.volatiles[perk]);
			assert.equal(p.volatiles[perk].duration, 1);
			battle.makeChoices('move splash, move splash', 'move splash, move splash');
			assert(!p.volatiles[perk]);
		});
	}
});
