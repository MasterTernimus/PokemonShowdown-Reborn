import { megaMeters } from './mega-meters';
import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

export const megaChargePerks = {
	stormbell: {
		shortDesc: 'Rain and Levitate. Surviving a weakness primes a Steel/Psychic hit to lower Sp. Atk.',
		detail: "Once per entry, surviving a super-effective attack from a foe primes the bell. The next Steel or Psychic attack that damages a foe lowers that foe’s Sp. Atk by one stage.",
	},
	lunarorbit: {
		shortDesc: 'Gravity, Magic Guard, Serene Grace and charge skips. A Fairy hit can ready a shared Meteor Beam.',
		detail: 'Once per entry, damaging a foe with a Fairy move under Gravity stores one instant Meteor Beam for the holder or an active ally. The normal charge-turn skip is used first. Leaving the field clears the stored beam.',
	},
	ironwill: {
		shortDesc: 'One hit anchors Steelix. At full pressure, a Steel hit or surviving at 1/4 HP heals 1/8 HP.',
		detail: 'Surviving an opposing attack that damages its HP adds one Iron Pressure charge per move. A super-effective attack fills both charges. Gaining the first charge heals 1/16 max HP and anchors the holder against forced switching. Once full, damaging a foe with a Steel move or surviving another opposing attack at 1/4 max HP or less spends both charges to heal 1/8 max HP. Switching banks the charges.',
	},
};

export const megaChargeMarkers: ConditionDataTable = {};
const meterNames: Record<string, string> = {};
for (const [id, , title] of megaMeters) {
	const key = title.toLowerCase().replace(/ /g, '');
	meterNames[key + 'charge'] = title + ' Charge';
	if (id !== 'woolyconductor') meterNames[key + 'ready'] = title + ' Ready';
}
for (const [id, name] of Object.entries({
	...meterNames,
	limitlessphysical: 'Limitless Physical', limitlessspecial: 'Limitless Special',
	infinityready: 'Infinity Ready', limitlessready: 'Limitless Ready',
	shrineslice: 'Shrine Slice', shrineother: 'Shrine Other', shrineready: 'Shrine Ready',
	forbiddenknowledgecharge: 'Forbidden Knowledge Charge', forbiddenknowledgeready: 'Forbidden Knowledge Ready',
	canopycharge: 'Canopy Charge', canopyready: 'Canopy Ready', footworkcharge: 'Footwork Charge',
	footworkready: 'Footwork Ready', leveecharge: 'Levee Charge', leveeready: 'Levee Ready',
	envycharge: 'Envy Charge', envyready: 'Envy Ready',
	knellcharge: 'Knell Charge', knellready: 'Knell Ready',
	lanterncharge: 'Lantern Charge', lanternready: 'Lantern Ready',
	lockjawcharge: 'Lockjaw Charge', lockjawready: 'Lockjaw Ready',
	sheltercharge: 'Shelter Charge', shelterready: 'Shelter Ready',
	solarbrandcharge: 'Solar Brand Charge', solarbrandready: 'Solar Brand Ready',
	iaicharge: 'Iai Charge', iaiready: 'Iai Ready',
	pridecharge: 'Pride Charge', highnoonready: 'High Noon Ready',
	illomencharge: 'Ill Omen Charge', illomenready: 'Ill Omen Ready',
	forgecharge: 'Forge Charge', forgeready: 'Forge Ready',
	jetstreamcharge: 'Jetstream Charge', jetstreamdragoncharge: 'Jetstream Dragon Charge', jetstreamready: 'Jetstream Ready',
	mistcharge: 'Mist Charge', mistready: 'Mist Ready', bastioncharge: 'Bastion Charge', bastionready: 'Bastion Ready',
	wardcharge: 'Ward Charge', wardready: 'Ward Ready', fracturecharge: 'Fracture Charge', fractureready: 'Fracture Ready',
	seismiccharge: 'Seismic Charge', seismicready: 'Seismic Ready', aftershockguard: 'Aftershock Guard',
	bellprimed: 'Bell Primed', orbitbeam: 'Orbit Beam', ironpressure: 'Iron Pressure', ironpressureready: 'Iron Pressure Ready',
})) {
	megaChargeMarkers[id as ID] = {
		name, noCopy: true,
		onStart(holder) { this.add('-start', holder, name); },
		onEnd(holder) { this.add('-end', holder, name, '[silent]'); },
	};
}

