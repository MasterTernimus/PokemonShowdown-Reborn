import type { AbilityDataTable } from '../sim/dex-abilities';
import { composeSelectedAbility } from './selected-mega-simplifications';

export const AwakeningDragonDescriptions = {
	exaltedaether: {
		shortDesc: 'Once per switch-in, a single-target Dragon or Flying hit lowers the foe’s Speed by 1.',
		desc: 'Once per switch-in, the first single-target Dragon or Flying attack to damage a surviving foe lowers its Speed by one stage. Includes attacks converted by Aerilate.',
	},
	rightfulexalt: {
		shortDesc: 'Serene Grace + Inner Focus.',
		desc: "Full local Serene Grace and Inner Focus. Doubles eligible move secondary-effect chances, with Serene Grace's existing exceptions and field interactions. Prevents flinching and Intimidate's Attack drop.",
	},
};

export function installAwakeningDragons(abilities: AbilityDataTable) {
	abilities.exaltedaether = {
		name: 'Exalted Aether', num: 11986, rating: 3, flags: {},
		...AwakeningDragonDescriptions.exaltedaether,
		onSourceDamagingHit(damage, target, source, move) {
			if (!damage || !target.hp || source.isAlly(target) || move.category === 'Status' ||
				!this.movehasType(move, ['Dragon', 'Flying']) ||
				!['normal', 'adjacentFoe', 'any', 'randomNormal'].includes(move.target) ||
				source.m.exaltedAetherEntry === source.previouslySwitchedIn) return;
			source.m.exaltedAetherEntry = source.previouslySwitchedIn;
			this.boost({ spe: -1 }, target, source, this.effect);
		},
	};
	abilities.rightfulexalt = {
		name: 'Rightful Exalt', num: 11985, rating: 4, flags: {},
		...AwakeningDragonDescriptions.rightfulexalt,
	};
	composeSelectedAbility(abilities, 'rightfulexalt', ['serenegrace', 'innerfocus'], true);
}
