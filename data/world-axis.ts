import type { AbilityDataTable } from '../sim/dex-abilities';

const chargingMoves = new Set([
	'guardsplit',
	'powersplit',
	'guardswap',
	'powerswap',
	'heartswap',
	'speedswap',
	'painsplit',
	'powertrick',
	'powershift',
]);

export function installWorldAxis(abilities: AbilityDataTable) {
	abilities.worldaxis = {
		name: 'World Axis',
		num: 11988,
		rating: 4,
		flags: {},
		shortDesc: 'Starts Wonder Room. Successful split/swap moves charge the next attack: 1.5x power.',
		desc: 'Starts Wonder Room on entry without refreshing it. Guard Split, Power Split, Guard Swap, Power Swap, Heart Swap, Speed Swap, Pain Split, Power Trick or Power Shift charge the next attack to 1.5x on success. One charge only. Misses and Protect spend it. Switching or losing the ability clears it. ' +
			'Relic Beam gives beams, pulses and bullets 30% more power. Special ones use Defense with +10% for each of the first two positive stages and +5% for each later stage (40% at +6). Screens last 6 turns (8 with Light Clay). Rapid Spin clears defensive drops.',
		onModifySpA: abilities.relicbeam.onModifySpA,
		onStart(pokemon) {
			if (!this.field.getPseudoWeather('wonderroom')) {
				this.add('-ability', pokemon, 'World Axis');
				this.field.addPseudoWeather('wonderroom', pokemon, this.effect);
			}
		},
		onModifyMove(move, pokemon) {
			if (!chargingMoves.has(move.id)) return;
			const onHit = move.onHit;
			const isToggle = move.id === 'powertrick' || move.id === 'powershift';
			const before = pokemon.volatiles[move.id];
			move.onHit = function (target, source, attack) {
				const result =
					typeof onHit === 'function' ? onHit.call(this, target, source, attack) : onHit;
				const success = isToggle ?
					source.volatiles[attack.id] !== before :
					typeof onHit === 'function' && result !== false && result !== null;
				if (success && source.hp && source.hasAbility('worldaxis')) source.addVolatile('worldaxis');
				return result;
			};
		},
		onTryMove(pokemon, target, move) {
			if (move.category === 'Status' || !pokemon.volatiles.worldaxis) return;
			pokemon.removeVolatile('worldaxis');
			(move as any).worldAxisCharged = true;
			// Future attacks construct a fresh damage packet instead of retaining the active move.
			if (move.flags.futuremove && typeof move.onTry === 'function') {
				const onTry = move.onTry;
				move.onTry = function (source, defender, attack) {
					const before = defender.side.slotConditions[defender.position].futuremove;
					const result = onTry.call(this, source, defender, attack);
					const queued = defender.side.slotConditions[defender.position].futuremove;
					if (
						queued &&
						queued !== before &&
						queued.source === source &&
						queued.moveData?.basePower
					) {
						queued.moveData.basePower = this.modify(queued.moveData.basePower, 1.5);
					}
					return result;
				};
			}
		},
		onBasePowerPriority: 23,
		onBasePower(basePower, source, target, move) {
			abilities.relicbeam.onBasePower!.call(this, basePower, source, target, move);
			if ((move as any).worldAxisCharged) return this.chainModify(1.5);
		},
		onEnd(pokemon) {
			pokemon.removeVolatile('worldaxis');
		},
		condition: {
			noCopy: true,
			onStart(pokemon) {
				this.add('-start', pokemon, 'ability: World Axis');
			},
			onEnd(pokemon) {
				this.add('-end', pokemon, 'ability: World Axis');
			},
		},
	};
}
