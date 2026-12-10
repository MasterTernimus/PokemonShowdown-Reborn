// A G-Max form earns raid pressure with any of its native selectable abilities.
const roles = {
	assault: ['charizardgmax', 'pikachugmax', 'machampgmax', 'machampgmaxalt', 'kinglergmax', 'feraligatrgmax',
		'cinderacegmax', 'inteleongmax', 'dragapultgmax', 'urshifugmax', 'urshifurapidstrikegmax'],
	bulwark: ['blastoisegmax', 'snorlaxgmax', 'melmetalgmax', 'aegislashgmax', 'corviknightgmax', 'drednawgmax',
		'coalossalgmax', 'sandacondagmax', 'copperajahgmax', 'duraludongmax'],
	rally: ['venusaurgmax', 'eeveegmax', 'laprasgmax', 'laprasaeviangmax', 'rillaboomgmax', 'appletungmax',
		'hatterenegmax', 'alcremiegmax', 'dipplingmax'],
	breach: ['butterfreegmax', 'meowthgmax', 'gengargmax', 'garbodorgmax', 'orbeetlegmax', 'flapplegmax',
		'toxtricitygmax', 'toxtricitylowkeygmax', 'toxtricityaeviangmax', 'centiskorchgmax',
		'grimmsnarlgmax', 'grimmsnarlgmaxazzy'],
} as const;
type Role = keyof typeof roles;
export const raidRoles: Record<string, Role> = {};
for (const role of Object.keys(roles) as Role[]) {
	for (const id of roles[role]) raidRoles[id] = role;
}
export const raidPayoffs: Record<Role, string> = {
	assault: 'Lowers the first foe hit’s higher attacking stat by one stage if it survives.',
	bulwark: 'Restores 1/6 of the holder’s maximum HP.',
	rally: 'Restores 1/8 maximum HP to the holder and each active ally.',
	breach: 'Removes Reflect, Light Screen and Aurora Veil from the first foe hit’s side, and lowers the defense hit by one stage if the foe survives.',
};
type RaidMove = ActiveMove & { raidDefenders?: Set<Pokemon>, raidReleaseTarget?: Pokemon };

function nativeRaidAbility(pokemon: Pokemon) {
	return Object.values(pokemon.species.abilities).some(name => pokemon.battle.dex.abilities.get(name).id === pokemon.ability) &&
		!pokemon.ignoringAbility();
}

export function recordRaidHit(target: Pokemon, source: Pokemon | null, effect: Effect, damage: number) {
	if (!damage || !source || target.isAlly(source) || effect.effectType !== 'Move' || effect.category === 'Status') return;
	const defenderRole = raidRoles[target.species.id];
	const role = raidRoles[source.species.id];
	if (!defenderRole && !role) return;
	const move = effect as RaidMove;
	if (target.getMoveHitData(move).bypassProtect) return;
	if (defenderRole && target.hp) {
		if (move.isZ) {
			const broken = target.removeVolatile('raidcharge') || target.removeVolatile('raid' + defenderRole);
			if (broken) target.battle.add('-message', 'Z-Power broke ' + target.name + '’s raid pressure!');
			target.m.raidPressureTurn = target.battle.turn;
		} else if (nativeRaidAbility(target)) {
			(move.raidDefenders ||= new Set()).add(target);
		}
	}
	if (role && source.volatiles['raid' + role] && move.isMax && move.name === source.canGigantamax &&
		nativeRaidAbility(source)) move.raidReleaseTarget ||= target;
}

export function settleRaidPressure(battle: Battle, source: Pokemon, move: RaidMove | null) {
	if (!move) return;
	for (const target of move.raidDefenders || []) {
		const role = raidRoles[target.species.id];
		if (!role || !target.hp || !target.isActive || target.m.raidPressureTurn === battle.turn ||
			target.volatiles['raid' + role] || !nativeRaidAbility(target)) continue;
		target.m.raidPressureTurn = battle.turn;
		target.addVolatile(target.removeVolatile('raidcharge') ? 'raid' + role : 'raidcharge');
	}
	delete move.raidDefenders;
	const target = move.raidReleaseTarget;
	delete move.raidReleaseTarget;
	const role = raidRoles[source.species.id];
	if (!target || !role || !source.hp || !source.isActive || !nativeRaidAbility(source) || !source.removeVolatile('raid' + role)) return;
	source.m.raidPressureTurn = battle.turn;
	battle.add('-activate', source, 'Raid ' + role[0].toUpperCase() + role.slice(1));
	if (role === 'bulwark') {
		battle.heal(source.baseMaxhp / 6, source, source, source.getAbility());
	} else if (role === 'rally') {
		for (const ally of source.alliesAndSelf()) {
			if (ally.hp) battle.heal(ally.baseMaxhp / 8, ally, source, source.getAbility());
		}
	} else if (role === 'breach') {
		for (const screen of ['reflect', 'lightscreen', 'auroraveil']) target.side.removeSideCondition(screen);
		if (target.hp && target.isActive) {
			const defense = move.overrideDefensiveStat || (move.category === 'Physical' ? 'def' : 'spd');
			battle.boost({ [defense]: -1 }, target, source, source.getAbility());
		}
	} else if (target.hp && target.isActive) {
		const physical = target.getStat('atk') >= target.getStat('spa');
		battle.boost(physical ? { atk: -1 } : { spa: -1 }, target, source, source.getAbility());
	}
}
