import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

export const StarText = {
	perfectidol: {
		name: 'Perfect Idol',
		shortDesc: 'Dazzling + Wonder Skin. Sound STAB. First sound hit marks a foe. Its next attack deals 35% less.',
		desc: 'Dazzling + Wonder Skin. Status moves that check accuracy have 50% accuracy and fail on Rainbow. Damaging sound moves gain STAB. First sound hit per entry marks a foe for 3 turns. Its next attack deals 35% less to the first target and heals them by 1/8 HP. Delcatty also cures status. With both stars active, this covers the whole side. Spent White Stars turn black with a Final Cut partner, even on the bench. If that partner falls, the next star covers the whole side. Alluring Voice becomes Starlit Lie.',
	},
	finalcut: {
		name: 'Final Cut',
		shortDesc: 'Infiltrator. Mark foes that hit you, boost or KO an ally. Strike for +35% through boosts and heal.',
		desc: 'Infiltrator. Once per foe per entry, mark foes that damage you directly, raise stats or KO an ally. For 3 turns, your next attack on that foe ignores defensive boosts, gains 35% power and heals you and a Perfect Idol partner by 1/8 HP each. Once per entry, spending a Black Star gives that foe a White Star if your partner is alive, even on the bench. Spent White Stars can mark again. Dark Pulse becomes Curtain Fall.',
	},
};

function partner(user: Pokemon, ability: string) {
	return user.side.pokemon.find(p =>
		p !== user && p.hp && p.ability === ability && (!p.isActive || !p.ignoringAbility()));
}

function mark(foe: Pokemon, user: Pokemon, fromWhite = false) {
	if (!foe.hp || !foe.isActive || foe.isAlly(user) || foe.volatiles.blackstar) return;
	const marked: Pokemon[] = user.m.blackStars ||= [];
	const seen = marked.includes(foe);
	if (seen && !fromWhite) return;
	if (foe.addVolatile('blackstar', user, user.battle.dex.abilities.get('finalcut')) && !seen) marked.push(foe);
}

// A knockout in singles happens before the replacement enters. Keep the mark on the attacker.
export function starFaint(fallen: Pokemon, source: Pokemon | null, effect: Effect | null) {
	if (fallen.ability === 'finalcut' && !fallen.ignoringAbility()) {
		const idol = partner(fallen, 'perfectidol');
		if (idol) idol.m.sharedStar = true;
	}
	if (source && effect?.effectType === 'Move' && effect.category !== 'Status' && !source.isAlly(fallen)) {
		const director = partner(fallen, 'finalcut');
		if (director) mark(source, director);
	}
}

type StarMove = ActiveMove & { whiteTarget?: Pokemon, whiteTargets?: Pokemon[], blackTargets?: Pokemon[] };

export function hasBlackStar(user: Pokemon, target: Pokemon, move: StarMove) {
	return move.blackTargets?.includes(target) || (target.volatiles.blackstar?.source?.side === user.side &&
		user.hasAbility('finalcut'));
}

export const StarConditions: ConditionDataTable = {
	whitestar: {
		name: 'White Star', noCopy: true, duration: 3,
		onStart(foe, user) {
			this.effectState.shared = !!user.m.sharedStar || (user.isActive && user.hp > 0 &&
				user.side.active.some(p => p?.hp && p !== user && p.hasAbility('finalcut')));
			delete user.m.sharedStar;
			this.add('-start', foe, 'White Star', '[silent]');
		},
		onModifyDamage(damage, foe, target, move: StarMove) {
			const state = this.effectState;
			if (target.side !== state.source.side || move.category === 'Status') return;
			// Spread damage is calculated for all targets before any healing callbacks run.
			if (!state.shared && (move.whiteTarget ??= target) !== target) return;
			return this.chainModify(0.65);
		},
		onSourceAfterDamageApplied(damage, target, foe, move: StarMove) {
			const state = this.effectState;
			if (!damage || target.side !== state.source.side || move.effectType !== 'Move' || move.category === 'Status' ||
				move.whiteTargets?.includes(target) || (!state.shared && (move.whiteTarget ??= target) !== target)) return;
			(move.whiteTargets ||= []).push(target);
			if (!target.hp) return;
			this.heal(target.baseMaxhp / 8, target, state.source, this.dex.abilities.get('perfectidol'));
			if (state.source.species.id === 'delcatty' && target.status) target.cureStatus();
		},
		onAnyAfterAttackResolved(foe, target, move: StarMove) {
			if (this.effectState.target !== foe || !move?.whiteTargets?.length) return;
			const user = this.effectState.source;
			foe.removeVolatile('whitestar');
			const director = partner(user, 'finalcut');
			if (director) mark(foe, director, true);
		},
		onEnd(foe) { this.add('-end', foe, 'White Star', '[silent]'); },
	},
	blackstar: {
		name: 'Black Star', noCopy: true, duration: 3,
		onStart(foe) { this.add('-start', foe, 'Black Star', '[silent]'); },
		onEnd(foe) { this.add('-end', foe, 'Black Star', '[silent]'); },
	},
};

