import type { AbilityDataTable } from '../sim/dex-abilities';
import type { MoveDataTable } from '../sim/dex-moves';

export const techniqueText = {
	divinewheel: {
		name: 'Divine Wheel',
		shortDesc: 'Weatherproof. Survive hits to resist two attack types by up to 50% and heal at full adaptation.',
		desc: 'Ignores weather damage. Remembers the last two distinct attack types across switches. Each survived move grants one step (two for charged Limitless). Future hits deal 20%, 35%, then 50% less. Step four heals 1/8 once per type and prepares allied World Slash. If a Blueprint ally falls, heal 1/4 and advance both types.',
	},
	perfectblueprint: {
		name: 'Perfect Blueprint',
		shortDesc: 'Overcome a repeated resistance to ready World Slash and heal 1/8 once per entry.',
		desc: 'A resisted hit teaches that foe’s resistance. Repeating that type lands at least neutrally and readies World Slash. Immunities remain. Divine Wheel shares 10% protection and helps pierce defensive boosts. A fallen Wheel leaves 25% protection for fully adapted types. World Slash replaces Kowtow Cleave, Psychic on Beheeyem or Meteor Mash.',
	},
	cursedcollection: {
		name: 'Cursed Collection',
		shortDesc: 'Cursed Body. Faints and disables build four curses for Maximum Uzumaki.',
		desc: 'Faints, successful Disables and allied Limitless charges or shield uses add a curse. Direct KOs add two. At 1 heal 1/16, at 2 take 15% less, at 3 gain 20% Ghost/Dark power (does not stack with boosted Mourning Vessel). At 4 Shadow Ball or Dark Pulse becomes Maximum Uzumaki. Pair with Limitless for shared healing and a single joint finisher.',
	},
};
export const techniqueMoves = {
	worldslash: {
		name: 'World Slash',
		shortDesc: 'Adaptive. Pierces screens, Substitute, defensive boosts, resistances and Infinity.',
	},
	maximumuzumaki: {
		name: 'Maximum Uzumaki',
		shortDesc: 'Adaptive Ghost/Dark STAB. Clears boosts, drains 25% and weakens Divine Wheel.',
	},
	unbounduzumaki: {
		name: 'Unbound Uzumaki',
		shortDesc: 'Clears boosts first, ignores abilities and restores allied Infinity.',
	},
};
export function installFamilyTechniqueMoves(moves: MoveDataTable) {
	moves.worldslash = {
		...techniqueMoves.worldslash, num: 34501, type: 'Dark', basePower: 100, accuracy: true,
		isNonstandard: 'Custom', category: 'Physical', pp: 5, priority: 0, target: 'normal',
		flags: { protect: 1, adaptivecategory: 1, bypasssub: 1, slicing: 1 },
	};
	moves.maximumuzumaki = {
		...techniqueMoves.maximumuzumaki, num: 34502, type: 'Ghost', basePower: 145, accuracy: 100,
		isNonstandard: 'Custom', category: 'Special', pp: 5, priority: 0, target: 'normal',
		flags: { protect: 1, adaptivecategory: 1, pulse: 1, bullet: 1 }, drain: [1, 4],
	};
	moves.unbounduzumaki = {
		...moves.maximumuzumaki, ...techniqueMoves.unbounduzumaki, num: 34503, basePower: 165, ignoreAbility: true,
	};
}

interface Adaptation { type: string; step: number; attackers: Pokemon[] }
type TechniqueMove = ActiveMove & {
	convergenceAttack?: boolean, purple?: boolean, wheelHits?: Pokemon[], world?: boolean,
	uzumaki?: boolean, unbound?: boolean, spentTechnique?: boolean, clearedTarget?: Pokemon,
	learned?: Pokemon[], pierced?: Pokemon[], covered?: Pokemon[], crossfire?: Pokemon[],
};
type Group = Side & { reunionSpent?: boolean };
const infinity = ['insight', 'coldlogic', 'limitless'];
const roles = [...infinity, 'divinewheel', 'perfectblueprint', 'cursedcollection'];
const reductions = [0, 20, 35, 50, 50];
const signature: Record<string, string> = { kingambit: 'kowtowcleave', metagross: 'meteormash', beheeyem: 'psychic' };

