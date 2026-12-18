'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
const mon = (species = 'Mew', ability = 'No Ability') => ({
	species,
	ability,
	moves: ['splash', 'hyperbeam', 'meteormash', 'multiattack'],
});
function setup(species = 'Mew', ability = 'No Ability') {
	battle = common.createBattle({ gameType: 'doubles' }, [
		[mon(species, ability), mon(), mon()],
		[mon(), mon(), mon()],
	]);
	battle.field.terrain = '';
	battle.randomizer = n => n;
	const p = battle.p1.active[0],
		q = battle.p2.active[0];
	for (const x of battle.getAllActive()) {
		x.hp = x.maxhp = x.baseMaxhp = 10000;
	}
	return [p, q];
}
function hit(p, q, id, extra = {}) {
	battle.actions.useMove(
		Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra),
		p,
		{ target: q }
	);
	return battle.activeMove;
}
describe('Champion Meteor and Adaptive Arsenal approved', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('scopes base passives and preserves Mega forms', () => {
		assert.deepEqual(Dex.species.get('dragonite').passives, ['championscommand']);
		assert.deepEqual(Dex.species.get('metagross').passives, ['clearbody']);
		assert.deepEqual(Dex.species.get('dragonite').abilities, {
			0: 'Inner Focus',
			1: 'Sea Rescuer',
			H: 'Multiscale',
		});
		assert.deepEqual(Dex.species.get('metagross').abilities, {
			0: 'Convergence',
			1: 'Defragment',
			H: 'Perfect Blueprint',
		});
		assert(!Dex.species.get('dragonitemega').passives.includes('championscommand'));
		assert(!Dex.species.get('metagrossmega').passives.includes('meteorcore'));
	});
	it('Hyper Beam is physical Normal STAB, stays active under suppression, and recharges without KO', () => {
		const [p, q] = setup('Dragonite', 'Inner Focus');
		p.addVolatile('gastroacid');
		const m = hit(p, q, 'hyperbeam');
		assert.equal(m.category, 'Physical');
		assert.equal(m.type, 'Normal');
		assert(m.forceSTAB);
		assert(p.volatiles.mustrecharge);
	});
	it('Substitute-only Hyper Beam damage still recharges', () => {
		const [p, q] = setup('Dragonite', 'Inner Focus');
		q.addVolatile('substitute');
		hit(p, q, 'hyperbeam');
		assert(p.volatiles.mustrecharge);
	});
	it('Z/Max move views do not inherit Champion or Meteor modifications', () => {
		const [p, q] = setup('Dragonite', 'Inner Focus');
		for (const key of ['isZ', 'isMax']) {
			const m = Dex.getActiveMove('hyperbeam');
			m[key] = true;
			battle.runEvent('ModifyMove', p, q, m, m);
			assert.equal(m.category, 'Special');
			assert(!m.forceSTAB);
		}
	});
	it('FFA Multi-Attack hits all three opponents at full spread multiplier', () => {
		battle = common.createBattle({ gameType: 'freeforall' }, [
			[mon('Silvally', 'Adaptive Arsenal')],
			[mon()],
			[mon()],
			[mon()],
		]);
		battle.randomizer = n => n;
		for (const x of battle.getAllActive()) x.hp = x.maxhp = 10000;
		const p = battle.p1.active[0],
			m = hit(p, battle.p2.active[0], 'multiattack');
		assert(m.fullDamageSpread);
		for (const side of battle.sides.slice(1)) assert(side.active[0].hp < 10000);
		assert.equal(p.hp, 10000);
	});
	it('shows the attacking form, replaces it on the next attack, and resets after an enemy hit', () => {
		const [p, q] = setup('Silvally', 'Adaptive Arsenal');
		hit(p, q, 'thunderbolt');
		assert.equal(p.species.id, 'silvallyelectric');
		assert.deepEqual(p.getTypes(), ['Electric']);
		hit(p, q, 'splash');
		assert.equal(p.species.id, 'silvallyelectric');
		hit(p, q, 'icebeam');
		assert.equal(p.species.id, 'silvallyice');
		p.addVolatile('protect');
		hit(q, p, 'tackle');
		assert.equal(p.species.id, 'silvallyice');
		p.removeVolatile('protect');
		hit(q, p, 'tackle', { multihit: 3 });
		assert.equal(p.species.id, 'silvally');
		assert.deepEqual(p.getTypes(), ['Normal']);
		hit(p, q, 'surf');
		hit(q, p, 'tackle');
		assert.equal(p.species.id, 'silvally');
		assert(battle.log.some(line => line.includes('-formechange') && line.includes('Silvally-Electric')));
	});
	it('uses Multi-Attack’s Memory type, keeps the form behind a Substitute, and clears it on switch', () => {
		const [p, q] = setup('Silvally', 'Adaptive Arsenal');
		p.setItem('Fire Memory');
		hit(p, q, 'multiattack');
		assert.equal(p.species.id, 'silvallyfire');
		assert.deepEqual(p.getPassives(), []);
		p.addVolatile('substitute', p);
		hit(q, p, 'tackle');
		assert.equal(p.species.id, 'silvallyfire');
		assert.deepEqual(p.getTypes(), ['Fire']);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.equal(p.species.id, 'silvally');
		assert.deepEqual(p.getTypes(), ['Normal']);
	});
	it('keeps Tera typing and suppresses the offensive form shift with Gastro Acid', () => {
		const [p, q] = setup('Silvally', 'Adaptive Arsenal');
		p.addVolatile('gastroacid');
		hit(p, q, 'thunderbolt');
		assert.equal(p.species.id, 'silvally');
		p.removeVolatile('gastroacid');
		p.terastallized = 'Fairy';
		hit(p, q, 'icebeam');
		assert.equal(p.species.id, 'silvally');
		assert.deepEqual(p.getTypes(), ['Fairy']);
	});
	it('memory passive remains on all forms and temporary typing does not rewrite stored types', () => {
		const [p, q] = setup('Silvally', 'Adaptive Arsenal');
		assert.deepEqual(p.getPassives(), []);
		p.setItem('Fire Memory');
		const underlying = p.types.slice();
		hit(q, p, 'surf');
		assert.deepEqual(p.types, underlying);
		assert.equal(p.item, 'firememory');
	});
	for (const id of ['hyperbeam', 'gigaimpact'])
		it("Champion's Command waives a direct KO recharge only for Hyper Beam: " + id, () => {
			const [p, q] = setup('Dragonite', 'Inner Focus');
			q.hp = 1;
			hit(p, q, id);
			assert.equal(q.hp, 0);
			assert.equal(!!p.volatiles.mustrecharge, id === 'gigaimpact');
		});
	it('Protect keeps protection and takes quarter damage; Max Guard blocks', () => {
		const [p, q] = setup('Dragonite', 'Inner Focus');
		hit(p, q, 'hyperbeam');
		const full = 10000 - q.hp;
		p.removeVolatile('mustrecharge');
		q.hp = 10000;
		q.addVolatile('protect');
		hit(p, q, 'hyperbeam');
		assert(Math.abs(10000 - q.hp - full / 4) <= 1);
		assert(q.volatiles.protect);
		q.removeVolatile('protect');
		q.addVolatile('maxguard');
		q.hp = 10000;
		hit(p, q, 'hyperbeam');
		assert.equal(q.hp, 10000);
	});
	it('Hyper Beam preserves Ghost immunity and no double Normal STAB', () => {
		const [p, q] = setup('Dragonite', 'Inner Focus');
		hit(p, q, 'hyperbeam');
		const a = 10000 - q.hp;
		p.removeVolatile('mustrecharge');
		p.setType('Normal');
		q.hp = 10000;
		hit(p, q, 'hyperbeam');
		assert.equal(10000 - q.hp, a);
		q.hp = 10000;
		q.setType('Ghost');
		hit(p, q, 'hyperbeam');
		assert.equal(q.hp, 10000);
	});
	for (const natural of [false, true])
		it('Meteor Core boosts once with natural secondary ' + natural, () => {
			const [p, q] = setup('Mew', 'Meteor Core');
			hit(p, q, 'meteormash', {
				secondaries: [{ chance: natural ? 100 : 0, self: { boosts: { atk: 1 } } }],
			});
			assert.equal(p.boosts.atk, 1);
		});
	it('Meteor Core no boost through Protect or Substitute-only damage', () => {
		const [p, q] = setup('Mew', 'Meteor Core');
		q.addVolatile('protect');
		hit(p, q, 'meteormash', { secondaries: [] });
		assert.equal(p.boosts.atk, 0);
		q.removeVolatile('protect');
		q.addVolatile('substitute');
		hit(p, q, 'meteormash', { secondaries: [] });
		assert.equal(p.boosts.atk, 0);
	});
	it('Meteor Core attempts once after multihits and respects Contrary', () => {
		const [p, q] = setup('Metagross', 'Contrary');
		p.getPassives = () => ['meteorcore'];
		hit(p, q, 'meteormash', { secondaries: [], multihit: 3 });
		assert.equal(p.boosts.atk, -1);
	});
	it('replaces all eighteen Silvally Mimicry slots, preserves RKS', () => {
		const forms = Dex.species.all().filter(s => s.baseSpecies === 'Silvally');
		assert.equal(forms.length, 18);
		for (const s of forms) {
			assert.equal(s.abilities[1], 'Adaptive Arsenal');
			assert.equal(s.abilities[0], 'RKS System');
		}
	});
	for (const type of ['Fire', 'Ground', 'Ghost', 'Electric', 'Normal', '???', 'Stellar'])
		it('temporary resistance and exact restoration for ' + type, () => {
			const [p, q] = setup('Silvally', 'Adaptive Arsenal');
			const previous = p.getTypes().slice(),
				seen = [];
			const original = p.damage.bind(p);
			p.damage = function (d, s, e) {
				if (e?.effectType === 'Move') seen.push(p.getTypes().slice());
				return original(d, s, e);
			};
			hit(q, p, 'tackle', { type, multihit: 3 });
			assert.deepEqual(p.getTypes(), previous);
			assert.equal(seen.length, 3);
			assert(seen.every(x => JSON.stringify(x) === JSON.stringify(seen[0])));
			if (!['???', 'Stellar'].includes(type)) {
				assert(Dex.getEffectiveness(type, seen[0]) < 0);
				assert(Dex.getImmunity(type, seen[0]));
			} else assert.deepEqual(seen[0], previous);
		});
	it('restores after KO, protection, miss and leaves Tera unchanged', () => {
		const [p, q] = setup('Silvally', 'Adaptive Arsenal');
		const previous = p.getTypes().slice();
		p.addVolatile('protect');
		hit(q, p, 'flamethrower');
		assert.deepEqual(p.getTypes(), previous);
		p.removeVolatile('protect');
		hit(q, p, 'flamethrower', { accuracy: 0 });
		assert.deepEqual(p.getTypes(), previous);
		p.terastallized = 'Water';
		hit(q, p, 'flamethrower');
		assert.deepEqual(p.getTypes(), ['Water']);
		p.terastallized = '';
		p.hp = 1;
		hit(q, p, 'flamethrower');
		assert.deepEqual(p.getTypes(), previous);
	});
	it('suppression disables defensive overlay and offensive spread', () => {
		const [p, q] = setup('Silvally', 'Adaptive Arsenal');
		p.addVolatile('gastroacid');
		const m = hit(p, q, 'multiattack');
		assert.equal(m.target, 'normal');
		assert(!m.fullDamageSpread);
	});
	it('resists one move per switch-in, including all its hits', () => {
		const [holder, foe] = setup('Silvally', 'Adaptive Arsenal');
		const observed = [];
		const damage = holder.damage.bind(holder);
		holder.damage = function (amount, source, effect) {
			if (effect?.effectType === 'Move') observed.push(holder.getTypes().slice());
			return damage(amount, source, effect);
		};
		hit(foe, holder, 'tackle', { multihit: 3 });
		assert.equal(observed.length, 3);
		assert(observed.every(types => Dex.getEffectiveness('Normal', types) < 0));
		hit(foe, holder, 'tackle');
		assert.deepEqual(observed[3], ['Normal']);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.equal(battle.p1.active[0], holder);
		hit(foe, holder, 'tackle');
		assert(Dex.getEffectiveness('Normal', observed[4]) < 0);
	});
	for (const type of ['Normal', '???'])
		it('Multi-Attack spreads without penalty and has exact ' + type + ' multiplier', () => {
			const [p, q] = setup('Silvally', 'Adaptive Arsenal');
			const m = hit(p, q, 'multiattack', {
				onModifyType(move) {
					move.type = type;
				},
			});
			assert.equal(m.target, 'allAdjacentFoes');
			assert(m.fullDamageSpread);
			assert(battle.p2.active.every(x => x.hp < 10000));
			assert.equal(battle.p1.active[1].hp, 10000);
			assert.equal(battle.runEvent('BasePower', p, q, m, 100), type === '???' ? 150 : 110);
		});
});
