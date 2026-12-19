import { disasterAttack } from './fire-emblem-signatures';
import { revise } from './revisions';
import { isMountainWindField, restoreTailwindWeather } from './mountain-wind';
import { installMegaMeters } from './mega-meters';
import { clearEntryHazards } from './dune-carver';
import { getShogunRoute } from './samurott-shogun';
import type { AbilityDataTable } from '../sim/dex-abilities';

const pressureCycles = {
	alchemistsurge: ['wardcharge', 'wardready'],
	alchemistsight: ['fracturecharge', 'fractureready'],
	tremor: ['seismiccharge', 'seismicready'],
	shadowcurrent: ['mistcharge', 'mistready'],
	wrathshield: ['bastioncharge', 'bastionready'],
} as const;

type PressureAttack = ActiveMove & {
	signaturePressureUser?: Pokemon,
	signatureVictims?: Set<Pokemon>,
	meltdownBurned?: Set<Pokemon>,
	iaiRelease?: boolean,
	bastionBlocks?: Set<Pokemon>,
	aftershockTargets?: Set<Pokemon>,
};

export function isFootworkAttack(battle: Battle, move: ActiveMove) {
	return move.category !== 'Status' && (move.flags.kick || battle.movehasType(move, ['Fire', 'Fighting']));
}

// Lock the release decision to the start of this attack. A spread hit can fill
// both slots but cannot spend the new meter or refill a spent one.
function countTarget(move: PressureAttack, holder: Pokemon, target: Pokemon, ready: string) {
	if (move.signatureVictims?.has(target)) return false;
	if (move.signatureVictims?.size && (move.signaturePressureUser || holder.volatiles[ready])) return false;
	if (holder.volatiles[ready]) move.signaturePressureUser = holder;
	(move.signatureVictims ||= new Set()).add(target);
	return true;
}

function buildPressure(battle: Battle, holder: Pokemon, charge: string, ready: string) {
	if (holder.volatiles[ready]) return;
	if (holder.removeVolatile(charge)) {
		holder.addVolatile(ready);
	} else {
		holder.addVolatile(charge);
		battle.heal(holder.baseMaxhp / 16, holder, holder, holder.getAbility());
	}
}

export function recordBastionBlock(battle: Battle, holder: Pokemon, move: PressureAttack) {
	if (!holder.hasAbility('wrathshield') || move.bastionBlocks?.has(holder)) return;
	(move.bastionBlocks ||= new Set()).add(holder);
	buildPressure(battle, holder, ...pressureCycles.wrathshield);
}

function queueAbsolDoom(
	battle: Battle, holder: Pokemon, target: Pokemon, category: 'Physical' | 'Special', power: 60 | 100
) {
	const slot = target.side.slotConditions[target.position];
	const cause = power === 60 ? battle.dex.conditions.get('illomenready') : battle.effect;
	if (slot.futuremove || !target.side.addSlotCondition(target, 'futuremove', holder, cause)) return false;
	Object.assign(slot.futuremove, {
		move: 'doomdesire', source: holder,
		moveData: {
			id: 'doomdesire', name: 'Doom Desire', type: 'Steel', category, basePower: power,
			accuracy: 100, priority: 0, flags: { metronome: 1, futuremove: 1 }, effectType: 'Move',
		},
	});
	return true;
}

export function resolveAbsolDoom(battle: Battle, holder: Pokemon, id: 'omenedge' | 'doomwarning') {
	const name = battle.dex.abilities.get(id).name;
	const category = id === 'omenedge' ? 'Physical' : 'Special';
	if (id === 'doomwarning') battle.add('-message', holder.name + ' has warned you of doom.');
	for (const target of holder.foes()) {
		if (target.fainted) continue;
		const slot = target.side.slotConditions[target.position];
		if (slot.futuremove) {
			const pending = slot.futuremove;
			if (pending.illOmen && pending.source === holder && pending.moveData.basePower === 60) {
				pending.moveData.basePower = 100;
				pending.moveData.category = category;
				battle.add('-message', name + ' strengthened the foretold disaster!');
			} else {
				pending.endingTurn = (pending.endingTurn || battle.turn) + 2;
				battle.add('-message', name + ' delayed Doom Desire to turn ' + pending.endingTurn + '.');
			}
		} else if (queueAbsolDoom(battle, holder, target, category, 100)) {
			battle.add('-start', holder, 'Doom Desire', '[from] ability: ' + name);
			battle.add('-message', name + "'s Doom Desire will strike on turn " + target.side.slotConditions[target.position].futuremove.endingTurn + '.');
		}
	}
}

