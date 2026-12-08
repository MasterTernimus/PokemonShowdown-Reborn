'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Storm Bell, Lunar Orbit and Iron Pressure', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function setup(species, item) {
		const mew = { species: 'Mew', ability: 'No Ability', moves: ['swordsdance'] };
		battle = common.createBattle({ gameType: 'doubles' }, [
			[{ species, item, moves: ['swordsdance'] }, mew, mew], [mew, mew, mew],
		]);
		const user = battle.p1.active[0];
		assert(battle.actions.runMegaEvo(user));
		for (const side of battle.sides) for (const mon of side.pokemon) mon.hp = mon.maxhp = mon.baseMaxhp = 16000;
		return [user, battle.p2.active[0], battle.p1.active[1]];
	}
	function hit(source, target, id, extra) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondary: null, secondaries: null }, extra);
		battle.actions.useMove(move, source, { target });
		battle.clearActiveMove();
	}
	function switchBack() {
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
	}
	it('primes the bell once per entry and only spends it after opposing HP damage', () => {
		const [p, foe] = setup('Bronzong', 'Bronzongite');
		hit(foe, p, 'tackle');
		assert(!p.volatiles.bellprimed);
		hit(foe, p, 'flamethrower');
		assert(p.volatiles.bellprimed);
		foe.addVolatile('protect');
		hit(p, foe, 'psychic');
		assert(p.volatiles.bellprimed);
		foe.removeVolatile('protect');
		hit(p, foe, 'ironhead');
		assert.equal(foe.boosts.spa, -1);
		hit(foe, p, 'flamethrower');
		assert(!p.volatiles.bellprimed);
		switchBack();
		hit(foe, p, 'flamethrower');
		assert(p.volatiles.bellprimed);
	});
	it('shares one extra Meteor Beam between Clefable and its ally after their ordinary skips', () => {
		const [p, foe, ally] = setup('Clefable', 'Clefablite');
		battle.field.removePseudoWeather('gravity');
		hit(p, foe, 'moonblast');
		assert(!p.volatiles.orbitbeam);
		battle.field.addPseudoWeather('gravity', p);
		hit(p, foe, 'moonblast');
		assert(p.volatiles.orbitbeam);
		for (const user of [p, ally]) {
			hit(user, foe, 'meteorbeam');
			assert(!user.volatiles.twoturnmove);
			assert(p.volatiles.orbitbeam);
		}
		hit(ally, foe, 'meteorbeam');
		assert(!ally.volatiles.twoturnmove && !p.volatiles.orbitbeam);
		hit(p, foe, 'moonblast');
		assert(!p.volatiles.orbitbeam);
		hit(p, foe, 'meteorbeam');
		assert(p.volatiles.twoturnmove);
	});
	it('banks one charge per move, heals once, anchors, then spends both with Anchor Slam', () => {
		const [p, foe] = setup('Steelix', 'Steelixite');
		p.hp = 8000;
		hit(foe, p, 'doubleslap', { multihit: 3, damage: 20 });
		assert.equal(p.hp, 8940);
		assert(p.volatiles.ironpressure && !p.volatiles.ironpressureready);
		assert(!battle.actions.dragIn(p.side, p.position));
		switchBack();
		assert(p.volatiles.ironpressure);
		hit(foe, p, 'tackle');
		assert(p.volatiles.ironpressureready);
		const hp = p.hp;
		foe.addVolatile('protect');
		hit(p, foe, 'irontail');
		assert.equal(p.hp, hp);
		foe.removeVolatile('protect');
		hit(p, foe, 'irontail');
		assert.equal(p.hp - hp, 2000);
		assert(!p.volatiles.ironpressureready && !p.volatiles.ironpressure);
	});
	it('preserves ready Iron Pressure on the bench and never cashes out against a Substitute', () => {
		const [p, foe] = setup('Steelix', 'Steelixite');
		p.hp = 8000;
		hit(foe, p, 'flamethrower');
		const afterCharge = p.hp;
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		assert.equal(p.getSwitchRequestData().bankedPressure, 2);
		assert(!p.getSwitchRequestData(true).bankedPressure);
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		assert(p.volatiles.ironpressureready);
		assert.equal(p.hp, afterCharge + 1000); // One normal Iron Will residual after returning.
		foe.addVolatile('substitute');
		const before = p.hp;
		hit(p, foe, 'ironhead');
		assert.equal(p.hp, before);
		assert(p.volatiles.ironpressureready);
	});
	it('clears the shared beam on switch and earns it again on a later entry', () => {
		const [p, foe] = setup('Clefable', 'Clefablite');
		hit(p, foe, 'moonblast');
		assert(p.volatiles.orbitbeam);
		switchBack();
		assert(!p.volatiles.orbitbeam);
		hit(p, foe, 'moonblast');
		assert(p.volatiles.orbitbeam);
	});
	it('fills both on a weakness and can spend them once on emergency recovery', () => {
		const [p, foe, ally] = setup('Steelix', 'Steelixite');
		hit(ally, p, 'surf');
		assert(!p.volatiles.ironpressureready);
		hit(foe, p, 'flamethrower');
		assert(p.volatiles.ironpressureready);
		p.hp = 4001;
		hit(foe, p, 'tackle', { damage: 1 });
		assert.equal(p.hp, 6000);
		assert(!p.volatiles.ironpressureready && !p.volatiles.ironpressure);
		hit(foe, p, 'flamethrower');
		p.hp = 1;
		hit(foe, p, 'tackle');
		assert.equal(p.hp, 0);
	});
});
