import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';
import { pressureRecovery } from './caldera-pressure';
import { AbilityDescriptionOverrides } from './ability-descriptions';
import { SelectedAbilityDescriptions, chorusChargeDetails } from './selected-mega-simplification-data';

const cycles = {
	razorcurrent: {
		charge: 'Bloodwake Charge', ready: 'Bloodwake Ready',
		builds: (move: ActiveMove) => ['Water', 'Dark'].includes(move.type),
		releases: (move: ActiveMove) => !!move.flags.bite,
		detail: 'Water- and Dark-type attacks build Bloodwake once per foe or its Substitute damaged per move. Each charge heals 1/16 max HP. While charged, opposing positive-priority attacks deal 25% less damage. At full charge it also cannot flinch and readies the next damaging bite to summon rain for 5 turns if it hits a foe or its Substitute. Using that bite spends the charges. Switching banks charges. After spending them, the holder circles through the next two turns, even on the bench. A successful release grants Feeding Current during that cooldown: subsequent bites heal 1/4 of the HP damage they deal to foes.',
	},
	heavenlychorus: {
		charge: 'Chorus Charge', ready: 'Chorus Ready', power: 1.25,
		builds: (move: ActiveMove) => !!move.flags.sound,
		releases: (move: ActiveMove) => !!move.flags.sound,
		detail: chorusChargeDetails,
	},
};

type PressureMove = ActiveMove & { pressureRelease?: Pokemon, pressureHit?: Set<Pokemon> };
export const bankedPressureConditions: ConditionDataTable = {
	feedingcurrent: {
		...pressureRecovery('Feeding Current', 'bloodwakeRestUntil'),
		onSourceDamagingHit(damage, target, holder, move) {
			if (damage > 0 && holder.hp && !holder.isAlly(target) && move.flags.bite && holder.hasAbility('razorcurrent')) {
				this.heal(damage / 4, holder, holder, this.effect);
			}
		},
	},
	bloodwakecircling: pressureRecovery('Bloodwake Circling', 'bloodwakeRestUntil'),
};
export const bankedPressureText: Record<string, { shortDesc: string, desc: string }> = {};
for (const [id, cycle] of Object.entries(cycles)) {
	const original = SelectedAbilityDescriptions[id] || AbilityDescriptionOverrides[id];
	bankedPressureText[id] = {
		shortDesc: id === 'razorcurrent' ?
			'Strong Jaw + Rough Skin. Two Water/Dark hits charge a bite that calls rain. Two-turn cooldown.' :
			'Sound hits clear Taunt and confusion, then guard against special attacks and ready a team heal.',
		desc: (id === 'razorcurrent' ?
			'Biting moves have 1.5× power. Contact attackers lose 1/8 max HP.' :
			original.desc) + ' ' + cycle.detail +
			' A charged attack spends both even if it misses or is blocked.',
	};
	for (const name of [cycle.charge, cycle.ready]) {
		bankedPressureConditions[name.toLowerCase().replace(/ /g, '') as ID] = {
			name, noCopy: true,
			onStart(pokemon) { this.add('-start', pokemon, name); },
			onEnd(pokemon) { this.add('-end', pokemon, name, '[silent]'); },
		};
	}
}

