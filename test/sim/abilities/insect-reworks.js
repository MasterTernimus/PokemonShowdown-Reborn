'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
describe('Insect abilities and regional moves', () => {
	let b;
	const dummy = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle'] };
	function start(species, ability, doubles = false) {
		const item = species.startsWith('Scolipede') ? 'Scolipite' : '';
		const moves = item ? ['pinmissile', 'poisonjab', 'megahorn'] : ['bugbuzz', 'thunderbolt'];
		b = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [
			[{ species, item, ability, moves }, dummy, dummy], [dummy, dummy, dummy],
		]);
		b.makeChoices('team 123', 'team 123');
		for (const s of b.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4000;
		b.randomChance = (n, d) => n >= d;
		return [b.p1.active[0], b.p2.active[0]];
	}
	afterEach(() => { b?.destroy(); b = null; });
	it('keeps the new passives functional before evolving', () => {
		const [p, q] = start('Scolipede', 'Barbed Charge');
		p.hp = 1000;
		assert.equal(b.runEvent('ModifyAtk', p, q, Dex.getActiveMove('megahorn'), 100), 150);
		b.randomChance = () => true;
		b.actions.runMove('tackle', q, 1);
		assert.equal(q.status, 'psn', b.log.slice(-7).join(' '));
		b.actions.runMove('poisonjab', p, 1);
		assert(q.volatiles.healblock);
	});
	it('keeps the promoted moves and the event-only source distinct', () => {
		const { Gen8Gen9NatDexLearnsets } = require('../../../dist/data/natdex-gen8-gen9-learnsets');
		const { Gen9MoveLearnsetExclusions } = require('../../../dist/sim/dex-species');
		for (const [id, data] of Object.entries(Gen8Gen9NatDexLearnsets)) {
			const s = Dex.species.get(id);
			if (!(s.num >= 810 && s.num <= 1025 || /hisui|galar/.test(id)) || s.battleOnly || s.isMega || !s.exists) continue;
			const pool = Dex.species.getMovePool(id);
			for (const [move, sources] of Object.entries(data.learnset || {})) {
				if (move === 'terablast' || Gen9MoveLearnsetExclusions[id]?.includes(move)) continue;
				if (sources.some(src => /^[89][LMTE]/.test(src))) assert(pool.has(Dex.moves.get(move).id), id + '/' + move);
			}
		}
		assert(!Dex.species.getLearnsetData('sinisteaantique').learnset.celebrate.includes('9M'));
	});
	for (const doubles of [false, true]) {
		it('Power Cell attacks and supplies Battery once, doubles=' + doubles, () => {
			const [p, q] = start('Charjabug', 'Shield Dust', doubles);
			const m = Dex.getActiveMove('bugbuzz');
			b.runEvent('ModifyMove', p, q, m, m);
			assert.equal(m.overrideOffensiveStat, 'atk');
			for (const ally of p.side.active) assert.equal(b.runEvent('BasePower', ally, q, m, 100), 130);
			p.boosts.spa = 3;
			const n = Dex.getActiveMove('thunderbolt');
			b.runEvent('ModifyMove', p, q, n, n);
			assert(!n.overrideOffensiveStat);
		});
		it('upgrades Bug Buzz with native PP, sound and screen breaking, doubles=' + doubles, () => {
			const [p, q] = start('Vikavolt', 'Speed Boost', doubles);
			assert.equal(p.isGrounded(), null);
			assert.equal(p.getMoves()[0].move, 'Resonance Cannon');
			const pp = p.moveSlots[0].pp;
			q.side.addSideCondition('lightscreen', q);
			b.actions.runMove('bugbuzz', p, 1);
			assert.equal(p.lastMoveUsed.name, 'Resonance Cannon');
			assert.equal(p.lastMoveUsed.basePower, 105);
			assert(p.lastMoveUsed.flags.sound);
			assert(!q.side.sideConditions.lightscreen);
			assert.equal(p.moveSlots[0].pp, pp - 1);
		});
		for (const ability of ['Speed Boost', 'Barbed Charge', 'Crimson Scorpion']) {
			it('only inherits the selected Scorpion path from ' + ability + ', doubles=' + doubles, () => {
				const [p, q] = start(doubles ? 'Scolipede-Azzy' : 'Scolipede', ability, doubles);
				const inherited = ability === 'Crimson Scorpion';
				assert(p.hasAbilityOrPassive('swarm') && p.hasAbilityOrPassive('poisonpoint'));
				assert(b.actions.runMegaEvo(p));
				assert.equal(p.ability, inherited ? 'crimsonbastion' : 'venombastion');
				assert.equal(p.hasAbility('crimsonscorpion'), inherited);
				assert.equal(p.hasAbility('longreach'), inherited);
				assert(p.hasAbility('barbedcharge'));
				assert.equal(p.getMoves()[0].move.includes('Snipe'), inherited);
				const m = Dex.getActiveMove('megahorn');
				b.runEvent('ModifyMove', p, q, m, m);
				assert(m.secondaries.some(s => s.status === 'psn' && s.chance === 30));
				q.setStatus('psn');
				b.actions.runMove('poisonjab', p, 1);
				assert(q.volatiles.healblock);
				assert.equal(p.baseAbility, p.ability);
			});
		}
	}
});
