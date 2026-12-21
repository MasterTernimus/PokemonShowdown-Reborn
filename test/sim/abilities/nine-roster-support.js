'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');

describe('Nine roster support interactions', () => {
	let b;
	function start(species, ability, moves, doubles = false) {
		const set = (s, ab, ms) => ({ species: s, ability: ab, moves: ms });
		const plain = () => set('Mew', 'No Ability', ['splash', 'tackle', 'protect', 'flashcannon']);
		b = common.createBattle({ gameType: doubles ? 'doubles' : 'singles' }, [[set(species, ability, moves), plain(), plain()], [plain(), plain(), plain()]]);
		b.randomizer = n => n;
		for (const p of b.getAllActive()) p.hp = p.maxhp = p.baseMaxhp = 4000;
		return [b.p1.active[0], b.p2.active[0], b.p1.active[1]];
	}
	function hit(user, target, id) {
		const move = b.dex.getActiveMove(id);
		move.accuracy = true;
		move.willCrit = false;
		const hp = target.hp;
		b.actions.useMove(move, user, { target });
		b.clearActiveMove();
		return hp - target.hp;
	}
	afterEach(() => b?.destroy());
	it('Wailord drops the higher staged offense, with Attack winning ties', () => {
		const [p, t] = start('Wailord', 'Deep Resonance', ['psychicnoise']);
		t.storedStats.spa = t.storedStats.atk;
		hit(p, t, 'psychicnoise');
		assert.equal(t.boosts.atk, -1);
		hit(p, t, 'psychicnoise');
		assert.equal(t.boosts.spa, -1);
	});
	it('Twin Focus gives each Psychic hit 15% more power without boosting coverage', () => {
		const [p, t] = start('Farigiraf', 'Twin Focus', ['twinbeam', 'psyshock', 'hypervoice']);
		const damage = (id, basePower) => {
			const move = Object.assign(b.dex.getActiveMove(id), { basePower, willCrit: false, accuracy: true });
			const hp = t.hp;
			b.actions.useMove(move, p, { target: t });
			b.clearActiveMove();
			return hp - t.hp;
		};
		const twin = damage('twinbeam', 60);
		const psychic = damage('psyshock', 100);
		const normal = damage('hypervoice', 100);
		p.setAbility('No Ability');
		assert.equal(twin, damage('twinbeam', 69));
		assert.equal(psychic, damage('psyshock', 115));
		assert.equal(normal, damage('hypervoice', 100));
	});
	for (const screen of ['lightscreen', 'auroraveil']) it('Twin Focus respects ' + screen + ' on both Twin Beam hits', () => {
		const [p, t] = start('Farigiraf', 'Twin Focus', ['twinbeam']);
		const plain = hit(p, t, 'twinbeam');
		t.side.addSideCondition(screen, t);
		const screened = hit(p, t, 'twinbeam');
		assert(Math.abs(screened - plain * 0.5) <= 3, [screened, plain].join('/'));
		t.addVolatile('substitute', t);
		t.volatiles.substitute.hp = 1;
		const sub = hit(p, t, 'twinbeam');
		assert(Math.abs(sub - plain / 4) <= 2, [sub, plain].join('/'));
		assert(t.side.sideConditions[screen]);
	});
	it('Furret clears negative Speed only on its first opposing Substitute break', () => {
		const [p, t] = start('Furret', 'Spring Fur', ['substitute']);
		for (const expected of [0, -2]) {
			p.boosts.spe = -2;
			p.addVolatile('substitute', p);
			p.volatiles.substitute.hp = 1;
			hit(t, p, 'tackle');
			assert.equal(p.boosts.spe, expected);
			assert.equal(p.boosts.atk, 1);
		}
	});
	it('Solrock distinguishes naturally grounded foes, independently grounded Flying foes, and Gravity-grounded Levitate', () => {
		const [p, t] = start('Solrock', 'Gravity Well', ['solarpledge']);
		assert(b.field.getPseudoWeather('gravity'));
		hit(p, t, 'solarpledge');
		assert.equal(t.boosts.def, 0);
		t.setType('Flying');
		t.setItem('ironball');
		hit(p, t, 'solarpledge');
		assert.equal(t.boosts.def, 0);
		t.setType('Psychic');
		t.takeItem();
		t.setAbility('Levitate');
		hit(p, t, 'solarpledge');
		hit(p, t, 'solarpledge');
		assert.equal(t.boosts.def, -1);
	});
	it('Solar Pledge earns the Gravity Well drop against a normally airborne Flying type, but only under Gravity', () => {
		const [p, t] = start('Solrock', 'Gravity Well', ['solarpledge']);
		t.setType('Flying');
		b.field.removePseudoWeather('gravity');
		hit(p, t, 'solarpledge');
		assert.equal(t.boosts.def, 0);
		b.field.addPseudoWeather('gravity', p);
		hit(p, t, 'solarpledge');
		assert.equal(t.boosts.def, -1);
	});
	it('Heliolisk heals only from a converted hit into its own Ground immunity', () => {
		const [p, t] = start('Heliolisk', 'Frill Flash', ['electrify', 'splash']);
		p.hp = 2000;
		p.boosts.spe = 6;
		hit(t, p, 'thundershock');
		assert.equal(p.hp, 2000);
		b.makeChoices('move electrify', 'move tackle');
		assert.equal(p.hp, 2500);
		assert.equal(t.volatiles.disable.move, 'tackle');
		b.makeChoices('move electrify', 'move flashcannon');
		assert.equal(p.hp, 2500);
	});
	it('Perrserker shares a single turn allowance between allied Steel and its own contact hits', () => {
		const [p, t, ally] = start('Perrserker', 'Steely Spirit', ['ironhead'], true);
		p.hp = 2000;
		hit(ally, t, 'watergun');
		assert.equal(p.hp, 2000);
		hit(ally, t, 'flashcannon');
		assert.equal(p.hp, 2250);
		hit(p, t, 'ironhead');
		assert.equal(p.hp, 2250);
	});
	for (const blocked of [false, true]) it('Alolan Golem Volt Switch hands off its web clear only on fresh Heal Block, existing=' + blocked, () => {
		const [p, t] = start('Golem-Alola', 'Siege Magnet', ['voltswitch']);
		if (blocked) t.addVolatile('healblock', p);
		p.side.addSideCondition('stickyweb', t);
		b.makeChoices('move voltswitch', 'move splash');
		assert(t.volatiles.healblock);
		b.makeChoices('switch 2', '');
		assert.equal(!!p.side.sideConditions.stickyweb, blocked);
		assert.equal(b.p1.active[0].boosts.spe, blocked ? -1 : 0);
	});
	it('Diggersby clears a single layer on the damaging turn of Dig, once per entry', () => {
		const [p, t] = start('Diggersby', 'Bore Tunnel', ['dig']);
		for (let i = 0; i < 3; i++) p.side.addSideCondition('spikes', t);
		for (const layers of [3, 2, 2, 2]) {
			b.makeChoices('move dig', 'move splash');
			assert.equal(p.side.sideConditions.spikes.layers, layers);
		}
	});
	it('Dig can strip a layer through Substitute while blocked Dig preserves the removal', () => {
		const [p, t] = start('Diggersby', 'Bore Tunnel', ['dig']);
		p.side.addSideCondition('spikes', t);
		b.field.addPseudoWeather('gravity', p);
		t.addVolatile('protect', t);
		hit(p, t, 'dig');
		assert(p.side.sideConditions.spikes);
		t.removeVolatile('protect');
		t.addVolatile('substitute', t);
		hit(p, t, 'dig');
		assert(!p.side.sideConditions.spikes);
	});
	it('Rabsca cures its partner when activating Trick Room, once per entry', () => {
		const [p, t, ally] = start('Rabsca', 'Cradle Ward', ['trickroom'], true);
		ally.setStatus('brn', t);
		hit(p, p, 'trickroom');
		assert.equal(ally.status, '');
		assert(p.side.sideConditions.safeguard);
		p.side.removeSideCondition('safeguard');
		ally.setStatus('brn', t);
		hit(p, p, 'trickroom');
		assert.equal(ally.status, 'brn');
		hit(p, p, 'trickroom');
		assert.equal(ally.status, 'brn');
	});
});
