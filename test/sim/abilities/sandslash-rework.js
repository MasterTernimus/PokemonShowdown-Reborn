'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Approved Sandslash paired claws', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(
		species = 'Sandslash',
		ability = 'Dune Claws',
		doubles = false,
		foeAbility = 'No Ability'
	) {
		const set = (s, a) => ({
			species: s,
			ability: a,
			moves: ['splash', 'tackle', 'earthpower', 'bugbuzz', 'icebeam', 'flashcannon', 'doublehit'],
		});
		b = common.createBattle(
			{ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' },
			[
				[set(species, ability), set('Mew', 'No Ability')],
				[set('Blissey', foeAbility), set('Mew', 'No Ability')],
			]
		);
		b.makeChoices('team 12', 'team 12');
		b.randomizer = x => x;
		return [b.p1.active[0], b.p2.active[0], b.p1.active[1]];
	}
	function use(p, q, id, patch = {}) {
		const m = Object.assign(
			Dex.getActiveMove(id),
			{ accuracy: true, willCrit: false, basePower: 30 },
			patch
		);
		b.actions.runMove(m, p, p.getLocOf(q));
		return m;
	}
	function hazards(p, q) {
		for (const id of ['spikes', 'toxicspikes', 'stealthrock', 'stickyweb', 'gmaxsteelsurge'])
			p.side.addSideCondition(id, q);
		p.addVolatile('leechseed', q);
		p.addVolatile('partiallytrapped', q, Dex.getActiveMove('bind'));
	}
	function clear(p) {
		assert.equal(Object.keys(p.side.sideConditions).length, 0);
		assert(!p.volatiles.leechseed);
		assert(!p.volatiles.partiallytrapped);
		assert.equal(p.boosts.spe, 0);
	}
	it('has exact three rosters, passives and aliases without obsolete selectable abilities', () => {
		for (const id of ['sandslash', 'sandslashreborn'])
			assert.deepEqual(Dex.species.get(id).abilities, {
				0: 'Dune Claws',
				1: 'Sturdy',
				H: 'Sand Force',
				S: 'Broken Sanctuary',
			});
		assert.deepEqual(Dex.species.get('sandslashalola').abilities, {
			0: 'Glacier Claws',
			1: 'Heatproof',
			H: 'Battle Armor',
			S: 'Frozen Devotion',
		});
		for (const id of ['sandslash', 'sandslashreborn', 'sandslashalola'])
			assert.deepEqual(Dex.species.get(id).passives, id === 'sandslashalola' ? ['slushrush'] : ['sandrush']);
		for (const [old, id] of [
			['bedrockclaw', 'duneclaws'],
			['rimeclaw', 'glacierclaws'],
			['dunerunner', 'sandrush'],
			['frostrunner', 'slushrush'],
		])
			assert.equal(Dex.abilities.get(old).id, id);
		assert(
			!Dex.abilities
				.all()
				.some(a => ['bedrockclaw', 'rimeclaw', 'dunerunner', 'frostrunner'].includes(a.id))
		);
	});
	for (const [s, a, moves] of [
		['Sandslash', 'Dune Claws', ['earthpower', 'bugbuzz']],
		['Sandslash-Reborn', 'Dune Claws', ['earthpower', 'bugbuzz']],
		['Sandslash-Alola', 'Glacier Claws', ['icebeam', 'flashcannon']],
	])
		it(s + ' cleans on both noncontact STAB types repeatedly with no Speed gain', () => {
			const [p, q] = setup(s, a);
			for (const m of moves) {
				hazards(p, q);
				use(p, q, m);
				clear(p);
			}
			assert.equal(b.log.filter(l => l.includes('-activate|') && l.includes(a)).length, 2);
		});
	it('non-STAB damage preserves hazards and screens are never removed', () => {
		const [p, q] = setup();
		hazards(p, q);
		q.side.addSideCondition('reflect', q);
		use(p, q, 'tackle');
		assert(p.side.sideConditions.spikes);
		use(p, q, 'earthpower');
		clear(p);
		assert(q.side.sideConditions.reflect);
	});
	it('miss, Protect, Substitute-only and immunity do not trigger cleanup', () => {
		const [p, q] = setup();
		hazards(p, q);
		use(p, q, 'earthpower', { accuracy: 0 });
		assert(p.side.sideConditions.spikes);
		q.addVolatile('protect');
		use(p, q, 'earthpower');
		assert(p.side.sideConditions.spikes);
		q.removeVolatile('protect');
		q.addVolatile('substitute');
		use(p, q, 'earthpower');
		assert(p.side.sideConditions.spikes);
		q.removeVolatile('substitute');
		q.setType('Flying');
		use(p, q, 'earthpower');
		assert(p.side.sideConditions.spikes);
	});
	it('allied HP damage and ability suppression do not trigger', () => {
		const [p, q, ally] = setup('Sandslash', 'Dune Claws', true);
		hazards(p, q);
		use(p, ally, 'earthpower');
		assert(p.side.sideConditions.spikes);
		p.addVolatile('gastroacid');
		use(p, q, 'earthpower');
		assert(p.side.sideConditions.spikes);
		assert(p.hasAbilityOrPassive('sandrush'));
		assert(!p.hasAbilityOrPassive('ironbarbs'));
	});
	it('settles once after a whole multihit including knockout', () => {
		const [p, q] = setup();
		hazards(p, q);
		const observed = [];
		const original = b.actions.getDamage;
		b.actions.getDamage = function (source, target, move, ...args) {
			if (source === p) observed.push(!!p.side.sideConditions.spikes);
			return original.call(this, source, target, move, ...args);
		};
		use(p, q, 'doublehit', { type: 'Bug', multihit: 2 });
		assert.deepEqual(observed, [true, true]);
		clear(p);
		assert.equal(b.log.filter(l => l.includes('-activate|') && l.includes('Dune Claws')).length, 1);
	});
	it('copied claws use the current species types and extra STAB', () => {
		const [p, q] = setup('Mew', 'Dune Claws');
		hazards(p, q);
		use(p, q, 'earthpower');
		assert(p.side.sideConditions.spikes);
		use(p, q, 'earthpower', { forceSTAB: true });
		clear(p);
		hazards(p, q);
		p.setType('Ice');
		use(p, q, 'icebeam');
		clear(p);
	});
	it('Stellar non-STAB bonus does not qualify, while native and explicit STAB still do', () => {
		const [p, q] = setup();
		p.terastallized = 'Stellar';
		hazards(p, q);
		use(p, q, 'tackle');
		assert(p.side.sideConditions.spikes);
		use(p, q, 'earthpower');
		clear(p);
		hazards(p, q);
		use(p, q, 'tackle', { forceSTAB: true });
		clear(p);
	});
	it('actual Tera STAB triggers while fixed damage without STAB does not', () => {
		const [p, q] = setup();
		hazards(p, q);
		use(p, q, 'earthpower', { damage: 10 });
		assert(p.side.sideConditions.spikes);
		p.terastallized = 'Ice';
		use(p, q, 'icebeam');
		clear(p);
	});
	it('full Tough Claws contact multiplier stays, and cleanup does not escape ability trapping', () => {
		const [p, q] = setup('Sandslash', 'Dune Claws', false, 'Shadow Tag');
		const m = Object.assign(Dex.getActiveMove('tackle'), { willCrit: false });
		const boosted = b.actions.getDamage(p, q, m);
		p.setAbility('No Ability');
		const plain = b.actions.getDamage(
			p,
			q,
			Object.assign(Dex.getActiveMove('tackle'), { willCrit: false })
		);
		assert(boosted > plain);
		p.setAbility('Dune Claws');
		hazards(p, q);
		use(p, q, 'earthpower');
		clear(p);
		b.singleEvent('FoeTrapPokemon', q.getAbility(), q.abilityState, p);
		assert(p.trapped);
	});
	for (const [species, ability, weather] of [
		['Sandslash', 'Broken Sanctuary', 'sandstorm'],
		['Sandslash-Reborn', 'Sturdy', 'sandstorm'],
		['Sandslash-Alola', 'Frozen Devotion', 'hail'],
		['Sandslash-Alola', 'Heatproof', 'hail'],
	]) {
		it(species + ' doubles Speed during ' + weather + ' alongside ' + ability, () => {
			const [p, q] = setup(species, ability);
			const speed = p.getStat('spe');
			hazards(p, q);
			b.field.setWeather(weather, p);
			assert.equal(p.getStat('spe'), speed * 2);
			assert(p.side.sideConditions.spikes);
			const before = q.hp;
			use(q, p, 'tackle');
			assert.equal(q.hp, before);
			b.field.clearWeather();
			assert.equal(p.getStat('spe'), speed);
		});
	}
});
