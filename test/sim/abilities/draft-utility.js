'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Draft utility and sound balance', () => {
	let battle;
	const set = (species = 'Mew', ability = 'No Ability', moves = ['Splash'], item = '') => ({ species, ability, moves, item });
	function start(team, foes = [set()]) {
		battle?.destroy();
		const two = foes.length === 2;
		const formatid = two ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame';
		battle = common.createBattle({ formatid, seed: [1, 2, 3, 4] }, [team, foes]);
		battle.makeChoices('team ' + team.map((p, i) => i + 1).join(''), two ? 'team 12' : 'team 1');
		return [...battle.p1.active, ...battle.p2.active];
	}
	const play = (a, b = 'move splash') => battle.makeChoices(a, b);
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});

	it('keeps base stat changes isolated and permits all additions', () => {
		for (const [id, bst] of Object.entries({
			klawf: 480, stonjourner: 500, pincurchin: 465, farfetchd: 457, spinda: 430,
			flygon: 530, flygonmega: 620, flygonmegaz: 620, grafaiai: 495, seviper: 505,
			squawkabilly: 437, squawkabillyblue: 437, squawkabillywhite: 437, squawkabillyyellow: 437,
		})) assert.equal(Dex.species.get(id).bst, bst, id);
		for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
			const v = new TeamValidator(format + '@@@Obtainable Abilities,Obtainable Moves');
			for (const [species, ability, move] of [
				['Klawf', 'Solid Rock', 'Rock Slide'], ['Stonjourner', 'Sturdy', 'Helping Hand'],
				['Komala', 'Sleepwalker', 'Rapid Spin'], ['Pincurchin', 'Regenerator', 'Volt Switch'],
				['Farfetchd', 'Clean Sweep', 'Slash'], ['Carbink', 'Filter', 'Helping Hand'],
				['Whiscash', 'Unaware', 'Flip Turn'], ['Spinda', 'Own Tempo', 'Dizzy Punch'],
				['Plusle', 'Positive Circuit', 'Thunderbolt'], ['Minun', 'Negative Circuit', 'Thunderbolt'],
				['Volbeat', 'Signal Light', 'Tail Glow'], ['Illumise', 'Guiding Beacon', 'Helping Hand'],
			]) assert.deepEqual(v.validateSet({ species, ability, moves: [move] }, {}), null, species);
		}
	});

	it('gives Kanto Farfetchd passive defenses with any choice and no extra Eviolite boost', () => {
		for (const ability of ['Hollow Hero', 'Azure Flash', 'Clean Sweep']) {
			for (const item of ['', 'Leek', 'Eviolite']) {
				const [p] = start([set('Farfetchd', ability, ['slash'], item)]);
				assert.equal(p.baseSpecies.nfe, false);
				assert.deepEqual(p.getPassives(), ['leekguard']);
				for (const stat of ['def', 'spd']) assert.equal(p.getStat(stat), Math.floor(p.storedStats[stat] * 1.5));
			}
		}
		assert.equal(Dex.species.get('farfetchdgalar').nfe, true);
		assert.deepEqual(Dex.species.get('sirfetchd').passives, ['steadfast']);
	});
	it('clears only allied hazards on the first critical hit and rearms after switching', () => {
		const [p, q] = start([set('Farfetchd', 'Clean Sweep', ['slash', 'tackle'], 'Leek'), set()], [set('Registeel')]);
		q.hp = q.maxhp = q.baseMaxhp = 2000;
		p.side.addSideCondition('spikes', q);
		q.side.addSideCondition('stealthrock', p);
		battle.actions.runMove(Object.assign(Dex.getActiveMove('tackle'), { willCrit: false }), p, 1);
		assert(p.side.sideConditions.spikes);
		assert.equal(p.boosts.spe, 0);
		play('move slash');
		assert(!p.side.sideConditions.spikes);
		assert(q.side.sideConditions.stealthrock);
		assert.equal(p.boosts.spe, 1);
		p.side.addSideCondition('spikes', q);
		play('move slash');
		assert(p.side.sideConditions.spikes);
		assert.equal(p.boosts.spe, 1);
		play('switch 2');
		play('switch 2');
		play('move slash');
		assert.equal(p.boosts.spe, 1);
		assert(!p.side.sideConditions.spikes);
	});
	it('applies Sharpness only once with every Kanto choice and keeps Clean Sweep focused', () => {
		for (const ability of ['Clean Sweep', 'Azure Flash', 'Hollow Hero']) {
			const [p, foe] = start([set('Farfetchd', ability)]);
			assert(p.hasAbilityOrPassive('sharpness'));
			const power = id => battle.runEvent('BasePower', p, foe, Dex.getActiveMove(id), 100);
			assert.equal(power('slash'), 150, ability);
			assert.equal(power('tackle'), 100);
			battle.field.setTerrain('coldeclipseterrain', p);
			assert.equal(power('slash'), 100);
			if (ability !== 'Clean Sweep') continue;
			assert(p.hasAbilityOrPassive('innerfocus'));
			assert(!p.addVolatile('flinch', foe));
			battle.boost({ atk: -1 }, p, foe, Dex.abilities.get('intimidate'));
			assert.equal(p.boosts.atk, 0);
			battle.boost({ atk: -1 }, p, foe, Dex.moves.get('growl'));
			assert.equal(p.boosts.atk, -1);
		}
	});
	it('gives Dewott priority only for an opening slice', () => {
		const [p, foe] = start([set('Dewott', 'Shell Draw', ['razorshell', 'tackle'])]);
		const priority = id => battle.runEvent('ModifyPriority', p, foe, Dex.getActiveMove(id), 0);
		assert.equal(priority('razorshell'), 1);
		assert.equal(priority('nightslash'), 1);
		assert.equal(priority('tackle'), 0);
		play('move tackle');
		assert.equal(priority('razorshell'), 0);
	});
	it('waits for a patient and heals only the weakest active teammate once per entry', () => {
		const [p, ally, foe] = start([set('Bayleef', 'Leaf Balm', ['tackle', 'vinewhip']), set()], [set(), set()]);
		const attack = () => battle.actions.runMove(Object.assign(Dex.getActiveMove('vinewhip'), { basePower: 5 }), p, 1);
		attack();
		ally.setStatus('par', foe);
		ally.hp = 20;
		p.hp -= 10;
		attack();
		assert.equal(ally.hp, 20 + Math.floor(ally.baseMaxhp / 6));
		assert(!ally.status);
		assert.equal(p.hp, p.maxhp - 10);
		const hp = ally.hp;
		attack();
		assert.equal(ally.hp, hp);
	});
	it('cures Bayleef in singles and ignores non-Grass attacks', () => {
		const [p, foe] = start([set('Bayleef', 'Leaf Balm', ['tackle', 'vinewhip'])]);
		p.hp = 100;
		p.setStatus('brn', foe);
		battle.actions.runMove('tackle', p, 1);
		assert.equal(p.hp, 100);
		battle.actions.runMove('vinewhip', p, 1);
		assert(!p.status);
		assert.equal(p.hp, 100 + Math.floor(p.baseMaxhp / 6));
	});
	it('uses the lower modified defense for Kadabra only for Psychic attacks', () => {
		const [p, foe] = start([set('Kadabra', 'Spoon Bend')]);
		battle.randomizer = n => n;
		const damage = id => battle.actions.getDamage(p, foe, Object.assign(Dex.getActiveMove(id), { willCrit: false }));
		const normal = damage('psychic');
		const dark = damage('darkpulse');
		foe.boosts.spd = 3;
		assert.equal(damage('psychic'), normal);
		assert(damage('darkpulse') < dark);
		foe.boosts.def = 3;
		assert(damage('psychic') < normal);
		foe.boosts.spd = 0;
		assert.equal(damage('psychic'), normal);
	});
	it('uses the best sound boost once per target, preserving non-sound power', () => {
		for (const [a, b, expected] of [
			['Resonance Force', 'Resonance Force', 150], ['Tremor', 'Riot Amp', 150],
			['Riot Amp', 'No Ability', 150], ['Punk Rock', 'Resonance Force', 130],
			['Liquid Voice', 'Resonance Force', 130], ['Echo Fiend', 'Resonance Force', 130],
			['No Ability', 'Tremor', 130], ['Resonance Force', 'Battery', 195],
		]) {
			const [p, , ...targets] = start([set('Flygon', a), set('Mew', b)], [set(), set()]);
			const sound = Dex.getActiveMove('boomburst');
			for (const q of targets) {
				assert.equal(battle.runEvent('BasePower', p, q, sound, 100), expected, a);
				assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 100);
			}
		}
	});
	it('keeps allied Boomburst protection and hits both foes', () => {
		const [p, ally, foe, other] = start([set('Flygon', 'Resonance Force', ['Boomburst']), set()], [set(), set()]);
		play('move boomburst, move splash', 'move splash, move splash');
		assert.equal(ally.hp, ally.maxhp);
		assert(foe.hp < foe.maxhp && other.hp < other.maxhp && p.hp);
	});
	it('clears only its own hazards when pivoting in sand', () => {
		for (const move of ['uturn', 'flipturn']) {
			const [p, q] = start([set('Flygon', 'Mirage Drift', [move]), set()]);
			battle.field.setWeather('sandstorm', p);
			p.side.addSideCondition('spikes', q);
			q.side.addSideCondition('spikes', p);
			play('move ' + move);
			assert(!p.side.sideConditions.spikes && q.side.sideConditions.spikes);
		}
	});
	it('rewards a successful web once and consumes guard on an opposing attack', () => {
		const [p] = start([set('Masquerain', 'Scale Shelter', ['Sticky Web', 'Splash'])], [set('Mew', 'No Ability', ['Tackle', 'Splash'])]);
		assert(p.volatiles.webguard);
		play('move splash', 'move tackle');
		assert(!p.volatiles.webguard);
		p.hp = 100;
		play('move stickyweb');
		assert.equal(p.hp, 100 + Math.floor(p.baseMaxhp / 8));
		const hp = p.hp;
		play('move stickyweb');
		assert.equal(p.hp, hp);
	});
	it('banks Pincer and relays a ready U-turn heal to the incoming ally', () => {
		const [p] = start([set('Drapion', 'Crushing Venom', ['Poison Sting', 'U-turn']), set('Chansey')]);
		const ally = p.side.pokemon[1];
		ally.hp -= 150;
		const hp = ally.hp;
		p.hp -= 60;
		play('move poisonsting');
		assert(p.volatiles.pincerguard && p.volatiles.pincercharge);
		assert.equal(p.hp, p.maxhp - 60);
		play('move poisonsting');
		assert(p.volatiles.pincerready);
		play('move uturn');
		assert.equal(battle.p2.active[0].boosts.def, -1);
		assert.equal(battle.p2.active[0].boosts.spe, -1);
		play('switch 2', '');
		assert.equal(ally.hp, hp + Math.floor(ally.baseMaxhp / 8));
		assert.equal(p.hp, p.maxhp - 60);
	});
	it('grants Toxic Guard only for a new hazard and cuts damage once', () => {
		const [p, q] = start([set('Grafaiai', 'Toxic Signature', ['Poison Sting'])], [set('Mew', 'No Ability', ['Tackle', 'Splash'])]);
		play('move poisonsting');
		assert(p.volatiles.toxicguard);
		assert.equal(battle.runEvent('Damage', p, q, Dex.getActiveMove('tackle'), 100), 80);
		play('move poisonsting', 'move tackle');
		assert(!p.volatiles.toxicguard);
		assert.equal(q.side.sideConditions.toxicspikes.layers, 1);
	});
	it('gives Claydol six-turn screens or eight with Light Clay and removes only defense drops', () => {
		for (const item of ['', 'Light Clay']) {
			const [p] = start([set('Claydol', 'Relic Beam', ['Reflect', 'Light Screen', 'Rapid Spin'], item)]);
			play('move reflect');
			assert.equal(p.side.sideConditions.reflect.duration, item ? 7 : 5);
			play('move lightscreen');
			assert.equal(p.side.sideConditions.lightscreen.duration, item ? 7 : 5);
			p.boosts.def = -2;
			p.boosts.spd = -3;
			p.boosts.atk = -1;
			play('move rapidspin');
			assert.deepEqual([p.boosts.def, p.boosts.spd, p.boosts.atk], [0, 0, -1]);
		}
	});
	it('supports Sleepwalker with passive Comatose, screen bypass and Rapid Spin', () => {
		const [p, q] = start([set('Komala', 'Sleepwalker', ['Rapid Spin', 'Snore'])]);
		assert(!p.trySetStatus('par', q));
		p.hp = 100;
		play('move rapidspin');
		assert.equal(p.hp, 100 + Math.floor(p.baseMaxhp / 8));
		const snore = Dex.getActiveMove('snore');
		battle.runEvent('ModifyMove', p, q, snore, snore);
		assert(snore.ignoreScreens);
		const hp = q.hp;
		play('move snore');
		assert(q.hp < hp);
	});
	it('rewards only the first seasonal change, and treats Spring as the default', () => {
		const [p] = start([set('Sawsbuck', 'Spring Striker')]);
		p.hp -= 60;
		battle.field.setWeather('raindance', p);
		play('move splash');
		assert.equal(p.hp, p.maxhp - 60);
		battle.field.setWeather('hail', p);
		play('move splash');
		assert(p.volatiles.winterguard);
		const hp = p.hp;
		battle.field.setWeather('raindance', p);
		play('move splash');
		assert.equal(p.hp, hp);
	});
	it('gives each season its own reward', () => {
		for (const weather of ['sunnyday', 'sandstorm', 'raindance']) {
			const [p] = start([set('Sawsbuck-Winter', 'Winter Striker')]);
			p.hp -= 60;
			p.boosts.def = -1;
			p.boosts.spd = -2;
			if (weather === 'sunnyday') p.setStatus('brn');
			battle.field.setWeather(weather, p);
			play('move splash');
			if (weather === 'sunnyday') assert.equal(p.status, '');
			if (weather === 'sandstorm') assert.deepEqual([p.boosts.def, p.boosts.spd], [0, 0]);
			if (weather === 'raindance') assert.equal(p.hp, p.maxhp - 60 + Math.floor(p.baseMaxhp / 8));
		}
	});
	it('keeps tail damage while skipping contact and preserves Sharpness and Scrappy effects', () => {
		const [p, q] = start([set('Seviper', 'Whiplash')]);
		const tail = Dex.getActiveMove('poisontail');
		battle.runEvent('ModifyMove', p, q, tail, tail);
		assert(!tail.flags.contact);
		assert.equal(battle.runEvent('BasePower', p, q, tail, 100), 150);
		const [s] = start([set('Spinda', 'Drunken Master')]);
		assert(s.hasAbility('scrappy') && !s.hasAbility('owntempo'));
		const [f, foe] = start([set('Sirfetchd', 'Sharpness')]);
		assert.equal(battle.runEvent('BasePower', f, foe, Dex.getActiveMove('sacredsword'), 100), 150);
	});
	it('restores team HP only once for a Poison spread move, twice as much in sun', () => {
		for (const sun of [true, false]) {
			const [p, ally] = start([set('Vileplume', 'Pollen Engine', ['Acid']), set()], [set(), set()]);
			if (sun) battle.field.setWeather('sunnyday', p);
			p.hp = ally.hp = 100;
			play('move acid, move splash', 'move splash, move splash');
			for (const mon of [p, ally]) assert.equal(mon.hp, 100 + Math.floor(mon.baseMaxhp / (sun ? 8 : 16)));
		}
	});
	it('heals Meganium alone or the ally in doubles and rolls its own Invigorate cure', () => {
		const [p] = start([set('Meganium', 'Hospitality')]);
		p.hp = 100;
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp, 100 + Math.floor(p.baseMaxhp / 8));
		const [q, ally] = start([set('Meganium', 'Hospitality'), set()], [set(), set()]);
		q.hp = ally.hp = 100;
		battle.singleEvent('Start', q.getAbility(), q.abilityState, q);
		assert.equal(q.hp, 100);
		assert.equal(ally.hp, 100 + Math.floor(ally.baseMaxhp / 4));
		const [r] = start([set('Meganium', 'Invigorate')]);
		r.setStatus('brn');
		battle.randomChance = () => true;
		battle.singleEvent('Residual', r.getAbility(), r.abilityState, r);
		assert.equal(r.status, '');
	});
	it('charges Arctozolt once on move paralysis and reuses the Static lock', () => {
		const [p, q] = start([set('Arctozolt', 'Static Reserve', ['Nuzzle'])]);
		play('move nuzzle');
		assert(p.volatiles.staticreservespent && p.volatiles.charge);
		q.cureStatus();
		play('move nuzzle');
		assert.equal(q.status, 'par');
		assert(!p.volatiles.charge);
	});
	it('uses one Battery per hit, reduces damage and pays Closed Circuit only once', () => {
		const [p, ally, q] = start([
			set('Plusle', 'Positive Circuit', ['Thunder Shock']), set('Minun', 'Negative Circuit', ['Thunder Shock']),
		], [set(), set()]);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('thundershock'), 100), 130);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 85);
		p.hp = ally.hp = 100;
		play('move thundershock 1, move thundershock 2', 'move splash, move splash');
		for (const mon of [p, ally]) assert.equal(mon.hp, 100 + Math.floor(mon.baseMaxhp / 16));
	});
	it('supports ordinary partners without needing the other Circuit', () => {
		const [p, ally] = start([set('Plusle', 'Positive Circuit'), set('Mew', 'No Ability', ['Thunder Shock'])], [set(), set()]);
		p.hp = ally.hp = 100;
		play('move splash, move thundershock 1', 'move splash, move splash');
		assert.equal(ally.hp, 100 + Math.floor(ally.baseMaxhp / 16));
		assert.equal(p.hp, 100);
		const [, guarded, q] = start([set('Minun', 'Negative Circuit'), set()], [set('Mew', 'No Ability', ['Tackle']), set()]);
		const hit = () => battle.runEvent('Damage', guarded, q, Dex.getActiveMove('ironhead'), 100);
		assert.equal(hit(), 100);
		play('move splash, move splash', 'move tackle 2, move splash');
		assert.equal(hit(), 70);
		assert.equal(hit(), 100);
	});
	it('lets each firefly support through its own moves', () => {
		const [p, ally, q] = start([
			set('Volbeat', 'Signal Light', ['Struggle Bug', 'Tail Glow']), set('Illumise', 'Guiding Beacon', ['Helping Hand']),
		], [set(), set()]);
		p.hp = 100;
		p.boosts.atk = p.boosts.spa = p.boosts.def = -1;
		play('move strugglebug, move helpinghand -1', 'move splash, move splash');
		assert.equal(p.hp, 100 + Math.floor(p.baseMaxhp / 16));
		assert.deepEqual([p.boosts.atk, p.boosts.spa], [0, 0]);
		assert.equal(q.boosts.spa + battle.p2.active[1].boosts.spa, -3);
		play('move tailglow, move helpinghand -1', 'move splash, move splash');
		assert.equal(p.boosts.def, 0);
		assert(ally.hasAbility('oblivious') && p.hasAbility('swarm'));
	});
});
