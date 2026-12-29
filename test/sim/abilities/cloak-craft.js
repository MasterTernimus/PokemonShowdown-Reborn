'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Cloak Weave, Construction and the new Smile roles', () => {
	const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle', 'doublehit', 'scratch'] };
	let b, p, q;
	function start(species, ability, moves, doubles = false, bench = [filler]) {
		b = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[{ species, ability, moves }, ...bench], [filler, filler],
		]);
		p = b.p1.active[0];
		q = b.p2.active[0];
		for (const mon of b.getAllActive()) mon.hp = mon.baseMaxhp = mon.maxhp = 1600;
	}
	function use(id, user = p, target = q, args = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, args);
		b.actions.useMove(move, user, { target });
		b.clearActiveMove();
		return user.lastMoveUsed;
	}
	afterEach(() => { b?.destroy(); b = null; });
	for (const [species, ability, extra] of [
		['wormadam', 'Regenerator', 'strengthsap'], ['wormadamsandy', 'Filter', 'shoreup'],
		['wormadamtrash', 'Perfect Construction', 'bodypress'],
	]) {
		it(species + ' has 500 BST, selectable coverage and Overcoat', () => {
			assert.equal(Dex.species.get(species).bst, 500);
			const errors = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities').validateTeam([
				{ species, ability, moves: [extra, 'flashcannon', 'earthpower', 'gigadrain'] },
			]);
			assert(!errors, String(errors));
			start(species, ability, ['splash']);
			assert(p.hasAbilityOrPassive('overcoat'));
			assert(!p.runStatusImmunity('sandstorm'));
		});
	}
	for (const [species, move, power] of [
		['wormadam', 'pollenpuff', 108], ['wormadamsandy', 'lunge', 96], ['wormadamtrash', 'skittersmack', 84],
	]) {
		it(species + ' boosts its new Bug attack once and leaves other types alone', () => {
			const ability = Dex.species.get(species).abilities[1];
			const errors = TeamValidator.get('gen9nofieldsinglesgame').validateTeam([{ species, ability, moves: [move] }]);
			assert(!errors, String(errors));
			start(species, ability, [move]);
			const bp = id => b.runEvent('BasePower', p, q, Dex.getActiveMove(id), Dex.moves.get(id).basePower);
			assert.equal(bp(move), power);
			assert.equal(bp('bugbuzz'), 108);
			assert.equal(bp('earthpower'), 90);
		});
	}
	it('keeps allied Pollen Puff healing at half HP', () => {
		start('wormadam', 'Regenerator', ['pollenpuff'], true);
		const ally = b.p1.active[1];
		ally.hp = 100;
		use('pollenpuff', p, ally);
		assert.equal(ally.hp, 900);
	});
	it('changes cloak and slot together, retains the new cloak and respects external abilities', () => {
		start('wormadam', 'Regenerator', ['splash']);
		for (const [weather, id, ability] of [
			['sandstorm', 'wormadamsandy', 'filter'], ['hail', 'wormadamtrash', 'perfectconstruction'],
			['raindance', 'wormadam', 'regenerator'], ['hail', 'wormadamtrash', 'perfectconstruction'],
		]) {
			b.field.setWeather(weather, p);
			b.makeChoices('move splash', 'move splash');
			assert.equal(p.species.id, id);
			assert.equal(p.ability, ability);
			assert.equal(b.runEvent('BasePower', p, q, Dex.getActiveMove('bugbuzz'), 90), 108);
		}
		b.field.clearWeather();
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert.equal(p.ability, 'perfectconstruction');
		p.setAbility('pressure');
		b.field.setWeather('sunnyday', p);
		b.makeChoices('move splash', 'move splash');
		assert.equal(p.species.id, 'wormadam');
		assert.equal(p.ability, 'pressure');
	});
	it('keeps armor when ready, heals on a Sphere hit and protects from crits during cooldown', () => {
		start('Durant', 'Perfect Construction', ['heatwave', 'flashcannon'], true);
		const damage = () => b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100);
		assert.equal(damage(), 80);
		use('heatwave');
		assert.equal(p.m.construction, 2, b.log.join(' '));
		assert.equal(damage(), 80);
		use('tackle');
		assert.equal(p.m.construction, 2);
		p.hp = 800;
		const shot = use('flashcannon');
		assert.equal(shot.name, 'Perfect Sphere');
		assert.equal(shot.basePower, 120);
		assert.equal(shot.category, 'Physical');
		assert(shot.ignoreScreens && shot.ignorePositiveDefensive);
		assert.equal(p.hp, 1200);
		assert.equal(damage(), 100);
		assert.equal(b.runEvent('CriticalHit', p, q, Dex.getActiveMove('tackle')), false);
		assert.equal(p.m.construction, 0);
		b.turn++;
		use('tackle');
		assert.equal(p.m.construction, 0);
		b.turn++;
		assert.equal(damage(), 80);
		use('doublehit');
		assert.equal(p.m.construction, 1);
	});
	it('preserves Construction on real Mega Evolution and still offers Pincer Jab', () => {
		b = common.createBattle({}, [[{ species: 'Scizor', item: 'Scizorite', ability: 'Perfect Construction',
			moves: ['tackle', 'bulletpunch', 'flashcannon'] }], [filler]]);
		p = b.p1.active[0];
		q = b.p2.active[0];
		q.hp = q.maxhp = 1600;
		b.makeChoices('move tackle', 'move splash');
		b.makeChoices('move tackle mega', 'move splash');
		assert.equal(p.species.id, 'scizormega');
		assert.equal(p.getMoves()[1].move, 'Pincer Jab');
		assert.equal(p.getMoves()[2].move, 'Perfect Sphere');
		assert(!p.volatiles.reforgeready);
	});
	for (const terrain of ['starlightarenaterrain', 'mirrorarenaterrain']) {
		it('keeps Radiant Malice independent of Illuminate on ' + terrain, () => {
			start('Jolteon', 'Radiant Malice', ['swift', 'tackle'], true);
			b.field.terrain = terrain;
			const ally = b.p1.active[1];
			b.singleEvent('Start', p.getAbility(), p.abilityState, p);
			assert.equal(p.boosts.spa, 0);
			assert(!ally.volatiles.spotlight);
			assert.equal(q.boosts.accuracy, 0);
			assert(!p.hasAbility('illuminate'));
			use('tackle');
			assert(p.volatiles.sublight, b.log.slice(-12).join('\n'));
			b.singleEvent('Start', Dex.abilities.get('illuminate'), p.abilityState, p);
			if (terrain === 'starlightarenaterrain') {
				assert.equal(p.boosts.spa, 2);
				assert(ally.volatiles.spotlight);
			} else {
				assert.equal(q.boosts.accuracy, -1);
			}
		});
	}
	for (const doubles of [false, true]) {
		const label = doubles ? 'doubles' : 'singles';
		it('fires one light spear after two moves and allows Speed drops in ' + label, () => {
			start('Jolteon', 'Radiant Malice', ['tackle'], doubles);
			b.randomizer = n => n;
			const hp = q.hp;
			use('tackle');
			const first = hp - q.hp;
			assert(p.volatiles.sublight);
			b.boost({ spe: -2 }, p, q, Dex.moves.get('scaryface'));
			assert.equal(p.boosts.spe, -2);
			use('tackle');
			assert(hp - q.hp > 2 * first + Math.floor(q.baseMaxhp / 12));
			assert.equal(b.log.filter(line => line.includes('spear of light')).length, 1);
			assert(!p.volatiles.sublight);
		});
		it('gives Escavalier contact power and a separate defensive choice in ' + label, () => {
			start('Escavalier', 'Tough Claws', ['quicksilverspear', 'megahorn', 'drillrun', 'protect'], doubles);
			assert.deepEqual(p.getPassives(), ['overcoat']);
			for (const id of ['quicksilverspear', 'megahorn', 'drillrun', 'ironhead']) {
				assert.equal(b.runEvent('BasePower', p, q, Dex.getActiveMove(id), 100, true), 130);
			}
			assert.equal(b.runEvent('BasePower', p, q, Dex.getActiveMove('flashcannon'), 100, true), 100);
			p.setAbility('Lanceguard');
			p.addVolatile('protect', p);
			use('tackle', q, p);
			assert.equal(p.hp, 1600);
			assert.equal(q.boosts.def, -1);
		});
	}
	it('only applies Mirror Arena crash damage on an actual miss', () => {
		start('Jolteon', 'Radiant Malice', ['tackle']);
		b.field.terrain = 'mirrorarenaterrain';
		use('tackle');
		assert.equal(p.hp, 1600);
		q.addVolatile('protect', q);
		use('tackle');
		assert.equal(p.hp, 1600);
		q.removeVolatile('protect');
		use('tackle', p, q, { accuracy: 0 });
		assert.equal(p.hp, 1200);
	});
	it('triggers Snowy Field accuracy loss on a miss but not a successful hit', () => {
		start('Jolteon', 'Radiant Malice', ['tackle']);
		b.field.terrain = 'snowyterrain';
		use('tackle');
		assert.equal(q.boosts.accuracy, 0);
		use('tackle', p, q, { accuracy: 0 });
		assert.equal(q.boosts.accuracy, -1);
	});
	it('uses whole Quicksilver Spear PP at every upgrade, spending one per attack', () => {
		start('Escavalier', 'Divine Favor', ['quicksilverspear']);
		const spear = Dex.moves.get('quicksilverspear');
		assert.deepEqual([0, 1, 2, 3].map(n => b.calculatePP(spear, n)), [10, 12, 14, 16]);
		assert.equal(p.moveSlots[0].maxpp, 16);
		b.makeChoices('move quicksilverspear', 'move splash');
		assert.equal(p.moveSlots[0].pp, 15);
	});
	it('readies after one attack and charges Sublight recoil once per spread move', () => {
		start('Accelgor', 'Radiant Malice', ['swift', 'tackle'], true);
		use('doublehit');
		assert.equal(p.m.intentHits, 2);
		assert(p.hasAbility('infiltrator'));
		assert(p.volatiles.sublight);
		assert.equal(b.runEvent('ModifyPriority', p, q, Dex.getActiveMove('swift'), 0), 1);
		const move = use('swift');
		assert.equal(move.type, 'Bug');
		assert.equal(move.basePower, 105);
		assert.equal(p.hp, 1400);
		assert(!p.volatiles.sublight);
		b.turn++;
		use('tackle');
		assert(!p.m.intentHits);
		b.turn++;
		use('tackle');
		assert.equal(p.m.intentHits, 2);
	});
	it('Mercy’s Debt heals allies and drains opponents with a three-turn Heal Block', () => {
		start('Indeedee-F', 'False Memories', ['healpulse', 'waterpulse'], true);
		const ally = b.p1.active[1];
		ally.hp = 100;
		p.hp = 900;
		use('healpulse', p, ally);
		assert.equal(ally.hp, 900);
		use('healpulse');
		assert.equal(q.hp, 1400);
		assert.equal(p.hp, 1100);
		assert.equal(q.volatiles.healblock.duration, 3);
		assert(use('waterpulse').forceSTAB);
	});
	it('keeps Sublight across switches and spends it before a faster foe', () => {
		start('Jolteon', 'Radiant Malice', ['tackle', 'swift', 'splash']);
		b.makeChoices('move tackle', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert(p.volatiles.sublight);
		q.boosts.spe = 3;
		assert(q.getActionSpeed() > p.getActionSpeed());
		b.makeChoices('move splash', 'move splash');
		assert(p.volatiles.sublight);
		b.makeChoices('move swift', 'move tackle');
		const attacks = b.log.slice(b.log.lastIndexOf('|turn|5')).filter(line => line.startsWith('|move|'));
		assert.match(attacks[0], /Jolteon/);
		assert(!p.volatiles.sublight);
		assert.equal(p.lastMoveUsed.basePower, 105);
		assert.equal(p.lastMoveUsed.type, 'Electric');
	});
	it('does not predict the second hit of the first multi-hit attack', () => {
		start('Delphox-Mega', 'Aegis Flame', ['tackle']);
		const rolls = [];
		const original = b.runEvent;
		b.runEvent = function (id, source, target, effect, value, ...args) {
			const result = original.call(this, id, source, target, effect, value, ...args);
			if (id === 'ModifyDamage' && source === q && target === p) rolls.push(result / value);
			return result;
		};
		use('doublehit', q, p);
		use('doublehit', q, p);
		assert.equal(rolls.length, 4);
		assert(rolls.slice(0, 2).every(x => x === 1), rolls);
		assert(rolls.slice(2).every(x => Math.abs(x - 0.6) < 0.04), rolls);
	});
	it('banks a resisted response until the next neutral hit', () => {
		start('Gothitelle', 'Predestined End', ['tackle']);
		use('tackle', q, p);
		use('tackle', q, p);
		assert.equal(q.getMoveHitData(use('confusion')).typeMod, -1);
		assert.equal(q.getMoveHitData(use('tackle')).typeMod, 1);
	});
	it('still uses ordinary Heal Pulse and Swift without the signature abilities', () => {
		start('Audino', 'Regenerator', ['healpulse', 'swift']);
		q.hp = 200;
		use('healpulse');
		assert.equal(q.hp, 1000);
		assert.equal(use('swift').name, 'Swift');
	});
	it('heals once for a fallen role and passes recovery to a teammate', () => {
		start('Delcatty', 'False Memories', ['splash'], true, [
			{ ...filler, species: 'Seviper', ability: 'Bloodstained Smile' }, filler,
		]);
		p.setStatus('psn');
		p.hp = 500;
		b.p1.active[1].faint();
		b.faintMessages();
		assert.equal(p.hp, 500 + p.baseMaxhp / 4 + p.baseMaxhp / 8);
		assert.equal(p.side.smileHistory.count, 2);
		assert(!p.status);
		const replacement = b.p1.pokemon[2];
		replacement.hp = 40;
		b.actions.switchIn(replacement, 1);
		b.runAction({ choice: 'runSwitch', pokemon: replacement });
		assert.equal(replacement.hp, 40 + Math.floor(replacement.baseMaxhp / 8));
	});
	it('renews a prediction after the neutral hit, without spending it on resisted attacks', () => {
		start('Gothitelle', 'Predestined End', ['tackle']);
		const damage = () => b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100);
		use('tackle', q, p);
		assert.equal(damage(), 60);
		use('tackle', q, p);
		assert.equal(damage(), 100);
		q.setType('Rock');
		assert.equal(q.getMoveHitData(use('tackle')).typeMod, -1);
		q.setType('Normal');
		const move = use('tackle');
		assert.equal(q.getMoveHitData(move).typeMod, 1);
		assert.equal(q.getMoveHitData(use('tackle')).typeMod, 0);
		use('tackle', q, p);
		assert.equal(damage(), 60);
	});
	it('Written Fate hits a burned foe through Substitute on the following turn', () => {
		start('Delphox-Mega', 'Aegis Flame', ['futuresight', 'splash']);
		q.setStatus('brn');
		q.addVolatile('substitute');
		const sub = q.volatiles.substitute.hp;
		b.makeChoices('move futuresight', 'move splash');
		assert(q.side.slotConditions[0].futuremove);
		b.makeChoices('move splash', 'move splash');
		assert(!q.side.slotConditions[0].futuremove);
		assert.equal(q.volatiles.substitute.hp, sub);
		assert(b.log.some(line => line.includes('supereffective') || line.includes('-resisted')));
	});
	it('Nameless Flame burns the attacker on a direct KO during the Great Fire', () => {
		start('Houndoom', 'World in Ashes', ['splash']);
		p.addVolatile('thegreatfire');
		p.hp = 1;
		b.makeChoices('move splash', 'move tackle');
		assert.equal(q.status, 'brn');
	});
	it('Guiltylowe rewards a Hunted KO with healing and clears only negative stages', () => {
		start('Weavile', 'Witchbeast Tamer', ['tackle']);
		use('tackle');
		p.hp = 500;
		p.boosts.atk = 1;
		p.boosts.def = -2;
		q.hp = 1;
		b.makeChoices('move tackle', 'move splash');
		assert.equal(p.hp, 900);
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.def, 0);
	});
});
