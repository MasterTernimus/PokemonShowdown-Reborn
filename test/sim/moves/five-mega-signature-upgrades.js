'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');

describe('Five Mega ability and signature upgrades', () => {
	let battle;
	afterEach(() => battle?.destroy());

	function start(base, signatureBase, doubles = false) {
		const mega = Dex.species.get(base + '-Mega');
		const blank = species => ({ species, ability: 'No Ability', moves: ['splash'] });
		const party = [{ ...blank(base), item: mega.requiredItems[0], moves: ['splash', signatureBase] },
			blank('Mew'), blank('Chansey')];
		battle = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' },
			[party, [blank('Blissey'), blank('Snorlax'), blank('Mew')]]);
		battle.makeChoices('team 123', 'team 123');
		const user = battle.p1.active[0];
		const foe = battle.p2.active[0];
		battle.makeChoices('move splash mega' + (doubles ? ', move splash' : ''), doubles ? 'move splash, move splash' : 'move splash');
		assert.equal(user.species.id, mega.id);
		assert.equal(user.getAbility().name, mega.abilities[0]);
		for (const side of battle.sides) {
			for (const pokemon of side.pokemon) pokemon.maxhp = pokemon.baseMaxhp = pokemon.hp = 8000;
		}
		battle.randomChance = (a, b) => a >= b;
		battle.random = (a, b) => (b ?? a) - 1;
		return [user, foe];
	}

	function hit(id, source, target) {
		battle.actions.runMove(id, source, source.getLocOf(target), { externalMove: true });
		battle.clearActiveMove();
		return source.lastMoveUsed;
	}

	it('Toxic Renewal needs a Speed drop for guaranteed poison', () => {
		const [user, foe] = start('Dragalge', 'sludgebomb');
		assert(user.hasAbility('adaptability'));
		assert(!user.hasAbility('poisontouch'));
		foe.addVolatile('substitute', foe);
		hit('sludgebomb', user, foe);
		assert.equal(foe.status, '');
		foe.removeVolatile('substitute');
		foe.setType('Steel');
		hit('sludgebomb', user, foe);
		foe.setType('Poison');
		hit('sludgebomb', user, foe);
		assert.equal(foe.status, '');
		foe.setType('Normal');
		hit('sludgewave', user, foe);
		assert.equal(foe.status, '');
		foe.setStatus('brn');
		hit('sludgebomb', user, foe);
		assert.equal(foe.status, 'brn');
		foe.cureStatus();
		foe.boosts.spe = -1;
		const first = hit('sludgebomb', user, foe);
		assert.equal(first.name, 'Bilge Bomb');
		assert.equal(foe.status, 'psn');
		assert(!foe.volatiles.healblock);
		assert(!first.ignorePositiveDefensive);
		foe.boosts.spd = 4;
		assert(hit('sludgebomb', user, foe).ignorePositiveDefensive);
		assert.equal(foe.volatiles.healblock.duration, 2);
		foe.removeVolatile('healblock');
		hit('sludgebomb', user, foe);
		assert(!foe.volatiles.healblock);
		foe.cureStatus();
		foe.boosts.spe = 0;
		hit('sludgebomb', user, foe);
		assert.equal(foe.status, '');
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(battle.p1.active[0], user);
		foe.boosts.spe = -1;
		hit('sludgebomb', user, foe);
		assert.equal(foe.status, 'psn');
	});

	for (const screen of ['reflect', 'auroraveil']) {
		it('Stamina banks one Pike Charge past Protect and bypasses ' + screen, () => {
			const [user, foe] = start('Scolipede', 'megahorn');
			user.hp -= 1000;
			hit('tackle', foe, user);
			assert.equal(user.boosts.def, 1);
			assert(user.hp > 7000);
			battle.makeChoices('move splash', 'move splash');
			foe.side.addSideCondition(screen, foe);
			foe.addVolatile('protect', foe);
			const hp = foe.hp;
			const explanations = () => battle.log.filter(line => line.startsWith('|-message|Pike Charge bypassed'));
			hit('megahorn', user, foe);
			assert.equal(foe.hp, hp);
			assert.equal(explanations().length, 0);
			foe.removeVolatile('protect');
			const powered = hit('megahorn', user, foe);
			const full = hp - foe.hp;
			const next = foe.hp;
			hit('megahorn', user, foe);
			const screened = next - foe.hp;
			assert.equal(powered.name, 'Pike Charge');
			assert.equal(explanations().length, 1);
			assert(explanations()[0].includes('Pike Charge bypassed ' + Dex.moves.get(screen).name + '.|[why] Stamina'));
			assert(full > 0 && Math.abs(full - 2 * screened) <= 2, [full, screened].join('/'));
			assert(foe.side.sideConditions[screen]);
		});
	}

	it('explains a charged hit against a Substitute once and skips ordinary unscreened hits', () => {
		const [user, foe] = start('Scolipede', 'megahorn');
		hit('tackle', foe, user);
		hit('megahorn', user, foe);
		assert(!battle.log.some(line => line.includes('|[why] Stamina')));
		battle.makeChoices('move splash', 'move splash');
		hit('tackle', foe, user);
		foe.addVolatile('substitute', foe);
		foe.side.addSideCondition('reflect', foe);
		foe.side.addSideCondition('auroraveil', foe);
		hit('megahorn', user, foe);
		const messages = battle.log.filter(line => line.includes('|[why] Stamina'));
		assert.equal(messages.length, 1);
		assert(messages[0].includes('Pike Charge bypassed Reflect.'));
	});

	it('Pike Charge needs a fresh Stamina Defense gain after switching', () => {
		const [user, foe] = start('Scolipede', 'megahorn');
		hit('tackle', foe, user);
		assert.equal(user.boosts.def, 1);
		battle.makeChoices('switch 2', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.equal(battle.p1.active[0], user);
		user.boosts.def = 6;
		hit('tackle', foe, user);
		const move = hit('megahorn', user, foe);
		assert.equal(move.pikeChargeReady, false);
	});

	it('Saber Parry protects an ally on the following turn and then expires', () => {
		const [user, foe] = start('Gallade', 'psychocut', true);
		const ally = battle.p1.active[1];
		assert.equal(hit('psychocut', user, foe).name, 'Saber Parry');
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		const before = ally.hp;
		hit('tackle', foe, ally);
		const guarded = before - ally.hp;
		const after = ally.hp;
		hit('tackle', foe, ally);
		const ordinary = after - ally.hp;
		assert(guarded > 0 && Math.abs(guarded - ordinary * 0.75) <= 1);
		hit('psychocut', user, foe);
		for (let i = 0; i < 2; i++) battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert(!foe.volatiles.saberparry);
	});

	it('Crossfire heals on a primed Pepper Burst against a burned foe once per turn', () => {
		const [user, foe] = start('Scovillain', 'seedbomb');
		user.hp = 2000;
		foe.setStatus('brn');
		assert.equal(hit('seedbomb', user, foe).name, 'Pepper Burst');
		assert.equal(user.hp, 2000);
		hit('ember', user, foe);
		assert(hit('seedbomb', user, foe).crossfireBoost);
		assert.equal(user.hp, 3000);
		hit('ember', user, foe);
		hit('seedbomb', user, foe);
		assert.equal(user.hp, 3000);
		battle.makeChoices('move splash', 'move splash');
		const afterResidual = user.hp;
		hit('ember', user, foe);
		foe.addVolatile('substitute', foe);
		hit('seedbomb', user, foe);
		assert.equal(user.hp, afterResidual);
		foe.removeVolatile('substitute');
		foe.cureStatus();
		hit('ember', user, foe);
		const move = hit('seedbomb', user, foe);
		assert(!move.secondaries?.some(s => s.status === 'brn'));
		assert.equal(user.hp, afterResidual);
	});

	it('Glacier Glaive reduces exposure only after actually spending a Glacial Heart charge', () => {
		const [user, foe] = start('Baxcalibur', 'glaiverush');
		const damage = () => battle.runEvent('ModifyDamage', foe, user, Dex.getActiveMove('tackle'), 100);
		battle.makeChoices('move glaiverush', 'move splash');
		assert.equal(damage(), 150);
		hit('icebeam', user, foe);
		assert(user.volatiles.glacialheartdragon);
		foe.addVolatile('protect', foe);
		hit('glaiverush', user, foe);
		assert(user.volatiles.glacialheartdragon);
		foe.removeVolatile('protect');
		battle.makeChoices('move glaiverush', 'move splash');
		assert.equal(user.lastMoveUsed.name, 'Glacier Glaive');
		assert(!user.volatiles.glacialheartdragon);
		assert.equal(damage(), 125);
		assert.equal(battle.runEvent('Accuracy', user, foe, Dex.getActiveMove('tackle'), 50), true);
		battle.makeChoices('move splash', 'move splash');
		assert.equal(damage(), 100);
	});
});
