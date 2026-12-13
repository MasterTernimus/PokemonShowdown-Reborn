import type { AbilityDataTable } from '../sim/dex-abilities';

export function disasterAttack(move: ActiveMove) {
	return move.category !== 'Status' && (move.id === 'razorwind' || move.flags.bite || move.flags.slicing);
}

export function installFireEmblemSignatures(abilities: AbilityDataTable) {
	const disaster = {
		name: 'Disaster Call',
		num: 12192,
		rating: 4,
		flags: {},
		onModifyMove(move, source, target) {
			if (!disasterAttack(move)) return;
			if (move.id !== 'razorwind' && target) {
				move.overrideDefensiveStat = target.getStat('def', false, true) <= target.getStat('spd', false, true) ?
					'def' : 'spd';
			}
		},
		onBasePower(power, source, target, move) {
			// Razor Wind hits both foes. Each target needs its own defense choice.
			if (move.id !== 'razorwind') return;
			move.overrideDefensiveStat = target.getStat('def', false, true) <= target.getStat('spd', false, true) ?
				'def' : 'spd';
		},
		onChargeMovePriority: 1,
		onChargeMove(holder, target, move) {
			// Razor Wind already set Tailwind. Skip only a charge it would actually need.
			if (move.id !== 'razorwind' || holder.m.disasterEntry === holder.m.ultraRivalryEntryToken) return;
			holder.m.disasterEntry = holder.m.ultraRivalryEntryToken;
			this.add('-message', holder.name + ' sensed disaster on the wind!');
			return false;
		},
	} satisfies AbilityDataTable[ID];
	abilities.disastercall = disaster;
	// Preserve Doom Warning's reflection, Omen Pulse and delayed attack hooks.
	abilities.doomwarning = { ...disaster, ...abilities.doomwarning };
	abilities.apocalypticflame = {
		flags: {},
		name: 'Apocalyptic Flame',
		num: 11454,
		rating: 3.5,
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
		onSourceDamagingHit(damage, target, holder, move) {
			if (damage <= 0 || !target.hp || target.status || holder.isAlly(target) ||
				move.category === 'Status' || move.flags.futuremove || !target.getMoveHitData(move).crit ||
				holder.m.burningQuakeEntry === holder.m.ultraRivalryEntryToken) return;
			if (target.trySetStatus('brn', holder, this.effect)) {
				holder.m.burningQuakeEntry = holder.m.ultraRivalryEntryToken;
			}
		},
	};
}
