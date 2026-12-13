'use strict';
const assert = require('node:assert/strict');
const { Dex } = require('../../dist/sim');
const { SignaturePassiveDescriptions } = require('../../dist/data/signature-passive-data');

describe('Current catalog descriptions', () => {
	function check(id, entry) {
		assert(entry.shortDesc?.trim() && entry.shortDesc.length <= 100, id);
		assert(entry.desc?.trim(), id);
		assert.doesNotMatch(entry.shortDesc, /undefined|\[object Object\]|\.\.\.|…|\bTODO\b/i, id);
	}
	it('provides complete concise item and ability summaries', () => {
		for (const entry of [...Dex.items.all(), ...Dex.abilities.all()]) check(entry.id, entry);
	});
	it('covers each assigned passive, including standalone overrides', () => {
		for (const species of Dex.species.all()) {
			for (const name of species.passives || []) {
				const id = Dex.toID(name);
				check(id, SignaturePassiveDescriptions[id] || Dex.abilities.get(id));
			}
		}
	});
	it('keeps field durations consistent in PULSE summaries and full rules', () => {
		for (const id of ['pulsewaste', 'pulsetriad', 'pulseeruption']) {
			const ability = Dex.abilities.get(id);
			assert.match(ability.shortDesc, /3 turns/);
			assert.match(ability.desc, /exactly 3 turns/);
		}
	});
	it('preserves alternate evolutions, specific item benefits and Pressure payoffs', () => {
		assert.match(Dex.items.get('torterranite').shortDesc, /Torterra X or Mega Torterra Y/);
		assert.match(Dex.items.get('primordialorb').desc, /Dragon, Electric, Ice, Rock and Steel.*50%/);
		assert.match(Dex.abilities.get('ironvise').shortDesc, /heal 1\/4 HP and cure burn/);
		assert.equal(Dex.abilities.get('froststalker').desc.match(/slicing moves/gi).length, 1);
	});
});
