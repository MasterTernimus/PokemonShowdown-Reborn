'use strict';
const assert = require('node:assert/strict');
const { runTraining } = require('../../dist/server/training');
const { queryCalculator } = require('../../dist/server/custom-calculator');

describe('Private training', () => {
	const setup = {
		format: 'gen9nofielddoublesbattle', seed: 4, history: [],
		teams: ['Chandelure\nAbility: World in Ashes\n- Heat Wave\n\nMew\n- Splash', 'Blissey\n- Splash\n\nSnorlax\n- Splash'],
	};
	const step = state => state.sides.map(side => side.options.map(list => list[0].choice));
	it('plays both sides with real spread and burn effects, replays and undoes deterministically', () => {
		const start = runTraining(setup);
		assert.equal(start.turn, 1);
		const history = [step(start)];
		const next = runTraining({ ...setup, history });
		assert.equal(next.turn, 2);
		assert(next.sides[0].party[0].effects.includes('thegreatfire'));
		assert(next.sides[1].party.every(p => p.hp < p.maxhp));
		assert.deepEqual(runTraining({ ...setup, history }).sides, next.sides);
		assert.deepEqual(runTraining(setup).sides, start.sides);
		assert.equal(runTraining({ ...setup, history: [...history, step(next)] }).turn, 3);
	});
	it('supports active choices, a switch, and a Mega Evolution in singles', () => {
		const input = { ...setup, format: 'gen9nofieldsinglesgame',
			teams: ['Absol @ Absolite Z\nAbility: Pressure\n- Night Slash\n\nMew\n- Splash', 'Snorlax\n- Splash'] };
		const state = runTraining(input);
		const mega = state.sides[0].options[0].find(o => o.choice.includes('mega'));
		assert(mega);
		const evolved = runTraining({ ...input, history: [[[mega.choice], ['move 1']]] });
		assert(evolved.log.some(line => line.includes('Crimson Carve')));
		const switched = runTraining({ ...input, history: [[['switch 2'], ['move 1']]] });
		assert.equal(switched.sides[0].party[0].name, 'Mew');
	});
	it('rejects invented commands, unknown sets, unsupported formats and overlong histories', () => {
		assert.throws(() => runTraining({ ...setup, history: [[['move 9', 'pass'], []]] }), /unavailable/);
		assert.throws(() => runTraining({ ...setup, format: 'gen9customgame' }), /Invalid/);
		assert.throws(() => runTraining({ ...setup, teams: ['UnknownSpecies\n- Splash', 'Mew'] }), /Choose|Unknown/);
		assert.throws(() => runTraining({ ...setup, history: Array(41).fill([]) }), /Invalid/);
	});
	it('starts and plays a turn with small teams on every training field, including Doubles Chessboard', function () {
		this.timeout(30000);
		const { calculatorFormats } = require('../../dist/sim/custom-calculator');
		for (const format of calculatorFormats().filter(f => f.gameType !== 'freeforall')) {
			const input = { ...setup, format: format.id };
			const start = runTraining(input);
			assert.equal(start.turn, 1, format.id);
			const next = runTraining({ ...input, history: [step(start)] });
			assert(next.turn >= 1 && next.log.some(line => line.startsWith('|move|')), format.id);
		}
	});
	it('uses the isolated calculator worker', async function () {
		this.timeout(20000);
		const result = await queryCalculator(JSON.stringify({ training: true, ...setup }));
		assert.equal(result.turn, 1, result.error);
		assert(result.training);
	});
});
