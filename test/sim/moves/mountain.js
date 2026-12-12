'use strict';

const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Mountain field', () => {
	let battle, user, foe;
	function setup(moves = ['splash'], ability = 'No Ability', item = '', opponent = 'No Ability') {
		battle = common.createBattle({}, [
			[{ species: 'Mew', moves, ability, item }],
			[{ species: 'Mew', moves: ['splash'], ability: opponent }],
		]);
		user = battle.p1.active[0];
		foe = battle.p2.active[0];
		battle.field.startTerrain('mountainterrain');
	}
	afterEach(() => battle.destroy());
	function power(id, base = 100) {
		const m = Dex.getActiveMove(id);
		battle.runEvent('ModifyType', user, foe, m, m);
		return battle.runEvent('BasePower', user, foe, m, base);
	}
	function message(text) {
		return battle.log.filter(line => line === '|-message|' + text).length;
	}
	it('opens field 27, consumes Telluric Seed and applies both stat changes', () => {
		setup(['splash'], 'No Ability', 'telluricseed');
		assert.equal(Dex.terrains.get('mountainterrain').num, 27);
		assert.equal(message('Adieu to disappointment and spleen; What are men to rocks and mountains?'), 1);
		assert.equal(user.item, '');
		assert.equal(user.boosts.atk, 2);
		assert.equal(user.boosts.accuracy, -1);
	});
	it('stacks named, type and eligible transition bonuses', () => {
		setup();
		for (const id of ['vitalthrow', 'circlethrow', 'stormthrow', 'ominouswind', 'icywind', 'silverwind',
			'twister', 'razorwind', 'fairywind', 'thunder', 'avalanche', 'hypervoice', 'rockslide', 'wingattack']) {
			assert.equal(power(id), id === 'razorwind' ? 225 : 150, id);
		}
		assert.equal(power('gust'), 225);
		assert.equal(power('tackle'), 100);
		assert.equal(message('Mew was thrown partway down the mountain!'), 3);
		assert.equal(message('Yodelayheehoo~'), 1);
		assert.equal(message('The mountain winds strengthened the attack!'), 7);
		assert.equal(message('The mountain strengthened the attack!'), 3);
		assert.equal(message('The open air strengthened the attack!'), 3);
	});
	it('stacks named and special Flying bonuses while excluding Razor Wind from the named list', () => {
		setup();
		const ids = ['silverwind', 'twister', 'heatwave', 'hurricane', 'aeroblast', 'aircutter', 'gust',
			'ominouswind', 'blizzard', 'icywind', 'razorwind', 'fairywind', 'petalblizzard', 'springtidestorm',
			'bleakwindstorm', 'wildboltstorm', 'sandsearstorm', 'etherealtempest', 'airslash', 'heavenlywing', 'airstreamassault'];
		const normal = ids.map(id => power(id, 400));
		battle.field.setWeather('deltastream', user, Dex.moves.get('tailwind'));
		const twice = ['hurricane', 'aeroblast', 'aircutter', 'gust', 'bleakwindstorm', 'etherealtempest', 'heavenlywing', 'airstreamassault'];
		for (const [index, id] of ids.entries()) {
			assert.equal(power(id, 400), normal[index] * (twice.includes(id) ? 2.25 : 1.5), id);
		}
		assert.equal(message('The windy weather strengthened the attack!'), ids.length - twice.length);
		assert.equal(message('The windy weather strengthened the attack twice!'), twice.length);
		assert.equal(power('wingattack'), 150);
		foe.setType(['Flying', 'Fire']);
		assert.equal(foe.runEffectiveness(Dex.getActiveMove('rockslide')), 1);
	});
	for (const [ability, id, value] of [['Long Reach', 'tackle', 300], ['Long Reach', 'gust', 675], ['Aerilate', 'tackle', 450]]) {
		it('checks ' + ability + ' on ' + id, () => {
			setup([id], ability);
			assert.equal(power(id, 200), value);
		});
	}
	it('applies Rocky Payload once to physical and special Rock attacks', () => {
		setup(['splash'], 'Rocky Payload');
		for (const [stat, id] of [['ModifyAtk', 'rockslide'], ['ModifySpA', 'powergem']]) {
			assert.equal(battle.runEvent(stat, user, foe, Dex.getActiveMove(id), 100), 200);
			assert.equal(power(id), 150);
		}
	});
	it('halves incoming Rock damage once with Shelter', () => {
		setup();
		foe.addVolatile('shelter');
		assert.equal(battle.runEvent('ModifyDamage', user, foe, Dex.getActiveMove('rockslide'), 100), 50);
		assert(!foe.volatiles.shelter);
	});
	it('uses the correct type, power, accuracy, animation and secondary effects', () => {
		setup(['secretpower', 'naturepower'], 'Mimicry');
		assert.deepEqual(user.getTypes(), ['Rock']);
		battle.field.setWeather('sunnyday', user, Dex.moves.get('sunnyday'));
		for (const id of ['thunder', 'secretpower', 'vorpalblade', 'terrainpulse']) {
			const m = Dex.getActiveMove(id);
			m.onModifyMove?.call(battle, m, user, foe);
			if (id === 'thunder') assert.equal(m.accuracy, true);
			else if (id === 'terrainpulse') {
				m.onModifyType.call(battle, m, user);
				assert.equal(m.type, 'Rock');
				assert.equal(battle.runEvent('BasePower', user, foe, m, m.basePower, true), 150);
			} else {
				assert.deepEqual(m.secondaries, [{ chance: 30, volatileStatus: 'flinch' }]);
			}
		}
		battle.makeChoices('move 1', 'move 1');
		assert(battle.log.some(line => line.includes('[anim] Rock Blast')));
		battle.makeChoices('move 2', 'move 1');
		assert(battle.log.some(line => line.includes('|Rock Slide|')));
	});
	it('sets Rock with Camouflage', () => {
		setup(['camouflage']);
		battle.makeChoices();
		assert.deepEqual(user.getTypes(), ['Rock']);
	});
	it('gives Orichalcum Pulse eight turns of sunlight', () => {
		setup();
		user.setAbility('Orichalcum Pulse');
		assert.equal(battle.field.weatherState.duration, 8);
	});
	it('grants 8 turns of sun by move or ability', () => {
		setup(['sunnyday']);
		battle.makeChoices();
		assert.equal(battle.field.weatherState.duration, 7);
		battle.field.clearWeather();
		user.setAbility('Drought');
		assert.equal(battle.field.weatherState.duration, 8);
	});
	it('activates only the Tailwind side immediately in official Mountain doubles', () => {
		const team = ['Wind Rider', 'Wind Power'].map(ability => ({ species: 'Mew', ability, moves: ['tailwind', 'splash'] }));
		battle = common.createBattle({ formatid: 'gen9doublesmountain' }, [team, team]);
		if (!battle.p1.active[0]) battle.makeChoices('team 12', 'team 12');
		assert.equal(battle.field.terrain, 'mountainterrain');
		assert.equal(message('Adieu to disappointment and spleen; What are men to rocks and mountains?'), 1);
		battle.actions.runMove('tailwind', battle.p1.active[0], 0);
		assert.equal(battle.field.weatherState.duration, 6);
		assert.deepEqual(battle.getAllActive().map(p => [p.boosts.atk, p.boosts.spa]),
			[[1, 0], [0, 1], [0, 0], [0, 0]]);
		battle.fieldEvent('Residual');
		assert.deepEqual(battle.getAllActive().map(p => [p.boosts.atk, p.boosts.spa]),
			[[2, 0], [0, 2], [1, 0], [0, 1]]);
		assert.equal(message('The wind charged Mew with power!'), 3);
	});
	it('keeps Mountain, gives allied Wind Rider immediate Attack and ticks six times', () => {
		setup(['tailwind', 'splash'], 'Wind Rider', '', 'Wind Rider');
		battle.makeChoices('move 1', 'move 1');
		assert.equal(user.boosts.atk, 2);
		assert.equal(foe.boosts.atk, 1);
		assert.equal(user.side.sideConditions.tailwind.duration, 5);
		assert.equal(battle.field.weatherState.duration, 5);
		assert(!battle.log.some(line => line.includes('Persistent')));
		for (let i = 0; i < 5; i++) battle.makeChoices('move 2', 'move 1');
		assert.equal(foe.boosts.atk, 6);
		assert.equal(foe.boosts.spa, 0);
		assert.equal(battle.field.terrain, 'mountainterrain');
		assert(!user.side.sideConditions.tailwind);
		assert(!battle.field.weather);
	});
	it('raises Special Attack immediately without doubling the next Electric attack', () => {
		setup(['tailwind', 'thunderwave', 'thundershock'], 'Wind Power');
		battle.actions.runMove('tailwind', user, 0);
		assert(!user.volatiles.charge);
		assert.equal(user.boosts.spa, 1);
		assert.equal(message('The wind charged Mew with power!'), 1);
		battle.field.clearWeather();
		battle.actions.runMove('thunderwave', user, 1);
		assert.equal(power('thundershock'), 100);
		battle.actions.runMove('thundershock', user, 1);
		assert.equal(power('thundershock'), 100);
	});
	it('accumulates nonconsecutive hail and snow, including the final weather turn', () => {
		setup(['hail', 'snowscape', 'splash']);
		battle.makeChoices('move 1', 'move 1');
		battle.field.clearWeather();
		battle.makeChoices('move 3', 'move 1');
		assert.equal(battle.field.terrainState.hail, 1);
		battle.field.setWeather('snowscape', user);
		battle.field.weatherState.duration = 1;
		battle.makeChoices('move 3', 'move 1');
		assert.equal(battle.field.terrain, 'snowymountainterrain');
		assert.equal(battle.field.terrainState.duration, undefined);
		battle.field.changeTerrain('mountainterrain');
		assert(!battle.field.terrainState.hail);
	});
	for (const [dest, ids, text] of [
		['snowymountainterrain', ['blizzard', 'glaciate', 'subzeroslammer', 'mountaingale'], 'The mountain was covered in snow!'],
		['volcanictopterrain', ['lavaplume', 'magmadrift', 'eruption', 'infernooverdrive'], 'The mountain erupted!'],
		['skyterrain', ['fly', 'bounce'], 'The battle was taken to the skies!'],
	]) {
		for (const id of ids) it(id + ' grants 1.3x and makes a permanent shift to ' + dest, () => {
			const z = { subzeroslammer: ['icebeam', 'iciumz'], infernooverdrive: ['flamethrower', 'firiumz'] }[id];
			setup([z ? z[0] : id], 'No Ability', z?.[1]);
			assert.equal(power(id), ['fly', 'bounce', 'mountaingale', 'eruption'].includes(id) ? 195 : 130);
			battle.makeChoices(z ? 'move 1 zmove' : 'move 1', 'move 1');
			if (dest === 'skyterrain') {
				assert.equal(battle.field.terrain, 'mountainterrain');
				battle.makeChoices();
			}
			assert.equal(battle.field.terrain, dest);
			assert.equal(battle.field.terrainState.duration, undefined);
			assert.equal(message(text), 1);
			assert(battle.log.some(line => line.includes('|-fieldstart|' + battle.field.getTerrain().name + '|[turns] 0')));
		});
	}
	it('respects field locks for the bonus and transition', () => {
		setup(['eruption'], 'No Ability', '', 'Neutralization');
		assert.equal(power('eruption'), 150);
		battle.makeChoices();
		assert.equal(battle.field.terrain, 'mountainterrain');
	});
});
