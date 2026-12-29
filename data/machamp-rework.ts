import { skipPassiveComponent } from './passive-ability-cleanup';
import type { AbilityDataTable } from '../sim/dex-abilities';

export function installMachampRework(abilities: AbilityDataTable) {
	abilities.gritandglory = {
		...abilities.guts,
		name: 'Grit and Glory',
		num: 12083,
		shortDesc: 'Guts. Halves burn and poison damage. Attack KOs restore 1/8 HP.',
		desc: 'Attack is 1.5x while statused; burn does not weaken physical attacks. Burn and poison damage are halved. Knocking out an opponent with an attack restores 1/8 max HP.',
		onDamage(damage, user, source, effect) {
			if (['brn', 'psn', 'tox'].includes(effect.id)) return this.chainModify(0.5);
		},
		onSourceAfterFaint(length, target, source, effect) {
			if (effect?.effectType === 'Move' && !source.isAlly(target) && source.hp)
				this.heal((source.baseMaxhp / 8) * length, source);
		},
	};
	abilities.fourthholdguard = {
		...abilities.innerfocus,
		name: 'Fourthhold Guard',
		num: 12084,
		rating: 4,
		flags: { breakable: 1 },
		shortDesc: 'Inner Focus. First foe attack each turn deals 25% less damage.',
		desc: 'Prevents flinching and Intimidate. The first opposing attack to damage its HP each turn deals 25% less damage across all hits. Switching or changing abilities does not refresh this protection.',
		onDamagePriority: 0,
		onDamage(damage, target, source, move) {
			if (
				!source ||
				source.isAlly(target) ||
				move?.effectType !== 'Move' ||
				move.category === 'Status'
			)
				return;
			const token =
				this.activePokemon === source && this.activeMove?.id === move.id ? this.activeMove : move;
			if (target.m.fourthholdTurn === this.turn && target.m.fourthholdMove !== token) return;
			return this.modifyAbilityGuard(damage, 0.75);
		},
		onAfterDamageApplied(damage, target, source, move) {
			if (
				damage <= 0 ||
				!source ||
				source.isAlly(target) ||
				move?.effectType !== 'Move' ||
				move.category === 'Status' ||
				target.m.fourthholdTurn === this.turn
			)
				return;
			target.m.fourthholdTurn = this.turn;
			target.m.fourthholdMove =
				this.activePokemon === source && this.activeMove?.id === move.id ? this.activeMove : move;
		},
	};
	abilities.perfectform = {
		...abilities.ironfist,
		name: 'Perfect Form',
		num: 12085,
		shortDesc: 'Punches have 1.4x power and ignore positive Defense stages.',
		desc: 'Punching attacks gain 40% power and ignore the target’s positive Defense stages. G-Max Chi Strike gains 20% instead of 40%.',
		onBasePower(power, attacker, defender, move) {
			if (skipPassiveComponent(this, attacker, 'perfectform')) return;
			if (move.flags.punch) return this.chainModify(move.id === 'gmaxchistrike' ? 1.2 : 1.4);
		},
		onModifyMove(move, user) {
			if (move.flags.punch) move.ignorePositiveDefensive = true;
			if (user.volatiles.kiaiready && (move.flags.punch || this.movehasType(move, 'Fighting')) &&
				move.category !== 'Status' && !move.flags.futuremove) move.willCrit = true;
		},
	};
	abilities.titansknuckles = {
		...abilities.innerfocus,
		name: "Titan's Knuckles",
		num: 12086,
		shortDesc: 'Inner Focus. Punches break screens before damage.',
		desc: 'Prevents flinching and Intimidate. Punches break Reflect, Light Screen and Aurora Veil before damage.',
		onModifyMove(move) {
			if (!move.flags.punch) return;
			const previous = move.onTryHit;
			move.onTryHit = function (target, source, attack) {
				const result =
					typeof previous === 'function' ? previous.call(this, target, source, attack) : previous;
				if (result !== undefined && !result) return result;
				for (const id of ['reflect', 'lightscreen', 'auroraveil'])
					target.side.removeSideCondition(id);
				return result;
			};
		},
	};
}
