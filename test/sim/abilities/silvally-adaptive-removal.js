'use strict';
const assert = require('assert').strict, { Dex } = require('../../../dist/sim');
describe('Silvally Adaptive Cycle selection removal', () => {
	it('all eighteen forms retain four valid choices and no Adaptive Cycle', () => {
		const forms = Dex.species.all().filter(s => s.baseSpecies === 'Silvally');
		assert.equal(forms.length, 18);
		for (const s of forms) {
			assert.deepEqual(s.abilities, { 0: 'RKS System', 1: 'Adaptive Arsenal', H: 'Memory Leak', S: 'Patchwork Heart' }, s.id);
			for (const a of Object.values(s.abilities))assert(Dex.abilities.get(a).exists);
		}
	});
	it('keeps the ability and its other selected holders intact', () => { assert(Dex.abilities.get('Adaptive Cycle').exists); for (const id of ['kecleon', 'stunfisk', 'stunfiskgalar'])assert.equal(Dex.species.get(id).abilities[id === 'kecleon' ? '1' : id === 'stunfisk' ? 'S' : 'H'], 'Adaptive Cycle'); });
});
