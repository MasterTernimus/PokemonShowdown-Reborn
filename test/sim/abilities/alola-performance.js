'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { AlolaSignatures } = require('../../../dist/data/alola-signatures');

describe('Alola performance moves', () => {
	let battle;
	const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	afterEach(() => battle?.destroy());
	for (const [form, route] of Object.entries(AlolaSignatures)) {
		it(form + ' converts with its matching ability or passive, retaining the original PP and move ID', () => {
			battle = common.createBattle({ gameType: 'doubles' }, [
				[{ species: form, ability: Dex.abilities.get(route.ability).name, moves: [route.base] }, filler],
				[filler, filler],
			]);
			const [user, ally] = battle.p1.active;
			const [target, other] = battle.p2.active;
			const slot = user.getMoves()[0];
			assert.equal(slot.id, route.base);
			assert.equal(slot.move, route.name);
			assert.equal(slot.pp, user.moveSlots[0].maxpp);
			if (route.ability === 'encorearia') {
				assert(!user.side.sideConditions.safeguard);
				assert.equal(slot.target, 'allAdjacentFoes');
			}
			battle.actions.useMove(route.base, user, { target });
			const move = battle.activeMove;
			assert.equal(move.id, route.base);
			assert.equal(move.name, route.name);
			assert.equal(move.basePower, route.ability === 'hovercannon' ? 105 : 95);
			assert(move.flags.adaptivecategory);
			if (route.ability === 'encorearia') {
				assert.equal(ally.hp, ally.maxhp);
				assert(target.hp < target.maxhp && other.hp < other.maxhp);
				assert.equal(move.secondaries[1].chance, 15);
				assert(move.flags.sound);
			} else if (route.ability === 'hovercannon') {
				assert(move.flags.sound);
			} else if (route.ability === 'ringmaster') {
				assert(move.infiltrates && move.ignoreDefensive && move.flags.contact);
				assert.equal(user.boosts.def, 1);
			} else {
				assert.equal(move.critRatio, 2);
				assert(move.flags.arrow);
				assert.equal(user.boosts.spe, 1);
			}
			battle.clearActiveMove();
			user.setAbility('No Ability');
			assert.equal(user.getMoves()[0].move, route.ability === 'hovercannon' ? route.name : Dex.moves.get(route.base).name);
		});
	}
	it('keeps Wild Spirit at 10% with Poison Touch as the passive', () => {
		battle = common.createBattle({}, [[{ species: 'Kommo-o-Aevian', ability: 'Wild Spirit', moves: ['tackle'] }], [filler]]);
		const holder = battle.p1.active[0];
		assert(holder.hasAbilityOrPassive('poisontouch'));
		assert.equal(battle.runEvent('ModifyDamage', battle.p2.active[0], holder, Dex.getActiveMove('tackle'), 1000), 900);
	});
});
