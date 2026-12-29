'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { SpeciesPassives } = require('../../../dist/data/species-passives');
const before = require('./dancer-passives-before.json');
const approved = require('./passive-approval-overlays');
let battle;
function setup(id, ability = Dex.species.get(id).abilities[0], doubles = false, foe = 'No Ability') {
	const mon = (species = 'Mew', ability = 'No Ability') => ({ species, ability, moves: ['splash', 'dragondance', 'relicsong', 'waterpulse'] });
	battle = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [[mon(id, ability), mon(), mon('Blissey')], [mon('Mew', foe), mon(), mon('Chansey')]]);
	battle.makeChoices('team 123', 'team 123');
	battle.field.terrain = '';
	battle.randomChance = (n, d) => n >= d;
	for (const side of battle.sides) for (const p of side.pokemon) p.hp = p.maxhp = p.baseMaxhp = 10000;
	return [battle.p1.active[0], battle.p2.active[0], battle.p1.active[1]];
}
function use(id, source, target, extra = {}) {
	const move = Dex.getActiveMove(id); Object.assign(move, { accuracy: true, willCrit: false }, extra);
	battle.actions.useMove(move, source, { target });
	battle.runEvent('AfterMove', source, target, battle.activeMove);
	battle.clearActiveMove();
}
describe('Approved eleven dancer passives and Anchored Battery extension', () => {
	afterEach(() => { battle?.destroy(); battle = null; });
	it('matches reviewed dancer rosters and learnsets after subsequent approvals', () => {
		const expected = JSON.parse(JSON.stringify(before.previousPassives));
		for (const id of before.forms) expected[id] = [...(expected[id] || []), 'owntempo'];
		for (const id of require('../../../dist/data/species-passives').RelicArmorPassiveForms) expected[id] = [...(expected[id] || []), 'relicarmor'];
		for (const [passive, ids] of Object.entries(require('./kanto-johto-before.json').groups)) for (const id of ids) expected[id] = [...(expected[id] || []), passive];
		for (const [passive, ids] of Object.entries(require('./regional-passives-approved.json').groups)) for (const id of ids) expected[id] = [...(expected[id] || []), passive];
		require('./passive-approval-overlays').passives(expected);
		assert.deepEqual(SpeciesPassives, expected);
		for (const old of before.species) {
			const s = Dex.species.get(old.id);
			// Own Tempo moved to Ludicolo's passive; Rain Dish fills its former slot.
			if (old.id === 'ludicolo') old.abilities.H = 'Rain Dish';
			assert.deepEqual(s.abilities, approved.abilities(old.id, old.abilities), old.id + '/abilities');
			assert.deepEqual(s.baseStats, approved.stats(old.id, old.baseStats), old.id + '/stats');
			assert.deepEqual(s.types, approved.types(old.id, old.types), old.id + '/types');
			let expectedLearnset = old.learnset && { ...old.learnset };
			// Seed Flare is now exclusive to Shaymin, including these reviewed dancers.
			if (expectedLearnset) delete expectedLearnset.seedflare;
			if (expectedLearnset && old.id.startsWith('oricorio')) delete expectedLearnset.revivalblessing;
			// The approved Invigorate-user grant adds a current-generation source.
			if (old.id === 'oricorio') expectedLearnset.dazzlinggleam = ['9M'];
			if (old.id === 'lilliganthisui') expectedLearnset.safeguard = ['9M'];
			if (expectedLearnset?.mudslap) {
				expectedLearnset.mudbarrage = expectedLearnset.mudslap;
				delete expectedLearnset.mudslap;
			}
			const grants = { ...require('./rejuv-move-learnsets-approved.json'), ...require('./yang-move-learnsets-approved.json') };
			for (const [move, users] of Object.entries(grants)) if (users.includes(old.id)) {
				assert(!Object.hasOwn(old.learnset || {}, move));
				expectedLearnset ||= {};
				expectedLearnset[move] = ['9L1'];
			}
			// Sources are normalized for the validator; preserve every historical source.
			for (const [move, sources] of Object.entries(expectedLearnset || {})) {
				expectedLearnset[move] = [...sources].sort((a, b) => Number(b[0]) - Number(a[0]) || 'MTLREVDSC'.indexOf(a[1]) - 'MTLREVDSC'.indexOf(b[1]));
			}
			if (['lilligant', 'lilliganthisui'].includes(old.id)) delete expectedLearnset.moonblast;
			if (old.id === 'lilligant') delete expectedLearnset.fierydance;
			if (expectedLearnset) {
				for (const move of require('../../../dist/data/approved-movepool-cuts').ApprovedFormMoveExclusions[old.id] || []) delete expectedLearnset[move];
			}
			if (old.id === 'bellossom') expectedLearnset.mysticalfire = ['9M'];
			assert.deepEqual(Dex.species.getLearnsetData(old.id).learnset, expectedLearnset, old.id + '/learnset');
		}
		assert.deepEqual(Dex.species.get('quaquaval').passives, ['torrent']);
		for (const id of ['lotad', 'lombre', 'petilil', 'oddish', 'gloom', 'quaxly', 'quaxwell', 'meloettamega']) assert(!Dex.species.get(id).passives.includes('owntempo'));
	});
	it('Petal Rhythm heals for a copied dance once per entry and resets after switching', () => {
		const [p] = setup('Bellossom', 'Dancer');
		p.hp = 5000;
		battle.makeChoices('move splash', 'move dragondance');
		assert.equal(p.hp, 6250);
		battle.makeChoices('move dragondance', 'move splash');
		assert.equal(p.hp, 6250);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('move dragondance', 'move splash');
		assert.equal(p.hp, 7500);
	});
	it('a failed dance preserves Petal Rhythm and a successful dance at full HP uses it', () => {
		const [p] = setup('Bellossom', 'Chlorophyll');
		p.boosts.atk = p.boosts.spe = 6;
		battle.makeChoices('move dragondance', 'move splash');
		assert(!p.volatiles.petalrhythmspent);
		p.boosts.atk = 0;
		battle.makeChoices('move dragondance', 'move splash');
		assert(p.volatiles.petalrhythmspent);
		p.hp = 5000;
		battle.makeChoices('move dragondance', 'move splash');
		assert.equal(p.hp, 5000);
	});
	for (const id of before.forms.filter(id => !['quaquaval', 'meloetta', 'meloettapirouette', 'ludicolo', 'bellossom'].includes(id))) it(id + ' blocks confusion and Intimidate through suppression and transfers the passive through Skill Swap', () => {
		const [p, t] = setup(id);
		for (const state of ['normal', 'gastroacid', 'meridianseal', 'gas', 'replacement']) {
			if (state === 'gas') t.setAbility('Neutralizing Gas'); else if (state === 'replacement') {
				t.setAbility('No Ability');
				p.setAbility('Pressure');
			} else if (state !== 'normal') p.addVolatile(state);
			use('confuseray', t, p);
			assert(!p.volatiles.confusion);
			battle.boost({ atk: -1 }, p, t, Dex.abilities.get('intimidate'));
			assert.equal(p.boosts.atk, 0);
			if (['gastroacid', 'meridianseal'].includes(state)) p.removeVolatile(state);
		}
		t.setAbility('Pressure');
		use('skillswap', p, t);
		assert(t.getPassives().includes(p.species.id.startsWith('oricorio') ? 'idolslegacy' : 'owntempo'));
		assert.deepEqual(p.getPassives(), ['synchronize']);
	});
	for (const shield of [false, true]) it('Own Tempo respects attack-scoped bypass with Ability Shield = ' + shield, () => {
		const [p, t] = setup('Lilligant', 'Pressure', false, 'Mold Breaker');
		p.addVolatile('gastroacid'); if (shield) p.setItem('Ability Shield');
		use('confuseray', t, p);
		assert.equal(!!p.volatiles.confusion, !shield);
		battle.eachEvent('Update');
		assert(!p.volatiles.confusion);
	});
	it('Transform adopts target passives and switch reversion restores the original form', () => {
		const [p, t] = setup('Meloetta');
		assert(t.transformInto(p));
		assert.deepEqual(t.getPassives(), ['serenegrace']);
		assert(p.transformInto(battle.p2.pokemon[1]));
		assert.deepEqual(p.getPassives(), ['synchronize']);
		battle.makeChoices('switch 3', 'move splash');
		battle.makeChoices('switch 3', 'move splash');
		assert.deepEqual(p.getPassives(), ['serenegrace']);
	});
	it('Relic Song changes both Meloetta forms while keeping selected Dancer and passive Serene Grace', () => {
		const [p] = setup('Meloetta');
		battle.makeChoices('move relicsong', 'move splash');
		assert.equal(p.species.id, 'meloettapirouette');
		assert.equal(p.ability, 'dancer');
		assert.deepEqual(p.getPassives(), ['serenegrace']);
		battle.makeChoices('move relicsong', 'move splash');
		assert.equal(p.species.id, 'meloetta');
		assert.deepEqual(p.getPassives(), ['serenegrace']);
	});
	it('Illusion copies the disguise and does not keep actual-species Own Tempo', () => {
		const [p, t] = setup('Ludicolo', 'Pressure');
		p.m.perfectIllusion = true; p.illusion = battle.p1.pokemon[2];
		const start = battle.log.length;
		use('confuseray', t, p);
		assert(p.volatiles.confusion);
		assert(!battle.log.slice(start).join('\n').includes('Own Tempo'));
	});
	for (const id of ['lilligant', 'lilliganthisui']) it(id + ' keeps Noble Dance Dancer and Hospitality with no borrowed Own Tempo', () => {
		const [p, t, ally] = setup(id, 'Noble Dance', true);
		assert(p.hasAbility('dancer'));
		assert(p.hasAbility('hospitality'));
		assert(!p.hasAbility('owntempo'));
		ally.hp = 5000;
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(ally.hp, 7500);
		battle.makeChoices('move splash, move splash', 'move dragondance, move splash');
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.spe, 1);
		const a = p.getAbility(); for (const key of ['onUpdate', 'onTryAddVolatile', 'onHit', 'onTryBoost']) assert(!a[key]);
		p.formeChange('Mew', null, true);
		use('confuseray', t, p);
		assert(p.volatiles.confusion);
	});
	it('unapproved ordinary Own Tempo holders retain their active protection', () => {
		const [p, t] = setup('Slowpoke', 'Own Tempo');
		assert.deepEqual(p.getPassives(), []);
		use('confuseray', t, p);
		assert(!p.volatiles.confusion);
	});
	for (const move of ['waterpulse', 'aurasphere', 'bulletseed']) it('Anchored Battery rewards one actual ' + move + ' hit once per whole move', () => {
		const [p, t] = setup('Octillery', 'Anchored Battery');
		use(move, p, t, { basePower: 1, ...(move === 'bulletseed' ? { multihit: 5 } : {}) });
		assert.equal(t.boosts.spe, -1);
		assert(!p.volatiles.anchoredbatteryspent);
		use(move, p, t, { basePower: 1 });
		assert.equal(t.boosts.spe, -2);
		p.setAbility('Pressure');
		p.setAbility('Anchored Battery');
		use(move, p, t, { basePower: 1 });
		assert.equal(t.boosts.spe, -3);
		battle.makeChoices('switch 3', 'move splash');
		battle.makeChoices('switch 3', 'move splash');
		use(move, p, t, { basePower: 1 });
		assert.equal(t.boosts.spe, -4);
	});
	for (const reason of ['miss', 'protect', 'immunity', 'substitute', 'zero', 'ally', 'nonpulse', 'suppression']) it('Anchored Battery does not lower Speed after ' + reason, () => {
		const [p, t, ally] = setup('Octillery', 'Anchored Battery', true);
		const target = reason === 'ally' ? ally : t;
		if (reason === 'protect' || reason === 'substitute') target.addVolatile(reason, target);
		if (reason === 'immunity') t.setAbility('Water Absorb'); if (reason === 'suppression') p.addVolatile('gastroacid');
		if (reason === 'zero') battle.onEvent('Damage', battle.format, (damage, victim) => victim === target ? 0 : damage);
		use(reason === 'nonpulse' ? 'tackle' : 'waterpulse', p, target, { basePower: 1, ...(reason === 'miss' ? { accuracy: 0 } : {}) });
		assert.equal(target.boosts.spe, 0);
		assert(!p.volatiles.anchoredbatteryspent);
	});
	it('Anchored Battery lowers each damaged spread target once and respects stat-drop protection', () => {
		const [p, t] = setup('Octillery', 'Anchored Battery', true);
		t.setAbility('Clear Body');
		use('waterpulse', p, t, { basePower: 1, target: 'allAdjacentFoes' });
		assert.equal(t.boosts.spe, 0);
		assert.equal(battle.p2.active[1].boosts.spe, -1);
		assert(!p.volatiles.anchoredbatteryspent);
	});
	it('calculator publishes all Own Tempo forms and executes the Octillery Speed drop once', () => {
		const { calculatorMetadata, calculateScenario } = require('../../../dist/sim/custom-calculator');
		const metadata = calculatorMetadata();
		for (const id of before.forms) assert.deepEqual(metadata.species.find(s => Dex.species.get(s.name).id === id).passives, SpeciesPassives[id]);
		const input = { format: 'gen9nofieldsinglesgame', move: 'Water Pulse', samples: 8, seed: 42, actors: Array.from({ length: 4 }, () => ({ species: 'Mew', ability: 'No Ability' })) };
		input.actors[0] = { species: 'Octillery', ability: 'Anchored Battery' };
		assert.equal(calculateScenario(input).exampleLog.filter(l => l.startsWith('|-unboost|') && l.includes('|spe|1')).length, 1);
	});
});
