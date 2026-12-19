'use strict';
const assert = require('assert').strict,
	{ publicFieldGuide } = require('../../dist/server/field-guide'),
	{ calculatorMetadata } = require('../../dist/sim/custom-calculator');
describe('Public Field Guide', () => {
	it('explains both Mist Ball clocks in the notes and the transition table', () => {
		const den = publicFieldGuide().entries.find(entry => entry.id === 'dragonsdenterrain');
		const route = den.transitions.outgoing.find(entry => entry.trigger === 'Mist Ball');
		for (const text of [den.sections.Transitions.join(' '), route.note]) {
			assert.match(text, /5 turns, or 8 with Amplifield Rock/);
			assert.match(text, /temporary Dragon.s Den.*remaining field turns plus 2/);
		}
	});
	it('omits Predator from field boosts now that it only traps on Flying hits', () => {
		for (const entry of publicFieldGuide().entries) {
			const refs = Object.values(entry.referenceDetails || {}).flat();
			assert(!refs.some(ref => ref.id === 'predator'), entry.id);
		}
	});
	it('lists Black Testament’s power and healing rules only in their respective fields', () => {
		const fields = publicFieldGuide().entries.filter(entry => entry.kind === 'field');
		const powerFields = [
			'dragonsdenterrain',
			'newworldterrain',
			'shortcircuitterrain',
			'starlightarenaterrain',
		];
		const healingFields = ['corrosiveterrain', 'wastelandterrain'];
		for (const entry of fields) {
			const effect = powerFields.includes(entry.id) ?
				'Power is 1.2×.' :
				healingFields.includes(entry.id) ?
					'Healing prevention lasts 3 turns instead of 2.' :
					null;
			const rows = entry.sections.Moves?.filter(row => row.startsWith('Black Testament:')) || [];
			assert.deepEqual(rows, effect ? [`Black Testament: ${effect}`] : [], entry.id);
			const reference = entry.referenceDetails.moves.find(move => move.id === 'blacktestament');
			assert.deepEqual(reference?.fieldEffects || [], effect ? [effect] : [], entry.id);
		}
	});
	it('covers every registered field and every separate aura', () => {
		const g = publicFieldGuide(),
			m = calculatorMetadata();
		for (const f of m.fields.filter(f => f.id))
			assert(g.entries.some(e => e.kind === 'field' && e.id === f.id));
		for (const a of m.auras) assert(g.entries.some(e => e.kind === 'aura' && e.id === a.id));
		assert.equal(g.entries.length, 66);
	});
	it('reviews every field without claiming exhaustive coverage', () => {
		const g = publicFieldGuide();
		assert.equal(g.coverage.reviewedFields, 52);
		assert.equal(g.coverage.exhaustive, false);
		for (const e of g.entries.filter(e => e.kind === 'field')) {
			assert(Object.keys(e.sections).length >= 3, e.id);
			assert.match(e.review, /Field effects/);
			assert.equal(e.legacyNotes.length, 0);
		}
		const n = g.entries.find(e => e.id === 'newworldterrain');
		assert(!JSON.stringify(n.sections).match(/Void Crossing|voidcrossing/));
	});
	it('groups fields by seed family and keeps rooms separate', () => {
		const g = publicFieldGuide();
		for (const e of g.entries)
			assert(
				['Rooms & Gravity', 'Elemental', 'Magical', 'Synthetic', 'Telluric'].includes(e.group),
				e.id
			);
		for (let i = 1; i <= 5; i++)
			assert.equal(g.entries.find(e => e.id === 'flowergarden' + i).group, 'Synthetic');
		assert.match(
			g.entries.find(e => e.id === 'burningterrain').groupingNote,
			/both Elemental and Telluric/
		);
	});
	it('serves anonymous users without checking rank or room permission', () => {
		const cmd = require('../../dist/server/chat-plugins/public-field-guide').commands.fieldguide;
		let output;
		cmd.call({}, '', null, {}, { send: s => (output = s) });
		assert(output.startsWith('|queryresponse|fieldguide|'));
		assert.equal(JSON.parse(output.split('|').slice(3).join('|')).entries.length, 66);
	});
});

