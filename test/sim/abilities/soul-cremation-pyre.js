'use strict';
const assert = require('assert').strict,
	common = require('../../common');
describe('Soul Cremation', () => {
	let b;
	afterEach(() => b?.destroy());
	it('does not gain Berserk boosts on Mega Evolution or crossing half HP in Dragon’s Den', () => {
		b = common.createBattle({ formatid: 'gen9dragonsden' }, [
			[{ species: 'Chandelure', ability: 'Soul Siphon', item: 'Chandelurite', moves: ['splash'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]);
		b.makeChoices('team 1', 'team 1');
		b.makeChoices('move splash mega', 'move splash');
		const holder = b.p1.active[0], foe = b.p2.active[0];
		assert.equal(holder.species.id, 'chandeluremega');
		for (const id of ['soulsiphon', 'flamebody', 'worldinashes', 'cursedbody']) {
			assert(holder.hasAbilityOrPassive(id), id);
		}
		assert(!holder.hasAbilityOrPassive('berserk'));
		assert.deepEqual([holder.boosts.atk, holder.boosts.spa], [0, 0]);
		const hit = Object.assign(b.dex.getActiveMove('watergun'), { damage: Math.ceil(holder.maxhp / 2), willCrit: false });
		b.actions.runMove(hit, foe, foe.getLocOf(holder), { externalMove: true });
		assert(holder.hp > 0 && holder.hp <= holder.maxhp / 2);
		assert.deepEqual([holder.boosts.atk, holder.boosts.spa], [0, 0]);
	});
	function setup(ffa = false) {
		const p = { species: 'Mew', ability: 'Soul Cremation', moves: ['splash'] },
			t = { species: 'Blissey', ability: 'No Ability', moves: ['splash'] };
		const teams = ffa ? [[p], [t], [t], [t]] : [[p], [t, t]];
		b = common.createBattle(
			{ formatid: ffa ? 'gen9freeforall4pmistyfieldadrienn' : 'gen9nofieldsinglesgame' },
			teams
		);
		b.makeChoices(...teams.map(x => 'team ' + (x.length === 2 ? '12' : '1')));
		if (ffa) b.field.changeTerrain('factoryterrain', b.p1.active[0]);
		for (const side of b.sides.slice(1)) side.active[0].setType('Psychic');
		return [b.p1.active[0], b.p2.active[0]];
	}
	function hit(p, t, extra = {}) {
		const m = b.dex.getActiveMove('shadowball');
		Object.assign(
			m,
			{ accuracy: true, willCrit: false, basePower: 5, secondaries: undefined },
			extra
		);
		b.actions.useMove(m, p, { target: t });
	}
	it('limits burned-foe SpD drops across multihits and all FFA targets', () => {
		const [p, t] = setup(true);
		for (const side of b.sides.slice(1)) side.active[0].setStatus('brn');
		hit(p, t, { multihit: 3 });
		assert.equal(t.boosts.spd, -1);
		hit(p, b.p3.active[0]);
		assert.equal(b.p3.active[0].boosts.spd, 0);
		b.turn++;
		hit(p, b.p3.active[0]);
		assert.equal(b.p3.active[0].boosts.spd, -1);
	});
	it('heals once at end of turn for multiple foes taking burn damage, separately from drain', () => {
		const [p, t] = setup(true);
		p.hp = 1;
		hit(p, t, { basePower: 200 });
		const afterDrain = p.hp;
		for (const side of b.sides.slice(2))
			b.damage(10, side.active[0], side.active[0], b.dex.conditions.get('brn'));
		assert.equal(p.hp, afterDrain);
		b.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp - afterDrain, Math.floor(p.baseMaxhp / 8));
	});
	it('does not drop a KO target or heal from prevented burn damage', () => {
		const [p, t] = setup();
		t.setStatus('brn');
		t.hp = 1;
		hit(p, t);
		assert.equal(t.boosts.spd, 0);
		const u = b.p2.pokemon[1];
		u.isActive = true;
		u.setAbility('Magic Guard');
		p.hp = 100;
		b.damage(10, u, u, b.dex.conditions.get('brn'));
		b.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp, 100);
	});
	it('respects suppression and healing block on its holder', () => {
		const [p, t] = setup();
		t.setStatus('brn');
		p.addVolatile('gastroacid');
		p.hp = 100;
		hit(p, t);
		b.damage(10, t, t, b.dex.conditions.get('brn'));
		assert.equal(t.boosts.spd, 0);
		assert.equal(p.abilityState.burnTurn, undefined);
		p.removeVolatile('gastroacid');
		b.damage(10, t, t, b.dex.conditions.get('brn'));
		p.addVolatile('healblock');
		b.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp, 100);
	});
	it('keeps full Flame Body field behavior', () => {
		const [p, t] = setup();
		b.field.setTerrain('coldeclipseterrain', p);
		b.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(p.boosts.def, 0);
		assert.equal(p.boosts.spd, 0);
		let probability;
		b.randomChance = (n, d) => {
			probability = [n, d];
			return false;
		};
		const m = b.dex.getActiveMove('tackle');
		b.singleEvent('DamagingHit', p.getAbility(), p.abilityState, p, t, m, 1);
		assert.equal(probability, undefined);
		b.field.changeTerrain('volcanicterrain', p);
		b.singleEvent('DamagingHit', p.getAbility(), p.abilityState, p, t, m, 1);
		assert.deepEqual(probability, [6, 10]);
		b.field.changeTerrain('infernaleclipseterrain', p);
		b.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(p.boosts.def, 1);
		assert.equal(p.boosts.spd, 1);
	});
	for (const [species, ability, heals] of [
		['Chandelure', 'World in Ashes', false],
		['Chandelure', 'World in Ashes', false],
		['Chandelure', 'Soul Siphon', true],
		['Chandelure', 'Cursed Collection', false],
		['Chandelure-Mega', 'Soul Cremation', true],
	]) it(species + ' with ' + ability + ' handles two burned foes in doubles', () => {
		const set = (species, ability) => ({ species, ability, moves: ['splash'] });
		const foe = set('Mew', 'No Ability');
		b = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [[set(species, ability), foe], [foe, foe]]);
		b.makeChoices('team 12', 'team 12');
		const holder = b.p1.active[0];
		if (holder.species.id !== b.dex.species.get(species).id) holder.formeChange(species, null, true);
		assert.equal(holder.getAbility().name, ability);
		assert(Object.values(holder.species.abilities).includes(ability));
		const move = b.dex.getActiveMove('shadowball');
		b.runEvent('ModifyMove', holder, b.p2.active[0], move, move);
		assert.equal(move.infiltrates, true);
		for (const target of b.p2.active) assert(target.setStatus('brn'));
		holder.hp = 1;
		b.makeChoices('move splash, move splash', 'move splash, move splash');
		assert.equal(holder.hp, 1 + (heals ? Math.floor(holder.baseMaxhp / 8) : 0));
		const opposing = b.p2.active[0];
		b.runEvent('DamagingHit', opposing, holder, move, 5);
		b.runEvent('DamagingHit', opposing, holder, move, 5);
		assert.equal(opposing.boosts.spd, heals ? -1 : 0);
		assert(!holder.hasAbilityOrPassive('berserk'));
		holder.hp = Math.floor(holder.maxhp / 2) + 1;
		b.actions.runMove('watergun', b.p2.active[0], b.p2.active[0].getLocOf(holder), { externalMove: true });
		assert(holder.hp > 0);
		assert.equal(holder.boosts.atk, 0);
		assert.equal(holder.boosts.spa, 0);
	});
});
