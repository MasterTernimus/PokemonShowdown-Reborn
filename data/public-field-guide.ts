import { FieldNotes } from './field-guide';
import { RemainingFieldGuide } from './public-field-guide-remaining';
import {
	appendSharedFieldGuide,
	appendReviewedHazards,
	appendSecretPowerGuide,
} from './public-field-guide-shared';
/** Reviewed entries are deliberately separate from legacy notes and generated indexes. */
export const ReviewedFieldGuide: { [id: string]: { [section: string]: string[] } } = {
	hauntedterrain: {
		Transitions: [
			'From Holy: Ominous Wind, Phantom Force, Shadow Force, Spectral Scream, Trick-or-Treat, or Curse used by a Ghost type can create Haunted after the move. Neutralization and other effects that prevent field changes can block this transition.',
			'To Holy: Origin Pulse, Purify, Sacred Fire, Dazzling Gleam and Flash request Holy after the move. Judgment does not change this field.',
		],
		'Boosts and general effects': [
			'Primary Ghost attacks gain 1.5× base power. Ghost attacks can hit Normal typing; additional move typing can still affect effectiveness.',
			'Ghost Pokémon gain 1.3× Defense and Special Defense.',
			'Sleeping non-Ghost Pokémon lose 1/16 base maximum HP each turn. Other immunity and damage-prevention mechanics still apply.',
			'Adaptive Cycle and other protective abilities can reduce field bonuses. Named bonuses can stack with the type bonus.',
		],
		Abilities: [
			'Cursed Body: the usual eligible damaging-hit Disable roll always succeeds here, unless the attacker is already disabled or the move is excluded. Its local fainting curse is a shared ability effect, not a Haunted-only effect.',
			'Mimicry selects Ghost. Power Spot boosts allies’ move power by 1.5× instead of its ordinary 1.3×.',
			'Rattled grants +1 Speed on entry. Shadow Tag reveals opposing held items on entry. Wandering Spirit loses one Speed stage each turn.',
			'Perish Body traps attackers when its damaging-hit effect activates; normal trapping exceptions apply.',
			'See the ability and move entries below for additional interactions.',
		],
		Moves: [
			'Fire Spin, Flame Burst, Flame Charge and Inferno: named 1.5× power bonus. Astonish, Bone Club, Bone Rush and Bonemerang: named 1.5× bonus. Shadow Bone: named 1.2× bonus, in addition to the Ghost bonus.',
			'Origin Pulse, Purify, Sacred Fire, Dazzling Gleam and Flash are listed for a 1.3× power modifier where applicable. Status moves do not gain damaging power merely from this list.',
			'Hypnosis has 90% accuracy. Will-O-Wisp has 90% accuracy here, overridden to 100% for a Fire-type user by its later check.',
			'Lick has a 100% paralysis secondary. Bitter Malice has a 100% Special Attack drop secondary and a separate 30% freeze-status secondary; ordinary secondary-effect protections still apply.',
			'Fire Spin targets all adjacent foes. Spite removes up to 6 PP. Nightmare deals 1/3 base maximum HP each turn.',
			'Spirit Break is super effective against Ghost typing. Nature Power calls Phantom Force. Camouflage and Terrain Pulse select Ghost. Secret Power has a 30% Ghost Curse secondary.',
			'Scary Face lowers Speed by 2 stages, then attempts an additional 4-stage drop. Protection from secondary effects can block the extra drop.',
			'Shelter does not grant extra Ghost resistance here.',
		],
		'Seeds and other effects': [
			'Magical Seed raises Defense and Special Defense by one stage and attempts to burn its holder when consumed on Haunted. Ordinary item, stat and status restrictions apply.',
		],
		'Battle messages': [
			'Evil spirits gathered!',
			'The evil aura powered up the attack!',
			"Will-o'-wisps joined the attack...",
			'Boo!',
			'Spooky scary skeletons!',
			'The evil spirits have been exorcised!',
		],
	},
};

Object.assign(ReviewedFieldGuide, {
	forestterrain: {
		Transitions: [
			'Fire ignition moves and Fire Max moves can create Burning. The ignition branch is blocked only when both rain and Water Sport are present; shared transition locks still apply.',
			'Ominous Wind, Phantom Force, Shadow Force, Spectral Scream, Trick-or-Treat and Ghost-type Curse create Bewitched Woods. Water Max moves create Swamp. Surf adds one swamp counter and Muddy Water adds two; three counters create Swamp.',
		],
		'Boosts and general effects': [
			'Primary Grass attacks and special Bug attacks gain 1.5x power. Named bonuses can stack with type bonuses; adaptive field modifiers still apply.',
		],
		Moves: [
			'Gale Strike, Attack Order, Electroweb, Drum Beating, Skitter Smack and Pounce gain 1.5x power. Cut gains 2x; Air Cutter, Air Slash, Breaking Swipe, Fury Cutter, Psycho Cut and Slash gain 1.5x. These cutting moves plus Gale Strike and Cut gain additional Grass typing.',
			'Grav Apple gains 1.5x. Surf and Muddy Water gain a 0.5x modifier, with an additional 1.3x when their use reaches the swamp transition threshold. Water Max moves gain 1.3x.',
			"Nature Power calls Wood Hammer. Terrain Pulse becomes Bug. Nature's Madness removes three quarters of current HP, subject to its normal restrictions.",
		],
		Abilities: ['Grass Pelt grants its 1.5x Defense modifier here.'],
	},
	factoryterrain: {
		Transitions: [
			'Bulldoze, Fissure, Earthquake, Explosion, Magnitude, Self-Destruct, Tectonic Rage, Light That Burns the Sky, Aura Wheel, Discharge, Gigavolt Havoc, Ion Deluge and Overdrive request Short Circuit after use. Physical Super UMD Move can also transition from Factory, once its field-resolution guard permits.',
		],
		'Boosts and general effects': [
			'Primary Electric moves gain 1.2x. Double Iron Bash, Flash Cannon, Gear Grind, Gyro Ball and Magnet Bomb gain 2x. Named and type bonuses can stack, with adaptive field modifiers.',
		],
		Moves: [
			'Super UMD Move, Steamroller and Techno Blast gain 1.5x. The listed transition moves gain 1.3x; physical Super UMD Move also gains 1.3x.',
			'Steel Beam costs one quarter maximum HP instead of one half. Shift Gear raises Attack and Speed by two stages each. Metal Sound lowers Special Defense by three stages. Nature Power calls Gear Grind; Terrain Pulse becomes Steel.',
		],
		Abilities: [
			"Technician's power threshold rises to 80. Download raises its selected stat by two stages. Heavy Metal raises Defense and lowers Speed on entry; Light Metal raises Speed on entry.",
			"Galvanize's conversion power modifier is 1.5x. Electromorphosis additionally raises Special Defense on a damaging hit.",
		],
	},
	shortcircuitterrain: {
		Transitions: [
			'Aura Wheel, Charge Beam, Discharge, Gigavolt Havoc, Ion Deluge, Overdrive, Parabolic Charge, Wild Charge and Rising Voltage request Factory after use. Special Super UMD Move can also transition from Short Circuit when its field-resolution guard permits.',
		],
		'Boosts and general effects': [
			'Primary Electric power cycles through 0.8x, 1.5x, 0.5x, 1.2x and 2x. The power level advances for each attack damage calculation, rather than once per turn. Named bonuses can stack; adaptive field modifiers apply.',
		],
		Moves: [
			'Flash Cannon, Gear Grind, Gyro Ball, Magnet Bomb, Muddy Water, Surf, Steel Beam and Double Iron Bash gain additional Electric typing. Zap Cannon has 80% accuracy.',
			'Gear Grind, Gyro Ball, Hydro Vortex, Magnet Bomb, Muddy Water, Surf and Flash Cannon gain 1.5x. Super UMD Move, Dazzling Gleam, Hydro Vortex and Infernal Parade gain a separate 1.5x named modifier; Hydro Vortex appears in both lists.',
			'Dark Pulse, Night Daze, Night Slash, Phantom Force, Shadow Ball, Shadow Bone, Shadow Claw, Shadow Force, Shadow Punch and Shadow Sneak gain 1.3x. Light That Burns the Sky has a 0.5x modifier. Steel Beam gains roughly 1.667x and makes its user faint.',
			'The Factory transition moves gain 1.3x. Nature Power calls Discharge; Terrain Pulse becomes Electric.',
		],
		Abilities: [
			"Galvanize's conversion modifier becomes 2x. Download raises both Attack and Special Attack by one stage. Electromorphosis additionally raises Special Defense on a damaging hit.",
		],
	},
	rockyterrain: {
		'Boosts and general effects': [
			'Primary Rock moves gain 1.5x. Positive Defense stages prevent flinching. Positive Defense stages or Substitute block bullet and pulse moves.',
			'Flinching deals one quarter base maximum HP unless the target has Steadfast or Sturdy. Failed or protected contact attacks cost their user one eighth base maximum HP unless Rock Head prevents this field effect.',
		],
		Moves: [
			'Bulldoze, Earthquake, Magnitude, Rock Climb and Strength gain additional Rock typing and 1.5x power. Accelerock gains a named 1.5x bonus in addition to the Rock bonus. Rock Smash gains 2x. Adaptive field modifiers still apply.',
			'Rock Climb gains one critical-hit stage. Rock Polish raises Speed by three stages. Nature Power calls Rock Smash; Terrain Pulse becomes Rock.',
			'Stealth Rock doubles the type-effectiveness exponent here; this is not a flat doubling of all Stealth Rock damage.',
		],
		Abilities: [
			"Power Drill's eligible drill and horn moves gain its 2x field power modifier and protection bypass.",
		],
	},
});

