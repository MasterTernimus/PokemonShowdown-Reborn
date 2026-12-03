import { November16BalanceDescriptions } from './nov16-balance-descriptions';
export const RivalSupportDescriptions = {
	ragingstorm: {
		name: 'Raging Storm',
		shortDesc: 'bypasses screens/defensive stages; priority resistance and KO splash.',
		desc: "Moves ignore bypassable abilities, Substitute, screens and defensive stages and gain one critical-hit stage. Incoming priority attack damage is halved. Immune to hail damage. Move KOs deal 60% of the last hit's damage to other foes. Neutralizing Gas suppresses this ability.",
	},
	twinfang: {
		name: 'Twin Fang',
		shortDesc:
			'Rivalry; Sp. Atk copies unboosted Attack; eligible contact attacks gain a 30% second hit.',
		desc: 'Special Attack uses calculated unboosted Attack, including Attack EVs, IVs and nature, then applies its own Special Attack stages and modifiers. Attack stages and Attack-only multipliers are not copied; species base stats remain unchanged. Normally single-hit contact attacks gain a second hit at 30% calculated damage. No stacking with other extra-hit effects, retargeting after KO, recursive hits, extra secondaries or self-stat rolls. Excludes native multihit, spread, fixed/OHKO, Z/Max, delayed, charge/recharge, self-KO and item-consuming/repeating exceptions. Full local Rivalry gives damaging moves 1.3x power against a same-gender or genderless target, with no opposite-gender penalty. Other active allies take 25% less calculated attack damage, including friendly fire; the holder is not protected by its own Rivalry. Separate holders retain normal stacking. Selected-ability suppression disables these added effects.',
	},
	rivalresolve: {
		name: 'Rival Resolve',
		shortDesc: 'Heals 1/8 max HP from poison, even through Heal Block. Resists Poison attacks.',
		desc: 'Full local Poison Heal prevents poison damage and restores 1/8 base max HP, including its Corrosive, Wasteland, Corrosive Mist and Murkwater field recovery. Only this passive recovery bypasses healing prevention; it cannot revive or exceed max HP. Incoming Poison-type attacks are at most 0.5x effective after offensive matchup overrides; immunity and stronger resistance remain. Dragon-type Drake Fang is not Poison.',
	},
	counterclaw: {
		name: 'Counterclaw',
		shortDesc: 'Crush Claw and Scar Claw gain +1 critical-hit stage against a foe that hit the user with contact this turn.',
		desc: 'If a foe damages the user with a contact move, Crush Claw and Scar Claw gain one critical-hit stage against that foe for the rest of the turn. Repeated hits grant the same single bonus.',
	},
	rivalmalice: {
		name: 'Rival Malice',
		shortDesc:
			'Bypasses boosted Defense and Sp. Def on poisoned foes. Damage scales up to 1.5x with target HP.',
		desc: 'Against poisoned or badly poisoned foes, attacks ignore positive Defense and Sp. Def stages. Each ordinary calculated attack hit deals 1 + 0.5 times the target current HP fraction in damage. Recalculates each hit. Fixed damage, OHKO and indirect damage are not multiplied.',
	},
	venomarmor: {
		name: 'Venom Armor',
		shortDesc: 'Dual Wield + Battle Armor.',
		desc: 'Full local Dual Wield and Battle Armor. Metal Claw has two 60%-power hits. Does not automatically poison, heal or grant the former status-based damage boost.',
	},
	toxicarmor: {
		name: 'Toxic Armor',
		shortDesc: 'Toxic Boost + Battle Armor. Poisons Zangoose on Mega Evolution.',
		desc: 'On Mega Evolution, Zangoose poisons itself if it has no status. Poison doubles physical move power. While unpoisoned, Corrosive, Murkwater Surface and Wasteland grant 1.5x physical power. Battle Armor prevents critical hits, reduces attack damage by 20% where its field protection applies, grants +2 Defense when a foe lowers a stat, and grants +1 Defense on Fairy Tale entry.',
	},
	apexvenom: {
		name: 'Apex Venom',
		shortDesc: 'Strong Jaw 1.5x; has poison matchups and Shed Skin.',
		desc: 'Full Strong Jaw gives biting attacks 1.5x power. Poison Fang has no separate signature multiplier. Local Poison/Steel matchup overrides, bite protection bypass and toxic chance, and Shed Skin.',
	},
	sirius: {
		name: 'Sirius',
		shortDesc: 'Apex Venom + Whiplash + Venam’s Kiss; Poison Fang becomes Drake Fang.',
		desc: 'Has full Apex Venom, Whiplash, Venam’s Kiss and local Shed Skin (50% end-turn ailment/low-HP recovery; Dragon’s Den guaranteed). Mega Seviper’s Poison Fang slot becomes Drake Fang: 100 BP adaptive Dragon, 100 accuracy, 15 PP, bite/contact and inherited poison effects. Current PP and slot persist through switching; actual form reversal restores Poison Fang. Strong Jaw gives Fang attacks 1.5x power before STAB, with no separate signature multiplier. Dragon Drake Fang uses ordinary Dragon effectiveness and does not trigger Poison-only Venam effects. Poison HP hits poison eligible Steel/Poison foes; all foes can be drained (one-third damage, capped at 1/4 base max HP per turn), while already-poisoned foes are heal-blocked and have 0.75x Speed. Cannot be suppressed, replaced or bypassed by Mold Breaker.',
	},
	mycelialbond: {
		name: 'Mycelial Bond',
		shortDesc: 'Dry Skin; self and adjacent allies gain one eligible extra hit at 25% damage.',
		desc: 'Full local Dry Skin, including Water absorption, Fire vulnerability, weather and field effects, once even with Parasitism. Self and adjacent allies’ eligible single-target single-hit attacks hit once more at 25% calculated damage. Does not stack with another holder or multihit/bond, retarget after a KO or recurse. Excludes spread, Z/Max, fixed/OHKO, delayed, charge/recharge, self-KO and item-consuming/repeating exceptions. No extra secondary or self-stat rolls; ordinary per-hit drain, recoil and Substitute interaction remain.',
	},
	aimassist: {
		name: 'Aim Assist',
		shortDesc:
			'Status-only turn locks one foe; next attack cannot miss and ignores positive defenses.',
		desc: 'After a successful status move in a turn with no damaging attack attempted, locks the last directly targeted active foe, otherwise the opposing-position foe or first living foe, through next turn. The next eligible attack against it uses Lock-On accuracy and ignores positive Defense/Sp. Def stages across the whole attack. Consumes on attempt; protection and immunities remain. Clears when either leaves. Excludes OHKO, Z/Max and generated attacks; independent of manual Lock-On.',
	},
	silentact: {
		name: 'Silent Act',
		shortDesc: 'Soundproof; successful status stores next Psychic/Fairy attack at 1.3x power.',
		desc: 'Full Soundproof. A successful status move stores one 1.3x power bonus for the next damaging Psychic/Fairy attack. Consumed on attempt even on miss, protection or immunity; does not stack and clears on switching.',
	},
	curtaincall: {
		name: 'Curtain Call',
		shortDesc: November16BalanceDescriptions.curtaincall.shortDesc,
		desc: November16BalanceDescriptions.curtaincall.desc,
	},
	stagesweep: {
		name: 'Stage Sweep',
		shortDesc: 'Screen Cleaner; ally Infiltrator; Rapid Spin supports partner and pivots.',
		desc: 'Full Screen Cleaner. Holder and adjacent active allies have Infiltrator while the holder remains active. A successful Rapid Spin, including Substitute damage, gives ordinary current-turn Helping Hand to an eligible partner and pivots if a legal replacement exists. An already-acted partner is ineligible unless newly switched. Once per entry, actual hazard removal also clears all negative stat stages and heals 1/8 base max HP. No-hazard success can still support/pivot; misses, protection, immunity and contact KO cannot. Ally Infiltrator ends when the holder leaves.',
	},
	scrapbreaker: {
		name: 'Scrapbreaker',
		shortDesc: 'Steel attacks beat Steel typing; damaging Steel foes grants +1 Atk once per turn.',
		desc: 'Steel attacks treat the target’s Steel typing as super effective while retaining other type contributions. After damaging an opposing Steel-type Pokemon, attempts +1 Attack once per turn. Gigaton Hammer has screen removal and grounding after HP damage.',
	},
	apocalypticflame: {
		name: 'Apocalyptic Flame',
		shortDesc:
			"Single-target hits weaken the foe’s next attack by 30%. Steel deals 1.3x to Flying or Dragon foes.",
		desc: 'Steel moves deal 1.3x damage to Flying or Dragon targets. A damaging single-target hit marks the foe through the following turn. Its next damaging attack deals 30% less damage to every target on every hit, then the mark clears. Gigaton Hammer also lowers the foe’s higher attacking stat by 1 stage (Attack on ties).',
	},
};
