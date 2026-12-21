'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Seviper ability split', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function set(species, ability = 'No Ability', item = '') {
		return { species, ability, item, moves: ['splash', 'poisontail', 'poisonfang', 'tackle'] };
	}
	function start(ability, item = '', doubles = false) {
		const formatid = doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame';
		battle = common.createBattle({ formatid }, [
			[set('Seviper', ability, item), set('Mew'), set('Chansey')],
			[set('Snorlax'), set('Mew'), set('Blissey')],
		]);
		if (battle.requestState === 'teampreview') battle.makeChoices('team 123', 'team 123');
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function use(source, target, id, extras = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extras);
		battle.actions.useMove(move, source, { target });
		battle.clearActiveMove();
	}
	it('sets the slots, preserves old ability imports and keeps the separate Venam move', () => {
		assert.deepEqual(Dex.species.get('seviper').abilities, {
			0: 'Infiltrator',
			1: 'Whiplash',
			H: "Venam's Strike",
			S: 'Bloodstained Smile',
		});
		for (const id of ['seviper', 'sevipermega']) assert.deepEqual(Dex.species.get(id).passives, ['rivalmalice']);
		assert.equal(Dex.abilities.get("Venam's Kiss").id, 'venamsstrike');
		assert.equal(Dex.moves.get("Venam's Kiss").id, 'venamskiss');
	});
	for (const ability of ['Infiltrator', 'Whiplash', "Venam's Strike", 'Bloodstained Smile']) {
		it(ability + ' gets one Strong Jaw boost from Rival Malice', () => {
			const [p, q] = start(ability);
			assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('crunch'), 100), 150);
			assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 100);
		});
	}
	it('sets Poison Tail power, crit stage and secondary, doubling against major status', () => {
		const [p, q] = start('Whiplash');
		const move = Dex.getActiveMove('poisontail');
		assert.equal(p.boosts.accuracy, 0);
		assert.equal(move.basePowerCallback.call(battle, p, q, move), 60);
		q.setStatus('par'); assert.equal(move.basePowerCallback.call(battle, p, q, move), 120);
		assert.deepEqual(move.secondaries, [{ chance: 40, status: 'tox' }]);
		assert.equal(move.critRatio, 2);
		assert.equal(battle.runEvent('ModifyCritRatio', p, q, move, move.critRatio), 3);
		assert.equal(battle.runEvent('BasePower', p, q, move, 60), 90);
	});
	it('tracks poisoned foes with one Speed boost and clears the indicator after switching', () => {
		const [p, q] = start('Bloodstained Smile', '', true);
		const ally = battle.p1.active[1], second = battle.p2.active[1];
		const speed = () => battle.runEvent('ModifySpe', p, null, null, 100);
		ally.setStatus('psn'); assert.equal(speed(), 100);
		q.setStatus('tox'); second.setStatus('psn');
		battle.eachEvent('Update'); battle.eachEvent('Update');
		assert.equal(speed(), 150); assert(p.volatiles.rivalmaliceactive);
		assert.equal(battle.log.filter(l => l.includes('|-start|') && l.includes('|Rival Malice')).length, 1);
		q.cureStatus(); battle.eachEvent('Update'); assert.equal(speed(), 150);
		battle.makeChoices('move splash, move splash', 'move splash, switch 3');
		assert.equal(speed(), 100); assert(!p.volatiles.rivalmaliceactive);
		assert(battle.log.some(l => l.includes('|-end|') && l.includes('|Rival Malice')));
	});
	it('uses passive Shed Skin once with any selected ability', () => {
		const [p] = start('Whiplash');
		p.hp = 40;
		p.maxhp = 400;
		p.setStatus('brn');
		battle.randomChance = () => true;
		battle.fieldEvent('Residual');
		assert.equal(p.status, ''); assert.equal(p.hp, 140);
	});
	it('drains Poison damage and applies three turns of Heal Block to previously poisoned targets on any hit', () => {
		const [p, q] = start("Venam's Strike");
		q.setType('Steel');
		q.hp = q.maxhp = 1500;
		p.hp = 50;
		p.maxhp = 800;
		const poison = Dex.getActiveMove('poisontail');
		battle.runEvent('ModifyMove', p, q, poison, poison);
		assert.equal(q.runEffectiveness(poison), 1);
		use(p, q, 'poisontail', { damage: 120, secondaries: null });
		assert.equal(p.hp, 90); assert.equal(q.hp, 1380);
		assert.equal(q.status, ''); assert(!q.volatiles.healblock);
		assert(q.setStatus('tox', p, Dex.moves.get('poisontail')));
		use(p, q, 'tackle', { damage: 90 });
		assert.equal(p.hp, 90); assert.equal(q.volatiles.healblock.duration, 3);
	});
	it('converts Poison Fang on Mega Evolution and gives Drake Fang its bite and Venam effects', () => {
		const [p, q] = start('Bloodstained Smile', 'Sevipite');
		battle.makeChoices('move splash mega', 'move splash');
		assert.equal(p.species.id, 'sevipermega'); assert.equal(p.moveSlots[2].id, 'drakefang');
		const m = Dex.getActiveMove('drakefang');
		assert.equal(m.type, 'Dragon'); assert.equal(m.basePower, 85);
		assert.deepEqual(m.secondaries, [{ chance: 30, status: 'tox' }, { chance: 10, volatileStatus: 'flinch' }]);
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 150);
		assert.equal(battle.runEvent('ModifyCritRatio', p, q, m, 1), 2);
		q.setType('Steel'); battle.runEvent('ModifyMove', p, q, m, m); assert.equal(q.runEffectiveness(m), 1);
		assert(!m.breaksProtect);
		q.setStatus('psn', p, m); p.hp = 1; q.hp = q.maxhp = 1000;
		use(p, q, 'drakefang', { damage: 90, secondaries: null });
		assert.equal(p.hp, 31); assert.equal(q.volatiles.healblock.duration, 3);
	});
});
