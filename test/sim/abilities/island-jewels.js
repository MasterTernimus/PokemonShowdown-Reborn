'use strict';
const assert = require('node:assert/strict');
const { Dex, TeamValidator } = require('../../../dist/sim');
const common = require('../../common');
const mon = (species = 'Mew', ability = 'No Ability', moves = ['splash']) => ({ species, ability, moves });
describe('Island guardians, jewels and utility Megas', () => {
	let b;
	afterEach(() => { b?.destroy(); b = null; });
	function setup(species, ability, double = false) {
		const team = [mon(species, ability), mon(), mon()];
		b = common.createBattle({ gameType: double ? 'doubles' : 'singles' }, [team, [mon(), mon(), mon()]]);
		b.randomizer = n => n;
		return [b.p1.active[0], b.p2.active[0], b.p1.active[1]];
	}
	function hit(move, user, foe) {
		b.actions.useMove(move, user, { target: foe });
		b.clearActiveMove();
	}
	for (const [name, type] of [['Koko', 'electric'], ['Lele', 'psychic'], ['Bulu', 'grassy'], ['Fini', 'misty']]) {
		for (const ability of ['Island Watch', 'Island Chorus']) it(name + ' setting ' + ability, () => {
			const [p, q, partner] = setup('Tapu ' + name, ability, true);
			assert.equal(b.field.terrain, type + 'terrain');
			assert.deepEqual(p.getPassives(), [type + 'surge']);
			p.hp = partner.hp = 100;
			if (ability === 'Island Chorus') {
				hit('tackle', partner, p);
				assert.equal(p.hp, 100);
				b.makeChoices('move 1, move 1', 'move 1, move 1');
				assert(p.hp > 100 && partner.hp > 100);
			}
			b.makeChoices('switch 3, move 1', 'move 1, move 1');
			b.field.aurasEnabled = true;
			b.field.terrain = 'mountainterrain';
			b.makeChoices('switch 3, move 1', 'move 1, move 1');
			assert.equal(b.field.terrain, ability === 'Island Watch' ? type + 'terrain' : 'mountainterrain');
			assert.equal(b.field.auraField, ability === 'Island Chorus' ? type + 'terrain' : '');
		});
	}
	it('Crown Jewel has Self Sufficient until the direct KO replaces it', () => {
		const [p, q] = setup('Carbink', 'Crown Jewel');
		assert(p.hasAbility('selfsufficient'));
		p.hp = 100;
		b.field.setWeather('hail', q);
		b.makeChoices('move 1', 'move 1');
		assert.equal(p.hp, 100 + Math.floor(p.maxhp / 16));
		q.hp = 1;
		hit('tackle', p, q);
		b.faintMessages();
		assert.equal(p.species.id, 'diancie');
		assert(!p.hasAbility('selfsufficient'));
	});
	for (const id of ['carbink', 'diancie']) it(id + ' can select Nature Power and call a field attack', () => {
		const v = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Moves, Obtainable Abilities');
		assert(!v.checkCanLearn(Dex.moves.get('naturepower'), Dex.species.get(id)));
		const [p, q] = setup(id, id === 'carbink' ? 'Crown Jewel' : 'Clear Body');
		b.field.terrain = 'starlightarenaterrain';
		hit('naturepower', p, q);
		assert(b.log.some(line => line.includes('|Moonblast|')));
	});
	it('assembles 10% to 50%, then Complete, then Mega, without resetting missing HP', () => {
		b = common.createBattle([[{ ...mon('Zygarde-10%', 'Power Construct'), item: 'Zygardite' }, mon()], [mon()]]);
		const p = b.p1.active[0];
		const turn = () => b.makeChoices('move 1', 'move 1');
		assert.deepEqual(p.getPassives(), ['aurabreak']);
		p.hp = Math.floor(p.maxhp * 0.75) + 1;
		turn();
		assert.equal(p.species.id, 'zygarde10');
		p.hp--;
		const missing = p.maxhp - p.hp;
		turn();
		assert.equal(p.species.id, 'zygarde');
		assert.equal(p.ability, 'powerconstruct');
		assert.equal(p.maxhp - p.hp, missing);
		assert(!p.canMegaEvo);
		b.makeChoices('switch 2', 'move 1');
		b.makeChoices('switch 2', 'move 1');
		assert.equal(p.species.id, 'zygarde');
		assert.equal(p.ability, 'powerconstruct');
		p.hp = Math.floor(p.maxhp / 2);
		const lost = p.maxhp - p.hp;
		p.boosts.spa = 1;
		p.boosts.def = -1;
		turn();
		assert.equal(p.species.id, 'zygardecomplete');
		assert.equal(p.maxhp - p.hp, lost);
		assert.equal(p.boosts.spa, 1);
		assert.equal(p.boosts.def, 0);
		assert.equal(p.canMegaEvo, 'Zygarde-Mega');
		assert(!b.runEvent('DragOut', p));
		for (let i = 0; i < 2; i++) p.side.addSideCondition('spikes', b.p2.active[0]);
		b.makeChoices('move 1 mega', 'move 1');
		assert.equal(p.species.id, 'zygardemega');
		assert.equal(p.ability, 'coreauthority');
		assert(p.hasAbility('suctioncups'));
		assert.deepEqual(p.getPassives(), ['aurabreak']);
		assert.equal(p.side.sideConditions.spikes.layers, 1);
		b.makeChoices('switch 2', 'move 1');
		b.makeChoices('switch 2', 'move 1');
		assert(p.side.sideConditions.spikes);
	});
	it('keeps Aura Break passive on ordinary builds without granting a form change', () => {
		const [p, q] = setup('Zygarde-10%', 'Infiltrator');
		p.hp = 1;
		b.makeChoices('move 1', 'move 1');
		assert.equal(p.species.id, 'zygarde10');
		q.setAbility('darkaura');
		const move = Dex.getActiveMove('darkpulse');
		b.runEvent('TryPrimaryHit', p, q, move);
		assert.equal(b.runEvent('BasePower', q, p, move, 80, true), 60);
	});
	it('Crown Jewel requires a direct enemy KO and persists when switched', () => {
		const [p, q] = setup('Carbink', 'Crown Jewel');
		assert.deepEqual(p.getPassives(), ['sturdy']);
		q.hp = 1;
		b.actions.useMove('tackle', p, { target: q });
		b.faintMessages();
		assert.equal(p.species.id, 'diancie');
		assert.equal(p.ability, 'clearbody');
		assert.deepEqual(p.getPassives(), ['crystalfacet']);
		assert(!p.canMegaEvo);
		assert.equal(p.baseSpecies.id, 'diancie');
	});
	it('Crown Jewel does not transform after a teammate is knocked out', () => {
		const [p, q, ally] = setup('Carbink', 'Crown Jewel', true);
		ally.hp = 1;
		hit('tackle', p, ally);
		b.faintMessages();
		assert.equal(p.species.id, 'carbink');
	});
	it('Diamond Storm heals once even when it hits both opponents', () => {
		const [p, q, ally] = setup('Diancie', 'Clear Body', true);
		p.hp = ally.hp = 1;
		b.randomChance = (n, d) => n / d >= 0.9;
		hit('diamondstorm', p, q);
		hit('diamondstorm', p, q);
		assert.equal(ally.hp, 1 + Math.floor(ally.maxhp / 8));
		assert.equal(p.hp, 1 + Math.floor(p.maxhp / 8));
	});
	for (const [species, ability] of [['Drednaw', 'Reef Breaker'], ['Drednaw-Gmax', 'War Ship']]) {
		it(species + ' breaks both screens only on damaging Rock or Water hits', () => {
			const [p, q] = setup(species, ability);
			for (const id of ['reflect', 'lightscreen']) q.side.addSideCondition(id, q);
			hit('tackle', p, q);
			assert(q.side.sideConditions.reflect);
			hit('watergun', p, q);
			assert(!q.side.sideConditions.reflect && !q.side.sideConditions.lightscreen);
		});
	}
	for (const [species, ability] of [['Zygarde', 'Shed Skin'], ['Zygarde-10%', 'Power Construct'], ['Zygarde-Complete', 'Power Construct'], ['Zygarde-Mega', 'Core Authority']]) {
		it(species + ' punishes setup on both sides of damage', () => {
			const [p, q] = setup(species, ability);
			const move = Dex.getActiveMove('tackle');
			const power = () => b.runEvent('BasePower', p, q, move, 100);
			const damage = () => b.runEvent('ModifyDamage', q, p, move, 100);
			assert.equal(power(), 100);
			assert.equal(damage(), 100);
			q.boosts.def = 1;
			assert.equal(power(), 120);
			assert.equal(damage(), 80);
		});
	}
	it('Power Construct clears drops without erasing boosts', () => {
		const [p] = setup('Zygarde-10%', 'Power Construct');
		p.hp = 20;
		p.boosts.atk = 1;
		p.boosts.spe = -2;
		b.makeChoices('move 1', 'move 1');
		assert.equal(p.species.id, 'zygardecomplete');
		assert.equal(p.boosts.atk, 1);
		assert.equal(p.boosts.spe, 0);
	});
	it('Nihil Light is legal on both starting forms and damages Fairy targets', () => {
		const v = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Moves, Obtainable Abilities');
		for (const id of ['zygarde', 'zygarde10']) assert(!v.checkCanLearn(Dex.moves.get('nihillight'), Dex.species.get(id)), id);
		const [p, q] = setup('Zygarde', 'Shed Skin');
		q.setType('Fairy');
		hit('nihillight', p, q);
		assert(q.hp < q.maxhp);
	});
	it('Pinsir only clears one layer per entry', () => {
		const [p, q] = setup('Pinsir-Mega', 'Unbridled Flight');
		for (let i = 0; i < 3; i++) p.side.addSideCondition('spikes', q);
		for (let i = 0; i < 2; i++) hit('gust', p, q);
		assert.equal(p.side.sideConditions.spikes.layers, 2);
		assert.equal(b.log.filter(line => line.includes('|-sidestart|') && line.includes('Spikes|[silent]')).length, 2);
	});
	it('Zeraora clears its Speed drops on absorption', () => {
		const [p, q] = setup('Zeraora-Mega', 'Volt Absorb');
		p.boosts.spe = -2;
		hit('thundershock', q, p);
		assert.equal(p.boosts.spe, 0);
	});
	it('Barbaracle needs a new type and full HP to clear drops', () => {
		const [p, q] = setup('Barbaracle-Mega', 'Sevenfold Grip');
		p.boosts.spe = -2;
		hit('watergun', p, q);
		assert.equal(p.boosts.spe, -2);
		hit('vacuumwave', p, q);
		assert.equal(p.boosts.spe, 0);
	});
	it('Breloom clears drops on successful contact poison', () => {
		const [p, q] = setup('Breloom-Mega', 'Corrosive Touch');
		p.boosts.def = -1;
		b.randomChance = () => true;
		hit('tackle', p, q);
		assert.equal(q.status, 'psn');
		assert.equal(p.boosts.def, 0);
	});
	it('reduces one weakness hit while leaving normal hits alone', () => {
		const [p, q] = setup('Diancie', 'Clear Body');
		const move = Dex.getActiveMove('watergun');
		const incoming = () => b.runEvent('ModifyDamage', q, p, move, 100);
		p.getMoveHitData(move).typeMod = 0;
		assert.equal(incoming(), 100);
		p.getMoveHitData(move).typeMod = 1;
		assert.equal(incoming(), 75);
		assert.equal(incoming(), 100);
	});
	it('Garland Gift clears status and defensive drops on its first successful heal', () => {
		const [p, q, ally] = setup('Comfey', 'Garland Gift', true);
		ally.hp = 1;
		ally.status = 'brn';
		ally.boosts.spd = -2;
		hit('floralhealing', p, ally);
		assert.equal(ally.status, '');
		assert.equal(ally.boosts.spd, 0);
		ally.hp = 1;
		ally.boosts.def = -2;
		hit('floralhealing', p, ally);
		assert.equal(ally.boosts.def, -2);
	});
	it('keeps coverage, recovery and event choices legal', () => {
		const v = TeamValidator.get('gen9nofieldsinglesgame@@@Obtainable Moves, Obtainable Abilities');
		for (const [id, moves] of Object.entries({
			drednaw: ['flipturn', 'jawlock'], carbink: ['recover', 'moonblast', 'lifedew'],
			dedenne: ['paraboliccharge', 'pollenpuff', 'nuzzle'], comfey: ['lifedew', 'healbell'],
			slurpuff: ['lifedew', 'encore'], aromatisse: ['wish', 'lifedew', 'partingshot'],
		})) for (const move of moves) assert(!v.checkCanLearn(Dex.moves.get(move), Dex.species.get(id)), id + ' ' + move);
	});
	it('Granbull keeps Rattled and its three regular slots', () => {
		const g = Dex.species.get('granbull');
		assert.deepEqual(g.abilities, { 0: 'Loyal Guard', 1: 'Guts', H: 'Ego Breaker', S: 'Broken Sanctuary' });
		assert.deepEqual(g.passives, ['rattled']);
	});
});
