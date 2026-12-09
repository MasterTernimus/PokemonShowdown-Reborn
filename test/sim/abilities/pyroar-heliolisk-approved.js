'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim/dex');
let battle;
function start(ability, mode = 'singles', foeAbility = 'No Ability') {
	const p = { species: 'Mew', ability, moves: ['electrify', 'splash', 'watergun', 'thunderbolt'] },
		t = {
			species: 'Mew',
			ability: foeAbility,
			moves: ['tackle', 'splash', 'thunderbolt', 'protect'],
		};
	const team = [p, { ...t, ability: 'No Ability' }, { ...t, ability: 'No Ability' }],
		other = [t, { ...t }, { ...t }];
	battle = common.createBattle(
		mode === 'triples' ?
			{ gameType: 'triples' } :
			{
				formatid:
						mode === 'ffa' ?
							'gen9freeforall4pmistyfieldadrienn' :
							mode === 'doubles' ?
								'gen9nofielddoublesbattle' :
								'gen9nofieldsinglesgame',
			},
		mode === 'ffa' ? [team, other, other, other] : [team, other]
	);
	if (battle.requestState === 'teampreview') battle.makeChoices(...battle.sides.map(() => 'team 123'));
	battle.field.terrain = '';
	battle.randomizer = d => d;
	for (const side of battle.sides) for (const p of side.active) p.hp = p.maxhp = p.baseMaxhp = 4000;
	return [battle.p1.active[0], battle.p2.active[0]];
}
function hit(p, t, id, extra = {}) {
	battle.clearActiveMove();
	const m = battle.dex.getActiveMove(id);
	Object.assign(m, { accuracy: true, willCrit: false, secondaries: null }, extra);
	battle.actions.useMove(m, p, { target: t });
	battle.clearActiveMove();
}
describe('Approved Pyroar and Heliolisk signatures', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('exact distributions preserve Pyroar Fire Mane and Royal Decree', () => {
		assert.deepEqual(Dex.species.get('pyroar').abilities, {
			0: 'Fire Mane',
			1: 'Royal Decree',
			H: 'Pridecall',
		});
		assert.deepEqual(Dex.species.get('heliolisk').abilities, {
			0: 'Hydroelectric',
			1: 'Solar Stride',
			H: 'Frill Flash',
		});
		assert.equal(Dex.species.get('pyroarmega').abilities[0], 'Royal Sun');
	});
	for (const stat of ['atk', 'spa']) it('Pridecall boosts the ally’s higher ' + stat + ' once on a spread KO', () => {
		const [p] = start('Pridecall', 'doubles');
		const ally = battle.p1.active[1];
		ally.storedStats[stat] += 100;
		for (const foe of p.foes()) foe.hp = 1;
		hit(p, p.foes()[0], 'swift');
		battle.faintMessages();
		assert.equal(ally.boosts[stat], 1);
		assert.equal(p.boosts[stat], 0);
	});
	it('Pridecall does not boost the holder after a singles KO', () => {
		const [p, foe] = start('Pridecall');
		foe.hp = 1;
		hit(p, foe, 'tackle');
		battle.faintMessages();
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.spa, 0);
	});
	it('Royal Sun advances once per sunny turn and pays the active pride on the third hit', () => {
		const [p, foe] = start('Royal Sun', 'doubles');
		const ally = battle.p1.active[1];
		p.hp = ally.hp = 1000;
		hit(p, foe, 'heatwave');
		assert(p.volatiles.pridecharge);
		assert.equal(p.hp, 1250);
		hit(p, foe, 'ember');
		assert(!p.volatiles.highnoonready);
		battle.turn++;
		battle.field.setWeather('raindance', p);
		hit(p, foe, 'ember');
		assert(p.volatiles.pridecharge);
		battle.field.setWeather('sunnyday', p);
		hit(p, foe, 'ember');
		assert(p.volatiles.highnoonready);
		battle.turn++;
		foe.addVolatile('protect', foe);
		hit(p, foe, 'ember');
		assert(p.volatiles.highnoonready);
		foe.removeVolatile('protect');
		hit(p, foe, 'heatwave');
		assert(!p.volatiles.highnoonready && !p.volatiles.pridecharge);
		assert.equal(p.hp, 1750);
		assert.equal(ally.hp, 1500);
	});
	it('Hydroelectric full Dry Skin absorbs Water and retains Fire vulnerability', () => {
		const [p, t] = start('Hydroelectric');
		p.hp = 2000;
		hit(t, p, 'watergun');
		assert.equal(p.hp, 3000);
		assert(p.hasAbility('dryskin'));
		assert.equal(battle.runEvent('BasePower', t, p, battle.dex.getActiveMove('ember'), 100), 125);
	});
	it('Hydroelectric Water damage heals once per turn across multiple hits and targets', () => {
		const [p, t] = start('Hydroelectric', 'ffa');
		p.hp = 2000;
		hit(p, t, 'surf');
		assert.equal(p.hp, 2500);
		hit(p, t, 'watergun', { multihit: 2 });
		assert.equal(p.hp, 2500);
		battle.turn++;
		hit(p, t, 'watergun');
		assert.equal(p.hp, 3000);
	});
	it('Hydroelectric has no heal on Protect or failed damage and honors Heal Block', () => {
		const [p, t] = start('Hydroelectric');
		p.hp = 2000;
		t.addVolatile('protect', t);
		hit(p, t, 'watergun');
		assert.equal(p.hp, 2000);
		t.removeVolatile('protect');
		p.addVolatile('healblock', t);
		hit(p, t, 'watergun');
		assert.equal(p.hp, 2000);
	});
	it('Hydroelectric retains local sun damage, rain healing and field hooks', () => {
		const [p, t] = start('Hydroelectric');
		p.hp = 2000;
		battle.field.setWeather('sunnyday', p);
		battle.singleEvent(
			'Weather',
			p.getAbility(),
			p.abilityState,
			p,
			p,
			battle.dex.conditions.get('sunnyday')
		);
		assert.equal(p.hp, 1500);
		battle.field.setWeather('raindance', p);
		battle.singleEvent(
			'Weather',
			p.getAbility(),
			p.abilityState,
			p,
			p,
			battle.dex.conditions.get('raindance')
		);
		assert.equal(p.hp, 2000);
		assert.equal(p.getAbility().onResidual, Dex.abilities.get('dryskin').onResidual);
	});
	it('Solar Stride breaks all three screens before damage with no extra multiplier', () => {
		const [p, t] = start('Solar Stride');
		battle.field.setWeather('sunnyday', p);
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) t.side.addSideCondition(id, t);
		let hadScreen = true;
		battle.onEvent('Damage', battle.format, (d, target) => {
			if (target === t) hadScreen = !!t.side.sideConditions.lightscreen;
		});
		const hp = t.hp;
		hit(p, t, 'thunderbolt');
		const damage = hp - t.hp;
		assert.equal(hadScreen, false);
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) assert(!t.side.sideConditions[id]);
		p.setAbility('No Ability');
		const before = t.hp;
		hit(p, t, 'thunderbolt');
		assert.equal(before - t.hp, damage);
	});
	for (const mode of ['protect', 'ground', 'miss', 'cloudnine', 'nosun', 'status', 'nonElectric'])
		it('Solar Stride preserves screens under ' + mode, () => {
			const [p, t] = start(
				'Solar Stride',
				'singles',
				mode === 'cloudnine' ? 'Cloud Nine' : 'No Ability'
			);
			if (mode !== 'nosun') battle.field.setWeather('sunnyday', p);
			t.side.addSideCondition('lightscreen', t);
			if (mode === 'protect') t.addVolatile('protect', t);
			if (mode === 'ground') t.setType('Ground');
			hit(
				p,
				t,
				mode === 'status' ? 'thunderwave' : mode === 'nonElectric' ? 'watergun' : 'thunderbolt',
				mode === 'miss' ? { accuracy: 0 } : {}
			);
			assert(t.side.sideConditions.lightscreen);
		});
	it('Solar Stride retains Chlorophyll including Flower Garden but only sun breaks screens', () => {
		const [p, t] = start('Solar Stride');
		battle.field.terrain = 'flowergarden4';
		assert.equal(battle.runEvent('ModifySpe', p, t, null, 100), 200);
		t.side.addSideCondition('lightscreen', t);
		hit(p, t, 'thunderbolt');
		assert(t.side.sideConditions.lightscreen);
	});
	it('Frill Flash converts then disables only after damage, through the following turn', () => {
		const [p, t] = start('Frill Flash');
		p.boosts.spe = 6;
		let during = false;
		battle.onEvent('Damage', battle.format, (d, target) => {
			if (target === p) {
				during = true;
				assert(!t.volatiles.disable);
			}
		});
		battle.makeChoices('move electrify', 'move tackle');
		assert(during);
		assert.equal(t.volatiles.disable.move, 'tackle');
		assert.equal(t.volatiles.disable.source, p);
		assert.equal(t.volatiles.disable.duration, 1);
		battle.makeChoices('move splash', 'move splash');
		assert(!t.volatiles.disable);
		assert(p.hasAbility('dazzling'));
	});
	for (const mode of ['sleep', 'alreadyElectric', 'aromaveil', 'noability', 'lastPP'])
		it('Frill Flash skips ineligible conversion/Disable: ' + mode, () => {
			const [p, t] = start(
				mode === 'noability' ? 'No Ability' : 'Frill Flash',
				'singles',
				mode === 'aromaveil' ? 'Aroma Veil' : 'No Ability'
			);
			p.boosts.spe = 6;
			if (mode === 'sleep') {
				t.setStatus('slp');
				t.statusState.time = 5;
			}
			if (mode === 'lastPP') t.moveSlots.find(m => m.id === 'tackle').pp = 1;
			battle.makeChoices(
				'move electrify',
				mode === 'alreadyElectric' ? 'move thunderbolt' : 'move tackle'
			);
			assert(!t.volatiles.disable);
		});
	it('Frill Flash has no Disable merely from Electrify when the target already moved', () => {
		const [p, t] = start('Frill Flash');
		t.boosts.spe = 6;
		p.boosts.spe = -6;
		battle.makeChoices('move electrify', 'move tackle');
		assert(!t.volatiles.disable);
	});
	it('Frill Flash applies after a converted attack fails into Protect', () => {
		const [p, t] = start('Frill Flash');
		p.boosts.spe = 6;
		p.addVolatile('protect', p);
		battle.makeChoices('move electrify', 'move tackle');
		assert(t.volatiles.disable);
	});
	it('Frill Flash retains Dazzling priority protection', () => {
		const [p, t] = start('Frill Flash');
		const hp = p.hp;
		hit(t, p, 'quickattack');
		assert.equal(p.hp, hp);
	});
	it('Frill Flash in doubles attributes Disable to the actual opposing Electrify caster', () => {
		const [p, t] = start('Frill Flash', 'doubles');
		p.boosts.spe = 6;
		battle.makeChoices('move electrify 1, move splash', 'move tackle 2, move splash');
		assert(t.volatiles.disable);
		assert.equal(t.volatiles.disable.source, p);
		assert.equal(t.volatiles.disable.move, 'tackle');
		assert(!p.allies()[0].volatiles.disable);
	});
	it('Frill Flash in FFA attributes conversion to its caster', () => {
		const [p, t] = start('Frill Flash', 'ffa');
		p.boosts.spe = 6;
		battle.makeChoices('move electrify 1', 'move tackle 1', 'move splash', 'move splash');
		assert(t.volatiles.disable);
		assert.equal(t.volatiles.disable.source, p);
	});
	it('Dream Refuge leaves allied status intact when using Moonlight', () => {
		const [p, t] = start('Dream Refuge', 'triples');
		const [a, b] = p.allies();
		p.hp = 1000;
		a.hp = 2000;
		b.hp = 1000;
		a.setStatus('brn');
		b.setStatus('par');
		hit(p, p, 'moonlight');
		assert.equal(a.status, 'brn');
		assert.equal(b.status, 'par');
	});
});
