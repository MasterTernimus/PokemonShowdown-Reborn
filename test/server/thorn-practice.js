'use strict';
const assert = require('assert').strict;
const { ThornPractice } = require('../../dist/server/thorn-practice');
const { RoomBattle, RoomBattleStream, RoomBattleTimer } = require('../../dist/server/room-battle');

describe('Thorn direct challenge precognition', () => {
	let stream;
	afterEach(() => stream?.destroy());
	function fixture(doubles = false, botFirst = false, botId = 'infellible', random = Math.random, opponent = 'alice', verified = false) {
		const make = (id, slot) => {
			const user = { id, registered: true };
			return { slot, id, user, getUser: () => user, messages: [], sendRoom(s) { this.messages.push(s); } };
		};
		const human = make(opponent, botFirst ? 'p2' : 'p1'), bot = make(botId, botFirst ? 'p1' : 'p2');
		const practice = new ThornPractice(random);
		const b = { room: { add() {}, update() {} }, roomid: 'battle-practice-1', gameType: doubles ? 'doubles' : 'singles',
			challengeType: 'challenge', options: {}, players: botFirst ? [bot, human] : [human, bot], engineIdentity: {},
			playerTable: { [opponent]: human, [botId]: bot }, p1: botFirst ? bot : human, p2: botFirst ? human : bot,
			thornPractice: practice, rqid: 0, requestCount: 0, turn: 0, timer: { nextRequest() {} }, checkActive() {} };
		if (verified) b.options.engineGuardIntent = { lease: { thornPracticeVersion: 2 } };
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
		const begin = mood => {
			assert(request(bot)[botId === 'infellible' ? 'thornAvailable' : 'leafAvailable']);
			assert(!request(human).thornAvailable && !request(human).leafAvailable);
			practice.open(b, bot.user, mood);
			choose(bot, 'default');
			choose(human, 'default');
			assert.equal(b.turn, 1);
		};
		const request = p => JSON.parse(p.messages.filter(s => s.startsWith('|request|')).at(-1).slice(9));
		return { human, bot, b, practice, begin, choose, request };
	}
	for (const [mood, chance] of Object.entries({ normal: 0, hard: 0, expert: 0, champion: 0.1, nightmare: 0.2, unfair: 0.3 })) {
		for (const doubles of [false, true]) {
			it(`samples Leaf's ${mood} chance once per ${doubles ? 'doubles' : 'singles'} turn`, () => {
				let rolls = 0;
				const { human, bot, b, practice, begin, choose, request } = fixture(doubles, doubles, 'aoleaf',
					() => ++rolls === 1 ? Math.max(0, chance - 0.001) : chance);
				begin(mood);
				assert.equal(rolls, chance ? 1 : 0);
				assert.equal(practice.holding(bot), !!chance);
				if (!chance) return;
				assert(request(human).noCancel);
				choose(human, 'move 9');
				assert(practice.holding(bot));
				choose(human, doubles ? 'move 2 2, move 1' : 'move 2');
				const expected = doubles ? [{ move: 'icebeam', target: 2 }, { move: 'protect', target: 0 }] :
					[{ move: 'icebeam', target: 0 }];
				assert.deepEqual(request(bot).leafRead, expected);
				assert(!request(bot).thornPractice && !bot.request.request.includes('leafRead'));
				assert(!human.messages.some(s => s.includes('leafRead')));
				assert.equal(rolls, 1);
				choose(bot, doubles ? 'move 1, move 1' : 'move 1');
				assert.equal(b.turn, 2);
				assert.equal(rolls, 2);
				assert(!practice.holding(bot) && !request(bot).leafRead && !request(human).noCancel);
				choose(human, 'default');
				assert(!practice.locked(human));
			});
		}
	}
	for (const name of ['fellnao', 'silentledger']) {
		for (const doubles of [false, true]) {
			it(`rolls once per turn at 30% against ${name} in ${doubles ? 'doubles' : 'singles'}`, () => {
				let rolls = 0;
				const { human, bot, practice, choose, request, b } = fixture(doubles, doubles, 'infellible',
					() => ++rolls === 1 ? 0.29999 : 0.30, name, true);
				assert(request(bot).thornAvailable);
				practice.open(b, bot.user);
				choose(bot, 'default');
				choose(human, 'default');
				assert(practice.holding(bot));
				assert(request(human).noCancel);
				choose(human, 'move 9');
				assert.equal(rolls, 1);
				choose(human, doubles ? 'move 2 2, move 1' : 'move 2');
				assert.equal(request(bot).thornPractice[0].move, 'icebeam');
				assert(!request(human).thornPractice);
				choose(bot, doubles ? 'move 1, move 1' : 'move 1');
				assert.equal(rolls, 2);
				assert(!practice.holding(bot) && !request(bot).thornPractice && !request(human).noCancel);
				choose(human, 'default');
				assert(!practice.locked(human));
			});
		}
		it(`keeps Leaf on public information against ${name}`, () => {
			const { b, bot, practice, request } = fixture(false, false, 'aoleaf', () => 0, name);
			assert(!request(bot).leafAvailable);
			practice.open(b, bot.user, 'unfair');
			assert(!practice.bot);
		});
	}
	it('can lower the read rate for a linked rival at preview, without allowing an upgrade', () => {
		const { b, bot, practice, begin, human, request } = fixture(false, true, 'infellible', () => 0.3, 'linked', true);
		practice.open(b, bot.user, 'partial');
		begin();
		assert(!practice.holding(bot) && !request(human).noCancel);
	});
	it('keeps full reads for other players even with the highest random draw', () => {
		const { b, bot, practice, begin, human, request } = fixture(true, true, 'infellible', () => 0.999, 'alice', true);
		practice.open(b, human.user, 'partial');
		begin();
		practice.open(b, bot.user, 'partial');
		assert(practice.holding(bot) && request(human).noCancel);
		assert.equal(practice.chance, 1);
	});
	it('requires the registered bot, eligible opponent, and a direct practice battle', () => {
		const { b, bot, human, practice, choose } = fixture();
		for (const patch of [{ rated: 1 }, { challengeType: 'challengeofficial' }, { challengeType: 'tour' },
			{ gameType: 'freeforall' }, { room: { tour: {} } }, { engineIdentity: null }, { options: { inputLog: 'replay' } }]) {
			practice.open({ ...b, ...patch }, bot.user);
			assert(!practice.bot);
		}
		for (const id of ['infellible', 'aoleaf']) {
			human.id = id;
			practice.open(b, bot.user);
			assert(!practice.bot);
		}
		human.id = 'alice';
		bot.user.registered = false;
		practice.open(b, bot.user);
		bot.user.registered = true;
		practice.open(b, human.user);
		choose(bot, 'default');
		choose(human, 'default');
		assert(!practice.holding(bot));
	});
	it('releases only valid choices, refuses undo or overwrite and never logs the report', () => {
		const { b, begin, bot, human, choose, request, practice } = fixture();
		begin();
		assert(request(human).noCancel);
		assert(practice.holding(bot));
		choose(human, 'move 9');
		assert(practice.holding(bot));
		choose(human, 'switch 3');
		assert(!practice.holding(bot));
		assert.deepEqual(request(bot).thornPractice, [{ switch: 'garchomp' }]);
		RoomBattle.prototype.undoForPlayer.call(b, human, 'undo');
		choose(human, 'move 1');
		assert.equal(human.request.choice, 'switch 3');
		assert(!stream.battle.inputLog.join('').includes('thornpractice'));
		assert(!bot.request.request.includes('thornPractice'));
		assert(!human.messages.some(m => m.includes('"report"')));
	});
	it('uses a single read for two locked actions including explicit target', () => {
		const { begin, request, bot, human, choose } = fixture(true, true);
		begin();
		choose(human, 'move 2 2, move 1');
		assert.deepEqual(request(bot).thornPractice, [{ move: 'icebeam', target: 2 }, { move: 'protect', target: 0 }]);
	});
	it('does not expose practice information on a declined or changed seat', () => {
		const { begin, request, bot, human, choose, practice, b } = fixture();
		begin();
		practice.reset(b);
		assert(!practice.holding(bot));
		choose(human, 'move 1');
		assert(!request(bot).thornPractice);
		assert(!practice.bot);
	});
	it('sends no difficulty notices or turn notes when playing', () => {
		const { bot, human, choose, begin } = fixture();
		begin();
		choose(human, 'move 2');
		choose(bot, 'move 1');
		assert(!human.messages.some(s => /thorn-practice|leaf-turn|Previous turn|read chance|button/.test(s)));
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
		stream._write('>thornpractice p1 6 read');
		assert(frames.includes('thornpractice\n6\n[{"move":"icebeam","target":0}]'));
		guarded('>p2 move 1', 'p2', token);
		await tick();
		assert.equal(stream.battle.turn, 2);
		assert.notEqual(botRequest().engineRequestToken, token);
		assert(!frames.some(f => f.includes('|error|')));
	});
	it('keeps the bot clock stopped until a read is available', () => {
		const { begin, b, bot, human, choose } = fixture();
		begin();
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
});
