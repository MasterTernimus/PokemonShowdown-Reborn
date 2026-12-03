'use strict';
const assert = require('assert').strict;
const common = require('../../common');
describe('Ultra Ego recovery at low HP', () => {
	let battle;
	afterEach(() => battle?.destroy());
	for (const ability of ['Ultra Ego', 'Burning Ego', 'Terra Ascendant', 'Perfect Ego'])it(ability + ' heals each subsequent attacking turn after Heal Block wears off', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Mew', ability, moves: ['tackle'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]); battle.makeChoices('team 1', 'team 1');
		const p = battle.p1.active[0], foe = battle.p2.active[0];
		battle.field.changeTerrain('ashenbeachterrain', p);
		p.hp = 1;
		assert(p.addVolatile('healblock', foe));
		const attack = () => battle.actions.useMove('tackle', p, { target: foe });
		attack();
		assert.equal(p.hp, 1);
		assert.equal(p.boosts.atk, 0);
		p.removeVolatile('healblock');
		battle.turn++;
		attack();
		assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 16));
		battle.turn++;
		attack();
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.hp, 1 + 2 * Math.floor(p.baseMaxhp / 16));
	});
});
