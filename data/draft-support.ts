import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

// Scope these to one BasePower calculation. Targets of spread moves and later hits
// have their own event, and ability order must not decide which multiplier wins.
function strongest(battle: Battle, key: 'soundPower' | 'batteryPower', value: number) {
	const event = battle.event as typeof battle.event & { soundPower?: number, batteryPower?: number };
	const prior = event[key] || 1;
	if (value <= prior) return;
	event[key] = value;
	battle.chainModify(value / prior);
}

export function soundPower(battle: Battle, value: number) {
	strongest(battle, 'soundPower', value);
}

export function batteryPower(battle: Battle, value: number) {
	strongest(battle, 'batteryPower', value);
}

export function clearDrops(battle: Battle, user: Pokemon, stats: BoostID[]) {
	for (const stat of stats) {
		if (user.boosts[stat] >= 0) continue;
		user.boosts[stat] = 0;
		battle.add('-setboost', user, stat, 0, '[from] ability: ' + battle.effect.name);
	}
}

function guard(name: string, factor: number): ConditionDataTable[ID] {
	return {
		name, noCopy: true,
		onStart(user) { this.add('-start', user, name, '[silent]'); },
		onDamage(damage, target, source, move) {
			if (!source || source.isAlly(target) || !damage || move.effectType !== 'Move' || move.category === 'Status') return;
			this.effectState.spent = true;
			return this.chainModify(factor);
		},
		onAnyAfterAttackResolved() {
			if (this.effectState.spent) this.effectState.target.removeVolatile(this.effect.id);
		},
		onEnd(user) { this.add('-end', user, name, '[silent]'); },
	};
}

export const DraftConditions: ConditionDataTable = {
	pincerguard: guard('Pincer Guard', 0.75),
	winterguard: guard('Winter Guard', 0.75),
	toxicguard: guard('Toxic Guard', 0.8),
	webguard: guard('Web Guard', 0.75),
	pincerrelay: {
		name: 'Pincer Relay', duration: 1,
		onSwitchIn(target) {
			target.side.removeSlotCondition(target, 'pincerrelay');
			this.heal(target.baseMaxhp / 8, target, this.effectState.source, this.dex.abilities.get('crushingvenom'));
		},
	},
};

function partner(user: Pokemon) {
	const other = user.hasAbility('positivecircuit') ? 'negativecircuit' : 'positivecircuit';
	return user.adjacentAllies().find(ally => ally.hp && ally.hasAbility(other));
}

