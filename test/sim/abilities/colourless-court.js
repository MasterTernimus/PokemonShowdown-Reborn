'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
const { CourtSignatures } = require('../../../dist/data/pride-signatures');
const { orderPower } = require('../../../dist/data/colourless-court');

describe('Colourless Court', () => {
	let battle;
	const mon = (species, ability, ...moves) => ({ species, ability, moves: [...moves, 'splash'] });
	const king = mon('Thievul', 'Colourless King', 'snarl', 'protect');
	const sword = mon('Ninjask', 'Azure Flash', 'nightslash', 'xscissor');
	const shell = mon('Shedinja', 'Shadow Retainer', 'uturn', 'shadowsneak');
	const ninja = mon('Greninja', 'Shadow Retainer', 'uturn', 'watergun');
	const ice = mon('Froslass', 'Frozen Promise', 'icywind', 'icebeam');
	const maid = mon('Purugly', 'Loyal Attendant', 'fakeout');
	const mew = mon('Mew', 'No Ability', 'watergun', 'tackle', 'protect');
	const complete = [king, sword, ice, maid];
	function start(team, doubles = false) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [team, [mew, mew, mew]]);
		battle.randomizer = n => n;
		battle.randomChance = (n, d) => n >= d;
		for (const p of battle.sides.flatMap(s => s.pokemon)) {
			p.maxhp = p.baseMaxhp = p.hp = 1600;
		}
		return [...battle.p1.active, ...battle.p2.active];
	}
	function hit(p, foe, id, extra = {}) {
		battle.clearActiveMove();
		battle.actions.useMove(Object.assign(Dex.getActiveMove(id), extra), p, { target: foe });
		battle.clearActiveMove();
		return p.lastMoveUsed;
	}
	function faint(p) {
		p.faint();
		battle.faintMessages();
	}
	afterEach(() => { battle?.destroy(); battle = null; });
	const priority = (p, q, move) => battle.runEvent('ModifyPriority', p, q, Dex.getActiveMove(move), 0);
	it('banks Split Second on the bench, spends it on Shadow Passage and returns it to Ninjask', () => {
		const [a, q] = start([sword, shell]);
		const b = battle.p1.pokemon[1];
		battle.makeChoices('move nightslash', 'move splash');
		assert.equal(b.m.splitSecondTurn, battle.turn);
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(priority(b, q, 'uturn'), 1);
		assert(battle.log.some(line => line.includes('Shedinja|Colourless Court') && line.includes('[relay] 1')));
		assert.equal(priority(b, q, 'shadowsneak'), 0);
		battle.makeChoices('move uturn', 'move splash');
		assert.equal(b.m.splitSecondTurn, 0);
		battle.makeChoices('switch 2', '');
		assert.equal(priority(a, q, 'nightslash'), 1);
		assert.equal(priority(a, q, 'xscissor'), 0);
		a.m.avenge = q;
		assert.equal(priority(a, q, 'nightslash'), 1);
		battle.makeChoices('move nightslash', 'move splash');
		assert.equal(a.m.splitSecondTurn, 0);
		assert.equal(b.m.splitSecondTurn, 0);
	});
	it('in doubles only primes the matching pair after hitting foes and waits until next turn', () => {
		const [a, b, q] = start([sword, shell, ninja], true);
		hit(a, b, 'nightslash');
		assert.equal(b.m.splitSecondTurn, undefined);
		hit(a, q, 'nightslash');
		assert.equal(priority(b, q, 'uturn'), 0);
		assert.equal(battle.p1.pokemon[2].m.splitSecondTurn, undefined);
		hit(b, q, 'uturn');
		battle.turn++;
		assert.equal(priority(a, q, 'nightslash'), 1);
		assert.equal(priority(b, q, 'uturn'), 1);
	});
	for (const ability of ['Shadow Retainer', 'Frisk', 'Husk Echo']) {
		it('keeps Wonder Guard and its counters with ' + ability, () => {
			const [p, q] = start([mon('Shedinja', ability, 'uturn')]);
			assert.deepEqual(p.getPassives(), ['wonderguard']);
			assert.equal(p.getStat('spe'), 2 * p.storedStats.spe);
			hit(q, p, 'watergun');
			assert.equal(p.hp, p.maxhp);
			hit(q, p, 'darkpulse');
			assert(p.hp < p.maxhp);
			const hp = p.hp;
			hit(q, p, 'watergun', { ignoreAbility: true });
			assert(p.hp < hp);
			hit(q, p, 'willowisp', { accuracy: true });
			assert.equal(p.status, 'brn');
		});
	}
	for (const [partner, restored] of [[sword, 400], [mew, 200]]) {
		it('uses one Husk Echo to heal ' + partner.species + ' on a voluntary switch', () => {
			const [p, q] = start([mon('Shedinja', 'Husk Echo'), partner]);
			const receiver = battle.p1.pokemon[1];
			receiver.hp = 800;
			hit(q, p, 'watergun');
			hit(q, p, 'watergun');
			assert.equal(battle.log.filter(line => line.includes('ability: Husk Echo')).length, 1);
			battle.makeChoices('switch 2', 'move splash');
			assert.equal(receiver.hp, 800 + restored);
		});
	}
	it('does not spread Wonder Guard through Trace, Skill Swap or Transform', () => {
		battle = common.createBattle([[shell], [mon('Mew', 'Trace', 'skillswap', 'transform')]]);
		const p = battle.p1.active[0];
		const q = battle.p2.active[0];
		assert.equal(p.maxhp, 1);
		assert.equal(q.ability, 'shadowretainer');
		assert(!q.getPassives().includes('wonderguard'));
		battle.makeChoices('move splash', 'move skillswap');
		assert(p.getPassives().includes('wonderguard'));
		assert(!q.getPassives().includes('wonderguard'));
		battle.makeChoices('move splash', 'move transform');
		assert(q.transformed);
		assert(!q.getPassives().includes('wonderguard'));
	});
	for (const [species, route] of Object.entries(CourtSignatures)) {
		it(species + ' converts the learned move and spends only its PP', () => {
			const set = mon(species, Dex.abilities.get(route.ability).name, route.base);
			if (species === 'mightyenagrim') {
				assert.match(TeamValidator.get('gen9nofieldsinglesgame').validateTeam([set]).join(' '), /disabled/);
				return;
			}
			if (['mightyenadeso', 'samurotthisuialt', 'samurottalt', 'decidueyealt', 'crobatalt'].includes(species)) {
				assert(Object.values(Dex.species.get(species).abilities).includes(set.ability));
			} else if (!Dex.species.get(species).isMega && !['florgesreborn', 'gardevoirvoid'].includes(species)) {
				assert.equal(TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities').validateTeam([set]), null);
				assert(Dex.species.getMovePool(species, true).has(route.base));
			}
			const [p] = start([set, mew]);
			const pp = p.moveSlots[0].pp;
			assert.equal(p.getMoves()[0].move, route.name);
			battle.actions.runMove(route.base, p, 1);
			assert.equal(p.moveSlots[0].pp, pp - 1);
			assert.equal(p.lastMoveUsed.name, route.name);
			if (route.name === 'Severing Gale') {
				assert(p.lastMoveUsed.flags.adaptivecategory);
				assert.equal(p.lastMoveUsed.category, species === 'gardevoirmegaz' ? 'Physical' : 'Special');
				assert.equal(p.lastMoveUsed.basePower, 90);
				assert(p.lastMoveUsed.flags.wind && p.lastMoveUsed.infiltrates && p.lastMoveUsed.ignoreScreens);
			} else {
				assert(p.lastMoveUsed.flags.adaptivecategory);
			}
		});
	}
	for (const species of ['Toxicroak', 'Toxicroak-Deso', 'Crobat', 'Crobat-Alt', 'Decidueye', 'Decidueye-Alt']) {
		it(species + ' passes one shield with Shadow Retainer and keeps ordinary U-turn on other sets', () => {
			const [p, , foe] = start([king, mon(species, 'Shadow Retainer', 'uturn'), mew], true);
			assert.equal(p.side.active[1].getMoves()[0].move, 'Shadow Passage');
			battle.makeChoices('move splash, move uturn 1', 'move splash, move splash');
			battle.makeChoices('pass, switch 3', '');
			const ally = battle.p1.active[1];
			assert(ally.volatiles.shadowclone);
			hit(foe, ally, 'watergun');
			assert(!ally.volatiles.shadowclone);
			battle.destroy();
			const [ordinary] = start([mon(species, Dex.species.get(species).abilities[0], 'uturn'), mew]);
			assert.equal(ordinary.getMoves()[0].move, 'U-turn');
		});
	}
	it('selects Azure Sever per target without changing X-Scissor', () => {
		const [p, a, q, other] = start([sword, mon('Scyther', 'Azure Flash', 'nightslash')], true);
		other.setType('Grass');
		const dark = hit(p, q, 'nightslash');
		assert.equal(dark.type, 'Dark');
		assert.equal(dark.critRatio, 2);
		assert(dark.flags.slicing && dark.flags.adaptivecategory);
		assert.equal(hit(p, other, 'nightslash').type, 'Flying');
		other.setType('Normal');
		assert.equal(hit(p, other, 'nightslash').type, 'Flying');
		p.setBoost({ atk: -6, spa: 6 });
		const special = hit(p, other, 'nightslash');
		assert.equal(special.category, 'Special');
		assert.equal(special.type, 'Flying');
		const bug = hit(p, other, 'xscissor');
		assert.equal(bug.type, 'Bug');
		assert(bug.flags.slicing);
		assert.equal(hit(a, other, 'nightslash').type, 'Flying');
	});
	for (const [id, first, second, t1, t2] of [
		['farfetchd', 'Flying', 'Fighting', 'Grass', 'Rock'],
		['scyther', 'Flying', 'Dark', 'Grass', 'Psychic'],
		['doublade', 'Ghost', 'Steel', 'Psychic', 'Normal'],
		['samurott', 'Fighting', 'Dark', 'Normal', 'Ghost'],
		['samurottalt', 'Fighting', 'Dark', 'Normal', 'Ghost'],
		['samurotthisui', 'Water', 'Fighting', 'Fire', 'Dark'],
		['samurotthisuialt', 'Water', 'Fighting', 'Fire', 'Dark'],
		['zangoose', 'Normal', 'Fighting', 'Psychic', 'Rock'],
	]) {
		it(id + ' uses both Azure Sever types without losing the slicing flag', () => {
			const [p, q] = start([mon(id, 'Azure Flash', 'nightslash')]);
			for (const [type, expected] of [[t1, first], [t2, second]]) {
				q.setType(type);
				const slash = hit(p, q, 'nightslash');
				assert.equal(slash.type, expected);
				assert(slash.flags.slicing && slash.flags.adaptivecategory);
				assert.equal(slash.critRatio, 2);
			}
		});
	}
	const captive = mon('Gardevoir', 'Last Colour', 'fairywind', 'icywind');
	for (const doubles of [false, true]) {
		const mode = doubles ? 'doubles' : 'singles';
		it('passes the King’s final wind and one recovery to a benched Last Colour in ' + mode, () => {
			start(doubles ? [king, sword, captive, mew] : [king, captive, mew], doubles);
			const p = battle.p1.active[0], next = battle.p1.pokemon[doubles ? 2 : 1];
			next.hp = 500;
			battle.p1.court.points = 2;
			faint(p);
			assert.equal(next.hp, 500);
			const sendOut = member => {
				battle.actions.switchIn(member, 0);
				battle.queue.clear();
				battle.actions.runSwitch(member);
			};
			sendOut(next);
			assert.equal(next.hp, 900);
			assert.equal(next.boosts.atk + next.boosts.spa, 1);
			assert.equal(next.m.lastColour.bonus, 50);
			sendOut(battle.p1.pokemon.at(-1));
			sendOut(next);
			assert.equal(next.hp, 900);
			assert.equal(next.boosts.atk + next.boosts.spa, 0);
			assert.equal(next.m.lastColour.bonus, 50);
		});
		it('protects the King’s offenses and spends Purge only on an existing mark in ' + mode, () => {
			start([king, captive, sword], doubles);
			const p = battle.p1.active[0], foe = battle.p2.active[0];
			battle.boost({ atk: -1, spa: -1, spe: -1 }, p, foe, Dex.moves.get('partingshot'));
			assert.equal(p.boosts.atk + p.boosts.spa, 0);
			assert.equal(p.boosts.spe, -1);
			foe.setBoost({ def: 2, spe: -1 });
			p.side.court.points = 4;
			hit(p, foe, 'tackle');
			assert.equal(foe.boosts.def, 2);
			hit(p, foe, 'tackle');
			assert.equal(foe.boosts.def, 0);
			assert.equal(foe.boosts.spe, -1);
			assert.equal(p.side.court.points, 0);
		});
		it('credits one Loyalty point when a guard falls covering the King in ' + mode, () => {
			start(doubles ? [king, maid, sword, mew] : [king, sword, maid], doubles);
			const guard = battle.p1.pokemon[doubles ? 2 : 1], foe = battle.p2.active[0];
			battle.actions.switchIn(guard, 0);
			battle.queue.clear();
			battle.actions.runSwitch(guard);
			hit(foe, guard, 'tackle', { damage: 3000 });
			battle.faintMessages();
			assert.equal(guard.hp, 0);
			assert.equal(battle.p1.court.points, 1);
		});
		it('a huge hit still KOs through the Attendant in ' + mode, () => {
			start([king, maid, mew], doubles);
			const p = battle.p1.active[0], foe = battle.p2.active[0];
			hit(foe, p, 'tackle', { damage: 2300 });
			assert.equal(p.hp, 0);
			assert.equal(p.side.pokemon[1].hp, 1200);
		});
	}
	for (const [item, form] of [['Gardevoirite', 'gardevoirmega'], ['Shiny Stone', 'gardevoirmegaz']]) {
		it('keeps Severing Gale and a banked wind through ' + form, () => {
			const [p, q] = start([{ ...captive, item }, mew]);
			faint(p.side.pokemon[1]);
			assert(battle.actions.runMegaEvo(p));
			assert.equal(p.species.id, form);
			assert.equal(p.getMoves()[0].move, 'Severing Gale');
			assert.equal(hit(p, q, 'fairywind').colourWind.bonus, 30);
			assert(!p.m.lastColour);
		});
	}
	it('rechecks Severing Gale on both sides of an offensive stat change, including marks', () => {
		const [p, a, q, other] = start([king, captive], true);
		assert.equal(hit(a, q, 'fairywind').category, 'Special');
		hit(p, q, 'snarl');
		a.setBoost({ atk: 4 });
		const physical = hit(a, q, 'fairywind');
		assert.equal(physical.category, 'Physical');
		assert.equal(physical.basePower, 100);
		assert(physical.flags.wind && physical.ignoreScreens && physical.infiltrates);
		assert.equal(hit(a, other, 'fairywind').basePower, 90);
		a.clearBoosts();
		assert.equal(hit(a, q, 'fairywind').category, 'Special');
	});
	it('keeps the captive optional, heals with the King, and debuffs a marked foe once per turn', () => {
		const [p, a, q, other] = start([king, captive, ice, sword], true);
		assert(!p.side.court.complete);
		hit(p, q, 'snarl');
		q.setBoost({ atk: 3, spa: 0 });
		a.hp -= 200;
		assert.equal(hit(a, q, 'fairywind').basePower, 100);
		assert.equal(hit(a, q, 'fairywind').basePower, 100);
		assert.equal(q.boosts.atk, 2);
		assert.equal(hit(a, other, 'fairywind').basePower, 90);
		a.side.court.points = 4;
		hit(a, q, 'fairywind');
		assert.equal(a.side.court.points, 0);
		assert.equal(q.boosts.atk, 1);
		assert.equal(q.boosts.spa, -1);
		battle.fieldEvent('Residual');
		assert.equal(a.hp, 1500);
	});
	it('buffers one revenge hit from a benched ally, keeps it through Protect and spends on damage', () => {
		const [p, q] = start([captive, mew, mew]);
		const damage = () => {
			const hp = q.hp;
			hit(p, q, 'fairywind');
			return hp - q.hp;
		};
		const normal = damage();
		faint(p.side.pokemon[1]);
		faint(p.side.pokemon[2]);
		assert.equal(p.m.lastColour.bonus, 30);
		q.addVolatile('protect');
		assert.equal(damage(), 0);
		assert(p.m.lastColour);
		q.removeVolatile('protect');
		assert(Math.abs(damage() - 1.3 * normal) < 4);
		assert(!p.m.lastColour);
		assert.equal(damage(), normal);
	});
	it('inherits remaining Loyalty before clearing marks and powers both targets of one wind attack', () => {
		const [p, a, q, other] = start([king, captive, sword, ice, maid], true);
		assert(p.side.court.complete);
		p.side.court.points = 4;
		a.hp = 800;
		faint(p);
		assert.equal(a.hp, 1200);
		assert.equal(a.boosts.atk + a.boosts.spa, 1);
		assert.equal(a.side.court.points, 0);
		assert.equal(a.m.lastColour.bonus, 70);
		q.setBoost({ spd: 4 });
		const move = hit(a, q, 'icywind', { accuracy: true });
		assert(move.ignorePositiveDefensive);
		assert(q.hp < 1600 && q.hp === other.hp);
		assert(!a.m.lastColour);
		assert(!hit(a, q, 'fairywind').ignorePositiveDefensive);
	});
	it('earns one for a fresh mark and one per turn on repeat King hits', () => {
		start([king, sword]);
		for (const n of [1, 2, 3, 4, 0]) {
			battle.makeChoices('move snarl', 'move splash');
			assert.equal(battle.p1.court.points, n);
		}
	});
	it('awards a hit per member across marked foes in doubles', () => {
		const [p, a, q, other] = start([king, maid, sword, ice], true);
		hit(p, q, 'snarl');
		hit(p, other, 'snarl');
		battle.p1.court.points = 0;
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		hit(a, q, 'tackle');
		assert.equal(battle.p1.court.points, 1);
		hit(p, other, 'snarl');
		assert.equal(battle.p1.court.points, 2);
	});
	it('does not farm Loyalty by swapping roles', () => {
		start([king, sword, mon('Scyther', 'Azure Flash', 'nightslash')]);
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(battle.p1.court.points, 0);
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(battle.p1.court.points, 0);
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(battle.p1.court.points, 0);
		battle.makeChoices('move splash', 'move splash');
		battle.makeChoices('switch 3', 'move splash');
		assert.equal(battle.p1.court.points, 0);
	});
	it('Gliscor keeps Poison Heal and resists opposing Attack drops without Sand Rush', () => {
		const [p, q] = start([mon('Gliscor', 'Hyper Cutter')]);
		for (const id of ['gliscor', 'gliscoralt']) {
			assert.deepEqual(Dex.species.get(id).abilities, { 0: 'Hyper Cutter', 1: 'Infiltrator', H: 'Wind Rider', S: 'Crimson Scorpion' });
			assert.deepEqual(Dex.species.get(id).passives, ['poisonheal']);
		}
		battle.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
		battle.boost({ atk: -1 }, p, p, Dex.moves.get('superpower'));
		assert.equal(p.boosts.atk, -1);
	});
	for (const [species, ability] of [['Sneasler', 'Shadow Retainer'], ['Sneasler-Aevian', 'Wind Rider']]) {
		it(species + ' keeps its grip on held items but can still eat a Berry', () => {
			const [p, foe] = start([{ ...mon(species, ability), item: 'Leftovers' }]);
			hit(foe, p, 'knockoff');
			assert.equal(p.item, 'leftovers');
			assert(battle.log.some(line => line.includes('passive: Sticky Hold')));
			hit(foe, p, 'trick');
			assert.equal(p.item, 'leftovers');
			assert.equal(p.ability, Dex.toID(ability));
			p.setItem('Sitrus Berry');
			p.hp = p.maxhp / 2;
			assert(p.eatItem());
			assert.equal(p.item, '');
		});
	}
	it('only the two Sneasler passives change and the new stats and moves are available', () => {
		for (const id of ['sneasler', 'sneasleraevian']) assert.deepEqual(Dex.species.get(id).passives, ['stickyhold']);
		for (const id of ['sneasel', 'sneaselhisui']) assert.deepEqual(Dex.species.get(id).passives, ['sharpness']);
		for (const [id, bst, passive, moves] of [
			['purugly', 500, 'thickfat', ['wish', 'helpinghand', 'followme']],
			['ninjask', 520, 'mountaineer', ['nightslash']],
			['skuntank', 545, 'toxicfallout', ['slackoff', 'uturn']],
		]) {
			assert.deepEqual(Dex.species.get(id).passives, [passive]);
			assert.equal(Dex.species.get(id).bst, bst);
			for (const move of moves) assert(Dex.data.Learnsets[id].learnset[move]);
		}
	});
	it('does not unlock the finale or Prankster with both guards and a missing attendant', () => {
		const [p, q] = start([king, sword, ninja, ice]);
		assert.equal(orderPower(p), 85);
		assert.equal(battle.runEvent('ModifyPriority', p, q, Dex.getActiveMove('splash'), 0), 0);
		for (const ally of battle.p1.pokemon.slice(1)) faint(ally);
		assert.equal(orderPower(p), 55);
		assert(!p.volatiles.colourlessend);
	});
	it('marks only the intended foe, stacks Loyalty in doubles and spends a single blade Purge', () => {
		const [p, a, q, other] = start(complete, true);
		assert.equal(battle.p1.court.points, 2);
		assert.equal(battle.runEvent('ModifyPriority', p, q, Dex.getActiveMove('splash'), 0), 1);
		assert.equal(p.getMoves()[0].target, 'normal');
		assert.equal(p.trySetStatus('brn', q), false);
		p.status = 'psn';
		battle.makeChoices('move snarl 1, move splash', 'move splash, move splash');
		assert.equal(other.hp, 1600);
		assert.equal(p.lastMoveUsed.basePower, 100);
		assert.equal(q.boosts.atk + q.boosts.spa, -1);
		assert(q.volatiles.courtmark);
		assert.equal(battle.p1.court.points, 3);
		const first = hit(a, q, 'nightslash');
		assert(!first.infiltrates && !first.ignoreScreens && !first.ignorePositiveDefensive);
		assert.equal(first.type, 'Dark');
		assert.equal(battle.p1.court.points, 4);
		assert.equal(battle.runEvent('BasePower', a, q, Dex.getActiveMove('watergun'), 100), 100);
		assert.equal(battle.runEvent('BasePower', a, q, Dex.getActiveMove('xscissor'), 100), 187);
		q.addVolatile('protect');
		hit(a, q, 'nightslash');
		assert.equal(battle.p1.court.points, 4);
		assert.equal(a.m.dreamSword, undefined);
		q.removeVolatile('protect');
		const purge = hit(a, q, 'xscissor');
		assert(!purge.willCrit && purge.ignoreScreens && purge.ignorePositiveDefensive);
		assert.equal(purge.accuracy, 100);
		assert.equal(battle.p1.court.points, 1);
		assert.equal(p.status, '');
		hit(p, other, 'snarl');
		assert.equal(battle.p1.court.marks.length, 2);
	});
	it('spends one Purge on one marked target of a spread attack', () => {
		const [p, , q, other] = start([king, ninja, ice, maid], true);
		hit(p, q, 'snarl');
		hit(p, other, 'snarl');
		assert.equal(p.side.court.points, 4);
		q.boosts.spe = other.boosts.spe = 2;
		const move = hit(p, q, 'swift', { willCrit: false });
		assert(move.courtTarget === q || move.courtTarget === other);
		const second = move.courtTarget === q ? other : q;
		assert.equal(move.courtTarget.boosts.spe, 0);
		assert.equal(second.boosts.spe, 2);
		assert.equal(p.side.court.points, 1);
	});
	it('keeps marks and Loyalty when switching and rewards a guard covering the King', () => {
		const [p, q] = start([king, sword, mew]);
		hit(p, q, 'snarl');
		battle.makeChoices('switch 2', 'move watergun');
		const a = battle.p1.active[0];
		assert.equal(battle.p1.court.points, 2); // Mark and one successful interception.
		hit(a, q, 'nightslash');
		assert.equal(battle.p1.court.points, 3);
		battle.makeChoices('switch 3', 'switch 2');
		battle.makeChoices('switch 3', 'switch 2');
		assert.equal(battle.p1.active[0], a);
		assert(q.volatiles.courtmark);
		assert.equal(a.m.dreamSword, undefined);
	});
	it('reduces a lethal hit by a quarter, can lose roles, then grants the complete King a one-time finale', () => {
		const [p, q] = start(complete);
		const [, a, b, d] = battle.p1.pokemon;
		hit(q, p, 'tackle', { damage: 2000 });
		assert.equal(p.hp, 100);
		assert.equal(d.hp, 1200);
		faint(a);
		assert.equal(orderPower(p), 85);
		faint(b);
		faint(d);
		assert.equal(p.hp, 633);
		assert.equal(p.volatiles.colourlessend.duration, 3);
		assert.equal(p.getMoves()[0].move, 'Colourless End');
		const m = hit(p, q, 'snarl');
		assert(m.ignoreScreens && m.ignorePositiveDefensive && m.ignoreAbility);
		assert.equal(m.basePower, 105);
	});
	it('reacts to a King hit with priority and disables a previous attack even after a status move', () => {
		const [p, a, q] = start([king, sword, ninja], true);
		hit(q, p, 'watergun');
		assert.equal(battle.runEvent('ModifyPriority', a, q, Dex.getActiveMove('nightslash'), 0), 1);
		hit(a, q, 'nightslash');
		assert.equal(battle.runEvent('ModifyPriority', a, q, Dex.getActiveMove('nightslash'), 0), 0);
		hit(q, p, 'splash');
		battle.p1.pokemon[2].hp = 800;
		battle.makeChoices('move splash, switch 3', 'move splash, move splash');
		const n = battle.p1.active[1];
		assert.equal(n.hp, 1000);
		hit(n, q, 'watergun');
		assert.equal(q.volatiles.disable.move, 'watergun');
		assert.equal(q.volatiles.disable.duration, 3);
	});
	it('spends Shadow Purge, leaves boosts for the King and passes one shield while pivoting', () => {
		const [p, n, q] = start([king, ninja, mew], true);
		hit(p, q, 'snarl');
		q.setBoost({ def: 2, spe: -1 });
		battle.p1.court.points = 4;
		battle.p1.addSideCondition('spikes', q);
		battle.makeChoices('move splash, move uturn 1', 'move splash, move splash');
		assert.equal(q.boosts.def, 2);
		assert.equal(q.boosts.spe, -1);
		assert(!battle.p1.sideConditions.spikes);
		battle.makeChoices('pass, switch 3', '');
		const ally = battle.p1.active[1];
		assert.notEqual(n, ally);
		assert(ally.volatiles.shadowclone);
		hit(q, ally, 'watergun');
		assert(!ally.volatiles.shadowclone);
	});
	it('retains the guard category and awards no extra combo when both guards hit the same foe', () => {
		const [a, b, q] = start([sword, ninja, king, ice, maid], true);
		assert.equal(battle.p1.court.points, 2);
		hit(a, q, 'xscissor');
		hit(b, q, 'watergun');
		assert.equal(battle.p1.court.points, 2);
		faint(a);
		assert.equal(battle.p1.court.points, 3);
		faint(b);
		assert.equal(battle.p1.court.points, 4);
	});
	it('heals the most injured Court member, cleanses on exit and heals the replacement', () => {
		const [a, q] = start([maid, king]);
		const p = battle.p1.pokemon[1];
		p.hp = 800;
		a.status = 'brn';
		hit(a, q, 'fakeout');
		assert.equal(p.hp, 1000);
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(a.status, '');
		assert.equal(p.hp, 1300);
	});
	it('spends the Attendant Purge once, healing only active Court members', () => {
		const [p, a, q] = start([king, maid, sword, mew], true);
		hit(p, q, 'snarl');
		battle.p1.court.points = 4;
		for (const member of battle.p1.pokemon) member.hp = 800;
		hit(a, q, 'tackle');
		assert.deepEqual(battle.p1.pokemon.map(x => x.hp), [1200, 1200, 800, 800]);
	});
	it('banks half-HP charges and awakens from a King KO without shortening hail', () => {
		const [p, a, q] = start([king, ice], true);
		a.hp = 1000;
		hit(q, p, 'tackle', { damage: 900 });
		assert.equal(a.m.glaciation, 1);
		assert.equal(a.hp, 1200);
		hit(a, q, 'icebeam');
		assert.equal(a.m.glaciation, 2);
		assert(battle.p1.court.shield);
		hit(q, p, 'tackle');
		assert(!battle.p1.court.shield);
		faint(p);
		assert(a.volatiles.beastoftheend);
		assert.equal(battle.field.weather, 'hail');
	});
	for (const species of ['Beartic', 'Avalugg']) {
		it(species + ' fills the Frozen Promise role and summons hail on the third hit', () => {
			const [p, q] = start([mon(species, 'Frozen Promise', 'icebeam'), king, sword, maid]);
			battle.random = (min, max) => (max || min) - 1;
			hit(p, q, 'icebeam');
			assert.equal(p.m.glaciation, 1);
			hit(p, q, 'icebeam');
			assert.equal(p.m.glaciation, 2);
			hit(p, q, 'icebeam');
			assert.equal(battle.field.weather, 'hail');
		});
	}
	it('carries Glaciation through Mega Evolution with no extra role or duplicate charge', () => {
		const [p, q] = start([{ ...ice, item: 'Froslassite' }, king, ninja, maid]);
		battle.random = (min, max) => (max || min) - 1;
		hit(p, q, 'icebeam');
		assert.equal(p.m.glaciation, 1);
		assert(battle.actions.runMegaEvo(p));
		assert.equal(p.ability, 'mourningsnow');
		assert(p.volatiles.glaciationone);
		hit(p, q, 'icebeam');
		assert.equal(p.m.glaciation, 2);
		assert.equal(battle.p1.court.points, 2);
	});
	it('Mega Lopunny keeps care and Speed, without Opportunist or the contact bonus', () => {
		const [p, q] = start([{ ...mon('Lopunny', 'Loyal Attendant', 'fakeout'), item: 'Lopunnite' }, king]);
		assert(battle.actions.runMegaEvo(p));
		assert.equal(p.ability, 'uncheckedassault');
		assert.equal(p.getMoves()[0].move, 'Fierce Devotion');
		assert(!p.hasAbilityOrPassive('opportunist'));
		p.hp = Math.floor(p.maxhp / 3);
		battle.runEvent('Update', p);
		battle.runEvent('Update', p);
		assert.equal(p.boosts.spe, 1);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 100);
	});
	it('requires a slice to cash in an Azure Purge without bypassing a Substitute', () => {
		const [p, a, q] = start(complete, true);
		hit(p, q, 'snarl');
		battle.p1.court.points = 4;
		hit(a, q, 'tackle');
		assert.equal(battle.p1.court.points, 4);
		q.addVolatile('substitute');
		const hp = q.hp;
		hit(a, q, 'nightslash');
		assert.equal(q.hp, hp);
		assert.equal(battle.p1.court.points, 4);
		q.removeVolatile('substitute');
		hit(a, q, 'nightslash');
		assert.equal(battle.p1.court.points, 1);
		assert.equal(a.m.dreamSword, undefined);
	});
	it('Mega Froslass counts spread hits, rolls frostbite once and keeps its extended hail', () => {
		const [a, p, q] = start([mon('Froslass-Mega', 'Mourning Snow', 'icywind'), king], true);
		battle.random = (min, max) => (max || min) - 1;
		const m = hit(a, q, 'icywind', { accuracy: true });
		assert.equal(m.secondaries.filter(s => s.status === 'frz').length, 1);
		assert.equal(m.secondaries.find(s => s.status === 'frz').chance, 60);
		assert.equal(a.m.glaciation, 2, battle.log.join('\n'));
		hit(p, q, 'snarl');
		battle.p1.court.points = 4;
		hit(a, q, 'icebeam');
		assert.equal(q.status, 'frz');
		assert.equal(battle.field.weatherState.duration, 8);
		assert(a.volatiles.beastoftheend);
	});
});
