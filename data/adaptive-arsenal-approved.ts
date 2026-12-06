import type { AbilityDataTable } from '../sim/dex-abilities';
import { beginArsenal } from '../sim/adaptive-arsenal';
export const AdaptiveArsenalDescriptions = {
	adaptivearsenal: {
		name: 'Adaptive Arsenal',
		shortDesc: 'Once per switch-in, shifts type to resist one attack. Multi-Attack spreads at 1.1× (??? 1.5×).',
		desc: 'Once per switch-in, temporarily takes the alphabetically first type that resists an incoming damaging move. The shift covers every hit of that move, then the original typing returns. The shift requires a chart resistance and is unavailable while Terastallized. Ordinary Multi-Attack hits all opposing Pokémon at 1.1× power, or 1.5× for ??? type, without a spread penalty.',
	},
};
export function installAdaptiveArsenal(abilities: AbilityDataTable) {
	abilities.adaptivearsenal = {
		name: 'Adaptive Arsenal',
		num: 11501,
		rating: 4,
		flags: { breakable: 1 },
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
