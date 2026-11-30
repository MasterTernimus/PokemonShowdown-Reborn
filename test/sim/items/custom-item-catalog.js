'use strict';

const assert = require('./../../assert');
const common = require('./../../common');

const removedItems = [
	'berserkgene',
	'berry', 'bitterberry', 'burntberry', 'goldberry', 'iceberry',
	'mintberry', 'miracleberry', 'mysteryberry', 'przcureberry', 'psncureberry',
	'belueberry', 'blukberry', 'cornnberry', 'durinberry', 'grepaberry',
	'hondewberry', 'kelpsyberry', 'magostberry', 'nanabberry', 'nomelberry',
	'pamtreberry', 'pinapberry', 'pomegberry', 'qualotberry', 'rabutaberry',
	'razzberry', 'spelonberry', 'tamatoberry', 'watmelberry', 'wepearberry',
];

describe('Custom item catalog', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
	});

	it('should remove redundant legacy items', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' });
		for (const item of removedItems) assert.false(battle.dex.items.get(item).exists, item);
	});

	it('should rename Star Sweet to Amulet Coin and preserve its field effect', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[
			{ species: 'Mew', ability: 'synchronize', item: 'amuletcoin', moves: ['splash'] },
		], [
			{ species: 'Mew', ability: 'noguard', moves: ['toxic'] },
		]]);
		battle.makeChoices('team 1', 'team 1');
		assert.false(battle.dex.items.get('starsweet').exists);
		assert.equal(battle.dex.items.get('amuletcoin').name, 'Amulet Coin');
		assert(battle.field.setTerrain('dragonsdenterrain', battle.p1.active[0]));
		battle.makeChoices('move splash', 'move toxic');
		assert.equal(battle.p1.active[0].status, '');
		const message = 'The Amulet Coin gleamed like dragon gold and warded off the status!';
		assert.equal(battle.log.filter(line => line.includes(message)).length, 1);
		battle.field.clearTerrain();
		battle.makeChoices('move splash', 'move toxic');
		assert.equal(battle.p1.active[0].status, 'tox');
		assert.equal(battle.log.filter(line => line.includes(message)).length, 1);
	});

	it('should describe Amplifield Rock accurately', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' });
		assert.match(battle.dex.items.get('amplifieldrock').desc, /terrains and room effects/i);
	});
});
