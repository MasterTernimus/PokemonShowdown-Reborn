'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
const ids = ['outrage', 'thrash', 'petaldance', 'ragingfury'];
function setup(ability = 'No Ability', species = 'Mew') {
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[{ species, ability, moves: ['outrage', 'thrash', 'petaldance', 'ragingfury', 'splash'] }],
		[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
	]);
	battle.makeChoices('team 1', 'team 1');
	const p = battle.p1.active[0],
		q = battle.p2.active[0];
	p.formeChange(species, null, true);
	p.setAbility(ability);
	battle.field.terrain = '';
	battle.randomChance = (n, d) => n / d === 0.3;
	const random = battle.random.bind(battle);
	battle.random = (m, n) => (m === 100 && n === undefined ? 0 : random(m, n));
	for (const x of [p, q]) x.hp = x.maxhp = x.baseMaxhp = 16000;
	return [p, q];
}
function hit(p, q, id) {
	const m = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false });
	battle.actions.useMove(m, p, { target: q });
	return m;
}
describe('Approved rampage secondaries and Raging Storm', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const id of ids)
		it(id + ' has 140 BP with exactly the approved 30% secondary', () => {
			const m = Dex.moves.get(id);
			assert.equal(m.basePower, 140);
			assert.equal(m.secondaries.length, 1);
			assert.equal(m.secondaries[0].chance, 30);
			assert.equal(m.self.volatileStatus, 'lockedmove');
		});
	for (const id of ids)
		for (const roll of [29, 30])
			it(id + ' 30% boundary ' + roll, () => {
				const [p, q] = setup();
				const random = battle.random.bind(battle);
				battle.random = (m, n) => (m === 100 && n === undefined ? roll : random(m, n));
				hit(p, q, id);
				assert.equal(
					id === 'ragingfury' ?
						q.status === 'brn' :
						q.boosts[id === 'petaldance' ? 'spd' : 'def'] === -1,
					roll < 30
				);
			});
	for (const id of ids)
		it(id + ' applies its target secondary without Sheer Force', () => {
			const [p, q] = setup();
			hit(p, q, id);
			assert(p.volatiles.lockedmove);
			if (id === 'ragingfury') assert.equal(q.status, 'brn');
			else assert.equal(q.boosts[id === 'petaldance' ? 'spd' : 'def'], -1);
		});
	for (const id of ids)
		for (const [ability, species] of [
			['Sheer Force', 'Mew'],
			['Unbridled Wrath', 'Gyarados'],
			['Caldera Core', 'Camerupt-Mega'],
			['Sheer Force', 'Camerupt-Mega'],
		])
			it(id + ' Sheer Force once via ' + species + '/' + ability, () => {
				const [p, q] = setup(ability, species);
				const m = Dex.getActiveMove(id);
				battle.runEvent('ModifyMove', p, q, m, m);
				assert(!m.secondaries);
				assert.equal(m.self.volatileStatus, 'lockedmove');
				assert.equal(battle.runEvent('BasePower', p, q, m, 140), 182);
				hit(p, q, id);
				assert(p.volatiles.lockedmove);
				assert.equal(q.status, '');
				assert.equal(q.boosts.def, 0);
				assert.equal(q.boosts.spd, 0);
				p.volatiles.lockedmove.trueDuration = 1;
				p.removeVolatile('lockedmove');
				assert(p.volatiles.confusion);
			});
	for (const id of ids)
		for (const species of ['Haxorus', 'Camerupt-Mega'])
			it(id + ' Raging Storm lasts one turn on ' + species, () => {
				const [p, q] = setup('Raging Storm', species);
				hit(p, q, id);
				assert(!p.volatiles.lockedmove);
				assert(!p.volatiles.confusion);
				assert.equal(p.getLockedMove(), null);
				hit(p, q, 'splash');
				assert(!p.volatiles.confusion);
			});
	it('does not cure existing confusion or grant general confusion immunity', () => {
		const [p, q] = setup('Raging Storm');
		p.addVolatile('confusion', q);
		assert(p.volatiles.confusion);
		const m = Dex.getActiveMove('outrage');
		battle.runEvent('ModifyMove', p, q, m, m);
		assert(p.volatiles.confusion);
		assert(!m.self);
	});
	it('gaining Raging Storm ends a prior lock, while losing it restores ordinary locking', () => {
		const [p, q] = setup();
		hit(p, q, 'outrage');
		assert(p.volatiles.lockedmove);
		p.setAbility('Raging Storm', null, null, true);
		hit(p, q, 'outrage');
		assert(!p.volatiles.lockedmove);
		assert(!p.volatiles.confusion);
		p.setAbility('No Ability', null, null, true);
		hit(p, q, 'outrage');
		assert(p.volatiles.lockedmove);
	});
	for (const field of ['dragonsdenterrain', 'burningterrain', 'volcanicterrain'])
		for (const ability of ['No Ability', 'Sheer Force', 'Raging Storm'])
			it('Raging Fury preserves ' + field + ' exception with ' + ability, () => {
				const [p, q] = setup(ability);
				battle.field.terrain = field;
				hit(p, q, 'ragingfury');
				assert(!p.volatiles.lockedmove);
				assert.equal(p.getMoveRequestData().moves.length, p.moveSlots.length);
				assert(!p.volatiles.confusion);
				if (field === 'volcanicterrain') assert.equal(p.boosts.atk, 1);
			});
	for (const field of ['dragonsdenterrain', 'burningterrain', 'volcanicterrain']) {
		it('ends a Raging Fury lock immediately when ' + field + ' begins', () => {
			const [p, q] = setup();
			hit(p, q, 'ragingfury');
			p.volatiles.lockedmove.trueDuration = 1;
			battle.field.startTerrain(field);
			assert(!p.getLockedMove());
			assert(!p.volatiles.confusion);
			battle.field.startTerrain('caveterrain');
			hit(p, q, 'ragingfury');
			assert.equal(p.getLockedMove(), 'ragingfury');
		});
	}
	it('preserves unrelated confusion and other rampage locks when Dragon’s Den begins', () => {
		const [p, q] = setup();
		hit(p, q, 'outrage');
		p.addVolatile('confusion', q);
		battle.field.startTerrain('dragonsdenterrain');
		assert.equal(p.getLockedMove(), 'outrage');
		assert(p.volatiles.confusion);
	});
	it('does not retain other Sheer Force self effects', () => {
		const [p, q] = setup('Sheer Force');
		const m = Object.assign(Dex.getActiveMove('flamecharge'), {
			self: { boosts: { atk: 1 } },
			secondaries: [{ chance: 30, status: 'brn' }],
		});
		battle.runEvent('ModifyMove', p, q, m, m);
		assert(!m.self);
	});
	it('ordinary Gyarados has only the approved selected slot and passive changes', () => {
		assert.deepEqual(Dex.species.get('gyarados').abilities, {
			0: 'Unbridled Wrath',
			1: 'Intimidate',
			H: 'Moxie',
		});
		assert.deepEqual(Dex.species.get('gyarados').passives, ['tempestfury']);
		const [p, q] = setup('Unbridled Wrath', 'Gyarados');
		assert(!p.addVolatile('flinch', q));
		p.boosts.atk = 0;
		battle.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
	});
});

