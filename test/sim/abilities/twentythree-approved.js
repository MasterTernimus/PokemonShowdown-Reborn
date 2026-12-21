'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
function start(ability, species = 'Mew', mode = 'singles', foeAbility = 'No Ability') {
	const p = { species, ability, moves: ['splash', 'tackle', 'protect'] },
		f = { species: 'Mew', ability: foeAbility, moves: ['splash', 'tackle', 'protect'] };
	const team = [p, { ...f, ability: 'No Ability' }, { ...f, ability: 'No Ability' }],
		other = [{ ...f }, { ...f }, { ...f }];
	battle = common.createBattle(
		mode === 'multi' ?
			{ gameType: 'multi' } :
			{
				formatid:
						mode === 'ffa' ?
							'gen9freeforall4pmistyfieldadrienn' :
							mode === 'doubles' ?
								'gen9nofielddoublesbattle' :
								'gen9nofieldsinglesgame',
			},
		['ffa', 'multi'].includes(mode) ? [team, other, other, other] : [team, other]
	);
	if (battle.requestState === 'teampreview') battle.makeChoices(...battle.sides.map(() => 'team 123'));
	battle.field.terrain = '';
	battle.randomizer = x => x;
	battle.randomChance = (n, d) => n >= d;
	for (const side of battle.sides)
		for (const mon of side.active) mon.hp = mon.maxhp = mon.baseMaxhp = 4000;
	return [battle.p1.active[0], battle.p2.active[0]];
}
function use(p, t, id, patch = {}) {
	battle.clearActiveMove();
	const m = battle.dex.getActiveMove(id);
	Object.assign(m, { accuracy: true, willCrit: false, secondaries: null }, patch);
	battle.actions.useMove(m, p, { target: t });
	battle.clearActiveMove();
	return m;
}
function screen(t, id) {
	t.side.addSideCondition(id, t, battle.dex.moves.get(id));
}
function switchBack(p) {
	const choices = battle.sides.map(s => (s === p.side ? 'switch 3' : 'move splash'));
	battle.makeChoices(...choices);
	choices[p.side.n] = 'switch ' + (p.side.pokemon.indexOf(p) + 1);
	battle.makeChoices(...choices);
	return p;
}
describe('Twenty-three selected families', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('has exact approved slots and all six Castform hidden slots without losing existing options', () => {
		const slots = {
			masquerain: { 0: 'Frightful Wings', 1: 'Scale Shelter', H: 'Storm Drain' },
			mrrime: { 0: 'Tap Tempo', 1: 'Curtain Call', H: 'Stage Sweep' },
			cursola: { 0: 'Weak Armor', 1: 'Perish Body', H: 'Temporal Shift', S: 'Cursed Collection' },
			crabominable: { 0: 'Hot Streak', 1: 'Iron Fist', H: 'Controlled Fury' },
			maractus: { 0: 'Chlorophyll', 1: 'Iron Barbs', H: 'Storm Drain' },
			drapion: { 0: 'Battle Armor', 1: 'Unnerve', H: 'Crushing Venom', S: 'Aevian Toxin', E: 'Crimson Scorpion' },
			electivire: { 0: 'Motor Drive', 1: 'Thunder God', H: 'Dynamo Heart' },
			walrein: { 0: 'Rimebreaker', 1: 'Deep Chill', H: 'Accumulation' },
			excadrill: { 0: 'Sand Rush', 1: 'Tunnel Clearance', H: 'Mold Breaker' },
			gigalith: { 0: 'Crystal Bastion', 1: 'Sand Stream', H: 'Dune Chorus' },
			sandaconda: { 0: 'Buried Coil', 1: 'Stamina', H: 'Shed Skin' },
			arctozolt: { 0: 'Relic Mishap', 1: 'Static Reserve', H: 'Slush Rush' },
			pinsir: { 0: 'Siege Grip', 1: 'Iron Maiden', H: 'Violent Rush' },
			comfey: { 0: 'Garland Gift', 1: 'Triage', H: 'Natural Cure' },
			obstagoon: { 0: 'Violent Rush', 1: 'Guts', H: 'Riot Stance' },
		};
		const meta = require('../../../dist/sim/custom-calculator').calculatorMetadata();
		for (const [id, a] of Object.entries(slots)) {
			assert.deepEqual(Dex.species.get(id).abilities, a);
			assert.deepEqual(meta.species.find(p => p.name === Dex.species.get(id).name).abilities, a);
		}
		const forms = Dex.species.all().filter(p => p.baseSpecies === 'Castform');
		assert.equal(forms.length, 6);
		for (const p of forms)
			assert.deepEqual(p.abilities, {
				0: 'Perfect Forecast',
				1: 'Memory Leak',
				H: 'Climate Reserve',
			});
		assert.deepEqual(Dex.species.get('delibird').baseStats, {
			hp: 75,
			atk: 114,
			def: 70,
			spa: 35,
			spd: 80,
			spe: 116,
		});
		assert.equal(Dex.species.get('sandacondagmax').abilities[0], 'Dune Terror');
		assert.equal(Dex.species.get('pinsirmega').abilities[0], 'Unbridled Flight');
		assert.equal(Dex.species.get('crabominablemega').abilities[0], 'Rime Knuckle');
	});
	it('Scale Shelter retains Overcoat and blocks opposing accuracy drops without Shield Dust', () => {
		const [p, t] = start('Scale Shelter', 'Masquerain');
		assert(!p.hasAbilityOrPassive('shielddust'));
		assert(p.hasAbility('overcoat'));
		assert(!p.runStatusImmunity('sandstorm'));
		assert(!p.runStatusImmunity('hail'));
		use(t, p, 'spore');
		assert.equal(p.status, '');
		battle.boost({ accuracy: -1 }, p, t);
		assert.equal(p.boosts.accuracy, 0);
		battle.boost({ accuracy: -1 }, p, p);
		assert.equal(p.boosts.accuracy, -1);
		use(t, p, 'tackle', { secondaries: [{ chance: 100, boosts: { spe: -1 } }] });
		assert.equal(p.boosts.spe, -1);
	});
	it('Stage Sweep removes both sides screens, then cleans negative stats on actual hazard removal', () => {
		const [p, t] = start('Stage Sweep');
		for (const mon of [p, t])
			for (const id of ['reflect', 'lightscreen', 'auroraveil']) screen(mon, id);
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		for (const mon of [p, t])
			for (const id of ['reflect', 'lightscreen', 'auroraveil'])
				assert(!mon.side.sideConditions[id]);
		p.boosts.def = -2;
		p.boosts.spd = 2;
		p.boosts.atk = -1;
		screen(p, 'spikes');
		use(p, t, 'rapidspin');
		assert.equal(p.boosts.def, 0);
		assert.equal(p.boosts.spd, 2);
		assert.equal(p.boosts.atk, 0);
		assert(!p.side.sideConditions.spikes);
	});
	it('Stage Sweep does not reward no hazards, failed Spin or only Leech Seed removal; Substitute damage can remove hazards', () => {
		const [p, t] = start('Stage Sweep');
		p.boosts.def = -2;
		use(p, t, 'rapidspin');
		assert.equal(p.boosts.def, -2);
		p.addVolatile('leechseed', t);
		use(p, t, 'rapidspin');
		assert.equal(p.boosts.def, -2);
		screen(p, 'spikes');
		t.addVolatile('protect');
		use(p, t, 'rapidspin');
		assert.equal(p.boosts.def, -2);
		assert(p.side.sideConditions.spikes);
		t.removeVolatile('protect');
		t.addVolatile('substitute');
		use(p, t, 'rapidspin');
		assert.equal(p.boosts.def, 0);
	});
	for (const species of ['Cursola', 'Corsola'])
		it('Perish Body scope ' + species, () => {
			const [p, t] = start('Perish Body', species);
			use(t, p, 'tackle', { type: 'Dark' });
			const before = t.volatiles.perishsong.duration;
			use(t, p, 'tackle', { type: 'Dark' });
			assert.equal(t.volatiles.perishsong.duration, before - (species === 'Cursola' ? 0 : 1));
			battle.makeChoices('move splash', 'switch 2');
			assert(!t.volatiles.perishsong);
		});
	it('Cursola still applies to all foes, respects Holy and retains Haunted trapping', () => {
		const [p, t] = start('Perish Body', 'Cursola', 'ffa');
		battle.field.terrain = 'holyterrain';
		use(t, p, 'tackle');
		for (const s of battle.sides.slice(1)) assert(!s.active[0].volatiles.perishsong);
		battle.field.terrain = 'hauntedterrain';
		use(t, p, 'tackle', { type: 'Dark' });
		for (const s of battle.sides.slice(1)) assert(s.active[0].volatiles.perishsong);
		assert(p.volatiles.perishbody);
	});
	it('Icebreaker retains Hyper Cutter and breaks only Reflect before damage with the Speed cost', () => {
		const [p, t] = start('Icebreaker');
		battle.boost({ atk: -1 }, p, t);
		assert.equal(p.boosts.atk, 0);
		screen(t, 'reflect');
		screen(t, 'lightscreen');
		screen(t, 'auroraveil');
		const offset = battle.log.length;
		use(p, t, 'icehammer');
		assert.equal(p.boosts.spe, -1);
		assert(!t.side.sideConditions.reflect);
		assert(t.side.sideConditions.lightscreen);
		assert(t.side.sideConditions.auroraveil);
		const log = battle.log.slice(offset);
		assert(
			log.findIndex(l => l.includes('|-sideend|') && l.includes('Reflect')) <
				log.findIndex(l => l.startsWith('|-damage|'))
		);
	});
	it('Icebreaker cannot break Reflect through protection, miss or immunity', () => {
		const [p, t] = start('Icebreaker');
		for (const mode of ['protect', 'miss', 'immune']) {
			screen(t, 'reflect');
			if (mode === 'protect') t.addVolatile('protect');
			if (mode === 'immune') t.setAbility('Wonder Guard');
			use(p, t, 'icehammer', mode === 'miss' ? { accuracy: 0 } : {});
			assert(t.side.sideConditions.reflect);
			t.removeVolatile('protect');
		}
	});
	it('Rime Knuckle changes only outgoing added frostbite chance and retains components', () => {
		const [p, t] = start('Rime Knuckle');
		for (const [field, chance] of [
			['', 20],
			['icyterrain', 40],
		]) {
			battle.field.terrain = field;
			const m = battle.dex.getActiveMove('tackle');
			battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, t);
			assert.equal(m.secondaries.at(-1).chance, chance);
		}
		assert(p.hasAbility('ironfist'));
		assert(p.hasAbility('icebody'));
		battle.field.terrain = '';
		assert.equal(
			battle.runEvent('BasePower', p, t, battle.dex.getActiveMove('icepunch'), 1000),
			1400
		);
	});
	it('Cactus Chorus retains absorption and Sand Rush without curing Helping Hand recipients', () => {
		const [p, t] = start('Cactus Chorus', 'Mew', 'doubles'),
			a = p.allies()[0];
		a.addVolatile('confusion');
		a.newlySwitched = true;
		use(p, a, 'helpinghand');
		assert(a.volatiles.confusion);
		assert(a.volatiles.helpinghand);
		p.hp = 2000;
		use(t, p, 'watergun');
		assert.equal(p.hp, 3000);
		assert(p.hasAbility('waterabsorb'));
		battle.field.setWeather('sandstorm', p);
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 1000), 2000);
	});
	for (const [ability, move, volatile, spent] of [
		['Crushing Venom', 'bite', 'healblock', 'crushingvenomspent'],
		['Locking Grip', 'bugbite', 'torment', 'lockinggripspent'],
	]) {
		it(ability + ' applies after HP damage once per entry and resets on switching', () => {
			const [p, t] = start(ability);
			const offset = battle.log.length;
			use(p, t, move);
			assert(t.volatiles[volatile]);
			if (volatile === 'healblock') assert.equal(t.volatiles[volatile].duration, 2);
			assert(p.volatiles[spent]);
			const log = battle.log.slice(offset);
			assert(
				log.findIndex(l => l.startsWith('|-damage|')) <
					log.findIndex(l => l.startsWith('|-start|'))
			);
			t.removeVolatile(volatile);
			use(p, t, move);
			assert(!t.volatiles[volatile]);
			switchBack(p);
			use(p, t, move);
			assert(t.volatiles[volatile]);
		});
		it(
			ability +
			' preserves use on protection, miss and immunity; Substitute spends without application',
			() => {
				const [p, t] = start(ability);
				t.addVolatile('protect');
				use(p, t, move);
				assert(!p.volatiles[spent]);
				t.removeVolatile('protect');
				use(p, t, move, { accuracy: 0 });
				assert(!p.volatiles[spent]);
				t.setAbility('Wonder Guard');
				use(p, t, move, { type: 'Normal' });
				assert(!p.volatiles[spent]);
				t.setAbility('No Ability');
				t.addVolatile('substitute');
				use(p, t, move);
				assert(p.volatiles[spent]);
				assert(!t.volatiles[volatile]);
			}
		);
	}
	it('Deep Chill retains Oblivious and Crushing Venom retains 1.5x Strong Jaw', () => {
		const [p, t] = start('Deep Chill');
		use(t, p, 'taunt');
		assert(!p.volatiles.taunt);
		assert(p.hasAbility('oblivious'));
		p.setAbility('Crushing Venom');
		assert.equal(battle.runEvent('BasePower', p, t, battle.dex.getActiveMove('bite'), 1000), 1500);
	});
	it('Crosswire combines Iron Fist and Inner Focus without charging a later Electric attack', () => {
		const [p, t] = start('Crosswire');
		use(p, t, 'thunderpunch');
		assert(!p.volatiles.crosswirecharge);
		assert(p.hasAbility('ironfist'));
		assert(p.hasAbility('innerfocus'));
		assert.equal(
			battle.runEvent('BasePower', p, t, battle.dex.getActiveMove('thunderpunch'), 1000),
			1400
		);
		assert(!p.addVolatile('flinch', t));
		battle.boost({ atk: -1 }, p, t, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
		battle.boost({ atk: -1 }, p, t, Dex.moves.get('growl'));
		assert.equal(p.boosts.atk, -1);
	});
	it('Crosswire respects positive defenses and does not retain the former charge', () => {
		const [p, t] = start('Crosswire');
		use(p, t, 'icepunch');
		assert(!p.volatiles.crosswirecharge);
		t.boosts.spd = 6;
		let hp = t.hp;
		use(p, t, 'thunderbolt');
		const boosted = hp - t.hp;
		t.boosts.spd = 0;
		hp = t.hp;
		use(p, t, 'thunderbolt');
		assert(hp - t.hp > boosted);
		t.boosts.def = 6;
		hp = t.hp;
		use(p, t, 'thunderbolt', { overrideDefensiveStat: 'def' });
		const defense = hp - t.hp;
		t.boosts.def = 0;
		hp = t.hp;
		use(p, t, 'thunderbolt', { overrideDefensiveStat: 'def' });
		assert(hp - t.hp > defense);
		switchBack(p);
		assert(!p.volatiles.crosswirecharge);
	});
	for (const [move, weather, form, item] of [
		['sunnyday', 'sunnyday', 'castformsunny', 'Heat Rock'],
		['raindance', 'raindance', 'castformrainy', 'Damp Rock'],
		['sandstorm', 'sandstorm', 'castformsandy', 'Smooth Rock'],
		['hail', 'hail', 'castformsnowy', 'Icy Rock'],
	])
		it(
			'Climate Reserve ' +
			move +
			' preserves ability and keeps normal 5/8 weather duration without granting a boost',
			() => {
				const [p] = start('Climate Reserve', 'Castform');
				use(p, p, move);
				assert.equal(p.species.id, form);
				assert.equal(p.ability, 'climatereserve');
				assert.equal(p.boosts.spd, 0);
				assert.equal(battle.field.weatherState.duration, 5);
				battle.eachEvent('WeatherChange', battle.dex.moves.get(move));
				assert.equal(battle.field.weatherState.duration, 5);
				assert.equal(p.boosts.spd, 0);
				battle.field.clearWeather();
				p.setItem(item);
				use(p, p, move);
				assert.equal(battle.field.weatherState.duration, 8);
				assert.equal(p.boosts.spd, 0);
			}
		);
	it('Climate Reserve has no Forecast bonuses and does not reward failed or foreign weather, Tailwind or entry', () => {
		const [p, t] = start('Climate Reserve', 'Castform');
		use(t, t, 'raindance');
		assert.equal(p.species.id, 'castformrainy');
		assert.equal(p.boosts.spd, 0);
		use(p, p, 'raindance');
		assert.equal(p.boosts.spd, 0);
		assert.equal(battle.field.weatherState.duration, 5);
		p.hp = 2000;
		use(t, p, 'watergun');
		assert(p.hp < 2000);
		use(p, p, 'tailwind');
		assert.equal(p.boosts.spd, 0);
		battle.field.setWeather('sunnyday', t, battle.dex.abilities.get('drought'));
		assert.equal(battle.runEvent('ModifySpA', p, t, battle.dex.getActiveMove('ember'), 1000), 1000);
		p.side.removeSideCondition('tailwind');
		battle.field.setWeather('snow', t, battle.dex.abilities.get('snowwarning'));
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 1000), 1000);
	});
	it('Climate Reserve respects Utility Umbrella, blocked weather and permanent weather duration', () => {
		const [p, t] = start('Climate Reserve', 'Castform');
		p.setItem('Utility Umbrella');
		use(p, p, 'raindance');
		assert.equal(p.species.id, 'castform');
		assert.equal(p.boosts.spd, 0);
		battle.field.clearWeather();
		battle.field.terrain = 'underwaterterrain';
		use(p, p, 'sunnyday');
		assert.equal(battle.field.weather, '');
		assert.equal(p.boosts.spd, 0);
		battle.field.terrain = '';
		t.setAbility('Primordial Sea');
		const duration = battle.field.weatherState.duration;
		use(p, p, 'sunnyday');
		assert.equal(battle.field.weather, 'primordialsea');
		assert.equal(battle.field.weatherState.duration, duration);
	});
	it('Climate Reserve follows weather across switches without the retired Sp. Def reward', () => {
		const [p, t] = start('Climate Reserve', 'Castform');
		use(p, p, 'sunnyday');
		use(t, p, 'tackle');
		assert.equal(p.boosts.spd, 0);
		switchBack(p);
		assert.equal(p.ability, 'climatereserve');
		use(p, p, 'raindance');
		assert.equal(p.boosts.spd, 0);
		use(t, p, 'tackle');
		assert.equal(p.boosts.spd, 0);
		battle.field.setWeather('deltastream', t, battle.dex.abilities.get('deltastream'));
		assert.equal(p.species.id, 'castformwindy');
		assert.equal(p.ability, 'climatereserve');
		assert(!p.hasAbility('forecast'));
	});
	it('Bloom Shelter retains ally protection without the retired entry/residual healing and power', () => {
		const [p, t] = start('Bloom Shelter', 'Meganium', 'doubles'),
			a = p.allies()[0];
		p.hp = a.hp = 2000;
		battle.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp, 2000);
		assert.equal(a.hp, 2000);
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(a.hp, 2000);
		assert.equal(
			battle.runEvent('ModifyDamage', t, a, battle.dex.getActiveMove('tackle'), 1000),
			750
		);
		assert.equal(
			battle.runEvent('BasePower', p, t, battle.dex.getActiveMove('gigadrain'), 1000),
			1000
		);
	});
	it('Tunnel Clearance removes only two screens after damage, including Substitute', () => {
		const [p, t] = start('Tunnel Clearance');
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) screen(t, id);
		const offset = battle.log.length;
		use(p, t, 'rapidspin');
		assert(!t.side.sideConditions.reflect);
		assert(!t.side.sideConditions.lightscreen);
		assert(t.side.sideConditions.auroraveil);
		const log = battle.log.slice(offset);
		assert(
			log.findIndex(l => l.startsWith('|-damage|')) <
				log.findIndex(l => l.includes('|-sideend|') && l.includes('Reflect'))
		);
		screen(t, 'reflect');
		t.addVolatile('protect');
		use(p, t, 'rapidspin');
		assert(t.side.sideConditions.reflect);
		t.removeVolatile('protect');
		t.addVolatile('substitute');
		use(p, t, 'rapidspin');
		assert(!t.side.sideConditions.reflect);
	});
	it('Crystal Bastion keeps defensive stages on its own Wide Guard block', () => {
		const [p, t] = start('Crystal Bastion', 'Gigalith', 'doubles');
		p.boosts.def = -2;
		p.boosts.spd = 2;
		p.side.addSideCondition('wideguard', p, battle.dex.moves.get('wideguard'));
		assert.equal(p.boosts.def, -2);
		use(t, p, 'rockslide');
		assert.equal(p.boosts.def, -2);
		assert.equal(p.boosts.spd, 2);
		p.boosts.def = -2;
		use(t, p, 'rockslide');
		assert.equal(p.boosts.def, -2);
		assert(p.hasAbility('sturdy'));
	});
	it('Blood Challenge Counter heals 1/4 once per turn after actual damage, not failed Counter', () => {
		const [p, t] = start('Blood Challenge');
		p.hp = 2000;
		use(p, t, 'counter');
		assert.equal(p.hp, 2000);
		const patch = {
			damage: 40,
			onTry: undefined,
			beforeTurnCallback: undefined,
			damageCallback: undefined,
		};
		use(p, t, 'counter', patch);
		assert.equal(p.hp, 3000);
		use(p, t, 'counter', patch);
		assert.equal(p.hp, 3000);
		battle.turn++;
		use(p, t, 'counter', patch);
		assert.equal(p.hp, 4000);
	});
	it('Purifying Frost only earns Safeguard from successful Ice effect, preserving use on failures', () => {
		const [p, t] = start('Purifying Frost');
		t.addVolatile('protect');
		use(p, t, 'icebeam');
		assert(!p.side.sideConditions.safeguard);
		t.removeVolatile('protect');
		use(p, t, 'icebeam', { accuracy: 0 });
		assert(!p.side.sideConditions.safeguard);
		t.setAbility('Wonder Guard');
		use(p, t, 'icebeam');
		assert(!p.side.sideConditions.safeguard);
		t.setAbility('No Ability');
		use(p, t, 'icebeam');
		assert.equal(p.side.sideConditions.safeguard.duration, 3);
	});
	it('Mud Meditation extends through current turn only after successful status use', () => {
		const [p, t] = start('Mud Meditation');
		battle.queue.clear();
		const m = battle.dex.getActiveMove('watergun');
		assert.equal(battle.runEvent('ModifyDamage', t, p, m, 1000), 1000);
		p.hp = 2000;
		use(p, p, 'recover');
		assert.equal(battle.runEvent('ModifyDamage', t, p, m, 1000), 750);
		battle.turn++;
		assert.equal(battle.runEvent('ModifyDamage', t, p, m, 1000), 1000);
		p.hp = p.maxhp;
		use(p, p, 'recover');
		assert.equal(battle.runEvent('ModifyDamage', t, p, m, 1000), 1000);
	});
	it('Buried Coil cleans confusion/negative accuracy once after successful Coil, retaining Sand Spit', () => {
		const [p, t] = start('Buried Coil');
		p.addVolatile('confusion');
		p.boosts.accuracy = -3;
		use(p, p, 'coil');
		assert(!p.volatiles.confusion);
		assert.equal(p.boosts.accuracy, 0);
		p.addVolatile('confusion');
		p.boosts.accuracy = -3;
		use(p, p, 'coil');
		assert(p.volatiles.confusion);
		assert.equal(p.boosts.accuracy, -2);
		use(t, p, 'tackle');
		assert.equal(battle.field.weather, 'sandstorm');
	});
	it('Static Reserve only grants Charge for successful Static paralysis once per entry', () => {
		const [p, t] = start('Static Reserve');
		battle.randomChance = () => true;
		t.setType('Electric');
		use(t, p, 'tackle');
		assert(!p.volatiles.charge);
		assert(!p.volatiles.staticreservespent);
		t.setType('Normal');
		use(t, p, 'tackle');
		assert.equal(t.status, 'par');
		assert(p.volatiles.charge);
		p.removeVolatile('charge');
		t.cureStatus();
		use(t, p, 'tackle');
		assert(!p.volatiles.charge);
	});
	for (const species of ['Mimikyu', 'Mimikyu-Totem'])
		it(species + ' curses only on break, has no ongoing armor or intact priority', () => {
			const [p, t] = start('Disguise', species);
			assert.equal(
				battle.runEvent('ModifyPriority', p, t, battle.dex.getActiveMove('swordsdance'), 0),
				0
			);
			use(t, p, 'tackle', { type: 'Dark' });
			assert.equal(p.hp, p.maxhp - Math.floor(p.maxhp / 8));
			assert(t.volatiles.curse);
			assert(p.species.id.includes('busted'));
			t.removeVolatile('curse');
			assert.equal(
				battle.runEvent('ModifyPriority', p, t, battle.dex.getActiveMove('swordsdance'), 0),
				0
			);
			assert.equal(
				battle.runEvent('ModifyDamage', t, p, battle.dex.getActiveMove('tackle'), 1000),
				1000
			);
			assert.equal(battle.runEvent('CriticalHit', p, t, battle.dex.getActiveMove('tackle')), true);
			battle.boost({ spe: -1 }, p, t);
			assert.equal(p.boosts.def, 0);
			assert.equal(p.boosts.spd, 0);
			use(t, p, 'tackle', { type: 'Dark' });
			assert(!t.volatiles.curse);
		});
	it('Garland Gift only rewards successful Floral Healing once, retaining Flower Veil', () => {
		const [p, t] = start('Garland Gift', 'Comfey', 'doubles'),
			a = p.allies()[0];
		a.addVolatile('confusion');
		a.boosts.accuracy = -2;
		use(p, a, 'floralhealing');
		assert(a.volatiles.confusion);
		assert(!p.volatiles.garlandgiftspent);
		a.hp = 2000;
		use(p, a, 'floralhealing');
		assert(!a.volatiles.confusion);
		assert.equal(a.boosts.accuracy, 0);
		a.hp = 2000;
		a.addVolatile('confusion');
		use(p, a, 'floralhealing');
		assert(a.volatiles.confusion);
		assert(p.hasAbility('flowerveil'));
	});
	for (const ability of ['Royal Decree', 'Empress'])
		it(ability + ' allows own boosts and move drops while preserving others restrictions', () => {
			const [p, t] = start(ability);
			battle.boost({ atk: 2 }, p, p, battle.dex.moves.get('swordsdance'));
			assert.equal(p.boosts.atk, 2);
			battle.boost({ spa: -2 }, p, p, battle.dex.moves.get('overheat'));
			assert.equal(p.boosts.spa, -2);
			battle.boost({ atk: -1 }, p, t, battle.dex.moves.get('growl'));
			assert.equal(p.boosts.atk, 2);
			battle.boost({ atk: 2 }, t, t, battle.dex.moves.get('swordsdance'));
			assert.equal(t.boosts.atk, 0);
			battle.boost({ def: -1 }, p, p, battle.dex.abilities.get('weakarmor'));
			assert.equal(p.boosts.def, 0);
		});
	it('Riot Stance arms only on real damaging Obstruct block and spends only on executing Dark attack', () => {
		const [p, t] = start('Riot Stance');
		p.addVolatile('obstruct');
		use(t, p, 'growl');
		assert(!p.volatiles.riotstancecharge);
		use(t, p, 'tackle');
		assert(p.volatiles.riotstancecharge);
		const m = battle.dex.getActiveMove('knockoff');
		for (let i = 0; i < 3; i++) assert.equal(battle.runEvent('ModifyPriority', p, t, m, 0), 1);
		assert(p.volatiles.riotstancecharge);
		use(p, t, 'tackle');
		assert(p.volatiles.riotstancecharge);
		use(p, t, 'knockoff');
		assert(!p.volatiles.riotstancecharge);
		use(t, p, 'tackle');
		assert(!p.volatiles.riotstancecharge);
		assert(p.hasAbility('defiant'));
	});
	it('Riot Stance does not bypass Sucker Punch requirements and resets on switching', () => {
		const [p, t] = start('Riot Stance');
		p.addVolatile('obstruct');
		use(t, p, 'tackle');
		const hp = t.hp;
		battle.queue.clear();
		use(p, t, 'suckerpunch');
		assert.equal(t.hp, hp);
		assert(!p.volatiles.riotstancecharge);
		switchBack(p);
		p.addVolatile('obstruct');
		use(t, p, 'tackle');
		assert(p.volatiles.riotstancecharge);
		switchBack(p);
		assert(!p.volatiles.riotstancecharge);
	});
	it('local Snowscape changes terrain, not weather, so Climate Reserve does not reward or extend it', () => {
		const [p] = start('Climate Reserve', 'Castform');
		use(p, p, 'snowscape');
		assert.equal(battle.field.weather, '');
		assert.equal(p.boosts.spd, 0);
		assert(!p.volatiles.climatereservespent);
	});
	it('Climate Reserve suppression disables bonuses and form updates resume after suppression ends', () => {
		const [p, t] = start('Climate Reserve', 'Castform');
		p.addVolatile('gastroacid', t);
		use(p, p, 'sunnyday');
		assert.equal(p.boosts.spd, 0);
		assert.equal(battle.field.weatherState.duration, 5);
		p.removeVolatile('gastroacid');
		battle.eachEvent('WeatherChange');
		assert.equal(p.species.id, 'castformsunny');
		assert.equal(p.ability, 'climatereserve');
	});
	it('Climate Reserve does not grant rain status cures, residual healing or Sandy Ground absorption', () => {
		const [p, t] = start('Climate Reserve', 'Castform');
		use(p, p, 'raindance');
		p.status = 'par';
		p.hp = 2000;
		battle.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		battle.singleEvent(
			'Weather',
			p.getAbility(),
			p.abilityState,
			p,
			null,
			battle.dex.conditions.get('raindance')
		);
		assert.equal(p.hp, 2000);
		assert.equal(p.status, 'par');
		use(p, p, 'sandstorm');
		const hp = p.hp;
		use(t, p, 'earthquake');
		assert(p.hp < hp);
	});
	it('Crosswire powers special Electric punches against Substitute without arming a charge', () => {
		const [p, t] = start('Crosswire');
		t.addVolatile('substitute');
		const hp = t.volatiles.substitute.hp;
		use(p, t, 'thunderpunch', { category: 'Special' });
		assert(t.volatiles.substitute.hp < hp);
		assert(!p.volatiles.crosswirecharge);
		const move = battle.dex.getActiveMove('thunderpunch');
		move.category = 'Special';
		assert.equal(battle.runEvent('BasePower', p, t, move, 1000), 1400);
	});
	it('Crystal Bastion retains actual full-HP Sturdy survival and does not reward an ally Wide Guard', () => {
		const [p, t] = start('Crystal Bastion', 'Gigalith', 'doubles'),
			a = p.allies()[0];
		p.boosts.def = -2;
		p.side.addSideCondition('wideguard', a, battle.dex.moves.get('wideguard'));
		use(t, p, 'rockslide');
		assert.equal(p.boosts.def, -2);
		p.side.removeSideCondition('wideguard');
		use(t, p, 'tackle', { damage: 10000 });
		assert.equal(p.hp, 1);
	});
	it('Buried Coil does not spend on capped-stat failure; successful use preserves positive accuracy', () => {
		const [p] = start('Buried Coil');
		p.boosts.atk = p.boosts.def = p.boosts.accuracy = 6;
		p.addVolatile('confusion');
		use(p, p, 'coil');
		assert(p.volatiles.confusion);
		assert(!p.volatiles.buriedcoilspent);
		p.boosts.atk = 0;
		use(p, p, 'coil');
		assert(!p.volatiles.confusion);
		assert.equal(p.boosts.accuracy, 6);
	});
	it('Garland Gift preserves positive accuracy and does not cure through Heal Block', () => {
		const [p, t] = start('Garland Gift', 'Comfey', 'doubles'),
			a = p.allies()[0];
		a.hp = 2000;
		a.boosts.accuracy = 2;
		a.addVolatile('confusion');
		a.addVolatile('healblock', t);
		use(p, a, 'floralhealing');
		assert(a.volatiles.confusion);
		assert(!p.volatiles.garlandgiftspent);
		a.removeVolatile('healblock');
		use(p, a, 'floralhealing');
		assert(!a.volatiles.confusion);
		assert.equal(a.boosts.accuracy, 2);
	});
	it('Royal Decree still removes screens, accelerates charges and yields to Neutralization', () => {
		const [p, t] = start('Royal Decree');
		screen(t, 'reflect');
		t.boosts.atk = 2;
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert(!t.side.sideConditions.reflect);
		assert.equal(t.boosts.atk, 0);
		const m = battle.dex.getActiveMove('solarbeam');
		battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, t);
		assert(!m.flags.charge);
		t.setAbility('Neutralization');
		battle.boost({ atk: 2 }, t, t, battle.dex.moves.get('swordsdance'));
		assert.equal(t.boosts.atk, 2);
	});
	it('Riot Stance never arms from an unblocked attack and retains full Defiant', () => {
		const [p, t] = start('Riot Stance');
		use(t, p, 'tackle');
		assert(!p.volatiles.riotstancecharge);
		battle.boost({ def: -1 }, p, t, battle.dex.moves.get('leer'));
		assert.equal(p.boosts.atk, 2);
		p.addVolatile('obstruct');
		use(t, p, 'feint');
		assert(!p.volatiles.riotstancecharge);
	});

	it('Mud Meditation does not extend after full-HP Floral Healing returns NOT_FAIL', () => {
		const [p, t] = start('Mud Meditation', 'Quagsire', 'doubles'),
			a = p.allies()[0];
		battle.queue.clear();
		use(p, a, 'floralhealing');
		assert.equal(
			battle.runEvent('ModifyDamage', t, p, battle.dex.getActiveMove('watergun'), 1000),
			1000
		);
		a.hp = 2000;
		use(p, a, 'floralhealing');
		assert.equal(
			battle.runEvent('ModifyDamage', t, p, battle.dex.getActiveMove('watergun'), 1000),
			750
		);
	});
	it('all Castform weather forms validate with Climate Reserve while retaining base selection', () => {
		const { TeamValidator } = require('../../../dist/sim/team-validator');
		const v = new TeamValidator('gen9nofieldsinglesgame');
		for (const species of [
			'Castform-Sunny',
			'Castform-Rainy',
			'Castform-Snowy',
			'Castform-Sandy',
			'Castform-Windy',
		]) {
			const set = { species, ability: 'Climate Reserve', item: '', moves: ['raindance'] };
			assert.deepEqual(v.validateForme(set), []);
			assert.equal(set.species, 'Castform');
			assert.equal(set.ability, 'Climate Reserve');
		}
	});
});
