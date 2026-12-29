import type { MoveDataTable } from '../sim/dex-moves';

const cannon = { base: 'bugbuzz', name: 'Resonance Cannon', ability: 'hovercannon' };
const aria = { base: 'sparklingaria', name: 'Tide Aria', ability: 'encorearia' };
const ring = { base: 'darkestlariat', name: 'Ring Breaker', ability: 'ringmaster' };
const quill = { base: 'spiritshackle', name: 'Phantom Quill', ability: 'canopyarcher' };
export const AlolaSignatures = {
	vikavolt: cannon,
	primarina: aria, primarinaalt: aria, incineroar: ring, incineroaralt: ring,
	decidueye: quill, decidueyealt: quill, decidueyehisui: quill, decidueyehisuialt: quill,
};
// These upgrades keep the learned slot, PP and category. Snap Trap has two species-specific routes.
export const TrapSignatures = {
	stunfisk: { base: 'electroweb', ability: 'mudflatdynamo', name: 'Bog Surge' },
	stunfiskgalar: { base: 'snaptrap', ability: 'ironclamp', name: 'Steel Maw' },
	carnivine: { base: 'snaptrap', ability: 'apexflytrap', name: 'Pitcher Trap' },
};
const trapText = {
	bogsurge: { name: 'Bog Surge', shortDesc: 'Hits adjacent foes and lowers their Speed by 1.' },
	steelmaw: { name: 'Steel Maw', shortDesc: 'Binds the target for 4-5 turns.' },
	pitchertrap: { name: 'Pitcher Trap', shortDesc: 'Binds for 4-5 turns. Heals half the initial damage.' },
};

function installTrapMoves(moves: MoveDataTable) {
	for (const [species, id, num, changes] of [
		['stunfisk', 'bogsurge', 34506, { basePower: 75, accuracy: 100 }],
		['stunfiskgalar', 'steelmaw', 34507, { basePower: 85, type: 'Steel' }],
		['carnivine', 'pitchertrap', 34508, { basePower: 85, drain: [1, 2] as [number, number] }],
	] as const) {
		const route = TrapSignatures[species];
		const original = moves[route.base as ID];
		moves[id] = { ...original, ...trapText[id], ...changes, num, isNonstandard: 'Custom' };
	}
	for (const base of ['electroweb', 'snaptrap'] as const) {
		const prior = moves[base].onModifyMove;
		moves[base].onModifyMove = function (move, source, target) {
			prior?.call(this, move, source, target);
			const route = TrapSignatures[source.species.id as keyof typeof TrapSignatures];
			if (route?.base !== base || move.isZ || move.isMax || !source.hasAbility(route.ability)) return;
			const upgraded = this.dex.moves.get(route.name);
			Object.assign(move, { name: upgraded.name });
			move.basePower = upgraded.basePower;
			move.accuracy = upgraded.accuracy;
			move.type = upgraded.type;
			if (upgraded.drain) move.drain = upgraded.drain;
		};
	}
}

export const PerformerText = {
	...trapText,
	resonancecannon: {
		name: cannon.name, shortDesc: 'Breaks screens before damage. Sound move.',
		desc: 'Bug-type sound attack. Breaks Reflect, Light Screen and Aurora Veil before damage. 10% chance to lower Sp. Def.',
	},
	tidearia: {
		name: aria.name,
		shortDesc: 'Hits foes only. 15% to lower Sp. Atk.',
		desc: 'Adaptive sound move. Hits all adjacent foes, cures their burns and has a 15% chance to lower Sp. Atk by 1.',
	},
	ringbreaker: {
		name: ring.name,
		shortDesc: 'Ignores defensive stat changes and screens.',
		desc: 'Adaptive contact move. Ignores defensive stat changes, Reflect, Light Screen and Aurora Veil.',
	},
	phantomquill: {
		name: quill.name,
		shortDesc: 'High critical-hit rate. Traps the target.',
		desc: 'Adaptive arrow with a high critical-hit rate. Traps the target while the user remains active.',
	},
};

// Preserve the learned ID for PP, field hooks, performer bonuses and the signature Z-Move checks.
export function installPerformerMoves(moves: MoveDataTable) {
	installTrapMoves(moves);
	for (const [route, id, num] of [
		[cannon, 'resonancecannon', 34504], [aria, 'tidearia', 32963],
		[ring, 'ringbreaker', 32964], [quill, 'phantomquill', 32965],
	] as const) {
		const original = moves[route.base as ID];
		const prior = original.onModifyMove;
		const basePower = id === 'resonancecannon' ? 105 : 95;
		const upgrades = id === 'resonancecannon' ? {
			onTryHit: moves.brickbreak.onTryHit,
		} : id === 'tidearia' ? {
			target: 'allAdjacentFoes' as const, secondary: null,
			secondaries: [{ chance: 100, volatileStatus: 'sparklingaria' }, { chance: 15, boosts: { spa: -1 } }],
		} : id === 'ringbreaker' ? { infiltrates: true } : { critRatio: 2 };
		moves[id] = {
			...original, ...PerformerText[id], ...upgrades, basePower, num, isNonstandard: 'Custom',
		};
		original.onModifyMove = function (move, source, target) {
			prior?.call(this, move, source, target);
			const match = AlolaSignatures[source.species.id as keyof typeof AlolaSignatures];
			if (match !== route || move.isZ || move.isMax) return;
			if (route === cannon ? !source.hasAbilityOrPassive(route.ability) : !source.hasAbility(route.ability)) return;
			Object.assign(move, upgrades, { name: route.name, basePower });
			if (upgrades.secondaries) move.secondaries = upgrades.secondaries.map(effect => ({ ...effect }));
		};
	}
}
