import type { AbilityData } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

type CalderaMove = ActiveMove & {
	calderaStruck?: Set<Pokemon>,
	calderaRelease?: Pokemon,
	calderaLanded?: boolean,
};

export const calderaSummary = 'Solid Rock + Magma Armor. Two hits taken charge a Fire/Ground hit that calls sun. Then vents for two turns.';
export const calderaDescription = 'Solid Rock + Magma Armor. Surviving an opposing attack that damages the holder grants one charge per move. Each charge heals 1/16 max HP. The first raises its higher attacking stat by 1 and the second raises Speed by 1. At full charge, its next damaging Fire or Ground move spends both charges and ends their stat boosts. If it hits a foe or its Substitute, it summons sunlight for 5 turns and heals 1/8 max HP. Switching banks charges. After spending them, the holder vents through the next two turns, even on the bench.';

function landed(damage: number, target: Pokemon, source: Pokemon, move: CalderaMove) {
	if (damage > 0 && move?.calderaRelease === source && !source.isAlly(target)) move.calderaLanded = true;
}

function clearCalderaBoosts(battle: Battle, holder: Pokemon) {
	const credits = holder.m.calderaPressureCredits as Partial<Record<'atk' | 'spa' | 'spe', number>> | undefined;
	if (!credits) return;
	for (const stat of ['atk', 'spa', 'spe'] as const) {
		const credit = credits[stat] || 0;
		if (!credit) continue;
		holder.setBoost({ [stat]: Math.max(-6, Math.min(6, holder.boosts[stat] - credit)) });
		battle.add('-setboost', holder, stat, holder.boosts[stat], '[from] ability: Caldera Core');
	}
	delete holder.m.calderaPressureCredits;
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
	ability.onUpdate = armor.onUpdate;
	ability.onTryHit = armor.onTryHit;
	ability.onImmunity = armor.onImmunity;
	ability.onSourceModifyAtkPriority = armor.onSourceModifyAtkPriority;
	ability.onSourceModifyAtk = armor.onSourceModifyAtk;
	ability.onSourceModifySpAPriority = armor.onSourceModifySpAPriority;
	ability.onSourceModifySpA = armor.onSourceModifySpA;
	ability.onStart = function (holder) {
		armor.onStart?.call(this, holder);
		if (this.turn <= holder.m.calderaRestUntil) holder.addVolatile('calderaventing');
		if (holder.m.bankedCaldera) holder.addVolatile(holder.m.bankedCaldera);
		delete holder.m.bankedCaldera;
		delete holder.m.calderaPressureCredits;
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
		source.m.calderaRestUntil = this.turn + 2;
		source.addVolatile('calderaventing');
		this.add('-activate', source, 'ability: Caldera Core');
	};
	ability.onSourceAfterDamageApplied = landed;
	ability.onSourceAfterSubDamage = landed;
	ability.onAnyAfterAttackResolved = function (source, target, move: CalderaMove) {
		const holder: Pokemon = this.effectState.target;
		if (move.calderaRelease === holder) clearCalderaBoosts(this, holder);
		if (!holder.hp || !holder.isActive) return;
		if (move.calderaRelease === holder && move.calderaLanded) {
			move.calderaLanded = false;
			this.field.setWeather('sunnyday', holder, this.effect);
			this.heal(holder.baseMaxhp / 8, holder, holder, this.effect);
		}
		if (!move.calderaStruck?.delete(holder) || holder.volatiles.calderaready || this.turn <= holder.m.calderaRestUntil) return;
		const second = holder.removeVolatile('calderacharge');
		holder.addVolatile(second ? 'calderaready' : 'calderacharge');
		const stat = second ? 'spe' :
			holder.getStat('atk', false, true) > holder.getStat('spa', false, true) ? 'atk' : 'spa';
		const before = holder.boosts[stat];
		this.boost({ [stat]: 1 }, holder, holder, this.effect);
		const gained = holder.boosts[stat] - before;
		const credits = holder.m.calderaPressureCredits || (holder.m.calderaPressureCredits = {});
		credits[stat] = (credits[stat] || 0) + gained;
		this.heal(holder.baseMaxhp / 16, holder, holder, this.effect);
	};
	ability.onEnd = function (holder) {
		if (holder.beingCalledBack && holder.hp) {
			holder.m.bankedCaldera = holder.volatiles.calderaready ? 'calderaready' :
				holder.volatiles.calderacharge ? 'calderacharge' : undefined;
		} else {
			delete holder.m.bankedCaldera;
			clearCalderaBoosts(this, holder);
		}
		delete holder.m.calderaPressureCredits;
		holder.removeVolatile('calderacharge');
		holder.removeVolatile('calderaready');
		holder.removeVolatile('calderaventing');
	};
}

export const CalderaConditions: ConditionDataTable = {
	calderaventing: pressureRecovery('Caldera Venting', 'calderaRestUntil'),
	calderacharge: {
		name: 'Caldera Charge', noCopy: true,
		onStart(pokemon) { this.add('-start', pokemon, 'Caldera Charge'); },
		onEnd(pokemon) { this.add('-end', pokemon, 'Caldera Charge', '[silent]'); },
	},
	calderaready: {
		name: 'Caldera Ready', noCopy: true,
		onStart(pokemon) { this.add('-start', pokemon, 'Caldera Ready'); },
		onEnd(pokemon) { this.add('-end', pokemon, 'Caldera Ready', '[silent]'); },
	},
};
