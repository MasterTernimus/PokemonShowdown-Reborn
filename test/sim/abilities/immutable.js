'use strict';

const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Immutable', () => {
	let battle;
	afterEach(() => battle?.destroy());

	function setup(species = 'Gholdengo', ability = 'Immutable') {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame', seed: [4, 2, 3, 1] }, [
			[{ species, ability, moves: ['makeitrain', 'splash', 'nastyplot'] }],
			[{ species: 'Blissey', ability: 'No Ability', moves: ['splash', 'haze'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		battle.randomizer = damage => damage;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function damageMod(p, foe) {
		return battle.runEvent('ModifyDamage', foe, p, Dex.getActiveMove('watergun'), 100);
	}

	it('is limited to the five approved slots and keeps Good as Gold passive', () => {
		const assigned = Dex.species.all().filter(s => Object.values(s.abilities).includes('Immutable'));
		assert.deepEqual(assigned.map(s => s.id).sort(), ['cryogonal', 'gholdengo', 'klefki', 'persian', 'sableye']);
		assert.deepEqual(Dex.species.get('sableye').abilities, { 0: 'Immutable', 1: 'Last Laugh', H: 'Acquired Taste' });
		assert.deepEqual(Dex.species.get('sableye').passives, ['prankster']);
		assert.equal(Dex.species.get('persian').abilities[0], 'Immutable');
		assert.equal(Dex.species.get('cryogonal').abilities.H, 'Immutable');
		assert.equal(Dex.species.get('klefki').abilities[1], 'Immutable');
		assert.deepEqual(Dex.species.get('gholdengo').abilities, { 0: 'Rattled', 1: 'Magician', H: 'Immutable' });
		assert.deepEqual(Dex.species.get('gholdengo').passives, ['goodasgold']);
	});

	for (const ability of ['Immutable', 'Last Laugh']) {
		it('Mega Sableye gains Immutable once through Tome of Avarice from ' + ability, () => {
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[{ species: 'Sableye', ability, item: 'Sablenite', moves: ['splash'] }],
				[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
			]);
			battle.makeChoices('team 1', 'team 1');
			const p = battle.p1.active[0], foe = battle.p2.active[0];
			assert.equal(damageMod(p, foe), ability === 'Immutable' ? 80 : 100);
			battle.makeChoices('move splash mega', 'move splash');
			assert.equal(p.ability, 'tomeofavarice');
			for (const id of ['magicbounce', 'misalignedstars', 'immutable', 'clearbody']) {
				assert(p.hasAbilityOrPassive(id), id);
			}
			battle.boost({ spe: -1 }, p, foe, Dex.getActiveMove('icywind'));
			assert.equal(p.boosts.spe, 0);
			const move = Dex.getActiveMove('watergun');
			battle.runEvent('ModifyMove', p, foe, move, move);
			assert(move.ignorePositiveDefensive);
			assert.equal(damageMod(p, foe), 72);
			p.boosts.spa = -1;
			assert.equal(damageMod(p, foe), 90);
			p.clearBoosts();
			foe.setAbility('Divine Favor');
			assert.equal(damageMod(p, foe), 90);
		});
	}

	it('Make It Rain drops Sp. Atk and immediately removes protection until Haze', () => {
		const [p, foe] = setup();
		assert.equal(damageMod(p, foe), 80);
		// This seed makes the first 90%-accurate Make It Rain miss and the second connect.
		battle.makeChoices('move makeitrain', 'move splash');
		assert(battle.log.some(line => line.startsWith('|-miss|')));
		assert.equal(p.boosts.spa, 0);
		assert.equal(damageMod(p, foe), 80);
		battle.makeChoices('move makeitrain', 'move splash');
		assert.equal(p.boosts.spa, -1);
		assert.equal(damageMod(p, foe), 100);
		battle.makeChoices('move splash', 'move haze');
		assert.equal(p.boosts.spa, 0);
		assert.equal(damageMod(p, foe), 80);
		battle.makeChoices('move nastyplot', 'move splash');
		assert.equal(p.boosts.spa, 2);
		assert.equal(damageMod(p, foe), 100);
	});

	it('requires every stage to be neutral, including accuracy and evasion', () => {
		const [p, foe] = setup('Persian');
		for (const stat of Object.keys(p.boosts)) {
			for (const sign of [-1, 1]) {
				p.boosts[stat] = sign;
				assert.equal(damageMod(p, foe), 100, stat);
			}
			p.boosts[stat] = 0;
		}
		p.boosts.def = 1;
		p.boosts.spd = -1;
		assert.equal(damageMod(p, foe), 100);
	});

	it('keeps Clear Body even while the protection is down and respects suppression', () => {
		const [p, foe] = setup('Klefki');
		assert(p.hasAbility('clearbody'));
		p.boosts.spa = -1;
		battle.boost({ spe: -1 }, p, foe, Dex.getActiveMove('icywind'));
		assert.equal(p.boosts.spe, 0);
		p.clearBoosts();
		p.addVolatile('gastroacid', foe);
		assert.equal(damageMod(p, foe), 100);
		battle.boost({ spe: -1 }, p, foe, Dex.getActiveMove('icywind'));
		assert.equal(p.boosts.spe, -1);
	});

	for (const [move, stat] of [['tackle', 'def'], ['watergun', 'spd']]) {
		it(move + ' ignores positive but respects negative defensive stages after a self-drop', () => {
			const [p, foe] = setup('Persian');
			p.boosts.spa = -1;
			const hit = stage => {
				foe.boosts[stat] = stage;
				const before = foe.hp;
				battle.actions.useMove(Object.assign(Dex.getActiveMove(move), { willCrit: false }), p, { target: foe });
				const amount = before - foe.hp;
				foe.hp = foe.maxhp;
				return amount;
			};
			const normal = hit(0);
			assert(normal > 0);
			assert.equal(hit(3), normal);
			assert(hit(-2) > normal);
		});
	}
});
