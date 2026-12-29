'use strict';
const assert = require('assert').strict,
	common = require('../../common'),
	{ Dex } = require('../../../dist/sim');
let battle;
const mon = (species = 'Mew', ability = 'No Ability') => ({
	species,
	ability,
	moves: ['tackle', 'splash', 'protect'],
});
function setup() {
	battle = common.createBattle({ gameType: 'doubles' }, [
		[mon('Nidoqueen', "Matriarch's Vigil"), mon(), mon()],
		[mon(), mon()],
	]);
	if (battle.requestState === 'teampreview') battle.makeChoices();
	battle.field.terrain = '';
	const p = battle.p1.active[0],
		a = battle.p1.active[1],
		q = battle.p2.active[0];
	for (const x of [p, a, q]) x.hp = x.maxhp = x.baseMaxhp = 1000;
	return [p, a, q];
}
function hit(source, target, extra = {}) {
	battle.actions.runMove(
		Object.assign(
			Dex.getActiveMove('tackle'),
			{ accuracy: true, willCrit: false, secondaries: null, damage: 100 },
			extra
		),
		source,
		source.getLocOf(target)
	);
}
describe('Approved Nido pair and defensive passive swaps', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const self of [false, true])
		it('whole multihit emergency boosts injured ' + (self ? 'self' : 'ally') + ' once', () => {
			const [p, a, q] = setup(),
				target = self ? p : a;
			target.hp = 650;
			const during = [];
			hit(q, target, {
				multihit: 3,
				onAfterHit() {
					during.push(target.boosts.def);
				},
			});
			assert.deepEqual(during, [0, 0, 0]);
			assert.equal(target.boosts.def, 1);
			assert.equal(target.boosts.spd, 1);
			assert(p.m.matriarchVigilUsed);
			p.setAbility('No Ability');
			p.setAbility("Matriarch's Vigil");
			const other = self ? a : p;
			other.hp = 550;
			hit(q, other);
			assert.equal(other.boosts.def, 0);
		});
	for (const kind of ['friendly', 'residual', 'substitute', 'faint', 'alreadyLow', 'suppressed'])
		it('excludes ' + kind, () => {
			const [p, a, q] = setup();
			a.hp = kind === 'alreadyLow' ? 400 : 550;
			if (kind === 'substitute') {
				a.addVolatile('substitute');
				a.volatiles.substitute.hp = 999;
			}
			if (kind === 'suppressed') p.addVolatile('gastroacid', q);
			if (kind === 'residual') battle.damage(100, a, q, Dex.conditions.get('psn'));
			else hit(kind === 'friendly' ? p : q, a, { damage: kind === 'faint' ? 600 : 100 });
			assert.equal(a.boosts.def, 0);
			assert(!p.m.matriarchVigilUsed);
		});
	it('Sweet Veil blocks sleep and Yawn for both allies while Royal Aegis is active', () => {
		const [p, a, q] = setup();
		for (const target of [p, a]) {
			assert(!target.trySetStatus('slp', q, Dex.moves.get('spore')));
			assert(!target.addVolatile('yawn', q, Dex.moves.get('yawn')));
		}
		p.addVolatile('gastroacid');
		assert(a.addVolatile('yawn', q, Dex.moves.get('yawn')));
		assert(p.trySetStatus('slp', q, Dex.moves.get('spore')));
	});
	it('full components remain separate from Rivalry', () => {
		const [p, a, q] = setup();
		assert(p.hasAbility('thickfat'));
		assert(!p.hasAbility('aromaveil'));
		assert(p.hasAbility('powerdrill'));
		assert(!p.hasAbility('friendguard'));
		assert(p.hasAbility('sweetveil'));
		assert.deepEqual(p.getPassives(), ['rivalry']);
		assert.equal(battle.runEvent('ModifyDamage', q, a, Dex.getActiveMove('tackle'), 100), 75);
		assert.equal(battle.runEvent('ModifyAtk', q, p, Dex.getActiveMove('firepunch'), 100), 50);
		battle.actions.useMove('taunt', q, { target: a });
		assert(a.volatiles.taunt);
	});
	it('Patriarch has full components, category adaptation and crit without blanket boost', () => {
		const [p, a, q] = setup();
		p.setAbility("Patriarch's Wrath");
		assert.equal(p.boosts.accuracy, 0);
		assert.equal(battle.runEvent('ModifyCritRatio', p, q, battle.dex.getActiveMove('tackle'), 1), 2);
		q.gender = 'M';
		p.gender = 'F';
		for (const [id, power] of [
			['tackle', 100],
			['hornattack', 150],
			['drillrun', 150],
			['irontail', 150],
		])
			assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove(id), 100), power, id);
		p.storedStats.atk = 400;
		p.storedStats.spa = 50;
		let move = Dex.getActiveMove('sludgebomb');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert.equal(move.category, 'Physical');
		p.storedStats.atk = 40;
		p.storedStats.spa = 500;
		move = Dex.getActiveMove('earthquake');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert.equal(move.category, 'Special');
		assert.equal(battle.runEvent('ModifyCritRatio', p, q, Dex.getActiveMove('irontail'), 1), 3);
		battle.field.terrain = 'rockyterrain';
		assert.equal(battle.runEvent('BasePower', p, q, Dex.getActiveMove('hornattack'), 100), 300);
		move = Dex.getActiveMove('hornattack');
		battle.runEvent('ModifyMove', p, q, move, move);
		assert(!move.flags.protect);
	});
	it('matches the reviewed distribution including subsequent approved revisions', () => {
		const before = require('../../../artifacts/nido-dragonite-before.json');
		// Later explicit approvals override only these expectations; retain the historical fixture.
		const approvedStats = {
			mewtwomegax: { hp: 106, atk: 195, def: 130, spa: 99, spd: 100, spe: 150 },
			mewtwomegay: { hp: 106, atk: 90, def: 100, spa: 199, spd: 130, spe: 155 },
			probopass: { hp: 75, atk: 35, def: 150, spa: 110, spd: 155, spe: 25 },
			stunfisk: { hp: 109, atk: 66, def: 105, spa: 115, spd: 113, spe: 32 },
			stunfiskgalar: { hp: 109, atk: 115, def: 113, spa: 66, spd: 105, spe: 32 },
			staraptor: { hp: 85, atk: 120, def: 80, spa: 50, spd: 70, spe: 105 },
			staraptormega: { hp: 85, atk: 145, def: 110, spa: 60, spd: 100, spe: 110 },
			sevipermega: { hp: 75, atk: 132, def: 113, spa: 100, spd: 110, spe: 65 },
			mightyena: { hp: 90, atk: 115, def: 80, spa: 75, spd: 80, spe: 110 },
			mightyenadeso: { hp: 90, atk: 115, def: 80, spa: 75, spd: 80, spe: 110 },
			toxicroak: { hp: 83, atk: 115, def: 70, spa: 105, spd: 70, spe: 92 },
			toxicroakdeso: { hp: 83, atk: 115, def: 70, spa: 105, spd: 70, spe: 92 },
			cinccinodeso: { hp: 75, atk: 105, def: 75, spa: 70, spd: 75, spe: 120 },
		};
		const approvedPassives = {
			clefable: ['friendguard'],
			rapidashgalar: ['guidinggallop'],
			hitmonlee: ['bruteforce'],
			hitmonchan: ['ironfist'],
			hitmontop: ['scrappy'],
			mightyena: ['rattled'],
			mightyenadeso: ['rattled'],
			milotic: ['marvelscale'],
			miloticterajuma: ['marvelscale'],
			miloticmega: ['marvelscale'],
			miloticaevian: ['marvelscale'],
			kecleon: ['protean'],
			drifblim: ['flareboost'],
			cinccino: ['shielddust'],
			cinccinodeso: ['shielddust'],
		};
		const approvedSlots = {
			nidoking: { H: 'Royal Onslaught' },
			clefable: { 1: 'Magic Guard' },
			rapidashgalar: { 0: 'Psychic Surge' },
			kecleon: { 1: 'Pickpocket' },
			drifblim: { H: 'Aftermath' },
			nidoqueen: { H: 'Royal Aegis' },
		};
		for (const old of before) {
			const s = Dex.species.get(old.id);
			assert.deepEqual(
				s.types,
				require('./passive-approval-overlays').types(
					old.id,
					{ gorebyss: ['Water', 'Fairy'], huntail: ['Water', 'Dark'] }[old.id] || old.types
				)
			);
			assert.deepEqual(
				s.baseStats,
				require('./passive-approval-overlays').stats(
					old.id,
					approvedStats[old.id] ||
					(old.id === 'kingdra' ? { ...old.stats, atk: 105, spa: 105 } : old.stats)
				),
				old.id
			);
			assert.deepEqual(
				s.abilities,
				require('./passive-approval-overlays').abilities(old.id, {
					...old.abilities,
					...approvedSlots[old.id],
				}),
				old.id
			);
			assert.deepEqual(
				s.passives,
				require('./passive-approval-overlays').current(
					old.id,
					approvedPassives[old.id] || old.passives
				),
				old.id
			);
		}
		assert.deepEqual(Dex.species.get('duraludon').passives, ['keeneye']);
		assert.deepEqual(Dex.species.get('murkrow').passives, ['infiltrator']);
		assert.deepEqual(Dex.species.get('porygon2').passives, ['download']);
		assert.deepEqual(Dex.species.get('dusclops').passives, ['frisk']);
		assert.deepEqual(Dex.species.get('gligar').passives, ['poisontouch']);
		assert.deepEqual(Dex.species.get('corsolagalar').passives, ['infiltrator']);
		assert.deepEqual(Dex.species.get('mightyena').passives, ['rivalry']);
		assert.deepEqual(Dex.species.get('mightyenadeso').passives, ['rivalry']);
		assert.deepEqual(Dex.species.get('toxicroakdeso').passives, ['misalignedstars']);
		assert.deepEqual(Dex.species.get('cinccinodeso').passives, ['shielddust']);
		assert.equal(Dex.species.get('nidoking').abilities.H, 'Royal Onslaught');
		assert.equal(Dex.species.get('nidoqueen').abilities.H, 'Royal Aegis');
		for (const [id, passive] of [
			['arcaninehisui', 'flashfire'],
			['dragonite', 'championscommand'],
			['dragonitemega', 'multiscale'],
		])
			assert.deepEqual(Dex.species.get(id).passives, [passive]);
	});
});
