import { ReadableAbilitySummaries } from './ability-readability';
import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';
import { RelicBeamMoves } from './relic-beam';

export const TechniqueText = {
	maximumoutput: {
		name: 'Maximum Output',
		shortDesc: 'Inner Focus. Beams, pulses and blasts gain 20%, or 50% after taking a hit.',
		desc: 'Inner Focus prevents flinching and Intimidate. Special moves ignore negative Sp. Atk stages. ' +
			'Beams, pulse moves and blasts have 1.2× power. Taking opposing attack damage readies 1.5× instead ' +
			'for the next such attack, at most every other turn. Focus Blast becomes Granite Blast, which ignores ' +
			'screens and uses the lower defense at Full Output.',
	},
	skyfold: {
		name: 'Sky Fold',
		shortDesc: 'Wind Power. Folds a ranged hit for 40% less damage and empowers the next attack.',
		desc: 'Includes Wind Power. The first single-target non-contact opposing attack deals 40% less damage. ' +
			'The next attack ignores screens and positive defensive stages. After two turns, a Flying or Psychic hit ' +
			'restores the guard. Psychic becomes Thin Ice Breaker, using the lower defense and breaking screens at ' +
			'110 power instead of 90 when empowered.',
	},
	thundergod: {
		name: 'Thunder God',
		shortDesc: 'Static. Contact builds charge. Discharge, then reach half HP for Mythical Beast Amber.',
		desc: 'Static. Contact gains 15% power and marks each foe once per move. Two marks polarize a foe ' +
			'(one if paralyzed). Both sides keep progress through switches. The next Electric hit on that foe ' +
			'cannot miss, gains 50% instead, resets marks and has a 30% paralysis chance. Thunder Punch becomes ' +
			'Lightning Rend and ignores Defense boosts on discharge. Once per battle after a discharge, at or below ' +
			'half HP, Mythical Beast Amber cures status and grants +1 Speed and higher offense for three turns. ' +
			'Electric moves cannot miss and gain 30% power (50% on discharge). No healing. Lose 1/8 HP each turn. ' +
			'Switching ends Amber.',
	},
};

function marker(name: string): ConditionDataTable[ID] {
	return {
		name, noCopy: true,
		onStart(holder) { this.add('-start', holder, name, '[silent]'); },
		onEnd(holder) { this.add('-end', holder, name, '[silent]'); },
	};
}

export const TechniqueConditions: ConditionDataTable = {
	fulloutput: marker('Full Output'),
	skyfoldguard: marker('Sky Fold Guard'),
	// The cooldown belongs to this field stay, including a Mega Evolution.
	skyfoldspent: {
		name: 'Sky Fold Spent', noCopy: true,
		onStart() { this.effectState.foldTurn = this.turn; },
	},
	distortedspace: marker('Distorted Space'),
	positivecharge: marker('Positive Charge'),
	polarized: marker('Polarized'),
	amberearned: marker('Amber Earned'),
	mythicalbeastamber: {
		...marker('Mythical Beast Amber'),
		onStart(holder) {
			this.effectState.stat = holder.getStat('atk') >= holder.getStat('spa') ? 'atk' : 'spa';
			this.effectState.turns = 3;
			this.add('-start', holder, 'Mythical Beast Amber', '[silent]');
			this.add('-message', holder.name + ' became a living bolt of lightning!');
			holder.cureStatus();
		},
		onModifyBoostPriority: 10,
		onModifyBoost(boosts) {
			const stat: 'atk' | 'spa' = this.effectState.stat;
			if (boosts[stat] !== undefined) boosts[stat] = Math.min(6, boosts[stat] + 1);
			if (boosts.spe !== undefined) boosts.spe = Math.min(6, boosts.spe + 1);
		},
		onTryHeal() { return false; },
		onResidualOrder: 28,
		onResidual(holder) {
			this.damage(holder.baseMaxhp / 8, holder, holder, this.effect);
			if (--this.effectState.turns === 0) holder.removeVolatile('mythicalbeastamber');
		},
	},
};

type TechniqueMove = ActiveMove & {
	fullOutput?: boolean, foldedBy?: Pokemon[], distortedSpace?: boolean,
	thunderHits?: Pokemon[], discharges?: Pokemon[],
};

