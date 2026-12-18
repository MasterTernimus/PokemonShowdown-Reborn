'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { getGigantamaxSignature } = require('../../../dist/sim/gigantamax');

describe('Starter Mega pressure', () => {
	let battle;
	const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	afterEach(() => { battle?.destroy(); battle = null; });
	function setup(species, stone, y = false) {
		battle = common.createBattle({ gameType: 'doubles' }, [
			[{ species,
				item: stone, moves: ['splash'] }, filler, filler], [filler, filler],
		]);
		const holder = battle.p1.active[0];
		assert(y ? battle.actions.runMegaEvoY(holder) : battle.actions.runMegaEvo(holder));
		for (const mon of battle.getAllActive()) mon.maxhp = mon.baseMaxhp = mon.hp = 16000;
		return [holder, battle.p2.active[0], battle.p1.active[1]];
	}
	it('Mega Blaziken gets Flying STAB once for physical and special moves', () => {
		const [p, t] = setup('Blaziken', 'Blazikenite');
		assert(p.hasAbility('flyingstab'));
		const stab = (id, multiplier) => battle.runEvent('ModifySTAB', p, t, Dex.getActiveMove(id), multiplier);
		assert.equal(stab('bravebird', 1), 1.5);
		assert.equal(stab('airslash', 1), 1.5);
		assert.equal(stab('earthquake', 1), 1);
		p.setType('Flying');
		assert.equal(stab('bravebird', 1.5), 1.5);
	});
	function attack(p, t, id, overrides) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, overrides);
		battle.actions.useMove(move, p, { target: t });
		battle.clearActiveMove();
	}
	for (const id of ['flamethrower', 'aurasphere', 'flareblitz', 'closecombat', 'tropkick']) {
		it('triggers Flare Step and Footwork with ' + id, () => {
			const [p, t] = setup('Blaziken', 'Blazikenite');
			p.side.addSideCondition('spikes', t);
			attack(p, t, id);
			assert(!p.side.sideConditions.spikes);
			assert(p.volatiles.footworkcharge);
			assert(!p.volatiles.footworkready);
		});
	}
	it('banks both Heat Wave targets, then releases once on a special Fighting hit', () => {
		const [p, t] = setup('Blaziken', 'Blazikenite');
		p.hp = 8000;
		for (let i = 0; i < 3; i++) p.side.addSideCondition('spikes', t);
		attack(p, t, 'heatwave');
		assert.equal(p.hp, 9000);
		assert.equal(p.side.sideConditions.spikes.layers, 2);
		assert(p.volatiles.footworkready && !p.volatiles.footworkguard);
		attack(p, t, 'focusblast');
		assert.equal(p.hp, 11000);
		assert.equal(p.side.sideConditions.spikes.layers, 2);
		assert(!p.volatiles.footworkready && p.volatiles.footworkguard);
		assert.equal(battle.runEvent('ModifyDamage', t, p, Dex.getActiveMove('tackle'), 100), 65);
		attack(t, p, 'tackle');
		assert(!p.volatiles.footworkguard);
		assert.equal(battle.runEvent('ModifyDamage', t, p, Dex.getActiveMove('tackle'), 100), 100);
	});
	it('requires enemy HP for Footwork, while Flare Step also works on a Substitute', () => {
		const [p, t, ally] = setup('Blaziken', 'Blazikenite');
		p.hp = 8000;
		p.side.addSideCondition('spikes', t);
		attack(p, t, 'shadowball');
		attack(p, ally, 'flamethrower');
		t.addVolatile('protect');
		attack(p, t, 'aurasphere');
		t.removeVolatile('protect');
		assert(p.side.sideConditions.spikes);
		t.addVolatile('substitute', t);
		attack(p, t, 'flamethrower');
		assert(!p.side.sideConditions.spikes);
		assert.equal(p.hp, 8000);
		assert(!p.volatiles.footworkcharge && !p.volatiles.footworkready && !p.volatiles.footworkguard);
	});
	for (const [species, stone, move, stage] of [
		['Sceptile', 'Sceptilite', 'leafblade', 'canopy'],
		['Blaziken', 'Blazikenite', 'blazekick', 'footwork'],
		['Swampert', 'Swampertite', 'waterpulse', 'levee'],
	]) it(species + ' banks stages, counts one charge per attack, and releases its own payoff', () => {
		const [p, t, ally] = setup(species, stone);
		p.hp = 8000;
		t.addVolatile('protect');
		attack(p, t, move);
		assert(!p.volatiles[stage + 'charge']);
		t.removeVolatile('protect');
		attack(p, t, move, { multihit: 2 });
		assert(p.volatiles[stage + 'charge']);
		assert.equal(p.hp, 9000);
		attack(p, t, move);
		assert(p.volatiles[stage + 'ready']);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.equal(p.getSwitchRequestData().bankedPressure, 2);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		ally.hp = 3000;
		attack(p, t, move);
		assert(!p.volatiles[stage + 'ready']);
		if (stage === 'canopy') assert.equal(ally.hp, 7000);
		if (stage === 'levee') {
			assert.equal(p.side.sideConditions.mudbank.duration, 3);
			battle.randomizer = damage => damage;
			attack(t, ally, 'tackle');
			assert(p.side.sideConditions.mudbank);
			const before = ally.hp;
			attack(t, ally, 'shadowball');
			const reduced = before - ally.hp;
			assert(!p.side.sideConditions.mudbank);
			const after = ally.hp;
			attack(t, ally, 'shadowball');
			assert(Math.abs((after - ally.hp) - reduced * 2) <= 1);
			assert.equal(p.side.sideConditions.mist.duration, 3);
		}
		if (stage === 'footwork') {
			assert(p.volatiles.footworkguard);
			assert.equal(battle.runEvent('ModifyDamage', t, p, Dex.getActiveMove('tackle'), 100), 65);
			attack(t, p, 'psychic'); assert(p.volatiles.footworkguard);
			attack(t, p, 'tackle'); assert(!p.volatiles.footworkguard);
		}
	});
	for (const [species, stone, y, build, finish, stage] of [
		['Feraligatr', 'Feraligite', false, 'bite', 'riptidefang', 'lockjaw'],
		['Meganium', 'Meganiumite', false, 'magicalleaf', 'solarbeam', 'shelter'],
		['Meganium', 'Meganiumite', true, 'ember', 'solarbeam', 'solarbrand'],
	]) it(stage + ' banks charges and releases on its transformed signature', () => {
		const [p, t, ally] = setup(species, stone, y);
		attack(p, t, build, { multihit: 2 });
		assert(p.volatiles[stage + 'charge'], p.species.id + ' ' + battle.log.slice(-8));
		if (stage === 'lockjaw') attack(t, p, 'tackle');
		else attack(p, t, build);
		assert(p.volatiles[stage + 'ready']);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.equal(p.getSwitchRequestData().bankedPressure, 2);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		t.addVolatile('protect');
		attack(p, t, finish); assert(p.volatiles[stage + 'ready']);
		t.removeVolatile('protect');
		attack(p, t, build); assert(p.volatiles[stage + 'ready']);
		if (stage === 'shelter') ally.setStatus('brn');
		attack(p, t, finish);
		assert(!p.volatiles[stage + 'ready'], battle.log.slice(-10).join('\n'));
		if (stage === 'lockjaw') {
			assert.equal(t.volatiles.lockjawtrap.duration, 2);
			battle.makeChoices('move splash, move splash', 'move splash, move splash');
			assert.equal(t.volatiles.lockjawtrap.duration, 1);
			battle.makeChoices('move splash, move splash', 'move splash, move splash');
			assert(!t.volatiles.lockjawtrap);
		} else if (stage === 'shelter') {
			assert.equal(ally.status, '');
			assert.equal(p.side.sideConditions.reflect.duration, 3);
		} else {
			assert.equal(t.status, 'brn');
			attack(p, t, build); attack(p, t, build);
			p.hp = 1000;
			attack(p, t, finish);
			assert.equal(p.hp, 5000);
		}
	});
	it('resolves each G-Max form signature', () => {
		const forms = Dex.species.all().filter(s => s.forme.includes('Gmax'));
		for (const form of forms) {
			const name = getGigantamaxSignature(Dex, form);
			assert(name && Dex.moves.get(name).isMax, form.name);
		}
		assert.equal(getGigantamaxSignature(Dex, Dex.species.get('urshifurapidstrikegmax')), 'G-Max Rapid Flow');
		assert.equal(getGigantamaxSignature(Dex, Dex.species.get('toxtricityaeviangmax')), 'G-Max Flare Shock');
	});
});
