import type { MoveDataTable } from '../sim/dex-moves';

const jet = { base: 'flamethrower', name: 'Furnace Jet', ability: 'furnaceheart' };
const chi = { base: 'chistrike', name: 'Fourfold Chi', ability: 'perfectform' };
const wing = { base: 'leechlife', name: 'Crimson Drain', ability: 'wingedwraith' };
export const PressureSignatures = {
	nidoking: { base: 'poisonjab', name: 'Crown Jab', ability: 'patriarchswrath' },
	nidoqueen: { base: 'earthpower', name: 'Crown Quake', ability: 'matriarchsvigil' },
	crobat: wing, crobatalt: wing,
	goodra: { base: 'dragonpulse', name: 'Shelter Pulse', ability: 'gentleembrace' },
	goodrahisui: { base: 'flashcannon', name: 'Shell Cannon', ability: 'shellboundfury' },
	kingdra: { base: 'snipeshot', name: 'Abyss Shot', ability: 'abysssniper' },
	drapion: { base: 'crunch', name: 'Vise Crunch', ability: 'crushingvenom' },
	machamp: chi, machampalt: chi,
	electivire: { base: 'thunderpunch', name: 'Voltage Fist', ability: 'dynamoheart' },
	magmortar: jet, flareon: jet,
	vaporeon: { base: 'waterpulse', name: 'Abyss Pulse', ability: 'abysssniper' },
};

export const PressureMoveText = {
	crownjab: {
		name: PressureSignatures.nidoking.name,
		shortDesc: '30% chance to poison.',
		desc: 'Has a 30% chance to poison the target.',
	},
	crownquake: {
		name: PressureSignatures.nidoqueen.name,
		shortDesc: '10% to lower Sp. Def.',
		desc: 'Has a 10% chance to lower the target’s Sp. Def by 1.',
	},
	crimsondrain: {
		name: wing.name,
		shortDesc: 'Recovers 75% of damage dealt.',
		desc: 'Restores HP equal to 75% of the damage dealt.',
	},
	shelterpulse: {
		name: PressureSignatures.goodra.name,
		shortDesc: 'Pulse. 30% to lower Sp. Def.',
		desc: 'Pulse move with a 30% chance to lower the target’s Sp. Def by 1.',
	},
	shellcannon: {
		name: PressureSignatures.goodrahisui.name,
		shortDesc: 'Pulse. 10% to lower Sp. Def.',
		desc: 'Pulse move with a 10% chance to lower the target’s Sp. Def by 1.',
	},
	abysspulse: {
		name: PressureSignatures.vaporeon.name,
		shortDesc: 'Adaptive pulse. 20% chance to confuse.',
		desc: 'Uses the higher attacking stat. Has a 20% chance to confuse the target.',
	},
	abyssshot: {
		name: PressureSignatures.kingdra.name,
		shortDesc: 'High crit rate. Cannot be redirected.',
		desc: 'Has a high critical-hit rate and ignores redirection.',
	},
	visecrunch: {
		name: PressureSignatures.drapion.name,
		shortDesc: 'Bite. High crit rate. 20% to lower Defense.',
		desc: 'Biting move with a high critical-hit rate and a 20% chance to lower Defense by 1.',
	},
	fourfoldchi: {
		name: chi.name,
		shortDesc: 'Punch. Always hits. Critical hits deal double damage.',
		desc: 'One punch that always hits. Critical hits deal 2x damage. Keeps Chi Strike’s field effects.',
	},
	voltagefist: {
		name: PressureSignatures.electivire.name,
		shortDesc: 'Punch. 20% to lower Defense.',
		desc: 'Punching move with a 20% chance to lower Defense by 1.',
	},
	furnacejet: {
		name: PressureSignatures.magmortar.name,
		shortDesc: '10% chance to burn.',
		desc: 'Has a 10% chance to burn the target.',
	},
};

// Upgrade the learned move in place so PP, fields, Max moves and other users keep the original ID.
export function installPressureMoves(moves: MoveDataTable) {
	for (const [route, id, num, basePower] of [
		[PressureSignatures.drapion, 'visecrunch', 33371, 90],
		[chi, 'fourfoldchi', 33372, 85],
		[PressureSignatures.electivire, 'voltagefist', 33373, 80],
		[PressureSignatures.magmortar, 'furnacejet', 33374, 80],
		[PressureSignatures.nidoking, 'crownjab', 33375, 95],
		[PressureSignatures.nidoqueen, 'crownquake', 33376, 100],
		[wing, 'crimsondrain', 33377, 90],
		[PressureSignatures.goodra, 'shelterpulse', 33378, 100],
		[PressureSignatures.goodrahisui, 'shellcannon', 33379, 100],
		[PressureSignatures.kingdra, 'abyssshot', 33380, 95],
		[PressureSignatures.vaporeon, 'abysspulse', 33381, 85],
	] as const) {
		const original = moves[route.base as ID];
		const prior = original.onModifyMove;
		const upgrade = {
			name: route.name, basePower,
			...(id === 'visecrunch' ? { critRatio: 2 } : {}),
			...(id === 'crimsondrain' ? { drain: [3, 4] as [number, number] } : {}),
		};
		moves[id] = {
			...original, ...PressureMoveText[id], ...upgrade, num, isNonstandard: 'Custom',
			flags: id === 'fourfoldchi' ? { ...original.flags, punch: 1 } : original.flags,
		};
		original.onModifyMove = function (move, user, target) {
			prior?.call(this, move, user, target);
			if (move.isMax || move.isZ || PressureSignatures[user.species.id as keyof typeof PressureSignatures] !== route ||
				!user.hasAbility(route.ability)) return;
			Object.assign(move, upgrade);
			if (id === 'fourfoldchi') move.flags = { ...move.flags, punch: 1 };
		};
	}
}
