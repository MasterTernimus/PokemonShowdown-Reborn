import type { AbilityDataTable } from '../sim/dex-abilities';
import { composeSelectedAbility } from './selected-mega-simplifications';

export const AwakeningDragonDescriptions = {
	exaltedaether: {
		shortDesc: 'Intimidate. Flying and Dragon hits in either order ready a two-turn Tailwind.',
		desc: 'On entry, Intimidate lowers adjacent foes’ Attack by one stage. Once per switch-in, the first single-target Dragon or Flying attack to damage a surviving foe lowers its Speed by one stage. Jetstream Pressure builds once per move that damages opposing HP. Land a Flying hit and a Dragon hit in either order, then either to start Tailwind for two turns. This also calls Strong Winds for six turns on Mountain, Snowy Mountain or Volcanic Top, or eight on Sky Field. Aerilate-converted attacks count. Switching banks progress. While Tailwind is active, the ready charge waits.',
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
	};
	composeSelectedAbility(abilities, 'exaltedaether', ['intimidate'], true);
	abilities.exaltedaether.onSourceDamagingHit = function (damage, target, source, move) {
		if (!damage || !target.hp || source.isAlly(target) || move.category === 'Status' ||
			!this.movehasType(move, ['Dragon', 'Flying']) ||
			!['normal', 'adjacentFoe', 'any', 'randomNormal'].includes(move.target) ||
			source.m.exaltedAetherEntry === source.previouslySwitchedIn) return;
		source.m.exaltedAetherEntry = source.previouslySwitchedIn;
		this.boost({ spe: -1 }, target, source, this.effect);
	};
	abilities.rightfulexalt = {
		name: 'Rightful Exalt', num: 11985, rating: 4, flags: {},
		...AwakeningDragonDescriptions.rightfulexalt,
	};
	composeSelectedAbility(abilities, 'rightfulexalt', ['serenegrace', 'innerfocus'], true);
}
