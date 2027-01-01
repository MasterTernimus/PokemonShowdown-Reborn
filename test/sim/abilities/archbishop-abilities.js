'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Archbishop abilities and Razor Plume', () => {
	let battle, holder, foe;
	afterEach(() => { battle?.destroy(); battle = null; });
	function setup(ability, doubles = false, species = 'Mew') {
		const spare = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle', 'watergun'] };
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[{ ...spare, species, ability }, spare], [spare, spare],
		]);
		holder = battle.p1.active[0];
		foe = battle.p2.active[0];
		for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 2400;
		battle.randomizer = n => n;
		battle.randomChance = (n, d) => n >= d;
	}
	function hit(id, source = holder, target = foe, options = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, options);
		battle.actions.useMove(move, source, { target });
		battle.clearActiveMove();
	}
	for (const [ability, species] of [
		['Memory Feast', ['guzzlord']],
		['Shared Anguish', ['annihilape', 'wobbuffet']],
		['Blackened Resolve', ['zoroark']],
	]) {
		for (const mon of species) it(mon + ' can select ' + ability, () => {
			assert.equal(Dex.species.get(mon).abilities[{ guzzlord: '0', annihilape: '0', wobbuffet: 'H', zoroark: '1' }[mon]], ability);
			const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
			assert.equal(validator.validateTeam([{ species: mon, ability, moves: ['tackle'] }]), null);
		});
	}
	it('base Hypno can run special coverage and Dream Eater without a PULSE stone', () => {
		assert.deepEqual(Dex.species.get('hypno').baseStats, { hp: 100, atk: 50, def: 85, spa: 113, spd: 125, spe: 67 });
		assert.equal(Dex.species.get('hypnopulse').baseStats.spa, 105);
		const validator = TeamValidator.get('gen9nofieldsinglesgame');
		assert.equal(validator.validateTeam([{
			species: 'Hypno', ability: 'Pendulum Swing', moves: ['shadowball', 'darkpulse', 'dreameater', 'wish'],
		}]), null);
	});
	it('Disable alone does not let an ordinary attacker use Dream Eater', () => {
		setup('No Ability');
		battle.makeChoices('move 1', 'move 2');
		foe.addVolatile('disable', holder);
		assert(foe.volatiles.disable);
		hit('dreameater');
		assert.equal(foe.hp, 2400);
	});
	for (const ability of ['Pendulum Swing', 'Neutralizing Gas', 'Magic Guard', "Witch's Counsel"]) {
		it('Hypno uses passive Memory Feast with ' + ability, () => {
			setup(ability, false, 'Hypno');
			assert.deepEqual(holder.getPassives(), ['memoryfeast']);
			assert.equal(holder.species.abilities.S, "Witch's Counsel");
			battle.makeChoices('move 1', 'move 2');
			holder.hp = 1000;
			hit('tackle');
			assert.equal(foe.volatiles.disable.move, 'tackle');
			assert.equal(holder.hp, 1720);
			const hp = foe.hp;
			hit('dreameater');
			assert(foe.hp < hp && holder.hp > 1720);
			foe.removeVolatile('disable');
			const after = foe.hp;
			hit('dreameater');
			assert.equal(foe.hp, after);
		});
	}
	for (const [species, ability] of [['Hatterene', 'Silent Reprisal'], ['Hatterene-Gmax', 'Bewitching Majesty']]) {
		it(species + ' shares actual damage once and heals on repeats', () => {
			setup(ability, false, species);
			assert(holder.hasAbility('misalignedstars'));
			assert(holder.hasAbility('sharedanguish'));
			assert(!holder.hasAbility('soundproof'));
			assert(holder.hasAbilityOrPassive('magicbounce'));
			if (species === 'Hatterene-Gmax') {
				assert(holder.hasAbility('queenlymajesty'));
				assert(holder.hasAbility('mourningmist'));
				assert(holder.hasAbility('silentreprisal'));
				assert.equal(battle.field.auraField, 'mistyterrain');
				assert.equal(battle.field.auraTurns, 5);
			}
			holder.hp = 1000;
			hit('tackle', foe, holder);
			const loss = 1000 - holder.hp;
			assert(loss > 0);
			assert.equal(foe.hp, 2400 - Math.floor(loss * 11 / 20));
			battle.makeChoices('move 1', 'move 1');
			const before = holder.hp, enemy = foe.hp;
			hit('tackle', foe, holder);
			const reduced = before + holder.baseMaxhp / 8 - holder.hp;
			assert(Math.abs(reduced - loss / 2) <= 1);
			assert.equal(foe.hp, enemy - Math.floor(reduced * 11 / 20));
		});
	}
	for (const [species, ability, attack] of [
		['Salazzle', 'Mutable Flesh', 'watergun'], ['Salazzle-Mega', 'Corrosive Burn', 'watergun'],
		['Milotic-Mega', 'Royal Scales', 'dragonbreath'],
	]) {
		it(species + ' adapts once without losing its existing mechanics', () => {
			setup(ability, false, species);
			holder.hp = 1000;
			hit(attack, foe, holder);
			const loss = 1600 - holder.hp;
			assert(loss > 0 && loss < 500);
			const before = holder.hp;
			hit(attack, foe, holder);
			assert(Math.abs(before - holder.hp - loss * 2 / 3) <= 1);
			if (species === 'Salazzle-Mega') {
				hit('ember');
				assert(holder.volatiles.fevercharge);
				assert(holder.hasAbility('venomignition'));
				assert(holder.hasAbility('corrosion'));
			}
			if (species === 'Milotic-Mega') {
				holder.status = 'par';
				assert.equal(battle.runEvent('ModifyDef', holder, null, null, 100), 150);
				holder.status = '';
				battle.field.setWeather('raindance');
				assert.equal(battle.runEvent('ModifySpe', holder, null, null, 100), 200);
				hit('tackle');
				assert.equal(holder.lastMoveUsed.type, 'Dragon');
			}
		});
	}
	it('keeps Pride unassigned and gives Sloth only to the four selected users', () => {
		const users = {};
		for (const mon of Dex.species.all()) {
			assert(!mon.passives?.some(id => ['falsecrown', 'unseenhands'].includes(id)), mon.id);
			for (const [slot, name] of Object.entries(mon.abilities)) {
				assert.notEqual(name, 'False Crown', mon.id);
				if (name === 'Unseen Hands') users[mon.id] = slot;
			}
		}
		assert.deepEqual(users, { cofagrigus: 'H', ambipom: 'H', grapploct: '1', dhelmise: 'H' });
	});
	for (const doubles of [false, true]) {
		const mode = doubles ? 'doubles' : 'singles';
		for (const species of ['Cofagrigus', 'Ambipom', 'Grapploct', 'Dhelmise']) {
			it(species + ' drains PP and heals only after the target acts in ' + mode, () => {
				const format = doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame';
				const validator = TeamValidator.get(format + '@@@Obtainable Abilities');
				assert.equal(validator.validateTeam([
					{ species, ability: 'Unseen Hands', moves: ['tackle'] },
					{ species: 'Mew', ability: Dex.species.get('mew').abilities[0], moves: ['psychic'] },
				]), null);
				setup('Unseen Hands', doubles, species);
				holder.hp = 1000;
				hit('tackle');
				assert.equal(holder.hp, 1000);
				battle.actions.runMove('splash', foe, 0);
				const pp = foe.getMoveData('splash').pp;
				hit('tackle');
				hit('tackle');
				assert.equal(foe.getMoveData('splash').pp, pp - 2);
				assert.equal(holder.hp, 1300);
			});
		}
		it('False Crown punishes setup once per turn in ' + mode, () => {
			setup('False Crown', doubles);
			assert(holder.hasAbility('unnerve'));
			assert.equal(battle.runEvent('TryEatItem', foe, null, null, Dex.items.get('oranberry')), false);
			assert.equal(battle.runEvent('BasePower', holder, foe, Dex.getActiveMove('swift'), 100), 100);
			for (const target of holder.foes()) target.setBoost({ atk: 1, spd: 3 });
			assert.equal(battle.runEvent('BasePower', holder, foe, Dex.getActiveMove('swift'), 100), 120);
			hit('swift');
			hit('tackle');
			assert.equal(holder.foes().reduce((sum, p) => sum + p.boosts.spd, 0), doubles ? 5 : 2);
			assert(holder.foes().every(p => p.boosts.atk === 1));
			battle.turn++;
			hit('tackle', holder, foe, { multihit: 3 });
			assert.equal(holder.foes().reduce((sum, p) => sum + p.boosts.spd, 0), doubles ? 4 : 1);
		});
		it('Unseen Hands only drains a move already used and heals once in ' + mode, () => {
			setup('Unseen Hands', doubles);
			assert(holder.hasAbility('longreach'));
			holder.hp = 1000;
			hit('tackle');
			assert(!holder.lastMoveUsed.flags.contact);
			assert.equal(holder.hp, 1000);
			for (const target of holder.foes()) battle.actions.runMove('splash', target, 0);
			const pp = () => holder.foes().reduce((sum, p) => sum + p.getMoveData('splash').pp, 0);
			const before = pp();
			hit('swift');
			hit('tackle');
			assert.equal(pp(), before - 2);
			assert.equal(holder.hp, 1300);
			battle.turn++;
			foe.getMoveData('splash').pp = 0;
			hit('tackle');
			assert.equal(holder.hp, 1300);
			foe.getMoveData('splash').pp = 1;
			hit('tackle', holder, foe, { multihit: 3 });
			assert.equal(foe.getMoveData('splash').pp, 0);
			assert.equal(holder.hp, 1600);
		});
	}
	it('Unseen Hands follows turn order and does not drain last turn’s move', () => {
		setup('Unseen Hands');
		holder.setBoost({ spe: -1 });
		holder.hp = 1000;
		const pp = foe.getMoveData('splash').pp;
		battle.makeChoices('move 2', 'move 1');
		assert.equal(foe.getMoveData('splash').pp, pp - 3);
		assert.equal(holder.hp, 1300);
		holder.setBoost({ spe: 1 });
		battle.makeChoices('move 2', 'move 1');
		assert.equal(foe.getMoveData('splash').pp, pp - 4);
		assert.equal(holder.hp, 1300);
	});
	it('Pride and Sloth cannot farm their effects on an ally', () => {
		setup('False Crown', true);
		const ally = holder.allies()[0];
		ally.setBoost({ def: 2 });
		assert.equal(battle.runEvent('BasePower', holder, ally, Dex.getActiveMove('tackle'), 100), 100);
		hit('tackle', holder, ally);
		assert.equal(ally.boosts.def, 2);
		holder.setAbility('unseenhands');
		battle.actions.runMove('splash', ally, 0);
		holder.hp = 1000;
		const before = ally.getMoveData('splash').pp;
		hit('tackle', holder, ally);
		assert.equal(holder.hp, 1000);
		assert.equal(ally.getMoveData('splash').pp, before);
	});
	it('Memory Feast waits for an eligible move, disables it for two actions and resets only on entry', () => {
		setup('Memory Feast');
		holder.hp = 1000;
		hit('tackle');
		assert.equal(holder.hp, 1000);
		battle.makeChoices('move 1', 'move 2');
		const hp = holder.hp;
		hit('tackle');
		assert.equal(holder.hp, hp + 720);
		assert.equal(foe.volatiles.disable.move, 'tackle');
		assert.equal(foe.volatiles.disable.duration, 3);
		foe.removeVolatile('disable');
		hit('tackle');
		assert(!foe.volatiles.disable);
		battle.makeChoices('switch 2', 'move 1');
		battle.makeChoices('switch 2', 'move 1');
		hit('tackle');
		assert.equal(foe.volatiles.disable.move, 'splash');
	});
	it('Memory Feast blocks two choices when it hits after the target acts', () => {
		setup('Memory Feast');
		holder.setBoost({ spe: -1 });
		battle.makeChoices('move 2', 'move 1');
		assert.equal(foe.volatiles.disable.duration, 2);
		battle.makeChoices('move 1', 'move 2');
		assert.equal(foe.volatiles.disable.duration, 1);
		battle.makeChoices('move 1', 'move 2');
		assert(!foe.volatiles.disable);
	});
	for (const terrain of ['psychicterrain', 'hauntedterrain', '']) {
		it('Swalot can use Dream Eater and transfer one stage on ' + (terrain || 'neutral ground'), () => {
			setup('Memory Feast', false, 'Swalot');
			battle.makeChoices('move 1', 'move 1');
			hit('tackle');
			assert(foe.volatiles.disable);
			battle.field.terrain = terrain;
			foe.setBoost({ atk: 2 });
			const before = foe.hp;
			hit('dreameater');
			assert(foe.hp < before);
			assert.equal(holder.boosts.atk, terrain ? 1 : 0);
			assert.equal(foe.boosts.atk, terrain ? 1 : 2);
		});
	}
	it('Memory Feast affects one enemy in doubles and never heals twice', () => {
		setup('Memory Feast', true);
		battle.makeChoices('move 1, move 1', 'move 1, move 1');
		holder.hp = 1200;
		hit('swift');
		assert.equal(holder.hp, 1920);
		assert.equal(holder.foes().filter(p => p.volatiles.disable).length, 1);
	});
	it('Shared Anguish sums a multi-hit attack and hits only opponents once per turn', () => {
		setup('Shared Anguish', true);
		hit('tackle', foe, holder, { damage: 90, multihit: 3 });
		assert.equal(holder.hp, 2130);
		for (const p of holder.foes()) assert.equal(p.hp, 2252);
		hit('tackle', foe, holder, { damage: 60 });
		assert.equal(foe.hp, 2252);
		assert.equal(battle.p1.active[1].hp, 2400);
		battle.makeChoices('move 1, move 1', 'move 1, move 1');
		hit('tackle', foe, holder, { damage: 1200 });
		assert.equal(foe.hp, 1852);
	});
	it('Shared Anguish ignores allied hits and never bounces its own damage back', () => {
		setup('Shared Anguish', true);
		foe.setAbility('sharedanguish');
		hit('tackle', battle.p1.active[1], holder, { damage: 180 });
		assert.equal(foe.hp, 2400);
		hit('tackle', foe, holder, { damage: 180 });
		assert.equal(foe.hp, 2301);
		assert.equal(holder.hp, 2040);
	});
	it('Shared Anguish cannot retaliate after a knockout', () => {
		setup('Shared Anguish');
		holder.hp = 25;
		hit('tackle', foe, holder);
		assert.equal(holder.hp, 0);
		assert.equal(foe.hp, 2400);
	});
	it('Mutable Flesh heals once after the hit, then only resists the triggering type until switching', () => {
		setup('Mutable Flesh');
		holder.setType('Fire');
		holder.hp = 1000;
		holder.setStatus('psn');
		hit('tackle', foe, holder);
		assert.equal(holder.status, 'psn');
		const hp = holder.hp;
		hit('watergun', foe, holder);
		assert.equal(holder.status, '');
		holder.setStatus('psn');
		const first = hp + 600 - holder.hp;
		assert(first > 0 && first < 500);
		const healed = holder.hp;
		hit('watergun', foe, holder);
		assert(Math.abs(healed - holder.hp - first * 2 / 3) <= 1);
		hit('mudshot', foe, holder);
		assert.equal(holder.m.mutableType, 'Water');
		assert.equal(holder.status, 'psn');
		assert(holder.hasType('Fire'));
		battle.makeChoices('switch 2', 'move 1');
		battle.makeChoices('switch 2', 'move 1');
		holder.setType('Fire');
		holder.hp = 1000;
		hit('watergun', foe, holder);
		assert.equal(holder.hp, 1600 - first);
	});
	it('Razor Plume charges once per foe, banks through switches and grants no payoff heal at the Spikes cap', () => {
		setup('Golden Talons', false, 'Skarmory-Mega');
		hit('tackle');
		assert(!holder.volatiles.razorplumecharge);
		hit('psychocut', holder, foe, { multihit: 2 });
		assert(holder.volatiles.razorplumecharge);
		hit('airslash');
		assert(holder.volatiles.razorplumeready);
		battle.makeChoices('switch 2', 'move 1');
		assert.equal(holder.getSwitchRequestData().bankedPressure, 2);
		battle.makeChoices('switch 2', 'move 1');
		assert(holder.volatiles.razorplumeready);
		for (let i = 0; i < 3; i++) foe.side.addSideCondition('spikes', holder);
		holder.hp = 1000;
		hit('steelwing');
		assert.equal(holder.hp, 1000);
		assert.equal(foe.side.sideConditions.spikes.layers, 3);
		assert(!holder.volatiles.razorplumeready);
	});
	it('Razor Plume ignores misses, protection and non-Mega Skarmory', () => {
		setup('Golden Talons', false, 'Skarmory-Mega');
		hit('steelwing', holder, foe, { accuracy: 0 });
		assert(!holder.volatiles.razorplumecharge);
		foe.addVolatile('protect', foe);
		hit('airslash');
		assert(!holder.volatiles.razorplumecharge);
		foe.removeVolatile('protect');
		holder.formeChange('Skarmory');
		hit('airslash');
		assert(!holder.volatiles.razorplumecharge);
	});
	it('Razor Plume counts two foes and releases only one layer on a spread hit', () => {
		setup('Golden Talons', true, 'Skarmory-Mega');
		hit('aircutter');
		assert(holder.volatiles.razorplumeready);
		hit('aircutter');
		assert.equal(foe.side.sideConditions.spikes.layers, 1);
		assert(!holder.volatiles.razorplumeready && !holder.volatiles.razorplumecharge);
	});
});
