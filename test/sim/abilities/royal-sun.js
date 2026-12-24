'use strict';
const assert = require('assert').strict;
const common = require('../../common');
describe('Royal Sun full components', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function start(item = '') {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Pyroar-Mega', ability: 'Royal Sun', item, moves: ['tackle'] }],
			[{ species: 'Mew', ability: 'No Ability', item: 'Sitrus Berry', moves: ['tackle'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('does not charge or bank High Noon on sunny Fire hits and switches', () => {
		const pyroar = { species: 'Pyroar-Mega', ability: 'Royal Sun', moves: ['ember'] };
		const backup = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[pyroar, backup], [backup]]);
		battle.makeChoices('team 12', 'team 1');
		const holder = battle.p1.active[0];
		battle.field.setWeather('sunnyday', holder);
		battle.p2.active[0].hp = battle.p2.active[0].maxhp = 2000;
		battle.makeChoices('move ember', 'move splash');
		battle.makeChoices('move ember', 'move splash');
		assert(!holder.volatiles.highnoonready && !holder.volatiles.pridecharge);
		battle.makeChoices('switch 2', 'move splash');
		assert(!holder.getSwitchRequestData().bankedPressure);
		battle.makeChoices('switch 2', 'move splash');
		assert(!holder.volatiles.highnoonready && !holder.volatiles.pridecharge);
		holder.hp = 10;
		battle.makeChoices('move ember', 'move splash');
		assert.equal(holder.hp, 10);
		assert(!holder.volatiles.highnoonready);
	});
	it('keeps Unnerve and Supreme Overlord without summoning sunlight', () => {
		const [p] = start('Heat Rock');
		assert.equal(battle.field.weather, '');
		for (const id of ['supremeoverlord', 'unnerve']) assert(p.hasAbility(id));
		const components = require('../../../dist/data/ability-components').AbilityComponents.royalsun;
		assert.deepEqual(components, ['supremeoverlord', 'unnerve']);
		assert.deepEqual(p.getPassives(), ['firemane']);
		assert(!p.hasAbility('drought')); assert(!p.hasAbility('flamebody'));
	});
	it('keeps the capped local power scaling and all fallen thresholds, without repeated stat boosts', () => {
		const [p, foe] = start();
		const move = battle.dex.getActiveMove('tackle');
		for (const n of [0, 1, 2, 4, 5, 6]) {
			p.side.totalFainted = n;
			assert.equal(battle.runEvent('BasePower', p, foe, move, 100), 100 + 10 * Math.min(5, n));
		}
		p.side.totalFainted = 2;
		battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, move, p, foe);
		assert(move.infiltrates);
		p.side.totalFainted = 4;
		assert(!p.addVolatile('flinch', foe));
		p.side.totalFainted = 5;
		p.hp = 100;
		const hp = p.hp;
		battle.damage(10, p, p, battle.dex.conditions.get('brn'));
		assert.equal(p.hp, hp - 10);
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp, hp - 10 + Math.floor(p.baseMaxhp / 4));
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.spa, 0);
	});
	it('prevents opposing Berries and field seeds while Royal Sun is active', () => {
		const [p, foe] = start();
		foe.hp = 1;
		assert(!foe.eatItem());
		for (const id of ['elementalseed', 'telluricseed', 'magicalseed', 'syntheticseed']) {
			assert.equal(battle.runEvent('UseItem', foe, null, null, battle.dex.items.get(id)), false);
		}
		p.setAbility('No Ability');
		assert(foe.eatItem());
	});
	it('applies Fire Mane once alongside Supreme Overlord and leaves non-Fire power alone', () => {
		const [p, foe] = start();
		for (const [count, fire, normal] of [[0, 150, 100], [5, 225, 150]]) {
			p.side.totalFainted = count;
			assert.equal(battle.runEvent('BasePower', p, foe, battle.dex.getActiveMove('ember'), 100), fire);
			assert.equal(battle.runEvent('BasePower', p, foe, battle.dex.getActiveMove('tackle'), 100), normal);
		}
	});
	it('stacks Fire Mane with Flower Garden from stage 3 without advancing it or setting sun', () => {
		const [p, foe] = start();
		battle.field.startTerrain('flowergarden1');
		for (let stage = 1; stage <= 5; stage++) {
			if (stage > 1) battle.field.changeTerrain('flowergarden' + stage, null, null, true);
			for (const fallen of [0, 5]) {
				p.side.totalFainted = fallen;
				const power = battle.runEvent('BasePower', p, foe, battle.dex.getActiveMove('ember'), 800);
				assert.equal(power, (stage >= 3 ? 1800 : 1200) * (fallen ? 1.5 : 1));
			}
			assert.equal(battle.field.terrain, 'flowergarden' + stage);
			assert.equal(battle.field.weather, '');
		}
	});
	it('restores the Speed of the two lines, including Void forms', () => {
		const { Dex } = require('../../../dist/sim');
		for (const [name, speed] of [['Pyroar', 106], ['Houndoom', 95], ['Houndoom-Void', 95]]) {
			const base = Dex.species.get(name), mega = Dex.species.get(name + '-Mega');
			assert.equal(base.baseStats.spe, speed);
			assert.equal(mega.baseStats.spe, speed + 20);
			assert.equal(mega.bst - base.bst, 100);
		}
	});
});
