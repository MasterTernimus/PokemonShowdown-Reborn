import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';
import { protectsWarnedMove } from './warned-moves';
import { clearEntryHazards } from './dune-carver';

import { markHunt, role, showSmile } from './family-links';

export const rules = ' Hollow Paradise shares 5 Revisions. Gain one per holder per turn from a failed attack, surviving a weakness hit, a foe lowering your stats or a path trigger. Switching paths after combat adds one per turn. Losing a member adds two. In doubles, two different paths hitting the same foe add one per turn and cut the next attack against each by 20%. ' +
	'1: Attacks never miss. 2: Take 10% less attack damage. 3: Ignore defensive boosts. 4: Foes cannot lower your stats. ' +
	'5: Perfect Outcome gives your next damaging hit 25% more power, bypasses abilities and screens, and heals you by 1/8 HP. Keep two Revisions. In New World the first payoff clears drops and keeps three. ' +
	'In Starlight Arena, switching paths after combat clears one negative stage and the first weakness hit grants an extra Revision.';
export const RevisionText = {
	endlesspursuit: {
		name: 'Endless Pursuit', shortDesc: 'Sturdy earns 2 Revisions. Counter and Mirror Coat return either category.',
		desc: 'Sturdy saves grant two Revisions. Counter becomes Return to Zero, returning 1.5× the last foe’s total damage this turn. Mirror Coat returns twice the last hit. A successful counter earns two. Perfect Outcome lets you survive one lethal attack per battle.' + rules,
	},
	hollowhero: {
		name: 'Hollow Hero', shortDesc: 'Inner Focus. Each fallen ally gives one priority attack that clears your offensive drops.',
		desc: 'Inner Focus. Each fallen ally banks +1 priority for one attack. On hit, clear negative Attack and Sp. Atk stages and recover 1/8 HP. Avenging earns one Revision. Perfect Outcome clears drops and raises the higher offense.' + rules,
	},
	frozendevotion: {
		name: 'Frozen Devotion', shortDesc: 'Ice Body. First Ice hit lowers higher offense and shields you. Perfect Outcome sets Veil.',
		desc: 'Ice Body. Once per entry an Ice hit lowers the foe’s higher offense and cuts the next incoming attack by 25%. First Ice hit and first Ice Body heal in hail can earn a Revision. Perfect Outcome sets Aurora Veil for four turns.' + rules,
	},
	emptylibrary: {
		name: 'Empty Library', shortDesc: 'Telepathy. Absorb Psychic or Ghost once per entry. Hitting with either type helps a teammate.',
		desc: 'Telepathy. Once per entry, absorb an opposing Psychic or Ghost attack for 1/4 HP and two Revisions. In doubles, a partner on another Hollow Paradise path also takes 20% less from the next attack. First Psychic or Ghost hit each entry gains one and heals the most injured family teammate by 1/8. Perfect Outcome heals each other family member by 1/8 HP instead of just the weakest. New World records the absorbed move to weaken the next hit by 25%.' + rules,
	},
	brokensanctuary: {
		name: 'Broken Sanctuary', shortDesc: 'Battle Armor. Below half HP, take 20% less physical damage. Perfect Outcome clears hazards.',
		desc: 'Battle Armor. Blocking a crit or crossing below half earns a Revision. Below half HP take another 20% less physical damage. Perfect Outcome clears hazards and sets Safeguard.' + rules,
	},
	witchscounsel: {
		name: "Witch's Counsel", shortDesc: 'Forewarn. Survive the predicted move to earn a Revision and heal the family by 1/8.',
		desc: 'Forewarn. Revealing a move earns one Revision. Surviving it once per entry earns another and heals the family by 1/8 HP. New World weakens the next predicted hit by 25%. Perfect Outcome cures family status and clears active allies’ drops.' + rules,
	},
};
const paths: Record<string, string> = { tomeofavarice: 'tomeofavarice', alchemistsight: 'emptylibrary' };
for (const key of Object.keys(RevisionText)) paths[key] = key;
type History = {
	rewrite?: boolean, starlight?: boolean, warning?: ID,
	count: number, swapTurn?: number, tomeTurn?: number, pairTurn?: number,
};
type RevisionMove = ActiveMove & {
	rewriteGuard?: Pokemon, lastWish?: boolean, revisions?: number, perfect?: boolean, fulfilled?: boolean,
	avenging?: boolean, avenged?: boolean, savedCrit?: Pokemon[],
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
const stages = ['', 'revisionone', 'revisiontwo', 'revisionthree', 'revisionfour', 'perfectoutcome'];
badge('revisionone', 'Revision One');
badge('revisiontwo', 'Revision Two');
badge('revisionthree', 'Revision Three');
badge('revisionfour', 'Revision Four');
badge('perfectoutcome', 'Perfect Outcome');
badge('paradiseguard', 'Paradise Guard');
RevisionConditions.paradiseguard.onSourceModifyDamage = function (damage, source, target, move) {
	if (source.isAlly(target) || !path(target)) return;
	if (this.effectState.attack && this.effectState.attack !== move) return;
	this.effectState.attack = move;
	if (!guardWarning(target, move)) return this.chainModify(0.8);
};
RevisionConditions.paradiseguard.onAnyAfterAttackResolved = function (user, target, move) {
	if (move && move === this.effectState.attack) this.effectState.target.removeVolatile('paradiseguard');
};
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
	const count = history(side).count = Math.max(0, Math.min(5, n));
	for (const p of side.active) {
		if (p?.hp && path(p)) display(p, count);
	}
}

