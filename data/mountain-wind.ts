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
