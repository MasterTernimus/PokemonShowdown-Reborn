import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';
import { protectsWarnedMove } from './warned-moves';
import { clearEntryHazards } from './dune-carver';

const rules = ' Hollow Paradise members share Revisions and keep them when switching. Once per holder per turn, earn one for a miss, immunity, protection, surviving a super-effective hit or an opposing stat drop. At 1 attacks cannot miss, at 2 they also ignore positive defenses. At 3 the next damaging hit spends all, pierces screens, gains 30% power and heals 1/4 HP. With three different paths the first family KO leaves two Revisions.';
export const RevisionText = {
	endlesspursuit: {
		name: 'Endless Pursuit', shortDesc: 'Sturdy earns 2 Revisions. Counter and Mirror Coat return either category.',
		desc: 'Sturdy saves grant two Revisions. Counter becomes Return to Zero, returning 1.5× the last foe’s total damage this turn. Mirror Coat returns twice the last hit.' + rules,
	},
	hollowhero: {
		name: 'Hollow Hero', shortDesc: 'Inner Focus. Each fallen ally gives one priority attack that clears your offensive drops.',
		desc: 'Inner Focus. Each fallen ally banks +1 priority for one attack. On hit, clear negative Attack and Sp. Atk stages and recover 1/8 HP. Perfect Outcome also ignores abilities.' + rules,
	},
	frozendevotion: {
		name: 'Frozen Devotion', shortDesc: 'Ice Body. First Ice hit lowers higher offense and shields you. Perfect Outcome sets Veil.',
		desc: 'Ice Body. Once per entry an Ice hit lowers the foe’s higher offense and cuts the next incoming attack by 25%. First Ice Body healing in hail earns a Revision. Perfect Outcome sets Aurora Veil for three turns.' + rules,
	},
	emptylibrary: {
		name: 'Empty Library', shortDesc: 'Telepathy. Absorb one Psychic or Ghost attack per entry for 1/4 HP and a Revision.',
		desc: 'Telepathy. Once per entry, absorb an opposing Psychic or Ghost attack for 1/4 HP and a Revision. Perfect Outcome also heals each living family member by 1/8 HP.' + rules,
	},
	brokensanctuary: {
		name: 'Broken Sanctuary', shortDesc: 'Battle Armor. Below half HP, take 20% less physical damage. Perfect Outcome clears hazards.',
		desc: 'Battle Armor. Surviving a prevented critical hit earns a Revision. Below half HP take another 20% less physical damage. Perfect Outcome clears your side’s entry hazards.' + rules,
	},
	witchscounsel: {
		name: "Witch's Counsel", shortDesc: 'Forewarn. Survive the predicted move to earn a Revision and heal the family by 1/8.',
		desc: 'Forewarn. Once per entry, survive a warned attack to earn a Revision and heal living family members by 1/8 HP. Perfect Outcome clears their status conditions.' + rules,
	},
};
const paths: Record<string, string> = { tomeofavarice: 'tomeofavarice', alchemistsight: 'emptylibrary' };
for (const key of Object.keys(RevisionText)) paths[key] = key;
type History = { count: number, inherited?: boolean };
type RevisionMove = ActiveMove & {
	revisions?: number, fulfilled?: boolean, avenging?: boolean, avenged?: boolean, savedCrit?: Pokemon[],
};
function history(side: Side) {
	const team = side as Side & { revisions?: History };
	team.revisions ||= { count: 0 };
	return team.revisions;
}
function path(p: Pokemon) {
	return p.isActive && p.ignoringAbility() ? undefined : paths[p.ability];
}

export const RevisionConditions: ConditionDataTable = {};
function badge(id: string, name: string) {
	RevisionConditions[id as ID] = {
		name, noCopy: true,
		onStart(p) { this.add('-start', p, name, '[silent]'); },
		onEnd(p) { this.add('-end', p, name, '[silent]'); },
	};
}
const stages = ['', 'revisionone', 'revisiontwo', 'perfectoutcome'];
badge('revisionone', 'Revision One');
badge('revisiontwo', 'Revision Two');
badge('perfectoutcome', 'Perfect Outcome');
badge('frostguard', 'Frost Guard');
RevisionConditions.frostguard.onSourceModifyDamage = function (damage, source, target, move) {
	if (source.isAlly(target) || !target.hasAbility('frozendevotion')) return;
	if (this.effectState.attack && this.effectState.attack !== move) return;
	this.effectState.attack = move;
	return this.chainModify(0.75);
};
RevisionConditions.frostguard.onAnyAfterAttackResolved = function (user, target, move) {
	if (move && move === this.effectState.attack) this.effectState.target.removeVolatile('frostguard');
};

