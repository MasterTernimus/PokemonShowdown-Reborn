'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');

describe('Vigil Flame', () => {
	let battle;
	afterEach(() => battle?.destroy());

	it('turns Shadow Ball into the signature on Mega Evolution and rewards hitting a burned foe', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Chandelure', ability: 'Soul Siphon', item: 'Chandelurite', moves: ['shadowball'] }],
			[{ species: 'Blissey', ability: 'No Ability', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		const user = battle.p1.active[0], foe = battle.p2.active[0];
		foe.setType('Psychic');
		foe.hp = foe.maxhp = foe.baseMaxhp = 8000;
		battle.makeChoices('move shadowball', 'move splash');
		assert(battle.log.some(line => line.startsWith('|move|') && line.includes('|Shadow Ball|')));
		assert(foe.setStatus('par'));
		battle.makeChoices('move shadowball mega', 'move splash');
		assert.equal(user.species.id, 'chandeluremega');
		assert(battle.log.some(line => line.startsWith('|move|') && line.includes('|Vigil Flame|')));
		assert.equal(user.moveSlots[0].pp, user.moveSlots[0].maxpp - 2);
		const signature = battle.dex.moves.get('vigilflame');
		assert.equal(signature.basePowerCallback.call(battle, user, foe), 100);
		assert(signature.flags.bullet);
		assert.deepEqual(signature.secondary, { chance: 30, status: 'brn' });
		assert.deepEqual(battle.dex.moves.get('shadowball').secondary, { chance: 20, boosts: { spd: -1 } });
		foe.cureStatus();
		user.m.greatFireUsed = true; // Isolate Vigil Flame healing after the once-per-battle Great Fire.
		user.hp = 1;
		user.baseMaxhp = user.maxhp = 1200;
		const attack = () => {
			const move = Object.assign(battle.dex.getActiveMove('shadowball'), { damage: 60, accuracy: true, willCrit: false });
			battle.actions.useMove(move, user, { target: foe });
		};
		foe.boosts.spd = 0;
		foe.addVolatile('protect');
		attack();
		assert.equal(user.hp, 1);
		foe.removeVolatile('protect');
		const random = battle.random.bind(battle);
		let secondaryRoll = 30;
		battle.random = (m, n) => m === 100 && n === undefined ? secondaryRoll : random(m, n);
		attack();
		assert.equal(foe.status, '');
		assert.equal(user.hp, 21);
		secondaryRoll = 29;
		attack();
		assert.equal(foe.status, 'brn');
		assert.equal(foe.boosts.spd, 0);
		assert.equal(user.hp, 41); // Only Soul Siphon on the hit that inflicts burn.
		assert.equal(signature.basePowerCallback.call(battle, user, foe), 120);
		attack();
		assert.equal(user.hp, 211); // 20 Soul Siphon + 150 Vigil Flame.
		assert.equal(foe.boosts.spd, -1);
		attack();
		assert.equal(user.hp, 231);
		assert.equal(foe.boosts.spd, -1);
		battle.fieldEvent('Residual');
		assert.equal(user.hp, 381); // Malice Well heals once after burn damage.
	});
});
