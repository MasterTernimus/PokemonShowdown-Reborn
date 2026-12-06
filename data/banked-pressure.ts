import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';
import { AbilityDescriptionOverrides } from './ability-descriptions';
import { SelectedAbilityDescriptions } from './selected-mega-simplification-data';

const cycles = {
	razorcurrent: {
		charge: 'Bloodwake Charge', ready: 'Bloodwake Ready', power: 1.3,
		builds: (move: ActiveMove) => ['Water', 'Dark'].includes(move.type),
		releases: (move: ActiveMove) => !!move.flags.bite,
		detail: 'Water- and Dark-type attacks that damage a foe or its Substitute build Bloodwake. The first charge raises the higher of Attack or Sp. Atk by 1 stage and restores 1/16 max HP. The second raises Speed by 1 stage, restores 1/16 max HP, and readies the next damaging bite for 1.3× power. Using that bite spends the charges and removes the stat stages Bloodwake granted. Charges persist through switching; the stat boosts do not.',
	},
	heavenlychorus: {
		charge: 'Chorus Charge', ready: 'Chorus Ready', power: 1.25,
		builds: (move: ActiveMove) => !!move.flags.sound,
		releases: (move: ActiveMove) => !!move.flags.sound,
		detail: 'Each sound attack that damages a foe or its Substitute banks one charge. The first charge raises the higher of Attack or Sp. Atk by 1 stage and restores 1/16 max HP. The second raises Speed by 1 stage, restores 1/16 max HP, and readies the next sound attack for 1.25× power. If that attack damages a foe or its Substitute, the user and its active allies each recover 1/8 max HP. Charges persist through switching; the stat boosts do not.',
	},
};

type PressureMove = ActiveMove & { pressureRelease?: Pokemon, pressureHit?: Pokemon };
export const bankedPressureConditions: ConditionDataTable = {};
export const bankedPressureText: Record<string, { shortDesc: string, desc: string }> = {};
for (const [id, cycle] of Object.entries(cycles)) {
	const original = SelectedAbilityDescriptions[id] || AbilityDescriptionOverrides[id];
	bankedPressureText[id] = {
		shortDesc: id === 'razorcurrent' ?
			'Drizzle, Strong Jaw, Speed Boost; Water/Dark hits build Bloodwake for a powered bite.' :
			'Pixilate, Cloud Nine, Fluffy; sound hits raise offense, then Speed, and power a team-healing chorus.',
		desc: original.desc + ' ' + cycle.detail +
			' Charges persist through switching. A charged attack spends both even if it misses or is blocked.',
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
		ability.onStart = function (holder) {
			originalStart?.call(this, holder);
			if (holder.m[bank]) holder.addVolatile(holder.m[bank]);
			delete holder.m[bank];
		};
		ability.onEnd = function (holder) {
			if (holder.beingCalledBack && holder.hp) {
				holder.m[bank] = holder.volatiles[ready] ? ready : holder.volatiles[charge] ? charge : undefined;
			} else {
				delete holder.m[bank];
				removeBankedPressureCredits(this, holder, id);
			}
			holder.removeVolatile(ready);
			holder.removeVolatile(charge);
		};
		ability.onTryMove = function (holder, target, move: PressureMove) {
			if (move.category === 'Status' || !cycle.releases(move) || !holder.removeVolatile(ready)) return;
			move.pressureRelease = holder;
			this.add('-activate', holder, 'ability: ' + ability.name);
		};
		ability.onBasePower = function (power, holder, target, move: PressureMove) {
			if (move.pressureRelease === holder) this.chainModify(cycle.power);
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
			if (move.pressureRelease === holder && ['razorcurrent', 'heavenlychorus'].includes(id)) {
				removeBankedPressureCredits(this, holder, id);
			}
			if (move.pressureHit !== holder || !holder.hp || !holder.isActive) return;
			delete move.pressureHit;
			if (move.pressureRelease === holder) {
				if (id === 'heavenlychorus') {
					for (const ally of holder.alliesAndSelf()) {
						if (ally.hp) this.heal(ally.baseMaxhp / 8, ally, holder, this.effect);
					}
				}
			} else if (!holder.volatiles[ready] && cycle.builds(move)) {
				const next = holder.removeVolatile(charge) ? ready : charge;
				holder.addVolatile(next);
				if (id === 'razorcurrent' || id === 'heavenlychorus') {
					const stat = next === ready ? 'spe' :
						holder.getStat('atk', false, true) > holder.getStat('spa', false, true) ? 'atk' : 'spa';
					const before = holder.boosts[stat];
					this.boost({[stat]: 1}, holder, holder, this.effect);
					const gained = holder.boosts[stat] - before;
					const creditKey = id === 'razorcurrent' ? 'razorCurrentCredits' : 'heavenlyChorusCredits';
					const credits = holder.m[creditKey] || (holder.m[creditKey] = {});
					credits[stat] = (credits[stat] || 0) + gained;
					this.heal(holder.baseMaxhp / 16, holder, holder, this.effect);
				}
			}
		};
	}
}

function removeBankedPressureCredits(battle: Battle, holder: Pokemon, id: string) {
	const creditKey = id === 'razorcurrent' ? 'razorCurrentCredits' : 'heavenlyChorusCredits';
	const credits = holder.m[creditKey] as Partial<Record<'atk' | 'spa' | 'spe', number>> | undefined;
	if (!credits) return;
	for (const stat of ['atk', 'spa', 'spe'] as const) {
		const credit = credits[stat] || 0;
		if (!credit) continue;
		holder.setBoost({[stat]: Math.max(-6, Math.min(6, holder.boosts[stat] - credit))});
		battle.add('-setboost', holder, stat, holder.boosts[stat], `[from] ability: ${id === 'razorcurrent' ? 'Razor Current' : 'Heavenly Chorus'}`);
	}
	delete holder.m[creditKey];
}
