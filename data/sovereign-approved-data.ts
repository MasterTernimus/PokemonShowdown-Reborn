const updraft = "Opposing stat drops raise Sp. Atk by 2. On Chessboard, missing HP powers up attacks instead. Flying moves ignore evasion boosts. Each entry, the first Flying attack to damage a foe raises the lowest-HP adjacent ally's Speed by one stage, or the user's Speed in singles or without an ally.";
export const SovereignDescriptions: { [id: string]: { shortDesc: string, desc: string } } = {
	updraft: { shortDesc: "Competitive; Flying ignores evasion; one ally Speed boost per entry.", desc: updraft },
	stormsovereign: {
		shortDesc: 'Eight turns of Strong Winds. Includes Updraft and Infiltrator.',
		desc: 'Sets replaceable Strong Winds for 8 turns. Includes Updraft and Infiltrator. ' + updraft + ' Its moves pierce Substitute and opposing screens.',
	},
	sandsovereign: {
		shortDesc: 'Eight turns of sand. Battle Armor + Dread Presence. Rock/Dark hits break screens.',
		desc: 'Sets sand for 8 turns. Includes Battle Armor and Dread Presence (Dark Aura and Unnerve). A Rock or Dark attack that damages a foe clears Reflect and Light Screen from its side after damage. Arenite Wall lasts 8 turns.',
	},
	frostsovereign: {
		shortDesc: 'Eight turns of hail. Rimebark + Filter. First Grass/Ice hit lowers Speed.',
		desc: "Sets hail for 8 turns. Includes Rimebark (Thick Fat and Ice Body) and Filter. Each entry, the first Grass or Ice attack that damages opposing HP lowers each foe it hits by one Speed stage. Aurora Veil lasts 8 turns.",
	},
};
export const NativeStormDescription = { passive: 'noguard', ...SovereignDescriptions.stormsovereign };
export const SovereignPairs = {
	sandsovereign: ['battlearmor', 'dreadpresence'],
	frostsovereign: ['rimebark', 'filter'],
	stormsovereign: ['updraft', 'infiltrator'],
};

export function setSovereignDuration(battle: Battle) {
	const state = battle.field.weatherState;
	if (state.duration === 8 && state.sovereignTimerTurn === battle.turn) return;
	state.duration = 8;
	state.sovereignTimerTurn = battle.turn;
	battle.add('-weather', battle.field.weather, '[silent]', '[turns] 8');
}
