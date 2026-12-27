'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Frightful Wings Own Tempo, Venom Armor removal and Crustle canon slot', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(species, ability) {
		const m = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle'] };
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...m, species, ability }, m],
			[m, m],
		]);
		b.makeChoices('team 12', 'team 12');
		for (const s of b.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4800;
		return [b.p1.active[0], b.p2.active[0]];
	}
	it('Frightful Wings keeps Intimidate and draws Water', () => {
		const [p, q] = setup('Masquerain', 'Frightful Wings');
		assert.equal(q.boosts.atk, -1);
		assert(!p.hasAbility('owntempo'));
		assert(p.hasAbility('stormdrain'));
		assert(p.addVolatile('confusion', q));
		b.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, -1);
		assert.deepEqual(p.getPassives(), ['prismskimmer']);
		assert(!p.getAbility().onModifySTAB);
		assert.equal(b.runEvent('ModifySTAB', p, q, Dex.getActiveMove('watergun'), 1), 1.5);
	});
	it('Storm Drain leaves existing confusion on acquisition', () => {
		const [p, q] = setup('Mew', 'No Ability');
		p.addVolatile('confusion', q);
		p.setAbility('Frightful Wings');
		b.runEvent('Update', p);
		assert(p.volatiles.confusion);
	});
	it('Venom Armor loses every Battle Armor callback and retains Dual Wield', () => {
		const [p, q] = setup('Zangoose', 'Venom Armor');
		assert(p.hasAbility('dualwield'));
		assert(!p.hasAbility('battlearmor'));
		const a = p.getAbility();
		for (const k of ['onCriticalHit', 'onSourceModifyDamage', 'onStart', 'onAfterEachBoost'])
			assert.equal(a[k], undefined);
		assert.equal(b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 100);
		const m = Dex.getActiveMove('metalclaw');
		b.runEvent('ModifyMove', p, q, m, m);
		assert.equal(m.multihit, 2);
		assert.equal(b.runEvent('BasePower', p, q, m, 100), 60);
		b.boost({ spe: -1 }, p, q);
		assert.equal(p.boosts.def, 0);
	});
	it('Venom Armor allows critical hits now', () => {
		const [p, q] = setup('Zangoose', 'Venom Armor');
		b.actions.runMove(
			Object.assign(Dex.getActiveMove('tackle'), { accuracy: true, willCrit: true }),
			q,
			q.getLocOf(p)
		);
		assert(b.log.some(l => l.startsWith('|-crit|')));
	});
	it('Grafaiai replaces only selectable Prankster with Corrosion', () => {
		const [p, q] = setup('Grafaiai', 'Corrosion');
		assert.deepEqual(p.getPassives(), ['prankster']);
		assert.deepEqual(p.species.abilities, { 0: 'Unburden', 1: 'Toxic Signature', H: 'Corrosion' });
		p.setItem('Leftovers');
		b.activeMove = Dex.getActiveMove('knockoff');
		assert(p.takeItem(q));
		assert.equal(b.runEvent('ModifyPriority', p, q, Dex.getActiveMove('toxic'), 0), 1);
	});
	it('Crustle uses plain repeating Weak Armor without changing other slots/passive', () => {
		const [p, q] = setup('Crustle', 'Weak Armor');
		assert.deepEqual(p.species.abilities, { 0: 'Stonewall', 1: 'Emergency Shell', H: 'Weak Armor' });
		assert.deepEqual(p.getPassives(), ['overcoat']);
		for (let i = 0; i < 2; i++)
			b.actions.runMove(
				Object.assign(Dex.getActiveMove('tackle'), { accuracy: true, willCrit: false }),
				q,
				q.getLocOf(p)
			);
		assert.equal(p.boosts.def, -2);
		assert.equal(p.boosts.spe, 4);
	});
});