describe('Rampage 140 power and conversion metadata', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('covers learned rampage moves and their Mega signatures using the shared lock', () =>
		assert.deepEqual(
			Dex.moves
				.all()
				.filter(m => !m.isZ && !m.isMax && m.self?.volatileStatus === 'lockedmove')
				.map(m => m.id)
				.sort(),
			[...ids, 'blazingfury', 'riptiderampage'].sort()
		));
	for (const id of ids)
		it(id + ' derives 200 Z power and retains 140 Max power', () => {
			const [p] = setup();
			const m = Dex.moves.get(id);
			assert.equal(m.basePower, 140);
			assert.equal(m.zMove.basePower, 200);
			assert.equal(m.maxMove.basePower, 140);
			assert.equal(battle.actions.getZMoveBasePower(m), 200);
			assert.match(m.shortDesc, /30%/);
			assert.match(m.shortDesc, /2-3 turns.*confuses/);
			assert.match(m.desc, /Raging Storm/);
			assert.match(m.desc, /Sheer Force/);
		});
	for (const id of ids)
		it(id + ' ends an ordinary two-turn lock with confusion', () => {
			const [p, q] = setup();
			battle.randomChance = (n, d) => n >= d;
			const random = battle.random.bind(battle);
			battle.random = (a, b) => (a === 2 && b === 4 ? 2 : random(a, b));
			battle.makeChoices('move ' + id, 'move splash');
			assert(p.volatiles.lockedmove, battle.log.join('\n'));
			battle.makeChoices('move ' + id, 'move splash');
			assert(!p.volatiles.lockedmove);
			assert(p.volatiles.confusion);
		});
	for (const id of ['outrage', 'thrash', 'petaldance'])
		it(id + ' retains Superheated early ending without confusion', () => {
			const [p, q] = setup();
			battle.field.terrain = 'superheatedterrain';
			battle.randomChance = (n, d) => n >= d;
			battle.actions.runMove(id, p, p.getLocOf(q));
			assert(!p.volatiles.lockedmove);
			assert(!p.volatiles.confusion);
		});
});
