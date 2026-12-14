'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Mega Excadrill Deep Bore and Piercing Drill split', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(ability = 'Deep Bore', species = 'Excadrill-Mega') {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[
				{
					species,
					ability,
					moves: [
						'drillrun',
						'hornattack',
						'tackle',
						'splash',
						'furyattack',
						'drillpeck',
						'psychic',
					],
				},
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
			[
				{ species: 'Mew', ability: 'No Ability', moves: ['splash', 'protect'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
		]);
		battle.makeChoices('team 12', 'team 12');
		battle.randomizer = x => x;
		const p = battle.p1.active[0],
			q = battle.p2.active[0];
		for (const x of [p, q]) x.hp = x.maxhp = x.baseMaxhp = 10000;
		return [p, q];
	}
	function use(p, q, id = 'drillrun', patch = {}, options = {}) {
		battle.clearActiveMove();
		const m = Dex.getActiveMove(id);
		Object.assign(m, { accuracy: true, willCrit: false, secondaries: null }, patch);
		battle.actions.runMove(m, p, p.getLocOf(q), options);
		return battle.activeMove;
	}
	const hazards = [
		'spikes',
		'toxicspikes',
		'stealthrock',
		'stickyweb',
		'gmaxsteelsurge',
		'dragonrend',
	];
	function seed(p, q) {
		p.side.addSideCondition('spikes', q);
		p.addVolatile('leechseed', q);
		p.addVolatile('partiallytrapped', q, Dex.moves.get('bind'));
	}
	it('changes only Mega assignment and primitive identity', () => {
		const [p] = setup();
		assert.deepEqual(p.getPassives(), ['piercingdrill']);
		assert.equal(p.ability, 'deepbore');
		assert.deepEqual(Dex.species.get('excadrill').passives, ['toughclaws']);
		assert.deepEqual(require('../../../dist/data/ability-components').AbilityComponents.deepbore, [
			'moldbreaker',
			'powerdrill',
		]);
		for (const k of ['onStart', 'onModifyMove', 'onBasePower'])
			assert.equal(Dex.abilities.get('piercingdrill')[k], undefined);
		assert(!p.hasAbilityOrPassive('overcoat'));
	});
	for (const field of [
		'',
		'rockyterrain',
		'mountainterrain',
		'snowymountainterrain',
		'caveterrain',
		'volcanicterrain',
	])
		it('Power Drill parity without duplicates on ' + (field || 'no field'), () => {
			const [p, q] = setup();
			battle.field.terrain = field;
			for (const id of [
				'drillrun',
				'drillpeck',
				'hornattack',
				'horndrill',
				'hornleech',
				'megahorn',
				'smartstrike',
				'tackle',
			]) {
				const m = Dex.getActiveMove(id),
					actual = battle.runEvent('BasePower', p, q, m, 1000);
				p.ability = 'powerdrill';
				const expected = battle.runEvent('BasePower', p, q, m, 1000);
				p.ability = 'deepbore';
				assert.equal(actual, expected, id);
				battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, q);
				assert(m.ignoreAbility);
				if (field && (m.flags.drill || m.flags.horn)) assert(!m.flags.protect);
			}
		});
	for (const protect of [
		'protect',
		'detect',
		'kingsshield',
		'spikyshield',
		'banefulbunker',
		'silktrap',
		'burningbulwark',
		'obstruct',
	])
		it('passive routes through ' + protect + ' at quarter damage', () => {
			const [p, q] = setup('No Ability');
			const hp = q.hp;
			use(p, q, 'tackle');
			const normal = hp - q.hp;
			q.hp = hp;
			q.addVolatile(protect === 'detect' ? 'protect' : protect, q);
			use(p, q, 'tackle');
			assert.equal(hp - q.hp, battle.modify(normal, 0.25));
			assert.equal(p.boosts.spe, protect === 'silktrap' ? -1 : 0);
			assert.equal(p.status, protect === 'burningbulwark' ? 'brn' : '');
			assert.equal(p.boosts.atk, protect === 'kingsshield' ? -2 : 0);
			assert.equal(p.boosts.def, protect === 'obstruct' ? -2 : 0);
		});
	it('noncontact attacks stay blocked and unprotected contact stays full under suppression', () => {
		const [p, q] = setup('No Ability');
		q.addVolatile('protect', q);
		const hp = q.hp;
		use(p, q, 'psychic');
		assert.equal(q.hp, hp);
		p.setAbility('Deep Bore');
		p.addVolatile('gastroacid');
		use(p, q, 'tackle');
		assert(q.hp < hp);
		assert(!p.hasAbility('moldbreaker'));
	});
	it('favored-field Power Drill overlap still applies one quarter damage', () => {
		const [p, q] = setup();
		battle.field.terrain = 'rockyterrain';
		const hp = q.hp;
		use(p, q);
		const normal = hp - q.hp;
		q.hp = hp;
		q.addVolatile('protect', q);
		const m = use(p, q);
		assert.equal(hp - q.hp, battle.modify(normal, 0.25));
		assert(q.getMoveHitData(m).bypassProtect);
	});
	it('cleans every own hazard, seed and binding after the whole move, no Rapid Spin or Speed', () => {
		const [p, q] = setup();
		for (const h of hazards) {
			assert(p.side.addSideCondition(h, q), h);
			q.side.addSideCondition(h, p);
		}
		p.addVolatile('leechseed', q);
		p.addVolatile('partiallytrapped', q, Dex.moves.get('bind'));
		const before = battle.log.length;
		use(p, q, 'furyattack', { multihit: 3 });
		for (const h of hazards) {
			assert(!p.side.sideConditions[h], h);
			assert(q.side.sideConditions[h], h);
		}
		assert(!p.volatiles.leechseed);
		assert(!p.volatiles.partiallytrapped);
		assert(p.m.deepBoreUsed);
		assert.equal(p.boosts.spe, 0);
		assert.equal(
			battle.log.slice(before).filter(l => l.includes('|-activate|') && l.includes('Deep Bore'))
				.length,
			1
		);
		assert(!battle.log.slice(before).some(l => l.includes('Rapid Spin')));
	});
	it('does not spend when clean; spends once per entry and not reset by restart or replacement', () => {
		const [p, q] = setup();
		use(p, q);
		assert(!p.m.deepBoreUsed);
		seed(p, q);
		use(p, q);
		assert(p.m.deepBoreUsed);
		seed(p, q);
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		p.setAbility('No Ability');
		p.setAbility('Deep Bore');
		use(p, q);
		assert(p.side.sideConditions.spikes);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert(!p.m.deepBoreUsed);
		use(p, q);
		assert(!p.side.sideConditions.spikes);
	});
	for (const mode of [
		'miss',
		'immune',
		'substitute',
		'nonqualifying',
		'called',
		'instruct',
		'external',
		'fainted',
		'suppressed',
	])
		it('does not clean or spend on ' + mode, () => {
			const [p, q] = setup();
			seed(p, q);
			let id = 'drillrun';
			const patch = {};
			const options = {};
			if (mode === 'miss') {
				id = 'hornattack'; // Claw Drill sets its own accuracy when Drill Run converts.
				patch.accuracy = 0;
			}
			if (mode === 'immune') q.setType('Flying');
			if (mode === 'substitute') {
				id = 'hornattack'; // Mega Excadrill’s Drill Run becomes Claw Drill, which pierces Substitute.
				q.addVolatile('substitute', q);
			}
			if (mode === 'nonqualifying') id = 'tackle';
			if (mode === 'called') options.sourceEffect = Dex.moves.get('sleeptalk');
			if (mode === 'instruct') patch.sourceEffect = 'instruct';
			if (mode === 'external') options.externalMove = true;
			if (mode === 'fainted') {
				p.hp = 1;
				q.setAbility('Iron Barbs');
			}
			if (mode === 'suppressed') p.addVolatile('gastroacid');
			use(p, q, id, patch, options);
			assert(p.side.sideConditions.spikes);
			assert(!p.m.deepBoreUsed);
		});
	it('only HP damage qualifies: blocked noncontact drill preserves use', () => {
		const [p, q] = setup();
		seed(p, q);
		q.addVolatile('protect', q);
		use(p, q, 'drillpeck', { flags: { ...Dex.moves.get('drillpeck').flags, contact: 0 } });
		assert(p.side.sideConditions.spikes);
		assert(!p.m.deepBoreUsed);
	});
	it('does not remove an unrelated trapping volatile', () => {
		const [p, q] = setup();
		p.addVolatile('trapped', q, Dex.moves.get('meanlook'));
		seed(p, q);
		use(p, q);
		assert(p.volatiles.trapped);
	});

	it('Mold Breaker belongs only to Deep Bore, not its passive', () => {
		const [p, q] = setup('No Ability');
		q.setAbility('Levitate');
		const hp = q.hp;
		use(p, q);
		assert.equal(q.hp, hp);
		p.setAbility('Deep Bore');
		use(p, q);
		assert(q.hp < hp);
	});
	it('Max Guard remains a separate full block even on a favored field', () => {
		const [p, q] = setup();
		battle.field.terrain = 'rockyterrain';
		seed(p, q);
		q.addVolatile('maxguard', q);
		const hp = q.hp;
		use(p, q);
		assert.equal(q.hp, hp);
		assert(!p.m.deepBoreUsed);
	});
	it('raw contact flags match upstream even with Protective Pads', () => {
		const [p, q] = setup('No Ability');
		p.setItem('Protective Pads');
		q.addVolatile('protect', q);
		const hp = q.hp;
		use(p, q, 'tackle');
		assert(q.hp < hp);
	});
	for (const [guard, target, priority] of [
		['wideguard', 'allAdjacentFoes', 0],
		['quickguard', 'normal', 1],
	])
		it('passive pierces ' + guard + ' at quarter damage', () => {
			const [p, q] = setup('No Ability');
			const hp = q.hp;
			use(p, q, 'tackle', { target, priority });
			const normal = hp - q.hp;
			q.hp = hp;
			q.side.addSideCondition(guard, q);
			use(p, q, 'tackle', { target, priority });
			assert.equal(hp - q.hp, battle.modify(normal, 0.25));
		});
	it('actual ally HP damage cannot clean the holder side', () => {
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [
			[
				{ species: 'Excadrill-Mega', ability: 'Deep Bore', moves: ['drillrun'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
			[
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
				{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			],
		]);
		battle.makeChoices('team 12', 'team 12');
		const p = battle.p1.active[0],
			a = battle.p1.active[1],
			q = battle.p2.active[0];
		seed(p, q);
		const hp = a.hp;
		use(p, a);
		assert(a.hp < hp);
		assert(p.side.sideConditions.spikes);
		assert(!p.m.deepBoreUsed);
	});
	it('calculator uses Deep Bore and the passive split with Power Drill damage parity', () => {
		const { calculateScenario, calculatorMetadata } = require('../../../dist/sim/custom-calculator');
		const species = calculatorMetadata().species.find(p => p.name === 'Excadrill-Mega');
		assert.equal(species.abilities[0], 'Deep Bore');
		assert.deepEqual(species.passives, ['piercingdrill']);
		for (const field of ['', 'rockyterrain']) {
			const input = {
				format: 'gen9nofieldsinglesgame',
				field,
				move: 'drillrun',
				samples: 32,
				seed: 42,
				actors: [
					{ species: 'Excadrill-Mega', ability: 'Deep Bore' },
					{ species: 'Mew', ability: 'No Ability' },
					{ species: 'Mew', ability: 'No Ability' },
					{ species: 'Mew', ability: 'No Ability' },
				],
			};
			const actual = calculateScenario(input).results;
			input.actors[0].ability = 'Power Drill';
			assert.deepEqual(calculateScenario(input).results, actual);
		}
	});

	it('real Mega Evolution swaps Overcoat for Piercing Drill without refreshing an entry use', () => {
		const [p, q] = setup('Deep Bore', 'Excadrill');
		assert.deepEqual(p.getPassives(), ['toughclaws']);
		p.setItem('Excadrite');
		p.canMegaEvo = battle.actions.canMegaEvo(p);
		seed(p, q);
		use(p, q);
		assert(p.m.deepBoreUsed);
		assert(battle.actions.runMegaEvo(p));
		assert.equal(p.species.id, 'excadrillmega');
		assert.equal(p.ability, 'deepbore');
		assert.deepEqual(p.getPassives(), ['piercingdrill']);
		assert(p.m.deepBoreUsed);
	});
});
