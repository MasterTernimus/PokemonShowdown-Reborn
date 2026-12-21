'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let b;
function setup(ability = 'Twin Drills', species = 'Beedrill') {
	b = common.createBattle({}, [
		[{ species, ability, moves: ['drillrun', 'furyattack', 'tackle'] }],
		[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
	]);
	return [b.p1.active[0], b.p2.active[0]];
}
function active(p, q, id) {
	const m = Dex.getActiveMove(id);
	b.runEvent('ModifyMove', p, q, m, m);
	return m;
}
describe('Approved Power Drill roster and Twin Drills', () => {
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	it('changes exact slots and preserves Mega/regional packages', () => {
		assert.equal(Dex.species.get('fearow').abilities[0], 'Power Drill');
		assert.equal(Dex.species.get('fearow').abilities.H, 'Sniper');
		assert.deepEqual(Dex.species.get('fearow').passives, ['lancepoint']);
		assert.equal(Dex.species.get('beedrill').abilities[1], 'Twin Drills');
		assert.equal(Dex.species.get('beedrillmega').abilities[0], 'Spiral Evolution');
		assert.equal(Dex.species.get('rapidash').abilities.H, 'Power Drill');
		assert.equal(Dex.species.get('rapidashgalar').abilities.H, 'Rapid Response');
		for (const id of ['dudunsparce', 'dudunsparcethreesegment'])
			assert.deepEqual(Dex.species.get(id).passives, ['powerdrill']);
	});
	for (const field of [
		'',
		'rockyterrain',
		'mountainterrain',
		'snowymountainterrain',
		'caveterrain',
		'volcanicterrain',
	])
		for (const duplicate of [false, true])
			it('one boosted drill hit and 15% follow-up ' + field + ' duplicate=' + duplicate, () => {
				const [p, q] = setup('Twin Drills', duplicate ? 'Dudunsparce' : 'Beedrill');
				b.field.terrain = field;
				const m = active(p, q, 'drillrun');
				assert.equal(m.multihit, 2);
				assert.equal(m.multihitType, 'dualwield');
				assert.equal(!!m.flags.protect, !field);
				for (const hit of [1, 2]) {
					m.hit = hit;
					assert.equal(
						b.runEvent('BasePower', p, q, m, 100),
						hit === 1 ? (field ? 200 : 150) : 15
					);
				}
			});
	for (const field of ['', 'rockyterrain'])
		it('native Fury Attack retains hit count and only receives Power Drill ' + field, () => {
			const [p, q] = setup();
			b.field.terrain = field;
			const m = active(p, q, 'furyattack');
			assert.deepEqual(m.multihit, [2, 5]);
			assert(!m.multihitType);
			assert.equal(b.runEvent('BasePower', p, q, m, 100), field ? 200 : 150);
		});
	it('non-drill Dual Wield eligible move stays at sixty percent and ordinary moves unchanged', () => {
		const [p, q] = setup();
		let m = active(p, q, 'psychocut');
		assert.equal(m.multihit, 2);
		assert.equal(b.runEvent('BasePower', p, q, m, 100), 60);
		m = active(p, q, 'tackle');
		assert(!m.multihit);
		assert.equal(b.runEvent('BasePower', p, q, m, 100), 100);
	});
	it('suppression removes selected extra hits but leaves native Dudunsparce Power Drill', () => {
		const [p, q] = setup('Twin Drills', 'Dudunsparce');
		p.addVolatile('gastroacid', q);
		const m = active(p, q, 'drillrun');
		assert(!m.multihit);
		assert.equal(b.runEvent('BasePower', p, q, m, 100), 150);
	});
	it('suppression disables the ordinary selected Twin Drills package', () => {
		const [p, q] = setup();
		p.addVolatile('gastroacid', q);
		const m = active(p, q, 'drillrun');
		assert(!m.multihit);
		assert.equal(b.runEvent('BasePower', p, q, m, 100), 100);
	});
	it('Royal Aegis uses Sweet Veil and inherits full Rocky Power Drill', () => {
		const [p, q] = setup('Royal Aegis', 'Nidoqueen');
		assert(!p.hasAbility('aromaveil'));
		for (const a of ['thickfat', 'sweetveil', 'powerdrill']) assert(p.hasAbility(a));
		b.field.terrain = 'rockyterrain';
		const m = active(p, q, 'drillrun');
		assert(!m.flags.protect);
		assert.equal(b.runEvent('BasePower', p, q, m, 100), 240); // Rocky Power Drill plus 1.2x Rivalry.
		assert(p.addVolatile('taunt', q, Dex.moves.get('taunt')));
	});
	it('Unseen Fist bypasses Protect at normal damage without a quarter reduction', () => {
		const [p, q] = setup('Unseen Fist', 'Mew');
		const m = active(p, q, 'tackle');
		assert(m.quarterContactProtect);
		assert.equal(b.runEvent('BasePower', p, q, m, 100), 100);
		assert.equal(b.runEvent('ModifyDamage', p, q, m, 100), 100);
		assert.equal(b.runEvent('BasePower', p, q, active(p, q, 'machpunch'), 100), 140);
	});
	for (const field of ['', 'rockyterrain'])
		it('calculator active/passive Power Drill overlap matches one copy ' + field, () => {
			const { calculateScenario } = require('../../../dist/sim/custom-calculator');
			const input = {
				format: 'gen9nofieldsinglesgame',
				field,
				move: 'Drill Run',
				samples: 16,
				seed: 42,
				actors: [
					{ species: 'Dudunsparce', ability: 'No Ability' },
					{ species: 'Mew', ability: 'No Ability' },
					{ species: 'Mew', ability: 'No Ability' },
					{ species: 'Mew', ability: 'No Ability' },
				],
			};
			const expected = calculateScenario(input).results;
			input.actors[0].ability = 'Power Drill';
			assert.deepEqual(calculateScenario(input).results, expected);
		});
	it('Unseen Fist actual protected contact damage is one quarter', () => {
		const [p, q] = setup('Unseen Fist', 'Mew');
		b.randomizer = n => n;
		q.hp = q.maxhp = q.baseMaxhp = 10000;
		const attack = () =>
			b.actions.useMove(Object.assign(Dex.getActiveMove('tackle'), { willCrit: false }), p, {
				target: q,
			});
		attack();
		const expected = 10000 - q.hp;
		q.hp = 10000;
		q.addVolatile('protect');
		attack();
		assert.equal(10000 - q.hp, b.modify(expected, 0.25));
		assert(b.log.some(l => l.startsWith('|-zbroken|')));
	});
	for (const field of ['', 'rockyterrain'])
		it('Twin Drills calculator preserves the boosted-first-hit total ' + field, () => {
			const { calculateScenario } = require('../../../dist/sim/custom-calculator');
			const input = {
				format: 'gen9nofieldsinglesgame',
				field,
				move: 'Drill Run',
				samples: 16,
				seed: 42,
				actors: [
					{ species: 'Beedrill', ability: 'Dual Wield' },
					{ species: 'Mew', ability: 'No Ability' },
					{ species: 'Mew', ability: 'No Ability' },
					{ species: 'Mew', ability: 'No Ability' },
				],
			};
			const baseline = calculateScenario(input).results[1];
			input.actors[0].ability = 'Twin Drills';
			const result = calculateScenario(input).results[1],
				boost = ((field ? 2 : 1.5) + 0.15) / 1.2;
			assert(result.normalRange.max > baseline.normalRange.max * (boost - 0.1));
			assert(result.normalRange.max < baseline.normalRange.max * (boost + 0.1));
			input.move = 'Fury Attack';
			const native = calculateScenario(input).results;
			input.actors[0].ability = 'Power Drill';
			assert.deepEqual(calculateScenario(input).results, native);
		});
});
