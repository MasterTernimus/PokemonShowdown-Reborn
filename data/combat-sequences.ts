import type { AbilityDataTable } from '../sim/dex-abilities';
import { composeSelectedAbility } from './selected-mega-simplifications';
import { SharedPassiveAbilityDescriptions, skipPassiveComponent } from './passive-ability-cleanup';
import { misalignedStarsEffect } from './nov16-balance-descriptions';
import { infinityUsers } from './technique-families';
import { convergenceText, installMirroredTechniques } from './mirrored-techniques';
import { starsCompositeIds } from './ability-components';

/** Entry identity survives Mega Evolution but changes on a genuine switch-in. */
function sequence(pokemon: Pokemon, key: string) {
	const entry = pokemon.m.ultraRivalryEntryToken;
	if (!pokemon.m[key] || (key !== 'convergence' && pokemon.m[key].entry !== entry)) pokemon.m[key] = { entry };
	return pokemon.m[key];
}
type SequenceMove = ActiveMove & {
	purple?: boolean, convergenceAttack?: boolean, convergencePrepared?: boolean, convergenceCharged?: boolean,
	framePrepared?: boolean, frameMomentum?: number, frameHits?: string[], frameFaster?: boolean,
	frameTarget?: Pokemon,
};

function recordOpposingMove(this: Battle, target: Pokemon, source: Pokemon, move: ActiveMove) {
	if (!target.hp || target.isAlly(source)) return;
	const state = target.m.misalignedStars ||= { recorded: {} };
	const hit = target.getMoveHitData(this.activeMove || move);
	if (hit.starsHealDivisor || hit.starsBlocked) return;
	if (!state.recorded[move.id]) {
		state.recorded[move.id] = true;
		hit.starsFirstUse = true;
	}
}

function blockRecordedMove(this: Battle, target: Pokemon, move: ActiveMove, source: Pokemon) {
	const state = target.m.misalignedStars;
	if (!state?.recorded) return;
	const hit = target.getMoveHitData(this.activeMove || move);
	if (hit.starsBlocked) return null;
	if (state.lastTriggerTurn === this.turn || !state.recorded[move.id] || hit.starsFirstUse) return;
	state.lastTriggerTurn = this.turn;
	source.m.starsBlockedBy = target;
	source.m.starsBlockedTurn = this.turn;
	hit.starsBlocked = true;
	this.add('-activate', target, 'ability: Misaligned Stars');
	this.add('-message', 'The stars were bad for that outcome…');
	return null;
}

function gainCharge(this: Battle, damage: number, target: Pokemon, source: Pokemon, move: SequenceMove) {
	if (move.effectType !== 'Move' || damage <= 0 || source.isAlly(target) || move.category === 'Status') return;
	const active = (this.activeMove || move) as SequenceMove;
	if (active.convergenceAttack || active.convergenceCharged) return;
	active.convergenceCharged = true;
	sequence(source, 'convergence')[move.category] = true;
}
function frameState(battle: Battle, pokemon: Pokemon) {
	const state = sequence(pokemon, 'framePerfect');
	state.frames ||= 0;
	// Keep turn order stable even when the engine recalculates Speed between actions.
	if (state.speedTurn !== battle.turn) {
		state.speedTurn = battle.turn;
		state.speedFrames = state.frames;
	}
	return state;
}
function resetFrame(this: Battle, pokemon: Pokemon) {
	const state = frameState(this, pokemon);
	if (state.marker) pokemon.removeVolatile(state.marker);
	state.frames = state.speedFrames = 0;
	state.projected = false;
	state.marker = '';
}
function frameHit(this: Battle, damage: number, target: Pokemon, source: Pokemon, move: SequenceMove, sub = false) {
	if (move.effectType !== 'Move' || damage <= 0 || source.isAlly(target) || move.category === 'Status' ||
		skipPassiveComponent(this, source, 'frameperfect')) return;
	const active = (this.activeMove || move) as SequenceMove;
	const hit = `${target.getSlot()}/${move.hit || 1}`;
	active.frameHits ||= [];
	if (active.frameHits.includes(hit)) return;
	active.frameHits.push(hit);
	if (active.frameMomentum === 24) {
		// A full sequence projects one surviving foe, only after the whole attack resolves.
		if (!sub && target.hp && !active.frameTarget && !target.volatiles.freezeframe &&
			!frameState(this, source).projected && this.checkMoveMakesContact(move, source, target)) {
			active.frameTarget = target;
		}
	} else if (!active.frameFaster && source.getStat('spe') > target.getStat('spe')) {
		active.frameFaster = true;
	}
}

