'use strict';

const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Mountain wind abilities and Tailwind recasts', () => {
	let battle;
	afterEach(() => battle?.destroy());

	function setup(field, ability, species = 'Mew') {
		battle = common.createBattle({}, [
			[{ species, ability, moves: ['tailwind', 'splash'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash', 'hurricane'] }],
		]);
		battle.field.startTerrain(field);
		return battle.p1.active[0];
	}

	const mountains = ['mountainterrain', 'snowymountainterrain', 'volcanictopterrain'];
	for (const field of [...mountains, 'skyterrain']) {
		it(field + ' requires Tailwind from before the entire Razor Wind use', () => {
			battle = common.createBattle({}, [
				[{ species: 'Mew', ability: 'No Ability', moves: ['razorwind'] }],
				[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
			]);
			battle.field.startTerrain(field);
			const p = battle.p1.active[0], foe = battle.p2.active[0];
			foe.hp = foe.maxhp = foe.baseMaxhp = 5000;
			foe.side.addSideCondition('tailwind', foe, Dex.moves.get('tailwind'));
			battle.field.setWeather('sunnyday', foe, Dex.moves.get('sunnyday'));
			battle.makeChoices('move 1', 'move 1');
			assert.equal(battle.field.weather, 'sunnyday');
			if (field === 'snowymountainterrain' || field === 'volcanictopterrain') {
				assert.equal(foe.hp, foe.maxhp);
				assert(p.side.sideConditions.tailwind);
				battle.makeChoices('move 1', 'move 1');
				assert.equal(battle.field.weather, 'sunnyday');
			}
			assert(foe.hp < foe.maxhp);
			if (field === 'skyterrain') {
				assert(!p.side.sideConditions.tailwind);
				p.side.addSideCondition('tailwind', p, Dex.moves.get('tailwind'));
				battle.field.setWeather('sunnyday', foe, Dex.moves.get('sunnyday'));
			}
			const turns = p.side.sideConditions.tailwind.duration;
			const start = battle.log.length;
			battle.makeChoices('move 1', 'move 1');
			assert.equal(battle.field.weather, 'deltastream');
			assert.equal(battle.field.weatherState.duration, field === 'skyterrain' ? 7 : 5);
			assert.equal(p.side.sideConditions.tailwind.duration, turns - 1);
			const log = battle.log.slice(start);
			const damage = log.findIndex(line => line.startsWith('|-damage|p2'));
			assert(damage >= 0 && log.findIndex(line => line.startsWith('|-weather|DeltaStream')) > damage);
		});
	}
	it('sets weather only once after both targets are hit and ignores Power Herb setup', () => {
		const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ gameType: 'doubles' }, [
			[{ ...filler, item: 'Power Herb', moves: ['razorwind'] }, filler], [filler, filler],
		]);
		battle.field.startTerrain('snowymountainterrain');
		const p = battle.p1.active[0];
		for (const foe of battle.p2.active) foe.hp = foe.maxhp = foe.baseMaxhp = 5000;
		battle.makeChoices('move 1, move 1', 'move 1, move 1');
		assert(!battle.field.weather);
		assert(p.side.sideConditions.tailwind);
		const hp = battle.p2.active.map(foe => foe.hp);
		assert(hp.every(n => n < 5000));
		const start = battle.log.length;
		battle.makeChoices('move 1, move 1', 'move 1, move 1');
		assert(battle.p2.active.every((foe, i) => foe.hp < hp[i]));
		const log = battle.log.slice(start);
		assert.equal(log.filter(line => line.startsWith('|-weather|DeltaStream') && !line.includes('[upkeep]')).length, 1);
		const wind = log.findIndex(line => line.startsWith('|-weather|DeltaStream'));
		assert(!log.slice(wind).some(line => line.startsWith('|-damage|p2')));
	});
	it('requires a successful Razor Wind and leaves existing winds alone', () => {
		const p = setup('mountainterrain', 'No Ability'), foe = battle.p2.active[0];
		battle.actions.runMove('tailwind', p, 0);
		battle.field.weatherState.duration = 1;
		battle.actions.runMove('razorwind', p, 0);
		assert.equal(battle.field.weatherState.duration, 1);
		battle.field.clearWeather();
		foe.addVolatile('protect', foe);
		battle.actions.runMove('razorwind', p, 0);
		assert(!battle.field.weather);
		foe.removeVolatile('protect');
		battle.actions.useMove({ ...Dex.getActiveMove('razorwind'), accuracy: 0 }, p, { target: foe });
		assert(!battle.field.weather);
		battle.field.setTerrain('rockyterrain', p);
		battle.actions.runMove('razorwind', p, 0);
		assert(!battle.field.weather);
	});
	const riders = ['Scarecrow', 'Island Current', 'Jetstream Ballet', 'Sheltering Breeze', 'Sky Warden', 'Apex Predator'];
	const powers = ['Rightful Exalt', 'Sky Fold', 'Void Voice', 'Envious Shadow', 'Argent Devotion'];
	for (const field of mountains) {
		for (const ability of [...riders, ...powers]) {
			it(field + ' grants ' + ability + ' one boost per trigger, including the final weather turn', () => {
				const p = setup(field, ability);
				const check = n => assert.deepEqual([p.boosts.atk, p.boosts.spa], riders.includes(ability) ? [n, 0] : [0, n]);
				battle.actions.runMove('tailwind', p, 0);
				check(1);
				battle.fieldEvent('Residual');
				check(2);
				battle.field.weatherState.duration = 1;
				battle.fieldEvent('Residual');
				check(3);
				assert(!battle.field.weather);
				battle.fieldEvent('Residual');
				check(3);
			});
		}
		it(field + ' counts passive Scarecrow twice at turn end and separately on Hurricane', () => {
			const p = setup(field, 'Storm Drain', 'Cacturne');
			battle.field.setWeather('deltastream', p, Dex.moves.get('winddance'));
			battle.field.weatherState.duration = 2;
			battle.makeChoices('move 2', 'move 1');
			assert.equal(p.boosts.atk, 1);
			battle.makeChoices('move 2', 'move 2');
			assert.equal(p.hp, p.maxhp);
			assert.deepEqual([p.boosts.atk, p.boosts.spa], [3, 0]);
			assert(!battle.field.weather);
		});
	}

	for (const field of [...mountains, 'skyterrain', 'coldeclipseterrain']) {
		for (const weather of ['sunnyday', 'sandstorm', 'raindance', 'hail', '']) {
			if (field === 'volcanictopterrain' && weather === 'hail') continue;
			it(field + ' restores winds from ' + (weather || 'clear skies') + ' without restarting Tailwind', () => {
				const p = setup(field, 'Sky Fold');
				battle.makeChoices('move 1', 'move 1');
				const tailwind = p.side.sideConditions.tailwind;
				const turns = tailwind.duration;
				const before = p.boosts.spa;
				if (weather) assert(battle.field.setWeather(weather, p, Dex.moves.get(weather)));
				else battle.field.clearWeather();
				p.boosts.accuracy = -1;
				battle.actions.runMove('tailwind', p, 0);
				assert.equal(battle.field.weather, 'deltastream');
				assert.equal(battle.field.weatherState.duration, field === 'skyterrain' ? 8 : 6);
				assert.equal(p.side.sideConditions.tailwind, tailwind);
				assert.equal(tailwind.duration, turns);
				assert.equal(p.boosts.spa, before);
				assert.equal(p.boosts.accuracy, -1);
				assert.equal(battle.log.filter(line => line.startsWith('|-sidestart|') && line.includes('Tailwind')).length, 1);
				assert(!battle.log.some(line => line.startsWith('|-fail|')));
				battle.fieldEvent('Residual');
				assert.equal(tailwind.duration, turns - 1);
			});
		}
	}

	it('lets the original Tailwind expire on the recast turn and leaves the weather running', () => {
		const p = setup('mountainterrain', 'Storm Drain', 'Cacturne');
		battle.makeChoices('move 1', 'move 1');
		assert.equal(p.boosts.atk, 2);
		p.side.sideConditions.tailwind.duration = 1;
		battle.field.setWeather('sunnyday', p, Dex.moves.get('sunnyday'));
		battle.makeChoices('move 1', 'move 1');
		assert(!p.side.sideConditions.tailwind);
		assert.equal(battle.field.weatherState.duration, 5);
		assert.equal(p.boosts.atk, 3);
	});

	it('does not refresh existing Strong Winds or let other Tailwind sources restore weather', () => {
		const p = setup('mountainterrain', 'Wind Rider');
		battle.makeChoices('move 1', 'move 1');
		battle.makeChoices('move 1', 'move 1');
		assert.equal(battle.field.weatherState.duration, 4);
		assert.equal(p.side.sideConditions.tailwind.duration, 4);
		assert(battle.log.some(line => line.startsWith('|-fail|')));
		battle.field.clearWeather();
		assert(!p.side.addSideCondition('tailwind', p, Dex.abilities.get('slipstream')));
		assert(!battle.field.weather);
	});

	for (const weather of ['primordialsea', 'desolateland']) {
		it('leaves ' + weather + ' intact', () => {
			const p = setup('mountainterrain', 'No Ability');
			battle.actions.runMove('tailwind', p, 0);
			assert(battle.field.setWeather(weather, p, Dex.abilities.get(weather)));
			battle.actions.runMove('tailwind', p, 0);
			assert.equal(battle.field.weather, weather);
		});
	}

	it('keeps normal failure behavior on unrelated fields', () => {
		const p = setup('rockyterrain', 'Wind Power');
		battle.makeChoices('move 1', 'move 1');
		battle.makeChoices('move 1', 'move 1');
		assert(!battle.field.weather);
		assert.equal(p.side.sideConditions.tailwind.duration, 2);
		assert.equal(p.boosts.spa, 1);
		assert(battle.log.some(line => line.startsWith('|-fail|')));
	});
});
