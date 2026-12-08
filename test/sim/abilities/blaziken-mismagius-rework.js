'use strict';
const assert = require('../../assert');
const common = require('../../common');

let battle;
describe('Blazing Tempo, Void Hex, and Shadow Tag rework', () => {
	afterEach(() => battle?.destroy());

	it('gives Mega Blaziken Early Bird and one layer of Spikes clearance per entry', () => {
		const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		battle = common.createBattle({ gameType: 'doubles' }, [
			[{ species: 'Blaziken', item: 'Blazikenite', moves: ['blazekick', 'splash'] }, filler, filler],
			[filler, filler],
		]);
		const mon = battle.p1.active[0], foe = battle.p2.active[0], ally = battle.p1.active[1];
		assert(battle.actions.runMegaEvo(mon));
		assert.equal(mon.getAbility().name, 'Raging Flame');
		assert.deepEqual(mon.getPassives(), ['speedboost']);
		assert(mon.hasAbility('earlybird'));
		assert(!mon.hasAbility('innerfocus'));
		battle.boost({ atk: -1 }, mon, foe, battle.dex.abilities.get('intimidate'));
		assert.equal(mon.boosts.atk, -1);
		assert(mon.trySetStatus('slp', foe));
		mon.statusState.time = 2;
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert.equal(mon.status, '');
		assert.equal(mon.boosts.spe, 1);

		function hit(move, target = foe) {
			const attack = Object.assign(battle.dex.getActiveMove(move), { accuracy: true, willCrit: false });
			battle.actions.useMove(attack, mon, { target });
			battle.clearActiveMove();
		}
		for (const p of [mon, foe, ally]) p.hp = p.baseMaxhp = p.maxhp = 8000;
		hit('doublekick');
		for (let i = 0; i < 3; i++) mon.side.addSideCondition('spikes', foe);
		mon.side.addSideCondition('stealthrock', foe);
		foe.side.addSideCondition('spikes', mon);
		foe.addVolatile('protect');
		hit('doublekick');
		foe.removeVolatile('protect');
		hit('tackle');
		hit('doublekick', ally);
		assert.equal(mon.side.sideConditions.spikes.layers, 3);
		hit('blazekick');
		assert(battle.log.some(line => line.includes('|Blaze Rush|')));
		assert.equal(mon.side.sideConditions.spikes.layers, 2);
		hit('doublekick');
		assert.equal(mon.side.sideConditions.spikes.layers, 2);

		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		foe.addVolatile('substitute', foe);
		hit('doublekick');
		assert.equal(mon.side.sideConditions.spikes.layers, 1);
		assert(mon.side.sideConditions.stealthrock);
		assert.equal(foe.side.sideConditions.spikes.layers, 1);
	});

	it('gives Mismagius Void Hex earned trapping, Prankster and Cursed Body without Haunted Field', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Mismagius', ability: 'Void Hex', moves: ['splash'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }, { species: 'Ditto', ability: 'No Ability', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		const mon = battle.p1.active[0], foe = battle.p2.active[0];
		assert.equal(mon.species.abilities[0], 'Void Crossing');
		assert.equal(mon.species.abilities.H, 'Void Hex');
		assert(!mon.hasAbility('shadowtag'));
		assert(mon.hasAbility('cursedbody'));
		assert(mon.hasAbility('prankster'));
		assert.equal(battle.runEvent('ModifyPriority', mon, foe, battle.dex.getActiveMove('willowisp'), 0), 1);
		assert.equal(battle.runEvent('SourceModifyDamage', mon, foe, battle.dex.getActiveMove('tackle'), 100), 100);
		assert.doesNotThrow(() => battle.makeChoices('move splash', 'switch 2'));
		mon.faint();
		battle.faintMessages();
		assert.equal(battle.field.terrain, '');
	});

	it('stops standalone Shadow Tag and Cruel Tag from summoning Haunted Field', () => {
		for (const ability of ['Shadow Tag', 'Cruel Tag']) {
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[{ species: 'Mew', ability, moves: ['splash'] }],
				[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
			]);
			battle.makeChoices('team 1', 'team 1');
			battle.p1.active[0].faint();
			battle.faintMessages();
			assert.equal(battle.field.terrain, '', ability);
			battle.destroy();
			battle = null;
		}
	});

	it('keeps Victreebel’s approved Corrosion option', () => {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species: 'Victreebel', ability: 'Arena Trap', moves: ['splash'] }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]);
		assert.deepEqual(battle.dex.species.get('Victreebel').abilities, {
			0: 'Chlorophyll', 1: 'Corrosion', H: 'Baited Bloom',
		});
	});
});