function live(p: Pokemon, ids: string[]) {
	return p.side.pokemon.filter(q => q !== p && q.hp && ids.includes(q.ability) && (!q.isActive || !q.ignoringAbility()));
}
function wheel(p: Pokemon): Adaptation[] {
	p.m.adaptations ||= [];
	return p.m.adaptations;
}
function limitReady(p: Pokemon) {
	return !!(p.m.convergence?.Physical && p.m.convergence.Special);
}
function cap(p: Pokemon) {
	return p.m.parade ? 3 : 4;
}
function full(p: Pokemon) {
	return p.m.curses >= cap(p);
}
function joint(p: Pokemon) {
	if ((p.side as Group).reunionSpent) return false;
	if (infinity.includes(p.ability)) {
		return !!p.m.honoured || live(p, ['cursedcollection']).some(full);
	}
	return !!p.m.parade || live(p, infinity).some(limitReady);
}
function restore(p: Pokemon, fraction: number) {
	if (!p.hp || p.hp >= p.maxhp) return;
	const amount = Math.floor(p.baseMaxhp * fraction);
	if (p.isActive) p.battle.heal(amount, p, p, p.getAbility());
	else p.heal(amount, p, p.getAbility());
}

export function techniqueName(p: Pokemon, id: string) {
	if (p.ability === 'perfectblueprint' && p.m.worldSlash && id === signature[p.species.id] && !p.ignoringAbility()) {
		return 'World Slash';
	}
	if (p.ability === 'cursedcollection' && full(p) && ['shadowball', 'darkpulse'].includes(id) && !p.ignoringAbility()) {
		return joint(p) ? 'Unbound Uzumaki' : 'Maximum Uzumaki';
	}
}
function display(side: Side) {
	for (const p of side.active) {
		if (!p?.hp || (!roles.includes(p.ability) && !p.m.techDisplay)) continue;
		let args: string[] = [];
		if (!p.ignoringAbility() && p.ability === 'divinewheel' && wheel(p).length) {
			args = ['[kind] wheel', '[types] ' + wheel(p).map(a => a.type + ':' + String(a.step)).join(',')];
		} else if (p.ability === 'perfectblueprint' && (p.m.worldSlash || p.m.plans?.length || p.m.legacy?.length)) {
			const plans: { foe: Pokemon, type: string }[] = p.m.plans || [];
			const learned = plans.map(a => a.foe.species.name + ' (' + a.type + ')').join(', ');
			args = ['[kind] plan', '[ready] ' + String(Number(!!p.m.worldSlash)),
				'[base] ' + p.battle.dex.moves.get(signature[p.species.id]).name, '[learned] ' + learned,
				'[types] ' + (p.m.legacy || []).join(',')];
		} else if (p.ability === 'cursedcollection' && p.m.curses) {
			args = ['[kind] curses', '[count] ' + p.m.curses, '[cap] ' + String(cap(p)),
				'[joint] ' + String(Number(full(p) && joint(p))), '[paired] ' + String(Number(!!live(p, infinity).length))];
		} else if (infinity.includes(p.ability) && (p.m.honoured || p.m.freeInfinity || (limitReady(p) && paired(p)))) {
			args = ['[kind] infinity', '[honoured] ' + String(Number(!!p.m.honoured)),
				'[shield] ' + String(Number(!!p.m.freeInfinity || (limitReady(p) && !p.m.convergence.infinitySpent))),
				'[paired] ' + String(Number(paired(p))), '[joint] ' + String(Number(limitReady(p) && joint(p)))];
		}
		if (p.ignoringAbility()) args = [];
		const key = args.join('|');
		if ((p.m.techDisplay || '') === key) continue;
		p.m.techDisplay = key;
		if (key) p.battle.add('-start', p, 'Technique', '[silent]', ...args);
		else p.battle.add('-end', p, 'Technique', '[silent]');
	}
}
export function showInfinity(p: Pokemon) {
	const state = p.m.convergence || {};
	const id = limitReady(p) ? (state.infinitySpent ? 'limitlessready' : 'infinityready') :
		state.Physical ? 'limitlessphysical' : state.Special ? 'limitlessspecial' : '';
	if (p.isActive && p.hp) {
		for (const mark of ['limitlessphysical', 'limitlessspecial', 'infinityready', 'limitlessready']) {
			if (mark !== id && p.volatiles[mark]) p.removeVolatile(mark);
		}
		if (id && !p.volatiles[id]) p.addVolatile(id);
	}
	display(p.side);
}
export function techniqueChanged(p: Pokemon, old: string) {
	if (roles.includes(old) || roles.includes(p.ability)) display(p.side);
}
export function techniqueEntry(p: Pokemon) {
	delete p.m.techDisplay;
	delete p.m.planHealed;
	if (roles.includes(p.ability)) display(p.side);
}
function advance(p: Pokemon, type: string, foe: Pokemon, amount = 1) {
	const list = wheel(p);
	let a = list.find(row => row.type === type);
	if (!a) {
		if (list.length >= 2) list.shift();
		a = { type, step: 0, attackers: [] };
		list.push(a);
	}
	if (!a.attackers.includes(foe)) a.attackers.push(foe);
	if (a.step >= 4) return;
	a.step = Math.min(4, a.step + amount);
	if (a.step === 4) {
		const healed: string[] = p.m.wheelHeals ||= [];
		if (!healed.includes(type)) {
			healed.push(type);
			restore(p, 1 / 8);
		}
		for (const ally of live(p, ['perfectblueprint'])) ally.m.worldSlash = true;
	}
	display(p.side);
}
export function planPierces(p: Pokemon, target: Pokemon) {
	return p.ability === 'perfectblueprint' && !p.ignoringAbility() &&
		live(p, ['divinewheel']).some(q => wheel(q).some(a => a.step >= 2 && a.attackers.includes(target)));
}
export function techniqueResistance(p: Pokemon, foe: Pokemon, move: TechniqueMove, mod: number) {
	if (mod >= 0 || p.isAlly(foe)) return mod;
	if (move.world || (p.ability === 'cursedcollection' && !p.ignoringAbility() &&
		p.m.paradeUntil >= p.battle.turn && ['Ghost', 'Dark'].includes(move.type))) return 0;
	if (p.ability !== 'perfectblueprint' || p.ignoringAbility()) return mod;
	const known = p.m.plans?.some((row: { foe: Pokemon, type: string }) => row.foe === foe && row.type === move.type);
	if (known && !move.learned?.includes(foe)) {
		(move.pierced ||= []).push(foe);
		return 0;
	}
	(move.learned ||= []).push(foe);
	return mod;
}

