/** Shared single-ability runtime Memory effects; also exported to presentation clients. */
export const RKSSystemMemoryAbilities: { [item: string]: string[] } = {
	bugmemory: ['tintedlens'],
	darkmemory: ['pressure'],
	dragonmemory: ['marvelscale'],
	electricmemory: ['lightningrod'],
	fairymemory: ['mistysurge'],
	fightingmemory: ['innerfocus'],
	firememory: ['flashfire'],
	flyingmemory: ['windrider'],
	ghostmemory: ['infiltrator'],
	grassmemory: ['hospitality'],
	groundmemory: ['eartheater'],
	icememory: ['thermalexchange'],
	poisonmemory: ['regenerator'],
	psychicmemory: ['magicbounce'],
	rockmemory: ['purifyingsalt'],
	steelmemory: ['swornduty'],
	watermemory: ['swiftswim'],
};

export function getRKSSystemMemoryAbilities(item: string): string[] {
	return RKSSystemMemoryAbilities[item] || ['scrappy'];
}

export function rotateRKS(battle: Battle, pokemon: Pokemon) {
	if (!pokemon.hp || pokemon.baseSpecies.baseSpecies !== 'Silvally' ||
		pokemon.transformed || pokemon.terastallized) return;
	const item = pokemon.getItem();
	const type = battle.field.isTerrain('newworldterrain') ?
		battle.sample(battle.dex.types.names().filter(t => t !== 'Stellar' && t !== pokemon.types[0])) :
		battle.field.isTerrain('glitchterrain') ? '???' : battle.field.isTerrain('holyterrain') ? 'Dark' :
		item.onMemory || item.zMoveType || 'Normal';
	if (pokemon.types[0] === type && pokemon.types.length === 1) return;
	const form = battle.dex.conditions.get('silvally');
	form.updateSilvallyForme?.call(battle, pokemon, type);
	pokemon.setType(type, true);
	battle.add('-start', pokemon, 'typechange', type, '[from] ability: RKS System');
}
