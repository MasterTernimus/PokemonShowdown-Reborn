import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';
import { formSignature } from './form-signatures';

export const EchoText = {
	unconditionallove: {
		name: 'Unconditional Love', shortDesc: 'Infiltrator. Mimic repeats the last attack received with STAB. Three hits summon Rika.',
		desc: 'Infiltrator. Mimic uses Pure Love until struck by a copyable attack, then uses the latest one with STAB and the higher offense. Memory survives switching. No Z, Max, OHKO, transformed signature or uncopyable moves. Hit three foes (one credit per foe per move) to heal 1/4 HP and summon Rika once per battle for three turns. Take 20% less damage and power up copies by 20%.',
	},
	starplatinum: {
		name: 'Star Platinum', shortDesc: 'Punches use higher Sp. Def on base Ledian. Every fourth landed punch gets +1 priority.',
		desc: 'Base Ledian uses Sp. Def instead of Attack for physical punches if higher. After three successful punching moves, the next punch gets +1 priority. Comet Punch becomes Star Barrage.',
	},
	drunkenmaster: {
		name: 'Drunken Master', shortDesc: 'Own Tempo. Adaptive contact. Foe stat drops arm confusion. Confused foes deal 20% less.',
		desc: 'Own Tempo. Contact attacks use the higher offense. After an opposing stat drop, the next damaging hit confuses. Confused foes deal 20% less damage. Dizzy Punch becomes Stumbling Fist.',
	},
	emergencybattery: {
		name: 'Emergency Battery', shortDesc: 'Cheek Pouch. Eating a Berry heals adjacent allies by 1/8. Recover Berry once below half HP per entry.',
		desc: 'Eating a Berry restores 1/3 max HP and heals each adjacent ally by 1/8. Once per entry, if below half HP with no held item, recover the last Berry you consumed.',
	},
	lastspring: {
		name: 'Last Spring', shortDesc: 'Natural Cure. Grass attacks heal 1/8. On faint, set Grassy Terrain for 5 turns and heal replacement by 1/4.',
		desc: 'Natural Cure clears status on switching out. Damaging a foe with a Grass move restores 1/8 max HP once per move. Fainting sets Grassy Terrain for five turns and heals the replacement by 1/4 max HP.',
	},
	kingscurse: {
		name: "King's Curse", shortDesc: 'Mummy. Contact drains 1/16 HP for three turns. Hex becomes adaptive and doubles against cursed foes.',
		desc: 'Mummy. Contact attackers lose 1/16 HP each turn for three turns. Recover the HP lost, up to 1/8 per turn. Hex uses the higher offense and doubles once against cursed or statused targets.',
	},
	perfectimitation: {
		name: 'Perfect Imitation', shortDesc: 'Trace. Also borrow the target’s highest non-HP base stat until switching if it improves yours.',
		desc: 'Trace copies a foe’s ability and passives. If their highest non-HP base stat exceeds yours in that stat, borrow it using your own EVs, IVs and nature until switching out.',
	},
};

type EchoMove = ActiveMove & {
	loveCopy?: ID, boundFoes?: Pokemon[], springHit?: boolean, punchCounted?: boolean,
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
	if (user.m.rikaSpent || !user.m.boundHits) return;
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

export const EchoConditions: ConditionDataTable = {
	rika: {
		name: 'Rika', duration: 3, noCopy: true,
		onStart(p) { this.add('-start', p, 'Rika', '[silent]'); },
		onEnd(p) { this.add('-end', p, 'Rika', '[silent]'); },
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
for (const [id, name] of Object.entries({ boundone: 'Bound One', boundtwo: 'Bound Two' })) {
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
				!copyable(foe, effect as EchoMove) || user.m.loveCopy === effect.id) return;
			user.m.loveCopy = effect.id;
			this.add('-activate', user, 'ability: Unconditional Love', effect.name);
		},
		onSourceAfterDamageApplied(damage, foe, user, move: EchoMove) {
			if (!damage || !user.hp || user.m.rikaSpent || move.effectType !== 'Move' ||
				move.category === 'Status' || user.isAlly(foe) || move.boundFoes?.includes(foe)) return;
			(move.boundFoes ||= []).push(foe);
			user.removeVolatile('boundone');
			user.removeVolatile('boundtwo');
			user.m.boundHits = (user.m.boundHits || 0) + 1;
			if (user.m.boundHits < 3) return bound(user);
			user.m.rikaSpent = true;
			user.addVolatile('rika', user);
			this.heal(user.baseMaxhp / 4, user, user, this.effect);
		},
		onSourceModifyDamage(damage, foe, user) {
			if (!user.isAlly(foe) && user.volatiles.rika) return this.chainModify(0.8);
		},
		onBasePower(power, user, foe, move: EchoMove) {
			if (user.volatiles.rika && move.loveCopy) return this.chainModify(1.2);
		},
	};
	a.starplatinum = {
		...EchoText.starplatinum, num: 34215, flags: {}, rating: 4,
		onModifyPriority(priority, user, target, move) {
			if (move.flags.punch && user.m.starPunches === 3) return priority + 1;
		},
		onModifyMove(move: EchoMove, user) {
			if (!move.flags.punch) return;
			if (user.m.starPunches === 3) {
				user.m.starPunches = 0;
				move.punchCounted = true;
			}
			if (user.species.id === 'ledian' && move.category === 'Physical' && user.getStat('spd') > user.getStat('atk')) {
				move.overrideOffensiveStat = 'spd';
			}
		},
		onSourceAfterDamageApplied(damage, foe, user, move: EchoMove) {
			if (!damage || move.effectType !== 'Move' || !move.flags.punch || move.punchCounted || user.isAlly(foe)) return;
			move.punchCounted = true;
			user.m.starPunches = (user.m.starPunches || 0) + 1;
		},
	};
	a.drunkenmaster = {
		...a.owntempo, ...EchoText.drunkenmaster, num: 34216, rating: 3,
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
	a.perfectimitation = {
		...a.trace, ...EchoText.perfectimitation, num: 34220, rating: 4,
		onUpdate(user) {
			if (!this.effectState.seek) return;
			const options = user.adjacentFoes().filter(p => !p.getAbility().flags.notrace && p.ability !== 'noability');
			if (!options.length) return;
			const foe = this.sample(options);
			const stats = foe.species.baseStats;
			const best = (['atk', 'def', 'spa', 'spd', 'spe'] as const).reduce((x, y) => stats[x] >= stats[y] ? x : y);
			if (!user.setAbility(foe.getAbility(), foe, this.dex.abilities.get('trace'))) return;
			if (stats[best] <= user.species.baseStats[best]) return;
			const base = { ...user.species.baseStats, [best]: stats[best] };
			user.storedStats[best] = this.spreadModify(base, user.set)[best];
			this.add('-activate', user, 'ability: Perfect Imitation', best);
		},
	};
}
