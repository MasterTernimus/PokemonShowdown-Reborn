'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Claws, Kiai and Moomoo Magic', () => {
	const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	let battle, p, ally, foe;
	afterEach(() => { battle?.destroy(); battle = null; });
	function start(species, ability, moves, doubles = false) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[{ species, ability, moves, gigantamax: species === 'Machamp' }, filler], [filler, filler],
		]);
		[p, ally] = battle.p1.active;
		foe = battle.p2.active[0];
		for (const mon of battle.getAllActive()) mon.hp = mon.baseMaxhp = mon.maxhp = 2000;
	}
	function hit(id, user = p, target = foe) {
		battle.actions.useMove(Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }), user, { target });
		battle.clearActiveMove();
	}

	it('protects the pair and powers up only Bug and Psychic in Trick Room', () => {
		start('Rabsca', 'Astral Orb', ['trickroom'], true);
		hit('taunt', foe, ally);
		assert(!ally.volatiles.taunt);
		hit('confuseray', foe, p);
		assert(!p.volatiles.confusion);
		hit('tackle', ally, p);
		assert.equal(p.hp, p.maxhp);
		const power = id => battle.runEvent('BasePower', p, foe, Dex.getActiveMove(id), 100);
		assert.equal(power('bugbuzz'), 100);
		battle.field.addPseudoWeather('trickroom', p);
		assert.deepEqual(['bugbuzz', 'psychic', 'shadowball'].map(power), [130, 130, 100]);
	});
	it('absorbs Water and checks contact only once per turn with Pale Reef', () => {
		start('Corsola-Galar', 'Pale Reef', ['painsplit']);
		p.hp = 1000;
		hit('watergun', foe, p);
		assert.equal(p.hp, 1500);
		hit('bite', foe, p);
		hit('bite', foe, p);
		assert.equal(foe.boosts.spe, -1);
	});
	it('does not double up Perfect Form on a legacy Machamp', () => {
		start('Machamp', 'Perfect Form', ['bulletpunch']);
		assert.equal(battle.runEvent('BasePower', p, foe, Dex.getActiveMove('bulletpunch'), 100), 140);
	});
	it('registers every new slot and keeps each Kingler coverage move legal', () => {
		const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
		for (const [species, moves] of [['Rabsca', ['healpulse', 'helpinghand', 'afteryou', 'lifedew', 'healingwish']],
			['Corsola-Galar', ['chillingwater', 'clearsmog', 'painsplit', 'infernalparade']],
			['Kingler', ['heavyslam', 'smartstrike', 'bulletpunch', 'jawlock', 'steelroller']],
			['Machamp', ['chistrike']], ['Miltank', ['milkdrink', 'bodypress']]]) {
			const pool = Dex.species.getMovePool(species.toLowerCase(), true);
			for (const move of moves) assert(pool.has(move), move);
			for (const ability of Object.values(Dex.species.get(species).abilities)) {
				const errors = validator.validateTeam([{ species, ability, moves: moves.slice(0, 4) }]);
				assert(!errors, String(errors));
			}
		}
	});
	it('gives Kingler attack-drop immunity and one Reef Armor boost', () => {
		start('Kingler', 'Reef Armor', ['crabhammer']);
		battle.boost({ atk: -1 }, p, foe, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
		assert.equal(battle.runEvent('ModifyDamage', foe, p, Dex.getActiveMove('tackle'), 100), 80);
		hit('tackle', foe, p);
		hit('tackle', foe, p);
		assert.equal(p.boosts.def, 1);
	});
	it('Foam Burst sets Aqua Ring, removes two screens and sets up Steel healing', () => {
		start('Kingler-Gmax', 'Crushing Depths', ['crabhammer', 'ironhead'], true);
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) foe.side.addSideCondition(id, foe);
		hit('gmaxfoamburst');
		assert(p.volatiles.aquaring);
		assert.equal(foe.boosts.spe, -2);
		assert.equal(foe.boosts.def, -1, battle.log.slice(-14).join(' '));
		assert(!foe.side.sideConditions.reflect && !foe.side.sideConditions.auroraveil);
		assert(foe.side.sideConditions.lightscreen);
		p.hp = 1000;
		hit('ironhead');
		hit('ironhead');
		assert.equal(p.hp, 1250);
		battle.field.setWeather('raindance', p);
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
	});
	it('carries passive Kiai into G-Max, spends it on the hit and clears allied Attack drops', () => {
		start('Machamp', 'Fourthhold Guard', ['chistrike'], true);
		p.hp = 1000;
		p.boosts.atk = -2;
		assert.equal(p.getMoves()[0].move, 'Fourfold Chi');
		hit('chistrike');
		assert(p.volatiles.kiaicharge);
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.hp, 1125);
		hit('chistrike');
		assert(p.volatiles.kiaiready);
		ally.boosts.atk = -2;
		foe.side.addSideCondition('reflect', foe);
		const n = battle.log.length;
		battle.makeChoices('move 1 1 dynamax, move 1', 'auto');
		assert.equal(p.species.id, 'machampgmax');
		assert(battle.log.slice(n).some(line => line.includes('|-crit|')), battle.log.slice(n).join(' '));
		assert(!foe.side.sideConditions.reflect);
		assert(!p.volatiles.kiaiready && !p.volatiles.kiaicharge && !p.volatiles.laserfocus);
		assert.equal(ally.boosts.atk, 0);
		assert.equal(ally.volatiles.gmaxchistrike.layers, 1);
		assert.equal(battle.runEvent('BasePower', p, foe, Dex.getActiveMove('gmaxchistrike'), 100), 120);
	});
	it('halves burn damage with Grit and Glory', () => {
		start('Machamp', 'Grit and Glory', ['splash']);
		p.setStatus('brn');
		battle.makeChoices('move splash', 'move splash');
		assert.equal(p.hp, 1938);
	});
	it('uses the intended attack families without a second Fireball power boost', () => {
		for (const [flag, moves] of Object.entries({ punch: ['chistrike', 'fourfoldchi', 'gmaxchistrike', 'gmaxoneblow', 'gmaxrapidflow'], kick: ['gmaxfireball'], wind: ['gmaxwindrage'] })) {
			for (const id of moves) assert(Dex.moves.get(id).flags[flag], id);
		}
		assert(Dex.moves.get('gmaxdeathroll').flags.bite);
	});
	it('targets either ally slot and shares healing only on success', () => {
		start('Miltank', 'Dairy Duty', ['milkdrink'], true);
		assert.equal(p.getMoves()[0].target, 'adjacentAllyOrSelf');
		p.hp = ally.hp = 400;
		battle.makeChoices('move 1 -2, move 1', 'auto');
		assert.deepEqual([p.hp, ally.hp], [650, 1400]);
		battle.makeChoices('move 1 -1, move 1', 'auto');
		assert.deepEqual([p.hp, ally.hp], [1650, 1650]);
		ally.hp = ally.maxhp;
		battle.makeChoices('move 1 -2, move 1', 'auto');
		assert.equal(p.hp, 1650);
		assert.equal(Dex.moves.get('milkdrink').target, 'self');
	});
	it('cures the Milk Drink recipient once with Holy Cow', () => {
		start('Miltank', 'Holy Cow', ['milkdrink'], true);
		assert(!p.hasAbilityOrPassive('thickfat'));
		assert(p.hasAbilityOrPassive('aromaveil'));
		ally.hp = p.hp = 400;
		ally.setStatus('brn');
		battle.makeChoices('move 1 -2, move 1', 'auto');
		assert.equal(ally.status, '');
		p.setStatus('brn');
		battle.makeChoices('move 1 -1, move 1', 'auto');
		assert.equal(p.status, 'brn');
	});
	it('keeps self-healing in singles and lets Barnstormer hit Ghosts without recoil', () => {
		start('Miltank', 'Barnstormer', ['milkdrink', 'doubleedge']);
		p.hp = 500;
		battle.makeChoices('move 1', 'move splash');
		assert.equal(p.hp, 1500);
		foe.setType('Ghost');
		hit('doubleedge');
		assert(foe.hp < foe.maxhp);
		assert.equal(p.hp, 1500);
		assert.equal(battle.runEvent('BasePower', p, foe, Dex.getActiveMove('doubleedge'), 100), 130);
	});
	it('gives only Body Press the extra STAB', () => {
		start('Miltank', 'Pasture Guard', ['bodypress', 'brickbreak']);
		for (const id of ['bodypress', 'brickbreak']) {
			const move = Dex.getActiveMove(id);
			battle.runEvent('ModifyMove', p, foe, move, move);
			assert.equal(!!move.forceSTAB, id === 'bodypress');
		}
	});
});
