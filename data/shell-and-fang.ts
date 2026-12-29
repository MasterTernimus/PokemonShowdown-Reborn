import type { AbilityDataTable } from '../sim/dex-abilities';

export const shellAndFangText = {
	caltropcase: {
		name: 'Caltrop Case', shortDesc: 'Sturdy. The first physical hit from a foe each entry sets Spikes on their side.',
		desc: 'Sturdy prevents a knockout from full HP. Once per entry, taking physical damage from a foe places one layer of Spikes on their side.',
	},
	kilnshell: {
		name: 'Kiln Shell', shortDesc: 'Heatproof. Surviving a Fire attack from a foe raises Attack and Sp. Atk by one.',
		desc: 'Heatproof halves Fire damage and burn damage. Each Fire hit survived from a foe grants +1 Attack and Sp. Atk.',
	},
	streetrunner: {
		name: 'Street Runner', shortDesc: 'Quick Feet. Cannot flinch.',
		desc: 'Cannot flinch. Speed rises by 50% while statused, or doubles on Electric Terrain. Ignores paralysis speed loss.',
	},
	hoardinstinct: {
		name: 'Hoard Instinct', shortDesc: 'Gluttony + Ripen. Pinch Berries activate at half HP and Berry effects double.',
		desc: 'Gluttony lets Berries that normally trigger at 25% HP activate at 50%. Ripen doubles their effects.',
	},
	plunderfang: {
		name: 'Plunder Fang', shortDesc: 'Strong Jaw. Once per entry, a bite knocks off a foe’s removable item.',
		desc: 'Bites gain 50% power. The first bite each entry that can remove a foe’s item knocks it off. Misses, protected hits and locked items do not spend the effect.',
	},
	scrapfighter: {
		name: 'Scrap Fighter', shortDesc: 'Hustle + Scrappy. More Attack, lower physical accuracy. Normal and Fighting hit Ghosts.',
		desc: 'Attack rises by 50%, but physical accuracy falls by 20%. Normal and Fighting attacks hit Ghosts. Immune to Intimidate.',
	},
	prismskin: {
		name: 'Prism Skin', shortDesc: 'Sticky Hold. Switching attack types gives 25% more power.',
		desc: 'Sticky Hold protects the item. Attacks gain 25% power if their type differs from the last attack to damage a foe. Status moves and misses do not count. Switching resets the comparison.',
	},
	shedandseek: {
		name: 'Shed and Seek', shortDesc: 'Shed Skin + Technician. Can shed status at turn end. Boosts weaker attacks by 50%.',
		desc: 'Shed Skin can clear status at the end of a turn. Technician boosts moves of 60 power or less by 50%, or up to 80 power on Factory Field.',
	},
};

type PrismMove = ActiveMove & { prismBonus?: boolean };

export function installShellAndFang(a: AbilityDataTable) {
	const t = shellAndFangText;
	a.caltropcase = {
		...a.sturdy, ...t.caltropcase, num: 36620, rating: 4,
		onDamagingHit(damage, target, source, move) {
			if (!damage || source.isAlly(target) || move.category !== 'Physical' || this.effectState.scattered) return;
			this.effectState.scattered = true;
			source.side.addSideCondition('spikes', target, this.effect);
		},
	};
	a.kilnshell = {
		...a.heatproof, ...t.kilnshell, num: 36621, rating: 4,
		onDamagingHit(damage, target, source, move) {
			if (!damage || !target.hp || target.isAlly(source) || !this.movehasType(move, 'Fire')) return;
			this.boost({ atk: 1, spa: 1 }, target, target, this.effect);
		},
	};
	a.streetrunner = {
		...a.quickfeet, ...t.streetrunner, num: 36622, rating: 4,
		onFlinch() { return false; },
	};
	a.hoardinstinct = {
		...a.gluttony, ...a.ripen, ...t.hoardinstinct, num: 36623, rating: 4,
	};
	a.plunderfang = {
		...a.strongjaw, ...t.plunderfang, num: 36624, rating: 4,
		onSourceDamagingHit(damage, target, user, move) {
			if (this.effectState.plundered || !damage || !move.flags.bite || target.isAlly(user) || !target.item) return;
			const item = target.takeItem(user);
			if (!item) return;
			this.effectState.plundered = true;
			this.add('-enditem', target, item.name, '[from] ability: Plunder Fang', '[of] ' + user.toString());
		},
	};
	a.scrapfighter = {
		...a.hustle, ...a.scrappy, ...t.scrapfighter, num: 36625, rating: 4,
	};
	a.prismskin = {
		...a.stickyhold, ...t.prismskin, num: 36626, rating: 4,
		onStart(user) { delete user.m.prismLastType; },
		onEnd(user) { delete user.m.prismLastType; },
		onBasePower(power, user, target, move: PrismMove) {
			if (move.category === 'Status' || user.isAlly(target)) return;
			// Lock the comparison before the first hit updates the remembered type.
			move.prismBonus ??= !!user.m.prismLastType && user.m.prismLastType !== move.type;
			if (move.prismBonus) return this.chainModify(1.25);
		},
		onSourceAfterDamageApplied(damage, target, user, move) {
			if (damage && !user.isAlly(target) && move.effectType === 'Move' && move.category !== 'Status') {
				user.m.prismLastType = move.type;
			}
		},
	};
	a.shedandseek = {
		...a.shedskin, ...a.technician, ...t.shedandseek, num: 36627, rating: 4,
	};
}
