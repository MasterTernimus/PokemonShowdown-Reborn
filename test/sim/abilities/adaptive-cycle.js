'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const A = require('../../../dist/sim/adaptive-cycle');
const { Dex } = require('../../../dist/sim/dex');
const { TeamValidator } = require('../../../dist/sim/team-validator');

describe('Adaptive Cycle', () => {
	let battle, p, foe;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(ability = 'No Ability', species = 'Mew') {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[
				{
					species: 'Kecleon',
					ability: 'Adaptive Cycle',
					moves: ['recover', 'protect', 'tackle', 'splash'],
				},
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
			[
				{ species, ability, moves: ['tackle', 'splash', 'ember', 'watergun'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
		]);
		battle.makeChoices('team 12', 'team 12');
		p = battle.p1.active[0];
		foe = battle.p2.active[0];
	}
	it('removes Conversion from Kecleon while retaining Conversion 2', () => {
		const moves = Dex.species.getLearnsetData('kecleon').learnset;
		assert(!moves.conversion);
		assert(moves.conversion2);
		const set = {
			species: 'Kecleon',
			ability: 'Adaptive Cycle',
			moves: ['Conversion'],
			nature: 'Serious',
		};
		const result = new TeamValidator(
			'gen9nofieldsinglesgame@@@Obtainable Abilities,Obtainable Moves'
		).validateTeam([set]);
		assert(result && result.some(line => /Conversion/.test(line)), JSON.stringify(result));
	});
	it('keeps Adaptive Cycle and Recover available on all three recipients', () => {
		for (const species of ['Kecleon', 'Stunfisk', 'Stunfisk-Galar']) {
			assert.equal(Dex.species.get(species).abilities[species === 'Kecleon' ? '1' : species === 'Stunfisk' ? '0' : 'H'], 'Adaptive Cycle');
			const set = {
				species,
				ability: 'Adaptive Cycle',
				moves: ['Recover'],
				nature: 'Serious',
				evs: { hp: 252, def: 252, spd: 4 },
			};
			const result = new TeamValidator(
				'gen9nofieldsinglesgame@@@Obtainable Abilities,Obtainable Moves'
			).validateTeam([set]);
			assert.equal(result, null, JSON.stringify(result));
		}
		setup();
		assert(!p.hasAbility('mimicry'));
	});
	function hit(user, target, id, extra = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { willCrit: false, accuracy: true, secondaries: null }, extra);
		battle.actions.runMove(move, user, user.getLocOf(target), { externalMove: true });
	}
	function bulk() {
		for (const mon of battle.getAllActive()) mon.hp = mon.maxhp = mon.baseMaxhp = 6000;
	}
	it('keeps Sticky Hold separate from the three selectable abilities', () => {
		const species = Dex.species.get('kecleon');
		assert.deepEqual(species.passives, ['prismskin']);
		assert.deepEqual(species.abilities, { 0: 'Shed and Seek', 1: 'Adaptive Cycle', H: 'Protean' });
		setup();
		assert(p.hasAbilityOrPassive('stickyhold'));
		assert(!p.hasAbilityOrPassive('protean'));
	});
	it('remembers the two most recently hit distinct types and protects only subsequent hits', () => {
		setup();
		bulk();
		for (const id of ['ember', 'watergun', 'ember', 'tackle']) hit(foe, p, id);
		assert.deepEqual(A.adaptiveMemory(p).activeTypes, ['Fire', 'Normal']);
		assert.equal(A.adaptiveDamageMultiplier(p, foe, Dex.getActiveMove('watergun')), 1);
		assert.equal(A.adaptiveDamageMultiplier(p, foe, Dex.getActiveMove('ember')), 0.75);
		const hp = p.hp;
		battle.damage(100, p, foe, Dex.getActiveMove('ember'));
		assert.equal(hp - p.hp, 75);
	});
	it('counts a multihit move once and countertypes only after the third survived attack', () => {
		setup();
		bulk();
		hit(foe, p, 'bulletseed', { multihit: 3 });
		assert.equal(Object.values(A.adaptiveMemory(p).opponents)[0].points, 1);
		hit(foe, p, 'tackle');
		assert.equal(A.adaptiveAttackBonus(p, foe), 1);
		hit(foe, p, 'ember');
		assert(p.hasType('Normal'));
		assert.equal(A.adaptiveAttackBonus(p, foe), 1.2);
		const hp = foe.hp;
		battle.damage(100, foe, p, Dex.getActiveMove('tackle'));
		assert.equal(hp - foe.hp, 120);
		hit(foe, p, 'watergun');
		assert(p.runEffectiveness(Dex.getActiveMove('watergun')) < 0);
		foe.setAbility('Water Absorb');
		foe.hp = 100;
		hit(p, foe, 'watergun');
		assert(foe.hp > 100);
	});
	it('keeps progress on both switches without transferring it to the next foe', () => {
		setup();
		bulk();
		for (let i = 0; i < 3; i++) hit(foe, p, 'tackle');
		battle.makeChoices('switch 2', 'switch 2');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(A.adaptiveAttackBonus(p, battle.p2.active[0]), 1);
		battle.makeChoices('move splash', 'switch 2');
		assert.equal(A.adaptiveAttackBonus(p, foe), 1.2);
		assert.deepEqual(A.adaptiveMemory(p).activeTypes, ['Normal']);
	});
	it('ignores status, failed hits, substitutes and Z-Moves and leaves fields and status alone', () => {
		setup();
		bulk();
		hit(foe, p, 'splash');
		hit(foe, p, 'watergun', { isZ: 'wateriumz' });
		p.addVolatile('substitute');
		hit(foe, p, 'tackle');
		p.removeVolatile('substitute');
		battle.makeChoices('move protect', 'move tackle');
		assert.deepEqual(A.adaptiveMemory(p).activeTypes, []);
		assert.deepEqual(A.adaptiveMemory(p).opponents, {});
		p.setStatus('psn', foe);
		for (let i = 0; i < 3; i++) battle.makeChoices('move splash', 'move splash');
		assert.equal(p.status, 'psn');
	});
	it('does not learn a lethal hit', () => {
		setup();
		p.hp = 1;
		hit(foe, p, 'tackle');
		assert.deepEqual(A.adaptiveMemory(p).activeTypes, []);
	});
	it('keeps both targets of spread moves and both attackers distinct in doubles', () => {
		const user = { species: 'Kecleon', ability: 'Adaptive Cycle', moves: ['splash'] };
		const other = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ gameType: 'doubles' }, [[user, user], [other, other]]);
		bulk();
		const [a, b] = battle.p1.active;
		const [x, y] = battle.p2.active;
		for (let i = 0; i < 3; i++) hit(x, a, 'heatwave');
		hit(y, b, 'tackle');
		hit(a, b, 'watergun');
		for (const mon of [a, b]) {
			assert.equal(A.adaptiveAttackBonus(mon, x), 1.2);
			assert.equal(A.adaptiveAttackBonus(mon, y), 1);
			assert(!A.adaptiveMemory(mon).activeTypes.includes('Water'));
		}
		assert.deepEqual(A.adaptiveMemory(b).activeTypes, ['Fire', 'Normal']);
	});
});