Object.assign(ReviewedFieldGuide, {
	desertterrain: {
		'Boosts and general effects': [
			'Ground types gain 1.5x Special Defense. Water attacks aimed at another Water- or Grass-type Pokemon are intercepted and attempt to restore one quarter base maximum HP instead.',
			'Primary Water attacks from grounded users have a 0.5x modifier, except Scald, Steam Eruption and Hydro Steam. Primary Electric attacks against grounded targets have a 0.5x modifier. Adaptive field modifiers apply.',
			'In sun or extreme sun, Water and Grass types lose one eighth base maximum HP each turn unless Chlorophyll or Solar Power exempts them. Normal damage prevention still applies.',
		],
		Moves: [
			'Soak, Aqua Ring and Life Dew fail because the desert is too dry.',
			'Burn Up, Dig, Needle Arm, Heat Wave, Pin Missile, Sand Tomb, Sandsear Storm, Scald, Scorching Sands, Searing Sunraze Smash, Solar Beam, Solar Blade, Steam Eruption, Thousand Waves and Hydro Steam gain 1.5x power.',
			'Bonemerang, Bone Club, Bone Rush and Shadow Bone gain 1.5x power.',
		],
		'Battle messages': [
			'The intense desert heat blunted the attack!',
			'The floating sand particles partially grounded the attack!',
			'The harsh desert heat augmented the attack!',
			'The lifeless desert strengthened the attack!',
		],
	},
	icyterrain: {
		'Boosts and general effects': [
			'Grounded non-Ice Pokemon have 0.75x Speed unless Limber, Snow Cloak, Slush Rush, Ice Body, Refrigerate or Spiral Evolution exempts them. Ice types gain 1.5x Defense during hail.',
			'Primary Ice moves gain 1.5x power and primary Fire moves have a 0.5x modifier. Adaptive field modifiers apply. Grounded entrants without Magic Guard take icy-spikes damage: 1/8 maximum HP with zero or one Spikes layer, 1/6 with two, or 1/4 with three. The same damage applies when Elemental Seed invokes it; this field check does not exempt Heavy-Duty Boots.',
		],
		Moves: [
			'Primary Rock moves gain additional Ice typing. Bitter Malice gains 1.5x power and ten percentage points on its freeze/frostbite secondary, once per move.',
			'Scald, Steam Eruption and Hydro Steam have a 0.5x modifier and an additional 1.3x when the stored hot-water counter is one. Snipe Shot gains 1.2x; Chilling Water gains 2x.',
			'Grounded users gain 1 Speed stage after eligible physical priority contact moves and rolling or sliding moves.',
		],
		'Battle messages': [
			'The field is covered in ice.',
			'The cold strengthened the attack!',
			'The cold softened the attack...',
			'The cold air crystallized the missile',
			'The freezing air boosted the attack!',
		],
	},
	snowyterrain: {
		'Boosts and general effects': [
			'Grounded non-Ice Pokemon have 0.75x Speed unless Slush Rush, Ice Body, Snow Cloak, Limber, Web Assassin or Spiral Evolution exempts them. Ice types gain 1.5x Special Defense during hail.',
			'Primary Fire moves, Scald, Eruption and Hydro Steam have one 0.5x modifier. Named field bonuses can stack; adaptive field modifiers apply.',
		],
		Moves: [
			'Physical Steel moves, Bulldoze, Earthquake, Magnitude, Mud Bomb, Mud Shot, Mud Barrage and Sand Tomb gain additional Ice typing.',
			'Blizzard, Fairy Wind, Gust, Icy Wind, Ominous Wind, Razor Wind, Powder Snow, Silver Wind, Twister, Mud Barrage, Mud Shot, Mud Bomb and Chilling Water gain 1.5x. Special Flying moves share that same bonus branch.',
			'Aeroblast, Air Cutter, Air Slash, Bleakwind Storm, Chilling Water, Fairy Wind, Glaciate, Gust, Hurricane, Ominous Wind, Razor Wind, Silver Wind and Twister gain a separate 1.5x bonus, stacking when both lists apply.',
		],
		Transitions: [
			'At turn end, ordinary rain becomes hail. Two turns of sun or harsh sun without Water Sport clear the field; the sunny turns need not be consecutive.',
		],
	},
	skyterrain: {
		'Boosts and general effects': [
			'Flying attacks gain 1.5×. Dive and Twister add Flying effectiveness.',
			'Sun, rain, sandstorm, hail, snow and Shadow Sky last 8 turns. Tailwind and the Strong Winds it starts last 8 turns. Reusing Tailwind restores missing Strong Winds without extending Tailwind or repeating its activation effects. Strong Winds cancel Flying weaknesses.',
			'Spikes, Toxic Spikes and Sticky Web fail and clear on switch-in. Stealth Rock still works.',
		],
		Moves: [
			'Icy Wind, Silver Wind, Ominous Wind, Fairy Wind, Aeroblast, Flying Press, Sky Uppercut, Thunder Shock, Thunderbolt, Steel Wing, Dragon Darts, Grav Apple, Dragon Ascent, Thunder, Twister, Razor Wind, Dive, Esper Wing and Bleakwind Storm gain 1.5×.',
			'Springtide Storm, Wildbolt Storm and Sandsear Storm gain 1.3×.',
			'Airstream Assault gains 1.5× in either category. With Flying and Strong Winds bonuses included, its total is 3.375× physical or 5.0625× special.',
			'Airstream Assault starts 3 turns of Strong Winds on hit if absent. It does not set Tailwind here.',
			'Earthquake, Magnitude, Bulldoze, Dig and Rototiller fail. Fly, Bounce, Razor Wind and Sky Attack strike immediately.',
			'Thunder and Hurricane bypass accuracy. Weather Ball is Flying with 100 BP in Strong Winds. Terrain Pulse is Flying with 100 BP.',
			'Bonemerang exploits Flying weakness. Flying Press ignores resistance to its Flying component. Mirror Move raises Attack, Sp. Atk and Speed by 1 before copying.',
			'Shelter halves Flying damage.',
		],
		Abilities: [
			'Cloud Nine clears and blocks weather. Early Bird prevents sleep. Big Pecks raises Defense by 1.',
			'Levitate, Elevate, Solar Idol, Lunar Idol, Gravity Well and Gravity Control raise Speed by 1 on entry.',
			'Gale Wings gives Flying moves +1 priority at any HP. Aerilate gives 1.5× after conversion.',
			'Long Reach boosts damage by 1.5× and exploits Flying weakness. Strong Winds cancel that weakness.',
			'Allied Tailwind gives Wind Rider +1 Attack and Wind Power +1 Sp. Atk immediately. Strong Winds grant no turn-end boosts here.',
		],
		Transitions: [
			'To Mountain → Gravity, Ingrain, Thousand Arrows, Smack Down, Grav Apple or a successful Defog. Heavy Slam, Anchor Shot and Thousand Waves work on a successful hit.',
			'Rock Tomb hits and successful Whirlwind switches each add one grounding point. Two points return the battle to Mountain. Both sides share progress.',
			'Two consecutive turns of sandstorm also return the battle to Mountain. This counter is separate from grounding points.',
			'Attacks that complete the transition gain 1.3×. The new field has no timer.',
		],
		'Seeds and other effects': ['Elemental Seed raises both defenses by 1.'],
		'Battle messages': ['The sky is filled with clouds.', 'But there is no solid ground!'],
	},
	volcanictopterrain: {
		'Boosts and general effects': [
			'Fire, Rock and Flying gain 1.5×. Water deals 0.9× and Ice deals 0.5×. Hail and snow end immediately.',
			'Rock attacks add Fire effectiveness, as do Ominous Wind, Silver Wind, Razor Wind, Icy Wind, Gust, Twister, Smog, Clear Smog, Precipice Blades, Explosion, Self-Destruct, Dig, Dive, Seismic Toss, Magnet Bomb and Egg Bomb.',
			'Tailwind and the Strong Winds it starts last 6 turns. Reusing Tailwind restores missing Strong Winds without extending Tailwind or repeating its activation effects. Strong Winds cancel Flying weaknesses.',
			'Airstream Assault starts 3 turns of Strong Winds on hit if absent. It does not set Tailwind here.',
		],
		Moves: [
			'Ominous Wind, Silver Wind, Razor Wind, Icy Wind, Gust, Twister, Smog, Clear Smog, Precipice Blades, Infernal Parade and Thunder gain 1.5×. Thunder bypasses accuracy.',
			'Scald, Steam Eruption and Hydro Steam gain 1.5× and skip the Water penalty. Eruption, Heat Wave, Magma Storm, Lava Plume and Magma Drift gain 1.2×.',
			'Surf, Muddy Water, Water Pledge, Water Spout, Hydro Pump, Sparkling Aria, Hydro Vortex and Oceanic Operetta deal 0.45×. These moves and Water Sport create steam. All active Pokémon lose 1 accuracy stage, including allies and the user. Stat protection applies. Semi-invulnerable and hidden Commander users are skipped.',
			'Bulldoze, Earthquake, Magnitude, Eruption, Precipice Blades, Lava Plume, Magma Drift, Earth Power, Fever Pitch or Desolate Land trigger one eruption at turn end.',
			'Eruptions deal ⅛ max HP scaled by Fire effectiveness, wake sleepers without Soundproof and clear Leech Seed and entry hazards. Leaving Volcanic Top cancels a pending eruption. Ordinary sun and creating the field do not trigger eruptions.',
			'Stealth Rock uses Fire effectiveness. Smokescreen drops accuracy by 2. Poison Gas badly poisons. Shelter halves Fire damage. Terrain Pulse is Fire with 100 BP.',
			'Outrage, Thrash and Petal Dance cause immediate confusion. Raging Fury avoids confusion. None lock the user in.',
		],
		Abilities: [
			'Wind Rider gives +1 Attack and Wind Power gives +1 Sp. Atk when allied Tailwind starts and at each turn end in Strong Winds. This includes composite abilities and passives.',
			'Long Reach boosts damage by 1.5×. Rocky Payload doubles Rock power. Gale Wings gives Flying moves +1 priority at any HP in Strong Winds.',
			'Steam Engine gains +1 Speed each turn after its turn counter starts. Coal Furnace gains +1 Speed each turn. Coal Furnace boosts Fire by 1.5× and Fire Mane by 2×. Ice Face breaks.',
			'Fire types, Aqua Ring, Wide Guard, Arenite Wall, Magma Armor, Flash Fire, Flare Boost, Blaze, Flame Body, Solid Rock, Sturdy, Battle Armor, Shell Armor, Water Bubble, Magic Guard, Wonder Guard and Prism Armor prevent eruption damage.',
			'An eruption activates Flash Fire and Blaze, raises Flare Boost’s Sp. Atk by 1 and raises both Magma Armor defenses by 1. Thick Fat halves damage and Tar Shot doubles it.',
		],
		Transitions: ['To Mountain → Blizzard, Glaciate, Subzero Slammer or Mountain Gale. Water moves never cool the summit.', 'To Sky Field → Fly or Bounce on the attack turn.', 'Transition attacks gain 1.3× when the shift is possible. There is no timer.'],
		'Seeds and other effects': ['Telluric Seed raises Defense by 1 and primes a 150 BP Shell Trap against physical hits this turn.'],
		'Battle messages': ['The mountain could erupt any time!', 'Steam shot up from the field!', 'The field cooled off!'],
	},
	mountainterrain: {
		'Boosts and general effects': [
			'Rock and Flying attacks gain 1.5×. Type, move, weather and transition bonuses stack.',
			'Tailwind and the Strong Winds it summons last 6 turns. Reusing Tailwind restores missing Strong Winds without extending Tailwind or repeating its activation effects. Sunlight lasts 8 turns.',
			'Airstream Assault starts 3 turns of Strong Winds and Tailwind on hit. Existing timers stay unchanged.',
			'Strong Winds remove weaknesses from Flying typing.',
		],
		Moves: [
			'Vital Throw, Circle Throw, Storm Throw, Ominous Wind, Icy Wind, Silver Wind, Twister, Razor Wind, Fairy Wind, Thunder, Eruption, Avalanche, Hyper Voice, Mountain Gale and Gust gain 1.5×.',
			'Thunder skips accuracy checks. Terrain Pulse becomes a 100 BP Rock attack before the Rock bonus. Snowscape starts snow weather here.',
			'Shelter halves an incoming Rock hit.',
		],
		Abilities: [
			'Long Reach boosts attacks by 1.5×. Aerilate boosts converted moves by 1.5×. Rocky Payload doubles Rock damage.',
			'Strong Winds give Gale Wings +1 priority on Flying moves at any HP.',
			'Wind Rider gives +1 Attack and Wind Power gives +1 Sp. Atk when allied Tailwind starts and at each turn end in Strong Winds. This includes composite abilities and passives.',
		],
		Transitions: [
			'Snowy Mountain → Blizzard, Glaciate, Subzero Slammer, Mountain Gale or 2 turns of hail or snow in total.',
			'Volcanic Top → Lava Plume, Magma Drift, Eruption or Inferno Overdrive.',
			'Sky Field → Fly or Bounce on the attack turn.',
			'Transition attacks gain 1.3× when a shift is possible. The new field has no timer.',
		],
		'Battle messages': ['Adieu to disappointment and spleen; What are men to rocks and mountains?', 'Yodelayheehoo~', 'The mountain was covered in snow!', 'The mountain erupted!', 'The battle was taken to the skies!'],
	},
});

