'use strict';

const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

let battle;

describe('Flygonite and Desert Spirit', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});

	it('gives Flygon two Mega forms with one stone and removes Leaf Stone Mega Evolution', () => {
		const mega = Dex.species.get('Flygon-Mega');
		assert.deepEqual(mega.types, ['Dragon', 'Bug']);
		assert.deepEqual(mega.baseStats, { hp: 80, atk: 100, def: 85, spa: 135, spd: 85, spe: 135 });
		assert.equal(
			Object.values(mega.baseStats).reduce((sum, stat) => sum + stat, 0),
			620
		);
		assert.equal(mega.abilities[0], 'Desert Spirit');
		assert.equal(mega.requiredItem, 'Flygonite');
		assert.equal(Dex.species.get('Flygon-Mega-Z').requiredItem, 'Flygonite');
		assert.equal(Dex.items.get('Flygonite').megaStone.Flygon, 'Flygon-Mega');
		assert.equal(Dex.items.get('Leaf Stone').megaStone, undefined);
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Flygon', item: 'Leaf Stone', moves: ['splash'] }],
			[{ species: 'Mew', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		assert.equal(battle.p1.active[0].canMegaEvo, null);
		assert.equal(battle.p1.active[0].canMegaEvoX, null);
		battle.destroy();
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Flygon', item: 'Flygonite', moves: ['splash'] }],
			[{ species: 'Mew', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		assert.equal(battle.p1.active[0].canMegaEvo, 'Flygon-Mega');
		assert.equal(battle.p1.active[0].canMegaEvoX, 'Flygon-Mega-Z');
		battle.makeChoices('move splash mega', 'move splash');
		assert.equal(battle.p1.active[0].species.id, 'flygonmega');
		assert(battle.field.isWeather('sandstorm'));
	});

	it('uses the alternate Mega control for Flygon-Mega-Z', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Flygon', item: 'Flygonite', moves: ['splash'] }],
			[{ species: 'Mew', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		battle.makeChoices('move splash megax', 'move splash');
		assert.equal(battle.p1.active[0].species.id, 'flygonmegaz');
		assert.equal(battle.p1.active[0].ability, 'tremor');
		assert.equal(battle.field.weather, '');
		const flygon = battle.p1.active[0];
		const foe = battle.p2.active[0];
		assert.deepEqual(flygon.getPassives(), ['levitate']);
		assert(flygon.hasAbility('resonanceforce'));
		assert(!flygon.hasAbility('sandforce'));
		assert.equal(flygon.runImmunity('Ground'), false);
		const sound = Dex.getActiveMove('hypervoice');
		battle.runEvent('ModifyMove', flygon, foe, sound, sound);
		assert(sound.ignoreScreens);
		assert.equal(sound.overrideOffensiveStat, 'atk');
		assert.equal(sound.category, 'Special');
		assert.equal(battle.runEvent('BasePower', flygon, foe, sound, 100), 150);
	});

	function startPivot(team = true) {
		const flygon = { species: 'Flygon', item: 'Flygonite', moves: ['bugbuzz', 'uturn', 'batonpass', 'splash'] };
		const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'protect'] };
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[flygon, ...(team ? [filler] : [])], [filler]]);
		battle.makeChoices(team ? 'team 12' : 'team 1', 'team 1');
		battle.makeChoices('move splash mega', 'move splash');
		const user = battle.p1.active[0];
		user.maxhp = user.baseMaxhp = 400;
		user.hp = 200;
		return user;
	}

	for (const move of ['bugbuzz', 'uturn']) {
		it('heals when ' + move + ' actually pivots out in sand', () => {
			const p = startPivot();
			battle.makeChoices('move ' + move, 'move splash');
			assert.equal(p.hp, 200);
			battle.makeChoices('switch 2', '');
			assert.equal(battle.p1.active[0].species.id, 'mew');
			assert.equal(p.hp, 250);
		});
	}
	it('manual and status switches give no recovery', () => {
		const p = startPivot();
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(p.hp, 200);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('move batonpass', 'move splash');
		battle.makeChoices('switch 2', '');
		assert.equal(p.hp, 200);
	});
	it('requires a successful exit and effective sand', () => {
		const p = startPivot();
		battle.makeChoices('move bugbuzz', 'move protect');
		assert.equal(p.hp, 200);
		assert.equal(battle.p1.active[0], p);
		battle.field.setWeather('raindance', p);
		battle.makeChoices('move bugbuzz', 'move splash');
		battle.makeChoices('switch 2', '');
		assert.equal(p.hp, 200);
	});
	it('cannot heal from Wing Echo if there is no available teammate', () => {
		const p = startPivot(false);
		battle.makeChoices('move bugbuzz', 'move splash');
		assert.equal(p.hp, 200);
	});
	it('takes no sand chip and has ordinary damage against resistant targets', () => {
		const p = startPivot(), foe = battle.p2.active[0];
		assert(p.hasAbility('sandstream'));
		assert(p.hasAbility('overcoat'));
		assert(!p.hasAbility('tintedlens'));
		assert.equal(p.runStatusImmunity('sandstorm'), false);
		assert.equal(p.runStatusImmunity('hail'), false);
		assert.equal(p.runStatusImmunity('powder'), false);
		const move = Dex.getActiveMove('earthquake');
		battle.runEvent('ModifyMove', p, foe, move, move);
		assert(move.forceSTAB);
		foe.getMoveHitData(move).typeMod = -1;
		assert.equal(battle.runEvent('ModifyDamage', p, foe, move, 100), 100);
		assert.deepEqual(Dex.species.get('flygonmega').passives, ['levitate']);
	});
});