describe('Field Guide reference explanations', () => {
	it('explains every indexed Icy Terrain reference with checked field-specific effects', () => {
		const e = publicFieldGuide().entries.find(e => e.id === 'icyterrain');
		let count = 0;
		for (const kind of ['abilities', 'moves', 'items'])
			for (const row of e.referenceDetails[kind]) {
				count++;
				assert(row.reviewed, row.name);
				assert(row.fieldEffects.length, row.name);
			}
		assert.equal(count, 28); // Includes Solace Pulse and Cold Shoulder; Mind Freeze shares Ice Body's row.
	});
	it('distinguishes pending details from checked effects', () => {
		for (const e of publicFieldGuide().entries)
			for (const rows of Object.values(e.referenceDetails || {}))
				for (const row of rows) {
					assert.equal(row.reviewed, !!row.fieldEffects.length);
					assert(row.name);
				}
	});
});

describe('Eclipse guide sections', () => {
	const entry = id => publicFieldGuide().entries.find(e => e.id === id);
	for (const id of ['coldeclipseterrain', 'rifteclipseterrain', 'infernaleclipseterrain']) {
		it('separates effects, transitions and timer rules for ' + id, () => {
			const sections = entry(id).sections;
			for (const name of [
				'Boosts and general effects',
				'Weather, rooms and Gravity',
				'Transitions',
				'Moves',
				'Abilities',
				'Seeds and other effects',
				'Shared rules and limitations',
			]) {
				assert(sections[name].length, name);
			}
			assert.match(sections['Shared rules and limitations'].join(' '), /remaining turns/);
			assert.match(sections['Shared rules and limitations'].join(' '), /count once when an attack is used, even on a miss, immunity or Protect/);
		});
	}
	for (const [id, moves] of [
		['frozenaura', ['Blizzard', 'Glaciate', 'Sheer Cold']],
		['ashenaura', ['Infernal Parade', 'Eruption']],
	]) {
		it('documents all development moves and both timer routes for ' + id, () => {
			const sections = entry(id).sections,
				development = sections.Transitions;
			assert.match(development[0], /Either side/);
			assert.match(development.join(' '), /two uses, or one on an Eclipse/);
			for (const move of moves) assert(development[0].includes(move), move);
			assert.match(development[1], /remaining turns/);
			assert.match(development.join(' '), /any user/);
			assert.match(development.join(' '), /two turns to a temporary field timer/);
			assert.match(development.join(' '), /blocked conversions leave the aura intact/);
			assert.match(sections.Duration.join(' '), /5 turns, or 8 with Amplifield Rock/);
		});
	}
	it('documents Rift Herald entry, aura development and offensive-only Rift Aura', () => {
		const aura = entry('riftaura'),
			sections = aura.sections;
		assert.equal(aura.group, 'Magical');
		assert.match(sections.Duration.join(' '), /Rift Herald.*5 turns, or 8 with Amplifield Rock/);
		assert.match(sections.Duration.join(' '), /On no field.*full Rift Eclipse/);
		assert.match(sections.Duration.join(' '), /without replacing the base field/);
		assert.match(sections.Duration.join(' '), /not refreshed/);
		assert.match(
			sections.Transitions.join(' '),
			/Any user.*Rift Opening.*Rift Herald is not required/
		);
		assert.match(sections.Transitions.join(' '), /remaining turns plus two/);
		assert.match(
			sections.Transitions.join(' '),
			/once to create Rift Aura, then again to develop it/
		);
		assert.match(sections.Transitions.join(' '), /repeated ability entry do not develop/);
		assert.match(
			sections.Duration.join(' '),
			/Rift Opening also creates Rift Aura over another field/
		);
		assert.match(
			entry('rifteclipseterrain').sections['Seeds and other effects'].join(' '),
			/any user.*Rift Opening.*develops full Rift Eclipse/
		);
		assert.match(sections.Transitions.join(' '), /blocked conversions leave the aura intact/);
		assert.match(sections['Boosts and general effects'].join(' '), /Dark attacks: 1.3×/);
		assert.match(sections['Boosts and general effects'].join(' '), /Ghost attacks: 1.2×/);
		assert.match(
			sections['Boosts and general effects'].join(' '),
			/Fairy attacks: weakened to 0.75×/
		);
		assert.match(
			sections['Boosts and general effects'].join(' '),
			/Fairy penalties do not multiply together/
		);
		assert.match(
			sections['Boosts and general effects'].join(' '),
			/stronger 0.5× on full Rift Eclipse or Infernal Eclipse/
		);
		assert.match(
			entry('rifteclipseterrain').sections['Boosts and general effects'].join(' '),
			/Fairy attacks: 0.5×/
		);
		assert.match(
			sections['Boosts and general effects'].join(' '),
			/Spirit Break.*Rift Aura applies its own 0.75× penalty/
		);
		assert.match(
			sections['Boosts and general effects'].join(' '),
			/does not apply.*sleeping damage.*Room and Gravity/
		);
		assert.match(sections.Moves.join(' '), /Nature Power calls Dark Pulse/);
		assert.match(
			entry('rifteclipseterrain').sections.Abilities.join(' '),
			/Rift Herald creates full Rift Eclipse.*only on an empty field/
		);
		assert(!JSON.stringify(entry('rifteclipseterrain').sections).includes('Rift Seeds'));
	});
	it('keeps full-field seed effects separate from auras and documents shared move hooks', () => {
		for (const id of ['frozenaura', 'ashenaura', 'riftaura']) {
			assert.match(
				entry(id).sections['Boosts and general effects'].join(' '),
				/does not grant the full Eclipse field/
			);
			assert.match(
				entry(id).sections.Moves.join(' '),
				/animation; this does not turn it into that move/
			);
		}
		assert.match(entry('frozenaura').sections.Moves.join(' '), /Dragon Rage deals 140/);
		assert.match(entry('coldeclipseterrain').sections.Moves.join(' '), /Dragon Rage deals 140/);
		assert.match(
			entry('infernaleclipseterrain').sections.Abilities.join(' '),
			/Ashen Seeds halves damage/
		);
	});
	it('puts room and Gravity Eclipse rules in visible sections, not review metadata alone', () => {
		for (const id of ['trickroom', 'wonderroom', 'magicroom', 'gravity']) {
			const notes = entry(id).sections['Eclipse interactions'].join(' ');
			assert.match(notes, /remain active, but their timers pause/);
			assert.match(notes, /Rift Eclipse gives new uses 8 turns/);
		}
	});
});

