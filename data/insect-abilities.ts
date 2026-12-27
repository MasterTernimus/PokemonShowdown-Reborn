import type { AbilityDataTable } from '../sim/dex-abilities';

export const insectText = {
	powercell: {
		name: 'Power Cell', shortDesc: 'Battery. Special Bug and Electric attacks use Attack if higher.',
		desc: 'Battery boosts your and your allies’ special attacks by 30%. Electric Terrain further boosts yours by 50%. Your special Bug and Electric attacks can use your higher Attack against Sp. Def.',
	},
	venombrood: {
		name: 'Venom Brood', shortDesc: 'Swarm + Poison Point.',
		desc: 'Bug attacks gain 50% power at one-third HP or less. Contact attackers have a 30% chance to be poisoned, or 60% on Wasteland.',
	},
	barbedcharge: {
		name: 'Barbed Charge', shortDesc: 'Bug STAB and 30% poison. Poison or Steel hits can stop healing.',
		desc: 'Bug attacks get STAB and a 30% poison chance. Once per entry, a Poison or Steel hit on an already poisoned foe blocks healing for two turns.',
	},
	venombastion: {
		name: 'Venom Bastion', shortDesc: 'Stamina + Barbed Charge. Keeps Crimson Scorpion if selected before Mega Evolution.',
		desc: 'Stamina + Barbed Charge. Bug moves receive STAB and a 30% poison chance. Once per entry, a Poison or Steel hit on an already-poisoned surviving foe blocks healing for two turns. Starting with Crimson Scorpion grants Crimson Bastion instead.',
	},
	crimsonbastion: {
		name: 'Crimson Bastion', shortDesc: 'Venom Bastion + Crimson Scorpion.',
		desc: 'Stamina + Barbed Charge + Crimson Scorpion. Bug STAB and 30% poison. Once per entry, a Poison or Steel hit on a poisoned foe blocks healing for two turns.',
	},
};

export function installInsectAbilities(a: AbilityDataTable) {
	a.powercell = {
		...a.battery, ...insectText.powercell, num: 35632,
		onModifyMove(move, user) {
			if (move.category !== 'Special' || !['Bug', 'Electric'].includes(move.type) || move.overrideOffensiveStat) return;
			if (user.getStat('atk', false, true) > user.getStat('spa', false, true)) move.overrideOffensiveStat = 'atk';
		},
	};
	a.venombrood = {
		...a.swarm, ...insectText.venombrood, num: 35633, onDamagingHit: a.poisonpoint.onDamagingHit,
	};
	// Use one pre-hit poison snapshot and one seal per entry across Mega Evolution.
	const bastion = a.venombastion;
	const snapshot = bastion.onModifyMove!;
	a.barbedcharge = {
		...insectText.barbedcharge, num: 35634, flags: {}, rating: 4,
		onModifyMove(move, user, target) {
			snapshot.call(this, move, user, target);
			if (move.type !== 'Bug' || move.category === 'Status') return;
			move.forceSTAB = true;
			move.secondaries = [...(move.secondaries || []), { chance: 30, status: 'psn' }];
		},
		onSourceAfterDamageApplied: bastion.onSourceAfterDamageApplied,
		onAfterAttackResolved: bastion.onAfterAttackResolved,
	};
	Object.assign(bastion, insectText.venombastion, { onModifyMove: a.barbedcharge.onModifyMove });
	a.crimsonbastion = { ...bastion, ...insectText.crimsonbastion, num: 35635 };
}
