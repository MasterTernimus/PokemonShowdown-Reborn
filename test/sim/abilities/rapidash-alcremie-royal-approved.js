'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
const mon = (
	species = 'Mew',
	ability = 'No Ability',
	moves = ['splash', 'tackle', 'decorate', 'protect']
) => ({ species, ability, moves });
function setup(species, ability, mode = 'doubles') {
	battle = common.createBattle(
		{ formatid: mode === 'singles' ? 'gen9nofieldsinglesgame' : 'gen9nofielddoublesbattle' },
		[
			[mon(species, ability), mon()],
			[mon(), mon()],
		]
	);
	if (battle.requestState === 'teampreview') battle.makeChoices();
	for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 1000;
	return [battle.p1.active[0], battle.p1.active[1], battle.p2.active[0]];
}
function hit(p, q, id = 'tackle', extra = {}) {
	battle.actions.useMove(
		Object.assign(
			Dex.getActiveMove(id),
			{ accuracy: true, willCrit: false, secondaries: null },
			extra
		),
		p,
		{ target: q }
	);
}
describe('October Rapidash, Alcremie, royal and Mega Parasect additions', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('Racing Spirit absorbs Fire and permits opposing Speed drops', () => {
		const [p, , q] = setup('Rapidash', 'Flame Body');
		const hp = p.hp;
		hit(q, p, 'ember');
		assert.equal(p.hp, hp);
		assert(p.volatiles.flashfire);
		assert(p.trySetStatus('par', q));
		battle.boost({ spe: -1 }, p, q);
		assert.equal(p.boosts.spe, -1);
	});
	it('Racing Spirit prevents ordinary recoil but retains Struggle and Life Orb costs', () => {
		const [p, a, q] = setup('Rapidash', 'No Ability');
		p.addVolatile('gastroacid');
		hit(p, q, 'doubleedge');
		assert.equal(p.hp, 1000);
		hit(p, q, 'struggle');
		assert.equal(p.hp, 750);
		p.setItem('lifeorb');
		hit(p, q);
		assert.equal(p.hp, 650);
	});
	it('Racing Spirit copied active Limber does not double drops or cures', () => {
		const [p, a, q] = setup('Rapidash', 'Limber');
		battle.boost({ spe: -1 }, p, q);
		assert.equal(p.boosts.spe, 0);
		assert.deepEqual(p.getPassives(), ['racingspirit']);
	});
	for (const targetKind of ['self', 'ally', 'foe'])
		it('actual Decorate grants +2 only to chosen ' + targetKind, () => {
			const [p, a, q] = setup('Alcremie', 'Master Pâtissier'),
				t = targetKind === 'self' ? p : targetKind === 'ally' ? a : q;
			assert.equal(p.getMoves().find(m => m.id === 'decorate').target, 'normalOrSelf');
			hit(p, t, 'decorate');
			assert.equal(t.boosts.atk, 2);
			assert.equal(t.boosts.spa, 2);
			if (t !== p) assert.equal(p.boosts.atk, 0);
		});
	it('singles request accepts self Decorate and spends actual PP', () => {
		const [p] = setup('Alcremie', 'Master Pâtissier', 'singles');
		const pp = p.moveSlots[2].pp;
		battle.makeChoices('move decorate -1', 'move splash');
		assert.equal(p.boosts.atk, 2);
		assert.equal(p.moveSlots[2].pp, pp - 1);
	});
	it('suppressed Master Patissier loses self targeting and Aroma Veil', () => {
		const [p, a, q] = setup('Alcremie', 'Master Pâtissier');
		p.addVolatile('gastroacid');
		assert.equal(p.getMoves().find(m => m.id === 'decorate').target, 'normal');
		assert.equal(battle.getTarget(p, 'decorate', p.getLocOf(p)), null);
		hit(q, p, 'taunt');
		assert(p.volatiles.taunt);
	});
	it('Master Patissier protects adjacent ally from Taunt and keeps Sweet Veil', () => {
		const [p, a, q] = setup('Alcremie', 'Master Pâtissier');
		hit(q, a, 'taunt');
		assert(!a.volatiles.taunt);
		assert.deepEqual(p.getPassives(), ['sweetveil']);
		assert(!a.trySetStatus('slp', q));
	});
	it('Soothing Cream lowers contact attacker once after the entire multihit move', () => {
		const [p, a, q] = setup('Alcremie', 'Soothing Cream');
		hit(q, p, 'doublehit', { multihit: 3, damage: 20 });
		assert.equal(q.boosts.atk, -1);
		assert.equal(p.hp, 940);
	});
	for (const kind of ['special', 'substitute', 'ally', 'clearbody', 'suppressed'])
		it('Soothing Cream respects ' + kind, () => {
			const [p, a, q] = setup('Alcremie', 'Soothing Cream');
			if (kind === 'substitute') p.addVolatile('substitute');
			if (kind === 'clearbody') q.setAbility('Clear Body');
			if (kind === 'suppressed') p.addVolatile('gastroacid');
			const source = kind === 'ally' ? a : q;
			hit(source, p, kind === 'special' ? 'waterpulse' : 'tackle', { damage: 20 });
			assert.equal(source.boosts.atk, 0);
		});
	it('Soothing Cream retains full Ripen berry multiplier', () => {
		const [p] = setup('Alcremie', 'Soothing Cream');
		assert(p.hasAbility('ripen'));
		p.hp = 300;
		p.setItem('sitrusberry');
		p.eatItem();
		assert.equal(p.hp, 800);
	});
	for (const kind of ['self', 'ally'])
		it('Sweet Sanctuary protects ' + kind + ' defenses and keeps other stat changes', () => {
			const [p, a, q] = setup('Alcremie-Gmax', 'Sweet Sanctuary'),
				t = kind === 'self' ? p : a;
			battle.boost({ def: -1, spd: -1, spe: -1 }, t, q);
			assert.equal(t.boosts.def, 0);
			assert.equal(t.boosts.spd, 0);
			assert.equal(t.boosts.spe, -1);
			battle.boost({ def: -1, spd: -1 }, t, t);
			assert.equal(t.boosts.def, -1);
			assert.equal(t.boosts.spd, -1);
		});
	it('Sweet Sanctuary grants one Stamina heal and Defense boost each turn without Decorate healing', () => {
		const [p, a, q] = setup('Alcremie-Gmax', 'Sweet Sanctuary');
		// Stay above the Titan barrier threshold so both moves damage HP.
		p.hp = 900;
		hit(q, p, 'doublehit', { multihit: 2, damage: 100 });
		assert.equal(p.hp, 762);
		hit(q, p, 'tackle', { damage: 100 });
		assert.equal(p.hp, 662);
		assert.equal(p.boosts.def, 1);
		const hp = p.hp;
		hit(p, a, 'decorate');
		assert.equal(p.hp, hp);
		assert.deepEqual(p.getPassives(), ['friendguard']);
		assert(!p.hasAbility('ripen'));
	});
	it('Sweet Sanctuary allows Haze/Clear Smog, suppression and ordinary phazing', () => {
		const [p, a, q] = setup('Alcremie-Gmax', 'Sweet Sanctuary');
		p.boosts.def = 3;
		hit(q, p, 'haze');
		assert.equal(p.boosts.def, 0);
		p.boosts.def = 2;
		hit(q, p, 'clearsmog', { damage: 10 });
		assert.equal(p.boosts.def, 1);
		p.addVolatile('gastroacid');
		battle.boost({ def: -1, spd: -1 }, a, q);
		assert.equal(a.boosts.def, -1);
		assert.equal(a.boosts.spd, -1);
		assert.notEqual(battle.runEvent('DragOut', p, q, Dex.getActiveMove('roar')), false);
	});
	it('Royal Onslaught resolves old imports to one canonical selectable identity', () => {
		assert.equal(Dex.abilities.get("Patriarch's Wrath"), Dex.abilities.get('Royal Onslaught'));
		assert.equal(Dex.abilities.get('Royal Onslaught').name, 'Royal Onslaught');
		assert.equal(Dex.species.get('nidoking').abilities.H, 'Royal Onslaught');
		assert.equal(Dex.abilities.all().filter(a => a.name === 'Royal Onslaught').length, 1);
	});
	for (const field of ['', 'fairytaleterrain', 'psychicterrain'])
		it('only Rivalry reduces ally damage on Royal Aegis sets in ' + field, () => {
			const [p, a, q] = setup('Nidoqueen', 'Royal Aegis');
			battle.field.terrain = field;
			const move = Dex.getActiveMove('tackle');
			assert.equal(battle.runEvent('ModifyDamage', q, a, move, 100), 75);
			assert.equal(battle.runEvent('ModifyDamage', q, p, move, 100), 100);
			a.setAbility('Rivalry');
			assert.equal(battle.runEvent('ModifyDamage', q, p, move, 100), 75);
			p.addVolatile('gastroacid');
			assert.equal(battle.runEvent('ModifyDamage', q, a, move, 100), 75);
		});
	it('separate Friend Guard and Rivalry users protect each other once', () => {
		const [p, a, q] = setup('Nidoqueen', 'Royal Aegis');
		a.setAbility('Friend Guard');
		assert.equal(battle.runEvent('ModifyDamage', q, a, Dex.getActiveMove('tackle'), 100), 75);
		assert.equal(battle.runEvent('ModifyDamage', q, p, Dex.getActiveMove('tackle'), 100), 75);
	});
	it('Mega Parasect replaces Dry Skin with one full Mycelial Bond through form change', () => {
		const [p, a, q] = setup('Parasect', 'Parasitism');
		p.formeChange('Parasect-Mega', Dex.items.get('parasectite'), true);
		assert.deepEqual(p.getPassives(), ['mycelialbond']);
		assert.equal(
			p.ability,
			Dex.species
				.get('parasectmega')
				.abilities[0].toLowerCase()
				.replace(/[^a-z0-9]/g, '')
		);
		assert.equal(battle.runEvent('BasePower', q, p, Dex.getActiveMove('flamethrower'), 100), 125);
		a.setAbility('Mycelial Bond');
		hit(a, q);
		assert(battle.log.some(s => s.includes('|-hitcount|') && s.endsWith('|2')));
	});
	for (const ability of ['Corrosion', 'Digestive Sap', 'No Ability'])
		it('base Victreebel drains once under suppression with ' + ability, () => {
			const [p, a, q] = setup('Victreebel', ability);
			p.addVolatile('gastroacid');
			p.hp = 300;
			hit(p, q, 'sludgebomb', { damage: 60, multihit: 3 });
			assert.equal(p.hp, 360);
			hit(p, q, 'sludgebomb', { damage: 300, multihit: 2 });
			assert.equal(p.hp, 425);
			assert.deepEqual(p.getPassives(), ['digestivesap']);
		});
	for (const kind of ['healblock', 'ooze', 'substitute'])
		it('base Digestive Sap respects ' + kind, () => {
			const [p, a, q] = setup('Victreebel', 'Corrosion');
			p.hp = 300;
			if (kind === 'healblock') p.addVolatile('healblock');
			if (kind === 'ooze') q.setAbility('Liquid Ooze');
			if (kind === 'substitute') q.addVolatile('substitute');
			hit(p, q, 'sludgebomb', { damage: 60 });
			assert.equal(p.hp, kind === 'ooze' ? 280 : 300);
		});
	it('Corrosion lets base Victreebel damage and poison Steel', () => {
		const [p, a, q] = setup('Victreebel', 'Corrosion');
		q.setType('Steel');
		hit(p, q, 'sludgebomb', { damage: 60 });
		assert.equal(q.hp, 940);
		assert(q.trySetStatus('psn', p, Dex.moves.get('toxic')));
	});
	it('base Digestive Sap shares the healing cap across a spread move', () => {
		const [p, a, q] = setup('Victreebel', 'Corrosion');
		p.hp = 300;
		hit(p, q, 'sludgebomb', { target: 'allAdjacentFoes', damage: 300 });
		assert.equal(p.hp, 425);
	});
	for (const [cosmetic, base] of [
		['laprasazzy', 'lapras'],
		['lanturnalt', 'lanturn'],
	])
		it(cosmetic + ' matches gameplay while retaining identity', () => {
			const c = Dex.species.get(cosmetic),
				b = Dex.species.get(base);
			for (const key of ['types', 'baseStats', 'abilities', 'passives', 'weightkg'])
				assert.deepEqual(c[key], b[key], key);
			assert.notEqual(c.name, b.name);
			const { TeamValidator } = require('../../../dist/sim');
			const v = TeamValidator.get('gen9nofieldsinglesgame');
			assert.deepEqual(
				Dex.species.getLearnsetData(cosmetic).learnset,
				Dex.species.getLearnsetData(base).learnset
			);
			for (const move of ['surf', 'icebeam', 'thunderbolt', 'wildcharge'])
				assert.equal(
					!!v.checkCanLearn(Dex.moves.get(move), c),
					!!v.checkCanLearn(Dex.moves.get(move), b),
					move
				);
		});
	it('Tireless Muscle retains Inner Focus under suppression and heals only once at end of turn', () => {
		const [p, a, q] = setup('Poliwrath', 'Knuckle Tide');
		p.addVolatile('gastroacid');
		assert(!p.addVolatile('flinch', q));
		battle.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
		p.hp = 500;
		hit(q, p, 'doublehit', { damage: 20, multihit: 3 });
		assert.equal(p.hp, 440);
		battle.fieldEvent('Residual');
		assert.equal(p.hp, 502);
		battle.fieldEvent('Residual');
		assert.equal(p.hp, 502);
	});
	for (const kind of ['ally', 'residual', 'substitute', 'recoil', 'healblock'])
		it('Tireless Muscle excludes or respects ' + kind, () => {
			const [p, a, q] = setup('Poliwrath', 'Knuckle Tide');
			p.hp = 500;
			if (kind === 'substitute') p.addVolatile('substitute');
			if (kind === 'healblock') p.addVolatile('healblock');
			if (kind === 'residual' || kind === 'recoil')
				battle.damage(
					20,
					p,
					kind === 'recoil' ? p : q,
					Dex.conditions.get(kind === 'recoil' ? 'recoil' : 'psn')
				);
			else hit(kind === 'ally' ? a : q, p, 'tackle', { damage: 20 });
			const hp = p.hp;
			battle.fieldEvent('Residual');
			assert.equal(p.hp, hp);
		});
	it('Tireless Muscle uses normal healing modifiers and never heals a fainted holder', () => {
		const [p, a, q] = setup('Poliwrath', 'Knuckle Tide');
		p.hp = 500;
		p.addVolatile('aquaring');
		hit(q, p, 'tackle', { damage: 20 });
		p.hp = 0;
		battle.fieldEvent('Residual');
		assert.equal(p.hp, 0);
		assert.equal(typeof Dex.abilities.get('reservoir').onAnyTryMove, 'function');
	});

	for (const kind of ['normal', 'suppressed', 'copied', 'corrosive', 'damp', 'special'])
		it('Golurk full Aftermath ' + kind, () => {
			const [p, a, q] = setup('Golurk', kind === 'copied' ? 'Aftermath' : 'Sentinel Fist');
			p.hp = 1;
			if (kind === 'suppressed') p.addVolatile('gastroacid');
			if (kind === 'damp') q.setAbility('Damp');
			if (kind === 'corrosive') battle.field.terrain = 'corrosivemistterrain';
			hit(q, p, kind === 'special' ? 'waterpulse' : 'waterfall', { damage: 100 });
			assert.equal(p.hp, 0);
			assert.equal(
				q.hp,
				kind === 'corrosive' ? 500 : ['damp', 'special'].includes(kind) ? 1000 : 750
			);
		});
	it('Golurk selected roster and Mega remain unchanged', () => {
		assert.deepEqual(Dex.species.get('golurk').abilities, {
			0: 'Sentinel Fist',
			1: 'No Guard',
			H: 'Self Repair',
		});
		assert.deepEqual(Dex.species.get('golurkmega').abilities, { 0: 'Phantom Fist' });
		assert.deepEqual(Dex.species.get('golurkmega').passives, ['noguard']);
	});
});
