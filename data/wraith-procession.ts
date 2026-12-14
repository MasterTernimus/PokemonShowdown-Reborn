import type { AbilityDataTable } from '../sim/dex-abilities';

export const WraithProcessionDescriptions = {
	wraithprocession: {
		shortDesc: 'Fire/Ghost hits charge Lantern Wake. Burns fill it faster.',
		desc: 'Hisuian Typhlosion turns Infernal Parade into Lantern Wake. Fire or Ghost attacks build one charge per foe damaged. The first charge heals 1/16 max HP. Hitting a burned foe or burning one with that attack fills both charges. Switching keeps them. At full charge, Lantern Wake has 90 power and a 100% burn chance. Damaging a foe spends both charges and heals 1/4 max HP.',
	},
};

export function installWraithProcession(abilities: AbilityDataTable) {
	abilities.wraithprocession = {
		name: 'Wraith Procession', num: 11984, rating: 4, flags: {},
		...WraithProcessionDescriptions.wraithprocession,
		onModifyMove(move, user) {
			if (user.species.id !== 'typhlosionhisui' || !user.volatiles.lanternready ||
				move.name !== 'Lantern Wake' || move.isZ || move.isMax) return;
			move.basePower = 90;
			// Keep the ordinary burn secondary so protections such as Shield Dust still work.
			if (move.secondaries) {
				move.secondaries = move.secondaries.map(s => s.status === 'brn' ? { ...s, chance: 100 } : s);
			}
		},
	};
}
