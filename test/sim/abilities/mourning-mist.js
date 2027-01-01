'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Mourning Mist, Heavenly Restriction and Unovan Samurott', () => {
	let battle;
	const mon = (species = 'Mew', ability = 'No Ability', item = '') =>
		({ species, ability, item, moves: ['tackle', 'quickattack', 'splash', 'watergun'] });
	function start(user, enemy = mon(), partner = mon(), doubles = false) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[user, partner, mon()], [enemy, mon(), mon()],
		]);
		battle.randomizer = n => n;
		battle.randomChance = (n, d) => n >= d;
		for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 2400;
		return [battle.p1.active[0], battle.p2.active[0], battle.p1.active[1]];
	}
	function hit(id, source, target) {
		const before = target.hp;
		battle.actions.useMove(Object.assign(Dex.getActiveMove(id), { willCrit: false, accuracy: true }), source, { target });
		battle.clearActiveMove();
		return before - target.hp;
	}
	afterEach(() => { battle?.destroy(); battle = null; });
	for (const [species, ability, scale, guard, heal] of [
		['Hatterene', 'Mourning Mist', 1050, 970, 150],
		['Hatterene-Gmax', 'Bewitching Majesty', 1150, 810, 300],
	]) {
		it(species + ' counts the correct side and heals the active team only once on a double KO', () => {
			const [user, foe, ally] = start(mon(species, ability), mon(), mon(), true);
			const damage = (a, b) => battle.runEvent('ModifyDamage', a, b, Dex.getActiveMove('tackle'), 1000);
			assert.equal(damage(user, foe), 1000);
			assert.equal(damage(foe, user), species === 'Hatterene-Gmax' ? 900 : 1000);
			user.hp = ally.hp = 1200;
			battle.p2.active[1].faint();
			battle.faintMessages();
			assert.equal(damage(user, foe), 1000);
			assert.equal(damage(foe, user), guard);
			assert.equal(user.hp, 1200 + heal);
			assert.equal(ally.hp, 1200 + heal);
			ally.faint();
			battle.faintMessages();
			assert.equal(user.hp, 1200 + heal);
			assert.equal(damage(user, foe), scale);
			battle.turn++;
			foe.faint();
			battle.faintMessages();
			assert.equal(user.hp, 1200 + 2 * heal);
		});
		it(species + ' keeps Magic Bounce and the correct priority protection', () => {
			const [user, foe] = start(mon(species, ability));
			hit('growl', foe, user);
			assert.equal(user.boosts.atk, 0);
			assert.equal(foe.boosts.atk, -1);
			assert.equal(hit('quickattack', foe, user) === 0, species === 'Hatterene-Gmax');
		});
	}
	for (const species of ['Bisharp', 'Passimian', 'Mienshao', 'Ceruledge']) {
		for (const item of ['', 'Leftovers']) {
			it(species + ' gains Defiant with ' + (item || 'no item') + ' only on opposing drops', () => {
				const [user, foe, ally] = start(mon(species, 'Heavenly Restriction', item), mon(), mon(), true);
				assert(!Object.values(user.species.abilities).includes('Defiant'));
				assert(user.hasAbility('defiant'));
				battle.boost({ def: -1 }, user, ally);
				battle.boost({ spd: -1 }, user, user);
				assert.equal(user.boosts.atk, 0);
				battle.boost({ def: -1 }, user, foe);
				assert.equal(user.boosts.atk, 2);
				assert.equal(hit('aquajet', foe, user) === 0, !item);
			});
		}
	}
	it('protects only the itemless holder against priority attacks and stops on item gain', () => {
		const [user, foe, ally] = start(mon('Mienshao', 'Heavenly Restriction'), mon(), mon(), true);
		assert.equal(hit('quickattack', foe, user), 0);
		assert(hit('quickattack', foe, ally) > 0);
		user.setItem('leftovers');
		assert(hit('quickattack', foe, user) > 0);
		user.takeItem();
		assert.equal(hit('quickattack', foe, user), 0);
	});
	it('only contact bypasses Wonder Guard, respects Protect and fails with a held item', () => {
		const [user, foe] = start(mon('Bisharp', 'Heavenly Restriction'), mon('Mew', 'Wonder Guard'));
		assert.equal(hit('watergun', user, foe), 0);
		assert(hit('tackle', user, foe) > 0);
		foe.addVolatile('protect');
		assert.equal(hit('tackle', user, foe), 0);
		foe.removeVolatile('protect');
		user.setItem('leftovers');
		assert.equal(hit('tackle', user, foe), 0);
	});
	it('respects Reflect, Light Screen and Aurora Veil even on itemless contact', () => {
		const [user, foe] = start(mon('Mienshao', 'Heavenly Restriction'));
		for (const [screen, id] of [['reflect', 'tackle'], ['lightscreen', 'drainingkiss'], ['auroraveil', 'tackle']]) {
			const full = hit(id, user, foe);
			foe.side.addSideCondition(screen, foe);
			assert(hit(id, user, foe) < full);
			user.setItem('leftovers');
			assert(hit(id, user, foe) < full);
			user.takeItem();
			foe.side.removeSideCondition(screen);
		}
	});
	it('Passimian receives the ability of a fallen partner in its active slot', () => {
		const [user, , ally] = start(mon('Passimian', 'Heavenly Restriction'), mon(), mon('Mew', 'Levitate'), true);
		assert.deepEqual(user.getPassives(), ['receiver']);
		ally.faint();
		battle.faintMessages();
		assert.equal(user.ability, 'levitate');
	});
	for (const fmt of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
		it(fmt + ' validates the four users and keeps Life Dew and Haze exclusive to Unovan Samurott', () => {
			const v = TeamValidator.get(fmt + '@@@Obtainable Moves, Obtainable Abilities');
			for (const name of ['Bisharp', 'Mienshao', 'Ceruledge', 'Passimian']) {
				assert.equal(v.validateSet({ species: name, ability: 'Heavenly Restriction', moves: ['protect'] }, {}), null);
			}
			for (const form of ['samurott', 'samurottalt', 'samurotthisui', 'samurotthisuialt']) {
				const p = Dex.species.get(form);
				const hisui = form.includes('hisui');
				assert.equal(p.bst, 560);
				assert.deepEqual(Object.values(p.baseStats), hisui ?
					[95, 115, 90, 100, 75, 85] : [95, 100, 95, 105, 90, 75]);
				for (const move of ['lifedew', 'haze']) {
					const errors = v.validateSet({ species: p.name, ability: 'Shogun Stance', moves: [move] }, {});
					assert.equal(!!errors, hisui, form + ' ' + move);
				}
			}
		});
	}
});
