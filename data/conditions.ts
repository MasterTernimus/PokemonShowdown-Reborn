import { categoryPower } from '../sim/signature-category-power';
import { resolveUltraEgoCombat } from '../sim/ultra-rivalry';
import { updatePreparedIndicator } from './grand-strategy';
import { updateRelicArmorIndicator } from './relic-armor';
import { protectsWarnedMove } from './warned-moves';
import { ShelterConditions } from './shelter-audit-reworks';
import { JackpotConditions } from './jackpot-salvation';
import { startRaid } from '../sim/gmax-raid';
import { resolveForesight } from './foresight-memory';

import { toID } from '../sim/dex-data';
function isFreeRagingFury(battle: Battle, move: string) {
	return (move === 'ragingfury' || move === 'blazingfury') &&
		battle.field.isTerrain(['dragonsdenterrain', 'volcanicterrain', 'burningterrain']);
}

export const Conditions: import('../sim/dex-conditions').ConditionDataTable = {
	summitblaze: { name: 'Summit Blaze', noCopy: true },
	summittrap: {
		name: 'Summit Trap', duration: 1, noCopy: true,
		onStart(pokemon) {
			this.add('-singleturn', pokemon, 'move: Shell Trap');
			this.add('-message', pokemon.name + ' primed a trap!');
		},
		onDamagingHit(damage, holder, source, move) {
			if (damage && !holder.isAlly(source) && move.category === 'Physical') this.effectState.trigger = source;
		},
		onAnyAfterMove(source) {
			const holder = this.effectState.target;
			if (!holder.hp || this.effectState.trigger !== source) return;
			holder.removeVolatile('summittrap');
			const trap = this.dex.getActiveMove('shelltrap');
			delete trap.onTryMove;
			delete trap.priorityChargeCallback;
			trap.basePower = 150;
			trap.category = 'Special';
			trap.target = 'allAdjacentFoes';
			this.actions.useMove(trap, holder, { sourceEffect: this.dex.items.get('telluricseed') });
		},
		onEnd(holder) {
			if (!this.effectState.trigger && holder.hp) this.add('-message', holder.name + "'s shell trap didn't work!");
		},
	},
	shadowsky: {
		name: 'Shadow Sky', effectType: 'Weather', duration: 5,
		durationCallback() { return this.field.isTerrain('skyterrain') ? 8 : 5; },
		onFieldStart() { this.add('-weather', 'Shadow Sky', `[turns] ${this.effectState.duration}`); },
		onFieldResidualOrder: 1,
		onFieldResidual() { this.add('-weather', 'Shadow Sky', '[upkeep]'); this.eachEvent('Weather'); },
		onFieldEnd() { this.add('-weather', 'none'); },
	},
	crossfirecount: {
		name: 'Crossfire Count', duration: 1, noCopy: true,
		onEnd(target) {
			if (this.effectState.reduction) this.add('-end', target, 'Crossfire Guard ' + this.effectState.reduction, '[silent]');
		},
	},
	rearguard: {
		name: 'Rear Guard', duration: 1, noCopy: true,
		onSetStatus(status, target, source) {
			if (source && source === this.effectState.secondarySource) return false;
		},
		onTryAddVolatile(status, target, source) {
			if (source && source === this.effectState.secondarySource && status.id === 'flinch') return false;
		},
		onTryBoost(boost, target, source) {
			if (!source || source !== this.effectState.secondarySource) return;
			for (const stat of Object.keys(boost) as BoostID[]) if ((boost[stat] || 0) < 0) delete boost[stat];
		},
		onStart(holder) { this.add('-start', holder, 'Rear Guard'); },
		onEnd(holder) { this.add('-end', holder, 'Rear Guard', '[silent]'); },
	},
	turnaboutfoes: { name: 'Turnabout Foes', duration: 1, noCopy: true },
	turnaboutused: { name: 'Turnabout Used', noCopy: true },
	crossfirebrace: {
		name: 'Crossfire Brace', duration: 1, noCopy: true,
		onStart(target) { this.add('-start', target, 'Crossfire Brace'); },
		onEnd(target) { this.add('-end', target, 'Crossfire Brace', '[silent]'); },
	},
	retaliatewindow: { name: 'Retaliate Window', noCopy: true },
	corneredinstinctused: { name: 'Cornered Instinct Used', noCopy: true },
	crossfirerecoveryused: { name: 'Crossfire Recovery Used', noCopy: true },
	corneredinstinctready: {
		name: 'Cornered Instinct Ready', duration: 2, noCopy: true,
		onStart(target) { this.add('-start', target, 'Cornered Instinct Ready'); },
		onEnd(target) { this.add('-end', target, 'Cornered Instinct Ready', '[silent]'); },
	},
	...JackpotConditions,
	ultraegocombat: {
		name: 'Ultra Ego Combat',
		noCopy: true,
	},
	aimassistlock: {
		name: 'Aim Assist Lock',
		noCopy: true,
		onStart(holder, target) {
			this.effectState.expires = this.turn + 1;
			this.add('-anim', holder, 'Lock-On', target);
			this.add('-activate', holder, 'move: Lock-On', `[of] ${target}`);
			this.add('-start', holder, 'Aim Assist Lock', '[silent]');
		},
		onResidualOrder: 29,
		onResidual(holder) {
			if (this.turn >= this.effectState.expires) holder.removeVolatile('aimassistlock');
		},
		onAnySwitchOut(pokemon) {
			if (pokemon === this.effectState.source || pokemon === this.effectState.target) {
				this.effectState.target.removeVolatile('aimassistlock');
			}
		},
		onAnyFaint(pokemon) {
			if (pokemon === this.effectState.source || pokemon === this.effectState.target) {
				this.effectState.target.removeVolatile('aimassistlock');
			}
		},
		onEnd(holder) {
			this.add('-end', holder, 'Aim Assist Lock', '[silent]');
		},
	},
	activenoguard: {
		name: 'Active No Guard',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'Active No Guard');
		},
		onModifyMove(move) {
			move.accuracy = true;
		},
		onAnyInvulnerability(target, source) {
			if (source === this.effectState.target) return 0;
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'Active No Guard');
		},
	},
	prepared: {
		name: 'Prepared',
		noCopy: true,
		onStart(target, source) {
			this.effectState.owners = [source];
			updatePreparedIndicator(this, target);
		},
		onRestart(target, source) {
			if (!this.effectState.owners.includes(source)) this.effectState.owners.push(source);
			updatePreparedIndicator(this, target);
		},
		onUpdate(target) {
			updatePreparedIndicator(this, target);
		},
		onEnd(target) {
			if (this.effectState.visibleKey) this.add('-end', target, 'Prepared');
		},
	},
	moltenguard: {
		name: 'Molten Guard',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'Molten Guard');
		},
		onDamagingHit(damage, target, source, move) {
			if (
				damage <= 0 || !target.hasAbility('infernaldominion') ||
				target.isAlly(source) ||
				move.category === 'Status' ||
				!this.movehasType(move, 'Rock')
			)
				return;
			target.removeVolatile('moltenguard');
		},
		onAfterSubDamage(damage, target, source, move) {
			if (damage > 0 && target.hasAbility('infernaldominion') && !target.isAlly(source) && this.movehasType(move, 'Rock')) {
				target.removeVolatile('moltenguard');
			}
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'Molten Guard');
		},
	},
	silentactready: { name: 'silentactready', noCopy: true },
	ringmasterspent: { name: 'ringmasterspent', noCopy: true },
	dissonantechomark: {
		name: 'dissonantechomark',
		onResidual() {
			const state = this.effectState;
			if (
				this.turn >= state.expires ||
				!state.source?.hp ||
				!state.source.isActive ||
				!state.source.hasAbility('dissonantecho') ||
				!state.marked?.hp ||
				!state.marked.isActive
			) {
				state.target.removeSideCondition('dissonantechomark');
			}
		},
	},
	venompincerspent: { name: 'venompincerspent', noCopy: true },
	glacialheartice: {
		name: 'glacialheartice',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'glacialheartice', '[silent]');
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'glacialheartice', '[silent]');
		},
	},
	glacialheartdragon: {
		name: 'glacialheartdragon',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'glacialheartdragon', '[silent]');
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'glacialheartdragon', '[silent]');
		},
	},
	...ShelterConditions,
	shadowdoublespent: {
		name: 'Shadow Double spent',
		noCopy: true,
		onStart() {
			this.effectState.armed = true;
		},
	},
	crossfirecharge: { name: 'Crossfire charge', noCopy: true },

	dredgerturn: { name: 'Dredger turn', noCopy: true, duration: 1 },
	rivalmaliceactive: {
		name: 'rivalmaliceactive', noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'Rival Malice', '[silent]');
			this.add('-message', pokemon.name + "'s Rival Malice raised its Speed to 1.5x while a foe is poisoned!");
		},
		onEnd(pokemon) { this.add('-end', pokemon, 'Rival Malice', '[silent]'); },
	},
	relicarmoractive: {
		name: 'relicarmoractive',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'relicarmoractive', '[silent]');
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'relicarmoractive', '[silent]');
		},
		onUpdate(pokemon) {
			updateRelicArmorIndicator(this, pokemon);
		},
	},
	relicarmorfield: {
		name: 'relicarmorfield',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'relicarmorfield', '[silent]');
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'relicarmorfield', '[silent]');
		},
		onUpdate(pokemon) {
			updateRelicArmorIndicator(this, pokemon);
		},
	},
	cocoonactive: {
		name: 'Cocoon active',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'cocoonactive', '[silent]');
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'cocoonactive', '[silent]');
		},
	},
	blazeactive: {
		name: 'Blaze active',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'blazeactive', '[silent]');
			this.add('-message', `${pokemon.name}'s Blaze is active!`);
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'blazeactive', '[silent]');
		},
	},
	torrentactive: {
		name: 'Torrent active',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'torrentactive', '[silent]');
			this.add('-message', `${pokemon.name}'s Torrent is active!`);
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'torrentactive', '[silent]');
		},
	},
	overgrowactive: {
		name: 'Overgrow active',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'overgrowactive', '[silent]');
			this.add('-message', `${pokemon.name}'s Overgrow is active!`);
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'overgrowactive', '[silent]');
		},
	},
	warnedmoves: {
		name: 'Warned Moves',
		noCopy: true,
		// Resolve the actual damage before Endure, Sturdy, and Focus Sash inspect it.
		onDamagePriority: 0,
		onDamage(damage, target, source, effect) {
			if (!protectsWarnedMove(target, source, effect)) return;
			const omen = this.effectState.omenOpponents?.get(source);
			if (omen?.anticipation === effect.id && target.hasAbilityOrPassive('omensight')) {
				const forewarn = omen.forewarn === effect.id ? 0.75 : 0.8;
				damage = this.modifyAbilityGuard(damage, forewarn);
			}
			return this.modifyAbilityGuard(damage, 0.75);
		},
	},
	artilleryreload: {
		name: 'artilleryreload',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'artilleryreload', '[silent]');
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'artilleryreload', '[silent]');
		},
		onModifyBoostPriority: 10,
		onModifyBoost(boosts, pokemon) {
			if (!pokemon.hasAbility('heavyartillery') || this.suppressingAbility(pokemon)) return;
			for (const stat of ['def', 'spd'] as const)
				if (boosts[stat] !== undefined) boosts[stat] = Math.min(6, boosts[stat] + 1);
		},
		onTryMovePriority: -100,
		onTryMove(pokemon, target, move) {
			if (move.category === 'Status') return;
			pokemon.m.heavyArtilleryFiredTurn = this.turn;
			pokemon.removeVolatile('artilleryreload');
			pokemon.addVolatile('artilleryfired', pokemon, this.effect);
		},
		onUpdate(pokemon) {
			if (pokemon.ability !== 'heavyartillery') pokemon.removeVolatile('artilleryreload');
		},
	},
	artilleryfired: {
		name: 'artilleryfired',
		noCopy: true,
		onStart(pokemon) {
			this.add('-start', pokemon, 'artilleryfired', '[silent]');
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'artilleryfired', '[silent]');
		},
		onModifyBoostPriority: 10,
		onModifyBoost(boosts, pokemon) {
			if (!pokemon.hasAbility('heavyartillery') || this.suppressingAbility(pokemon)) return;
			for (const stat of ['def', 'spd'] as const)
				if (boosts[stat] !== undefined) boosts[stat] = Math.max(-6, boosts[stat] - 1);
		},
		onTryMovePriority: -100,
		onTryMove(pokemon, target, move) {
			if (move.category === 'Status') return;
			pokemon.m.heavyArtilleryFiredTurn = this.turn;
		},
		onUpdate(pokemon) {
			if (pokemon.ability !== 'heavyartillery') pokemon.removeVolatile('artilleryfired');
		},
	},
	starterpassives: {
		name: 'Starter Passives',
		onBasePowerPriority: 22,
		onBasePower(power, source, target, move) {
			if (source.getPassives().includes('proficient')) {
				return this.dex.abilities
					.get('proficient')
					.onBasePower?.call(this, power, source, target, move);
			}
		},

		onModifyAtkPriority: 5,
		onModifyAtk(atk, source, target, move) {
			for (const id of source.getPassives()) {
				if (id !== 'proficient')
					this.dex.abilities.getHandler(id, 'onModifyAtk')?.call(this, atk, source, target, move);
			}
		},
		onModifySpAPriority: 5,
		onModifySpA(atk, source, target, move) {
			for (const id of source.getPassives()) {
				if (id !== 'proficient')
					this.dex.abilities.getHandler(id, 'onModifySpA')?.call(this, atk, source, target, move);
			}
		},
	},
	vanguardlaststand: {
		name: 'Vanguard Last Stand',
		noCopy: true,
		onStart(pokemon) {
			this.effectState.turn = this.turn;
			this.add('-activate', pokemon, 'ability: Vanguard');
		},
		onDamagePriority: -100,
		onDamage(damage, target) {
			if (this.effectState.turn === this.turn && damage >= target.hp) return target.hp - 1;
		},
		onResidualOrder: 1000,
		onResidual(pokemon) {
			if (this.turn > this.effectState.turn) pokemon.removeVolatile('vanguardlaststand');
		},
	},
	foresightmemory: {
		name: 'Foresight Memory',
		onFieldResidualOrder: -100,
		onFieldResidual() {
			resolveForesight(this);
		},
	},
	megaenergy: {
		name: 'Mega Energy',
	},
	terrainaura: {
		name: 'Terrain Aura',
		onSetStatus(status, target) {
			if (!target.hasGravityExemption() || target.isSemiInvulnerable()) return;
			if (
				this.field.isAura('mistyterrain') ||
				(this.field.isAura('electricterrain') && status.id === 'slp')
			)
				return false;
		},
		onTryAddVolatile(status, target) {
			if (!target.hasGravityExemption() || target.isSemiInvulnerable()) return;
			if (
				(this.field.isAura('mistyterrain') && status.id === 'confusion') ||
				(this.field.isAura('electricterrain') && status.id === 'yawn')
			)
				return null;
		},
		onTryHitPriority: 4,
		onTryHit(target, source, move) {
			if (
				!target.hasGravityExemption() ||
				target.isSemiInvulnerable() ||
				!this.field.isAura('psychicterrain') ||
				!source ||
				target.isAlly(source) ||
				!move ||
				!this.isBlockablePriority(move) ||
				move.target === 'self' ||
				['followme', 'ragepowder', 'spotlight'].includes(move.id)
			)
				return;
			this.add('-activate', target, 'move: Psychic Terrain');
			return null;
		},
		onAfterDamageApplied(damage, target, source, move) {
			if (
				damage > 0 &&
				source &&
				!target.isAlly(source) &&
				move?.effectType === 'Move' &&
				this.field.isAura('frozenaura')
			) {
				(move as any).frozenAuraDamage = true;
			}
		},
		onAfterSubDamage(damage, target, source, move) {
			if (damage > 0 && source && !target.isAlly(source) && this.field.isAura('frozenaura'))
				(move as any).frozenAuraDamage = true;
		},
		onModifySpD(spd, pokemon) {
			if (this.field.isAura('mistyterrain') && pokemon.hasType('Fairy'))
				return this.chainModify(1.5);
		},
		onModifyMovePriority: -100,
		onModifyMove(move) {
			const aura = this.field.getAura();
			if (!aura) return;
			const addedType = aura.secondaryTypeAdditions[move.id];
			if (addedType) {
				const types = move.types || [move.type];
				move.types = types.includes(addedType) ? types : [...types, addedType];
			}
		},
		onBasePowerPriority: 5,
		onBasePower(basePower, source, target, move) {
			let multiplier = this.field.auraPowerMultiplier(source, target, move);
			if (move.id === 'terrainpulse') multiplier *= 2;
			return this.chainModify(multiplier);
		},
		onPrepareHit(target, source, move) {
			const aura = this.field.getAura();
			if (move.id !== 'secretpower' || !aura) return;
			this.attrLastMove('[still]');
			this.add('-anim', source, this.dex.moves.get(aura.secretPowerMove).name, target);
		},
		onResidualOrder: 5,
		onResidualSubOrder: 2,
		onResidual(pokemon) {
			if (
				this.field.isAura('grassyterrain') &&
				pokemon.canBenefitFromTerrain() &&
				!pokemon.isSemiInvulnerable()
			) {
				this.heal(pokemon.baseMaxhp / 16, pokemon, pokemon);
			}
		},
		onFieldResidualOrder: 27,
		onFieldResidualSubOrder: 8,
		onFieldResidual() {
			this.field.tickAura();
		},
	},
	soulsiphonblock: {
		name: 'Soul Siphon Block',
		duration: 2,
		noCopy: true,
		onStart(pokemon, source, effect) {
			const name = effect?.id === 'voltsiphon' ? 'Volt Siphon' : 'Soul Siphon';
			this.add('-start', pokemon, 'move: Heal Block', '[from] ability: ' + name);
		},
		onRestart() {
			this.effectState.duration = 2;
		},
		onDisableMove(pokemon) {
			for (const slot of pokemon.moveSlots) {
				if (this.dex.moves.get(slot.id).flags['heal']) pokemon.disableMove(slot.id);
			}
		},
		onBeforeMovePriority: 6,
		onBeforeMove(pokemon, target, move) {
			if (move.flags['heal'] && !move.isZ && !move.isMax) {
				this.add('cant', pokemon, 'move: Heal Block', move);
				return false;
			}
		},
		onTryHeal() {
			return false;
		},
		onResidualOrder: 28,
		onEnd(pokemon) {
			this.add('-end', pokemon, 'move: Heal Block');
		},
	},
	ghostresistance: {
		name: 'Ghost Resistance',
		onSourceModifyDamage(damage, source, target, move) {
			if (move.category !== 'Status' && this.movehasType(move, 'Ghost')) {
				return this.chainModify(0.5);
			}
		},
	},
	resuscitationpending: {
		name: 'Resuscitation Pending',
		noCopy: true,
		onDamage() {
			return false;
		},
		onTryHit(target, source) {
			if (target !== source) return null;
		},
		onBeforeMove(pokemon) {
			this.add('cant', pokemon, 'ability: Parasitism');
			return false;
		},
		onResidualOrder: 29,
		onResidual(pokemon) {
			if (!pokemon.hp || pokemon.baseSpecies.baseSpecies !== 'Parasect') {
				pokemon.removeVolatile('resuscitationpending');
				return;
			}

			// Treat the revival like a fresh battle state without restoring PP or items.
			pokemon.cureStatus();
			pokemon.clearVolatile();
			this.add('-clearboost', pokemon);
			pokemon.formeChange('Parasect-Parasite', this.dex.abilities.get('parasitism'), true);
			this.actions.refreshMegaOptions(pokemon);
			this.add('-message', `${pokemon.name} was fully revived as Parasect-Parasite!`);
			this.heal(pokemon.maxhp, pokemon, pokemon, this.dex.abilities.get('resuscitation'));
		},
	},
	powerofalchemycore: {
		name: 'Power of Alchemy Core',
		onImmunity(type, pokemon) {
			return this.dex.abilities.get('selfsufficient').onImmunity?.call(this, type, pokemon);
		},
		onResidual(pokemon) {
			this.dex.abilities.get('selfsufficient').onResidual?.call(this, pokemon);
		},
		onSwitchOut(pokemon) {
			this.dex.abilities.get('regenerator').onSwitchOut?.call(this, pokemon);
		},
	},
	parentalbondmotherguard: {
		name: 'Mother Guard',
		onStart(pokemon) {
			this.add('-start', pokemon, 'Mother Guard');
		},
		onDamage(damage, target, source, effect) {
			if (effect.effectType !== 'Move') return false;
		},
	},
	shadowforceguard: {
		name: 'Shadow Force Guard',
		duration: 2,
		onStart(pokemon) {
			this.add('-start', pokemon, 'Shadow Force Guard');
		},
		onDamage(damage, target, source, effect) {
			return this.modify(damage, 0.75);
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'Shadow Force Guard');
		},
	},
	stellarhealing: {
		name: 'Stellar Healing',
		onResidualOrder: 9,
		onResidual(pokemon) {
			if (pokemon.terastallized === 'Stellar') {
				this.heal(pokemon.baseMaxhp / 16, pokemon, pokemon);
			}
		},
	},
	gmaxhealing: {
		name: 'G-Max Healing',
	},
	illusioncopy: {
		name: 'Illusion Copy',
		onUpdate(pokemon) {
			if (pokemon.m.perfectIllusion && pokemon.ignoringAbility()) {
				this.singleEvent('End', this.dex.abilities.get('illusion'), pokemon.abilityState, pokemon);
			}
		},
		onBasePower(basePower, source, target, move) {
			if (source.m.perfectIllusion && source.ability !== 'perfectillusion') {
				return this.dex.abilities
					.get('perfectillusion')
					.onBasePower?.call(this, basePower, source, target, move);
			}
		},
		onImmunity(type, pokemon) {
			if (pokemon.m.perfectIllusion && type === 'hail' && this.field.isTerrain('coldeclipseterrain'))
				return false;
		},
		onModifyMove(move, pokemon) {
			if (
				pokemon.illusion?.getTypes().some(type => this.movehasType(move, type))
			) {
				move.forceSTAB = true;
			}
		},
		onDamagingHit(damage, target, source, move) {
			if (target.illusion) {
				// The copied ability owns this volatile, so explicitly run Illusion's
				// cleanup hook to reveal the real Pokemon and preserve the damage dealt.
				this.singleEvent(
					'End',
					this.dex.abilities.get('illusion'),
					target.abilityState,
					target,
					source,
					move,
				);
			}
		},
		onEnd(pokemon) {
			delete pokemon.m.perfectIllusion;
			const originalAbility = this.effectState.originalAbility;
			if (
				originalAbility &&
				pokemon.ability !== originalAbility &&
				pokemon.ability === this.effectState.copiedAbility
			) {
				const copiedAbility = pokemon.getAbility();
				this.singleEvent('End', copiedAbility, pokemon.abilityState, pokemon, pokemon);
				pokemon.ability = originalAbility;
				pokemon.abilityState = this.initEffectState({ id: originalAbility, target: pokemon });
			}
			if (pokemon.illusion && !pokemon.beingCalledBack) {
				this.debug('illusion cleared');
				pokemon.illusion = null;
				const details = pokemon.getUpdatedDetails();
				this.add('replace', pokemon, details);
				this.add('-end', pokemon, 'Illusion');
				this.add('-damage', pokemon, pokemon.getHealth, '[silent]');
				if (this.ruleTable.has('illusionlevelmod')) {
					this.hint(
						"Illusion Level Mod is active, so this Pokemon's true level was hidden.",
						true,
					);
				}
			}
		},
	},
	brn: {
		name: 'brn',
		effectType: 'Status',
		onStart(target, source, sourceEffect) {
			if (sourceEffect && sourceEffect.id === 'flameorb') {
				this.add('-status', target, 'brn', '[from] item: Flame Orb');
			} else if (sourceEffect && sourceEffect.effectType === 'Ability') {
				this.add(
					'-status',
					target,
					'brn',
					'[from] ability: ' + sourceEffect.name,
					`[of] ${source}`,
				);
			} else {
				this.add('-status', target, 'brn');
			}
		},
		// Damage reduction is handled directly in the sim/battle.js damage function
		onResidualOrder: 10,
		onResidual(pokemon) {
			let damageDivisor = 16;
			switch (this.field.terrain) {
			case 'icyterrain':
				damageDivisor = 32;
				break;
			case 'volcanicterrain':
				damageDivisor = 8;
				break;
			default:
				break;
			}
			const burnDamage = pokemon.baseMaxhp / damageDivisor;
			if (pokemon.hasAbility('sinisterblaze')) {
				const healed = this.heal(
					burnDamage,
					pokemon,
					pokemon,
					this.dex.abilities.get('sinisterblaze'),
				);
				if (healed && this.field.isTerrain('icyterrain')) {
					this.add('-message', `${pokemon.name} is healed by the flames!`);
				}
				for (const foe of pokemon.foes()) {
					if (foe.hp && !foe.fainted && foe.status === 'brn') {
						this.damage(foe.baseMaxhp / 16, foe, pokemon, this.dex.abilities.get('sinisterblaze'));
					}
				}
				return;
			}
			const damage = this.damage(burnDamage, pokemon, pokemon, this.effect);
			if (typeof damage === 'number' && damage > 0) {
				for (const foe of pokemon.foes()) {
					if (!foe.fainted && foe.hp && foe.hasAbility('sinisterblaze') && foe.m.sinisterBlazeHealTurn !== this.turn) {
						const healed = this.heal(
							damage,
							foe,
							pokemon,
							this.dex.abilities.get('sinisterblaze'),
						);
						if (healed) foe.m.sinisterBlazeHealTurn = this.turn;
						if (healed && this.field.isTerrain('icyterrain')) {
							this.add('-message', `${foe.name} is healed by the flames!`);
						}
					}
				}
			}
		},
	},
	par: {
		name: 'par',
		effectType: 'Status',
		onStart(target, source, sourceEffect) {
			if (sourceEffect && sourceEffect.effectType === 'Ability') {
				this.add(
					'-status',
					target,
					'par',
					'[from] ability: ' + sourceEffect.name,
					`[of] ${source}`,
				);
			} else {
				this.add('-status', target, 'par');
			}
		},
		onModifySpePriority: -101,
		onModifySpe(spe, pokemon) {
			// Paralysis occurs after all other Speed modifiers, so evaluate all modifiers up to this point first
			spe = this.finalModify(spe);
			if (!pokemon.hasAbilityOrPassive('quickfeet') && !pokemon.hasAbility('livewire')) {
				spe = Math.floor((spe * 50) / 100);
			}
			return spe;
		},
		onBeforeMovePriority: 1,
		onBeforeMove(pokemon) {
			if (this.randomChance(1, 4)) {
				this.add('cant', pokemon, 'par');
				return false;
			}
		},
	},
	slp: {
		name: 'slp',
		effectType: 'Status',
		onStart(target, source, sourceEffect) {
			if (sourceEffect && sourceEffect.effectType === 'Ability') {
				this.add(
					'-status',
					target,
					'slp',
					'[from] ability: ' + sourceEffect.name,
					`[of] ${source}`,
				);
			} else if (sourceEffect && sourceEffect.effectType === 'Move') {
				this.add('-status', target, 'slp', `[from] move: ${sourceEffect.name}`);
			} else {
				this.add('-status', target, 'slp');
			}
			// 1-3 turns
			this.effectState.startTime = this.random(2, 5);
			this.effectState.time = this.effectState.startTime;

			if (!this.field.isTerrain('infernaleclipseterrain') && target.removeVolatile('nightmare')) {
				this.add('-end', target, 'Nightmare', '[silent]');
			}
		},
		onBeforeMovePriority: 10,
		onBeforeMove(pokemon, target, move) {
			if (pokemon.hasAbilityOrPassive('earlybird')) {
				pokemon.statusState.time--;
			}
			pokemon.statusState.time--;
			if (pokemon.statusState.time <= 0) {
				pokemon.cureStatus();
				this.heal(pokemon.baseMaxhp / 4, pokemon, pokemon);
				return;
			}
			if (pokemon.hasAbility('dreamrefuge')) return;
			this.add('cant', pokemon, 'slp');
			if (move.sleepUsable) {
				return;
			}
			return false;
		},
	},
	frz: {
		name: 'frz',
		effectType: 'Status',
		onStart(target, source, sourceEffect) {
			if (this.field.isTerrain('coldeclipseterrain') && target.hasType('Dragon')) return false;
			this.effectState.stage = 0;
			if (sourceEffect && sourceEffect.effectType === 'Ability') {
				this.add(
					'-status',
					target,
					'frz',
					'[from] ability: ' + sourceEffect.name,
					`[of] ${source}`,
				);
			} else {
				this.add('-status', target, 'frz');
			}
			if (target.species.name === 'Shaymin-Sky' && target.baseSpecies.baseSpecies === 'Shaymin') {
				target.formeChange('Shaymin', this.effect, true);
			}
		},
		onModifyMove(move, pokemon) {
			if (move.flags['defrost']) {
				this.add('-curestatus', pokemon, 'frz', `[from] move: ${move}`);
				pokemon.clearStatus();
			}
		},
		onAfterMoveSecondary(target, source, move) {
			if (move.thawsTarget) {
				target.cureStatus();
			}
		},
		onDamagingHit(damage, target, source, move) {
			if (move.type === 'Fire' && move.category !== 'Status') {
				target.cureStatus();
			}
		},
		onResidual(pokemon) {
			if (this.field.isTerrain('coldeclipseterrain')) {
				if (this.effectState.stage < 15) {
					this.effectState.stage++;
				}
				this.damage(this.clampIntRange(pokemon.baseMaxhp / 16, 1) * this.effectState.stage);
			} else {
				this.damage(pokemon.baseMaxhp / 16);
			}
		},
	},
	psn: {
		name: 'psn',
		effectType: 'Status',
		onStart(target, source, sourceEffect) {
			if (sourceEffect && sourceEffect.effectType === 'Ability') {
				this.add(
					'-status',
					target,
					'psn',
					'[from] ability: ' + sourceEffect.name,
					`[of] ${source}`,
				);
			} else {
				this.add('-status', target, 'psn');
			}
		},
		onResidualOrder: 9,
		onResidual(pokemon) {
			this.damage(pokemon.baseMaxhp / 8);
		},
	},
	tox: {
		name: 'tox',
		effectType: 'Status',
		onStart(target, source, sourceEffect) {
			this.effectState.stage = 0;
			if (sourceEffect && sourceEffect.id === 'toxicorb') {
				this.add('-status', target, 'tox', '[from] item: Toxic Orb');
			} else if (sourceEffect && sourceEffect.effectType === 'Ability') {
				this.add(
					'-status',
					target,
					'tox',
					'[from] ability: ' + sourceEffect.name,
					`[of] ${source}`,
				);
			} else {
				this.add('-status', target, 'tox');
			}
		},
		onSwitchIn() {
			this.effectState.stage = 0;
		},
		onResidualOrder: 9,
		onResidual(pokemon) {
			if (this.effectState.stage < 15) {
				this.effectState.stage++;
			}
			this.damage(this.clampIntRange(pokemon.baseMaxhp / 16, 1) * this.effectState.stage);
		},
	},
	confusion: {
		name: 'confusion',
		// this is a volatile status
		onStart(target, source, sourceEffect) {
			if (sourceEffect?.id === 'lockedmove') {
				this.add('-start', target, 'confusion', '[fatigue]');
			} else if (sourceEffect?.effectType === 'Ability') {
				this.add(
					'-start',
					target,
					'confusion',
					'[from] ability: ' + sourceEffect.name,
					`[of] ${source}`,
				);
			} else {
				this.add('-start', target, 'confusion');
			}
			const min = sourceEffect?.id === 'axekick' ? 3 : 2;
			this.effectState.time = this.random(min, 6);
		},
		onEnd(target) {
			this.add('-end', target, 'confusion');
		},
		onBeforeMovePriority: 3,
		onBeforeMove(pokemon) {
			pokemon.volatiles['confusion'].time--;
			if (!pokemon.volatiles['confusion'].time) {
				pokemon.removeVolatile('confusion');
				return;
			}
			this.add('-activate', pokemon, 'confusion');
			if (!this.randomChance(33, 100)) {
				return;
			}
			this.activeTarget = pokemon;
			const damage = this.actions.getConfusionDamage(pokemon, 40);
			if (typeof damage !== 'number') throw new Error('Confusion damage not dealt');
			const activeMove = { id: this.toID('confused'), effectType: 'Move', type: '???' };
			this.damage(damage, pokemon, pokemon, activeMove as ActiveMove);
			return false;
		},
	},
	flinch: {
		name: 'flinch',
		duration: 1,
		onBeforeMovePriority: 8,
		onBeforeMove(pokemon) {
			this.add('cant', pokemon, 'flinch');
			this.runEvent('Flinch', pokemon);
			return false;
		},
	},
	nightwatchstate: {
		name: 'nightwatchstate',
		noCopy: true,
	},
	soulanchortether: {
		name: 'soulanchortether',
		noCopy: true,
		onStart(holder, target) {
			this.effectState.foe = target;
		},
		onResidualOrder: 8,
		onResidual(holder) {
			const target = this.effectState.foe;
			if (
				!holder.hp ||
				!holder.isActive ||
				!target?.hp ||
				!target.isActive ||
				target.volatiles['trapped']?.source !== holder ||
				!target.runStatusImmunity('trapped') ||
				target.hasItem('shedshell')
			) {
				holder.removeVolatile('soulanchortether');
				return;
			}
			if (!holder.hasAbility('soulanchor')) return;
			const effect = this.dex.abilities.get('soulanchor');
			const damage = this.damage(target.baseMaxhp / 16, target, holder, effect);
			if (damage) this.heal(damage, holder, target, effect);
		},
	},
	guidinglightguard: {
		name: 'guidinglightguard',
		noCopy: true,
		duration: 1,
		onSourceModifyDamage(damage, source, target, move) {
			if (move.category !== 'Status') return this.chainModify(0.8);
		},
	},
	voidcrossingcurse: {
		name: 'Void Crossing curse',
		noCopy: true,
		duration: 2,
		onStart(target, source) {
			this.add(
				'-start',
				target,
				'Void Crossing curse',
				'[from] ability: Void Crossing',
				`[of] ${source}`,
			);
		},
		onRestart() {
			this.effectState.duration = 2;
		},
		onTryMove(source, target, move) {
			if (move.category !== 'Status') this.effectState.cursedMove = this.activeMove;
		},
		onModifyDamage(damage, source, target, move) {
			if (move.category !== 'Status' && this.effectState.cursedMove === this.activeMove)
				return this.chainModify(0.8);
		},
		onAfterMove(pokemon) {
			if (this.effectState.cursedMove) pokemon.removeVolatile('voidcrossingcurse');
		},
		onAfterMoveSecondarySelf(pokemon) {
			if (this.effectState.cursedMove === this.activeMove)
				pokemon.removeVolatile('voidcrossingcurse');
		},
		onResidualOrder: 100,
		onEnd(pokemon) {
			this.add('-end', pokemon, 'Void Crossing curse');
		},
	},
	royalescortspent: { name: 'royalescortspent', noCopy: true },
	royalescortshield: {
		name: 'royalescortshield',
		noCopy: true,
		duration: 2,
		onDamagePriority: -1,
		onDamage(damage, target, source, effect) {
			if (damage <= 0 || effect?.effectType !== 'Move' || effect.category === 'Status') return;
			target.removeVolatile('royalescortshield');
			return this.modifyAbilityGuard(damage, 0.75);
		},
		onResidualOrder: 100,
	},
	knightsreprisalcharge: { name: 'knightsreprisalcharge', noCopy: true },
	stancechangereprisalspent: { name: 'stancechangereprisalspent', noCopy: true },
	stancechangereprisalpending: { name: 'stancechangereprisalpending', noCopy: true, duration: 1 },
	faultlinespent: { name: 'faultlinespent', noCopy: true },
	creepingbloomspent: { name: 'creepingbloomspent', noCopy: true },
	demolitiontrunkspent: { name: 'demolitiontrunkspent', noCopy: true },
	siegemagnetspent: { name: 'siegemagnetspent', noCopy: true },

	gentlegiantspent: { name: 'gentlegiantspent', noCopy: true },
	ringcraftspent: { name: 'ringcraftspent', noCopy: true },
	gritreprisalcharge: { name: 'gritreprisalcharge', noCopy: true },
	scentscoutspent: { name: 'scentscoutspent', noCopy: true },
	crushingvenomspent: { name: 'crushingvenomspent', noCopy: true },
	crosswirecharge: { name: 'crosswirecharge', noCopy: true },
	deepchillspent: { name: 'deepchillspent', noCopy: true },
	climatereservespent: { name: 'climatereservespent', noCopy: true },
	bloodchallengespent: { name: 'bloodchallengespent', noCopy: true },
	buriedcoilspent: { name: 'buriedcoilspent', noCopy: true },
	staticreservespent: { name: 'staticreservespent', noCopy: true },
	lockinggripspent: { name: 'lockinggripspent', noCopy: true },
	garlandgiftspent: { name: 'garlandgiftspent', noCopy: true },
	riotstancespent: { name: 'riotstancespent', noCopy: true },
	riotstancecharge: { name: 'riotstancecharge', noCopy: true },
	drumguardspent: { name: 'drumguardspent', noCopy: true },
	raincourierspent: { name: 'raincourierspent', noCopy: true },
	lastlaughtormentspent: { name: 'lastlaughtormentspent', noCopy: true },
	disorientingmindspent: { name: 'disorientingmindspent', noCopy: true },
	wisecounselspent: { name: 'wisecounselspent', noCopy: true },
	mindcurrentspent: { name: 'mindcurrentspent', noCopy: true },
	tripwirekickspent: { name: 'Tripwire Kick spent', noCopy: true },
	fortunatewingspent: { name: 'fortunatewingspent', noCopy: true },
	infernalburnup: {
		name: 'Infernal Burn Up',
		noCopy: true,
		duration: 1,
		onResidualOrder: 28,
		onEnd(pokemon) {
			if (
				!this.field.isTerrain('infernaleclipseterrain') ||
				pokemon.getTypes(true).join('/') !== this.effectState.burnedTypes?.join('/')
			)
				return;
			if (pokemon.setType(this.effectState.originalTypes))
				this.add(
					'-start',
					pokemon,
					'typechange',
					pokemon.getTypes().join('/'),
					'[from] move: Burn Up',
				);
		},
	},
	trapped: {
		name: 'trapped',
		noCopy: true,
		onTrapPokemon(pokemon) {
			pokemon.tryTrap();
		},
		onStart(target) {
			this.add('-activate', target, 'trapped');
		},
	},
	lifeguardguard: {
		name: 'lifeguardguard',
		duration: 2,
		noCopy: true,
		onDamagePriority: -1,
		onDamage(damage, target, source, effect) {
			if (
				damage <= 0 ||
				!source ||
				source.isAlly(target) ||
				effect?.effectType !== 'Move' ||
				effect.category === 'Status'
			)
				return;
			target.removeVolatile('lifeguardguard');
			return this.modifyAbilityGuard(damage, 0.75);
		},
		onResidualOrder: 100,
	},
	breakwaterspent: {
		name: 'breakwaterspent',
		noCopy: true,
	},
	gentlescalesspent: { name: 'gentlescalesspent', noCopy: true, duration: 1 },
	anchoredbatteryspent: { name: 'anchoredbatteryspent', noCopy: true },
	hivecourierspent: { name: 'hivecourierspent', noCopy: true },
	deepchillturnspent: { name: 'deepchillturnspent', noCopy: true, duration: 1 },
	heatreservoirspent: { name: 'heatreservoirspent', noCopy: true },
	petalrhythmspent: { name: 'petalrhythmspent', noCopy: true },
	nobledancespent: { name: 'nobledancespent', noCopy: true },
	nobledanceward: {
		name: 'nobledanceward',
		noCopy: true,
		duration: 2,
		onDamagePriority: -1,
		onDamage(damage, target, source, effect) {
			if (
				damage <= 0 ||
				!source ||
				source.isAlly(target) ||
				effect?.effectType !== 'Move' ||
				effect.category === 'Status'
			)
				return;
			this.effectState.guardedMove ||= effect;
			if (this.effectState.guardedMove === effect) return this.modifyAbilityGuard(damage, 0.8);
		},
		onAnyAfterAttackResolved(source, target, move) {
			if (this.effectState.guardedMove === move)
				this.effectState.target.removeVolatile('nobledanceward');
		},
		onResidualOrder: 100,
	},
	hivecourierguard: {
		name: 'hivecourierguard',
		noCopy: true,
		duration: 2,
		onDamagePriority: -1,
		onDamage(damage, target, source, effect) {
			if (
				damage <= 0 ||
				!source ||
				source === target ||
				effect?.effectType !== 'Move' ||
				effect.category === 'Status'
			)
				return;
			this.effectState.guardedMove ||= effect;
			if (this.effectState.guardedMove === effect) return this.modifyAbilityGuard(damage, 0.75);
		},
		onAnyAfterAttackResolved(source, target, move) {
			if (this.effectState.guardedMove === move)
				this.effectState.target.removeVolatile('hivecourierguard');
		},
		onResidualOrder: 100,
	},
	toxicevolutionhealed: {
		name: 'toxicevolutionhealed',
		duration: 1,
		noCopy: true,
	},
	mythicscalespent: {
		name: 'mythicscalespent',
		noCopy: true,
	},
	hexboundtrap: {
		name: 'hexboundtrap',
		duration: 2,
		noCopy: true,
		onRestart(target, source) {
			// Keep ownership and links intact; another source cannot steal or refresh this trap.
			if (
				source !== this.effectState.source ||
				!source?.hp ||
				!source.isActive ||
				!target.runStatusImmunity('trapped') ||
				target.hasItem('shedshell')
			)
				return false;
			this.effectState.duration = 2;
		},
		onStart(target, source) {
			if (
				!source?.hp ||
				!source.isActive ||
				!target.runStatusImmunity('trapped') ||
				target.hasItem('shedshell')
			)
				return false;
			this.add('-activate', target, 'trapped', '[from] ability: Void Hex', `[of] ${source}`);
		},
		onTrapPokemon(pokemon) {
			if (this.effectState.source?.hp && this.effectState.source.isActive) pokemon.tryTrap();
			else pokemon.removeVolatile('hexboundtrap');
		},
		onResidualOrder: 100,
	},
	hexboundanchor: {
		name: 'hexboundanchor',
		noCopy: true,
	},
	hexboundspent: {
		name: 'Void Hex Spent',
		noCopy: true,
	},
	raptorsgrip: {
		name: "Raptor's Grip",
		noCopy: true,
		duration: 2,
		onStart(target, source) {
			if (!target.runStatusImmunity('trapped') || target.hasItem('shedshell')) return false;
			this.add('-activate', target, 'trapped', '[from] ability: Predator', `[of] ${source}`);
			this.add('-message', `Raptor's Grip trapped ${target.name} through the end of the next turn!`);
		},
		onTrapPokemon(pokemon) {
			pokemon.tryTrap();
		},
		onResidualOrder: 100,
	},
	apexflytraptrapped: {
		name: 'Apex Flytrap Trapped',
		duration: 2,
		onTrapPokemon(pokemon) {
			if (this.effectState.source?.isActive && this.effectState.source.hp) pokemon.tryTrap();
		},
		onAnySwitchOut(pokemon) {
			if (pokemon === this.effectState.source)
				this.effectState.target.removeVolatile('apexflytraptrapped');
		},
		onStart(target, source) {
			this.add('-message', `${target.name} was caught by ${source.name}'s Apex Flytrap!`);
		},
		onEnd(target) {
			this.add('-message', `${target.name} escaped Apex Flytrap!`);
		},
	},
	trapper: {
		name: 'trapper',
		noCopy: true,
	},
	vendettaspent: { name: 'vendettaspent', noCopy: true },
	partiallytrapped: {
		name: 'partiallytrapped',
		duration: 5,
		durationCallback(target, source, effect) {
			if (effect?.id === 'sandtomb' && this.field.isTerrain('desertterrain')) {
				return 5;
			}
			if (source?.hasItem('gripclaw')) return 8;
			return this.random(5, 7);
		},
		onStart(pokemon, source, effect) {
			const shortTrap =
				['desertsmark', 'barbedweb', 'swarmsnare'].includes(effect.id) ||
				(effect as ActiveMove & { approvedShortTrap?: boolean }).approvedShortTrap;
			this.add(
				'-activate',
				pokemon,
				'move: ' + this.effectState.sourceEffect,
				`[of] ${source}`,
				...(shortTrap ?
					[
						`[until] ${this.turn + (effect.id === 'swarmsnare' && (effect as ActiveMove & { yang?: { eligible: boolean } }).yang?.eligible ? 2 : 1)}`,
					] :
					[]),
			);
			this.effectState.boundDivisor = source.hasItem('bindingband') ? 6 : 8;

			const moveBoosts: Record<string, readonly string[]> = {
				firespin: ['burningterrain', 'hauntedterrain'],
				whirlpool: ['watersurfaceterrain', 'underwaterterrain', 'midnightzoneterrain'],
				sandtomb: ['desertterrain'],
				desertsmark: ['desertterrain'],
				magmastorm: ['dragonsdenterrain'],
				infestation: ['forestterrain'],
				thundercage: ['electricterrain'],
				snaptrap: ['grassyterrain'],
			};

			const terrains = moveBoosts[effect.id];

			if (terrains?.some(t => this.field.isTerrain(t))) {
				this.effectState.boundDivisor = 6;
			}
		},
		onResidualOrder: 13,
		onResidual(pokemon) {
			const source = this.effectState.source;
			if (
				this.effectState.constrictingHeatTurns &&
				(!source?.hasAbility('constrictingheat') || source.volatiles['dynamax'])
			) {
				pokemon.removeVolatile('partiallytrapped');
				return;
			}
			if (
				this.effectState.infernalDominionTurns &&
				(!source?.hasAbility('infernaldominion') || source.species.isMega)
			) {
				pokemon.removeVolatile('partiallytrapped');
				return;
			}
			// G-Max Centiferno and G-Max Sandblast continue even after the user leaves the field
			const gmaxEffect = ['gmaxcentiferno', 'gmaxsandblast'].includes(
				this.effectState.sourceEffect.id,
			);
			if (source && !gmaxEffect && (!source.isActive || source.hp <= 0 || !source.activeTurns)) {
				if (
					pokemon !== source ||
					['elementalseed', 'telluricseed'].includes(this.effectState.sourceEffect.id)
				) {
					delete pokemon.volatiles['partiallytrapped'];
					this.add(
						'-end',
						pokemon,
						this.effectState.sourceEffect,
						'[partiallytrapped]',
						'[silent]',
					);
					return;
				} else {
					return;
				}
			}
			const stage = this.field.flowerGardenStage();
			const divisor =
				this.effectState.sourceEffect.id === 'infestation' && stage >= 3 ?
					({ 3: 6, 4: 4, 5: 3 } as Record<number, number>)[stage] :
					this.effectState.boundDivisor;
			const bindingDamage = this.damage(pokemon.baseMaxhp / divisor);
			if (
				this.effectState.sourceEffect.id === 'swarmsnare' &&
				(this.field.isTerrain('forestterrain') || stage) &&
				typeof bindingDamage === 'number' &&
				bindingDamage > 0 &&
				source?.hp &&
				source.isActive &&
				!source.isAlly(pokemon)
			) {
				if (this.heal(bindingDamage / 2, source, pokemon, 'drain'))
					this.add('-message', 'The swarm carried stolen strength back to its keeper!');
			}
			if (
				typeof bindingDamage === 'number' &&
				bindingDamage > 0 &&
				source?.hp &&
				source.isActive &&
				source.hasAbilityOrPassive('constrictingcoils')
			) {
				this.heal(bindingDamage, source, pokemon, 'drain');
			}
			if (
				pokemon.hp &&
				this.effectState.sourceEffect.id === 'desertsmark' &&
				this.field.isTerrain('ashenbeachterrain')
			) {
				this.boost({ accuracy: -1 }, pokemon, source, this.effectState.sourceEffect);
			}
			if (this.effectState.infernalDominionTurns && --this.effectState.infernalDominionTurns === 0)
				pokemon.removeVolatile('partiallytrapped');
			if (this.effectState.constrictingHeatTurns && --this.effectState.constrictingHeatTurns === 0)
				pokemon.removeVolatile('partiallytrapped');
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, this.effectState.sourceEffect, '[partiallytrapped]');
		},
		onTrapPokemon(pokemon) {
			const gmaxEffect = ['gmaxcentiferno', 'gmaxsandblast'].includes(
				this.effectState.sourceEffect.id,
			);
			if (this.effectState.source?.isActive || gmaxEffect) pokemon.tryTrap();
		},
	},
	lockedmove: {
		// Outrage, Thrash, Petal Dance...
		name: 'lockedmove',
		duration: 2,
		onResidual(target) {
			if (target.status === 'slp') {
				// don't lock, and bypass confusion for calming
				delete target.volatiles['lockedmove'];
			}
			this.effectState.trueDuration--;
		},
		onStart(target, source, effect) {
			if (this.field.isTerrain('volcanictopterrain') &&
				['outrage', 'petaldance', 'thrash', 'ragingfury'].includes(effect.id)) {
				if (effect.id !== 'ragingfury') target.addVolatile('confusion');
				return false;
			}
			if (isFreeRagingFury(this, effect.id)) return false;
			this.effectState.trueDuration = effect.name === 'Blazing Fury' ? 2 : this.random(2, 4);
			this.effectState.move = effect.id;
			this.effectState.ragingHeartThrash = !!(effect as ActiveMove & { ragingHeartThrash?: boolean })
				.ragingHeartThrash;
		},
		onRestart() {
			if (this.effectState.trueDuration >= 2) {
				this.effectState.duration = 2;
			}
		},
		onAfterMove(pokemon) {
			if (this.effectState.duration === 1) {
				pokemon.removeVolatile('lockedmove');
			}
		},
		onTerrainChange(pokemon) {
			if (isFreeRagingFury(this, this.effectState.move)) pokemon.removeVolatile('lockedmove');
		},
		onEnd(target) {
			if (this.effectState.trueDuration > 1) return;
			if (isFreeRagingFury(this, this.effectState.move)) return;
			if (this.effectState.ragingHeartThrash && target.hasAbility('ragingheart')) return;
			target.addVolatile('confusion');
		},
		onLockMove(pokemon) {
			if (pokemon.volatiles['dynamax']) return;
			return this.effectState.move;
		},
	},
	twoturnmove: {
		// Skull Bash, SolarBeam, Sky Drop...
		name: 'twoturnmove',
		duration: 2,
		onStart(attacker, defender, effect) {
			// ("attacker" is the Pokemon using the two turn move and the Pokemon this condition is being applied to)
			this.effectState.move = effect.id;
			attacker.addVolatile(effect.id);
			// lastMoveTargetLoc is the location of the originally targeted slot before any redirection
			// note that this is not updated for moves called by other moves
			// i.e. if Dig is called by Metronome, lastMoveTargetLoc will still be the user's location
			let moveTargetLoc: number = attacker.lastMoveTargetLoc!;
			if (effect.sourceEffect && this.dex.moves.get(effect.id).target !== 'self') {
				// this move was called by another move such as Metronome
				// and needs a random target to be determined this turn
				// it will already have one by now if there is any valid target
				// but if there isn't one we need to choose a random slot now
				if (defender.fainted) {
					defender = this.sample(attacker.foes(true));
				}
				moveTargetLoc = attacker.getLocOf(defender);
			}
			attacker.volatiles[effect.id].targetLoc = moveTargetLoc;
			this.attrLastMove('[still]');
			// Run side-effects normally associated with hitting (e.g., Protean, Libero)
			this.runEvent('PrepareHit', attacker, defender, effect);
		},
		onEnd(target) {
			target.removeVolatile(this.effectState.move);
		},
		onLockMove() {
			return this.effectState.move;
		},
		onMoveAborted(pokemon) {
			pokemon.removeVolatile('twoturnmove');
		},
	},
	choicelock: {
		name: 'choicelock',
		noCopy: true,
		onStart(pokemon) {
			if (!this.activeMove) throw new Error('Battle.activeMove is null');
			if (
				!this.activeMove.id ||
				this.activeMove.hasBounced ||
				['snatch', 'checkhook'].includes(this.activeMove.sourceEffect || '')
			)
				return false;
			this.effectState.move = this.activeMove.id;
		},
		onBeforeMove(pokemon, target, move) {
			if (!pokemon.getItem().isChoice) {
				pokemon.removeVolatile('choicelock');
				return;
			}
			if (
				!pokemon.ignoringItem() &&
				!pokemon.volatiles['dynamax'] &&
				move.id !== this.effectState.move &&
				move.id !== 'struggle'
			) {
				// Fails unless the Choice item is being ignored, and no PP is lost
				this.addMove('move', pokemon, move.name);
				this.attrLastMove('[still]');
				this.debug('Disabled by Choice item lock');
				this.add('-fail', pokemon);
				return false;
			}
		},
		onDisableMove(pokemon) {
			if (!pokemon.getItem().isChoice || !pokemon.hasMove(this.effectState.move)) {
				pokemon.removeVolatile('choicelock');
				return;
			}
			if (pokemon.ignoringItem() || pokemon.volatiles['dynamax']) {
				return;
			}
			for (const moveSlot of pokemon.moveSlots) {
				if (moveSlot.id !== this.effectState.move) {
					pokemon.disableMove(moveSlot.id, false, this.effectState.sourceEffect);
				}
			}
		},
	},
	mustrecharge: {
		name: 'mustrecharge',
		duration: 2,
		onBeforeMovePriority: 11,
		onBeforeMove(pokemon) {
			this.add('cant', pokemon, 'recharge');
			pokemon.removeVolatile('mustrecharge');
			pokemon.removeVolatile('truant');
			return null;
		},
		onStart(pokemon) {
			this.add('-mustrecharge', pokemon);
		},
		onEnd(pokemon) {
			this.add('-end', pokemon, 'mustrecharge', '[silent]');
		},
		onLockMove: 'recharge',
	},
	futuremove: {
		// this is a slot condition
		name: 'futuremove',
		onStart(target, source, effect) {
			this.effectState.illOmen = effect?.id === 'illomenready';
			this.effectState.targetSlot = target.getSlot();
			this.effectState.endingTurn = this.turn - 1 + 2;
			if (!this.effectState.illOmen && this.effectState.endingTurn >= 254) {
				this.hint(
					`In Gen 8+, Future attacks will never resolve when used on the 255th turn or later.`,
				);
			}
		},
		onResidualOrder: 3,
		onResidual(target: Pokemon) {
			const turn = this.effectState.illOmen || this.effectState.move === 'writtenfate' ?
				this.turn : this.getOverflowedTurnCount();
			if (turn < this.effectState.endingTurn) return;
			const slotTarget = this.getAtSlot(this.effectState.targetSlot);
			if (
				slotTarget.fainted &&
				(this.effectState.moveData?.perfectForesight ||
					this.effectState.moveData?.grandmasterForesight ||
					this.effectState.moveData?.temporalShiftHex)
			) {
				this.effectState.endingTurn = this.turn + 1;
				this.add(
					'-message',
					`${this.effectState.moveData.name} has no target and was delayed to turn ${this.effectState.endingTurn}.`,
				);
				return;
			}
			target.side.removeSlotCondition(this.getAtSlot(this.effectState.targetSlot), 'futuremove');
		},
		onEnd(target) {
			const data = this.effectState;
			// time's up; time to hit! :D
			const move = this.dex.moves.get(data.move);
			if (
				data.moveData?.temporalShiftHex &&
				data.source &&
				(target === data.source || target.isAlly(data.source))
			) {
				const enemies = data.source
					.foes()
					.filter(
						(foe: Pokemon) =>
							foe.hp && !foe.fainted && foe !== data.source && !foe.isAlly(data.source),
					);
				if (!enemies.length) {
					data.endingTurn = this.turn + 1;
					this.add(
						'-message',
						`${move.name} has no enemy target and was delayed to turn ${data.endingTurn}.`,
					);
					target.side.addSlotCondition(
						target,
						'futuremove',
						data.source,
						this.dex.conditions.get('futuremove'),
					);
					Object.assign(target.side.slotConditions[target.position]['futuremove'], data);
					return;
				}
				target = this.sample(enemies);
				this.add('-message', `${move.name} shifted to ${target.name}.`);
			}
			if (
				(target.fainted || target === data.source) &&
				(data.moveData?.perfectForesight ||
					data.moveData?.grandmasterForesight ||
					data.moveData?.temporalShiftHex)
			) {
				data.endingTurn = this.turn + 1;
				this.add(
					'-message',
					`${move.name} has no target and was delayed to turn ${data.endingTurn}.`,
				);
				target.side.addSlotCondition(
					target,
					'futuremove',
					data.source,
					this.dex.conditions.get('futuremove'),
				);
				Object.assign(target.side.slotConditions[target.position]['futuremove'], data);
				return;
			}
			if (target.fainted || target === data.source) {
				this.hint(
					`${move.name} did not hit because the target is ${target.fainted ? 'fainted' : 'the user'}.`,
				);
				return;
			}

			this.add('-end', target, 'move: ' + move.name);
			target.removeVolatile('Protect');
			target.removeVolatile('Endure');

			if (data.source.hasAbilityOrPassive('infiltrator') && this.gen >= 6) {
				data.moveData.infiltrates = true;
			}
			if (this.gen >= 9 && data.source.hasAbilityOrPassive('stalwart')) {
				data.moveData.flags = { ...data.moveData.flags, bypasssub: 1 };
			}
			if (data.source.hasAbility('normalize') && this.gen >= 6) {
				data.moveData.type = 'Normal';
			}
			if (data.move === 'writtenfate' && target.status) {
				data.moveData.flags = { ...data.moveData.flags, bypasssub: 1 };
			}
			const hitMove = new this.dex.Move(data.moveData) as ActiveMove;
			if (data.move === 'writtenfate') hitMove.ignoreScreens = true;

			const hitResult = this.actions.trySpreadMoveHit([target], data.source, hitMove, true);
			resolveUltraEgoCombat(this, hitMove);
			if (data.move === 'writtenfate' && hitResult && !data.source.isAlly(target) &&
				(target.getMoveHitData(hitMove).damage || 0) > 0) chargeSmile(data.source);
			if (data.starVerdictEntry !== undefined && data.source.isActive &&
				data.source.previouslySwitchedIn === data.starVerdictEntry &&
				!data.source.isAlly(target) && (target.getMoveHitData(hitMove).damage || 0) > 0) {
				data.source.m.starVerdictWishEntry = data.starVerdictEntry;
			}
			if (!hitResult && data.moveData?.roarOfTimeFuture) {
				data.endingTurn = this.turn + 2;
				this.add(
					'-message',
					`${move.name} missed and was sent further into the future, to turn ${data.endingTurn}.`,
				);
				target.side.addSlotCondition(
					target,
					'futuremove',
					data.source,
					this.dex.conditions.get('futuremove'),
				);
				Object.assign(target.side.slotConditions[target.position]['futuremove'], data);
				return;
			}
			if (!hitResult && data.moveData?.temporalShiftHex) {
				data.endingTurn = this.turn + 1;
				this.add(
					'-message',
					`${move.name} failed to hit and was delayed to turn ${data.endingTurn}.`,
				);
				target.side.addSlotCondition(
					target,
					'futuremove',
					data.source,
					this.dex.conditions.get('futuremove'),
				);
				Object.assign(target.side.slotConditions[target.position]['futuremove'], data);
				return;
			}
			let requeuedFutureMove = false;
			if (data.moveData?.roarOfTimeFuture && data.roarOfTimeQueued > 1) {
				target.side.addSlotCondition(
					target,
					'futuremove',
					data.source,
					this.dex.conditions.get('futuremove'),
				);
				Object.assign(target.side.slotConditions[target.position]['futuremove'], {
					...data,
					endingTurn: this.turn + 1,
					roarOfTimeQueued: data.roarOfTimeQueued - 1,
				});
				requeuedFutureMove = true;
				this.add('-message', `${move.name} will strike again on turn ${this.turn + 1}.`);
			}
			if (
				(data.moveData?.perfectForesight ||
					data.moveData?.grandmasterForesight ||
					data.moveData?.temporalShiftHex) &&
					data.perfectForesightQueued > 1
			) {
				target.side.addSlotCondition(
					target,
					'futuremove',
					data.source,
					this.dex.conditions.get('futuremove'),
				);
				Object.assign(target.side.slotConditions[target.position]['futuremove'], {
					...data,
					endingTurn: this.turn + 1,
					perfectForesightQueued: data.perfectForesightQueued - 1,
				});
				requeuedFutureMove = true;
				this.add('-message', `${move.name} will strike again on turn ${this.turn + 1}.`);
			}
			if (data.pendingRoarOfTime) {
				if (requeuedFutureMove) {
					const requeued = target.side.slotConditions[target.position]['futuremove'];
					if (requeued) requeued.pendingRoarOfTime = data.pendingRoarOfTime;
				} else {
					target.side.addSlotCondition(
						target,
						'futuremove',
						data.pendingRoarOfTime.source,
						this.dex.conditions.get('futuremove'),
					);
					Object.assign(target.side.slotConditions[target.position]['futuremove'], {
						move: 'roaroftime',
						source: data.pendingRoarOfTime.source,
						moveData: data.pendingRoarOfTime.moveData,
						endingTurn: this.turn + 1,
						roarOfTimeQueued: data.pendingRoarOfTime.count,
					});
					this.add('-message', `Roar of Time will strike on turn ${this.turn + 1}.`);
				}
			}
			if (data.source.isActive && data.source.hasItem('lifeorb') && this.gen >= 5) {
				this.singleEvent(
					'AfterMoveSecondarySelf',
					data.source.getItem(),
					data.source.itemState,
					data.source,
					target,
					data.source.getItem(),
				);
			}
			this.activeMove = null;

			this.checkWin();
		},
	},
	healreplacement: {
		// this is a slot condition
		name: 'healreplacement',
		onStart(target, source, sourceEffect) {
			this.effectState.sourceEffect = sourceEffect;
			this.add('-activate', source, 'healreplacement');
		},
		onSwitchIn(target) {
			if (!target.fainted) {
				target.heal(target.maxhp);
				this.add(
					'-heal',
					target,
					target.getHealth,
					'[from] move: ' + this.effectState.sourceEffect,
					'[zeffect]',
				);
				target.side.removeSlotCondition(target, 'healreplacement');
			}
		},
	},
	stall: {
		// Protect, Detect, Endure counter
		name: 'stall',
		duration: 2,
		counterMax: 729,
		onStart() {
			this.effectState.counter = 3;
		},
		onStallMove(pokemon) {
			// this.effectState.counter should never be undefined here.
			// However, just in case, use 1 if it is undefined.
			const counter = this.effectState.counter || 1;
			this.debug(`Success chance: ${Math.round(100 / counter)}%`);
			const success = this.randomChance(1, counter);
			if (!success) delete pokemon.volatiles['stall'];
			return success;
		},
		onRestart() {
			if (this.effectState.counter < (this.effect as Condition).counterMax!) {
				this.effectState.counter *= 3;
			}
			this.effectState.duration = 2;
		},
	},
	gem: {
		name: 'gem',
		duration: 1,
		affectsFainted: true,
		onBasePowerPriority: 14,
		onBasePower(basePower, user, target, move) {
			this.debug('Gem Boost');
			return this.chainModify(1.3);
		},
	},

	// weather is implemented here since it's so important to the game

	raindance: {
		name: 'RainDance',
		effectType: 'Weather',
		duration: 5,
		durationCallback(source, target, effect) {
			if (effect?.id === 'emperorsresolve') return 3;
			if (this.field.isTerrain('skyterrain')) return 8;
			if (effect?.id === 'climatereserve' && effect.effectType === 'Ability') return 5;
			if (source?.hasItem('damprock') || this.field.isTerrain(['bigtopterrain', 'snowyterrain'])) {
				return 8;
			}
			return 5;
		},
		onWeatherModifyDamage(damage, attacker, defender, move) {
			if (defender.effectiveWeather() !== 'raindance') return;
			if (move.type === 'Water') {
				this.debug('rain water boost');
				return this.chainModify(1.5);
			}
			if (move.type === 'Fire') {
				this.debug('rain fire suppress');
				return this.chainModify(0.5);
			}
		},
		onFieldStart(field, source, effect) {
			if (this.field.weatherState?.previousWeather === 'sunnyday') {
				if (this.field.isTerrain('rainbowterrain')) {
					this.field.setTerrainDuration(this.field.weatherState.duration);
				} else {
					this.field.setTerrain('rainbowterrain', source, this.dex.conditions.get('raindance'));
				}
			}
			const turns = effect?.id === 'emperorsresolve' ? ['[turns] 3'] :
				this.field.isTerrain('skyterrain') ? ['[turns] 8'] : [];
			if (effect?.effectType === 'Ability') {
				if (this.gen <= 5) this.effectState.duration = 0;
				this.add('-weather', 'RainDance', '[from] ability: ' + effect.name, `[of] ${source}`, ...turns);
			} else {
				this.add('-weather', 'RainDance', ...turns);
			}
			this.field.terrainState.terrainChanges?.set('raindance', 1);
		},
		onFieldEnd() {
			this.field.terrainState.terrainChanges?.set('raindance', 0);
			this.add('-weather', 'none');
		},
		onFieldResidualOrder: 1,
		onFieldResidual() {
			this.add('-weather', 'RainDance', '[upkeep]');
			this.eachEvent('Weather');
		},
	},
	primordialsea: {
		name: 'PrimordialSea',
		effectType: 'Weather',
		duration: 0,
		onTryMovePriority: 1,
		onTryMove(attacker, defender, move) {
			if (move.type === 'Fire' && move.category !== 'Status') {
				this.debug('Primordial Sea fire suppress');
				this.add('-fail', attacker, move, '[from] Primordial Sea');
				this.attrLastMove('[still]');
				return null;
			}
		},
		onWeatherModifyDamage(damage, attacker, defender, move) {
			if (defender.effectiveWeather() !== 'primordialsea') return;
			if (move.type === 'Water') {
				this.debug('Rain water boost');
				return this.chainModify(1.5);
			}
		},
		onFieldStart(field, source, effect) {
			this.add('-weather', 'PrimordialSea', '[from] ability: ' + effect.name, `[of] ${source}`);
		},
		onFieldResidualOrder: 1,
		onFieldResidual() {
			this.add('-weather', 'PrimordialSea', '[upkeep]');
			this.eachEvent('Weather');
		},
		onFieldEnd() {
			this.add('-weather', 'none');
		},
	},
	sunnyday: {
		name: 'SunnyDay',
		effectType: 'Weather',
		duration: 5,
		durationCallback(source, target, effect) {
			if (this.field.isTerrain(['mountainterrain', 'snowymountainterrain', 'skyterrain'])) return 8;
			if (effect?.id === 'climatereserve' && effect.effectType === 'Ability') return 5;
			if (
				source?.hasItem('heatrock') ||
				this.field.isTerrain(['desertterrain', 'snowymountainterrain'])
			) {
				return 8;
			}
			return 5;
		},
		onWeatherModifyDamage(damage, attacker, defender, move) {
			if (move.id === 'hydrosteam' && attacker.effectiveWeather() === 'sunnyday') {
				this.debug('Sunny Day Hydro Steam boost');
				return this.chainModify(1.5);
			}
			if (defender.effectiveWeather() !== 'sunnyday') return;
			if (move.type === 'Fire') {
				this.debug('Sunny Day fire boost');
				return this.chainModify(1.5);
			}
			if (move.type === 'Water') {
				this.debug('Sunny Day water suppress');
				return this.chainModify(0.5);
			}
		},
		onFieldStart(battle, source, effect) {
			if (this.field.weatherState?.previousWeather === 'raindance') {
				if (this.field.isTerrain('rainbowterrain')) {
					this.field.setTerrainDuration(this.field.weatherState.duration);
				} else {
					this.field.setTerrain('rainbowterrain', source, this.dex.conditions.get('sunnyday'));
				}
			}
			const turns = this.field.isTerrain(['mountainterrain', 'snowymountainterrain', 'skyterrain']) ? ['[turns] 8'] : [];
			if (effect?.effectType === 'Ability') {
				if (this.gen <= 5) this.effectState.duration = 0;
				this.add('-weather', 'SunnyDay', '[from] ability: ' + effect.name, `[of] ${source}`, ...turns);
			} else {
				this.add('-weather', 'SunnyDay', ...turns);
			}
		},
		onImmunity(type, pokemon) {
			if (pokemon.effectiveWeather() !== 'sunnyday') return;
			if (type === 'frz') return false;
		},
		onFieldResidualOrder: 1,
		onFieldResidual() {
			this.add('-weather', 'SunnyDay', '[upkeep]');
			this.eachEvent('Weather');
		},
		onFieldEnd() {
			this.add('-weather', 'none');
		},
	},
	desolateland: {
		name: 'DesolateLand',
		effectType: 'Weather',
		duration: 0,
		onTryMovePriority: 1,
		onTryMove(attacker, defender, move) {
			if (move.type === 'Water' && move.category !== 'Status') {
				this.debug('Desolate Land water suppress');
				this.add('-fail', attacker, move, '[from] Desolate Land');
				this.attrLastMove('[still]');
				return null;
			}
		},
		onWeatherModifyDamage(damage, attacker, defender, move) {
			if (defender.effectiveWeather() !== 'desolateland') return;
			if (move.type === 'Fire') {
				this.debug('Desolate Land fire boost');
				return this.chainModify(1.5);
			}
		},
		onFieldStart(field, source, effect) {
			this.add('-weather', 'DesolateLand', '[from] ability: ' + effect.name, `[of] ${source}`);
		},
		onImmunity(type, pokemon) {
			if (pokemon.effectiveWeather() !== 'desolateland') return;
			if (type === 'frz') return false;
		},
		onFieldResidualOrder: 1,
		onFieldResidual() {
			this.add('-weather', 'DesolateLand', '[upkeep]');
			this.eachEvent('Weather');
		},
		onFieldEnd() {
			this.add('-weather', 'none');
		},
	},
	sandstorm: {
		name: 'Sandstorm',
		effectType: 'Weather',
		duration: 5,
		durationCallback(source, target, effect) {
			if (this.field.isTerrain('skyterrain')) return 8;
			if (effect?.id === 'climatereserve' && effect.effectType === 'Ability') return 5;
			if (
				source?.hasItem('smoothrock') ||
				this.field.isTerrain('desertterrain') ||
				this.field.isTerrain('ashenbeachterrain')
			) {
				return 8;
			}
			return 5;
		},
		// This should be applied directly to the stat before any of the other modifiers are chained
		// So we give it increased priority.
		onModifySpDPriority: 10,
		onModifySpD(spd, pokemon) {
			if (pokemon.hasType('Rock') && this.field.isWeather('sandstorm')) {
				return this.modify(spd, 1.5);
			}
		},
		onFieldStart(field, source, effect) {
			const turns = this.field.isTerrain('skyterrain') ? ['[turns] 8'] : [];
			if (effect?.effectType === 'Ability') {
				if (this.gen <= 5) this.effectState.duration = 0;
				this.add('-weather', 'Sandstorm', '[from] ability: ' + effect.name, `[of] ${source}`, ...turns);
			} else {
				this.add('-weather', 'Sandstorm', ...turns);
			}
		},
		onFieldResidualOrder: 1,
		onFieldResidual() {
			if (this.field.isTerrain('rainbowterrain')) {
				this.field.clearTerrain();
			}
			this.add('-weather', 'Sandstorm', '[upkeep]');
			if (this.field.isWeather('sandstorm')) this.eachEvent('Weather');
		},
		onWeather(target) {
			if (this.field.isTerrain('desertterrain')) {
				this.damage(target.baseMaxhp / 8);
			} else {
				this.damage(target.baseMaxhp / 16);
			}
		},
		onFieldEnd() {
			this.add('-weather', 'none');
		},
	},
	hail: {
		name: 'Hail',
		effectType: 'Weather',
		duration: 5,
		durationCallback(source, target, effect) {
			if (effect?.id === 'monarchofice') return 3;
			if (this.field.isTerrain(['snowymountainterrain', 'skyterrain'])) return 8;
			if (effect?.id === 'climatereserve' && effect.effectType === 'Ability') return 5;
			if (this.field.isTerrain('fairytaleterrain')) return 0;
			if (effect?.id === 'mourningsnow') return 8;
			if (
				source?.hasItem('icyrock') ||
				this.field.isTerrain([
					'icyterrain',
					'snowymountainterrain',
					'coldeclipseterrain',
					'snowyterrain',
				])
			) {
				return 8;
			}
			return 5;
		},
		onModifyDefPriority: 10,
		onModifyDef(def, pokemon) {
			const iceBeneficiary =
				pokemon.hasType('Ice') ||
				(!pokemon.hasType('Ice') &&
					!this.field.isTerrain('coldeclipseterrain') &&
					pokemon.hasAbilityOrPassive([
						'monarchofice',
						'mindfreeze',
						'icebody',
						'thickfat',
						'waterbarrage',
						'atrocity',
						'siegelauncher',
						'fortressshell',
					]));
			if (iceBeneficiary && this.field.isWeather('hail')) {
				return this.modify(def, 1.5);
			}
		},
		onModifyMove(move) {
			if (this.field.isTerrain('snowymountainterrain') &&
				['secretpower', 'vorpalblade', 'bittermalice'].includes(move.id)) return;
			if (move.secondaries) {
				this.debug('doubling frostbite chance');
				for (const secondary of move.secondaries) {
					if (secondary.chance && secondary.status === 'frz') secondary.chance *= 2;
				}
			}
		},
		onFieldStart(field, source, effect) {
			const turns = effect?.id === 'monarchofice' ? ['[turns] 3'] :
				this.field.isTerrain(['skyterrain', 'snowymountainterrain']) ? ['[turns] 8'] : [];
			if (effect?.effectType === 'Ability') {
				if (this.gen <= 5) this.effectState.duration = 0;
				this.add('-weather', 'Hail', '[from] ability: ' + effect.name, `[of] ${source}`, ...turns);
			} else {
				this.add('-weather', 'Hail', ...turns);
			}
		},
		onFieldResidualOrder: 1,
		onFieldResidual() {
			if (this.field.isTerrain('rainbowterrain')) {
				this.field.clearTerrain();
			}
			this.add('-weather', 'Hail', '[upkeep]');
			if (this.field.isWeather('hail')) this.eachEvent('Weather');
		},
		onWeather(target) {
			if (target.hasType('Ghost')) return;
			if (this.field.isTerrain('fairytaleterrain') && target.hasType(['Steel', 'Dragon', 'Fire']))
				return;
			if (this.field.isTerrain('coldeclipseterrain')) {
				this.damage(target.baseMaxhp / 8);
			} else {
				this.damage(target.baseMaxhp / 16);
			}
		},
		onFieldEnd() {
			this.add('-weather', 'none');
		},
	},
	snowscape: {
		name: 'Snowscape',
		effectType: 'Weather',
		duration: 5,
		durationCallback(source, target, effect) {
			if (this.field.isTerrain(['snowymountainterrain', 'skyterrain'])) return 8;
			if (source?.hasItem('icyrock')) {
				return 8;
			}
			return 5;
		},
		onModifyDefPriority: 10,
		onModifyDef(def, pokemon) {
			if (
				(pokemon.hasType('Ice') || pokemon.hasAbilityOrPassive('monarchofice')) &&
				this.field.isWeather('snowscape')
			) {
				return this.modify(def, 1.5);
			}
		},
		onFieldStart(field, source, effect) {
			const turns = this.field.isTerrain(['skyterrain', 'snowymountainterrain']) ? ['[turns] 8'] : [];
			if (effect?.effectType === 'Ability') {
				if (this.gen <= 5) this.effectState.duration = 0;
				this.add('-weather', 'Snowscape', '[from] ability: ' + effect.name, `[of] ${source}`, ...turns);
			} else {
				this.add('-weather', 'Snowscape', ...turns);
			}
		},
		onFieldResidualOrder: 1,
		onFieldResidual() {
			this.add('-weather', 'Snowscape', '[upkeep]');
			if (this.field.isWeather('snowscape')) this.eachEvent('Weather');
		},
		onFieldEnd() {
			this.add('-weather', 'none');
		},
	},
	deltastream: {
		name: 'DeltaStream',
		effectType: 'Weather',
		duration: 0,
		durationCallback(target, source, effect) {
			if (effect?.id === 'tailwind' || effect?.id === 'razorwind') {
				return this.field.isTerrain('skyterrain') ? 8 : 6;
			}
			if (effect?.id === 'supersonicskystrike' || effect?.id === 'airstreamassault') return 3;
			return 0;
		},
		onBasePowerPriority: 6,
		onBasePower(basePower, source, target, move) {
			if (!this.field.isWeather('deltastream') ||
				this.field.isTerrain(['mountainterrain', 'snowymountainterrain', 'volcanictopterrain', 'skyterrain'])) return;
			let modifier = 1;
			if (
				[
					'fairywind',
					'gust',
					'icywind',
					'ominouswind',
					'silverwind',
					'twister',
					'heavenlywing',
					'airstreamassault',
				].includes(move.id)
			)
				modifier *= 1.5;
			if (move.type === 'Flying') modifier *= categoryPower(move, 'Special', 1.5);
			if (modifier !== 1) {
				this.add('-message', 'The wind strengthened the attack!');
				return this.chainModify(modifier);
			}
		},
		onEffectivenessPriority: -1,
		onEffectiveness(typeMod, target, type, move) {
			if (
				move &&
				move.effectType === 'Move' &&
				move.category !== 'Status' &&
				type === 'Flying' &&
				typeMod > 0
			) {
				this.add('-fieldactivate', 'Delta Stream');
				return 0;
			}
		},
		onFieldStart(field, source, effect) {
			this.add(
				'-weather',
				'DeltaStream',
				'[from] ' + (effect.effectType === 'Move' ? 'move: ' : 'ability: ') + effect.name,
				`[of] ${source}`,
				...(this.effectState.duration ? [`[turns] ${this.effectState.duration}`] : []),
			);
		},
		onFieldResidualOrder: 1,
		onFieldResidual() {
			this.add('-weather', 'DeltaStream', '[upkeep]');
			this.eachEvent('Weather');
		},
		onFieldEnd() {
			this.add('-weather', 'none');
		},
	},

	dynamax: {
		name: 'Dynamax',
		noCopy: true,
		onStart(pokemon) {
			for (const foe of this.getAllActive()) {
				const trap = foe.volatiles['partiallytrapped'];
				if (trap?.source === pokemon && trap.constrictingHeatTurns)
					foe.removeVolatile('partiallytrapped');
			}
			this.effectState.turns = 0;
			if (pokemon.gigantamax || pokemon.species.forme?.includes('Gmax')) {
				// Switching removes the volatile but keeps the Gmax form and its spent PP.
				// Only initialize the signature allowance on the first transformation.
				if (!(pokemon as any).gmaxOriginalMoveSlots) {
					(pokemon as any).gmaxOriginalMoveSlots = pokemon.moveSlots.map(slot => ({
						pp: slot.pp,
						maxpp: slot.maxpp,
						gmaxpp: null as number | null,
					}));
					for (const [i, moveSlot] of pokemon.moveSlots.entries()) {
						const move = this.dex.moves.get(moveSlot.id);
						const maxMove = this.actions.getMaxMove(move, pokemon);
						if (maxMove?.name !== pokemon.canGigantamax) continue;
						(pokemon as any).gmaxOriginalMoveSlots[i].gmaxpp = 8;
						moveSlot.pp = 8;
						moveSlot.maxpp = 8;
					}
				}
				for (const volatile of Object.keys(pokemon.volatiles)) {
					if (
						volatile === 'dynamax' ||
						(['kiaicharge', 'kiaiready'].includes(volatile) && pokemon.hasAbilityOrPassive('perfectform')) ||
						(volatile === 'stellarhealing' && pokemon.terastallized === 'Stellar')
					)
						continue;
					pokemon.removeVolatile(volatile);
				}
				if (!(pokemon as any).gmaxTransformHealed) {
					(pokemon as any).gmaxTransformHealed = true;
					this.heal(pokemon.baseMaxhp / 10, pokemon, pokemon);
				}
				startRaid(pokemon);
			}
			pokemon.removeVolatile('minimize');
			pokemon.removeVolatile('substitute');
			if (pokemon.volatiles['torment']) {
				delete pokemon.volatiles['torment'];
				this.add('-end', pokemon, 'Torment', '[silent]');
			}
			if (
				['cramorantgulping', 'cramorantgorging'].includes(pokemon.species.id) &&
				!pokemon.transformed
			) {
				pokemon.formeChange('cramorant');
			}
			if (pokemon.baseSpecies.name === 'Shedinja') return;
		},
		onTryAddVolatile(status, pokemon) {
			if (status.id === 'flinch') return null;
		},
		onTryBoost(boost, target, source) {
			if (!target.m.raid?.barrier || !source || target.isAlly(source)) return;
			for (const stat of Object.keys(boost) as BoostID[]) {
				if ((boost[stat] || 0) < 0) delete boost[stat];
			}
		},
		onSourceModifyDamage(damage, source, target, move) {
			if (move.id === 'behemothbash' || move.id === 'behemothblade' || move.id === 'dynamaxcannon') {
				return this.chainModify(2);
			}
		},
		onDragOutPriority: 2,
		onDragOut(pokemon) {
			this.add('-block', pokemon, 'Dynamax');
			return null;
		},
		onResidualPriority: -100,
		onResidual() {
			this.effectState.turns++;
		},
		onEnd(pokemon) {
			const originalMoveSlots = (pokemon as any).gmaxOriginalMoveSlots;
			if (!originalMoveSlots) return;
			for (const [i, originalSlot] of originalMoveSlots.entries()) {
				if (!pokemon.moveSlots[i]) continue;
				if (originalSlot.gmaxpp === null) continue;
				const spentPP = this.clampIntRange(
					originalSlot.gmaxpp - pokemon.moveSlots[i].pp,
					0,
					originalSlot.gmaxpp,
				);
				const restoredPP = this.clampIntRange(originalSlot.pp - spentPP, 0, originalSlot.maxpp);
				pokemon.moveSlots[i].pp = restoredPP;
				pokemon.moveSlots[i].maxpp = originalSlot.maxpp;
				if (pokemon.baseMoveSlots[i]) {
					pokemon.baseMoveSlots[i].pp = restoredPP;
					pokemon.baseMoveSlots[i].maxpp = originalSlot.maxpp;
				}
			}
			delete (pokemon as any).gmaxOriginalMoveSlots;
		},
	},

	// Commander needs two conditions so they are implemented here
	// Dondozo
	commanded: {
		name: 'Commanded',
		noCopy: true,
		onStart(pokemon) {
			this.boost({ atk: 2, spa: 2, spe: 2, def: 2, spd: 2 }, pokemon);
		},
		onDragOutPriority: 2,
		onDragOut() {
			return false;
		},
		// Prevents Shed Shell allowing a swap
		onTrapPokemonPriority: -11,
		onTrapPokemon(pokemon) {
			pokemon.trapped = true;
		},
	},
	// Tatsugiri
	commanding: {
		name: 'Commanding',
		noCopy: true,
		onDragOutPriority: 2,
		onDragOut() {
			return false;
		},
		// Prevents Shed Shell allowing a swap
		onTrapPokemonPriority: -11,
		onTrapPokemon(pokemon) {
			pokemon.trapped = true;
		},
		// Dodging moves is handled in BattleActions#hitStepInvulnerabilityEvent
		// This is here for moves that manually call this event like Perish Song
		onInvulnerability: false,
		onBeforeTurn(pokemon) {
			this.queue.cancelAction(pokemon);
		},
	},

	// Arceus and Silvally's actual typing is implemented here.
	// Their true typing for all their formes is Normal, and it's only
	// Multitype and RKS System, respectively, that changes their type,
	// but their formes are specified to be their corresponding type
	// in the Pokedex, so that needs to be overridden.
	// This is mainly relevant for Hackmons Cup and Balanced Hackmons.
	arceus: {
		name: 'Arceus',
		onTypePriority: 1,
		onSwitchIn(pokemon) {
			if (this.field.isTerrain('newworldterrain') && pokemon.ability === 'multitype') {
				const types = [
					'Grass',
					'Fire',
					'Water',
					'Electric',
					'Ice',
					'Dragon',
					'Psychic',
					'Normal',
					'Fighting',
					'Ghost',
					'Poison',
					'Bug',
					'Flying',
					'Ground',
					'Rock',
					'Dark',
					'Steel',
					'Fairy',
				];
				const new_type = this.sample(types);
				pokemon.setType(new_type, true);
				this.add('-start', pokemon, 'typechange', new_type);
			}
		},
		onType(types, pokemon) {
			if (
				pokemon.transformed ||
				(pokemon.ability !== 'multitype' && this.gen >= 8) ||
				this.field.isTerrain('glitchterrain') ||
				this.field.isTerrain('holyterrain') ||
				this.field.isTerrain('newworldterrain')
			)
				return types;
			let type: string | undefined = 'Normal';
			if (pokemon.ability === 'multitype') {
				if (this.field.isTerrain('newworldterrain')) {
					const existingTypes = [
						'Grass',
						'Fire',
						'Water',
						'Electric',
						'Ice',
						'Dragon',
						'Psychic',
						'Normal',
						'Fighting',
						'Ghost',
						'Poison',
						'Bug',
						'Flying',
						'Ground',
						'Rock',
						'Dark',
						'Steel',
						'Fairy',
					];
					type = this.sample(existingTypes);
				} else {
					type = pokemon.getItem().onPlate;
				}
				if (!type) {
					type = 'Normal';
				}
			}
			return [type];
		},
		onResidual(pokemon) {
			if (this.field.isTerrain('newworldterrain')) {
				const types = [
					'Grass',
					'Fire',
					'Water',
					'Electric',
					'Ice',
					'Dragon',
					'Psychic',
					'Normal',
					'Fighting',
					'Ghost',
					'Poison',
					'Bug',
					'Flying',
					'Ground',
					'Rock',
					'Dark',
					'Steel',
					'Fairy',
				];
				const new_type = this.sample(types);
				pokemon.setType(new_type, true);
				this.add('-start', pokemon, 'typechange', new_type);
			}
		},
	},
	silvally: {
		name: 'Silvally',
		updateSilvallyForme(pokemon, type) {
			if (pokemon.transformed || pokemon.terastallized) return;
			const typeid = type === '???' ? 'unknown' : toID(type);
			const forme = typeid === 'normal' || typeid === 'unknown' ? 'Silvally' : `Silvally-${type}`;
			if (pokemon.species.name !== forme && this.dex.species.get(forme).exists) {
				pokemon.formeChange(forme, this.dex.conditions.get('silvally'), false, '[silent]');
			}
		},
		onTypePriority: 1,
		onSwitchIn(pokemon) {
			if (pokemon.ability === 'rkssystem') {
				if (this.field.isTerrain('glitchterrain')) {
					pokemon.setType('???', true);
					this.add('-start', pokemon, 'typechange', '???');
					(this.effect as Condition).updateSilvallyForme?.call(this, pokemon, '???');
				} else if (this.field.isTerrain('holyterrain')) {
					pokemon.setType('Dark', true);
					this.add('-start', pokemon, 'typechange', 'Dark');
					(this.effect as Condition).updateSilvallyForme?.call(this, pokemon, 'Dark');
				} else if (this.field.isTerrain('newworldterrain')) {
					const types = [
						'Grass',
						'Fire',
						'Water',
						'Electric',
						'Ice',
						'Dragon',
						'Psychic',
						'Normal',
						'Fighting',
						'Ghost',
						'Poison',
						'Bug',
						'Flying',
						'Ground',
						'Rock',
						'Dark',
						'Steel',
						'Fairy',
					];
					const new_type = this.sample(types);
					pokemon.setType(new_type, true);
					this.add('-start', pokemon, 'typechange', new_type);
					(this.effect as Condition).updateSilvallyForme?.call(this, pokemon, new_type);
				} else {
					const itemType = pokemon.getItem().onMemory || pokemon.getItem().zMoveType || 'Normal';
					(this.effect as Condition).updateSilvallyForme?.call(this, pokemon, itemType);
				}
			}
		},
		onType(types, pokemon) {
			if (
				pokemon.transformed ||
				pokemon.ability !== 'rkssystem' ||
				this.field.isTerrain('glitchterrain') ||
				this.field.isTerrain('holyterrain') ||
				this.field.isTerrain('newworldterrain')
			)
				return types;
			let type: string | undefined = 'Normal';
			if (pokemon.ability === 'rkssystem') {
				const item = pokemon.getItem();
				type = item.onMemory || item.zMoveType;
				if (!type) {
					type = 'Normal';
				}
			}
			return [type];
		},
		onResidual(pokemon) {
			if (pokemon.ability === 'rkssystem') {
				if (this.field.isTerrain('glitchterrain') && pokemon.types[0] !== '???') {
					pokemon.setType('???', true);
					this.add('-start', pokemon, 'typechange', '???');
					(this.effect as Condition).updateSilvallyForme?.call(this, pokemon, '???');
				} else if (this.field.isTerrain('newworldterrain')) {
					const types = [
						'Grass',
						'Fire',
						'Water',
						'Electric',
						'Ice',
						'Dragon',
						'Psychic',
						'Normal',
						'Fighting',
						'Ghost',
						'Poison',
						'Bug',
						'Flying',
						'Ground',
						'Rock',
						'Dark',
						'Steel',
						'Fairy',
					];
					const new_type = this.sample(types);
					pokemon.setType(new_type, true);
					this.add('-start', pokemon, 'typechange', new_type);
					(this.effect as Condition).updateSilvallyForme?.call(this, pokemon, new_type);
				} else if (!this.field.isTerrain('holyterrain') && pokemon.ability === 'rkssystem') {
					const itemType = pokemon.getItem().onMemory || pokemon.getItem().zMoveType;
					if (itemType === undefined) {
						(this.effect as Condition).updateSilvallyForme?.call(this, pokemon, 'Normal');
						return;
					}
					pokemon.setType(itemType, true);
					if (itemType !== pokemon.getTypes()[0] && pokemon.getTypes().length === 1) {
						this.add('-start', pokemon, 'typechange', itemType);
					}
					(this.effect as Condition).updateSilvallyForme?.call(this, pokemon, itemType);
				}
			}
		},
	},
	zacian: {
		name: 'Zacian',
		onBattleStart(pokemon) {
			if (pokemon.item !== 'rustedsword') return;
			const rawSpecies = this.dex.species.get('Zacian-Crowned');
			const species = pokemon.setSpecies(rawSpecies);
			if (!species) return;
			pokemon.baseSpecies = rawSpecies;
			pokemon.details = pokemon.getUpdatedDetails();
			pokemon.setAbility(species.abilities['0'], null, null, true);
			pokemon.baseAbility = pokemon.ability;

			const ironHeadIndex = pokemon.baseMoves.indexOf('ironhead');
			if (ironHeadIndex >= 0) {
				const move = this.dex.moves.get('behemothblade');
				const pp = this.calculatePP(move, pokemon.ppUps[ironHeadIndex]);
				pokemon.baseMoveSlots[ironHeadIndex] = {
					move: move.name,
					id: move.id,
					pp,
					maxpp: pp,
					target: move.target,
					disabled: false,
					disabledSource: '',
					used: false,
				};
				pokemon.moveSlots = pokemon.baseMoveSlots.slice();
			}
		},
	},
	zamazenta: {
		name: 'Zamazenta',
		onBattleStart(pokemon) {
			if (pokemon.item !== 'rustedshield') return;
			const rawSpecies = this.dex.species.get('Zamazenta-Crowned');
			const species = pokemon.setSpecies(rawSpecies);
			if (!species) return;
			pokemon.baseSpecies = rawSpecies;
			pokemon.details = pokemon.getUpdatedDetails();
			pokemon.setAbility(species.abilities['0'], null, null, true);
			pokemon.baseAbility = pokemon.ability;

			const ironHeadIndex = pokemon.baseMoves.indexOf('ironhead');
			if (ironHeadIndex >= 0) {
				const move = this.dex.moves.get('behemothbash');
				const pp = this.calculatePP(move, pokemon.ppUps[ironHeadIndex]);
				pokemon.baseMoveSlots[ironHeadIndex] = {
					move: move.name,
					id: move.id,
					pp,
					maxpp: pp,
					target: move.target,
					disabled: false,
					disabledSource: '',
					used: false,
				};
				pokemon.moveSlots = pokemon.baseMoveSlots.slice();
			}
		},
	},

	rolloutstorage: {
		name: 'rolloutstorage',
		duration: 2,
		onBasePower(relayVar, source, target, move) {
			let bp = Math.max(1, move.basePower);
			bp *= 2 ** source.volatiles['rolloutstorage'].contactHitCount;
			if (source.volatiles['defensecurl']) {
				bp *= 2;
			}
			source.removeVolatile('rolloutstorage');
			return bp;
		},
	},
	tormented: {
		name: 'Tormented',
		duration: 9999,
		onResidual(target, source, effect) {
			this.add('-message', "Fell's Pokemon is feeling the same pain that he inflicted on Tern!");
			this.damage(target.baseMaxhp / 24, target);
		},
	},
	hydroelectricspent: { noCopy: true },
	voidomensafeguardspent: { noCopy: true },
	livenetspent: { noCopy: true },
	vendettatrap: {
		name: 'Vendetta Trap',
		duration: 2,
		noCopy: true,
		onTrapPokemon(pokemon) {
			const source = this.effectState.source;
			if (!source?.hp || !source.isActive || !source.hasAbility('vendetta')) {
				pokemon.removeVolatile('vendettatrap');
				return;
			}
			pokemon.tryTrap();
		},
		onAnySwitchOut(pokemon) {
			if (pokemon === this.effectState.source)
				this.effectState.target.removeVolatile('vendettatrap');
		},
		onUpdate(pokemon) {
			const source = this.effectState.source;
			if (!source?.hp || !source.isActive || !source.hasAbility('vendetta'))
				pokemon.removeVolatile('vendettatrap');
		},
	},
};

