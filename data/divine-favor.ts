import { extend } from './pride-if';
import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

export const favorText = {
	name: 'Divine Favor',
	shortDesc: 'Inner Focus. Stronger slices ignore defensive boosts. Three blessings ready Heaven’s Verdict.',
	desc: 'Inner Focus. Slices gain 20% power and ignore defensive boosts. Once each per entry, reduce the first super-effective attack by 25%, heal 1/4 HP when damage drops you below half HP, and cut a foe’s highest boost by one with a slice. ' +
		'Each earns a blessing, banked through switches. At three, the next slice that damages a foe gets 50% instead, bypasses screens, clears positive stages and heals 1/4 HP once per battle. ' +
		'Immutable and Divine Favor bypass each other’s personal damage guards. In FFAs, the second and third opposing players deal 50% and 70% less damage that turn.',
};
export const sacredFavorText = {
	shortDesc: 'Divine Favor + Dual Wield. Heals adjacent allies on entry. Sharpness replaces the slice boost.',
	desc: 'Dual Wield. Entry heals adjacent allies by 1/4 HP (1/3 on Fairy Tale). Sharpness replaces the slicing multiplier while active. ' + favorText.desc,
};

type FavorMove = ActiveMove & { firstSight?: Pokemon[], verdict?: boolean, verdictPaid?: boolean };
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

// The volatile tracks one field stay, including Mega Evolution. Only the meter belongs to the Pokémon.
function earn(battle: Battle, holder: Pokemon, protection: 'sight' | 'renewal' | 'judgment') {
	if (!holder.volatiles.favorentry) holder.addVolatile('favorentry');
	const state = holder.volatiles.favorentry;
	if (!state || state[protection]) return false;
	state[protection] = true;
	battle.add('-activate', holder, 'ability: Divine Favor');
	if (!holder.m.verdictUsed && (holder.m.divineBlessings || 0) < 3) {
		holder.m.divineBlessings = (holder.m.divineBlessings || 0) + 1;
		display(holder);
		if (holder.m.divineBlessings === 3) battle.add('-message', 'The heavens have acknowledged a worthy opponent!');
	}
	return true;
}

function prepare(move: FavorMove, holder: Pokemon) {
	if (move.category === 'Status' || !move.flags.slicing) return;
	move.ignorePositiveDefensive = true;
	if (holder.m.divineBlessings === 3 && !holder.m.verdictUsed) {
		move.verdict = true;
		move.ignoreScreens = true;
	}
}

function strike(this: Battle, damage: number, foe: Pokemon, holder: Pokemon, move: FavorMove) {
	if (!damage || !holder.hp || move.effectType !== 'Move' || !move.flags?.slicing || holder.isAlly(foe)) return;
	const stats = (Object.keys(foe.boosts) as BoostID[]).filter(stat => foe.boosts[stat] > 0);
	if (move.verdict) {
		if (!move.verdictPaid && !holder.m.verdictUsed) {
			move.verdictPaid = holder.m.verdictUsed = true;
			holder.m.divineBlessings = 0;
			display(holder);
			this.add('-message', holder.name + ' delivered Heaven’s Verdict!');
			this.heal(holder.baseMaxhp / 4, holder, holder, this.dex.abilities.get('divinefavor'));
		}
		if (foe.hp && stats.length) {
			foe.setBoost(Object.fromEntries(stats.map(stat => [stat, 0])));
			this.add('-clearpositiveboost', foe, holder, 'ability: Divine Favor');
		}
	} else if (foe.hp && stats.length && earn(this, holder, 'judgment')) {
		const stat = stats.reduce((a, b) => foe.boosts[a] >= foe.boosts[b] ? a : b);
		foe.setBoost({ [stat]: foe.boosts[stat] - 1 });
		this.add('-setboost', foe, stat, foe.boosts[stat], '[from] ability: Divine Favor');
	}
}

export function installDivineFavor(abilities: AbilityDataTable) {
	const favor = abilities.divinefavor = {
		...abilities.innerfocus, ...favorText, num: 33992, rating: 4,
		onStart(holder) { display(holder); },
		onEnd(holder) { display(holder, true); },
		onModifyMove: prepare,
		onBasePower(power, holder, target, move: FavorMove) {
			if (move.category !== 'Status' && move.flags.slicing) return this.chainModify(move.verdict ? 1.5 : 1.2);
		},
		onSourceModifyDamage(damage, source, holder, move: FavorMove) {
			if (holder.isAlly(source) || source.hasAbilityOrPassive('immutable') ||
				!(holder.getMoveHitData(move).typeMod > 0)) return;
			if (!move.firstSight?.includes(holder)) {
				if (holder.volatiles.favorentry?.sight) return;
				(move.firstSight ||= []).push(holder);
			}
			return this.chainModify(0.75);
		},
		onAfterDamageApplied(damage, holder, source, effect) {
			if (!damage || !holder.hp) return;
			if ((effect as FavorMove)?.firstSight?.includes(holder)) earn(this, holder, 'sight');
			if (holder.hp * 2 < holder.maxhp && (holder.hp + damage) * 2 >= holder.maxhp &&
				earn(this, holder, 'renewal')) {
				this.heal(holder.baseMaxhp / 4, holder, holder, this.dex.abilities.get('divinefavor'));
			}
		},
		onSourceAfterDamageApplied: strike,
	} satisfies AbilityDataTable[ID];

	extend(abilities.phalanxform, favor);
	const edge = abilities.sacrededge;
	const modify = edge.onModifyMove!, power = edge.onBasePower!;
	abilities.sacrededge = {
		...edge, ...sacredFavorText,
		onTryBoost: favor.onTryBoost,
		onTryAddVolatile: favor.onTryAddVolatile,
		onStart(holder) {
			display(holder);
		},
		onEnd: favor.onEnd,
		onModifyMove(move, holder, foe) {
			modify.call(this, move, holder, foe);
			prepare(move, holder);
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