megaChargeMarkers.omenpulsecharged = {
	name: 'Omen Pulse Charged', noCopy: true,
	onStart(holder) { this.add('-start', holder, 'Omen Pulse Charged', '[silent]'); },
	onEnd(holder) { this.add('-end', holder, 'Omen Pulse Charged', '[silent]'); },
};

megaChargeMarkers.illomencooling = {
	name: 'Ill Omen Cooling', noCopy: true, duration: 2,
	onStart(holder) { this.add('-start', holder, 'Ill Omen Cooling', '[silent]'); },
	onEnd(holder) { this.add('-end', holder, 'Ill Omen Cooling', '[silent]'); },
	onResidualOrder: 100,
};

megaChargeMarkers.furnacecooling = {
	name: 'Furnace Cooling', noCopy: true, duration: 2,
	onStart(holder) { this.add('-start', holder, 'Furnace Cooling'); },
	onEnd(holder) { this.add('-end', holder, 'Furnace Cooling', '[silent]'); },
	onResidualOrder: 100,
};

megaChargeMarkers.lockjawtrap = {
	name: 'Lockjaw Trap', noCopy: true, duration: 2,
	onStart(target) { this.add('-activate', target, 'trapped', '[from] ability: Tidal Eruption'); },
	onTrapPokemon(target) {
		if (this.effectState.source.isActive && this.effectState.source.hp) target.tryTrap();
	},
	onAnySwitchOut(pokemon) {
		if (pokemon === this.effectState.source) this.effectState.target.removeVolatile('lockjawtrap');
	},
	onAnyFaint(pokemon) {
		if (pokemon === this.effectState.source) this.effectState.target.removeVolatile('lockjawtrap');
	},
};

megaChargeMarkers.mudbank = {
	name: 'Mudbank', duration: 3,
	onSideStart(side) { this.add('-sidestart', side, 'Mudbank', '[turns] 3'); },
	onSideEnd(side) { this.add('-sideend', side, 'Mudbank'); },
	onDamagePriority: 1,
	onDamage(damage, holder, source, effect) {
		if (source && !holder.isAlly(source) && effect.effectType === 'Move' && holder.getMoveHitData(effect).typeMod > 0) {
			return this.modify(damage, 0.5);
		}
	},
	onAfterDamageApplied(damage, holder, source, effect) {
		if (damage > 0 && source && !holder.isAlly(source) && effect.effectType === 'Move' &&
			holder.getMoveHitData(effect).typeMod > 0) holder.side.removeSideCondition('mudbank');
	},
};

megaChargeMarkers.footworkguard = {
	name: 'Footwork Guard', noCopy: true,
	onStart(holder) { this.add('-start', holder, 'Footwork Guard'); },
	onEnd(holder) { this.add('-end', holder, 'Footwork Guard'); },
	onSourceModifyDamage(damage, source, holder, move) {
		if (move.category === 'Physical' && !source.isAlly(holder)) return this.chainModify(0.65);
	},
	onAfterDamageApplied(damage, holder, source, effect) {
		if (damage > 0 && source && !source.isAlly(holder) && effect.effectType === 'Move' && effect.category === 'Physical') {
			holder.removeVolatile('footworkguard');
		}
	},
};

type ImpactMove = ActiveMove & { ironImpacts?: Map<Pokemon, number> };