Conditions.steelwingescortentry = {
	name: 'Steelwing Escort Entry',
	noCopy: true,
	onDamage(damage, target, source, effect) {
		if (effect && ['spikes', 'stealthrock', 'gmaxsteelsurge', 'dragonrend'].includes(effect.id))
			return false;
	},
};

Conditions.voidomenchargespent = { name: 'voidomenchargespent', noCopy: true };

import { installLostFourConditions } from './lost-four-approved';
installLostFourConditions(Conditions);

Conditions.ejecting = {
	name: 'Ejecting',
	noCopy: true,
	onStart(target) {
		this.add('-start', target, 'Ejecting');
	},
	onBeforeMovePriority: 100,
	onBeforeMove(pokemon) {
		this.add('cant', pokemon, 'Ejecting');
		return false;
	},
	onDragOut() {
		return false;
	},
	onEnd(target) {
		this.add('-end', target, 'Ejecting');
	},
};

// Vacated-slot token, consumed before the immediate replacement enters.
Conditions.soulescort = { name: 'Soul Escort' };

Conditions.skullbashcooldown = {
	name: 'Skull Bash cooldown',
	noCopy: true,
	onDisableMove(pokemon) {
		if (pokemon.volatiles['twoturnmove']?.move !== 'skullbash') pokemon.disableMove('skullbash');
	},
	onAfterMove(pokemon, target, move) {
		if (
			move.id !== 'skullbash' &&
			move.category !== 'Status' &&
			!(move.flags.charge && pokemon.volatiles[move.id])
		) {
			pokemon.removeVolatile('skullbashcooldown');
		}
	},
};

