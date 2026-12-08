import type { AbilityDataTable } from '../sim/dex-abilities';

const pressureCycles = {
	alchemistsurge: ['wardcharge', 'wardready'],
	alchemistsight: ['fracturecharge', 'fractureready'],
	tremor: ['seismiccharge', 'seismicready'],
	shadowcurrent: ['mistcharge', 'mistready'],
	wrathshield: ['bastioncharge', 'bastionready'],
} as const;

type PressureAttack = ActiveMove & { signaturePressureUser?: Pokemon, bastionBlocks?: Set<Pokemon>, aftershockTargets?: Set<Pokemon> };

function buildPressure(battle: Battle, holder: Pokemon, charge: string, ready: string) {
	if (holder.volatiles[ready]) return;
	if (holder.removeVolatile(charge)) {
		holder.addVolatile(ready);
	} else {
		holder.addVolatile(charge);
		battle.heal(holder.baseMaxhp / 16, holder, holder, holder.getAbility());
	}
}

export function recordBastionBlock(battle: Battle, holder: Pokemon, move: PressureAttack) {
	if (!holder.hasAbility('wrathshield') || move.bastionBlocks?.has(holder)) return;
	(move.bastionBlocks ||= new Set()).add(holder);
	buildPressure(battle, holder, ...pressureCycles.wrathshield);
}

export function installSignaturePressure(abilities: AbilityDataTable) {
	for (const [id, [charge, ready]] of Object.entries(pressureCycles)) {
		const ability = abilities[id as ID];
		if (id === 'tremor') {
			ability.onDamagePriority = 1;
			ability.onDamage = function (damage, holder, source, effect) {
				if (damage <= 0 || effect.effectType !== 'Move' || effect.category === 'Status' ||
					!source || holder.isAlly(source)) return;
				if (holder.volatiles.aftershockguard || (effect as PressureAttack).aftershockTargets?.has(holder)) {
					return this.modify(damage, 0.75);
				}
			};
			ability.onAfterDamageApplied = function (damage, holder, source, effect) {
				if (!damage || effect.effectType !== 'Move' || effect.category === 'Status' ||
					!source || holder.isAlly(source) || !holder.removeVolatile('aftershockguard')) return;
				((effect as PressureAttack).aftershockTargets ||= new Set()).add(holder);
				this.add('-activate', holder, 'Aftershock Guard');
			};
		}
		ability.onSourceDamagingHit = function (damage, target, holder, move: PressureAttack) {
			if (!damage || !holder.hp || target.isAlly(holder) || move.category === 'Status' ||
				move.signaturePressureUser === holder) return;
			const qualifies = id === 'tremor' ? move.flags.sound :
				id === 'shadowcurrent' ? this.movehasType(move, ['Water', 'Dark']) :
				id === 'wrathshield' ? holder.volatiles[ready] && this.movehasType(move, ['Grass', 'Fighting']) :
				this.movehasType(move, 'Psychic');
			if (!qualifies) return;
			move.signaturePressureUser = holder;
			if (holder.removeVolatile(ready)) {
				this.add('-activate', holder, 'ability: ' + ability.name);
				if (id === 'alchemistsurge') {
					for (const ally of holder.alliesAndSelf()) {
						if (ally.hp) this.heal(ally.baseMaxhp / 8, ally, holder, this.effect);
					}
				} else if (id === 'alchemistsight') {
					if (target.hp) this.boost({def: -1}, target, holder, this.effect);
				} else if (id === 'wrathshield') {
					if (!holder.side.getSideCondition('reflect') && holder.side.addSideCondition('reflect', holder, this.effect)) {
						holder.side.sideConditions.reflect.duration = 3;
					}
				} else if (id === 'shadowcurrent') {
					const negative: SparseBoostsTable = {};
					for (const stat of Object.keys(holder.boosts) as BoostID[]) {
						if (holder.boosts[stat] < 0) negative[stat] = 0;
					}
					if (Object.keys(negative).length) {
						holder.setBoost(negative);
						this.add('-clearnegativeboost', holder, '[from] ability: Aegis Tide');
					}
				} else {
					holder.addVolatile('aftershockguard');
					for (const screen of ['reflect', 'lightscreen', 'auroraveil']) {
						target.side.removeSideCondition(screen);
					}
				}
			} else {
				buildPressure(this, holder, charge, ready);
			}
		};
		ability.onEnd = function (holder) {
			if (id === 'tremor') holder.removeVolatile('aftershockguard');
			if (holder.beingCalledBack && holder.hp) {
				holder.m.bankedSignaturePressure = holder.volatiles[ready] ? ready : holder.volatiles[charge] ? charge : undefined;
			} else {
				delete holder.m.bankedSignaturePressure;
			}
			holder.removeVolatile(ready);
			holder.removeVolatile(charge);
		};
		const start = ability.onStart;
		ability.onStart = function (holder) {
			start?.call(this, holder);
			const bank = holder.m.bankedSignaturePressure;
			if (bank === charge || bank === ready) holder.addVolatile(bank);
			delete holder.m.bankedSignaturePressure;
		};
	}
}
