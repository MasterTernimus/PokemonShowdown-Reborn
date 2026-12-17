import { cleanseAilments } from '../data/cleanse-ailments';

/** Raid progression belongs to the actual G-Max form, independent of copyable abilities. */
const classes = {
	ravager: [
		'charizardgmax', 'pikachugmax', 'machampgmax', 'machampgmaxalt', 'kinglergmax', 'eeveegmax',
		'feraligatrgmax', 'cinderacegmax', 'inteleongmax', 'flapplegmax', 'dragapultgmax',
		'urshifugmax', 'urshifurapidstrikegmax',
	],
	titan: [
		'blastoisegmax', 'laprasgmax', 'laprasaeviangmax', 'snorlaxgmax', 'aegislashgmax', 'melmetalgmax',
		'corviknightgmax', 'drednawgmax', 'coalossalgmax', 'appletungmax', 'alcremiegmax',
		'copperajahgmax', 'duraludongmax',
	],
	overlord: [
		'venusaurgmax', 'butterfreegmax', 'meowthgmax', 'gengargmax', 'garbodorgmax', 'rillaboomgmax',
		'orbeetlegmax', 'sandacondagmax', 'toxtricitygmax', 'toxtricitylowkeygmax', 'toxtricityaeviangmax',
		'centiskorchgmax', 'hatterenegmax', 'grimmsnarlgmax', 'grimmsnarlgmaxazzy', 'dipplingmax',
	],
};
type Role = keyof typeof classes;
export const raidRoles = new Map<string, Role>();
for (const role of Object.keys(classes) as Role[]) {
	for (const id of classes[role]) raidRoles.set(id, role);
}

interface Raid {
	role: Role;
	charge: number;
	turns: number;
	cooldown: number;
	enraged: boolean;
	spent: boolean;
	barrier: number;
	maxBarrier: number;
	guard: boolean;
	attackers: Pokemon[];
	repairTurn?: number;
	koTurn?: number;
	attackTurn?: number;
	drainTurn?: number;
	confusionTurn?: number;
	dropSpent?: boolean;
	finisher?: boolean;
}

type RaidMove = ActiveMove & { raidHits?: Pokemon[], raidGuard?: Pokemon[], raidLow?: Pokemon[] };
function state(p: Pokemon): Raid | undefined {
	return p.m.raid && p.m.raid.role === raidRoles.get(p.species.id) && !p.transformed ? p.m.raid : undefined;
}

function show(p: Pokemon, r: Raid) {
	if (!p.isActive || !p.hp) return;
	const shield = r.barrier ? Math.ceil(100 * r.barrier / r.maxBarrier) : 0;
	p.battle.add('-start', p, 'Raid', '[role] ' + r.role, `[charge] ${r.charge}`,
		`[turns] ${r.turns}`, `[rest] ${r.cooldown}`, `[rage] ${r.enraged ? 2 : r.spent ? 1 : 0}`,
		`[shield] ${shield}`, `[guard] ${Number(r.guard)}`, '[silent]');
}

export function startRaid(p: Pokemon) {
	const role = raidRoles.get(p.species.id);
	if (!role || p.transformed) return;
	const r: Raid = p.m.raid ||= {
		role, charge: 0, turns: 0, cooldown: 0, enraged: false, spent: false,
		barrier: 0, maxBarrier: 0, guard: role === 'titan', attackers: [],
	};
	r.attackers = [];
	show(p, r);
}

function clearStages(p: Pokemon, positive: boolean, source: Pokemon, offenseOnly = false) {
	let changed = false;
	for (const stat of Object.keys(p.boosts) as BoostID[]) {
		if (offenseOnly && stat !== 'atk' && stat !== 'spa') continue;
		if (positive ? p.boosts[stat] > 0 : p.boosts[stat] < 0) {
			p.setBoost({ [stat]: 0 });
			if (offenseOnly) p.battle.add('-setboost', p, stat, 0, '[from] Raid Awakening');
			else changed = true;
		}
	}
	if (changed) {
		if (positive) p.battle.add('-clearpositiveboost', p, source, 'Raid Awakening');
		else p.battle.add('-clearnegativeboost', p);
	}
}

