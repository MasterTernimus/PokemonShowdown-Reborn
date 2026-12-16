import type { MoveDataTable } from '../sim/dex-moves';

const fire = { base: 'willowisp', name: 'Capital Ablaze', ability: 'worldinashes' };
const slice = { base: 'nightslash', name: 'Crimson Carve', ability: 'bloodstainedsmile' };
const pack = { base: 'beatup', name: 'Witchbeast Parade', ability: 'witchbeasttamer' };

export const PrideSignatures = {
	houndoom: fire, houndoomvoid: fire,
	houndoommega: { ...fire, ability: 'hellfireeclipse' }, houndoomvoidmega: { ...fire, ability: 'hellfireeclipse' },
	chandelure: fire, chandeluremega: { ...fire, ability: 'soulcremation' },
	sneasler: slice, banette: slice, seviper: slice, absol: slice,
	sevipermega: { ...slice, ability: 'sirius' }, absolmegaz: { ...slice, ability: 'omenedge' },
	weavile: pack, weavilemega: { ...pack, ability: 'froststalker' },
	thievul: pack, honchkrow: pack, persianalola: pack, vespiquen: pack,
};

export function prideRoute(user: Pokemon, base: string) {
	const route = PrideSignatures[user.species.id as keyof typeof PrideSignatures];
	if (route?.base === base && user.hasAbility(route.ability)) return route;
}

export const PrideMoveText = {
	capitalablaze: {
		name: fire.name, shortDesc: 'Adaptive. 50% burn. Great Fire raises power to 130 and guarantees burn.',
		desc: 'Uses the higher offense. Has a 50% chance to burn. During The Great Fire, has 130 power and always burns. ' +
			'Ignites Flower Garden at stage 3+ unless rain or Water Sport prevents it.',
	},
	crimsoncarve: {
		name: slice.name, shortDesc: 'Adaptive. High critical rate. Blocks healing below half HP for 2 turns.',
		desc: 'Uses the higher offense. High critical rate. A foe left below half HP cannot heal for 2 turns. ' +
			'Mega Absol Z retains the screen breaks of Dread Crescent.',
	},
	witchbeastparade: {
		name: pack.name, shortDesc: 'Adaptive. 3 hits, 35 power each vs Hunted. Last hit lowers higher offense.',
		desc: 'Uses the higher offense. Hits three times at 30 power, or 35 against an already Hunted foe. ' +
			'The third hit lowers the higher attack stat by 1.',
	},
};

export function installPrideMoves(moves: MoveDataTable) {
	moves.capitalablaze = {
		...PrideMoveText.capitalablaze, num: 33974, isNonstandard: 'Custom', type: 'Fire', category: 'Special',
		pp: 15, accuracy: 100, basePower: 100, priority: 0, target: 'normal',
		flags: { protect: 1, mirror: 1, adaptivecategory: 1 }, secondary: { chance: 50, status: 'brn' },
		onAfterHit(foe, user, move) {
			if (!user.isAlly(foe)) this.field.igniteFlowerGarden(user, move);
		},
		onModifyMove(move, user) {
			if (user.volatiles.thegreatfire) {
				move.basePower = 130;
				move.secondaries = [{ chance: 100, status: 'brn' }];
			}
		},
	};
	const omen = moves.crimsoncarve;
	moves.crimsoncarve = {
		onModifyMove(move, user) {
			if (user.species.id === 'absolmegaz') (move as { id: ID }).id = 'nightslash' as ID;
		},
		...PrideMoveText.crimsoncarve, num: 32971, isNonstandard: 'Custom', type: 'Dark', category: 'Physical',
		pp: 15, accuracy: 100, basePower: 85, priority: 0, target: 'normal', critRatio: 2,
		flags: { protect: 1, mirror: 1, adaptivecategory: 1, megasignature: 1, slicing: 1, contact: 1 },
		onBasePower(power, user, target, move) {
			if (user.species.id === 'absolmegaz') {
				return omen.onBasePower?.call(this, power, user, target, move);
			}
		},
		onAfterHit(target, user, move) {
			if (user.species.id === 'absolmegaz') omen.onAfterHit?.call(this, target, user, move);
			if (target.hp && target.hp * 2 < target.maxhp && !target.isAlly(user) &&
				!target.getVolatile('healblock') && target.addVolatile('healblock', user, move)) {
				target.volatiles.healblock.duration = 2;
			}
		},
	};
	moves.witchbeastparade = {
		...PrideMoveText.witchbeastparade, num: 33976, isNonstandard: 'Custom', type: 'Dark', category: 'Physical',
		pp: 10, accuracy: 100, basePower: 30, priority: 0, target: 'normal', multihit: 3,
		flags: { protect: 1, mirror: 1, adaptivecategory: 1 },
		onModifyMove(move, user, target) {
			if (user.m.huntedFoe === target) move.basePower = 35;
		},
		onAfterHit(target, user, move) {
			if (move.hit !== 3 || !target.hp || target.isAlly(user)) return;
			const physical = target.getStat('atk', false, true) >= target.getStat('spa', false, true);
			this.boost(physical ? { atk: -1 } : { spa: -1 }, target, user, move);
		},
	};
}

// Convert before BeforeMove (including Taunt). Retain the learned ID for PP and field checks.
export function preparePrideMove(move: ActiveMove, user: Pokemon) {
	const route = prideRoute(user, move.id);
	if (!route || route.name === move.name || move.isZ || move.isMax) return;
	const signature = user.battle.dex.getActiveMove(route.name);
	const category = user.getStat('atk', false, true) > user.getStat('spa', false, true) ? 'Physical' : 'Special';
	Object.assign(move, signature, { id: move.id, category, status: undefined, onModifyMove: signature.onModifyMove });
}
