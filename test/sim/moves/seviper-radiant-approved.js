'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex, TeamValidator } = require('../../../dist/sim');
describe('Approved Seviper sustain, fang-tail move and Radiant Assault', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(ability = "Venam's Kiss", species = 'Seviper', doubles = false) {
		const mon = (species, ability) => ({
			species,
			ability,
			moves: ['protect', 'coil', 'poisontail', 'venamskiss'],
		});
		battle = common.createBattle(
			{ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' },
			[
				doubles ? [mon(species, ability), mon('Mew', 'No Ability')] : [mon(species, ability)],
				doubles ? [mon('Mew', 'No Ability'), mon('Mew', 'No Ability')] : [mon('Mew', 'No Ability')],
			]
		);
		battle.makeChoices();
		for (const t of battle.getAllActive()) t.removeVolatile('protect');
		battle.randomizer = x => x;
		battle.randomChance = (n, d) => n >= d;
		const p = battle.p1.active[0],
			q = battle.p2.active[0];
		p.baseMaxhp = p.maxhp = 800;
		p.hp = 100;
		for (const t of p.foes()) t.hp = t.maxhp = 10000;
		return [p, q];
	}
	function hit(p, q, id = 'poisontail', extra = {}) {
		if (!p.moveSlots.some(s => s.id === id))
			p.moveSlots.push({
				move: Dex.moves.get(id).name,
				id,
				pp: 20,
				maxpp: 20,
				target: Dex.moves.get(id).target,
				disabled: false,
				used: false,
			});
		const m = Object.assign(
			Dex.getActiveMove(id),
			{ accuracy: true, willCrit: false, secondaries: [] },
			extra
		);
		battle.actions.runMove(m, p, p.getLocOf(q));
		return m;
	}
	it("base hidden slot is Venam's Strike and Accumulation is no longer legal", () => {
		assert.equal(Dex.species.get('seviper').abilities.H, "Venam's Strike");
		const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
		const set = {
			species: 'Seviper',
			ability: 'Accumulation',
			moves: ['protect', 'coil', 'poisontail'],
			evs: {},
			ivs: {},
		};
		assert(validator.validateSet(set)?.some(x => /ability|Accumulation/i.test(x)));
		assert(!validator.validateSet({ ...set, ability: "Venam's Kiss" }));
	});
	it('Protect/Coil/Protect grants no free Stockpile before real Mega Evolution', () => {
		const [p, q] = setup();
		p.setItem('Sevipite');
		p.canMegaEvo = 'Seviper-Mega';
		q.moveSlots = [
			{
				move: 'Splash',
				id: 'splash',
				pp: 40,
				maxpp: 40,
				target: 'self',
				disabled: false,
				used: false,
			},
		];
		for (const move of ['protect', 'coil', 'protect'])
			battle.makeChoices('move ' + move, 'move splash');
		assert(!p.volatiles.stockpile);
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.def, 1);
		assert.equal(p.boosts.spd, 0);
		assert(battle.actions.runMegaEvo(p));
		assert.equal(p.ability, 'sirius');
		assert(!p.volatiles.stockpile);
		assert.equal(p.boosts.def, 1);
	});
	for (const ability of ["Venam's Kiss", 'Sirius'])
		for (const item of ['', 'Big Root'])
			it(ability + ' drains every multihit with doubled max HP and ' + item, () => {
				const [p, q] = setup(ability, ability === 'Sirius' ? 'Seviper-Mega' : 'Seviper');
				p.maxhp = 1600;
				if (item) p.setItem(item);
				q.status = 'psn';
				hit(p, q, 'poisontail', { damage: 300, multihit: 3 });
				assert.equal(p.hp, item ? 490 : 400);
				assert.equal(q.volatiles.healblock.duration, 3);
				hit(p, q, 'poisontail', { damage: 300 });
				assert.equal(p.hp, item ? 620 : 500);
			});
	it('one-third drain rate against fresh and existing poison', () => {
		const [p, q] = setup();
		hit(p, q, 'poisontail', { damage: 60 });
		assert.equal(p.hp, 120);
		assert.equal(q.status, '');
		assert(!q.volatiles.healblock);
		q.setStatus('psn', p);
		hit(p, q, 'poisontail', { damage: 60 });
		assert.equal(p.hp, 140);
	});
	it('drains each spread target', () => {
		const [p, q] = setup("Venam's Kiss", 'Seviper', true);
		for (const t of p.foes()) t.status = 'psn';
		hit(p, q, 'sludgewave', { damage: 300 });
		assert.equal(p.hp, 300, battle.log.join(' | '));
		for (const t of p.foes()) assert(t.volatiles.healblock);
	});
	for (const ability of ["Venam's Kiss", 'Sirius'])
		for (const status of ['', 'psn', 'tox', 'brn'])
			it(
				ability +
				' drains ' +
				(status || 'unstatused') +
				' foes exactly once per hit',
				() => {
					const [p, q] = setup(ability, ability === 'Sirius' ? 'Seviper-Mega' : 'Seviper');
					q.status = status;
					hit(p, q, 'poisontail', { damage: 60 });
					assert.equal(p.hp, 120);
					hit(p, q, 'poisontail', { damage: 300, multihit: 3 });
					assert.equal(p.hp, 420);
					hit(p, q, 'poisontail', { damage: 300 });
					assert.equal(p.hp, 520);
				}
			);
	for (const ability of ["Venam's Kiss", 'Sirius'])
		it(ability + ' adds no second drain to an existing draining attack', () => {
			const [p, q] = setup(ability, ability === 'Sirius' ? 'Seviper-Mega' : 'Seviper');
			hit(p, q, 'poisontail', { damage: 60, drain: [1, 2] });
			assert.equal(p.hp, 130);
			assert(!p.volatiles.venamskissturn);
			assert(!Dex.moves.get('venamskiss').drain);
		});
	it('drains one third on consecutive turns', () => {
		const [p, q] = setup();
		hit(p, q, 'poisontail', { damage: 900 });
		assert.equal(p.hp, 400);
		battle.makeChoices('move coil', 'move coil');
		p.hp = 100;
		hit(p, q, 'poisontail', { damage: 900 });
		assert.equal(p.hp, 400);
	});
	it('native drain stays absent, Substitute does not heal, Heal Block and Liquid Ooze remain', () => {
		const [p, q] = setup();
		assert(!Dex.moves.get('poisontail').drain);
		q.status = 'psn';
		q.addVolatile('substitute');
		q.volatiles.substitute.hp = 1000;
		hit(p, q, 'poisontail', { damage: 60 });
		assert.equal(p.hp, 100);
		q.removeVolatile('substitute');
		p.addVolatile('healblock');
		hit(p, q, 'poisontail', { damage: 60 });
		assert.equal(p.hp, 100);
		p.removeVolatile('healblock');
		q.setAbility('Liquid Ooze');
		hit(p, q, 'poisontail', { damage: 60 });
		assert.equal(p.hp, 80);
	});
	for (const [ability, power] of [
		['No Ability', 100],
		['Strong Jaw', 150],
		['Whiplash', 150],
		['Black Viper', 150],
		['Apex Venom', 150],
		['Sirius', 225],
	])
		it('Venams Kiss bite/tail boost ' + ability, () => {
			const [p, q] = setup(ability, 'Mew');
			const m = Dex.getActiveMove('venamskiss');
			assert(m.flags.bite && m.flags.tail);
			battle.runEvent('ModifyMove', p, q, m, m);
			assert.equal(battle.runEvent('BasePower', p, q, m, 100), power);
		});
	for (const ability of ['Black Viper', 'Sirius'])
		for (const field of ['', 'dragonsdenterrain'])
			it(ability + ' Shed Skin executes once on ' + field, () => {
				const [p] = setup(ability, ability === 'Sirius' ? 'Seviper-Mega' : 'Seviper');
				if (field) battle.field.terrain = field;
				p.status = 'par';
				p.boosts.atk = -1;
				let rolls = 0;
				battle.randomChance = () => {
					rolls++;
					return true;
				};
				battle.fieldEvent('Residual');
				assert.equal(rolls, field ? 0 : 1);
				assert.equal(p.hp, 300);
				assert.equal(p.status, '');
				assert.equal(Dex.abilities.get('rivalmalice').onResidualOrder, Dex.abilities.get('shedskin').onResidualOrder);
			});
	const states = [
		'ordinary',
		'mega',
		'dynamax',
		'gmax',
		'stellar',
		'overlap',
		'othertera',
		'primal',
		'ultra',
		'megastone',
		'zcrystal',
	];
	for (const state of states)
		it('Radiant Assault current state ' + state, () => {
			const [p, q] = setup('No Ability', 'Mew');
			p.storedStats.atk = p.storedStats.spa = 200;
			q.setType(['Normal', 'Psychic']);
			if (['mega', 'overlap'].includes(state)) q.species = Dex.species.get('Charizard-Mega-X');
			if (['dynamax', 'overlap'].includes(state))
				q.volatiles.dynamax = { id: 'dynamax', target: q, duration: 3 };
			if (state === 'gmax') q.species = Dex.species.get('Charizard-Gmax');
			if (['stellar', 'overlap'].includes(state)) q.terastallized = 'Stellar';
			if (state === 'othertera') q.terastallized = 'Fire';
			if (state === 'primal') q.species = Dex.species.get('Groudon-Primal');
			if (state === 'ultra') q.species = Dex.species.get('Necrozma-Ultra');
			if (state === 'megastone') q.setItem('Charizardite X');
			if (state === 'zcrystal') q.setItem('Normalium Z');
			const qualifies = ['mega', 'gmax', 'stellar', 'othertera', 'overlap', 'zcrystal'].includes(state);
			const m = Dex.getActiveMove('radiantassault');
			m.willCrit = false;
			m.spreadHit = false;
			assert.equal(q.runEffectiveness(m), qualifies ? 1 : 0);
			const actual = battle.actions.getDamage(p, q, m);
			const control = Object.assign(Dex.getActiveMove('radiantassault'), {
				id: 'radiantcontrol',
				onEffectiveness: undefined,
				willCrit: false,
				spreadHit: false,
			});
			const base = battle.actions.getDamage(p, q, control);
			assert(Math.abs(actual - base * (qualifies ? 2 : 1)) <= 3, `${state}: ${base} -> ${actual}`);
		});
	it('Radiant Assault uses the higher attacking stat and targets opposing slots', () => {
		const [p, q] = setup('No Ability', 'Mew', true);
		p.storedStats.atk = 100;
		p.storedStats.spa = 300;
		q.hp = 1;
		const m = hit(p, q, 'radiantassault');
		assert.equal(m.basePower, 110);
		assert.equal(m.target, 'allAdjacentFoes');
		const adaptive = Dex.getActiveMove('radiantassault');
		battle.singleEvent('ModifyMove', adaptive, {}, p, q, adaptive, adaptive);
		assert.equal(adaptive.category, 'Special');
		assert(q.fainted || !q.hp);
		assert(!p.volatiles.mustrecharge);
	});
	it('Radiant Assault allows another move after a surviving hit', () => {
		const [p, q] = setup('No Ability', 'Mew');
		hit(p, q, 'radiantassault');
		assert(!p.volatiles.mustrecharge, battle.log.join(' | '));
	});
	it('Sirius respects Protect and preserves the move secondary', () => {
		const [p, q] = setup('Sirius', 'Seviper-Mega');
		const m = Dex.getActiveMove('venamskiss');
		battle.runEvent('ModifyMove', p, q, m, m);
		assert(!m.breaksProtect);
		assert.deepEqual(m.secondaries, Dex.moves.get('venamskiss').secondaries);
		q.addVolatile('protect');
		const hp = q.hp;
		hit(p, q, 'venamskiss', { damage: 60 });
		assert.equal(q.hp, hp);
	});
	for (const ability of ['Black Viper', 'Sirius'])
		it(ability + ' first tail hit bad-poison behavior', () => {
			const [p, q] = setup(ability, ability === 'Sirius' ? 'Seviper-Mega' : 'Seviper');
			hit(p, q, 'venamskiss', { damage: 60 });
			assert.equal(q.status, ability === 'Black Viper' ? 'tox' : '');
		});

	it('move search finds Venams Kiss under bite, tail and their intersection', () => {
		const search = require('../../../dist/server/chat-plugins/datasearch').testables;
		for (const query of ['bite', 'fang', 'tail', 'bite, tail', 'fang, tail']) {
			const result = search.runMovesearch(query, 'ms', '/ms ' + query);
			assert(
				result.results?.includes(Dex.moves.get('venamskiss').name) ||
				result.dt === Dex.moves.get('venamskiss').name,
				JSON.stringify(result)
			);
		}
	});
	it('tail command lists Venams Kiss', () => {
		let html = '';
		require('../../../dist/server/chat-plugins/datasearch').commands.tail.call(
			{
				checkBroadcast() {},
				sendReplyBox(value) {
					html = value;
				},
			},
			''
		);
		assert(html.includes('/moves/venamskiss'));
	});
});
