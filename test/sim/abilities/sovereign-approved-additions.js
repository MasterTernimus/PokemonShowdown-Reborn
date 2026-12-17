/* eslint-disable @stylistic/max-statements-per-line */
'use strict';
const assert = require('assert').strict, common = require('../../common');
const { Dex } = require('../../../dist/sim');
let battle;
function setup(species, ability, doubles = false) {
	const mon = (species = 'Mew', ability = 'No Ability') => ({ species, ability, moves: ['splash', 'airslash', 'arenitewall', 'auroraveil'] });
	battle = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [[mon(species, ability), mon(), mon()], [mon(), mon(), mon()]]); battle.makeChoices('team 123', 'team 123');
	const p = battle.p1.active[0], q = battle.p2.active[0]; if (p.species.id !== Dex.species.get(species).id)p.formeChange(species, null, true); p.setAbility(ability);
	for (const side of battle.sides) for (const m of side.pokemon)m.hp = m.maxhp = m.baseMaxhp = 4000; battle.randomChance = (n, d) => n >= d;
	return [p, q];
}
function hit(p, q, id, extra = {}) { const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra); battle.actions.useMove(move, p, { target: q }); battle.clearActiveMove(); return move; }
describe('Four approved Sovereign additions', () => {
	afterEach(() => { battle?.destroy(); battle = null; });
	for (const [species, ability, weather] of [
		['Charizard-Mega-Y', 'Sun Sovereign', 'sunnyday'], ['Drampa-Mega', 'Rain Sovereign', 'raindance'], ['Tyranitar-Mega', 'Sand Sovereign', 'sandstorm'],
		['Abomasnow-Mega', 'Frost Sovereign', 'hail'], ['Pidgeot-Mega', 'Storm Sovereign', 'deltastream'],
	]) it(ability + ' sets its eight-turn timer even under Cloud Nine', () => {
		const [p, q] = setup(species, ability);
		battle.field.weatherState.duration = 5;
		q.setAbility('Cloud Nine');
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(battle.field.weather, weather);
		assert.equal(battle.field.effectiveWeather(), '');
		assert.equal(battle.field.weatherState.duration, 8);
		q.setAbility('No Ability');
		assert.equal(battle.field.effectiveWeather(), weather);
		assert(battle.log.some(line => line.includes('|-weather|' + weather + '|[silent]|[turns] 8')));
		for (let turn = 1; turn <= 8; turn++) {
			battle.makeChoices('move splash', 'move splash');
			assert.equal(battle.field.weather, turn < 8 ? weather : '', 'turn ' + turn);
		}
	});
	for (const species of ['Charizard-Mega-Y', 'Mew']) it('Sun Sovereign leaves weather to the passive on ' + species, () => {
		const [p, q] = setup(species, 'Sun Sovereign');
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(q.boosts.atk, 0);
		assert.equal(battle.field.weather, species === 'Mew' ? '' : 'sunnyday');
	});
	for (const terrain of ['volcanicterrain', 'dragonsdenterrain']) {
		it('applies White Smoke once when Charizard Mega Evolves on ' + terrain, () => {
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[
				{ species: 'Charizard', item: 'Charizardite Y', ability: 'Rivalry', moves: ['splash'] },
			], [{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }]]);
			battle.makeChoices('team 1', 'team 1');
			const holder = battle.p1.active[0], foe = battle.p2.active[0];
			battle.field.setTerrain(terrain, holder);
			battle.makeChoices('move splash mega', 'move splash');
			assert.equal(holder.species.id, 'charizardmegay');
			assert(holder.hasAbility('whitesmoke'));
			assert.equal(holder.boosts.atk, 1);
			assert.equal(holder.boosts.spa, 1);
			battle.boost({ atk: -1 }, holder, foe, Dex.moves.get('growl'));
			assert.equal(holder.boosts.atk, 1);
			battle.boost({ spa: -2 }, holder, holder, Dex.moves.get('overheat'));
			assert.equal(holder.boosts.spa, -1);
		});
	}
	it('Sun grants Infernal Dominion with Drought as the Mega passive', () => {
		const [p, q] = setup('Charizard-Mega-Y', 'Sun Sovereign'); assert.deepEqual(p.getPassives(), ['drought']); assert(!p.hasAbility('unboundblaze')); assert(p.hasAbility('infernaldominion')); assert(!p.hasAbility('proficient')); assert(!p.hasAbility('moldbreaker'));
		const move = Dex.getActiveMove('tackle'); battle.runEvent('ModifyType', p, q, move, move); assert.equal(move.type, 'Normal');
		battle.field.terrain = 'volcanicterrain'; p.boosts.def = p.boosts.spd = 0; battle.singleEvent('Start', p.getAbility(), p.abilityState, p); assert.equal(p.boosts.def, 0); assert.equal(p.boosts.spd, 0); hit(p, q, 'flamethrower'); assert(p.volatiles.moltenguard);
	});
	for (const [species, ability] of [['Pidgeot', 'Updraft'], ['Pidgeot-Mega', 'Storm Sovereign']])it(ability + ' uses one entry budget across hits, ability changes and switching', () => {
		const [p, q] = setup(species, ability, true), ally = battle.p1.active[1]; hit(p, q, 'airslash', { damage: 100, multihit: 3 }); assert.equal(ally.boosts.spe, 1); assert.equal(p.boosts.spe, 0);
		p.setAbility('No Ability'); p.setAbility(ability); battle.singleEvent('Start', p.getAbility(), p.abilityState, p); hit(p, q, 'airslash', { damage: 100 }); assert.equal(ally.boosts.spe, 1);
		battle.makeChoices('switch 3, move 1', 'move 1, move 1'); battle.makeChoices('switch 3, move 1', 'move 1, move 1'); hit(p, q, 'airslash', { damage: 100 }); assert.equal(ally.boosts.spe, 2);
	});
	it('Updraft budget carries from base Pidgeot into Mega Pidgeot', () => {
		const [p, q] = setup('Pidgeot', 'Updraft'); hit(p, q, 'airslash', { damage: 100 }); assert.equal(p.boosts.spe, 1); p.formeChange('Pidgeot-Mega', null, true); p.setAbility('Storm Sovereign'); hit(p, q, 'airslash', { damage: 100 }); assert.equal(p.boosts.spe, 1);
	});
	it('Storm gives the holder one Speed boost when no living adjacent ally remains', () => {
		const [p, q] = setup('Pidgeot-Mega', 'Storm Sovereign', true); battle.p1.active[1].hp = 0; hit(p, q, 'airslash', { damage: 100 }); assert.equal(p.boosts.spe, 1);
	});
	for (const block of ['protect', 'ally', 'suppression'])it('Storm Updraft does not spend its entry allowance on ' + block, () => {
		const [p, q] = setup('Pidgeot-Mega', 'Storm Sovereign', true); if (block === 'protect')q.addVolatile('protect'); if (block === 'substitute') { q.addVolatile('substitute'); q.volatiles.substitute.hp = 1000; } if (block === 'suppression')p.addVolatile('gastroacid');
		hit(p, block === 'ally' ? battle.p1.active[1] : q, 'airslash', { damage: 100 }); assert(!p.m.updraftUsed);
	});
	it('Storm removes Keen Eye, keeps native No Guard and no Gale Wings, and preserves eight-turn replaceable winds', () => {
		const [p, q] = setup('Pidgeot-Mega', 'Storm Sovereign'); assert.deepEqual(p.getPassives(), ['noguard']); assert(!p.hasAbility('keeneye')); assert(!p.hasAbility('galewings')); assert(p.hasAbility('updraft'));
		battle.field.terrain = 'mirrorarenaterrain'; battle.singleEvent('Start', p.getAbility(), p.abilityState, p); assert.equal(p.boosts.accuracy, 0); assert(!p.volatiles.laserfocus); assert.equal(battle.field.weather, 'deltastream'); assert.equal(battle.field.weatherState.duration, 8);
		const move = Dex.getActiveMove('airslash'); assert.equal(battle.runEvent('ModifyPriority', p, q, move, 0), 0); assert.equal(battle.runEvent('Accuracy', q, p, move, 1), true);
		battle.field.setWeather('raindance', q, Dex.abilities.get('drizzle')); assert.equal(battle.field.weather, 'raindance');
	});
	it('Sand combines Battle Armor, Dark Aura and Unnerve', () => {
		const [p, q] = setup('Tyranitar-Mega', 'Sand Sovereign');
		assert.equal(battle.runEvent('CriticalHit', p, q, Dex.getActiveMove('slash')), false);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('crunch'), 100), 133);
		q.setItem('sitrusberry');
		q.hp = q.maxhp / 4;
		battle.runEvent('Update', q);
		assert.equal(q.item, 'sitrusberry');
		battle.boost({ spe: -1 }, p, q, Dex.moves.get('scaryface'));
		assert.equal(p.boosts.def, 2);
	});
	it('Sand retains eight-turn manual Arenite Wall without Rock chip', () => {
		const [p, q] = setup('Tyranitar-Mega', 'Sand Sovereign'); assert.equal(battle.field.weatherState.duration, 8); hit(p, p, 'arenitewall'); assert.equal(p.side.sideConditions.arenitewall.duration, 8); const hp = q.hp; battle.singleEvent('Residual', p.getAbility(), p.abilityState, p); assert.equal(hp - q.hp, 0);
	});
	it('Frost halves incoming Fire attacking stats and shares one slow across Grass and Ice', () => {
		const [p, q] = setup('Abomasnow-Mega', 'Frost Sovereign');
		assert.equal(battle.runEvent('ModifySpA', q, p, Dex.getActiveMove('flamethrower'), 100), 50);
		hit(p, q, 'energyball');
		hit(p, q, 'icebeam');
		assert.equal(q.boosts.spe, -1);
	});
	it('Frost retains Ice Body without Filter and eight-turn Aurora Veil without Ice chip', () => {
		const [p, q] = setup('Abomasnow-Mega', 'Frost Sovereign'); for (const id of ['rimebark', 'icebody', 'thickfat']) assert(p.hasAbility(id), id);
		assert(!p.hasAbility('filter')); assert.equal(battle.field.weatherState.duration, 8); hit(p, p, 'auroraveil'); assert.equal(p.side.sideConditions.auroraveil.duration, 8);
		const hp = q.hp; battle.singleEvent('Residual', p.getAbility(), p.abilityState, p); assert.equal(hp - q.hp, 0);
	});
	it('Rain remains without Berserk and retains its original component registry', () => {
		const [p] = setup('Drampa-Mega', 'Rain Sovereign'); assert(!p.hasAbility('berserk')); assert.deepEqual(require('../../../dist/data/ability-components').AbilityComponents.rainsovereign, ['drizzle']);
	});
});
