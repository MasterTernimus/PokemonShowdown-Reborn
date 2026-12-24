'use strict';
const assert = require('assert').strict,
	common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { passiveEffect, passiveState } = require('../../../dist/sim/species-passives');
let battle;
function setup(ability = "Conqueror's Will", species = 'Kingambit', doubles = false) {
	const mon = { species, ability, moves: ['splash', 'tackle', 'kowtowcleave'] },
		foe = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
		[mon, { ...foe }, { ...foe }],
		[{ ...foe }, { ...foe }],
	]);
	if (battle.requestState === 'teampreview') battle.makeChoices();
	battle.field.terrain = '';
	return [battle.p1.active[0], battle.p2.active[0]];
}
function power(p, q) {
	return battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 1000);
}
function entry(p) {
	battle.singleEvent(
		'SwitchIn',
		passiveEffect(battle, 'supremeoverlord'),
		passiveState(p, 'supremeoverlord'),
		p
	);
}
describe('Kingambit Supreme Overlord extraction', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('Colourless King gets flinch protection only at four fallen allies', () => {
		const [p, foe] = setup('Colourless King');
		assert(!p.hasAbilityOrPassive('innerfocus'));
		for (const count of [0, 3, 4]) {
			p.side.totalFainted = count;
			assert.equal(!!p.addVolatile('flinch', foe), count < 4);
			p.removeVolatile('flinch');
		}
	});
	it('keeps Supreme Overlord passive alongside hidden Colourless King', () => {
		const [p] = setup();
		assert.deepEqual(p.getPassives(), ['supremeoverlord']);
		assert.deepEqual(Dex.species.get('kingambit').abilities, {
			0: 'Defiant',
			1: "Conqueror's Will",
			H: 'Colourless King',
		});
		assert.deepEqual(
			require('../../../dist/data/ability-components').AbilityComponents.conquerorswill,
			['unnerve']
		);
		assert(!p.hasAbility('supremeoverlord'));
		assert(p.hasAbilityOrPassive('supremeoverlord'));
		for (const key of ['fallen', 'onAnyFaint', 'onBasePower', 'onTryAddVolatile', 'onDamage'])
			assert.equal(Dex.abilities.get('conquerorswill')[key], undefined, key);
		assert(Dex.abilities.get('conquerorswill').onModifyMove);
	});
	for (const ability of [
		'Defiant',
		'Royal Decree',
		"Conqueror's Will",
		'Supreme Overlord',
		'Apex Bond',
		'Tyrant Domain',
		'Royal Sun',
		"Hegemon's Will",
	])
		for (const n of [2, 4, 5, 8])
			it(ability + ' has exactly one passive multiplier at ' + n, () => {
				const [p, q] = setup(ability);
				p.side.totalFainted = n;
				assert.equal(power(p, q), 1000 + 100 * Math.min(5, n));
			});
	it('keeps 2/4/5 effects under active suppression', () => {
		const [p, q] = setup();
		p.addVolatile('gastroacid', q);
		p.side.totalFainted = 2;
		const move = Dex.getActiveMove('tackle');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert(move.infiltrates);
		p.side.totalFainted = 4;
		assert(!p.addVolatile('flinch', q));
		p.hp = 1;
		p.side.totalFainted = 5;
		entry(p);
		assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 4));
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.spa, 0);
		assert.equal(power(p, q), 1500);
		assert.equal(battle.runEvent('Damage', p, q, Dex.conditions.get('brn'), 100), 100);
	});
	it('updates on a real ally faint and awards quarter heal once', () => {
		const [p, q] = setup("Conqueror's Will", 'Kingambit', true),
			ally = battle.p1.active[1];
		p.side.totalFainted = 4;
		p.hp = 1;
		p.boosts.atk = -3;
		p.boosts.accuracy = -1;
		p.boosts.spd = 2;
		ally.faint(q, Dex.getActiveMove('tackle'));
		battle.faintMessages();
		assert.equal(p.side.totalFainted, 5);
		assert.equal(p.passiveStates.supremeoverlord.fallen, 5);
		assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 4));
		assert.equal(p.boosts.accuracy, -1);
		assert.equal(p.boosts.spd, 2);
		p.boosts.accuracy = -2;
		assert.equal(p.boosts.atk, -3);
		entry(p);
		assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 4));
		assert.equal(p.boosts.accuracy, -2);
		assert.equal(p.boosts.atk, -3);
	});
	it('ability swaps, copied packages and restarts cannot reset the passive entry budget', () => {
		const [p, q] = setup();
		p.hp = 1;
		p.side.totalFainted = 5;
		entry(p);
		assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 4));
		p.hp = 1;
		const state = p.passiveStates.supremeoverlord;
		for (const ability of ['Supreme Overlord', 'Tyrant Domain', "Conqueror's Will", 'Defiant']) {
			p.setAbility(ability);
			battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
			entry(p);
			assert.equal(p.boosts.atk, 0);
			assert.equal(power(p, q), 1500);
			assert.equal(p.passiveStates.supremeoverlord, state);
			assert.equal(p.hp, 1);
		}
	});
	it('switching cannot repeat the one-time recovery', () => {
		const [p] = setup();
		p.hp = 1;
		p.side.totalFainted = 5;
		entry(p);
		assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 4));
		p.hp = 1;
		const old = p.passiveStates.supremeoverlord;
		battle.actions.switchIn(p.side.pokemon[1], 0);
		battle.actions.switchIn(p, 0);
		entry(p);
		assert.notEqual(p.passiveStates.supremeoverlord, old);
		assert.equal(p.hp, 1);
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.spa, 0);
	});
	it('Transform acquires the form passive but copied Conqueror alone does not', () => {
		const [p, q] = setup('No Ability', 'Mew');
		q.formeChange('Kingambit');
		p.hp = 1;
		p.side.totalFainted = 5;
		assert(p.transformInto(q));
		assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 4));
		assert(p.getPassives().includes('supremeoverlord'));
		assert.equal(p.boosts.atk, 0);
		assert.equal(power(p, q), 1500);
	});
	it('copying Conqueror onto Mew grants no Supreme Overlord', () => {
		const [p, q] = setup();
		q.setAbility("Conqueror's Will", p);
		q.side.totalFainted = 5;
		assert(!q.getPassives().includes('supremeoverlord'));
		assert.equal(power(q, p), 1000);
		assert.equal(q.boosts.atk, 0);
	});
	for (const ability of [
		'Supreme Overlord',
		'Apex Bond',
		'Tyrant Domain',
		'Royal Sun',
	])
		it('preserves ' + ability + ' on nonpassive species', () => {
			const [p, q] = setup(ability, 'Mew');
			p.side.totalFainted = 5;
			assert.equal(power(p, q), 1500);
			p.hp = 1;
			battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
			battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
			assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 4));
		});
	const users = Dex.species.all().filter(s => s.exists && Object.values(s.abilities).includes('Supreme Overlord'));
	it('checks direct Supreme Overlord users including base Haxorus', () => {
		assert(users.some(s => s.id === 'haxorus'));
	});
	for (const [species, ability] of [
		...users.map(s => [s.name, 'Supreme Overlord']),
		['Kingambit', "Conqueror's Will"], ['Haxorus-Mega', "Hegemon's Will"],
		['Garchomp-Battle-Bond', 'Apex Bond'], ['Tyrantrum-Mega', 'Tyrant Domain'], ['Pyroar-Mega', 'Royal Sun'],
	]) {
		it(species + ' only heals without changing stat stages when last standing', () => {
			const [p, q] = setup(ability, species, true);
			const ally = p.side.active[1];
			p.side.totalFainted = 4;
			p.side.pokemonLeft = 2;
			p.hp = 1;
			p.clearBoosts();
			p.boosts.spe = -2;
			p.boosts.def = 2;
			ally.faint(q, Dex.getActiveMove('tackle'));
			battle.faintMessages();
			assert.equal(p.side.pokemonLeft, 1);
			assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 4));
			assert.equal(p.boosts.atk, 0);
			assert.equal(p.boosts.spa, 0);
			assert.equal(p.boosts.spe, -2);
			assert.equal(p.boosts.def, 2);
			assert(!battle.log.some(line => /^\|-boost\|p1a: .*\|(atk|spa)\|.*Supreme Overlord/.test(line)));
		});
	}
	it('does not repeat the last-ally recovery or restore drops on Mega Evolution', () => {
		const [p, q] = setup('Supreme Overlord', 'Haxorus', true);
		p.setItem('Haxorite');
		p.canMegaEvo = battle.actions.canMegaEvo(p);
		p.side.totalFainted = 4;
		p.hp = 1;
		p.side.active[1].faint(q, Dex.getActiveMove('tackle'));
		battle.faintMessages();
		assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 4));
		p.hp = 1;
		p.boosts.def = -2;
		assert(battle.actions.runMegaEvo(p));
		assert.equal(p.ability, 'hegemonswill');
		assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 8), 'only the standard Mega Energy recovery');
		assert.equal(p.boosts.def, -2);
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.spa, 0);
		assert.equal(power(p, q), 1500);
	});
	it('retains FFA doubling and five-effective-faint cap', () => {
		const [p, q] = setup();
		battle.gameType = 'freeforall';
		p.side.totalFainted = 2;
		assert.equal(power(p, q), 1400);
		p.side.totalFainted = 3;
		assert.equal(power(p, q), 1500);
		p.hp = 1;
		entry(p);
		assert.equal(p.hp, 1);
		p.side.totalFainted = 5;
		entry(p);
		assert.equal(p.hp, 1 + Math.floor(p.baseMaxhp / 4));
	});
});
