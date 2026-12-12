'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
describe('Golisopod selectable Tough Claws', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('gives base Golisopod Inner Focus and preserves its Mega and Aevian passives', () => {
		assert.deepEqual(Dex.species.get('golisopod').passives, ['innerfocus']);
		assert.deepEqual(Dex.species.get('golisopodmega').passives, ['toughclaws']);
		for (const s of Dex.species
			.all()
			.filter(s => s.id.startsWith('golisopod') && s.id.includes('aev')))
			assert(!s.passives?.includes('toughclaws'));
	});
	it('blocks Intimidate even when running Shell Armor', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Golisopod', ability: 'Shell Armor', moves: ['tackle'] }],
			[{ species: 'Arcanine', ability: 'Intimidate', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		assert.equal(battle.p1.active[0].boosts.atk, 0);
	});
	for (const mode of ['contact', 'noncontact', 'suppressed', 'other-slot', 'bypass'])
		it(mode, () => {
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[
					{
						species: 'Golisopod',
						ability: mode === 'other-slot' ? 'Shell Armor' : 'Tough Claws',
						moves: ['tackle'],
					},
				],
				[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
			]);
			battle.makeChoices('team 1', 'team 1');
			const p = battle.p1.active[0],
				q = battle.p2.active[0];
			if (mode === 'suppressed') p.addVolatile('gastroacid', q);
			const move = Dex.getActiveMove(mode === 'noncontact' ? 'swift' : 'tackle');
			if (mode === 'bypass') move.ignoreAbility = true;
			assert.equal(battle.runEvent('BasePower', p, q, move, 100), ['noncontact', 'other-slot', 'suppressed'].includes(mode) ? 100 : 130);
			assert.equal(p.boosts.atk, 0);
		});
	it('Rock Blast is already a physical bullet move', () => {
		const m = Dex.moves.get('rockblast');
		assert.equal(m.category, 'Physical');
		assert.equal(m.flags.bullet, 1);
	});
});
