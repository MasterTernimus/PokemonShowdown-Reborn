import type { AbilityDataTable } from '../sim/dex-abilities';
import { installCursedArmament } from './cursed-armament';

export function composeSelectedAbility(
	abilities: AbilityDataTable,
	id: string,
	parts: string[],
	checkSuppression = false,
) {
	const table = abilities as any;
	const previous = table[id];
	const result: any = Object.fromEntries(
		Object.entries(previous).filter(([key]) => !key.startsWith('on')),
	);
	const keys = new Set(
		parts.flatMap(part => Object.keys(table[part]).filter(key => key.startsWith('on'))),
	);
	for (const key of keys) {
		const handlers = parts.map(part => table[part][key]).filter(value => value !== undefined);
		if (!handlers.some(value => typeof value === 'function')) {
			result[key] = handlers[0];
			continue;
		}
		result[key] = function (this: Battle, ...args: any[]) {
			let returned;
			for (const part of parts) {
				const component = this.dex.abilities.get(part);
				if (
					checkSuppression &&
					component.flags.breakable &&
					this.suppressingAbility(this.effectState.target, component)
				)
					continue;
				const handler = (component as any)[key];
				if (handler === undefined) continue;
				const value = typeof handler === 'function' ? handler.apply(this, args) : handler;
				if (value === false || value === null || value === 0) return value;
				if (value !== undefined) returned = value;
			}
			return returned;
		};
	}
	table[id] = result;
}

