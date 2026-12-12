'use strict';
const assert = require('node:assert/strict');
const common = require('../common');

describe('FFA response moves and abilities', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function start(count, ability = 'No Ability', move = 'splash', opposingReserve = false) {
		const mon = a => ({ species: 'Mew', ability: a, moves: [move, 'sonicboom', 'protect', 'tackle'] });
		const teams = Array.from({ length: count }, (_, i) => i ? [mon('No Ability')] : [mon(ability), mon(ability)]);
		if (opposingReserve) teams[1].push(mon('No Ability'));
		battle = common.createBattle({ formatid: count === 2 ? 'gen9nofieldsinglesgame' : 'gen9freeforall' + count + 'pwatersurface' }, teams);
		battle.makeChoices(...teams.map(team => team.length === 1 ? 'team 1' : 'team 12'));
		battle.field.terrain = '';
		for (const side of battle.sides) for (const p of side.pokemon) p.hp = p.maxhp = p.baseMaxhp = 1000;
		return battle.sides.map(side => side.active[0]);
	}
	function attack(p, target, amount, changes = {}) {
		const before = target.hp;
		const move = Object.assign(battle.dex.getActiveMove('tackle'), {
			damage: amount, target: 'normal', accuracy: true, willCrit: false, secondaries: null,
		}, changes);
		battle.actions.useMove(move, p, { target });
		return before - target.hp;
	}
	for (const count of [3, 4]) {
		it(count + 'P: Noble Roar weakens only the latest other attacker, once', () => {
			const [user, primary, other, third] = start(count, 'No Ability', 'nobleroar');
			const roar = () => battle.actions.useMove('nobleroar', user, { target: primary });
			attack(primary, user, 12, { multihit: 2 });
			roar();
			assert.deepEqual([other.boosts.atk, other.boosts.spa], [0, 0]);
			if (third) attack(third, user, 13);
			attack(other, user, 14);
			other.storedStats.spa = other.storedStats.atk + 25;
			battle.field.setTerrain('dragonsdenterrain', user);
			roar();
			assert.deepEqual([primary.boosts.atk, primary.boosts.spa], [-3, -3]);
			assert.deepEqual([other.boosts.atk, other.boosts.spa], [0, -1]);
			if (third) assert.deepEqual([third.boosts.atk, third.boosts.spa], [0, 0]);
			other.setAbility('soundproof');
			roar();
			assert.equal(other.boosts.spa, -1);
		});
	}
	it('Feint doubles only on the attack that actually removes protection', () => {
		const [user, foe] = start(2, 'No Ability', 'feint');
		const powers = [];
		battle.onEvent('BasePower', battle.format, (power, source, target, move) => {
			if (move.id === 'feint') powers.push(power);
		});
		const feint = () => battle.actions.useMove('feint', user, { target: foe });
		feint();
		foe.addVolatile('protect');
		foe.side.addSideCondition('quickguard', foe);
		feint();
		feint();
		foe.side.addSideCondition('wideguard', foe);
		feint();
		assert.deepEqual(powers, [30, 60, 30, 60]);
	});
	it('Skitter Smack drops the higher current offense and respects secondary immunity', () => {
		const [user, foe] = start(2, 'No Ability', 'skittersmack');
		const skitter = () => battle.actions.useMove(Object.assign(battle.dex.getActiveMove('skittersmack'),
			{ accuracy: true }), user, { target: foe });
		foe.storedStats.atk = foe.storedStats.spa = 200;
		skitter();
		assert.deepEqual([foe.boosts.atk, foe.boosts.spa], [-1, 0]);
		skitter();
		assert.deepEqual([foe.boosts.atk, foe.boosts.spa], [-1, -1]);
		foe.setAbility('shielddust');
		skitter();
		assert.deepEqual([foe.boosts.atk, foe.boosts.spa], [-1, -1]);
	});
	it('Spite distinguishes direct damage, a substitute hit, and the Haunted cap', () => {
		const [user, foe] = start(2, 'No Ability', 'spite');
		const tackle = () => battle.actions.runMove('tackle', foe, foe.getLocOf(user));
		const slot = foe.moveSlots.find(m => m.id === 'tackle');
		const drain = () => {
			const before = slot.pp;
			battle.actions.useMove('spite', user, { target: foe });
			return before - slot.pp;
		};
		tackle();
		assert.equal(drain(), 6);
		user.addVolatile('substitute');
		tackle();
		assert.equal(drain(), 4);
		battle.field.setTerrain('hauntedterrain', user);
		assert.equal(drain(), 6);
		slot.pp = 2;
		assert.equal(drain(), 2);
	});
	for (const count of [3, 4]) {
		it(count + 'P: Comeuppance answers the strongest complete move', () => {
			const [p, a, b] = start(count, 'No Ability', 'comeuppance');
			attack(a, p, 30, { multihit: 2 });
			attack(b, p, 24);
			battle.actions.runMove('comeuppance', p, 0);
			assert.equal(a.hp, 910);
			assert.equal(b.hp, 1000);
		});
		it(count + 'P: Bide selects a foe and releases once for that foe’s actual damage', () => {
			const [p, a, b] = start(count, 'No Ability', 'bide');
			assert.equal(p.getMoves().find(m => m.id === 'bide').target, 'adjacentFoe');
			battle.makeChoices('move bide ' + p.getLocOf(b), ...battle.sides.slice(1).map(() => 'move protect'));
			assert.equal(p.volatiles.bide?.chosenFoe?.side.id, b.side.id);
			attack(a, p, 80);
			assert.equal(b.hp, 1000);
			attack(b, p, 40, { multihit: 2 });
			assert.equal(a.hp, 1000);
			assert.equal(b.hp, 880);
			assert(!p.volatiles.bide);
		});
		it(count + 'P: Focus Punch recovers 75 BP after two foes, or 150 with Focus Energy', () => {
			const [p, a, b] = start(count, 'No Ability', 'focuspunch');
			p.addVolatile('focuspunch');
			attack(a, p, 20);
			const f = battle.dex.moves.get('focuspunch');
			assert(f.beforeMoveCallback.call(battle, p, a, f));
			attack(b, p, 20);
			assert(!f.beforeMoveCallback.call(battle, p, a, f));
			for (const power of [75, 150]) {
				if (power === 150) p.addVolatile('focusenergy');
				const active = battle.dex.getActiveMove('focuspunch');
				f.onModifyMove.call(battle, active, p, a);
				assert.equal(active.basePower, power);
			}
		});
		it(count + 'P: Crafty Shield blocks one rolled secondary per opposing player', () => {
			const [p, a, b] = start(count);
			p.side.addSideCondition('craftyshield', p);
			const hit = (source, chance) => attack(source, p, 8, { secondaries: [{ chance, boosts: { def: -1 } }] });
			hit(a, 0); hit(a, 100); hit(b, 100);
			assert.equal(p.boosts.def, 0);
			hit(a, 100);
			assert.equal(p.boosts.def, -1);
		});
		it(count + 'P: the Stalwart composite covers the switch and shields against only the second attacker', () => {
			const [old, a, b] = start(count, 'Rampart Watch');
			old.hp = 500;
			battle.makeChoices('switch 2', ...battle.sides.slice(1).map(() => 'move protect'));
			const p = battle.p1.active[0];
			// Queue a fresh real manual switch followed by the two attacks in the same turn.
			p.hp = 500;
			battle.actions.switchIn(old, 0);
			assert(old.hasAbility('stalwart') && old.hasAbility('rearguard'));
			assert.equal(attack(a, old, 100, { multihit: 2 }), 170);
			const fx = { secondaries: [{ chance: 100, boosts: { def: -1 } }] };
			assert.equal(attack(b, old, 100, fx), 75);
			assert.equal(old.boosts.def, 0);
			attack(a, old, 10, fx);
			assert.equal(old.boosts.def, -1);
		});
		it(count + 'P: the Moxie composite weakens only the attacker struck, once per entry', () => {
			const [p, a, b] = start(count, 'Gang Leader');
			assert(p.hasAbility('moxie') && p.hasAbility('turnabout'));
			attack(a, p, 10); attack(b, p, 10);
			b.boosts.spa = 2;
			attack(p, b, 15);
			assert.equal(b.boosts.spa, 1);
			assert.equal(a.boosts.atk, 0);
			attack(p, b, 15);
			assert.equal(b.boosts.spa, 1);
		});
	}
	it('singles: Turnabout spends its use only when a damaging reply bypasses a screen', () => {
		const [p, foe] = start(2, 'Turnabout');
		attack(foe, p, 10);
		battle.randomizer = n => n;
		const strike = () => attack(p, foe, undefined, { basePower: 80 });
		const full = strike();
		assert(!p.volatiles.turnaboutused);
		foe.side.addSideCondition('reflect', foe);
		assert.equal(strike(), full);
		assert(p.volatiles.turnaboutused);
		assert(strike() < full);
	});
	it('keeps Gang Leader’s Moxie knockout and Rampart Watch’s substitute bypass', () => {
		const [p, foe] = start(2, 'Rampart Watch', 'splash', true);
		foe.addVolatile('substitute');
		assert.equal(attack(p, foe, 25), 25);
		assert(foe.volatiles.substitute);
		foe.removeVolatile('substitute');
		p.setAbility('gangleader');
		foe.hp = 1;
		attack(p, foe, 25);
		battle.faintMessages();
		assert.equal(p.boosts.atk, 1);
	});
	it('Bide waits for its chosen foe and never stores damage from the other two players', () => {
		const [p, a, b, c] = start(4, 'No Ability', 'bide');
		battle.makeChoices('move bide ' + p.getLocOf(c), 'move protect', 'move protect', 'move protect');
		attack(a, p, 100); attack(b, p, 100);
		assert(p.volatiles.bide);
		attack(c, p, 25);
		assert.equal(c.hp, 970);
		assert(!p.volatiles.bide);
	});
	it('Crafty Shield in singles spends only one rolled secondary and preserves attacker boosts', () => {
		const [p, a] = start(2);
		p.side.addSideCondition('craftyshield', p);
		const fx = { secondaries: [{ chance: 100, boosts: { def: -1 }, self: { boosts: { spa: 1 } } }] };
		attack(a, p, 20, fx);
		assert.equal(a.boosts.spa, 1);
		assert.equal(p.boosts.def, 0);
		attack(a, p, 20, fx);
		assert.equal(p.boosts.def, -1);
	});
});
