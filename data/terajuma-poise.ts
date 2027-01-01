import type { AbilityDataTable } from '../sim/dex-abilities';
import { composeSelectedAbility } from './selected-mega-simplifications';

export const TidalPoiseComponents = ['whiplash', 'owntempo'];
export const TidalPoiseDescription = {
	name: 'Tidal Poise',
	shortDesc: 'Whiplash + Own Tempo. Aqua Tail becomes Tidal Lash. Tail hits heal 1/16 HP once per turn.',
	desc: 'Raises the critical-hit rate by one stage. Tail moves gain 50% power. The first tail hit on a foe each turn restores 1/16 HP. Milotic-Terajuma turns Aqua Tail into Tidal Lash. Prevents confusion and Intimidate’s Attack drop.',
};

export function installTidalPoise(abilities: AbilityDataTable) {
	abilities.tidalpoise = {
		...TidalPoiseDescription, num: 12062, rating: 4, flags: { breakable: 1 },
	};
	composeSelectedAbility(abilities, 'tidalpoise', TidalPoiseComponents, true);
	abilities.tidalpoise.onSourceAfterDamageApplied = function (damage, target, source, move) {
		if (!source.hp || source.isAlly(target) || damage <= 0 || move.effectType !== 'Move' ||
			!(move.flags.tail || move.flags.tailmove) || source.m.tidalPoiseTurn === this.turn) return;
		source.m.tidalPoiseTurn = this.turn;
		this.heal(source.baseMaxhp / 16, source, source, this.effect);
	};
}