function restore(p: Pokemon, user: Pokemon, fraction: number) {
	const amount = Math.floor(p.baseMaxhp / fraction);
	if (p.isActive) user.battle.heal(amount, p, user, user.getAbility());
	else p.heal(amount, user, user.getAbility());
}
function earn(p: Pokemon, amount: number) {
	const bank = history(p.side);
	if (bank.count >= 5) return;
	setCount(p.side, bank.count + amount);
	if (bank.tomeTurn === p.battle.turn) return;
	const keeper = p.side.pokemon.find(q =>
		q !== p && q.hp && path(q) === 'tomeofavarice' && q.species.id === 'sableyemega');
	if (keeper) {
		bank.tomeTurn = p.battle.turn;
		restore(keeper, p, 16);
	}
}
export function revise(p: Pokemon, amount = 1) {
	if (!p.hp || !paths[p.ability] || !path(p)) return;
	if (history(p.side).count >= 5 || p.m.revisionTurn === p.battle.turn) return;
	p.m.revisionTurn = p.battle.turn;
	earn(p, amount);
}
export function interruptRevisions(side: Side) {
	if (history(side).count) setCount(side, history(side).count - 1);
}
export function outgoingPath(user: Pokemon) {
	if (user.hp && (user.activeMoveActions || user.m.revisionCombat)) return path(user);
}
export function revisionSwitch(p: Pokemon) {
	const outgoing = p.m.outgoingPath;
	delete p.m.outgoingPath;
	if (!outgoing || !p.hp || !path(p) || path(p) === outgoing) return;
	const bank = history(p.side);
	if (bank.swapTurn === p.battle.turn) return;
	bank.swapTurn = p.battle.turn;
	if (p.battle.field.isTerrain('starlightarenaterrain')) {
		const stat = (Object.keys(p.boosts) as BoostID[]).find(k => p.boosts[k] < 0);
		if (stat) {
			p.boosts[stat]++;
			p.battle.add('-setboost', p, stat, p.boosts[stat], '[from] ability: ' + p.getAbility().name);
		}
	}
	earn(p, 1);
}

export function failedAttempt(user: Pokemon, move: ActiveMove, target: Pokemon) {
	if (paths[user.ability] && move.category !== 'Status' && !user.isAlly(target)) revise(user);
}

export function revisionFaint(fallen: Pokemon) {
	for (const p of fallen.side.pokemon) {
		if (p !== fallen && p.hp && p.ability === 'hollowhero') p.m.heroTurns = (p.m.heroTurns || 0) + 1;
	}
	if (path(fallen)) setCount(fallen.side, history(fallen.side).count + 2);
}

