// Role identity comes from the equipped ability, including the Mega composites.
const roles: Record<string, string> = {
	falsememories: 'healer', divineintervention: 'healer', predestinedend: 'oracle', astralwitchcraft: 'oracle',
	merchantofdeath: 'merchant', worldinashes: 'pride', soulcremation: 'pride', hellfireeclipse: 'pride',
	bloodstainedsmile: 'smile', sirius: 'smile', omenedge: 'smile', witchbeasttamer: 'tamer', froststalker: 'tamer',
};
export function role(p: Pokemon | string) {
	return roles[typeof p === 'string' ? p : p.ability];
}
export function smileHistory(side: Side) {
	const team = side as Side & { smileHistory?: {
		wishes: string[], last?: boolean, critical?: boolean, power?: boolean, welcome?: number, comboTurn?: number,
	}, };
	team.smileHistory ||= { wishes: [] };
	return team.smileHistory;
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
	return markedHunt(holder.side, target) ||
		holder.side.pokemon.some(p => p.hp && role(p) === 'tamer' && p.m.huntedFoe === target);
}
export function showHunt(foe: Pokemon) {
	if (foe.foes().some(p => huntedByAlly(p, foe)) && !foe.volatiles.hunted) foe.addVolatile('hunted', foe);
}
