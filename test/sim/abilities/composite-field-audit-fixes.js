'use strict';
const assert = require('assert').strict;
const common = require('../../common');
let battle;
function setup(ability, foeAbility = 'No Ability', species = 'Mew', moves = ['splash']) {
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[{ species, ability, moves }], [{ species: 'Gardevoir', ability: foeAbility, moves: ['splash', 'earthquake', 'seismictoss'] }],
	]);
	battle.makeChoices('team 1', 'team 1');
	return battle.p1.active[0];
}
describe('Composite and field audit fixes', () => {
	afterEach(() => { battle?.destroy(); battle = null; });
	for (const ability of ['Perfect Foresight']) {
		it(ability + ' inherits copied Void Veil Levitate and respects suppression', () => {
			const p = setup(ability, 'Void Veil');
			assert.equal(p.m.perfectForesightAbility, 'voidveil');
			assert(p.hasAbility('levitate')); assert(!p.isGrounded());
			const hp = p.hp;
			battle.makeChoices('move splash', 'move earthquake');
			assert.equal(p.hp, hp);
			p.addVolatile('gastroacid');
			assert(!p.hasAbility('levitate')); assert(p.isGrounded());
		});
	}
	it('Void Voice has its own Void Veil without copying the opponent', () => {
		const p = setup('Void Voice', 'Void Veil');
		assert.equal(p.m.perfectForesightAbility, undefined);
		assert(p.hasAbility('levitate')); assert(!p.isGrounded());
	});
	it('resolves nested components of a copied composite', () => {
		const p = setup('Perfect Foresight', 'Soul Cremation');
		assert(p.hasAbility('flamebody'));
		assert(p.hasAbility('flashfire'));
	});
	it('copied Toxic Armor grants Toxic Boost and Battle Armor', () => {
		const p = setup('Perfect Foresight', 'Toxic Armor');
		assert(p.hasAbility('toxicboost')); assert(p.hasAbility('battlearmor'));
		assert(!p.hasAbility('poisonheal'));
	});
	for (const field of ['watersurfaceterrain', 'underwaterterrain', 'midnightzoneterrain']) {
		it('Helios has Swift Swim exemption and double Speed in ' + field, () => {
			const p = setup('Helios', 'No Ability', 'Gyarados-Aevian-Mega');
			const speed = p.getStat('spe');
			assert(p.hasAbility('berserk')); assert(p.hasAbility('swiftswim')); assert(!p.hasAbility('multiscale'));
			battle.field.startTerrain(field);
			assert.equal(p.getStat('spe'), speed * 2);
		});
	}
	for (const endure of [true, false]) {
		it('Solar Trap no longer has Innards Out; Endure=' + endure, () => {
			const p = setup('Solar Trap', 'No Ability', 'Victreebel-Mega', ['splash', 'endure']);
			const foe = battle.p2.active[0]; const hp = foe.hp; p.hp = 50;
			battle.makeChoices(endure ? 'move endure' : 'move splash', 'move seismictoss');
			assert.equal(p.hp, endure ? 1 : 0);
			assert.equal(hp - foe.hp, 0);
		});
	}
	for (const ability of ['Sirius', 'Whiplash']) {
		it(ability + ' raises critical-hit rate by one stage across turns', () => {
			const p = setup(ability);
			assert.equal(p.boosts.accuracy, 0);
			assert.equal(battle.runEvent('ModifyCritRatio', p, battle.p2.active[0], battle.dex.getActiveMove('tackle'), 1), 2);
			battle.makeChoices('move splash', 'move splash');
			assert.equal(p.boosts.accuracy, 0);
			assert.equal(battle.runEvent('ModifyCritRatio', p, battle.p2.active[0], battle.dex.getActiveMove('tackle'), 1), 2);
		});
	}
	for (let stage = 1; stage <= 5; stage++) {
		it('Mimicry is Grass on Flower Garden ' + stage, () => {
			const p = setup('Mimicry');
			battle.field.startTerrain('flowergarden' + stage);
			assert.deepEqual(p.getTypes(), ['Grass']);
		});
	}
	it('Mimicry remains Grass as Flower Garden grows', () => {
		const p = setup('Mimicry');
		battle.field.startTerrain('flowergarden1');
		for (let stage = 2; stage <= 5; stage++) {
			battle.field.growFlowerGarden(p, battle.dex.moves.get('growth'));
			assert.equal(battle.field.flowerGardenStage(), stage);
			assert.deepEqual(p.getTypes(), ['Grass']);
		}
	});
});
