'use strict';
const assert = require('assert').strict;
const common = require('../../common');
let battle;
describe('Cactus Chorus and Oasis Thorns', () => {
	afterEach(() => battle?.destroy());
	function setup() {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[
			{ species: 'Maractus', ability: 'Oasis Thorns', moves: ['splash'] },
		], [{ species: 'Mew', ability: 'No Ability', moves: ['watergun', 'splash'] }]]);
		battle.makeChoices('team 1', 'team 1');
		return battle.p1.active[0];
	}
	it('turns damaging Normal sound into Grass with 30% more power, leaving status and other attacks alone', () => {
		const p = setup(), q = battle.p2.active[0];
		for (const [name, type, bp] of [['hypervoice', 'Grass', 130], ['round', 'Grass', 130],
			['screech', 'Normal', 100], ['energyball', 'Grass', 100], ['snarl', 'Dark', 130]]) {
			const move = battle.dex.getActiveMove(name);
			battle.runEvent('ModifyType', p, q, move, move);
			assert.equal(move.type, type, name);
			assert.equal(battle.runEvent('BasePower', p, q, move, 100, true), bp, name);
		}
	});
	it('absorbs wind, gains Sp. Atk in Mountain Strong Winds and does not absorb sound', () => {
		const p = setup(), q = battle.p2.active[0];
		battle.actions.useMove('gust', q, { target: p });
		battle.clearActiveMove();
		assert.equal(p.hp, p.maxhp);
		assert.equal(p.boosts.spa, 1);
		battle.field.setTerrain('mountainterrain', p);
		battle.field.setWeather('deltastream', p);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(p.boosts.spa, 2);
		assert.equal(p.boosts.atk, 0);
		battle.actions.useMove('hypervoice', q, { target: p });
		assert(p.hp < p.maxhp);
	});
	it('gains one Special Attack stage from Tailwind', () => {
		const p = setup();
		battle.actions.useMove('tailwind', p);
		assert.equal(p.boosts.spa, 1);
	});
	for (const field of ['', 'sandstorm', 'desertterrain', 'ashenbeachterrain']) {
		it('uses the expected Speed modifier in ' + (field || 'neutral conditions'), () => {
			const p = setup();
			if (field === 'sandstorm') battle.field.setWeather(field, p);
			else if (field) battle.field.setTerrain(field, p);
			assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 100);
		});
	}
	it('takes sandstorm damage after absorbing Water with Oasis Thorns', () => {
		const p = setup(); p.hp = Math.floor(p.maxhp / 2);
		battle.field.setWeather('sandstorm', p);
		const hp = p.hp;
		battle.makeChoices('move splash', 'move watergun');
		assert.equal(p.hp, hp - Math.floor(p.baseMaxhp / 16));
	});
});
