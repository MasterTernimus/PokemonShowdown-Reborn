import type { AbilityDataTable } from '../sim/dex-abilities';

export const WraithProcessionDescriptions = {
	wraithprocession: {
		shortDesc: 'Fire/Ghost hits charge Lantern Wake, which restores 1/4 max HP when ready.',
		desc: 'Hisuian Typhlosion turns Infernal Parade into Lantern Wake. Fire or Ghost attacks that damage an opposing Pokémon build one charge per foe per move. The first charge heals 1/16 max HP. At two charges, the next Lantern Wake that damages a foe spends both to heal 1/4 max HP. Switching banks charges.',
	},
};

export function installWraithProcession(abilities: AbilityDataTable) {
	abilities.wraithprocession = {
		name: 'Wraith Procession', num: 11984, rating: 4, flags: {},
		...WraithProcessionDescriptions.wraithprocession,
	};
}
