import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';
import { CourtText, courtDescriptions } from './court-text';
import { addIce } from './spirit-contracts';

const roles: Record<string, string> = {
	lastcolour: 'captive', voidvoice: 'captive', argentdevotion: 'captive',
	colourlessking: 'king', azureflash: 'azure', shadowretainer: 'shadow',
	frozenpromise: 'ice', mourningsnow: 'ice', auroradomain: 'ice',
	loyalattendant: 'attendant', uncheckedassault: 'attendant',
};
function role(p: Pokemon) {
	return roles[p.ability] && !p.ignoringAbility() ? roles[p.ability] : '';
}
function guard(r: string) {
	return r === 'azure' || r === 'shadow';
}
function count(members: string[]) {
	return Number(members.some(guard)) + Number(members.includes('ice')) + Number(members.includes('attendant'));
}
interface Court {
	points: number;
	checkmate?: boolean;
	coldUntil?: number;
	complete: boolean;
	marks: Pokemon[];
	rescued?: boolean;
	shield?: boolean;
	cleansed?: boolean;
	last?: boolean;
	supportTurn?: number;
	comeback?: boolean;
	spending?: boolean;
}
function court(side: Side) {
	const team = side as Side & { court?: Court };
	if (!team.court) {
		const chosen = side.pokemon.map(p => roles[p.battle.toID(p.set.ability)]);
		const complete = chosen.includes('king') && count(chosen) === 3;
		team.court = { points: complete ? 2 : 0, complete, marks: [] };
	}
	return team.court;
}
function living(side: Side) {
	return side.pokemon.filter(p => p.hp && roles[p.ability] && (!p.isActive || role(p)));
}
function kinds(side: Side) {
	return living(side).map(p => roles[p.ability]);
}
function has(p: Pokemon, kind: string) {
	return kinds(p.side).includes(kind);
}
function marked(p: Pokemon, foe: Pokemon) {
	return court(p.side).marks.includes(foe);
}
export function courtPierces(p: Pokemon, foe: Pokemon) {
	return !!roles[p.ability] && !!role(p) && court(p.side).points >= 3 && marked(p, foe);
}
export function orderPower(p: Pokemon) {
	return court(p.side).last ? 105 : 55 + 15 * count(kinds(p.side));
}

function display(side: Side) {
	const c = court(side);
	const active = kinds(side);
	for (const p of side.active) {
		if (!p?.hp) continue;
		const r = role(p);
		const shown = r && active.includes('king') && (active.some(k => k !== 'king') || c.last);
		const relay = guard(r) && p.m.splitSecondTurn;
		const colour = r === 'captive' && p.m.lastColour;
		const args = [
			'[points] ' + String(c.points), '[role] ' + r, '[live] ' + [...new Set(active)].join(','),
			'[last] ' + (c.last ? '1' : '0'), '[shield] ' + (c.shield ? '1' : '0'),
			...(relay ? ['[relay] 1'] : []),
			...(colour ? ['[mercy] ' + colour.bonus, '[final] ' + (colour.final ? '1' : '0')] : []),
			'[sword] ' + (p.m.dreamSword ? 'Masayume' : 'Murasame'),
		];
		const stamp = shown || relay || colour || r === 'azure' || (r && c.shield) ? args.join('|') : '';
		if ((p.m.courtDisplay || '') === stamp) continue;
		p.m.courtDisplay = stamp;
		if (stamp) p.battle.add('-start', p, 'Colourless Court', '[silent]', ...args);
		else p.battle.add('-end', p, 'Colourless Court', '[silent]');
	}
}

function heal(p: Pokemon, source: Pokemon, divisor: number) {
	if (!p.hp || p.hp === p.maxhp) return false;
	const amount = Math.floor(p.baseMaxhp / divisor);
	return !!(p.isActive ? p.battle.heal(amount, p, source, source.getAbility()) :
		p.heal(amount, source, source.getAbility()));
}
function earn(p: Pokemon, n = 1) {
	const c = court(p.side);
	if (c.spending || c.last || c.points >= 4 || !has(p, 'king') || !kinds(p.side).some(k => k !== 'king')) return;
	if (!c.points) {
		const king = living(p.side).find(q => roles[q.ability] === 'king');
		if (king) heal(king, king, 8);
	}
	c.points = Math.min(4, c.points + n);
	display(p.side);
}

function support(p: Pokemon) {
	const c = court(p.side);
	if (c.spending || c.supportTurn === p.battle.turn) return;
	c.supportTurn = p.battle.turn;
	earn(p);
}

