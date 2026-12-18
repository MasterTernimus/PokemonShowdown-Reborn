'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
function start(ability, species = 'Mew', mode = 'singles', foeAbility = 'No Ability') {
	const p = { species, ability, moves: ['splash', 'tackle', 'protect'] },
		f = { species: 'Mew', ability: foeAbility, moves: ['splash', 'tackle', 'protect'] };
	const team = [p, { ...f, ability: 'No Ability' }, { ...f, ability: 'No Ability' }],
		other = [{ ...f }, { ...f }, { ...f }];
	battle = common.createBattle(
		mode === 'multi' ?
			{ gameType: 'multi' } :
			{
				formatid:
						mode === 'ffa' ?
							'gen9freeforall4pmistyfieldadrienn' :
							mode === 'doubles' ?
								'gen9nofielddoublesbattle' :
								'gen9nofieldsinglesgame',
			},
		['ffa', 'multi'].includes(mode) ? [team, other, other, other] : [team, other]
	);
	if (battle.requestState === 'teampreview') battle.makeChoices(...battle.sides.map(() => 'team 123'));
	battle.field.terrain = '';
	battle.randomizer = x => x;
	battle.randomChance = (n, d) => n >= d;
	for (const side of battle.sides)
		for (const mon of side.active) mon.hp = mon.maxhp = mon.baseMaxhp = 4000;
	return [battle.p1.active[0], battle.p2.active[0]];
}
function use(p, t, id, patch = {}) {
	battle.clearActiveMove();
	const m = battle.dex.getActiveMove(id);
	Object.assign(m, { accuracy: true, willCrit: false, secondaries: null }, patch);
	battle.actions.useMove(m, p, { target: t });
	battle.clearActiveMove();
	return m;
}

