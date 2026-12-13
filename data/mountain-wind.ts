/** These bonuses resolve before the final turn of Strong Winds expires. */
export function mountainWindTurn(battle: Battle) {
	if (!battle.field.isWeather('deltastream')) return;
	for (const holder of battle.getAllActive()) {
		if (!holder.hp || holder.volatiles['commanding']) continue;
		if (holder.hasAbilityOrPassive('windrider')) {
			battle.boost({ atk: 1 }, holder, holder, battle.dex.abilities.get('windrider'));
		}
		if (holder.hasAbilityOrPassive('windpower')) {
			if (battle.boost({ spa: 1 }, holder, holder, battle.dex.abilities.get('windpower'))) {
				battle.add('-message', 'The wind charged ' + holder.name + ' with power!');
			}
		}
	}
}

export function isMountainWindField(field: Battle['field']) {
	return field.isTerrain(['mountainterrain', 'snowymountainterrain', 'volcanictopterrain', 'skyterrain']);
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
		field.setWeather('deltastream', source, battle.dex.getActiveMove('tailwind'));
	}
}
