'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Unclaimed roster utility', () => {
	let battle;
	const set = (species = 'Mew', ability = 'No Ability', moves = ['Splash']) => ({ species, ability, moves });
	function start(team, foes = [set()]) {
		battle?.destroy();
		const doubles = foes.length === 2;
		const formatid = doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame';
		battle = common.createBattle({ formatid, seed: [1, 2, 3, 4] }, [team, foes]);
		battle.makeChoices('team ' + team.map((p, i) => i + 1).join(''), doubles ? 'team 12' : 'team 1');
		return [...battle.p1.active, ...battle.p2.active];
	}
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});

	for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
		it('validates all ten support sets in ' + format, () => {
			const validator = new TeamValidator(format + '@@@Obtainable Abilities,Obtainable Moves');
			for (const mon of [
				set('Passimian', 'Rear Guard', ['Helping Hand']),
				set('Flapple', 'Wind Rider', ['U-turn']),
				set('Appletun', 'Thick Fat', ['Life Dew']),
				set('Bruxish', 'Dazzling', ['Thunder Fang']),
				set('Magcargo', 'Evaporate', ['Wide Guard']),
				set('Dachsbun', 'Sweet Veil', ['Heal Bell']),
				set('Gogoat', 'Unaware', ['Rock Slide']),
				set('Eiscue', 'Ice Face', ['Helping Hand', 'Encore']),
				set('Morpeko', 'Hunger Switch', ['Parting Shot']),
				set('Sudowoodo', 'Rattled', ['Wide Guard']),
			]) {
				assert.equal(validator.validateSet(mon, {}), null, mon.species);
			}
		});
	}
	it('gives Passimian coverage on a manual switch for a weakened teammate', () => {
		const damage = weakened => {
			const [p] = start([set(), set('Passimian', 'Rear Guard')], [set('Mew', 'No Ability', ['Seismic Toss'])]);
			if (weakened) p.hp = Math.floor(p.maxhp / 2);
			battle.makeChoices('switch 2', 'move seismictoss');
			const incoming = p.side.active[0];
			return incoming.maxhp - incoming.hp;
		};
		assert.equal(damage(false), 100);
		assert.equal(damage(true), 85);
	});
	it('lets Flapple absorb a wind attack and keeps its regular options', () => {
		const [p] = start([set('Flapple', 'Wind Rider')], [set('Mew', 'No Ability', ['Gust'])]);
		battle.makeChoices('move splash', 'move gust');
		assert.equal(p.hp, p.maxhp);
		assert.equal(p.boosts.atk, 1);
		assert.deepEqual(p.species.abilities, { 0: 'Levitate', 1: 'Hustle', H: 'Wind Rider' });
	});
	it('lets Appletun and Dachsbun restore an ally’s HP and status', () => {
		const [p, q] = start([set('Appletun', 'Thick Fat', ['Life Dew']), set('Dachsbun', 'Sweet Veil', ['Heal Bell'])],
			[set(), set()]);
		p.hp = q.hp = 100;
		p.setStatus('brn');
		battle.makeChoices('move lifedew, move healbell', 'move splash, move splash');
		assert.equal(p.status, '');
		assert(p.hp > 100 && q.hp > 100);
	});
	it('applies Bruxish’s Strong Jaw passive to Thunder Fang once', () => {
		const [p, q] = start([set('Bruxish', 'Dazzling', ['Thunder Fang'])]);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('thunderfang'), 100), 150);
	});
	for (const [species, ability] of [['Magcargo', 'Flame Body'], ['Sudowoodo', 'Rattled']]) {
		it('protects both slots from Earthquake with ' + species, () => {
			const [p, ally] = start([set(species, ability, ['Wide Guard']), set()],
				[set('Mew', 'No Ability', ['Earthquake']), set()]);
			battle.makeChoices('move wideguard, move splash', 'move earthquake, move splash');
			assert.equal(p.hp, p.maxhp);
			assert.equal(ally.hp, ally.maxhp);
			assert(battle.log.some(line => line.includes('Wide Guard')));
		});
	}
	it('keeps Gogoat at 531 and carries both defenses through Hunger Switch', () => {
		const goat = Dex.species.get('gogoat');
		assert.equal(goat.bst, 531);
		assert.deepEqual([goat.baseStats.def, goat.baseStats.spa], [72, 87]);
		const [p] = start([set('Morpeko', 'Hunger Switch')]);
		for (const form of ['morpeko', 'morpekohangry']) {
			assert.equal(p.species.id, form);
			assert.deepEqual([p.species.baseStats.def, p.species.baseStats.spd], [65, 65]);
			battle.makeChoices('move splash', 'move splash');
		}
	});
});