function collect(p: Pokemon, n = 1) {
	const before = p.m.curses || 0;
	p.m.curses = Math.min(cap(p), before + n);
	if (before === p.m.curses) return;
	if (!before) restore(p, 1 / 16);
	const allies = live(p, infinity);
	if (allies.length) {
		const bonus = Math.min(Math.max(0, 2 - (p.m.gifts || 0)), p.m.curses - before);
		if (bonus) {
			p.m.gifts = (p.m.gifts || 0) + bonus;
			restore(p, bonus / 16);
		}
		for (const q of allies) {
			if (q.m.curseTurn === p.battle.turn) continue;
			q.m.curseTurn = p.battle.turn;
			restore(q, 1 / 16);
		}
	}
	display(p.side);
}
export function collectDisable(p: Pokemon | null | undefined, foe: Pokemon) {
	if (p?.hp && p.ability === 'cursedcollection' && !p.isAlly(foe) && !p.ignoringAbility()) collect(p);
}
export function chargeInventory(p: Pokemon) {
	for (const ally of live(p, ['cursedcollection'])) collect(ally);
}
export function releaseInfinity(p: Pokemon, move: TechniqueMove) {
	p.m.convergence.infinitySpent = false;
	delete p.m.freeInfinity;
	if (joint(p)) {
		const ally = live(p, ['cursedcollection']).find(full);
		if (ally) ally.m.curses -= 2;
		(p.side as Group).reunionSpent = true;
		move.purple = true;
		move.flags = { ...move.flags, bypasssub: 1 };
		move.infiltrates = true;
		p.battle.add('-message', p.name + ' unleashed Hollow Purple!');
	}
	showInfinity(p);
}
export function shieldReady(p: Pokemon) {
	return p.m.freeInfinity || (limitReady(p) && !p.m.convergence.infinitySpent);
}
export function useShield(p: Pokemon) {
	(p.m.convergence ||= {}).infinitySpent = true;
	delete p.m.freeInfinity;
	p.battle.add('-activate', p, 'ability: Limitless');
	chargeInventory(p);
	showInfinity(p);
}
export function paired(p: Pokemon) {
	return live(p, ['cursedcollection']).length > 0;
}

