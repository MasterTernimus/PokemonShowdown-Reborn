'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const approved = { ...require('./hoenn-mega-approved.json'), ...require('./sinnoh-unova-mega-approved.json'), sevipermega: 'rivalmalice', haxorusmega: 'twincrests', chandeluremega: 'cursedbody' };
let battle;
function setup(species, ability, doubles = false) {
	const set = (species = 'Mew', ability = 'No Ability') => ({ species, ability, moves: ['splash', 'tackle', 'protect', 'poisonfang'] });
	battle = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [[set(species, ability || Dex.species.get(species).abilities[0]), set()], [set(), set()]]);
	battle.makeChoices('team 12', 'team 12');
	const p = battle.p1.active[0], q = battle.p2.active[0];
	if (p.species.id !== Dex.species.get(species).id) p.formeChange(species, null, true);
	battle.field.terrain = '';
	for (const side of battle.sides) for (const m of side.pokemon) m.hp = m.maxhp = m.baseMaxhp = 1200;
	return [p, q];
}
describe('Approved nine Hoenn Mega passive migrations', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('preserves the approved Hoenn splits alongside later migrations without changing selected slots', () => {
		for (const old of require('./hoenn-mega-before.json')) {
			const now = Dex.species.get(old.id);
			assert.deepEqual(now.passives, require('./passive-approval-overlays').current(old.id, old.passives), old.id);
			assert.deepEqual(now.abilities, require('./passive-approval-overlays').abilities(old.id, { ...old.abilities }), old.id);
		}
	});
	for (const [id, passive] of Object.entries(approved)) it(id + ' gains its passive through real Mega evolution and Transform', () => {
		const s = Dex.species.get(id), choice = id === 'flygonmegaz' ? 'megax' : ['gardevoirvoidmega', 'chimechomegay'].includes(id) ? 'megay' : 'mega';
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [[{ species: s.baseSpecies, ability: 'No Ability', item: s.requiredItem, moves: ['splash'] }], [{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }]]);
		battle.makeChoices('team 1', 'team 1');
		battle.makeChoices('move splash ' + choice, 'move splash');
		const p = battle.p1.active[0], q = battle.p2.active[0];
		assert.equal(p.species.id, id);
		assert.deepEqual(p.getPassives(), [passive]);
		q.transformInto(p);
		assert.deepEqual(q.getPassives(), [passive]);
		p.addVolatile('gastroacid');
		assert.deepEqual(p.getPassives(), [passive]);
	});
	for (const id of ['flygonmega', 'flygonmegaz', 'claydolmega', 'chimechomega', 'chimechomegay']) it(id + ' keeps Levitate while suppressed but obeys Gravity and Iron Ball', () => {
		const [p] = setup(id);
		for (const suppressed of [false, true]) {
			if (suppressed) p.addVolatile('gastroacid');
			assert(!p.isGrounded());
			assert(!p.runImmunity('Ground'));
			battle.field.addPseudoWeather('gravity', p);
			assert(p.isGrounded());
			assert(p.runImmunity('Ground'));
			battle.field.removePseudoWeather('gravity');
			p.setItem('ironball');
			assert(p.isGrounded());
			assert(p.runImmunity('Ground'));
			p.clearItem();
		}
	});
	for (const [species, ability, passive, type, base, field] of [
		['Gardevoir-Mega-Z', 'Argent Devotion', 'armorize', 'Steel', 120, 'factoryterrain'],
		['Gardevoir-Void-Mega', 'Envious Shadow', 'duskilate', 'Dark', 130, 'starlightarenaterrain'],
	]) it(ability + ' converts and boosts once through its passive, including field power', () => {
		const [p, q] = setup(species);
		for (const suppressed of [false, true]) {
			if (suppressed) p.addVolatile('gastroacid');
			for (const terrain of ['', field]) {
				battle.field.terrain = terrain;
				const move = Dex.getActiveMove('tackle');
				battle.runEvent('ModifyType', p, q, move, move);
				assert.equal(move.type, type);
				assert.equal(battle.runEvent('BasePower', p, q, move, 100), terrain ? (passive === 'duskilate' ? 225 : 150) : base);
			}
		}
	});
	it('Envious Shadow leaves low-HP power, drops and KO recovery to ordinary rules', () => {
		const [p, q] = setup('Gardevoir-Void-Mega');
		q.hp = 600;
		const move = Dex.getActiveMove('tackle');
		battle.runEvent('ModifyType', p, q, move, move);
		assert.equal(battle.runEvent('BasePower', p, q, move, 100), 130);
		battle.boost({ atk: -3, spa: -3 }, p, q);
		assert.equal(p.boosts.atk, -3);
		assert.equal(p.boosts.spa, -3);
		battle.field.terrain = 'factoryterrain';
		battle.boost({ spe: -2 }, p, q);
		assert.equal(p.boosts.spe, -2);
		p.hp = 100;
		battle.runEvent('AfterFaint', q, p, move, 1);
		assert.equal(p.hp, 100);
	});
	it('Argent Devotion grants Inner Focus and its fencing stance', () => {
		const [p, q] = setup('Gardevoir-Mega-Z', undefined, true), ally = battle.p1.active[1];
		ally.hp = 100;
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(ally.hp, 100);
		assert(p.hasAbility('innerfocus'));
		const move = Dex.getActiveMove('bodyslam');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert.equal(move.secondaries[0].chance, 30);
		assert(!move.ignoreAbility);
	});
	it('Breloom uses Technician once with the local Factory threshold and retains Grass STAB', () => {
		const [p, q] = setup('Breloom-Mega');
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 40), 60);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 70), 70);
		battle.field.terrain = 'factoryterrain';
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 70), 105);
		assert.equal(battle.runEvent('ModifySTAB', p, q, Dex.getActiveMove('leafblade'), 1), 1.5);
		assert(p.hasAbility('poisontouch'));
		assert(!p.hasAbility('corrosion'));
	});
	it('Tremor uses the higher attacking stat on sound moves and respects Soundproof', () => {
		const [p, q] = setup('Flygon-Mega-Z');
		for (const [atk, spa, expected] of [[400, 100, 'atk'], [100, 400, 'spa']]) {
			p.storedStats.atk = atk;
			p.storedStats.spa = spa;
			const move = Dex.getActiveMove('hypervoice');
			battle.runEvent('ModifyMove', p, q, move, move);
			assert.equal(move.overrideOffensiveStat, expected);
			assert.equal(move.category, 'Special');
			assert(move.ignoreScreens);
			assert(!move.ignoreAbility);
		}
		q.setAbility('Soundproof');
		battle.actions.useMove('hypervoice', p, { target: q });
		assert.equal(q.hp, 1200);
	});
	it('Tremor pierces screens with sound, boosts allied sound once and blocks secondary effects', () => {
		const [p, q] = setup('Flygon-Mega-Z', undefined, true), ally = battle.p1.active[1];
		q.side.addSideCondition('lightscreen', q);
		for (const [attacker, id, bypass] of [[p, 'hypervoice', true], [ally, 'hypervoice', false], [p, 'dragonpulse', false]]) {
			const move = Dex.getActiveMove(id);
			battle.runEvent('ModifyMove', attacker, q, move, move);
			assert.equal(!!(move.ignoreScreens || move.infiltrates), bypass);
			assert.equal(battle.runEvent('BasePower', attacker, q, move, 100), move.flags.sound ? (attacker === p ? 150 : 130) : 100);
			const screened = battle.runEvent('ModifyDamage', attacker, q, move, 100);
			assert(bypass ? screened === 100 : screened < 100);
		}
		assert(q.side.sideConditions.lightscreen);
		battle.actions.useMove('boomburst', ally, { target: p });
		assert.equal(p.hp, 1200);
		battle.actions.useMove('hypervoice', q, { target: p });
		assert(p.hp < 1200);
		const hp = p.hp;
		battle.actions.useMove('lowsweep', q, { target: p });
		assert(p.hp < hp);
		assert.equal(p.boosts.spe, 0);
	});
	it("Sirius boosts Drake Fang once and applies Venam's Steel matchup", () => {
		const [p, q] = setup('Seviper-Mega');
		const move = Dex.getActiveMove('drakefang');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert.equal(move.type, 'Dragon');
		assert(!move.breaksProtect);
		assert.equal(battle.runEvent('BasePower', p, q, move, 100), 150);
		assert.equal(move.onEffectiveness.call(battle, -1, q, 'Steel', move), 1);
		assert(move.secondaries.some(s => s.chance === 30 && s.status === 'tox'));
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('crunch'), 100), 150);
	});
	it('Sirius preserves Wasteland replacement order and includes full Corrosion', () => {
		const [p, q] = setup('Seviper-Mega');
		battle.field.terrain = 'wastelandterrain';
		const move = Dex.getActiveMove('poisonfang');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert.deepEqual(move.secondaries.map(s => [s.chance, s.status]), [[2.5, 'frz'], [2.5, 'brn'], [2.5, 'par'], [2.5, 'psn']]);
		assert(p.hasAbility('corrosion'));
		q.setType('Steel');
		assert(!q.trySetStatus('tox', p, Dex.moves.get('toxic')));
		battle.field.terrain = '';
		assert(q.trySetStatus('tox', p, Dex.moves.get('toxic')));
	});
	it('Mega Seviper retains passive Shed Skin and gains Super Luck and tail power', () => {
		const [p, q] = setup('Seviper-Mega');
		assert.equal(p.boosts.accuracy, 0);
		assert.equal(battle.runEvent('ModifyCritRatio', p, q, Dex.getActiveMove('tackle'), 1), 2);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('irontail'), 100), 150);
		p.hp = 100;
		battle.field.terrain = 'dragonsdenterrain';
		battle.runEvent('Residual', p);
		assert.equal(p.hp, 400);
		battle.field.terrain = '';
		battle.actions.useMove(Object.assign(Dex.getActiveMove('irontail'), { accuracy: true }), p, { target: q });
		assert.equal(q.status, '');
	});
	for (const id of ['claydolmega', 'chimechomegay']) it(id + ' retains passive Levitate without the removed Elevate KO boost', () => {
		const [p, q] = setup(id);
		assert.equal(p.hasAbility('elevate'), false);
		assert(p.hasAbilityOrPassive('levitate'));
		assert(!p.getAbilityComponentExclusions().includes('levitate'));
		battle.runEvent('AfterFaint', q, p, Dex.getActiveMove('tackle'), 1);
		assert.equal(Object.values(p.boosts).reduce((a, b) => a + b, 0), 0);
	});
	it('Wind Chime retains Armorize, while Haunted Chime combines Restorative Chime and Cursed Body', () => {
		const [p, q] = setup('Chimecho-Mega');
		const move = Dex.getActiveMove('hypervoice');
		battle.runEvent('ModifyType', p, q, move, move);
		assert.equal(move.type, 'Steel');
		assert.equal(battle.runEvent('BasePower', p, q, move, 100), 120);
		assert(!p.hasAbility('punkrock'));
		p.formeChange('Chimecho-Mega-Y', null, true);
		assert(!p.hasAbility('windpower'));
		assert(p.hasAbility('restorativechime'));
		assert(p.hasAbility('cursedbody'));
		assert(!p.hasAbility('elevate'));
		assert.deepEqual(p.getPassives(), ['levitate']);
	});
	it('Sirius alone lacks Strong Jaw and direct Ground-immunity packages still work', () => {
		const [p, q] = setup('Mew', 'Sirius');
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('poisonfang'), 100), 100);
		battle.destroy();
		const [holder] = setup('Mew', 'Wind Chime');
		assert(!holder.runImmunity('Ground'));
	});
	it('calculator resolves the approved Seviper passive without replacing Sirius', () => {
		const { calculateScenario } = require('../../../dist/sim/custom-calculator');
		const input = { format: 'gen9nofieldsinglesgame', move: 'Drake Fang', samples: 16, seed: 42, actors: [{ species: 'Seviper-Mega', ability: 'Sirius' }, { species: 'Mew', ability: 'No Ability' }, { species: 'Mew', ability: 'No Ability' }, { species: 'Mew', ability: 'No Ability' }] };
		const result = calculateScenario(input);
		assert.deepEqual(result.resolved.actors[0].passives, ['rivalmalice']);
		assert(result.results[1].max > 0);
	});
	it('Sirius drains every Poison HP hit and Rival Malice speeds up its holder', () => {
		const [p, q] = setup('Seviper-Mega');
		p.hp = 100;
		q.setType(['Steel', 'Poison']);
		const hit = () => {
			battle.actions.useMove(Object.assign(Dex.getActiveMove('sludgebomb'), { damage: 60, accuracy: true, secondaries: undefined }), p, { target: q });
			battle.clearActiveMove();
		};
		hit();
		assert.equal(q.status, '');
		assert(q.setStatus('psn', p));
		assert.equal(p.hp, 120);
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 150);
		hit();
		assert.equal(p.hp, 140);
		assert.equal(q.volatiles.healblock.duration, 3);
		p.addVolatile('gastroacid');
		hit();
		assert.equal(p.hp, 160);
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 150);
	});
	it('Venam treats Steel as weak and preserves resistance from Poison', () => {
		const [p, q] = setup('Seviper-Mega');
		battle.randomizer = n => n;
		const hit = types => {
			q.setType(types);
			q.hp = 1200;
			q.cureStatus();
			battle.actions.useMove(Object.assign(Dex.getActiveMove('sludgebomb'), { accuracy: true, willCrit: false, secondaries: undefined }), p, { target: q });
			return 1200 - q.hp;
		};
		const normal = hit(['Normal']), steel = hit(['Steel']), both = hit(['Steel', 'Poison']);
		assert(steel >= normal * 1.95 && steel <= normal * 2.05);
		assert(both >= normal * 0.98 && both <= normal * 1.02);
	});
	it('Sirius does not add automatic poison to a Tail hit', () => {
		const [p, q] = setup('Seviper-Mega');
		battle.actions.useMove(Object.assign(Dex.getActiveMove('poisontail'), { damage: 60, accuracy: true, secondaries: undefined }), p, { target: q });
		assert.equal(q.status, '');
		assert(!p.abilityState.used);
	});
	it('Drake Fang drains and blocks healing against a poisoned foe', () => {
		const [p, q] = setup('Seviper-Mega');
		p.hp = 100;
		q.status = 'psn';
		battle.actions.useMove(Object.assign(Dex.getActiveMove('drakefang'), { damage: 60, accuracy: true, secondaries: undefined }), p, { target: q });
		assert.equal(p.hp, 120);
		assert.equal(q.volatiles.healblock.duration, 3);
		assert.equal(p.ability, 'sirius');
		assert(p.hasAbilityOrPassive('strongjaw'));
	});
	it('Venam drains each hit and preserves native drain', () => {
		const [p, q] = setup('Seviper-Mega');
		p.hp = 100;
		q.hp = q.maxhp = q.baseMaxhp = 10000;
		q.status = 'psn';
		battle.actions.useMove(Object.assign(Dex.getActiveMove('sludgebomb'), { damage: 600, multihit: 3, accuracy: true, secondaries: undefined }), p, { target: q });
		assert.equal(p.hp, 700);
		p.hp = 100;
		battle.actions.useMove(Object.assign(Dex.getActiveMove('sludgebomb'), { damage: 60, drain: [1, 2], accuracy: true, secondaries: undefined }), p, { target: q });
		assert.equal(p.hp, 130);
	});
	it('Venams Kiss passive respects Liquid Ooze, Heal Block, Immunity, protection and Substitute', () => {
		const [p, q] = setup('Seviper-Mega');
		p.hp = 100;
		p.m.dollUsed = true; // Isolate drain reversal from the one-time Cursed Doll heal.
		q.status = 'psn';
		q.setAbility('Liquid Ooze');
		const hit = () => {
			battle.actions.useMove(Object.assign(Dex.getActiveMove('sludgebomb'), { damage: 60, accuracy: true, secondaries: undefined }), p, { target: q });
			battle.clearActiveMove();
		};
		hit();
		assert.equal(p.hp, 80);
		q.setAbility('No Ability');
		p.addVolatile('healblock', q);
		hit();
		assert.equal(p.hp, 80);
		q.cureStatus();
		q.setAbility('Immunity');
		hit();
		assert.equal(q.status, '');
		q.setAbility('No Ability');
		q.addVolatile('protect');
		const hp = q.hp;
		hit();
		assert.equal(q.hp, hp);
		assert.equal(q.status, '');
		q.removeVolatile('protect');
		q.addVolatile('substitute');
		hit();
		assert.equal(q.hp, hp);
		assert.equal(q.status, '');
	});
	it('Rival Malice supplies one Speed boost independent of selected Venam holders', () => {
		const [p, q] = setup('Seviper-Mega', undefined, true), ally = battle.p1.active[1];
		ally.setAbility("Venam's Kiss");
		q.status = 'psn';
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 150);
		p.setAbility("Venam's Kiss");
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 150);
		p.addVolatile('gastroacid');
		ally.addVolatile('gastroacid');
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 150);
	});
	it('selected Venam drains once and adds no poison roll', () => {
		const [p, q] = setup('Seviper-Mega', "Venam's Kiss");
		p.hp = 100;
		q.status = 'psn';
		let attempts = 0;
		const original = q.trySetStatus;
		q.trySetStatus = function (...args) {
			attempts++;
			return original.apply(this, args);
		};
		battle.actions.useMove(Object.assign(Dex.getActiveMove('sludgebomb'), { damage: 60, accuracy: true, secondaries: undefined }), p, { target: q });
		assert.equal(attempts, 0);
		assert.equal(p.hp, 120);
	});
	it('Rival Malice follows Perfect Illusion disguise passives and restores actual passives on reveal', () => {
		const [p, q] = setup('Mew');
		q.formeChange('Seviper-Mega', null, true);
		p.illusion = q;
		p.m.perfectIllusion = true;
		assert.deepEqual(p.getPassives(), ['rivalmalice']);
		assert.deepEqual(p.getSwitchRequestData().passives, ['rivalmalice']);
		q.status = 'psn';
		assert(p.hasAbilityOrPassive('rivalmalice'));
		p.illusion = null;
		assert.deepEqual(p.getPassives(), ['synchronize']);
		assert(!p.hasAbilityOrPassive('rivalmalice'));
	});
	for (const move of ['Poison Fang', 'Sludge Bomb']) it(move + ' calculator damage matches direct seeded battle execution', () => {
		const { calculateScenario, validateScenario, buildCalculatorBattle } = require('../../../dist/sim/custom-calculator');
		const input = { format: 'gen9nofieldsinglesgame', move, samples: 16, seed: 42, actors: [{ species: 'Seviper-Mega', ability: 'Sirius' }, { species: 'Mew', ability: 'No Ability' }, { species: 'Mew', ability: 'No Ability' }, { species: 'Mew', ability: 'No Ability' }] };
		const result = calculateScenario(input), damage = [];
		for (let sample = 0;
			sample < input.samples;
			sample++) {
			const { battle: local, mons } = buildCalculatorBattle(validateScenario(input), sample);
			try {
				const before = mons[1].hp;
				local.actions.runMove(local.dex.moves.get(move), mons[0], mons[0].getLocOf(mons[1]));
				damage.push(before - mons[1].hp);
			} finally {
				local.destroy();
			}
		}
		assert.equal(result.results[1].min, Math.min(...damage));
		assert.equal(result.results[1].max, Math.max(...damage));
	});
});
