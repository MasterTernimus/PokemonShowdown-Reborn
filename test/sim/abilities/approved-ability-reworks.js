'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Approved ability reworks', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(ability = 'No Ability', species = 'Mew', doubles = false) {
		const mon = (species, ability) => ({
			species,
			ability,
			moves: ['tackle', 'splash', 'bite', 'protect', 'recover', 'doubleedge', 'uturn'],
		});
		b = common.createBattle(
			{ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' },
			[
				[mon(species, ability), mon('Mew', 'No Ability'), mon('Mew', 'No Ability')],
				[mon('Mew', 'No Ability'), mon('Mew', 'No Ability'), mon('Mew', 'No Ability')],
			]
		);
		b.makeChoices('team 123', 'team 123');
		b.randomizer = x => x;
		return [b.p1.active[0], b.p2.active[0], b.p1.active[1]];
	}
	function use(p, q, id = 'tackle', patch = {}) {
		const m = Object.assign(
			Dex.getActiveMove(id),
			{ basePower: 20, accuracy: true, willCrit: false },
			patch
		);
		if (!p.moveSlots.some(s => s.id === m.id))
			p.moveSlots.push({
				move: m.name,
				id: m.id,
				pp: 99,
				maxpp: 99,
				target: m.target,
				disabled: false,
				used: false,
			});
		b.actions.runMove(m, p, p.getLocOf(q));
		return m;
	}
	function damage(p, q, id = 'tackle', patch = {}) {
		const m = Object.assign(
			Dex.getActiveMove(id),
			{ basePower: 60, accuracy: true, willCrit: false },
			patch
		);
		b.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, q);
		b.runEvent('ModifyMove', p, q, m, m);
		return b.actions.getDamage(p, q, m);
	}
	it('changes only approved species slots and passives; aliases resolve without duplicate abilities', () => {
		assert.deepEqual(Dex.species.get('donphan').abilities, {
			0: 'Technician',
			1: 'Rolling Fortress',
			H: 'Siege Tusks',
			S: 'Aevian Frost',
		});
		assert.deepEqual(Dex.species.get('donphan').passives, ['tuskarmor']);
		assert.deepEqual(Dex.species.get('donphanrejuv').passives, ['heatproof']);
		assert.deepEqual(Dex.species.get('donphanrejuv').abilities, { 0: 'Aevian Frost' });
		for (const id of ['scolipedemega', 'scolipedemegaazzy'])
			assert.deepEqual(Dex.species.get(id).passives, ['shellarmor']);
		assert.equal(Dex.abilities.get('armoredadvance').id, 'rollingfortress');
		assert.equal(Dex.abilities.get('trailbreaker').id, 'siegetusks');
		assert(!Dex.abilities.all().some(a => ['armoredadvance', 'trailbreaker'].includes(a.id)));
	});
	it('Rolling Fortress blocks recoil and own damaging defensive costs, but keeps offensive drops and opposing drops', () => {
		const [p, q] = setup('Rolling Fortress');
		const hp = p.hp;
		use(p, q, 'doubleedge');
		assert.equal(p.hp, hp);
		use(p, q, 'closecombat');
		assert.equal(p.boosts.def, 0);
		assert.equal(p.boosts.spd, 0);
		b.boost({ atk: -2 }, p, p, Dex.getActiveMove('superpower'));
		assert.equal(p.boosts.atk, -2);
		b.boost({ def: -1 }, p, q, Dex.getActiveMove('leer'));
		assert.equal(p.boosts.def, -1);
		const m = Dex.getActiveMove('earthquake');
		b.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, q);
		assert(!m.ignoreNegativeOffensive);
	});
	it('Siege Tusks has Mold Breaker and hazard protection but normal Ghost immunity to Rapid Spin', () => {
		const [p, q] = setup('Siege Tusks');
		q.setAbility('Levitate');
		const hp = q.hp;
		use(p, q, 'earthquake');
		assert(q.hp < hp);
		q.setType('Ghost');
		const hp2 = q.hp;
		p.side.addSideCondition('spikes', q);
		use(p, q, 'rapidspin');
		assert.equal(q.hp, hp2);
		assert(p.side.sideConditions.spikes);
		const own = p.hp;
		b.damage(20, p, q, b.dex.conditions.get('stealthrock'));
		assert.equal(p.hp, own);
		assert.equal(p.trySetStatus('psn', q, b.dex.conditions.get('toxicspikes')), false);
		b.boost({ spe: -1 }, p, q, b.dex.conditions.get('stickyweb'));
		assert.equal(p.boosts.spe, 0);
	});
	it('native Battle Armor provides full reduction, crit immunity, Fairy Tale entry and response once even when selected', () => {
		const [p, q] = setup('Battle Armor', 'Donphan');
		assert.equal(b.runEvent('CriticalHit', p, q, Dex.getActiveMove('tackle')), false);
		const got = damage(q, p);
		const passive = p.getPassives;
		p.getPassives = () => [];
		p.setAbility('No Ability');
		const normal = damage(q, p);
		assert(Math.abs(got - normal * 0.8) <= 1);
		p.getPassives = passive;
		p.setAbility('Battle Armor');
		b.field.terrain = 'fairytaleterrain';
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert.equal(p.boosts.def, 1);
		b.boost({ atk: -1 }, p, q, Dex.getActiveMove('growl'));
		assert.equal(p.boosts.def, 3);
	});
	it('Floe Hunter removes only physical Ice versus Water resistance and keeps Slush Rush', () => {
		const [p, q] = setup('Floe Hunter');
		q.setType('Water');
		const boosted = damage(p, q, 'icepunch');
		p.setAbility('No Ability');
		const ordinary = damage(p, q, 'icepunch');
		assert(Math.abs(boosted - 2 * ordinary) <= 1);
		p.setAbility('Floe Hunter');
		q.setType(['Water', 'Ice']);
		const dual = damage(p, q, 'icepunch');
		assert(Math.abs(dual * 2 - boosted) <= 1);
		q.setType('Water');
		const special = damage(p, q, 'icebeam');
		p.setAbility('No Ability');
		assert.equal(damage(p, q, 'icebeam'), special);
		p.setAbility('Floe Hunter');
		const speed = p.getStat('spe');
		b.field.setWeather('snow');
		assert.equal(p.getStat('spe'), speed * 2);
	});
	it('Headlong Resolve includes Reckless, ignores positive defense and preserves negative stages without recoil defense boosts', () => {
		const [p, q] = setup('Headlong Resolve');
		const normal = damage(p, q, 'doubleedge');
		q.boosts.def = 4;
		assert.equal(damage(p, q, 'doubleedge'), normal);
		q.boosts.def = -2;
		assert(damage(p, q, 'doubleedge') > normal);
		q.boosts.def = 0;
		p.setAbility('No Ability');
		assert(normal > damage(p, q, 'doubleedge'));
		p.setAbility('Headlong Resolve');
		use(p, q, 'doubleedge');
		assert.equal(p.boosts.def, 0);
		assert(p.hp < p.maxhp);
	});
	it('Scorch Sweep spends only when removing hazards, preserves use through restarts and resets on real entry', () => {
		const [p, q] = setup('Scorch Sweep');
		const hp = p.hp;
		use(p, q, 'doubleedge');
		assert.equal(p.hp, hp);
		assert(!p.m.scorchSweepUsed);
		p.side.addSideCondition('spikes', q);
		use(p, q, 'doubleedge');
		assert(p.m.scorchSweepUsed);
		assert(!p.side.sideConditions.spikes);
		b.singleEvent('Start', p.getAbility(), p.abilityState, p);
		p.side.addSideCondition('spikes', q);
		use(p, q, 'doubleedge');
		assert(p.side.sideConditions.spikes);
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert(!p.m.scorchSweepUsed);
		use(p, q, 'doubleedge');
		assert(!p.side.sideConditions.spikes);
	});
	it('Scorch Sweep ignores allies, Substitute-only hits and suppression', () => {
		const [p, q, ally] = setup('Scorch Sweep', 'Mew', true);
		p.side.addSideCondition('spikes', q);
		use(p, ally, 'doubleedge');
		assert(!p.m.scorchSweepUsed);
		q.addVolatile('substitute');
		use(p, q, 'doubleedge');
		assert(!p.m.scorchSweepUsed);
		q.removeVolatile('substitute');
		p.addVolatile('gastroacid');
		use(p, q, 'doubleedge');
		assert(!p.m.scorchSweepUsed);
	});
	it('Keen Hunt uses target-specific half-HP threshold, positive Defense only, and full Keen Eye', () => {
		const [p, q, ally] = setup('Keen Hunt', 'Mew', true),
			other = b.p2.active[1];
		q.hp = Math.floor(q.maxhp / 2);
		const normal = damage(p, q, 'rockslide');
		q.boosts.def = 4;
		assert.equal(damage(p, q, 'rockslide'), normal);
		other.boosts.def = 4;
		assert(damage(p, other, 'rockslide') < normal);
		q.boosts.def = -2;
		assert(damage(p, q, 'rockslide') > normal);
		b.boost({ accuracy: -1, spe: -1 }, p, q, Dex.getActiveMove('scaryface'));
		assert.equal(p.boosts.accuracy, 0);
		assert.equal(p.boosts.spe, -1);
		const m = Dex.getActiveMove('rockslide');
		b.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, q);
		assert(m.ignoreEvasion);
		assert.equal(m.accuracy, Dex.moves.get('rockslide').accuracy);
		assert(!p.getAbility().onModifyCritRatio);
	});
	it('Hyper Drill has one Power Drill component, no extra hits/Rock bonus and preserves positive-stage bypass', () => {
		const [p, q] = setup('Hyper Drill');
		const normal = damage(p, q, 'drillrun');
		q.boosts.def = 4;
		assert.equal(damage(p, q, 'drillrun'), normal);
		q.boosts.def = -2;
		assert(damage(p, q, 'drillrun') > normal);
		q.boosts.def = 0;
		const rock = damage(p, q, 'stoneedge');
		p.setAbility('No Ability');
		assert.equal(damage(p, q, 'stoneedge'), rock);
		p.setAbility('Hyper Drill');
		const m = use(p, q, 'drillrun');
		assert(!m.multihitType);
		p.getPassives = () => ['powerdrill'];
		assert.equal(damage(p, q, 'drillrun'), normal);
	});
	for (const field of [
		'',
		'rockyterrain',
		'mountainterrain',
		'snowymountainterrain',
		'caveterrain',
		'volcanicterrain',
	])
		it('Hyper Drill matches Power Drill on ' + (field || 'no field'), () => {
			const [p, q] = setup('Hyper Drill');
			b.field.terrain = field;
			const expected = damage(p, q, 'drillrun');
			p.setAbility('Power Drill');
			assert.equal(damage(p, q, 'drillrun'), expected);
			const m = Dex.getActiveMove('drillrun');
			b.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, q);
			assert.equal(!!m.flags.protect, !field);
		});
	it('Venom Bastion retains full Stamina and removes retaliation', () => {
		const [p, q] = setup('Venom Bastion');
		p.hp -= 150;
		q.status = 'psn';
		const before = p.hp;
		use(q, p, 'doublehit', { multihit: 2 });
		assert.equal(p.boosts.def, 1);
		assert.equal(q.boosts.atk, 0);
		assert.equal(q.boosts.spa, 0);
		assert(b.log.filter(l => l.includes('-heal|p1a:')).length >= 2);
		assert(p.hp > before - 100);
	});
	it('Venom Bastion grants true Bug STAB without changing typing or stacking native/Tera STAB', () => {
		const [p, q] = setup('Venom Bastion');
		p.setType(['Poison', 'Steel']);
		const bug = damage(p, q, 'bugbite');
		assert.deepEqual(p.getTypes(), ['Poison', 'Steel']);
		p.setAbility('No Ability');
		assert(bug > damage(p, q, 'bugbite'));
		p.setType('Bug');
		p.setAbility('Venom Bastion');
		const native = damage(p, q, 'bugbite');
		p.setAbility('No Ability');
		assert.equal(damage(p, q, 'bugbite'), native);
		p.terastallized = 'Bug';
		p.setAbility('Venom Bastion');
		const tera = damage(p, q, 'bugbite');
		p.setAbility('No Ability');
		assert.equal(damage(p, q, 'bugbite'), tera);
	});
	for (const [ability, key, id] of [
		['Venom Bastion', 'venomBastionSeal', 'poisonjab'],
		['Dread Maw', 'dreadMawSeal', 'bite'],
	]) {
		const prep = () => {
			const [p, q] = setup(ability);
			q.status = 'psn';
			return [p, q];
		};
		it(
			ability + ' blocks through following turn once, after whole attack, with visible announcement',
			() => {
				const [p, q] = prep();
				use(p, q, id);
				assert(p.m[key + 'Used']);
				assert.equal(q.volatiles.healblock.duration, 2);
				assert(b.log.some(l => l.includes('-activate|p1a:') && l.includes(ability)));
				b.fieldEvent('Residual');
				assert.equal(q.volatiles.healblock.duration, 1);
				b.fieldEvent('Residual');
				assert(!q.volatiles.healblock);
				use(p, q, id);
				assert(!q.volatiles.healblock);
			}
		);
		it(
			ability +
			' preserves charge for existing Heal Block, miss, Protect, Substitute and suppression',
			() => {
				const [p, q] = prep();
				q.addVolatile('healblock', p);
				const duration = q.volatiles.healblock.duration;
				use(p, q, id);
				assert.equal(q.volatiles.healblock.duration, duration);
				assert(!p.m[key + 'Used']);
				q.removeVolatile('healblock');
				use(p, q, id, { accuracy: 0 });
				assert(!p.m[key + 'Used']);
				q.addVolatile('protect');
				use(p, q, id);
				assert(!p.m[key + 'Used']);
				q.removeVolatile('protect');
				q.addVolatile('substitute');
				use(p, q, id);
				assert(!p.m[key + 'Used']);
				q.removeVolatile('substitute');
				p.addVolatile('gastroacid');
				use(p, q, id);
				assert(!p.m[key + 'Used']);
			}
		);
		it(ability + ' rejects a later multihit KO and does not reset on ability restart', () => {
			const [p, q] = prep();
			q.hp = 30;
			use(p, q, id, { basePower: 40, multihit: 2 });
			assert.equal(q.hp, 0);
			assert(!p.m[key + 'Used']);
		});
		it(ability + ' restarts preserve spent use and genuine entry refreshes it', () => {
			const [p, q] = prep();
			use(p, q, id);
			q.removeVolatile('healblock');
			b.singleEvent('Start', p.getAbility(), p.abilityState, p);
			use(p, q, id);
			assert(!q.volatiles.healblock);
			b.makeChoices('switch 2', 'move splash');
			b.makeChoices('switch 2', 'move splash');
			assert(!p.m[key + 'Used']);
			use(p, q, id);
			assert(q.volatiles.healblock);
		});
		it(ability + ' never triggers on allies or residual damage', () => {
			const [p, q, ally] = setup(ability, 'Mew', true);
			ally.status = 'psn';
			use(p, ally, id);
			assert(!p.m[key + 'Used']);
			b.damage(10, q, p, b.dex.conditions.get('psn'));
			assert(!p.m[key + 'Used']);
		});
	}
	it('Venom Bastion requires already-poisoned foes and Poison/Steel moves', () => {
		const [p, q] = setup('Venom Bastion');
		use(p, q, 'poisonjab', { status: 'psn' });
		assert(!p.m.venomBastionSealUsed);
		assert.equal(q.status, 'psn');
		use(p, q, 'tackle');
		assert(!p.m.venomBastionSealUsed);
		use(p, q, 'ironhead');
		assert(p.m.venomBastionSealUsed);
	});
	it('Dread Maw keeps Strong Jaw and Invigorate, with Huge Power separate on native user', () => {
		const [p, q] = setup('Dread Maw', 'Mawile-Mega');
		assert(p.getPassives().includes('hugepower'));
		assert(p.hasAbilityOrPassive('strongjaw'));
		assert(p.hasAbilityOrPassive('invigorate'));
		p.hp -= 100;
		const before = p.hp;
		b.heal(20, p, p, Dex.getActiveMove('recover'));
		assert.equal(p.hp - before, 26);
		assert(!p.m.dreadMawSealUsed);
	});
});
