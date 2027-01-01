'use strict';
const assert = require('assert').strict;
const { LeafPractice } = require('../../dist/server/leaf-practice');
const { RoomBattle, RoomBattleStream, RoomBattleTimer } = require('../../dist/server/room-battle');

describe('Leaf practice consent and private choices', () => {
	let stream;
	afterEach(() => stream?.destroy());
	function fixture(doubles = false, botFirst = false, random = () => 0.2) {
		const make = (id, slot) => {
			const user = { id, registered: true };
			return { slot, id, user, getUser: () => user, messages: [], sendRoom(s) { this.messages.push(s); } };
		};
		const human = make('alice', botFirst ? 'p2' : 'p1'), bot = make('aoleaf', botFirst ? 'p1' : 'p2');
		const practice = new LeafPractice(random);
		const b = { room: { add() {}, update() {} }, roomid: 'battle-practice-1', gameType: doubles ? 'doubles' : 'singles',
			challengeType: 'challenge', options: {}, players: botFirst ? [bot, human] : [human, bot], engineIdentity: {},
			playerTable: { alice: human, aoleaf: bot }, p1: botFirst ? bot : human, p2: botFirst ? human : bot,
			leafPractice: practice, rqid: 0, requestCount: 0, turn: 0, timer: { nextRequest() {} }, checkActive() {} };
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
		const select = mode => practice.select(b, human.user, mode);
		const begin = mode => {
			practice.open(b, bot.user, mode === 'scout' ? 'normal' : mode);
			if (mode === 'scout') assert(select(mode));
			choose(bot, 'default');
			choose(human, 'default');
			assert.equal(b.turn, 1);
		};
		const request = p => JSON.parse(p.messages.filter(s => s.startsWith('|request|')).at(-1).slice(9));
		return { human, bot, b, practice, begin, select, choose, request };
	}
	it('accepts one mood only from the registered practice bot and sends no picker', () => {
		const { b, bot, human, practice, select } = fixture();
		for (const patch of [{ rated: 1 }, { challengeType: 'challengeofficial' }, { challengeType: 'tour' },
			{ gameType: 'freeforall' }, { room: { tour: {} } }, { engineIdentity: null }, { options: { inputLog: 'replay' } }]) {
			practice.open({ ...b, ...patch }, bot.user, 'unfair');
			assert.equal(practice.mode, 'adaptive');
		}
		bot.user.registered = false;
		practice.open(b, bot.user, 'unfair');
		bot.user.registered = true;
		practice.open(b, human.user, 'unfair');
		practice.open(b, bot.user, 'unknown');
		assert.equal(practice.mode, 'adaptive');
		practice.open(b, bot.user, 'expert');
		practice.open(b, bot.user, 'unfair');
		assert(!select('random'));
		assert(!practice.select(b, { id: 'spectator' }, 'off'));
		assert.equal(practice.mode, 'expert');
		assert(!human.messages.some(s => /Roll mood|read chance|leaf-practice|leaf-turn/.test(s)));
		assert(select('off'));
		assert.equal(practice.mode, 'adaptive');
	});
	it('normal stays public, keeps undo, and never holds the bot', () => {
		const { begin, request, bot, human, practice } = fixture();
		begin('normal');
		assert(!practice.holding(bot));
		assert.deepEqual(request(bot).leafPractice, { mode: 'normal' });
		assert(!request(human).leafPractice);
		assert(!request(human).noCancel);
	});
	it('random mood is stable, the odds are sampled once per turn and a miss is blind', () => {
		const rolls = [0.39, 0.4];
		const { begin, select, request, human, bot, practice, choose } = fixture(false, true, () => rolls.shift());
		begin('expert');
		assert.equal(practice.mode, 'expert');
		assert(!select('random'));
		choose(human, 'move 1');
		assert.deepEqual(request(bot).leafPractice.report, [{ move: 'protect', target: 0 }]);
		choose(bot, 'move 2');
		choose(human, 'move 2');
		assert(!request(bot).leafPractice);
		assert.equal(rolls.length, 0);
	});
	it('releases only valid choices, refuses undo or overwrite and never logs the report', () => {
		const { b, begin, bot, human, choose, request, practice } = fixture();
		begin('unfair');
		assert(request(human).noCancel);
		assert(practice.holding(bot));
		choose(human, 'move 9');
		assert(practice.holding(bot));
		choose(human, 'switch 3');
		assert(!practice.holding(bot));
		assert.deepEqual(request(bot).leafPractice.report, [{ switch: 'garchomp' }]);
		RoomBattle.prototype.undoForPlayer.call(b, human, 'undo');
		choose(human, 'move 1');
		assert.equal(human.request.choice, 'switch 3');
		assert(!stream.battle.inputLog.join('').includes('leafpractice'));
		assert(!bot.request.request.includes('leafPractice'));
		assert(!human.messages.some(m => m.includes('"report"')));
	});
	it('uses a single read for two locked actions including explicit target', () => {
		const { begin, request, bot, human, choose } = fixture(true, true);
		begin('unfair');
		choose(human, 'move 2 2, move 1');
		assert.deepEqual(request(bot).leafPractice.report, [{ move: 'icebeam', target: 2 }, { move: 'protect', target: 0 }]);
	});
	it('does not expose practice information on a declined or changed seat', () => {
		const { begin, request, bot, human, choose, practice, b } = fixture();
		begin('unfair');
		practice.reset(b);
		assert(!practice.holding(bot));
		choose(human, 'move 1');
		assert(!request(bot).leafPractice);
		assert.equal(practice.mode, 'adaptive');
	});
	it('sends no difficulty notices or turn notes when playing', () => {
		const { bot, human, choose, begin } = fixture();
		begin('unfair');
		choose(human, 'move 2');
		choose(bot, 'move 1');
		assert(!human.messages.some(s => /leaf-practice|leaf-turn|Previous turn|read chance|button/.test(s)));
	});
	it('handles a guarded simulator request without consuming or replacing the engine token', async () => {
		const { captureEngineSnapshot } = require('../../dist/server/battle-engine-snapshot');
		const { BattleEngineStreamControl } = require('../../dist/server/battle-engine-stream');
		const root = require('path').resolve(__dirname, '../..');
		const snapshot = captureEngineSnapshot(root, root + '/config/battle-engine-identity.json');
		const identity = snapshot.identity;
		stream = new RoomBattleStream();
		const frames = [];
		stream.push = s => frames.push(s);
		stream.engineControl = new BattleEngineStreamControl(snapshot, stream.push, battle => { stream.battle = battle; }, () => assert.fail('snapshot rejected'));
		const guarded = (command, slot, requestToken) => stream._write('>engineguard ' + JSON.stringify({ identity, command, slot, requestToken }));
		const tick = () => new Promise(resolve => { setImmediate(resolve); });
		guarded('>start ' + JSON.stringify({ formatid: 'gen9nofieldsinglesgame', seed: [1, 2, 3, 4] }));
		for (const slot of ['p1', 'p2']) stream._write('>player ' + slot + ' ' + JSON.stringify({ name: slot,
			team: Teams.pack([{ species: 'Mew', ability: 'Pressure', moves: ['Protect', 'Ice Beam'] }]) }));
		await tick();
		const botRequest = () => JSON.parse(frames.filter(f => f.startsWith('sideupdate\np2\n|request|')).at(-1).split('|request|')[1]);
		if (botRequest().teamPreview) {
			stream._write('>p1 team 1');
			guarded('>p2 team 1', 'p2', botRequest().engineRequestToken);
			await tick();
		}
		const token = botRequest().engineRequestToken;
		stream._write('>p1 move 2');
		stream._write('>leafpractice p1 6 read');
		assert(frames.includes('leafpractice\n6\n[{"move":"icebeam","target":0}]'));
		guarded('>p2 move 1', 'p2', token);
		await tick();
		assert.equal(stream.battle.turn, 2);
		assert.notEqual(botRequest().engineRequestToken, token);
		assert(!frames.some(f => f.includes('|error|')));
	});
	it('keeps the bot clock stopped until a read is available', () => {
		const { begin, b, bot, human, choose } = fixture();
		begin('hard');
		const timer = { battle: b, timerRequesters: new Set(['alice']), checkTimeout: () => true };
		for (const p of b.players) Object.assign(p, { knownActive: true, secondsLeft: 100, turnSecondsLeft: 100 });
		RoomBattleTimer.prototype.nextTick.call(timer);
		assert.equal(bot.secondsLeft, 100);
		assert.equal(human.secondsLeft, 95);
		choose(human, 'move 1');
		RoomBattleTimer.prototype.nextTick.call(timer);
		assert.equal(bot.secondsLeft, 95);
		assert.equal(human.secondsLeft, 95);
	});
	it('Scout has active sets only, with no locked selection or switch destination', () => {
		const { begin, request, bot, human, choose } = fixture();
		begin('scout');
		choose(human, 'switch 3');
		assert.deepEqual(request(bot).leafPractice.report, [{ moves: ['protect', 'icebeam'], ability: 'pressure', item: 'leftovers' }]);
	});
});
