'use strict';
const assert = require('assert').strict;
const common = require('../../common');
let battle;

function setup(species, moves, bench = true) {
	const ally = {species: 'Mew', ability: 'No Ability', moves: ['splash']};
	const lead = {species, ability: 'No Ability', item: 'Gyaradosite', moves};
	battle = common.createBattle({formatid: 'gen9nofieldsinglesgame'}, [bench ? [lead, ally] : [lead], [ally]]);
	battle.makeChoices(bench ? 'team 12' : 'team 1', 'team 1');
	return battle.p1.active[0];
}

describe('Magikarp and Aevian Gyarados passives', () => {
	afterEach(() => battle?.destroy());

	it('pivots with Splash and can use it again after switching back in', () => {
		const karp = setup('Magikarp', ['splash']);
		for (let entry = 0; entry < 2; entry++) {
			battle.makeChoices('move splash', 'move splash');
			assert.equal(battle.requestState, 'switch');
			battle.makeChoices('switch 2', '');
			assert.equal(battle.p1.active[0].species.id, 'mew');
			battle.makeChoices('switch 2', 'move splash');
			assert.equal(battle.p1.active[0], karp);
		}
	});

	it('requires an available teammate and a successful, legal Splash', () => {
		const karp = setup('Magikarp', ['splash'], false);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(karp.m.leapOfFaithEntry, undefined);
		assert.equal(battle.requestState, 'move');
	});

	it('does not pivot through trapping or Gravity', () => {
		const karp = setup('Magikarp', ['splash']);
		karp.trapped = true;
		battle.actions.useMove('splash', karp);
		assert(!karp.switchFlag);
		karp.trapped = false;
		battle.field.addPseudoWeather('gravity', karp);
		battle.actions.useMove('splash', karp);
		assert(!karp.switchFlag);
		assert.equal(karp.m.leapOfFaithEntry, undefined);
	});

	it('removes one hazard type per entry, preferring rocks and preserving unused activations', () => {
		const p = setup('Gyarados-Aevian', ['ember', 'tackle']);
		const foe = battle.p2.active[0];
		const use = move => battle.actions.useMove(move, p, {target: foe});
		use('ember');
		for (const hazard of ['spikes', 'spikes', 'stealthrock']) p.side.addSideCondition(hazard, foe);
		use('tackle');
		assert(p.side.sideConditions.stealthrock);
		foe.addVolatile('protect');
		use('ember');
		assert(p.side.sideConditions.stealthrock);
		foe.removeVolatile('protect');
		use('ember');
		assert(!p.side.sideConditions.stealthrock);
		use('ember');
		assert.equal(p.side.sideConditions.spikes.layers, 2);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		use('ember');
		assert(!p.side.sideConditions.spikes);
	});

	it('does not spend Afterglow at full HP and cannot heal on the bench', () => {
		const p = setup('Gyarados-Aevian', ['splash']);
		assert(battle.actions.runMegaEvo(p));
		battle.field.clearWeather();
		assert.equal(p.m.afterglowEntry, undefined);
		battle.field.setWeather('sunnyday', p);
		battle.makeChoices('switch 2', 'move splash');
		p.hp = 50;
		battle.field.clearWeather();
		assert.equal(p.hp, 50);
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(battle.field.weather, 'sunnyday');
		battle.field.clearWeather();
		assert.equal(p.hp, 50 + Math.floor(p.baseMaxhp / 6));
	});

	for (const end of ['expiry', 'replacement']) {
		it('heals once on sunlight ' + end + ' after Mega Evolution', () => {
			const p = setup('Gyarados-Aevian', ['splash']);
			assert(battle.actions.runMegaEvo(p));
			assert.equal(p.species.id, 'gyaradosaevianmega');
			assert.equal(battle.field.weather, 'sunnyday');
			p.hp = 50;
			battle.eachEvent('WeatherChange');
			assert.equal(p.hp, 50);
			if (end === 'expiry') {
				battle.field.weatherState.duration = 1;
				battle.makeChoices('move splash', 'move splash');
			} else {
				battle.field.setWeather('raindance', p);
			}
			assert.equal(p.hp, 50 + Math.round(p.baseMaxhp / 6));
			const hp = p.hp;
			battle.field.setWeather('sunnyday', p);
			battle.field.clearWeather();
			assert.equal(p.hp, hp);
		});
	}
});
