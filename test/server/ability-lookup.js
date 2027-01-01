'use strict';
const assert = require('assert').strict;
const { Dex } = require('../../dist/sim/dex');
const { getAbilityDisplayComponents } = require('../../dist/data/ability-display');
const { getAbilityMechanicsHTML } = require('../../dist/server/ability-lookup');
const { Utils } = require('../../dist/lib');
describe('Ability descriptions and full command lookup', function () {
	this.timeout(10000);
	it('keeps all compact summaries separate from canonical component details', () => {
		let count = 0;
		for (const a of Dex.abilities.all()) {
			const parts = getAbilityDisplayComponents(a.id);
			if (!parts.length) continue;
			count++;
			assert(a.shortDesc);
			const html = getAbilityMechanicsHTML(a, Dex);
			for (const id of parts)assert(html.includes('/dt ' + Utils.escapeHTML(Dex.abilities.get(id).name) + ', gen9'), a.id + ': ' + id);
		}
		assert(count > 450);
	});
	it('does not advertise stale Filter identity as Burning Crown mechanics', () => {
		const a = Dex.abilities.get('burningcrown');
		assert(!a.shortDesc.includes('Filter')); assert(!a.desc.includes('Filter'));
		for (const id of getAbilityDisplayComponents('burningcrown'))assert(getAbilityMechanicsHTML(a, Dex).includes(Dex.abilities.get(id).name));
		assert(!getAbilityDisplayComponents('burningcrown').includes('proficient'));
		assert(a.desc.includes('20% attack-damage reduction')); assert(a.desc.includes('1.1x accuracy')); assert(a.desc.includes('1.2x'));
	});
	it('renders full Heavy Artillery mechanics, format conditions and component lookup buttons', () => {
		const a = Dex.abilities.get('heavyartillery'), html = getAbilityMechanicsHTML(a, Dex);
		assert(html.includes('designated primary target')); assert(html.includes('Free-for-All')); assert(html.includes('protection or immunity'));
		assert(!html.includes('value="/dt Unaware, gen9"'));
		assert(html.includes('value="/dt Maximum Output, gen9"'));
		assert(!html.includes('value="/dt Shell Armor, gen9"'));
		assert(html.includes('Loaded')); assert(html.includes('Fired'));
		assert(!a.shortDesc.includes('Unaware + Shell Armor'));
	});
	it('keeps new signature full descriptions and renders safe plain text', () => {
		const a = Dex.abilities.get('dreepyvanguard'); assert(a.desc.includes('after both darts finish'));
		assert(getAbilityMechanicsHTML({ ...a, desc: '<script>alert("x")</script>' }, Dex).includes('&lt;script&gt;'));
	});
	it('exposes Soul Cremation drain cap and shared Obsession payoff', () => {
		const a = Dex.abilities.get('soulcremation'), html = getAbilityMechanicsHTML(a, Dex);
		assert(a.desc.includes('⅙ HP per turn'));
		assert.doesNotMatch(html, /Berserk|crossing half HP/i);
		for (const s of [
			'Soul Siphon', 'Flame Body', 'World in Ashes', '2+ roles unlock healing and a guard',
			'Only all 6 roles can ignite Great Fire at 4 Obsession, once per team',
		]) assert(html.includes(s), s);
		assert.doesNotMatch(html, /2 roles share 4 Obsession/);
	});
});
