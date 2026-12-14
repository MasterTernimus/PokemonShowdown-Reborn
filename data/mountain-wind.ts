import { abilityIncludesComponent } from './ability-components';

// Selected abilities resolve nested components already. Passives can also
// carry those components, including after Trace or Skill Swap.
export function hasWindEffect(holder: Pokemon, id: 'windrider' | 'windpower') {
	return holder.hasAbilityOrPassive(id) || holder.getPassives().some(passive =>
		abilityIncludesComponent(passive, id) && holder.hasAbilityOrPassive(passive)
	);
}

/** These bonuses resolve before the final turn of Strong Winds expires. */
export function mountainWindTurn(battle: Battle) {
	if (!battle.field.isWeather('deltastream')) return;
	for (const holder of battle.getAllActive()) {
		if (!holder.hp || holder.volatiles['commanding']) continue;
		if (hasWindEffect(holder, 'windrider')) {
			battle.boost({ atk: 1 }, holder, holder, battle.dex.abilities.get('windrider'));
		}
		if (hasWindEffect(holder, 'windpower')) {
			if (battle.boost({ spa: 1 }, holder, holder, battle.dex.abilities.get('windpower'))) {
				battle.add('-message', 'The wind charged ' + holder.name + ' with power!');
			}
		}
	}
}

export function isMountainWindField(field: Battle['field']) {
	return field.isTerrain(['mountainterrain', 'snowymountainterrain', 'volcanictopterrain', 'skyterrain']);
}

/** Recasting the move restores only weather, even on the last turn of Tailwind. */
export function restoreTailwindWeather(battle: Battle, source: Pokemon) {
	const field = battle.field;
	if (!isMountainWindField(field) && !field.isTerrain('coldeclipseterrain')) return false;
	if (['deltastream', 'desolateland', 'primordialsea'].includes(field.weather)) return false;
	return field.setWeather('deltastream', source, battle.dex.getActiveMove('tailwind'));
}

/** Wind duration is independent of the side condition granted by Slipstream or Jetstream. */
export function callTailwindWeather(battle: Battle, source: Pokemon) {
	const field = battle.field;
	if (!isMountainWindField(field) || field.isWeather(['desolateland', 'primordialsea'])) return;
	if (field.weather === 'deltastream') {
		if (!field.weatherState.duration) return;
		field.weatherState.duration = Math.max(field.weatherState.duration, field.isTerrain('skyterrain') ? 8 : 6);
		battle.add('-weather', 'DeltaStream', '[from] move: Tailwind',
			`[of] ${source}`, `[turns] ${field.weatherState.duration}`);
	} else {
		restoreTailwindWeather(battle, source);
	}
}
