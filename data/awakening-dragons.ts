import type { AbilityDataTable } from '../sim/dex-abilities';
import { composeSelectedAbility } from './selected-mega-simplifications';

export const AwakeningDragonDescriptions = {
	exaltedaether: {
		shortDesc: 'Intimidate + Jetstream. Offenses and defenses rise 1.2x in Tailwind or 1.5x in Strong Winds.',
		desc: 'Intimidate lowers adjacent foes’ Attack on entry. Its Attack, Sp. Atk, Defense and Sp. Def are 1.2x in allied Tailwind or 1.5x in Strong Winds. Only the larger bonus applies. Once per switch-in, the first single-target Dragon or Flying attack to damage a surviving foe lowers its Speed by one stage. Jetstream Pressure builds once per move that damages opposing HP. Land a Flying hit and a Dragon hit in either order, then either to start Tailwind for two turns. This also calls Strong Winds for six turns on Mountain, Snowy Mountain or Volcanic Top, or eight on Sky Field. Aerilate-converted attacks count. Switching banks progress. While Tailwind is active, the ready charge waits.',
	},
	rightfulexalt: {
		shortDesc: 'Serene Grace + Inner Focus + Wind Power.',
		desc: 'Doubles eligible secondary chances and blocks flinching and Intimidate. Wind Power absorbs wind moves for +1 Sp. Atk and grants +1 Sp. Atk when Tailwind starts or on entry under Tailwind. Setting Tailwind clears confusion and accuracy drops. Strong Winds boost Sp. Atk each turn on Mountain, Snowy Mountain and Volcanic Top, both offenses elsewhere except Sky.',
	},
};

function exaltedWindBoost(this: Battle, stat: number, holder: Pokemon) {
	if (holder.effectiveWeather() === 'deltastream') return this.chainModify(1.5);
	if (holder.side.getSideCondition('tailwind')) return this.chainModify(1.2);
}

export function installAwakeningDragons(abilities: AbilityDataTable) {
	abilities.exaltedaether = {
		name: 'Exalted Aether', num: 11986, rating: 3, flags: {},
		...AwakeningDragonDescriptions.exaltedaether,
	};
	composeSelectedAbility(abilities, 'exaltedaether', ['intimidate'], true);
	abilities.exaltedaether.onModifyAtk = exaltedWindBoost;
	abilities.exaltedaether.onModifySpA = exaltedWindBoost;
	abilities.exaltedaether.onModifyDef = exaltedWindBoost;
	abilities.exaltedaether.onModifySpD = exaltedWindBoost;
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
	composeSelectedAbility(abilities, 'rightfulexalt', ['serenegrace', 'innerfocus', 'windpower'], true);
}
