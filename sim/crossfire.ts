/** Position in the order of opposing players that have damaged this defender this turn. */
export function crossfireTier(target: Pokemon, source: Pokemon) {
	const state = target.volatiles['crossfirecount'];
	const sides: SideID[] = state?.sides || [];
	const index = sides.indexOf(source.side.id);
	return index < 0 ? sides.length : index;
}

export function crossfireReduction(target: Pokemon, tier: number) {
	if (!tier) return 0;
	const quickGuard = target.side.sideConditions['quickguard']?.crossfireGuard;
	if (target.hasAbilityOrPassive(['immutable', 'divinefavor']) && !target.battle.suppressingAbility(target)) {
		return tier === 1 ? (quickGuard ? 60 : 50) : 70;
	}
	if (quickGuard) return 60;
	if (target.hasAbilityOrPassive('holdtheline') && !target.battle.suppressingAbility(target)) return tier === 1 ? 40 : 50;
	return tier === 1 ? 25 : 40;
}

export function recordAttack(battle: Battle, target: Pokemon, source: Pokemon, move: ActiveMove, damage: number) {
	let cornered = false;
	if (battle.crossfireActive) {
		if (!target.volatiles['retaliatewindow']) target.addVolatile('retaliatewindow');
		const history = target.volatiles['retaliatewindow'];
		if (history) {
			const attackers: SideID[] = history.sides ||= [];
			if (!attackers.includes(source.side.id)) attackers.push(source.side.id);
		}
		if (!target.volatiles['crossfirecount']) target.addVolatile('crossfirecount');
		const state = target.volatiles['crossfirecount'];
		if (!state) return;
		const sides: SideID[] = state.sides ||= [];
		if (!sides.includes(source.side.id)) {
			sides.push(source.side.id);
			cornered = sides.length === 2;
			const reduction = crossfireReduction(target, sides.length - 1);
			if (reduction && reduction !== state.reduction) {
				if (state.reduction) battle.add('-end', target, 'Crossfire Guard ' + state.reduction, '[silent]');
				state.reduction = reduction;
				target.removeVolatile('crossfirebrace');
				battle.add('-start', target, `Crossfire Guard ${reduction}`);
			}
			if (cornered) {
				const trap = target.volatiles['shelltrap'];
				const action = trap && !trap.gotHit && battle.queue.willMove(target);
				if (action && action.move.id === 'shelltrap') {
					trap.gotHit = true;
					battle.queue.prioritizeAction(action);
				}
			}
		}
	} else {
		cornered = target.hp * 2 <= target.maxhp && (target.hp + damage) * 2 > target.maxhp;
	}
	if (cornered && target.hasAbility('corneredinstinct') && !target.volatiles['corneredinstinctused']) {
		(move.corneredTargets ||= []).push(target);
	}
	const duel = battle.gen === 9 && (battle.gameType === 'singles' || battle.gameType === 'freeforall');
	const recovery = battle.crossfireActive ? cornered :
		duel && target.hp * 4 <= target.maxhp && (target.hp + damage) * 4 > target.maxhp;
	if (recovery && !target.volatiles['crossfirerecoveryused'] &&
		target.hasAbilityOrPassive(['emergencyshell', 'friendguard'])) {
		(move.crossfireRecovery ||= []).push(target);
	}
}

export function finishCorneredAttack(move: ActiveMove) {
	for (const target of move.corneredTargets || []) {
		if (!target.hp || !target.isActive || !target.hasAbility('corneredinstinct') ||
			target.volatiles['corneredinstinctused']) continue;
		target.addVolatile('corneredinstinctused');
		target.addVolatile('corneredinstinctready');
	}
	delete move.corneredTargets;
	for (const target of move.crossfireRecovery || []) {
		if (!target.hp || !target.isActive || target.volatiles['crossfirerecoveryused']) continue;
		const ability = target.hasAbilityOrPassive('emergencyshell') ? 'emergencyshell' : 'friendguard';
		if (!target.hasAbilityOrPassive(ability)) continue;
		target.addVolatile('crossfirerecoveryused');
		target.battle.heal(target.baseMaxhp / (target.battle.crossfireActive ? 8 : 16), target, target,
			target.battle.dex.abilities.get(ability));
	}
	delete move.crossfireRecovery;
}