// Apply before Focus Sash and Sturdy. Track distinct attackers rather than individual hits.
export function techniqueDamage(p: Pokemon, source: Pokemon, move: TechniqueMove, amount: number) {
	if (!roles.includes(p.ability) || p.ignoringAbility()) return amount;
	const b = p.battle;
	if (p.ability === 'divinewheel') {
		const step = wheel(p).find(a => a.type === move.type)?.step || 0;
		return b.modify(amount, 1 - reductions[step] / 100);
	}
	if (p.ability === 'perfectblueprint') {
		if (p.m.legacy?.includes(move.type)) return b.modify(amount, 0.75);
		if (live(p, ['divinewheel']).some(q => wheel(q).some(a => a.type === move.type))) return b.modify(amount, 0.9);
		return amount;
	}
	const collector = p.ability === 'cursedcollection';
	if (collector && p.m.curses >= 2) amount = b.modify(amount, 0.85);
	const allies = live(p, collector ? infinity : ['cursedcollection']).filter(q => q.isActive);
	if (!allies.length) return amount;
	if (move.spreadHit) amount = b.modify(amount, 0.9);
	if (p.m.frontTurn !== b.turn) {
		p.m.frontTurn = b.turn;
		p.m.firstFoe = source;
		p.m.coverUsed = false;
	}
	if (!p.m.coverUsed && p.m.firstFoe !== source) {
		p.m.coverUsed = true;
		(move.crossfire ||= []).push(p);
	}
	if (move.crossfire?.includes(p)) amount = b.modify(amount, 0.75);
	if (collector && !move.world) {
		const guard = allies.find(shieldReady);
		if (guard && amount >= p.hp && !move.covered?.includes(p)) {
			(move.covered ||= []).push(p);
			useShield(guard);
			b.add('-message', guard.name + ' extended Infinity to ' + p.name + '!');
		}
		if (move.covered?.includes(p)) amount = b.modify(amount, 0.4);
	}
	return amount;
}

function clearBoosts(p: Pokemon, source: Pokemon) {
	if (!p.hp || !Object.values(p.boosts).some(x => x > 0)) return;
	for (const key of Object.keys(p.boosts) as BoostID[]) {
		if (p.boosts[key] > 0) p.boosts[key] = 0;
	}
	p.battle.add('-clearpositiveboost', p, source, 'move: Maximum Uzumaki');
}
export function clearBeforeHit(p: Pokemon, target: Pokemon, move: TechniqueMove) {
	if (move.unbound && !p.isAlly(target) && move.clearedTarget !== target &&
		(!target.volatiles.substitute || move.infiltrates || move.flags.bypasssub)) {
		move.clearedTarget = target;
		clearBoosts(target, p);
	}
}
export function prepareTechnique(p: Pokemon, target: Pokemon | null | undefined, move: TechniqueMove) {
	if (move.isZ || move.isMax) return;
	const name = techniqueName(p, move.id);
	if (!name) return;
	Object.assign(move, { name });
	move.category = p.getStat('atk', false, true) > p.getStat('spa', false, true) ? 'Physical' : 'Special';
	move.ignorePositiveDefensive = true;
	move.flags = { ...move.flags, adaptivecategory: 1 };
	move.secondary = null;
	move.secondaries = null;
	if (name === 'World Slash') {
		move.world = true;
		move.basePower = 100;
		move.ignoreScreens = move.infiltrates = true;
		move.flags.bypasssub = move.flags.slicing = 1;
	} else {
		const dex = p.battle.dex;
		move.unbound = name === 'Unbound Uzumaki';
		move.uzumaki = true;
		move.basePower = move.unbound ? 165 : 145;
		move.accuracy = 100;
		move.forceSTAB = true;
		move.flags.pulse = move.flags.bullet = 1;
		move.drain = [1, 4];
		if (move.unbound) move.ignoreAbility = true;
		const score = (type: string) => target && dex.getImmunity(type, target) ? dex.getEffectiveness(type, target) : -99;
		move.type = score('Dark') > score('Ghost') ? 'Dark' : 'Ghost';
	}
}
export function techniqueHit(p: Pokemon, foe: Pokemon, move: TechniqueMove) {
	if (!move.uzumaki && foe.ability === 'divinewheel' && !foe.ignoringAbility() &&
		foe.hp && !move.wheelHits?.includes(foe)) {
		(move.wheelHits ||= []).push(foe);
	}
	if (move.spentTechnique) return;
	if (move.world) {
		p.m.worldSlash = false;
	} else if (move.uzumaki) {
		p.m.curses = 0;
		if (move.unbound) {
			(p.side as Group).reunionSpent = true;
			const partner = live(p, infinity).find(limitReady);
			if (partner) {
				partner.m.convergence.Physical = partner.m.convergence.Special = false;
				partner.m.freeInfinity = true;
				showInfinity(partner);
			}
		}
		clearBoosts(foe, p);
		if (foe.m.adaptations) {
			for (const a of wheel(foe)) {
				if (a.type === 'Ghost' || a.type === 'Dark') a.step--;
			}
			foe.m.adaptations = wheel(foe).filter(a => a.step);
			display(foe.side);
		}
	} else if (move.convergenceAttack && infinity.includes(p.ability)) {
		if (paired(p)) restore(p, 1 / 8);
		if (move.purple) {
			for (const id of ['reflect', 'lightscreen', 'auroraveil']) foe.side.removeSideCondition(id);
			for (const q of live(p, ['cursedcollection'])) restore(q, 1 / 4);
		}
	} else if (p.ability === 'perfectblueprint' && move.pierced?.includes(foe)) {
		p.m.worldSlash = true;
		if (!p.m.planHealed) {
			restore(p, 1 / 8);
			p.m.planHealed = true;
		}
		for (const q of live(p, ['divinewheel'])) advance(q, move.type, foe);
	} else if (p.ability === 'perfectblueprint' && move.learned?.includes(foe)) {
		const plans: { foe: Pokemon, type: string }[] = p.m.plans ||= [];
		if (!plans.some(a => a.foe === foe && a.type === move.type)) plans.push({ foe, type: move.type });
	} else {
		return;
	}
	move.spentTechnique = true;
	display(p.side);
}
export function finishTechnique(source: Pokemon, move?: TechniqueMove | null) {
	if (!move?.wheelHits) return;
	for (const p of move.wheelHits) {
		if (p.hp) advance(p, move.type, source, move.convergenceAttack ? 2 : 1);
	}
	delete move.wheelHits;
}

