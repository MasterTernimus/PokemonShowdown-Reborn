'use strict';

const assert = require('assert').strict;
const { abilityGuides } = require('../../dist/server/ability-guides');
const { abilityGuide, getAbilityMechanicsHTML } = require('../../dist/server/ability-lookup');
const { abilityDescriptionLines } = require('../../dist/data/ability-display');
const { Utils } = require('../../dist/lib');

describe('Player ability previews', () => {
	it('explains ranged polarization and the defensive part of Maximum Output', () => {
		assert.match(abilityGuides.thundergod.summary, /one contact hit or two ranged hits/i);
		assert.match(abilityGuides.maximumoutput.summary, /10% less/);
		assert.match(abilityGuides.heavyartillery.points.join(' '), /no extra damage reduction/);
	});
	it('keeps family text compact and does not advertise Pressure on Tamer', () => {
		assert.doesNotMatch(JSON.stringify(abilityGuides.witchbeasttamer), /Pressure/i);
		assert.match(abilityGuides.witchbeasttamer.summary, /Unnerve/);
		for (const ability of Dex.abilities.all()) {
			if (/Fallen Smile|Hollow Paradise/.test(ability.desc)) {
				assert(ability.desc.length <= 400, ability.name);
			}
		}
	});
	it('shows the Heat cycle and outgoing-only Ultra Ego recovery', () => {
		assert.match(abilityGuides.heartofthefurnace.points[0], /Heat 1\/2.*Meltdown.*Cooling/);
		const guide = abilityGuides.ultraego.points.join(' ');
		assert.match(guide, /deal direct damage to a foe and survive/);
		assert.match(guide, /first hit survived per entry/);
	});
	it('shows the unified meters on both Mega ability previews', () => {
		assert.match(abilityGuides.froststalker.summary, /Feeding Frenzy.*3 turns/);
		assert.match(abilityGuides.hellfireeclipse.summary, /Obsession.*Great Fire/);
		assert.match(abilityGuides.hellfireeclipse.points.join(' '), /New World/);
	});
	it('keeps Gen 9 previews compact and every rule available', () => {
		for (const id of Object.keys(abilityGuides)) assert(Dex.abilities.get(id).exists, id);
		for (const ability of Dex.abilities.all()) {
			const guide = abilityGuide(ability, Dex);
			const summary = guide?.summary || ability.shortDesc;
			assert(summary && summary.length <= 100, ability.name);
			const html = getAbilityMechanicsHTML(ability, Dex);
			const text = ability.desc || ability.shortDesc;
			if (guide || text.length > 240) {
				assert(html.includes('<details><summary>Full rules</summary>'), ability.name);
				assert(html.split('<details>')[0].length < 650, ability.name);
			}
			for (const line of abilityDescriptionLines(text)) {
				assert(html.includes('<li>' + Utils.escapeHTML(line) + '</li>'), ability.name);
			}
		}
	});

	it('explains the main mechanics before the exceptions', () => {
		for (const [id, term] of [['heavyartillery', 'Salvo'], ['maximumoutput', 'Granite Blast'], ['thundergod', 'Amber']]) {
			const html = getAbilityMechanicsHTML(Dex.abilities.get(id), Dex);
			assert(html.split('<details>')[0].includes(term));
		}
	});

	it('leaves older generation descriptions alone', () => {
		const dex = Dex.mod('gen8');
		assert.equal(abilityGuide(dex.abilities.get('berserk'), dex), undefined);
	});
});
