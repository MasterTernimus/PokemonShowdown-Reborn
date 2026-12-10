'use strict'; const assert = require('assert').strict, { Dex } = require('../../../dist/sim'); let battle;
const stats = { mightyena: [90, 115, 80, 75, 80, 110], mightyenadeso: [90, 115, 80, 75, 80, 110], mightyenagrim: [90, 115, 80, 75, 80, 110], mightyenamega: [90, 140, 105, 85, 100, 130], mightyenamegagrim: [90, 140, 105, 85, 100, 130], cinccino: [75, 105, 75, 70, 75, 120], cinccinodeso: [75, 105, 75, 70, 75, 120], toxicroak: [83, 115, 70, 105, 70, 92], toxicroakdeso: [83, 115, 70, 105, 70, 92] };
describe('Approved roster spreads and passives', () => {
	afterEach(() => { battle?.destroy(); battle = null; });
	for (const [id, values] of Object.entries(stats))it(id + ' exact spread and passive', () => {
		const s = Dex.species.get(id);
		assert.deepEqual(Object.values(s.baseStats), values);
		assert.equal(s.bst, values.reduce((sum, stat) => sum + stat, 0));
		assert.deepEqual(s.passives, [id.includes('mega') ? 'darkaura' : id.startsWith('mightyena') ? 'rivalry' : id.startsWith('cinccino') ? 'shielddust' : 'misalignedstars']);
	});
});
