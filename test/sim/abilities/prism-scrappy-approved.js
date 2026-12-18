'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
function setup(species = 'Milotic', ability = 'Prism Scale') {
	battle = common.createBattle({ gameType: 'doubles', formatid: 'gen9nofielddoublesbattle' }, [
		[
			{ species, ability, moves: ['splash'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
		],
		[
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			{ species: 'Gengar', ability: 'No Ability', moves: ['splash'] },
		],
	]);
	battle.makeChoices('team 1,2', 'team 1,2');
	battle.field.terrain = '';
	battle.field.weather = '';
	return [battle.p1.active[0], battle.p1.active[1], battle.p2.active[0], battle.p2.active[1]];
}
describe('Approved Prism Scale and Hitmontop revisions', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('Prism Scale reduces only allies damage; suppression stops Friend Guard but not Marvel Scale', () => {
		const [p, a, q] = setup();
		const move = Dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('ModifyDamage', q, a, move, 100), 75);
		assert.equal(battle.runEvent('ModifyDamage', q, p, move, 100), 100);
		p.status = 'brn';
		assert.equal(battle.runEvent('ModifyDef', p, null, null, 100), 150);
		p.addVolatile('gastroacid', q);
		assert.equal(battle.runEvent('ModifyDamage', q, a, move, 100), 100);
		assert.equal(battle.runEvent('ModifyDef', p, null, null, 100), 150);
	});
	it('retains Swift Swim without Oblivious', () => {
		const [p, , q] = setup();
		battle.actions.useMove('taunt', q, { target: p });
		assert(p.volatiles.taunt);
		battle.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, -1);
		battle.field.setWeather('raindance');
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
	});
	it('Prism Scale and Royal Scales leave Marvel Scale to the Milotic passive', () => {
		const [p, a, q] = setup('Mew');
		p.status = 'brn';
		assert.equal(battle.runEvent('ModifyDef', p, null, null, 100), 100);
		p.setAbility('Royal Scales');
		assert.equal(battle.runEvent('ModifyDef', p, null, null, 100), 100);
		assert(p.hasAbility('mutableflesh'));
		assert.equal(battle.runEvent('ModifyDamage', q, a, Dex.getActiveMove('tackle'), 100), 75);
		assert.deepEqual(require('../../../dist/data/ability-components').AbilityComponents.prismscale, [
			'friendguard',
			'swiftswim', 'mutableflesh',
		]);
		assert(
			require('../../../dist/data/ability-components').AbilityComponents.royalscales.includes(
				'prismscale'
			)
		);
		assert.match(Dex.abilities.get('prismscale').desc, /Friend Guard/);
		assert(!Dex.abilities.get('prismscale').desc.includes('Marvel Scale'));
	});
	for (const suppressed of [false, true])
		for (const move of ['tackle', 'machpunch'])
			it('Hitmontop ' + move + ' keeps Ghost immunity while suppressed=' + suppressed, () => {
				const [p, , q, g] = setup('Hitmontop', 'No Ability');
				if (suppressed) p.addVolatile('gastroacid', q);
				assert.deepEqual(p.getPassives(), ['spinfiend']);
				const hp = g.hp;
				battle.actions.useMove(
					Object.assign(Dex.getActiveMove(move), { accuracy: true, willCrit: false }),
					p,
					{ target: g }
				);
				assert.equal(g.hp, hp);
				assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove(move), 40), 60);
				battle.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
				assert.equal(p.boosts.atk, -1);
			});
	it('Spin Fiend does not prevent Contrary from reversing Intimidate and other drops', () => {
		const [p, , q] = setup('Hitmontop', 'Contrary');
		battle.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 1);
		battle.boost({ def: -1 }, p, q, Dex.moves.get('tailwhip'));
		assert.equal(p.boosts.def, 1);
	});
});
