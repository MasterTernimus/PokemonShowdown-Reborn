'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { contribute } = require('../../../dist/data/pride-if');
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

	for (const doubles of [false, true]) {
		it('Mega Absol Z retains Fallen Smile charges, slicing drain and Last Wish in ' +
			(doubles ? 'doubles' : 'singles'), () => {
			const [p, q, a] = start([mon('Omen Edge', 'Absol-Mega-Z'), hunter, fire, oil, mercy, fate], undefined, doubles);
			assert(p.hasAbility('bloodstainedsmile'));
			assert(!p.hasAbility('sharpness'));
			if (doubles) hit(a, q);
			const before = p.hp;
			hit(p, q, 'slash', { willCrit: true });
			const bank = smileHistory(p.side);
			assert.equal(bank.count, doubles ? 3 : 1);
			assert(p.hp > before + (doubles ? 0 : 200));
			fall(p, q);
			assert(bank.critical);
			assert(bank.wishes.includes('smile'));
			assert.equal(bank.count, doubles ? 4 : 3);
			if (doubles) {
				assert(a.m.smileDisplay.includes('[critwish] 1'));
				hit(a, q);
				assert(a.m.smileDisplay.includes('[critwish] 0'));
			}
		});
	}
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
	it('keeps two Revisions and heals only active members and respects immunity even with three distinct paths', () => {
		const [p, q, ally] = start([hero, armor, ice], [mon('Levitate')]);
		revise(p, 5);
		p.boosts.def = -1;
		const first = hit(p, q, 'earthquake');
		assert(!first.ignoreAbility && first.ignoreScreens && first.ignorePositiveDefensive);
		assert.equal(q.hp, 1000);
		assert.equal(p.side.revisions.count, 5);
		hit(p, q);
		assert.equal(p.hp, 1400);
		assert.equal(ally.hp, 1000);
		assert.equal(p.boosts.def, 0);
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.side.revisions.count, 2);
		battle.turn++;
		revise(p, 3);
		hit(p, q);
		assert.equal(p.hp, 1600);
		assert.equal(ally.hp, 1000);
		assert.equal(p.side.revisions.count, 2);
	});
	it('earns one per loss and only starts protecting at three', () => {
		const [p, q, a] = start([hero, armor, ice, plain], undefined, true);
		const base = () => battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100);
		const normal = base();
		fall(a, q);
		assert.equal(p.side.revisions.count, 1);
		assert.equal(base(), normal);
		const b = p.side.pokemon[2];
		swap(b, 1);
		fall(b, q);
		assert.equal(p.side.revisions.count, 2);
		assert.equal(base(), normal);
		revise(p);
		assert.equal(base(), Math.round(normal * 0.9));
		battle.fieldEvent('Residual');
		assert.equal(p.hp, 1000);
	});
	it('Empty Library heals the active partner and only reads one offensive page per entry', () => {
		const [p, q, a] = start([library, hero, armor], undefined, true);
		a.hp = 200;
		p.side.pokemon[2].hp = 1;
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
	it('Endless Pursuit saves once after cashing out; Sanctuary leaves Safeguard off', () => {
		const [p, q, a] = start([mon('Endless Pursuit'), armor], undefined, true);
		revise(p, 5);
		hit(p, q);
		battle.damage(4000, p, q, Dex.getActiveMove('tackle'));
		assert.equal(p.hp, 1);
		revise(a, 3);
		hit(a, q);
		assert(!a.side.sideConditions.safeguard);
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
	for (const doubles of [false, true]) {
		describe(doubles ? 'Doubles Obsession' : 'Singles Obsession', () => {
			it('shares a single Last Wish even when losing two roles, with independent Last Smile', () => {
				const [p, q, a] = start([blade, blade, mercy, oil], undefined, doubles);
				const healer = p.side.pokemon[2];
				fall(p, q);
				assert.equal(smileHistory(p.side).wishes.length, 0);
				if (!doubles) swap(a);
				fall(a, q);
				assert.deepEqual(smileHistory(p.side).wishes, ['smile']);
				swap(healer);
				fall(healer, q);
				assert.deepEqual(smileHistory(p.side).wishes, ['smile']);
				assert(smileHistory(p.side).last);
			});
			it('counts one charge per attacking member per turn', () => {
				const [p, q] = start([fire, blade], undefined, doubles);
				q.addVolatile('protect');
				hit(p, q);
				assert(!smileHistory(p.side).count);
				q.removeVolatile('protect');
				hit(p, q, 'doublekick');
				assert.equal(smileHistory(p.side).count, 1);
				hit(p, q, 'heatwave');
				assert.equal(smileHistory(p.side).count, 1);
				assert(!p.volatiles.obsessioncharge && !p.volatiles.obsessionguard);
				battle.destroy();
				const [one, two] = start([fire, fire], undefined, doubles);
				hit(one, two);
				assert.equal(one.m.obsession, 1);
				assert(!smileHistory(one.side).count);
			});
			it('cannot relight after five turns or bank charges during Great Fire', () => {
				const [p, q, a] = start(complete(fate, mercy), undefined, doubles);
				contribute(p, 3);
				battle.damage(3000, p, q, Dex.getActiveMove('tackle'));
				assert.equal(p.hp, 0);
				assert(!smileHistory(p.side).guardSpent);
				contribute(p);
				if (!doubles) swap(a);
				const tick = () => battle.fieldEvent('Residual');
				tick();
				assert.equal(a.hp, doubles ? 1600 : 1300);
				tick();
				tick();
				tick();
				tick();
				assert(!p.side.sideConditions.greatfire);
				contribute(a, 6);
				assert(!p.side.sideConditions.greatfire);
				battle.damage(3000, a, q, Dex.getActiveMove('tackle'));
				assert.equal(a.hp, 0);
			});
			it('gives new opponents Oil and Hunt once and removes temporary marks on expiry', () => {
				const [p, q] = start(complete(mercy, hunter, oil), undefined, doubles);
				contribute(p, 6);
				assert(q.volatiles.oildelivery && q.volatiles.hunted);
				const power = () => battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove('tackle'), 100);
				assert.equal(power(), 150);
				hit(p, q);
				assert.equal(power(), 120);
				assert(!q.volatiles.oildelivery);
				const other = q.side.pokemon[2];
				swap(other);
				assert(other.volatiles.oildelivery && other.volatiles.hunted);
				swap(q);
				assert(!q.volatiles.oildelivery && q.volatiles.hunted);
				for (let i = 0; i < 5; i++) battle.fieldEvent('Residual');
				assert(!q.volatiles.hunted);
				assert.equal(power(), 100);
			});
			it('inherits crit and burn from fallen roles, honors immunity and never stacks the solo bonus', () => {
				const [p, q, a] = start(complete(fire, blade, fate), undefined, doubles);
				const survivor = p.side.pokemon[2];
				fall(p, q);
				if (!doubles) swap(a);
				fall(a, q);
				swap(survivor);
				const move = Dex.getActiveMove('tackle');
				assert.equal(battle.runEvent('ModifyCritRatio', survivor, q, move, 1), 2);
				q.cureStatus();
				const original = battle.randomChance.bind(battle);
				battle.randomChance = (x, y) => x === 3 && y === 10 || original(x, y);
				hit(survivor, q);
				assert.equal(q.status, 'brn');
				q.cureStatus();
				q.setType('Fire');
				hit(survivor, q);
				assert.equal(q.status, '');
				assert.equal(survivor.boosts.atk, 0);
			});
			it('never adds extra credit for crits, low HP or a personal hunt', () => {
				const [p, q, a] = start(complete(blade, hunter), undefined, doubles);
				hit(p, q, 'tackle', { willCrit: true });
				assert.equal(smileHistory(p.side).count, 1);
				q.hp = 700;
				hit(p, q, 'tackle', { multihit: 3, damage: 10 });
				assert.equal(smileHistory(p.side).count, 1);
				if (!doubles) swap(a);
				hit(a, q, 'tackle', { multihit: 3, damage: 10 });
				assert.equal(smileHistory(p.side).count, 3);
				hit(a, q);
				assert.equal(smileHistory(p.side).count, 3);
			});
			it('does not charge from healing or curing injuries', () => {
				const [p, q, a] = start([mercy, blade], undefined, doubles);
				hit(p, doubles ? a : p, doubles ? 'healpulse' : 'recover');
				assert(!smileHistory(p.side).count);
				p.hp = p.maxhp; // Isolate the cure from Heal Bell's separate self-heal.
				a.status = 'par';
				hit(p, p, 'healbell');
				assert.equal(a.status, '');
				assert(!smileHistory(p.side).count);
				hit(p, p, 'healbell');
				assert(!smileHistory(p.side).count);
				hit(q, p);
			});
			it('predicts one repeat and reduces the next repeated enemy attack during the fire', () => {
				const [p, q, a] = start(complete(fate, blade), undefined, doubles);
				hit(q, p);
				hit(q, p);
				assert(!smileHistory(p.side).count);
				contribute(p, 5);
				if (!doubles) swap(a);
				hit(q, a);
				const hp = a.hp;
				hit(q, a);
				assert(Math.abs((hp - a.hp) - (1200 - hp) * 0.7) <= 1);
			});
		});
	}
	it('marks the targeted doubles slot for Written Fate and follows the replacement until impact', () => {
		const [p, q, ally, other] = start([mon('Predestined End', 'Delphox', ['futuresight']), mercy], undefined, true);
		battle.makeChoices('move futuresight 2, move splash', 'move splash, move splash');
		const marker = battle.log.filter(line => line.includes('|Pending Attack|'));
		assert.equal(marker.length, 1);
		assert.match(marker[0], /p2b: .*\|Pending Attack\|.*\[strike\] writtenfate\|\[due\] 2\|\[power\] 120/);
		assert(!q.side.slotConditions[0].futuremove);
		const replacement = other.side.pokemon[2];
		const hp = replacement.hp;
		battle.makeChoices('move futuresight 1, move splash', 'move splash, switch 3');
		assert(replacement.hp < hp);
		assert(!q.side.slotConditions[1].futuremove);
		assert(ally.m.smileDisplay && p.m.smileDisplay);
	});
	it('credits Written Fate only on impact, even when its caster is on the bench', () => {
		const [p, q, a] = start([fate, mercy]);
		hit(p, q, 'writtenfate');
		assert(!smileHistory(p.side).count);
		swap(a);
		battle.turn++;
		battle.fieldEvent('Residual');
		assert(q.hp < 1000);
		assert.equal(smileHistory(p.side).count, 1);
	});
	it('switching never earns a charge by itself', () => {
		const [p, q, a] = start([fire, blade, blade]);
		swap(a);
		assert(!smileHistory(p.side).count);
		hit(a, q);
		swap(p.side.pokemon[2]);
		assert.equal(smileHistory(p.side).count, 1);
		swap(a);
		hit(a, q);
		swap(p);
		assert.equal(smileHistory(p.side).count, 1);
		hit(p, q);
		// Incomplete teams stop at the marked-foe guard.
		assert.equal(smileHistory(p.side).count, 2);
		swap(a);
		assert.equal(smileHistory(p.side).count, 2);
	});
	it('keeps shared charges and refreshes the single badge on Mega Evolution', () => {
		const [p, q] = start([mon('World in Ashes', 'Houndoom'), blade]);
		hit(p, q);
		p.setItem('houndoominite');
		p.canMegaEvo = battle.actions.canMegaEvo(p);
		assert(battle.actions.runMegaEvo(p));
		assert.equal(smileHistory(p.side).count, 1);
		assert(p.m.smileDisplay.includes('[count] 1'));
		assert(!p.volatiles.obsessioncharge);
	});
	for (const doubles of [false, true]) {
		it('allows exactly one Great Fire for all six roles in ' + (doubles ? 'doubles' : 'singles'), () => {
			const [p, q] = start([fire, blade, mercy, oil, hunter, fate], undefined, doubles);
			const bank = smileHistory(p.side);
			contribute(p, 4);
			assert.equal(p.side.sideConditions.greatfire.remaining, 5);
			for (let i = 0; i < 5; i++) battle.fieldEvent('Residual');
			assert.equal(bank.count, 0);
			assert(!q.volatiles.hunted && !q.volatiles.oildelivery);
			q.hp = 1500;
			for (let i = 1; i <= 6; i++) {
				battle.turn++;
				hit(p, q, 'tackle', { damage: 20 });
			}
			swap(p.side.pokemon[2]);
			contribute(p, 4);
			assert.equal(bank.count, 0);
			assert(!p.side.sideConditions.greatfire);
		});
	}
	for (const order of ['hunt first', 'burn first', 'crit first']) {
		it('gives no bonus for the original trio with ' + order, () => {
			const [p, q, a] = start([hunter, order === 'crit first' ? blade : fire,
				order === 'crit first' ? fire : blade], undefined, true);
			const bank = smileHistory(p.side);
			if (order === 'hunt first') hit(p, q);
			if (order === 'crit first') hit(a, q, 'tackle', { willCrit: true });
			else q.setStatus('brn', a, Dex.moves.get('willowisp'));
			if (order !== 'hunt first') hit(p, q);
			assert.equal(bank.count, order === 'crit first' ? 2 : 1);
			assert(!battle.log.some(line => line.includes('hunt fed')));
		});
	}
	it('six members with duplicate roles cannot ignite even after repeated contributions', () => {
		const [p] = start([fire, blade, mercy, oil, hunter, hunter]);
		contribute(p, 6);
		for (let i = 0; i < 4; i++) battle.fieldEvent('Residual');
		contribute(p, 6);
		assert(!p.side.sideConditions.greatfire);
		assert.equal(smileHistory(p.side).count, 2);
	});
	// Exercise both action orders, duplicate roles and mixed-family teams.
	const smiles = [fire, blade, hunter, oil, mercy, fate];
	const complete = (...leads) => [...leads, ...smiles.filter(s => !leads.includes(s))];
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
		const [p, q, a] = start([ice, armor], undefined, true);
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
	it('earns one shared charge from a double spread follow-up and heals each member once', () => {
		const [p, q, a, b] = start(complete(fate, mercy), undefined, true);
		hit(p, q, 'swift');
		const h = q.hp;
		assert.equal(h, b.hp);
		assert.equal(p.hp, 1200);
		hit(a, q, 'swift');
		assert.equal(q.hp, b.hp);
		assert.equal(smileHistory(p.side).count, 3);
		assert.equal(p.hp, 1200);
		assert.equal(a.hp, 1200);
		assert.equal(battle.log.filter(line => line.includes('followed up on')).length, 1);
	});
	it('keeps marked protection without defense bypass without shared drain', () => {
		const [p, q, a] = start([blade, fire, hunter], undefined, true);
		const damage = () => battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100);
		const base = damage();
		contribute(p, 2);
		assert.equal(damage(), base);
		q.status = 'brn';
		assert.equal(damage(), 90);
		markHunt(a, q, true);
		assert.equal(damage(), 90);
		const attack = () => battle.actions.getDamage(p, q, Object.assign(Dex.getActiveMove('tackle'), { willCrit: false }));
		const normal = attack();
		q.boosts.def = 3;
		assert(attack() < normal);
		contribute(p);
		assert(attack() < normal);
		q.boosts.def = -1;
		assert(attack() > normal);
		contribute(p);
		const hp = p.hp;
		hit(p, q, 'tackle', { damage: 160 });
		assert.equal(p.hp, hp);
	});
	for (const doubles of [false, true]) {
		it('keeps only native slicing drain from four charges through Great Fire in ' +
			(doubles ? 'doubles' : 'singles'), () => {
			const [p, q] = start(complete(blade, fire), undefined, doubles);
			contribute(p, 4);
			assert.equal(p.hp, 1200); // First charge still heals the family.
			for (const stage of [4]) {
				assert.equal(smileHistory(p.side).count, stage);
				const before = p.hp;
				hit(p, q, 'tackle', { damage: 80 });
				assert.equal(p.hp, before);
				const hp = q.hp;
				hit(p, q, 'slash', { damage: 80 });
				assert.equal(p.hp, before + Math.floor((hp - q.hp) / 4));
			}
		});
	}
	it('the fire continues after the source faints and the last wish is held through a protected turn', () => {
		const [p, q, a] = start(complete(fire, mercy, blade), undefined, true);
		contribute(p, 4);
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
	it('allows a different role to follow up next turn once, even on a multi-hit move', () => {
		const [p, q, a, other] = start(complete(fate, mercy), undefined, true);
		hit(p, q);
		battle.turn++;
		hit(a, other);
		assert.equal(smileHistory(p.side).count, 2);
		hit(a, q, 'doublekick');
		hit(p, other);
		assert.equal(smileHistory(p.side).count, 4);
		assert.equal(battle.log.filter(line => line.includes('followed up on')).length, 1);
		battle.turn += 2;
		hit(p, other);
		assert.equal(smileHistory(p.side).count, 4);
	});
	it('allows a singles revenge follow-up after a KO', () => {
		const [p, q, a] = start(complete(fate, mercy));
		hit(p, q);
		fall(p, q);
		assert.equal(smileHistory(p.side).count, 3);
		swap(a);
		battle.turn++;
		hit(a, q);
		assert.equal(smileHistory(p.side).count, 4);
	});
	it('awards only the follow-up and each member’s hit', () => {
		const [lead, foe, next] = start(complete(fate, mercy));
		const bank = smileHistory(lead.side);
		hit(lead, foe);
		swap(next);
		assert.equal(bank.count, 1);
		hit(next, foe, 'doublekick');
		assert.equal(bank.count, 3);
		swap(lead);
		hit(lead, foe);
		assert.equal(bank.count, 3);
	});
	it('allows a role switch after a doubles spread follow-up on the same turn', () => {
		const [lead, foe, partner] = start(complete(fate, mercy, blade), undefined, true);
		const bank = smileHistory(lead.side);
		hit(lead, foe, 'swift');
		hit(partner, foe, 'swift');
		assert.equal(bank.count, 3);
		swap(lead.side.pokemon[2]);
		assert.equal(bank.count, 3);
		assert.equal(bank.comboTurn, battle.turn);
	});
	it('Fallen Smile rewards two active roles focusing the same foe once per turn', () => {
		const [p, q, a, b] = start(complete(fate, mercy), undefined, true);
		hit(p, q);
		hit(a, b);
		assert.equal(p.hp, 1200);
		hit(a, q);
		assert.equal(smileHistory(p.side).count, 3);
		assert.equal(p.hp, 1200);
		assert.equal(a.hp, 1200);
		hit(p, b);
		assert.equal(smileHistory(p.side).count, 3);
	});
	it('oil, cooperation and a loss share charges with a benched fire user', () => {
		const [p, q, a] = start(complete(oil, blade, fire), undefined, true);
		const h = p.side.pokemon[2];
		q.setStatus('brn', a, Dex.moves.get('willowisp'));
		hit(p, q);
		assert(q.volatiles.oildelivery);
		hit(a, q);
		assert.equal(smileHistory(p.side).count, 3);
		fall(a, q);
		assert.equal(smileHistory(p.side).count, 4);
		swap(h, 1);
		assert(!h.volatiles.thegreatfire);
		assert(smileHistory(p.side).critical);
		hit(h, q);
		assert(p.side.sideConditions.greatfire.shared);
		assert(!smileHistory(p.side).critical);
	});
	it('The Great Fire travels with the side, blocks burnt healing and hunted boosts, and expires', () => {
		const [p, q, a] = start(complete(fire, blade, hunter), [hero, plain]);
		revise(q, 2);
		q.hp = q.maxhp;
		q.setStatus('brn', p, Dex.moves.get('willowisp'));
		contribute(p, 4);
		assert.equal(q.side.revisions.count, 1);
		assert.equal(battle.heal(100, q, q), false);
		markHunt(p, q, true);
		battle.boost({ atk: 1, def: -1 }, q, q, Dex.moves.get('curse'));
		assert.equal(q.boosts.atk, 0);
		assert.equal(q.boosts.def, -1);
		swap(a);
		assert(p.side.sideConditions.greatfire);
		for (let i = 0; i < 5; i++) battle.fieldEvent('Residual');
		assert(!p.side.sideConditions.greatfire);
		assert.equal(battle.heal(100, q, q), 100);
	});
	it('Perfect Outcome shortens the fire once and the surviving Smile target hunts for two turns', () => {
		const [p, q] = start([hero, armor], complete(fire, blade));
		contribute(q, 4);
		revise(p, 5);
		hit(p, q);
		assert.equal(q.side.sideConditions.greatfire.remaining, 4);
		assert(huntedByAlly(q, p));
		for (let i = 0; i < 4; i++) battle.fieldEvent('Residual');
		battle.turn += 2;
		assert(!huntedByAlly(q, p));
	});
	it('the merchant oils both foes, the tamer cannot spend a second Wish and Last Smile fires once', () => {
		const [p, q, a, b] = start([oil, hunter, blade], undefined, true);
		const survivor = p.side.pokemon[2];
		survivor.status = 'par';
		survivor.hp = 500;
		fall(p, q);
		assert(q.volatiles.oildelivery && b.volatiles.oildelivery);
		swap(survivor);
		fall(a, q);
		assert.equal(survivor.hp, 1500);
		assert(!p.side.sideConditions.greatfire);
		assert.equal(survivor.boosts.atk, 1);
		assert.equal(survivor.status, '');
		battle.turn += 5;
		assert.deepEqual(smileHistory(p.side).wishes, ['merchant']);
	});
	it('Last Smile heals during shared fire and extends it once without solo recoil', () => {
		const [p, q, a] = start(complete(fire, blade, hunter), undefined, true);
		for (const member of p.side.pokemon.slice(3)) member.hp = 0;
		contribute(p, 4);
		fall(a, q);
		assert(p.side.sideConditions.greatfire.shared);
		assert(!p.volatiles.thegreatfire);
		p.hp = 300;
		swap(p.side.pokemon[2], 1);
		fall(p.side.active[1], q);
		assert.equal(p.hp, 1100);
		assert.equal(p.side.sideConditions.greatfire.remaining, 6);
		assert.equal(battle.heal(100, p, p), 100);
	});
	it('coordinates both families in the same doubles battle, resetting each turn', () => {
		const [p, q] = start([ice, library], complete(oil, mercy), true);
		for (const n of [1, 2]) {
			battle.makeChoices('move tackle 1, move tackle 1', 'move tackle 1, move tackle 1');
			assert.equal(p.side.revisions.count, 1);
			assert.equal(smileHistory(q.side).count, n === 1 ? 3 : 4);
			assert.equal(battle.log.filter(line => line.includes('followed up on')).length, 1);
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
	it('a fallen healer restores active and benched family members and the oracle cannot also spend Last Wish', () => {
		const [p, q, a] = start([mercy, fate, oil], undefined, true);
		contribute(p);
		a.hp = p.side.pokemon[2].hp = 1000;
		a.status = 'par';
		fall(p, q);
		assert.equal(a.status, '');
		assert.equal(a.hp, 1400);
		assert.equal(p.side.pokemon[2].hp, 1400);
		a.hp = 1;
		battle.actions.runMove('tackle', q, 2);
		battle.faintMessages();
		assert(!q.volatiles.disable);
		assert.deepEqual(smileHistory(p.side).wishes, ['healer']);
		assert(smileHistory(p.side).last);
	});
});
