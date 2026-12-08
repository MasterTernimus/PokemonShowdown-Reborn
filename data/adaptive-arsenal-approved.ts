import type { AbilityDataTable } from '../sim/dex-abilities';
import { attackArsenal, beginArsenal, clearAttackForm } from '../sim/adaptive-arsenal';
export const AdaptiveArsenalDescriptions = {
	adaptivearsenal: {
		name: 'Adaptive Arsenal',
		shortDesc: 'Silvally matches its attack’s form and type. Resists one hit per entry. Multi-Attack hits all foes.',
		desc: 'Before a damaging move, Silvally takes the form and type matching the move. Its next attack chooses a new form. Taking direct damage from another Pokémon returns it to its entry form after the move. Once per switch-in, temporarily takes the alphabetically first type that resists an incoming damaging move. The shift covers every hit of that move, then the original typing returns. The shift requires a chart resistance and is unavailable while Terastallized. Ordinary Multi-Attack hits all opposing Pokémon at 1.1× power, or 1.5× for ??? type, without a spread penalty.',
	},
};
export function installAdaptiveArsenal(abilities: AbilityDataTable) {
	abilities.adaptivearsenal = {
		name: 'Adaptive Arsenal',
		num: 11501,
		rating: 4,
		flags: { breakable: 1 },
		onPrepareHit(source, target, move) { attackArsenal(source, move); },
		onEnd(holder) { clearAttackForm(holder); },
		onTryHitPriority: 1,
		onTryHit(target, source, move) {
			if (target !== source) beginArsenal(this, target, move);
		},
		onModifyMove(move) {
			if (move.id === 'multiattack' && !move.isZ && !move.isMax) {
				move.target = 'allAdjacentFoes';
				(move as any).fullDamageSpread = true;
			}
		},
		onBasePower(basePower, source, target, move) {
			if (move.id === 'multiattack' && !move.isZ && !move.isMax)
				return this.chainModify(move.type === '???' ? 1.5 : 1.1);
		},
	};
}
