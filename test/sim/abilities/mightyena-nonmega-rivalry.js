'use strict';
const assert = require('assert').strict;
const { Battle, Dex } = require('../../../dist/sim');
const { AbilityComponents } = require('../../../dist/data/ability-components');
function setup(species, item = '') {
	const b = new Battle({
		formatid: 'gen9nofieldsinglesgame',
		p1: { name: 'A', team: [{ species, ability: 'Intimidate', item, moves: ['splash'] }] },
		p2: { name: 'B', team: [{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }] },
	});
	if (b.requestState === 'teampreview') b.makeChoices('team 1', 'team 1');
	return b;
}
describe('Confirmed non-Mega Mightyena Rivalry scope', () => {
	for (const id of ['mightyena', 'mightyenadeso'])
		it(id + ' has exactly one Rivalry passive without a selected-slot duplication', () => {
			const s = Dex.species.get(id);
			assert.deepEqual(s.passives, ['rivalry']);
			assert.deepEqual(s.abilities, {
				0: 'Intimidate',
				1: 'Black Fang',
				H: 'Quick Feet',
				S: 'Final Cut',
				E: 'Colourless King',
			});
			const b = setup(id);
			try {
				const p = b.p1.active[0],
					q = b.p2.active[0];
				assert.deepEqual(p.getPassives(), ['rivalry']);
				assert.equal(b.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 120);
				p.addVolatile('gastroacid');
				assert.equal(b.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 120);
			} finally {
				b.destroy();
			}
		});
	it('preserves both Mega records, abilities and Dread Dominion components', () => {
		for (const id of ['mightyenamega', 'mightyenamegagrim']) {
			const s = Dex.species.get(id);
			assert.deepEqual(s.passives, ['darkaura']);
			assert.deepEqual(s.abilities, { 0: 'Dread Dominion' });
			assert.deepEqual(s.baseStats, { hp: 85, atk: 130, def: 100, spa: 85, spd: 95, spe: 120 });
		}
		assert.deepEqual(AbilityComponents.dreaddominion, ['hydrabond', 'intimidate']);
	});
	it('disabled Grim forms are rejected instead of entering battle', () => {
		for (const id of ['Mightyena-Grim', 'Mightyena-Mega-Grim'])
			assert.throws(() => setup(id), /disabled/);
	});
	for (const id of ['mightyena', 'mightyenadeso'])
		it(id + ' keeps the existing disabled normal-Mega gate', () => {
			const b = setup(id, 'Grimyinite');
			try {
				const p = b.p1.active[0];
				assert.equal(b.actions.runMegaEvo(p), false);
				assert.equal(p.species.id, id);
				assert.deepEqual(p.getPassives(), ['rivalry']);
			} finally {
				b.destroy();
			}
		});
	it('does not distribute to Poochyena', () => {
		assert.deepEqual(Dex.species.get('poochyena').passives, []);
		assert(!Object.values(Dex.species.get('poochyena').abilities).includes('Rivalry'));
	});
});
