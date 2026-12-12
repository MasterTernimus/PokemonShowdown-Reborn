const shields = ['magmaarmor', 'flashfire', 'flareboost', 'blaze', 'flamebody', 'solidrock', 'sturdy',
	'battlearmor', 'shellarmor', 'waterbubble', 'magicguard', 'wonderguard', 'prismarmor'];

export function warnEruption(battle: Battle) {
	const state = battle.field.terrainState.terrainChanges!;
	if (state.has('eruption')) return;
	state.set('eruption', 1);
	battle.add('-message', 'The volcano is going to erupt!');
}

export function summitSteam(battle: Battle, source: Pokemon, move: ActiveMove) {
	battle.add('-message', 'Steam shot up from the field!');
	for (const p of battle.getAllActive()) {
		if (!p.hp || p.volatiles.commanding || p.isSemiInvulnerable()) continue;
		battle.boost({ accuracy: -1 }, p, source, move);
	}
}

export function resolveEruption(battle: Battle) {
	const field = battle.field;
	if (field.terrain !== 'volcanictopterrain') return;
	if (field.isWeather('desolateland')) warnEruption(battle);
	if (!field.terrainState.terrainChanges?.delete('eruption')) return;
	const effect = field.getTerrain();
	for (const p of battle.getAllActive()) {
		if (!p.hp || p.volatiles.commanding) continue;
		if (p.status === 'slp' && !p.hasAbilityOrPassive('soundproof') && p.cureStatus()) {
			battle.add('-message', p.name + ' woke up due to the eruption!');
		}
		// Steam Engine delegates some Magma Armor callbacks but does not shield against eruptions.
		const immune = p.hasType('Fire') || p.volatiles.aquaring || p.side.getSideCondition('wideguard') ||
			p.side.getSideCondition('arenitewall') || p.hasAbilityOrPassive(shields.filter(id =>
			id !== 'magmaarmor' || p.ability !== 'steamengine' || !!p.getPassiveWithEffect('magmaarmor')));
		if (immune) {
			battle.add('-message', p.name + ' is immune to the eruption!');
		} else {
			const factor = 2 ** battle.dex.getEffectiveness('Fire', p.getTypes()) *
				(p.hasAbilityOrPassive('thickfat') ? 0.5 : 1) * (p.volatiles.tarshot ? 2 : 1);
			const damage = Math.floor(p.maxhp * factor / 8);
			if (damage) {
				battle.add('-message', p.name + ' is hurt by the eruption!');
				battle.damage(damage, p, null, effect);
			}
		}
		if (!p.hp) continue;
		if (p.removeVolatile('leechseed')) {
			battle.add('-message', p.name + "'s Leech Seed burned away in the eruption!");
		}
		const flash = p.hasAbilityOrPassive('flashfire') && !p.volatiles.flashfire && p.addVolatile('flashfire', p, effect);
		const blaze = p.hasAbilityOrPassive('blaze') && !p.volatiles.summitblaze && p.addVolatile('summitblaze', p, effect);
		if (flash || blaze) battle.add('-message', 'The power of ' + p.name + "'s Fire-type moves rose!");
		if (p.hasAbilityOrPassive('flareboost')) battle.boost({ spa: 1 }, p, p, battle.dex.abilities.get('flareboost'));
		if (p.hasAbilityOrPassive('magmaarmor') && p.ability !== 'steamengine') {
			battle.boost({ def: 1, spd: 1 }, p, p, battle.dex.abilities.get('magmaarmor'));
		}
	}
	let cleared = false;
	for (const side of battle.sides) {
		for (const hazard of ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb']) {
			if (side.removeSideCondition(hazard)) cleared = true;
		}
	}
	if (cleared) battle.add('-message', 'The eruption removed all hazards from the field!');
}
