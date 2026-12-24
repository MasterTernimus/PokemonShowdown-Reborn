'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim/dex');
let battle;
function setup(species, ability, field = '') {
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[
			{ species, ability, moves: ['tackle', 'splash', 'psychic', 'taunt'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
		],
		[{ species: 'Mew', ability: 'No Ability', moves: ['splash', 'taunt', 'growl', 'quickattack'] }],
	]);
	battle.makeChoices('team 12', 'team 1');
	if (field) battle.field.startTerrain(field);
	return [battle.p1.active[0], battle.p2.active[0]];
}
function modified(p, q, id = 'tackle') {
	const move = battle.dex.getActiveMove(id);
	battle.runEvent('ModifyMove', p, q, move, move);
	return move;
}
describe('Final approved passive migrations', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const [id, passive, slots] of [
		['ursaluna', 'unnerve', { 0: 'Raging Beast', 1: 'Bulletproof', H: 'Territorial' }],
		['ursalunabloodmoon', 'mindseye', { 0: 'Bloodmoon Gaze', 1: 'Lunar Dread', H: 'Shadow Shield' }],
		['archaludon', 'stalwart', { 0: 'Stamina', 1: 'Anchor Bridge', H: 'Rail Sight' }],
		['tsareena', 'queenlymajesty', { 0: 'Empress', 1: 'Supreme Overlord', H: 'Imperial Princess' }],
		[
			'tsareenaalt',
			'queenlymajesty',
			{ 0: 'Empress', 1: 'Supreme Overlord', H: 'Imperial Princess' },
		],
		['porygon2', 'download', { 0: 'Trace', 1: 'Defragment', H: 'Memory Leak' }],
		['porygonz', 'download', { 0: 'Defragment', 1: 'Adaptability', H: 'Analytic', S: 'Patchwork Heart' }],
		['medicham', 'purepower', { 0: 'Limber', 1: 'Telepathy', H: 'Apophyll Mind' }],
	])
		it(id + ' exact passive and selected slots', () => {
			const s = Dex.species.get(id);
			assert.deepEqual(s.passives, [passive]);
			for (const [slot, name] of Object.entries(slots)) assert.equal(s.abilities[slot], name);
		});
	it('preserves Mega Medicham passive and selected ability', () => {
		assert.deepEqual(Dex.species.get('medichammega').passives, ['purepower']);
		assert.equal(Dex.species.get('medichammega').abilities[0], 'Enlightenment');
	});
	for (const species of ['porygon2', 'porygonz'])
		it(species + ' Download grants Laser Focus independently of selected ability suppression', () => {
			const [p, q] = setup(species, 'No Ability');
			assert(p.volatiles.laserfocus);
			assert.equal(p.m.downloadLaserFocusUsed, true);
			p.setAbility('Levitate');
			p.addVolatile('gastroacid');
			assert.equal(battle.runEvent('ModifyCritRatio', p, q, modified(p, q), 1), 5);
			battle.makeChoices('move splash', 'move splash');
			battle.makeChoices('move splash', 'move splash');
			assert(!p.volatiles.laserfocus);
			p.removeVolatile('gastroacid');
			p.setAbility('No Ability');
			assert(!p.volatiles.laserfocus);
		});
	it('Download does not reset Laser Focus on genuine reentry', () => {
		const [p] = setup('Porygon2', 'No Ability');
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert(!p.volatiles.laserfocus);
		assert(p.m.downloadLaserFocusUsed);
	});
	it('selected and passive Download boost once and share one Laser Focus grant', () => {
		const [p] = setup('Porygon2', 'Download');
		assert.equal(p.boosts.atk + p.boosts.spa, 1);
		assert(p.volatiles.laserfocus);
		p.removeVolatile('laserfocus');
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert(!p.volatiles.laserfocus);
	});
	it('Transform acquires Download and grants its own once-per-battle Laser Focus', () => {
		const [p, q] = setup('Porygon2', 'No Ability');
		assert(q.transformInto(p));
		assert(q.volatiles.laserfocus);
		assert(q.m.downloadLaserFocusUsed);
		assert.equal(q.abilityState.downloadFirstHit, undefined);
	});
	it('shares the Apophyll cure across Mega Evolution and refreshes it only on re-entry', () => {
		const [p, q] = setup('Medicham', 'Apophyll Mind');
		q.hp = q.maxhp = 5000;
		const hit = id => battle.actions.useMove(id, p, { target: q });
		hit('psychic');
		p.setStatus('brn', q);
		hit('tackle');
		assert.equal(p.status, 'brn');
		q.addVolatile('protect');
		hit('chistrike');
		assert.equal(p.status, 'brn');
		q.removeVolatile('protect');
		hit('chistrike');
		assert.equal(p.status, '');
		assert(!p.volatiles.mantracharge);
		p.formeChange('Medicham-Mega', Dex.items.get('medichamite'), true);
		p.setStatus('psn', q);
		hit('psychic');
		assert.equal(p.status, 'psn');
		assert(!p.volatiles.mantracharge);
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(p.getSwitchRequestData().bankedPressure, undefined);
		battle.makeChoices('switch 2', 'move splash');
		hit('psychic');
		assert.equal(p.status, '');
		assert(!p.volatiles.mantraready);
	});
	it('Medicham Pure Power stays active while Still Mind is suppressed and switches offense on Psychic Terrain', () => {
		const [p, q] = setup('Medicham', 'Still Mind');
		p.addVolatile('gastroacid');
		const move = battle.dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('ModifyAtk', p, q, move, 100), 200);
		battle.field.startTerrain('psychicterrain');
		assert.equal(battle.runEvent('ModifyAtk', p, q, move, 100), 100);
		assert.equal(battle.runEvent('ModifySpA', p, q, move, 100), 200);
	});
	it('Still Mind retains Oblivious Taunt prevention', () => {
		const [p, q] = setup('Medicham', 'Still Mind');
		battle.actions.useMove('taunt', q, { target: p });
		assert(!p.volatiles.taunt);
	});
	it('Bloodmoon Gaze includes Infiltrator and Competitive; passive Mind’s Eye survives suppression', () => {
		const [p, q] = setup('Ursaluna-Bloodmoon', 'Bloodmoon Gaze');
		let m = modified(p, q);
		assert(m.infiltrates);
		assert(m.ignoreEvasion);
		assert(m.ignoreImmunity.Normal);
		battle.boost({ def: -1 }, p, q, battle.dex.getActiveMove('tailwhip'));
		assert.equal(p.boosts.spa, 2);
		p.addVolatile('gastroacid');
		m = modified(p, q);
		assert(!m.infiltrates);
		assert(m.ignoreEvasion);
	});
	it('Error Handler combines Aroma Veil and Infiltrator independently of Download', () => {
		const [p, q] = setup('Porygon-Z', 'Error Handler');
		assert(modified(p, q).infiltrates);
		battle.actions.useMove('taunt', q, { target: p });
		assert(!p.volatiles.taunt);
		assert(p.volatiles.laserfocus);
	});
	for (const species of ['Tsareena', 'Tsareena-Alt'])
		it(species + ' uses one Queenly Majesty multiplier and full Long Reach', () => {
			const [p, q] = setup(species, 'Empress', 'fairytaleterrain');
			const m = modified(p, q);
			assert(!m.flags.contact);
			assert.equal(battle.runEvent('ModifyDamage', p, q, m, 100), 150);
			assert.equal(p.boosts.accuracy, 0);
			assert.deepEqual(p.getPassives(), ['queenlymajesty']);
			p.addVolatile('gastroacid');
			assert.equal(battle.runEvent('ModifyDamage', p, q, m, 100), 150);
		});
	it('copying Empress alone does not copy the species passive', () => {
		const [p, q] = setup('Mew', 'Empress', 'fairytaleterrain');
		assert.equal(battle.runEvent('ModifyDamage', p, q, battle.dex.getActiveMove('tackle'), 100), 100);
		assert(!p.getAbilityComponentExclusions().includes('queenlymajesty'));
	});
	it('keeps a native passive out of its selectable ability or excludes the duplicate on that holder', () => {
		const { AbilityComponents } = require('../../../dist/data/ability-components');
		const { getAbilityComponentExclusions } = require('../../../dist/data/passive-ability-cleanup');
		for (const species of Dex.species.all()) {
			if (!species.exists || !species.passives.length) continue;
			for (const name of Object.values(species.abilities)) {
				const id = Dex.toID(name);
				const excluded = getAbilityComponentExclusions(id, species.passives, species.id);
				for (const part of AbilityComponents[id] || []) {
					assert(!species.passives.includes(part) || excluded.includes(part),
						`${species.name} receives ${part} from both its passive and ${name}`);
				}
			}
		}
	});
	it('Archaludon passive Stalwart tracks targets while selected ability is suppressed', () => {
		const [p, q] = setup('Archaludon', 'Stamina');
		p.addVolatile('gastroacid');
		assert(modified(p, q).tracksTarget);
	});
	it('Ursaluna no longer halves Fire offense after moving to Unnerve', () => {
		const [p, q] = setup('Ursaluna', 'Bulletproof');
		p.addVolatile('gastroacid');
		const m = battle.dex.getActiveMove('flamethrower');
		assert.equal(battle.runEvent('ModifySpA', q, p, m, 100), 100);
	});
});

