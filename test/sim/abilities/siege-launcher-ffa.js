'use strict';

const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Siege Launcher Free-for-All power', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function setup(mode) {
		battle = common.createBattle({}, [
			[{ species: 'Blastoise-Mega', ability: 'Siege Launcher', moves: ['metalclaw'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]);
		battle.gameType = mode;
		const source = battle.p1.active[0];
		if (source.species.id !== 'blastoisemega') source.formeChange('Blastoise-Mega', null, true);
		assert.deepEqual(source.getPassives(), ['megalauncher']);
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	for (const mode of ['singles', 'doubles', 'freeforall']) {
		for (const move of ['metalclaw', 'aurasphere', 'psychocut']) {
			it(`${mode}: ${move} gets the correct single-hit power`, () => {
				const [source, target] = setup(mode);
				const activeMove = Dex.getActiveMove(move);
				battle.runEvent('ModifyMove', source, target, activeMove, activeMove);
				assert(!activeMove.multihit);
				const expected = activeMove.flags.pulse || activeMove.flags.bullet ? 150 : 100;
				assert.equal(battle.runEvent('BasePower', source, target, activeMove, 100), expected);
			});
		}
	}
	it('does not turn native multihit attacks into full-power pairs', () => {
		const [source, target] = setup('freeforall');
		const move = Dex.getActiveMove('bulletseed');
		battle.runEvent('ModifyMove', source, target, move, move);
		assert.deepEqual(move.multihit, [2, 5]);
		assert(!move.multihitType);
		assert.equal(battle.runEvent('BasePower', source, target, move, 100), 150);
	});
});