function installForbiddenKnowledge(tome: AbilityDataTable[ID]) {
	const charge = 'forbiddenknowledgecharge', ready = 'forbiddenknowledgeready';
	installPressureBank(tome, charge, ready);
	const record = tome.onDamagingHit!;
	tome.onDamagingHit = function (damage, holder, attacker, move) {
		const known = holder.m.tomeOfAvariceMoves?.length || 0;
		record.call(this, damage, holder, attacker, move);
		if (holder.m.tomeOfAvariceMoves?.length > known) revise(holder);
		if (holder.species.id !== 'sableyemega' || !holder.hp || holder.volatiles[ready] ||
			!(holder.m.tomeOfAvariceMoves?.length > known)) return;
		holder.addVolatile(holder.removeVolatile(charge) ? ready : charge);
	};
	tome.onSourceDamagingHit = function (damage, foe, holder, move) {
		if (!holder.volatiles[ready] || !holder.hp || !foe.hp || !damage || holder.isAlly(foe) ||
			move.category === 'Status' || move.flags.futuremove || !this.movehasType(move, ['Dark', 'Ghost'])) return;
		const recorded: ID[] = holder.m.tomeOfAvariceMoves || [];
		let drained = 0;
		for (const slot of foe.moveSlots) {
			if (slot.pp && recorded.includes(slot.id)) drained += foe.deductPP(slot.id, 2);
		}
		if (!drained) return;
		revise(holder);
		holder.removeVolatile(ready);
		this.add('-activate', holder, 'ability: Tome of Avarice');
		this.add('-message', 'Forbidden Knowledge drained ' + String(drained) + ' PP from ' + foe.name + '’s recorded moves!');
	};
}

function installIllOmen(omen: AbilityDataTable[ID]) {
	installPressureBank(omen, 'illomencharge', 'illomenready');
	omen.onSourceDamagingHit = function (damage, target, holder, move: PressureAttack) {
		if (!damage || !holder.hp || holder.isAlly(target) || move.category === 'Status' ||
			this.turn <= holder.m.illOmenRestUntil || !disasterAttack(move) ||
			!countTarget(move, holder, target, 'illomenready')) return;
		if (holder.volatiles.illomenready) {
			if (!target.hp || !queueAbsolDoom(this, holder, target, move.category, 60)) return;
			if (target.addVolatile('embargo', holder, this.effect)) target.volatiles.embargo.duration = 2;
			this.add('-message', holder.name + ' foresaw a disaster in ' + target.name + '’s position!');
			// Only a successful release locks the remaining hits and the next battle turn.
			holder.m.illOmenRestUntil = this.turn + 1;
			holder.removeVolatile('illomenready');
			holder.addVolatile('illomencooling');
		} else {
			holder.addVolatile(holder.removeVolatile('illomencharge') ? 'illomenready' : 'illomencharge');
		}
	};
}

