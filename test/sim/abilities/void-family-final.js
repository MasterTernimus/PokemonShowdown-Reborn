'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex, Teams, TeamValidator } = require('../../../dist/sim');
let battle;
function start(ability, species = 'Mew', item = '', foe = 'No Ability') {
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[
			{ species, ability, item, moves: ['outrage', 'earthpower', 'dracometeor', 'splash'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
		],
		[
			{ species: 'Mew', ability: foe, moves: ['splash'] },
			{ species: 'Mew', ability: 'No Ability', moves: ['splash'] },
		],
	]);
	battle.makeChoices('team 12', 'team 12');
	battle.field.terrain = '';
	battle.randomizer = x => x;
	battle.randomChance = (a, b) => a >= b;
	for (const s of battle.sides) for (const p of s.active) p.hp = p.maxhp = p.baseMaxhp = 4000;
	return [battle.p1.active[0], battle.p2.active[0]];
}
function use(p, t, id, extra = {}) {
	battle.clearActiveMove();
	const m = battle.dex.getActiveMove(id);
	Object.assign(m, { accuracy: true, willCrit: false, secondaries: null }, extra);
	const before = t.hp;
	battle.actions.useMove(m, p, { target: t });
	battle.clearActiveMove();
	return before - t.hp;
}
function nw(p) {
	battle.field.setTerrain('newworldterrain', p);
}
describe('Final Void family mechanics and compatibility', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const row of require('./void-family-baseline.json'))
		it(
			row.old + ' retains one compatible ' + row.name + ' identity and the approved distribution',
			() => {
				const a = Dex.abilities.get(row.old);
				assert.equal(a.id, row.id);
				assert.equal(a.name, row.name);
				assert.equal(a, Dex.abilities.get(row.name));
				assert.equal(Dex.abilities.all().filter(x => x.id === row.id).length, 1);
				assert(!Dex.abilities.all().some(x => x.id === row.oldid));
				const replacements = {
					voidtyrant: ['hydreigon', 'H', 'Dark Aura'],
					voidcommand: ['honchkrow', '1', 'Moxie'],
					voidreprisal: ['conkeldurr', '0', 'Guts'],
					voiddrift: ['flygon', '0', 'Mirage Drift'],
				};
				const replacement = replacements[row.id];
				const expectedHolders = replacement ?
					[] :
					['voidguile', 'voidpromise', 'voidsanctum'].includes(row.id) ? [] :
					row.holders;
				if (replacement)
					assert.equal(Dex.species.get(replacement[0]).abilities[replacement[1]], replacement[2]);
				assert.deepEqual(
					Dex.species.all().flatMap(p =>
						Object.entries(p.abilities)
							.filter(([slot, n]) => Dex.abilities.get(n).id === row.id)
							.map(([slot]) => [p.id, slot])
					),
					expectedHolders
				);
				const { AbilityComponents } = require('../../../dist/data/ability-components');
				assert.deepEqual(
					AbilityComponents[row.id] || [],
					row.id === 'voidvoice' ?
						['queenlymajesty', 'voidveil', 'telepathy', 'lastcolour'] :
						row.id === 'voidpromise' ?
							['pastelveil', 'mistysurge'] :
							row.id === 'voidguile' ?
								[...row.components, 'infiltrator'] :
								row.id === 'voiddrift' ?
									row.components.filter(id => id !== 'levitate') :
									row.id === 'voidomen' ?
										['friendguard'] :
										row.id === 'voidwrath' ?
											[...row.components, 'infiltrator'] :
											row.components
				);
				const team = Teams.import(row.holders[0][0] + '\nAbility: ' + row.old + '\n- Tackle');
				assert.equal(Dex.abilities.get(Teams.unpack(Teams.pack(team))[0].ability).id, row.id);
				const validator = new TeamValidator('gen9nofieldsinglesgame');
				const old = validator.validateTeam(structuredClone(team));
				team[0].ability = row.name;
				assert.deepEqual(validator.validateTeam(structuredClone(team)), old);
				const { getAbilityMechanicsHTML } = require('../../../dist/server/ability-lookup');
				assert.equal(
					getAbilityMechanicsHTML(a, Dex),
					getAbilityMechanicsHTML(Dex.abilities.get(row.name), Dex)
				);
				const metadata = require('../../../dist/sim/custom-calculator').calculatorMetadata();
				assert.equal(
					metadata.species.some(x => Object.values(x.abilities).includes(row.name)),
					expectedHolders.length > 0
				);
				const { validateScenario } = require('../../../dist/sim/custom-calculator');
				const input = {
					format: 'gen9nofieldsinglesgame',
					move: 'Tackle',
					actors: Array.from({ length: 4 }, () => ({ species: 'Mew', ability: 'No Ability' })),
				};
				input.actors[0].ability = row.old;
				const oldCalc = validateScenario(input);
				input.actors[0].ability = row.name;
				assert.deepEqual(validateScenario(input), oldCalc);
			}
		);
	it('Void Drift ignores negative SpA only for special Ground damage and preserves actual/positive stages', () => {
		const [p, t] = start('Void Drift', 'Flygon');
		nw(p);
		const base = use(p, t, 'earthpower');
		battle.boost({ spa: -2 }, p, t);
		assert.equal(p.boosts.spa, -2);
		assert.equal(use(p, t, 'earthpower'), base);
		assert.equal(p.boosts.spa, -2);
		p.boosts.spa = 2;
		assert(use(p, t, 'earthpower') > base);
		p.boosts.spa = 0;
		const dragon = use(p, t, 'dragonpulse');
		p.boosts.spa = -2;
		assert(use(p, t, 'dragonpulse') < dragon);
		const quake = use(p, t, 'earthquake');
		p.boosts.spa = 0;
		assert.equal(use(p, t, 'earthquake'), quake);
	});
	it('Void Drift does not repair Draco Meteor stages or strengthen later Draco Meteors', () => {
		const [p, t] = start('Void Drift', 'Flygon');
		nw(p);
		const first = use(p, t, 'dracometeor');
		assert.equal(p.boosts.spa, -2);
		use(p, t, 'earthpower');
		assert.equal(p.boosts.spa, -2);
		assert(use(p, t, 'dracometeor') < first);
		assert.equal(p.boosts.spa, -4);
	});
	for (const mode of ['gravity', 'ironball', 'smackdown', 'suppression', 'fieldchange'])
		it('Void Drift loses its conditional benefit with ' + mode, () => {
			const [p, t] = start('Void Drift', 'Flygon');
			nw(p);
			p.boosts.spa = -2;
			const full = use(p, t, 'earthpower');
			if (mode === 'gravity') battle.field.addPseudoWeather('gravity', p);
			if (mode === 'ironball') p.setItem('ironball');
			if (mode === 'smackdown') p.addVolatile('smackdown', t);
			if (mode === 'suppression') p.addVolatile('gastroacid', t);
			if (mode === 'fieldchange') {
				battle.field.changeTerrain('starlightarenaterrain', p, battle.dex.moves.get('geomancy'));
			}
			const m = battle.dex.getActiveMove('earthpower');
			battle.runEvent('ModifyMove', p, t, m, m);
			assert(!m.ignoreNegativeOffensive);
			assert(use(p, t, 'earthpower') < full);
		});
	it('Void Drift retains modifiers once and has no airborne defense exemption or New World healing', () => {
		const [p, t] = start('Void Drift', 'Flygon');
		nw(p);
		assert.equal(battle.runEvent('ModifyDef', p, t, null, 1000), 900);
		assert.equal(battle.runEvent('ModifySpD', p, t, null, 1000), 900);
		p.hp = 2000;
		battle.singleEvent('Residual', p.getAbility(), p.abilityState, p);
		assert.equal(p.hp, 2000);
		const base = use(p, t, 'earthpower');
		p.setItem('lifeorb');
		const orb = use(p, t, 'earthpower');
		assert(orb > base && orb < base * 1.35);
		p.boosts.spa = -6;
		assert.equal(use(p, t, 'earthpower'), orb);
	});
	it('Void Wrath permits switching and choosing another move after Outrage without confusion', () => {
		const [p, t] = start('Void Wrath', 'Garchomp');
		battle.makeChoices('move outrage', 'move splash');
		assert(!p.volatiles.lockedmove);
		assert(!p.volatiles.confusion);
		battle.makeChoices('move earthpower', 'move splash');
		battle.makeChoices('switch 2', 'move splash');
		assert.notEqual(battle.p1.active[0], p);
	});
	it('Void Wrath retains ordinary Choice lock after Outrage', () => {
		const [p, t] = start('Void Wrath', 'Garchomp', 'choiceband');
		battle.makeChoices('move outrage', 'move splash');
		assert(!p.volatiles.lockedmove);
		assert.equal(p.volatiles.choicelock.move, 'outrage');
		assert(p.getMoves().find(m => m.id === 'earthpower').disabled);
		battle.makeChoices('switch 2', 'move splash');
		assert.notEqual(battle.p1.active[0], p);
	});
	for (const mode of ['protect', 'immune', 'miss'])
		it('Void Wrath failed Outrage stays unlocked: ' + mode, () => {
			const [p, t] = start('Void Wrath', 'Garchomp');
			if (mode === 'protect') t.addVolatile('protect', t);
			if (mode === 'immune') t.setType('Fairy');
			use(p, t, 'outrage', mode === 'miss' ? { accuracy: 0 } : {});
			assert(!p.volatiles.lockedmove);
			assert(!p.volatiles.confusion);
		});
	it('Void Wrath suppression restores normal Outrage and Sand Tomb never creates hazards', () => {
		const [p, t] = start('Void Wrath', 'Garchomp');
		use(p, t, 'sandtomb');
		assert(t.volatiles.partiallytrapped);
		assert(!t.side.sideConditions.spikes);
		p.addVolatile('gastroacid', t);
		use(p, t, 'outrage');
		assert(p.volatiles.lockedmove);
	});
	it('Void Guile retains all Magician callbacks and full Infiltrator without Embargo', () => {
		const [p, t] = start('Void Guile', 'Delphox');
		for (const event of ['onStart', 'onModifyAccuracy', 'onAfterMoveSecondarySelf'])
			assert.equal(
				p.getAbility()[event].toString(),
				Dex.abilities.get('magician')[event].toString()
			);
		assert.equal(
			p.getAbility().onModifyMove.toString(),
			Dex.abilities.get('infiltrator').onModifyMove.toString()
		);
		t.setItem('leftovers');
		t.addVolatile('substitute', t);
		const sub = t.volatiles.substitute.hp;
		assert(use(p, t, 'mysticalfire') > 0);
		assert.equal(t.volatiles.substitute.hp, sub);
		assert.equal(p.item, 'leftovers');
		assert(!t.item);
		assert(!t.volatiles.embargo);
	});
	for (const terrain of [
		'fairytaleterrain',
		'bewitchedwoodsterrain',
		'hauntedterrain',
		'mistyterrain',
		'newworldterrain',
	])
		it('Void Guile retains one Magician entry boost on ' + terrain, () => {
			const [p, t] = start('No Ability', 'Delphox');
			battle.field.setTerrain(terrain, p);
			p.setAbility('Void Guile');
			assert.equal(p.boosts.spa, 1);
		});
	it('Void Guile respects item ownership and suppression and bypasses screens once', () => {
		const [p, t] = start('Void Guile', 'Delphox');
		const base = use(p, t, 'flamethrower');
		t.side.addSideCondition('lightscreen', t);
		assert.equal(use(p, t, 'flamethrower'), base);
		p.setItem('sitrusberry');
		t.setItem('leftovers');
		use(p, t, 'flamethrower');
		assert.equal(t.item, 'leftovers');
		p.takeItem();
		p.addVolatile('gastroacid', t);
		assert(use(p, t, 'flamethrower') < base);
		assert.equal(t.item, 'leftovers');
	});
	it('Void Guile preserves Sticky Hold and does not change status Trick behavior', () => {
		const [p, t] = start('Void Guile', 'Delphox', '', 'Sticky Hold');
		t.setItem('leftovers');
		use(p, t, 'mysticalfire');
		assert.equal(t.item, 'leftovers');
		assert(!p.item);
		assert(!p.getAbility().onTryMove);
		assert(!p.getAbility().onBeforeMove);
	});

	it('Void Drift follows effective-field suppression and regains its benefit after grounding ends', () => {
		const [p, t] = start('Void Drift', 'Flygon');
		nw(p);
		p.boosts.spa = -2;
		const base = use(p, t, 'earthpower');
		battle.field.addPseudoWeather('gravity', p);
		assert(use(p, t, 'earthpower') < base);
		battle.field.removePseudoWeather('gravity');
		assert.equal(use(p, t, 'earthpower'), base);
		battle.onEvent('TryTerrain', battle.format, () => false);
		const m = battle.dex.getActiveMove('earthpower');
		battle.runEvent('ModifyMove', p, t, m, m);
		assert(!m.ignoreNegativeOffensive);
	});
	it('Void Guile bypasses Safeguard without removing it', () => {
		const [p, t] = start('Void Guile', 'Delphox');
		t.side.addSideCondition('safeguard', t);
		use(p, t, 'willowisp');
		assert.equal(t.status, 'brn');
		assert(t.side.sideConditions.safeguard);
	});
});
