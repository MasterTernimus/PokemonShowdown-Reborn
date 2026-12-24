'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
let battle;
function setup(species = 'Mew', ability = 'Predator', targetAbility = 'Ultra Instinct', doubles = false) {
	const mon = (species = 'Mew', ability = 'No Ability') => ({ species, ability, moves: ['splash', 'tackle', 'roar', 'uturn'] });
	battle = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [[mon(species, ability), mon(), mon()], [mon('Mew', targetAbility), mon(), mon()]]);
	battle.makeChoices('team 123', 'team 123');
	const p = battle.p1.active[0], q = battle.p2.active[0];
	if (p.species.id !== Dex.species.get(species).id) p.formeChange(species, null, true);
	battle.field.terrain = '';
	for (const side of battle.sides) for (const m of side.pokemon) m.hp = m.maxhp = m.baseMaxhp = 1200;
	q.newlySwitched = false;
	battle.randomizer = n => n;
	return [p, q];
}
function damage(p, q, id = 'tackle') {
	const move = Object.assign(Dex.getActiveMove(id), { willCrit: false });
	battle.setActiveMove(move, p, q);
	const result = battle.actions.getDamage(p, q, move);
	battle.clearActiveMove();
	return result;
}
describe('Final approved Predator Aura Precision and Entrenched designs', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('changes only Lucario Z selected ability and Haxorus passive in the roster', () => {
		for (const old of require('./final-three-mega-before.json')) {
			const now = Dex.species.get(old.id);
			assert.deepEqual(now.abilities, require('./passive-approval-overlays').abilities(old.id, { ...old.abilities }), old.id);
			assert.deepEqual(now.passives, require('./passive-approval-overlays').current(old.id, old.passives), old.id);
		}
	});
	for (const ability of ['Ultra Ego', 'Ultra Instinct']) it('preserves defensive boosts against ' + ability, () => {
		const [p, q] = setup('Staraptor-Mega', 'Predator', ability);
		for (const [stat, move] of [['def', 'tackle'], ['spd', 'swift']]) {
			const base = damage(p, q, move);
			q.boosts[stat] = 4;
			assert(damage(p, q, move) < base);
			q.boosts[stat] = -2;
			assert(damage(p, q, move) > base);
			q.boosts[stat] = 0;
		}
	});
	for (const field of ['', 'mountainterrain', 'snowymountainterrain', 'rockyterrain', 'fairytaleterrain', 'dragonsdenterrain', 'bigtopterrain']) {
		for (const ability of ['No Ability', 'Neutralization', 'Royal Decree', 'Empress', 'Ultra Ego', 'Ultra Instinct']) {
			it(`keeps Predator at normal power against ${ability} on ${field || 'no field'}`, () => {
				const [p, q] = setup('Mew', 'Predator', ability);
				battle.field.terrain = field;
				q.newlySwitched = true;
				assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 100);
			});
		}
		it(`keeps Predator at normal power regardless of turn order on ${field || 'no field'}`, () => {
			const [p, q] = setup('Mew', 'Predator', 'No Ability');
			battle.field.terrain = field;
			battle.queue.willMove = () => null;
			assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 100);
			battle.queue.willMove = target => target === q ? { pokemon: q } : null;
			assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 100);
		});
	}
	function fly(p, q, move = 'gust') {
		battle.actions.useMove(Object.assign(Dex.getActiveMove(move), { accuracy: true, willCrit: false }), p, { target: q });
		battle.clearActiveMove();
	}
	it('traps only through the following turn and rearms on a fresh entry', () => {
		const [p, q] = setup('Staraptor-Mega', 'Predator', 'No Ability');
		fly(p, q, 'tackle');
		assert(!q.volatiles.raptorsgrip);
		q.addVolatile('protect');
		fly(p, q);
		assert(!q.volatiles.raptorsgrip);
		q.removeVolatile('protect');
		fly(p, q);
		assert(q.volatiles.raptorsgrip);
		battle.makeChoices('move splash', 'move splash');
		assert(q.trapped);
		assert(battle.p2.activeRequest.active[0].trapped);
		fly(p, q);
		battle.makeChoices('move splash', 'move splash');
		assert(!q.trapped && !q.volatiles.raptorsgrip);
		fly(p, q);
		assert(!q.volatiles.raptorsgrip);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		fly(p, q);
		assert(q.volatiles.raptorsgrip);
	});
	it('traps just one foe from a spread Flying attack', () => {
		const [p, q] = setup('Staraptor-Mega', 'Predator', 'No Ability', true);
		fly(p, q, 'aircutter');
		assert(battle.p2.active.every(foe => foe.hp < 1200));
		assert.equal(battle.p2.active.filter(foe => foe.volatiles.raptorsgrip).length, 1);
	});
	for (const escape of ['Ghost', 'Shed Shell']) {
		it(`respects ${escape} and spends the first hit`, () => {
			const [p, q] = setup('Staraptor-Mega', 'Predator', 'No Ability');
			if (escape === 'Ghost') q.setType('Ghost');
			else q.setItem('shedshell');
			fly(p, q);
			assert(!q.volatiles.raptorsgrip);
			q.setType('Normal');
			q.setItem('');
			fly(p, q);
			assert(!q.volatiles.raptorsgrip);
		});
	}
	it('keeps per-target results separate for a shared spread move', () => {
		const [p, q] = setup('Mew', 'Predator', 'Ultra Instinct', true), other = battle.p2.active[1];
		other.newlySwitched = false;
		q.newlySwitched = true;
		const move = Dex.getActiveMove('earthquake');
		assert.equal(battle.runEvent('BasePower', p, q, move, 100), 100);
		assert.equal(battle.runEvent('BasePower', p, other, move, 100), 100);
		assert(!move.ignoreAbility && !move.ignoreDefensive && !move.ignorePositiveDefensive);
	});
	it('retains Protect, Substitute, screens and type immunities against Ultra targets', () => {
		const [p, q] = setup();
		const hit = () => {
			battle.actions.useMove(Object.assign(Dex.getActiveMove('tackle'), { accuracy: true, willCrit: false }), p, { target: q });
			battle.clearActiveMove();
		};
		q.addVolatile('protect');
		hit();
		assert.equal(q.hp, 1200);
		q.removeVolatile('protect');
		q.addVolatile('substitute');
		hit();
		assert.equal(q.hp, 1200);
		q.removeVolatile('substitute');
		q.setType('Ghost');
		hit();
		assert.equal(q.hp, 1200);
		q.setType('Normal');
		const base = damage(p, q);
		q.side.addSideCondition('reflect', q);
		assert(damage(p, q) < base * 0.7);
	});
	it('keeps Ultra Ego post-hit stat reactions without healing', () => {
		const [p, q] = setup('Mew', 'Predator', 'Ultra Ego');
		q.hp = 800;
		battle.actions.useMove(Object.assign(Dex.getActiveMove('tackle'), { damage: 120, accuracy: true }), p, { target: q });
		assert.equal(q.hp, 680);
		assert.equal(q.boosts.atk, 1);
		battle.fieldEvent('Residual');
		assert.equal(q.hp, 680);
		assert.equal(q.boosts.atk, 1);
		assert.equal(q.boosts.spa, 1);
	});
	it('Aura Precision combines Ultra Instinct, Shield Dust and Minds Eye with a separate Aura Guard passive', () => {
		const [p, q] = setup('Lucario-Mega-Z', 'Aura Precision', 'No Ability');
		assert.deepEqual(p.getPassives(), ['auraguard']);
		for (const part of ['ultrainstinct', 'shielddust', 'mindseye']) assert(p.hasAbility(part));
		assert(!p.hasAbility('technician'));
		assert(!p.hasAbility('dualwield'));
		assert(p.hasAbility('innerfocus'));
		assert(!p.addVolatile('flinch', q));
		const move = Dex.getActiveMove('aurasphere');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert(!move.multihit);
		for (const [field, bp, expected] of [['', 60, 60], ['', 61, 61], ['factoryterrain', 80, 80], ['factoryterrain', 81, 81]]) {
			battle.field.terrain = field;
			assert.equal(battle.runEvent('BasePower', p, q, move, bp), expected);
		}
		battle.field.terrain = '';
		const secondary = [{ chance: 100, status: 'par' }, { chance: 100, self: { boosts: { atk: 1 } } }];
		assert.deepEqual(battle.runEvent('ModifySecondaries', p, q, move, secondary), [secondary[1]]);
		p.addVolatile('gastroacid');
		assert.equal(battle.runEvent('BasePower', p, q, move, 60), 60);
		assert.deepEqual(battle.runEvent('ModifySecondaries', p, q, move, secondary), secondary);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 50);
	});
	it('copied Aura Precision works on a nonrecipient without granting Aura Guard', () => {
		const [p, q] = setup('Mew', 'Aura Precision', 'No Ability');
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 40), 40);
		p.addVolatile('gastroacid');
		assert.deepEqual(p.getPassives(), ['synchronize']);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 100);
	});
	it('Haxorus retains Hegemon\'s Will and Twin Crests without the old Entrenched phazing immunity', () => {
		const [p, q] = setup('Haxorus-Mega', "Hegemon's Will", 'No Ability');
		assert.deepEqual(p.getPassives(), ['twincrests']);
		assert(p.hasAbility('moldbreaker') && p.hasAbility('ragingstorm') && p.hasAbility('unnerve') && p.hasAbility('supremeoverlord'));
		assert(!p.hasAbility('battlearmor'));
		assert.equal(battle.runEvent('DragOut', p, q, Dex.moves.get('roar')), true);
		assert.equal(battle.runEvent('DragOut', p, q, Dex.items.get('redcard')), true);
		assert.notEqual(battle.runEvent('DragOut', p, p, Dex.moves.get('roar')), null);
		p.setAbility('No Ability');
		p.addVolatile('gastroacid');
		assert.equal(battle.runEvent('DragOut', p, q, Dex.moves.get('roar')), true);
		battle.makeChoices('switch 2', 'move splash');
		assert.notEqual(battle.p1.active[0], p);
	});
});
describe('Final design calculator and voluntary pivot checks', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('Haxorus can pivot voluntarily with U-turn', () => {
		const [p] = setup('Haxorus-Mega', "Hegemon's Will", 'No Ability');
		battle.makeChoices('move uturn', 'move splash');
		assert.equal(battle.requestState, 'switch');
		battle.makeChoices('switch 2');
		assert.notEqual(battle.p1.active[0], p);
	});
	it('calculator respects positive and negative defenses against Predator', () => {
		const { calculateScenario } = require('../../../dist/sim/custom-calculator');
		const input = { format: 'gen9nofieldsinglesgame', move: 'Wing Attack', samples: 8, seed: 123,
			actors: [{ species: 'Staraptor-Mega', ability: 'Predator' }, { species: 'Mew', ability: 'Ultra Instinct', boosts: { def: 0 } },
				{ species: 'Mew', ability: 'No Ability' }, { species: 'Mew', ability: 'No Ability' }] };
		const base = calculateScenario(input).results[1];
		input.actors[1].boosts.def = 6;
		const positive = calculateScenario(input).results[1];
		assert(positive.min < base.min);
		assert(positive.max < base.max);
		input.actors[1].boosts.def = -2;
		assert(calculateScenario(input).results[1].max > base.max);
	});
});
