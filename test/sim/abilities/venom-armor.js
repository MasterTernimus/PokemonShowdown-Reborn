'use strict';

const assert = require('./../../assert');
const common = require('./../../common');

let battle;

describe('Base Zangoose Quick Feet', () => {
	afterEach(() => {
		battle?.destroy();
	});

	it('enters healthy and heals once per poison tick with Rival Resolve', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Zangoose', ability: 'Quick Feet', moves: ['Metal Claw'] }],
			[{ species: 'Magikarp', moves: ['Splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		const zangoose = battle.p1.active[0];
		assert.equal(zangoose.status, '');
		assert.equal(battle.runEvent('ModifySpe', zangoose, null, null, 100), 100);
		assert(zangoose.trySetStatus('tox', battle.p2.active[0]));
		assert(zangoose.getPassives().includes('rivalresolve'));
		assert.equal(battle.runEvent('ModifySpe', zangoose, null, null, 100), 150);
		zangoose.hp = Math.floor(zangoose.maxhp / 2);
		const before = zangoose.hp;
		battle.makeChoices('move metalclaw', 'move splash');
		assert.equal(zangoose.hp, before + Math.floor(zangoose.maxhp / 8));
		battle.field.terrain = 'electricterrain';
		assert.equal(battle.runEvent('ModifySpe', zangoose, null, null, 100), 200);
	});
});
