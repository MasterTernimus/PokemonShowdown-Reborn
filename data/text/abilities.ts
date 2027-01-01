import { FlygonMeowsticText } from '../flygon-meowstic-abilities';
import { UltraInstinctDescription, BurningSpiritDescription } from '../ultra-instinct-description';
import { AbilityDescriptionOverrides, StarterPackageTextIds, circuitRosterTextIds } from '../ability-descriptions';
import { getAbilitySelectorSummary } from '../ability-display';
import {
	RosterExpansionDescriptions,
	RosterExpansionShortDescriptions,
} from '../roster-expansion-text';
import { OpenCageText } from '../open-cage';
export const AbilitiesText: { [id: IDEntry]: AbilityText } = {
	rearguard: {
		name: 'Rear Guard', shortDesc: 'Switch in for a teammate at half HP or less to weaken the first attack by 30%.',
		desc: 'When manually switched in for a teammate at half HP or less, takes 30% less damage from the first opposing attack that turn, across all its hits. In an FFA, also blocks status, flinch and stat-drop secondary effects from the second player to damage it that turn.',
	},
	turnabout: {
		name: 'Turnabout', shortDesc: 'Once per entry, a single-target reply bypasses screens. Under crossfire it also weakens the foe.',
		desc: 'Once per switch-in, a single-target attack against a foe that damaged the user before it acted this turn can bypass Reflect, Light Screen or Aurora Veil. In an FFA, after two opponents damage the user, hitting either also lowers its higher attacking stat by one stage (Attack on ties). Spends the use when it bypasses a screen on a hit or earns the FFA effect.',
	},
	rampartwatch: {
		name: 'Rampart Watch', shortDesc: 'Stalwart + Rear Guard.',
		desc: 'Includes Stalwart and Rear Guard. Ignores redirection and Substitute. A manual switch for a teammate at half HP or less weakens the first attack by 30%. The second FFA attacker also loses status, flinch and stat-drop secondary effects that turn.',
	},
	gangleader: {
		name: 'Gang Leader', shortDesc: 'Moxie + Turnabout.',
		desc: 'Includes Moxie and Turnabout. Gains Attack on a knockout. Once per entry, striking back at an attacker bypasses its screens. After two FFA attackers, the reply also lowers the target’s higher attacking stat.',
	},
	corneredinstinct: {
		name: 'Cornered Instinct',
		shortDesc: 'Once per entry, being cornered gives the next attack +1 priority.',
		desc: 'Once per switch-in, survive damage from two different opposing players in one FFA turn to ready the next damaging move at +1 priority. In other battles or the final duel, survive an opposing attack that drops the holder from above half HP to half or less. The opening lasts through the following turn.',
	},
	holdtheline: {
		name: 'Hold the Line',
		shortDesc: 'Stronger Crossfire Guard. In singles, takes 10% less attack damage at half HP or less.',
		desc: 'During Crossfire Guard, the second opposing player deals 40% less damage and the third deals 50% less. Quick Guard can raise this to 60%. In singles or the final FFA duel, opposing attacks deal 10% less damage while the holder is at half HP or less.',
	},
	emergencyshell: {
		name: 'Emergency Shell',
		shortDesc: 'Once per entry, heals 1/8 HP after two FFA attackers, or 1/16 HP at low HP in singles.',
		desc: 'Once per entry, survive damage from a second opposing player in one FFA turn to heal 1/8 max HP after that move. In singles or the final duel, survive a hit that drops the holder from above one quarter HP to one quarter or less to heal 1/16 instead.',
	},
	sushisavvy: {
		name: 'Sushi Savvy',
		shortDesc: 'Raises Sp. Atk by 1 stage each time this Pokémon enters battle.',
		desc: 'Raises Sp. Atk by 1 stage on every switch-in. Mega Evolution keeps the boost from entry.',
	},
	opencage: OpenCageText,
	furnacehide: {
		name: 'Furnace Hide',
		shortDesc: 'Flame Body. Fire attacks gain 20% power against burned foes.',
		desc: 'Contact attackers have a 30% burn chance (60% on Volcanic Field, 0% on Cold Eclipse). On Infernal Eclipse, gains +1 Defense and Sp. Def on entry. Fire attacks have 1.2× power against burned foes.',
	},
	steamforge: {
		name: 'Steam Forge',
		shortDesc: 'Magma Armor. Steel attacks gain 20% power while Defense is raised.',
		desc: "Cures freeze and prevents it outside Cold Eclipse. Incoming Water and Ice attacks use half the attacker’s offensive stat. On entry in Dragon's Den, Volcanic, or Infernal Eclipse, raises Defense and Sp. Def by 1. Dragon's Den and Infernal Eclipse give Fire immunity. Steel attacks have 1.2× power while Defense is raised.",
	},
	deepbore: { name: 'Deep Bore', ...AbilityDescriptionOverrides.deepbore },
	stickyfingers: { name: 'Sticky Fingers', ...AbilityDescriptionOverrides.stickyfingers },
	twintails: { name: 'Twin Tails', ...AbilityDescriptionOverrides.twintails },
	clinch: { name: 'Clinch', ...AbilityDescriptionOverrides.clinch },
	obsidianshell: { name: 'Obsidian Shell', ...AbilityDescriptionOverrides.obsidianshell },
	dreaddominion: {
		name: 'Dread Dominion',
		desc: "Full Hydra Bond. Full Intimidate lowers adjacent foes' Attack by 1 on entry, respecting Substitute and normal Intimidate protections.",
		shortDesc: 'Hydra Bond + Intimidate.',
	},
	voidcrossing: { name: 'Void Crossing', ...AbilityDescriptionOverrides.voidcrossing },
	mindcurrent: {
		name: 'Mind Current',
		desc: "Full Inner Focus blocks flinching and Intimidate's Attack drop. Once per entry, a damaging Psychic move dealing damage to a foe or its Substitute grants Charge after the move finishes. The triggering move cannot consume the new Charge. Misses, Protect and immunity do not spend the use.",
		shortDesc:
			'Inner Focus; first damaging Psychic move each entry grants Charge after the move completes.',
	},
	wisecounsel: {
		name: 'Wise Counsel',
		desc: "Full Inner Focus blocks flinching and Intimidate's Attack drop. Once per entry, successfully using Instruct on an active ally cures that ally's confusion before its ordinary repeated action. Failed Instruct and non-ally targets do not trigger or spend the use.",
		shortDesc:
			'Inner Focus; first successful ally Instruct each entry cures confusion before the repeated action.',
	},
	disorientingmind: {
		name: 'Disorienting Mind',
		desc: 'Full Infiltrator bypasses Substitute and opposing protective screens. Once per entry, its first damaging Psychic attack dealing opposing HP damage applies Torment after damage, subject to normal eligibility. Misses, Protect and immunity do not spend the use.',
		shortDesc: 'Infiltrator; first damaging Psychic hit each entry applies Torment after damage.',
	},
	fortunatewing: {
		name: 'Fortunate Wing',
		desc: 'Raises critical-hit rate by one stage. Once per entry, its first critical hit dealing opposing HP damage sets 5-turn Safeguard and cures confusion on active allies. Does not shorten a longer Safeguard or repeat the reward.',
		shortDesc:
			"+1 crit stage; first damaging critical hit each entry sets Safeguard and cures active allies' confusion.",
	},
	lastlaugh: {
		name: 'Last Laugh',
		desc: 'Moves last within its priority bracket. On Chessboard entry, raises Defense by one stage. Its attacks deal 1.3x damage to a foe that has completed its move action this turn. If no other active Pokemon has a queued move remaining, its damaging move bypasses Substitute; damaging a foe with that move heals 1/8 max HP, once per turn.',
		shortDesc:
			'Stall; 1.3x after the target acts; last-action attacks bypass Substitute and heal 1/8 once/turn.',
	},
	raincourier: {
		name: 'Rain Courier',
		desc: 'Full Rain Dish: restores 1/16 max HP in effective rain. Once per entry, successfully establishing Tailwind removes entry hazards from its own side. Failed Tailwind while already active does not trigger or spend the use.',
		shortDesc:
			'Rain Dish; once per entry, successfully setting Tailwind clears own-side entry hazards.',
	},
	tacticalretreat: {
		name: 'Tactical Retreat',
		desc: 'When damage takes it from above half HP to half or less and it survives, switches out if a replacement is available. If its selected damaging attack is still queued, waits until that action finishes, even if the attack is prevented. Status moves and already completed actions do not defer the retreat. Does not change priority, grant an attack, interrupt multi-hit moves, heal, or clear stat changes.',
		shortDesc: 'At half HP from above half, retreats after its queued attack, or normally if none.',
	},
	measuredcounsel: {
		name: 'Measured Counsel',
		desc: "Full Own Tempo prevents and cures confusion and blocks Intimidate's Attack drop. Successfully scheduling Future Sight also clears its confusion and negative Sp. Atk stages, preserving positive Sp. Atk. An occupied Future Sight slot does not trigger this effect.",
		shortDesc: 'Own Tempo; successful Future Sight clears own confusion and negative Sp. Atk.',
	},
	drumguard: {
		name: 'Drum Guard',
		desc: "Full Soundproof. Once per entry, Drum Beating successfully lowering an opposing Pokemon's Speed clears only the user's negative Defense and Sp. Def stages. Positive stages remain. Misses, immunity and blocked Speed drops do not trigger or spend the use.",
		shortDesc:
			'Soundproof; first successful Drum Beating Speed drop each entry clears own negative Defense and Sp. Def.',
	},
	secondbrew: {
		name: 'Second Brew',
		desc: "Once per turn, after it actually recovers positive HP from draining-move healing, heals its lowest-HP adjacent ally by 1/8 of that ally's max HP. Full HP, Heal Block, Liquid Ooze and zero healing do not grant the ally reward or spend the turn's use.",
		shortDesc:
			'Actual positive draining-move healing also heals its lowest-HP adjacent ally by 1/8, once per turn.',
	},
	updraft: {
		name: 'Updraft',
		desc: "Flying moves ignore evasion boosts. Once per entry, its first Flying attack dealing opposing HP damage raises the lowest-HP adjacent active ally's Speed by 1. If no active adjacent ally exists, it raises its own Speed instead. Only one recipient is boosted.",
		shortDesc:
			'Flying moves ignore evasion; first Flying HP hit per entry gives ally +1 Speed, or self if alone.',
	},
	riotstance: {
		name: 'Riot Stance',
		desc: 'Defiant. Once per turn, blocking a damaging move from a foe with Obstruct heals 1/6 HP and readies +1 priority for the next Dark or Normal attack. Charges do not stack and clear on switching.',
		shortDesc:
			'Defiant. Obstruct heals 1/6 HP on a damaging block and readies +1 priority for a Dark or Normal attack.',
	},
	mudmeditation: {
		name: 'Mud Meditation',
		desc: 'Takes 25% less special attack damage while waiting to perform a selected status move. Successfully using a status move extends this protection through the rest of that turn; failure does not earn the extension.',
		shortDesc:
			'25% less special damage while awaiting a status move, and through the turn after successful use.',
	},
	bloodchallenge: {
		name: 'Blood Challenge',
		desc: 'Its first opposing direct hit each entry deals 25% less damage. Counter can retaliate against either physical or special attacks. Once per entry, Counter successfully dealing opposing damage heals it by 1/8 max HP.',
		shortDesc:
			'First direct hit per entry deals 25% less damage; Counter also answers special hits. First damaging Counter per entry heals 1/8.',
	},
	garlandgift: {
		name: 'Garland Gift',
		desc: "Full local Flower Veil, including its field effects. Once per entry, successful Floral Healing also clears the recipient's confusion and negative accuracy stages. Positive accuracy remains; failed healing does not spend the use.",
		shortDesc:
			'Flower Veil; first successful Floral Healing each entry clears recipient confusion and negative accuracy.',
	},
	lockinggrip: {
		name: 'Locking Grip',
		desc: 'Full Hyper Cutter. Once per entry, its first damaging Bug attack against a foe applies Torment after HP damage. A hit absorbed by Substitute spends the use without affecting its holder; misses, protection and immunity do not spend it.',
		shortDesc: 'Hyper Cutter; first damaging Bug attack each entry applies Torment after damage.',
	},
	staticreserve: {
		name: 'Static Reserve',
		desc: 'Full Static: contact attackers have a 30% paralysis chance, or 60% on Electric Terrain and Short-Circuit. Once per entry, successfully causing paralysis with Static grants Charge. Failed status attempts do not spend the use.',
		shortDesc: 'Static; its first successful Static paralysis each entry grants Charge.',
	},
	buriedcoil: {
		name: 'Buried Coil',
		desc: 'Full Sand Spit summons sandstorm when hit by an attack. Once per entry, successfully using Coil clears its confusion and negative accuracy stages, preserving positive accuracy.',
		shortDesc: 'Sand Spit; first successful Coil each entry clears confusion and negative accuracy.',
	},
	crystalbastion: {
		name: 'Crystal Bastion',
		desc: 'Full Sturdy. Once per entry, its own Wide Guard actually blocking an opposing damaging attack clears only its negative Defense and Sp. Def stages. Positive stages remain.',
		shortDesc: 'Sturdy; first own Wide Guard block each entry clears negative Defense and Sp. Def.',
	},
	tunnelclearance: {
		name: 'Tunnel Clearance',
		desc: 'Full Hyper Cutter. Successful Rapid Spin damage removes opposing Reflect and Light Screen after damage, including when hitting Substitute. Does not remove Aurora Veil or other walls.',
		shortDesc:
			'Hyper Cutter; damaging Rapid Spin removes opposing Reflect and Light Screen after damage.',
	},
	climatereserve: {
		name: 'Climate Reserve',
		desc: "Uses Forecast's Castform weather-form changes only, without its weather-dependent ability bonuses. Once per entry, successfully changing weather with its own move raises Sp. Def by 1. Its own Sunny Day, Rain Dance, Sandstorm and Hail weather last one extra turn, added after weather-extending items. Repeated callbacks do not stack; permanent weather and Tailwind are not extended.",
		shortDesc:
			'Forecast form changes only; first own weather change per entry gives +1 Sp. Def; manual weather lasts +1 turn.',
	},
	deepchill: {
		name: 'Deep Chill',
		desc: 'Full local Oblivious. Once per entry, its first damaging Ice attack against a foe applies Torment after HP damage. A hit absorbed by Substitute spends the use without affecting its holder; misses, protection and immunity do not spend it.',
		shortDesc: 'Oblivious; first damaging Ice attack each entry applies Torment after damage.',
	},
	crosswire: {
		name: 'Crosswire',
		desc: 'Full local Iron Fist gives punches 1.4x power. A damaging punch against a foe stores one charge. Its next special Electric attack ignores positive Sp. Def stages when Sp. Def is used for damage. Successful HP or Substitute damage consumes the charge; misses, protection and immunity preserve it. A physical Electric punch cannot consume its newly gained charge. No extra damage multiplier; switching clears the charge.',
		shortDesc:
			'Iron Fist; a damaging punch charges the next special Electric attack to ignore positive Sp. Def.',
	},
	crushingvenom: {
		name: 'Crushing Venom',
		desc: 'Full Strong Jaw gives biting moves 1.5x power. Once per entry, its first damaging bite against a foe applies two-turn Heal Block after HP damage. A hit absorbed by Substitute spends the use without affecting its holder; misses, protection and immunity do not spend it.',
		shortDesc: 'Strong Jaw; first damaging bite each entry applies two-turn Heal Block after damage.',
	},
	icebreaker: {
		name: 'Icebreaker',
		desc: 'Full Hyper Cutter prevents other Pokemon from lowering its Attack. Ice Hammer removes opposing Reflect before damage, including through Substitute, but not on protection, a miss or immunity. Its Speed drop is unchanged.',
		shortDesc: 'Hyper Cutter; Ice Hammer breaks Reflect before damage and keeps its Speed drop.',
	},
	stagesweep: {
		name: 'Stage Sweep',
		desc: 'Full Screen Cleaner removes screens from both sides on entry. When its Rapid Spin successfully removes at least one hazard, clears only its negative Defense and Sp. Def stages; positive stages remain.',
		shortDesc:
			'Screen Cleaner; removing hazards with Rapid Spin clears its negative Defense and Sp. Def.',
	},
	scaleshelter: {
		name: 'Scale Shelter',
		desc: 'Full local Shield Dust + Overcoat: blocks opposing secondary effects, powder moves and sandstorm/hail damage.',
		shortDesc: 'Shield Dust + Overcoat.',
	},
	carrionwatch: {
		name: 'Carrion Watch',
		desc: 'Full local Frisk + Unnerve. Entry reveals opposing active Illusions and held items, with each item holder independently having a 30% chance of five-turn Embargo. Foes cannot eat Berries or use field seeds while Unnerve is active; has its Cold Eclipse entry Speed drops.',
		shortDesc: 'Frisk + Unnerve, including their local entry and field effects.',
	},
	guidinggallop: {
		name: 'Guiding Gallop',
		desc: "Full local Pastel Veil, including poison prevention/cures for itself and allies, opposing Poison-move Attack/Sp. Atk drops and field effects. A successful status move directly targeting another ally also clears that ally's negative Speed stages, preserving positive Speed. Self-targeting and side-wide or field moves do not trigger it.",
		shortDesc:
			"Pastel Veil; successful status moves directly targeting an ally clear that ally's negative Speed.",
	},
	baitedbloom: {
		name: 'Baited Bloom',
		desc: 'Full Gluttony + Sticky Hold: qualifying low-HP Berries activate at half HP; other Pokemon cannot remove its item while it survives, retaining the Sticky Barb exception.',
		shortDesc: 'Gluttony + Sticky Hold.',
	},
	surefoot: {
		name: 'Surefoot',
		desc: 'Ground-type moves have 1.3x power while its Defense stage is positive. The bonus ends when Defense returns to zero or below.',
		shortDesc: 'Ground moves have 1.3x power while Defense is raised.',
	},
	scentscout: {
		name: 'Scent Scout',
		desc: "Full local Frisk on entry reveals opposing active Illusions and held items; each item holder independently has a 30% chance of five-turn Embargo. Once per holder entry, the first opponent switching in while this Pokemon is already active also has its held item revealed. This extra observation only reveals the item and never repeats Frisk's other effects; an empty item slot still spends it.",
		shortDesc:
			"Frisk; once per entry, reveals the first incoming opponent's item while already active.",
	},
	battlegrip: {
		name: 'Battle Grip',
		desc: 'Full Moxie grants +1 Attack for each Pokemon knocked out by its move. Knocking out an opponent with a move also clears its confusion and negative accuracy stages, preserving positive accuracy.',
		shortDesc: 'Moxie; move KOs against opponents also clear its confusion and negative accuracy.',
	},
	evergreen: {
		name: 'Evergreen',
		desc: 'Full Overcoat + Ripen: immune to powder moves and sandstorm/hail damage; applicable Berry effects are doubled, including local Ripen behavior. No additional effect.',
		shortDesc: 'Overcoat + Ripen.',
	},
	wreckingcrew: {
		name: 'Wrecking Crew',
		desc: 'Full local Iron Fist gives punching moves 1.4x power. Damaging punches remove opposing Reflect, Light Screen, Aurora Veil, Arenite Wall and Atlantis Wall before damage, under normal screen-breaking rules. Does not bypass protection, immunity or Substitute and grants no extra attacks.',
		shortDesc: 'Iron Fist; damaging punches break opposing screens and custom walls before damage.',
	},
	voidreprisal: {
		name: 'Void Reprisal',
		desc: 'Full Guts: Attack is 1.5x while statused and burn does not weaken physical attacks. Surviving an opposing damaging hit stores one charge. Its next damaging punching move ignores positive stages of the defense used for that hit, retaining its normal category and defensive-stat choice. Successful punch damage spends the charge; failed or blocked hits preserve it. Switching clears it. No extra power, healing or Defense boost.',
		shortDesc:
			'Guts; surviving a foe hit primes the next damaging punch to ignore positive defensive stages.',
	},
	constrictingheat: {
		name: 'Constricting Heat',
		desc: "Full White Smoke prevents other Pokemon from lowering its stats and grants +1 Attack and Sp. Atk on Volcanic or Dragon's Den entry. Fire Lash damage partially traps a surviving foe as Fire Spin for this turn end and the next. Only one ability trap per holder; a new trapped foe releases the previous one. No stacking with partial traps. Traps end when the holder leaves, loses the ability or Dynamaxes/Gigantamaxes. Normal escape, protection and residual-damage rules apply.",
		shortDesc:
			'White Smoke; damaging Fire Lash binds one foe for two turns. Switching or Dynamax/Gigantamax ends it.',
	},
	ringcraft: {
		name: 'Ringcraft',
		desc: 'Full local Limber prevents and cures paralysis and blocks opposing and field Speed reductions. The first damaging Flying Press hit against a foe each entry attempts two-turn Taunt after damage, under normal Taunt protection. Misses, Protect and Substitute preserve the charge; Taunt is not shortened.',
		shortDesc: 'Limber; first Flying Press damage each entry attempts two-turn Taunt after the hit.',
	},
	rousingfeast: {
		name: 'Rousing Feast',
		desc: 'Full Gluttony. Consuming a Berry clears its negative Attack and Speed stages, preserving positive stages and all other stats.',
		shortDesc: 'Gluttony; eating a Berry clears its negative Attack and Speed stages.',
	},
	gentlegiant: {
		name: 'Gentle Giant',
		desc: 'Full Cloud Nine suppresses weather effects and has its Rainbow Field random stat boost. Once per entry, gains one Sp. Atk stage when an adjacent ally survives an opposing attack that takes it from above half HP to half HP or less. No trigger from self-damage, allied attacks, indirect damage, or a KO. Normal boost rules apply.',
		shortDesc:
			'Cloud Nine; once per entry, +1 Sp. Atk when an adjacent ally survives a foe hit crossing half HP.',
	},
	sentinelfist: {
		name: 'Sentinel Fist',
		desc: 'Full local Iron Fist gives punching moves 1.4x power. Once per entry, when its Wide Guard actually blocks an opposing damaging attack, restores 1/8 maximum HP under normal healing restrictions. No reward for using Wide Guard without blocking an attack.',
		shortDesc: 'Iron Fist; its first Wide Guard block each entry heals 1/8 maximum HP.',
	},
	pursuitwake: {
		name: 'Pursuit Wake',
		desc: 'Full Infiltrator. Aqua Jet that deals damage clears its negative Speed stages, preserving positive Speed. Misses, protection and damage immunity give no cleanse.',
		shortDesc: 'Infiltrator; damaging Aqua Jet clears its negative Speed stages.',
	},
	invisiblewall: {
		name: 'Invisible Wall',
		desc: 'Full Soundproof. Once per entry, when its Wide Guard actually blocks an opposing damaging attack, sets five-turn Safeguard on its own side. Using Wide Guard without blocking an attack gives no reward.',
		shortDesc: 'Soundproof; its first Wide Guard block each entry sets five-turn Safeguard.',
	},
	stokebelly: {
		name: 'Stoke Belly',
		desc: 'Full Gluttony. Consuming a Berry clears its negative Attack stages, preserving positive Attack and other stages.',
		shortDesc: 'Gluttony; eating a Berry clears its negative Attack stages.',
	},
	frillflash: {
		name: 'Frill Flash',
		desc: 'Full Dazzling. When its Electrify actually converts an opposing move from another type to Electric, attempts to Disable that converted move after it finishes, through the end of the following turn. Normal Disable eligibility and protection apply. No bonus for failed Electrify, inability to act, an already-Electric move, or an allied move.',
		shortDesc:
			'Dazzling; its Electrify conversion Disables the opposing move after execution through next turn.',
	},
	solarstride: {
		name: 'Solar Stride',
		desc: 'Full Chlorophyll, including the Flower Garden Speed boost at stages 4-5. While sunlight is effective, damaging Electric attacks remove opposing Reflect, Light Screen and Aurora Veil before damage using normal screen-breaking rules. Does not bypass Protect or immunities, and grants no extra damage multiplier.',
		shortDesc:
			'Chlorophyll; in effective sun, Electric attacks break opposing screens before damage.',
	},
	hydroelectric: {
		name: 'Hydroelectric',
		desc: 'Full local Dry Skin, including Water absorption, Fire vulnerability, weather healing/damage and field effects. Dealing damage with a Water move additionally heals 1/8 maximum HP once per turn, without stacking across hits or targets. Normal healing restrictions apply.',
		shortDesc: 'Dry Skin; damaging Water moves also heal 1/8 HP once per turn.',
	},
	pridecall: {
		name: 'Pridecall',
		desc: "Full local Competitive + Unnerve. Opposing stat drops grant +2 Sp. Atk outside Chess Board; on Chess Board, has Competitive's missing-HP power boost instead. Foes cannot eat Berries or use field seeds while Unnerve is active; has its Cold Eclipse entry Speed drops.",
		shortDesc: 'Competitive + Unnerve, including their local field effects.',
	},
	closedcircuit: {
		name: 'Closed Circuit',
		desc: 'Full Clear Body prevents other Pokemon from lowering its stat stages. If both Gear Grind hits damage the target, heals 1/16 maximum HP after the move, once per use. No healing if either hit misses, is blocked, hits only Substitute, or the first hit ends the attack. Normal healing restrictions apply.',
		shortDesc: 'Clear Body; heals 1/16 HP after Gear Grind if both hits damage the target.',
	},
	dreamrefuge: {
		name: 'Dream Refuge',
		desc: "Full Telepathy: immune to allied damaging moves and doubles Speed on Psychic Terrain or its aura. Once per entry, its first successful Moonlight also cures one active ally's major status, choosing the affected ally with the lowest HP percentage. Ordinary Moonlight healing and failure rules apply.",
		shortDesc:
			'Telepathy; first successful Moonlight each entry cures the statused active ally with lowest HP percentage.',
	},
	silentreprisal: {
		name: 'Silent Reprisal',
		desc: "Full Soundproof + full local Anticipation. Immune to other Pokemon's sound moves. On entry, exposes opposing Illusion and checks for super-effective attacks or OHKO moves; if none trigger its warning, gains two Sp. Atk stages on Psychic Terrain, matching local Anticipation.",
		shortDesc:
			'Soundproof + local Anticipation, including Illusion detection and its conditional Psychic Terrain boost.',
	},
	sunreserve: {
		name: 'Sun Reserve',
		desc: "Full local Flash Fire, including its Fire power boost and field effects. Absorbing a Fire attack additionally heals 1/8 maximum HP at most once per turn, subject to healing restrictions. Cold Eclipse has Flash Fire's entry Defense/Sp. Def boosts and disables Fire absorption, so no absorption heal occurs there. Field-granted Flash Fire boosts do not trigger healing.",
		shortDesc: 'Flash Fire; absorbing a Fire attack also heals 1/8 HP once per turn.',
	},
	cradleward: {
		name: 'Cradle Ward',
		desc: 'Full Sweet Veil prevents sleep and Yawn for itself and allies, including Rest, without curing sleep. Successfully setting Trick Room also sets normal five-turn Safeguard on its own side. Turning Trick Room off does not count.',
		shortDesc: 'Sweet Veil; setting Trick Room also sets five-turn Safeguard on its side.',
	},
	patientmarksman: {
		name: 'Patient Marksman',
		desc: 'Full local Sniper: gains one accuracy stage on entry and has its critical-damage modifier. Successfully using Focus Energy also clears its confusion and negative accuracy stages, preserving positive accuracy and other stages. Failed Focus Energy grants no cleanse.',
		shortDesc: 'Sniper; successful Focus Energy clears its confusion and negative accuracy.',
	},
	siegemagnet: {
		name: 'Siege Magnet',
		desc: 'Full Magnet Pull. Once per entry, the first Electric attack to damage a foe also attempts Heal Block on that foe for this turn and the following turn. Normal volatile-status protection applies; Heal Block is not shortened. Misses, protection and Substitute-only hits preserve the charge.',
		shortDesc: 'Magnet Pull; first Electric attack damage each entry applies two-turn Heal Block.',
	},
	deepresonance: {
		name: 'Deep Resonance',
		desc: "Full Soundproof. Psychic Noise that damages a surviving foe also lowers that foe's Attack by one stage, once per target per move. Normal stat-drop protection applies; Psychic Noise has its effects.",
		shortDesc:
			"Soundproof; Psychic Noise damage lowers surviving foes' Attack once per target per move.",
	},
	demolitiontrunk: {
		name: 'Demolition Trunk',
		desc: "Full Sheer Force. Once per entry, the first Heavy Slam or Heat Crash to damage a foe removes Reflect, Light Screen and Aurora Veil from that foe's side after damage. Both moves share one charge; misses, protection and hits only on Substitute do not spend it.",
		shortDesc:
			"Sheer Force; first Heavy Slam or Heat Crash damage each entry clears the foe side's screens after damage.",
	},
	causticchamber: {
		name: 'Caustic Chamber',
		desc: 'Own Tempo prevents and cures confusion and blocks Intimidate Attack drops. Shell Side Arm ignores positive Defense or Sp. Def stages for damage, and keeps its normal category selection. Damaging a foe with Shell Side Arm primes its opposite category for 1.2× power on the next matching hit this entry.',
		shortDesc:
			'Own Tempo. Shell Side Arm bypasses defensive boosts. Alternating categories gives 1.2× power.',
	},
	dreadwings: {
		name: 'Dread Wings',
		desc: 'Levitate + full local Unnerve: airborne with normal Ground and grounded-hazard immunity; foes cannot eat Berries or use field seeds while Unnerve is active. On Cold Eclipse entry, lowers opposing Speed one stage unless protected by Substitute. A Dark Pulse that damages a surviving foe also applies Torment under normal volatile-status rules, preventing consecutive use of the same move. Existing Torment does not stack.',
		shortDesc: 'Levitate + Unnerve; Dark Pulse damage also applies Torment to surviving foes.',
	},
	creepingbloom: {
		name: 'Creeping Bloom',
		desc: 'Infiltrator: moves bypass Substitute, Reflect, Light Screen, Aurora Veil, Safeguard and Mist. Once per entry, the first Poison attack to damage a foe also attempts regular poison on each opposing target damaged by that same move, once per target. Damage spends the charge even if poison is blocked or the foe already has status; misses, protection and damage immunity do not. Bonus ability poison respects normal poison immunities, Safeguard and status protection. Allies are never poisoned by this bonus, and normal move secondaries are unchanged.',
		shortDesc:
			'Infiltrator; first Poison attack to damage a foe each entry also attempts poison on all foes it damages.',
	},
	voidwrath: {
		name: 'Void Wrath',
		desc: "Full local Mold Breaker: moves ignore bypassable opposing abilities. Once per entry, the first Sand Tomb that successfully applies its binding effect adds one Spikes layer to the target's side, up to the normal three-layer cap. Misses, protection, immunity and Substitute preventing binding give no layer. Spikes causes no immediate damage to the trapped target.",
		shortDesc:
			"Mold Breaker; first successful Sand Tomb bind each entry adds one Spikes layer to the foe's side.",
	},
	voidguile: {
		name: 'Void Guile',
		desc: 'Full local Magician: while itemless, steals a removable item after eligible damaging moves. Fairy Tale, Bewitched Woods, Haunted, Misty and New World entry grant +1 Sp. Atk; Psychic Terrain limits incoming numeric-accuracy status moves to 50 accuracy. A successful Mystical Fire also applies Embargo for the rest of this turn and the following turn, respecting normal volatile-status rules and Embargo duration.',
		shortDesc: 'Magician; successful Mystical Fire also applies two-turn Embargo.',
	},
	voiddrift: {
		name: 'Void Drift',
		desc: 'Levitate + Overcoat: airborne, immune to powder moves and sandstorm/hail damage under normal rules. Recovers 1/16 maximum HP at turn end during sandstorm. Has no evasion effect.',
		shortDesc: 'Levitate + Overcoat; heals 1/16 maximum HP each turn during sandstorm.',
	},
	voidpromise: {
		name: 'Void Promise',
		desc: November16BalanceDescriptions.voidpromise.desc,
		shortDesc: November16BalanceDescriptions.voidpromise.shortDesc,
	},
	shadowscreen: {
		name: 'Shadow Screen',
		desc: 'Infiltrator: moves bypass Substitute, Reflect, Light Screen, Aurora Veil, Safeguard and Mist. Mat Block can be used after the first turn, but shares the normal Protect-style consecutive-use failure counter. Grants no additional priority; Mat Block keeps its current local move priority.',
		shortDesc:
			'Infiltrator; Mat Block works after turn one but uses the normal consecutive-protection failure counter.',
	},
	oceanlullaby: {
		name: 'Ocean Lullaby',
		desc: 'Shell Armor. Once per turn, a successful damaging sound hit heals the holder and active allies by 1/16 max HP, clears confusion, and removes negative accuracy stages. Does not affect benched Pokemon, other stat stages, positive accuracy, or Sing accuracy.',
		shortDesc:
			'Shell Armor; sound hits heal active allies 1/16 and clear confusion/accuracy drops once/turn.',
	},
	slumberinggiant: {
		name: 'Slumbering Giant',
		desc: "Comatose + Thick Fat: always considered asleep for relevant moves and fields while able to act normally; cannot receive major status or Yawn. Fire and Ice attacks use half offensive power against it, and hail cannot damage it. Has Comatose's suppression and ability-replacement restrictions.",
		shortDesc:
			'Comatose + Thick Fat: always treated as asleep; immune to status; halves Fire/Ice attack power.',
	},
	hauntingpresence: {
		name: 'Haunting Presence',
		desc: 'Levitate: airborne with normal Ground and grounded-hazard immunity. Hex doubles its power against major status or Comatose, or if the target has Taunt, Encore, Disable or Heal Block. These conditions grant only one doubling.',
		shortDesc:
			'Levitate; Hex also doubles against Taunt, Encore, Disable or Heal Block, without stacking.',
	},
	hydraulicarmor: {
		name: 'Hydraulic Armor',
		desc: 'Stamina grants +1 Defense and heals 1/16 max HP on the first damaging enemy hit each turn. Water Pulse and Hydro Pump use Defense if its boosted value exceeds Sp. Atk, following local higher-stat move rules; ties keep Sp. Atk. They remain Special, use normal Special attack modifiers, and target Sp. Def.',
		shortDesc:
			'Stamina; Water Pulse and Hydro Pump use the higher boosted Defense or Sp. Atk, remaining Special.',
	},
	infernaldominion: {
		name: 'Infernal Dominion',
		desc: November16BalanceDescriptions.infernaldominion.desc,
		shortDesc: November16BalanceDescriptions.infernaldominion.shortDesc,
	},
	eldritchremedy: {
		name: 'Eldritch Remedy',
		desc: 'Own Tempo + Curious Medicine: prevents confusion and Intimidate Attack drops. On entry, clears negative stages and confusion from self and active allies, keeping positive stages; each Pokemon cleansed heals 1/8 maximum HP. Once per turn, a damaging Eerie Spell cures one major status: the holder first, otherwise the statused active ally with lowest HP percentage. Does not affect the bench.',
		shortDesc:
			'Own Tempo + Curious Medicine; Eerie Spell cures one major status on self or an active ally once/turn.',
	},
	chargedtail: {
		name: 'Charged Tail',
		desc: 'Static: contact attackers have a 30% chance to be paralyzed, or 60% on Electric Terrain or Short-Circuit. Successfully paralyzing a Pokemon with its own Nuzzle grants normal Charge after Nuzzle finishes, doubling its next Electric attack. Charge does not stack; failed paralysis grants nothing.',
		shortDesc: 'Static; successful Nuzzle paralysis grants Charge for the next Electric attack.',
	},
	voidsanctum: {
		name: 'Void Sanctum',
		desc: "Snow Warning: summons hail on entry; on Cold Eclipse, damaging hits Disable the attacker's move under the usual local restrictions. While Aurora Veil is active on its side, opposing Pokemon cannot lower the holder's or its active allies' stats. Self-inflicted drops remain. This protection ends with Aurora Veil or ability suppression and adds no damage reduction.",
		shortDesc:
			'Snow Warning; while its side has Aurora Veil, blocks opposing stat drops for itself and allies.',
	},
	knightsreprisal: {
		name: "Knight's Reprisal",
		desc: 'Bulletproof: immune to bullet and pulse moves; takes 20% less attack damage. Successfully blocking an opposing damaging move with Spiky Shield stores one nonstacking charge: the next damaging move gains +1 priority. Using that move or switching consumes the charge. Normal priority blockers apply.',
		shortDesc:
			'Bulletproof; blocking an attack with Spiky Shield grants the next damaging move +1 priority.',
	},
	liquidarsenal: {
		name: 'Liquid Arsenal',
		desc: "Technician: moves with effective power 60 or less gain 1.5x power (80 or less on Factory). Water attacks use the lower of the target's current, fully modified Defense and Sp. Def while keeping their category and normal attacking stat. Ties keep the normal defense. Explicit defensive-stat overrides and fixed-damage rules retain precedence.",
		shortDesc:
			"Technician; Water attacks use the target's lower Defense or Sp. Def without changing category.",
	},
	royalescort: {
		name: 'Royal Escort',
		desc: "Pressure + Sweet Veil: opposing moves targeting it cost 1 extra PP (2 in Midnight Zone); prevents sleep and Yawn for its side. Entry lowers opposing Defense and Sp. Def by 1 (2 on Cold Eclipse); Underwater becomes Midnight Zone. Once per entry, the first qualifying Order grants one reward: Attack Order damaging a foe lowers that foe's Attack by 1; successful Defend Order shields active allies against their next damaging hit by 25%, until the end of the following turn; Heal Order actually healing the holder heals active allies by 1/8 maximum HP. All three share one budget; failures do not spend it. The holder receives no extra ally shield or heal. Shields do not stack.",
		shortDesc:
			'Pressure + Sweet Veil; once/entry, one successful Order weakens a foe, shields allies or heals allies.',
	},
	guidinglight: {
		name: 'Guiding Light',
		desc: 'Dazzling + Illuminate: blocks opposing priority moves aimed at its side; reveals Illusions, ignores evasion and prevents opposing accuracy drops. Mirror Arena entry lowers opposing accuracy; Starlight Arena entry grants +2 Sp. Atk and spotlights a partner. Successfully using Spotlight on an ally makes that ally take 20% less attack damage for the rest of the turn. Does not stack or change Spotlight redirection rules.',
		shortDesc:
			'Dazzling + Illuminate; successful Spotlight on an ally reduces its attack damage taken 20% this turn.',
	},
	soulanchor: {
		name: 'Soul Anchor',
		desc: 'Steelworker: Steel attacks gain STAB and 1.5x Attack or Sp. Atk (2x on Factory); on Short-Circuit they also become Electric-type. A foe successfully trapped by its Anchor Shot loses 1/16 maximum HP each turn end; the holder heals by actual damage dealt. Only one tether per holder; a new tether replaces the old, and either Pokemon leaving ends it. Trap immunity, escape, indirect-damage immunity, suppression and healing restrictions apply.',
		shortDesc: 'Steelworker; its Anchor Shot tethers one trapped foe, draining 1/16 HP each turn.',
	},
	fruitfulbough: {
		name: 'Fruitful Bough',
		desc: "Harvest: at each turn end, has a 50% chance to restore its last consumed Berry or eligible field seed if it has no item; always restores in sun, Grassy Terrain or Flower Garden stages 2-5. Consuming its own Berry heals each active ally by 1/8 of that ally's maximum HP once per turn. The holder receives only the Berry's normal benefit. Removed, stolen or restored items and consumed seeds do not trigger ally healing.",
		shortDesc:
			'Harvest; consuming its own Berry heals active allies 1/8 HP once/turn, excluding itself.',
	},
	nightwatch: {
		name: 'Night Watch',
		desc: 'Keen Eye + Insomnia: reveals opposing Illusions; ignores evasion and prevents opposing accuracy drops. Mirror Arena entry grants +1 accuracy and Laser Focus. Prevents sleep and Yawn; Dark and Ghost attacks have 1.3x power. Once per entry, after observing the same foe execute the same directly selected status move on consecutive turns, attempts normal Disable after its second use. Observations reset when either Pokemon leaves; called, reflected and allied moves do not count.',
		shortDesc:
			'Keen Eye + Insomnia; once/entry, Disables a foe repeating its status move on consecutive turns.',
	},
	conquerorswill: {
		name: "Conqueror's Will",
		desc: "Unnerve prevents opposing Pokémon from eating Berries or using field Seeds. On Cold Eclipse entry, lowers each foe's Speed one stage unless behind Substitute. Kowtow Cleave removes opposing Reflect, Light Screen and Aurora Veil before damage, even through Substitute. The first screen removal each entry restores 1/8 max HP.",
		shortDesc:
			'Unnerve. Kowtow Cleave breaks screens and heals 1/8 HP once per entry.',
	},
	moonlithide: {
		name: 'Moonlit Hide',
		desc: November16BalanceDescriptions.moonlithide.desc,
		shortDesc: November16BalanceDescriptions.moonlithide.shortDesc,
	},
	adaptivecycle: {
		name: 'Adaptive Cycle',
		shortDesc: 'Takes 25% less from its last two types hit. Survive 3 attacks from a foe to adapt to it.',
		desc: 'Remembers the last two distinct attack types survived and takes 25% less damage from them. After surviving three attacks from the same foe, changes type to resist its next attacks when possible. Counts each move once. Memory survives switching. Z-Moves cannot teach or trigger a type change.',
	},
	reservoir: {
		name: 'Reservoir',
		desc: "Has Water Absorb, Gluttony, and Damp's full effects. Water-type moves from other Pokemon heal 1/4 maximum HP instead of hitting; qualifying water fields heal 1/16 each turn. Berries normally eaten at 1/4 HP activate at 1/2 HP. Prevents Explosion, Self-Destruct, Mind Blown, Misty Explosion, and Aftermath damage. Halves the attacking stat used by incoming Fire-type moves, and prevents Damp's ignition moves on Corrosive Mist Field.",
		shortDesc: 'Water Absorb + Gluttony + Damp.',
	},
	lancepoint: {
		name: 'Lance Point',
		desc: "Has Keen Eye's full effect: opponents cannot lower its accuracy and its moves ignore the target's evasion boosts. On Mirror Arena, gains one accuracy stage and Laser Focus on entry. Drill moves gain one critical-hit stage and do not make contact. Critical-hit prevention still applies.",
		shortDesc: 'Keen Eye; drill moves gain +1 critical-hit stage and do not make contact.',
	},
	anchoredbattery: {
		name: 'Anchored Battery',
		desc: "Has Mega Launcher's full effect: pulse and bullet moves have 1.5x power. Has Suction Cups' full effect: this Pokemon cannot be forced to switch out. It can still switch voluntarily.",
		shortDesc:
			'Mega Launcher + Suction Cups; pulse/bullet moves gain 1.5x power; blocks forced switching.',
	},
	knuckletide: {
		name: 'Knuckle Tide',
		desc: "Has Iron Fist's full effect: punching moves have 1.4x power. After a punch damages a foe, the next physical or special Water-type attack to damage a foe ignores positive Defense or Sp. Def stat stages, respectively. A miss or Water-type status move does not spend the charge.",
		shortDesc:
			'Iron Fist; a landed punch primes the next landed Water attack to ignore positive defensive boosts.',
	},
	crosscurrent: {
		name: 'Crosscurrent',
		desc: "Has Swift Swim's full effect, doubling Speed in rain and qualifying water fields. After this Pokemon damages a foe, its next damaging move has 1.3x power if it uses the opposite category, Physical or Special. Misses and status moves do not change the last landed category. This bonus does not stack with itself.",
		shortDesc: 'Swift Swim; alternating landed Physical and Special attacks gain 1.3x power.',
	},
	pearlcurrent: {
		name: 'Pearl Current',
		desc: "Has Water Absorb's full effect, including its water-field healing. The first Water-type move absorbed each switch-in also heals its lowest-HP active ally by 1/8 of that ally's maximum HP.",
		shortDesc: 'Water Absorb; first absorbed Water move each switch-in heals an ally by 1/8.',
	},
	slipstream: {
		name: 'Slipstream',
		desc: "Has Levitate's full effect. Once per switch-in, its first Flying-type attack to damage a foe sets Tailwind on its side for 3 turns. If Tailwind is already active, its duration is refreshed to 3 turns.",
		shortDesc: 'Levitate; first landed Flying attack each switch-in sets 3-turn Tailwind.',
	},
	mimecraft: {
		name: 'Mimecraft',
		desc: "Reflect and Light Screen gain +1 priority. Once per switch-in, the first one this Pokemon successfully sets heals its lowest-HP active ally by 1/8 of that ally's maximum HP.",
		shortDesc:
			'+1 priority for Reflect and Light Screen; first successful screen heals an ally by 1/8.',
	},
	purifyingfrost: {
		name: 'Purifying Frost',
		desc: 'Immune to major status conditions and Yawn. Takes half damage from Fire attacks. Once per switch-in, its first successful Ice move grants 3 turns of Safeguard, preserving any longer Safeguard already active.',
		shortDesc:
			'Status immunity; half Fire damage; first successful Ice move grants 3-turn Safeguard.',
	},
	smolderingshroud: {
		name: 'Smoldering Shroud',
		desc: "Has White Smoke's full effect: prevents stat drops from other Pokemon, and raises Attack and Sp. Atk on entry on Volcanic Field or Dragon's Den. The first foe-caused stat drop it prevents each switch-in also raises its Sp. Atk by one stage.",
		shortDesc: 'White Smoke; first blocked foe stat drop each switch-in raises Sp. Atk by 1.',
	},
	springfur: {
		name: 'Spring Fur',
		desc: "Has Fur Coat's full effect, doubling Defense. Once per switch-in, surviving the first damaging physical move from a foe raises this Pokemon's Attack by one stage.",
		shortDesc: 'Fur Coat; first survived physical hit from a foe each switch-in raises Atk by 1.',
	},
	varietyrush: {
		name: 'Variety Rush',
		desc: 'The first damaging hit of each non-Normal move type it lands on a foe each switch-in has 1.4x power. A type is spent only after a hit connects. Pivot moves such as U-turn qualify.',
		shortDesc:
			'First connected hit of each non-Normal type each switch-in has 1.4x power; pivots qualify.',
	},
	apexflytrap: {
		name: 'Apex Flytrap',
		desc: 'The holder is airborne, as with Levitate. Once per switch-in, a foe that damages it with a contact move is trapped through the following turn while the holder remains active.',
		shortDesc:
			'Levitate; once per switch-in, traps a foe that hits it with contact through the next turn.',
	},
	forgegrit: {
		name: 'Forge Grit',
		desc: "Has Guts's full effect: status raises Attack by 50% and burn does not weaken physical attacks. Once per switch-in, the first damaging move it takes from a foe while statused raises its Defense by one stage.",
		shortDesc: 'Guts; first foe hit taken while statused each switch-in raises Defense by 1.',
	},
	masonsfist: {
		name: "Mason's Fist",
		desc: "Has Iron Fist's full effect. When a punching move damages a foe, it removes Reflect, Light Screen, Aurora Veil, Arenite Wall, and Atlantis Wall from that foe's side.",
		shortDesc: "Iron Fist; punches that damage a foe break that side's screens.",
	},
	marshconduit: {
		name: 'Marsh Conduit',
		desc: "Has Water Absorb's full effect, including healing from Water moves and qualifying water fields. The first Water move it absorbs each switch-in also lowers each active foe's Speed by one stage.",
		shortDesc: "Water Absorb; first absorbed Water move each switch-in lowers foes' Speed by 1.",
	},
	silkward: {
		name: 'Silk Ward',
		desc: 'Once per switch-in, the first super-effective damaging hit against this Pokemon deals half damage. It does not set weather.',
		shortDesc: 'First super-effective hit each switch-in deals half damage.',
	},
	swarmdrive: {
		name: 'Swarm Drive',
		desc: "Has Swarm's full effect. Once per switch-in, knocking out a foe with a Bug-type move that does not switch the user out raises this Pokemon's Speed by one stage. U-turn and other pivot moves cannot trigger the Speed boost.",
		shortDesc: 'Swarm; first non-pivot Bug-move KO each switch-in raises Speed by 1.',
	},
	mirechorus: {
		name: 'Mire Chorus',
		desc: "Has Liquid Voice and Poison Touch's effects. Each foe damaged by a noncontact sound move also has an independent 20% chance to be poisoned. Shield Dust and Covert Cloak block this added poison chance.",
		shortDesc: 'Liquid Voice + Poison Touch; noncontact sound hits have a 20% poison chance.',
	},
	boretunnel: {
		name: 'Bore Tunnel',
		desc: "Has Earth Eater's full effect. The first Ground-type move it absorbs each switch-in also removes Spikes, Toxic Spikes, Stealth Rock, Sticky Web, and G-Max Steelsurge from its own side.",
		shortDesc: 'Earth Eater; first Ground absorption each switch-in clears own-side hazards.',
	},
	shatterguard: {
		name: 'Shatterguard',
		shortDesc: "Sturdy + Crumbling Shell. Physical hits set Stealth Rock outside water fields.",
		desc: "Blocks OHKO moves and survives a lethal hit at full HP with 1 HP. Physical hits set Stealth Rock on the attacker's side unless a water field is active.",
	},
	swiftdrill: {
		name: 'Swift Drill',
		desc: 'Swift Swim + Power Drill + Rain Dish. Doubles Speed in rain, strengthens drill and horn moves, and heals during rain.',
		shortDesc: 'Swift Swim + Power Drill + Rain Dish.',
	},
	celestialheart: {
		name: 'Celestial Heart',
		desc: "Soul-Heart + Friend Guard + Serene Grace. Faints raise the holder's stats; allies take less damage; secondary effects are more likely. No Multiscale.",
		shortDesc: 'Soul-Heart + Friend Guard + Serene Grace.',
	},
	reapersgrip: {
		name: "Reaper's Grip",
		desc: 'Unaware + Dark Aura + Self Sufficient; creates Haunted Field. Iron Fist no longer strengthens punching moves.',
		shortDesc: 'Unaware + Dark Aura + Self Sufficient; creates Haunted Field.',
	},
	sacredpower: {
		name: 'Sacred Power',
		desc: 'Duskilate + Magic Guard.',
		shortDesc: 'Duskilate + Magic Guard.',
	},
	lifeguard: {
		name: 'Life Guard',
		desc: 'Friend Guard + Sworn Duty + full Propeller Tail. In Free-for-All only, successfully blocking an opposing damaging move with a protection move earns a guard that reduces the next opposing damaging hit by 25%, through the end of the following turn. It does not stack or refresh while active, is consumed by only one hit, and clears on switching. Merely using protection, blocking status moves or residual damage does not earn or consume it.',
		shortDesc:
			'Friend Guard + Sworn Duty + Propeller Tail; FFA successful protection earns one 25% guard.',
	},
	zen: {
		name: 'Zen',
		desc: "Blocks other Pokemon's sound moves. Water moves heal 1/4 max HP instead of hitting, including Water-type sound moves. Heals 1/16 max HP each turn on Underwater, when grounded on Water Surface, or when grounded and Poison-type on Murkwater Surface.",
		shortDesc: 'Soundproof + Water Absorb.',
	},
	stormsong: {
		name: 'Storm Song',
		desc: "Damp blocks explosions and halves incoming Fire attacking stats. Liquid Voice boosts sound moves by 20% and makes them Water (Ice on Icy Field). Icy Wind becomes Frost Squall, a 70 BP Ice wind that lowers both foes’ Speed.",
		shortDesc: "Damp + Liquid Voice. Icy Wind becomes Frost Squall.",
	},
	astralward: {
		name: 'Astral Ward',
		desc: 'Magic Bounce + Telepathy. Reflects eligible status moves and avoids allied damaging moves.',
		shortDesc: 'Magic Bounce + Telepathy.',
	},
	moonlightvigil: {
		name: 'Moonlight Vigil',
		desc: 'Inner Focus + Pressure + Illuminate. Prevents flinching, drains extra PP, and ignores opposing evasion.',
		shortDesc: 'Inner Focus + Pressure + Illuminate.',
	},
	mythicscale: {
		name: 'Mythic Scale',
		desc: "Defense is 1.5x while statused or on Misty, Rainbow, Fairy Tale, Dragon's Den and Starlight Arena. Airborne: immune to Ground attacks, Spikes, Toxic Spikes, Sticky Web and Arena Trap unless grounded. Thousand Arrows can still hit. Moves have 1.3x accuracy. Mirror Arena entry gives +1 accuracy and Laser Focus. Blocks secondary effects of other Pokemon's attacks that affect it; effects on the attacker still work. Called or reflected moves do not trigger this bonus. Once per entry, the first foe successfully statused by its directly selected powder move or directly executed G-Max Befuddle grants it +1 Defense and its active allies +1 Sp. Def. These moves share one activation; the holder does not gain Sp. Def.",
		shortDesc:
			'Marvel Scale + Levitate + Compound Eyes + Shield Dust; powder/Befuddle status: +1 Def, allies +1 SpD once/entry.',
	},
	ironvise: {
		name: 'Iron Vise',
		desc: "Tough Claws + Battle Armor + Light Metal + Intimidate. Strengthens contact moves, reduces incoming damage and prevents critical hits, lowers weight, and lowers foes' Attack on entry.",
		shortDesc: 'Tough Claws + Battle Armor + Light Metal + Intimidate.',
	},
	helios: {
		name: 'Helios',
		desc: "On switch-in, this Pokemon summons harsh sunlight. Its moves ignore opposing Abilities. Berserk raises Attack and Sp. Atk by 1 when an attack crosses half HP. On Dragon's Den, its higher Attack or Sp. Atk rises by 1 on entry and by 2 on crossing half HP. Swift Swim doubles its Speed in rain, Water Surface, Murkwater Surface, Underwater, or Midnight Zone.",
		shortDesc: 'Drought + Mold Breaker + Berserk + Swift Swim.',
	},
	glacialheart: {
		name: 'Glacial Heart',
		desc: 'Thermal Exchange + Ice Body + Stalwart. Fire hits raise Attack, burns are prevented, and certain hot fields raise Attack each turn. Snow, hail, and icy fields restore HP; contact attackers may freeze. Attacks track their targets through redirection. Stalwart also raises Special Attack on entry on New World, Starlight Arena, Fairy Tale, and Chessboard fields.',
		shortDesc: 'Thermal Exchange + Ice Body + Stalwart.',
	},
	moonveil: {
		name: 'Moon Veil',
		desc: November16BalanceDescriptions.moonveil.desc,
		shortDesc: November16BalanceDescriptions.moonveil.shortDesc,
	},
	verdantedge: {
		name: 'Verdant Edge',
		desc: 'Chlorophyll + Sharpness + Grass Pelt. Boosts Speed in sun, slicing damage, and Defense on grassy fields. Invigorate is removed.',
		shortDesc: 'Chlorophyll + Sharpness + Grass Pelt.',
	},
	permafrost: {
		name: 'Permafrost',
		desc: "Ice Body + Ice Scales + Refrigerate. Contact attackers may be frozen. Hail, snow, and icy fields restore HP; special attacks deal half damage. Eligible Normal moves become Ice and gain power. Has the component abilities' field effects.",
		shortDesc: 'Ice Body + Ice Scales + Refrigerate.',
	},
	gigavolt: {
		name: 'Gigavolt',
		desc: "Mold Breaker + Lightning Rod + Static. This Pokemon's moves ignore opposing Abilities. Electric attacks targeting it are redirected to it and raise its Attack and Special Attack instead of dealing damage. Contact attackers may be paralyzed.",
		shortDesc: 'Mold Breaker + Lightning Rod + Static.',
	},
	tidalwave: {
		name: 'Tidal Wave',
		desc: 'Water Absorb + Hydration + Rain Dish. Absorbs Water attacks, cures status in rain or water fields, and heals during rain. Does not heal on switching out.',
		shortDesc: 'Water Absorb + Hydration + Rain Dish.',
	},
	livewire: {
		name: 'Livewire',
		desc: 'Transistor + Volt Absorb + Quick Feet + Iron Barbs. Electric attacks heal this Pokemon instead of damaging it. Its Electric attacks are boosted, its Speed rises while statused or on Electric Terrain, and contact attackers lose HP.',
		shortDesc: 'Transistor + Volt Absorb + Quick Feet + Iron Barbs.',
	},
	kindledfury: {
		name: 'Kindled Fury',
		desc: 'Fluffy + Guts + Flash Fire. Fire attacks are absorbed, status strengthens physical attacks, and contact damage is reduced. Does not include Brute Force.',
		shortDesc: 'Fluffy + Guts + Flash Fire.',
	},
	completeparasitism: {
		name: 'Complete Parasitism',
		desc: 'Parasitism, Filter, and Self Repair. A lethal hit triggers a full-HP revival as Parasect-Parasite at the end of the turn, even if Parasitism was used before Mega Evolution.',
		shortDesc: 'Parasitism + Filter + Self Repair; Mega can revive as Parasite.',
	},
	absolutezero: {
		name: 'Absolute Zero',
		desc: November16BalanceDescriptions.absolutezero.desc,
		shortDesc: November16BalanceDescriptions.absolutezero.shortDesc,
	},
	inexorable: {
		name: 'Inexorable',
		desc: "This Pokemon's attacks have 1.3x power if its target has not moved yet or is switching out.",
		shortDesc: '1.3x power against targets that have not moved or are switching.',
	},
	wildspirit: {
		name: 'Wild Spirit',
		desc: "On switch-in, this Pokemon's accuracy rises by 1 stage. During its first turn out, its attacks are guaranteed to critical hit. It takes 10% less damage from attacks.",
		shortDesc: '+1 accuracy on entry; first-turn critical hits; takes 10% less attack damage.',
	},
	noability: {
		name: 'No Ability',
		shortDesc: 'Does nothing.',
	},
	selfsufficient: {
		name: 'Self Sufficient',
		desc: "Restores 1/16 of this Pokemon's maximum HP at the end of each turn and is immune to Sandstorm and Hail damage.",
		shortDesc: 'Heals 1/16 each turn; immune to Sandstorm and Hail.',
	},
	selfrepair: {
		name: 'Self Repair',
		desc: "This Pokemon has Self Sufficient and Natural Cure's effects.",
		shortDesc: 'Self Sufficient + Natural Cure.',
	},
	unstableevo: {
		name: 'Unstable Evo',
		desc: "Eevee-Starter's IVs carry through form changes. Before using a Let's Go move, it changes into the matching evolution and uses that form's stats, typing, and Speed. It keeps Unstable Evo, Filter, and Self Sufficient, and gains both of the evolution's listed Ability effects. Switching out restores Eevee-Starter. Its battle forms can use Eevium Z.",
		shortDesc:
			"Filter + Self Sufficient; Let's Go moves change form and grant two Ability effects.",
	},
	hisuianpath: {
		name: 'Hisuian Path',
		desc: "This Pokemon has Sap Sipper, Inner Focus, and Fluffy's effects.",
		shortDesc: 'Sap Sipper + Inner Focus + Fluffy.',
	},
	scarecrow: {
		name: 'Scarecrow',
		desc: "This Pokemon has Wind Rider and Steelworker's effects.",
		shortDesc: 'Wind Rider + Steelworker.',
	},
	bruteforce: {
		name: 'Brute Force',
		desc: "This Pokemon has Reckless and Rock Head's effects.",
		shortDesc: 'Reckless + Rock Head.',
	},
	precision: {
		name: 'Precision',
		desc: 'Super-effective moves used by this Pokemon cannot miss and have an increased critical-hit ratio.',
		shortDesc: 'Super-effective moves never miss; boosted critical-hit ratio.',
	},
	secondwind: {
		name: 'Second Wind',
		desc: 'The first otherwise lethal attack has a 50% chance to leave this Pokemon at 1 HP. This Ability rolls only once per battle, even if the roll fails or this Pokemon switches out.',
		shortDesc: '50% chance to survive the first lethal attack at 1 HP; one roll per battle.',
	},
	rapidresponse: {
		name: 'Rapid Response',
		desc: "On this Pokemon's first active turn, its Speed is 1.5x and its Sp. Atk is 1.2x.",
		shortDesc: 'First active turn: 1.5x Spe and 1.2x Sp. Atk.',
	},
	seafiend: {
		name: 'Sea Fiend',
		desc: "Physical HP hits set Toxic Spikes on the attacker's side, up to two layers; allied hits use the opposing side. Contact attackers lose 1/6 max HP. Water moves use double Attack or Sp. Atk; incoming Fire attacks use half the attacker's offensive stat. Prevents and cures burns, ignores hail and sandstorm damage, and gains Aqua Ring on entry.",
		shortDesc:
			'Physical hits set Toxic Spikes; contact damage; doubled Water attacking stats; Fire/burn/weather protection.',
	},
	hisuianoath: {
		name: 'Hisuian Oath',
		desc: "This Pokemon has Sworn Duty, Tough Claws, and Corrosion's effects.",
		shortDesc: 'Sworn Duty + Tough Claws + Corrosion.',
	},
	aevianoath: {
		name: 'Aevian Oath',
		desc: "This Pokemon has Sworn Duty, Dual Wield, and Battle Armor's effects.",
		shortDesc: 'Sworn Duty + Dual Wield + Battle Armor.',
	},
	hisuianvanguard: {
		name: 'Hisuian Vanguard',
		desc: "This Pokemon has Rapid Response and Inner Focus's effects.",
		shortDesc: 'Rapid Response + Inner Focus.',
	},
	unovavanguard: {
		name: 'Unova Vanguard',
		desc: "Speed is 1.5x on entry turn. The first attacking move each entry uses 1.2x Attack. Includes Inner Focus.",
		shortDesc: "Entry Speed x1.5. First attack uses 1.2x Attack. Inner Focus.",
	},
	unovawing: {
		name: 'Unova Wing',
		desc: 'Critical-hit and Competitive effects. Stat drops can raise Special Attack.',
		shortDesc: 'Critical-hit and Competitive effects.',
	},
	aevianwing: {
		name: 'Aevian Wing',
		desc: 'Rock Head + Defiant. Scrappy is removed, so Normal and Fighting moves no longer bypass Ghost immunity.',
		shortDesc: 'Rock Head + Defiant.',
	},
	ascendance: {
		name: 'Ascendance',
		desc: "All damaging moves get the same-type attack bonus once, including ??? moves, and bypass type immunities. On Holy Field, this Pokemon's Attack and Special Attack are raised by 1 on entry. Eevee-Starter transforms into Divineon on entry.",
		shortDesc:
			'All attacks get STAB and bypass type immunities. Holy entry gives +1 Attack and Sp. Atk.',
	},
	hisuianresolve: {
		name: 'Hisuian Resolve',
		desc: "This Pokemon has Brute Force and Magma Armor's effects.",
		shortDesc: 'Brute Force + Magma Armor.',
	},
	nobleconduit: {
		name: 'Noble Conduit',
		desc: 'Battery + Aftermath. Boosts special moves and punishes contact KOs.',
		shortDesc: 'Battery + Aftermath. Boosts special moves and punishes contact KOs.',
	},
	nobledance: {
		name: 'Noble Dance',
		desc: "This Pokemon has Dancer, Hospitality, and Own Tempo's effects.",
		shortDesc: 'Dancer + Hospitality + Own Tempo.',
	},
	noblearmor: {
		name: 'Noble Armor',
		desc: "This Pokemon has Prism Armor and Ice Body's effects.",
		shortDesc: 'Prism Armor + Ice Body.',
	},
	noblerider: {
		name: 'Noble Rider',
		desc: "This Pokemon has Swift Swim and Mold Breaker's effects.",
		shortDesc: 'Swift Swim + Mold Breaker.',
	},
	crueltag: {
		name: 'Cruel Tag',
		desc: 'Shadow Tag + Infiltrator + Bad Dreams. Traps adjacent foes, bypasses screens and Substitute, and damages sleeping foes each turn.',
		shortDesc: 'Shadow Tag + Infiltrator + Bad Dreams.',
	},
	cruelshell: {
		name: 'Cruel Shell',
		desc: "This Pokemon has Hyper Cutter, Shell Armor, and Anger Shell's effects.",
		shortDesc: 'Hyper Cutter + Shell Armor + Anger Shell.',
	},
	adaptability: {
		name: 'Adaptability',
		desc: "This Pokemon's moves that match one of its types have a same-type attack bonus (STAB) of 2 instead of 1.5.",
		shortDesc: "This Pokemon's same-type attack bonus (STAB) is 2 instead of 1.5.",
	},
	spiralevolution: {
		name: 'Spiral Evolution',
		desc: "Mold Breaker: moves ignore bypassable opposing abilities. Same-type attack bonus becomes 2x instead of 1.5x, or 2.25x instead of a 2x bonus. Airborne: immune to Ground attacks, Spikes, Toxic Spikes, Sticky Web and Arena Trap unless grounded. Thousand Arrows can still hit. Eligible slicing, pulse, bullet, horn, drill, and Arrow moves normally hit twice at 60% power, each with its own accuracy check. If an offensive ability power or damage multiplier applies, the first hit retains its full ability boosts and the second uses 15% of original move power without those offensive ability multipliers. Stat multipliers, items, STAB and ordinary weather or field modifiers remain separate. In Free-for-All, the second hit targets another random living foe when possible; Siege Launcher retains its full-power pair. Existing multi-hit moves do not gain an extra pair. Moves bypass Substitute, Reflect, Light Screen, Aurora Veil, Safeguard and Mist. Blocks secondary effects of other Pokemon's attacks that affect it; effects on the attacker still work. Damaging moves pierce protection at half power. Normal-priority moves act first in Trick Room without gaining priority. Ignores field Speed penalties and takes 20% less attack damage. Twineedle has double power.",
		shortDesc:
			'Mold Breaker; stronger STAB; airborne; Dual Wield; bypasses screens/Substitute; 20% less damage.',
	},
	alchemistsurge: { name: 'Alchemist Surge', ...FlygonMeowsticText.alchemistsurge },
	alchemistsight: { name: 'Alchemist Sight', ...FlygonMeowsticText.alchemistsight },
	voidomen: {
		name: 'Void Omen',
		desc: "This Pokemon has Friend Guard and Serene Grace's effects.",
		shortDesc: 'Friend Guard + Serene Grace.',
	},
	greatmarsh: {
		name: 'Great Marsh',
		shortDesc: 'Dry Skin + Toxic Chain.',
		desc: 'Absorbs Water attacks and heals in rain and on wet fields. Sun costs HP and Fire hits harder. Damaging hits have a 30% chance to badly poison, doubled on Corrosive Mist and Wasteland. Poison attacks gain 1.3x power on Wasteland.',
	},
	phalanxform: {
		name: 'Phalanx Form',
		desc: "This Pokemon has Hydra Bond, Friend Guard, and Battle Armor's effects, gains STAB on Steel moves, and cannot be trapped.",
		shortDesc: 'Hydra Bond + Friend Guard + Battle Armor; Steel STAB; untrappable.',
	},
	windchime: {
		name: 'Wind Chime',
		desc: 'Armorize and Levitate. Sound or Steel hits build Peal for a free Heal Bell.',
		shortDesc: 'Armorize + Levitate. Peal rings Heal Bell.',
	},
	hauntedchime: {
		name: 'Haunted Chime',
		desc: 'Cursed Body and Restorative Chime. Sound or Ghost hits build Requiem for Light Screen and Mist.',
		shortDesc: 'Cursed Body + Restorative Chime. Requiem protects the team.',
	},
	auramaster: {
		name: 'Aura Master',
		desc: "This Pokemon takes half damage from contact moves and has Dual Wield, Inner Focus, and Technician's effects.",
		shortDesc: '0.5x from contact; Dual Wield + Inner Focus + Technician.',
	},
	patternshift: {
		name: 'Pattern Shift',
		desc: "This Pokemon has Protean, Shed Skin, and Unaware's effects.",
		shortDesc: 'Protean + Shed Skin + Unaware.',
	},
	bonewarrior: {
		name: 'Bone Warrior',
		desc: "This Pokemon has Battle Armor and Self Sufficient's effects.",
		shortDesc: 'Battle Armor + Self Sufficient.',
	},
	dualwield: {
		name: 'Dual Wield',
		desc: 'Eligible slicing, pulse, bullet, horn, drill, and Arrow moves normally hit twice at 60% power, each with its own accuracy check. If an offensive ability power or damage multiplier applies, the first hit retains its full ability boosts and the second uses 15% of original move power without those offensive ability multipliers. Stat multipliers, items, STAB and ordinary weather or field modifiers remain separate. In Free-for-All, the second hit targets another random living foe when possible; Siege Launcher retains its full-power pair. Existing multi-hit moves do not gain an extra pair.',
		shortDesc:
			'Two 60% rolls; offensive ability boost: full first hit + 15% original-power follow-up.',
	},
	apexvenom: {
		name: 'Apex Venom',
		desc: "This Pokemon has Strong Jaw and Shed Skin's effects. Poison moves, including Poison Fang, are super effective against Poison- and Steel-type Pokemon. Poison Fang has 1.5x power. Biting moves bypass protection and have a 30% chance to badly poison the target.",
		shortDesc:
			'Strong Jaw + Shed Skin; Poison hits Poison/Steel; bites bypass protection and badly poison 30%.',
	},
	sirius: {
		name: 'Sirius',
		desc: "This Pokemon has Apex Venom and Whiplash's effects. Poison Fang becomes Dragon-type.",
		shortDesc: 'Apex Venom + Whiplash; Poison Fang becomes Dragon-type.',
	},
	apexpredator: {
		name: 'Apex Predator',
		desc: 'Relic Armor + Dragonize + Wind Rider. Eligible Normal moves become Dragon type. Precision effects are removed.',
		shortDesc: 'Relic Armor + Dragonize + Wind Rider.',
	},
	violentrush: {
		name: 'Violent Rush',
		desc: "On this Pokemon's first active turn, its Speed is 1.5x and its Attack is 1.2x.",
		shortDesc: 'First active turn: 1.5x Spe and 1.2x Atk.',
	},
	bullrush: {
		name: 'Bull Rush',
		desc: "Violent Rush + Intimidate. On entry, lowers adjacent foes' Attack. On its first active turn, Speed rises 50% and Attack 20%.",
		shortDesc: 'Violent Rush + Intimidate.',
	},
	unleashedego: {
		name: 'Unleashed Ego',
		desc: November16BalanceDescriptions.unleashedego.desc,
		shortDesc: November16BalanceDescriptions.unleashedego.shortDesc,
	},
	astralcore: { name: 'Astral Core', ...AbilityDescriptionOverrides.astralcore },
	joyride: {
		name: 'Joyride',
		desc: 'Aerilate + Violent Rush + Vital Spirit. On its first active turn, Speed rises 50% and Attack 20%; eligible Normal moves become Flying.',
		shortDesc: 'Aerilate + Violent Rush + Vital Spirit.',
	},
	hardyskin: {
		name: 'Hardy Skin',
		desc: 'Dry Skin + Vital Spirit + Moxie.',
		shortDesc: 'Dry Skin + Vital Spirit + Moxie.',
	},
	aerilate: {
		name: 'Aerilate',
		desc: "This Pokemon's Normal-type moves become Flying-type moves and have their power multiplied by 1.2. This effect comes after other effects that change a move's type, but before Ion Deluge and Electrify's effects.",
		shortDesc: "This Pokemon's Normal-type moves become Flying type and have 1.2x power.",
		gen6: {
			desc: "This Pokemon's Normal-type moves become Flying-type moves and have their power multiplied by 1.3. This effect comes after other effects that change a move's type, but before Ion Deluge and Electrify's effects.",
			shortDesc: "This Pokemon's Normal-type moves become Flying type and have 1.3x power.",
		},
	},
	aftermath: {
		name: 'Aftermath',
		desc: "If this Pokemon is knocked out with a contact move, that move's user loses 1/4 of its maximum HP, rounded down. This effect is prevented if the move's user has the Magic Guard Ability or if any active Pokemon has the Damp Ability.",
		shortDesc: "If this Pokemon is KOed with a contact move, that move's user loses 1/4 its max HP.",

		damage: '  [POKEMON] was hurt!',
	},
	airlock: {
		name: 'Air Lock',
		shortDesc: 'While this Pokemon is active, the effects of weather conditions are disabled.',

		start: ' The effects of the weather disappeared.',
	},
	analytic: {
		name: 'Analytic',
		desc: "The power of this Pokemon's move is multiplied by 1.3 if it is the last to move in a turn. Does not affect Doom Desire and Future Sight.",
		shortDesc: "This Pokemon's attacks have 1.3x power if it is the last to move in a turn.",
	},
	angerpoint: {
		name: 'Anger Point',
		desc: 'The first damaging hit this Pokemon takes raises its Attack by 1 stage. A critical hit raises its Attack by 12 stages.',
		shortDesc: 'First damaging hit: +1 Attack; critical hits: +12 Attack.',
		gen4: {
			desc: 'If this Pokemon, or its substitute, is struck by a critical hit, its Attack is raised by 12 stages.',
			shortDesc:
				'If this Pokemon or its substitute takes a critical hit, its Attack is raised 12 stages.',
		},

		boost: '  [POKEMON] maxed its Attack!',
	},
	angershell: {
		name: 'Anger Shell',
		desc: 'When this Pokemon has more than 1/2 its maximum HP and takes damage from an attack bringing it to 1/2 or less of its maximum HP, its Attack, Special Attack, and Speed are raised by 1 stage, and its Defense and Special Defense are lowered by 1 stage. This effect applies after all hits from a multi-hit move. This effect is prevented if the move had a secondary effect removed by the Sheer Force Ability.',
		shortDesc: "At 1/2 or less of this Pokemon's max HP: +1 Atk, Sp. Atk, Spe, and -1 Def, Sp. Def.",
	},
	anticipation: {
		name: 'Anticipation',
		desc: 'On entry, reveals opposing Illusions and one super-effective damaging move or OHKO threat. Until it switches out, takes 25% less damage from the revealed move used by opponents; OHKO moves are not reduced. This replaces weaker Forewarn damage protection rather than stacking with it. If no threat is found, Psychic Terrain grants +2 Sp. Atk.',
		shortDesc: 'Warns of danger; 25% less damage from the revealed move until switching.',
		gen5: {
			desc: 'On switch-in, this Pokemon is alerted if any opposing Pokemon has an attacking move with a type that is super effective against this Pokemon, or any OHKO move. This effect considers moves to be their original type.',
		},
		gen4: {
			desc: 'On switch-in, this Pokemon is alerted if any opposing Pokemon has an attacking move with a type that is super effective against this Pokemon, or any OHKO move if this Pokemon is not immune to the type and the Pokemon with the move is not a lower level than this Pokemon. This effect considers moves to be their original type. This effect is not activated by Counter, Dragon Rage, Metal Burst, Mirror Coat, Night Shade, Psywave, or Seismic Toss. This effect checks if this Pokemon is holding an Iron Ball, if it is under the effects of Foresight (Odor Sleuth), Gravity, Ingrain, Miracle Eye, or Roost, and whether each opposing Pokemon has the Normalize or Scrappy Abilities before determining if their attacks fit the conditions.',
		},

		activate: '  [POKEMON] shuddered!',
	},
	arenatrap: {
		name: 'Arena Trap',
		desc: 'Traps adjacent grounded foes; takes 20% less damage from trapped targets. Only the Arena Trap holder receives the damage reduction, and only when attacked by a foe it is trapping.',
		shortDesc: 'Traps adjacent grounded foes; takes 20% less damage from trapped targets.',
	},
	armortail: {
		name: 'Armor Tail',
		desc: 'Priority moves used by opposing Pokemon targeting this Pokemon or its allies are prevented from having an effect.',
		shortDesc: 'This Pokemon and its allies are protected from opposing priority moves.',

		block: '#damp',
	},
	aromaveil: {
		name: 'Aroma Veil',
		desc: 'This Pokemon and its allies cannot become affected by Attract, Disable, Encore, Heal Block, Taunt, or Torment.',
		shortDesc: 'Protects user/allies from Attract, Disable, Encore, Heal Block, Taunt, and Torment.',

		block: '  [POKEMON] is protected by an aromatic veil!',
	},
	asone: {
		name: 'As One',
		shortDesc: "See 'As One (Glastrier)' and 'As One (Spectrier)'.",

		start: '  [POKEMON] has two Abilities!',
	},
	asoneglastrier: {
		name: 'As One (Glastrier)',
		shortDesc: 'Combination of the Unnerve and Chilling Neigh Abilities.',
	},
	asonespectrier: {
		name: 'As One (Spectrier)',
		shortDesc: 'Combination of the Unnerve and Grim Neigh Abilities.',
	},
	aquashell: {
		name: 'Aqua Shell',
		desc: 'Full local Heatproof and Frisk. Incoming Fire attacks use half the attacker’s Attack or Special Attack; burn damage is halved. On activation, reveals opposing active Illusions and held items; each opposing item holder independently has a 30% chance of five-turn Embargo.',
		shortDesc: 'Heatproof + Frisk.',
	},
	aurabreak: {
		name: 'Aura Break',
		desc: 'While this Pokemon is active, the effects of the Dark Aura and Fairy Aura Abilities are reversed, multiplying the power of Dark- and Fairy-type moves, respectively, by 3/4 instead of 1.33.',
		shortDesc: 'While this Pokemon is active, the Dark Aura and Fairy Aura power modifier is 0.75x.',

		start: "  [POKEMON] reversed all other Pok\u00E9mon's auras!",
	},
	baddreams: {
		name: 'Bad Dreams',
		desc: 'Causes opposing Pokemon to lose 1/8 of their maximum HP, rounded down, at the end of each turn if they are asleep.',
		shortDesc: 'Causes sleeping foes to lose 1/8 of their max HP at the end of each turn.',
		gen6: {
			desc: 'Causes adjacent opposing Pokemon to lose 1/8 of their maximum HP, rounded down, at the end of each turn if they are asleep.',
			shortDesc:
				'Causes sleeping adjacent foes to lose 1/8 of their max HP at the end of each turn.',
		},
		gen4: {
			desc: 'Causes opposing Pokemon to lose 1/8 of their maximum HP, rounded down, at the end of each turn if they are asleep.',
			shortDesc: 'Causes sleeping foes to lose 1/8 of their max HP at the end of each turn.',
		},

		damage: '  [POKEMON] is tormented!',
	},
	ballfetch: {
		name: 'Ball Fetch',
		shortDesc: 'No competitive use.',
	},
	battery: {
		name: 'Battery',
		desc: "This Pokemon and its allies have 1.3x power on Special attacks. The user's Special attacks get an additional 1.5x multiplier in Electric Terrain.",
		shortDesc: 'Self/ally Special attacks 1.3x; user gets extra 1.5x in Electric Terrain.',
	},
	battlearmor: {
		name: 'Battle Armor',
		desc: 'This Pokemon cannot be struck by critical hits and takes 0.8x damage from attacks. In Fairy Tale, it gains 1 Defense on entry; opposing stat drops give it 2 Defense.',
		shortDesc: 'No critical hits; takes 0.8x damage; Fairy Tale +1 Def; stat drops give +2 Def.',
	},
	battlebond: {
		name: 'Battle Bond',
		desc: 'Eligible Arcanine, Garchomp and Greninja transform after a move KO while another foe remains. Heals 1/16 base max HP each turn and prevents sandstorm/hail damage. Attack power is 1.3x against Royal Decree, Empress or Neutralization and independently 1.3x on Cold Eclipse. Cannot be suppressed or swapped. No Filter damage reduction or lethal-hit survival.',
		shortDesc: 'A move KO triggers a Bond form; heals 1/16 HP each turn.',
	},
	shadowbond: {
		name: 'Shadow Bond',
		desc: "Battle Bond's shared effects plus Proficient and Infiltrator. Ash-Greninja's Water Shuriken hits three times at 30 base power per hit and always critically hits.",
		shortDesc:
			'Battle Bond + Proficient + Infiltrator; Water Shuriken is 3 hits at 30 power, always critical.',
	},
	apexbond: {
		name: 'Apex Bond',
		desc: "Battle Bond's shared effects plus Supreme Overlord and Rough Skin. Garchomp-Battle-Bond's Dual Chop never misses and always critically hits. Effective fallen count is capped at 5 after Free-for-All doubling, for a maximum 1.5x Supreme Overlord power multiplier.",
		shortDesc:
			'Dual Chop never misses and always critical. Supreme Overlord caps at 5 effective faints (1.5x power).',
	},
	sacredbond: {
		name: 'Sacred Bond',
		desc: "Battle Bond's shared effects plus Magma Armor, Intimidate, and Flash Fire. Arcanine-Battle-Bond's Extreme Speed always critically hits.",
		shortDesc:
			'Battle Bond + Magma Armor + Intimidate + Flash Fire; Extreme Speed always critically hits.',
	},
	beadsofruin: {
		name: 'Beads of Ruin',
		shortDesc: 'Active Pokemon without this Ability have their Special Defense multiplied by 0.75.',

		start: "  [POKEMON]'s Beads of Ruin weakened the Sp. Def of all surrounding Pokémon!",
	},
	beastboost: {
		name: 'Beast Boost',
		desc: "This Pokemon's highest stat is raised by 1 stage if it attacks and knocks out another Pokemon. Stat stage changes are not considered. If multiple stats are tied, Attack, Defense, Special Attack, Special Defense, and Speed are prioritized in that order.",
		shortDesc: "This Pokemon's highest stat is raised by 1 if it attacks and KOes another Pokemon.",
	},
	berserk: {
		name: 'Berserk',
		desc: "When this Pokemon has more than 1/2 its maximum HP and takes damage from an attack bringing it to 1/2 or less of its maximum HP, its Attack and Special Attack are raised by 1 stage. This effect applies after all hits from a multi-hit move. This effect is prevented if the move had a secondary effect removed by the Sheer Force Ability. On Dragon's Den, its higher Attack or Special Attack rises by 1 on entry and by 2 on crossing half HP. Ties favor Special Attack.",
		shortDesc: 'Attack and Sp. Atk rise by 1 when it falls to 1/2 HP or less.',
	},
	bigpecks: {
		name: 'Big Pecks',
		shortDesc: "Prevents other Pokemon from lowering this Pokemon's Defense stat stage.",
	},
	blaze: {
		name: 'Blaze',
		desc: 'When this Pokemon has 1/3 or less of its maximum HP, rounded down, its offensive stat is multiplied by 1.5 while using a Fire-type attack.',
		shortDesc:
			"At 1/3 or less of its max HP, this Pokemon's offensive stat is 1.5x with Fire attacks.",
		gen4: {
			desc: 'When this Pokemon has 1/3 or less of its maximum HP, rounded down, its Fire-type attacks have their power multiplied by 1.5.',
			shortDesc: "At 1/3 or less of its max HP, this Pokemon's Fire-type attacks have 1.5x power.",
		},
	},
	bulletproof: {
		name: 'Bulletproof',
		desc: 'This Pokemon is immune to bullet, pulse, and all Mega Launcher-boosted moves and takes 20% less damage from attacks.',
		shortDesc: 'Immune to bullet/pulse/Mega Launcher moves; takes 0.8x damage.',
	},
	cheekpouch: {
		name: 'Cheek Pouch',
		desc: "If this Pokemon eats a held Berry, it restores 1/3 of its maximum HP, rounded down, in addition to the Berry's effect. This effect can also activate after the effects of Bug Bite, Fling, Pluck, Stuff Cheeks, and Teatime if the eaten Berry had an effect on this Pokemon.",
		shortDesc:
			"If this Pokemon eats a Berry, it restores 1/3 of its max HP after the Berry's effect.",
		gen7: {
			desc: "If this Pokemon eats a held Berry, it restores 1/3 of its maximum HP, rounded down, in addition to the Berry's effect. This effect can also activate after the effects of Bug Bite, Fling, and Pluck if the eaten Berry has an effect on this Pokemon.",
		},
	},
	chillingneigh: {
		name: 'Chilling Neigh',
		desc: "This Pokemon's Attack is raised by 1 stage if it attacks and knocks out another Pokemon.",
		shortDesc: "This Pokemon's Attack is raised by 1 stage if it attacks and KOes another Pokemon.",
	},
	chlorophyll: {
		name: 'Chlorophyll',
		desc: "If Sunny Day is active, this Pokemon's Speed is doubled. This effect is prevented if this Pokemon is holding a Utility Umbrella.",
		shortDesc: "If Sunny Day is active, this Pokemon's Speed is doubled.",
		gen7: {
			desc: "If Sunny Day is active, this Pokemon's Speed is doubled.",
		},
	},
	clearbody: {
		name: 'Clear Body',
		shortDesc: "Prevents other Pokemon from lowering this Pokemon's stat stages.",
	},
	cloudnine: {
		name: 'Cloud Nine',
		shortDesc: 'While this Pokemon is active, the effects of weather conditions are disabled.',

		start: '#airlock',
	},
	colorchange: {
		name: 'Color Change',
		desc: "This Pokemon's type changes to match the type of the last move that hit it, unless that type is already one of its types. This effect applies after all hits from a multi-hit move. This effect is prevented if the move had a secondary effect removed by the Sheer Force Ability.",
		shortDesc:
			"This Pokemon's type changes to the type of a move it's hit by, unless it has the type.",
		gen4: {
			desc: "This Pokemon's type changes to match the type of the last move that hit it, unless that type is already one of its types. This effect applies after each hit from a multi-hit move. This effect does not happen if this Pokemon did not lose HP from the attack.",
		},
	},
	comatose: {
		name: 'Comatose',
		desc: 'This Pokemon is considered to be asleep and cannot become affected by a non-volatile status condition or Yawn.',
		shortDesc: 'This Pokemon cannot be statused, and is considered to be asleep.',

		start: '  [POKEMON] is drowsing!',
	},
	commander: {
		name: 'Commander',
		desc: "Tatsugiri enters its allied Dondozo and raises its Attack, Defense, Sp. Atk, Sp. Def, and Speed by two stages. Inside, Tatsugiri cannot act and can still take indirect damage. Opposing moves aimed at its slot target Dondozo. Spread attacks skip Tatsugiri when counting targets. Dondozo is trapped even if Tatsugiri faints. If Dondozo faints first, Tatsugiri can act again.",
		shortDesc: "Tatsugiri hides inside allied Dondozo, boosts five stats by 2, and sends incoming moves to Dondozo.",

		activate: "  [POKEMON] was swallowed by [TARGET] and became [TARGET]'s commander!",
	},
	competitive: {
		name: 'Competitive',
		desc: "This Pokemon's Special Attack is raised by 2 stages for each of its stat stages that is lowered by an opposing Pokemon.",
		shortDesc:
			"This Pokemon's Sp. Atk is raised by 2 for each of its stats that is lowered by a foe.",
	},
	compoundeyes: {
		name: 'Compound Eyes',
		shortDesc: "This Pokemon's moves have their accuracy multiplied by 1.3.",
	},
	contrary: {
		name: 'Contrary',
		shortDesc: 'If this Pokemon has a stat stage raised it is lowered instead, and vice versa.',
		gen7: {
			desc: 'If this Pokemon has a stat stage raised it is lowered instead, and vice versa. This Ability does not affect stat stage increases received from Z-Power effects that happen before a Z-Move is used.',
		},
		gen6: {
			desc: 'If this Pokemon has a stat stage raised it is lowered instead, and vice versa.',
		},
	},
	queensguard: {
		name: "Queen's Guard",
		desc: "This Pokemon has Contrary, Shed Skin, Intimidate, Infiltrator, and Proficient's effects. Its stat changes are reversed, it lowers opposing Attack on entry, and Shed Skin can clear ailments and restore HP. Its moves bypass substitutes and opposing screens, and attacks matching its type have 1.3x power.",
		shortDesc: 'Contrary + Shed Skin + Intimidate + Infiltrator + Proficient.',
	},
	corrosivetouch: {
		name: 'Corrosive Touch',
		desc: 'Technician + Poison Touch + Corrosion. Moves with 60 or less power receive a 1.5x boost (80 or less on Factory Field). Contact attacks have a 30% chance to poison. Can poison Poison- and Steel-types; Poison attacks can hit Steel-types. Poisoning a foe lowers its Defense and Special Defense by 1 stage. Includes Corrosion field effects. Grass attacks receive a 1.5x same-type attack bonus.',
		shortDesc: 'Technician + Poison Touch + Corrosion; Grass STAB.',
	},
	corrosion: {
		name: 'Corrosion',
		desc: "This Pokemon's Poison moves and status can affect normally immune targets. In Wasteland, its moves can add status; Corrosive fields amplify its damage; poisoned foes lose 1 Defense and Sp. Def.",
		shortDesc: 'Poison bypasses immunity; Wasteland/Corrosive effects; poison lowers Def/SpD.',
	},
	costar: {
		name: 'Costar',
		shortDesc: "On switch-in, this Pokemon copies all of its ally's stat stage changes.",
	},
	cottondown: {
		name: 'Cotton Down',
		desc: 'When this Pokemon is hit by an attack, the Speed of all other Pokemon on the field is lowered by 1 stage.',
		shortDesc:
			'If this Pokemon is hit, it lowers the Speed of all other Pokemon on the field 1 stage.',
	},
	cudchew: {
		name: 'Cud Chew',
		shortDesc:
			'If this Pokemon eats a Berry, it will eat that Berry again at the end of the next turn.',
	},
	curiousmedicine: {
		name: 'Curious Medicine',
		shortDesc: "On switch-in, this Pokemon's allies have their stat stages reset to 0.",
	},
	cursedbody: {
		name: 'Cursed Body',
		desc: "If this Pokemon is hit by an attack, there is a 30% chance that move gets disabled unless one of the attacker's moves is already disabled. When this Pokemon faints, active foes are cursed for two end-of-turn ticks of 1/8 max HP each, then the curse ends.",
		shortDesc:
			'30% disables moves that hit this Pokemon; on faint, curses foes for two 1/8-HP ticks.',
	},
	cutecharm: {
		name: 'Cute Charm',
		desc: 'There is a 30% chance a Pokemon making contact with this Pokemon will become infatuated if it is of the opposite gender.',
		shortDesc: '30% chance of infatuating Pokemon of the opposite gender if they make contact.',
		gen4: {
			desc: 'There is a 30% chance a Pokemon making contact with this Pokemon will become infatuated if it is of the opposite gender. This effect does not happen if this Pokemon did not lose HP from the attack.',
		},
		gen3: {
			desc: 'There is a 1/3 chance a Pokemon making contact with this Pokemon will become infatuated if it is of the opposite gender. This effect does not happen if this Pokemon did not lose HP from the attack.',
			shortDesc: '1/3 chance of infatuating Pokemon of the opposite gender if they make contact.',
		},
	},
	damp: {
		name: 'Damp',
		desc: 'Blocks Explosion, Mind Blown, Misty Explosion, Self-Destruct, and Aftermath. In Corrosive Mist, it stifles ignition moves and halves incoming Fire attacking stats.',
		shortDesc:
			'Blocks explosions/Aftermath; stifles ignition in Corrosive Mist; halves incoming Fire stats.',
		gen7: {
			desc: 'While this Pokemon is active, Explosion, Mind Blown, Self-Destruct, and the Aftermath Ability are prevented from having an effect.',
			shortDesc:
				'Prevents Explosion/Mind Blown/Self-Destruct/Aftermath while this Pokemon is active.',
		},
		gen6: {
			desc: 'While this Pokemon is active, Explosion, Self-Destruct, and the Aftermath Ability are prevented from having an effect.',
			shortDesc: 'Prevents Explosion/Self-Destruct/Aftermath while this Pokemon is active.',
		},
		gen3: {
			desc: 'While this Pokemon is active, Explosion and Self-Destruct are prevented from having an effect.',
			shortDesc: 'Prevents Explosion and Self-Destruct while this Pokemon is active.',
		},

		block: '  [SOURCE] cannot use [MOVE]!',
	},
	dancer: {
		name: 'Dancer',
		desc: 'After another Pokemon uses a dance move, this Pokemon uses the same move. The copied move is subject to all effects that can prevent a move from being executed. A move used through this Ability cannot be copied again by other Pokemon with this Ability.',
		shortDesc: 'After another Pokemon uses a dance move, this Pokemon uses the same move.',
	},
	darkaura: {
		name: 'Dark Aura',
		desc: 'While this Pokemon is active, the power of Dark-type moves used by active Pokemon is multiplied by 1.33.',
		shortDesc: 'While this Pokemon is active, a Dark move used by any Pokemon has 1.33x power.',

		start: '  [POKEMON] is radiating a dark aura!',
	},
	dauntlessshield: {
		name: 'Dauntless Shield',
		shortDesc: "On switch-in, this Pokemon's Defense is raised by 1 stage. Once per battle.",
		gen8: {
			shortDesc: "On switch-in, this Pokemon's Defense is raised by 1 stage.",
		},
	},
	dazzling: {
		name: 'Dazzling',
		desc: 'Priority moves used by opposing Pokemon targeting this Pokemon or its allies are prevented from having an effect.',
		shortDesc: 'This Pokemon and its allies are protected from opposing priority moves.',

		block: '#damp',
	},
	defeatist: {
		name: 'Defeatist',
		desc: "While this Pokemon has 1/4 or less of its maximum HP, its Attack and Special Attack are halved. This Pokemon also has Relic Armor's effect.",
		shortDesc: 'At 1/4 HP or less, Atk/SpA are halved; also has Relic Armor.',
	},
	relicinstinct: {
		name: 'Relic Instinct',
		desc: "Above 50% HP, this Pokemon's moves ignore opposing Abilities. At 50% HP or less, it takes 0.75x damage from attacks, cannot be critically hit, restores 1/16 max HP each turn, and its Attack and Special Attack are halved. Once at 25% HP or less, it heals 25% max HP, clears negative stat stages, and lowers its Defense and Special Defense by 2.",
		shortDesc: '>50%: ignores Abilities. <=50%: defensive mode; <=25%: one pinch heal.',
	},
	fossilfrenzy: {
		name: 'Fossil Frenzy',
		desc: "When this Pokemon is hit by a damaging move, its Attack and Speed rise by 1 stage and it becomes confused. While confused, it takes 1.25x damage from attacks. This Pokemon has Klutz's effect. If it hits itself in confusion, it also loses 1/8 of its maximum HP.",
		shortDesc: 'Hit: +1 Atk/Spe and confusion; confusion takes 1.25x; Klutz; self-hit costs 1/8.',
	},
	defiant: {
		name: 'Defiant',
		desc: "This Pokemon's Attack is raised by 2 stages for each of its stat stages that is lowered by an opposing Pokemon.",
		shortDesc: "This Pokemon's Attack is raised by 2 for each of its stats that is lowered by a foe.",
	},
	deltastream: {
		name: 'Delta Stream',
		desc: 'On switch-in, the weather becomes Delta Stream, which removes the weaknesses of the Flying type from Flying-type Pokemon. This weather remains in effect until this Ability is no longer active for any Pokemon, or the weather is changed by the Desolate Land or Primordial Sea Abilities.',
		shortDesc: 'On switch-in, strong winds begin until this Ability is not active in battle.',
	},
	desolateland: {
		name: 'Desolate Land',
		desc: 'On switch-in, the weather becomes Desolate Land, which includes all the effects of Sunny Day and prevents damaging Water-type moves from executing. This weather remains in effect until this Ability is no longer active for any Pokemon, or the weather is changed by the Delta Stream or Primordial Sea Abilities.',
		shortDesc:
			'On switch-in, extremely harsh sunlight begins until this Ability is not active in battle.',
	},
	disguise: {
		name: 'Disguise',
		desc: "Intact Mimikyu gains +1 status-move priority. Its first damaging hit breaks Disguise, prevents that hit's damage and critical hit, costs 1/8 max HP, and curses an opposing attacker. This Curse deals 1/8 max HP per turn. Confusion damage also breaks Disguise. Busted forms do not curse later attackers and have no continuing Relic Armor damage reduction, critical immunity or defensive boosts.",
		shortDesc:
			'Intact: +1 status priority; first hit blocked, costs 1/8 HP and curses foe. No ongoing armor or curses.',
	},
	download: {
		name: 'Download',
		desc: "On switch-in, this Pokemon compares the opposing side's combined Defense and Special Defense. If Defense is lower, its Attack rises; otherwise its Special Attack rises. Once per battle on entry, gains Laser Focus for its next attack that hits, lasting through the following turn.",
		shortDesc: "Boosts the offense targeting foes' weaker defense; Laser Focus once per battle.",
	},
	livinglegend: {
		name: 'Living Legend',
		desc: 'Flash Fire + Download. Extreme Speed has 1.5x power and +2 critical-hit stages.',
		shortDesc: 'Flash Fire + Download; stronger Extreme Speed.',
	},
	dragonize: {
		name: 'Dragonize',
		desc: "This Pokemon's Normal-type moves become Dragon-type moves and have their power multiplied by 1.2.",
		shortDesc: 'Normal moves become Dragon type; converted moves 1.2x.',
	},
	draconicforce: {
		name: 'Draconic Force',
		desc: "This Pokemon has Dragonize, Strong Jaw, and Mold Breaker's effects.",
		shortDesc: 'Dragonize + Strong Jaw + Mold Breaker.',
	},
	dragonsmaw: {
		name: "Dragon's Maw",
		desc: "This Pokemon's offensive stat is multiplied by 1.5 while using a Dragon-type attack.",
		shortDesc: "This Pokemon's Dragon-type attacks have 1.5x power.",
	},
	drizzle: {
		name: 'Drizzle',
		shortDesc: 'On switch-in, this Pokemon summons Rain Dance.',
	},
	drought: {
		name: 'Drought',
		shortDesc: 'On switch-in, this Pokemon summons Sunny Day.',
	},
	sunsovereign: {
		name: 'Sun Sovereign',
		desc: "Mold Breaker: moves ignore bypassable opposing abilities. Summons sun for 8 turns on entry. Eligible Normal moves become Dragon with 1.2x power, or 1.5x on Dragon's Den and Fairy Tale. Prevents freezing outside Cold Eclipse and cures freeze. Incoming Water and Ice attacks use half the attacker's offensive stat. Dragon's Den and Infernal Eclipse block Fire moves. On Dragon's Den, Volcanic or Infernal Eclipse entry, gains +1 Defense and Sp. Def. Same-type moves have 1.3x power. Immune to hail damage. At turn end, deals Fire-type damage to foes equal to 1/16 max HP, doubled if the foe is burned or the holder used a Fire or Dragon move that turn. Fire immunities block this damage; type effectiveness scales it only in Free-for-All. Heals 1/16 max HP at turn end.",
		shortDesc: 'Mold Breaker; 8-turn sun, stronger Dragon moves, healing and Fire chip.',
	},
	eternalflower: {
		name: 'Eternal Flower',
		desc: "Mold Breaker. Resists Grass and Poison. No weaknesses in Flower Garden. Holy Field and Grass moves each multiply Attack and Sp. Atk by 1.5. Deals double damage to Pulse forms and weakens gimmick foes. Fainting heals the replacement once per battle.",
		shortDesc: 'Resists Grass and Poison. No weaknesses in Flower Garden. Stronger on Holy Field.',
	},
	ange: {
		name: 'Ange',
		desc: "This Pokemon has Eternal Flower, Fairy Aura, and Magic Guard's effects, including Mold Breaker and 2x attack damage to all Pulse forms. Its Grass-type moves use 1.5x Attack and Special Attack, Fairy-type moves are boosted, and opposing Mega, G-Max, Terastallized, Stellar, and Ultra Beast Pokemon have their stats reduced to 0.7x. Rift and Pulse forms are excluded from this stat suppression, even when Terastallized. When this Pokemon faints, it creates Bewitched Woods for 5 turns.",
		shortDesc: 'Eternal Flower + Fairy Aura + Magic Guard; weakens opposing gimmicks.',
	},
	fluffyevo: {
		name: 'Fluffy Evo',
		desc: "Moves that do not match this Pokemon's type gain STAB. Its damaging moves ignore type immunities while respecting resistances, and it has Overcoat's effects.",
		shortDesc: 'Off-type moves gain STAB; hits type immunities; Overcoat.',
	},
	mindfreeze: {
		name: 'Mind Freeze',
		desc: "This Pokemon cannot have this Ability suppressed. It is immune to Ice-type attacks and restores 1/4 of its maximum HP when hit by one. It has Ice Body's healing and hail immunity. Its damaging Psychic-type moves have a 40% chance to cause frostbite, and Freezing Glare's frostbite chance is doubled. Its Physical Ice-type moves become Special.",
		shortDesc: 'Cannot be suppressed; Ice immunity heals 1/4; Ice Body; Psychic may frostbite.',
	},
	riotamp: {
		name: 'Riot Amp',
		desc: "This Pokemon has Galvanize, Resonance Force, and Volt Absorb's effects.",
		shortDesc: 'Galvanize + Resonance Force + Volt Absorb.',
	},
	relicarmor: {
		name: 'Relic Armor',
		desc: "On entry on Desert, Fairy Tale, Cave, Crystal Cavern, New World or Volcanic, gains +1 Defense and Sp. Def. Only on Rocky, Fairy Tale, Water Surface, Underwater, Murkwater Surface, Midnight Zone, Starlight Arena, New World, Holy, Mountain, Cave, Volcanic, Dragon's Den, Crystal Cavern and Dark Crystal Cavern, Rock typing adds no Fighting, Ground, Steel, Water or Grass weakness. Other type weaknesses, resistances and immunities remain. Auras do not enable this protection. Takes 10% less attack damage; does not prevent critical hits. Immune to sandstorm and hail damage. After a foe lowers its stats, gains +1 Defense and Sp. Def. As a passive, makes Ancient Power adaptive. Lapras-Aevian gains Ice typing in hail or snow and on Icy, Snowy Mountain and Cold Eclipse.",
		shortDesc:
			'10% less damage; Rock-typing weakness protection on specified fields; defensive boosts.',
	},
	relicmishap: {
		name: 'Relic Mishap',
		desc: 'This Pokemon takes 0.9x damage from attacks and has Self Sufficient, Water Absorb, and Volt Absorb. It restores 1/16 max HP each turn and is immune to Sandstorm and Hail damage. During Sandstorm, its Special Defense is multiplied by 1.5. During Hail or Snow, its Defense is multiplied by 1.5.',
		shortDesc: '0.9x damage; Self Sufficient; Water/Volt Absorb; Sand +SpD; Hail/Snow +Def.',
	},
	windysurge: {
		name: 'Windy Surge',
		desc: 'On switch-in, this Pokemon sets Tailwind on its side for 2 turns.',
		shortDesc: "On switch-in, sets 2-turn Tailwind on this Pokemon's side.",
	},
	burningspirit: {
		name: 'Burning Spirit',
		desc: "This Pokemon has Self Sufficient, Opportunist, Magma Armor, and Proficient's effects.",
		shortDesc: 'Self Sufficient + Opportunist + Magma Armor + Proficient.',
	},
	emperorsresolve: {
		name: "Emperor's Resolve",
		desc: "This Pokemon has Competitive, Slush Rush, Swift Swim, and Proficient's effects. Its Speed doubles in rain, snow, and the fields supported by either rush ability; these boosts do not stack.",
		shortDesc: 'Competitive + Slush Rush + Swift Swim + Proficient.',
	},
	terraresolve: {
		name: 'Terra Resolve',
		desc: November16BalanceDescriptions.terraresolve.desc,
		shortDesc: November16BalanceDescriptions.terraresolve.shortDesc,
	},
	primalego: {
		name: 'Primal Ego',
		desc: November16BalanceDescriptions.primalego.desc,
		shortDesc: November16BalanceDescriptions.primalego.shortDesc,
	},
	eclipsevision: {
		name: 'Eclipse Vision',
		desc: "This Pokemon's Special Attack is multiplied by 1.5. Its first move slot sets its opening type if Psychic or Dark, and each later Psychic- or Dark-type move changes it to that type. If this Pokemon is Psychic type, it restores 1/8 of its max HP at the end of each turn. If this Pokemon is Dark type, its damaging moves restore HP equal to 1/4 of the damage dealt.",
		shortDesc:
			'SpA 1.5x; first move slot sets Psychic/Dark type; later moves switch it; Psychic heals; Dark drains.',
	},
	venomarmor: {
		name: 'Venom Armor',
		desc: "On switch-in, this Pokemon becomes poisoned if it has no status, even if it is Steel-type. This Pokemon has Poison Heal and Dual Wield's effects. While poisoned, its physical damage is multiplied by 1.3. Metal Claw has two 60%-power hits.",
		shortDesc:
			'Self-poisons on switch-in; Poison Heal + Dual Wield; poisoned physical damage 1.3x; Metal Claw hits twice at 60% power.',
	},
	noseformation: {
		name: 'Nose Formation',
		desc: 'This Pokemon has Elevate. After it hits, three 20 BP special Mini-Noses each select the strongest of Steel, Electric, or Rock against their current target. They chain to another valid foe after a KO, and their KOs trigger Elevate.',
		shortDesc:
			'Elevate; three special 20 BP Mini-Noses chain after KOs and trigger Elevate.',
	},
	mourningvessel: {
		name: 'Mourning Vessel',
		desc: "This Pokemon has Prankster's and Magic Guard's effects. Its damaging moves deal 20% more damage for each fainted ally, up to 2x damage. At the end of each turn, it restores 5% of its max HP for each fainted opposing Pokemon, counting every opposing side in Free-For-All battles.",
		shortDesc: 'Prankster + Magic Guard; fallen allies boost damage; foes fainted heal 5% each turn.',
	},
	mightyjaw: {
		name: 'Mighty Jaw',
		desc: "This Pokemon has Strong Jaw and Intimidate's effects. On its first action after switching in, its biting moves have 2 higher priority.",
		shortDesc: 'Strong Jaw + Intimidate; biting moves gain +2 priority on first action.',
	},
	fallenstar: {
		name: 'Fallen Star',
		desc: 'Mold Breaker. Moves bypass breakable opposing abilities. Dual Wield grants a second strike to eligible moves. Same-type attacks gain 1.3x power. Arrow moves gain 1.3x power against trapped foes and +1 priority at 1/4 HP or less. After landing an arrow, the user takes 25% less attack damage for the rest of the turn. Otherwise, at half HP or less, it takes 20% less. In Free-for-All, arrows strike one chosen foe twice. In other formats, an arrow knockout can trigger a half-power follow-up against another foe.',
		shortDesc:
			'Arrows gain priority at 1/4 HP. Takes 25% less after an arrow or 20% less at half HP.',
	},
	eclipse: {
		name: 'Eclipse',
		desc: "This Ability cannot be suppressed. During weather, this Pokemon's attacks deal 1.5x damage. In clear weather, attacks deal 0.5x damage to this Pokemon. Its Psychic-type moves become Dark type if Dark would do more damage, and its Dark-type moves become Psychic type if Psychic would do more damage. It restores 1/4 max HP instead of taking damage from Psychic- or Dark-type moves.",
		shortDesc:
			'Cannot be suppressed; weather attacks 1.5x; clear damage halved; Psychic/Dark choose type.',
	},
	ragingstorm: {
		name: 'Raging Storm',
		desc: 'Neutralizing Gas suppresses this ability. This Pokemon has Mold Breaker. Its attacks ignore Reflect, Light Screen, Aurora Veil, and defensive stat boosts. If this Pokemon gets a KO, it damages remaining foes for 60% of the last damage in multi battles. Magic Guard users do not take this damage.',
		shortDesc: 'Mold Breaker; attacks ignore screens/defensive boosts; KO splash.',
	},
	hegemonswill: {
		name: "Hegemon's Will",
		desc: 'Raging Storm + Unnerve + Supreme Overlord. Ignores bypassable abilities, screens and defensive stages. Gains one critical-hit stage, halves priority damage and ignores hail damage. KOs deal 60% of the final hit to other foes. Prevents opposing Berry use. Fallen allies grant up to 50% power, Infiltrator at 2 and flinch immunity at 4. Five allied KOs heal 25% HP once.',
		shortDesc:
			'Raging Storm + Unnerve + Supreme Overlord.',
	},
	vanguard: {
		name: 'Vanguard',
		desc: 'Intimidate; Extreme Speed has 1.5x power and becomes Fire when its matchup is better, including against Normal immunity. Direct single-target opposing HP damage grants one 50% guard against the next damaging hit from that opponent that turn.',
		shortDesc: 'Intimidate; enhanced Extreme Speed; one-foe guard.',
	},
	apexcleave: {
		name: 'Apex Cleave',
		desc: "This Pokemon has Sharpness, Dual Wield, and Moxie's effects. Slicing moves use a second Dual Wield hit at 20% of their unboosted power.",
		shortDesc: 'Sharpness + Dual Wield + Moxie.',
	},
	aurainstinct: {
		name: 'Aura Instinct',
		desc: "This Pokemon has Adaptability, Dual Wield, and Second Wind's effects.",
		shortDesc: 'Adaptability + Dual Wield + Second Wind.',
	},
	abysssniper: {
		name: 'Abyss Sniper',
		desc: "This Pokemon has Sniper and Stalwart's effects. Its critical hits deal increased damage, and its moves cannot be redirected.",
		shortDesc: 'Sniper + Stalwart.',
	},
	grandmaster: {
		name: 'Grandmaster',
		desc: "Automatically marks the target of a direct damaging Psychic move with Miracle Eye. Successful direct single-target attacks store a 90 BP Psychic special attack; opposing special HP damage stores a 90 BP special attack of the incoming type. Distinct qualifying attacks each queue a separate attack due two turns later, including against the same opponent. At most one stored attack releases per owner per turn; additional due attacks postpone to the next turn. Stored attacks snapshot this Pokemon's level, Special Attack, stages and typing, survive switching or fainting, and respect live target defenses. Independent of normal Future Sight. If its recorded slot has no living target when due, the same attack retries there next turn and remains queued until it can resolve or the battle ends. Full Inner Focus prevents flinching and Intimidate Attack drops. Immune to powder, sandstorm and hail. Takes 20% less attack damage on turns when it uses a status move. Its Psychic attacks ignore type resistances against foes that have not moved. Ordinary Miracle Eye utility remains.",
		shortDesc: 'Inner Focus; automatic Miracle Eye; one stored 90 BP attack after 2 turns.',
	},
	warpath: {
		name: 'War Path',
		desc: "Mold Breaker: moves ignore bypassable opposing abilities. This Pokemon is immune to powder moves, hail damage, sandstorm damage, and flinching. Its moves have 1.3x accuracy and damaging moves have 1.3x power. Its Attack is 1.5x while statused; burn still reduces its physical damage normally. It takes 25% less damage from attacks. Its Rock-, Fighting-, and Ground-type moves and drill or horn moves bypass screens and Substitute and ignore defensive stat stages. When attacking, it ignores the target's Defense, Sp. Def, and evasion stages; when defending, it ignores the attacker's Attack, Sp. Atk, and accuracy stages.",
		shortDesc:
			'Mold Breaker; Powder/weather/flinch immunity; accuracy/power 1.3x; status Atk 1.5x; attacks deal 25% less; stage/bypass effects.',
	},
	atrocity: {
		name: 'Atrocity',
		desc: 'Blazing Monarch + Magma Armor',
		shortDesc: 'Mold Breaker; stronger attacks and defenses; healing and Fire chip.',
	},
	wickedsnare: {
		name: 'Wicked Snare',
		desc: "This Pokemon has Stakeout, Tangling Hair, and Prankster's effects.",
		shortDesc: 'Stakeout + Tangling Hair + Prankster.',
	},
	tyrantdomain: {
		name: 'Tyrant Domain',
		desc: "Relic Crown + Supreme Overlord + Strong Jaw. Summons sand, prevents recoil and boosts bites by 50%. In sand, bites or Ancient Power lower Defense once per turn. Holds an existing Dragon’s Den and lowers both defenses of foes on entry there. Once per battle, fainting grants the immediate replacement +1 Attack after hazards.",
		shortDesc:
			'Relic Crown + Supreme Overlord + Strong Jaw. On fainting, grants its replacement +1 Attack once.',
	},
	auroradomain: {
		name: 'Aurora Domain',
		desc: 'Relic Veil + Refrigerate + Frozen Promise. Sets hail and Mist. Electric moves gain STAB and never miss in hail.',
		shortDesc: 'Relic Veil + Refrigerate + Frozen Promise.',
	},
	royalscales: {
		name: 'Royal Scales',
		desc: "Marvel Scale, Oblivious, Swift Swim, Dragonize, and Self Sufficient. Status or Marvel Scale's supported fields boost Defense by 1.5x. Blocks Attract, Captivate, Taunt, and Intimidate's Attack drop. Speed doubles in rain and Swift Swim's supported fields. Normal moves become Dragon and gain Dragonize's power boost. Restores 1/16 of this Pokemon's maximum HP at the end of each turn and prevents Sandstorm and Hail damage.",
		shortDesc:
			'Marvel Scale + Oblivious + Swift Swim + Dragonize + Self Sufficient; heals 1/16 each turn; immune to Sandstorm and Hail.',
	},
	toxicarmor: {
		name: 'Toxic Armor',
		shortDesc: 'Toxic Boost + Battle Armor. Poisons Zangoose on Mega Evolution.',
		desc: 'On Mega Evolution, Zangoose poisons itself if it has no status. Poison doubles physical move power. While unpoisoned, Corrosive, Murkwater Surface and Wasteland grant 1.5x physical power. Battle Armor prevents critical hits, reduces attack damage by 20% where its field protection applies, grants +2 Defense when a foe lowers a stat, and grants +1 Defense on Fairy Tale entry.',
	},
	corrosiveburn: {
		name: 'Corrosive Burn',
		desc: 'Full local Corrosion + Oblivious + Venom Ignition. Corrosion allows poisoning Poison/Steel types and Poison attacks to hit Steel; newly poisoned foes lose 1 Defense and Sp. Def stage, with field effects retained. Oblivious blocks and cures attraction/Taunt, blocks Captivate and prevents Intimidate. Fire damaging attacks deal 1.2x damage if the target is poisoned or badly poisoned when damage is calculated, once per hit.',
		shortDesc: 'Corrosion + Oblivious + Venom Ignition; Fire damage 1.2x against poisoned targets.',
	},
	voidcommand: {
		name: 'Void Command',
		desc: "This Pokemon has Insomnia and Super Luck's effects and takes 20% less damage from other Pokemon's damaging moves. If this Pokemon knocks out an enemy with a move, its higher attacking stat is raised by 1 stage, with Attack chosen on a tie.",
		shortDesc: 'Insomnia + Super Luck; move KOs boost the higher attacking stat.',
	},
	crumblingshell: {
		name: 'Crumbling Shell',
		desc: "When this Pokemon is hit by a Physical attack, Stealth Rock is set on the attacker's side unless a water field is active or that side already has Stealth Rock.",
		shortDesc: 'Physical hits set Stealth Rock, except in water fields.',
	},
	witheringshell: {
		name: 'Withering Shell',
		desc: "This Pokemon has Crumbling Shell, Natural Recovery, and Sturdy's effects. Physical hits set Stealth Rock on the attacker's side except in water fields. It cures status and restores exactly 1/3 max HP when switching out, with no extra healing for curing status. If it is at full HP, it survives one hit with at least 1 HP, and OHKO moves fail.",
		shortDesc: 'Crumbling Shell + Natural Recovery + Sturdy.',
	},
	iceabsorb: {
		name: 'Ice Absorb',
		desc: 'This Pokemon is immune to Ice-type moves and restores 1/4 of its maximum HP when hit by an Ice-type move.',
		shortDesc: 'This Pokemon is immune to Ice and heals 1/4 when hit by Ice.',
	},
	wastingsurge: {
		name: 'Wasting Surge',
		desc: "On switch-in, this Pokemon sets Wasteland Terrain. On Water Surface or Underwater, it creates Murkwater Surface instead; from Underwater, non-Poison and non-Steel Pokemon that are not semi-invulnerable faint. If Neutralization is active on Water Surface or Underwater, this effect fails. This Pokemon also has Byxbysion Touch's effects.",
		shortDesc: 'Sets Wasteland/Murkwater; Underwater KOs non-Poison/Steel; Byxbysion Touch.',
	},
	bewitchingmajesty: {
		name: 'Bewitching Majesty',
		desc: "On switch-in, this Pokemon creates Bewitched Woods for 5 turns. This Pokemon has Magic Bounce and Queenly Majesty's effects.",
		shortDesc: 'Sets Bewitched Woods for 5 turns. Magic Bounce + Queenly Majesty.',
	},
	toxicevolution: {
		name: 'Toxic Evolution',
		desc: "Mold Breaker: moves ignore bypassable opposing abilities. Can poison Poison and Steel types; Poison moves bypass Steel immunity. Newly poisoned foes lose 1 Defense and Sp. Def. On Wasteland, move secondary effects become separate 2.5% frostbite, burn, paralysis and poison chances. On Corrosive and Corrosive Mist, incoming damage is multiplied by 1.5. Eligible slicing, pulse, bullet, horn, drill, and Arrow moves normally hit twice at 60% power, each with its own accuracy check. If an offensive ability power or damage multiplier applies, the first hit retains its full ability boosts and the second uses 15% of original move power without those offensive ability multipliers. Stat multipliers, items, STAB and ordinary weather or field modifiers remain separate. In Free-for-All, the second hit targets another random living foe when possible; Siege Launcher retains its full-power pair. Existing multi-hit moves do not gain an extra pair. Blocks secondary effects of other Pokemon's attacks that affect it; effects on the attacker still work. Airborne: immune to Ground attacks, Spikes, Toxic Spikes, Sticky Web and Arena Trap unless grounded. Thousand Arrows can still hit. Poisoned foes may be confused, attackers may be poisoned, and Ground moves do not affect the holder. Once per turn, successfully poisoning a foe with its own move or poison retaliation restores 1/8 of its maximum HP.",
		shortDesc:
			'Mold Breaker; Corrosion + Dual Wield + Shield Dust + Levitate; own poison heals 1/8 HP once/turn.',
	},
	soulstrike: {
		name: 'Soul Strike',
		desc: "This Pokemon's moves ignore accuracy checks. It is immune to Ghost-type moves and restores 1/4 max HP when hit by one. Soul Fire cannot redirect or bypass this immunity. When this Pokemon faints, it creates Haunted Field for 5 turns, ignoring Neutralization. This Ability cannot be ignored or suppressed by Mold Breaker-style effects.",
		shortDesc: 'Moves never miss; Ghost absorb; faint sets Haunted Field.',
	},
	alloycore: {
		name: 'Alloy Core',
		desc: "This Pokemon has Magic Guard, Self Sufficient, and Stalwart's effects.",
		shortDesc: 'Magic Guard + Self Sufficient + Stalwart.',
	},
	hellfireeclipse: {
		name: 'Hellfire Eclipse',
		desc: November16BalanceDescriptions.hellfireeclipse.desc,
		shortDesc: November16BalanceDescriptions.hellfireeclipse.shortDesc,
	},
	sacrededge: {
		name: 'Sacred Edge',
		desc: "This Pokemon has Sharpness, Dual Wield, and Sworn Duty's effects. Its slicing moves have 1.5x power. When Dual Wield applies to one of those slicing moves, the first hit keeps the 1.5x Sharpness boost and the second hit has 20% of the move's unboosted power. On switch-in or Mega Evolution, it heals its ally by 1/4 max HP, or 1/3 on Fairy Tale Field.",
		shortDesc: 'Sharpness + Dual Wield + Sworn Duty.',
	},
	omenedge: {
		name: 'Omen Edge',
		...AbilityDescriptionOverrides.omenedge,
	},
	dreadmaw: {
		name: 'Dread Maw',
		desc: 'Huge Power + Frisk + Invigorate. Doubles Attack, reveals opposing held items on entry, and improves healing.',
		shortDesc: 'Huge Power + Frisk + Invigorate.',
	},
	cursedkeepsake: {
		name: 'Cursed Keepsake',
		desc: 'When this Pokemon is hit by an opposing damaging move, the attacker becomes cursed. Cursed Pokemon deal 0.5x damage to this Pokemon. This Pokemon restores HP equal to 1/2 of Curse damage it caused. When this Pokemon faints, opposing Pokemon become cursed and it creates Haunted Field for 5 turns, ignoring Neutralization. Full local Frisk breaks all opposing active Illusions on entry, reveals their held items, and independently has a 30% chance to Embargo each item holder for 5 turns.',
		shortDesc: 'Frisk; Curses attackers; cursed foes deal 0.5x; heals 1/2 Curse damage.',
	},
	curseddoll: {
		name: 'Cursed Doll',
		desc: November16BalanceDescriptions.curseddoll.desc,
		shortDesc: November16BalanceDescriptions.curseddoll.shortDesc,
	},
	cursedmarionette: {
		name: 'Cursed Marionette',
		desc: "This Pokemon's status moves have +1 priority. Its attacks and status moves curse opposing targets, and being hit curses the attacker. Cursed foes deal 0.8x damage to this Pokemon. This Pokemon restores HP equal to 1/2 of Curse damage it caused. Its Curse deals 1/8 max HP. When it faints, opposing Pokemon become cursed and it creates Haunted Field for 5 turns, ignoring Neutralization. Full local Frisk breaks all opposing active Illusions on entry, reveals their held items, and independently has a 30% chance to Embargo each item holder for 5 turns.",
		shortDesc:
			'Frisk; Prankster; attacks/status curse; cursed foes deal 0.8x; heals 1/2 Curse damage.',
	},
	cursedarmament: {
		name: 'Cursed Armament',
		desc: "This Pokemon has Filter's effects. Curse used by this Pokemon becomes a 100 BP physical or special Ghost-type attack using its higher Attack or Special Attack, with 100% accuracy, that hits all adjacent foes and curses each target. Curse from this Pokemon deals 1/8 max HP each turn. This Pokemon restores 1/4 of the damage dealt by its attacks and by Curse damage it caused. When this Pokemon reaches half HP or faints, it creates Haunted Field for 5 turns. Full local Frisk breaks all opposing active Illusions on entry, reveals their held items, and independently has a 30% chance to Embargo each item holder for 5 turns.",
		shortDesc:
			'Frisk; Filter; Curse becomes a 100 BP spread Ghost attack using the higher Attack or Sp. Atk; curses foes; heals 1/4 damage; half HP/faint sets Haunted Field.',
	},
	sandsovereign: {
		name: 'Sand Sovereign',
		desc: 'On entry, this Pokemon sets Sandstorm for 8 turns. It has Dauntless Shield and Solid Rock. Arenite Wall lasts 5 turns, or 8 turns when extended. Each turn, non-immune foes take Rock damage equal to 1/16 max HP. Only in Free-for-All does Rock type effectiveness scale this chip.',
		shortDesc: '8-turn Sand; Dauntless Shield + Solid Rock; Rock chip scales by type in FFA.',
	},
	tyrantstream: {
		name: 'Tyrant Stream',
		desc: "This Pokemon has Brute Force, Sand Stream, and Strong Jaw's effects.",
		shortDesc: 'Brute Force + Sand Stream + Strong Jaw.',
	},
	frostsovereign: {
		name: 'Frost Sovereign',
		desc: 'On entry, this Pokemon sets Snow through Snow Warning for 8 turns. It has Ice Body and Filter. Manually used Aurora Veil lasts 8 turns. Each turn, non-immune foes take Ice damage equal to 1/16 max HP. Only in Free-for-All does Ice type effectiveness scale this chip.',
		shortDesc: '8-turn Snow; Ice Body + Filter; Ice chip scales by type in FFA.',
	},
	freezerburn: {
		name: 'Freezer Burn',
		desc: 'Slush Rush + Refrigerate + Strong Jaw + Levitate. Speed rises in snow; eligible Normal moves become Ice, biting moves gain power, and this Pokemon is airborne.',
		shortDesc: 'Slush Rush + Refrigerate + Strong Jaw + Levitate.',
	},
	stormfright: {
		name: 'Storm Fright',
		desc: "Intimidate + Storm Power + Lightning Rod. On entry, lowers adjacent foes' Attack by 1 stage. Draws in and absorbs Electric moves, raising Attack and Special Attack by 1 stage; Electric Terrain also grants these boosts on entry. In rain, Special Attack is multiplied by 1.5, but this Pokemon loses 1/8 of its maximum HP each turn.",
		shortDesc: 'Intimidate + Storm Power + Lightning Rod.',
	},
	enlightenment: {
		name: 'Enlightenment',
		desc: "This Pokemon has Pure Power, Inner Focus, and Technician's effects.",
		shortDesc: 'Pure Power + Inner Focus + Technician.',
	},
	relentlesslink: {
		name: 'Relentless Link',
		desc: 'Skill Link + Mold Breaker + Power Drill. Drill and horn moves gain Power Drill effects. Guts and Battle Armor are removed.',
		shortDesc: 'Skill Link + Mold Breaker + Power Drill.',
	},
	mirrorgreed: {
		name: 'Mirror Greed',
		desc: "This Pokemon has Magic Bounce, Analytic, and Filter's effects.",
		shortDesc: 'Magic Bounce + Analytic + Filter.',
	},
	uncheckedassault: {
		name: 'Unchecked Assault',
		desc: 'Scrappy + Striker + Opportunist + Limber. Technician is removed.',
		shortDesc: 'Scrappy + Striker + Opportunist + Limber.',
	},
	voidvoice: {
		name: 'Void Voice',
		desc: 'Blocks opposing priority moves aimed at the holder or its allies. Damaging moves deal 1.5× damage on Fairy Tale or on Chessboard unless the holder is the Queen. Void Veil grants Levitate and Telepathy, doubles Speed in Psychic Terrain or Psychic Aura, and allows beneficial field effects while airborne. Gravity does not ground the holder or disable its airborne moves.',
		shortDesc: 'Queenly Majesty + Void Veil. Blocks opposing priority and avoids allied attacks.',
	},
	perfectforesight: {
		name: 'Perfect Foresight',
		desc: 'Includes Insomnia and has its opposing-ability copying. Automatically applies target-specific Miracle Eye before a direct damaging Psychic move. Direct single-target HP damage stores a 90 BP Psychic special attack; opposing special HP damage stores a 90 BP special attack of the incoming type. Distinct qualifying attacks each queue a separate attack due next turn, including against the same opponent. At most one stored attack releases per owner per turn; additional due attacks postpone to the next turn. Snapshots its own level, Special Attack, stages and typing, without copied offensive abilities or items. Queues survive switching/fainting and coexist with ordinary Future Sight; normal live defenses apply. If its recorded slot has no living target when due, the same attack retries there next turn and remains queued until it can resolve or the battle ends. Once per battle when Alakazam Mega Evolves, sets real Reflect and Light Screen for 5 turns without shortening longer screens.',
		shortDesc: 'Insomnia + ability copy; Miracle Eye; stored attacks; once-per-battle Mega screens.',
	},
	doomwarning: {
		name: 'Doom Warning',
		...AbilityDescriptionOverrides.doomwarning,
	},
	perfectego: {
		name: 'Perfect Ego',
		desc: November16BalanceDescriptions.perfectego.desc,
		shortDesc: November16BalanceDescriptions.perfectego.shortDesc,
	},
	heavenlychorus: {
		name: 'Heavenly Chorus',
		desc: "This Pokemon has Pixilate, Cloud Nine, and Fluffy's effects.",
		shortDesc: 'Pixilate + Cloud Nine + Fluffy.',
	},
	mourningsnow: {
		name: 'Mourning Snow',
		desc: "On switch-in, this Pokemon summons Hail for 8 turns, and Aurora Veil used by this Pokemon lasts 8 turns. Its damaging moves of any type gain an additional 30% chance to inflict frostbite, preserving their effects; this does not require weather. It is immune to Hail damage. When another Pokemon faints, it restores 1/8 max HP, or 1/4 if the faint was caused by an Ice move, Hail, Snow, or Curse. When it faints, active foes are cursed for two end-of-turn ticks of 1/8 max HP each, then the curse ends. Damaging hits disable the attacker's move when possible.",
		shortDesc:
			'8-turn Hail/Veil; 30% frostbite; healing; hit Disable; on faint, two 1/8-HP curse ticks.',
	},
	venombastion: {
		name: 'Venom Bastion',
		desc: 'Stamina + Self Sufficient + Merciless. Defense rises after a damaging hit; it heals 1/16 maximum HP each turn and is immune to sandstorm and hail damage. It always critically hits poisoned targets, and its Bug-type moves have 1.5x power.',
		shortDesc: 'Stamina + Self Sufficient + Merciless; Bug moves have 1.5x power.',
	},
	rimeknuckle: {
		name: 'Rime Knuckle',
		desc: November16BalanceDescriptions.rimeknuckle.desc,
		shortDesc: November16BalanceDescriptions.rimeknuckle.shortDesc,
	},
	razorcurrent: {
		name: 'Razor Current',
		desc: 'Strong Jaw + Rough Skin. Two Water/Dark hits charge a bite that calls rain. Then circles for two turns.',
		shortDesc: 'Strong Jaw + Rough Skin. Two Water/Dark hits charge a bite that calls rain. Two-turn cooldown.',
	},
	rainsovereign: {
		name: 'Rain Sovereign',
		desc: 'On entry, this Pokemon sets Rain for 8 turns. Its Electric-, Water-, and Flying-type moves receive STAB. Each turn, non-immune foes take Water damage equal to 1/16 max HP. Only in Free-for-All does Water type effectiveness scale this chip.',
		shortDesc: '8-turn Rain; Electric/Water/Flying STAB; Water chip scales by type in FFA.',
	},
	toxicrenewal: {
		name: 'Toxic Renewal',
		desc: 'Strengthens same-type moves with Adaptability. Once per entry, a single-target Poison attack that damages an unstatused foe poisons it.',
		shortDesc: 'Adaptability. The first eligible single-target Poison hit each entry poisons its foe.',
	},
	stormcircuit: {
		name: 'Storm Circuit',
		desc: "This Pokemon creates Electric Terrain on entry and has Swift Swim and Elevate's effects. After it knocks out a foe, its highest stat rises by the number of targets fainted.",
		shortDesc: 'Electric Surge + Swift Swim + Elevate.',
	},
	ironmountain: {
		name: 'Iron Mountain',
		desc: "This Pokemon has Filter, Stamina, and Heavy Metal's effects. Super-effective attacks deal 0.75x damage to it. Once per turn when hit by an opposing damaging move, its Defense rises by 1 stage and it restores 1/16 max HP. Its weight is doubled.",
		shortDesc: 'Filter + Stamina + Heavy Metal.',
	},
	woolyconductor: {
		name: 'Wooly Conductor',
		desc: "This Pokemon has Fluffy, Mold Breaker, and Static's effects. It takes half damage from contact moves, but takes double damage from Fire moves. Its moves ignore opposing Abilities, and contact moves used against it may paralyze the attacker.",
		shortDesc: 'Fluffy + Mold Breaker + Static.',
	},
	surgeconduit: {
		name: 'Surge Conduit',
		desc: "This Pokemon has Electric Surge, Lightning Rod, and Brute Force's effects.",
		shortDesc: 'Electric Surge + Lightning Rod + Brute Force.',
	},
	digestivesap: {
		name: 'Digestive Sap',
		desc: 'Direct Poison-type attacks heal this Pokemon for 1/3 of actual opposing HP damage, capped at 1/8 of its maximum HP per turn across all hits and targets. Native draining moves do not receive additional healing. Does not drain substitutes, allies, or delayed attacks; normal healing prevention and Liquid Ooze apply.',
		shortDesc:
			'Poison attacks drain 1/3 actual foe HP damage; healing capped at 1/8 max HP each turn.',
	},
	solartrap: {
		name: 'Solar Trap',
		desc: 'Accumulation + Digestive Sap + Liquid Ooze. Poison attacks heal 1/3 of actual damage dealt to foes, capped at 1/8 max HP per turn; draining moves used on this Pokemon hurt the user instead.',
		shortDesc: 'Accumulation + Digestive Sap + Liquid Ooze.',
	},
	holycow: {
		name: 'Holy Cow',
		desc: "On its first entry each battle, this Pokemon attempts to create Holy Field for 5 turns; it cannot refresh an existing Holy Field or bypass a protected field. Once per actual entry, Milk Drink that restores HP also cures this Pokemon's status. Ability changes do not reset this cure.",
		shortDesc:
			'First entry: Holy Field for 5 turns. Once per entry, healing Milk Drink cures status.',
	},
	pulseblockade: {
		name: 'Pulse Blockade',
		desc: 'On entry, sets Snowy Mountain Field for 5 turns. While active and effective, prevents other fields from being created or replacing the current field. Auras, natural field expiry, and restoration of an underlying field still work.',
		shortDesc: '5-turn Snowy Mountain on entry; blocks other field creation while effective.',
	},
	pulsetriad: {
		name: 'Pulse Triad',
		desc: 'Hydra Bond + Levitate + Clear Body. On entry, sets Factory Field for 5 turns. Eligible single-target attacks hit three times, it is ungrounded, and opponents cannot lower its stats.',
		shortDesc: 'Hydra Bond + Levitate + Clear Body; Once per battle, tries to set Factory Field for 3 turns on entry.',
	},
	razorreach: {
		name: 'Razor Reach',
		desc: "This Pokemon's slicing moves deal 1.3x damage and do not make contact.",
		shortDesc: 'Slicing moves deal 1.3x damage and do not make contact.',
	},
	witheringtouch: {
		name: 'Withering Touch',
		desc: "This Pokemon can poison Steel- and Poison-type targets while other status protections still apply. Steel remains immune to Poison-type attack damage. When its damaging Poison move hits an already-poisoned opposing Pokemon's HP, that target's Attack falls by 1 stage once per turn.",
		shortDesc:
			"Can poison Steel/Poison types; Poison HP hits lower poisoned foes' Attack once per turn.",
	},
	pulsebulwark: {
		name: 'Pulse Bulwark',
		desc: 'Mr. Mime-Pulse automatically receives Light Screen, Reflect, Dazzling Gleam, and Dark Pulse in that order. On entry, sets Short-Circuit Field for 5 turns. Reflect and Light Screen gain +1 priority. Once per actual entry, successfully creating a new one of these screens cures major status on this Pokemon and its active allies. Ability changes do not reset the cure. Screens retain their normal duration, removal, and bypass rules.',
		shortDesc:
			"5-turn Short-Circuit; +1-priority screens; first new screen per entry cures active allies' status.",
	},
	vendetta: {
		name: 'Vendetta',
		desc: "This Pokemon has Anger Point, Second Wind, and Self Sufficient's effects.",
		shortDesc: 'Anger Point + Second Wind + Self Sufficient.',
	},
	orchardbond: {
		name: 'Orchard Bond',
		desc: "This Pokemon has Hydra Bond and Harvest's effects.",
		shortDesc: 'Hydra Bond + Harvest.',
	},
	streettyrant: {
		name: 'Street Tyrant',
		desc: "On entry, lowers all active foes' Attack by 1. Damaging moves ignore bypassable abilities. At turn end, if statused, affected by a listed ailment, negatively boosted or at half HP or less, has a 50% chance to heal 1/4 max HP, cure status, clear negative stages and remove Attract, confusion, Curse, Disable, Encore, Heal Block, Leech Seed, Nightmare, Perish Song, Taunt, Torment and Yawn. On Dragon's Den, activation is guaranteed but only cures status and heals, then raises Speed and its higher attacking stat by 1 each and lowers both defenses by 1.",
		shortDesc:
			"Entry lowers foes' Attack; attacks ignore abilities; end-turn status cure, stat reset and healing chance. Mega",
	},
	vitalsigns: { name: 'Vital Signs' },
	divineintervention: {
		name: 'Divine Intervention',
		desc: "This Pokemon has Vital Signs, Triage, Regenerator, and Friend Guard's effects.",
		shortDesc: 'Vital Signs + Triage + Regenerator + Friend Guard.',
	},
	auroraresonance: {
		name: 'Aurora Resonance',
		desc: 'Liquid Voice + Water Absorb + Ice Body + Rain Dish. Sound moves become Water type, Water attacks are absorbed, and the holder heals in rain and snow. Does not add Ice typing.',
		shortDesc: 'Liquid Voice + Water Absorb + Ice Body + Rain Dish.',
	},
	crystalresonance: {
		name: 'Crystal Resonance',
		desc: "This Pokemon has Amethyst Glow and Magic Bounce's effects.",
		shortDesc: 'Amethyst Glow + Magic Bounce.',
	},
	auroracurrent: {
		name: 'Aurora Current',
		desc: 'This Pokemon has Snow Warning built in. On switch-in, it summons Hail. It gains STAB on Electric-type moves. During Hail, its Electric-type moves cannot miss and its Defense and Special Defense are boosted by 1.5x.',
		shortDesc: 'Snow Warning; Electric STAB; in Hail, Electric never misses and Def/SpD 1.5x.',
	},
	mountainhunger: {
		name: 'Mountain Hunger',
		desc: 'Sap Sipper + Thick Fat + Early Bird. Absorbs Grass moves, takes less damage from Fire and Ice moves, and wakes from sleep faster.',
		shortDesc: 'Sap Sipper + Thick Fat + Early Bird.',
	},
	irondominion: {
		name: 'Iron Dominion',
		desc: "On switch-in or G-Max activation, this Pokemon activates Pressure and Mirror Armor's effects and heals its ally like Sworn Duty.",
		shortDesc: 'Pressure + Mirror Armor + Sworn Duty.',
	},
	astralwatcher: {
		name: 'Astral Watcher',
		desc: 'Defragment + Frisk + Prankster. Telepathy is removed; allied damaging moves can hit it. On activation, reveals all opposing active Illusions, including itemless foes; this is not a continuous effect.',
		shortDesc: 'Reveals opposing Illusions on activation; Defragment + Frisk + Prankster.',
	},
	treasuretitan: {
		name: 'Treasure Titan',
		desc: "Filter + Earth Eater + Heavy Metal + Intimidate. Lowers adjacent foes' Attack on entry; Copperajah-Gmax's weight-based moves always use their maximum power.",
		shortDesc: 'Filter + Earth Eater + Heavy Metal + Intimidate; max weight-move power.',
	},
	ragingfists: {
		name: 'Raging Fists',
		desc: "Hydra Bond, Normal/Fighting Ghost-immunity bypass, and damaging moves cannot miss. Has Hydra Bond's Free-for-All targeting and Dragon's Den power bonus, without an extra multi-hit power multiplier. Status moves retain their normal accuracy.",
		shortDesc: 'Hydra Bond; Normal/Fighting hits Ghosts; damaging moves cannot miss.',
	},
	warship: {
		name: 'War Ship',
		desc: November16BalanceDescriptions.warship.desc,
		shortDesc: November16BalanceDescriptions.warship.shortDesc,
	},
	furnaceengine: {
		name: 'Furnace Engine',
		desc: November16BalanceDescriptions.furnaceengine.desc,
		shortDesc: November16BalanceDescriptions.furnaceengine.shortDesc,
	},
	duneterror: {
		name: 'Dune Terror',
		desc: 'Sand Stream + Shed Skin + Sand Spit. Summons sand on entry and when hit; during Sandstorm, opposing Pokemon take Ground-type damage equal to 1/16 max HP, blocked by Ground immunities. On fainting, creates Desert Field for 5 turns.',
		shortDesc: 'Sand Stream + Shed Skin + Sand Spit; Desert Field for 5 turns on faint.',
	},
	heatcoil: {
		name: 'Heat Coil',
		desc: "This Pokemon has Speed Boost, Magma Armor, and Flame Body's effects.",
		shortDesc: 'Speed Boost + Magma Armor + Flame Body.',
	},
	sweetdecay: {
		name: 'Sweet Decay',
		desc: "This Pokemon has Hustle, Gluttony, Sweet Veil, and Corrosion's effects.",
		shortDesc: 'Hustle + Gluttony + Sweet Veil + Corrosion.',
	},
	bakedbliss: {
		name: 'Baked Bliss',
		desc: "This Pokemon has Well-Baked Body, Thick Fat, Sweet Veil, and Gluttony's effects.",
		shortDesc: 'Well-Baked Body + Thick Fat + Sweet Veil + Gluttony.',
	},
	sweetsanctuary: {
		name: 'Sweet Sanctuary',
		desc: "This Pokemon has Friend Guard, Sweet Veil, Aroma Veil, and Pastel Veil's effects.",
		shortDesc: 'Friend Guard + Sweet Veil + Aroma Veil + Pastel Veil.',
	},
	riptideclaws: {
		name: 'Riptide Claws',
		desc: "This Pokemon has Swift Swim, Tough Claws, Shell Armor, and Mold Breaker's effects.",
		shortDesc: 'Swift Swim + Tough Claws + Shell Armor + Mold Breaker.',
	},
	dryskin: {
		name: 'Dry Skin',
		desc: 'This Pokemon is immune to Water-type moves and restores 1/4 of its maximum HP, rounded down, when hit by a Water-type move. The power of Fire-type moves is multiplied by 1.25 when used on this Pokemon. At the end of each turn, this Pokemon restores 1/8 of its maximum HP, rounded down, if the weather is Rain Dance, and loses 1/8 of its maximum HP, rounded down, if the weather is Sunny Day. The weather effects are prevented if this Pokemon is holding a Utility Umbrella.',
		shortDesc: 'This Pokemon is healed 1/4 by Water, 1/8 by Rain; is hurt 1.25x by Fire, 1/8 by Sun.',
		gen7: {
			desc: 'This Pokemon is immune to Water-type moves and restores 1/4 of its maximum HP, rounded down, when hit by a Water-type move. The power of Fire-type moves is multiplied by 1.25 when used on this Pokemon. At the end of each turn, this Pokemon restores 1/8 of its maximum HP, rounded down, if the weather is Rain Dance, and loses 1/8 of its maximum HP, rounded down, if the weather is Sunny Day.',
		},

		damage: '  ([POKEMON] was hurt by its Dry Skin.)',
	},
	earlybird: {
		name: 'Early Bird',
		shortDesc: "This Pokemon's sleep counter drops by 2 instead of 1.",
	},
	eartheater: {
		name: 'Earth Eater',
		desc: 'This Pokemon is immune to Ground-type moves and restores 1/4 of its maximum HP, rounded down, when hit by a Ground-type move.',
		shortDesc: 'This Pokemon heals 1/4 of its max HP when hit by Ground moves; Ground immunity.',
	},
	effectspore: {
		name: 'Effect Spore',
		desc: '30% chance a Pokemon hitting this Pokemon with a damaging move will be poisoned, paralyzed, or fall asleep.',
		shortDesc: '30% chance of poison/paralysis/sleep on others hitting this Pokemon.',
		gen4: {
			desc: '30% chance a Pokemon making contact with this Pokemon will be poisoned, paralyzed, or fall asleep. This effect does not happen if this Pokemon did not lose HP from the attack.',
		},
		gen3: {
			desc: '10% chance a Pokemon making contact with this Pokemon will be poisoned, paralyzed, or fall asleep. This effect does not happen if this Pokemon did not lose HP from the attack.',
			shortDesc: '10% chance of poison/paralysis/sleep on others making contact with this Pokemon.',
		},
	},
	electricsurge: {
		name: 'Electric Surge',
		shortDesc: 'On switch-in, this Pokemon summons Electric Terrain.',
	},
	electromorphosis: {
		name: 'Electromorphosis',
		shortDesc: 'This Pokemon gains the Charge effect when it takes a hit from an attack.',

		start: ' Being hit by [MOVE] charged [POKEMON] with power!',
	},
	embodyaspectcornerstone: {
		name: 'Embody Aspect (Cornerstone)',
		shortDesc: "On switch-in, this Pokemon's Defense is raised by 1 stage.",

		boost: " The Cornerstone Mask worn by [POKEMON] shone brilliantly, and [POKEMON]'s Defense rose!",
	},
	embodyaspecthearthflame: {
		name: 'Embody Aspect (Hearthflame)',
		shortDesc: "On switch-in, this Pokemon's Attack is raised by 1 stage.",

		boost: " The Hearthflame Mask worn by [POKEMON] shone brilliantly, and [POKEMON]'s Attack rose!",
	},
	embodyaspectteal: {
		name: 'Embody Aspect (Teal)',
		shortDesc: "On switch-in, this Pokemon's Speed is raised by 1 stage.",

		boost: " The Teal Mask worn by [POKEMON] shone brilliantly, and [POKEMON]'s Speed rose!",
	},
	embodyaspectwellspring: {
		name: 'Embody Aspect (Wellspring)',
		shortDesc: "On switch-in, this Pokemon's Special Defense is raised by 1 stage.",

		boost: " The Wellspring Mask worn by [POKEMON] shone brilliantly, and [POKEMON]'s Sp. Def rose!",
	},
	emergencyexit: {
		name: 'Emergency Exit',
		desc: 'When this Pokemon has more than 1/2 its maximum HP and takes damage bringing it to 1/2 or less of its maximum HP, it immediately switches out to a chosen ally. This effect applies after all hits from a multi-hit move. This effect is prevented if the move had a secondary effect removed by the Sheer Force Ability. This effect applies to both direct and indirect damage, except Curse and Substitute on use, Belly Drum, Pain Split, and confusion damage.',
		shortDesc: 'This Pokemon switches out when it reaches 1/2 or less of its maximum HP.',
	},
	fairyaura: {
		name: 'Fairy Aura',
		desc: 'While this Pokemon is active, the power of Fairy-type moves used by active Pokemon is multiplied by 1.33.',
		shortDesc: 'While this Pokemon is active, a Fairy move used by any Pokemon has 1.33x power.',

		start: '  [POKEMON] is radiating a fairy aura!',
	},
	filter: {
		name: 'Filter',
		shortDesc: November16BalanceDescriptions.filter.shortDesc,
	},
	byxbysiontouch: {
		name: 'Byxbysion Touch',
		desc: "This Pokemon's Poison-type damaging moves restore 1/4 of the damage dealt. Ground-type moves deal 1/2 damage to this Pokemon. It has Poison Touch's effect.",
		shortDesc: 'Poison attacks drain 1/4; Ground damage halved; Poison Touch.',
	},
	flamebody: {
		name: 'Flame Body',
		shortDesc: '30% chance a Pokemon making contact with this Pokemon will be burned.',
		gen4: {
			desc: '30% chance a Pokemon making contact with this Pokemon will be burned. This effect does not happen if this Pokemon did not lose HP from the attack.',
		},
		gen3: {
			desc: '1/3 chance a Pokemon making contact with this Pokemon will be burned. This effect does not happen if this Pokemon did not lose HP from the attack.',
			shortDesc: '1/3 chance a Pokemon making contact with this Pokemon will be burned.',
		},
	},
	flareboost: {
		name: 'Flare Boost',
		desc: "This Pokemon's Fire-type attacks have 1.5x power. While this Pokemon is burned, the power of its special attacks is also multiplied by 1.5.",
		shortDesc: 'Fire attacks have 1.5x power; burned special attacks also have 1.5x power.',
	},
	falsedevotion: {
		name: 'False Devotion',
		desc: "This Pokemon has Serene Grace, Natural Recovery, and Prankster's effects.",
		shortDesc: 'Built-in Serene Grace, Natural Recovery, and Prankster.',
	},
	truedevotion: {
		name: 'True Devotion',
		desc: "This Pokemon has False Devotion and Technician's effects.",
		shortDesc: 'False Devotion + Technician.',
	},
	firemane: {
		name: 'Fire Mane',
		desc: 'Damaging moves with effective Fire typing have 1.5x power, whether or not they receive STAB. Non-Fire STAB moves and status moves are not boosted.',
		shortDesc: 'Damaging Fire moves have 1.5x power.',
	},
	blazingmane: {
		name: 'Blazing Mane',
		desc: 'Full local Fire Mane: damaging moves with effective Fire typing have 1.5x power, whether or not they receive STAB. At 1/4 max HP or less, damaging Fire moves gain +1 priority.',
		shortDesc: 'Fire Mane; damaging Fire moves gain +1 priority at 1/4 HP or less.',
	},
	flashfire: {
		name: 'Flash Fire',
		desc: 'This Pokemon is immune to Fire-type moves. The first time it is hit by a Fire-type move, its offensive stat is multiplied by 1.5 while using a Fire-type attack as long as it remains active and has this Ability. If this Pokemon is frozen, it cannot be defrosted by Fire-type attacks.',
		shortDesc: "This Pokemon's Fire attacks do 1.5x damage if hit by one Fire move; Fire immunity.",
		gen4: {
			desc: 'This Pokemon is immune to Fire-type moves, as long as it is not frozen. The first time it is hit by a Fire-type move, damage from its Fire-type attacks will be multiplied by 1.5 as long as it remains active and has this Ability.',
		},
		gen3: {
			desc: 'This Pokemon is immune to Fire-type moves, as long as it is not frozen. The first time it is hit by a Fire-type move, damage from its Fire-type attacks will be multiplied by 1.5 as long as it remains active and has this Ability. If this Pokemon has a non-volatile status condition, is a Fire type, or has a substitute, Will-O-Wisp will not activate this Ability.',
		},

		start: " The power of [POKEMON]'s Fire-type moves rose!",
	},
	flowergift: {
		name: 'Flower Gift',
		desc: 'If this Pokemon is a Cherrim and Sunny Day is active, it changes to Sunshine Form and the Attack and Special Defense of it and its allies are multiplied by 1.5. These effects are prevented if the Pokemon is holding a Utility Umbrella.',
		shortDesc:
			"If user is Cherrim and Sunny Day is active, it and allies' Attack and Sp. Def are 1.5x.",
		gen7: {
			desc: 'If this Pokemon is a Cherrim and Sunny Day is active, it changes to Sunshine Form and the Attack and Special Defense of it and its allies are multiplied by 1.5.',
		},
		gen4: {
			desc: 'If Sunny Day is active, the Attack and Special Defense of this Pokemon and its allies are multiplied by 1.5.',
			shortDesc:
				'If Sunny Day is active, Attack and Sp. Def of this Pokemon and its allies are 1.5x.',
		},
	},
	flowerveil: {
		name: 'Flower Veil',
		desc: "Grass-type Pokemon on this Pokemon's side cannot have their stat stages lowered by other Pokemon or have a non-volatile status condition inflicted on them by other Pokemon.",
		shortDesc:
			"This side's Grass types can't have stats lowered or status inflicted by other Pokemon.",

		block: '  [POKEMON] surrounded itself with a veil of petals!',
	},
	fluffy: {
		name: 'Fluffy',
		desc: 'This Pokemon receives 1/2 damage from contact moves, but double damage from Fire moves.',
		shortDesc: 'This Pokemon takes 1/2 damage from contact moves, 2x damage from Fire moves.',
	},
	forecast: {
		name: 'Forecast',
		desc: "If this Pokemon is a Castform, its type changes to the current weather condition's type, including Sandstorm. Sunny Form has Solar Power and Flame Body effects. Rainy Form has Dry Skin, Rain Dish, and Hydration effects. Snowy Form has Slush Rush, Ice Body, and hail immunity. Sandy Form has Sand Rush, Earth Eater, and sand immunity. This effect is prevented if this Pokemon is holding a Utility Umbrella and the weather is Rain Dance or Sunny Day.",
		shortDesc: 'Castform changes form in weather and gains form-based bonus effects.',
		gen7: {
			desc: "If this Pokemon is a Castform, its type changes to the current weather condition's type, except Sandstorm.",
		},
	},
	forewarn: {
		name: 'Forewarn',
		desc: 'On entry, reveals a strongest opposing move and removes foe Illusions. Takes 20% less move damage. Until it switches out, takes 25% less damage from the revealed move used by opponents; OHKO moves are not reduced. This replaces weaker Forewarn damage protection rather than stacking with it. In Psychic Terrain, gains 2 Sp. Atk on a successful reveal.',
		shortDesc: 'Reveals strongest move; 25% less damage from it, otherwise 20%.',
		gen4: {
			desc: 'On switch-in, this Pokemon is alerted to the move with the highest power, at random, known by an opposing Pokemon. This effect considers OHKO moves to have 150 power, Counter, Mirror Coat, and Metal Burst to have 120 power, and every other attacking move with an unspecified power to have 80 power.',
		},

		activate: "  [TARGET]'s [MOVE] was revealed!",
		activateNoTarget: "  [POKEMON]'s Forewarn alerted it to [MOVE]!",
	},
	friendguard: {
		name: 'Friend Guard',
		shortDesc: "This Pokemon's allies receive 3/4 damage from other Pokemon's attacks.",
	},
	verdanthospitality: {
		name: 'Verdant Hospitality',
		desc: November16BalanceDescriptions.verdanthospitality.desc,
		shortDesc: November16BalanceDescriptions.verdanthospitality.shortDesc,
	},
	plasmaeruption: { name: 'Plasma Eruption', activate: '  [POKEMON] unleashed a Plasma Eruption!' },
	plasmacharge: { name: 'Plasma Charge', start: "  [POKEMON]'s core reached its first charge!" },
	plasmacoreready: { name: 'Plasma Core Ready', start: "  [POKEMON]'s core is ready to erupt!" },
	plasmapressure1: { name: 'Plasma Pressure 1', start: "  [POKEMON]'s core reached Pressure 1/3!" },
	plasmapressure2: { name: 'Plasma Pressure 2', start: "  [POKEMON]'s core reached Pressure 2/3!" },
	plasmapressure3: { name: 'Plasma Pressure 3', start: "  [POKEMON]'s core is ready to erupt!" },
	plasmaairborne: {
		name: 'Plasma Airborne',
		start: '  [POKEMON] rose on plasma jets!',
		end: '  [POKEMON] landed!',
	},
	plasmalanding: { name: 'Plasma Landing', start: "  [POKEMON]'s next Fire attack is powered up!" },
	coronafurnace: {
		name: 'Corona Furnace',
		shortDesc: 'Flame Body; damaging Fire moves ignore positive defensive stages.',
		desc: 'Full local Flame Body: eligible contact attackers have a 30% burn chance, or 60% on Volcanic Field. On Cold Eclipse, ability activation instead grants +1 Defense and Sp. Def and contact burns are disabled. Damaging moves with effective Fire typing ignore only positive defensive stages. Negative stages, screens, type effectiveness and defensive abilities still apply.',
	},

	verdantsanctuary: {
		name: 'Verdant Sanctuary',
		desc: "On entry, sets Grassy Terrain and heals each adjacent ally by 1/4 max HP. Healing received by this Pokemon and its allies is multiplied by 1.3. At the end of each turn, this Pokemon has a 50% chance to cure each adjacent ally's status. Allies also take 3/4 damage from attacks.",
		shortDesc: 'Grassy Surge + Invigorate + Hospitality + Friend Guard.',
	},
	echosense: {
		name: 'Echo Sense',
		shortDesc: "Echo Fiend. Ignore defensive boosts on foes damaged by your sound moves last turn.",
		desc: "Immune to sound. Sound moves spare allies and become Flying (Fire on Volcanic, Crystal in Crystal Cavern). They gain 1.2x power, or 1.5x on either Mountain, Cave, Volcanic or Crystal Cavern. Attacks ignore positive Defense and Sp. Def stages on foes you damaged with sound last turn.",
	},
	froststalker: {
		name: 'Frost Stalker',
		desc: 'Stakeout + Sharpness + Refrigerate.',
		shortDesc: 'Stakeout + Sharpness + Refrigerate.',
	},
	frisk: {
		name: 'Frisk',
		desc: 'On switch-in, this Pokemon identifies the held items of all opposing Pokemon, removes foe Illusions, and each revealed foe has a 30% chance to be Embargoed.',
		shortDesc: 'Reveals items; removes Illusions; foes have a 30% Embargo chance.',
		gen5: {
			shortDesc: 'On switch-in, this Pokemon identifies the held item of a random opposing Pokemon.',
		},

		activate: '  [POKEMON] frisked [TARGET] and found its [ITEM]!',
		activateNoTarget: '  [POKEMON] frisked its target and found one [ITEM]!',
	},
	fullmetalbody: {
		name: 'Full Metal Body',
		shortDesc: "Prevents other Pokemon from lowering this Pokemon's stat stages.",
	},
	furcoat: {
		name: 'Fur Coat',
		shortDesc: "This Pokemon's Defense is doubled.",
	},
	layeredcoat: {
		name: 'Layered Coat',
		desc: "This Pokemon has Fur Coat and Overcoat's effects.",
		shortDesc: 'Fur Coat + Overcoat.',
	},
	galewings: {
		name: 'Gale Wings',
		shortDesc:
			'Flying moves gain +1 priority at 75% HP or more; Strong Winds extend this to any HP and to all moves outside Sky and the three mountain fields.',
		gen6: {
			shortDesc: "This Pokemon's Flying-type moves have their priority increased by 1.",
		},
	},
	galvanize: {
		name: 'Galvanize',
		desc: "This Pokemon's Normal-type moves become Electric-type moves and have their power multiplied by 1.2. This effect comes after other effects that change a move's type, but before Ion Deluge and Electrify's effects.",
		shortDesc: "This Pokemon's Normal-type moves become Electric type and have 1.2x power.",
	},
	twinappetite: {
		name: 'Twin Appetite',
		shortDesc: 'Eating a Berry raises Sp. Atk by 1.',
	},
	gluttony: {
		name: 'Gluttony',
		desc: 'When this Pokemon is holding a Berry that usually activates with 1/4 or less of its maximum HP, it is eaten at 1/2 or less of its maximum HP instead.',
		shortDesc: 'This Pokemon eats Berries at 1/2 max HP or less instead of their usual 1/4 max HP.',
	},
	goodasgold: {
		name: 'Good as Gold',
		shortDesc: 'This Pokemon is immune to Status moves.',
	},
	gooey: {
		name: 'Gooey',
		desc: "Each contact hit lowers the attacker's Speed by one stage.",
		shortDesc: "Contact hits lower the attacker's Speed by 1.",
	},
	fluffycraft: {
		name: 'Fluffy Craft',
		desc: 'Full Fluffy + Technician + local Natural Cure. Contact attacks deal half damage; Fire attacks deal double damage (contact Fire attacks are neutral). Moves of 60 power or less gain 1.5x power, with the Factory Field threshold of 80. Switching out cures major status and, only when a status was cured, heals 1/3 maximum HP. Bewitched Woods also cures status at turn end without this switch-out heal. Normal ability suppression applies.',
		shortDesc: 'Fluffy + Technician + Natural Cure.',
	},
	gorillatactics: {
		name: 'Gorilla Tactics',
		desc: "This Pokemon's Attack is multiplied by 1.5, but it can only select the first move it executes. These effects are prevented while this Pokemon is Dynamaxed.",
		shortDesc: "This Pokemon's Attack is 1.5x, but it can only select the first move it executes.",
	},
	primaltactics: {
		name: 'Primal Tactics',
		desc: "This Pokemon's Special Attack is multiplied by 1.5, but it can only select the first move it executes. These effects are prevented while this Pokemon is Dynamaxed.",
		shortDesc: "This Pokemon's Sp. Atk is 1.5x, but it can only select the first move it executes.",
	},
	grasspelt: {
		name: 'Grass Pelt',
		shortDesc: "If Grassy Terrain is active, this Pokemon's Defense is multiplied by 1.5.",
	},
	grassysurge: {
		name: 'Grassy Surge',
		shortDesc: 'On switch-in, this Pokemon summons Grassy Terrain.',
	},
	grimneigh: {
		name: 'Grim Neigh',
		desc: "This Pokemon's Special Attack is raised by 1 stage if it attacks and knocks out another Pokemon.",
		shortDesc: "This Pokemon's Sp. Atk is raised by 1 stage if it attacks and KOes another Pokemon.",
	},
	guarddog: {
		name: 'Guard Dog',
		desc: "This Pokemon is immune to the effect of the Intimidate Ability and raises its Attack by 1 stage instead. This Pokemon cannot be forced to switch out by another Pokemon's attack or item.",
		shortDesc: 'Immune to Intimidate. Intimidated: +1 Attack. Cannot be forced to switch out.',
	},
	gulpmissile: {
		name: 'Gulp Missile',
		desc: "If this Pokemon is a Cramorant, it changes forme when it hits a target with Surf or uses the first turn of Dive successfully. It becomes Gulping Form with an Arrokuda in its mouth if it has more than 1/2 of its maximum HP remaining, or Gorging Form with a Pikachu in its mouth if it has 1/2 or less of its maximum HP remaining. If Cramorant gets hit in Gulping or Gorging Form, it spits the Arrokuda or Pikachu at its attacker, even if it has no HP remaining. The projectile deals damage equal to 1/4 of the target's maximum HP, rounded down; this damage is blocked by the Magic Guard Ability but not by a substitute. An Arrokuda also lowers the target's Defense by 1 stage, and a Pikachu paralyzes the target. Cramorant will return to normal if it spits out a projectile, switches out, or Dynamaxes.",
		shortDesc: 'When hit after Surf/Dive, attacker takes 1/4 max HP and -1 Defense or paralysis.',
	},
	guts: {
		name: 'Guts',
		desc: "If this Pokemon has a non-volatile status condition, its Attack is multiplied by 1.5. This Pokemon's physical attacks ignore the burn effect of halving damage.",
		shortDesc:
			'If this Pokemon is statused, its Attack is 1.5x; ignores burn halving physical damage.',
	},
	hadronengine: {
		name: 'Hadron Engine',
		shortDesc: 'On switch-in, summons Electric Terrain. During Electric Terrain, Sp. Atk is 1.3333x.',

		start: '  [POKEMON] turned the ground into Electric Terrain, energizing its futuristic engine!',
		activate: '  [POKEMON] used the Electric Terrain to energize its futuristic engine!',
	},
	harvest: {
		name: 'Harvest',
		desc: 'At the end of each turn, this Pokemon can restore its last Berry or seed item if it has no item. The chance is 50%, or 100% in Sun or Grassy Terrain.',
		shortDesc: 'Restores a used Berry/seed: 50% chance; 100% in Sun or Grassy Terrain.',

		addItem: '  [POKEMON] harvested one [ITEM]!',
	},
	healer: {
		name: 'Healer',
		desc: "30% chance this Pokemon's ally has its non-volatile status condition cured at the end of each turn.",
		shortDesc: "30% chance this Pokemon's ally has its status cured at the end of each turn.",
		gen6: {
			desc: "30% chance each of this Pokemon's adjacent allies has its non-volatile status condition cured at the end of each turn.",
			shortDesc: '30% chance each adjacent ally has its status cured at the end of each turn.',
		},
	},
	heatproof: {
		name: 'Heatproof',
		desc: "If a Pokemon uses a Fire-type attack against this Pokemon, that Pokemon's offensive stat is halved when calculating the damage to this Pokemon. This Pokemon takes half of the usual burn damage, rounded down.",
		shortDesc: 'Fire damage against this Pokemon is dealt with 1/2 offensive stat; 1/2 burn damage.',
		gen8: {
			desc: 'The power of Fire-type attacks against this Pokemon is halved. This Pokemon takes half of the usual burn damage, rounded down.',
			shortDesc:
				'The power of Fire-type attacks against this Pokemon is halved; burn damage halved.',
		},
	},
	heavymetal: {
		name: 'Heavy Metal',
		desc: "This Pokemon's weight is doubled. In Factory, it gains 1 Defense and loses 1 Speed; physical attacks against it deal 0.5x damage.",
		shortDesc: 'Weight doubled; Factory +1 Def/-1 Spe; takes 0.5x physical damage.',
	},
	reflector: {
		name: 'Reflector',
		desc: "On entry, copies the active foe's types and adds them to this Pokemon's typing. Matching attacks deal half damage unless this Pokemon is immune. Reflect Type refreshes the copied types. If this Ability is suppressed, its Rejuv form reverts to the normal species until it switches out, even if suppression ends earlier.",
		shortDesc: 'Copies foe types; adds them to its typing; matching attacks deal 0.5x unless immune.',
	},
	hyperdrill: {
		name: 'Hyper Drill',
		desc: "This Pokemon has Power Drill and Dual Wield's effects. Drill moves are used twice; the first hit receives Power Drill and the second hit deals 15% of the move's unboosted power. Its Rock-type moves receive a same-type attack bonus.",
		shortDesc: 'Power Drill + Dual Wield; Rock moves get STAB.',
	},
	honeygather: {
		name: 'Honey Gather',
		shortDesc: 'No competitive use.',
	},
	hospitality: {
		name: 'Hospitality',
		shortDesc: "On switch-in, this Pokemon restores 1/4 of its ally's maximum HP, rounded down.",

		heal: '  [POKEMON] drank down all the matcha that [SOURCE] made!',
	},
	hugepower: {
		name: 'Huge Power',
		shortDesc: "This Pokemon's Attack is doubled.",
	},
	hungerswitch: {
		name: 'Hunger Switch',
		desc: 'If this Pokemon is a Morpeko, it changes formes between its Full Belly Mode and Hangry Mode at the end of each turn.',
		shortDesc: 'If Morpeko, it changes between Full Belly and Hangry Mode at the end of each turn.',
	},
	hustle: {
		name: 'Hustle',
		desc: "This Pokemon's Attack is multiplied by 1.5 and the accuracy of its physical attacks is multiplied by 0.8.",
		shortDesc: "This Pokemon's Attack is 1.5x and accuracy of its physical attacks is 0.8x.",
	},
	hydration: {
		name: 'Hydration',
		desc: 'This Pokemon has its non-volatile status condition cured at the end of each turn if Rain Dance is active. This effect is prevented if this Pokemon is holding a Utility Umbrella.',
		shortDesc: 'This Pokemon has its status cured at the end of each turn if Rain Dance is active.',
		gen7: {
			desc: 'This Pokemon has its non-volatile status condition cured at the end of each turn if Rain Dance is active.',
		},
	},
	hypercutter: {
		name: 'Hyper Cutter',
		shortDesc: "Prevents other Pokemon from lowering this Pokemon's Attack stat stage.",
	},
	icebody: {
		name: 'Ice Body',
		desc: 'If Snow is active, this Pokemon restores 1/16 of its maximum HP, rounded down, at the end of each turn. This Pokemon takes no damage from hail.',
		shortDesc: 'Heals 1/16 in Snow and is immune to hail damage.',
		gen8: {
			desc: 'If Hail is active, this Pokemon restores 1/16 of its maximum HP, rounded down, at the end of each turn. This Pokemon takes no damage from Hail.',
			shortDesc:
				'If Hail is active, this Pokemon heals 1/16 of its max HP each turn; immunity to Hail.',
		},
	},
	iceface: {
		name: 'Ice Face',
		desc: 'If this Pokemon is an Eiscue, the first physical hit it takes in battle deals 0 neutral damage. Its ice face is then broken and it changes forme to Noice Face. Eiscue regains its Ice Face forme when Snow begins or when Eiscue switches in while Snow is active. Confusion damage also breaks the ice face.',
		shortDesc:
			'If Eiscue, the first physical hit it takes deals 0 damage. Effect is restored in Snow.',
		gen8: {
			desc: 'If this Pokemon is an Eiscue, the first physical hit it takes in battle deals 0 neutral damage. Its ice face is then broken and it changes forme to Noice Face. Eiscue regains its Ice Face forme when Hail begins or when Eiscue switches in while Hail is active. Confusion damage also breaks the ice face.',
			shortDesc:
				'If Eiscue, the first physical hit it takes deals 0 damage. This effect is restored in Hail.',
		},
	},
	icescales: {
		name: 'Ice Scales',
		shortDesc: 'This Pokemon receives 1/2 damage from special attacks.',
	},
	illuminate: {
		name: 'Illuminate',
		desc: "Prevents other Pokemon from lowering this Pokemon's accuracy stat stage. This Pokemon ignores a target's evasiveness stat stage. On activation, reveals all opposing active Illusions, including itemless foes; this is not a continuous effect.",
		shortDesc:
			"Reveals opposing Illusions on activation; This Pokemon's accuracy can't be lowered by others; ignores their evasiveness stat.",
		gen8: {
			desc: 'No competitive use.',
			shortDesc: 'No competitive use.',
		},
	},
	illusion: {
		name: 'Illusion',
		desc: "On switch-in, this Pokemon disguises itself as the ally judged most threatening to the opposing active Pokemon using matchups, Speed, STAB, and damaging moves. It copies that ally's Ability and gains STAB from its types while keeping its own defensive typing. The disguise ends when it takes direct damage.",
		shortDesc:
			'Disguises as the ally with the best matchup; copies its Ability and STAB until directly damaged.',

		end: "  [POKEMON]'s illusion wore off!",
	},
	immunity: {
		name: 'Immunity',
		shortDesc: 'This Pokemon cannot be poisoned. Gaining this Ability while poisoned cures it.',
	},
	imposter: {
		name: 'Imposter',
		desc: 'On switch-in, this Pokemon Transforms into the opposing Pokemon that is facing it. If there is no Pokemon at that position, this Pokemon does not Transform.',
		shortDesc: 'On switch-in, this Pokemon Transforms into the opposing Pokemon that is facing it.',
	},
	infiltrator: {
		name: 'Infiltrator',
		desc: "This Pokemon's moves ignore substitutes and the opposing side's Reflect, Light Screen, Safeguard, Mist, and Aurora Veil.",
		shortDesc: "Moves ignore substitutes and foe's Reflect/Light Screen/Safeguard/Mist/Aurora Veil.",
		gen6: {
			desc: "This Pokemon's moves ignore substitutes and the opposing side's Reflect, Light Screen, Safeguard, and Mist.",
			shortDesc:
				"Moves ignore substitutes and the foe's Reflect, Light Screen, Safeguard, and Mist.",
		},
		gen5: {
			desc: "This Pokemon's moves ignore the opposing side's Reflect, Light Screen, Safeguard, and Mist.",
			shortDesc: "This Pokemon's moves ignore the foe's Reflect, Light Screen, Safeguard, and Mist.",
		},
	},
	innardsout: {
		name: 'Innards Out',
		desc: "If this Pokemon is knocked out with a move, that move's user loses HP equal to the amount of damage inflicted on this Pokemon.",
		shortDesc: "If this Pokemon is KOed with a move, that move's user loses an equal amount of HP.",

		damage: '#aftermath',
	},
	innerfocus: {
		name: 'Inner Focus',
		desc: 'This Pokemon cannot be made to flinch. This Pokemon is immune to the effect of the Intimidate Ability.',
		shortDesc: 'This Pokemon cannot be made to flinch. Immune to Intimidate.',
		gen7: {
			desc: 'This Pokemon cannot be made to flinch.',
			shortDesc: 'This Pokemon cannot be made to flinch.',
		},
	},
	insomnia: {
		name: 'Insomnia',
		desc: 'This Pokemon cannot fall asleep. Gaining this Ability while asleep cures it. Its Dark- and Ghost-type damaging moves have 1.3x power.',
		shortDesc: 'Cannot sleep; Dark/Ghost damaging moves have 1.3x power.',
	},
	intimidate: {
		name: 'Intimidate',
		desc: 'On switch-in, this Pokemon lowers the Attack of opposing Pokemon by 1 stage. Pokemon with the Inner Focus, Oblivious, Own Tempo, or Scrappy Abilities and Pokemon behind a substitute are immune.',
		shortDesc: 'On switch-in, this Pokemon lowers the Attack of opponents by 1 stage.',
		gen7: {
			desc: 'On switch-in, this Pokemon lowers the Attack of opposing Pokemon by 1 stage. Pokemon behind a substitute are immune.',
		},
		gen6: {
			desc: 'On switch-in, this Pokemon lowers the Attack of adjacent opposing Pokemon by 1 stage. Pokemon behind a substitute are immune.',
			shortDesc: 'On switch-in, this Pokemon lowers the Attack of adjacent opponents by 1 stage.',
		},
		gen4: {
			desc: 'On switch-in, this Pokemon lowers the Attack of opposing Pokemon by 1 stage. Pokemon behind a substitute are immune. If U-turn breaks an opposing substitute and this Pokemon switches in as the replacement, the Pokemon that had the substitute is still immune to this Ability.',
			shortDesc: 'On switch-in, this Pokemon lowers the Attack of opponents by 1 stage.',
		},
		gen3: {
			desc: 'On switch-in, this Pokemon lowers the Attack of opposing Pokemon by 1 stage. Pokemon behind a substitute are immune.',
		},
	},
	intrepidsword: {
		name: 'Intrepid Sword',
		shortDesc: "On switch-in, this Pokemon's Attack is raised by 1 stage. Once per battle.",
		gen8: {
			shortDesc: "On switch-in, this Pokemon's Attack is raised by 1 stage.",
		},
	},
	ironbarbs: {
		name: 'Iron Barbs',
		desc: 'Pokemon making contact with this Pokemon lose 1/8 of their maximum HP, rounded down.',
		shortDesc: 'Pokemon making contact with this Pokemon lose 1/8 of their max HP.',

		damage: '#roughskin',
	},
	ironfist: {
		name: 'Iron Fist',
		desc: "This Pokemon's punch-based attacks have their power multiplied by 1.4.",
		shortDesc: "This Pokemon's punch-based attacks have 1.4x power.",
	},
	justified: {
		name: 'Justified',
		shortDesc: "This Pokemon's Attack is raised by 1 stage after it is damaged by a Dark-type move.",
	},
	knightsguard: {
		name: "Knight's Guard",
		desc: 'On entry, heals each adjacent ally by 1/4 max HP, or 1/3 on Fairy Tale. Once per switch-in in doubles, redirects the first single-target damaging attack aimed at an adjacent ally to this Pokemon. It takes 25% less damage from that attack and, if it survives a hit, gains one Attack stage. Spread moves and status moves are not redirected.',
		shortDesc:
			'Entry heals adjacent allies 1/4 HP (1/3 Fairy Tale); once per entry intercepts an ally attack, takes 25% less and gains +1 Atk if hit.',
	},
	keeneye: {
		name: 'Keen Eye',
		desc: "Prevents other Pokemon from lowering this Pokemon's accuracy stat stage. This Pokemon ignores a target's evasiveness stat stage. On activation, reveals all opposing active Illusions, including itemless foes; this is not a continuous effect.",
		shortDesc:
			"Reveals opposing Illusions on activation; This Pokemon's accuracy can't be lowered by others; ignores their evasiveness stat.",
		gen5: {
			desc: "Prevents other Pokemon from lowering this Pokemon's accuracy stat stage.",
			shortDesc: "Prevents other Pokemon from lowering this Pokemon's accuracy stat stage.",
		},
	},
	klutz: {
		name: 'Klutz',
		desc: "This Pokemon's held item has no effect. This Pokemon cannot use Fling successfully. Macho Brace, Power Anklet, Power Band, Power Belt, Power Bracer, Power Lens, and Power Weight still have their effects.",
		shortDesc: "This Pokemon's held item has no effect, except Macho Brace. Fling cannot be used.",
	},
	leafguard: {
		name: 'Leaf Guard',
		desc: 'If Sunny Day is active, this Pokemon cannot become affected by a non-volatile status condition or Yawn, and Rest will fail for it. This effect is prevented if this Pokemon is holding a Utility Umbrella.',
		shortDesc: 'If Sunny Day is active, this Pokemon cannot be statused and Rest will fail for it.',
		gen7: {
			desc: 'If Sunny Day is active, this Pokemon cannot become affected by a non-volatile status condition or Yawn, and Rest will fail for it.',
		},
		gen4: {
			desc: 'If Sunny Day is active, this Pokemon cannot become affected by a non-volatile status condition or Yawn, but can use Rest normally.',
			shortDesc: 'If Sunny Day is active, this Pokemon cannot be statused, but Rest works normally.',
		},
	},
	levitate: {
		name: 'Levitate',
		desc: 'This Pokemon is immune to Ground-type attacks and the effects of Spikes, Toxic Spikes, Sticky Web, and the Arena Trap Ability. The effects of Gravity, Ingrain, Smack Down, Thousand Arrows, and Iron Ball nullify the immunity. Thousand Arrows can hit this Pokemon as if it did not have this Ability.',
		shortDesc: 'This Pokemon is immune to Ground; Gravity/Ingrain/Smack Down/Iron Ball nullify it.',
		gen5: {
			desc: 'This Pokemon is immune to Ground-type attacks and the effects of Spikes, Toxic Spikes, and the Arena Trap Ability. The effects of Gravity, Ingrain, Smack Down, and Iron Ball nullify the immunity.',
		},
		gen4: {
			desc: 'This Pokemon is immune to Ground-type attacks and the effects of Spikes, Toxic Spikes, and the Arena Trap Ability. The effects of Gravity, Ingrain, and Iron Ball nullify the immunity.',
			shortDesc: 'This Pokemon is immune to Ground; Gravity/Ingrain/Iron Ball nullify it.',
		},
		gen3: {
			desc: 'This Pokemon is immune to Ground-type attacks and the effects of Spikes and the Arena Trap Ability.',
			shortDesc: 'This Pokemon is immune to Ground.',
		},
	},
	libero: {
		name: 'Libero',
		desc: "This Pokemon's type changes to match the type of the move it is about to use. This effect comes after all effects that change a move's type. This effect can only happen once per switch-in, and only if this Pokemon is not Terastallized.",
		shortDesc: "This Pokemon's type changes to the type of the move it is using. Once per switch-in.",
		gen8: {
			desc: "This Pokemon's type changes to match the type of the move it is about to use. This effect comes after all effects that change a move's type.",
			shortDesc: "This Pokemon's type changes to match the type of the move it is about to use.",
		},
	},
	lightmetal: {
		name: 'Light Metal',
		desc: "This Pokemon's weight is halved, rounded down to a tenth of a kilogram. This effect is calculated after the effect of Autotomize, and before the effect of Float Stone. A Pokemon's weight will not drop below 0.1 kg.",
		shortDesc: 'Weight halved; Factory +1 Spe; unstatused Pokemon have 1.25x Speed.',
	},
	lightningrod: {
		name: 'Lightning Rod',
		desc: 'This Pokemon is immune to Electric-type moves and raises its Attack and Special Attack by 1 stage when hit by an Electric-type move. It redirects single-target Electric moves within range to itself. On Electric Terrain, both stats rise by 1 stage on entry.',
		shortDesc: 'Draws Electric moves to raise Attack and Sp. Atk by 1; Electric immunity.',
		gen4: {
			desc: 'If this Pokemon is not the target of a single-target Electric-type move used by another Pokemon, this Pokemon redirects that move to itself.',
			shortDesc: 'This Pokemon draws single-target Electric moves to itself.',
		},
		gen3: {
			desc: 'If this Pokemon is not the target of a single-target Electric-type move used by an opposing Pokemon, this Pokemon redirects that move to itself. This effect considers Hidden Power a Normal-type move.',
			shortDesc: 'This Pokemon draws single-target Electric moves used by opponents to itself.',
		},

		activate: '  [POKEMON] took the attack!',
	},
	limber: {
		name: 'Limber',
		desc: 'This Pokemon cannot be paralyzed, cures paralysis if it gains this Ability, and cannot have its Speed lowered by another Pokemon or field effects, including field Speed multipliers. Self-inflicted Speed costs and held-item slowdowns still apply. This does not change Trick Room ordering or prevent losing positive Speed boosts or Tailwind.',
		shortDesc: 'Cannot be paralyzed or have Speed reduced by other Pokemon or field effects.',
	},
	lingeringaroma: {
		name: 'Lingering Aroma',
		desc: 'Pokemon making contact with this Pokemon have their Ability changed to Lingering Aroma. Does not affect Pokemon with the As One, Battle Bond, Comatose, Disguise, Gulp Missile, Ice Face, Lingering Aroma, Multitype, Power Construct, RKS System, Schooling, Shields Down, Stance Change, Tera Shift, Zen Mode, or Zero to Hero Abilities.',
		shortDesc: "Making contact with this Pokemon has the attacker's Ability become Lingering Aroma.",
		gen8: {
			desc: 'Pokemon making contact with this Pokemon have their Ability changed to Lingering Aroma. Does not affect Pokemon with the As One, Battle Bond, Comatose, Disguise, Gulp Missile, Ice Face, Lingering Aroma, Multitype, Power Construct, RKS System, Schooling, Shields Down, Stance Change, or Zen Mode Abilities.',
		},

		changeAbility: '  A lingering aroma clings to [TARGET]!',
	},
	liquidooze: {
		name: 'Liquid Ooze',
		shortDesc: 'This Pokemon damages those draining HP from it for as much as they would heal.',
		gen4: {
			desc: 'This Pokemon damages those draining HP from it for as much as they would heal. This effect does not consider Dream Eater.',
		},

		damage: '  [POKEMON] sucked up the liquid ooze!',
	},
	liquidvoice: {
		name: 'Liquid Voice',
		desc: "This Pokemon's sound-based moves become Water-type moves. This effect comes after other effects that change a move's type, but before Ion Deluge and Electrify's effects.",
		shortDesc: "This Pokemon's sound-based moves become Water type.",
	},
	longreach: {
		name: 'Long Reach',
		desc: 'Removes contact and raises critical-hit rate by one stage. Also raises Accuracy on entry and has field bonuses. No triple critical-hit damage.',
		shortDesc: 'Removes contact and raises critical-hit rate by one stage.',
	},
	magicbounce: {
		name: 'Magic Bounce',
		desc: "This Pokemon is unaffected by certain non-damaging moves directed at it and will instead use such moves against the original user. Moves reflected in this way are unable to be reflected again by this or Magic Coat's effect. Spikes, Stealth Rock, Sticky Web, and Toxic Spikes can only be reflected once per side, by the leftmost Pokemon under this or Magic Coat's effect. The Lightning Rod and Storm Drain Abilities redirect their respective moves before this Ability takes effect.",
		shortDesc: 'This Pokemon blocks certain Status moves and bounces them back to the user.',
		gen5: {
			desc: "This Pokemon is unaffected by certain non-damaging moves directed at it and will instead use such moves against the original user. Moves reflected in this way are unable to be reflected again by this or Magic Coat's effect. Spikes, Stealth Rock, and Toxic Spikes can only be reflected once per side, by the leftmost Pokemon under this or Magic Coat's effect. The Lightning Rod and Storm Drain Abilities redirect their respective moves before this Ability takes effect.",
		},

		move: '#magiccoat',
	},
	lunarorbit: {
		name: 'Lunar Orbit',
		desc: 'This Pokemon has Magic Bounce, Serene Grace, Triage, and Magic Guard. On switch-in or Mega Evolution, it sets Gravity for 5 turns and sinks Water Surface to Underwater, Underwater to Midnight Zone, or Corrosive Mist to Corrosive. These field changes do not occur on New World.',
		shortDesc: 'Magic Bounce + Serene Grace + Triage + Magic Guard; sets Gravity and sinks fields.',
	},
	magicguard: {
		name: 'Magic Guard',
		desc: 'This Pokemon can only be damaged by direct attacks. Curse and Substitute on use, Belly Drum, Pain Split, Struggle recoil, and confusion damage are considered direct damage.',
		shortDesc: 'This Pokemon can only be damaged by direct attacks.',
		gen4: {
			desc: 'This Pokemon can only be damaged by direct attacks. Curse and Substitute on use, Belly Drum, Pain Split, Struggle recoil, and confusion damage are considered direct damage. This Pokemon cannot be prevented from moving because of paralysis, and is unaffected by Toxic Spikes on switch-in.',
			shortDesc: "This Pokemon can only be damaged by direct attacks, and can't be fully paralyzed.",
		},
	},
	magician: {
		name: 'Magician',
		desc: 'If this Pokemon has no item, it steals the item off a Pokemon it hits with an attack. Does not affect Doom Desire and Future Sight. If multiple targets are hit by an attack the item is stolen from the fastest Pokemon, while considering the effect of Trick Room and prioritizing opposing Pokemon before allies.',
		shortDesc: 'If this Pokemon has no item, it steals the item off a Pokemon it hits.',
	},
	magmaarmor: {
		name: 'Magma Armor',
		desc: "This Pokemon cannot be frozen outside Cold Eclipse and cures freeze when it gains this Ability. In Dragon's Den, Volcanic, or Cold Eclipse, it gains 1 Def and Sp. Def on entry. Water/Ice attacks use 0.5x attacking stats; Dragon's Den absorbs Fire moves.",
		shortDesc: "No freeze; field +Def/SpD; halves Water/Ice; Dragon's Den absorbs Fire.",
	},
	magnetpull: {
		name: 'Magnet Pull',
		desc: 'Prevents opposing Steel-type Pokemon from choosing to switch out, unless they are holding a Shed Shell or are a Ghost type.',
		shortDesc: 'Prevents opposing Steel-type Pokemon from choosing to switch out.',
		gen6: {
			desc: 'Prevents adjacent opposing Steel-type Pokemon from choosing to switch out, unless they are holding a Shed Shell or are a Ghost type.',
			shortDesc: 'Prevents adjacent opposing Steel-type Pokemon from choosing to switch out.',
		},
		gen5: {
			desc: 'Prevents adjacent opposing Steel-type Pokemon from choosing to switch out, unless they are holding a Shed Shell.',
			shortDesc: 'Prevents adjacent opposing Steel-type Pokemon from choosing to switch out.',
		},
		gen4: {
			desc: 'Prevents opposing Steel-type Pokemon from choosing to switch out, unless they are holding a Shed Shell.',
			shortDesc: 'Prevents opposing Steel-type Pokemon from choosing to switch out.',
		},
		gen3: {
			desc: 'Prevents Steel-type Pokemon from choosing to switch out, other than this Pokemon.',
			shortDesc: 'Prevents Steel-type Pokemon from choosing to switch out, other than this Pokemon.',
		},
	},
	marvelscale: {
		name: 'Marvel Scale',
		shortDesc: 'If this Pokemon is statused, its Defense is multiplied by 1.5.',
	},
	prismscale: {
		name: 'Prism Scale',
		desc: November16BalanceDescriptions.prismscale.desc,
		shortDesc: November16BalanceDescriptions.prismscale.shortDesc,
	},
	megalauncher: {
		name: 'Mega Launcher',
		desc: "This Pokemon's pulse and bullet moves have their power multiplied by 1.5.",
		shortDesc: 'Pulse and bullet moves have 1.5x power.',
	},
	heavyartillery: {
		name: 'Heavy Artillery',
		desc: "Damaging pulse and bullet moves have double power and hit all foes in Doubles and Free-for-All. In Free-for-All, the designated primary target takes full damage and other foes take half their otherwise-calculated damage; protection or immunity of the primary does not promote another target. If no valid primary is supplied, the first active foe in side order is selected. After a pulse or bullet move damages an opposing Pokemon's HP, it breaks that side's Reflect, Light Screen, Aurora Veil, Atlantis Wall and Arenite Wall, then lowers its own Defense and Sp. Def by 1 after the attack. Its own outstanding penalty is capped at 1 stage per stat. At the end of a turn without firing a pulse or bullet move, restores only those outstanding stages. Misses, immunities, Protect and Substitute-only hits cause no penalty or screen removal. Other stat drops remain; stat resets or boosts that already repay the penalty cannot grant extra recovery. On activation, reveals all opposing active Illusions, including itemless foes; this is not a continuous effect.",
		shortDesc:
			'Reveals opposing Illusions on activation; Double pulse/bullet power; spread. FFA primary full, others half; -1 Def/SpD after firing.',
	},
	megasol: {
		name: 'Mega Sol',
		shortDesc: "This Pokemon's moves are used as if the effects of Sunny Day were active.",
	},
	bloomingsun: {
		name: 'Blooming Sun',
		desc: "This Pokemon has Mega Sol, Invigorate, and Natural Cure's effects.",
		shortDesc: 'Mega Sol + Invigorate + Natural Cure.',
	},
	merciless: {
		name: 'Merciless',
		shortDesc: "This Pokemon's attacks are critical hits if the target is poisoned.",
	},
	mimicry: {
		name: 'Mimicry',
		desc: "This Pokemon's types change to match the active Terrain when this Pokemon acquires this Ability, or whenever a Terrain begins. Electric type during Electric Terrain, Grass type during Grassy Terrain, Fairy type during Misty Terrain, and Psychic type during Psychic Terrain. If this Ability is acquired without an active Terrain, or a Terrain ends, this Pokemon's types become the original types for its species.",
		shortDesc: "This Pokemon's types change to match the Terrain. Type reverts when Terrain ends.",

		activate: '  [POKEMON] returned to its original type!',
	},
	mindseye: {
		name: "Mind's Eye",
		desc: 'This Pokemon can hit Ghost types with Normal- and Fighting-type moves, ignores evasiveness, and cannot have its accuracy lowered. It takes 20% less damage. Cold Eclipse strengthens these effects.',
		shortDesc: 'Ghost-piercing Normal/Fighting; 20% damage reduction.',
	},
	minus: {
		name: 'Minus',
		desc: "This Pokemon's Electric- and Steel-type moves use 1.3x Attack and Sp. Atk. In Electric Terrain, its Sp. Atk is multiplied by 1.5.",
		shortDesc: 'Electric/Steel moves use 1.3x Atk/SpA; Electric Terrain gives 1.5x SpA.',
		gen4: {
			desc: "If an active ally has the Plus Ability, this Pokemon's Special Attack is multiplied by 1.5.",
			shortDesc: "If an active ally has the Plus Ability, this Pokemon's Sp. Atk is 1.5x.",
		},
		gen3: {
			desc: "If an active Pokemon has the Plus Ability, this Pokemon's Special Attack is multiplied by 1.5.",
			shortDesc: "If an active Pokemon has the Plus Ability, this Pokemon's Sp. Atk is 1.5x.",
		},
	},
	stormbell: {
		name: 'Storm Bell',
		...AbilityDescriptionOverrides.stormbell,
	},
	mirrorarmor: {
		name: 'Mirror Armor',
		...AbilityDescriptionOverrides.mirrorarmor,
	},
	mistysurge: {
		name: 'Misty Surge',
		shortDesc: 'On switch-in, this Pokemon summons Misty Terrain.',
	},
	moldbreaker: {
		name: 'Mold Breaker',
		desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Armor Tail, Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dazzling, Disguise, Dry Skin, Earth Eater, Filter, Flash Fire, Flower Gift, Flower Veil, Fluffy, Friend Guard, Fur Coat, Good as Gold, Grass Pelt, Guard Dog, Heatproof, Heavy Metal, Hyper Cutter, Ice Face, Ice Scales, Illuminate, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Mind's Eye, Mirror Armor, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Pastel Veil, Punk Rock, Purifying Salt, Queenly Majesty, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Tera Shell, Thermal Exchange, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Bubble, Water Veil, Well-Baked Body, White Smoke, Wind Rider, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		shortDesc: "This Pokemon's moves and their effects ignore the Abilities of other Pokemon.",
		gen8: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dazzling, Disguise, Dry Skin, Filter, Flash Fire, Flower Gift, Flower Veil, Fluffy, Friend Guard, Fur Coat, Grass Pelt, Heatproof, Heavy Metal, Hyper Cutter, Ice Face, Ice Scales, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Mirror Armor, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Pastel Veil, Punk Rock, Queenly Majesty, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Bubble, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen7: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dark Aura, Dazzling, Disguise, Dry Skin, Fairy Aura, Filter, Flash Fire, Flower Gift, Flower Veil, Fluffy, Friend Guard, Fur Coat, Grass Pelt, Heatproof, Heavy Metal, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Queenly Majesty, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Bubble, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen6: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dark Aura, Dry Skin, Fairy Aura, Filter, Flash Fire, Flower Gift, Flower Veil, Friend Guard, Fur Coat, Grass Pelt, Heatproof, Heavy Metal, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen5: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Battle Armor, Big Pecks, Clear Body, Contrary, Damp, Dry Skin, Filter, Flash Fire, Flower Gift, Friend Guard, Heatproof, Heavy Metal, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Motor Drive, Multiscale, Oblivious, Own Tempo, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen4: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Battle Armor, Clear Body, Damp, Dry Skin, Filter, Flash Fire, Flower Gift, Heatproof, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Lightning Rod, Limber, Magma Armor, Marvel Scale, Motor Drive, Oblivious, Own Tempo, Sand Veil, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Tangled Feet, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Veil, White Smoke, and Wonder Guard. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move. The Attack modifier from an ally's Flower Gift Ability is not negated.",
		},

		start: '  [POKEMON] breaks the mold!',
	},
	moody: {
		name: 'Moody',
		desc: 'This Pokemon has a random stat, other than accuracy or evasiveness, raised by 2 stages and another stat lowered by 1 stage at the end of each turn.',
		shortDesc: 'Boosts a random stat (except accuracy/evasion) +2 and another stat -1 every turn.',
		gen7: {
			desc: 'This Pokemon has a random stat raised by 2 stages and another stat lowered by 1 stage at the end of each turn.',
			shortDesc: 'Raises a random stat by 2 and lowers another stat by 1 at the end of each turn.',
		},
	},
	motordrive: {
		name: 'Motor Drive',
		desc: 'Absorbs Electric moves for +1 Speed (+2 on Factory or Short Circuit). Electric Terrain grants +1 Speed at turn end. On Revavroom, absorbing an Electric move also reduces its next Spin Out Speed drop this entry to one stage.',
		shortDesc:
			"This Pokemon's Speed is raised 1 stage if hit by an Electric move; Electric immunity.",
	},
	moxie: {
		name: 'Moxie',
		desc: "This Pokemon's Attack is raised by 1 stage if it attacks and knocks out another Pokemon.",
		shortDesc: "This Pokemon's Attack is raised by 1 stage if it attacks and KOes another Pokemon.",
	},
	requiem: {
		name: 'Requiem',
		desc: November16BalanceDescriptions.requiem.desc,
		shortDesc: November16BalanceDescriptions.requiem.shortDesc,
	},
	moonlitwings: {
		name: 'Moonlit Wings',
		desc: 'This Pokemon has Serene Grace and gains STAB on Fairy-type moves.',
		shortDesc: 'Serene Grace + Fairy STAB.',
	},
	terastaladaptability: {
		name: 'Terastal Adaptability',
		desc: "This Pokemon has Adaptability's effect for Rock- and Poison-type moves. Its non-STAB damaging moves deal 1.5x damage. After it uses a damaging move, it gains that type's resistances until it uses another damaging move.",
		shortDesc: "Rock/Poison Adaptability; non-STAB 1.5x; gains last move type's resistances.",
	},
	frozenfortress: {
		name: 'Frozen Fortress',
		desc: "This Pokemon has Shell Armor, Ice Body, and Crumbling Shell's effects.",
		shortDesc: 'Shell Armor + Ice Body + Crumbling Shell.',
	},
	paradoxwheel: {
		name: 'Paradox Wheel',
		desc: 'This Pokemon gains STAB on Steel- and Electric-type moves.',
		shortDesc: 'Gains Steel/Electric STAB.',
	},
	paradoxpower: {
		name: 'Paradox Power',
		desc: "This Pokemon has Sheer Force's effect and gains STAB on Electric-type moves.",
		shortDesc: 'Sheer Force; gains Electric STAB.',
	},
	paradoxpull: {
		name: 'Paradox Pull',
		desc: "This Pokemon has Magnet Pull's effect. Its Steel typing only contributes resistances and immunities, not weaknesses.",
		shortDesc: 'Magnet Pull; ignores Steel weaknesses.',
	},
	multiscale: {
		name: 'Multiscale',
		shortDesc: 'If this Pokemon is at full HP, damage taken from attacks is halved.',
	},
	multitype: {
		name: 'Multitype',
		shortDesc: 'If this Pokemon is an Arceus, its type changes to match its held Plate.',
		gen7: {
			shortDesc:
				'If this Pokemon is an Arceus, its type changes to match its held Plate or Z-Crystal.',
		},
		gen6: {
			shortDesc: 'If this Pokemon is an Arceus, its type changes to match its held Plate.',
		},
		gen4: {
			shortDesc:
				"If this Pokemon is an Arceus, its type changes to match its held Plate. This Pokemon cannot lose its held item due to another Pokemon's attack.",
		},
	},
	mummy: {
		name: 'Mummy',
		desc: 'Pokemon making contact with this Pokemon have their Ability changed to Mummy. Does not affect Pokemon with the As One, Battle Bond, Comatose, Disguise, Gulp Missile, Ice Face, Multitype, Mummy, Power Construct, RKS System, Schooling, Shields Down, Stance Change, Tera Shift, Zen Mode, or Zero to Hero Abilities.',
		shortDesc: 'Pokemon making contact with this Pokemon have their Ability changed to Mummy.',
		gen8: {
			desc: 'Pokemon making contact with this Pokemon have their Ability changed to Mummy. Does not affect Pokemon with the As One, Battle Bond, Comatose, Disguise, Gulp Missile, Ice Face, Multitype, Mummy, Power Construct, RKS System, Schooling, Shields Down, Stance Change, or Zen Mode Abilities.',
		},
		gen7: {
			desc: 'Pokemon making contact with this Pokemon have their Ability changed to Mummy. Does not affect Pokemon with the Battle Bond, Comatose, Disguise, Multitype, Mummy, Power Construct, RKS System, Schooling, Shields Down, Stance Change, or Zen Mode Abilities.',
		},
		gen6: {
			desc: 'Pokemon making contact with this Pokemon have their Ability changed to Mummy. Does not affect Pokemon with the Multitype, Mummy, or Stance Change Abilities.',
		},
		gen5: {
			desc: 'Pokemon making contact with this Pokemon have their Ability changed to Mummy. Does not affect Pokemon with the Multitype or Mummy Abilities.',
		},

		changeAbility: "  [TARGET]'s Ability became Mummy!",
	},
	myceliummight: {
		name: 'Mycelium Might',
		desc: "This Pokemon's status moves ignore the target's Ability and move last in their priority bracket. Before this Pokemon uses a status move, attacks deal 0.75x damage to it. When it successfully uses a status move, it restores 1/8 of its maximum HP.",
		shortDesc: 'Status ignores Abilities and moves last; takes 0.75x before status; heals 1/8.',
	},
	naturalcure: {
		name: 'Natural Cure',
		desc: 'This Pokemon has its non-volatile status condition cured when it switches out. If a status is cured this way, it restores 1/8 of its maximum HP.',
		shortDesc: 'On switch out, cures status and heals 1/8 max HP if cured.',

		activate: '  ([POKEMON] is cured by its Natural Cure!)',
	},
	naturalrecovery: {
		name: 'Natural Recovery',
		desc: "This Pokemon has Natural Cure and Regenerator's effects.",
		shortDesc: 'Natural Cure + Regenerator.',
	},
	mossarmor: {
		name: 'Moss Armor',
		desc: 'Stamina + Natural Recovery + Levitate. Boosts Defense when hit, recovers status or HP through Natural Recovery, and is airborne.',
		shortDesc: 'Stamina + Natural Recovery + Levitate.',
	},
	stormpower: {
		name: 'Storm Power',
		desc: "If Rain Dance or Primordial Sea is active, this Pokemon's Special Attack is multiplied by 1.5 and it loses 1/8 of its maximum HP at the end of each turn.",
		shortDesc: 'In rain, 1.5x Sp. Atk and loses 1/8 max HP each turn.',
	},
	stormcalling: {
		name: 'Storm Calling',
		desc: "This Pokemon has Drizzle, Liquid Voice, and Tinted Lens's effects.",
		shortDesc: 'Drizzle + Liquid Voice + Tinted Lens.',
	},
	neuroforce: {
		name: 'Neuroforce',
		desc: "This Pokemon's attacks that are super effective against the target have their damage multiplied by 1.25.",
		shortDesc: "This Pokemon's attacks that are super effective against the target do 1.25x damage.",
	},
	neutralizinggas: {
		name: 'Neutralizing Gas',
		desc: 'While this Pokemon is active, Abilities have no effect. This Ability activates before hazards and other Abilities take effect. Does not affect the As One, Battle Bond, Comatose, Disguise, Gulp Missile, Ice Face, Multitype, Neutralizing Gas, Power Construct, RKS System, Schooling, Shields Down, Stance Change, Tera Shift, Zen Mode, or Zero to Hero Abilities.',
		shortDesc: 'While this Pokemon is active, Abilities have no effect.',
		gen8: {
			desc: 'While this Pokemon is active, Abilities have no effect. This Ability activates before hazards and other Abilities take effect. Does not affect the As One, Battle Bond, Comatose, Disguise, Gulp Missile, Ice Face, Multitype, Neutralizing Gas, Power Construct, RKS System, Schooling, Shields Down, Stance Change, or Zen Mode Abilities.',
		},

		start: ' Neutralizing gas filled the area!',
		end: ' The effects of the neutralizing gas wore off!',
	},
	noguard: {
		name: 'No Guard',
		shortDesc: 'Every move used by or against this Pokemon will always hit.',
	},
	normalize: {
		name: 'Normalize',
		desc: "This Pokemon's moves are changed to be Normal type and have their power multiplied by 1.2. This effect comes before other effects that change a move's type.",
		shortDesc: "This Pokemon's moves are changed to be Normal type and have 1.2x power.",
		gen6: {
			desc: "This Pokemon's moves are changed to be Normal type. This effect comes before other effects that change a move's type.",
			shortDesc: "This Pokemon's moves are changed to be Normal type.",
		},
		gen4: {
			desc: "This Pokemon's moves are changed to be Normal type. This effect comes after other effects that change a move's type, except Struggle.",
		},
	},
	oblivious: {
		name: 'Oblivious',
		desc: 'This Pokemon cannot be infatuated or taunted. Gaining this Ability while infatuated or taunted cures it. This Pokemon is immune to the effect of the Intimidate Ability.',
		shortDesc: 'This Pokemon cannot be infatuated or taunted. Immune to Intimidate.',
		gen7: {
			desc: 'This Pokemon cannot be infatuated or taunted. Gaining this Ability while infatuated or taunted cures it.',
			shortDesc: 'This Pokemon cannot be infatuated or taunted.',
		},
		gen5: {
			desc: 'This Pokemon cannot be infatuated. Gaining this Ability while infatuated cures it.',
			shortDesc:
				'This Pokemon cannot be infatuated. Gaining this Ability while infatuated cures it.',
		},
	},
	opportunist: {
		name: 'Opportunist',
		shortDesc: 'When an opposing Pokemon has a stat stage raised, this Pokemon copies the effect.',
	},
	orichalcumpulse: {
		name: 'Orichalcum Pulse',
		shortDesc: 'On switch-in, summons Sunny Day. During Sunny Day, Attack is 1.3333x.',

		start: '  [POKEMON] turned the sunlight harsh, sending its ancient pulse into a frenzy!',
		activate: '  [POKEMON] basked in the sunlight, sending its ancient pulse into a frenzy!',
	},
	overcoat: {
		name: 'Overcoat',
		desc: 'This Pokemon is immune to powder moves, damage from Sandstorm, and the effects of Rage Powder and the Effect Spore Ability.',
		shortDesc: 'This Pokemon is immune to powder moves, Sandstorm damage, and Effect Spore.',
		gen8: {
			desc: 'This Pokemon is immune to powder moves, damage from Sandstorm or Hail, and the effects of Rage Powder and the Effect Spore Ability.',
			shortDesc: 'This Pokemon is immune to powder moves, Sandstorm or Hail damage, Effect Spore.',
		},
		gen5: {
			desc: 'This Pokemon is immune to damage from Sandstorm or Hail.',
			shortDesc: 'This Pokemon is immune to damage from Sandstorm or Hail.',
		},
	},
	adaptivecell: {
		name: 'Adaptive Cell',
		desc: "This Pokemon has Overcoat's effect and its Special Attack is multiplied by 1.3. Its first move slot sets its opening type: Fighting for physical moves or Psychic for special moves. Each later damaging move changes its type to match its category. Physical moves use its boosted Special Attack as Attack; special moves use its boosted Special Attack normally.",
		shortDesc: 'Overcoat; SpA 1.3x; first move slot sets Fighting/Psychic; later moves switch type.',
	},
	adaptivepower: {
		name: 'Adaptive Power',
		desc: "This Pokemon has Huge Power, Magic Guard, and Regenerator's effects.",
		shortDesc: 'Huge Power + Magic Guard + Regenerator.',
	},
	doublestrike: {
		name: 'Double Strike',
		desc: 'Skill Link maximizes eligible multi-hit moves. Moves with 60 or less effective base power (80 or less on Factory Field) gain 1.5x power, punching moves gain 1.4x power. These bonuses stack.',
		shortDesc: 'Skill Link; stacking boosts to weaker and punching moves.',
	},
	goldentalons: {
		name: 'Golden Talons',
		desc: "Stalwart + Good as Gold + Sharpness. Its moves ignore redirection, opposing status moves cannot affect it, and slicing moves gain Sharpness's power boost.",
		shortDesc: 'Stalwart + Good as Gold + Sharpness.',
	},
	triplethreat: {
		name: 'Triple Threat',
		desc: "Hydra Bond + Tangled Feet + Keen Eye + Big Pecks + Limber. Eligible single-target attacks hit three times, with later hits at 30% damage. Existing multihit, charging, delayed, Z/Max and extra-hit-barred moves are excluded; spread moves are excluded outside Free-for-All. In Free-for-All, single-target attacks hit all foes once at 1.3x power; eligible spread attacks hit three times. Dragon's Den gives 1.2x power. Confusion halves incoming accuracy and adds one critical-hit stage. Mirror Arena or Big Top entry gives +1 evasion; Mirror Arena also gives +1 accuracy and Laser Focus. Reveals opposing Illusions, ignores evasion, and prevents other Pokemon's accuracy and Defense drops. Prevents and cures paralysis; blocks opposing and field Speed reductions. Self-inflicted Speed costs and item slowdowns still apply.",
		shortDesc:
			'Three-hit attacks; confusion boosts evasion/crit rate. No paralysis or opposing/field Speed drops; Keen Eye + Big Pecks.',
	},
	strikerfrenzy: {
		name: 'Striker Frenzy',
		desc: "Striker + Vital Spirit. Kicking moves gain 1.4x power; this Pokemon cannot sleep or be affected by Yawn and gains Vital Spirit's field-dependent Attack boost.",
		shortDesc: 'Striker + Vital Spirit; stronger kicks and sleep immunity.',
	},
	venomveil: {
		name: 'Venom Veil',
		desc: "Liquid Ooze + Corrosion + Water Veil. Draining this Pokemon damages the user instead of healing it; its moves can poison Steel- and Poison-type targets; it gains Water Veil's burn protection, field interactions, and Aqua Ring on entry. Only Corrosion's Poison immunity bypass and move modification apply; poisoning a foe does not lower its defenses.",
		shortDesc: 'Liquid Ooze + Corrosion + Water Veil.',
	},
	dreamsickness: {
		name: 'Dream Sickness',
		desc: 'Has Telepathy, including avoiding allied damaging moves and doubled Speed in Psychic Terrain or Psychic Aura. At the end of each turn, it and its active allies each heal 1/16 max HP. Once per switch-in, if an opposing move would knock out an ally, that ally survives at 1 HP and this Pokemon loses 1/4 max HP, provided it has more HP than the cost.',
		shortDesc:
			'Telepathy; heals its side 1/16 each turn; once per switch-in saves an ally from a lethal hit at a 1/4 HP cost.',
	},
	voidveil: {
		name: 'Void Veil',
		desc: 'Levitate + Magic Guard + Insomnia. Immune to Ground moves, indirect damage, sleep, and Yawn; Dark- and Ghost-type moves have 1.3x power. In Fairy Tale, raises Sp. Def by 1 on entry. Its first Dark- or Ghost-type attack each switch-in bypasses Substitute and screens. It does not heal or shelter allies.',
		shortDesc:
			'Levitate + Magic Guard + Insomnia; first Dark/Ghost attack pierces Substitute and screens.',
	},
	relicbeam: {
		name: 'Relic Beam',
		desc: "This Pokemon's Sp. Atk becomes equal to its Defense, and Special Attack stat stages use Defense stages instead. Beam moves and moves boosted by Mega Launcher have 1.3x power.",
		shortDesc: 'SpA equals Defense using Def stages; beam/Mega Launcher moves have 1.3x power.',
	},
	overgrow: {
		name: 'Overgrow',
		desc: 'When this Pokemon has 1/3 or less of its maximum HP, rounded down, its offensive stat is multiplied by 1.5 while using a Grass-type attack.',
		shortDesc:
			"At 1/3 or less of its max HP, this Pokemon's offensive stat is 1.5x with Grass attacks.",
		gen4: {
			desc: 'When this Pokemon has 1/3 or less of its maximum HP, rounded down, its Grass-type attacks have their power multiplied by 1.5.',
			shortDesc: "At 1/3 or less of its max HP, this Pokemon's Grass-type attacks have 1.5x power.",
		},
	},
	owntempo: {
		name: 'Own Tempo',
		desc: 'This Pokemon cannot be confused. Gaining this Ability while confused cures it. This Pokemon is immune to the effect of the Intimidate Ability.',
		shortDesc: 'This Pokemon cannot be confused. Immune to Intimidate.',
		gen7: {
			desc: 'This Pokemon cannot be confused. Gaining this Ability while confused cures it.',
			shortDesc: 'This Pokemon cannot be confused.',
		},
	},
	parentalbond: {
		name: 'Parental Bond',
		desc: 'Mold Breaker: moves ignore bypassable opposing abilities. Eligible attacks hit twice; the second hit deals 80% damage. Existing multi-hit moves, spread hits, charging or delayed attacks, Z/Max moves and moves barred from extra hits are excluded. Contact moves have 1.3x power. Normal- and Fighting-type moves can hit Ghosts. Allies take 25% less attack damage; this does not protect the holder. Cannot be suppressed.',
		shortDesc:
			'Mold Breaker; attacks hit twice (second hit 80%); stronger contact moves; protects allies.',
	},
	pastelveil: {
		name: 'Pastel Veil',
		desc: "This Pokemon and its allies cannot be poisoned. Gaining this Ability while this Pokemon or its ally is poisoned cures them. Before an opposing Pokemon uses a Poison-type move, that Pokemon's Attack and Special Attack are lowered by 1 stage.",
		shortDesc: 'Prevents poison; opposing Poison move users lose Atk/SpA.',
	},
	perishbody: {
		name: 'Perish Body',
		desc: 'If an enemy hits this Pokemon with a damaging move, all opposing Pokemon get Perish Song. If an affected opposing Pokemon already has Perish Song, its countdown is reduced by 1 instead. During Haunted Field, affected foes are trapped while adjacent to this Pokemon. This effect is blocked by Holy Field and does not trigger from allies. Cursola and its forms never shorten an existing Perish Song countdown.',
		shortDesc: 'Enemy hits apply Perish Song to foes; Cursola never shortens countdowns.',
	},
	pickpocket: {
		name: 'Pickpocket',
		desc: "If this Pokemon has no item and is hit by a contact move, it steals the attacker's item. This effect applies after all hits from a multi-hit move. This effect is prevented if the move had a secondary effect removed by the Sheer Force Ability.",
		shortDesc:
			"If this Pokemon has no item and is hit by a contact move, it steals the attacker's item.",
	},
	pickup: {
		name: 'Pickup',
		desc: "At the end of each turn, if this Pokemon is not holding an item and at least one adjacent Pokemon used an item during this turn, one of those Pokemon is selected at random and this Pokemon obtains that Pokemon's last used item. An item is not considered the last used if it was a popped Air Balloon, if the item was picked up by another Pokemon with this Ability, or if the item was lost to Bug Bite, Corrosive Gas, Covet, Incinerate, Knock Off, Pluck, or Thief. Items thrown with Fling can be picked up.",
		shortDesc: 'If this Pokemon has no item, it finds one used by an adjacent Pokemon this turn.',
		gen7: {
			desc: "At the end of each turn, if this Pokemon is not holding an item and at least one adjacent Pokemon used an item during this turn, one of those Pokemon is selected at random and this Pokemon obtains that Pokemon's last used item. An item is not considered the last used if it was a popped Air Balloon, if the item was picked up by another Pokemon with this Ability, or if the item was lost to Bug Bite, Covet, Incinerate, Knock Off, Pluck, or Thief. Items thrown with Fling can be picked up.",
		},
		gen4: {
			desc: 'No competitive use.',
			shortDesc: 'No competitive use.',
		},

		addItem: '#recycle',
	},
	piercingdrill: {
		name: 'Piercing Drill',
		desc: "This Pokemon has Mold Breaker's effect. Its contact moves ignore a target's protection and deal 1/4 the usual damage. It also has Power Drill's effect, boosting drill moves by 1.5x, or 2x in Rocky, Mountain, Snowy Mountain, Cave, and Volcanic fields.",
		shortDesc: 'Mold Breaker; contact pierces Protect at 1/4; drill moves 1.5x, or 2x in fields.',
	},
	pixilate: {
		name: 'Pixilate',
		desc: "This Pokemon's Normal-type moves become Fairy-type moves and have their power multiplied by 1.2. This effect comes after other effects that change a move's type, but before Ion Deluge and Electrify's effects.",
		shortDesc: "This Pokemon's Normal-type moves become Fairy type and have 1.2x power.",
		gen6: {
			desc: "This Pokemon's Normal-type moves become Fairy-type moves and have their power multiplied by 1.3. This effect comes after other effects that change a move's type, but before Ion Deluge and Electrify's effects.",
			shortDesc: "This Pokemon's Normal-type moves become Fairy type and have 1.3x power.",
		},
	},
	plus: {
		name: 'Plus',
		desc: "This Pokemon's Electric- and Steel-type moves use 1.3x Attack and Sp. Atk. In Electric Terrain, its Sp. Atk is multiplied by 1.5.",
		shortDesc: 'Electric/Steel moves use 1.3x Atk/SpA; Electric Terrain gives 1.5x SpA.',
		gen4: {
			desc: "If an active ally has the Minus Ability, this Pokemon's Special Attack is multiplied by 1.5.",
			shortDesc: "If an active ally has the Minus Ability, this Pokemon's Sp. Atk is 1.5x.",
		},
		gen3: {
			desc: "If an active Pokemon has the Minus Ability, this Pokemon's Special Attack is multiplied by 1.5.",
			shortDesc: "If an active Pokemon has the Minus Ability, this Pokemon's Sp. Atk is 1.5x.",
		},
	},
	poisonheal: {
		name: 'Poison Heal',
		desc: 'If this Pokemon is poisoned, it restores 1/8 of its maximum HP, rounded down, at the end of each turn instead of losing HP.',
		shortDesc: 'This Pokemon is healed by 1/8 of its max HP each turn when poisoned; no HP loss.',
	},
	poisonpoint: {
		name: 'Poison Point',
		shortDesc: '30% chance a Pokemon making contact with this Pokemon will be poisoned.',
		gen4: {
			desc: '30% chance a Pokemon making contact with this Pokemon will be poisoned. This effect does not happen if this Pokemon did not lose HP from the attack.',
		},
		gen3: {
			desc: '1/3 chance a Pokemon making contact with this Pokemon will be poisoned. This effect does not happen if this Pokemon did not lose HP from the attack.',
			shortDesc: '1/3 chance a Pokemon making contact with this Pokemon will be poisoned.',
		},
	},
	poisonpuppeteer: {
		name: 'Poison Puppeteer',
		desc: 'If this Pokemon is a Pecharunt and poisons or badly poisons a target, the target also becomes confused.',
		shortDesc: 'Pecharunt: If this Pokemon poisons a target, the target also becomes confused.',
	},
	poisontouch: {
		name: 'Poison Touch',
		desc: "This Pokemon's contact moves have a 30% chance of poisoning. This effect comes after a move's inherent secondary effect chance.",
		shortDesc: "This Pokemon's contact moves have a 30% chance of poisoning.",
	},
	powerconstruct: {
		name: 'Power Construct',
		desc: 'If this Pokemon is a Zygarde in its 10% or 50% Forme, it changes to Complete Forme when it has 1/2 or less of its maximum HP at the end of the turn.',
		shortDesc: 'If Zygarde 10%/50%, changes to Complete if at 1/2 max HP or less at end of turn.',

		activate: ' You sense the presence of many!',
		transform: '[POKEMON] transformed into its Complete Forme!',
	},
	powerofalchemy: {
		name: 'Power of Alchemy',
		desc: "This Pokemon has Self Sufficient and Regenerator's effects. It copies a fainted ally's Ability while retaining both built-in effects until it switches out.",
		shortDesc: "Self Sufficient + Regenerator; copies a fainted ally's Ability and has both.",
		gen8: {
			desc: 'This Pokemon copies the Ability of an ally that faints. Abilities that cannot be copied are As One, Battle Bond, Comatose, Disguise, Flower Gift, Forecast, Gulp Missile, Hunger Switch, Ice Face, Illusion, Imposter, Multitype, Neutralizing Gas, Power Construct, Power of Alchemy, Receiver, RKS System, Schooling, Shields Down, Stance Change, Trace, Wonder Guard, and Zen Mode.',
		},
		gen7: {
			desc: 'This Pokemon copies the Ability of an ally that faints. Abilities that cannot be copied are Battle Bond, Comatose, Disguise, Flower Gift, Forecast, Illusion, Imposter, Multitype, Power Construct, Power of Alchemy, Receiver, RKS System, Schooling, Shields Down, Stance Change, Trace, Wonder Guard, and Zen Mode.',
		},

		changeAbility: '#receiver',
	},
	powerspot: {
		name: 'Power Spot',
		desc: "This Pokemon's allies have the power of their moves multiplied by 1.3. This affects Doom Desire and Future Sight, even if the user is not on the field.",
		shortDesc: "This Pokemon's allies have the power of their moves multiplied by 1.3.",
	},
	prankster: {
		name: 'Prankster',
		desc: "This Pokemon's non-damaging moves have their priority increased by 1. Opposing Dark-type Pokemon are immune to these moves, and any move called by these moves, if the resulting user of the move has this Ability.",
		shortDesc: "This Pokemon's Status moves have priority raised by 1, but Dark types are immune.",
		gen6: {
			desc: "This Pokemon's non-damaging moves have their priority increased by 1.",
			shortDesc: "This Pokemon's non-damaging moves have their priority increased by 1.",
		},
	},
	pressure: {
		name: 'Pressure',
		desc: "If this Pokemon is the target of an opposing Pokemon's move, that move loses one additional PP. Imprison, Snatch, and Tera Blast also lose one additional PP when used by an opposing Pokemon, but Sticky Web does not.",
		shortDesc: "If this Pokemon is the target of a foe's move, that move loses one additional PP.",
		gen8: {
			desc: "If this Pokemon is the target of an opposing Pokemon's move, that move loses one additional PP. Imprison and Snatch also lose one additional PP when used by an opposing Pokemon, but Sticky Web does not.",
		},
		gen5: {
			desc: "If this Pokemon is the target of an opposing Pokemon's move, that move loses one additional PP. Imprison and Snatch also lose one additional PP when used by an opposing Pokemon.",
		},
		gen4: {
			desc: "If this Pokemon is the target of another Pokemon's move, that move loses one additional PP.",
			shortDesc: 'If this Pokemon is the target of a move, that move loses one additional PP.',
		},

		start: '  [POKEMON] is exerting its pressure!',
	},
	primordialsea: {
		name: 'Primordial Sea',
		desc: 'On switch-in, the weather becomes Primordial Sea, which includes all the effects of Rain Dance and prevents damaging Fire-type moves from executing. This weather remains in effect until this Ability is no longer active for any Pokemon, or the weather is changed by the Delta Stream or Desolate Land Abilities.',
		shortDesc: 'On switch-in, heavy rain begins until this Ability is not active in battle.',
	},
	prismarmor: {
		name: 'Prism Armor',
		shortDesc: 'Takes 0.8x damage from attacks; super-effective hits are also 0.75x.',
	},
	ironwill: {
		name: 'Iron Will',
		desc: 'Prism Armor + Second Wind + Self Sufficient + Whiplash. Raises the critical-hit rate by one stage and strengthens tail moves by 50%.',
		shortDesc: 'Prism Armor + Second Wind + Self Sufficient + Whiplash.',
	},
	breakwater: {
		name: 'Breakwater',
		desc: "Full Propeller Tail: moves cannot be redirected and Speed doubles on Water Surface, Underwater and Midnight Zone. Once per switch-in, a directly selected non-pivot physical Water move that deals opposing HP damage clears entry hazards from this Pokemon's side. Flip Turn, substitutes, misses, protection, called and future attacks do not trigger it. The allowance is spent only when hazards are cleared.",
		shortDesc:
			'Propeller Tail; once per entry, direct non-pivot physical Water HP damage clears own hazards.',
	},
	propellertail: {
		name: 'Propeller Tail',
		desc: 'Moves cannot be redirected. Speed is doubled on Water Surface, Underwater, and Midnight Zone fields.',
		shortDesc: 'Blocks redirection; doubles Speed on Water Surface, Underwater, and Midnight Zone.',
	},
	protean: {
		name: 'Protean',
		desc: "This Pokemon's type changes to match the type of the move it is about to use. This effect comes after all effects that change a move's type. This effect can only happen once per switch-in, and only if this Pokemon is not Terastallized.",
		shortDesc: "This Pokemon's type changes to the type of the move it is using. Once per switch-in.",
		gen8: {
			desc: "This Pokemon's type changes to match the type of the move it is about to use. This effect comes after all effects that change a move's type.",
			shortDesc: "This Pokemon's type changes to match the type of the move it is about to use.",
		},
	},
	sunweaver: {
		name: 'Sunweaver',
		shortDesc: 'Swarm + Chlorophyll. Boosts Bug attacks at low HP. Doubles Speed in sun or Flower Garden stages 4-5.',
		desc: 'Swarm boosts Bug attacks by 50% at 1/3 HP or less and retains its field bonuses. Chlorophyll doubles Speed in sunlight or Flower Garden stages 4-5. These Speed bonuses do not stack.',
	},
	wingedwraith: {
		name: 'Winged Wraith',
		desc: "This Pokemon has the effects of Inner Focus and Infiltrator.",
		shortDesc: 'Inner Focus + Infiltrator.',
	},
	zprotean: {
		name: 'Z Protean',
		desc: "Before each attack other than Struggle, this Pokemon changes to the move's type and gains STAB. Starter Eevee takes the matching evolution's appearance. After Terastallizing, its attacks still gain STAB and its Tera typing stays in effect.",
		shortDesc: 'Before each attack, changes type and battle sprite to match its move.',
	},
	protosynthesis: {
		name: 'Protosynthesis',
		desc: "If Sunny Day is active or this Pokemon uses a held Booster Energy, this Pokemon's highest stat is multiplied by 1.3, or by 1.5 if the highest stat is Speed. Stat stage changes are considered at the time this Ability activates. If multiple stats are tied, Attack, Defense, Special Attack, Special Defense, and Speed are prioritized in that order. If this effect was started by Sunny Day, a held Booster Energy will not activate and the effect ends when Sunny Day is no longer active. If this effect was started by a held Booster Energy, it ends when this Pokemon is no longer active.",
		shortDesc: 'Sunny Day active or Booster Energy used: highest stat is 1.3x, or 1.5x if Speed.',

		activate: " The harsh sunlight activated [POKEMON]'s Protosynthesis!",
		activateFromItem: '  [POKEMON] used its Booster Energy to activate Protosynthesis!',
		start: "  [POKEMON]'s [STAT] was heightened!",
		end: " The effects of [POKEMON]'s Protosynthesis wore off!",
	},
	psychicsurge: {
		name: 'Psychic Surge',
		shortDesc: 'On switch-in, this Pokemon summons Psychic Terrain.',
	},
	punkrock: {
		name: 'Punk Rock',
		desc: "This Pokemon's sound-based moves have their power multiplied by 1.3. This Pokemon takes halved damage from sound-based moves.",
		shortDesc: 'This Pokemon receives 1/2 damage from sound moves. Its own have 1.3x power.',
	},
	purepower: {
		name: 'Pure Power',
		shortDesc: "This Pokemon's Attack is doubled.",
	},
	purifyingsalt: {
		name: 'Purifying Salt',
		desc: "This Pokemon cannot become affected by a non-volatile status condition or Yawn. If a Pokemon uses a Ghost-type attack against this Pokemon, that Pokemon's offensive stat is halved when calculating the damage to this Pokemon.",
		shortDesc: "Ghost damage to this Pokemon dealt with a halved offensive stat; can't be statused.",
	},
	paradoxengine: {
		name: 'Paradox Engine',
		desc: 'Speed and Fighting/Electric power rise 30% in their conditions. Speed increases by 30% in sun or Electric Terrain; Fighting- and Electric-type moves gain 30% power.',
		shortDesc: 'Speed and Fighting/Electric power rise 30% in their conditions.',
	},
	quarkdrive: {
		name: 'Quark Drive',
		desc: "If Electric Terrain is active or this Pokemon uses a held Booster Energy, this Pokemon's highest stat is multiplied by 1.3, or by 1.5 if the highest stat is Speed. Stat stage changes are considered at the time this Ability activates. If multiple stats are tied, Attack, Defense, Special Attack, Special Defense, and Speed are prioritized in that order. If this effect was started by Electric Terrain, a held Booster Energy will not activate and the effect ends when Electric Terrain is no longer active. If this effect was started by a held Booster Energy, it ends when this Pokemon is no longer active.",
		shortDesc:
			'Electric Terrain active or Booster Energy used: highest stat is 1.3x, or 1.5x if Speed.',

		activate: " The Electric Terrain activated [POKEMON]'s Quark Drive!",
		activateFromItem: '  [POKEMON] used its Booster Energy to activate its Quark Drive!',
		start: "  [POKEMON]'s [STAT] was heightened!",
		end: " The effects of [POKEMON]'s Quark Drive wore off!",
	},
	queenlymajesty: {
		name: 'Queenly Majesty',
		desc: 'Priority moves used by opposing Pokemon targeting this Pokemon or its allies are prevented from having an effect.',
		shortDesc: 'This Pokemon and its allies are protected from opposing priority moves.',

		block: '#damp',
	},
	quickdraw: {
		name: 'Quick Draw',
		shortDesc:
			'This Pokemon has a 30% chance to move first in its priority bracket with attacking moves.',

		activate: ' Quick Draw made [POKEMON] move faster!',
	},
	quickfeet: {
		name: 'Quick Feet',
		desc: 'If this Pokemon has a non-volatile status condition, its Speed is multiplied by 1.5. This Pokemon ignores the paralysis effect of halving Speed.',
		shortDesc: 'If this Pokemon is statused, its Speed is 1.5x; ignores Speed drop from paralysis.',
		gen6: {
			desc: 'If this Pokemon has a non-volatile status condition, its Speed is multiplied by 1.5. This Pokemon ignores the paralysis effect of quartering Speed.',
		},
	},
	raindish: {
		name: 'Rain Dish',
		desc: 'If Rain Dance is active, this Pokemon restores 1/16 of its maximum HP, rounded down, at the end of each turn. This effect is prevented if this Pokemon is holding a Utility Umbrella.',
		shortDesc: 'If Rain Dance is active, this Pokemon heals 1/16 of its max HP each turn.',
		gen7: {
			desc: 'If Rain Dance is active, this Pokemon restores 1/16 of its maximum HP, rounded down, at the end of each turn.',
		},
	},
	rattled: {
		name: 'Rattled',
		desc: "This Pokemon's Speed is raised by 1 stage if hit by a Bug-, Dark-, or Ghost-type attack, or if an opposing Pokemon affected this Pokemon with the Intimidate Ability.",
		shortDesc:
			'Speed is raised 1 stage if hit by a Bug-, Dark-, or Ghost-type attack, or Intimidated.',
		gen7: {
			desc: "This Pokemon's Speed is raised by 1 stage if hit by a Bug-, Dark-, or Ghost-type attack.",
			shortDesc:
				"This Pokemon's Speed is raised 1 stage if hit by a Bug-, Dark-, or Ghost-type attack.",
		},
	},
	receiver: {
		name: 'Receiver',
		desc: 'This Pokemon copies the Ability of an ally that faints. Abilities that cannot be copied are As One, Battle Bond, Comatose, Commander, Disguise, Embody Aspect, Flower Gift, Forecast, Hunger Switch, Ice Face, Illusion, Imposter, Multitype, Neutralizing Gas, Poison Puppeteer, Power Construct, Power of Alchemy, Protosynthesis, Quark Drive, Receiver, RKS System, Schooling, Shields Down, Stance Change, Tera Shell, Tera Shift, Teraform Zero, Trace, Wonder Guard, Zen Mode, and Zero to Hero.',
		shortDesc: 'This Pokemon copies the Ability of an ally that faints.',
		gen8: {
			desc: 'This Pokemon copies the Ability of an ally that faints. Abilities that cannot be copied are As One, Battle Bond, Comatose, Disguise, Flower Gift, Forecast, Gulp Missile, Hunger Switch, Ice Face, Illusion, Imposter, Multitype, Neutralizing Gas, Power Construct, Power of Alchemy, Receiver, RKS System, Schooling, Shields Down, Stance Change, Trace, Wonder Guard, and Zen Mode.',
		},
		gen7: {
			desc: 'This Pokemon copies the Ability of an ally that faints. Abilities that cannot be copied are Battle Bond, Comatose, Disguise, Flower Gift, Forecast, Illusion, Imposter, Multitype, Power Construct, Power of Alchemy, Receiver, RKS System, Schooling, Shields Down, Stance Change, Trace, Wonder Guard, and Zen Mode.',
		},

		changeAbility: "  [SOURCE]'s [ABILITY] was taken over!",
	},
	reckless: {
		name: 'Reckless',
		desc: "This Pokemon's attacks with recoil or crash damage have their power multiplied by 1.2. Does not affect Struggle.",
		shortDesc: "This Pokemon's attacks with recoil or crash damage have 1.2x power; not Struggle.",
	},
	refrigerate: {
		name: 'Refrigerate',
		desc: "This Pokemon's Normal-type moves become Ice-type moves and have their power multiplied by 1.2. This effect comes after other effects that change a move's type, but before Ion Deluge and Electrify's effects.",
		shortDesc: "This Pokemon's Normal-type moves become Ice type and have 1.2x power.",
		gen6: {
			desc: "This Pokemon's Normal-type moves become Ice-type moves and have their power multiplied by 1.3. This effect comes after other effects that change a move's type, but before Ion Deluge and Electrify's effects.",
			shortDesc: "This Pokemon's Normal-type moves become Ice type and have 1.3x power.",
		},
	},
	regenerator: {
		name: 'Regenerator',
		shortDesc: 'This Pokemon restores 1/3 of its maximum HP, rounded down, when it switches out.',
	},
	ripen: {
		name: 'Ripen',
		desc: 'When this Pokemon eats certain Berries, the effects are doubled. Berries that restore HP or PP have the amount doubled, Berries that raise stat stages have the amount doubled, Berries that halve damage taken quarter it instead, and a Jaboca Berry or Rowap Berry has the attacker lose 1/4 of its maximum HP, rounded down.',
		shortDesc: 'When this Pokemon eats certain Berries, the effects are doubled.',
	},
	rivalry: {
		name: 'Rivalry',
		desc: "This Pokemon's attacks have their power multiplied by 1.25 against targets of the same gender or multiplied by 0.75 against targets of the opposite gender. There is no modifier if either this Pokemon or the target is genderless.",
		shortDesc: "This Pokemon's attacks do 1.25x on same gender targets; 0.75x on opposite gender.",
	},
	rkssystem: {
		name: 'RKS System',
		desc: "If this Pokemon is Silvally, it gains the custom effects tied to its held Memory, even if its current form does not match that Memory, and restores 1/16 of its maximum HP at the end of each turn. Silvally without a Memory uses Scrappy's effect instead.",
		shortDesc: 'Silvally gains its Memory effects and heals 1/16; no Memory gives Scrappy.',
	},
	rockhead: {
		name: 'Rock Head',
		desc: 'This Pokemon does not take recoil damage, except Struggle. Does not affect Life Orb damage or crash damage.',
		shortDesc: 'This Pokemon does not take recoil damage besides Struggle/Life Orb/crash damage.',
		gen3: {
			desc: 'This Pokemon does not take recoil damage, except Struggle. Does not affect crash damage.',
			shortDesc: 'This Pokemon does not take recoil damage besides Struggle and crash damage.',
		},
	},
	rockypayload: {
		name: 'Rocky Payload',
		desc: 'Rock attacks use 1.5× Attack or Special Attack, increased to 2× on Mountain.',
		shortDesc: 'Rock attacks use 1.5× Attack or Sp. Atk, or 2× on Mountain.',
	},
	roughskin: {
		name: 'Rough Skin',
		desc: 'Pokemon making contact with this Pokemon lose 1/8 of their maximum HP, rounded down.',
		shortDesc: 'Pokemon making contact with this Pokemon lose 1/8 of their max HP.',
		gen4: {
			desc: 'Pokemon making contact with this Pokemon lose 1/8 of their maximum HP, rounded down. This effect does not happen if this Pokemon did not lose HP from the attack.',
		},
		gen3: {
			desc: 'Pokemon making contact with this Pokemon lose 1/16 of their maximum HP, rounded down. This effect does not happen if this Pokemon did not lose HP from the attack.',
			shortDesc: 'Pokemon making contact with this Pokemon lose 1/16 of their max HP.',
		},

		damage: '  [POKEMON] was hurt!',
	},
	roughscale: {
		name: 'Rough Scale',
		desc: "This Pokemon has Rough Skin and Tough Claws' effects.",
		shortDesc: 'Rough Skin + Tough Claws.',
	},
	caverndrake: {
		name: 'Cavern Drake',
		desc: November16BalanceDescriptions.caverndrake.desc,
		shortDesc: November16BalanceDescriptions.caverndrake.shortDesc,
	},
	runaway: {
		name: 'Run Away',
		desc: 'This Pokemon can switch out despite trapping moves and abilities. It is also ignored by entry hazards when it switches in, including Spikes, Stealth Rock, Sticky Web, Toxic Spikes, and their field variants.',
		shortDesc: 'Can escape trapping; immune to entry hazards.',
	},
	sandforce: {
		name: 'Sand Force',
		desc: "If Sandstorm is active, this Pokemon's Ground-, Rock-, and Steel-type attacks have their power multiplied by 1.3. This Pokemon takes no damage from Sandstorm.",
		shortDesc: "This Pokemon's Ground/Rock/Steel attacks do 1.3x in Sandstorm; immunity to it.",
	},
	sandrush: {
		name: 'Sand Rush',
		desc: "If Sandstorm is active, this Pokemon's Speed is doubled. This Pokemon takes no damage from Sandstorm.",
		shortDesc: "If Sandstorm is active, this Pokemon's Speed is doubled; immunity to Sandstorm.",
	},
	solarrush: {
		name: 'Solar Rush',
		desc: "This Pokemon has Sand Rush and Chlorophyll's effects.",
		shortDesc: 'Sand Rush + Chlorophyll.',
	},
	sandspit: {
		name: 'Sand Spit',
		shortDesc: 'When this Pokemon is hit by an attack, the effect of Sandstorm begins.',
		gen8: {
			desc: 'When this Pokemon is hit by an attack, the effect of Sandstorm begins. This effect comes after the effects of Max and G-Max Moves.',
		},
	},
	sandstream: {
		name: 'Sand Stream',
		shortDesc: 'On switch-in, this Pokemon summons Sandstorm.',
	},
	sandveil: {
		name: 'Sand Veil',
		desc: 'If Sandstorm is active, the accuracy of moves used against this Pokemon is multiplied by 0.8. This Pokemon takes no damage from Sandstorm.',
		shortDesc: "If Sandstorm is active, this Pokemon's evasiveness is 1.25x; immunity to Sandstorm.",
	},
	safeharbor: {
		name: 'Safe Harbor',
		desc: 'Ice Body + Water Absorb + Hydration. Absorbs Water attacks, heals under icy weather/fields, and cures status in rain or water fields. Ice attacks are not absorbed.',
		shortDesc: 'Ice Body + Water Absorb + Hydration.',
	},
	seablessing: {
		name: 'Sea Blessing',
		desc: "This Pokemon's Defense and Special Defense are 1.5x. On entry, it and adjacent allies heal 1/4 max HP, and it gains Aqua Ring. It has Water Veil and Rain Dish.",
		shortDesc: '1.5x Def/SpD; entry heals self/allies 1/4; Water Veil + Rain Dish.',
	},
	sapsipper: {
		name: 'Sap Sipper',
		desc: 'This Pokemon is immune to Grass-type moves and raises its Attack and Special Attack by 1 stage when hit by a Grass-type move. Grass moves from an ally also raise both stats. Grassy and Forest fields restore HP each turn.',
		shortDesc: 'Grass moves raise Attack and Sp. Atk by 1; Grass immunity.',
	},
	schooling: {
		name: 'Schooling',
		desc: "A level 20 or higher Wishiwashi changes to School Form above 1/4 maximum HP. Underwater and Midnight Zone force School Form; Water Surface and Murkwater force it while grounded. It returns to Solo Form at or below 1/4 maximum HP otherwise. While in School Form, it has Hydra Bond, Self Repair, and Mold Breaker's effects.",
		shortDesc:
			'Changes form by HP and water terrain; School: Hydra Bond + Self Repair + Mold Breaker.',

		transform: '[POKEMON] formed a school!',
		transformEnd: '[POKEMON] stopped schooling!',
	},
	seviischooling: {
		name: 'Sevii Schooling',
		desc: "Changes Wishiwashi into its Ghost-type Sevii form, or Ghost/Dragon Sevii Schooling form at level 20 or higher above 1/4 maximum HP. Underwater and Midnight Zone force School Form; Water Surface and Murkwater force it while grounded. The School Form has Hydra Bond, Self Repair, and Mold Breaker's effects.",
		shortDesc: 'Changes Wishiwashi to Sevii form; School: Hydra Bond + Self Repair + Mold Breaker.',
		transform: '[POKEMON] formed a Sevii school!',
		transformEnd: '[POKEMON] stopped schooling!',
	},
	toxicsink: {
		name: 'Toxic Sink',
		desc: 'This Pokemon has Effect Spore and Invigorate. It redirects and absorbs Poison-type moves, raising its Attack and Special Attack by 1.',
		shortDesc: 'Effect Spore + Invigorate; absorbs Poison moves for +1 Atk/SpA.',
	},
	scrappy: {
		name: 'Scrappy',
		desc: 'This Pokemon can hit Ghost types with Normal- and Fighting-type moves. This Pokemon is immune to the effect of the Intimidate Ability.',
		shortDesc: 'Fighting, Normal moves hit Ghost. Immune to Intimidate.',
		gen7: {
			desc: 'This Pokemon can hit Ghost types with Normal- and Fighting-type moves.',
			shortDesc: 'This Pokemon can hit Ghost types with Normal- and Fighting-type moves.',
		},
	},
	screencleaner: {
		name: 'Screen Cleaner',
		shortDesc:
			'On switch-in, the effects of Aurora Veil, Light Screen, and Reflect end for both sides.',
	},
	seedsower: {
		name: 'Seed Sower',
		shortDesc: 'When this Pokemon is hit by an attack, the effect of Grassy Terrain begins.',
	},
	serenegrace: {
		name: 'Serene Grace',
		desc: "This Pokemon's moves have their secondary effect chance doubled. This effect stacks with the Rainbow effect, except for secondary effects that cause the target to flinch.",
		shortDesc: "This Pokemon's moves have their secondary effect chance doubled.",
		gen4: {
			desc: "This Pokemon's moves have their secondary effect chance doubled.",
		},
	},
	seasonalstride: {
		name: 'Seasonal Stride',
		desc: "Only Stomp changes to the seasonal form's primary type, with no extra power bonus. At turn end, rain selects Spring, sun Summer, sand Autumn, and hail or snow Winter. Clear weather keeps the current season. Changing season carries the selected ability slot across forms.",
		shortDesc: "Overcoat. Stomp matches the seasonal form's primary type. Weather changes season.",
	},
	shadowshield: {
		name: 'Shadow Shield',
		desc: November16BalanceDescriptions.shadowshield.desc,
		shortDesc: November16BalanceDescriptions.shadowshield.shortDesc,
	},
	voidcraft: {
		name: 'Void Craft',
		desc: November16BalanceDescriptions.voidcraft.desc,
		shortDesc: November16BalanceDescriptions.voidcraft.shortDesc,
	},
	shadowtag: {
		name: 'Shadow Tag',
		desc: "Prevents opposing Pokemon from choosing to switch out, unless they are holding a Shed Shell, are a Ghost type, or also have this Ability. On Haunted Field, it reveals foes' held items on entry. This Ability cannot be suppressed.",
		shortDesc: 'Traps adjacent foes.',
		gen6: {
			desc: 'Prevents adjacent opposing Pokemon from choosing to switch out, unless they are holding a Shed Shell, are a Ghost type, or also have this Ability.',
			shortDesc:
				'Prevents adjacent foes from choosing to switch unless they also have this Ability.',
		},
		gen5: {
			desc: 'Prevents adjacent opposing Pokemon from choosing to switch out, unless they are holding a Shed Shell or also have this Ability.',
		},
		gen4: {
			desc: 'Prevents opposing Pokemon from choosing to switch out, unless they are holding a Shed Shell or also have this Ability.',
			shortDesc: 'Prevents foes from choosing to switch unless they also have this Ability.',
		},
		gen3: {
			desc: 'Prevents opposing Pokemon from choosing to switch out.',
			shortDesc: 'Prevents opposing Pokemon from choosing to switch out.',
		},
	},
	sharpness: {
		name: 'Sharpness',
		shortDesc: "This Pokemon's slicing moves have their power multiplied by 1.5.",
	},
	blademastery: {
		name: 'Blade Mastery',
		desc: 'This Pokemon has Sharpness and Super Luck. Below half HP, its slicing moves have +1 priority.',
		shortDesc: 'Sharpness + Super Luck; below half HP, slicing moves gain +1 priority.',
	},
	shedskin: {
		name: 'Shed Skin',
		desc: "At turn end, if statused, affected by a listed ailment, negatively boosted or at half HP or less, has a 50% chance to heal 1/4 max HP, cure status, clear negative stages and remove Attract, confusion, Curse, Disable, Encore, Heal Block, Leech Seed, Nightmare, Perish Song, Taunt, Torment and Yawn. On Dragon's Den, activation is guaranteed but only cures status and heals, then raises Speed and its higher attacking stat by 1 each and lowers both defenses by 1.",
		shortDesc: "50% end-turn cure/reset and 1/4 heal; Dragon's Den changes the effect.",
	},
	sheerforce: {
		name: 'Sheer Force',
		desc: "This Pokemon's attacks with secondary effects have their power multiplied by 1.3, but the secondary effects are removed. If a secondary effect was removed, it also removes the user's Life Orb recoil and Shell Bell recovery, and prevents the target's Anger Shell, Berserk, Color Change, Emergency Exit, Pickpocket, Wimp Out, Red Card, Eject Button, Kee Berry, and Maranga Berry from activating.",
		shortDesc:
			"This Pokemon's attacks with secondary effects have 1.3x power; nullifies the effects.",
		gen8: {
			desc: "This Pokemon's attacks with secondary effects have their power multiplied by 1.3, but the secondary effects are removed. If a secondary effect was removed, it also removes the user's Life Orb recoil and Shell Bell recovery, and prevents the target's Berserk, Color Change, Emergency Exit, Pickpocket, Wimp Out, Red Card, Eject Button, Kee Berry, and Maranga Berry from activating.",
		},
		gen6: {
			desc: "This Pokemon's attacks with secondary effects have their power multiplied by 1.3, but the secondary effects are removed. If a secondary effect was removed, it also removes the user's Life Orb recoil and Shell Bell recovery, and prevents the target's Color Change, Pickpocket, Red Card, Eject Button, Kee Berry, and Maranga Berry from activating.",
		},
		gen5: {
			desc: "This Pokemon's attacks with secondary effects have their power multiplied by 1.3, but the secondary effects are removed. If a secondary effect was removed, it also removes the user's Life Orb recoil and Shell Bell recovery, and prevents the target's Color Change, Pickpocket, Red Card, and Eject Button from activating.",
		},
	},
	shellarmor: {
		name: 'Shell Armor',
		desc: "This Pokemon cannot be struck by critical hits and takes 0.8x damage from attacks. In Fairy Tale or Dragon's Den, it gains 1 Defense on entry; opposing stat drops give +2 Sp. Def.",
		shortDesc: 'No critical hits; takes 0.8x damage; field +1 Def; stat drops give +2 SpD.',
	},
	voidhex: {
		name: 'Void Hex',
		desc: 'Prankster + Cursed Body. Once per switch-in, a directly selected damaging Ghost move that removes HP from a surviving opponent traps that opponent through the following turn. Later hits do not refresh the trap; it ends when this Pokemon leaves. Ghost types, Shed Shell and normal pivot escapes still work. Misses, protection, substitutes, spread, called, future and residual damage do not trigger the trap. Cursed Body can disable incoming attacks (guaranteed on Haunted Field, disabled on Holy Field) and curses all foes when this Pokemon faints. No Shadow Tag trapping, damage reduction or item reveal.',
		shortDesc:
			'Prankster + Cursed Body; once per entry, a Ghost HP hit traps one foe through next turn.',
	},
	slowclamp: {
		name: 'Slow Clamp',
		desc: 'Shell Armor + Own Tempo + Analytic + Sweet Veil. Prevents critical hits and confusion, boosts attacks used after other active Pokemon move, and protects this Pokemon and allies from sleep.',
		shortDesc: 'Shell Armor + Own Tempo + Analytic + Sweet Veil.',
	},
	shielddust: {
		name: 'Shield Dust',
		desc: "This Pokemon is not affected by the secondary effect of another Pokemon's attack. Attacks with secondary effects that are prevented include those with a chance (even 100%) to paralyze, sleep, freeze, burn, poison, confuse, cause this Pokemon to flinch, cause this Pokemon's stat stages to be lowered, as well as Anchor Shot, Eerie Spell, Fling, Psychic Noise, Salt Cure, Spirit Shackle, Syrup Bomb, and Throat Chop. The effect of Sparkling Aria is prevented if this Pokemon is the only target. Secondary effects added by King's Rock, Razor Fang, and the Poison Touch, Stench, and Toxic Chain Abilities are also prevented against this Pokemon.",
		shortDesc: "This Pokemon is not affected by the secondary effect of another Pokemon's attack.",
		gen8: {
			desc: "This Pokemon is not affected by the secondary effect of another Pokemon's attack. Attacks with secondary effects that are prevented include those with a chance (even 100%) to paralyze, sleep, freeze, burn, poison, confuse, cause this Pokemon to flinch, cause this Pokemon's stat stages to be lowered, as well as Anchor Shot, Eerie Spell, Fling, Spirit Shackle, and Throat Chop. The effect of Sparkling Aria is prevented if this Pokemon is the only target. Secondary effects added by King's Rock, Razor Fang, and the Poison Touch and Stench Abilities are also prevented against this Pokemon.",
		},
		gen7: {
			desc: "This Pokemon is not affected by the secondary effect of another Pokemon's attack. Attacks with secondary effects that are prevented include those with a chance (even 100%) to paralyze, sleep, freeze, burn, poison, confuse, cause this Pokemon to flinch, cause this Pokemon's stat stages to be lowered, as well as Anchor Shot, Fling, Spirit Shackle, and Throat Chop. The effect of Sparkling Aria is prevented if this Pokemon is the only target. Secondary effects added by King's Rock, Razor Fang, and the Poison Touch and Stench Abilities are also prevented against this Pokemon.",
		},
		gen6: {
			desc: "This Pokemon is not affected by the secondary effect of another Pokemon's attack. Attacks with secondary effects that are prevented include those with a chance (even 100%) to paralyze, sleep, freeze, burn, poison, confuse, cause this Pokemon to flinch, cause this Pokemon's stat stages to be lowered, and Fling. Secondary effects added by King's Rock, Razor Fang, and the Poison Touch and Stench Abilities are also prevented against this Pokemon.",
		},
		gen4: {
			desc: "This Pokemon is not affected by the secondary effect of another Pokemon's attack. Attacks with secondary effects that are prevented include those with a chance (even 100%) to paralyze, sleep, freeze, burn, poison, confuse, cause this Pokemon to flinch, cause this Pokemon's stat stages to be lowered, and Fling. Secondary effects added by King's Rock and Razor Fang are also prevented against this Pokemon.",
		},
		gen3: {
			desc: "This Pokemon is not affected by the secondary effect of another Pokemon's attack. Attacks with secondary effects that are prevented include those with a chance (even 100%) to paralyze, sleep, freeze, burn, poison, confuse, cause this Pokemon to flinch, or cause this Pokemon's stat stages to be lowered. The secondary effect added by King's Rock is also prevented against this Pokemon.",
		},
	},
	starboxer: {
		name: 'Star Boxer',
		desc: 'Eligible punching moves hit four times at 40% damage per hit, without changing base power. Secondary and self effects occur once after the sequence. Contact and ordinary draining occur per hit; the sequence stops when the user or target faints and never retargets.',
		shortDesc: 'Punches hit 4 times at 40% damage; secondary/self effects once after the sequence.',
	},
	shieldsdown: {
		name: 'Shields Down',
		desc: "If this Pokemon is a Minior, it changes to its Core forme if it has 1/2 or less of its maximum HP, and changes to Meteor Form if it has more than 1/2 its maximum HP. This check is done on switch-in and at the end of each turn. While in its Meteor Form, it cannot become affected by a non-volatile status condition or Yawn. This Pokemon also has Shell Armor, Self Repair, and Crumbling Shell's effects.",
		shortDesc: 'Form changes at 1/2 HP; Shell Armor + Self Repair + Crumbling Shell.',

		transform: 'Shields Down deactivated!\n([POKEMON] shielded itself.)',
		transformEnd: 'Shields Down activated!\n([POKEMON] stopped shielding itself.)',
	},
	simple: {
		name: 'Simple',
		shortDesc: "Doubles stat changes except positive field and Seed boosts or Z-Power.",
		gen7: {
			desc: "When one of this Pokemon's stat stages is raised or lowered, the amount is doubled. This Ability does not affect stat stage increases received from Z-Power effects that happen before a Status Z-Move is used.",
		},
		gen6: {
			desc: "When one of this Pokemon's stat stages is raised or lowered, the amount is doubled.",
		},
		gen4: {
			desc: "This Pokemon's stat stages are considered doubled during stat calculations. A stat stage cannot be considered more than 6 or less than -6.",
			shortDesc: "This Pokemon's stat stages are considered doubled during stat calculations.",
		},
	},
	skilllink: {
		name: 'Skill Link',
		desc: "This Pokemon's multi-hit attacks always hit the maximum number of times and have 1.5x power. Triple Kick and Triple Axel do not check accuracy for the second and third hits.",
		shortDesc: 'Multi-hit attacks always hit max times and have 1.5x power.',
		gen7: {
			desc: "This Pokemon's multi-hit attacks always hit the maximum number of times. Triple Kick does not check accuracy for the second and third hits.",
		},
		gen4: {
			desc: "This Pokemon's multi-hit attacks always hit the maximum number of times. Does not affect Triple Kick.",
		},
	},
	slowstart: {
		name: 'Slow Start',
		desc: "On switch-in, this Pokemon's Attack is 0.65x and Speed is 0.5x for 3 turns, and its Defense is doubled. On Holy Field, the Attack and Speed drops are removed and its Defense is 1.5x instead.",
		shortDesc: '3 turns: Atk 0.65x, Spe 0.5x, Def 2x; Holy removes drops and gives Def 1.5x.',
		gen7: {
			desc: "On switch-in, this Pokemon's Attack and Speed are halved for 5 turns. During the effect, if this Pokemon uses a generic Z-Move based on a special move, its Special Attack is halved during damage calculation.",
		},
		gen6: {
			desc: "On switch-in, this Pokemon's Attack and Speed are halved for 5 turns.",
		},

		start: "  [POKEMON] can't get it going!",
		end: '  [POKEMON] finally got its act together!',
	},
	slushrush: {
		name: 'Slush Rush',
		shortDesc: "If Snow is active, this Pokemon's Speed is doubled.",
		gen8: {
			shortDesc: "If Hail is active, this Pokemon's Speed is doubled.",
		},
	},
	sniper: {
		name: 'Sniper',
		desc: 'This Pokemon gains 1 Accuracy on entry. Its critical hits deal 2.25x damage instead of 1.5x.',
		shortDesc: '+1 Accuracy on entry; critical hits deal 2.25x damage.',
	},
	webassassin: {
		name: 'Web Assassin',
		desc: "This Pokemon's Speed is doubled and cannot be lowered. This Pokemon has Sniper's effect. Its attacks are always critical hits against targets that are poisoned or have lowered Speed.",
		shortDesc:
			'Speed doubled and cannot drop; Sniper; always crits poisoned or Speed-lowered targets.',
	},
	snowcloak: {
		name: 'Snow Cloak',
		desc: 'If Snow is active, the accuracy of moves used against this Pokemon is multiplied by 0.8.',
		shortDesc: "If Snow is active, this Pokemon's evasiveness is 1.25x.",
		gen8: {
			desc: 'If Hail is active, the accuracy of moves used against this Pokemon is multiplied by 0.8. This Pokemon takes no damage from Hail.',
			shortDesc: "If Hail is active, this Pokemon's evasiveness is 1.25x; immunity to Hail.",
		},
	},
	snowwarning: {
		name: 'Snow Warning',
		shortDesc: 'On switch-in, this Pokemon summons Hail.',
		gen8: {
			shortDesc: 'On switch-in, this Pokemon summons Hail.',
		},
	},
	solarpower: {
		name: 'Solar Power',
		desc: "If Sunny Day is active, this Pokemon's Special Attack is multiplied by 1.5 and it loses 1/8 of its maximum HP, rounded down, at the end of each turn. These effects are prevented if the Pokemon is holding a Utility Umbrella.",
		shortDesc: "If Sunny Day is active, this Pokemon's Sp. Atk is 1.5x; loses 1/8 max HP per turn.",
		gen7: {
			desc: "If Sunny Day is active, this Pokemon's Special Attack is multiplied by 1.5 and it loses 1/8 of its maximum HP, rounded down, at the end of each turn.",
		},
	},
	solarrecharge: {
		name: 'Solar Recharge',
		desc: "This Pokemon's Fire-type moves have STAB. It is immune to Fire-type moves and restores 1/4 of its maximum HP when hit by one. In Sun, it restores 1/8 of its maximum HP at the end of each turn.",
		shortDesc: 'Fire STAB; Fire immunity heals 1/4; heals 1/8 each turn in Sun.',
	},
	solidrock: {
		name: 'Solid Rock',
		shortDesc: November16BalanceDescriptions.solidrock.shortDesc,
	},
	soulheart: {
		name: 'Soul-Heart',
		shortDesc: '+1 Sp. Atk on a faint; also +2 Sp. Def on Misty/Rainbow Field.',
	},
	soundproof: {
		name: 'Soundproof',
		shortDesc: 'This Pokemon is immune to sound-based moves, unless it used the move.',
		gen7: {
			shortDesc: 'This Pokemon is immune to sound-based moves, including Heal Bell.',
		},
		gen5: {
			shortDesc: 'This Pokemon is immune to sound-based moves, except Heal Bell.',
		},
		gen4: {
			shortDesc: 'This Pokemon is immune to sound-based moves, including Heal Bell.',
		},
	},
	conductivity: {
		name: 'Conductivity',
		desc: 'This Pokemon is immune to sound-based moves. Its Electric-type moves hit Steel-type Pokemon super effectively.',
		shortDesc: 'Sound immunity; Electric moves hit Steel super effectively.',
	},
	solaridol: {
		name: 'Solar Idol',
		desc: "This Pokemon has Levitate's Ground immunity. Its Fire-type moves have 1.5x power, its Attack is 1.5x during sun, and Grass-type attacks are resisted.",
		shortDesc: 'Levitate; Fire power 1.5x; Attack 1.5x in sun; resists Grass.',
	},
	lunaridol: {
		name: 'Lunar Idol',
		desc: "This Pokemon has Levitate's Ground immunity and is immune to hail damage. Its Ice-type moves have 1.5x power, and its Special Attack is 1.5x during hail or snow.",
		shortDesc: 'Levitate; immune to hail; Ice power 1.5x; Sp. Atk 1.5x in hail/snow.',
	},
	royaldecree: {
		name: 'Royal Decree',
		desc: "On entry, all active Pokemon's stat stages are reset to 0, except Pokemon on a side protected by Safeguard, and Reflect, Light Screen, and Aurora Veil are removed from both sides. While it is active, Reflect, Light Screen, and Aurora Veil cannot be created, enemy stat boosts fail, enemy-caused stat drops fail, and charge moves fire immediately. Its own self-inflicted stat drops still work. Neutralization disables these Royal Decree effects while active. If Neutralization is already active on entry, the stat and screen reset does not happen; it does not happen later when Neutralization leaves. The Royal Decree or Empress holder may gain its own self-caused stat boosts and pay its own move-induced stat drops. Opponent-caused changes and changes to other Pokemon retain the restrictions.",
		shortDesc:
			'Haze/screen clear; Safeguard blocks reset; blocks setup/screens; skips charge turns. Allows holder self boosts and move costs.',
	},
	empress: {
		name: 'Empress',
		desc: "Blocks opposing priority moves aimed at it or its allies. Attacks deal 1.5x damage on Fairy Tale, or on Chessboard unless it has the Queen role. On entry, all active Pokemon's stat stages are reset to 0, except Pokemon on a side protected by Safeguard, and Reflect, Light Screen, and Aurora Veil are removed from both sides. While it is active, Reflect, Light Screen, and Aurora Veil cannot be created, enemy stat boosts fail, enemy-caused stat drops fail, and charge moves fire immediately. Its own self-inflicted stat drops still work. Neutralization disables these Royal Decree effects while active. If Neutralization is already active on entry, the stat and screen reset does not happen; it does not happen later when Neutralization leaves. Fighting moves receive normal STAB. Its Fairy typing adds no Poison or Steel weakness. On Chessboard, Defense and Sp. Def are 1.5x while Neutralization is absent. Neutralization suppresses the stat/screen-control effects but not the priority protection. The Royal Decree or Empress holder may gain its own self-caused stat boosts and pay its own move-induced stat drops. Opponent-caused changes and changes to other Pokemon retain the restrictions.",
		shortDesc:
			'Blocks foe priority; resets and controls stat changes/screens; Fighting STAB; Fairy weakness protection. Allows holder self boosts and move costs.',
	},
	imperialprincess: {
		name: 'Imperial Princess',
		desc: "This Pokemon has Striker, Vital Spirit, and Moxie's effects, gains normal STAB on Fighting-type moves, and ignores the Fairy-type component of Poison- and Steel-type weaknesses.",
		shortDesc:
			"Striker + Vital Spirit + Moxie; Fighting STAB; ignores Fairy's Poison/Steel weakness.",
	},
	loyalguard: {
		name: 'Loyal Guard',
		desc: "This Pokemon has Friend Guard, Guard Dog, and Intimidate's effects.",
		shortDesc: 'Friend Guard + Guard Dog + Intimidate.',
	},
	abysslure: {
		name: 'Abyss Lure',
		desc: "This Pokemon absorbs Electric- and Water-type moves that hit it, restoring 1/4 of its maximum HP and raising its Attack and Special Attack by 1 stage. It no longer redirects those moves from allies. It also has Illuminate's effect.",
		shortDesc: 'Absorbs Electric/Water hits; heals 1/4; +1 Atk/SpA; Illuminate; no redirection.',
	},
	bogbody: {
		name: 'Bog Body',
		desc: "This Pokemon has Thick Fat, Levitate, and Dry Skin's effects.",
		shortDesc: 'Thick Fat + Levitate + Dry Skin.',
	},
	frostsiren: {
		name: 'Frost Siren',
		desc: "This Pokemon has Refrigerate, Forewarn, and Dry Skin's effects.",
		shortDesc: 'Refrigerate + Forewarn + Dry Skin.',
	},
	royalhive: {
		name: 'Royal Hive',
		desc: 'On switch-in, this Pokemon starts in Attack Stance and raises its Attack and Special Attack by 1 stage. After it uses a status move, it changes to Defense Stance, lowering its Attack and Special Attack by 1 stage and raising its Defense and Special Defense by 1 stage. After it uses a damaging move while in Defense Stance, it changes back to Attack Stance, lowering its Defense and Special Defense by 1 stage and raising its Attack and Special Attack by 1 stage. While in Defense Stance, it restores 1/16 of its maximum HP at the end of each turn.',
		shortDesc: 'Starts +1 Atk/SpA; status moves swap to +1 Def/SpD and heal 1/16; attacks swap back.',
	},
	royalsun: {
		name: 'Royal Sun',
		...AbilityDescriptionOverrides.royalsun,
	},
	parasitism: {
		name: 'Parasitism',
		desc: 'This Pokemon has Dry Skin. While above 50% HP, its weaknesses are neutralized, Magic Guard is active, opposing status moves fail, and opposing attack secondary effects are blocked. The first time Parasect would faint, it fake-faints at 1 HP, then becomes Parasect-Parasite at the end of the turn and revives at full HP. This Ability cannot be suppressed and is immune to Neutralization.',
		shortDesc: 'Dry Skin; above half: defensive protection; first KO triggers Resuscitation.',
	},
	venomheal: {
		name: 'Venom Heal',
		desc: "This Pokemon has Hyper Cutter, Poison Heal, and Poison Point's effects. Its Poison-type moves have 1.5x STAB.",
		shortDesc: 'Hyper Cutter + Poison Heal + Poison Point; Poison moves get 1.5x STAB.',
	},
	resuscitation: {
		name: 'Resuscitation',
		desc: "When Parasect revives as Parasect-Parasite, its status, stat stages, and volatile effects are cleared and it returns to full HP. Afterward, this Ability has Self Repair and Magic Guard's effects.",
		shortDesc: 'Revival fully resets battle effects; Self Repair + Magic Guard.',
	},
	pendulumswing: {
		name: 'Pendulum Swing',
		desc: "This Pokemon has Insomnia and Filter's effects. Its moves cannot miss.",
		shortDesc: 'Insomnia + Filter; moves cannot miss.',
	},
	nightrealm: {
		name: 'Night Realm',
		desc: 'This Pokemon can use Dream Eater and Nightmare on awake targets.',
		shortDesc: 'Dream Eater and Nightmare affect awake targets.',
	},
	nightmarepulse: {
		name: 'Nightmare Pulse',
		desc: November16BalanceDescriptions.nightmarepulse.desc,
		shortDesc: November16BalanceDescriptions.nightmarepulse.shortDesc,
	},
	pulsewaste: {
		name: 'Pulse Waste',
		desc: "Muk-Pulse summons Swamp Field for 5 turns, subject to field-generation blockers. This Pokemon has Protean, Poison Touch, and Regenerator's effects. Muk-Pulse always uses Sludge Wave, Earth Power, Muddy Water, and Discharge.",
		shortDesc: '5-turn Murkwater Surface on entry; Protean + Poison Touch + Regenerator.',
	},
	glacialmass: {
		name: 'Glacial Mass',
		desc: 'Heavy Metal + Thick Fat: doubles weight, halves physical damage and the attacking stat of Fire and Ice moves, and prevents hail damage. On entry to Factory Field, Defense rises one stage and Speed falls one stage.',
		shortDesc: 'Double weight; halves physical and Fire/Ice damage; hail immunity.',
	},
	riftdancer: {
		name: 'Rift Dancer',
		desc: 'Chlorophyll + Dancer + Overgrow. Once per battle, the first damaging hit that would cross below half HP stops at half HP, then immediately heals 25% max HP. Once per battle, its first activation attempts to create a full Stage 1 Flower Garden for 5 turns, respecting protected fields. Existing gardens are not advanced or refreshed; this first attempt spends the use even if creation is blocked. Changing stages keeps the same timer. The garden grows one stage at each turn end without requiring weather and keeps this property after the user switches out.',
		shortDesc:
			'Chlorophyll + Dancer + Overgrow; growing Garden; once/battle half-HP guard + 25% heal.',
	},
	lunarspirit: {
		name: 'Lunar Spirit',
		desc: 'This Pokemon has STAB on Psychic- and Normal-type moves.',
		shortDesc: 'Psychic- and Normal-type moves get STAB.',
	},
	kickfiend: {
		name: 'Kick Fiend',
		desc: "This Pokemon has Striker, Violent Rush, and Limber's effects.",
		shortDesc: 'Striker + Violent Rush + Limber.',
	},
	punchfiend: { name: 'Punch Fiend' },
	spinfiend: {
		name: 'Spin Fiend',
		desc: "This Pokemon has Technician and Vital Spirit's effects.",
		shortDesc: 'Technician + Vital Spirit.',
	},
	fightingfiend: {
		name: 'Fighting Fiend',
		desc: "This Pokemon has Vital Spirit and Multiscale's effects, and its moves cannot miss.",
		shortDesc: 'Vital Spirit + Multiscale; moves cannot miss.',
	},
	exalt: {
		name: 'Exalt',
		desc: 'Mold Breaker: moves ignore bypassable opposing abilities. This Pokemon has Defiant: opposing stat drops raise its Attack by 2 stages. It cannot flinch. Its slicing moves and Steel Wing have 1.5x power, except on Cold Eclipse, as with Sharpness. Intimidate still lowers its Attack and triggers Defiant. Flinch protection can be bypassed by Mold Breaker; ability suppression disables all effects.',
		shortDesc:
			'Mold Breaker; Defiant; cannot flinch; slicing moves and Steel Wing have 1.5x power except on Cold Eclipse.',
	},
	terragift: {
		name: 'Terra Gift',
		desc: 'Hospitality + Unaware. Reveals opposing Illusions.',
		shortDesc: 'Hospitality + Unaware. Reveals opposing Illusions.',
	},
	burningrage: {
		name: 'Burning Rage',
		desc: "This Pokemon has Brute Force, Iron Fist, and Turboblaze's effects.",
		shortDesc: 'Brute Force + Iron Fist + Turboblaze.',
	},
	neurotoxin: {
		name: 'Neurotoxin',
		desc: 'Hydra Bond + Shed Skin + Regenerator. Biting moves do not gain Strong Jaw power.',
		shortDesc: 'Hydra Bond + Shed Skin + Regenerator.',
	},
	tremor: { name: 'Tremor', ...FlygonMeowsticText.tremor },
	resonanceforce: {
		name: 'Resonance Force',
		desc: "Sound-based moves used by this Pokemon's side deal 1.5x damage. This Pokemon's side is immune to its own damaging sound-based moves. Sound-based moves used by this Pokemon use its higher offensive stat.",
		shortDesc: 'Side sound moves 1.5x; allies avoid own sound damage; sound uses higher offense.',
	},
	verdantdrake: {
		name: 'Verdant Drake',
		desc: 'Same-type attacks gain 1.3x power. Dual Wield makes moves boosted by Sharpness or Mega Launcher, plus arrow moves, hit twice for reduced damage. Regenerator restores 1/3 maximum HP on switching out. Limber prevents paralysis, cures paralysis, and blocks Speed reductions from other Pokemon and field effects; self-inflicted costs and item slowdowns still apply. Lightning Rod draws in and absorbs Electric moves, raising Attack and Special Attack by 1 stage; Electric Terrain also grants these boosts on entry.',
		shortDesc: '1.3x same-type moves; Dual Wield + Regenerator + Lightning Rod + Limber.',
	},
	solarbloom: {
		name: 'Solar Bloom',
		desc: 'If sun is active, this Pokemon transforms into Cherrim-Sunshine and restores 1/8 of its maximum HP. While sun is active, its Speed is doubled.',
		shortDesc: 'In sun: becomes Sunshine, heals 1/8, and has doubled Speed.',
	},
	wrathshield: {
		name: 'Wrath Shield',
		desc: "This Pokemon has Bulletproof, Dauntless Shield, and Self Repair's effects. It gains 1 Defense stage on entry, plus 1 Special Defense stage in Cold Eclipse, New World, Starlight Arena, or Fairy Tale. It is immune to bullet and pulse moves and restores HP through Self Repair.",
		shortDesc: 'Bulletproof + Dauntless Shield + Self Repair; boosted fields also give +1 SpD.',
	},
	shadowcurrent: {
		name: 'Shadow Current',
		desc: "This Pokemon has Protean, Technician, Infiltrator, and Anticipation's effects. Before using a move, it becomes that move's type.",
		shortDesc: 'Protean + Technician + Infiltrator + Anticipation.',
	},
	astralwitchcraft: {
		name: 'Astral Witchcraft',
		desc: 'Proficient + Magic Guard + Magic Bounce + Levitate. Reflects eligible status moves. Sworn Duty is removed.',
		shortDesc: 'Proficient + Magic Guard + Magic Bounce + Levitate.',
	},
	blazingtempo: {
		name: 'Blazing Tempo',
		desc: 'Early Bird + Flying STAB. Fire, Fighting and kick hits build Footwork and can clear Spikes.',
		shortDesc: 'Early Bird + Flying STAB. Fire, Fighting and kick hits build Footwork and can clear Spikes.',
	},
	ragingcurrent: {
		name: 'Raging Current',
		desc: 'Swift Swim + Dry Skin + Stamina + Proficient. Water Veil and its burn immunity are removed.',
		shortDesc: 'Swift Swim + Dry Skin + Stamina + Proficient.',
	},
	toxicbloom: {
		name: 'Toxic Bloom',
		desc: 'Verdant Monarch (including Proficient, Thick Fat, Unaware and healing Grass chip) + Self Sufficient, each applied once. Poison-type attacks restore 1/4 of actual opposing HP damage, using normal drain rounding and Heal Block, Liquid Ooze and Big Root interactions. No added drain from Substitute-only damage, misses, Protect, immunity or residual poison. Moves that already drain keep their native drain without an extra heal.',
		shortDesc:
			'Verdant Monarch + Self Sufficient; Poison hits drain 25% foe HP damage; no extra native drain.',
	},
	siegelauncher: {
		name: 'Siege Launcher',
		desc: November16BalanceDescriptions.siegelauncher.desc,
		shortDesc: November16BalanceDescriptions.siegelauncher.shortDesc,
	},
	calderacore: {
		name: 'Caldera Core',
		desc: 'Solid Rock + Magma Armor. Two hits taken charge a Fire/Ground hit that calls sun. Then vents for two turns. The charged hit heals 1/8 max HP.',
		shortDesc: 'Solid Rock + Magma Armor. Take two hits, then land a Fire/Ground hit for sun. Two-turn cooldown.',
	},
	voltsiphon: {
		name: 'Volt Siphon',
		shortDesc: 'Volt Absorb. Electric/Ghost hits drain HP and block healing. Ghost hits punish paralysis.',
		desc: 'Volt Absorb. Electric and Ghost hits block foe healing through the next turn and drain 1/3 of HP damage, up to 1/6 max HP per turn. No extra drain on draining moves. Once per turn, a Ghost hit lowers a paralyzed foe\'s Sp. Def by 1.',
	},
	soulsiphon: {
		name: 'Soul Siphon',
		desc: 'Direct Fire/Ghost damage to opponents heals one-third of actual HP damage, capped at one-sixth max HP per turn across all hits and targets. Also prevents the damaged target from recovering HP through the end of the following turn; switching clears this effect and repeated hits refresh it. Does not siphon from substitutes, allies, residual or future damage, or moves that already drain. Normal drain interactions apply.',
		shortDesc: 'Fire/Ghost HP damage drains 1/3, capped at 1/6 HP/turn; briefly blocks healing.',
	},
	soulcremation: {
		name: 'Soul Cremation',
		desc: "Soul Siphon + Soul Pyre + Malice Well. Malice Well includes full Flame Body. Once per entry, the first executed opposing damaging move targeting this Pokemon grants +1 Sp. Atk after the entire move resolves if it is still active and alive, even through Protect, misses or immunity. Multihit and spread moves count only once. Ability changes and suppression do not reset the spent limit; a genuine switch-in does. The first activation is spent even at +6 Sp. Atk. The boost is an ordinary stat stage, removed by switching or Haze. Soul Siphon: direct Fire/Ghost attacks that deal actual HP damage to foes heal one-third of that damage, capped at one-sixth of the user's maximum HP per turn across all hits and targets. Surviving targets cannot heal through the following turn. Native draining moves get no extra siphon healing; delayed attacks, allies and Substitute damage do not count. Soul Pyre: after at least one foe actually takes burn damage that turn, heal 1/8 base maximum HP at turn end, once regardless of how many foes were burned (including FFA). This is separate from Soul Siphon's cap; prevented burn damage does not count. Once per turn across all hits and foes, a damaging Ghost hit against an already-burned surviving foe also attempts to lower its Sp. Def by 1. Flame Body: contact attackers have a 30% burn chance, 60% on Volcanic Field; Cold Eclipse instead gives +1 Defense and Sp. Def on entry and prevents these contact burns. Healing prevention on the holder still blocks both healing effects; ability suppression stops the component hooks. No trapping.",
		shortDesc:
			'Soul Siphon + Soul Pyre + Malice Well; drain/burn healing; first hostile attack per entry: +1 SpA after survival.',
	},

	speedboost: {
		name: 'Speed Boost',
		desc: "This Pokemon's Speed is raised by 1 stage at the end of each full turn it has been on the field.",
		shortDesc: "This Pokemon's Speed is raised 1 stage at the end of each full turn on the field.",
	},
	spicyspray: {
		name: 'Spicy Spray',
		desc: "When this Pokemon is hit by an attack, the attacker becomes burned. This Pokemon has Self Sufficient's effect.",
		shortDesc: 'Contact burns the attacker; Self Sufficient.',
	},
	stakeout: {
		name: 'Stakeout',
		shortDesc:
			"This Pokemon's offensive stat is doubled against a target that switched in this turn.",
	},
	stall: {
		name: 'Stall',
		shortDesc: 'This Pokemon moves last among Pokemon using the same or greater priority moves.',
	},
	stalwart: {
		name: 'Stalwart',
		desc: "This Pokemon's moves cannot be redirected to a different target by any effect.",
		shortDesc: "This Pokemon's moves cannot be redirected to a different target.",
	},
	stamina: {
		name: 'Stamina',
		shortDesc: 'The first damaging enemy hit each turn raises Def and heals 1/16 HP.',
	},
	stancechange: {
		name: 'Stance Change',
		desc: "This Pokemon has Dual Wield. Aegislash changes to Blade Forme before attacking and Shield Forme before King's Shield. Shield Forme takes 20% less damage; consecutive Free-for-All hits deal 30% less damage. Blade Forme deals 1.2x damage. On Fairy Tale and Chessboard, activation raises Defense and Special Defense by 1; switching to Blade raises Attack and Special Attack by 1 and lowers both defenses by 1, with the reverse on switching to Shield.",
		shortDesc: 'Dual Wield; Shield: 20% less damage; Blade: 1.2x damage.',
		gen6: {
			desc: "If this Pokemon is an Aegislash, it changes to Blade Forme before attempting to use an attacking move, and changes to Shield Forme before attempting to use King's Shield.",
		},

		transform: 'Changed to Blade Forme!',
		transformEnd: 'Changed to Shield Forme!',
	},
	static: {
		name: 'Static',
		shortDesc: '30% chance a Pokemon making contact with this Pokemon will be paralyzed.',
		gen4: {
			desc: '30% chance a Pokemon making contact with this Pokemon will be paralyzed. This effect does not happen if this Pokemon did not lose HP from the attack.',
		},
		gen3: {
			desc: '1/3 chance a Pokemon making contact with this Pokemon will be paralyzed. This effect does not happen if this Pokemon did not lose HP from the attack.',
			shortDesc: '1/3 chance a Pokemon making contact with this Pokemon will be paralyzed.',
		},
	},
	steadfast: {
		name: 'Steadfast',
		shortDesc: 'If this Pokemon flinches, its Speed is raised by 1 stage.',
	},
	steamengine: {
		name: 'Steam Engine',
		desc: 'This Pokemon has Magma Armor. Fire- or Water-type hits raise its Speed by 6 stages; heat fields activate it on entry, and Water Surface, Underwater, or Volcanic Terrain raises Speed each turn.',
		shortDesc: 'Magma Armor; Fire/Water hits raise Speed by 6; certain fields also activate it.',
	},
	steelworker: {
		name: 'Steelworker',
		desc: 'This Pokemon gains Steel STAB. Its offensive stat is multiplied by 1.5 while using a Steel-type attack, or 2x in Factory Terrain. It gains Steel-type resistances and Poison immunity without gaining Steel-type weaknesses.',
		shortDesc: 'Steel STAB; Steel attacks 1.5x, or 2x in Factory; gains Steel defensive traits.',
	},
	steelyspirit: {
		name: 'Steely Spirit',
		desc: "This Pokemon and its allies' Steel-type moves have their power multiplied by 1.5. This affects Doom Desire even if the user is not on the field.",
		shortDesc: "This Pokemon and its allies' Steel-type moves have their power multiplied by 1.5.",
	},
	stench: {
		name: 'Stench',
		desc: "This Pokemon's attacks without a chance to make the target flinch gain a 10% chance to make the target flinch.",
		shortDesc: "This Pokemon's attacks without a chance to flinch gain a 10% chance to flinch.",
		gen4: {
			desc: 'No competitive use.',
			shortDesc: 'No competitive use.',
		},
	},
	stickyhold: {
		name: 'Sticky Hold',
		desc: "This Pokemon cannot lose its held item due to another Pokemon's Ability or attack, unless the attack knocks out this Pokemon. A Sticky Barb will be transferred to other Pokemon regardless of this Ability.",
		shortDesc: "This Pokemon cannot lose its held item due to another Pokemon's Ability or attack.",
		gen4: {
			desc: "This Pokemon cannot lose its held item due to another Pokemon's attack, even if the attack knocks out this Pokemon. A Sticky Barb will be transferred to other Pokemon regardless of this Ability.",
		},

		block: "  [POKEMON]'s item cannot be removed!",
	},
	stormdrain: {
		name: 'Storm Drain',
		desc: 'This Pokemon is immune to Water-type moves and raises its Attack and Special Attack by 1 stage when hit by a Water-type move. If this Pokemon is not the target of a single-target Water-type move used by another Pokemon, this Pokemon redirects that move to itself if it is within the range of that move. If multiple Pokemon could redirect with this Ability, it goes to the one with the highest Speed, or in the case of a tie to the one that has had this Ability active longer.',
		shortDesc:
			'This Pokemon draws Water moves to itself to raise Atk and Sp. Atk by 1; Water immunity.',
		gen4: {
			desc: 'If this Pokemon is not the target of a single-target Water-type move used by another Pokemon, this Pokemon redirects that move to itself.',
			shortDesc: 'This Pokemon draws single-target Water moves to itself.',
		},

		activate: '#lightningrod',
	},
	protectiveward: {
		name: 'Protective Ward',
		desc: "This Pokemon has Liquid Voice, Shell Armor, and Water Absorb's effects. It can use Arenite Wall and Aurora Veil regardless of weather or field.",
		shortDesc: 'Liquid Voice + Shell Armor + Water Absorb; ignores wall conditions.',
	},
	amethystglow: {
		name: 'Amethyst Glow',
		desc: "This Pokemon's moves cannot miss and it has Ice Body and Refrigerate's effects. It is treated as an Ice-type Pokemon in Hail and Ice fields.",
		shortDesc: 'Moves cannot miss; Ice Body + Refrigerate; Ice in Ice fields.',
	},
	nighthunt: {
		name: 'Night Hunt',
		desc: "Strong Jaw + Infiltrator + Intimidate. Biting moves have 1.5x power. Moves bypass substitutes and opposing screens. Lowers adjacent foes' Attack on entry.",
		shortDesc: 'Strong Jaw + Infiltrator + Intimidate.',
	},
	strongjaw: {
		name: 'Strong Jaw',
		desc: "This Pokemon's bite-based attacks have their power multiplied by 1.5.",
		shortDesc: "This Pokemon's bite-based attacks have 1.5x power. Bug Bite is not boosted.",
	},
	sturdy: {
		name: 'Sturdy',
		desc: 'If this Pokemon is at full HP, it survives one hit with at least 1 HP. OHKO moves fail when used against this Pokemon.',
		shortDesc:
			'If this Pokemon is at full HP, it survives one hit with at least 1 HP. Immune to OHKO.',
		gen4: {
			desc: 'OHKO moves fail when used against this Pokemon.',
			shortDesc: 'OHKO moves fail when used against this Pokemon.',
		},

		activate: '  [POKEMON] endured the hit!',
	},
	suctioncups: {
		name: 'Suction Cups',
		shortDesc: "This Pokemon cannot be forced to switch out by another Pokemon's attack or item.",

		block: '  [POKEMON] is anchored in place with its suction cups!',
	},
	superluck: {
		name: 'Super Luck',
		shortDesc: "This Pokemon's critical hit ratio is raised by 1 stage.",
	},
	supersweetsyrup: {
		name: 'Supersweet Syrup',
		desc: 'On switch-in, this Pokemon lowers the evasiveness of adjacent opposing Pokemon by 1 stage every time it switches in. Substitute blocks the drop. Flower Garden adds its stage-dependent drops; Misty Terrain lowers its accuracy.',
		shortDesc:
			"On switch-in, lowers adjacent foes' evasiveness 1 stage; Sticky Hold; attackers are Embargoed for 5 turns.",

		start: '  A supersweet aroma is wafting from the syrup covering [POKEMON]!',
	},
	supremeoverlord: {
		name: 'Supreme Overlord',
		desc: 'Each fallen ally adds 10% power, up to 50%. Free-for-All counts each twice. At 2, gains Infiltrator. At 4, flinching fails. Five actual allied faints restore 1/4 max HP once per battle.',
		shortDesc:
			'+10% power per fallen ally (max 50%). At 2 ignore screens, 4 block flinches, 5 heal 25% once.',
	},
	blackfang: {
		name: 'Black Fang',
		desc: "This Pokemon has Strong Jaw, Insomnia, and Moxie's effects.",
		shortDesc: 'Strong Jaw + Insomnia + Moxie.',
	},
	surgesurfer: {
		name: 'Surge Surfer',
		desc: "Doubles the user's Speed on Electric Terrain or Electric Aura, and on Water Surface, Underwater, Murkwater Surface and Short-Circuit fields.",
		shortDesc: "Doubles Speed on Electric Terrain/Aura and eligible water fields.",
	},
	swarm: {
		name: 'Swarm',
		desc: 'When this Pokemon has 1/3 or less of its maximum HP, rounded down, its offensive stat is multiplied by 1.5 while using a Bug-type attack.',
		shortDesc:
			"At 1/3 or less of its max HP, this Pokemon's offensive stat is 1.5x with Bug attacks.",
		gen4: {
			desc: 'When this Pokemon has 1/3 or less of its maximum HP, rounded down, its Bug-type attacks have their power multiplied by 1.5.',
			shortDesc: "At 1/3 or less of its max HP, this Pokemon's Bug-type attacks have 1.5x power.",
		},
	},
	sweetveil: {
		name: 'Sweet Veil',
		desc: 'This Pokemon and its allies cannot fall asleep, but those already asleep do not wake up immediately. This Pokemon and its allies cannot use Rest successfully or become affected by Yawn, and those previously affected will not fall asleep.',
		shortDesc: 'This Pokemon and its allies cannot fall asleep; those already asleep do not wake up.',

		block: "  [POKEMON] can't fall asleep due to a veil of sweetness!",
	},
	swiftswim: {
		name: 'Swift Swim',
		desc: "If Rain Dance is active, this Pokemon's Speed is doubled. This effect is prevented if this Pokemon is holding a Utility Umbrella.",
		shortDesc: "If Rain Dance is active, this Pokemon's Speed is doubled.",
		gen7: {
			desc: "If Rain Dance is active, this Pokemon's Speed is doubled.",
		},
	},
	swordofruin: {
		name: 'Sword of Ruin',
		shortDesc: 'Active Pokemon without this Ability have their Defense multiplied by 0.75.',

		start: "  [POKEMON]'s Sword of Ruin weakened the Defense of all surrounding Pokémon!",
	},
	symbiosis: {
		name: 'Symbiosis',
		desc: "If an ally uses its item, this Pokemon gives its item to that ally immediately. Does not activate if the ally's item was stolen or knocked off, or if the ally used an Eject Button or Eject Pack.",
		shortDesc: 'If an ally uses its item, this Pokemon gives its item to that ally immediately.',
		gen7: {
			desc: "If an ally uses its item, this Pokemon gives its item to that ally immediately. Does not activate if the ally's item was stolen or knocked off, or if the ally used an Eject Button.",
		},
		gen6: {
			desc: "If an ally uses its item, this Pokemon gives its item to that ally immediately. Does not activate if the ally's item was stolen or knocked off.",
		},

		activate: '  [POKEMON] shared its [ITEM] with [TARGET]!',
	},
	synchronize: {
		name: 'Synchronize',
		desc: 'If another Pokemon burns, paralyzes, poisons, or badly poisons this Pokemon, that Pokemon receives the same non-volatile status condition.',
		shortDesc: 'If another Pokemon burns/poisons/paralyzes this Pokemon, it also gets that status.',
		gen4: {
			desc: 'If another Pokemon burns, paralyzes, or poisons this Pokemon, that Pokemon receives the same non-volatile status condition. If another Pokemon badly poisons this Pokemon, that Pokemon becomes poisoned.',
		},
	},
	tabletsofruin: {
		name: 'Tablets of Ruin',
		shortDesc: 'Active Pokemon without this Ability have their Attack multiplied by 0.75.',

		start: "  [POKEMON]'s Tablets of Ruin weakened the Attack of all surrounding Pokémon!",
	},
	tangledfeet: {
		name: 'Tangled Feet',
		shortDesc: "This Pokemon's evasiveness is doubled as long as it is confused.",
	},
	tanglinghair: {
		name: 'Tangling Hair',
		shortDesc: 'Pokemon making contact with this Pokemon have their Speed lowered by 1 stage.',
	},
	technician: {
		name: 'Technician',
		desc: "This Pokemon's moves of 60 power or less have their power multiplied by 1.5, including Struggle. This effect comes after a move's effect changes its own power.",
		shortDesc: "This Pokemon's moves of 60 power or less have 1.5x power, including Struggle.",
		gen4: {
			desc: "This Pokemon's moves of 60 power or less have their power multiplied by 1.5, except Struggle. This effect comes after a move's effect changes its own power, as well as the effects of Charge and Helping Hand.",
			shortDesc: "This Pokemon's moves of 60 power or less have 1.5x power, except Struggle.",
		},
	},
	telepathy: {
		name: 'Telepathy',
		shortDesc: 'This Pokemon does not take damage from attacks made by its allies.',

		block: "  [POKEMON] can't be hit by attacks from its ally Pok\u00E9mon!",
	},
	teraformzero: {
		name: 'Teraform Zero',
		shortDesc: 'Terapagos: Terastallizing ends the effects of weather and terrain. Once per battle.',
	},
	terashell: {
		name: 'Tera Shell',
		desc: 'If this Pokemon is a Terapagos at full HP, the effectiveness of attacks against it is changed to 0.5 unless this Pokemon is immune to the move. Multi-hit moves retain the same effectiveness throughout the attack.',
		shortDesc:
			'Terapagos: If full HP, attacks taken have 0.5x effectiveness unless naturally immune.',

		activate: "  [POKEMON] made its shell gleam! It's distorting type matchups!",
	},
	terashift: {
		name: 'Tera Shift',
		shortDesc: 'If this Pokemon is a Terapagos, it transforms into its Terastal Form on entry.',

		transform: '[POKEMON] transformed!',
	},
	teravolt: {
		name: 'Teravolt',
		desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Armor Tail, Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dazzling, Disguise, Dry Skin, Earth Eater, Filter, Flash Fire, Flower Gift, Flower Veil, Fluffy, Friend Guard, Fur Coat, Good as Gold, Grass Pelt, Guard Dog, Heatproof, Heavy Metal, Hyper Cutter, Ice Face, Ice Scales, Illuminate, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Mind's Eye, Mirror Armor, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Pastel Veil, Punk Rock, Purifying Salt, Queenly Majesty, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Tera Shell, Thermal Exchange, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Bubble, Water Veil, Well-Baked Body, White Smoke, Wind Rider, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		shortDesc: "This Pokemon's moves and their effects ignore the Abilities of other Pokemon.",
		gen8: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dazzling, Disguise, Dry Skin, Filter, Flash Fire, Flower Gift, Flower Veil, Fluffy, Friend Guard, Fur Coat, Grass Pelt, Heatproof, Heavy Metal, Hyper Cutter, Ice Face, Ice Scales, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Mirror Armor, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Pastel Veil, Punk Rock, Queenly Majesty, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Bubble, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen7: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dark Aura, Dazzling, Disguise, Dry Skin, Fairy Aura, Filter, Flash Fire, Flower Gift, Flower Veil, Fluffy, Friend Guard, Fur Coat, Grass Pelt, Heatproof, Heavy Metal, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Queenly Majesty, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Bubble, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen6: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dark Aura, Dry Skin, Fairy Aura, Filter, Flash Fire, Flower Gift, Flower Veil, Friend Guard, Fur Coat, Grass Pelt, Heatproof, Heavy Metal, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen5: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Battle Armor, Big Pecks, Clear Body, Contrary, Damp, Dry Skin, Filter, Flash Fire, Flower Gift, Friend Guard, Heatproof, Heavy Metal, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Motor Drive, Multiscale, Oblivious, Own Tempo, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen4: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Battle Armor, Clear Body, Damp, Dry Skin, Filter, Flash Fire, Flower Gift, Heatproof, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Lightning Rod, Limber, Magma Armor, Marvel Scale, Motor Drive, Oblivious, Own Tempo, Sand Veil, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Tangled Feet, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Veil, White Smoke, and Wonder Guard. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move. The Attack modifier from an ally's Flower Gift Ability is not negated.",
		},

		start: '  [POKEMON] is radiating a bursting aura!',
	},
	thermalexchange: {
		name: 'Thermal Exchange',
		desc: "This Pokemon's Attack is raised 1 stage after it is damaged by a Fire-type move. This Pokemon cannot be burned. Gaining this Ability while burned cures it.",
		shortDesc: "This Pokemon's Attack is raised by 1 when damaged by Fire moves; can't be burned.",
	},
	thickfat: {
		name: 'Thick Fat',
		desc: "If a Pokemon uses a Fire- or Ice-type attack against this Pokemon, that Pokemon's offensive stat is halved when calculating the damage to this Pokemon. This Pokemon is immune to hail damage.",
		shortDesc: 'Halves Fire/Ice damage stats and is immune to hail damage.',
		gen4: {
			desc: 'The power of Fire- and Ice-type attacks against this Pokemon is halved.',
			shortDesc: 'The power of Fire- and Ice-type attacks against this Pokemon is halved.',
		},
		gen3: {
			desc: "If a Pokemon uses a Fire- or Ice-type attack against this Pokemon, that Pokemon's Special Attack is halved when calculating the damage to this Pokemon.",
			shortDesc: 'Fire-/Ice-type moves against this Pokemon deal damage with a halved Sp. Atk stat.',
		},
	},
	tintedlens: {
		name: 'Tinted Lens',
		shortDesc: "This Pokemon's attacks that are not very effective on a target deal double damage.",
	},
	torrent: {
		name: 'Torrent',
		desc: 'When this Pokemon has 1/3 or less of its maximum HP, rounded down, its offensive stat is multiplied by 1.5 while using a Water-type attack.',
		shortDesc:
			"At 1/3 or less of its max HP, this Pokemon's offensive stat is 1.5x with Water attacks.",
		gen4: {
			desc: 'When this Pokemon has 1/3 or less of its maximum HP, rounded down, its Water-type attacks have their power multiplied by 1.5.',
			shortDesc: "At 1/3 or less of its max HP, this Pokemon's Water-type attacks have 1.5x power.",
		},
	},
	toughclaws: {
		name: 'Tough Claws',
		shortDesc: "This Pokemon's contact moves have their power multiplied by 1.3.",
	},
	toxicboost: {
		name: 'Toxic Boost',
		desc: 'Physical moves have double power while poisoned or badly poisoned. Otherwise, Corrosive, Murkwater Surface and Wasteland give them 1.5x power.',
		shortDesc: 'Physical moves have double power while poisoned.',
	},
	toxicchain: {
		name: 'Toxic Chain',
		desc: "This Pokemon's attacks have a 30% chance of badly poisoning. This effect comes before a move's inherent secondary effect chance.",
		shortDesc: "This Pokemon's attacks have a 30% chance of badly poisoning.",
	},
	toxicdebris: {
		name: 'Toxic Debris',
		shortDesc:
			'If this Pokemon is hit by a physical attack, Toxic Spikes are set on the opposing side.',
	},
	trace: {
		name: 'Trace',
		desc: "Copies a random adjacent foe’s eligible ability and passives on entry. Keeps its own passives. Copied effects last until switching out.",
		shortDesc: "Copies a foe’s ability and passives, keeping its own passives.",
		gen8: {
			desc: "On switch-in, this Pokemon copies a random opposing Pokemon's Ability. Abilities that cannot be copied are As One, Battle Bond, Comatose, Disguise, Flower Gift, Forecast, Gulp Missile, Hunger Switch, Ice Face, Illusion, Imposter, Multitype, Neutralizing Gas, Power Construct, Power of Alchemy, Receiver, RKS System, Schooling, Shields Down, Stance Change, Trace, and Zen Mode. If no opposing Pokemon has an Ability that can be copied, this Ability will activate as soon as one does.",
		},
		gen7: {
			desc: "On switch-in, this Pokemon copies a random opposing Pokemon's Ability. Abilities that cannot be copied are Battle Bond, Comatose, Disguise, Flower Gift, Forecast, Illusion, Imposter, Multitype, Power Construct, Power of Alchemy, Receiver, RKS System, Schooling, Shields Down, Stance Change, Trace, and Zen Mode. If no opposing Pokemon has an Ability that can be copied, this Ability will activate as soon as one does.",
		},
		gen6: {
			desc: "On switch-in, this Pokemon copies a random adjacent opposing Pokemon's Ability. Abilities that cannot be copied are Flower Gift, Forecast, Illusion, Imposter, Multitype, Stance Change, Trace, and Zen Mode. If no opposing Pokemon has an Ability that can be copied, this Ability will activate as soon as one does.",
		},
		gen5: {
			desc: "On switch-in, this Pokemon copies a random adjacent opposing Pokemon's Ability. Abilities that cannot be copied are Flower Gift, Forecast, Illusion, Imposter, Multitype, Trace, and Zen Mode. If no opposing Pokemon has an Ability that can be copied, this Ability will activate as soon as one does.",
		},
		gen4: {
			desc: "On switch-in, this Pokemon copies a random opposing Pokemon's Ability. Abilities that cannot be copied are Forecast, Multitype, and Trace. If no opposing Pokemon has an Ability that can be copied, this Ability will activate as soon as one does.",
		},
		gen3: {
			desc: "On switch-in, this Pokemon copies a random opposing Pokemon's Ability.",
		},

		changeAbility: "  [POKEMON] traced [SOURCE]'s [ABILITY]!",
	},
	transistor: {
		name: 'Transistor',
		shortDesc:
			"This Pokemon's offensive stat is multiplied by 1.3 while using an Electric-type attack.",
		gen8: {
			shortDesc:
				"This Pokemon's offensive stat is multiplied by 1.5 while using an Electric-type attack.",
		},
	},
	railguncircuit: {
		name: 'Railgun Circuit',
		desc: 'Redirects and absorbs Electric moves for +1 Attack and Sp. Atk. Electric Terrain entry grants both boosts. After a special Electric hit damages a foe’s HP, removes Light Screen and Aurora Veil from its side.',
		shortDesc: 'Lightning Rod. Special Electric hits break Light Screen and Aurora Veil.',
	},
	triage: {
		name: 'Triage',
		shortDesc: 'Healing and status-cleansing moves have their priority increased by 3.',
	},
	tidaljaw: {
		name: 'Tidal Jaw',
		desc: November16BalanceDescriptions.tidaljaw.desc,
		shortDesc: November16BalanceDescriptions.tidaljaw.shortDesc,
	},
	islandcurrent: {
		name: 'Island Current',
		desc: "This Pokemon has Swift Swim and Wind Rider's effects.",
		shortDesc: 'Swift Swim + Wind Rider.',
	},
	oceanicwings: {
		name: 'Oceanic Wings',
		desc: "This Pokemon has Water Absorb, Hydration, and Friend Guard's effects.",
		shortDesc: 'Water Absorb + Hydration + Friend Guard.',
	},
	ruinjaw: {
		name: 'Ruin Jaw',
		desc: "This Pokemon has Strong Jaw and Earth Eater's effects.",
		shortDesc: 'Strong Jaw + Earth Eater.',
	},
	truant: {
		name: 'Truant',
		shortDesc: 'This Pokemon skips every other turn instead of using a move.',
		gen3: {
			desc: 'This Pokemon skips every other turn instead of using a move. If this Pokemon replaces a Pokemon that fainted during end-of-turn effects, its first turn will be skipped.',
		},

		cant: '[POKEMON] is loafing around!',
	},
	turboblaze: {
		name: 'Turboblaze',
		desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Armor Tail, Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dazzling, Disguise, Dry Skin, Earth Eater, Filter, Flash Fire, Flower Gift, Flower Veil, Fluffy, Friend Guard, Fur Coat, Good as Gold, Grass Pelt, Guard Dog, Heatproof, Heavy Metal, Hyper Cutter, Ice Face, Ice Scales, Illuminate, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Mind's Eye, Mirror Armor, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Pastel Veil, Punk Rock, Purifying Salt, Queenly Majesty, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Tera Shell, Thermal Exchange, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Bubble, Water Veil, Well-Baked Body, White Smoke, Wind Rider, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		shortDesc: "This Pokemon's moves and their effects ignore the Abilities of other Pokemon.",
		gen8: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dazzling, Disguise, Dry Skin, Filter, Flash Fire, Flower Gift, Flower Veil, Fluffy, Friend Guard, Fur Coat, Grass Pelt, Heatproof, Heavy Metal, Hyper Cutter, Ice Face, Ice Scales, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Mirror Armor, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Pastel Veil, Punk Rock, Queenly Majesty, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Bubble, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen7: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dark Aura, Dazzling, Disguise, Dry Skin, Fairy Aura, Filter, Flash Fire, Flower Gift, Flower Veil, Fluffy, Friend Guard, Fur Coat, Grass Pelt, Heatproof, Heavy Metal, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Queenly Majesty, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Bubble, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen6: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Aroma Veil, Aura Break, Battle Armor, Big Pecks, Bulletproof, Clear Body, Contrary, Damp, Dark Aura, Dry Skin, Fairy Aura, Filter, Flash Fire, Flower Gift, Flower Veil, Friend Guard, Fur Coat, Grass Pelt, Heatproof, Heavy Metal, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Motor Drive, Multiscale, Oblivious, Overcoat, Own Tempo, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Sweet Veil, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen5: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Battle Armor, Big Pecks, Clear Body, Contrary, Damp, Dry Skin, Filter, Flash Fire, Flower Gift, Friend Guard, Heatproof, Heavy Metal, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Light Metal, Lightning Rod, Limber, Magic Bounce, Magma Armor, Marvel Scale, Motor Drive, Multiscale, Oblivious, Own Tempo, Sand Veil, Sap Sipper, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Tangled Feet, Telepathy, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Veil, White Smoke, Wonder Guard, and Wonder Skin. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move, and whether or not their Ability is beneficial to this Pokemon.",
		},
		gen4: {
			desc: "This Pokemon's moves and their effects ignore certain Abilities of other Pokemon. The Abilities that can be negated are Battle Armor, Clear Body, Damp, Dry Skin, Filter, Flash Fire, Flower Gift, Heatproof, Hyper Cutter, Immunity, Inner Focus, Insomnia, Keen Eye, Leaf Guard, Levitate, Lightning Rod, Limber, Magma Armor, Marvel Scale, Motor Drive, Oblivious, Own Tempo, Sand Veil, Shell Armor, Shield Dust, Simple, Snow Cloak, Solid Rock, Soundproof, Sticky Hold, Storm Drain, Sturdy, Suction Cups, Tangled Feet, Thick Fat, Unaware, Vital Spirit, Volt Absorb, Water Absorb, Water Veil, White Smoke, and Wonder Guard. This affects every other Pokemon on the field, whether or not it is a target of this Pokemon's move. The Attack modifier from an ally's Flower Gift Ability is not negated.",
		},

		start: '  [POKEMON] is radiating a blazing aura!',
	},
	unaware: {
		name: 'Unaware',
		desc: "This Pokemon ignores other Pokemon's stat stages when taking or doing damage, and removes foe Illusions on switch-in.",
		shortDesc: 'Ignores foe stat stages; removes foe Illusions on entry.',
	},
	unburden: {
		name: 'Unburden',
		desc: 'If this Pokemon loses its held item for any reason, its Speed is doubled as long as it remains active, has this Ability, and is not holding an item.',
		shortDesc:
			'Speed is doubled on held item loss; boost is lost if it switches, gets new item/Ability.',
	},
	unnerve: {
		name: 'Unnerve',
		desc: 'While this Pokemon is active, it prevents opposing Pokemon from using their Berries. This Ability activates before hazards and other Abilities take effect.',
		shortDesc: 'While this Pokemon is active, it prevents opposing Pokemon from using their Berries.',

		start: '  [TEAM] is too nervous to eat Berries!',
	},
	unseenfist: {
		name: 'Unseen Fist',
		desc: "Contact moves pierce protection at 1/4 damage (75% less); Max Guard blocks them. Unprotected damage is unchanged. Punching moves retain Iron Fist's power boost.",
		shortDesc: 'Contact pierces protection at 1/4 damage; punches retain Iron Fist.',
	},
	phantomfist: {
		name: 'Phantom Fist',
		desc: 'Unseen Fist + Self Repair + Shadow Shield + Aftermath. Its moves cannot miss, contact moves pierce Protect at 1/4 damage, it repairs itself, takes 0.8x attack damage at any HP (0.6x total from super-effective attacks), and damages contact attackers that knock it out.',
		shortDesc: 'Unseen Fist + Self Repair + Shadow Shield + Aftermath; moves cannot miss.',
	},
	vesselofruin: {
		name: 'Vessel of Ruin',
		shortDesc: 'Active Pokemon without this Ability have their Special Attack multiplied by 0.75.',

		start: "  [POKEMON]'s Vessel of Ruin weakened the Sp. Atk of all surrounding Pokémon!",
	},
	victorystar: {
		name: 'Victory Star',
		shortDesc: "This Pokemon and its allies' moves have their accuracy multiplied by 1.1.",
	},
	vitalspirit: {
		name: 'Vital Spirit',
		desc: 'This Pokemon cannot fall asleep. Gaining this Ability while asleep cures it. Its Fighting-type moves use 1.3x Attack or Special Attack.',
		shortDesc: 'Cannot sleep; Fighting moves use 1.3x Atk/SpA.',
	},
	voltabsorb: {
		name: 'Volt Absorb',
		desc: 'This Pokemon is immune to Electric-type moves and restores 1/4 of its maximum HP, rounded down, when hit by an Electric-type move.',
		shortDesc: 'This Pokemon heals 1/4 of its max HP when hit by Electric moves; Electric immunity.',
		gen3: {
			desc: 'This Pokemon is immune to damaging Electric-type moves and restores 1/4 of its maximum HP, rounded down, when hit by one.',
			shortDesc: 'This Pokemon heals 1/4 its max HP when hit by a damaging Electric move; immunity.',
		},
	},
	wanderingspirit: {
		name: 'Wandering Spirit',
		desc: 'Pokemon making contact with this Pokemon have their Ability swapped with this one. Once per entry, a successful swap by Runerigus lowers the opposing attacker\'s Speed by 1. Does not affect Pokemon with the Abilities As One, Battle Bond, Comatose, Commander, Disguise, Embody Aspect, Hunger Switch, Ice Face, Illusion, Multitype, Neutralizing Gas, Poison Puppeteer, Power Construct, Protosynthesis, Quark Drive, RKS System, Schooling, Shields Down, Stance Change, Tera Shell, Tera Shift, Teraform Zero, Wonder Guard, Zen Mode, or Zero to Hero.',
		shortDesc: "Swaps abilities on contact. Runerigus lowers the first swapped foe's Speed.",
		gen8: {
			desc: 'Pokemon making contact with this Pokemon have their Ability swapped with this one. Does not affect Pokemon with the Abilities As One, Battle Bond, Comatose, Disguise, Gulp Missile, Hunger Switch, Ice Face, Illusion, Multitype, Neutralizing Gas, Power Construct, RKS System, Schooling, Shields Down, Stance Change, Wonder Guard, or Zen Mode.',
		},

		activate: '#skillswap',
	},
	waterabsorb: {
		name: 'Water Absorb',
		desc: 'This Pokemon is immune to Water-type moves and restores 1/4 of its maximum HP, rounded down, when hit by a Water-type move.',
		shortDesc: 'This Pokemon heals 1/4 of its max HP when hit by Water moves; Water immunity.',
	},
	waterbubble: {
		name: 'Water Bubble',
		desc: "This Pokemon's offensive stat is doubled while using Water attacks. Fire attacks against it use half the attacker's offensive stat. It also has Water Veil's effects.",
		shortDesc: 'Water Veil; doubles Water attacking stats; halves incoming Fire attacking stats.',
	},
	watercompaction: {
		name: 'Water Compaction',
		desc: 'Damage from Water-type attacks is halved. After this Pokemon is damaged by a Water-type move, its Defense rises by 2 stages.',
		shortDesc: 'Halves Water damage; taking Water damage raises Defense by 2.',
	},
	waterveil: {
		name: 'Water Veil',
		desc: 'This Pokemon cannot be burned and is immune to Hail and Sandstorm damage. Gaining this Ability while burned cures it. On switch-in, it gains Aqua Ring.',
		shortDesc: 'Cannot be burned; immune to Hail/Sandstorm; gains Aqua Ring.',
	},
	weakarmor: {
		name: 'Weak Armor',
		desc: 'If a physical attack hits this Pokemon, its Defense is lowered by 1 stage and its Speed is raised by 2 stages.',
		shortDesc:
			'If a physical attack hits this Pokemon, Defense is lowered by 1, Speed is raised by 2.',
		gen6: {
			desc: 'If a physical attack hits this Pokemon, its Defense is lowered by 1 stage and its Speed is raised by 1 stage.',
			shortDesc:
				'If a physical attack hits this Pokemon, Defense is lowered by 1, Speed is raised by 1.',
		},
	},
	wellbakedbody: {
		name: 'Well-Baked Body',
		desc: 'This Pokemon is immune to Fire-type moves and raises its Defense by 2 stages when hit by a Fire-type move.',
		shortDesc: "This Pokemon's Defense is raised 2 stages if hit by a Fire move; Fire immunity.",
	},
	whitesmoke: {
		name: 'White Smoke',
		shortDesc: "Prevents other Pokemon from lowering this Pokemon's stat stages.",
	},
	whiplash: {
		name: 'Whiplash',
		desc: 'On entry, this Pokemon gains +1 accuracy. Its Tail moves have their power multiplied by 1.5.',
		shortDesc: 'On entry: +1 accuracy. Tail moves have 1.5x power.',
	},
	wimpout: {
		name: 'Wimp Out',
		desc: 'When this Pokemon has more than 1/2 its maximum HP and takes damage bringing it to 1/2 or less of its maximum HP, it immediately switches out to a chosen ally. This effect applies after all hits from a multi-hit move. This effect is prevented if the move had a secondary effect removed by the Sheer Force Ability. This effect applies to both direct and indirect damage, except Curse and Substitute on use, Belly Drum, Pain Split, and confusion damage.',
		shortDesc: 'This Pokemon switches out when it reaches 1/2 or less of its maximum HP.',
	},
	windpower: {
		name: 'Wind Power',
		desc: "This Pokemon is immune to wind moves and raises its Special Attack by 1 stage when hit by a wind move, when Tailwind begins on this Pokemon's side, or when it switches in while Tailwind is active. Strong Winds grant +1 Sp. Atk per turn on Mountain, Snowy Mountain and Volcanic Top, both offenses elsewhere except Sky.",
		shortDesc: 'Wind move immunity; +1 Sp. Atk from wind moves or allied Tailwind.',
	},
	windrider: {
		name: 'Wind Rider',
		desc: "This Pokemon is immune to wind moves and raises its Attack by 1 stage when hit by a wind move, when Tailwind begins on this Pokemon's side, or when it enters during Tailwind. Strong Winds raise Attack each turn on Mountain, Snowy Mountain and Volcanic Top, both offenses elsewhere except Sky.",
		shortDesc: 'Attack raised by 1 if hit by a wind move or Tailwind begins. Wind move immunity.',
	},
	wonderguard: {
		name: 'Wonder Guard',
		shortDesc: 'This Pokemon can only be damaged by supereffective moves and indirect damage.',
		gen4: {
			shortDesc: 'This Pokemon is only damaged by Fire Fang, supereffective moves, indirect damage.',
		},
		gen3: {
			shortDesc: 'This Pokemon is only damaged by supereffective moves and indirect damage.',
		},
	},
	wonderskin: {
		name: 'Wonder Skin',
		desc: 'Non-damaging moves that check accuracy have their accuracy changed to 50% when used against this Pokemon. This effect comes before other effects that modify accuracy.',
		shortDesc: 'Status moves with accuracy checks are 50% accurate when used on this Pokemon.',
	},
	zenmode: {
		name: 'Zen Mode',
		desc: "If this Pokemon is a Darmanitan or Galarian Darmanitan, it changes to Zen Mode if it has 1/2 or less of its maximum HP at the end of a turn. Unovan Darmanitan uses its higher offense for Fire and Psychic attacks in both forms. Galarian Darmanitan heals 1/8 max HP the first time low HP activates Zen Mode in a battle. Standard Darmanitan is also Zen Mode in Ashen Beach or Psychic Terrain. Galarian Darmanitan is also Zen Mode in Icy Terrain, Snowy Mountain, or Cold Eclipse. If Darmanitan's HP is above 1/2 of its maximum HP and the matching field is not active, it changes back to Standard Mode.",
		shortDesc: "Zen at half HP or on matching fields. Unova adapts Fire and Psychic. Galar heals 1/8 once.",
		gen7: {
			desc: "If this Pokemon is a Darmanitan, it changes to Zen Mode if it has 1/2 or less of its maximum HP at the end of a turn. If Darmanitan's HP is above 1/2 of its maximum HP at the end of a turn, it changes back to Standard Mode.",
		},
		gen6: {
			desc: "If this Pokemon is a Darmanitan, it changes to Zen Mode if it has 1/2 or less of its maximum HP at the end of a turn. If Darmanitan's HP is above 1/2 of its maximum HP at the end of a turn, it changes back to Standard Mode. If Darmanitan loses this Ability while in Zen Mode, it reverts to Standard Mode immediately.",
		},

		transform: 'Zen Mode triggered!',
		transformEnd: 'Zen Mode ended!',
	},
	zerotohero: {
		name: 'Zero to Hero',
		desc: "Gains Fighting-type STAB. Palafin changes to Hero Form after switching out or entering Water fields. In Doubles, Multi or Free-for-All, survives one KO at 1 HP. Hero Form has Friend Guard and, on entry, heals itself and active allies by a flat 1/8 of each recipient's maximum HP, regardless of current HP.",
		shortDesc:
			'Palafin becomes Hero; Fighting STAB; Hero grants Friend Guard and heals self/active allies 1/8 on entry.',
	},
	battlefervor: {
		name: 'Battle Fervor',
		desc: 'If this Pokemon moves before its target, its attacks deal 1.2x damage. Once per switch-in, if it would move after the attacker, damaging attacks against it deal 0.8x damage. The first time per battle it is hit by an opposing damaging move, its Attack and Special Attack rise by 1 stage. Foes cannot eat Berries while this Pokemon is active, and Seed items are prevented. Bewitched Woods, Haunted, and Holy Field disable these effects.',
		shortDesc: 'Fast attacks 1.2x; slow-hit guard once; first hit +Atk/SpA; blocks Berries/Seeds.',
	},
	duskilate: {
		name: 'Duskilate',
		desc: "This Pokemon's Normal-type moves become Dark-type moves and have their power multiplied by 1.3.",
		shortDesc: 'Normal moves become Dark type and have 1.3x power.',
	},
	enviousshadow: {
		name: 'Envious Shadow',
		shortDesc: 'Void Veil + Misaligned Stars.',
		desc: 'Void Veil grants Ground and allied attack immunity, protection from Gravity and access to beneficial terrain. Misaligned Stars scouts threats and remembers opposing moves across switches.',
	},
	echofiend: {
		name: 'Echo Fiend',
		desc: "This Pokemon is immune to sound moves, and this immunity cannot be suppressed. Its sound moves become Flying type and have 1.2x power (1.5x on Mountain, Snowy Mountain, Cave, Volcanic and Crystal Cavern). This Pokemon's side is immune to its own damaging sound-based moves.",
		shortDesc:
			'Soundproof; sound attacks change type and gain 1.2x power; protects allies from sound.',
	},
	solarhydra: {
		name: 'Solar Hydra',
		desc: "This Pokemon has Hydra Bond, Grassy Surge, Solar Power, and Self Repair's effects.",
		shortDesc: 'Hydra Bond + Grassy Surge + Solar Power + Self Repair.',
	},
	worldaxis: {
		name: 'World Axis',
		start: '  [POKEMON] stored energy with World Axis! Its next attack is powered up!',
		end: "  [POKEMON]'s World Axis charge ended!",
	},
	astralengine: {
		name: 'Astral Engine',
		desc: 'Elevate + Analytic + Power Spot. Boosts allied move power. Filter is removed.',
		shortDesc: 'Elevate + Analytic + Power Spot.',
	},
	elevate: {
		name: 'Elevate',
		desc: "This Pokemon is immune to Ground-type attacks and Spikes, Toxic Spikes, Sticky Web, and the Arena Trap Ability. This Pokemon's highest stat is raised by 1 stage if it attacks and knocks out another Pokemon. Stat stage changes are not considered.",
		shortDesc: 'Ground immunity plus Beast Boost-style boost after KO.',
	},
	evilsanta: {
		name: 'Evil Santa',
		desc: 'Present hits all adjacent Pokémon and rolls one extra effect per hit. Delibird gets Dark STAB on other Dark moves, but not Present. A failed extra effect is not rerolled.',
		shortDesc: 'Present hits all adjacent Pokémon and rolls one extra effect per hit.',
	},
	forestsurge: {
		name: 'Forest Surge',
		desc: "On switch-in, this Pokemon sets Forest Terrain and Grassy Aura for 5 turns, or 8 turns with Amplifield Rock. It also has Proficient's effect.",
		shortDesc: 'Forest and Grassy Aura: 5 turns (8 with Amplifield Rock); Proficient.',
	},
	apexarmor: {
		name: 'Apex Armor',
		desc: 'Bulletproof + Rough Skin + Stalwart + Self Sufficient. Blocks bullet/pulse moves, reduces attack damage by 20%, damages contact attackers by 1/8 max HP, and ignores redirection. Restores 1/16 max HP each turn and prevents hail and sandstorm damage.',
		shortDesc: 'Bulletproof + Rough Skin + Stalwart + Self Sufficient.',
	},
	ancientbloom: {
		name: 'Ancient Bloom',
		desc: "This Pokemon has Effect Spore and Verdant Monarch's effects. Thick Fat applies once through Verdant Monarch: Fire and Ice damage is halved, not quartered. It keeps its field-based Defense, Special Defense, and power boosts.",
		shortDesc: 'Effect Spore + Verdant Monarch; Thick Fat applies once; field boosts.',
	},
	fortressshell: {
		name: 'Fortress Shell',
		desc: November16BalanceDescriptions.fortressshell.desc,
		shortDesc: November16BalanceDescriptions.fortressshell.shortDesc,
	},
	hydrabond: {
		name: 'Hydra Bond',
		desc: "This Pokemon's damaging moves become multi-hit moves that hit three times. The second and third hits deal 30% damage and retarget the foe's ally if the first target fainted. In Free-for-All battles, single-target moves hit all foes once at 1.3x power; spread moves hit all foes three times, with later hits at 30% power, and full-power spread moves stay full power. Gilded Helix is the exception: three full 50-power hits in every format, with all-foes targeting in Free-for-All; suppression restores its native two hits.",
		shortDesc:
			'Eligible single hits strike 3x; native variable hits maximize in singles/doubles; remaining hits chain after KO.',
	},
	hydraheart: {
		name: 'Hydra Heart',
		desc: "This Pokemon has Hydra Bond and Stamina's effects.",
		shortDesc: 'Hydra Bond + Stamina.',
	},
	sweetresonance: {
		name: 'Sweet Resonance',
		desc: "On switch-in, this Pokemon has Supersweet Syrup, Self Sufficient, and Hydra Bond's effects, and gives its adjacent ally Dragon Cheer.",
		shortDesc: 'Supersweet Syrup + Self Sufficient + Hydra Bond; ally gets Dragon Cheer on entry.',
	},
	imperialmandate: {
		name: 'Imperial Mandate',
		desc: 'Outside boosted fields: at 50% HP or higher, attacks have 2x power; below 50%, Speed is doubled. On Fairy Tale, Chessboard, New World, Starlight Arena, and Cold Eclipse: at 50% HP or higher, grants +1 Defense and Special Defense with no attack boost; below 50%, removes its granted defense stages and grants 1.5x attack power and double Speed. Field defense stages do not stack and are removed on leaving these fields.',
		shortDesc:
			'High HP: 2x power outside boosted fields, or +1 Def/SpD on them; low HP: 2x Speed, plus 1.5x power on boosted fields.',
	},
	phantombarrage: {
		name: 'Phantom Barrage',
		desc: "This Pokemon has Infiltrator, Levitate, and Hydra Bond's effects. Dragon Darts and G-Max Spirit Volley use its higher offensive stat and gain 20% power from Hydra Bond instead of extra hits. Dragon Darts keeps its two-hit pattern; Spirit Volley keeps its full-power hit and weaker follow-up against another foe. In Free-for-All battles, Dragon Darts hits all opposing Pokemon twice.",
		shortDesc: 'Infiltrator + Levitate + Hydra Bond; signature moves gain 20% power.',
	},
	divinemockery: {
		name: 'Divine Mockery',
		desc: "This Pokemon has Hydra Bond, Mold Breaker, and Sniper's effects. Eligible attacks gain Hydra Bond's extra hits and ignore opposing Abilities. It gains +1 accuracy on entry and its critical hits deal more damage. Water attacks receive STAB even without Water typing.",
		shortDesc: 'Hydra Bond + Mold Breaker + Sniper; Water STAB.',
	},
	truehydra: {
		name: 'True Hydra',
		desc: "This Pokemon has Hydra Bond, Regenerator, Shed Skin, and Self Sufficient's effects. Eligible damaging moves hit three times, with the second and third hits at 30% damage. It heals 1/3 of its maximum HP on switching out, may shed status and other ailments at the end of a turn, heals 1/16 of its maximum HP each turn, and is immune to Sandstorm and Hail damage.",
		shortDesc: 'Hydra Bond + Regenerator + Shed Skin + Self Sufficient.',
	},
	desertspirit: { name: 'Desert Spirit', ...FlygonMeowsticText.desertspirit },
	desertshell: {
		name: 'Desert Shell',
		desc: "This Pokemon has Skill Link, Heatproof, and Sand Stream's effects. Multi-hit moves always hit the maximum number of times and have 1.5x power. Damage from Fire-type moves and burns is halved. Summons sandstorm on entry.",
		shortDesc: 'Skill Link + Heatproof + Sand Stream.',
	},
	voidtyrant: {
		name: 'Void Tyrant',
		desc: "This Pokemon has Hydra Bond, Berserk, and Self Sufficient's effects.",
		shortDesc: 'Hydra Bond + Berserk + Self Sufficient.',
	},
	burningcrown: {
		name: 'Burning Crown',
		desc: 'This Pokemon has Intimidate, White Smoke, Mold Breaker, Blazing Monarch, Self Sufficient, and Proficient. It takes 20% less damage from all damaging attacks. Self Sufficient restores 1/16 base maximum HP at turn end and prevents sandstorm and hail damage. Proficient boosts damaging attacks matching its type by 1.3x. It gains no boosts when a Pokemon faints. Its field bonuses remain active.',
		shortDesc:
			'Intimidate + White Smoke + Mold Breaker + Blazing Monarch + Self Sufficient + Proficient; attacks deal 20% less; no KO boost.',
	},
	pollenbloom: {
		name: 'Verdant Monarch',
		desc: "Thick Fat + Unaware. Same-type attacks gain 30% power. Fire and Ice attacks use half the attacker's attacking stat; hail causes no damage. Ignores the foe's Defense, Sp. Def and evasion changes when attacking, and their Attack, Defense, Sp. Atk and accuracy changes when defending. Reveals opposing Illusions on entry. At each turn's end, drains 1/16 of each foe's base maximum HP and heals by the HP actually drained. Grass types and Grass-immune foes are unaffected. In Free-for-All only, Grass weaknesses and resistances change the drain amount.",
		shortDesc:
			'Same-type attacks gain 30% power. Each turn, drains 1/16 HP from eligible foes and heals that amount; Grass matchups scale the drain only in FFA.',
	},
	waterbarrage: {
		name: 'Tidal Monarch',
		desc: November16BalanceDescriptions.waterbarrage.desc,
		shortDesc: November16BalanceDescriptions.waterbarrage.shortDesc,
	},
	unboundblaze: {
		name: 'Blazing Monarch',
		desc: "This Pokemon has Dragonize and Magma Armor's effects. It is immune to Hail damage. At the end of each turn, opposing Pokemon take Fire-type damage equal to 1/16 max HP, doubled if burned or if this Pokemon used a Fire- or Dragon-type move this turn. This damage is blocked by Fire immunities. Only in Free-for-All does Fire type effectiveness scale this chip.",
		shortDesc: 'Dragonize + Magma Armor; Fire chip scales by type in FFA.',
	},
	memoryleak: {
		name: 'Memory Leak',
		desc: 'Positive stat boosts this Pokemon would receive are passed to an adjacent ally instead.',
		shortDesc: 'Passes positive stat boosts to an adjacent ally.',
	},
	proficient: {
		name: 'Proficient',
		desc: "This Pokemon's STAB moves have their power multiplied by 1.3.",
		shortDesc: 'STAB moves have 1.3x power.',
	},
	defragment: {
		name: 'Defragment',
		desc: "On switch-in, this Pokemon compares the opposing side's combined Attack and Special Attack. If Attack is higher or tied, its Defense rises; otherwise its Special Defense rises. The defensive boost is +1; Fairy Tale raises both defenses by 1. Once per battle on entry, locks onto all active foes for two turns.",
		shortDesc: "Entry defensive boost based on foes' offenses; two-turn Lock-On once per battle.",
	},
	temporalshift: {
		name: 'Temporal Shift',
		desc: "This Pokemon's stats cannot be lowered by opposing Pokemon. On the turn after it uses a damaging move, it queues a 100 BP Future Sight matching its primary type against a random valid opposing target; multiple attacks can be queued and announce their strike turns.",
		shortDesc: 'Stats cannot be lowered; after attacking, queues 100 BP Temporal Shift Future Sight.',
	},
	accumulation: {
		name: 'Accumulation',
		desc: 'This Pokemon has Thick Fat and is immune to sandstorm and hail damage. It can use Belch without eating a Berry and automatically gains one Stockpile every second eligible active turn, first gaining one after two eligible turns. Genuine switching resets this wait; ability restarts do not. Suppressed or otherwise ineligible turns do not advance the counter. Manual Stockpile is unchanged. After reaching 3 Stockpiles, it waits one full turn before randomly choosing Belch or Spit Up with equal odds, then can release every other turn. Its established Spit Up and Swallow combinations still apply.',
		shortDesc:
			'Thick Fat; Stockpile every 2 eligible turns; at 3 waits one turn, then auto-releases every other turn.',
	},
	rifteater: {
		name: 'Rift Eater',
		desc: 'Combines Accumulation and Sand Stream. Once per battle, the first damaging hit that would cross below half HP stops at half HP, activates its awakening, then immediately heals 25% max HP. Its fourth move is always Sludge Wave. At half HP or less, it creates Desert Field, becomes Ground/Fire, and changes its fourth move to Heat Wave. If sandstorm has ended, it summons it again at that moment.',
		shortDesc:
			'Accumulation + Sand Stream; at half HP: Desert Field, Ground/Fire, Sludge Wave becomes Heat Wave, restores sand.',
	},
	mountainrift: {
		name: 'Mountain Rift',
		desc: 'Combines Shell Armor and Self Sufficient. It cannot be critically hit, takes 0.8x damage, gains 2 Sp. Def when a foe lowers its stats, heals 1/16 maximum HP each turn, and ignores sandstorm and hail damage. On entry, it creates Mountain Field for 5 turns. Once at half HP or less, it starts Gravity and resets Mountain Field to 5 turns. Its four moves are always Earthquake, Sand Tomb, Mountain Gale, and Stone Edge. The first time it would faint, it instead revives at full HP as Torterra-Rift-Shatter, clearing its status, boosts, and volatile conditions.',
		shortDesc:
			'Shell Armor + Self Sufficient; 5-turn Mountain; half HP: Gravity + Mountain reset; first faint: full reset into Shatter.',
	},
	desertrift: {
		name: 'Desert Rift',
		desc: 'Combines Sand Force, Sand Stream, and Heavy Metal. On entry, summons a sandstorm and creates Desert Field for 5 turns. Rock-, Ground-, and Steel-type attacks gain 30% power during sandstorm or Desert Field. It is immune to sandstorm damage, has doubled weight, and takes half damage from physical moves. Its four moves are always Heat Crash, Heavy Slam, Earthquake, and Stone Edge.',
		shortDesc: 'Sand Force + Sand Stream + Heavy Metal; 5-turn Desert Field; fixed four-move set.',
	},
	invigorate: {
		name: 'Invigorate',
		desc: "Healing received by this Pokemon and its allies is multiplied by 1.3. At the end of each turn, this Pokemon has a 50% chance to cure each adjacent ally's status condition.",
		shortDesc: 'User/allies receive 1.3x healing; 50% to cure ally status each turn.',
	},
	swornduty: {
		name: 'Sworn Duty',
		desc: 'On switch-in, this Pokemon heals its adjacent ally by 1/4 max HP.',
		shortDesc: 'On entry, heals an adjacent ally by 1/4 max HP.',
	},
	inversion: {
		name: 'Inversion',
		desc: 'On switch-in, this Pokemon sets Inverse Field. Stat changes this Pokemon receives are inverted, except those from Z-Power effects.',
		shortDesc: 'Sets Inverse Field and inverts its stat changes.',
	},
	armorize: {
		name: 'Armorize',
		desc: "This Pokemon's Normal-type moves become Steel-type moves and have their power multiplied by 1.2.",
		shortDesc: 'Normal moves become Steel type and have 1.2x power.',
	},
	argentdevotion: {
		name: 'Argent Devotion',
		desc: 'Includes Inner Focus. Once per entry, damaging a foe with a slicing move guards through the following turn. The next physical contact hit from a foe deals 30% less damage. Through the following turn, the next Veil Slash against that attacker ignores positive defensive stages. Mega Evolution puts Slash in the fourth move slot.',
		shortDesc: 'Inner Focus. First slicing hit readies a 30% contact parry and a Veil Slash riposte.',
	},
	coldlogic: {
		name: 'Cold Logic',
		desc: 'Prism Armor + Forewarn + Aftermath. Takes 20% less attack damage, or 40% less against super-effective attacks or on Crystal Cavern and Dark Crystal Cavern. Defense and Sp. Def are 4/3x on Cold Eclipse, Dark Crystal Cavern and Rainbow; immune to hail on Cold Eclipse. Forewarn reveals a strongest opposing move and removes foe Illusions; that move deals 25% less damage until switching out, excluding OHKO moves. Uses the stronger Prism Armor or learned-move reduction, not both. Psychic Terrain grants 2 Sp. Atk on a successful reveal and 20% Forewarn protection against moves, including fixed damage; a Psychic aura alone does not qualify.',
		shortDesc: 'Prism Armor + Forewarn + Aftermath; Aftermath also triggers on noncontact KOs.',
	},
	neutralization: {
		name: 'Neutralization',
		desc: "Once per target per move, when this Pokemon directly hits an opposing Pokemon, the target's higher attacking stat is lowered by 1 stage. Spread hits do not trigger this effect. This does not affect other Neutralization users or Pokemon immune to stat drops. While active, base field changes are neutralized, but Auras can still be created and remain active; Magic Room and Wonder Room end on entry but can be established afterward. Trick Room continues normally. Rainbow Field ends automatically. It also suppresses Royal Decree's stat reset, screen removal, and ongoing restrictions, including those granted by Empress and Royal Sun. Ice Spinner and Steel Roller still remove terrain normally.",
		shortDesc:
			"Hits lower the foe's higher offensive stat by 1; blocks base field changes, not Auras.",
	},
	aeviandream: {
		name: 'Aevian Dream',
		desc: "This Pokemon has Bad Dreams, Shed Skin, and Tough Claws's effects. When it enters battle as Musharna, it transforms into Musharna-Rejuv. If this Ability is suppressed, its Rejuv form reverts to the normal species until it switches out, even if suppression ends earlier.",
		shortDesc: 'Bad Dreams + Shed Skin + Tough Claws; transforms Musharna into Musharna-Rejuv.',
	},
	aevianfrost: {
		name: 'Aevian Frost',
		desc: 'Ice Body + Guts. Filter damage reduction is removed.',
		shortDesc: 'Ice Body + Guts.',
	},
	aeviantoxin: {
		name: 'Aevian Toxin',
		desc: 'Full Strong Jaw + Layered Coat + Merciless. Layered Coat includes Fur Coat and Overcoat: doubles Defense and preserves weather/powder protection and local field effects. Merciless guarantees critical hits against poisoned targets or on Corrosive, Corrosive Mist, Murkwater Surface and Wasteland fields, and has its Chessboard critical-ratio effect. Critical-hit immunity still applies. Drapion transforms into Drapion-Rejuv on entry.',
		shortDesc: 'Strong Jaw + Layered Coat + Merciless.',
	},
	aevianspark: {
		name: 'Aevian Spark',
		desc: 'Technician + Static + Early Bird. Weak moves gain power, contact may paralyze, and sleep ends faster. Tough Claws is removed.',
		shortDesc: 'Technician + Static + Early Bird.',
	},
	aeviangrief: {
		name: 'Aevian Grief',
		desc: 'Wonder Skin + Levitate + Magic Guard + Cursed Body. Flare Boost is removed.',
		shortDesc: 'Wonder Skin + Levitate + Magic Guard + Cursed Body.',
	},
	aevianrocket: {
		name: 'Aevian Rocket',
		desc: "When Veluza enters battle with this Ability, it changes into Veluza-Rejuv. It has Brute Force's Reckless power boost and Rock Head recoil protection, restores 1/3 of its maximum HP on switching out through Regenerator, ignores opposing Abilities with Mold Breaker, and doubles its Speed under Swift Swim's conditions. If this Ability is suppressed, its Rejuv form reverts to the normal species until it switches out, even if suppression ends earlier.",
		shortDesc:
			'Transforms Veluza into Veluza-Rejuv; Brute Force + Regenerator + Mold Breaker + Swift Swim.',
	},
	adaptivecore: {
		name: 'Adaptive Core',
		desc: 'Download + Defragment + Self Repair. Combines those three effects; Self Sufficient and Natural Cure are part of Self Repair, not separate added components.',
		shortDesc: 'Download + Defragment + Self Repair.',
	},
	aevianglacier: {
		name: 'Aevian Glacier',
		desc: 'On entry, Turtonator permanently transforms into Turtonator-Rejuv. This Pokemon also has the effects of Snow Warning, Ice Body, and Refrigerate. If this Ability is suppressed, its Rejuv form reverts to the normal species until it switches out, even if suppression ends earlier.',
		shortDesc: 'Transforms Turtonator into Turtonator-Rejuv; Snow Warning + Ice Body + Refrigerate.',
	},
	aevianbolt: {
		name: 'Aevian Bolt',
		desc: 'On entry, Druddigon permanently transforms into Druddigon-Rejuv. This Pokemon also has the effects of Storm Power, Static, and Volt Absorb. If this Ability is suppressed, its Rejuv form reverts to the normal species until it switches out, even if suppression ends earlier.',
		shortDesc: 'Transforms Druddigon into Druddigon-Rejuv; Storm Power + Static + Volt Absorb.',
	},
	powerdrill: {
		name: 'Power Drill',
		desc: "This Pokemon's drill moves have 1.5x power.",
		shortDesc: 'Drill moves have 1.5x power.',
	},
	predator: {
		name: 'Predator',
		desc: "Reverses stat changes except Z-Power. Raptor's Grip traps the first foe hit by a Flying attack each entry through the end of the next turn.",
		shortDesc: 'Contrary. First Flying hit each entry traps one foe through next turn.',
	},
	royalarmament: {
		name: 'Royal Armament',
		desc: "This Pokemon gains STAB on Steel-type moves and has Power Drill's effects.",
		shortDesc: 'Steel STAB + Power Drill.',
	},
	relentlesshunt: {
		name: 'Relentless Hunt',
		desc: "This Pokemon has Levitate. Its moves with 60 or less Base Power gain +1 priority; Cold Eclipse raises the threshold to 80. Priority-boosted moves gain 1.3x power in Cave, Fairy Tale, Volcanic, Crystal Cavern, Big Top, Rocky, Mountain, Snowy Mountain, New World and Dragon's Den.",
		shortDesc: 'Levitate; moves <=60 BP gain +1 priority; listed fields give 1.3x power.',
	},
	soulfire: {
		name: 'Soul Fire',
		desc: "This Pokemon draws in Fire- and Ghost-type moves to itself and is immune to Fire-type moves, Ghost-type moves, Will-O-Wisp, and damaging weather conditions, raising Attack and Special Attack by 1 stage when hit by them. Its Fire- and Ghost-type moves bypass type immunities, cannot hit Normal-type Pokemon with Ghost-type attacks, and are resisted by Steel- and Dark-type Pokemon. Burns caused by this Pokemon's Fire- and Ghost-type moves or Will-O-Wisp bypass burn immunities, Misty Terrain, and Mist. Fire- and Ghost-type moves from this Ability deal 4x damage to opposing Soul Fire users.",
		shortDesc:
			'Draws in and absorbs Fire/Ghost; burns bypass immunities; attacks ignore most resists.',
	},
	sinisterblaze: {
		name: 'Sinister Blaze',
		desc: 'This Ability cannot be suppressed, copied, or transferred. This Pokemon is burned on switch-in, even through Misty Terrain, and its burn can overwrite other status conditions. In Fairy Tale, Starlight Arena, New World, Burning Field, Volcanic Field, or Superheated Field, its Defense and Special Defense rise by 1 stage on entry. Its burn heals it. Burned foes lose an extra 1/16 max HP each turn. Once per turn, the user also recovers HP equal to the burn damage one foe actually takes. Its physical attacks are not weakened by burn. It is immune to hail and sandstorm damage and counts as Ice type in hail, snow, and ice fields, except for Abysseon and Divineon.',
		shortDesc:
			'Burned foes lose an extra 1/16 each turn. Heals from its own burn and one opposing burn per turn.',
	},
	stormsovereign: {
		name: 'Storm Sovereign',
		desc: 'Sets changeable Strong Winds; Gale Wings + Keen Eye; moves never miss. Strong Winds lasts 8 turns and can be replaced by another weather. This ability does not summon Windy Aura.',
		shortDesc: 'Sets changeable Strong Winds; Gale Wings + Keen Eye; moves never miss.',
	},
	highnoon: {
		name: 'High Noon',
		desc: 'Proficient + Dual Wield + Mega Launcher. Pulse and bullet moves gain Mega Launcher power; damaging moves never miss.',
		shortDesc: 'Proficient + Dual Wield + Mega Launcher.',
	},
	striker: {
		name: 'Striker',
		desc: "This Pokemon's kicking moves have 1.4x power.",
		shortDesc: 'Kicking moves have 1.4x power.',
	},
	perfectstriker: {
		name: 'Perfect Striker',
		desc: "This Pokemon has Striker, No Guard, and Libero's effects.",
		shortDesc: 'Striker + No Guard + Libero.',
	},
	silkendecoy: {
		name: 'Silken Decoy',
		desc: 'Mega Ariados spins a persistent cocoon, renewed when another Pokemon faints. It blocks status moves and status conditions while intact, and absorbs one damaging move including all its hits and secondary effects. Also has Insomnia, Self Sufficient, and Swarm.',
		shortDesc: 'Cocoon blocks a move, status and secondaries; Insomnia + Self Sufficient + Swarm.',
	},
	strikersmomentum: {
		name: "Striker's Momentum",
		desc: "This Pokemon has Striker, Defiant, and Libero's effects, and its moves cannot miss. Once per switch-in, a KO caused by this Pokemon raises its Speed by 1 stage.",
		shortDesc: 'Moves cannot miss; Striker + Defiant + Libero; first KO gives +1 Speed.',
	},
	ultraego: {
		name: 'Ultra Ego',
		desc: November16BalanceDescriptions.ultraego.desc,
		shortDesc: November16BalanceDescriptions.ultraego.shortDesc,
	},
	territorial: {
		name: 'Territorial',
		desc: 'Unnerve and Guard Dog effects. After surviving a whole opposing physical damaging move that hits its HP, raises Defense by 1 stage once per turn. Ally damage, residual damage and Substitute-only hits do not trigger it. Opposing forced switching is blocked, and Intimidate raises Attack by 1 stage instead of lowering it.',
		shortDesc: 'Unnerve + Guard Dog; surviving a foe physical move raises Defense once per turn.',
	},
	lunardread: {
		name: 'Lunar Dread',
		desc: 'Dishearten + Insomnia + Pressure. On entry, lowers adjacent foes Sp. Atk by 1 stage, blocked by Substitute and normal stat-drop protection. Prevents sleep and Yawn; Dark and Ghost attacks have 1.3x power. Local Pressure: lowers foes Defense and Sp. Def by 1 stage on entry (2 on Cold Eclipse), costs foes 1 extra PP (2 on Midnight Zone), and changes Underwater to Midnight Zone. No mark, damage-reduction or Ground critical-hit effects.',
		shortDesc: 'Dishearten + Insomnia + Pressure; has their local field effects.',
	},
	stillwaters: {
		name: 'Still Waters',
		desc: "This Pokemon has Cloud Nine, Magic Guard, and Unaware's effects.",
		shortDesc: 'Cloud Nine + Magic Guard + Unaware.',
	},
	ragingbeast: {
		name: 'Raging Beast',
		desc: "This Pokemon has Guts and Mold Breaker's effects.",
		shortDesc: 'Guts + Mold Breaker.',
	},
	scavenger: {
		name: 'Scavenger',
		desc: "This Pokemon has Overcoat, Big Pecks, and Regenerator's effects.",
		shortDesc: 'Overcoat + Big Pecks + Regenerator.',
	},
	toxicspines: {
		name: 'Toxic Spines',
		desc: "This Pokemon has Toxic Debris, Corrosion, and Merciless's effects.",
		shortDesc: 'Toxic Debris + Corrosion + Merciless.',
	},
	ultrainstinct: { name: 'Ultra Instinct', ...UltraInstinctDescription },
	duskdrive: {
		name: 'Dusk Ego',
		desc: 'This Pokemon has Precision, Opportunist, and Battle Fervor built in.',
		shortDesc: 'Precision + Opportunist + Battle Fervor.',
	},
	heartofthefurnace: {
		name: 'Heart of the Furnace',
		desc: November16BalanceDescriptions.heartofthefurnace.desc,
		shortDesc: November16BalanceDescriptions.heartofthefurnace.shortDesc,
	},
	rebornflower: {
		name: 'Reborn Flower',
		desc: "This Pokemon has Invigorate and Flower Veil's effects. It permanently becomes Florges-Reborn when it enters battle.",
		shortDesc: 'Invigorate + Flower Veil; permanently becomes Florges-Reborn on entry.',
	},

	// CAP
	mountaineer: {
		name: 'Mountaineer',
		shortDesc: 'On switch-in, this Pokemon avoids all Rock-type attacks and Stealth Rock.',
	},
	rebound: {
		name: 'Rebound',
		desc: 'On switch-in, this Pokemon blocks certain status moves and instead uses the move against the original user.',
		shortDesc: 'On switch-in, blocks certain status moves and bounces them back to the user.',

		move: '#magiccoat',
	},
	persistent: {
		name: 'Persistent',
		desc: 'The duration of Gravity, Heal Block, Magic Room, Safeguard, Tailwind, Trick Room, and Wonder Room is increased by 2 turns if the effect is started by this Pokemon.',
		shortDesc: 'When used, Gravity/Heal Block/Safeguard/Tailwind/Room effects last 2 more turns.',

		activate: '  [POKEMON] extends [MOVE] by 2 turns!',
	},
};

for (const [id, desc] of Object.entries(RosterExpansionDescriptions)) {
	let shortDesc = RosterExpansionShortDescriptions[id];
	if (!shortDesc) {
		shortDesc = desc
			.replace(/\bthis Pokemon's\b/gi, 'its')
			.replace(/\bthis Pokemon\b/gi, 'it')
			.replace(/\bmaximum HP\b/g, 'HP');
		if (shortDesc.length > 140) {
			const end = shortDesc.lastIndexOf(' ', 136);
			shortDesc = `${shortDesc.slice(0, end > 80 ? end : 136).replace(/[,;:. ]+$/, '')}…`;
		}
	}
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], desc, shortDesc };
}

AbilitiesText.soothingpresence = {
	name: 'Soothing Presence',
	desc: "Combines Friend Guard and Aroma Veil. Other allies take 25% less attack damage; this does not reduce the holder's damage taken. The holder and its allies are protected from Attract, Disable, Encore, Heal Block, Taunt, and Torment.",
	shortDesc: 'Other allies take 25% less attack damage. Holder and allies have Aroma Veil protection.',
};

AbilitiesText.steelplumage = {
	name: 'Steel Plumage',
	desc: "Once per entry, after surviving an opposing contact move's full hit sequence and taking actual HP damage, sets one layer of Spikes on that attacker's side. Normal Spikes layer limit applies.",
	shortDesc: 'Once/entry, surviving a foe contact attack sets Spikes on its side.',
};
AbilitiesText.venomcanticle = {
	name: 'Venom Canticle',
	desc: 'Damaging sound moves have 1.2x power. Damaging Normal-type sound moves become Poison-type. Status moves and targeting are unchanged.',
	shortDesc: 'Sound attacks: 1.2x power; Normal sound attacks become Poison.',
};
AbilitiesText.solarbud = {
	name: 'Solar Bud',
	desc: 'Once per entry, finishing a turn in effective sun stores one bud. The next Grass attack dealing HP damage to a foe consumes it to cure status and restore 1/8 maximum HP.',
	shortDesc: 'Once/entry: sun stores a bud; Grass HP damage spends it to cure status/heal 1/8.',
};
AbilitiesText.solarhydra = {
	name: 'Solar Hydra',
	desc: "Hydra Bond + Grassy Surge + Solar Power + Solar Bud. Once per entry, finishing a turn in effective sun stores a bud; the next Grass attack dealing opposing HP damage consumes it to cure status and heal 1/8 maximum HP. Solar Power's HP cost and field effects remain. No Self Repair.",
	shortDesc: 'Hydra Bond + Grassy Surge + Solar Power + one sun-charged Solar Bud per entry.',
};
AbilitiesText.dissonantecho = {
	name: 'Dissonant Echo',
	desc: 'Once per entry, the first resisted sound attack dealing opposing HP damage marks one foe after the attack. The next sound attack against that foe, through the end of the next turn, consumes the mark on attempt and treats resistance as neutral. Does not bypass immunity. Switching clears the mark. Spread attacks mark only their eligible primary foe, otherwise the first eligible foe in side order.',
	shortDesc:
		'Once/entry: resisted sound hit marks one foe; next sound attempt ignores its resistance.',
};
AbilitiesText.stormcalling = {
	name: 'Storm Calling',
	desc: 'Drizzle + full Liquid Voice + Dissonant Echo. Sound moves become Water-type (Ice on Icy Field) and gain 1.2x power. Once per entry a resisted sound attack dealing opposing HP damage marks one foe; the next sound attack against it through next turn consumes the mark on attempt and ignores resistance, not immunity. Target switching clears the mark.',
	shortDesc: 'Drizzle + Liquid Voice + Dissonant Echo (one marked foe per entry).',
};
AbilitiesText.mossarmor = {
	name: 'Moss Armor',
	desc: 'Levitate + Stamina + full Natural Cure. In addition, switching out heals 1/8 maximum HP only after a Grass attack dealt opposing HP damage on the current or immediately preceding turn, with no intervening action. Natural Cure still cures status and heals 1/3 maximum HP when it does so.',
	shortDesc: 'Levitate + Stamina + Natural Cure; conditional 1/8 Grass-attack switch healing.',
};
AbilitiesText.templechime = {
	name: 'Temple Chime',
	desc: "Full Elevate (Levitate and highest-stat boosts after move KOs). Once per entry, Heal Bell actually curing at least one status also resets only the user's negative Special Defense stages.",
	shortDesc: "Elevate; once/entry, a successful Heal Bell cure resets the user's negative SpD.",
};

AbilitiesText.searescuer = {
	name: 'Sea Rescuer',
	desc: 'Once per entry, the first Roost that actually restores HP lets the trainer choose a replacement after healing, if one is available. Switching abilities does not refresh this effect.',
	shortDesc:
		'Once per entry, the first Roost that actually restores HP lets the trainer choose a replacement after healing, if one is available. Switching abilities does not refresh this effect.',
};
AbilitiesText.dreepyvanguard = {
	name: 'Dreepy Vanguard',
	desc: "Full Stalwart, including its field effects. Once per entry, the first Dragon Darts dealing opposing HP damage removes Reflect if Physical or Light Screen if Special from each opposing side it damaged, after both darts finish. Uses Dragon Darts' actual higher-offense category. Ability changes do not refresh this effect.",
	shortDesc:
		"Full Stalwart, including its field effects. Once per entry, the first Dragon Darts dealing opposing HP damage removes Reflect if Physical or Light Screen if Special from each opposing side it damaged, after both darts finish. Uses Dragon Darts' actual higher-offense category. Ability changes do not refresh this effect.",
};
AbilitiesText.groundingtail = {
	name: 'Grounding Tail',
	desc: "Once per entry, the first Electric attack dealing opposing HP damage removes Sticky Web from the user's side. No Ground immunity or Speed boost. Ability changes do not refresh this effect.",
	shortDesc:
		"Once per entry, the first Electric attack dealing opposing HP damage removes Sticky Web from the user's side. No Ground immunity or Speed boost. Ability changes do not refresh this effect.",
};

// Compact selector rows. Full descriptions above remain authoritative.
const AbilitySelectorSummaries: { [id: string]: string } = {
	searescuer: 'Once per entry, Roost healing lets it switch out.',
	dreepyvanguard: 'Stalwart. Once per entry, Dragon Darts damage breaks the matching screen.',
	groundingtail: 'Once per entry, Electric damage clears Sticky Web from its side.',
	updraft: 'Flying moves ignore evasion boosts; first Flying hit per entry boosts an ally’s Speed.',
	bedrockclaw: 'Tough Claws; first Ground contact hit per entry breaks a screen.',
	rimeclaw: 'Tough Claws; first Ice contact hit per entry breaks a screen.',
	pincercrush: 'Tough Claws; first Steel contact hit per entry lowers the foe’s Defense.',
	galebloom: 'First Flying hit per entry boosts an adjacent ally’s Sp. Atk.',
	openingoverture: 'Once per entry, a successful sound move starts 3-turn Tailwind.',
	resonantblade: 'Slicing moves bypass screens and walls, but not Substitute.',
	icemirror: 'First direct hit per entry deals 25% less damage and lowers the attacker’s Speed.',
	breakaway: 'Once per entry, surviving a physical hit gives -1 Defense and +2 Speed.',
	fossilram: 'Rock Head; once per turn, recoil-move damage lowers the foe’s Speed.',
	trailbreaker: 'Immune to entry hazards. Rapid Spin can hit Ghost types.',
	armoredadvance: 'Own moves cannot lower defenses. Ground attacks ignore its offensive stat drops.',
	floehunter: 'Slush Rush; bites always crit slower foes in snow or hail, unless blocked.',
	headlongresolve:
		'Recoil moves ignore defense boosts; surviving recoil gives +1 Defense once per turn.',
	scorchsweep: 'Once per entry, recoil-move damage clears its side’s hazards.',
	opensky: 'While itemless: immune to entry hazards; Flying moves make no contact.',
	hovercannon: 'Levitate; above half HP, Bug and Electric attacks cannot miss or be redirected. Vikavolt upgrades Bug Buzz to Resonance Cannon.',
	keenhunt: 'Speed cannot be lowered by foes; Rock moves gain accuracy and crits vs. low-HP foes.',
	bloodchallenge:
		'First direct hit per entry deals 25% less damage; Counter also answers special hits.',
	mourningcoat: 'Fluffy; its extra Fire weakness ends after a teammate faints.',
	silksights: 'Compound Eyes; Electric moves ignore defense boosts on foes with lowered Speed.',
	currentcoil: 'Swift Swim; Coil also raises Sp. Atk.',
	silkshuriken: 'Water Shuriken becomes Bug-type: three hits, 20 power each. Priority unchanged.',
	toxicserenity: 'Poison Heal; Dragon moves cannot miss while poisoned.',
	stillwater: 'Water Absorb; absorbing Water at full HP grants +1 Sp. Def once per turn.',
};
for (const [id, shortDesc] of Object.entries(AbilitySelectorSummaries)) {
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], shortDesc };
}

AbilitiesText.malicewell = {
	name: 'Malice Well',
	desc: 'Full Flame Body: contact attackers have a 30% burn chance (60% on Volcanic Field); Cold Eclipse instead grants +1 Defense and Sp. Def on entry and disables contact burns. Once per actual entry, the first opposing damaging move that executes against this Pokemon grants +1 Sp. Atk after the entire move finishes if it remains active and survives, including Protect, misses and immunity. All hits and spread targets share one activation. Ally moves, self damage, residual damage and moves that never execute do not qualify. Ability changes or suppression do not reset usage. The activation is consumed even at +6; switching resets usage and normal stat stages, and Haze removes the boost without refreshing usage.',
	shortDesc:
		'Flame Body; first hostile damaging move per entry: +1 SpA after survival, even through Protect.',
};

AbilitiesText.reinflate = {
	name: 'Reinflate',
	desc: "Once per turn, after this Pokemon finishes a sound-based damaging move that deals actual HP damage to an opponent, it restores 1/8 of its maximum HP if it remains active and survives. All hits and spread targets share one activation. Substitute-only, ally, self, delayed, missed, protected and immune damage do not qualify. Status moves do not qualify. Heal Block prevents recovery, and ability suppression disables this effect. Ability changes do not refresh the turn's activation.",
	shortDesc: "Once per turn, after a sound move damages a foe's HP, restores 1/8 max HP.",
};

AbilitiesText.frightfulwings = {
	name: 'Frightful Wings',
	desc: "This Pokemon has Intimidate: on entry, it lowers adjacent opponents' Attack by 1 stage, respecting Intimidate's normal protections. Its Water-type attacks receive at least a 1.5x same-type attack bonus, even if it is not Water-type. This does not stack with Water STAB or reduce a stronger STAB bonus.",
	shortDesc: 'Intimidate; Water attacks receive at least 1.5x STAB without stacking.',
};

AbilitiesText.savageresolve = {
	name: 'Savage Resolve',
	desc: "Full Guts: Attack is multiplied by 1.5 while statused, and burn does not halve physical damage. Once per actual entry, after surviving an entire opposing damaging move that dealt actual HP damage while this Pokemon was already statused, it gains one Speed stage if still active. Status inflicted after a hit does not make that hit qualify. All hits and opponents share one activation. Substitute-only, ally, self, residual and delayed damage do not qualify. Switching resets usage; ability replacement and suppression do not. Suppression disables the effect. The Speed boost is an ordinary stat stage and does not remove paralysis's Speed penalty.",
	shortDesc:
		"Guts; once per entry, surviving a foe's HP-damaging attack while statused gives +1 Speed.",
};

AbilitiesText.gildedgrace = {
	name: 'Gilded Grace',
	...AbilityDescriptionOverrides.gildedgrace,
};

AbilitiesText.spentforce = {
	name: 'Spent Force',
	desc: 'After executing a damaging move, this Pokemon has half attack damage and Speed for the next two complete turns, then automatically recovers. The triggering move finishes at full power, including all hits and spread targets. Attacking during fatigue does not extend it, and status moves or waiting do not accelerate recovery. Executed misses, Protect and immunities trigger fatigue; prevented execution and charging-only turns do not. Switching clears fatigue. Suppression disables the penalties but does not reset or pause the timer, and ability replacement does not reset it. Fixed-damage moves retain their fixed damage.',
	shortDesc: 'After an attack, half damage and Speed for two complete turns; then recovers.',
};

AbilitiesText.pulsefiltration = {
	name: 'Pulse Filtration',
	desc: 'Full local Water Absorb and Liquid Ooze, plus Poison-move absorption: Water or Poison moves from another Pokemon heal 1/4 max HP once instead of hitting, even if healing fails. Water Absorb also heals 1/16 on its supported water fields; Liquid Ooze reverses drain, Leech Seed and Strength Sap recovery, doubled on Murkwater Surface or Wasteland. On entry, attempts 5-turn Murkwater Surface. While Swalot-Pulse is active, Underwater immediately becomes 5-turn Murkwater Surface, including after its entry field use is spent; field blockers and suppression still apply. This does not refresh an existing Murkwater Surface. Swalot-Pulse always uses Sludge Wave, Recover, Infestation, and Discharge.',
	shortDesc:
		'Water Absorb + Liquid Ooze; absorbs Poison; Swalot-Pulse turns Underwater into Murkwater.',
};

AbilitiesText.agonyflame = {
	name: 'Agony Flame',
	desc: 'Unnerve blocks opposing Berries and field Seeds. On Cold Eclipse, lowers opposing Speed on entry. Direct Fire and Dark hits block healing for 2 turns and have a 30% burn chance once per foe per move.',
	shortDesc: 'Unnerve. Fire and Dark hits block healing for 2 turns and have a 30% burn chance.',
};

AbilitiesText.pulseeruption = {
	name: 'Pulse Eruption',
	desc: "Camerupt-Pulse automatically receives Eruption, Snarl, Shadow Ball, and Earth Power in that order. Full Sturdy: OHKO moves fail, and direct move damage cannot KO this Pokemon from full HP. On entry, attempts to create or refresh Super-Heated Terrain for 5 turns, respecting normal field restrictions. Skill Swap fails. At Camerupt-Pulse's fixed 1 HP, Sturdy can prevent repeated direct hits; indirect damage and ability bypass remain effective.",
	shortDesc: 'Sturdy; Once per battle, tries to set Super-Heated Field for 3 turns. Blocks Skill Swap.',
};

// Approved October signature follow-ups.
Object.assign(AbilitiesText, {
	scrapbreaker: {
		name: 'Scrapbreaker',
		desc: "Full Mold Breaker. A connecting Gigaton Hammer removes the target side's Reflect, Light Screen and Aurora Veil before damage. Actual opposing HP damage also grounds the target as Smack Down; Substitute-only damage does not ground it. Normal accuracy, protection and consecutive-use restrictions remain.",
		shortDesc: 'Mold Breaker; Gigaton Hammer breaks screens and grounds foes it damages.',
	},
	toxicsignature: {
		name: 'Toxic Signature',
		desc: 'Full Unnerve, including its field effects. Poison attacks dealing opposing HP damage place one Toxic Spikes layer on that side only if none exists. Damaging attacks against poisoned targets ignore accuracy and evasion stages but retain their base accuracy and other accuracy modifiers.',
		shortDesc:
			'Unnerve; Poison HP hits lay a first Toxic Spikes layer; ignores stages vs poisoned foes.',
	},
	wickedweave: {
		name: 'Wicked Weave',
		desc: "Full Prankster. A successful status move readies the next contact attack to lower a foe's Speed by 1 after actual HP damage. The charge does not stack, is consumed by a qualifying hit, and expires at the end of the following turn.",
		shortDesc:
			'Prankster; successful status moves ready a contact-hit Speed drop through the next turn.',
	},
	vaultkeeper: {
		name: 'Vault Keeper',
		desc: "Full Prankster and Sticky Hold. While active, opposing moves cannot remove this side's Reflect, Light Screen or Aurora Veil. Normal expiration and damage bypass still work; applicable Mold Breaker effects bypass the protection.",
		shortDesc: "Prankster + Sticky Hold; protects this side's screens from opposing removal.",
	},
	masterkey: {
		name: 'Master Key',
		desc: 'Single-target status moves bypass Substitute and ignore opposing abilities under normal Mold Breaker rules. Accuracy, Protect, type/status immunities, Safeguard, terrain and Taunt still apply.',
		shortDesc: 'Single-target status moves bypass Substitute and ignore opposing abilities.',
	},
	groundingtail: {
		name: 'Grounding Tail',
		desc: 'Electric moves treat each Ground typing as a resistance instead of an immunity, retaining all other type factors, and cause no move recoil. Water/Ground takes neutral damage; Ground/Dragon takes quarter damage. Absorption abilities still block them, and incoming Ground attacks are unchanged.',
		shortDesc: 'Electric moves have no recoil and treat Ground immunity as resistance.',
	},
	flintfracture: {
		name: 'Flint Fracture',
		desc: "Connecting slicing moves remove the target side's Reflect and Aurora Veil before damage. Opposing HP damage applies stone splinters dealing 1/16 maximum HP at the end of this turn and the following turn. Reapplication refreshes, never stacks; switching clears splinters.",
		shortDesc:
			'Slicing attacks break Reflect/Veil; HP hits inflict two turns of 1/16 stone splinters.',
	},
	frozenfeast: {
		name: 'Frozen Feast',
		desc: "Full Strong Jaw. Ice moves dealing opposing HP damage lower each surviving target's Speed by 1 after the whole move, once per target, unless that move already successfully lowered its Speed. Biting attacks drain one quarter of their actual opposing HP damage if that target had negative Speed stages before the attack began. Normal draining interactions apply.",
		shortDesc:
			'Strong Jaw; Ice HP hits lower Speed once; bites drain 25% against already-slowed foes.',
	},
	cinderscales: {
		name: 'Cinder Scales',
		desc: 'Full Flame Body, Swarm and Shield Dust, including their field effects.',
		shortDesc: 'Flame Body + Swarm + Shield Dust.',
	},
	sporeshroud: {
		name: 'Spore Shroud',
		desc: 'Full Effect Spore. Contact attacks deal 0.75x damage; non-contact physical attacks are unaffected.',
		shortDesc: 'Effect Spore; takes 25% less damage from contact attacks.',
	},
	primevalhunt: {
		name: 'Primeval Hunt',
		desc: 'Multi-hit moves use their maximum hit count, gain 1.5x power and check accuracy once. The last hit lowers the foe’s Defense by one stage. Flinching raises Speed by one stage but still prevents acting. Electric Terrain entry raises Speed by one stage. Ashen Beach accuracy checks succeed unless the target has Unnerve.',
		shortDesc: 'Skill Link + Steadfast. The last hit of a multihit move lowers Defense by 1.',
	},
	rimebreaker: {
		name: 'Rimebreaker',
		desc: "Full Refrigerate, including its field boosts only for converted moves. Once per turn, an Ice move dealing opposing HP damage removes this side's Stealth Rock and one Spikes layer. Toxic Spikes and Sticky Web remain. Natural Ice moves receive no extra ability damage boost.",
		shortDesc: 'Refrigerate; Ice HP hits clear own Stealth Rock and one Spikes layer once per turn.',
	},
	twilightinstinct: {
		name: 'Twilight Instinct',
		desc: "The first opposing damaging HP hit each stay deals 0.75x damage. If an opponent damages this Pokemon before it acts, it prepares +1 priority for its next normally zero-priority damaging move on the following turn. One charge, consumed on attempt even if it misses or is protected; expires at that following turn's end. Status and already-prioritized moves receive no boost.",
		shortDesc:
			'First foe hit each stay deals 25% less; hit before acting readies a next-turn priority attack.',
	},
	duskdrive: {
		name: 'Dusk Ego',
		desc: 'Full Battle Fervor, Precision and Opportunist, including their field effects, entry behavior, item blocking, damage modifiers and boost-copy timing.',
		shortDesc: 'Battle Fervor + Precision + Opportunist.',
	},
	evaporate: {
		name: 'Evaporate',
		desc: 'Ends ordinary rain on entry. Clearing rain grants a Steam Veil once per stay, reducing the next special hit by 25%.',
		shortDesc: 'Ends ordinary rain on entry and takes 25% less damage from the next special hit.',
	},
	pressurekiln: {
		name: 'Pressure Kiln',
		desc: 'Stores half the actual HP damage from opposing direct moves, up to 1/4 maximum HP. Its next Fire attack dealing opposing HP damage consumes the reservoir and heals the stored amount. Residual, recoil, ally and Substitute-only damage do not fill it. Switching clears storage.',
		shortDesc:
			'Stores half foe move HP damage (cap 1/4 max HP); next Fire HP hit consumes it to heal.',
	},
	shattercrust: {
		name: 'Shattercrust',
		desc: "Full Crumbling Shell: physical HP hits set Stealth Rock on the attacker's side if absent (an allied attacker instead selects the opposing side), except on Water Surface, Underwater, Murkwater Surface and Swamp. Additionally, the first opposing physical HP hit each stay deals half damage; if this Pokemon survives it, adds one Spikes layer to the attacker's side.",
		shortDesc:
			'Crumbling Shell; first foe physical HP hit each stay deals half damage and scatters Spikes if survived.',
	},
	restorativechime: {
		name: 'Restorative Chime',
		desc: "Once per stay, a healing move that actually restores HP also cures the healed recipient's major status; Rest is excluded. Wish checks and consumes the originating entry's cure only when it heals its eventual recipient. Successful sound moves heal this Pokemon by 1/8 maximum HP once per turn.",
		shortDesc:
			'Healing moves cure a healed recipient once per stay (not Rest); successful sound moves heal 1/8 per turn.',
	},
	dissonantchime: {
		name: 'Dissonant Chime',
		desc: "Immune to opposing sound moves. Once per stay, a damaging sound move that deals opposing HP damage removes that target's positive stat stages. The use is spent only when a positive stage is removed.",
		shortDesc:
			'Immune to opposing sound; one sound HP hit per stay clears positive boosts when present.',
	},
	gravehunger: {
		name: 'Grave Hunger',
		desc: "Full Bad Dreams. Ghost attacks drain 25% of actual opposing HP damage, without adding drain to moves that already drain. While active, halves opposing active Pokemon's healing and gains the HP actually prevented. Combined new healing is capped at 1/8 maximum HP per turn; opposing healing stays reduced when this Pokemon is full or capped. Bench healing and switching-out Regenerator are unaffected. Normal healing blockers and drain interactions apply.",
		shortDesc:
			'Bad Dreams; Ghost HP hits drain 25%; halves foe healing and takes prevented HP (combined cap 1/8 per turn).',
	},
});

AbilitiesText.primevalhunger = {
	name: 'Primeval Hunger',
	desc: "Full Accumulation, including Stockpile, automatic releases, weather immunity and Fire/Ice damage protection. Draining attacks that damage a foe's HP and successful new Leech Seed applications by Leech Seed or Sappy Seed inflict Heal Block through the end of the following turn. Failed, or reflected seeds and residual seed ticks do not trigger this effect. After the whole move, lower one positive Attack or Sp. Atk stage of each affected foe, choosing the more boosted stat and Sp. Atk on ties. Never lowers an unboosted stat or grants the user a boost. Substitute-only damage does not trigger these effects; normal stat-drop protections apply.",
	shortDesc:
		'Accumulation; draining hits and new seeds briefly Heal Block and lower a positive attacking stage.',
};

AbilitiesText.razorreach = {
	name: 'Razor Reach',
	desc: 'Full Sharpness + Long Reach. Slicing moves have 1.5x power (except on Cold Eclipse), all attacks are non-contact, and entry grants +1 accuracy. Local Long Reach critical-hit and field effects: 0.9x move accuracy on Rocky/Grassy Field and 1.5x power on Mountain/Snowy Mountain. Replaces the former 1.3x slicing boost; no stacking with it.',
	shortDesc: 'Sharpness + full local Long Reach; all attacks non-contact; +1 accuracy on entry.',
};
AbilitiesText.witheringtouch = {
	name: 'Withering Touch',
	desc: 'Full Poison Touch + local Corrosion. Contact hits may poison. Corrosion permits poisoning Steel/Poison targets and Poison attacks bypass Steel immunity; foes becoming poisoned lose 1 Defense and Sp. Def stage. Has Corrosion field effects. Poison attacks that damage the HP of a foe already poisoned before that hit lower its Attack by 1 once per target per turn. Poison newly inflicted by that same hit does not qualify. No effect from Substitute-only or residual damage.',
	shortDesc:
		'Poison Touch + full Corrosion; Poison HP hits on already-poisoned foes lower Attack once/turn.',
};

AbilitiesText.anchorbridge = {
	name: 'Anchor Bridge',
	desc: November16BalanceDescriptions.anchorbridge.desc,
	shortDesc: November16BalanceDescriptions.anchorbridge.shortDesc,
};
AbilitiesText.railsight = {
	name: 'Rail Sight',
	desc: 'Full Stalwart, including its local field effects. Once per switch-in, surviving a whole opposing damaging move that hits HP stores a non-stacking 1.5x boost for the next Electric attack. Consumed when that attack executes, including misses, Protect or immunity; charge-only and interrupted turns do not consume it. Switching clears it.',
	shortDesc:
		'Stalwart; once/entry after surviving an opposing HP hit, next Electric attack has 1.5x power.',
};

AbilitiesText.dawnherald = {
	name: 'Dawn Herald',
	desc: 'On entry, summons sun for 5 turns (8 with Heat Rock).',
	shortDesc: 'Drought. Daybreak charges once per foe hit by Fire or Bug moves. Restores sun or heals in sun.',
};

AbilitiesText.venomignition = {
	name: 'Venom Ignition',
	desc: 'Fire-type damaging attacks deal 1.2x damage against a poisoned or badly poisoned target. Status is checked when each hit is calculated. Does not consume poison, cause burns or add residual damage.',
	shortDesc: 'Fire attacks deal 1.2x damage against poisoned targets.',
};

AbilitiesText.transfixinggaze = {
	name: 'Transfixing Gaze',
	desc: 'Full local Frisk: removes opposing Illusions, reveals their held items, and each revealed item holder has a 30% chance of Embargo. While this Pokemon remains active with its ability functioning, opposing moves cannot switch their user out. Damage, stat changes and other move effects still occur. Manual switching, forced switching and item-triggered switches remain allowed. The first opposing pivot stopped each entry is also Disabled through the following turn.',
	shortDesc: 'Frisk; opposing moves cannot pivot while this Pokemon remains active.',
};

AbilitiesText.freshplumage = {
	name: 'Fresh Plumage',
	desc: 'Full local Natural Cure: cures status when switching out and heals 1/3 maximum HP only when curing a status; Bewitched Woods cures status at turn end without that heal. The first successful Flying damaging move each entry deals 1.2x damage across its entire hit sequence. Misses, Protect and immunity do not consume it; damaging a Substitute does. No additional recoil protection or Body Press bonus. Switching back in resets the Flying bonus.',
	shortDesc: 'Natural Cure; first successful Flying attack each entry deals 1.2x damage.',
};

// Approved scouting component distribution; preserve the existing signature descriptions.
for (const [id, extra] of Object.entries({
	silksights:
		' Full local Keen Eye prevents opposing accuracy drops, ignores evasion boosts and reveals opposing Illusions on activation. Mirror Arena grants +1 accuracy and Laser Focus; shared accuracy entry rewards apply once.',
	longreach:
		' Full local Keen Eye prevents opposing accuracy drops, ignores evasion boosts and reveals opposing Illusions on activation. Mirror Arena grants +1 accuracy and Laser Focus; shared accuracy entry rewards apply once.',
	astralward:
		' Full local Anticipation reveals opposing Illusions and alerts to a super-effective or OHKO move. On Psychic Terrain, it gains +2 Special Attack only if no threat triggered the early alert.',
	calculatedshot:
		' Full local Frisk reveals opposing Illusions (including itemless foes), reveals held items and independently has a 30% chance to Embargo each opposing item holder for 5 turns.',
	slipstream:
		' Full local Keen Eye prevents opposing accuracy drops, ignores evasion boosts and reveals opposing Illusions on activation. Mirror Arena grants +1 accuracy and Laser Focus; shared accuracy entry rewards apply once.',
	nighthunt:
		' Full local Frisk reveals opposing Illusions (including itemless foes), reveals held items and independently has a 30% chance to Embargo each opposing item holder for 5 turns. Full local Illuminate prevents opposing accuracy drops and ignores evasion boosts. Mirror Arena lowers opposing accuracy by 1; Starlight Arena raises Special Attack by 2 and places Spotlight on the first adjacent ally in multi-active battles. Shared Illusion reveals occur once.',
})) {
	AbilitiesText[id as ID].desc = (AbilitiesText[id as ID].desc || '') + extra;
}

// Run after all approved overrides so every consumer receives the same compact summary.
for (const [id, entry] of Object.entries(AbilitiesText)) {
	entry.shortDesc = getAbilitySelectorSummary(
		id,
		entry.shortDesc || entry.desc || '',
		part =>
			AbilitiesText[part as ID]?.name ||
			(
				{
					blackviper: 'Black Viper',
					currentcoil: 'Current Coil',
					soulpyre: 'Soul Pyre',
					dishearten: 'Dishearten',
				} as { [id: string]: string }
			)[part] ||
			'',
	);
}

// PULSE field generation has one persistent attempt per individual per battle.
for (const id of [
	'nightmarepulse',
	'pulsewaste',
	'pulsefiltration',
	'pulseblockade',
	'pulsetriad',
	'pulsebulwark',
	'pulseeruption',
] as const) {
	const entry = AbilitiesText[id];
	if (entry?.desc)
		entry.desc +=
			' Field creation or refresh is attempted only once per battle per holder, even if blocked; switching, suppression, revival, or ability changes never reset this use.';
}
AbilitiesText.pulsetriad.desc = (AbilitiesText.pulsetriad.desc || '') +
	' Magnezone-Pulse automatically receives Flash Cannon, Discharge, Recover, and Autotomize in that order.';

AbilitiesText.desertrift.desc = (AbilitiesText.desertrift.desc || '') +
	' Its Desert Field creation or refresh is attempted once per battle; switching or ability changes do not reset it. Mountain Rift retains its explicit field-transition exceptions.';

AbilitiesText.pulsewaste.shortDesc =
	'Muk-Pulse: 3-turn Swamp. Protean + Poison Touch + Regenerator; fixed moves.';
AbilitiesText.pulseblockade.desc = (AbilitiesText.pulseblockade.desc || '') +
	' Avalugg-Pulse always uses Avalanche, Earthquake, Hammer Arm, and Heavy Slam; it cannot use Recover.';
AbilitiesText.pulseeruption.desc = (AbilitiesText.pulseeruption.desc || '') +
	' Camerupt must be at full HP immediately before Pulse Evolution or it faints before its HP is converted to 1.';

AbilitiesText.soulsiphon.desc = (AbilitiesText.soulsiphon.desc || '') +
	' Includes full local Flash Fire: absorbs Fire outside Cold Eclipse, gains its Fire boost on Burning or grounded Volcanic Field, and gains +1 Defense and Special Defense on Cold Eclipse entry instead of absorbing Fire.';
AbilitiesText.soulsiphon.shortDesc = 'Flash Fire; Fire/Ghost hits drain HP and block healing.';
AbilitiesText.soulcremation.desc = (AbilitiesText.soulcremation.desc || '') +
	' Soul Siphon includes Flash Fire. On Infernal Eclipse entry, Flame Body grants +1 Defense and Special Defense, and Flash Fire activates its Fire power-up. Cold Eclipse stops Fire absorption and contact burns.';

AbilitiesText.gentlescales = { name: 'Gentle Scales', ...AbilityDescriptionOverrides.gentlescales };
AbilitiesText.hivecourier = { name: 'Hive Courier', ...AbilityDescriptionOverrides.hivecourier };
AbilitiesText.deepchill = { name: 'Deep Chill', ...AbilityDescriptionOverrides.deepchill };
AbilitiesText.dredger = { name: 'Dredger', ...AbilityDescriptionOverrides.dredger };

AbilitiesText.grapplingclaws = {
	name: 'Grappling Claws',
	...AbilityDescriptionOverrides.grapplingclaws,
};

// Apply after legacy text assembly so full descriptions and selectors share the reviewed wording.
for (const [id, text] of Object.entries(AbilityDescriptionOverrides)) {
	if (AbilitiesText[id as ID]) Object.assign(AbilitiesText[id as ID], text);
}

// Final display-only pass runs after all reviewed and legacy overrides.
for (const [id, entry] of Object.entries(AbilitiesText)) {
	entry.shortDesc = getAbilitySelectorSummary(
		id,
		entry.shortDesc || entry.desc || '',
		part => AbilitiesText[part as ID]?.name || '',
	);
}

for (const [id, name] of [
	['vendetta', 'Vendetta'],
	['silksights', 'Silk Sights'],
	['steadyaim', 'Steady Aim'],
]) {
	AbilitiesText[id as ID] = { name, ...AbilityDescriptionOverrides[id] };
}

for (const [id, name] of [
	['freeflight', 'Free Flight'],
	['entrenched', 'Entrenched'],
	['voidomen', 'Void Omen'],
])
	AbilitiesText[id as ID] = { name, ...AbilityDescriptionOverrides[id] };

AbilitiesText.steadyswimmer = { name: 'Steady Swimmer', ...AbilityDescriptionOverrides.steadyswimmer };

Object.assign(AbilitiesText, {
	hauntingveil: {
		desc: "Cursed Body + Infiltrator. Damaging hits have a 30% chance to Disable the attacker's move. Its moves bypass Substitute, Reflect, Light Screen, Aurora Veil, Safeguard and Mist.",
		shortDesc: 'Cursed Body + Infiltrator.',
	},
	parentalbond: {
		desc: 'Mold Breaker: moves ignore bypassable opposing abilities. Eligible attacks hit twice; the second hit deals 80% damage. Existing multi-hit moves, spread hits, charging or delayed attacks, Z/Max moves and moves barred from extra hits are excluded. Contact moves have 1.3x power. Normal- and Fighting-type moves can hit Ghosts. Cannot be suppressed.',
		shortDesc: 'Mold Breaker; eligible attacks hit twice; stronger contact moves; hits Ghosts.',
	},
	ironwill: {
		desc: 'Takes 20% less attack damage, plus a further 25% reduction against super-effective attacks or on Crystal Cavern and Dark Crystal Cavern (40% total). Defense and Sp. Def are 4/3x on Cold Eclipse, Dark Crystal Cavern and Rainbow. Heals 1/16 max HP each turn. Immune to sandstorm and hail damage. Raises the critical-hit rate by one stage; tail moves have 1.5x power.',
		shortDesc: 'Prism Armor, Self-Sufficient and Whiplash.',
	},
	calderacore: {
		desc: 'Solid Rock + Magma Armor. Two hits taken charge a Fire/Ground hit that calls sun. Then vents for two turns. The charged hit heals 1/8 max HP.',
		shortDesc: 'Solid Rock + Magma Armor. Take two hits, then land a Fire/Ground hit for sun. Two-turn cooldown.',
	},
	razorcurrent: {
		desc: 'Strong Jaw + Rough Skin. Two Water/Dark hits charge a bite that calls rain. Then circles for two turns.',
		shortDesc: 'Strong Jaw + Rough Skin. Two Water/Dark hits charge a bite that calls rain. Two-turn cooldown.',
	},
});

for (const [id, name] of [
	['shadowdouble', 'Shadow Double'],
	['crossfire', 'Crossfire'],
	['hauntingveil', 'Haunting Veil'],
])
	AbilitiesText[id as ID] = { name, ...AbilityDescriptionOverrides[id] };

AbilitiesText.auraconvergence = {
	name: 'Aura Convergence',
	...AbilityDescriptionOverrides.auraconvergence,
};

AbilitiesText.crescentrend = { name: 'Crescent Rend', ...AbilityDescriptionOverrides.crescentrend };

AbilitiesText.solartrap = { name: 'Solar Trap', ...AbilityDescriptionOverrides.solartrap };
AbilitiesText.auraguard = { name: 'Aura Guard', ...AbilityDescriptionOverrides.auraguard };
AbilitiesText.auraprecision = { name: 'Aura Precision', ...AbilityDescriptionOverrides.auraprecision };
AbilitiesText.predator = { name: 'Predator', ...AbilityDescriptionOverrides.predator };

import { SelectedAbilityDescriptions } from '../selected-mega-simplification-data';
Object.assign(AbilitiesText, SelectedAbilityDescriptions);

import { GmaxRedesignDescriptions } from '../gmax-passive-data';
Object.assign(AbilitiesText, GmaxRedesignDescriptions);

import { GrapplingClawsDescription } from '../targeted-passive-reworks';
AbilitiesText.grapplingclaws = { name: 'Grappling Claws', ...GrapplingClawsDescription };

for (const id of [
	'pressure',
	'lunardread',
	'moonlightvigil',
	'royalescort',
	'irondominion',
] as const) {
	AbilitiesText[id] = { ...AbilitiesText[id], desc: AbilityDescriptionOverrides[id].desc };
}
AbilitiesText.pressure.shortDesc = AbilityDescriptionOverrides.pressure.shortDesc;

for (const id of ['scaleshelter', 'roughscale'] as const)
	AbilitiesText[id] = { ...AbilitiesText[id], ...AbilityDescriptionOverrides[id] };

AbilitiesText.baitedbloom = {
	...AbilitiesText.baitedbloom,
	...AbilityDescriptionOverrides.baitedbloom,
};
AbilitiesText.slipstream = { ...AbilitiesText.slipstream, ...AbilityDescriptionOverrides.slipstream };

import { BurningRageDescription } from '../burning-rage-display';
AbilitiesText.burningrage = { name: 'Burning Rage', ...BurningRageDescription };
import { SovereignDescriptions } from '../sovereign-approved-data';
for (const [id, details] of Object.entries(SovereignDescriptions))
	Object.assign(AbilitiesText[id as ID], details);

Object.assign(AbilitiesText.burningspirit, BurningSpiritDescription);
import { PassiveCleanupDescriptions } from '../passive-cleanup-approved';
for (const [id, details] of Object.entries(PassiveCleanupDescriptions)) {
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], ...details };
}
AbilitiesText.venompincer.name = 'Venom Pincer';

AbilitiesText.unbridledwrath.name = 'Unbridled Wrath';

Object.assign(AbilitiesText.ragingstorm, AbilityDescriptionOverrides.ragingstorm);

Object.assign(AbilitiesText.toxicspines, AbilityDescriptionOverrides.toxicspines);

import { CastformDescriptions } from '../castform-split';
for (const [id, details] of Object.entries(CastformDescriptions))
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], ...details };
AbilitiesText.perfectforecast.name = 'Perfect Forecast';

import { IllusionDescriptions } from '../illusion-split';
for (const [id, details] of Object.entries(IllusionDescriptions))
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], ...details };
AbilitiesText.perfectillusion.name = 'Perfect Illusion';

import { NidoDescriptions } from '../nido-approved';
for (const [id, details] of Object.entries(NidoDescriptions))
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], ...details };
AbilitiesText.patriarchswrath.name = 'Royal Onslaught';
AbilitiesText.matriarchsvigil.name = 'Royal Aegis';

for (const id of ['relentlesshunt', 'voidomen', 'venombastion'])
	Object.assign(AbilitiesText[id as ID], AbilityDescriptionOverrides[id]);

for (const id of ['heatcoil', 'inversion', 'ironmountain'])
	Object.assign(AbilitiesText[id as ID], AbilityDescriptionOverrides[id]);

import { FinalPassiveDescriptions } from '../final-passive-migrations';
import { FamilyReplacementDescriptions } from '../family-replacements';
for (const [id, details] of Object.entries({
	...FinalPassiveDescriptions,
	...FamilyReplacementDescriptions,
}))
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], ...details };

for (const id of ['encorearia', 'marvelscale', 'tidalvoice'])
	Object.assign(AbilitiesText[id as ID], AbilityDescriptionOverrides[id]);

for (const id of ['ultraego', 'perfectego', 'unleashedego', 'primalego'])
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], ...AbilityDescriptionOverrides[id] };

AbilitiesText.ruinedsky = { name: 'Ruined Sky', ...AbilityDescriptionOverrides.ruinedsky };
for (const [id, name] of Object.entries({
	disastercall: 'Disaster Call',
	apocalypticflame: 'Apocalyptic Flame',
	rupturedheaven: 'Ruptured Heaven',
	burningquake: 'Burning Quake',
}))
	AbilitiesText[id as ID] = { name, ...AbilityDescriptionOverrides[id] };
AbilitiesText.badseeds = { name: 'Bad Seeds', ...AbilityDescriptionOverrides.badseeds };
AbilitiesText.wintersmalice = { name: "Winter's Malice", ...AbilityDescriptionOverrides.wintersmalice };

for (const [id, name] of Object.entries({
	bloomingsun: 'Blooming Sun',
	skywarden: 'Skywarden',
	steelwingescort: 'Steelwing Escort',
	crescentrend: 'Crescent Rend',
}))
	AbilitiesText[id as ID] = { name, ...AbilityDescriptionOverrides[id] };

AbilitiesText.swiftvenom = { name: 'Swift Venom', ...AbilityDescriptionOverrides.swiftvenom };

AbilitiesText.glacialheart = { name: 'Glacial Heart', ...AbilityDescriptionOverrides.glacialheart };

AbilitiesText.requiem = { name: 'Requiem', ...AbilityDescriptionOverrides.requiem };

AbilitiesText.soulreaver = { name: 'Soul Reaver', ...AbilityDescriptionOverrides.soulreaver };
AbilitiesText.wickedsnare = { name: 'Wicked Snare', ...AbilityDescriptionOverrides.wickedsnare };
AbilitiesText.sweetsanctuary = {
	name: 'Sweet Sanctuary',
	...AbilityDescriptionOverrides.sweetsanctuary,
};

AbilitiesText.silenthunter = { name: 'Silent Hunter', ...AbilityDescriptionOverrides.silenthunter };

import { DissonantEchoDescriptions } from '../dissonant-echo';
for (const [id, details] of Object.entries(DissonantEchoDescriptions))
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], ...details };

import { PrimarinaApprovedDescriptions } from '../primarina-approved';
for (const [id, text] of Object.entries(PrimarinaApprovedDescriptions))
	Object.assign(AbilitiesText[id as ID], text);

import { SeasonalStrikers } from '../seasonal-strikers';
for (const [id, { name, shortDesc, desc }] of Object.entries(SeasonalStrikers)) {
	AbilitiesText[id as ID] = { name, shortDesc, desc };
}

import { QueuedAbilityDescriptions } from '../queued-abilities-approved';
for (const [id, text] of Object.entries(QueuedAbilityDescriptions))
	AbilitiesText[id as ID] = {
		name: (
			{
				seasonalstride: 'Seasonal Stride',
				sheddecoy: 'Shed Decoy',
				varietyrush: 'Variety Rush',
				springfur: 'Spring Fur',
				magneticcommand: 'Magnetic Command',
				noseformation: 'Nose Formation',
				plushwhiplash: 'Plush Whiplash',
				silkensalvo: 'Silken Salvo',
				abyssalclaws: 'Abyssal Claws',
				antlioninstinct: 'Antlion Instinct',
				burrowambush: 'Burrow Ambush',
				leviathanwake: 'Leviathan Wake',
				ringmaster: 'Ringmaster',
			} as { [id: string]: string }
		)[id],
		...text,
	};

import { SwalotVespiquenDescriptions } from '../swalot-vespiquen-approved';
for (const [id, text] of Object.entries(SwalotVespiquenDescriptions)) AbilitiesText[id as ID] = { ...text };

import { FairyEclipseDescriptions } from '../fairy-eclipse-approved';
for (const [id, text] of Object.entries(FairyEclipseDescriptions)) AbilitiesText[id as ID] = text;

import { RivalSupportDescriptions } from '../rival-support-descriptions';
for (const [id, text] of Object.entries(RivalSupportDescriptions)) AbilitiesText[id as ID] = text;

import { PearlHydraulicDescriptions } from '../pearl-hydraulic-approved';
for (const [id, text] of Object.entries(PearlHydraulicDescriptions)) AbilitiesText[id as ID] = text;

import { CalculatedTrajectoryDescriptions } from '../calculated-trajectory-approved';
for (const [id, text] of Object.entries(CalculatedTrajectoryDescriptions))
	AbilitiesText[id as ID] = text;

import { BoneSpoilsInfernalDescriptions } from '../bone-spoils-infernal-approved';
for (const [id, text] of Object.entries(BoneSpoilsInfernalDescriptions)) AbilitiesText[id as ID] = text;

import { StarterFinishDescriptions } from '../starter-finish-approved';
for (const [id, text] of Object.entries(StarterFinishDescriptions)) AbilitiesText[id as ID] = text;

import { AuraGazeDescriptions } from '../aura-gaze-approved';
for (const [id, text] of Object.entries(AuraGazeDescriptions)) AbilitiesText[id as ID] = text;

import { WeatherChoiceDescriptions } from '../weather-choice-approved';
for (const [id, text] of Object.entries(WeatherChoiceDescriptions)) AbilitiesText[id as ID] = text;

import { ChampionMeteorDescriptions } from '../champion-meteor-approved';
for (const [id, text] of Object.entries(ChampionMeteorDescriptions)) AbilitiesText[id as ID] = text;

import { AdaptiveArsenalDescriptions } from '../adaptive-arsenal-approved';
for (const [id, text] of Object.entries(AdaptiveArsenalDescriptions)) AbilitiesText[id as ID] = text;

import { GarchompPoiseDescriptions } from '../garchomp-poise-approved';
for (const [id, text] of Object.entries(GarchompPoiseDescriptions)) AbilitiesText[id as ID] = text;

AbilitiesText.gulpmissile.desc = (AbilitiesText.gulpmissile.desc || '') +
	' Firing a projectile heals a surviving Cramorant by 1/8 max HP once per turn.' +
	' Species passive on all three Cramorant forms, replacing Gluttony; works independently of the selected ability and preserves it through loading and discharge. Water Surface/Underwater force Gulping on entry or terrain change; Electric/Factory/Short-Circuit make Surf load Gorging. Underwater projectile damage is quarter target max HP multiplied by ordinary Water effectiveness (zero if Water-immune); other fields keep the ordinary quarter-HP projectile.';

import { CramorantGoodraKommoDescriptions } from '../cramorant-goodra-kommo-approved';
for (const [id, text] of Object.entries(CramorantGoodraKommoDescriptions))
	AbilitiesText[id as ID] = text;

import { LostFourDescriptions } from '../lost-four-approved';
for (const [id, text] of Object.entries(LostFourDescriptions)) AbilitiesText[id as ID] = text;

import { ConciseAbilityDescriptions } from '../concise-ability-descriptions';
for (const [id, text] of Object.entries(ConciseAbilityDescriptions))
	Object.assign((AbilitiesText[id as ID] ||= { name: id }), text);
AbilitiesText.coilup.name = 'Coil Up';

AbilitiesText.racingspirit = {
	name: 'Racing Spirit',
	shortDesc: 'Rock Head + Limber.',
	desc: 'Rock Head + Limber: prevents move recoil except Struggle; prevents and cures paralysis and blocks opposing Speed drops. Crash damage, Life Orb and self-inflicted Speed costs still apply.',
};

import { AlcremieDescriptions } from '../alcremie-approved';
for (const [id, text] of Object.entries(AlcremieDescriptions)) AbilitiesText[id as ID] = text;

Object.assign(AbilitiesText.matriarchsvigil, NidoDescriptions.matriarchsvigil);

AbilitiesText.tirelessmuscle = {
	name: 'Tireless Muscle',
	shortDesc: 'Inner Focus; end-turn heals 1/16 HP after surviving opposing attack HP damage.',
	desc: 'Full local Inner Focus prevents flinching and Intimidate Attack drops. At the end of a turn in which it survived opposing direct damaging-move HP damage, heals 1/16 max HP once. Recoil, allied attacks, Substitute-only hits and residual damage do not qualify. Normal healing modifiers and Heal Block apply.',
};

import { FossilDescriptions } from '../fossil-drain-approved';
for (const [id, text] of Object.entries(FossilDescriptions))
	AbilitiesText[id as ID] = {
		name: id === 'bloodsickle' ? 'Blood Sickle' : 'Grasping Current',
		...text,
	};

AbilitiesText.crystalward = {
	name: 'Crystal Ward',
	shortDesc: 'Blocks opposing ball/bomb moves for itself and adjacent allies.',
	desc: 'Opposing ball/bomb moves cannot hit this Pokemon or adjacent active allies. Uses the ball/bomb move classification only, without other Bulletproof effects. Allied Pollen Puff still works. Protection ends when the holder leaves, faints or is suppressed, and respects Mold Breaker and Ability Shield.',
};

AbilitiesText.agonyflame.desc =
	'Unnerve blocks opposing Berries and field Seeds. On Cold Eclipse, lowers opposing Speed on entry. Direct Fire and Dark hits block healing for 2 turns and have a 30% burn chance once per foe per move.';

AbilitiesText.barbharvest = {
	name: 'Mineral Grip',
	shortDesc: 'Suction Cups. Removing Stealth Rock on entry heals 1/8 max HP.',
	desc: 'Full local Suction Cups. On each genuine switch-in, absorbs and removes Stealth Rock from its own side before it causes entry damage. Removing the stones restores 1/8 of its maximum HP.',
};

AbilitiesText.rimeboundspirit = {
	name: 'Rimebound Spirit',
	shortDesc: 'Heatproof; immune to wind moves.',
	desc: 'Full local Heatproof halves incoming Fire attack power and burn damage, retaining its field interactions. Immune to wind-flagged moves targeting it, including its part of a spread move. It is grounded without Levitate. As a species passive it persists through selected-ability suppression; Mold Breaker can bypass its breakable effects.',
};

import { StunfiskDescriptions } from '../stunfisk-approved';
for (const [id, text] of Object.entries(StunfiskDescriptions))
	AbilitiesText[id as ID] = {
		name: (
			{
				livewiretrap: 'Livewire Trap',
				mudflatdynamo: 'Mudflat Dynamo',
				ironclamp: 'Iron Clamp',
				baitedcounter: 'Baited Counter',
			} as { [id: string]: string }
		)[id],
		...text,
	};

import { LoreEntryDescriptions } from '../lore-entry-approved';
for (const [id, text] of Object.entries(LoreEntryDescriptions))
	Object.assign((AbilitiesText[id as ID] ||= { name: id }), text);
import { GuardPassiveDescriptions } from '../guard-passives-approved';
for (const [id, text] of Object.entries(GuardPassiveDescriptions))
	Object.assign((AbilitiesText[id as ID] ||= { name: id }), text);
import { GrandStrategyDescription } from '../grand-strategy';
AbilitiesText.grandstrategy = { name: 'Grand Strategy', ...GrandStrategyDescription };
delete AbilitiesText.warpath;

import { ApprovedReworkDescriptions } from '../approved-ability-reworks';
Object.assign(AbilitiesText, ApprovedReworkDescriptions);
delete AbilitiesText.armoredadvance;
delete AbilitiesText.trailbreaker;

import { SandslashDescriptions } from '../sandslash-rework';
Object.assign(AbilitiesText, SandslashDescriptions);
for (const id of ['bedrockclaw', 'rimeclaw', 'dunerunner', 'frostrunner'] as const)
	delete AbilitiesText[id];

import { EeveeCloysterDescriptions } from '../eeveelution-cloyster-approved';
Object.assign(AbilitiesText, EeveeCloysterDescriptions);

import { StanceDisguiseDescriptions } from '../stance-disguise-aggron';
Object.assign(AbilitiesText, StanceDisguiseDescriptions);

import { HydreigonDescriptions } from '../hydreigon-approved';
Object.assign(AbilitiesText, HydreigonDescriptions);

Object.assign(AbilitiesText.solarmimicry, {
	shortDesc: 'Bug STAB and resistances. Always treated as sunny. Solar Blade lowers Speed by 1.',
	desc: 'Bug STAB and resistances. Always treated as sunny. Solar Blade lowers Speed by 1.',
});

import { MeloettaDescriptions } from '../meloetta-encore';
Object.assign(AbilitiesText, MeloettaDescriptions);

import { AbilityProseAudit } from '../ability-prose-audit';
// Description edits must preserve battle messages referenced by other abilities (e.g. Cloud Nine → Air Lock).
for (const [id, descriptions] of Object.entries(AbilityProseAudit)) {
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], ...descriptions };
}

import { MewtwoDescriptions } from '../mewtwo-approved';
Object.assign(AbilitiesText, MewtwoDescriptions);

import { SeasonalBirdDescriptions } from '../seasonal-birds';
Object.assign(AbilitiesText, SeasonalBirdDescriptions);

import { JirachiDescriptions } from '../jirachi-approved';
Object.assign(AbilitiesText, JirachiDescriptions);

import { RegiDescriptions } from '../regi-approved';
Object.assign(AbilitiesText, RegiDescriptions);

import { EjectDescription } from '../rotom-eject';
AbilitiesText.eject = EjectDescription;

import { ShortDescriptionAudit } from '../short-description-audit';
for (const [id, shortDesc] of Object.entries(ShortDescriptionAudit)) {
	const abilityId = id as Lowercase<string>;
	AbilitiesText[abilityId] = { ...AbilitiesText[abilityId], shortDesc };
}
for (const id of ['asoneglastrier', 'asonespectrier'] as const)
	AbilitiesText[id].desc = ShortDescriptionAudit[id];

import { RipenSeedDescriptions } from '../ripen-seeds';
Object.assign(AbilitiesText, RipenSeedDescriptions);

import { PrimordialDescriptions } from '../primordial-approved';
Object.assign(AbilitiesText, PrimordialDescriptions);

import { PowerDrillBatchDescriptions } from '../power-drill-batch';
Object.assign(AbilitiesText, PowerDrillBatchDescriptions);

import { AuditCleanupDescriptions } from '../audit-cleanup-approved';
Object.assign(
	AbilitiesText,
	Object.fromEntries(Object.entries(AuditCleanupDescriptions).map(([id, text]) => [id, { ...text }])),
);

import { CurrentAbilityDescriptionCleanup } from '../current-ability-description-cleanup';
Object.assign(AbilitiesText, CurrentAbilityDescriptionCleanup);

AbilitiesText.aevianking = { name: 'Aevian King', ...AbilityDescriptionOverrides.aevianking };
AbilitiesText.serratedscales = {
	name: 'Serrated Scales',
	...AbilityDescriptionOverrides.serratedscales,
};

AbilitiesText.aevianascendance = {
	name: 'Aevian Ascendance',
	...AbilityDescriptionOverrides.aevianascendance,
};

AbilitiesText.aevianweb = { name: 'Aevian Web', ...AbilityDescriptionOverrides.aevianweb };

AbilitiesText.longreach = {
	name: 'Long Reach',
	shortDesc: 'Moves do not make contact.',
	desc: 'Moves do not make contact. On Mountain, damaging moves gain 1.5× power.',
};

AbilitiesText.razorreach = {
	name: 'Razor Reach',
	shortDesc: 'Sharpness + Long Reach + Keen Eye.',
	desc: 'Slicing moves have 1.5x power except on Cold Eclipse. Moves do not make contact. Keen Eye prevents opposing accuracy drops, ignores evasion boosts and reveals opposing Illusions on activation; Mirror Arena grants one Accuracy stage and Laser Focus.',
};

AbilitiesText.silentflight = {
	name: 'Silent Flight',
	shortDesc: 'Levitate; immune to entry hazards; first HP hit each entry deals 25% less.',
	desc: 'Levitate makes this Pokemon airborne unless grounded. It is immune to entry hazards even while grounded. The first damaging hit to its HP each switch-in deals 25% less damage; only that hit of a multi-hit move is reduced. Hits absorbed by Substitute are reduced but do not spend the protection. Suppression disables these effects without resetting spent protection. Switching out resets the protection.',
};

import { applyWarningDescriptions, WarningDescriptions } from '../warning-descriptions';
applyWarningDescriptions(AbilitiesText);

// Keep the registered ability linked to its already-reviewed mechanics text.
AbilitiesText.riftofruin = { name: 'Rift of Ruin', ...AbilityDescriptionOverrides.riftofruin };

Object.assign(AbilitiesText.cudchew, {
	shortDesc: 'Repeats a Berry next turn, then guards the next damaging move by 25%.',
	desc: 'After eating a Berry, repeats the last eligible Berry once at the end of the next turn. A successful delayed Eat event grants a nonstacking guard that reduces damage to its HP by 25% from the next damaging move that hits it, including all hits of that move. Successful reconsumption grants the guard even if the Berry gives no benefit; a rejected Eat event does not. Protect, misses, immunities, Substitute-only hits, status moves and indirect damage do not spend the guard. Suppression pauses the repeat and guard; switching or losing the ability clears them. Bug Bite and Pluck do not schedule a repeat.',
});
Object.assign(AbilitiesText.rousingfeast, {
	shortDesc: 'Gluttony + Cud Chew guard; eating a Berry clears negative Attack and Speed.',
	desc: 'Full local Gluttony and Cud Chew. Eating a Berry clears its negative Attack and Speed stages, preserving positive stages and all other stats. After eating a Berry, repeats the last eligible Berry once at the end of the next turn. A successful delayed Eat event grants a nonstacking guard that reduces damage to its HP by 25% from the next damaging move that hits it, including all hits of that move. Successful reconsumption grants the guard even if the Berry gives no benefit; a rejected Eat event does not. Protect, misses, immunities, Substitute-only hits, status moves and indirect damage do not spend the guard. Suppression pauses the repeat and guard; switching or losing the ability clears them. Bug Bite and Pluck do not schedule a repeat.',
});

AbilitiesText.mothborn = {
	name: 'Mothborn',
	...{
		shortDesc: 'Bug attacks gain STAB without stacking; Shield Dust.',
		desc: "Bug-type damaging moves receive STAB through the normal custom STAB rules, without changing this Pokemon's types or stacking with Bug STAB. Adaptability, Terastallization and form changes retain their normal interactions. Full local Shield Dust blocks incoming move secondary effects on this Pokemon, while preserving effects on the attacker and primary move effects. Shield Dust follows normal ability bypass and suppression rules.",
	},
};
Object.assign(AbilitiesText.prismwings, {
	shortDesc: 'Tinted Lens; first resisted foe HP hit after activation gives +1 Speed.',
	desc: "Tinted Lens doubles calculated damage from resisted attacks. Its first resisted attack hit that deals positive damage to a foe's HP after ability activation raises its Speed by 1 stage immediately after that hit, once per activation, including only once during a multi-hit move. Misses, protection, immunity, Substitute-only hits and allied hits do not trigger the boost. Selected-ability suppression disables these effects. Entry, acquiring this ability, or restarting it after Neutralizing Gas renews the Speed boost; removing Gastro Acid without restarting the ability does not.",
});

Object.assign(AbilitiesText.causticscales, {
	shortDesc: 'Once per entry, first opposing contact HP hit poisons attacker and lowers Sp. Def.',
	desc: "Once per actual switch-in, the first opposing contact attack to damage this Pokemon's HP attempts to poison the attacker and lowers that same attacker's Special Defense by 1 stage. Poison immunity does not prevent the stat drop; stat-drop prevention does not prevent the poison attempt. Normal status immunity, contact protection, stat-drop prevention, reflection and reactions apply. Substitute-only hits, allied hits and noncontact attacks do not spend the effect. Suppression disables it without renewing a spent trigger; losing and reacquiring the ability during the same entry does not renew it. Switching out and back in renews the trigger.",
});

AbilitiesText.moonlitprowl = {
	name: 'Moonlit Prowl',
	...{
		shortDesc:
			'Infiltrator + full local Limber: paralysis immunity/cure and external Speed-drop protection.',
		desc: 'Full local Infiltrator and Limber. Its moves bypass Substitute, Reflect, Light Screen, Aurora Veil, Safeguard and Mist through the normal Infiltrator rules. Prevents and cures paralysis, and prevents externally caused Speed stage drops, including Terrain effects. Self-inflicted Speed drops and held-item Speed effects retain their normal behavior. Limber follows its normal ability bypass rules; bypassing Limber does not remove Infiltrator. Selected-ability suppression disables both components.',
	},
};

// Keep the approved Carrion Watch components authoritative after legacy prose passes.
AbilitiesText.carrionwatch = { name: 'Carrion Watch', ...AbilityDescriptionOverrides.carrionwatch };

for (const [id, text] of Object.entries({
	illusion: {
		desc: 'Disguises itself as a teammate without copying mechanical traits. The optional Initial Disguise teammate is used on the holder’s first entry only; if unavailable, normal automatic selection applies. Auto and later entries use the last eligible healthy teammate in battle order. Direct damaging hits and normal reveal effects, including opposing Mind’s Eye, break the disguise. Types, STAB, abilities and passives are not copied.',
		shortDesc: 'Teammate disguise only; optional initial teammate, then Auto.',
	},
	perfectillusion: {
		desc: 'Advanced disguise copies its teammate’s STAB types, eligible selected ability and species passives until revealed. The optional Initial Disguise teammate is used on the holder’s first entry only; if unavailable, normal automatic selection applies. Auto uses the last healthy teammate on first entry, then the best threat-scored healthy teammate when possible. Blacklisted form and copying abilities are not copied. Mirror Arena entry grants +1 evasion; Chessboard grants 1.2x move power while disguised; Cold Eclipse prevents hail damage. Direct damage and reveal effects, including opposing Mind’s Eye, remove the disguise and copied traits.',
		shortDesc:
			'Advanced teammate disguise copies STAB, eligible ability and passives until revealed.',
	},
	mindseye: {
		desc: 'Normal and Fighting moves can hit Ghost types; ignores target evasion boosts, and prevents external accuracy drops. On Cold Eclipse, has 30% damage reduction and 1.3x damaging move power. Reveals opposing Illusion and Perfect Illusion on activation and after each opposing entry; does not reveal allies. Suppression disables the selected ability’s reveal effects.',
		shortDesc: 'Normal/Fighting hit Ghost; accuracy protection. Reveals opposing disguises.',
	},
}))
	Object.assign(AbilitiesText[id as Lowercase<string>], text);

// Latest approved replacement definitions, after historical prose overrides.
for (const [id, name] of Object.entries({
	duskdrive: 'Dusk Ego',
	twilightinstinct: 'Twilight Instinct',
	forsakensleeper: 'Forsaken Sleeper',
	coldexpertise: 'Cold Expertise',
	oldnorth: 'Old North',
	glacialprime: 'Glacial Prime',
	dreepyvanguard: 'Dreepy Vanguard',
}))
	AbilitiesText[id as IDEntry] = { name, ...AbilityDescriptionOverrides[id] };

AbilitiesText.fireward = {
	name: 'Fire Ward',
	desc: 'Defense and Sp. Def are multiplied by 1.3.',
	shortDesc: 'Defense and Sp. Def 1.3x.',
};

AbilitiesText.carryon = {
	name: 'Carry On',
	desc: 'Inner Focus + Healer. Once per battle, adds a fainted ally’s eligible selected ability alongside its own effects; keeps that inheritance across switches while Carry On is selected.',
	shortDesc: 'Inner Focus + Healer; once per battle adds an ally’s ability.',
};

import { ReadableAbilitySummaries, PlainLanguageAbilityDescriptions } from '../ability-readability';
for (const [id, shortDesc] of Object.entries(ReadableAbilitySummaries)) {
	if (AbilitiesText[id as ID]) AbilitiesText[id as ID].shortDesc = shortDesc;
}

import { HitmonDescriptions } from '../hitmon-rework';
const hitmonNames = {
	punchfiend: 'Punch Fiend',
	kickfiend: 'Kick Fiend',
	spinfiend: 'Spin Fiend',
	checkhook: 'Check Hook',
	springheel: 'Springheel',
	cyclonerhythm: 'Cyclone Rhythm',
};
for (const [id, text] of Object.entries(HitmonDescriptions)) {
	Object.assign(
		(AbilitiesText[id as ID] ||= { name: hitmonNames[id as keyof typeof hitmonNames] }),
		text,
	);
}

AbilitiesText.checkhook.activate =
	'  [POKEMON] read the attack and answered with Sucker Punch at double PP!';

import { OracularChorusDescription } from '../oracular-chorus';
AbilitiesText.oraclesrefrain = { name: "Oracle's Refrain", ...OracularChorusDescription };

import { EmpoleonDescriptions } from '../empoleon-megas';
AbilitiesText.imperialedge = { ...AbilitiesText.exalt, name: 'Imperial Edge' };
delete AbilitiesText.exalt;
AbilitiesText.monarchofice = { name: 'Monarch of Ice', ...EmpoleonDescriptions.monarchofice };
Object.assign(AbilitiesText.emperorsresolve, EmpoleonDescriptions.emperorsresolve);

for (const id of ['serenegrace', 'fortunatewing', 'voidomen', 'lunarorbit'])
	Object.assign(AbilitiesText[id as ID], AbilityDescriptionOverrides[id]);

AbilitiesText.hauntedwick = {
	name: "Haunted Wick",
	shortDesc: "Surviving the first opposing attack each entry gives +1 Sp. Atk.",
	desc: "Once per switch-in, gains +1 Sp. Atk after the first opposing damaging move aimed at it finishes, if it survives. A miss, immunity or Protect still counts.",
};
for (const [id, text] of Object.entries(PlainLanguageAbilityDescriptions))
	Object.assign(AbilitiesText[id as ID], text);

import { LoreDescriptions } from '../lore-pairs';
for (const [id, text] of Object.entries(LoreDescriptions)) AbilitiesText[id as ID] = { ...text };

import { TidalPoiseDescription } from '../terajuma-poise';
AbilitiesText.tidalpoise = TidalPoiseDescription;

AbilitiesText.omensightmega = {
	name: 'Omen Sight (Mega)',
	...WarningDescriptions.omensightmega,
};
AbilitiesText.omensight = {
	name: 'Omen Sight',
	...WarningDescriptions.omensight,
	activate: "  [TARGET]'s [MOVE] was revealed!",
};

const armorStackNote =
	'With Solid Rock, Filter or Prism Armor, only the strongest damage cut from abilities, passives, Mist, Safeguard or Lucky Chant applies.';
for (const id of [
	'filter',
	'shellarmor',
	'battlearmor',
	'solidrock',
	'prismarmor',
	'terraresolve',
	'friendguard',
	'rivalry',
]) {
	const text = AbilitiesText[id as ID];
	let desc = text.desc || text.shortDesc || '';
	if (!['shellarmor', 'battlearmor'].includes(id) && !desc.includes(armorStackNote))
		desc += ' ' + armorStackNote;
	// Some text entries share a description record; do not mutate that source.
	AbilitiesText[id as ID] = { ...text, desc };
}

for (const id of [
	'royalscales',
	'ancientbloom',
	'fortressshell',
	'burningcrown',
	'freshplumage',
	'burningquake',
	'voidcommand',
	'greatmarsh',
]) {
	Object.assign(AbilitiesText[id as ID], AbilityDescriptionOverrides[id]);
}

AbilitiesText.twinfocus = { name: 'Twin Focus', ...AbilityDescriptionOverrides.twinfocus };
Object.assign(AbilitiesText.armortail, AbilityDescriptionOverrides.armortail);

Object.assign(AbilitiesText.astralwitchcraft, AbilityDescriptionOverrides.astralwitchcraft);

Object.assign(AbilitiesText.lunarorbit, AbilityDescriptionOverrides.lunarorbit);

AbilitiesText.cosmicanalysis = {
	name: 'Cosmic Analysis',
	...AbilityDescriptionOverrides.cosmicanalysis,
};

for (const id of ['evergreen', 'scavenger'])
	Object.assign(AbilitiesText[id as ID], AbilityDescriptionOverrides[id]);

Object.assign(AbilitiesText.dreadpresence, AbilityDescriptionOverrides.dreadpresence);

Object.assign(AbilitiesText.adaptivecore, AbilityDescriptionOverrides.adaptivecore);

Object.assign(AbilitiesText.mossarmor, AbilityDescriptionOverrides.mossarmor);

Object.assign(AbilitiesText.desertshell, AbilityDescriptionOverrides.desertshell);

for (const id of [
	'risingstriker',
	'risingrhythm',
	'risingmarksman',
	'grandstriker',
	'grandrhythm',
	'grandmarksman',
	'calculatedshot',
])
	AbilitiesText[id as ID] = {
		...AbilitiesText[id as ID],
		...AbilityDescriptionOverrides[id],
	};

import { November16BalanceDescriptions } from '../nov16-balance-descriptions';
for (const [id, text] of Object.entries(November16BalanceDescriptions)) {
	AbilitiesText[id as ID] = { ...(AbilitiesText[id as ID] || { name: text.name || id }), ...text };
}

import { revisedNames } from '../nov18-roster';
for (const [id, name] of Object.entries(revisedNames))
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], name };

import { SandDreamDescriptions } from '../sand-dream-descriptions';
import { ShogunStanceText } from '../samurott-shogun';
AbilitiesText.shogunstance = ShogunStanceText;
for (const [id, text] of Object.entries(SandDreamDescriptions)) {
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], ...text };
}
import { starsCompositeIds } from '../ability-components';
for (const id of [...starsCompositeIds, 'keystoneseal', 'blackfang']) {
	AbilitiesText[id as ID] = { ...AbilitiesText[id as ID], ...AbilityDescriptionOverrides[id] };
}
import { legendaryTexts } from '../legendary-abilities';
for (const [id, [name, desc, shortDesc = desc]] of Object.entries(legendaryTexts)) {
	AbilitiesText[id as ID] = { name, desc, shortDesc };
}
import { calderaDescription, calderaSummary } from '../caldera-pressure';
import { LycanrocAbilities } from '../lycanroc-abilities';
for (const [id, { name, desc, shortDesc }] of Object.entries(LycanrocAbilities)) {
	AbilitiesText[id as ID] = { name, desc, shortDesc };
}
import { bankedPressureText } from '../banked-pressure';
AbilitiesText.bloodwakecharge = { name: 'Bloodwake Charge', start: '  [POKEMON] gathered a blood-red wake!' };
AbilitiesText.bloodwakecircling = {
	name: 'Bloodwake Circling', start: '  [POKEMON] is circling after its strike!', end: '  [POKEMON] is ready to build Bloodwake again!',
};
AbilitiesText.calderaventing = {
	name: 'Caldera Venting', start: '  [POKEMON] is venting its caldera!', end: '  [POKEMON] is ready to build Caldera again!',
};
AbilitiesText.bloodwakeready = { name: 'Bloodwake Ready', start: '  [POKEMON] is ready to strike through the wake!' };
AbilitiesText.choruscharge = { name: 'Chorus Charge', start: '  [POKEMON] found its harmony!' };
AbilitiesText.chorusready = { name: 'Chorus Ready', start: '  [POKEMON] is ready for its final chorus!' };
for (const [id, text] of Object.entries(bankedPressureText)) Object.assign(AbilitiesText[id as ID], text);
AbilitiesText.calderacore.desc = calderaDescription;
AbilitiesText.calderacore.shortDesc = calderaSummary;
AbilitiesText.calderacore.activate = '  [POKEMON] released its stored volcanic pressure!';
AbilitiesText.calderacharge = { name: 'Caldera Charge', start: "  Pressure built inside [POKEMON]'s caldera!" };
AbilitiesText.calderaready = { name: 'Caldera Ready', start: "  [POKEMON]'s caldera is ready to erupt!" };
AbilitiesText.hexpressure = { name: 'Hex Pressure 1/2', start: "  [POKEMON]'s hex began to kindle!" };
AbilitiesText.hexpressureready = { name: 'Hex Pressure 2/2', start: "  [POKEMON]'s hex is fully charged!" };
AbilitiesText.flyingstab = { name: 'Flying STAB', ...AbilityDescriptionOverrides.flyingstab };
AbilitiesText.blazemastery = { name: 'Blaze Mastery', ...AbilityDescriptionOverrides.blazemastery };
for (const id of [
	'toxicbloom', 'atrocity', 'draconicforce', 'primalego', 'terraresolve', 'burningspirit',
	'monarchofice', 'emperorsresolve', 'heartofthefurnace', 'queensguard', 'shadowcurrent',
	'perfectstriker', 'wrathshield', 'sunsovereign', 'waterbarrage', 'siegelauncher',
	'astralwitchcraft', 'blazemastery', 'flyingstab', 'falsebouquet', 'funeralchoir', 'festivalstep',
]) Object.assign(AbilitiesText[id as ID], AbilityDescriptionOverrides[id]);

for (const id of StarterPackageTextIds) Object.assign(AbilitiesText[id as ID], AbilityDescriptionOverrides[id]);

for (const id of ['lunarorbit', 'stormbell', 'ironwill']) {
	Object.assign(AbilitiesText[id as ID], AbilityDescriptionOverrides[id]);
}

for (const id of circuitRosterTextIds) Object.assign(AbilitiesText[id as ID], AbilityDescriptionOverrides[id]);

import { addMeterText, megaMeters } from '../mega-meters';
for (const [id, , title, types, reward] of megaMeters) {
	const entry = AbilitiesText[id];
	if (entry?.shortDesc) addMeterText(entry, id, title, types, reward);
}

import { TechniqueText } from '../technique-abilities';
Object.assign(AbilitiesText, TechniqueText);
AbilitiesText.heavyartillery.desc = (AbilitiesText.heavyartillery.desc || '') +
	' Counter Battery: Once per entry, surviving a super-effective hit from a foe immediately grants Loaded ' +
	'and readies Full Output, even during cooldown. Neither effect stacks.' +
	' Includes Maximum Output and Inner Focus. Artillery uses its stronger 2x multiplier without stacking. Focus Blast becomes Granite Blast.';

import { PrideText, addPrideText } from '../pride-if';
Object.assign(AbilitiesText, PrideText);
addPrideText(AbilitiesText);

import { RaidAbilityText, raidDescriptions } from '../raid-abilities';
Object.assign(AbilitiesText, RaidAbilityText);
raidDescriptions(AbilitiesText);

import { favorText, sacredFavorText } from '../divine-favor';
AbilitiesText.divinefavor = favorText;
Object.assign(AbilitiesText.sacrededge, sacredFavorText);

import { limitlessText, mirroredText } from '../mirrored-techniques';
Object.assign(AbilitiesText, mirroredText);
for (const id of ['coldlogic', 'insight'] as const) {
	AbilitiesText[id] = {
		...AbilitiesText[id], name: id === 'coldlogic' ? 'Cold Logic' : 'Insight',
		...limitlessText(id, AbilityDescriptionOverrides[id].desc),
	};
}

import { addContractText, contractText } from '../spirit-contracts';
Object.assign(AbilitiesText, contractText);
addContractText(AbilitiesText);

import { archbishopText, addArchbishopText } from '../archbishop-abilities';
Object.assign(AbilitiesText, archbishopText);
addArchbishopText(AbilitiesText);

import { CraftText } from '../construction-light';
Object.assign(AbilitiesText, CraftText);
import { StarText } from '../twin-stars';
Object.assign(AbilitiesText, StarText);
import { RevisionText, rules } from '../revisions';
Object.assign(AbilitiesText, RevisionText);
AbilitiesText.alchemistsight.desc = 'Competitive + Super Luck + Empty Library. Absorb Psychic or Ghost once per entry for ¼ HP and 2 Revisions. First Psychic or Ghost hit heals your ally or solo user ⅛. Perfect Outcome sets Lucky Chant.' + rules;
import { EchoText } from '../echo-abilities';
Object.assign(AbilitiesText, EchoText);
import { VoiceText, voiceSummaries, drapionText } from '../borrowed-voices';
Object.assign(AbilitiesText, VoiceText);
AbilitiesText.ironvise.shortDesc = 'Tough Claws + Decoy Pincers + Perfect Construction.';
AbilitiesText.ironvise.desc = 'Contact moves gain 30%. The first opposing hit per entry deals 25% less and lowers Attack by 1. ' +
	CraftText.perfectconstruction.desc;

AbilitiesText.nightmarerealm = {
	name: 'Nightmare Realm',
	shortDesc: 'First Dark hit per entry marks a foe for two turns of Bad Dreams and stronger Night Terror.',
	desc: 'Once per entry, a Dark hit marks one surviving foe for two turns. Bad Dreams affects that foe even while awake, and Night Terror has 110 power against it. The mark ends if the foe switches. It does not cause sleep or change the terrain.',
};

import { applyFormText } from '../form-balance-text';
applyFormText(AbilitiesText);

import { CourtText, courtDescriptions } from '../court-text';
Object.assign(AbilitiesText, CourtText);
courtDescriptions(AbilitiesText);

import { gripSummary, techniqueText } from '../technique-families';
import { AuditReworkDescriptions } from '../audit-reworks-approved';
Object.assign(AbilitiesText, techniqueText);
for (const id of ['cursedmarionette', 'reapersgrip']) {
	Object.assign(AbilitiesText[id as ID], AuditReworkDescriptions[id]);
}
AbilitiesText.reapersgrip.shortDesc = gripSummary;
AbilitiesText.reapersgrip.desc = (AbilitiesText.reapersgrip.desc || '') + ' ' +
	techniqueText.cursedcollection.desc + ' Only the strongest of these guards applies.';

import { insectText } from '../insect-abilities';
Object.assign(AbilitiesText, insectText, drapionText);
for (const [id, part] of [
	['cursedmarionette', 'patchworkheart'], ['crimsonbastion', 'crimsonscorpion'],
	['silkendecoy', 'crimsonscorpion'], ['aeviantoxin', 'crimsonscorpion'],
] as const) {
	const entry = AbilitiesText[id];
	const effect = AbilitiesText[part];
	entry.shortDesc = voiceSummaries[id] || (entry.shortDesc || '') + ' Includes ' + effect.name + '.';
	entry.desc = (entry.desc || '') + ' ' + effect.name + ': ' + (effect.desc || effect.shortDesc || '');
}

Object.assign(AbilitiesText, {
	sleepwalker: {
		name: 'Sleepwalker', shortDesc: 'Attacks bypass screens. A successful Rapid Spin restores 1/8 HP.',
	},
	positivecircuit: {
		name: 'Positive Circuit', shortDesc: 'Battery. An ally’s Electric hit heals it by 1/16 once per turn. Pairs with Negative Circuit.',
		desc: 'Battery. Once per turn, an ally damaging a foe with an Electric move heals 1/16 HP. With Negative Circuit active, both take 15% less attack damage and either’s first Electric hit heals both once per turn. Battery applies once.',
	},
	negativecircuit: {
		name: 'Negative Circuit', shortDesc: 'Battery. After an ally is hit, it takes 30% less from the next Electric or Steel hit once per entry.',
		desc: 'Battery. Once per entry, after a foe damages an ally, that ally takes 30% less from the next Electric or Steel hit. With Positive Circuit active, both take 15% less attack damage and either’s first Electric hit heals both by 1/16 once per turn. Battery applies once.',
	},
	signallight: {
		name: 'Signal Light', shortDesc: 'Swarm. Bug hits lower a foe’s Sp. Atk once per turn. Tail Glow clears the user’s drops.',
	},
	guidingbeacon: {
		name: 'Guiding Beacon', shortDesc: 'Oblivious. Ally support heals 1/16 once per turn. Helping Hand clears offensive drops.',
	},
});

for (const [id, shortDesc, extra] of [
	['scaleshelter', 'Overcoat. Blocks accuracy drops. First hit before Sticky Web deals 25% less. Setting it heals 1/8.',
		'With Sticky Web known, the first enemy attack before setting it deals 25% less. Setting a fresh web heals 1/8 HP once per entry.'],
	['miragedrift', 'Overcoat. Sand heals 1/8, boosts Ground by 30% and lets U-turn or Flip Turn clear hazards.',
		'Once per entry in sand, damaging a foe with U-turn or Flip Turn clears hazards on the user’s side.'],
	['relicbeam', 'Defense replaces Sp. Atk. Beams, pulses and bullets gain 30%. Longer screens and defensive Rapid Spin.',
		'Screens last six turns, or eight with Light Clay. Successful Rapid Spin clears Defense and Sp. Def drops.'],
	['toxicsignature', 'Poison hits set Toxic Spikes. First placement cuts the next attack by 20%. Unnerve.',
		'The first layer placed this way each entry reduces the next enemy attack by 20%.'],
	['whiplash', 'Super Luck. Tail moves gain 50% power and avoid contact.', 'Tail moves do not make contact.'],
	['seasonalstride', 'Overcoat. Weather changes form and Stomp type. First season change each entry gives a perk.',
		'First change per entry only. Spring heals 1/8, Summer cures status, Autumn clears defense drops and Winter cuts the next attack by 25%.'],
	['hospitality', 'Entry heals adjacent allies by 1/4. Base Meganium alone heals itself by 1/8.',
		'If no ally is adjacent, regular Meganium heals 1/8 of its own HP instead.'],
	['invigorate', 'Team healing +30%. Each turn, 50% to cure each ally and regular Meganium.',
		'Regular Meganium also rolls for itself.'],
] as const) {
	const entry = AbilitiesText[id];
	entry.shortDesc = shortDesc;
	entry.desc = (entry.desc || '') + ' ' + extra;
}
AbilitiesText.resonanceforce.shortDesc = 'Sound power rises 50% for the user and 30% for allies. Allied sound attacks spare teammates.';
AbilitiesText.resonanceforce.desc = AbilitiesText.resonanceforce.shortDesc +
	' Only the strongest sound ability bonus applies. Sound moves keep their normal offensive stat.';
AbilitiesText.riotamp.shortDesc = 'Galvanize, Volt Absorb and Resonance Force. Sound power +50% for the user, +30% for allies.';
AbilitiesText.riotamp.desc = AbilitiesText.riotamp.desc?.replace("Its side's sound moves have 1.5x power",
	'Sound moves gain 50% power for the user or 30% for allies (strongest sound bonus only)');
AbilitiesText.tremor.desc = AbilitiesText.tremor.desc?.replace('Allied sound attacks have 1.5× power',
	'Sound attacks gain 50% power for the user or 30% for allies (strongest sound bonus only)');
AbilitiesText.pollenengine.shortDesc = 'Grass, Poison or powder hits heal the user and allies once per turn. Sun doubles healing.';
AbilitiesText.pollenengine.desc =
	AbilitiesText.pollenengine.desc?.replace('damaging Grass move', 'damaging Grass or Poison move');
AbilitiesText.staticreserve.shortDesc = 'Static. First paralysis caused by Static or a move each entry grants Charge.';
AbilitiesText.staticreserve.desc =
	AbilitiesText.staticreserve.desc?.replace('with Static grants', 'with Static or a move grants');

import { fossilText } from '../fossil-text';
Object.assign(AbilitiesText, fossilText);

import { reviewText } from '../battle-review-text';
Object.assign(AbilitiesText, reviewText);

import { specialistText } from '../field-specialists';
Object.assign(AbilitiesText, specialistText);

import { specialtyText } from '../roster-specialties';
Object.assign(AbilitiesText, specialtyText);

import { refreshText } from '../roster-refresh';
Object.assign(AbilitiesText, refreshText);

AbilitiesText.secondpour = {
	name: 'Second Pour', shortDesc: 'Natural Cure. Teatime also heals your active side by 25%, even without Berries.',
	desc: 'Switching out cures status. Teatime heals the user and its active allies by 1/4 max HP before all active Pok\u00e9mon eat their Berries.',
};
AbilitiesText.pendulumswing.shortDesc = AbilitiesText.pendulumswing.desc =
	'Insomnia. Attacks cannot miss and deal 25% more damage to sleeping or Disabled foes.';

import { islandText } from '../island-jewels';
Object.assign(AbilitiesText, islandText);
AbilitiesText.voltabsorb.desc = (AbilitiesText.voltabsorb.desc || AbilitiesText.voltabsorb.shortDesc || '') +
	' Mega Zeraora also clears its Speed drops when absorbing an Electric move.';

import { shellAndFangText } from '../shell-and-fang';
Object.assign(AbilitiesText, shellAndFangText);
AbilitiesText.unitedfront = {
	name: 'United Front', shortDesc: 'Inner Focus. STAB moves gain 20%. No Retreat sets Reflect for 3 turns without trapping you.',
	desc: 'Inner Focus. Same-type attacks gain 20% power. No Retreat sets Reflect for 3 turns and lets this Pokémon switch out.',
};
AbilitiesText.phalanxform = {
	name: 'Phalanx Form', shortDesc: 'Friend Guard. Single-target attacks hit at 60%, 15%, 15%. No Retreat clears stat drops.',
	desc: 'Allies take 25% less attack damage. Eligible single-target attacks hit three times at 60%, 15% and 15% damage. ' +
		'Remaining hits can retarget after a KO. No Retreat clears negative stat stages before boosting.',
};

Object.assign(AbilitiesText.mothborn, {
	shortDesc: 'Shield Dust. Gains Bug STAB and Bug resistances without changing type.',
	desc: 'Shield Dust blocks incoming secondary effects. Gains Bug STAB and resists Grass, Ground and Fighting without gaining Bug weaknesses. Does not stack with Bug typing.',
});
Object.assign(AbilitiesText.wastingsurge, {
	shortDesc: 'Sets Wasteland on entry, or Murkwater on water fields.',
	desc: 'Sets Wasteland on entry. Water Surface and Underwater become Murkwater Surface unless Neutralization blocks it. Rising from Underwater knocks out exposed non-Poison, non-Steel Pokémon.',
});
AbilitiesText.heavyartillery.desc += ' Heavy Artillery uses only its own defensive stages, without Maximum Output’s 10% damage reduction.';

AbilitiesText.causticooze = { ...SwalotVespiquenDescriptions.causticooze };
AbilitiesText.verdantsanctuary.desc = 'Thick Fat halves Fire and Ice attacks and blocks hail. Hospitality heals adjacent allies by 1/4 on entry. Friend Guard reduces ally damage by 25%.';

AbilitiesText.toxicfallout = {
	name: 'Toxic Fallout',
	shortDesc: 'Drains hurt foes for 1.5×. A KO costs the attacker 1/3 HP on contact or 1/6 otherwise.',
	desc: 'Liquid Ooze reverses drains at 1.5×, or 2× on Wasteland or Murkwater. Aftermath costs a foe 1/6 max HP for a ranged KO or 1/3 on contact (1/2 in Corrosive Mist).',
};

AbilitiesText.polarfleece = {
	name: 'Polar Fleece',
	shortDesc: 'Static + Ice Body. Heals 1/16 HP in hail. Contact can paralyze or cause frostbite.',
	desc: 'Static can paralyze contact attackers. Ice Body can inflict frostbite and restores 1/16 HP each turn in hail or on Icy, Snowy Mountain or Cold Eclipse. Hail on Cold Eclipse restores 1/8 instead.',
};

AbilitiesText.crackback = {
	name: 'Crackback',
	shortDesc: 'Shell Armor + Anger Shell. Crossing half HP raises both offenses and Speed, lowering defenses.',
	desc: 'Shell Armor blocks critical hits and reduces attack damage by 20%. Gains +1 Defense on Fairy Tale or Dragon’s Den entry and +2 Sp. Def if a foe lowers its stats. Anger Shell triggers after an attack drops it from above half HP to half or less. Both offenses and Speed rise by one stage and both defenses drop by one.',
};
