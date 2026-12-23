'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Lower usage draft support', () => {
	let battle;
	afterEach(() => battle?.destroy());

	it('makes the added attacks available under strict singles and doubles rules', () => {
		const additions = {
			bellossom: ['mysticalfire'], sudowoodo: ['spiritbreak'], mabosstiff: ['zenheadbutt'], rapidash: ['spiritbreak'],
			garbodor: ['heavyslam'], meowsticf: ['snarl'], typhlosion: ['thunderbolt'], hitmonchan: ['stompingtantrum'],
			seaking: ['irontail'], claydol: ['drainingkiss'], auroreon: ['icywind'], swalot: ['muddywater'],
			braviary: ['brickbreak'], furfroupharaoh: ['shadowclaw'], sawsbucksummer: ['temperflare'], zoroark: ['alluringvoice'],
			accelgor: ['shadowball', 'hex'], mightyena: ['phantomforce'], persian: ['dazzlinggleam', 'drainingkiss'],
			persianalola: ['psyshock'], musharna: ['earthpower'], parasect: ['shadowclaw'], noctowl: ['snarl'],
			heatmor: ['flashcannon'], zebstrika: ['blazekick'], gorebyss: ['dazzlinggleam'], samurott: ['aurasphere'],
			meganium: ['drainingkiss'], luvdisc: ['alluringvoice'], delcatty: ['hex'],
		};
		for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
			const validator = TeamValidator.get(format + '@@@Obtainable Abilities,Obtainable Moves');
			for (const [id, moves] of Object.entries(additions)) {
				const p = Dex.species.get(id);
				assert.equal(validator.validateTeam([
					{ species: p.name, ability: p.abilities[0], moves: [...moves] },
					{ species: 'Magikarp', ability: 'Swift Swim', moves: ['splash'] },
				]), null, id);
			}
		}
	});

	it('keeps form coverage scoped to the intended sets', () => {
		const v = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities,Obtainable Moves');
		const check = (id, move, ability = Dex.species.get(id).abilities[0]) =>
			v.validateTeam([{ species: Dex.species.get(id).name, ability, moves: [move] }]);
		assert.equal(check('espeon', 'icywind', 'Mind Freeze'), null);
		for (const id of ['eevee', 'espeon']) assert(check(id, 'icywind'));
		for (const id of ['furfrou', 'furfrouheart']) assert(check(id, 'shadowclaw'));
		for (const id of ['sawsbuck', 'sawsbuckwinter', 'sawsbuckautumn']) assert(check(id, 'temperflare'));
	});
	it('keeps the revised spreads, including the cosmetic Lumineon', () => {
		for (const [id, stats] of Object.entries({
			lumineon: [86, 69, 78, 84, 86, 91],
			maractus: [75, 86, 77, 106, 77, 60],
			perrserker: [70, 110, 100, 50, 70, 50],
			wugtrio: [45, 100, 50, 50, 70, 120],
			luvdisc: [78, 30, 55, 60, 65, 97],
			accelgor: [90, 70, 60, 105, 65, 145],
			ninjask: [70, 105, 70, 50, 65, 160],
			spidops: [90, 89, 92, 52, 86, 35],
			gumshoos: [88, 110, 70, 55, 70, 45],
			pachirisu: [80, 45, 80, 45, 90, 95],
			lumineonalt: [86, 69, 78, 84, 86, 91],
		})) assert.deepEqual(Object.values(Dex.species.get(id).baseStats), stats, id);
	});

	it('keeps both existing Spidops choices and permits the support sets in either format', () => {
		assert.deepEqual(Dex.species.get('spidops').abilities, {
			0: 'Insomnia', 1: 'Frisk', H: 'Stakeout', S: 'Endless Pursuit', E: 'Shadow Retainer',
		});
		for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
			const validator = new TeamValidator(format + '@@@Obtainable Abilities,Obtainable Moves');
			for (const [species, ability, move] of [
				['Spidops', 'Frisk', 'Sticky Web'], ['Luvdisc', 'Triage', 'Helping Hand'],
			]) assert.equal(validator.validateSet({ species, ability, moves: [move] }, {}), null);
		}
	});

	it('scouts both held items and lets Luvdisc assist its partner in doubles', () => {
		const foe = item => ({ species: 'Mew', ability: 'No Ability', item, moves: ['Splash'] });
		battle = common.createBattle({ formatid: 'gen9nofielddoublesbattle' }, [[
			{ species: 'Luvdisc', ability: 'Triage', moves: ['Helping Hand'] },
			{ species: 'Spidops', ability: 'Frisk', moves: ['U-turn'] },
		], [foe('Leftovers'), foe('Sitrus Berry')]]);
		battle.makeChoices('team 12', 'team 12');
		for (const item of ['Leftovers', 'Sitrus Berry']) {
			assert(battle.log.some(line => line.startsWith('|-item|p2') && line.includes(item) && line.includes('Frisk')));
		}
		battle.makeChoices('move helpinghand -2, move uturn 1', 'move splash, move splash');
		assert(battle.log.some(line => line.includes('|-singleturn|p1b: Spidops|Helping Hand')));
		assert(battle.p2.active[0].hp < battle.p2.active[0].maxhp);
	});
});
