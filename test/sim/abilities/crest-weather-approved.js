'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
const { ThematicPassiveIds } = require('../../../dist/data/species-passives');
let battle;
const mon = (species = 'Mew', ability = 'No Ability', item = '') => ({
	species,
	ability,
	item,
	moves: ['splash', 'crestcleave', 'psychocut', 'waterpulse'],
});
function setup(species = 'Mew', ability = 'No Ability', passives) {
	battle = common.createBattle({ gameType: 'doubles' }, [
		[mon(species, ability), mon()],
		[mon(), mon()],
	]);
	battle.field.terrain = '';
	const p = battle.p1.active[0],
		q = battle.p2.active[0];
	if (passives) p.getPassives = () => passives;
	return [p, q];
}
function power(p, q, id = 'psychocut', extra = {}) {
	const m = Object.assign(Dex.getActiveMove(id), extra);
	battle.runEvent('ModifyMove', p, q, m, m);
	return {
		m,
		values: [1, 2].map(hit => {
			m.hit = hit;
			return battle.runEvent('BasePower', p, q, m, 100);
		}),
	};
}
describe('Crest Cleave / Sharpness Dual Wield / base weather approval', () => {
	const had = ThematicPassiveIds.has('dualwield');
	before(() => ThematicPassiveIds.add('dualwield'));
	after(() => {
		if (!had) ThematicPassiveIds.delete('dualwield');
	});
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const [label, species, ability, passives] of [
		['Exalt composite with passive Dual Wield', 'Mew', 'Exalt', ['dualwield']],
		['Blade Mastery composite with passive Dual Wield', 'Mew', 'Blade Mastery', ['dualwield']],
		['Frost Stalker composite with passive Dual Wield', 'Mew', 'Frost Stalker', ['dualwield']],
		['selected composite', 'Mew', 'Sacred Edge', []],
		['actual Mega Gallade', 'Gallade-Mega', 'Sacred Edge'],
		['Sharpness passive + selected Dual Wield', 'Mew', 'Dual Wield', ['sharpness']],
		['Dual Wield passive + selected Sharpness', 'Mew', 'Sharpness', ['dualwield']],
		['both passives', 'Mew', 'No Ability', ['sharpness', 'dualwield']],
		['duplicated composite and passives', 'Mew', 'Sacred Edge', ['sharpness', 'dualwield']],
	]) {
		it(label + ' uses a boosted first hit and unboosted 15% follow-up', () => {
			const [p, q] = setup(species, ability, passives);
			if (ability === 'Sacred Edge') p.m.divineBlessings = 3;
			const { m, values } = power(p, q);
			assert.equal(m.multihit, 2);
			assert.deepEqual(values, [150, 15]);
			assert.deepEqual(power(p, q).values, [150, 15]);
		});
		it(label + ' disables Sharpness on Cold Eclipse but retains other slicing boosts', () => {
			const [p, q] = setup(species, ability, passives);
			battle.field.terrain = 'coldeclipseterrain';
			if (ability === 'Sacred Edge') p.m.divineBlessings = 3;
			assert.deepEqual(power(p, q).values, ability === 'Sacred Edge' ? [150, 15] : [60, 60]);
		});
		it(label + ' keeps the boosted-first-hit rule in FFA', () => {
			const [p, q] = setup(species, ability, passives);
			battle.gameType = 'freeforall';
			if (ability === 'Sacred Edge' && !passives?.includes('dualwield')) {
				p.m.divineBlessings = 3;
				const { m, values } = power(p, q);
				assert.equal(m.target, 'allAdjacentFoes');
				assert(!m.multihit);
				assert.equal(values[0], 150);
			} else {
				assert.deepEqual(power(p, q).values, [150, 15]);
			}
		});
	}
	it('actual whole-move damage agrees across selected, passive and composite sources', () => {
		const outcomes = [];
		for (const [ability, passives] of [
			['Sacred Edge', []],
			['Dual Wield', ['sharpness']],
			['Sharpness', ['dualwield']],
			['Sacred Edge', ['sharpness', 'dualwield']],
		]) {
			const [p, q] = setup('Mew', ability, passives);
			if (ability === 'Sacred Edge') p.m.divineBlessings = 3;
			battle.randomizer = n => n;
			q.hp = q.maxhp = 10000;
			q.boosts.def = 0;
			p.boosts.atk = 0;
			const hits = [],
				original = q.damage.bind(q);
			q.damage = function (d, s, e) {
				const result = original(d, s, e);
				if (e?.effectType === 'Move') hits.push(result);
				return result;
			};
			battle.actions.useMove(
				Object.assign(Dex.getActiveMove('psychocut'), { willCrit: false, accuracy: true }),
				p,
				{ target: q }
			);
			outcomes.push(hits);
			battle.destroy();
			battle = null;
		}
		assert.equal(outcomes[0].length, 2);
		for (const hits of outcomes) assert.deepEqual(hits, outcomes[0]);
	});
	it('preserves the approved Apex Cleave removal of Sharpness', () => {
		const [p, q] = setup('Mew', 'Apex Cleave', []);
		assert.deepEqual(power(p, q).values, [60, 60]);
	});
	it('selected and passive Sharpness apply only once without Dual Wield', () => {
		const [p, q] = setup('Mew', 'Sharpness', ['sharpness']);
		assert.deepEqual(power(p, q).values, [150, 150]);
	});
	for (const [ability, flag, key] of [
		['Mega Launcher', 'pulse', 'megalauncher'],
		['Power Drill', 'drill', 'powerdrill'],
	])
		for (const mode of ['singles', 'freeforall'])
			it('retains extra ' + ability + ' with passive Sharpness and Dual Wield ' + mode, () => {
				const [p, q] = setup('Mew', ability, ['sharpness', 'dualwield']);
				battle.gameType = mode;
				const flags = { ...Dex.moves.get('psychocut').flags, [flag]: 1 };
				assert.deepEqual(power(p, q, 'psychocut', { flags }).values, [225, 15]);
			});
	for (const mode of ['singles', 'freeforall']) it('Bombardment leaves Mega Launcher to the passive in ' + mode, () => {
		const [p, q] = setup('Mew', 'Siege Launcher', ['sharpness']);
		battle.gameType = mode;
		const flags = { ...Dex.moves.get('psychocut').flags, pulse: 1 };
		assert.deepEqual(power(p, q, 'psychocut', { flags }).values, [150, 150]);
		assert(!p.hasAbility('megalauncher'));
	});
	it('does not duplicate Sharpness on native multihit slicing moves', () => {
		const [p, q] = setup('Gallade-Mega', 'Sacred Edge');
		assert.deepEqual(power(p, q, 'psychocut', { multihit: 3 }).values, [150, 150]);
	});
	it('does not invent Sharpness on nonslicing Dual Wield attacks', () => {
		const [p, q] = setup('Gallade-Mega', 'Sacred Edge');
		p.m.divineBlessings = 3;
		const { m, values } = power(p, q, 'waterpulse');
		assert(!m.multihit && !m.verdict);
		assert.equal(values[0], 100);
	});
	it('selected ability suppression retains passive Sharpness but removes Dual Wield', () => {
		const [p, q] = setup('Gallade-Mega', 'Sacred Edge');
		p.addVolatile('gastroacid', q);
		const { m, values } = power(p, q);
		assert(!m.multihit);
		assert.deepEqual(values, [150, 150]);
	});
	it('passive Dual Wield remains while selected Sharpness is suppressed', () => {
		const [p, q] = setup('Mew', 'Sharpness', ['dualwield']);
		p.addVolatile('gastroacid', q);
		assert.deepEqual(power(p, q).values, [60, 60]);
	});
	for (const [atk, spa, boost, category] of [
		[200, 100, {}, 'Physical'],
		[100, 200, {}, 'Special'],
		[100, 100, {}, 'Special'],
		[200, 100, { spa: 3 }, 'Special'],
	])
		it('Crest Cleave adapts ' + [atk, spa, JSON.stringify(boost)], () => {
			const [p, q] = setup();
			p.storedStats.atk = atk;
			p.storedStats.spa = spa;
			p.boosts = { ...p.boosts, ...boost };
			const m = Dex.getActiveMove('crestcleave');
			battle.singleEvent('ModifyMove', m, {}, p, q, m, m);
			assert.equal(m.category, category);
			assert.equal(m.overrideDefensiveStat, undefined);
			assert.deepEqual(m.drain, [1, 3]);
			assert.equal(m.basePower, 65);
		});
	it('Crest Cleave drains after a Special hit without removing the held item', () => {
		const [p, q] = setup();
		p.storedStats.atk = 80;
		p.storedStats.spa = 200;
		p.hp = Math.floor(p.maxhp / 2);
		q.setItem('Leftovers');
		const hp = p.hp;
		battle.actions.useMove('crestcleave', p, { target: q });
		assert.equal(battle.activeMove.category, 'Special');
		assert.equal(q.item, 'leftovers');
		assert(p.hp > hp);
	});
	for (const [species, passive, weather, rock] of [
		['Tyranitar', 'sandstream', 'sandstorm', 'Smooth Rock'],
		['Abomasnow', 'snowwarning', 'hail', 'Icy Rock'],
	])
		for (const ability of ['No Ability', passive])
			it(species + ' base weather with ' + ability, () => {
				const [p] = setup(species, ability);
				assert.deepEqual(p.getPassives(), [passive]);
				assert.equal(battle.field.weather, weather);
				assert.equal(battle.field.weatherState.duration, 5);
				assert.equal(
					battle.log.filter(x => x.startsWith('|-weather|') && !x.includes('[upkeep]')).length,
					1
				);
			});
	it('preserves Mega weather passives and selected slots', () => {
		for (const [id, passive, ability] of [
			['tyranitarmega', 'sandstream', 'Sand Sovereign'],
			['abomasnowmega', 'snowwarning', 'Frost Sovereign'],
		]) {
			const p = Dex.species.get(id);
			assert.deepEqual(p.passives, [passive]);
			assert.deepEqual(p.abilities, { 0: ability });
		}
		assert.deepEqual(Dex.species.get('alakazam').passives, ['revealinggaze']);
	});
});
