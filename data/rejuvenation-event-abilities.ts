import type { AbilityDataTable } from '../sim/dex-abilities';

/** Local Rejuvenation abilities. */
export function installRejuvenationEvents(abilities: AbilityDataTable) {
	abilities.deepchill = {
		...abilities.oblivious,
		onDamagingHit(damage, target, source, move) {
			if (damage <= 0 || move.category !== 'Physical' || source.isAlly(target) || target.volatiles['deepchillturnspent'])
				return;
			this.effectState.pendingMove = move;
			this.effectState.pendingAttacker = source;
		},
		onAnyAfterAttackResolved(source, target, move) {
			const holder = this.effectState.target;
			if (this.effectState.pendingMove !== move || this.effectState.pendingAttacker !== source)
				return;
			delete this.effectState.pendingMove;
			delete this.effectState.pendingAttacker;
			if (!holder.hp || holder.volatiles['deepchillturnspent'])
				return;
			holder.addVolatile('deepchillturnspent', holder, this.effect);
			if (source.hp)
				this.boost({ spe: -1 }, source, holder, this.effect);
		},
		name: 'Deep Chill', rating: 4, num: 11298,
	};

	abilities.venamsstrike = {
		...abilities.corrosion,
		name: "Venam's Strike", rating: 4.5, num: 11330,
		onModifyMove(move, source, target) {
			abilities.corrosion.onModifyMove?.call(this, move, source, target);
			if (move.category === 'Status' || (move.id !== 'drakefang' && !this.movehasType(move, 'Poison'))) return;
			const original = move.onEffectiveness;
			move.onEffectiveness = function (mod, defender, type, attack) {
				if (type === 'Steel') return 1;
				return original?.call(this, mod, defender, type, attack);
			};
		},
		onPrepareHit(source, target, move) {
			if (move.category !== 'Status') {
				move.venamPoisonedTargets = source.foes().filter(p => p.status === 'psn' || p.status === 'tox');
			}
		},
		onSourceDamagingHit(damage, target, source, move) {
			if (!damage || source.isAlly(target)) return;
			if (target.hp && move.venamPoisonedTargets?.includes(target)) {
				const block = target.volatiles.healblock;
				if (block) block.duration = Math.max(block.duration || 0, 3);
				else if (target.addVolatile('healblock', source, this.effect)) target.volatiles.healblock.duration = 3;
			}
			if (!move.drain && (move.id === 'drakefang' || this.movehasType(move, 'Poison'))) {
				this.heal(Math.max(1, Math.round(damage / 3)), source, target, 'drain');
			}
		},
	};
}
