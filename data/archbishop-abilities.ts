import type { AbilityDataTable } from '../sim/dex-abilities';

export const archbishopText = {
	falsecrown: {
		name: 'False Crown',
		shortDesc: 'Unnerve. +20% power vs boosted foes. Once a turn, strip one stage of their biggest boost.',
		desc: 'Unnerve blocks opposing Berries and field seeds. Attacks gain 20% power against foes with a raised stat. ' +
			'Once per turn after dealing damage, remove one stage of the largest boost from one surviving foe.',
	},
	unseenhands: {
		name: 'Unseen Hands',
		shortDesc: 'Long Reach. Hit a foe that moved first to drain 2 PP and heal 1/8 HP once a turn.',
		desc: 'Long Reach prevents contact. Once per turn, damage a surviving foe that already used a move this turn. ' +
			'Take up to 2 PP from that move and heal 1/8 max HP. No healing if no PP was taken.',
	},
	memoryfeast: {
		name: 'Memory Feast',
		shortDesc: 'Gluttony. Once per entry, disable a move and heal 30% HP. Dream Eater hits disabled foes.',
		desc: 'Gluttony. Once per entry, after damaging a foe, disable its last move for two turns and heal ' +
			'30% max HP. Only a successful Disable spends the effect. Spread attacks affect one eligible foe. ' +
			'Dream Eater also works on awake targets with a disabled move. On Psychic or Haunted, it takes one positive stage.',
	},
	sharedanguish: {
		name: 'Shared Anguish',
		shortDesc: 'Synchronize. Once a turn, share 55% of HP lost with each foe (60% in FFA).',
		desc: 'Synchronize. Once per turn after surviving a direct enemy attack, each foe takes 55% of the HP lost to that ' +
			'attack, capped at 1/6 of that foe’s max HP. In FFA, share 60% of the loss, capped at 1/5 per foe. Multi-hit moves count once. On Haunted, Infernal Eclipse or New World, the attacker also loses 1 PP from that move.',
	},
	mutableflesh: {
		name: 'Mutable Flesh',
		shortDesc: 'Sticky Hold. First weakness hit deals 25% less. Survive to heal 1/4, cure status and resist it.',
		desc: 'Sticky Hold. The first super-effective enemy attack each entry deals 25% less. Survive it to cure status and recover 1/4 max HP. ' +
			'Further attacks of that type deal half damage to the user until it switches out. On Corrosive or Wasteland, also clear Defense and Sp. Def drops.',
	},
};

export function addArchbishopText(entries: Record<Lowercase<string>, { shortDesc?: string, desc?: string }>) {
	const silent = entries.silentreprisal;
	silent.shortDesc = 'Misaligned Stars + Shared Anguish. Remembers moves and shares damage with foes.';
	silent.desc = 'Misaligned Stars: ' + entries.misalignedstars.desc! + ' Shared Anguish: ' + archbishopText.sharedanguish.desc;
	const scales = entries.royalscales;
	scales.shortDesc = 'Prism Scale + Dragonize. Normal attacks become Dragon and gain 20% power.';
	scales.desc = 'Mutable Flesh: ' + archbishopText.mutableflesh.desc +
		' Friend Guard cuts ally damage by 25%. Swift Swim doubles Speed in rain and supported water fields. ' +
		'Dragonize converts eligible Normal moves to Dragon with 1.2x power, or 1.5x in Dragon’s Den and Fairy Tale.';
	const burn = entries.corrosiveburn;
	// Corrosive Burn loads its Fever details from the translation table.
	if (burn.desc) {
		burn.shortDesc = 'Corrosion + Venom Ignition + Mutable Flesh. Fever badly poisons or blocks healing and heals.';
		burn.desc += ' Mutable Flesh: ' + archbishopText.mutableflesh.desc;
	}
}

type SinMove = ActiveMove & {
	crownTargets?: Set<Pokemon>,
	handTargets?: Set<Pokemon>,
	feastTargets?: Set<Pokemon>,
	anguishLoss?: Map<Pokemon, number>,
	mutableTargets?: Set<Pokemon>,
};

