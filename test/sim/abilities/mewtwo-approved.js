'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Approved Mewtwo package', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(species = 'Mewtwo', ability = 'Perfected Genome', item = '') {
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[
				{ species, ability, item, moves: ['splash', 'psystrike', 'drainpunch', 'shadowball'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
			[
				{
					species: 'Blissey',
					ability: 'No Ability',
					moves: ['splash', 'tackle', 'toxic', 'taunt'],
				},
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
		]);
		b.makeChoices('team 12', 'team 12');
		b.randomizer = d => d;
		return [b.p1.active[0], b.p2.active[0]];
	}
	it('has final exact roster and Pressure/Inner Focus/Insomnia without Steadfast', () => {
		assert.deepEqual(Dex.species.get('mewtwo').abilities, {
			0: 'Perfected Genome',
			1: 'Mind Mirror',
			H: 'Unbound Will',
		});
		for (const id of ['mewtwo', 'mewtwomegax', 'mewtwomegay'])
			assert.deepEqual(Dex.species.get(id).passives, [id === 'mewtwo' ? 'absolutepressure' : 'psychicpressure']);
		const c = require('../../../dist/data/mewtwo-approved').MewtwoComponents;
		assert.deepEqual(c.psychicpressure, ['pressure', 'innerfocus', 'insomnia']);
		assert.deepEqual(c.absolutepressure, ['pressure', 'innerfocus', 'insomnia', 'moldbreaker']);
	});
	it('entry shield absorbs attacks, spills excess to HP and ignores indirect damage', () => {
		const [p, q] = setup();
		const shield = Math.floor(p.maxhp / 3),
			hp = p.hp;
		assert.equal(p.m.absolutePressureShield, shield);
		b.damage(20, p, q, Dex.getActiveMove('tackle'));
		assert.equal(p.hp, hp);
		assert.equal(p.m.absolutePressureShield, shield - 20);
		b.damage(shield, p, q, Dex.getActiveMove('tackle'));
		assert.equal(p.hp, hp - 20);
		assert.equal(p.m.absolutePressureShield, 0);
		p.m.absolutePressureShield = shield;
		b.damage(10, p, p, Dex.conditions.get('psn'));
		assert.equal(p.hp, hp - 30);
		assert.equal(p.m.absolutePressureShield, shield);
	});
	it('shield does not block damaging move secondary status', () => {
		const [p, q] = setup();
		const move = Object.assign(Dex.getActiveMove('tackle'), {
			basePower: 1,
			accuracy: true,
			willCrit: false,
			secondaries: [{ chance: 100, status: 'psn' }],
		});
		b.actions.runMove(move, q, q.getLocOf(p));
		assert.equal(p.hp, p.maxhp);
		assert.equal(p.status, 'psn');
	});
	it('passive ignores suppression and copied selected Pressure does not double PP cost', () => {
		const [p, q] = setup('Mewtwo', 'Pressure');
		const initialPP = q.moveSlots[1].pp;
		b.actions.runMove('tackle', q, q.getLocOf(p));
		assert.equal(initialPP - q.moveSlots[1].pp, 2);
		p.addVolatile('gastroacid');
		assert(p.hasAbilityOrPassive('innerfocus'));
		assert(!p.addVolatile('flinch', q));
		assert.equal(p.setStatus('slp', q, Dex.moves.get('spore')), false);
		const pp = q.moveSlots[1].pp;
		b.actions.runMove('tackle', q, q.getLocOf(p));
		assert.equal(pp - q.moveSlots[1].pp, 2);
	});
	it('Inner Focus blocks Intimidate, but not Dishearten; no Steadfast Speed gain', () => {
		const [p, q] = setup();
		b.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
		b.boost({ spa: -1 }, p, q, Dex.abilities.get('dishearten'));
		assert.equal(p.boosts.spa, -1);
		b.field.setTerrain('electricterrain', p);
		b.singleEvent(
			'SwitchIn',
			require('../../../dist/sim/species-passives').passiveEffect(b, 'absolutepressure'),
			require('../../../dist/sim/species-passives').passiveState(p, 'absolutepressure'),
			p
		);
		assert.equal(p.boosts.spe, 0);
	});
	for (const item of ['Mewtwonite X', 'Mewtwonite Y'])
		it(
			item + ' refills shield once, preserves original ability and returns before faint rewards',
			() => {
				const [p, q] = setup('Mewtwo', 'Unbound Will', item);
				p.m.absolutePressureShield = 0;
				const drops = { ...q.boosts };
				assert(p.hasAbilityOrPassive('moldbreaker'));
				assert(b.actions.runMegaEvo(p));
				assert(!p.hasAbilityOrPassive('moldbreaker'));
				assert(p.hasAbilityOrPassive('pressure'));
				assert.equal(p.m.absolutePressureShield, Math.floor(p.maxhp / 3));
				assert.equal(p.m.mewtwoOriginalAbility, 'unboundwill');
				const used = p.side.gimmickCount;
				b.damage(99999, p, q, Dex.getActiveMove('tackle'));
				b.faintMessages();
				assert.equal(p.species.id, 'mewtwo');
				assert(p.hasAbilityOrPassive('moldbreaker'));
				assert.equal(p.ability, 'unboundwill');
				assert.equal(p.baseAbility, 'unboundwill');
				assert.equal(p.hp, Math.floor(p.maxhp / 2));
				assert.equal(p.m.absolutePressureShield, Math.floor(p.maxhp / 3));
				assert(!p.fainted && !p.faintQueued);
				assert.equal(p.side.gimmickCount, used);
				assert.equal(q.boosts.def, drops.def);
				assert.equal(q.boosts.spd, drops.spd);
				assert.equal(
					b.log.filter(l => l.includes('The ultimate life-form refuses to fall!')).length,
					1
				);
				assert(!b.actions.runMegaEvo(p));
				assert.equal(p.side.gimmickCount, used);
				b.damage(99999, p, q, Dex.getActiveMove('tackle'));
				b.faintMessages();
				assert(p.fainted);
			}
		);
	for (const effect of ['psn', 'perishsong', 'selfdestruct'])
		it('first Mega faint includes ' + effect, () => {
			const [p, q] = setup('Mewtwo-Mega-X', 'Psyche Force');
			if (effect === 'selfdestruct') p.faint(p, Dex.moves.get('selfdestruct'));
			else if (effect === 'perishsong') p.faint(p, Dex.conditions.get('perishsong'));
			else b.damage(99999, p, p, Dex.conditions.get('psn'));
			assert.equal(p.species.id, 'mewtwo');
			assert.equal(p.hp, Math.floor(p.maxhp / 2));
			assert(!p.faintQueued);
		});
	it('Transform into a Mega grants no defeat-return exploit', () => {
		const [p, q] = setup('Mew', 'No Ability');
		q.formeChange('Mewtwo-Mega-X');
		assert(p.transformInto(q));
		p.faint(q, Dex.getActiveMove('tackle'));
		assert(p.faintQueued);
		assert(!p.m.mewtwoDefeatUsed);
	});
	it('Unbound Will blocks direct and indirect restrictions, reflects Taunt, allows unrelated status', () => {
		const [p, q] = setup('Mewtwo', 'Unbound Will');
		for (const id of ['taunt', 'encore', 'disable', 'torment'])
			assert(!p.addVolatile(id, q, Dex.abilities.get('falseliberation')), id);
		b.actions.runMove('taunt', q, q.getLocOf(p));
		assert(!p.volatiles.taunt);
		assert(q.volatiles.taunt);
		assert(p.setStatus('psn', q, Dex.moves.get('toxic')));
		b.boost({ def: -1 }, p, q, Dex.moves.get('tailwhip'));
		assert.equal(p.boosts.def, 0);
	});
	it('Mind Mirror copies highest positive entry stages and retains Opportunist', () => {
		const [p, q] = setup('Mewtwo', 'Mind Mirror');
		q.boosts.atk = 3;
		q.boosts.spd = 2;
		q.boosts.def = -2;
		b.singleEvent('SwitchIn', p.getAbility(), p.abilityState, p);
		assert.equal(p.boosts.atk, 3);
		assert.equal(p.boosts.spd, 2);
		assert.equal(p.boosts.def, 0);
		b.boost({ spe: 1 }, q, q, Dex.moves.get('agility'));
		b.runEvent('AfterMove', q, p, Dex.moves.get('agility'));
		assert.equal(p.boosts.spe, 1);
	});
	it('Mind Mirror preserves Sticky Web drops when no foe has positive Speed', () => {
		const [p, q] = setup('Mewtwo', 'Mind Mirror');
		b.makeChoices('switch 2', 'move splash');
		b.actions.runMove('stickyweb', q, q.getLocOf(b.p1.active[0]), { externalMove: true });
		assert(b.p1.sideConditions.stickyweb);
		b.makeChoices('switch 2', 'move splash');
		assert.equal(b.p1.active[0], p);
		assert.equal(q.boosts.spe, 0);
		assert.equal(p.boosts.spe, -1);
	});
	it('Psyche Dominion uses Dishearten once and creates Psychic Terrain', () => {
		const [p, q] = setup('Mewtwo-Mega-Y', 'Psyche Dominion');
		assert.equal(b.field.terrain, 'psychicterrain');
		assert.equal(q.boosts.spa, -1);
		b.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(q.boosts.spa, -1);
	});
	it('Mewtwo Psystrike uses lower modified defense while other users retain normal Psystrike', () => {
		const [p, q] = setup();
		p.m.absolutePressureShield = 0;
		q.boosts.def = q.boosts.spd = 0;
		q.storedStats.def = 300;
		q.storedStats.spd = 50;
		const move = Object.assign(Dex.getActiveMove('psystrike'), { willCrit: false });
		const low = b.actions.getDamage(p, q, move);
		p.formeChange('Mew');
		const high = b.actions.getDamage(
			p,
			q,
			Object.assign(Dex.getActiveMove('psystrike'), { willCrit: false })
		);
		assert(low > high * 2);
		assert.equal(move.category, 'Special');
	});
	it('Psyche Force combines both power modifiers and contact healing with Drain Punch', () => {
		const [p, q] = setup('Mewtwo-Mega-X', 'Psyche Force');
		p.hp = 50;
		q.boosts.def = 0;
		q.storedStats.def = 400;
		const hp = p.hp,
			before = q.hp;
		const move = Object.assign(Dex.getActiveMove('drainpunch'), { willCrit: false, accuracy: true });
		b.actions.runMove(move, p, p.getLocOf(q));
		const damage = before - q.hp;
		assert(damage > 0);
		assert(p.hp - hp >= Math.min(p.maxhp - hp, Math.floor(damage / 2) + Math.floor(damage / 3)));
	});
	it('later hits reach the restored base form and fresh shield without KO rewards', () => {
		const [p, q] = setup('Mewtwo', 'Mind Mirror', 'Mewtwonite X');
		assert(b.actions.runMegaEvo(p));
		p.m.absolutePressureShield = 0;
		p.hp = 1;
		const before = p.side.pokemonLeft;
		const move = Object.assign(Dex.getActiveMove('doublehit'), {
			accuracy: true,
			willCrit: false,
			basePower: 1,
			multihit: 2,
		});
		b.actions.runMove(move, q, q.getLocOf(p), { externalMove: true });
		assert.equal(p.species.id, 'mewtwo');
		assert.equal(p.ability, 'mindmirror');
		assert.equal(p.hp, Math.floor(p.maxhp / 2));
		assert(p.m.absolutePressureShield < Math.floor(p.maxhp / 3));
		assert.equal(p.side.pokemonLeft, before);
		assert(!b.log.some(l => l.startsWith('|faint|p1a:')));
		assert.equal(b.log.filter(l => l.includes('The ultimate life-form refuses to fall!')).length, 1);
	});
	it('Cold Eclipse Pressure entry and copied Insomnia power are not doubled', () => {
		const [p, q] = setup('Mewtwo', 'Pressure');
		b.field.setTerrain('coldeclipseterrain', p);
		q.boosts.def = q.boosts.spd = 0;
		const passives = require('../../../dist/sim/species-passives');
		b.singleEvent(
			'SwitchIn',
			passives.passiveEffect(b, 'absolutepressure'),
			passives.passiveState(p, 'absolutepressure'),
			p
		);
		b.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(q.boosts.def, -2);
		assert.equal(q.boosts.spd, -2);
		b.field.clearTerrain();
		p.setAbility('No Ability');
		const damage = b.actions.getDamage(
			p,
			q,
			Object.assign(Dex.getActiveMove('shadowball'), { willCrit: false })
		);
		p.setAbility('Insomnia');
		assert.equal(
			b.actions.getDamage(p, q, Object.assign(Dex.getActiveMove('shadowball'), { willCrit: false })),
			damage
		);
	});

	it('preserves780BST with approved Mega redistribution and unchanged base stats', () => {
		assert.deepEqual(Dex.species.get('mewtwo').baseStats, {
			hp: 106,
			atk: 110,
			def: 90,
			spa: 154,
			spd: 90,
			spe: 130,
		});
		assert.deepEqual(Dex.species.get('mewtwomegax').baseStats, {
			hp: 106,
			atk: 195,
			def: 130,
			spa: 109,
			spd: 100,
			spe: 140,
		});
		assert.deepEqual(Dex.species.get('mewtwomegay').baseStats, {
			hp: 106,
			atk: 95,
			def: 100,
			spa: 199,
			spd: 130,
			spe: 150,
		});
		assert.equal(Dex.species.get('mewtwomegax').bst, 780);
		assert.equal(Dex.species.get('mewtwomegay').bst, 780);
	});

	it('Final Gambit duplicate self-KO requests do not consume the restored life', () => {
		const [p, q] = setup('Mewtwo-Mega-X', 'Psyche Force');
		b.actions.runMove(Dex.getActiveMove('finalgambit'), p, p.getLocOf(q), { externalMove: true });
		b.faintMessages();
		assert.equal(p.species.id, 'mewtwo');
		assert.equal(p.hp, Math.floor(p.maxhp / 2));
		assert(!p.fainted && !p.faintQueued);
		assert.equal(b.log.filter(l => l.includes('ultimate life-form')).length, 1);
	});

	for (const [species, move] of [
		['Hydreigon', 'earthquake'],
		['Cloyster', 'watergun'],
	])
		it(
			'passive Mold Breaker bypasses ' + species + ' native defensive passive under suppression',
			() => {
				const [p, q] = setup();
				p.setAbility('No Ability');
				p.addVolatile('gastroacid');
				q.formeChange(species);
				q.hp = q.maxhp;
				const hp = q.hp;
				b.actions.runMove(
					Object.assign(Dex.getActiveMove(move), { willCrit: false, accuracy: true }),
					p,
					p.getLocOf(q),
					{ externalMove: true }
				);
				assert(q.hp < hp, b.log.join('\n'));
				assert(p.hasAbilityOrPassive('moldbreaker'));
			}
		);
});