function succession(p: Pokemon) {
	if (!p.m.succession || role(p) !== 'captive' || !p.isActive || !p.hp) return;
	delete p.m.succession;
	heal(p, p, 4);
	p.battle.boost(p.getStat('atk') >= p.getStat('spa') ? { atk: 1 } : { spa: 1 }, p, p, p.getAbility());
	p.battle.add('-message', p.name + ' carries on the fallen King’s will!');
}

export const CourtConditions: ConditionDataTable = {
	courtcheckmate: {
		name: 'Checkmate', duration: 2, noCopy: true,
		onStart(p) { this.add('-message', p.name + ' is trapped by Checkmate through the next turn!'); },
		onTrapPokemon(p) { p.tryTrap(); },
	},
	courtmark: {
		name: 'Court Mark', noCopy: true,
		onStart(p) { this.add('-start', p, 'Court Mark', '[silent]'); },
		onEnd(p) { this.add('-end', p, 'Court Mark', '[silent]'); },
	},
	shadowclone: {
		name: 'Shadow Clone', noCopy: true,
		onStart(p) { this.add('-start', p, 'Shadow Clone', '[silent]'); },
		onSourceModifyDamage(d, foe, p, move) {
			if (move.effectType === 'Move' && !foe.isAlly(p)) this.chainModify(0.75);
		},
		onAfterDamageApplied(d, p, foe, move) {
			if (d && move.effectType === 'Move' && !foe.isAlly(p)) {
				if (role(p)) support(p);
				p.removeVolatile('shadowclone');
			}
		},
		onEnd(p) { this.add('-end', p, 'Shadow Clone', '[silent]'); },
	},
	colourlessend: {
		name: 'Colourless End', noCopy: true, duration: 3,
		onModifyMove(move) { move.ignoreAbility = true; },
		onStart(p) { this.add('-start', p, 'Colourless End', '[silent]'); },
		onEnd(p) { this.add('-end', p, 'Colourless End', '[silent]'); },
	},
};

export function outgoingCourt(old: Pokemon | null, forced: boolean) {
	if (!old?.hp || forced) return;
	const echo = old.abilityState.huskEcho && old.hasAbility('huskecho');
	return { old, echo, kind: role(old), clone: old.m.courtPivot, blade: old.m.azureHit };
}
export function courtSwitch(p: Pokemon) {
	const from: ReturnType<typeof outgoingCourt> = p.m.courtFrom;
	delete p.m.courtFrom;
	if (!p.hp) return;
	if (p.foes().some(foe => marked(foe, p))) p.addVolatile('courtmark');
	if (from?.echo) heal(p, from.old, p.species.id === 'ninjask' ? 4 : 8);
	if (from?.kind === 'shadow' && from.clone) p.addVolatile('shadowclone');
	if (from?.kind === 'attendant' && heal(p, from.old, 8)) {
		if (role(p)) support(p);
		if (p.battle.field.isTerrain('bewitchedwoodsterrain') && Object.values(p.boosts).some(n => n < 0)) {
			for (const stat of Object.keys(p.boosts) as BoostID[]) if (p.boosts[stat] < 0) p.boosts[stat] = 0;
			p.battle.add('-clearnegativeboost', p, '[from] ability: Loyal Attendant');
		}
	}
	if (from?.kind === 'shadow' && from.clone && p.battle.field.isTerrain('chessboardterrain')) {
		for (const trap of ['trapped', 'partiallytrapped', 'meanlook']) p.removeVolatile(trap);
		p.trapped = false;
	}
	const incoming = role(p);
	if (!incoming) return;
	succession(p);
	if (guard(incoming) && from?.kind === 'king') p.m.coverTurn = p.battle.turn;
	if (role(p) === 'shadow' && from?.kind === 'azure' && from.blade) heal(p, p, 8);
	if (role(p) === 'king' && p.m.loneKing) finishKing(p);
	if (role(p) === 'ice' && p.m.courtIce) {
		addIce(p.battle, p, p.m.courtIce);
		delete p.m.courtIce;
	}
	display(p.side);
}
function finishKing(p: Pokemon) {
	delete p.m.loneKing;
	if (p.status) p.cureStatus();
	heal(p, p, 3);
	if (p.addVolatile('colourlessend') && p.battle.field.isTerrain('newworldterrain')) {
		p.volatiles.colourlessend.duration = 4;
	}
	p.battle.add('-message', 'A world without colour. The King stands alone!');
}

