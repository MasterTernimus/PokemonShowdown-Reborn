import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

const rules = ' Borrowed Voices requires both abilities on the chosen team. Each faint on either side adds a page. ' +
	'1: drain 1/8 of damage. 2: also take 15% less attack damage. 3: the next successful attack spends all three, ' +
	'gains 25% power and heals 1/4 HP. Hell’s Snipe gets five hits instead of the power bonus. ' +
	'Keep the last three distinct memories of the fallen across switches and spends. Highest base stat gives ' +
	'HP: heal 1/16 per turn, Atk/SpA: deal 15% more with that category, Def/SpD: take 15% less from it, Spe: +20% Speed. ' +
	'In doubles, focus the same foe with both roles to heal each by 1/8 once per turn. ' +
	'When one role falls, fill the book and heal the remaining role by 1/3 once.';
export const VoiceText = {
	patchworkheart: {
		name: 'Patchwork Heart', shortDesc: 'Opportunist. Takes 20% less from familiar attacks. Mimic becomes Stolen Identity.',
		desc: 'Opportunist. Remember opposing attacks that hit you. Repeats deal 20% less. ' +
			'Beside Crimson Scorpion, record its hits taken too and protect it by 10% against repeats. ' +
			'Mimic becomes Stolen Identity. Reconstruction steals boosts and borrows the target’s ability for three turns. ' +
			'After the last Scorpion falls, inherit Sniper and Long Reach.' + rules,
	},
	crimsonscorpion: {
		name: 'Crimson Scorpion', shortDesc: 'Sniper + Long Reach. Bug and Poison STAB. Pin Missile becomes Hell’s Snipe.',
		desc: 'Sniper and Long Reach. Bug and Poison STAB. +1 crit stage against foes that hurt an ally, ' +
			'plus one if they hit your active Patchwork Heart partner this turn. Once per entry, an ally dropping below ' +
			'half HP primes +1 priority on your next attack. Halve one lethal hit on your Heart partner per entry. ' +
			'Pin Missile becomes Hell’s Snipe. Reconstruction heals a Heart partner by 1/4 and other attacks add a 30 BP hit. ' +
			'After the last Heart falls, inherit its protection and Hell’s Snipe rises to 35 BP per hit.' + rules,
	},
};
type Memory = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
const stats: Memory[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
type RecordHit = { id: ID, ability?: ID };
type Book = {
	pages: number, memories: Memory[], record?: RecordHit, alone?: string, combo?: number,
};
type VoiceMove = ActiveMove & {
	voiceFinish?: boolean, voiceSpent?: boolean, voiceExtra?: boolean, voiceTarget?: Pokemon,
	voiceBlocked?: Pokemon[], voiceCopy?: ID, voicePriority?: boolean,
};
const heart = 'patchworkheart';
const claw = 'crimsonscorpion';
function selected(p: Pokemon) {
	return p.battle.toID(p.set.ability);
}
function book(side: Side) {
	const state = side as Side & { voices?: Book | null };
	if (state.voices === undefined) {
		const ids = side.pokemon.map(selected);
		state.voices = ids.includes(heart as ID) && ids.includes(claw as ID) ? { pages: 0, memories: [] } : null;
	}
	return state.voices;
}
function active(p: Pokemon, id: string) {
	return p.hp && p.ability === id && !p.ignoringAbility();
}
function partner(p: Pokemon, id: string) {
	if (p.battle.gameType === 'doubles' && book(p.side)) return p.allies().find(a => active(a, id));
}
function heal(p: Pokemon, denominator: number) {
	const hp = Math.floor(p.baseMaxhp / denominator);
	if (p.isActive) p.battle.heal(hp, p, p, p.getAbility());
	else p.heal(hp, p, p.getAbility());
}
function show(p: Pokemon) {
	const b = book(p.side);
	if (!p.hp || !p.isActive || !(active(p, heart) || active(p, claw))) return;
	if (!b && !p.m.voiceQuick) return;
	const ability = p.volatiles.borrowedtalent?.talent;
	p.battle.add('-start', p, 'Borrowed Voices', '[silent]', '[role] ' + p.ability,
		'[pages] ' + String(b?.pages ?? -1), '[echoes] ' + (b?.memories.join(',') || 'none'),
		'[alone] ' + (b?.alone || 'none'), '[stored] ' + (b?.record?.id || 'none'),
		'[quick] ' + (p.m.voiceQuick ? '1' : '0'), '[talent] ' + (ability || 'none'));
}
function display(side: Side) {
	for (const p of side.active) if (p) show(p);
}
function rememberable(p: Pokemon) {
	const a = p.getAbility();
	return a.id !== 'noability' && a.id !== heart && a.id !== claw && !a.flags.notrace && !a.flags.cantsuppress ?
		a.id : undefined;
}
export function stolenAttack(p: Pokemon) {
	return p.ability === heart && !p.ignoringAbility() ? book(p.side)?.record : undefined;
}
export function reconstructed(p: Pokemon) {
	return book(p.side)?.pages === 3;
}
export function loneVoice(p: Pokemon) {
	return book(p.side)?.alone === p.ability;
}

// Track resolved enemy hits, never a selection, status move, missed attack or friendly fire.
export function recordVoiceAttack(user: Pokemon, target: Pokemon, move: VoiceMove) {
	if (move.category === 'Status' || user.isAlly(target) || move.voiceExtra) return;
	const battle = user.battle;
	if (battle.sides.some(s => book(s))) {
		const base = battle.dex.moves.get(move.id);
		if (!move.isZ && !move.isMax && !move.ohko && !move.flags.futuremove && !move.flags.megasignature &&
			!move.flags.failmimic && !move.voiceCopy && base.category !== 'Status' && base.name === move.name &&
			!base.damage && !base.damageCallback &&
			!['struggle', 'chatter', 'mimic', 'stolenidentity', 'hellssnipe'].includes(move.id)) {
			user.m.voiceAttack = move.id;
		}
	}
	for (const owner of target.alliesAndSelf()) {
		if (owner === target || !active(owner, claw)) continue;
		const attackers: Pokemon[] = owner.m.voiceThreats ||= [];
		if (!attackers.includes(user)) attackers.push(user);
		if (active(target, heart) && book(owner.side)) {
			if (owner.m.voiceThreatTurn !== battle.turn) owner.m.voiceHeartThreats = [];
			owner.m.voiceThreatTurn = battle.turn;
			if (!owner.m.voiceHeartThreats.includes(user)) owner.m.voiceHeartThreats.push(user);
		}
	}
}

export function voiceFaint(fallen: Pokemon) {
	for (const side of fallen.battle.sides) {
		const b = book(side);
		if (!b) continue;
		b.pages = Math.min(3, b.pages + 1);
		const base = fallen.species.baseStats;
		const stat = stats.reduce((best, key) => base[key] > base[best] ? key : best);
		if (!b.memories.includes(stat)) {
			b.memories.push(stat);
			if (b.memories.length > 3) b.memories.shift();
		}
		if (fallen.m.voiceAttack) b.record = { id: fallen.m.voiceAttack, ability: rememberable(fallen) };
		if (!b.alone && fallen.side === side && [heart, claw].includes(selected(fallen))) {
			const living = side.pokemon.filter(p => p.hp && !p.fainted);
			const survivor = selected(fallen) === heart ? claw : heart;
			const remaining = living.filter(p => selected(p) === survivor);
			if (remaining.length && !living.some(p => selected(p) === selected(fallen))) {
				b.alone = survivor;
				b.pages = 3;
				fallen.battle.add('-message', 'The voices grew quiet. One promise remained.');
				for (const p of remaining) {
					p.m.voiceInherited = true;
					if (survivor === claw) {
						p.m.voiceHits = [...new Set([...(p.m.voiceHits || []), ...(fallen.m.voiceHits || [])])];
					}
					heal(p, 3);
				}
			}
		}
		display(side);
	}
}
export const VoiceConditions: ConditionDataTable = {
	borrowedtalent: {
		name: 'Borrowed Talent', noCopy: true, duration: 3,
		onEnd(p) {
			const { talent, talentState } = this.effectState;
			delete this.effectState.talent;
			if (talent) this.singleEvent('End', this.dex.abilities.get(talent), talentState, p);
			show(p);
		},
	},
};
function finish(user: Pokemon, foe: Pokemon, move: VoiceMove, b: Book) {
	if (!move.voiceFinish || move.voiceSpent || b.pages !== 3) return;
	move.voiceSpent = true;
	b.pages = 0;
	const battle = user.battle;
	battle.add('-activate', user, 'Reconstruction');
	heal(user, 4);
	if (user.ability === heart) {
		const boosts: SparseBoostsTable = {};
		for (const key of Object.keys(foe.boosts) as BoostID[]) {
			if (foe.boosts[key] > 0) boosts[key] = foe.boosts[key];
		}
		if (Object.keys(boosts).length) {
			foe.setBoost(Object.fromEntries(Object.keys(boosts).map(k => [k, 0])));
			battle.add('-clearpositiveboost', foe, user, '[from] ability: Patchwork Heart');
			battle.boost(boosts, user, user, user.getAbility());
		}
		const id = rememberable(foe);
		if (id) {
			user.removeVolatile('borrowedtalent');
			if (user.addVolatile('borrowedtalent', user)) {
				const state = user.volatiles.borrowedtalent;
				state.talent = id;
				state.talentState = battle.initEffectState({ id, target: user });
				battle.singleEvent('Start', battle.dex.abilities.get(id), state.talentState, user, foe);
			}
		}
	} else {
		const ally = user.side.pokemon.find(p => p.hp && selected(p) === heart);
		if (ally) heal(ally, 4);
		if (move.name !== 'Hell’s Snipe') move.voiceTarget = foe;
	}
	display(user.side);
}

function follow(user: Pokemon, foe: Pokemon, b: Book) {
	if (user.battle.gameType !== 'doubles' || b.combo === user.battle.turn) return;
	const other = partner(user, user.ability === heart ? claw : heart);
	if (!other) return;
	if (user.m.voiceTurn !== user.battle.turn) user.m.voiceTargets = [];
	user.m.voiceTurn = user.battle.turn;
	if (!user.m.voiceTargets.includes(foe)) user.m.voiceTargets.push(foe);
	if (other.m.voiceTurn !== user.battle.turn || !other.m.voiceTargets?.includes(foe)) return;
	b.combo = user.battle.turn;
	user.battle.add('-message', 'Their voices joined together!');
	heal(user, 8);
	heal(other, 8);
}
function record(p: Pokemon, move: VoiceMove) {
	const hits: ID[] = p.m.voiceHits ||= [];
	if (!hits.includes(move.id)) hits.push(move.id);
}

const shared: AbilityDataTable[ID] = {
	name: 'Borrowed Voices', num: -1, flags: {}, rating: 0,
	onEnd(p) {
		p.removeVolatile('borrowedtalent');
		if (book(p.side) || p.m.voiceQuick) this.add('-end', p, 'Borrowed Voices', '[silent]');
		delete p.m.voiceQuick;
	},
	onModifyMove(move: VoiceMove, p) {
		if (p.ability === claw || loneVoice(p)) delete move.flags.contact;
		if (move.category === 'Status' || move.voiceExtra || move.ohko || move.flags.futuremove) return;
		if (reconstructed(p)) move.voiceFinish = true;
		if (p.ability === claw && ['Bug', 'Poison'].includes(move.type)) move.forceSTAB = true;
	},
	onModifySpe(spe, p) {
		if (book(p.side)?.memories.includes('spe')) return this.chainModify(1.2);
	},
	onResidual(p) {
		if (p.hp && book(p.side)?.memories.includes('hp')) heal(p, 16);
	},
	onModifyDamage(damage, user, foe, move: VoiceMove) {
		if (user.isAlly(foe)) return;
		if ((user.ability === claw || loneVoice(user)) && foe.getMoveHitData(move).crit) this.chainModify(1.5);
		const b = book(user.side);
		if (!b) return;
		if (b.memories.includes(move.category === 'Physical' ? 'atk' : 'spa')) this.chainModify(1.15);
		if (move.voiceFinish && move.name !== 'Hell’s Snipe') this.chainModify(1.25);
	},
	onSourceModifyDamage(damage, foe, p, move: VoiceMove) {
		if (p.isAlly(foe)) return;
		const b = book(p.side);
		if (b?.memories.includes(move.category === 'Physical' ? 'def' : 'spd')) this.chainModify(0.85);
		if (b && b.pages >= 2) this.chainModify(0.85);
		const own = p.ability === heart || loneVoice(p);
		const reader = own ? p : partner(p, heart);
		if (!reader) return;
		if ((move.hit || 1) === 1 && reader.m.voiceHits?.includes(move.id)) (move.voiceBlocked ||= []).push(p);
		if (move.voiceBlocked?.includes(p)) this.chainModify(own ? 0.8 : 0.9);
	},
	onAfterDamageApplied(damage, p, foe, effect) {
		if (!damage || !foe || p.isAlly(foe) || effect.effectType !== 'Move' || effect.category === 'Status') return;
		if (p.ability === heart || loneVoice(p)) record(p, effect);
		if (p.ability === claw) {
			const reader = partner(p, heart);
			if (reader) record(reader, effect);
		}
	},
	onSourceAfterDamageApplied(damage, foe, user, move: VoiceMove) {
		if (!damage || !user.hp || user.isAlly(foe) || move.effectType !== 'Move' || move.category === 'Status') return;
		const b = book(user.side);
		if (!b) return;
		if (b.pages || move.voiceSpent) this.heal(damage / 8, user, user, this.effect);
		if (move.voiceExtra) return;
		follow(user, foe, b);
		finish(user, foe, move, b);
	},
};

export function installVoices(a: AbilityDataTable) {
	a.patchworkheart = {
		...a.opportunist, ...shared, ...VoiceText.patchworkheart, num: 34301, rating: 4,
		// Opportunist's onAnySwitchIn suppresses the engine's usual onStart fallback.
		onSwitchIn(p) {
			a.patchworkheart.onStart!.call(this, p);
		},
		onStart(p) {
			if (loneVoice(p)) a.sniper.onStart!.call(this, p);
			show(p);
		},
		onResidual(p) {
			a.opportunist.onResidual?.call(this, p);
			shared.onResidual!.call(this, p);
		},
	};
	a.crimsonscorpion = {
		...shared, ...VoiceText.crimsonscorpion, num: 34302, rating: 4,
		onStart(p) {
			a.sniper.onStart!.call(this, p);
			show(p);
		},
		onModifyCritRatio(ratio, p, target) {
			if (p.m.voiceThreats?.includes(target)) ratio++;
			if (partner(p, heart) && p.m.voiceThreatTurn === this.turn && p.m.voiceHeartThreats?.includes(target)) ratio++;
			return ratio;
		},
		onModifyPriority(priority, p, target, move) {
			if (p.m.voiceQuick && move.category !== 'Status') {
				(move as VoiceMove).voicePriority = true;
				return priority + 1;
			}
		},
		onBeforeMove(p, target, move: VoiceMove) {
			// A hit after queue ordering must not consume priority on an already queued attack.
			if (p.m.voiceQuick && move.voicePriority) {
				delete p.m.voiceQuick;
				if (book(p.side)) show(p);
				else this.add('-end', p, 'Borrowed Voices', '[silent]');
			}
		},
		onAllyDamage(damage, ally, source, effect) {
			const p = this.effectState.target as Pokemon;
			if (!source || p === ally || p.isAlly(source) || effect.effectType !== 'Move') return;
			if (damage >= ally.hp && !this.effectState.saved && partner(p, heart) === ally) {
				this.effectState.saved = true;
				this.add('-activate', p, 'ability: Crimson Scorpion');
				damage = Math.max(1, Math.floor(damage / 2));
			}
			if (!this.effectState.quick && ally.hp * 2 >= ally.maxhp && (ally.hp - damage) * 2 < ally.maxhp) {
				p.m.voiceQuick = this.effectState.quick = true;
				show(p);
			}
			return damage;
		},
		onAnyAfterAttackResolved(user, target, move: VoiceMove) {
			const foe = move?.voiceTarget;
			if (!foe || this.effectState.target !== user || !user.hp || !user.isActive || !foe.hp || !foe.isActive) return;
			delete move.voiceTarget;
			const followUp = this.dex.getActiveMove('hellssnipe') as VoiceMove;
			followUp.multihit = undefined;
			followUp.voiceExtra = true;
			followUp.onModifyMove?.call(this, followUp, user, foe);
			followUp.onModifyMove = undefined;
			const original = user.lastMoveUsed;
			const previous = this.activeTarget;
			this.actions.useMove(followUp, user, { target: foe, sourceEffect: this.effect });
			user.lastMoveUsed = original;
			this.setActiveMove(move, user, previous);
		},
	};
}
