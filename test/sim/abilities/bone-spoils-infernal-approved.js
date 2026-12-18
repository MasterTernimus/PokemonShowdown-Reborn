'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
const mon = (species = 'Mew', ability = 'No Ability') => ({
	species,
	ability,
	moves: ['splash', 'tackle', 'flamethrower', 'rockblast'],
});
function setup(species, ability = 'No Ability') {
	battle = common.createBattle({ gameType: 'doubles' }, [
		[mon(species, ability), mon(), mon()],
		[mon(), mon(), mon()],
	]);
	battle.field.terrain = '';
	for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 1600;
	return [battle.p1.active[0], battle.p2.active[0]];
}
function hit(p, q, id, extra = {}) {
	battle.actions.useMove(
		Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra),
		p,
		{ target: q }
	);
}
describe('Bone Warrior, Battle Spoils and Infernal Dominion approved', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('migrates only the two approved Marowak forms and Perrserker', () => {
		for (const id of ['marowak', 'marowakalola'])
			assert.deepEqual(Dex.species.get(id).passives, ['bonewarrior']);
		assert.equal(Dex.species.get('marowak').abilities.H, 'Misaligned Stars');
		assert.equal(Dex.species.get('marowakalola').abilities[1], 'Unconditional Love');
		assert.equal(Dex.species.get('marowakalola').abilities.H, 'Soul Fire');
		assert.deepEqual(Dex.species.get('perrserker').passives, ['battlespoils']);
		assert(!Dex.species.get('marowakalolatotem').passives.includes('bonewarrior'));
	});
	it('Bone Warrior heals once after the entire bone attack with no residual recovery', () => {
		const [p, q] = setup('Marowak');
		p.hp = 500;
		hit(p, q, 'bonerush', { multihit: 3 });
		assert.equal(p.hp, 700);
		hit(p, q, 'bonemerang');
		assert.equal(p.hp, 700);
		battle.runEvent('Residual', p);
		assert.equal(p.hp, 700);
	});
	it('Bone Warrior keeps Battle Armor once under suppression and copied selection', () => {
		const [p, q] = setup('Marowak', 'Battle Armor');
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 80);
		p.addVolatile('gastroacid', q);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 80);
		assert.equal(battle.runEvent('CriticalHit', p, q, Dex.getActiveMove('tackle')), false);
	});
	it('Bone Warrior has no inherited weather immunity; Soul Fire retains its own', () => {
		const [p, q] = setup('Marowak-Alola');
		assert.equal(p.runStatusImmunity('sandstorm'), true);
		p.setAbility('Soul Fire');
		assert.equal(p.runStatusImmunity('sandstorm'), false);
	});
	for (const species of ['Marowak', 'Perrserker'])
		for (const kind of ['ally', 'substitute', 'healblock'])
			it(species + ' no heal for ' + kind, () => {
				const [p, q] = setup(species);
				p.hp = 500;
				const move = species === 'Marowak' ? 'bonerush' : 'tackle';
				if (kind === 'substitute') q.addVolatile('substitute');
				if (kind === 'healblock') p.addVolatile('healblock', q);
				hit(p, kind === 'ally' ? p.side.active[1] : q, move, { damage: 10, multihit: 2 });
				assert.equal(p.hp, 500);
			});
	it('Battle Spoils heals once after a contact multihit and never on noncontact', () => {
		const [p, q] = setup('Perrserker');
		p.hp = 500;
		hit(p, q, 'swift');
		assert.equal(p.hp, 500);
		hit(p, q, 'tackle', { multihit: 3 });
		assert.equal(p.hp, 600);
		hit(p, q, 'tackle');
		assert.equal(p.hp, 600);
	});
	for (const ability of ['Infernal Dominion', 'Sun Sovereign']) it(ability + ' requires a Fire hit to cap Rock weakness and preserves resistance', () => {
		const [p, q] = setup('Charizard', ability);
		assert.equal(q.boosts.atk, 0);
		const initial = Dex.getActiveMove('rockslide');
		battle.actions.getDamage(q, p, initial);
		assert.equal(p.getMoveHitData(initial).typeMod, 2);
		hit(p, q, 'flamethrower');
		const move = Dex.getActiveMove('rockslide');
		battle.actions.getDamage(q, p, move);
		assert.equal(p.getMoveHitData(move).typeMod, 0);
		p.setType('Steel');
		const resisted = Dex.getActiveMove('rockslide');
		battle.actions.getDamage(q, p, resisted);
		assert.equal(p.getMoveHitData(resisted).typeMod, -1);
	});
	it('melts self Stealth Rock damage but retains the hazard and ally damage', () => {
		const [p, q] = setup('Charizard', 'Infernal Dominion');
		p.side.addSideCondition('stealthrock', q);
		const rock = Dex.conditions.get('stealthrock');
		const before = p.hp;
		battle.singleEvent('SwitchIn', rock, p.side.sideConditions.stealthrock, p);
		assert.equal(p.hp, before);
		battle.singleEvent('SwitchIn', rock, p.side.sideConditions.stealthrock, p.side.active[1]);
		assert(p.side.active[1].hp < 1600);
		assert(p.side.sideConditions.stealthrock);
		assert(battle.log.some(x => x.includes('melted the pointed stones')));
	});
	it('neutralizes only the first hit of Rock Blast', () => {
		const [p, q] = setup('Charizard', 'Infernal Dominion');
		hit(p, q, 'flamethrower');
		assert(p.volatiles.moltenguard);
		const hp = p.hp;
		hit(q, p, 'rockblast', { multihit: 5 });
		assert(p.hp < hp);
		assert.equal(battle.log.filter(line => line.includes('|-supereffective|p1a:')).length, 4);
		assert(!p.volatiles.moltenguard);
		hit(p, q, 'flamethrower');
		assert(!p.volatiles.moltenguard);
		hit(q, p, 'rockblast', { multihit: 2 });
		assert(p.hp < hp);
	});
	it('clears sandstorm independently even after guard was consumed', () => {
		const [p, q] = setup('Charizard', 'Infernal Dominion');
		hit(p, q, 'flamethrower');
		hit(q, p, 'rockblast', { multihit: 2 });
		battle.field.setWeather('sandstorm', q);
		hit(p, q, 'flamethrower');
		assert.equal(battle.field.weather, '');
		assert(!p.volatiles.moltenguard);
	});
	it('does not protect the ally against Rock spread damage', () => {
		const [p, q] = setup('Charizard', 'Infernal Dominion');
		hit(p, q, 'flamethrower');
		hit(q, p, 'rockslide');
		assert(p.hp < 1600);
		assert(p.side.active[1].hp < 1600);
	});
	for (const kind of ['generated', 'substitute', 'ally'])
		it('does not arm on ' + kind, () => {
			const [p, q] = setup('Charizard', 'Infernal Dominion');
			if (kind === 'substitute') q.addVolatile('substitute');
			hit(
				p,
				kind === 'ally' ? p.side.active[1] : q,
				'flamethrower',
				kind === 'generated' ? { sourceEffect: 'dancer' } : {}
			);
			assert(!p.volatiles.moltenguard);
		});
	it('guard survives turn end and clears on ability loss', () => {
		const [p, q] = setup('Charizard', 'Infernal Dominion');
		hit(p, q, 'flamethrower');
		p.setAbility('No Ability');
		assert(!p.volatiles.moltenguard);
		p.setAbility('Infernal Dominion');
		battle.turn++;
		hit(p, q, 'flamethrower');
		assert(p.volatiles.moltenguard);
		battle.fieldEvent('Residual');
		assert(p.volatiles.moltenguard);
		p.addVolatile('protect');
		hit(q, p, 'rockblast');
		assert(p.volatiles.moltenguard);
		p.removeVolatile('protect');
		hit(q, p, 'rockblast');
		assert(!p.volatiles.moltenguard);
	});
});