Object.assign(ReviewedFieldGuide, {
	electricterrain: {
		'Boosts and general effects': [
			'Grounded, non-semi-invulnerable Pokemon cannot be put to sleep or receive Yawn. Primary Electric attacks from grounded, non-semi-invulnerable users gain 1.5x power.',
			'The ordinary duration is five turns, or three when created by Stoked Sparksurfer, Ion Deluge or Plasma Fists; Amplifield Rock adds three. Battle display can intentionally show a public duration range.',
		],
		Moves: [
			'Explosion, Hurricane, Muddy Water, Overdrive, Self-Destruct, Smack Down, Thousand Arrows, Surf and Wildbolt Storm gain additional Electric typing and a named 1.5x power modifier. Hydro Vortex gains the additional typing but is absent from that named power list.',
			'Magnet Bomb gains 2x power. Named and primary-type bonuses can stack, with adaptive field modifiers.',
		],
	},
	grassyterrain: {
		'Boosts and general effects': [
			"Grounded users' primary Grass attacks gain 1.5x power. Primary Fire attacks against grounded targets also gain 1.5x. Grounded, non-semi-invulnerable Pokemon heal one sixteenth base maximum HP each turn.",
			'Ordinary duration is five turns, or three from Bloom Doom; Amplifield Rock adds three.',
		],
		Moves: [
			'Absorb, Giga Drain, Mega Drain and Horn Leech drain three quarters of damage dealt.',
			'Earthquake, Bulldoze, Magnitude, Muddy Water and Surf have a 0.5x power modifier. Fairy Wind, Silver Wind, Grass Knot, Icy Wind, Ominous Wind, Razor Wind and Twister gain 1.5x. Named and primary-type bonuses can stack, with adaptive field modifiers.',
			'Sludge Wave and Acid Downpour gain 1.3x. Surf and Muddy Water gain an additional 1.3x when reaching the swamp-counter threshold.',
		],
		Transitions: [
			'The ignition list includes Eruption, Explosion, Fire Pledge, Flame Burst, Heat Wave, Incinerate, Lava Plume, Mind Blown, Searing Shot, Self-Destruct and Inferno Overdrive; Fire Max moves also request Burning. Rain and Water Sport prevent ordinary ignition; heavy rain alone does not.',
			'Sludge Wave or Acid Downpour requests Corrosive unless Neutralization blocks it. Surf adds one swamp counter and Muddy Water adds two; three counters request Swamp.',
			'Changing weather to extreme sun requests Desert and sets an existing terrain duration to 9999.',
		],
	},
	mistyterrain: {
		'Boosts and general effects': [
			'Grounded, non-semi-invulnerable Pokemon are protected from major status and confusion. Fairy types gain 1.5x Special Defense.',
			'Primary Dragon moves have a 0.5x power modifier; primary Fairy moves gain 1.5x. These power checks do not require grounding. Ordinary duration is five turns, or three from Mist; Amplifield Rock adds three.',
		],
		Moves: [
			'Explosion, Mind Blown and Self-Destruct fail. Misty Explosion instead gains 2x power.',
			'Shadow Ball, Night Daze and Dark Pulse have a 0.5x modifier. Aura Sphere, Clear Smog, Doom Desire, Icy Wind, Magical Leaf, Mist Ball, Moongeist Beam, Mystical Fire, Silver Wind, Smog, Springtide Storm, Steam Eruption and Strange Steam gain 1.5x.',
			'The listed wind-clearing moves gain 1.3x where they deal damage. Corrosive transition moves gain 1.3x when the stored counter is one; Acid Downpour gains it immediately. Adaptive field modifiers apply.',
		],
		Transitions: [
			'Smog, Clear Smog and Poison Gas record a corrosive counter, then request Corrosive Mist on the next eligible use. Acid Downpour requests it immediately. Neutralization blocks this transition.',
			'Defog, Gust, Hurricane, Razor Wind, Tailwind, Twister, Whirlwind, Supersonic Skystrike and G-Max Wind Rage clear the field. Neutralization blocks the status-move clearing branch; shared field restrictions still apply.',
		],
	},
	psychicterrain: {
		'Boosts and general effects': [
			'Grounded, non-semi-invulnerable targets are protected from opposing positive-priority moves. Allies, self-targeting moves, Follow Me, Rage Powder and Spotlight are exempt. The local threshold is priority above 0.1.',
			"Grounded, non-semi-invulnerable users' primary Psychic attacks gain 1.5x power. Ordinary duration is five turns, or eight with Amplifield Rock.",
		],
		Moves: [
			'Aura Sphere, Hex, Magical Leaf, Mind Blown, Moonblast and Mystical Fire gain a named 1.5x power modifier. Named and primary-type bonuses can stack, with adaptive field modifiers.',
		],
	},
});

