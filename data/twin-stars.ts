import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

export const StarText = {
	chasingstars: {
		name: 'Chasing Stars',
		shortDesc: 'Competitive and sound STAB. First sound hit starts 3 turns of team protection.',
		desc: 'Competitive. Sound attacks gain STAB. The first sound hit each entry starts Spotlight for 3 turns. ' +
			'Your side takes 15% less attack damage, or 20% less alongside Cold Read. Alluring Voice becomes Shining Dream. ' +
			'Once per battle, losing an ally heals you by 1/4 and renews Spotlight. Losing Cold Read also grants +1 Sp. Atk. ' +
			'With Cold Read, starting Spotlight marks the last attacker. Spending a Black Star heals you by 1/8 and extends Spotlight once.',
	},
	coldread: {
		name: 'Cold Read',
		shortDesc: 'Infiltrator. Resist repeats by 25%. Mark ally killers. Black Star hits heal 1/6 HP.',
		desc: 'Infiltrator. Record the last attack to damage your side. You take 25% less from that foe repeating it. ' +
			'Foes that KO allies get a Black Star for 3 turns. Hit a marked foe to ignore defensive boosts and heal 1/6 HP. ' +
			'Psychic becomes Final Scene. It lowers the recorded attacker\'s higher offense and disables the recorded move for 2 turns on a Black Star. ' +
			'If Chasing Stars falls, your next Final Scene gains 30% power and always crits. Either Black Star user can spend the mark.',
	},
	perfectidol: {
		name: 'Perfect Idol',
		shortDesc: 'Dazzling + Wonder Skin. Sound STAB. First sound hit marks a foe. Its next attack deals 35% less.',
		desc: 'Dazzling + Wonder Skin. Status moves that check accuracy have 50% accuracy and fail on Rainbow. Damaging sound moves gain STAB. First sound hit per entry marks a foe for 3 turns. Its next attack deals 35% less to the first target and heals them by 1/8 HP. Delcatty also cures status. With both stars active, this covers the whole side. Spent White Stars turn black with a Final Cut or Cold Read partner, even on the bench. If that partner falls, the next star covers the whole side. Alluring Voice becomes Starlit Lie.',
	},
	finalcut: {
		name: 'Final Cut',
		shortDesc: 'Infiltrator. Mark foes that hit you, boost or KO an ally. Strike for +35% through boosts and heal.',
		desc: 'Infiltrator. Once per foe per entry, mark foes that damage you directly, raise stats or KO an ally. For 3 turns, your next attack on that foe ignores defensive boosts, gains 35% power and heals you and a Perfect Idol partner by 1/8 HP each. Once per entry, spending a Black Star gives that foe a White Star if your partner is alive, even on the bench. Spent White Stars can mark again. Spending a star heals Chasing Stars and extends Spotlight once. Dark Pulse becomes Curtain Fall.',
	},
};

function partner(user: Pokemon, ability: string) {
	return user.side.pokemon.find(p =>
		p !== user && p.hp && p.ability === ability && (!p.isActive || !p.ignoringAbility()));
}

function mark(foe: Pokemon, user: Pokemon, fromWhite = false) {
	if (!foe.hp || !foe.isActive || foe.isAlly(user) || foe.volatiles.blackstar) return;
	const marked: Pokemon[] = user.m.blackStars ||= [];
	const seen = marked.includes(foe);
	if (seen && !fromWhite) return;
	if (foe.addVolatile('blackstar', user, user.battle.dex.abilities.get('finalcut')) && !seen) marked.push(foe);
}

// Record the attacker as well as the move. A switch or a different opponent breaks a read.
export function recordStarAttack(source: Pokemon, target: Pokemon, move: StarMove) {
	if (move.category === 'Status' || source.isAlly(target)) return;
	for (const reader of target.side.pokemon) {
		if (reader.ability !== 'coldread' || !reader.hp || (reader.isActive && reader.ignoringAbility())) continue;
		if (!recorded(reader, source) || reader.m.starRead.id !== move.id) (move.newReads ||= []).push(reader);
		reader.m.starRead = { source, id: move.id, entry: source.m.ultraRivalryEntryToken };
	}
}

function recorded(reader: Pokemon, foe: Pokemon) {
	const last = reader.m.starRead;
	return last && last.source === foe && last.entry === foe.m.ultraRivalryEntryToken;
}

