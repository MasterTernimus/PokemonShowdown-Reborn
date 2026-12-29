'use strict';
const assert = require('assert').strict;
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Fossil specialties', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });

	function setup(species, ability) {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species, ability, moves: ['splash'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		const p = battle.p1.active[0], q = battle.p2.active[0];
		for (const mon of [p, q]) mon.hp = mon.maxhp = mon.baseMaxhp = 1600;
		return [p, q];
	}
	function hit(source, target, id, props = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { damage: 100, accuracy: true, willCrit: false, secondaries: null }, props);
		battle.actions.runMove(move, source, source.getLocOf(target), { externalMove: true });
	}

	for (const [species, specialty, rush] of [
		['Dracozolt', 'Relic Surge', 'Sand Rush'], ['Arctozolt', 'Relic Chill', 'Slush Rush'],
		['Dracovish', 'Relic Fang', 'Sand Rush'], ['Arctovish', 'Relic Floe', 'Slush Rush'],
	]) {
		it(species + ' has three distinct choices and Overcoat on Mishap', () => {
			const [p, q] = setup(species, 'Relic Mishap');
			assert.deepEqual(p.species.abilities, { 0: 'Relic Mishap', 1: specialty, H: rush });
			assert.deepEqual(p.getPassives(), ['relicarmor']);
			assert(p.hasAbility('overcoat'));
			battle.actions.runMove('spore', q, q.getLocOf(p));
			assert.equal(p.status, '');
		});
	}
	it('Relic Surge charges only on Electric absorption', () => {
		const [p, q] = setup('Dracozolt', 'Relic Surge');
		p.hp = 800;
		hit(q, p, 'tackle');
		assert.equal(p.boosts.spe, 0);
		hit(q, p, 'thunderbolt');
		assert.equal(p.hp, 1100);
		assert.equal(p.boosts.spe, 1);
		assert(p.volatiles.charge);
	});
	it('Relic Chill lowers Speed only once per Electric attack during hail', () => {
		const [p, q] = setup('Arctozolt', 'Relic Chill');
		hit(p, q, 'thunderbolt');
		assert.equal(q.boosts.spe, 0);
		battle.field.setWeather('hail');
		hit(p, q, 'thunderbolt', { multihit: 2 });
		assert.equal(q.boosts.spe, -1);
	});
	it('Relic Fang heals once per turn and keeps Strong Jaw', () => {
		const [p, q] = setup('Dracovish', 'Relic Fang');
		p.hp = 800;
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('bite'), 100), 150);
		hit(p, q, 'bite', { multihit: 2 });
		hit(p, q, 'bite');
		assert.equal(p.hp, 900);
		battle.turn++;
		hit(p, q, 'bite');
		assert.equal(p.hp, 1000);
	});
	it('Relic Floe stops reducing damage once Arctovish acts', () => {
		const [p, q] = setup('Arctovish', 'Relic Floe');
		const damage = () => battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100);
		assert.equal(damage(), 72);
		battle.actions.runMove('splash', p);
		assert.equal(damage(), 90);
	});
	for (const [species, slot, ability] of [
		['omastar', 'H', 'Relic Spiral'],
		['kabutops', 'H', 'Relic Edge'],
		['aerodactyl', 'H', 'Relic Wing'],
		['cradily', 'H', 'Primeval Hunger'],
		['armaldo', 'H', 'Primeval Hunt'],
		['armaldo', '0', 'Relic Claw'],
		['cradily', '1', 'Relic Root'],
		['aerodactylmega', '0', 'Relic Apex'],
		['relicanth', 'H', 'Relic Scale'],
		['rampardos', '0', 'Relic Impact'],
		['bastiodon', '0', 'Relic Wall'],
		['carracosta', '1', 'Relic Shell'],
		['archeops', 'H', 'Relic Fury'],
		['tyrantrum', '0', 'Relic Crown'],
		['aurorus', 'H', 'Relic Veil'],
	]) {
		it(species + ' can use ' + ability, () => {
			assert.equal(Dex.species.get(species).abilities[slot], ability);
			const validator = new TeamValidator('gen9nofieldsinglesgame');
			assert.deepEqual(validator.validateSet({ species, ability, moves: ['ancientpower'] }, {}) || [], []);
		});
	}
	it('uses current passive and stages for Ancient Power without touching its power or secondary', () => {
		const [p, q] = setup('Rampardos', 'Relic Impact');
		function category(user) {
			const move = Dex.getActiveMove('ancientpower');
			battle.singleEvent('ModifyMove', move, {}, user, q, move, move);
			assert.equal(move.basePower, 60);
			assert.equal(move.secondaries[0].chance, 10);
			return move.category;
		}
		assert.equal(category(p), 'Physical');
		p.boosts.spa = 6;
		assert.equal(category(p), 'Special');
		p.boosts.spa = 0;
		p.swappedPassives = [];
		assert.equal(category(p), 'Special');
		q.boosts.atk = 6;
		q.setAbility('Relic Armor');
		assert.equal(category(q), 'Special');
		q.swappedPassives = ['relicarmor'];
		assert.equal(category(q), 'Physical');
		q.boosts.atk = 0;
		assert.equal(category(q), 'Special');
	});
	it('Relic Spiral clears one hazard layer per turn', () => {
		const [p, q] = setup('Omastar', 'Relic Spiral');
		p.side.addSideCondition('spikes', q);
		p.side.addSideCondition('spikes', q);
		hit(p, q, 'watergun');
		hit(p, q, 'ancientpower');
		assert.equal(p.side.sideConditions.spikes.layers, 1);
		battle.turn++;
		hit(p, q, 'ancientpower');
		assert(!p.side.sideConditions.spikes);
	});
	it('Relic Edge scales with missing HP', () => {
		const [p, q] = setup('Kabutops', 'Relic Edge');
		p.hp = 800;
		hit(p, q, 'slash');
		hit(p, q, 'slash');
		assert.equal(p.hp, 1200);
		battle.turn++;
		hit(p, q, 'ancientpower');
		assert.equal(p.hp, 1400);
	});
	it('Relic Wing sets Tailwind on a Rock KO', () => {
		const [p, q] = setup('Aerodactyl', 'Relic Wing');
		hit(p, q, 'rockthrow');
		assert(!p.side.sideConditions.tailwind);
		q.hp = 50;
		hit(p, q, 'rockthrow');
		battle.faintMessages();
		assert(p.side.sideConditions.tailwind);
	});
	it('Relic Root keeps Harvest and adds Ground STAB and two resistances', () => {
		const [p, q] = setup('Cradily', 'Relic Root');
		assert(Dex.abilities.get('relicroot').onResidual);
		assert.equal(battle.runEvent('ModifySTAB', p, q, Dex.getActiveMove('earthpower'), 1), 1.5);
		for (const id of ['rockthrow', 'sludge']) {
			assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove(id), 100), 45);
		}
	});
	it('Primeval Hunt finishes a five-hit attack with one Defense drop', () => {
		const [p, q] = setup('Armaldo', 'Primeval Hunt');
		hit(p, q, 'rockblast');
		assert.equal(q.hp, 1100);
		assert.equal(q.boosts.def, -1);
	});
	it('keeps all three old ability names importable', () => {
		assert.equal(Dex.abilities.get('Twin Fang').id, 'twincrests');
		assert.equal(Dex.abilities.get('Crimson Resolve').id, 'supremeoverlord');
		assert.equal(Dex.abilities.get('Raging Overlord').id, 'hegemonswill');
	});
	it('Relic Apex combines a single contact boost with the Rock KO reward', () => {
		const [p, q] = setup('Aerodactyl-Mega', 'Relic Apex');
		assert(p.hasAbility('windrider') && p.hasAbility('toughclaws'));
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100), 130);
		q.hp = 1;
		hit(p, q, 'rockthrow');
		battle.faintMessages();
		assert(p.side.sideConditions.tailwind);
	});
	it('Relic Scale restores HP only after the first super-effective hit each entry', () => {
		const [p, q] = setup('Relicanth', 'Relic Scale');
		p.hp = 700;
		hit(q, p, 'tackle');
		assert.equal(p.hp, 600);
		hit(q, p, 'thunderbolt', { damage: undefined });
		const remaining = p.hp;
		assert(remaining > 600);
		hit(q, p, 'thunderbolt', { damage: undefined });
		assert(p.hp < remaining);
	});
	it('Tyrant Domain inherits sand, a single Strong Jaw boost and the Crown drop', () => {
		const [p, q] = setup('Tyrantrum-Mega', 'Tyrant Domain');
		assert.equal(p.effectiveWeather(), 'sandstorm');
		assert(p.hasAbility('rockhead') && p.hasAbility('supremeoverlord'));
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('bite'), 100), 150);
		hit(p, q, 'bite');
		hit(p, q, 'bite');
		assert.equal(q.boosts.def, -1);
	});
	it('Hegemon\'s Will prevents berry use and gains one power multiplier from allied KOs', () => {
		const [p, q] = setup('Haxorus-Mega', "Hegemon's Will");
		q.setItem('oranberry');
		q.hp = 1;
		assert(!q.eatItem());
		const power = () => battle.runEvent('BasePower', p, q, Dex.getActiveMove('tackle'), 100);
		const before = power();
		p.side.totalFainted = 5;
		assert.equal(power(), battle.modify(before, 1.5));
		const move = Dex.getActiveMove('tackle');
		move.twinCrests = true;
		move.willCrit = false;
		battle.randomizer = value => value;
		move.hit = 1;
		const first = battle.actions.getDamage(p, q, move);
		move.hit = 2;
		for (const [hp, ratio] of [[801, 0.2], [800, 0.3], [1, 0.3]]) {
			p.hp = hp;
			const second = battle.actions.getDamage(p, q, move);
			assert(first > 10 && Math.abs(second - ratio * first) <= 2);
		}
	});
	it('Relic Scale mitigates a weakness above half HP', () => {
		const [p, q] = setup('Relicanth', 'Relic Scale');
		const move = Dex.getActiveMove('thunderbolt');
		p.getMoveHitData(move).typeMod = 1;
		const damage = () => battle.runEvent('ModifyDamage', q, p, move, 100);
		assert.equal(damage(), 54);
		p.hp--;
		assert.equal(damage(), 54);
		p.hp = Math.floor(p.maxhp / 2);
		assert.equal(damage(), 90);
	});
	for (const [species, ability] of [['Rampardos', 'Relic Impact'], ['Archeops', 'Relic Fury']]) {
		it(ability + ' boosts once at half HP', () => {
			const [p, q] = setup(species, ability);
			if (species === 'Rampardos') p.boosts.atk = -2;
			hit(q, p, 'tackle', { damage: 799 });
			assert.equal(p.boosts.spe, 0);
			hit(q, p, 'tackle', { damage: 1 });
			hit(q, p, 'tackle');
			assert.equal(p.boosts.spe, 1);
			assert.equal(p.boosts.atk, species === 'Archeops' ? 1 : 0);
		});
	}
	it('Relic Wall sets Mist only on the first hit', () => {
		const [p, q] = setup('Bastiodon', 'Relic Wall');
		hit(q, p, 'tackle');
		assert.equal(p.hp, 1600);
		assert(p.side.sideConditions.mist);
		p.side.removeSideCondition('mist');
		hit(q, p, 'tackle');
		assert(!p.side.sideConditions.mist);
		assert.equal(p.hp, 1500);
	});
	it('Relic Shell blocks recoil and raises Defense once per turn', () => {
		const [p, q] = setup('Carracosta', 'Relic Shell');
		hit(p, q, 'doubleedge');
		hit(p, q, 'ancientpower');
		assert.equal(p.hp, p.maxhp);
		assert.equal(p.boosts.def, 1);
	});
	it('Relic Crown sets sand and only lowers Defense during sand', () => {
		const [p, q] = setup('Tyrantrum', 'Relic Crown');
		assert.equal(battle.field.weather, 'sandstorm');
		hit(p, q, 'crunch');
		assert.equal(q.boosts.def, -1);
		battle.turn++;
		battle.field.clearWeather();
		hit(p, q, 'ancientpower');
		assert.equal(q.boosts.def, -1);
	});
	it('Relic Veil starts Mist and hail, with accurate Electric STAB', () => {
		const [p, q] = setup('Aurorus', 'Relic Veil');
		assert.equal(battle.field.weather, 'hail');
		assert(p.side.sideConditions.mist);
		const move = Dex.getActiveMove('thunder');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert.equal(move.accuracy, true);
		assert.equal(battle.runEvent('ModifySTAB', p, q, move, 1), 1.5);
	});
	it('regular Mega Banette keeps Patchwork Heart alone and converts Mimic', () => {
		const [p] = setup('Banette-Mega', 'Cursed Marionette');
		const { prideRoute } = require('../../../dist/data/pride-signatures');
		assert(p.hasAbility('patchworkheart'));
		assert(!p.hasAbility('bloodstainedsmile'));
		assert.equal(prideRoute(p, 'mimic').name, 'Stolen Identity');
		assert(!prideRoute(p, 'nightslash'));
	});
	it('Mega Banette Z gets Bloodstained Smile, Super Luck, Crimson Carve and slicing recovery', () => {
		const [p, q] = setup('Banette-Mega-Z', 'Cursed Armament');
		const { prideRoute } = require('../../../dist/data/pride-signatures');
		for (const id of ['misalignedstars', 'bloodstainedsmile', 'superluck']) assert(p.hasAbility(id), id);
		assert(!p.hasAbility('patchworkheart'));
		assert.equal(prideRoute(p, 'nightslash').name, 'Crimson Carve');
		assert(!prideRoute(p, 'mimic'));
		assert.equal(battle.runEvent('ModifyCritRatio', p, q, Dex.getActiveMove('slash'), 1), 2);
		p.hp = 800;
		hit(p, q, 'xscissor');
		assert.equal(p.hp, 825);
		assert.match(Dex.abilities.get('cursedarmament').shortDesc, /Bloodstained Smile/);
	});
});