function installSpiritPressure(abilities: AbilityDataTable) {
	for (const [id, form, stage, type1, type2, signature] of [
		['enviousshadow', 'gardevoirvoidmega', 'envy', 'Dark', 'Fairy', 'Void Volley'],
		['voidcraft', 'mismagiusmega', 'knell', 'Ghost', 'Fairy', 'Witch Moon'],
		['wraithprocession', 'typhlosionhisui', 'lantern', 'Fire', 'Ghost', 'Lantern Wake'],
	] as const) {
		const ability = abilities[id];
		const charge = stage + 'charge', ready = stage + 'ready';
		installPressureBank(ability, charge, ready);
		const previous = ability.onSourceAfterDamageApplied;
		ability.onSourceAfterDamageApplied = function (damage, target, holder, move: PressureAttack) {
			previous?.call(this, damage, target, holder, move);
			if (damage <= 0 || !holder.hp || holder.species.id !== form || holder.isAlly(target) ||
				move.category === 'Status' || move.isZ || move.isMax || move.flags.futuremove ||
				!this.movehasType(move, [type1, type2]) || !countTarget(move, holder, target, ready)) return;
			if (!holder.volatiles[ready]) {
				buildPressure(this, holder, charge, ready);
				if (id === 'wraithprocession' && target.status === 'brn') {
					buildPressure(this, holder, charge, ready);
				}
				return;
			}
			if (move.name !== signature) return;
			holder.removeVolatile(ready);
			if (id === 'enviousshadow') this.heal(holder.baseMaxhp / 8, holder, holder, this.effect);
			this.add('-activate', holder, 'ability: ' + ability.name);
			if (id === 'wraithprocession') {
				this.heal(holder.baseMaxhp / 4, holder, holder, this.effect);
			} else if (id === 'voidcraft') {
				if (target.hp && !target.getVolatile('healblock') && target.addVolatile('healblock', holder, move)) {
					target.volatiles.healblock.duration = 3;
				}
				this.heal(holder.baseMaxhp / 8, holder, holder, this.effect);
			} else if (Math.max(target.boosts.atk, target.boosts.spa) > 0) {
				const stat = target.boosts.atk >= target.boosts.spa ? 'atk' : 'spa';
				target.boosts[stat]--;
				this.add('-unboost', target, stat, 1, '[from] ability: Envious Shadow');
				this.boost({ [stat]: 1 }, holder, holder, this.effect);
			} else if (target.hp) {
				const stat = target.getStat('atk') >= target.getStat('spa') ? 'atk' : 'spa';
				this.boost({ [stat]: -1 }, target, holder, this.effect);
			}
		};
	}
	// Burn secondaries resolve after HP damage. Only finish a charge earned by this move.
	abilities.wraithprocession.onSourceAfterSetStatus = function (status, foe, holder, effect) {
		if (status.id !== 'brn' || effect?.effectType !== 'Move' || !holder.volatiles.lanterncharge ||
			!(effect as PressureAttack).signatureVictims?.has(foe)) return;
		buildPressure(this, holder, 'lanterncharge', 'lanternready');
	};
}

function installJohtoPressure(abilities: AbilityDataTable) {
	for (const [id, species, stage, signature] of [
		['draconicforce', 'feraligatrmega', 'lockjaw', 'Crush Bite'],
		['bloomingsun', 'meganiummega', 'shelter', 'Mega Sol Cannon'],
		['solareruption', 'meganiummegay', 'solarbrand', 'Flare Cannon'],
	] as const) {
		const ability = abilities[id];
		const charge = stage + 'charge', ready = stage + 'ready';
		installPressureBank(ability, charge, ready);
		const previous = ability.onSourceAfterDamageApplied;
		ability.onSourceAfterDamageApplied = function (damage, target, holder, move) {
			previous?.call(this, damage, target, holder, move);
			if (damage <= 0 || !holder.hp || holder.species.id !== species || holder.isAlly(target) ||
				move.effectType !== 'Move' || move.category === 'Status') return;
			const attack = move as PressureAttack;
			const qualifies = id === 'draconicforce' ? move.flags.bite :
				this.movehasType(move, id === 'solareruption' ? ['Fire', 'Grass'] : ['Grass', 'Fairy']);
			if (!qualifies) return;
			if (!countTarget(attack, holder, target, ready)) return;
			if (!holder.volatiles[ready]) {
				holder.addVolatile(holder.removeVolatile(charge) ? ready : charge);
				return;
			}
			if (move.name !== signature) return;
			if (id === 'draconicforce') {
				if (!target.hp || !target.runStatusImmunity('trapped') ||
					!target.addVolatile('lockjawtrap', holder, move)) return;
			} else if (id === 'bloomingsun') {
				if (holder.side.addSideCondition('reflect', holder, this.effect)) {
					holder.side.sideConditions.reflect.duration = 3;
					this.add('-sidestart', holder.side, 'Reflect', '[turns] 3', '[silent]');
				}
				for (const ally of holder.alliesAndSelf()) {
					if (ally.hp && ally.status) ally.cureStatus();
				}
			} else if (target.status === 'brn') {
				this.heal(holder.baseMaxhp / 4, holder, holder, this.effect);
			} else if (target.hp) {
				target.trySetStatus('brn', holder, this.effect);
			}
			holder.removeVolatile(ready);
		};
	}
	const tidal = abilities.draconicforce;
	const roughSkinHit = tidal.onDamagingHit!;
	tidal.onDamagingHit = function (damage, holder, attacker, move) {
		const before = attacker.hp;
		roughSkinHit.call(this, damage, holder, attacker, move);
		if (holder.hp && holder.species.id === 'feraligatrmega' && !holder.isAlly(attacker) && attacker.hp < before &&
			holder.removeVolatile('lockjawcharge')) holder.addVolatile('lockjawready');
	};
}