export const CombatSequenceDescriptions = {
	convergence: convergenceText,
	misalignedstars: {
		shortDesc: 'Anticipation. Take 10% less. Once per turn, halve a repeat hit and heal 1/8, or block repeat status.',
		desc: misalignedStarsEffect,
	},
	frameperfect: {
		shortDesc: 'Inner Focus. Hits build Speed and damage. At 24 frames, the next contact hit sets up Freeze Frame.',
		desc: 'Gain 4 frames per hit on a foe or its Substitute, plus 4 once per move if faster than a foe hit. ' +
			'Each 4 frames adds 8% Speed next turn and 4% damage after the move, up to 24 frames. ' +
			'Once per sequence at 24, the next contact attack to damage a surviving foe halves its Speed through ' +
			'the following turn. The next opposing hit deals 25% more damage and breaks the frame. ' +
			'Changing attacks, misses and blocked attacks preserve momentum. Status moves, inability to act and switching reset it.',
	},
};

export function installCombatSequences(
	abilities: AbilityDataTable, descriptions: { [id: string]: { shortDesc: string, desc: string } }
) {
	Object.assign(SharedPassiveAbilityDescriptions.coldlogic, descriptions.coldlogic);
	abilities.convergence = {
		name: 'Convergence', num: 32593, rating: 4, flags: {}, ...CombatSequenceDescriptions.convergence,
	};
	composeSelectedAbility(abilities, 'convergence', ['keeneye'], true);
	const keenMove = abilities.convergence.onModifyMove!;
	abilities.convergence.onModifyMove = function (move: SequenceMove, pokemon, target) {
		keenMove.call(this, move, pokemon, target);
		if (move.convergencePrepared || move.category === 'Status') return;
		move.convergencePrepared = true;
		const state = sequence(pokemon, 'convergence');
		if (!state.Physical || !state.Special) return;
		if (!infinityUsers.includes(pokemon.ability)) state.Physical = state.Special = false;
		move.convergenceAttack = true;
		move.ignoreScreens = true;
		move.ignorePositiveDefensive = true;
		const previous = move.onEffectiveness;
		move.onEffectiveness = function (typeMod, defender, type, attack) {
			const result = previous?.call(this, typeMod, defender, type, attack);
			return Math.max(0, typeof result === 'number' ? result : typeMod);
		};
	};
	abilities.convergence.onModifyDamage = function (damage, source, target, move: SequenceMove) {
		if (move.convergenceAttack) return this.chainModify(move.purple ? 1.75 : 1.5);
	};
	abilities.convergence.onSourceAfterDamageApplied = gainCharge;
	abilities.convergence.onSourceAfterSubDamage = gainCharge;

	abilities.misalignedstars = {
		name: 'Misaligned Stars', num: 32594, rating: 4, flags: {}, ...CombatSequenceDescriptions.misalignedstars,
	};
	composeSelectedAbility(abilities, 'misalignedstars', ['anticipation'], true);
	const anticipationStart = abilities.misalignedstars.onStart!;
	function announceStars(this: Battle, pokemon: Pokemon) {
		const entry = pokemon.m.ultraRivalryEntryToken;
		if (!('starsAnnouncedEntry' in pokemon.m) || pokemon.m.starsAnnouncedEntry !== entry) {
			pokemon.m.starsAnnouncedEntry = entry;
			this.add('-message', 'For a moment, the stars traced an unfamiliar sky.');
		}
	}
	abilities.misalignedstars.onStart = function (pokemon) {
		announceStars.call(this, pokemon);
		anticipationStart.call(this, pokemon);
	};
	abilities.misalignedstars.onSourceModifyDamage = function (damage, source, target) {
		if (target.isAlly(source) || skipPassiveComponent(this, target, 'misalignedstars')) return;
		return this.chainModify(0.9);
	};
	abilities.misalignedstars.onDamagingHit = function (damage, target, source, move) {
		if (damage <= 0 || move.category === 'Status' || !target.hp || target.isAlly(source)) return;
		recordOpposingMove.call(this, target, source, move);
		const hit = target.getMoveHitData(this.activeMove || move);
		if (hit.starsHealDivisor) {
			hit.starsHeal = target;
		}
	};
	abilities.misalignedstars.onAfterSuccessfulStatusHit = recordOpposingMove;
	abilities.misalignedstars.onTryPrimaryHitPriority = 1;
	abilities.misalignedstars.onTryPrimaryHit = function (target, source, move) {
		if (move.category !== 'Status' || target.isAlly(source)) return;
		if (target.volatiles.substitute && !move.flags.bypasssub && !move.infiltrates) return;
		return blockRecordedMove.call(this, target, move, source);
	};
	abilities.misalignedstars.onDamagePriority = 2;
	abilities.misalignedstars.onDamage = function (damage, target, source, effect) {
		if (damage <= 0 || effect.effectType !== 'Move' || effect.category === 'Status' ||
			!source || target.isAlly(source)) return;
		const state = target.m.misalignedStars;
		const hit = target.getMoveHitData(this.activeMove || effect);
		if (!hit.starsHealDivisor) {
			if (!state || state.lastTriggerTurn === this.turn || hit.starsFirstUse) return;
			if (!state.recorded[effect.id]) return;
			// Lock the field bonus to the first strike, even if this move changes the field.
			hit.starsNewWorld = this.field.isTerrain('newworldterrain');
			hit.starsHealDivisor = this.field.isTerrain('starlightarenaterrain') ? 6 : 8;
			state.lastTriggerTurn = this.turn;
			if (hit.starsNewWorld) this.add('-message', 'The stars bent the attack in New World!');
		}
		return Math.max(1, this.modify(damage, hit.starsNewWorld ? 1 / 3 : 0.5));
	};
	abilities.misalignedstars.onAnyAfterAttackResolved = function (source, target, move) {
		const holder: Pokemon = this.effectState.target;
		const hit = move?.moveHitData?.[holder.getSlot()];
		if (!holder.hp || hit?.starsHeal !== holder || !hit.starsHealDivisor) return;
		delete hit.starsHeal;
		this.add('-activate', holder, 'ability: Misaligned Stars');
		const healed = this.heal(holder.baseMaxhp / hit.starsHealDivisor, holder, holder);
		if (healed && hit.starsHealDivisor === 6) {
			this.add('-message', 'The starlight deepened the healing!');
		}
	};
	// Future Sight and other delayed hits reach this boundary outside the normal move action.
	abilities.misalignedstars.onAnyAfterTargetedMove = abilities.misalignedstars.onAnyAfterAttackResolved;

	abilities.omensightmega = { name: 'Omen Sight (Mega)', num: 34785, rating: 4, flags: {} };
	composeSelectedAbility(abilities, 'omensightmega', ['misalignedstars', 'frisk']);
	// Omen Sight already checks Anticipation alongside Forewarn in one scouting report.
	const omenSight = abilities.omensight;
	const scout = omenSight.onStart!;
	omenSight.onStart = function (pokemon) {
		announceStars.call(this, pokemon);
		scout.call(this, pokemon);
	};
	const forewarnDamage = omenSight.onDamage!;
	for (const [key, hook] of Object.entries(abilities.misalignedstars)) {
		if (key.startsWith('on') && key !== 'onStart' && key !== 'onDamage') Object.assign(omenSight, { [key]: hook });
	}
	omenSight.onDamage = function (damage, target, source, effect) {
		const warned = forewarnDamage.call(this, damage, target, source, effect);
		const amount = typeof warned === 'number' ? warned : damage;
		const stars = abilities.misalignedstars.onDamage!.call(this, amount, target, source, effect);
		return stars === undefined ? warned : stars;
	};

	abilities.frameperfect = {
		name: 'Frame Perfect', num: 32595, rating: 4, flags: {}, ...CombatSequenceDescriptions.frameperfect,
	};
	composeSelectedAbility(abilities, 'frameperfect', ['innerfocus'], true);
	abilities.frameperfect.onBeforeMovePriority = 100;
	abilities.frameperfect.onBeforeMove = function (pokemon, target, move) {
		if (skipPassiveComponent(this, pokemon, 'frameperfect')) return;
		frameState(this, pokemon);
		if (move.category === 'Status') resetFrame.call(this, pokemon);
	};
	abilities.frameperfect.onModifyMove = function (move: SequenceMove, pokemon) {
		if (move.framePrepared || skipPassiveComponent(this, pokemon, 'frameperfect')) return;
		const state = frameState(this, pokemon);
		if (move.category === 'Status') resetFrame.call(this, pokemon);
		move.framePrepared = true;
		move.frameMomentum = state.frames;
	};
	abilities.frameperfect.onSourceAfterDamageApplied = function (damage, target, source, move) {
		frameHit.call(this, damage, target, source, move);
	};
	abilities.frameperfect.onSourceAfterSubDamage = function (damage, target, source, move) {
		frameHit.call(this, damage, target, source, move, true);
	};
	abilities.frameperfect.onAnyAfterAttackResolved = function (pokemon, target, move: SequenceMove) {
		if (pokemon !== this.effectState.target || !pokemon.hp || !move?.frameHits?.length) return;
		if (skipPassiveComponent(this, pokemon, 'frameperfect')) return;
		const state = frameState(this, pokemon);
		state.frames = Math.min(24, state.frames + 4 * (move.frameHits.length + Number(!!move.frameFaster)));
		const foe = move.frameTarget;
		delete move.frameHits;
		delete move.frameTarget;
		if (foe?.hp && foe.isActive && !state.projected && foe.addVolatile('freezeframe', pokemon, move)) {
			state.projected = true;
		}
		const marker = state.projected ? 'projectionspeed' : 'projection' + state.frames;
		if (state.marker === marker) return;
		if (state.marker) pokemon.removeVolatile(state.marker);
		if (pokemon.addVolatile(marker, pokemon)) state.marker = marker;
	};
	abilities.frameperfect.onMoveAborted = resetFrame;
	abilities.frameperfect.onModifySpe = function (spe, pokemon) {
		if (!skipPassiveComponent(this, pokemon, 'frameperfect')) {
			return this.chainModify(1 + 0.02 * frameState(this, pokemon).speedFrames);
		}
	};
	abilities.frameperfect.onModifyDamage = function (damage, source, target, move: SequenceMove) {
		if (!skipPassiveComponent(this, source, 'frameperfect')) return this.chainModify(1 + 0.01 * (move.frameMomentum ?? 0));
	};
	abilities.frameperfect.onSwitchOut = function (pokemon) { delete pokemon.m.framePerfect; };
	abilities.frameperfect.onEnd = function (pokemon) {
		if (!pokemon.m.framePerfect || skipPassiveComponent(this, pokemon, 'frameperfect')) return;
		resetFrame.call(this, pokemon);
		delete pokemon.m.framePerfect;
	};

	installMirroredTechniques(abilities);
	composeSelectedAbility(abilities, 'insight', ['limitless', 'ultrainstinct'], true);
	// These abilities keep their custom hooks alongside the component's hooks.
	for (const [id, component] of [
		['coldlogic', 'limitless'], ['reapersgrip', 'misalignedstars'],
		['enviousshadow', 'misalignedstars'],
		...starsCompositeIds.map(ability => [ability, 'misalignedstars'] as const),
		['temporalshift', 'misalignedstars'], ['tomeofavarice', 'misalignedstars'], ['tomeofavarice', 'immutable'],
	] as const) {
		const ability = abilities[id] as any;
		for (const [key, handler] of Object.entries(abilities[component])) {
			if (!key.startsWith('on')) continue;
			const previous = ability[key];
			if (previous === undefined) { ability[key] = handler; continue; }
			if (typeof handler !== 'function') continue;
			ability[key] = function (this: Battle, ...args: any[]) {
				const result = previous.apply(this, args);
				if (result === false || result === null || result === 0) return result;
				const next = handler.apply(this, args);
				return next === undefined ? result : next;
			};
		}
	}
	// Choose one guard after Stars has decided whether this hit counts as a repeat.
	const grip = abilities.reapersgrip;
	delete grip.onSourceModifyDamage;
	const starsGuard = grip.onDamage!;
	grip.onDamage = function (damage, target, source, effect) {
		const repeat = starsGuard.call(this, damage, target, source, effect);
		if (repeat !== undefined || !source || source.isAlly(target) || effect.effectType !== 'Move' ||
			effect.category === 'Status' || damage <= 0) return repeat;
		// Fixed damage skips the ordinary 10% damage modifier.
		if ((target.m.curses || 0) < 2) {
			if (effect.damage || effect.damageCallback || effect.ohko) return;
			return Math.max(1, this.modify(damage, 0.9));
		}
		return Math.max(1, this.modify(damage, 0.85));
	};
	for (const id of ['convergence', 'misalignedstars', 'frameperfect', 'insight', 'coldlogic',
		...starsCompositeIds] as const) {
		Object.assign(abilities[id], descriptions[id]);
	}
}
