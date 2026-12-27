'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
describe('Approved Pincer Punch Fiend and Pickpocket', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(ability = 'Venom Pincer', species = 'Gliscor', field = '') {
		const set = (s, a) => ({ species: s, ability: a, moves: ['tackle', 'splash'] });
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[set(species, ability), set('Mew', 'No Ability')],
			[set('Mew', 'No Ability'), set('Mew', 'No Ability')],
		]);
		if (field) battle.field.startTerrain(field);
		battle.makeChoices('team 12', 'team 12');
		battle.randomChance = () => false;
		for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 5000;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function hit(p, q, extra = {}) {
		battle.actions.useMove(
			Object.assign(Dex.getActiveMove('tackle'), { accuracy: true, damage: 10, ...extra }),
			p,
			{ target: q }
		);
	}
	it('first contact HP hit lowers Speed once across multihit and ability changes, resetting on switch', () => {
		const [p, q] = setup();
		hit(p, q, { multihit: 3 });
		assert.equal(q.boosts.spe, -1);
		p.setAbility('No Ability');
		p.setAbility('Venom Pincer');
		hit(p, q);
		assert.equal(q.boosts.spe, -1);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		hit(p, q);
		assert.equal(q.boosts.spe, -2);
	});
	for (const mode of ['miss', 'protect', 'substitute', 'noncontact', 'suppression'])
		it(mode + ' does not spend allowance', () => {
			const [p, q] = setup();
			if (mode === 'protect' || mode === 'substitute') q.addVolatile(mode);
			if (mode === 'suppression') p.addVolatile('gastroacid');
			hit(
				p,
				q,
				mode === 'miss' ? { accuracy: 0 } : mode === 'noncontact' ? { flags: { protect: 1 } } : {}
			);
			assert(!p.volatiles.venompincerspent);
			assert.equal(q.boosts.spe, 0);
		});
	it('removes Hyper Cutter and Poison STAB, preserves Poison Touch', () => {
		const [p, q] = setup();
		battle.boost({ atk: -1 }, p, q, Dex.moves.get('growl'));
		assert.equal(p.boosts.atk, -1);
		assert.equal(battle.runEvent('ModifySTAB', p, q, Dex.getActiveMove('poisonjab'), 1), 1);
		battle.randomChance = () => true;
		hit(p, q);
		assert.equal(q.status, 'psn');
	});

	it('Punch Fiend supplies Iron Fist and Keen Eye as a passive without removed contact protections', () => {
		const [p, q] = setup('Punch Fiend', 'Hitmonchan', 'mirrorarenaterrain');
		assert.deepEqual(p.getPassives(), ['punchfiend']);
		assert.equal(p.boosts.accuracy, 1);
		assert(p.volatiles.laserfocus);
		battle.boost({ accuracy: -1 }, p, q, Dex.moves.get('sandattack'));
		assert.equal(p.boosts.accuracy, 1);
		assert(p.addVolatile('flinch', q));
		battle.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, -1);
		const m = Dex.getActiveMove('machpunch');
		battle.runEvent('ModifyMove', p, q, m, m);
		assert(m.ignoreEvasion);
		assert(!m.quarterContactProtect);
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 140);
		p.setAbility('No Ability');
		p.addVolatile('gastroacid');
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 140);
	});

	it('Pickpocket still works when acquired, while Kecleon now selects Adaptive Cycle', () => {
		const [p, q] = setup('Pickpocket', 'Kecleon');
		q.setItem('Leftovers');
		hit(q, p);
		assert.equal(p.item, 'leftovers');
		assert.deepEqual(p.getPassives(), ['stickyhold']);
		assert.equal(Dex.species.get('kecleon').abilities[1], 'Adaptive Cycle');
		assert(!Object.values(Dex.species.get('kecleon').abilities).includes('Pickpocket'));
	});
});
