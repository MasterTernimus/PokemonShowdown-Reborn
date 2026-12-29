import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

const shared = ' Both stars last 3 turns, survive switches and are spent on one attack by a Shattered Stardom member. ' +
	'Using a teammate’s star heals the user by 1/8 HP. Stars do not stack or flip automatically.';
const white = ' White Star reduces incoming damage by 25%.';
const black = ' Black Star boosts attack power by 25%.';
export const StarText = {
	perfectidol: {
		name: 'Perfect Idol',
		shortDesc: 'Dazzling + Wonder Skin. Sound STAB. First sound hit per entry creates White Star.',
		desc: 'Dazzling + Wonder Skin. Damaging sound moves gain STAB. First sound hit on a foe per entry creates White Star. ' +
			'Alluring Voice becomes Starlit Lie.' + white + shared,
	},
	finalcut: {
		name: 'Final Cut',
		shortDesc: 'Infiltrator + Super Luck. First foe boost or hit taken per entry creates Black Star.',
		desc: 'Infiltrator + Super Luck. Once per entry, a foe raising a stat or directly damaging you creates Black Star. ' +
			'Dark Pulse becomes Curtain Fall.' + black + shared,
	},
	idolslegacy: {
		name: "Idol's Legacy",
		shortDesc: 'Competitive + Own Tempo. White Star on first super-effective hit or replacing a fallen ally.',
		desc: 'Competitive + Own Tempo. Create White Star on the first super-effective hit against a foe per entry ' +
			'and when replacing a fainted ally. Dazzling Gleam becomes Rising Star.' + white + shared,
	},
	blackenedresolve: {
		name: 'Blackened Resolve',
		shortDesc: 'Inner Focus + Frisk. Black Star on switching into an attack or replacing a fallen ally.',
		desc: 'Inner Focus + Frisk. Create Black Star when directly hit by a foe on the turn you switch in ' +
			'or when replacing a fainted ally. Psychic becomes Dead Reckoning.' + black + shared,
	},
};

type Star = 'whitestar' | 'blackstar';
const members = Object.keys(StarText);
function createStar(user: Pokemon, id: Star) {
	if (!user.hp || user.side.getSideCondition(id)) return;
	user.side.addSideCondition(id, user, user.getAbility());
}

function firstTrigger(user: Pokemon, id: Star) {
	if (user.m.starTriggered) return;
	user.m.starTriggered = true;
	createStar(user, id);
}

// Only spend after actual damage. Spread moves and multi-hit moves share one star.
type StarMove = ActiveMove & {
	starHits?: { id: Star, user: Pokemon, creator: Pokemon }[],
	risingKO?: boolean,
};
function recordStar(id: Star, user: Pokemon, move: StarMove) {
	const creator = user.side.getSideConditionData(id)?.source;
	if (!creator || move.starHits?.some(hit => hit.user === user && hit.id === id)) return;
	(move.starHits ||= []).push({ id, user, creator });
}
export function settleStars(battle: Battle, attacker: Pokemon, move?: StarMove | null) {
	if (!move) return;
	if (move.risingKO && attacker.hp) battle.heal(attacker.baseMaxhp / 8, attacker, attacker, move);
	for (const { id, user, creator } of move.starHits || []) {
		user.side.removeSideCondition(id);
		if (user !== creator && user.hp) battle.heal(user.baseMaxhp / 8, user, creator, battle.dex.conditions.get(id));
	}
}