export function installSignaturePressure(abilities: AbilityDataTable) {
	installMegaMeters(abilities, installPressureBank);
	installJohtoPressure(abilities);
	installSpiritPressure(abilities);
	for (const [id, species, charge, ready] of [
		['verdantdrake', 'sceptilemega', 'canopycharge', 'canopyready'],
		['blazingtempo', 'blazikenmega', 'footworkcharge', 'footworkready'],
		['ragingcurrent', 'swampertmega', 'leveecharge', 'leveeready'],
	] as const) {
		const ability = abilities[id];
		installPressureBank(ability, charge, ready);
		// Flare Step has a separate once-per-entry trigger on the same hit.
		const originalHit = ability.onSourceDamagingHit;
		ability.onSourceDamagingHit = function (damage, target, holder, move: PressureAttack) {
			originalHit?.call(this, damage, target, holder, move);
			if (damage <= 0 || !holder.hp || holder.species.id !== species || holder.isAlly(target)) return;
			const qualifies = id === 'blazingtempo' ? isFootworkAttack(this, move) : id === 'verdantdrake' ?
				this.movehasType(move, 'Grass') || move.flags.slicing : this.movehasType(move, ['Water', 'Ground']);
			if (!qualifies || !countTarget(move, holder, target, ready)) return;
			if (!holder.removeVolatile(ready)) {
				buildPressure(this, holder, charge, ready);
				return;
			}
			this.add('-activate', holder, 'ability: ' + ability.name);
			if (id === 'verdantdrake') {
				const recipient = holder.alliesAndSelf().filter(ally => ally.hp > 0)
					.sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0];
				if (recipient) this.heal(recipient.baseMaxhp / 4, recipient, holder, this.effect);
			} else if (id === 'blazingtempo') {
				holder.addVolatile('footworkguard');
				this.heal(holder.baseMaxhp / 8, holder, holder, this.effect);
			} else {
				holder.side.addSideCondition('mudbank', holder, this.effect);
				if (!holder.side.getSideCondition('mist') && holder.side.addSideCondition('mist', holder, this.effect)) {
					holder.side.sideConditions.mist.duration = 3;
					this.add('-sidestart', holder.side, 'Mist', '[turns] 3', '[silent]');
				}
			}
		};
	}
	const sun = abilities.royalsun;
	installPressureBank(sun, 'pridecharge', 'highnoonready');
	sun.onSourceDamagingHit = function (damage, target, holder, move) {
		if (damage <= 0 || !holder.hp || holder.isAlly(target) || move.category === 'Status' ||
			!(this.movehasType(move, 'Fire') || move.name === 'Pride Roar') ||
			!['sunnyday', 'desolateland'].includes(holder.effectiveWeather()) ||
			!countTarget(move, holder, target, 'highnoonready')) return;
		if (holder.removeVolatile('highnoonready')) {
			// Mark this use once. Each damaged foe is processed separately in Pride Roar's AfterHit.
			if (move.name === 'Pride Roar') (move as ActiveMove & { prideRoarRelease?: boolean }).prideRoarRelease = true;
			this.add('-activate', holder, 'High Noon');
			for (const ally of holder.alliesAndSelf()) {
				if (ally.hp && ally.status) ally.cureStatus();
				if (ally.hp) this.heal(ally.baseMaxhp / 8, ally, holder, this.effect);
			}
		} else {
			buildPressure(this, holder, 'pridecharge', 'highnoonready');
		}
	};
	const stance = abilities.shogunstance;
	installPressureBank(stance, 'iaicharge', 'iaiready');
	stance.onModifyPriority = function (priority, holder, target, move) {
		if (holder.volatiles.iaiready && getShogunRoute(holder.species.id)?.name === 'Moonless Cut' &&
			(move.id === 'razorshell' || move.id === 'moonlesscut')) return priority + 1;
	};
	stance.onBasePower = function (power, holder, target, move: PressureAttack) {
		if (getShogunRoute(holder.species.id)?.name !== move.name) return;
		move.iaiRelease ??= !!holder.volatiles.iaiready;
		if (move.iaiRelease) return this.chainModify(1.5);
	};
	stance.onSourceDamagingHit = function (damage, target, holder, move: PressureAttack) {
		if (damage <= 0 || holder.isAlly(target) || !holder.hp || !move.flags.slicing ||
			!getShogunRoute(holder.species.id) || !countTarget(move, holder, target, 'iaiready')) return;
		if (!holder.volatiles.iaiready) {
			buildPressure(this, holder, 'iaicharge', 'iaiready');
		} else if (move.iaiRelease) {
			holder.removeVolatile('iaiready');
			if (move.name === 'Cresting Cut') clearEntryHazards(this, holder, 'move: Cresting Cut');
			this.heal(holder.baseMaxhp / 4, holder, holder, this.effect);
		}
	};
	installForbiddenKnowledge(abilities.tomeofavarice);
	installIllOmen(abilities.omenedge);
	installIllOmen(abilities.doomwarning);
	installAttackSequence(abilities.heartofthefurnace, 'forgecharge', 'forgeready', 'forge');
	installAttackSequence(abilities.skytyrant, 'jetstreamcharge', 'jetstreamready', 'flight');
	for (const [id, [charge, ready]] of Object.entries(pressureCycles)) {
		const ability = abilities[id as ID];
		if (id === 'alchemistsurge') {
			ability.onTryBoost = function (boosts, holder, source) {
				if ((holder.volatiles[charge] || holder.volatiles[ready]) && source && !source.isAlly(holder) &&
					boosts.spa && boosts.spa < 0) delete boosts.spa;
			};
		}
		if (id === 'alchemistsight') {
			const modifyMove = ability.onModifyMove;
			ability.onModifyMove = function (move, holder, target) {
				modifyMove?.call(this, move, holder, target);
				if ((holder.volatiles[charge] || holder.volatiles[ready]) && move.category === 'Special' &&
					this.movehasType(move, 'Psychic')) move.ignorePositiveDefensive = true;
			};
		}
		if (id === 'tremor') {
			ability.onDamagePriority = 1;
			ability.onDamage = function (damage, holder, source, effect) {
				if (damage <= 0 || effect.effectType !== 'Move' || effect.category === 'Status' ||
					!source || holder.isAlly(source)) return;
				if (holder.volatiles.aftershockguard || (effect as PressureAttack).aftershockTargets?.has(holder)) {
					return this.modify(damage, 0.75);
				}
			};
			ability.onAfterDamageApplied = function (damage, holder, source, effect) {
				if (!damage || effect.effectType !== 'Move' || effect.category === 'Status' ||
					!source || holder.isAlly(source) || !holder.removeVolatile('aftershockguard')) return;
				((effect as PressureAttack).aftershockTargets ||= new Set()).add(holder);
				this.add('-activate', holder, 'Aftershock Guard');
			};
		}
		ability.onSourceDamagingHit = function (damage, target, holder, move: PressureAttack) {
			if (!damage || !holder.hp || target.isAlly(holder) || move.category === 'Status') return;
			const qualifies = id === 'tremor' ? move.flags.sound :
				id === 'shadowcurrent' ? this.movehasType(move, ['Water', 'Dark']) :
				id === 'wrathshield' ? holder.volatiles[ready] && this.movehasType(move, ['Grass', 'Fighting']) :
				this.movehasType(move, 'Psychic');
			if (!qualifies || !countTarget(move, holder, target, ready)) return;
			if (holder.removeVolatile(ready)) {
				this.add('-activate', holder, 'ability: ' + ability.name);
				if (id === 'alchemistsurge') {
					if (!holder.side.getSideCondition('reflect') && holder.side.addSideCondition('reflect', holder, this.effect)) {
						holder.side.sideConditions.reflect.duration = 3;
					}
					for (const ally of holder.alliesAndSelf()) {
						if (ally.hp) this.heal(ally.baseMaxhp / 8, ally, holder, this.effect);
					}
				} else if (id === 'alchemistsight') {
					for (const screen of ['lightscreen', 'auroraveil']) target.side.removeSideCondition(screen);
					if (target.hp) this.boost({ def: -1, spd: -1 }, target, holder, this.effect);
				} else if (id === 'wrathshield') {
					if (!holder.side.getSideCondition('reflect') && holder.side.addSideCondition('reflect', holder, this.effect)) {
						holder.side.sideConditions.reflect.duration = 3;
					}
				} else if (id === 'shadowcurrent') {
					const negative: SparseBoostsTable = {};
					for (const stat of Object.keys(holder.boosts) as BoostID[]) {
						if (holder.boosts[stat] < 0) negative[stat] = 0;
					}
					if (Object.keys(negative).length) {
						holder.setBoost(negative);
						this.add('-clearnegativeboost', holder, '[from] ability: Aegis Tide');
					}
				} else {
					holder.addVolatile('aftershockguard');
					for (const screen of ['reflect', 'lightscreen', 'auroraveil']) {
						target.side.removeSideCondition(screen);
					}
				}
			} else {
				buildPressure(this, holder, charge, ready);
			}
		};
		installPressureBank(ability, charge, ready);
	}
}

