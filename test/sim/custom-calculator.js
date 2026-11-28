'use strict';
const assert = require('assert').strict;
const { calculateScenario, calculatorFormats, validateScenario, buildCalculatorBattle } = require('../../dist/sim/custom-calculator');
function scenario(overrides = {}) {
	return { format: 'gen9nofieldsinglesgame', move: 'Flamethrower', samples: 8, seed: 42, actors: Array.from({ length: 4 }, () => ({ species: 'Mew', ability: 'No Ability', ivs: {}, evs: {} })), ...overrides };
}
function format(mode, field = '') { return calculatorFormats().find(f => f.gameType === mode && (f.terrain || '') === field).id; }
describe('Custom engine calculator', () => {
	for (const [field, aura, type, expected] of [
		['', '', 'Normal', 50],
		['electricterrain', '', 'Electric', 150],
		['grassyterrain', '', 'Grass', 150],
		['mistyterrain', '', 'Fairy', 150],
		['psychicterrain', '', 'Psychic', 150],
		['rainbowterrain', '', 'Dragon', 100],
		['dragonsdenterrain', '', 'Dragon', 75],
		['factoryterrain', 'electricterrain', 'Electric', 150],
		['electricterrain', 'rainbowterrain', 'Dragon', 100],
		['coldeclipseterrain', 'rainbowterrain', 'Dragon', 200],
	]) {
		it(`calculates Terrain Pulse on ${field || 'no field'}${aura ? ' with ' + aura : ''}`, () => {
			const input = scenario({ field, move: 'Terrain Pulse' });
			const { battle } = buildCalculatorBattle(validateScenario(input), 0);
			try {
				const user = battle.p1.active[0], foe = battle.p2.active[0];
				if (aura) assert(battle.field.setAura(aura, 5, user));
				const move = battle.dex.getActiveMove('terrainpulse');
				battle.singleEvent('ModifyType', move, null, user, foe, move, move);
				assert.equal(move.type, type, field);
				assert.equal(battle.runEvent('BasePower', user, foe, move, move.basePower, true), expected, field);
			} finally {
				battle.destroy();
			}
		});
	}
	it('calculates the same damage as a 100 BP Electric attack on a neutral target in Electric Terrain', () => {
		const input = scenario({ field: 'electricterrain', move: 'Terrain Pulse', samples: 16 });
		const damage = move => calculateScenario({ ...input, move }).results.map(row => [row.min, row.max]);
		const pulse = damage('Terrain Pulse');
		assert(pulse.some(([min]) => min > 0));
		assert.deepEqual(pulse, damage('Electro Drift'));
	});
	it('omits action traces on summary requests while preserving damage and KO results', () => {
		const input = scenario();
		const detailed = calculateScenario(input);
		const summary = calculateScenario(input, false);
		assert.equal(detailed.actionOutcomes.length, input.samples);
		assert.equal(JSON.parse(JSON.stringify(summary)).actionOutcomes, undefined);
		assert.deepEqual(summary.results, detailed.results);
		assert.deepEqual(summary.exampleLog, detailed.exampleLog);
	});
	it('only checks participating slots for public-state eligibility', () => {
		const input = scenario({ evaluationMode: 'public-state' });
		input.actors[2].ability = 'Berserk';
		assert.equal(calculateScenario(input).results.length, 2);
		for (const mode of ['doubles', 'freeforall']) {
			input.format = calculatorFormats().find(f => f.gameType === mode).id;
			assert.throws(() => calculateScenario(input), /Unsupported public-state ability/);
		}
	});
	it('preserves an entry boost unless the scenario explicitly overrides it', () => {
		const input = scenario({ format: 'gen9dragonsden', field: 'dragonsdenterrain', move: 'dragonpulse' });
		Object.assign(input.actors[0], { species: 'Drampa', ability: 'Berserk' });
		const auto = calculateScenario(input);
		assert.equal(auto.resolved.actors[0].boosts.spa, 1);
		input.actors[0].boosts = { spa: 0 };
		const reset = calculateScenario(input);
		assert.equal(reset.resolved.actors[0].boosts.spa, 0);
		assert(auto.results[1].moveRange.min > reset.results[1].moveRange.min);
	});
	it('separates Blizzard damage rolls, critical hits, and uses that dealt no HP damage', () => {
		const input = scenario({ move: 'Blizzard', samples: 32 });
		input.actors[0].species = 'Glaceon';
		input.actors[1].species = 'Dragonite';
		const result = calculateScenario(input).results[1];
		assert(result.damagingSamples > 0 && result.damagingSamples < 32);
		assert.equal(result.kos, result.damagingSamples);
		assert.equal(result.hitOutcomes.hit, result.damagingSamples);
		assert.equal(result.hitOutcomes.miss, input.samples - result.kos);
		assert.deepEqual(result.hitOutcomes.accuracyChecks, { passed: result.damagingSamples, total: input.samples });
		assert.equal(result.min, 0);
		assert.equal(result.maxPercent, 100);
		assert(result.normalRange.minPercent > 100);
		assert(result.criticalRange.min > result.normalRange.max);
		input.actors[1].item = 'Focus Sash';
		const sash = calculateScenario(input).results[1];
		assert.equal(sash.kos, 0);
		assert(sash.moveRange.maxPercent < 100);
		input.move = 'Splash';
		const status = calculateScenario(input).results[1];
		assert.equal(status.damagingSamples, 0);
		assert.equal(status.moveRange, null);
		assert.equal(status.hitOutcomes, null);
	});
	it('distinguishes protection, type immunity, absorption, inability to act, and charging from misses', () => {
		const input = scenario({ move: 'Surf' });
		const target = input.actors[1];
		target.protect = true;
		let row = calculateScenario(input, false).results[1];
		assert.equal(row.hitOutcomes.blocked, input.samples);
		assert.equal(row.hitOutcomes.accuracyChecks.total, 0);
		assert.equal(row.moveRange, null);
		target.protect = false;
		target.ability = 'Water Absorb';
		target.hpPercent = 50;
		row = calculateScenario(input, false).results[1];
		assert.equal(row.hitOutcomes.blocked, input.samples);
		assert(row.maxNetLoss < 0);
		target.species = 'Groudon';
		input.move = 'Thunderbolt';
		assert.equal(calculateScenario(input, false).results[1].hitOutcomes.immune, input.samples);
		input.move = 'Fly';
		assert.equal(calculateScenario(input, false).results[1].hitOutcomes.other, input.samples);
		input.move = 'Tackle';
		input.actors[0].status = 'slp';
		assert.equal(calculateScenario(input, false).results[1].hitOutcomes.noAction, input.samples);
	});
	it('tracks Substitute hits separately from direct HP damage and displays the actual Mega signature', () => {
		const input = scenario({ move: 'Tackle' });
		input.actors[1].substituteHP = 40;
		const row = calculateScenario(input, false).results[1];
		assert.equal(row.hitOutcomes.hit, input.samples);
		assert.equal(row.damagingSamples, 0);
		assert.equal(row.moveRange, null);
		assert.equal(row.kos, 0);
		Object.assign(input.actors[0], { species: 'Altaria', item: 'Altarianite' });
		input.move = 'Dragon Pulse';
		assert.equal(calculateScenario(input, false).signatureMove, undefined);
		input.actors[0].gimmick = 'mega';
		assert.equal(calculateScenario(input, false).signatureMove, 'Cloud Song');
	});
	it('keeps redirects in the selected defender’s overall denominator', () => {
		const input = scenario({ format: format('doubles'), move: 'Thunderbolt' });
		input.actors[3].ability = 'Lightning Rod';
		const row = calculateScenario(input, false).results[1];
		assert.equal(row.hitOutcomes.other, input.samples);
		assert.equal(row.hitOutcomes.miss, 0);
		assert.equal(row.hitOutcomes.accuracyChecks.total, 0);
		assert.equal(row.kos, 0);
	});
	it('exposes the complete field and authoritative species/component inventory', () => {
		const { calculatorMetadata } = require('../../dist/sim/custom-calculator');
		const { Terrains } = require('../../dist/data/terrains');
		const { AbilityComponents } = require('../../dist/data/ability-components');
		const { Dex } = require('../../dist/sim/dex');
		const metadata = calculatorMetadata();
		assert.deepEqual(metadata.fields.map(f => f.id).sort(), ['', ...Object.keys(Terrains), 'electricterrain', 'grassyterrain', 'mistyterrain', 'psychicterrain', 'adriennterrain'].sort());
		assert.deepEqual(metadata.species.find(p => p.name === 'Sylveon').abilities, Dex.species.get('Sylveon').abilities);
		assert.deepEqual(metadata.abilityComponents.soothingpresence, AbilityComponents.soothingpresence.map(id => Dex.abilities.get(id).name));
		assert.throws(() => validateScenario(scenario({ field: 'inventedfield' })), /Unsupported choice/);
		for (const mode of ['singles', 'doubles', 'freeforall']) {
			const base = calculatorFormats().find(f => f.gameType === mode);
			for (const field of Object.keys(Terrains)) {
				const { battle } = buildCalculatorBattle(validateScenario(scenario({ format: base.id, field })), 0);
				assert.equal(battle.field.terrain, field, mode + ': ' + field);
				battle.destroy();
			}
		}
	});
	it('activates engine Mega, Z and supported G-Max mechanics', () => {
		const input = scenario();
		Object.assign(input.actors[0], { species: 'Charizard', item: 'Charizardite X', gimmick: 'mega' });
		assert.equal(calculateScenario(input).resolved.actors[0].species, 'Charizard-Mega-X');
		Object.assign(input.actors[0], { species: 'Mew', item: 'Firium Z', gimmick: '' });
		input.attackMode = 'z';
		const fire = calculateScenario(input);
		assert.equal(fire.poweredMove, 'Inferno Overdrive'); assert.equal(fire.move, 'Flamethrower');
		assert(fire.exampleLog.some(line => line.includes('Inferno Overdrive')));
		const song = scenario({ move: 'Sparkling Aria', attackMode: 'z' });
		Object.assign(song.actors[0], { species: 'Primarina', item: 'Primarium Z' });
		assert.equal(calculateScenario(song).poweredMove, 'Oceanic Operetta');
		song.actors[0].item = 'Normalium Z'; song.move = 'Splash';
		assert.equal(calculateScenario(song).poweredMove, 'Z-Splash');
		song.actors[0].item = ''; assert.throws(() => calculateScenario(song), /matching Z-Crystal/);
		song.move = 'Hydro Vortex'; assert.throws(() => validateScenario(song), /original move/);
		Object.assign(input.actors[0], { species: 'Charizard', item: '', gimmick: 'gmax' });
		input.attackMode = 'max';
		assert.throws(() => calculateScenario(input), /unavailable/);
		input.format = 'gen9factoryfield';
		const wildfire = calculateScenario(input);
		assert.equal(wildfire.poweredMove, 'G-Max Wildfire');
		assert(wildfire.exampleLog.some(line => line.includes('G-Max Wildfire')));
		input.move = 'Dragon Pulse';
		assert.throws(() => calculateScenario(input), /signature G-Max/);
	});
	it('is reproducible and does not mutate the input', () => {
		const input = scenario(), before = JSON.stringify(input);
		const a = calculateScenario(input), b = calculateScenario(input);
		assert.deepEqual(a, b);
		assert.equal(JSON.stringify(input), before);
		assert.equal(a.kind, 'sampled');
		assert(a.results[1].min > 0);
	});
	it('rejects unbounded, malformed and arbitrary state inputs', () => {
		for (const bad of [{ samples: 100000 }, { seed: 0 }, { format: 'gen9anythinggoes' }, { evil: 'code' }, { weather: 'snow' }, { screens: ['arbitrary'] }]) assert.throws(() => validateScenario(scenario(bad)));
		const input = scenario();
		input.actors[0].m = { counter: 999 };
		assert.throws(() => validateScenario(input));
	});
	it('uses actual immunity and fixed-damage behavior', () => {
		const input = scenario({ move: 'Thunderbolt' });
		input.actors[1].species = 'Golem';
		assert.equal(calculateScenario(input).results[1].max, 0);
		input.move = 'Seismic Toss';
		input.actors[1].species = 'Mew';
		const result = calculateScenario(input);
		assert.equal(result.results[1].min, 100);
		assert.equal(result.results[1].max, 100);
	});
	it('does not invent immediate damage for status or delayed attacks', () => {
		for (const move of ['Splash', 'Future Sight']) assert.equal(calculateScenario(scenario({ move })).results[1].max, 0);
	});
	it('uses screen and weather multipliers from the engine', () => {
		const base = calculateScenario(scenario()).results[1];
		const screen = calculateScenario(scenario({ screens: ['lightscreen'] })).results[1];
		const sun = calculateScenario(scenario({ weather: 'sunnyday' })).results[1];
		assert(screen.max < base.max);
		assert(sun.min > base.min);
	});
	it('keeps full field and aura distinct and rejects forbidden combinations', () => {
		const input = scenario({ format: format('singles', 'factoryterrain'), aura: 'psychicterrain', move: 'Thunderbolt' });
		const { battle } = buildCalculatorBattle(validateScenario(input), 0);
		try {
			assert.equal(battle.field.terrain, 'factoryterrain');
			assert.equal(battle.field.auraField, 'psychicterrain');
		} finally { battle.destroy(); }
		assert.throws(() => calculateScenario(scenario({ aura: 'electricterrain' })), /cannot support/);
	});
	it('executes Twin Cannons second hit against Defense on the same target in FFA', () => {
		const input = scenario();
		input.actors[0].ability = 'Twin Cannons';
		input.actors[1].boosts = { def: 6, spd: 0 };
		const highDef = calculateScenario(input);
		input.actors[1].boosts = { def: 0, spd: 0 };
		const lowDef = calculateScenario(input);
		assert(lowDef.results[1].max > highDef.results[1].max);
		assert(lowDef.exampleLog.some(l => l.includes('|-hitcount|') && l.endsWith('|2')));
		input.format = format('freeforall', 'mountainterrain');
		const ffa = calculateScenario(input);
		assert(ffa.exampleLog.some(l => l.includes('|-hitcount|') && l.endsWith('|2')));
		assert.equal(ffa.results[2].max, 0);
		assert.equal(ffa.results[3].max, 0);
		assert.equal(ffa.results.length, 4);
	});
	it('uses actual spread targeting in Doubles and FFA', () => {
		for (const mode of ['doubles', 'freeforall']) {
			const result = calculateScenario(scenario({ format: format(mode, mode === 'freeforall' ? 'mountainterrain' : ''), move: 'Surf' }));
			assert.equal(result.results.length, 4);
			assert(result.results[1].max > 0);
			assert(result.results[2].max > 0);
			assert(result.results[3].max > 0);
		}
	});
	it('shows engine-resolved Tera rules and observed KO counts', () => {
		const input = scenario();
		input.actors[0].gimmick = 'tera';
		input.actors[0].teraType = 'Fire';
		input.actors[1].hpPercent = 1;
		const result = calculateScenario(input);
		assert.equal(result.resolved.actors[0].tera, 'Stellar');
		assert.equal(result.results[1].kos, 8);
	});
});
