'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim'),
	{ accumulationState } = require('../../../dist/data/swalot-vespiquen-approved');
let battle;
const mon = (species = 'Mew', ability = 'No Ability', item = '') => ({
	species,
	ability,
	item,
	moves: ['splash', 'stockpile', 'spitup', 'swallow', 'belch', 'tackle', 'rest'],
});
function setup(species, ability, mode = 'singles') {
	battle = common.createBattle({ gameType: mode }, [
		[mon(species, ability), mon(), mon()],
		[mon(), mon(), mon()],
	]);
	battle.field.terrain = '';
	battle.randomizer = n => n;
	return [battle.p1.active[0], battle.p2.active[0]];
}
function use(p, q, id, extra = {}) {
	battle.actions.runMove(
		Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra),
		p,
		p.getLocOf(q)
	);
}
describe('Approved Swalot passive and packages', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('ordinary Swalot only changes its exact lineup/passive', () => {
		assert.deepEqual(Dex.species.get('swalot').abilities, {
			0: 'Cursed Body',
			1: 'Memory Feast',
			H: 'Water Absorb',
		});
		assert.deepEqual(Dex.species.get('swalot').passives, ['causticooze']);
		assert(!Dex.species.get('swalotpulse').passives.includes('accumulation'));
		assert.equal(Dex.species.get('gulpin').abilities[1], 'Sticky Hold');
	});
	it('passive state survives ability replacement and residual is not duplicated', () => {
		const [p, q] = setup('Swalot', 'Accumulation');
		p.activeTurns = 1;
		battle.runEvent('Residual', p);
		assert(!p.volatiles.stockpile);
		battle.turn++;
		battle.runEvent('Residual', p);
		assert.equal(p.volatiles.stockpile.layers, 1);
		const state = accumulationState(p);
		state.accumulationReleasedTurn = 123;
		p.setAbility('No Ability');
		p.setAbility('Caustic Ooze');
		assert.equal(accumulationState(p), state);
		assert.equal(state.accumulationReleasedTurn, 123);
		p.addVolatile('gastroacid');
		battle.runEvent('Residual', p);
		assert.equal(p.volatiles.stockpile.layers, 1);
		battle.turn++;
		battle.runEvent('Residual', p);
		assert.equal(p.volatiles.stockpile.layers, 1);
		battle.turn++;
		battle.runEvent('Residual', p);
		assert.equal(p.volatiles.stockpile.layers, 2);
	});
	for (const move of ['spitup', 'swallow', 'belch'])
		it('passive ' + move + ' retains release semantics through active suppression', () => {
			const [p, q] = setup('Swalot', 'Adhesive Armor');
			p.addVolatile('gastroacid');
			for (let i = 0; i < 3; i++) p.addVolatile('stockpile');
			p.hp = Math.floor(p.maxhp / 3);
			use(p, move === 'swallow' ? p : q, move);
			assert.equal(accumulationState(p).accumulationReleasedTurn, battle.turn);
			assert(!accumulationState(p).accumulationSuppressMoveChain);
			if (move === 'swallow') assert(!p.volatiles.stockpile);
		});
	it('Adhesive Armor blocks item removal and forced switching but permits manual switching', () => {
		const [p, q] = setup('Swalot', 'Adhesive Armor');
		p.setItem('Leftovers');
		battle.setActiveMove(Dex.getActiveMove('knockoff'), q, p);
		assert(!p.takeItem(q));
		assert.equal(battle.runEvent('DragOut', p, q, Dex.getActiveMove('roar')), false);
		assert(battle.actions.switchIn(p.side.pokemon[1], 0));
	});
	for (const field of ['', 'wastelandterrain', 'murkwatersurfaceterrain'])
		for (const effect of ['drain', 'leechseed', 'strengthsap'])
			it('Caustic Ooze reverses ' + effect + ' on ' + (field || 'neutral'), () => {
				const [p, q] = setup('Mew', 'Caustic Ooze');
				battle.field.terrain = field;
				q.hp = q.maxhp = 1000;
				const hp = q.hp;
				const result = battle.runEvent('TryHeal', q, p, Dex.conditions.get(effect), 40);
				assert.equal(result, 0);
				assert.equal(hp - q.hp, field ? 80 : 40);
			});
	it('Caustic Ooze keeps both components without a Poison power multiplier', () => {
		const [p, q] = setup('Swalot', 'Memory Feast');
		assert(p.hasAbilityOrPassive('accumulation') && p.hasAbilityOrPassive('liquidooze'));
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('sludgebomb'), 100), 100);
	});
});
describe('Approved Vespiquen stance and packages', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('exact slots and passive replace the former Order package', () => {
		assert.deepEqual(Dex.species.get('vespiquen').abilities, {
			0: 'Royal Decree',
			1: 'Queenly Majesty',
			H: 'Hive Sanctuary',
			S: 'Witchbeast Tamer',
		});
		assert.deepEqual(Dex.species.get('vespiquen').passives, ['royalhive']);
		assert.equal(Dex.abilities.get('royalescort').id, 'royalpresence');
		assert(!Dex.abilities.get('royalpresence').onSourceDamagingHit);
	});
	it('entry boosts once; same category and active restarts do not repeat stance changes', () => {
		const [p, q] = setup('Vespiquen', 'Hive Sanctuary');
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.spa, 1);
		use(p, p, 'splash');
		assert.equal(p.boosts.atk, 0);
		assert.equal(p.boosts.def, 1);
		use(p, p, 'splash');
		assert.equal(p.boosts.def, 1);
		p.setAbility('No Ability');
		p.setAbility('Royal Hive');
		assert.equal(p.boosts.def, 1);
		p.addVolatile('gastroacid');
		use(p, q, 'tackle');
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.def, 0);
	});
	it('defensive stance heals exactly 1/16 base HP and reentry restores attack stance once', () => {
		const [p, q] = setup('Vespiquen', 'Queenly Majesty');
		use(p, p, 'splash');
		p.hp = 1;
		const before = p.hp;
		battle.runEvent('Residual', p);
		assert.equal(p.hp - before, Math.floor(p.baseMaxhp / 16));
		battle.actions.switchIn(p.side.pokemon[1], 0);
		battle.actions.switchIn(p, 0);
		battle.actions.runSwitch(p);
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.def, 0);
	});
	it('Hive Sanctuary prevents holder/ally sleep, Rest and Yawn but does not cure existing sleep', () => {
		const [p, q] = setup('Vespiquen', 'Hive Sanctuary', 'doubles');
		const ally = p.side.active[1];
		for (const target of [p, ally]) {
			assert(!target.setStatus('slp', q));
			assert(!target.addVolatile('yawn', q));
			target.hp = Math.floor(target.maxhp / 2);
			use(target, target, 'rest');
			assert.equal(target.status, '');
		}
		ally.status = 'slp';
		battle.runEvent('Update', ally);
		assert.equal(ally.status, 'slp');
	});
	it('Friend Guard reduces ally attacks only', () => {
		const [p, q] = setup('Vespiquen', 'Hive Sanctuary', 'doubles');
		const m = Dex.getActiveMove('tackle');
		assert.equal(battle.runEvent('ModifyDamage', q, p.side.active[1], m, 100), 75);
		assert.equal(battle.runEvent('ModifyDamage', q, p, m, 100), 100);
	});
	it('Royal Presence retains Pressure per-identity budget and Midnight PP, plus Battle Armor', () => {
		const [p, q] = setup('Vespiquen', 'Royal Presence');
		assert.equal(q.boosts.def, -1);
		assert.equal(q.boosts.spd, -1);
		p.setAbility('No Ability');
		p.setAbility('Royal Presence');
		assert.equal(q.boosts.def, -1);
		assert.equal(battle.runEvent('DeductPP', p, q, Dex.getActiveMove('tackle')), 1);
		battle.field.terrain = 'midnightzoneterrain';
		assert.equal(battle.runEvent('DeductPP', p, q, Dex.getActiveMove('tackle')), 2);
		q.setItem('Sitrus Berry');
		assert(q.eatItem());
		assert.equal(p.getAbility().onCriticalHit, false);
	});
});
