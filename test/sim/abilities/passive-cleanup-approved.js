'use strict';
const assert = require('assert').strict,
	common = require('../../common');
const { Dex } = require('../../../dist/sim');
let battle;
function setup(species = 'Gliscor', ability = 'Venom Pincer', foe = 'Mew', foeAbility = 'No Ability') {
	battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
		[{ species, ability, moves: ['poisonjab', 'tackle', 'splash'] }],
		[{ species: foe, ability: foeAbility, moves: ['splash'] }],
	]);
	battle.makeChoices('team 1', 'team 1');
	const p = battle.p1.active[0],
		q = battle.p2.active[0];
	p.formeChange(species, null, true);
	p.setAbility(ability);
	q.setAbility(foeAbility);
	battle.field.terrain = '';
	battle.field.weather = '';
	for (const x of [p, q]) x.hp = x.maxhp = x.baseMaxhp = 1600;
	return [p, q];
}
function attack(p, q, id = 'tackle', props = {}) {
	const move = Object.assign(
		Dex.getActiveMove(id),
		{ accuracy: true, willCrit: false, secondaries: null },
		props
	);
	battle.actions.useMove(move, p, { target: q });
}
function residual(p) {
	battle.runEvent('Residual', p);
}
describe('Approved ordinary passive cleanup', () => {
	afterEach(() => {
		battle?.destroy();
		battle = null;
	});
	for (const type of ['Ice', 'Water'])
		for (const status of ['brn', 'psn', ''])
			it('Freezer Burn damage: ' + type + '/' + status, () => {
				const [p, q] = setup('Glalie-Mega', 'Freezer Burn');
				q.status = status;
				const move = Object.assign(Dex.getActiveMove('icebeam'), { type });
				assert.equal(
					battle.runEvent('ModifyDamage', p, q, move, 100),
					type === 'Ice' && status === 'brn' ? 120 : 100
				);
				p.addVolatile('gastroacid', q);
				assert.equal(battle.runEvent('ModifyDamage', p, q, move, 100), 100);
			});
	it('Freezer Burn recognizes Refrigerate conversion before its conditional bonus', () => {
		const [p, q] = setup('Glalie-Mega', 'Freezer Burn');
		q.status = 'brn';
		const move = Dex.getActiveMove('tackle');
		battle.runEvent('ModifyType', p, q, move, move);
		assert.equal(move.type, 'Ice');
		assert.equal(battle.runEvent('ModifyDamage', p, q, move, 100), 120);
		assert.deepEqual(p.getPassives(), ['refrigerate']);
	});
	it('retains the approved species records with subsequent explicit revisions', () => {
		const before = require('../../../artifacts/passive-cleanup-before.json');
		const passives = {
			conkeldurr: ['stamina'],
			gyarados: ['intimidate'],
			milotic: ['waterabsorb'],
			raichualola: ['static'],
			wishiwashisevii: ['infiltrator'],
			wishiwashiseviischooling: ['infiltrator'],
			gliscor: ['poisonheal'],
			gliscoralt: ['poisonheal'],
		};
		const slots = {
			gyarados: 'Unbridled Wrath',
			crobatalt: 'Poison Touch',
			gastrodonazzy: 'Rain Dish',
			gastrodonazzy2: 'Rain Dish',
			gliscor: 'Venom Pincer',
			gliscoralt: 'Venom Pincer',
		};
		const revisions = require('./gmax-snapshot-approved-overrides.json');
		const revisedStats = {
			mewtwomegax: [106, 195, 130, 99, 100, 150],
			mewtwomegay: [106, 90, 100, 199, 130, 155],
			probopass: [75, 35, 150, 110, 155, 25],
			stunfisk: [109, 66, 105, 115, 113, 32],
			stunfiskgalar: [109, 115, 113, 66, 105, 32],
			staraptor: [85, 120, 80, 50, 70, 105],
			staraptormega: [85, 140, 110, 60, 100, 115],
			sevipermega: [75, 132, 113, 100, 110, 65],
			kingdra: [85, 105, 90, 105, 90, 95],
			mightyena: [90, 115, 80, 75, 80, 110],
			mightyenadeso: [90, 115, 80, 75, 80, 110],
			toxicroak: [83, 115, 70, 105, 70, 92],
			toxicroakdeso: [83, 115, 70, 105, 70, 92],
			cinccinodeso: [75, 105, 75, 70, 75, 120],
		};
		for (const old of before) {
			const s = Dex.species.get(old.id);
			assert.deepEqual(
				s.passives,
				require('./passive-approval-overlays').current(
					old.id,
					revisions.passives[old.id] || passives[old.id] || old.passives
				),
				old.id
			);
			assert.deepEqual(
				s.abilities,
				require('./passive-approval-overlays').abilities(
					old.id,
					revisions.abilities[old.id] ||
					(old.id === 'silvally' ?
						{ 0: 'RKS System', 1: 'Adaptive Arsenal', H: 'Memory Leak' } :
						old.id === 'conkeldurr' ?
							{ ...old.abilities, 1: 'Rocky Payload' } :
							slots[old.id] ?
								{ ...old.abilities, 0: slots[old.id] } :
								{ ...old.abilities })
				),
				old.id
			);
			assert.deepEqual(
				Object.values(s.baseStats),
				Object.values(
					require('./passive-approval-overlays').stats(
						old.id,
						revisedStats[old.id] ?
							Object.fromEntries(
								['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map((k, i) => [
									k,
									revisedStats[old.id][i],
								])
							) :
							old.stats
					)
				),
				old.id
			);
			assert.deepEqual(
				s.types,
				require('./passive-approval-overlays').types(
					old.id,
					{ gorebyss: ['Water', 'Fairy'], huntail: ['Water', 'Dark'] }[old.id] || old.types
				)
			);
		}
	});
	for (const ability of ['Venom Pincer', 'Toxic Boost', 'Wind Rider', 'Poison Heal'])
		for (const suppressed of [false, true])
			it('Gliscor Poison Heal heals once with ' + ability + ' suppressed=' + suppressed, () => {
				const [p, q] = setup('Gliscor', ability);
				if (suppressed) p.addVolatile('gastroacid', q);
				p.status = 'psn';
				p.hp = 800;
				residual(p);
				assert.equal(p.hp, 1000);
				assert.equal(p.status, 'psn');
			});
	for (const ability of ['No Ability', 'Shield Dust'])
		for (const item of ['', 'Covert Cloak'])
			it('Poison Touch respects ' + ability + ' / ' + item, () => {
				const [p, q] = setup('Gliscor', 'Venom Pincer', 'Mew', ability);
				q.setItem(item);
				battle.randomChance = (n, d) => n === 3 && d === 10;
				attack(p, q);
				assert.equal(q.status, ability === 'Shield Dust' || item ? '' : 'psn');
			});
	for (const foe of ['Steelix', 'Muk'])
		it('Poison Touch respects ' + foe + ' immunity', () => {
			const [p, q] = setup('Gliscor', 'Venom Pincer', foe);
			battle.randomChance = () => true;
			attack(p, q);
			assert.equal(q.status, '');
		});
	it('only contact attacks trigger its 30% roll; no incoming Poison Point', () => {
		const [p, q] = setup();
		let rolls = 0;
		battle.randomChance = (n, d) => {
			if (n === 3 && d === 10) rolls++;
			return false;
		};
		attack(p, q, 'watergun');
		assert.equal(rolls, 0);
		attack(p, q);
		assert.equal(rolls, 1);
		attack(q, p);
		assert.equal(rolls, 1);
	});
	it('Venom Pincer no longer grants Hyper Cutter', () => {
		const [p, q] = setup();
		battle.boost({ atk: -1 }, p, q);
		assert.equal(p.boosts.atk, -1);
	});
	it('selected package has no bonus Poison STAB, healing or curing on nonrecipients', () => {
		const [p, q] = setup('Mew');
		const m = Dex.getActiveMove('poisonjab');
		assert.equal(battle.runEvent('ModifySTAB', p, q, m, 1), 1);
		p.setType('Poison');
		assert.equal(battle.runEvent('ModifySTAB', p, q, m, 1.5), 1.5);
		p.hp = 800;
		p.status = 'brn';
		residual(p);
		assert.equal(p.status, 'brn');
		assert(p.hp <= 800);
		assert(!p.getAbility().onResidual);
		assert(!p.getAbility().onDamage);
		assert(!p.getAbility().onDamagingHit);
	});
	it('Milotic retains one Marvel Scale passive through suppression', () => {
		const [p, q] = setup('Milotic', 'Prism Scale');
		p.addVolatile('gastroacid', q);
		battle.field.terrain = 'fairytaleterrain';
		assert.equal(battle.runEvent('ModifyDef', p, null, null, 100), 150);
	});
	it('Alolan Raichu keeps Surge Surfer passive while selected Static respects suppression', () => {
		const [p, q] = setup('Raichu-Alola', 'Static');
		assert.deepEqual(p.getPassives(), ['surgesurfer']);
		battle.randomChance = () => true;
		attack(q, p);
		assert.equal(q.status, 'par');
		q.cureStatus();
		p.addVolatile('gastroacid', q);
		attack(q, p);
		assert.equal(q.status, '');
		battle.field.terrain = 'electricterrain';
		assert.equal(battle.runEvent('ModifySpe', p, null, null, 100), 200);
	});
	for (const species of ['Wishiwashi-Sevii', 'Wishiwashi-Sevii-Schooling'])
		it(species + ' retains Misaligned Stars through suppression', () => {
			const [p, q] = setup(species, 'No Ability');
			p.addVolatile('gastroacid', q);
			assert.deepEqual(p.getPassives(), ['misalignedstars']);
			attack(q, p, 'watergun');
			const hp = p.hp;
			assert(hp < 1600);
			attack(q, p, 'watergun');
			assert(p.hp > hp, 'the repeated move is blocked and heals');
		});
	it('Includes are unique and custom descriptions survive contextual rendering', () => {
		const { getAbilityDisplayComponents } = require('../../../dist/data/ability-display');
		const {
			SharedPassiveAbilityDescriptions,
		} = require('../../../dist/data/passive-ability-cleanup');
		assert.deepEqual(getAbilityDisplayComponents('venompincer', ['poisonheal'], 'gliscor'), [
			'poisontouch',
		]);
		assert.deepEqual(getAbilityDisplayComponents('freezerburn', ['refrigerate'], 'glaliemega'), [
			'slushrush',
			'levitate',
		]);
		assert.deepEqual(
			getAbilityDisplayComponents('cursedmarionette', ['prankster'], 'banettemega'),
			['misalignedstars', 'patchworkheart']
		);
		assert.equal(SharedPassiveAbilityDescriptions.cursedmarionette, undefined);
		assert.match(Dex.abilities.get('cursedmarionette').desc, /1\/8/);
		assert.match(Dex.abilities.get('cursedmarionette').desc, /1\.3x/);
		assert.deepEqual(getAbilityDisplayComponents('scaleshelter', ['shielddust'], 'masquerain'), [
			'overcoat',
		]);
	});
	for (const field of [
		'electricterrain',
		'watersurfaceterrain',
		'underwaterterrain',
		'murkwatersurfaceterrain',
		'shortcircuitterrain',
		'',
	])
		it('Surge Surfer retains existing speed on ' + field, () => {
			const [p] = setup('Raichu-Alola', 'Surge Surfer');
			battle.field.terrain = field;
			assert.equal(
				battle.runEvent('ModifySpe', p, null, null, 100),
				field && field !== 'underwaterterrain' ? 200 : 100
			);
		});
});
