'use strict';
const assert = require('assert').strict;
const common = require('../../common');

describe('Beam and contact move reworks', () => {
	let battle, user, foe;
	beforeEach(() => {
		const team = Array.from({ length: 2 }, () => ({ species: 'Mew', ability: 'No Ability', moves: ['splash'] }));
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [team, team]);
		battle.makeChoices('team 12', 'team 12');
		[user, foe] = [battle.p1.active[0], battle.p2.active[0]];
		for (const mon of [user, foe]) mon.hp = mon.maxhp = mon.baseMaxhp = 3000;
		battle.randomChance = (n, d) => n >= d;
	});
	afterEach(() => battle.destroy());
	function use(id, source = user, target = foe, forceSecondary = false) {
		const move = battle.dex.getActiveMove(id);
		if (forceSecondary) move.secondaries = move.secondaries.map(s => ({ ...s, chance: 100 }));
		battle.actions.useMove(move, source, { target });
		return battle.activeMove;
	}
	for (const [typing, type, stat] of [[['Dark'], 'Fairy', 'spa'], [['Dragon'], 'Ice', 'atk'], [['Grass'], 'Ice', 'atk']]) {
		it('Aurora Beam uses ' + type + ' and lowers ' + stat + ' against ' + typing, () => {
			foe.setType(typing);
			assert.equal(battle.dex.moves.get('aurorabeam').secondary.chance, 10);
			assert.equal(use('aurorabeam', user, foe, true).type, type);
			assert.equal(foe.boosts[stat], -1);
		});
	}
	it('changes Magnet Bomb’s category with offensive stages and rechecks grounding and immunity', () => {
		foe.setType(['Flying', 'Water']);
		user.boosts.spa = 1;
		const first = use('magnetbomb');
		assert.equal(first.type, 'Electric');
		assert.equal(first.category, 'Special');
		assert.equal(first.accuracy, true);
		assert(first.flags.bullet);
		user.boosts.atk = 2;
		foe.addVolatile('smackdown', user);
		const second = use('magnetbomb');
		assert.equal(second.type, 'Steel');
		assert.equal(second.category, 'Physical');
		foe.removeVolatile('smackdown');
		foe.setType(['Flying', 'Ground']);
		assert.equal(use('magnetbomb').type, 'Steel');
		foe.setType(['Water']);
		foe.setAbility('levitate');
		assert.equal(use('magnetbomb').type, 'Electric');
		use('gravity');
		assert.equal(use('magnetbomb').type, 'Steel');
	});
	it('Signal Beam lowers the higher staged offense and selects Sp. Atk on ties', () => {
		assert.equal(battle.dex.moves.get('signalbeam').secondary.chance, 20);
		use('signalbeam', user, foe, true);
		assert.equal(foe.boosts.spa, -1);
		use('signalbeam', user, foe, true);
		assert.equal(foe.boosts.atk, -1);
		assert(!foe.volatiles.confusion);
	});
	it('Cross Chop gets 100 base accuracy only for the opponent that made contact this turn', () => {
		use('swift', foe, user);
		assert.equal(use('crosschop').accuracy, 85);
		foe.setItem('protectivepads');
		use('tackle', foe, user);
		assert.equal(use('crosschop').accuracy, 85);
		foe.takeItem();
		use('tackle', foe, user);
		assert.equal(use('crosschop').accuracy, 100);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(use('crosschop').accuracy, 85);
	});
	it('Karate Chop crits against positive Defense and respects critical-hit immunity', () => {
		const criticals = () => battle.log.filter(line => line.startsWith('|-crit|')).length;
		use('karatechop');
		assert.equal(criticals(), 0);
		foe.boosts.def = 1;
		use('karatechop');
		assert.equal(criticals(), 1);
		foe.setAbility('battlearmor');
		use('karatechop');
		assert.equal(criticals(), 1);
	});
	it('Slam grounds a Flying foe on hit until it switches out', () => {
		foe.setType(['Flying']);
		foe.addVolatile('protect');
		use('slam');
		assert(!foe.isGrounded());
		foe.removeVolatile('protect');
		use('slam');
		assert(foe.isGrounded());
		battle.makeChoices('move splash', 'switch 2');
		assert(!foe.volatiles.smackdown);
	});
	it('Octazooka clears only positive evasion, including on Wasteland', () => {
		// Remove evasion from the hit check so this test isolates the on-hit effect.
		foe.boosts.evasion = 3;
		foe.boosts.def = 2;
		user.boosts.accuracy = 6;
		assert.equal(use('octazooka').accuracy, 95);
		assert.equal(foe.boosts.evasion, 0);
		assert.equal(foe.boosts.def, 2);
		foe.boosts.evasion = -2;
		battle.field.setTerrain('wastelandterrain', user);
		const move = use('octazooka');
		assert.deepEqual(move.secondaries.map(s => s.status), ['frz', 'brn', 'psn', 'par']);
		assert.equal(foe.boosts.evasion, -2);
		assert.equal(foe.boosts.accuracy, 0);
	});
});
