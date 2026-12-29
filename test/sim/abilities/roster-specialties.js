'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Roster specialties', () => {
	let battle;
	const mon = (species, ability, moves = ['splash'], item) => ({ species, ability, moves, item });
	const dummy = mon('Mew', 'No Ability');
	afterEach(() => { battle?.destroy(); battle = null; });
	function start(a, b = dummy, partner, enemy) {
		battle = common.createBattle({ gameType: partner ? 'doubles' : 'singles' }, [
			partner ? [a, partner] : [a], partner ? [b, enemy || dummy] : [b],
		]);
		battle.randomizer = n => n;
		battle.randomChance = (n, d) => n >= d;
		for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 2400;
		return [battle.p1.active[0], battle.p2.active[0], battle.p1.active[1]];
	}
	function hit(id, user, target, extras = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, extras);
		battle.actions.useMove(move, user, { target });
		const result = user.lastMoveUsed;
		battle.clearActiveMove();
		return result;
	}
	for (const [species, passive] of [
		['Linoone', 'trailguard'], ['Corsola', 'reefguard'], ['Corsola-Reborn', 'reefguard'],
		['Qwilfish', 'quillguard'], ['Farfetchd', 'leekguard'], ['Vigoroth', 'vigorguard'],
	]) {
		it(species + ' keeps both Regional Guard defenses with or without an item', () => {
			const [p] = start(mon(species, 'No Ability'));
			assert.deepEqual(p.getPassives(), [passive]);
			for (const item of ['', 'eviolite']) {
				if (item) p.setItem(item);
				for (const stat of ['ModifyDef', 'ModifySpD']) {
					assert.equal(battle.runEvent(stat, p, null, null, 1000), 1500);
				}
			}
		});
	}
	it('Trail Guard keeps Gluttony for pinch Berries', () => {
		const [p] = start(mon('Linoone', 'Scrappy', ['splash'], 'Aguav Berry'));
		assert(p.hasAbilityOrPassive('gluttony'));
		p.hp = 1200;
		battle.makeChoices('move 1', 'move 1');
		assert.equal(p.item, '');
		assert(p.hp > 1200);
	});
	it('Withering Shell slows one special attacker even on a water field', () => {
		const [p, q] = start(mon('Corsola', 'Withering Shell'));
		battle.field.setTerrain('watersurfaceterrain', p);
		hit('tackle', q, p);
		assert(!q.side.getSideCondition('stealthrock'));
		hit('watergun', q, p, { multihit: 2 });
		assert.equal(q.boosts.spe, -1);
		battle.turn++;
		hit('watergun', q, p);
		assert.equal(q.boosts.spe, -2);
	});
	it('Reef Guard heals and cures status on switch', () => {
		battle = common.createBattle({}, [[mon('Corsola', 'Withering Shell'), dummy], [dummy]]);
		const p = battle.p1.active[0];
		p.hp = 1;
		p.setStatus('par');
		battle.makeChoices('switch 2', 'move 1');
		assert.equal(p.status, '');
		assert(p.hp > p.maxhp / 3);
	});
	it('Crawdaunt breaks screens only with a damaging Water or Dark hit', () => {
		const [p, q] = start(mon('Crawdaunt', 'Siege Claw'));
		assert.deepEqual(p.getPassives(), ['shellarmor']);
		q.side.addSideCondition('reflect', q);
		hit('icebeam', p, q);
		assert(q.side.getSideCondition('reflect'));
		const move = hit('crunch', p, q);
		assert(move.ignoreScreens && move.ignorePositiveDefensive);
		assert(!q.side.getSideCondition('reflect'));
	});
	it('Siege Claw rewards breaking a defense once, even through multiple screens and boosts', () => {
		const [p, q] = start(mon('Crawdaunt', 'Siege Claw'));
		const power = id => battle.runEvent('BasePower', p, q, Dex.getActiveMove(id), 100);
		assert.equal(power('surf'), 120);
		q.boosts.spd = 1;
		assert.equal(power('crunch'), 150);
		q.side.addSideCondition('reflect', q);
		q.side.addSideCondition('lightscreen', q);
		assert.equal(power('surf'), 150);
		assert.equal(power('icebeam'), 100);
	});
	for (const [species, ability] of [['Mew', 'Ultra Ego'], ['Lycanroc-Midnight', 'No Ability']]) {
		it('Ego Breaker blocks ' + species + ' boosts and reduces damage once', () => {
			const [p, q] = start(mon('Granbull', 'Ego Breaker'), mon(species, ability));
			const damage = () => battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100);
			assert.equal(damage(), 80);
			battle.boost({ atk: 1, spa: 1 }, q, q, Dex.abilities.get('ultraego'));
			assert.equal(q.boosts.atk, 0);
			assert.equal(q.boosts.spa, 0);
			q.boosts.atk = 2;
			q.boosts.spa = -1;
			assert.equal(damage(), 80);
			hit('playrough', p, q);
			assert.equal(q.boosts.atk, 0);
			assert.equal(q.boosts.spa, -1);
		});
	}
	it('Ego Breaker respects allies and clears a boosted enemy with Ground', () => {
		const [p, q, r] = start(mon('Granbull', 'Ego Breaker'), dummy, dummy);
		q.boosts.spa = r.boosts.spa = 3;
		hit('earthquake', p, q);
		assert.equal(q.boosts.spa, 0);
		assert.equal(r.boosts.spa, 3);
	});
	for (const substitute of [false, true]) {
		it('Splinter Shell spins through Ghosts and heals once for hazards, Substitute ' + substitute, () => {
			const [p, q] = start(mon('Forretress', 'Caltrop Case'), mon('Gengar', 'No Ability'));
			if (substitute) hit('substitute', q, q);
			p.hp = 1000;
			p.side.addSideCondition('spikes', q);
			p.side.addSideCondition('stealthrock', q);
			hit('rapidspin', p, q);
			assert(!p.side.getSideCondition('spikes'));
			assert(!p.side.getSideCondition('stealthrock'));
			assert.equal(p.hp, 1400);
			hit('rapidspin', p, q);
			assert.equal(p.hp, 1400);
		});
	}
	for (const hp of [1000, 1800]) {
		it('Gulp Missile heals only once per turn at HP ' + hp, () => {
			const [p, q] = start(mon('Cramorant', 'No Ability'));
			p.hp = hp;
			for (let i = 0; i < 2; i++) {
				hit('surf', p, q);
				assert.equal(p.species.id, p.hp <= p.maxhp / 2 ? 'cramorantgorging' : 'cramorantgulping');
				const before = p.hp;
				hit('tackle', q, p, { damage: 100 });
				assert.equal(p.species.id, 'cramorant');
				assert.equal(p.hp, before - 100 + (i ? 0 : 300));
			}
		});
	}
	it('Corsola learns all four support moves', () => {
		const set = mon('Corsola', 'Withering Shell', ['chillingwater', 'muddywater', 'haze', 'helpinghand']);
		assert.equal(TeamValidator.get('gen9nofieldsinglesgame').validateTeam([set]), null);
	});
	it('Briar Hex heals from Grass and Ghost hits only', () => {
		const [p, q] = start(mon('Mismagius-Aevian', 'Briar Hex'));
		assert.deepEqual(p.getPassives(), ['levitate']);
		p.hp = 1000;
		hit('tackle', p, q);
		assert.equal(p.hp, 1000);
		hit('energyball', p, q, { damage: 100 });
		hit('shadowball', p, q, { damage: 100 });
		assert.equal(p.hp, 1040);
	});
	for (const aevian of [false, true]) {
		it('Mega Mismagius retains the correct third STAB, regional ' + aevian, () => {
			const [p, q] = start(mon(aevian ? 'Mismagius-Aevian' : 'Mismagius', 'No Ability', ['splash'], 'Dusk Stone'));
			assert.equal(battle.actions.canMegaEvo(p), 'Mismagius-Mega');
			assert(battle.actions.runMegaEvo(p));
			assert(hit(aevian ? 'energyball' : 'fairywind', p, q).forceSTAB);
			assert(!hit(aevian ? 'fairywind' : 'energyball', p, q).forceSTAB);
			hit('shadowball', p, q);
		});
	}
	it('Forge Heart recovers once across both hits of Double Iron Bash', () => {
		const [p, q] = start(mon('Melmetal', 'Forge Heart'));
		assert(p.hasAbilityOrPassive('ironfist'));
		p.hp = 1000;
		p.boosts.atk = -1;
		hit('doubleironbash', p, q);
		assert.equal(p.hp, 1200);
		assert.equal(p.boosts.atk, 0);
	});
	it('Oricorio heals with a dance and gains its passive', () => {
		const [p, q] = start(mon('Oricorio', 'Dance of Dawn'));
		p.hp = 1000;
		assert(p.hasAbilityOrPassive('idolslegacy'));
		hit('revelationdance', p, q);
		assert.equal(p.hp, 1300);
		hit('tackle', q, p);
	});
	it('Redline reverses Spin Out without boosting twice in a turn', () => {
		const [p, q] = start(mon('Revavroom', 'Redline'));
		hit('spinout', p, q);
		assert.equal(p.boosts.spe, 1);
		hit('poisonjab', p, q);
		assert.equal(p.boosts.spe, 1);
	});
	it('Sawk hits Ghosts through Scrappy and Throh gains Stamina', () => {
		const [p, q, r] = start(mon('Sawk', 'Sturdy'), mon('Gengar', 'No Ability'), mon('Throh', 'Turnabout'));
		hit('karatechop', p, q, { damage: 300 });
		assert(q.hp < 2400);
		hit('tackle', q, r);
		assert.equal(r.boosts.def, 1);
	});
	it('Relicanth heals a sixth once per entry after a weakness hit', () => {
		const [p, q] = start(mon('Relicanth', 'Relic Scale'));
		p.hp = 1800;
		hit('thunderbolt', q, p);
		assert.equal(p.hp, 2200 - q.lastDamage);
		const hp = p.hp;
		hit('thunderbolt', q, p);
		assert.equal(p.hp, hp - q.lastDamage);
	});
	it('Mutable Flesh moves to Dragalge, heals and adapts', () => {
		const [p, q] = start(mon('Dragalge', 'Mutable Flesh'));
		assert(!Object.values(Dex.species.get('Goodra').abilities).includes('Mutable Flesh'));
		p.hp = 1000;
		p.setStatus('par');
		const damage = () => battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('dragonpulse'), 100);
		hit('dragonpulse', q, p);
		assert(p.hp > 1000);
		assert.equal(p.status, '');
		assert.equal(damage(), 50);
	});
	for (const [response, attack] of [['counter', 'tackle'], ['mirrorcoat', 'watergun']]) {
		it('Wobbuffet traps and heals on successful ' + response, () => {
			const [p, q] = start(mon('Wobbuffet', 'Counterbalance', [response]), mon('Mew', 'No Ability', [attack]));
			p.hp = 1000;
			assert(q.trapped);
			hit(response, p, q);
			assert.equal(p.hp, 1000);
			battle.makeChoices('move 1', 'move 1');
			assert(q.hp < q.maxhp);
			assert(p.hp > 1000);
		});
	}
	it('Shuckle gets Sturdy and recovers a half-HP Berry on the next turn just once', () => {
		const [p] = start(mon('Shuckle', 'Berry Cask', ['splash'], 'Aguav Berry'));
		assert(p.hasAbilityOrPassive('sturdy'));
		p.hp = 1200;
		battle.makeChoices('move 1', 'move 1');
		assert.equal(p.item, '');
		battle.makeChoices('move 1', 'move 1');
		assert.equal(p.item, 'aguavberry');
		p.hp = 1000;
		battle.makeChoices('move 1', 'move 1');
		battle.makeChoices('move 1', 'move 1');
		assert.equal(p.item, '');
	});
	for (const count of [3, 4]) {
		it('Shared Anguish returns 60% once per turn in ' + count + '-player FFA', () => {
			const teams = Array.from({ length: count }, (_, i) => [i ? dummy : mon('Wobbuffet', 'Shared Anguish'), dummy]);
			battle = common.createBattle({ formatid: 'gen9freeforall' + count + 'pwatersurface' }, teams);
			battle.makeChoices(...teams.map(() => 'team 12'));
			battle.field.terrain = '';
			const p = battle.p1.active[0];
			const foe = battle.p2.active[0];
			const hp = foe.hp;
			hit('tackle', foe, p, { damage: 100 });
			hit('tackle', battle.p3.active[0], p, { damage: 100 });
			assert.equal(hp - foe.hp, 60);
		});
	}
	it('Riot Stance recharges and grants priority to Normal attacks', () => {
		const [p, q] = start(mon('Obstagoon', 'Riot Stance'));
		p.hp = 800;
		for (let i = 0; i < 2; i++) {
			p.addVolatile('obstruct');
			hit('tackle', q, p);
			assert.equal(battle.runEvent('ModifyPriority', p, q, Dex.getActiveMove('facade'), 0), 1);
			hit('facade', p, q);
			assert(!p.volatiles.riotstancecharge);
			p.removeVolatile('obstruct');
			battle.turn++;
		}
		assert.equal(p.hp, 1600);
	});
});
