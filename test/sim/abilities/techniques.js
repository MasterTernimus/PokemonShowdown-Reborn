'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Technique abilities', () => {
	let battle, user, foe;
	afterEach(() => battle?.destroy());
	const bench = () => ({ species: 'Blissey', ability: 'No Ability', moves: ['splash'] });
	function setup(ability, moves, species = 'Electivire', target = bench()) {
		battle = common.createBattle({}, [
			[{ species, ability, moves }, bench()],
			[target, bench()],
		]);
		user = battle.p1.active[0];
		foe = battle.p2.active[0];
	}
	function use(id, source = user) {
		battle.actions.runMove(id, source, 1);
	}
	function switchBoth() {
		battle.makeChoices('switch 2', 'switch 2');
		battle.makeChoices('switch 2', 'switch 2');
		assert.equal(battle.p1.active[0], user);
		assert.equal(battle.p2.active[0], foe);
	}
	for (const [ability, species, move] of [
		['Maximum Output', 'Clawitzer Armarouge Exploud', 'focusblast'],
		['Sky Fold', 'Xatu MrMime Orbeetle Swoobat Noctowl Starmie Gardevoir GardevoirVoid Drifblim', 'psychic'],
		['Thunder God', 'Pawmot Raichu Electivire Toxtricity ToxtricityLowKey', 'thunderpunch'],
		['Thunder God', 'Luxray', 'wildcharge'],
	]) {
		it(ability + ' is legal with ' + move + ' on ' + species, () => {
			const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
			for (const name of species.split(' ')) {
				const mon = Dex.species.get(name);
				const slot = { clawitzer: 'H', exploud: '0', orbeetle: 'H', starmie: 'H', drifblim: 'H',
					raichu: '0', toxtricity: '1', armarouge: 'H', xatu: 'H',
					mrmime: '1', swoobat: '1', noctowl: '1', gardevoir: '1', gardevoirvoid: '1', pawmot: '1',
					electivire: '1', toxtricitylowkey: '1', luxray: '0' }[mon.id] || 'S';
				assert.equal(mon.abilities[slot], ability);
				assert(Dex.species.getMovePool(mon.id, true).has(move), name);
				const errors = validator.validateTeam([{ species: mon.name, ability, moves: [move] }]);
				assert(!errors, String(errors));
			}
		});
	}
	for (const ability of ['Solar Power', 'Lightning Rod', 'Speed Boost']) {
		it('Zebstrika retains Thunder God and Static with ' + ability, () => {
			const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
			const errors = validator.validateTeam([{ species: 'Zebstrika', ability, moves: ['wildcharge'] }]);
			assert(!errors, String(errors));
			setup(ability, ['flamecharge', 'spark', 'splash'], 'Zebstrika', { ...bench(), moves: ['tackle', 'splash'] });
			assert.deepEqual(user.getPassives(), ['thundergod']);
			assert(user.hasAbilityOrPassive('static'));
			user.boosts.atk = -4;
			const spark = Dex.getActiveMove('spark');
			assert.equal(battle.runEvent('BasePower', user, foe, spark, 100), 115);
			use('flamecharge');
			assert(foe.volatiles.positivecharge);
			use('flamecharge');
			assert(foe.volatiles.polarized);
			switchBoth();
			assert(foe.volatiles.polarized);
			assert.equal(battle.runEvent('BasePower', user, foe, spark, 100), 150);
			user.hp = Math.floor(user.maxhp / 2);
			use('spark');
			assert(!foe.volatiles.polarized);
			assert(user.volatiles.mythicalbeastamber);
		});
	}
	it('rolls Static once on contact with passive Thunder God', () => {
		setup('Solar Power', ['splash'], 'Zebstrika', { ...bench(), moves: ['tackle'] });
		let rolls = 0;
		battle.randomChance = (n, d) => {
			if (n === 3 && d === 10) rolls++;
			return n >= d || (n === 3 && d === 10);
		};
		use('tackle', foe);
		assert.equal(foe.status, 'par');
		assert.equal(rolls, 1);
	});
	for (const ability of ['Sniper', 'Anchored Battery', 'No Guard']) {
		it('Octillery uses passive Maximum Output with ' + ability, () => {
			const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
			const errors = validator.validateTeam([{ species: 'Octillery', ability, moves: ['focusblast'] }]);
			assert(!errors, String(errors));
			setup(ability, ['focusblast'], 'Octillery', { ...bench(), moves: ['tackle'] });
			assert.deepEqual(user.getPassives(), ['maximumoutput']);
			assert(user.hasAbilityOrPassive('innerfocus'));
			assert(!user.addVolatile('flinch', foe));
			assert.equal(user.getMoves()[0].move, 'Granite Blast');
			assert.equal(battle.runEvent('BasePower', user, foe, Dex.getActiveMove('icebeam'), 100), 120);
			use('tackle', foe);
			assert(user.volatiles.fulloutput);
			use('focusblast');
			const shot = battle.activeMove;
			assert.equal(shot.name, 'Granite Blast');
			assert(shot.fullOutput && shot.ignoreNegativeOffensive && shot.ignoreScreens);
			assert.equal(battle.runEvent('BasePower', user, foe, shot, 100), ability === 'Anchored Battery' ? 225 : 150);
			assert(!user.volatiles.fulloutput);
			use('tackle', foe);
			assert(!user.volatiles.fulloutput);
		});
	}
	it('replaces only Tablets of Ruin on Sigilyph', () => {
		assert.deepEqual(Dex.species.get('sigilyph').abilities,
			{ 0: 'Sky Fold', 1: 'Magic Guard', H: 'Tinted Lens', S: 'Aevian Grief' });
		setup('Sky Fold', ['psychic'], 'Sigilyph');
		use('psychic');
		assert.equal(battle.activeMove.name, 'Thin Ice Breaker');
	});
	for (const [species, ability, signature, move, component] of [
		['Gardevoir-Mega', 'Void Voice', 'Guard Song', 'hypervoice', 'queenlymajesty'],
		['Gardevoir-Mega-Alt', 'Void Voice', 'Guard Song', 'hypervoice', 'queenlymajesty'],
		['Gardevoir-Mega-Z', 'Argent Devotion', 'Veil Slash', 'slash', 'innerfocus'],
		['Gardevoir-Void-Mega', 'Envious Shadow', 'Void Volley', 'swift', 'misalignedstars'],
	]) {
		it(species + ' keeps its signature and correct access to Sky Fold', () => {
			setup(ability, ['psychic', move], species, { ...bench(), moves: ['watergun', 'gust'] });
			if (ability !== 'Argent Devotion') {
				assert(user.hasAbility(component));
				assert(!user.hasAbility(['skyfold', 'windpower']));
				assert(!user.volatiles.skyfoldguard);
				const names = user.getMoves().map(m => m.move);
				assert(names.includes(signature) && names.includes('Psychic'), names.join(', '));
				return;
			}
			assert(user.hasAbility(component) && user.hasAbility('skyfold') && user.hasAbility('windpower'));
			assert(user.volatiles.skyfoldguard);
			const requests = user.getMoves().map(m => m.move);
			assert(requests.includes(signature) && requests.includes('Thin Ice Breaker'), requests.join(', '));
			use('gust', foe);
			assert.equal(user.boosts.spa, 1);
			assert(user.volatiles.skyfoldguard);
			use('watergun', foe);
			assert(user.volatiles.distortedspace);
			use('psychic');
			assert.equal(battle.activeMove.name, 'Thin Ice Breaker');
			assert.equal(battle.activeMove.basePower, 110);
			assert(!user.volatiles.distortedspace);
		});
	}
	it('clears stored Sky Fold effects when evolving into Void Voice', () => {
		setup('Sky Fold', ['psychic', 'hypervoice'], 'Gardevoir', { ...bench(), moves: ['watergun'] });
		use('watergun', foe);
		assert(user.volatiles.distortedspace);
		assert(user.formeChange('Gardevoir-Mega', battle.dex.items.get('gardevoirite'), true));
		assert(user.hasAbility('voidvoice'));
		assert(!user.volatiles.distortedspace && !user.volatiles.skyfoldguard && !user.volatiles.skyfoldspent);
		use('psychic');
		assert.equal(battle.activeMove.name, 'Psychic');
		assert(!user.volatiles.skyfoldguard);
	});
	it('banks contact per opponent across switches by either side and spends only on a real hit', () => {
		setup('Thunder God', ['nuzzle', 'thunderpunch', 'tackle', 'splash']);
		foe.boosts.def = 6;
		use('tackle');
		assert(foe.volatiles.positivecharge);
		battle.makeChoices('move 4', 'switch 2');
		assert(!battle.p2.active[0].volatiles.positivecharge);
		battle.makeChoices('move 4', 'switch 2');
		assert(foe.volatiles.positivecharge);
		use('tackle');
		assert(foe.volatiles.polarized);
		switchBoth();
		assert(foe.volatiles.polarized);
		foe.addVolatile('protect');
		use('thunderpunch');
		assert(!user.m.amberEarned);
		assert(foe.volatiles.polarized);
		foe.removeVolatile('protect');
		foe.hp = foe.maxhp;
		user.boosts.atk = -4;
		use('thunderpunch');
		assert.equal(battle.activeMove.name, 'Lightning Rend');
		assert(user.volatiles.amberearned);
		assert(!foe.volatiles.polarized && !foe.volatiles.positivecharge);
		switchBoth();
		assert(user.volatiles.amberearned);
		user.hp = Math.floor(user.maxhp / 2);
		battle.runEvent('Update', user);
		assert(user.volatiles.mythicalbeastamber);
		switchBoth();
		assert(!user.volatiles.mythicalbeastamber);
		assert(user.m.amberUsed);
	});
	it('survives low HP without unlocking, then awakens immediately on discharge for three turns', () => {
		setup('Thunder God', ['tackle', 'thunderpunch', 'splash']);
		foe.setStatus('par');
		user.hp = Math.floor(user.maxhp / 2);
		user.setStatus('brn');
		battle.runEvent('Update', user);
		assert(!user.m.amberUsed);
		use('tackle');
		assert(foe.volatiles.polarized);
		const speed = user.getStat('spe');
		const atk = user.getStat('atk');
		use('thunderpunch');
		assert(user.volatiles.mythicalbeastamber);
		assert.equal(user.status, '');
		assert.equal(user.getStat('spe'), Math.floor(speed * 1.5));
		assert.equal(user.getStat('atk'), Math.floor(atk * 1.5));
		const hp = user.hp;
		battle.heal(100, user, user, Dex.moves.get('recover'));
		assert.equal(user.hp, hp);
		for (let i = 1; i <= 3; i++) {
			battle.makeChoices('move 3', 'move 1');
			assert.equal(user.hp, hp - i * Math.floor(user.maxhp / 8));
			assert.equal(!!user.volatiles.mythicalbeastamber, i < 3);
		}
		assert.equal(user.getStat('spe'), speed);
	});
	it('counts a multihit move once and never discharges into Ground immunity', () => {
		setup('Thunder God', ['doublekick', 'thunderpunch', 'tackle'], 'Pawmot', { ...bench(), species: 'Hippowdon' });
		use('doublekick');
		assert(foe.volatiles.positivecharge);
		use('tackle');
		use('thunderpunch');
		assert(foe.volatiles.polarized);
		assert(!user.m.amberEarned);
	});
	it('uses Static exactly once even with a Static passive', () => {
		setup('Thunder God', ['splash'], 'Electivire', { ...bench(), moves: ['tackle'] });
		let rolls = 0;
		const random = battle.randomChance.bind(battle);
		battle.randomChance = (a, b) => {
			if (a === 3 && b === 10) { rolls++; return false; }
			return random(a, b);
		};
		use('tackle', foe);
		assert.equal(rolls, 1);
	});
	it('Counter Battery replaces Fired and bypasses the Full Output cooldown only once per entry', () => {
		setup('Heavy Artillery', ['waterpulse'], 'Clawitzer-Mega', { ...bench(), moves: ['tackle', 'twister'] });
		user.hp = user.maxhp = foe.hp = foe.maxhp = 10000;
		const activations = () => battle.log.filter(line => line.includes('activated Counter Battery')).length;
		use('tackle', foe);
		assert(user.volatiles.fulloutput && !user.volatiles.artilleryreload);
		use('waterpulse');
		assert(user.volatiles.artilleryfired && !user.volatiles.fulloutput);
		use('twister', foe);
		assert.equal(activations(), 1);
		assert(user.volatiles.fulloutput && user.volatiles.artilleryreload && !user.volatiles.artilleryfired);
		const boosts = battle.runEvent('ModifyBoost', user, null, null, { ...user.boosts });
		assert.deepEqual([boosts.def, boosts.spd], [1, 1]);
		use('waterpulse');
		assert(battle.activeMove.fullOutput);
		assert(!user.volatiles.fulloutput && user.volatiles.artilleryfired);
		use('twister', foe);
		assert.equal(activations(), 1);
		assert(!user.volatiles.fulloutput && !user.volatiles.artilleryreload);
		switchBoth();
		use('twister', foe);
		assert.equal(activations(), 2);
		assert(user.volatiles.fulloutput && user.volatiles.artilleryreload);
	});
	it('does not spend Counter Battery on protected, suppressed or lethal hits', () => {
		setup('Heavy Artillery', ['splash'], 'Clawitzer-Mega', { ...bench(), moves: ['twister'] });
		user.addVolatile('protect');
		use('twister', foe);
		user.removeVolatile('protect');
		user.addVolatile('gastroacid');
		use('twister', foe);
		user.removeVolatile('gastroacid');
		user.hp = 1;
		use('twister', foe);
		assert.equal(user.hp, 0);
		assert(!battle.log.some(line => line.includes('activated Counter Battery')));
	});
	for (const [species, ability] of [['Clawitzer', 'Maximum Output'], ['Clawitzer-Mega', 'Heavy Artillery']]) {
		it(species + ' converts Focus Blast, charges on damage and keeps the power bonuses exclusive', () => {
			setup(ability, ['focusblast'], species, { ...bench(), moves: ['tackle'] });
			assert(user.hasAbility('innerfocus'));
			use('tackle', foe);
			assert(user.volatiles.fulloutput);
			use('focusblast');
			const shot = battle.activeMove;
			assert.equal(shot.name, 'Granite Blast');
			assert.equal(shot.accuracy, 100);
			assert(shot.ignoreNegativeOffensive && shot.ignoreScreens && shot.fullOutput);
			assert(!user.volatiles.fulloutput);
			assert.equal(battle.runEvent('BasePower', user, foe, shot, 100), ability === 'Heavy Artillery' ? 200 : 150);
			use('tackle', foe);
			assert(!user.volatiles.fulloutput);
		});
	}
	it('Sky Fold absorbs wind, protects once, empowers Psychic and rearms after two turns', () => {
		setup('Sky Fold', ['psychic', 'splash'], 'Xatu', { ...bench(), species: 'Shuckle', moves: ['watergun', 'gust', 'splash'] });
		assert(user.volatiles.skyfoldguard);
		use('gust', foe);
		assert.equal(user.boosts.spa, 1);
		assert(user.volatiles.skyfoldguard);
		use('watergun', foe);
		assert(user.volatiles.distortedspace);
		assert(!user.volatiles.skyfoldguard);
		foe.side.addSideCondition('lightscreen', foe);
		foe.boosts.def = foe.boosts.spd = 6;
		use('psychic');
		assert.equal(battle.activeMove.name, 'Thin Ice Breaker');
		assert.equal(battle.activeMove.basePower, 110);
		assert(!foe.side.sideConditions.lightscreen);
		assert(!user.volatiles.distortedspace && !user.volatiles.skyfoldguard);
		battle.makeChoices('move 2', 'move 3');
		battle.makeChoices('move 2', 'move 3');
		use('psychic');
		assert(user.volatiles.skyfoldguard);
	});
	it('does not stack contact or Amber power with a discharge, and keeps the discharge on a protected hit', () => {
		setup('Thunder God', ['tackle', 'thunderpunch'], 'Electivire', { ...bench(), species: 'Shuckle' });
		const punch = Dex.getActiveMove('thunderpunch');
		const power = () => battle.runEvent('BasePower', user, foe, punch, 100);
		assert.equal(power(), 115);
		foe.setStatus('par');
		use('tackle');
		assert.equal(power(), 150);
		assert.equal(battle.runEvent('Accuracy', foe, user, punch, 5), true);
		foe.addVolatile('protect');
		use('thunderpunch');
		assert.equal(power(), 150);
		foe.removeVolatile('protect');
		user.hp = Math.floor(user.maxhp / 2);
		user.boosts.atk = -4;
		use('thunderpunch');
		assert.equal(power(), 130);
		use('tackle');
		assert.equal(power(), 150);
	});
	it('rolls a single Static check even when Charged Tail also grants it', () => {
		setup('Thunder God', ['splash'], 'Raichu', { ...bench(), moves: ['tackle'] });
		let rolls = 0;
		const random = battle.randomChance.bind(battle);
		battle.randomChance = (a, b) => {
			if (a === 3 && b === 10) { rolls++; return false; }
			return random(a, b);
		};
		use('tackle', foe);
		assert.equal(rolls, 1);
	});
	it('refreshing a pre-existing Tailwind on Mountain also calls Strong Winds', () => {
		setup('Slipstream', ['aerialace'], 'Yanmega');
		user.side.addSideCondition('tailwind', user, Dex.moves.get('tailwind'));
		battle.field.startTerrain('mountainterrain');
		use('aerialace');
		assert.equal(user.side.sideConditions.tailwind.duration, 4);
		assert.equal(battle.field.weather, 'deltastream');
		assert.equal(battle.field.weatherState.duration, 6);
	});
	it('Yanmega gets three turns of Tailwind and six turns of Strong Winds on Mountain', () => {
		setup('Slipstream', ['airslash'], 'Yanmega');
		battle.field.startTerrain('mountainterrain');
		user.boosts.accuracy = 6;
		use('airslash');
		assert.equal(user.side.sideConditions.tailwind.duration, 3);
		assert.equal(battle.field.weather, 'deltastream');
		assert.equal(battle.field.weatherState.duration, 6);
		assert(battle.log.some(line => line.includes('move: Tailwind|[turns] 3')));
	});
});
