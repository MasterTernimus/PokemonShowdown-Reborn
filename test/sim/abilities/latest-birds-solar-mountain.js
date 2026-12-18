'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Approved birds, Solar Power, Iron Mountain and Mega Banette', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(species = 'Mew', ability = 'No Ability', foe = 'Mew', foeAbility = 'No Ability') {
		const m = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle', 'doubleedge'] };
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...m, species, ability }, m],
			[{ ...m, species: foe, ability: foeAbility }, m],
		]);
		b.makeChoices('team 12', 'team 12');
		for (const s of b.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4800;
		b.randomChance = (n, d) => n >= d;
		return [b.p1.active[0], b.p2.active[0]];
	}
	for (const ability of ['Updraft', 'Gale Wings', 'Wind Power']) it('Pidgeot pairs passive Infiltrator with ' + ability, () => {
		const [p, q] = setup('Pidgeot', ability);
		assert.deepEqual(p.getPassives(), ['infiltrator']);
		assert.deepEqual(p.species.abilities, { 0: 'Updraft', 1: 'Gale Wings', H: 'Wind Power' });
		assert.deepEqual(Dex.species.get('pidgeotmega').passives, ['noguard']);
		const priority = () => b.runEvent('ModifyPriority', p, q, Dex.getActiveMove('airslash'), 0);
		p.hp = p.maxhp * 0.75;
		assert.equal(priority(), Number(ability === 'Gale Wings'));
		p.hp--;
		assert.equal(priority(), 0);
		p.hp = p.maxhp;
		q.addVolatile('substitute');
		const hp = q.hp;
		b.actions.useMove(Object.assign(Dex.getActiveMove('airslash'), { accuracy: true }), p, { target: q });
		assert(q.hp < hp);
	});
	it('Pelipper has passive Hydration, selectable Drizzle and retains Rain Courier', () => {
		const [p] = setup('Pelipper', 'Drizzle');
		assert.deepEqual(p.species.abilities, { 0: 'Accumulation', 1: 'Drizzle', H: 'Rain Courier' });
		assert.deepEqual(p.getPassives(), ['hydration']);
		assert.equal(b.field.weather, 'raindance');
		p.hp = 2400;
		p.setStatus('par', b.p2.active[0]);
		b.fieldEvent('Residual');
		assert.equal(p.status, '');
		assert.equal(p.hp, 2400);
	});
	for (const species of ['Electrode', 'Electrode-Hisui']) {
		it(species + ' keeps Battery and Aftermath without Solar Power or sun recoil', () => {
			const [p, q] = setup(species, 'Noble Conduit');
			assert(p.hasAbility('battery') && p.hasAbility('aftermath'));
			assert(!p.hasAbility('solarpower'));
			b.field.setWeather('sunnyday', p);
			const move = Dex.getActiveMove('psychic');
			assert.equal(b.runEvent('ModifyAtk', p, q, move, 100), 100);
			assert.equal(b.runEvent('ModifySpA', p, q, move, 100), 100);
			assert.equal(b.runEvent('BasePower', p, q, move, 100), 130);
			b.fieldEvent('Residual');
			assert.equal(p.hp, p.maxhp);
		});
	}
	for (const [species, ability] of [
		['Mew', 'Solar Power'],
		['Mew', 'Summer Renewal'],
		['Houndoom-Mega', 'Hellfire Eclipse'],
		['Houndoom-Mega', 'Solar Power'],
		['Sunflora-Mega', 'Solar Power'],
	])
		it(species + '/' + ability + ' solar offense and cost apply exactly once', () => {
			const [p, q] = setup(species, ability);
			b.field.setWeather('sunnyday', p);
			const move = Dex.getActiveMove('tackle');
			assert.equal(b.runEvent('ModifyAtk', p, q, move, 100), 150);
			assert.equal(b.runEvent('ModifySpA', p, q, move, 100), 150);
			const hp = p.hp;
			b.fieldEvent('Residual');
			assert.equal(hp - p.hp, 600);
			b.field.terrain = 'coldeclipseterrain';
			assert.equal(b.runEvent('ModifyAtk', p, q, move, 100), 100);
			assert.equal(b.runEvent('ModifySpA', p, q, move, 100), 100);
			const hp2 = p.hp;
			b.fieldEvent('Residual');
			assert.equal(p.hp, hp2);
		});
	it('Iron Mountain inherits Brute Force power and uses Stamina', () => {
		const [p, q] = setup('Aggron-Mega', 'Iron Mountain');
		assert(p.hasAbility('bruteforce'));
		assert(!p.hasAbility('suctioncups'));
		assert.deepEqual(p.getPassives(), ['filter']);
		const move = Dex.getActiveMove('doubleedge');
		assert.equal(b.runEvent('BasePower', p, q, move, 100), 120);
		b.field.terrain = 'chessboardterrain';
		assert.equal(b.runEvent('BasePower', p, q, move, 100), 144);
		b.boost({ atk: -1 }, p, q, Dex.getActiveMove('growl'));
		assert.equal(p.boosts.atk, -1);
		assert.notEqual(b.runEvent('DragOut', p, q, Dex.getActiveMove('roar')), null);
	});
	it('Iron Mountain prevents move recoil, not Life Orb or crash damage', () => {
		const [p, q] = setup('Aggron-Mega', 'Iron Mountain');
		b.actions.runMove(Dex.getActiveMove('doubleedge'), p, p.getLocOf(q));
		assert.equal(p.hp, p.maxhp);
		b.damage(100, p, p, Dex.items.get('lifeorb'));
		assert.equal(p.hp, p.maxhp - 100);
		b.damage(100, p, p, 'highjumpkick');
		assert.equal(p.hp, p.maxhp - 200);
	});
	it('Iron Mountain still clears only Spikes and Stealth Rock on entry/Mega', () => {
		const [p] = setup('Aggron-Mega', 'Iron Mountain');
		for (const event of ['SwitchIn', 'AfterMega']) {
			p.side.addSideCondition('spikes', p);
			p.side.addSideCondition('stealthrock', p);
			p.side.addSideCondition('toxicspikes', p);
			b.singleEvent(event, p.getAbility(), p.abilityState, p);
			assert(!p.side.sideConditions.spikes);
			assert(!p.side.sideConditions.stealthrock);
			assert(p.side.sideConditions.toxicspikes);
		}
	});
	it('Mega Banette Curse still damages but never heals its source', () => {
		const [p, q] = setup('Banette-Mega', 'Cursed Marionette');
		p.hp = 2400;
		b.actions.runMove(Dex.getActiveMove('tackle'), p, p.getLocOf(q));
		assert(!q.volatiles.curse);
		b.actions.useMove('growl', p, { target: q });
		assert(q.volatiles.curse);
		const hp = p.hp,
			foehp = q.hp;
		b.fieldEvent('Residual');
		assert.equal(p.hp, hp);
		assert.equal(foehp - q.hp, 600);
		assert.equal(p.getAbility().onAnyDamage, undefined);
	});
	it('Cursed Keepsake heals half the actual damage from its own ability curse', () => {
		const [p, q] = setup('Banette', 'Cursed Keepsake');
		p.hp = 2400;
		b.actions.useMove('watergun', q, { target: p });
		assert(q.volatiles.curse);
		const hp = p.hp,
			foehp = q.hp;
		b.fieldEvent('Residual');
		assert.equal(foehp - q.hp, 600);
		assert.equal(p.hp - hp, 300);
	});
	for (const hp of [1001, 200])
		it('Ghost Curse costs floor(maxHP/3), including lethal cost at ' + hp, () => {
			const [p, q] = setup('Gengar', 'No Ability');
			p.maxhp = p.baseMaxhp = 1001;
			p.hp = hp;
			b.actions.useMove('curse', p, { target: q });
			assert.equal(p.hp, Math.max(0, hp - 333));
			assert(q.volatiles.curse);
			const foehp = q.hp;
			b.fieldEvent('Residual');
			assert.equal(foehp - q.hp, 1200);
		});
	it('non-Ghost Curse keeps its stat changes and no HP cost', () => {
		const [p, q] = setup();
		b.actions.useMove('curse', p, { target: p });
		assert.equal(p.hp, 4800);
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.def, 1);
		assert.equal(p.boosts.spe, -1);
		assert(!q.volatiles.curse);
	});
	it('Cursed Keepsake keeps its existing cost exemption', () => {
		const [p, q] = setup('Banette', 'Cursed Keepsake');
		b.actions.useMove('curse', p, { target: q });
		assert.equal(p.hp, 4800);
		assert(q.volatiles.curse);
	});
});
