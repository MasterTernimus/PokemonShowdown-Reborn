'use strict';

const assert = require('./../../assert');
const common = require('./../../common');
const { Dex } = require('./../../../dist/sim');

let battle;

describe('Winged Wraith custom effects', () => {
	afterEach(() => {
		battle?.destroy();
	});

	it('should expose the reworked data on Crobat and Crobat-Alt', () => {
		for (const name of ['Crobat', 'Crobat-Alt']) {
			const species = Dex.species.get(name);
			assert.deepEqual(species.baseStats, { hp: 80, atk: 100, def: 80, spa: 100, spd: 80, spe: 130 });
			assert.deepEqual(species.abilities, { 0: 'Gale Wings', 1: 'Wind Rider', H: 'Shadow Retainer' });
			assert.deepEqual(species.passives, ['wingedwraith']);
		}
	});

	it('should combine Infiltrator and Inner Focus', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[
			{ species: 'Crobat-Alt', ability: 'Wind Rider', moves: ['aerialace', 'leechlife'] },
		], [
			{ species: 'Deoxys-Speed', moves: ['tackle'] },
		]]);
		battle.makeChoices('team 1', 'team 1');
		const crobat = battle.p1.active[0];
		const deoxys = battle.p2.active[0];
		assert(crobat.hasAbilityOrPassive('infiltrator'));
		assert(!crobat.hasAbilityOrPassive('merciless'));
		assert(crobat.hasAbilityOrPassive('innerfocus'));
		assert(!crobat.addVolatile('flinch', deoxys));
		battle.boost({ atk: -1 }, crobat, deoxys, Dex.abilities.get('intimidate'));
		assert.equal(crobat.boosts.atk, 0);
		assert(!crobat.hasAbilityOrPassive('galewings'));
		deoxys.setStatus('psn');

		deoxys.addVolatile('substitute');
		assert.equal(crobat.getMoves()[1].move, 'Leech Life');
		const hpBefore = deoxys.hp;
		battle.makeChoices('move aerialace', 'move tackle');
		assert(!crobat.volatiles.bloodwingcharge);
		assert(deoxys.hp < hpBefore, 'Infiltrator should let Aerial Ace damage through Substitute');
	});
});
