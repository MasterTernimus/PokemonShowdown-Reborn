import type { AbilityDataTable } from '../sim/dex-abilities';

export const specialtyText = {
	reefguard: {
		name: 'Reef Guard',
		shortDesc: 'Natural Recovery + 1.5× Defense and Sp. Def. Does not stack with Eviolite.',
		desc: 'Defense and Sp. Def are 50% higher without stacking with Eviolite. Switching out cures status and restores 1/3 max HP, plus 1/8 if a status was cured. Bewitched Woods cures status at turn end without healing.',
	},
	trailguard: {
		name: 'Trail Guard',
		shortDesc: 'Gluttony + 1.5× Defense and Sp. Def. Does not stack with Eviolite.',
		desc: 'Defense and Sp. Def are 50% higher without stacking with Eviolite. Low-HP Berries activate at half HP.',
	},
	siegeclaw: {
		name: 'Siege Claw',
		shortDesc: 'Hyper Cutter. Water/Dark hits gain 20–50% and break screens.',
		desc: 'Hyper Cutter protects Attack from drops. Water and Dark attacks ignore defensive boosts and screens. They gain 20% power, rising to 50% if the foe has raised Defense or Sp. Def or is behind Reflect, Light Screen or Aurora Veil. Damaging a foe removes all three screens.',
	},
	egobreaker: {
		name: 'Ego Breaker',
		shortDesc: 'Stops Ultra Ego boosts. Fairy/Ground hits clear Attack and Sp. Atk boosts.',
		desc: 'Opposing Ultra Ego cannot raise Attack or Sp. Atk. Take 20% less attack damage from foes with Ultra Ego or raised Attack or Sp. Atk. Fairy and Ground hits clear the foe’s positive Attack and Sp. Atk stages.',
	},
	counterbalance: {
		name: 'Counterbalance',
		shortDesc: 'Counter and Mirror Coat heal 1/6 HP when they damage a foe.',
		desc: 'Restore 1/6 max HP after dealing damage to a foe with Counter or Mirror Coat. Failed counters do not heal.',
	},
	berrycask: {
		name: 'Berry Cask',
		shortDesc: 'Gluttony. Recover the first Berry eaten each entry at the end of the following turn.',
		desc: 'Low-HP Berries activate at half HP. After eating a held Berry, recover it at the end of the next turn if still in battle and empty-handed. Once per entry.',
	},
	briarhex: {
		name: 'Briar Hex',
		shortDesc: 'Heals 20% of damage dealt to foes with Grass or Ghost attacks.',
		desc: 'Each damaging Grass or Ghost hit on a foe restores 20% of the damage dealt.',
	},
	forgeheart: {
		name: 'Forge Heart',
		shortDesc: 'Once a turn, landing a punch on a foe heals 1/12 HP and clears Attack drops.',
		desc: 'The first punch each turn to damage an opponent restores 1/12 max HP and clears negative Attack stages. Multi-hit punches trigger it once.',
	},
	danceofdawn: {
		name: 'Dance of Dawn',
		shortDesc: 'Dance attacks gain 20% power. Damaging a foe with one heals 1/8 HP once a turn.',
		desc: 'Damaging dance moves have 1.2x power. The first one to damage a foe each turn restores 1/8 max HP.',
	},
	redline: {
		name: 'Redline',
		shortDesc: 'Steel or Poison hits on foes raise Speed once a turn. Spin Out no longer lowers Speed.',
		desc: 'Gain one Speed stage the first time each turn a Steel or Poison attack damages a foe. Spin Out skips its own Speed drop.',
	},
};

function enemyHit(damage: number, target: Pokemon, user: Pokemon, move: Effect): move is ActiveMove {
	return damage > 0 && !!user?.hp && !user.isAlly(target) && move.effectType === 'Move' &&
		move.category !== 'Status' && !move.flags.futuremove;
}

const screens = ['reflect', 'lightscreen', 'auroraveil'];

