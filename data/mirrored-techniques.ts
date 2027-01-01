import {
	chargeInventory, paired, prepareInfinity, shieldReady, showInfinity, techniqueHit, useShield,
} from './technique-families';
import type { AbilityDataTable } from '../sim/dex-abilities';

export const convergenceText = {
	shortDesc: 'Keen Eye; physical + special hits charge a 1.5× attack that pierces resistances, screens and boosts.',
	desc: 'Includes Keen Eye. Land a physical and a special attack in either order to charge the next attack: 1.5× damage, ignoring positive defensive stages, type resistances and screens. Weaknesses and immunities still apply. Each move grants one charge. The charged attack consumes both charges even on a miss or block and earns no charge. Charges persist through switching.',
};

export const limitlessSummaries = {
	insight: 'Limitless + Ultra Instinct. At full charge, Infinity halves one incoming attack.',
	coldlogic: 'Tough Claws + Forewarn + Limitless. At full charge, Infinity halves one incoming attack.',
};

export function limitlessText(id: keyof typeof limitlessSummaries, original: string) {
	return {
		shortDesc: limitlessSummaries[id],
		desc: original.replace(convergenceText.desc, 'Limitless includes Convergence. ' + mirroredText.limitless.desc),
	};
}

export const mirroredText = {
	limitless: {
		name: 'Limitless',
		shortDesc: 'Convergence. At full charge, halves one incoming attack before releasing the 1.3× hit.',
		desc: 'Keen Eye. Land a physical and a special hit in either order. Your next hit deals 1.3× damage and ignores resistances, screens and positive defensive stages. Misses, blocks and switching preserve charges. ' +
			'At full charge, Infinity halves one attack. With Cursed Collection it blocks 60% and can cover a lethal hit on that ally. Both full unlock one shared finisher. Hollow Purple deals 1.75× instead. The first loss of a collector fully charges you, cures status and restores 1/4 HP.',
	},
	malevolentshrine: {
		name: 'Malevolent Shrine',
		shortDesc: 'Slicing + other hits charge a 1.5× attack that bypasses accuracy, Substitute and defensive boosts.',
		desc: 'Land a slicing and a non-slicing attack on foes or their Substitutes in either order. The next attack deals 1.5× damage, skips accuracy checks and ignores Substitute and positive defensive stages. Protect, resistances and immunities still apply. Charges persist through switching. The charged attack spends both charges even if blocked and earns no charge.',
	},
};

type TechniqueMove = ActiveMove & {
	convergenceAttack?: boolean, purple?: boolean, infinityTargets?: Pokemon[],
	shrineAttack?: boolean, shrineCharged?: boolean,
};

const infinityMarkers = ['limitlessphysical', 'limitlessspecial', 'infinityready', 'limitlessready'];
const shrineMarkers = ['shrineslice', 'shrineother', 'shrineready'];

function show(holder: Pokemon, markers: string[], id = '') {
	for (const mark of markers) {
		if (mark !== id && holder.volatiles[mark]) holder.removeVolatile(mark);
	}
	if (id && holder.hp && !holder.volatiles[id]) holder.addVolatile(id);
}

function showShrine(holder: Pokemon) {
	const state = holder.m.malevolentShrine || {};
	const id = state.slice ? (state.other ? 'shrineready' : 'shrineslice') : (state.other ? 'shrineother' : '');
	show(holder, shrineMarkers, id);
}

function chargeShrine(this: Battle, damage: number, target: Pokemon, holder: Pokemon, move: TechniqueMove) {
	if (damage <= 0 || move.effectType !== 'Move' || move.category === 'Status' || holder.isAlly(target)) return;
	const active = (this.activeMove || move) as TechniqueMove;
	if (active.shrineAttack || active.shrineCharged) return;
	active.shrineCharged = true;
	const state = holder.m.malevolentShrine ||= {};
	state[move.flags.slicing ? 'slice' : 'other'] = true;
	showShrine(holder);
}

export function installMirroredTechniques(abilities: AbilityDataTable) {
	const base = abilities.convergence;
	abilities.limitless = {
		...base, ...mirroredText.limitless, num: 33994,
		onStart(holder) {
			base.onStart?.call(this, holder);
			showInfinity(holder);
		},
		onEnd(holder) {
			show(holder, infinityMarkers);
		},
		onSourceAfterDamageApplied(damage, target, holder, move) {
			const ready = holder.m.convergence?.Physical && holder.m.convergence.Special;
			base.onSourceAfterDamageApplied!.call(this, damage, target, holder, move);
			if (!ready && holder.m.convergence?.Physical && holder.m.convergence.Special) chargeInventory(holder);
			showInfinity(holder);
		},
		onSourceAfterSubDamage(damage, target, holder, move) {
			const ready = holder.m.convergence?.Physical && holder.m.convergence.Special;
			base.onSourceAfterSubDamage!.call(this, damage, target, holder, move);
			if (damage > 0) techniqueHit(holder, target, move);
			if (!ready && holder.m.convergence?.Physical && holder.m.convergence.Special) chargeInventory(holder);
			showInfinity(holder);
		},
		onModifyMove(move: TechniqueMove, holder, target) {
			base.onModifyMove!.call(this, move, holder, target);
			if (move.convergenceAttack) prepareInfinity(holder, move);
		},
		onModifyDamage(damage, source, target, move: TechniqueMove) {
			if (move.convergenceAttack) return this.chainModify(move.purple ? 1.75 : 1.3);
		},
		onDamage(damage, holder, attacker, effect) {
			if (!damage || !attacker || holder.isAlly(attacker) ||
				effect.effectType !== 'Move' || effect.category === 'Status') return;
			const attack = (this.activeMove || effect) as TechniqueMove;
			if (!attack.infinityTargets?.includes(holder)) {
				if (!shieldReady(holder)) return;
				(attack.infinityTargets ||= []).push(holder);
				useShield(holder);
			}
			this.chainModify(paired(holder) ? 0.4 : 0.5);
		},
	};
	abilities.malevolentshrine = {
		...mirroredText.malevolentshrine, num: 33995, rating: 4, flags: {},
		onStart: showShrine,
		onEnd(holder) {
			show(holder, shrineMarkers);
		},
		onSourceAfterDamageApplied: chargeShrine,
		onSourceAfterSubDamage: chargeShrine,
		onModifyMove(move: TechniqueMove, holder) {
			const state = holder.m.malevolentShrine;
			if (move.category === 'Status' || !state?.slice || !state.other) return;
			state.slice = state.other = false;
			showShrine(holder);
			move.shrineAttack = true;
			move.accuracy = true;
			move.infiltrates = true;
			move.flags = { ...move.flags, bypasssub: 1 };
			move.ignorePositiveDefensive = true;
		},
		onModifyDamage(damage, holder, target, move: TechniqueMove) {
			if (move.shrineAttack) return this.chainModify(1.5);
		},
	};
}
