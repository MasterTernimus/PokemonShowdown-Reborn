'use strict';
const assert = require('assert').strict;
const common = require('../../common');

describe('Holy Cow, Mega Victreebel, and Masquerain revisions', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function start(team, foe = { species: 'Mew', ability: 'No Ability', moves: ['splash'] }) {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [team[0], [foe]]);
		battle.makeChoices('team 1', 'team 1');
		return [battle.p1.active[0], battle.p2.active[0]];
	}

	it('bundles Storm Drain in Frightful Wings', () => {
		const [masquerain] = start([[{ species: 'Masquerain', ability: 'Frightful Wings', moves: ['splash'] }]]);
		assert.deepEqual(masquerain.species.abilities,
			{ 0: 'Frightful Wings', 1: 'Magic Guard', H: 'Silk Spinner' });
		assert(masquerain.hasAbility('stormdrain'));
	});

	it('Mega Victreebel drains Poison damage with the shared turn cap', () => {
		const [victreebel, foe] = start([[{ species: 'Victreebel-Mega', ability: 'Solar Trap', moves: ['sludgebomb'] }]]);
		victreebel.hp = 50;
		const move = battle.dex.getActiveMove('sludgebomb');
		Object.assign(move, { damage: 60, accuracy: true, willCrit: false, secondaries: undefined, multihit: 3 });
		battle.actions.runMove(move, victreebel, victreebel.getLocOf(foe));
		assert.equal(victreebel.hp, 50 + Math.min(60, Math.floor(victreebel.maxhp / 8)));
	});

	it('Mega Victreebel punishes an opponent trying to drain it', () => {
		const [victreebel, foe] = start(
			[[{ species: 'Victreebel-Mega', ability: 'Solar Trap', moves: ['splash'] }]],
			{ species: 'Mew', ability: 'No Ability', moves: ['gigadrain'] }
		);
		foe.hp = 100;
		const move = battle.dex.getActiveMove('gigadrain');
		Object.assign(move, { damage: 60, accuracy: true, willCrit: false });
		battle.actions.runMove(move, foe, foe.getLocOf(victreebel));
		assert(foe.hp < 100);
	});

	for (const ability of ['Holy Cow', 'Dairy Duty', 'Barnstormer', 'Pasture Guard']) {
		it('Miltank absorbs Grass moves with ' + ability + ' without triggering Stamina', () => {
			const [cow, foe] = start([[{ species: 'Miltank', ability, moves: ['bodypress'] }]],
				{ species: 'Mew', ability: 'No Ability', moves: ['vinewhip', 'tackle'] });
			assert.deepEqual(cow.getPassives(), ['moomoomagic']);
			cow.hp -= 100;
			const before = cow.hp;
			battle.actions.runMove('vinewhip', foe, foe.getLocOf(cow));
			assert.equal(cow.hp, before);
			assert.equal(cow.boosts.atk, 1);
			assert.equal(cow.boosts.spa, 1);
			assert.equal(cow.boosts.def, 0);
			const hit = () => {
				const move = Object.assign(battle.dex.getActiveMove('tackle'), { damage: 50, accuracy: true, willCrit: false });
				battle.actions.runMove(move, foe, foe.getLocOf(cow));
			};
			hit();
			hit();
			const stamina = ability === 'Pasture Guard';
			assert.equal(cow.boosts.def, stamina ? 1 : 0);
			assert.equal(cow.hp, before - 100 + (stamina ? Math.floor(cow.maxhp / 16) : 0));
		});
	}
	it('Holy Cow banks two charges, then sets Holy on the next damaging attack for five turns', () => {
		const [miltank, foe] = start([[{ species: 'Miltank', ability: 'Holy Cow', moves: ['doublekick', 'splash'] }]]);
		assert.deepEqual(miltank.species.abilities, { 0: 'Dairy Duty', 1: 'Barnstormer', H: 'Pasture Guard', S: 'Holy Cow' });
		assert.notEqual(battle.field.terrain, 'holyterrain');
		const hit = () => battle.actions.runMove('doublekick', miltank, miltank.getLocOf(foe));
		hit();
		assert(miltank.volatiles.sanctuarycharge);
		hit();
		assert(miltank.volatiles.sanctuaryready);
		battle.actions.runMove('splash', miltank);
		assert.notEqual(battle.field.terrain, 'holyterrain');
		hit();
		assert.equal(battle.field.terrain, 'holyterrain');
		assert.equal(battle.field.terrainState.duration, 5);
		battle.field.setTerrainDuration(2);
		hit();
		assert.equal(battle.field.terrainState.duration, 2);
		assert.equal(miltank.m.holyCharge, 0);
	});

	it('Holy Cow keeps its charge if a protected field blocks Holy', () => {
		const [miltank, foe] = start([[{ species: 'Miltank', ability: 'Holy Cow', moves: ['tackle'] }]]);
		battle.field.setTerrain('chessboardterrain', miltank);
		for (let i = 0; i < 3; i++) battle.actions.runMove('tackle', miltank, miltank.getLocOf(foe));
		assert.equal(battle.field.terrain, 'chessboardterrain');
		assert.equal(miltank.m.holyCharge, 2);
		battle.field.clearTerrain();
		battle.actions.runMove('tackle', miltank, miltank.getLocOf(foe));
		assert.equal(battle.field.terrain, 'holyterrain');
	});

	it('Milk Drink cures status only after restoring HP, once per entry', () => {
		const [miltank, foe] = start([[
			{ species: 'Miltank', ability: 'Holy Cow', moves: ['milkdrink', 'splash'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
		]]);
		miltank.hp = miltank.maxhp - 70;
		miltank.setStatus('brn', foe);
		battle.makeChoices('move milkdrink', 'move splash');
		assert(miltank.hp > miltank.maxhp - 70);
		assert.equal(miltank.status, '');
		miltank.setAbility('No Ability');
		miltank.setAbility('Holy Cow');
		miltank.hp -= 70;
		miltank.setStatus('brn', foe);
		battle.makeChoices('move milkdrink', 'move splash');
		assert.equal(miltank.status, 'brn');
		battle.field.setTerrain('factoryterrain', miltank);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(battle.field.terrain, 'factoryterrain');
		miltank.hp -= 70;
		battle.makeChoices('move milkdrink', 'move splash');
		assert.equal(miltank.status, '');
	});

	it('Milk Drink at full HP does not consume the status cure', () => {
		const [miltank, foe] = start([[{ species: 'Miltank', ability: 'Holy Cow', moves: ['milkdrink', 'splash'] }]]);
		miltank.setStatus('par', foe);
		battle.makeChoices('move milkdrink', 'move splash');
		assert.equal(miltank.status, 'par');
		assert(!miltank.m.holyCowMilkCuredEntry);
	});
});
