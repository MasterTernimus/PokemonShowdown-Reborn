'use strict';
const assert = require('./../../assert');
const common = require('./../../common');
let battle;

describe('Solar Rush', () => {
	afterEach(() => battle?.destroy());

	it('gives Cacturne Oasis Thorns, Solar Rush and Infiltrator', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' });
		assert.deepEqual(battle.dex.species.get('Cacturne').abilities, {
			0: 'Oasis Thorns', 1: 'Solar Rush', H: 'Infiltrator',
		});
		assert.deepEqual(battle.dex.species.get('Cacturne-Alt').abilities,
			battle.dex.species.get('Cacturne').abilities);
	});

	it('combines Sand Rush and Chlorophyll', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[
			{ species: 'Cacturne', ability: 'Solar Rush', moves: ['splash'] },
		], [{ species: 'Magikarp', moves: ['splash'] }]]);
		battle.makeChoices('team 1', 'team 1');
		const cacturne = battle.p1.active[0];
		assert(cacturne.hasAbility('sandrush'));
		assert(cacturne.hasAbility('chlorophyll'));
		battle.field.setWeather('sandstorm', cacturne);
		assert.equal(battle.runEvent('ModifySpe', cacturne, null, null, 100), 200);
		assert.equal(battle.runEvent('Immunity', cacturne, null, null, 'sandstorm'), false);
		battle.field.clearWeather();
		battle.field.setWeather('sunnyday', cacturne);
		assert.equal(battle.runEvent('ModifySpe', cacturne, null, null, 100), 200);
	});
});
