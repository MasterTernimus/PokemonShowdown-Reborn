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
		it('Swarm scales physical and special Bug attacks at Stage ' + stage, () => {
			const user = setup(stage, { ability: 'Swarm' });
			const foe = battle.p2.active[0];
			for (const [stat, attack] of [['ModifyAtk', 'xscissor'], ['ModifySpA', 'bugbuzz']]) {
				const move = battle.dex.getActiveMove(attack);
				assert.equal(battle.runEvent(stat, user, foe, move, 1000), [1500, 1500, 1800, 1800, 2000][stage - 1]);
				assert.equal(battle.runEvent(stat, user, foe, battle.dex.getActiveMove('tackle'), 1000), 1000);
			}
		});
		it('Secret Power rolls one set of drops without changing attack at Stage ' + stage, () => {
			const user = setup(stage, { moves: ['secretpower'] });
			const foe = battle.p2.active[0];
			const move = battle.dex.getActiveMove('secretpower');
			battle.runEvent('ModifyMove', user, foe, move, move);
			assert.equal(move.secondaries.length, 1);
			assert.equal(move.secondaries[0].chance, 30);
			battle.randomChance = () => true;
			battle.makeChoices();
			assert(foe.hp < foe.maxhp);
			assert(!user.volatiles.lockedmove);
			assert.equal(foe.boosts.evasion, stage === 5 ? -2 : -1);
			assert.equal(foe.boosts.def, stage >= 3 ? foe.boosts.evasion : 0);
			assert.equal(foe.boosts.spd, foe.boosts.def);
		});
		it('Rototiller boosts even a flying user at Stage ' + stage, () => {
			const user = setup(stage, { moves: ['rototiller'], ability: 'Levitate' });
			battle.makeChoices();
			assert.equal(user.boosts.atk, 2);
			assert.equal(user.boosts.spa, 2);
			assert.equal(battle.field.flowerGardenStage(), Math.min(5, stage + 1));
		});
		it('Sweet Scent scales both defensive drops at Stage ' + stage, () => {
			setup(stage, { moves: ['sweetscent'] });
			battle.makeChoices();
			const foe = battle.p2.active[0];
			assert.equal(foe.boosts.evasion, -2);
			assert.equal(foe.boosts.def, Math.min(0, 2 - stage));
			assert.equal(foe.boosts.spd, foe.boosts.def);
		});
		it('Cotton Down applies the correct Speed drop at Stage ' + stage, () => {
			setup(stage, { ability: 'Cotton Down' }, { moves: ['tackle'] });
			battle.makeChoices();
			assert.equal(battle.p2.active[0].boosts.spe, stage >= 2 ? -2 : -1);
		});
		if (stage >= 2) {
			it('Harvest and Leaf Guard stay active at Stage ' + stage, () => {
				const user = setup(stage, { ability: 'Leaf Guard' });
				assert.equal(user.trySetStatus('psn'), false);
				assert(!user.addVolatile('yawn', battle.p2.active[0]));
				user.setAbility('Harvest');
				user.lastItem = 'oranberry';
				battle.randomChance = () => false;
				battle.makeChoices();
				assert.equal(user.item, 'oranberry');
			});
		}
		if (stage >= 3) {
			it('Floral Healing fully restores HP at Stage ' + stage, () => {
				setup(stage, { moves: ['floralhealing'] });
				const foe = battle.p2.active[0];
				foe.hp = 1;
				battle.makeChoices();
				assert.equal(foe.hp, foe.maxhp);
			});
			it('burning loses one stage per completed turn from Stage ' + stage, () => {
				const user = setup(stage, { moves: ['incinerate', 'splash'] });
				battle.makeChoices('move incinerate', 'move splash');
				assert.equal(battle.field.terrain, 'burningterrain');
				assert.equal(battle.field.terrainState.gardenBurnTurns, 1);
				assert(user.hp < user.maxhp);
				for (let turns = 2; turns < stage; turns++) battle.makeChoices('move splash', 'move splash');
				assert.equal(battle.field.terrain, 'flowergarden1');
				assert.equal(battle.field.terrainStack.length, 1);
			});
		}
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
	for (const [weather, ability] of [['raindance', 'Drizzle'], ['sunnyday', 'Drought']]) {
		it(weather + ', ' + ability + ' and Pressure each grow one stage and respect the cap', () => {
			const user = setup(1, { moves: [weather] });
			battle.makeChoices();
			assert.equal(battle.field.flowerGardenStage(), 2);
			battle.field.clearWeather();
			user.setAbility(ability);
			battle.field.flowerGardenSwitchIn(user);
			assert.equal(battle.field.weather, weather);
			assert.equal(battle.field.flowerGardenStage(), 3);
			for (const stage of [4, 5, 5]) {
				battle.field.clearWeather();
				assert(battle.field.setPressureWeather(weather, user, user.getAbility()));
				assert.equal(battle.field.flowerGardenStage(), stage);
			}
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
