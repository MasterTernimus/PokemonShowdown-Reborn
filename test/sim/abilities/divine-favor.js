'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Divine Favor', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function start(count = 2, ability = 'Divine Favor', enemy = 'No Ability', species = 'Mew', item = '') {
		const teams = Array.from({ length: count }, (_, i) => [{
			species: i ? 'Blissey' : species, ability: i ? enemy : ability, item: i ? '' : item,
			moves: ['splash', 'psychocut', 'slash', 'flashcannon'],
		}, { species: 'Mew', ability: 'No Ability', moves: ['splash'] }]);
		const formatid = count === 2 ? 'gen9nofieldsinglesgame' : 'gen9freeforall' + count + 'pwatersurface';
		battle = common.createBattle({ formatid }, teams);
		battle.makeChoices(...teams.map(() => 'team 12'));
		battle.field.terrain = '';
		battle.randomizer = n => n;
		return battle.sides.map(s => {
			const p = s.active[0];
			p.maxhp = p.baseMaxhp = p.hp = 2000;
			return p;
		});
	}
	it('ignores confusion self-damage without move flags or a blessing', () => {
		const [holder] = start();
		holder.boosts.atk = 1;
		battle.damage(40, holder, holder, { id: 'confused', effectType: 'Move', type: '???' });
		assert.equal(holder.hp, holder.maxhp - 40);
		assert.equal(holder.boosts.atk, 1);
		assert.equal(holder.m.divineBlessings, 1);
	});
	function hit(a, b, id, changes = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, changes);
		const before = b.hp;
		battle.actions.useMove(move, a, { target: b });
		return before - b.hp;
	}

	it('renews the guard with each Verdict without refreshing emergency healing or clearing negative stages', () => {
		const [p, q] = start();
		assert(p.hasAbility('innerfocus'));
		assert(p.volatiles.blessing1);
		assert(!p.addVolatile('flinch', q));
		const firstSlice = hit(p, q, 'slash');
		const first = hit(q, p, 'shadowball');
		const next = hit(q, p, 'shadowball');
		assert(Math.abs(first - next * 0.75) <= 1);
		assert(p.volatiles.verdictready);
		p.hp = 1010;
		hit(q, p, 'swift', { damage: 100 });
		assert.equal(p.hp, 1410);
		assert(p.volatiles.verdictready);
		p.hp = 1010;
		hit(q, p, 'swift', { damage: 100 });
		assert.equal(p.hp, 910);
		q.boosts.atk = 3;
		q.boosts.def = 2;
		q.boosts.spe = -1;
		assert.equal(q.boosts.atk, 3);
		assert(p.volatiles.verdictready);
		hit(p, q, 'swift');
		assert(p.volatiles.verdictready);
		q.addVolatile('protect');
		hit(p, q, 'slash');
		assert(p.volatiles.verdictready);
		q.removeVolatile('protect');
		q.side.addSideCondition('reflect', q);
		const verdict = hit(p, q, 'slash');
		assert(verdict > firstSlice * 1.15);
		assert.equal(p.hp, 1410);
		assert.deepEqual([q.boosts.atk, q.boosts.def, q.boosts.spe], [0, 0, -1]);
		assert(!p.volatiles.verdictready);
		assert.equal(p.m.divineBlessings, 0);
		assert.equal(hit(q, p, 'shadowball'), first);
		assert.equal(hit(q, p, 'shadowball'), next);
		assert(p.volatiles.blessing1);
		p.hp = 1010;
		hit(q, p, 'swift', { damage: 100 });
		assert.equal(p.hp, 910);
		q.boosts.atk = 2;
		hit(p, q, 'slash');
		assert.equal(q.boosts.atk, 2);
		assert.equal(p.hp, 910);
		assert(p.volatiles.verdictready);
		hit(p, q, 'slash');
		assert.equal(p.hp, 1410);
		assert.equal(q.boosts.atk, 0);
		assert.equal(p.m.divineBlessings, 0);
		assert.equal(hit(q, p, 'shadowball'), first);
	});
	it('charges from both protections before making a single attack', () => {
		const [p, q] = start();
		hit(q, p, 'shadowball');
		assert(p.volatiles.blessing2);
		p.hp = 1010;
		hit(q, p, 'swift', { damage: 100 });
		assert.equal(p.hp, 1410);
		assert(p.volatiles.verdictready);
	});
	it('keeps earned progress while refreshing only entry perks through a switch', () => {
		const [p, q] = start();
		hit(q, p, 'shadowball');
		assert(p.volatiles.blessing2);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert(p.volatiles.blessing2);
		hit(q, p, 'shadowball');
		assert(p.volatiles.verdictready);
	});
	it('mutually bypasses personal guards without using up First Sight', () => {
		const [p, q] = start(2, 'Divine Favor', 'Immutable');
		assert.equal(battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove('tackle'), 100), 100);
		const raw = hit(q, p, 'shadowball');
		assert(p.volatiles.blessing1);
		q.setAbility('No Ability');
		assert(hit(q, p, 'shadowball') < raw);
		assert(p.volatiles.blessing2);
	});
	it('keeps the meter through Mega Evolution and uses Sharpness only once', () => {
		const [p, q] = start(2, 'Divine Favor', 'No Ability', 'Gallade', 'Galladite');
		hit(q, p, 'shadowball');
		assert(p.volatiles.blessing2);
		battle.makeChoices('move splash mega', 'move splash');
		assert.equal(p.species.id, 'gallademega');
		assert(p.hasAbility('divinefavor') && p.hasAbility('innerfocus'));
		assert(p.volatiles.blessing2);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('slash'), 100, true), 150);
		hit(q, p, 'shadowball');
		assert.equal(p.m.divineBlessings, 2);
		q.boosts.atk = 2;
		q.hp = q.maxhp = q.baseMaxhp = 10000;
		p.maxhp = p.baseMaxhp = 2000;
		hit(p, q, 'psychocut');
		assert.equal(q.boosts.atk, 2);
		assert(p.volatiles.verdictready);
		p.hp = 1000;
		hit(p, q, 'psychocut');
		assert.equal(p.hp, 1500);
		assert.equal(p.m.divineBlessings, 0);
		hit(p, q, 'psychocut');
		assert.equal(p.m.divineBlessings, 1);
	});
	for (const count of [3, 4]) {
		it(count + 'P Mega Gallade spreads only Verdict, clears each foe and pays once', () => {
			const [p, ...foes] = start(count, 'Sacred Edge', 'No Ability', 'Gallade-Mega');
			const move = () => p.getMoves().find(m => m.id === 'slash');
			assert.equal(move().target, 'normal');
			const hits = foes.map(() => 0);
			for (const [i, q] of foes.entries()) {
				const apply = q.damage.bind(q);
				q.damage = (amount, ...args) => { hits[i]++; return apply(amount, ...args); };
				q.boosts.def = 2;
				q.boosts.spe = -1;
			}
			hit(p, foes[0], 'slash');
			assert.deepEqual(hits, foes.map((q, i) => i ? 0 : 1));
			assert.equal(p.m.divineBlessings, 3);
			assert.equal(move().target, 'allAdjacentFoes');
			assert.equal(p.getMoves().find(m => m.id === 'flashcannon').target, 'normal');
			p.hp = 1000;
			hits.fill(0);
			battle.makeChoices('move slash', ...foes.map(() => 'move splash'));
			assert.deepEqual(hits, foes.map(() => 1));
			assert.equal(p.m.divineBlessings, 0);
			assert.equal(p.hp, 1500);
			assert.equal(move().target, 'normal');
			assert.equal(battle.log.filter(l => l.includes('delivered Heaven')).length, 1);
			for (const q of foes) assert.deepEqual([q.boosts.def, q.boosts.spe], [0, -1]);
		});
	}
	it('FFA Verdict respects Protect, stays ready if all foes block and excludes base Divine Favor', () => {
		const [p, a, b] = start(3, 'Sacred Edge', 'No Ability', 'Gallade-Mega');
		p.m.divineBlessings = 3;
		for (const q of [a, b]) q.addVolatile('protect');
		hit(p, a, 'slash');
		assert.equal(p.m.divineBlessings, 3);
		b.removeVolatile('protect');
		hit(p, a, 'slash');
		assert.equal(a.hp, a.maxhp);
		assert(b.hp < b.maxhp);
		assert.equal(p.m.divineBlessings, 0);
		p.setAbility('divinefavor');
		p.m.divineBlessings = 3;
		const move = Dex.getActiveMove('slash');
		battle.runEvent('ModifyMove', p, a, move, move);
		assert.equal(move.target, 'normal');
		assert(!move.multihit);
	});
	for (const ability of ['Divine Favor', 'Immutable', 'Sacred Edge']) {
		for (const count of [3, 4]) {
			it(count + 'P strengthens Crossfire only against distinct players for ' + ability, () => {
				const [p, a, b, c] = start(count, ability);
				const attack = (foe, hits = 1) => hit(foe, p, 'swift', { damage: 100, multihit: hits, target: 'normal' });
				assert.equal(attack(a, 2), 200);
				assert.equal(attack(b), 50);
				assert.equal(attack(a), 100);
				if (c) assert.equal(attack(c), 30);
				assert.equal(p.volatiles.crossfirecount.reduction, c ? 70 : 50);
				battle.makeChoices(...battle.sides.map(() => 'move splash'));
				assert.equal(attack(b), 100);
			});
		}
	}
	it('readies Verdict from a boosted foe on turn one and spends it across stance changes', () => {
		const [p, q] = start(2, 'Divine Favor', 'No Ability', 'Aegislash');
		q.boosts.atk = 3;
		hit(p, q, 'slash');
		assert.equal(p.species.id, 'aegislashblade');
		assert.equal(p.m.divineBlessings, 3);
		assert(p.hasAbility('divinefavor'));
		assert.equal(q.boosts.atk, 3);
		hit(p, p, 'kingsshield');
		assert.equal(p.species.id, 'aegislash');
		hit(p, q, 'slash');
		assert.equal(q.boosts.atk, 0);
		assert.equal(p.m.divineBlessings, 0);
	});
	it('can earn a second Verdict after switching out', () => {
		const [p, q] = start();
		p.m.divineBlessings = 3;
		hit(p, q, 'slash');
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(p.m.divineBlessings, 0);
		p.hp = 1010;
		hit(q, p, 'shadowball');
		q.boosts.atk = 2;
		hit(p, q, 'slash');
		assert(p.volatiles.verdictready);
		assert.equal(q.boosts.atk, 2);
		hit(p, q, 'slash');
		assert.equal(p.m.divineBlessings, 0);
		assert(!p.volatiles.verdictready);
		assert.equal(q.boosts.atk, 0);
	});
	it('earns once per distinct foe and heals only once for a spread Verdict', () => {
		const mon = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ gameType: 'doubles' }, [
			[{ ...mon, ability: 'Divine Favor' }, mon], [mon, mon],
		]);
		const [p, ally] = battle.p1.active;
		const [a, b] = battle.p2.active;
		p.hp = 800;
		p.baseMaxhp = p.maxhp = 1600;
		const slice = () => hit(p, a, 'aircutter', { basePower: 5 });
		ally.boosts.atk = 2;
		slice();
		assert(p.volatiles.verdictready);
		a.boosts.atk = b.boosts.atk = 1;
		slice();
		assert.deepEqual([a.boosts.atk, b.boosts.atk, ally.boosts.atk], [0, 0, 2]);
		assert.equal(p.hp, 1200);
		assert.equal(p.m.divineBlessings, 0);
	});
	it('keeps Competitive exclusive to Y among the Empoleon Megas', () => {
		const [p, q] = start(2, 'Imperial Ascendant');
		assert(!p.hasAbility('competitive'));
		battle.boost({ def: -1 }, p, q, Dex.getActiveMove('leer'));
		assert.equal(p.boosts.spa, 0);
		p.setAbility('Imperial Eternal');
		battle.boost({ def: -1 }, p, q, Dex.getActiveMove('leer'));
		assert.equal(p.boosts.spa, 2);
	});
	it('uses upgraded Flash Cannon on the turn Empoleon Mega Evolves into Y', () => {
		const [p] = start(2, 'Competitive', 'No Ability', 'Empoleon', 'Empoleonite Y');
		battle.makeChoices('move flashcannon mega', 'move splash');
		assert.equal(p.species.id, 'empoleonmegay');
		assert(battle.log.some(line => line.includes('|Crest Cannon|')));
		assert.equal(Dex.moves.get('crestcannon').basePower, 90);
	});
});
