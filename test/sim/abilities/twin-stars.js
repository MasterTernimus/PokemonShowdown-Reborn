'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
const { StarSignatures, prideRoute } = require('../../../dist/data/pride-signatures');
const { AbilityComponents } = require('../../../dist/data/ability-components');

describe('Twin Stars and Fallen Smile', () => {
	let battle;
	const mon = (species, ability, moves = ['splash']) => ({ species, ability, moves });
	const mew = mon('Mew', 'No Ability');
	const cat = mon('Delcatty', 'Perfect Idol', ['alluringvoice', 'hypervoice', 'splash']);
	const director = mon('Persian', 'Final Cut', ['darkpulse', 'splash']);
	function start(team, doubles = false) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [team, [mew, mew, mew]]);
		for (const p of battle.sides.flatMap(s => s.pokemon)) {
			p.hp = 1000;
			p.maxhp = p.baseMaxhp = 1600;
		}
		battle.randomizer = n => n;
		return [battle.p1.active[0], battle.p2.active[0], battle.p1.pokemon[1]];
	}
	function hit(user, foe, id) {
		battle.actions.useMove(Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }), user, { target: foe });
		battle.clearActiveMove();
		return user.lastMoveUsed;
	}
	afterEach(() => { battle?.destroy(); battle = null; });

	for (const [species, ability] of [['Indeedee', 'Blackened Resolve'], ['Indeedee-F', "Idol's Legacy"]]) {
		it(species + ' retains passive Friend Guard alongside its Star', () => {
			const [p, foe, ally] = start([mon(species, ability), mew], true);
			const move = Dex.getActiveMove('watergun');
			assert.equal(battle.runEvent('ModifyDamage', foe, ally, move, 100), 75);
			assert.equal(battle.runEvent('ModifyDamage', foe, p, move, 100), 100);
		});
	}
	for (const [ability, psychic, pivot] of [
		['Shadow Retainer', 'Psychic', 'Shadow Passage'],
		['Blackened Resolve', 'Dead Reckoning', 'U-turn'],
	]) {
		it('Zoroark only upgrades its ' + ability + ' signature', () => {
			const [p] = start([mon('Zoroark', ability, ['psychic', 'uturn']), mew]);
			assert.deepEqual(p.getMoves().map(move => move.move), [psychic, pivot]);
		});
	}

	for (const [species, route] of Object.entries(StarSignatures)) {
		if (species === 'mightyenagrim') {
			it('preserves the disabled Grim cosmetic and its base signature mapping', () => {
				const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
				assert.deepEqual(validator.validateTeam([mon(species, 'Final Cut', ['darkpulse'])]), ['Mightyena-Grim is disabled.']);
				assert.equal(prideRoute({ species: Dex.species.get(species), hasAbilityOrPassive: a => a === 'finalcut' }, 'darkpulse').name, 'Curtain Fall');
			});
			continue;
		}
		it(species + ' converts only its selected signature and spends one PP', () => {
			const ability = species.startsWith('oricorio') ? 'Dance of Dawn' : Dex.abilities.get(route.ability).name;
			const set = mon(species, ability, [route.base]);
			const problems = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities').validateTeam([set]);
			assert.equal(problems, null);
			const [p] = start([set]);
			const pp = p.moveSlots[0].pp;
			assert.equal(p.getMoves()[0].move, route.name);
			battle.actions.runMove(route.base, p, 1);
			assert.equal(p.moveSlots[0].pp, pp - 1);
			assert.equal(p.lastMoveUsed.name, route.name);
			assert.equal(p.lastMoveUsed.basePower, route.ability === 'idolslegacy' ? 85 : 90);
			assert(p.lastMoveUsed.flags.adaptivecategory);
			if (route.ability === 'perfectidol') assert(p.lastMoveUsed.forceSTAB);
		});
	}
	const ruby = mon('Primarina', "Idol's Legacy", ['dazzlinggleam', 'splash']);
	const aqua = mon('Slowking', 'Blackened Resolve', ['psychic', 'splash']);
	it('passes White Star to a replacement in singles, then generates Black only through Final Cut', () => {
		const [p, q, bench] = start([cat, director]);
		p.setBoost({ atk: -1, spa: -1, def: 2 });
		hit(p, q, 'alluringvoice');
		assert.deepEqual([p.boosts.atk, p.boosts.spa, p.boosts.def], [0, 0, 2]);
		const side = p.side.sideConditions;
		assert.equal(side.whitestar.duration, 3);
		hit(q, p, 'quickattack');
		assert.equal(p.hp, 1000);
		assert(side.whitestar);
		battle.actions.switchIn(bench, 0);
		assert.equal(battle.runEvent('ModifyDamage', q, bench, Dex.getActiveMove('watergun'), 100), 75);
		hit(q, bench, 'watergun');
		assert(bench.hp > 1000 && bench.hp < 1200);
		assert(!side.whitestar && side.blackstar);
		q.setBoost({ def: 1, spd: 3, spe: -1 });
		assert.equal(battle.runEvent('BasePower', bench, q, Dex.getActiveMove('darkpulse'), 100), 125);
		const before = bench.hp;
		const move = hit(bench, q, 'darkpulse');
		assert(move.infiltrates);
		assert.equal(bench.hp, before);
		assert(!side.whitestar && !side.blackstar);
		assert.deepEqual([q.boosts.def, q.boosts.spd, q.boosts.spe], [1, 0, -1]);
		hit(q, bench, 'watergun');
		assert(!side.blackstar);
	});
	it('doubles handoff rewards the spender once for the entire move, including multihits', () => {
		const [p, q, ally] = start([cat, director], true);
		const side = p.side.sideConditions;
		hit(p, q, 'hypervoice');
		assert.equal(side.whitestar.source, p);
		hit(q, ally, 'doublekick');
		assert(!side.whitestar && side.blackstar);
		assert(ally.hp > 1000 && ally.hp < 1200);
		hit(p, q, 'hypervoice');
		assert.equal(p.hp, 1200);
		assert(!side.whitestar && !side.blackstar);
		assert(battle.log.some(line => line.includes('|-sidestart|p1:') && line.includes('|White Star|[turns] 3|[of]')));
		assert(battle.log.some(line => line.includes('|-sideend|p1:') && line.includes('|Black Star|')));
	});
	it('covers the spread hit on both family members and heals just the partner', () => {
		const [p, q, ally] = start([cat, ruby], true);
		hit(p, q, 'hypervoice');
		const move = Dex.getActiveMove('icywind');
		for (const target of [p, ally]) assert.equal(battle.runEvent('ModifyDamage', q, target, move, 100), 75);
		hit(q, p, 'icywind');
		assert(p.hp < 1000 && ally.hp > 1000);
		assert(!p.side.sideConditions.whitestar && !p.side.sideConditions.blackstar);
	});
	it('ignores ally hits, outsiders, status moves, misses and Protect', () => {
		const [p, q, ally] = start([director, mew], true);
		const side = p.side.sideConditions;
		hit(ally, p, 'watergun');
		assert(!side.blackstar);
		battle.boost({ def: -1 }, q);
		assert(!side.blackstar);
		battle.boost({ def: 1 }, q);
		assert(side.blackstar);
		hit(ally, q, 'watergun');
		hit(p, q, 'splash');
		battle.actions.useMove(Object.assign(Dex.getActiveMove('tackle'), { accuracy: 0 }), p, { target: q });
		battle.clearActiveMove();
		assert(side.blackstar);
		q.addVolatile('protect');
		hit(p, q, 'darkpulse');
		assert(side.blackstar);
		q.removeVolatile('protect');
		hit(p, q, 'doublekick');
		assert(!side.blackstar);
		battle.boost({ atk: 1 }, q);
		assert(!side.blackstar);
	});
	it('does not refresh an existing star and expires it after three turns', () => {
		const [p, q, ally] = start([cat, cat], true);
		hit(p, q, 'hypervoice');
		battle.makeChoices('move 3, move 3', 'move 1, move 1');
		hit(ally, q, 'hypervoice');
		assert.equal(p.side.sideConditions.whitestar.duration, 2);
		assert.equal(p.side.sideConditions.whitestar.source, p);
		for (let i = 0; i < 2; i++) battle.makeChoices('move 3, move 3', 'move 1, move 1');
		assert(!p.side.sideConditions.whitestar);
	});
	it('Rising Star rewards a spread KO once and creates White on super-effective damage', () => {
		const [p] = start([ruby, mew], true);
		for (const foe of p.foes()) {
			foe.setType('Dark');
			foe.hp = 1;
		}
		hit(p, p.foes()[0], 'dazzlinggleam');
		assert(p.side.sideConditions.whitestar);
		assert.equal(p.hp, 1200);
		assert(battle.p2.active.every(foe => !foe.hp));
	});
	it('Dead Reckoning lowers only the higher offense, Blackened Resolve requires a real switch', () => {
		const [p, q, ally] = start([aqua, mew]);
		hit(q, p, 'watergun');
		assert(!p.side.sideConditions.blackstar);
		battle.actions.switchIn(ally, 0);
		battle.actions.switchIn(p, 0);
		hit(q, p, 'watergun');
		assert(p.side.sideConditions.blackstar);
		q.setBoost({ spa: 2 });
		hit(p, q, 'psychic');
		assert.equal(q.boosts.spa, 1);
		assert.equal(q.boosts.atk, 0);
		assert(!p.side.sideConditions.blackstar);
	});
	for (const [set, id] of [[ruby, 'whitestar'], [aqua, 'blackstar']]) {
		for (const doubles of [false, true]) it(set.ability + ' inherits on a KO in ' + (doubles ? 'doubles' : 'singles'), () => {
			const [p, q] = start(doubles ? [mew, mew, set] : [mew, set], doubles);
			p.hp = 1;
			battle.makeChoices(doubles ? 'move 1, move 1' : 'move 1', doubles ? 'move 1, move 1' : 'move 1');
			p.faint(q);
			battle.faintMessages();
			const replacement = p.side.pokemon[doubles ? 2 : 1];
			battle.actions.switchIn(replacement, 0);
			battle.actions.runSwitch(replacement);
			assert.equal(p.side.sideConditions[id]?.source, replacement);
		});
	}
	it('uses the correct signature for Delcatty and ordinary moves without star abilities', () => {
		const [p] = start([mon('Delcatty', 'False Memories', ['alluringvoice', 'healpulse'])]);
		assert.deepEqual(p.getMoves().map(m => m.move), ['Alluring Voice', 'Mercy’s Debt']);
		p.setAbility('perfectidol');
		assert.deepEqual(p.getMoves().map(m => m.move), ['Starlit Lie', 'Heal Pulse']);
	});
	it('Gilded Grace includes Technician and still protects one self drop', () => {
		const [p, q] = start([mon('Persian', 'Gilded Grace')]);
		const power = id => battle.runEvent('BasePower', p, q, Dex.getActiveMove(id), Dex.moves.get(id).basePower);
		assert.equal(power('watergun'), 60);
		assert.equal(power('darkpulse'), 80);
		battle.field.startTerrain('factoryterrain');
		assert.equal(power('darkpulse'), 120);
		hit(p, q, 'overheat');
		assert.equal(p.boosts.spa, 0);
		hit(p, q, 'overheat');
		assert.equal(p.boosts.spa, -2);
	});
	const roles = {
		worldinashes: 'ember', bloodstainedsmile: 'slash', witchbeasttamer: 'darkpulse',
		merchantofdeath: 'tackle', falsememories: 'watergun', predestinedend: 'psychic',
	};
	function family(ability) {
		return Object.keys(roles).find(role => role === ability || AbilityComponents[ability]?.includes(role));
	}
	const members = Dex.species.all().flatMap(s => Object.values(s.abilities).map(a => [s.name, a, family(Dex.abilities.get(a).id)]))
		.filter(row => row[2]);
	it('checks the direct and composite family roster', () => {
		assert.equal(members.length, 46);
		assert.equal(new Set(members.map(row => row[2])).size, 6);
	});
	for (const [species, ability, role] of members) {
		it(species + ' gains its role bonus with a different role, even from the bench', () => {
			const other = role === 'merchantofdeath' ? cat : director;
			const [p, q, ally] = start([mon(species, ability), other]);
			const power = () => battle.runEvent('BasePower', p, q, Dex.getActiveMove(roles[role]), 1000);
			const base = power();
			ally.ability = role === 'merchantofdeath' ? 'falsememories' : 'merchantofdeath';
			assert(Math.abs(power() - base * 1.1) <= 1, [species, ability, base, power()].join(' '));
			ally.hp = 0;
			assert(Math.abs(power() - base * 1.15) <= 1, species);
		});
	}
});
