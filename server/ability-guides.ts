/** Player-facing Gen 9 previews. The Dex still supplies the complete rules and field exceptions. */
export interface AbilityGuide {
	summary: string;
	points?: string[];
}

const summaries: Record<string, string> = {
	tyrantdomain: 'Relic Crown + Supreme Overlord + Strong Jaw. Once, fainting grants the replacement +1 Attack.',
	supremeoverlord: '+10% power per loss (max 50%). Bypass screens at 2, block flinches at 4, heal 25% once at 5.',
	relicscale: 'Water Veil. Above half HP take 40% less super-effective damage. First such hit heals ⅙ per entry.',
	relicimpact: 'Sturdy. Survive at half HP or less to clear Attack drops and gain +1 Speed once per entry.',
	relicfury: 'Once per entry, survive at half HP or less for +1 Speed and +1 to your higher offense.',
	relicchill: 'Volt Absorb + Ice Body. In hail, Electric hits lower Speed once per target per move.',
	cursedmarionette: 'Cursed Body + Patchwork Heart. Hits on cursed foes gain 20% power and can Disable.',
	patchworkheart: 'With Crimson Scorpion, copy attacks via Mimic. After the first faint, repeats deal 20% less.',
	crimsonscorpion: 'Sniper + Long Reach. Bug and Poison STAB. Pair with Patchwork Heart to power up Pin Missile.',
	worldinashes: 'Infiltrator. Hits and burns charge Great Fire. Will-O-Wisp becomes Capital Ablaze.',
	bloodstainedsmile: 'Super Luck. Slices heal. Hits build shared Obsession.',
	witchbeasttamer: 'Unnerve. The first foe you damage takes 15% more from you next turn. Either switch ends Hunt.',
	merchantofdeath: 'Frisk. Oil empowers an ally’s next hit. Hits build shared Obsession.',
	perfectconstruction: 'Armor blocks crits and reduces damage by 20% until two foes are hit.',
	ironvise: 'Tough Claws, Decoy Pincers and Perfect Construction. Two hits ready Perfect Sphere.',
	cloakweave: 'Overcoat. Bug attacks gain 20% power. Weather changes the cloak at turn end.',
	radiantmalice: 'Your mark can’t lower your Speed. Hit it twice for +1 priority and 30% more power on your next hit.',
	falsememories: 'Natural Cure, Water STAB and a one-time team heal when a Fallen Smile ally faints.',
	predestinedend: 'Magician. Once per foe per entry, a repeated attack deals 30% less and primes a counter.',
	perfectidol: 'Dazzling and sound STAB. A White Star weakens the next attack and heals the target.',
	finalcut: 'Infiltrator. Mark foes that hit you, boost or KO an ally. Strike harder and heal.',
	gildedgrace: 'Technician. Blocks the first Sp. Atk drop from your own damaging move per entry.',
	heavyartillery: 'Pulses and bullets hit all foes at 1.75×, or 2× with Full Output.',
	maximumoutput: 'Take 10% less damage. Beams, pulses and blasts gain 20% power, or 50% when ready.',
	thundergod: 'One contact hit or two ranged hits prime a sure-hit Electric attack at 1.5× power.',
	plasmaeruption: 'Fire and Electric attacks can swap types. Build two charges to unleash a discharge.',
	misalignedstars: 'Takes 10% less damage. Halves repeat attacks and heals, or blocks repeat status moves.',
	silentreprisal: 'Punishes repeat moves and shares damage with all foes.',
	bewitchingmajesty: 'Blocks priority, sets Bewitched Aura and shares damage with foes.',
	sharedanguish: 'Share 55% of damage survived once a turn (max ⅙ per foe). In FFA, share 60% (max ⅕).',
	memoryfeast: 'Once per entry, hit a foe to disable its last move for two turns and heal 30% HP.',
	mutableflesh: 'First weakness hit deals 25% less. Survive to cure status, heal 25% and resist that type.',
	royalscales: 'Adapts to a weakness, doubles Speed in rain and turns Normal moves into Dragon.',
	corrosiveburn: 'Adapts to a weakness. Fire and Poison hits build Fever. Fire punishes poisoned foes.',
	goldentalons: 'Steel, Flying and slicing hits charge Razor Plume for Spikes and healing.',
	frozenpromise: 'Takes 25% less on the first hit. Ice and Fairy attacks build Glaciation.',
	spiritknight: 'Slicing moves gain 20% power. Change attack types to ready Rainbow Sword.',
	argentdevotion: 'The first slicing hit readies a contact parry. Change types to charge Rainbow Sword.',
	cursedarmament: 'Ghost and Steel attacks gain 20% power, or 40% after stealing PP.',
	nightmarerealm: 'First Dark hit marks a foe. Bad Dreams and 110 BP Night Terror work even while it’s awake.',
	solarhydra: 'Grassy Surge. The first eligible Grass or Fire hit echoes twice at 20% each.',
	astralcore: 'Water and Psychic hits charge Cosmic Spin to clear hazards and raise Speed.',
	insight: 'Land physical and special hits to charge a 1.5× attack and halve one incoming attack.',
	mourningsnow: 'Eight turns of hail and Aurora Veil. Attacks have a 30% extra chance of frostbite.',
	enviousshadow: 'Void Veil + Misaligned Stars. Charge Void Volley to heal and steal an offensive boost.',
	unleashedego: 'Ultra Ego + Levitate. Two Water or Dark hits prime the next to lower both offenses.',
	coldlogic: 'Scouts threats. Physical and special hits charge a 1.5× attack and a one-hit guard.',
	tomeofavarice: 'Records hits, drains PP and heals from ally Revisions. Greed Gospel spends at four.',
	emptylibrary: 'Absorb Psychic or Ghost to guard a partner. Hit with either to heal a teammate.',
	truehydra: 'Eligible moves hit three times. Heals on switching and at turn end.',
	shadowdouble: 'Once per entry, a Ghost hit cuts the next incoming attack’s damage by 25%.',
	wraithprocession: 'Fire and Ghost hits charge Lantern Wake. Burns fill it faster. Release to burn and heal ¼ HP.',
	royalsun: 'Supreme Overlord + Unnerve. Fallen allies boost moves. Foes cannot use Berries or field seeds.',
	froststalker: 'Feeding Frenzy adds a 50-power adaptive Dark hit that blocks healing for 3 turns.',
	hellfireeclipse: 'Sun speeds up solo Obsession. Great Fire needs 3 solo charges or 4 with all six roles.',
	soulcremation: 'Fire and Ghost hits drain HP and block healing. Solo burns build Obsession.',
	voidcraft: 'Ghost + Fairy charge Witch Moon. Aevian uses Grass instead of Fairy for STAB, Knell and charge.',
	phalanxform: 'Guardian Presence. Eligible attacks hit three times. Blocks forced switches.',
	omensight: 'Scouts threats, weakens repeated attacks and blocks repeated status moves.',
	ultraego: 'Ignores abilities. Surviving hits can raise both offenses twice per entry.',
	heartofthefurnace: 'Flame Body. Fire and Fighting hits build Heat. Fighting hits burned foes 10% harder.',
	ultrainstinct: 'Takes 30% less from the first attack each turn. Hitting first can add 20% power.',
	convergence: 'Land one physical and one special hit to charge a 1.5× attack that pierces defenses.',
	cursedcollection: 'Cursed Body. Collect four curses for Maximum Uzumaki. At two, take 15% less damage.',
	limitless: 'Charge with physical and special hits to halve one incoming attack and strike at 1.3×.',
	skyfold: 'Cuts a ranged hit by 40%. Your next attack bypasses screens and defensive boosts.',
	relentlesshunt: 'Attacks up to 60 BP gain +1 priority. The limit is 70 BP on Cold Eclipse.',
	berserk: 'At half HP, +1 to both offenses. Dragon’s Den gives +1 on entry and +2 at half to the higher.',
	commander: 'Hides in allied Dondozo, boosts five stats by 2 and redirects hits to Dondozo.',
	sunsovereign: 'Starts 8 turns of sun. Suncrest clears Stealth Rock and sets Light Screen.',
	solarbud: 'Once per entry, end a turn in sun then land a Grass hit to cure status and heal ⅛ HP.',
	soulsiphon: 'Absorbs Fire. Fire and Ghost hits drain HP and block healing. Foe burns heal you.',
	pulsebulwark: 'Sets Short Circuit for 3 turns. Screens gain priority and the first cures allies.',
	imperialprincess: 'Kicks bypass Defense boosts. The first qualifying kick per entry lowers Defense.',
	rootediron: 'Heal 1/16 HP per attack taken. The first hit each turn also raises Defense by 1.',
	secondbrew: 'Once per turn, draining HP also heals your weakest adjacent ally by ⅛ of its HP.',
	bloodchallenge: 'Takes 35% less from the first attack each turn. Counter also works on special hits.',
	siegemagnet: 'The first Electric hit blocks healing for 2 turns. Volt Switch can clear Sticky Web.',
	adaptivearsenal: 'Matches its attack’s type and form. Can resist one hit per entry.',
	stormmemory: 'Survive a super-effective hit to charge a 1.5× Electric attack.',
	starlens: 'Special moves on the /relicbeam list, Photon Geyser and Lumina Crash hit the lower defense.',
	stratosphericforce: 'Flying and Dragon attacks gain 20% power. A Flying hit can clear offensive boosts.',
	eononslaught: 'Psychic and Dragon attacks bypass screens and break them once per entry.',
	nebuladrift: 'Guards before Teleport once per entry. Teleport heals the incoming ally.',
	victorylap: 'The first V-create that hits a foe each battle skips its Speed drop.',
	moonlitreprisal: 'Rock attacks gain 30% power against foes that hurt you this turn. Counterhits heal.',
};

