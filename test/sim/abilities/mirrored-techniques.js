'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Mirrored techniques and Mega Pressure', () => {
	let battle, p, q;
	afterEach(() => battle?.destroy());
	function start(ability, species = 'Mew', doubles = false) {
		const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'watergun', 'ember', 'tackle'] };
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[{ ...filler, ability, species }, filler], [filler, filler],
		]);
		p = battle.p1.active[0];
		q = battle.p2.active[0];
		battle.randomizer = n => n;
		for (const mon of battle.getAllActive()) {
			mon.baseMaxhp = mon.maxhp = 8000;
			mon.hp = 4000;
		}
	}
	function hit(id, user = p, target = q, options = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, options);
		const hp = target.hp;
		battle.actions.useMove(move, user, { target });
		battle.clearActiveMove();
		return hp - target.hp;
	}
	function swap(stage) {
		battle.makeChoices('switch 2', 'move 1');
		if (stage) assert.equal(p.getSwitchRequestData().bankedPressure, stage);
		battle.makeChoices('switch 2', 'move 1');
		assert.equal(p, battle.p1.active[0]);
	}
	it('assigns Limitless directly to six species and keeps Shrine unassigned', () => {
		assert.deepEqual(Dex.species.get('wyrdeer').abilities, {
			0: 'Intimidate',
			1: 'Magic Guard',
			H: 'Limitless',
		});
		for (const mon of Dex.species.all()) {
			const choices = Object.values(mon.abilities);
			assert(!choices.includes('Malevolent Shrine'), mon.name);
			assert.equal(choices.includes('Limitless'), ['wyrdeer', 'golduck', 'bronzong', 'claydol', 'xatu', 'alakazam', 'alakazamalt'].includes(mon.id), mon.name);
		}
		start('Limitless', 'Wyrdeer');
		hit('psyshieldbash');
		hit('psychic');
		assert(p.volatiles.infinityready);
	});
	for (const [species, slot, ability, other, reduced] of [
		['Lucario', 1, 'insight', 'ultrainstinct', 70],
		['Metagross', 0, 'coldlogic', 'forewarn', 80],
	]) {
		it(species + ' retains Convergence, awakening Infinity only after Mega Evolution', () => {
			const mega = Dex.species.get(species + '-Mega');
			const base = Dex.species.get(species).abilities[slot];
			assert.equal(base, 'Convergence');
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[{ species, ability: base, item: mega.requiredItem, moves: ['tackle', 'watergun'] }],
				[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
			]);
			battle.makeChoices('team 1', 'team 1');
			p = battle.p1.active[0];
			q = battle.p2.active[0];
			q.maxhp = q.hp = 8000;
			assert(!p.hasAbility('limitless'));
			hit('tackle');
			hit('watergun');
			assert(!p.volatiles.infinityready);
			assert(battle.actions.runMegaEvo(p));
			assert.equal(p.ability, ability);
			assert(p.hasAbility(other) && p.hasAbility('limitless') && p.hasAbility('convergence'));
			assert(p.volatiles.infinityready);
			assert.equal(hit('watergun', q, p, { damage: 100 }), reduced / 2);
			assert(p.volatiles.limitlessready);
			assert.equal(hit('watergun', q, p, { damage: 100 }), species === 'Lucario' ? 100 : reduced);
			hit('tackle');
			assert(!p.volatiles.limitlessready && !p.volatiles.limitlessphysical);
			hit('watergun');
			hit('tackle');
			assert(p.volatiles.infinityready);
		});
	}
	it('uses Convergence and halves one entire attack per charge even across switches', () => {
		start('Limitless');
		assert(p.hasAbilityOrPassive('keeneye'));
		const ordinary = hit('tackle');
		assert(p.volatiles.limitlessphysical);
		hit('tackle');
		swap();
		assert(p.volatiles.limitlessphysical);
		hit('watergun');
		assert(p.volatiles.infinityready);
		assert.equal(hit('watergun', q, p, { damage: 40, multihit: 3 }), 60);
		assert(p.volatiles.limitlessready);
		swap();
		assert(p.volatiles.limitlessready);
		assert.equal(hit('watergun', q, p, { damage: 40 }), 40);
		q.side.addSideCondition('reflect', q);
		q.setBoost({ def: 4 });
		assert(Math.abs(hit('tackle') - ordinary * 1.3) <= 1);
		assert(!p.volatiles.limitlessready && !p.volatiles.limitlessphysical);
		hit('watergun');
		hit('tackle');
		assert.equal(hit('watergun', q, p, { damage: 40 }), 20);
	});
	for (const [ability, species] of [
		['Limitless', 'Claydol'], ['Insight', 'Lucario-Mega'], ['Cold Logic', 'Metagross-Mega'],
	]) {
		it(ability + ' boosts the charged hit by 30% in doubles', () => {
			start(ability, species, true);
			const regular = hit('watergun');
			hit('tackle');
			assert(p.volatiles.infinityready);
			assert(Math.abs(hit('watergun') - regular * 1.3) <= 2);
			assert(!p.volatiles.infinityready);
		});
	}
	for (const first of ['slash', 'tackle']) {
		it('charges Shrine starting with ' + first + ' and pierces Substitute only on release', () => {
			start('Malevolent Shrine');
			const ordinary = hit(first);
			hit(first);
			assert(!p.volatiles.shrineready);
			hit(first === 'slash' ? 'tackle' : 'slash');
			assert(p.volatiles.shrineready);
			swap();
			hit('splash', p, p);
			assert(p.volatiles.shrineready);
			q.setBoost({ def: 6 });
			q.addVolatile('substitute');
			const sub = q.volatiles.substitute.hp;
			const damage = hit(first, p, q, { accuracy: 0 });
			assert(Math.abs(damage - ordinary * 1.5) <= 1, damage + ' from ' + ordinary);
			assert.equal(q.volatiles.substitute.hp, sub);
			assert(!p.volatiles.shrineready && !p.volatiles.shrineslice && !p.volatiles.shrineother);
			assert.equal(hit('tackle'), 0);
			assert(p.volatiles.shrineother);
		});
	}
	for (const ability of ['Malevolent Shrine', 'Limitless']) {
		it(ability + ' only charges on hits and follows its own spending rule on Protect', () => {
			start(ability);
			q.addVolatile('protect');
			hit('slash');
			q.removeVolatile('protect');
			hit('watergun');
			const key = ability === 'Limitless' ? 'infinityready' : 'shrineready';
			assert(!p.volatiles[key]);
			hit('slash');
			assert(p.volatiles[key]);
			q.addVolatile('protect');
			assert.equal(hit('tackle'), 0);
			assert.equal(!!p.volatiles[key], ability === 'Limitless');
		});
	}
	it('Greed Gospel drains only recorded moves once per entry without a second meter', () => {
		start('Tome of Avarice', 'Sableye-Mega');
		hit('watergun', q, p, { multihit: 3 });
		assert(!p.volatiles.forbiddenknowledgecharge);
		const pp = q.moveSlots.map(m => m.pp);
		hit('bite');
		assert.deepEqual(q.moveSlots.map(m => m.pp), pp);
		hit('powergem');
		assert.deepEqual(q.moveSlots.map((m, i) => pp[i] - m.pp), [0, 2, 0, 0]);
		hit('ember', q, p);
		assert(!p.volatiles.forbiddenknowledgeready);
		hit('powergem');
		assert.deepEqual(q.moveSlots.map((m, i) => pp[i] - m.pp), [0, 2, 0, 0]);
		swap();
		const reentry = q.moveSlots.map(m => m.pp);
		hit('powergem');
		assert.deepEqual(q.moveSlots.map((m, i) => reentry[i] - m.pp), [0, 2, 2, 0]);
	});
	it('Devotion counts spread targets separately and heals active allies on release', () => {
		start('Void Voice', 'Gardevoir-Mega-Alt', true);
		const ally = battle.p1.active[1];
		hit('dazzlinggleam');
		assert(p.volatiles.devotionready);
		assert.equal(ally.hp, 4000);
		hit('fairywind');
		assert.equal(ally.hp, 5000);
		assert.equal(p.side.sideConditions.safeguard.duration, 3);
	});
	it('Threefold Ruin banks a single charge per multihit attack', () => {
		start('Expiration', 'Hydreigon-Mega');
		hit('dragonclaw', p, q, { multihit: 3 });
		swap(1);
		assert(p.volatiles.threefoldruincharge);
		hit('darkpulse');
		assert(p.volatiles.threefoldruinready);
	});
});
