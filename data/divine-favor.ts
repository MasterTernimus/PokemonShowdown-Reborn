import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

export const favorText = {
	name: 'Divine Favor',
	shortDesc: 'Start with 1 blessing. Slices earn 1 blessing per foe, 2 if boosted. Spend 3 for Heaven’s Verdict.',
	desc: 'Inner Focus. Take 10% less attack damage while all stat stages are zero. Start with 1 blessing once per battle. Switching keeps progress. ' +
		'Slices gain 20% power and earn 1 blessing per foe hit, or 2 if boosted. ' +
		'On entry and after each Verdict, take 25% less from the next super-effective attack. Once per entry, heal 1/4 HP when damage drops you below half HP. Each protection earns 1 blessing. ' +
		'At 3, the next slice to damage a foe spends all blessings. It gains 50% power instead, ignores defensive boosts and screens, clears foes’ boosts and heals 1/4 HP once. Rebuild with later attacks. ' +
		'Immutable and Divine Favor bypass each other’s personal damage guards. In FFAs, the second and third opposing players deal 50% and 70% less damage that turn.',
};
export const sacredFavorText = {
	shortDesc: 'Divine Favor. Only Verdict uses Dual Wield. In FFAs it hits every foe once instead.',
	desc: 'Sharpness replaces the slicing bonus when active. Only Heaven’s Verdict grants Dual Wield. ' +
		'In Free-for-All, Verdict hits all foes once with normal spread damage instead. ' + favorText.desc,
};

type FavorMove = ActiveMove & {
	firstSight?: Pokemon[], blessedFoes?: Pokemon[], verdict?: boolean, verdictPaid?: boolean,
};
const markers = ['blessing1', 'blessing2', 'verdictready'];
function marker(name: string): ConditionDataTable[ID] {
	return {
		name, noCopy: true,
		onStart(holder) { this.add('-start', holder, name, '[silent]'); },
		onEnd(holder) { this.add('-end', holder, name, '[silent]'); },
	};
}
export const favorConditions: ConditionDataTable = {
	favorentry: { name: 'Favor Entry', noCopy: true },
	blessing1: marker('Blessing 1'),
	blessing2: marker('Blessing 2'),
	verdictready: marker('Verdict Ready'),
};

function display(holder: Pokemon, clear = false) {
	const active = clear ? '' : markers[holder.m.divineBlessings - 1];
	for (const id of markers) {
		if (id === active) {
			if (!holder.volatiles[id]) holder.addVolatile(id);
		} else if (holder.volatiles[id]) {
			holder.removeVolatile(id);
		}
	}
}

function earn(battle: Battle, holder: Pokemon, amount: number) {
	if (holder.m.divineBlessings >= 3) return;
	holder.m.divineBlessings = Math.min(3, (holder.m.divineBlessings || 0) + amount);
	display(holder);
	if (holder.m.divineBlessings === 3) battle.add('-message', holder.name + ' is ready to deliver Heaven’s Verdict!');
}

// Verdict renews the guard, but the emergency heal only resets on entry.
function protect(battle: Battle, holder: Pokemon, protection: 'sight' | 'renewal') {
	if (!holder.volatiles.favorentry) holder.addVolatile('favorentry');
	const state = holder.volatiles.favorentry;
	if (!state || state[protection]) return false;
	state[protection] = true;
	battle.add('-activate', holder, 'ability: Divine Favor');
	earn(battle, holder, 1);
	return true;
}

function prepare(move: FavorMove, holder: Pokemon) {
	if (move.category === 'Status' || !move.flags.slicing) return;
	if (holder.m.divineBlessings === 3) {
		move.ignorePositiveDefensive = true;
		move.verdict = true;
		move.ignoreScreens = true;
	}
}

