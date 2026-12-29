import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';
import { protectsWarnedMove } from './warned-moves';
import { clearEntryHazards, entryHazards } from './dune-carver';

import { markHunt, role, showSmile } from './family-links';

export const rules = ' Hollow Paradise • 3 blocks drops and cuts damage 10%. At 5, +25% through screens and defense boosts. Active members heal ¼ and clear drops. Next enemy attack on a member costs +1 PP once.';
export const RevisionText = {
	endlesspursuit: {
		name: 'Endless Pursuit', shortDesc: 'Sturdy saves and successful counters earn 2 Revisions.',
		desc: 'Includes Misaligned Stars against repeated attacks. Sturdy saves and counters earn 2 Revisions. Counter returns 1.5× damage and Mirror Coat 2×. Perfect Outcome grants one extra survival per battle.' + rules,
	},
	hollowhero: {
		name: 'Hollow Hero', shortDesc: 'Inner Focus. Survive a KO once and hit back at +30%. Fallen Hollow Paradise allies give priority.',
		desc: 'Inner Focus. At neutral stages, take 10% less except vs Immutable. Endure once above 1 HP. After a hit, counter at +30% and clear attack drops for 1 Revision. Each fallen member gives one +1 priority counter. ' +
			'Hollow Paradise at 3 stops drops and cuts 10%. At 5, +25% through screens and defense boosts, boost best offense, heal 25%, clear drops and tax the next enemy hit 1 PP.',
	},
	frozendevotion: {
		name: 'Frozen Devotion', shortDesc: 'Ice Body. Your first Ice hit weakens the foe and shields you.',
		desc: 'Ice Body. First Ice hit per entry lowers the higher offense and guards the next hit by 25%. Revisions build once per turn from that hit or hail healing. Perfect Outcome sets 4-turn Aurora Veil.' + rules,
	},
	emptylibrary: {
		name: 'Empty Library', shortDesc: 'Telepathy. Absorb one Psychic or Ghost attack per entry for ¼ HP and 2 Revisions.',
		desc: 'Telepathy. Once per entry, absorb Psychic or Ghost for ¼ HP, 2 Revisions and a partner guard. First Psychic or Ghost hit heals your ally or solo user ⅛. Perfect Outcome sets Lucky Chant.' + rules,
	},
	brokensanctuary: {
		name: 'Broken Sanctuary', shortDesc: 'Battle Armor. Below half HP, take 20% less physical damage.',
		desc: 'Battle Armor. Below half HP, take 20% less physical damage. Hazards on entry or physical hits earn 1, blocked crits 2. Perfect Outcome clears hazards, sets Mist and guards each ally once for 25%.' + rules,
	},
	witchscounsel: {
		name: "Witch's Counsel", shortDesc: 'Forewarn. Survive the predicted move to heal the family by ⅛ HP.',
		desc: 'Forewarn. Reveal and survive the predicted move for 1 Revision each. Surviving heals members ⅛ once per entry. Perfect Outcome cures family status and sets Safeguard.' + rules,
	},
};
const paths: Record<string, string> = { tomeofavarice: 'tomeofavarice', alchemistsight: 'emptylibrary' };
for (const key of Object.keys(RevisionText)) paths[key] = key;
type History = {
	toll?: boolean, rewrite?: boolean, starlight?: boolean, warning?: ID,
	count: number, swapTurn?: number, tomeTurn?: number, pairTurn?: number,
};
type RevisionMove = ActiveMove & {
	heroEligible?: Pokemon[], heroSaves?: Pokemon[],
	rewriteGuard?: Pokemon, lastWish?: boolean, revisions?: number, perfect?: boolean, fulfilled?: boolean,
	avenging?: boolean, avenged?: boolean, heroAnswer?: boolean, savedCrit?: Pokemon[],
};
function history(side: Side) {
	const team = side as Side & { revisions?: History };
	team.revisions ||= { count: 0 };
	return team.revisions;
}
function path(p: Pokemon) {
	if (paths[p.ability] && !(p.isActive && p.ignoringAbility())) return paths[p.ability];
	// A passive path remains active even when the selected ability is suppressed.
	return p.getPassives().includes('emptylibrary') ? 'emptylibrary' : undefined;
}
function pathAbility(p: Pokemon) {
	return path(p) === 'emptylibrary' && !paths[p.ability] ? p.battle.dex.abilities.get('emptylibrary') : p.getAbility();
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
badge('revisiontoll', 'Revision Toll');
badge('heroanswer', 'Hero Answer');
badge('heropriority', 'Hero Priority');
badge('paradiseguard', 'Paradise Guard');
RevisionConditions.paradiseguard.onSourceModifyDamage = function (damage, source, target, move) {
	if (source.isAlly(target) || !path(target)) return;
	if (this.effectState.attack && this.effectState.attack !== move) return;
	this.effectState.attack = move;
	if (!guardWarning(target, move) && !target.volatiles.sanctuaryguard) return this.chainModify(0.8);
};
RevisionConditions.paradiseguard.onAnyAfterAttackResolved = function (user, target, move) {
	if (move && move === this.effectState.attack) this.effectState.target.removeVolatile('paradiseguard');
};
badge('frostguard', 'Frost Guard');
RevisionConditions.frostguard.onSourceModifyDamage = function (damage, source, target, move) {
	if (source.isAlly(target) || !target.hasAbility('frozendevotion')) return;
	if (this.effectState.attack && this.effectState.attack !== move) return;
	this.effectState.attack = move;
	if (!target.volatiles.sanctuaryguard) return this.chainModify(0.75);
};
RevisionConditions.frostguard.onAnyAfterAttackResolved = function (user, target, move) {
	if (move && move === this.effectState.attack) this.effectState.target.removeVolatile('frostguard');
};

badge('sanctuaryguard', 'Sanctuary Guard');
Object.assign(RevisionConditions.sanctuaryguard, { duration: 2, onResidualOrder: 25 });
RevisionConditions.sanctuaryguard.onSourceModifyDamage = function (damage, source, target, move) {
	if (source.isAlly(target) || move.category === 'Status') return;
	if (this.effectState.attack && this.effectState.attack !== move) return;
	this.effectState.attack = move;
	return this.chainModify(0.75);
};
RevisionConditions.sanctuaryguard.onAnyAfterAttackResolved = function (user, target, move) {
	if (move && move === this.effectState.attack) this.effectState.target.removeVolatile('sanctuaryguard');
};

function showHero(p: Pokemon, leaving = false) {
	const priority = !leaving && p.ability === 'hollowhero' && p.m.heroTurns;
	if (priority && !p.volatiles.heropriority) p.addVolatile('heropriority', p);
	if (!priority && p.volatiles.heropriority) p.removeVolatile('heropriority');
	if (leaving && p.volatiles.heroanswer) p.removeVolatile('heroanswer');
}
function display(p: Pokemon, count: number, leaving = false) {
	showHero(p, leaving);
	if (!leaving && history(p.side).toll && path(p)) {
		if (!p.volatiles.revisiontoll) p.addVolatile('revisiontoll', p);
	} else if (p.volatiles.revisiontoll) {
		p.removeVolatile('revisiontoll');
	}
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

// Evaluate once after redirection and ordinary Pressure, even for a spread attack.
export function spendRevisionToll(source: Pokemon, targets: Pokemon[], move: ActiveMove) {
	if (move.category === 'Status' || move.id === 'struggle') return false;
	const target = targets.find(p =>
		!source.isAlly(p) && p.hp && (p.side as Side & { revisions?: History }).revisions?.toll && path(p)
	);
	if (!target) return false;
	const bank = history(target.side);
	bank.toll = false;
	for (const p of target.side.active) {
		if (p?.volatiles.revisiontoll) p.removeVolatile('revisiontoll');
	}
	source.battle.add('-message', 'Perfect Outcome made ' + move.name + ' cost 1 extra PP!');
	return true;
}

function restore(p: Pokemon, user: Pokemon, fraction: number) {
	const amount = Math.floor(p.baseMaxhp / fraction);
	if (p.isActive) user.battle.heal(amount, p, user, pathAbility(user));
	else p.heal(amount, user, pathAbility(user));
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
	if (!p.hp || !path(p)) return;
	const credited = p.m.revisionTurn === p.battle.turn ? p.m.revisionCredit || 0 : 0;
	if (history(p.side).count >= 5 || amount <= credited) return;
	p.m.revisionTurn = p.battle.turn;
	p.m.revisionCredit = amount;
	earn(p, amount - credited);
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
	if (p.hp && path(p) === 'brokensanctuary' && entryHazards.some(id => p.side.sideConditions[id])) earn(p, 1);
	if (!outgoing || !p.hp || !path(p) || path(p) === outgoing) return;
	const bank = history(p.side);
	if (bank.swapTurn === p.battle.turn) return;
	bank.swapTurn = p.battle.turn;
	if (p.battle.field.isTerrain('starlightarenaterrain')) {
		const stat = (Object.keys(p.boosts) as BoostID[]).find(k => p.boosts[k] < 0);
		if (stat) {
			p.boosts[stat]++;
			p.battle.add('-setboost', p, stat, p.boosts[stat], '[from] ability: ' + pathAbility(p).name);
		}
	}
	earn(p, 1);
}

export function failedAttempt(user: Pokemon, move: ActiveMove, target: Pokemon) {
	if (move.category !== 'Status' && !user.isAlly(target)) revise(user);
}

export function revisionFaint(fallen: Pokemon) {
	if (!path(fallen)) return;
	for (const p of fallen.side.pokemon) {
		if (p !== fallen && p.hp && p.ability === 'hollowhero') p.m.heroTurns = (p.m.heroTurns || 0) + 1;
	}
	setCount(fallen.side, history(fallen.side).count + 1);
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
	history(user.side).toll = true;
	setCount(user.side, rewrite ? 3 : 2);
	if (rewrite) {
		history(user.side).rewrite = true;
		clearDrops(user);
		battle.add('-message', 'The laws of this world have been rewritten! Three Revisions remain.');
	}
	battle.add('-activate', user, 'Perfect Outcome');
	for (const member of family(user)) {
		if (!member.isActive) continue;
		clearDrops(member);
		restore(member, user, 4);
	}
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
		user.side.addSideCondition('luckychant', user, pathAbility(user));
		break;
	case 'witchscounsel':
		user.side.addSideCondition('safeguard', user, user.getAbility());
		for (const p of family(user)) if (p.status) p.cureStatus();
		break;
	case 'brokensanctuary':
		clearEntryHazards(battle, user, 'ability: Broken Sanctuary');
		user.side.addSideCondition('mist', user, user.getAbility());
		for (const ally of user.alliesAndSelf()) {
			if (ally.hp) ally.addVolatile('sanctuaryguard', user, user.getAbility());
		}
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
		display(user, 0, true);
	};
	ability.onModifyMove = function (move: RevisionMove, user, target) {
		prior.onModifyMove?.call(this, move, user, target);
		if (move.category === 'Status' || move.ohko || move.flags.futuremove) return;
		move.revisions = history(user.side).count;
		if (move.revisions >= 5 ||
			(move.revisions === 4 && user.species.id === 'sableyemega' && move.name === 'Greed Gospel')) {
			move.perfect = move.ignoreScreens = move.ignorePositiveDefensive = true;
		}
		if (move.heroPriority && user.m.heroTurns && !move.avenging) {
			move.avenging = true;
			user.m.heroTurns--;
			showHero(user);
		}
		if (user.ability === 'hollowhero' && (user.volatiles.heroanswer || move.avenging)) {
			move.heroAnswer = true;
			move.ignoreNegativeOffensive = true;
		}
	};
	ability.onBasePower = function (power, user, target, move: RevisionMove) {
		prior.onBasePower?.call(this, power, user, target, move);
		if (move.heroAnswer && !user.isAlly(target)) this.chainModify(1.3);
		if (move.perfect) return this.chainModify(1.25);
	};
	ability.onSourceModifyDamage = function (damage, source, holder, move) {
		const result = prior.onSourceModifyDamage?.call(this, damage, source, holder, move);
		if (source && !source.isAlly(holder)) {
			if (guardWarning(holder, move)) {
				if (!holder.volatiles.frostguard && !holder.volatiles.sanctuaryguard) {
					const sanctuary = holder.ability === 'brokensanctuary' && move.category === 'Physical' &&
						holder.hp * 2 < holder.maxhp;
					this.chainModify(sanctuary ? 0.75 / 0.8 : 0.75);
				}
			} else if (history(holder.side).count >= 3) {
				this.chainModify(0.9);
			}
		}
		return result;
	};
	ability.onTryBoost = function (boost, holder, source, effect) {
		prior.onTryBoost?.call(this, boost, holder, source, effect);
		if (!source || holder.isAlly(source) || history(holder.side).count < 3) return;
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
		if (user.ability === 'hollowhero' && !user.volatiles.heroanswer) user.addVolatile('heroanswer', user);
		const move = effect as RevisionMove;
		const sanctuary = user.ability === 'brokensanctuary';
		const weakness = user.getMoveHitData(move).typeMod > 0;
		const blockedCrit = sanctuary && move.savedCrit?.includes(user);
		if (weakness || blockedCrit || move.lastWish || (sanctuary && move.category === 'Physical')) {
			const bank = history(user.side);
			const star = weakness && !bank.starlight && bank.count < 5 &&
				(user.m.revisionTurn !== this.turn || user.m.revisionCredit < 2) && this.field.isTerrain('starlightarenaterrain');
			if (star) bank.starlight = true;
			revise(user, star || blockedCrit ? 2 : 1);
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
			// Perfect Outcome replaces the first-hit heal with active family recovery.
			if (!move.perfect) {
				const ally = user.allies().find(p => p.hp);
				restore(ally || user, user, 8);
			}
		}
		if (kind === 'hollowhero' && move.heroAnswer && !move.avenged) {
			if (user.volatiles.heroanswer) user.removeVolatile('heroanswer');
			revise(user);
			move.avenged = true;
			for (const stat of ['atk', 'spa'] as const) {
				if (user.boosts[stat] >= 0) continue;
				user.boosts[stat] = 0;
				this.add('-setboost', user, stat, 0, '[from] ability: Hollow Hero');
			}
		}
		outcome(user, foe, move);
		partnerPlan(user, foe);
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
		onSourceModifyDamage(damage, source, holder) {
			if (source && !holder.isAlly(source) && !source.hasAbilityOrPassive('immutable') && holder.hasNeutralStages()) {
				this.chainModify(0.9);
			}
		},
		onDamagePriority: -35,
		onDamage(damage, user, source, effect) {
			if (!source || source.isAlly(user) || effect?.effectType !== 'Move' || effect.category === 'Status') return;
			const move = effect as RevisionMove;
			if (damage < user.hp) {
				// A nonlethal first hit can leave exactly 1 HP before the next hit lands.
				if (damage && user.hp - damage === 1) (move.heroEligible ||= []).push(user);
				return;
			}
			// Endure the rest of this attack only. A second foe can still finish the holder.
			if (move.heroSaves?.includes(user)) return user.hp - 1;
			if (user.m.heroSaved || (user.hp <= 1 && !move.heroEligible?.includes(user))) return;
			user.m.heroSaved = true;
			(move.heroSaves ||= []).push(user);
			this.add('-activate', user, 'ability: Hollow Hero');
			this.add('-message', user.name + ' refused to fall!');
			return user.hp - 1;
		},
		onModifyPriority(priority, user, target, move) {
			if (!user.m.heroTurns || move.category === 'Status' || move.ohko || move.flags.futuremove) return;
			// Only spend a charge if this attack received priority. Called moves do not qualify.
			move.heroPriority = true;
			return priority + 1;
		},
	};
	a.frozendevotion = {
		...a.icebody, ...RevisionText.frozendevotion, num: 34210, rating: 4,
		onHeal(amount, user, source, effect) {
			if (!amount || !['icebody', 'frozendevotion'].includes(effect?.id) || !this.field.isWeather('hail') ||
				this.activeMove) return;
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
		p.m.revisionCredit = 2;
		setCount(p.side, 0);
		this.add('-activate', p, 'ability: Tome of Avarice');
		const hp = Math.max(1, Math.floor(p.maxhp / 4));
		if (p.hp < hp) this.heal(hp - p.hp, p, p, this.effect);
		return Math.max(0, p.hp - hp);
	};
	for (const id of Object.keys(paths)) addPath(a[id as ID]);
}
