'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');

describe('Roster signatures in doubles', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });

	function start(species, moves, item) {
		const set = (species, moves = ['splash']) => ({ species, moves, ability: 'No Ability' });
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [
			[{ ...set(species, moves), gigantamax: !item, item }, set('Mew'), set('Slowbro')],
			[set('Mew', ['splash', 'earthquake', 'bonemerang']), set('Snorlax')],
		]);
		battle.makeChoices('team 123', 'team 12');
		for (const mon of battle.getAllActive()) mon.maxhp = mon.baseMaxhp = mon.hp = 4000;
		battle.randomizer = x => x;
		return [...battle.p1.active, ...battle.p2.active];
	}

	for (const [form, expected, other] of [['Toxtricity', 'par', 'psn'], ['Toxtricity-Low-Key', 'psn', 'par']]) {
		it(form + ' applies its own status to the selected foe behind a Substitute', () => {
			const [user, ally, foe, target] = start(form, ['thundershock']);
			target.addVolatile('substitute', target);
			const sample = battle.sample.bind(battle);
			battle.sample = pool => pool.includes('psn') && pool.includes('par') ? other : sample(pool);
			battle.makeChoices('move thundershock dynamax 2, move splash', 'move splash, move splash');
			assert.equal(user.lastMove.id, 'gmaxstunshock');
			assert.equal(target.status, expected);
			assert.equal(foe.status, other);
			assert.equal(ally.status, '');
		});
	}

	it('Gravitas protects both allies from one spread Ground attack, only when starting Gravity', () => {
		const [orbeetle, ally, foe] = start('Orbeetle', ['psychic', 'splash']);
		battle.makeChoices('move psychic dynamax 1, move splash', 'move splash, move splash');
		const side = ally.side;
		assert(side.getSideCondition('gmaxgravitas'));
		function quake() {
			const hp = [orbeetle.hp, ally.hp];
			const move = battle.dex.getActiveMove('earthquake');
			move.willCrit = false;
			move.noDamageVariance = true;
			battle.actions.runMove(move, foe, 0, { externalMove: true });
			return [hp[0] - orbeetle.hp, hp[1] - ally.hp];
		}
		const protectedDamage = quake();
		assert(!side.getSideCondition('gmaxgravitas'), 'ward is consumed after the attack');
		const fullDamage = quake();
		for (const i of [0, 1]) {
			assert(fullDamage[i] > 0);
			assert(Math.abs(protectedDamage[i] - fullDamage[i] * 0.75) <= 1);
		}
		battle.actions.runMove('gmaxgravitas', orbeetle, 1, { externalMove: true });
		assert(!side.getSideCondition('gmaxgravitas'));
		battle.field.removePseudoWeather('gravity');
		battle.actions.runMove('gmaxgravitas', orbeetle, 1, { externalMove: true });
		assert(!side.getSideCondition('gmaxgravitas'), 'cannot rearm during the same entry');
	});

	it('Gravitas preserves its ward on Protect and covers both hits of Bonemerang', () => {
		const [user, ally, foe] = start('Orbeetle', ['psychic', 'splash']);
		battle.field.addPseudoWeather('gravity', user);
		battle.makeChoices('move psychic dynamax 1, move splash', 'move splash, move splash');
		assert(!user.side.getSideCondition('gmaxgravitas'), 'existing Gravity grants no ward');
		battle.field.removePseudoWeather('gravity');
		battle.actions.runMove('gmaxgravitas', user, 1, { externalMove: true });
		assert(user.side.getSideCondition('gmaxgravitas'));
		ally.addVolatile('protect', ally);
		function bonemerang() {
			const hp = ally.hp;
			const move = battle.dex.getActiveMove('bonemerang');
			Object.assign(move, { accuracy: true, noDamageVariance: true, willCrit: false });
			battle.actions.runMove(move, foe, 2, { externalMove: true });
			return hp - ally.hp;
		}
		assert.equal(bonemerang(), 0);
		assert(user.side.getSideCondition('gmaxgravitas'));
		ally.removeVolatile('protect');
		const guarded = bonemerang();
		assert(!user.side.getSideCondition('gmaxgravitas'));
		const regular = bonemerang();
		assert(regular > 0 && Math.abs(guarded - 0.75 * regular) <= 2);
	});

	it('Atlas Press restores both lowered stats once when it damages a heavier opponent', () => {
		const [user, , , heavy] = start('Hawlucha', ['flyingpress', 'splash'], 'Hawluchanite');
		user.boosts.atk = -2;
		user.boosts.def = -3;
		heavy.addVolatile('protect', heavy);
		battle.makeChoices('move flyingpress mega 2, move splash', 'move splash, move splash');
		assert.equal(user.species.id, 'hawluchamega');
		user.setAbility('No Ability'); // isolate the move's reset from Perfect Ego's end-of-turn boost
		assert.equal(user.boosts.atk, -2);
		assert.equal(user.boosts.def, -3);
		battle.randomChance = () => true;
		battle.makeChoices('move flyingpress 2, move splash', 'move splash, move splash');
		assert.equal(user.lastMoveUsed.name, 'Atlas Press');
		assert.equal(user.boosts.atk, 0);
		assert.equal(user.boosts.def, 0);
		user.boosts.atk = -1;
		user.boosts.def = 2;
		battle.makeChoices('move flyingpress 2, move splash', 'move splash, move splash');
		assert.equal(user.boosts.atk, -1);
		assert.equal(user.boosts.def, 2);
	});
});
