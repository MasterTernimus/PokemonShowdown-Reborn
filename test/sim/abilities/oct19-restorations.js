'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('October 19 approved restorations', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function setup(species, ability, doubles = false) {
		const mon = {
			species: 'Mew',
			ability: 'No Ability',
			moves: [
				'splash',
				'tackle',
				'watergun',
				'dragonrend',
				'thunderbolt',
				'doubleshock',
				'thunderpunch',
			],
		};
		battle = common.createBattle(
			{ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' },
			[
				[{ ...mon, species, ability }, mon],
				[mon, mon],
			]
		);
		battle.makeChoices('team 12', 'team 12');
		for (const s of battle.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4800;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	it('Hydra Heart heals once per attack and raises Defense once per turn', () => {
		const [p, q] = setup('Hydrapple', 'Hydra Heart');
		p.hp = 2000;
		const m = Dex.getActiveMove('tackle');
		battle.runEvent('DamagingHit', p, q, m, 100);
		assert.equal(p.hp, 2300);
		assert.equal(p.boosts.def, 1);
		battle.runEvent('DamagingHit', p, q, m, 100);
		assert.equal(p.hp, 2300);
		assert.equal(p.boosts.def, 1);
		battle.runEvent('DamagingHit', p, q, Dex.getActiveMove('tackle'), 100);
		assert.equal(p.hp, 2600);
		assert.equal(p.boosts.def, 1);
		assert(p.hasAbility('hydrabond'));
		assert(p.hasAbility('stamina'));
	});
	it('Maractus selects Iron Barbs and keeps Cactus Chorus as an unsuppressed passive', () => {
		const [p, q] = setup('Maractus', 'Iron Barbs');
		assert.equal(Dex.species.get('maractus').abilities[1], 'Iron Barbs');
		assert.deepEqual(p.getPassives(), ['cactuschorus']);
		p.addVolatile('gastroacid');
		p.hp = 2000;
		battle.actions.runMove('watergun', q, q.getLocOf(p));
		assert.equal(p.hp, 3200);
		battle.field.setWeather('sandstorm');
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
	});
	for (const species of ['Corsola', 'Corsola-Reborn'])
		for (const status of ['', 'par'])
			it(species + ' Natural Recovery switch healing ' + (status || 'healthy'), () => {
				const [p] = setup(species, 'Withering Shell');
				assert.deepEqual(p.getPassives(), ['naturalrecovery']);
				p.hp = 1000;
				if (status) p.setStatus(status);
				battle.makeChoices('switch 2', 'move splash');
				assert.equal(p.status, '');
				assert.equal(p.hp, status ? 3200 : 2600);
			});
	it('Withering Shell retains Crumbling Shell, Rain Dish and Sticky Hold without Cursed Body', () => {
		const [p, q] = setup('Corsola', 'Withering Shell');
		for (const id of ['crumblingshell', 'raindish', 'stickyhold']) assert(p.hasAbility(id), id);
		for (const id of ['regenerator', 'naturalcure', 'naturalrecovery', 'cursedbody'])
			assert(!p.hasAbility(id), id);
		battle.randomChance = () => true;
		battle.actions.runMove('tackle', q, q.getLocOf(p));
		assert(q.side.sideConditions.stealthrock);
		assert(!q.volatiles.disable);
		p.setItem('Leftovers');
		assert.equal(p.takeItem(q), false);
		p.hp = 2000;
		battle.field.setWeather('raindance');
		battle.singleEvent(
			'Weather',
			p.getAbility(),
			p.abilityState,
			p,
			null,
			Dex.conditions.get('raindance')
		);
		assert.equal(p.hp, 2300);
		p.faint();
		battle.faintMessages();
		assert(!q.volatiles.curse);
	});
	it('Dodrio separates passive Triple Threat utility from the Hydra Bond component of Tripwire Kick', () => {
		const [p, q] = setup('Dodrio', 'Tripwire Kick');
		assert.equal(Dex.species.get('dodrio').abilities.H, 'Guts');
		assert.deepEqual(p.getPassives(), ['triplethreat']);
		assert(!p.addVolatile('flinch', q));
		assert(p.addVolatile('confusion', q));
		p.removeVolatile('confusion');
		battle.boost({ accuracy: -1 }, p, q);
		assert.equal(p.boosts.accuracy, 0);
		const move = Dex.getActiveMove('tackle');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert.equal(move.multihit, 3);
		assert.equal(battle.runEvent('BasePower', p, q, move, 100), 100);
		assert(p.hasAbilityOrPassive('earlybird'));
	});
	it('Marsh Hide combines Water absorption with defensive Poison Point', () => {
		const [p, q] = setup('Seismitoad', 'Marsh Hide');
		p.hp = 2000;
		battle.actions.runMove('watergun', q, q.getLocOf(p));
		assert.equal(p.hp, 3200);
		battle.randomChance = () => true;
		battle.clearActiveMove();
		battle.actions.runMove('tackle', q, q.getLocOf(p));
		assert.equal(q.status, 'psn');
		assert(p.hasAbility('waterabsorb'));
		assert(p.hasAbility('poisonpoint'));
		assert.deepEqual(p.getPassives(), ['mirechorus']);
	});
	it('Ancient Bloom no longer drains or heals at turn end', () => {
		const [p, q] = setup('Mew', 'Ancient Bloom');
		p.hp = 2000;
		battle.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		assert.equal(q.hp, 4800);
		assert.equal(p.hp, 2000);
		for (const id of ['pollenbloom', 'friendguard']) assert(p.hasAbility(id), id);
		assert(!p.hasAbility('selfsufficient'));
		assert(!p.hasAbility('effectspore'));
	});
	it('Ancient Bloom Friend Guard protects allies but not itself', () => {
		const [p, q] = setup('Mew', 'Ancient Bloom', true);
		const ally = battle.p1.active[1],
			m = Dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('ModifyDamage', q, ally, m, 100), 75);
		assert.equal(battle.runEvent('ModifyDamage', q, p, m, 100), 100);
	});
	for (const ability of ['Cactus Chorus', 'Sand Rush', 'Water Absorb'])
		it('Cactus Chorus passive deduplicates selected ' + ability, () => {
			const [p, q] = setup('Maractus', ability);
			battle.field.setWeather('sandstorm');
			assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
			p.hp = 2000;
			battle.actions.runMove('watergun', q, q.getLocOf(p));
			assert.equal(p.hp, 3200);
			p.setAbility('Cactus Chorus');
			assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
			p.hp = 2000;
			battle.clearActiveMove();
			battle.actions.runMove('watergun', q, q.getLocOf(p));
			assert.equal(p.hp, 3200);
		});
	it('shared Sand Rush and Water Absorb work normally without Cactus Chorus', () => {
		const [p, q] = setup('Mew', 'Sand Rush');
		battle.field.setWeather('sandstorm');
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
		p.setAbility('Water Absorb');
		p.hp = 2000;
		battle.actions.runMove('watergun', q, q.getLocOf(p));
		assert.equal(p.hp, 3200);
	});
	it('Fortress Shell combines Tidal Monarch’s Dual Wield with Stalwart', () => {
		const [p, q] = setup('Mew', 'Fortress Shell');
		const m = Dex.getActiveMove('waterpulse');
		battle.runEvent('ModifyMove', p, q, m, m);
		assert.equal(m.multihit, 2);
		assert(m.tracksTarget);
		assert(p.hasAbility('dualwield'));
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 60);
		p.setAbility('Water Barrage');
		const n = Dex.getActiveMove('waterpulse');
		battle.runEvent('ModifyMove', p, q, n, n);
		assert.equal(n.multihit, 2);
		assert(p.hasAbility('dualwield'));
	});
	it('Fortress Shell has no chip or residual healing', () => {
		const [p, q] = setup('Mew', 'Fortress Shell');
		p.hp = 1000;
		const losses = [];
		for (let i = 0; i < 3; i++) {
			const hp = q.hp;
			battle.singleEvent('Residual', p.getAbility(), p.abilityState, p);
			losses.push(hp - q.hp);
		}
		assert.deepEqual(losses, [0, 0, 0]);
		assert.equal(p.hp, 1000);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 80);
	});
	it('Guardian Presence boosts and guards allies once, never the holder', () => {
		const [p, q] = setup('Mew', 'Guardian Presence', true);
		const ally = battle.p1.active[1],
			m = Dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('ModifyDamage', q, ally, m, 100), 75);
		assert.equal(battle.runEvent('ModifyDamage', q, p, m, 100), 100);
		assert.equal(battle.runEvent('BasePower', ally, q, m, 100), 130);
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 100);
		battle.field.terrain = 'holyterrain';
		assert.equal(battle.runEvent('BasePower', ally, q, m, 100), 150);
	});
	it('Fortress Shell conditional Electric absorption retains all seven fields and not no-field', () => {
		const [p, q] = setup('Mew', 'Fortress Shell');
		const m = Dex.getActiveMove('thunderbolt');
		assert.notEqual(battle.runEvent('TryHit', p, q, m), null);
		for (const field of [
			'electricterrain',
			'murkwatersurfaceterrain',
			'watersurfaceterrain',
			'underwaterterrain',
			'midnightzoneterrain',
			'factoryterrain',
			'shortcircuitterrain',
		]) {
			battle.field.terrain = field;
			p.boosts.atk = 0;
			p.boosts.spa = 0;
			assert.equal(battle.runEvent('TryHit', p, q, m), null, field);
			assert.equal(p.boosts.atk, 1);
			assert.equal(p.boosts.spa, 1);
		}
	});
	it('Blazing Crown removes White Smoke/Mold Breaker, retains Levitate and one 20 percent guard', () => {
		const [p, q] = setup('Mew', 'Blazing Crown');
		assert.equal(q.boosts.atk, -1);
		assert(p.hasAbility('levitate'));
		assert(!p.hasAbility('whitesmoke'));
		assert(!p.hasAbility('moldbreaker'));
		assert(!p.isGrounded());
		const m = Dex.getActiveMove('tackle');
		battle.runEvent('ModifyMove', p, q, m, m);
		assert(!m.ignoreAbility);
		battle.boost({ accuracy: -1 }, p, q);
		assert.equal(p.boosts.accuracy, -1);
		assert.equal(battle.runEvent('ModifyDamage', q, p, m, 100), 80);
		assert(!Dex.abilities.get('burningcrown').shortDesc.includes('20%'));
		assert(Dex.abilities.get('burningcrown').desc.includes('20%'));
	});
	for (const field of ['caveterrain', 'volcanicterrain'])
		it('Dragon Rend changes ' + field + ' after damage', () => {
			const [p, q] = setup('Mew', 'No Ability');
			battle.field.terrain = field;
			battle.actions.runMove('dragonrend', p, p.getLocOf(q));
			assert.equal(battle.field.terrain, 'dragonsdenterrain');
		});
	it('blocked Dragon Rend leaves Cave unchanged', () => {
		const [p, q] = setup('Mew', 'No Ability');
		battle.field.terrain = 'caveterrain';
		q.addVolatile('protect');
		battle.actions.runMove('dragonrend', p, p.getLocOf(q));
		assert.equal(battle.field.terrain, 'caveterrain');
	});
	it('approved display names preserve canonical aliases and Mega passives', () => {
		for (const [name, id] of [
			['Raging Flame', 'blazingtempo'],
			['Raging Thicket', 'verdantdrake'],
			['Verdant Crown', 'ancientbloom'],
			['Tidal Crown', 'fortressshell'],
			['Virulence', 'toxicbloom'],
			['Bombardment', 'siegelauncher'],
		]) {
			const a = Dex.abilities.get(name),
				b = Dex.abilities.get(id);
			assert.equal(a.id, id);
			assert.equal(a.name, name);
			assert.equal(a, b);
		}
		for (const id of [
			'sceptilemega',
			'blazikenmega',
			'swampertmega',
			'venusaurmega',
			'blastoisemega',
		])
			assert.deepEqual(Dex.species.get(id).passives, ['proficient']);
	});
	it('Raging Thicket redirects Electric once, keeps regeneration, and gains Infiltrator without Limber', () => {
		const [p, q] = setup('Mew', 'Raging Thicket', true);
		const ally = battle.p1.active[1],
			hp = ally.hp;
		battle.actions.runMove('thunderbolt', q, q.getLocOf(ally));
		assert.equal(ally.hp, hp);
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.spa, 1);
		p.boosts.atk = p.boosts.spa = 0;
		battle.field.terrain = 'electricterrain';
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.spa, 1);
		const m = Dex.getActiveMove('tackle');
		battle.runEvent('ModifyMove', p, q, m, m);
		assert(m.infiltrates);
		assert(!p.hasAbility('limber'));
		p.hp = 1000;
		battle.runEvent('SwitchOut', p);
		assert.equal(p.hp, 2600);
	});
	it('Raging Flame has Early Bird and grants no independent Speed Boost or field defenses', () => {
		const [p, q] = setup('Mew', 'Raging Flame');
		assert(p.hasAbility('earlybird'));
		for (const id of ['magmaarmor', 'innerfocus', 'speedboost', 'proficient', 'striker']) assert(!p.hasAbility(id), id);
		battle.field.terrain = 'volcanicterrain';
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert.equal(p.boosts.def, 0);
		assert.equal(p.boosts.spd, 0);
		assert.equal(battle.runEvent('ModifyAtk', q, p, Dex.getActiveMove('waterfall'), 100), 100);
	});
	it('Raging Current combines Damp Fire reduction with Dry Skin exactly once', () => {
		const [p, q] = setup('Mew', 'Raging Current');
		const m = Dex.getActiveMove('firepunch');
		assert(p.hasAbility('damp'));
		assert.equal(battle.runEvent('ModifyAtk', q, p, m, 100), 50);
		assert.equal(battle.runEvent('BasePower', q, p, m, 100), 125);
		assert.equal(battle.runEvent('TryMove', q, null, Dex.getActiveMove('explosion')), false);
		p.hp = 1000;
		battle.actions.runMove('watergun', q, q.getLocOf(p));
		assert.equal(p.hp, 2200);
	});
	it('Wise Counsel adds Guardian Presence once and retains its old utility and slots', () => {
		const [p, q] = setup('Oranguru', 'Wise Counsel', true);
		const ally = battle.p1.active[1],
			m = Dex.getActiveMove('tackle');
		assert.equal(Dex.species.get('oranguru').abilities.H, 'Symbiosis');
		assert.deepEqual(p.getPassives(), ['telepathy']);
		assert(!p.addVolatile('flinch', q));
		assert.equal(battle.runEvent('ModifyDamage', q, ally, m, 100), 75);
		assert.equal(battle.runEvent('BasePower', ally, q, m, 100), 130);
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 100);
		assert(String(p.getAbility().onModifyMove).includes('instruct'));
	});
	it('both complete families keep their contact passives through ability suppression', () => {
		for (const species of ['Elekid', 'Electabuzz', 'Electivire', 'Magby', 'Magmar', 'Magmortar']) {
			if (battle) battle.destroy();
			const electric = species.startsWith('Ele');
			const [p, q] = setup(species, electric ? 'Dynamo Heart' : 'Furnace Heart');
			assert.deepEqual(p.getPassives(), [electric ? 'static' : 'flamebody']);
			p.addVolatile('gastroacid');
			battle.randomChance = () => true;
			battle.actions.runMove('tackle', q, q.getLocOf(p));
			assert.equal(q.status, electric ? 'par' : 'brn', species);
		}
	});
	for (const [species, heart] of [['Elekid', 'Dynamo Heart'], ['Magby', 'Furnace Heart']]) {
		it(heart + ' includes sleep protection and one boost to physical and special Fighting attacks', () => {
			const [p, q] = setup(species, 'No Ability');
			p.setStatus('slp', q);
			assert.equal(p.status, 'slp');
			p.setAbility(heart);
			battle.runEvent('Update', p);
			assert.equal(p.status, '');
			assert(p.hasAbility('vitalspirit'));
			assert(!p.setStatus('slp', q, Dex.moves.get('spore')));
			assert(!p.addVolatile('yawn', q));
			assert.equal(battle.runEvent('ModifyAtk', p, q, Dex.getActiveMove('brickbreak'), 100), 130);
			assert.equal(battle.runEvent('ModifySpA', p, q, Dex.getActiveMove('aurasphere'), 100), 130);
			assert.equal(battle.runEvent('ModifyAtk', p, q, Dex.getActiveMove('megapunch'), 100), 100);
		});
	}
	it('a Heart copied onto a Vital Spirit passive holder boosts Fighting attacks once', () => {
		const [p, q] = setup('Vigoroth', 'Furnace Heart');
		assert.deepEqual(p.getPassives(), ['vitalspirit']);
		assert.equal(battle.runEvent('ModifyAtk', p, q, Dex.getActiveMove('brickbreak'), 100), 130);
		assert.equal(battle.runEvent('ModifySpA', p, q, Dex.getActiveMove('aurasphere'), 100), 130);
	});
	for (const [species, ability, attack] of [
		['Electabuzz','Dynamo Heart','thunderbolt'], ['Electivire','Dynamo Heart','thunderpunch'],
		['Magmar','Furnace Heart','firepunch'], ['Magmortar','Furnace Heart','flamethrower'],
	]) it(species + ' powers up on its elemental hit once per entry, independently of Mega Punch and Mega Kick', () => {
		const [p, q] = setup(species, ability);
		q.hp = q.maxhp = q.baseMaxhp = 5000;
		const use = (id, target = q) => {
			battle.actions.useMove({...Dex.getActiveMove(id), accuracy: true}, p, {target});
			const used = battle.activeMove;
			battle.clearActiveMove();
			return used;
		};
		p.boosts.spa = 2;
		for (const move of ['megapunch', 'megakick']) {
			const used = use(move);
			assert.equal(used.type, 'Normal');
			assert.equal(used.category, 'Physical');
		}
		assert.equal(p.boosts.spa, 2);
		q.addVolatile('protect');
		use(attack);
		assert.equal(p.boosts.spa, 2);
		q.removeVolatile('protect');
		use(attack); use(attack);
		assert.equal(p.boosts.spa, 3);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		p.boosts.atk = 2;
		use(attack);
		assert.equal(p.boosts.atk, 3);
	});
	it('keeps the updated move accuracy, power and secondary effects', () => {
		for (const [id, power, accuracy] of [
			['megapunch',90,100], ['megakick',120,90], ['rollingkick',60,100], ['smog',50,95], ['constrict',55,100],
		]) {
			const move = Dex.moves.get(id);
			assert.equal(move.basePower, power, id);
			assert.equal(move.accuracy, accuracy, id);
		}
		assert.equal(Dex.moves.get('rollingkick').secondary.chance, 30);
		assert.equal(Dex.moves.get('smog').secondary.chance, 40);
		const [p, q] = setup('Mew', 'No Ability');
		battle.actions.useMove('constrict', p, {target: q});
		assert.equal(q.boosts.spe, -1);
	});
	it('Crosswire is Iron Fist plus Inner Focus without storing punch charges', () => {
		const [p, q] = setup('Electivire', 'Crosswire');
		assert(!p.addVolatile('flinch', q));
		const m = Dex.getActiveMove('doubleshock');
		assert.equal(m.flags.punch, 1);
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 140);
		battle.actions.runMove('thunderpunch', p, p.getLocOf(q));
		assert(!p.volatiles.crosswirecharge);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('thunderbolt'), 100), 100);
	});
	it('Double Shock remains a physical Electric punch requiring Electric typing and losing it after use', () => {
		const [p, q] = setup('Electivire', 'Crosswire');
		const m = Dex.moves.get('doubleshock');
		assert.equal(m.category, 'Physical');
		assert.equal(m.type, 'Electric');
		assert.equal(m.basePower, 120);
		const before = q.hp;
		battle.actions.runMove('doubleshock', p, p.getLocOf(q));
		assert(q.hp < before);
		assert(!p.hasType('Electric'));
		const after = q.hp;
		battle.clearActiveMove();
		battle.actions.runMove('doubleshock', p, p.getLocOf(q));
		assert.equal(q.hp, after);
	});
	it('Galvanic and Volcanic Spirit boost only matching special primary-type moves and preserve full Vital Spirit', () => {
		const [p, q] = setup('Electivire', 'Galvanic Spirit');
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('thunderbolt'), 100), 130);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('doubleshock'), 100), 100);
		assert.equal(battle.runEvent('ModifyAtk', p, q, Dex.getActiveMove('closecombat'), 100), 130);
		assert(!p.trySetStatus('slp', q));
		battle.actions.runMove('thunderpunch', p, p.getLocOf(q));
		assert.equal(q.boosts.spd, 0);
		p.setAbility('Volcanic Spirit');
		assert.equal(p.ability, 'blastchamber');
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('flamethrower'), 100), 130);
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('firepunch'), 100), 100);
		assert.equal(battle.runEvent('ModifySpA', p, q, Dex.getActiveMove('focusblast'), 100), 130);
		assert(!p.getAbility().onAfterMoveSecondarySelf);
		assert(!p.getAbility().onModifyMove);
	});
	it('Galarian Corsola and proposal-only species stay unchanged', () => {
		assert.deepEqual(Dex.species.get('corsolagalar').passives, ['infiltrator']);
		assert.equal(Dex.species.get('seismitoad').abilities.H, 'Marsh Hide');
		assert.equal(Dex.species.get('dodrio').abilities[1], 'Speed Boost');
		assert.equal(Dex.species.get('sceptilemega').abilities[0], 'Raging Thicket');
	});
});
