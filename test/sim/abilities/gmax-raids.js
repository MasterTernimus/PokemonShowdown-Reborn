'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { raidRoles, chargeRaid, tickRaids, raidSecondary, raidPower, raidResistance } = require('../../../dist/sim/gmax-raid');
const { getGigantamaxSignature } = require('../../../dist/sim/gigantamax');

describe('Gigantamax raid classes', () => {
	let b;
	afterEach(() => b?.destroy());
	function setup(species, doubles = false) {
		const mon = (name, ability = 'No Ability') => ({ species: name, ability, moves: ['tackle', 'splash'] });
		const s = Dex.species.get(species);
		b = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [
			[mon(species, s.abilities[0]), mon('Mew'), mon('Clefairy')],
			[mon('Blissey'), mon('Snorlax'), mon('Chansey')],
		]);
		b.makeChoices('team 123', 'team 123');
		const p = b.p1.active[0];
		if (p.species.id !== s.id) p.formeChange(species, null, true);
		p.setAbility(s.abilities[0]);
		p.canGigantamax = getGigantamaxSignature(Dex, s);
		if (!p.volatiles.dynamax) p.addVolatile('dynamax');
		b.field.terrain = b.field.weather = b.field.auraField = '';
		for (const side of b.sides) for (const m of side.pokemon) m.hp = m.maxhp = m.baseMaxhp = 4000;
		return [p, ...b.p2.active];
	}
	function hit(p, q, id = 'tackle', options = {}) {
		const move = { ...Dex.getActiveMove(id), accuracy: true, willCrit: false, ...options };
		b.actions.useMove(move, p, { target: q });
		b.clearActiveMove();
		return p.lastMoveUsed;
	}
	function turn() {
		tickRaids(b);
		b.turn++;
	}

	it('assigns all 42 forms including cosmetic and regional variants exactly once', () => {
		const ids = Dex.species.all().filter(s => s.forme.includes('Gmax')).map(s => s.id);
		assert.deepEqual([...raidRoles.keys()].sort(), ids.sort());
		assert.deepEqual(['ravager', 'titan', 'overlord'].map(role =>
			[...raidRoles.values()].filter(r => r === role).length), [13, 13, 16]);
	});
	for (const [id, role] of raidRoles) {
		it('announces the signature attack once for ' + id, () => {
			const [p, q] = setup(id, true);
			const signature = Dex.moves.get(p.canGigantamax);
			assert.equal(typeof signature.onUseMoveMessage, 'function', signature.name);
			const lines = [];
			signature.onUseMoveMessage.call({ add: (tag, text) => lines.push('|' + tag + '|' + text) });
			assert.equal(lines.length, 1);
			assert.match(lines[0], /^\|-message\|[^|]+!$/);
			const start = b.log.length;
			hit(p, q, signature.id);
			const log = b.log.slice(start);
			assert.equal(log.filter(line => line === lines[0]).length, 1, log.join('\n'));
			const moveIndex = log.findIndex(line => line.startsWith('|move|') && line.includes('|' + signature.name + '|'));
			assert(moveIndex >= 0 && moveIndex < log.indexOf(lines[0]));
		});
		it('initializes and awakens ' + id, () => {
			const [p, q] = setup(id);
			assert.equal(p.m.raid.role, role);
			assert(!q.m.raid);
			assert.equal(p.m.raid.charge, 0);
			chargeRaid(p, 3);
			assert.equal(p.m.raid.turns, 3);
			assert.equal(p.m.raid.barrier, role === 'titan' ? 250 : 0);
			assert(b.log.some(line => line.includes('|Raid|[role] ' + role)));
		});
	}

	it('announces a spread G-Max use once, and leaves ordinary Max attacks alone', () => {
		const [p, q, other] = setup('Charizard-Gmax', true);
		const announcements = () => b.log.filter(line => line.includes('the horizon caught fire')).length;
		hit(p, q, 'maxflare');
		assert.equal(announcements(), 0);
		const hp = q.hp;
		hit(p, q, 'gmaxwildfire', { target: 'allAdjacentFoes', basePower: 100 });
		assert(q.hp < hp && other.hp < other.maxhp);
		assert.equal(announcements(), 1);
	});
	it('charges the actual transformation and persists through a switch', () => {
		b = common.createBattle({ formatid: 'gen9mistyfieldadrienn' }, [[
			{ species: 'Charizard', gigantamax: true, moves: ['ember'] }, { species: 'Mew', moves: ['splash'] },
		], [{ species: 'Blissey', moves: ['splash'] }]]);
		b.makeChoices('team 12', 'team 1');
		const p = b.p1.active[0];
		assert(!p.m.raid);
		b.makeChoices('move 1 dynamax', 'move 1');
		assert.equal(b.log.filter(line => line.includes('the horizon caught fire')).length, 1);
		assert.equal(p.m.raid.charge, 1);
		b.makeChoices('switch 2', 'move 1');
		b.makeChoices('switch 2', 'move 1');
		assert.equal(p.m.raid.charge, 1);
		assert.equal(b.p1.active[0], p);
		b.makeChoices('move 1', 'move 1');
		assert.equal(p.m.raid.charge, 2);
	});

	it('counts a multihit once, ignores blocked hits, and enforces 3 active and 3 resting turns', () => {
		const [p, q] = setup('Machamp-Gmax');
		p.addVolatile('protect');
		hit(q, p);
		assert.equal(p.m.raid.charge, 0);
		p.removeVolatile('protect');
		hit(q, p, 'doubleslap', { multihit: 5 });
		assert.equal(p.m.raid.charge, 1);
		assert(q.volatiles.raidmark);
		hit(q, p);
		hit(q, p);
		assert.equal(p.m.raid.turns, 3);
		for (const turns of [2, 1, 0]) {
			turn();
			assert.equal(p.m.raid.turns, turns);
		}
		for (const rest of [3, 2, 1]) {
			assert.equal(p.m.raid.cooldown, rest);
			hit(q, p);
			assert.equal(p.m.raid.charge, 0);
			turn();
		}
		hit(q, p);
		assert.equal(p.m.raid.charge, 1);
	});
	it('counts one direct signature hit per foe on Syrupfall', () => {
		const [p, q] = setup('Dipplin-Gmax', true);
		hit(p, q, 'gmaxsyrupfall');
		assert.equal(p.m.raid.charge, 2, b.log.slice(-16).join('\n'));
	});
	it('only charges once for a multi-hit signature and preserves both Urshifu packages', () => {
		const [p, q] = setup('Urshifu-Rapid-Strike-Gmax');
		assert(p.hasAbility('quickfeet') && p.hasAbility('unseenfist'));
		hit(p, q, 'gmaxrapidflow', { multihit: 3, basePower: 35 });
		assert.equal(p.m.raid.charge, 1);
		b.destroy();
		const [u] = setup('Urshifu-Gmax');
		assert(u.hasAbility('guts') && u.hasAbility('unseenfist'));
	});
	it('enrages once even on cooldown, clears only penalties, and spends the marked purge once', () => {
		const [p, q] = setup('Machamp-Gmax');
		p.m.raid.cooldown = 2;
		p.boosts.spa = -1;
		p.boosts.atk = 1;
		p.hp = 2000;
		hit(q, p);
		assert(p.m.raid.enraged);
		assert.equal(p.boosts.spa, 0);
		assert.equal(p.boosts.atk, 1);
		q.boosts.def = 4;
		q.boosts.spe = -2;
		const m = hit(p, q);
		assert(m.ignoreScreens);
		assert.equal(q.boosts.def, 0);
		assert.equal(q.boosts.spe, -2);
		q.boosts.def = 3;
		hit(p, q);
		assert.equal(q.boosts.def, 3);
		assert.equal(raidPower(p, q, Dex.getActiveMove('gmaxchistrike')), 1);
		turn();
		assert.equal(raidPower(p, q, Dex.getActiveMove('gmaxchistrike')), 1.2);
		hit(q, p);
		assert.equal(p.m.raid.turns, 2);
	});
	it('Titans only heal during Fortress when two distinct opponents damage HP', () => {
		const [p, q, t] = setup('Snorlax-Gmax', true);
		p.hp = 3000;
		chargeRaid(p, 3);
		hit(q, p, 'tackle', { damage: 100 });
		hit(t, p, 'tackle', { damage: 100 });
		turn();
		assert.equal(p.hp, 3000);
		assert.equal(p.m.raid.barrier, 50);
		hit(q, p, 'tackle', { damage: 300 });
		hit(q, p, 'tackle', { damage: 100 });
		turn();
		assert.equal(p.hp, 2650);
		hit(q, p, 'tackle', { damage: 100 });
		hit(t, p, 'tackle', { damage: 100 });
		turn();
		assert.equal(p.hp, 2575);
		assert.equal(p.m.raid.cooldown, 3);
		hit(q, p, 'tackle', { damage: 100 });
		hit(t, p, 'tackle', { damage: 100 });
		turn();
		assert.equal(p.hp, 2375);
	});
	it('Titan barrier takes damage before HP, stops drops, then passes through overflow', () => {
		const [p, q] = setup('Snorlax-Gmax');
		chargeRaid(p, 3);
		hit(q, p);
		assert.equal(p.hp, 4000);
		assert(p.m.raid.barrier > 0 && p.m.raid.barrier < 250);
		b.boost({ atk: -1 }, p, q, Dex.moves.get('growl'));
		assert.equal(p.boosts.atk, 0);
		p.m.raid.barrier = 1;
		hit(q, p);
		assert.equal(p.m.raid.barrier, 0);
		assert(p.hp < 4000);
		b.boost({ atk: -1 }, p, q, Dex.moves.get('growl'));
		assert.equal(p.boosts.atk, -1);
	});
	for (const move of ['behemothblade', 'behemothbash', 'dynamaxcannon']) {
		it(move + ' deals double damage to a barrier exactly once', () => {
			const [p, q] = setup('Snorlax-Gmax');
			chargeRaid(p, 3);
			b.randomizer = d => d;
			const options = { type: 'Normal', basePower: 50 };
			hit(q, p, move, options);
			const special = 250 - p.m.raid.barrier;
			p.m.raid.barrier = 250;
			hit(q, p, move, { ...options, id: 'tackle' });
			const normal = 250 - p.m.raid.barrier;
			assert(normal && Math.abs(special - 2 * normal) <= 2, special + ' vs ' + normal);
		});
	}
	it('Last Bastion cleanses ailments and allows critical hits even while shielded', () => {
		const [p, q] = setup('Snorlax-Gmax');
		p.hp = 1600;
		p.setStatus('psn', q);
		p.addVolatile('leechseed', q);
		hit(q, p);
		assert.equal(p.m.raid.barrier, 400);
		assert(!p.volatiles.leechseed && !p.status);
		hit(q, p, 'tackle', { willCrit: true });
		assert(b.log.some(line => line.startsWith('|-crit|')));
		p.m.raid.barrier = 0;
		hit(q, p, 'tackle', { willCrit: true });
		assert(b.log.some(line => line.startsWith('|-crit|')));
	});
	it('Overlord strips opposing screens and boosts, applies Heal Block once and lowers the stronger offense', () => {
		const [p, q, t] = setup('Venusaur-Gmax', true);
		assert.equal(raidSecondary(p, 50), 60);
		assert.equal(raidSecondary(p, 60), 60);
		q.side.addSideCondition('reflect', q);
		q.side.addSideCondition('tailwind', q);
		t.boosts.atk = 3;
		t.boosts.spa = 2;
		t.boosts.def = 2;
		t.boosts.spe = 1;
		p.hp = 1800;
		hit(q, p);
		assert(p.m.raid.enraged);
		assert(!q.side.sideConditions.reflect && q.side.sideConditions.tailwind);
		assert.equal(t.boosts.atk, 0);
		assert.equal(t.boosts.spa, 0);
		assert.equal(t.boosts.def, 2);
		assert.equal(t.boosts.spe, 1);
		hit(p, q, 'gmaxvinelash', { basePower: 60 });
		assert.equal(q.volatiles.healblock.duration, 2);
		assert.equal(q.boosts.spa, -1);
		q.removeVolatile('healblock');
		turn();
		hit(p, q, 'gmaxvinelash', { basePower: 60 });
		assert(!q.volatiles.healblock);
		assert.equal(q.boosts.spa, -1);
		assert.equal(q.boosts.atk, 0);
		for (let i = 0; i < 5; i++) turn();
		chargeRaid(p, 3);
		hit(p, q, 'gmaxvinelash', { basePower: 60 });
		assert.equal(q.boosts.spa + q.boosts.atk, -2);
	});
	it('tracks successful status healing once a turn separately from Golden Tyrant confusion', () => {
		const [p, q, t] = setup('Meowth-Gmax', true);
		assert(p.hasAbility('technician') && p.hasAbility('unnerve'));
		p.hp = 2000;
		q.setStatus('psn', p);
		t.setStatus('brn', p);
		assert.equal(p.hp, 2125);
		q.addVolatile('confusion', p);
		t.addVolatile('confusion', p);
		assert.equal(p.hp, 2625);
	});
	it('gives Pikachu exactly one charge for Lightning Rod', () => {
		const [p, q] = setup('Pikachu-Gmax');
		hit(q, p, 'thunderbolt');
		assert.equal(p.hp, 4000);
		assert.equal(p.boosts.spa, 1);
		assert.equal(p.m.raid.charge, 1);
	});
	it('recycles the last eaten Berry on Fortress and doubles Appletun Berry healing', () => {
		const [p] = setup('Snorlax-Gmax');
		p.setItem('oranberry');
		p.hp = 3000;
		p.eatItem();
		chargeRaid(p, 3);
		assert.equal(p.item, 'oranberry');
		b.destroy();
		const [a] = setup('Appletun-Gmax');
		a.hp = 3000;
		chargeRaid(a, 3);
		a.m.raid.barrier = 200;
		a.setItem('oranberry');
		a.eatItem();
		assert.equal(a.hp, 3020);
		assert.equal(a.m.raid.barrier, 250);
		a.setItem('oranberry');
		a.eatItem();
		assert.equal(a.m.raid.barrier, 250);
	});
	it('repairs Liquid Fortress and retains the existing component effects', () => {
		const [p, q] = setup('Melmetal-Gmax');
		assert(p.hasAbility('sheerforce') && p.hasAbility('heatproof'));
		chargeRaid(p, 3);
		p.m.raid.barrier = 200;
		const strike = () => hit(q, p, 'metalclaw', { damage: 50, secondaries: null });
		strike();
		assert.equal(p.m.raid.barrier, 250);
		strike();
		assert.equal(p.m.raid.barrier, 200);
		turn();
		strike();
		assert.equal(p.m.raid.barrier, 250);
		turn();
		p.m.raid.barrier = 20;
		strike();
		assert.equal(p.m.raid.barrier, 0);
		assert.equal(p.hp, 3970);
	});
	for (const count of [3, 4]) {
		it('uses one reduction per player in ' + count + '-player FFAs', () => {
			const teams = Array.from({ length: count }, () => [
				{ species: 'Mew', ability: 'No Ability', moves: ['swift'] },
			]);
			b = common.createBattle({ formatid: 'gen9freeforall' + count + 'pwatersurface' }, teams);
			b.makeChoices(...teams.map(() => 'team 1'));
			const [p, first, second, third] = b.sides.map(side => side.active[0]);
			p.formeChange('Snorlax-Gmax', null, true);
			p.addVolatile('dynamax');
			p.hp = p.maxhp = p.baseMaxhp = 4000;
			const damage = source => {
				const hp = p.hp;
				hit(source, p, 'swift', { target: 'normal', damage: 40 });
				return hp - p.hp;
			};
			assert.equal(damage(first), 40);
			assert.equal(damage(second), 30);
			assert.equal(damage(third || second), third ? 24 : 30);
			assert.equal(p.m.raid.turns, 3);
			turn();
			assert.equal(p.hp, 4000);
		});
	}
	it('does not charge on weather, substitute damage, or a lethal hit', () => {
		const [p, q] = setup('Machamp-Gmax');
		b.damage(50, p, q, b.dex.conditions.get('sandstorm'));
		p.addVolatile('substitute');
		hit(q, p);
		assert.equal(p.m.raid.charge, 0);
		p.removeVolatile('substitute');
		p.hp = 1;
		hit(q, p);
		assert(!p.hp && !p.m.raid.spent);
	});
	it('applies Titan protection across one whole super-effective attack only once per battle across switches', () => {
		const [p, q] = setup('Snorlax-Gmax');
		b.randomizer = d => d;
		const hp = p.hp;
		hit(q, p, 'ember', { multihit: 2, secondaries: null });
		const first = hp - p.hp;
		assert.equal(p.m.raid.guard, false);
		const next = p.hp;
		hit(q, p, 'ember', { multihit: 2, secondaries: null });
		assert(Math.abs(first - (next - p.hp) * 0.9) <= 2);
		b.makeChoices('switch 3', 'move 2');
		b.makeChoices('switch 3', 'move 2');
		assert(!p.m.raid.guard);
	});
	it('checks marks against the attacker and expires them after the following turn', () => {
		const [p, q, t] = setup('Machamp-Gmax', true);
		b.randomizer = d => d;
		hit(q, p);
		q.boosts.def = 6;
		assert(q.volatiles.raidmark && !t.volatiles.raidmark);
		const hp = q.hp;
		hit(p, q);
		const marked = hp - q.hp;
		b.fieldEvent('Residual');
		b.turn++;
		assert(q.volatiles.raidmark);
		b.fieldEvent('Residual');
		assert(!q.volatiles.raidmark);
		const next = q.hp;
		hit(p, q);
		assert(marked > (next - q.hp) * 2);
	});
	it('heals a Ravager only once per KO turn', () => {
		const [p, q, t] = setup('Machamp-Gmax', true);
		chargeRaid(p, 3);
		assert.equal(raidPower(p, q, Dex.getActiveMove('tackle')), 1.1);
		assert(!hit(p, q, 'tackle').ignoreScreens);
		assert.equal(raidPower(p, q, Dex.getActiveMove('gmaxchistrike')), 1);
		turn();
		assert.equal(raidPower(p, q, Dex.getActiveMove('gmaxchistrike')), 1.2);
		p.hp = 2000;
		q.hp = t.hp = 1;
		hit(p, q, 'swift');
		assert.equal(p.hp, 2250);
	});
	it('reduces damage only from a statused enemy during Dominion', () => {
		const [p, q] = setup('Venusaur-Gmax');
		chargeRaid(p, 3);
		hit(q, p, 'swift', { damage: 100 });
		assert.equal(p.hp, 3900);
		q.setStatus('psn', q);
		hit(q, p, 'swift', { damage: 100 });
		assert.equal(p.hp, 3810);
		p.hp = 2000;
		hit(q, p, 'swift', { damage: 100 });
		assert(p.m.raid.enraged);
		hit(q, p, 'swift', { damage: 100 });
		assert.equal(p.hp, 1825);
	});
	it('uses the stronger FFA reduction and excludes Z-Moves from Raid Resistance', () => {
		const [p] = setup('Melmetal-Gmax');
		const { crossfireReduction } = require('../../../dist/sim/crossfire');
		for (const tier of [1, 2]) {
			const raid = raidResistance(p, Dex.getActiveMove('tackle'), tier);
			assert.equal(raid, tier === 1 ? 20 : 35);
			assert.equal(Math.max(crossfireReduction(p, tier), raid), tier === 1 ? 25 : 40);
			assert.equal(raidResistance(p, Dex.getActiveMove('breakneckblitz'), tier), 0);
		}
	});
});
