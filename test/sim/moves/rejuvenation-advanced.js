'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim/dex');
const {
	RejuvenationAdvancedMoves,
	RejuvenationAdvancedLearnsets,
} = require('../../../dist/data/rejuvenation-advanced-moves');
const { beastHunterMoveView } = require('../../../dist/sim/beast-hunter');
let battle;
function setup() {
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[
			{
				species: 'Mew',
				ability: 'No Ability',
				moves: ['furycutter', 'stackingshot', 'splash', 'magmadrift'],
			},
		],
		[{ species: 'Mew', ability: 'No Ability', moves: ['splash', 'protect'] }],
	]);
	battle.makeChoices('team 1', 'team 1');
	const p = battle.p1.active[0],
		q = battle.p2.active[0];
	p.hp = p.maxhp = q.hp = q.maxhp = 10000;
	return [p, q];
}
function use(id, p, q, patch = {}) {
	const m = Object.assign(battle.dex.getActiveMove(id), { accuracy: true, willCrit: false }, patch);
	battle.actions.useMove(m, p, { target: q });
	return battle.activeMove;
}
describe('Approved nine Rejuvenation moves', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const id of Object.keys(RejuvenationAdvancedMoves))
		it(id + ' is registered and grants only its explicit roster', () => {
			assert(Dex.moves.get(id).exists);
			for (const species of RejuvenationAdvancedLearnsets[id])
				assert(Dex.species.getLearnsetData(species).learnset[id], species);
		});
	for (const [types, expected] of [
		[['Normal'], 'Normal'],
		[['Water', 'Dragon'], 'Dragon'],
		[['Dragon', 'Dark'], 'Dragon'],
		[['Normal', 'Fairy'], 'Normal'],
	])
		for (const id of ['gildedarrow', 'gildedhelix'])
			it(id + ' current types ' + types, () => {
				const [p, q] = setup();
				p.setType(types);
				const m = use(id, p, q);
				assert.equal(m.type, expected);
			});
	for (const [field, expected] of [
		['glitchterrain', { spe: -1 }],
		['chessboardterrain', { def: -1 }],
		['holyterrain', { spa: -1 }],
		['newworldterrain', { atk: -1, def: -1, spa: -1, spd: -1, spe: -1 }],
	])
		it('Vorpal secondary on ' + field, () => {
			const [p, q] = setup();
			battle.field.startTerrain(field);
			const m = battle.dex.getActiveMove('vorpalblade');
			m.onModifyMove.call(battle, m, p, q);
			assert.deepEqual(m.secondaries[0].boosts, expected);
			assert.equal(m.basePower, field === 'glitchterrain' ? 175 : 75);
			assert.equal(m.type, field === 'glitchterrain' ? '???' : 'Fairy');
			assert.equal(m.target, 'allAdjacentFoes');
			assert(!m.flags.slicing);
		});
	for (const field of ['icyterrain', 'flowergarden1', 'flowergarden5'])
		it('Vorpal preserves identity on ' + field, () => {
			const [p, q] = setup();
			battle.field.startTerrain(field);
			const m = battle.dex.getActiveMove('vorpalblade');
			m.onModifyMove.call(battle, m, p, q);
			assert.equal(m.name, 'Vorpal Blade');
			assert.equal(m.basePower, 75);
			assert.equal(m.type, 'Fairy');
		});
	for (const [def, spd, expected] of [
		[500, 50, 'Special'],
		[50, 500, 'Physical'],
		[100, 100, 'Special'],
	])
		it('Beast Hunter target defenses ' + def + '/' + spd, () => {
			const [p, q] = setup();
			p.storedStats.atk = p.storedStats.spa = 200;
			q.storedStats.def = def;
			q.storedStats.spd = spd;
			const m = battle.dex.getActiveMove('beasthunter');
			assert.equal(beastHunterMoveView(m, p, q).category, expected);
			assert.equal(m.category, 'Special');
		});
	it('Beast Hunter preserves Protect and deals quarter damage', () => {
		const [p, q] = setup();
		q.addVolatile('protect');
		const hp = q.hp;
		const m = use('beasthunter', p, q);
		assert(q.hp < hp);
		assert(q.volatiles.protect);
		assert(q.getMoveHitData(m).bypassProtect);
		const protectedDamage = hp - q.hp;
		q.removeVolatile('protect');
		q.hp = hp;
		use('beasthunter', p, q);
		assert(Math.abs((hp - q.hp) / 4 - protectedDamage) <= 2);
	});
	it('Stacking Shot alternates with Fury Cutter up to 160', () => {
		const [p, q] = setup();
		for (const [id, mult] of [
			['furycutter', 1],
			['stackingshot', 2],
			['furycutter', 4],
			['stackingshot', 4],
		]) {
			use(id, p, q);
			assert.equal(p.volatiles.furycutter.multiplier, mult);
		}
	});
	it('an unrelated move resets the shared chain', () => {
		const [p, q] = setup();
		battle.makeChoices('move furycutter', 'move splash');
		battle.makeChoices('move splash', 'move splash');
		assert(!p.volatiles.furycutter);
		battle.makeChoices('move stackingshot', 'move splash');
		assert.equal(p.volatiles.furycutter.multiplier, 1);
	});
	it('an unrelated called move resets the chain in the same turn', () => {
		const [p, q] = setup();
		use('stackingshot', p, q);
		use('splash', p, p);
		assert(!p.volatiles.furycutter);
		use('furycutter', p, q);
		assert.equal(p.volatiles.furycutter.multiplier, 1);
	});
	it('Irritation doubles against major status only', () => {
		const [p, q] = setup();
		const m = battle.dex.getActiveMove('irritation');
		assert.equal(m.basePowerCallback.call(battle, p, q, m), 60);
		q.setStatus('par');
		assert.equal(m.basePowerCallback.call(battle, p, q, m), 120);
	});
	it('Magma Drift heats Cave twice', () => {
		const [p, q] = setup();
		battle.field.startTerrain('caveterrain');
		battle.actions.runMove('magmadrift', p, p.getLocOf(q));
		assert.equal(battle.field.terrain, 'caveterrain');
		assert.equal(battle.field.terrainState.terrainChanges.get('volcanicterrain'), 1);
		battle.actions.runMove('magmadrift', p, p.getLocOf(q));
		assert.equal(battle.field.terrain, 'volcanicterrain');
	});
	for (const underlay of ['', 'watersurfaceterrain', 'murkwatersurfaceterrain'])
		it('Magma Drift melts Icy with ' + (underlay || 'no underlay'), () => {
			const [p, q] = setup();
			if (underlay) battle.field.startTerrain(underlay);
			battle.field.changeTerrain('icyterrain');
			battle.actions.runMove('magmadrift', p, p.getLocOf(q));
			assert.equal(battle.field.terrain, underlay || 'caveterrain');
		});
	for (const field of ['icyterrain', 'caveterrain'])
		for (const ability of ['Neutralization', 'Pulse Blockade'])
			it('Magma Drift respects ' + ability + ' on ' + field, () => {
				const [p, q] = setup();
				battle.field.startTerrain(field);
				q.ability = ability.toLowerCase().replace(/ /g, '');
				battle.actions.runMove('magmadrift', p, p.getLocOf(q));
				battle.actions.runMove('magmadrift', p, p.getLocOf(q));
				assert.equal(battle.field.terrain, field);
			});
	it('Magma Drift hits Dive for double damage', () => {
		const [p, q] = setup();
		q.addVolatile('dive');
		const hp = q.hp;
		battle.actions.runMove('magmadrift', p, p.getLocOf(q));
		const dive = hp - q.hp;
		assert(dive > 0);
		q.removeVolatile('dive');
		q.hp = hp;
		battle.actions.runMove('magmadrift', p, p.getLocOf(q));
		assert(Math.abs(dive / (hp - q.hp) - 2) < 0.4);
	});
	it('Magma Drift Dragon Den named and Fire boosts compose', () => {
		const [p, q] = setup();
		battle.field.startTerrain('dragonsdenterrain');
		const m = battle.dex.getActiveMove('magmadrift');
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 225);
	});
	for (const [species, id] of [
		['ribombee', 'irritation'],
		['scizor', 'stackingshot'],
	])
		it('retains the later approved grant ' + species + '/' + id, () => {
			assert(Dex.species.getLearnsetData(species).learnset[id]?.length);
			const { TeamValidator } = require('../../../dist/sim');
			assert.equal(
				TeamValidator.get('gen9nofieldsinglesgame').checkCanLearn(
					Dex.moves.get(id),
					Dex.species.get(species)
				),
				null
			);
		});
	it('keeps Indeedee and Musharna exclusions and the regional Breloom grant', () => {
		assert(!Dex.species.getLearnsetData('indeedeef').learnset.stackingshot);
		assert(!Dex.species.getLearnsetData('musharna').learnset.vorpalblade);
		assert.deepEqual(Dex.species.getLearnsetData('breloomrejuv').learnset.slashandburn, ['9M']);
		for (const id of RejuvenationAdvancedLearnsets.stackingshot)
			assert(Dex.species.getLearnsetData(id).learnset.furycutter, id);
	});
	for (const failure of ['protect', 'miss', 'immunity'])
		it('shared chain resets immediately after ' + failure, () => {
			const [p, q] = setup();
			use('furycutter', p, q);
			assert(p.volatiles.furycutter);
			if (failure === 'protect') q.addVolatile('protect');
			if (failure === 'immunity') q.setType('Ghost');
			use('stackingshot', p, q, failure === 'miss' ? { accuracy: 0 } : {});
			assert(!p.volatiles.furycutter);
			q.removeVolatile('protect');
			q.setType('Normal');
			use('stackingshot', p, q);
			assert.equal(p.volatiles.furycutter.multiplier, 1);
		});
	it('Vorpal stacks Bewitched bonuses exactly once', () => {
		const [p, q] = setup();
		battle.field.startTerrain('bewitchedwoodsterrain');
		assert.equal(
			battle.runEvent('BasePower', p, q, battle.dex.getActiveMove('vorpalblade'), 100),
			180
		);
	});
	it('Unown Buster is a temporary Glitch-only 175-power rewrite', () => {
		const [p, q] = setup();
		battle.field.startTerrain('glitchterrain');
		const m = use('vorpalblade', p, q);
		assert.equal(m.name, 'Unown Buster');
		assert.equal(m.type, '???');
		assert.equal(m.basePower, 175);
		assert(m.fullDamageSpread);
		assert.equal(Dex.moves.get('vorpalblade').basePower, 75);
		assert.equal(Dex.moves.get('vorpalblade').name, 'Vorpal Blade');
		battle.field.terrain = '';
		const normal = use('vorpalblade', p, q);
		assert.equal(normal.name, 'Vorpal Blade');
		assert.equal(normal.type, 'Fairy');
		assert(!normal.fullDamageSpread);
	});
	for (const types of [['???'], ['???', 'Normal'], ['Normal']])
		it('Unown Buster effectiveness against ' + types, () => {
			const [p, q] = setup();
			battle.field.startTerrain('glitchterrain');
			q.types = types;
			const m = use('vorpalblade', p, q);
			assert.equal(q.getMoveHitData(m).typeMod, types.includes('???') ? 1 : 0);
		});
	it('Unown Buster bypasses only the spread multiplier', () => {
		const [p, q] = setup();
		battle.field.startTerrain('glitchterrain');
		battle.randomizer = n => n;
		const m = battle.dex.getActiveMove('vorpalblade');
		m.onModifyMove.call(battle, m, p, q);
		m.willCrit = false;
		const single = battle.actions.getDamage(p, q, m);
		m.spreadHit = true;
		assert.equal(battle.actions.getDamage(p, q, m), single);
		delete m.fullDamageSpread;
		assert(battle.actions.getDamage(p, q, m) < single);
		q.addVolatile('protect');
		const hp = q.hp;
		use('vorpalblade', p, q);
		assert.equal(q.hp, hp);
	});
});

