'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
describe('Approved Hydreigon', () => {
	let b;
	afterEach(() => {
		b?.destroy();
		b = null;
	});
	function setup(ability = 'Strings of Ruin', foe = 'No Ability') {
		const set = (species, ability) => ({
			species,
			ability,
			moves: ['splash', 'darkpulse', 'tackle', 'gildedhelix', 'earthpower', 'ficklebeam'],
		});
		b = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[set('Hydreigon', ability), set('Mew', 'No Ability')],
			[set('Blissey', foe), set('Mew', 'No Ability')],
		]);
		b.makeChoices('team 12', 'team 12');
		b.randomizer = x => x;
		return [b.p1.active[0], b.p2.active[0]];
	}
	function use(p, q, id, patch = {}) {
		const m = Object.assign(
			Dex.getActiveMove(id),
			{ accuracy: true, willCrit: false, basePower: 20 },
			patch
		);
		b.actions.runMove(m, p, p.getLocOf(q));
		return m;
	}
	it('lowers the foe’s Attack on entry with Intimidate and keeps Levitate', () => {
		assert.deepEqual(Dex.species.get('Hydreigon').abilities, {
			0: 'Intimidate',
			1: 'Puppet Strings',
			H: 'Dark Aura',
		});
		assert.deepEqual(Dex.species.get('Hydreigon').passives, ['levitate']);
		const [p, q] = setup('Intimidate');
		assert(!p.hasAbilityOrPassive('hydrabond'));
		assert(p.hasAbilityOrPassive('levitate'));
		assert.equal(p.isGrounded(), null);
		assert.equal(q.boosts.atk, -1);
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert.equal(q.boosts.atk, -2);
	});
	it('Levitate persists when selected Hydra Bond is suppressed', () => {
		const [p, q] = setup('Hydra Bond');
		p.addVolatile('gastroacid');
		use(p, q, 'darkpulse');
		assert(!b.log.some(l => l.includes('|-hitcount|') && l.endsWith('|3')));
		assert.equal(p.isGrounded(), null);
	});
	it('Mold Breaker bypasses flight without disabling Hydra Bond', () => {
		const [p, q] = setup('Hydra Bond', 'Mold Breaker');
		const hp = p.hp;
		use(q, p, 'earthpower');
		assert(p.hp < hp);
		use(p, q, 'darkpulse');
		assert(b.log.some(l => l.includes('|-hitcount|') && l.endsWith('|3')));
	});
	it('Strings of Ruin rolls separately on native multihits without power accumulation', () => {
		const [p, q] = setup();
		const original = b.actions.getDamage,
			damage = [],
			rolls = [];
		let n = 0;
		b.randomChance = (x, y) => {
			if (y === 10 && (x === 3 || x === 5)) {
				rolls.push([x, y]);
				return n++ % 2 === 0;
			}
			return false;
		};
		b.actions.getDamage = function (source, target, move, ...args) {
			const d = original.call(this, source, target, move, ...args);
			if (source === p && move.id === 'darkpulse') damage.push({ d, power: move.basePower, hit: move.hit });
			return d;
		};
		use(p, q, 'darkpulse', { multihit: 3 });
		assert.equal(rolls.length, 3);
		assert.deepEqual(
			damage.map(x => x.power),
			[20, 20, 20]
		);
		assert(damage[2].d > damage[1].d * 1.5, JSON.stringify(damage));
		assert(damage[0].d === damage[2].d, JSON.stringify(damage));
	});
	for (const providers of [[], ['voidomen'], ['lunarorbit'], ['voidomen', 'lunarorbit']])
		it('final all-out chance for ' + providers.join('+'), () => {
			const [p, q] = setup();
			const rolls = [];
			b.randomChance = (x, y) => {
				if (y === 10 && (x === 3 || x === 5)) rolls.push(x);
				return false;
			};
			use(p, q, 'darkpulse', { sereneGraceProviders: providers, multihit: 3 });
			assert.deepEqual(rolls, [
				providers.length ? 5 : 3,
				providers.length ? 5 : 3,
				providers.length ? 5 : 3,
			]);
		});
	it('Hydra Bond retains three Gilded Helix hits', () => {
		const [p, q] = setup('Hydra Bond');
		let rolls = 0;
		b.randomChance = (x, y) => {
			if (y === 10 && (x === 3 || x === 5)) rolls++;
			return false;
		};
		use(p, q, 'gildedhelix');
		assert.equal(rolls, 0);
		assert(b.log.some(l => l.includes('|-hitcount|') && l.endsWith('|3')));
	});
	it('Puppet Strings banks ordinary hits, checks the last successful move and rolls once per attack', () => {
		const [p, q] = setup('Puppet Strings');
		q.hp = q.maxhp = 10000;
		const random = b.random.bind(b);
		let roll = 3, rolls = 0;
		b.random = (m, n) => {
			if (m !== 4 || n !== undefined) return random(m, n);
			rolls++;
			return roll;
		};
		const attack = (extra = {}) => use(p, q, 'darkpulse', { secondaries: null, ...extra });
		const messages = () => b.log.filter(line => line.includes('three heads moved as one!')).length;
		attack({ multihit: 3 });
		assert.equal(rolls, 1);
		assert.equal(p.abilityState.ordinaryHits, 1);
		q.addVolatile('protect');
		attack();
		assert.equal(rolls, 1);
		q.removeVolatile('protect');
		attack();
		assert.equal(messages(), 0);
		attack();
		assert.equal(messages(), 0);
		attack();
		assert.equal(messages(), 1);
		assert.equal(p.abilityState.ordinaryHits, 0);
		roll = 1;
		use(q, q, 'splash');
		attack({ multihit: 3 });
		assert.equal(messages(), 2);
		assert.equal(p.abilityState.ordinaryHits, 0);
		use(q, p, 'tackle');
		attack();
		assert.equal(p.abilityState.ordinaryHits, 1);
		use(p, q, 'ficklebeam');
		assert.equal(p.abilityState.ordinaryHits, 1);
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert(!p.abilityState.ordinaryHits);
	});
	it('rolls once for Snarl in doubles and checks each defender’s last move', () => {
		const set = (species, ability) => ({ species, ability, moves: ['snarl', 'splash', 'tackle'] });
		b = common.createBattle({ gameType: 'doubles' }, [
			[set('Hydreigon', 'Puppet Strings'), set('Mew', 'No Ability')],
			[set('Blissey', 'No Ability'), set('Blissey', 'No Ability')],
		]);
		const p = b.p1.active[0], [a, c] = b.p2.active;
		use(a, a, 'splash');
		use(c, p, 'tackle');
		const random = b.random.bind(b);
		let rolls = 0;
		b.random = (m, n) => {
			if (m !== 4 || n !== undefined) return random(m, n);
			rolls++;
			return 1;
		};
		b.randomizer = x => x;
		const hp = [a.hp, c.hp];
		use(p, a, 'snarl', { basePower: 80, secondaries: null });
		assert.equal(rolls, 1);
		assert(hp[0] - a.hp > (hp[1] - c.hp) * 1.3);
		assert.equal(b.log.filter(l => l.includes('three heads moved as one!')).length, 1);
		assert.equal(p.abilityState.ordinaryHits, 0);
	});
	it('False Liberation applies Torment once, persists through ability restart, resets on entry', () => {
		const [p, q] = setup('False Liberation');
		use(p, q, 'darkpulse');
		assert(q.volatiles.torment);
		assert(p.m.falseLiberationUsed);
		assert.equal(b.log.filter(l => l.includes('|-start|') && l.includes('Torment')).length, 1);
		q.removeVolatile('torment');
		b.singleEvent('Start', p.getAbility(), p.abilityState, p);
		use(p, q, 'darkpulse');
		assert(!q.volatiles.torment);
		b.makeChoices('switch 2', 'move splash');
		b.makeChoices('switch 2', 'move splash');
		assert(!p.m.falseLiberationUsed);
		use(p, q, 'darkpulse');
		assert(q.volatiles.torment);
	});
	it('Substitute-only and protected hits do not spend Torment', () => {
		const [p, q] = setup('False Liberation');
		q.addVolatile('substitute');
		use(p, q, 'darkpulse', { basePower: 1 });
		assert(!p.m.falseLiberationUsed);
		q.removeVolatile('substitute');
		q.addVolatile('protect');
		use(p, q, 'darkpulse');
		assert(!p.m.falseLiberationUsed);
	});
	it('Strings of Ruin preserves Duskilate conversion and does not expose hidden support chance', () => {
		const [p, q] = setup();
		use(p, q, 'tackle');
		assert(b.log.some(l => l.includes('|move|') && l.includes('Tackle')));
		const m = Dex.getActiveMove('tackle');
		b.singleEvent('ModifyType', p.getAbility(), p.abilityState, m, p, q);
		assert.equal(m.type, 'Dark');
		assert(!/Void Omen|Lunar Orbit/.test(Dex.abilities.get('stringsofruin').desc));
	});
	it('Fickle Beam retains callback-level rolls with the supported final chance', () => {
		const [p, q] = setup('Hydra Bond');
		const rolls = [];
		b.randomChance = (x, y) => {
			if (y === 10) rolls.push(x);
			return false;
		};
		use(p, q, 'ficklebeam', { sereneGraceProviders: ['voidomen', 'lunarorbit'] });
		assert.deepEqual(rolls, [5, 5, 5]);
	});
});
