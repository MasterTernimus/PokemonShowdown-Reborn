const harmfulConditions = [
	'attract', 'confusion', 'curse', 'voidcrossingcurse', 'disable', 'encore', 'embargo',
	'gastroacid', 'healblock', 'leechseed', 'nightmare', 'perishsong', 'taunt', 'torment',
	'yawn', 'partiallytrapped', 'trapped', 'octolock', 'powder', 'tarshot', 'saltcure', 'syrupbomb',
];

export function cleanseAilments(battle: Battle, pokemon: Pokemon) {
	if (pokemon.status) pokemon.cureStatus();
	for (const id of harmfulConditions) {
		if (!pokemon.volatiles[id]) continue;
		// Their natural expiry causes sleep/fainting, so cleansing must not call onEnd.
		if (id === 'yawn' || id === 'perishsong') {
			delete pokemon.volatiles[id];
			battle.add('-end', pokemon, `move: ${battle.dex.conditions.get(id).name}`, '[silent]');
		} else if (pokemon.removeVolatile(id) && !battle.dex.conditions.get(id).onEnd) {
			battle.add('-end', pokemon, `move: ${battle.dex.conditions.get(id).name}`, '[silent]');
		}
	}
}
