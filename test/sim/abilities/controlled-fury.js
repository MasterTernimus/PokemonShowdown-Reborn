'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Controlled Fury approved scope and rampages', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(species = 'Tauros', ability = 'No Ability', item = '') {
		const m = {
			species: 'Mew',
			ability: 'No Ability',
			moves: ['outrage', 'thrash', 'petaldance', 'ragingfury', 'splash', 'confuseray', 'encore'],
		};
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ ...m, species, ability, item }, m],
			[m, m],
		]);
		b.makeChoices('team 12', 'team 12');
		for (const s of b.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 60000;
		b.randomChance = (n, d) => n >= d;
		return [b.p1.active[0], b.p2.active[0]];
	}
	for (const id of [
		'tauros',
		'taurospaldeacombat',
		'taurospaldeablaze',
		'taurospaldeaaqua',
		'bouffalant',
	])
		it(id + ' exact passive replacement', () => {
			const [p] = setup(id);
			assert.deepEqual(p.getPassives(), ['controlledfury']);
			assert(!p.hasAbilityOrPassive('unbrokencharge'));
			assert(!p.hasAbilityOrPassive('owntempo'));
		});
	it('changes base and cosmetic Ego slot only; preserves Granbull and other Emboars', () => {
		for (const id of ['emboar', 'emboarego']) {
			assert.deepEqual(Dex.species.get(id).abilities, {
				0: 'Controlled Fury',
				1: 'Thick Fat',
				H: 'Brute Force',
			});
			assert.deepEqual(Dex.species.get(id).passives, ['blaze']);
		}
		assert.equal(Dex.species.get('emboarreborn').abilities[0], 'Controlled Fury');
		for (const id of ['emboarmega', 'emboarmegareborn', 'emboarmegaego'])
			assert.equal(Dex.species.get(id).abilities[0], 'Heart of the Furnace');
		assert.deepEqual(Dex.species.get('granbull').passives, ['rattled']);
	});
	for (const move of ['outrage', 'thrash', 'petaldance', 'ragingfury'])
		for (const passive of [true, false])
			it(move + ' repeated manually, passive=' + passive, () => {
				const [p] = setup(
					passive ? 'Tauros' : 'Emboar',
					passive ? 'No Ability' : 'Controlled Fury'
				);
				for (let i = 0; i < 4; i++) {
					b.makeChoices('move ' + move, 'move splash');
					assert(!p.volatiles.lockedmove);
					assert(!p.volatiles.confusion);
				}
				b.makeChoices('move splash', 'move splash');
				assert.equal(p.lastMove.id, 'splash');
			});
	it('acquiring during final rampage turn clears only rampage and does not confuse', () => {
		const [p] = setup('Mew');
		b.makeChoices('move outrage', 'move splash');
		assert(p.volatiles.lockedmove);
		p.volatiles.lockedmove.trueDuration = 1;
		p.addVolatile('confusion');
		const confusion = p.volatiles.confusion;
		p.setAbility('Controlled Fury');
		assert(!p.volatiles.lockedmove);
		assert.equal(p.volatiles.confusion, confusion);
		p.removeVolatile('confusion');
		b.makeChoices('move splash', 'move splash');
		assert(!p.volatiles.confusion);
	});
	it('preserves Choice lock', () => {
		const [p] = setup('Tauros', 'No Ability', 'Choice Band');
		b.makeChoices('move outrage', 'move splash');
		assert(!p.volatiles.lockedmove);
		assert(p.volatiles.choicelock);
		assert.throws(() => b.choose('p1', 'move splash'), /disabled|Choice|locked/i);
	});
	it('preserves Encore and unrelated confusion', () => {
		const [p, q] = setup();
		b.makeChoices('move outrage', 'move splash');
		b.actions.useMove('encore', q, { target: p });
		assert(p.volatiles.encore);
		b.actions.useMove('confuseray', q, { target: p });
		assert(p.volatiles.confusion);
		assert.equal(b.runEvent('OverrideAction', p, q, Dex.getActiveMove('splash')), 'outrage');
	});
	it('passive survives suppression; suppressed selected ability permits normal rampage', () => {
		const [p] = setup();
		p.addVolatile('gastroacid');
		b.makeChoices('move outrage', 'move splash');
		assert(!p.volatiles.lockedmove);
		p.formeChange('Mew');
		p.setAbility('Controlled Fury');
		b.makeChoices('move outrage', 'move splash');
		assert(p.volatiles.lockedmove);
	});
	it('keeps Raging Fury Volcanic Attack gain', () => {
		const [p] = setup();
		b.field.terrain = 'volcanicterrain';
		b.makeChoices('move ragingfury', 'move splash');
		assert.equal(p.boosts.atk, 1);
		assert(!p.volatiles.lockedmove);
	});
	it('ordinary shared rampage users still lock', () => {
		const [p] = setup('Mew');
		b.makeChoices('move outrage', 'move splash');
		assert(p.volatiles.lockedmove);
	});
	it('Hitmonlee uses Kick Fiend and its revised selected slots', () => {
		const [p] = setup('Hitmonlee');
		assert.deepEqual(p.getPassives(), ['kickfiend']);
		assert.deepEqual(p.species.abilities, { 0: 'Unburden', 1: 'Ultra Instinct', H: 'Springheel' });
		assert.deepEqual(Object.values(p.species.baseStats), [67, 120, 70, 39, 110, 104]);
		assert(!p.hasAbilityOrPassive('bruteforce'));
	});
	it('Hitmonlee Limber blocks and cures paralysis through suppression', () => {
		const [p, q] = setup('Hitmonlee');
		p.addVolatile('gastroacid');
		assert(!p.trySetStatus('par', q, Dex.getActiveMove('thunderwave')));
		p.status = 'par';
		b.runEvent('Update', p);
		assert.equal(p.status, '');
	});
	it('Hitmonlee Limber blocks external Speed loss, but permits self costs', () => {
		const [p, q] = setup('Hitmonlee');
		b.boost({ spe: -1 }, p, q, Dex.getActiveMove('scaryface'));
		assert.equal(p.boosts.spe, 0);
		b.boost({ spe: -1 }, p, p, Dex.getActiveMove('curse'));
		assert.equal(p.boosts.spe, -1);
	});
	it('Hitmonlee Limber prevents Underwater slowdown but keeps item slowdown', () => {
		const [p] = setup('Hitmonlee');
		p.storedStats.spe = 100;
		b.field.terrain = 'underwaterterrain';
		assert.equal(p.getStat('spe'), 100);
		p.setItem('Iron Ball');
		assert.equal(p.getStat('spe'), 50);
	});
	for (const ability of ['No Ability', 'Forsaken Sleeper', 'Old North', 'Glacial Prime'])
		for (const suppressed of [false, true])
			it(
				'Mamoswine Cold Expertise applies Thick Fat once: ' +
				ability +
				', suppressed=' +
				suppressed,
				() => {
					const [p, q] = setup('Mamoswine', ability);
					assert.deepEqual(p.getPassives(), ['coldexpertise']);
					if (suppressed) p.addVolatile('gastroacid');
					for (const id of ['firepunch', 'icepunch', 'flamethrower', 'icebeam']) {
						const move = Dex.getActiveMove(id);
						assert.equal(
							b.runEvent(
								move.category === 'Physical' ? 'ModifyAtk' : 'ModifySpA',
								q,
								p,
								move,
								100
							),
							50
						);
					}
					assert.equal(b.runEvent('ModifyAtk', q, p, Dex.getActiveMove('tackle'), 100), 100);
				}
			);
	it('Snowpack alone loses Thick Fat while retaining Ice Body recovery', () => {
		const [p, q] = setup('Mew', 'Snowpack');
		assert(!p.hasAbility('thickfat'));
		assert(p.hasAbility('icebody'));
		assert.equal(b.runEvent('ModifySpA', q, p, Dex.getActiveMove('flamethrower'), 100), 100);
		b.field.terrain = 'icyterrain';
		p.hp = 30000;
		b.fieldEvent('Residual');
		assert.equal(p.hp, 33750);
		assert.equal(Dex.abilities.get('snowpack').onSourceModifyAtk, undefined);
		assert.equal(Dex.abilities.get('snowpack').onSourceModifySpA, undefined);
	});
	it('Mamoswine uses the revised selected lineup without Overcoat', () => {
		const [p] = setup('Mamoswine');
		assert.deepEqual(p.species.abilities, {
			0: 'Forsaken Sleeper',
			1: 'Old North',
			H: 'Glacial Prime',
		});
		assert(!p.hasAbilityOrPassive('overcoat'));
	});
	it('Sylveon keeps Aroma Veil through Soothing Presence and retains its Pixilate passive', () => {
		const [p, q] = setup('Sylveon', 'Soothing Presence');
		assert.deepEqual(p.species.abilities, {
			0: 'Chasing Stars',
			1: 'Soothing Presence',
			H: 'Natural Cure',
		});
		assert.deepEqual(p.getPassives(), ['pixilate']);
		assert.equal(b.runEvent('BasePower', q, p, Dex.getActiveMove('moonblast'), 120), 120);
		assert(!p.addVolatile('taunt', q));
		p.addVolatile('gastroacid');
		assert(p.addVolatile('taunt', q));
		assert(p.hasAbilityOrPassive('pixilate'));
	});
});
