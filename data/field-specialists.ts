import type { AbilityDataTable } from '../sim/dex-abilities';
import { soundPower } from './draft-support';
import { composeSelectedAbility } from './selected-mega-simplifications';

export const specialistText = {
	eclipsemirror: {
		name: 'Eclipse Mirror', shortDesc: 'Magic Bounce. Reflect to clear defensive drops and heal 1/8 HP once a turn.',
		desc: 'Magic Bounce reflects eligible status moves and hazards. Each reflection clears your negative Defense and Sp. Def stages. The first reflection each turn restores 1/8 HP. Mega Umbreon upgrades Baddy Bad to Midnight Reflection.',
	},
	dunekeeper: {
		name: 'Dune Keeper', shortDesc: 'The first Ground hit each entry clears hazards on your side.',
		desc: 'Once per entry, damaging a foe with a Ground move clears Stealth Rock, Spikes, Toxic Spikes, Sticky Web and G-Max Steelsurge from your side.',
	},
	oasisthorns: {
		name: 'Oasis Thorns', shortDesc: 'Iron Barbs + Storm Drain.',
		desc: 'Contact costs the attacker 1/8 HP. Draws in Water moves and absorbs them to raise Attack and Sp. Atk by 1.',
	},
	cactuschorus: {
		name: 'Cactus Chorus', shortDesc: 'Wind Power. Sound attacks gain 30% power. Normal sound attacks become Grass.',
		desc: 'Wind Power absorbs wind moves for +1 Sp. Atk and boosts Sp. Atk under Tailwind. Sound attacks gain 30% power. Damaging Normal sound moves become Grass. Only the strongest sound bonus applies.',
	},
	frightfulwings: {
		name: 'Frightful Wings', shortDesc: 'Intimidate + Storm Drain.',
		desc: 'Lowers adjacent foes’ Attack on entry. Draws in Water moves and absorbs them to raise Attack and Sp. Atk by 1.',
	},
	silkspinner: {
		name: 'Silk Spinner', shortDesc: 'The first Bug hit each entry lays Sticky Web.',
		desc: 'Once per entry, a Bug attack that damages a foe’s HP lays Sticky Web on that foe’s side. A miss, immunity or Substitute saves the use.',
	},
	transfixinggaze: {
		name: 'Transfixing Gaze', shortDesc: 'First Psychic hit each entry disables the foe’s last move for two turns.',
		desc: 'Once per entry, a Psychic attack that damages a surviving foe disables its last move through the next turn. Only a successful Disable spends the use.',
	},
	toxicrenewal: {
		name: 'Toxic Renewal', shortDesc: 'Adaptability + Blackwater Venom.',
		desc: 'Stronger STAB. Poison hits poison foes below their normal Speed stage. Dragon attacks gain 25% power against poisoned foes. Ignores Water Surface and Underwater Speed penalties.',
	},
	riptidegrip: {
		name: 'Riptide Grip', shortDesc: 'Water attacks lower the target’s Speed by 1.',
		desc: 'A damaging Water move lowers each foe’s Speed by 1 after dealing HP damage, once per target per move.',
	},
	sevenfoldgrip: {
		name: 'Sevenfold Grip', shortDesc: 'Water STAB. Alternate Water, Rock or Fighting hits to heal 1/8 HP.',
		desc: 'Water attacks get STAB. Land a Water, Rock or Fighting attack, then land a different one of those types to heal 1/8 HP. Once per move. Switching clears the remembered type.',
	},
	restlessdrive: {
		name: 'Restless Drive', shortDesc: 'Once per entry, taking a hit then striking back that turn gives +1 Speed and 1/8 HP.',
		desc: 'Once per entry, after an opposing attack damages you, hit a foe or its Substitute that turn to gain 1 Speed stage and recover 1/8 HP.',
	},
};
function restoreMirrorDefenses(battle: Battle, holder: Pokemon) {
	if (holder.m.mirrorHealTurn !== battle.turn) {
		holder.m.mirrorHealTurn = battle.turn;
		battle.heal(holder.baseMaxhp / 8, holder, holder, battle.effect);
	}
	for (const stat of ['def', 'spd'] as const) {
		if (holder.boosts[stat] >= 0) continue;
		holder.boosts[stat] = 0;
		battle.add('-setboost', holder, stat, 0, '[from] ability: Eclipse Mirror');
	}
}

