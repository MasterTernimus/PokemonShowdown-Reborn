'use strict';

const assert = require('assert').strict;
const { Dex } = require('../../../dist/sim/dex');

describe('Mightyena ordinary-form stat redistribution', () => {
	for (const id of ['mightyena', 'mightyenadeso', 'mightyenagrim']) {
		it(`${id} shares the 515 BST spread`, () => {
			const species = Dex.species.get(id);
			assert.deepEqual(species.baseStats, { hp: 85, atk: 105, def: 75, spa: 75, spd: 75, spe: 100 });
			assert.equal(species.bst, 515);
			assert.deepEqual(species.abilities, {
				0: 'Intimidate',
				1: 'Black Fang',
				H: 'Quick Feet',
				S: 'Final Cut',
				E: 'Colourless King',
			});
			assert.deepEqual(species.passives, ['rivalry']);
		});
	}
	for (const id of ['mightyenamega', 'mightyenamegagrim']) {
		it(`${id} retains its separate Mega stats and ability`, () => {
			const species = Dex.species.get(id);
			assert.deepEqual(species.baseStats, { hp: 85, atk: 130, def: 100, spa: 85, spd: 95, spe: 120 });
			assert.equal(species.bst, 615);
			assert.deepEqual(species.abilities, { 0: 'Dread Dominion' });
			assert.deepEqual(species.passives, ['darkaura']);
		});
	}
});
