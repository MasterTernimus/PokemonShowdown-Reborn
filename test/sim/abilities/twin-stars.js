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

	for (const [species, route] of Object.entries(StarSignatures)) {
		if (species === 'mightyenagrim') {
			it('preserves the disabled Grim cosmetic and its base signature mapping', () => {
				const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
				assert.deepEqual(validator.validateTeam([mon(species, 'Final Cut', ['darkpulse'])]), ['Mightyena-Grim is disabled.']);
				assert.equal(prideRoute({ species: Dex.species.get(species), hasAbility: a => a === 'finalcut' }, 'darkpulse').name, 'Curtain Fall');
			});
			continue;
		}
		it(species + ' converts only its selected signature and spends one PP', () => {
			const set = mon(species, Dex.abilities.get(route.ability).name, [route.base]);
			const problems = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities').validateTeam([set]);
			assert.equal(problems, null);
			const [p] = start([set]);
			const pp = p.moveSlots[0].pp;
			assert.equal(p.getMoves()[0].move, route.name);
			battle.actions.runMove(route.base, p, 1);
			assert.equal(p.moveSlots[0].pp, pp - 1);
			assert.equal(p.lastMoveUsed.name, route.name);
			assert.equal(p.lastMoveUsed.basePower, 90);
			assert(p.lastMoveUsed.flags[route.ability === 'finalcut' ? 'pulse' : route.ability === 'coldread' ? 'adaptivecategory' : 'sound']);
			if (['perfectidol', 'chasingstars'].includes(route.ability)) assert(p.lastMoveUsed.forceSTAB);
		});
	}
	it('Liepard converts a spent White Star into a Black Star and cashes it in with Curtain Fall', () => {
		const [p, q, ally] = start([cat, mon('Liepard', 'Final Cut', ['darkpulse'])], true);
		hit(p, q, 'alluringvoice');
		hit(q, p, 'watergun');
		assert(q.volatiles.blackstar);
		q.setBoost({ def: 2, spd: 1 });
		assert.equal(hit(ally, q, 'darkpulse').name, 'Curtain Fall');
		assert.equal(q.boosts.def, 0);
		assert.equal(q.boosts.spd, 1);
		assert(!q.volatiles.blackstar);
	});
	it('clears negative stages, repels priority and converts the first spent White Star in singles', () => {
		const [p, q, bench] = start([cat, director]);
		p.setBoost({ atk: -1, spa: -1, def: 2 });
		hit(p, q, 'alluringvoice');
		assert.deepEqual([p.boosts.atk, p.boosts.spa, p.boosts.def], [0, 0, 2]);
		assert.equal(q.volatiles.whitestar.duration, 3);
		hit(q, p, 'shadowsneak');
		assert.equal(p.hp, 1000);
		assert(q.volatiles.whitestar);
		p.setStatus('brn');
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('watergun'), 100), 65);
		hit(q, p, 'watergun');
		assert.equal(p.status, '');
		assert(p.hp > 1000 && p.hp < 1200);
		assert(!q.volatiles.whitestar);
		assert(q.volatiles.blackstar);
		hit(p, q, 'alluringvoice');
		assert(!q.volatiles.whitestar);
		battle.actions.switchIn(bench, 0);
		const hp = p.hp;
		q.setBoost({ def: 1, spd: 3, spe: -1 });
		assert.equal(battle.runEvent('BasePower', bench, q, Dex.getActiveMove('darkpulse'), 100), 135);
		const move = hit(bench, q, 'darkpulse');
		assert(move.infiltrates);
		assert.equal(bench.hp, 1200);
		assert.equal(p.hp, hp + 200);
		assert(!q.volatiles.blackstar);
		assert.deepEqual([q.boosts.def, q.boosts.spd, q.boosts.spe], [1, 0, -1]);
	});
	it('marks direct attackers independently, without requiring an Idol or a stat boost', () => {
		const [p, q, ally] = start([director, mew], true);
		hit(ally, p, 'watergun');
		assert(!ally.volatiles.blackstar);
		hit(q, p, 'splash');
		assert(!q.volatiles.blackstar);
		hit(q, p, 'watergun');
		assert(q.volatiles.blackstar);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 135);
		const hp = p.hp;
		hit(p, q, 'tackle');
		assert.equal(p.hp, hp + 200);
		assert(!q.volatiles.whitestar && !q.volatiles.blackstar);
		hit(q, p, 'watergun');
		assert(!q.volatiles.blackstar);
		hit(battle.p2.active[1], p, 'watergun');
		assert(battle.p2.active[1].volatiles.blackstar);
	});
	it('returns one White Star with an Idol on the bench and cannot loop indefinitely', () => {
		const [p, q, bench] = start([director, cat]);
		hit(q, p, 'watergun');
		hit(p, q, 'darkpulse');
		assert.equal(q.volatiles.whitestar.source, bench);
		assert.equal(bench.hp, 1200);
		hit(q, p, 'watergun');
		assert(!q.volatiles.whitestar && q.volatiles.blackstar);
		hit(p, q, 'tackle');
		assert(!q.volatiles.whitestar && !q.volatiles.blackstar);
		hit(q, p, 'watergun');
		assert(!q.volatiles.blackstar);
		battle.actions.switchIn(bench, 0);
		battle.actions.switchIn(p, 0);
		hit(q, p, 'watergun');
		hit(p, q, 'tackle');
		assert(q.volatiles.whitestar);
	});
	it('only guards one spread target without a second active star', () => {
		const [p, q, ally] = start([cat, mew], true);
		hit(p, q, 'alluringvoice');
		const move = Dex.getActiveMove('icywind');
		assert.equal(battle.runEvent('ModifyDamage', q, p, move, 100), 65);
		assert.equal(battle.runEvent('ModifyDamage', q, ally, move, 100), 100);
		hit(q, p, 'icywind');
		assert(p.hp > 1000 && ally.hp < 1000);
	});
	it('spends only one Black Star across a multi-hit attack and never marks through Protect', () => {
		const [p, q, bench] = start([director, cat]);
		p.addVolatile('protect');
		hit(q, p, 'watergun');
		assert(!q.volatiles.blackstar);
		p.removeVolatile('protect');
		hit(q, p, 'watergun');
		const hp = p.hp;
		hit(p, q, 'doublekick');
		assert.equal(p.hp, hp + 200);
		assert.equal(bench.hp, 1200);
		assert(!q.volatiles.blackstar && q.volatiles.whitestar);
	});
	it('protects both active partners from a spread hit and returns one star to the same foe', () => {
		const [p, q, ally] = start([cat, director], true);
		hit(p, q, 'hypervoice');
		assert(q.volatiles.whitestar.shared);
		hit(q, p, 'icywind');
		assert(p.hp > 1000 && ally.hp > 1000);
		assert(q.volatiles.blackstar);
		hit(ally, q, 'darkpulse');
		assert(q.volatiles.whitestar.shared);
		hit(q, p, 'icywind');
		assert(q.volatiles.blackstar);
		hit(ally, q, 'darkpulse');
		assert(!q.volatiles.whitestar && !q.volatiles.blackstar);
	});
	it('marks a stat gain once per foe, then resets on a genuine switch', () => {
		const [p, q, bench] = start([director, mew]);
		battle.boost({ def: -1 }, q);
		assert(!q.volatiles.blackstar);
		battle.boost({ spd: 2 }, q);
		assert(q.volatiles.blackstar);
		q.addVolatile('protect');
		hit(p, q, 'darkpulse');
		assert(q.volatiles.blackstar);
		q.removeVolatile('protect');
		hit(p, q, 'darkpulse');
		assert(!q.volatiles.blackstar);
		battle.boost({ def: 2 }, q);
		assert(!q.volatiles.blackstar);
		battle.actions.switchIn(bench, 0);
		battle.actions.switchIn(p, 0);
		battle.boost({ spe: 1 }, q);
		assert(q.volatiles.blackstar);
	});
	it('marks an ally KO with Final Cut on the bench and keeps the mark for the replacement', () => {
		const [p, q, bench] = start([cat, director]);
		p.hp = 1;
		hit(q, p, 'watergun');
		battle.faintMessages();
		assert(q.volatiles.blackstar);
		battle.actions.switchIn(bench, 0);
		hit(bench, q, 'darkpulse');
		assert.equal(bench.hp, 1200);
		assert.equal(p.hp, 0);
		battle.boost({ def: 1 }, q);
		assert(!q.volatiles.blackstar);
	});
	it('lets both marks expire after three turns without spending them on status moves', () => {
		const [p, q] = start([cat, director], true);
		battle.boost({ atk: 1 }, q);
		hit(p, q, 'hypervoice');
		for (let i = 0; i < 3; i++) {
			assert(q.volatiles.blackstar && q.volatiles.whitestar);
			battle.makeChoices('move splash, move splash', 'move splash, move splash');
		}
		assert(!q.volatiles.blackstar && !q.volatiles.whitestar);
	});
	it('uses the correct signature for Delcatty and ordinary moves without star abilities', () => {
		const [p] = start([mon('Delcatty', 'False Memories', ['alluringvoice', 'healpulse'])]);
		assert.deepEqual(p.getMoves().map(m => m.move), ['Alluring Voice', 'Mercy’s Debt']);
		p.setAbility('perfectidol');
		assert.deepEqual(p.getMoves().map(m => m.move), ['Starlit Lie', 'Heal Pulse']);
	});
	it('protects both teammates from one spread attack after Final Cut faints', () => {
		const [p, q, ally] = start([cat, director, mew], true);
		ally.faint();
		battle.faintMessages();
		const extra = battle.p1.pokemon[2];
		battle.actions.switchIn(extra, 1);
		hit(p, q, 'alluringvoice');
		assert(q.volatiles.whitestar.shared);
		hit(q, p, 'icywind');
		assert(p.hp > 1000 && extra.hp > 1000);
		assert(!q.volatiles.whitestar);
	});
	it('Swanna uses Hydration and marks one spread foe only, with no mark on switching out', () => {
		const [p, q] = start([mon('Swanna', 'Perfect Idol'), mew], true);
		assert(p.hasAbilityOrPassive('hydration'));
		p.setStatus('brn');
		battle.field.setWeather('raindance', p);
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert.equal(p.status, '');
		hit(p, q, 'hypervoice');
		const marked = p.foes().filter(f => f.volatiles.whitestar);
		assert.equal(marked.length, 1);
		battle.actions.switchIn(battle.p2.pokemon[2], marked[0].position);
		assert(!marked[0].volatiles.whitestar);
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
	const singer = mon('Meowstic-F', 'Chasing Stars', ['alluringvoice', 'hypervoice', 'splash']);
	const reader = mon('Zoroark', 'Cold Read', ['psychic', 'splash']);
	it('moves Friend Guard to both Indeedee passives and gives only Kanto Muk Mutable Flesh', () => {
		for (const id of ['indeedee', 'indeedeef']) {
			const species = Dex.species.get(id);
			assert.deepEqual(species.passives, ['friendguard']);
			assert.equal(species.abilities.H, 'Psychic Surge');
			assert.equal(species.abilities[1], id === 'indeedee' ? 'Cold Read' : 'Chasing Stars');
		}
		assert.equal(Dex.species.get('muk').abilities[1], 'Mutable Flesh');
		assert.equal(Dex.species.get('mukalola').abilities[1], 'Poison Touch');
		assert.equal(Dex.species.get('meowsticf').abilities[1], 'Infiltrator');
	});
	it('starts a single Spotlight per entry, cures once and lets it expire', () => {
		const [p, q, bench] = start([singer, mew]);
		p.setBoost({ atk: -2, def: 1 });
		bench.setStatus('brn');
		q.addVolatile('protect');
		hit(p, q, 'alluringvoice');
		assert(!p.side.sideConditions.starspotlight);
		q.removeVolatile('protect');
		hit(p, q, 'alluringvoice');
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.def, 1);
		assert.equal(bench.status, '');
		assert.equal(p.side.sideConditions.starspotlight.duration, 3);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 85);
		bench.setStatus('par');
		hit(p, q, 'alluringvoice');
		assert.equal(bench.status, 'par');
		for (let i = 0; i < 3; i++) battle.makeChoices('move splash', 'move splash');
		assert(!p.side.sideConditions.starspotlight);
		hit(p, q, 'hypervoice');
		assert(!p.side.sideConditions.starspotlight);
		battle.actions.switchIn(bench, 0);
		battle.actions.switchIn(p, 0);
		hit(p, q, 'hypervoice');
		assert(p.side.sideConditions.starspotlight);
	});
	it('shares protection, reads hits to allies and rewards only one extension in doubles', () => {
		const [p, q, ally] = start([singer, reader], true);
		const damage = (foe, move) => battle.runEvent('ModifyDamage', foe, ally, Dex.getActiveMove(move), 100);
		assert.equal(damage(q, 'watergun'), 100);
		hit(q, p, 'watergun');
		assert.equal(damage(q, 'watergun'), 75);
		assert.equal(damage(q, 'gust'), 100);
		assert.equal(damage(battle.p2.active[1], 'watergun'), 100);
		hit(p, q, 'hypervoice');
		assert.equal(damage(q, 'gust'), 80);
		assert.equal(damage(q, 'watergun'), 60);
		assert(q.volatiles.blackstar);
		const hp = p.hp;
		q.setBoost({ atk: 2, spa: 0 });
		hit(ally, q, 'psychic');
		assert.equal(q.boosts.atk, 1);
		assert.equal(ally.hp, 1266);
		assert.equal(p.hp, hp + 200);
		assert.equal(p.side.sideConditions.starspotlight.duration, 4);
		assert(!q.volatiles.blackstar);
		q.addVolatile('blackstar', ally, ally.getAbility());
		hit(ally, q, 'tackle');
		assert.equal(p.side.sideConditions.starspotlight.duration, 4);
	});
	it('disables only the recorded attack on a marked hit and forgets a switched foe', () => {
		const [p, q, ally] = start([singer, reader], true);
		q.moveSlots.push({ ...q.moveSlots[0], id: 'watergun', move: 'Water Gun', pp: 10 });
		hit(q, p, 'watergun');
		hit(p, q, 'alluringvoice');
		hit(q, p, 'splash');
		hit(ally, q, 'psychic');
		assert.equal(q.volatiles.disable.move, 'watergun');
		battle.actions.switchIn(battle.p2.pokemon[2], 0);
		battle.actions.switchIn(q, 0);
		assert.equal(battle.runEvent('ModifyDamage', q, ally, Dex.getActiveMove('watergun'), 100), 80);
	});
	it('connects all four abilities across switches with one shared mark and no double heal', () => {
		const [p, q, ally] = start([cat, director, singer, reader], true);
		hit(p, q, 'alluringvoice');
		hit(q, p, 'watergun');
		assert(q.volatiles.blackstar);
		const ruby = battle.p1.pokemon[2], aqua = battle.p1.pokemon[3];
		battle.actions.switchIn(ruby, 0);
		battle.actions.switchIn(aqua, 1);
		hit(ruby, q, 'hypervoice');
		const hp = p.hp;
		hit(aqua, q, 'psychic');
		assert(q.volatiles.whitestar && !q.volatiles.blackstar);
		assert.equal(p.hp, hp + 200);
		assert.equal(ruby.hp, 1200);
		assert.equal(aqua.hp, 1266);
		assert.equal(ally.hp, 1000);
		hit(q, ruby, 'watergun');
		assert(q.volatiles.blackstar && !q.volatiles.whitestar);
		battle.actions.switchIn(ally, 1);
		hit(ally, q, 'darkpulse');
		assert.equal(ruby.side.sideConditions.starspotlight.duration, 4);
		assert(!q.volatiles.blackstar);
	});
	it('carries a KO mark into singles and spends the guaranteed crit only once', () => {
		const [p, q, bench] = start([singer, reader]);
		p.hp = 1;
		hit(q, p, 'watergun');
		battle.faintMessages();
		assert(q.volatiles.blackstar);
		battle.actions.switchIn(bench, 0);
		battle.sendUpdates();
		battle.makeChoices('move psychic', 'move splash');
		assert.equal(bench.lastMoveUsed.basePower, 117);
		assert.equal(bench.lastMoveUsed.willCrit, true);
		assert(!bench.volatiles.lastscene);
		assert.equal(hit(bench, q, 'psychic').basePower, 90);
	});
	it('saves the Special Attack boost for a benched singer and heals once per battle', () => {
		const [p, q, bench] = start([reader, singer, mew]);
		p.hp = 1;
		hit(q, p, 'watergun');
		battle.faintMessages();
		assert.equal(bench.hp, 1400);
		assert.equal(bench.side.sideConditions.starspotlight.duration, 3);
		battle.actions.switchIn(bench, 0);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(bench.boosts.spa, 1);
		bench.hp = 500;
		bench.side.pokemon[2].faint();
		battle.faintMessages();
		assert.equal(bench.hp, 500);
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
		assert.equal(members.length, 28);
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