export function courtFaint(p: Pokemon) {
	for (const side of p.battle.sides) {
		const c = court(side);
		if (c.marks.includes(p)) c.marks = c.marks.filter(q => q !== p);
	}
	const r = roles[p.ability];
	const c = court(p.side);
	const survivors = living(p.side);
	const live = kinds(p.side);
	// Bank a single wind even on the bench. Snapshot Loyalty before the King clears it.
	const final = r === 'king' && !live.includes('king');
	for (const ally of survivors) {
		if (roles[ally.ability] !== 'captive' || ally.m.lastColour?.final) continue;
		ally.m.lastColour = { bonus: 30 + (final ? c.points * 10 : 0), final };
		if (final && !c.comeback) {
			c.comeback = true;
			ally.m.succession = true;
			succession(ally);
		}
	}
	if (p.m.courtSacrifice) earn(p, 2);
	if (!r) {
		if (live.includes('captive')) display(p.side);
		return;
	}
	if (r === 'king' && !live.includes('king')) {
		c.points = 0;
		for (const foe of c.marks) if (foe.isActive) foe.removeVolatile('courtmark');
		c.marks = [];
		for (const ice of survivors.filter(q => roles[q.ability] === 'ice')) {
			if (ice.volatiles.beastoftheend) ice.volatiles.beastoftheend.duration! += 2;
			else if (ice.isActive) addIce(p.battle, ice, 3);
			else ice.m.courtIce = 3;
		}
	} else if (r !== 'king' && !(guard(r) ? live.some(guard) : live.includes(r))) {
		if (r === 'ice' && p.battle.field.isTerrain('coldeclipseterrain')) c.coldUntil = p.battle.turn + 1;
		if (r !== 'captive' && !p.m.courtSacrifice) c.points = Math.max(0, c.points - 1);
		if (c.complete && !c.last && live.length === 1 && live[0] === 'king') {
			c.last = true;
			c.points = 0;
			const king = survivors[0];
			if (king.isActive) finishKing(king);
			else king.m.loneKing = true;
		}
	}
	delete p.m.courtSacrifice;
	display(p.side);
}

export function glaciationStep(p: Pokemon, old: number, next: number) {
	if (old < 1 && next >= 1) heal(p, p, 8);
	if (old < 2 && next >= 2) {
		court(p.side).shield = true;
		display(p.side);
	}
}
function disable(p: Pokemon, foe: Pokemon) {
	if (!foe.hp || !foe.m.courtAttack || foe.volatiles.disable) return false;
	if (!foe.addVolatile('disable', p, p.battle.dex.abilities.get('shadowretainer'))) return false;
	if (p.battle.field.isTerrain('bewitchedwoodsterrain')) foe.volatiles['disable' as ID].duration!++;
	return true;
}

function purge(p: Pokemon, foe: Pokemon, r: string) {
	const c = court(p.side);
	c.points = c.complete ? 1 : 0;
	p.battle.add('-activate', p, 'ability: ' + p.getAbility().name, 'Purge');
	c.spending = true;
	if (r === 'king') {
		const cleared: SparseBoostsTable = {};
		for (const stat of Object.keys(foe.boosts) as BoostID[]) if (foe.boosts[stat] > 0) cleared[stat] = 0;
		foe.setBoost(cleared);
		p.battle.add('-clearpositiveboost', foe, p, 'ability: Colourless King');
	} else if (r === 'captive' && foe.hp) {
		p.battle.boost({ atk: -1, spa: -1 }, foe, p, p.getAbility());
	} else if (r === 'shadow') {
		disable(p, foe);
	} else if (r === 'ice') {
		if (foe.hp) foe.trySetStatus('frz', p, p.getAbility());
	} else if (r === 'attendant') {
		for (const member of living(p.side)) heal(member, p, 4);
	}
	if (foe.hp && c.complete && !c.checkmate && p.battle.field.isTerrain('chessboardterrain')) {
		c.checkmate = true;
		foe.addVolatile('courtcheckmate', p);
	}
	if (c.complete && !c.cleansed) {
		c.cleansed = true;
		for (const ally of p.side.pokemon) if (ally.hp && ally.status) ally.cureStatus();
	}
	c.spending = false;
	display(p.side);
}