Conditions.knightsguardearned = {
	name: 'Knight’s Guard earned',
	duration: 2,
	noCopy: true,
	onSourceModifyDamage(damage, source, target, move) {
		if (source === target || source.isAlly(target) || move.category === 'Status') return;
		if (!this.effectState.protectedMove) {
			this.effectState.protectedMove = move;
			this.effectState.protectedSource = source;
		}
		if (this.effectState.protectedMove === move && this.effectState.protectedSource === source)
			return this.chainModify(0.75);
	},
	onAnyAfterMove(source, target, move) {
		if (move === this.effectState.protectedMove && source === this.effectState.protectedSource)
			this.effectState.target.removeVolatile('knightsguardearned');
	},
};
Conditions.dreamsicknessrescueguard = {
	name: 'Dream Sickness rescue guard',
	duration: 1,
	noCopy: true,
	onDamage(damage, target, source, effect) {
		if (
			effect?.effectType === 'Move' &&
			this.activeMove === this.effectState.protectedMove &&
			source === this.effectState.protectedSource
		)
			return Math.min(damage, Math.max(0, target.hp - 1));
	},
	onAnyAfterMove(source, target, move) {
		if (move === this.effectState.protectedMove && source === this.effectState.protectedSource)
			this.effectState.target.removeVolatile('dreamsicknessrescueguard');
	},
};

