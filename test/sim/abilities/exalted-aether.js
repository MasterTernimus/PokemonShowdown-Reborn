'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Exalted Aether', () => {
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
	it('selects Exalted Aether with Aerilate and removes only Salamence lunar moves', () => {
		assert.equal(Dex.species.get('Salamence-Mega').abilities[0], 'Exalted Aether');
		assert.deepEqual(Dex.species.get('Salamence-Mega').passives, ['aerilate']);
		for (const species of ['Salamence', 'Salamence-Mega'])
			for (const move of ['bloodmoon', 'moongeistbeam']) {
				assert(!Dex.species.getFullLearnset(species).some(s => s.learnset[move]));
			}
		assert(Dex.species.getFullLearnset('Lunala').some(s => s.learnset.moongeistbeam));
		assert(Dex.species.getFullLearnset('Ursaluna-Bloodmoon').some(s => s.learnset.bloodmoon));
	});
	it('uses the strongest active wind tier on both offenses and defenses without adding stages', () => {
		const [p, q] = setup('doubles');
		const ally = battle.p1.active[1];
		const stats = ['atk', 'spa', 'def', 'spd'];
		const check = factor => {
			for (const stat of stats) {
				assert.equal(p.getStat(stat), battle.modify(p.storedStats[stat], factor), stat);
				assert.equal(p.boosts[stat], 0);
				assert.equal(ally.getStat(stat), ally.storedStats[stat]);
			}
		};
		q.side.addSideCondition('tailwind', q, Dex.moves.get('tailwind'));
		battle.makeChoices('move splash mega, move splash', 'move splash, move splash');
		check(1);
		p.side.addSideCondition('tailwind', ally, Dex.moves.get('tailwind'));
		check(1.2);
		assert.equal(p.getStat('spe'), p.storedStats.spe * 2);
		battle.field.setWeather('deltastream', q, Dex.moves.get('tailwind'));
		check(1.5);
		p.side.removeSideCondition('tailwind');
		check(1.5);
		assert.equal(p.getStat('spe'), p.storedStats.spe);
		p.addVolatile('gastroacid', q);
		check(1);
		p.removeVolatile('gastroacid');
		check(1.5);
		battle.field.clearWeather();
		check(1);
	});
	it('applies wind tiers to actual physical and special attacks in both directions', () => {
		const [p, q] = setup();
		battle.makeChoices('move splash mega', 'move splash');
		battle.randomizer = n => n;
		function damage() {
			return ['rocksmash', 'waterpulse'].flatMap(id => [[p, q], [q, p]].map(([source, target]) =>
				battle.actions.getDamage(source, target, Object.assign(Dex.getActiveMove(id), { willCrit: false }))));
		}
		const plain = damage();
		p.side.addSideCondition('tailwind', p, Dex.moves.get('tailwind'));
		const tail = damage();
		battle.field.setWeather('deltastream', p, Dex.moves.get('tailwind'));
		const strong = damage();
		for (const index of [0, 2]) {
			assert(strong[index] > tail[index] && tail[index] > plain[index]);
			assert(strong[index + 1] < tail[index + 1] && tail[index + 1] < plain[index + 1]);
		}
	});
	it('slows once through Aerilate on the Mega turn and refreshes only on re-entry', () => {
		const [p, q] = setup();
		battle.makeChoices('move tackle mega', 'move splash');
		assert.equal(p.species.id, 'salamencemega');
		assert(p.hasAbilityOrPassive('aerilate'));
		assert.equal(q.boosts.spe, -1);
		p.hp = 500;
		battle.makeChoices('move dragonclaw', 'move splash');
		assert.equal(q.boosts.spe, -1);
		assert.equal(p.hp, 500);
		assert(!battle.log.some(line => line.startsWith('|-hitcount|')));
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('move dragonclaw', 'move splash');
		assert.equal(q.boosts.spe, -2);
	});
	it('requires direct damage to a surviving foe; spread and ally hits preserve the use', () => {
		const [p, q] = setup('doubles');
		battle.makeChoices('move splash mega, move splash', 'move splash, move splash');
		const other = battle.p2.active[1];
		const hit = (id, target) => battle.actions.useMove(id, p, { target });
		hit('hypervoice', q);
		hit('tackle', battle.p1.active[1]);
		q.addVolatile('substitute');
		hit('dragonclaw', q);
		q.removeVolatile('substitute');
		q.addVolatile('protect');
		hit('dragonclaw', q);
		q.removeVolatile('protect');
		other.hp = 1;
		hit('tackle', other);
		assert.equal(other.hp, 0);
		assert.equal(q.boosts.spe, 0);
		assert.equal(battle.p1.active[1].boosts.spe, 0);
		hit('dragonpulse', q);
		assert.equal(q.boosts.spe, -1);
	});
	it('respects ability suppression and opposing stat-drop protection', () => {
		const [p, q] = setup('singles', 'Clear Body');
		battle.makeChoices('move splash mega', 'move splash');
		p.addVolatile('gastroacid', q);
		battle.makeChoices('move tackle', 'move splash');
		assert.equal(q.boosts.spe, 0);
		assert(p.hasAbilityOrPassive('aerilate'));
		p.removeVolatile('gastroacid');
		battle.makeChoices('move tackle', 'move splash');
		assert.equal(q.boosts.spe, 0);
		q.setAbility('No Ability');
		battle.makeChoices('move tackle', 'move splash');
		assert.equal(q.boosts.spe, 0, 'the qualifying hit already spent the entry use');
	});
});