export const abilityIndicators: Record<string, string> = {
	heartofthefurnace: '◆ Heat 1/2 → ◆ Meltdown → ◇ Cooling. Gain 1 Heat per foe damaged per move. Switching saves Heat.',
	perfectconstruction: '⬡ Forge → ● Sphere. Each opponent damaged counts once per move. Switching banks charges.',
	ironvise: '⬡ Forge → ● Sphere. Flash Cannon becomes a 110 BP adaptive hit through screens and defensive boosts.',
	radiantmalice: '✧ Intent → ✦ Sublight. Swift becomes Lightfall. A boosted hit costs ⅛ HP once.',
	perfectidol: '☆ White Star. One attack deals 35% less. The target heals ⅛ HP. Delcatty cures status too.',
	finalcut: '★ Black Star. The next hit gains 35% and ignores defensive boosts. Heal ⅛ HP.',
	wraithprocession: '✦ Lantern 1/2 means one charge. ✦ Lantern ready gives Lantern Wake 90 BP, a 100% burn chance and ¼ HP healing.',
	coldlogic: 'Mega Metagross shows a light ∞ while charging and a filled ∞ when ready. Hover to check the shield.',
	insight: '∞ appears when Limitless is ready. Hover to check whether the shield is still active.',
	cursedcollection: 'Curses 0/4 → Uzumaki. With both partners ready, choose one joint finisher.',
	limitless: 'A filled ∞ means the 1.3× attack is ready. Hover to check the shield. Mega Metagross also shows a light ∞ while charging.',
};

