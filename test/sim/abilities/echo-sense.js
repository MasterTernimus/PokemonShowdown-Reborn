'use strict';
const assert = require('../../assert');
const common = require('../../common');
let battle;
describe('Mega Noivern and Echo Sense', () => {
	afterEach(() => battle?.destroy());
	it('evolves with Noivernite and combines its component effects', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[{ species: 'Noivern', item: 'Noivernite', ability: 'Wind Power', moves: ['splash'] }], [{ species: 'Mew', item: 'Leftovers', ability: 'noability', moves: ['splash', 'boomburst'] }]]);
		battle.makeChoices('team 1', 'team 1');
		const bat = battle.p1.active[0], foe = battle.p2.active[0];
		assert.equal(bat.canMegaEvo, 'Noivern-Mega');
		battle.makeChoices('move splash mega', 'move splash');
		assert.equal(bat.ability, 'echosense');
		assert.deepEqual(bat.species.baseStats, { hp: 85, atk: 100, def: 80, spa: 127, spd: 90, spe: 153 });
		assert.deepEqual(bat.getPassives(), ['frisk']);
		assert(battle.log.some(line => line.includes('passive: Frisk')));
		assert.equal(bat.ability, 'echosense');
		const move = battle.dex.getActiveMove('boomburst');
		battle.singleEvent('ModifyType', bat.getAbility(), bat.abilityState, move, bat);
		battle.runEvent('ModifyMove', bat, foe, move, move);
		assert.equal(move.type, 'Flying'); assert(!move.infiltrates);
		assert.equal(battle.runEvent('BasePower', bat, foe, move, 100), 120);
		const hp = bat.hp;
		battle.makeChoices('move splash', 'move boomburst');
		assert.equal(bat.hp, hp);
		battle.field.setTerrain('psychicterrain', bat);
		assert.equal(battle.runEvent('ModifySpe', bat, null, null, 100), 100);
		assert.equal(battle.runEvent('TryHit', bat, bat, battle.dex.getActiveMove('tackle')), true);
	});
	it('tracks only foes damaged by this bat’s sound last turn, preserving drops and screens', () => {
		const dummy = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'protect'] };
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [
			[{ species: 'Noivern-Mega', ability: 'Echo Sense', moves: ['hypervoice', 'splash'] }, dummy],
			[{ ...dummy }, { ...dummy }],
		]);
		battle.makeChoices('team 12', 'team 12');
		const [bat, ally] = battle.p1.active;
		const [hit, protectedFoe] = battle.p2.active;
		battle.randomizer = value => value;
		const damage = (target, id = 'tackle', source = bat) => {
			const move = battle.dex.getActiveMove(id);
			move.willCrit = false;
			return battle.actions.getDamage(source, target, move);
		};
		battle.makeChoices('move hypervoice, move splash', 'move splash, move protect');
		assert(hit.hp < hit.maxhp);
		assert.equal(protectedFoe.hp, protectedFoe.maxhp);
		for (const [stat, id] of [['def', 'tackle'], ['spd', 'psychic']]) {
			const neutral = damage(hit, id);
			const allyNeutral = damage(hit, id, ally);
			hit.boosts[stat] = protectedFoe.boosts[stat] = 2;
			assert.equal(damage(hit, id), neutral);
			assert(damage(protectedFoe, id) < neutral);
			assert(damage(hit, id, ally) < allyNeutral);
			hit.boosts[stat] = -1;
			assert(damage(hit, id) > neutral);
			hit.boosts[stat] = 2;
		}
		const bypass = damage(hit);
		hit.side.addSideCondition('reflect', hit);
		assert(damage(hit) < bypass);
		hit.side.removeSideCondition('reflect');
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert(damage(hit) < bypass);
	});
	it('protects allies from friendly sound damage without granting Telepathy', () => {
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [[{ species: 'Noivern-Mega', ability: 'Echo Sense', moves: ['splash'] }, { species: 'Mew', moves: ['splash'] }], [{ species: 'Mew', moves: ['splash'] }, { species: 'Mew', moves: ['splash'] }]]);
		battle.makeChoices('team 12', 'team 12');
		assert.equal(battle.runEvent('TryHit', battle.p1.active[0], battle.p1.active[1], battle.dex.getActiveMove('tackle')), true);
		assert.equal(battle.runEvent('TryHit', battle.p1.active[1], battle.p1.active[0], battle.dex.getActiveMove('boomburst')), null);
	});
});
