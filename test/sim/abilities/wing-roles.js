'use strict';
const assert = require('node:assert/strict');
const common = require('../../common');
const { Dex, TeamValidator } = require('../../../dist/sim');

describe('Wing, Leavanny and Kricketune roles', () => {
	let battle;
	const partner = { species: 'Empoleon', ability: 'Hollow Hero', moves: ['surf'] };
	function start(species, ability, moves) {
		battle = common.createBattle({ formatid: 'gen9nofieldsinglesgame' }, [
			[{ species, ability, moves }],
			[{ species: 'Mew', ability: 'No Ability', moves: ['splash'] }],
		]);
		battle.makeChoices('team 1', 'team 1');
		return [battle.p1.active[0], battle.p2.active[0]];
	}
	afterEach(() => { battle?.destroy(); battle = null; });

	for (const format of ['gen9nofieldsinglesgame', 'gen9nofielddoublesbattle']) {
		it('accepts the updated sets with move and ability restrictions in ' + format, () => {
			const validator = TeamValidator.get(format + '@@@Obtainable Abilities, Obtainable Moves');
			for (const [species, ability, moves] of [
				['Unfezant', 'Unova Wing', ['razorwind', 'triattack', 'weatherball', 'aircutter']],
				['Unfezant', 'Aevian Wing', ['accelerock', 'headsmash', 'closecombat', 'uturn']],
				['Leavanny', 'Triage', ['leechlife', 'gigadrain']],
				['Leavanny', 'Spirit Knight', ['leafblade']],
				['Kricketune', 'Opening Overture', ['bugbuzz']],
			]) {
				assert.equal(validator.validateTeam([{ species, ability, moves }, { ...partner, moves: ['surf'] }]), null);
			}
		});
	}

	it('Unova Wing raises Sp. Atk and gives Razor Wind a second critical stage', () => {
		const [p, q] = start('Unfezant', 'Unova Wing', ['razorwind']);
		assert.equal(p.species.bst, 535);
		assert(p.getStat('spa') > p.getStat('atk'));
		const move = Dex.getActiveMove('razorwind');
		assert.equal(battle.runEvent('ModifyCritRatio', p, q, move, move.critRatio), 3);
		battle.boost({ atk: -1 }, p, q, Dex.moves.get('growl'));
		assert.equal(p.boosts.spa, 2);
	});
	it('Aevian Wing uses physical stats, punishes drops and prevents Head Smash recoil', () => {
		const [p, q] = start('Unfezant', 'Aevian Wing', ['accelerock', 'headsmash']);
		assert.equal(p.species.id, 'unfezantrejuv');
		assert.equal(p.species.bst, 535);
		assert(p.getStat('atk') > p.getStat('spa'));
		battle.boost({ def: -1 }, p, q, Dex.moves.get('leer'));
		assert.equal(p.boosts.atk, 2);
		const hp = p.hp;
		battle.actions.useMove(Object.assign(Dex.getActiveMove('headsmash'), { accuracy: true }), p, { target: q });
		assert(q.hp < q.maxhp);
		assert.equal(p.hp, hp);
	});
	it('Leavanny keeps Sunweaver with Triage and has Spirit Knight as a regular choice', () => {
		const [p, q] = start('Leavanny', 'Triage', ['leechlife', 'gigadrain', 'leafblade']);
		assert.deepEqual(p.species.abilities, { 0: 'Spirit Knight', 1: 'Triage', H: 'Sharpness' });
		assert.deepEqual(p.getPassives(), ['sunweaver']);
		assert(p.hasAbilityOrPassive('swarm'));
		assert(p.hasAbilityOrPassive('chlorophyll'));
		const bugPower = () => battle.runEvent('ModifyAtk', p, q, Dex.getActiveMove('leechlife'), 1000);
		assert.equal(bugPower(), 1000);
		p.hp = Math.floor(p.maxhp / 3);
		assert.equal(bugPower(), 1500);
		assert.equal(battle.runEvent('ModifySpA', p, q, Dex.getActiveMove('bugbuzz'), 1000), 1500);
		assert.equal(battle.runEvent('ModifyAtk', p, q, Dex.getActiveMove('leafblade'), 1000), 1000);
		p.hp = p.maxhp;
		const speed = p.getStat('spe');
		battle.field.setWeather('sunnyday', p);
		assert.equal(p.getStat('spe'), 2 * speed);
		battle.field.clearWeather();
		battle.field.setTerrain('flowergarden3', p);
		assert.equal(p.getStat('spe'), speed);
		battle.field.setTerrain('flowergarden4', p);
		assert.equal(bugPower(), 1800);
		assert.equal(p.getStat('spe'), 2 * speed);
		battle.field.setWeather('sunnyday', p);
		assert.equal(p.getStat('spe'), 2 * speed);
		for (const id of ['leechlife', 'gigadrain', 'leafblade']) {
			const move = Dex.getActiveMove(id);
			assert.equal(battle.runEvent('ModifyPriority', p, q, move, move.priority), id === 'leafblade' ? 0 : 3);
		}
	});
});
