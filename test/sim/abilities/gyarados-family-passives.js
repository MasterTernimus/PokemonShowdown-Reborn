'use strict';
const assert = require('assert').strict;
const common = require('../../common');
let battle;

function setup(species, moves, bench = true) {
	const ally = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	const lead = { species, ability: 'No Ability', item: 'Gyaradosite', moves };
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [bench ? [lead, ally] : [lead], [ally]]);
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
		const use = move => battle.actions.useMove(move, p, { target: foe });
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

describe('Stormcall and Shipwreck', () => {
	afterEach(() => battle?.destroy());
	function start(foeItem = 'Leftovers') {
		const lead = { species: 'Gyarados', ability: 'Moxie', item: 'Gyaradosite',
			moves: ['dragondance', 'waterfall', 'crunch', 'splash'] };
		const bench = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' },
			[[lead, bench], [{ ...bench, species: 'Lucario', item: foeItem }, { ...bench, item: 'Leftovers' }]]);
		battle.makeChoices('team 12', 'team 12');
		for (const foe of battle.p2.pokemon) foe.hp = foe.maxhp = foe.baseMaxhp = 8000;
		return battle.p1.active[0];
	}
	it('sets five turns of team Mist even in Magic Room, with normal Dragon Dance boosts', () => {
		const p = start();
		battle.field.addPseudoWeather('magicroom', p);
		battle.makeChoices('move dragondance', 'move splash');
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.spe, 1);
		assert.equal(p.side.sideConditions.mist.duration, 4);
		assert(battle.log.some(l => l.includes('|Mist|[turns] 5')));
		battle.makeChoices('move dragondance', 'move splash');
		assert.equal(p.side.sideConditions.mist.duration, 3);
		battle.makeChoices('switch 2', 'move splash');
		const ally = battle.p1.active[0];
		battle.boost({ def: -1 }, ally, battle.p2.active[0], battle.dex.moves.get('leer'));
		assert.equal(ally.boosts.def, 0);
		battle.makeChoices('move splash', 'move splash');
		battle.makeChoices('move splash', 'move splash');
		assert(!ally.side.sideConditions.mist);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('move dragondance', 'move splash');
		assert.equal(p.side.sideConditions.mist.duration, 4);
	});
	it('does not trigger on a failed Dragon Dance', () => {
		const p = start();
		p.setBoost({ atk: 6, spe: 6 });
		battle.makeChoices('move dragondance', 'move splash');
		assert(!p.side.sideConditions.mist);
		p.setBoost({ atk: 0 });
		battle.makeChoices('move dragondance', 'move splash');
		assert(p.side.sideConditions.mist);
	});
	for (const [first, second] of [['waterfall', 'crunch'], ['crunch', 'waterfall']]) {
		it('disarms once per entry with ' + first + ' then ' + second + ', tracking each foe separately', () => {
			const p = start();
			const [a, b] = battle.p2.pokemon;
			battle.makeChoices('move ' + first + ' mega', 'move splash');
			assert.equal(a.item, 'leftovers');
			battle.makeChoices('move ' + second, 'switch 2');
			assert.equal(b.item, 'leftovers');
			battle.makeChoices('move ' + second, 'switch 2');
			assert.equal(a.item, '');
			battle.makeChoices('move ' + first, 'switch 2');
			assert.equal(b.item, 'leftovers');
			battle.makeChoices('switch 2', 'move splash');
			battle.makeChoices('switch 2', 'move splash');
			battle.makeChoices('move ' + first, 'move splash');
			assert.equal(b.item, 'leftovers');
			battle.makeChoices('move ' + second, 'move splash');
			assert.equal(b.item, '');
			assert.equal(battle.log.filter(l => l.includes('|-enditem|') && l.includes('Shipwreck')).length, 2);
			assert.equal(p.species.id, 'gyaradosmega');
		});
	}
	it('requires direct damage and clears an unfinished combo when Mega Gyarados switches', () => {
		const p = start();
		assert(battle.actions.runMegaEvo(p));
		const foe = battle.p2.active[0];
		foe.addVolatile('protect');
		battle.actions.useMove('waterfall', p, { target: foe });
		foe.removeVolatile('protect');
		battle.makeChoices('move crunch', 'move splash');
		assert.equal(foe.item, 'leftovers');
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('move waterfall', 'move splash');
		assert.equal(foe.item, 'leftovers');
		battle.makeChoices('move crunch', 'move splash');
		assert.equal(foe.item, '');
	});
	it('preserves a matching Mega Stone and can still disarm another foe', () => {
		start('Lucarionite');
		battle.makeChoices('move waterfall mega', 'move splash');
		battle.makeChoices('move crunch', 'move splash');
		assert.equal(battle.p2.active[0].item, 'lucarionite');
		battle.makeChoices('move crunch', 'switch 2');
		battle.makeChoices('move waterfall', 'move splash');
		assert.equal(battle.p2.active[0].item, '');
	});
});