// Shared stage pattern reviewed against terrains.ts and field.ts.
ReviewedFieldGuide.flowergarden1 = {
	'Boosts and general effects': [
		'Primary Grass attacks have a 1x modifier and primary Bug attacks have a 1x modifier. Named modifiers can stack; adaptive field modifiers apply.',
	],
	Moves: [],
	Transitions: [
		'Growth, Flower Shield, Rain Dance, Sunny Day, Rototiller, Ingrain, Grassy Terrain, Water Sport and Bloom Doom grow the garden. Ripen grows by two stages when starting at stage 1–3; otherwise growth is one, capped at five.',
		'Cut and X-Scissor reduce the stage by one, stopping at one. Acid Downpour resets it to stage one.',
		'At stage three or above, Heat Wave, Eruption, Searing Shot, Flame Burst, Lava Plume, Fire Pledge, Mind Blown, Incinerate, Burning Jealousy and Inferno Overdrive can ignite the garden when rain/heavy rain and field or Pokemon Water Sport do not prevent it.',
		'Sun, extreme sun, rain, heavy rain or the Rift-garden flag enables residual growth, guarded against duplicate growth during that residual turn. Burning-garden dousing restores its stored stage minus burning turns, with a minimum of one; Rain Dance, Water Spout and Water Sport also request growth. Other dousing moves are Defog, Gust, Wind Dance, Airstream Assault, Hurricane, Muddy Water, Sand Tomb, Razor Wind, Sludge Wave, Sparkling Aria, Surf, Water Pledge, Hydro Vortex, Tailwind, Twister, Whirlwind, Continental Crush, Supersonic Skystrike and G-Max Wind Rage. Oceanic Operetta is misspelled in this list and does not activate this restoration path.',
	],
	Abilities: [
		'One growth is triggered per entrant with Drizzle, Drought, Flower Gift, Flower Veil, Orichalcum Pulse, Mega Sol, Searing Petals, Seed Sower, Grassy Surge, Forest Surge, Verdant Monarch, Toxic Bloom or Ancient Bloom. Composite components do not multiply this entry growth.',
	],
	'Battle messages': ['The garden grew a little!', 'The garden caught fire!'],
};
ReviewedFieldGuide.flowergarden2 = {
	'Boosts and general effects': [
		'Primary Grass attacks have a 1.1x modifier and primary Bug attacks have a 1x modifier. Named modifiers can stack; adaptive field modifiers apply.',
	],
	Moves: ['Cut gains 2x power against Grass targets, otherwise 1.5x.'],
	Transitions: [
		'Growth, Flower Shield, Rain Dance, Sunny Day, Rototiller, Ingrain, Grassy Terrain, Water Sport and Bloom Doom grow the garden. Ripen grows by two stages when starting at stage 1–3; otherwise growth is one, capped at five.',
		'Cut and X-Scissor reduce the stage by one, stopping at one. Acid Downpour resets it to stage one.',
		'At stage three or above, Heat Wave, Eruption, Searing Shot, Flame Burst, Lava Plume, Fire Pledge, Mind Blown, Incinerate, Burning Jealousy and Inferno Overdrive can ignite the garden when rain/heavy rain and field or Pokemon Water Sport do not prevent it.',
		'Sun, extreme sun, rain, heavy rain or the Rift-garden flag enables residual growth, guarded against duplicate growth during that residual turn. Burning-garden dousing restores its stored stage minus burning turns, with a minimum of one; Rain Dance, Water Spout and Water Sport also request growth. Other dousing moves are Defog, Gust, Wind Dance, Airstream Assault, Hurricane, Muddy Water, Sand Tomb, Razor Wind, Sludge Wave, Sparkling Aria, Surf, Water Pledge, Hydro Vortex, Tailwind, Twister, Whirlwind, Continental Crush, Supersonic Skystrike and G-Max Wind Rage. Oceanic Operetta is misspelled in this list and does not activate this restoration path.',
	],
	Abilities: [
		'One growth is triggered per entrant with Drizzle, Drought, Flower Gift, Flower Veil, Orichalcum Pulse, Mega Sol, Searing Petals, Seed Sower, Grassy Surge, Forest Surge, Verdant Monarch, Toxic Bloom or Ancient Bloom. Composite components do not multiply this entry growth.',
	],
	'Battle messages': ['The garden grew a little!', 'The garden caught fire!'],
};
ReviewedFieldGuide.flowergarden3 = {
	'Boosts and general effects': [
		'Primary Grass attacks have a 1.3x modifier and primary Bug attacks have a 1.5x modifier. Named modifiers can stack; adaptive field modifiers apply.',
		'Primary Fire attacks gain 1.5x power.',
	],
	Moves: [
		'Cut gains 2x power against Grass targets, otherwise 1.5x.',
		'Fleur Cannon, Flower Trick, Petal Blizzard, Petal Dance and Springtide Storm gain 1.2x named power.',
	],
	Transitions: [
		'Growth, Flower Shield, Rain Dance, Sunny Day, Rototiller, Ingrain, Grassy Terrain, Water Sport and Bloom Doom grow the garden. Ripen grows by two stages when starting at stage 1–3; otherwise growth is one, capped at five.',
		'Cut and X-Scissor reduce the stage by one, stopping at one. Acid Downpour resets it to stage one.',
		'At stage three or above, Heat Wave, Eruption, Searing Shot, Flame Burst, Lava Plume, Fire Pledge, Mind Blown, Incinerate, Burning Jealousy and Inferno Overdrive can ignite the garden when rain/heavy rain and field or Pokemon Water Sport do not prevent it.',
		'Sun, extreme sun, rain, heavy rain or the Rift-garden flag enables residual growth, guarded against duplicate growth during that residual turn. Burning-garden dousing restores its stored stage minus burning turns, with a minimum of one; Rain Dance, Water Spout and Water Sport also request growth. Other dousing moves are Defog, Gust, Wind Dance, Airstream Assault, Hurricane, Muddy Water, Sand Tomb, Razor Wind, Sludge Wave, Sparkling Aria, Surf, Water Pledge, Hydro Vortex, Tailwind, Twister, Whirlwind, Continental Crush, Supersonic Skystrike and G-Max Wind Rage. Oceanic Operetta is misspelled in this list and does not activate this restoration path.',
	],
	Abilities: [
		'One growth is triggered per entrant with Drizzle, Drought, Flower Gift, Flower Veil, Orichalcum Pulse, Mega Sol, Searing Petals, Seed Sower, Grassy Surge, Forest Surge, Verdant Monarch, Toxic Bloom or Ancient Bloom. Composite components do not multiply this entry growth.',
	],
	'Battle messages': ['The garden grew a little!', 'The garden caught fire!'],
};
ReviewedFieldGuide.flowergarden4 = {
	'Boosts and general effects': [
		'Primary Grass attacks have a 1.5x modifier and primary Bug attacks have a 2x modifier. Named modifiers can stack; adaptive field modifiers apply.',
		'Primary Fire attacks gain 1.5x power.',
		'Super-effective interactions against Grass typing become neutral for that typing. This does not remove weaknesses contributed by the other type. Grassy Glide gains one priority level.',
	],
	Moves: [
		'Cut gains 2x power against Grass targets, otherwise 1.5x.',
		'Fleur Cannon, Flower Trick, Petal Blizzard, Petal Dance and Springtide Storm gain 1.5x named power.',
	],
	Transitions: [
		'Growth, Flower Shield, Rain Dance, Sunny Day, Rototiller, Ingrain, Grassy Terrain, Water Sport and Bloom Doom grow the garden. Ripen grows by two stages when starting at stage 1–3; otherwise growth is one, capped at five.',
		'Cut and X-Scissor reduce the stage by one, stopping at one. Acid Downpour resets it to stage one.',
		'At stage three or above, Heat Wave, Eruption, Searing Shot, Flame Burst, Lava Plume, Fire Pledge, Mind Blown, Incinerate, Burning Jealousy and Inferno Overdrive can ignite the garden when rain/heavy rain and field or Pokemon Water Sport do not prevent it.',
		'Sun, extreme sun, rain, heavy rain or the Rift-garden flag enables residual growth, guarded against duplicate growth during that residual turn. Burning-garden dousing restores its stored stage minus burning turns, with a minimum of one; Rain Dance, Water Spout and Water Sport also request growth. Other dousing moves are Defog, Gust, Wind Dance, Airstream Assault, Hurricane, Muddy Water, Sand Tomb, Razor Wind, Sludge Wave, Sparkling Aria, Surf, Water Pledge, Hydro Vortex, Tailwind, Twister, Whirlwind, Continental Crush, Supersonic Skystrike and G-Max Wind Rage. Oceanic Operetta is misspelled in this list and does not activate this restoration path.',
	],
	Abilities: [
		'One growth is triggered per entrant with Drizzle, Drought, Flower Gift, Flower Veil, Orichalcum Pulse, Mega Sol, Searing Petals, Seed Sower, Grassy Surge, Forest Surge, Verdant Monarch, Toxic Bloom or Ancient Bloom. Composite components do not multiply this entry growth.',
	],
	'Battle messages': ['The garden grew a little!', 'The garden caught fire!'],
};
ReviewedFieldGuide.flowergarden5 = {
	'Boosts and general effects': [
		'Primary Grass attacks have a 2x modifier and primary Bug attacks have a 2x modifier. Named modifiers can stack; adaptive field modifiers apply.',
		'Primary Fire attacks gain 1.5x power.',
		'Super-effective interactions against Grass typing become neutral for that typing. This does not remove weaknesses contributed by the other type. Grassy Glide gains one priority level.',
	],
	Moves: [
		'Cut gains 2x power against Grass targets, otherwise 1.5x.',
		'Fleur Cannon, Flower Trick, Petal Blizzard, Petal Dance and Springtide Storm gain 1.5x named power.',
		'Petal Dance and Petal Blizzard target all adjacent foes. Powder moves other than Rage Powder also gain that targeting when their original target is normal, adjacent foe, random normal or all adjacent.',
	],
	Transitions: [
		'Growth, Flower Shield, Rain Dance, Sunny Day, Rototiller, Ingrain, Grassy Terrain, Water Sport and Bloom Doom grow the garden. Ripen grows by two stages when starting at stage 1–3; otherwise growth is one, capped at five.',
		'Cut and X-Scissor reduce the stage by one, stopping at one. Acid Downpour resets it to stage one.',
		'At stage three or above, Heat Wave, Eruption, Searing Shot, Flame Burst, Lava Plume, Fire Pledge, Mind Blown, Incinerate, Burning Jealousy and Inferno Overdrive can ignite the garden when rain/heavy rain and field or Pokemon Water Sport do not prevent it.',
		'Sun, extreme sun, rain, heavy rain or the Rift-garden flag enables residual growth, guarded against duplicate growth during that residual turn. Burning-garden dousing restores its stored stage minus burning turns, with a minimum of one; Rain Dance, Water Spout and Water Sport also request growth. Other dousing moves are Defog, Gust, Wind Dance, Airstream Assault, Hurricane, Muddy Water, Sand Tomb, Razor Wind, Sludge Wave, Sparkling Aria, Surf, Water Pledge, Hydro Vortex, Tailwind, Twister, Whirlwind, Continental Crush, Supersonic Skystrike and G-Max Wind Rage. Oceanic Operetta is misspelled in this list and does not activate this restoration path.',
	],
	Abilities: [
		'One growth is triggered per entrant with Drizzle, Drought, Flower Gift, Flower Veil, Orichalcum Pulse, Mega Sol, Searing Petals, Seed Sower, Grassy Surge, Forest Surge, Verdant Monarch, Toxic Bloom or Ancient Bloom. Composite components do not multiply this entry growth.',
	],
	'Battle messages': ['The garden grew a little!', 'The garden caught fire!'],
};

