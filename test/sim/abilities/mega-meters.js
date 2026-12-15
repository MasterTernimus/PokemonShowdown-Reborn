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
	const attacks = {
		goldentalons: 'steelwing',
		slowclamp: 'scald',
		atrocity: 'dragonclaw', sunsovereign: 'airslash', siegelauncher: 'waterpulse', toxicbloom: 'vinewhip',
		monarchofice: 'icebeam', emperorsresolve: 'flashcannon',
		abysssniper: 'snipeshot', patriarchswrath: 'poisonjab', matriarchsvigil: 'earthpower',
		wingedwraith: 'airslash', gentleembrace: 'dragonpulse', shellboundfury: 'flashcannon',
		deepbore: 'drillrun', corrosiveburn: 'venoshock', crushingvenom: 'crunch',
		perfectform: 'chistrike', titansknuckles: 'brickbreak', dynamoheart: 'thunderpunch', furnaceheart: 'flamethrower',
		windchime: 'flashcannon', hauntedchime: 'shadowball',
		voidvoice: 'fairywind', expiration: 'darkpulse', astralcore: 'watergun', streettyrant: 'bite',
		enlightenment: 'psychic', woolyconductor: 'dragonpulse', hellfireeclipse: 'darkpulse', stormfright: 'thundershock',
		ironvise: 'bulletpunch', bogbody: 'watergun', worldaxis: 'confusion', heavyartillery: 'waterpulse',
		rimeknuckle: 'icepunch', phalanxform: 'machpunch', familyguardian: 'tackle', froststalker: 'iceshard',
		absolutezero: 'thundershock', stormcalling: 'watergun', desertshell: 'mudslap', helios: 'ember',
		adaptivecore: 'tackle', cursedmarionette: 'shadowball', dunecarver: 'mudslap',
	};
	for (const [id, form, title] of megaMeters) {
		const move = attacks[id];
		const key = title.toLowerCase().replace(/ /g, '');
		it(form + ' builds and releases ' + title, () => {
			setup(form, Dex.abilities.get(id).name, move);
			const charge = key + 'charge', ready = key + 'ready';
			const accelerated = ['absolutezero', 'stormcalling', 'desertshell', 'helios'].includes(id);
			if (id === 'expiration') foe.side.addSideCondition('lightscreen', foe);
			if (id === 'worldaxis' || id === 'astralcore') user.side.addSideCondition('stealthrock', foe);
			if (id === 'dunecarver' || id === 'patriarchswrath') foe.side.addSideCondition('reflect', foe);
			if (id === 'shellboundfury') user.setBoost({ atk: -2, spa: 1 });
			if (id === 'phalanxform') user.setBoost({ def: -2, spd: 1 });
			if (id === 'ironvise') user.setStatus('brn');
			if (id === 'hellfireeclipse') battle.field.setWeather('sunnyday', user);
			const before = user.hp;
			hit(move);
			if (id !== 'adaptivecore') {
				const extra = ['froststalker', 'hellfireeclipse'].includes(id) ? Math.floor(user.baseMaxhp / 8) : 0;
				assert.equal(user.hp, before + Math.floor(user.baseMaxhp / 16) + extra);
			}
			if (!accelerated && id !== 'hellfireeclipse') {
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
			assert(user.volatiles[ready]);
			if (id === 'adaptivecore') {
				hit(move);
				assert(user.volatiles[ready]);
				battle.makeChoices('switch 2', 'move 1');
				assert.equal(user.getSwitchRequestData().bankedPressure, 2);
				battle.makeChoices('switch 2', 'move 1');
				assert(user.volatiles.lockon && user.volatiles.laserfocus);
				assert(!user.volatiles[ready]);
				battle.makeChoices('switch 2', 'move 1');
				battle.makeChoices('switch 2', 'move 1');
				assert(!user.volatiles.lockon && !user.volatiles.laserfocus);
				return;
			}
			const hp = user.hp;
			const oldAttack = foe.boosts.atk;
			if (id === 'slowclamp') user.setStatus('tox');
			if (id === 'atrocity') user.setBoost({ spe: -2, atk: 1 });
			if (id === 'sunsovereign') user.side.addSideCondition('stealthrock', foe);
			if (id === 'siegelauncher') {
				foe.side.addSideCondition('reflect', foe);
				foe.side.addSideCondition('lightscreen', foe);
				foe.side.addSideCondition('auroraveil', foe);
			}
			if (id === 'enlightenment') user.setBoost({ def: -2, spe: 1, accuracy: -1 });
			if (id === 'familyguardian') user.setStatus('psn');
			hit(move);
			assert(!user.volatiles[charge] && !user.volatiles[ready]);
			const sides = user.side.sideConditions;
			switch (id) {
			case 'goldentalons':
				assert.equal(user.lastMoveUsed.name, 'Gilded Wing');
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8));
				assert.equal(foe.side.sideConditions.spikes.layers, 1); break;
			case 'slowclamp':
				assert.equal(user.lastMoveUsed.name, 'Shell Kettle');
				assert.equal(user.status, '');
				assert.equal(foe.boosts.spa, -1); break;
			case 'atrocity':
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 6));
				assert.equal(user.boosts.spe, 0);
				assert.equal(user.boosts.atk, 1); break;
			case 'sunsovereign':
				assert(!sides.stealthrock);
				assert.equal(sides.lightscreen.duration, 3); break;
			case 'siegelauncher':
				assert.equal(foe.boosts.spd, -1);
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
			case 'wingedwraith':
				assert.equal(foe.status, 'psn'); assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8)); break;
			case 'gentleembrace':
				assert.equal(sides.safeguard.duration, 3);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8)); break;
			case 'shellboundfury':
				assert.equal(sides.reflect.duration, 3);
				assert.equal(user.boosts.atk, 0); assert.equal(user.boosts.spa, 1); break;
			case 'deepbore':
				assert.equal(sides.reflect.duration, 3); assert.equal(foe.boosts.spe, -1); break;
			case 'corrosiveburn':
				assert.equal(foe.status, 'tox');
				hit(move); hit(move);
				user.hp = hp;
				hit(move);
				assert.equal(foe.volatiles.healblock.duration, 3);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 6)); break;
			case 'crushingvenom':
				assert.equal(foe.boosts.spe, -1); assert.equal(foe.boosts.def, -1);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8)); break;
			case 'perfectform':
				assert(user.volatiles.laserfocus);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8));
				hit('bulletpunch');
				assert(!user.volatiles.laserfocus); break;
			case 'titansknuckles':
				assert.equal(sides.reflect.duration, 3); assert.equal(sides.mist.duration, 3);
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 8)); break;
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
			case 'astralcore': assert(!sides.stealthrock); assert.equal(user.boosts.spe, 1); break;
			case 'streettyrant': assert.equal(foe.boosts.atk, oldAttack - 1); assert.equal(foe.boosts.def, -1); break;
			case 'enlightenment':
				assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 6));
				assert.equal(user.boosts.def, 0); assert.equal(user.boosts.accuracy, 0);
				assert.equal(user.boosts.spe, 1); break;
			case 'hellfireeclipse': case 'helios': assert.equal(foe.status, 'brn'); break;
			case 'stormfright': case 'bogbody': assert.equal(foe.status, 'par'); break;
			case 'ironvise': assert.equal(user.status, ''); assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 4)); break;
			case 'worldaxis': assert.equal(sides.lightscreen.duration, 3); assert(!sides.stealthrock); break;
			case 'heavyartillery': assert.equal(foe.boosts.atk + foe.boosts.spa, -1); break;
			case 'rimeknuckle': assert.equal(foe.boosts.def, -1); assert.equal(foe.boosts.spe, -1); break;
			case 'phalanxform': assert.equal(user.boosts.def, 0); assert.equal(user.boosts.spd, 1); assert(sides.reflect); break;
			case 'familyguardian': assert.equal(user.status, ''); assert(user.hp > hp); break;
			case 'froststalker': assert.equal(foe.boosts.spe, -1); assert.equal(foe.volatiles.healblock.duration, 3); break;
			case 'absolutezero': assert.equal(sides.auroraveil.duration, 3); break;
			case 'stormcalling': assert.equal(user.hp, hp + Math.floor(user.baseMaxhp / 5)); break;
			case 'desertshell': assert.equal(sides.reflect.duration, 3); assert(user.hp > hp); break;
			case 'cursedmarionette':
				assert(foe.volatiles.curse);
				foe.lastMove = Dex.getActiveMove('splash');
				hit(move);
				assert(user.volatiles.grudgeready);
				hit(move);
				assert.equal(foe.volatiles.disable.move, 'splash');
				break;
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
	it('Slow Boil counts a multihit attack once, banks readiness and only releases on a qualifying hit', () => {
		setup('Slowbro-Mega', 'Slow Clamp', 'scald');
		user.hp = 4000;
		user.baseMaxhp = user.maxhp = 8000;
		const takeHit = () => {
			const move = Object.assign(Dex.getActiveMove('tackle'), { multihit: 3, damage: 20, accuracy: true });
			battle.actions.useMove(move, foe, { target: user });
			battle.clearActiveMove();
		};
		takeHit();
		assert(user.volatiles.slowboilcharge && !user.volatiles.slowboilready);
		assert.equal(user.hp, 4000 - 60 + 500);
		hit('psychic');
		assert(user.volatiles.slowboilready);
		battle.makeChoices('switch 2', 'move 1');
		assert.equal(user.getSwitchRequestData().bankedPressure, 2);
		battle.makeChoices('switch 2', 'move 1');
		user.setStatus('psn');
		takeHit();
		hit('tackle');
		foe.addVolatile('protect');
		hit('scald');
		assert(user.volatiles.slowboilready && user.status === 'psn');
		foe.removeVolatile('protect');
		hit('scald');
		assert.equal(user.lastMoveUsed.name, 'Shell Kettle');
		assert.equal(user.lastMoveUsed.basePower, 100);
		assert(!user.volatiles.slowboilready && !user.status);
		assert.equal(foe.boosts.spa, -1);
	});
	it('Slow Boil ignores friendly fire, counts both Surf foes and weakens only one on release', () => {
		setup('Slowbro-Mega', 'Slow Clamp', 'surf', true);
		const ally = user.side.active[1];
		ally.hp = ally.maxhp = 10000;
		battle.actions.useMove('tackle', ally, { target: user });
		battle.clearActiveMove();
		assert(!user.volatiles.slowboilcharge);
		hit('surf');
		assert(user.volatiles.slowboilready);
		hit('surf');
		assert.equal(ally.boosts.spa, 0);
		assert.deepEqual(user.foes().map(p => p.boosts.spa).sort(), [-1, 0]);
		assert(!user.volatiles.slowboilready && !user.volatiles.slowboilcharge);
	});
	it('Slow Boil stays off base Slowbro even if it receives Slow Clamp', () => {
		setup('Slowbro', 'Slow Clamp', 'scald');
		hit('scald');
		battle.actions.useMove('tackle', foe, { target: user });
		assert(!user.volatiles.slowboilcharge && !user.volatiles.slowboilready);
	});
	it('Cinderheart counts Dragonize, banks ready and releases after Cinder Rush without losing positive Speed', () => {
		setup('Charizard-Mega-X', 'Atrocity', 'flareblitz');
		user.hp = user.maxhp = user.baseMaxhp = 6000;
		hit('tackle');
		assert.equal(user.lastMoveUsed.type, 'Dragon');
		assert(user.volatiles.cinderheartcharge);
		hit('dragonclaw');
		battle.makeChoices('switch 2', 'move 1');
		assert.equal(user.getSwitchRequestData().bankedPressure, 2);
		battle.makeChoices('switch 2', 'move 1');
		assert(user.volatiles.cinderheartready);
		user.setBoost({ spe: 2 });
		user.hp = 3000;
		const before = foe.hp;
		hit('flareblitz');
		assert.equal(user.lastMoveUsed.name, 'Cinder Rush');
		assert.equal(user.hp, 4000 - Math.round((before - foe.hp) / 4));
		assert.equal(user.boosts.spe, 2);
		assert(!user.volatiles.cinderheartready);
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
		assert.equal(foe.boosts.spd, -1);
		assert(!user.volatiles.breachready);
	});
	for (const immune of [true, false]) {
		it('Wild Bloom weakens a ' + (immune ? 'poison-immune' : 'statused') + ' foe without replacing status', () => {
			setup('Venusaur-Mega', 'Virulence', 'vinewhip');
			if (immune) foe.setType('Steel');
			else foe.setStatus('par');
			foe.setBoost({ spa: 2 });
			hit('vinewhip'); hit('vinewhip'); hit('vinewhip');
			assert.equal(foe.boosts.spa, 1);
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
		assert(!user.volatiles.reforgecharge && !user.volatiles.reforgeready);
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
		assert(user.volatiles.hellfireready);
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
