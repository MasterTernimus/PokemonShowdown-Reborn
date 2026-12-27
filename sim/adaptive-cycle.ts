import { beastHunterMoveView } from './beast-hunter';
import { mantleMoveView } from '../data/legendary-reserves';
import { encoreAriaView } from './encore-aria';
import { auraConvergenceView } from './aura-convergence';
import type { Pokemon } from './pokemon';
import type { Battle } from './battle';

interface AdaptiveMemory {
	activeTypes: string[];
	opponents: Record<string, { label: string, points: number }>;
	lastDisplay?: string;
}

function active(p: Pokemon) {
	return p.hp && p.isActive && p.ability === 'adaptivecycle' && !p.ignoringAbility();
}

export function adaptiveMemory(p: Pokemon): AdaptiveMemory {
	p.m.adaptiveCycle ||= { activeTypes: [], opponents: {} };
	return p.m.adaptiveCycle;
}

function analyzed(p: Pokemon, foe: Pokemon) {
	const memory = p.m.adaptiveCycle as AdaptiveMemory | undefined;
	return active(p) && !p.isAlly(foe) && memory?.opponents[foe.m.adaptiveCycleIdentity]?.points === 3;
}

// Keep the other per-target move conversions independent of adaptation.
export function adaptiveMoveView(move: ActiveMove, source: Pokemon, target: Pokemon): ActiveMove {
	const view = auraConvergenceView(move, source, target, move);
	return encoreAriaView(mantleMoveView(beastHunterMoveView(view, source, target), source, target), source, target);
}

export function adaptiveDamageMultiplier(p: Pokemon, foe: Pokemon, move: ActiveMove) {
	if (!active(p) || p.isAlly(foe) || (move.ignoreAbility && !p.hasItem('abilityshield'))) return 1;
	return adaptiveMemory(p).activeTypes.includes(move.type) ? 0.75 : 1;
}

export function adaptiveAttackBonus(p: Pokemon, foe: Pokemon) {
	return analyzed(p, foe) ? 1.2 : 1;
}

// Track real HP lost on the executing move. Nested moves have their own hit data.
// Several hits, even of different power, count as one attack per target.
export function adaptiveDamaged(p: Pokemon, source: Pokemon | null, effect: Effect, damage: number) {
	if (!damage || !active(p) || !source || source.isAlly(p) || effect.effectType !== 'Move' ||
		effect.isZ || effect.category === 'Status') return;
	const hit = p.getMoveHitData(effect) as ReturnType<Pokemon['getMoveHitData']> & { cycleType?: string };
	hit.cycleType = effect.type;
}

export function adaptiveAfterMove(battle: Battle, source: Pokemon, move: ActiveMove) {
	if (!move.moveHitData || move.isZ) return;
	for (const p of battle.getAllActive()) {
		const hit = move.moveHitData[p.getSlot()] as { cycleType?: string } | undefined;
		if (!hit?.cycleType || !p.hp || p.ability !== 'adaptivecycle' || p.isAlly(source)) continue;
		const memory = adaptiveMemory(p);
		memory.activeTypes = [...memory.activeTypes.filter(t => t !== hit.cycleType), hit.cycleType].slice(-2);
		delete hit.cycleType;
		// Stable per individual, even on switches. The display uses only the public name.
		source.m.adaptiveCycleIdentity ||= 1 + Math.max(0, ...battle.getAllPokemon().map(q => q.m.adaptiveCycleIdentity || 0));
		const record = memory.opponents[source.m.adaptiveCycleIdentity] ||= { label: source.toString(), points: 0 };
		record.points = Math.min(3, record.points + 1);
		record.label = source.toString();
		adaptiveDisplay(p);
	}
}

export function adaptiveDisplay(p: Pokemon) {
	const m = p.m.adaptiveCycle as AdaptiveMemory | undefined;
	if (!m) return;
	const snapshot = JSON.stringify({
		version: 2, active: !!active(p), activeTypes: m.activeTypes, opponents: m.opponents,
	});
	if (snapshot === m.lastDisplay) return;
	p.battle.add('-adaptation', p, snapshot.replace(/\|/g, '\\u007c'));
	m.lastDisplay = snapshot;
}

/** Current types first; otherwise National type-chart order. Only resistances, never a new immunity. */
export const ADAPTIVE_TYPE_ORDER = [
	'Normal',
	'Fire',
	'Water',
	'Electric',
	'Grass',
	'Ice',
	'Fighting',
	'Poison',
	'Ground',
	'Flying',
	'Psychic',
	'Bug',
	'Rock',
	'Ghost',
	'Dragon',
	'Dark',
	'Steel',
	'Fairy',
];
export function adaptiveCountertype(p: Pokemon, source: Pokemon, move: ActiveMove) {
	if (
		move.isZ ||
		move.category === 'Status' ||
		!analyzed(p, source) ||
		(move.ignoreAbility && !p.hasItem('abilityshield')) ||
		!p.runImmunity(move) ||
		p.runEffectiveness(move) < 0
	)
		return;
	const previous = p.types;
	const added = p.addedType;
	let selected = '';
	try {
		for (const type of [...p.getTypes(), ...ADAPTIVE_TYPE_ORDER]) {
			p.types = [type];
			p.addedType = '';
			if (p.runImmunity(move) && p.runEffectiveness(move) < 0) {
				selected = type;
				break;
			}
		}
	} finally {
		p.types = previous;
		p.addedType = added;
	}
	// Silvally normally locks its species typing even without RKS System. This event ability explicitly changes it.
	if (selected && !p.terastallized && p.setType(selected, p.species.num === 773)) {
		p.battle.add('-start', p, 'typechange', selected, '[from] ability: Adaptive Cycle');
	}
}
