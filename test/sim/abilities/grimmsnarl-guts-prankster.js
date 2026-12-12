'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Base Grimmsnarl Guts and Prankster', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(ability = 'Guts') {
		const m = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle'] };
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...m, species: 'Grimmsnarl', ability }, m],
			[m, m],
		]);
		b.makeChoices('team 12', 'team 12');
		return [b.p1.active[0], b.p2.active[0]];
	}
	it('synchronizes Azzy and preserves shared Wicked Weave', () => {
		assert.deepEqual(Dex.species.get('grimmsnarl').abilities, {
			0: 'Guts',
			1: 'Prankster',
			H: 'Frisk',
		});
		assert.deepEqual(Dex.species.get('grimmsnarl').passives, ['tanglinghair']);
		assert.deepEqual(
			Dex.species.get('grimmsnarlazzy').abilities,
			Dex.species.get('grimmsnarl').abilities
		);
		assert.deepEqual(Dex.species.get('grimmsnarlazzy').passives, ['tanglinghair']);
		for (const id of ['grimmsnarlgmax', 'grimmsnarlgmaxazzy'])
			assert.equal(Dex.species.get(id).abilities[0], 'Wicked Snare');
		assert(Dex.abilities.get('wickedweave').exists);
	});
	it('uses Guts1.5x Attack under status without Wicked Weave', () => {
		const [p, q] = setup();
		assert(!p.hasAbility('wickedweave'));
		p.setStatus('brn');
		assert.equal(b.runEvent('ModifyAtk', p, q, Dex.getActiveMove('tackle'), 100), 150);
		assert(!p.hasAbilityOrPassive('overcoat'));
	});
	for (const ability of ['Guts', 'Prankster'])
		it('checks selectable status priority under ' + ability, () => {
			const [p, q] = setup(ability);
			assert.equal(b.runEvent('ModifyPriority', p, q, Dex.getActiveMove('thunderwave'), 0), ability === 'Prankster' ? 1 : 0);
			p.addVolatile('gastroacid');
			assert.equal(b.runEvent('ModifyPriority', p, q, Dex.getActiveMove('thunderwave'), 0), 0);
		});
});
