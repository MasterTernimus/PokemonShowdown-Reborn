'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Regional and signature refresh', () => {
	let battle;
	const mon = (species, ability, moves = ['splash'], item) => ({ species, ability, moves, item });
	const dummy = mon('Mew', 'No Ability');
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	function start(a, b = dummy, partner, enemy, reserve = []) {
		battle = common.createBattle({ gameType: partner ? 'doubles' : 'singles' }, [
			partner ? [a, partner] : [a], partner ? [b, enemy || dummy, ...reserve] : [b, ...reserve],
		]);
		battle.randomizer = n => n;
		battle.randomChance = (n, d) => n >= d;
		for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 2400;
		return [battle.p1.active[0], battle.p2.active[0], battle.p1.active[1]];
	}
	function hit(id, user, target, extras = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, extras);
		battle.actions.useMove(move, user, { target });
		const result = user.lastMoveUsed;
		battle.clearActiveMove();
		return result;
	}
	it('records one type and spends a resistance or immunity on the following move', () => {
		const [p, q] = start(mon('Magearna-Mega', 'Hallowed Heart'));
		const take = id => {
			const before = p.hp;
			hit(id, q, p);
			return before - p.hp;
		};
		const first = take('ember');
		assert(first > 0);
		const second = take('ember');
		assert(second > 0 && second <= first / 4 + 1, [first, second].join(','));
		assert.equal(take('ember'), first);
		assert(take('tackle') > 0);
		assert.equal(take('tackle'), 0);
		assert(take('tackle') > 0);
	});
	it('keeps multi-hit damage together and does not consume memory on status moves', () => {
		const [p, q] = start(mon('Magearna-Mega', 'Hallowed Heart'));
		hit('doublekick', q, p);
		assert.equal(p.abilityState.memory, 'Fighting');
		hit('growl', q, p);
		assert.equal(p.abilityState.memory, 'Fighting');
		hit('doublekick', q, p);
		assert.equal(p.abilityState.memory, undefined);
	});
	it('uses the largest negative stage once on a spread KO and keeps Soul-Heart', () => {
		const [p, q] = start(mon('Magearna-Mega', 'Hallowed Heart'), dummy, dummy, dummy, [dummy]);
		for (const foe of battle.p2.active) {
			foe.hp = 1;
			foe.boosts.def = -3;
			foe.boosts.spe = -1;
			foe.boosts.atk = 5;
		}
		hit('dazzlinggleam', p, q);
		battle.faintMessages();
		assert.equal(p.boosts.def, 1);
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.spe, 0);
		assert.equal(p.boosts.spa, 2);
	});
	it('takes a toxic reward and keeps the health cost on Null Burst', () => {
		const [p, q] = start(mon('Magearna-Mega', 'Hallowed Heart'), dummy, null, null, [dummy]);
		q.setStatus('tox', p);
		q.hp = 1;
		assert.equal(hit('steelbeam', p, q).name, 'Null Burst');
		battle.faintMessages();
		assert.equal(p.boosts.def, 1);
		assert.equal(p.boosts.spd, 1);
		assert.equal(p.hp, 1200);
	});
	it('chooses the weaker defense of the actual target for Null Burst only', () => {
		const [p, q] = start(mon('Magearna-Mega', 'Hallowed Heart'));
		const damage = id => battle.actions.getDamage(p, q, Object.assign(Dex.getActiveMove(id), { willCrit: false }));
		q.storedStats.def = 100; q.storedStats.spd = 300;
		const first = damage('nullburst');
		const ordinary = damage('flashcannon');
		q.storedStats.def = 300;
		assert(first > damage('nullburst') * 2);
		assert.equal(damage('flashcannon'), ordinary);
	});
	it('shares Lucky Break once per side, leaves status and fixed damage alone and resets next turn', () => {
		const [p, q, r] = start(mon('Togekiss', 'Fortunate Wing'), dummy, mon('Togekiss', 'Fortunate Wing'));
		hit('growl', p, q);
		hit('seismictoss', p, q);
		const attack = user => hit('thunder', user, q, { accuracy: 70 });
		assert.equal(attack(r).accuracy, 80);
		assert.equal(attack(p).accuracy, 70);
		battle.turn++;
		assert.equal(attack(p).accuracy, 80);
	});
	it('gives Mightyena and Delcatty legal solo sets at 540 BST', () => {
		const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Moves, Obtainable Abilities');
		for (const [species, ability, moves, total] of [
			['Mightyena', 'Intimidate', ['willowisp', 'uturn', 'knockoff', 'shadowsneak'], 540],
			['Delcatty', 'Prankster', ['moonlight', 'dazzlinggleam', 'shadowball', 'encore'], 540],
		]) {
			assert.equal(Dex.species.get(species).bst, total);
			assert.equal(validator.validateTeam([mon(species, ability, moves)]), null);
		}
	});
	it('keeps Ledian and Ariados at matching totals in both stages', () => {
		for (const suffix of ['', 'mega']) {
			assert.equal(Dex.species.get('ledian' + suffix).bst, Dex.species.get('ariados' + suffix).bst);
		}
		assert.equal(Dex.species.get('mothim').bst, Dex.species.get('wormadam').bst);
	});
	it('allows regional coverage only with the form, then Mega Evolves Roserade', () => {
		const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
		const set = mon('Roserade-Aevian', 'Aevian Mask', ['earthpower', 'closecombat'], 'Roseradite');
		assert(!validator.validateTeam([{ ...set }]));
		assert(validator.validateTeam([{ ...set, ability: 'Technician' }]));
		const [p] = start(set);
		assert.equal(p.species.id, 'roseradeaevian');
		assert.deepEqual(p.getPassives(), ['beguilingbouquet']);
		assert(p.hasAbilityOrPassive('aromaveil'));
		assert(p.hasAbility('dryskin') && p.hasAbility('falsedevotion'));
		assert(p.hasAbility('prankster') && p.hasAbility('serenegrace'));
		assert(!p.hasAbility('technician'));
		const foe = battle.p2.active[0];
		p.hp = 1200;
		hit('watergun', foe, p);
		assert.equal(p.hp, 1800);
		assert.equal(battle.runEvent('ModifyPriority', p, foe, Dex.getActiveMove('growl'), 0), 1);
		assert.equal(battle.runEvent('BasePower', p, foe, Dex.getActiveMove('tackle'), 40), 40);
		const grass = Dex.getActiveMove('energyball');
		battle.runEvent('ModifyMove', p, battle.p2.active[0], grass, grass);
		assert.deepEqual(grass.secondaries.filter(s => s.status === 'psn').map(s => s.chance), [60]);
		assert.deepEqual(p.getTypes(), ['Ground', 'Fighting']);
		assert(battle.actions.runMegaEvo(p));
		assert.equal(p.species.id, 'roserademega');
		assert(!p.hasAbility('dryskin'));
		assert(p.hasAbility('technician'));
		assert.deepEqual(p.getPassives(), ['beguilingbouquet']);
	});
	it('selects Skeledirge-Aevian directly and converts Normal sound to Poison', () => {
		const [p, q] = start(mon('Skeledirge-Aevian', 'Aevian Dirge'));
		assert.equal(p.species.id, 'skeledirgeaevian');
		const sound = hit('hypervoice', p, q);
		assert.equal(sound.type, 'Poison');
		assert(!p.hasAbility('punkrock'));
		assert.equal(battle.runEvent('BasePower', p, q, sound, 100), 120);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('hypervoice'), 100), 50);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 100);
	});
	it('gives a non-locking Rollout to Rolling Fortress and keeps Tusk Armor', () => {
		const [p, q] = start(mon('Donphan', 'Rolling Fortress', ['rollout', 'tackle']));
		assert(p.hasAbilityOrPassive('sturdy') && p.hasAbilityOrPassive('battlearmor'));
		const m = hit('rollout', p, q);
		assert.equal(m.basePower, 90);
		assert.equal(m.accuracy, 100);
		assert(!p.volatiles.rollout);
		assert.equal(p.getMoves().length, 2);
	});
	it('retains vanilla Rollout locks without Rolling Fortress', () => {
		const [p, q] = start(mon('Donphan', 'Technician'));
		assert.equal(hit('rollout', p, q).basePower, 30);
		assert(p.volatiles.rollout);
	});
	it('skips the first recharge of Roar of Time only', () => {
		const [p, q] = start(mon('Dialga', 'Telepathy'));
		hit('roaroftime', p, q);
		assert(!p.volatiles.mustrecharge);
		battle.turn += 2;
		hit('roaroftime', p, q);
		assert(p.volatiles.mustrecharge);
	});
	it('gives Palkia defense bypass on Spacial Rend', () => {
		const [p, q] = start(mon('Palkia-Origin', 'Telepathy'));
		assert(hit('spacialrend', p, q).ignorePositiveDefensive);
	});
	it('allows the first Shadow Force to strike immediately', () => {
		const [p, q] = start(mon('Giratina', 'Telepathy'));
		hit('shadowforce', p, q);
		assert(q.hp < q.maxhp);
		assert(!p.volatiles.twoturnmove);
		battle.turn++;
		hit('shadowforce', p, q);
		assert(p.volatiles.twoturnmove);
	});
	it('clears only negative defenses with Lunar Blessing in doubles', () => {
		const [p, , r] = start(mon('Cresselia', 'Levitate'), dummy, dummy);
		p.boosts.def = r.boosts.spd = -1;
		r.boosts.def = 2;
		hit('lunarblessing', p, p);
		assert.equal(p.boosts.def, 0);
		assert.equal(r.boosts.spd, 0);
		assert.equal(r.boosts.def, 2);
	});
	it('improves Dark Void only on Darkrai', () => {
		const [p, q] = start(mon('Darkrai', 'Bad Dreams'));
		assert.equal(hit('darkvoid', p, q).accuracy, 85);
		assert.equal(Dex.moves.get('darkvoid').accuracy, 70);
	});
	it('charges each opponent with ranged spread attacks, never an ally', () => {
		const [p, q, ally] = start(mon('Pawmot', 'Iron Fist'), dummy, dummy);
		assert(p.hasAbilityOrPassive('static'));
		hit('surf', p, q);
		assert(!ally.volatiles.positivecharge);
		assert(q.volatiles.positivecharge);
		hit('surf', p, q);
		for (const target of battle.p2.active) assert(target.volatiles.polarized);
		hit('thunderpunch', p, q);
		assert(!q.volatiles.polarized);
		assert(p.m.amberEarned);
	});
	it('combines priority and a fast discharge for Pawmot', () => {
		const [p, q] = start(mon('Pawmot', 'Emergency Response'));
		p.hp = 1200;
		assert.equal(battle.runEvent('ModifyPriority', p, q, Dex.getActiveMove('thunderpunch'), 0), 1);
		hit('tackle', p, q);
		assert(q.volatiles.polarized);
		hit('thunderpunch', p, q);
		assert(p.volatiles.mythicalbeastamber);
	});
	it('powers Crest Cleave through Sharpness and makes contact', () => {
		const [p, q] = start(mon('Mew', 'Sharpness'));
		const move = Dex.getActiveMove('crestcleave');
		assert(move.flags.contact && move.flags.slicing);
		assert.equal(battle.runEvent('BasePower', p, q, move, 100), 150);
	});
	it('uses one passive Strong Jaw while biting through defensive boosts', () => {
		const [p, q] = start(mon('Luxray-Mega', 'Night Hunt'));
		assert(p.hasAbility('infiltrator') && p.hasAbility('intimidate'));
		const m = hit('crunch', p, q);
		assert(m.ignorePositiveDefensive && m.infiltrates && m.ignoreEvasion);
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 150);
	});
	it('protects the team on the first Water hit and does not refresh', () => {
		const [p, q] = start(mon('Gyarados', 'Moxie'));
		hit('waterfall', p, q);
		assert.equal(p.side.sideConditions.mist.duration, 5);
		p.side.removeSideCondition('mist');
		hit('waterfall', p, q);
		assert(!p.side.sideConditions.mist);
	});
	it('keeps both Rapidash offense components', () => {
		const [p, q] = start(mon('Rapidash', 'Blazing Lance'));
		for (const id of ['flareblitz', 'drillrun']) {
			assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove(id), 100), 150);
		}
	});
	it('sets short Mist with Dreamstride and protects against poison and flinch', () => {
		const [p, q] = start(mon('Rapidash-Galar', 'Dreamstride'));
		assert(p.hasAbilityOrPassive('pastelveil') && p.hasAbilityOrPassive('innerfocus'));
		hit('psychic', p, q);
		assert.equal(p.side.sideConditions.mist.duration, 3);
	});
	for (const species of ['Quagsire', 'Clodsire']) {
		it(species + ' can run Unaware and resist setup', () => {
			const [p, q] = start(mon(species, 'Unaware'));
			assert.equal(p.species.abilities.H, 'Unaware');
			q.boosts.spe = 1;
			assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 85);
		});
	}
	it('recovers from Grass and uses it for STAB', () => {
		const [p, q] = start(mon('Sudowoodo', 'Forest Mimic'));
		p.hp = 800;
		hit('energyball', q, p);
		assert.equal(p.hp, 1400);
		assert(hit('woodhammer', p, q).forceSTAB);
	});
	it('heals the pair only once for Garden Grace', () => {
		const [p, q, ally] = start(mon('Florges', 'Garden Grace'), dummy, dummy);
		p.hp = ally.hp = 1000;
		hit('dazzlinggleam', p, q);
		assert.equal(p.hp, 1300);
		assert.equal(ally.hp, 1300);
	});
	it('answers Water with a single Special Attack stage', () => {
		const [p, q] = start(mon('Camerupt', 'Lava Reservoir'));
		hit('watergun', q, p, { multihit: 2 });
		assert.equal(p.boosts.spa, 1);
	});
	it('keeps Shed Skin with Gang Leader and retires Rear Guard from the formation', () => {
		const [p, q] = start(mon('Scrafty-Mega', 'Street Tyrant'), mon('Falinks-Mega', 'Phalanx Form'));
		assert(p.hasAbility('shedskin') && p.hasAbilityOrPassive('gangleader'));
		assert(!q.hasAbility('rearguard'));
	});
	it('Last Colour and Patchwork Heart work without a family', () => {
		const [p, q] = start(mon('Sylveon', 'Last Colour'), mon('Banette', 'Patchwork Heart'));
		battle.boost({ spa: -1 }, p, q, Dex.moves.get('snarl'));
		assert.equal(p.boosts.spa, 0);
		assert(q.hasAbility('oblivious'));
		hit('taunt', p, q);
		assert(!q.volatiles.taunt);
	});
	for (const [species, move] of [['Simisear', 'flamethrower'], ['Simisage', 'energyball'], ['Simipour', 'surf']]) {
		it(species + ' steals a removable item with its elemental hit', () => {
			const [p, q] = start(mon(species, 'Monkey Business'), mon('Mew', 'No Ability', ['splash'], 'Leftovers'));
			assert(p.hasAbilityOrPassive('scrappy'));
			hit(move, p, q);
			assert.equal(p.item, 'leftovers');
			assert.equal(q.item, '');
		});
	}

	for (const item of ['Eviolite', 'Leftovers']) {
		it('Vigor Guard gives exactly one defense bonus with ' + item, () => {
			const [p] = start(mon('Vigoroth', 'Scrappy', ['splash'], item));
			for (const stat of ['ModifyDef', 'ModifySpD']) {
				assert.equal(battle.runEvent(stat, p, null, null, 100), 150);
			}
		});
	}
	it('Eclipse Mirror heals once but can clear drops twice in one turn', () => {
		const [p, q] = start(mon('Umbreon-Perfect', 'Eclipse Mirror'));
		p.hp = 1200;
		for (const stat of ['def', 'spd']) {
			p.boosts[stat] = -2;
			hit('growl', q, p);
			assert.equal(p.hp, 1500);
			assert.equal(p.boosts[stat], 0);
		}
	});
	it('Radiant Malice can pierce the survivor when the first spread target faints', () => {
		const [p, q] = start(mon('Heliolisk', 'Radiant Malice'), dummy, dummy);
		const other = battle.p2.active[1];
		hit('tackle', p, q);
		assert(p.volatiles.sublight);
		q.hp = 1;
		const before = other.hp;
		hit('dazzlinggleam', p, q, { damage: 100 });
		assert.equal(q.hp, 0);
		assert.equal(other.hp, before - 100 - other.baseMaxhp / 12);
	});
	it('Home Stretch awards one Speed stage per entry', () => {
		const [p, q] = start(mon('Rapidash', 'Home Stretch'));
		p.boosts.spe = -2;
		hit('ember', p, q);
		assert.equal(p.boosts.spe, 1);
		hit('ember', p, q);
		assert.equal(p.boosts.spe, 1);
	});
	it('keeps Reborn Flower after the event form is activated', () => {
		const [p] = start(mon('Florges', 'Reborn Flower'));
		assert.equal(p.species.id, 'florgesreborn');
		assert.equal(p.ability, 'rebornflower');
	});
	it('covers direct Whiplash, composite users and the Royal Onslaught alias', () => {
		const { abilityIncludesComponent } = require('../../../dist/data/ability-components');
		const users = Dex.species.all().filter(s =>
			[...s.passives, ...Object.values(s.abilities)].some(name => {
				const id = Dex.abilities.get(name).id;
				return id === 'whiplash' || abilityIncludesComponent(id, 'whiplash');
			})
		);
		assert(users.some(s => s.id === 'nidoking'));
		for (const s of users) assert(Dex.species.getMovePool(s.id, true).has('tailsmash'), s.name);
	});
	it('validates the Eviolite Onix set and regional coverage', () => {
		const v = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities');
		for (const set of [
			mon('Onix', 'Sand Rush', ['Body Press', 'Shore Up', 'Stealth Rock', 'Dragon Tail'], 'Eviolite'),
			mon('Sneasler', 'Unburden', ['Lunge']),
			mon('Sneasler-Aevian', 'Shadow Retainer', ['U-turn', 'Sacred Sword']),
			mon('Mothim', 'Tinted Lens', ['Leaf Storm', 'Earth Power', 'Flash Cannon']),
		]) assert.equal(v.validateTeam([set]), null, set.species);
	});
});