export function installStars(abilities: AbilityDataTable) {
	abilities.perfectidol = {
		...abilities.wonderskin, ...abilities.dazzling, ...StarText.perfectidol, num: 34206, rating: 4,
		onModifyMove(move) {
			if (move.flags.sound && move.category !== 'Status') move.forceSTAB = true;
		},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!damage || !foe.hp || user.isAlly(foe) || move.effectType !== 'Move' ||
				!move.flags.sound || move.category === 'Status') return;
			if (!user.m.whiteStarUsed && !foe.volatiles.whitestar && foe.addVolatile('whitestar', user, this.effect)) {
				user.m.whiteStarUsed = true;
			}
			if (move.name !== 'Starlit Lie' || foe.volatiles.whitestar?.source?.side !== user.side) return;
			if (Object.values(user.boosts).some(stage => stage < 0)) {
				for (const stat of Object.keys(user.boosts) as BoostID[]) {
					if (user.boosts[stat] < 0) user.boosts[stat] = 0;
				}
				this.add('-clearnegativeboost', user, '[from] ability: Perfect Idol');
			}
		},
	};
	abilities.finalcut = {
		...abilities.infiltrator, ...StarText.finalcut, num: 34207, rating: 4,
		onAfterDamageApplied(damage, user, foe, effect) {
			if (damage > 0 && user.hp && foe && effect?.effectType === 'Move' && effect.category !== 'Status') {
				mark(foe, user);
			}
		},
		onFoeAfterEachBoost(boost, foe) {
			if (Object.values(boost).some(stage => stage > 0)) mark(foe, this.effectState.target);
		},
		onBasePower(power, user, foe, move: StarMove) {
			if (hasBlackStar(user, foe, move)) return this.chainModify(1.35);
		},
		onSourceAfterDamageApplied(damage, foe, user, move: StarMove) {
			if (!damage || move.effectType !== 'Move' || move.category === 'Status' ||
				foe.volatiles.blackstar?.source?.side !== user.side) return;
			(move.blackTargets ||= []).push(foe);
			foe.removeVolatile('blackstar');
			const ability = this.dex.abilities.get('finalcut');
			this.heal(user.baseMaxhp / 8, user, user, ability);
			const idol = partner(user, 'perfectidol');
			if (idol?.isActive) this.heal(idol.baseMaxhp / 8, idol, user, ability);
			else if (idol) idol.heal(Math.floor(idol.baseMaxhp / 8), user, ability);
			// Return one star per entry. The partner can be benched in singles.
			if (idol && foe.hp && !foe.volatiles.whitestar && user.m.returnedStarEntry !== user.m.ultraRivalryEntryToken &&
				foe.addVolatile('whitestar', idol, this.dex.abilities.get('perfectidol'))) {
				user.m.returnedStarEntry = user.m.ultraRivalryEntryToken;
			}
			if (move.name !== 'Curtain Fall' || !foe.hp) return;
			const stat = (Object.keys(foe.boosts) as BoostID[]).reduce((a, b) => foe.boosts[a] >= foe.boosts[b] ? a : b);
			if (foe.boosts[stat] > 0) {
				foe.boosts[stat] = 0;
				this.add('-setboost', foe, stat, 0, '[from] move: Curtain Fall');
			}
		},
	};
}
