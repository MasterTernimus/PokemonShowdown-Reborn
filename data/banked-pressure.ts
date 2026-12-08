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
		detail: 'Water- and Dark-type attacks that damage a foe or its Substitute build Bloodwake. The first charge raises the higher of Attack or Sp. Atk by 1 stage and restores 1/16 max HP. The second raises Speed by 1 stage, restores 1/16 max HP, and readies the next damaging bite to summon rain for 5 turns if it hits a foe or its Substitute. Using that bite spends the charges and removes the stat stages Bloodwake granted. Switching banks charges and clears their stat boosts. After spending them, the holder circles through the next two turns, even on the bench.',
	},
	heavenlychorus: {
		charge: 'Chorus Charge', ready: 'Chorus Ready', power: 1.25,
		builds: (move: ActiveMove) => !!move.flags.sound,
		releases: (move: ActiveMove) => !!move.flags.sound,
		detail: chorusChargeDetails,
	},
};

type PressureMove = ActiveMove & { pressureRelease?: Pokemon, pressureHit?: Pokemon };
export const bankedPressureConditions: ConditionDataTable = {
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
		const creditKey = 'razorCurrentCredits';
		const originalStart = ability.onStart;
		const originalPower = ability.onBasePower;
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
			if (id === 'razorcurrent' && this.turn <= holder.m.bloodwakeRestUntil) holder.addVolatile('bloodwakecircling');
			if (holder.m[bank]) holder.addVolatile(holder.m[bank]);
			delete holder.m[bank];
		};
		ability.onEnd = function (holder) {
			if (holder.beingCalledBack && holder.hp) {
				holder.m[bank] = holder.volatiles[ready] ? ready : holder.volatiles[charge] ? charge : undefined;
				if (id === 'razorcurrent') delete holder.m[creditKey];
			} else {
				delete holder.m[bank];
				if (id === 'razorcurrent') clearBloodwakeCredits(this, holder);
			}
			holder.removeVolatile(ready);
			holder.removeVolatile(charge);
			if (id === 'razorcurrent') holder.removeVolatile('bloodwakecircling');
		};
		ability.onTryMove = function (holder, target, move: PressureMove) {
			if (move.category === 'Status' || !cycle.releases(move) || !holder.removeVolatile(ready)) return;
			move.pressureRelease = holder;
			if (id === 'razorcurrent') {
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
				move.pressureHit = holder;
			}
		};
		ability.onSourceAfterSubDamage = record;
		ability.onSourceAfterDamageApplied = record;
		ability.onAnyAfterAttackResolved = function (holder, target, move: PressureMove) {
			if (holder !== this.effectState.target) return;
			if (move.pressureRelease === holder && id === 'razorcurrent') {
				clearBloodwakeCredits(this, holder);
			}
			if (move.pressureHit !== holder || !holder.hp || !holder.isActive) return;
			delete move.pressureHit;
			if (move.pressureRelease === holder) {
				if (id === 'razorcurrent') this.field.setWeather('raindance', holder, this.effect);
				if (id === 'heavenlychorus') {
					for (const ally of holder.alliesAndSelf()) {
						if (ally.hp) this.heal(ally.baseMaxhp / 8, ally, holder, this.effect);
					}
				}
			} else if (!holder.volatiles[ready] && cycle.builds(move)) {
				if (id === 'razorcurrent' && this.turn <= holder.m.bloodwakeRestUntil) return;
				const next = holder.removeVolatile(charge) ? ready : charge;
				holder.addVolatile(next);
				if (id === 'razorcurrent') {
					const stat = next === ready ? 'spe' :
						holder.getStat('atk', false, true) > holder.getStat('spa', false, true) ? 'atk' : 'spa';
					const before = holder.boosts[stat];
					this.boost({ [stat]: 1 }, holder, holder, this.effect);
					const gained = holder.boosts[stat] - before;
					const credits = holder.m[creditKey] || (holder.m[creditKey] = {});
					credits[stat] = (credits[stat] || 0) + gained;
				} else if (next === charge) {
					for (const ally of holder.alliesAndSelf()) {
						if (!ally.hp) continue;
						ally.removeVolatile('taunt');
						ally.removeVolatile('confusion');
					}
				}
				this.heal(holder.baseMaxhp / 16, holder, holder, this.effect);
			}
		};
	}
}

function clearBloodwakeCredits(battle: Battle, holder: Pokemon) {
	const creditKey = 'razorCurrentCredits';
	const credits = holder.m[creditKey] as Partial<Record<'atk' | 'spa' | 'spe', number>> | undefined;
	if (!credits) return;
	for (const stat of ['atk', 'spa', 'spe'] as const) {
		const credit = credits[stat] || 0;
		if (!credit) continue;
		holder.setBoost({ [stat]: Math.max(-6, Math.min(6, holder.boosts[stat] - credit)) });
		battle.add('-setboost', holder, stat, holder.boosts[stat], '[from] ability: Razor Current');
	}
	delete holder.m[creditKey];
}