describe('Electrode balance', () => {
	const { TeamValidator } = require('../../../dist/sim');
	it('leaves Brute Force available on other species', () => {
		const validator = new TeamValidator('gen9dragonsden');
		assert.deepEqual(validator.validateSet({
			species: 'Emboar', ability: 'Brute Force', moves: ['flareblitz'], evs: { hp: 252, atk: 252, spd: 4 },
		}) || [], []);
	});
	for (const [id, alternate, hidden] of [
		['electrode', 'Galvanize', 'Flame Body'],
		['electrodehisui', 'Chlorophyll', 'Overcoat'],
	]) {
		it(id + ' keeps Soundproof and its utility slot, with 100 Special Attack', () => {
			const s = Dex.species.get(id);
			assert.deepEqual(s.abilities, { 0: 'Noble Conduit', 1: alternate, H: hidden });
			assert.deepEqual(s.passives, ['soundproof']);
			assert.deepEqual(s.baseStats, { hp: 60, atk: 50, def: 75, spa: 100, spd: 75, spe: 150 });
		});
		for (const format of ['gen9nofieldsinglesgame', 'gen9doublesflowergarden']) {
			it(id + ' accepts ' + hidden + ' and rejects Brute Force in ' + format, () => {
				const validator = new TeamValidator(format);
				const check = ability => validator.validateSet({
					species: id, ability, moves: ['thunderbolt'], evs: { spa: 252, spe: 252, spd: 4 },
				}) || [];
				assert.deepEqual(check(hidden), []);
				assert(check('Brute Force').some(problem => /Brute Force/i.test(problem)));
			});
		}
	}
});
