'use strict';

const assert = require('./../assert');
const { Dex } = require('./../../dist/sim/dex');

describe('Ambipom custom data', () => {
	const requestedMoves = [
		'aurasphere', 'focusblast', 'vacuumwave', 'swordsdance', 'nastyplot', 'bulkup', 'axekick', 'closecombat',
		'crosschop', 'drainpunch', 'forcepalm', 'focuspunch', 'hammerarm', 'karatechop',
		'machpunch', 'tailslap', 'doubleslap', 'doublehit', 'tripleaxel',
	];

	it('uses the requested typing, 525 BST, abilities, and moves', () => {
		const ambipom = Dex.species.get('Ambipom');
		assert.deepEqual(ambipom.types, ['Normal', 'Fighting']);
		assert.deepEqual(ambipom.baseStats, { hp: 75, atk: 105, def: 75, spa: 75, spd: 80, spe: 115 });
		assert.equal(Object.values(ambipom.baseStats).reduce((sum, stat) => sum + stat, 0), 525);
		assert.deepEqual(ambipom.abilities, { 0: 'Whiplash', 1: 'Technician', H: 'Unseen Hands' });
		assert.deepEqual(ambipom.passives, ['twintails']);
		const pool = Dex.species.getMovePool('ambipom', true);
		assert(!pool.has('beatup') && !pool.has('cometpunch'));
		for (const move of requestedMoves) {
			assert(Dex.species.getFullLearnset('Ambipom').some(data => data.learnset[move]?.length), `Ambipom should learn ${move}`);
		}
	});

	it('registers Double Strike as a composite ability', () => {
		const ability = Dex.abilities.get('Double Strike');
		assert.equal(ability.name, 'Double Strike');
		assert(ability.onModifyMove);
		assert(ability.onBasePower);
	});
});