function display(p: Pokemon, count: number) {
	for (const id of stages.slice(1)) {
		if (id === stages[count]) {
			if (!p.volatiles[id]) p.addVolatile(id, p);
		} else if (p.volatiles[id]) {
			p.removeVolatile(id);
		}
	}
}
function setCount(side: Side, n: number) {
	const count = history(side).count = Math.min(3, n);
	for (const p of side.active) {
		if (p?.hp && path(p)) display(p, count);
	}
}

export function revise(p: Pokemon, amount = 1) {
	if (!p.hp || !paths[p.ability] || !path(p)) return;
	const bank = history(p.side);
	if (bank.count >= 3 || p.m.revisionTurn === p.battle.turn) return;
	p.m.revisionTurn = p.battle.turn;
	setCount(p.side, bank.count + amount);
}

export function failedAttempt(user: Pokemon, move: ActiveMove, target: Pokemon) {
	if (paths[user.ability] && move.category !== 'Status' && !user.isAlly(target)) revise(user);
}

export function revisionFaint(fallen: Pokemon) {
	const family = new Set<string>();
	for (const p of fallen.side.pokemon) {
		if (p !== fallen && p.hp && p.ability === 'hollowhero') p.m.heroTurns = (p.m.heroTurns || 0) + 1;
		if (paths[p.ability]) family.add(paths[p.ability]);
	}
	if (!paths[fallen.ability] || !path(fallen)) return;
	const bank = history(fallen.side);
	if (bank.inherited) return;
	bank.inherited = true;
	if (family.size >= 3) setCount(fallen.side, bank.count + 2);
}

function tendFamily(user: Pokemon, cure = false) {
	for (const p of user.side.pokemon) {
		if (!p.hp || !path(p)) continue;
		if (cure) {
			if (p.status) p.cureStatus();
		} else if (!p.isActive) {
			p.heal(Math.floor(p.baseMaxhp / 8), user, user.getAbility());
		} else {
			user.battle.heal(p.baseMaxhp / 8, p, user, user.getAbility());
		}
	}
}

function outcome(user: Pokemon, target: Pokemon, move: RevisionMove) {
	if (move.revisions !== 3 || move.fulfilled) return;
	move.fulfilled = true;
	setCount(user.side, 0);
	const battle = user.battle;
	battle.add('-activate', user, 'Perfect Outcome');
	battle.heal(user.baseMaxhp / 4, user, user, user.getAbility());
	switch (path(user)) {
	case 'tomeofavarice':
		if (move.name === 'Greed Gospel' && target.hp) {
			const positive: SparseBoostsTable = {};
			for (const key of Object.keys(target.boosts) as BoostID[]) {
				if (target.boosts[key] > 0) positive[key] = 0;
			}
			if (Object.keys(positive).length) {
				target.setBoost(positive);
				battle.add('-clearpositiveboost', target, user, 'move: Greed Gospel');
			}
		}
		break;
	case 'frozendevotion':
		if (!user.side.getSideCondition('auroraveil') && user.side.addSideCondition('auroraveil', user)) {
			user.side.sideConditions.auroraveil.duration = 3;
		}
		break;
	case 'emptylibrary':
		tendFamily(user);
		break;
	case 'witchscounsel':
		tendFamily(user, true);
		break;
	case 'brokensanctuary':
		clearEntryHazards(battle, user, 'ability: Broken Sanctuary');
		break;
	}
}

