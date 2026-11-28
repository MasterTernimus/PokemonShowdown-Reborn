'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');

describe('November roster follow-through', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function start(species, ability, moves, doubles = false) {
		const set = (s = 'Mew', a = 'No Ability', m = ['splash']) => ({ species: s, ability: a, moves: m });
		battle = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [
			[set(species, ability, moves), set(), set('Chansey')], [set(), set(), set('Blissey')],
		]);
		battle.makeChoices('team 123', 'team 123');
		battle.randomizer = n => n;
		battle.randomChance = (n, d) => n >= d;
		for (const side of battle.sides) for (const p of side.pokemon) p.hp = p.baseMaxhp = p.maxhp = 2000;
		return [battle.p1.active[0], battle.p2.active[0], battle.p1.active[1]];
	}
	function use(id, source, target, changes = {}) {
		const move = Object.assign(battle.dex.getActiveMove(id), { accuracy: true, willCrit: false }, changes);
		const hp = target.hp;
		battle.actions.useMove(move, source, { target });
		battle.clearActiveMove();
		return hp - target.hp;
	}
	it('Gale Revel blows away Sticky Web and exactly one Spikes layer across a spread attack', () => {
		const [user, foe] = start('Shiftry', 'Gale Revel', ['aircutter'], true);
		battle.p1.addSideCondition('stickyweb', foe);
		for (let i = 0; i < 3; i++) battle.p1.addSideCondition('spikes', foe);
		use('aircutter', user, foe);
		assert.equal(battle.p1.sideConditions.spikes.layers, 2);
		assert(!battle.p1.sideConditions.stickyweb);
		assert.equal(foe.boosts.accuracy, 0);
		use('aircutter', user, foe);
		assert.equal(battle.p1.sideConditions.spikes.layers, 2);
	});
	it('Glacial Mass clears Attack only after the first Heavy Slam that damages a lighter foe', () => {
		const [user, foe] = start('Cetitan', 'Glacial Mass', ['heavyslam']);
		user.setBoost({ atk: -2 });
		foe.addVolatile('protect');
		use('heavyslam', user, foe);
		assert.equal(user.boosts.atk, -2);
		foe.removeVolatile('protect');
		const weakened = use('heavyslam', user, foe);
		assert.equal(user.boosts.atk, 0);
		assert(use('heavyslam', user, foe) > weakened);
		user.setBoost({ atk: -1 });
		use('heavyslam', user, foe);
		assert.equal(user.boosts.atk, -1);
	});
	for (const move of ['floatyfall', 'splishysplash']) {
		it('Cheek Capacitor spends the banked bonus on one successful ' + move, () => {
			const [user, foe] = start('Pikachu-Starter', 'Mold Breaker', [move, 'nuzzle']);
			const base = use(move, user, foe);
			use('nuzzle', user, foe);
			assert.equal(user.boosts.spe, 1);
			foe.addVolatile('protect');
			use(move, user, foe);
			foe.removeVolatile('protect');
			const charged = use(move, user, foe);
			assert(charged > base * 1.13 && charged < base * 1.27, charged + '/' + base);
			assert.equal(use(move, user, foe), base);
		});
	}
	it('Dream Refuge shares only excess recovery against a sleeping foe, capped at 1/8 ally HP', () => {
		const [user, foe, ally] = start('Musharna', 'Dream Refuge', ['dreameater'], true);
		ally.hp = 100;
		use('dreameater', user, foe, { damage: 200 });
		assert.equal(ally.hp, 100);
		foe.setStatus('slp');
		user.hp -= 40;
		use('dreameater', user, foe, { damage: 200 });
		assert.equal(user.hp, user.maxhp);
		assert.equal(ally.hp, 130);
		foe.hp = foe.maxhp = foe.baseMaxhp = 5000;
		use('dreameater', user, foe, { damage: 1200, multihit: 2 });
		assert.equal(ally.hp, 380);
	});
	it('first Petal Dance allows a different next move and a later Petal Dance locks normally', () => {
		const [user] = start('Bellossom', 'Natural Cure', ['petaldance', 'splash']);
		user.hp -= 200;
		battle.makeChoices('move petaldance', 'move splash');
		assert(!user.volatiles.lockedmove);
		assert(!user.volatiles.confusion);
		assert.equal(user.hp, 1800);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(user.lastMove.id, 'splash');
		battle.makeChoices('move petaldance', 'move splash');
		assert(user.volatiles.lockedmove);
	});
});
