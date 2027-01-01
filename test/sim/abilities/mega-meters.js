'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { megaMeters } = require('../../../dist/data/mega-meters');

describe('Mega Pressure cycles', () => {
	let battle, user, foe;
	const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	function setup(form, ability, move, doubles = false) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[{ species: form, ability, moves: [move] }, filler], [filler, filler],
		]);
		user = battle.p1.active[0];
		foe = battle.p2.active[0];
		for (const p of user.foes()) p.hp = p.maxhp = 10000;
		user.hp = Math.floor(user.maxhp / 2);
	}
	function hit(id, options = {}, target = foe) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, options);
		battle.actions.useMove(move, user, { target });
		battle.clearActiveMove();
	}
	afterEach(() => battle?.destroy());
	it('Whiteout restores damaging hail after the entry weather is replaced', () => {
		setup('Ampharos-Aevian-Mega', 'Absolute Zero', 'thundershock');
		battle.field.setWeather('raindance', foe);
		for (let i = 0; i < 3; i++) hit('thundershock');
		assert.equal(battle.field.weather, 'hail');
		assert.equal(battle.field.weatherState.duration, 5);
		assert(!user.side.sideConditions.auroraveil);
	});
	it('Reboot earns one charge per damaged foe, even with spread and repeated hits', () => {
		setup('Glimmora-Aevian-Mega', 'Adaptive Core', 'swift', true);
		hit('splash');
		assert(!user.volatiles.rebootcharge);
		hit('swift');
		assert(user.volatiles.rebootsecondcharge && !user.volatiles.rebootready);
		hit('tackle');
		assert(user.volatiles.rebootready && !user.volatiles.rebootsecondcharge);
	});
	it('Reboot banks a single charge from a multi-hit attack and cannot rearm early', () => {
		setup('Glimmora-Aevian-Mega', 'Adaptive Core', 'doublehit');
		hit('doublehit');
		assert(user.volatiles.rebootcharge && !user.volatiles.rebootsecondcharge);
		battle.makeChoices('switch 2', 'move 1');
		assert.equal(user.getSwitchRequestData().bankedPressure, 1);
		battle.makeChoices('switch 2', 'move 1');
		assert(user.volatiles.rebootcharge && !user.volatiles.laserfocus && !user.volatiles.lockon);
	});
	const attacks = {
		dawnherald: 'bugbite', goldentalons: 'steelwing',
		sunsovereign: 'airslash', siegelauncher: 'waterpulse', toxicbloom: 'vinewhip',
		monarchofice: 'icebeam', emperorsresolve: 'flashcannon',
		abysssniper: 'snipeshot', patriarchswrath: 'poisonjab', matriarchsvigil: 'earthpower',
		gentleembrace: 'dragonpulse', shellboundfury: 'flashcannon',
		deepbore: 'drillrun', corrosiveburn: 'venoshock', crushingvenom: 'crunch',
		perfectform: 'chistrike', dynamoheart: 'thunderpunch', furnaceheart: 'flamethrower',
		windchime: 'flashcannon', hauntedchime: 'shadowball',
		voidvoice: 'fairywind', expiration: 'darkpulse', astralcore: 'watergun', unleashedego: 'watergun',
		woolyconductor: 'dragonpulse', stormfright: 'thundershock',
		heavyartillery: 'waterpulse',
		worldaxis: 'confusion', familyguardian: 'tackle',
		absolutezero: 'thundershock', stormcalling: 'watergun', desertshell: 'mudslap', helios: 'ember',
		adaptivecore: 'tackle', dunecarver: 'mudslap',
	};
	for (const [id, weather, turns] of [
		['woolyconductor', 'raindance', 5], ['emperorsresolve', 'raindance', 3],
		['helios', 'sunnyday', 5], ['stormcalling', 'raindance', 5],
	]) {
		it(id + ' grows Flower Garden once upon releasing weather', () => {
			const [, form] = megaMeters.find(([ability]) => ability === id);
			const move = attacks[id];
			setup(form, Dex.abilities.get(id).name, move);
			battle.field.clearWeather();
			battle.field.startTerrain('flowergarden1');
			for (let i = 0; i < 3 && !battle.field.weather; i++) hit(move);
			assert.equal(battle.field.weather, weather);
			assert.equal(battle.field.weatherState.duration, turns);
			assert.equal(battle.field.flowerGardenStage(), 2);
		});
	}
	for (const [id, form, title] of megaMeters) {
		const move = attacks[id];
		const key = title.toLowerCase().replace(/ /g, '');
		it(form + ' builds and releases ' + title, () => {
			setup(form, Dex.abilities.get(id).name, move);
			const charge = key + 'charge', ready = key + 'ready';
			const accelerated = ['absolutezero', 'stormcalling', 'desertshell', 'helios'].includes(id);
			if (id === 'expiration') foe.side.addSideCondition('lightscreen', foe);
			if (id === 'astralcore') user.side.addSideCondition('stealthrock', foe);
			if (id === 'dunecarver' || id === 'patriarchswrath') foe.side.addSideCondition('reflect', foe);
			if (id === 'shellboundfury') user.setBoost({ atk: -2, spa: 1 });
			if (id === 'worldaxis') battle.field.pseudoWeather.wonderroom.duration = 2;
			const before = user.hp;
			hit(move);
			if (id === 'crushingvenom') {
				assert(user.volatiles.pincerguard);
				assert.equal(user.hp, before);
			} else if (id !== 'adaptivecore') {
				assert.equal(user.hp, before + Math.floor(user.baseMaxhp / 16));
			}
			if (!accelerated) {
				assert(user.volatiles[charge]);
				hit(move);
			}
			if (id === 'woolyconductor') {
				assert.equal(user.hp, before + 2 * Math.floor(user.baseMaxhp / 16));
				assert.equal(battle.field.weather, 'raindance');
				assert.equal(battle.field.weatherState.duration, 5);
				assert.equal(battle.field.auraField, 'electricterrain');
				assert.equal(battle.field.auraTurns, 5);
				assert(!user.volatiles[charge]);
				return;
			}
			if (id === 'adaptivecore') {
				assert(user.volatiles.rebootsecondcharge && !user.volatiles[ready]);
				battle.makeChoices('switch 2', 'move 1');
				assert.equal(user.getSwitchRequestData().bankedPressure, 2);
				assert.equal(user.getSwitchRequestData().bankedPressureMax, 3);
				assert.equal(user.getSwitchRequestData(true).bankedPressure, undefined);
				battle.makeChoices('switch 2', 'move 1');
				assert(!user.volatiles.lockon && !user.volatiles.laserfocus);
				assert(user.volatiles.rebootsecondcharge);
				hit(move);
				assert(user.volatiles[ready] && !user.volatiles.rebootsecondcharge);
				hit(move);
				assert(user.volatiles[ready]);
				battle.makeChoices('switch 2', 'move 1');
				assert.equal(user.getSwitchRequestData().bankedPressure, 3);
				battle.makeChoices('switch 2', 'move 1');
				assert(user.volatiles.lockon && user.volatiles.laserfocus);
				assert(!user.volatiles[ready]);
				battle.makeChoices('switch 2', 'move 1');
				battle.makeChoices('switch 2', 'move 1');
				assert(!user.volatiles.lockon && !user.volatiles.laserfocus);
				return;
			}
			assert(user.volatiles[ready]);
			const hp = user.hp;
			if (id === 'sunsovereign') user.side.addSideCondition('stealthrock', foe);
			if (id === 'siegelauncher') {
				foe.side.addSideCondition('reflect', foe);
				foe.side.addSideCondition('lightscreen', foe);
				foe.side.addSideCondition('auroraveil', foe);
			}
			if (id === 'familyguardian') user.setStatus('psn');
			hit(move);
			assert(!user.volatiles[charge] && !user.volatiles[ready]);
			const sides = user.side.sideConditions;
			switch (id) {
			case 'dawnherald':
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8));
				assert.equal(battle.field.weatherState.duration, 5);
				break;
			case 'goldentalons':
				assert.equal(user.lastMoveUsed.name, 'Gilded Wing');
				assert.equal(user.hp, hp);
				assert.equal(foe.side.sideConditions.spikes.layers, 1); break;
			case 'sunsovereign':
				assert(!sides.stealthrock);
				assert(!sides.lightscreen); break;
			case 'siegelauncher':
				assert.equal(foe.boosts.spd, 0);
				for (const screen of ['reflect', 'lightscreen', 'auroraveil']) assert(!foe.side.sideConditions[screen]);
				break;
			case 'toxicbloom':
				assert.equal(foe.status, 'psn'); break;
			case 'monarchofice':
			case 'emperorsresolve': {
				const snow = id === 'monarchofice';
				assert.equal(battle.field.weather, snow ? 'hail' : 'raindance');
				assert.equal(battle.field.weatherState.duration, 3);
				assert(battle.log.some(line => line.includes('|-weather|') && line.includes('[turns] 3')));
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8));
				assert.equal(user.getStat('spe'), 2 * user.storedStats.spe);
				break;
			}
			case 'abysssniper':
				assert(user.volatiles.laserfocus); break;
			case 'patriarchswrath':
				assert(!foe.side.sideConditions.reflect);
				assert.equal(foe.boosts.def, -1); assert.equal(foe.boosts.spd, -1); break;
			case 'matriarchsvigil':
				assert.equal(sides.mist.duration, 3);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 6)); break;
			case 'gentleembrace':
				assert.equal(sides.safeguard.duration, 3);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8)); break;
			case 'shellboundfury':
				assert.equal(sides.reflect.duration, 3);
				assert.equal(user.boosts.atk, 0); assert.equal(user.boosts.spa, 1); break;
			case 'deepbore':
				assert.equal(sides.reflect.duration, 3); assert.equal(foe.boosts.spe, 0); break;
			case 'corrosiveburn':
				assert.equal(foe.status, 'tox');
				hit(move); hit(move);
				user.hp = hp;
				hit(move);
				assert.equal(foe.volatiles.healblock.duration, 3);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8)); break;
			case 'crushingvenom':
				assert.equal(foe.boosts.spe, -1); assert.equal(foe.boosts.def, -1);
				assert.equal(user.hp, hp); break;
			case 'perfectform':
				assert(!user.volatiles.laserfocus);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8));
				hit('bulletpunch');
				assert(!user.volatiles.laserfocus); break;
			case 'dynamoheart':
				assert.equal(foe.status, 'par'); assert.equal(sides.lightscreen.duration, 3); break;
			case 'furnaceheart':
				assert.equal(foe.status, 'brn'); assert.equal(sides.reflect.duration, 3); break;
			case 'windchime':
				assert(sides.safeguard);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8)); break;
			case 'hauntedchime':
				assert.equal(sides.lightscreen.duration, 3);
				assert.equal(sides.mist.duration, 3); break;
			case 'voidvoice':
				assert.equal(sides.safeguard.duration, 3);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8)); break;
			case 'expiration':
				assert(!foe.side.sideConditions.lightscreen);
				assert.equal(foe.volatiles.taunt.duration, 2); break;
			case 'unleashedego': assert.equal(foe.boosts.atk, -1); assert.equal(foe.boosts.spa, -1); break;
			case 'astralcore': assert(!sides.stealthrock); assert.equal(user.boosts.spe, 1); break;
			case 'helios': assert.equal(foe.status, 'brn'); break;
			case 'stormfright': assert.equal(foe.status, 'par'); break;
			case 'heavyartillery': assert.equal(foe.boosts.atk + foe.boosts.spa, -1); break;
			case 'worldaxis': assert.equal(battle.field.pseudoWeather.wonderroom.duration, 5); break;
			case 'familyguardian': assert.equal(user.status, ''); assert(user.hp > hp); break;
			case 'absolutezero': assert.equal(sides.auroraveil.duration, 3); break;
			case 'stormcalling': assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 5)); break;
			case 'desertshell': assert.equal(sides.reflect.duration, 3); assert(user.hp > hp); break;
			case 'dunecarver': assert(!foe.side.sideConditions.reflect); assert.equal(foe.boosts.def, -1); break;
			}
		});
	}
	it('banks Peal and rings Heal Bell for the party with no Heal Bell moveslot', () => {
		setup('Chimecho-Mega', 'Wind Chime', 'hypervoice');
		hit('psychic');
		assert(!user.volatiles.pealcharge);
		hit('hypervoice');
		assert(user.volatiles.pealcharge);
		hit('flashcannon');
		assert(user.volatiles.pealready);
		battle.makeChoices('switch 2', 'move 1');
		assert.equal(user.getSwitchRequestData().bankedPressure, 2);
		battle.makeChoices('switch 2', 'move 1');
		const bench = user.side.pokemon[1];
		assert(bench.setStatus('brn'));
		assert(user.setStatus('par'));
		const hp = user.hp;
		hit('hypervoice');
		assert.equal(user.status, '');
		assert.equal(bench.status, '');
		assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 4));
		assert(user.side.sideConditions.safeguard);
		assert(!user.volatiles.pealready);
	});
	it('charges Requiem per foe but heals adjacent allies only once per turn', () => {
		setup('Chimecho-Mega-Y', 'Haunted Chime', 'hypervoice', true);
		const ally = user.side.active[1];
		ally.hp = 1;
		const hp = user.hp;
		battle.makeChoices('move 1, move 1', 'move 1, move 1');
		assert(user.volatiles.requiemready);
		assert.equal(ally.hp, 1 + Math.floor(ally.baseMaxhp / 8));
		assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8) + Math.floor(user.baseMaxhp / 16));
		hit('hypervoice');
		assert.equal(user.side.sideConditions.lightscreen.duration, 3);
		assert.equal(user.side.sideConditions.mist.duration, 3);
		assert(!user.volatiles.requiemready && !user.volatiles.requiemcharge);
	});
	for (const effect of ['gravity', 'aura']) it('keeps Mountain under ' + effect, () => {
		setup('Ampharos-Mega', 'Wooly Conductor', 'thundershock');
		battle.field.startTerrain('mountainterrain');
		if (effect === 'aura') battle.field.setAura('electricterrain', 2, user, Dex.moves.get('electricterrain'));
		else battle.field.addPseudoWeather('gravity', user, Dex.moves.get('gravity'));
		const field = battle.field.terrain;
		assert.equal(field, 'mountainterrain');
		hit('thundershock');
		hit('thundershock');
		assert.equal(battle.field.terrain, field);
		assert.equal(battle.field.auraTurns, 5);
	});
	for (const [form, ability, title, attack] of [
		['Medicham-Mega', 'Enlightenment', 'Mantra', 'psychic'],
		['Charizard-Mega-X', 'Atrocity', 'Cinderheart', 'dragonclaw'],
		['Scrafty-Mega', 'Street Tyrant', 'Shakedown', 'bite'],
		['Crabominable-Mega', 'Rime Knuckle', 'Icebreaker', 'icepunch'],
		['Bellibolt-Mega', 'Bog Body', 'Capacitor', 'watergun'],
		['Slowbro-Mega', 'Slow Clamp', 'Slow Boil', 'scald'],
	]) {
		it(form + ' keeps its ability without building, spending or banking ' + title, () => {
			setup(form, ability, attack);
			const entry = Dex.abilities.get(ability);
			assert.equal(user.ability, entry.id);
			assert(entry.exists && !megaMeters.some(([id]) => id === entry.id));
			assert(![entry.desc, entry.shortDesc].some(text => text.includes(title)));
			const key = title.replace(/ /g, '').toLowerCase();
			const check = () => assert(!user.volatiles[key + 'charge'] && !user.volatiles[key + 'ready']);
			if (ability === 'Slow Clamp') {
				user.setStatus('psn');
				const move = Object.assign(Dex.getActiveMove('tackle'), { multihit: 3, damage: 10, accuracy: true });
				battle.actions.useMove(move, foe, { target: user });
				battle.clearActiveMove();
				check();
			}
			user.setBoost({ def: -1, spe: -1 });
			const hp = user.hp;
			const boosts = { ...foe.boosts };
			for (let i = 0; i < 3; i++) {
				hit(attack);
				check();
			}
			assert.equal(user.hp, hp);
			assert.equal(user.boosts.def, -1);
			assert.equal(user.boosts.spe, -1);
			assert.deepEqual(foe.boosts, boosts);
			assert.notEqual(foe.status, 'par');
			if (ability === 'Slow Clamp') {
				assert.equal(user.status, 'psn');
				assert.equal(user.lastMoveUsed.name, 'Shell Kettle');
			}
			hit(attack);
			battle.makeChoices('switch 2', 'move 1');
			assert.equal(user.getSwitchRequestData().bankedPressure, undefined);
		});
	}
	it('Atrocity still converts Normal attacks and Cinder Rush keeps its recoil without healing', () => {
		setup('Charizard-Mega-X', 'Atrocity', 'flareblitz');
		user.hp = user.maxhp = user.baseMaxhp = 6000;
		hit('tackle');
		assert.equal(user.lastMoveUsed.type, 'Dragon');
		hit('dragonclaw');
		user.hp = 3000;
		const before = foe.hp;
		hit('flareblitz');
		assert.equal(user.lastMoveUsed.name, 'Cinder Rush');
		assert.equal(user.hp, 3000 - Math.round((before - foe.hp) / 4));
	});
	it('Corona Flare fills Suncrest on two foes and keeps Molten Guard without replacing a longer screen', () => {
		setup('Charizard-Mega-Y', 'Sun Sovereign', 'heatwave', true);
		hit('heatwave');
		assert.equal(user.lastMoveUsed.name, 'Corona Flare');
		assert(user.volatiles.suncrestready && user.volatiles.moltenguard);
		user.side.addSideCondition('lightscreen', user);
		const duration = user.side.sideConditions.lightscreen.duration;
		user.side.addSideCondition('stealthrock', foe);
		user.side.addSideCondition('spikes', foe);
		hit('heatwave');
		assert(!user.volatiles.suncrestready && !user.volatiles.suncrestcharge);
		assert(!user.side.sideConditions.stealthrock && user.side.sideConditions.spikes);
		assert.equal(user.side.sideConditions.lightscreen.duration, duration);
	});
	it('Breach counts off-type pulses and bullets once per foe, with no credit through Protect', () => {
		setup('Blastoise-Mega', 'Bombardment', 'waterpulse');
		hit('tackle');
		assert(!user.volatiles.breachcharge);
		hit('dragonpulse', { multihit: 3 });
		assert(user.volatiles.breachcharge);
		hit('shadowball');
		assert(user.volatiles.breachready);
		foe.addVolatile('protect');
		hit('watergun');
		assert(user.volatiles.breachready);
		foe.removeVolatile('protect');
		hit('watergun');
		assert.equal(foe.boosts.spd, 0);
		assert(!user.volatiles.breachready);
	});
	for (const immune of [true, false]) {
		it('Wild Bloom leaves the offenses of a ' + (immune ? 'poison-immune' : 'statused') + ' foe unchanged', () => {
			setup('Venusaur-Mega', 'Virulence', 'vinewhip');
			if (immune) foe.setType('Steel');
			else foe.setStatus('par');
			foe.setBoost({ spa: 2 });
			hit('vinewhip'); hit('vinewhip'); hit('vinewhip');
			assert.equal(foe.boosts.spa, 2);
			assert.equal(foe.boosts.atk, 0);
			assert.equal(foe.status, immune ? '' : 'par');
			assert(!user.volatiles.wildbloomready);
		});
	}
	it('counts each opposing target once per attack and ignores repeated hits', () => {
		setup('Ampharos-Mega', 'Wooly Conductor', 'discharge', true);
		hit('electroweb');
		assert.equal(battle.field.weather, 'raindance');
		battle.field.clearWeather();
		hit('thundershock', { multihit: 3 });
		assert(user.volatiles.tempestcharge);
		assert(!battle.field.weather);
		hit('thundershock', { multihit: 3 });
		assert.equal(battle.field.weather, 'raindance');
		assert(!user.volatiles.tempestcharge);
	});
	it('ignores allies, misses and protection', () => {
		setup('Scizor-Mega', 'Iron Vise', 'bulletpunch', true);
		hit('bulletpunch', {}, user.side.active[1]);
		hit('bulletpunch', { accuracy: 0 });
		foe.addVolatile('protect');
		hit('bulletpunch');
		assert(!user.volatiles.constructioncharge && !user.volatiles.sphereready);
	});
	it('preserves the original forms and enables Void Mega in New World with Houndoominite', () => {
		battle = common.createBattle({}, [[{ species: 'Houndoom-Void', ability: 'Agony Flame',
			item: 'Houndoominite', moves: ['darkpulse'] }], [filler]]);
		battle.field.startTerrain('newworldterrain');
		user = battle.p1.active[0];
		battle.p2.active[0].hp = 9999;
		assert.deepEqual(Dex.species.getMovePool('houndoomvoid', true), Dex.species.getMovePool('houndoom', true));
		assert.equal(user.canMegaEvo, 'Houndoom-Void-Mega');
		battle.makeChoices('move 1 mega', 'move 1');
		assert(!user.volatiles.hellfireready && user.m.obsession >= 2);
		assert(battle.log.some(line => line.includes('|Dread Howl|')));
		assert.equal(user.species.id, 'houndoomvoidmega');
	});
	it('rewards rain and a paralyzed foe with a full meter then recovery', () => {
		setup('Manectric-Mega', 'Storm Fright', 'thundershock');
		battle.field.setWeather('raindance', user);
		hit('thundershock');
		assert(user.volatiles.stormfangready);
		foe.setStatus('par');
		const hp = user.hp;
		hit('thundershock');
		assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 4));
	});
});
