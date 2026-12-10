'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const {Dex} = require('../../../dist/sim');
const {getGigantamaxSignature} = require('../../../dist/sim/gigantamax');
const {raidRoles} = require('../../../dist/data/gmax-raid-pressure');

describe('Hoenn pressure, G-Max raid phases and Z-Power', () => {
	let battle;
	const filler = {species: 'Mew', ability: 'No Ability', moves: ['splash']};
	afterEach(() => { battle?.destroy(); battle = null; });
	function setup(species, stone) {
		battle = common.createBattle({gameType: 'doubles'}, [
			[{species: raidRoles[species] ? Dex.species.get(species).baseSpecies : species,
				item: stone, gigantamax: !!raidRoles[species], moves: ['splash']}, filler, filler], [filler, filler],
		]);
		const holder = battle.p1.active[0];
		if (stone) assert(battle.actions.runMegaEvo(holder));
		if (raidRoles[species]) {
			holder.formeChange(species, Dex.conditions.get('dynamax'), true);
			assert.equal(holder.species.id, species);
		}
		for (const mon of battle.getAllActive()) mon.maxhp = mon.baseMaxhp = mon.hp = 16000;
		return [holder, battle.p2.active[0], battle.p1.active[1]];
	}
	function attack(p, t, id, overrides) {
		const move = Object.assign(Dex.getActiveMove(id), {accuracy: true, willCrit: false, secondaries: null}, overrides);
		battle.actions.useMove(move, p, {target: t});
		battle.clearActiveMove();
	}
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
		attack(p, t, move, {multihit: 2});
		assert(p.volatiles[stage + 'charge']);
		assert.equal(p.hp, 9000);
		attack(p, t, move);
		assert(p.volatiles[stage + 'ready']);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.equal(p.getSwitchRequestData().bankedPressure, 2);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		if (stage === 'levee') p.setStatus('brn');
		ally.hp = 3000;
		attack(p, t, move);
		assert(!p.volatiles[stage + 'ready']);
		if (stage === 'canopy') assert.equal(ally.hp, 7000);
		if (stage === 'levee') {
			assert.equal(p.status, '');
			assert.equal(p.side.sideConditions.mist.duration, 3);
		}
		if (stage === 'footwork') {
			assert(p.volatiles.footworkguard);
			assert.equal(battle.runEvent('ModifyDamage', t, p, Dex.getActiveMove('tackle'), 100), 65);
			attack(t, p, 'psychic'); assert(p.volatiles.footworkguard);
			attack(t, p, 'tackle'); assert(!p.volatiles.footworkguard);
		}
	});
	it('assigns every loaded G-Max form and no other form', () => {
		const forms = Dex.species.all().filter(s => s.forme.includes('Gmax'));
		assert.deepEqual(Object.keys(raidRoles).sort(), forms.map(s => s.id).sort());
		for (const form of forms) {
			const name = getGigantamaxSignature(Dex, form);
			assert(name && Dex.moves.get(name).isMax, form.name);
		}
		assert.equal(getGigantamaxSignature(Dex, Dex.species.get('urshifurapidstrikegmax')), 'G-Max Rapid Flow');
		assert.equal(getGigantamaxSignature(Dex, Dex.species.get('toxtricityaeviangmax')), 'G-Max Flare Shock');
	});
	for (const [species, signature, role] of [
		['charizardgmax', 'gmaxwildfire', 'assault'], ['blastoisegmax', 'gmaxcannonade', 'bulwark'],
		['alcremiegmax', 'gmaxfinale', 'rally'], ['meowthgmax', 'gmaxgoldrush', 'breach'],
	]) it(species + ' earns and releases its raid ability over two separate turns', () => {
		const [p, t, ally] = setup(species);
		assert.equal(Dex.moves.get(signature).name, p.canGigantamax);
		const phase = 'raid' + role;
		attack(ally, p, 'watergun'); assert(!p.volatiles.raidcharge);
		attack(t, p, 'watergun', {multihit: 2}); assert(p.volatiles.raidcharge, [p.species.id, p.ability, ...battle.log.slice(-8)].join('\n'));
		attack(t, p, 'tackle'); assert(!p.volatiles[phase]);
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		attack(t, p, 'watergun'); assert(p.volatiles[phase]);
		p.hp = ally.hp = 6000;
		attack(p, t, 'watergun'); assert(p.volatiles[phase]);
		t.addVolatile('protect'); attack(p, t, signature, {isZOrMaxPowered: true}); assert(p.volatiles[phase], battle.log.slice(-15).join('\n'));
		t.removeVolatile('protect');
		t.side.addSideCondition('lightscreen', t);
		const offenseBefore = t.boosts.atk + t.boosts.spa;
		attack(p, t, signature, {isZOrMaxPowered: true});
		assert(!p.volatiles[phase]);
		if (role === 'bulwark') assert.equal(p.hp, 6000 + Math.floor(p.baseMaxhp / 6));
		if (role === 'rally') assert(ally.hp >= 8000);
		if (role === 'breach') { assert(!t.side.getSideCondition('lightscreen')); assert.equal(t.boosts[Dex.moves.get(signature).category === 'Physical' ? 'def' : 'spd'], -1); }
		if (role === 'assault') assert.equal(t.boosts.atk + t.boosts.spa, offenseBefore - 1);
		attack(t, p, 'tackle'); assert(!p.volatiles.raidcharge);
	});
	it('works through the field Singles G-Max button, loses pressure on switching, and can rebuild', () => {
		battle = common.createBattle({formatid: 'gen9mistyfieldadrienn'}, [
			[{species: 'Charizard', gigantamax: true, moves: ['flamethrower', 'splash']}, filler],
			[{species: 'Blissey', moves: ['pound', 'splash']}],
		]);
		battle.makeChoices('team 12', 'team 1');
		const p = battle.p1.active[0], t = battle.p2.active[0];
		t.hp = t.baseMaxhp = t.maxhp = 16000;
		battle.makeChoices('move flamethrower dynamax', 'move pound');
		assert.equal(p.species.id, 'charizardgmax');
		assert(p.volatiles.raidcharge);
		battle.makeChoices('switch 2', 'move splash');
		assert(!p.volatiles.raidcharge);
		battle.makeChoices('switch 2', 'move pound');
		assert(p.volatiles.raidcharge);
		battle.makeChoices('move flamethrower', 'move pound');
		assert(p.volatiles.raidassault);
		battle.makeChoices('move flamethrower', 'move splash');
		assert(!p.volatiles.raidassault);
		assert(battle.log.some(line => line.includes('|-activate|') && line.includes('Raid Assault')));
	});
	it('enemy Substitute damage, allied attacks, and an unrelated ability cannot charge a raid phase', () => {
		const [p, t, ally] = setup('blastoisegmax');
		p.addVolatile('substitute', p);
		attack(t, p, 'tackle');
		assert(!p.volatiles.raidcharge);
		p.removeVolatile('substitute');
		attack(ally, p, 'tackle');
		p.setAbility('Own Tempo');
		attack(t, p, 'tackle');
		assert(!p.volatiles.raidcharge);
	});
	it('a paid Z-Move breaks raid pressure and uses its unlowered offense for that attack alone', () => {
		const [p, t] = setup('blastoisegmax');
		t.setItem('normaliumz');
		const raw = Dex.moves.get('tackle');
		const z = battle.actions.getActiveZMove(raw, t);
		battle.randomizer = damage => damage;
		const damage = () => battle.actions.getDamage(t, p, Object.assign({...z}, {willCrit: false}));
		const base = damage();
		t.boosts.atk = -3;
		assert.equal(damage(), base);
		assert.equal(t.boosts.atk, -3);
		attack(t, p, 'tackle'); assert(p.volatiles.raidcharge, [p.species.id, p.ability, ...battle.log.slice(-8)].join('\n'));
		battle.actions.useMove(raw, t, {target: p, zMove: z.name});
		assert(!p.volatiles.raidcharge);
	});
	it('a status Z-Move repairs one stage and retains its native Z bonus', () => {
		const [p] = setup('Mew');
		p.setItem('normaliumz');
		p.boosts.def = -3; p.boosts.spe = -1;
		const boost = Dex.getActiveMove('splash');
		assert(battle.actions.runZPower(boost, p));
		assert.deepEqual([p.boosts.def, p.boosts.spe, p.boosts.atk], [-2, -1, 3]);
	});
});
