export function isUltraSuppressedTerrain(battle: Battle) {
	return battle.field.isTerrain(['bewitchedwoodsterrain', 'hauntedterrain', 'holyterrain']);
}

export function recordUltraEgoCombat(battle: Battle, holder: Pokemon, move: ActiveMove, tookHit: boolean) {
	if (!holder.isActive || !holder.hp) return;
	const attack = battle.activeMove || move;
	const participants = attack.ultraEgoParticipants ||= [];
	const entry = holder.previouslySwitchedIn;
	const participant = participants.find(p => p.holder === holder && p.entry === entry);
	if (participant) {
		participant.tookHit ||= tookHit;
		participant.dealtHit ||= !tookHit;
	} else {
		participants.push({ holder, entry, tookHit, dealtHit: !tookHit });
	}

	// Share one field reward across passives, composites and ability changes during this entry.
	if (!tookHit || holder.m.egoDefenseEntry === holder.m.ultraRivalryEntryToken ||
		!battle.field.isTerrain(['ashenbeachterrain', 'fairytaleterrain'])) return;
	holder.m.egoDefenseEntry = holder.m.ultraRivalryEntryToken;
	battle.boost(move.category === 'Physical' ?
		{ def: 1 } : { spd: 1 }, holder, holder, battle.dex.abilities.get('ultraego'));
}

export function resolveUltraEgoCombat(battle: Battle, move: ActiveMove | null) {
	const participants = move?.ultraEgoParticipants;
	if (!participants || !move) return;
	delete move.ultraEgoParticipants;
	if (isUltraSuppressedTerrain(battle)) return;
	const ability = battle.dex.abilities.get('ultraego');
	for (const { holder, entry, tookHit, dealtHit } of participants) {
		if (!holder.hp || !holder.isActive || holder.previouslySwitchedIn !== entry ||
			!holder.hasAbilityOrPassive('ultraego')) continue;
		if (!holder.volatiles.ultraegocombat) holder.addVolatile('ultraegocombat', holder, ability);
		const state = holder.volatiles.ultraegocombat;
		if (!state) continue;
		const lastBoost = holder.m.ultraEgoLastRewardTurn;
		if (tookHit && (state.boostsUsed || 0) < 2 && (lastBoost === undefined || battle.turn >= lastBoost + 2)) {
			state.boostsUsed = (state.boostsUsed || 0) + 1;
			holder.m.ultraEgoLastRewardTurn = battle.turn;
			const boosts: SparseBoostsTable = {};
			if (holder.boosts.atk < 2) boosts.atk = 1;
			if (holder.boosts.spa < 2) boosts.spa = 1;
			if (boosts.atk || boosts.spa) battle.boost(boosts, holder, holder, ability);
		}
		if (dealtHit && holder.m.ultraEgoHealTurn !== battle.turn) {
			holder.m.ultraEgoHealTurn = battle.turn;
			battle.heal(holder.baseMaxhp / 16, holder, holder, ability);
		}
	}
}

/** Rivalry is a direct opposing matchup, including effective composite components. */
export function ultraRivalry(battle: Battle, source: Pokemon, target: Pokemon) {
	return !source.isAlly(target) &&
		!isUltraSuppressedTerrain(battle) &&
		source.hasAbilityOrPassive('ultraego') && target.hasAbilityOrPassive('ultrainstinct');
}

export function ultraGuardAvailable(battle: Battle, source: Pokemon, target: Pokemon, move: ActiveMove) {
	const token = battle.activePokemon === source && battle.activeMove?.id === move.id ? battle.activeMove : move;
	return target.m.ultraInstinctGuardTurn !== battle.turn || target.m.ultraInstinctGuardMove === token;
}

/** One pair of announcements per encounter; ability reactivation is not a new entry. */
export function announceUltraRivalry(battle: Battle, instinct: Pokemon) {
	if (!instinct.isActive || !instinct.hp || instinct.fainted) return;
	for (const ego of battle.getAllActive()) {
		if (!ego.hp || ego.fainted || !ultraRivalry(battle, ego, instinct)) continue;
		const token = ego.m.ultraRivalryEntryToken;
		if (!token) continue;
		const announced = instinct.m.ultraRivalryAnnounced ||= {};
		if (announced[token]) continue;
		announced[token] = true;
		const egoName = ego.illusion?.name || ego.name;
		const instinctName = instinct.illusion?.name || instinct.name;
		battle.add('-message', `${egoName}'s Ego flares defiantly before ${instinctName}'s Instinct!`);
		battle.add('-message', `${instinctName}'s Instinct sharpens, reading the surge of ${egoName}'s Ego!`);
	}
}
