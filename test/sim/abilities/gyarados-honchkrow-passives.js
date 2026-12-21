'use strict';
const assert = require('assert').strict,
	common = require('../../common');
const { Dex } = require('../../../dist/sim');
let battle;
function setup(species = 'Gyarados', ability = 'Moxie', item = '') {
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[{ species, ability, item, moves: ['waterfall', 'tackle', 'outrage', 'splash'] }],
		[
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
		],
	]);
	if (battle.requestState === 'teampreview') battle.makeChoices('team 1', 'team 12');
	const p = battle.p1.active[0],
		q = battle.p2.active[0];
	for (const x of [p, q]) x.hp = x.maxhp = x.baseMaxhp = 2000;
	return [p, q];
}
function use(p, q, id = 'waterfall') {
	const m = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false });
	battle.actions.useMove(m, p, { target: q });
	return battle.activeMove;
}
describe('Gyarados and Honchkrow approved passive swaps', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('changes only the requested selectable slot and passives', () => {
		assert.deepEqual(Dex.species.get('gyarados').abilities, {
			0: 'Unbridled Wrath',
			1: 'Intimidate',
			H: 'Moxie',
		});
		assert.deepEqual(Dex.species.get('gyarados').passives, ['stormcall']);
		assert.deepEqual(Dex.species.get('honchkrow').abilities, {
			0: 'Super Luck',
			1: 'Void Command',
			H: 'Insomnia',
			S: 'Final Cut',
			E: 'Witchbeast Tamer',
			F: 'Colourless King',
		});
		assert.deepEqual(Dex.species.get('honchkrow').passives, ['moxie']);
		assert.deepEqual(Dex.species.get('gyaradosmega').abilities, { 0: 'Unleashed Ego' });
		assert.deepEqual(Dex.species.get('gyaradosmega').passives, ['shipwreck']);
		assert.deepEqual(Dex.species.get('gyaradosaevian').abilities, {
			0: 'Multiscale',
			1: 'Competitive',
			H: 'Intimidate',
		});
		assert.deepEqual(Dex.species.get('gyaradosaevian').passives, ['ashenwake']);
		assert.deepEqual(Dex.species.get('gyaradosaevianmega').abilities, { 0: 'Helios' });
		assert.deepEqual(Dex.species.get('gyaradosaevianmega').passives, ['afterglow']);
		assert.deepEqual(Dex.species.get('murkrow').passives, ['infiltrator']);
	});
	for (const ability of ['Moxie', 'Tempest Fury', 'Intimidate'])
		it('only selected Intimidate lowers Attack once: ' + ability, () => {
			const [p, q] = setup('Gyarados', ability);
			assert.equal(q.boosts.atk, ability === 'Intimidate' ? -1 : 0);
			assert.deepEqual(p.getPassives(), ['stormcall']);
		});
	for (const ability of ['Sheer Force', 'Unbridled Wrath'])
		for (const suppression of ['', 'gastroacid', 'gas'])
			it('selected Sheer Force boost: ' + ability + '/' + suppression, () => {
				const [p, q] = setup('Gyarados', ability, 'Life Orb');
				if (suppression === 'gastroacid') p.addVolatile('gastroacid', q);
				if (suppression === 'gas') q.setAbility('Neutralizing Gas');
				const hp = p.hp,
					m = use(p, q);
				assert.equal(!!m.hasSheerForce, !suppression);
				assert.equal(battle.runEvent('BasePower', p, q, m, 100), suppression ? 100 : 130);
				if (!suppression) assert.equal(p.hp, hp, 'Sheer Force prevents Life Orb recoil');
			});
	for (const suppression of ['', 'gastroacid', 'gas'])
		it('selected Inner Focus respects suppression: ' + suppression, () => {
			const [p, q] = setup('Gyarados', 'Unbridled Wrath');
			if (suppression === 'gastroacid') p.addVolatile('gastroacid', q);
			if (suppression === 'gas') q.setAbility('Neutralizing Gas');
			assert.equal(!!p.addVolatile('flinch', q), !!suppression);
			battle.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
			assert.equal(p.boosts.atk, suppression ? -1 : 0);
		});
	it('Wrath does not boost attacks without secondary effects', () => {
		const [p, q] = setup('Gyarados', 'Unbridled Wrath');
		const m = use(p, q, 'tackle');
		assert(!m.hasSheerForce);
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 100);
	});
	it('Wrath keeps the existing Outrage lock', () => {
		const [p, q] = setup('Gyarados', 'Unbridled Wrath');
		use(p, q, 'outrage');
		assert(p.volatiles.lockedmove);
	});
	it('Mega evolution switches to the Mega Shipwreck passive', () => {
		const [p] = setup('Gyarados', 'Intimidate', 'Gyaradosite');
		assert(battle.actions.runMegaEvo(p));
		assert.equal(p.species.id, 'gyaradosmega');
		assert.deepEqual(p.getPassives(), ['shipwreck']);
		assert.equal(p.ability, 'unleashedego');
	});
	for (const ability of ['Pressure', 'Stakeout'])
		for (const suppressed of [false, true])
			for (const turns of [0, 1])
				it('Honchkrow has no passive Stakeout: ' + ability + '/' + suppressed + '/' + turns, () => {
					const [p, q] = setup('Honchkrow', ability);
					if (suppressed) p.addVolatile('gastroacid', q);
					q.activeTurns = turns;
					for (const event of ['ModifyAtk', 'ModifySpA'])
						assert.equal(
							battle.runEvent(event, p, q, Dex.getActiveMove('tackle'), 100),
							!turns && ability === 'Stakeout' && !suppressed ? 200 : 100
						);
				});
	it('Honchkrow has no extra switch-in damage from its passive', () => {
		const [p, q] = setup('Honchkrow', 'Pressure');
		battle.randomizer = n => n;
		const next = battle.p2.pokemon[1];
		next.hp = next.maxhp = next.baseMaxhp = 2000;
		next.storedStats.def = q.storedStats.def;
		const hp = next.hp;
		battle.makeChoices('move tackle', 'switch 2');
		const boosted = hp - next.hp;
		const before = next.hp;
		battle.makeChoices('move tackle', 'move splash');
		assert(Math.abs(boosted - (before - next.hp)) <= 3);
	});
	it('Honchkrow no longer blocks the opposing berry', () => {
		const [p, q] = setup('Honchkrow', 'Pressure');
		q.setItem('Sitrus Berry');
		q.hp = 500;
		assert(q.eatItem());
		assert(q.hp > 500);
		assert(!p.hasAbilityOrPassive('unnerve'));
	});
	it('copied Unbridled Wrath on a nonrecipient still works as an active ability', () => {
		const [p, q] = setup('Mew', 'Unbridled Wrath');
		const m = use(p, q);
		assert.deepEqual(p.getPassives(), ['synchronize']);
		assert(m.hasSheerForce);
		assert.equal(battle.runEvent('BasePower', p, q, m, 100), 130);
		p.addVolatile('gastroacid', q);
		const suppressed = use(p, q);
		assert(!suppressed.hasSheerForce);
	});
});