Object.assign(ReviewedFieldGuide, {
	inverseterrain: {
		'Boosts and general effects': [
			'Weaknesses become resistances, and resistances and immunities become weaknesses. Freeze-Dry keeps its special Water matchup.',
			'The field includes a special Ground-type immunity override for Thunder Wave. Shared move-specific immunity handling still applies.',
			'Topsy-Turvy creates the field for 3 turns, or 6 with Amplifield Rock. Other setters normally last 5 turns unless they specify a different duration.',
		],
	},
	glitchterrain: {
		'Boosts and general effects': [
			'Damaging Grass, Fire, Water, Electric, Ice, Dragon, Psychic and Dark moves become special. Normal, Fighting, Ghost, Poison, Bug, Flying, Ground, Rock and Steel moves become physical. Damaging Fairy moves first become Normal.',
			'A faster attacker gains one critical-hit stage based on Speed before temporary modifiers. Psychic moves gain 1.2x power.',
			'Ghost moves fail against Psychic targets. Bug is super effective against Poison, Poison is super effective against Bug, Ice is neutral against Fire, and Ghost/Dark are resisted by Steel. Dragon attacks lose their usual weakness and resistance matchups; type immunities still apply.',
			'Ordinary duration is five turns, or eight with Amplifield Rock. Additional shared stat interactions and transitions remain under review.',
		],
		Moves: ['Roar and Whirlwind fail.'],
		'Battle messages': [
			'ERROR! MOVE NOT FOUND!',
			'Ghosts forgot how to beat Psychics!',
			'1n!taliz3 .b//////attl3',
		],
	},
	adriennterrain: {
		'Boosts and general effects': [
			"This selectable setup starts with Misty Terrain above Fairy Tale Terrain. It is a layered format setup, not a separate replacement for either field's mechanics. Read Misty for the initial active effects and Fairy Tale for the underlying field.",
			'Clearing or changing the upper field follows the shared field stack and transition rules. Documentation of every stack-specific exception remains under review.',
		],
	},
});

Object.assign(ReviewedFieldGuide, {
	watersurfaceterrain: {
		'Boosts and general effects': [
			'Grounded non-Water Pokemon have 0.75x Speed unless Swift Swim, Surge Surfer, Limber, Web Assassin or Spiral Evolution exempts them. Tar Shot is washed away at residual.',
			'Primary Water attacks gain 1.5x power. Primary Electric attacks against grounded targets gain 1.5x, while Fire attacks against grounded targets have a 0.5x modifier. Named bonuses can stack, with adaptive field modifiers.',
		],
		Moves: [
			'Damaging primary Ground moves fail unless recognized by the shared ground-bone exception. Sand Attack also fails.',
			'Anchor Shot and Dragon Darts gain 2x power. Triple Dive gains 1.5x and Wave Crash gains 2x.',
			'Dive, Muddy Water, Surf, Whirlpool, Hydro Vortex and Splishy Splash gain a named 1.5x modifier. Whirlpool, Surf, Muddy Water, Dive, Sludge Wave, Octazooka, Origin Pulse and Hydro Vortex independently gain 1.2x, stacking for moves in both lists.',
			'Dive, Gravity, Acid Downpour, Blizzard, Subzero Slammer, Glaciate and Grav Apple have a named 1.3× power modifier where applicable. Sludge Wave gains that modifier when its stored counter is one.',
		],
		Abilities: [
			'Propeller Tail users gain an additional 1.5x power modifier on positive-priority moves.',
		],
	},
	underwaterterrain: {
		'Boosts and general effects': [
			'Non-Water Pokemon have half Speed unless Limber, Web Assassin, Spiral Evolution, Elevate, Swift Swim or Steelworker exempts them. Starting this field clears existing weather.',
			'When a Z-created Water Surface shifts Underwater, the Underwater field keeps its remaining Z timer plus the usual 2-turn transition extension and can expire; natural Underwater remains permanent.',
			'Primary Water attacks gain 1.5x power. Primary Electric attacks gain 2x power and numeric accuracy checks succeed. Physical non-Water moves have a 0.5x power modifier when the user is not Water-type and lacks Steelworker, Elevate, Schooling and Swift Swim. Named modifiers can stack, with adaptive field modifiers.',
			'Water-weak Pokemon take base maximum HP/8 multiplied by Water effectiveness each turn, unless Dry Skin, Magic Guard, Protective Ward, Swift Swim, Storm Drain or Water Absorb exempts them. Flame Body and Magma Armor double eligible damage. Neutral or Water-resistant typing does not take this field damage.',
			'Tar Shot is washed away. Pure Water attacks are neutral against Water typing; attacks with multiple types still combine their type matchups.',
		],
		Moves: [
			'Tar Shot, Spicy Extract, Sunny Day, Hail, Sandstorm and Rain Dance fail. All primary Fire moves fail.',
			'Ground moves gain additional Water typing unless recognized by the ground-bone exception. Dragon Darts and Grav Apple become Water, replacing their previous move typing.',
			'Anchor Shot and Dragon Darts gain 2x power. Triple Dive and Water Pulse gain 1.5x. Bounce, Dive, Sky Drop, Fly and Acid Downpour gain a named 1.3x modifier where applicable; Sludge Wave also gains it when its stored counter is one.',
		],
		Abilities: [
			'Propeller Tail users gain an additional 1.5x modifier on positive-priority moves. Shared Water Absorb and other ability healing remain separately applicable.',
		],
	},
	swampterrain: {
		'Boosts and general effects': [
			'Primary Poison attacks against grounded targets gain 1.5x. Primary Bug, Grass and Water attacks gain 1.3x; primary Fire attacks have a 0.8x modifier. Named modifiers can stack, with adaptive field modifiers.',
			'Grounded Pokemon receive a residual Speed-drop attempt: one stage normally, two when trapped. Quick Feet, Swift Swim, Clear Body, White Smoke, Full Metal Body, Mycelium Might, Propeller Tail and Steam Engine exempt them, but Heavy-Duty Boots still allows the Speed drop despite these abilities.',
			'Sleeping or Comatose Pokemon without Magic Guard take one sixteenth base maximum HP each turn, or one eighth when trapped. Infestation, Spider Web, Leech Seed or Snap Trap also attempts to lower one random stat each turn.',
			'Ordinary duration is four turns, or seven with Amplifield Rock.',
		],
		Moves: [
			'Explosion, Mind Blown and Self-Destruct fail. Poison Powder, Stun Spore and Sleep Powder have 100% accuracy. Thousand Arrows and Smack Down gain additional Water typing.',
			'Attack Order, Strength Sap, String Shot and moves with drain replace their secondary list with a guaranteed one-stage drop to a randomly chosen stat, subject to ordinary secondary protections.',
			'Thousand Arrows, Smack Down, Brine, Gunk Shot, Hydro Vortex, Mud Barrage, Mud Bomb, Mud Shot, Muddy Water, Savage Spin-Out and Sludge Wave gain 1.5x. Bulldoze, Earthquake and Magnitude have a 0.25x modifier.',
		],
		Transitions: [
			'Sun adds 1 drying point each turn; harsh sun adds 3. At 3 points, the field dries out and reveals the field underneath, or clears if there is none.',
		],
	},
});

Object.assign(ReviewedFieldGuide, {
	ashenbeachterrain: {
		'Boosts and general effects': [
			'Fighting types and Inner Focus holders cannot receive confusion. Own Tempo, Pure Power, Sand Veil and Steadfast make accuracy checks succeed unless the target has Unnerve.',
		],
		Moves: [
			"Sand Tomb, Mud Bomb, Mud Shot and Mud Barrage gain 2x power. Hidden Power, Land's Wrath, Muddy Water, Strength, Surf, Thousand Waves and Clangorous Soulblaze gain 1.5x. Aura Sphere, Focus Blast, Stored Power and Zen Headbutt gain 1.3x. Psychic gains 1.2x. Adaptive field modifiers apply.",
			'After Fire Spin, Leaf Tornado, Twister, Whirlpool or a special Flying move, every active Pokemon that is not semi-invulnerable receives a one-stage accuracy-drop attempt. Sand Tomb also attempts to lower accuracy each turn.',
		],
		'Battle messages': ['Dust swirled around the battlefield...'],
	},
	bigtopterrain: {
		'Boosts and general effects': [
			'Sound moves and Drum Beating gain 1.5x power. Named bonuses can stack, with adaptive field modifiers.',
			'Eligible striking moves and physical Fighting moves other than Seismic Toss and Counter use the StrikerBonus damage roll: 0.5x, 1x, 1.5x, 2x or 3x. Outcomes depend on Attack stages and ability checks, not equal probabilities.',
		],
		Moves: [
			'Pay Day and Make It Rain gain 2x power. Wind Dance, Acrobatics, Fiery Dance, Fire Lash, First Impression, Fly, Petal Dance, Power Whip, Revelation Dance and Vine Whip gain 1.5x. Skitter Smack, Body Press and Triple Axel gain 1.2x.',
		],
		Abilities: [
			'Guts, Sheer Force, Huge Power, Pure Power, Punk Rock, Striker and Ultra Instinct improve the odds of stronger hits. Body Press also uses it with Bulletproof, Sturdy, Heavy Metal, Thick Fat or Solid Rock. These bonuses require the listed ability; having it only as a passive does not qualify.',
		],
		'Battle messages': [
			'Now presenting!',
			'Back, foul beast!',
			'What grace!',
			'An extravagant aerial finish!',
			'Loud and Clear!',
			'Weak!',
			'Ok!',
			'Nice!',
			'Powerful!',
			'OVER 9000!',
		],
	},
	caveterrain: {
		'Boosts and general effects': [
			'Primary Rock moves and sound moves each gain 1.5x power. Noncontact Flying moves have a 0.5x modifier. Starting Cave clears hail. Named bonuses can stack, with adaptive field modifiers.',
			"The second eligible cave-collapse move collapses the ceiling and resets the counter. Semi-invulnerability, protection, Wide Guard, Mat Block, Rock Head, Bulletproof or Stalwart exempts a Pokemon. Prism Armor/Solid Rock take one third base maximum HP; Battle Armor/Shell Armor take one half. Full-HP Sturdy or Endure leaves one HP via the field's damage branch; otherwise the request is a full base-maximum-HP hit, subject to normal damage handling.",
		],
		Moves: [
			'Rock Tomb gains a named 1.5x bonus. Power Gem, Diamond Storm, Blizzard and Subzero Slammer gain 1.3x. Fire and Dragon Max moves gain 1.3x.',
			'Bulldoze, Earthquake, Fissure, Magnitude, Tectonic Rage and Continental Crush advance the collapse counter.',
			"Dragon Pulse and Dragon Energy gain 1.3x; Devastating Drake, Draco Meteor and Core Enforcer receive that named bonus only when the stored Dragon's Den counter is one. Fire transition moves have further counter-dependent power modifiers.",
		],
		Transitions: [
			"Power Gem and Diamond Storm request Crystal Cavern; Blizzard and Subzero Slammer request Icy. Devastating Drake, Draco Meteor, Core Enforcer and Dragon Max moves request Dragon's Den. Dragon Pulse/Dragon Energy prime its counter, then transition on another eligible use.",
			'Blast Burn, Eruption, Inferno Overdrive, Mind Blown, Searing Shot and Burn Up combust the cave and request Volcanic. Fusion Flare is misspelled in this rule and does not activate that entry. Combustion requests half base maximum HP damage to active Pokemon except semi-invulnerable/protected targets and Flame Body, Flare Boost, Flash Fire, Heatproof, Magma Armor, Water Bubble, Water Veil or Well-Baked Body holders.',
			'Fire Max moves request Volcanic without that explosion loop. Magma Drift, Fever Pitch, Heat Wave, Lava Plume, Overheat, Incinerate, Inferno, Flame Burst, Fire Pledge and Sacred Fire prime a volcanic counter, then transition on another eligible use. Magma Drift respects its transition-block check. Shared field locks still apply.',
		],
		'Battle messages': [
			'The cave echoes dully...',
			'The quake collapsed the ceiling!',
			'Bits of rock fell from the crumbling ceiling!',
			'The cave was littered with crystals!',
			'The cave froze over!',
			'The cave combusted!',
		],
	},
});

