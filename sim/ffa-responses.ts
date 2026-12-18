import type { SecondaryEffect } from './dex-moves';

export function turnaboutTarget(user: Pokemon, target: Pokemon, move: ActiveMove) {
	return ['normal', 'any', 'adjacentFoe', 'scripted'].includes(move.target) &&
		user.volatiles.turnaboutfoes?.foes.includes(target) &&
		!user.volatiles.turnaboutused && user.hasAbilityOrPassive('turnabout');
}

export function turnaboutScreen(user: Pokemon, target: Pokemon, move: ActiveMove) {
	if (!turnaboutTarget(user, target, move)) return false;
	target.getMoveHitData(move).turnaboutScreen = true;
	return true;
}

function underCrossfire(user: Pokemon) {
	const foes: Pokemon[] = user.volatiles.turnaboutfoes?.foes || [];
	return user.battle.crossfireActive && foes.some(foe => foe.side !== foes[0].side);
}

export function recordResponseHit(target: Pokemon, source: Pokemon, move: ActiveMove, damage: number) {
	const battle = target.battle;
	const lastMove = source.lastMove;
	if (lastMove && source.moveThisTurn && lastMove.id === move.id) {
		const hits = source.lastMoveDamage ||= { turn: battle.turn, targets: [] };
		if (!hits.targets.includes(target)) hits.targets.push(target);
	}
	const hit = target.getMoveHitData(move);
	const guard = target.volatiles.rearguard;
	if (guard && target.hasAbility('rearguard') && !guard.spent) {
		guard.spent = true;
		hit.rearGuardFirst = true;
	}
	if (target.hp && target.hasAbilityOrPassive('turnabout') && !target.moveThisTurn && !target.volatiles.turnaboutused) {
		target.addVolatile('turnaboutfoes');
		if (target.volatiles.turnaboutfoes) {
			const foes: Pokemon[] = target.volatiles.turnaboutfoes.foes ||= [];
			if (!foes.includes(source)) foes.push(source);
		}
	}
	if (turnaboutTarget(source, target, move)) {
		if (underCrossfire(source) || hit.turnaboutScreen) move.turnaboutFoe = target;
	}
	const count = target.volatiles.crossfirecount;
	if (battle.crossfireActive && count) {
		const attackers: Pokemon[] = count.attackers ||= [];
		if (attackers.includes(source)) attackers.splice(attackers.indexOf(source), 1);
		attackers.push(source);
		hit.responseDamage = (hit.responseDamage || 0) + damage;
		if (hit.responseDamage >= (count.hardestDamage || 0)) {
			count.hardestDamage = hit.responseDamage;
			count.hardestSlot = source.getSlot();
		}
	}
	const state = target.volatiles.bide;
	if (!state?.chosenFoe) return;
	if (state.chosenFoe === source) state.chosenDamage += damage;
	const attackers: SideID[] = state.attackers;
	if (!attackers.includes(source.side.id)) attackers.push(source.side.id);
	if (battle.crossfireActive && state.chosenDamage && attackers.length >= 2 && !move.bideReleases?.includes(target)) {
		(move.bideReleases ||= []).push(target);
	}
}

export function releaseBide(user: Pokemon) {
	const battle = user.battle;
	const { chosenFoe: foe, chosenDamage: damage } = user.volatiles.bide;
	user.removeVolatile('bide');
	if (!foe?.hp || !foe.isActive || !damage) {
		battle.add('-fail', user);
		return;
	}
	const release = battle.dex.getActiveMove('bide');
	Object.assign(release, {
		damage: damage * 2, target: 'normal', volatileStatus: undefined, beforeMoveCallback: undefined,
	});
	battle.add('-activate', user, 'move: Bide', '[of] ' + foe);
	battle.actions.tryMoveHit(foe, user, release);
}

export function finishResponseMove(source: Pokemon, move: ActiveMove) {
	const foe = move.turnaboutFoe;
	if (foe && source.hp && source.hasAbilityOrPassive('turnabout') && !source.volatiles.turnaboutused) {
		source.addVolatile('turnaboutused');
		source.battle.add('-activate', source, 'ability: Turnabout');
		if (foe.hp && underCrossfire(source)) {
			const stat = foe.getStat('atk') >= foe.getStat('spa') ? 'atk' : 'spa';
			source.battle.boost({ [stat]: -1 }, foe, source, source.battle.dex.abilities.get('turnabout'));
		}
	}
	for (const defender of move.bideReleases || []) {
		if (!defender.hp || !defender.isActive || !defender.volatiles.bide?.chosenDamage) continue;
		// An already queued storage action must not start another Bide after the early release.
		const queued = source.battle.queue.willMove(defender);
		if (queued?.move.id === 'bide') source.battle.queue.cancelMove(defender);
		releaseBide(defender);
	}
	delete move.turnaboutFoe;
	delete move.bideReleases;
}

/** Called after the secondary chance rolls, so a failed roll cannot spend Crafty Shield. */
export function shieldSecondary(
	target: Pokemon, source: Pokemon, move: ActiveMove, secondary: SecondaryEffect,
): SecondaryEffect | null {
	if (target.battle.gen !== 9 || target.isAlly(source) || move.category === 'Status') return secondary;
	const craft = target.side.sideConditions.craftyshield;
	if (!craft) return secondary;
	const status = secondary.status && !target.status && target.runStatusImmunity(secondary.status);
	const volatile = secondary.volatileStatus && !target.volatiles[secondary.volatileStatus];
	const targetEffect = status || volatile || secondary.boosts || secondary.onHit;
	if (targetEffect) {
		const blocked: { target: Pokemon, side: SideID }[] = craft.blocked ||= [];
		const spent = blocked.some(entry =>
			entry.target === target && (!target.battle.crossfireActive || entry.side === source.side.id));
		if (!spent) {
			blocked.push({ target, side: source.side.id });
			target.battle.add('-activate', target, 'move: Crafty Shield', `[of] ${source}`);
			return secondary.self ? { self: secondary.self } : null;
		}
	}
	return secondary;
}
