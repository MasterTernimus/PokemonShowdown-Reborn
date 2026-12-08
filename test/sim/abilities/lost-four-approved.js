'use strict';
const assert = require('assert').strict;
const common = require('../../common');
describe('Approved six species reworks', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(species, ability, moves = ['splash'], foeAbility = 'No Ability') {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species, ability, moves }],
			[
				{ species: 'Mew', ability: foeAbility, moves: ['splash', 'tackle', 'icebeam', 'roar'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
		]);
		if (!battle.turn) battle.makeChoices();
		battle.randomChance = (n, d) => n >= d;
		battle.randomizer = x => x;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('keeps approved kits aligned with cosmetics and separate from regional forms', () => {
		setup('Wigglytuff', 'Cushion Chorus');
		const d = battle.dex;
		for (const [id, passive] of [
			['wigglytuff', 'friendguard'],
			['lurantis', 'solarmimicry'],
			['spiritomb', 'mourningvessel'],
			['dewgong', 'polarrest'],
			['walrein', 'glacierbreaker'],
		])
			assert.deepEqual(d.species.get(id).passives, [passive]);
		assert.equal(d.species.get('decidueye').abilities.H, 'Canopy Performer');
		assert.equal(d.species.get('decidueyehisui').abilities.H, 'Canopy Performer');
		assert.equal(d.species.get('decidueyealt').abilities.H, 'Canopy Performer');
		for (const id of ['seel', 'sealeo', 'spheal', 'lurantis totem'])
			assert(
				!d.species
					.get(id)
					.passives?.some(p => ['polarrest', 'glacierbreaker', 'solarmimicry'].includes(p))
			);
	});
	it('keeps Friend Guard passive when selected abilities are suppressed', () => {
		const [p] = setup('Wigglytuff', 'Perfect Apple');
		p.addVolatile('gastroacid');
		assert(p.hasAbilityOrPassive('friendguard'));
		assert(!p.hasAbilityOrPassive('fluffy'));
		assert(!p.hasAbility('purepower'));
	});
	it('preserves Perfect Apple Pure Power Psychic Terrain behavior', () => {
		const [p] = setup('Wigglytuff', 'Perfect Apple');
		assert(!p.hasAbilityOrPassive('selfsufficient'));
		assert(!p.getAbility().onResidual);
		assert.equal(battle.runEvent('ModifyAtk', p, null, null, 100), 200);
		battle.field.setTerrain('psychicterrain', p);
		assert.equal(battle.runEvent('ModifyAtk', p, null, null, 100), 100);
		assert.equal(battle.runEvent('ModifySpA', p, null, null, 100), 200);
	});
	it('grants all selected composite components', () => {
		const [p] = setup('Wigglytuff', 'Cushion Chorus');
		assert(p.hasAbility('friendguard'));
		assert(p.hasAbility('aromaveil'));
		p.setAbility('Reinflate');
		assert(p.hasAbility('punkrock'));
	});
	it('provides personal sun without changing the field or opponent', () => {
		const [p, t] = setup('Lurantis', 'Chlorophyll');
		assert.equal(p.effectiveWeather(), 'sunnyday');
		assert.equal(t.effectiveWeather(), '');
		assert.equal(battle.field.weather, '');
		battle.field.setWeather('raindance');
		assert.equal(p.effectiveWeather(), 'sunnyday');
		assert.equal(t.effectiveWeather(), 'raindance');
		p.setItem('Utility Umbrella');
		assert.equal(p.effectiveWeather(), '');
		p.clearItem();
		t.setAbility('Cloud Nine');
		assert.equal(p.effectiveWeather(), '');
	});
	it('uses Solar Blade immediately and applies Contrary after the whole use', () => {
		const [p, t] = setup('Lurantis', 'Contrary', ['solarblade']);
		battle.actions.runMove('solarblade', p, p.getLocOf(t));
		assert(t.hp < t.maxhp);
		assert.equal(p.boosts.spe, 1);
		assert(!p.volatiles.twoturnmove);
	});
	it('personal sun powers Fire consistently in opposing rain, Growth, healing and Chlorophyll', () => {
		const [p, t] = setup('Lurantis', 'Chlorophyll', ['flamethrower', 'growth', 'synthesis']);
		const damage = () =>
			battle.actions.getDamage(
				p,
				t,
				Object.assign(battle.dex.getActiveMove('flamethrower'), { willCrit: false })
			);
		const sunny = damage();
		battle.field.setWeather('raindance', t);
		assert.equal(damage(), sunny);
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
		battle.actions.runMove('growth', p);
		assert.equal(p.boosts.atk, 2);
		p.hp = 1;
		battle.actions.runMove('synthesis', p);
		assert.equal(p.hp, 1 + Math.floor((p.maxhp * 2) / 3));
	});
	it('Polar Rest wakes after one Rest turn while preserving selected ability', () => {
		const [p] = setup('Dewgong', 'Ice Scales', ['rest', 'splash']);
		p.hp -= 50;
		battle.actions.runMove('rest', p);
		assert.equal(p.status, 'slp');
		battle.actions.runMove('splash', p);
		assert.equal(p.status, 'slp');
		battle.actions.runMove('splash', p);
		assert.equal(p.status, '');
		assert.equal(p.ability, 'icescales');
	});
	it('Glacier Breaker follows Protect timing and bypasses Ice Scales', () => {
		const [p, t] = setup('Walrein', 'Rimebreaker', ['icebeam'], 'Ice Scales');
		t.side.addSideCondition('lightscreen', t);
		t.addVolatile('protect');
		battle.actions.runMove('icebeam', p, p.getLocOf(t));
		assert(t.side.sideConditions.lightscreen);
		t.removeVolatile('protect');
		const m = battle.dex.getActiveMove('icebeam');
		battle.runEvent('ModifyMove', p, t, m, m);
		assert.equal(m.ignoreAbility, true);
		battle.actions.runMove(m, p, p.getLocOf(t));
		assert(!t.side.sideConditions.lightscreen);
	});
	it('adds only Bug resistances and STAB', () => {
		const [p] = setup('Lurantis', 'No Ability');
		assert.equal(p.runEffectiveness(battle.dex.getActiveMove('earthquake')), -2);
		assert.equal(p.runEffectiveness(battle.dex.getActiveMove('flamethrower')), 1);
		assert(p.isGrounded());
		const m = battle.dex.getActiveMove('xscissor');
		battle.runEvent('ModifyMove', p, null, m, m);
		assert(m.forceSTAB);
	});
	it('Canopy Performer preserves Ground vulnerability and arrow protection', () => {
		const [p, t] = setup('Decidueye', 'Canopy Performer', ['spiritshackle']);
		assert(p.runImmunity('Ground'));
		assert(p.isGrounded());
		assert.equal(p.runEffectiveness(battle.dex.getActiveMove('bugbuzz')), -1);
		const m = battle.dex.getActiveMove('spiritshackle');
		battle.runEvent('ModifyMove', p, t, m, m);
		assert.equal(m.accuracy, true);
		t.addVolatile('protect');
		battle.actions.runMove(m, p, p.getLocOf(t));
		assert.equal(t.hp, t.maxhp);
	});
	for (const ability of ['Pressure', 'Keystone Seal'])
		it(ability + ' does not inherit Prankster or Magic Guard', () => {
			const [p] = setup('Spiritomb', ability);
			assert(!p.hasAbility('prankster'));
			assert(!p.hasAbility('magicguard'));
			assert(p.hasAbilityOrPassive('mourningvessel'));
			p.side.totalFainted = 2;
			assert.equal(
				battle.runEvent(
					'BasePower',
					p,
					battle.p2.active[0],
					battle.dex.getActiveMove('shadowball'),
					100
				),
				140
			);
		});
	it('Bound Spirits includes native Prankster and Magic Guard', () => {
		const [p] = setup('Spiritomb', 'Bound Spirits');
		assert(p.hasAbility('prankster'));
		assert(p.hasAbility('magicguard'));
		const hp = p.hp;
		battle.damage(20, p, p, battle.dex.conditions.get('psn'));
		assert.equal(p.hp, hp);
	});
	it('Mourning Vessel has no stale selected component labels', () => {
		assert.deepEqual(
			require('../../../dist/data/ability-display').getAbilityDisplayComponents('mourningvessel'),
			[]
		);
	});
	it('Bound Spirits retains Prankster Dark immunity', () => {
		const [p, t] = setup('Spiritomb', 'Bound Spirits', ['thunderwave']);
		t.setType('Dark');
		battle.makeChoices('move thunderwave', 'move splash');
		assert.equal(t.status, '');
	});
	it('Keystone Seal follows current moves after Transform and ends when replaced', () => {
		const [p, t] = setup('Spiritomb', 'Keystone Seal', ['shadowball']);
		assert.notEqual(battle.runEvent('BeforeMove', t, p, battle.dex.getActiveMove('splash')), false);
		p.transformInto(t);
		assert.equal(p.ability, t.ability);
		assert(!p.volatiles.keystoneseal);
		p.setAbility('Keystone Seal');
		battle.runEvent('Update', p);
		assert.equal(battle.runEvent('BeforeMove', t, p, battle.dex.getActiveMove('splash')), false);
		assert.notEqual(
			battle.runEvent('BeforeMove', t, p, battle.dex.getActiveMove('shadowball')),
			false
		);
	});
	it('seals continuously, refreshes after suppression, and exposes no move list', () => {
		const [p, t] = setup('Spiritomb', 'Keystone Seal', ['splash', 'shadowball']);
		assert(p.volatiles.keystoneseal);
		assert(battle.log.some(l => l.includes('|Sealing')));
		assert(!battle.log.some(l => l.includes('shadowball')));
		assert.equal(battle.runEvent('BeforeMove', t, p, battle.dex.getActiveMove('splash')), false);
		p.addVolatile('gastroacid');
		battle.runEvent('Update', p);
		assert(!p.volatiles.keystoneseal);
		assert.notEqual(battle.runEvent('BeforeMove', t, p, battle.dex.getActiveMove('splash')), false);
		p.removeVolatile('gastroacid');
		battle.runEvent('Update', p);
		assert(p.volatiles.keystoneseal);
		assert.notEqual(battle.runEvent('BeforeMove', t, p, battle.dex.getActiveMove('struggle')), false);
		assert.equal(battle.runEvent('DragOut', p, t, battle.dex.getActiveMove('roar')), null);
	});
	it('Polar Rest exposes Early Bird and full Ice Body', () => {
		const [p] = setup('Dewgong', 'Snow Warning');
		assert(p.hasAbilityOrPassive('earlybird'));
		assert(p.hasAbilityOrPassive('icebody'));
		assert.equal(p.getAbility().id, 'snowwarning');
		p.hp -= 80;
		const hp = p.hp;
		battle.runEvent('Weather', p, null, battle.dex.conditions.get('hail'));
		assert(p.hp > hp);
	});
	it('Glacier Breaker keeps Accumulation Thick Fat and breaks three screens', () => {
		const [p, t] = setup('Walrein', 'Accumulation', ['icebeam']);
		assert(p.hasAbility('thickfat'));
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) t.side.addSideCondition(id, t);
		battle.actions.runMove('icebeam', p, p.getLocOf(t));
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) assert(!t.side.sideConditions[id]);
	});
	it('Deep Chill includes Intimidate and reacts to Special damage once per turn', () => {
		const [p, t] = setup('Walrein', 'Deep Chill');
		assert(p.hasAbility('oblivious'));
		assert(p.hasAbility('intimidate'));
		assert.equal(t.boosts.atk, -1);
		battle.actions.runMove('icebeam', t, t.getLocOf(p));
		assert.equal(t.boosts.spe, -1);
		battle.actions.runMove('icebeam', t, t.getLocOf(p));
		assert.equal(t.boosts.spe, -1);
	});
	for (const species of ['Roserade', 'Roserade-Mega'])
		it(species + ' gets one 60% Grass poison secondary with Serene Grace', () => {
			const [p, t] = setup(species, 'Serene Grace', ['energyball']);
			assert(p.hasAbilityOrPassive('aromaveil'));
			const m = battle.dex.getActiveMove('energyball');
			battle.runEvent('ModifyMove', p, t, m, m);
			assert.deepEqual(
				m.secondaries.filter(s => s.status === 'psn').map(s => s.chance),
				[60]
			);
			assert(!battle.dex.species.get('roseradeaevian').passives.includes('beguilingbouquet'));
		});
	it('Venom Spurs replaces charge behavior with Corrosion and Bug poison', () => {
		const [p, t] = setup('Scolipede', 'Venom Spurs', ['xscissor']);
		assert.deepEqual(p.getPassives(), ['merciless']);
		assert(p.hasAbility('corrosion'));
		const m = battle.dex.getActiveMove('xscissor');
		battle.runEvent('ModifyMove', p, t, m, m);
		assert.deepEqual(
			m.secondaries.map(s => s.chance),
			[30]
		);
		assert(!p.getAbility().onBeforeMove);
		assert.equal(battle.dex.species.get('scolipede').abilities.H, 'Speed Boost');
		assert.equal(battle.dex.species.get('scolipedemega').abilities[0], 'Venom Bastion');
		assert.deepEqual(battle.dex.species.get('scolipedemega').passives, ['shellarmor']);
	});
	it('Last Brood triggers only after the whole multihit attack, without HP cost or restart refresh', () => {
		const [p, t] = setup('Scolipede', 'Last Brood');
		p.hp = Math.floor(p.maxhp / 2);
		const hp = p.hp,
			seen = [];
		const m = battle.dex.getActiveMove('tackle');
		Object.assign(m, {
			damage: 10,
			multihit: 3,
			accuracy: true,
			onAfterHit() {
				seen.push(!!p.volatiles.substitute);
			},
		});
		battle.actions.runMove(m, t, t.getLocOf(p));
		assert.deepEqual(seen, [false, false, false]);
		assert.equal(p.hp, hp - 30);
		assert.equal(p.volatiles.substitute.hp, Math.floor(p.maxhp / 4));
		p.removeVolatile('substitute');
		p.setAbility('No Ability');
		p.setAbility('Last Brood');
		battle.actions.runMove('tackle', t, t.getLocOf(p));
		assert(!p.volatiles.substitute);
	});
	it('Last Brood existing Substitute preserves allowance and genuine entry resets it', () => {
		const [p, t] = setup('Scolipede', 'Last Brood');
		p.hp = Math.floor(p.maxhp / 2);
		p.addVolatile('substitute');
		const m = Object.assign(battle.dex.getActiveMove('tackle'), { damage: 10, accuracy: true });
		battle.actions.runMove(m, t, t.getLocOf(p));
		assert(!p.m.lastBroodSpent);
		p.removeVolatile('substitute');
		battle.actions.runMove(m, t, t.getLocOf(p));
		assert(p.m.lastBroodSpent);
		battle.singleEvent('SwitchIn', p.getAbility(), p.abilityState, p);
		assert(!p.m.lastBroodSpent);
	});
	it('Last Brood recognizes a new entry even if suppressed during its entry callback', () => {
		const [p, t] = setup('Scolipede', 'Last Brood');
		p.hp = Math.floor(p.maxhp / 2);
		p.m.lastBroodSpent = true;
		p.m.lastBroodEntry = p.previouslySwitchedIn - 1;
		const m = Object.assign(battle.dex.getActiveMove('tackle'), { damage: 10, accuracy: true });
		battle.actions.runMove(m, t, t.getLocOf(p));
		assert(p.volatiles.substitute);
		assert.equal(p.m.lastBroodEntry, p.previouslySwitchedIn);
	});
});