type CourtMove = ActiveMove & {
	courtHits?: Pokemon[], courtSpent?: boolean, courtReady?: boolean, swordUsed?: boolean,
	colourWind?: { bonus: number, final: boolean },
};
// Undefined until granted, then a turn number until spent (0). Switches preserve both states.
function splitSecond(p: Pokemon, r: string) {
	const ally = r === 'azure' && p.species.id === 'ninjask' ? 'shedinja' :
		r === 'shadow' && p.species.id === 'shedinja' ? 'ninjask' : '';
	if (!ally) return;
	for (const partner of living(p.side)) {
		if (partner.species.id !== ally || partner.m.splitSecondTurn !== undefined ||
			partner.ability !== (ally === 'ninjask' ? 'azureflash' : 'shadowretainer')) continue;
		partner.m.splitSecondTurn = p.battle.turn + 1;
		if (partner.isActive) display(p.side);
	}
}
function relayReady(p: Pokemon, move: ActiveMove) {
	if (!p.m.splitSecondTurn || p.battle.turn < p.m.splitSecondTurn || move.isZ || move.isMax) return false;
	return (p.species.id === 'ninjask' && p.ability === 'azureflash' && move.id === 'nightslash') ||
		(p.species.id === 'shedinja' && p.ability === 'shadowretainer' && move.id === 'uturn');
}
function spendRelay(p: Pokemon, target: Pokemon, move: ActiveMove) {
	if (!relayReady(p, move)) return;
	p.m.splitSecondTurn = 0;
	display(p.side);
}
function landed(p: Pokemon, foe: Pokemon, move: CourtMove, r: string) {
	const c = court(p.side);
	const turn = p.battle.turn;
	const alreadyMarked = marked(p, foe);
	// Never build and spend on the same spread or multi-hit attack.
	move.courtReady ??= c.points === 4;
	if (r === 'king' && !alreadyMarked && foe.hp &&
		c.marks.length < ((c.complete || p.battle.field.isTerrain('chessboardterrain')) &&
			p.battle.gameType === 'doubles' ? 2 : 1)) {
		c.marks.push(foe);
		foe.addVolatile('courtmark', p);
		earn(p);
	}
	splitSecond(p, r);
	if (r === 'azure') p.m.azureHit = true;
	if (p.battle.field.isTerrain('chessboardterrain') && marked(p, foe) && foe.hp &&
		r === 'ice' && move.type === 'Ice' && !p.abilityState.chessIce) {
		p.abilityState.chessIce = true;
		p.battle.boost({ spe: -1 }, foe, p, p.getAbility());
	}
	if (r === 'azure' && move.flags.slicing && !move.swordUsed) {
		move.swordUsed = true;
		p.m.dreamSword = !p.m.dreamSword;
		if (p.m.avenge === foe) delete p.m.avenge;
		display(p.side);
	}
	if (r === 'shadow') {
		if (move.selfSwitch) p.m.courtPivot = true;
		if (!p.m.retainerSpent && foe.m.courtVictims?.some((q: Pokemon) => q.side === p.side && q !== p)) {
			if (disable(p, foe)) p.m.retainerSpent = true;
		}
	}
	if (r === 'captive' && move.flags.wind && !move.flags.futuremove) {
		if (move.colourWind && move.colourWind === p.m.lastColour) {
			delete p.m.lastColour;
			display(p.side);
		}
		if (!move.courtReady && alreadyMarked && foe.hp && p.m.colourTurn !== turn) {
			p.m.colourTurn = turn;
			p.battle.boost(foe.getStat('atk') >= foe.getStat('spa') ? { atk: -1 } : { spa: -1 }, foe, p, p.getAbility());
		}
	}
	if (alreadyMarked && move.courtReady && !move.courtSpent && (r !== 'azure' || move.flags.slicing)) {
		move.courtSpent = true;
		purge(p, foe, r);
	} else if (alreadyMarked && !move.courtSpent && p.m.loyaltyTurn !== turn) {
		p.m.loyaltyTurn = turn;
		earn(p);
	}
}

