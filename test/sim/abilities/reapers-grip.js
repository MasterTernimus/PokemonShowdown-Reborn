'use strict';
const assert = require('../../assert');
const common = require('../../common');
let battle;
describe('Mega Dusknoir and Reaper\'s Grip', () => {
	afterEach(() => battle?.destroy());
	function setup() {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[
				{ species: 'Dusknoir', item: 'Dusknoirite', ability: 'Pressure', moves: ['splash'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
			[{ species: 'Mew', ability: 'Synchronize', moves: ['splash', 'tackle', 'moonblast'] }],
		]);
		battle.makeChoices('team 12', 'team 1');
		const mon = battle.p1.active[0];
		assert.deepEqual(mon.species.baseStats, { hp: 58, atk: 113, def: 135, spa: 69, spd: 135, spe: 45 });
		assert.deepEqual(mon.species.abilities, { 0: 'Cursed Collection', 1: 'Misaligned Stars', H: 'The World' });
		assert.equal(mon.canMegaEvo, 'Dusknoir-Mega');
		battle.makeChoices('move splash mega', 'move splash');
		return mon;
	}
	it('Mega Evolves with the approved stats, recovery and Haunted Aura', () => {
		const mon = setup(), foe = battle.p2.active[0];
		assert.equal(mon.ability, 'reapersgrip');
		assert.deepEqual(mon.species.baseStats, { hp: 58, atk: 143, def: 150, spa: 105, spd: 150, spe: 49 });
		assert(!mon.hasAbility('selfsufficient'));
		for (const id of ['unaware', 'darkaura', 'ironfist', 'pressure'])assert(!mon.hasAbility(id));
		assert(battle.field.isAura('hauntedaura'));
		assert.equal(battle.field.terrain, '');
		for (const [source, target] of [[mon, foe], [foe, mon]]) {
			assert.equal(battle.runEvent('BasePower', source, target, battle.dex.getActiveMove('shadowball'), 100), 120);
			assert.equal(battle.runEvent('BasePower', source, target, battle.dex.getActiveMove('darkpulse'), 100), 100);
		}
		mon.hp = 100;
		battle.singleEvent('Residual', mon.getAbility(), mon.abilityState, mon);
		assert.equal(mon.hp, 100);
	});
	it('keeps Pressure after Mega Evolution and charges extra PP', () => {
		const mon = setup(), foe = battle.p2.active[0];
		assert.deepEqual(mon.getPassives(), ['pressure']);
		const tackle = foe.moveSlots.find(slot => slot.id === 'tackle');
		const pp = tackle.pp;
		battle.makeChoices('move splash', 'move tackle');
		assert.equal(tackle.pp, pp - 2);
	});
	it('halves a repeat attack, heals once, and blocks a repeat status move without healing', () => {
		const mon = setup(), foe = battle.p2.active[0];
		// Isolate repeat healing from the independent Cursed Body roll and first-curse heal.
		battle.randomChance = (n, d) => n >= d;
		const use = id => {
			const move = Object.assign(battle.dex.getActiveMove(id), { accuracy: true });
			if (id === 'watergun') Object.assign(move, { damage: 10, multihit: 2 });
			battle.actions.runMove(move, foe, foe.getLocOf(mon), { externalMove: true });
		};
		mon.hp = 80;
		use('watergun');
		use('growl');
		use('watergun');
		const hp = 50 + Math.floor(mon.baseMaxhp / 8);
		assert.equal(mon.hp, hp);
		battle.makeChoices('move splash', 'move splash');
		use('growl');
		assert.equal(mon.hp, hp);
		assert.equal(mon.boosts.atk, -1);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		use('watergun');
		assert.equal(mon.hp, hp - 10 + Math.floor(mon.baseMaxhp / 8));
	});
	it('applies only the stronger guard when two curses and a repeat overlap', () => {
		const mon = setup(), foe = battle.p2.active[0];
		battle.randomChance = (n, d) => n >= d;
		mon.m.curses = 2;
		mon.baseMaxhp = mon.maxhp = 800;
		mon.hp = 400;
		const strike = () => {
			const m = Object.assign(battle.dex.getActiveMove('watergun'), { accuracy: true, damage: 100 });
			battle.actions.runMove(m, foe, foe.getLocOf(mon), { externalMove: true });
		};
		strike();
		assert.equal(mon.hp, 315);
		battle.turn++;
		strike();
		assert.equal(mon.hp, 315 - 50 + 100);
	});
	it('adds one curse without healing when Cursed Body disables the incoming move', () => {
		const mon = setup(), foe = battle.p2.active[0];
		mon.hp = 170;
		battle.randomChance = (n, d) => (n === 3 && d === 10) || n >= d;
		battle.makeChoices('move splash', 'move moonblast');
		assert(foe.volatiles.disable);
		assert.equal(mon.m.curses, 1);
		assert.equal(mon.hp, 170 - mon.getLastAttackedBy().damage);
	});
	it('retains Haunted Aura without changing the field on a Ghost KO', () => {
		const mon = setup(), foe = battle.p2.active[0], move = battle.dex.getActiveMove('shadowball');
		battle.singleEvent('SourceAfterFaint', mon.getAbility(), mon.abilityState, foe, mon, move, 1);
		assert.equal(battle.field.terrain, '');
		assert(battle.field.isAura('hauntedaura'));
		battle.field.terrainState.duration = 2;
		battle.singleEvent('SourceAfterFaint', mon.getAbility(), mon.abilityState, foe, mon, move, 1);
		assert.equal(battle.field.terrainState.duration, 2);
	});
	it('does not create a field at half HP or when its holder faints', () => {
		const mon = setup(), foe = battle.p2.active[0];
		mon.hp = Math.floor(mon.maxhp / 2);
		battle.singleEvent('DamagingHit', mon.getAbility(), mon.abilityState, mon, foe, battle.dex.getActiveMove('tackle'), 1);
		assert.equal(battle.field.terrain, '');
		mon.faint(); battle.faintMessages();
		assert.equal(battle.field.terrain, '');
	});
});
