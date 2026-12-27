'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Hidden Inventory', () => {
	let battle;
	const mon = (species, ability, ...moves) => ({ species, ability, moves: [...moves, 'splash'] });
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
	for (const doubles of [false, true]) {
		it('preserves both resources on a miss and Protect, without refreshing Infinity, doubles=' + doubles, () => {
			const [a] = start([limit, collector], doubles);
			const q = battle.p1.pokemon[1], foe = battle.p2.active[0];
			ready(a, foe);
			damage(foe, a);
			q.m.curses = 4;
			hit(a, foe, 'watergun', { accuracy: 0 });
			foe.addVolatile('protect');
			hit(a, foe);
			foe.removeVolatile('protect');
			assert(a.m.convergence.infinitySpent && a.m.convergence.Physical && a.m.convergence.Special);
			assert.equal(q.m.curses, 4);
			assert(!a.side.reunionSpent);
			assert.equal(damage(foe, a), 100);
			assert(hit(a, foe).purple);
			assert.equal(q.m.curses, 2);
			assert(a.side.reunionSpent);
			assert(!a.m.convergence.Physical && !a.m.convergence.Special);
		});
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

	for (const [id, [slot, ability]] of Object.entries({
		golduck: ['S', 'Limitless'],
		dusknoir: ['0', 'Cursed Collection'],
		spiritomb: ['1', 'Cursed Collection'],
		palossand: ['1', 'Cursed Collection'],
		cursola: ['S', 'Cursed Collection'],
		polteageist: ['S', 'Cursed Collection'],
		trevenant: ['1', 'Cursed Collection'],
		froslass: ['H', 'Cursed Collection'],
		slowkinggalar: ['0', 'Cursed Collection'],
		xatu: ['S', 'Limitless'],
		bronzong: ['1', 'Limitless'],
		alakazam: ['0', 'Limitless'],
		claydol: ['H', 'Limitless'],
	})) {
		it(id + ' uses its reviewed slot and legal source moves', () => {
			const slots = Dex.species.get(id).abilities;
			assert.equal(slots[slot], ability);
			assert.equal(Object.values(slots).filter(a => a === ability).length, 1);
			const collecting = ability === 'Cursed Collection';
			const learnset = Dex.species.getFullLearnset(id);
			const moves = collecting ? ['shadowball'] : [id === 'golduck' ? 'flipturn' : 'zenheadbutt', 'psychic'];
			if (collecting && !['cursola', 'froslass', 'slowkinggalar'].includes(id)) moves.push('darkpulse');
			for (const move of moves) assert(learnset.some(entry => entry.learnset?.[move]), move);
			const set = { species: id, ability, moves };
			assert.equal(TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities').validateTeam([set]), null);
			if (collecting) {
				const [p, foe] = start([set]);
				assert(p.hasAbility('cursedbody'));
				p.m.curses = 4;
				assert.equal(p.getMoves()[0].move, 'Maximum Uzumaki');
				assert.equal(hit(p, foe, 'shadowball').basePower, 145);
				assert.equal(p.m.curses, 0);
			} else {
				const [p, q, foe] = start([set, collector], true);
				hit(p, foe, moves[0], { accuracy: true });
				hit(p, foe, moves[1]);
				assert(p.volatiles.infinityready);
				assert.equal(q.m.curses, 1);
			}
		});
	}
	it('keeps Cursed Collection hidden and Soul Fire available as an event', () => {
		assert.deepEqual(Dex.species.get('chandelure').abilities, {
			0: 'Soul Siphon',
			1: 'World in Ashes',
			H: 'Cursed Collection',
			S: 'Soul Fire',
		});
		const set = { species: 'Chandelure', ability: 'Cursed Collection', moves: ['darkpulse', 'shadowball'] };
		assert.equal(TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities').validateTeam([set]), null);
		const [p, q, foe] = start([set, limit], true);
		ready(q, foe);
		assert.equal(p.m.curses, 1);
	});
	it('keeps physical progress from Flip Turn for Golduck and charges the benched partner', () => {
		const [p, foe] = start([mon('Golduck', 'Limitless', 'flipturn', 'psychic'), collector]);
		const q = battle.p1.pokemon[1];
		battle.makeChoices('move flipturn', 'move splash');
		battle.makeChoices('switch 2', '');
		battle.makeChoices('switch 2', 'move splash');
		hit(p, foe, 'psychic');
		assert(p.volatiles.infinityready);
		assert.equal(q.m.curses, 1);
	});
	it('Mega Dusknoir carries progress, retains Stars and Aura, and drains Ghost Uzumaki only once', () => {
		const team = [{ ...collector, item: 'Dusknoirite' }, limit];
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [team, [dummy, dummy]]);
		battle.makeChoices('team 12', 'team 12');
		const [p, q] = battle.p1.active;
		const foe = battle.p2.active[0];
		foe.hp = foe.maxhp = 6000;
		ready(q, foe);
		assert.equal(p.m.curses, 1);
		assert(battle.actions.runMegaEvo(p));
		assert.equal(p.ability, 'reapersgrip');
		assert(p.hasAbility('misalignedstars') && p.hasAbility('cursedcollection') && p.hasAbility('cursedbody'));
		assert(battle.field.isAura('hauntedaura'));
		assert.equal(p.m.curses, 1);
		hit(foe, q, 'watergun', { damage: 50 });
		assert.equal(p.m.curses, 2);
		p.m.curses = 4;
		assert.equal(p.getMoves()[0].move, 'Unbound Uzumaki');
		p.hp = 100;
		p.maxhp = p.baseMaxhp = 3200;
		const before = foe.hp;
		const m = hit(p, foe, 'shadowball', { willCrit: false });
		assert(m.unbound);
		assert.equal(m.type, 'Ghost');
		assert.equal(p.hp - 100, Math.round((before - foe.hp) / 4));
		assert.equal(p.m.curses, 0);
		assert(q.m.freeInfinity);
	});
	it('takes full spread damage and awards one curse per completed cycle', () => {
		const [p, q, foe] = start([limit, collector], true);
		hit(foe, p, 'swift', { damage: 100, type: 'Water' });
		assert.equal(p.hp, 3100);
		assert.equal(q.hp, 3100);
		hit(p, foe, 'tackle');
		hit(p, foe, 'swift');
		assert.equal(q.m.curses, 1);
	});
	for (const species of ['Metagross', 'Lucario']) {
		it(species + ' only gives the partnership after actual Mega Evolution', () => {
			const team = [mon(species, 'Convergence', 'tackle', 'watergun'), collector];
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
	it('chooses Dark against Normal, drains HP and preserves drops', () => {
		const [p, q] = start([collector]);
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
	});
	for (const doubles of [false, true]) {
		it('has no first curse heal, including on the bench in ' +
			(doubles ? 'doubles' : 'singles'), () => {
			start([collector, limit], doubles);
			const [p, ally] = battle.p1.pokemon;
			p.hp = ally.hp = 1000;
			faint(battle.p2.pokemon[3]);
			assert.equal(p.m.curses, 1);
			assert.equal(p.hp, 1000);
			assert.equal(ally.hp, 1000);
			battle.turn++;
			faint(battle.p2.pokemon[2]);
			assert.equal(p.m.curses, 2);
			assert.equal(p.hp, 1000);
			assert.equal(ally.hp, 1000);
		});
	}
	it('covers a lethal hit, without reducing the second attacker’s damage', () => {
		const [a, q, foe, other] = start([limit, collector], true);
		a.hp = q.hp = 1000;
		ready(a, foe);
		assert.equal(a.hp, 1000);
		assert.equal(q.hp, 1000);
		q.hp = 100;
		assert.equal(damage(foe, q), 40);
		assert.equal(q.hp, 60);
		assert.equal(q.m.curses, 2);
		q.hp = 2000;
		assert.equal(damage(other, q), 85);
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
	it('a benched collector recovers, fills all four curses and gets one Unbound', () => {
		const [a, foe] = start([limit, collector]);
		const q = battle.p1.pokemon[1];
		q.hp = 1000;
		q.setStatus('brn');
		faint(a);
		assert.equal(q.status, '');
		assert.equal(q.hp, 1800);
		assert.equal(q.m.curses, 4);
		battle.actions.switchIn(q, 0);
		assert.equal(hit(q, foe, 'darkpulse').basePower, 165);
		q.m.curses = 4;
		assert.equal(hit(q, foe, 'shadowball').basePower, 145);
	});
	it('triggers Cursed Body once and grants no Ghost damage bonus at three curses', () => {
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
		assert.equal(power(), normal);
	});
	it('a surviving Limitless user heals, cures and receives a single Purple', () => {
		const [a, q, foe] = start([limit, collector], true);
		const spe = a.getStat('spe');
		a.hp = 1000;
		a.setStatus('psn');
		faint(q);
		assert.equal(a.hp, 1800);
		assert.equal(a.status, '');
		assert.equal(a.getStat('spe'), spe);
		assert(hit(a, foe).purple);
		ready(a, foe);
		assert(!hit(a, foe).purple);
	});
});
