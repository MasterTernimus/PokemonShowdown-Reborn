export function describeUltraInstinct(includeAccuracy = true) {
	return "Inner Focus prevents flinching and Intimidate's Attack drop. " +
		(includeAccuracy ? "Foes cannot lower this Pokémon's accuracy. " : "") +
		"Attacks gain 1.2x power against foes still queued to move or that switched in this turn. " +
		"The first opposing attack to damage its HP each turn deals 30% less damage across all hits. " +
		"After an attack damages a foe's HP, the user heals 1/16 max HP once per turn. " +
		"On Ashen Beach, New World, Starlight Arena and Cold Eclipse, the reduction rises to 35% and healing rises to 1/8. " +
		"The per-turn limits carry through switching, changing form or ability, and Transform. " +
		"Ultra Ego cannot bypass active Ultra Instinct, including as part of another ability. Against Ultra Ego, the protected move deals 40% less damage and ignores the attacker's positive Attack or Sp. Atk stages. " +
		"Ultra Ego ignores its own negative Attack or Sp. Atk stages against Ultra Instinct. " +
		"Bewitched Woods, Haunted and Holy Field disable Ultra Instinct.";
}

export const UltraInstinctDescription = {
	shortDesc: 'Inner Focus, accuracy protection, 1.2x timing power, first-attack protection and healing.',
	desc: describeUltraInstinct(),
};
export const BurningSpiritDescription = {
	shortDesc: 'Ultra Instinct + Magma Armor.',
	desc: UltraInstinctDescription.desc +
		" Inferno Ascendant includes Magma Armor: Water and Ice attacks use half attacking stats; Dragon's Den and Infernal Eclipse block Fire moves; prevents freeze outside Cold Eclipse and cures existing freeze; Dragon's Den, Volcanic and Infernal Eclipse entry grant +1 Defense and Sp. Def.",
};

export const AuraPrecisionDescription = {
	shortDesc: "Ultra Instinct + Shield Dust + Mind's Eye.",
	desc: describeUltraInstinct(false) +
		" Shield Dust blocks incoming secondary effects. Mind's Eye lets Normal and Fighting moves hit Ghosts, ignores evasion boosts, protects accuracy and reveals opposing Illusions. On Cold Eclipse it also gives 1.3x attack power and reduces incoming attack damage by 30%.",
};
