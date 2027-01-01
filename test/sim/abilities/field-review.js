'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Leaf battle review', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function start(species, ability, moves, doubles = false, item = '', foeAbility = 'No Ability') {
		const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		const target = { ...filler, ability: foeAbility, item: 'Leftovers', moves: ['splash', 'protect', 'tackle'] };
		const format = doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame';
		battle = common.createBattle({ formatid: format + '@@@!teampreview' }, [
			[{ species, ability, moves, item }, filler, filler], [target, filler, filler],
		]);
		for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 4000;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function hit(p, q, id) {
		const m = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false });
		battle.actions.runMove(m, p, p.getLocOf(q), { externalMove: true });
		return p.lastMoveUsed;
	}
	it('Simple doubles move boosts and drops but not positive field or Seed stages', () => {
		const [p] = start('Bibarel', 'Simple', ['swordsdance']);
		hit(p, p, 'swordsdance');
		assert.equal(p.boosts.atk, 4);
		battle.boost({ def: 1, spd: -1 }, p, p, Dex.items.get('telluricseed'));
		assert.equal(p.boosts.def, 1);
		assert.equal(p.boosts.spd, -2);
		battle.field.setTerrain('mirrorarenaterrain', p);
		battle.boost({ spe: 1 }, p, p, battle.field.getTerrain());
		assert.equal(p.boosts.spe, 1);
	});
	it('keeps Electric accuracy in hail but grants Electric STAB only to base Relic Veil', () => {
		const [p, q] = start('Aurorus-Mega', 'Aurora Domain', ['thunderbolt']);
		assert.equal(battle.field.weather, 'hail');
		const move = Dex.getActiveMove('thunderbolt');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert.equal(move.accuracy, true);
		assert.equal(battle.runEvent('ModifySTAB', p, q, move, 1), 1);
		p.setAbility('Relic Veil');
		assert.equal(battle.runEvent('ModifySTAB', p, q, move, 1), 1.5);
	});
	it('does not multiply Soul Fire mirror damage or absorb the opposing hit', () => {
		const [p, q] = start('Marowak-Alola', 'Soul Fire', ['ember'], false, '', 'Soul Fire');
		const move = Dex.getActiveMove('ember');
		assert.equal(battle.runEvent('ModifyDamage', p, q, move, 100), 100);
		hit(p, q, 'ember');
		assert(q.hp < q.maxhp);
	});
	for (const doubles of [false, true]) {
		const mode = doubles ? 'Doubles' : 'Singles';
		it(mode + ' Soul Fire needs a damaging hit, once per turn across spread targets', () => {
			const [p, q] = start('Marowak-Alola', 'Soul Fire', ['heatwave', 'protect'], doubles);
			battle.field.setTerrain('hauntedterrain', p);
			p.clearBoosts();
			battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
			assert.equal(p.boosts.def + p.boosts.spd, 0);
			battle.singleEvent('Residual', p.getAbility(), p.abilityState, p);
			assert.equal(p.boosts.atk, 0);
			hit(p, q, 'heatwave');
			hit(p, q, 'ember');
			assert.equal(p.boosts.atk, 1);
			assert.equal(p.boosts.spa, 0);
			battle.turn++;
			hit(p, q, 'shadowball');
			assert.equal(p.boosts.atk, 2);
			hit(q, p, 'ember');
			assert.equal(p.hp, p.maxhp);
			assert.equal(p.boosts.spa, 1);
		});
		it(mode + ' checks the Holy and Starlight power exceptions', () => {
			const [p, q] = start('Heliolisk', 'Radiant Malice', ['swift'], doubles);
			for (const field of ['holyterrain', 'starlightarenaterrain', 'newworldterrain']) {
				battle.field.setTerrain(field, p);
				const m = battle.dex.getActiveMove(field === 'holyterrain' ? 'judgment' : 'swift');
				const power = () => battle.runEvent('BasePower', p, q, m, 100);
				assert.equal(power(), field === 'holyterrain' ? 225 : 200);
				if (field === 'holyterrain') m.sourceEffect = 'naturepower';
				else m.name = 'Lightfall';
				assert.equal(power(), 150);
			}
		});
		it(mode + ' needs Feeding Frenzy to lower an offense with Parade', () => {
			const [p, q] = start('Persian-Alola', 'Witchbeast Tamer', ['beatup'], doubles);
			p.m.huntedFoe = q;
			p.m.frenzy = 2;
			const m = hit(p, q, 'beatup');
			assert.equal(m.basePower, 25);
			assert.equal(m.hit, 3);
			assert.equal(q.boosts.atk + q.boosts.spa, -1);
		});
		it(mode + ' keeps water and electric absorption distinct', () => {
			const [p, q] = start('Mantine', 'Oceanic Wings', ['splash'], doubles);
			p.hp = 2000;
			hit(q, p, 'watergun');
			assert.equal(p.hp, 3000);
			assert.equal(p.side.sideConditions.tailwind.duration, 3);
			p.side.removeSideCondition('tailwind');
			hit(q, p, 'watergun');
			assert(!p.side.sideConditions.tailwind);
			p.setAbility('Dynamo Heart');
			p.hp = 2000;
			hit(q, p, 'thundershock');
			assert.equal(p.hp, 2500);
		});
	}
	for (const doubles of [false, true]) {
		for (const [species, ability] of [['Mr. Mime', 'Filter'], ['Mr. Mime-Galar', 'Invisible Wall'], ['Mr. Rime', 'Tap Tempo']]) {
			it(species + ' rewards the first successful screen in ' + (doubles ? 'doubles' : 'singles'), () => {
				const [p] = start(species, ability, ['reflect', 'lightscreen'], doubles);
				const recipient = doubles ? p.allies()[0] : p;
				recipient.hp = 2000;
				p.side.addSideCondition('reflect', p);
				hit(p, p, 'reflect');
				assert.equal(recipient.hp, 2000);
				assert(!p.side.sideConditions.safeguard);
				hit(p, p, 'lightscreen');
				assert.equal(recipient.hp, 2500);
				if (ability === 'Invisible Wall') {
					assert.equal(p.side.sideConditions.safeguard.duration, 5);
					p.side.removeSideCondition('safeguard');
					assert.equal(recipient.hp, 3000); // Safeguard itself heals on ending.
				}
				const before = recipient.hp;
				p.side.removeSideCondition('reflect');
				hit(p, p, 'reflect');
				assert.equal(recipient.hp, before);
				assert(!p.side.sideConditions.safeguard);
			});
		}
		it('validates support options in ' + (doubles ? 'doubles' : 'singles'), () => {
			const validator = TeamValidator.get((doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame') +
				'@@@Obtainable Moves,Obtainable Abilities');
			for (const [species, ability, moves] of [
				['Bronzong', 'Reflector', ['rapidspin']],
				['Mr. Mime-Galar', 'Invisible Wall', ['reflect', 'lightscreen']],
				['Mr. Rime', 'Tap Tempo', ['reflect', 'lightscreen']],
			]) assert.equal(validator.validateTeam([
				{ species, ability, moves }, { species: 'Pikachu', ability: 'Static', moves: ['thunderbolt'] },
			]), null);
		});
	}
	it('lets Chatot avoid Taunt and Encore before it attacks', () => {
		const [p, q] = start('Chatot', 'Cloud Nine', ['splash']);
		p.lastMove = Dex.getActiveMove('splash');
		for (const id of ['taunt', 'encore']) {
			p.addVolatile(id, q);
			assert(!p.volatiles[id]);
		}
	});
	it('rewards the first successful Coil per entry and one damaging Obstruct block per turn', () => {
		const [p, q] = start('Sandaconda', 'Buried Coil', ['coil']);
		p.hp = 2000;
		hit(p, p, 'coil');
		hit(p, p, 'coil');
		assert.equal(p.hp, 2500);
		p.setAbility('Riot Stance');
		for (const expected of [3166, 3166]) {
			p.addVolatile('obstruct', p);
			hit(q, p, 'tackle');
			assert.equal(p.hp, expected);
			p.removeVolatile('obstruct');
		}
		assert(p.volatiles.riotstancecharge);
	});
	it('leaves no Aurora Veil on fainting', () => {
		const [p] = start('Aurorus-Mega', 'Aurora Domain', ['splash']);
		battle.singleEvent('Faint', p.getAbility(), p.abilityState, p);
		assert(!p.side.sideConditions.auroraveil);
	});
	it('validates Lumineon and checks Honchkrow slots', () => {
		assert.equal(TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Moves')
			.validateTeam([{ species: 'Lumineon', ability: 'Drizzle', moves: ['moonblast'] }]), null);
		assert.deepEqual(Dex.species.get('honchkrow').passives, ['superluck']);
		assert.equal(Dex.species.get('honchkrow').abilities[1], 'Moxie');
	});
	it('protects web setters only under the right conditions', () => {
		const [p, q] = start('Galvantula', 'Live Net', ['stickyweb']);
		p.side.addSideCondition('stealthrock', q);
		const check = () => battle.singleEvent('SwitchIn', battle.dex.conditions.get('stealthrock'),
			p.side.sideConditions.stealthrock, p);
		check();
		assert(p.hp < p.maxhp);
		p.hp = p.maxhp;
		q.side.addSideCondition('stickyweb', p);
		check();
		assert.equal(p.hp, p.maxhp);
		q.side.removeSideCondition('stickyweb');
		p.setAbility('Scale Shelter');
		check();
		assert.equal(p.hp, p.maxhp);
	});
	it('Tap Tempo only slows one foe once per entry', () => {
		const [p, q] = start('Mr. Rime', 'Tap Tempo', ['icebeam', 'psychic'], true);
		hit(p, q, 'icebeam');
		assert.equal(q.boosts.spe, -1);
		hit(p, q.allies()[0], 'psychic');
		assert.equal(q.allies()[0].boosts.spe, 0);
	});
	it('Fresh Plumage absorbs wind and Stampede hits Ghosts', () => {
		const [p, q] = start('Swellow', 'Fresh Plumage', ['splash']);
		hit(q, p, 'gust');
		assert.equal(p.hp, p.maxhp);
		assert.equal(p.boosts.atk, 1);
		battle.destroy();
		const [bull, ghost] = start('Tauros', 'Stampede', ['tackle']);
		assert.equal(ghost.boosts.atk, -1);
		ghost.setType('Ghost');
		hit(bull, ghost, 'tackle');
		assert(ghost.hp < ghost.maxhp);
	});
	it('rewards a nonlethal Bug hit once per entry', () => {
		const [p, q] = start('Lokix', 'Swarm Drive', ['bugbite']);
		q.hp = 1900;
		hit(p, q, 'bugbite');
		hit(p, q, 'bugbite');
		assert.equal(p.boosts.spe, 1);
	});
	it('gives Drampa one boost for a hit on its protected partner above half', () => {
		const [p, q] = start('Drampa', 'Gentle Giant', ['splash'], true);
		hit(q, p.allies()[0], 'tackle');
		hit(q, p.allies()[0], 'tackle');
		assert.equal(p.boosts.spa, 1);
	});
});
