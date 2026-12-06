import type { AbilityData } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';
import { AbilityDescriptionOverrides } from './ability-descriptions';

type CalderaMove = ActiveMove & {
	calderaStruck?: Set<Pokemon>,
	calderaRelease?: Pokemon,
	calderaLanded?: boolean,
};

export const calderaSummary = 'Drought, Magma Armor and Solid Rock. Surviving hits charge a Fire/Ground eruption.';
export const calderaDescription = AbilityDescriptionOverrides.calderacore.desc +
	' Solid Rock reduces attack damage by 10%, or 32.5% against super-effective hits, on fields that allow its protection. Surviving an opposing attack that damages its HP builds one Caldera charge, once per move. The first charge raises the higher of Attack or Sp. Atk by 1 stage and heals 1/16 max HP; the second raises Speed by 1 stage, heals another 1/16, and readies the eruption. Its next damaging Fire or Ground move has 1.35× power and heals 1/8 max HP if it damages a foe or its Substitute. Using that move spends both charges and removes the stat stages Caldera granted, even if it misses or is blocked. Switching banks the charges but stat boosts reset normally. Losing the ability clears active charges.';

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

export function installCalderaPressure(ability: AbilityData) {
	const originalStart = ability.onStart;
	ability.onStart = function (holder) {
		originalStart?.call(this, holder);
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
		this.add('-activate', source, 'ability: Caldera Core');
	};
	ability.onBasePower = function (power, source, target, move: CalderaMove) {
		if (move.calderaRelease === source) return this.chainModify(1.35);
	};
	ability.onSourceAfterDamageApplied = landed;
	ability.onSourceAfterSubDamage = landed;
	ability.onAnyAfterAttackResolved = function (source, target, move: CalderaMove) {
		const holder: Pokemon = this.effectState.target;
		if (move.calderaRelease === holder) clearCalderaBoosts(this, holder);
		if (!holder.hp || !holder.isActive) return;
		if (move.calderaRelease === holder && move.calderaLanded) {
			move.calderaLanded = false;
			this.heal(holder.baseMaxhp / 8, holder, holder, this.effect);
		}
		if (!move.calderaStruck?.delete(holder) || holder.volatiles.calderaready) return;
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
	};
}

export const CalderaConditions: ConditionDataTable = {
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
