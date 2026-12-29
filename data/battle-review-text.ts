/** Shared descriptions for the battle review changes. */
export const reviewText: Record<string, { name: string, shortDesc: string, desc: string }> = {};
const entries: Record<string, string[]> = {
	reflector: [
		'Reflector',
		'Becomes Bronzong-Rejuv. Takes half damage from types the foes had on entry.',
		'Checks both foes in doubles. Reflect Type replaces the protected types. The user stays Steel.',
	],
	mindfreeze: [
		'Mind Freeze',
		'Psychic hits have a 40% frostbite chance and gain 20% power against frostbitten targets.',
		'Transforms eligible users into Auroreon. Immune to Ice attacks, healing 1/4 HP when hit by one. Includes Ice Body. Physical Ice moves become special. Cannot be suppressed.',
	],
	titanpincer: [
		'Titan Pincer',
		'Hyper Cutter. Crabhammer, Hammer Arm and physical Steel moves use the higher offense.',
		'Uses Attack or Defense, whichever is higher. For damage, each positive Defense stage adds 15% instead of 50%. Defense drops and incoming damage use normal scaling.',
	],
	relicbeam: [
		'Relic Beam',
		'Beams, pulses and bullets gain 30% power. Special ones use Defense with up to 40% extra.',
		'The first two positive Defense stages each add 10% to the attacking stat. Each later stage adds 5%. Defense drops do not lower it. Other special moves use Sp. Atk. Screens last 6 turns (8 with Light Clay). Rapid Spin clears Defense and Sp. Def drops on hit. See /relicbeam for the list.',
	],
	invisiblewall: [
		'Invisible Wall',
		'Soundproof. The first Reflect or Light Screen set each entry also gives 5 turns of Safeguard.',
	],
	buriedcoil: [
		'Buried Coil',
		'Sand Spit. First successful Coil each entry heals 1/8 HP and clears confusion and accuracy drops.',
	],
	riotstance: [
		'Riot Stance',
		'Defiant. Obstruct heals 1/6 HP and readies a priority Dark or Normal attack.',
		'Once a turn, block a damaging move from a foe with Obstruct to heal 1/6 HP and give the next Dark or Normal attack +1 priority. Charges do not stack.',
	],
	stampede: [
		'Stampede',
		'Intimidate + Scrappy.',
		'Lowers opposing Attack on entry. Normal and Fighting moves hit Ghosts. Blocks Intimidate.',
	],
	sentinelfist: [
		'Sentinel Fist',
		'Iron Fist + Sturdy.',
		'Boosts punches. Survives a lethal hit from full HP at 1 HP and blocks one-hit KO moves.',
	],
	swarmdrive: [
		'Swarm Drive',
		'Swarm. First non-pivot Bug hit leaving a foe at half HP or less grants +1 Speed per entry.',
	],
	freshplumage: [
		'Fresh Plumage',
		'Natural Cure + Wind Rider.',
		'Switching out cures status. Absorbs wind moves and gains Attack from them or Tailwind.',
	],
	taptempo: [
		'Tap Tempo',
		'Own Tempo. Cannot flinch. First Ice or Psychic hit per entry slows one foe by 1.',
	],
	gentlegiant: [
		'Gentle Giant',
		'Cloud Nine. Once per entry, a hit on a partner can give +1 Sp. Atk.',
		'The partner must survive an enemy hit while protected by this Pokémon’s Friend Guard or drop from above half HP to half or less.',
	],
	oceanicwings: [
		'Oceanic Wings',
		'Water Absorb + Hydration + Friend Guard. First Water absorption per entry sets 3-turn Tailwind.',
		'Does not extend an existing Tailwind.',
	],
	oceanlullaby: [
		'Ocean Lullaby',
		'Shell Armor + Ice Body. Sound moves heal allies by 1/16. Self-heal only in hail.',
		'Once per turn, a sound hit on an opponent or successful sound status move also clears confusion on the active team.',
	],
	auroradomain: [
		'Aurora Domain',
		'Relic Veil + Refrigerate + Frozen Promise.',
		'Sets hail and Mist. Electric moves never miss in hail. Frozen Promise cuts the first hit per entry by 25%. Ice and Fairy hits and frostbite build Glaciation. At three charges, Puck summons five turns of hail once per battle. For three turns or until switching, Ice moves get 25% more power and bypass Ice resistance, and incoming special damage falls 20%. Fainting before awakening instead summons hail and lowers opposing Speed by 1.',
	],
	scaleshelter: [
		'Scale Shelter',
		'Overcoat. Ignores entry hazards. Foes cannot lower its accuracy.',
		'If it knows Sticky Web, the first hit before setting Web deals 25% less. Setting Web heals 1/8 HP once per entry.',
	],
	livenet: [
		'Live Net',
		'Unnerve. Electrifies Sticky Web and ignores hazards while the opposing Web is up.',
		'Once per entry, a Bug hit on an already slowed foe can Disable its last move. Web deals 1/16 Electric damage to vulnerable entrants.',
	],
	dynamoheart: [
		'Dynamo Heart',
		'Vital Spirit. Absorbs Electric moves for 1/8 HP. First Electric hit per entry raises higher offense.',
		'Dynamo Pressure builds per foe hit by Electric or Fighting moves. The first charge heals 1/16 HP. After two, the next hit paralyzes one surviving foe and sets Light Screen for 3 turns. Switching keeps charges. Thunder Punch becomes Voltage Fist.',
	],
	soulfire: [
		'Soul Fire',
		'Absorbs Fire and Ghost. On certain fields, Fire or Ghost hits raise higher offense once a turn.',
		'Haunted, Burning, Volcanic and Bewitched Woods grant the hit bonus. Draws in Fire and Ghost moves. Absorbing them or Will-O-Wisp grants +1 Attack and Sp. Atk. Ignores weather damage. Its burns bypass immunity and mist. Fire and Ghost attacks bypass type immunities, are resisted by Steel and Dark, and hit other Soul Fire users without a damage bonus.',
	],
};
for (const [id, [name, shortDesc, detail]] of Object.entries(entries)) {
	reviewText[id] = { name, shortDesc, desc: detail ? shortDesc + ' ' + detail : shortDesc };
}
