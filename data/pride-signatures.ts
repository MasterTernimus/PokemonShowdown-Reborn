import type { MoveDataTable } from '../sim/dex-moves';

const fire = { base: 'willowisp', name: 'Capital Ablaze', ability: 'worldinashes' };
const slice = { base: 'nightslash', name: 'Crimson Carve', ability: 'bloodstainedsmile' };
const pack = { base: 'beatup', name: 'Witchbeast Parade', ability: 'witchbeasttamer' };
const mercy = { base: 'healpulse', name: 'Mercy’s Debt', ability: 'falsememories' };
const fate = { base: 'futuresight', name: 'Written Fate', ability: 'predestinedend' };
const sphere = { base: 'flashcannon', name: 'Perfect Sphere', ability: 'perfectconstruction' };
const light = { base: 'swift', name: 'Lightfall', ability: 'radiantmalice' };

export const PrideSignatures = {
	delcatty: mercy, indeedeef: mercy, audino: mercy, audinomega: { ...mercy, ability: 'divineintervention' },
	gothitelle: fate, delphox: fate, delphoxmega: { ...fate, ability: 'astralwitchcraft' },
	houndoom: fire, houndoomvoid: fire,
	houndoommega: { ...fire, ability: 'hellfireeclipse' }, houndoomvoidmega: { ...fire, ability: 'hellfireeclipse' },
	chandelure: fire, chandeluremega: { ...fire, ability: 'soulcremation' },
	sneasler: slice, banette: slice, seviper: slice, absol: slice,
	sevipermega: { ...slice, ability: 'sirius' }, absolmegaz: { ...slice, ability: 'omenedge' },
	weavile: pack, weavilemega: { ...pack, ability: 'froststalker' },
	thievul: pack, honchkrow: pack, persianalola: pack, vespiquen: pack,
};

export const SkillSignatures = {
	...PrideSignatures,
	durant: sphere, scizor: sphere, wormadamtrash: sphere, scizormega: { ...sphere, ability: 'ironvise' },
	heliolisk: light, jolteon: light, zeraora: light, accelgor: light,
};

const idol = { base: 'alluringvoice', name: 'Starlit Lie', ability: 'perfectidol' };
export const StarSignatures = {
	delcatty: idol, swanna: idol, persian: { base: 'darkpulse', name: 'Curtain Fall', ability: 'finalcut' },
};

export function prideRoute(user: Pokemon, base: string) {
	const star = StarSignatures[user.species.id as keyof typeof StarSignatures];
	const route = star?.base === base ? star : SkillSignatures[user.species.id as keyof typeof SkillSignatures];
	if (route?.name === sphere.name && user.m.construction !== 2) return;
	if (route?.base === base && user.hasAbility(route.ability)) return route;
}

export const PrideMoveText = {
	starlitlie: {
		name: 'Starlit Lie', shortDesc: 'Adaptive sound. Confuses foes that gained stats this turn. White Star clears user’s stat drops.',
	},
	curtainfall: {
		name: 'Curtain Fall', shortDesc: 'Adaptive pulse. Clears the highest boosted stat on a Black Star hit.',
	},
	perfectsphere: {
		name: sphere.name, shortDesc: 'Two charges. Adaptive. Ignores screens and positive defenses.',
	},
	lightfall: {
		name: light.name, shortDesc: 'Adaptive. Uses the primary type. 105 BP during Sublight. Hits adjacent foes.',
	},
	mercysdebt: {
		name: mercy.name, shortDesc: 'Heals an ally by half. Against foes, drains 1/8 max HP and blocks healing for 3 turns.',
	},
	writtenfate: {
		name: fate.name, shortDesc: 'Adaptive. Strikes next turn. Ignores screens and Substitute against burned foes.',
	},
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
	moves.starlitlie = {
		...moves.alluringvoice, ...PrideMoveText.starlitlie, num: 34206, isNonstandard: 'Custom',
		basePower: 90, flags: { ...moves.alluringvoice.flags, adaptivecategory: 1 },
	};
	moves.curtainfall = {
		...moves.darkpulse, ...PrideMoveText.curtainfall, num: 34207, isNonstandard: 'Custom',
		basePower: 90, flags: { ...moves.darkpulse.flags, adaptivecategory: 1 },
	};
	moves.perfectsphere = {
		...PrideMoveText.perfectsphere, num: 34201, isNonstandard: 'Custom', type: 'Steel', category: 'Special',
		pp: 10, accuracy: true, basePower: 110, priority: 0, target: 'normal',
		flags: { protect: 1, mirror: 1, adaptivecategory: 1, bullet: 1 },
		ignorePositiveDefensive: true,
		onModifyMove(move) { move.ignoreScreens = true; },
	};
	moves.lightfall = {
		...PrideMoveText.lightfall, num: 34202, isNonstandard: 'Custom', type: 'Normal', category: 'Special',
		pp: 20, accuracy: true, basePower: 85, priority: 0, target: 'allAdjacentFoes',
		flags: { protect: 1, mirror: 1, adaptivecategory: 1 },
	};
	moves.mercysdebt = {
		...PrideMoveText.mercysdebt, num: 34203, isNonstandard: 'Custom', type: 'Water', category: 'Status',
		pp: 10, accuracy: true, basePower: 0, priority: 0, target: 'any',
		flags: { protect: 1, distance: 1, heal: 1, pulse: 1 },
		onHit(target, source) {
			if (target.isAlly(source)) return !!this.heal(target.baseMaxhp / 2, target, source, this.effect);
			const block = target.volatiles.healblock;
			if (block) block.duration = Math.max(3, block.duration || 0);
			else if (target.addVolatile('healblock', source, this.effect)) target.volatiles.healblock.duration = 3;
			const loss = this.damage(target.baseMaxhp / 8, target, source, this.effect);
			if (loss) this.heal(loss, source, source, 'drain');
		},
	};
	moves.writtenfate = {
		...moves.futuresight, ...PrideMoveText.writtenfate, num: 34204, isNonstandard: 'Custom',
		flags: { ...moves.futuresight.flags, adaptivecategory: 1 },
		onTry(source, target, move) {
			if (!target.side.addSlotCondition(target, 'futuremove')) return false;
			Object.assign(target.side.slotConditions[target.position].futuremove, {
				move: 'writtenfate', source, endingTurn: this.turn + 1,
				moveData: {
					id: 'futuresight', name: fate.name, accuracy: 100, basePower: 120, category: move.category,
					priority: 0, flags: { futuremove: 1 }, ignoreImmunity: false, effectType: 'Move', type: 'Psychic',
				},
			});
			this.add('-start', source, 'move: Written Fate');
			return this.NOT_FAIL;
		},
	};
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
	Object.assign(move, signature, {
		id: move.id, category: signature.category === 'Status' ? 'Status' : category,
		status: undefined, onModifyMove: signature.onModifyMove, secondaries: signature.secondaries,
	});
	if (route.name === light.name) {
		move.type = user.getTypes()[0];
		if (user.m.intentHits === 2) move.basePower = 105;
	}
}