Object.assign(ReviewedFieldGuide, {
	burningterrain: {
		'Boosts and general effects': [
			"Grounded users' primary Fire attacks gain 1.5x power. Primary Grass attacks against grounded targets and primary Ice attacks have a 0.5x modifier. Freeze/frostbite is prevented. Hail is cleared on field start and at the end of each turn.",
			'Grounded non-Fire Pokemon take base maximum HP/8 multiplied by Fire effectiveness each turn, unless Aqua Ring, Flame Body, Flare Boost, Flash Fire, Heatproof, Magma Armor, Water Bubble, Water Veil or Well-Baked Body exempts them. Leaf Guard, Fluffy, Grass Pelt, Ice Body or Tar Shot doubles eligible damage. Normal damage prevention still applies.',
			'Normally lasts 4 turns, or 7 with Amplifield Rock. Specific field setters and a burning garden can change this duration.',
		],
		Moves: [
			'Rock Slide, Smack Down and Thousand Arrows gain additional Fire typing and 2x power. Smog and Clear Smog gain Fire typing and 1.5x. Infernal Parade gains 1.5x. Field-clearing moves gain a named 1.3x modifier where applicable. Named bonuses can stack, with adaptive field modifiers.',
			'After Burn Up, a typeless Pokémon regains Fire typing at turn end.',
			'Raging Fury and Blazing Fury can be chosen freely. Entering this field ends their rampage without confusion.',
		],
		Abilities: [
			'Blazing Mane raises Speed by one when entering Burning, and for existing active holders when Burning starts.',
		],
		Transitions: [
			'Defog, Gust, Wind Dance, Airstream Assault, Hurricane, Muddy Water, Sand Tomb, Razor Wind, Sludge Wave, Sparkling Aria, Surf, Water Pledge, Water Sport, Water Spout, Hydro Vortex, Tailwind, Twister, Whirlwind, Continental Crush, Supersonic Skystrike and G-Max Wind Rage restore the previous field or clear Burning. Oceanic Operetta is misspelled in this rule; its clearing behavior still needs verification.',
			'Ordinary rain or sandstorm also restores the previous field or clears Burning at field residual. Burning Flower Garden uses its own dousing path; rain douses it, while the shown sandstorm branch returns without clearing.',
		],
	},
	corrosiveterrain: {
		'Boosts and general effects': [
			'Grounded entrants take base maximum HP/4 multiplied by Poison effectiveness unless Poison/Steel typing or Immunity, Magic Guard, Poison Heal, Toxic Boost or Wonder Guard exempts them.',
			'Sleeping or Comatose Pokemon lose one sixteenth base maximum HP at residual unless Poison/Steel typing or one of those abilities exempts them; this residual check does not require grounding.',
		],
		Moves: [
			'Poison Powder, Stun Spore, Sleep Powder and Toxic have 100% accuracy. Primary Grass moves gain additional Poison typing.',
			'Mud Bomb, Mud Shot, Mud Barrage, Muddy Water, Smack Down, Whirlpool, Thousand Arrows and Apple Acid gain additional Poison typing and 1.5x power. Acid, Acid Spray, Grass Knot and Snap Trap gain 2x. Seed Flare gains 1.3x. Adaptive field modifiers apply.',
		],
		Transitions: [
			'Purify and Seed Flare request Grassy Terrain after use, subject to shared field restrictions.',
		],
		'Battle messages': ['The polluted field was purified!'],
	},
	corrosivemistterrain: {
		'Boosts and general effects': [
			'Primary Fire attacks gain 1.5x power. Special Flying moves, Apple Acid, Bubble Beam, Bubble, Sparkling Aria and Energy Ball gain additional Poison typing.',
			'At turn end, eligible non-Poison/non-Steel Pokémon are poisoned and immediately take 1/8 max HP poison damage. The field’s Neutralizing Gas effect can prevent this.',
		],
		Moves: [
			'Apple Acid, Bubble, Bubble Beam, Sparkling Aria, Smog, Clear Smog and Acid Spray gain 1.5x power. Clearing/ignition moves gain 1.3x where applicable; Seed Flare appears in that list and also receives another 1.3x. Adaptive field modifiers apply.',
		],
		Transitions: [
			'Eruption, Explosion, Fire Pledge, Flame Burst, Heat Wave, Incinerate, Lava Plume, Mind Blown, Searing Shot, Self-Destruct, Inferno Overdrive and Fire Max moves combust the mist. Infernal Rage can also ignite it after a qualifying hit. An active Damp holder prevents combustion.',
			'Combustion deals damage equal to max HP, then clears the field. Flash Fire, Well-Baked Body, semi-invulnerability, protection and Wide Guard exempt a target. Sturdy or Endure reduces this to max HP minus 1; an already injured Pokémon can still faint.',
			'Gravity requests Corrosive. Seed Flare requests Misty. Defog, Gust, Wind Dance, Airstream Assault, Hurricane, Razor Wind, Tailwind, Twister, Whirlwind, Supersonic Skystrike and G-Max Wind Rage clear the field. Shared field restrictions still apply.',
		],
		'Battle messages': ['The toxic mist combusted!'],
	},
});

