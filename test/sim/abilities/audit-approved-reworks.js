'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex, TeamValidator } = require('../../../dist/sim');
let b;
function setup(ability, field = '') {
	const mon = a => ({
		species: 'Mew',
		ability: a,
		moves: ['tackle', 'willowisp', 'splash', 'shadowball'],
	});
	b = common.createBattle({}, [
		[mon(ability), mon('No Ability')],
		[mon('No Ability'), mon('No Ability')],
	]);
	if (b.requestState === 'teampreview') b.makeChoices();
	if (field) {
		b.field.terrain = field;
		b.field.terrainState = b.initEffectState({
			id: field,
			terrainChanges: new Map(),
			prevTerrain: '',
		});
	}
	for (const p of b.getAllActive()) {
		p.hp = 500;
		p.maxhp = p.baseMaxhp = 1000;
		p.activeTurns = 1;
	}
	b.randomizer = n => n;
	return [b.p1.active[0], b.p2.active[0]];
}
function use(id, p, q, extra = {}) {
	b.clearActiveMove();
	b.actions.useMove(
		Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra),
		p,
		{ target: q }
	);
	const m = b.activeMove;
	b.runEvent('AfterMove', p, q, m);
	return m;
}
function hit(id, p, q, extra = {}) {
	return use(id, p, q, { damage: 100, ...extra });
}
describe('Approved balance audit reworks', () => {
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	it('preserves Shell Armor and sleeping recovery without Dreaming Shell reduction', () => {
		assert.deepEqual(Dex.species.get('shelgon').passives, ['shellarmor']);
		assert(!Dex.abilities.get('dreamingshell').onSourceModifyDamage);
		const [p] = setup('Dreaming Shell');
		p.setStatus('slp');
		b.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp, 562);
	});
	it('Primeval Shield reflects 50% but heals 30%', () => {
		const [p, q] = setup('Primeval Shield');
		hit('tackle', q, p);
		assert.equal(p.hp, 430);
		assert.equal(q.hp, 450);
	});
	for (const [field, factor] of [
		['dragonsdenterrain', 1.3],
		['fairytaleterrain', 1.3],
		['rockyterrain', 1.3],
		['coldeclipseterrain', undefined],
		['desertterrain', undefined],
	])
		it('Relentless Hunt uses ' + factor + ' on ' + field, () => {
			const [p, q] = setup('Relentless Hunt', field);
			let chained;
			b.chainModify = x => {
				chained = x;
				return x;
			};
			p.getAbility().onBasePower.call(b, 100, p, q, Dex.getActiveMove('tackle'));
			assert.equal(chained, factor);
			assert.equal(
				p.getAbility().onModifyPriority.call(b, 0, p, q, Dex.getActiveMove('swordsdance')),
				undefined
			);
			assert.equal(p.getAbility().onModifyPriority.call(b, 0, p, q, Dex.getActiveMove('tackle')), 1);
		});
	it('announces Hunt once per boosted move across hits and spread targets', () => {
		const set = ability => ({ species: 'Mew', ability, moves: ['bulldoze', 'bonemerang', 'earthquake', 'splash'] });
		b = common.createBattle({ gameType: 'doubles' }, [
			[set('Relentless Hunt'), set('No Ability')], [set('No Ability'), set('No Ability')],
		]);
		const [user] = b.p1.active, [foe] = b.p2.active;
		for (const mon of b.getAllActive()) mon.hp = mon.maxhp = mon.baseMaxhp = 4000;
		const announcements = () => b.log.filter(line => line.includes('Relentless Hunt powered up'));
		b.field.setTerrain('dragonsdenterrain', user);
		for (const id of ['bulldoze', 'bonemerang', 'bonemerang', 'earthquake']) use(id, user, foe);
		b.field.clearTerrain();
		use('bulldoze', user, foe);
		assert.deepEqual(announcements(), ['Bulldoze', 'Bonemerang', 'Bonemerang'].map(name =>
			'|-message|Relentless Hunt powered up ' + name + '!'
		));
	});
	it('all five exact redundant selectable choices are replaced', () => {
		for (const [id, slot, ability] of [
			['raikou', 'H', 'Volt Absorb'],
			['entei', 'H', 'Flash Fire'],
			['suicune', 'H', 'Water Veil'],
			['golemalola', 'H', 'Rock Head'],
			['mew', '0', 'Natural Cure'],
		])
			assert.equal(Dex.species.get(id).abilities[slot], ability);
		for (const s of Dex.species.all())
			for (const a of Object.values(s.abilities))
				assert(!(s.passives || []).includes(Dex.toID(a)), s.id + ' duplicate ' + a);
	});
	it('applies modest stats, pre-evolution Sing restrictions and Golduck replacement', () => {
		for (const [id, hp] of [
			['luvdisc', 63],
			['spinda', 70],
			['farfetchd', 67],
		])
			assert.equal(Dex.species.get(id).baseStats.hp, hp);
		assert.equal(Dex.species.get('spinda').baseStats.def, 70);
		assert.equal(Dex.species.get('golduck').abilities.H, 'Competitive');
		const v = new TeamValidator('gen9nofieldsinglesgame');
		for (const id of ['pidgey', 'pidgeotto'])
			assert(v.checkCanLearn(Dex.moves.get('sing'), Dex.species.get(id)));
	});
	it('Keepsake curses once per entry, heals from actual curse damage, and survives restarts', () => {
		const [p, q] = setup('Cursed Keepsake');
		hit('tackle', q, p);
		assert(q.volatiles.curse);
		q.hp = 100;
		b.singleEvent('Residual', Dex.conditions.get('curse'), q.volatiles.curse, q);
		assert.equal(p.hp, 450);
		assert.equal(q.hp, 0);
		q.hp = 500;
		q.removeVolatile('curse');
		b.singleEvent('Start', p.getAbility(), p.abilityState, p);
		hit('tackle', q, p);
		assert(!q.volatiles.curse);
	});
	it('Keepsake ignores allies, Substitute hits and already cursed attackers', () => {
		const [p, q] = setup('Cursed Keepsake');
		p.addVolatile('substitute');
		hit('tackle', q, p);
		assert(!q.volatiles.curse);
		p.removeVolatile('substitute');
		q.addVolatile('curse', p);
		hit('tackle', q, p);
		assert(!p.volatiles.cursedkeepsake?.spent);
		q.removeVolatile('curse');
		hit('tackle', q, p);
		assert(q.volatiles.curse);
	});
	it('Marionette curses only after successful status moves and only once per target each entry', () => {
		const [p, q] = setup('Cursed Marionette');
		hit('tackle', p, q);
		assert(!q.volatiles.curse);
		use('willowisp', p, q);
		assert(q.volatiles.curse);
		q.cureStatus();
		q.removeVolatile('curse');
		use('willowisp', p, q);
		assert(!q.volatiles.curse);
	});
	it('Marionette does not curse a protected or reflected target', () => {
		const [p, q] = setup('Cursed Marionette');
		q.addVolatile('protect');
		use('willowisp', p, q);
		assert(!q.volatiles.curse);
		q.removeVolatile('protect');
		q.setAbility('Magic Bounce');
		use('willowisp', p, q);
		assert(!q.volatiles.curse);
		assert(!p.volatiles.curse);
	});
	for (const [ability, aura] of [
		['Reaper’s Grip', 'hauntedaura'],
		['Bewitching Majesty', 'bewitchedaura'],
	])
		it(ability + ' starts an Aura, not a field, without restart refresh', () => {
			const [p] = setup(ability);
			assert.equal(b.field.auraField, aura);
			assert.equal(b.field.terrain, '');
			b.field.auraTurns = 2;
			b.singleEvent('Start', p.getAbility(), p.abilityState, p);
			assert.equal(b.field.auraTurns, 2);
		});
	it('new Auras give 1.2x once for dual-type attacks and no matching-field stack', () => {
		const [p, q] = setup('Bewitching Majesty');
		const m = Object.assign(Dex.getActiveMove('psychic'), { types: ['Psychic', 'Fairy'] });
		assert.equal(b.field.auraPowerMultiplier(p, q, m), 1.2);
		b.field.terrain = 'bewitchedwoodsterrain';
		assert.equal(b.field.auraPowerMultiplier(p, q, m), 1);
	});
	it('Reaper drains Ghost HP damage but not Substitute damage or damage under suppression', () => {
		const [p, q] = setup('Reaper’s Grip');
		hit('shadowball', p, q);
		assert.equal(p.hp, 525);
		q.addVolatile('substitute');
		hit('shadowball', p, q);
		assert.equal(p.hp, 525);
		q.removeVolatile('substitute');
		p.addVolatile('gastroacid', q);
		hit('shadowball', p, q);
		assert.equal(p.hp, 525);
	});
	it('Ghost KO converts Haunted Aura and consumes it on success', () => {
		const [p, q] = setup('Reaper’s Grip');
		q.hp = 50;
		hit('shadowball', p, q);
		b.faintMessages();
		assert.equal(b.field.terrain, 'hauntedterrain');
		assert.equal(b.field.terrainState.duration, 5);
		assert.equal(b.field.auraField, '');
	});
	it('failed conversion preserves the Aura', () => {
		const [p, q] = setup('Reaper’s Grip');
		b.field.changeTerrain = () => false;
		q.hp = 50;
		hit('shadowball', p, q);
		b.faintMessages();
		assert.equal(b.field.terrain, '');
		assert.equal(b.field.auraField, 'hauntedaura');
	});
	for (const confused of [false, true])
		it('Smite requires pre-existing confusion: ' + confused, () => {
			const [p, q] = setup('Bewitching Majesty');
			if (confused) q.addVolatile('confusion');
			p.setStatus('brn');
			hit('gmaxsmite', p, q);
			assert.equal(p.status, confused ? '' : 'brn');
			assert.equal(b.field.terrain, confused ? 'bewitchedwoodsterrain' : '');
			assert.equal(b.field.auraField, confused ? '' : 'bewitchedaura');
		});
	it('later genuine entry can recreate an Aura', () => {
		const [p, q] = setup('Reaper’s Grip');
		b.field.clearAura(false);
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert.equal(b.field.auraField, 'hauntedaura');
	});
});
