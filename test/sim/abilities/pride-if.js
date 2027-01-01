'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
const { PrideSignatures } = require('../../../dist/data/pride-signatures');

describe('Pride IF', () => {
	let battle, user, foe;
	const filler = { species: 'Mew', ability: 'No Ability', moves: ['splash'] };
	afterEach(() => { battle?.destroy(); battle = null; });
	function setup(species, doubles = false, bench = [filler], route = PrideSignatures[species]) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[{ species, ability: route.ability, moves: [route.base, 'splash', 'tackle', 'heatwave'] }, ...bench],
			[filler, filler],
		]);
		user = battle.p1.active[0];
		foe = battle.p2.active[0];
		for (const p of user.foes()) p.hp = p.baseMaxhp = p.maxhp = 10000;
		user.baseMaxhp = user.maxhp = 1600;
		user.hp = 800;
	}
	function use(id, options = {}, target = foe) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, secondaries: null }, options);
		battle.actions.useMove(move, user, { target });
		battle.clearActiveMove();
	}
	const { SkillSignatures } = require('../../../dist/data/pride-signatures');
	for (const [species, route] of Object.entries(SkillSignatures)) {
		it(species + ' learns and uses ' + route.name, () => {
			const mon = Dex.species.get(species);
			if (species === 'weavile') {
				assert.deepEqual(mon.abilities, { 0: 'Cold Open', 1: 'Infiltrator', H: 'Witchbeast Tamer', S: 'Bad Seeds' });
			}
			const ability = Dex.abilities.get(route.ability).name;
			assert(Object.values(mon.abilities).includes(ability), species);
			assert(Dex.species.getMovePool(species, true).has(route.base));
			if (!mon.isMega) {
				const errors = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities')
					.validateTeam([{ species: mon.name, ability, moves: [route.base] }]);
				assert(!errors, String(errors));
			}
			setup(species, false, [filler], route);
			if (route.base === 'flashcannon') {
				assert.equal(user.getMoves()[0].move, 'Flash Cannon');
				use('tackle');
				use('tackle');
			}
			assert.equal(user.getMoves()[0].move, route.name);
			battle.actions.runMove(route.base, user, 1);
			assert.equal(user.lastMoveUsed.name, route.name);
			if (route.base === 'futuresight') assert(foe.side.slotConditions[0].futuremove);
			else assert(foe.hp < foe.maxhp);
			assert.equal(user.moveSlots[0].pp, user.moveSlots[0].maxpp - 1);
			if (route.base === 'beatup') {
				assert.equal(user.lastMoveUsed.hit, 3);
				assert.equal(user.m.frenzy, 1);
				assert.equal(foe.boosts.atk + foe.boosts.spa, 0);
			}
		});
	}
	for (const doubles of [false, true]) {
		it('blocks consecutive Parade selections including after Frenzy in ' + (doubles ? 'doubles' : 'singles'), () => {
			setup('persianalola', doubles);
			const choose = id => battle.makeChoices('move ' + id + (doubles ? ' 1, move splash' : ''),
				doubles ? 'move splash, move splash' : 'move splash');
			const slot = () => user.side.activeRequest.active[0].moves[0];
			assert.equal(slot().move, 'Witchbeast Parade');
			choose('beatup');
			assert(slot().disabled);
			assert.equal(foe.boosts.atk + foe.boosts.spa, 0);
			choose('tackle');
			assert(!slot().disabled);
			choose('beatup');
			assert(slot().disabled);
			assert.equal(foe.boosts.atk + foe.boosts.spa, -1);
			assert.equal(user.m.frenzy, 0);
			assert.equal(user.moveSlots[0].maxpp - user.moveSlots[0].pp, 2);
			assert.equal(battle.log.filter(l => l.includes('|Feeding Frenzy|')).length, 1);
		});
	}
	it('New World: the three-role Persian team from battle 5869 never starts shared Great Fire', () => {
		const member = (species, ability) => ({ species, ability, moves: ['beatup', 'tackle'] });
		battle = common.createBattle({ formatid: 'gen9newworld' }, [[
			member('Persian-Alola', 'Witchbeast Tamer'), member('Pachirisu', 'Merchant of Death'),
			member('Rapidash-Galar', 'False Memories'), member('Mr. Mime', 'Unconditional Love'),
			member('Hitmontop', 'Intimidate'), member('Lokix', 'Tinted Lens'),
		], [filler]]);
		if (battle.requestState === 'teampreview') battle.makeChoices('team 123456', 'team 1');
		const side = battle.p1;
		const target = battle.p2.active[0];
		target.hp = target.baseMaxhp = target.maxhp = 10000;
		for (let i = 0; i < 8; i++) {
			battle.makeChoices(i % 2 ? 'move tackle' : 'move beatup', 'move splash');
			assert.equal(!!side.activeRequest.active[0].moves[0].disabled, i % 2 === 0);
			assert(!side.sideConditions.greatfire);
		}
		assert.equal(side.smileHistory.count, 2);
		assert.equal(battle.log.filter(line => line.includes('|Witchbeast Parade|')).length, 4);
	});
	it('keeps normal Beat Up repeatable and applies the two Persian stat cuts', () => {
		assert.match(Dex.abilities.get('witchbeasttamer').shortDesc, /15% damage next turn/);
		assert.equal(Dex.moves.get('witchbeastparade').basePower, 25);
		assert.deepEqual(Dex.species.get('persian').baseStats, { hp: 75, atk: 95, def: 65, spa: 110, spd: 65, spe: 115 });
		assert.deepEqual(Dex.species.get('persianalola').baseStats, { hp: 90, atk: 70, def: 80, spa: 90, spd: 90, spe: 105 });
		setup('persianalola', false, [filler], { ability: 'Fur Coat', base: 'beatup' });
		battle.makeChoices('move beatup', 'move splash');
		assert(!user.side.activeRequest.active[0].moves[0].disabled);
	});
	it('Heat Wave earns one charge per foe, no extra from repeated hits or allies', () => {
		setup('chandelure', true);
		use('heatwave');
		assert.equal(user.m.obsession, 2, battle.log.join(' '));
		assert.equal(user.hp, 1000);
		assert(user.volatiles.obsessionguard);
		assert.equal(battle.runEvent('ModifyDamage', foe, user, Dex.getActiveMove('surf'), 1000), 750);
	});
	it('ignores protected, missed and allied targets', () => {
		setup('houndoomvoid', true);
		use('tackle', {}, user.side.active[1]);
		use('heatwave', { accuracy: 0 });
		assert(!user.m.obsession);
		foe.addVolatile('protect');
		use('heatwave');
		assert.equal(user.m.obsession, 1);
	});
	it('burns add a charge, Great Fire has exactly three ticks and cannot repeat', () => {
		setup('houndoomvoid');
		use('tackle', { multihit: 3 });
		assert.equal(user.m.obsession, 1);
		foe.setStatus('brn', user, Dex.moves.get('willowisp'));
		assert.equal(user.m.obsession, 2);
		use('tackle');
		assert(user.volatiles.thegreatfire);
		assert(!battle.heal(100, user, user));
		battle.actions.runMove('willowisp', user, 1);
		assert.equal(user.lastMoveUsed.basePower, 130);
		assert.equal(user.lastMoveUsed.secondaries[0].chance, 100);
		assert(user.lastMoveUsed.forceSTAB && user.lastMoveUsed.ignorePositiveDefensive);
		const hp = user.hp;
		for (let i = 0; i < 3; i++) battle.makeChoices('move splash', 'move splash');
		assert.equal(user.hp, hp - 300);
		assert(!user.volatiles.thegreatfire);
		use('heatwave');
		assert.equal(user.m.obsession, 3);
	});
	it('Cursed Doll heals half once, cures status and guarantees one slicing crit', () => {
		setup('kabutops');
		user.setStatus('brn');
		battle.damage(401, user, foe, Dex.getActiveMove('tackle'));
		battle.eachEvent('Update');
		assert.equal(user.hp, 1199);
		assert(!user.status);
		assert(user.volatiles.dollrevenge);
		foe.hp = 4000;
		battle.actions.runMove('nightslash', user, 1);
		assert(foe.getMoveHitData(user.lastMoveUsed).crit);
		assert.equal(user.hp, 1199 + Math.floor((4000 - foe.hp) / 3));
		assert(!user.volatiles.dollrevenge);
		assert.equal(foe.volatiles.healblock.duration, 2);
		battle.damage(user.hp - 100, user, foe, Dex.getActiveMove('tackle'));
		battle.eachEvent('Update');
		assert.equal(user.hp, 100);
	});
	for (const species of ['weavile', 'weavilemega', 'honchkrow']) {
		it(species + ' uses only Feeding Frenzy and only Mega Weavile blocks healing', () => {
			setup(species);
			use('iceshard');
			assert(user.volatiles.frenzycharge && !user.volatiles.coldsnapcharge);
			use('iceshard');
			assert(user.volatiles.frenzyready && !user.volatiles.coldsnapready);
			foe.addVolatile('protect');
			use('iceshard');
			assert(user.volatiles.frenzyready && !foe.volatiles.healblock);
			foe.removeVolatile('protect');
			use('tackle');
			assert.equal(user.m.frenzy, 0);
			assert.equal(foe.boosts.spe, 0);
			assert.equal(foe.volatiles.healblock?.duration, species === 'weavilemega' ? 3 : undefined);
			assert.equal(battle.log.filter(line => line.includes('|Feeding Frenzy|')).length, 1);
		});
	}
	for (const form of ['houndoommega', 'houndoomvoidmega']) {
		it(form + ' gains a single bonus in sunlight, skips only that turn’s self-damage and keeps the timer', () => {
			setup(form);
			if (form === 'houndoomvoidmega') battle.field.startTerrain('newworldterrain');
			battle.field.setWeather('sunnyday', user);
			foe.addVolatile('protect');
			use('tackle');
			assert(!user.m.obsession);
			foe.removeVolatile('protect');
			use('tackle', { multihit: 3 });
			assert.equal(user.m.obsession, 2);
			assert.equal(user.hp, 1000);
			assert(user.volatiles.obsessionguard && !user.volatiles.hellfireready);
			use('tackle');
			const fire = user.volatiles.thegreatfire;
			assert(fire);
			const tick = () => battle.singleEvent('SideResidual', battle.dex.conditions.get('greatfire'), user.side.sideConditions.greatfire, user.side);
			tick();
			assert.equal(user.hp, 900);
			battle.turn++;
			foe.setStatus('brn', foe);
			use('tackle');
			const before = foe.hp;
			tick();
			assert.equal(user.hp, 900);
			assert.equal(foe.hp, before - 625);
			assert.equal(battle.heal(200, user), false);
			battle.turn++;
			tick();
			assert.equal(user.hp, 800);
			assert(!user.volatiles.thegreatfire);
		});
	}
	for (const form of ['houndoom', 'houndoomvoid', 'houndoommega', 'houndoomvoidmega', 'chandeluremega']) {
		it(form + ' checks the Void Mega restriction on New World', () => {
			setup(form);
			battle.field.startTerrain('newworldterrain');
			use('tackle');
			assert.equal(user.m.obsession, form === 'houndoomvoidmega' ? 2 : 1);
		});
	}
	it('a fresh burn from the hit starting The Great Fire does not prepay its self-damage', () => {
		setup('houndoommega');
		use('tackle');
		use('tackle', { secondaries: [{ chance: 100, status: 'brn' }] });
		assert(foe.status === 'brn' && user.volatiles.thegreatfire);
		assert.notEqual(user.volatiles.thegreatfire.protectedTurn, battle.turn);
	});
	for (const [form, key] of [['weavilemega', 'frenzyready'], ['houndoommega', 'obsessionguard'],
		['houndoomvoidmega', 'obsessionguard']]) {
		it(form + ' shows only the remaining meter on its own bench and restores it on entry', () => {
			setup(form);
			use('tackle');
			use('tackle');
			assert(user.volatiles[key]);
			battle.makeChoices('switch 2', 'move 1');
			assert.equal(user.getSwitchRequestData().bankedPressure, 2);
			assert.equal(user.getSwitchRequestData(true).bankedPressure, undefined);
			battle.makeChoices('switch 2', 'move 1');
			assert(user.volatiles[key]);
			assert(!user.volatiles.hellfireready && !user.volatiles.coldsnapready);
		});
	}
	it('Frenzy banks the mark and adds one hit without recharging itself', () => {
		setup('honchkrow', true);
		use('heatwave');
		assert.equal(user.m.frenzy, 2);
		const hunted = user.m.huntedFoe;
		assert(hunted.volatiles.hunted && !hunted.volatiles.packfear);
		assert.equal(user.hp, 800);
		const damage = (from, to, extra = {}) => battle.runEvent('ModifyDamage', from, to,
			Object.assign(Dex.getActiveMove('surf'), extra), 1000);
		assert.equal(damage(user, hunted), 1000);
		battle.turn++;
		assert.equal(damage(user, hunted), 1150);
		assert.equal(damage(user, hunted, { packStrike: true }), 1000);
		assert.equal(damage(user, user.foes().find(p => p !== hunted)), 1000);
		assert.equal(damage(hunted, user), 1000);
		const strikes = [];
		const original = battle.actions.useMove.bind(battle.actions);
		battle.actions.useMove = (move, ...args) => {
			if (move.name === 'Feeding Frenzy') strikes.push(move.basePower);
			return original(move, ...args);
		};
		use('tackle', {}, hunted);
		assert.deepEqual(strikes, [50]);
		assert.equal(battle.log.filter(line => line.includes('|Feeding Frenzy|')).length, 1);
		assert.equal(user.m.frenzy, 0);
	});
	it('drops Hunt but retains one charge across double switches', () => {
		setup('thievul');
		use('tackle');
		battle.makeChoices('switch 2', 'switch 2');
		battle.makeChoices('switch 2', 'switch 2');
		assert(!user.m.huntedFoe && !foe.volatiles.hunted);
		assert(user.volatiles.frenzycharge);
	});
	for (const side of ['hunter', 'target']) {
		it('releases the personal Hunt when the ' + side + ' switches', () => {
			setup('persianalola');
			battle.makeChoices('move tackle', 'move splash');
			assert(foe.volatiles.hunted);
			battle.makeChoices(side === 'hunter' ? 'switch 2' : 'move splash', side === 'target' ? 'switch 2' : 'move splash');
			assert(!user.m.huntedFoe && !foe.volatiles.hunted);
		});
	}
	it('expires after the next turn even on repeat hits and gives no instant burn bonus', () => {
		setup('persianalola');
		foe.setStatus('brn');
		const power = () => battle.runEvent('ModifyDamage', user, foe, Dex.getActiveMove('surf'), 1000);
		assert.equal(power(), 1000);
		battle.makeChoices('move beatup', 'move splash');
		assert(foe.volatiles.hunted);
		assert.equal(power(), 1150);
		battle.makeChoices('move tackle', 'move splash');
		assert(!user.m.huntedFoe && !foe.volatiles.hunted);
		assert.equal(power(), 1000);
	});
	for (const form of ['houndoom', 'houndoomvoid']) {
		it(form + ' banks Obsession through Mega Evolution and can use Capital Ablaze without a second meter', () => {
			setup(form);
			user.setItem('houndoominite');
			user.canMegaEvo = battle.actions.canMegaEvo(user);
			use('tackle');
			assert.equal(user.m.obsession, 1);
			assert(battle.actions.runMegaEvo(user));
			assert.equal(user.species.id, form + 'mega');
			assert.equal(user.ability, 'hellfireeclipse');
			assert(!user.hasAbility('darkaura'));
			for (const id of ['agonyflame', 'worldinashes', 'infiltrator']) assert(user.hasAbility(id), id);
			assert(user.volatiles.obsessioncharge);
			assert.equal(user.getMoves()[0].move, 'Capital Ablaze');
			battle.actions.runMove('willowisp', user, 1);
			assert.equal(user.lastMoveUsed.name, 'Capital Ablaze');
			assert(foe.volatiles.healblock);
			assert(!user.volatiles.hellfirecharge && !user.volatiles.hellfireready);
			if (!user.volatiles.thegreatfire) use('tackle');
			assert(user.volatiles.thegreatfire);
		});
	}
	const trio = [
		['houndoom', 'World in Ashes', 'ember'],
		['seviper', 'Bloodstained Smile', 'slash'],
		['honchkrow', 'Witchbeast Tamer', 'darkpulse'],
	];
	for (const [species, ability, id] of trio) {
		it(ability + ' counts distinct partner roles on the bench and after each falls', () => {
			const partners = trio.filter(([s]) => s !== species).map(([s, a]) => ({ species: s, ability: a, moves: ['splash'] }));
			setup(species, true, partners);
			const power = move => battle.runEvent('BasePower', user, foe, Dex.getActiveMove(move), 100);
			assert.equal(power(id), 110);
			assert.equal(power('tackle'), 100);
			user.side.active[1].faint();
			battle.faintMessages();
			assert.equal(power(id), 115);
			battle.actions.switchIn(user.side.pokemon[2], 1);
			user.side.active[1].faint();
			battle.faintMessages();
			assert.equal(power(id), 120);
			assert(!user.side.sideConditions.greatfire);
			assert.equal(power('tackle'), 100);
		});
	}
	it('does not award extra power for duplicate roles or a lost duplicate with a surviving partner', () => {
		const partner = { species: 'Honchkrow', ability: 'Witchbeast Tamer', moves: ['splash'] };
		setup('seviper', true, [partner, partner]);
		user.side.active[1].faint();
		battle.faintMessages();
		assert.equal(battle.runEvent('BasePower', user, foe, Dex.getActiveMove('slash'), 100), 110);
	});
	it('drains a quarter on ordinary slices without adding a second drain to draining moves', () => {
		setup('seviper');
		use('slash', { damage: 200, willCrit: false });
		assert.equal(user.hp, 850);
		use('slash', { damage: 200, willCrit: false, drain: [1, 2] });
		assert.equal(user.hp, 950);
	});
	it('keeps ability descriptions free of character references', () => {
		for (const id of new Set(Object.values(PrideSignatures).map(route => route.ability))) {
			const ability = Dex.abilities.get(id);
			assert(!/\bElsa\b/i.test(ability.desc + ability.shortDesc));
			assert(ability.desc.includes('Fallen Smile'), id);
		}
	});
	for (const species of ['persian', 'greedent', 'delibird']) {
		it(species + ' can select Merchant of Death in its approved slot', () => {
			assert.equal(Dex.species.get(species).abilities[species === 'persian' ? 0 : 'H'], 'Merchant of Death');
			const errors = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Abilities')
				.validateTeam([{ species, ability: 'Merchant of Death', moves: ['protect'] }]);
			assert(!errors, String(errors));
		});
	}
	function shop(doubles = false) {
		battle = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [
			[{ species: 'Persian', ability: 'Merchant of Death', moves: ['tackle', 'swift'] }, filler, filler],
			[{ ...filler, item: 'Leftovers' }, filler, filler],
		]);
		user = battle.p1.active[0];
		foe = battle.p2.active[0];
		for (const p of user.foes()) p.hp = p.baseMaxhp = p.maxhp = 10000;
	}
	it('reveals items, delivers once across spread hits, excludes the merchant and rewards one allied hit', () => {
		shop(true);
		assert(battle.log.some(line => line.includes('Leftovers|[from] ability: Merchant of Death')));
		use('swift');
		const marked = user.foes().filter(p => p.volatiles.oildelivery);
		assert.equal(marked.length, 1);
		foe = marked[0];
		const ally = user.side.active[1];
		const damage = attacker => battle.runEvent('ModifyDamage', attacker, foe, Dex.getActiveMove('tackle'), 100);
		assert.equal(damage(user), 100);
		use('tackle');
		assert.equal(damage(ally), 125);
		ally.baseMaxhp = ally.maxhp = 800;
		ally.hp = 300;
		battle.actions.useMove('doublekick', ally, { target: foe });
		assert.equal(ally.hp, 400);
		assert.equal(damage(ally), 100);
		use('swift');
		assert(!user.foes().some(p => p.volatiles.oildelivery));
	});
	it('preserves delivery on the merchant switch, reloads on entry and clears on the foe switch', () => {
		shop();
		use('tackle');
		const merchant = user;
		battle.actions.switchIn(battle.p1.pokemon[1], 0);
		user = battle.p1.active[0];
		user.hp = 100;
		use('tackle');
		assert.equal(user.hp, 100 + Math.floor(user.baseMaxhp / 8));
		battle.actions.switchIn(merchant, 0);
		user = merchant;
		use('tackle');
		assert(foe.volatiles.oildelivery);
		battle.actions.switchIn(battle.p2.pokemon[1], 0);
		assert(!foe.volatiles.oildelivery);
	});
	for (const [species, ability, id] of [...trio, ['persian', 'Merchant of Death', 'tackle']]) {
		it(ability + ' empowers its specialty only on the three fire fields', () => {
			if (species === 'persian') shop();
			else setup(species);
			const power = move => battle.runEvent('BasePower', user, foe, Dex.getActiveMove(move), 100);
			for (const field of ['burningterrain', 'volcanicterrain', 'superheatedterrain', 'volcanictopterrain']) {
				battle.field.startTerrain(field);
				assert.equal(battle.field.terrain, field);
				const boosted = power(id);
				const plain = power('pound');
				user.ability = 'noability';
				const expected = power(id) * (field === 'volcanictopterrain' ? 1 : 1.1);
				assert(Math.abs(boosted - expected) <= 1, field + ' ' + boosted + ' vs ' + expected);
				if (species !== 'persian') assert.equal(power('pound'), plain);
				user.ability = Dex.abilities.get(ability).id;
			}
		});
	}
	for (const [stage, guard] of [[2], [3], [4, 'raindance'], [5, 'watersport'], [5]]) {
		it('respects garden ignition at stage ' + stage + ' with ' + (guard || 'no protection'), () => {
			setup('houndoom');
			battle.field.startTerrain('flowergarden' + stage);
			if (guard === 'raindance') battle.field.setWeather(guard, user);
			if (guard === 'watersport') battle.field.addPseudoWeather(guard, user);
			battle.actions.runMove('willowisp', user, 1);
			const ignite = stage >= 3 && !guard;
			assert.equal(battle.field.terrain, ignite ? 'burningterrain' : 'flowergarden' + stage);
			if (ignite) assert.equal(battle.field.terrainState.gardenBurnStage, stage);
		});
	}
	it('ignites on The Great Fire without Capital Ablaze and never escalates Burning', () => {
		setup('chandelure');
		battle.field.startTerrain('flowergarden4');
		for (let i = 0; i < 3; i++) use('tackle');
		assert(user.volatiles.thegreatfire);
		assert.equal(battle.field.terrain, 'burningterrain');
		use('willowisp');
		assert.equal(battle.field.terrain, 'burningterrain');
		assert.equal(battle.log.filter(line => line.includes('The garden caught fire!')).length, 1);
	});
	it('counts all four roles, caps power at 30% on fire fields and heals the last survivor only once', () => {
		setup('seviper', true, [
			{ species: 'Persian', ability: 'Merchant of Death', moves: ['splash'] },
			{ species: 'Houndoom', ability: 'World in Ashes', moves: ['splash'] },
			{ species: 'Honchkrow', ability: 'Witchbeast Tamer', moves: ['splash'] },
		]);
		battle.field.startTerrain('burningterrain');
		const power = () => battle.runEvent('BasePower', user, foe, Dex.getActiveMove('slash'), 100);
		assert.equal(power(), 120);
		for (let i = 1; i <= 3; i++) {
			if (i > 1) battle.actions.switchIn(user.side.pokemon[i], 1);
			user.side.active[1].faint();
			battle.faintMessages();
			assert.equal(power(), Math.min(130, 120 + i * 5));
			assert.equal(user.hp, i === 3 ? 1600 : 1000);
		}
	});
	it('protects the target from ignition and prevents a double ignition on a charged Capital Ablaze', () => {
		setup('houndoommega');
		battle.field.startTerrain('flowergarden3');
		use('tackle');
		use('tackle');
		foe.addVolatile('protect');
		use('willowisp');
		assert.equal(battle.field.terrain, 'flowergarden3');
		foe.removeVolatile('protect');
		use('willowisp');
		assert(user.volatiles.thegreatfire);
		assert.equal(battle.field.terrain, 'burningterrain');
		assert.equal(battle.log.filter(line => line.includes('The garden caught fire!')).length, 1);
	});
	it('credits the fallen Smile ally and heals the last family member only once', () => {
		setup('houndoomvoid', true, [
			{ species: 'Absol', ability: 'Bloodstained Smile', moves: ['splash'] },
			{ species: 'Thievul', ability: 'Witchbeast Tamer', moves: ['splash'] },
		]);
		user.side.active[1].faint();
		battle.faintMessages();
		assert.equal(user.side.smileHistory.count, 2);
		battle.actions.switchIn(user.side.pokemon[2], 1);
		user.side.active[1].faint();
		battle.faintMessages();
		assert.equal(user.hp, 1600);
	});
});
