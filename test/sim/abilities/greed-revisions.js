'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
const { EchoSignatures } = require('../../../dist/data/pride-signatures');
const { revise } = require('../../../dist/data/revisions');

describe('Greed IF and the copy roster', () => {
	let battle;
	const mon = (species, ability, moves = ['splash']) => ({ species, ability, moves });
	const mew = mon('Mew', 'No Ability');
	const pig = mon('Grumpig', 'Empty Library');
	const hero = mon('Empoleon', 'Hollow Hero');
	const bear = mon('Ursaring', 'Broken Sanctuary');
	function start(team, foes = [mew, mew], doubles = false) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [team, foes]);
		for (const p of battle.sides.flatMap(s => s.pokemon)) {
			p.hp = 1000;
			p.maxhp = p.baseMaxhp = 1600;
		}
		battle.randomizer = n => n;
		return [battle.p1.active[0], battle.p2.active[0], battle.p1.pokemon[1]];
	}
	function hit(user, foe, id, options = {}) {
		battle.actions.useMove(Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, options), user, { target: foe });
		battle.clearActiveMove();
		return user.lastMoveUsed;
	}
	afterEach(() => { battle?.destroy(); battle = null; });

	it('upgrades personal credit without duplicating it or blocking either teamwork bonus', () => {
		const [p, q, ally] = start([pig, hero], undefined, true);
		revise(p);
		hit(q, p, 'shadowball');
		assert.equal(p.side.revisions.count, 2);
		revise(p, 2);
		assert.equal(p.side.revisions.count, 2);
		const { revisionSwitch } = require('../../../dist/data/revisions');
		ally.m.outgoingPath = 'brokensanctuary';
		revisionSwitch(ally);
		assert.equal(p.side.revisions.count, 3);
		hit(p, q, 'tackle');
		hit(ally, q, 'tackle');
		assert.equal(p.side.revisions.count, 4);
		assert(ally.volatiles.paradiseguard && p.volatiles.paradiseguard);
	});
	it('credits a noncontact physical hit and ignores crossing half on a neutral special hit', () => {
		const [p, q] = start([bear]);
		hit(q, p, 'earthquake');
		assert.equal(p.side.revisions.count, 1);
		battle.turn++;
		p.hp = 801;
		hit(q, p, 'watergun');
		assert(p.hp < 800);
		assert.equal(p.side.revisions.count, 1);
	});
	it('allows Ice Body to build once each turn as an alternative to the first Ice hit', () => {
		const [p, q] = start([mon('Lapras', 'Frozen Devotion')]);
		battle.field.setWeather('hail', p);
		hit(p, q, 'icebeam');
		battle.makeChoices('move splash', 'move splash');
		assert.equal(p.side.revisions.count, 1);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(p.side.revisions.count, 2);
	});
	for (const doubles of [false, true]) {
		it('charges just one extra PP for the next opposing attack in ' + (doubles ? 'doubles' : 'singles'), () => {
			const [p, q, ally] = start([hero, pig], [mon('Mew', 'No Ability', ['swift', 'splash']), mew], doubles);
			revise(p, 5);
			hit(p, q, 'tackle');
			assert(p.volatiles.revisiontoll);
			if (doubles) assert(ally.volatiles.revisiontoll);
			battle.actions.runMove('splash', q, 0);
			assert(p.volatiles.revisiontoll);
			const pp = q.moveSlots[0].pp;
			battle.actions.runMove('swift', q, 1);
			assert.equal(q.moveSlots[0].pp, pp - 2);
			assert(!p.volatiles.revisiontoll && !ally.volatiles.revisiontoll);
			battle.turn++;
			battle.actions.runMove('swift', q, 1);
			assert.equal(q.moveSlots[0].pp, pp - 3);
		});
	}
	it('keeps the shared PP charge on switching and spends it once through Protect', () => {
		const [p, q, replacement] = start([hero, pig], [mon('Mew', 'No Ability', ['splash', 'doublehit'])]);
		revise(p, 5);
		hit(p, q, 'tackle');
		battle.makeChoices('switch 2', 'move splash');
		assert(replacement.volatiles.revisiontoll);
		assert(!p.volatiles.revisiontoll);
		replacement.addVolatile('protect', replacement);
		const before = q.moveSlots[1].pp;
		battle.actions.runMove('doublehit', q, 1);
		assert.equal(q.moveSlots[1].pp, before - 2);
		assert(!replacement.volatiles.revisiontoll);
	});
	it('keeps a single charge across successive payoffs and spends it once on a multihit', () => {
		const [p, q] = start([pig], [mon('Mew', 'No Ability', ['doublehit'])]);
		for (let i = 0; i < 2; i++) {
			battle.turn++;
			revise(p, 5);
			hit(p, q, 'tackle');
		}
		const before = q.moveSlots[0].pp;
		hit(q, p, 'doublehit');
		hit(q, p, 'doublehit');
		assert.equal(q.moveSlots[0].pp, before - 1);
		assert(!p.volatiles.revisiontoll);
	});
	it('does not stack the cost with Pressure or use it against a nonmember', () => {
		const [p, q, ally] = start([pig, mon('Mew', 'Pressure')], [mon('Mew', 'No Ability', ['swift', 'tackle']), mew], true);
		revise(p, 5);
		hit(p, q, 'tackle');
		const pp = q.moveSlots[0].pp;
		battle.actions.runMove('swift', q, 1);
		assert.equal(q.moveSlots[0].pp, pp - 2);
		assert(p.volatiles.revisiontoll);
		ally.setAbility('No Ability');
		hit(q, ally, 'tackle');
		assert(p.volatiles.revisiontoll);
		hit(q, p, 'tackle');
		assert(!p.volatiles.revisiontoll);
	});

	it('keeps Escavalier’s three ordinary abilities and offers Hollow Hero as an event choice', () => {
		assert.deepEqual(Dex.species.get('escavalier').abilities, {
			0: 'Tough Claws', 1: 'Divine Favor', H: 'Lanceguard', S: 'Hollow Hero',
		});
		for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
			const validator = TeamValidator.get(format + '@@@Obtainable Abilities, Obtainable Moves');
			const team = [mon('Escavalier', 'Hollow Hero', ['xscissor']), mon('Espeon', 'Empty Library', ['psychic'])];
			assert.equal(validator.validateTeam(team), null);
		}
	});

	it('keeps the new Library support moves on Gothorita alone', () => {
		const p = Dex.species.get('gothorita');
		assert.equal(p.bst, 430);
		assert.deepEqual(p.passives, ['emptylibrary']);
		assert.deepEqual(p.abilities, { 0: 'Competitive', 1: 'Shadow Tag', H: 'Magic Guard' });
		const moves = ['dazzlinggleam', 'lifedew', 'teleport'];
		for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
			const validator = TeamValidator.get(format + '@@@Obtainable Abilities, Obtainable Moves');
			const team = [
				{ ...mon(p.name, 'Magic Guard', [...moves, 'psychic']), item: 'Eviolite' },
				mon('Empoleon', 'Hollow Hero', ['surf']),
			];
			assert.equal(validator.validateTeam(team), null);
			for (const id of moves) {
				const dex = Dex.forGen(9);
				assert(dex.species.getMovePool('gothorita').has(id));
				assert(!dex.species.getMovePool('gothitelle').has(id));
				assert(validator.validateTeam([mon('Gothitelle', 'Frisk', [id]), team[1]]));
			}
		}
	});

	for (const ability of ['Competitive', 'Shadow Tag', 'Magic Guard']) {
		it('Gothorita with ' + ability + ' shares passive Revisions and spends Perfect Outcome', () => {
			const [p, foe, ally] = start([mon('Gothorita', ability), hero], undefined, true);
			hit(ally, p, 'surf');
			assert.equal(p.hp, 1000);
			hit(foe, p, 'shadowball');
			assert.equal(p.hp, 1400);
			assert.equal(p.side.revisions.count, 2);
			assert(p.volatiles.revisiontwo && ally.volatiles.revisiontwo);
			assert(ally.volatiles.paradiseguard);
			hit(foe, p, 'shadowball');
			assert(p.hp < 1400);
			battle.turn++;
			hit(p, foe, 'psychic');
			assert.equal(ally.hp, 1200);
			assert.equal(p.side.revisions.count, 3);
			battle.turn++;
			revise(p, 2);
			assert(p.volatiles.perfectoutcome);
			hit(p, foe, 'psychic');
			assert.equal(ally.hp, 1600);
			assert(p.side.sideConditions.luckychant);
			assert.equal(p.side.revisions.count, 2);
		});
	}
	it('Gothorita heals itself in singles and leaves the bench alone', () => {
		const [p, foe, ally] = start([mon('Gothorita', 'Competitive'), hero]);
		hit(foe, p, 'psychic');
		assert.equal(p.hp, 1400);
		battle.turn++;
		hit(p, foe, 'shadowball');
		assert.equal(p.side.revisions.count, 3);
		assert.equal(ally.hp, 1000);
		assert.equal(p.hp, 1600);
	});

	it('identifies all Hollow Paradise paths, including the Empty Library composite', () => {
		for (const id of [
			'tomeofavarice', 'witchscounsel', 'endlesspursuit', 'hollowhero',
			'frozendevotion', 'emptylibrary', 'brokensanctuary', 'alchemistsight',
		]) {
			assert.match(Dex.abilities.get(id).desc, /Hollow Paradise/, id);
		}
	});

	for (const [species, route] of Object.entries(EchoSignatures)) {
		it(species + ' learns its signature and spends one PP on ' + route.base, () => {
			const set = mon(species, Dex.abilities.get(route.ability).name, [route.base]);
			assert.equal(TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities').validateTeam([set]), null);
			const [p] = start([set]);
			const pp = p.moveSlots[0].pp;
			assert.equal(p.getMoves()[0].move, route.name);
			battle.actions.runMove(route.base, p, 1);
			assert.equal(p.moveSlots[0].pp, pp - 1);
			assert.equal(p.lastMoveUsed.name, route.name);
		});
	}
	it('banks one per holder per turn, updates allies, spends once and heals active members', () => {
		const [p, q, ally] = start([pig, hero, bear, mew], undefined, true);
		hit(q, p, 'shadowball');
		assert.equal(p.hp, 1400);
		assert(ally.volatiles.revisiontwo);
		hit(q, p, 'shadowball');
		assert(p.hp < 1400);
		assert.equal(battle.p1.revisions.count, 2);
		battle.boost({ atk: -1 }, ally, q, Dex.moves.get('growl'));
		assert(p.volatiles.revisionthree);
		const m = hit(ally, q, 'tackle', { accuracy: 0 });
		assert.equal(m.accuracy, 0);
		assert(!m.ignorePositiveDefensive);
		battle.turn++;
		revise(p, 2);
		assert(ally.volatiles.perfectoutcome);
		p.hp = 600;
		const move = hit(p, q, 'swift');
		assert(move.ignoreScreens);
		assert.equal(p.hp, 1000);
		assert.equal(ally.hp, 1400);
		assert.equal(battle.p1.pokemon[2].hp, 1000);
		assert.equal(battle.p1.pokemon[3].hp, 1000);
		assert.equal(battle.p1.revisions.count, 2);
		assert(!ally.volatiles.perfectoutcome);
	});
	for (const doubles of [false, true]) {
		const mode = doubles ? 'doubles' : 'singles';
		it('blocks only foe drops from three, then releases protection in ' + mode, () => {
			const [p, q, ally] = start([pig, hero], undefined, doubles);
			const drop = (source, target, stat) => battle.boost({ [stat]: -1 }, target, source, Dex.moves.get('growl'));
			revise(p, 3);
			drop(q, p, 'atk');
			assert.equal(p.boosts.atk, 0);
			battle.turn++;
			revise(p);
			battle.boost({ atk: -1, spe: -1, def: 1 }, p, q, Dex.moves.get('growl'));
			assert.equal(p.boosts.atk, 0);
			assert.equal(p.boosts.spe, 0);
			assert.equal(p.boosts.def, 1);
			drop(p, p, 'spa');
			assert.equal(p.boosts.spa, -1);
			if (doubles) {
				drop(q, ally, 'spe');
				assert.equal(ally.boosts.spe, 0);
				drop(ally, p, 'spd');
				assert.equal(p.boosts.spd, -1);
			}
			assert.equal(p.side.revisions.count, 4);
			battle.turn++;
			revise(p);
			drop(q, p, 'accuracy');
			assert.equal(p.boosts.accuracy, 0);
			battle.fieldEvent('Residual');
			assert.equal(p.hp, 1000);
			const move = hit(p, q, 'tackle');
			assert.equal(battle.runEvent('BasePower', p, q, move, 100), 125);
			assert.equal(p.side.revisions.count, 2);
			drop(q, p, 'accuracy');
			assert.equal(p.boosts.accuracy, -1);
		});
		for (const user of [pig, mon('Meowstic-F-Mega', 'Alchemist Sight')]) {
			it(user.ability + ' heals active members once without double recovery on a Psychic payoff in ' + mode, () => {
				const [p, q, ally] = start([user, hero, bear, mew], undefined, doubles);
				ally.hp = 200;
				revise(p, 5);
				hit(p, q, 'psychic', { secondaries: null, multihit: 2 });
				assert.equal(p.hp, 1400);
				assert.equal(ally.hp, doubles ? 600 : 200);
				assert.equal(battle.p1.pokemon[2].hp, 1000);
				assert.equal(battle.p1.pokemon[3].hp, 1000);
				assert.equal(p.side.revisions.count, 2);
				hit(p, q, 'shadowball', { secondaries: null });
				assert.equal(ally.hp, doubles ? 600 : 200);
			});
		}
	}
	it('keeps the existing low-HP physical protection on Broken Sanctuary', () => {
		const [p, q] = start([bear]);
		const damage = () => battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100);
		const above = damage();
		p.hp = 799;
		assert.equal(damage(), Math.round(above * 0.8));
	});
	it('earns revisions on misses, immunity and protection, and persists on switch', () => {
		const [p, q, next] = start([hero, pig], [mon('Mew', 'Levitate')]);
		hit(p, q, 'tackle', { accuracy: 0 });
		assert(p.volatiles.revisionone);
		battle.turn++;
		hit(p, q, 'earthquake');
		assert(p.volatiles.revisiontwo);
		battle.turn++;
		q.addVolatile('protect', q);
		hit(p, q, 'tackle');
		assert(p.volatiles.revisionthree);
		battle.turn++;
		revise(p, 2);
		assert(p.volatiles.perfectoutcome);
		battle.actions.switchIn(next, 0);
		battle.queue.clear();
		battle.singleEvent('Start', next.getAbility(), next.abilityState, next);
		assert(next.volatiles.perfectoutcome);
	});
	it('keeps the family guard independent of Hollow Hero’s neutral guard in doubles', () => {
		const [p, q, ally] = start([hero, pig], undefined, true);
		const damage = (foe, holder) => battle.runEvent('ModifyDamage', foe, holder, Dex.getActiveMove('swift'), 100);
		assert.equal(damage(q, p), 90);
		assert.equal(damage(q, ally), 100);
		assert.equal(damage(ally, p), 100);
		revise(ally, 3);
		assert.equal(damage(q, p), 81);
		assert.equal(damage(q, ally), 90);
		p.boosts.spe = 1;
		assert.equal(damage(q, p), 90);
		p.clearBoosts();
		q.setAbility('Immutable');
		assert.equal(damage(q, p), 90);
	});
	it('Hollow Hero survives a lethal multi-hit move, counters and cannot reset the save by switching', () => {
		const [p, q] = start([hero, mew]);
		p.hp = 60;
		hit(q, p, 'doublehit', { damage: 100 });
		assert.equal(p.hp, 1);
		assert(p.volatiles.heroanswer);
		assert.equal(battle.log.filter(line => line.includes('refused to fall')).length, 1);
		hit(p, q, 'tackle');
		assert.equal(p.side.revisions.count, 1);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		p.hp = 60;
		hit(q, p, 'tackle', { damage: 100 });
		assert.equal(p.hp, 0);
	});
	it('checks the starting HP of a multi-hit attack even if the first hit leaves exactly 1 HP', () => {
		const [p, q] = start([hero]);
		p.hp = 101;
		hit(q, p, 'doublehit', { damage: 100 });
		assert.equal(p.hp, 1);
		assert(p.m.heroSaved);
	});
	it('the second foe can finish Hollow Hero in doubles and a spread attack saves each hero separately', () => {
		const [p, q, ally] = start([hero, hero], [mew, mew], true);
		p.hp = ally.hp = 50;
		hit(q, p, 'swift', { damage: 100 });
		assert.deepEqual([p.hp, ally.hp], [1, 1]);
		hit(battle.p2.active[1], p, 'tackle', { damage: 100 });
		assert.deepEqual([p.hp, ally.hp], [0, 1]);
	});
	it('Hollow Hero cannot endure friendly fire or residual damage', () => {
		const [p, q, ally] = start([hero, hero], [mew, mew], true);
		p.hp = ally.hp = 50;
		hit(ally, p, 'tackle', { damage: 100 });
		battle.damage(100, ally, q, Dex.conditions.get('psn'));
		assert.deepEqual([p.hp, ally.hp], [0, 0]);
	});
	it('Hollow Hero repeatedly answers direct hits without a family partner', () => {
		const [p, q] = start([hero]);
		p.boosts.atk = -2;
		p.boosts.spa = -1;
		hit(p, q, 'tackle');
		assert.equal(p.boosts.atk, -2);
		hit(q, p, 'tackle');
		assert(p.volatiles.heroanswer);
		hit(p, q, 'swift');
		assert(!p.volatiles.heroanswer);
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.spa, 0);
		assert.equal(p.side.revisions.count, 1);
		p.boosts.atk = -1;
		battle.turn++;
		hit(q, p, 'tackle');
		hit(p, q, 'tackle');
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.side.revisions.count, 2);
		assert.equal(battle.runEvent('ModifyPriority', p, q, Dex.getActiveMove('tackle'), 0), 0);
	});
	it('charges on enemy hits only, waits through Protect and boosts a full spread answer once', () => {
		const [p, q, ally] = start([hero, mew], [mew, mew], true);
		const other = battle.p2.active[1];
		hit(ally, p, 'tackle');
		assert(!p.volatiles.heroanswer);
		hit(p, q, 'dazzlinggleam');
		const raw = 1000 - q.hp;
		p.boosts.spa = -3;
		hit(q, p, 'doublehit');
		hit(other, p, 'tackle');
		q.addVolatile('protect');
		hit(p, q, 'tackle');
		assert(p.volatiles.heroanswer);
		q.removeVolatile('protect');
		const before = [q.hp, other.hp];
		hit(p, q, 'dazzlinggleam');
		for (const [i, foe] of [q, other].entries()) assert(Math.abs(before[i] - foe.hp - raw * 1.3) < 3);
		assert.equal(p.boosts.spa, 0);
		assert(!p.volatiles.heroanswer);
		assert.equal(p.side.revisions.count, 1);
	});
	it('only Hollow Paradise losses grant priority, including from the bench', () => {
		const [ally, q, p] = start([mew, hero, pig]);
		ally.faint(q, Dex.moves.get('tackle'));
		battle.faintMessages();
		assert(!p.m.heroTurns);
		battle.actions.switchIn(battle.p1.pokemon[2], 0);
		battle.queue.clear();
		battle.p1.active[0].faint(q, Dex.moves.get('tackle'));
		battle.faintMessages();
		assert.equal(p.m.heroTurns, 1);
	});
	it('banks a family loss through status moves and spends it on the next attack', () => {
		const [p, q, ally] = start([mon('Empoleon', 'Hollow Hero', ['tackle', 'splash']), pig, mew],
			[mon('Mew', 'No Ability', ['quickattack']), mew], true);
		ally.hp = 1;
		battle.makeChoices('move splash, move splash', 'move quickattack 2, move splash');
		assert.equal(p.m.heroTurns, 1);
		assert(p.volatiles.heropriority);
		battle.makeChoices('pass, switch 3', '');
		battle.makeChoices('move splash, move splash', 'move quickattack 1, move splash');
		assert.equal(p.m.heroTurns, 1);
		battle.makeChoices('move tackle 1, move splash', 'move quickattack 1, move splash');
		assert.equal(p.m.heroTurns, 0);
		assert(!p.volatiles.heropriority);
		assert(p.lastMoveUsed.heroAnswer);
		assert.equal(p.lastMoveUsed.priority, 1);
	});
	it('banks one for a fallen path and grants priority without revenge healing', () => {
		const [p, q, ally] = start([hero, pig, bear], undefined, true);
		ally.faint(q, Dex.moves.get('tackle'));
		battle.faintMessages();
		assert.equal(battle.p1.revisions.count, 1);
		assert.equal(p.m.heroTurns, 1);
		p.boosts.atk = -2;
		const move = Dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('ModifyPriority', p, q, move, 0), 1);
		hit(p, q, 'tackle', move);
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.m.heroTurns, 0);
		assert.equal(p.hp, 1000);
		assert.equal(battle.p1.revisions.count, 2);
	});
	it('blocks a critical hit, clears hazards and ignores no later screens', () => {
		const [p, q] = start([bear]);
		hit(q, p, 'tackle', { willCrit: true });
		assert(p.volatiles.revisiontwo);
		p.side.addSideCondition('stealthrock', q);
		battle.turn++;
		revise(p, 4);
		hit(p, q, 'tackle');
		assert(!p.side.sideConditions.stealthrock);
		assert(!p.side.sideConditions.safeguard);
		assert(!hit(p, q, 'tackle').ignoreScreens);
	});
	it('banks once for entering on multiple hazards and once for contact per turn', () => {
		const [p, q, slash] = start([mew, mon('Sandslash', 'Broken Sanctuary')]);
		p.side.addSideCondition('stealthrock', q);
		p.side.addSideCondition('spikes', q);
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(p.side.revisions.count, 1);
		hit(q, slash, 'swift', { basePower: 5 });
		assert.equal(p.side.revisions.count, 1);
		hit(q, slash, 'doublehit', { basePower: 5 });
		hit(q, slash, 'tackle', { basePower: 5 });
		assert.equal(p.side.revisions.count, 2);
		battle.turn++;
		hit(q, slash, 'tackle', { basePower: 5 });
		assert.equal(p.side.revisions.count, 3);
	});
	it('upgrades an earlier contact to two credits without paying twice for multi-hit crits', () => {
		const [p, q] = start([bear]);
		hit(q, p, 'tackle');
		assert.equal(p.side.revisions.count, 1);
		hit(q, p, 'doublehit', { willCrit: true });
		assert.equal(p.side.revisions.count, 2);
	});
	it('keeps Starlight’s extra Revision on super-effective contact', () => {
		const [p, q] = start([bear]);
		battle.field.setTerrain('starlightarenaterrain', p);
		hit(q, p, 'machpunch');
		assert.equal(p.side.revisions.count, 2);
	});
	it('rebuilds on a hit, heals a quarter and protects both active slots independently', () => {
		const [p, q, ally] = start([bear, mew], undefined, true);
		battle.field.setWeather('hail', p);
		revise(p, 5);
		hit(p, q, 'tackle');
		assert.equal(p.hp, 1400);
		assert.equal(p.side.sideConditions.mist.duration, 5);
		assert(p.volatiles.sanctuaryguard && ally.volatiles.sanctuaryguard);
		assert(!q.volatiles.sanctuaryguard);
		hit(q, ally, 'growl');
		assert(ally.volatiles.sanctuaryguard);
		assert.equal(ally.boosts.atk, 0);
		const before = ally.hp;
		hit(q, ally, 'doublehit');
		const guarded = before - ally.hp;
		assert(!ally.volatiles.sanctuaryguard);
		assert(p.volatiles.sanctuaryguard);
		hit(q, ally, 'doublehit');
		assert(Math.abs(guarded - (before - guarded - ally.hp) * 0.75) <= 2);
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert(p.volatiles.sanctuaryguard);
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert(!p.volatiles.sanctuaryguard);
	});
	for (const [ability, effect, duration] of [
		['Empty Library', 'luckychant', 5], ['Alchemist Sight', 'luckychant', 5], ["Witch's Counsel", 'safeguard', 3],
	]) {
		it(ability + ' sets only ' + effect + ' on a successful Perfect Outcome', () => {
			const [p, q] = start([mon('Mew', ability)]);
			battle.turn++;
			revise(p, 5);
			assert(!p.side.sideConditions[effect]);
			hit(p, q, 'tackle');
			assert.equal(p.side.sideConditions[effect].duration, duration);
			assert(!q.side.sideConditions[effect]);
			assert(!p.side.sideConditions.mist);
		});
	}
	it('uses only Revisions on Alchemist Sight and absorbs once per entry', () => {
		const [p, q] = start([mon('Meowstic-F-Mega', 'Alchemist Sight')]);
		hit(q, p, 'shadowball');
		assert.equal(p.hp, 1400);
		hit(p, q, 'psychic');
		assert(!p.volatiles.fracturecharge);
		const hp = p.hp;
		hit(q, p, 'shadowball');
		assert(p.hp < hp);
	});
	it('wins two from Sturdy and retaliates against a special attacker', () => {
		const [p, q] = start([mon('Wobbuffet', 'Endless Pursuit', ['counter'])], [mon('Mew', 'No Ability', ['swift'])]);
		p.hp = p.maxhp = p.baseMaxhp = 12;
		battle.makeChoices('move counter', 'move swift');
		assert.equal(p.hp, 1);
		assert.equal(battle.p1.revisions.count, 2);
		assert.equal(q.hp, 984);
	});
	it('earns one hail Revision, lowers the higher offense, guards once and sets a short veil', () => {
		const [p, q] = start([mon('Lapras', 'Frozen Devotion')]);
		battle.field.setWeather('hail', p);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(p.hp, 1100);
		assert(p.volatiles.revisionone);
		q.boosts.spa = 1;
		revise(p, 4);
		hit(p, q, 'icebeam');
		assert.equal(q.boosts.spa, 0);
		assert(p.volatiles.frostguard);
		assert.equal(p.side.sideConditions.auroraveil.duration, 4);
		hit(q, p, 'tackle');
		assert(!p.volatiles.frostguard);
	});
	it('records on Mega Sableye and spends Greed Gospel to clear boosts', () => {
		const [p, q] = start([mon('Sableye-Mega', 'Tome of Avarice')]);
		hit(q, p, 'watergun');
		assert(p.volatiles.revisionone);
		assert(!p.volatiles.forbiddenknowledgecharge);
		battle.turn++;
		revise(p, 3);
		q.boosts.def = 2;
		q.boosts.atk = -1;
		hit(p, q, 'powergem');
		assert.equal(q.boosts.def, 0);
		assert.equal(p.boosts.def, 2);
		assert.equal(q.boosts.atk, -1);
	});
	it('reads the warned attack to help the family', () => {
		const [p, q, b] = start([mon('Slowking-Galar', "Witch's Counsel"), bear], [mon('Mew', 'No Ability', ['tackle'])]);
		hit(q, p, 'tackle');
		assert(p.volatiles.revisiontwo);
		assert.equal(b.hp, 1200);
	});
	for (const id of ['Marowak', 'Marowak-Alola']) {
		it(id + ' keeps its copy across switching, with type, flags, adaptive STAB and original PP', () => {
			const [p, q] = start([mon(id, 'Unconditional Love', ['mimic']), mew], [mon('Mew', 'No Ability', ['icepunch', 'splash'])]);
			battle.makeChoices('move mimic', 'move icepunch');
			assert.equal(p.m.loveCopy, 'icepunch');
			battle.makeChoices('switch 2', 'move splash');
			battle.makeChoices('switch 2', 'move splash');
			assert.equal(p.getMoves()[0].move, 'Ice Punch');
			p.boosts.spa = 6;
			const pp = p.moveSlots[0].pp;
			battle.makeChoices('move mimic', 'move splash');
			const move = p.lastMoveUsed;
			assert.equal(move.name, 'Ice Punch');
			assert.equal(move.type, 'Ice');
			assert(move.forceSTAB && move.flags.punch);
			assert.equal(move.category, 'Special');
			assert.equal(p.moveSlots[0].pp, pp - 1);
			hit(q, p, 'watergun', { flags: { megasignature: 1 } });
			assert.equal(p.m.loveCopy, 'icepunch');
		});
	}
	it('counts distinct targets and activates Full Bond only once', () => {
		const [p, q] = start([mon('Marowak', 'Unconditional Love'), mew], undefined, true);
		hit(p, q, 'swift');
		assert.equal(p.m.boundHits, 2);
		hit(p, q, 'doublekick');
		assert.equal(p.m.boundHits, 3);
		assert.equal(p.hp, 1400);
		assert.equal(p.volatiles.fullbond.duration, 3);
		assert.deepEqual(hit(p, q, 'mimic').drain, [1, 4]);
		p.removeVolatile('fullbond');
		hit(p, q, 'swift');
		assert(!p.volatiles.fullbond);
	});
	it('uses Sp. Def for base Ledian only and counts punches once per move', () => {
		const [p, q] = start([mon('Ledian', 'Star Platinum')]);
		const m = hit(p, q, 'cometpunch');
		assert.equal(m.overrideOffensiveStat, 'spd');
		assert.equal(m.hit, 3);
		assert.equal(m.basePower, 30);
		assert.equal(m.type, 'Bug');
		assert.equal(battle.field.pseudoWeather.sharedclock.count, 1);
		assert(p.volatiles.clockone);
		hit(p, q, 'machpunch');
		hit(p, q, 'machpunch');
		assert(p.volatiles.clockready);
		assert.equal(battle.runEvent('ModifyPriority', p, q, Dex.getActiveMove('icepunch'), 0), 0);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(battle.runEvent('ModifyPriority', p, q, Dex.getActiveMove('icepunch'), 0), 2);
		assert.equal(battle.runEvent('ModifyPriority', p, q, Dex.getActiveMove('tackle'), 0), 0);
	});
	it('shares time between opponents, applies the payoff to both and resets at turn end', () => {
		const [p, q] = start([mon('Ledian', 'Star Platinum', ['cometpunch'])],
			[mon('Dusknoir', 'The World', ['megapunch'])]);
		p.hp = p.maxhp = p.baseMaxhp = 6000;
		const openingDefense = p.boosts.def; // Pressure can lower Defense on entry.
		battle.makeChoices('move cometpunch', 'move megapunch');
		assert(p.volatiles.clocktwo && q.volatiles.clocktwo);
		assert.equal(q.lastMoveUsed.basePower, 100);
		assert.equal(q.lastMoveUsed.type, 'Ghost');
		assert.equal(p.boosts.def, openingDefense);
		battle.makeChoices('move cometpunch', 'move megapunch');
		assert(p.volatiles.clockready && q.volatiles.clockready);
		assert.equal(q.lastMoveUsed.basePower, 100);
		battle.makeChoices('move cometpunch', 'move megapunch');
		for (const user of [p, q]) {
			assert.equal(user.lastMoveUsed.priority, 2);
			assert(user.lastMoveUsed.ignorePositiveDefensive);
			assert(!user.volatiles.clockready && !user.volatiles.clockstopped);
		}
		assert.equal(q.lastMoveUsed.basePower, 130);
		assert.equal(p.boosts.def, openingDefense - 1);
		assert(!battle.field.pseudoWeather.sharedclock);
		assert.equal(battle.log.filter(line => line.includes('Time has stopped!')).length, 1);
	});
	it('shares time in doubles without charging from allies or counting each spread target', () => {
		const [p, q, ally] = start([mon('Dusknoir', 'The World', ['megapunch', 'rockslide', 'splash']),
			mon('Ledian', 'Star Platinum', ['cometpunch', 'splash'])], [mew, mew], true);
		hit(p, ally, 'megapunch');
		q.hp = q.maxhp = q.baseMaxhp = 6000;
		assert.equal(p.hp, 1000);
		assert(!battle.field.pseudoWeather.sharedclock);
		hit(p, q, 'rockslide');
		assert.equal(p.hp, 1000);
		assert(p.volatiles.clockone && ally.volatiles.clockone);
		const before = q.hp;
		hit(p, q, 'megapunch');
		assert.equal(p.hp, 1000 + Math.floor((before - q.hp) / 8));
		hit(ally, q, 'cometpunch');
		assert(p.volatiles.clockready && ally.volatiles.clockready);
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		battle.makeChoices('move megapunch 1, move cometpunch 2', 'move splash, move splash');
		assert.equal(p.lastMoveUsed.basePower, 130);
		assert.equal(ally.lastMoveUsed.priority, 2);
		assert(!battle.field.pseudoWeather.sharedclock);
	});
	it('banks time on switching and keeps the payoff through a status turn', () => {
		const [p, q, ally] = start([mon('Ledian', 'Star Platinum'), mon('Dusknoir', 'The World', ['splash', 'megapunch'])]);
		hit(p, q, 'cometpunch');
		hit(p, q, 'icepunch');
		battle.makeChoices('switch 2', 'move splash');
		assert(ally.volatiles.clocktwo);
		ally.boosts.spa = 3;
		q.hp = q.maxhp = q.baseMaxhp = 6000;
		hit(ally, q, 'shadowball');
		assert(ally.volatiles.clockready);
		battle.makeChoices('move splash', 'move splash');
		assert(ally.volatiles.clockready);
		battle.makeChoices('move megapunch', 'move splash');
		assert.equal(ally.lastMoveUsed.category, 'Special');
		assert.equal(ally.lastMoveUsed.basePower, 130);
		assert(!battle.field.pseudoWeather.sharedclock);
	});
	function readyClock(p) {
		battle.field.addPseudoWeather('sharedclock', p);
		Object.assign(battle.field.pseudoWeather.sharedclock, { count: 3, readyTurn: battle.turn });
	}
	for (const blocker of ['Armor Tail', 'Dazzling', 'Queenly Majesty', 'Heavenly Restriction',
		'Psychic Terrain', 'Psychic Aura', 'Quick Guard']) {
		it('ignores ' + blocker + ' only during Stopped Time', () => {
			const [p, q] = start([mon('Ledian', 'Star Platinum')], [mon('Mew',
				blocker.startsWith('Psychic') || blocker === 'Quick Guard' ? 'No Ability' : blocker)]);
			if (blocker === 'Psychic Terrain') battle.field.setTerrain('psychicterrain', p);
			if (blocker === 'Psychic Aura') {
				battle.field.startTerrain('rockyterrain');
				q.setAbility('voidvoice');
				battle.field.setAura('psychicterrain', 5, p, Dex.moves.get('psychicterrain'));
			}
			if (blocker === 'Quick Guard') q.side.addSideCondition('quickguard', q);
			hit(p, q, 'machpunch');
			assert.equal(q.hp, 1000, battle.log.join('\n'));
			readyClock(p);
			hit(p, q, 'machpunch');
			assert(q.hp < 1000, battle.log.join('\n'));
		});
	}
	for (const shield of ['protect', 'kingsshield', 'maxguard']) {
		it('halves each protected punch through ' + shield, () => {
			const [p, q] = start([mon('Ledian', 'Star Platinum')]);
			q.hp = q.maxhp = q.baseMaxhp = 9000;
			battle.randomChance = () => false;
			readyClock(p);
			hit(p, q, 'cometpunch');
			const power = 9000 - q.hp;
			q.addVolatile(shield, q);
			const before = q.hp;
			hit(p, q, 'cometpunch');
			assert.equal(before - q.hp, Math.floor(power / 6) * 3, battle.log.join('\n'));
			assert.equal(p.boosts.atk, 0);
		});
	}
	it('pierces protection per target for ranged attacks, even beside Armor Tail', () => {
		const [p, q] = start([mon('Dusknoir', 'The World'), mew], [mew, mon('Mew', 'Armor Tail')], true);
		const other = battle.p2.active[1];
		readyClock(p);
		q.addVolatile('protect', q);
		hit(p, q, 'swift', { priority: 2 });
		assert(other.hp < 1000);
		assert.equal(1000 - q.hp, Math.floor((1000 - other.hp) / 2), battle.log.join('\n'));
	});
	for (const redirect of ['followme', 'ragepowder', 'lightningrod', 'stormdrain']) {
		it('tracks the chosen foe through ' + redirect, () => {
			const ability = ['lightningrod', 'stormdrain'].includes(redirect);
			const [p, q] = start([mon('Dusknoir', 'The World'), mew],
				[mew, mon('Mew', ability ? redirect : 'No Ability')], true);
			const other = battle.p2.active[1];
			if (!ability) other.addVolatile(redirect, other);
			readyClock(p);
			hit(p, q, redirect === 'stormdrain' ? 'watergun' : 'thunderbolt');
			assert(q.hp < 1000, battle.log.join('\n'));
			assert.equal(other.hp, 1000);
		});
	}
	it('tracks the original target if opponents swap positions before execution', () => {
		const [p, q] = start([mon('Dusknoir', 'The World', ['megapunch']), mew],
			[mew, mew], true);
		const other = battle.p2.active[1];
		readyClock(p);
		battle.onEvent('BeforeTurn', battle.format, () => { battle.swapPosition(q, 1); });
		battle.makeChoices('move megapunch 1, move splash', 'move splash, move splash');
		assert.equal(q.position, 1);
		assert(q.hp < 1000, battle.log.join('\n'));
		assert.equal(other.hp, 1000);
	});
	it('leaves Leavanny with one Sunweaver passive granting Swarm and Chlorophyll', () => {
		const [p, q] = start([mon('Leavanny', 'Triage')]);
		assert.deepEqual(p.species.passives, ['sunweaver']);
		const speed = p.getStat('spe');
		battle.field.setWeather('sunnyday', p);
		assert.equal(p.getStat('spe'), speed * 2);
		p.hp = 1;
		assert.equal(battle.runEvent('ModifyAtk', p, q, Dex.getActiveMove('xscissor'), 100), 150);
	});
	it('arms Spinda on an opposing drop', () => {
		const [p, q] = start([mon('Spinda', 'Drunken Master')]);
		battle.boost({ atk: -1 }, p, q, Dex.moves.get('growl'));
		assert.equal(hit(p, q, 'dizzypunch').category, 'Special');
		assert(q.volatiles.confusion);
	});
	it('curses contact, drains once per turn for three turns and doubles Hex once', () => {
		const [p, q] = start([mon('Cofagrigus', "King's Curse")]);
		hit(q, p, 'bite');
		assert(q.volatiles.kingsmark);
		assert.equal(q.ability, 'mummy');
		const hp = p.hp;
		const hex = Dex.getActiveMove('hex');
		assert.equal(hex.basePowerCallback.call(battle, p, q, hex), 130);
		for (let n = 0; n < 4; n++) battle.makeChoices('move splash', 'move splash');
		assert.equal(p.hp, hp + 300);
	});
	it('heals Cherrim and leaves its slot a gift', () => {
		const [p, q, replacement] = start([mon('Cherrim', 'Last Spring'), mew]);
		hit(p, q, 'absorb', { drain: undefined });
		assert.equal(p.hp, 1200);
		p.faint(q, Dex.moves.get('tackle'));
		battle.faintMessages();
		assert.equal(battle.field.terrain, 'grassyterrain');
		assert.equal(battle.field.terrainState.duration, 5);
		battle.actions.switchIn(replacement, 0);
		battle.actions.runSwitch(replacement);
		assert(replacement.hp >= 1400);
	});
	it('restores one Berry per entry and shares with adjacent ally', () => {
		const [p, q, ally] = start([{ ...mon('Dedenne', 'Volt Absorb'), item: 'Oran Berry' }, mew], undefined, true);
		p.hp = 100;
		p.eatItem();
		battle.runEvent('Update', p);
		assert.equal(ally.hp, 1200);
		assert.equal(p.item, 'oranberry');
		p.hp = 100;
		p.eatItem();
		battle.runEvent('Update', p);
		assert(!p.item);
	});
	it('keeps Unconditional Love off Bisharp and Kecleon and gives Espeon the library', () => {
		assert.deepEqual(Dex.species.get('Bisharp').abilities, { 0: 'Battle Armor', 1: 'Sharpness', H: 'Heavenly Restriction' });
		assert.deepEqual(Dex.species.get('Kecleon').abilities, {
			0: 'Shed and Seek', 1: 'Adaptive Cycle', H: 'Protean',
		});
		const [p, q] = start([mon('Espeon', 'Empty Library')]);
		hit(q, p, 'shadowball');
		assert.equal(p.hp, 1400);
		assert(p.volatiles.revisiontwo);
		assert(p.getPassives().includes('magicbounce'));
	});
	it('borrows the original attacker’s traits for Mimic only, without replacing its own', () => {
		const [p, q] = start([mon('Marowak', 'Unconditional Love', ['mimic'])], [mon('Ledian', 'Tough Claws')]);
		hit(q, p, 'icepunch');
		q.setAbility('pressure');
		const run = battle.runEvent;
		let power;
		battle.runEvent = function (event, user, target, move, ...rest) {
			const result = run.call(this, event, user, target, move, ...rest);
			if (event === 'BasePower' && user === p && move.loveCopy) {
				assert(p.hasAbility('toughclaws') && p.hasAbility('unconditionallove'));
				assert(p.hasAbilityOrPassive('ironfist') && p.hasAbilityOrPassive('bonewarrior'));
				assert(move.infiltrates);
				power = result;
			}
			return result;
		};
		battle.actions.runMove('mimic', p, 1);
		assert.equal(power, Math.round(Dex.moves.get('icepunch').basePower * 1.4 * 1.3));
		assert(!p.hasAbility('toughclaws') && !p.hasAbilityOrPassive('ironfist'));
		assert(!p.passiveStates.ironfist);
		assert.deepEqual(p.getPassives(), ['bonewarrior']);
		assert.equal(p.ability, 'unconditionallove');
	});
	it('updates the traits on a repeated move and clears them on Protect or a miss', () => {
		const [p, q] = start([mon('Marowak-Alola', 'Unconditional Love')], [mon('Ledian', 'Tough Claws')]);
		hit(q, p, 'rockthrow');
		q.setAbility('technician');
		hit(q, p, 'rockthrow');
		assert.equal(p.m.loveAbility, 'technician');
		q.addVolatile('protect', q);
		hit(p, q, 'mimic');
		assert.equal(q.hp, 1000);
		assert(!p.borrowedTraits && !p.hasAbility('technician'));
		q.removeVolatile('protect');
		battle.randomChance = () => false;
		hit(p, q, 'mimic');
		assert.equal(q.hp, 1000);
		assert(!p.borrowedTraits && !p.hasAbilityOrPassive('ironfist'));
	});
});