function artillery(move: ActiveMove) {
	return move.category !== 'Status' && (move.flags.pulse || RelicBeamMoves.has(move.id) ||
		move.id.includes('beam') || move.id.includes('blast'));
}

function modifyOutput(move: TechniqueMove, holder: Pokemon) {
	if (move.category === 'Special') move.ignoreNegativeOffensive = true;
	if (holder.volatiles.fulloutput && (artillery(move) ||
		(holder.hasAbility('heavyartillery') && move.category !== 'Status' && move.flags.bullet))) move.fullOutput = true;
}

function readyOutput(this: Battle, damage: number, holder: Pokemon, foe: Pokemon, effect: Effect) {
	if (!holder.hp || damage <= 0 || effect.effectType !== 'Move' || !foe || holder.isAlly(foe)) return;
	const counter = holder.ability === 'heavyartillery' && holder.species.id === 'clawitzermega' &&
		holder.m.counterBatteryEntry !== holder.previouslySwitchedIn &&
		holder.getMoveHitData(effect).typeMod > 0;
	if (counter) {
		// A real switch resets the exception. Suppression and Haze do not.
		holder.m.counterBatteryEntry = holder.previouslySwitchedIn;
		this.add('-message', holder.name + ' activated Counter Battery!');
		holder.removeVolatile('artilleryfired');
		if (!holder.volatiles.artilleryreload) holder.addVolatile('artilleryreload', holder, this.effect);
	}
	if (holder.volatiles.fulloutput || (!counter && this.turn <= (holder.abilityState.outputTurn ?? -2) + 1)) return;
	if (holder.addVolatile('fulloutput')) {
		holder.abilityState.outputTurn = this.turn;
		this.add('-activate', holder, 'Full Output');
	}
}

function spendOutput(holder: Pokemon, move: TechniqueMove) {
	if (move.fullOutput) holder.removeVolatile('fulloutput');
}

function outputPower(this: Battle, power: number, holder: Pokemon, foe: Pokemon, move: TechniqueMove) {
	if (artillery(move)) return this.chainModify(move.fullOutput ? 1.5 : 1.2);
}

const skyFold: AbilityDataTable[ID] = {
	...TechniqueText.skyfold, num: 33982, rating: 4, flags: { breakable: 1 },
	onSourceModifyDamage(damage, foe, holder, move: TechniqueMove) {
		if (holder.isAlly(foe) || move.flags.contact ||
			(!holder.volatiles.skyfoldguard && !move.foldedBy?.includes(holder)) ||
			!['normal', 'adjacentFoe', 'any', 'randomNormal', 'scripted'].includes(move.target)) return;
		if (!move.foldedBy?.includes(holder)) (move.foldedBy ||= []).push(holder);
		return this.chainModify(0.6);
	},
	onAfterDamageApplied(damage, holder, foe, effect) {
		if (!damage || !holder.hp || !(effect as TechniqueMove).foldedBy?.includes(holder) ||
			!holder.removeVolatile('skyfoldguard')) return;
		holder.addVolatile('skyfoldspent');
		holder.addVolatile('distortedspace');
		this.add('-message', 'The sky twisted around ' + holder.name + '!');
	},
	onModifyMove(move: TechniqueMove, holder) {
		if (!holder.volatiles.distortedspace || move.category === 'Status') return;
		move.ignoreScreens = move.ignorePositiveDefensive = move.distortedSpace = true;
		if (move.name === 'Thin Ice Breaker') move.basePower = 110;
	},
	onTryMove(holder, target, move: TechniqueMove) {
		if (move.distortedSpace) holder.removeVolatile('distortedspace');
	},
	onSourceAfterDamageApplied(damage, foe, holder, move: TechniqueMove) {
		if (!damage || holder.isAlly(foe) || move.effectType !== 'Move') return;
		if (move.name === 'Thin Ice Breaker' && move.distortedSpace) {
			for (const screen of ['reflect', 'lightscreen', 'auroraveil']) foe.side.removeSideCondition(screen);
		}
		if (this.turn >= holder.volatiles.skyfoldspent?.foldTurn + 2 && this.movehasType(move, ['Flying', 'Psychic'])) {
			holder.removeVolatile('skyfoldspent');
			holder.addVolatile('skyfoldguard');
		}
	},
};

