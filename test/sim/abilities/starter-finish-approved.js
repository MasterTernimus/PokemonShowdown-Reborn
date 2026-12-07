'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
const mon = (species = 'Mew', ability = 'No Ability') => ({
	species,
	ability,
	moves: ['sweetscent', 'withdraw', 'protect', 'tackle'],
});
function setup(species = 'Venusaur', ability = 'Soothing Bouquet') {
	battle = common.createBattle({ gameType: 'doubles' }, [
		[mon(species, ability), mon(), mon()],
		[mon(), mon(), mon()],
	]);
	battle.field.terrain = '';
	for (const p of battle.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 1600;
	return [battle.p1.active[0], battle.p2.active[0]];
}
const use = (p, q, id, extra = {}) =>
	battle.actions.useMove(
		Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra),
		p,
		{ target: q }
	);
const count = id => battle.log.filter(x => x.startsWith('|move|') && x.includes('|' + id + '|')).length;
describe('Final approved starter selected abilities', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('resolves current starter components in the Dex, search and active battle', () => {
		const { getAbilityDisplayComponents } = require('../../../dist/data/ability-display');
		const { AbilityComponents } = require('../../../dist/data/ability-components');
		const [holder, target] = setup('Mew', 'No Ability');
		assert.equal(Dex.abilities.get('flyingstabs').id, Dex.abilities.get('Flying STAB').id);
		for (const [id, expected] of Object.entries({
			atrocity: ['unboundblaze', 'magmaarmor'],
			sunsovereign: ['infernaldominion', 'whitesmoke'],
			toxicbloom: ['pollenbloom', 'selfsufficient'],
			blazemastery: ['striker', 'flyingstab', 'flamebody'],
			monarchofice: ['competitive'],
			emperorsresolve: ['competitive'],
			shadowcurrent: ['technician', 'anticipation', 'infiltrator'],
			wrathshield: ['dauntlessshield', 'selfrepair'],
		})) {
			holder.setAbility(id);
			assert.deepEqual(AbilityComponents[id], expected);
			assert.deepEqual(getAbilityDisplayComponents(id), expected);
			for (const component of expected) assert(holder.hasAbility(component), id + '/' + component);
			if (id === 'blazemastery') {
				assert.equal(battle.runEvent('ModifySTAB', holder, target, Dex.getActiveMove('aerialace'), 1), 1.5);
			}
		}
	});
	it('applies Magma Armor only on Mega Charizard X and grants Berserk to both forms', () => {
		const [holder, foe] = setup('Charizard-Mega-X', 'Atrocity');
		assert(!holder.hasAbility('fireward'));
		assert(holder.hasAbility('magmaarmor'));
		assert.deepEqual(holder.getPassives(), ['toughclaws']);
		for (const field of ['', 'dragonsdenterrain']) {
			battle.field.terrain = field;
			for (const event of ['ModifyDef', 'ModifySpD']) {
				holder.setAbility('Blazing Monarch');
				assert(!holder.hasAbility('magmaarmor'));
				assert(holder.hasAbility('berserk'));
				assert(!holder.hasAbility('keeneye'));
				const base = battle.runEvent(event, holder, foe, Dex.getActiveMove('ember'), 100);
				holder.setAbility('Atrocity');
				assert.equal(battle.runEvent(event, holder, foe, Dex.getActiveMove('ember'), 100), base);
			}
			const before = holder.hp;
			use(foe, holder, 'ember');
			assert.equal(holder.hp < before, field === '');
		}
	});
	it('keeps Drought as Mega Charizard Y’s passive', () => {
		const [holder] = setup();
		holder.setAbility('Sun Sovereign');
		assert(!holder.hasAbility('drought'));
		assert.equal(battle.field.weather, '');
		holder.formeChange('Charizard-Mega-Y', null, true);
		assert.deepEqual(holder.getPassives(), ['drought']);
	});
	it('Cloyster uses approved native Water Absorb, distinct from Gorebyss Pearl Tide', () => {
		const [p, q] = setup('Cloyster', 'Shell Armor');
		assert.deepEqual(p.getPassives(), ['waterabsorb']);
		p.hp = 800;
		const ally = p.side.active[1];
		ally.hp = 800;
		use(q, p, 'watergun');
		assert.equal(p.hp, 1200);
		assert.equal(ally.hp, 800);
		assert.equal(Dex.species.get('gorebyss').abilities.H, 'Pearl Tide');
	});
	it('changes only Venusaur selected slot, retaining Overgrow and other choices', () => {
		const p = Dex.species.get('venusaur');
		assert.deepEqual(p.abilities, { 0: 'Verdant Monarch', 1: 'Unaware', H: 'Chlorophyll' });
		assert.deepEqual(p.passives, ['overgrow']);
		assert.equal(Dex.species.get('venusaurmega').abilities[0], 'Virulence');
	});
	it('retains full Friend Guard and Infiltrator', () => {
		const [p, q] = setup();
		assert.equal(
			battle.runEvent('ModifyDamage', q, p.side.active[1], Dex.getActiveMove('tackle'), 100),
			75
		);
		const move = Dex.getActiveMove('tackle');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert(move.infiltrates);
	});
	it('resets only the highest positive combat stat with deterministic ties and removes Focus Energy', () => {
		const [p, q] = setup();
		q.boosts = { atk: 3, def: 3, spa: 2, spd: 1, spe: 1, accuracy: 5, evasion: -6 };
		q.addVolatile('focusenergy');
		use(p, q, 'sweetscent');
		assert.equal(q.boosts.atk, 1);
		assert.equal(q.boosts.def, 3);
		assert.equal(q.boosts.accuracy, 5);
		assert(!q.volatiles.focusenergy);
		assert(battle.log.some(x => x.startsWith('|-end|') && x.includes('Focus Energy')));
		assert.equal(count('Giga Drain'), 1);
	});
	for (const ability of ['Defiant', 'Competitive', 'Contrary', 'Simple', 'Clear Body'])
		it('limited reset bypasses ' + ability + ' reactions', () => {
			const [p, q] = setup();
			q.setAbility(ability);
			q.boosts.evasion = -6;
			q.boosts.atk = 1;
			use(p, q, 'sweetscent');
			assert.equal(q.boosts.atk, 0);
			assert.equal(q.boosts.spa, 0);
		});
	it('one whole-move reward heals adjacent allies and clears confusion despite Heal Block', () => {
		const [p, q] = setup();
		p.hp = 500;
		const ally = p.side.active[1];
		ally.hp = 500;
		ally.addVolatile('confusion', q);
		ally.addVolatile('healblock', q);
		use(p, q, 'sweetscent');
		assert.equal(ally.hp, 500);
		assert(!ally.volatiles.confusion);
		assert(p.hp > 700);
		assert.equal(count('Giga Drain'), 1);
		assert.equal(q.boosts.evasion, -2);
		assert.equal(q.side.active[1].boosts.evasion, -2);
	});
	it('no reward when no foe is affected', () => {
		const [p, q] = setup();
		for (const foe of p.foes()) foe.boosts.evasion = -6;
		p.hp = 500;
		use(p, q, 'sweetscent');
		assert.equal(p.hp, 500);
		assert.equal(count('Giga Drain'), 0);
	});
	it('Focus Energy removal alone qualifies at evasion floor', () => {
		const [p, q] = setup();
		for (const foe of p.foes()) foe.boosts.evasion = -6;
		q.addVolatile('focusenergy');
		use(p, q, 'sweetscent');
		assert.equal(count('Giga Drain'), 1);
	});
	it('Protect prevents custom reset and rewards', () => {
		const [p, q] = setup();
		for (const foe of p.foes()) {
			foe.addVolatile('protect');
			foe.boosts.atk = 3;
		}
		p.hp = 500;
		use(p, q, 'sweetscent');
		assert.equal(q.boosts.atk, 3);
		assert.equal(p.hp, 500);
		assert.equal(count('Giga Drain'), 0);
	});
	it('reflected Sweet Scent has no reset or rewards', () => {
		const [p, q] = setup();
		for (const foe of p.foes()) foe.setAbility('Magic Bounce');
		p.boosts.atk = 3;
		p.hp = 500;
		use(p, q, 'sweetscent');
		assert.equal(p.boosts.atk, 3);
		assert.equal(p.hp, 500);
		assert.equal(count('Giga Drain'), 0);
	});
	it('retains Misty Terrain normal stat drops', () => {
		const [p, q] = setup();
		battle.field.setTerrain('mistyterrain', p);
		use(p, q, 'sweetscent');
		assert.equal(q.boosts.evasion, -2);
		assert.equal(q.boosts.def, -1);
		assert.equal(q.boosts.spd, -1);
	});
	it('generated Sweet Scent gets no custom reset or reward', () => {
		const [p, q] = setup();
		q.boosts.atk = 3;
		use(p, q, 'sweetscent', { sourceEffect: 'metronome' });
		assert.equal(q.boosts.atk, 3);
		assert.equal(count('Giga Drain'), 0);
	});
	it('Withdraw fires one free Water Pulse at the corresponding slot', () => {
		const [p, q] = setup('Blastoise', 'Hydraulic Armor');
		battle.makeChoices('move withdraw, move protect', 'move tackle 1, move tackle 1');
		assert.equal(count('Water Pulse'), 1);
		assert(battle.log.some(x => x.includes('|Water Pulse|p2a:')));
	});
	it('Withdraw failure at defense cap does not fire', () => {
		const [p, q] = setup('Blastoise', 'Hydraulic Armor');
		p.boosts.def = 6;
		battle.actions.runMove('withdraw', p, 0);
		assert.equal(count('Water Pulse'), 0);
	});
	it('Protect retaliates once after a whole multihit, with no PP cost', () => {
		const [p, q] = setup('Blastoise', 'Hydraulic Armor');
		p.addVolatile('protect');
		const pp = p.moveSlots.map(x => x.pp);
		use(q, p, 'tackle', { multihit: 5 });
		assert.equal(count('Water Pulse'), 1);
		assert.equal(p.hp, 1600);
		use(q, p, 'tackle');
		assert.equal(count('Water Pulse'), 1);
		assert.deepEqual(
			p.moveSlots.map(x => x.pp),
			pp
		);
	});
	for (const kind of ['status', 'bypass', 'Z', 'Max', 'generated'])
		it('Protect no counter on ' + kind, () => {
			const [p, q] = setup('Blastoise', 'Hydraulic Armor');
			p.addVolatile('protect');
			const extra =
				kind === 'bypass' ?
					{ breaksProtect: true } :
					kind === 'Z' ?
						{ isZ: 'Tackle' } :
						kind === 'Max' ?
							{ isMax: true } :
							kind === 'generated' ?
								{ sourceEffect: 'dancer' } :
								{};
			use(q, p, kind === 'status' ? 'sweetscent' : 'tackle', extra);
			assert.equal(count('Water Pulse'), 0);
		});
	it('Withdraw falls back to the first legal living adjacent foe', () => {
		const [p, q] = setup('Blastoise', 'Hydraulic Armor');
		q.hp = 0;
		q.fainted = true;
		battle.actions.runMove('withdraw', p, 0);
		assert.equal(count('Water Pulse'), 1);
		assert(battle.log.some(x => x.includes('|Water Pulse|p2b:')));
	});
	it('Sweet Scent bypasses Substitute through Infiltrator and free Giga Drain keeps ordinary immunity', () => {
		const [p, q] = setup();
		q.addVolatile('substitute');
		q.setAbility('Sap Sipper');
		const pp = p.moveSlots.map(x => x.pp);
		use(p, q, 'sweetscent');
		assert.equal(q.boosts.evasion, -2);
		assert.equal(q.boosts.atk, 1);
		assert.equal(count('Giga Drain'), 1);
		assert.deepEqual(
			p.moveSlots.map(x => x.pp),
			pp
		);
	});
	it('Shelter grants no charge and has no attack follow-up', () => {
		const [p, q] = setup('Blastoise', 'Hydraulic Armor');
		battle.makeChoices('move withdraw, move protect', 'move tackle 1, move tackle 1');
		battle.log = [];
		use(p, p, 'shelter');
		assert(!p.abilityState.hydraulicCharge);
		assert.equal(count('Water Pulse'), 0);
	});
});