function installPressureBank(ability: AbilityDataTable[ID], charge: string, ready: string, alternate?: string) {
	const markers = alternate ? [ready, charge, alternate] : [ready, charge];
	const end = ability.onEnd;
	ability.onEnd = function (holder) {
		end?.call(this, holder);
		if (ready === 'seismicready') holder.removeVolatile('aftershockguard');
		if (holder.beingCalledBack && holder.hp) {
			holder.m.bankedSignaturePressure = markers.find(marker => holder.volatiles[marker]);
		} else {
			delete holder.m.bankedSignaturePressure;
		}
		for (const marker of markers) holder.removeVolatile(marker);
	};
	const start = ability.onStart;
	ability.onStart = function (holder) {
		start?.call(this, holder);
		const bank = holder.m.bankedSignaturePressure;
		if (bank && markers.includes(bank)) holder.addVolatile(bank);
		delete holder.m.bankedSignaturePressure;
	};
}

function installAttackSequence(
	ability: AbilityDataTable[ID], charge: string, ready: string, cycle: 'forge' | 'flight'
) {
	const dragonFirst = cycle === 'flight' ? 'jetstreamdragoncharge' : undefined;
	installPressureBank(ability, charge, ready, dragonFirst);
	if (cycle === 'forge') {
		ability.onBasePower = function (power, holder, target, move) {
			if (target?.status === 'brn' && !holder.isAlly(target) && this.movehasType(move, 'Fighting')) {
				return this.chainModify(1.1);
			}
		};
		// Recoil resolves before AfterAttackResolved, so use the stage at move start.
		ability.onDamage = function (damage, holder, source, effect) {
			if (effect.id !== 'recoil') return;
			if (holder.volatiles[ready]) return false;
			if (holder.volatiles[charge]) return this.modify(damage, 0.5);
		};
	}
	ability.onSourceAfterDamageApplied = function (damage, target, holder, move) {
		if (cycle === 'forge' && holder.volatiles.furnacecooling) return;
		if (damage > 0 && move.effectType === 'Move' && !holder.isAlly(target) && move.category !== 'Status') {
			// A burn inflicted by this move's own secondary is not a pre-existing burn.
			const attack = move as PressureAttack;
			if (cycle === 'forge' && holder.volatiles[ready] && target.status === 'brn' &&
				!attack.signatureVictims?.has(target)) (attack.meltdownBurned ||= new Set()).add(target);
			(move as PressureAttack).signaturePressureUser = holder;
			((move as PressureAttack).signatureVictims ||= new Set()).add(target);
		}
	};
	ability.onAnyAfterAttackResolved = function (holder, target, move) {
		if (holder !== this.effectState.target || (move as PressureAttack).signaturePressureUser !== holder) return;
		delete (move as PressureAttack).signaturePressureUser;
		if (!holder.hp || !holder.isActive) return;
		const primed = !!holder.volatiles[ready];
		const partial = holder.volatiles[charge] ? charge :
			dragonFirst && holder.volatiles[dragonFirst] ? dragonFirst : undefined;
		let firstMarker = charge;
		if (cycle === 'forge') {
			if (!this.movehasType(move, ['Fire', 'Fighting'])) return;
		} else {
			const flying = this.movehasType(move, 'Flying');
			const dragon = this.movehasType(move, 'Dragon');
			if (partial ? (partial === charge ? !dragon : !flying) : !flying && !dragon) return;
			if (!flying && dragonFirst) firstMarker = dragonFirst;
		}
		if (!primed) {
			if (cycle === 'flight' && !partial) {
				for (const stat of ['atk', 'spa'] as const) {
					if (holder.boosts[stat] >= 0) continue;
					holder.setBoost({ [stat]: 0 });
					this.add('-setboost', holder, stat, 0, '[from] ability: Sky Tyrant');
				}
			}
			if (partial) holder.removeVolatile(partial);
			const spreadForge = cycle === 'forge' && ((move as PressureAttack).signatureVictims?.size || 0) > 1;
			holder.addVolatile(partial || spreadForge ? ready : firstMarker);
			return;
		}
		if (cycle === 'forge') {
			// A spread attack can charge twice, but only releases against one surviving foe.
			const victims = (move as PressureAttack).signatureVictims;
			const foe = victims && Array.from(victims).find(p => p.hp && p.isActive);
			if (foe) {
				this.add('-activate', holder, 'ability: Heart of the Furnace', '[of] ' + foe.toString());
				if ((move as PressureAttack).meltdownBurned?.has(foe)) {
					for (const screen of ['reflect', 'lightscreen', 'auroraveil']) {
						foe.side.removeSideCondition(screen);
					}
					this.boost({ def: -1 }, foe, holder, this.effect);
				} else {
					foe.trySetStatus('brn', holder, this.effect);
				}
			}
		} else {
			if (!holder.side.getSideCondition('tailwind')) {
				holder.side.addSideCondition('tailwind', holder, this.effect);
			} else if (isMountainWindField(this.field)) {
				restoreTailwindWeather(this, holder);
			}
			for (const foe of holder.foes()) {
				if (foe.hp) this.boost({ atk: -1 }, foe, holder, this.effect);
			}
		}
		holder.removeVolatile(ready);
		if (cycle === 'forge') holder.addVolatile('furnacecooling');
	};
}