function family(user: Pokemon) {
	return user.side.pokemon.filter(p => p.hp && path(p));
}
function recordWarning(p: Pokemon, id?: ID) {
	if (!id || !p.battle.field.isTerrain('newworldterrain')) return;
	history(p.side).warning = id;
	p.battle.add('-message', 'Hollow Paradise recorded ' + p.battle.dex.moves.get(id).name + ' for the next hit!');
}
function guardWarning(p: Pokemon, move: RevisionMove) {
	const bank = history(p.side);
	if (!move || move.category === 'Status' || !p.battle.field.isTerrain('newworldterrain')) return false;
	if (move.rewriteGuard === p) return true;
	if (bank.warning !== move.id || !move.id) return false;
	delete bank.warning;
	move.rewriteGuard = p;
	p.battle.add('-message', 'Hollow Paradise weakened the recorded attack!');
	return true;
}
function clearDrops(p: Pokemon) {
	if (!Object.values(p.boosts).some(n => n < 0)) return;
	for (const stat of Object.keys(p.boosts) as BoostID[]) if (p.boosts[stat] < 0) p.boosts[stat] = 0;
	p.battle.add('-clearnegativeboost', p);
}
function partnerPlan(user: Pokemon, foe: Pokemon) {
	const bank = history(user.side);
	if (user.battle.gameType !== 'doubles' || bank.pairTurn === user.battle.turn) return;
	const ally = user.allies().find(p => p.hp && path(p) && path(p) !== path(user) &&
		p.m.revisionAttackTurn === user.battle.turn && p.m.revisionTargets?.includes(foe));
	if (user.m.revisionAttackTurn !== user.battle.turn) user.m.revisionTargets = [];
	user.m.revisionAttackTurn = user.battle.turn;
	if (!user.m.revisionTargets.includes(foe)) user.m.revisionTargets.push(foe);
	if (!ally) return;
	bank.pairTurn = user.battle.turn;
	earn(user, 1);
	for (const p of [user, ally]) p.addVolatile('paradiseguard', user);
	user.battle.add('-message', 'Hollow Paradise! Both partners take 20% less from their next attack.');
}

function outcome(user: Pokemon, target: Pokemon, move: RevisionMove) {
	if (!move.perfect || move.fulfilled) return;
	move.fulfilled = true;
	const battle = user.battle;
	const rewrite = battle.field.isTerrain('newworldterrain') && !history(user.side).rewrite;
	setCount(user.side, rewrite ? 3 : 2);
	if (rewrite) {
		history(user.side).rewrite = true;
		clearDrops(user);
		battle.add('-message', 'The laws of this world have been rewritten! Three Revisions remain.');
	}
	battle.add('-activate', user, 'Perfect Outcome');
	restore(user, user, 8);
	const fire = target.side.sideConditions.greatfire;
	if (fire && --fire.remaining <= 0) target.side.removeSideCondition('greatfire');
	else if (fire?.shared) showSmile(target.side);
	if (target.hp && role(target)) markHunt(target, user);
	switch (path(user)) {
	case 'tomeofavarice': {
		const positive: SparseBoostsTable = {};
		for (const key of Object.keys(target.boosts) as BoostID[]) {
			if (target.boosts[key] > 0) positive[key] = target.boosts[key];
		}
		if (Object.keys(positive).length) {
			target.setBoost(Object.fromEntries(Object.keys(positive).map(k => [k, 0])));
			battle.add('-clearpositiveboost', target, user, '[from] ability: Tome of Avarice');
			battle.boost(positive, user, user, user.getAbility());
		}
		break;
	}
	case 'endlesspursuit':
		if (!user.m.pursuitSaved) user.m.pursuitReady = true;
		break;
	case 'hollowhero':
		clearDrops(user);
		battle.boost(user.getStat('atk') >= user.getStat('spa') ? { atk: 1 } : { spa: 1 }, user, user, user.getAbility());
		break;
	case 'frozendevotion':
		if (user.side.addSideCondition('auroraveil', user)) user.side.sideConditions.auroraveil.duration = 4;
		break;
	case 'emptylibrary':
		for (const p of family(user)) if (p !== user) restore(p, user, 8);
		break;
	case 'witchscounsel':
		for (const p of family(user)) if (p.status) p.cureStatus();
		for (const ally of user.alliesAndSelf()) clearDrops(ally);
		break;
	case 'brokensanctuary':
		clearEntryHazards(battle, user, 'ability: Broken Sanctuary');
		user.side.addSideCondition('safeguard', user);
		break;
	}
}

