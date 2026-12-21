'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Magearna Mega choices', () => {
	let b;
	afterEach(() => { b?.destroy(); b = null; });
	function start(species, item) {
		const set = { species, item, ability: 'Clear Body', moves: ['fleurcannon', 'ironhead', 'flashcannon', 'protect'] };
		const dummy = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		assert.equal(TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Moves, Obtainable Abilities').validateSet(set, {}), null);
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[set, dummy], [dummy, dummy]]);
		b.makeChoices('team 12', 'team 12');
		const user = b.p1.active[0], target = b.p2.active[0];
		target.hp = target.maxhp = target.baseMaxhp = 10000;
		b.randomizer = x => x;
		b.randomChance = (n, d) => n >= d;
		assert.deepEqual(user.getPassives(), ['soulheart']);
		assert(b.actions.runMegaEvo(user));
		assert.deepEqual(user.getPassives(), ['soulheart']);
		return [user, target];
	}
	for (const species of ['Magearna', 'Magearna-Original']) {
		it(species + ' alternates Fleur Shift using the correct offensive stages and keeps PP', () => {
			const [user] = start(species, 'Magearnite Z');
			assert.equal(user.species.id, 'magearnamegaz');
			assert.equal(user.ability, 'protocolzgr');
			assert.equal(user.species.bst, 700);
			const pp = user.moveSlots[0].pp;
			for (const category of ['Special', 'Physical']) {
				b.makeChoices('move 1', 'move 1');
				assert.equal(user.lastMoveUsed.name, 'Fleur Shift');
				assert.equal(user.lastMoveUsed.category, category);
				assert.equal(user.boosts.spa, -2);
				assert.equal(user.boosts.atk, category === 'Physical' ? -2 : 0);
			}
			assert.equal(user.moveSlots[0].pp, pp - 2);
		});
		it(species + ' keeps Fleur Salvo, Filter and self-drop recovery on its regular Mega', () => {
			const [user] = start(species, 'Magearnite');
			assert.equal(user.ability, 'clockworkcore');
			assert(user.hasAbility('filter'));
			user.hp = 100;
			b.makeChoices('move 1', 'move 1');
			assert.equal(user.lastMoveUsed.name, 'Fleur Salvo');
			assert.equal(user.hp, 100 + Math.floor(user.baseMaxhp / 6));
		});
	}
	it('shares only raw offense, including when actual Attack is higher', () => {
		const [user, foe] = start('Magearna', 'Magearnite Z');
		const damage = id => b.actions.getDamage(user, foe, Object.assign(Dex.getActiveMove(id), { willCrit: false, basePower: 80 }));
		user.storedStats.atk = 200;
		user.storedStats.spa = 400;
		const physical = damage('ironhead'), special = damage('flashcannon');
		assert.equal(physical, special);
		user.boosts.spa = 2;
		assert.equal(damage('ironhead'), physical);
		assert(damage('flashcannon') > special * 1.9);
		user.boosts.atk = -1;
		assert(damage('ironhead') < physical * 0.7);
		user.storedStats.atk = 400;
		user.storedStats.spa = 200;
		assert(damage('flashcannon') > special * 1.9);
		user.setAbility('No Ability');
		assert.equal(damage('flashcannon'), special);
	});
});
