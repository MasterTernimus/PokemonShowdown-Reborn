// Role identity comes from the equipped ability, including the Mega composites.
const roles: Record<string, string> = {
	falsememories: 'healer', divineintervention: 'healer', predestinedend: 'oracle', astralwitchcraft: 'oracle',
	merchantofdeath: 'merchant', worldinashes: 'pride', soulcremation: 'pride', hellfireeclipse: 'pride',
	bloodstainedsmile: 'smile', cursedarmament: 'smile', sirius: 'smile', omenedge: 'smile', witchbeasttamer: 'tamer', froststalker: 'tamer',
};
export function role(p: Pokemon | string) {
	return roles[typeof p === 'string' ? p : p.ability];
}
export function smileHistory(side: Side) {
	const team = side as Side & { smileHistory?: {
		wishes: string[], last?: boolean, critical?: boolean, power?: boolean, comboTurn?: number, swapTurn?: number,
		hits?: { member: Pokemon, role: string, foe: Pokemon, turn: number }[],
		count?: number, guardSpent?: boolean, ignited?: boolean, roles?: string[], oiled?: Pokemon[],
		rekindle?: number, trioTurn?: number, critTurn?: number, critFoe?: Pokemon,
	}, };
	team.smileHistory ||= { wishes: [] };
	return team.smileHistory;
}
// Only count chosen roles and actual Mega evolutions, not borrowed moves or temporary copies.
export function smileRoles(side: Side) {
	const bank = smileHistory(side);
	const kinds = bank.roles ||= [];
	for (const p of side.pokemon) {
		const kind = role(p.battle.toID(p.set.ability)) || (p.species.isMega && !p.transformed && role(p));
		if (kind && !kinds.includes(kind)) kinds.push(kind);
	}
	return kinds;
}

export function originalTrio(side: Side) {
	const kinds = smileRoles(side);
	return ['pride', 'smile', 'tamer'].every(id => kinds.includes(id));
}

export function familyFire(side: Side) {
	return side.sideConditions.greatfire?.shared;
}
export function smileStage(p: Pokemon) {
	if (!role(p) || p.ignoringAbility()) return 0;
	const bank = smileHistory(p.side);
	return bank.ignited && !familyFire(p.side) ? 0 : bank.count || 0;
}
export function smileMarked(user: Pokemon, foe: Pokemon) {
	return !user.isAlly(foe) && (foe.status === 'brn' || huntedByAlly(user, foe) ||
		foe.volatiles.oildelivery?.source?.side === user.side);
}

export function showSmile(side: Side) {
	const bank = smileHistory(side);
	const stages = smileRoles(side);
	if (stages.length < 2) return;
	const turns = familyFire(side) ? side.sideConditions.greatfire.remaining : 0;
	for (const p of side.active) {
		if (!p?.hp || !role(p) || p.ignoringAbility()) continue;
		const count = smileStage(p);
		const parts = [
			'[count] ' + String(count), '[turns] ' + turns, '[role] ' + role(p),
			'[guard] ' + String((bank.count || 0) >= 5 && !bank.guardSpent ? 1 : 0),
			'[last] ' + (bank.last ? '1' : '0'), '[spent] ' + (bank.ignited ? '1' : '0'),
			'[critwish] ' + (bank.critical ? '1' : '0'), '[powerwish] ' + (bank.power ? '1' : '0'),
			'[trio] ' + (originalTrio(side) ? '1' : '0'), '[full] ' + (stages.length === 6 ? '1' : '0'),
			'[rekindle] ' + String(bank.rekindle ?? -1),
			'[roles] ' + (turns ? stages.join(',') : 'none'),
		];
		const stamp = parts.join('|');
		if (p.m.smileDisplay === stamp) continue;
		p.m.smileDisplay = stamp;
		p.battle.add('-start', p, 'Fallen Smile', '[silent]', ...parts);
	}
}

export function markHunt(source: Pokemon, foe: Pokemon, permanent = false) {
	const hunts: { side: Side, until: number }[] = foe.m.familyHunts ||= [];
	const current = hunts.find(h => h.side === source.side);
	const until = permanent ? Number.MAX_SAFE_INTEGER : source.battle.turn + 1;
	if (current) current.until = Math.max(current.until, until);
	else hunts.push({ side: source.side, until });
	if (foe.isActive && foe.hp && !foe.volatiles.hunted) foe.addVolatile('hunted', source);
}
export function markedHunt(side: Side, foe: Pokemon) {
	return !!foe.m.familyHunts?.some((h: { side: Side, until: number }) => h.side === side && h.until >= foe.battle.turn);
}
export function huntedByAlly(holder: Pokemon, target: Pokemon) {
	return (familyFire(holder.side) && smileRoles(holder.side).includes('tamer') && !holder.isAlly(target)) ||
		markedHunt(holder.side, target) ||
		holder.side.pokemon.some(p => p.hp && role(p) === 'tamer' && p.m.huntedFoe === target);
}
export function showHunt(foe: Pokemon) {
	if (foe.foes().some(p => huntedByAlly(p, foe)) && !foe.volatiles.hunted) foe.addVolatile('hunted', foe);
}
