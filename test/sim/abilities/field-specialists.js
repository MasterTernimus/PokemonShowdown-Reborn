'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');
describe('Field specialists', () => {
	let b;
	const dummy = { species: 'Mew', ability: 'No Ability', moves: ['splash', 'tackle'] };
	function start(species, ability, item = '', doubles = false) {
		b = common.createBattle({ formatid: doubles ? 'gen9nofielddoublesbattle' : 'gen9nofieldsinglesgame' }, [
			[{ species, item, ability, moves: ['watergun', 'shadowball', 'rockblast', 'baddybad'] }, dummy, dummy], [dummy, dummy, dummy],
		]);
		b.makeChoices('team 123', 'team 123');
		for (const s of b.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 4000;
		b.randomChance = (n, d) => n >= d;
		return [b.p1.active[0], b.p2.active[0]];
	}
	afterEach(() => { b?.destroy(); b = null; });
	it('evolves Umbreon into the Perfect slot', () => {
		const [p] = start('Umbreon', 'Defiant', 'Umbreonite');
		assert(p.canMegaEvo);
		b.makeChoices('move 2 mega', 'move 1');
		assert.equal(p.species.id, 'umbreonperfect');
		assert.equal(p.species.bst, Dex.species.get('umbreon').bst + 100);
		assert.deepEqual(p.getTypes(), ['Dark', 'Ghost']);
		assert.equal(p.ability, 'eclipsemirror');
		assert(p.hasAbility('magicbounce'));
		assert.deepEqual(p.getPassives(), ['innerfocus']);
		const foe = b.p2.active[0];
		p.boosts.def = -2;
		p.boosts.spd = -1;
		p.boosts.spa = -1;
		b.actions.runMove('stealthrock', foe, 1, { externalMove: true });
		assert.equal(p.boosts.def, 0);
		assert.equal(p.boosts.spd, 0);
		assert.equal(p.boosts.spa, -1);
		p.boosts.def = 2;
		p.boosts.spd = -1;
		b.actions.runMove('taunt', foe, 1, { externalMove: true });
		assert(foe.volatiles.taunt);
		assert.equal(p.boosts.def, 2);
		assert.equal(p.boosts.spd, 0);
		assert(!p.side.sideConditions.stealthrock);
		assert(foe.side.sideConditions.stealthrock);
		assert(!p.addVolatile('flinch', foe));
	});
	for (const doubles of [false, true]) {
		it('upgrades Baddy Bad without refreshing active screens ' + (doubles ? 'in doubles' : 'in singles'), () => {
			const [p] = start('Umbreon', 'Defiant', 'Umbreonite', doubles);
			const pp = p.moveSlots[3].pp;
			const use = mega => b.makeChoices('move 4' + (mega ? ' mega' : '') + (doubles ? ' 1, move 1' : ''),
				doubles ? 'move 1, move 1' : 'move 1');
			use(true);
			assert(b.log.some(line => line.includes('|Midnight Reflection|')), b.log.slice(-14).join(' '));
			assert.equal(p.side.sideConditions.reflect.duration, 4);
			assert(!p.side.sideConditions.lightscreen);
			use(false);
			assert.equal(p.side.sideConditions.reflect.duration, 3);
			assert.equal(p.side.sideConditions.lightscreen.duration, 4);
			use(false);
			assert.equal(p.side.sideConditions.reflect.duration, 2);
			assert.equal(p.side.sideConditions.lightscreen.duration, 3);
			assert.equal(p.moveSlots[3].pp, pp - 3);
		});
	}
	it('cannot build a screen into Protect', () => {
		const [p, q] = start('Umbreon', 'Defiant', 'Umbreonite');
		b.actions.runMegaEvo(p);
		q.addVolatile('protect', q);
		b.actions.runMove('baddybad', p, 1);
		assert(!p.side.sideConditions.reflect);
		assert(!p.side.sideConditions.lightscreen);
		assert.equal(q.hp, q.maxhp);
	});
	it('keeps regular Baddy Bad unchanged', () => {
		const [p] = start('Umbreon', 'Defiant');
		const base = Dex.moves.get('baddybad');
		assert.equal(base.basePower, 80);
		assert.equal(base.accuracy, 95);
		b.randomChance = () => true;
		b.makeChoices('move 4', 'move 1');
		b.makeChoices('move 4', 'move 1');
		assert(p.side.sideConditions.reflect);
		assert(!p.side.sideConditions.lightscreen);
	});
	for (const [species, ability] of [['Octillery', 'Sniper'], ['Clawitzer', 'Maximum Output'], ['Clawitzer-Mega', 'Heavy Artillery']]) {
		it(species + ' uses only its own damage reduction', () => {
			const [p, q] = start(species, ability);
			assert.equal(b.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), ability === 'Heavy Artillery' ? 100 : 90);
		});
	}
	for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
		it(format + ' accepts Shadow Ball and rejects Moonblast and the retired event', () => {
			const validator = TeamValidator.get(format + '@@@Obtainable Abilities,Obtainable Moves');
			const validate = (ability, move) => validator.validateSet({
				species: 'Umbreon', ability, item: 'Umbreonite', moves: [move],
				nature: 'Calm', level: 100, evs: { hp: 252, spd: 252, def: 4 },
			});
			assert.equal(validate('Defiant', 'Shadow Ball'), null);
			assert.equal(validate('Defiant', 'Baddy Bad'), null);
			assert(validate('Defiant', 'Moonblast')?.some(msg => msg.includes('Moonblast')));
			assert(validate('Ascendance', 'Shadow Ball')?.some(msg => msg.includes('Ascendance')));
			assert(validate('Defiant', 'Radiant Assault')?.some(msg => msg.includes('Radiant Assault')));
		});
	}
	it('supports recovery on every trim', () => {
		for (const name of Dex.species.get('furfrou').formeOrder) {
			assert(Dex.species.getMovePool(Dex.species.get(name).id).has('morningsun'), name);
		}
	});
	it('clears hazards once', () => {
		const [p, q] = start('Hippowdon', 'Dune Keeper');
		for (const expected of [false, true]) {
			p.side.addSideCondition('spikes', q);
			b.actions.runMove('earthquake', p, 1, { externalMove: true });
			assert.equal(!!p.side.sideConditions.spikes, expected, b.log.slice(-8).join(' '));
		}
	});
	it('places Web only on a successful hit', () => {
		const [p, q] = start('Masquerain', 'Silk Spinner');
		b.actions.runMove('strugglebug', p, 1, { externalMove: true });
		assert(q.side.sideConditions.stickyweb);
		q.side.removeSideCondition('stickyweb');
		b.actions.runMove('strugglebug', p, 1, { externalMove: true });
		assert(!q.side.sideConditions.stickyweb);
	});
	it('draws Water and punishes contact', () => {
		const [p, q] = start('Maractus', 'Oasis Thorns', '', true);
		b.actions.runMove('watergun', q, 2, { externalMove: true });
		assert.equal(p.boosts.spa, 1);
		assert.equal(p.boosts.atk, 1);
		b.actions.runMove('tackle', q, 1);
		assert.equal(q.hp, 3500);
		b.actions.runMove('hypervoice', p, 1, { externalMove: true });
		const move = Dex.getActiveMove('hypervoice');
		b.runEvent('ModifyType', p, q, move, move);
		assert.equal(move.type, 'Grass');
	});
	it('does not auto-poison full Speed targets', () => {
		const [p, q] = start('Dragalge-Mega', 'Toxic Renewal');
		b.actions.runMove('acidspray', p, 1, { externalMove: true });
		assert(!q.status, b.log.slice(-10).join(' '));
		q.boosts.spe = -1;
		b.actions.runMove('acidspray', p, 1, { externalMove: true });
		assert.equal(q.status, 'psn');
	});
	it('alternates types and heals only once per hit sequence', () => {
		const [p] = start('Barbaracle-Mega', 'Sevenfold Grip');
		p.hp = 2000;
		b.actions.runMove('watergun', p, 1, { externalMove: true });
		b.actions.runMove('rockthrow', p, 1, { externalMove: true });
		assert.equal(p.hp, 2500);
		b.actions.runMove('rockthrow', p, 1, { externalMove: true });
		assert.equal(p.hp, 2500);
	});
	it('lowers Speed once per target', () => {
		const [p, q] = start('Barbaracle', 'Riptide Grip', '', true);
		b.actions.runMove('surf', p, 1, { externalMove: true });
		for (const foe of q.side.active) assert.equal(foe.boosts.spe, -1);
		assert.equal(p.side.active[1].boosts.spe, 0);
	});
	it('disables the last move', () => {
		const [p, q] = start('Espathra', 'Transfixing Gaze');
		b.actions.runMove('tackle', q, 1);
		b.actions.runMove('confusion', p, 1, { externalMove: true });
		assert.equal(q.volatiles.disable.duration, 2);
	});
});