export function installBankedPressure(abilities: AbilityDataTable) {
	for (const [id, cycle] of Object.entries(cycles)) {
		const ability = abilities[id as ID];
		Object.assign(ability, bankedPressureText[id]);
		const charge = cycle.charge.toLowerCase().replace(/ /g, '');
		const ready = cycle.ready.toLowerCase().replace(/ /g, '');
		const bank = id + 'Banked';
		const originalStart = ability.onStart;
		const originalPower = ability.onBasePower;
		if (id === 'razorcurrent') {
			ability.onTryAddVolatile = function (status, holder) {
				if (status.id === 'flinch' && holder.volatiles[ready]) return null;
			};
			ability.onSourceModifyDamage = function (damage, source, holder, move) {
				if ((holder.volatiles[charge] || holder.volatiles[ready]) && !source.isAlly(holder) &&
					this.isBlockablePriority(move, 0)) {
					return this.chainModify(0.75);
				}
			};
		}
		if (id === 'heavenlychorus') {
			const originalDamage = ability.onSourceModifyDamage;
			ability.onSourceModifyDamage = function (damage, source, holder, move) {
				if (holder.volatiles[ready] && !source.isAlly(holder) && move.category === 'Special') {
					this.chainModify(0.8);
				}
				return originalDamage?.call(this, damage, source, holder, move);
			};
		}
		ability.onStart = function (holder) {
			originalStart?.call(this, holder);
			if (id === 'razorcurrent' && this.turn <= holder.m.bloodwakeRestUntil) {
				holder.addVolatile(holder.m.feedingCurrent ? 'feedingcurrent' : 'bloodwakecircling');
			}
			if (holder.m[bank]) holder.addVolatile(holder.m[bank]);
			delete holder.m[bank];
		};
		ability.onEnd = function (holder) {
			if (holder.beingCalledBack && holder.hp) {
				holder.m[bank] = holder.volatiles[ready] ? ready : holder.volatiles[charge] ? charge : undefined;
			} else {
				delete holder.m[bank];
			}
			holder.removeVolatile(ready);
			holder.removeVolatile(charge);
			if (id === 'razorcurrent') {
				holder.removeVolatile('bloodwakecircling');
				holder.removeVolatile('feedingcurrent');
			}
		};
		ability.onTryMove = function (holder, target, move: PressureMove) {
			if (move.category === 'Status' || !cycle.releases(move) || !holder.removeVolatile(ready)) return;
			move.pressureRelease = holder;
			if (id === 'razorcurrent') {
				holder.m.feedingCurrent = false;
				holder.m.bloodwakeRestUntil = this.turn + 2;
				holder.addVolatile('bloodwakecircling');
			}
			this.add('-activate', holder, 'ability: ' + ability.name);
		};
		ability.onBasePower = function (power, holder, target, move: PressureMove) {
			if ('power' in cycle && move.pressureRelease === holder) this.chainModify(cycle.power);
			return originalPower?.call(this, power, holder, target, move);
		};
		const record = (damage: number, target: Pokemon, holder: Pokemon, move: PressureMove) => {
			if (damage > 0 && move?.effectType === 'Move' && move.category !== 'Status' && !holder.isAlly(target)) {
				(move.pressureHit ||= new Set()).add(target);
			}
		};
		ability.onSourceAfterSubDamage = record;
		ability.onSourceAfterDamageApplied = record;
		ability.onAnyAfterAttackResolved = function (holder, target, move: PressureMove) {
			if (holder !== this.effectState.target) return;
			if (!move.pressureHit?.size || !holder.hp || !holder.isActive) return;
			const count = move.pressureHit.size;
			delete move.pressureHit;
			if (move.pressureRelease === holder) {
				if (id === 'razorcurrent') {
					holder.m.feedingCurrent = true;
					holder.removeVolatile('bloodwakecircling');
					holder.addVolatile('feedingcurrent');
					this.field.setPressureWeather('raindance', holder, this.effect);
				}
				if (id === 'heavenlychorus') {
					for (const ally of holder.alliesAndSelf()) {
						if (ally.hp) this.heal(ally.baseMaxhp / 8, ally, holder, this.effect);
					}
				}
			} else if (!holder.volatiles[ready] && cycle.builds(move)) {
				if (id === 'razorcurrent' && this.turn <= holder.m.bloodwakeRestUntil) return;
				for (let i = 0; i < count && !holder.volatiles[ready]; i++) {
					const next = holder.removeVolatile(charge) ? ready : charge;
					holder.addVolatile(next);
					if (id === 'heavenlychorus') {
						const screen = next === charge ? 'mist' : 'safeguard';
						if (!holder.side.getSideCondition(screen) && holder.side.addSideCondition(screen, holder, this.effect)) {
							holder.side.sideConditions[screen].duration = 3;
						}
					}
					if (id === 'heavenlychorus' && next === charge) {
						for (const ally of holder.alliesAndSelf()) {
							if (!ally.hp) continue;
							ally.removeVolatile('taunt');
							ally.removeVolatile('confusion');
						}
					}
					this.heal(holder.baseMaxhp / 16, holder, holder, this.effect);
				}
			}
		};
	}
}
