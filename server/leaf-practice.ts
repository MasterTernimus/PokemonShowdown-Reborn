import { toID } from '../sim/dex';
import type { RoomBattle, RoomBattlePlayer } from './room-battle';

// Leaf fixes her mood before the lead is chosen. Sample only one read for
// the whole side each turn, even on retries, without consuming battle RNG.
const moodOdds = { normal: 0, hard: 20, expert: 40, champion: 65, nightmare: 85, unfair: 100 } as const;
type Mood = keyof typeof moodOdds;
type Mode = Mood | 'adaptive' | 'scout' | 'omniscient';
const odds = (mode: Mode) =>
	mode === 'omniscient' ? 100 : mode === 'scout' || mode === 'adaptive' ? 0 : moodOdds[mode];

export function practiceReport(battle: Battle, slot: 'p1' | 'p2', scout: boolean) {
	const side = battle[slot];
	if (battle.ended || battle.requestState !== 'move' || !side?.activeRequest ||
		side.choice.error || side.choice.actions.length < side.active.length || !side.foe.activeRequest) return null;
	if (scout) {
		return side.active.map(mon => mon && !mon.fainted ? {
			moves: mon.moveSlots.map(m => m.id), ability: mon.ability, item: mon.item,
		} : null);
	}
	return side.choice.actions.map(a => {
		if (a.choice === 'switch') return { switch: a.target?.species.id };
		if (a.choice !== 'move') return null;
		return { move: toID(a.zmove || a.maxMove || a.moveid), target: a.targetLoc || 0 };
	});
}

export class LeafPractice {
	mode: Mode = 'adaptive';
	private player = '';
	private bot = '';
	private readTurn = -1;
	private read = false;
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
		const bot = b.playerTable.aoleaf;
		const human = b.players.find(p => p !== bot);
		if (!bot?.getUser()?.registered || !human?.id || bot.id !== 'aoleaf') return;
		if (this.bot && (bot.slot !== this.bot || human.id !== this.player)) return;
		return { bot, human };
	}
	open(b: RoomBattle, user: User, mood: string) {
		const pair = this.seats(b);
		if (!pair || this.bot || user.id !== pair.bot.id || !this.preview(pair.bot) ||
			!Object.prototype.hasOwnProperty.call(moodOdds, mood)) return;
		this.bot = pair.bot.slot;
		this.player = pair.human.id;
		this.mode = mood as Mood;
	}
	reset(b: RoomBattle) {
		if (this.held) this.finish(b, this.held, null);
		this.bot = this.player = '';
		this.mode = 'adaptive';
		this.readTurn = -1;
	}
	private preview(p: RoomBattlePlayer) {
		return !p.request.isWait && !!p.request.request && JSON.parse(p.request.request)?.teamPreview;
	}
	select(b: RoomBattle, user: User, target: string) {
		const pair = this.seats(b);
		if (!pair || pair.human.id !== user.id || !this.preview(pair.human)) return false;
		if (target === 'off') {
			// Respect an opt-out even if it arrives before the bot's preview handshake.
			this.bot = pair.bot.slot;
			this.player = user.id;
			this.mode = 'adaptive';
			return true;
		}
		if (!this.bot) return false;
		if (target === 'scout' || target === 'omniscient') this.mode = target;
		else return false;
		return true;
	}
	holding(p: RoomBattlePlayer) {
		return !!this.held && p.slot === this.bot && p.request.rqid === this.held;
	}
	private locks() {
		return odds(this.mode) > 0 || this.mode === 'scout';
	}
	prepare(b: RoomBattle, p: RoomBattlePlayer, request: any) {
		if (!this.bot || !request.active || request.wait) return;
		const pair = this.seats(b);
		if (!pair) return;
		if (p === pair.human) {
			if (this.locks()) request.noCancel = true;
			return;
		}
		this.clear();
		if (this.mode === 'normal') request.leafPractice = { mode: 'normal' };
		if (!this.locks() || request.update) return;
		this.held = request.rqid;
	}
	locked(p: RoomBattlePlayer) {
		return this.locks() && p.id === this.player && !!p.request.choice &&
			p.request.isWait === true && !!JSON.parse(p.request.request || 'null')?.active;
	}
	submitted(b: RoomBattle, p: RoomBattlePlayer) {
		if (!this.held || !this.locked(p)) return;
		if (!this.seats(b)) return this.finish(b, this.held, null);
		if (this.readTurn !== b.turn) {
			this.readTurn = b.turn;
			this.read = this.random() * 100 < odds(this.mode);
		}
		clearTimeout(this.fallback);
		const held = this.held;
		this.fallback = setTimeout(() => this.finish(b, held, null), 3000).unref();
		// Read only the simulator's accepted, complete choices, never raw input.
		void b.stream.write('>leafpractice ' + p.slot + ' ' + String(this.held) + ' ' +
			(this.mode === 'scout' ? 'scout' : this.read ? 'read' : 'blind'));
	}
	finish(b: RoomBattle, rqid: number, report: unknown) {
		if (!this.held || rqid !== this.held) return;
		const bot = b.players.find(p => p.slot === this.bot);
		this.clear();
		if (!bot || b.ended || bot.request.rqid !== rqid || bot.request.isWait) return;
		const pair = this.seats(b);
		const request = JSON.parse(bot.request.request);
		if (pair && this.locked(pair.human) && Array.isArray(report) && report.length) {
			request.leafPractice = { mode: this.mode, report };
		}
		// The normal request is kept for reconnects. Never store the report on
		// a player, in the room log or in the public simulator input log.
		bot.sendRoom('|request|' + JSON.stringify(request));
	}
	cancelDeadline() {
		clearTimeout(this.fallback);
	}
	clear() {
		this.cancelDeadline();
		this.held = 0;
	}
}
