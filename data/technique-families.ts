import type { AbilityDataTable } from '../sim/dex-abilities';
import type { MoveDataTable } from '../sim/dex-moves';

export const techniqueText = {
	cursedcollection: {
		name: 'Cursed Collection',
		shortDesc: 'Cursed Body. Faints and disables build four curses for Maximum Uzumaki.',
		desc: 'Faints, successful Disables and allied Limitless charges or shield uses add a curse. Direct KOs add two. At 1 heal 1/16, at 2 take 15% less, at 3 gain 20% Ghost/Dark power (does not stack with boosted Mourning Vessel). At 4 Shadow Ball or Dark Pulse becomes Maximum Uzumaki. Pair with Limitless for shared healing and a single joint finisher.',
	},
};
export const techniqueMoves = {
	maximumuzumaki: {
		name: 'Maximum Uzumaki',
		shortDesc: 'Adaptive Ghost/Dark STAB. Clears positive boosts and drains 25%.',
	},
	unbounduzumaki: {
		name: 'Unbound Uzumaki',
		shortDesc: 'Clears boosts first, ignores abilities and restores allied Infinity.',
	},
};
export function installFamilyTechniqueMoves(moves: MoveDataTable) {
	moves.maximumuzumaki = {
		...techniqueMoves.maximumuzumaki, num: 34502, type: 'Ghost', basePower: 145, accuracy: 100,
		isNonstandard: 'Custom', category: 'Special', pp: 5, priority: 0, target: 'normal',
		flags: { protect: 1, adaptivecategory: 1, pulse: 1, bullet: 1 }, drain: [1, 4],
	};
	moves.unbounduzumaki = {
		...moves.maximumuzumaki, ...techniqueMoves.unbounduzumaki, num: 34503, basePower: 165, ignoreAbility: true,
	};
}

type TechniqueMove = ActiveMove & {
	convergenceAttack?: boolean, purple?: boolean, uzumaki?: boolean, unbound?: boolean,
	spentTechnique?: boolean, clearedTarget?: Pokemon, covered?: Pokemon[], crossfire?: Pokemon[],
};
type Group = Side & { reunionSpent?: boolean };
const infinity = ['insight', 'coldlogic', 'limitless'];
const collectors = ['cursedcollection', 'reapersgrip'];
const roles = [...infinity, ...collectors];

function live(p: Pokemon, ids: string[]) {
	return p.side.pokemon.filter(q => q !== p && q.hp && ids.includes(q.ability) && (!q.isActive || !q.ignoringAbility()));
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
		return !!p.m.honoured || live(p, collectors).some(full);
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
	if (collectors.includes(p.ability) && full(p) && ['shadowball', 'darkpulse'].includes(id) && !p.ignoringAbility()) {
		return joint(p) ? 'Unbound Uzumaki' : 'Maximum Uzumaki';
	}
}
function display(side: Side) {
	for (const p of side.active) {
		if (!p?.hp || (!roles.includes(p.ability) && !p.m.techDisplay)) continue;
		let args: string[] = [];
		if (collectors.includes(p.ability) && p.m.curses) {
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
	if (roles.includes(p.ability)) display(p.side);
}
export function techniqueResistance(p: Pokemon, foe: Pokemon, move: TechniqueMove, mod: number) {
	if (mod < 0 && p.m.paradeUntil >= p.battle.turn && collectors.includes(p.ability) &&
		!p.ignoringAbility() && !p.isAlly(foe) && ['Ghost', 'Dark'].includes(move.type)) return 0;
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
	if (p?.hp && collectors.includes(p.ability) && !p.isAlly(foe) && !p.ignoringAbility()) collect(p);
}
export function chargeInventory(p: Pokemon) {
	for (const ally of live(p, collectors)) collect(ally);
}
export function releaseInfinity(p: Pokemon, move: TechniqueMove) {
	p.m.convergence.infinitySpent = false;
	delete p.m.freeInfinity;
	if (joint(p)) {
		const ally = live(p, collectors).find(full);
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
	return live(p, collectors).length > 0;
}

// Apply before Focus Sash and Sturdy. Track distinct attackers rather than individual hits.
export function techniqueDamage(p: Pokemon, source: Pokemon, move: TechniqueMove, amount: number) {
	if (!roles.includes(p.ability) || p.ignoringAbility()) return amount;
	const b = p.battle;
	const collector = collectors.includes(p.ability);
	if (collector && p.m.curses >= 2) amount = b.modify(amount, 0.85);
	const allies = live(p, collector ? infinity : collectors).filter(q => q.isActive);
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
	if (collector) {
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
export function techniqueHit(p: Pokemon, foe: Pokemon, move: TechniqueMove) {
	if (move.spentTechnique) return;
	if (move.uzumaki) {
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
	} else if (move.convergenceAttack && infinity.includes(p.ability)) {
		if (paired(p)) restore(p, 1 / 8);
		if (move.purple) {
			for (const id of ['reflect', 'lightscreen', 'auroraveil']) foe.side.removeSideCondition(id);
			for (const q of live(p, collectors)) restore(q, 1 / 4);
		}
	} else {
		return;
	}
	move.spentTechnique = true;
	display(p.side);
}
export function techniqueFaint(p: Pokemon, source?: Pokemon | null, effect?: Effect | null) {
	if (collectors.includes(p.ability)) {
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
			if (!q.hp || !collectors.includes(q.ability) || (q.isActive && q.ignoringAbility())) continue;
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
	abilities.cursedcollection = {
		...abilities.cursedbody, ...techniqueText.cursedcollection, num: 34503, rating: 4,
		onBasePower(power, p, target, move: TechniqueMove) {
			if (p.m.curses >= 3 && !move.uzumaki && ['Ghost', 'Dark'].includes(move.type) &&
				!(p.side.totalFainted && p.hasAbilityOrPassive('mourningvessel'))) return this.chainModify(1.2);
		},
	};
	const grip = abilities.reapersgrip;
	const { onDamagingHit, onSourceDamagingHit } = grip;
	const collection = abilities.cursedcollection;
	grip.onDamagingHit = function (damage, target, source, move) {
		onDamagingHit?.call(this, damage, target, source, move);
		collection.onDamagingHit!.call(this, damage, target, source, move);
	};
	grip.onFaint = collection.onFaint;
	grip.onBasePower = collection.onBasePower;
	grip.onSourceDamagingHit = function (damage, target, source, move: TechniqueMove) {
		// Uzumaki already drains a quarter, even when it chooses Ghost.
		if (!move.uzumaki) onSourceDamagingHit?.call(this, damage, target, source, move);
	};
	grip.shortDesc = gripSummary;
	grip.desc = (grip.desc || '') + ' ' + techniqueText.cursedcollection.desc;
}
export const gripSummary = 'Misaligned Stars + Cursed Collection. Haunted Aura. Ghost hits drain 25%.';
