'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Roster counterattacks and signature follow-ups', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function start(species, ability, moves, doubles = false) {
		const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle'] };
		battle = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [
			[{ species, ability, moves }, filler, filler], [filler, filler],
		]);
		battle.makeChoices('team 123', 'team 12');
		battle.field.clearWeather();
		battle.field.clearTerrain();
		battle.randomizer = value => value;
		battle.randomChance = (n, d) => n >= d;
		for (const mon of battle.getAllActive()) mon.hp = mon.maxhp = mon.baseMaxhp = 4096;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function use(id, source, target, overrides) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, overrides);
		const hp = target.hp;
		battle.actions.useMove(move, source, { target });
		battle.clearActiveMove();
		return hp - target.hp;
	}
	for (const [forme, stat, doubles] of [['Curly', 'atk', true], ['Droopy', 'def', false], ['Stretchy', 'spe', true]]) {
		it(forme + ' Sushi Surge garnishes the Master Course recipient once and cures the user’s accuracy', () => {
			const [user, foe] = start('Tatsugiri', 'No Ability', ['muddywater'], doubles);
			const form = Dex.species.get('Tatsugiri-' + forme + '-Mega');
			user.formeChange(form, Dex.items.get(form.requiredItem), true);
			user.setAbility('Master Course', null, null, true);
			const recipient = doubles ? battle.p1.active[1] : user;
			recipient.setBoost({ atk: -2, def: -2, spe: -2 });
			user.setBoost({ accuracy: -1 });
			battle.randomChance = (n, d) => d === 100 || n >= d;
			battle.makeChoices(doubles ? 'move muddywater, move splash' : 'move muddywater',
				doubles ? 'move splash, move splash' : 'move splash');
			assert(foe.hp < foe.maxhp);
			assert.equal(user.boosts.accuracy, 0);
			assert.equal(recipient.boosts[stat], 0);
			assert(recipient.volatiles.mastercourse);
			recipient.setBoost({ [stat]: -1 });
			use('muddywater', user, foe);
			assert.equal(recipient.boosts[stat], -1);
		});
	}
	it('keeps Sunwheel instant on grass after rain replaces sun', () => {
		const [user, foe] = start('Sunflora', 'No Ability', ['solarbeam']);
		const form = Dex.species.get('Sunflora-Mega');
		user.formeChange(form, Dex.items.get(form.requiredItem), true);
		user.setAbility('No Ability', null, null, true);
		battle.field.setTerrain('grassyterrain', user);
		battle.field.setWeather('sunnyday', user);
		assert(use('solarbeam', user, foe) > 0);
		assert.equal(user.m.sunwheelEntry, undefined);
		battle.field.setWeather('raindance', foe);
		assert(use('solarbeam', user, foe) > 0);
		assert(use('solarbeam', user, foe) > 0);
		battle.field.clearTerrain();
		assert.equal(use('solarbeam', user, foe), 0);
		assert(user.volatiles.twoturnmove);
	});
	it('Sunwheel on grass saves Power Herb for the first charge off grass', () => {
		const [user, foe] = start('Sunflora', 'No Ability', ['solarbeam']);
		const form = Dex.species.get('Sunflora-Mega');
		user.formeChange(form, Dex.items.get(form.requiredItem), true);
		user.setAbility('No Ability', null, null, true);
		battle.field.setTerrain('rainbowterrain', user);
		assert(use('solarbeam', user, foe) > 0);
		assert.equal(user.m.sunwheelEntry, undefined);
		battle.field.clearTerrain();
		battle.field.setTerrain('grassyterrain', user);
		user.setItem('powerherb');
		assert(use('solarbeam', user, foe) > 0);
		assert.equal(user.item, 'powerherb');
		assert(use('solarbeam', user, foe) > 0);
		assert(use('solarbeam', user, foe) > 0);
		battle.field.clearTerrain();
		assert(use('solarbeam', user, foe) > 0);
		assert.equal(user.item, '');
		assert.equal(use('solarbeam', user, foe), 0);
	});
	it('Caustic Chamber rewards alternating successful categories and preserves the charge through protection', () => {
		const [user, foe] = start('Slowbro-Galar', 'Caustic Chamber', ['shellsidearm']);
		foe.storedStats.def = foe.storedStats.spd = 180;
		user.storedStats.atk = 300;
		user.storedStats.spa = 80;
		const physical = use('shellsidearm', user, foe);
		assert.equal(use('shellsidearm', user, foe), physical);
		user.storedStats.atk = 80;
		user.storedStats.spa = 300;
		foe.addVolatile('protect');
		assert.equal(use('shellsidearm', user, foe), 0);
		foe.removeVolatile('protect');
		const powered = use('shellsidearm', user, foe);
		const normal = use('shellsidearm', user, foe);
		assert(Math.abs(powered / normal - 1.2) < 0.03);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		user.storedStats.atk = 300;
		user.storedStats.spa = 80;
		assert.equal(use('shellsidearm', user, foe), physical);
	});
	it('G-Max Steelsurge sets its hazard first, then shatters both physical screens before one hit', () => {
		const [user, foe] = start('Copperajah', 'No Ability', ['ironhead']);
		const side = foe.side;
		side.addSideCondition('reflect', foe);
		side.addSideCondition('auroraveil', foe);
		const first = use('gmaxsteelsurge', user, foe, { basePower: 110 });
		assert(side.getSideCondition('reflect') && side.getSideCondition('auroraveil') && side.getSideCondition('gmaxsteelsurge'));
		foe.addVolatile('maxguard');
		assert.equal(use('gmaxsteelsurge', user, foe, { basePower: 110 }), 0);
		assert(side.getSideCondition('reflect') && side.getSideCondition('auroraveil'));
		foe.removeVolatile('maxguard');
		const second = use('gmaxsteelsurge', user, foe, { basePower: 110 });
		assert(!side.getSideCondition('reflect') && !side.getSideCondition('auroraveil'));
		assert(second > first * 1.8);
		side.addSideCondition('reflect', foe);
		use('gmaxsteelsurge', user, foe, { basePower: 110 });
		assert(side.getSideCondition('reflect') && side.getSideCondition('gmaxsteelsurge'));
	});
	it('Shed Scales heals on the return hit only if the foe damaged Kommo-o first that turn', () => {
		assert.equal(Dex.species.get('Kommo-o-Aevian').abilities.H, 'Shed Scales');
		const [user, foe] = start('Kommo-o-Aevian', 'Shed Scales', ['dragonclaw', 'splash']);
		user.hp = 1500;
		user.storedStats.spe = 10;
		foe.storedStats.spe = 300;
		battle.makeChoices('move dragonclaw', 'move tackle');
		const incoming = user.getLastAttackedBy().damage;
		assert.equal(user.hp, 1500 - incoming + 512);
		const before = user.hp;
		battle.makeChoices('move dragonclaw', 'move splash');
		assert.equal(user.hp, before);
		user.storedStats.spe = 400;
		battle.makeChoices('move dragonclaw', 'move tackle');
		assert.equal(user.hp, before - user.getLastAttackedBy().damage);
	});
});