Object.assign(ReviewedFieldGuide, {
	holyterrain: {
		'Boosts and general effects': [
			'Damaging moves cannot hit an ally other than their user. Primary Normal moves ignore Normal-type immunity; Normal attacks become super effective against Ghost and Dark typing, with additional move typing handled separately.',
			'Special Fairy and Normal attacks gain 1.5x power. Primary Dragon and Psychic gain 1.2x. Primary Ghost and special Dark attacks have a 0.5x modifier. Named bonuses can stack, with adaptive field modifiers.',
		],
		Moves: [
			'Radiant Assault, Mystical Fire, Magical Leaf, Ancient Power, Judgment, Dei Iudicium, Sacred Fire, Extreme Speed, Sacred Sword and Return gain a named 1.5x modifier.',
			"Multipulse, Psystrike, Aeroblast, Origin Pulse, Doom Desire, Mist Ball, Crush Grip, Luster Purge, Secret Sword, Psycho Boost, Relic Song, Spacial Rend, Hyperspace Hole, Roar of Time, Land's Wrath, Precipice Blades, Dragon Ascent, Moongeist Beam, Sunsteel Strike, Prismatic Laser, Fleur Cannon, Diamond Storm, Genesis Supernova, Searing Sunraze Smash and Menacing Moonraze Maelstrom gain 1.3x here.",
			'The Haunted-transition moves gain a named 1.3x modifier where applicable.',
		],
		Transitions: [
			'Ominous Wind, Phantom Force, Shadow Force, Spectral Scream, Trick-or-Treat and Ghost-type Curse request Haunted unless an active Neutralization holder blocks the transition. Shared field locks still apply.',
		],
		'Battle messages': [
			'Benedictus Sanctus Spiritus...',
			'Godspeed!',
			'The holy energy resonated with the attack!',
			'The attack was cleansed...',
		],
	},
	fairytaleterrain: {
		'Boosts and general effects': [
			'Primary Fire moves gain additional Dragon typing. Primary Dragon attacks gain 2x power; primary Fairy and Steel gain 1.5x. Steel attacks become super effective against Dragon typing. Named bonuses can stack, with adaptive field modifiers.',
		],
		Moves: [
			'Cut, Sacred Sword, Secret Sword and Slash become Steel-type.',
			'Air Slash, Ancient Power, Fleur Cannon, Leaf Blade, Magical Leaf, Moongeist Beam, Mystical Fire, Night Slash, Psycho Cut, Relic Song, Smart Strike, Solar Blade, Sparkling Aria, Oceanic Operetta, Kowtow Cleave, Aqua Cutter, Ceaseless Edge, Stone Axe, Behemoth Blade, Razor Shell and Behemoth Bash gain 1.5x. Menacing Moonraze Maelstrom is misspelled in the rule and does not get this named bonus.',
			'Draining Kiss and Mist Ball gain 2x power.',
		],
		Abilities: [
			'Fortress Shell grants +1 Defense and Special Defense on field start or entry, once per switch-in for this field.',
		],
	},
	rainbowterrain: {
		'Boosts and general effects': [
			"Secondary chances double unless the move is Secret Power or the user has Serene Grace. A move's self-effect chance doubles only inside that same eligible secondary-list branch.",
			'Special Normal moves gain a randomly selected additional type and 1.5x power. Named bonuses can stack, with adaptive field modifiers.',
			'Sleeping Pokemon heal one sixteenth base maximum HP each turn. Comatose users also heal unless they have Magic Guard; Magic Guard does not prevent healing from ordinary sleep.',
			'Pledge-created duration is four turns, or seven with Amplifield Rock. Rain Dance/Sunny Day creation uses the current weather duration, falling back to five. Other setters normally last 5 turns.',
		],
		Moves: [
			'Aurora Beam, Dazzling Gleam, Dragon Pulse, the three Pledges, Fleur Cannon, Heart Stamp, Hidden Power, Judgment, Dei Iudicium, Mirror Beam, Mist Ball, Moonblast, Mystical Fire, Oceanic Operetta, Prismatic Laser, Relic Song, Sacred Fire, Secret Power, Silver Wind, Solar Beam, Solar Blade, Sparkling Aria, Tri Attack, Twinkle Tackle, Weather Ball and Zen Headbutt gain 1.5x.',
			'Dark Pulse, Night Daze, Never-Ending Nightmare and Shadow Ball have a 0.5x modifier. Light That Burns the Sky gains 1.3x.',
		],
		Transitions: [
			'Light That Burns the Sky clears the field. Hail or sandstorm also clears it at the end of each turn.',
		],
		'Battle messages': [
			'The bright light pierced through the technicolor madness!',
			'The violent weather tore the field apart!',
		],
	},
});

Object.assign(ReviewedFieldGuide, RemainingFieldGuide);
appendSharedFieldGuide(ReviewedFieldGuide);

appendReviewedHazards(ReviewedFieldGuide);

appendSecretPowerGuide(ReviewedFieldGuide);

// Additional shared ability handlers checked against the resolved ability definitions.
for (const [id, lines] of Object.entries({
	mirrorarenaterrain: [
		'Compound Eyes and Keen Eye grant one accuracy stage and Laser Focus on entry.',
		"Illuminate lowers each foe's accuracy by one stage on entry. Sand Veil, Snow Cloak and Tangled Feet each grant one evasion stage on entry.",
	],
	starlightarenaterrain: [
		'Illuminate grants two Special Attack stages on entry. In multi-active formats it also applies Spotlight to a living adjacent ally if that ally does not already have it.',
	],
	bewitchedwoodsterrain: [
		"Natural Cure clears its holder's major status at turn end. Flower Veil protects all allied types here, not just Grass: it blocks eligible external stat drops, major status and Yawn; its ordinary source/effect exceptions still apply.",
		'Flower Gift changes an eligible Cherrim to Sunshine form here and keeps that form when the weather changes.',
		'Power Spot gives allies 1.5x move power here instead of its ordinary 1.3x. Magician grants one Special Attack stage on entry.',
	],
	holyterrain: ['Power Spot gives allies 1.5x move power here instead of its ordinary 1.3x.'],
	psychicterrain: [
		'Power Spot gives allies 1.5x move power here instead of its ordinary 1.3x. Magician sets the accuracy of eligible incoming status moves to 50.',
	],
	fairytaleterrain: ['Magician grants one Special Attack stage on entry.'],
	hauntedterrain: ['Magician grants one Special Attack stage on entry.'],
	mistyterrain: ['Magician grants one Special Attack stage on entry.'],
	newworldterrain: ['Magician grants one Special Attack stage on entry.'],
	mountainterrain: [],
	snowymountainterrain: [
		'Snow Cloak multiplies incoming accuracy by approximately 0.8 even without hail or snow.',
	],
	coldeclipseterrain: [
		'Snow Cloak multiplies incoming accuracy by approximately 0.8 even without hail or snow. Prism Armor prevents hail damage here.',
	],
	icyterrain: [
		'Snow Cloak multiplies incoming accuracy by approximately 0.8 even without hail or snow.',
	],
	desertterrain: ['Sand Veil multiplies incoming accuracy by 0.8 even without sandstorm.'],
	ashenbeachterrain: ['Sand Veil multiplies incoming accuracy by 0.8 even without sandstorm.'],
	bigtopterrain: ['Tangled Feet grants one evasion stage on entry.'],
	rockyterrain: [],
	grassyterrain: [],
}))
	(ReviewedFieldGuide[id].Abilities ||= []).push(...lines);

