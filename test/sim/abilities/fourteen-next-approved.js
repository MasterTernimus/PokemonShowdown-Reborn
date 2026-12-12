'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim/dex');
let battle;
function start(ability, mode = 'singles', foeAbility = 'No Ability') {
	const p = { species: 'Mew', ability, moves: ['splash', 'roost', 'wideguard', 'tailwind'] },
		t = { species: 'Mew', ability: foeAbility, moves: ['splash', 'surf', 'tackle'] };
	const team = [p, { ...t, ability: 'No Ability' }, { ...t, ability: 'No Ability' }],
		other = [t, { ...t }, { ...t }];
	battle = common.createBattle(
		mode === 'triples' ?
			{ gameType: 'triples' } :
			{
				formatid:
						mode === 'ffa' ?
							'gen9freeforall4pmistyfieldadrienn' :
							mode === 'doubles' ?
								'gen9nofielddoublesbattle' :
								'gen9nofieldsinglesgame',
			},
		mode === 'ffa' ? [team, other, other, other] : [team, other]
	);
	if (battle.requestState === 'teampreview') battle.makeChoices(...battle.sides.map(() => 'team 123'));
	battle.field.terrain = '';
	battle.randomizer = d => d;
	for (const side of battle.sides) for (const p of side.active) p.hp = p.maxhp = p.baseMaxhp = 4000;
	return [battle.p1.active[0], battle.p2.active[0]];
}
function hit(p, t, id, extra = {}) {
	battle.clearActiveMove();
	const m = battle.dex.getActiveMove(id);
	Object.assign(m, { accuracy: true, willCrit: false, secondaries: null }, extra);
	battle.actions.useMove(m, p, { target: t });
	const action = battle.activeMove;
	battle.clearActiveMove();
	return action;
}

