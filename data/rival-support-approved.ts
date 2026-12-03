import type { AbilityDataTable } from '../sim/dex-abilities';
import { skipPassiveComponent, SignaturePassiveComponents } from './passive-ability-cleanup';

function rivalHeal(battle: Battle, pokemon: Pokemon) {
	if (!pokemon.hp || !pokemon.isActive) return;
	const effect = battle.dex.abilities.get('rivalresolve');
	const healed = pokemon.heal(pokemon.baseMaxhp / 8, pokemon, effect);
	if (healed) {
		battle.add('-heal', pokemon, pokemon.getHealth, '[from] ability: Rival Resolve');
		battle.runEvent('Heal', pokemon, pokemon, effect, healed);
	}
}
function ordinary(move: ActiveMove) {
	return !move.sourceEffect && !move.isZ && !move.isMax;
}
function bondEligible(move: ActiveMove) {
	return (
		ordinary(move) &&
		move.category !== 'Status' &&
		!move.multihit &&
		!move.damage &&
		!move.damageCallback &&
		!move.ohko &&
		!move.flags.noparentalbond &&
		!move.flags.charge &&
		!move.flags.recharge &&
		!move.flags.futuremove &&
		!move.selfdestruct &&
		['normal', 'any', 'adjacentFoe', 'adjacentAlly'].includes(move.target) &&
		!['fling', 'naturalgift', 'endeavor', 'beatup', 'rollout', 'iceball', 'uproar'].includes(move.id)
	);
}
export function installRivalSupport(a: AbilityDataTable) {
	SignaturePassiveComponents.rivalresolve = ['poisonheal'];
	for (const key of Object.keys(a.poisonheal)) {
		const fn = (a.poisonheal as any)[key];
		if (!key.startsWith('on') || typeof fn !== 'function') continue;
		(a.poisonheal as any)[key] = function (this: Battle, ...args: any[]) {
			if (!skipPassiveComponent(this, this.effectState.target, 'poisonheal'))
				return fn.apply(this, args);
		};
	}
	const apexModify = a.apexvenom.onModifyMove!;
	a.apexvenom = {
		...a.apexvenom,
		onModifyMove(move, source, target) {
			apexModify.call(this, move, source, target);
		},
		onBasePowerPriority: 20,
		onBasePower(power, source, target, move) {
			return a.strongjaw.onBasePower!.call(this, power, source, target, move);
		},
	};
	const siriusStart = a.sirius.onStart;
	a.sirius = {
		...a.sirius,
		onStart(p) {
			p.syncDrakeFang();
			siriusStart?.call(this, p);
		},
	};
	a.rivalresolve = {
		name: 'Rival Resolve',
		num: 11479,
		rating: 5,
		flags: {},
		onDamagePriority: 1,
		onDamage(damage, target, source, effect) {
			if (['psn', 'tox'].includes(effect.id)) {
				rivalHeal(this, target);
				return false;
			}
		},
		onResidual(p) {
			if (
				(this.field.isTerrain(['corrosiveterrain', 'wastelandterrain']) && p.isGrounded()) ||
				this.field.isTerrain(['corrosivemistterrain', 'murkwatersurfaceterrain'])
			)
				rivalHeal(this, p);
		},
	};
	a.counterclaw = {
		name: 'Counterclaw',
		num: 47621,
		rating: 2,
		flags: {},
		onModifyCritRatio(ratio, user, target, move) {
			if (user.isAlly(target) || (move.id !== 'crushclaw' && move.id !== 'scarclaw')) return;
			if (user.attackedBy.some(hit => hit.thisTurn && hit.contact && hit.source === target)) return ratio + 1;
		},
	};
	a.rivalmalice = {
		name: 'Rival Malice',
		num: 11480,
		rating: 5,
		flags: {},
		onModifyDamage(damage, source, target, move) {
			if (move.category !== 'Status' && !move.damage && !move.damageCallback && !move.ohko)
				return this.chainModify(1 + (0.5 * target.hp) / target.maxhp);
		},
	};
	const venom = a.venomarmor;
	a.venomarmor = {
		...a.dualwield,
		...a.battlearmor,
		name: 'Venom Armor',
		num: venom.num,
		rating: 4,
		onBasePowerPriority: 20,
		onBasePower: venom.onBasePower,
	};
	a.toxicarmor = {
		...a.battlearmor,
		name: 'Toxic Armor',
		num: a.toxicarmor.num,
		rating: 5,
		onAfterMega(pokemon) {
			if (pokemon.species.id === 'zangoosemega' && !pokemon.status) {
				pokemon.setStatus('psn', pokemon, this.effect, true);
			}
		},
		onBasePowerPriority: a.toxicboost.onBasePowerPriority,
		onBasePower: a.toxicboost.onBasePower,
	};
	// Merge every Venam callback, retaining Sirius callbacks on overlapping events.
	for (const [key, value] of Object.entries(a.venamskiss)) {
		if (!key.startsWith('on')) continue;
		const old = (a.sirius as any)[key];
		(a.sirius as any)[key] =
			typeof value === 'function' && typeof old === 'function' ?
				function (this: Battle, ...args: any[]) {
					const first = old.apply(this, args),
						second = value.apply(this, args);
					return second === undefined ? first : second;
				} :
				value;
	}
	a.sirius = {
		...a.sirius,
		flags: {
			cantsuppress: 1, failroleplay: 1, noreceiver: 1, noentrain: 1, notrace: 1, failskillswap: 1,
		},
		onResidualOrder: a.shedskin.onResidualOrder,
		onResidualSubOrder: a.shedskin.onResidualSubOrder,
		onResidual(pokemon) {
			return this.dex.abilities.get('shedskin').onResidual?.call(this, pokemon);
		},
	};

	SignaturePassiveComponents.mycelialbond = ['dryskin'];
	SignaturePassiveComponents.twinfang = ['rivalry'];
	a.twinfang = {
		name: 'Twin Fang',
		num: 11486,
		rating: 5,
		flags: {},
		onBasePowerPriority: a.rivalry.onBasePowerPriority,
		onBasePower: a.rivalry.onBasePower,
		onAnyModifyDamage: a.rivalry.onAnyModifyDamage,
		onPrepareHit(source, target, move) {
			if (bondEligible(move) && move.flags.contact) {
				move.multihit = 2;
				(move as any).twinFang = true;
				move.multiaccuracy = false;
			}
		},
	};
	a.mycelialbond = {
		...a.dryskin,
		name: 'Mycelial Bond',
		num: 11481,
		rating: 5,
		onAnyPrepareHit(source, target, move) {
			const holder = this.effectState.target as Pokemon;
			if (source.hasAbilityOrPassive('twinfang') && move.flags.contact) return;
			if (
				!holder.hp ||
				!holder.isActive ||
				(holder !== source && !source.adjacentAllies().includes(holder)) ||
				!bondEligible(move)
			)
				return;
			move.multihit = 2;
			(move as any).mycelialBond = true;
			move.multiaccuracy = false;
		},
	};

	const scrap = a.scrapbreaker;
	a.scrapbreaker = {
		...scrap,
		onStart() {},
		onModifyMove(move, p, target) {
			const ignoreAbility = move.ignoreAbility;
			scrap.onModifyMove!.call(this, move, p, target);
			move.ignoreAbility = ignoreAbility;
			if (move.type !== 'Steel') return;
			const old = move.onEffectiveness;
			move.onEffectiveness = function (mod, foe, type, attack) {
				const result = old?.call(this, mod, foe, type, attack);
				return type === 'Steel' ? 1 : result;
			};
		},
		onSourceDamagingHit(damage, target, source, move) {
			scrap.onSourceDamagingHit!.call(this, damage, target, source, move);
			if (
				damage > 0 &&
				!target.isAlly(source) &&
				target.hasType('Steel') &&
				source.m.scrapbreakerTurn !== this.turn
			) {
				source.m.scrapbreakerTurn = this.turn;
				this.boost({ atk: 1 }, source, source, this.effect);
			}
		},
	};
	for (const id of ['rivalresolve', 'rivalmalice'] as const)
		for (const key of Object.keys(a[id])) {
			const fn = (a[id] as any)[key];
			if (!key.startsWith('on') || typeof fn !== 'function') continue;
			(a[id] as any)[key] = function (this: Battle, ...args: any[]) {
				if (!skipPassiveComponent(this, this.effectState.target, id)) return fn.apply(this, args);
			};
		}
}