for (const id of [
	'worldinashes', 'bloodstainedsmile', 'witchbeasttamer', 'merchantofdeath', 'falsememories', 'predestinedend',
	'hellfireeclipse', 'soulcremation', 'sirius', 'omenedge', 'froststalker', 'divineintervention', 'astralwitchcraft',
]) {
	abilityIndicators[id] = '♦ Two roles unlock support. All six unlock shared Great Fire once per team.';
}

const teamwork = 'Each member’s first hit per turn adds 1. Follow up on the same foe for 1 more per turn. A loss adds 2. ' +
	'Two roles unlock healing and guard. Only all six can ignite at 4, once per team. For 5 turns, members deal 20% more and heal 1/16 each turn. Foes lose 1/16.';
const voicePages = 'Each faint adds 1 page. Take 10% less at 2. At 3, spend all pages on hit to heal 1/8 HP.';
const perfectOutcome = 'At 3, take 10% less and block drops. At 5, hit 25% harder through screens and defense boosts. Active members heal ¼ and clear drops. Keep 2 Revisions.';
const points: Record<string, string[]> = {
	witchbeasttamer: [
		teamwork,
		'Each foe hit adds 1 charge per move. At 2, your next attack adds a 50 BP Dark hit. Defeat your quarry to heal ¼ HP and clear drops once per entry. Witchbeast Parade hits 3 times at 25 BP. No consecutive uses.',
	],
	bloodstainedsmile: [teamwork],
	merchantofdeath: [teamwork],
	tomeofavarice: [perfectOutcome, 'Perfect Outcome steals boosts. Mega Sableye can use Greed Gospel at four.'],
	brokensanctuary: [
		'Contact or falling below half HP earns a Revision. Block a crit for 2. Enter on hazards for an extra 1.',
		'Perfect Outcome clears hazards and sets Mist. Active members heal ¼ and clear drops.',
		'Each active teammate, including you, takes 25% less from the next attack within 2 turns.',
	],
	witchscounsel: [perfectOutcome, 'Cure the family, clear active allies’ drops and set Safeguard.'],
	emptylibrary: [perfectOutcome, 'Perfect Outcome sets Lucky Chant.'],
	cursedcollection: [
		'Faints and successful Disables add one curse. Direct KOs add two. Limitless charges and shields add one.',
		'At two, take 15% less damage.',
		'At four, Shadow Ball or Dark Pulse becomes Maximum Uzumaki. Unbound Uzumaki and Hollow Purple share one use.',
	],
	patchworkheart: [
		voicePages,
		'Mimic uses the last eligible attack of a fallen Pokémon. Reconstruction steals boosts and borrows the target’s ability for 3 turns.',
		'Recorded moves stay. Only the strongest damage reduction applies. Hit the same foe for +1 crit stage on the second attack in doubles.',
	],
	crimsonscorpion: [
		voicePages,
		'Until the first faint, protect Heart from 25% of attack damage, even from the bench. When active, halve one lethal hit on Heart per entry.',
		'Pin Missile becomes Hell’s Snipe. Reconstruction gives it 5 hits instead of 3, or adds a follow-up to other attacks.',
		'Hit the same foe as your partner in doubles for +1 crit stage on the second attack.',
	],
	perfectconstruction: ['Flash Cannon becomes a 110 BP adaptive attack through screens and defensive boosts. Armor returns after one full turn following use.'],
	ironvise: ['Shed armor when ready. It returns after one full turn following use. Bullet Punch still becomes Pincer Jab.'],
	radiantmalice: ['Lightfall uses your primary type. 85 BP normally, 105 during Sublight. Wait two turns to charge again.'],
	falsememories: [
		teamwork,
		'Heal Pulse becomes Mercy’s Debt. Heal an ally by half or drain ⅛ from a foe and block healing for three turns.',
	],
	predestinedend: [
		teamwork,
		'Your next neutral hit is super effective. Written Fate bypasses screens and Substitute on burned foes.',
	],
	perfectidol: ['First sound hit creates White Star. Starlit Lie clears your stat drops.'],
	finalcut: ['First foe boost or hit taken creates Black Star. Curtain Fall clears the highest boost.'],
	idolslegacy: ['White Star on replacing a fallen ally or the first super-effective hit. Rising Star heals on KO.'],
	blackenedresolve: ['Black Star on replacing a fallen ally or switching into damage. Dead Reckoning lowers the higher offense.'],
	froststalker: [
		'Each foe damaged adds one charge per move. Build two charges. The next damaging move triggers Feeding Frenzy.',
	],
	worldinashes: [
		teamwork,
		'Solo, each hit or burn adds one. At 3, ignite for 3 turns. Last Smile remains separate from Last Wish.',
	],
	hellfireeclipse: [
		'Three solo charges ignite Great Fire. All six roles can ignite it once at 4 shared charges.',
		'Solo, earn one extra charge per turn on a hit in sun. Void Mega also gets this bonus on New World.',
	],
	wraithprocession: [
		'Each foe damaged adds one charge. The first heals 1/16 HP. Hitting a burned foe or burning one fills both.',
		'Status doubles Lantern Wake’s power. Switching keeps your charges.',
	],
	heavyartillery: [
		'Full Output breaks screens on HP damage. Maximum Output adds no extra damage reduction.',
		'In FFA, the chosen foe takes full damage and the others take half.',
		'Both defenses gain +1 after an idle turn or switch to −1 when attacking, even on a miss.',
		'Counter Battery reloads both defenses and readies Full Output on the first super-effective hit survived each entry.',
		'Salvo charges per foe hit. After two charges, the next pulse or bullet hit heals ⅛ HP and lowers the foe’s higher offense.',
	],
	maximumoutput: [
		'Inner Focus prevents flinching and Intimidate. Special attacks ignore Sp. Atk drops.',
		'Full Output boosts the next eligible attack. It can recharge every other turn.',
		'Focus Blast becomes Granite Blast. At Full Output it bypasses screens and targets the lower defense.',
	],
	thundergod: [
		'Contact gains 15% power. Special hits count. One hit primes a paralyzed foe. Marks survive switches.',
		'Discharge spends the marks and has a 30% paralysis chance. Thunder Punch becomes Lightning Rend.',
		'Once per battle after discharging, half HP or less awakens Amber. Cure status and gain +1 Speed and higher offense.',
		'For 3 turns, Electric attacks always hit at 1.3× power (1.5× on discharge). No healing. Lose ⅛ HP per turn. Switching ends Amber.',
	],
	plasmaeruption: [
		'Fire and Electric attacks have a 50% chance to swap types. Electric can burn and Fire can paralyze.',
		'Each charge heals 1/16 HP. The first raises your higher offense and the second raises Speed.',
		'Discharge heals ⅛ HP on a hit. A spread move can trigger it immediately.',
		'Discharge spends the core even if blocked. Start charging again on your next attack.',
	],
	misalignedstars: [
		'Scouts threats on entry. The last warned attack usually deals 25% less damage.',
		'Once per turn, halve a repeat attack and heal ¼ HP if you survive, or block a repeated status move.',
		'Memory survives switching. The first repeat after returning heals ⅛ HP instead.',
	],
	silentreprisal: [
		'Misaligned Stars remembers moves across switches. Once per turn, halve a repeat attack and heal, or block a repeated status move.',
		'Shared Anguish echoes 55% of damage survived once a turn (max ⅙ per foe), or 60% in FFA (max ⅕).',
	],
	bewitchingmajesty: [
		'Bewitched Aura boosts Psychic and Fairy attacks by 20% for 5 turns.',
		'G-Max Smite can turn the aura into Bewitched Woods if the foe was already confused.',
		'Silent Reprisal punishes repeat moves and echoes damage to every foe.',
	],
	goldentalons: [
		'Each foe hit gives one charge. The first restores 1/16 HP. Switching keeps charges.',
		'After two charges, the next qualifying hit adds one layer of Spikes and heals ⅛ HP even at full layers.',
	],
	frozenpromise: [
		'Ice and Fairy attacks have at least a 20% frostbite chance. Each foe hit gives a charge. Frostbite adds one extra per turn.',
		'At three charges, summon hail once per battle. For 3 turns, Ice attacks gain 25% power and special hits deal 20% less to you.',
	],
	spiritknight: [
		'The first hit and each type change add two spirits. At two, heal 1/16 HP. At four, clear Attack and Sp. Atk drops.',
		'At six, the next successful slice gains 50% power instead, picks the best available type and bypasses defensive boosts.',
	],
	ultraego: [
		'Survive a direct hit to gain +1 Attack and Sp. Atk. Skip the next turn before another hit can boost you.',
		'Once per turn, deal direct damage to a foe and survive to recover 1/16 HP.',
		'On Ashen Beach or Fairy Tale, the first hit survived per entry raises Defense if physical or Sp. Def if special.',
	],
	heartofthefurnace: [
		'At 1 Heat, recoil is halved. At 2, recoil stops and Furnace Crash has at least 100 BP.',
		'Meltdown burns one foe on the next Fire or Fighting hit. If already burned, it loses its screens and 1 Defense stage instead.',
		'Cooling pauses Heat and doubles Flame Body chances until the end of the next turn.',
	],
	ultrainstinct: [
		'Your attacks gain 20% power against foes waiting to move or switching in this turn.',
		'Once per turn, damaging a foe restores 1/16 HP. Inner Focus stops flinching and Intimidate.',
	],
	relentlesshunt: [
		'Only attacks boosted by this priority effect get 30% more power on eligible fields.',
		'Rough Skin damages foes that make contact.',
	],
	royalscales: [
		'Survive a super-effective attack to heal ¼ HP once per entry. Later hits of that type deal half damage.',
		'Dragonize converts Normal moves to Dragon and boosts them by 20%.',
	],
	corrosiveburn: [
		'Survive a super-effective attack to heal ¼ HP and halve later damage of that type until switching.',
		'After two charges, Fever badly poisons a healthy foe. Against a poisoned foe it blocks healing and restores ⅛ HP.',
	],
};

export const abilityGuides: Record<string, AbilityGuide> = Object.fromEntries(
	Object.entries(summaries).map(([id, summary]) => [id, {
		summary, points: abilityIndicators[id] ? [abilityIndicators[id], ...(points[id] || [])] : points[id],
	}])
);