describe('Fourteen approved roster refinements', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('has exact new distributions and preserves breed-specific abilities', () => {
		const slots = {
			emboar: { 0: 'Controlled Fury', 1: 'Thick Fat', H: 'Brute Force' },
			mrmime: { 0: 'Soundproof', 1: 'Technician', H: 'Filter', S: 'Sky Fold' },
			barraskewda: { 0: 'Swift Swim', 1: 'Pursuit Wake', H: 'Breakwater' },
			golurk: { 0: 'Sentinel Fist', 1: 'No Guard', H: 'Self Repair' },
			drampa: { 0: 'Dragonize', 1: 'Sap Sipper', H: 'Gentle Giant' },
			hawlucha: { 0: 'Ringcraft', 1: 'Unburden', H: 'Mold Breaker' },
			centiskorch: { 0: 'Coil Up', 1: 'White Smoke', H: 'Flame Body' },
		};
		for (const [id, a] of Object.entries(slots)) assert.deepEqual(Dex.species.get(id).abilities, a);
		for (const [id, h] of [
			['tauros', 'Brute Force'],
			['taurospaldeacombat', 'Ultra Ego'],
			['taurospaldeablaze', 'Fire Mane'],
			['taurospaldeaaqua', 'Thick Fat'],
		])
			assert.deepEqual(Dex.species.get(id).abilities, { 0: 'Intimidate', 1: 'Rousing Feast', H: h, S: 'Hot Streak' });
		const m = require('../../../dist/sim/custom-calculator').calculatorMetadata();
		for (const [id, a] of Object.entries(slots))
			assert.deepEqual(m.species.find(p => p.name === Dex.species.get(id).name).abilities, a);
	});
	for (const ability of ['Stoke Belly', 'Rousing Feast'])
		it(ability + ' keeps Gluttony and cleans only specified negative stages on consumption', () => {
			const [p, t] = start(ability);
			assert(p.hasAbility('gluttony'));
			p.boosts.atk = -2;
			p.boosts.spe = -2;
			p.boosts.def = -2;
			p.setItem('sitrusberry');
			p.hp = 1000;
			assert(p.eatItem());
			assert.equal(p.boosts.atk, 0);
			assert.equal(p.boosts.spe, ability === 'Rousing Feast' ? 0 : -2);
			assert.equal(p.boosts.def, -2);
			p.boosts.atk = 2;
			p.boosts.spe = 3;
			p.setItem('sitrusberry');
			p.eatItem();
			assert.equal(p.boosts.atk, 2);
			assert.equal(p.boosts.spe, 3);
		});
	it('Gluttony threshold is active and Unnerve prevents both consumption and cleanse', () => {
		const [p, t] = start('Stoke Belly', 'singles', 'Unnerve');
		p.boosts.atk = -2;
		p.hp = 1600;
		p.setItem('figyberry');
		battle.runEvent('Update', p);
		assert.equal(p.item, 'figyberry');
		assert.equal(p.boosts.atk, -2);
		t.setAbility('No Ability');
		battle.runEvent('Update', p);
		assert.equal(p.item, '');
		assert.equal(p.boosts.atk, 0);
	});
	it('Fresh Plumage no longer boosts Flying attacks after Roost', () => {
		const [p, t] = start('Fresh Plumage');
		const m = battle.dex.getActiveMove('gust');
		assert.equal(battle.runEvent('ModifyDamage', p, t, m, 100), 100);
		p.hp = 1000;
		hit(p, p, 'roost');
		assert.equal(battle.runEvent('ModifyDamage', p, t, m, 100), 100);
		assert(p.hasAbility('naturalcure'));
	});
	it('Fresh Plumage blocks opposing but not self accuracy drops', () => {
		const [p, t] = start('Fresh Plumage');
		battle.boost({ accuracy: -1 }, p, t);
		assert.equal(p.boosts.accuracy, 0);
		battle.boost({ accuracy: -1 }, p, p);
		assert.equal(p.boosts.accuracy, -1);
	});
	it('Fresh Plumage has no attack charge to spend through Substitute', () => {
		const [p, t] = start('Fresh Plumage');
		t.addVolatile('substitute', t);
		hit(p, t, 'gust');
		assert(!p.m.approvedSignatures?.freshPlumageUsed);
	});
	for (const protection of ['shield', 'unsuppressible', 'protect', 'substitute'])
		it('Meridian Seal retains its opportunity through ' + protection, () => {
			const [p, t] = start(
				'Meridian Seal',
				'singles',
				protection === 'unsuppressible' ? 'Comatose' : 'Levitate'
			);
			if (protection === 'shield') t.setItem('abilityshield');
			if (['protect', 'substitute'].includes(protection)) t.addVolatile(protection, t);
			hit(p, t, 'karatechop');
			assert(!p.abilityState.used);
			assert(!t.volatiles.meridianseal);
			if (protection === 'unsuppressible') return;
			t.setItem('');
			t.removeVolatile('protect');
			t.removeVolatile('substitute');
			hit(p, t, 'karatechop');
			assert(p.abilityState.used);
			assert(t.volatiles.meridianseal);
		});
	for (const ability of ['Invisible Wall', 'Sentinel Fist'])
		it(ability + ' rewards only its own successful opposing Wide Guard block once per entry', () => {
			const [p, t] = start(ability, 'doubles');
			p.hp = 2000;
			battle.makeChoices('move wideguard, move splash', 'move splash, move splash');
			assert(!p.volatiles.wideguardrewardspent);
			battle.makeChoices('move wideguard, move splash', 'move surf, move splash');
			assert(p.volatiles.wideguardrewardspent);
			if (ability === 'Invisible Wall') assert.equal(p.side.sideConditions.safeguard.duration, 4);
			else assert.equal(p.hp, 2500);
			battle.makeChoices('move wideguard, move splash', 'move surf, move splash');
			if (ability === 'Sentinel Fist') assert.equal(p.hp, 2500);
		});
	it('Wide Guard ignores allied attacks; Mimecraft is passive and Silent Act supplies Soundproof', () => {
		const [p, t] = start('Invisible Wall', 'doubles');
		p.side.addSideCondition('wideguard', p);
		hit(p.allies()[0], p, 'surf');
		assert(!p.volatiles.wideguardrewardspent);
		assert(!p.hasAbility('soundproof'));
		p.side.removeSideCondition('wideguard');
		const hp = p.hp;
		hit(t, p, 'boomburst', { target: 'normal' });
		assert(p.hp < hp);
		p.setSpecies(battle.dex.species.get('Mr. Mime'));
		assert.deepEqual(p.getPassives(), ['mimecraft']);
		assert(!p.hasAbilityOrPassive('soundproof'));
		p.setAbility('Silent Act');
		assert(p.hasAbilityOrPassive('soundproof'));
		assert.equal(battle.runEvent('TryHit', p, t, battle.dex.getActiveMove('boomburst')), null);
		p.setAbility('Sentinel Fist');
		assert(p.hasAbility('ironfist'));
		assert.equal(battle.runEvent('BasePower', p, t, battle.dex.getActiveMove('machpunch'), 100), 140);
	});
	it('Sentinel Fist healing respects Heal Block but still spends the entry reward', () => {
		const [p, t] = start('Sentinel Fist', 'doubles');
		p.hp = 2000;
		p.addVolatile('healblock', t);
		p.side.addSideCondition('wideguard', p);
		hit(t, p, 'surf');
		assert.equal(p.hp, 2000);
		assert(p.volatiles.wideguardrewardspent);
	});
	it('Pursuit Wake retains Infiltrator and clears only negative Speed on Aqua Jet HP damage', () => {
		const [p, t] = start('Pursuit Wake');
		p.boosts.spe = -2;
		p.boosts.atk = -1;
		t.addVolatile('substitute', t);
		hit(p, t, 'aquajet');
		assert.equal(p.boosts.spe, 0);
		assert.equal(p.boosts.atk, -1);
		assert(t.volatiles.substitute);
		p.boosts.spe = 2;
		hit(p, t, 'aquajet');
		assert.equal(p.boosts.spe, 2);
		p.boosts.spe = -2;
		t.addVolatile('protect', t);
		hit(p, t, 'aquajet');
		assert.equal(p.boosts.spe, -2);
	});
	it('Gentle Giant requires a surviving adjacent ally crossing half HP and triggers once', () => {
		const [p, t] = start('Gentle Giant', 'doubles');
		const a = p.allies()[0];
		a.hp = 2100;
		hit(t, a, 'tackle', { damage: 200 });
		assert.equal(p.boosts.spa, 1);
		a.hp = 2100;
		hit(t, a, 'tackle', { damage: 200 });
		assert.equal(p.boosts.spa, 1);
		assert(p.hasAbility('cloudnine'));
		battle.field.setWeather('sunnyday', t);
		assert.equal(p.effectiveWeather(), '');
	});
	for (const kind of ['self', 'allyhit', 'residual', 'alreadybelow', 'ko'])
		it('Gentle Giant rejects ' + kind, () => {
			const [p, t] = start('Gentle Giant', 'doubles'),
				a = p.allies()[0];
			a.hp = kind === 'alreadybelow' ? 1900 : kind === 'ko' ? 100 : 2100;
			p.hp = 2100;
			if (kind === 'residual') battle.damage(200, a, t, battle.dex.conditions.get('brn'));
			else hit(kind === 'allyhit' ? p : t, kind === 'self' ? p : a, 'tackle', { damage: 200 });
			assert.equal(p.boosts.spa, 0);
		});
	it('Wind Power cleanses only its own successful Tailwind while retaining boosts', () => {
		const [p, t] = start('Wind Power', 'doubles');
		p.boosts.accuracy = -2;
		p.addVolatile('confusion', t);
		hit(p, p, 'tailwind');
		assert.equal(p.boosts.accuracy, 0);
		assert(!p.volatiles.confusion);
		assert.equal(p.boosts.spa, 1);
		p.boosts.accuracy = -2;
		p.addVolatile('confusion', t);
		hit(p, p, 'tailwind');
		assert.equal(p.boosts.accuracy, -2);
		p.side.removeSideCondition('tailwind');
		hit(p.allies()[0], p.allies()[0], 'tailwind');
		assert.equal(p.boosts.accuracy, -2);
		assert(p.volatiles.confusion);
		assert.equal(p.boosts.spa, 2);
	});
	it('Silk Ward halves first SE damage and then clears negative Speed only if surviving', () => {
		const [p, t] = start('Silk Ward');
		p.setType('Grass');
		p.boosts.spe = -2;
		const hp = p.hp;
		hit(t, p, 'ember');
		const wardDamage = hp - p.hp;
		assert.equal(p.boosts.spe, 0);
		p.boosts.spe = -2;
		const before = p.hp;
		hit(t, p, 'ember');
		assert(before - p.hp > wardDamage);
		assert.equal(p.boosts.spe, -2);
	});
	it('Silk Ward preserves positive Speed and does not cleanse neutral damage or a KO', () => {
		const [p, t] = start('Silk Ward');
		p.boosts.spe = -2;
		hit(t, p, 'tackle');
		assert.equal(p.boosts.spe, -2);
		p.setType('Grass');
		p.hp = 1;
		const from = battle.log.length;
		hit(t, p, 'ember');
		assert.equal(p.hp, 0);
		assert(!battle.log.slice(from).some(l => l.includes('-setboost') && l.includes('Silk Ward')));
	});
	it('Ringcraft retains Limber and Taunts once after actual Flying Press damage', () => {
		const [p, t] = start('Ringcraft');
		assert(p.hasAbility('limber'));
		assert(!p.trySetStatus('par', t));
		battle.boost({ spe: -1 }, p, t, battle.dex.moves.get('scaryface'));
		assert.equal(p.boosts.spe, 0);
		hit(p, t, 'flyingpress');
		assert.equal(t.volatiles.taunt.duration, 2);
		t.removeVolatile('taunt');
		hit(p, t, 'flyingpress');
		assert(!t.volatiles.taunt);
	});
	it('Ringcraft preserves chance through Protect but respects Oblivious and spends a qualifying hit', () => {
		const [p, t] = start('Ringcraft', 'singles', 'Oblivious');
		t.addVolatile('protect', t);
		hit(p, t, 'flyingpress');
		assert(!p.volatiles.ringcraftspent);
		t.removeVolatile('protect');
		hit(p, t, 'flyingpress');
		assert(p.volatiles.ringcraftspent);
		assert(!t.volatiles.taunt);
	});
	it('Marsh Conduit retains Water Absorb healing without the removed slowdown or cleansing', () => {
		const [p, t] = start('Marsh Conduit');
		p.hp = 1000;
		p.boosts.accuracy = -2;
		p.addVolatile('confusion', t);
		hit(t, p, 'watergun');
		assert.equal(p.hp, 2000);
		assert.equal(t.boosts.spe, 0);
		assert.equal(p.boosts.accuracy, -2);
		assert(p.volatiles.confusion);
		hit(t, p, 'watergun');
		assert.equal(p.hp, 3000);
		assert.equal(t.boosts.spe, 0);
		assert.equal(p.boosts.accuracy, -2);
		assert(p.volatiles.confusion);
	});
	it('Constricting Heat keeps White Smoke and binds for exactly two residual ticks', () => {
		const [p, t] = start('Constricting Heat');
		assert(p.hasAbility('whitesmoke'));
		hit(p, t, 'firelash');
		assert.equal(t.volatiles.partiallytrapped.constrictingHeatTurns, 2);
		const hp = t.hp;
		battle.fieldEvent('Residual');
		assert(t.hp < hp);
		assert(t.volatiles.partiallytrapped);
		battle.fieldEvent('Residual');
		assert(!t.volatiles.partiallytrapped);
	});
	it('Constricting Heat releases the old target and ends on leaving or Dynamax', () => {
		const [p, t] = start('Constricting Heat', 'doubles'),
			other = t.allies()[0];
		hit(p, t, 'firelash');
		hit(p, other, 'firelash');
		assert(!t.volatiles.partiallytrapped);
		assert(other.volatiles.partiallytrapped);
		p.addVolatile('dynamax', p);
		assert(!other.volatiles.partiallytrapped);
		p.removeVolatile('dynamax');
		hit(p, t, 'firelash');
		p.setAbility('No Ability');
		assert(!t.volatiles.partiallytrapped);
	});
	it('Constricting Heat does not stack existing binds or apply through Substitute', () => {
		const [p, t] = start('Constricting Heat');
		hit(p, t, 'firespin');
		const trap = t.volatiles.partiallytrapped;
		hit(p, t, 'firelash');
		assert.equal(t.volatiles.partiallytrapped, trap);
		assert(!trap.constrictingHeatTurns);
		t.removeVolatile('partiallytrapped');
		t.addVolatile('substitute', t);
		hit(p, t, 'firelash');
		assert(!t.volatiles.partiallytrapped);
	});
	for (const mode of ['miss', 'protect', 'substitute', 'primaryblock'])
		it('Venom Spurs poison respects ' + mode, () => {
			const [p, t] = start('Venom Spurs');
			battle.randomChance = () => true;
			if (['protect', 'substitute'].includes(mode)) t.addVolatile(mode, t);
			if (mode === 'primaryblock') battle.onEvent('TryPrimaryHit', battle.format, () => false);
			hit(p, t, 'bugbite', mode === 'miss' ? { accuracy: 0 } : {});
			assert.equal(t.status, '');
			assert.equal(t.boosts.def, 0);
			assert(!p.abilityState.charged);
		});
	it('Venom Spurs has no charge or Defense drop when poison is blocked', () => {
		const [p, t] = start('Venom Spurs');
		t.setAbility('Shield Dust');
		hit(p, t, 'poisonsting');
		hit(p, t, 'twineedle');
		assert.equal(t.boosts.def, 0);
		assert(!p.abilityState.charged);
	});
});
