'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const {Dex} = require('../../../dist/sim');

describe('Trace and Skill Swap passive transfers', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	const mon = (species, ability) => ({species, ability, moves: ['skillswap', 'splash']});
	function setup(left, right) {
		const bench = mon('Mew', 'No Ability');
		battle = common.createBattle([[left, bench], [right, bench]]);
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('Trace gains the same opponent’s ability and passive, keeps its own, and resets on leaving', () => {
		const [holder, foe] = setup(mon('Dragonair', 'Trace'), mon('Metang', 'Analytic'));
		assert.equal(holder.ability, 'analytic');
		assert.deepEqual(holder.getPassives(), ['marvelscale', 'clearbody']);
		assert.deepEqual(foe.getPassives(), ['clearbody']);
		battle.boost({atk: -1}, holder, foe, Dex.moves.get('growl'));
		assert.equal(holder.boosts.atk, 0);
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(holder.ability, 'trace');
		assert.deepEqual(holder.getPassives(), ['marvelscale']);
	});
	it('copies an entry passive once even when the copied ability has the same ID', () => {
		const [holder, foe] = setup(mon('Dragonair', 'Trace'), mon('Scizor-Mega', 'Intimidate'));
		assert.equal(holder.ability, 'intimidate');
		assert.equal(holder.getPassives().filter(id => id === 'intimidate').length, 1);
		assert.equal(foe.getPassives()[0], 'intimidate');
		assert.equal(foe.boosts.atk, -1);
	});
	it('Skill Swap exchanges the whole kit including traced extras and both sides restore independently', () => {
		const [p, q] = setup(mon('Dragonair', 'Trace'), mon('Metang', 'Analytic'));
		assert(p.setAbility('Own Tempo'));
		battle.makeChoices('move skillswap', 'move splash');
		assert.equal(p.ability, 'analytic'); assert.deepEqual(p.getPassives(), ['clearbody']);
		assert.equal(q.ability, 'owntempo'); assert.deepEqual(q.getPassives(), ['marvelscale', 'clearbody']);
		battle.makeChoices('switch 2', 'move splash');
		assert.deepEqual(p.getPassives(), ['marvelscale']); assert.equal(p.ability, 'trace');
		assert.deepEqual(q.getPassives(), ['marvelscale', 'clearbody']);
		battle.makeChoices('move splash', 'switch 2');
		assert.deepEqual(q.getPassives(), ['clearbody']); assert.equal(q.ability, 'analytic');
	});
	it('trades an empty passive list and restores a lost defensive effect', () => {
		const [p, q] = setup(mon('Metang', 'Analytic'), mon('Rattata', 'Own Tempo'));
		assert.equal(q.getPassives().length, 0);
		battle.makeChoices('move skillswap', 'move splash');
		assert.equal(p.getPassives().length, 0); assert.deepEqual(q.getPassives(), ['clearbody']);
		battle.boost({def: -1}, p, q, Dex.moves.get('leer'));
		battle.boost({def: -1}, q, p, Dex.moves.get('leer'));
		assert.equal(p.boosts.def, -1); assert.equal(q.boosts.def, 0);
		battle.makeChoices('move skillswap', 'move splash');
		assert.deepEqual(p.getPassives(), ['clearbody']); assert.equal(q.getPassives().length, 0);
	});
	it('leaves both kits intact when a transfer is blocked', () => {
		const [p, q] = setup(mon('Dragonair', 'Hydration'), mon('Metang', 'Analytic'));
		q.setItem('abilityshield');
		battle.makeChoices('move skillswap', 'move splash');
		assert.equal(q.ability, 'analytic'); assert.deepEqual(q.getPassives(), ['clearbody']);
		assert.equal(p.ability, 'hydration'); assert.deepEqual(p.getPassives(), ['marvelscale']);
	});
	it('Storm Scales protects the first super-effective HP hit of each entry', () => {
		const [p, q] = setup(mon('Gyarados', 'Moxie'), mon('Mew', 'Own Tempo'));
		const rock = Dex.getActiveMove('rockthrow');
		p.getMoveHitData(rock).typeMod = 1;
		const incoming = () => battle.runEvent('Damage', p, q, rock, 100);
		p.setAbility('Storm Scales');
		battle.actions.useMove('tackle', q, {target: p});
		assert.equal(incoming(), 75);
		p.addVolatile('substitute');
		p.volatiles.substitute.hp = 500;
		battle.actions.useMove({...rock, accuracy: true}, q, {target: p});
		assert.equal(incoming(), 75);
		p.removeVolatile('substitute');
		battle.randomizer = value => value;
		const rockHit = () => {
			const hp = p.hp;
			battle.actions.useMove({...rock, accuracy: true, willCrit: false}, q, {target: p});
			return hp - p.hp;
		};
		p.hp = p.baseMaxhp = p.maxhp = 4000;
		const guarded = rockHit();
		assert.equal(incoming(), 100);
		const unguarded = rockHit();
		assert(guarded > 0 && Math.abs(guarded - unguarded * 0.75) <= 1);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(incoming(), 75);
	});
	it('Mega Gyarados spends Dread Wake on direct contact once per entry', () => {
		const [p, q] = setup({...mon('Gyarados', 'Moxie'), item: 'Gyaradosite'}, mon('Mew', 'Own Tempo'));
		battle.makeChoices('move splash mega', 'move splash');
		assert.deepEqual(p.getPassives(), ['dreadwake']);
		q.hp = q.maxhp = q.baseMaxhp = 5000;
		const hit = name => battle.actions.useMove(Dex.getActiveMove(name), p, {target: q});
		hit('watergun');
		assert.equal(q.boosts.spa, 0);
		hit('bite'); hit('bite');
		assert.equal(q.boosts.spa, -1);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		hit('bite');
		assert.equal(q.boosts.spa, -2);
	});
	it('Pupitar absorbs a Ground hit and recovers one quarter HP with every selectable ability', () => {
		for (const ability of Object.values(Dex.species.get('pupitar').abilities)) {
			const [p] = setup(mon('Pupitar', ability), {species: 'Mew', ability: 'Own Tempo', moves: ['earthpower']});
			p.hp = Math.floor(p.maxhp / 2);
			const before = p.hp;
			battle.makeChoices('move splash', 'move earthpower');
			assert.equal(p.hp, before + Math.floor(p.maxhp / 4), ability);
			battle.destroy();
			battle = null;
		}
	});
	it('rejects a protected passive before transferring either ability', () => {
		const [p, q] = setup(mon('Dragonair', 'Hydration'), mon('Metang', 'Analytic'));
		q.swappedPassives = ['multitype'];
		battle.makeChoices('move skillswap', 'move splash');
		assert.equal(p.ability, 'hydration');
		assert.deepEqual(p.getPassives(), ['marvelscale']);
		assert.equal(q.ability, 'analytic');
		assert.deepEqual(q.getPassives(), ['multitype']);
	});
	it('Winged Wraith bypasses Substitute and gives critical hits on poisoned foes at normal priority', () => {
		const [p, q] = setup(mon('Crobat', 'Winged Wraith'), mon('Mew', 'Own Tempo'));
		q.setStatus('psn'); const move = Dex.getActiveMove('airslash');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert(move.infiltrates);
		assert(battle.runEvent('ModifyCritRatio', p, q, move, 0) >= 3);
		assert.equal(battle.runEvent('ModifyPriority', p, q, move, 0), 0);
	});
	it('every first and middle stage in the ten pseudo-legendary lines has a distinct passive', () => {
		for (const id of ['dratini', 'dragonair', 'larvitar', 'pupitar', 'bagon', 'shelgon', 'beldum', 'metang',
			'gible', 'gabite', 'deino', 'zweilous', 'goomy', 'sliggoo', 'sliggoohisui', 'jangmoo', 'hakamoo',
			'dreepy', 'drakloak', 'frigibax', 'arctibax']) {
			const s = Dex.species.get(id);
			assert.equal(s.passives.length, 1, id);
			const choices = Object.values(s.abilities).map(name => Dex.abilities.get(name).id);
			assert(!choices.includes(s.passives[0]), id);
		}
	});
});