function direct(damage: number, holder: Pokemon, attacker: Pokemon, move: Effect): move is SinMove {
	return damage > 0 && attacker && !holder.isAlly(attacker) && move.effectType === 'Move' &&
		move.category !== 'Status' && !move.flags.futuremove;
}

function largestBoost(foe: Pokemon): BoostID | undefined {
	let best: BoostID | undefined;
	for (const key of Object.keys(foe.boosts) as BoostID[]) {
		if (foe.boosts[key] > (best ? foe.boosts[best] : 0)) best = key;
	}
	return best;
}

export const archbishopAbilities: AbilityDataTable = {
	falsecrown: {
		...archbishopText.falsecrown, num: 47965, rating: 4, flags: {},
		onBasePower(power, user, foe, move) {
			if (move.category !== 'Status' && !user.isAlly(foe) && largestBoost(foe)) return this.chainModify(1.2);
		},
		onSourceAfterDamageApplied(damage, foe, user, move: SinMove) {
			if (user.m.crownTurn === this.turn || !direct(damage, foe, user, move) || !largestBoost(foe)) return;
			(move.crownTargets ||= new Set()).add(foe);
		},
		onAnyAfterAttackResolved(user, target, move: SinMove) {
			if (user !== this.effectState.target || !user.hp || !user.isActive || !move?.crownTargets ||
				user.m.crownTurn === this.turn) return;
			for (const foe of move.crownTargets) {
				const stat = largestBoost(foe);
				if (!stat || !foe.hp || !foe.isActive) continue;
				user.m.crownTurn = this.turn;
				foe.boosts[stat]--;
				this.add('-setboost', foe, stat, foe.boosts[stat], '[from] ability: False Crown', `[of] ${user}`);
				break;
			}
		},
	},
	unseenhands: {
		...archbishopText.unseenhands, num: 47966, rating: 3.5, flags: {},
		onSourceAfterDamageApplied(damage, foe, user, move: SinMove) {
			if (user.m.handsTurn === this.turn || !direct(damage, foe, user, move) || !foe.moveThisTurn) return;
			(move.handTargets ||= new Set()).add(foe);
		},
		onAnyAfterAttackResolved(user, target, move: SinMove) {
			if (user !== this.effectState.target || !user.hp || !user.isActive || !move?.handTargets ||
				user.m.handsTurn === this.turn) return;
			for (const foe of move.handTargets) {
				const last = foe.lastMove;
				if (!foe.hp || !foe.isActive || !last || last.id !== foe.moveThisTurn ||
					last.isZOrMaxPowered || last.isMax || last.id === 'struggle') continue;
				const pp = foe.deductPP(last.id, 2);
				if (!pp) continue;
				user.m.handsTurn = this.turn;
				this.add('-activate', user, 'ability: Unseen Hands', `[of] ${foe}`);
				this.add('-message', `${foe.name} lost ${pp} PP from ${last.name}!`);
				this.heal(user.baseMaxhp / 8, user, user, this.effect);
				break;
			}
		},
	},
	memoryfeast: {
		...archbishopText.memoryfeast, num: 33998, rating: 3.5, flags: {},
		onSourceAfterDamageApplied(damage, foe, holder, move: SinMove) {
			if (!direct(damage, foe, holder, move)) return;
			if (foe.hp && move.id === 'dreameater' && foe.volatiles.disable &&
				this.field.isTerrain(['psychicterrain', 'hauntedterrain'])) {
				const stat = (Object.keys(foe.boosts) as BoostID[]).find(k => foe.boosts[k] > 0);
				if (stat && holder.boosts[stat] < 6) {
					this.boost({ [stat]: 1 }, holder, holder, this.effect);
					foe.boosts[stat]--;
					this.add('-setboost', foe, stat, foe.boosts[stat], '[from] ability: Memory Feast');
				}
			}
			if (holder.m.feastEntry === holder.previouslySwitchedIn) return;
			(move.feastTargets ||= new Set()).add(foe);
		},
		onAnyAfterAttackResolved(holder, target, move: SinMove) {
			if (holder !== this.effectState.target || !move?.feastTargets || !holder.hp || !holder.isActive) return;
			const foes = move.feastTargets;
			delete move.feastTargets;
			for (const foe of foes) {
				const last = foe.lastMove;
				if (!foe.hp || !foe.isActive || !last || last.isZOrMaxPowered || last.isMax || last.id === 'struggle' ||
					!foe.getMoveData(last.id)?.pp || foe.getVolatile('disable') || !foe.addVolatile('disable', holder, this.effect)) {
					continue;
				}
				holder.m.feastEntry = holder.previouslySwitchedIn;
				foe.volatiles.disable.duration = this.queue.willMove(foe) ? 2 : 3;
				this.heal(holder.baseMaxhp * 3 / 10, holder, holder, this.effect);
				break;
			}
		},
	},
	sharedanguish: {
		...archbishopText.sharedanguish, num: 33999, rating: 3.5, flags: { breakable: 1 },
		onAfterDamageApplied(damage, holder, source, move) {
			if (!direct(damage, holder, source, move) || holder.m.anguishTurn === this.turn) return;
			const losses = move.anguishLoss ||= new Map();
			losses.set(holder, (losses.get(holder) || 0) + damage);
		},
		onAnyAfterAttackResolved(source, target, move: SinMove) {
			const holder = this.effectState.target as Pokemon;
			const loss = move?.anguishLoss?.get(holder);
			if (!loss || !holder.hp || !holder.isActive || holder.m.anguishTurn === this.turn) return;
			move.anguishLoss!.delete(holder);
			holder.m.anguishTurn = this.turn;
			this.add('-activate', holder, 'ability: Shared Anguish');
			if (source?.hp && this.field.isTerrain(['hauntedterrain', 'infernaleclipseterrain', 'newworldterrain'])) {
				const slot = source.getMoveData(move.id);
				if (slot?.pp) {
					source.deductPP(move.id, 1);
					this.add('-message', source.name + ' lost 1 extra PP to Shared Anguish!');
				}
			}
			const ffa = this.gameType === 'freeforall';
			for (const foe of holder.foes()) {
				const share = Math.min(ffa ? loss * 3 / 5 : loss * 11 / 20, foe.baseMaxhp / (ffa ? 5 : 6));
				if (foe.hp) this.damage(Math.max(1, Math.floor(share)), foe, holder, this.effect);
			}
		},
	},
	mutableflesh: {
		...archbishopText.mutableflesh, num: 34000, rating: 4, flags: { breakable: 1 },
		onAfterDamageApplied(damage, holder, source, move) {
			if (!direct(damage, holder, source, move) || holder.m.mutableEntry === holder.previouslySwitchedIn ||
				!(holder.getMoveHitData(move).typeMod > 0)) return;
			(move.mutableTargets ||= new Set()).add(holder);
		},
		onAnyAfterAttackResolved(source, target, move: SinMove) {
			const holder = this.effectState.target as Pokemon;
			if (!move?.mutableTargets?.delete(holder) || !holder.hp || !holder.isActive) return;
			holder.m.mutableEntry = holder.previouslySwitchedIn;
			holder.m.mutableType = move.type;
			if (this.field.isTerrain(['corrosiveterrain', 'wastelandterrain'])) {
				for (const stat of ['def', 'spd'] as const) {
					if (holder.boosts[stat] >= 0) continue;
					holder.boosts[stat] = 0;
					this.add('-setboost', holder, stat, 0, '[from] ability: Mutable Flesh');
				}
			}
			this.add('-activate', holder, 'ability: Mutable Flesh');
			this.add('-message', holder.name + ' adapted to ' + move.type + '-type attacks!');
			if (holder.status) holder.cureStatus();
			this.heal(holder.baseMaxhp / 4, holder, holder, this.effect);
		},
		onSourceModifyDamage(damage, source, holder, move) {
			if (holder.m.mutableEntry !== holder.previouslySwitchedIn) {
				if (!holder.isAlly(source) && !move.flags.futuremove && holder.getMoveHitData(move).typeMod > 0) {
					return this.chainModify(0.75);
				}
			} else if (move.type === holder.m.mutableType) {
				return this.chainModify(0.5);
			}
		},
	},
};
