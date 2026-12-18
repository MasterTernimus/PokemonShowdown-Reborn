'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
const { planPierces } = require('../../../dist/data/technique-families');

describe('Ten Shadows and Hidden Inventory', () => {
	let battle;
	const mon = (species, ability, ...moves) => ({ species, ability, moves: [...moves, 'splash'] });
	const wheel = mon('Claydol', 'Divine Wheel', 'psychic');
	const plan = mon('Metagross', 'Perfect Blueprint', 'meteormash', 'watergun');
	const limit = mon('Wyrdeer', 'Limitless', 'tackle', 'watergun');
	const collector = mon('Dusknoir', 'Cursed Collection', 'shadowball', 'darkpulse', 'disable');
	const dummy = mon('Mew', 'No Ability', 'watergun', 'tackle', 'protect');
	function start(team, doubles = false, enemy = [dummy, dummy, dummy, dummy]) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [team, enemy]);
		battle.randomizer = n => n;
		battle.randomChance = (n, d) => n >= d;
		for (const p of battle.sides.flatMap(s => s.pokemon)) p.maxhp = p.baseMaxhp = p.hp = 3200;
		return [...battle.p1.active, ...battle.p2.active];
	}
	function hit(p, target, id = 'watergun', props = {}) {
		battle.clearActiveMove();
		battle.actions.useMove(Object.assign(Dex.getActiveMove(id), props), p, { target });
		battle.clearActiveMove();
		return p.lastMoveUsed;
	}
	function damage(p, q, props = {}) {
		const before = q.hp;
		hit(p, q, 'watergun', { damage: 100, ...props });
		return before - q.hp;
	}
	function faint(p) {
		p.faint();
		battle.faintMessages();
	}
	function ready(p, foe) {
		hit(p, foe, 'tackle');
		hit(p, foe);
		assert(p.m.convergence.Physical && p.m.convergence.Special);
	}
	afterEach(() => { battle?.destroy(); battle = null; });

	for (const [id, [slot, old, ability]] of Object.entries({
		claydol: ['H', 'Filter', 'Divine Wheel'],
		bronzong: ['1', 'Heavy Metal', 'Divine Wheel'],
		cofagrigus: ['1', 'Neutralization', 'Divine Wheel'],
		kingambit: ['0', 'Defiant', 'Perfect Blueprint'],
		beheeyem: ['1', 'Neutralization', 'Perfect Blueprint'],
		metagross: ['H', 'Light Metal', 'Perfect Blueprint'],
		dusknoir: ['H', 'Iron Fist', 'Cursed Collection'],
		spiritomb: ['1', 'Bound Spirits', 'Cursed Collection'],
		palossand: ['1', 'Storm Drain', 'Cursed Collection'],
		chandelure: ['1', 'Soul Fire', 'Cursed Collection'],
	})) {
		it(id + ' uses its existing slot and legal source moves', () => {
			const slots = Dex.species.get(id).abilities;
			assert.equal(slots[slot], ability);
			assert(!Object.values(slots).includes(old));
			assert.notEqual(slots.S, ability);
			const moves = ability === 'Cursed Collection' ? ['shadowball', 'darkpulse'] :
				[{ kingambit: 'kowtowcleave', metagross: 'meteormash', beheeyem: 'psychic' }[id] || 'psychic'];
			const set = { species: id, ability, moves };
			assert.equal(TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities').validateTeam([set]), null);
		});
	}
	it('prevents hail damage and earns no steps from weather or allied attacks', () => {
		const [p, ally, foe] = start([wheel, plan], true);
		battle.field.setWeather('hail', foe);
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert.equal(p.hp, 3200);
		assert(foe.hp < 3200);
		hit(ally, p);
		assert.equal(p.m.adaptations.length, 0);
	});
	it('reduces spread damage for both and awards one curse per completed cycle', () => {
		const [p, q, foe] = start([limit, collector], true);
		hit(foe, p, 'swift', { damage: 100, type: 'Water' });
		assert.equal(p.hp, 3110);
		assert.equal(q.hp, 3110);
		hit(p, foe, 'tackle');
		hit(p, foe, 'swift');
		assert.equal(q.m.curses, 1);
	});
	for (const species of ['Metagross', 'Lucario']) {
		it(species + ' only gives the partnership after actual Mega Evolution', () => {
			const team = [mon(species, species === 'Metagross' ? 'Perfect Blueprint' : 'Convergence', 'tackle', 'watergun'), collector];
			team[0].item = Dex.species.get(species + '-Mega').requiredItem;
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [team, [dummy]]);
			battle.makeChoices('team 12', 'team 1');
			const [p, q] = battle.p1.pokemon;
			const foe = battle.p2.active[0];
			foe.hp = foe.maxhp = 6000;
			hit(p, foe, 'tackle');
			assert(!q.m.curses);
			assert(battle.actions.runMegaEvo(p));
			ready(p, foe);
			assert.equal(q.m.curses, 1);
			assert.equal(p.getMoves()[0].move, 'Tackle');
		});
	}
	it('survives multihits, remembers two types and heals once per completed type', () => {
		const [a, b] = start([wheel, plan]);
		a.hp = 1800;
		assert.equal(damage(b, a, { multihit: 2 }), 200);
		assert.equal(damage(b, a), 80);
		assert.equal(damage(b, a), 65);
		assert.equal(damage(b, a), -350);
		assert.equal(damage(b, a), 50);
		assert(battle.p1.pokemon[1].m.worldSlash);
		for (const type of ['Fire', 'Grass', 'Water', 'Water', 'Water']) damage(b, a, { type });
		assert.equal(damage(b, a), 50);
		assert.deepEqual(a.m.adaptations.map(x => x.type), ['Grass', 'Water']);
	});
	it('shares against the correct attacker, remembers through a switch and inherits after a KO', () => {
		const [a, b] = start([wheel, plan]);
		const q = battle.p1.pokemon[1];
		damage(b, a);
		damage(b, a);
		battle.makeChoices('switch 2', 'move splash');
		assert(planPierces(q, b));
		assert(!planPierces(q, battle.p2.pokemon[1]));
		assert.equal(damage(b, q), 90);
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(damage(b, a), 65);
		damage(b, a);
		faint(a);
		battle.actions.switchIn(q, 0);
		assert.equal(damage(b, q), 75);
		assert.equal(q.getMoves()[0].move, 'World Slash');
	});
	it('losing Blueprint advances each type and heals once', () => {
		const [a, q, foe] = start([wheel, plan], true);
		damage(foe, a);
		damage(foe, a, { type: 'Fire' });
		a.hp = 1200;
		faint(q);
		assert.equal(a.hp, 2000);
		assert.deepEqual(a.m.adaptations.map(t => t.step), [2, 2]);
	});
	it('learns resistance per foe, keeps immunity and spends World Slash only on a hit', () => {
		const [a, q, b, c] = start([wheel, plan], true);
		q.hp = 2000;
		for (const t of [b, c]) t.setType('Water');
		hit(q, b);
		hit(q, c);
		assert(!q.m.worldSlash);
		hit(q, b);
		assert.equal(q.hp, 2400);
		assert.equal(a.m.adaptations[0].type, 'Water');
		assert.equal(q.getMoves()[0].move, 'World Slash');
		b.addVolatile('protect');
		hit(q, b, 'meteormash');
		assert(q.m.worldSlash);
		b.removeVolatile('protect');
		b.addVolatile('substitute');
		const m = hit(q, b, 'meteormash', { accuracy: true });
		assert.equal(m.basePower, 100);
		assert.equal(m.type, 'Steel');
		assert(m.ignorePositiveDefensive && m.ignoreScreens && m.flags.bypasssub);
		assert(!q.m.worldSlash);
		hit(q, b);
		assert.equal(q.hp, 2400);
		b.removeVolatile('substitute');
		b.setType('Ghost');
		assert.equal(damage(q, b, { type: 'Normal' }), 0);
	});
	it('adapts twice against charged Limitless and bypasses Infinity with World Slash', () => {
		const [a, q, b] = start([wheel, plan], true, [limit, dummy]);
		ready(b, q);
		hit(b, a);
		assert.equal(a.m.adaptations[0].step, 2);
		ready(b, a);
		q.m.worldSlash = true;
		hit(q, b, 'meteormash', { accuracy: true });
		assert(!b.m.convergence.infinitySpent);
		assert.equal(damage(q, b), 50);
	});
	it('gains curses from a real Disable, opposing and own KOs including bench progress', () => {
		const [p, foe] = start([collector, dummy]);
		p.hp = 1000;
		battle.makeChoices('move disable', 'move watergun');
		assert.equal(p.m.curses, 1, battle.log.slice(-15).join('\n'));
		assert(foe.volatiles.disable);
		hit(p, foe, 'disable');
		assert.equal(p.m.curses, 1);
		battle.makeChoices('switch 2', 'move splash');
		faint(battle.p2.pokemon[3]);
		assert.equal(p.m.curses, 2);
		battle.makeChoices('switch 2', 'move splash');
		foe.hp = 1;
		battle.makeChoices('move darkpulse', 'move splash');
		assert.equal(p.m.curses, 4);
		assert.equal(p.getMoves()[0].move, 'Maximum Uzumaki');
	});
	it('chooses Dark against Normal, drains HP, preserves drops and weakens both adaptations', () => {
		const [p, q] = start([collector], false, [wheel, dummy]);
		q.setType('Normal');
		damage(p, q, { type: 'Dark' });
		q.setType('Psychic');
		damage(p, q, { type: 'Ghost' });
		q.setType('Normal');
		p.hp = 1200;
		p.m.curses = 4;
		q.boosts.atk = 2;
		q.boosts.spe = -1;
		const m = hit(p, q, 'shadowball');
		assert.equal(m.type, 'Dark');
		assert.equal(m.basePower, 145);
		assert(m.flags.pulse && m.flags.bullet && m.forceSTAB);
		assert.equal(p.m.curses, 0);
		assert(p.hp > 1200);
		assert.equal(q.boosts.atk, 0);
		assert.equal(q.boosts.spe, -1);
		assert.deepEqual(q.m.adaptations, []);
	});
	it('covers a lethal hit, then applies focus fire only to the other foe’s first move', () => {
		const [a, q, foe, other] = start([limit, collector], true);
		a.hp = q.hp = 1000;
		ready(a, foe);
		assert.equal(a.hp, 1200);
		assert.equal(q.hp, 1400);
		q.hp = 100;
		assert.equal(damage(foe, q), -160); // 40 damage and the second 1/16 partnership heal.
		assert.equal(q.m.curses, 2);
		q.hp = 2000;
		assert.equal(damage(other, q), 64);
		assert.equal(damage(other, q), 85);
		assert.equal(damage(foe, a), 100);
	});
	it('Hollow Purple costs two curses, pierces Substitute and clears screens only once', () => {
		const [a, q, foe] = start([limit, collector], true);
		q.m.curses = 3;
		ready(a, foe);
		q.hp = 1000;
		foe.side.addSideCondition('reflect', foe);
		foe.addVolatile('substitute');
		const m = hit(a, foe);
		assert(m.purple && m.infiltrates);
		assert.equal(q.hp, 1800);
		assert.equal(q.m.curses, 2);
		assert(!foe.side.sideConditions.reflect);
		q.m.curses = 4;
		ready(a, foe);
		assert(!hit(a, foe).purple);
	});
	it('Unbound spends both meters and restores an independent, single-use shield', () => {
		const [a, q, foe] = start([limit, collector], true);
		q.m.curses = 3;
		ready(a, foe);
		foe.addVolatile('protect');
		hit(q, foe, 'darkpulse');
		assert.equal(q.m.curses, 4);
		foe.removeVolatile('protect');
		foe.boosts.def = 3;
		const m = hit(q, foe, 'darkpulse');
		assert(m.unbound && m.ignoreAbility);
		assert.equal(m.basePower, 165);
		assert.equal(foe.boosts.def, 0);
		assert(!a.m.convergence.Physical);
		assert.equal(q.m.curses, 0);
		assert.equal(damage(foe, a), 40);
		assert.equal(damage(foe, a), 100);
	});
	it('a benched collector inherits Night Parade, a lower cap and a single Unbound', () => {
		const [a, foe] = start([limit, collector]);
		const q = battle.p1.pokemon[1];
		q.hp = 1000;
		faint(a);
		assert.equal(q.hp, 1800);
		assert.equal(q.m.curses, 3);
		battle.actions.switchIn(q, 0);
		assert.equal(hit(q, foe, 'darkpulse').basePower, 165);
		q.m.curses = 3;
		assert.equal(hit(q, foe, 'shadowball').basePower, 145);
	});
	it('triggers Cursed Body once and keeps the normal 20% power separate from the finisher', () => {
		const [p, foe] = start([collector]);
		battle.randomChance = (n, d) => (n === 3 && d === 10) || n >= d;
		battle.makeChoices('move splash', 'move watergun');
		assert(foe.volatiles.disable);
		assert.equal(p.m.curses, 1);
		const power = () => {
			const old = foe.hp;
			hit(p, foe, 'shadowball', { willCrit: false, secondaries: null });
			return old - foe.hp;
		};
		const normal = power();
		p.m.curses = 3;
		assert(Math.abs(power() / normal - 1.2) < 0.05);
	});
	for (const [species, move, type] of [['Kingambit', 'kowtowcleave', 'Dark'],
		['Metagross', 'meteormash', 'Steel'], ['Beheeyem', 'psychic', 'Psychic']]) {
		it(species + ' spends learned PP, uses its own type and cannot store duplicate Slashes', () => {
			const [p] = start([mon(species, 'Perfect Blueprint', move)]);
			const pp = p.getMoves()[0].pp;
			p.m.worldSlash = true;
			battle.randomChance = (n, d) => n / d >= 0.9;
			battle.makeChoices('move 1', 'move splash');
			assert.equal(p.lastMoveUsed.name, 'World Slash');
			assert.equal(p.lastMoveUsed.type, type);
			assert.equal(p.getMoves()[0].pp, pp - 1);
			assert(!p.m.worldSlash);
			assert.equal(p.lastMoveUsed.category, p.getStat('atk') > p.getStat('spa') ? 'Physical' : 'Special');
			assert(battle.log.some(line => line.includes('|World Slash|')));
		});
	}
	it('a surviving Limitless user heals, cures and receives a single Purple', () => {
		const [a, q, foe] = start([limit, collector], true);
		const spe = a.getStat('spe');
		a.hp = 1000;
		a.setStatus('psn');
		faint(q);
		assert.equal(a.hp, 1800);
		assert.equal(a.status, '');
		assert(a.getStat('spe') > spe);
		assert(hit(a, foe).purple);
		ready(a, foe);
		assert(!hit(a, foe).purple);
	});
});
