'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex } = require('../../../dist/sim');
const { abilityIncludesComponent } = require('../../../dist/data/ability-components');

describe('Special Event promotions', () => {
	let battle;
	afterEach(() => battle?.destroy());
	for (const [name, slot, removed, ability] of [
		['raichu', '0', 'Quick Feet', 'Thunder God'],
		['sandslash', 'H', 'Own Tempo', 'Broken Sanctuary'],
		['sandslashalt', 'H', 'Own Tempo', 'Broken Sanctuary'],
		['sandslashalola', 'H', 'Ice Body', 'Frozen Devotion'],
		['starmie', 'H', 'Victory Star', 'Sky Fold'],
		['tauros', '1', 'Rousing Feast', 'Hot Streak'],
		['taurospaldeacombat', '1', 'Rousing Feast', 'Hot Streak'],
		['taurospaldeablaze', '1', 'Rousing Feast', 'Hot Streak'],
		['taurospaldeaaqua', '1', 'Rousing Feast', 'Hot Streak'],
		['slowkinggalar', 'E', 'Sticky Hold', "Witch's Counsel"],
		['scizor', 'H', 'Decoy Pincers', 'Pincer Crush'],
		['houndoom', 'S', 'Unnerve', 'World in Ashes'],
		['houndoomvoid', 'S', 'Unnerve', 'World in Ashes'],
		['mightyena', 'E', 'Cornered Instinct', 'Colourless King'],
		['mightyenagrim', 'E', 'Cornered Instinct', 'Colourless King'],
		['mightyenadeso', 'E', 'Cornered Instinct', 'Colourless King'],
		['exploud', '0', 'Conductivity', 'Maximum Output'],
		['delcatty', 'E', 'Wonder Skin', 'Perfect Idol'],
		['grumpig', 'S', 'Thick Fat', 'Empty Library'],
		['kecleon', '1', 'Pickpocket', 'Adaptive Cycle'],
		['banette', 'H', 'Cursed Doll', 'Bloodstained Smile'],
		['drifblim', 'H', 'Aftermath', 'Sky Fold'],
		['zebstrika', '0', 'Thunder God', 'Solar Power'],
		['throh', '1', 'Inner Focus', 'Turnabout'],
		['zoroarkhisui', 'S', 'Opportunist', 'Patchwork Heart'],
		['gothorita', 'H', 'Frisk', 'Magic Guard'],
		['escavalier', 'H', 'Lanceguard', 'Ruined Sky'],
		['stunfiskgalar', 'H', '', 'Adaptive Cycle'],
		['delphox', 'S', 'Void Guile', 'Predestined End'],
		['meowsticf', 'S', 'Symbiosis', 'Empty Library'],
		['doublade', '1', 'Sharpness', 'Spirit Knight'],
		['clawitzer', 'H', 'Quick Draw', 'Maximum Output'],
		['heliolisk', '1', 'Solar Stride', 'Radiant Malice'],
		['zygarde', '1', '', 'Power Construct'],
		['zygarde10', '1', '', 'Power Construct'],
		['crabominable', '0', 'Icebreaker', 'Hot Streak'],
		['mimikyu', 'S', 'Cursed Body', 'Patchwork Heart'],
		['mimikyubusted', 'S', 'Cursed Body', 'Patchwork Heart'],
		['guzzlord', '0', 'Gluttony', 'Memory Feast'],
		['zeraora', '1', 'Hyper Cutter', 'Radiant Malice'],
		['orbeetle', 'H', 'Telepathy', 'Sky Fold'],
		['drednaw', '0', 'Hyper Cutter', 'Emergency Shell'],
		['toxtricity', '1', 'Plus', 'Thunder God'],
		['sirfetchd', '1', '', 'Ruined Sky'],
		['zamazenta', '1', '', 'Hold the Line'],
		['sneasler', '1', 'Bloodstained Smile', 'Poison Touch'],
	]) {
		it(name + ' offers ' + ability + ' once in ' + slot, () => {
			const { abilities } = Dex.species.get(name);
			assert.equal(abilities[slot], ability);
			const approved = require('./current-roster-approved.json').exactSlots[name];
			assert.equal(abilities.S, approved?.S ?? (name === 'doublade' ? 'Azure Flash' : name === 'escavalier' ? 'Hollow Hero' : undefined));
			const choices = Object.values(abilities);
			assert(!choices.includes(removed));
			assert.equal(choices.filter(a => a === ability).length, 1);
		});
	}
	for (const species of ['Delcatty', 'Swanna']) {
		it(species + ' keeps Dazzling and gains Wonder Skin including Rainbow', () => {
			battle = common.createBattle({}, [
				[{ species, ability: 'Perfect Idol', moves: ['splash'] }],
				[{ species: 'Mew', ability: 'No Ability', moves: ['quickattack', 'toxic'] }],
			]);
			const [target] = battle.p1.active;
			const [source] = battle.p2.active;
			assert(abilityIncludesComponent('perfectidol', 'wonderskin'));
			const accuracy = id => battle.runEvent('ModifyAccuracy', target, source, Dex.getActiveMove(id), 90);
			assert.equal(accuracy('toxic'), 50);
			assert.equal(accuracy('tackle'), 90);
			const hp = target.hp;
			battle.makeChoices('move splash', 'move quickattack');
			assert.equal(target.hp, hp);
			battle.field.setTerrain('rainbowterrain', source);
			assert.equal(accuracy('toxic'), 0);
			target.addVolatile('gastroacid');
			assert.equal(accuracy('toxic'), 90);
		});
	}
	for (const [species, ability] of [
		['Houndoom', 'Agony Flame'], ['Houndoom-Void', 'Agony Flame'],
		['Houndoom-Mega', 'Hellfire Eclipse'], ['Houndoom-Void-Mega', 'Hellfire Eclipse'],
	]) {
		it(species + ' prevents Berry use until suppressed', () => {
			battle = common.createBattle({}, [
				[{ species, ability, moves: ['splash'] }],
				[{ species: 'Mew', ability: 'No Ability', moves: ['splash'], item: 'Sitrus Berry' }],
			]);
			const [user] = battle.p1.active;
			const [foe] = battle.p2.active;
			assert(abilityIncludesComponent(user.ability, 'unnerve'));
			foe.hp = Math.floor(foe.maxhp / 3);
			battle.makeChoices('move splash', 'move splash');
			assert.equal(foe.item, 'sitrusberry');
			user.addVolatile('gastroacid');
			battle.makeChoices('move splash', 'move splash');
			assert.equal(foe.item, '');
		});
	}
});