// Store the actual Pokémon, never its active slot. Only the badges are volatile.
interface Mark { foe: Pokemon; count: number }
function marks(holder: Pokemon): Mark[] {
	holder.m.thunderMarks ||= [];
	return holder.m.thunderMarks;
}
function level(holder: Pokemon, foe: Pokemon) {
	return marks(holder).find(entry => entry.foe === foe)?.count || 0;
}
function showMarks(foe: Pokemon, leaving?: Pokemon) {
	if (!foe.isActive || !foe.hp) return;
	const count = Math.max(0, ...foe.foes().map(p =>
		p !== leaving && p.hp && p.hasAbilityOrPassive('thundergod') ? level(p, foe) : 0));
	for (const [index, id] of ['positivecharge', 'polarized'].entries()) {
		if (count !== index + 1) foe.removeVolatile(id);
		else if (!foe.volatiles[id]) foe.addVolatile(id);
	}
}

function checkAmber(holder: Pokemon) {
	if (!holder.hp || !holder.isActive || !holder.m.amberEarned || holder.m.amberUsed) return;
	if (holder.hp * 2 > holder.maxhp) {
		if (!holder.volatiles.amberearned) holder.addVolatile('amberearned');
		return;
	}
	holder.m.amberUsed = true;
	holder.removeVolatile('amberearned');
	holder.addVolatile('mythicalbeastamber');
}

function discharging(holder: Pokemon, foe: Pokemon, move: TechniqueMove) {
	return move.type === 'Electric' && move.category !== 'Status' && level(holder, foe) === 2;
}

const thunderGod: AbilityDataTable[ID] = {
	...TechniqueText.thundergod, num: 33983, rating: 4, flags: {},
	onStart(holder) {
		for (const foe of holder.foes()) showMarks(foe);
		checkAmber(holder);
	},
	onEnd(holder) {
		for (const foe of holder.foes()) showMarks(foe, holder);
		holder.removeVolatile('amberearned');
		holder.removeVolatile('mythicalbeastamber');
	},
	onUpdate(holder) {
		checkAmber(holder);
		for (const { foe } of marks(holder)) showMarks(foe);
	},
	onSourceAccuracy(accuracy, foe, holder, move) {
		if (discharging(holder, foe, move) ||
			(move.type === 'Electric' && move.category !== 'Status' && holder.volatiles.mythicalbeastamber)) return true;
	},
	onModifyMove(move, holder, foe) {
		if (foe && move.name === 'Lightning Rend' && discharging(holder, foe, move)) move.ignorePositiveDefensive = true;
	},
	onBasePower(power, holder, foe, move: TechniqueMove) {
		if (discharging(holder, foe, move)) return this.chainModify(1.5);
		if (move.type === 'Electric' && holder.volatiles.mythicalbeastamber) return this.chainModify(1.3);
		if (move.flags.contact) return this.chainModify(1.15);
	},
	onSourceAfterDamageApplied(damage, foe, holder, move: TechniqueMove) {
		if (!damage || holder.isAlly(foe) || move.effectType !== 'Move' || move.category === 'Status' ||
			move.flags.futuremove || move.thunderHits?.includes(foe)) return;
		(move.thunderHits ||= []).push(foe);
		if (discharging(holder, foe, move)) {
			(move.discharges ||= []).push(foe);
		} else if (foe.hp && this.checkMoveMakesContact(move, holder, foe) && level(holder, foe) < 2) {
			const mark = marks(holder).find(entry => entry.foe === foe);
			const count = mark || foe.status === 'par' ? 2 : 1;
			if (mark) mark.count = count;
			else marks(holder).push({ foe, count });
			showMarks(foe);
			this.add('-activate', foe, count === 2 ? 'Polarized' : 'Positive Charge', `[of] ${holder}`);
		}
	},
	onAnyAfterAttackResolved(holder, target, move: TechniqueMove) {
		if (holder !== this.effectState.target || !move?.discharges?.length) return;
		for (const foe of move.discharges) {
			holder.m.thunderMarks = marks(holder).filter(entry => entry.foe !== foe);
			showMarks(foe);
			this.add('-activate', holder, 'ability: Thunder God', `[of] ${foe}`);
			if (foe.hp && !foe.status && this.randomChance(3, 10)) foe.trySetStatus('par', holder, this.effect);
		}
		delete move.discharges;
		holder.m.amberEarned = true;
		checkAmber(holder);
	},
};

