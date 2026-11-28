import { November16BalanceDescriptions } from './nov16-balance-descriptions';
import type { AbilityDataTable } from '../sim/dex-abilities';

function rewardHit(this: Battle, damage: number, target: Pokemon, source: Pokemon, move: ActiveMove) {
	const id = this.effect.id.replace('speciespassive', '');
	if (
		damage <= 0 ||
		target.isAlly(source) ||
		!(id === 'bonewarrior' ? move.flags.bone : move.flags.contact)
	)
		return;
	((move as any).boneSpoilsHits ||= new Set()).add(source);
}
function rewardResolve(this: Battle, source: Pokemon, target: Pokemon, move: ActiveMove) {
	const id = this.effect.id.replace('speciespassive', '');
	const holder = this.effectState.target as Pokemon;
	if (
		!holder.hp ||
		!holder.isActive ||
		!((source === holder && (move as any).boneSpoilsHits?.delete(holder)) ||
			(id === 'battlespoils' && (move as any).alliedSteelSpoils?.delete(holder)))
	)
		return;
	const turns = (holder.m.boneSpoilsTurns ||= {});
	if (turns[id] === this.turn) return;
	turns[id] = this.turn;
	this.heal(holder.baseMaxhp / (id === 'bonewarrior' ? 8 : 16), holder, holder, this.effect);
}
export function installBoneSpoilsInfernal(a: AbilityDataTable) {
	a.bonewarrior = {
		...a.battlearmor,
		onDamagingHit: a.cursedbody.onDamagingHit,
		onFaint: a.cursedbody.onFaint,
		name: 'Bone Warrior',
		num: 10282,
		rating: 4.5,
		onSourceDamagingHit: rewardHit,
		onAnyAfterAttackResolved: rewardResolve,
	};
	a.battlespoils = {
		name: 'Battle Spoils',
		num: 11492,
		rating: 3,
		onSourceDamagingHit: rewardHit,
		onAnyDamagingHit(damage, target, source, move) {
			const holder = this.effectState.target as Pokemon;
			if (damage > 0 && holder !== source && holder.isAlly(source) && holder.isAdjacent(source) &&
				!source.isAlly(target) && this.movehasType(move, 'Steel')) {
				((move as any).alliedSteelSpoils ||= new Set()).add(holder);
			}
		},
		onAnyAfterAttackResolved: rewardResolve,
	};
	for (const id of ['bonewarrior', 'battlespoils'] as const) {
		for (const [key, callback] of Object.entries(a[id])) {
			if (!key.startsWith('on') || typeof callback !== 'function') continue;
			(a[id] as any)[key] = function (this: Battle, ...args: any[]) {
				if (!this.effectState.speciesPassive && this.effectState.target?.getPassives().includes(id))
					return;
				return callback.apply(this, args);
			};
		}
	}
	const old = a.infernaldominion;
	a.infernaldominion = {
		...old,
		onDamage(damage, target, source, effect) {
			if (effect.id === 'stealthrock') {
				this.add('-message', `${target.name} melted the pointed stones before they could strike!`);
				return false;
			}
		},
		onSourceDamagingHit(damage, target, source, move) {
			// Fire hits retain Molten Guard, but no longer generate Fire Spin or bind.
			if (
				damage > 0 &&
				!target.isAlly(source) &&
				this.movehasType(move, 'Fire') &&
				!move.sourceEffect &&
				!move.flags.futuremove
			)
				(move as any).infernalGuardSource = source;
		},
		onAnyAfterAttackResolved(source, target, move) {
			if (source !== this.effectState.target || (move as any).infernalGuardSource !== source) return;
			delete (move as any).infernalGuardSource;
			if (!source.hp || !source.isActive) return;
			if (this.field.weather === 'sandstorm') this.field.clearWeather();
			if (source.m.moltenGuardTurn === this.turn) return;
			source.m.moltenGuardTurn = this.turn;
			source.addVolatile('moltenguard', source, this.effect);
		},
		onEnd(pokemon) {
			pokemon.removeVolatile('moltenguard');
		},
		onSwitchOut(pokemon) {
			pokemon.removeVolatile('moltenguard');
		},
	};
}
export const BoneSpoilsInfernalDescriptions = {
	bonewarrior: {
		name: 'Bone Warrior',
		shortDesc: 'Battle Armor + Cursed Body. Bone attacks heal 1/8 max HP once per turn after opposing HP damage.',
		desc: 'Cursed Body can disable a move that hits the holder and curses foes on fainting. Includes Battle Armor, including critical-hit immunity, 0.8x incoming attack damage and field effects. Once per turn after a bone-flag attack damages opposing HP, the living active holder restores 1/8 max HP after the whole attack. Normal healing restrictions apply.',
	},
	battlespoils: {
		name: 'Battle Spoils',
		shortDesc: 'Own contact hits or an adjacent ally’s Steel hits heal 1/16 HP once per turn.',
		desc: 'Once per turn, restores 1/16 max HP after its contact attack or an adjacent ally’s Steel attack damages a foe’s HP. Healing occurs after the whole move.',
	},
	infernaldominion: {
		name: 'Infernal Dominion',
		shortDesc: November16BalanceDescriptions.infernaldominion.shortDesc,
		desc: November16BalanceDescriptions.infernaldominion.desc,
	},
};
