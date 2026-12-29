import type { AbilityDataTable } from '../sim/dex-abilities';
import { composeSelectedAbility } from './selected-mega-simplifications';

function entry(name: string, shortDesc: string, desc = shortDesc) {
	return { name, shortDesc, desc };
}
export const refreshText = {
	hallowedheart: entry('Hallowed Heart', 'Resist the next repeat type, or block it if resisted. Harvest a boost on KO.',
		'Remember the last type that damaged you. The next matching attack is resisted or blocked if already resisted, then forgotten. ' +
		'On a direct KO, gain +1 in the stat dropped furthest on the foe or gain a bonus from its status, once per move. ' +
		'Toxic gives both defenses, burn/confusion Attack, curse Sp. Atk, paralysis/freeze Speed. Steel Beam becomes Null Burst.'),
	fortunatewing: entry('Fortunate Wing',
		'Allies gain Serene Grace. First team attack per turn gets +10 accuracy and the better roll.',
		'Super Luck. Active allies gain Serene Grace. The first eligible team attack each turn gets +10 accuracy and the better of two rolls. ' +
		'Incoming attacks use the lower roll. The first crit each entry grants 5 turns of Safeguard and cures team confusion.'),
	nighthunt: entry('Night Hunt', 'Intimidate + Infiltrator + Illuminate. Bites ignore positive defensive stages.'),
	blazinglance: entry('Blazing Lance', 'Fire Mane + Power Drill. Fire and drill attacks gain their respective boosts.'),
	homestretch: entry('Home Stretch', 'After a damaging Fire hit, clear Speed drops and gain +1 Speed once per entry.'),
	guidinggallop: entry('Guiding Gallop',
		'Pastel Veil + Inner Focus. Targeting an ally with a status move clears its Speed drops.'),
	dreamstride: entry('Dreamstride', 'The first Psychic or Fairy hit each entry sets Mist for three turns.'),
	forestmimic: entry('Forest Mimic', 'Grass moves heal 1/4 HP instead of hitting. Grass attacks gain STAB.'),
	steadybank: entry('Steady Bank', 'Take 15% less attack damage from foes with any positive stat stage.'),
	vigorguard: entry('Vigor Guard', 'Vital Spirit + 1.5× Defense and Sp. Def. Does not stack with Eviolite.'),
	tuskarmor: entry('Tusk Armor', 'Battle Armor + Sturdy. Blocks critical hits and survives a KO from full HP.'),
	rollingfortress: entry('Rolling Fortress',
		'Rock Head. Blocks self-defense drops. Rollout has 90 BP, full accuracy and no lock-in.'),
	lavareservoir: entry('Lava Reservoir', 'Halves Water damage. Surviving a Water attack raises Sp. Atk once per turn.'),
	monkeybusiness: entry('Monkey Business',
		'If empty-handed, steal on your first same-type Grass, Fire or Water hit each entry.'),
	gardengrace: entry('Garden Grace',
		'Flower Veil. The first Fairy hit each entry heals you and active allies by 1/8 HP.'),
	emergencyresponse: entry('Emergency Response', 'Punching moves gain +1 priority at half HP or less.'),
	aevianmask: entry('Aevian Mask',
		'Dry Skin + False Devotion. Can still Mega Evolve.',
		'Dry Skin absorbs Water and reacts to weather and fields. ' +
		'False Devotion grants Prankster and Serene Grace. Roseradite still allows Mega Evolution.'),
	aeviandirge: entry('Aevian Dirge', 'Venom Canticle + half damage from sound moves.',
		'Venom Canticle turns damaging Normal sound moves into Poison ' +
		'and boosts damaging sound moves by 20%. Takes half damage from sound moves.'),
	timekeeper: entry('Timekeeper',
		'Oblivious. Roar of Time skips its first recharge each entry after dealing direct damage.'),
	spaceweaver: entry('Space Weaver', 'Suction Cups. Spacial Rend ignores positive defensive stages.'),
	distortionlord: entry('Distortion Lord', 'Infiltrator. The first Shadow Force each entry strikes immediately.'),
	crescentmoon: entry('Crescent Moon',
		'Healer. Lunar Blessing also clears negative Defense and Sp. Def stages on its targets.'),
	moonlessnight: entry('Moonless Night',
		'Early Bird. Dark Void has 85% accuracy. Dark Pulse gains 20% power against sleeping foes.'),
	streettyrant: entry('Street Tyrant',
		'Intimidate + Mold Breaker + Shed Skin. Shedding cures status, clears drops and heals 1/4 HP.'),
};
function hit(damage: number, foe: Pokemon, user: Pokemon, move: Effect): move is ActiveMove {
	return damage > 0 && !!user?.hp && !user.isAlly(foe) && move.effectType === 'Move' &&
		move.category !== 'Status' && !move.flags.futuremove;
}
function newAbility(id: keyof typeof refreshText, num: number) {
	return { ...refreshText[id], flags: {}, rating: 3.5, num };
}
export function installRefresh(a: AbilityDataTable) {
	// Strong Jaw comes from Mega Luxray's passive.
	composeSelectedAbility(a, 'nighthunt', ['intimidate', 'infiltrator', 'illuminate'], true);
	const huntMove = a.nighthunt.onModifyMove!;
	a.nighthunt.onModifyMove = function (move, user, foe) {
		huntMove.call(this, move, user, foe);
		if (move.flags.bite) move.ignorePositiveDefensive = true;
	};
	a.blazinglance = newAbility('blazinglance', 36512);
	composeSelectedAbility(a, 'blazinglance', ['firemane', 'powerdrill'], true);
	a.homestretch = {
		...newAbility('homestretch', 36513),
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!hit(damage, foe, user, move) || move.type !== 'Fire' ||
				user.m.sprintEntry === user.previouslySwitchedIn) return;
			user.m.sprintEntry = user.previouslySwitchedIn;
			if (user.boosts.spe < 0) {
				user.setBoost({ spe: 0 });
				this.add('-setboost', user, 'spe', 0, '[from] ability: Home Stretch');
			}
			this.boost({ spe: 1 }, user, user, this.effect);
		},
	};
	a.guidinggallop = { ...a.innerfocus, ...a.guidinggallop };
	a.dreamstride = {
		...newAbility('dreamstride', 36514),
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!hit(damage, foe, user, move) || !['Psychic', 'Fairy'].includes(move.type) ||
				user.m.dreamEntry === user.previouslySwitchedIn || user.side.getSideCondition('mist')) return;
			if (user.side.addSideCondition('mist', user, this.effect)) user.m.dreamEntry = user.previouslySwitchedIn;
		},
	};
	a.forestmimic = {
		...newAbility('forestmimic', 36515),
		onTryHit(target, source, move) {
			if (target === source || move.type !== 'Grass') return;
			if (!this.heal(target.baseMaxhp / 4, target, target, this.effect)) {
				this.add('-immune', target, '[from] ability: Forest Mimic');
			}
			return null;
		},
		onModifyMove(move) {
			if (move.type === 'Grass' && move.category !== 'Status') move.forceSTAB = true;
		},
	};
	a.steadybank = {
		...newAbility('steadybank', 36516),
		onSourceModifyDamage(damage, foe, user, move) {
			if (!user.isAlly(foe) && move.category !== 'Status' && foe.positiveBoosts()) return this.chainModify(0.85);
		},
	};
	a.tuskarmor = newAbility('tuskarmor', 36517);
	composeSelectedAbility(a, 'tuskarmor', ['battlearmor', 'sturdy'], true);
	a.lavareservoir = {
		...newAbility('lavareservoir', 36518),
		onSourceModifyDamage(damage, foe, user, move) {
			if (move.type === 'Water') return this.chainModify(0.5);
		},
		onAfterDamageApplied(damage, user, foe, move) {
			if (!foe || !hit(damage, foe, user, move) || move.type !== 'Water' || user.m.lavaTurn === this.turn) return;
			user.m.lavaTurn = this.turn;
			this.boost({ spa: 1 }, user, user, this.effect);
		},
	};
	a.monkeybusiness = {
		...newAbility('monkeybusiness', 36519),
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!hit(damage, foe, user, move) || user.item || !user.hasType(move.type) ||
				!['Grass', 'Fire', 'Water'].includes(move.type) || user.m.snatchEntry === user.previouslySwitchedIn) return;
			const item = foe.takeItem(user);
			if (!item) return;
			if (!user.setItem(item)) {
				foe.setItem(item);
				return;
			}
			user.m.snatchEntry = user.previouslySwitchedIn;
			this.add('-item', user, item, '[from] ability: Monkey Business', '[of] ' + foe.toString());
		},
	};
	a.gardengrace = {
		...a.flowerveil, ...newAbility('gardengrace', 36520),
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!hit(damage, foe, user, move) || move.type !== 'Fairy' ||
				user.m.gardenEntry === user.previouslySwitchedIn) return;
			user.m.gardenEntry = user.previouslySwitchedIn;
			for (const ally of user.alliesAndSelf()) this.heal(ally.baseMaxhp / 8, ally, user, this.effect);
		},
	};
	a.emergencyresponse = {
		...newAbility('emergencyresponse', 36521),
		onModifyPriority(priority, user, target, move) {
			if (move.flags.punch && move.category !== 'Status' && user.hp * 2 <= user.maxhp) return priority + 1;
		},
	};
	a.aevianmask = newAbility('aevianmask', 36522);
	composeSelectedAbility(a, 'aevianmask', ['dryskin', 'falsedevotion'], true);
	a.aeviandirge = {
		...a.venomcanticle, ...newAbility('aeviandirge', 36523),
		onSourceModifyDamage: a.punkrock.onSourceModifyDamage,
	};
	a.hallowedheart = {
		...newAbility('hallowedheart', 36542),
		flags: { breakable: 1 },
		onTryPrimaryHit(target, source, move) {
			if (!move || move.hit > 1 || move.category === 'Status' || !source || source.isAlly(target) ||
				this.effectState.memory !== move.type || !target.runImmunity(move)) return;
			const state = target.getMoveHitData(move) as { hallowed?: boolean };
			delete this.effectState.memory;
			this.add('-end', target, 'ability: Hallowed Heart');
			if (target.runEffectiveness(move) < 0) {
				this.add('-immune', target, '[from] ability: Hallowed Heart');
				return null;
			}
			state.hallowed = true;
		},
		onDamagingHit(damage, target, source, move) {
			if (damage <= 0 || !target.hp || target.isAlly(source) || move.category === 'Status' ||
				(target.getMoveHitData(move) as { hallowed?: boolean }).hallowed ||
				this.effectState.memory === move.type) return;
			if (this.effectState.memory) this.add('-end', target, 'ability: Hallowed Heart');
			this.effectState.memory = move.type;
			this.add('-start', target, 'ability: Hallowed Heart', move.type);
		},
		onAnyFaint(foe, source, effect) {
			const holder = this.effectState.target;
			if (!holder.hp || source !== holder || holder.isAlly(foe) || effect?.effectType !== 'Move' ||
				effect.category === 'Status') return;
			const move = effect as ActiveMove & { harvested?: boolean };
			if (move.harvested) return;
			const stats = ['atk', 'def', 'spa', 'spd', 'spe'] as const;
			const lowest = stats.reduce((low, stat) => foe.boosts[stat] < foe.boosts[low] ? stat : low);
			const boosts: SparseBoostsTable | null = foe.boosts[lowest] < 0 ? { [lowest]: 1 } :
				foe.status === 'tox' ? { def: 1, spd: 1 } :
				foe.status === 'brn' || foe.volatiles['confusion'] ? { atk: 1 } :
				foe.status === 'ptr' || foe.volatiles['curse'] ? { spa: 1 } :
				foe.status === 'par' || foe.status === 'frz' ? { spe: 1 } : null;
			if (!boosts) return;
			move.harvested = true;
			this.boost(boosts, holder, holder, this.effect);
		},
	};
	Object.assign(a.fortunatewing, refreshText.fortunatewing);
	a.timekeeper = {
		...a.oblivious, ...newAbility('timekeeper', 36524),
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (hit(damage, foe, user, move) && move.id === 'roaroftime' && foe.hp &&
				user.m.timeEntry !== user.previouslySwitchedIn) {
				user.m.timeEntry = user.previouslySwitchedIn;
				delete move.self;
				user.removeVolatile('mustrecharge');
			}
		},
	};
	a.spaceweaver = {
		...a.suctioncups, ...newAbility('spaceweaver', 36525),
		onModifyMove(move) {
			if (move.id === 'spacialrend') move.ignorePositiveDefensive = true;
		},
	};
	a.distortionlord = {
		...a.infiltrator, ...newAbility('distortionlord', 36526),
		onChargeMove(user, foe, move) {
			if (move.id !== 'shadowforce' || user.m.shadowEntry === user.previouslySwitchedIn) return;
			user.m.shadowEntry = user.previouslySwitchedIn;
			this.add('-activate', user, 'ability: Distortion Lord');
			return false;
		},
	};
	a.crescentmoon = { ...a.healer, ...newAbility('crescentmoon', 36527) };
	a.moonlessnight = {
		...a.earlybird, ...newAbility('moonlessnight', 36528),
		onModifyMove(move) {
			if (move.id === 'darkvoid') move.accuracy = 85;
		},
		onBasePower(bp, user, foe, move) {
			if (move.id === 'darkpulse' && foe.status === 'slp') return this.chainModify(1.2);
		},
	};
	composeSelectedAbility(a, 'streettyrant', ['intimidate', 'moldbreaker', 'shedskin'], true);
	for (const [id, text] of Object.entries(refreshText)) Object.assign(a[id as ID], text);
}