export const rosterSpecialties: AbilityDataTable = {
	siegeclaw: {
		...specialtyText.siegeclaw, flags: {}, rating: 4, num: 36501,
		onModifyMove(move) {
			if (move.category === 'Status' || !this.movehasType(move, ['Water', 'Dark'])) return;
			move.ignorePositiveDefensive = true;
			move.ignoreScreens = true;
		},
		onBasePower(basePower, user, foe, move) {
			if (user.isAlly(foe) || !this.movehasType(move, ['Water', 'Dark'])) return;
			const fortified = foe.boosts.def > 0 || foe.boosts.spd > 0 || screens.some(id => foe.side.getSideCondition(id));
			return this.chainModify(fortified ? 1.5 : 1.2);
		},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!enemyHit(damage, foe, user, move) || !this.movehasType(move, ['Water', 'Dark'])) return;
			for (const screen of screens) foe.side.removeSideCondition(screen);
		},
	},
	egobreaker: {
		...specialtyText.egobreaker, flags: {}, rating: 4, num: 36502,
		onSourceModifyDamage(damage, foe, user, move) {
			if (user.isAlly(foe) || move.category === 'Status') return;
			if (foe.hasAbilityOrPassive('ultraego') || foe.boosts.atk > 0 || foe.boosts.spa > 0) {
				return this.chainModify(0.8);
			}
		},
		onFoeTryBoost(boost, target, source, effect) {
			if (effect?.id !== 'ultraego' || !(boost.atk || boost.spa)) return;
			if (boost.atk && boost.atk > 0) delete boost.atk;
			if (boost.spa && boost.spa > 0) delete boost.spa;
			this.add('-activate', this.effectState.target, 'ability: Ego Breaker');
		},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!enemyHit(damage, foe, user, move) || !this.movehasType(move, ['Fairy', 'Ground'])) return;
			for (const stat of ['atk', 'spa'] as const) {
				if (foe.boosts[stat] <= 0) continue;
				foe.setBoost({ [stat]: 0 });
				this.add('-setboost', foe, stat, 0, '[from] ability: Ego Breaker');
			}
		},
	},
	counterbalance: {
		...specialtyText.counterbalance, flags: {}, rating: 3.5, num: 36507,
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (enemyHit(damage, foe, user, move) && (move.id === 'counter' || move.id === 'mirrorcoat')) {
				this.heal(user.baseMaxhp / 6, user, user, this.effect);
			}
		},
	},
	berrycask: {
		...specialtyText.berrycask, flags: {}, rating: 4, num: 36508,
		onEatItem(item, user) {
			if (!item.isBerry || user.item !== item.id || user.m.berryCaskEntry === user.previouslySwitchedIn) return;
			user.m.berryCaskEntry = user.previouslySwitchedIn;
			this.effectState.berry = item.id;
			this.effectState.returnTurn = this.turn + 1;
		},
		onResidualOrder: 28,
		onResidualSubOrder: 2,
		onResidual(user) {
			const berry = this.effectState.berry;
			if (!berry || this.effectState.returnTurn !== this.turn || user.item || user.lastItem !== berry) return;
			if (!user.setItem(berry)) return;
			user.lastItem = '';
			this.add('-item', user, user.getItem(), '[from] ability: Berry Cask');
		},
	},
	briarhex: {
		...specialtyText.briarhex, flags: {}, rating: 3.5, num: 36503,
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (enemyHit(damage, foe, user, move) && this.movehasType(move, ['Grass', 'Ghost'])) {
				this.heal(damage / 5, user, user, this.effect);
			}
		},
	},
	forgeheart: {
		...specialtyText.forgeheart, flags: {}, rating: 4, num: 36504,
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!enemyHit(damage, foe, user, move) || !move.flags.punch || user.m.forgeHeartTurn === this.turn) return;
			user.m.forgeHeartTurn = this.turn;
			if (user.boosts.atk < 0) {
				user.setBoost({ atk: 0 });
				this.add('-setboost', user, 'atk', 0, '[from] ability: Forge Heart');
			}
			this.heal(user.baseMaxhp / 12, user, user, this.effect);
		},
	},
	danceofdawn: {
		...specialtyText.danceofdawn, flags: {}, rating: 3.5, num: 36505,
		onBasePower(basePower, user, target, move) {
			if (move.flags.dance) return this.chainModify(1.2);
		},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!enemyHit(damage, foe, user, move) || !move.flags.dance || user.m.dawnDanceTurn === this.turn) return;
			user.m.dawnDanceTurn = this.turn;
			this.heal(user.baseMaxhp / 8, user, user, this.effect);
		},
	},
	redline: {
		...specialtyText.redline, flags: {}, rating: 4, num: 36506,
		onModifyMove(move) {
			if (move.id === 'spinout') delete move.self;
		},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!enemyHit(damage, foe, user, move) || user.m.redlineTurn === this.turn ||
				!this.movehasType(move, ['Steel', 'Poison'])) return;
			user.m.redlineTurn = this.turn;
			this.boost({ spe: 1 }, user, user, this.effect);
		},
	},
};
