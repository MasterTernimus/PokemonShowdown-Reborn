'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Twin Tails, Sticky Fingers, the Poli line and Magcargo', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function start(species, ability, moves, doubles = false, item = '', foeAbility = 'No Ability') {
		const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
		const target = { ...filler, ability: foeAbility, item: 'Leftovers', moves: ['splash', 'protect', 'tackle'] };
		const format = doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame';
		battle = common.createBattle({ formatid: format + '@@@!teampreview' }, [
			[{ species, ability, moves, item }, filler, filler], [target, filler, filler],
		]);
		for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 4000;
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	function hit(p, q, id) {
		const m = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false });
		battle.actions.runMove(m, p, p.getLocOf(q), { externalMove: true });
		return p.lastMoveUsed;
	}
	for (const doubles of [false, true]) {
		const mode = doubles ? 'doubles' : 'singles';
		it(mode + ' validates Aipom support and rejects the two removed Ambipom moves', () => {
			const format = doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame';
			const validate = (species, ability, moves) => TeamValidator.get(format + '@@@Obtainable Abilities, Obtainable Moves')
				.validateTeam([{ species, ability, moves }, { species: 'Mew', ability: Dex.species.get('mew').abilities[0], moves: ['psychic'] }]);
			assert.equal(validate('Aipom', 'Prankster', ['feint', 'superfang', 'partingshot', 'followme']), null);
			assert.equal(validate('Ambipom', 'Whiplash', ['doublehit', 'tripleaxel']), null);
			for (const m of ['beatup', 'cometpunch']) assert(validate('Ambipom', 'Whiplash', [m]));
		});
		it(mode + ' steals before pivoting and spends one Covet PP', () => {
			const [p, q] = start('Aipom', 'Sticky Fingers', ['covet'], doubles);
			assert(p.hasAbility('pickpocket'));
			assert.equal(p.getMoves()[0].move, 'Snatch and Dash');
			battle.makeChoices(doubles ? 'move 1 1, move 1' : 'move 1', doubles ? 'move 1, move 1' : 'move 1');
			assert.equal(p.item, 'leftovers');
			assert.equal(q.item, '');
			assert.equal(p.lastMoveUsed.basePower, 65);
			assert.equal(p.moveSlots[0].pp, p.moveSlots[0].maxpp - 1);
			assert.equal(battle.requestState, 'switch');
			battle.makeChoices('switch 3', '');
			assert(!p.isActive);
		});
		it(mode + ' heals only after item removal by Knock Off', () => {
			const [p, q] = start('Aipom', 'Sticky Fingers', ['knockoff'], doubles, 'Eviolite');
			p.hp = 1000;
			hit(p, q, 'knockoff');
			assert.equal(p.hp, 1500);
			hit(p, q, 'knockoff');
			assert.equal(p.hp, 1500);
		});
		it(mode + ' breaks screens and removes items only with the second hit', () => {
			const [p, q] = start('Ambipom', 'Whiplash', ['doublehit'], doubles);
			for (const condition of ['reflect', 'lightscreen', 'auroraveil']) q.side.addSideCondition(condition, q);
			const m = hit(p, q, 'doublehit');
			assert.equal(m.name, 'Sleight of Hand');
			assert.equal(m.hit, 2);
			assert.equal(m.basePower, 40);
			assert(!m.flags.contact);
			assert(!q.side.sideConditions.reflect && !q.side.sideConditions.lightscreen);
			assert(q.side.sideConditions.auroraveil);
			assert.equal(q.item, '');
			const log = battle.log.filter(line => /^(\|-damage\|p2a|\|-enditem\|p2a)/.test(line));
			assert.equal(log.filter(line => line.includes('-damage')).length, 4);
			assert.match(log.at(-1), /Sleight of Hand/);
		});
		it(mode + ' clears only positive Defense and has no Submission recoil', () => {
			const [p, q] = start('Poliwrath', 'Clinch', ['submission'], doubles);
			assert(p.hasAbility('innerfocus'));
			q.boosts.def = q.boosts.spd = 2;
			const m = hit(p, q, 'submission');
			assert.equal(m.name, 'Breaker Throw');
			assert.equal(m.basePower, 95);
			assert.equal(p.hp, p.maxhp);
			assert.equal(q.boosts.def, 0);
			assert.equal(q.boosts.spd, 2);
			q.boosts.def = -1;
			hit(p, q, 'submission');
			assert.equal(q.boosts.def, -1);
			p.hp = 100;
			hit(q, p, 'watergun');
			assert.equal(p.hp, 1100);
		});
		it(mode + ' keeps Frost Squall Ice and Hyper Voice Water', () => {
			const [p, q] = start('Politoed', 'Storm Song', ['icywind', 'hypervoice'], doubles);
			assert(!battle.field.weather);
			const m = hit(p, q, 'icywind');
			assert.equal(m.name, 'Frost Squall');
			assert.equal(m.basePower, 70);
			assert.equal(m.type, 'Ice');
			assert(!m.flags.sound && m.flags.wind);
			for (const target of battle.p2.active) assert.equal(target.boosts.spe, -1);
			assert.equal(hit(p, q, 'hypervoice').type, 'Water');
		});
		it(mode + ' spends Obsidian Shell on a single Ground hit', () => {
			const [p, q] = start('Magcargo', 'Obsidian Shell', ['splash'], doubles);
			const damage = id => battle.runEvent('Damage', p, q, Dex.getActiveMove(id), 100);
			assert.equal(damage('surf'), 100);
			assert.equal(damage('earthquake'), 50);
			assert.equal(damage('earthquake'), 100);
		});
	}
	it('keeps Eviolite when using Snatch and Dash and pivots without stealing', () => {
		const [p, q] = start('Aipom', 'Sticky Fingers', ['covet'], false, 'Eviolite');
		battle.makeChoices('move 1', 'move 1');
		assert.equal(p.item, 'eviolite');
		assert.equal(q.item, 'leftovers');
		assert.equal(battle.requestState, 'switch');
	});
	it('keeps Pickpocket active when an empty-handed Aipom takes contact', () => {
		const [p, q] = start('Aipom', 'Sticky Fingers', ['covet']);
		hit(q, p, 'tackle');
		assert.equal(p.item, 'leftovers');
	});
	it('does not take items or pivot through Protect', () => {
		const [p, q] = start('Aipom', 'Sticky Fingers', ['covet']);
		battle.makeChoices('move 1', 'move 2');
		assert.equal(q.item, 'leftovers');
		assert.equal(battle.requestState, 'move');
		assert(p.isActive);
	});
	it('Twin Tails raises only the floor, even with Loaded Dice', () => {
		const [p, q] = start('Ambipom', 'Technician', ['tailslap', 'doublehit', 'tripleaxel']);
		const sample = battle.sample.bind(battle);
		for (const count of [2, 3, 4, 5]) {
			battle.sample = list => list.length === 20 && list[0] === 2 ? count : sample(list);
			q.hp = q.maxhp;
			assert.equal(hit(p, q, 'tailslap').hit, Math.max(3, count));
		}
		p.setItem('Loaded Dice');
		for (let i = 0; i < 8; i++) {
			q.hp = q.maxhp;
			assert.equal(hit(p, q, 'tailslap').hit, 5);
		}
		assert.equal(hit(p, q, 'doublehit').hit, 2);
		assert.equal(hit(p, q, 'tripleaxel').hit, 3);
	});
	it('Evaporate removes ordinary rain and Dry Skin still absorbs Water', () => {
		const [p, q] = start('Magcargo', 'Dry Skin', ['splash'], false, '', 'Drizzle');
		assert.equal(battle.field.weather, '');
		p.hp = 500;
		hit(q, p, 'watergun');
		assert.equal(p.hp, 1500);
		const damage = () => battle.runEvent('Damage', p, q, Dex.getActiveMove('psychic'), 100);
		assert.equal(damage(), 75);
		assert.equal(damage(), 100);
	});
});
