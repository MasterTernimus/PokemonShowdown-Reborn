// A defensive resistance lasts for the entire incoming move, including its later hits.
const overlays = new WeakMap<Pokemon, {
	move: ActiveMove,
	type: string,
	previousForm?: string,
	previousTypes: string[],
	addedType: string,
}>();
const hits = new WeakMap<Pokemon, ActiveMove>();
const targets = new WeakMap<ActiveMove, Set<Pokemon>>();
function silvallyForm(pokemon: Pokemon, type: string) {
	if (pokemon.species.baseSpecies !== 'Silvally' || pokemon.transformed || pokemon.terastallized) return;
	const form = pokemon.battle.dex.species.get(type === 'Normal' ? 'Silvally' : 'Silvally-' + type);
	return form.exists && form.baseSpecies === 'Silvally' ? form : undefined;
}

export function attackArsenal(pokemon: Pokemon, move: ActiveMove) {
	if (move.category === 'Status' || move.hasBounced || move.flags.futuremove || move.callsMove ||
		move.sourceEffect === 'snatch') return;
	const form = silvallyForm(pokemon, move.type);
	if (!form) {
		clearAttackForm(pokemon);
		return;
	}
	if (form.id !== pokemon.species.id || pokemon.getTypes().join() !== move.type) {
		pokemon.m.arsenalHome ||= pokemon.species.id;
		pokemon.formeChange(form, pokemon.getAbility());
	}
}

export function clearAttackForm(pokemon: Pokemon) {
	const home = pokemon.m.arsenalHome;
	delete pokemon.m.arsenalHome;
	if (home && !pokemon.transformed && pokemon.species.baseSpecies === 'Silvally' && pokemon.species.id !== home) {
		pokemon.formeChange(home, null);
	}
}

function trackTarget(move: ActiveMove, target: Pokemon) {
	let set = targets.get(move);
	if (!set) targets.set(move, (set = new Set()));
	set.add(target);
}

export function arsenalHit(target: Pokemon, source: Pokemon | null, effect: Effect, damage: number) {
	if (!target.m.arsenalHome || !damage || !source || target === source || effect.effectType !== 'Move') return;
	const active = target.battle.activeMove;
	if (!active || active.id !== effect.id) return;
	hits.set(target, active);
	trackTarget(active, target);
}

export function arsenalType(pokemon: Pokemon) {
	return pokemon.terastallized ? undefined : overlays.get(pokemon)?.type;
}
export function beginArsenal(battle: Battle, target: Pokemon, move: ActiveMove) {
	if (target.m.adaptiveArsenalUsed || target.terastallized || overlays.has(target) || move.category === 'Status') return;
	// Alphabetical first genuine chart resistance; no fabricated reduction for ??? or Stellar.
	const type = battle.dex.types
		.all()
		.filter(
			t =>
				t.name !== 'Stellar' &&
				battle.dex.getImmunity(move.type, t.name) &&
				battle.dex.getEffectiveness(move.type, t.name) < 0,
		)
		.sort((a, b) => a.name.localeCompare(b.name))[0]?.name;
	if (!type) return;
	target.m.adaptiveArsenalUsed = true;
	const active = battle.activeMove || move;
	const form = silvallyForm(target, type);
	overlays.set(target, { move: active, type, previousForm: form && target.species.id,
		previousTypes: target.types.slice(), addedType: target.addedType });
	trackTarget(active, target);
	if (form) {
		if (form.id !== target.species.id) target.formeChange(form, target.getAbility());
	} else {
		battle.add('-start', target, 'typechange', type, '[from] ability: Adaptive Arsenal');
	}
}
export function endArsenal(battle: Battle, move: ActiveMove | null) {
	if (!move) return;
	for (const target of targets.get(move) || []) {
		const overlay = overlays.get(target);
		const hit = hits.get(target) === move;
		if (hit) hits.delete(target);
		if (overlay?.move === move) {
			overlays.delete(target);
			if (overlay.previousForm) {
				if (!hit && target.species.id !== overlay.previousForm) target.formeChange(overlay.previousForm, null);
				if (!hit) {
					target.setType(overlay.previousTypes, true);
					target.addedType = overlay.addedType;
				}
			} else {
				battle.add('-start', target, 'typechange', target.getTypes().join('/'), '[silent]');
			}
		}
		if (hit) clearAttackForm(target);
	}
	targets.delete(move);
}
