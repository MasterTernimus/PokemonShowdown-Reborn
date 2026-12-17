'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { ThematicPassiveIds } = require('../../../dist/data/species-passives');

describe('Ultra Ego combat turns', () => {
	const moves = ['splash', 'protect', 'nightshade', 'doublekick'];
	const partner = { species: 'Mew', ability: 'No Ability', moves };
	let battle;
	afterEach(() => battle.destroy());

	function setup(ability, doubles = false) {
		const user = { ...partner, ability };
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[user, partner], [partner, partner],
		]);
		for (const side of battle.sides) {
			for (const mon of side.pokemon) mon.hp = mon.maxhp = mon.baseMaxhp = 10000;
		}
		return [battle.p1.active[0], battle.p2.active[0]];
	}

	function stages(mon, expected) {
		assert.equal(mon.boosts.atk, expected);
		assert.equal(mon.boosts.spa, expected);
	}

	for (const ability of ['Ultra Ego', 'Dusk Ego', 'Perfect Ego', 'Unleashed Ego']) {
		it(ability + ' heals only after dealing damage and grants one field defense per entry', () => {
			const [user, foe] = setup(ability);
			user.hp = 5000;
			battle.field.terrain = 'ashenbeachterrain';
			const hit = (category, source, target) => {
				const move = Object.assign(battle.dex.getActiveMove(category === 'Physical' ? 'tackle' : 'watergun'), { damage: 100 });
				battle.actions.useMove(move, source, { target });
				battle.clearActiveMove();
			};
			hit('Physical', foe, user);
			assert.equal(user.hp, 4900);
			assert.equal(user.boosts.def, 1);
			battle.field.terrain = 'fairytaleterrain';
			hit('Special', foe, user);
			assert.equal(user.hp, 4800);
			assert.equal(user.boosts.spd, 0);
			hit('Physical', user, foe);
			hit('Special', user, foe);
			assert.equal(user.hp, 5425);
			battle.makeChoices('switch 2', 'move splash');
			battle.makeChoices('switch 2', 'move splash');
			hit('Special', foe, user);
			hit('Physical', foe, user);
			assert.equal(user.boosts.spd, 1);
			assert.equal(user.boosts.def, 0);
		});

		it(`${ability} boosts on the first surviving hit and the next hit after the cooldown`, () => {
			const [user, foe] = setup(ability);
			battle.actions.useMove('nightshade', user, { target: foe });
			stages(user, 0);
			battle.makeChoices('move splash', 'move nightshade');
			stages(user, 1);
			battle.makeChoices('move splash', 'move doublekick');
			stages(user, 1);
			battle.makeChoices('move protect', 'move nightshade');
			battle.makeChoices('move nightshade', 'move splash');
			stages(user, 1);
			battle.makeChoices('move splash', 'move nightshade');
			stages(user, 2);
			for (const expected of [2, 2, 2]) {
				battle.makeChoices('move splash', 'move nightshade');
				stages(user, expected);
			}
			user.clearBoosts();
			battle.makeChoices('move splash', 'move nightshade');
			stages(user, 0);
			battle.makeChoices('switch 2', 'move splash');
			battle.makeChoices('switch 2', 'move splash');
			battle.makeChoices('move splash', 'move nightshade');
			stages(user, 1);
		});
	}

	it('heals once in doubles, including on outgoing-only cooldown turns', () => {
		const [user] = setup('Ultra Ego', true);
		user.hp = 5000;
		battle.makeChoices('move nightshade 1, move splash', 'move nightshade 1, move nightshade 1');
		assert.equal(user.hp, 5000 - 200 + 625);
		const hp = user.hp;
		battle.makeChoices('move nightshade 1, move splash', 'move splash, move splash');
		assert.equal(user.hp, hp + 625);
	});

	for (const ability of ['No Ability', 'Ultra Ego']) {
		it(`honors an Ultra Ego passive alongside ${ability} exactly once`, () => {
			const [user] = setup(ability);
			const registered = ThematicPassiveIds.has('ultraego');
			ThematicPassiveIds.add('ultraego');
			try {
				user.getPassives = () => ['ultraego'];
				battle.makeChoices('move nightshade', 'move nightshade');
				stages(user, 1);
				battle.makeChoices('move nightshade', 'move nightshade');
				stages(user, 1);
				battle.makeChoices('move nightshade', 'move nightshade');
				stages(user, 2);
			} finally {
				if (!registered) ThematicPassiveIds.delete('ultraego');
			}
		});
	}

	it('ignores damage to or from allies, substitute damage and indirect HP loss', () => {
		const [user, foe] = setup('Ultra Ego', true);
		battle.makeChoices('move nightshade -2, move nightshade -1', 'move splash, move splash');
		stages(user, 0);
		foe.addVolatile('substitute');
		user.setStatus('psn');
		const hp = user.hp;
		battle.makeChoices('move nightshade 1, move splash', 'move splash, move splash');
		assert(user.hp < hp);
		assert(foe.volatiles.substitute);
		stages(user, 0);
	});

	it('counts delayed damage on impact and heals the attacker and boosts the defender', () => {
		const [user, foe] = setup('Ultra Ego');
		foe.setAbility('Ultra Ego');
		user.hp = 5000;
		battle.actions.useMove('futuresight', user, { target: foe });
		stages(user, 0);
		stages(foe, 0);
		for (let i = 0; i < 3; i++) battle.makeChoices('move splash', 'move splash');
		assert(foe.hp < foe.maxhp || battle.log.some(line => line.includes('|-damage|')));
		stages(user, 0);
		assert.equal(user.hp, 5625);
		stages(foe, 1);
	});

	it('checks survival after the last hit of a multihit move', () => {
		const [user, foe] = setup('Ultra Ego');
		user.hp = 150;
		const move = Object.assign(battle.dex.getActiveMove('doublekick'), { damage: 100, accuracy: true });
		battle.actions.useMove(move, foe, { target: user });
		assert.equal(user.hp, 0);
		stages(user, 0);
	});

	it('gives no recovery or stages to an attacker knocked out by recoil', () => {
		const [user, foe] = setup('Ultra Ego');
		user.hp = 1;
		battle.actions.useMove('doubleedge', user, { target: foe });
		assert.equal(user.hp, 0);
		stages(user, 0);
	});

	it('caps its own raises independently without reducing existing setup', () => {
		const [user, foe] = setup('Ultra Ego');
		user.hp = 1000;
		user.boosts.atk = 3;
		user.boosts.spa = 1;
		battle.actions.useMove('nightshade', foe, { target: user });
		assert.equal(user.boosts.atk, 3);
		assert.equal(user.boosts.spa, 2);
		assert.equal(user.hp, 900);
	});

	it('cannot earn consecutive-turn rewards even after a forced switch and re-entry', () => {
		const [user, foe] = setup('Ultra Ego');
		battle.actions.useMove('nightshade', foe, { target: user });
		stages(user, 1);
		battle.actions.switchIn(battle.p1.pokemon[1], 0);
		battle.actions.switchIn(user, 0);
		battle.turn++;
		user.hp = 1000;
		battle.actions.useMove('nightshade', foe, { target: user });
		stages(user, 0);
		assert.equal(user.hp, 900);
	});

	it('resets cadence on switching and allows outgoing KO recovery without granting a boost', () => {
		const [user, foe] = setup('Ultra Ego');
		battle.makeChoices('move splash', 'move nightshade');
		stages(user, 1);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		stages(user, 0);
		user.hp = 5000;
		foe.hp = 1;
		battle.makeChoices('move nightshade', 'move splash');
		assert(foe.fainted);
		assert.equal(user.hp, 5625);
		stages(user, 0);
	});

	it('resets earned stages when its user switches out', () => {
		const [user, foe] = setup('Ultra Ego');
		battle.actions.useMove('nightshade', foe, { target: user });
		battle.makeChoices('switch 2', 'move splash');
		stages(user, 0);
		stages(battle.p1.active[0], 0);
		battle.makeChoices('switch 2', 'move splash');
		stages(user, 0);
		battle.makeChoices('move splash', 'move nightshade');
		stages(user, 1);
	});

	it('keeps the earned boost when the ability is lost later that turn', () => {
		const [user, foe] = setup('Ultra Ego');
		battle.actions.useMove('nightshade', foe, { target: user });
		user.setAbility('No Ability');
		battle.makeChoices('move splash', 'move splash');
		stages(user, 1);
	});

	for (const field of ['holyterrain', 'hauntedterrain', 'bewitchedwoodsterrain']) {
		it(`damage in ${field} does not advance the cadence`, () => {
			const [user] = setup('Ultra Ego');
			battle.field.terrain = field;
			battle.makeChoices('move nightshade', 'move nightshade');
			stages(user, 0);
			battle.field.terrain = '';
			battle.makeChoices('move splash', 'move nightshade');
			stages(user, 1);
		});
	}
});
