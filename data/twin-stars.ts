import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

export const StarText = {
	perfectidol: {
		name: 'Perfect Idol',
		shortDesc: 'Dazzling + Wonder Skin. Sound STAB. First sound hit marks a foe to weaken its next attack.',
		desc: 'Dazzling + Wonder Skin. Status moves that check accuracy have 50% accuracy and fail on Rainbow. Damaging sound moves gain STAB. The first sound hit per entry puts a White Star on one foe for 3 turns. Its next attack against your side deals 30% less to the first target and heals them by 1/8 HP. Delcatty also cures their status. Alluring Voice becomes Starlit Lie. With Final Cut, spent White Stars turn black. If that partner falls, the next star protects the whole side against one attack.',
	},
	finalcut: {
		name: 'Final Cut',
		shortDesc: 'Infiltrator. Mark foes that boost or KO an ally. Next hit pierces boosts, gains 30% and heals.',
		desc: 'Infiltrator. A foe that gains a stat stage or KOs an ally gets a Black Star for 3 turns, once per foe per entry. Your next hit against it ignores defensive boosts, gains 30% power and heals you by 1/8 HP. Dark Pulse becomes Curtain Fall. Also heals a Perfect Idol partner, even on the bench. Marks the foe that KOs that partner. Stars end if the marked foe switches.',
	},
};

function partner(user: Pokemon, ability: string) {
	return user.side.pokemon.find(p =>
		p !== user && p.hp && p.ability === ability && (!p.isActive || !p.ignoringAbility()));
}

function mark(foe: Pokemon, user: Pokemon) {
	if (!foe.hp || !foe.isActive || foe.isAlly(user) || foe.volatiles.blackstar) return;
	const marked: Pokemon[] = user.m.blackStars ||= [];
	if (marked.includes(foe)) return;
	if (foe.addVolatile('blackstar', user, user.battle.dex.abilities.get('finalcut'))) marked.push(foe);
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

type StarMove = ActiveMove & { whiteTargets?: Pokemon[], blackTargets?: Pokemon[] };

export function hasBlackStar(user: Pokemon, target: Pokemon, move: StarMove) {
	return move.blackTargets?.includes(target) || (target.volatiles.blackstar?.source?.side === user.side &&
		user.hasAbility('finalcut'));
}

export const StarConditions: ConditionDataTable = {
	whitestar: {
		name: 'White Star', noCopy: true, duration: 3,
		onStart(foe, user) {
			this.effectState.shared = !!user.m.sharedStar;
			delete user.m.sharedStar;
			this.add('-start', foe, 'White Star', '[silent]');
		},
		onModifyDamage(damage, foe, target, move: StarMove) {
			const state = this.effectState;
			if (target.side !== state.source.side || move.category === 'Status') return;
			if (move.whiteTargets?.length && !state.shared && !move.whiteTargets.includes(target)) return;
			return this.chainModify(0.7);
		},
		onSourceAfterDamageApplied(damage, target, foe, move: StarMove) {
			const state = this.effectState;
			if (!damage || target.side !== state.source.side || move.effectType !== 'Move' || move.category === 'Status' ||
				move.whiteTargets?.includes(target) || (move.whiteTargets?.length && !state.shared)) return;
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
			if (director) mark(foe, director);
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
		onFoeAfterEachBoost(boost, foe) {
			if (Object.values(boost).some(stage => stage > 0)) mark(foe, this.effectState.target);
		},
		onBasePower(power, user, foe, move: StarMove) {
			if (hasBlackStar(user, foe, move)) return this.chainModify(1.3);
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
			if (move.name !== 'Curtain Fall' || !foe.hp) return;
			const stat = (Object.keys(foe.boosts) as BoostID[]).reduce((a, b) => foe.boosts[a] >= foe.boosts[b] ? a : b);
			if (foe.boosts[stat] > 0) {
				foe.boosts[stat] = 0;
				this.add('-setboost', foe, stat, 0, '[from] move: Curtain Fall');
			}
		},
	};
}
