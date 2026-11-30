'use strict';
const assert = require('node:assert/strict');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Mystical Power distribution', () => {
	const allowed = ['azelf', 'golduck', 'mesprit', 'uxie'];
	const move = Dex.moves.get('mysticalpower');

	it('keeps the four learnsets and prevents Sketch from teaching the move', () => {
		const recipients = Object.entries(Dex.data.Learnsets)
			.filter(([, entry]) => entry.learnset?.mysticalpower?.length)
			.map(([id]) => id).sort();
		assert.deepEqual(recipients, allowed);
		assert(move.flags.nosketch);
	});

	for (const format of ['gen9dragonsden', 'gen9doublesrockyfield', 'gen9nofieldsinglesgame']) {
		it('enforces the same four users in ' + format, () => {
			const validator = TeamValidator.get(format);
			const legal = Dex.species.all().filter(species => !validator.checkCanLearn(move, species));
			assert.deepEqual(legal.map(species => species.id).sort(), allowed);
			for (const id of [...allowed, 'alakazam', 'psyduck', 'smeargle', 'gothitelle']) {
				const species = Dex.species.get(id);
				const problems = validator.validateTeam([
					{ species: species.name, ability: id === 'alakazam' ? 'Aevian Discipline' : species.abilities[0], moves: [move.name] },
					{ species: 'Mew', ability: Dex.species.get('mew').abilities[0], moves: ['Protect'] },
				]) || [];
				if (allowed.includes(id)) assert.deepEqual(problems, [], id);
				assert.equal(problems.some(problem => problem.includes(move.name)), !allowed.includes(id), id);
			}
		});
	}
});
