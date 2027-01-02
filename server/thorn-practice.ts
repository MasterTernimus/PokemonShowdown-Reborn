import { toID } from '../sim/dex';
import type { RoomBattle, RoomBattlePlayer } from './room-battle';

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
	private held = 0;
	private fallback?: ReturnType<typeof setTimeout>;

	private seats(b: RoomBattle) {
		if (b.ended || b.rated || b.room.rated || b.room.tour || b.challengeType !== 'challenge' ||
			b.options.inputLog || b.options.isBestOfSubBattle || b.players.length !== 2 ||
			!['singles', 'doubles'].includes(b.gameType || '') || !b.engineIdentity) return;
		const bot = b.playerTable.infellible;
		const human = b.players.find(p => p !== bot);
		if (bot?.id !== 'infellible' || !bot.getUser()?.registered || !human?.id ||
			['fellnao', 'silentledger', 'aoleaf'].includes(human.id)) return;
		if (this.bot && (bot.slot !== this.bot || human.id !== this.player)) return;
		return { bot, human };
	}
	open(b: RoomBattle, user: User) {
		const pair = this.seats(b);
		if (!pair || this.bot || pair.bot.getUser() !== user || pair.bot.request.isWait ||
			!JSON.parse(pair.bot.request.request || 'null')?.teamPreview) return;
		this.bot = pair.bot.slot;
		this.player = pair.human.id;
	}
	reset(b: RoomBattle) {
		if (this.held) this.finish(b, this.held, null);
		this.bot = this.player = '';
	}
	holding(p: RoomBattlePlayer) {
		return !!this.held && p.slot === this.bot && p.request.rqid === this.held;
	}
	prepare(b: RoomBattle, p: RoomBattlePlayer, request: any) {
		if (!request.teamPreview && (!request.active || request.wait || !this.bot)) return;
		const pair = this.seats(b);
		if (!pair) return;
		if (request.teamPreview) {
			if (p === pair.bot) request.thornAvailable = true;
			return;
		}
		if (p === pair.human) {
			request.noCancel = true;
			return;
		}
		this.clear();
		if (!request.update) this.held = request.rqid;
	}
	locked(p: RoomBattlePlayer) {
		return !!this.bot && p.id === this.player && !!p.request.choice &&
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
			request.thornPractice = report;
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
