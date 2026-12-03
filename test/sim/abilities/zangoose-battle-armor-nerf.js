'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
const { AbilityComponents } = require('../../../dist/data/ability-components');
describe('Mega Zangoose armor and poison power', () => {
	let b;
	afterEach(() => b?.destroy());
	function setup(species = 'Zangoose-Mega', ability = 'Toxic Armor') {
		b = common.createBattle({ gameType: 'singles' }, [
			[{ species, ability, moves: ['metalclaw', 'quickattack', 'swordsdance'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['tackle', 'growl'] }],
		]);
		return [b.p1.active[0], b.p2.active[0]];
	}
	it('inherits the Battle Armor effects only on Toxic Armor', () => {
		const a = Dex.abilities.get('toxicarmor');
		for (const key of ['onCriticalHit', 'onSourceModifyDamage', 'onStart', 'onAfterEachBoost'])
			assert.equal(a[key], Dex.abilities.get('battlearmor')[key], key);
		assert.deepEqual(AbilityComponents.toxicarmor, ['toxicboost', 'battlearmor']);
		assert(!AbilityComponents.venomarmor.includes('battlearmor'));
		assert.equal(Dex.abilities.get('venomarmor').onCriticalHit, undefined);
		assert(!a.desc.includes('Venom Armor'));
	});
	it('blocks critical hits and reduces damage until switched to Venom Armor', () => {
		const [p, q] = setup();
		const m = Dex.getActiveMove('tackle');
		assert.equal(b.runEvent('CriticalHit', p, q, m), false);
		assert.equal(b.runEvent('ModifyDamage', q, p, m, 100), 80);
		p.setAbility('Venom Armor', p, null, true);
		assert.equal(b.runEvent('CriticalHit', p, q, m), true);
		assert.equal(b.runEvent('ModifyDamage', q, p, m, 100), 100);
	});
	it('gains Fairy Tale entry Defense and reacts when a foe drops a stat', () => {
		const [p, q] = setup();
		b.field.terrain = 'fairytaleterrain';
		b.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(p.boosts.def, 1);
		b.boost({ atk: -1 }, p, q, Dex.moves.get('growl'));
		assert.equal(p.boosts.def, 3);
	});
	it('doubles poisoned physical power while Rival Resolve handles healing', () => {
		const [p, q] = setup();
		const m = Dex.getActiveMove('metalclaw');
		b.runEvent('ModifyMove', p, q, m, m);
		assert.equal(m.multihit, undefined);
		for (const status of ['psn', 'tox', '']) {
			p.status = status;
			for (const field of ['', 'corrosiveterrain', 'murkwatersurfaceterrain', 'wastelandterrain']) {
				b.field.terrain = field;
				assert.equal(b.runEvent('BasePower', p, q, m, 100), status ? 200 : field ? 150 : 100);
				assert.equal(b.runEvent('BasePower', p, q, Dex.getActiveMove('swift'), 100), 100);
			}
		}
		p.status = 'psn';
		b.field.terrain = '';
		assert.deepEqual(p.getPassives(), ['rivalresolve']);
		assert.equal(p.status, 'psn');
		p.hp = 100;
		p.baseMaxhp = 800;
		b.runEvent('Damage', p, p, Dex.conditions.get('psn'), 50);
		assert.equal(p.hp, 200);
	});
	it('preserves legitimate pre-Mega stat boosts without retaining Venom Armor callbacks', () => {
		const [p, q] = setup('Zangoose', 'Venom Armor');
		p.setItem('Zangoosite');
		p.canMegaEvo = 'Zangoose-Mega';
		b.boost({ atk: 2, def: 2 }, p, p);
		assert(b.actions.runMegaEvo(p));
		assert.equal(p.ability, 'toxicarmor');
		assert.equal(p.boosts.atk, 2);
		assert.equal(p.boosts.def, 2);
		assert.equal(b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 80);
		b.boost({ spe: -1 }, p, q);
		assert.equal(p.boosts.def, 4);
	});
});