// Keep Eclipse rules in player-facing sections instead of multi-topic summary paragraphs.
const eclipseHeatingMoves = [
	'Heat Wave',
	'Lava Plume',
	'Fire Pledge',
	'Infernal Parade',
	'Raging Fury',
	'Flame Burst',
	'Incinerate',
	'Burning Jealousy',
	'Mystical Fire',
	'Searing Shot',
];
const eclipseStrongHeatingMoves = [
	'Precipice Blades',
	'Eruption',
	'Magma Storm',
	'Inferno Overdrive',
	'Blast Burn',
	'Mind Blown',
];
ReviewedFieldGuide.coldeclipseterrain = {
	'Boosts and general effects': [
		'Ice attacks: 1.2x power. Dark attacks: 1.5x. Dragon attacks: 2x.',
		'Ice types gain 1.2x Defense and Sp. Def. Ghost types gain the same bonus; Ice/Ghost types receive 1.44x. Fire types receive 0.8x Defense and Sp. Def.',
		'Dragon typing resists Ice, including added Ice typing. Dragon types are protected from hail and frostbite.',
	],
	'Weather, rooms and Gravity': [
		'New Trick Room, Wonder Room, Magic Room and Gravity fail.',
		'Existing rooms and Gravity keep working, but their timers pause until Cold Eclipse ends. Aura timers keep counting down.',
		'New hail lasts 8 turns. Hail damage is 1/8 max HP for susceptible targets.',
		'Rain and sandstorm work normally. Sun does not remove Cold Eclipse.',
	],
	Transitions: [
		'One use of a heating move thaws Cold Eclipse into Rift Eclipse.',
		'Heating moves: ' + [...eclipseHeatingMoves, ...eclipseStrongHeatingMoves].join(', ') + '.',
		"Direct change to Infernal Eclipse: use Eruption while Ashen Aura is active. This consumes Ashen Aura and adds two turns to a temporary field timer. The user does not need Ashen Seeds.",
		'Purify leaves a permanent Icy Field with Cave underneath. It has no expiry timer, but normal Cave transitions, Ice Spinner and Steel Roller can still change or clear it.',
		'Geomancy or Light of Ruin creates permanent Starlight Arena.',
	],
	Moves: [
		'Rock, Steel, Ground and Water attacks gain an additional Ice type. Ground bone moves and Steel moves used with Armorize are exempt.',
		'Fiery Wrath, Freezing Glare, Lash Out, Outrage, Raging Fury, Rage, Roar of Time, Stomping Tantrum, Thrash and Bitter Malice gain an additional 1.5x power.',
		'Hyperspace Hole and Hyperspace Fury gain an additional 1.2x power. Named move bonuses stack with type bonuses.',
		'Blizzard, Icy Wind, Cold Snap and Dark Void bypass accuracy checks.',
		'Freeze Shock and Ice Burn skip their charging turn.',
		'Dragon Rage deals 140 fixed damage.',
		"Rage becomes a 60-power physical Dark move and raises the user's Attack by 1 stage.",
		'Snarl lowers Sp. Atk by 2 stages. Chilling Water lowers Attack by 2 stages. Parting Shot also lowers Speed by 1 stage.',
		'Nature Power calls Ice Beam. Ashen Aura overrides it with Infernal Parade; Rift Aura overrides it with Dark Pulse.',
	],
	Abilities: [
		"Ice Scales doubles Defense. Prism Armor multiplies Defense and Sp. Def by 4/3. These stack with the field's type-based defense bonuses and the abilities' ordinary damage reduction.",
		'Bad Seeds prevents field changes, purification and destruction while an active, unsuppressed holder remains. It does not prevent natural expiry.',
		"Bad Seeds halves damage exploiting its holder's Ice-type weakness unless bypassed. Eligible non-Ice contact attackers acquire Bad Seeds; non-Ice holders lose 1 Attack and Sp. Atk each turn. These effects require full Cold Eclipse, not Frozen Aura alone.",
	],
	'Seeds and other effects': [
		"Elemental Seed raises Speed by 2 stages and applies Torment. It does not change the holder's type.",
	],
};
ReviewedFieldGuide.rifteclipseterrain = {
	'Boosts and general effects': [
		'Dark attacks: 1.5x power. Ghost attacks: 1.2x. Fairy attacks: 0.5x.',
		'Ghost types gain 1.2x Defense and Sp. Def.',
		'Sleeping Pokemon and Comatose holders lose 1/16 max HP each turn. Indirect-damage immunity still applies.',
	],
	'Weather, rooms and Gravity': [
		'New Trick Room, Wonder Room, Magic Room and Gravity last 8 turns. Existing effects are not extended.',
		'Weather and auras work normally.',
	],
	Transitions: [
		'Accumulate 2 heating points to become Infernal Eclipse, or 2 freezing points to become Cold Eclipse. Heating and freezing cancel each other. Uses count even on a miss or through Protect.',
		'Heating +1: ' + eclipseHeatingMoves.join(', ') + '.',
		'Heating +2: ' + eclipseStrongHeatingMoves.join(', ') + '.',
		'Freezing +1: Blizzard, Cold Truth, Sheer Cold, Avalanche, Freezing Glare, Cold Snap.',
		'Freezing +2: Glaciate, Freeze Shock, Ice Burn, Subzero Slammer.',
		'Purify or Seed Flare clears Rift Eclipse.',
	],
	Moves: [
		'Spacial Rend, Roar of Time, Hyperspace Hole, Hyperspace Fury, Shadow Force, Phantom Force, Dynamax Cannon and Eternabeam gain an additional 1.5x power. This stacks with type bonuses.',
		'Dark Pulse and Night Daze bypass accuracy checks. Quash gains +1 priority.',
		"Rage becomes a 60-power physical Dark move and raises the user's Attack by 1 stage.",
		'Nature Power calls Dark Pulse. Frozen Aura overrides it with Ice Beam; Ashen Aura overrides it with Infernal Parade.',
	],
	Abilities: [
		'On switch-in: Rattled raises Speed by 1 stage; Berserk raises Sp. Atk by 1 stage; Justified raises Attack by 1 stage.',
		'Rift Herald creates full Rift Eclipse on entry only on an empty field. Over another field it creates Rift Aura, preserving the base field. Both last 5 turns, or 8 with Amplifield Rock. Existing Rift Aura or Rift Eclipse is not refreshed; field restrictions apply.',
		'Rift Herald prepares Rift Aura so that one successful Rift Opening can develop full Rift Eclipse. Any move user can develop the Aura; the ability is not required. This consumes the Aura and uses its remaining turns unless the underlying field is temporary, in which case its remaining turns plus two are used. Repeated ability entry does not develop it.',
	],
	'Seeds and other effects': [
		'Magical Seed raises Defense by 1 stage and starts an 8-turn Trick Room.',
		"Rift Opening creates full Rift Eclipse on an empty field without Rift Aura; over another field it creates Rift Aura, preserving the base. New effects last 5 turns, or 8 with Amplifield Rock. If Rift Aura is already active, any user's successful Rift Opening instead develops full Rift Eclipse, consuming the Aura and using its remaining turns unless the underlying field is temporary, in which case its remaining turns plus two are used. An existing full Rift Eclipse is not refreshed. All field and development restrictions still apply.",
		'Establishing Trick Room and Magic Room together can still open full Rift Eclipse directly.',
	],
};
ReviewedFieldGuide.infernaleclipseterrain = {
	'Boosts and general effects': [
		'Fire and Dark attacks: 1.5x power. Dragon attacks: 2x. Water, Ice and Fairy attacks: 0.5x. Spirit Break avoids the Fairy penalty.',
		'Fire types gain 1.2x Defense and Sp. Def. Ghost types gain the same bonus; Fire/Ghost types receive 1.44x. Ice types receive 0.8x Defense and Sp. Def.',
		'Fire becomes super effective against Ghost typing.',
	],
	'End-of-turn damage': [
		'Grounded non-Fire Pokemon take damage based on 1/16 max HP, scaled by Fire effectiveness and capped at 1/8 max HP.',
		'Airborne or semi-invulnerable Pokemon, Fire types and Aqua Ring users avoid this damage.',
		'Protective abilities: Magic Guard, Flame Body, Flare Boost, Flash Fire, Heatproof, Magma Armor, Water Bubble, Water Veil and Well-Baked Body.',
	],
	'Weather, rooms and Gravity': [
		'Rain, heavy rain and hail are removed when the field starts. New attempts to start them fail.',
		'The field does not summon sun. Rooms and Gravity follow their normal rules.',
	],
	Transitions: [
		'Accumulate 2 cooling points to return to Rift Eclipse. Heating moves cancel cooling progress.',
		'Cooling +1: Surf, Muddy Water, Sparkling Aria, Water Pledge, Blizzard, Chilling Water, Hydro Pump, Sheer Cold.',
		'Cooling +2: Glaciate, Water Spout, Hydro Vortex, Oceanic Operetta, Subzero Slammer.',
		'Heating -1 cooling point: ' + eclipseHeatingMoves.join(', ') + '.',
		'Heating -2 cooling points: ' +
		eclipseStrongHeatingMoves.join(', ') +
		'. Cooling cannot fall below zero.',
		"Direct change to Cold Eclipse: use Glaciate or Sheer Cold while Frozen Aura is active. This consumes Frozen Aura and adds two turns to a temporary field timer. The user does not need Bad Seeds.",
		'Purify, Judgment or Origin Pulse creates permanent Volcanic Top.',
		'Geomancy or Light of Ruin creates permanent Starlight Arena.',
	],
	Moves: [
		'Rock, Steel, Ground and Ice attacks gain an additional Fire type. Ground bone moves and Steel moves used with Armorize are exempt.',
		'Aura Sphere, Frustration and Spirit Break gain an additional Dark type.',
		'Blast Burn, Infernal Parade, Inferno, Inferno Overdrive, Earth Power, Precipice Blades and Raging Fury gain an additional 1.5x power.',
		'Punishment, Smog and Dream Eater gain an additional 2x power. Named move bonuses stack with type bonuses.',
		'Inferno, Will-O-Wisp and Dark Void bypass accuracy checks. Infernal Parade always attempts to burn; normal burn protections still apply.',
		'Hex doubles in power even against a healthy target. It does not double again against a statused target.',
		'Nasty Plot raises Sp. Atk by 3 stages.',
		'Torment also deals 1/8 max HP each turn. Magic Guard prevents this damage.',
		'Nightmare works on awake targets and deals 1/4 max HP each turn. After leaving the field, awake targets lose Nightmare at the next end-of-turn check unless another effect sustains it. Indirect-damage immunity applies.',
		'Burn Up restores the saved typing at turn end if this field remains and no other type change intervenes.',
		'Stealth Rock uses Fire effectiveness with its usual 1/8 max HP basis. Normal hazard protections apply.',
		'Nature Power calls Infernal Parade. Frozen Aura overrides it with Ice Beam; Rift Aura overrides it with Dark Pulse. Secret Power has a 30% burn chance.',
		'Camouflage and Mimicry select Fire; Terrain Pulse becomes Fire. An active aura overrides these types.',
	],
	Abilities: [
		'Blaze and Flare Boost activate without their usual HP or status requirement. Steam Engine raises Speed by 1 stage each turn.',
		"Ice Scales doubles Defense. Prism Armor multiplies Defense and Sp. Def by 4/3. These stack with type-based defense bonuses and the abilities' ordinary damage reduction.",
		'Perish Body affects only the opponent that lands a damaging contact attack. That attacker is trapped and faints at the end of the following turn if still active. Ghost, Shed Shell and other escape exceptions still apply; a shorter existing countdown is not extended.',
		'Bad Dreams deals 1/4 max HP to sleeping or Comatose foes each turn and traps adjacent ones. Indirect-damage immunity and escape exceptions still apply.',
		'Flash Fire activates on entry or field change. A field-only charge ends on leaving; absorbing a Fire attack gives the normal lasting charge.',
		'Desolate Land, Flame Body and Magma Armor raise Defense and Sp. Def by 1 stage on entry. Magma Armor also nullifies Fire attacks. Desolate Land still creates its own harsh sunlight.',
		'Ice Face melts on entry or field change and cannot rebuild in hail here. Pastel Veil provides no status protection or curing.',
		'Active, unsuppressed Ashen Seeds prevents cooling, purification and destruction. It does not prevent natural expiry.',
		"Ashen Seeds halves damage exploiting its holder's Fire-type weakness unless bypassed. Eligible non-Fire contact attackers acquire Ashen Seeds; non-Fire holders lose 1 Attack and Sp. Atk each turn. These effects require full Infernal Eclipse, not Ashen Aura alone.",
	],
	'Seeds and other effects': [
		'Elemental Seed raises Attack and Sp. Atk by 1 stage and applies Fire Spin for 4 turns.',
	],
};
for (const id of ['coldeclipseterrain', 'rifteclipseterrain', 'infernaleclipseterrain']) {
	ReviewedFieldGuide[id]['Shared rules and limitations'] = [
		'Changing between temporary Eclipse fields adds two turns to the remaining duration; it does not start a fresh timer.',
		'Heating, cooling and seed Aura development count once when an attack is used, even on a miss, immunity or Protect. Two-turn attacks count when released. Purification and Starlight transitions require success.',
		'Bad Seeds can develop Frozen Aura using Blizzard, Glaciate or Sheer Cold. Ashen Seeds can develop Ashen Aura using Infernal Parade or Eruption. Developing either Aura takes two qualifying move uses from either side, even on a miss or through Protect, or one if an Eclipse field is already active. Any user can develop an existing Rift Aura using Rift Opening, without Rift Herald.',
		'Over a temporary field, aura development uses the remaining field turns plus two. Otherwise Eclipse auras use their remaining turns. The direct Eclipse-to-Eclipse aura combinations listed above instead use the remaining field timer, add two turns if temporary, and do not require the matching ability.',
		'All transitions respect field locks. A failed or blocked aura conversion leaves the aura intact.',
	];
}
ReviewedFieldGuide.snowyterrain = {
	'Boosts and general effects': [...FieldNotes.snowyterrain],
	Transitions: [],
	Moves: [],
	Abilities: [],
	'Seeds and other effects': [],
	'Shared rules and limitations': [
		'Full fields and auras are separate effects. Field locks, move success and ability suppression still apply.',
	],
};
ReviewedFieldGuide.grassyterrain.Transitions.push(
	'To Snowy for 5 turns: one successful Blizzard, Avalanche or Subzero Slammer, or two successful Powder Snow uses.',
);