function restoreStar(user: Pokemon, source: Pokemon, divisor: number, ability: Ability) {
	if (!user.hp) return;
	if (user.isActive) user.battle.heal(user.baseMaxhp / divisor, user, source, ability);
	else user.heal(Math.floor(user.baseMaxhp / divisor), source, ability);
}

function showSpotlight(side: Side) {
	const state = side.sideConditions.starspotlight;
	side.battle.add('-sidestart', side, 'Star Spotlight', `[turns] ${state.duration}`, '[silent]');
}

function spotlight(user: Pokemon) {
	const side = user.side;
	const state = side.sideConditions.starspotlight;
	if (state) {
		state.duration = Math.max(3, state.duration || 0);
		showSpotlight(side);
	} else {
		side.addSideCondition('starspotlight', user, user.battle.dex.abilities.get('chasingstars'));
	}
	const reader = partner(user, 'coldread');
	const attacker = reader?.m.starRead?.source;
	if (reader && attacker && recorded(reader, attacker)) mark(attacker, reader, true);
}

function clearDrops(user: Pokemon, ability: string) {
	if (!Object.values(user.boosts).some(stage => stage < 0)) return;
	for (const stat of Object.keys(user.boosts) as BoostID[]) {
		if (user.boosts[stat] < 0) user.boosts[stat] = 0;
	}
	user.battle.add('-clearnegativeboost', user, '[from] ability: ' + ability);
}

function spendStar(user: Pokemon, foe: Pokemon, move: StarMove, cold: boolean) {
	if (foe.volatiles.blackstar?.source?.side !== user.side || move.blackTargets?.includes(foe)) return;
	(move.blackTargets ||= []).push(foe);
	foe.removeVolatile('blackstar');
	const ability = user.battle.dex.abilities.get(cold ? 'coldread' : 'finalcut');
	restoreStar(user, user, cold ? 6 : 8, ability);
	const idol = partner(user, 'perfectidol');
	if (idol) {
		restoreStar(idol, user, 8, ability);
		if (foe.hp && !foe.volatiles.whitestar && user.m.returnedStarEntry !== user.m.ultraRivalryEntryToken &&
			foe.addVolatile('whitestar', idol, user.battle.dex.abilities.get('perfectidol'))) {
			user.m.returnedStarEntry = user.m.ultraRivalryEntryToken;
		}
	}
	const singer = partner(user, 'chasingstars');
	if (singer) {
		restoreStar(singer, user, 8, ability);
		const state = user.side.sideConditions.starspotlight;
		if (state && !state.extended) {
			state.extended = true;
			state.duration = (state.duration || 0) + 1;
			showSpotlight(user.side);
		}
	}
}

// A knockout in singles happens before the replacement enters. Keep the mark on the attacker.
export function starFaint(fallen: Pokemon, source: Pokemon | null, effect: Effect | null) {
	const reader = partner(fallen, 'coldread');
	const singer = partner(fallen, 'chasingstars');
	const firstLoss = singer && !singer.m.encoreUsed;
	if (firstLoss && singer) {
		singer.m.encoreUsed = true;
		restoreStar(singer, singer, 4, singer.battle.dex.abilities.get('chasingstars'));
		spotlight(singer);
	}
	if (singer && fallen.ability === 'coldread' && !fallen.ignoringAbility()) {
		if (!firstLoss) spotlight(singer);
		if (singer.isActive) singer.battle.boost({ spa: 1 }, singer, singer, singer.getAbility());
		else singer.m.encoreBoost = true;
	}
	if (reader && fallen.ability === 'chasingstars' && !fallen.ignoringAbility()) {
		reader.m.finalSceneReady = true;
		if (reader.isActive) reader.addVolatile('lastscene', reader, reader.getAbility());
	}
	if (fallen.ability === 'finalcut' && !fallen.ignoringAbility()) {
		const idol = partner(fallen, 'perfectidol');
		if (idol) idol.m.sharedStar = true;
	}
	if (source && effect?.effectType === 'Move' && effect.category !== 'Status' && !source.isAlly(fallen)) {
		const director = partner(fallen, 'finalcut');
		if (director) mark(source, director);
		if (reader) mark(source, reader, true);
	}
}

