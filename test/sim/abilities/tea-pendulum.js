'use strict';
const assert = require('node:assert/strict');
const { Dex, TeamValidator } = require('../../../dist/sim');
const common = require('../../common');

describe('Tea service, Pendulum Swing and Sin components', () => {
	let b;
	afterEach(() => b?.destroy());
	it('validates the complete support sets on both tea forms and Hypno', () => {
		const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Moves, Obtainable Abilities');
		for (const id of ['polteageist', 'polteageistantique', 'hypno']) {
			const moves = id === 'hypno' ? ['recover', 'glare', 'partingshot', 'snarl', 'healbell'] :
				['teatime', 'helpinghand', 'lifedew', 'healbell', 'pollenpuff', 'encore'];
			for (const move of moves) assert(!validator.checkCanLearn(Dex.moves.get(move), Dex.species.get(id)), id + ' ' + move);
		}
	});
	const mew = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	for (const species of ['Polteageist', 'Polteageist-Antique']) {
		it(species + ' serves both allies and leaves opponents alone', () => {
			b = common.createBattle({ gameType: 'doubles' }, [[mew, mew, { species, ability: 'Second Pour', moves: ['teatime'] }], [mew, mew]]);
			const [lead, ally] = b.p1.active;
			ally.hp = 1;
			b.makeChoices('switch 3, move 1', 'move 1, move 1');
			const p = b.p1.active[0];
			assert.equal(p.species.bst, 540);
			assert.equal(ally.hp, 1 + Math.floor(ally.maxhp / 4));
			p.hp = 1;
			const foe = b.p2.active[0];
			foe.hp = 1;
			b.makeChoices('move 1, move 1', 'move 1, move 1');
			assert.equal(p.hp, 1 + Math.floor(p.maxhp / 4));
			assert.equal(ally.hp, 1 + 2 * Math.floor(ally.maxhp / 4));
			assert.equal(foe.hp, 1);
			p.setStatus('psn');
			b.makeChoices('switch 3, move 1', 'move 1, move 1');
			assert(!p.status);
			assert.equal(b.p1.active[0], lead);
		});
	}
	it('activates a pinch berry at half HP through passive Memory Feast', () => {
		b = common.createBattle([[{ species: 'Hypno', ability: 'Magic Guard', item: 'Petaya Berry', moves: ['splash'] }], [mew]]);
		const p = b.p1.active[0];
		p.hp = Math.floor(p.maxhp / 2);
		b.makeChoices('move 1', 'move 1');
		assert.equal(p.item, '');
		assert.equal(p.boosts.spa, 1);
	});
	it('Pendulum Swing adds a single bonus only against a sleeping or disabled foe', () => {
		b = common.createBattle([[{ species: 'Hypno', ability: 'Pendulum Swing', moves: ['psychic'] }], [mew]]);
		const p = b.p1.active[0], q = b.p2.active[0];
		assert.equal(p.species.bst, 540);
		assert(p.hasAbilityOrPassive('gluttony'));
		assert.equal(p.species.abilities.H, 'Magic Guard');
		const power = () => b.runEvent('BasePower', p, q, Dex.getActiveMove('psychic'), 100);
		assert.equal(power(), 100);
		q.status = 'slp';
		assert.equal(power(), 125);
		q.volatiles.disable = { move: 'splash' };
		assert.equal(power(), 125);
		q.status = '';
		assert.equal(power(), 125);
	});
	it('Shared Anguish reflects a burn and Mutable Flesh prevents item loss', () => {
		b = common.createBattle([[{ ...mew, ability: 'Shared Anguish' }], [{ ...mew, ability: 'Mutable Flesh', item: 'Leftovers' }]]);
		const p = b.p1.active[0], q = b.p2.active[0];
		b.actions.useMove('knockoff', p, { target: q });
		assert.equal(q.item, 'leftovers');
		p.setStatus('brn', q, Dex.moves.get('willowisp'));
		assert.equal(q.status, 'brn');
	});
});
