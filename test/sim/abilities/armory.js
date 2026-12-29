'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Shell, fang and camouflage', () => {
	let b, p, q;
	function start(species, ability) {
		const foe = { species: 'Mew', ability: 'No Ability', moves: ['splash'], item: 'Leftovers' };
		b = common.createBattle({}, [[{ species, ability, moves: ['splash'] }, foe], [foe, foe]]);
		p = b.p1.active[0];
		q = b.p2.active[0];
		for (const mon of [p, q]) mon.hp = mon.baseMaxhp = mon.maxhp = 1600;
	}
	function hit(id, user = p, target = q) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false });
		b.actions.useMove(move, user, { target });
		b.clearActiveMove();
	}
	function power(id) {
		const move = Dex.getActiveMove(id);
		return b.runEvent('BasePower', p, q, move, move.basePower);
	}
	afterEach(() => b?.destroy());

	it('gives Kecleon six legal new moves and keeps Protean selectable', () => {
		assert.equal(Dex.species.get('kecleon').bst, 540);
		for (const moves of [['uturn', 'icespinner', 'rockblast'], ['trailblaze', 'poisonfang', 'naturepower']]) {
			const errors = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities').validateTeam([
				{ species: 'Kecleon', ability: 'Protean', moves },
			]);
			assert(!errors, String(errors));
		}
	});
	it('changes Prism Skin after a hit, ignores misses and status, and resets on switching', () => {
		start('Kecleon', 'Shed and Seek');
		assert(p.hasAbilityOrPassive('stickyhold'));
		assert.equal(power('tackle'), 60);
		hit('tackle');
		hit('splash', p, p);
		const miss = Object.assign(Dex.getActiveMove('icebeam'), { accuracy: 0 });
		b.actions.useMove(miss, p, { target: q });
		b.clearActiveMove();
		assert.equal(p.getSwitchRequestData().prismLastType, 'Normal');
		assert.equal(p.getSwitchRequestData(true).prismLastType, undefined);
		assert.equal(power('tackle'), 60);
		assert.equal(power('shadowsneak'), 75);
		assert.equal(power('trailblaze'), 94);
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert.equal(power('shadowsneak'), 60);
	});
	it('keeps Quick Feet and Guts together without flinching', () => {
		start('Raticate', 'Cornered Fang');
		p.setStatus('brn');
		assert.equal(b.runEvent('ModifySpe', p, null, null, 100), 150);
		assert.equal(b.runEvent('ModifyAtk', p, q, Dex.getActiveMove('crunch'), 100), 150);
		assert.equal(b.runEvent('Flinch', p), false);
	});
	it('gives Forretress one damage cut and one defensive charge per turn', () => {
		start('Forretress', 'Perfect Construction');
		const damage = () => b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100);
		assert.equal(damage(), 80);
		hit('doublehit', q, p);
		assert.equal(p.m.construction, 1);
		hit('tackle');
		assert.equal(p.m.construction, 2);
		p.hp = 800;
		hit('flashcannon');
		assert.equal(p.hp, 1200);
		assert.equal(damage(), 80);
	});
	it('sets only one layer on the attacking side after physical hits', () => {
		start('Forretress', 'Caltrop Case');
		assert(p.hasAbilityOrPassive('sturdy'));
		hit('watergun', q, p);
		assert(!q.side.sideConditions.spikes);
		hit('doublehit', q, p);
		hit('tackle', q, p);
		assert.equal(q.side.sideConditions.spikes.layers, 1);
	});
	it('raises both offenses after surviving Fire damage', () => {
		start('Forretress', 'Kiln Shell');
		assert(p.hasAbilityOrPassive('heatproof'));
		hit('ember', q, p);
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.spa, 1);
	});
	for (const species of ['Raticate', 'Raticate-Alola']) {
		it(species + ' knocks off only one item with Plunder Fang', () => {
			start(species, 'Plunder Fang');
			assert.equal(power('crunch'), 120);
			hit('tackle');
			assert.equal(q.item, 'leftovers');
			hit('crunch');
			assert.equal(q.item, '');
			q.setItem('leftovers');
			hit('crunch');
			assert.equal(q.item, 'leftovers');
		});
		it(species + ' can punch through Ghost with Scrap Fighter', () => {
			start(species, 'Scrap Fighter');
			q.setType('Ghost');
			hit('tackle');
			assert(q.hp < q.maxhp);
			assert.equal(b.runEvent('ModifyAtk', p, q, Dex.getActiveMove('tackle'), 100), 150);
		});
	}
});