type StarMove = ActiveMove & {
	newReads?: Pokemon[], whiteTarget?: Pokemon, whiteTargets?: Pokemon[], blackTargets?: Pokemon[],
};

export function hasBlackStar(user: Pokemon, target: Pokemon, move: StarMove) {
	return move.blackTargets?.includes(target) || (target.volatiles.blackstar?.source?.side === user.side &&
		user.hasAbility(['finalcut', 'coldread']));
}

export const StarConditions: ConditionDataTable = {
	starspotlight: {
		name: 'Star Spotlight', duration: 3,
		onSideStart(side) {
			showSpotlight(side);
		},
		onAnyModifyDamage(damage, source, target, move) {
			if (target.side !== this.effectState.target || target.isAlly(source) || move.category === 'Status') return;
			const active = target.side.active;
			const both = active.some(p => p?.hp && p.hasAbility('chasingstars')) &&
				active.some(p => p?.hp && p.hasAbility('coldread'));
			return this.chainModify(both ? 0.8 : 0.85);
		},
		onSideResidualOrder: 26,
		onSideEnd(side) {
			this.add('-sideend', side, 'Star Spotlight', '[silent]');
		},
	},
	lastscene: {
		name: 'Last Scene', noCopy: true,
		onStart(user) { this.add('-start', user, 'Last Scene', '[silent]'); },
		onEnd(user) { this.add('-end', user, 'Last Scene', '[silent]'); },
	},
	whitestar: {
		name: 'White Star', noCopy: true, duration: 3,
		onStart(foe, user) {
			this.effectState.shared = !!user.m.sharedStar || (user.isActive && user.hp > 0 &&
				user.side.active.some(p => p?.hp && p !== user && p.hasAbility('finalcut')));
			delete user.m.sharedStar;
			this.add('-start', foe, 'White Star', '[silent]');
		},
		onModifyDamage(damage, foe, target, move: StarMove) {
			const state = this.effectState;
			if (target.side !== state.source.side || move.category === 'Status') return;
			// Spread damage is calculated for all targets before any healing callbacks run.
			if (!state.shared && (move.whiteTarget ??= target) !== target) return;
			return this.chainModify(0.65);
		},
		onSourceAfterDamageApplied(damage, target, foe, move: StarMove) {
			const state = this.effectState;
			if (!damage || target.side !== state.source.side || move.effectType !== 'Move' || move.category === 'Status' ||
				move.whiteTargets?.includes(target) || (!state.shared && (move.whiteTarget ??= target) !== target)) return;
			(move.whiteTargets ||= []).push(target);
			if (!target.hp) return;
			this.heal(target.baseMaxhp / 8, target, state.source, this.dex.abilities.get('perfectidol'));
			if (state.source.species.id === 'delcatty' && target.status) target.cureStatus();
		},
		onAnyAfterAttackResolved(foe, target, move: StarMove) {
			if (this.effectState.target !== foe || !move?.whiteTargets?.length) return;
			const user = this.effectState.source;
			foe.removeVolatile('whitestar');
			const director = partner(user, 'finalcut') || partner(user, 'coldread');
			if (director) mark(foe, director, true);
		},
		onEnd(foe) { this.add('-end', foe, 'White Star', '[silent]'); },
	},
	blackstar: {
		name: 'Black Star', noCopy: true, duration: 3,
		onStart(foe) { this.add('-start', foe, 'Black Star', '[silent]'); },
		onEnd(foe) { this.add('-end', foe, 'Black Star', '[silent]'); },
	},
};

