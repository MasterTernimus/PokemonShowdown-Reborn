import type { AbilityDataTable } from '../sim/dex-abilities';

import { composeSelectedAbility } from './selected-mega-simplifications';
import { SovereignPairs, setSovereignDuration } from './sovereign-approved-data';
export function installApprovedSovereigns(abilities: AbilityDataTable) {
	// Updraft's allowance belongs to the Pokemon's entry, including base-to-Mega transitions.
	delete abilities.updraft.onStart;
	abilities.updraft.onAfterEachBoost = abilities.competitive.onAfterEachBoost;
	abilities.updraft.onBasePower = abilities.competitive.onBasePower;
	abilities.updraft.onSourceDamagingHit = function (damage, target, source, move) {
		if (damage <= 0 || target.isAlly(source) || move.type !== 'Flying' || source.m.updraftUsed) return;
		const ally = source.adjacentAllies().filter(pokemon => pokemon.hp && !pokemon.fainted)
			.sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0];
		source.m.updraftUsed = true;
		this.boost({ spe: 1 }, ally || source, source, this.effect);
	};
}

export function installSovereignKits(abilities: AbilityDataTable) {
	const sandHit = abilities.sandsovereign.onSourceDamagingHit;
	const frostHit = abilities.frostsovereign.onSourceDamagingHit;
	for (const [id, parts] of Object.entries(SovereignPairs)) composeSelectedAbility(abilities, id, parts);
	abilities.sandsovereign.onSourceDamagingHit = sandHit;
	abilities.frostsovereign.onSourceDamagingHit = frostHit;
	for (const [id, setter, weather] of [
		['sunsovereign', 'drought', 'sunnyday'],
		['sandsovereign', 'sandstream', 'sandstorm'],
		['frostsovereign', 'snowwarning', 'hail'],
	] as const) {
		const start = abilities[id].onStart;
		abilities[id].onStart = function (pokemon) {
			const passive = pokemon.getPassives().includes(setter);
			if (!passive && id !== 'sunsovereign') abilities[setter].onStart?.call(this, pokemon);
			if ((passive || id !== 'sunsovereign') &&
				(this.field.weather === weather || (weather === 'hail' && this.field.weather === 'snow'))) {
				setSovereignDuration(this);
			}
			start?.call(this, pokemon);
		};
	}
	abilities.stormsovereign.onStart = function (pokemon) {
		this.field.setWeather('deltastream', pokemon, this.dex.abilities.get('stormsovereign'));
		if (this.field.weather === 'deltastream') setSovereignDuration(this);
	};
}
