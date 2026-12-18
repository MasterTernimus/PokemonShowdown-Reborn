import type { AbilityData } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

type CalderaMove = ActiveMove & {
	calderaStruck?: Set<Pokemon>,
	calderaRelease?: Pokemon,
	calderaLanded?: boolean,
};

export const calderaSummary = 'Solid Rock + Magma Armor. Take two hits, then land a Fire/Ground hit for sun. Two-turn cooldown.';
export const calderaDescription = 'Solid Rock + Magma Armor. Surviving an opposing attack that damages the holder grants one charge per move. Each charge heals 1/16 max HP. With any charge it resists forced switching. At full charge it also takes 25% less damage from opposing Water attacks. At full charge, its next damaging Fire or Ground move spends both charges. If it hits a foe or its Substitute, it summons sunlight for 5 turns and heals 1/8 max HP. Switching banks charges. After spending them, the holder vents through the next two turns, even on the bench. A successful release grants Basalt Shell during that cooldown, reducing damage from opposing physical attacks by 25%.';

function landed(damage: number, target: Pokemon, source: Pokemon, move: CalderaMove) {
	if (damage > 0 && move?.calderaRelease === source && !source.isAlly(target)) move.calderaLanded = true;
}

export function pressureRecovery(name: string, key: string): ConditionDataTable[ID] {
	return {
		name, noCopy: true,
		durationCallback(holder) { return holder.m[key] - this.turn + 1; },
		onResidualOrder: 28,
		onStart(holder) { this.add('-start', holder, name); },
		onEnd(holder) {
			if (this.effectState.duration === 0) this.add('-end', holder, name);
			else this.add('-end', holder, name, '[silent]');
		},
	};
}

export function installCalderaPressure(ability: AbilityData, armor: AbilityData) {
	ability.onDragOut = function (holder) {
		if (holder.volatiles.calderacharge || holder.volatiles.calderaready) return null;
	};
	ability.onUpdate = armor.onUpdate;
	ability.onTryHit = armor.onTryHit;
	ability.onImmunity = armor.onImmunity;
	ability.onSourceModifyAtkPriority = armor.onSourceModifyAtkPriority;
	ability.onSourceModifyAtk = armor.onSourceModifyAtk;
	ability.onSourceModifySpAPriority = armor.onSourceModifySpAPriority;
	ability.onSourceModifySpA = armor.onSourceModifySpA;
	ability.onStart = function (holder) {
		armor.onStart?.call(this, holder);
		if (this.turn <= holder.m.calderaRestUntil) {
			holder.addVolatile(holder.m.basaltShell ? 'basaltshell' : 'calderaventing');
		}
		if (holder.m.bankedCaldera) holder.addVolatile(holder.m.bankedCaldera);
		delete holder.m.bankedCaldera;
	};
	ability.shortDesc = calderaSummary;
	ability.desc = calderaDescription;
	ability.onAfterDamageApplied = function (damage, target, source, effect) {
		if (!source || damage <= 0 || effect?.effectType !== 'Move' || target.isAlly(source)) return;
		const move = effect as CalderaMove;
		(move.calderaStruck ||= new Set()).add(target);
	};
	ability.onTryMove = function (source, target, move: CalderaMove) {
		if (move.category === 'Status' || !['Fire', 'Ground'].includes(move.type) || !source.volatiles.calderaready) return;
		source.removeVolatile('calderaready');
		move.calderaRelease = source;
		source.m.basaltShell = false;
		source.m.calderaRestUntil = this.turn + 2;
		source.addVolatile('calderaventing');
		this.add('-activate', source, 'ability: Caldera Core');
	};
	ability.onSourceAfterDamageApplied = landed;
	ability.onSourceAfterSubDamage = landed;
	ability.onAnyAfterAttackResolved = function (source, target, move: CalderaMove) {
		const holder: Pokemon = this.effectState.target;

		if (!holder.hp || !holder.isActive) return;
		if (move.calderaRelease === holder && move.calderaLanded) {
			move.calderaLanded = false;
			holder.m.basaltShell = true;
			holder.removeVolatile('calderaventing');
			holder.addVolatile('basaltshell');
			this.field.setPressureWeather('sunnyday', holder, this.effect);
			this.heal(holder.baseMaxhp / 8, holder, holder, this.effect);
		}
		if (!move.calderaStruck?.delete(holder) || holder.volatiles.calderaready ||
			this.turn <= holder.m.calderaRestUntil) return;
		const second = holder.removeVolatile('calderacharge');
		holder.addVolatile(second ? 'calderaready' : 'calderacharge');
		this.heal(holder.baseMaxhp / 16, holder, holder, this.effect);
	};
	ability.onEnd = function (holder) {
		if (holder.beingCalledBack && holder.hp) {
			holder.m.bankedCaldera = holder.volatiles.calderaready ? 'calderaready' :
				holder.volatiles.calderacharge ? 'calderacharge' : undefined;
		} else {
			delete holder.m.bankedCaldera;
		}

		holder.removeVolatile('calderacharge');
		holder.removeVolatile('calderaready');
		holder.removeVolatile('calderaventing');
		holder.removeVolatile('basaltshell');
	};
}

export const CalderaConditions: ConditionDataTable = {
	basaltshell: {
		...pressureRecovery('Basalt Shell', 'calderaRestUntil'),
		onSourceModifyDamage(damage, source, holder, move) {
			if (!source.isAlly(holder) && move.category === 'Physical' && holder.hasAbility('calderacore')) {
				return this.chainModify(0.75);
			}
		},
	},
	calderaventing: pressureRecovery('Caldera Venting', 'calderaRestUntil'),
	calderacharge: {
		name: 'Caldera Charge', noCopy: true,
		onStart(pokemon) { this.add('-start', pokemon, 'Caldera Charge'); },
		onEnd(pokemon) { this.add('-end', pokemon, 'Caldera Charge', '[silent]'); },
	},
	calderaready: {
		name: 'Caldera Ready', noCopy: true,
		onSourceModifyDamage(damage, source, holder, move) {
			if (holder.hasAbility('calderacore') && !source.isAlly(holder) && this.movehasType(move, 'Water')) {
				return this.chainModify(0.75);
			}
		},
		onStart(pokemon) { this.add('-start', pokemon, 'Caldera Ready'); },
		onEnd(pokemon) { this.add('-end', pokemon, 'Caldera Ready', '[silent]'); },
	},
};
