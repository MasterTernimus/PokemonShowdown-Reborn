'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Approved Eeveelution and Cloyster passives', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	const mapping = {
		Jolteon: 'voltabsorb',
		Flareon: 'flashfire',
		Vaporeon: 'waterabsorb',
		Glaceon: 'icebody',
		Leafeon: 'chlorophyll',
		Espeon: 'magicbounce',
		Umbreon: 'innerfocus',
		Sylveon: 'pixilate',
		Cloyster: 'waterabsorb',
	};
	function setup(species, ability = 'No Ability') {
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[
				{ species, ability, moves: ['splash', 'flamethrower', 'tackle', 'batonpass'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
			[
				{
					species: 'Blissey',
					ability: 'No Ability',
					moves: ['splash', 'tackle', 'watergun', 'ember', 'thunderbolt', 'toxic', 'sandattack'],
				},
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
		]);
		b.makeChoices('team 12', 'team 12');
		b.randomizer = x => x;
		return [b.p1.active[0], b.p2.active[0]];
	}
	function use(p, q, id, patch = {}) {
		const m = Object.assign(
			Dex.getActiveMove(id),
			{ accuracy: true, willCrit: false, basePower: 20 },
			patch
		);
		b.actions.runMove(m, p, p.getLocOf(q));
		return m;
	}
	for (const [s, id] of Object.entries(mapping))
		it(s + ' has only approved passive, active through suppression', () => {
			assert.deepEqual(Dex.species.get(s).passives, [id]);
			const [p] = setup(s);
			p.addVolatile('gastroacid');
			assert(p.hasAbilityOrPassive(id));
			assert(!p.hasAbilityOrPassive('runaway'));
		});
	it('leaves excluded forms and selected slots intact', () => {
		for (const id of ['auroreon', 'divineon'])
			assert(!Object.values(mapping).includes(Dex.species.get(id).passives[0]));
		assert.equal(Dex.species.get('Sylveon').abilities.H, 'Last Colour');
		assert.equal(Dex.species.get('Umbreon').abilities[1], 'Lunar Ward');
		assert.equal(Dex.abilities.get('Moonlight Vigil').id, 'moonlightvigil');
		assert.deepEqual(Dex.species.get('Umbreon-Perfect').passives, ['innerfocus']);
		assert.equal(Dex.species.get('Umbreon-Perfect').abilities[0], 'Eclipse Mirror');
		assert.deepEqual(Dex.species.get('Cloyster').abilities, {
			0: 'Frozen Fortress',
			1: 'Skill Link',
			H: 'Shell Armor',
		});
	});
	for (const [s, ability, move] of [
		['Jolteon', 'Livewire', 'thunderbolt'],
		['Vaporeon', 'Tidal Wave', 'watergun'],
		['Cloyster', 'Frozen Fortress', 'watergun'],
	])
		it(s + ' absorbs once and preserves passive after active ability changes', () => {
			const [p, q] = setup(s, ability);
			p.hp = Math.floor(p.maxhp / 2);
			const hp = p.hp;
			use(q, p, move);
			assert.equal(p.hp - hp, Math.floor(p.baseMaxhp / 4));
			p.setAbility('No Ability');
			p.addVolatile('gastroacid');
			const before = p.hp;
			use(q, p, move);
			assert.equal(p.hp - before, Math.min(p.maxhp - before, Math.floor(p.baseMaxhp / 4)));
		});
	it('Flash Fire boost survives selected ability loss and suppression', () => {
		const [p, q] = setup('Flareon', 'Kindled Fury');
		use(q, p, 'ember');
		assert(p.volatiles.flashfire);
		p.setAbility('No Ability');
		p.addVolatile('gastroacid');
		assert(p.volatiles.flashfire);
		const m = Object.assign(Dex.getActiveMove('flamethrower'), { willCrit: false });
		const boosted = b.actions.getDamage(p, q, m);
		p.removeVolatile('flashfire');
		const plain = b.actions.getDamage(
			p,
			q,
			Object.assign(Dex.getActiveMove('flamethrower'), { willCrit: false })
		);
		assert(boosted > plain * 1.4);
	});
	it('selected Flash Fire does not remove innate boost on replacement', () => {
		const [p, q] = setup('Flareon', 'Flash Fire');
		use(q, p, 'ember');
		p.setAbility('No Ability');
		assert(p.volatiles.flashfire);
	});
	it('Glaceon receives one Ice Body weather heal, including copied Ice Body', () => {
		const [p] = setup('Glaceon', 'Permafrost');
		b.field.setWeather('hail', p);
		p.hp = Math.floor(p.maxhp / 2);
		let hp = p.hp;
		b.makeChoices('move splash', 'move splash');
		assert.equal(p.hp - hp, Math.floor(p.baseMaxhp / 16));
		for (const ability of ['Ice Body', 'Frozen Fortress']) {
			p.setAbility(ability);
			hp = p.hp;
			b.makeChoices('move splash', 'move splash');
			assert.equal(p.hp - hp, Math.floor(p.baseMaxhp / 16));
		}
	});
	it('Frozen Fortress retains contact frostbite and rocks, not critical immunity', () => {
		const [p, q] = setup('Cloyster', 'Frozen Fortress');
		b.randomChance = () => true;
		use(q, p, 'tackle');
		assert(q.side.sideConditions.stealthrock);
		assert.equal(q.status, 'frz');
		assert.equal(Dex.abilities.get('frozenfortress').onCriticalHit, undefined);
	});
	it('Crumbling Shell respects aquatic fields and special attacks', () => {
		const [p, q] = setup('Cloyster', 'Frozen Fortress');
		b.field.setTerrain('watersurfaceterrain', p);
		use(q, p, 'tackle');
		assert(!q.side.sideConditions.stealthrock);
		b.field.clearTerrain();
		use(q, p, 'ember');
		assert(!q.side.sideConditions.stealthrock);
	});
	it('Astral Ward blocks opposing accuracy drops but not self drops; ignores evasion only', () => {
		const [p, q] = setup('Espeon', 'Astral Ward');
		b.boost({ accuracy: -1 }, p, q);
		assert.equal(p.boosts.accuracy, 0);
		b.boost({ accuracy: -1 }, p, p);
		assert.equal(p.boosts.accuracy, -1);
		const m = Dex.getActiveMove('tackle');
		b.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, q);
		assert(m.ignoreEvasion);
		assert.equal(Dex.abilities.get('astralward').onStart, undefined);
		assert(!p.hasAbility('telepathy'));
	});
	it('Transform takes target passives and an ordinary form change replaces them', () => {
		const [p, q] = setup('Mew');
		assert(p.transformInto(q));
		assert.deepEqual(p.getPassives(), q.getPassives());
		p.formeChange('Vaporeon');
		assert.deepEqual(p.getPassives(), ['waterabsorb']);
		p.formeChange('Auroreon');
		assert(!p.getPassives().includes('waterabsorb'));
	});
	it('Illusion does not substitute disguise passives', () => {
		const [p, q] = setup('Jolteon');
		p.illusion = q;
		assert.deepEqual(p.getPassives(), ['voltabsorb']);
	});
	it('calculator resolves native passives and immunity with unchanged raw stats', () => {
		const { calculateScenario, calculatorMetadata } = require('../../../dist/sim/custom-calculator');
		for (const [species, move, passive] of [
			['Jolteon', 'Thunderbolt', 'voltabsorb'],
			['Vaporeon', 'Water Gun', 'waterabsorb'],
			['Flareon', 'Ember', 'flashfire'],
			['Cloyster', 'Water Gun', 'waterabsorb'],
		]) {
			const actors = Array.from({ length: 4 }, () => ({
				species: 'Mew',
				ability: 'No Ability',
				ivs: {},
				evs: {},
			}));
			actors[1].species = species;
			const result = calculateScenario({
				format: 'gen9nofieldsinglesgame',
				move,
				samples: 8,
				seed: 42,
				actors,
			});
			assert.equal(result.results[1].max, 0, species);
			assert.deepEqual(calculatorMetadata().species.find(p => p.name === species).passives, [
				passive,
			]);
		}
		const [p] = setup('Jolteon', 'Livewire');
		const raw = { ...p.storedStats };
		p.setAbility('No Ability');
		assert.deepEqual(p.storedStats, raw);
	});
});
