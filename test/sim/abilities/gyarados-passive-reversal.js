'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
function setup(ability = 'Unbridled Wrath', foeAbility = 'No Ability') {
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[
			{ species: 'Gyarados', ability, item: 'Gyaradosite', moves: ['waterfall', 'splash'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
		],
		[{ species: 'Mew', ability: foeAbility, moves: ['splash'] }],
	]);
	battle.makeChoices('team 12', 'team 1');
	battle.field.terrain = '';
	return [battle.p1.active[0], battle.p2.active[0]];
}
describe('Gyarados approved selected/passive reversal', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('keeps the approved ordinary and Mega Gyarados lineup; no ordinary cosmetic variants exist', () => {
		assert.deepEqual(
			Dex.species
				.all()
				.filter(s => s.id.includes('gyarados'))
				.map(s => s.id)
				.sort(),
			['gyarados', 'gyaradosaevian', 'gyaradosaevianmega', 'gyaradosmega']
		);
		const s = Dex.species.get('gyarados');
		assert.deepEqual(s.abilities, { 0: 'Unbridled Wrath', 1: 'Intimidate', H: 'Moxie' });
		assert.deepEqual(s.passives, ['stormscales']);
		assert(!s.cosmeticFormes?.length);
		assert.deepEqual(Dex.species.get('gyaradosmega').abilities, { 0: 'Unleashed Ego' });
		assert.deepEqual(Dex.species.get('gyaradosmega').passives, ['dreadwake']);
		assert.deepEqual(Dex.species.get('gyaradosaevian').abilities, {
			0: 'Multiscale',
			1: 'Competitive',
			H: 'Intimidate',
		});
		assert.deepEqual(Dex.species.get('gyaradosaevianmega').abilities, { 0: 'Helios' });
		assert.deepEqual(Dex.species.get('gyaradosaevian').passives, ['ashenwake']);
		assert.deepEqual(Dex.species.get('gyaradosaevianmega').passives, ['afterglow']);
	});
	for (const ability of ['Unbridled Wrath', 'Moxie', 'Intimidate'])
		it(ability + ' gets Intimidate only when selected, with Storm Scales passive', () => {
			const [p, q] = setup(ability);
			assert.equal(q.boosts.atk, ability === 'Intimidate' ? -1 : 0);
			assert.equal(
				battle.log.filter(l => l.includes('|-unboost|p2a:') && l.includes('|atk|1')).length,
				ability === 'Intimidate' ? 1 : 0
			);
			assert.deepEqual(p.getPassives(), ['stormscales']);
		});
	it('Neutralizing Gas suppresses selected Intimidate while preserving Storm Scales', () => {
		const [p, q] = setup('Intimidate', 'Neutralizing Gas');
		assert(p.ignoringAbility());
		assert.equal(q.boosts.atk, 0);
		assert.deepEqual(p.getPassives(), ['stormscales']);
	});
	for (const ability of ['Unbridled Wrath', 'Intimidate', 'Moxie'])
		it(ability + ' Mega transition gains Dread Wake without extra Intimidate', () => {
			const [p, q] = setup(ability);
			const before = battle.log.filter(
				l => l.includes('|-unboost|p2a:') && l.includes('|atk|1')
			).length;
			assert(battle.actions.runMegaEvo(p));
			assert.equal(p.species.id, 'gyaradosmega');
			assert.equal(p.ability, 'unleashedego');
			assert.deepEqual(p.getPassives(), ['dreadwake']);
			assert.equal(q.boosts.atk, ability === 'Intimidate' ? -1 : 0);
			assert.equal(
				battle.log.filter(l => l.includes('|-unboost|p2a:') && l.includes('|atk|1')).length,
				before
			);
			assert(!p.hasAbilityOrPassive('unbridledwrath'));
			assert(!p.hasAbilityOrPassive('sheerforce'));
		});
	for (const suppressed of [false, true])
		it('Wrath is a suppressible selected package: ' + suppressed, () => {
			const [p, q] = setup();
			if (suppressed) p.addVolatile('gastroacid', q);
			const m = Dex.getActiveMove('waterfall');
			battle.runEvent('ModifyMove', p, q, m, m);
			assert.equal(!!m.hasSheerForce, !suppressed);
			assert.equal(battle.runEvent('BasePower', p, q, m, 100), suppressed ? 100 : 130);
			assert.deepEqual(p.getPassives(), ['stormscales']);
		});
	it('Moxie has no inherited Wrath components', () => {
		const [p, q] = setup('Moxie');
		assert(!p.hasAbilityOrPassive('sheerforce'));
		assert(!p.hasAbilityOrPassive('innerfocus'));
		const m = Dex.getActiveMove('waterfall');
		battle.runEvent('ModifyMove', p, q, m, m);
		assert(m.secondaries?.length);
		assert(!m.hasSheerForce);
	});
	it('switching back in activates selected Intimidate once again', () => {
		const [p, q] = setup('Intimidate');
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(battle.p1.active[0], p);
		assert.equal(q.boosts.atk, -2);
	});
});