function addPath(ability: AbilityDataTable[ID]) {
	const prior = { ...ability };
	ability.onStart = function (user) {
		prior.onStart?.call(this, user);
		if (user.ability === 'witchscounsel' && user.volatiles.warnedmoves) {
			recordWarning(user, user.volatiles.warnedmoves.forewarn);
			revise(user);
		}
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
		if (move.revisions >= 3) move.ignorePositiveDefensive = true;
		if (move.revisions >= 5 ||
			(move.revisions === 4 && user.species.id === 'sableyemega' && move.name === 'Greed Gospel')) {
			move.perfect = move.ignoreScreens = move.ignoreAbility = true;
		}
		if (user.ability === 'hollowhero' && user.m.heroTurns && !move.avenging) {
			move.avenging = true;
			user.m.heroTurns--;
		}
	};
	ability.onBasePower = function (power, user, target, move: RevisionMove) {
		prior.onBasePower?.call(this, power, user, target, move);
		if (move.perfect) return this.chainModify(1.25);
	};
	ability.onSourceModifyDamage = function (damage, source, holder, move) {
		const result = prior.onSourceModifyDamage?.call(this, damage, source, holder, move);
		if (source && !source.isAlly(holder)) {
			if (guardWarning(holder, move)) {
				if (!holder.volatiles.frostguard) {
					const sanctuary = holder.ability === 'brokensanctuary' && move.category === 'Physical' &&
						holder.hp * 2 < holder.maxhp;
					this.chainModify(sanctuary ? 0.75 / 0.8 : 0.75);
				}
			} else if (history(holder.side).count >= 2) {
				this.chainModify(0.9);
			}
		}
		return result;
	};
	ability.onTryBoost = function (boost, holder, source, effect) {
		prior.onTryBoost?.call(this, boost, holder, source, effect);
		if (!source || holder.isAlly(source) || history(holder.side).count < 4) return;
		let blocked = false;
		for (const stat of Object.keys(boost) as BoostID[]) {
			if (boost[stat]! >= 0) continue;
			delete boost[stat];
			blocked = true;
		}
		if (blocked) this.add('-message', 'Hollow Paradise prevented the stat drop!');
	};
	ability.onAfterEachBoost = function (boost, user, source, effect) {
		prior.onAfterEachBoost?.call(this, boost, user, source, effect);
		if (source && !user.isAlly(source) && Object.values(boost).some(n => n < 0)) revise(user);
	};
	ability.onAfterDamageApplied = function (damage, user, source, effect) {
		prior.onAfterDamageApplied?.call(this, damage, user, source, effect);
		if (!damage || !user.hp || !source || user.isAlly(source) || effect.effectType !== 'Move' ||
			effect.category === 'Status') return;
		user.m.revisionCombat = true;
		const move = effect as RevisionMove;
		if (user.ability === 'brokensanctuary' && user.hp * 2 < user.maxhp &&
			(user.hp + damage) * 2 >= user.maxhp) revise(user);
		if (move.lastWish) revise(user);
		if (user.getMoveHitData(move).typeMod > 0 || move.savedCrit?.includes(user)) {
			const bank = history(user.side);
			const star = user.getMoveHitData(move).typeMod > 0 && !bank.starlight && bank.count < 5 &&
				user.m.revisionTurn !== this.turn && this.field.isTerrain('starlightarenaterrain');
			if (star) bank.starlight = true;
			revise(user, star ? 2 : 1);
		}
		if (user.ability === 'witchscounsel' && user.m.counselEntry !== user.m.ultraRivalryEntryToken &&
			protectsWarnedMove(user, source, effect)) {
			user.m.counselEntry = user.m.ultraRivalryEntryToken;
			revise(user);
			for (const p of family(user)) restore(p, user, 8);
		}
	};
	ability.onSourceAfterDamageApplied = function (damage, foe, user, move: RevisionMove) {
		prior.onSourceAfterDamageApplied?.call(this, damage, foe, user, move);
		if (!damage || !user.hp || user.isAlly(foe) || move.effectType !== 'Move' || move.category === 'Status') return;
		user.m.revisionCombat = true;
		const kind = path(user);
		if (kind === 'endlesspursuit' && ['counter', 'mirrorcoat', 'returntozero'].includes(move.id)) revise(user, 2);
		if (kind === 'emptylibrary' && ['Psychic', 'Ghost'].includes(move.type) &&
			user.m.libraryRead !== user.m.ultraRivalryEntryToken) {
			user.m.libraryRead = user.m.ultraRivalryEntryToken;
			revise(user);
			// A Perfect Outcome already heals every other member once, including this teammate.
			if (!move.perfect) {
				const ally = family(user).filter(p => p !== user && p.hp < p.maxhp)
					.sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0];
				if (ally) restore(ally, user, 8);
			}
		}
		if (move.avenging) revise(user);
		outcome(user, foe, move);
		partnerPlan(user, foe);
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
			if (!move.perfect) revise(user);
			user.addVolatile('frostguard', user);
			const physical = foe.getStat('atk', false, true) >= foe.getStat('spa', false, true);
			if (foe.hp) this.boost(physical ? { atk: -1 } : { spa: -1 }, foe, user, this.effect);
		}
	};
}

