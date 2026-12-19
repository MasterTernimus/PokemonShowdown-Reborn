import type { AbilityDataTable } from '../sim/dex-abilities';

export const archbishopText = {
	memoryfeast: {
		name: 'Memory Feast',
		shortDesc: 'Once per entry, disable the foe’s last move and heal 1/5 HP. Dream Eater hits disabled foes.',
		desc: 'Once per entry, after damaging a foe, disable its last move for two turns and heal ' +
			'1/5 max HP. Only a successful Disable spends the effect. Spread attacks affect one eligible foe. ' +
			'Dream Eater also works on awake targets with a disabled move. On Psychic or Haunted, it takes one positive stage.',
	},
	sharedanguish: {
		name: 'Shared Anguish',
		shortDesc: 'Once a turn, share 40% of HP lost with each foe (50% in FFA).',
		desc: 'Once per turn after surviving a direct enemy attack, each foe takes 40% of the HP lost to that ' +
			'attack, capped at 1/8 of that foe’s max HP. In FFA, share half the loss, capped at 1/5 per foe. Multi-hit moves count once. On Haunted, Infernal Eclipse or New World, the attacker also loses 1 PP from that move.',
	},
	mutableflesh: {
		name: 'Mutable Flesh',
		shortDesc: 'Survive a super-effective hit to cure status, heal 1/4 HP and halve later damage of that type.',
		desc: 'Once per entry, after surviving a super-effective enemy attack, cure status and recover 1/4 max HP. ' +
			'Further attacks of that type deal half damage to the user until it switches out. On Corrosive or Wasteland, also clear Defense and Sp. Def drops.',
	},
};

export function addArchbishopText(entries: Record<Lowercase<string>, { shortDesc?: string, desc?: string }>) {
	const silent = entries.silentreprisal;
	silent.shortDesc = 'Misaligned Stars + Shared Anguish. Remembers moves and shares damage with foes.';
	silent.desc = 'Misaligned Stars: ' + entries.misalignedstars.desc! + ' Shared Anguish: ' + archbishopText.sharedanguish.desc;
	const majesty = entries.bewitchingmajesty;
	majesty.shortDesc = 'Queenly Majesty + Silent Reprisal. Sets Bewitched Aura. G-Max Smite can create Bewitched Woods.';
	majesty.desc = majesty.desc! + ' Silent Reprisal: ' + silent.desc;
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
	feastTargets?: Set<Pokemon>,
	anguishLoss?: Map<Pokemon, number>,
	mutableTargets?: Set<Pokemon>,
};

function direct(damage: number, holder: Pokemon, attacker: Pokemon, move: Effect): move is SinMove {
	return damage > 0 && attacker && !holder.isAlly(attacker) && move.effectType === 'Move' &&
		move.category !== 'Status' && !move.flags.futuremove;
}

export const archbishopAbilities: AbilityDataTable = {
	memoryfeast: {
		...archbishopText.memoryfeast, num: 33998, rating: 3.5, flags: {},
		onSourceAfterDamageApplied(damage, foe, holder, move: SinMove) {
			if (!direct(damage, foe, holder, move)) return;
			if (foe.hp && move.id === 'dreameater' && foe.volatiles.disable &&
				this.field.isTerrain(['psychicterrain', 'hauntedterrain'])) {
				const stat = (Object.keys(foe.boosts) as BoostID[]).find(k => foe.boosts[k] > 0);
				if (stat) {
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
				this.heal(holder.baseMaxhp / 5, holder, holder, this.effect);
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
				const share = Math.min(ffa ? loss / 2 : loss * 2 / 5, foe.baseMaxhp / (ffa ? 5 : 8));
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
			if (holder.m.mutableEntry === holder.previouslySwitchedIn && move.type === holder.m.mutableType) {
				return this.chainModify(0.5);
			}
		},
	},
};
