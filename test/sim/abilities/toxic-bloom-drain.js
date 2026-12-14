'use strict';
const assert = require('assert').strict, common = require('../../common');
const { Dex } = require('../../../dist/sim/dex');
const { AbilityComponents } = require('../../../dist/data/ability-components');
describe('Toxic Bloom Poison drain', () => {
	let battle;
	afterEach(() => battle?.destroy());
	function setup(ability = 'No Ability', item = '') {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Venusaur-Mega', ability: 'Toxic Bloom', item, moves: ['sludgebomb', 'splash'] }],
			[{ species: 'Mew', ability, moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1'); battle.randomChance = () => false; battle.randomizer = x => x;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function hit(p, t, extra = {}) {
		const move = battle.dex.getActiveMove('sludgebomb');
		Object.assign(move, { basePower: 30, accuracy: true, willCrit: false, secondaries: undefined }, extra);
		const before = t.hp; battle.actions.runMove(move, p, p.getLocOf(t)); return before - t.hp;
	}
	it('inherits Thick Fat and Aroma Veil once while keeping Toxic Sink as a separate passive', () => {
		const [p, t] = setup(); assert.deepEqual(AbilityComponents.toxicbloom, ['pollenbloom', 'selfsufficient']);
		const damage = (source, target, id) => {
			const move = battle.dex.getActiveMove(id);
			move.willCrit = false;
			return battle.actions.getDamage(source, target, move);
		};
		const outgoing = damage(p, t, 'tackle'), incoming = damage(t, p, 'flamethrower');
		p.setAbility('Pollen Bloom'); assert.equal(damage(p, t, 'tackle'), outgoing); assert.equal(damage(t, p, 'flamethrower'), incoming);
		assert(!p.hasAbility('toxicsink')); assert(p.hasAbilityOrPassive('toxicsink'));
		assert(p.hasAbility('thickfat')); assert(p.hasAbility('aromaveil')); assert(!p.hasAbility('unaware'));
		assert.equal(Dex.species.all().filter(s => Object.values(s.abilities).includes('Virulence')).map(s => s.id).join(','), 'venusaurmega');
	});
	it('heals a fixed 1/16 on the first charge only, without damage-based Poison drain', () => {
		const [p, t] = setup();
		p.hp = 100;
		hit(p, t);
		assert(p.volatiles.wildbloomcharge);
		assert.equal(p.hp, 100 + Math.floor(p.baseMaxhp / 16));
		p.hp = p.maxhp - 1;
		t.hp = t.maxhp;
		hit(p, t);
		assert.equal(p.hp, p.maxhp - 1);
		p.hp = 100;
		t.hp = 4;
		hit(p, t);
		assert.equal(p.hp, 100);
		assert(p.volatiles.wildbloomready, 'a KO leaves Wild Bloom ready for a surviving target');
	});
	it('has no extra drain interaction with Heal Block, Liquid Ooze or Big Root', () => {
		for (const mode of ['block', 'ooze', 'root']) {
			const [p, t] = setup(mode === 'ooze' ? 'Liquid Ooze' : 'No Ability', mode === 'root' ? 'Big Root' : '');
			p.hp = 100;
			if (mode === 'block') {
				// Aroma Veil normally stops Heal Block. Apply it under suppression to test blocked healing.
				assert(!p.addVolatile('healblock', t, Dex.moves.get('healblock')));
				p.addVolatile('gastroacid', t);
				assert(p.addVolatile('healblock', t, Dex.moves.get('healblock')));
				p.removeVolatile('gastroacid');
			}
			hit(p, t);
			assert(p.volatiles.wildbloomcharge);
			assert.equal(p.hp, mode === 'block' ? 100 : 100 + Math.floor(p.baseMaxhp / 16), mode);
			battle.destroy(); battle = null;
		}
	});
	it('does not add native drain twice or heal from Substitute-only, miss, Protect, immunity or residual', () => {
		for (const mode of ['native', 'sub', 'miss', 'protect', 'immune', 'residual']) {
			const [p, t] = setup(); p.hp = 100;
			if (mode === 'sub') t.addVolatile('substitute');
			if (mode === 'protect') t.addVolatile('protect');
			if (mode === 'immune') t.setType('Steel');
			const dealt = mode === 'residual' ? battle.damage(20, t, p, battle.dex.conditions.get('psn')) :
				hit(p, t, mode === 'native' ? { drain: [1, 2] } : mode === 'miss' ? { accuracy: 0 } : {});
			assert.equal(p.hp, mode === 'native' ? 100 + Math.round(dealt / 2) + Math.floor(p.baseMaxhp / 16) : 100, mode);
			assert.equal(!!p.volatiles.wildbloomcharge, mode === 'native', mode);
			battle.destroy(); battle = null;
		}
	});
});
