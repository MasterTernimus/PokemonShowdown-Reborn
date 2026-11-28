'use strict';

const assert = require('./../../assert');
const common = require('./../../common');

let battle;

describe('Wandering Spirit', () => {
	afterEach(() => battle.destroy());

	it(`should exchange abilities with an attacker that makes contact`, () => {
		battle = common.createBattle([[
			{ species: 'Decidueye', ability: 'overgrow', moves: ['shadowsneak'] },
		], [
			{ species: 'Runerigus', ability: 'wanderingspirit', moves: ['sleeptalk'] },
		]]);
		battle.makeChoices();
		assert(battle.p1.active[0].hasAbility('wanderingspirit'));
		assert(battle.p2.active[0].hasAbility('overgrow'));
		assert.equal(battle.p1.active[0].boosts.spe, -1);
		battle.p2.active[0].setAbility('wanderingspirit');
		battle.p1.active[0].setAbility('overgrow');
		battle.makeChoices();
		assert.equal(battle.p1.active[0].boosts.spe, -1);
	});

	common.itGen(8, `still swaps contact abilities after unavailable ordinary Dynamax is rejected`, () => {
		battle = common.gen(8).createBattle([[
			{ species: 'Decidueye', ability: 'overgrow', moves: ['shadowsneak'] },
		], [
			{ species: 'Runerigus', ability: 'wanderingspirit', moves: ['bodypress'] },
		]]);
		assert.cantMove(() => battle.choose('p2', 'move bodypress dynamax'));
		battle.makeChoices('auto', 'move bodypress');
		assert(battle.p1.active[0].hasAbility('wanderingspirit'));
		assert(battle.p2.active[0].hasAbility('overgrow'));
	});

	it(`should not swap with Wonder Guard`, () => {
		battle = common.createBattle([[
			{ species: 'Shedinja', ability: 'wonderguard', moves: ['shadowsneak'] },
		], [
			{ species: 'Runerigus', ability: 'wanderingspirit', moves: ['sleeptalk'] },
		]]);
		battle.makeChoices();
		assert.equal(battle.p1.active[0].boosts.spe, 0);
		assert(battle.p1.active[0].hasAbility('wonderguard'));
		assert(battle.p2.active[0].hasAbility('wanderingspirit'));
	});
});
