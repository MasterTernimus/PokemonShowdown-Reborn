'use strict';
const assert = require('assert').strict;
const { RoomBattle, RoomBattleStream } = require('../../dist/server/room-battle');

describe('Public bot challenges', () => {
	let stream;
	afterEach(() => stream?.destroy());
	function fixture(doubles = false, botFirst = false) {
		const make = (id, slot) => {
			const user = { id, registered: true };
			return { slot, id, user, getUser: () => user, messages: [], sendRoom(s) { this.messages.push(s); } };
		};
		const human = make('alice', botFirst ? 'p2' : 'p1'), bot = make('aoleaf', botFirst ? 'p1' : 'p2');
		const b = { room: { add() {}, update() {} }, roomid: 'battle-practice-1', gameType: doubles ? 'doubles' : 'singles',
			challengeType: 'challenge', options: {}, players: botFirst ? [bot, human] : [human, bot], engineIdentity: {},
			playerTable: { alice: human, aoleaf: bot }, p1: botFirst ? bot : human, p2: botFirst ? human : bot,
			rqid: 0, requestCount: 0, turn: 0, timer: { nextRequest() {} }, checkActive() {} };
		stream = b.stream = new RoomBattleStream();
		stream.push = frame => {
			if (typeof frame === 'string') RoomBattle.prototype.receive.call(b, frame.split('\n'));
			return true;
		};
		const write = s => stream._write(s);
		const choose = (p, s) => RoomBattle.prototype.chooseForPlayer.call(b, p, s);
		write('>start ' + JSON.stringify({ formatid: doubles ? 'gen9doublesnewworld' : 'gen9newworld' }));
		for (const p of b.players) write('>player ' + p.slot + ' ' + JSON.stringify({ name: p.id,
			team: ['Mew', 'Milotic', 'Garchomp'].map(species => ({ species, moves: ['Protect', 'Ice Beam'], ability: 'Pressure', item: 'Leftovers' })) }));
		const request = p => JSON.parse(p.messages.filter(s => s.startsWith('|request|')).at(-1).slice(9));
		return { human, bot, b, choose, request };
	}
	for (const doubles of [false, true]) {
		for (const botFirst of [true, false]) {
			it(`keeps choices private in ${doubles ? 'doubles' : 'singles'} with Leaf as ${botFirst ? 'p1' : 'p2'}`, () => {
				const { human, bot, b, choose, request } = fixture(doubles, botFirst);
				choose(bot, 'default');
				choose(human, 'default');
				assert.equal(b.turn, 1);
				assert(!request(human).noCancel);
				assert(!request(bot).leafPractice);
				const sent = bot.messages.length;
				choose(human, doubles ? 'move 2 1, move 1' : 'switch 3');
				assert.equal(bot.messages.length, sent);
				RoomBattle.prototype.undoForPlayer.call(b, human, 'undo');
				assert.equal(human.request.isWait, false);
				choose(human, 'default');
				choose(bot, 'default');
				assert.equal(b.turn, 2);
				assert(!bot.messages.some(m => m.includes('leafPractice')));
			});
		}
	}
});
