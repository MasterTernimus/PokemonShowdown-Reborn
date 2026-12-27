'use strict';

const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
const { revise } = require('../../../dist/data/revisions');
const { voiceFaint } = require('../../../dist/data/borrowed-voices');
const { igniteSmileField } = require('../../../dist/data/pride-if');

describe('Family field rules', () => {
	let b;
	const mon = (species, ability, ...moves) => ({ species, ability, moves: [...moves, 'splash'] });
	const foe = mon('Mew', 'No Ability', 'tackle');
	const heart = mon('Banette', 'Patchwork Heart', 'mimic');
	const claw = mon('Ariados', 'Crimson Scorpion', 'pinmissile');
	const king = mon('Tyrantrum', 'Colourless King', 'snarl');
	const court = [king, mon('Watchog', 'Loyal Attendant', 'fakeout'),
		mon('Froslass', 'Frozen Promise'), mon('Ninjask', 'Azure Flash')];
	function setup(team, field, doubles = false) {
		b = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [team, [foe, foe, foe]]);
		for (const p of b.sides.flatMap(s => s.pokemon)) {
			p.maxhp = p.baseMaxhp = 2000;
			p.hp = 1600;
		}
		if (field) b.field.startTerrain(field);
		return [b.p1.active[0], b.p2.active[0], b.p1.pokemon[1]];
	}
	function hit(p, q, id) {
		b.actions.useMove(Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }), p, { target: q });
		b.clearActiveMove();
		return p.lastMoveUsed;
	}
	afterEach(() => { b?.destroy(); b = null; });

	for (const field of ['forestterrain', 'grassyterrain', 'superheatedterrain', 'flowergarden3']) {
		it('respects Water Sport and ignites ' + field, () => {
			const [p] = setup([mon('Heatmor', 'World in Ashes')], field);
			b.field.addPseudoWeather('watersport', p);
			igniteSmileField(p, p.getAbility());
			assert.equal(b.field.terrain, field);
			b.field.removePseudoWeather('watersport');
			igniteSmileField(p, p.getAbility());
			assert.equal(b.field.terrain, 'burningterrain');
		});
	}
	for (const doubles of [false, true]) {
		const mode = doubles ? 'doubles' : 'singles';
		it('retains three Revisions and clears drops once in New World ' + mode, () => {
			const [p, q] = setup([mon('Hypno', "Witch's Counsel"), foe], 'newworldterrain', doubles);
			p.boosts.def = -2;
			b.turn++;
			revise(p, 5);
			hit(p, q, 'tackle');
			assert.equal(p.boosts.def, 0);
			assert.equal(p.side.revisions.count, 3);
			b.turn++;
			revise(p, 2);
			hit(p, q, 'tackle');
			assert.equal(p.side.revisions.count, 2);
		});
		it('offers two private copy choices and pays out once in New World ' + mode, () => {
			const [p, q] = setup([heart, claw], 'newworldterrain', doubles);
			q.m.voiceAttack = 'watergun';
			voiceFaint(q);
			assert.equal(p.side.voices.pages, 2);
			q.m.voiceAttack = 'ember';
			voiceFaint(q);
			assert.deepEqual(p.getMoveRequestData().voiceOptions.map(v => v.move), ['Ember', 'Water Gun']);
			b.makeChoices(doubles ? 'move 1 previous 1, move splash' : 'move 1 previous',
				doubles ? 'move splash, move splash' : 'move splash');
			assert.equal(p.lastMoveUsed.type, 'Water');
			assert.equal(p.side.voices.pages, 1);
			assert(!p.m.voiceSelection);
		});
	}
	for (const species of ['Ariados', 'Ariados-Mega', 'Scolipede', 'Scolipede-Mega', 'Scolipede-Azzy', 'Scolipede-Mega-Azzy']) {
		it('does not stack the partner bonus with a crit item for ' + species, () => {
			const [p, q, ally] = setup([heart, mon(species, species.startsWith('Scolipede-Mega') ? 'Crimson Bastion' : species.includes('-Mega') ?
				Dex.species.get(species).abilities[0] : 'Crimson Scorpion', 'pinmissile')], null, true);
			hit(p, q, 'tackle');
			const ratio = () => b.runEvent('ModifyCritRatio', ally, q, Dex.getActiveMove('hellssnipe'), 2);
			assert.equal(ratio(), 3);
			for (const item of ['razorclaw', 'scopelens', 'razorfang']) {
				ally.setItem(item);
				assert.equal(ratio(), 3, item);
			}
			assert.equal(hit(ally, q, 'pinmissile').name, 'Hell’s Snipe');
		});
	}
	it('keeps both Mega Banette and the Scorpion in the same book', () => {
		const [p, q] = setup([mon('Banette-Mega', 'Cursed Marionette', 'mimic'), claw]);
		q.m.voiceAttack = 'ember';
		voiceFaint(q);
		assert.equal(p.side.voices.pages, 1);
		assert.equal(hit(p, q, 'mimic').type, 'Fire');
	});
	it('crowns a lead over a King’s Rock holder', () => {
		const [p] = setup([king, { ...foe, item: 'King’s Rock' }, foe, foe]);
		const rule = Dex.formats.get('assignroles');
		rule.onBattleStart.call(b);
		assert.equal(p.Role, 'King');
		assert.equal(p.side.pokemon.filter(m => m.Role === 'King').length, 1);
	});
	it('halves the guard cost on Chess Board without guaranteeing survival', () => {
		const [p, q, maid] = setup(court, 'chessboardterrain', true);
		p.hp = 1;
		hit(q, p, 'tackle');
		assert.equal(p.hp, 0);
		assert.equal(maid.hp, 1350);
	});
	it('charges a single additional PP on Haunted', () => {
		const [p, q] = setup([mon('Drifblim', 'Shared Anguish')], 'hauntedterrain');
		q.moveSlots[0].id = 'watergun';
		const pp = q.moveSlots[0].pp;
		b.actions.runMove('watergun', q, 1);
		assert.equal(q.moveSlots[0].pp, pp - 2);
	});
	it('lets Mega Scolipede reconstruct a five-shot volley', () => {
		const [p, q, a] = setup([heart, mon('Scolipede-Mega', 'Crimson Bastion', 'pinmissile')], 'newworldterrain', true);
		p.side.voices.pages = 3;
		const move = hit(a, q, 'pinmissile');
		assert.equal(move.multihit, 5);
		assert(move.ignorePositiveDefensive);
		assert.equal(p.side.voices.pages, 1);
	});
	it('includes Divine Favor on Mega Falinks and keeps the native ability', () => {
		const [p, q] = setup([mon('Falinks-Mega', 'Phalanx Form', 'slash')]);
		assert.match(p.getAbility().desc, /Divine Favor/);
		assert(hit(p, q, 'slash').ignorePositiveDefensive);
	});
	it('heals and cures a burn with Mercy’s Debt', () => {
		const [p,, a] = setup([mon('Aromatisse', 'False Memories', 'healpulse'), foe], null, true);
		a.setStatus('brn');
		hit(p, a, 'healpulse');
		assert.equal(a.status, '');
		assert.equal(a.hp, a.maxhp);
	});
	it('checks the actual Great Fire weather lock and extra duration', () => {
		const [p, q] = setup([mon('Heatmor', 'World in Ashes')], 'volcanicterrain');
		for (let i = 0; i < 3; i++) {
			b.turn++;
			hit(p, q, 'ember');
		}
		assert.equal(p.side.sideConditions.greatfire.remaining, 4);
	});
	it('supports the new ordinary move slots', () => {
		const validator = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Moves, Obtainable Abilities');
		for (const set of [king, heart, claw, court[1], mon('Falinks', 'Divine Favor', 'slash'),
			mon('Beheeyem', 'Predestined End', 'futuresight'), mon('Forretress', 'Perfect Construction', 'flashcannon')]) {
			assert.equal(validator.validateTeam([{ ...set, moves: set.moves.slice(0, 1) }]), null, set.species);
		}
	});
});
