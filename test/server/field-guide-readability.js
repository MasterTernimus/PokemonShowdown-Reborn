'use strict';
const assert = require('assert').strict;
const { publicFieldGuide } = require('../../dist/server/field-guide');
const { conciseFieldNotes } = require('../../dist/data/field-guide-presentation');

describe('Concise Field Notes', () => {
	const guide = publicFieldGuide();
	it('shows the current Relentless Hunt power for boosted fields', () => {
		for (const [id, power] of [['dragonsdenterrain', 1.3], ['fairytaleterrain', 1.3],
			['rockyterrain', 1.3], ['mountainterrain', 1.3], ['caveterrain', 1.3]]) {
			const row = guide.entries.find(e => e.id === id).referenceDetails.abilities.find(a => a.id === 'relentlesshunt');
			assert(row, id);
			assert(JSON.stringify(row).includes(`${power}×`), id);
			assert.match(JSON.stringify(row), /priority/);
		}
	});
	it('separates shared field rules and describes clearing accurately', () => {
		assert(guide.sharedRules.length);
		assert(guide.sharedRules.some(line => line.includes('do not undo natural transitions')));
		assert(!guide.sharedRules.some(line => line.startsWith('Clearing removes the current field layer')));
	});
	it('lists special conditions separately from the destination tables', () => {
		for (const entry of guide.entries.filter(e => e.kind === 'field')) {
			assert(Array.isArray(entry.transitions.notes), entry.id);
			assert.equal(new Set(entry.transitions.notes).size, entry.transitions.notes.length, entry.id);
		}
		const den = guide.entries.find(e => e.id === 'dragonsdenterrain');
		assert(!den.transitions.notes.some(line => line.startsWith('To Volcanic')));
		assert(den.transitions.notes.some(line => /clearing moves cannot end .*early/i.test(line)));
	});
	it('lists Power Drill once instead of repeating its composite on the same field', () => {
		for (const id of ['rockyterrain', 'caveterrain', 'volcanicterrain', 'mountainterrain', 'snowymountainterrain']) {
			const rows = guide.entries.find(e => e.id === id).referenceDetails.abilities;
			assert.equal(rows.filter(row => row.id === 'powerdrill').length, 1, id);
			assert(!rows.some(row => row.id === 'hyperdrill'), id);
		}
	});
	it('preserves numbers and important field conditions while dropping ordinary-effect reminders', () => {
		assert.deepEqual(conciseFieldNotes(['On entry: +1 Sp. Atk. At half HP: 1.5x power.',
			'Its ordinary critical-hit prevention and damage reduction remain.']),
		['On entry: +1 Sp. Atk.', 'At half HP: 1.5× power.']);
	});
	it('does not expose old source-edit notes in any field message', () => {
		for (const entry of guide.entries) {
			assert(!(entry.sections['Battle messages'] || []).some(line => /misspelled|older prose/.test(line)), entry.id);
		}
	});
	it('keeps nested ability field notes focused on their current components', () => {
		const ability = (field, id) => guide.entries.find(e => e.id === field).referenceDetails.abilities.find(a => a.id === id);
		const mirror = ability('mirrorarenaterrain', 'illuminate');
		assert.deepEqual(mirror.fieldEffects, ['On entry: opposing Pokémon lose 1 accuracy stage.']);
		assert.deepEqual(ability('mirrorarenaterrain', 'keeneye').fieldEffects, ['On entry: +1 accuracy and Laser Focus.']);
		assert.deepEqual(ability('psychicterrain', 'telepathy').fieldEffects, ['Speed: 2× on Psychic Field or Psychic Aura.']);
		assert(!JSON.stringify(ability('coldeclipseterrain', 'battlebond')).includes('recovery rules'));
	});
});

describe('Field-local guide text', () => {
	const fields = require('../../dist/server/field-guide').publicFieldGuide().entries.filter(e => e.kind === 'field');
	const ref = (field, id) => Object.values(fields.find(e => e.id === field).referenceDetails).flat().find(row => row.id === id).localEffects;
	it('separates Starlight-only effects from unrelated bonuses and inbound routes', () => {
		const star = fields.find(e => e.id === 'starlightarenaterrain');
		const rows = Object.values(star.referenceDetails).flat().flatMap(row => row.localEffects).join(' ');
		assert(!/Mirror Arena|Fairy Tale|New World|Cold Eclipse|Bewitched Woods|Dark Crystal/.test(rows));
		assert.match(rows, /priority/);
		assert.match(star.sections.Moves.join(' '), /1.5×.*Lightfall/);
		assert.equal(ref(star.id, 'flash').length, 0);
		assert.equal(ref(star.id, 'geomancy').length, 0);
		assert(star.transitions.incoming.some(r => r.trigger.includes('Geomancy')));
		assert.match(ref(star.id, 'auroraveil')[0], /without hail/);
	});
	it('shows different results for the same ability across fields', () => {
		assert.match(ref('mountainterrain', 'echofiend')[0], /Flying.*1.5×/);
		assert.match(ref('volcanicterrain', 'echofiend')[0], /Fire.*2×/);
		assert.match(ref('crystalcavernterrain', 'echofiend')[0], /Crystal.*2×/);
		assert.match(ref('starlightarenaterrain', 'duskilate')[0], /Dark/);
		assert.match(ref('holyterrain', 'duskilate')[0], /Fairy/);
		for (const field of fields) for (const row of Object.values(field.referenceDetails).flat()) {
			assert(Array.isArray(row.localEffects));
			assert(!row.localEffects.some(line => line.includes('undefined')));
		}
	});
});
