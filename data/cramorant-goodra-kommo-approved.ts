import type { AbilityDataTable } from '../sim/dex-abilities';
export const CramorantGoodraKommoDescriptions = {
	bottomlessgullet: {
		name: 'Bottomless Gullet',
		shortDesc: 'Full Gluttony + Cheek Pouch.',
		desc: 'Full Gluttony and Cheek Pouch: qualifying pinch Berries activate at half HP, and eating a Berry heals 1/3 maximum HP under normal healing rules.',
	},
	divefisher: {
		name: 'Dive Fisher',
		shortDesc: 'Full Water Veil; ordinary Dive is one-turn Special.',
		desc: 'Full local Water Veil: prevents/cures burns, grants Aqua Ring on entry, prevents hail/sandstorm damage, and cures status on Water Surface or Underwater at turn end. Ordinary Dive executes in one turn as Special using Sp. Atk against Sp. Def, with normal power, flags, accuracy and Gulp Missile loading.',
	},
	scatterbrain: {
		name: 'Scatterbrain',
		shortDesc: 'Full Oblivious + Unaware.',
		desc: 'Full local Oblivious and Unaware: prevents infatuation, Taunt and Intimidate drops, clears infatuation/Taunt, breaks opposing Illusion on entry, and ignores relevant opposing stat stages in damage/accuracy calculations.',
	},
	scalerhythm: {
		name: 'Scale Rhythm',
		shortDesc: 'Sound attacks that damage a foe raise Defense by 1, up to twice per entry.',
		desc: 'After a sound attack damages a foe’s HP, the user gains 1 Defense stage, up to twice per entry. Each move can grant one boost across all hits and targets. Clanging Scales lowers Defense before this boost.',
	},
};
export function installCramorantGoodraKommo(abilities: AbilityDataTable) {
	abilities.bottomlessgullet = {
		...abilities.gluttony,
		...abilities.cheekpouch,
		name: 'Bottomless Gullet',
		num: 11504,
		rating: 3,
	};
	abilities.divefisher = {
		...abilities.waterveil,
		name: 'Dive Fisher',
		num: 11505,
		rating: 3,
		onModifyMove(move) {
			if (move.id === 'dive' && !move.isZ && !move.isMax) move.category = 'Special';
		},
		onChargeMovePriority: 1,
		onChargeMove(source, target, move) {
			if (move.id === 'dive' && !move.isZ && !move.isMax) return false;
		},
	};
	abilities.scatterbrain = {
		...abilities.oblivious,
		...abilities.unaware,
		name: 'Scatterbrain',
		num: 11506,
		rating: 4,
	};
	abilities.scalerhythm = {
		name: 'Scale Rhythm',
		num: 11507,
		rating: 3,
		flags: {},
		onAnyAfterDamageApplied(damage, target, source, move) {
			if (
				source !== this.effectState.target ||
				!move ||
				move.effectType !== 'Move' ||
				move.category === 'Status' ||
				!move.flags?.sound ||
				target.isAlly(source) ||
				damage <= 0
			)
				return;
			((this.activeMove as any).scaleRhythmUsers ||= new Set()).add(source);
		},
		onAnyAfterAttackResolved(source, target, move) {
			if (
				source !== this.effectState.target ||
				!source.hp ||
				!source.isActive ||
				!(move as any).scaleRhythmUsers?.delete(source)
			)
				return;
			const used = source.m.scaleRhythmBoosts || 0;
			if (used < 2 && this.boost({ def: 1 }, source, source, this.effect)) {
				source.m.scaleRhythmBoosts = used + 1;
			}
		},
	};
}
