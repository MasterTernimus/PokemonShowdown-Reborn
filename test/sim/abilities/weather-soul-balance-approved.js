'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
const { ThematicPassiveIds } = require('../../../dist/data/species-passives');
let battle;
const mon = (species = 'Mew', ability = 'No Ability') => ({
	species,
	ability,
	moves: ['splash', 'flamethrower', 'shadowball', 'bunrakubeatdown', 'lastrespects'],
});
function setup(species = 'Mew', ability = 'No Ability', foeAbility = 'No Ability') {
	battle = common.createBattle({ gameType: 'doubles' }, [
		[mon(species, ability), mon(), mon(), mon(), mon(), mon()],
		[mon('Mew', foeAbility), mon(), mon()],
	]);
	battle.field.terrain = '';
	battle.randomizer = n => n;
	const p = battle.p1.active[0],
		q = battle.p2.active[0];
	for (const x of [p, q]) x.hp = x.maxhp = x.baseMaxhp = 10000;
	return [p, q];
}
function hit(p, q, id, extra = {}) {
	battle.actions.useMove(
		Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra),
		p,
		{ target: q }
	);
	return battle.activeMove;
}
describe('Approved weather choices, faint scaling and Soul Fire matchup', () => {
	const had = ThematicPassiveIds.has('soulfire');
	before(() => ThematicPassiveIds.add('soulfire'));
	after(() => {
		if (!had) ThematicPassiveIds.delete('soulfire');
	});
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('changes only base weather choices', () => {
		assert.deepEqual(Dex.species.get('tyranitar').abilities, {
			0: 'Earth Eater',
			1: 'Battle Armor',
			H: 'Dread Presence',
			S: 'Colourless King',
		});
		assert.deepEqual(Dex.species.get('abomasnow').abilities, {
			0: 'Rimebark',
			1: 'Evergreen',
			H: 'Soundproof',
		});
		assert.deepEqual(Dex.species.get('tyranitarmega').abilities, { 0: 'Sand Sovereign' });
		assert.deepEqual(Dex.species.get('abomasnowmega').abilities, { 0: 'Frost Sovereign' });
	});
	it('Mountain Hide retains Inner Focus and physical-only sand protection', () => {
		const [p, q] = setup('Tyranitar', 'Mountain Hide');
		assert(!p.hasAbility('solidrock'));
		assert(p.hasAbility('innerfocus'));
		const water = Dex.getActiveMove('waterpulse');
		p.getMoveHitData(water).typeMod = 1;
		assert.equal(battle.runEvent('ModifyDamage', q, p, water, 100), 100);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('psychocut'), 100), 75);
		assert(!p.addVolatile('flinch', q));
		battle.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
	});
	it('Rimebark retains Thick Fat, Ice Body healing and hail immunity', () => {
		const [p, q] = setup('Abomasnow', 'Rimebark');
		assert(p.hasAbility('thickfat'));
		assert(p.hasAbility('icebody'));
		assert.equal(battle.runEvent('ModifySpA', q, p, Dex.getActiveMove('flamethrower'), 100), 50);
		p.hp = 5000;
		battle.singleEvent(
			'Weather',
			p.getAbility(),
			p.abilityState,
			p,
			null,
			Dex.conditions.get('hail')
		);
		assert.equal(p.hp, 5625);
		assert.equal(battle.runEvent('Immunity', p, null, null, 'hail'), false);
	});
	for (const count of [0, 1, 3, 5])
		it('current faint scaling at ' + count, () => {
			const [p, q] = setup();
			for (let i = 1; i <= count; i++) p.side.pokemon[i].fainted = true;
			p.side.totalFainted = 99;
			const m = Dex.getActiveMove('bunrakubeatdown');
			battle.singleEvent('ModifyMove', m, {}, p, q, m, m);
			assert.equal(m.basePower, Math.min(140, 80 + 15 * count));
			assert(m.flags.bypasssub);
			assert.equal(
				Dex.moves
					.get('lastrespects')
					.basePowerCallback.call(battle, p, q, Dex.getActiveMove('lastrespects')),
				Math.min(140, 50 + 20 * count)
			);
		});
	it('revival removes power and extra faint counts cannot inflate either move', () => {
		const [p, q] = setup();
		p.side.pokemon[1].fainted = true;
		p.side.totalFainted = 1000;
		p.side.pokemon[1].fainted = false;
		const m = hit(p, q, 'bunrakubeatdown');
		assert.equal(m.basePower, 80);
		assert.equal(Dex.moves.get('lastrespects').basePowerCallback.call(battle, p, q, m), 50);
	});
	it('Bunraku remains adaptive, bypasses Substitute, and respects Protect', () => {
		const [p, q] = setup();
		p.storedStats.atk = 200;
		p.storedStats.spa = 100;
		q.addVolatile('substitute');
		const sub = q.volatiles.substitute.hp,
			hp = q.hp;
		const m = hit(p, q, 'bunrakubeatdown');
		assert.equal(m.category, 'Physical');
		assert(q.hp < hp);
		assert.equal(q.volatiles.substitute.hp, sub);
		q.addVolatile('protect');
		const after = q.hp;
		hit(p, q, 'bunrakubeatdown');
		assert.equal(q.hp, after);
	});
	for (const ability of ['Soul Fire'])
		for (const id of ['flamethrower', 'shadowball'])
			it('Mega Chandelure bypasses ' + ability + ' absorption for ' + id, () => {
				const [p, q] = setup('Chandelure-Mega', 'Soul Cremation', ability);
				const hp = q.hp;
				hit(p, q, id);
				assert(q.hp < hp);
				assert.equal(q.boosts.atk, 0);
				assert.equal(q.boosts.spa, 0);
				assert(!p.hasAbility('moldbreaker'));
			});
	for (const mode of ['base form', 'suppressed', 'other selected ability'])
		it('Soul Fire still absorbs outside active Mega interaction: ' + mode, () => {
			const [p, q] = setup(
				mode === 'base form' ? 'Chandelure' : 'Chandelure-Mega',
				mode === 'other selected ability' ? 'No Ability' : 'Soul Cremation',
				'Soul Fire'
			);
			if (mode === 'suppressed') p.addVolatile('gastroacid');
			const hp = q.hp;
			hit(p, q, 'flamethrower');
			assert.equal(q.hp, hp);
			assert.equal(q.boosts.atk, 1);
		});
	it('also bypasses passive Soul Fire without removing other defenses', () => {
		const [p, q] = setup('Chandelure-Mega', 'Soul Cremation', 'Filter');
		q.getPassives = () => ['soulfire'];
		const hp = q.hp;
		hit(p, q, 'flamethrower');
		assert(q.hp < hp);
		assert(q.hasAbility('filter'));
	});
	it('preserves ordinary Ghost immunity, Fire resistance, Flash Fire and Protect', () => {
		const [p, q] = setup('Chandelure-Mega', 'Soul Cremation', 'Soul Fire');
		q.setType('Normal');
		const hp = q.hp;
		hit(p, q, 'shadowball');
		assert.equal(q.hp, hp);
		q.setType('Grass');
		hit(p, q, 'flamethrower');
		const weak = hp - q.hp;
		q.hp = hp;
		q.setType('Water');
		hit(p, q, 'flamethrower');
		const resisted = hp - q.hp;
		assert(weak > resisted * 3);
		q.hp = hp;
		q.setAbility('Flash Fire');
		hit(p, q, 'flamethrower');
		assert.equal(q.hp, hp);
		q.setAbility('Soul Fire');
		q.addVolatile('protect');
		hit(p, q, 'flamethrower');
		assert.equal(q.hp, hp);
	});
	it('does not bypass Soul Fire Will-O-Wisp immunity', () => {
		const [p, q] = setup('Chandelure-Mega', 'Soul Cremation', 'Soul Fire');
		hit(p.side.active[1], q, 'willowisp');
		assert.equal(q.status, '');
		const hp = q.hp;
		const attack = hit(p, q, 'willowisp');
		assert.equal(attack.name, 'Capital Ablaze');
		assert(q.hp < hp, 'Capital Ablaze qualifies for the damaging Fire attack exception');
	});
});
