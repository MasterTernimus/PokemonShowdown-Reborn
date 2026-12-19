'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
const { GuardPassiveGroups } = require('../../../dist/data/species-passives');
describe('Approved guard and support species passives', () => {
	let battle;
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	const mon = (species = 'Mew') => ({
		species,
		ability: 'No Ability',
		moves: ['splash', 'silktrap', 'stickyweb', 'helpinghand'],
	});
	function setup(species) {
		battle = common.createBattle({ gameType: 'doubles' }, [
			[mon(species), mon(), mon()],
			[mon(), mon(), mon()],
		]);
		battle.randomizer = n => n;
		battle.randomChance = (n, d) => n >= d;
		for (const s of battle.sides) for (const p of s.pokemon) p.hp = p.maxhp = p.baseMaxhp = 1000;
		return [battle.p1.active[0], battle.p2.active[0], battle.p1.active[1]];
	}
	function hit(p, q, id = 'tackle', extra = {}) {
		battle.clearActiveMove();
		const m = Object.assign(Dex.getActiveMove(id), { accuracy: true, willCrit: false }, extra);
		battle.actions.useMove(m, p, { target: q });
		const result = battle.activeMove;
		battle.clearActiveMove();
		return result;
	}
	function damage(p, q, id = 'tackle', extra = {}) {
		return battle.actions.getDamage(
			p,
			q,
			Object.assign(Dex.getActiveMove(id), { willCrit: false, ...extra })
		);
	}
	function switchBack() {
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
	}
	for (const [id, forms] of Object.entries(GuardPassiveGroups))
		for (const form of forms)
			it(form + ' receives the reviewed passive without selected duplication', () => {
				const expected = require('./passive-approval-overlays').current(form, [id]);
				assert.deepEqual(Dex.species.get(form).passives, expected);
				assert(
					!Object.values(Dex.species.get(form).abilities).some(a =>
						expected.includes(Dex.toID(a))
					)
				);
			});
	it('preserves all selected abilities, stats and out-of-scope passives', () => {
		const baseline = require('../../../artifacts/passive-guard-batch/baseline-species.json'),
			scope = new Set(Object.values(GuardPassiveGroups).flat());
		for (const [id, row] of Object.entries(baseline)) {
			const p = Dex.species.get(id);
			const reviewed = require('./passive-approval-overlays');
			assert.deepEqual(p.abilities, reviewed.abilities(id, { ...row.abilities }), id);
			assert.deepEqual(p.baseStats, reviewed.stats(id, row.baseStats), id);
			if (!scope.has(id)) assert.deepEqual(p.passives, reviewed.current(id, row.passives), id);
		}
		assert.deepEqual(Dex.species.get('belliboltmega').passives, ['levitate']);
	});
	it('Crobat retains full Inner Focus through selected suppression', () => {
		const [p, q] = setup('Crobat');
		p.addVolatile('gastroacid');
		assert(!p.addVolatile('flinch', q));
		battle.boost({ atk: -1 }, p, q, Dex.abilities.get('intimidate'));
		assert.equal(p.boosts.atk, 0);
	});
	it('Purugly halves Fire and Ice damage with Thick Fat and no longer triggers Rattled', () => {
		const [p, q, a] = setup('Purugly');
		hit(a, p, 'beatup', { damage: 10, multihit: 2 });
		assert.equal(p.boosts.spe, 0);
		for (const move of ['ember', 'icebeam']) {
			const reduced = damage(q, p, move);
			p.swappedPassives = [];
			assert(damage(q, p, move) > reduced);
			p.swappedPassives = undefined;
		}
	});
	for (const species of ['Spidops', 'Wugtrio']) {
		it(species + ' guards all hits, consumes only once and does not reset on ability restart', () => {
			const [p, q] = setup(species);
			if (species === 'Spidops') p.addVolatile('threadshelter');
			p.addVolatile('gastroacid');
			const expected = damage(q, p);
			const before = p.hp;
			hit(q, p, 'tackle', { multihit: 3 });
			assert.equal(before - p.hp, expected * 3);
			assert(damage(q, p) > expected);
			p.setAbility('Run Away');
			p.setAbility('No Ability');
			assert(damage(q, p) > expected);
		});
		for (const mode of ['miss', 'protect', 'immune'])
			it(species + ' does not spend guard on ' + mode, () => {
				const [p, q] = setup(species);
				if (species === 'Spidops') p.addVolatile('threadshelter');
				if (mode === 'protect') p.addVolatile('protect');
				if (mode === 'immune') p.setType('Ghost');
				hit(q, p, 'tackle', { accuracy: mode === 'miss' ? 0 : true });
				assert.equal(p.hp, 1000);
				assert(species === 'Spidops' ? p.volatiles.threadshelter : !p.m.buriedTrioSpent);
			});
		it(species + ' guards Substitute across hits and consumes it', () => {
			const [p, q] = setup(species);
			p.addVolatile('substitute');
			p.volatiles.substitute.hp = 500;
			if (species === 'Spidops') p.addVolatile('threadshelter');
			const d = damage(q, p);
			hit(q, p, 'tackle', { multihit: 2 });
			assert.equal(p.volatiles.substitute.hp, 500 - 2 * d);
			assert(species === 'Spidops' ? !p.volatiles.threadshelter : p.m.buriedTrioSpent);
		});
		it(species + ' genuine switching resets the entry state', () => {
			const [p, q] = setup(species);
			if (species === 'Spidops') p.addVolatile('threadshelter');
			hit(q, p);
			if (species === 'Spidops') p.addVolatile('threadshelter');
			switchBack();
			assert(!p.volatiles.threadshelter);
			assert(!p.m.buriedTrioSpent);
		});
	}
	it('Thread Shelter is granted by successful Silk Trap and Sticky Web only; never stacks', () => {
		const [p] = setup('Spidops');
		battle.makeChoices('move silktrap, move splash', 'move splash, move splash');
		assert(p.volatiles.threadshelter);
		p.removeVolatile('threadshelter');
		battle.makeChoices('move stickyweb, move splash', 'move splash, move splash');
		assert(p.volatiles.threadshelter);
		p.removeVolatile('threadshelter');
		battle.makeChoices('move stickyweb, move splash', 'move splash, move splash');
		assert(!p.volatiles.threadshelter);
	});
	it('failed Silk Trap does not grant Thread Shelter', () => {
		const [p] = setup('Spidops');
		battle.makeChoices('move silktrap, move splash', 'move splash, move splash');
		p.removeVolatile('threadshelter');
		battle.makeChoices('move silktrap, move splash', 'move splash, move splash');
		assert(!p.volatiles.threadshelter);
	});
	it('Buried Trio ignores ally damage', () => {
		const [p, q, a] = setup('Wugtrio');
		hit(a, p);
		assert(!p.m.buriedTrioSpent);
		hit(q, p);
		assert(p.m.buriedTrioSpent);
	});
	it('Elastic Belly heals only after the entire move, once per entry, through suppression', () => {
		const [p, q] = setup('Bellibolt');
		p.addVolatile('gastroacid');
		p.hp = 650;
		const seen = [],
			old = battle.runEvent.bind(battle);
		battle.runEvent = (e, ...args) => {
			if (e === 'DamagingHit') seen.push(p.hp);
			return old(e, ...args);
		};
		hit(q, p, 'tackle', { damage: 100, multihit: 3 });
		assert.deepEqual(seen, [550, 450, 350]);
		assert.equal(p.hp, 475);
		assert(p.m.elasticBellySpent);
		p.hp = 650;
		p.setAbility('Run Away');
		hit(q, p, 'tackle', { damage: 200 });
		assert.equal(p.hp, 450);
		switchBack();
		p.hp = 650;
		hit(q, p, 'tackle', { damage: 200 });
		assert.equal(p.hp, 575);
	});
	for (const mode of ['ally', 'substitute', 'below', 'faint'])
		it('Elastic Belly excludes ' + mode, () => {
			const [p, q, a] = setup('Bellibolt');
			p.hp = mode === 'below' ? 500 : 650;
			if (mode === 'substitute') {
				p.addVolatile('substitute');
				p.volatiles.substitute.hp = 500;
			}
			hit(mode === 'ally' ? a : q, p, 'tackle', { damage: mode === 'faint' ? 700 : 200 });
			assert(!p.m.elasticBellySpent);
		});
	for (const form of GuardPassiveGroups.feedback)
		it(form + ' marks sound HP damage despite suppression, without stacking', () => {
			const [p, q] = setup(form);
			p.addVolatile('gastroacid');
			const before = damage(q, p, 'hypervoice');
			hit(p, q, 'hypervoice', { damage: 10 });
			assert(q.volatiles.feedback);
			const after = damage(q, p, 'hypervoice');
			assert(after < before);
			hit(p, q, 'hypervoice', { damage: 10 });
			assert.equal(damage(q, p, 'hypervoice'), after);
			assert.equal(damage(q, p, 'tackle'), damage(q, p, 'tackle'));
		});
	it('Feedback ignores ally hits, non-sound attacks and Substitute-only damage', () => {
		const [p, q, a] = setup('Toxtricity');
		hit(p, a, 'bugbuzz', { damage: 10 });
		assert(!a.volatiles.feedback);
		hit(p, q, 'tackle', { damage: 10 });
		assert(!q.volatiles.feedback);
		q.addVolatile('substitute');
		hit(p, q, 'bugbuzz', { damage: 10, flags: { sound: 1 }, infiltrates: false });
		assert(!q.volatiles.feedback);
	});
	it('Feedback sources do not stack and switching one preserves only the other source', () => {
		const [p, q, a] = setup('Toxtricity');
		a.formeChange('Toxtricity-Low-Key');
		hit(p, q, 'hypervoice', { damage: 10 });
		const d = damage(q, p, 'hypervoice');
		hit(a, q, 'hypervoice', { damage: 10 });
		assert.equal(damage(q, p, 'hypervoice'), d);
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.equal(q.volatiles.feedback.sources.size, 1);
		battle.makeChoices('move splash, switch 3', 'move splash, move splash');
		assert(!q.volatiles.feedback);
	});
	it('Feedback disappears when marked foe switches', () => {
		const [p, q] = setup('Toxtricity');
		hit(p, q, 'hypervoice', { damage: 10 });
		battle.makeChoices('move splash, move splash', 'switch 3, move splash');
		assert(!q.volatiles.feedback);
	});

	for (const species of ['Spidops', 'Wugtrio'])
		it(species + ' reduces fixed damage across all hits', () => {
			const [p, q] = setup(species);
			if (species === 'Spidops') p.addVolatile('threadshelter');
			hit(q, p, 'tackle', { damage: 100, multihit: 3 });
			assert.equal(p.hp, species === 'Spidops' ? 775 : 790);
		});
	for (const status of ['psn', 'tox'])
		it(
			'Venom Thread ' + status + ' Speed never stacks and defensive effect requires poisoned foe',
			() => {
				const [p, q, a] = setup('Ariados');
				a.formeChange('Ariados-Mega');
				q.status = status;
				const base = q.storedStats.spe;
				assert.equal(q.getStat('spe'), Math.floor(base * 0.75));
				const d = damage(q, p);
				q.status = '';
				assert(d < damage(q, p));
				assert.equal(q.getStat('spe'), base);
				q.status = status;
				p.addVolatile('gastroacid');
				assert.equal(q.getStat('spe'), Math.floor(base * 0.75));
				assert.deepEqual(q.boosts, {
					atk: 0,
					def: 0,
					spa: 0,
					spd: 0,
					spe: 0,
					accuracy: 0,
					evasion: 0,
				});
			}
		);
	it('Venom Thread ends immediately on source switch', () => {
		const [p, q] = setup('Ariados');
		q.status = 'psn';
		const base = q.storedStats.spe;
		assert.equal(q.getStat('spe'), Math.floor(base * 0.75));
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.equal(q.getStat('spe'), base);
	});
	it('Silken Decoy includes Self Sufficient and Swarm exactly once with Venom Thread passive', () => {
		const [p] = setup('Ariados-Mega');
		p.setAbility('Silken Decoy');
		p.hp = 500;
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		assert.equal(p.hp, 562);
		assert.equal(battle.runEvent('Immunity', p, null, null, 'sandstorm'), false);
		assert.equal(battle.runEvent('Immunity', p, null, null, 'hail'), false);
		const { AbilityComponents } = require('../../../dist/data/ability-components');
		assert.deepEqual(AbilityComponents.silkendecoy, ['selfsufficient', 'swarm', 'crimsonscorpion']);
		assert.deepEqual(p.getPassives(), ['venomthread']);
	});
	it('Restorative Chime sound hits heal self and adjacent ally once across spread/multihit', () => {
		const [p, q, a] = setup('Chimecho');
		p.setAbility('Restorative Chime');
		p.hp = a.hp = 500;
		hit(p, q, 'hypervoice', { damage: 10, multihit: 3 });
		battle.runEvent('AfterMove', p, q, battle.dex.getActiveMove('splash'));
		assert.equal(p.hp, 500); // useMove alone deliberately excludes the runMove AfterMove boundary
		battle.makeChoices('move splash, move splash', 'move splash, move splash');
		p.moveSlots[0] = { ...p.moveSlots[0], id: 'hypervoice', move: 'Hyper Voice' };
		battle.makeChoices('move hypervoice, move splash', 'move splash, move splash');
		assert.equal(p.hp, 625);
		assert.equal(a.hp, 625);
		assert.deepEqual(p.getPassives(), ['levitate']);
	});
	for (const mode of ['heal', 'safeguard', 'cure', 'failed'])
		it('Restorative Chime Heal Bell ' + mode + ' uses real outcome despite callback return', () => {
			const [p, q, a] = setup('Chimecho');
			p.setAbility('Restorative Chime');
			a.hp = 500;
			if (mode === 'heal') p.hp = 500;
			if (mode !== 'safeguard') p.side.addSideCondition('safeguard', p);
			if (mode === 'cure') a.status = 'par';
			p.moveSlots[0] = { ...p.moveSlots[0], id: 'healbell', move: 'Heal Bell' };
			battle.makeChoices('move healbell, move splash', 'move splash, move splash');
			assert.equal(a.hp, mode === 'failed' ? 562 : 687);
			assert.equal(p.hp, mode === 'heal' ? 812 : 1000);
			if (mode === 'cure') assert.equal(a.status, '');
		});
	it('Restorative Chime ally-only Boomburst fails to trigger healing', () => {
		const [p, q, a] = setup('Chimecho');
		p.setAbility('Restorative Chime');
		p.hp = a.hp = 500;
		for (const foe of battle.p2.active) foe.setType('Ghost');
		p.moveSlots[0] = { ...p.moveSlots[0], id: 'boomburst', move: 'Boomburst' };
		battle.makeChoices('move boomburst, move splash', 'move splash, move splash');
		assert.equal(p.hp, 500);
		assert(a.hp < 500);
		assert.notEqual(p.m.restorativeSoundTurn, battle.turn - 1);
	});
	it('Restorative Chime no longer cures recipients through Recover or delayed Wish', () => {
		const [p, q, a] = setup('Chimecho');
		p.setAbility('Restorative Chime');
		p.hp = 500;
		p.status = 'par';
		hit(p, p, 'recover');
		assert.equal(p.status, 'par');
		p.status = '';
		p.moveSlots[0] = { ...p.moveSlots[0], id: 'wish', move: 'Wish' };
		battle.makeChoices('move wish, move splash', 'move splash, move splash');
		const reserve = battle.p1.pokemon[2];
		reserve.hp = 500;
		reserve.status = 'par';
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert.equal(reserve.status, 'par');
	});
	it('Legacy Comforting Presence is suppressed as a selected ability; Delcatty retains Moonlit Prowl', () => {
		const [p, q, a] = setup('Mew');
		p.setAbility('Comforting Presence');
		p.addVolatile('gastroacid');
		a.hp = 500;
		hit(p, a, 'decorate');
		assert.equal(a.hp, 500);
		assert.deepEqual(Dex.species.get('Delcatty').passives, ['moonlitprowl']);
	});
	it('Legacy Comforting Presence heals successful ally status once per turn while active', () => {
		const [p, q, a] = setup('Mew');
		p.setAbility('Comforting Presence');
		a.hp = 500;
		hit(p, a, 'decorate');
		assert.equal(a.hp, 562);
		hit(p, a, 'decorate');
		assert.equal(a.hp, 562);
		battle.turn++;
		a.removeVolatile('helpinghand');
		hit(p, a, 'decorate');
		assert.equal(a.hp, 624);
	});
	it('Comforting Presence ignores self, foe, failed and Substitute-blocked moves', () => {
		const [p, q, a] = setup('Mew');
		p.setAbility('Comforting Presence');
		p.hp = a.hp = q.hp = 500;
		hit(p, p, 'splash');
		assert.equal(p.hp, 500);
		hit(p, q, 'growl');
		assert.equal(q.hp, 500);
		a.boosts.atk = 6;
		hit(p, a, 'swagger', { accuracy: 0 });
		assert.equal(a.hp, 500);
		a.addVolatile('substitute');
		hit(p, a, 'growl');
		assert.equal(a.hp, 500);
	});
	for (const species of ['Spidops', 'Wugtrio'])
		it(species + ' reduces fixed Substitute hits without double application', () => {
			const [p, q] = setup(species);
			p.addVolatile('substitute');
			p.volatiles.substitute.hp = 500;
			if (species === 'Spidops') p.addVolatile('threadshelter');
			hit(q, p, 'tackle', { damage: 100, multihit: 3 });
			assert.equal(p.volatiles.substitute.hp, species === 'Spidops' ? 275 : 290);
		});
	it('Elastic Belly respects Heal Block, spends the trigger, and never heals residual crossing', () => {
		const [p, q] = setup('Bellibolt');
		p.hp = 650;
		p.addVolatile('healblock', q);
		hit(q, p, 'tackle', { damage: 200 });
		assert.equal(p.hp, 450);
		assert(p.m.elasticBellySpent);
		p.removeVolatile('healblock');
		p.hp = 650;
		hit(q, p, 'tackle', { damage: 200 });
		assert.equal(p.hp, 450);
	});
	it('Feedback removes marks on faint and does not restore old marks on reentry', () => {
		const [p, q] = setup('Toxtricity');
		hit(p, q, 'bugbuzz', { damage: 10 });
		assert(q.volatiles.feedback);
		switchBack();
		assert(!q.volatiles.feedback);
		hit(p, q, 'bugbuzz', { damage: 10 });
		p.faint();
		battle.faintMessages();
		assert(!q.volatiles.feedback);
	});
	it('Comforting Presence does not spend its turn on full HP or blocked healing', () => {
		const [p, q, a] = setup('Mew');
		p.setAbility('Comforting Presence');
		hit(p, a, 'decorate');
		assert.notEqual(p.m.comfortingPresenceTurn, battle.turn);
		a.hp = 500;
		a.addVolatile('healblock', q);
		hit(p, a, 'decorate');
		assert.equal(a.hp, 500);
		assert.notEqual(p.m.comfortingPresenceTurn, battle.turn);
		a.removeVolatile('healblock');
		hit(p, a, 'decorate');
		assert.equal(a.hp, 562);
	});
	it('Restorative Chime is suppressed normally while Levitate remains passive', () => {
		const [p, q, a] = setup('Chimecho');
		p.setAbility('Restorative Chime');
		p.addVolatile('gastroacid');
		p.hp = a.hp = 500;
		p.moveSlots[0] = { ...p.moveSlots[0], id: 'hypervoice', move: 'Hyper Voice' };
		battle.makeChoices('move hypervoice, move splash', 'move splash, move splash');
		assert.equal(p.hp, 500);
		assert.equal(a.hp, 500);
		assert(!p.isGrounded());
	});
	it('Restorative Chime cannot heal a user knocked out by sound-move recoil reactions', () => {
		const [p, q, a] = setup('Chimecho');
		p.setAbility('Restorative Chime');
		p.hp = 0;
		p.fainted = true;
		a.hp = 500;
		const m = Dex.getActiveMove('hypervoice');
		m.restorativeChimeOpposingHit = true;
		Dex.abilities.get('restorativechime').onAfterMove.call(battle, p, q, m);
		assert.equal(a.hp, 500);
	});

	it('Feedback marks are removed on source departure even after Transform removes the passive', () => {
		const [p, q] = setup('Toxtricity');
		hit(p, q, 'bugbuzz', { damage: 10 });
		assert(q.volatiles.feedback);
		p.transformInto(q);
		assert(!p.getPassives().includes('feedback'));
		battle.makeChoices('switch 3, move splash', 'move splash, move splash');
		assert(!q.volatiles.feedback);
	});
	it('the new passive guards are not suppressed by Neutralizing Gas or Mold Breaker', () => {
		const [p, q] = setup('Wugtrio');
		q.setAbility('Neutralizing Gas');
		hit(q, p, 'tackle', { damage: 100 });
		assert.equal(p.hp, 930);
		switchBack();
		q.setAbility('Mold Breaker');
		hit(q, p, 'tackle', { damage: 100 });
		assert.equal(p.hp, 860);
	});
});