function awaken(p: Pokemon, r: Raid, rage: boolean) {
	const b = p.battle;
	r.turns = 3;
	r.cooldown = r.charge = 0;
	r.enraged = rage;
	r.finisher = rage;
	r.dropSpent = false;
	if (rage) {
		r.spent = true;
		clearStages(p, false, p);
		b.add('-message', p.name + ' became enraged!');
	}
	switch (r.role) {
	case 'ravager':
		b.add('-message', "The ground trembles beneath " + p.name + "'s rampage!");
		break;
	case 'titan':
		r.barrier = r.maxBarrier = Math.max(1, Math.floor(p.maxhp * (rage ? 0.1 : 1 / 16)));
		b.add('-message', p.name + ' fortified itself behind a colossal barrier!');
		if (rage) cleanseAilments(b, p);
		if (p.hasAbility('mountainhunger') && !p.item && p.ateBerry && b.dex.items.get(p.lastItem).isBerry) {
			const berry = p.lastItem;
			if (p.setItem(berry)) {
				p.lastItem = '' as ID;
				b.add('-item', p, b.dex.items.get(berry), '[from] ability: Mountain Hunger');
			}
		}
		break;
	case 'overlord':
		b.add('-message', p.name + "'s overwhelming presence engulfed the battlefield!");
		for (const foe of p.foes()) {
			for (const id of ['reflect', 'lightscreen', 'auroraveil']) foe.side.removeSideCondition(id);
			if (rage) clearStages(foe, true, p, true);
		}
		break;
	}
	show(p, r);
}

export function chargeRaid(p: Pokemon, amount = 1) {
	const r = state(p);
	if (!r || r.turns || r.cooldown || !p.hp || !p.isActive) return;
	r.charge += amount;
	if (r.charge >= 3) awaken(p, r, false);
	else show(p, r);
}

function signature(p: Pokemon, move: ActiveMove) {
	return !!p.canGigantamax && move.id === p.battle.dex.moves.get(p.canGigantamax).id;
}

export function raidMarked(p: Pokemon, target: Pokemon) {
	return state(p)?.attackTurn !== p.battle.turn &&
		!!target.volatiles.raidmark?.marks?.some((mark: { owner: Pokemon }) => mark.owner === p);
}

export function raidBypassesScreens(p: Pokemon) {
	const r = state(p);
	return r?.role === 'ravager' && !!r.enraged && r.attackTurn !== p.battle.turn;
}

export function raidPower(p: Pokemon, target: Pokemon, move: ActiveMove) {
	const r = state(p);
	if (r?.role !== 'ravager' || r.attackTurn === p.battle.turn || p.isAlly(target)) return 1;
	if (r.enraged) return 1.2;
	if (signature(p, move)) return r.turns ? 1.2 : 1.1;
	return r.turns ? 1.1 : 1;
}

export function raidSecondary(p: Pokemon, chance: number | undefined) {
	return chance && chance <= 50 && state(p)?.role === 'overlord' ? chance * 1.2 : chance;
}

export function raidStatus(target: Pokemon, source: Pokemon | null | undefined, confusion = false) {
	if (!source?.hp || !source.isActive || source.isAlly(target)) return;
	const r = state(source);
	if (r?.role !== 'overlord') return;
	const b = source.battle;
	if (confusion) {
		if (r.confusionTurn === b.turn || !source.hasAbility('goldentyrant')) return;
		r.confusionTurn = b.turn;
		b.heal(source.maxhp / 8, source, source, b.dex.abilities.get('goldentyrant'));
	} else if (r.drainTurn !== b.turn) {
		r.drainTurn = b.turn;
		heal(source, 32);
	}
}

function heal(p: Pokemon, denominator: number) {
	p.battle.heal(p.maxhp / denominator, p, p, p.battle.dex.conditions.get('raid'));
}

export function repairBarrier(p: Pokemon) {
	const r = state(p);
	if (!r?.barrier || r.barrier >= r.maxBarrier || r.repairTurn === p.battle.turn) return;
	r.repairTurn = p.battle.turn;
	r.barrier = Math.min(r.maxBarrier, r.barrier + Math.max(1, Math.floor(p.maxhp / 32)));
	show(p, r);
}

export function raidResistance(p: Pokemon, move: ActiveMove, tier: number) {
	return !move.isZ && tier && state(p) ? (tier === 1 ? 20 : 35) : 0;
}

