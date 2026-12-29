'use strict';

const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Immutable', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });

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

	for (const ability of ['Divine Favor', 'Sacred Edge', 'Phalanx Form', 'Hollow Hero']) {
		it(ability + ' takes 10% less only at zero stages and trades damage bypasses with Immutable', () => {
			const [p, foe] = setup('Mew', ability);
			assert.equal(damageMod(p, foe), 90);
			for (const stat of Object.keys(p.boosts)) {
				for (const sign of [-1, 1]) {
					p.boosts[stat] = sign;
					assert.equal(damageMod(p, foe), 100, stat);
				}
				p.boosts[stat] = 0;
			}
			assert.equal(damageMod(p, foe), 90);
			foe.setAbility('Immutable');
			assert.equal(damageMod(p, foe), 100);
			assert.equal(damageMod(foe, p), 100);
			foe.setAbility('No Ability');
			p.addVolatile('gastroacid', foe);
			assert.equal(damageMod(p, foe), 100);
		});
	}

	it('combines the personal and super-effective guards multiplicatively', () => {
		const [p, foe] = setup('Mew', 'Divine Favor');
		const attack = Dex.getActiveMove('shadowball');
		p.getMoveHitData(attack).typeMod = 1;
		assert.equal(battle.runEvent('ModifyDamage', foe, p, attack, 1000), 675);
		p.boosts.spe = 1;
		assert.equal(battle.runEvent('ModifyDamage', foe, p, attack, 1000), 750);
	});

	it('blocks crits and phazing until a stage changes, even in doubles', () => {
		const mon = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'roar', 'frostbreath'] };
		battle = common.createBattle({ gameType: 'doubles' }, [
			[{ ...mon, ability: 'Immutable' }, mon, mon], [mon, mon],
		]);
		const [p, ally] = battle.p1.active;
		const attack = Dex.getActiveMove('frostbreath');
		assert.equal(battle.runEvent('CriticalHit', p, null, attack), false);
		assert.equal(battle.runEvent('CriticalHit', ally, null, attack), true);
		battle.makeChoices('move splash, move splash', 'move roar 1, move splash');
		assert.equal(battle.p1.active[0], p);
		assert(battle.log.some(line => line.includes('ability: Immutable')));
		p.boosts.spa = -1;
		assert.equal(battle.runEvent('CriticalHit', p, null, attack), true);
		p.clearBoosts();
		assert.equal(battle.runEvent('CriticalHit', p, null, attack), false);
		p.boosts.atk = 1;
		battle.makeChoices('move splash, move splash', 'move roar 1, move splash');
		assert.notEqual(battle.p1.active[0], p);
	});

	it('is limited to the four approved slots and keeps Good as Gold passive', () => {
		const assigned = Dex.species.all().filter(s => Object.values(s.abilities).includes('Immutable'));
		assert.deepEqual(assigned.map(s => s.id).sort(), ['cryogonal', 'gholdengo', 'klefki', 'sableye']);
		assert.deepEqual(Dex.species.get('sableye').abilities, { 0: 'Immutable', 1: 'Last Laugh', H: 'Acquired Taste' });
		assert.deepEqual(Dex.species.get('sableye').passives, ['prankster']);
		assert.equal(Dex.species.get('persian').abilities[0], 'Merchant of Death');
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
			assert.equal(damageMod(p, foe), ability === 'Immutable' ? 75 : 100);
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
			assert.equal(damageMod(p, foe), 68);
			assert.equal(battle.runEvent('CriticalHit', p, null, move), false);
			assert.equal(battle.runEvent('DragOut', p, foe, Dex.getActiveMove('roar')), null);
			p.boosts.spa = -1;
			assert.equal(damageMod(p, foe), 90);
			p.clearBoosts();
			foe.setAbility('Divine Favor');
			assert.equal(damageMod(p, foe), 90);
		});
	}

	it('Make It Rain drops Sp. Atk and immediately removes protection until Haze', () => {
		const [p, foe] = setup();
		assert.equal(damageMod(p, foe), 75);
		// This seed makes the first 90%-accurate Make It Rain miss and the second connect.
		battle.makeChoices('move makeitrain', 'move splash');
		assert(battle.log.some(line => line.startsWith('|-miss|')));
		assert.equal(p.boosts.spa, 0);
		assert.equal(damageMod(p, foe), 75);
		battle.makeChoices('move makeitrain', 'move splash');
		assert.equal(p.boosts.spa, -1);
		assert.equal(damageMod(p, foe), 100);
		battle.makeChoices('move splash', 'move haze');
		assert.equal(p.boosts.spa, 0);
		assert.equal(damageMod(p, foe), 75);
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
		assert.equal(battle.runEvent('CriticalHit', p, null, Dex.getActiveMove('slash')), true);
		assert.equal(battle.runEvent('DragOut', p, foe, Dex.getActiveMove('roar')), true);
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