describe('Approved local Kingdra balance and scope', () => {
	it('keeps 105 offenses with Damp selected and Swift Swim passive', () => {
		const s = Dex.species.get('kingdra');
		assert.deepEqual(s.baseStats, { hp: 85, atk: 105, def: 90, spa: 105, spd: 90, spe: 95 });
		assert.equal(
			Object.values(s.baseStats).reduce((a, b) => a + b),
			570
		);
		assert.deepEqual(s.abilities, { 0: 'Damp', 1: 'Abyss Sniper', H: 'Storm Drain' });
		assert.deepEqual(s.passives, ['swiftswim']);
		assert.deepEqual(s.types, ['Water', 'Dragon']);
	});
	it('changes exactly the approved species including recorded subsequent roster revisions', () => {
		const before = require('../../../artifacts/gyarados-honchkrow/before.json');
		const changed = before
			.filter(old => {
				const s = Dex.species.get(old.id);
				return (
					JSON.stringify(old) !==
					JSON.stringify({
						id: s.id,
						abilities: s.abilities,
						passives: s.passives,
						types: s.types,
						stats: s.baseStats,
					})
				);
			})
			.map(s => s.id)
			.sort();
		const expected = before
			.filter(old => {
				const reviewed = require('./passive-approval-overlays').snapshot(old);
				const laterStats = {
					lanturn: [125, 58, 75, 100, 90, 67],
					torterramegax: [95, 129, 130, 90, 105, 86],
					torterramegay: [95, 105, 130, 144, 105, 56],
					garchompbattlebond: [108, 155, 100, 125, 110, 112],
					empoleonmega: [84, 86, 118, 156, 121, 70],
				};
				if (laterStats[old.id])
					reviewed.stats = Object.fromEntries(
						['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map((k, i) => [k, laterStats[old.id][i]])
					);
				if (old.id === 'empoleonmega') reviewed.id = 'empoleonmegay';
				const current = Dex.species.get(old.id);
				if (laterStats[old.id])
					assert.deepEqual(
						{ id: current.id, stats: current.baseStats },
						{ id: reviewed.id, stats: reviewed.stats }
					);
				return JSON.stringify(old) !== JSON.stringify(reviewed);
			})
			.map(s => s.id)
			.sort();
		assert.deepEqual(changed, expected);
	});
});