export function installRevisions(a: AbilityDataTable) {
	a.endlesspursuit = {
		...a.sturdy, ...a.misalignedstars, ...RevisionText.endlesspursuit, num: 34208, rating: 4,
		onDamage(damage, user, source, effect) {
			const reduced = a.misalignedstars.onDamage!.call(this, damage, user, source, effect);
			if (typeof reduced === 'number') damage = reduced;
			const saved = a.sturdy.onDamage!.call(this, damage, user, source, effect);
			if (saved !== undefined && source && !user.isAlly(source)) revise(user, 2);
			if (saved === undefined && user.m.pursuitReady && effect.effectType === 'Move' && damage >= user.hp) {
				user.m.pursuitSaved = true;
				delete user.m.pursuitReady;
				this.add('-activate', user, 'ability: Endless Pursuit');
				return user.hp - 1;
			}
			return saved ?? reduced;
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
			recordWarning(user, move.id);
			this.heal(user.baseMaxhp / 4, user, user, this.effect);
			revise(user, 2);
			if (this.gameType === 'doubles') {
				const ally = user.allies().find(p => p.hp && path(p) && path(p) !== 'emptylibrary');
				if (ally && !ally.volatiles.paradiseguard && ally.addVolatile('paradiseguard', user)) {
					this.add('-message', 'Empty Library protected ' + ally.name + ' from 20% of the next attack!');
				}
			}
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
	const damage = a.tomeofavarice.onDamage;
	a.tomeofavarice.onDamage = function (amount, p, source, effect) {
		const adjusted = damage?.call(this, amount, p, source, effect);
		if (adjusted !== undefined) return adjusted;
		if (p.species.id !== 'sableyemega' || p.m.greedSaved || history(p.side).count !== 5 ||
			amount < p.hp || effect?.effectType !== 'Move') return;
		p.m.greedSaved = true;
		p.m.revisionTurn = this.turn;
		setCount(p.side, 0);
		this.add('-activate', p, 'ability: Tome of Avarice');
		const hp = Math.max(1, Math.floor(p.maxhp / 4));
		if (p.hp < hp) this.heal(hp - p.hp, p, p, this.effect);
		return Math.max(0, p.hp - hp);
	};
	for (const id of Object.keys(paths)) addPath(a[id as ID]);
}
