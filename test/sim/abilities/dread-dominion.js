'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim/dex');
const { TeamValidator } = require('../../../dist/sim/team-validator');

describe('Mega Mightyena and Dread Dominion', () => {
	let battle;
	afterEach(() => { if (battle) battle.destroy(); battle = null; });
	for (const species of ['Mightyena', 'Mightyena-Grim', 'Mightyena-Deso']) {
		it('rejects unavailable Grimyinite routes for ' + species, () => {
			const set = { species, ability: 'Intimidate', item: 'Grimyinite', moves: ['Protect'] };
			const errors = TeamValidator.get('gen9nofieldsinglesgame').validateTeam([set]);
			assert(errors.some(error => error.includes(species === 'Mightyena-Grim' ? 'Mightyena-Grim is disabled' : 'Mightyena-Mega is disabled')));
			assert(Dex.species.get(species === 'Mightyena-Grim' ? 'Mightyena-Mega-Grim' : 'Mightyena-Mega').exists);
		});
	}
	function setup() {
		battle = common.createBattle({ gameType: 'doubles' }, [[
			{ species: 'Mew', ability: 'Dread Dominion', moves: ['Tackle'] },
			{ species: 'Clefairy', ability: 'No Ability', moves: ['Splash'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['Splash'] },
		], [
			{ species: 'Clefairy', ability: 'No Ability', moves: ['Splash'] },
			{ species: 'Umbreon', ability: 'No Ability', moves: ['Splash'] },
		]]);
		return battle.p1.active[0];
	}
	function effectiveness(mon, type) { return mon.runEffectiveness(battle.dex.getActiveMove(type === 'Dark' ? 'darkpulse' : 'moonblast')); }
	it('preserves normal Dark/Fairy matchups on both sides and with multiple holders', () => {
		setup();
		assert.equal(effectiveness(battle.p1.active[1], 'Dark'), -1);
		assert.equal(effectiveness(battle.p2.active[0], 'Dark'), -1);
		assert.equal(effectiveness(battle.p2.active[1], 'Fairy'), 1);
		battle.p2.active[0].setType(['Fairy', 'Psychic']);
		assert.equal(effectiveness(battle.p2.active[0], 'Dark'), 0);
		battle.p2.active[1].setType(['Dark', 'Dragon']);
		assert.equal(effectiveness(battle.p2.active[1], 'Fairy'), 2);
		battle.p1.active[1].setAbility('dreaddominion');
		assert.equal(effectiveness(battle.p2.active[1], 'Fairy'), 2);
	});
	it('keeps normal matchups through suppression', () => {
		const holder = setup();
		holder.addVolatile('gastroacid');
		assert.equal(effectiveness(battle.p2.active[0], 'Dark'), -1);
		assert.equal(effectiveness(battle.p2.active[1], 'Fairy'), 1);
		holder.removeVolatile('gastroacid');
		assert.equal(effectiveness(battle.p2.active[0], 'Dark'), -1);
	});
	it('keeps normal matchups after switching', () => {
		setup();
		battle.makeChoices('switch 3, move 1', 'move 1, move 1');
		assert.equal(effectiveness(battle.p2.active[0], 'Dark'), -1);
		assert.equal(effectiveness(battle.p2.active[1], 'Fairy'), 1);
	});
	it('keeps normal matchups after fainting', () => {
		const holder = setup();
		holder.faint();
		battle.faintMessages();
		assert.equal(effectiveness(battle.p2.active[0], 'Dark'), -1);
		assert.equal(effectiveness(battle.p2.active[1], 'Fairy'), 1);
	});
	it('does not stack Dark Aura passives and still supports Aura Break', () => {
		battle = common.createBattle({ gameType: 'doubles' }, [[
			{ species: 'Mew', ability: 'Dread Dominion', moves: ['Splash'] },
			{ species: 'Mew', ability: 'Dread Dominion', moves: ['Splash'] },
		], [
			{ species: 'Mew', ability: 'No Ability', moves: ['Splash'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['Splash'] },
		]]);
		// Isolate legacy Dark Aura passive mechanics without enabling a disabled species.
		for (const holder of battle.p1.active) holder.getPassives = () => ['darkaura'];
		const source = battle.p2.active[0], target = battle.p1.active[0];
		assert.equal(battle.runEvent('BasePower', source, target, battle.dex.getActiveMove('darkpulse'), 80, true), 106);
		battle.p2.active[1].setAbility('aurabreak');
		const move = battle.dex.getActiveMove('darkpulse');
		battle.runEvent('TryPrimaryHit', target, source, move);
		assert.equal(battle.runEvent('BasePower', source, target, move, 80, true), 60);
	});
	it('uses the existing Hydra Bond hits without the Moxie knockout boost', () => {
		battle = common.createBattle({}, [[{ species: 'Mew', ability: 'Dread Dominion', moves: ['Tackle'] }], [
			{ species: 'Blissey', ability: 'No Ability', moves: ['Splash'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['Splash'] },
		]]);
		const holder = battle.p1.active[0];
		assert(holder.hasAbility('hydrabond'));
		assert(!holder.hasAbility('moxie'));
		battle.makeChoices();
		assert(battle.log.some(line => line.startsWith('|-hitcount|') && line.endsWith('|3')));
		battle.p2.active[0].hp = 1;
		battle.makeChoices();
		assert.equal(holder.boosts.atk, 0);
	});
});
