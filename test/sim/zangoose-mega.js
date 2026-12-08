'use strict';
const assert = require('./../assert');
const common = require('./../common');
const { TeamValidator } = require('../../dist/sim');
const { officialMovesValidationFormat } = require('../../dist/server/official-moves');
let battle;

describe('Zangoose-Mega', () => {
	afterEach(() => battle?.destroy());
	it('rejects Extreme Speed on ordinary and Mega Stone sets while allowing Crush Claw', () => {
		const validator = TeamValidator.get(officialMovesValidationFormat('gen9dragonsden', 'challengeofficial'));
		for (const item of ['Toxic Orb', 'Zangoosite']) {
			const set = { species: 'Zangoose', ability: 'Toxic Boost', item };
			const problems = validator.validateTeam([{ ...set, moves: ['Extreme Speed'] }]);
			assert(problems?.some(problem => problem.includes('Extreme Speed')));
			assert.equal(validator.validateTeam([{ ...set, moves: ['Crush Claw'] }]), null);
		}
	});
	for (const ability of ['Quick Feet', 'Toxic Boost', 'Scrappy']) {
		it(`replaces Rival Resolve with Counterclaw and takes poison damage after Mega Evolution from ${ability}`, () => {
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[
				{ species: 'Zangoose', ability, item: 'Zangoosite', moves: ['splash'] },
			], [{ species: 'Magikarp', ability: 'No Ability', moves: ['splash'] }]]);
			battle.makeChoices('team 1', 'team 1');
			const zangoose = battle.p1.active[0];
			assert.equal(zangoose.status, '');
			assert.deepEqual(zangoose.getPassives(), ['rivalresolve']);
			zangoose.hp = Math.floor(zangoose.maxhp / 2);
			const before = zangoose.hp;
			battle.makeChoices('move splash mega', 'move splash');
			assert.species(zangoose, 'Zangoose-Mega');
			assert(zangoose.hasType('Steel'));
			assert.equal(zangoose.status, 'psn');
			assert.deepEqual(zangoose.getPassives(), ['counterclaw']);
			assert.equal(zangoose.hp, before, 'Mega Energy recovery offsets the first poison tick');
			battle.makeChoices('move splash', 'move splash');
			assert.equal(zangoose.hp, before - Math.floor(zangoose.maxhp / 8));
		});
	}

	it('raises Scar Claw crit chance only against the foe that made contact this turn', () => {
		const partner = { species: 'Magikarp', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ gameType: 'doubles' }, [[
			{ species: 'Zangoose-Mega', ability: 'Toxic Armor', moves: ['crushclaw', 'splash'] }, partner,
		], [partner, partner]]);
		const user = battle.p1.active[0];
		const [foe, other] = battle.p2.active;
		const ratio = (target, move = 'crushclaw') =>
			battle.runEvent('ModifyCritRatio', user, target, battle.dex.getActiveMove(move), 1);
		const hit = move => battle.actions.useMove(move, foe, { target: user });
		assert.equal(ratio(foe), 1);
		hit('watergun');
		assert.equal(ratio(foe), 1);
		hit('tackle');
		hit('tackle');
		assert.equal(ratio(foe), 2);
		assert.equal(ratio(foe, 'scarclaw'), 2);
		assert.equal(ratio(other), 1);
		assert.equal(ratio(foe, 'metalclaw'), 1);
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert.equal(ratio(foe), 1);
	});

	it('keeps existing status and only self-poisons at the evolution itself', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[
			{ species: 'Zangoose', item: 'Zangoosite', ability: 'Quick Feet', moves: ['splash'] },
			{ species: 'Magikarp', moves: ['splash'] },
		], [{ species: 'Magikarp', moves: ['splash'] }]]);
		battle.makeChoices('team 12', 'team 1');
		const mon = battle.p1.active[0];
		mon.setStatus('par');
		battle.makeChoices('move splash mega', 'move splash');
		assert.species(mon, 'Zangoose-Mega');
		assert.equal(mon.status, 'par');
		mon.cureStatus();
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(mon.status, '');
	});

	it('defines the base and Mega as separate battle forms', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' });
		const base = battle.dex.species.get('Zangoose');
		const mega = battle.dex.species.get('Zangoose-Mega');
		assert.deepEqual(base.types, ['Normal', 'Fighting']);
		assert.deepEqual(base.otherFormes, ['Zangoose-Mega']);
		assert.false(battle.dex.species.get('Zangoose-Reborn').exists);
		assert.deepEqual(mega.types, ['Normal', 'Steel']);
		assert.deepEqual(mega.baseStats, { hp: 83, atk: 120, def: 117, spa: 70, spd: 105, spe: 100 });
		assert.equal(mega.bst, 595);
		assert.deepEqual(base.baseStats, { hp: 83, atk: 115, def: 75, spa: 60, spd: 68, spe: 94 });
		const seviper = battle.dex.species.get('Seviper-Mega');
		assert.deepEqual(seviper.baseStats, { hp: 75, atk: 132, def: 113, spa: 100, spd: 110, spe: 65 });
		assert.equal(seviper.bst, 595);
		assert.equal(mega.abilities[0], 'Toxic Armor');
		assert.equal(mega.requiredItem, 'Zangoosite');
		assert.equal(mega.battleOnly, 'Zangoose');
		assert.equal(battle.dex.items.get('Zangoosite').megaStone.Zangoose, 'Zangoose-Mega');
	});

	it('Mega Evolves with Zangoosite and activates every Toxic Armor component', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[
			{ species: 'Zangoose', item: 'Zangoosite', moves: ['bodyslam'] },
		], [{ species: 'Mimikyu', ability: 'disguise', moves: ['splash'] }]]);
		battle.makeChoices('team 1', 'team 1');
		battle.makeChoices('move bodyslam mega', 'move splash');
		const zangoose = battle.p1.active[0];
		assert.species(zangoose, 'Zangoose-Mega');
		assert.equal(zangoose.ability, 'toxicarmor');
		for (const component of ['toxicboost', 'battlearmor']) assert(zangoose.hasAbility(component));
		assert.false(zangoose.hasAbility('scrappy'));
		assert.equal(zangoose.status, 'psn', 'Toxic Armor should poison on Mega Evolution');
		battle.boost({ atk: -1 }, zangoose, battle.p2.active[0], battle.dex.abilities.get('intimidate'));
		assert.equal(zangoose.boosts.atk, -1, 'Intimidate lowers Attack');
		battle.boost({ atk: -1 }, zangoose, battle.p2.active[0], battle.dex.moves.get('growl'));
		assert.equal(zangoose.boosts.atk, -2, 'Ordinary Attack drops must still work');
		const bodySlam = battle.dex.getActiveMove('bodyslam');
		battle.singleEvent('ModifyMove', zangoose.getAbility(), zangoose.abilityState, bodySlam, zangoose, battle.p2.active[0]);
		assert.equal(bodySlam.ignoreImmunity?.Normal, undefined, 'Toxic Armor should not bypass Ghost immunity');
		zangoose.activeTurns = 1;
		assert.equal(battle.runEvent('ModifySpe', zangoose, null, null, 100), 100);
		assert.equal(battle.runEvent('ModifyAtk', zangoose, null, null, 100), 100);
	});
});
