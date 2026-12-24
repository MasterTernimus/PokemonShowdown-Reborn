'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Spirit contracts', () => {
	let battle, p, q;
	afterEach(() => battle?.destroy());
	function setup(species = 'Ceruledge', ability = 'Spirit Knight', doubles = false) {
		const mew = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[{ species, ability, moves: ['splash', 'icebeam', 'slash', 'psychocut'] }, mew], [mew, mew],
		]);
		p = battle.p1.active[0];
		q = battle.p2.active[0];
		for (const mon of battle.getAllActive()) mon.hp = mon.maxhp = mon.baseMaxhp = 8000;
		battle.randomizer = n => n;
		const random = battle.random.bind(battle);
		battle.random = (n, d) => n === 100 && d === undefined ? 99 : random(n, d);
		battle.randomChance = (n, d) => n >= d;
	}
	function hit(id, user = p, foe = q, extra = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra);
		battle.actions.useMove(move, user, { target: foe });
		battle.clearActiveMove();
		return user.lastMoveUsed;
	}
	function swap(stage) {
		battle.makeChoices('switch 2', 'move 1');
		assert.equal(p.getSwitchRequestData().bankedPressure, stage);
		assert.equal(p.getSwitchRequestData().bankedPressureMax, 3);
		battle.makeChoices('switch 2', 'move 1');
	}
	for (const [species, slot, ability] of [
		['ninetalesalola', 'S', 'Frozen Promise'], ['aurorus', 'S', 'Frozen Promise'],
		['frosmoth', 'S', 'Frozen Promise'], ['froslass', '1', 'Frozen Promise'],
		['leavanny', '0', 'Spirit Knight'], ['ceruledge', 'E', 'Spirit Knight'], ['doublade', '1', 'Spirit Knight'],
	]) it(species + ' can select ' + ability, () => {
		assert.equal(Dex.species.get(species).abilities[slot], ability);
		const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
		assert.equal(validator.validateTeam([{ species, ability, moves: ['tackle'] }]), null);
	});
	it('keeps existing alternatives and leaves Gallade and Hisuian Samurott alone', () => {
		assert.equal(Dex.species.get('froslass').abilities.S, 'Bad Seeds');
		assert.equal(Dex.species.get('gallade').abilities.H, 'Divine Favor');
		assert.equal(Dex.species.get('samurotthisui').abilities.H, 'Shogun Stance');
		assert.equal(Dex.species.get('doublade').abilities.H, 'Crossguard');
	});
	it('uses one barrier per entry, even through suppression, and replaces it on switching', () => {
		setup('Froslass', 'Frozen Promise');
		assert(p.volatiles.iceaegis);
		hit('tackle', q, p);
		assert(p.volatiles.iceaegis);
		const initial = p.hp;
		hit('watergun', q, p);
		const reduced = initial - p.hp;
		assert(!p.volatiles.iceaegis);
		p.addVolatile('gastroacid', q);
		p.removeVolatile('gastroacid');
		assert(!p.volatiles.iceaegis);
		const before = p.hp;
		hit('watergun', q, p);
		const normal = before - p.hp;
		assert(Math.abs(reduced - normal * 0.75) <= 1);
		q.status = 'frz';
		const later = p.hp;
		hit('watergun', q, p, { category: 'Physical' });
		const chilled = later - p.hp;
		q.status = '';
		const last = p.hp;
		hit('watergun', q, p, { category: 'Physical' });
		assert(Math.abs(chilled - (last - p.hp) * 0.85) <= 1);
		hit('icebeam');
		swap(1);
		assert(p.volatiles.iceaegis && p.volatiles.glaciationone);
	});
	it('banks Glaciation, builds per foe, awakens once and expires after three turns', () => {
		setup('Ninetales-Alola', 'Frozen Promise');
		const shot = hit('icebeam');
		assert.deepEqual(shot.secondaries.filter(s => s.status === 'frz').map(s => s.chance), [20]);
		hit('moonblast');
		assert(p.volatiles.glaciationtwo, battle.log.join('\n'));
		swap(2);
		battle.field.setWeather('raindance', q);
		hit('icebeam');
		assert.equal(battle.field.weather, 'hail');
		assert.equal(battle.field.weatherState.duration, 5);
		assert.equal(p.volatiles.beastoftheend.duration, 3);
		q.setType(['Ice', 'Water']);
		const move = hit('icebeam');
		assert.equal(q.runEffectiveness(move), -1);
		assert.equal(battle.runEvent('BasePower', p, q, move, 100), 125);
		hit('watergun', q, p);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('watergun'), 100), 80);
		for (let i = 0; i < 3; i++) battle.makeChoices('move 1', 'move 1');
		assert(!p.volatiles.beastoftheend);
		hit('icebeam');
		assert(!p.volatiles.glaciationone);
	});
	it('deals real hail chip after awakening and protects the holder', () => {
		setup('Froslass', 'Frozen Promise');
		for (let i = 0; i < 3; i++) hit('icebeam');
		assert.equal(battle.field.weather, 'hail');
		assert(battle.log.some(line => line.includes('|-weather|Hail|[from] ability: Frozen Promise')));
		const before = q.hp;
		battle.makeChoices('move 1', 'move 1');
		assert.equal(before - q.hp, q.baseMaxhp / 16);
		assert.equal(p.hp, p.maxhp);
	});
	for (const [remaining, expected] of [[1, 5], [7, 7], [0, 0]]) {
		it('refreshes short hail without shortening long or permanent hail (' + remaining + ')', () => {
			setup('Aurorus-Mega', 'Aurora Domain');
			battle.field.weatherState.duration = remaining;
			for (let i = 0; i < 3; i++) hit('icebeam');
			assert(p.volatiles.beastoftheend);
			assert.equal(battle.field.weather, 'hail');
			assert.equal(battle.field.weatherState.duration, expected);
		});
	}
	it('counts each spread victim once and adds one frostbite bonus per turn', () => {
		setup('Frosmoth', 'Frozen Promise', true);
		hit('blizzard', p, q, { target: 'allAdjacentFoes' });
		assert(p.volatiles.glaciationtwo, battle.log.join('\n'));
		q.setStatus('frz', p, Dex.moves.get('icebeam'));
		assert(p.volatiles.beastoftheend, battle.log.join('\n'));
	});
	it('never awards two frostbite bonuses in the same turn', () => {
		setup('Froslass', 'Frozen Promise', true);
		for (const target of p.foes()) target.setStatus('frz', p, Dex.moves.get('icebeam'));
		assert(p.volatiles.glaciationone && !p.volatiles.glaciationtwo);
	});
	it('stacks Refrigerate with the Mountain bonus on Mega Aurorus Hyper Voice', () => {
		setup('Aurorus-Mega', 'Aurora Domain');
		battle.field.startTerrain('mountainterrain');
		const move = Dex.getActiveMove('hypervoice');
		battle.runEvent('ModifyType', p, q, move, move);
		assert.equal(move.type, 'Ice');
		assert.equal(battle.runEvent('BasePower', p, q, move, move.basePower), 162);
	});
	it('Mega Aurorus retains hail, Refrigerate and Aurora Veil and triggers the faint payoff', () => {
		setup('Aurorus-Mega', 'Aurora Domain');
		assert(p.hasAbility('frozenpromise') && p.hasAbility('refrigerate'));
		assert.equal(battle.field.weather, 'hail');
		assert.equal(hit('hypervoice').type, 'Ice');
		assert(p.volatiles.glaciationone, battle.log.join('\n'));
		battle.field.setWeather('raindance', q);
		assert.equal(battle.field.weather, 'raindance');
		p.faint(q);
		battle.faintMessages();
		assert.equal(q.boosts.spe, -1);
		assert.equal(battle.field.weather, 'hail');
		assert.equal(battle.field.weatherState.duration, 5);
		assert.equal(p.side.sideConditions.auroraveil.duration, 5);
	});
	it('grants two spirits once per type change, restores drops, and banks Rainbow Sword through switches', () => {
		setup();
		p.hp = 3000;
		assert(p.hasAbility('innerfocus'));
		const slash = hit('slash');
		assert.equal(battle.runEvent('BasePower', p, q, slash, 100), 120);
		assert.equal(p.hp, 3500);
		hit('slash');
		assert.equal(p.hp, 3500);
		p.setBoost({ atk: -2, spa: -1, spe: 1 });
		hit('psychocut');
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.spa, 0);
		assert.equal(p.boosts.spe, 1);
		assert(p.volatiles.harmonyfour);
		hit('shadowclaw');
		assert(p.volatiles.rainbowsword);
		swap(3);
		assert(p.volatiles.rainbowsword);
		q.addVolatile('protect');
		hit('bitterblade');
		assert(p.volatiles.rainbowsword);
		q.removeVolatile('protect');
		q.setType('Poison');
		q.setBoost({ def: 4 });
		const hp = p.hp;
		const move = hit('bitterblade');
		assert.equal(move.type, 'Psychic');
		assert(move.ignorePositiveDefensive && move.forceSTAB && p.hp > hp);
		assert.equal(battle.runEvent('BasePower', p, q, move, 100), 150);
		assert(!p.volatiles.rainbowsword);
		assert.deepEqual(p.m.spiritTypes, []);
	});
	it('combines Last Colour and the contact parry on Argent Devotion', () => {
		setup('Gardevoir-Mega-Z', 'Argent Devotion');
		assert(p.hasAbility('spiritknight') && p.hasAbility('innerfocus') && p.hasAbility('lastcolour'));
		assert(!p.volatiles.skyfoldguard);
		hit('slash');
		assert(p.volatiles.engarde && p.volatiles.harmonytwo);
	});
	it('does not double-count Doublade’s Dual Wield', () => {
		setup('Doublade');
		p.hp = 3000;
		hit('psychocut');
		assert.equal(p.hp, 3500);
		assert(p.volatiles.harmonytwo);
	});
});
