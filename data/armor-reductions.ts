import { SignaturePassiveComponents } from './signature-passive-data';

// Public compatibility data for Leaf’s mechanics export. Armor works on every field.
export const armorFields: ReadonlySet<string> = new Set();

export function hasReductionArmor(pokemon: Pokemon) {
	// Armor Tail still limits stacking between external protections, but grants no damage cut itself.
	const ids = ['solidrock', 'filter', 'prismarmor', 'armortail'];
	const ability = pokemon.getAbility();
	// The selected ability and each passive have independent suppression/bypass rules.
	if (
		pokemon.hasAbility(ids) &&
		(!ability.flags.breakable || !pokemon.battle.suppressingAbility(pokemon, ability))
	)
		return true;
	return pokemon
		.getPassives()
		.some(
			id =>
				pokemon.hasAbilityOrPassive(id) &&
				ids.some(part => id === part || SignaturePassiveComponents[id]?.includes(part)),
		);
}
