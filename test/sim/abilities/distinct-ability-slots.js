'use strict';

const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Distinct ability slots and retained components', () => {
	let battle;
	afterEach(() => battle?.destroy());

	function start(species, ability, formatid = 'gen9nofieldsinglesgame', item = '') {
		battle = common.createBattle({ formatid }, [
			[{ species, ability, item, moves: ['splash', 'ember'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash', 'watergun', 'substitute', 'knockoff'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		return [battle.p1.active[0], battle.p2.active[0]];
	}

	it('Galarian Slowking protects its item and still resists confusion', () => {
		const [p, q] = start('Slowking-Galar', 'Sticky Hold', undefined, 'Leftovers');
		assert.equal(Dex.species.get(p.species.id).abilities[1], 'Sticky Hold');
		battle.makeChoices('move splash', 'move knockoff');
		assert(battle.log.some(line => line.includes('Sticky Hold')));
		assert.equal(p.item, 'leftovers');
		assert(!p.addVolatile('confusion', q, Dex.getActiveMove('confuseray')));
		assert(p.hasAbilityOrPassive('owntempo'));
	});

	it('Kantonian Raichu has Quick Feet while Thunder God still grants Static', () => {
		const [p] = start('Raichu', 'Quick Feet');
		assert.equal(p.species.abilities[0], 'Quick Feet');
		assert.equal(p.species.abilities.S, 'Thunder God');
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 100);
		p.status = 'brn';
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 150);
		battle.field.terrain = 'electricterrain';
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
		p.setAbility('Thunder God');
		assert(p.hasAbility('static'));
	});

	for (const species of ['Klink', 'Klang']) {
		it(species + ' survives a lethal hit from full HP with Sturdy', () => {
			const [p, q] = start(species, 'Sturdy');
			assert.deepEqual(p.species.abilities, { 0: 'Plus', 1: 'Sturdy', H: 'Clear Body' });
			battle.damage(p.maxhp * 2, p, q, Dex.getActiveMove('tackle'));
			assert.equal(p.hp, 1);
		});
	}

	it('Mega Chandelure bypasses Substitute with Soul Cremation and disables a hit on Haunted', () => {
		const [p, q] = start('Chandelure', 'Flame Body', undefined, Dex.species.get('chandeluremega').requiredItem);
		battle.makeChoices('move splash mega', 'move substitute');
		assert.deepEqual(p.getPassives(), ['cursedbody']);
		assert(p.hasAbility('infiltrator'));
		assert(q.volatiles.substitute);
		const hp = q.hp;
		battle.field.terrain = 'hauntedterrain';
		battle.makeChoices('move ember', 'move watergun');
		assert(q.volatiles.disable, battle.log.slice(-18).join('\n'));
		assert(q.hp < hp);
		assert(q.volatiles.substitute);
	});

	it('Royal Presence keeps Pressure and applies Battle Armor on Fairy Tale', () => {
		const [p, q] = start('Vespiquen', 'Royal Presence', 'gen9fairytalefield');
		assert.equal(p.boosts.def, 1);
		assert.equal(q.boosts.def, -1);
		battle.boost({ spe: -1 }, p, q, Dex.getActiveMove('icywind'));
		assert.equal(p.boosts.def, 3);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('watergun'), 100), 80);
	});

	it('Watchog retains Illuminate on Starlight Arena', () => {
		const [p] = start('Watchog', 'Illuminate', 'gen9starlightarena');
		assert.equal(p.species.abilities[0], 'Illuminate');
		assert.equal(p.boosts.spa, 2);
	});

	it('Watchog retains the Illuminate debuff on Mirror Arena', () => {
		const [, q] = start('Watchog', 'Illuminate', 'gen9mirrorarena');
		assert.equal(q.boosts.accuracy, -1);
	});
});
