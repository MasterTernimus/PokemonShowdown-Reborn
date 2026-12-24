'use strict';
const assert = require('assert').strict;
const { Battle, Dex } = require('../../../dist/sim');
const { buildCalculatorBattle, validateScenario } = require('../../../dist/sim/custom-calculator');
describe('Approved target-specific retaliation balance', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(id) {
		const mon = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = new Battle({
			formatid: 'gen9nofielddoublesbattle',
			p1: { team: [{ ...mon, moves: [id, 'splash', 'protect'] }, mon, mon] },
			p2: { team: [{ ...mon, moves: ['tackle', 'splash'] }, mon, mon] },
		});
		if (battle.requestState === 'teampreview') battle.makeChoices('team 123', 'team 123');
		battle.field.terrain = '';
		for (const s of battle.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 10000;
		return [battle.p1.active[0], battle.p2.active[0], battle.p2.active[1]];
	}
	function power(p, q, id) {
		const m = Dex.getActiveMove(id);
		return m.basePowerCallback.call(battle, p, q, m);
	}
	function hit(q, p, extra = {}) {
		battle.clearActiveMove();
		battle.actions.useMove(
			Object.assign(
				Dex.getActiveMove('tackle'),
				{ basePower: 1, accuracy: true, willCrit: false },
				extra
			),
			q,
			{ target: p }
		);
	}
	for (const id of ['avalanche', 'deluge', 'revenge', 'payback']) {
		it(
			id + ' retains targeting, priority, PP and contact while keeping 80 BP and one crit stage',
			() => {
				const [p, q] = setup(id),
					m = Dex.moves.get(id);
				assert.equal(m.basePower, 80);
				assert.equal(m.critRatio, 2);
				assert.equal(m.priority, -4);
				assert.equal(m.target, 'normal');
				assert.equal(m.category, 'Physical');
				assert.equal(m.accuracy, 100);
				assert.equal(m.pp, 10);
				for (const flag of ['contact', 'protect', 'mirror']) assert.equal(m.flags[flag], 1);
				assert.equal(power(p, q, id), 80);
				assert(m.desc.includes('80 to 120'));
				assert(m.shortDesc.includes('High crit'));
			}
		);
		it(id + ' gets 1.5x power only against its actual damaging target in doubles', () => {
			const [p, q, r] = setup(id);
			hit(q, p);
			assert.equal(power(p, q, id), 120);
			assert.equal(power(p, r, id), 80);
			hit(q, p);
			assert.equal(power(p, q, id), 120, 'multiple hits do not stack');
			hit(r, p);
			assert.equal(power(p, q, id), 120);
			assert.equal(power(p, r, id), 120);
		});
		it(id + ' ignores damage from a previous turn and indirect damage', () => {
			const [p, q] = setup(id);
			hit(q, p);
			for (const a of p.attackedBy) a.thisTurn = false;
			assert.equal(power(p, q, id), 80);
			battle.damage(5, p, q, Dex.conditions.get('psn'));
			assert.equal(power(p, q, id), 80);
		});
		it(id + ' preserves Substitute-only and broken-Substitute semantics', () => {
			const [p, q] = setup(id);
			p.addVolatile('substitute');
			p.volatiles.substitute.hp = 1000;
			hit(q, p);
			assert.equal(power(p, q, id), 80);
			p.volatiles.substitute.hp = 1;
			hit(q, p);
			assert.equal(power(p, q, id), 80);
			hit(q, p);
			assert.equal(power(p, q, id), 120);
		});
		it(id + ' misses and Protect do not prime retaliation', () => {
			const [p, q] = setup(id);
			p.addVolatile('protect');
			hit(q, p);
			assert.equal(power(p, q, id), 80);
			p.removeVolatile('protect');
			hit(q, p, { accuracy: 0 });
			assert.equal(power(p, q, id), 80);
		});
		it(id + ' resolves after the target attack at 120 BP and resets next turn', () => {
			const [p, q] = setup(id);
			const seen = [];
			battle.onEvent('BasePower', battle.format, (bp, s, t, m) => {
				if (m.id === id) seen.push(bp);
			});
			battle.makeChoices('move 1 1, move 1', 'move 1 1, move 1');
			assert.deepEqual(seen, [120]);
			assert.equal(power(p, q, id), 80);
		});
		it(id + ' rolls standard high-crit odds and stacks Scope Lens normally', () => {
			const [p, q] = setup(id);
			const rolls = [];
			battle.randomChance = (n, d) => {
				rolls.push([n, d]);
				return false;
			};
			battle.actions.getDamage(p, q, Dex.getActiveMove(id));
			assert(rolls.some(x => x[0] === 1 && x[1] === 8));
			rolls.length = 0;
			p.setItem('Scope Lens');
			battle.actions.getDamage(p, q, Dex.getActiveMove(id));
			assert(rolls.some(x => x[0] === 1 && x[1] === 2));
		});
		it(id + ' calculator uses the same 80/120 callback and critical stage', () => {
			const input = {
				format: 'gen9nofieldsinglesgame',
				move: id,
				samples: 16,
				seed: 42,
				actors: Array.from({ length: 4 }, () => ({ species: 'Mew', ability: 'No Ability' })),
			};
			const built = buildCalculatorBattle(validateScenario(input), 0);
			battle = built.battle;
			const [p, q] = built.mons;
			const m = battle.dex.getActiveMove(id);
			assert.equal(m.basePower, 80);
			assert.equal(m.critRatio, 2);
			assert.equal(m.basePowerCallback.call(battle, p, q, m), 80);
			hit(q, p);
			assert.equal(m.basePowerCallback.call(battle, p, q, m), 120);
		});
	}
	it('does not broaden adjacent but different conditional moves', () => {
		assert.equal(Dex.moves.get('rage').basePower, 40);
		assert.equal(Dex.moves.get('assurance').basePower, 60);
		for (const id of ['rage', 'assurance', 'facade', 'hex', 'venoshock'])
			assert.equal(Dex.moves.get(id).critRatio, 1);
	});
});