describe('Field message trigger explanations', () => {
	it('pairs checked Haunted and Icy messages with causes and blocked-transition caveats', () => {
		const g = publicFieldGuide();
		for (const id of ['hauntedterrain', 'icyterrain']) {
			const notes = g.entries.find(e => e.id === id).sections['Battle messages'];
			assert(notes.every(n => n.includes(' — ') || n.startsWith('Restoration messages')));
			assert(notes.some(n => n.includes('lock')));
		}
		assert(
			g.entries
				.find(e => e.id === 'icyterrain')
				.sections['Battle messages'].some(n => n.includes('second accumulated Scald'))
		);
	});
	it('has checked explanations for all indexed references and listed message triggers', () => {
		const g = publicFieldGuide();
		for (const e of g.entries) {
			for (const rows of Object.values(e.referenceDetails || {}))
				for (const row of rows) {
					assert(row.reviewed, e.id + '/' + row.id);
					assert(row.fieldEffects.length);
				}
			for (const n of e.sections['Battle messages'] || [])
				assert(!n.startsWith('Trigger review pending'), e.id);
		}
	});
});

describe('Rooms and Gravity reference', () => {
	it('lists all four effects separately from fields and auras', () => {
		const guide = publicFieldGuide(),
			rooms = guide.entries.filter(e => e.kind === 'effect');
		assert.equal(guide.coverage.rooms, 4);
		assert.deepEqual(
			rooms.map(e => e.id),
			['trickroom', 'wonderroom', 'magicroom', 'gravity']
		);
		for (const e of rooms) {
			assert.equal(e.group, 'Rooms & Gravity');
			assert(e.summary);
			assert(e.sections.Duration.length);
			assert(e.review.includes('Cold Eclipse'));
		}
	});
	it('keeps the impact list synchronized with the battle move flags', () => {
		const { Dex } = require('../../dist/sim');
		const gravity = publicFieldGuide().entries.find(e => e.id === 'gravity');
		for (const move of Dex.moves.all().filter(m => m.flags.gravityboost))
			assert(gravity.sections['Impact moves'][0].includes(move.name));
	});
	it('documents current Trick Room exceptions and Magic Room walls', () => {
		const entries = publicFieldGuide().entries;
		assert(
			entries
				.find(e => e.id === 'trickroom')
				.sections.Duration.join(' ')
				.includes('Amplifield Rock does not extend')
		);
		const magic = JSON.stringify(entries.find(e => e.id === 'magicroom').sections);
		assert(magic.includes('Arenite Wall'));
		assert(magic.includes('Atlantis Wall'));
	});
});