export function installStars(abilities: AbilityDataTable) {
	abilities.chasingstars = {
		...abilities.competitive, ...StarText.chasingstars, num: 34381, rating: 4,
		onStart(user) {
			if (!user.m.encoreBoost) return;
			delete user.m.encoreBoost;
			this.boost({ spa: 1 }, user, user, this.effect);
		},
		onModifyMove(move) {
			if (move.flags.sound && move.category !== 'Status') move.forceSTAB = true;
		},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!damage || !user.hp || user.isAlly(foe) || move.effectType !== 'Move' ||
				!move.flags.sound || move.category === 'Status') return;
			if (user.m.starLightEntry !== user.m.ultraRivalryEntryToken) {
				user.m.starLightEntry = user.m.ultraRivalryEntryToken;
				spotlight(user);
			}
			if (move.name !== 'Shining Dream') return;
			clearDrops(user, 'Chasing Stars');
			const state = user.side.sideConditions.starspotlight;
			if (!state || state.cured || !user.side.pokemon.some(p => p.hp && p.status)) return;
			state.cured = true;
			for (const ally of user.side.pokemon) {
				if (ally.hp && ally.status) ally.cureStatus(!ally.isActive);
			}
			this.add('-message', 'Shining Dream cured the team under Spotlight!');
		},
	};
	abilities.coldread = {
		...abilities.infiltrator, ...StarText.coldread, num: 34382, rating: 4,
		onStart(user) {
			if (user.m.finalSceneReady) user.addVolatile('lastscene', user, this.effect);
		},
		onModifyMove(move, user) {
			move.infiltrates = true;
			if (!user.m.finalSceneReady || move.name !== 'Final Scene') return;
			delete user.m.finalSceneReady;
			user.removeVolatile('lastscene');
			move.basePower = Math.round(move.basePower * 1.3);
			move.willCrit = true;
		},
		onSourceModifyDamage(damage, foe, user, move: StarMove) {
			if (recorded(user, foe) && user.m.starRead.id === move.id && !move.newReads?.includes(user)) {
				if (!move.hit || move.hit === 1) this.add('-activate', user, 'ability: Cold Read', move.name);
				return this.chainModify(0.75);
			}
		},
		onSourceAfterDamageApplied(damage, foe, user, move: StarMove) {
			if (!damage || move.effectType !== 'Move' || move.category === 'Status' || user.isAlly(foe)) return;
			const marked = foe.volatiles.blackstar?.source?.side === user.side;
			if (marked) spendStar(user, foe, move, true);
			if (!foe.hp || move.name !== 'Final Scene' || !recorded(user, foe)) return;
			const stat = foe.getStat('atk') >= foe.getStat('spa') ? 'atk' : 'spa';
			this.boost({ [stat]: -1 }, foe, user, move);
			if (marked) foe.addVolatile('disable', user, this.effect);
		},
	};
	abilities.perfectidol = {
		...abilities.wonderskin, ...abilities.dazzling, ...StarText.perfectidol, num: 34206, rating: 4,
		onModifyMove(move) {
			if (move.flags.sound && move.category !== 'Status') move.forceSTAB = true;
		},
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (!damage || !foe.hp || user.isAlly(foe) || move.effectType !== 'Move' ||
				!move.flags.sound || move.category === 'Status') return;
			if (!user.m.whiteStarUsed && !foe.volatiles.whitestar && foe.addVolatile('whitestar', user, this.effect)) {
				user.m.whiteStarUsed = true;
			}
			if (move.name !== 'Starlit Lie' || foe.volatiles.whitestar?.source?.side !== user.side) return;
			clearDrops(user, 'Perfect Idol');
		},
	};
	abilities.finalcut = {
		...abilities.infiltrator, ...StarText.finalcut, num: 34207, rating: 4,
		onAfterDamageApplied(damage, user, foe, effect) {
			if (damage > 0 && user.hp && foe && effect?.effectType === 'Move' && effect.category !== 'Status') {
				mark(foe, user);
			}
		},
		onFoeAfterEachBoost(boost, foe) {
			if (Object.values(boost).some(stage => stage > 0)) mark(foe, this.effectState.target);
		},
		onBasePower(power, user, foe, move: StarMove) {
			if (hasBlackStar(user, foe, move)) return this.chainModify(1.35);
		},
		onSourceAfterDamageApplied(damage, foe, user, move: StarMove) {
			if (!damage || move.effectType !== 'Move' || move.category === 'Status' ||
				foe.volatiles.blackstar?.source?.side !== user.side) return;
			spendStar(user, foe, move, false);
			if (move.name !== 'Curtain Fall' || !foe.hp) return;
			const stat = (Object.keys(foe.boosts) as BoostID[]).reduce((a, b) => foe.boosts[a] >= foe.boosts[b] ? a : b);
			if (foe.boosts[stat] > 0) {
				foe.boosts[stat] = 0;
				this.add('-setboost', foe, stat, 0, '[from] move: Curtain Fall');
			}
		},
	};
}
