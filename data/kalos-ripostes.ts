import type { Signature } from './stone-signatures';

type RiposteMove = ActiveMove & { guardianCounterUser?: Pokemon, mistShurikenSpent?: boolean };

function chargedHit(target: Pokemon, source: Pokemon, move: RiposteMove) {
	return move.guardianCounterUser === source && !source.isAlly(target) && (target.getMoveHitData(move).damage || 0) > 0;
}

export const KalosRipostes: Record<string, Signature> = {
	chesnaughtmega: {
		base: 'spikyshield', name: 'Bramble Guard', num: 32829,
		shortDesc: 'Blocks attacks and chips foes. The first contact attack blocked each entry lowers its user’s Speed.',
		desc: 'Protects the user. A blocked contact move costs the attacker 1/8 max HP. The first fully blocked contact attack from a foe each entry also lowers that foe’s Speed by one stage. A fully blocked non-contact attack from a foe costs it 1/16 max HP once per move. With Aegis Shield, fully blocking a foe’s damaging move with Bramble Guard or Protect stores one charge. Your next Grass attack spends it for 1.2× power, even if it misses. Switching clears the charge.',
		changes: {},
	},
	delphoxmega: {
		base: 'mysticalfire', name: 'Hexfire', num: 32830,
		shortDesc: 'Lowers the target’s higher Attack or Sp. Atk; an Aegis Flame-charged hit clears Light Screen.',
		desc: 'Lowers the target’s higher Attack or Sp. Atk by 1 stage (Sp. Atk on ties). At full Hex Pressure, it lowers that stat by 2 instead. Fully blocking a foe’s damaging move with Protect or Spiky Shield stores one Aegis Flame charge. Your next Fire attack spends it for 1.2× power, even if it misses. If Hexfire spends it and damages a foe, that side’s Light Screen breaks after the damage. Switching clears the Aegis Flame charge.',
		changes: {
			onModifyMove(move, source, target) {
				if (!target) return;
				const stat = target.getStat('atk', false, true) > target.getStat('spa', false, true) ? 'atk' : 'spa';
				const drop = source.hasAbility('astralwitchcraft') && !source.ignoringAbility() &&
					source.m.delphoxHexPressure >= 2 ? -2 : -1;
				const secondary = move.secondaries?.find(effect => effect.boosts?.spa && effect.boosts.spa < 0);
				if (secondary?.boosts) {
					delete secondary.boosts.spa;
					secondary.boosts[stat] = drop;
				} else if (move.secondary?.boosts?.spa && move.secondary.boosts.spa < 0) {
					const boosts = { ...move.secondary.boosts };
					delete boosts.spa;
					boosts[stat] = drop;
					move.secondary.boosts = boosts;
				}
			},
			onAfterHit(target, source, move) {
				if (chargedHit(target, source, move)) target.side.removeSideCondition('lightscreen');
			},
		},
	},
	greninjamega: {
		base: 'watershuriken', name: 'Mist Shuriken', num: 32831,
		shortDesc: 'Priority volley. A charged volley lowers the first surviving foe’s Speed by 1.',
		desc: 'With Aegis Tide, each hit is critical. The first hit has 90 power and later hits have 20. Hits 2–5 times (3–6 in Free-for-All), with one extra hit on a KO. Fully blocking a foe’s damaging move with Protect or Spiky Shield charges the next Water attack for 1.2× power. A charged Mist Shuriken lowers the first surviving foe’s Speed by 1. Attacking with Water or switching spends the charge.',
		changes: {
			onAfterHit(target, source, move: RiposteMove) {
				if (!target.hp || move.mistShurikenSpent || !chargedHit(target, source, move)) return;
				move.mistShurikenSpent = true;
				this.boost({ spe: -1 }, target, source, move);
			},
		},
	},
};
