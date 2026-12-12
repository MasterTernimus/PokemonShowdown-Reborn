'use strict';

const assert = require('node:assert/strict');
const common = require('../common');

describe('FFA Crossfire Guard', () => {
	let battle;
	afterEach(() => battle?.destroy());

	function start(count, ability = 'No Ability', bench = false) {
		const teams = Array.from({ length: count }, (_, i) => [{
			species: i === 0 ? 'Blissey' : 'Mew',
			name: 'Player' + (i + 1),
			ability: i === 0 ? ability : 'No Ability',
			moves: i === 0 ? ['shelltrap', 'quickguard', 'retaliate', 'splash'] : ['shockwave', 'tackle', 'splash', 'protect'],
		}]);
		if (bench) teams[0].push({ ...teams[0][0], name: 'Reserve' });
		battle = common.createBattle({ formatid: count === 2 ? 'gen9nofieldsinglesgame' : 'gen9freeforall' + count + 'pwatersurface' }, teams);
		battle.makeChoices(...teams.map(team => team.length === 1 ? 'team 1' : 'team 12'));
		assert.equal(battle.gameType, count === 2 ? 'singles' : 'freeforall');
		assert.equal(battle.sides.length, count);
		assert.equal(battle.crossfireActive, count >= 3);
		return battle.sides.map(side => side.active[0]);
	}

	function attack(source, target, overrides = {}) {
		const move = battle.dex.getActiveMove('swift');
		Object.assign(move, { damage: 40, target: 'normal', accuracy: true, ...overrides });
		const hp = target.hp;
		battle.actions.useMove(move, source, { target });
		return hp - target.hp;
	}

	for (const count of [3, 4]) {
		it(count + 'P: spread moves count separately for each target and the incoming Pokémon starts fresh', () => {
			const [holder, first, second] = start(count, 'Cornered Instinct', true);
			assert.equal(attack(first, holder), 40);
			const firstHP = first.hp;
			assert.equal(attack(second, holder, { target: 'allAdjacentFoes' }), 30);
			assert.equal(firstHP - first.hp, 40);
			const reserve = holder.side.pokemon[1];
			battle.actions.switchIn(reserve, 0);
			assert.equal(attack(first, reserve), 40);
			assert(!holder.volatiles.corneredinstinctready);
			assert(!reserve.volatiles.corneredinstinctused);
		});
		it(count + 'P: Hold the Line replaces the normal cuts and Quick Guard takes precedence', () => {
			const [holder, first, second, third] = start(count, 'Hold the Line');
			assert.equal(attack(first, holder), 40);
			assert.equal(attack(second, holder), 24);
			if (third) assert.equal(attack(third, holder), 20);
			battle.makeChoices('move quickguard', ...battle.sides.slice(1).map(() => 'move splash'));
			holder.side.addSideCondition('quickguard', holder);
			holder.side.sideConditions.quickguard.crossfireGuard = true;
			assert.equal(attack(first, holder), 40);
			assert.equal(attack(second, holder), 16);
		});

		for (const ability of ['Emergency Shell', 'Friend Guard']) {
			it(count + 'P: ' + ability + ' heals once after the whole second attack', () => {
				const [holder, first, second, third] = start(count, ability);
				assert.equal(attack(first, holder, { multihit: 2 }), 80);
				assert.equal(attack(second, holder, { multihit: 2 }), 60 - Math.floor(holder.baseMaxhp / 8));
				if (third) assert.equal(attack(third, holder), 24);
				battle.makeChoices(...battle.sides.map(() => 'move splash'));
				attack(first, holder);
				assert.equal(attack(second, holder), 30);
			});
		}

		it(count + 'P: counts distinct players per defender, preserves each hit tier and clears the badge', () => {
			const [holder, first, second, third] = start(count);
			assert.equal(attack(first, holder, { multihit: 2 }), 80);
			assert.equal(attack(second, holder, { multihit: 2 }), 60);
			assert.equal(attack(first, holder), 40);
			assert.equal(attack(first, second), 40);
			if (third) assert.equal(attack(third, holder), 24);
			assert.equal(battle.log.filter(line => line.includes('|-start|p1a: Player1|Crossfire Guard 25')).length, 1);
			assert.equal(battle.log.filter(line => line.includes('|-start|p1a: Player1|Crossfire Guard 40')).length, third ? 1 : 0);
			battle.makeChoices(...battle.sides.map(() => 'move splash'));
			assert(!holder.volatiles.crossfirecount);
			assert.equal(attack(second, holder), 40);
			assert(battle.log.some(line => line.includes('|-end|p1a: Player1|Crossfire Guard')));
		});

		it(count + 'P: blocked, missed and indirect attacks do not count', () => {
			const [holder, first, second] = start(count);
			holder.addVolatile('protect');
			assert.equal(attack(first, holder), 0);
			holder.removeVolatile('protect');
			assert.equal(attack(first, holder, { accuracy: 0, alwaysHit: false }), 0);
			holder.addVolatile('substitute');
			assert.equal(attack(first, holder), 0);
			holder.removeVolatile('substitute');
			battle.damage(8, holder, first, battle.dex.conditions.get('psn'));
			assert.equal(attack(second, holder), 40);
		});

		it(count + 'P: two special attackers trigger one Shell Trap, one special attacker cannot', () => {
			const [holder, ...foes] = start(count);
			const target = foe => 'move shockwave ' + foe.getLocOf(holder);
			battle.makeChoices('move shelltrap', target(foes[0]), ...foes.slice(1).map(() => 'move splash'));
			assert(battle.log.some(line => line.startsWith('|cant|p1a: Player1|Shell Trap')));
			const offset = battle.log.length;
			battle.makeChoices('move shelltrap', ...foes.map(target));
			const moves = battle.log.slice(offset).filter(line => line.startsWith('|move|'));
			assert.equal(moves.filter(line => line.includes('|Shell Trap|')).length, 1);
			assert(moves[2].includes('|Shell Trap|'), moves.join('\n'));
		});

		it(count + 'P: Quick Guard braces its user and Retaliate restores lowered defenses on hit', () => {
			const [holder, ...foes] = start(count);
			battle.makeChoices('move quickguard', ...foes.map(foe => 'move shockwave ' + foe.getLocOf(holder)));
			assert(battle.log.some(line => line.includes('|-start|p1a: Player1|Crossfire Guard 60')));
			holder.boosts.def = -2;
			holder.boosts.spd = -1;
			battle.makeChoices('move retaliate ' + holder.getLocOf(foes[0]), ...foes.map(() => 'move splash'));
			assert.equal(holder.boosts.def, 0);
			assert.equal(holder.boosts.spd, 0);
		});

		it(count + 'P: surviving the second attacker gives one priority attack', () => {
			const [holder, first, second, ...rest] = start(count, 'Cornered Instinct');
			battle.makeChoices('move splash', 'move shockwave ' + first.getLocOf(holder), 'move shockwave ' + second.getLocOf(holder), ...rest.map(() => 'move splash'));
			assert(holder.volatiles.corneredinstinctready);
			const offset = battle.log.length;
			battle.makeChoices('move retaliate ' + holder.getLocOf(first), ...battle.sides.slice(1).map(() => 'move splash'));
			const moves = battle.log.slice(offset).filter(line => line.startsWith('|move|'));
			assert(moves[0].includes('|Retaliate|'), moves.join('\n'));
			assert(!holder.volatiles.corneredinstinctready);
			attack(first, holder);
			attack(second, holder);
			assert(!holder.volatiles.corneredinstinctready);
		});
	}

	it('singles: a surviving threshold crossing readies priority and the original Shell Trap trigger still works', () => {
		const [holder, foe] = start(2, 'Cornered Instinct');
		holder.hp = Math.floor(holder.maxhp / 2) + 30;
		assert.equal(attack(foe, holder), 40);
		assert(holder.volatiles.corneredinstinctready);
		battle.makeChoices('move shelltrap', 'move tackle');
		assert(battle.log.some(line => line.startsWith('|move|p1a: Player1|Shell Trap')));
		assert(!holder.volatiles.corneredinstinctready);
		assert(!battle.log.some(line => line.includes('Crossfire Guard')));
	});

	it('starts the final duel with ordinary damage and the singles Cornered Instinct trigger', () => {
		const [holder, foe, last] = start(3, 'Cornered Instinct');
		last.faint();
		battle.faintMessages();
		battle.makeChoices('move splash', 'move splash');
		assert.equal(battle.crossfireActive, false);
		holder.hp = Math.floor(holder.maxhp / 2) + 5;
		assert.equal(attack(foe, holder), 40);
		assert(holder.volatiles.corneredinstinctready);
	});

	for (const ability of ['Emergency Shell', 'Friend Guard']) {
		it('singles: ' + ability + ' heals 1/16 only upon crossing one quarter and surviving', () => {
			const [holder, foe] = start(2, ability);
			holder.hp = Math.floor(holder.maxhp / 4) + 5;
			assert.equal(attack(foe, holder), 40 - Math.floor(holder.baseMaxhp / 16));
			assert.equal(attack(foe, holder), 40);
		});
	}

	it('singles: Hold the Line reduces ordinary attacks only once the holder is at half HP or less', () => {
		const [holder, foe] = start(2, 'Hold the Line');
		battle.randomizer = damage => damage;
		const move = { damage: undefined, basePower: 90, willCrit: false };
		const full = attack(foe, holder, move);
		holder.hp = Math.floor(holder.maxhp / 2);
		const guarded = attack(foe, holder, move);
		assert(Math.abs(guarded - full * 0.9) <= 1, [guarded, full].join('/'));
	});

	it('does not spend a priority charge on a move stopped before use or grant one to a fainted target', () => {
		const [holder, foe] = start(2, 'Cornered Instinct');
		holder.hp = Math.floor(holder.maxhp / 2) + 5;
		attack(foe, holder);
		holder.addVolatile('flinch');
		battle.makeChoices('move retaliate', 'move splash');
		assert(holder.volatiles.corneredinstinctready);
		battle.makeChoices('move splash', 'move splash');
		assert(!holder.volatiles.corneredinstinctready);
		holder.removeVolatile('corneredinstinctused');
		holder.hp = Math.floor(holder.maxhp / 2) + 5;
		attack(foe, holder, { damage: 200, multihit: 3 });
		assert.equal(holder.hp, 0);
		assert(!holder.volatiles.corneredinstinctready);
	});
});