export function installSpecialists(a: AbilityDataTable) {
	const bounce = a.magicbounce;
	const { onTryHit, onAllyTryHitSide } = bounce;
	if (typeof onTryHit !== 'function' || typeof onAllyTryHitSide !== 'function') {
		throw new Error('Eclipse Mirror requires both Magic Bounce handlers');
	}
	a.eclipsemirror = {
		...bounce, ...specialistText.eclipsemirror, num: 36250,
		onTryHit(target, source, move) {
			const result = onTryHit.call(this, target, source, move);
			if (result === null) restoreMirrorDefenses(this, target);
			return result;
		},
		onAllyTryHitSide(side, source, move) {
			const holder = this.effectState.target;
			const result = onAllyTryHitSide.call(this, side, source, move);
			if (result === null) restoreMirrorDefenses(this, holder);
			return result;
		},
	};
	a.oasisthorns = { ...specialistText.oasisthorns, num: 36246, rating: 4, flags: {} };
	composeSelectedAbility(a, 'oasisthorns', ['ironbarbs', 'stormdrain'], true);
	composeSelectedAbility(a, 'frightfulwings', ['intimidate', 'stormdrain'], true);
	composeSelectedAbility(a, 'toxicrenewal', ['adaptability', 'blackwatervenom'], true);
	a.cactuschorus = {
		...a.windpower, ...specialistText.cactuschorus, num: 11295, rating: 4, flags: {},
		onBasePower(power, user, target, move) {
			if (move.category !== 'Status' && move.flags.sound) soundPower(this, 1.3);
		},
		onModifyType(move) {
			if (move.category !== 'Status' && move.type === 'Normal' && move.flags.sound) move.type = 'Grass';
		},
	};
	a.dunekeeper = {
		...specialistText.dunekeeper, num: 36247, rating: 4, flags: {},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!damage || user.isAlly(foe) || move.effectType !== 'Move' || move.type !== 'Ground' ||
				user.m.duneEntry === user.m.ultraRivalryEntryToken) return;
			user.m.duneEntry = user.m.ultraRivalryEntryToken;
			for (const id of ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'gmaxsteelsurge']) {
				if (user.side.removeSideCondition(id)) this.add('-sideend', user.side, this.dex.conditions.get(id),
					'[from] ability: Dune Keeper', '[of] ' + String(user));
			}
		},
	};
	a.silkspinner = {
		...specialistText.silkspinner, num: 36248, rating: 4, flags: {},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!damage || user.isAlly(foe) || move.effectType !== 'Move' || move.type !== 'Bug' ||
				user.m.webEntry === user.m.ultraRivalryEntryToken) return;
			if (foe.side.addSideCondition('stickyweb', user, this.effect)) user.m.webEntry = user.m.ultraRivalryEntryToken;
		},
	};
	a.transfixinggaze = {
		...specialistText.transfixinggaze, num: a.transfixinggaze.num, rating: 4, flags: {},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!damage || !foe.hp || user.isAlly(foe) || move.effectType !== 'Move' || move.type !== 'Psychic' ||
				user.m.gazeEntry === user.m.ultraRivalryEntryToken || !foe.lastMove) return;
			if (foe.addVolatile('disable', user, this.effect)) {
				foe.volatiles.disable.duration = 2;
				user.m.gazeEntry = user.m.ultraRivalryEntryToken;
			}
		},
	};
	a.riptidegrip = {
		...specialistText.riptidegrip, num: 36249, rating: 3, flags: {},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!damage || !foe.hp || user.isAlly(foe) || move.effectType !== 'Move' || move.type !== 'Water') return;
			const attack = move as ActiveMove & { riptideTargets?: Pokemon[] };
			if ((attack.riptideTargets ||= []).includes(foe)) return;
			attack.riptideTargets.push(foe);
			this.boost({ spe: -1 }, foe, user, this.effect);
		},
	};
	a.sevenfoldgrip = {
		...specialistText.sevenfoldgrip, num: 10147, rating: 4, flags: {},
		onModifyMove(move) {
			if (move.type === 'Water' && move.category !== 'Status') move.forceSTAB = true;
		},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!damage || !user.hp || user.isAlly(foe) || move.effectType !== 'Move' ||
				!['Water', 'Fighting', 'Rock'].includes(move.type)) return;
			const old = this.effectState.gripType;
			this.effectState.gripType = move.type;
			if (!old || old === move.type) return;
			if (user.hp === user.maxhp && user.boosts.spe < 0) {
				user.boosts.spe = 0;
				this.add('-setboost', user, 'spe', 0, '[from] ability: Sevenfold Grip');
			} else {
				this.heal(user.baseMaxhp / 8, user, user, this.effect);
			}
		},
	};
	for (const [id, text] of Object.entries(specialistText)) Object.assign(a[id as ID], text);
}
