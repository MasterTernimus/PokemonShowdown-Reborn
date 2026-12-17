'use strict';
const assert = require('assert').strict;
const common = require('../../common');
describe('Heart of the Furnace Flame Body and field effects', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function start() {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Emboar-Mega', ability: 'Heart of the Furnace', moves: ['splash'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]); battle.makeChoices('team 1', 'team 1'); return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('has Flame Body without Magma Armor or hail immunity', () => {
		const [p, foe] = start(); assert(p.hasAbility('flamebody')); assert(!p.hasAbility('magmaarmor'));
		for (const [id, n] of [['watergun', 100], ['icebeam', 100], ['ember', 100]])assert.equal(battle.runEvent('SourceModifySpA', p, foe, battle.dex.getActiveMove(id), 100), n);
		for (const [id, n] of [['waterfall', 100], ['icepunch', 100], ['firepunch', 100]])assert.equal(battle.runEvent('SourceModifyAtk', p, foe, battle.dex.getActiveMove(id), 100), n);
		assert.notEqual(battle.runEvent('Immunity', p, null, null, 'hail'), false);
	});
	for (const [field, n] of [['dragonsdenterrain', 0], ['volcanicterrain', 0], ['coldeclipseterrain', 0], ['infernaleclipseterrain', 1]])it(field + ' applies the current component entry boosts', () => {
		const [p] = start(); battle.field.changeTerrain(field, p);
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(p.boosts.def, n); assert.equal(p.boosts.spd, n);
	});
	it('takes Fire damage in Dragon Den and can freeze', () => {
		const [p, foe] = start(); battle.field.changeTerrain('dragonsdenterrain', p);
		const move = battle.dex.getActiveMove('ember'); const hp = p.hp;
		battle.actions.useMove(move, foe, { target: p }); assert(p.hp < hp);
		battle.field.clearTerrain(); assert(p.setStatus('frz'));
	});
	it('uses Cold Eclipse’s Fire defense penalty without an obsolete Speed penalty', () => {
		const [p] = start(); battle.field.changeTerrain('coldeclipseterrain', p);
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 100);
		assert.equal(battle.runEvent('ModifyDef', p, null, null, 100), 80);
		assert.equal(battle.runEvent('ModifySpD', p, null, null, 100), 80);
		p.setType('Normal'); assert.equal(battle.runEvent('ModifyDef', p, null, null, 100), 100);
	});
	it('burns contact attackers and gains Ultra Ego stages without healing', () => {
		const [p, foe] = start(); p.hp = 100; const rolls = [];
		battle.randomChance = (a, b) => { rolls.push([a, b]); return true; };
		const move = Object.assign(battle.dex.getActiveMove('tackle'), { damage: 10, accuracy: true, willCrit: false });
		battle.actions.useMove(move, foe, { target: p });
		assert.deepEqual(rolls.filter(([n, d]) => n === 3 && d === 10), [[3, 10]]); assert.equal(foe.status, 'brn');
		assert.equal(p.boosts.atk, 1); assert.equal(p.boosts.spa, 1);
		assert.equal(battle.runEvent('BasePower', p, foe, battle.dex.getActiveMove('firepunch'), 100), 100);
		assert.equal(p.hp, 90);
	});
});
