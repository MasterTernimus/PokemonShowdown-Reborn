'use strict';
const assert = require('assert').strict;
const { Dex, Teams, TeamValidator } = require('../../../dist/sim');
const removed = ['Charge Beam', 'Double Shock', 'Electro Ball', 'Rising Voltage', 'Thunder Fang'];
const added = ['Zap Cannon', 'Shock Wave', 'Thunder'];
const strict = 'gen9doublesrockyfield@@@Obtainable Moves';
const partner = '\n\nPikachu\nAbility: Static\n- Protect';
describe('Revival support and Typhlosion coverage boundaries', () => {
	for (const species of ['Meowstic', 'Meowstic-F']) {
		it(species + ' cannot select Revival Blessing', () => {
			const ability = Dex.species.get(species).abilities[0];
			const errors = TeamValidator.get(strict).validateTeam(Teams.import(species + '\nAbility: ' + ability + '\n- Revival Blessing' + partner));
			assert(errors?.some(e => e.includes('Revival Blessing')));
		});
	}
	for (const species of ['Typhlosion', 'Typhlosion-Hisui']) {
		const johto = species === 'Typhlosion';
		for (const move of (johto ? [...added, 'Thunderbolt'] : added)) it(species + ' can legally select ' + move, () => {
			const ability = Dex.species.get(species).abilities[0];
			assert.equal(TeamValidator.get(strict).validateTeam(Teams.import(species + '\nAbility: ' + ability + '\n- ' + move + partner)), null);
		});
		for (const move of (johto ? removed : [...removed, 'Thunderbolt'])) it(species + ' rejects the added ' + move, () => {
			const errors = TeamValidator.get(strict).validateTeam(Teams.import(species + '\nAbility: Blazing Mane\n- ' + move + partner));
			assert(errors?.some(e => e.includes(move)), JSON.stringify(errors));
		});
	}
	for (const id of ['typhlosion', 'typhlosionalt', 'typhlosionhisui', 'typhlosionmega']) {
		it(id + ' inherits only the approved Electric coverage', () => {
			const entries = Dex.species.getFullLearnset(id);
			assert.equal(entries.some(e => e.learnset.thunderbolt), id !== 'typhlosionhisui');
			for (const move of removed) assert(!entries.some(e => e.learnset[Dex.toID(move)]), id + ': ' + move);
			for (const move of ['thunderpunch', 'wildcharge']) assert(entries.some(e => e.learnset[move]), id + ': ' + move);
			for (const move of added) assert(entries.some(e => e.learnset[Dex.toID(move)]), id + ': ' + move);
		});
	}
	it('keeps pre-evolutions and Aevian Roserade outside the new grant', () => {
		for (const id of ['roselia', 'budew', 'espurr', 'roserade', 'roserademega', 'roseradeaevian']) assert(!Dex.species.getFullLearnset(id).some(e => e.learnset.revivalblessing), id);
		for (const id of ['cyndaquil', 'quilava']) assert(Dex.species.getFullLearnset(id).some(e => e.learnset.wildcharge), id);
	});
	it('prevents the matching Megas inheriting Revival Blessing', () => {
		for (const id of ['meowsticmmega', 'meowsticfmega']) assert(!Dex.species.getFullLearnset(id).some(e => e.learnset.revivalblessing), id);
	});
	it('preserves permissive format rules rather than introducing move bans', () => assert(!Dex.formats.getRuleTable(Dex.formats.get('gen9doublesrockyfield')).has('obtainablemoves')));
});
