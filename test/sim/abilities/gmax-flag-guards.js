'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('G-Max flag guards, family signatures and Ice revisions', () => {
	let b, p, q;
	const mon = (ability, species = 'Mew') => ({ species, ability, moves: ['splash'] });
	function start(guard, species = 'Mew', ability = 'No Ability', partner = '') {
		b = common.createBattle({ gameType: partner ? 'doubles' : 'singles' }, [
			[mon(ability, species), mon('No Ability')], [mon(guard), mon(partner || 'No Ability')],
		]);
		p = b.p1.active[0];
		q = b.p2.active[0];
		for (const user of b.getAllActive()) user.hp = user.maxhp = user.baseMaxhp = 2400;
		b.randomizer = damage => damage;
	}
	afterEach(() => { b?.destroy(); b = null; });
	function hit(id, target = q, changes = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, changes);
		if (move.isMax) {
			if (!p.volatiles.dynamax) p.addVolatile('dynamax', p);
			move.isZOrMaxPowered = true;
			move.basePower = 130;
		}
		const before = target.hp;
		b.actions.useMove(move, p, { target });
		b.clearActiveMove();
		return before - target.hp;
	}
	it('Volt Siphon drains across foes, blocks recovery and weakens one paralyzed foe per turn', () => {
		start('No Ability', 'Chandelure-Aevian', 'Volt Siphon', 'No Ability');
		const other = b.p2.active[1];
		q.setStatus('par');
		other.setStatus('par');
		p.hp = 500;
		const loss = hit('shadowball', q, { secondaries: null });
		assert.equal(p.hp, 500 + Math.floor(loss / 3));
		assert.equal(q.boosts.spd, -1);
		assert(q.volatiles.soulsiphonblock);
		assert(b.log.some(line => line.includes('[from] ability: Volt Siphon')));
		hit('shadowball', other, { secondaries: null });
		assert.equal(other.boosts.spd, 0);
		hit('thunderbolt', other, { basePower: 1500 });
		assert.equal(p.hp, 900);
		b.actions.useMove('thunderbolt', q, { target: p });
		assert.equal(p.hp, 1500);
	});
	it('retains the attack families in active G-Max moves', () => {
		for (const id of ['drumsolo', 'stunshock', 'flareshock', 'resonance', 'echoresonance']) {
			const move = Dex.getActiveMove('gmax' + id);
			assert(move.flags.sound && move.flags.bypasssub, id);
		}
		assert(Dex.moves.get('gmaxfinalverdict').flags.slicing);
		assert(Dex.moves.get('gmaxspiritvolley').flags.bullet);
		assert(Dex.moves.get('gmaxdeathroll').flags.bite);
	});
	for (const [ability, id] of [
		['Soundproof', 'gmaxresonance'], ['Echo Fiend', 'gmaxresonance'], ['Wind Rider', 'gmaxwindrage'],
		['Wind Power', 'gmaxwindrage'], ['Sky Tyrant', 'gmaxwindrage'], ['Bulletproof', 'gmaxspiritvolley'],
	]) {
		it(ability + ' applies a single quarter reduction through Protect', () => {
			start(ability);
			const raw = Dex.getActiveMove(id);
			const opts = { onAfterHit: undefined };
			const normal = hit(id, q, { ...opts, flags: {} });
			const blocked = hit(id, q, opts);
			q.addVolatile('protect', q);
			const both = hit(id, q, opts);
			assert(raw.isMax && normal > 50 && blocked > 0 && Math.abs(blocked * 4 - normal) <= 2, [normal, blocked, both].join(','));
			assert.equal(both, blocked);
			assert.equal(q.boosts.spa, 0);
			assert.equal(q.boosts.atk, 0);
		});
	}
	it('keeps status and field payoffs while respecting type and ability immunities', () => {
		start('Soundproof');
		assert.equal(hit('hypervoice'), 0);
		assert(hit('gmaxresonance') > 0);
		assert(p.side.sideConditions.auroraveil);
		q.setType('Ground');
		assert.equal(hit('gmaxstunshock'), 0);
		assert.equal(q.status, '');
		q.setType('Normal');
		assert(hit('gmaxstunshock') > 0);
		assert.equal(q.status, 'par');
		q.setAbility('voltabsorb');
		assert(hit('gmaxstunshock') <= 0);
	});
	it('resolves each Spirit Volley target independently', () => {
		start('No Ability', 'Mew', 'No Ability', 'Bulletproof');
		const other = b.p2.active[1];
		const first = hit('gmaxspiritvolley');
		const next = other.maxhp - other.hp;
		assert(next > 0 && next < first / 4, [first, next].join(','));
	});
	it('offers immediate power without a mark or a recorded attack', () => {
		assert.equal(Dex.moves.get('severinggale').basePower, 90);
		assert.equal(Dex.moves.get('stolenidentity').basePower, 95);
	});
	it('cleanses a paralyzed partner with Mercy debt', () => {
		start('No Ability', 'Audino', 'False Memories', 'No Ability');
		const ally = b.p1.active[1];
		ally.hp = 1200;
		ally.setStatus('par');
		hit('healpulse', ally);
		assert.equal(ally.hp, 2400);
		assert.equal(ally.status, '');
	});
	it('Twin Scoops retains Competitive and sets Mist once per entry', () => {
		start('No Ability', 'Vanilluxe', 'Twin Scoops');
		b.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.spa, 2);
		hit('icebeam');
		assert.equal(p.side.sideConditions.mist.duration, 5);
		p.side.removeSideCondition('mist');
		hit('icebeam');
		assert(!p.side.sideConditions.mist);
	});
	it('Floe Hunter rewards one physical Ice hit while injured', () => {
		start('No Ability', 'Beartic', 'Floe Hunter');
		hit('iceshard');
		p.hp = 1000;
		hit('icebeam');
		assert.equal(p.hp, 1000);
		hit('iceshard');
		hit('iceshard');
		assert.equal(p.hp, 1400);
	});
});
