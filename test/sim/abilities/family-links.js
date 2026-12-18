'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { revise } = require('../../../dist/data/revisions');
const { markHunt, huntedByAlly, smileHistory } = require('../../../dist/data/family-links');

describe('Family interaction battles', () => {
	let battle;
	const mon = (ability = 'No Ability', species = 'Mew', moves = ['splash', 'tackle']) => ({ species, ability, moves });
	const plain = mon();
	const fire = mon('World in Ashes'), blade = mon('Bloodstained Smile'), hunter = mon('Witchbeast Tamer');
	const oil = mon('Merchant of Death'), mercy = mon('False Memories'), fate = mon('Predestined End');
	const hero = mon('Hollow Hero'), ice = mon('Frozen Devotion'), library = mon('Empty Library');
	const tome = mon('Tome of Avarice', 'Sableye-Mega'), armor = mon('Broken Sanctuary');
	function start(team, foes = [plain, plain, plain], doubles = false) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [team, foes]);
		battle.randomizer = n => n;
		for (const p of battle.sides.flatMap(s => s.pokemon)) {
			p.maxhp = p.baseMaxhp = 1600;
			p.hp = 1000;
		}
		return [battle.p1.active[0], battle.p2.active[0], battle.p1.pokemon[1], battle.p2.pokemon[1]];
	}
	function hit(user, foe, id = 'tackle', options = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, options);
		battle.actions.useMove(move, user, { target: foe });
		battle.clearActiveMove();
		return user.lastMoveUsed;
	}
	function fall(p, q) {
		p.faint(q, Dex.moves.get('tackle'));
		battle.faintMessages();
	}
	function swap(p, slot = 0) {
		battle.actions.switchIn(p, slot);
		battle.queue.clear();
		battle.actions.runSwitch(p);
	}
	afterEach(() => { battle?.destroy(); battle = null; });

	it('switches between different participating paths once per side per turn, never from an idle pivot', () => {
		const [p, q, next] = start([hero, ice, armor]);
		swap(next);
		assert.equal(battle.p1.revisions.count, 0);
		hit(next, q);
		swap(p);
		assert.equal(battle.p1.revisions.count, 1);
		hit(p, q);
		swap(next);
		assert.equal(battle.p1.revisions.count, 1);
	});
	it('keeps 2 after spending, ignores abilities and grants a one-time shared heal', () => {
		const [p, q, ally] = start([hero, armor, ice], [mon('Levitate')]);
		revise(p, 5);
		p.boosts.def = -1;
		const first = hit(p, q, 'earthquake');
		assert(first.ignoreAbility && first.ignoreScreens && first.ignorePositiveDefensive);
		assert(q.hp < 1000);
		assert.equal(ally.hp, 1200);
		assert.equal(p.boosts.def, 0);
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.side.revisions.count, 2);
		battle.turn++;
		revise(p, 3);
		hit(p, q);
		assert.equal(ally.hp, 1200);
		assert.equal(p.side.revisions.count, 2);
	});
	it('earns two on every loss, protects at two and recovers at four', () => {
		const [p, q, a] = start([hero, armor, ice, plain], undefined, true);
		const base = () => battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100);
		const normal = base();
		fall(a, q);
		assert.equal(p.side.revisions.count, 2);
		assert.equal(base(), Math.round(normal * 0.9));
		const b = p.side.pokemon[2];
		swap(b, 1);
		fall(b, q);
		assert.equal(p.side.revisions.count, 4);
		battle.fieldEvent('Residual');
		assert.equal(p.hp, 1100);
	});
	it('Empty Library heals the weakest partner and only reads one offensive page per entry', () => {
		const [p, q, a] = start([library, hero, armor]);
		a.hp = 200;
		hit(p, q, 'psychic');
		assert.equal(a.hp, 400);
		assert.equal(p.side.revisions.count, 1);
		battle.turn++;
		hit(p, q, 'shadowball');
		assert.equal(a.hp, 400);
		hit(q, p, 'shadowball');
		assert.equal(p.side.revisions.count, 3);
	});
	it('heals a benched Mega Sableye once per turn and spends the full bank to survive only once', () => {
		const [p, q, a] = start([hero, armor, tome], undefined, true);
		const s = p.side.pokemon[2];
		revise(p);
		revise(a);
		assert.equal(s.hp, 1100);
		swap(s);
		battle.turn++;
		revise(s, 3);
		battle.damage(4000, s, q, Dex.getActiveMove('watergun'));
		assert.equal(s.hp, 400);
		assert.equal(s.side.revisions.count, 0);
		battle.turn++;
		revise(s, 5);
		battle.damage(4000, s, q, Dex.getActiveMove('watergun'));
		assert.equal(s.hp, 0);
	});
	it('Endless Pursuit saves once after cashing out; Sanctuary grants Safeguard', () => {
		const [p, q, a] = start([mon('Endless Pursuit'), armor], undefined, true);
		revise(p, 5);
		hit(p, q);
		battle.damage(4000, p, q, Dex.getActiveMove('tackle'));
		assert.equal(p.hp, 1);
		revise(a, 3);
		hit(a, q);
		assert(a.side.sideConditions.safeguard);
		battle.damage(4000, p, q, Dex.getActiveMove('tackle'));
		assert.equal(p.hp, 0);
	});
	it('Counsel cures benched status and restores active drops', () => {
		const [p, q, a] = start([mon("Witch's Counsel"), hero, ice], undefined, true);
		a.boosts.spe = -2;
		p.side.pokemon[2].status = 'brn';
		battle.turn++;
		revise(p, 5);
		hit(p, q);
		assert.equal(a.boosts.spe, 0);
		assert.equal(p.side.pokemon[2].status, '');
	});
	// Exercise both action orders, duplicate roles and mixed-family teams.
	const smiles = [fire, blade, hunter, oil, mercy, fate];
	const paths = [hero, ice, library, armor, tome, mon("Witch's Counsel"), mon('Endless Pursuit')];
	for (const lead of [...smiles, ...paths]) {
		for (const partner of [...smiles, ...paths]) {
			it(lead.ability + ' followed by ' + partner.ability + ' on the same foe', () => {
				const [p, q, a] = start([lead, partner], undefined, true);
				hit(p, q);
				hit(a, q);
				const paired = lead !== partner;
				const paradise = paired && paths.includes(lead) && paths.includes(partner);
				const smile = paired && smiles.includes(lead) && smiles.includes(partner);
				assert.equal(!!a.volatiles.paradiseguard, paradise);
				assert.equal(!!p.volatiles.paradiseguard, paradise);
				assert.equal(smileHistory(p.side).comboTurn === battle.turn, smile);
				if (smile) assert(battle.log.some(line => line.includes('followed up on')));
			});
		}
	}
	it('two different paths coordinate once, not twice on a spread attack', () => {
		const [p, q, a] = start([hero, armor], undefined, true);
		hit(p, q, 'swift');
		assert.equal(p.side.revisions.count, 0);
		hit(a, q, 'swift');
		assert.equal(p.side.revisions.count, 1);
		assert(p.volatiles.paradiseguard && a.volatiles.paradiseguard);
		hit(q, p);
		assert(!p.volatiles.paradiseguard && a.volatiles.paradiseguard);
		hit(p, q);
		assert.equal(p.side.revisions.count, 1);
	});
	it('Empty Library absorbs once and protects a different active path from the next attack only', () => {
		const [p, q, a] = start([library, hero], undefined, true);
		hit(q, p, 'shadowball');
		assert.equal(p.hp, 1400);
		assert.equal(p.side.revisions.count, 2);
		assert(a.volatiles.paradiseguard && !p.volatiles.paradiseguard);
		hit(q, a);
		const guarded = 1000 - a.hp;
		const hp = a.hp;
		hit(q, a);
		const unguarded = hp - a.hp;
		assert(guarded > 0 && Math.abs(guarded - unguarded * 0.8) <= 1);
		hit(q, p, 'shadowball');
		assert(p.hp < 1400);
		assert(!a.volatiles.paradiseguard);
	});
	it('two identical paths cannot generate guard, even by hitting the same foe or absorbing Ghost', () => {
		const [p, q, a] = start([library, library], undefined, true);
		hit(q, p, 'shadowball');
		hit(p, q);
		hit(a, q);
		assert.equal(p.side.revisions.count, 2);
		assert(!p.volatiles.paradiseguard && !a.volatiles.paradiseguard);
	});
	it('gives only one spread target the follow-up bonus and heals each partner once', () => {
		const [p, q, a, b] = start([fate, mercy], undefined, true);
		hit(p, q, 'swift');
		const h = q.hp;
		assert.equal(h, b.hp);
		assert.equal(p.hp, 1000);
		hit(a, q, 'swift');
		assert.notEqual(q.hp, b.hp);
		assert.equal(p.hp, 1100);
		assert.equal(a.hp, 1100);
		assert.equal(battle.log.filter(line => line.includes('followed up on')).length, 1);
	});
	it('a third role lets the family exploit a burn, drain at low HP and attack a marked target', () => {
		const [p, q, a] = start([blade, fire, hunter], undefined, true);
		const damage = () => battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove('tackle'), 100);
		const base = damage();
		q.status = 'brn';
		assert.equal(damage(), Math.round(base * 1.15));
		markHunt(a, q, true);
		assert(damage() > base * 1.3);
		q.hp = 500;
		hit(p, q);
		assert(p.hp > 1000);
	});
	it('the fire continues after the source faints and the last wish is held through a protected turn', () => {
		const [p, q, a] = start([fire, mercy, blade], undefined, true);
		for (let i = 0; i < 3; i++) hit(p, q);
		assert(p.side.sideConditions.greatfire);
		fall(p, q);
		const hp = q.hp;
		battle.fieldEvent('Residual');
		assert(q.hp < hp);
		q.addVolatile('protect');
		hit(a, q);
		assert(smileHistory(p.side).power);
		q.removeVolatile('protect');
		hit(a, q);
		assert(!smileHistory(p.side).power);
	});
	it('Fallen Smile rewards two active roles focusing the same foe once per turn', () => {
		const [p, q, a, b] = start([fate, mercy], undefined, true);
		hit(p, q);
		hit(a, b);
		assert.equal(p.hp, 1000);
		const hp = q.hp;
		hit(a, q);
		assert(hp - q.hp > 1000 - hp);
		assert.equal(p.hp, 1100);
		assert.equal(a.hp, 1100);
		hit(p, b);
		assert.equal(p.hp, 1100);
	});
	it('burning, consuming oil and losing a member ignite a benched fire user on return', () => {
		const [p, q, a] = start([oil, blade, fire], undefined, true);
		const h = p.side.pokemon[2];
		q.setStatus('brn', a, Dex.moves.get('willowisp'));
		hit(p, q);
		assert(q.volatiles.oildelivery);
		hit(a, q);
		assert.equal(h.m.inheritedObsession, 2);
		fall(a, q);
		swap(h, 1);
		assert(h.volatiles.thegreatfire);
		assert(smileHistory(p.side).critical);
	});
	it('The Great Fire travels with the side, blocks burnt healing and hunted boosts, and expires', () => {
		const [p, q, a] = start([fire, blade, hunter], [hero, plain]);
		revise(q, 2);
		q.setStatus('brn', p, Dex.moves.get('willowisp'));
		hit(p, q);
		hit(p, q);
		assert.equal(q.side.revisions.count, 1);
		assert.equal(battle.heal(100, q, q), false);
		markHunt(p, q, true);
		battle.boost({ atk: 1, def: -1 }, q, q, Dex.moves.get('curse'));
		assert.equal(q.boosts.atk, 0);
		assert.equal(q.boosts.def, -1);
		swap(a);
		assert(p.side.sideConditions.greatfire);
		for (let i = 0; i < 3; i++) battle.fieldEvent('Residual');
		assert(!p.side.sideConditions.greatfire);
		assert.equal(battle.heal(100, q, q), 100);
	});
	it('Perfect Outcome shortens the fire once and the surviving Smile target hunts for two turns', () => {
		const [p, q] = start([hero, armor], [fire, hunter]);
		for (let i = 0; i < 3; i++) hit(q, p);
		revise(p, 5);
		hit(p, q);
		assert.equal(q.side.sideConditions.greatfire.remaining, 2);
		assert(huntedByAlly(q, p));
		battle.turn += 2;
		assert(!huntedByAlly(q, p));
	});
	it('the merchant oils both foes, the tamer leaves a permanent mark and Last Smile fires once', () => {
		const [p, q, a, b] = start([oil, hunter, blade], undefined, true);
		const survivor = p.side.pokemon[2];
		survivor.status = 'par';
		survivor.hp = 500;
		fall(p, q);
		assert(q.volatiles.oildelivery && b.volatiles.oildelivery);
		swap(survivor);
		fall(a, q);
		assert.equal(survivor.hp, 1300);
		assert.equal(survivor.boosts.atk, 1);
		assert.equal(survivor.status, '');
		battle.turn += 5;
		assert(huntedByAlly(survivor, q));
	});
	it('Last Smile still heals during Great Fire without allowing other recovery', () => {
		const [p, q, a] = start([fire, blade, hunter], undefined, true);
		hit(p, q);
		hit(p, q);
		fall(a, q);
		assert(p.volatiles.thegreatfire);
		p.hp = 300;
		swap(p.side.pokemon[2], 1);
		fall(p.side.active[1], q);
		assert.equal(p.hp, 1100);
		assert.equal(battle.heal(100, p, p), false);
	});
	it('coordinates both families in the same doubles battle, resetting each turn', () => {
		const [p, q] = start([hero, library], [oil, mercy], true);
		for (const n of [1, 2]) {
			battle.makeChoices('move tackle 1, move tackle 1', 'move tackle 1, move tackle 1');
			assert.equal(p.side.revisions.count, n);
			assert.equal(smileHistory(q.side).comboTurn, battle.turn - 1);
			assert.equal(battle.log.filter(line => line.includes('followed up on')).length, n);
		}
	});
	it('a fallen World user burns its attacker and the Last Wish feeds the rival family', () => {
		const [p, q, a] = start([fire, mercy, blade], [hero, plain], true);
		fall(p, q);
		assert.equal(q.status, 'brn');
		assert(smileHistory(a.side).power);
		hit(a, q);
		assert.equal(q.side.revisions.count, 1);
		assert(!smileHistory(a.side).power);
	});
	it('a fallen healer restores active and benched family members and the oracle disables the KO move', () => {
		const [p, q, a] = start([mercy, fate, oil], undefined, true);
		a.status = 'par';
		fall(p, q);
		assert.equal(a.status, '');
		assert.equal(a.hp, 1400);
		assert.equal(p.side.pokemon[2].hp, 1400);
		a.hp = 1;
		battle.actions.runMove('tackle', q, 2);
		battle.faintMessages();
		assert.equal(q.volatiles.disable?.move, 'tackle');
	});
});
