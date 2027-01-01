import type { AbilityDataTable } from '../sim/dex-abilities';

import { qualifiesForRelicBeam } from './relic-beam';
import { clearEntryHazards } from './dune-carver';

function spin(this: Battle, damage: number, target: Pokemon, source: Pokemon, move: ActiveMove) {
	if (damage <= 0 || !source.hp || source.isAlly(target) || move.category === 'Status' ||
		(move.type !== 'Ground' && move.type !== 'Psychic')) return;
	const entry = source.m.ultraRivalryEntryToken;
	if ('worldAxisClear' in source.m && source.m.worldAxisClear === entry) return;
	if (clearEntryHazards(this, source, 'ability: World Axis')) source.m.worldAxisClear = entry;
}

export function installWorldAxis(abilities: AbilityDataTable) {
	abilities.worldaxis = {
		name: 'World Axis',
		num: 11988,
		rating: 4,
		flags: {},
		shortDesc: 'Relic Beam. Starts Wonder Room. Ground and Psychic hits clear hazards and recharge the room.',
		desc: 'Starts Wonder Room for 5 turns. Ground and Psychic gain 30% power there. Relic Beam applies instead on eligible moves. ' +
			'Once per entry, Ground or Psychic damage to a foe or Substitute clears your entry hazards if present.',
		onModifySpA: abilities.relicbeam.onModifySpA,
		onBasePowerPriority: 21,
		onBasePower(power, user, target, move) {
			if (qualifiesForRelicBeam(move)) {
				return this.dex.abilities.get('relicbeam').onBasePower?.call(this, power, user, target, move);
			}
			if (this.field.getPseudoWeather('wonderroom') && ['Ground', 'Psychic'].includes(move.type)) {
				return this.chainModify(1.3);
			}
		},
		onSourceAfterDamageApplied: spin,
		onSourceAfterSubDamage: spin,
		onStart(pokemon) {
			if (!this.field.getPseudoWeather('wonderroom')) {
				this.add('-ability', pokemon, 'World Axis');
				this.field.addPseudoWeather('wonderroom', pokemon, this.effect);
			}
		},
	};
}
