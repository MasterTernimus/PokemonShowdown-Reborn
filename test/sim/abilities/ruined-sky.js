'use strict';
const assert = require('assert').strict,
	common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
let battle;
function setup(species, ability = 'Ruined Sky', foe = 'Mew', foeAbility = 'No Ability') {
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[{ species, ability, moves: ['tackle', 'earthquake', 'surf'] }],
		[{ species: foe, ability: foeAbility, moves: ['splash'] }],
	]);
	if (battle.requestState === 'teampreview') battle.makeChoices('team 1', 'team 1');
	return battle.p1.active.concat(battle.p2.active);
}
function hit(p, q, id) {
	const hp = q.hp;
	const m = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false });
	battle.actions.useMove(m, p, { target: q });
	return hp - q.hp;
}
describe('Ruined Sky approved signature', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('preserves the signatures alongside recorded later revisions and unchanged stats/types', () => {
		const before = require('../../../artifacts/ruined-sky/before.json');
		for (let old of before) {
			old = require('./passive-approval-overlays').snapshot(old);
			const s = Dex.species.get(old.id);
			assert.deepEqual(
				s.abilities,
				{
					...old.abilities,
					...({
						escavalier: { 0: 'Tough Claws', 1: 'Divine Favor', H: 'Lanceguard', S: 'Hollow Hero' },
						sirfetchd: { 1: 'Ruined Sky' },
						tinkaton: { 1: 'Apocalyptic Flame' },
						gallade: { 1: 'Ruptured Heaven' },
						skarmory: { H: 'Burning Quake' },
						corviknight: { 1: 'Skywarden', H: 'Steelwing Escort', 0: 'Burning Quake' },
						dusknoir: { 0: 'Cursed Collection', H: 'The World' },
						overqwil: { 1: 'Swift Venom' },

					}[old.id] || {}),
				},
				old.id
			);
			assert.deepEqual(
				s.passives,
				{
					golisopod: ['innerfocus'],
					overqwil: ['aftermath'],
					beartic: ['thickfat'],
					corviknight: ['mirrorarmor'],
					dragonitemega: ['multiscale'],
				}[old.id] || old.passives,
				old.id
			);
			assert.deepEqual(s.baseStats, old.stats);
			assert.deepEqual(s.types, old.types);
		}
		assert.deepEqual(
			Dex.abilities
				.all()
				.filter(a => a.num === 11453)
				.map(a => a.id),
			['ruinedsky']
		);
	});
	for (const species of ['Sirfetch’d']) {
		it(species + ' accepts the signature as a legal selectable option', () => {
			const v = new TeamValidator('gen9nofieldsinglesgame@@@Obtainable Abilities');
			assert.equal(
				v.validateSet({
					species,
					ability: 'Ruined Sky',
					moves: ['protect'],
					nature: 'Hardy',
					evs: { hp: 4, atk: 252, spe: 252 },
				}),
				null
			);
		});
		it(species + ' ends only enemy Tailwind, and only after HP damage', () => {
			const [p, q] = setup(species);
			p.side.addSideCondition('tailwind', p);
			q.side.addSideCondition('tailwind', q);
			q.addVolatile('protect');
			hit(p, q, 'tackle');
			assert(q.side.sideConditions.tailwind);
			q.removeVolatile('protect');
			hit(p, q, 'tackle');
			assert(!q.side.sideConditions.tailwind);
			assert(p.side.sideConditions.tailwind);
		});
		for (const types of [['Flying'], ['Dragon'], ['Flying', 'Dragon'], ['Water'], ['Steel', 'Bug']])
			it(species + ' bonus on current ' + types.join('/'), () => {
				const [p, q] = setup(species);
				q.setType(types);
				assert.equal(
					battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove('tackle'), 100),
					100
				);
				q.setType(['Normal']);
				assert.equal(battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove('tackle'), 100), 100);
			});
		it(species + ' bypasses active Levitate but never Flying type immunity', () => {
			const [p, q] = setup(species, 'Ruined Sky', 'Mew', 'Levitate');
			assert(hit(p, q, 'earthquake') > 0);
			q.setType(['Flying', 'Dragon']);
			assert.equal(hit(p, q, 'earthquake'), 0);
		});
		it(species + ' matches ordinary Mold Breaker against passive Levitate', () => {
			const [p, q] = setup(species, 'Ruined Sky', 'Flygon', 'No Ability');
			battle.randomizer = x => x;
			const d = hit(p, q, 'earthquake');
			p.setAbility('Mold Breaker');
			q.hp = q.maxhp;
			const ordinary = hit(p, q, 'earthquake');
			assert.equal(d === 0, ordinary === 0);
			assert.deepEqual(q.getPassives(), Dex.species.get('flygon').passives);
		});
		it(species + ' loses both selected effects under suppression and preserves its passive', () => {
			const [p, q] = setup(species, 'Ruined Sky', 'Mew', 'Levitate');
			p.addVolatile('gastroacid', q);
			q.setType(['Dragon']);
			assert.equal(battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove('tackle'), 100), 100);
			assert.equal(hit(p, q, 'earthquake'), 0);
			assert.deepEqual(p.getPassives(), Dex.species.get(species).passives);
		});
		it(species + ' computes each doubles target independently', () => {
			battle = common.createBattle({ gameType: 'doubles' }, [
				[
					{ species, ability: 'Ruined Sky', moves: ['surf'] },
					{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
				],
				[
					{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
					{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
				],
			]);
			const p = battle.p1.active[0],
				[a, b] = battle.p2.active;
			a.setType(['Dragon']);
			b.setType(['Normal']);
			battle.randomizer = x => x;
			const ah = a.hp,
				bh = b.hp;
			const m = Object.assign(Dex.getActiveMove('surf'), { willCrit: false });
			battle.actions.useMove(m, p);
			const da = ah - a.hp,
				db = bh - b.hp;
			assert(da > 0 && db > 0);
			assert(Math.abs(da * 2 - db) <= 3, da + '/' + db);
		});
	}
});
