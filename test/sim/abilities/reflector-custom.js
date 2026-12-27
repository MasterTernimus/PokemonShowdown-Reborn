'use strict';

const assert = require('./../../assert');
const common = require('./../../common');
const { Dex } = require('./../../../dist/sim');

let battle;

describe('Reflector custom effects', () => {
	afterEach(() => {
		battle?.destroy();
	});

	it('keeps Steel typing and protects against both types without copying weaknesses', () => {
		assert.deepEqual(Dex.species.get('Bronzong-Rejuv').types, ['Steel']);
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[
			{ species: 'Bronzong', ability: 'Reflector', moves: ['splash'] },
		], [
			{ species: 'Charizard', ability: 'Blaze', moves: ['splash'] },
		]]);
		battle.makeChoices('team 1', 'team 1');
		const bronzong = battle.p1.active[0];
		assert.species(bronzong, 'Bronzong-Rejuv');
		assert.deepEqual(bronzong.getTypes(), ['Steel']);
		assert.deepEqual(bronzong.abilityState.reflectedTypes, ['Fire', 'Flying']);
		const damage = id => battle.runEvent('ModifyDamage', battle.p2.active[0], bronzong, Dex.getActiveMove(id), 100);
		assert.equal(damage('flamethrower'), 50);
		assert.equal(damage('gust'), 50);
		assert.equal(damage('watergun'), 100);
	});
});