import { PlasmaConditions } from './plasma-eruption';
Object.assign(Conditions, PlasmaConditions);
import { CalderaConditions } from './caldera-pressure';
Object.assign(Conditions, CalderaConditions);
import { bankedPressureConditions } from './banked-pressure';
Object.assign(Conditions, bankedPressureConditions);

import { LoreConditions } from './lore-pairs';
Object.assign(Conditions, LoreConditions);

Conditions.lastbloom = { name: 'Last Bloom' };
Conditions.tyrantlegacy = { name: 'Tyrant Legacy' };
Conditions.harborpassage = { name: 'Harbor Passage' };
Conditions.hexpressure = {
	name: 'Hex Pressure 1/2', noCopy: true,
	onStart(pokemon) { this.add('-start', pokemon, 'Hex Pressure 1/2'); },
	onEnd(pokemon) { this.add('-end', pokemon, 'Hex Pressure 1/2'); },
};
Conditions.hexpressureready = {
	name: 'Hex Pressure 2/2', noCopy: true,
	onStart(pokemon) { this.add('-start', pokemon, 'Hex Pressure 2/2'); },
	onEnd(pokemon) { this.add('-end', pokemon, 'Hex Pressure 2/2'); },
};

Conditions.risingmomentum = {
	name: 'Rising Momentum',
	noCopy: true,
	onModifyCritRatio(critRatio) {
		if (this.effectState.marksman) return critRatio + 1;
	},
};