export function courtHit(p: Pokemon, foe: Pokemon, move: CourtMove, damage: number) {
	if (p.isAlly(foe) || move.category === 'Status') return;
	if (foe.side.pokemon.some(q => q.ability === 'shadowretainer' && q.hp)) {
		const victims: Pokemon[] = p.m.courtVictims ||= [];
		if (!victims.includes(foe)) victims.push(foe);
		p.m.courtAttack = move.id;
	}
	const defender = role(foe);
	if (defender) {
		const c = court(foe.side);
		if (c.shield) {
			support(foe);
			c.shield = false;
			display(foe.side);
		}
		if (defender === 'shadow') foe.m.shadowHit = true;
		if (defender === 'king') {
			for (const q of living(foe.side)) if (q.ability === 'azureflash') q.m.avenge = p;
		}
		if (foe.m.coverTurn === p.battle.turn) {
			delete foe.m.coverTurn;
			if (foe.hp) support(foe);
			else foe.m.courtSacrifice = true;
		}
		if (foe.hp && foe.hp * 2 <= foe.maxhp && (foe.hp + damage) * 2 > foe.maxhp && !foe.m.courtHalf) {
			foe.m.courtHalf = true;
			for (const q of living(foe.side)) {
				if (q === foe || roles[q.ability] !== 'ice' || q.m.puckUsed) continue;
				if (q.isActive) addIce(p.battle, q, 1);
				else q.m.courtIce = (q.m.courtIce || 0) + 1;
			}
		}
	}
	const r = role(p);
	if (!r || move.courtHits?.includes(foe)) return;
	(move.courtHits ||= []).push(foe);
	landed(p, foe, move, r);
}

export function devotion(p: Pokemon) {
	const hurt = living(p.side).filter(q => q.hp < q.maxhp).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp);
	if (hurt.length && heal(hurt[0], p, 8) && hurt[0] !== p) support(p);
}
export function passage(p: Pokemon, foe: Pokemon) {
	if (!marked(p, foe)) return;
	for (const id of ['spikes', 'stealthrock', 'toxicspikes', 'stickyweb', 'gmaxsteelsurge']) {
		if (p.side.removeSideCondition(id)) p.battle.add('-sideend', p.side, p.battle.dex.conditions.get(id));
	}
}

