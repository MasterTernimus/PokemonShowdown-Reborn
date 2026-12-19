import type { MoveDataTable } from '../sim/dex-moves';

const granite = { base: 'focusblast', name: 'Granite Blast', ability: 'maximumoutput' };
const breaker = { base: 'psychic', name: 'Thin Ice Breaker', ability: 'skyfold' };
const lightning = { base: 'thunderpunch', name: 'Lightning Rend', ability: 'thundergod' };
export const TechniqueSignatures = {
	clawitzer: granite, clawitzermega: { ...granite, ability: 'heavyartillery' }, octillery: granite,
	armarouge: granite, exploud: granite,
	noctowl: breaker, starmie: breaker, gardevoir: breaker, gardevoirvoid: breaker, drifblim: breaker, sigilyph: breaker,
	xatu: breaker, mrmime: breaker, orbeetle: breaker, swoobat: breaker,
	electivire: lightning, pawmot: lightning, raichu: lightning, toxtricity: lightning, toxtricitylowkey: lightning,
};
export function techniqueSignature(form: string, base: string) {
	if (base === breaker.base &&
		['gardevoirmega', 'gardevoirmegaalt', 'gardevoirmegaz', 'gardevoirvoidmega'].includes(form)) {
		return breaker;
	}
	return TechniqueSignatures[form as keyof typeof TechniqueSignatures];
}
export const TechniqueMoveText = {
	graniteblast: {
		name: granite.name, shortDesc: 'Ignores screens. Full Output targets the lower defense.',
		desc: 'Special Fighting beam. Bypasses screens. Full Output targets the lower defense. Retains Focus Blast’s Sp. Def drop.',
	},
	thinicebreaker: {
		name: breaker.name, shortDesc: 'Adaptive. Targets lower defense. Distorted Space breaks screens.',
		desc: 'Adaptive Psychic attack targeting the lower defense. Distorted Space raises power to 110 and breaks screens on hit.',
	},
	lightningrend: {
		name: lightning.name, shortDesc: 'A discharge ignores Defense boosts. 20% chance to lower Defense.',
		desc: 'A physical Electric punch. Against a Polarized foe, ignores positive Defense stages and discharges Thunder God.',
	},
};

// Retain the learned ID for PP, move-specific field rules and Z-Move selection.
export function installTechniqueMoves(moves: MoveDataTable) {
	for (const [route, id, num] of [
		[granite, 'graniteblast', 33971], [breaker, 'thinicebreaker', 33972], [lightning, 'lightningrend', 33973],
	] as const) {
		const original = moves[route.base as ID];
		const prior = original.onModifyMove;
		const stats = id === 'graniteblast' ? { basePower: 100, accuracy: 100, ignoreScreens: true } :
			id === 'thinicebreaker' ? { basePower: 90, accuracy: 100 } : { basePower: 85, accuracy: 100 };
		moves[id] = {
			...original, ...TechniqueMoveText[id], ...stats, num, isNonstandard: 'Custom',
			flags: { ...original.flags, ...(id === 'thinicebreaker' ? { adaptivecategory: 1 as const } : {}) },
		};
		original.onModifyMove = function (move, user, target) {
			prior?.call(this, move, user, target);
			const match = techniqueSignature(user.species.id, route.base);
			if (match?.name !== route.name || move.isZ || move.isMax || !user.hasAbilityOrPassive(match.ability)) return;
			Object.assign(move, stats, { name: route.name });
			if (id === 'thinicebreaker') {
				move.category = user.getStat('atk') > user.getStat('spa') ? 'Physical' : 'Special';
			}
		};
	}
}
