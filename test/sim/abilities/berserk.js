'use strict';

const assert = require('./../../assert');
const common = require('./../../common');

let battle;

describe('Berserk', () => {
	afterEach(() => {
		battle.destroy();
	});

	for (const [species, ability, physical, expected] of [
		['Mew', 'Berserk', false, 'spa'], // Exact tie.
		['Charizard', 'Blazing Monarch', false, 'spa'],
		['Charizard', 'Blazing Monarch', true, 'atk'],
	]) it(species + ' selects ' + expected + ' on Dragon’s Den entry and compares again at half HP', () => {
		battle = common.createBattle({ formatid: 'gen9dragonsden' }, [[
			{ species, ability, nature: physical ? 'Adamant' : 'Hardy', evs: { atk: physical ? 252 : 0 }, moves: ['splash'] },
		], [{ species: 'Mew', ability: 'No Ability', moves: ['tackle'] }]]);
		battle.makeChoices('team 1', 'team 1');
		const p = battle.p1.active[0], q = battle.p2.active[0];
		const other = expected === 'atk' ? 'spa' : 'atk';
		assert.statStage(p, expected, 1);
		assert.statStage(p, other, 0);
		battle.boost({ [other]: 4 }, p, p);
		const hit = () => battle.actions.runMove(
			Object.assign(battle.dex.getActiveMove('tackle'), { damage: Math.ceil(p.maxhp / 2), willCrit: false }),
			q, q.getLocOf(p), { externalMove: true }
		);
		hit();
		assert.statStage(p, other, 6);
		assert.statStage(p, expected, 1);
	});

	it('Mega Charizard X uses its current offenses when Atrocity activates in Dragon’s Den', () => {
		battle = common.createBattle({ formatid: 'gen9dragonsden' }, [[
			{ species: 'Charizard', ability: 'Blazing Monarch', nature: 'Adamant', evs: { atk: 252 }, item: 'Charizardite X', moves: ['splash'] },
		], [{ species: 'Mew', ability: 'No Ability', moves: ['tackle', 'splash'] }]]);
		battle.makeChoices('team 1', 'team 1');
		battle.makeChoices('move splash mega', 'move splash');
		const p = battle.p1.active[0], q = battle.p2.active[0];
		assert.equal(p.species.id, 'charizardmegax');
		assert.statStage(p, 'atk', 2);
		const move = Object.assign(battle.dex.getActiveMove('tackle'), { damage: Math.ceil(p.maxhp / 2), willCrit: false });
		battle.actions.runMove(move, q, q.getLocOf(p), { externalMove: true });
		assert.statStage(p, 'atk', 4);
		assert.statStage(p, 'spa', 0);
	});

	it(`should activate prior to healing from Sitrus Berry`, () => {
		battle = common.createBattle([[
			{ species: 'drampa', item: 'sitrusberry', ability: 'berserk', evs: { hp: 4 }, moves: ['sleeptalk'] },
		], [
			{ species: 'wynaut', ability: 'compoundeyes', moves: ['superfang'] },
		]]);

		battle.makeChoices();
		const drampa = battle.p1.active[0];
		assert.statStage(drampa, 'spa', 1);
		assert.equal(drampa.hp, Math.floor(drampa.maxhp / 2) + Math.floor(drampa.maxhp / 4));
	});

	it(`should not activate prior to healing from Sitrus Berry after a multi-hit move`, () => {
		battle = common.createBattle([[
			{ species: 'drampa', item: 'sitrusberry', ability: 'berserk', evs: { hp: 4 }, moves: ['sleeptalk'] },
		], [
			{ species: 'wynaut', ability: 'parentalbond', moves: ['seismictoss'] },
		]]);

		battle.makeChoices();
		const drampa = battle.p1.active[0];
		assert.statStage(drampa, 'spa', 0);
		assert.equal(drampa.hp, drampa.maxhp - 200 + Math.floor(drampa.maxhp / 4));
	});

	it(`should not activate below 50% HP if it was damaged by Dragon Darts`, () => {
		battle = common.createBattle({ gameType: 'doubles' }, [[
			{ species: 'drampa', ability: 'berserk', evs: { hp: 4 }, moves: ['sleeptalk'] },
			{ species: 'togedemaru', ability: 'compoundeyes', moves: ['superfang'] },
		], [
			{ species: 'wynaut', moves: ['dragondarts'] },
			{ species: 'shuckle', moves: ['sleeptalk'] },
		]]);

		battle.makeChoices('move sleeptalk, move superfang -1', 'auto');
		const drampa = battle.p1.active[0];
		assert.statStage(drampa, 'spa', 1);
	});
});