function addPath(ability: AbilityDataTable[ID]) {
	const prior = { ...ability };
	ability.onStart = function (user) {
		prior.onStart?.call(this, user);
		display(user, history(user.side).count);
	};
	ability.onEnd = function (user) {
		prior.onEnd?.call(this, user);
		display(user, 0);
	};
	ability.onModifyMove = function (move: RevisionMove, user, target) {
		prior.onModifyMove?.call(this, move, user, target);
		if (move.category === 'Status' || move.ohko || move.flags.futuremove) return;
		move.revisions = history(user.side).count;
		if (move.revisions) move.accuracy = true;
		if (move.revisions >= 2) move.ignorePositiveDefensive = true;
		if (move.revisions === 3) {
			move.ignoreScreens = true;
			if (user.ability === 'hollowhero') move.ignoreAbility = true;
		}
		if (user.ability === 'hollowhero' && user.m.heroTurns && !move.avenging) {
			move.avenging = true;
			user.m.heroTurns--;
		}
	};
	ability.onBasePower = function (power, user, target, move: RevisionMove) {
		prior.onBasePower?.call(this, power, user, target, move);
		if (move.revisions === 3) return this.chainModify(1.3);
	};
	ability.onAfterEachBoost = function (boost, user, source, effect) {
		prior.onAfterEachBoost?.call(this, boost, user, source, effect);
		if (source && !user.isAlly(source) && Object.values(boost).some(n => n < 0)) revise(user);
	};
	ability.onAfterDamageApplied = function (damage, user, source, effect) {
		prior.onAfterDamageApplied?.call(this, damage, user, source, effect);
		if (!damage || !user.hp || !source || user.isAlly(source) || effect.effectType !== 'Move' ||
			effect.category === 'Status') return;
		const move = effect as RevisionMove;
		if (user.getMoveHitData(move).typeMod > 0 || move.savedCrit?.includes(user)) revise(user);
		if (user.ability === 'witchscounsel' && user.m.counselEntry !== user.m.ultraRivalryEntryToken &&
			protectsWarnedMove(user, source, effect)) {
			user.m.counselEntry = user.m.ultraRivalryEntryToken;
			revise(user);
			tendFamily(user);
		}
	};
	ability.onSourceAfterDamageApplied = function (damage, foe, user, move: RevisionMove) {
		prior.onSourceAfterDamageApplied?.call(this, damage, foe, user, move);
		if (!damage || !user.hp || user.isAlly(foe) || move.effectType !== 'Move' || move.category === 'Status') return;
		outcome(user, foe, move);
		if (move.avenging && !move.avenged) {
			move.avenged = true;
			for (const stat of ['atk', 'spa'] as const) {
				if (user.boosts[stat] >= 0) continue;
				user.boosts[stat] = 0;
				this.add('-setboost', user, stat, 0, '[from] ability: Hollow Hero');
			}
			this.heal(user.baseMaxhp / 8, user, user, this.effect);
		}
		if (user.ability === 'frozendevotion' && move.type === 'Ice' &&
			user.m.frostEntry !== user.m.ultraRivalryEntryToken) {
			user.m.frostEntry = user.m.ultraRivalryEntryToken;
			user.addVolatile('frostguard', user);
			const physical = foe.getStat('atk', false, true) >= foe.getStat('spa', false, true);
			if (foe.hp) this.boost(physical ? { atk: -1 } : { spa: -1 }, foe, user, this.effect);
		}
	};
}

export function installRevisions(a: AbilityDataTable) {
	a.endlesspursuit = {
		...a.sturdy, ...RevisionText.endlesspursuit, num: 34208, rating: 4,
		onDamage(damage, user, source, effect) {
			const saved = a.sturdy.onDamage!.call(this, damage, user, source, effect);
			if (saved !== undefined && source && !user.isAlly(source)) revise(user, 2);
			return saved;
		},
	};
	a.hollowhero = {
		...a.innerfocus, ...RevisionText.hollowhero, num: 34209, rating: 4,
		onModifyPriority(priority, user, target, move) {
			if (user.m.heroTurns && move.category !== 'Status') return priority + 1;
		},
	};
	a.frozendevotion = {
		...a.icebody, ...RevisionText.frozendevotion, num: 34210, rating: 4,
		onHeal(amount, user, source, effect) {
			if (!amount || !['icebody', 'frozendevotion'].includes(effect?.id) || !this.field.isWeather('hail') ||
				this.activeMove ||
				user.m.hailEntry === user.m.ultraRivalryEntryToken) return;
			user.m.hailEntry = user.m.ultraRivalryEntryToken;
			revise(user);
		},
	};
	a.emptylibrary = {
		...a.telepathy, ...RevisionText.emptylibrary, num: 34211, rating: 4,
		onTryHit(user, attacker, move) {
			if (user.isAlly(attacker)) {
				if (typeof a.telepathy.onTryHit === 'function') return a.telepathy.onTryHit.call(this, user, attacker, move);
				return;
			}
			if (move.category === 'Status' || !['Psychic', 'Ghost'].includes(move.type) ||
				user.m.libraryEntry === user.m.ultraRivalryEntryToken) return;
			user.m.libraryEntry = user.m.ultraRivalryEntryToken;
			this.add('-immune', user, '[from] ability: Empty Library');
			this.heal(user.baseMaxhp / 4, user, user, this.effect);
			revise(user);
			return null;
		},
	};
	a.alchemistsight.onTryHit = a.emptylibrary.onTryHit;
	a.alchemistsight.onModifySpe = a.emptylibrary.onModifySpe;
	a.brokensanctuary = {
		...a.battlearmor, ...RevisionText.brokensanctuary, num: 34212, rating: 4,
		onCriticalHit(user, source, move: RevisionMove) {
			(move.savedCrit ||= []).push(user);
			return false;
		},
		onSourceModifyDamage(damage, foe, user, move) {
			a.battlearmor.onSourceModifyDamage!.call(this, damage, foe, user, move);
			if (move.category === 'Physical' && user.hp * 2 < user.maxhp) return this.chainModify(0.8);
		},
	};
	a.witchscounsel = { ...a.forewarn, ...RevisionText.witchscounsel, num: 34213, rating: 4 };
	for (const id of Object.keys(paths)) addPath(a[id as ID]);
}
