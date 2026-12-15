'use strict';
const assert = require('assert').strict;
const common = require('../../common');

describe('Flower Garden progression', () => {
	let battle;
	afterEach(() => battle.destroy());
	function setup(stage, options = {}, foe = {}) {
		const base = { species: 'Mew', moves: ['splash'], ability: 'No Ability' };
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...base, ...options }], [{ ...base, ...foe }],
		]);
		battle.makeChoices('team 1', 'team 1');
		battle.field.startTerrain('flowergarden' + stage);
		return battle.p1.active[0];
	}
	for (const stage of [1, 2, 3, 4, 5]) {
		it('Nature Power calls the correct move at Stage ' + stage, () => {
			const user = setup(stage, { moves: ['naturepower'] });
			const state = battle.field.terrainState;
			battle.makeChoices();
			const boost = [2, 2, 3, 3, 0][stage - 1];
			assert.equal(user.boosts.atk, boost);
			assert.equal(user.boosts.spa, boost);
			const foe = battle.p2.active[0];
			assert.equal(foe.hp < foe.maxhp, stage === 5);
			assert.equal(battle.field.terrainState, state);
			assert.equal(battle.field.flowerGardenStage(), Math.min(stage + 1, 5));
		});
		it('Synthetic Seed consumes once and roots at Stage ' + stage, () => {
			const user = setup(stage, { item: 'Synthetic Seed' });
			assert.equal(user.item, '');
			assert.equal(user.boosts.spd, 1);
			assert(user.volatiles.ingrain);
			battle.makeChoices();
			assert.equal(battle.field.flowerGardenStage(), Math.min(stage + 1, 5));
		});
	}
	it('two seed holders each trigger once on the same field', () => {
		const seed = { item: 'Synthetic Seed' };
		setup(1, seed, seed);
		assert.equal(battle.field.flowerGardenStage(), 3);
		for (const p of battle.getAllActive()) {
			assert.equal(p.boosts.spd, 1);
			assert(p.volatiles.ingrain);
		}
	});
	for (const weather of ['sunnyday', 'raindance', 'desolateland', 'primordialsea']) {
		it('does not grow from ongoing ' + weather, () => {
			const user = setup(1);
			battle.field.setWeather(weather, user);
			for (let turn = 0; turn < 3; turn++) battle.makeChoices();
			assert.equal(battle.field.flowerGardenStage(), 1);
		});
	}
	it('Seed Sower grows the garden only on a damaging hit', () => {
		const user = setup(1, { ability: 'Seed Sower' }, { moves: ['tackle'] });
		battle.field.flowerGardenSwitchIn(user);
		assert.equal(battle.field.flowerGardenStage(), 1);
		battle.makeChoices();
		assert.equal(battle.field.flowerGardenStage(), 2);
	});
});
