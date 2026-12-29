'use strict';
const assert = require('node:assert/strict');
const { Dex, TeamValidator } = require('../../../dist/sim');
const common = require('../../common');

describe('Crowns and rock specialists', () => {
	let b;
	afterEach(() => { b?.destroy(); b = null; });
	const mon = (species = 'Mew', ability = 'No Ability', moves = ['splash'], item = '') => ({ species, ability, moves, item });
	function setup(user, foe = mon(), doubles = false) {
		b = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [[user, mon(), mon()], [foe, mon(), mon()]]);
		b.randomizer = n => n;
		return b.p1.active[0];
	}
	const turn = (a = 'move 1', c = 'move 1') => b.makeChoices(a, c);

	it('counts a spread hit once, retains the first rain turn on switch, and gains Heart Current', () => {
		const p = setup(mon('Phione', 'Rain Crown', ['Surf']), mon(), true);
		b.field.setWeather('raindance', p);
		const pair = 'move 1, move 1';
		turn(pair, pair);
		assert.equal(p.species.id, 'phione');
		turn('switch 3, move 1', pair);
		turn('switch 3, move 1', pair);
		turn(pair, pair);
		assert.equal(p.species.id, 'manaphy');
		assert.equal(p.ability, 'heartcurrent');
		assert.deepEqual(p.getPassives(), ['hydration']);
	});
	it('ignores dry hits and protected targets', () => {
		const p = setup(mon('Phione', 'Rain Crown', ['Water Gun']), mon('Mew', 'No Ability', ['Splash', 'Protect']));
		turn();
		b.field.setWeather('raindance', p);
		turn('move 1', 'move 2');
		turn();
		assert.equal(p.species.id, 'phione');
		turn();
		assert.equal(p.species.id, 'manaphy');
	});
	for (const memory of ['Fire', 'Fairy', 'Flying']) {
		it('requires a weakness hit for ' + memory + ' Memory', () => {
			const p = setup(mon('Type: Null', 'Unbound Crown', ['Splash'], memory + ' Memory'),
				mon('Mew', 'No Ability', ['Tackle', 'Rock Smash']));
			turn();
			assert.equal(p.species.id, 'typenull');
			turn('move 1', 'move 2');
			assert.equal(p.species.id, 'silvally' + memory.toLowerCase());
			assert.equal(p.ability, 'rkssystem');
			assert.deepEqual(p.moves, ['multiattack']);
			assert.deepEqual(p.baseMoves, ['multiattack']);
			assert(!b.log.some(line => line.includes('|cant|') && line.includes('nopp')));
			assert(p.hasType(memory));
			turn('switch 2');
			turn('switch 2');
			assert(p.hasType(memory));
			assert.deepEqual(p.moves, ['multiattack']);
			turn();
			assert.equal(p.moveSlots[0].pp, p.moveSlots[0].maxpp - 1);
		});
	}
	it('swaps a known Multi-Attack to the front without duplicates or PP refunds', () => {
		const p = setup(mon('Type: Null', 'Unbound Crown', ['Tackle', 'Multi-Attack', 'Protect'], 'Fire Memory'),
			mon('Mew', 'No Ability', ['Rock Smash']));
		p.moveSlots[1].pp = 4;
		turn('move 2');
		assert.deepEqual(p.moves, ['multiattack', 'tackle', 'protect']);
		assert.equal(p.moveSlots[0].pp, 3);
		assert.equal(p.moveSlots[1].pp, p.moveSlots[1].maxpp);
	});
	it('keeps the selected move usable on the turn the Memory activates', () => {
		const p = setup(mon('Type: Null', 'Unbound Crown', ['Swords Dance', 'Protect'], 'Water Memory'),
			mon('Mew', 'No Ability', ['Rock Smash']));
		turn();
		assert.equal(p.boosts.atk, 2);
		assert.deepEqual(p.moves, ['multiattack', 'protect']);
	});
	for (const species of ['Golem', 'Golem-Alola', 'Glimmora']) {
		it(species + ' legally uses Nature Power in Starlight Arena', () => {
			const v = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Moves, Obtainable Abilities');
			const entry = Dex.species.get(species);
			assert(!v.checkCanLearn(Dex.moves.get('naturepower'), entry));
			setup(mon(species, entry.abilities[0], ['Nature Power']));
			b.field.terrain = 'starlightarenaterrain';
			turn();
			assert(b.log.some(line => line.includes('|Moonblast|')));
		});
	}
	it('requires a Memory', () => {
		const p = setup(mon('Type: Null', 'Unbound Crown'), mon('Mew', 'No Ability', ['Rock Smash']));
		turn();
		assert.equal(p.species.id, 'typenull');
	});
	it('does not unlock Type: Null from an allied weakness hit', () => {
		b = common.createBattle({ gameType: 'doubles' }, [
			[mon('Type: Null', 'Unbound Crown', ['Splash'], 'Fire Memory'), mon('Mew', 'No Ability', ['Rock Smash'])],
			[mon(), mon()],
		]);
		turn('move 1, move 1 -1', 'move 1, move 1');
		assert.equal(b.p1.active[0].species.id, 'typenull');
	});
	it('Glacial Plow clears only one layer on entry and keeps Scrappy', () => {
		const p = setup(mon('Avalugg', 'Glacial Plow', ['Rapid Spin']), mon('Gengar'));
		turn('switch 2');
		b.p1.addSideCondition('spikes', b.p2.active[0]);
		b.p1.addSideCondition('spikes', b.p2.active[0]);
		turn('switch 2');
		assert.equal(b.p1.sideConditions.spikes.layers, 1);
		turn();
		assert(!b.p1.sideConditions.spikes);
		assert(b.p2.active[0].hp < b.p2.active[0].maxhp);
		assert(p.hp);
	});
	it('Calving Armor stops recoil and sets Stealth Rock when hit', () => {
		const p = setup(mon('Avalugg-Hisui', 'Calving Armor', ['Head Smash']), mon('Registeel', 'No Ability', ['Splash', 'Tackle']));
		b.randomChance = (n, d) => n / d >= 0.5;
		turn();
		assert.equal(p.hp, p.maxhp);
		assert(b.p2.active[0].hp < b.p2.active[0].maxhp);
		turn('move 1', 'move 2');
		assert(b.p2.sideConditions.stealthrock);
	});
	it('Quick Feet and Cornered Fang activate together, and bites heal from actual enemy damage', () => {
		const p = setup(mon('Raticate', 'Cornered Fang', ['Crunch', 'Tackle']));
		const q = b.p2.active[0];
		p.hp = 100;
		const spe = p.getStat('spe'), atk = p.getStat('atk');
		p.setStatus('brn');
		assert.equal(p.getStat('spe'), Math.floor(spe * 1.5));
		assert.equal(p.getStat('atk'), Math.floor(atk * 1.5));
		b.actions.useMove('crunch', p, { target: q });
		assert.equal(p.hp, 100 + Math.floor((q.maxhp - q.hp) / 4));
		const hp = p.hp;
		b.actions.useMove('tackle', p, { target: q });
		assert.equal(p.hp, hp);
	});
	it('Night Hoard halves Ice and Fire, heals after eating a Berry and lets Hyper Fang Taunt', () => {
		const p = setup(mon('Raticate-Alola', 'Night Hoard', ['Hyper Fang'], 'Liechi Berry'));
		const q = b.p2.active[0];
		assert.equal(b.runEvent('ModifyAtk', q, p, Dex.getActiveMove('firefang'), 100), 50);
		assert.equal(b.runEvent('ModifySpA', q, p, Dex.getActiveMove('icebeam'), 100), 50);
		p.hp = Math.floor(p.maxhp / 2);
		const hp = p.hp;
		b.runEvent('Update', p);
		assert.equal(p.item, '');
		assert.equal(p.hp, hp + Math.floor(p.maxhp / 4));
		b.randomChance = (n, d) => n / d >= 0.5;
		b.actions.useMove('hyperfang', p, { target: q });
		assert.equal(q.volatiles.taunt.duration, 2);
		assert(!p.abilityState.primed);
	});
	it('Stonjourner grants Power Spot only to its partner and Stone Circle shields both against spread hits', () => {
		const p = setup(mon('Stonjourner', 'Stone Circle'), mon(), true);
		const ally = b.p1.active[1], foe = b.p2.active[0], move = Dex.getActiveMove('rockslide');
		const power = user => b.runEvent('BasePower', user, foe, move, 100, true);
		assert.equal(power(ally), 130);
		assert.equal(power(p), 100);
		assert.equal(b.runEvent('ModifyAtk', p, foe, move, 100), 150);
		assert.equal(b.runEvent('ModifyDamage', foe, p, move, 100), 100);
		move.spreadHit = true;
		assert.equal(b.runEvent('ModifyDamage', foe, p, move, 100), 75);
		assert.equal(b.runEvent('ModifyDamage', foe, ally, move, 100), 75);
		assert.equal(b.runEvent('ModifyDamage', p, foe, move, 100), 100);
		assert.equal(b.runEvent('ModifyDamage', p, ally, move, 100), 100);
		b.field.terrain = 'holyterrain';
		assert.equal(power(ally), 150);
		b.field.terrain = 'mountainterrain';
		assert.equal(b.runEvent('ModifyAtk', p, foe, move, 100), 200);
	});
	it('keeps both Golems at 550 and separates the rock specialists', () => {
		for (const [id, bst] of Object.entries({ "golem": 550, "golemalola": 550, "crustle": 545, "druddigon": 550, "druddigonrejuv": 550, "avalugg": 560, "avalugghisui": 560, "coalossal": 545, "coalossalgmax": 600, "garganacl": 520, "glimmora": 525, "glimmoramega": 625, "wimpod": 230 })) {
			assert.equal(Dex.species.get(id).bst, bst, id);
		}
	});
	it('grants the intended coverage in field formats', () => {
		const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Moves, Obtainable Abilities');
		for (const [id, moves] of Object.entries({ "golem": ["accelerock", "headsmash"], "golemalola": ["accelerock", "headsmash", "rapidspin"], "crustle": ["leechlife", "rapidspin", "highhorsepower"], "druddigon": ["bodypress", "earthpower", "powergem"], "avalugg": ["icehammer", "knockoff"], "avalugghisui": ["headsmash", "icehammer"], "coalossal": ["flashcannon", "morningsun"], "garganacl": ["knockoff"], "glimmora": ["banefulbunker"], "typenull": ["multiattack"] })) {
			for (const move of moves) assert(!validator.checkCanLearn(Dex.moves.get(move), Dex.species.get(id)), id + ' ' + move);
		}
	});
});
