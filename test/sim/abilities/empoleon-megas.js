'use strict';
const assert = require('assert').strict,
	common = require('../../common');
const { Dex } = require('../../../dist/sim');
describe('Empoleon Mega split', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(ability = 'Imperial Ascendant', gameType = 'singles', foeAbility = 'No Ability') {
		const mon = (species, ability) => ({
			species,
			ability,
			moves: ['wavecrash', 'icebeam', 'surf', 'splash'],
		});
		battle = common.createBattle({ gameType }, [
			[mon(ability === 'Imperial Ascendant' ? 'Empoleon-Mega-X' : ability === 'Imperial Eternal' ? 'Empoleon-Mega-Y' : 'Empoleon', ability), mon('Mew', 'No Ability')],
			[mon('Mew', foeAbility), mon('Mew', 'No Ability')],
		]);
		for (const side of battle.sides)
			for (const p of side.pokemon) {
				p.hp = p.maxhp = p.baseMaxhp = 10000;
			}
		battle.randomizer = x => x;
		battle.randomChance = (n, d) => n >= d;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function hit(p, q, id = 'wavecrash') {
		battle.actions.useMove(Object.assign(Dex.getActiveMove(id), { accuracy: true }), p, {
			target: q,
		});
		return p.lastMoveUsed;
	}
	for (const [ability, key, move, signature, weather, extra] of [
		['Imperial Ascendant', 'icecrown', 'wavecrash', 'Crown Crash', 'hail', 'icebeam'],
		['Imperial Eternal', 'tidecrown', 'flashcannon', 'Crest Cannon', 'raindance', 'airslash'],
	]) {
		it(ability + ' counts two foes on Surf and pays off once with ' + signature, () => {
			const [p, q] = setup(ability, 'doubles');
			p.hp = 5000;
			hit(p, q, 'surf');
			assert.equal(p.hp, 5625);
			assert(p.volatiles[key + 'ready']);
			assert(!battle.field.weather);
			const shot = hit(p, q, move);
			assert.equal(shot.name, signature);
			assert.equal(battle.field.weather, weather);
			assert(!p.volatiles[key + 'ready'] && !p.volatiles[key + 'charge']);
		});
		it(ability + ' still heals on New World without creating weather', () => {
			const [p, q] = setup(ability);
			battle.field.setTerrain('newworldterrain', p);
			hit(p, q, extra);
			hit(p, q, extra);
			p.hp = 5000;
			hit(p, q, extra);
			assert.equal(p.hp, 6250);
			assert(!battle.field.weather && !p.volatiles[key + 'ready']);
		});
		it(ability + ' weather ends after three turns including the release turn', () => {
			const [p, q] = setup(ability);
			hit(p, q, extra);
			hit(p, q, extra);
			battle.makeChoices('move 3', 'move 4');
			assert.equal(battle.field.weather, weather);
			assert.equal(battle.field.weatherState.duration, 2);
			battle.makeChoices('move 4', 'move 4');
			assert.equal(battle.field.weatherState.duration, 1);
			battle.makeChoices('move 4', 'move 4');
			assert(!battle.field.weather);
		});
		it(ability + ' banks readiness and respects existing weather', () => {
			const [p, q] = setup(ability);
			hit(p, q, 'tackle');
			assert(!p.volatiles[key + 'charge']);
			hit(p, q, extra);
			hit(p, q, 'flashcannon');
			assert(p.volatiles[key + 'ready']);
			battle.makeChoices('switch 2', 'move 4');
			assert.equal(p.getSwitchRequestData().bankedPressure, 2);
			battle.makeChoices('switch 2', 'move 4');
			assert(p.volatiles[key + 'ready']);
			battle.field.setWeather(weather, p);
			const duration = battle.field.weatherState.duration;
			p.hp = 5000;
			hit(p, q, extra);
			assert.equal(p.hp, 6250);
			assert.equal(battle.field.weatherState.duration, duration);
			assert(!p.volatiles[key + 'ready']);
		});
	}
	it('exports both 635 BST Water/Steel Megas and the legacy aliases', () => {
		assert.deepEqual(Dex.species.get('empoleonmegax').baseStats, {
			hp: 84,
			atk: 126,
			def: 108,
			spa: 116,
			spd: 116,
			spe: 85,
		});
		assert.deepEqual(Dex.species.get('empoleonmegay').baseStats, {
			hp: 84,
			atk: 86,
			def: 118,
			spa: 156,
			spd: 121,
			spe: 70,
		});
		for (const id of ['empoleonmegax', 'empoleonmegay']) {
			assert.equal(Dex.species.get(id).bst, 635);
			assert.deepEqual(Dex.species.get(id).types, ['Water', 'Steel']);
			assert.deepEqual(Dex.species.get(id).passives, [id === 'empoleonmegax' ? 'slushrush' : 'swiftswim']);
		}
		assert.equal(Dex.species.get('Empoleon-Mega').id, 'empoleonmegay');
		assert.equal(Dex.items.get('Empoleonite').id, 'empoleonitey');
	});
	for (const [stone, form] of [
		['Empoleonite X', 'empoleonmegax'],
		['Empoleonite Y', 'empoleonmegay'],
		['Empoleonite', 'empoleonmegay'],
	])
		it(stone + ' evolves to the correct Mega', () => {
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[{ species: 'Empoleon', ability: 'Competitive', item: stone, moves: ['splash'] }],
				[{ species: 'Mew', moves: ['splash'] }],
			]);
			battle.makeChoices('team 1', 'team 1');
			battle.makeChoices('move splash mega', 'move splash');
			assert.equal(battle.p1.active[0].species.id, form);
		});
	it('validates Empoleon holding its X stone', () => {
		const { TeamValidator } = require('../../../dist/sim');
		const validator = new TeamValidator('gen9nofieldsinglesgame');
		assert.equal(validator.validateSet({ species: 'Empoleon', item: 'Empoleonite X', ability: 'Competitive', moves: ['surf'] }, {}), null);
	});
	it('shows X in public catalogs and family links while keeping normal and Y', () => {
		const rules = require('../../../dist/server/rules-encyclopedia');
		const calc = require('../../../dist/sim/custom-calculator');
		for (const list of [calc.calculatorMetadata().species, rules.rulesCatalog().species]) {
			assert(list.some(s => s.name === 'Empoleon-Mega-X'));
			for (const name of ['Empoleon', 'Empoleon-Mega-Y']) assert(list.some(s => s.name === name));
		}
		assert(rules.rulesDetail('species', 'Empoleon').forms.includes('Empoleon-Mega-X'));
		assert(rules.rulesDetail('species', 'Empoleon-Mega-X'));
	});
	it('renames Exalt without removing its component effects', () => {
		assert.equal(Dex.abilities.get('Imperial Legacy').id, 'imperialedge');
		assert.equal(Dex.abilities.get('Exalt').name, 'Imperial Legacy');
		const [p, q] = setup('Imperial Legacy');
		battle.boost({ atk: -1 }, p, q);
		assert.equal(p.boosts.atk, 1);
		assert(!p.addVolatile('flinch'));
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('steelwing'), 100), 150);
	});
	it('Crown Crash keeps the Wave Crash slot and PP, uses dual effectiveness, 10% recoil and ability bypass', () => {
		const [p, q] = setup('Imperial Ascendant', 'singles', 'Water Absorb');
		q.setType('Grass');
		p.hp = 5000; // Leave room for Ice Crown's first-charge heal after recoil.
		const before = q.hp,
			pbefore = p.hp;
		const move = hit(p, q);
		assert.equal(move.id, 'wavecrash');
		assert.equal(move.name, 'Crown Crash');
		assert.equal(move.basePower, 125);
		assert.equal(Dex.moves.get('Crown Crash').basePower, move.basePower);
		assert.deepEqual(move.types, ['Water', 'Ice']);
		assert.equal(move.type, 'Water');
		assert(move.ignoreAbility);
		assert.equal(q.runEffectiveness(move), 0);
		assert(q.hp < before);
		assert(p.volatiles.icecrowncharge);
		assert.equal(pbefore + Math.floor(p.baseMaxhp / 16) - p.hp, Math.round((before - q.hp) / 10));
		assert.equal(p.getMoves()[0].move, 'Crown Crash');
		assert.equal(p.getMoves()[0].id, 'wavecrash');
		p.addVolatile('gastroacid');
		assert.equal(p.getMoves()[0].move, 'Wave Crash');
		const normal = hit(p, q);
		assert.deepEqual(normal.recoil, [33, 100]);
		assert(!normal.ignoreAbility);
	});
	for (const [species, multiplier] of [
		['Blastoise-Gmax', 1], ['Swampert', 2], ['Gyarados-Aevian-Mega', 2], ['Charizard-Mega-X', 2],
		['Heatran', 4], ['Empoleon', 1], ['Blastoise', 1], ['Vaporeon', 0.5], ['Charizard', 4],
	]) {
		it('Crown Crash combines both types against ' + species + ' for ' + multiplier + 'x', () => {
			const [p, q] = setup();
			q.formeChange(species);
			assert.equal(q.species.name, species);
			const move = hit(p, q);
			assert.equal(move.name, 'Crown Crash');
			assert.equal(2 ** q.getMoveHitData(move).typeMod, multiplier);
			assert.equal(2 ** q.runEffectiveness(Dex.getActiveMove('royalcollision')), multiplier);
		});
	}
	it('grants Ice STAB and only one 30% frostbite secondary', () => {
		const [p, q] = setup();
		const move = hit(p, q, 'icebeam');
		assert(move.forceSTAB);
		assert.equal(move.secondaries.filter(s => s.status === 'frz').length, 1);
		assert.equal(move.secondaries.find(s => s.status === 'frz').chance, 30);
	});
	it('does not check a frozen recoil condition for a critical hit', () => {
		const [p] = setup();
		p.status = 'frz';
		battle.damage(10, p, p, battle.dex.conditions.get('mindblown'), true);
		assert.equal(p.status, 'frz');
	});
	it('crits an existing frostbite and thaws after damage without refreezing', () => {
		const [p, q] = setup();
		q.setStatus('frz', p);
		battle.randomChance = () => true;
		const m = hit(p, q, 'surf');
		assert(q.getMoveHitData(m).crit);
		assert.equal(q.status, '');
	});
	it('respects critical-hit prevention and keeps frostbite when the crit is blocked', () => {
		const [p, q] = setup('Imperial Ascendant', 'singles', 'Battle Armor');
		q.setStatus('frz', p);
		const m = hit(p, q, 'surf');
		assert(!q.getMoveHitData(m).crit);
		assert.equal(q.status, 'frz');
	});
	it('does not thaw a protected or Substitute-protected foe', () => {
		const [p, q] = setup();
		q.setStatus('frz', p);
		q.addVolatile('protect');
		hit(p, q, 'surf');
		assert.equal(q.status, 'frz');
		q.removeVolatile('protect');
		q.addVolatile('substitute');
		hit(p, q, 'surf');
		assert.equal(q.status, 'frz');
	});
	it('checks frostbite separately for each spread target', () => {
		const [p, q] = setup('Imperial Ascendant', 'doubles');
		q.setStatus('frz', p);
		const other = battle.p2.active[1];
		const m = hit(p, q, 'surf');
		assert(q.getMoveHitData(m).crit);
		assert(!other.getMoveHitData(m).crit);
		assert.equal(q.status, '');
	});
	it('30% frostbite respects Shield Dust and Ice immunity', () => {
		const [p, q] = setup('Imperial Ascendant', 'singles', 'Shield Dust');
		battle.random = () => 0;
		hit(p, q, 'surf');
		assert.equal(q.status, '');
		q.setAbility('No Ability');
		q.setType('Ice');
		hit(p, q, 'surf');
		assert.equal(q.status, '');
		q.setType('Normal');
		hit(p, q, 'surf');
		assert.equal(q.status, 'frz');
	});
	for (const field of ['icyterrain', 'snowymountainterrain', 'coldeclipseterrain'])
		it('gains Slush Rush on ' + field, () => {
			const [p] = setup();
			battle.field.setTerrain(field, p);
			assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
			assert.deepEqual(p.getTypes(), ['Water', 'Steel']);
		});
	for (const weather of ['hail', 'snowscape'])
		it('gains Ice weather Defense and Speed in ' + weather, () => {
			const [p] = setup();
			battle.field.setWeather(weather, p);
			assert.equal(battle.runEvent('ModifyDef', p, null, null, 100), 150);
			assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
		});
	it('matches Ice Defense on Icy Field plus hail and loses affinity when suppressed', () => {
		const [p] = setup();
		battle.field.setTerrain('icyterrain', p);
		battle.field.setWeather('hail', p);
		assert.equal(battle.runEvent('ModifyDef', p, null, null, 100), 225);
		p.addVolatile('gastroacid');
		assert.equal(battle.runEvent('ModifyDef', p, null, null, 100), 100);
	});
	it('gets Ice frostbite immunity on icy fields without becoming Ice elsewhere', () => {
		const [p, q] = setup();
		battle.field.setTerrain('icyterrain', p);
		assert(!p.trySetStatus('frz', q));
		battle.field.clearTerrain();
		assert(p.trySetStatus('frz', q));
	});
	it('Y supplies Flying STAB, Swift Swim and Competitive without Slush Rush', () => {
		const [p, q] = setup('Imperial Eternal');
		const m = hit(p, q, 'airslash');
		assert(m.forceSTAB);
		battle.boost({ def: -1 }, p, q);
		assert.equal(p.boosts.spa, 2);
		battle.field.setWeather('raindance', p);
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
		battle.field.clearWeather();
		battle.field.setWeather('hail', p);
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 100);
	});
});