/** Only the individually selected component changes; no broad audit cuts. */
export function installSelectedMegaSimplifications(abilities: AbilityDataTable) {
	installCursedArmament(abilities);
	const compose = (id: string, parts: string[]) => composeSelectedAbility(abilities, id, parts);
	// Tidal Monarch is its own defensive package; Bombardment adds Stalwart.
	compose('waterbarrage', ['shellarmor', 'raindish']);
	compose('siegelauncher', ['waterbarrage', 'stalwart']);
	compose('neurotoxin', ['hydrabond', 'regenerator']);
	compose('surgeconduit', ['lightningrod', 'rockhead']);
	compose('railguncircuit', ['lightningrod']);
	abilities.railguncircuit.onSourceDamagingHit = function (damage, target, source, move) {
		if (
			damage <= 0 ||
			source.isAlly(target) ||
			move.category !== 'Special' ||
			!this.movehasType(move, 'Electric')
		)
			return;
		target.side.removeSideCondition('lightscreen');
		target.side.removeSideCondition('auroraveil');
	};
	compose('enlightenment', ['innerfocus', 'limber']);
	const focus = abilities.enlightenment;
	const preventFlinch = focus.onTryAddVolatile!;
	const preventParalysis = focus.onSetStatus!;
	focus.onTryAddVolatile = function (status, holder, foe, effect) {
		const result = preventFlinch.call(this, status, holder, foe, effect);
		if (result === null && status.id === 'flinch' && foe && !holder.isAlly(foe)) {
			holder.addVolatile('martialfocus', foe, this.effect);
		}
		return result;
	};
	focus.onSetStatus = function (status, holder, foe, effect) {
		const result = preventParalysis.call(this, status, holder, foe, effect);
		if (result === false && status.id === 'par' && foe && !holder.isAlly(foe)) {
			holder.addVolatile('martialfocus', foe, this.effect);
		}
		return result;
	};
	compose('stormfright', ['stormpower', 'lightningrod']);
	compose('apexcleave', ['dualwield', 'moxie']);
	compose('streettyrant', ['intimidate', 'moldbreaker']);
	compose('adaptivepower', ['magicguard', 'hugepower']);
	compose('phantomfist', ['unseenfist', 'aftermath', 'selfsufficient']);
	compose('toxicrenewal', ['adaptability']);
	abilities.toxicrenewal.onSourceAfterDamageApplied = function (damage, target, source, move) {
		if (move.effectType !== 'Move' || damage <= 0 || !target.hp || source.isAlly(target) || target.status ||
			!this.movehasType(move, 'Poison') || move.category === 'Status' ||
			!['normal', 'adjacentFoe', 'any', 'randomNormal'].includes(move.target) ||
			source.m.toxicRenewalEntry === source.m.ultraRivalryEntryToken) return;
		if (target.trySetStatus('psn', source, this.effect)) source.m.toxicRenewalEntry = source.m.ultraRivalryEntryToken;
	};
	compose('freezerburn', ['slushrush', 'levitate']);
	compose('solarhydra', ['hydrabond', 'grassysurge']);
	compose('royalsun', ['supremeoverlord', 'drought']);
	compose('toxicbloom', ['pollenbloom', 'selfsufficient']);
	compose('draconicforce', ['strongjaw', 'roughskin']);
	compose('astralwitchcraft', ['magicguard', 'magician']);
	compose('primalego', ['hospitality', 'aromaveil']);
	compose('terraresolve', ['suctioncups', 'solidrock']);
	compose('burningspirit', ['magmaarmor', 'flamebody']);

	compose('emperorsresolve', ['competitive']);
	compose('burningego', ['magmaarmor']);
	compose('queensguard', ['shedskin', 'intimidate']);
	compose('shadowcurrent', ['anticipation', 'infiltrator']);
	compose('perfectstriker', ['striker', 'libero']);
	// Eternal Flower already supplies move-level Mold Breaker; only its entry is additional.
	compose('ange', ['eternalflower']);
	abilities.ange.onStart = abilities.moldbreaker.onStart;

	// A later installation used to restore Shield Dust to both evolution packages.
	delete abilities.spiralevolution.onModifySecondaries;
	// The later explicit selection also removes Parental Bond's Ghost-immunity bypass.
	delete abilities.parentalbond.onModifyMove;
	// Keep the already-approved confusion protection and Opportunist state machine.
	delete abilities.uncheckedassault.onBasePower;
	const uncheckedUpdate = abilities.uncheckedassault.onUpdate;
	const uncheckedStatus = abilities.uncheckedassault.onSetStatus;
	const uncheckedVolatile = abilities.uncheckedassault.onTryAddVolatile;
	abilities.uncheckedassault.onUpdate = function (pokemon) {
		uncheckedUpdate?.call(this, pokemon);
		this.dex.abilities.get('limber').onUpdate?.call(this, pokemon);
		this.dex.abilities.get('vitalspirit').onUpdate?.call(this, pokemon);
	};
	abilities.uncheckedassault.onSetStatus = function (status, target, source, effect) {
		const result = uncheckedStatus?.call(this, status, target, source, effect);
		if (result !== undefined) return result;
		const limberResult = this.dex.abilities
			.get('limber')
			.onSetStatus?.call(this, status, target, source, effect);
		if (limberResult !== undefined) return limberResult;
		return this.dex.abilities
			.get('vitalspirit')
			.onSetStatus?.call(this, status, target, source, effect);
	};
	abilities.uncheckedassault.onTryAddVolatile = function (status, target, source, effect) {
		const result = uncheckedVolatile?.call(this, status, target, source, effect);
		if (result !== undefined) return result;
		return this.dex.abilities
			.get('vitalspirit')
			.onTryAddVolatile?.call(this, status, target, source, effect);
	};
	// The earlier passive-separation override removed this handler. The final
	// approved composition retains full Limber alongside Vital Spirit.
	abilities.uncheckedassault.onTryBoost = abilities.limber.onTryBoost;
	abilities.uncheckedassault.onModifyAtkPriority = 5;
	abilities.uncheckedassault.onModifySpAPriority = 5;
	abilities.uncheckedassault.onModifyAtk = abilities.vitalspirit.onModifyAtk;
	abilities.uncheckedassault.onModifySpA = abilities.vitalspirit.onModifySpA;
	abilities.nighthunt.onStart = function (pokemon) {
		this.dex.abilities.get('intimidate').onStart?.call(this, pokemon);
		this.dex.abilities.get('illuminate').onStart?.call(this, pokemon);
	};
	abilities.nighthunt.onModifyMove = abilities.illuminate.onModifyMove;
}