export function installTechniques(abilities: AbilityDataTable) {
	const focus = abilities.innerfocus;
	abilities.maximumoutput = {
		...TechniqueText.maximumoutput, num: 33981, rating: 4, flags: { breakable: 1 },
		onTryBoost: focus.onTryBoost, onTryAddVolatile: focus.onTryAddVolatile,
		onModifyMove: modifyOutput, onBasePower: outputPower, onAfterDamageApplied: readyOutput,
		onTryMove(holder, target, move) { spendOutput(holder, move); },
	};
	const wind = abilities.windpower;
	abilities.skyfold = {
		...skyFold,
		onStart(holder) {
			wind.onStart!.call(this, holder);
			if (!holder.volatiles.skyfoldspent) holder.addVolatile('skyfoldguard');
		},
		onSideConditionStart: wind.onSideConditionStart, onTryHit: wind.onTryHit, onResidual: wind.onResidual,
	};
	// Only Mega Z retains the base form's stored guard and counterattack.
	for (const id of ['voidvoice', 'enviousshadow'] as const) {
		const start = abilities[id].onStart;
		abilities[id].onStart = function (holder) {
			for (const state of ['distortedspace', 'skyfoldguard', 'skyfoldspent']) holder.removeVolatile(state);
			start?.call(this, holder);
		};
	}
	const fold = abilities.skyfold;
	for (const id of ['argentdevotion'] as const) {
		const original = abilities[id];
		abilities[id] = {
			...original,
			...(original.shortDesc && !original.desc?.includes('Sky Fold') && {
				shortDesc: ReadableAbilitySummaries[id],
				desc: (original.desc || original.shortDesc) + ' Sky Fold: ' + TechniqueText.skyfold.desc,
			}),
			onStart(holder) {
				original.onStart?.call(this, holder);
				fold.onStart!.call(this, holder);
			},
			onTryHit(holder, source, move) {
				const result = typeof original.onTryHit === 'function' ?
					original.onTryHit.call(this, holder, source, move) : original.onTryHit;
				if (result !== undefined) return result;
				if (typeof fold.onTryHit === 'function') return fold.onTryHit.call(this, holder, source, move);
			},
			onSourceModifyDamage(damage, attacker, holder, move) {
				original.onSourceModifyDamage?.call(this, damage, attacker, holder, move);
				return fold.onSourceModifyDamage!.call(this, damage, attacker, holder, move);
			},
			onSourceAfterDamageApplied(damage, target, holder, move) {
				original.onSourceAfterDamageApplied?.call(this, damage, target, holder, move);
				fold.onSourceAfterDamageApplied!.call(this, damage, target, holder, move);
			},
			onAfterDamageApplied: fold.onAfterDamageApplied, onModifyMove: fold.onModifyMove,
			onTryMove: fold.onTryMove, onSideConditionStart: fold.onSideConditionStart, onResidual: fold.onResidual,
		};
	}
	abilities.thundergod = { ...thunderGod, onDamagingHit: abilities.static.onDamagingHit };

	// Keep Heavy Artillery's stronger pulse/bullet multiplier instead of multiplying both.
	const heavy = abilities.heavyartillery;
	const modify = heavy.onModifyMove!, power = heavy.onBasePower!, attempt = heavy.onTryMove!;
	heavy.onTryBoost = focus.onTryBoost;
	heavy.onTryAddVolatile = focus.onTryAddVolatile;
	heavy.onAfterDamageApplied = readyOutput;
	heavy.onModifyMove = function (move, holder, target) {
		modify.call(this, move, holder, target);
		modifyOutput(move, holder);
	};
	heavy.onBasePower = function (bp, holder, foe, move) {
		if (move.flags.pulse || move.flags.bullet) return power.call(this, bp, holder, foe, move);
		return outputPower.call(this, bp, holder, foe, move);
	};
	heavy.onTryMove = function (holder, target, move) {
		spendOutput(holder, move);
		return typeof attempt === 'function' ? attempt.call(this, holder, target, move) : attempt;
	};
}