describe('Advanced Rejuvenation damage and spread parity', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('all 52 explicit grants and combo partners pass the local validator', () => {
		const { TeamValidator } = require('../../../dist/sim/team-validator');
		const v = new TeamValidator('gen9nofieldsinglesgame');
		let count = 0;
		for (const [id, users] of Object.entries(RejuvenationAdvancedLearnsets))
			for (const species of users) {
				count++;
				assert.equal(
					v.checkCanLearn(Dex.moves.get(id), Dex.species.get(species)),
					null,
					species + '/' + id
				);
			}
		assert.equal(count, 52);
		for (const species of RejuvenationAdvancedLearnsets.stackingshot)
			assert.equal(
				v.checkCanLearn(Dex.moves.get('furycutter'), Dex.species.get(species)),
				null,
				species
			);
	});
	for (const [species, id] of [
		['rapidash', 'vorpalblade'],
		['articuno', 'gildedhelix'],
		['gyarados', 'beasthunter'],
		['kommoo', 'beasthunter'],
		['typhlosion', 'magmadrift'],
	])
		it('keeps unapproved explicit grant absent ' + species + '/' + id, () =>
			assert(!Dex.species.getLearnsetData(species).learnset[id]?.length)
		);
	for (const field of ['', 'bewitchedwoodsterrain'])
		for (const aura of ['', 'mistyterrain'])
			it('Vorpal field/aura named bonus is applied once ' + field + '/' + aura, () => {
				const [p, q] = setup();
				if (field) battle.field.startTerrain(field);
				battle.field.auraField = aura;
				battle.field.auraTurns = 5;
				const power = id => battle.runEvent('BasePower', p, q, battle.dex.getActiveMove(id), 100);
				assert(Math.abs(power('vorpalblade') - power('fairywind') * (field ? 1.2 : 1)) <= 1);
			});
	for (const field of ['', 'bewitchedwoodsterrain', 'glitchterrain', 'dragonsdenterrain'])
		for (const id of ['vorpalblade', 'beasthunter', 'magmadrift'])
			it(id + ' calculator parity on ' + (field || 'plain field'), () => {
				const {
					buildCalculatorBattle,
					validateScenario,
				} = require('../../../dist/sim/custom-calculator');
				const input = {
					format: 'gen9nofieldsinglesgame',
					move: id,
					samples: 8,
					seed: 42,
					actors: [
						{ species: 'Mew', ability: 'No Ability' },
						{ species: 'Mew', ability: 'No Ability' },
						{ species: 'Mew', ability: 'No Ability' },
						{ species: 'Mew', ability: 'No Ability' },
					],
				};
				function damage(calculator) {
					let p, q;
					if (calculator) {
						const built = buildCalculatorBattle(validateScenario(input), 0);
						battle = built.battle;
						[p, q] = built.mons;
					} else [p, q] = setup();
					if (field) battle.field.startTerrain(field);
					p.hp = p.maxhp = q.hp = q.maxhp = 10000;
					p.storedStats.atk = p.storedStats.spa = q.storedStats.def = q.storedStats.spd = 200;
					p.setType('Normal');
					q.setType('Normal');
					battle.randomizer = n => n;
					const hp = q.hp;
					use(id, p, q);
					const result = hp - q.hp;
					battle.destroy();
					battle = null;
					return result;
				}
				assert.equal(damage(true), damage(false));
			});
	it('Beast Hunter chooses separate categories for two foes and applies contact events', () => {
		battle = common.createBattle({ gameType: 'doubles' }, [
			[
				{ species: 'Mew', ability: 'No Ability', moves: ['beasthunter'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
			[
				{ species: 'Mew', ability: 'Weak Armor', moves: ['splash'] },
				{ species: 'Mew', ability: 'Weak Armor', moves: ['splash'] },
			],
		]);
		if (battle.requestState === 'teampreview') battle.makeChoices('team 12', 'team 12');
		const p = battle.p1.active[0],
			[q, r] = battle.p2.active;
		for (const mon of [p, q, r]) mon.hp = mon.maxhp = 10000;
		p.storedStats.atk = p.storedStats.spa = 200;
		q.storedStats.def = 50;
		q.storedStats.spd = 500;
		r.storedStats.def = 500;
		r.storedStats.spd = 50;
		const m = use('beasthunter', p, q);
		assert.equal(q.getMoveHitData(m).beastHunterCategory, 'Physical');
		assert.equal(r.getMoveHitData(m).beastHunterCategory, 'Special');
		assert.equal(q.boosts.def, -1);
		assert.equal(r.boosts.def, 0);
		assert(q.hp < 10000 && r.hp < 10000);
		assert(m.flags.contact);
	});
	for (const ability of ['Serene Grace', 'Sheer Force'])
		it('Vorpal uses standard secondary ability pipeline: ' + ability, () => {
			const [p, q] = setup();
			p.setAbility(ability);
			battle.field.startTerrain('glitchterrain');
			const m = use('vorpalblade', p, q);
			if (ability === 'Serene Grace') assert.equal(m.secondaries[0].chance, 60);
			else assert(!m.secondaries?.length);
		});
	it('Stacking Shot does not inherit Fury Cutter Forest-specific power or typing', () => {
		const [p, q] = setup();
		battle.field.startTerrain('forestterrain');
		const m = battle.dex.getActiveMove('stackingshot');
		battle.runEvent('ModifyMove', p, q, m, m);
		assert(!m.types?.includes('Grass'));
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 100);
	});
	it('Magma Drift thaws the user and hits its ally in doubles', () => {
		battle = common.createBattle({ gameType: 'doubles' }, [
			[
				{ species: 'Mew', ability: 'No Ability', moves: ['magmadrift'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
			[
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
		]);
		if (battle.requestState === 'teampreview') battle.makeChoices('team 12', 'team 12');
		const p = battle.p1.active[0];
		p.setStatus('frz');
		battle.actions.runMove('magmadrift', p);
		assert.equal(p.status, '');
		for (const q of [...battle.p1.active.slice(1), ...battle.p2.active]) assert(q.hp < q.maxhp);
	});
});