export function installCourt(a: AbilityDataTable) {
	a.huskecho = { ...CourtText.huskecho, num: 34406, rating: 2, flags: {} };
	a.lastcolour = { ...CourtText.lastcolour, num: 34405, rating: 4, flags: {} };
	for (const id of ['lastcolour', 'argentdevotion', 'voidvoice'] as const) {
		const ability = a[id];
		const priorBoost = ability.onTryBoost;
		ability.onTryBoost = function (boost, p, foe, effect) {
			const result = a.clearbody.onTryBoost!.call(this, boost, p, foe, effect);
			return priorBoost?.call(this, boost, p, foe, effect) ?? result;
		};
		const modify = ability.onModifyMove;
		const power = ability.onBasePower;
		const residual = ability.onResidual;
		ability.onModifyMove = function (move: CourtMove, p, foe) {
			modify?.call(this, move, p, foe);
			if (!move.flags.wind || move.category === 'Status' || move.flags.futuremove) return;
			move.ignoreScreens = move.infiltrates = true;
			if (move.name === 'Severing Gale' && foe && marked(p, foe)) move.basePower = 100;
			// Snapshot once so both targets of a spread move receive the same boost.
			move.colourWind = p.m.lastColour;
			if (move.colourWind?.final) move.ignorePositiveDefensive = true;
		};
		ability.onBasePower = function (bp, p, foe, move: CourtMove) {
			if (move.colourWind && !p.isAlly(foe)) this.chainModify((100 + move.colourWind.bonus) / 100);
			return power?.call(this, bp, p, foe, move);
		};
		ability.onResidualOrder ??= 5;
		ability.onResidual = function (p) {
			residual?.call(this, p);
			if (has(p, 'king')) heal(p, p, 16);
		};
	}
	a.colourlessking = {
		...a.frisk, ...CourtText.colourlessking, num: 34401, rating: 4,
		onModifyPriority(priority, p, foe, move) {
			if (count(kinds(p.side)) === 3) return a.prankster.onModifyPriority!.call(this, priority, p, foe, move);
		},
		onSetStatus(status, p) {
			if (has(p, 'ice') || ((court(p.side).coldUntil ?? -1) >= this.turn && this.field.isTerrain('coldeclipseterrain'))) {
				return false;
			}
		},
		onTryBoost(boost, p, source) {
			if (!source || p.isAlly(source) || !has(p, 'captive')) return;
			if ((boost.atk || 0) < 0) delete boost.atk;
			if ((boost.spa || 0) < 0) delete boost.spa;
		},
		onBasePower(bp, p) {
			if (has(p, 'azure')) this.chainModify(1.15);
		},
		onResidualOrder: 5,
		onResidual(p) {
			if (has(p, 'attendant')) heal(p, p, 16);
		},
		onDamagePriority: -100,
		onDamage(damage, p, foe, effect) {
			if (effect?.effectType !== 'Move' || !foe || p.isAlly(foe) || damage < p.hp || court(p.side).rescued) return;
			const cost = this.field.isTerrain('chessboardterrain') ? 8 : 4;
			const ally = living(p.side).find(q => roles[q.ability] === 'attendant' && q.hp > Math.floor(q.baseMaxhp / cost));
			if (!ally) return;
			court(p.side).rescued = true;
			ally.damage(Math.max(1, Math.floor(ally.baseMaxhp / cost)), ally, ally.getAbility());
			this.add('-activate', p, 'ability: Loyal Attendant');
			if (ally.isActive) this.add('-damage', ally, ally.getHealth, '[from] ability: Loyal Attendant');
			support(p);
			return Math.max(1, this.modify(damage, 0.75));
		},
	};
	a.azureflash = {
		...a.sharpness, ...CourtText.azureflash, num: 34402, rating: 4,
		onTryMove: spendRelay,
		onModifyPriority(pri, p, target, move) {
			if (relayReady(p, move) || (move.flags.slicing && target && p.m.avenge === target)) return pri + 1;
		},
		onModifyMove(move, p, foe) {
			if (!move.flags.slicing) return;
			const ready = foe && marked(p, foe) && court(p.side).points === 4;
			if (!p.m.dreamSword || ready) {
				move.infiltrates = true;
				move.ignoreScreens = true;
			}
			if (p.m.dreamSword || ready) {
				move.accuracy = true;
				move.ignorePositiveDefensive = true;
			}
			if (ready) move.willCrit = true;
			if (foe?.volatiles.disable?.sourceEffect?.id === 'shadowretainer') move.critRatio = (move.critRatio || 1) + 1;
		},
	};
	a.shadowretainer = {
		...a.infiltrator, ...CourtText.shadowretainer, num: 34403, rating: 4,
		onTryMove: spendRelay,
		onModifyPriority(pri, p, target, move) {
			if (relayReady(p, move)) return pri + 1;
		},
	};
	a.loyalattendant = { ...a.naturalcure, ...CourtText.loyalattendant, num: 34404, rating: 4 };
	a.uncheckedassault.onSwitchOut = a.naturalcure.onSwitchOut;
	for (const id of ['uncheckedassault', 'loyalattendant'] as const) {
		const update = a[id].onUpdate;
		a[id].onUpdate = function (p) {
			update?.call(this, p);
			if (p.hp && p.hp * 2 < p.maxhp && !p.m.attendantBeast) {
				p.m.attendantBeast = true;
				this.boost({ spe: 1 }, p, p, this.effect);
			}
		};
	}
	a.loyalattendant.onBasePower = function (bp, p, foe, move) {
		if (p.m.attendantBeast && move.flags.contact) this.chainModify(1.2);
	};
	for (const key of Object.keys(roles)) {
		const ability = a[key as ID];
		const initial = ability.onStart;
		const prior = ability.onSourceModifyDamage;
		const immunity = ability.onImmunity;
		const priorHeal = ability.onSourceHeal;
		ability.onSourceHeal = function (amount, target, source, effect) {
			priorHeal?.call(this, amount, target, source, effect);
			if (amount && source && source !== target && target.isAlly(source) && role(target)) support(source);
		};
		ability.onStart = function (p) {
			initial?.call(this, p);
			display(p.side);
		};
		ability.onImmunity = function (type, p) {
			if (type === 'hail' && ((this.field.isTerrain('coldeclipseterrain') && has(p, 'ice')) ||
				(key === 'colourlessking' && has(p, 'ice')) ||
				p.side.active.some(q => q?.hp && q.volatiles.beastoftheend))) return false;
			return immunity?.call(this, type, p);
		};
		ability.onSourceModifyDamage = function (d, foe, p, move) {
			const priorResult = prior?.call(this, d, foe, p, move);
			if (!p.isAlly(foe) && move.effectType === 'Move') {
				const c = court(p.side);
				if (c.shield) this.chainModify(0.75);
				if (key === 'shadowretainer' && !p.m.shadowHit) this.chainModify(0.75);
				if (key === 'colourlessking') {
					if (has(p, 'shadow')) this.chainModify(0.85);
					if (marked(p, foe)) this.chainModify(0.9);
				}
				if (c.points >= 2 && marked(p, foe)) this.chainModify(0.9);
			}
			return priorResult;
		};
	}
	courtDescriptions(a);
}