export function techniqueFaint(p: Pokemon, source?: Pokemon | null, effect?: Effect | null) {
	if (p.ability === 'divinewheel') {
		for (const q of live(p, ['perfectblueprint'])) {
			q.m.legacy = [...new Set([...(q.m.legacy || []), ...wheel(p).filter(a => a.step === 4).map(a => a.type)])];
			q.m.worldSlash = true;
		}
	} else if (p.ability === 'perfectblueprint') {
		for (const q of live(p, ['divinewheel'])) {
			restore(q, 1 / 4);
			for (const a of wheel(q)) advance(q, a.type, a.attackers[0]);
		}
	} else if (p.ability === 'cursedcollection') {
		for (const q of live(p, infinity)) {
			if (q.m.honoured) continue;
			q.m.honoured = true;
			q.m.convergence = { Physical: true, Special: true, infinitySpent: false };
			restore(q, 1 / 4);
			if (q.status) q.cureStatus(!q.isActive);
			p.battle.add('-message', 'For the first time, the distance between them became infinite.');
			showInfinity(q);
		}
	}
	for (const side of p.battle.sides) {
		for (const q of side.pokemon) {
			if (!q.hp || q.ability !== 'cursedcollection' || (q.isActive && q.ignoringAbility())) continue;
			if (side === p.side && infinity.includes(p.ability) && !q.m.parade) {
				q.m.parade = true;
				q.m.paradeUntil = p.battle.turn + 2;
				q.m.curses = 3;
				restore(q, 1 / 4);
				p.battle.add('-message', 'A hundred curses marched beneath an empty sky.');
			} else {
				collect(q, q === source && effect?.effectType === 'Move' && !q.isAlly(p) ? 2 : 1);
			}
		}
		display(side);
	}
}
export function installFamilyTechniques(abilities: AbilityDataTable) {
	abilities.divinewheel = {
		...techniqueText.divinewheel, num: 34501, flags: {}, rating: 4,
		onDamage(damage, target, source, effect) {
			if (effect?.effectType === 'Weather') return false;
		},
	};
	abilities.perfectblueprint = { ...techniqueText.perfectblueprint, num: 34502, flags: {}, rating: 4 };
	abilities.cursedcollection = {
		...abilities.cursedbody, ...techniqueText.cursedcollection, num: 34503, rating: 4,
		onBasePower(power, p, target, move: TechniqueMove) {
			if (p.m.curses >= 3 && !move.uzumaki && ['Ghost', 'Dark'].includes(move.type) &&
				!(p.side.totalFainted && p.hasAbilityOrPassive('mourningvessel'))) return this.chainModify(1.2);
		},
	};
}
