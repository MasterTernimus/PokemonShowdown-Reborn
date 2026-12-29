'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('World Axis', () => {
	let battle;
	afterEach(() => battle?.destroy());
	const set = (
		species = 'Claydol-Mega',
		ability = 'World Axis',
		moves = ['guardswap', 'tackle', 'splash', 'batonpass']
	) => ({ species, ability, moves });
	function setup(ability = 'World Axis') {
		battle = common.createBattle({}, [
			[set('Claydol-Mega', ability), set('Magikarp', 'No Ability')],
			[set('Mew', 'No Ability')],
		]);
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	const use = (id, p, q = p) => battle.actions.useMove(id, p, { target: q });
	const charged = p => !!p.volatiles.worldaxis;
	it('starts Wonder Room on entry and keeps passive Levitate with the 600 BST spread', () => {
		const [p] = setup();
		assert.equal(battle.field.pseudoWeather.wonderroom.duration, 5);
		assert.deepEqual(p.species.baseStats, {
			hp: 60,
			atk: 100,
			def: 135,
			spa: 100,
			spd: 150,
			spe: 55,
		});
		assert.deepEqual(p.getPassives(), ['levitate']);
		assert.equal(p.isGrounded(), null);
		p.addVolatile('gastroacid');
		assert.equal(p.isGrounded(), null);
		battle.field.addPseudoWeather('gravity', p);
		assert.equal(p.isGrounded(), true);
		assert(!p.hasAbility('powerspot'));
		assert(!p.hasAbility('elevate'));
	});
	it('includes one Relic Beam bonus without a second multiplier and uses diminishing Defense scaling in Wonder Room', () => {
		const [p, foe] = setup();
		assert(p.hasAbility('relicbeam'));
		const beam = Dex.getActiveMove('icebeam');
		const power = () => battle.runEvent('BasePower', p, foe, beam, 100);
		assert.equal(power(), 130);
		Object.assign(beam, { worldAxisCharged: true });
		assert.equal(power(), 130);
		p.boosts.def = 6;
		const attack = () => battle.runEvent('ModifySpA', p, foe, beam, 99);
		assert.equal(attack(), Math.floor(p.storedStats.def * 1.4));
		p.boosts.def = 2;
		assert.equal(attack(), Math.floor(p.storedStats.def * 1.2));
		const ground = Dex.getActiveMove('earthpower');
		assert.equal(battle.runEvent('ModifySpA', p, foe, ground, 99), 99);
		assert.equal(battle.runEvent('BasePower', p, foe, ground, 100), 100);
		use('reflect', p);
		assert.equal(p.side.sideConditions.reflect.duration, 5);
		p.boosts.def = p.boosts.spd = -2;
		use('rapidspin', p, foe);
		assert.equal(p.boosts.def, -2);
		assert.equal(p.boosts.spd, -2);
	});
	it('does not toggle or refresh an existing Wonder Room', () => {
		const [p] = setup('No Ability');
		battle.field.addPseudoWeather('wonderroom', p);
		battle.field.pseudoWeather.wonderroom.duration = 2;
		p.setAbility('worldaxis');
		assert.equal(battle.field.pseudoWeather.wonderroom.duration, 2);
	});
	for (const move of ['guardsplit', 'powersplit', 'guardswap', 'powerswap', 'heartswap', 'speedswap', 'painsplit', 'powertrick', 'powershift']) {
		it(move + ' cannot prime a second power multiplier', () => {
			const [p, q] = setup();
			use(move, p, ['powertrick', 'powershift'].includes(move) ? p : q);
			assert(!charged(p));
			assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('icebeam'), 100), 130);
		});
	}
});
