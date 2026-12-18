'use strict';
const assert = require('assert').strict,
	common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
let battle;
function setup(species, ability, foeAbility = 'No Ability', doubles = false) {
	const mon = (s, a) => ({ species: s, ability: a, moves: ['tackle', 'slash', 'surf', 'rockslide'] });
	battle = common.createBattle(
		doubles ? { gameType: 'doubles' } : { formatid: 'gen9nofieldsinglesgame' },
		[
			[mon(species, ability), ...(doubles ? [mon('Mew', 'No Ability')] : [])],
			[mon('Mew', foeAbility), mon('Mew', 'No Ability')],
		]
	);
	if (battle.requestState === 'teampreview')
		battle.makeChoices(doubles ? 'team 12' : 'team 1', 'team 12');
	for (const s of battle.sides) for (const p of s.active) p.hp = p.maxhp = p.baseMaxhp = 5000;
	battle.randomizer = n => n;
	return [battle.p1.active[0], battle.p2.active[0]];
}
function move(p, q, id = 'tackle', props = {}) {
	const m = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, props);
	battle.actions.runMove(m, p, p.getLocOf(q));
	return battle.activeMove;
}

describe('Approved Fire Emblem signatures', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('has exactly the approved slots with recorded later revisions and unchanged types and stats', () => {
		const slots = {
			tinkaton: { 1: 'Apocalyptic Flame' },
			gallade: { S: 'Ruptured Heaven' },
			skarmory: { H: 'Burning Quake' },
			corviknight: { 1: 'Skywarden', H: 'Steelwing Escort', S: 'Burning Quake' },
			dusknoir: { H: 'Iron Fist' },
			overqwil: { 1: 'Swift Venom' },

		};
		for (let old of require('../../../artifacts/fire-emblem/before.json')) {
			old = require('./passive-approval-overlays').snapshot(old);
			const s = Dex.species.get(old.id);
			assert.deepEqual(s.abilities, require('./passive-approval-overlays').abilities(old.id, { ...old.abilities, ...slots[old.id] }), old.id);
			assert.deepEqual(
				s.passives,
				{
					golisopod: ['innerfocus'],
					overqwil: ['aftermath'],
					beartic: ['thickfat'],
					corviknight: ['mirrorarmor'],
					dragonitemega: ['multiscale'],
				}[old.id] || old.passives,
				old.id
			);
			assert.deepEqual(s.baseStats, require('./passive-approval-overlays').stats(old.id, old.stats), old.id);
			assert.deepEqual(s.types, require('./passive-approval-overlays').types(old.id, old.types), old.id);
		}
	});
	for (const [species, ability] of [
		['Tinkaton', 'Apocalyptic Flame'],
		['Gallade', 'Ruptured Heaven'],
		['Skarmory', 'Burning Quake'],
		['Corviknight', 'Burning Quake'],
		['Talonflame', 'Scorch Sweep'],
	])
		it(species + ' legal signature and retained passive under suppression', () => {
			const v = new TeamValidator('gen9nofieldsinglesgame@@@Obtainable Abilities');
			assert.equal(
				v.validateSet({
					species,
					ability,
					moves: ['protect'],
					nature: 'Hardy',
					evs: { hp: 4, atk: 252, spe: 252 },
				}),
				null
			);
			const [p, q] = setup(species, ability);
			p.addVolatile('gastroacid', q);
			assert.deepEqual(p.getPassives(), Dex.species.get(species).passives);
		});
	it('Absol learns adaptive STAB Razor Wind with any ability and Disaster Call saves Power Herb', () => {
		const [p, q] = setup('Absol', 'Disaster Call');
		assert.deepEqual(p.species.baseStats, { hp: 65, atk: 105, def: 65, spa: 100, spd: 65, spe: 100 });
		p.setItem('powerherb');
		battle.actions.useMove('razorwind', p, { target: q });
		assert.equal(p.item, 'powerherb');
		assert.equal(p.lastMoveUsed.category, 'Physical');
		assert(p.lastMoveUsed.forceSTAB && p.side.sideConditions.tailwind);
		p.setAbility('Pressure');
		p.boosts.spa = 1;
		battle.actions.useMove('razorwind', p, { target: q });
		assert.equal(p.lastMoveUsed.category, 'Special');
		assert(p.lastMoveUsed.forceSTAB);
		battle.actions.useMove('razorwind', q, { target: p });
		assert(!q.lastMoveUsed.forceSTAB);
	});
	it('Disaster Call targets the lower defense with physical bites and slices', () => {
		const [p, q] = setup('Absol', 'Disaster Call');
		const hit = (id, extra = {}) => {
			const before = q.hp;
			battle.actions.useMove(
				Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra),
				p,
				{ target: q }
			);
			return before - q.hp;
		};
		for (const id of ['bite', 'nightslash']) {
			q.boosts.def = 0;
			q.boosts.spd = 4;
			const first = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false });
			battle.runEvent('ModifyMove', p, q, first, first);
			assert.equal(first.overrideDefensiveStat, 'def');
			q.boosts.def = 4;
			q.boosts.spd = 0;
			const second = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false });
			battle.runEvent('ModifyMove', p, q, second, second);
			assert.equal(second.overrideDefensiveStat, 'spd');
		}
		q.setType(['Dragon', 'Flying']);
		const mod = id => battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove(id), 100);
		assert.equal(mod('nightslash'), 100);
		assert.equal(mod('bite'), 100);
		assert.equal(mod('tackle'), 100);
		assert.equal(mod('airslash'), 100);
		hit('bite');
		hit('nightslash');
		assert.equal(battle.log.filter(line => line.includes('Crest of the Beast')).length, 0);
		p.addVolatile('gastroacid', q);
		assert.equal(mod('bite'), 100);
		assert.equal(Dex.species.get('absol').abilities[1], 'Disaster Call');
		assert.deepEqual(Dex.species.get('absol').passives, ['omensight']);
	});
	it('keeps ordinary Dragon matchups for Disaster Call, Burning Quake and Apocalyptic Flame', () => {
		for (const [species, ability, id] of [
			['Absol', 'Disaster Call', 'bite'],
			['Skarmory', 'Burning Quake', 'rockslide'],
			['Tinkaton', 'Apocalyptic Flame', 'ironhead'],
		]) {
			const [p, q] = setup(species, ability);
			q.setType('Dragon');
			const mark = battle.log.length;
			battle.actions.useMove(id, p, { target: q });
			assert(!battle.log.slice(mark).some(line => line.includes('-supereffective')), ability);
			if (ability === 'Disaster Call') {
				q.setType(['Dragon', 'Fairy']);
				const dualTypeMark = battle.log.length;
				battle.actions.useMove(id, p, { target: q });
				assert(battle.log.slice(dualTypeMark).some(line => line.includes('-resisted')), 'Dragon/Fairy target');
			}
			battle.destroy();
			battle = null;
		}
	});
	it('Burning Quake applies no damage bonus to physical attacks against Dragon targets', () => {
		const [p, q] = setup('Skarmory', 'Burning Quake');
		const mod = id => battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove(id), 100);
		q.setType(['Flying', 'Dragon']);
		assert.equal(mod('rockslide'), 100);
		assert.equal(mod('airslash'), 100);
		q.setType('Flying');
		assert.equal(mod('rockslide'), 100);
		q.setType('Dragon');
		p.addVolatile('gastroacid', q);
		assert.equal(mod('rockslide'), 100);
	});
	for (const id of ['fakeout', 'flamethrower', 'gigatonhammer']) {
		it('Apocalyptic Flame: ' + id + ' marks the foe for its next damaging move', () => {
			const [p, q] = setup('Tinkaton', 'Apocalyptic Flame');
			battle.actions.useMove(id, p, { target: q });
			assert(q.volatiles.apocalypticflame, battle.log.join('\n'));
			battle.actions.useMove('splash', q);
			assert(q.volatiles.apocalypticflame);
			const damage = () => {
				const hp = p.hp;
				battle.actions.useMove('seismictoss', q, { target: p });
				return hp - p.hp;
			};
			assert.equal(damage(), 70);
			assert(!q.volatiles.apocalypticflame);
			assert.equal(damage(), 100);
			assert.equal(q.boosts.atk, id === 'gigatonhammer' ? -1 : 0);
		});
	}
	for (const id of ['tackle', 'watergun', 'doublekick', 'swift']) {
		it('Flame Mark reduces every hit and target of ' + id + ' for one use', () => {
			const [p, q] = setup('Tinkaton', 'Apocalyptic Flame', 'No Ability', true);
			const targets = id === 'swift' ? battle.p1.active : [p];
			const attack = () => {
				const hp = targets.map(target => target.hp);
				battle.actions.useMove(Object.assign(Dex.getActiveMove(id), { willCrit: false }), q, { target: p });
				return targets.map((target, index) => hp[index] - target.hp);
			};
			const normal = attack();
			battle.actions.useMove('tackle', p, { target: q });
			const marked = attack();
			const hits = id === 'doublekick' ? 2 : 1;
			assert(normal.every(damage => damage > 0));
			assert.deepEqual(marked, normal.map(damage => hits * battle.modify(damage / hits, 0.7)));
			assert(!q.volatiles.apocalypticflame);
			assert.deepEqual(attack(), normal);
		});
	}
	it('keeps Flame Mark through immunity and Protect, then weakens a hit to Substitute', () => {
		const [p, q] = setup('Tinkaton', 'Apocalyptic Flame');
		battle.actions.useMove('tackle', p, { target: q });
		p.setType('Ghost');
		battle.actions.useMove('seismictoss', q, { target: p });
		assert(q.volatiles.apocalypticflame);
		p.setType('Normal');
		p.addVolatile('protect');
		battle.actions.useMove('seismictoss', q, { target: p });
		assert(q.volatiles.apocalypticflame);
		p.removeVolatile('protect');
		battle.actions.useMove('substitute', p);
		const hp = p.volatiles.substitute.hp;
		battle.actions.useMove('seismictoss', q, { target: p });
		assert.equal(p.volatiles.substitute.hp, hp - 70);
		assert(!q.volatiles.apocalypticflame);
	});
	it('Apocalyptic Flame lowers Special Attack when higher, once for the entire hammer move', () => {
		const [p, q] = setup('Tinkaton', 'Apocalyptic Flame');
		q.boosts.spa = 2;
		battle.actions.useMove(Object.assign(Dex.getActiveMove('gigatonhammer'), { multihit: 3 }), p, {
			target: q,
		});
		assert.equal(q.boosts.spa, 1);
		assert.equal(q.boosts.atk, 0);
		assert.equal(
			battle.log.filter(line => line.includes('erupted with Apocalyptic Flame')).length,
			1
		);
	});
	it('Apocalyptic Flame excludes spread marks and checks Steel damage separately for each type', () => {
		const [p, q] = setup('Tinkaton', 'Apocalyptic Flame', 'No Ability', true);
		move(p, q, 'rockslide');
		assert(!q.volatiles.apocalypticflame);
		assert(!battle.p2.active[1].volatiles.apocalypticflame);
		for (const [type, expected] of [
			[['Flying'], 100],
			[['Dragon'], 100],
			[['Flying', 'Dragon'], 100],
			[['Water'], 100],
		]) {
			q.setType(type);
			assert.equal(
				battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove('ironhead'), 100),
				expected
			);
		}
		p.addVolatile('gastroacid', q);
		move(p, q);
		assert(!q.volatiles.apocalypticflame);
	});
	for (const suppressed of [false, true])
		it('Ruptured Heaven only removes slicing contact and applies Sharpness ' + suppressed, () => {
			const [p, q] = setup('Gallade', 'Ruptured Heaven', 'Iron Barbs');
			if (suppressed) p.addVolatile('gastroacid', q);
			const hp = p.hp,
				m = move(p, q, 'slash');
			assert.equal(!!m.flags.contact, suppressed);
			assert.equal(p.hp === hp, !suppressed);
			assert.equal(battle.runEvent('BasePower', p, q, m, 100), suppressed ? 100 : 150);
			const before = p.hp,
				n = move(p, q, 'tackle');
			assert(n.flags.contact);
			assert(p.hp < before);
			assert(!p.hasAbility('longreach'));
		});
	for (const species of ['Skarmory', 'Corviknight', 'Talonflame'])
		for (const suppressed of [false, true])
			it(species + ' Burning Quake critical ratio without Speed boosts ' + suppressed, () => {
				const [p, q] = setup(species, 'Burning Quake');
				if (suppressed) p.addVolatile('gastroacid', q);
				assert.equal(
					battle.runEvent('ModifyCritRatio', p, q, Dex.getActiveMove('tackle'), 1),
					suppressed ? 1 : 2
				);
				move(p, q, 'tackle', { willCrit: true });
				assert.equal(p.boosts.spe, 0);
				assert.equal(p.boosts.evasion, 0);
			});
	it('Burning Quake multi-hit, spread and repeated moves never grant Speed boosts', () => {
		const [p, q] = setup('Corviknight', 'Burning Quake', 'No Ability', true);
		move(p, q, 'rockslide', { willCrit: true, multihit: 3 });
		assert.equal(p.boosts.spe, 0);
		p.setAbility('No Ability');
		p.setAbility('Burning Quake');
		move(p, q, 'tackle', { willCrit: true });
		assert.equal(p.boosts.spe, 0);
		battle.turn++;
		move(p, q, 'tackle', { willCrit: true });
		assert.equal(p.boosts.spe, 0);
	});
	for (const scenario of ['noncrit', 'substitute', 'ally', 'selfKO', 'targetKO'])
		it('Burning Quake handles ' + scenario, () => {
			const [p, q] = setup('Skarmory', 'Burning Quake', 'No Ability', scenario === 'ally');
			const target = scenario === 'ally' ? battle.p1.active[1] : q;
			if (scenario === 'substitute') {
				q.addVolatile('substitute');
				q.volatiles.substitute.hp = 4000;
			}
			if (scenario === 'selfKO') p.hp = 1;
			if (scenario === 'targetKO') q.hp = 1;
			move(p, target, scenario === 'selfKO' ? 'doubleedge' : 'tackle', {
				willCrit: scenario !== 'noncrit',
			});
			assert.equal(p.boosts.spe, 0);
		});
	for (const species of ['Skarmory', 'Corviknight']) {
		it(species + ' burns once on a direct critical hit and recharges on re-entry', () => {
			const mon = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
			battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
				[{ species, ability: 'Burning Quake', moves: ['drillpeck'] }, mon], [mon],
			]);
			battle.makeChoices('team 12', 'team 1');
			const p = battle.p1.active[0], q = battle.p2.active[0];
			q.hp = q.maxhp = q.baseMaxhp = 5000;
			const crit = () => move(p, q, 'drillpeck', { willCrit: true });
			move(p, q, 'drillpeck', { willCrit: false });
			assert.equal(q.status, '');
			q.setType('Fire');
			crit();
			assert.equal(q.status, '');
			q.setType('Normal');
			q.setStatus('psn', p);
			crit();
			assert.equal(q.status, 'psn');
			q.cureStatus();
			crit();
			assert.equal(q.status, 'brn');
			q.cureStatus();
			battle.turn++;
			crit();
			assert.equal(q.status, '');
			battle.makeChoices('switch 2', 'move splash');
			battle.makeChoices('switch 2', 'move splash');
			crit();
			assert.equal(q.status, 'brn');
		});
	}
	it('Burning Quake spends one burn across a multihit spread move', () => {
		const [p, q] = setup('Corviknight', 'Burning Quake', 'No Ability', true);
		move(p, q, 'rockslide', { willCrit: true, multihit: 3 });
		assert.equal(p.foes().filter(foe => foe.status === 'brn').length, 1);
	});
	for (const scenario of ['substitute', 'ally', 'suppression', 'knockout', 'safeguard']) {
		it('Burning Quake retains the burn after ' + scenario, () => {
			const [p, q] = setup('Skarmory', 'Burning Quake', 'No Ability', true);
			const target = scenario === 'ally' ? battle.p1.active[1] : q;
			if (scenario === 'substitute') {
				q.addVolatile('substitute');
				q.volatiles.substitute.hp = 4000;
			}
			if (scenario === 'suppression') p.addVolatile('gastroacid', q);
			if (scenario === 'knockout') q.hp = 1;
			if (scenario === 'safeguard') q.side.addSideCondition('safeguard', q);
			move(p, target, 'tackle', { willCrit: true });
			assert.equal(target.status, '');
			p.removeVolatile('gastroacid');
			q.side.removeSideCondition('safeguard');
			const foe = battle.p2.active[1];
			battle.actions.useMove(Object.assign(Dex.getActiveMove('watergun'), { willCrit: true }), p, { target: foe });
			assert.equal(foe.status, 'brn', battle.log.slice(-10).join('\n'));
		});
	}
	it('Burning Quake never adds a faster-than-target damage multiplier', () => {
		const [p, q] = setup('Skarmory', 'Burning Quake');
		p.boosts.spe = 6;
		assert.equal(battle.runEvent('ModifyDamage', p, q, Dex.getActiveMove('tackle'), 100), 100);
	});
});

