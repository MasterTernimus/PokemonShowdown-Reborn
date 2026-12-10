import type { ModdedDex } from './dex';

// Directly loaded G-Max forms and cosmetic variants may inherit the signature through two forms.
export function getGigantamaxSignature(dex: ModdedDex, species: Species): string | null {
	if (species.canGigantamax) return species.canGigantamax;
	if (!species.forme.includes('Gmax')) return null;
	const parent = dex.species.get(species.changesFrom || species.baseSpecies);
	if (parent.canGigantamax) return parent.canGigantamax;
	return dex.species.get(parent.changesFrom || parent.baseSpecies).canGigantamax || null;
}

/** Shared by battle requests and team validation, including custom profile forms. */
export function getGigantamaxForm(dex: ModdedDex, species: Species, originalSpecies: string): string {
	if (species.id === 'machampalt') return 'machampgmaxalt';
	if (species.id === 'grimmsnarlazzy') return 'grimmsnarlgmaxazzy';
	if (['eeveestarter', 'eeveestarteralt'].includes(originalSpecies)) return 'eeveegmax';
	if (['pikachu', 'pikachucosplay', 'pikachurockstar', 'pikachubelle', 'pikachupopstar',
		'pikachuphd', 'pikachulibre', 'pikachupartner', 'pikachustarter'].includes(species.id)) {
		return 'pikachugmax';
	}
	const ownForm = species.id + 'gmax';
	if (dex.species.get(ownForm).exists) return ownForm;
	const base = dex.species.get(species.baseSpecies);
	return base.exists ? base.id + 'gmax' : ownForm;
}
