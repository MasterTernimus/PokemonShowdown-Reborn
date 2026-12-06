'use strict';
const assert = require('assert').strict;
const common = require('../../common');

describe('Tri Attack beams', () => {
	let battle;
	afterEach(() => battle?.destroy());

	function setup(ffa = false) {
		const team = [{ species: 'Mew', ability: 'No Ability', moves: ['triattack', 'splash'] }];
		battle = common.createBattle({ formatid: ffa ? 'gen9freeforall4pmistyfieldadrienn' : 'gen9nofieldsinglesgame' },
			ffa ? [team, team, team, team] : [team, team]);
		battle.makeChoices(...battle.sides.map(() => 'team 1'));
		for (const mon of battle.getAllActive()) mon.hp = mon.maxhp = mon.baseMaxhp = 3000;
		return [battle.p1.active[0], battle.p2.active[0]];
	}

	for (const [types, beam, status] of [
		[['Bug', 'Steel'], 'Fire', 'brn'], [['Dragon', 'Ground'], 'Ice', 'frz'],
		[['Water', 'Flying'], 'Electric', 'par'], [['Grass'], 'Normal'], [['Psychic'], 'Normal'],
		[['Ground'], 'Normal'], [['Water'], 'Normal'], [['Steel'], 'Normal'],
		[['Water', 'Ground'], 'Normal'], [['Ghost'], 'Normal'],
	]) {
		it('resolves ' + types.join('/') + ' to ' + beam, () => {
			const [user, foe] = setup();
			foe.setType(types);
			const move = battle.dex.getActiveMove('triattack');
			assert.equal(move.secondaries[0].chance, 20);
			move.secondaries = [{ ...move.secondaries[0], chance: 100 }];
			battle.actions.useMove(move, user, { target: foe });
			assert.equal(battle.activeMove.type, beam);
			if (types.includes('Ghost')) {
				assert.equal(foe.hp, foe.maxhp);
				assert.equal(foe.status, '');
			} else {
				assert(foe.hp < foe.maxhp);
				if (status) assert.equal(foe.status, status);
				else assert(['brn', 'frz', 'par'].includes(foe.status));
			}
		});
	}
	it('keeps Rainbow Field’s Tri Attack bonus and doubles the single status roll to 40%', () => {
		const [user, foe] = setup();
		foe.setType(['Bug', 'Steel']);
		battle.field.setTerrain('rainbowterrain', user);
		battle.actions.useMove('triattack', user, { target: foe });
		assert.equal(battle.activeMove.type, 'Fire');
		assert.deepEqual(battle.activeMove.secondaries.map(secondary => secondary.chance), [40]);
		assert(battle.log.some(line => line.includes('The terrain strengthened the attack!')));
	});
	it('lets Flash Fire absorb the leading Fire beam', () => {
		const [user, foe] = setup();
		foe.setType(['Bug', 'Steel']);
		foe.setAbility('flashfire');
		battle.actions.useMove('triattack', user, { target: foe });
		assert.equal(battle.activeMove.type, 'Fire');
		assert.equal(foe.hp, foe.maxhp);
		assert.equal(foe.status, '');
	});
	it('uses one leading beam for the full-power Free-for-All spread', () => {
		const [user, foe] = setup(true);
		foe.setType(['Bug', 'Steel']);
		battle.actions.useMove('triattack', user, { target: foe });
		assert.equal(battle.activeMove.type, 'Fire');
		assert(battle.activeMove.fullDamageSpread);
		for (const target of user.adjacentFoes()) assert(target.hp < target.maxhp);
		assert.equal(battle.log.filter(line => line.includes('beam led the attack')).length, 1);
	});
});
