import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

import { extend } from './pride-if';

const rules = ' Bring both to share a book. Each faint adds a page, even while benched. ' +
	'At 1, drain 1/16 of damage. At 2, also take 10% less attack damage. ' +
	'At 3, the next hit spends all pages and heals the user by 1/8 instead of draining. It gains 25% power except for Hell’s Snipe. ' +
	'Keep three different Memories based on fallen Pokémon’s highest base stats. HP cuts damage by 10% at half HP or less. ' +
	'Speed gives +20%. Atk or SpA adds 15% damage and Def or SpD cuts 15% in that category. ' +
	'Only the strongest book, Memory or repeat reduction applies. In doubles, hit the same foe for +1 crit stage on the second partner’s attack. ' +
	'Losing the last partner fills the book once. New World stores four Memories and two attacks. First faint gives two pages and first Reconstruction keeps one.';
export const VoiceText = {
	patchworkheart: {
		name: 'Patchwork Heart', shortDesc: 'Repeated attacks deal 20% less. Mimic copies a fallen Pokémon’s attack.',
		desc: 'Remember attacks that hit you or your active Crimson Scorpion partner. Repeats deal 20% less to you and 10% less to them. ' +
			'Mimic becomes Stolen Identity, copying the latest eligible attack recorded on a faint. ' +
			'Reconstruction steals boosts and borrows the target’s ability for three turns. If the last Scorpion falls, inherit Sniper and Long Reach.' + rules,
	},
	crimsonscorpion: {
		name: 'Crimson Scorpion', shortDesc: 'Sniper + Long Reach. Bug and Poison STAB. Pin Missile becomes Hell’s Snipe.',
		desc: 'Sniper and Long Reach. Bug and Poison STAB. Once per entry, an ally dropping below ' +
			'half HP primes +1 priority on your next attack. Halve one lethal hit on your Heart partner per entry. ' +
			'In New World, a living Heart prevents grounded Speed loss. Crit items do not stack with the partner bonus. ' +
			'Pin Missile becomes Hell’s Snipe. Reconstruction fires five shots instead of three or adds a 30 BP shot to other attacks. ' +
			'After the last Heart falls, inherit its protection against repeated attacks.' + rules,
	},
};
type Memory = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
const stats: Memory[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
type RecordHit = { id: ID, species: ID, ability?: ID };
type Book = {
	pages: number, memories: Memory[], record?: RecordHit, previous?: RecordHit, alone?: string,
	opened?: boolean, saved?: boolean, permanent?: Memory,
};
type VoiceMove = ActiveMove & {
	voiceFinish?: boolean, voiceSpent?: boolean, voiceExtra?: boolean, voiceTarget?: Pokemon,
	voiceBlocked?: Pokemon[], voiceCopy?: ID, voicePriority?: boolean,
};
const heart = 'patchworkheart';
const claw = 'crimsonscorpion';
export const voiceSummaries: Record<string, string> = {
	cursedmarionette: 'Patchwork Heart + Misaligned Stars. Curses foes and deals 30% more to them.',
	silkendecoy: 'Crimson Scorpion + Swarm + Self Sufficient. Other faints renew the cocoon.',
	venombastion: 'Crimson Scorpion + Stamina. Poison or Steel hits can block a poisoned foe’s healing.',
};
const roles: Record<string, string> = { cursedmarionette: heart, silkendecoy: claw, venombastion: claw };
export function voiceRole(id: string) {
	return roles[id] || id;
}
function selected(p: Pokemon) {
	const equipped = voiceRole(p.battle.toID(p.set.ability));
	return equipped === heart || equipped === claw ? equipped : voiceRole(p.baseAbility);
}
function book(side: Side) {
	const state = side as Side & { voices?: Book | null };
	if (!state.voices) {
		const ids = side.pokemon.map(selected);
		state.voices = ids.includes(heart as ID) && ids.includes(claw as ID) ? { pages: 0, memories: [] } : null;
	}
	return state.voices;
}
function active(p: Pokemon, id: string) {
	return p.hp && voiceRole(p.ability) === id && !p.ignoringAbility();
}
function partner(p: Pokemon, id: string) {
	if (p.battle.gameType === 'doubles' && book(p.side)) return p.allies().find(a => active(a, id));
}
// While disguised, keep both the role and its battle feedback on the owner's channel.
function voiceLog(p: Pokemon, parts: (string | Pokemon)[], other?: Pokemon) {
	if (p.illusion || other?.illusion) p.battle.addSplit(p.side.id, parts);
	else p.battle.add(...parts);
}
export function showVoices(p: Pokemon) {
	if (!p.hp || !p.isActive || !(active(p, heart) || active(p, claw))) return;
	const b = book(p.side);
	if (!b && !p.m.voiceQuick) return;
	const ability = p.volatiles.borrowedtalent?.talent;
	voiceLog(p, ['-start', p, 'Borrowed Voices', '[silent]', '[role] ' + voiceRole(p.ability),
		'[pages] ' + String(b?.pages ?? -1), '[echoes] ' + (b?.memories.join(',') || 'none'),
		'[alone] ' + (b?.alone || 'none'), '[stored] ' + (b?.record?.id || 'none'),
		'[origin] ' + (b?.record?.species || 'none'), '[quick] ' + (p.m.voiceQuick ? '1' : '0'),
		'[talent] ' + (ability || 'none'), '[until] ' + (p.volatiles.borrowedtalent?.until || 0)]);
}
function display(side: Side) {
	for (const p of side.active) if (p) showVoices(p);
}
function rememberable(p: Pokemon) {
	const a = p.getAbility();
	return a.id !== 'noability' && voiceRole(a.id) !== heart && voiceRole(a.id) !== claw &&
		!a.flags.notrace && !a.flags.cantsuppress ?
		a.id : undefined;
}
export function protectsVoiceSpeed(p: Pokemon) {
	return active(p, claw) && !!book(p.side) && p.side.pokemon.some(q => q.hp && selected(q) === heart);
}
export function stolenAttack(p: Pokemon): RecordHit | undefined {
	if (voiceRole(p.ability) !== heart || p.ignoringAbility()) return;
	return p.m.voiceSelection || book(p.side)?.record;
}
export function voiceChoices(p: Pokemon) {
	if (!p.battle.field.isTerrain('newworldterrain') || !stolenAttack(p)) return;
	const b = book(p.side);
	if (b?.previous && b.record) return [b.record, b.previous];
}
export function reconstructed(p: Pokemon) {
	return book(p.side)?.pages === 3;
}
export function loneVoice(p: Pokemon) {
	return book(p.side)?.alone === voiceRole(p.ability);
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
}

export function voiceFaint(fallen: Pokemon) {
	for (const side of fallen.battle.sides) {
		const b = book(side);
		if (!b) continue;
		const world = fallen.battle.field.isTerrain('newworldterrain');
		b.pages = Math.min(3, b.pages + (world && !b.opened ? 2 : 1));
		b.opened = true;
		const base = fallen.species.baseStats;
		const stat = stats.reduce((best, key) => base[key] > base[best] ? key : best);
		if (!b.memories.includes(stat)) {
			b.memories.push(stat);
			while (b.memories.length > (world ? 4 : 3)) {
				b.memories.splice(b.memories[0] === b.permanent ? 1 : 0, 1);
			}
		}
		if (fallen.m.voiceAttack) {
			if (!world) delete b.previous;
			else if (b.record?.id !== fallen.m.voiceAttack) b.previous = b.record;
			b.record = {
				id: fallen.m.voiceAttack, species: (fallen.illusion || fallen).species.id, ability: rememberable(fallen),
			};
		}
		if (!b.alone && fallen.side === side && [heart, claw].includes(selected(fallen))) {
			const living = side.pokemon.filter(p => p.hp && !p.fainted);
			const survivor = selected(fallen) === heart ? claw : heart;
			const remaining = living.filter(p => selected(p) === survivor);
			if (remaining.length && !living.some(p => selected(p) === selected(fallen))) {
				b.alone = survivor;
				if (world) b.permanent = stat;
				b.pages = 3;
				voiceLog(remaining[0], ['-message', 'Borrowed Voices filled the book for the survivor!',
					'[why] The last partner fell. The survivor inherits its partner’s perks.']);
				for (const p of remaining) {
					p.m.voiceInherited = true;
					if (survivor === claw) {
						p.m.voiceHits = [...new Set([...(p.m.voiceHits || []), ...(fallen.m.voiceHits || [])])];
					}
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
			showVoices(p);
		},
	},
};
function finish(user: Pokemon, foe: Pokemon, move: VoiceMove, b: Book) {
	if (!move.voiceFinish || move.voiceSpent || b.pages !== 3) return;
	move.voiceSpent = true;
	const battle = user.battle;
	b.pages = battle.field.isTerrain('newworldterrain') && !b.saved ? 1 : 0;
	if (b.pages) b.saved = true;
	const details = [b.pages ? 'Kept one page. Recover up to 1/8 HP.' :
		'Spent 3 pages. Memories stay. Recover up to 1/8 HP.'];
	if (move.name !== 'Hell’s Snipe') details.push('+25% power.');
	battle.heal(user.baseMaxhp / 8, user, user, user.getAbility());
	if (voiceRole(user.ability) === heart) {
		const boosts: SparseBoostsTable = {};
		for (const key of Object.keys(foe.boosts) as BoostID[]) {
			if (foe.boosts[key] > 0) boosts[key] = foe.boosts[key];
		}
		if (Object.keys(boosts).length) {
			foe.setBoost(Object.fromEntries(Object.keys(boosts).map(k => [k, 0])));
			if (user.illusion) battle.add('-clearpositiveboost', foe, user);
			else battle.add('-clearpositiveboost', foe, user, '[from] ability: Patchwork Heart');
			details.push('Stole positive stat stages.');
			battle.boost(boosts, user, user, user.getAbility());
		}
		const id = rememberable(foe);
		if (id) {
			user.removeVolatile('borrowedtalent');
			if (user.addVolatile('borrowedtalent', user)) {
				const state = user.volatiles.borrowedtalent;
				state.talent = id;
				state.until = battle.turn + 2;
				details.push('Borrowed ' + battle.dex.abilities.get(id).name + ' for 3 turns.');
				state.talentState = battle.initEffectState({ id, target: user });
				battle.singleEvent('Start', battle.dex.abilities.get(id), state.talentState, user, foe);
			}
		}
	} else {
		if (move.name === 'Hell’s Snipe') {
			details.push('Up to five hits.');
		} else {
			move.voiceTarget = foe;
			details.push('Extra shot if the target survives.');
		}
	}
	voiceLog(user, ['-message', user.name + ' used Reconstruction!', '[why] ' + details.join(' ')]);
	display(user.side);
}

function record(p: Pokemon, move: VoiceMove) {
	const hits: ID[] = p.m.voiceHits ||= [];
	if (!hits.includes(move.id)) hits.push(move.id);
}

const shared: AbilityDataTable[ID] = {
	name: 'Borrowed Voices', num: -1, flags: {}, rating: 0,
	onEnd(p) {
		p.removeVolatile('borrowedtalent');
		if (book(p.side) || p.m.voiceQuick) voiceLog(p, ['-end', p, 'Borrowed Voices', '[silent]']);
		delete p.m.voiceQuick;
	},
	onModifyMove(move: VoiceMove, p) {
		if (voiceRole(p.ability) === claw || loneVoice(p)) delete move.flags.contact;
		if (move.category === 'Status' || move.voiceExtra || move.ohko || move.flags.futuremove) return;
		if (reconstructed(p)) {
			move.voiceFinish = true;
			if (move.name === 'Hell’s Snipe' && this.field.isTerrain('newworldterrain')) move.ignorePositiveDefensive = true;
		}
		if (voiceRole(p.ability) === claw && ['Bug', 'Poison'].includes(move.type)) move.forceSTAB = true;
	},
	onModifySpe(spe, p) {
		if (book(p.side)?.memories.includes('spe')) return this.chainModify(1.2);
	},
	onModifyCritRatio(ratio, user, foe) {
		if (voiceRole(user.ability) === claw && user.hasItem(['razorclaw', 'scopelens'])) return;
		const other = partner(user, voiceRole(user.ability) === heart ? claw : heart);
		if (other && other.m.voiceTurn === this.turn && other.m.voiceTargets?.includes(foe)) return ratio + 1;
	},
	onModifyDamage(damage, user, foe, move: VoiceMove) {
		if (user.isAlly(foe)) return;
		if ((voiceRole(user.ability) === claw || loneVoice(user)) && foe.getMoveHitData(move).crit) this.chainModify(1.5);
		const b = book(user.side);
		if (!b) return;
		if (b.memories.includes(move.category === 'Physical' ? 'atk' : 'spa')) this.chainModify(1.15);
		if (move.voiceFinish && move.name !== 'Hell’s Snipe') this.chainModify(1.25);
	},
	onSourceModifyDamage(damage, foe, p, move: VoiceMove) {
		if (p.isAlly(foe)) return;
		const b = book(p.side);
		const own = voiceRole(p.ability) === heart || loneVoice(p);
		const reader = own ? p : partner(p, heart);
		if ((move.hit || 1) === 1 && reader?.m.voiceHits?.includes(move.id)) (move.voiceBlocked ||= []).push(p);
		const repeat = move.voiceBlocked?.includes(p);
		if (repeat && own) return this.chainModify(0.8);
		if (b?.memories.includes(move.category === 'Physical' ? 'def' : 'spd')) return this.chainModify(0.85);
		if (repeat || (b && b.pages >= 2) || (b?.memories.includes('hp') && p.hp * 2 <= p.maxhp)) {
			return this.chainModify(0.9);
		}
	},
	onAfterDamageApplied(damage, p, foe, effect) {
		if (!damage || !foe || p.isAlly(foe) || effect.effectType !== 'Move' || effect.category === 'Status') return;
		if (voiceRole(p.ability) === heart || loneVoice(p)) record(p, effect);
		if (voiceRole(p.ability) === claw) {
			const reader = partner(p, heart);
			if (reader) record(reader, effect);
		}
	},
	onSourceAfterDamageApplied(damage, foe, user, move: VoiceMove) {
		if (!damage || !user.hp || user.isAlly(foe) || move.effectType !== 'Move' || move.category === 'Status') return;
		const b = book(user.side);
		if (!b) return;
		if (move.voiceExtra || move.voiceSpent) return;
		if (b.pages && !move.voiceFinish) this.heal(damage / 16, user, user, this.effect);
		if (this.gameType === 'doubles') {
			if (user.m.voiceTurn !== this.turn) user.m.voiceTargets = [];
			user.m.voiceTurn = this.turn;
			if (!user.m.voiceTargets.includes(foe)) user.m.voiceTargets.push(foe);
		}
		finish(user, foe, move, b);
	},
};

export function installVoices(a: AbilityDataTable) {
	a.patchworkheart = {
		...shared, ...VoiceText.patchworkheart, num: 34301, rating: 4,
		onStart(p) {
			if (loneVoice(p)) a.sniper.onStart!.call(this, p);
			showVoices(p);
		},
	};
	a.crimsonscorpion = {
		...shared, ...VoiceText.crimsonscorpion, num: 34302, rating: 4,
		onStart(p) {
			a.sniper.onStart!.call(this, p);
			showVoices(p);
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
				if (book(p.side)) showVoices(p);
				else voiceLog(p, ['-end', p, 'Borrowed Voices', '[silent]']);
			}
		},
		onAllyDamage(damage, ally, source, effect) {
			const p = this.effectState.target as Pokemon;
			if (!source || p === ally || p.isAlly(source) || effect.effectType !== 'Move') return;
			if (damage >= ally.hp && !this.effectState.saved && partner(p, heart) === ally) {
				this.effectState.saved = true;
				voiceLog(p, ['-message', 'Crimson Scorpion halved a lethal hit!',
					'[why] Protects Patchwork Heart once per entry. The reduced hit can still KO.'], ally);
				damage = Math.max(1, Math.floor(damage / 2));
			}
			if (!this.effectState.quick && ally.hp * 2 >= ally.maxhp && (ally.hp - damage) * 2 < ally.maxhp) {
				p.m.voiceQuick = this.effectState.quick = true;
				showVoices(p);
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
	for (const [id, role] of Object.entries(roles)) {
		const ability = a[id as ID];
		const part = a[role as ID];
		extend(ability, part);
		if (ability.shortDesc) {
			ability.shortDesc = voiceSummaries[id];
			ability.desc = (ability.desc || '') + ' ' + part.name + ': ' + (part.desc || part.shortDesc || '');
		}
	}
}
