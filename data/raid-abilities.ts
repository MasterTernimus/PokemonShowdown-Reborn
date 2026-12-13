import type { AbilityDataTable } from '../sim/dex-abilities';
import { repairBarrier } from '../sim/gmax-raid';
import { composeSelectedAbility } from './selected-mega-simplifications';

export const RaidAbilityText = {
	goldentyrant: {
		name: 'Golden Tyrant', shortDesc: 'Technician + Unnerve. Confusing a foe heals 1/8 HP once per turn.',
		desc: 'Combines Technician and Unnerve. Once per turn, successfully confusing an opponent restores 1/8 max HP.',
	},
	liquidfortress: {
		name: 'Liquid Fortress', shortDesc: 'Sheer Force + Heatproof. Steel hits repair a surviving barrier.',
		desc: 'Combines Sheer Force and Heatproof. A Steel hit that damages but does not break the Raid Barrier restores 1/16 max HP to the barrier, up to its original strength.',
	},
	unseentyrant: {
		name: 'Unseen Tyrant', shortDesc: 'Guts + Unseen Fist. Status boosts Attack and contact pierces Protect.',
		desc: 'Combines Guts and Unseen Fist. Status boosts Attack by 50% and burn does not weaken physical attacks. Contact moves pierce ordinary protection at 1/4 damage.',
	},
	endlesstorrent: {
		name: 'Endless Torrent', shortDesc: 'Quick Feet + Unseen Fist. Status boosts Speed and contact pierces Protect.',
		desc: 'Combines Quick Feet and Unseen Fist. Status boosts Speed by 50% (100% on Electric Terrain) and ignores paralysis slowing. Contact moves pierce ordinary protection at 1/4 damage.',
	},
};

export function raidDescriptions(entries: Record<Lowercase<string>, { desc?: string, shortDesc?: string }>) {
	for (const [id, short, extra] of [
		['gigavolt', 'Mold Breaker + Lightning Rod. Absorbing Electric moves adds a Raid Charge.',
			'Absorbing an Electric move adds a Raid Charge while charging.'],
		['mountainhunger', 'Sap Sipper + Thick Fat + Early Bird. Fortress restores a consumed Berry.',
			'Entering Fortress or Last Bastion restores the last eaten Berry if empty-handed.'],
		['bakedbliss', 'Fire absorption, Thick Fat, Sweet Veil and Ripen. Berries repair the Raid Barrier.',
			'Includes Ripen. Eating a Berry repairs a surviving Raid Barrier by 1/16 max HP, up to its original strength.'],
	] as const) {
		const entry = entries[id];
		entry.shortDesc = short;
		entry.desc = ((entry.desc || '') + ' ' + extra).trim();
	}
}

export function installRaidAbilities(a: AbilityDataTable) {
	let num = 34000;
	for (const [id, parts] of [
		['goldentyrant', ['technician', 'unnerve']],
		['liquidfortress', ['sheerforce', 'heatproof']],
		['unseentyrant', ['guts', 'unseenfist']],
		['endlesstorrent', ['quickfeet', 'unseenfist']],
	] as const) {
		a[id] = { ...RaidAbilityText[id], num: ++num, rating: 4, flags: {} };
		composeSelectedAbility(a, id, [...parts], true);
	}
	const ripen = a.ripen;
	Object.assign(a.bakedbliss, {
		onTryHeal: ripen.onTryHeal, onChangeBoost: ripen.onChangeBoost,
		onSourceModifyDamagePriority: ripen.onSourceModifyDamagePriority, onSourceModifyDamage: ripen.onSourceModifyDamage,
		onTryEatItemPriority: ripen.onTryEatItemPriority, onTryEatItem: ripen.onTryEatItem,
	});
	a.bakedbliss.onEatItem = function (item, pokemon) {
		ripen.onEatItem?.call(this, item, pokemon);
		if (item.isBerry) repairBarrier(pokemon);
	};
}