import { StarterLinkConditions } from './starter-family-links';
Object.assign(Conditions, StarterLinkConditions);

Conditions.greedgospelmemory = { name: 'Greed Gospel memory', noCopy: true };

import { megaChargeMarkers } from './mega-charge-perks';
Object.assign(Conditions, megaChargeMarkers);

Conditions.engarde = {
	name: 'En Garde', duration: 2, noCopy: true,
	onStart(holder) { this.add('-start', holder, 'En Garde'); },
	onAfterDamageApplied(damage, target, source, effect) {
		if (!damage || !source || this.effectState.parriedMove !== effect) return;
		target.removeVolatile('engarde');
		if (target.hp) target.addVolatile('riposteready', source);
	},
	onEnd(holder) { this.add('-end', holder, 'En Garde'); },
};
Conditions.riposteready = {
	name: 'Riposte Ready', duration: 2, noCopy: true,
	onStart(holder) { this.add('-start', holder, 'Riposte Ready'); },
	onEnd(holder) { this.add('-end', holder, 'Riposte Ready'); },
};

import { TechniqueConditions } from './technique-abilities';
import { favorConditions } from './divine-favor';
import { contractConditions } from './spirit-contracts';
Object.assign(Conditions, TechniqueConditions, favorConditions, contractConditions);

