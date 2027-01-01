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
	it('starts Wonder Room on entry and keeps passive Levitate with the 615 BST spread', () => {
		const [p] = setup();
		assert.equal(battle.field.pseudoWeather.wonderroom.duration, 5);
		assert.deepEqual(p.species.baseStats, {
			hp: 75, atk: 70, def: 135, spa: 130, spd: 135, spe: 70,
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
	it('clears hazards once on a qualifying hit and applies Relic Beam only to eligible moves', () => {
		const [p, foe] = setup();
		assert(p.hasAbility('relicbeam'));
		const beam = Dex.getActiveMove('icebeam');
		p.boosts.def = 6;
		assert.equal(battle.runEvent('BasePower', p, foe, beam, 100), 130);
		assert.equal(battle.runEvent('ModifySpA', p, foe, beam, 99), Math.floor(p.getStat('def', true, true) * 140 / 100));
		use('confusion', p, foe);
		p.side.addSideCondition('stealthrock', foe);
		use('tackle', p, foe);
		assert(p.side.sideConditions.stealthrock);
		use('earthpower', p, foe);
		assert(!p.side.sideConditions.stealthrock);
		p.side.addSideCondition('stealthrock', foe);
		use('confusion', p, foe);
		assert(p.side.sideConditions.stealthrock);
		assert(!p.side.sideConditions.lightscreen);
		use('reflect', p);
		assert.equal(p.side.sideConditions.reflect.duration, 6);
		p.boosts.def = p.boosts.spd = -2;
		use('rapidspin', p, foe);
		assert.equal(p.boosts.def, 0);
		assert.equal(p.boosts.spd, 0);
	});
	it('clears on Substitute damage and earns another clear only on switching back in', () => {
		const [p, foe] = setup();
		use('substitute', foe);
		assert(foe.volatiles.substitute);
		p.side.addSideCondition('spikes', foe);
		use('confusion', p, foe);
		assert(!p.side.sideConditions.spikes);
		p.side.addSideCondition('spikes', foe);
		use('confusion', p, foe);
		assert(p.side.sideConditions.spikes);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		use('confusion', p, foe);
		assert(!p.side.sideConditions.spikes);
	});
	it('ignores allied hits and clears only the holder’s side in doubles', () => {
		const ally = () => set('Mew', 'No Ability');
		battle = common.createBattle({ gameType: 'doubles' }, [[set(), ally()], [ally(), ally()]]);
		const [p, partner] = battle.p1.active;
		const foe = battle.p2.active[0];
		p.side.addSideCondition('spikes', foe);
		foe.side.addSideCondition('stealthrock', p);
		use('confusion', p, partner);
		assert(p.side.sideConditions.spikes);
		use('earthquake', p);
		assert(!p.side.sideConditions.spikes);
		assert(foe.side.sideConditions.stealthrock);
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
