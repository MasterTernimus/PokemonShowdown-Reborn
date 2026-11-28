'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');

describe('Roster signature combinations', () => {
	let battle;
	const set = (species, moves = ['splash'], ability = 'No Ability') => ({ species, moves, ability });
	function start(lead, opponent = set('Mew', ['tackle', 'splash']), partner = set('Mew', ['followme', 'splash'])) {
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [
			[lead, set('Mew'), set('Machop')], [opponent, partner],
		]);
		battle.makeChoices('team 123', 'team 12');
		for (const mon of battle.getAllActive()) mon.hp = mon.maxhp = mon.baseMaxhp = 4000;
		battle.randomizer = n => n;
		return [...battle.p1.active, ...battle.p2.active];
	}
	function hit(id, user, target) {
		const move = battle.dex.getActiveMove(id);
		Object.assign(move, { accuracy: true, willCrit: false });
		const hp = target.hp;
		battle.actions.useMove(move, user, { target });
		battle.clearActiveMove();
		return hp - target.hp;
	}
	afterEach(() => battle?.destroy());

	it('G-Max Fireball clears an Attack drop only after its first hit each entry', () => {
		const [ace, , foe] = start({ ...set('Cinderace', ['pyroball']), gigantamax: true });
		ace.boosts.atk = -2;
		battle.makeChoices('move pyroball dynamax 1, move splash', 'move splash, move splash');
		assert.equal(ace.lastMove.id, 'gmaxfireball');
		assert(foe.hp < foe.maxhp);
		assert.equal(ace.boosts.atk, 0);
		ace.boosts.atk = -2;
		battle.makeChoices('move pyroball 1, move splash', 'move splash, move splash');
		assert.equal(ace.boosts.atk, -2);
	});

	for (const base of ['snipeshot', 'watergun']) {
		it('checks Follow Me against G-Max Hydrosnipe from ' + base, () => {
			const [user, , foe, redirect] = start({ ...set('Inteleon', [base]), gigantamax: true });
			battle.makeChoices('move ' + base + ' dynamax 1, move splash', 'move splash, move followme');
			assert.equal(user.lastMove.id, 'gmaxhydrosnipe');
			assert.equal(foe.hp < foe.maxhp, base === 'snipeshot');
			assert.equal(redirect.hp < redirect.maxhp, base !== 'snipeshot');
		});
	}

	it('Kantonian Ninetales doubles Hex for its own Cursed Body Disable once, with ordinary status doubling thereafter', () => {
		const [fox, , foe] = start(set('Ninetales', ['hex'], 'Cursed Body'), set('Mew', ['watergun']));
		foe.lastMove = battle.dex.getActiveMove('watergun');
		battle.randomChance = (n, d) => (n === 3 && d === 10) || n >= d;
		hit('watergun', foe, fox);
		assert.equal(foe.volatiles.disable?.sourceEffect.id, 'cursedbody');
		const cursed = hit('hex', fox, foe);
		const normal = hit('hex', fox, foe);
		assert(cursed > normal * 1.9);
		foe.setStatus('brn');
		assert.equal(hit('hex', fox, foe), cursed);
	});

	it('keeps Order Up recovery exclusive to Sleep Talk with Dozing Giant', () => {
		const [dozo, , foe] = start(set('Dondozo', ['orderup', 'sleeptalk'], 'Dozing Giant'));
		dozo.hp = 1000;
		hit('orderup', dozo, foe);
		assert.equal(dozo.hp, 1000);
		dozo.setStatus('slp');
		hit('sleeptalk', dozo, dozo);
		assert.equal(dozo.hp, 1500);
	});

	it('saves the Flower Trick seed through Grass immunity and a previous Leech Seed', () => {
		const [cat, , foe, other] = start(set('Meowscarada', ['flowertrick'], 'Masquerade Bloom'));
		foe.setType('Grass');
		hit('flowertrick', cat, foe);
		foe.setType('Normal');
		foe.addVolatile('leechseed', other);
		hit('flowertrick', cat, foe);
		hit('flowertrick', cat, other);
		assert.equal(other.volatiles.leechseed?.source, cat);
		other.removeVolatile('leechseed');
		hit('flowertrick', cat, other);
		assert(!other.volatiles.leechseed);
	});

	it('Mega Metagross selects the defensive stage from the struck foe’s own Forewarn reading', () => {
		const [user, , special, physical] = start(set('Metagross', ['meteormash', 'tackle', 'watergun']),
			set('Mew', ['flamethrower']), set('Mew', ['earthquake']));
		user.formeChange('Metagross-Mega', battle.dex.items.get('metagrossite'), true);
		user.setAbility('Cold Logic');
		for (const target of [special, physical]) {
			hit('tackle', user, target);
			hit('watergun', user, target);
			hit('meteormash', user, target);
		}
		assert.equal(user.boosts.spd, 1);
		assert.equal(user.boosts.def, 1);
	});

	it('Smite cures only the afflicted ally when its Aura becomes Bewitched Woods', () => {
		const [user, ally, foe] = start(set('Hatterene', ['gmaxsmite'], 'Bewitching Majesty'));
		user.setStatus('brn');
		ally.setStatus('brn');
		foe.addVolatile('confusion', user);
		battle.actions.runMove('gmaxsmite', user, 1, { externalMove: true });
		assert.equal(battle.field.terrain, 'bewitchedwoodsterrain');
		assert.equal(ally.status, '');
		assert.equal(user.status, 'brn');
	});
});
