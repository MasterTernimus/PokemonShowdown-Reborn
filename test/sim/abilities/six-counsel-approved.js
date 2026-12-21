'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
function start(ability, species = 'Mew', mode = 'singles', foeAbility = 'No Ability') {
	const p = { species, ability, moves: ['splash', 'tackle', 'protect'] },
		f = { species: 'Mew', ability: foeAbility, moves: ['splash', 'tackle', 'protect'] };
	const team = [p, { ...f, ability: 'No Ability' }, { ...f, ability: 'No Ability' }],
		other = [{ ...f }, { ...f }, { ...f }];
	battle = common.createBattle(
		mode === 'multi' ?
			{ gameType: 'multi' } :
			{
				formatid:
						mode === 'ffa' ?
							'gen9freeforall4pmistyfieldadrienn' :
							mode === 'doubles' ?
								'gen9nofielddoublesbattle' :
								'gen9nofieldsinglesgame',
			},
		['ffa', 'multi'].includes(mode) ? [team, other, other, other] : [team, other]
	);
	if (battle.requestState === 'teampreview') battle.makeChoices(...battle.sides.map(() => 'team 123'));
	battle.field.terrain = '';
	battle.randomizer = x => x;
	battle.randomChance = (n, d) => n >= d;
	for (const side of battle.sides)
		for (const mon of side.active) mon.hp = mon.maxhp = mon.baseMaxhp = 4000;
	return [battle.p1.active[0], battle.p2.active[0]];
}
function use(p, t, id, patch = {}) {
	battle.clearActiveMove();
	const m = battle.dex.getActiveMove(id);
	Object.assign(m, { accuracy: true, willCrit: false, secondaries: null }, patch);
	battle.actions.useMove(m, p, { target: t });
	battle.clearActiveMove();
	return m;
}
function screen(t, id) {
	t.side.addSideCondition(id, t, battle.dex.moves.get(id));
}
function switchBack(p) {
	const choices = battle.sides.map(s => (s === p.side ? 'switch 3' : 'move splash'));
	battle.makeChoices(...choices);
	choices[p.side.n] = 'switch ' + (p.side.pokemon.indexOf(p) + 1);
	battle.makeChoices(...choices);
	return p;
}
describe('Six approved Counsel and Psychic follow-ups', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('has exact replacements and preserves named alternatives and other variants', () => {
		for (const [id, slots] of Object.entries({
			sableye: { 0: 'Immutable', 1: 'Last Laugh', H: 'Acquired Taste' },
			togekiss: { 0: 'Void Omen', 1: 'Pixilate', H: 'Fortunate Wing' },
			malamar: { 0: 'Contrary', 1: 'Neutralization', H: 'Disorienting Mind' },
			oranguru: { 0: 'Wise Counsel', 1: 'Primal Tactics', H: 'Symbiosis', S: "Witch's Counsel" },
			raichualola: { 0: 'Static', 1: 'Telepathy', H: 'Mind Current' },
		}))
			assert.deepEqual(Dex.species.get(id).abilities, slots);
		for (const id of ['malamarmega', 'raichu', 'raichumegax', 'raichumegay'])
			assert(
				!Object.values(Dex.species.get(id).abilities).some(a =>
					['Mind Current', 'Disorienting Mind'].includes(a)
				)
			);
		const m = require('../../../dist/sim/custom-calculator').calculatorMetadata();
		for (const id of ['malamar', 'oranguru', 'raichualola'])
			assert.deepEqual(
				m.species.find(s => s.name === Dex.species.get(id).name).abilities,
				Dex.species.get(id).abilities
			);
	});
	it('Last Laugh keeps its earned payoff without applying Torment', () => {
		const [p, t] = start('Last Laugh', 'Sableye');
		battle.makeChoices('move tackle', 'move splash');
		assert(!t.volatiles.torment);
		assert(!p.volatiles.lastlaughtormentspent);
		assert.equal(t.m.lastCompletedActionTurn, battle.turn - 1);
	});
	it('Last Laugh ignores newly switched and not-yet-acted targets', () => {
		const [p, t] = start('Last Laugh', 'Sableye');
		battle.makeChoices('move tackle', 'switch 3');
		assert(!battle.p2.active[0].volatiles.torment);
		assert(!p.volatiles.lastlaughtormentspent);
		p.boosts.spe = 6;
		battle.makeChoices('move tackle', 'move splash');
		assert(!battle.p2.active[0].volatiles.torment);
		assert(!p.volatiles.lastlaughtormentspent);
	});
	it('Last Laugh retains late-action bypass and once-turn 1/8 healing', () => {
		const [p, t] = start('Last Laugh', 'Sableye');
		p.hp = 2000;
		t.addVolatile('substitute');
		const sub = t.volatiles.substitute.hp;
		use(p, t, 'tackle');
		assert.equal(p.hp, 2500);
		assert.equal(t.volatiles.substitute.hp, sub);
		use(p, t, 'tackle');
		assert.equal(p.hp, 2500);
		assert(!t.volatiles.torment);
	});
	it('Last Laugh healing requires damage and switching preserves the revised package', () => {
		const [p, t] = start('Last Laugh', 'Sableye');
		p.hp = 2000;
		t.addVolatile('protect');
		use(p, t, 'tackle');
		assert.equal(p.hp, 2000);
		t.removeVolatile('protect');
		use(p, t, 'tackle', { accuracy: 0 });
		assert.equal(p.hp, 2000);
		use(p, t, 'tackle');
		assert.equal(p.hp, 2500);
		assert(!t.volatiles.torment);
		assert(!p.volatiles.lastlaughtormentspent);
		switchBack(p);
		assert.equal(p.ability, 'lastlaugh');
	});
	it('Fortunate Wing retains crit stage and gives one combined Safeguard/confusion reward', () => {
		const [p, t] = start('Fortunate Wing', 'Togekiss', 'doubles'),
			a = p.adjacentAllies()[0];
		assert.equal(battle.runEvent('ModifyCritRatio', p, t, battle.dex.getActiveMove('tackle'), 1), 2);
		a.addVolatile('confusion', a);
		use(p, t, 'tackle');
		assert(a.volatiles.confusion);
		assert(!p.side.sideConditions.safeguard);
		use(p, t, 'tackle', { willCrit: true });
		assert(!a.volatiles.confusion);
		assert.equal(p.side.sideConditions.safeguard.duration, 5);
		a.addVolatile('confusion', a);
		use(p, t, 'tackle', { willCrit: true });
		assert(a.volatiles.confusion);
	});
	it('Fortunate Wing preserves the use when crits are blocked and keeps a longer Safeguard', () => {
		const [p, t] = start('Fortunate Wing', 'Togekiss', 'doubles', 'Shell Armor'),
			a = p.adjacentAllies()[0];
		a.addVolatile('confusion', a);
		use(p, t, 'tackle', { willCrit: true });
		assert(!p.abilityState.used);
		assert(a.volatiles.confusion);
		t.setAbility('No Ability');
		p.side.addSideCondition('safeguard', p);
		p.side.sideConditions.safeguard.duration = 8;
		use(p, t, 'tackle', { willCrit: true });
		assert.equal(p.side.sideConditions.safeguard.duration, 8);
		assert(!a.volatiles.confusion);
	});
	it('Disorienting Mind retains Infiltrator and reapplies Torment after eligible Psychic HP damage', () => {
		const [p, t] = start('Disorienting Mind', 'Malamar');
		t.addVolatile('substitute');
		screen(t, 'lightscreen');
		const hp = t.hp,
			sub = t.volatiles.substitute.hp;
		use(p, t, 'psychic');
		assert(t.hp < hp);
		assert.equal(t.volatiles.substitute.hp, sub);
		assert(t.volatiles.torment);
		assert(!p.volatiles.disorientingmindspent);
		t.removeVolatile('torment');
		use(p, t, 'psychic');
		assert(t.volatiles.torment);
		const m = battle.dex.getActiveMove('tackle');
		battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, t);
		assert(m.infiltrates);
	});
	it('Disorienting Mind does not spend on other types, miss, Protect or Psychic immunity', () => {
		const [p, t] = start('Disorienting Mind', 'Malamar');
		use(p, t, 'tackle');
		use(p, t, 'psychic', { accuracy: 0 });
		t.addVolatile('protect');
		use(p, t, 'psychic');
		t.removeVolatile('protect');
		t.setType('Dark');
		use(p, t, 'psychic');
		assert(!p.volatiles.disorientingmindspent);
		t.setType('Normal');
		use(p, t, 'psychic');
		assert(t.volatiles.torment);
	});
	it('Disorienting Mind respects Torment eligibility rather than forcing the volatile', () => {
		const [p, t] = start('Disorienting Mind', 'Malamar');
		t.addVolatile('dynamax');
		use(p, t, 'psychic');
		assert(!t.volatiles.torment);
		assert(!p.volatiles.disorientingmindspent);
	});
	for (const ability of ['Wise Counsel', 'Mind Current'])
		it(ability + ' retains full Inner Focus', () => {
			const [p, t] = start(ability);
			assert(!p.addVolatile('flinch', t));
			battle.boost({ atk: -1 }, p, t, battle.dex.abilities.get('intimidate'));
			assert.equal(p.boosts.atk, 0);
		});
	function prepareInstruct() {
		const [p, t] = start('Wise Counsel', 'Oranguru', 'doubles'),
			a = p.adjacentAllies()[0];
		a.lastMove = battle.dex.getActiveMove('tackle');
		a.lastMoveTargetLoc = 1;
		a.addVolatile('confusion', a);
		battle.queue.clear();
		return [p, t, a];
	}
	it('Wise Counsel cures before exactly one ordinary Instruct repeat is queued', () => {
		const [p, t, a] = prepareInstruct();
		use(p, a, 'instruct');
		assert(!a.volatiles.confusion);
		assert(p.volatiles.wisecounselspent);
		const actions = battle.queue.list.filter(x => x.choice === 'move' && x.pokemon === a);
		assert.equal(actions.length, 1);
		const hp = t.hp;
		battle.runAction(battle.queue.shift());
		assert(t.hp < hp);
		a.addVolatile('confusion', a);
		use(p, a, 'instruct');
		assert(a.volatiles.confusion);
	});
	it('Wise Counsel does not cleanse or spend on failed Instruct or a non-ally', () => {
		const [p, t, a] = prepareInstruct();
		a.lastMove = null;
		use(p, a, 'instruct');
		assert(a.volatiles.confusion);
		assert(!p.volatiles.wisecounselspent);
		assert.equal(battle.queue.list.length, 0);
		a.lastMove = battle.dex.getActiveMove('instruct');
		use(p, a, 'instruct');
		assert(a.volatiles.confusion);
		assert(!p.volatiles.wisecounselspent);
		t.lastMove = battle.dex.getActiveMove('tackle');
		t.lastMoveTargetLoc = 1;
		use(p, t, 'instruct');
		assert(!p.volatiles.wisecounselspent);
	});
	it('Wise Counsel respects protection and no-PP failure', () => {
		const [p, t, a] = prepareInstruct();
		a.addVolatile('protect');
		use(p, a, 'instruct');
		assert(a.volatiles.confusion);
		assert(!p.volatiles.wisecounselspent);
		a.removeVolatile('protect');
		a.getMoveData('tackle').pp = 0;
		use(p, a, 'instruct');
		assert(a.volatiles.confusion);
		assert(!p.volatiles.wisecounselspent);
		assert.equal(battle.queue.list.length, 0);
	});
	function completed(p, t, id, patch = {}) {
		battle.clearActiveMove();
		const m = battle.dex.getActiveMove(id);
		Object.assign(m, { accuracy: true, willCrit: false, secondaries: null }, patch);
		battle.actions.useMove(m, p, { target: t });
		const actual = battle.activeMove;
		battle.runEvent('AfterMove', p, t, actual);
		battle.clearActiveMove();
		return actual;
	}
	it('Mind Current grants Charge after completion, once per entry, including Substitute damage', () => {
		const [p, t] = start('Mind Current', 'Raichu-Alola');
		t.addVolatile('substitute');
		completed(p, t, 'psychic');
		assert(p.volatiles.charge);
		assert(p.volatiles.mindcurrentspent);
		completed(p, t, 'thunderbolt');
		assert(!p.volatiles.charge);
		completed(p, t, 'psychic');
		assert(!p.volatiles.charge);
	});
	it('Mind Current does not spend on failed, immune or non-Psychic attacks', () => {
		const [p, t] = start('Mind Current', 'Raichu-Alola');
		completed(p, t, 'tackle');
		completed(p, t, 'psychic', { accuracy: 0 });
		t.addVolatile('protect');
		completed(p, t, 'psychic');
		t.removeVolatile('protect');
		t.setType('Dark');
		completed(p, t, 'psychic');
		assert(!p.volatiles.mindcurrentspent);
		assert(!p.volatiles.charge);
		t.setType('Normal');
		completed(p, t, 'psychic');
		assert(p.volatiles.charge);
	});
	it('Mind Current adds Charge only after all hits and cannot consume the newly granted Charge', () => {
		const [p, t] = start('Mind Current', 'Raichu-Alola');
		const seen = [];
		const old = battle.actions.getDamage;
		battle.actions.getDamage = function (...args) {
			seen.push(!!p.volatiles.charge);
			return old.apply(this, args);
		};
		completed(p, t, 'psychic', { multihit: 2 });
		assert(seen.length >= 2);
		assert(seen.every(x => !x));
		assert(p.volatiles.charge);
	});

	it('Mind Current survives the triggering Electric/Psychic move and only empowers the next Electric move', () => {
		const [p, t] = start('Mind Current', 'Raichu-Alola');
		completed(p, t, 'thunderbolt', { types: ['Electric', 'Psychic'] });
		assert(p.volatiles.charge);
		assert(p.volatiles.mindcurrentspent);
		completed(p, t, 'thunderbolt');
		assert(!p.volatiles.charge);
	});
	it('Mind Current works through an actual queued action and resets on switch', () => {
		const [p, t] = start('Mind Current', 'Raichu-Alola');
		p.moveSlots[1] = { ...p.moveSlots[1], id: 'psychic', move: 'Psychic' };
		battle.makeChoices('move psychic', 'move splash');
		assert(p.volatiles.charge);
		switchBack(p);
		assert(!p.volatiles.mindcurrentspent);
		assert(!p.volatiles.charge);
	});
	it('Mind Current grants Charge when a delayed Psychic attack finishes, not when scheduled', () => {
		const [p, t] = start('Mind Current', 'Raichu-Alola');
		completed(p, t, 'futuresight');
		assert(!p.volatiles.charge);
		t.side.removeSlotCondition(t, 'futuremove');
		assert(p.volatiles.charge);
		assert(p.volatiles.mindcurrentspent);
	});
	it('Fortunate Wing includes active allies in Multi and excludes enemies in Free-for-All', () => {
		for (const mode of ['multi', 'ffa']) {
			const [p, t] = start('Fortunate Wing', 'Togekiss', mode);
			for (const mon of battle.getAllActive()) if (mon !== p) mon.addVolatile('confusion', mon);
			use(p, t, 'tackle', { willCrit: true });
			for (const mon of battle.getAllActive())
				if (mon !== p) assert.equal(!!mon.volatiles.confusion, !mon.isAlly(p));
			battle.destroy();
			battle = null;
		}
	});

	it('Fortunate Wing does not repeat its entry reward after an ability restart', () => {
		const [p, t] = start('Fortunate Wing', 'Togekiss', 'doubles'),
			a = p.adjacentAllies()[0];
		use(p, t, 'tackle', { willCrit: true });
		a.addVolatile('confusion', a);
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		use(p, t, 'tackle', { willCrit: true });
		assert(a.volatiles.confusion);
	});
	it('Palafin Hero entry grants no healing at low or high HP', () => {
		const [p, t] = start('Zero to Hero', 'Palafin-Hero', 'doubles'),
			a = p.adjacentAllies()[0];
		for (const hp of [1000, 2000, 3000]) {
			p.hp = a.hp = hp;
			const bench = p.side.pokemon[2],
				before = bench.hp;
			battle.runEvent('SwitchIn', p);
			assert.equal(p.hp, hp);
			assert.equal(a.hp, hp);
			assert.equal(bench.hp, before);
		}
	});
	it('Palafin passive keeps transformation, Fighting STAB and survival without ally protection', () => {
		const [p, t] = start('Zero to Hero', 'Palafin', 'doubles'),
			a = p.adjacentAllies()[0];
		battle.runEvent('SwitchOut', p);
		assert.equal(p.species.id, 'palafinhero');
		assert.equal(
			battle.runEvent('ModifySTAB', p, t, battle.dex.getActiveMove('closecombat'), 1),
			1.5
		);
		assert.equal(
			battle.runEvent('ModifyDamage', t, a, battle.dex.getActiveMove('tackle'), 1000),
			1000
		);
		p.hp = 100;
		assert.equal(battle.runEvent('Damage', p, t, battle.dex.getActiveMove('tackle'), 1000), 99);
		assert.equal(battle.runEvent('Damage', p, t, battle.dex.getActiveMove('tackle'), 1000), 1000);
	});
});
