'use strict';
const assert = require('assert').strict, common = require('../../common'), { Dex } = require('../../../dist/sim');
describe('November final ability slots', () => {
	let battle; afterEach(() => battle?.destroy());
	function setup(species, ability) {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[{ species, ability, moves: ['splash'] }], [{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }]]);
		battle.makeChoices('team 1', 'team 1');
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('keeps Tyranitar Sand Stream and replaces only regular ability choices', () => {
		assert.deepEqual(Dex.species.get('tyranitar').abilities, {
			0: 'Earth Eater',
			1: 'Battle Armor',
			H: 'Dread Presence',
			S: 'Colourless King',
		});
		assert.deepEqual(Dex.species.get('tyranitar').passives, ['sandstream']);
		assert.equal(Dex.species.get('tyranitarmega').abilities[0], 'Sand Sovereign');
	});
	it('Dread Presence has global Dark Aura power and prevents opposing Berries', () => {
		const [p, q] = setup('Tyranitar', 'Dread Presence');
		assert(p.hasAbility('darkaura')); assert(p.hasAbility('unnerve'));
		const power = (source, target) => battle.runEvent('BasePower', source, target, Dex.getActiveMove('darkpulse'), 100);
		assert.equal(power(p, q), 133); assert.equal(power(q, p), 133);
		q.hp = 1; assert.equal(power(p, q), 133, 'no old extra low-HP multiplier');
		q.setItem('Sitrus Berry'); assert(!q.eatItem()); assert.equal(q.item, 'sitrusberry');
	});
	it('Sylveon can use Natural Cure with Pixilate without gaining Aroma Veil', () => {
		assert.deepEqual(Dex.species.get('sylveon').abilities, { 0: 'Competitive', 1: 'Soothing Presence', H: 'Natural Cure' });
		assert.deepEqual(Dex.species.get('sylveon').passives, ['pixilate']);
		const ally = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Sylveon', ability: 'Natural Cure', moves: ['splash'] }, ally], [ally],
		]);
		battle.makeChoices('team 12', 'team 1');
		const p = battle.p1.active[0];
		assert(p.addVolatile('taunt', battle.p2.active[0], Dex.moves.get('taunt')));
		assert(p.setStatus('brn'));
		const hp = p.hp = Math.floor(p.maxhp / 2);
		battle.makeChoices('switch 2', 'move 1');
		assert.equal(p.status, '');
		assert.equal(p.hp, hp + Math.floor(p.baseMaxhp / 8));
		battle.makeChoices('switch 2', 'move 1');
		const healthy = p.hp;
		battle.makeChoices('switch 2', 'move 1');
		assert.equal(p.hp, healthy, 'Switching without status gives no extra healing');
	});
});