describe('Retained recipient passives function under signature suppression', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('Tinkaton Sticky Hold prevents item removal', () => {
		const [p, q] = setup('Tinkaton', 'Apocalyptic Flame');
		p.addVolatile('gastroacid', q);
		p.setItem('Leftovers');
		move(q, p, 'knockoff');
		assert.equal(p.item, 'leftovers');
	});
	it('Skarmory Thorn-Tempered blocks Rough Skin under suppression but permits Defense drops', () => {
		const [p, q] = setup('Skarmory', 'Burning Quake');
		p.addVolatile('gastroacid', q);
		assert.deepEqual(p.getPassives(), ['thorntempered']);
		battle.boost({ def: -1 }, p, q, Dex.moves.get('leer'));
		assert.equal(p.boosts.def, -1);
		q.setAbility('Rough Skin');
		const hp = p.hp;
		move(p, q, 'tackle');
		assert.equal(p.hp, hp);
	});
	it('Corviknight Mirror Armor reflects opposing drops under suppression', () => {
		const [p, q] = setup('Corviknight', 'Burning Quake');
		p.addVolatile('gastroacid', q);
		battle.boost({ atk: -1 }, p, q, Dex.moves.get('growl'));
		assert.equal(p.boosts.atk, 0);
		assert.equal(q.boosts.atk, -1);
	});
	it('Talonflame loses selectable Gale Wings priority under suppression', () => {
		const [p, q] = setup('Talonflame', 'Gale Wings');
		p.addVolatile('gastroacid', q);
		assert.deepEqual(p.getPassives(), ['flamebody']);
		assert.equal(battle.runEvent('ModifyPriority', p, q, Dex.getActiveMove('bravebird'), 0), 0);
	});
	it('Gallade Steadfast still boosts Speed on flinching', () => {
		const [p, q] = setup('Gallade', 'Ruptured Heaven');
		p.addVolatile('gastroacid', q);
		battle.runEvent('Flinch', p);
		assert.equal(p.boosts.spe, 1);
	});
});
