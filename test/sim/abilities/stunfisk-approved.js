'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let b;
function setup(ability = 'Mudflat Dynamo', species = 'Stunfisk') {
	const m = (species = 'Mew', ability = 'No Ability') => ({
		species,
		ability,
		moves: ['splash', 'thunderbolt', 'thunderwave', 'protect'],
	});
	b = common.createBattle({ gameType: 'doubles' }, [
		[m(species, ability), m(), m()],
		[m(), m()],
	]);
	b.field.terrain = '';
	for (const p of b.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 2000;
	return [b.p1.active[0], b.p1.active[1], b.p2.active[0]];
}
function hit(p, t, id = 'tackle', extra = {}) {
	b.actions.useMove(
		Object.assign(
			Dex.getActiveMove(id),
			{ accuracy: true, willCrit: false, damage: 30, secondaries: null },
			extra
		),
		p,
		{ target: t }
	);
}
describe('Both approved 540 BST Stunfisk kits', () => {
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	it('has exact stats, selected slots and unchanged passives/Adaptive Cycle', () => {
		for (const [id, stats, passive, abilities] of [
			[
				'stunfisk',
				[109, 66, 105, 115, 113, 32],
				'damp',
				{ 0: 'Adaptive Cycle', 1: 'Mudflat Dynamo', H: 'Earth Eater' },
			],
			[
				'stunfiskgalar',
				[109, 115, 113, 66, 105, 32],
				'suctioncups',
				{ 0: 'Iron Clamp', 1: 'Baited Counter', H: 'Adaptive Cycle' },
			],
		]) {
			const p = Dex.species.get(id);
			assert.deepEqual(Object.values(p.baseStats), stats);
			assert.equal(p.bst, 540);
			assert.deepEqual(p.passives, [passive]);
			assert.deepEqual(p.abilities, abilities);
		}
	});
	for (const status of ['', 'par', 'brn', 'psn', 'tox', 'slp', 'frz'])
		it('Livewire Trap uses major status ' + status, () => {
			const [p, a, q] = setup('Livewire Trap');
			q.status = status;
			assert.equal(
				b.runEvent('BasePower', p, q, Dex.getActiveMove('thunderbolt'), 100),
				status ? 130 : 100
			);
			assert.equal(b.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 100);
		});
	it('Livewire Trap preserves local Static field chance', () => {
		const [p, a, q] = setup('Livewire Trap');
		const rolls = [];
		b.randomChance = (n, d) => {
			rolls.push([n, d]);
			return false;
		};
		hit(q, p);
		b.field.terrain = 'electricterrain';
		hit(q, p);
		assert.deepEqual(
			rolls.filter(x => x[1] === 10),
			[
				[3, 10],
				[6, 10],
			]
		);
	});
	it('Dynamo stores once after the whole opposing move, boosts each Electric hit and spends once', () => {
		const [p, a, q] = setup();
		const during = [];
		hit(q, p, 'doublehit', {
			multihit: 3,
			onAfterHit() {
				during.push(!!p.m.mudflatCharge);
			},
		});
		assert.deepEqual(during, [false, false, false]);
		assert(p.m.mudflatCharge);
		hit(q, p);
		assert.equal(p.m.mudflatCharge, true);
		const vals = [];
		hit(p, q, 'thunderbolt', {
			damage: undefined,
			multihit: 3,
			onAfterHit(target, source, move) {
				vals.push(move.mudflatDynamo);
			},
		});
		assert.deepEqual(vals, [true, true, true]);
		assert(!p.m.mudflatCharge);
		assert.equal(
			b.runEvent(
				'BasePower',
				p,
				q,
				Object.assign(Dex.getActiveMove('thunderbolt'), { mudflatDynamo: true }),
				100
			),
			150
		);
	});
	for (const kind of ['miss', 'protect', 'immune'])
		it('Dynamo spends on attempted ' + kind, () => {
			const [p, a, q] = setup();
			hit(q, p);
			if (kind === 'protect') q.addVolatile('protect');
			if (kind === 'immune') q.setType('Ground');
			hit(p, q, 'thunderbolt', kind === 'miss' ? { accuracy: 0 } : {});
			assert(!p.m.mudflatCharge);
		});
	it('Electric status and non-Electric attacks preserve Dynamo charge; actual converted type spends it', () => {
		const [p, a, q] = setup();
		hit(q, p);
		hit(p, q, 'thunderwave');
		assert(p.m.mudflatCharge);
		hit(p, q);
		assert(p.m.mudflatCharge);
		hit(p, q, 'tackle', { type: 'Electric' });
		assert(!p.m.mudflatCharge);
	});
	for (const kind of ['ally', 'substitute', 'residual', 'suppressed'])
		it('Dynamo excludes ' + kind, () => {
			const [p, a, q] = setup();
			if (kind === 'substitute') p.addVolatile('substitute');
			if (kind === 'suppressed') p.addVolatile('gastroacid');
			if (kind === 'residual') b.damage(20, p, q, Dex.conditions.get('psn'));
			else hit(kind === 'ally' ? a : q, p);
			assert(!p.m.mudflatCharge);
		});
	it('switching clears Dynamo charge but ability restart does not grant a free charge', () => {
		const [p, a, q] = setup();
		hit(q, p);
		assert(p.m.mudflatCharge);
		b.makeChoices('switch 3, move splash', 'move splash, move splash');
		b.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert(!p.m.mudflatCharge);
		p.setAbility('No Ability');
		p.setAbility('Mudflat Dynamo');
		assert(!p.m.mudflatCharge);
	});
	for (const ability of ['Mudflat Dynamo', 'Iron Clamp'])
		it(ability + ' retains full Battle Armor damage and field hooks', () => {
			const [p, a, q] = setup(ability, ability === 'Iron Clamp' ? 'Stunfisk-Galar' : 'Stunfisk');
			assert.equal(b.runEvent('CriticalHit', p, q, Dex.getActiveMove('tackle')), false);
			assert.equal(b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 80);
			b.field.terrain = 'fairytaleterrain';
			b.singleEvent('Start', p.getAbility(), p.abilityState, p);
			assert.equal(p.boosts.def, 1);
		});
	it('Iron Clamp lowers opposing contact Speed once after multihit and respects Clear Body', () => {
		const [p, a, q] = setup('Iron Clamp', 'Stunfisk-Galar');
		hit(q, p, 'doublehit', { multihit: 3 });
		assert.equal(q.boosts.spe, -1);
		q.setAbility('Clear Body');
		hit(q, p);
		assert.equal(q.boosts.spe, -1);
		hit(a, p);
		assert.equal(a.boosts.spe, 0);
	});
	it('Baited Counter boosts only actual physical attacks after opposing HP damage in current turn', () => {
		const [p, a, q] = setup('Baited Counter', 'Stunfisk-Galar');
		const power = category =>
			b.runEvent('BasePower', p, q, Object.assign(Dex.getActiveMove('tackle'), { category }), 100);
		assert.equal(power('Physical'), 100);
		hit(q, p, 'waterpulse');
		assert.equal(power('Physical'), 130);
		assert.equal(power('Special'), 100);
		b.turn++;
		assert.equal(power('Physical'), 100);
		assert(p.hasAbility('filter'));
	});
	for (const kind of ['ally', 'substitute', 'residual', 'suppressed'])
		it('Baited Counter excludes ' + kind, () => {
			const [p, a, q] = setup('Baited Counter', 'Stunfisk-Galar');
			if (kind === 'substitute') p.addVolatile('substitute');
			if (kind === 'suppressed') p.addVolatile('gastroacid');
			if (kind === 'residual') b.damage(20, p, q, Dex.conditions.get('psn'));
			else hit(kind === 'ally' ? a : q, p);
			assert.equal(b.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 100);
		});
});

describe('Wetland signature moves', () => {
	afterEach(() => { b?.destroy(); b = null; });
	for (const [species, ability, other, base, name, power, type, coverage] of [
		['Stunfisk', 'Mudflat Dynamo', 'Earth Eater', 'electroweb', 'Bog Surge', 75, 'Electric', ['voltswitch', 'paraboliccharge', 'spikes']],
		['Stunfisk-Galar', 'Iron Clamp', 'Baited Counter', 'snaptrap', 'Steel Maw', 85, 'Steel', ['ironhead', 'bodypress', 'spikes', 'jawlock']],
		['Carnivine', 'Apex Flytrap', 'Regenerator', 'snaptrap', 'Pitcher Trap', 85, 'Grass', ['hornleech', 'spikyshield', 'psychicfangs', 'jawlock']],
	]) {
		it(species + ' learns coverage and upgrades only with ' + ability, () => {
			const mon = Dex.species.get(species);
			assert.equal(mon.bst, 540);
			const pool = Dex.species.getLearnsetData(mon.id).learnset;
			for (const move of [base, ...coverage]) assert(pool[move], move);
			const [p, ally, q] = setup(ability, species);
			const alt = Dex.getActiveMove(base);
			p.setAbility(other);
			alt.onModifyMove.call(b, alt, p, q);
			assert.equal(alt.name, Dex.moves.get(base).name);
			p.setAbility(ability);
			for (const flag of ['isZ', 'isMax']) {
				const special = Dex.getActiveMove(base);
				special[flag] = true;
				special.onModifyMove.call(b, special, p, q);
				assert.equal(special.name, Dex.moves.get(base).name);
			}
			const move = Dex.getActiveMove(base);
			move.onModifyMove.call(b, move, p, q);
			assert.deepEqual([move.id, move.name, move.basePower, move.type], [base, name, power, type]);
			assert.equal(Dex.moves.get(name).pp, Dex.moves.get(base).pp);
			assert(!pool[Dex.moves.get(name).id]);
		});
		it(name + ' resolves in battle with normal PP and targeting', () => {
			const doubles = base === 'electroweb';
			const foe = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
			const user = { species, ability, moves: [base] };
			b = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
				doubles ? [user, foe] : [user], doubles ? [foe, foe] : [foe],
			]);
			b.field.terrain = '';
			const [p, ally] = b.p1.active;
			const [q, r] = b.p2.active;
			const pp = p.moveSlots[0].pp;
			p.hp = 100;
			if (doubles) hit(q, p);
			const before = p.hp;
			b.makeChoices(...(doubles ? ['move 1, move 1', 'move 1, move 1'] : ['move 1', 'move 1']));
			assert.equal(p.moveSlots[0].pp, pp - 1);
			assert(b.log.some(line => line.includes('|' + name + '|')), b.log.join('\n'));
			if (doubles) {
				assert(!p.m.mudflatCharge);
				assert.deepEqual([q.boosts.spe, r.boosts.spe, ally.boosts.spe], [-1, -1, 0]);
				assert.equal(ally.hp, ally.maxhp);
			} else {
				assert(q.volatiles.partiallytrapped);
				if (type === 'Grass') assert(p.hp > before);
				else assert.equal(p.hp, before);
			}
		});
	}
});
