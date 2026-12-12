import type { MoveDataTable } from '../sim/dex-moves';

const aria = { base: 'sparklingaria', name: 'Tide Aria', ability: 'encorearia' };
const ring = { base: 'darkestlariat', name: 'Ring Breaker', ability: 'ringmaster' };
const quill = { base: 'spiritshackle', name: 'Phantom Quill', ability: 'canopyarcher' };
export const AlolaSignatures = {
	primarina: aria, primarinaalt: aria, incineroar: ring, incineroaralt: ring,
	decidueye: quill, decidueyealt: quill, decidueyehisui: quill, decidueyehisuialt: quill,
};
export const PerformerText = {
	tidearia: {
		name: aria.name,
		shortDesc: 'Hits foes only. 15% to lower Sp. Atk (30% with Serene Grace).',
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
	for (const [route, id, num] of [
		[aria, 'tidearia', 32963], [ring, 'ringbreaker', 32964], [quill, 'phantomquill', 32965],
	] as const) {
		const original = moves[route.base as ID];
		const prior = original.onModifyMove;
		const upgrades = id === 'tidearia' ? {
			target: 'allAdjacentFoes' as const, secondary: null,
			secondaries: [{ chance: 100, volatileStatus: 'sparklingaria' }, { chance: 15, boosts: { spa: -1 } }],
		} : id === 'ringbreaker' ? { infiltrates: true } : { critRatio: 2 };
		moves[id] = {
			...original, ...PerformerText[id], ...upgrades, basePower: 95, num, isNonstandard: 'Custom',
		};
		original.onModifyMove = function (move, source, target) {
			prior?.call(this, move, source, target);
			const match = AlolaSignatures[source.species.id as keyof typeof AlolaSignatures];
			if (match !== route || move.isZ || move.isMax || !source.hasAbility(route.ability)) return;
			Object.assign(move, upgrades, { name: route.name, basePower: 95 });
			if (upgrades.secondaries) move.secondaries = upgrades.secondaries.map(effect => ({ ...effect }));
		};
	}
}