export function installMegaChargePerks(abilities: AbilityDataTable) {
	const bell = abilities.stormbell;
	bell.onDamagingHit = function (damage, holder, attacker, move) {
		if (!holder.hp || damage <= 0 || holder.isAlly(attacker) || holder.getMoveHitData(move).typeMod <= 0 ||
			holder.m.bellPrimedEntry === holder.m.ultraRivalryEntryToken) return;
		holder.m.bellPrimedEntry = holder.m.ultraRivalryEntryToken;
		holder.addVolatile('bellprimed');
	};
	bell.onSourceDamagingHit = function (damage, target, holder, move) {
		if (damage <= 0 || target.isAlly(holder) || !this.movehasType(move, ['Steel', 'Psychic']) ||
			!holder.removeVolatile('bellprimed')) return;
		if (target.hp) this.boost({ spa: -1 }, target, holder, this.effect);
	};
	bell.onEnd = function (holder) { holder.removeVolatile('bellprimed'); };

	const orbit = abilities.lunarorbit;
	orbit.onSourceDamagingHit = function (damage, target, holder, move) {
		if (damage <= 0 || target.isAlly(holder) || !this.movehasType(move, 'Fairy') ||
			!this.field.getPseudoWeather('gravity') || holder.m.orbitBeamEntry === holder.m.ultraRivalryEntryToken) return;
		holder.m.orbitBeamEntry = holder.m.ultraRivalryEntryToken;
		holder.addVolatile('orbitbeam');
	};
	const entrySkip = orbit.onAllyChargeMove!;
	orbit.onAllyChargeMove = function (user, target, move) {
		const result = entrySkip.call(this, user, target, move);
		if (result !== undefined) return result;
		const holder: Pokemon = this.effectState.target;
		if (move.id === 'meteorbeam' && holder.hp && holder.isActive && holder.isAlly(user) &&
			holder.removeVolatile('orbitbeam')) {
			this.add('-activate', holder, 'ability: Lunar Orbit');
			return false;
		}
	};
	orbit.onEnd = function (holder) { holder.removeVolatile('orbitbeam'); };

	const iron = abilities.ironwill;
	iron.onAfterDamageApplied = function (damage, holder, attacker, effect) {
		if (!holder.hp || damage <= 0 || effect?.effectType !== 'Move' || !attacker || holder.isAlly(attacker)) return;
		const move: ImpactMove = effect;
		const impacts = move.ironImpacts ||= new Map();
		const levels = holder.getMoveHitData(move).typeMod > 0 ? 2 : 1;
		impacts.set(holder, Math.max(impacts.get(holder) || 0, levels));
	};
	iron.onAnyAfterAttackResolved = function (user, target, move: ImpactMove) {
		const holder: Pokemon = this.effectState.target;
		const levels = move.ironImpacts?.get(holder);
		if (!levels || !holder.hp || !holder.isActive) return;
		move.ironImpacts!.delete(holder);
		if (holder.volatiles.ironpressureready) {
			if (holder.hp <= holder.maxhp / 4) {
				holder.removeVolatile('ironpressureready');
				this.heal(holder.baseMaxhp / 8, holder, holder, this.effect);
			}
			return;
		}
		const partial = holder.removeVolatile('ironpressure');
		if (!partial) this.heal(holder.baseMaxhp / 16, holder, holder, this.effect);
		holder.addVolatile(partial || levels === 2 ? 'ironpressureready' : 'ironpressure');
	};
	iron.onDragOutPriority = 1;
	iron.onDragOut = function (holder) {
		if (!holder.volatiles.ironpressure && !holder.volatiles.ironpressureready) return;
		this.add('-activate', holder, 'ability: Iron Will');
		return null;
	};
	iron.onSourceDamagingHit = function (damage, target, holder, move) {
		if (damage <= 0 || holder.isAlly(target) || !this.movehasType(move, 'Steel') ||
			!holder.removeVolatile('ironpressureready')) return;
		this.heal(holder.baseMaxhp / 8, holder, holder, this.effect);
	};
	iron.onStart = function (holder) {
		if (holder.m.bankedIronPressure) holder.addVolatile(holder.m.bankedIronPressure);
		delete holder.m.bankedIronPressure;
	};
	iron.onEnd = function (holder) {
		if (holder.beingCalledBack && holder.hp) {
			holder.m.bankedIronPressure = holder.volatiles.ironpressureready ? 'ironpressureready' :
				holder.volatiles.ironpressure ? 'ironpressure' : undefined;
		}
		holder.removeVolatile('ironpressure');
		holder.removeVolatile('ironpressureready');
	};
}
