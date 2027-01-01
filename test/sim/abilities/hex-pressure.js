'use strict';

const assert = require('assert').strict;
const common = require('../../common');

describe('Mega Delphox Hex Pressure', () => {
	let battle;
	afterEach(() => battle?.destroy());

	function start(doubles = false) {
		const spare = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle', 'protect'] };
		const fox = { species: 'Delphox', item: 'Delphoxite', moves: ['mysticalfire', 'heatwave', 'psychic', 'splash'] };
		battle = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' },
			[[fox, spare], [spare, spare]]);
		battle.makeChoices('team 12', 'team 12');
		const user = battle.p1.active[0];
		assert(battle.actions.runMegaEvo(user));
		battle.randomizer = n => n;
		battle.randomChance = (n, d) => n >= d || (n === 90 && d === 100);
		for (const p of battle.getAllActive()) p.hp = p.baseMaxhp = p.maxhp = 8192;
		user.hp = 4096;
		return user;
	}

	it('uses Spite, then Disable, then two ticks of Witchfire without changing its stats or boosting damage', () => {
		const user = start();
		const foe = battle.p2.active[0];
		battle.makeChoices('move splash', 'move splash');
		const initial = foe.hp;
		const pp = foe.getMoveData('splash').pp;
		battle.makeChoices('move mysticalfire', 'move tackle');
		const normal = initial - foe.hp;
		assert.equal(foe.getMoveData('splash').pp, pp - 4);
		assert(user.volatiles.hexpressure12);
		assert.equal(user.boosts.spa, 0);
		battle.makeChoices('move mysticalfire', 'move splash');
		assert.equal(foe.volatiles.disable.move, 'tackle');
		assert(user.volatiles.hexpressure22);
		assert.equal(user.boosts.spe, 0);
		assert.equal(user.boosts.atk, 0);
		const hp = foe.hp;
		const before = foe.boosts.atk + foe.boosts.spa;
		battle.makeChoices('move mysticalfire', 'move splash');
		assert.equal(foe.boosts.atk + foe.boosts.spa, before - 1);
		assert.equal(hp - foe.hp, normal + 1024);
		assert.equal(user.m.delphoxHexPressure, 0);
		assert(foe.volatiles.witchfire);
		const remaining = foe.hp;
		battle.makeChoices('move splash', 'move splash');
		assert.equal(foe.hp, remaining - 1024);
		assert(!foe.volatiles.witchfire);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(foe.hp, remaining - 1024);
	});

	it('banks through switching and Protect, clears Witchfire on switch, and never modifies independent boosts', () => {
		const user = start();
		const foe = battle.p2.active[0];
		foe.setStatus('brn');
		user.setBoost({ spa: 2, atk: 3 });
		battle.makeChoices('move mysticalfire', 'move splash');
		assert.equal(user.m.delphoxHexPressure, 1);
		assert.equal(user.boosts.atk, 3);
		assert.equal(user.boosts.spa, 2);
		battle.makeChoices('move heatwave', 'move tackle');
		battle.makeChoices('switch 2', 'move tackle');
		battle.makeChoices('switch 2', 'move tackle');
		assert(user.volatiles.hexpressure22);
		user.setBoost({ spa: 1, spe: 1 });
		battle.makeChoices('move psychic', 'move protect');
		assert(!foe.volatiles.witchfire);
		assert(user.volatiles.hexpressure22);
		battle.makeChoices('move psychic', 'move tackle');
		assert(foe.volatiles.witchfire);
		assert.equal(user.boosts.spa, 1);
		assert.equal(user.boosts.spe, 1);
		assert.equal(user.m.delphoxHexPressure, 0);
		const hp = foe.hp;
		battle.makeChoices('move splash', 'switch 2');
		assert(!foe.volatiles.witchfire);
		assert.equal(foe.hp, hp);
	});

	it('counts both afflicted foes, curses both and heals only once on a spread release', () => {
		const user = start(true);
		for (const foe of battle.p2.active) foe.setStatus('brn');
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		battle.makeChoices('move heatwave, move splash', 'move tackle 2, move tackle 2');
		assert.equal(user.m.delphoxHexPressure, 2);
		assert.equal(user.boosts.spa, 0);
		assert.equal(user.boosts.spe, 0);
		assert.equal(user.hp, 5120);
		assert.equal(battle.p2.active.filter(p => p.volatiles.disable).length, 1);
		assert(battle.log.some(line => line.includes('move: Spite')));
		battle.makeChoices('move heatwave, move splash', 'move tackle 2, move tackle 2');
		assert.equal(user.m.delphoxHexPressure, 0);
		assert(battle.p2.active.every(p => p.volatiles.witchfire));
		assert(!battle.p1.active.some(p => p.volatiles.witchfire));
		assert.equal(user.hp, 6144);
	});
});
