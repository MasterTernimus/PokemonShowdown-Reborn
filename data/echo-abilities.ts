import type { AbilityData, AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';
import { formSignature } from './form-signatures';

const stoppedTimeText = 'At three charges, the next eligible attack after this turn opens Stopped Time for one turn. ' +
	'On both sides, Star Platinum punches and The World attacks gain +2 priority, ignore priority blockers, redirection and defensive boosts, and deal half damage through Protect. Excludes Z and Max Moves.';

export const EchoText = {
	unconditionallove: {
		name: 'Unconditional Love', shortDesc: 'Infiltrator. Mimic copies the last hit with STAB and borrows its user’s ability and passives.',
		desc: 'Infiltrator. Mimic uses Pure Love until struck by a copyable attack, then uses the latest one with STAB and the higher offense. For that attack only, borrow the original user’s copyable ability and passives alongside your own. Entry effects do not trigger. Memory survives switching. No Z, Max, OHKO, transformed signature or uncopyable moves. Land three hits (once per foe per move) to heal 1/4 HP and activate Full Bond once per battle for three turns. Take 20% less damage and power up copies by 20%.',
	},
	starplatinum: {
		name: 'Star Platinum', shortDesc: 'Punches use higher Sp. Def on Ledian. Three shared charges unlock Stopped Time.',
		desc: 'Ledian’s physical punches use Sp. Def if higher. Comet Punch becomes Bug-type Star Barrage. Each successful punch move adds one shared charge. ' + stoppedTimeText,
	},
	theworld: {
		name: 'The World', shortDesc: 'Punches drain 1/8. Damaging attacks build Stopped Time with Star Platinum.',
		desc: 'Punches heal 1/8 of damage dealt. Mega Punch becomes Road Roller. Damage a foe to add one shared charge per move. ' + stoppedTimeText,
	},
	drunkenmaster: {
		name: 'Drunken Master', shortDesc: 'Scrappy. Adaptive contact. Foe stat drops arm confusion. Confused foes deal 20% less.',
		desc: 'Scrappy. Contact attacks use the higher offense. After an opposing stat drop, the next damaging hit confuses. Confused foes deal 20% less damage. Dizzy Punch becomes Stumbling Fist.',
	},
	emergencybattery: {
		name: 'Emergency Battery', shortDesc: 'Cheek Pouch. Berries heal adjacent allies by 1/8. Below half HP, recover a Berry once per entry.',
		desc: 'Eating a Berry restores 1/3 max HP and heals each adjacent ally by 1/8. Once per entry, if below half HP with no held item, recover the last Berry you consumed.',
	},
	lastspring: {
		name: 'Last Spring', shortDesc: 'Natural Cure. Grass hits heal 1/8. Fainting sets Grassy Terrain and heals replacement by 1/4.',
		desc: 'Natural Cure clears status on switching out. Damaging a foe with a Grass move restores 1/8 max HP once per move. Fainting sets Grassy Terrain for five turns and heals the replacement by 1/4 max HP.',
	},
	kingscurse: {
		name: "King's Curse", shortDesc: 'Mummy. Contact drains 1/16 HP for three turns. Hex becomes adaptive and doubles against cursed foes.',
		desc: 'Mummy. Contact attackers lose 1/16 HP each turn for three turns. Recover the HP lost, up to 1/8 per turn. Hex uses the higher offense and doubles once against cursed or statused targets.',
	},
};

type EchoMove = ActiveMove & {
	loveCopy?: ID, boundFoes?: Pokemon[], springHit?: boolean,
};
function adaptive(user: Pokemon, move: ActiveMove) {
	move.category = user.getStat('atk', false, true) > user.getStat('spa', false, true) ? 'Physical' : 'Special';
	move.flags = { ...move.flags, adaptivecategory: 1 };
}
function copyable(foe: Pokemon, move: EchoMove) {
	const original = foe.battle.dex.moves.get(move.id);
	return original.exists && original.category !== 'Status' && move.category !== 'Status' &&
		!move.isZ && !move.isMax && !move.ohko && !move.flags.megasignature && !move.flags.failmimic &&
		!move.flags.futuremove && !move.loveCopy && !formSignature(foe, move.id) && move.name === original.name &&
		!['struggle', 'chatter', 'transform', 'sketch', 'mimic'].includes(move.id);
}
function bound(user: Pokemon) {
	if (user.m.bondSpent || !user.m.boundHits) return;
	user.addVolatile(user.m.boundHits === 1 ? 'boundone' : 'boundtwo', user);
}
function restoreBerry(user: Pokemon) {
	if (!user.hp || user.item || user.hp * 2 >= user.maxhp || !user.m.batteryBerry ||
		user.m.batteryEntry === user.m.ultraRivalryEntryToken || user.lastItem !== user.m.batteryBerry) return;
	if (!user.setItem(user.m.batteryBerry)) return;
	user.m.batteryEntry = user.m.ultraRivalryEntryToken;
	user.lastItem = '';
	delete user.m.batteryBerry;
	user.battle.add('-item', user, user.getItem(), '[from] ability: Emergency Battery');
}

const clockBadges = ['clockone', 'clocktwo', 'clockready', 'clockstopped'];
function displayClock(p: Pokemon, active = true) {
	const clock = p.battle.field.pseudoWeather.sharedclock;
	const badge = active && clock && clockBadges[clock.spent ? 3 : clock.count - 1];
	for (const id of clockBadges) {
		if (p.volatiles[id] && id !== badge) p.removeVolatile(id);
	}
	if (badge && !p.volatiles[badge]) p.addVolatile(badge, p);
}
function refreshClock(battle: Battle) {
	for (const p of battle.getAllActive()) {
		if (p.hasAbility(['starplatinum', 'theworld'])) displayClock(p);
	}
}

type ClockMove = ActiveMove & { clockCounted?: boolean, clockDrain?: number };
function clockAbility(world: boolean): AbilityData {
	// Never give a slower user a payoff after priority has already been sorted for the charging turn.
	function eligible(move: ActiveMove) {
		return move.category !== 'Status' && !move.isZ && !move.isMax && (world || !!move.flags.punch);
	}
	function ready(p: Pokemon, move: ActiveMove) {
		const clock = p.battle.field.pseudoWeather.sharedclock;
		return eligible(move) && clock?.count === 3 && clock.readyTurn <= p.battle.turn;
	}
	return {
		...(world ? EchoText.theworld : EchoText.starplatinum), num: world ? 34220 : 34215, flags: {}, rating: 4,
		onStart(p) { displayClock(p); },
		onEnd(p) { displayClock(p, false); },
		onModifyPriority(priority, user, target, move) {
			if (!ready(user, move)) return;
			move.clockPriority = true;
			return priority + 2;
		},
		onModifyMove(move: ClockMove, user) {
			if (!world && move.flags.punch && user.species.id === 'ledian' &&
				move.category === 'Physical' && user.getStat('spd') > user.getStat('atk')) {
				move.overrideOffensiveStat = 'spd';
			}
			if (!ready(user, move)) return;
			move.clockAttack = true;
			move.tracksTarget = true;
			move.ignorePositiveDefensive = true;
			if (world && move.name === 'Road Roller') {
				move.basePower = 130;
				move.secondaries = [{ chance: 100, boosts: { def: -1 } }];
			}
		},
		onTryMove(user, target, move: ClockMove) {
			const clock = this.field.pseudoWeather.sharedclock;
			if (!move.clockAttack || !clock || clock.spent) return;
			clock.spent = true;
			this.add('-message', 'Time has stopped!');
			refreshClock(this);
		},
		onSourceAfterDamageApplied(damage, foe, user, move: ClockMove) {
			if (!damage || move.effectType !== 'Move' || user.isAlly(foe)) return;
			if (world && move.flags.punch) move.clockDrain = (move.clockDrain || 0) + damage;
			if (!eligible(move) || move.clockCounted || move.clockAttack) return;
			move.clockCounted = true;
			if (!this.field.pseudoWeather.sharedclock) this.field.addPseudoWeather('sharedclock', user);
			const clock = this.field.pseudoWeather.sharedclock;
			if (!clock || clock.count >= 3) return;
			if (++clock.count === 3) clock.readyTurn = this.turn + 1;
			refreshClock(this);
		},
		onAnyAfterAttackResolved(user, target, move: ClockMove) {
			if (!world || user !== this.effectState.target || !move?.clockDrain || !user.hp) return;
			const amount = move.clockDrain;
			delete move.clockDrain;
			this.heal(Math.max(1, Math.floor(amount / 8)), user, user, this.effect);
		},
	};
}

export const EchoConditions: ConditionDataTable = {
	sharedclock: {
		name: 'Shared Clock',
		onFieldStart() { this.effectState.count = 0; },
		onFieldResidualOrder: 29,
		onFieldResidual() {
			if (!this.effectState.spent) return;
			this.field.removePseudoWeather('sharedclock');
			refreshClock(this);
		},
	},
	fullbond: {
		name: 'Full Bond', duration: 3, noCopy: true,
		onStart(p) { this.add('-start', p, 'Full Bond', '[silent]'); },
		onEnd(p) { this.add('-end', p, 'Full Bond', '[silent]'); },
	},
	kingsmark: {
		name: 'Kings Mark', duration: 4, noCopy: true,
		onStart(p) { this.add('-start', p, 'Kings Mark', '[silent]'); },
		onRestart() { this.effectState.duration = 4; },
		onResidualOrder: 10,
		onResidual(p) {
			const king = this.effectState.source;
			const lost = this.damage(p.baseMaxhp / 16, p, king, this.effect);
			if (!lost || !king?.isActive || !king.hp || !king.hasAbility('kingscurse')) return;
			if (king.m.curseTurn !== this.turn) {
				king.m.curseTurn = this.turn;
				king.m.curseHeal = 0;
			}
			const amount = Math.min(lost, Math.floor(king.baseMaxhp / 8) - king.m.curseHeal);
			if (amount > 0) king.m.curseHeal += this.heal(amount, king, p, king.getAbility()) || 0;
		},
		onEnd(p) { this.add('-end', p, 'Kings Mark', '[silent]'); },
	},
	springgift: {
		name: 'Spring Gift',
		onSwitchIn(p) {
			p.side.removeSlotCondition(p, 'springgift');
			this.heal(p.baseMaxhp / 4, p, this.effectState.source, this.dex.abilities.get('lastspring'));
		},
	},
};
for (const [id, name] of Object.entries({
	boundone: 'Bound One', boundtwo: 'Bound Two', clockone: 'Clock One', clocktwo: 'Clock Two',
	clockready: 'Clock Ready', clockstopped: 'Clock Stopped',
})) {
	EchoConditions[id as ID] = {
		name, noCopy: true,
		onStart(p) { this.add('-start', p, name, '[silent]'); },
		onEnd(p) { this.add('-end', p, name, '[silent]'); },
	};
}

export function installEchoes(a: AbilityDataTable) {
	a.unconditionallove = {
		...a.infiltrator, ...EchoText.unconditionallove, num: 34214, rating: 4,
		onStart(user) { bound(user); },
		onAfterDamageApplied(damage, user, foe, effect) {
			if (!damage || !user.hp || effect.effectType !== 'Move' || user.isAlly(foe) ||
				!copyable(foe, effect as EchoMove)) return;
			// Snapshot IDs, never the opponent's mutable ability state. A different foe may use the same move.
			const ability = foe.getAbility();
			user.m.loveAbility = !foe.ignoringAbility() && !ability.flags.notrace ? ability.id : '';
			user.m.lovePassives = foe.getPassives().filter(id => !this.dex.abilities.get(id).flags.notrace);
			if (user.m.loveCopy === effect.id) return;
			user.m.loveCopy = effect.id;
			this.add('-activate', user, 'ability: Unconditional Love', effect.name);
		},
		onSourceAfterDamageApplied(damage, foe, user, move: EchoMove) {
			if (!damage || !user.hp || user.m.bondSpent || move.effectType !== 'Move' ||
				move.category === 'Status' || user.isAlly(foe) || move.boundFoes?.includes(foe)) return;
			(move.boundFoes ||= []).push(foe);
			user.removeVolatile('boundone');
			user.removeVolatile('boundtwo');
			user.m.boundHits = (user.m.boundHits || 0) + 1;
			if (user.m.boundHits < 3) return bound(user);
			user.m.bondSpent = true;
			user.addVolatile('fullbond', user);
			this.heal(user.baseMaxhp / 4, user, user, this.effect);
		},
		onSourceModifyDamage(damage, foe, user) {
			if (!user.isAlly(foe) && user.volatiles.fullbond) return this.chainModify(0.8);
		},
		onBasePower(power, user, foe, move: EchoMove) {
			if (user.volatiles.fullbond && move.loveCopy) return this.chainModify(1.2);
		},
	};
	a.starplatinum = clockAbility(false);
	a.theworld = clockAbility(true);
	a.drunkenmaster = {
		...a.scrappy, ...EchoText.drunkenmaster, num: 34216, rating: 3,
		onModifyMove(move, user) {
			if (move.category !== 'Status' && move.flags.contact) adaptive(user, move);
		},
		onAfterEachBoost(boost, user, source) {
			if (source && !user.isAlly(source) && Object.values(boost).some(v => v < 0)) this.effectState.armed = true;
		},
		onSourceAfterDamageApplied(damage, target, user, move) {
			if (!damage || move.effectType !== 'Move' || user.isAlly(target) || !this.effectState.armed) return;
			this.effectState.armed = false;
			if (target.hp) target.addVolatile('confusion', user, this.effect);
		},
		onSourceModifyDamage(damage, foe) {
			if (foe.volatiles.confusion) return this.chainModify(0.8);
		},
	};
	a.emergencybattery = {
		...a.cheekpouch, ...EchoText.emergencybattery, num: 34217, rating: 3,
		onEatItem(item, user) {
			if (!item.isBerry) return;
			a.cheekpouch.onEatItem!.call(this, item, user);
			user.m.batteryBerry = item.id;
			for (const ally of user.adjacentAllies()) this.heal(ally.baseMaxhp / 8, ally, user, this.effect);
		},
		onUpdate(user) { restoreBerry(user); },
	};
	a.lastspring = {
		...a.naturalcure, ...EchoText.lastspring, num: 34218, rating: 3,
		onSourceAfterDamageApplied(damage, target, user, move: EchoMove) {
			if (!damage || move.effectType !== 'Move' || move.type !== 'Grass' || user.isAlly(target) || move.springHit) return;
			move.springHit = true;
			this.heal(user.baseMaxhp / 8, user, user, this.effect);
		},
		onFaint(user) {
			if (this.field.setTerrain('grassyterrain', user, this.effect)) this.field.terrainState.duration = 5;
			user.side.addSlotCondition(user, 'springgift', user, this.effect);
		},
	};
	a.kingscurse = {
		...a.mummy, ...EchoText.kingscurse, num: 34219, rating: 4,
		onDamagingHit(damage, user, foe, move) {
			if (!foe.isAlly(user) && this.checkMoveMakesContact(move, foe, user)) {
				foe.addVolatile('kingsmark', user, this.effect);
			}
			a.mummy.onDamagingHit!.call(this, damage, user, foe, move);
		},
		onModifyMove(move, user, target) {
			if (move.id === 'hex' && target?.volatiles.kingsmark) adaptive(user, move);
		},
	};
}
