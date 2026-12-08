'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const {Dex, TeamValidator} = require('../../../dist/sim');

describe('Signature pressure and roster updates', () => {
	let battle;
	afterEach(() => { battle?.destroy(); battle = null; });
	function setup(form) {
		const species = Dex.species.get(form);
		const filler = {species: 'Mew', ability: 'No Ability', moves: ['swordsdance']};
		battle = common.createBattle({gameType: 'doubles'}, [
			[{species: species.battleOnly || species.baseSpecies, moves: ['swordsdance']}, filler, filler], [filler, filler],
		]);
		const [p, ally] = battle.p1.active;
		p.formeChange(form, Dex.items.get(species.requiredItem), true);
		for (const side of battle.sides) for (const mon of side.pokemon) mon.hp = mon.maxhp = mon.baseMaxhp = 16000;
		return [p, battle.p2.active[0], ally];
	}
	function hit(p, t, id, extra = {}) {
		const move = Object.assign(Dex.getActiveMove(id), {accuracy: true, willCrit: false, secondaries: null}, extra);
		battle.actions.useMove(move, p, {target: t});
		battle.clearActiveMove();
	}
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
			}
			if (form === 'meowsticfmega') assert.equal(t.boosts.def, -1);
			if (form === 'flygonmegaz') for (const id of ['reflect', 'lightscreen', 'auroraveil']) assert(!t.side.getSideCondition(id));
			if (form === 'greninjamega') {
				assert.equal(p.boosts.spa, 0);
				assert.equal(p.boosts.spe, 1);
			}
		});
	}
	it('Aftershock Guard works without screens, covers a whole move, and is cleared on exit', () => {
		const [p, t, ally] = setup('flygonmegaz');
		function charge() {
			for (let i = 0; i < 3; i++) hit(p, t, 'hypervoice');
			assert(p.volatiles.aftershockguard);
		}
		charge();
		charge();
		const strike = {damage: 100, multihit: 3};
		hit(ally, p, 'tackle', {damage: 100});
		assert(p.volatiles.aftershockguard);
		p.addVolatile('protect');
		hit(t, p, 'tackle', strike);
		assert(p.volatiles.aftershockguard);
		p.removeVolatile('protect');
		const before = p.hp;
		hit(t, p, 'tackle', strike);
		assert.equal(before - p.hp, 225);
		assert(!p.volatiles.aftershockguard);
		hit(t, p, 'tackle', {damage: 100});
		assert.equal(before - p.hp, 325);
		charge();
		hit(p, t, 'hypervoice');
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		battle.makeChoices('switch 3, move swordsdance', 'move swordsdance, move swordsdance');
		assert(p.volatiles.seismiccharge);
		assert(!p.volatiles.aftershockguard);
	});
	it('Chesnaught needs two successful blocks before its Grass or Fighting hit sets Reflect', () => {
		const [p, t] = setup('chesnaughtmega');
		p.hp = 8000;
		hit(p, t, 'seedbomb');
		assert(!p.volatiles.bastioncharge);
		for (const [shield, stage] of [['spikyshield','bastioncharge'], ['protect','bastionready']]) {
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
			for (const form of ['alakazam','alakazammega']) {
				const species = Dex.species.get(form);
				assert.deepEqual(species.types, ['Psychic']);
				for (const move of ['darkpulse','snarl']) assert(validator.checkCanLearn(Dex.moves.get(move), species));
				assert.equal(validator.checkCanLearn(Dex.moves.get('psychic'), species), null);
			}
			for (const [form, moves] of [['aurorus',['dazzlinggleam','moonblast']], ['tyrantrum',['hardpress']]]) {
				for (const id of [form, form + 'mega']) for (const move of moves) {
					assert.equal(validator.checkCanLearn(Dex.moves.get(move), Dex.species.get(id)), null);
				}
			}
		}
	});
});
