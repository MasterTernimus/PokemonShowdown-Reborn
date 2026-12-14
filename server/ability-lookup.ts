import { Utils } from '../lib';
import { type ModdedDex } from '../sim/dex';
import { getAbilityDisplayComponents, abilityDescriptionLines } from '../data/ability-display';
import { abilityGuides } from './ability-guides';

export function abilityGuide(ability: Ability, dex: ModdedDex) {
	if (dex.currentMod !== 'base' && dex.currentMod !== 'gen9') return;
	return Object.prototype.hasOwnProperty.call(abilityGuides, ability.id) ? abilityGuides[ability.id] : undefined;
}

/** Full command output lives outside the compact selector row. */
export function getAbilityMechanicsHTML(ability: Ability, dex: ModdedDex): string {
	const escape = Utils.escapeHTML;
	const guide = abilityGuide(ability, dex);
	const description = ability.desc || ability.shortDesc || 'No description available.';
	const lines = abilityDescriptionLines(description);
	const collapse = !!guide || description.length > 240 || lines.length > 3;
	const list = (rows: string[]) => '<ul>' + rows.map(line => '<li>' + escape(line) + '</li>').join('') + '</ul>';
	let html = '<div class="infobox"><strong>' + escape(ability.name) + '</strong>';
	const parts = getAbilityDisplayComponents(ability.id)
		.map(id => dex.abilities.get(id))
		.filter(part => part.exists);
	if (guide?.points) html += list(guide.points);
	if (collapse) html += '<details><summary>Full rules</summary>';
	if (parts.length) {
		html +=
			'<p><strong>Components:</strong> ' +
			parts
				.map(
					part =>
						'<button class="button" name="send" value="/dt ' +
						escape(part.name) +
						', gen' +
						String(dex.gen) +
						'">' +
						escape(part.name) +
						'</button>',
				)
				.join(' + ') +
				'</p>';
	}
	html += list(lines);
	if (collapse) html += '</details>';
	return html + '</div>';
}
