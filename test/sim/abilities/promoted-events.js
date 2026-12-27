'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
const { abilityIncludesComponent } = require('../../../dist/data/ability-components');

describe('Special Event promotions', () => {
	let battle;
	afterEach(() => battle?.destroy());
	for (const [name, slot, removed, ability] of [
		['ninetalesalola', '1', 'Clear Body', 'Frozen Devotion'],
		['persian', '0', 'Unnerve', 'Merchant of Death'],
		['alakazam', '0', 'Synchronize', 'Limitless'],
		['xatu', '0', 'Synchronize', 'Predestined End'],
		['espeon', '1', 'Synchronize', 'Empty Library'],
		['slowkinggalar', '0', 'Oblivious', 'Cursed Collection'],
		['mightyena', 'H', 'Quick Feet', 'Colourless King'],
		['delcatty', 'H', 'Normalize', 'False Memories'],
		['zangoose', '0', 'Quick Feet', 'Azure Flash'],
		['bronzong', '1', 'Heavy Metal', 'Limitless'],
		['spiritomb', '1', 'Unnerve', 'Cursed Collection'],
		['drapion', '1', 'Unnerve', 'Crimson Scorpion'],
		['weavile', 'H', 'Pickpocket', 'Witchbeast Tamer'],
		['beheeyem', '0', 'Synchronize', 'Predestined End'],
		['chandelure', '1', 'Flame Body', 'World in Ashes'],
		['greninja', 'H', 'Swift Swim', 'Shadow Retainer'],
		['gourgeist', 'H', 'Flare Boost', 'World in Ashes'],
		['spidops', '1', 'Frisk', 'Shadow Retainer'],
		['alakazamalt', '0', 'Synchronize', 'Limitless'],
		['mightyenagrim', 'H', 'Quick Feet', 'Colourless King'],
		['mightyenadeso', 'H', 'Quick Feet', 'Colourless King'],
		['gourgeistsmall', 'H', 'Flare Boost', 'World in Ashes'],
		['gourgeistlarge', 'H', 'Flare Boost', 'World in Ashes'],
		['gourgeistsuper', 'H', 'Flare Boost', 'World in Ashes'],
		['furret', 'H', 'Frisk', 'Loyal Attendant'],
		['ursaring', '1', 'Unnerve', 'Broken Sanctuary'],
		['grumpig', 'H', 'Gluttony', 'Empty Library'],
		['claydol', 'H', 'Clear Body', 'Limitless'],
		['trevenant', '1', 'Frisk', 'Cursed Collection'],
		['palossand', '1', 'Sand Force', 'Cursed Collection'],
		['greedent', 'H', 'Pickup', 'Merchant of Death'],
		['mudsdale', '1', 'Own Tempo', 'Mold Breaker'],
		['lokix', '1', 'Unnerve', 'Shadow Retainer'],
		['mimikyu', '0', 'Unnerve', 'Patchwork Heart'],
		['linoone', '0', 'Pickup', 'Merchant of Death'],
		['shiftry', '1', 'Pickpocket', 'Merchant of Death'],
		['gothitelle', 'H', 'Frisk', 'Predestined End'],
		['skuntank', 'H', 'Unnerve', 'Loyal Attendant'],
		['delibird', 'H', 'Hustle', 'Merchant of Death'],
		['veluza', '1', 'Swift Swim', 'Unburden'],
		['mimikyubusted', '0', 'Unnerve', 'Patchwork Heart'],
		['raichu', '0', 'Quick Feet', 'Thunder God'],
		['sandslash', 'H', 'Own Tempo', 'Broken Sanctuary'],
		['sandslashalt', 'H', 'Own Tempo', 'Broken Sanctuary'],
		['sandslashalola', 'H', 'Ice Body', 'Frozen Devotion'],
		['starmie', 'H', 'Victory Star', 'Sky Fold'],
		['tauros', '1', 'Rousing Feast', 'Hot Streak'],
		['taurospaldeacombat', '1', 'Rousing Feast', 'Hot Streak'],
		['taurospaldeablaze', '1', 'Rousing Feast', 'Hot Streak'],
		['taurospaldeaaqua', '1', 'Rousing Feast', 'Hot Streak'],
		['slowkinggalar', 'S', 'Sticky Hold', "Witch's Counsel"],
		['scizor', 'H', 'Decoy Pincers', 'Pincer Crush'],
		['houndoom', 'S', 'Unnerve', 'World in Ashes'],
		['houndoomvoid', 'S', 'Unnerve', 'World in Ashes'],
		['mightyena', 'H', 'Cornered Instinct', 'Colourless King'],
		['mightyenagrim', 'H', 'Cornered Instinct', 'Colourless King'],
		['mightyenadeso', 'H', 'Cornered Instinct', 'Colourless King'],
		['exploud', '0', 'Conductivity', 'Maximum Output'],
		['delcatty', 'S', 'Wonder Skin', 'Perfect Idol'],
		['grumpig', 'H', 'Thick Fat', 'Empty Library'],
		['kecleon', '1', 'Pickpocket', 'Adaptive Cycle'],
		['banette', 'H', 'Cursed Doll', 'Bloodstained Smile'],
		['drifblim', 'H', 'Aftermath', 'Sky Fold'],
		['zebstrika', '0', 'Thunder God', 'Solar Power'],
		['throh', '1', 'Inner Focus', 'Turnabout'],
		['zoroarkhisui', 'S', 'Opportunist', 'Patchwork Heart'],
		['gothorita', 'H', 'Frisk', 'Magic Guard'],
		['escavalier', 'H', 'Ruined Sky', 'Lanceguard'],
		['escavalier', '0', 'Dual Wield', 'Tough Claws'],
		['stunfiskgalar', 'H', '', 'Adaptive Cycle'],
		['delphox', 'S', 'Void Guile', 'Predestined End'],
		['meowsticf', 'S', 'Symbiosis', 'Empty Library'],
		['doublade', '1', 'Sharpness', 'Spirit Knight'],
		['clawitzer', 'H', 'Quick Draw', 'Maximum Output'],
		['heliolisk', '1', 'Solar Stride', 'Radiant Malice'],
		['zygarde', '1', '', 'Power Construct'],
		['zygarde10', '1', '', 'Power Construct'],
		['crabominable', '0', 'Icebreaker', 'Hot Streak'],
		['mimikyu', '0', 'Cursed Body', 'Patchwork Heart'],
		['mimikyubusted', '0', 'Cursed Body', 'Patchwork Heart'],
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
			if (approved) assert.deepEqual(abilities, approved);
			const choices = Object.values(abilities);
			assert(!choices.includes(removed));
			assert.equal(choices.filter(a => a === ability).length, 1);
			for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
				const validator = TeamValidator.get(format + '@@@Obtainable Abilities');
				const errors = validator.validateTeam([
					{ species: name, ability, moves: ['tackle'] },
					{ species: 'Mew', ability: Dex.species.get('mew').abilities[0], moves: ['psychic'] },
				]);
				assert.deepEqual(errors, name === 'mightyenagrim' ? ['Mightyena-Grim is disabled.'] : null);
			}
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
