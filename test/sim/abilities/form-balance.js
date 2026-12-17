'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Mega and Gigantamax component balance', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function setup(id) {
		const species = Dex.species.get(id);
		const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({}, [
			[{ ...filler, species: species.name, ability: species.abilities[0] }, filler],
			[filler, filler],
		]);
		const p = battle.p1.active[0];
		if (p.species.id !== id) p.formeChange(species, null, true);
		p.setAbility(species.abilities[0]);
		return [p, battle.p2.active[0]];
	}
	it('preserves 540 base BST and a 100 point Mega gain, including alternates', () => {
		for (const id of ['gallade', 'galladeazzy', 'gardevoir']) {
			const s = Dex.species.get(id);
			assert.equal(s.baseStats.spe, 90);
			assert.equal(s.baseStats.def, 75);
			assert.equal(s.bst, 540);
		}
		for (const s of Dex.species.all().filter(x => x.isMega && /^(gardevoir|gallade)/.test(x.id))) {
			assert.equal(s.bst, 640, s.id);
		}
		assert.deepEqual(Dex.species.get('gardevoirvoidmega').types.slice().sort(), ['Dark', 'Fairy']);
	});
	it('removes effects from identity, search and descriptions', () => {
		const { getAbilityDisplayClosure } = require('../../../dist/data/ability-display');
		const cuts = {
			ironwill: 'selfsufficient',
			sacrededge: 'swornduty',
			patternshift: 'unaware',
			truedevotion: 'serenegrace',
			apexarmor: 'selfsufficient',
			phalanxform: 'battlearmor',
			rimeknuckle: 'filter',
			treasuretitan: 'filter intimidate',
			furnaceengine: 'selfsufficient',
			alloycore: 'selfsufficient',
			fortressshell: 'guardianpresence',
			warship: 'solidrock',
			bakedbliss: 'thickfat',
			mountainhunger: 'earlybird',
			irondominion: 'swornduty',
			phantombarrage: 'infiltrator',
			burningcrown: 'intimidate',
			tidaljaw: 'filter',
			grandstriker: 'defiant',
			sweetresonance: 'selfsufficient',
		};
		for (const [id, removed] of Object.entries(cuts)) {
			const ability = Dex.abilities.get(id);
			assert(ability.desc && ability.shortDesc, id);
			for (const part of removed.split(' ')) {
				assert(!getAbilityDisplayClosure(id).has(part), id + ' still has ' + part);
				assert(!ability.desc.includes(Dex.abilities.get(part).name), id + ' still describes ' + part);
			}
		}
	});
	it('keeps Centiskorch gaining Speed past +2', () => {
		const [p] = setup('centiskorchgmax');
		p.activeTurns = 1;
		p.boosts.spe = 2;
		battle.fieldEvent('Residual');
		assert.equal(p.boosts.spe, 3);
	});
	it('keeps Intimidate active on a returning Grimmsnarl', () => {
		const [p, foe] = setup('grimmsnarlgmax');
		foe.boosts.atk = 0;
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(p, battle.p1.active[0]);
		assert.equal(foe.boosts.atk, -1);
	});
	it('keeps Coalossal’s +6 Steam Engine without end-of-turn healing', () => {
		const [p, foe] = setup('coalossalgmax');
		p.hp = p.maxhp = p.baseMaxhp = 4000;
		battle.actions.useMove('watergun', foe, { target: p });
		assert.equal(p.boosts.spe, 6);
		const hp = p.hp;
		battle.fieldEvent('Residual');
		assert.equal(p.hp, hp);
	});
	it('keeps the Dragon’s Den modifier on Phantom Barrage without bypassing Substitute', () => {
		const [p, foe] = setup('dragapultgmax');
		battle.field.terrain = 'dragonsdenterrain';
		const move = Dex.getActiveMove('tackle');
		battle.runEvent('ModifyMove', p, foe, move, move);
		assert(!move.infiltrates);
		assert.equal(battle.runEvent('BasePower', p, foe, move, 100), 120);
	});
	for (const id of ['waterpulse', 'aurasphere', 'energyball']) {
		it('spends Full Output for ' + id + ' on Mega Clawitzer', () => {
			const [p, foe] = setup('clawitzermega');
			const move = Dex.getActiveMove(id);
			assert.equal(battle.runEvent('BasePower', p, foe, move, 100), 175);
			p.addVolatile('fulloutput');
			battle.actions.useMove(id, p, { target: foe });
			assert(!p.volatiles.fulloutput);
			assert.equal(battle.runEvent('BasePower', p, foe, p.lastMoveUsed, 100), 200);
		});
	}
});
