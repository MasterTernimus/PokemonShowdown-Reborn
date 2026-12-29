'use strict';
const assert = require('../../assert'),
	common = require('../../common');
let battle;
describe("Night Hunt and Reaper's Grip", () => {
	afterEach(() => battle?.destroy());
	it('Mega Evolves Luxray with Strong Jaw, Intimidate and Infiltrator', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[
				{ species: 'Luxray', item: 'Luxranite', ability: 'Galvanize', moves: ['splash'] },
				{ species: 'Mew', ability: 'Synchronize', moves: ['splash'] },
			],
			[{ species: 'Mew', ability: 'Synchronize', moves: ['splash'] }],
		]);
		battle.makeChoices('team 12', 'team 1');
		const mon = battle.p1.active[0],
			foe = battle.p2.active[0];
		assert.equal(mon.canMegaEvo, 'Luxray-Mega');
		assert.statStage(foe, 'atk', -1);
		battle.makeChoices('move splash mega', 'move splash');
		assert.deepEqual(mon.species.baseStats, {
			hp: 85,
			atk: 160,
			def: 96,
			spa: 75,
			spd: 104,
			spe: 115,
		});
		assert.equal(mon.ability, 'nighthunt');
		assert.statStage(foe, 'atk', -1);
		const move = battle.dex.getActiveMove('crunch');
		battle.singleEvent('ModifyMove', mon.getAbility(), mon.abilityState, move, mon);
		assert(move.infiltrates);
		assert(move.ignorePositiveDefensive);
		assert.equal(battle.runEvent('BasePower', mon, foe, move, 100), 150);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.statStage(foe, 'atk', -2);
	});
	it("takes weather damage and receives no idle healing with Reaper's Grip", () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Dusknoir-Mega', ability: "Reaper's Grip", moves: ['splash'] }],
			[{ species: 'Mew', ability: 'Synchronize', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		const mon = battle.p1.active[0];
		mon.hp -= 80;
		const hp = mon.hp;
		battle.makeChoices('move splash', 'move splash');
		assert.equal(mon.hp, hp);
		assert(!mon.hasAbility('selfsufficient'));
		for (const type of ['hail', 'sandstorm'])
			assert.equal(battle.runEvent('Immunity', mon, null, null, type), type);
	});
});
