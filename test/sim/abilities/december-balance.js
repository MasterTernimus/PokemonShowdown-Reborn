'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
const { AbilityComponents } = require('../../../dist/data/ability-components');
const roster = require('./current-roster-approved.json');

describe('December balance pass', () => {
	let battle, user, foe;
	const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	function setup(species, ability, count = 2) {
		const teams = [[{ ...filler, species, ability }, filler], [filler, filler]];
		while (teams.length < count) teams.push([filler]);
		battle = common.createBattle(count === 2 ? {} : { formatid: 'gen9freeforall' + count + 'pmidnightzone' }, teams);
		if (!battle.turn) battle.makeChoices();
		user = battle.p1.active[0];
		foe = battle.p2.active[0];
		for (const p of battle.getAllActive()) p.hp = p.baseMaxhp = p.maxhp = 2400;
		battle.randomizer = n => n;
		battle.randomChance = (n, d) => n >= d;
	}
	function hit(id, source = user, target = foe, options = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, options);
		const hp = target.hp;
		battle.actions.useMove(move, source, { target });
		battle.clearActiveMove();
		return hp - target.hp;
	}
	afterEach(() => battle?.destroy());
	it('checks all reviewed Speed changes and preserves the excluded forms', () => {
		const { SpeedAdjustments } = require('../../../dist/data/stat-balance-approved');
		for (const id of Object.keys(SpeedAdjustments)) {
			assert.deepEqual(Dex.species.get(id).baseStats, roster.stats[id], id);
			assert(!/^(castform|pikachu|beedrill|alakazam|manectric)/.test(id), id);
		}
		assert.equal(Dex.species.get('mothim').baseStats.spe, 95);
		assert.deepEqual(Dex.species.get('altariamega').baseStats, {
			hp: 85, atk: 110, def: 115, spa: 115, spd: 110, spe: 85,
		});
		assert.equal(Dex.species.get('altariamega').bst - Dex.species.get('altaria').bst, 100);
		const pool = Dex.species.getMovePool('delibird', true);
		for (const move of ['present', 'auroraveil', 'tailwind', 'rapidspin', 'fakeout', 'iceshard', 'iciclecrash']) {
			assert(pool.has(move), move);
		}
		for (const move of ['partingshot', 'destinybond', 'memento', 'milkdrink', 'flipturn', 'deluge',
			'futuresight', 'gunkshot', 'drillrun', 'dynamicpunch', 'tripleaxel', 'wideguard']) {
			assert(!pool.has(move), move);
		}
	});
	it('checks all approved spreads and Mega gains', () => {
		for (const id of 'mightyena mightyenamega medicham medichammega beedrill beedrillmega dustox beautifly furret mothim corsola magcargo azumarill chatot kecleon diggersby sunflora sunfloramega mightyenadeso mightyenagrim mightyenamegagrim'.split(' ')) {
			const s = Dex.species.get(id);
			assert.deepEqual(s.baseStats, roster.stats[id], id);
			if (s.isMega) {
				// Mightyena's standalone buff leaves its Mega at 615.
				const gain = id.startsWith('mightyena') ? 75 : 100;
				assert.equal(s.bst, Dex.species.get(s.baseSpecies).bst + gain, id);
			}
		}
		assert.equal(Dex.species.get('beautifly').bst, 480);
		assert.deepEqual(Dex.species.get('starmiemega').passives, ['purepower']);
		assert.deepEqual(AbilityComponents.astralcore, ['starlens', 'misalignedstars']);
		assert.deepEqual(AbilityComponents.unleashedego, ['ultraego', 'levitate']);
		assert(!Dex.moves.get('riptiderampage').desc.includes('Raging Storm'));
		assert.equal(Dex.species.get('gyaradosaevianmega').abilities[0], 'Helios');
		assert.deepEqual(Dex.species.get('hatterenegmax').passives, ['magicbounce']);
		assert.deepEqual(AbilityComponents.dreaddominion, ['hydrabond', 'intimidate']);
		for (const id of ['voidvoice', 'enviousshadow']) assert(!AbilityComponents[id].includes('skyfold'));
		for (const id of ['voidvoice', 'argentdevotion']) {
			assert(!AbilityComponents[id].includes('skyfold'));
			assert(AbilityComponents[id].includes('lastcolour'));
		}
	});
	it('restricts Dark Void even via evolution, forms and Sketch', () => {
		const valid = ['darkrai', 'darkraimega', 'dusknoir', 'dusknoirmega', 'mismagius', 'mismagiusmega'];
		const validator = TeamValidator.get('gen9nofieldsinglesgame');
		for (const id of [...valid, 'banette', 'banettemega', 'banettemegaz', 'dusclops', 'smeargle', 'necturna']) {
			assert.equal(Dex.species.getMovePool(id).has('darkvoid'), valid.includes(id), id);
			const s = Dex.species.get(id);
			if (s.isMega) continue;
			const errors = validator.validateTeam([{ species: s.name, ability: s.abilities[0], moves: ['Dark Void'] }]) || [];
			assert.equal(errors.some(e => /can't learn Dark Void/i.test(e)), !valid.includes(id), id + errors);
		}
		assert(!Dex.species.getMovePool('furret').has('extremespeed'));
		for (const id of ['togekiss', 'meowstic', 'meowsticf', 'meowsticmmega', 'meowsticfmega']) {
			for (const move of ['revivalblessing', 'aeroblast']) assert(!Dex.species.getMovePool(id).has(move), id);
		}
	});
	it('Raging Storm leaves Substitute intact against a weak hit and still bypasses Reflect', () => {
		setup('Mew', 'Raging Storm');
		const clean = hit('tackle');
		foe.side.addSideCondition('reflect', foe);
		assert.equal(hit('tackle'), clean);
		foe.addVolatile('substitute', foe);
		const start = foe.volatiles.substitute.hp;
		assert.equal(hit('tackle'), 0);
		assert(foe.volatiles.substitute.hp < start);
	});
	it('marks one foe without putting it to sleep and ends Bad Dreams after two ticks', () => {
		setup('Darkrai-Mega', 'Nightmare Realm');
		const first = hit('darkpulse');
		assert(foe.volatiles.nightmarerealm);
		assert.equal(foe.status, '');
		assert(hit('darkpulse') > first);
		const hp = foe.hp;
		for (let i = 1; i <= 3; i++) {
			battle.makeChoices('move 1', 'move 1');
			assert.equal(foe.hp, hp - Math.min(2, i) * 300);
		}
		assert(!foe.volatiles.nightmarerealm);
		assert.equal(hit('darkpulse'), first);
		assert(!foe.volatiles.nightmarerealm);
	});
	it('Solar Hydra echoes only the first eligible hit, without repeating drain', () => {
		setup('Sunflora-Mega', 'Solar Hydra');
		user.hp = 1200;
		const a = hit('gigadrain');
		const heal = user.hp - 1200;
		const b = hit('gigadrain');
		assert.equal(a, b + 2 * Math.floor(b / 5));
		assert.equal(user.hp - 1200, 2 * heal);
	});
	it('Void Volley spends Envy once and lowers physical offense if it is higher', () => {
		setup('Gardevoir-Void-Mega', 'Envious Shadow');
		user.hp = 1000;
		foe.storedStats.atk = 400;
		hit('fairywind');
		hit('darkpulse');
		assert(user.volatiles.envyready);
		const hp = user.hp;
		hit('swift');
		assert.equal(user.hp, hp + 300);
		assert.equal(foe.boosts.atk, -1);
		assert(!user.volatiles.envyready);
	});
	for (const count of [3, 4]) {
		it('Shared Anguish retaliates once and caps damage in ' + count + 'P FFA', () => {
			setup('Mew', 'Shared Anguish', count);
			hit('tackle', foe, user, { damage: 1200 });
			hit('tackle', foe, user, { damage: 180 });
			assert.equal(user.foes().length, count - 1);
			for (const p of user.foes()) assert.equal(p.hp, 1920);
		});
	}
});