export function installDraftSupport(a: AbilityDataTable) {
	a.scaleshelter.onStart = function (user) {
		if (!user.hasMove('stickyweb') || user.m.webGuardEntry === user.m.ultraRivalryEntryToken) return;
		user.m.webGuardEntry = user.m.ultraRivalryEntryToken;
		user.addVolatile('webguard');
	};
	a.miragedrift.onSourceAfterDamageApplied = function (damage, target, source, move) {
		if (!damage || source.isAlly(target) || move.effectType !== 'Move' || !['uturn', 'flipturn'].includes(move.id) ||
			source.effectiveWeather() !== 'sandstorm' || source.m.driftEntry === source.m.ultraRivalryEntryToken) return;
		source.m.driftEntry = source.m.ultraRivalryEntryToken;
		for (const id of ['spikes', 'toxicspikes', 'stealthrock', 'stickyweb', 'gmaxsteelsurge', 'dragonrend']) {
			if (!source.side.removeSideCondition(id)) continue;
			this.add('-sideend', source.side, this.dex.moves.get(id).name, '[from] ability: Mirage Drift', '[of] ' + String(source));
		}
	};
	a.relicbeam.onAfterMoveSecondarySelf = function (user, target, move) {
		if (move.id === 'rapidspin' && user.hp) clearDrops(this, user, ['def', 'spd']);
	};
	a.whiplash.onModifyMove = function (move) {
		if (move.flags.tail || move.flags.tailmove) delete move.flags.contact;
	};
	a.staticreserve.onSourceAfterSetStatus = function (status, target, source, effect) {
		if (status.id !== 'par' || effect?.effectType !== 'Move' || !source?.hp || source.isAlly(target) ||
			source.volatiles.staticreservespent) return;
		source.addVolatile('staticreservespent', source, this.effect);
		// Charge normally expires after an Electric move. Pay it after Nuzzle, not during it.
		if (this.activePokemon === source) {
			this.effectState.chargePending = true;
		} else {
			source.addVolatile('charge', source, this.effect);
		}
	};
	a.staticreserve.onAfterMove = function (source) {
		if (!this.effectState.chargePending) return;
		delete this.effectState.chargePending;
		if (source.hp) source.addVolatile('charge', source, this.effect);
	};
	a.sleepwalker = {
		name: 'Sleepwalker', num: 47622, rating: 3, flags: {},
		onModifyMove(move) {
			if (move.category !== 'Status') move.ignoreScreens = true;
		},
		onAfterMoveSecondarySelf(user, target, move) {
			if (move.id === 'rapidspin' && user.hp) this.heal(user.baseMaxhp / 8, user);
		},
	};
	const circuit: AbilityDataTable[ID] = {
		...a.battery,
		onSourceModifyDamage(damage, source, target) {
			if (!source.isAlly(target) && partner(target)) return this.chainModify(0.85);
		},
		onAnyAfterDamageApplied(damage, target, source, move) {
			const holder: Pokemon = this.effectState.target;
			if (!source?.hp || !damage || !holder.hp || !holder.isAlly(source) || source.isAlly(target) ||
				move.effectType !== 'Move' || move.type !== 'Electric') return;
			const paired = partner(holder);
			if (paired && source !== holder && source !== paired) return;
			if (!paired && (source === holder || !holder.hasAbility('positivecircuit'))) return;
			// Both handlers see the same hit. Never double-pay the partner heal.
			for (const recipient of paired ? [holder, paired] : [source]) {
				if (recipient.m.circuitTurn === this.turn) continue;
				recipient.m.circuitTurn = this.turn;
				this.heal(recipient.baseMaxhp / 16, recipient, holder, this.effect);
			}
		},
	};
	a.positivecircuit = { ...circuit, name: 'Positive Circuit', num: 47623, rating: 3 };
	a.negativecircuit = {
		...circuit, name: 'Negative Circuit', num: 47624, rating: 3,
		onAnyAfterAttackResolved() {
			if (this.effectState.pending) {
				this.effectState.armed = this.effectState.pending;
				delete this.effectState.pending;
			}
		},
		onAllyDamage(damage, target, source, move) {
			const holder: Pokemon = this.effectState.target;
			if (target === holder || !damage || !source || source.isAlly(target) || move.effectType !== 'Move') return;
			if (holder.m.circuitSpent === holder.m.ultraRivalryEntryToken) return;
			if (this.effectState.armed === target && ['Electric', 'Steel'].includes(move.type)) {
				holder.m.circuitSpent = holder.m.ultraRivalryEntryToken;
				this.add('-activate', holder, 'ability: Negative Circuit', '[of] ' + String(target));
				return this.chainModify(0.7);
			}
		},
	};
	const record = a.negativecircuit.onAnyAfterDamageApplied!;
	a.negativecircuit.onAnyAfterDamageApplied = function (damage, target, source, move) {
		record.call(this, damage, target, source, move);
		const holder: Pokemon = this.effectState.target;
		if (damage && source && target !== holder && target.isAlly(holder) && !source.isAlly(target) &&
			move.effectType === 'Move') this.effectState.pending = target;
	};
	a.signallight = {
		...a.swarm, name: 'Signal Light', num: 47625, rating: 3,
		onSourceAfterDamageApplied(damage, target, user, move) {
			if (!damage || !target.hp || user.isAlly(target) || move.effectType !== 'Move' || move.type !== 'Bug' ||
				this.effectState.signalTurn === this.turn) return;
			this.effectState.signalTurn = this.turn;
			this.boost({ spa: -1 }, target, user, this.effect);
		},
		onAfterMoveSecondarySelf(user, target, move) {
			if (move.id === 'tailglow') clearDrops(this, user, Object.keys(user.boosts) as BoostID[]);
		},
	};
	a.guidingbeacon = {
		...a.oblivious, name: 'Guiding Beacon', num: 47626, rating: 3,
		onAfterMoveSecondarySelf(user, target, move) {
			if (!target?.hp || target === user || !target.isAlly(user) || move.category !== 'Status') return;
			if (move.id === 'helpinghand') clearDrops(this, target, ['atk', 'spa']);
			if (this.effectState.guidingTurn === this.turn) return;
			this.effectState.guidingTurn = this.turn;
			this.heal(target.baseMaxhp / 16, target, user, this.effect);
		},
	};
}
