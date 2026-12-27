'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Roster entry upgrades', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	const mew = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle', 'watershuriken'] };
	function start(species, ability) {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...mew, species, ability }, mew], [mew, mew],
		]);
		battle.makeChoices('team 12', 'team 12');
		battle.randomizer = damage => damage;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function hit(id, source, target, overrides = {}) {
		const move = Object.assign(battle.dex.getActiveMove(id), { accuracy: true, willCrit: false }, overrides);
		const before = target.hp;
		battle.actions.useMove(move, source, { target });
		return before - target.hp;
	}
	for (const [species, ability, moves] of [
		['Charjabug', 'Lightning Rod', ['helpinghand', 'reflect', 'pollenpuff', 'bodypress']],
		['Vikavolt', 'Analytic', ['earthpower', 'weatherball', 'uturn', 'voltswitch']],
		['Darmanitan', 'Zen Mode', ['heatcrash', 'drainpunch', 'psychicfangs', 'trickroom']],
		['Darmanitan-Galar', 'Ice Body', ['icespinner', 'flareblitz', 'uturn', 'earthquake']],
		['Darmanitan-Galar', 'Zen Mode', ['protect', 'rockslide', 'ironhead', 'snowscape']],
	]) {
		for (const mode of ['singlesgame', 'doublesbattle']) {
			it(species + ' permits ' + ability + ' and coverage in ' + mode, () => {
				const v = require('../../../dist/sim').TeamValidator.get('gen9nofield' + mode + '@@@Obtainable Abilities, Obtainable Moves');
				assert.equal(v.validateTeam([{ species, ability, moves: [...moves] }, { species: 'Empoleon', ability: 'Hollow Hero', moves: ['surf'] }]), null);
			});
		}
	}
	it('Charjabug absorbs Electric attacks with Lightning Rod', () => {
		const [p, q] = start('Charjabug', 'Lightning Rod');
		assert.equal(hit('thunderbolt', q, p), 0);
		assert.equal(p.boosts.spa, 1);
	});
	it('Hover Cannon tracks both STAB types above half HP and switches off at half', () => {
		const [p, q] = start('Vikavolt', 'Speed Boost');
		for (const id of ['bugbuzz', 'thunder', 'earthpower']) {
			const move = Dex.getActiveMove(id);
			battle.runEvent('ModifyMove', p, q, move, move);
			assert.equal(move.accuracy === true, id !== 'earthpower');
			assert.equal(!!move.tracksTarget, id !== 'earthpower');
		}
		p.hp = Math.floor(p.maxhp / 2);
		const move = Dex.getActiveMove('bugbuzz');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert.equal(move.accuracy, 100);
	});
	it('Zen Mode keeps Fire and Psychic usable through the Unovan offense swap', () => {
		const [p, q] = start('Darmanitan', 'Zen Mode');
		q.hp = q.maxhp = 10000;
		for (const [id, expected] of [['flamethrower', 'Physical'], ['psychic', 'Physical']]) {
			hit(id, p, q);
			assert.equal(p.lastMoveUsed.category, expected);
		}
		p.hp = Math.floor(p.maxhp / 2);
		battle.fieldEvent('Residual');
		assert.equal(p.species.id, 'darmanitanzen');
		for (const [id, expected] of [['firepunch', 'Special'], ['psychicfangs', 'Special'], ['earthquake', 'Physical']]) {
			hit(id, p, q);
			assert.equal(p.lastMoveUsed.category, expected);
		}
	});
	it('grants Life Dew to Gastrodon, Heal Pulse to Ribombee, and Poison Touch in Alolan Muk’s Gluttony slot', () => {
		for (const [species, move] of [['gastrodon', 'lifedew'], ['ribombee', 'healpulse']]) {
			assert(Dex.species.getLearnsetData(species).learnset[move].includes('9L1'));
		}
		assert.deepEqual(Dex.species.get('mukalola').abilities, { 0: 'Mold Breaker', 1: 'Poison Touch', H: 'Power of Alchemy' });
		assert.deepEqual(Dex.species.get('muk').abilities, { 0: 'Accumulation', 1: 'Mutable Flesh', H: 'Regenerator' });
	});
	it('banks Unova Vanguard through idle turns and resets the offensive boost on re-entry', () => {
		const [braviary, foe] = start('Braviary', 'Unova Vanguard');
		battle.makeChoices('move splash', 'move splash');
		battle.makeChoices('move splash', 'move splash');
		const first = hit('tackle', braviary, foe);
		foe.hp = foe.maxhp;
		const next = hit('tackle', braviary, foe);
		assert(first > next * 1.15 && first < next * 1.25, first + '/' + next);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		foe.hp = foe.maxhp;
		assert.equal(hit('tackle', braviary, foe), first);
	});
	it('reduces all hits of Crustle’s first special attack by 35% and leaves later attacks at Shell Armor’s value', () => {
		const [crustle, foe] = start('Crustle', 'Layered Shell');
		hit('tackle', foe, crustle);
		crustle.hp = crustle.maxhp;
		const hits = { multihit: 3, type: 'Normal', category: 'Special', basePower: 40 };
		const first = hit('watershuriken', foe, crustle, hits);
		crustle.hp = crustle.maxhp;
		const second = hit('watershuriken', foe, crustle, hits);
		assert(first >= second * 0.60 && first <= second * 0.70, first + '/' + second);
	});
	it('heals Galarian Zen Mode on the first low-HP transformation, then allows normal reversion', () => {
		const [darm] = start('Darmanitan-Galar', 'Zen Mode');
		const half = Math.floor(darm.maxhp / 2);
		darm.hp = half;
		battle.makeChoices('move splash', 'move splash');
		assert.equal(darm.species.id, 'darmanitangalarzen');
		assert.equal(darm.hp, half + Math.floor(darm.baseMaxhp / 8));
		battle.makeChoices('move splash', 'move splash');
		assert.equal(darm.species.id, 'darmanitangalar');
		darm.hp = half;
		battle.makeChoices('move splash', 'move splash');
		assert.equal(darm.species.id, 'darmanitangalarzen');
		assert.equal(darm.hp, half);
	});
	it('keeps the low-HP recovery available after a field-forced Zen transformation', () => {
		const [darm] = start('Darmanitan-Galar', 'Zen Mode');
		darm.hp -= 1;
		battle.field.setTerrain('icyterrain', darm);
		assert.equal(darm.species.id, 'darmanitangalarzen');
		assert.equal(darm.hp, darm.maxhp - 1);
		assert(!darm.m.zenRecoveryUsed);
		battle.field.setTerrain('snowymountainterrain', darm);
		assert.equal(darm.species.id, 'darmanitangalarzen');
		battle.field.clearTerrain();
		if (battle.field.isTerrain('icyterrain')) battle.field.clearTerrain();
		assert.equal(darm.species.id, 'darmanitangalar', battle.field.terrain + '/' + battle.field.auraField);
		battle.field.setTerrain('psychicterrain', darm);
		darm.hp = Math.floor(darm.maxhp / 2);
		battle.makeChoices('move splash', 'move splash');
		assert(darm.m.zenRecoveryUsed);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(darm.species.id, 'darmanitangalar');
	});
});