describe('Legacy selected Unbroken Charge remains available', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const species of [
		'Tauros',
		'Tauros-Paldea-Combat',
		'Tauros-Paldea-Blaze',
		'Tauros-Paldea-Aqua',
	])
		it(
			species + ' resets every negative stage but preserves positive stages after the whole attack',
			() => {
				const [p, q] = setup(species, 'Unbroken Charge');
				assert.deepEqual(p.getPassives(), ['controlledfury']);
				Object.assign(p.boosts, {
					atk: 2,
					def: -2,
					spa: -1,
					spd: -3,
					spe: -4,
					accuracy: -2,
					evasion: -1,
				});
				const during = [];
				use(p, q, 'ragingbull', {
					multihit: 3,
					onAfterHit() {
						during.push(p.boosts.def);
					},
				});
				assert.deepEqual(during, [-2, -2, -2]);
				assert.deepEqual(p.boosts, {
					atk: 2,
					def: 0,
					spa: 0,
					spd: 0,
					spe: 0,
					accuracy: 0,
					evasion: 0,
				});
				assert.equal(battle.log.filter(x => x.startsWith('|-clearnegativeboost|')).length, 1);
			}
		);
	for (const kind of ['miss', 'protect', 'immunity', 'substitute', 'ally'])
		it('does not reset on ' + kind, () => {
			const [p, q] = setup('Tauros', 'Unbroken Charge');
			p.boosts.spe = -2;
			if (kind === 'protect' || kind === 'substitute') q.addVolatile(kind);
			if (kind === 'immunity') q.setType('Ghost');
			use(
				p,
				kind === 'ally' ? p.side.active[1] : q,
				'ragingbull',
				kind === 'miss' ? { accuracy: 0 } : {}
			);
			assert.equal(p.boosts.spe, -2);
		});
	it('selected Unbroken Charge is suppressible and does not grant Defiant', () => {
		const [p, q] = setup('Tauros', 'Unbroken Charge');
		p.addVolatile('gastroacid', q);
		p.boosts.spe = -2;
		use(p, q, 'ragingbull');
		assert.equal(p.boosts.spe, -2);
		assert.equal(battle.log.filter(x => x.startsWith('|-clearnegativeboost|')).length, 0);
		battle.boost({ def: -1 }, p, q);
		assert.equal(p.boosts.atk, 0);
	});
	it('does not restore a holder knocked out by the attack recoil/contact effects', () => {
		const [p, q] = setup('Tauros', 'Unbroken Charge');
		p.hp = 1;
		p.boosts.spe = -2;
		q.setItem('Rocky Helmet');
		use(p, q, 'ragingbull');
		assert.equal(p.hp, 0);
		assert.equal(battle.log.filter(x => x.startsWith('|-clearnegativeboost|')).length, 0);
	});
});
