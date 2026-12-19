'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Signature pressure and roster updates', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function setup(form) {
		const species = Dex.species.get(form);
		const filler = { species: 'Mew', ability: 'No Ability', moves: ['swordsdance'] };
		battle = common.createBattle({ gameType: 'doubles' }, [
			[{ species: species.battleOnly || species.baseSpecies, moves: ['swordsdance'] }, filler, filler], [filler, filler, filler],
		]);
		const [p, ally] = battle.p1.active;
		p.formeChange(form, Dex.items.get(species.requiredItem), true);
		for (const side of battle.sides) for (const mon of side.pokemon) mon.hp = mon.maxhp = mon.baseMaxhp = 16000;
		return [p, battle.p2.active[0], ally];
	}
	function hit(p, t, id, extra = {}) {
		const move = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false, secondaries: null }, extra);
		battle.actions.useMove(move, p, { target: t });
		battle.clearActiveMove();
	}
	for (const [id, category] of [['absolmega', 'Special'], ['absolmegaz', 'Physical']]) {
		it(id + ' Razor Wind adapts, gets STAB, targets both lower defenses and charges Ill Omen', () => {
			const [p, foe] = setup(id);
			const other = battle.p2.active[1];
			assert(p.hasAbility('disastercall'));
			foe.boosts.def = 5; other.boosts.spd = 5;
			battle.randomizer = n => n;
			hit(p, foe, 'razorwind');
			assert(p.side.sideConditions.tailwind);
			assert.equal(p.lastMoveUsed.category, category);
			assert(p.lastMoveUsed.forceSTAB);
			assert(foe.hp < foe.maxhp);
			assert.equal(foe.hp, other.hp);
			assert(p.volatiles.illomenready);
			hit(p, foe, 'razorwind');
			assert(!p.volatiles.illomenready && !p.volatiles.illomencharge);
			const slot = foe.side.slotConditions.find(s => s.futuremove);
			assert.equal(slot.futuremove.moveData.category, category);
			p.side.removeSideCondition('tailwind');
			const hp = foe.hp;
			hit(p, foe, 'razorwind');
			assert.equal(foe.hp, hp);
			assert(p.volatiles.twoturnmove);
		});
	}
	it('Mega Absol Z banks Ill Omen and disables one surviving foe’s item for two turns', () => {
		const [p, t, ally] = setup('absolmegaz');
		const other = battle.p2.active[1];
		assert(p.hasAbility('disastercall')); assert(!p.hasAbility('sharpness')); assert(!p.hasAbility('pressure'));
		// Isolate the release from Frisk's separate 30% Embargo on re-entry.
		battle.randomChance = (n, d) => n >= d;
		t.setItem('leftovers'); other.setItem('leftovers');
		hit(p, ally, 'bite'); hit(p, t, 'tackle'); hit(p, t, 'darkpulse');
		t.addVolatile('protect'); hit(p, t, 'bite'); t.removeVolatile('protect');
		assert(!p.volatiles.illomencharge);
		hit(p, t, 'bite', { multihit: 3 }); assert(p.volatiles.illomencharge); assert(!p.volatiles.illomenready);
		hit(p, t, 'slash'); assert(p.volatiles.illomenready);
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		assert.equal(p.getSwitchRequestData().bankedPressure, 2);
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		t.side.addSlotCondition(t, 'futuremove', p);
		const slot = t.side.slotConditions[t.position];
		const occupied = slot.futuremove;
		hit(p, t, 'bite'); assert.equal(slot.futuremove, occupied); assert(p.volatiles.illomenready);
		delete slot.futuremove;
		hit(p, t, 'bite');
		assert(t.ignoringItem()); assert.equal(t.volatiles.embargo.duration, 2);
		assert(battle.log.some(line => line.endsWith('|Embargo|[until] ' + (battle.turn + 1))));
		assert(!p.volatiles.illomenready); assert(!other.ignoringItem());
		battle.makeChoices('move swordsdance, move swordsdance', 'move swordsdance, move swordsdance');
		assert.equal(t.volatiles.embargo.duration, 1);
		assert(p.volatiles.illomencooling);
		battle.makeChoices('move swordsdance, move swordsdance', 'move swordsdance, move swordsdance');
		assert(!p.volatiles.illomencooling);
		assert(!t.ignoringItem()); hit(p, t, 'bite'); assert(p.volatiles.illomencharge);
	});
	for (const [form, category] of [['absolmega', 'Special'], ['absolmegaz', 'Physical']]) {
		it(form + ' foretells one physical strike against the next occupant, even with no item', () => {
			const [p, t] = setup(form);
			const slot = t.side.slotConditions[t.position];
			hit(p, t, 'bite'); hit(p, t, 'slash'); hit(p, t, 'bite');
			assert.equal(slot.futuremove.moveData.basePower, 60);
			assert.equal(slot.futuremove.moveData.category, 'Physical');
			assert.equal(slot.futuremove.endingTurn, battle.turn + 1);
			assert.equal(t.item, '');
			const bench = t.side.pokemon[2];
			battle.makeChoices('move swordsdance, move swordsdance', 'switch 3, move swordsdance');
			assert.equal(bench.hp, bench.maxhp);
			battle.makeChoices('move swordsdance, move swordsdance', 'move swordsdance, move swordsdance');
			assert(bench.hp < bench.maxhp, battle.log.slice(-35).join("\n")); assert(!slot.futuremove);
		});
		it(form + ' skips the rest of the release turn and the next turn before rebuilding Ill Omen', () => {
			const [p, t] = setup(form);
			const other = battle.p2.active[1];
			for (let i = 0; i < 3; i++) hit(p, t, 'bite');
			assert.equal(t.side.slotConditions[t.position].futuremove.moveData.basePower, 60);
			assert(p.volatiles.illomencooling);
			hit(p, other, 'slash');
			assert(!p.volatiles.illomencharge);
			battle.turn++;
			hit(p, other, 'slash');
			assert(!p.volatiles.illomencharge);
			battle.turn++;
			hit(p, other, 'slash');
			assert(p.volatiles.illomencharge);
		});
		it(form + ' upgrades its own existing disaster on fainting at the original deadline', () => {
			const [p, t] = setup(form);
			t.addVolatile('embargo');
			for (let i = 0; i < 3; i++) hit(p, t, 'bite');
			assert.equal(t.volatiles.embargo.duration, 5);
			const slot = t.side.slotConditions[t.position], pending = slot.futuremove;
			const turn = pending.endingTurn;
			p.faint(t); battle.faintMessages();
			assert.equal(slot.futuremove, pending); assert.equal(pending.endingTurn, turn);
			assert.equal(pending.moveData.basePower, 100); assert.equal(pending.moveData.category, category);
			const hp = t.hp;
			battle.turn = turn;
			battle.singleEvent('Residual', Dex.conditions.get('futuremove'), pending, t);
			assert(t.hp < hp); assert(!slot.futuremove);
		});
	}
	it('Omen Edge uses Disaster Call’s defense choice without Dragon bonuses for physical bites and slices', () => {
		const [p, t] = setup('absolmegaz');
		t.setType('Dragon'); t.boosts.def = 4; t.boosts.spd = -2;
		for (const id of ['bite', 'slash', 'darkpulse']) {
			const move = Dex.getActiveMove(id);
			battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, p, t, move, move);
			if (id === 'darkpulse') { assert(!move.overrideDefensiveStat); continue; }
			assert.equal(move.overrideDefensiveStat, 'spd');
			assert.equal(t.runEffectiveness(move), 0);
			assert.equal(battle.runEvent('ModifyDamage', p, t, move, 1000), 1000);
		}
	});
	for (const [form, move, charge, ready] of [
		['meowsticmmega', 'psychic', 'wardcharge', 'wardready'],
		['meowsticfmega', 'psyshock', 'fracturecharge', 'fractureready'],
		['flygonmegaz', 'boomburst', 'seismiccharge', 'seismicready'],
		['greninjamega', 'watershuriken', 'mistcharge', 'mistready'],
	]) {
		it(form + ' banks pressure, counts a blocked or multihit move correctly, and releases once', () => {
			const [p, t, ally] = setup(form);
			p.hp = ally.hp = 8000;
			t.addVolatile('protect');
			hit(p, t, form === 'greninjamega' ? 'waterpulse' : move);
			assert(!p.volatiles[charge]);
			t.removeVolatile('protect');
			hit(p, t, move);
			assert(p.volatiles[charge]);
			assert.equal(p.hp, 9000);
			assert(!p.volatiles[ready]);
			hit(p, t, move);
			assert(p.volatiles[ready]);
			battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
			assert.equal(p.getSwitchRequestData().bankedPressure, 2);
			battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
			assert(p.volatiles[ready]);
			const hp = p.hp, allyHP = ally.hp;
			if (form === 'meowsticmmega') {
				battle.boost({ spa: -1 }, p, t, Dex.moves.get('confide'));
				assert.equal(p.boosts.spa, 0);
			}
			if (form === 'meowsticfmega') {
				const psychic = Dex.getActiveMove('psyshock');
				battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, p, t, psychic, psychic);
				assert(psychic.ignorePositiveDefensive);
				for (const screen of ['lightscreen', 'auroraveil']) t.side.addSideCondition(screen, t);
			}
			if (form === 'flygonmegaz') for (const id of ['reflect', 'lightscreen', 'auroraveil']) t.side.addSideCondition(id, t);
			if (form === 'greninjamega') {
				assert(!p.hasAbility('technician'));
				p.boosts.spa = -2;
				p.boosts.spe = 1;
			}
			hit(p, t, move);
			assert(!p.volatiles[charge] && !p.volatiles[ready]);
			if (form === 'meowsticmmega') {
				assert.equal(p.hp, hp + 2000);
				assert.equal(ally.hp, allyHP + 2000);
				assert.equal(p.side.sideConditions.reflect.duration, 3);
			}
			if (form === 'meowsticfmega') {
				assert.deepEqual([t.boosts.def, t.boosts.spd], [-1, -1]);
				assert(!t.side.getSideCondition('lightscreen') && !t.side.getSideCondition('auroraveil'));
			}
			if (form === 'flygonmegaz') for (const id of ['reflect', 'lightscreen', 'auroraveil']) assert(!t.side.getSideCondition(id));
			if (form === 'greninjamega') {
				assert.equal(p.boosts.spa, 0);
				assert.equal(p.boosts.spe, 1);
			}
		});
	}
	for (const form of ['emboarmega', 'emboarmegareborn', 'emboarmegaego']) {
		it(form + ' banks Heat and burns after Close Combat without repairing its drops', () => {
			const [p, t] = setup(form);
			assert(!p.hasAbility('magmaarmor'));
			assert(p.hasAbility('flamebody'));
			assert.deepEqual(p.getPassives(), ['ultraego']);
			t.addVolatile('protect');
			hit(p, t, 'ember');
			t.removeVolatile('protect');
			assert(!p.volatiles.forgecharge);
			hit(p, t, 'ember', { multihit: 3 });
			assert(p.volatiles.forgecharge);
			hit(p, t, 'ember');
			hit(p, t, 'tackle');
			assert(p.volatiles.forgeready);
			battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
			battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
			assert(p.volatiles.forgeready);
			p.boosts.def = -1;
			p.boosts.spd = 2;
			const { atk, spa } = p.boosts;
			hit(p, t, 'closecombat');
			assert.equal(t.status, 'brn');
			assert.equal(p.boosts.def, -2);
			assert.equal(p.boosts.spd, 1);
			assert.equal(p.boosts.atk, atk);
			assert.equal(p.boosts.spa, spa);
			assert(p.volatiles.furnacecooling);
			assert(!p.volatiles.forgeready && !p.volatiles.forgecharge);
		});
	}
	it('Heat Wave readies Meltdown in doubles but only burns one foe on release', () => {
		const [p, t] = setup('emboarmega');
		hit(p, t, 'heatwave');
		assert(p.volatiles.forgeready);
		assert(battle.p2.active.every(foe => !foe.status));
		hit(p, t, 'heatwave');
		assert.equal(battle.p2.active.filter(foe => foe.status === 'brn').length, 1);
		assert(p.volatiles.furnacecooling && !p.volatiles.forgeready);
		hit(p, t, 'heatwave');
		assert(!p.volatiles.forgecharge && !p.volatiles.forgeready);
	});
	it('Meltdown breaks screens and lowers Defense once on a burned target', () => {
		const [p, t] = setup('emboarmega');
		t.setStatus('brn', p);
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) assert(t.side.addSideCondition(id, t));
		for (const id of ['closecombat', 'aurasphere']) {
			assert.equal(battle.runEvent('BasePower', p, t, Dex.getActiveMove(id), 100), 110);
		}
		assert.equal(battle.runEvent('BasePower', p, t, Dex.getActiveMove('ember'), 100), 100);
		hit(p, t, 'heatwave');
		t.addVolatile('protect');
		hit(p, t, 'ember');
		t.removeVolatile('protect');
		assert(p.volatiles.forgeready);
		hit(p, t, 'ember', { multihit: 3 });
		assert.equal(t.boosts.def, -1);
		for (const id of ['reflect', 'lightscreen', 'auroraveil']) assert(!t.side.getSideCondition(id));
		assert(p.volatiles.furnacecooling);
	});
	it('a fresh burn from the release move itself does not also shatter screens', () => {
		const [p, t] = setup('emboarmega');
		hit(p, t, 'heatwave');
		assert(t.side.addSideCondition('reflect', t));
		hit(p, t, 'ember', { secondaries: [{ chance: 100, status: 'brn' }] });
		assert.equal(t.status, 'brn');
		assert.equal(t.boosts.def, 0);
		assert(t.side.getSideCondition('reflect'));
	});
	it('Cooling doubles contact burns without bypassing Cold Eclipse', () => {
		const [p, t] = setup('emboarmega');
		p.addVolatile('furnacecooling');
		const rolls = [];
		battle.randomChance = (n, d) => { if (d === 10) rolls.push(n); return false; };
		for (const field of ['', 'volcanicterrain', 'coldeclipseterrain']) {
			battle.field.terrain = field;
			hit(t, p, 'tackle');
		}
		assert.deepEqual(rolls, [6, 10]);
	});
	it('Heat halves then prevents recoil, allows phazing and cools for one turn', () => {
		const [p, t] = setup('emboarmega');
		hit(p, t, 'ember');
		assert(battle.runEvent('DragOut', p, t, Dex.getActiveMove('roar')));
		assert(p.volatiles.forgecharge);
		const hp = t.hp;
		hit(p, t, 'flareblitz');
		const recoil = battle.actions.calcRecoilDamage(hp - t.hp, p.lastMoveUsed, p);
		assert.equal(p.maxhp - p.hp, battle.modify(recoil, 0.5));
		assert(p.volatiles.forgeready);
		assert(battle.runEvent('DragOut', p, t, Dex.getActiveMove('roar')));
		const before = p.hp;
		hit(p, t, 'flareblitz');
		assert.equal(p.hp, before);
		assert(p.volatiles.furnacecooling && !p.volatiles.forgeready);
		battle.makeChoices('move swordsdance, move swordsdance', 'move swordsdance, move swordsdance');
		assert(p.volatiles.furnacecooling);
		battle.makeChoices('move swordsdance, move swordsdance', 'move swordsdance, move swordsdance');
		assert(!p.volatiles.furnacecooling);
	});
	it('Salamence banks Dragon first, ignores repeat Dragon hits and readies on Aerilate', () => {
		const [p, t] = setup('salamencemega');
		hit(p, t, 'dragonclaw');
		hit(p, t, 'dragonclaw');
		assert(p.volatiles.jetstreamdragoncharge);
		assert(!p.volatiles.jetstreamready);
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		assert(p.volatiles.jetstreamdragoncharge);
		hit(p, t, 'tackle', { multihit: 2 });
		assert(!p.volatiles.jetstreamdragoncharge);
		assert(p.volatiles.jetstreamready);
		hit(p, t, 'dragonclaw');
		assert.equal(p.side.sideConditions.tailwind.duration, 2);
	});
	it('Salamence banks its Flying then Dragon sequence and starts two turns of Tailwind', () => {
		const [p, t, ally] = setup('salamencemega');
		assert(p.hasAbility('intimidate'));
		assert(!p.hasAbility('innerfocus'));
		assert.equal(t.boosts.atk, -1);
		assert.deepEqual(p.getPassives(), ['aerilate']);
		assert(p.addVolatile('flinch', t));
		p.removeVolatile('flinch');
		hit(p, t, 'airslash');
		assert.equal(t.boosts.spe, 0);
		assert(p.volatiles.jetstreamcharge);
		hit(p, ally, 'dragonclaw');
		assert(!p.volatiles.jetstreamready);
		hit(p, t, 'tackle', { multihit: 2 });
		assert(p.volatiles.jetstreamcharge);
		hit(p, t, 'airslash');
		assert(!p.volatiles.jetstreamready);
		assert.equal(t.boosts.spe, 0);
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		assert(p.volatiles.jetstreamcharge);
		t.addVolatile('substitute');
		hit(p, t, 'dragonclaw', { damage: 10 });
		assert(!p.volatiles.jetstreamready);
		t.removeVolatile('substitute');
		hit(p, t, 'dragonclaw');
		assert(p.volatiles.jetstreamready);
		p.side.addSideCondition('tailwind', p);
		const duration = p.side.sideConditions.tailwind.duration;
		const stages = p.foes().map(foe => foe.boosts.atk);
		hit(p, t, 'airslash');
		assert.equal(p.side.sideConditions.tailwind.duration, duration);
		assert.deepEqual(p.foes().map(foe => foe.boosts.atk), stages.map(stage => stage - 1));
		assert(!p.volatiles.jetstreamready);
		p.side.removeSideCondition('tailwind');
		hit(p, t, 'dragonclaw');
		hit(p, t, 'airslash');
		hit(p, t, 'airslash');
		assert.equal(p.side.sideConditions.tailwind.duration, 2);
		assert(!p.volatiles.jetstreamready);
		for (let turn = 0; turn < 2; turn++) {
			battle.makeChoices('move swordsdance, move swordsdance', 'move swordsdance, move swordsdance');
		}
		assert(!p.side.getSideCondition('tailwind'));
	});
	for (const [terrain, turns] of [['mountainterrain', 6], ['snowymountainterrain', 6], ['volcanictopterrain', 6], ['skyterrain', 8], ['', 0]]) {
		it('Jetstream preserves existing Tailwind and restores eligible winds on ' + (terrain || 'neutral ground'), () => {
			const [p, t] = setup('salamencemega');
			if (terrain) battle.field.setTerrain(terrain, p);
			p.side.addSideCondition('tailwind', p, Dex.moves.get('tailwind'));
			p.side.sideConditions.tailwind.duration = 1;
			battle.field.setWeather('sunnyday', p, Dex.moves.get('sunnyday'));
			hit(p, t, 'dragonclaw');
			hit(p, t, 'airslash');
			assert(p.volatiles.jetstreamready);
			assert.equal(battle.field.weather, 'sunnyday');
			const atk = t.boosts.atk;
			const start = battle.log.length;
			hit(p, t, 'dragonclaw');
			assert.equal(p.side.sideConditions.tailwind.duration, 1);
			assert.equal(t.boosts.atk, atk - 1);
			assert(!battle.log.slice(start).some(line => line.startsWith('|-sidestart|')));
			assert.equal(battle.field.weather, turns ? 'deltastream' : 'sunnyday');
			if (turns) assert.equal(battle.field.weatherState.duration, turns);
			assert(!p.volatiles.jetstreamready);
		});
		it('Jetstream gives two turns of Tailwind and the field weather on ' + (terrain || 'neutral ground'), () => {
			const [p, t] = setup('salamencemega');
			if (terrain) battle.field.setTerrain(terrain, p);
			hit(p, t, 'airslash');
			hit(p, t, 'dragonclaw');
			assert(p.volatiles.jetstreamready);
			assert(!battle.field.weather);
			hit(p, t, 'airslash');
			assert.equal(p.side.sideConditions.tailwind.duration, 2);
			assert(battle.log.some(line => line.includes('move: Tailwind|[turns] 2')));
			assert.equal(battle.field.weather, turns ? 'deltastream' : '');
			if (turns) assert.equal(battle.field.weatherState.duration, turns);
			assert.equal(p.getStat('atk'), p.storedStats.atk);
			assert.equal(p.getStat('spd'), p.storedStats.spd);
			assert(!p.volatiles.jetstreamready);
		});
	}
	it('Aftershock Guard works without screens, covers a whole move, and is cleared on exit', () => {
		const [p, t, ally] = setup('flygonmegaz');
		function charge() {
			hit(p, t, 'hypervoice');
			assert(p.volatiles.seismicready);
			hit(p, t, 'hypervoice');
			assert(p.volatiles.aftershockguard);
		}
		charge();
		charge();
		const strike = { damage: 100, multihit: 3 };
		hit(ally, p, 'tackle', { damage: 100 });
		assert(p.volatiles.aftershockguard);
		p.addVolatile('protect');
		hit(t, p, 'tackle', strike);
		assert(p.volatiles.aftershockguard);
		p.removeVolatile('protect');
		const before = p.hp;
		hit(t, p, 'tackle', strike);
		assert.equal(before - p.hp, 225);
		assert(!p.volatiles.aftershockguard);
		hit(t, p, 'tackle', { damage: 100 });
		assert.equal(before - p.hp, 325);
		charge();
		hit(p, t, 'hypervoice');
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		assert(p.volatiles.seismicready);
		assert(!p.volatiles.aftershockguard);
	});
	it('Chesnaught needs two successful blocks before its Grass or Fighting hit sets Reflect', () => {
		const [p, t] = setup('chesnaughtmega');
		p.hp = 8000;
		hit(p, t, 'seedbomb');
		assert(!p.volatiles.bastioncharge);
		for (const [shield, stage] of [['spikyshield', 'bastioncharge'], ['protect', 'bastionready']]) {
			p.addVolatile(shield, p, Dex.moves.get(shield));
			hit(t, p, 'tackle');
			assert(p.volatiles[stage]);
			p.removeVolatile(shield);
		}
		assert.equal(p.hp, 9000);
		hit(p, t, 'tackle');
		assert(p.volatiles.bastionready);
		hit(p, t, 'seedbomb');
		assert(!p.volatiles.bastionready);
		assert.equal(p.side.sideConditions.reflect.duration, 3);
	});
	it('validates all coverage grants and Alakazam removals for base and Mega forms', () => {
		for (const format of ['gen9nofieldsinglesgame', 'gen9dragonsden']) {
			const validator = TeamValidator.get(format);
			for (const form of ['alakazam', 'alakazammega']) {
				const species = Dex.species.get(form);
				assert.deepEqual(species.types, ['Psychic']);
				for (const move of ['darkpulse', 'snarl']) assert(validator.checkCanLearn(Dex.moves.get(move), species));
				assert.equal(validator.checkCanLearn(Dex.moves.get('psychic'), species), null);
			}
			for (const [form, moves] of [['aurorus', ['dazzlinggleam', 'moonblast']], ['tyrantrum', ['hardpress']]]) {
				for (const id of [form, form + 'mega']) for (const move of moves) {
					assert.equal(validator.checkCanLearn(Dex.moves.get(move), Dex.species.get(id)), null);
				}
			}
		}
	});
});
