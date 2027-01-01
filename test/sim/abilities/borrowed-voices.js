'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
const { extractChannelMessages } = require('../../../dist/sim/battle');
const { VoiceSignatures } = require('../../../dist/data/pride-signatures');

describe('Borrowed Voices', () => {
	let battle;
	const mon = (ability = 'No Ability', species = 'Mew', moves = ['splash', 'tackle']) => ({ species, ability, moves });
	const heart = mon('Patchwork Heart', 'Silvally', ['mimic', 'tackle', 'splash']);
	const claw = mon('Crimson Scorpion', 'Drapion', ['pinmissile', 'tackle', 'splash']);
	const plain = mon();
	function start(team = [heart, claw], foes = [plain, plain, plain, plain], doubles = false) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [team, foes]);
		battle.randomizer = n => n;
		for (const p of battle.sides.flatMap(s => s.pokemon)) {
			p.maxhp = p.baseMaxhp = 2400;
			p.hp = 1200;
		}
		return [battle.p1.active[0], battle.p2.active[0], battle.p1.pokemon[1], battle.p2.pokemon[1]];
	}
	function hit(p, q, id = 'tackle', options = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, options);
		battle.actions.useMove(move, p, { target: q });
		battle.clearActiveMove();
		return p.lastMoveUsed;
	}
	function fall(p) {
		p.faint();
		battle.faintMessages();
	}
	function swap(p, slot = 0) {
		battle.actions.switchIn(p, slot);
		battle.queue.clear();
		battle.actions.runSwitch(p);
	}
	afterEach(() => { battle?.destroy(); battle = null; });

	for (const doubles of [false, true]) {
		it('Aevian Toxin protects Mega Banette and unlocks the book in ' + (doubles ? 'doubles' : 'singles'), () => {
			const [p, q, guard] = start([
				mon('Cursed Marionette', 'Banette-Mega', ['mimic', 'willowisp']),
				mon('Aevian Toxin', 'Drapion', ['pinmissile']),
			], undefined, doubles);
			assert.equal(p.side.voices.pages, 0);
			assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('surf'), 100), 75);
			if (!doubles) swap(guard);
			assert.equal(guard.species.id, 'drapionrejuv');
			assert.equal(guard.getMoves()[0].move, 'Hell’s Snipe');
			fall(battle.p2.pokemon[3]);
			assert.equal(p.side.voices.pages, 1);
			assert(battle.log.some(line => line.includes('[role] crimsonscorpion') && line.includes('[pages] 1')));
		});
	}
	it('Mega Banette curses and disables without a partner or Grudge meter', () => {
		const [p, q] = start([mon('Cursed Marionette', 'Banette-Mega', ['willowisp', 'shadowball'])]);
		assert(!p.side.voices);
		assert(p.hasAbility('cursedbody'));
		assert(!p.hasAbility('misalignedstars'));
		battle.randomChance = () => true;
		battle.makeChoices('move willowisp', 'move splash');
		assert.equal(q.lastMove?.id, 'splash');
		assert(q.volatiles.curse);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('shadowball'), 100), 120);
		let rolls = 0;
		battle.randomChance = (n, d) => {
			if (n === 3 && d === 10) rolls++;
			return false;
		};
		hit(p, q, 'shadowball', { damage: 25, multihit: 3 });
		assert.equal(rolls, 1, battle.log.join('\n'));
		assert(!q.volatiles.disable);
		battle.randomChance = (n, d) => n === 3 && d === 10;
		hit(p, q, 'shadowball', { damage: 25 });
		assert.equal(q.volatiles.disable?.move, 'splash', battle.log.join('\n'));
		assert(!p.volatiles.grudgecharge && !p.volatiles.grudgeready);
	});
	for (const [species, route] of Object.entries(VoiceSignatures)) {
		for (const doubles of [false, true]) {
			it(species + ' uses its legal signature and spends one PP in ' + (doubles ? 'doubles' : 'singles'), () => {
				const set = mon(Dex.abilities.get(route.ability).name, species, [route.base]);
				const [p] = start([set, plain], undefined, doubles);
				const pp = p.moveSlots[0].pp;
				assert.equal(p.getMoves()[0].move, route.name);
				battle.makeChoices(...(doubles ? ['move 1 1, move splash', 'move splash, move splash'] : ['move 1', 'move splash']));
				assert.equal(p.lastMoveUsed.name, route.name);
				assert.equal(p.moveSlots[0].pp, pp - 1);
				assert.equal(p.side.voices, null);
				if (!doubles) assert.equal(TeamValidator.get('gen9nofieldsinglesgame').validateTeam([{ ...set, nature: 'Hardy' }]), null);
			});
		}
	}
	for (const doubles of [false, true]) {
		it('shows a fresh book for each active partner on entry in ' + (doubles ? 'doubles' : 'singles'), () => {
			const [p] = start(undefined, [mon('No Ability', 'Mew', ['swordsdance']), plain], doubles);
			const markers = battle.log.filter(line => line.includes('|Borrowed Voices|') && line.includes('[pages] 0'));
			assert.equal(markers.length, doubles ? 2 : 1);
			assert(markers.some(line => line.includes('[role] patchworkheart')));
			if (doubles) battle.makeChoices('move splash, move splash', 'move swordsdance, move splash');
			else battle.makeChoices('move splash', 'move swordsdance');
			assert.equal(p.boosts.atk, 0);
			assert(!p.hasAbility('opportunist'));
		});
	}
	for (const doubles of [false, true]) {
		it('keeps the disguised Heart private until hit in ' + (doubles ? 'doubles' : 'singles'), () => {
			const fox = mon('Patchwork Heart', 'Zoroark-Hisui', ['tackle', 'mimic']);
			const mask = { ...mon('Crimson Scorpion', 'Gliscor'), name: 'Shaula' };
			const [p, q] = start([fox, plain, mask], [mon('Swarm'), plain], doubles);
			assert.equal(p.illusion?.name, 'Shaula');
			const offset = battle.log.findIndex(line => line.startsWith('|switch|p1a: Shaula'));
			assert(offset >= 0);
			p.side.voices.pages = 3;
			q.boosts.atk = 1;
			hit(p, q);
			assert(p.illusion);
			const logs = extractChannelMessages(battle.log.slice(offset).join('\n'), [0, 1, 2]);
			assert(logs[1].some(line => line.includes('[role] patchworkheart')));
			assert(logs[1].some(line => line.includes('Borrowed Swarm for 3 turns')));
			for (const channel of [0, 2]) {
				assert.doesNotMatch(logs[channel].join('\n'), /Zoroark|Patchwork Heart|Borrowed Voices|Reconstruction|borrowed Swarm/i);
				assert(logs[channel].some(line => line.includes('|-heal|p1a: Shaula|') && line.endsWith('[silent]')));
			}
			const beforeHit = battle.log.length;
			hit(q, p, 'watergun');
			assert(!p.illusion);
			const after = extractChannelMessages(battle.log.slice(beforeHit).join('\n'), [0, 2]);
			for (const channel of [0, 2]) {
				const replace = after[channel].findIndex(line => line.startsWith('|replace|'));
				const badge = after[channel].findIndex(line => line.includes('[role] patchworkheart'));
				assert(replace >= 0 && badge > replace);
				assert.match(after[channel][badge], /\[pages\] 0.*\[talent\] swarm/);
			}
		});
	}
	it('separates the attack recorded from Machamp from the ability borrowed on a hit', () => {
		const [p, q, , machamp] = start([heart, claw], [mon('Swarm', 'Galvantula'), mon('No Ability', 'Machamp')], true);
		hit(machamp, p, 'dragonhammer');
		fall(machamp);
		assert.equal(p.side.voices.record.species, 'machamp');
		p.side.voices.pages = 3;
		const copied = hit(p, q, 'mimic');
		assert.equal(copied.name, 'Dragon Hammer');
		const badge = battle.log.filter(line => line.includes('[role] patchworkheart')).pop();
		assert.match(badge, /\[pages\] 0.*\[stored\] dragonhammer.*\[origin\] machamp.*\[talent\] swarm/);
		assert(badge.endsWith('[until] ' + (battle.turn + 2)));
	});
	it('heals only once for a five-hit Reconstruction', () => {
		const [p, q] = start([claw, heart]);
		p.side.voices.pages = 3;
		const before = battle.log.length;
		hit(p, q, 'pinmissile');
		const lines = extractChannelMessages(battle.log.slice(before).join('\n'), [0])[0];
		const heals = lines.filter(line => line.startsWith('|-heal|'));
		assert.equal(heals.length, 1);
		assert.equal(p.hp, 1500);
		assert(heals.every(line => line.endsWith('|[silent]')));
		assert.equal(lines.filter(line => line.includes('used Reconstruction!')).length, 1);
		assert(lines.some(line => line.includes('Up to five hits.')));
	});
	it('keeps Pure Love and normal Mimic separate', () => {
		const [p, q] = start([mon('Unconditional Love', 'Mimikyu', ['mimic'])], [mon('No Ability', 'Mew', ['mimic'])]);
		assert.equal(p.getMoves()[0].move, 'Pure Love');
		assert.equal(q.getMoves()[0].move, 'Mimic');
	});
	it('fallen stats never change Speed, damage or defenses', () => {
		const [p] = start(undefined, ['Blissey', 'Electrode', 'Machamp', 'Alakazam', 'Mantine', 'Steelix', 'Mew']
			.map(s => mon('No Ability', s)));
		const side = battle.p2;
		const speed = p.getStat('spe');
		function next() {
			fall(side.active[0]);
			swap(side.pokemon.find(q => q.hp));
		}
		next();
		battle.fieldEvent('Residual');
		assert.equal(p.hp, 1200);
		next();
		assert.equal(p.getStat('spe'), speed);
		next();
		assert.equal(p.side.voices.pages, 3);
		hit(p, side.active[0]);
		assert.equal(p.side.voices.pages, 0);
		const physical = Dex.getActiveMove('tackle');
		const special = Dex.getActiveMove('watergun');
		const damage = (m, reverse = false) => {
			const q = side.active[0];
			return battle.runEvent('ModifyDamage', reverse ? q : p, reverse ? p : q, m, 100);
		};
		assert.equal(damage(physical), 100);
		assert.equal(damage(special), 100);
		next();
		assert.equal(damage(special), 100);
		next();
		next();
		assert.equal(p.side.voices.pages, 3);
		assert.equal(p.getStat('spe'), speed);
		p.side.voices.pages = 0;
		assert.equal(damage(physical, true), 100);
		assert.equal(damage(special, true), 100);
	});
	it('does not spend priority on an attack already queued before the rescue', () => {
		const [p, q, a] = start(undefined, undefined, true);
		battle.damage(200, p, q, Dex.getActiveMove('watergun'));
		assert(a.m.voiceQuick);
		battle.runEvent('BeforeMove', a, q, Dex.getActiveMove('tackle'));
		assert(a.m.voiceQuick);
		battle.makeChoices('move splash, move pinmissile 1', 'move splash, move splash');
		assert(!a.m.voiceQuick);
	});
	it('keeps a stored damaging attack through ineligible moves and applies both power caps', () => {
		const [p, q, , b] = start();
		hit(q, p, 'overheat');
		hit(q, p, 'watergun', { isZ: true });
		fall(q);
		swap(b);
		assert.equal(p.side.voices.record.id, 'overheat');
		const powers = [];
		const run = battle.runEvent.bind(battle);
		battle.runEvent = function (id, source, target, move, power, ...args) {
			if (id === 'BasePower' && source === p && move.id === 'overheat') powers.push(power);
			return run(id, source, target, move, power, ...args);
		};
		hit(p, b, 'mimic');
		p.side.voices.pages = 3;
		hit(p, b, 'mimic');
		assert.deepEqual(powers, [110, 130]);
	});
	it('a duplicate role does not unlock the book', () => {
		const [p, q] = start([heart, heart]);
		fall(q);
		assert.equal(p.side.voices, null);
	});
	it('banks opposing and friendly faints across switches and records one page per faint', () => {
		const [p, q, a] = start([heart, claw, plain]);
		hit(q, p, 'watergun');
		fall(q);
		assert.equal(p.side.voices.pages, 1);
		assert.equal(p.side.voices.record.id, 'watergun');
		swap(a);
		swap(battle.p2.pokemon[1]);
		swap(p.side.pokemon[2]);
		fall(p.side.active[0]);
		swap(p);
		assert.equal(p.side.voices.pages, 2);
		assert(!('memories' in p.side.voices));
		assert.equal(hit(p, battle.p2.active[0], 'mimic').type, 'Water');
	});
	it('copies attacks with adaptive STAB, temporary ability and a power cap', () => {
		const [p, q, , b] = start(undefined, [mon('Huge Power'), plain]);
		hit(q, p, 'overheat');
		hit(q, p, 'splash');
		fall(q);
		swap(b);
		p.boosts.atk = 2;
		const seen = [];
		const run = battle.getCategory.bind(battle);
		battle.getCategory = move => {
			if (move.id === 'overheat') seen.push(p.hasAbility('hugepower'));
			return run(move);
		};
		const move = hit(p, b, 'mimic');
		assert.equal(move.id, 'overheat');
		assert.equal(move.category, 'Physical');
		assert(move.forceSTAB);
		assert(seen.includes(true));
		assert(!p.hasAbility('hugepower'));
		assert.equal(p.boosts.spa, -2);
	});
	it('does not protect a familiar move without any Memories', () => {
		const [p, q] = start([heart]);
		const before = p.hp;
		hit(q, p, 'watergun', { multihit: 2 });
		const first = before - p.hp;
		const hp = p.hp;
		hit(q, p, 'watergun', { multihit: 2 });
		assert(Math.abs(hp - p.hp - first) <= 2);
	});
	it('uses the better type including a Steel immunity, has STAB, high crit and no contact', () => {
		const [p, q, , b] = start([claw, plain], [mon('No Ability', 'Clefable'), mon('No Ability', 'Steelix')], true);
		assert.equal(p.boosts.accuracy, 1);
		const attack = hit(p, q, 'pinmissile');
		assert.equal(attack.type, 'Poison');
		assert.equal(attack.critRatio, 2);
		assert(attack.forceSTAB && attack.flags.bullet && !attack.flags.contact);
		assert.equal(hit(p, b, 'pinmissile').type, 'Bug');
		assert(!hit(p, q).flags.contact);
		assert(p.hasAbility('longreach') && p.hasAbility('sniper'));
	});
	it('three pages survive protection, spend on one hit and lend a talent for three turns', () => {
		const [p, q] = start(undefined, [mon('Levitate')]);
		const book = p.side.voices;
		book.pages = 3;
		q.boosts.def = 1;
		q.addVolatile('protect');
		hit(p, q);
		assert.equal(book.pages, 3);
		q.removeVolatile('protect');
		hit(p, q);
		assert.equal(book.pages, 0);
		assert.equal(q.boosts.def, 0);
		assert.equal(p.boosts.def, 1);
		assert.equal(p.hp, 1500);
		assert(p.hasAbility('levitate'));
		for (let i = 0; i < 3; i++) battle.fieldEvent('Residual');
		assert(!p.hasAbility('levitate'));
	});
	it('counts both foes knocked out by the same attack in doubles', () => {
		const [p, q, , b] = start([mon('Patchwork Heart', 'Silvally', ['swift']), claw], undefined, true);
		q.hp = b.hp = 1;
		battle.makeChoices('move swift, move splash', 'move splash, move splash');
		assert.equal(p.side.voices.pages, 2);
		assert(!('memories' in p.side.voices));
	});
	it('spends one shared Reconstruction across both partners on the same turn', () => {
		const [p] = start([heart, claw], undefined, true);
		p.side.voices.pages = 3;
		battle.makeChoices('move mimic 1, move pinmissile 1', 'move splash, move splash');
		assert.equal(p.side.voices.pages, 0);
		assert.equal(battle.log.filter(line => line.includes('used Reconstruction!')).length, 1);
		assert.equal(battle.log.filter(line => line.includes('both partners hit the same foe')).length, 0);
	});
	it('starts a copied entry ability once and loses it on switch', () => {
		const [p, q, a] = start(undefined, [mon('Intimidate')]);
		p.side.voices.pages = 3;
		hit(p, q);
		assert.equal(q.boosts.atk, -1);
		assert(p.hasAbility('intimidate'));
		swap(a);
		swap(p);
		assert(!p.hasAbility('intimidate'));
		assert.equal(q.boosts.atk, -1);
	});
	it('fires five shots, pays once and leaves the benched partner alone', () => {
		const [p, q, a] = start([claw, heart]);
		p.side.voices.pages = 3;
		const attack = hit(p, q, 'pinmissile');
		assert.equal(attack.multihit, 5);
		assert.equal(attack.basePower, 30);
		assert(battle.log.some(line => line.includes('|-hitcount|') && line.endsWith('|5')));
		assert.equal(p.side.voices.pages, 0);
		assert.equal(a.hp, 1200);
	});
	it('other attacks follow up once without recursion', () => {
		const [p, q] = start([claw, heart]);
		p.side.voices.pages = 3;
		hit(p, q);
		assert.equal(battle.log.filter(line => line.includes('|move|') && line.includes('Snipe')).length, 1);
		assert.equal(p.side.voices.pages, 0);
	});
	it('halves one lethal hit and primes priority once per entry', () => {
		const [p, q, a] = start(undefined, undefined, true);
		const move = Dex.getActiveMove('tackle');
		battle.damage(1300, p, q, move);
		assert.equal(p.hp, 550);
		assert.equal(battle.runEvent('ModifyPriority', a, q, move, 0), 1);
		battle.runEvent('BeforeMove', a, q, move);
		assert.equal(battle.runEvent('ModifyPriority', a, q, move, 0), 0);
		battle.damage(580, p, q, move);
		assert.equal(p.hp, 0);
	});
	it('shares repeat protection without marking attackers for permanent crit bonuses', () => {
		const [p, q, a] = start(undefined, undefined, true);
		fall(battle.p2.pokemon[3]);
		const hp = a.hp;
		hit(q, a, 'watergun');
		const first = hp - a.hp;
		const later = a.hp;
		hit(q, a, 'watergun');
		assert(Math.abs(later - a.hp - first * 0.9) <= 1);
		hit(q, p);
		const ratio = () => battle.runEvent('ModifyCritRatio', a, q, Dex.getActiveMove('tackle'), 1);
		assert.equal(ratio(), 1);
		battle.turn++;
		assert.equal(ratio(), 1);
	});
	for (const doubles of [false, true]) {
		it('passes guard from Scorpion to Heart on the first page in ' + (doubles ? 'doubles' : 'singles'), () => {
			const [p, q] = start(undefined, undefined, doubles);
			const taken = id => battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove(id), 100);
			assert.equal(taken('tackle'), 75);
			hit(q, p);
			assert.equal(taken('tackle'), 75);
			fall(battle.p2.pokemon[3]);
			assert.equal(taken('tackle'), 80);
			assert.equal(taken('watergun'), 100);
			p.side.voices.pages = 0;
			assert.equal(taken('tackle'), 80);
		});
	}
	it('records at one page and guards at two without stacking with repeat protection', () => {
		const [p, q] = start();
		const book = p.side.voices;
		fall(battle.p2.pokemon[3]);
		assert.equal(book.pages, 1);
		hit(p, q, 'seismictoss', { damage: 160 });
		assert.equal(p.hp, 1200);
		const taken = () => battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100);
		assert.equal(taken(), 100);
		p.hp = 1200;
		assert.equal(taken(), 100);
		book.pages = 2;
		assert.equal(taken(), 90);
		hit(q, p);
		assert.equal(taken(), 80);
	});
	for (const first of [heart, claw]) {
		it(first.ability + ' sets up the other role for crits only on foes it hit this turn', () => {
			const [p, q, a, b] = start([first, first === heart ? claw : heart], undefined, true);
			const ratio = foe => battle.runEvent('ModifyCritRatio', a, foe, Dex.getActiveMove('tackle'), 1);
			hit(p, q);
			assert.equal(ratio(q), 2);
			assert.equal(ratio(b), 1);
			hit(a, q);
			assert.equal(a.hp, 1200);
			assert.equal(p.hp, 1200);
			battle.turn++;
			assert.equal(ratio(q), 1);
			hit(p, q, 'swift');
			assert.equal(ratio(q), 2);
			assert.equal(ratio(b), 2);
		});
	}
	for (const leader of [heart, claw]) {
		it('surviving ' + leader.ability + ' inherits only once when the last counterpart falls', () => {
			const other = leader === heart ? claw : heart;
			const [p, q, a] = start([leader, other, other], undefined, true);
			fall(a);
			assert.equal(p.side.voices.pages, 1);
			swap(p.side.pokemon[2], 1);
			fall(p.side.active[1]);
			assert.equal(p.side.voices.pages, 2);
			assert(p.m.voiceInherited);
			assert.equal(p.hp, 1200);
			if (leader === heart) {
				assert(p.hasAbility('longreach') && p.hasAbility('sniper'));
				assert(!hit(p, q).flags.contact);
			} else {
				assert.equal(hit(p, q, 'pinmissile').basePower, 30);
			}
		});
	}
});