import { chargeSmile, PrideConditions } from './pride-if';
Object.assign(Conditions, PrideConditions);
import { StarConditions } from './twin-stars';
Object.assign(Conditions, StarConditions);
import { RevisionConditions } from './revisions';
Object.assign(Conditions, RevisionConditions);
import { VoiceConditions } from './borrowed-voices';
Object.assign(Conditions, VoiceConditions);
import { EchoConditions } from './echo-abilities';
Object.assign(Conditions, EchoConditions);

for (const stage of [4, 8, 12, 16, 20, 24, 'Speed']) {
	const name = `Projection ${stage}`;
	Conditions[toID(name)] = {
		name, noCopy: true,
		onStart(holder) {
			this.add('-start', holder, name, '[speedframes] ' + (holder.m.framePerfect?.speedFrames || 0), '[silent]');
		},
		onEnd(holder) { this.add('-end', holder, name, '[silent]'); },
	};
}
Conditions.freezeframe = {
	name: 'Freeze Frame', duration: 2, noCopy: true,
	onStart(target) {
		this.add('-start', target, 'Freeze Frame', '[silent]');
		this.add('-message', target.name + ' was caught in a single frame!');
	},
	onModifySpe() { return this.chainModify(0.5); },
	onSourceModifyDamage(damage, source, target, move) {
		if (!source.isAlly(target) && move.category !== 'Status') return this.chainModify(1.25);
	},
	onAfterDamageApplied(damage, target, source, move) {
		if (damage > 0 && source && !source.isAlly(target) && move?.effectType === 'Move' && move.category !== 'Status') {
			target.removeVolatile('freezeframe');
		}
	},
	onAfterSubDamage(damage, target, source, move) {
		if (damage > 0 && source && !source.isAlly(target) && move.category !== 'Status') target.removeVolatile('freezeframe');
	},
	onEnd(target) { this.add('-end', target, 'Freeze Frame', '[silent]'); },
};

Conditions.raid = { name: 'Raid' };
Conditions.raidmark = {
	name: 'Raid Mark', noCopy: true,
	onStart(target, source) {
		this.effectState.marks = [{ owner: source, expires: this.turn + 1 }];
		this.add('-start', target, 'Raid Mark', '[silent]');
	},
	onRestart(target, source) {
		const marks = this.effectState.marks as { owner: Pokemon, expires: number }[];
		const mark = marks.find(m => m.owner === source);
		if (mark) mark.expires = this.turn + 1;
		else marks.push({ owner: source, expires: this.turn + 1 });
	},
	onResidual(target) {
		this.effectState.marks = this.effectState.marks.filter((m: { expires: number }) => m.expires > this.turn);
		if (!this.effectState.marks.length) target.removeVolatile('raidmark');
	},
	onEnd(target) { this.add('-end', target, 'Raid Mark', '[silent]'); },
};

import { CourtConditions } from './colourless-court';
Object.assign(Conditions, CourtConditions);

import { DraftConditions } from './draft-support';
Object.assign(Conditions, DraftConditions);