function strike(this: Battle, damage: number, foe: Pokemon, holder: Pokemon, move: FavorMove) {
	if (!damage || !holder.hp || move.effectType !== 'Move' || !move.flags?.slicing || holder.isAlly(foe)) return;
	const stats = (Object.keys(foe.boosts) as BoostID[]).filter(stat => foe.boosts[stat] > 0);
	if (move.verdict) {
		if (!move.verdictPaid) {
			move.verdictPaid = true;
			holder.m.divineBlessings = 0;
			if (holder.volatiles.favorentry) delete holder.volatiles.favorentry.sight;
			display(holder);
			this.add('-message', holder.name + ' delivered Heaven’s Verdict!');
			this.heal(holder.baseMaxhp / 4, holder, holder, this.dex.abilities.get('divinefavor'));
		}
		if (foe.hp && stats.length) {
			foe.setBoost(Object.fromEntries(stats.map(stat => [stat, 0])));
			this.add('-clearpositiveboost', foe, holder, 'ability: Divine Favor');
		}
	} else if (!move.blessedFoes?.includes(foe)) {
		(move.blessedFoes ||= []).push(foe);
		earn(this, holder, stats.length ? 2 : 1);
	}
}

export function installDivineFavor(abilities: AbilityDataTable) {
	const favor = abilities.divinefavor = {
		...abilities.innerfocus, ...favorText, num: 33992, rating: 4,
		onStart(holder) {
			// Zero is a spent meter. Switching or changing forme must not refill it.
			holder.m.divineBlessings ??= 1;
			display(holder);
		},
		onEnd(holder) { display(holder, true); },
		onModifyMove: prepare,
		onBasePower(power, holder, target, move: FavorMove) {
			if (move.category !== 'Status' && move.flags.slicing) return this.chainModify(move.verdict ? 1.5 : 1.2);
		},
		onSourceModifyDamage(damage, source, holder, move: FavorMove) {
			if (holder.isAlly(source) || source.hasAbilityOrPassive('immutable')) return;
			if (holder.hasNeutralStages()) this.chainModify(0.9);
			if (!(holder.getMoveHitData(move).typeMod > 0)) return;
			if (!move.firstSight?.includes(holder)) {
				if (holder.volatiles.favorentry?.sight) return;
				(move.firstSight ||= []).push(holder);
			}
			return this.chainModify(0.75);
		},
		onAfterDamageApplied(damage, holder, source, effect) {
			if (!damage || !holder.hp) return;
			if ((effect as FavorMove)?.firstSight?.includes(holder)) protect(this, holder, 'sight');
			if (holder.hp * 2 < holder.maxhp && (holder.hp + damage) * 2 >= holder.maxhp &&
				protect(this, holder, 'renewal')) {
				this.heal(holder.baseMaxhp / 4, holder, holder, this.dex.abilities.get('divinefavor'));
			}
		},
		onSourceAfterDamageApplied: strike,
	} satisfies AbilityDataTable[ID];

	const edge = abilities.sacrededge;
	const modify = edge.onModifyMove!, power = edge.onBasePower!;
	abilities.sacrededge = {
		...edge, ...sacredFavorText,
		onTryBoost: favor.onTryBoost,
		onTryAddVolatile: favor.onTryAddVolatile,
		onStart: favor.onStart,
		onEnd: favor.onEnd,
		onModifyMove(move, holder, foe) {
			prepare(move, holder);
			if (!(move as FavorMove).verdict) return;
			if (this.gameType === 'freeforall') {
				move.target = 'allAdjacentFoes';
			} else {
				modify.call(this, move, holder, foe);
			}
		},
		onBasePower(bp, holder, foe, move) {
			if (this.field.isTerrain('coldeclipseterrain') && move.flags.slicing) {
				favor.onBasePower.call(this, bp, holder, foe, move);
			}
			return power.call(this, bp, holder, foe, move);
		},
		onSourceModifyDamage: favor.onSourceModifyDamage,
		onAfterDamageApplied: favor.onAfterDamageApplied,
		onSourceAfterDamageApplied: strike,
	};
}