describe('Player-facing Field Notes', () => {
	it('includes transitions for every field and component rows without general ability descriptions', () => {
		const entries = publicFieldGuide().entries.filter(e => e.kind === 'field');
		for (const entry of entries) {
			assert(entry.sections.Transitions.length, entry.id);
			for (const row of entry.referenceDetails.abilities || []) assert.equal(row.generalSummary, '');
		}
		const den = entries.find(e => e.id === 'dragonsdenterrain');
		const names = den.referenceDetails.abilities.map(row => row.name);
		assert(names.includes('Magma Armor'));
		assert(names.includes('Dragonize'));
		assert(!names.includes('Atrocity'));
		assert(!names.includes('Blazing Monarch'));
		assert(!names.includes('Unbound Blaze'));
		assert.equal(names.filter(name => name === 'White Smoke').length, 1);
	});
	it('lists every shared cooling move with its current field-specific result', () => {
		const { FieldCoolingMoves } = require('../../dist/data/field-cooling');
		for (const id of ['dragonsdenterrain', 'volcanicterrain']) {
			const entry = publicFieldGuide().entries.find(e => e.id === id);
			for (const [move, strength] of Object.entries(FieldCoolingMoves)) {
				const row = entry.referenceDetails.moves.find(r => r.id === move);
				assert(row, move);
				assert(entry.sections.Transitions.join(' ').includes(row.name), row.name);
				assert.match(
					row.fieldEffects.join(' '),
					id === 'volcanicterrain' || strength === 2 ? /Cave/ : /Volcanic/
				);
			}
		}
	});
	it('keeps programming terms out of all field effects and interaction notes', () => {
		for (const entry of publicFieldGuide().entries) {
			const text = [
				entry.review,
				...Object.values(entry.sections).flat(),
				...Object.values(entry.referenceDetails || {}).flatMap(rows =>
					rows.flatMap(row => row.fieldEffects)
				),
			].join(' ');
			assert(
				!/\b(handler|callback|helper|implementation|indexed|volatile|code)\b/i.test(text),
				entry.id
			);
		}
	});
	it('explains Dragon Den cooling routes in Field Notes', () => {
		const sections = publicFieldGuide().entries.find(e => e.id === 'dragonsdenterrain').sections;
		assert.match(sections.Transitions.join(' '), /Volcanic.*two cooling uses.*Surf.*Muddy Water/);
		assert.match(
			sections.Transitions.join(' '),
			/Cave immediately.*Glaciate.*Hydro Vortex.*Oceanic Operetta.*Subzero Slammer/
		);
		assert.match(sections.Transitions.join(' '), /Sparkling Aria/);
	});
});

describe('Mountain chain Field Notes', () => {
	const guide = publicFieldGuide();
	for (const id of ['skyterrain', 'mountainterrain', 'snowymountainterrain', 'volcanictopterrain']) {
		it('uses the correct local wind rules and transition routes for ' + id, () => {
			const field = guide.entries.find(f => f.id === id);
			const text = Object.values(field.sections).flat().join(' ');
			assert.doesNotMatch(text, /Gale Wings gives all moves|charge the next Electric/i);
			assert.match(text, /Terrain Pulse doubles/);
			assert.match(text, /2.25× when both apply/);
			assert.match(text, /Razor Wind keeps its field bonuses/);
			const list = field.sections['Boosts and general effects'].find(s => s.startsWith('Wind moves include'));
			assert.match(list, /Heavenly Wing and Airstream Assault/);
			assert.doesNotMatch(list, /Razor Wind/);
			assert.match(text, /Wind Rider.*Attack.*Wind Power.*Sp. Atk/);
			assert.equal(field.sections.Moves.filter(line => line.includes('Vorpal Blade')).length, 1);
			assert(field.transitions.incoming.length && field.transitions.outgoing.length);
			const destination = dest => field.transitions.outgoing.find(row => row.to === dest);
			if (id === 'skyterrain') {
				assert.match(text, /no turn-end boosts/);
				assert.match(text, /2 grounding points|two points/i);
				assert.match(text, /consecutive turns of sandstorm/);
				assert.match(text, /Heavy Slam, Anchor Shot and Thousand Waves/);
				assert.match(destination('mountainterrain').trigger, /Ingrain.*Thousand Arrows.*Smack Down.*Grav Apple.*Gravity/);
			} else {
				assert.match(text, /Silver Wind.*Ethereal Tempest/);
				assert.match(destination('skyterrain').trigger, /Fly, Bounce/);
			}
			if (id === 'volcanictopterrain') {
				assert.match(destination('mountainterrain').trigger, /Mountain Gale/);
				assert.doesNotMatch(destination('mountainterrain').trigger, /Surf|Water|Operetta/);
				assert.match(text, /150 BP special Fire/);
			}
		});
	}
});