/** Apply once-per-move protection before survival checks and pass only overflow to HP. */
export function raidDamage(p: Pokemon, source: Pokemon, move: RaidMove, amount: number) {
	const r = state(p);
	if (!r || amount <= 0) return amount;
	const b = p.battle;
	if (r.role === 'overlord' && r.turns && source.status) {
		return b.modify(amount, r.enraged ? 0.85 : 0.9);
	}
	if (r.role !== 'titan') return amount;
	if (r.guard && p.getMoveHitData(move).typeMod > 0) {
		r.guard = false;
		(move.raidGuard ||= []).push(p);
		show(p, r);
	}
	if (move.raidGuard?.includes(p)) amount = b.modify(amount, 0.9);
	if (!r.barrier || (p.volatiles.substitute && !move.infiltrates &&
		!move.flags.bypasssub && !move.flags.sound)) return amount;
	// These moves already get their 2x bonus from Dynamax. Never multiply that bonus twice.
	const absorbed = Math.min(r.barrier, amount);
	r.barrier -= absorbed;
	if (!r.barrier) b.add('-message', p.name + "'s Raid Barrier broke!");
	else if (p.hasAbility('liquidfortress') && b.movehasType(move, 'Steel')) repairBarrier(p);
	show(p, r);
	return amount - absorbed;
}

export function recordRaidHit(p: Pokemon, source: Pokemon, move: RaidMove) {
	const r = state(p);
	if (!r && !state(source)) return;
	const hits = move.raidHits ||= [];
	if (!hits.includes(p)) hits.push(p);
	if (!r || !p.hp) return;
	if (!r.attackers.includes(source)) r.attackers.push(source);
	if (!r.spent && p.hp * 2 <= p.maxhp && !move.raidLow?.includes(p)) (move.raidLow ||= []).push(p);
}

export function finishRaidMove(source: Pokemon, move: RaidMove) {
	const hits = move.raidHits;
	if (!hits) return;
	delete move.raidHits;
	const r = state(source);
	const b = source.battle;
	const active = hits.filter(p => p.hp && p.isActive);
	if (source.hp && r) {
		const special = signature(source, move);
		if (r.role === 'ravager' && r.turns && r.attackTurn !== b.turn) {
			if (r.koTurn !== b.turn && hits.some(p => !p.hp)) {
				r.koTurn = b.turn;
				heal(source, 16);
			}
			const marked = active.find(p => raidMarked(source, p));
			if (marked && r.finisher) {
				r.finisher = false;
				clearStages(marked, true, source);
			}
		}
		// Spend after resolution so every target and hit of the same attack qualifies.
		if (r.role === 'ravager') r.attackTurn = b.turn;
		if (special && r.role === 'overlord' && r.turns && active.length) {
			if (!r.dropSpent) {
				r.dropSpent = true;
				const p = active[0];
				const stat = p.getStat('atk') >= p.getStat('spa') ? 'atk' : 'spa';
				b.boost({ [stat]: -1 }, p, source, b.dex.conditions.get('raid'));
			}
			if (r.finisher) {
				r.finisher = false;
				for (const p of active) {
					if (p.addVolatile('healblock', source, b.dex.conditions.get('raid'))) p.volatiles.healblock.duration = 2;
				}
			}
		}
		if (special) chargeRaid(source, hits.length);
	}
	for (const p of active) {
		const defender = state(p);
		if (!defender) continue;
		if (defender.role === 'ravager' && source.hp) source.addVolatile('raidmark', p, b.dex.conditions.get('raid'));
		if (!defender.spent && move.raidLow?.includes(p)) awaken(p, defender, true);
		else chargeRaid(p);
	}
	delete move.raidLow;
	delete move.raidGuard;
}

export function tickRaids(b: Battle) {
	for (const side of b.sides) {
		for (const p of side.pokemon) {
			const r = state(p);
			if (!r || !p.hp) continue;
			if (p.isActive && r.role === 'titan' && r.turns && r.attackers.length > 1) heal(p, 32);
			r.attackers = [];
			if (r.turns) {
				if (!--r.turns) {
					r.enraged = false;
					r.barrier = 0;
					r.cooldown = 3;
				}
			} else if (r.cooldown) {
				r.cooldown--;
			} else {
				continue;
			}
			show(p, r);
		}
	}
}