function eligible(user: Pokemon, foe: Pokemon, move: ActiveMove) {
	return !!foe && !user.isAlly(foe) && move.effectType === 'Move' &&
		move.category !== 'Status' && user.hasAbilityOrPassive(members);
}
function whiteHit(this: Battle, damage: number, target: Pokemon, user: Pokemon, move: Effect) {
	if (damage && target.side === this.effectState.target && move?.effectType === 'Move' &&
		eligible(target, user, move)) {
		recordStar('whitestar', target, move);
	}
}
function blackHit(this: Battle, damage: number, target: Pokemon, user: Pokemon, move: Effect) {
	if (damage && user?.side === this.effectState.target && move?.effectType === 'Move' &&
		eligible(user, target, move)) {
		recordStar('blackstar', user, move);
	}
}
export const StarConditions: ConditionDataTable = {
	whitestar: {
		name: 'White Star', duration: 3,
		onSideStart(side, source) {
			this.add('-sidestart', side, 'White Star', '[turns] 3', `[of] ${source}`, '[silent]');
		},
		onAnyModifyDamage(damage, user, target, move) {
			if (target.side === this.effectState.target && eligible(target, user, move)) return this.chainModify(0.75);
		},
		onAnyAfterDamageApplied: whiteHit,
		onAnyAfterSubDamage: whiteHit,
		onSideEnd(side) { this.add('-sideend', side, 'White Star', '[silent]'); },
	},
	blackstar: {
		name: 'Black Star', duration: 3,
		onSideStart(side, source) {
			this.add('-sidestart', side, 'Black Star', '[turns] 3', `[of] ${source}`, '[silent]');
		},
		onBasePower(power, user, target, move) {
			if (eligible(user, target, move)) return this.chainModify(1.25);
		},
		onAnyAfterDamageApplied: blackHit,
		onAnyAfterSubDamage: blackHit,
		onSideEnd(side) { this.add('-sideend', side, 'Black Star', '[silent]'); },
	},
};

export function installStars(abilities: AbilityDataTable) {
	abilities.perfectidol = {
		...abilities.wonderskin, ...abilities.dazzling, ...StarText.perfectidol, num: 34206, rating: 4,
		onModifyMove(move) {
			if (move.flags.sound && move.category !== 'Status') move.forceSTAB = true;
		},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (damage && move.effectType === 'Move' && move.flags.sound && !foe.isAlly(user)) firstTrigger(user, 'whitestar');
		},
	};
	abilities.finalcut = {
		...abilities.infiltrator, ...abilities.superluck, ...StarText.finalcut, num: 34207, rating: 4,
		onAfterDamageApplied(damage, user, foe, effect) {
			if (damage && foe && effect?.effectType === 'Move' && !user.isAlly(foe)) firstTrigger(user, 'blackstar');
		},
		onFoeAfterEachBoost(boost) {
			if (Object.values(boost).some(stage => stage > 0)) firstTrigger(this.effectState.target, 'blackstar');
		},
	};
	abilities.idolslegacy = {
		...abilities.competitive, ...abilities.owntempo, ...StarText.idolslegacy, num: 34281, rating: 4,
		onStart(user) {
			if (user.m.starReplacement) {
				delete user.m.starReplacement;
				createStar(user, 'whitestar');
			}
		},
		onSourceAfterDamageApplied(damage, foe, user, move: StarMove) {
			if (!damage || move.effectType !== 'Move' || foe.isAlly(user)) return;
			if ((move.moveHitData?.[foe.getSlot()]?.typeMod || 0) > 0) firstTrigger(user, 'whitestar');
			if (move.name === 'Rising Star' && !foe.hp) move.risingKO = true;
		},
	};
	abilities.blackenedresolve = {
		...abilities.innerfocus, ...abilities.frisk, ...StarText.blackenedresolve, num: 34282, rating: 4,
		onStart(user) {
			abilities.frisk.onStart!.call(this, user);
			if (user.m.starReplacement) {
				delete user.m.starReplacement;
				createStar(user, 'blackstar');
			}
		},
		onAfterDamageApplied(damage, user, foe, effect) {
			if (user.m.starSwitchTurn === this.turn && damage && foe && effect?.effectType === 'Move' && !user.isAlly(foe)) {
				firstTrigger(user, 'blackstar');
			}
		},
	};
}
