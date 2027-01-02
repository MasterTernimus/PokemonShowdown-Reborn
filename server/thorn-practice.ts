import { toID } from '../sim/dex';
import { THORN_PRACTICE_VERSION } from './battle-engine-guard';
import type { RoomBattle, RoomBattlePlayer } from './room-battle';

const rivals = new Set(['fellnao', 'silentledger']);
const rivalChance = 0.3;

// Only the simulator can say whether a complete side's choices were accepted.
export function practiceReport(battle: Battle, slot: 'p1' | 'p2') {
	const side = battle[slot];
	if (battle.ended || battle.requestState !== 'move' || !side?.activeRequest ||
		side.choice.error || side.choice.actions.length !== side.active.length || !side.foe.activeRequest) return null;
	return side.choice.actions.map(a => {
		if (a.choice === 'switch') return { switch: a.target?.species.id };
		if (a.choice !== 'move') return null;
		return { move: toID(a.zmove || a.maxMove || a.moveid), target: a.targetLoc || 0 };
	});
}

export class ThornPractice {
	private player = '';
	private bot = '';
	private chance = 0;
	private sampledTurn = -1;
	private reading = false;
	private held = 0;
	private fallback?: ReturnType<typeof setTimeout>;

	private readonly random: () => number;
	constructor(random = Math.random) {
		this.random = random;
	}

	private seats(b: RoomBattle) {
		if (b.ended || b.rated || b.room.rated || b.room.tour || b.challengeType !== 'challenge' ||
			b.options.inputLog || b.options.isBestOfSubBattle || b.players.length !== 2 ||
			!['singles', 'doubles'].includes(b.gameType || '') || !b.engineIdentity) return;
		const bot = b.playerTable.infellible || b.playerTable.aoleaf;
		const human = b.players.find(p => p !== bot);
		if (!bot || !['infellible', 'aoleaf'].includes(bot.id) || !bot.getUser()?.registered || !human?.id ||
			['aoleaf', 'infellible'].includes(human.id) ||
			(bot.id === 'aoleaf' && rivals.has(human.id))) return;
		if (this.bot && (bot.slot !== this.bot || human.id !== this.player)) return;
		return { bot, human };
	}
	open(b: RoomBattle, user: User, mood = '') {
		const pair = this.seats(b);
		if (!pair || pair.bot.getUser() !== user || pair.bot.request.isWait ||
			!JSON.parse(pair.bot.request.request || 'null')?.teamPreview) return;
		// Infellible can lower an automatic read rate for a linked account during preview.
		// A duplicate command can never raise it or reroll a turn.
		if (pair.bot.id === 'infellible') {
			if (mood === 'partial' || rivals.has(pair.human.id)) this.chance = rivalChance;
			else if (!this.bot) this.chance = 1;
		} else {
			if (this.bot) return;
			this.chance = mood === 'champion' ? 0.1 : mood === 'nightmare' ? 0.2 : mood === 'unfair' ? 0.3 : 0;
		}
		if (!this.chance) return;
		this.bot = pair.bot.slot;
		this.player = pair.human.id;
	}
	reset(b: RoomBattle) {
		if (this.held) this.finish(b, this.held, null);
		this.bot = this.player = '';
		this.reading = false;
		this.sampledTurn = -1;
	}
	holding(p: RoomBattlePlayer) {
		return !!this.held && p.slot === this.bot && p.request.rqid === this.held;
	}
	prepare(b: RoomBattle, p: RoomBattlePlayer, request: any) {
		if (!request.teamPreview && (!request.active || request.wait || !this.bot)) return;
		const pair = this.seats(b);
		if (!pair) return;
		if (request.teamPreview) {
			// A verified Infellible match requires reads from turn one. No extra socket round trip.
			if (p === pair.bot && p.id === 'infellible' && !this.bot &&
				b.options.engineGuardIntent?.lease.thornPracticeVersion === THORN_PRACTICE_VERSION) {
				this.chance = rivals.has(pair.human.id) ? rivalChance : 1;
				this.bot = p.slot;
				this.player = pair.human.id;
			}
			if (p === pair.bot) request[p.id === 'infellible' ? 'thornAvailable' : 'leafAvailable'] = true;
			return;
		}
		// The room receives |turn| before either side's request. Reuse one draw
		// across both seats, both doubles slots and corrections to invalid moves.
		if (this.sampledTurn !== b.turn) {
			this.sampledTurn = b.turn;
			this.reading = this.chance === 1 || this.random() < this.chance;
		}
		if (!this.reading) return;
		if (p === pair.human) {
			request.noCancel = true;
			return;
		}
		this.clear();
		if (!request.update) this.held = request.rqid;
	}
	locked(p: RoomBattlePlayer) {
		return this.reading && p.id === this.player && !!p.request.choice &&
			p.request.isWait === true && !!JSON.parse(p.request.request || 'null')?.active;
	}
	submitted(b: RoomBattle, p: RoomBattlePlayer) {
		if (!this.held || !this.locked(p)) return;
		if (!this.seats(b)) return this.finish(b, this.held, null);
		clearTimeout(this.fallback);
		const held = this.held;
		this.fallback = setTimeout(() => this.finish(b, held, null), 3000).unref();
		void b.stream.write('>thornpractice ' + p.slot + ' ' + String(held) + ' read');
	}
	finish(b: RoomBattle, rqid: number, report: unknown) {
		if (!this.held || rqid !== this.held) return;
		const bot = b.players.find(p => p.slot === this.bot);
		this.clear();
		if (!bot || b.ended || bot.request.rqid !== rqid || bot.request.isWait) return;
		const pair = this.seats(b);
		const request = JSON.parse(bot.request.request);
		if (pair && this.locked(pair.human) && Array.isArray(report) && report.length === request.active.length) {
			request[bot.id === 'infellible' ? 'thornPractice' : 'leafRead'] = report;
		}
		// Reconnects and replays retain the ordinary request only.
		bot.sendRoom('|request|' + JSON.stringify(request));
	}
	cancelDeadline(rqid: number) {
		if (rqid === this.held) clearTimeout(this.fallback);
	}
	clear() {
		this.cancelDeadline(this.held);
		this.held = 0;
	}
}
