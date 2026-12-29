import type { AbilityDataTable } from '../sim/dex-abilities';

export function installWorldAxis(abilities: AbilityDataTable) {
	abilities.worldaxis = {
		name: 'World Axis',
		num: 11988,
		rating: 4,
		flags: {},
		shortDesc: 'Wonder Room + Relic Beam. Three Ground or Psychic hits clear hazards and set Light Screen.',
		desc: 'Starts Wonder Room without refreshing it. Beams, pulses and bullets gain 30% power. ' +
			'Special ones use Defense with +10% for each of the first two positive stages and +5% thereafter.',
		onModifySpA: abilities.relicbeam.onModifySpA,
		onBasePowerPriority: 21,
		onBasePower: abilities.relicbeam.onBasePower,
		onStart(pokemon) {
			if (!this.field.getPseudoWeather('wonderroom')) {
				this.add('-ability', pokemon, 'World Axis');
				this.field.addPseudoWeather('wonderroom', pokemon, this.effect);
			}
		},
	};
}
