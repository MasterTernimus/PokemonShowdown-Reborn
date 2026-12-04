import { categoryPower } from '../sim/signature-category-power';
import type { AbilityDataTable } from '../sim/dex-abilities';

function isBeastFangAttack(move: ActiveMove) {
	return move.category === 'Physical' && (move.flags.bite || move.flags.slicing);
}

function makeDragonSuperEffective(move: ActiveMove) {
	const previous = move.onEffectiveness;
	move.onEffectiveness = function (typeMod, target, type, activeMove) {
		const current = previous?.call(this, typeMod, target, type, activeMove) ?? typeMod;
		if (type !== 'Dragon' || !target) return current;
		const otherTypes = target.getTypes().filter(targetType => targetType !== 'Dragon');
		if (otherTypes.length && !this.dex.getImmunity(move.type, otherTypes)) return current;
		const otherTypeMod = this.dex.getEffectiveness(move.type, otherTypes);
		return Math.max(current, 1 - otherTypeMod);
	};
}

export function installFireEmblemSignatures(abilities: AbilityDataTable) {
	abilities.beastfang = {
		name: 'Beast Fang',
		num: 12192,
		rating: 4,
		flags: {},
		shortDesc: 'Physical bites and slices target the lower defense and are super effective against Dragons.',
		desc: 'Physical biting and slicing moves target whichever of the foe’s Defense or Sp. Def would take more damage. These moves are super effective against Dragon types and deal 1.3x damage to them.',
		onModifyMove(move, source, target) {
			if (!isBeastFangAttack(move)) return;
			if (target) {
				move.overrideDefensiveStat =
					target.getStat('def', false, true) <= target.getStat('spd', false, true) ? 'def' : 'spd';
			}
			makeDragonSuperEffective(move);
		},
		onModifyDamage(damage, source, target, move) {
			if (!isBeastFangAttack(move) || !target.hasType('Dragon')) return;
			if (
				source.m.beastFangAnnouncedEntry !== source.m.ultraRivalryEntryToken &&
				this.activeMove?.id === move.id &&
				this.activePokemon === source
			) {
				source.m.beastFangAnnouncedEntry = source.m.ultraRivalryEntryToken;
				this.add('-message', source.name + "'s horn gleamed with the Crest of the Beast!");
			}
			return this.chainModify([5325, 4096]);
		},
	};
	abilities.apocalypticflame = {
		flags: {},
		name: 'Apocalyptic Flame',
		num: 11454,
		rating: 3.5,
		onModifyMove(move) {
			if (this.movehasType(move, 'Steel')) makeDragonSuperEffective(move);
		},
		onModifyDamage(damage, source, target, move) {
			if (this.movehasType(move, 'Steel') && target.hasType(['Flying', 'Dragon']))
				return this.chainModify([5325, 4096]);
		},
		onSourceDamagingHit(damage, target, source, move) {
			if (
				!damage ||
				!target.hp ||
				target.isAlly(source) ||
				move.category === 'Status' ||
				!['normal', 'any', 'adjacentFoe', 'randomNormal'].includes(move.target)
			)
				return;
			const state = target.volatiles['apocalypticflame'];
			if (state?.markingMove === move) return;
			if (!state && !target.addVolatile('apocalypticflame', source, this.effect)) return;
			const mark = target.volatiles['apocalypticflame'];
			mark.markingMove = move;
			mark.duration = 2;
			if (move.id === 'gigatonhammer') {
				this.add('-message', source.name + "'s Gigaton Hammer erupted with Apocalyptic Flame!");
				const drop = target.getStat('atk') >= target.getStat('spa') ? { atk: -1 } : { spa: -1 };
				this.boost(drop, target, source, this.effect);
			}
		},
		condition: {
			duration: 2,
			noCopy: true,
			onStart(target) {
				this.add('-start', target, 'Apocalyptic Flame');
			},
			onEnd(target) {
				this.add('-end', target, 'Apocalyptic Flame');
			},
		},
	};
	abilities.rupturedheaven = {
		...abilities.sharpness,
		name: 'Ruptured Heaven',
		num: 11455,
		rating: 4,
		onModifyMove(move) {
			if (move.flags.slicing) delete move.flags.contact;
		},
	};
	abilities.burningquake = {
		...abilities.superluck,
		name: 'Burning Quake',
		num: 11456,
		rating: 3.5,
		onModifyMove(move) {
			if (move.category === 'Physical' && move.basePower) makeDragonSuperEffective(move);
		},
		onModifyDamage(damage, source, target, move) {
			if (target.hasType('Dragon')) return this.chainModify(categoryPower(move, 'Physical', 5325 / 4096));
		},
	};
}
