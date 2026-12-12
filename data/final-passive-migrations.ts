import { composeSelectedAbility } from './selected-mega-simplifications';
import type { AbilityDataTable } from '../sim/dex-abilities';

export const FinalPassiveMigrations: { [id: string]: string[] } = {
	kingambit: ['supremeoverlord'],
	dhelmise: ['steelworker'],
	ursaluna: ['thickfat'],
	ursalunabloodmoon: ['mindseye'],
	archaludon: ['stalwart'],
	rhydon: ['lightningrod'],
	tsareena: ['queenlymajesty'],
	tsareenaalt: ['queenlymajesty'],
	porygon2: ['download'],
	porygonz: ['download'],
	medicham: ['purepower'],
};
export const FinalPassiveSlotChanges: { [id: string]: { [slot: string]: string } } = {
	rhydon: { 0: 'Grand Strategy', 1: 'Lightning Rod', H: 'Brute Force' },
	ursalunabloodmoon: { 0: 'Bloodmoon Gaze' },
	porygonz: { 1: 'Adaptability' },
	medicham: { 0: 'Still Mind' },
};
export const FinalPassiveComponents: { [id: string]: string[] } = {
	bloodmoongaze: ['infiltrator', 'competitive'],
	errorhandler: ['aromaveil', 'infiltrator'],
	stillmind: ['anticipation', 'oblivious'],
	empress: ['royaldecree', 'longreach'],
};
export const FinalPassiveDescriptions = {
	bloodmoongaze: {
		shortDesc: 'Infiltrator + Competitive.',
		desc: 'Full local Infiltrator bypasses Substitute and opposing screens. Full Competitive grants +2 Sp. Atk when an opposing Pokemon lowers a stat; on Chessboard it instead scales move power up to 2x as HP falls.',
	},
	errorhandler: {
		shortDesc: 'Aroma Veil + Infiltrator.',
		desc: 'Full Aroma Veil protects this Pokemon and its allies from Attract, Disable, Encore, Heal Block, Taunt and Torment. Full Infiltrator bypasses Substitute and opposing screens.',
	},
	stillmind: {
		shortDesc: 'Anticipation + Oblivious.',
		desc: 'Full local Anticipation reveals opposing Illusions and warns of super-effective or OHKO moves, with its Psychic Terrain Sp. Atk boost. Full Oblivious prevents infatuation, Taunt, Captivate and Intimidate Attack drops and cures infatuation or Taunt.',
	},
	empress: {
		shortDesc: 'Royal Decree + Long Reach.',
		desc: 'Combines Royal Decree and Long Reach. It controls opposing stat changes and screens, and its moves do not make contact.',
	},
};

export function installFinalPassiveMigrations(abilities: AbilityDataTable) {
	abilities.bloodmoongaze = {
		...abilities.infiltrator,
		...abilities.competitive,
		name: 'Bloodmoon Gaze',
		num: 11446,
	};
	abilities.errorhandler = {
		...abilities.aromaveil,
		...abilities.infiltrator,
		flags: { ...abilities.aromaveil.flags },
		name: 'Error Handler',
		num: 11447,
	};
	abilities.stillmind = {
		...abilities.anticipation,
		...abilities.oblivious,
		name: 'Still Mind',
		num: 11448,
	};
	composeSelectedAbility(abilities, 'empress', FinalPassiveComponents.empress);
}
