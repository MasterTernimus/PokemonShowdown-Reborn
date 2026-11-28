/* eslint-disable @stylistic/max-statements-per-line */
'use strict';
const assert = require('assert').strict, common = require('../../common');
const { Dex } = require('../../../dist/sim');
let battle;
function setup(species = 'Blastoise', ability = 'Water Barrage', doubles = false) {
	const mon = (species = 'Mew', ability = 'No Ability') => ({ species, ability, moves: ['splash', 'waterpulse', 'followme', 'darkpulse'] });
	battle = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [[mon(species, ability), mon()], [mon(), mon()]]); battle.makeChoices('team 12', 'team 12');
	const p = battle.p1.active[0], q = battle.p2.active[0]; if (p.species.id !== Dex.species.get(species).id)p.formeChange(species, null, true); p.setAbility(ability);
	battle.field.terrain = ''; battle.field.weather = ''; for (const side of battle.sides) for (const m of side.pokemon)m.hp = m.maxhp = m.baseMaxhp = 1600; return [p, q];
}
describe('Tidal Monarch armor and separate Bombardment Stalwart', () => {
	afterEach(() => { battle?.destroy(); battle = null; });
	it('Tidal Crown retains Stalwart and adds Tidal Monarch’s Dual Wield', () => {
		const [p, q] = setup('Mew', 'Tidal Crown'); battle.field.terrain = 'newworldterrain'; p.boosts.spa = 0;
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p); assert.equal(p.boosts.spa, 1);
		const move = Dex.getActiveMove('waterpulse'); battle.runEvent('ModifyMove', p, q, move, move); assert.equal(move.multihit, 2); assert(move.tracksTarget); assert(p.hasAbility('stalwart'));
	});
	it('gains the full Monarch package once when Blastoise Gigantamaxes from Rain Dish', () => {
		battle = common.createBattle({ formatid: 'gen9factoryfield' }, [[
			{ species: 'Blastoise', gigantamax: true, ability: 'Rain Dish', moves: ['darkpulse', 'waterpulse', 'splash'] },
		], [{ species: 'Blissey', ability: 'No Ability', moves: ['splash'] }]]);
		battle.makeChoices('team 1', 'team 1');
		const p = battle.p1.active[0], q = battle.p2.active[0];
		battle.makeChoices('move darkpulse dynamax', 'move splash');
		assert.equal(p.species.id, 'blastoisegmax');
		assert.equal(p.ability, 'fortressshell');
		for (const component of ['waterbarrage', 'dualwield', 'shellarmor', 'guardianpresence', 'stalwart']) {
			assert(p.hasAbility(component), component);
		}
		assert(battle.log.some(line => line === '|-hitcount|p2a: Blissey|2'), battle.log.join('\n'));
		const tackle = Dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('CriticalHit', p, q, tackle), false);
		assert.equal(battle.runEvent('ModifyDamage', q, p, tackle, 100), 80);
		assert.equal(battle.runEvent('ModifyAccuracy', q, p, tackle, 80), 88);
		battle.boost({ atk: -1 }, p, q, Dex.moves.get('growl'));
		assert.equal(p.boosts.spd, 2);
		battle.field.terrain = 'dragonsdenterrain';
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(p.boosts.def, 1);
		assert.equal(battle.runEvent('ModifyDamage', q, p, tackle, 100), 100);
	});
	for (const [species, ability] of [['Blastoise', 'Water Barrage'], ['Blastoise-Mega', 'Siege Launcher'], ['Mew', 'Water Barrage'], ['Mew', 'Siege Launcher']]) {
		for (const field of ['newworldterrain', 'starlightarenaterrain', 'fairytaleterrain', 'chessboardterrain'])it(species + '/' + ability + ' has the approved Stalwart entry on ' + field, () => {
			const [p] = setup(species, ability); battle.field.terrain = field; p.boosts.spa = 0; battle.singleEvent('Start', p.getAbility(), p.abilityState, p); assert.equal(p.boosts.spa, ability === 'Siege Launcher' ? 1 : 0); assert.equal(p.hasAbility('stalwart'), ability === 'Siege Launcher');
			p.boosts.spa = 0; p.addVolatile('gastroacid'); battle.singleEvent('Start', p.getAbility(), p.abilityState, p); assert.equal(p.boosts.spa, 0);
		});
		it(species + '/' + ability + ' owns one Dual Wield pair and preserves singles/FFA modifiers', () => {
			const [p, q] = setup(species, ability); for (const game of ['singles', 'freeforall']) {
				battle.gameType = game; const m = Dex.getActiveMove('darkpulse'); battle.runEvent('ModifyMove', p, q, m, m); assert.equal(m.multihit, 2); assert.equal(m.multihitType, 'dualwield'); assert.equal(!!m.tracksTarget, ability === 'Siege Launcher');
				for (const hit of [1, 2]) { m.hit = hit; assert.equal(battle.runEvent('BasePower', p, q, m, 100), ability === 'Siege Launcher' ? (game === 'freeforall' || hit === 1 ? 150 : 15) : 60); }
			}
			for (const id of ['selfsufficient', 'proficient', 'moldbreaker'])assert(!p.hasAbility(id), id); assert.equal(p.hasAbility('shellarmor'), ability === 'Water Barrage'); if (species === 'Blastoise-Mega')assert(p.getPassives().includes('proficient'));
		});
		it(species + '/' + ability + ' has no chip across consecutive residuals', () => {
			const [p, q] = setup(species, ability); p.hp = 800; for (const damage of [0, 0, 0, 0]) { const hp = q.hp; battle.singleEvent('Residual', p.getAbility(), p.abilityState, p); assert.equal(hp - q.hp, damage); assert.equal(p.hp, 800); }
			const hp = q.hp, stage = p.abilityState.waterBarrageStage; p.addVolatile('gastroacid'); battle.singleEvent('Residual', p.getAbility(), p.abilityState, p); assert.equal(q.hp, hp); assert.equal(p.abilityState.waterBarrageStage, stage);
		});
		it(species + '/' + ability + ' handles Follow Me according to its own Stalwart component', () => {
			const [p, q] = setup(species, ability, true), redirect = battle.p2.active[1]; redirect.addVolatile('followme'); battle.actions.useMove(Object.assign(Dex.getActiveMove('watergun'), { accuracy: true, damage: 100 }), p, { target: q }); assert.equal(q.hp, ability === 'Siege Launcher' ? 1500 : 1600); assert.equal(redirect.hp, ability === 'Siege Launcher' ? 1600 : 1500);
			p.addVolatile('gastroacid'); battle.actions.useMove(Object.assign(Dex.getActiveMove('watergun'), { accuracy: true, damage: 100 }), p, { target: q }); assert.equal(q.hp, ability === 'Siege Launcher' ? 1500 : 1600); assert.equal(redirect.hp, ability === 'Siege Launcher' ? 1500 : 1400);
		});
	}
	it('has no residual damage to foes or allies', () => {
		const [p, q] = setup('Blastoise', 'Water Barrage', true), ally = battle.p1.active[1]; q.setAbility('Water Absorb'); battle.singleEvent('Residual', p.getAbility(), p.abilityState, p); assert.equal(q.hp, 1600); assert.equal(ally.hp, 1600); assert.equal(battle.p2.active[1].hp, 1600);
	});
	it('ordinary fields grant no entry boost and status/ineligible moves gain no extra pair', () => {
		const [p, q] = setup(); battle.singleEvent('Start', p.getAbility(), p.abilityState, p); assert.equal(p.boosts.spa, 0); for (const id of ['splash', 'tackle', 'bulletseed']) { const m = Dex.getActiveMove(id), old = m.multihit; battle.runEvent('ModifyMove', p, q, m, m); assert.deepEqual(m.multihit, old); }
	});
});
