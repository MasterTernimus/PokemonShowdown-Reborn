'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Sky Tyrant', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(gameType = 'singles', foeAbility = 'No Ability') {
		const partner = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ gameType }, [[
			{ species: 'Salamence', ability: 'Rightful Exalt', item: 'Salamencite', moves: ['dragonclaw', 'tackle', 'splash'] }, partner,
		], [{ ...partner, ability: foeAbility }, partner]]);
		for (const side of battle.sides) for (const p of side.pokemon) p.hp = p.maxhp = p.baseMaxhp = 1000;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('selects Sky Tyrant with Aerilate and removes only Salamence lunar moves', () => {
		assert.equal(Dex.species.get('Salamence-Mega').abilities[0], 'Sky Tyrant');
		assert.deepEqual(Dex.species.get('Salamence-Mega').passives, ['aerilate']);
		for (const species of ['Salamence', 'Salamence-Mega'])
			for (const move of ['bloodmoon', 'moongeistbeam']) {
				assert(!Dex.species.getFullLearnset(species).some(s => s.learnset[move]));
			}
		assert(Dex.species.getFullLearnset('Lunala').some(s => s.learnset.moongeistbeam));
		assert(Dex.species.getFullLearnset('Ursaluna-Bloodmoon').some(s => s.learnset.bloodmoon));
	});
	it('absorbs every wind move but raises the higher offense only once per turn', () => {
		const [p, q] = setup();
		battle.makeChoices('move splash mega', 'move splash');
		const hp = p.hp;
		function hit(id) {
			battle.actions.useMove(Object.assign(Dex.getActiveMove(id), { accuracy: true }), q, { target: p });
			battle.clearActiveMove();
		}
		hit('gust');
		assert.equal(p.boosts.atk, 1);
		p.setBoost({ spa: 3 });
		hit('icywind');
		assert.equal(p.boosts.spa, 3);
		assert.equal(p.boosts.spe, 0);
		assert.equal(p.hp, hp);
		battle.makeChoices('move splash', 'move splash');
		hit('icywind');
		assert.equal(p.boosts.spa, 4);
		assert.equal(p.boosts.spe, 0);
		p.setBoost({ spa: 6 });
		hit('hurricane');
		assert.equal(p.hp, hp);
		p.addVolatile('gastroacid', q);
		hit('gust');
		assert(p.hp < hp);
	});
	it('Tailwind affects Speed only and Strong Winds never grants passive stages', () => {
		const [p] = setup();
		battle.makeChoices('move splash mega', 'move splash');
		p.side.addSideCondition('tailwind', p, Dex.moves.get('tailwind'));
		battle.field.setWeather('deltastream', p, Dex.moves.get('tailwind'));
		battle.makeChoices('move splash', 'move splash');
		for (const stat of ['atk', 'spa', 'def', 'spd']) {
			assert.equal(p.getStat(stat), p.storedStats[stat]);
			assert.equal(p.boosts[stat], 0);
		}
		assert.equal(p.getStat('spe'), p.storedStats.spe * 2);
	});
	it('shares the wind boost limit across attackers under Strong Winds in doubles', () => {
		const [p, q] = setup('doubles');
		battle.makeChoices('move splash mega, move splash', 'move splash, move splash');
		battle.field.setWeather('deltastream', p, Dex.moves.get('tailwind'));
		const hp = p.hp;
		for (const foe of [q, battle.p2.active[1]]) {
			battle.actions.useMove('gust', foe, { target: p });
			battle.clearActiveMove();
		}
		assert.equal(p.hp, hp);
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.spa, 0);
	});
	it('only bypasses positive defenses on Flying and Dragon attacks in Strong Winds', () => {
		const [p, q] = setup();
		battle.makeChoices('move splash mega', 'move splash');
		battle.randomizer = n => n;
		q.hp = q.maxhp = 50000;
		function damage(id, stage) {
			q.setBoost({ def: stage, spd: stage });
			const old = q.hp;
			battle.actions.useMove(Object.assign(Dex.getActiveMove(id), {
				accuracy: true, willCrit: false, secondaries: null,
			}), p, { target: q });
			battle.clearActiveMove();
			return old - q.hp;
		}
		assert(damage('tackle', 0) > damage('tackle', 2));
		battle.field.setWeather('deltastream', p, Dex.moves.get('tailwind'));
		for (const id of ['tackle', 'hypervoice', 'dragonclaw', 'dragonpulse']) {
			const plain = damage(id, 0);
			assert.equal(damage(id, 2), plain, id);
			assert(damage(id, -2) > plain, id);
		}
		assert(damage('earthquake', 0) > damage('earthquake', 2));
		p.addVolatile('gastroacid', q);
		assert(damage('dragonclaw', 0) > damage('dragonclaw', 2));
	});
	it('clears only negative offenses on charge one and spends its screen bypass on a damaging release', () => {
		const [p, q] = setup();
		battle.makeChoices('move splash mega', 'move splash');
		q.hp = q.maxhp = 50000;
		p.setBoost({ atk: -2, spa: -3, def: -1, spe: 2 });
		function hit(id) {
			battle.actions.useMove(Object.assign(Dex.getActiveMove(id), { willCrit: false }), p, { target: q });
			const move = battle.activeMove;
			battle.clearActiveMove();
			return move;
		}
		hit('tackle');
		assert.deepEqual([p.boosts.atk, p.boosts.spa, p.boosts.def, p.boosts.spe], [0, 0, -1, 2]);
		assert.equal(q.boosts.spe, 0);
		p.setBoost({ atk: -1 });
		hit('dragonclaw');
		assert.equal(p.boosts.atk, -1);
		assert(p.volatiles.jetstreamready);
		q.side.addSideCondition('reflect', q);
		assert(!hit('earthquake').ignoreScreens);
		q.addVolatile('protect');
		hit('tackle');
		assert(p.volatiles.jetstreamready);
		q.removeVolatile('protect');
		const atk = q.boosts.atk;
		assert(hit('tackle').ignoreScreens);
		assert.equal(q.boosts.atk, atk - 1);
		assert(q.side.getSideCondition('reflect'));
		assert.equal(p.side.sideConditions.tailwind.duration, 2);
		assert(!p.volatiles.jetstreamready);
		assert(!hit('tackle').ignoreScreens);
	});
});
