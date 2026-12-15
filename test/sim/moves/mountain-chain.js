'use strict';

const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { mountainDestination } = require('../../../dist/data/terrains');

const mountain = 'mountainterrain', snowy = 'snowymountainterrain', summit = 'volcanictopterrain', sky = 'skyterrain';
describe('Mountain chain', () => {
	let battle, user, foe;
	function setup(field, move = 'splash', ability = 'No Ability', item = '', reply = 'splash', other = 'No Ability') {
		battle = common.createBattle({}, [
			[{ species: 'Mew', moves: move === 'mountaingale' ? [move, 'blizzard'] : [move], ability, item }],
			[{ species: 'Mew', moves: [reply], ability: other }],
		]);
		user = battle.p1.active[0];
		foe = battle.p2.active[0];
		battle.field.startTerrain(field);
	}
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const method of ['setWeather', 'changeWeather']) {
		for (const alias of ['snow', 'snowscape']) {
			it(method + ' treats ' + alias + ' as damaging Hail', () => {
				setup(mountain);
				battle.field.setWeather('raindance', user);
				battle.field[method](alias, user);
				assert.equal(battle.field.weather, 'hail');
				user.setType('Ice');
				const before = foe.hp;
				battle.makeChoices('move 1', 'move 1');
				assert.equal(before - foe.hp, Math.floor(foe.baseMaxhp / 16));
				assert.equal(user.hp, user.maxhp);
			});
		}
	}
	for (const [field, turns] of [[mountain, 5], [snowy, 8], [sky, 8]]) {
		it('Snowscape starts damaging hail on ' + field + ' and preserves the field', () => {
			setup(field, 'snowscape');
			const before = foe.hp;
			battle.makeChoices('move 1', 'move 1');
			assert.equal(battle.field.terrain, field);
			assert.equal(battle.field.weather, 'hail');
			assert.equal(battle.field.weatherState.duration, turns - 1);
			assert.equal(before - foe.hp, Math.floor(foe.baseMaxhp / 16));
		});
	}
	function power(id) {
		const m = Dex.getActiveMove(id);
		battle.runEvent('ModifyType', user, foe, m, m);
		return battle.runEvent('BasePower', user, foe, m, 100);
	}
	it('uses exactly the Mountain freezing move pool to cool Volcanic Top', () => {
		const routes = (from, to) => Dex.moves.all().filter(m => mountainDestination(m.id, from) === to).map(m => m.id);
		assert.deepEqual(routes(summit, mountain), routes(mountain, snowy));
	});
	for (const move of ['blizzard', 'glaciate', 'mountaingale', 'subzeroslammer']) {
		it(move + ' cools the summit by one permanent step before Mountain can freeze', () => {
			const z = move === 'subzeroslammer';
			setup(summit, z ? 'blizzard' : move, 'No Guard', z ? 'iciumz' : '');
			battle.makeChoices(z ? 'move 1 zmove' : 'move 1', 'move 1');
			assert.equal(battle.field.terrain, mountain);
			assert.equal(battle.field.terrainState.duration, undefined);
			assert.equal(battle.log.filter(line => line.includes('The field cooled off!')).length, 1);
			// After spending Icium Z, the same slot uses ordinary Blizzard.
			battle.makeChoices('move 1', 'move 1');
			assert.equal(battle.field.terrain, snowy);
			assert.equal(battle.field.terrainState.duration, undefined);
		});
	}
	for (const [field, move, destination] of [
		[snowy, 'eruption', summit], [snowy, 'magmadrift', summit], [snowy, 'lavaplume', mountain],
		[snowy, 'burningjealousy', mountain], [snowy, 'ragingfury', mountain],
		[sky, 'gravity', mountain], [sky, 'ingrain', mountain], [sky, 'thousandarrows', mountain],
		[sky, 'smackdown', mountain], [sky, 'gravapple', mountain],
		['infernaleclipseterrain', 'judgment', summit], ['infernaleclipseterrain', 'originpulse', summit],
		['volcanicterrain', 'mountaingale', 'caveterrain'],
	]) {
		it(field + ' shifts to ' + destination + ' via ' + move, () => {
			setup(field, move);
			battle.makeChoices();
			assert.equal(battle.field.terrain, destination);
			if (destination !== 'caveterrain') assert(!battle.field.terrainState.duration);
			assert(!battle.log.some(line => line.includes('going to erupt')));
		});
	}
	for (const move of ['heavyslam', 'anchorshot', 'thousandwaves', 'defog']) {
		it(move + ' brings Sky Field down in one successful use', () => {
			setup(sky, move);
			if (move !== 'defog') assert.equal(power(move), 130);
			battle.makeChoices();
			assert.equal(battle.field.terrain, mountain);
			assert(!battle.field.terrainState.duration);
		});
		it(move + ' cannot bring Sky Field down through Protect', () => {
			setup(sky, move, undefined, '', 'protect');
			battle.makeChoices();
			assert.equal(battle.field.terrain, sky);
		});
	}
	it('shares Whirlwind progress with a shielded Rock Tomb and boosts the finishing blow', () => {
		battle = common.createBattle({}, [
			[{ species: 'Mew', ability: 'No Ability', moves: ['whirlwind', 'rocktomb'] }],
			[{ species: 'Mew', moves: ['splash'] }, { species: 'Mewtwo', moves: ['splash'] }],
		]);
		battle.field.startTerrain(sky);
		user = battle.p1.active[0];
		foe = battle.p2.active[0];
		assert.equal(power('rocktomb'), 100);
		battle.makeChoices('move 1', 'move 1');
		assert.equal(battle.field.terrain, sky);
		assert.equal(battle.field.terrainState.terrainChanges.get('skyDescent'), 1);
		assert(battle.log.some(line => line.includes('[skygrounding] 1')));
		assert.notEqual(battle.p2.active[0], foe);
		foe = battle.p2.active[0];
		assert.equal(power('rocktomb'), 130);
		user.setAbility('No Guard');
		battle.makeChoices('move 2', 'move 1');
		assert.equal(battle.field.terrain, mountain);
		battle.field.changeTerrain(sky, user);
		assert.equal(power('rocktomb'), 100);
	});
	it('does not ground Sky when Thousand Waves hits an immune foe', () => {
		setup(sky, 'thousandwaves', undefined, '', 'splash', 'Levitate');
		battle.makeChoices();
		assert.equal(battle.field.terrain, sky);
	});
	it('counts Rock Tomb from both sides', () => {
		setup(sky, 'rocktomb', 'No Guard', '', 'rocktomb');
		battle.makeChoices();
		assert.equal(battle.field.terrain, mountain);
	});
	for (const id of ['rocktomb', 'whirlwind']) {
		it('does not award a point for a failed ' + id, () => {
			setup(sky, id, undefined, '', 'protect');
			battle.makeChoices();
			assert(!battle.field.terrainState.terrainChanges.get('skyDescent'));
		});
	}
	it('requires consecutive sand turns and keeps sand separate from move progress', () => {
		setup(sky, 'splash');
		const sand = () => battle.field.setWeather('sandstorm', user, Dex.moves.get('sandstorm'));
		sand();
		battle.makeChoices();
		assert.equal(battle.field.terrainState.terrainChanges.get('skySand'), 1);
		assert.equal(power('rocktomb'), 100);
		battle.field.clearWeather();
		battle.makeChoices();
		sand();
		battle.makeChoices();
		assert.equal(battle.field.terrain, sky);
		battle.field.weatherState.duration = 1;
		battle.makeChoices();
		assert.equal(battle.field.terrain, mountain);
	});
	it('respects field locks on Sky', () => {
		setup(sky, 'anchorshot', 'No Ability', '', 'splash', 'Neutralization');
		assert.equal(power('anchorshot'), 100);
		battle.makeChoices();
		assert.equal(battle.field.terrain, sky);
	});
	for (const field of [mountain, snowy, summit, sky]) {
		it('separates the two wind checks on ' + field, () => {
			setup(field);
			const hit = (id, category) => {
				const move = Dex.getActiveMove(id);
				move.category = category;
				return battle.runEvent('BasePower', user, foe, move, 400);
			};
			const baseline = field === sky ? 900 : 600;
			assert.equal(hit('airstreamassault', 'Physical'), baseline);
			battle.field.setWeather('deltastream', user, Dex.moves.get('tailwind'));
			assert.equal(hit('airstreamassault', 'Physical'), baseline * 1.5);
			assert.equal(hit('airstreamassault', 'Special'), baseline * 2.25);
			assert.equal(hit('razorwind', 'Special'), 1350);
			assert.equal(hit('razorwind', 'Physical'), 900);
			assert.equal(hit('wingattack', 'Physical'), 600);
			assert.equal(hit('airslash', 'Special'), 900);
			assert.equal(hit('heavenlywing', 'Special'), 1350);
		});
	}
	it('counts a protected Mountain Gale like Blizzard in Dragon’s Den', () => {
		setup('dragonsdenterrain', 'mountaingale', undefined, '', 'protect');
		battle.makeChoices();
		assert.equal(battle.field.terrain, 'dragonsdenterrain');
		battle.actions.runMove('blizzard', user, 1);
		assert.equal(battle.field.terrain, 'volcanicterrain');
	});
	for (const move of ['surf', 'muddywater', 'waterpledge', 'waterspout', 'hydropump', 'sparklingaria', 'watersport']) {
		it(move + ' makes steam and never cools the summit even into Protect', () => {
			setup(summit, move, undefined, '', 'protect');
			battle.makeChoices();
			assert.equal(battle.field.terrain, summit);
			assert.equal(user.boosts.accuracy, -1);
			assert.equal(foe.boosts.accuracy, -1);
		});
	}
	it('turns Oceanic Operetta into steam without creating a temporary water field', () => {
		battle = common.createBattle({}, [
			[{ species: 'Primarina', ability: 'Torrent', moves: ['sparklingaria'], item: 'primariumz' }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]);
		battle.field.startTerrain(summit);
		battle.makeChoices('move 1 zmove', 'move 1');
		assert.equal(battle.field.terrain, summit);
		assert.equal(battle.p1.active[0].boosts.accuracy, -1);
		assert.equal(battle.p2.active[0].boosts.accuracy, -1);
	});
	for (const [field, move, item, destination] of [
		[summit, 'icebeam', 'iciumz', mountain], [summit, 'surf', 'wateriumz', summit],
		[snowy, 'flamethrower', 'firiumz', mountain],
	]) {
		it('resolves the natural transition before ' + item + ' defaults', () => {
			setup(field, move, undefined, item);
			battle.makeChoices('move 1 zmove', 'move 1');
			assert.equal(battle.field.terrain, destination);
			if (field === destination) assert.equal(user.boosts.accuracy, -1);
			else assert(!battle.field.terrainState.duration);
		});
	}
	for (const field of [snowy, summit, sky]) {
		it(field + ' sets Tailwind and the right wind stat boosts', () => {
			setup(field, 'tailwind', 'Wind Power', '', 'splash', 'Wind Rider');
			battle.makeChoices();
			assert.equal(battle.field.weatherState.duration, field === sky ? 7 : 5);
			assert.equal(user.side.sideConditions.tailwind.duration, battle.field.weatherState.duration);
			assert.equal(user.boosts.spa, field === sky ? 1 : 2);
			assert.equal(foe.boosts.atk, field === sky ? 0 : 1);
			assert.equal(user.boosts.atk + foe.boosts.spa, 0);
			assert(!user.volatiles.charge);
		});
	}
	it('stacks Ice and named wind power and preserves the Sky Field wind bonus', () => {
		setup(snowy);
		assert.equal(power('icywind'), 300);
		assert.equal(power('scald'), 50);
		battle.field.setWeather('deltastream', user, Dex.moves.get('tailwind'));
		assert.equal(power('icywind'), 450);
		battle.field.changeTerrain(summit);
		assert.equal(power('surf'), 45);
		assert.equal(power('scald'), 150);
		assert.equal(power('mountaingale'), 65);
		assert.equal(power('heatwave'), 270);
		battle.field.changeTerrain(sky);
		assert.equal(power('heatwave'), 150);
		assert.equal(power('gravapple'), 195);
	});
	for (const weather of ['hail', 'snowscape']) {
		it(weather + ' gives one Defense boost, additive Ice Body healing and melts at the summit', () => {
			setup(snowy, weather, 'Ice Body');
			user.setType('Ice');
			const def = user.getStat('def');
			user.hp = 100;
			battle.makeChoices();
			assert.equal(user.getStat('def'), Math.floor(def * 1.5));
			assert.equal(user.hp, 100 + 2 * Math.floor(user.maxhp / 16));
			assert.equal(battle.field.weatherState.duration, 7);
			battle.field.changeTerrain(summit);
			assert(!battle.field.weather);
			assert(!battle.field.setWeather(weather, user, Dex.moves.get(weather)));
		});
	}
	it('does not melt Snowy Mountain in sustained sun', () => {
		setup(snowy);
		battle.field.setWeather('sunnyday', user, Dex.moves.get('sunnyday'));
		for (let turn = 0; turn < 8; turn++) battle.makeChoices();
		assert.equal(battle.field.terrain, snowy);
	});
	it('combines eruption triggers, clears hazards and respects immunity', () => {
		setup(summit, 'bulldoze', 'Flash Fire', '', 'earthpower');
		foe.side.addSideCondition('spikes', user, Dex.moves.get('spikes'));
		user.side.addSideCondition('stealthrock', foe, Dex.moves.get('stealthrock'));
		battle.makeChoices();
		assert.equal(battle.log.filter(line => line.includes('going to erupt')).length, 1);
		assert.equal(battle.log.filter(line => line.includes('hurt by the eruption')).length, 1);
		assert(user.volatiles.flashfire);
		assert(!foe.side.sideConditions.spikes && !user.side.sideConditions.stealthrock);
	});
	for (const reply of ['tackle', 'watergun', 'splash']) {
		it('primes a one-turn Telluric Seed trap against ' + reply, () => {
			setup(summit, 'splash', undefined, 'telluricseed', reply);
			assert.equal(user.boosts.def, 1);
			assert(!user.item);
			battle.makeChoices();
			assert.equal(foe.hp < foe.maxhp, reply === 'tackle');
			assert(!user.volatiles.summittrap);
		});
	}
	for (const move of ['spikes', 'stickyweb', 'toxicspikes', 'dig', 'earthquake', 'bulldoze', 'magnitude', 'rototiller']) {
		it('rejects ' + move + ' on Sky Field', () => {
			setup(sky, move);
			battle.makeChoices();
			assert(battle.log.some(line => line.includes('no solid ground')));
			assert.equal(foe.hp, foe.maxhp);
			assert(!foe.side.sideConditions[move] && !user.volatiles.twoturnmove);
		});
	}
	it('grants Sky Field entry boosts and blocks weather under Cloud Nine', () => {
		setup(sky, 'raindance', 'Levitate', 'elementalseed', 'splash', 'Cloud Nine');
		assert.deepEqual([user.boosts.def, user.boosts.spd, user.boosts.spe], [1, 1, 1]);
		battle.makeChoices();
		assert(!battle.field.weather);
	});
	it('uses Flying weakness with Long Reach while retaining secondary typing', () => {
		setup(sky, 'earthpower', 'Long Reach');
		foe.setType(['Flying', 'Electric']);
		battle.makeChoices();
		assert(battle.log.some(line => line.startsWith('|-supereffective|')));
	});
});
