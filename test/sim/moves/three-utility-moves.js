'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');

describe('Mirror Shot, Steamroller and Mega Drain', () => {
	let battle, user, target;
	beforeEach(() => {
		const set = { species: 'Mew', ability: 'No Ability', moves: ['mirrorshot', 'steamroller', 'megadrain', 'protect'] };
		battle = common.createBattle({ gameType: 'singles' }, [[set], [set]]);
		if (battle.requestState === 'teampreview') battle.makeChoices('team 1', 'team 1');
		[user, target] = battle.getAllActive();
		battle.field.terrain = '';
	});
	afterEach(() => battle.destroy());

	function hit(id, extra = {}) {
		const move = Object.assign(battle.dex.getActiveMove(id), { willCrit: false }, extra);
		battle.actions.useMove(move, user, { target });
		battle.clearActiveMove();
	}
	it('Mirror Shot breaks only Light Screen before its damage is applied', () => {
		for (const screen of ['lightscreen', 'reflect', 'auroraveil']) target.side.addSideCondition(screen, target);
		const move = battle.dex.moves.get('mirrorshot');
		assert.deepEqual([move.basePower, move.accuracy, move.secondaries], [70, 100, undefined]);
		let checked = false;
		hit('mirrorshot', { basePowerCallback() {
			assert(!target.side.sideConditions.lightscreen);
			checked = true;
			return 70;
		} });
		assert(checked && target.hp < target.maxhp);
		assert(target.side.sideConditions.reflect && target.side.sideConditions.auroraveil);
	});
	it('preserves screens and hazards when Protect blocks the move or the attack misses', () => {
		target.side.addSideCondition('lightscreen', target);
		user.side.addSideCondition('spikes', target);
		target.addVolatile('protect');
		for (const id of ['mirrorshot', 'steamroller']) hit(id);
		target.removeVolatile('protect');
		for (const id of ['mirrorshot', 'steamroller']) hit(id, { accuracy: 0 });
		assert.equal(target.hp, target.maxhp);
		assert(target.side.sideConditions.lightscreen && user.side.sideConditions.spikes);
	});
	it('Steamroller removes one friendly layer per move, even across multiple hits and Substitute', () => {
		for (let layer = 0; layer < 3; layer++) user.side.addSideCondition('spikes', target);
		user.side.addSideCondition('toxicspikes', target);
		target.side.addSideCondition('spikes', user);
		target.addVolatile('substitute');
		target.volatiles.substitute.hp = 500;
		const move = battle.dex.moves.get('steamroller');
		assert.equal(move.basePower, 75);
		assert.equal(move.secondaries, undefined);
		hit('steamroller', { multihit: 2 });
		assert.equal(target.hp, target.maxhp);
		assert.equal(user.side.sideConditions.spikes.layers, 2);
		target.removeVolatile('substitute');
		hit('steamroller');
		assert.equal(user.side.sideConditions.spikes.layers, 1);
		hit('steamroller');
		assert(!user.side.sideConditions.spikes);
		assert(user.side.sideConditions.toxicspikes && target.side.sideConditions.spikes);
	});
	it('Mega Drain heals three quarters of actual damage, including an overkill', () => {
		user.hp = 10;
		assert.equal(battle.dex.moves.get('megadrain').basePower, 60);
		const before = target.hp;
		hit('megadrain');
		assert.equal(user.hp, 10 + Math.round((before - target.hp) * 0.75));
		const healed = user.hp;
		target.hp = 8;
		hit('megadrain');
		assert.equal(user.hp - healed, 6);
	});
});
