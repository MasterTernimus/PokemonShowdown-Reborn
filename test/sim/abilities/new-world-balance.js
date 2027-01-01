'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('New World balance', () => {
	let battle;
	afterEach(() => battle?.destroy());
	const mon = (species = 'Mew', ability = 'No Ability', item = '') =>
		({ species, ability, item, moves: ['splash', 'noretreat', 'closecombat', 'slash'] });
	function start(p, q = mon(), doubles = false) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [[p, mon()], [q, mon()]]);
		battle.randomizer = damage => damage;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function hit(id, p, q) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null });
		battle.actions.useMove(move, p, { target: q });
		const last = battle.activeMove || battle.lastMove;
		battle.clearActiveMove();
		return last;
	}
	it('switches into New World with the matching form and returns to Memory typing outside it', () => {
		battle = common.createBattle({}, [[mon(), mon('Silvally', 'RKS System', 'Fire Memory')], [mon()]]);
		battle.field.startTerrain('newworldterrain');
		const p = battle.p1.pokemon[1];
		battle.makeChoices('switch 2', 'move splash');
		assert.deepEqual(p.getTypes(), p.species.types);
		assert.equal(battle.log.filter(l => l.includes('typechange') && l.includes('RKS System')).length, 2);
		assert(battle.field.changeTerrain('starlightarenaterrain', p, Dex.moves.get('gravity')));
		battle.makeChoices('move splash', 'move splash');
		assert.deepEqual(p.getTypes(), ['Fire']);
		assert.equal(p.species.id, 'silvallyfire');
	});
	for (const item of ['', 'Fire Memory']) {
		it('rotates Silvally’s active type and matching form each New World turn with ' + (item || 'no item'), () => {
			const [p] = start(mon('Silvally', 'RKS System', item));
			battle.field.startTerrain('newworldterrain');
			for (let i = 0; i < 12; i++) {
				const old = p.getTypes()[0];
				battle.makeChoices('move splash', 'move splash');
				assert.notEqual(p.getTypes()[0], old, 'turn ' + i);
				assert.deepEqual(p.getTypes(), p.species.types);
				assert.equal(p.ability, 'rkssystem');
			}
		});
	}
	for (const [species, ability] of [['Noctowl', 'Duskilate'], ['Noctowl-Mega', 'Sacred Power']]) {
		for (const [field, type, bp] of [['', 'Dark', 130], ['newworldterrain', 'Dark', 225], ['holyterrain', 'Fairy', 225]]) {
			it(species + ' converts a Normal attack on ' + (field || 'neutral ground'), () => {
				const [p, q] = start(mon(species, ability));
				if (field) battle.field.startTerrain(field);
				const move = Dex.getActiveMove('hypervoice');
				battle.runEvent('ModifyType', p, q, move, move);
				assert.equal(move.type, type);
				assert.equal(battle.runEvent('BasePower', p, q, move, 100, true), bp);
			});
		}
	}
	it('allows Mold Breaker to pierce Immutable on a real attack', () => {
		const [p, q] = start(mon(), mon('Mew', 'Immutable'));
		const damage = () => {
			q.hp = q.maxhp;
			hit('tackle', p, q);
			return q.maxhp - q.hp;
		};
		const guarded = damage();
		p.setAbility('moldbreaker');
		const pierced = damage();
		assert(pierced > guarded);
		q.setAbility('noability');
		assert.equal(damage(), pierced);
	});
	it('retains the Divine Favor heal but reserves defense bypass for Verdict', () => {
		const [p, q] = start(mon('Gallade', 'Divine Favor'));
		const normal = Dex.getActiveMove('slash');
		battle.runEvent('ModifyMove', p, q, normal, normal);
		assert(!normal.ignorePositiveDefensive);
		p.hp = Math.ceil(p.maxhp / 2);
		battle.damage(10, p, q, Dex.getActiveMove('tackle'));
		assert.equal(p.hp, Math.ceil(p.maxhp / 2) - 10 + Math.floor(p.maxhp / 4));
		p.m.divineBlessings = 3;
		const verdict = Dex.getActiveMove('slash');
		battle.runEvent('ModifyMove', p, q, verdict, verdict);
		assert(verdict.ignorePositiveDefensive && verdict.ignoreScreens);
	});
	it('Mega Gallade uses one slicing boost even at full blessings', () => {
		const [p, q] = start(mon('Gallade-Mega', 'Sacred Edge'));
		for (const blessings of [1, 3]) {
			p.m.divineBlessings = blessings;
			const move = Dex.getActiveMove('psychocut');
			battle.runEvent('ModifyMove', p, q, move, move);
			assert.equal(!!move.verdict, blessings === 3);
			assert.equal(move.multihit || 1, blessings === 3 ? 2 : 1);
			const powers = (blessings === 3 ? [1, 2] : [1]).map(hit => {
				move.hit = hit;
				return battle.runEvent('BasePower', p, q, move, 100);
			});
			assert.deepEqual(powers, blessings === 3 ? [150, 15] : [150]);
		}
	});
	for (const doubles of [false, true]) {
		it('saves Dual Wield for the ready slice in ' + (doubles ? 'doubles' : 'singles'), () => {
			const [p, q] = start(mon('Gallade-Mega', 'Sacred Edge'), mon(), doubles);
			const ally = q.side.active[1], untouched = ally?.hp;
			q.hp = q.maxhp = q.baseMaxhp = 10000;
			const losses = [];
			const apply = q.damage.bind(q);
			q.damage = (amount, ...args) => {
				losses.push(amount);
				return apply(amount, ...args);
			};
			hit('slash', p, q);
			assert.equal(losses.length, 1);
			hit('slash', p, q);
			assert.equal(losses.length, 2);
			assert(p.volatiles.verdictready);
			hit('aurasphere', p, q);
			assert.equal(losses.length, 3);
			assert(p.volatiles.verdictready);
			hit('slash', p, q);
			assert.equal(losses.length, 5);
			assert(losses[4] < losses[3]);
			assert.equal(p.m.divineBlessings, 0);
			hit('slash', p, q);
			assert.equal(losses.length, 6);
			assert.equal(ally?.hp, untouched);
		});
	}
	it('United Front sets three-turn Reflect and allows a switch after No Retreat', () => {
		const [p, q] = start(mon('Falinks', 'Battle Armor'));
		assert.deepEqual(p.getPassives(), ['unitedfront']);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('brickbreak'), 100), 120);
		battle.makeChoices('move noretreat', 'move splash');
		assert.equal(p.side.sideConditions.reflect.duration, 2);
		assert.equal(p.boosts.atk, 1);
		battle.makeChoices('switch 2', 'move splash');
		assert(!p.isActive);
	});
	it('Phalanx Form supports only allies, resists forced switches and permits a voluntary switch', () => {
		const [p, q] = start(mon('Falinks-Mega', 'Phalanx Form'), mon(), true);
		const ally = battle.p1.active[1];
		const move = Dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('BasePower', ally, q, move, 100), 130);
		assert.equal(battle.runEvent('BasePower', p, q, move, 100), 100);
		assert.equal(battle.runEvent('ModifyDamage', q, ally, move, 100), 75);
		assert.equal(battle.runEvent('ModifyDamage', q, p, move, 100), 100);
		assert(!battle.runEvent('DragOut', p, q, Dex.getActiveMove('roar')));
		assert(!p.trapped);
	});
	it('United Front follows both active types, including after a type change', () => {
		const [p, q] = start(mon('Falinks-Mega', 'Phalanx Form'));
		assert.deepEqual(p.getPassives(), ['unitedfront']);
		const power = move => battle.runEvent('BasePower', p, q, Dex.getActiveMove(move), 100);
		assert.equal(power('ironhead'), 120);
		assert.equal(power('brickbreak'), 120);
		assert.equal(power('tackle'), 100);
		p.setType('Normal');
		assert.equal(power('tackle'), 120);
		assert.equal(power('brickbreak'), 100);
	});
	it('Mega Falinks clears drops first, breaks screens and pays Rank Break drops once', () => {
		const [p, q] = start(mon('Falinks-Mega', 'Phalanx Form'));
		p.setBoost({ atk: -2, spd: -1 });
		battle.makeChoices('move noretreat', 'move splash');
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.spd, 1);
		assert.equal(p.side.sideConditions.reflect.duration, 2);
		assert(!p.trapped);
		q.hp = q.maxhp = 3000;
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) q.side.addSideCondition(id, q);
		battle.makeChoices('move closecombat', 'move splash');
		assert(battle.log.some(l => l.includes('Rank Break')));
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) assert(!q.side.sideConditions[id]);
		assert.equal(p.boosts.def, 0);
		assert.equal(p.boosts.spd, 0);
	});
	it('uses 60/15/15 on a single foe, retains follow-up power on retarget in doubles', () => {
		const [p, q] = start(mon('Falinks-Mega', 'Phalanx Form'), mon(), true);
		const losses = [];
		const damage = q.damage.bind(q);
		q.damage = function (d, ...args) {
			losses.push(d);
			return damage(d, ...args);
		};
		q.hp = q.maxhp = 1000;
		hit('tackle', p, q);
		assert.equal(losses.length, 3);
		assert.equal(losses[1], losses[2]);
		assert(Math.abs(losses[0] / losses[1] - 4) < 0.3);
		q.hp = 1;
		const ally = q.side.active[1];
		hit('tackle', p, q);
		assert.equal(ally.maxhp - ally.hp, losses[1] * 2);
	});
});