function switchBack(p) {
	const choices = battle.sides.map(s => (s === p.side ? 'switch 3' : 'move splash'));
	battle.makeChoices(...choices);
	choices[p.side.n] = 'switch ' + (p.side.pokemon.indexOf(p) + 1);
	battle.makeChoices(...choices);
	return p;
}
describe('Six additions to the approved 28-family batch', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	it('has exact selected slots, leaves Galar Slowking and Mega/Gmax distributions intact', () => {
		assert.deepEqual(Dex.species.get('charizardalt').abilities, {
			0: 'Blazing Monarch',
			1: 'Rivalry',
			H: 'Solar Power',
		});
		assert.deepEqual(Dex.species.get('rillaboom').abilities, {
			0: 'Primal Rhythm',
			1: 'Rising Rhythm',
			H: 'Grassy Surge',
		});
		assert.deepEqual(
			Dex.species.get('sinistchamasterpiece').abilities,
			Dex.species.get('sinistcha').abilities
		);
		assert.deepEqual(Dex.species.get('slowking').abilities, {
			0: 'Neutralization',
			1: 'Measured Counsel',
			H: 'Regenerator',
		});
		assert.equal(Dex.species.get('slowkinggalar').abilities[1], "Witch's Counsel");
		assert.equal(Dex.species.get('metagrossmega').abilities[0], 'Cold Logic');
		const m = require('../../../dist/sim/custom-calculator').calculatorMetadata();
		for (const id of ['rillaboom', 'sinistchamasterpiece', 'slowking'])
			assert.deepEqual(
				m.species.find(p => p.name === Dex.species.get(id).name).abilities,
				Dex.species.get(id).abilities
			);
	});
	it('Cold Logic uses full Forewarn reduction in every field', () => {
		const [p, t] = start('Cold Logic');
		const m = battle.dex.getActiveMove('watergun');
		for (const [field, expected] of [
			['', 800],
			['psychicterrain', 800],
			['crystalcavernterrain', 800],
			['coldeclipseterrain', 800],
		]) {
			battle.field.terrain = field;
			assert.equal(battle.runEvent('Damage', p, t, m, 1000), expected);
		}
		battle.field.terrain = 'grassyterrain';
		battle.field.auraField = 'psychicterrain';
		battle.field.auraTurns = 5;
		assert.equal(battle.runEvent('Damage', p, t, m, 1000), 800);
		p.setAbility('Forewarn');
		battle.field.terrain = '';
		assert.equal(battle.runEvent('Damage', p, t, m, 1000), 800);
	});
	it('Cold Logic retains Tough Claws, Forewarn warning and Aftermath', () => {
		const [p, t] = start('Cold Logic');
		const m = battle.dex.getActiveMove('tackle');
		p.getMoveHitData(m).typeMod = 0;
		assert.equal(battle.runEvent('ModifyDamage', t, p, m, 1000), 1000);
		p.getMoveHitData(m).typeMod = 1;
		assert.equal(battle.runEvent('ModifyDamage', t, p, m, 1000), 1000);
		assert.equal(battle.runEvent('BasePower', p, t, m, 1000), 1300);
		const before = battle.log.length;
		battle.singleEvent('Start', p.getAbility(), p.abilityState, p);
		assert(battle.log.slice(before).some(l => l.includes('Forewarn')));
		p.hp = 1;
		const hp = t.hp;
		use(t, p, 'tackle');
		assert.equal(t.hp, hp - t.maxhp / 4);
	});
	for (const mode of ['singles', 'doubles', 'ffa', 'multi'])
		it('Updraft uses exactly one recipient in ' + mode, () => {
			const [p, t] = start('Updraft', 'Pidgeot', mode);
			const a = p.adjacentAllies()[0];
			use(p, t, 'airslash');
			assert.equal(p.boosts.spe, a ? 0 : 1);
			if (a) assert.equal(a.boosts.spe, 1);
			use(p, t, 'airslash');
			assert.equal(p.boosts.spe, a ? 0 : 1);
			if (a) assert.equal(a.boosts.spe, 1);
			const m = battle.dex.getActiveMove('airslash');
			battle.singleEvent('ModifyMove', p.getAbility(), p.abilityState, m, p, t);
			assert(m.ignoreEvasion);
		});
	it('Updraft preserves use on failed Flying moves and resets after switching', () => {
		const [p, t] = start('Updraft', 'Pidgeot');
		t.addVolatile('protect');
		use(p, t, 'airslash');
		assert.equal(p.boosts.spe, 0);
		t.removeVolatile('protect');
		use(p, t, 'airslash', { accuracy: 0 });
		assert.equal(p.boosts.spe, 0);
		use(p, t, 'airslash');
		assert.equal(p.boosts.spe, 1);
		switchBack(p);
		use(p, t, 'airslash');
		assert.equal(p.boosts.spe, 1);
	});
	it('Drum Guard requires actual opposing Speed reduction, preserves positive defenses and full Soundproof', () => {
		const [p, t] = start('Drum Guard');
		p.boosts.def = -2;
		p.boosts.spd = 2;
		use(p, t, 'drumbeating', { secondaries: battle.dex.getActiveMove('drumbeating').secondaries });
		assert.equal(t.boosts.spe, -1);
		assert.equal(p.boosts.def, 0);
		assert.equal(p.boosts.spd, 2);
		p.boosts.def = -2;
		use(p, t, 'drumbeating', { secondaries: battle.dex.getActiveMove('drumbeating').secondaries });
		assert.equal(p.boosts.def, -2);
		const hp = p.hp;
		use(t, p, 'hypervoice');
		assert.equal(p.hp, hp);
	});
	it('Drum Guard does not spend on immunity, blocked drops, minimum Speed, miss or Substitute', () => {
		const [p, t] = start('Drum Guard');
		p.boosts.def = -2;
		for (const mode of ['miss', 'sub', 'clearbody', 'minimum', 'immune']) {
			if (mode === 'sub') t.addVolatile('substitute');
			if (mode === 'clearbody') t.setAbility('Clear Body');
			if (mode === 'minimum') t.boosts.spe = -6;
			if (mode === 'immune') t.setAbility('Sap Sipper');
			use(p, t, 'drumbeating', {
				secondaries: battle.dex.getActiveMove('drumbeating').secondaries,
				...(mode === 'miss' ? { accuracy: 0 } : {}),
			});
			assert(!p.volatiles.drumguardspent, mode);
			assert.equal(p.boosts.def, -2);
			t.removeVolatile('substitute');
			t.setAbility('No Ability');
			t.boosts.spe = 0;
		}
		use(p, t, 'drumbeating', { secondaries: battle.dex.getActiveMove('drumbeating').secondaries });
		assert.equal(p.boosts.def, 0);
	});
	for (const species of ['Sinistcha', 'Sinistcha-Masterpiece'])
		it('Second Brew requires actual positive draining recovery on ' + species, () => {
			const [p, t] = start('Second Brew', species, 'doubles'),
				a = p.adjacentAllies()[0];
			a.hp = 2000;
			use(p, t, 'gigadrain');
			assert.equal(a.hp, 2000);
			p.hp = 2000;
			p.addVolatile('healblock', t);
			use(p, t, 'gigadrain');
			assert.equal(a.hp, 2000);
			p.removeVolatile('healblock');
			t.setAbility('Liquid Ooze');
			use(p, t, 'gigadrain');
			assert.equal(a.hp, 2000);
			t.setAbility('No Ability');
			use(p, t, 'gigadrain');
			assert.equal(a.hp, 2500);
			use(p, t, 'gigadrain');
			assert.equal(a.hp, 2500);
			battle.turn++;
			use(p, t, 'gigadrain');
			assert.equal(a.hp, 3000);
		});
	it('Second Brew ignores zero healing and unrelated healing without spending use', () => {
		const [p, t] = start('Second Brew', 'Sinistcha', 'doubles'),
			a = p.adjacentAllies()[0];
		a.hp = p.hp = 2000;
		battle.heal(0, p, t, 'drain');
		assert.equal(a.hp, 2000);
		battle.heal(100, p, p, battle.dex.moves.get('recover'));
		assert.equal(a.hp, 2000);
		battle.heal(1, p, t, 'drain');
		assert.equal(a.hp, 2500);
	});
	it('Measured Counsel cleans negative SpA only on newly scheduled Future Sight, preserving positives and Own Tempo', () => {
		const [p, t] = start('Measured Counsel', 'Slowking');
		p.boosts.spa = -2;
		use(p, t, 'futuresight');
		assert.equal(p.boosts.spa, 0);
		assert(t.side.slotConditions[t.position].futuremove);
		p.boosts.spa = -2;
		use(p, t, 'futuresight');
		assert.equal(p.boosts.spa, -2);
		t.side.removeSlotCondition(t, 'futuremove');
		p.boosts.spa = 2;
		use(p, t, 'futuresight');
		assert.equal(p.boosts.spa, 2);
		assert(!p.addVolatile('confusion', t));
		battle.boost({ atk: -1 }, p, t, battle.dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
	});
	it('Measured Counsel is disabled by suppression and does not cleanse from other moves', () => {
		const [p, t] = start('Measured Counsel', 'Slowking');
		p.boosts.spa = -2;
		use(p, t, 'psychic');
		assert.equal(p.boosts.spa, -2);
		p.addVolatile('gastroacid', t);
		use(p, t, 'futuresight');
		assert.equal(p.boosts.spa, -2);
	});
});
