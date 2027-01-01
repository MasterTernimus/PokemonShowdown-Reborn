'use strict';
const assert = require('assert').strict;
const { Dex, TeamValidator } = require('../../../dist/sim');
const common = require('../../common');
const before = require('./thematic-selected-slots.json');
describe('Approved Levitate selected-slot replacements', () => {
	for (const [id, old] of Object.entries(before))it(id + ' validates the reviewed selected slots separately from Levitate', () => {
		const species = Dex.species.get(id);
		const rotom = ['rotomheat', 'rotomwash', 'rotomfrost', 'rotomfan', 'rotommow'].includes(id);
		const expectedAbilities = rotom ? (id === 'rotomfan' ? { 0: 'Eject', 1: 'Windy Surge', H: 'Air Lock' } : { ...old.abilities, 0: 'Eject' }) : { ...old.abilities, [old.slot]: old.replacement };
		if (id === 'cryogonal') Object.assign(expectedAbilities, { 0: 'Slush Rush', H: 'Immutable', S: 'Frozen Devotion' });
		if (id === 'claydol') Object.assign(expectedAbilities, { 0: 'Misaligned Stars', H: 'Limitless' });
		assert.deepEqual(species.abilities, expectedAbilities);
		assert.deepEqual(species.baseStats, id === 'claydol' ? { ...old.baseStats, hp: 75 } : old.baseStats); assert.deepEqual(species.types, id === 'claydol' ? ['Ground', 'Psychic'] : old.types); assert.deepEqual(species.passives, ['levitate']);
		const validator = new TeamValidator('gen9nofieldsinglesgame@@@Obtainable Abilities');
		const set = { species: species.name, ability: id === 'claydol' ? 'Misaligned Stars' : rotom ? 'Eject' : old.replacement, moves: ['tackle'], nature: 'Serious', evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } };
		if (id === 'cryogonal') set.ability = 'Frozen Devotion';
		const errors = validator.validateSet(set); assert(!errors?.length, JSON.stringify(errors));
		const invalid = validator.validateSet({ ...set, ability: 'Levitate' }); assert(invalid?.some(x => /can't have Levitate/.test(x)), JSON.stringify(invalid));
		const metadata = require('../../../dist/sim/custom-calculator').calculatorMetadata().species.find(s => s.name === species.name); assert.deepEqual(metadata.abilities, species.abilities); assert.deepEqual(metadata.passives, ['levitate']);
	});
	for (const species of ['Weezing', 'Weezing-Galar']) {
		it(species + ' avoids Ground attacks, gains Defense on a KO and punishes contact on fainting', () => {
			const battle = common.createBattle([[
				{ species, ability: 'Aftermath', moves: ['splash', 'sludgebomb'] },
			], [
				{ species: 'Mew', ability: 'No Ability', moves: ['earthquake', 'splash'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['tackle'] },
			]]);
			try {
				const p = battle.p1.active[0];
				const foe = battle.p2.active[0];
				assert.deepEqual(p.getPassives(), ['elevate']);
				battle.makeChoices('move splash', 'move earthquake');
				assert.equal(p.hp, p.maxhp);
				foe.hp = 1;
				battle.makeChoices('move sludgebomb', 'move splash');
				assert.equal(p.boosts.def, 1);
				battle.makeChoices('', 'switch 2');
				const attacker = battle.p2.active[0];
				p.hp = 1;
				battle.makeChoices('move splash', 'move tackle');
				assert(p.fainted);
				assert.equal(attacker.hp, attacker.maxhp - Math.floor(attacker.maxhp / 4));
			} finally {
				battle.destroy();
			}
		});
	}
	it('preserves useful existing selected slots and excluded earlier stages', () => {
		assert.deepEqual(Dex.species.get('eelektross').passives, ['elevate']);
		assert.equal(Dex.species.get('eelektross').abilities[0], 'Motor Drive');
		for (const id of ['weezing', 'weezinggalar']) {
			assert.equal(Dex.species.get(id).abilities[0], 'Aftermath', id);
			assert.deepEqual(Dex.species.get(id).passives, ['elevate']);
		}
		for (const [id, ability] of [['chimecho', 'Temple Chime'], ['mismagius', 'Void Crossing'], ['solrock', 'Solar Idol'], ['lunatone', 'Lunar Idol']])assert(Object.values(Dex.species.get(id).abilities).includes(ability), id);
		assert.deepEqual(Dex.species.get('hydreigon').abilities, { 0: 'Intimidate', 1: 'Puppet Strings', H: 'Dark Aura' }); assert.deepEqual(Dex.species.get('hydreigon').passives, ['levitate']);
		assert.deepEqual(Dex.species.get('dusclops').passives, ['frisk']);
		for (const id of ['chingling', 'vibrava'])assert.deepEqual(Dex.species.get(id).passives, []);
	});
});
