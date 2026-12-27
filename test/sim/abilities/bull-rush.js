'use strict';

const assert = require('assert').strict;
const common = require('../../common');

describe('Bull Rush on Tauros forms', () => {
	let battle;
	afterEach(() => { battle?.destroy(); });

	it('gives each form its Intimidate effect and its requested replacement ability', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' });
		for (const [species, hidden] of [
			['Tauros', 'Brute Force'],
			['Tauros-Paldea-Combat', 'Ultra Ego'],
			['Tauros-Paldea-Blaze', 'Fire Mane'],
			['Tauros-Paldea-Aqua', 'Thick Fat'],
		]) {
			assert.deepEqual(battle.dex.species.get(species).abilities,
				{ 0: species === 'Tauros' ? 'Stampede' : 'Intimidate', 1: 'Hot Streak', H: hidden });
		}
	});

	it('raises Attack and Speed only on the first active turn', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[
			{ species: 'Tauros', ability: 'Bull Rush', moves: ['tackle'] },
		], [
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
		]]);
		battle.makeChoices('team 1', 'team 1');
		const tauros = battle.p1.active[0];
		const firstTurnAttack = tauros.getStat('atk');
		const firstTurnSpeed = tauros.getStat('spe');
		tauros.activeTurns = 2;
		assert(firstTurnAttack > tauros.getStat('atk'));
		assert(firstTurnSpeed > tauros.getStat('spe'));
	});
});
