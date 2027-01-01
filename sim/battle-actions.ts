import {
	clearBeforeHit, prepareTechnique, techniqueEntry,
} from '../data/technique-families';
import { outgoingCourt, courtSwitch } from '../data/colourless-court';
import { dualWieldContext, setDualWieldContext, restoreDualWieldContext } from './dual-wield-power';
import { finishCorneredAttack } from './crossfire';
import { finishRaidMove, raidMarked, raidPower, raidBypassesScreens, raidSecondary } from './gmax-raid';
import { finishResponseMove, shieldSecondary } from './ffa-responses';
import { recordRegiEntry } from '../data/regi-approved';
import { takeFarewellGift, resolveFarewellGift } from '../data/field-setter-reductions';
import { warnIncomingOpponents } from '../data/warned-moves';
import { encoreAriaAfterHits } from './encore-aria';
import { stolenAttack } from '../data/borrowed-voices';
import { preparePrideMove } from '../data/pride-signatures';
import { abilityIncludesComponent } from '../data/ability-components';
import { finishIgnition, foretold, smileSwitch } from '../data/pride-if';
import { settleStars } from '../data/twin-stars';
import { failedAttempt, outgoingPath, revisionSwitch, spendRevisionToll } from '../data/revisions';
import { showHunt } from '../data/family-links';
import { prepareMeloettaMove } from '../data/meloetta-encore';
import { DisabledSpecies } from '../data/disabled-species';
import { applyMegaSignatureCategory } from '../data/form-signatures';
import { recordClawSTAB } from '../data/sandslash-rework';
import {
	grandStrategyPrepared,
	grandStrategyRecordHit,
	grandStrategyAfterMove,
} from '../data/grand-strategy';
import { endArsenal } from './adaptive-arsenal';
import { settleFinisherCost } from './finisher-cost';
import { settleRecharge } from './recharge';
import {
	adaptiveMoveView,
	adaptiveAfterMove,
	adaptiveCountertype,
} from './adaptive-cycle';
import { Dex, toID } from './dex';
import { takeCrescentOverflow, hasCrescentSubDamage } from './crescent-rend';
import { resolveUltraEgoCombat, ultraRivalry, ultraGuardAvailable } from './ultra-rivalry';
import {
	ringmasterSwitch,
	ringmasterEntry,
	resetQueuedEntry,
	shedDecoyEntry,
} from '../data/queued-abilities-approved';
import { guardFixedDamage } from '../data/guard-passives-approved';
import { qualifiesForStarLens } from '../data/relic-beam';

const CHOOSABLE_TARGETS = new Set([
	'normal',
	'normalOrSelf',
	'any',
	'adjacentAlly',
	'adjacentAllyOrSelf',
	'adjacentFoe',
]);

function isGigantamaxed(pokemon: Pokemon) {
	return pokemon.species.forme.includes('Gmax');
}

export class BattleActions {
	attackResolutionDepth = 0;
	battle: Battle;
	dex: ModdedDex;

	readonly MAX_MOVES: { readonly [k: string]: string } = {
		Flying: 'Max Airstream',
		Dark: 'Max Darkness',
		Fire: 'Max Flare',
		Bug: 'Max Flutterby',
		Water: 'Max Geyser',
		Status: 'Max Guard',
		Ice: 'Max Hailstorm',
		Fighting: 'Max Knuckle',
		Electric: 'Max Lightning',
		Psychic: 'Max Mindstorm',
		Poison: 'Max Ooze',
		Grass: 'Max Overgrowth',
		Ghost: 'Max Phantasm',
		Ground: 'Max Quake',
		Rock: 'Max Rockfall',
		Fairy: 'Max Starfall',
		Steel: 'Max Steelspike',
		Normal: 'Max Strike',
		Dragon: 'Max Wyrmwind',
	};

	readonly Z_MOVES: { readonly [k: string]: string } = {
		Poison: 'Acid Downpour',
		Fighting: 'All-Out Pummeling',
		Dark: 'Black Hole Eclipse',
		Grass: 'Bloom Doom',
		Normal: 'Breakneck Blitz',
		Rock: 'Continental Crush',
		Steel: 'Corkscrew Crash',
		Dragon: 'Devastating Drake',
		Electric: 'Gigavolt Havoc',
		Water: 'Hydro Vortex',
		Fire: 'Inferno Overdrive',
		Ghost: 'Never-Ending Nightmare',
		Bug: 'Savage Spin-Out',
		Psychic: 'Shattered Psyche',
		Ice: 'Subzero Slammer',
		Flying: 'Supersonic Skystrike',
		Ground: 'Tectonic Rage',
		Fairy: 'Twinkle Tackle',
	};

	constructor(battle: Battle) {
		this.battle = battle;
		this.dex = battle.dex;
		if (this.dex.data.Scripts.actions) Object.assign(this, this.dex.data.Scripts.actions);
		if (battle.format.actions) Object.assign(this, battle.format.actions);
	}

	getZMoveBasePower(move: Move) {
		if (move.id === 'beatdown' && move.zMove?.basePower) return move.zMove.basePower;
		let basePower = move.basePower;
		if (typeof move.multihit === 'number') {
			basePower *= move.multihit;
		} else {
			if (move.zMove?.basePower) return move.zMove.basePower;
			if (Array.isArray(move.multihit)) basePower *= 3;
		}
		if (!basePower) return 100;
		if (basePower >= 140) return 200;
		if (basePower >= 130) return 195;
		if (basePower >= 120) return 190;
		if (basePower >= 110) return 185;
		if (basePower >= 100) return 180;
		if (basePower >= 90) return 175;
		if (basePower >= 80) return 160;
		if (basePower >= 70) return 140;
		if (basePower >= 60) return 120;
		return 100;
	}

	// #region SWITCH
	// ==================================================================

	switchIn(pokemon: Pokemon, pos: number, sourceEffect: Effect | null = null, isDrag?: boolean) {
		if (!pokemon || pokemon.isActive) {
			this.battle.hint('A switch failed because the Pokémon trying to switch in is already in.');
			return false;
		}

		const side = pokemon.side;
		if (pos >= side.active.length) {
			throw new Error(`Invalid switch position ${pos} / ${side.active.length}`);
		}
		const oldActive = side.active[pos];
		const fromCourt = outgoingCourt(oldActive, !!isDrag);
		const fromPath = !isDrag && oldActive && outgoingPath(oldActive);
		const coveringSwitch = !isDrag && !sourceEffect && oldActive?.hp > 0 && oldActive.hp * 2 <= oldActive.maxhp;
		let brokeTransferredSubstitute = false;
		const unfaintedActive = oldActive?.hp ? oldActive : null;
		if (unfaintedActive) {
			oldActive.beingCalledBack = true;
			let switchCopyFlag: 'copyvolatile' | 'shedtail' | boolean = false;
			if (sourceEffect && typeof (sourceEffect as Move).selfSwitch === 'string') {
				switchCopyFlag = (sourceEffect as Move).selfSwitch!;
			}
			if (!oldActive.skipBeforeSwitchOutEventFlag && !isDrag) {
				this.battle.runEvent('BeforeSwitchOut', oldActive);
				if (this.battle.gen >= 5) {
					this.battle.eachEvent('Update');
				}
			}
			oldActive.skipBeforeSwitchOutEventFlag = false;
			if (!this.battle.runEvent('SwitchOut', oldActive)) {
				// Warning: DO NOT interrupt a switch-out if you just want to trap a pokemon.
				// To trap a pokemon and prevent it from switching out, (e.g. Mean Look, Magnet Pull)
				// use the 'trapped' flag instead.

				// Note: Nothing in the real games can interrupt a switch-out (except Pursuit KOing,
				// which is handled elsewhere); this is just for custom formats.
				return false;
			}
			if (!oldActive.hp) {
				// a pokemon fainted from Pursuit before it could switch
				return 'pursuitfaint';
			}

			if (sourceEffect?.id === 'teleport' && oldActive.hasAbilityOrPassive('nebuladrift')) {
				pokemon.m.nebulaGuide = oldActive;
			}
			// will definitely switch out at this point
			// Rage Fist progress persists through voluntary and forced switches.
			ringmasterSwitch(this.battle, oldActive, pokemon);
			if (!isDrag) {
				this.battle.singleEvent(
					'AfterSwitchOut',
					oldActive.getAbility(),
					oldActive.abilityState,
					oldActive,
					pokemon,
					sourceEffect,
				);
			}

			this.battle.singleEvent('End', oldActive.getAbility(), oldActive.abilityState, oldActive);
			this.battle.singleEvent('End', oldActive.getItem(), oldActive.itemState, oldActive);

			// if a pokemon is forced out by Whirlwind/etc or Eject Button/Pack, it can't use its chosen move
			this.battle.queue.cancelAction(oldActive);

			let newMove = null;
			if (this.battle.gen === 4 && sourceEffect) {
				newMove = oldActive.lastMove;
			}
			if (switchCopyFlag) {
				brokeTransferredSubstitute = pokemon.copyVolatileFrom(oldActive, switchCopyFlag);
			}
			if (newMove) pokemon.lastMove = newMove;
			oldActive.clearVolatile();
			delete oldActive.m.skywardenDefogUsed;
		}
		pokemon.replacedFainted = !!oldActive?.fainted;
		if (oldActive) {
			delete oldActive.m.spentForceExhausted;
			delete oldActive.m.spentForceRecoveryTurn;
			oldActive.isActive = false;
			oldActive.isStarted = false;
			oldActive.usedItemThisTurn = false;
			oldActive.statsRaisedThisTurn = false;
			oldActive.statsLoweredThisTurn = false;
			oldActive.position = pokemon.position;
			if (oldActive.fainted) oldActive.status = '';
			if (this.battle.gen <= 4) {
				pokemon.lastItem = oldActive.lastItem;
				oldActive.lastItem = '';
			}
			pokemon.position = pos;
			side.pokemon[pokemon.position] = pokemon;
			side.pokemon[oldActive.position] = oldActive;
		}
		// Unfezant-Rejuv is only a valid battle form with Aevian Wing. This
		// also protects custom/direct battle inputs that bypass team validation.
		if (pokemon.species.id === 'unfezantrejuv' && pokemon.ability !== 'aevianwing') {
			const baseSpecies = this.dex.species.get('Unfezant');
			pokemon.baseSpecies = baseSpecies;
			pokemon.setSpecies(baseSpecies);
			pokemon.details = pokemon.getUpdatedDetails();
		}
		// Musharna-Rejuv is only a valid battle form with Aevian Dream. This
		// also protects custom/direct battle inputs that bypass team validation.
		if (pokemon.species.id === 'musharnarejuv' && pokemon.ability !== 'aeviandream') {
			const baseSpecies = this.dex.species.get('Musharna');
			pokemon.baseSpecies = baseSpecies;
			pokemon.setSpecies(baseSpecies);
			pokemon.details = pokemon.getUpdatedDetails();
		}
		// Turtonator-Rejuv is only a valid battle form with Aevian Glacier.
		// This also protects custom/direct battle inputs that bypass team validation.
		if (pokemon.species.id === 'turtonatorrejuv' && pokemon.ability !== 'aevianglacier') {
			const baseSpecies = this.dex.species.get('Turtonator');
			pokemon.baseSpecies = baseSpecies;
			pokemon.setSpecies(baseSpecies);
			pokemon.details = pokemon.getUpdatedDetails();
		}
		// Druddigon-Rejuv is only a valid battle form with Aevian Bolt.
		// This also protects custom/direct battle inputs that bypass team validation.
		if (pokemon.species.id === 'donphanrejuv' && pokemon.ability !== 'aevianfrost') {
			pokemon.formeChange('Donphan', null, false, '0');
		}
		if (pokemon.species.id === 'drapionrejuv' && pokemon.ability !== 'aeviantoxin') {
			pokemon.formeChange('Drapion', null, false, '0');
		}
		if (pokemon.species.id === 'druddigonrejuv' && pokemon.ability !== 'aevianbolt') {
			const baseSpecies = this.dex.species.get('Druddigon');
			pokemon.baseSpecies = baseSpecies;
			pokemon.setSpecies(baseSpecies);
			pokemon.details = pokemon.getUpdatedDetails();
		}
		// Reset only on an actual entry, never on ability Start/resumption or transfer.
		delete pokemon.m.adaptiveArsenalUsed;
		delete pokemon.m.paperAegisSpent;
		delete pokemon.m.toxicCanvasSpent;
		delete pokemon.m.galeFanSpent;
		delete pokemon.m.performerAccuracySpent;
		delete pokemon.m.solarEruptionSpent;
		delete pokemon.m.controlledFurySpent;
		delete pokemon.m.beatdownMissSpent;
		pokemon.isActive = true;
		side.active[pos] = pokemon;
		pokemon.activeTurns = 0;
		pokemon.m.cursedArmamentEntryTurn = this.battle.turn;
		// These entry budgets belong to the Pokemon, not its replaceable AbilityState.
		delete pokemon.m.fieldArmorBoostUsed;
		delete pokemon.m.skywardenDefogUsed;
		delete pokemon.m.seaRescuerUsed;
		delete pokemon.m.dreamRescueUsed;
		delete pokemon.m.rubblewakeUsed;
		recordRegiEntry(pokemon);
		delete pokemon.m.slipstreamUsed;
		delete pokemon.m.updraftUsed;
		delete pokemon.m.scaleRhythmBoosts;
		delete pokemon.m.frostSovereignSpent;
		delete pokemon.m.frostSovereignMove;
		delete pokemon.m.frostSovereignTargets;
		delete pokemon.m.clawsCleanupMove;
		delete pokemon.m.scorchSweepUsed;
		delete pokemon.m.falseLiberationUsed;
		delete pokemon.m.dreadMawSealUsed;
		delete pokemon.m.dreadMawSealPending;
		delete pokemon.m.venomBastionSealUsed;
		delete pokemon.m.venomBastionSealPending;
		delete pokemon.m.familyGuardianUsed;
		pokemon.m.outgoingPath = fromPath;
		pokemon.m.courtFrom = fromCourt;
		for (const key of ['courtDisplay', 'attendantBeast', 'shadowHit', 'retainerSpent',
			'coverTurn', 'courtPivot', 'azureHit']) {
			delete pokemon.m[key];
		}
		delete pokemon.m.revisionCombat;
		delete pokemon.m.familyGuardianPending;
		delete pokemon.m.matriarchVigilUsed;
		delete pokemon.m.matriarchVigilPending;
		delete pokemon.m.mudflatCharge;
		delete pokemon.m.climateReserveUsed;
		delete pokemon.m.climateReservePending;
		pokemon.m.enteredBattleTurn = this.battle.turn;

		delete pokemon.m.acquiredTasteFoes;
		pokemon.m.ultraRivalryEntryCount = (pokemon.m.ultraRivalryEntryCount || 0) + 1;
		pokemon.m.ultraRivalryEntryToken = `${pokemon.side.id}:${pokemon.side.pokemon.reduce((n, p) => n + (p.m.ultraRivalryEntryCount || 0), 0)}`;
		delete pokemon.m.ultraRivalryAnnounced;
		delete pokemon.m.mimecraftUsed;
		delete pokemon.m.pearlCurrentUsed;
		delete pokemon.m.apexFlytrapUsed;
		delete pokemon.m.dreepyVanguardUsed;
		pokemon.m.approvedSignatures = {};
		delete pokemon.m.steelPlumageUsed;
		delete pokemon.m.templeChimeUsed;
		delete pokemon.m.solarBudSpent;
		delete pokemon.m.dissonantEchoUsed;
		delete pokemon.m.maliceWellUsed;
		delete pokemon.m.gildedGraceUsed;
		delete pokemon.m.starTriggered;
		pokemon.m.starReplacement = !!oldActive?.fainted;
		pokemon.m.starSwitchTurn = oldActive?.hp ? this.battle.turn : undefined;
		delete pokemon.m.savageResolveUsed;
		delete pokemon.m.holyCowMilkCuredEntry;
		delete pokemon.m.pulseBulwarkScreenCuredEntry;
		delete pokemon.m.deepBoreUsed;
		delete pokemon.m.accumulationCadence;
		pokemon.activeMoveActions = 0;
		for (const moveSlot of pokemon.moveSlots) {
			moveSlot.used = false;
		}
		pokemon.passiveStates = {};
		pokemon.abilityState = this.battle.initEffectState({ id: pokemon.ability, target: pokemon });
		pokemon.itemState = this.battle.initEffectState({ id: pokemon.item, target: pokemon });
		const soulEscort = side.slotConditions[pos].soulescort;
		if (soulEscort) {
			side.removeSlotCondition(pos, 'soulescort');
			if (soulEscort.source === oldActive && oldActive && !oldActive.hp)
				pokemon.m.soulEscortEntry = true;
		}
		takeFarewellGift(pokemon, oldActive, pos);
		this.battle.runEvent('BeforeSwitchIn', pokemon);
		delete pokemon.m.illusionHealth;
		if (pokemon.illusion) {
			pokemon.m.illusionHealth = {
				hp: pokemon.illusion.hp,
				maxhp: pokemon.illusion.maxhp,
				status: pokemon.illusion.status,
				entryFraction: pokemon.hp / pokemon.maxhp,
			};
		}
		if (sourceEffect) {
			this.battle.add(
				isDrag ? 'drag' : 'switch',
				pokemon,
				pokemon.getFullDetails,
				`[from] ${sourceEffect}`,
			);
		} else {
			this.battle.add(isDrag ? 'drag' : 'switch', pokemon, pokemon.getFullDetails);
		}
		if (pokemon.illusion) {
			const teammate = pokemon.illusion;
			const disguise =
				teammate.name === teammate.species.name ?
					teammate.name :
					`${teammate.name} (${teammate.species.name})`;
			pokemon.side.send('-message', `${pokemon.name} entered disguised as ${disguise}.`);
		}
		if (brokeTransferredSubstitute) this.battle.add('-end', pokemon, 'Substitute');
		if (coveringSwitch && pokemon.hasAbility('rearguard')) pokemon.addVolatile('rearguard');
		if (isDrag && this.battle.gen === 2) pokemon.draggedIn = this.battle.turn;
		pokemon.previouslySwitchedIn++;

		if (isDrag && this.battle.gen >= 5) {
			// runSwitch happens immediately so that Mold Breaker can make hazards bypass Clear Body and Levitate
			this.runSwitch(pokemon);
		} else {
			this.battle.queue.insertChoice({ choice: 'runSwitch', pokemon });
		}
		if (isGigantamaxed(pokemon)) {
			pokemon.addVolatile('dynamax');
		}
		return true;
	}
	dragIn(side: Side, pos: number) {
		const pokemon = this.battle.getRandomSwitchable(side);
		if (!pokemon || pokemon.isActive) return false;
		const oldActive = side.active[pos];
		if (!oldActive) throw new Error(`nothing to drag out`);
		if (!oldActive.hp) return false;

		if (!this.battle.runEvent('DragOut', oldActive)) {
			return false;
		}
		if (!this.switchIn(pokemon, pos, null, true)) return false;
		return true;
	}
	runSwitch(pokemon: Pokemon) {
		const switchersIn = [pokemon];
		while (this.battle.queue.peek()?.choice === 'runSwitch') {
			const nextSwitch = this.battle.queue.shift();
			switchersIn.push(nextSwitch!.pokemon!);
		}
		const allActive = this.battle.getAllActive(true);
		for (const poke of switchersIn) resetQueuedEntry(poke);
		this.battle.speedSort(allActive);
		this.battle.speedOrder = allActive.map(a => a.getFieldPositionValue());
		for (const poke of switchersIn) {
			if (poke.m.steelwingEscortEntry) poke.addVolatile('steelwingescortentry');
			delete poke.m.steelwingEscortEntry;
			if (poke.m.soulEscortEntry)
				this.battle.add(
					'-message',
					`${(poke.illusion || poke).name} is protected from entry hazards by Soul Escort!`,
				);
		}
		try {
			this.battle.fieldEvent('SwitchIn', switchersIn);
		} finally {
			for (const poke of switchersIn) {
				poke.removeVolatile('steelwingescortentry');
				delete poke.m.soulEscortEntry;
			}
			for (const side of this.battle.sides)
				if (!side.pokemon.some(mon => mon.hp && !mon.isActive)) {
					for (let slot = 0; slot < side.active.length; slot++) {
						for (const id of ['soulescort', 'lastbloom', 'tyrantlegacy'])
							side.removeSlotCondition(slot, id);
					}
				}
		}
		for (const poke of switchersIn) {
			const guide = poke.m.nebulaGuide as Pokemon | undefined;
			delete poke.m.nebulaGuide;
			if (!guide || !poke.hp) continue;
			this.battle.heal(poke.baseMaxhp / 3, poke, guide, this.dex.abilities.get('nebuladrift'));
			if (poke.status && !guide.m.nebulaCureUsed && guide.m.nebulaPrepared === guide.m.ultraRivalryEntryToken) {
				guide.m.nebulaCureUsed = true;
				poke.cureStatus();
			}
		}
		for (const poke of switchersIn) resolveFarewellGift(poke);
		for (const poke of switchersIn) poke.revertSuppressedRegionalForm();
		warnIncomingOpponents(this.battle, switchersIn);

		for (const poke of switchersIn) {
			if (!poke.hp) continue;
			if (poke.terastallized === 'Stellar' && !poke.volatiles['stellarhealing']) {
				poke.addVolatile('stellarhealing');
			}
			poke.isStarted = true;
			poke.draggedIn = null;
			this.battle.field.flowerGardenSwitchIn(poke);
		}
		for (const poke of switchersIn) {
			ringmasterEntry(this.battle, poke);
			revisionSwitch(poke);
			smileSwitch(poke);
			courtSwitch(poke);
			techniqueEntry(poke);
			if (poke.hp) showHunt(poke);
			if (poke.hp) this.battle.runEvent('AfterSwitchIn', poke);
		}
		for (const poke of switchersIn) shedDecoyEntry(this.battle, poke);
		return true;
	}

	// #endregion

	// #region MOVES
	// ==================================================================

	/**
	 * runMove is the "outside" move caller. It handles deducting PP,
	 * flinching, full paralysis, etc. All the stuff up to and including
	 * the "POKEMON used MOVE" message.
	 *
	 * For details of the difference between runMove and useMove, see
	 * useMove's info.
	 *
	 * externalMove skips LockMove and PP deduction, mostly for use by
	 * Dancer.
	 */
	runMove(
		moveOrMoveName: Move | string,
		pokemon: Pokemon,
		targetLoc: number,
		options?: {
			sourceEffect?: Effect | null,
			zMove?: string,
			externalMove?: boolean,
			maxMove?: string,
			originalTarget?: Pokemon,
			moveSlot?: number,
		},
	) {
		pokemon.activeMoveActions++;
		const zMove = options?.zMove;
		const maxMove = options?.maxMove;
		const externalMove = options?.externalMove;
		const originalTarget = options?.originalTarget;
		let sourceEffect = options?.sourceEffect;
		let target = this.battle.getTarget(
			pokemon,
			maxMove || zMove || moveOrMoveName,
			targetLoc,
			originalTarget,
		);
		let baseMove = this.dex.getActiveMove(moveOrMoveName);
		delete (baseMove as any).dreamRescuedTargets;
		prepareMeloettaMove(baseMove, pokemon);
		if (!zMove && !maxMove) preparePrideMove(baseMove, pokemon);
		const priority = baseMove.priority;
		const pranksterBoosted = baseMove.pranksterBoosted;
		if (baseMove.id !== 'struggle' && !zMove && !maxMove && !externalMove) {
			const changedMove = this.battle.runEvent('OverrideAction', pokemon, target, baseMove);
			if (changedMove && changedMove !== true) {
				baseMove = this.dex.getActiveMove(changedMove);
				baseMove.priority = priority;
				if (pranksterBoosted) baseMove.pranksterBoosted = pranksterBoosted;
				target = this.battle.getRandomTarget(pokemon, baseMove);
			}
		}
		let move = baseMove;
		delete baseMove.ppSlot;
		if (
			!externalMove &&
			options?.moveSlot !== undefined &&
			pokemon.moveSlots[options.moveSlot]?.id === baseMove.id
		) {
			baseMove.ppSlot = options.moveSlot;
		}
		if (zMove) {
			move = this.getActiveZMove(baseMove, pokemon);
		} else if (maxMove) {
			move = this.getActiveMaxMove(baseMove, pokemon);
		}

		move.isExternal = externalMove;
		if (!externalMove && pokemon.volatiles['retaliatewindow']) {
			move.retaliateResponse = this.battle.crossfireActive && move.id === 'retaliate' &&
				pokemon.volatiles['retaliatewindow'].sides.length >= 2;
			pokemon.removeVolatile('retaliatewindow');
		}

		this.battle.setActiveMove(move, pokemon, target);

		/* if (pokemon.moveThisTurn) {
			// THIS IS PURELY A SANITY CHECK
			// DO NOT TAKE ADVANTAGE OF THIS TO PREVENT A POKEMON FROM MOVING;
			// USE this.queue.cancelMove INSTEAD
			this.battle.debug(`${pokemon.id} INCONSISTENT STATE, ALREADY MOVED: ${pokemon.moveThisTurn}`);
			this.battle.clearActiveMove(true);
			return;
		} */
		const willTryMove = this.battle.runEvent('BeforeMove', pokemon, target, move);
		if (!willTryMove) {
			this.battle.runEvent('MoveAborted', pokemon, target, move);
			this.battle.clearActiveMove(true);
			// The event 'BeforeMove' could have returned false or null
			// false indicates that this counts as a move failing for the purpose of calculating Stomping Tantrum's base power
			// null indicates the opposite, as the Pokemon didn't have an option to choose anything
			pokemon.moveThisTurnResult = willTryMove;
			return;
		}

		// Used exclusively for a hint later
		if (move.flags['cantusetwice'] && pokemon.lastMove?.id === move.id) {
			pokemon.addVolatile(move.id);
		}

		if (move.beforeMoveCallback) {
			if (move.beforeMoveCallback.call(this.battle, pokemon, target, move)) {
				this.battle.runEvent('MoveAborted', pokemon, target, move);
				this.battle.clearActiveMove(true);
				pokemon.moveThisTurnResult = false;
				return;
			}
		}
		pokemon.lastDamage = 0;
		if (!externalMove) {
			const lockedMove = pokemon.getLockedMove();
			if (!lockedMove) {
				if (!pokemon.deductPP(baseMove, null, target) && move.id !== 'struggle') {
					this.battle.add('cant', pokemon, 'nopp', move);
					this.battle.runEvent('MoveAborted', pokemon, target, move);
					this.battle.clearActiveMove(true);
					pokemon.moveThisTurnResult = false;
					return;
				}
			} else {
				sourceEffect = this.dex.conditions.get('lockedmove');
			}
			pokemon.moveUsed(move, targetLoc);
			if (typeof moveOrMoveName !== 'string' && (moveOrMoveName as ActiveMove).corneredPriority) {
				pokemon.removeVolatile('corneredinstinctready');
			}
		}

		// Dancer Petal Dance hack
		// TODO: implement properly
		const noLock = externalMove && !pokemon.volatiles['lockedmove'];

		if (zMove) {
			if (pokemon.illusion) {
				this.battle.singleEvent(
					'End',
					this.dex.abilities.get('Illusion'),
					pokemon.abilityState,
					pokemon,
				);
			}
			this.battle.add('-zpower', pokemon);
		}

		const oldActiveMove = move;
		const terrainBeforeMove = this.battle.field.terrain;

		const moveDidSomething = this.useMove(baseMove, pokemon, {
			target,
			sourceEffect,
			zMove,
			maxMove,
		});
		this.battle.lastSuccessfulMoveThisTurn = moveDidSomething ?
			this.battle.activeMove && this.battle.activeMove.id :
			null;
		if (this.battle.activeMove) move = this.battle.activeMove;
		if (
			moveDidSomething &&
			pokemon.terastallized === 'Stellar' &&
			move.category !== 'Status' &&
			move.type &&
			move.type !== '???' &&
			!pokemon.stellarBoostedTypes.includes(move.type)
		) {
			pokemon.stellarBoostedTypes.push(move.type);
		}
		const pendingZTerrain =
			(move as ActiveMove & { pendingZTerrain?: [string, number] }).pendingZTerrain ||
			(oldActiveMove as ActiveMove & { pendingZTerrain?: [string, number] }).pendingZTerrain;
		const preserveNativeTerrain =
			(pendingZTerrain?.[0] === 'snowymountainterrain' &&
				['watersurfaceterrain', 'murkwatersurfaceterrain'].includes(terrainBeforeMove)) ||
				(terrainBeforeMove === 'mountainterrain' && ['subzeroslammer', 'infernooverdrive'].includes(move.id)) ||
				(terrainBeforeMove === 'snowymountainterrain' && move.id === 'infernooverdrive') ||
				(terrainBeforeMove === 'volcanictopterrain' && ['subzeroslammer', 'oceanicoperetta'].includes(move.id));
		if (
			moveDidSomething &&
			pendingZTerrain &&
			!preserveNativeTerrain &&
			!(move as any).frozenAuraPromoted
		) {
			const [terrain, duration] = pendingZTerrain;
			const terrainSet =
				move.id === 'oceanicoperetta' && this.battle.field.terrain === 'underwaterterrain' ?
					(this.battle.field.changeTerrain(terrain, pokemon, move),
					this.battle.field.terrain === terrain) :
					this.battle.field.setTerrain(terrain, pokemon, move);
			if (terrainSet && this.battle.field.isAura(terrain)) {
				this.battle.field.auraTurns = duration;
			} else if (
				terrainSet ||
				(terrainBeforeMove !== terrain && this.battle.field.terrain === terrain)
			) {
				this.battle.field.setTerrainDuration(duration);
				this.battle.field.terrainState.zMoveTerrain = true;
			}
		}
		encoreAriaAfterHits(move);
		// A move that started The Great Fire cannot also douse the newly burning garden.
		const justIgnited = terrainBeforeMove !== this.battle.field.terrain && this.battle.field.terrainState.gardenBurnStage;
		if (moveDidSomething && !justIgnited) {
			this.battle.field.flowerGardenAfterMove(pokemon, move);
		}
		this.battle.singleEvent('AfterMove', move, null, pokemon, target, move);
		this.battle.runEvent('AfterMove', pokemon, target, move);
		grandStrategyAfterMove(this.battle, pokemon, move);
		if (move.flags['cantusetwice'] && pokemon.removeVolatile(move.id)) {
			this.battle.add(
				'-hint',
				`Some effects can force a Pokemon to use ${move.name} again in a row.`,
			);
		}

		// TODO: Refactor to use BattleQueue#prioritizeAction in onAnyAfterMove handlers
		// Dancer's activation order is completely different from any other event, so it's handled separately
		const copyDance = move.flags.dance || (move as any).encoreDance;
		const copySound = move.flags.sound || (move as any).encoreSound;
		if ((copyDance || copySound) && moveDidSomething && !move.isExternal) {
			const dancers = [];
			for (const currentPoke of this.battle.getAllActive()) {
				if (pokemon === currentPoke) continue;
				if (
					((copyDance && currentPoke.hasAbilityOrPassive('dancer')) ||
						(copySound && currentPoke.hasAbilityOrPassive('songstress'))) &&
						!currentPoke.isSemiInvulnerable()
				) {
					dancers.push(currentPoke);
				}
			}
			// Dancer activates in order of lowest speed stat to highest
			// Note that the speed stat used is after any volatile replacements like Speed Swap,
			// but before any multipliers like Agility or Choice Scarf
			// Ties go to whichever Pokemon has had the ability for the least amount of time
			dancers.sort(
				(a, b) =>
					-(b.storedStats['spe'] - a.storedStats['spe']) ||
					b.abilityState.effectOrder - a.abilityState.effectOrder,
			);
			const targetOf1stDance = this.battle.activeTarget!;
			for (const dancer of dancers) {
				if (this.battle.faintMessages()) break;
				if (dancer.fainted) continue;
				const copyAbility = dancer.hasAbility('performer') ?
					'performer' :
					copyDance && dancer.hasAbilityOrPassive('dancer') ?
						'dancer' :
						'songstress';
				this.battle.add(
					'-activate',
					dancer,
					'ability: ' + this.dex.abilities.get(copyAbility).name,
				);
				const dancersTarget =
					!targetOf1stDance.isAlly(dancer) && pokemon.isAlly(dancer) ? targetOf1stDance : pokemon;
				const dancersTargetLoc = dancer.getLocOf(dancersTarget);
				const copiedMove = this.dex.getActiveMove(move.id);
				if ((move as any).meloettaResolved) {
					Object.assign(copiedMove, { name: move.name });
					copiedMove.type = move.type;
					copiedMove.category = move.category;
					copiedMove.flags = { ...copiedMove.flags };
					delete copiedMove.flags.sound;
					delete copiedMove.flags.dance;
					if (move.flags.sound) copiedMove.flags.sound = 1;
					if (move.flags.dance) copiedMove.flags.dance = 1;
					(copiedMove as any).meloettaResolved = true;
				}
				if ((move as any).encoreAdaptive) {
					delete copiedMove.flags.sound;
					delete copiedMove.flags.dance;
					if (
						copyAbility === 'performer' &&
						(move as any).encoreDance &&
						(move as any).encoreSound
					) {
						(copiedMove as any).encoreAdaptive = true;
					} else {
						copiedMove.category =
							copyAbility === 'dancer' || (copyAbility === 'performer' && !copySound) ?
								'Physical' :
								'Special';
						copiedMove.flags[copiedMove.category === 'Physical' ? 'dance' : 'sound'] = 1;
					}
				}
				this.runMove(copiedMove, dancer, dancersTargetLoc, {
					sourceEffect: this.dex.abilities.get(copyAbility),
					externalMove: true,
				});
			}
		}
		if (noLock && pokemon.volatiles['lockedmove']) delete pokemon.volatiles['lockedmove'];
		this.battle.faintMessages();
		this.battle.checkWin();

		if (this.battle.gen <= 4) {
			// In gen 4, the outermost move is considered the last move for Copycat
			this.battle.activeMove = oldActiveMove;
		}
	}
	/**
	 * useMove is the "inside" move caller. It handles effects of the
	 * move itself, but not the idea of using the move.
	 *
	 * Most caller effects, like Sleep Talk, Nature Power, Magic Bounce,
	 * etc use useMove.
	 *
	 * The only ones that use runMove are Instruct, Pursuit, and
	 * Dancer.
	 */
	useMove(
		move: Move | string,
		pokemon: Pokemon,
		options?: {
			target?: Pokemon | null,
			sourceEffect?: Effect | null,
			zMove?: string,
			maxMove?: string,
		},
	) {
		// A called move must not inherit its caller's temporary traits.
		const previous = pokemon.borrowedTraits;
		const mimic = !options?.zMove && !options?.maxMove && toID(move) === 'mimic';
		const stolen = mimic && stolenAttack(pokemon);
		const canBorrow = stolen || (mimic && pokemon.m.loveCopy && pokemon.hasAbility('unconditionallove'));
		if (!previous && !canBorrow) return this.resolveMove(move, pokemon, options);
		pokemon.borrowedTraits = undefined;
		const added: string[] = [];
		try {
			if (canBorrow) {
				const id: ID | undefined = stolen ? stolen.ability : pokemon.m.loveAbility;
				const ability = id && id !== 'noability' && !pokemon.hasAbilityOrPassive(id) ? id : undefined;
				const passives = (stolen ? [] : pokemon.m.lovePassives || []).filter((part: string) =>
					!pokemon.hasAbilityOrPassive(part) && !(ability && abilityIncludesComponent(ability, part)));
				for (const part of passives) {
					if (!pokemon.passiveStates[part]) added.push(part);
				}
				const state = ability ? this.battle.initEffectState({ id: ability, target: pokemon }) : undefined;
				pokemon.borrowedTraits = { ability, state, passives };
			}
			return this.resolveMove(move, pokemon, options);
		} finally {
			pokemon.borrowedTraits = previous;
			for (const id of added) delete pokemon.passiveStates[id];
		}
	}

	private resolveMove(move: Move | string, pokemon: Pokemon, options?: Parameters<BattleActions['useMove']>[2]) {
		pokemon.moveThisTurnResult = undefined;
		const oldMoveResult: boolean | null | undefined = pokemon.moveThisTurnResult;
		let moveResult: boolean;
		this.attackResolutionDepth++;
		try {
			moveResult = this.useMoveInner(move, pokemon, options);
		} finally {
			this.attackResolutionDepth--;
		}
		const resolvedMove = this.battle.activeMove;
		finishIgnition(resolvedMove);
		settleRecharge(pokemon, resolvedMove);
		endArsenal(this.battle, resolvedMove);
		this.battle.runEvent(
			'AfterAttackResolved',
			pokemon,
			this.battle.activeTarget,
			this.battle.activeMove,
		);
		settleStars(this.battle, pokemon, resolvedMove);
		settleFinisherCost(this.battle, pokemon, resolvedMove);
		resolveUltraEgoCombat(this.battle, resolvedMove);
		if (oldMoveResult === pokemon.moveThisTurnResult) pokemon.moveThisTurnResult = moveResult;
		return moveResult;
	}
	useMoveInner(
		moveOrMoveName: Move | string,
		pokemon: Pokemon,
		options?: {
			target?: Pokemon | null,
			sourceEffect?: Effect | null,
			zMove?: string,
			maxMove?: string,
		},
	) {
		let target = options?.target;
		let sourceEffect = options?.sourceEffect;
		const zMove = options?.zMove;
		const maxMove = options?.maxMove;
		if (!sourceEffect && this.battle.effect.id) sourceEffect = this.battle.effect;
		if (sourceEffect && ['instruct', 'custapberry'].includes(sourceEffect.id)) sourceEffect = null;

		let move = this.dex.getActiveMove(moveOrMoveName);
		if (!zMove && !maxMove) preparePrideMove(move, pokemon);
		const copied = (move as ActiveMove & { loveCopy?: ID }).loveCopy;
		if (copied) move = Object.assign(this.dex.getActiveMove(copied), move, { id: copied });
		pokemon.lastMoveUsed = move;
		if (move.id === 'weatherball' && zMove) {
			// Z-Weather Ball only changes types if it's used directly,
			// not if it's called by Z-Sleep Talk or something.
			this.battle.singleEvent('ModifyType', move, null, pokemon, target, move, move);
			if (move.type !== 'Normal') sourceEffect = move;
		}
		if (zMove || (move.category !== 'Status' && sourceEffect && (sourceEffect as ActiveMove).isZ)) {
			move = this.getActiveZMove(move, pokemon);
		}
		if (maxMove && move.category !== 'Status') {
			// Max move outcome is dependent on the move type after type modifications from ability and the move itself
			this.battle.singleEvent('ModifyType', move, null, pokemon, target, move, move);
			this.battle.runEvent('ModifyType', pokemon, target, move, move);
		}
		if (
			maxMove ||
			(move.category !== 'Status' && sourceEffect && (sourceEffect as ActiveMove).isMax)
		) {
			move = this.getActiveMaxMove(move, pokemon);
		}

		if (this.battle.activeMove) {
			move.priority = this.battle.activeMove.priority;
			if (this.battle.activeMove.heroPriority && !sourceEffect) move.heroPriority = true;
			if (!move.hasBounced) move.pranksterBoosted = this.battle.activeMove.pranksterBoosted;
		}
		if (move.id === 'decorate' && pokemon.hasAbility('masterpatissier')) move.target = 'normalOrSelf';
		move.target = pokemon.signatureMoveTarget(move);
		if (pokemon.usesFallenStarTarget(move)) move.target = 'adjacentFoe';
		const baseTarget = move.target;
		let targetRelayVar = { target };
		targetRelayVar = this.battle.runEvent(
			'ModifyTarget',
			pokemon,
			target,
			move,
			targetRelayVar,
			true,
		);
		if (targetRelayVar.target !== undefined) target = targetRelayVar.target;
		if (target === undefined) target = this.battle.getRandomTarget(pokemon, move);
		if (move.target === 'self' || move.target === 'allies') {
			target = pokemon;
		}
		if (sourceEffect) {
			move.sourceEffect = sourceEffect.id;
			move.ignoreAbility = (sourceEffect as ActiveMove).ignoreAbility;
		}
		let moveResult = false;

		this.battle.setActiveMove(move, pokemon, target);

		prepareTechnique(pokemon, target, move);
		this.battle.singleEvent('ModifyType', move, null, pokemon, target, move, move);
		this.battle.singleEvent('ModifyMove', move, null, pokemon, target, move, move);
		applyMegaSignatureCategory(move, pokemon);
		if (baseTarget !== move.target) {
			// Target changed in ModifyMove, so we must adjust it here
			// Adjust before the next event so the correct target is passed to the
			// event
			target = this.battle.getRandomTarget(pokemon, move);
		}
		move = this.battle.runEvent('ModifyType', pokemon, target, move, move);
		move = this.battle.runEvent('ModifyMove', pokemon, target, move, move);
		if (move && raidBypassesScreens(pokemon)) move.ignoreScreens = true;
		if (baseTarget !== move.target) {
			// Heavy Artillery keeps the selected primary when it expands into a spread move.
			target = move.heavyArtilleryPrimary ?
				this.battle.getAtSlot(move.heavyArtilleryPrimary) :
				this.battle.getRandomTarget(pokemon, move);
		}
		if (!move || pokemon.fainted) {
			return false;
		}

		// Spend on the actual attempt, never on a preview or once per spread target.
		if (pokemon.side.fortunateWingTurn !== this.battle.turn && move.category !== 'Status' &&
			!move.ohko && !move.damage && !move.damageCallback && !move.flags.futuremove &&
			pokemon.side.active.some(ally => ally?.hp && ally.hasAbilityOrPassive('fortunatewing'))) {
			pokemon.side.fortunateWingTurn = this.battle.turn;
			(move as ActiveMove & { luckyBreak?: boolean }).luckyBreak = true;
			if (typeof move.accuracy === 'number') move.accuracy = Math.min(100, move.accuracy + 10);
			this.battle.add('-activate', pokemon, 'ability: Fortunate Wing', '[msg]');
		}

		let attrs = '';
		if (move.id === 'secretpower' && this.battle.field.isTerrain('midnightzoneterrain'))
			attrs += '|[anim]Dark Void';

		let movename = move.name;
		if (move.id === 'hiddenpower') movename = 'Hidden Power';
		if (sourceEffect) attrs += `|[from] ${sourceEffect.fullname}`;
		if (zMove && move.isZ === true) {
			attrs = `|[anim]${movename}${attrs}`;
			movename = `Z-${movename}`;
		}
		this.battle.addMove('move', pokemon, movename, `${target}${attrs}`);
		// Set Piece is spent at execution, after inability checks, never during move preview.
		if (
			pokemon.hasAbility('setpiece') &&
			pokemon.abilityState.charged &&
			move.type === 'Fire' &&
			move.category !== 'Status'
		) {
			pokemon.abilityState.charged = false;
		}

		if (zMove && !this.runZPower(move, pokemon)) {
			this.battle.add('-fail', pokemon);
			return false;
		}

		if (!target) {
			this.battle.attrLastMove('[notarget]');
			this.battle.add(this.battle.gen >= 5 ? '-fail' : '-notarget', pokemon);
			if (!move.flags.charge || pokemon.volatiles[move.id]) this.battle.field.eclipseAfterAttack(pokemon, move);
			return false;
		}

		const originalTarget = target;
		(move as any).adaptiveOriginalTarget = target;
		const { targets, pressureTargets } = pokemon.getMoveTargets(move, target);
		if (targets.length) {
			target = targets[targets.length - 1]; // in case of redirection
		}
		if (
			this.battle.gameType !== 'freeforall' &&
			move.multihit &&
			targets.length > 1 &&
			move.multihitType !== 'dualwield' &&
			['allAdjacent', 'allAdjacentFoes'].includes(move.target)
		) {
			const selectedTarget = targets.includes(originalTarget) ? originalTarget : target;
			targets.splice(0, targets.length, selectedTarget);
		}
		if (
			this.battle.gameType === 'freeforall' &&
			move.multihitType === 'dualwield' &&
			targets.length > 1
		) {
			const selectedTarget = targets.includes(originalTarget) ? originalTarget : target;
			targets.splice(0, targets.length, selectedTarget);
		}

		const callerMoveForPressure =
			sourceEffect && (sourceEffect as ActiveMove).pp ? (sourceEffect as ActiveMove) : null;
		if (sourceEffect?.id === 'checkhook') {
			let cost = 2;
			for (const pressureTarget of pressureTargets) {
				const extra = this.battle.runEvent('DeductPP', pressureTarget, pokemon, move);
				if (typeof extra === 'number') cost += 2 * extra;
			}
			// Use the actual redirected targets, and never spend a partial counter cost.
			if ((pokemon.getMoveData(move)?.pp || 0) < cost) {
				this.battle.add('-fail', pokemon);
				this.battle.attrLastMove('[still]');
				return false;
			}
			pokemon.deductPP(move, cost);
			this.battle.add(
				'-activate',
				pokemon,
				'ability: Check Hook',
				'[move] Sucker Punch',
				`[number] ${cost}`,
			);
		}
		if (!sourceEffect || callerMoveForPressure || sourceEffect.id === 'pursuit') {
			let extraPP = 0;
			for (const source of pressureTargets) {
				const ppDrop = this.battle.runEvent('DeductPP', source, pokemon, move);
				if (ppDrop !== true) {
					extraPP += ppDrop || 0;
				}
			}
			const chargedMove = callerMoveForPressure || moveOrMoveName;
			if (!extraPP && targets.some(p => p.volatiles.revisiontoll) && pokemon.getMoveData(chargedMove)?.pp &&
				spendRevisionToll(pokemon, targets, move)) extraPP++;
			if (extraPP > 0) {
				pokemon.deductPP(chargedMove, extraPP);
			}
		}

		let tryMoveResult = this.battle.singleEvent('TryMove', move, null, pokemon, target, move);
		if (tryMoveResult) {
			tryMoveResult = this.battle.runEvent('TryMove', pokemon, target, move);
		}
		if (!tryMoveResult) {
			move.mindBlownRecoil = false;
			return tryMoveResult;
		}

		this.battle.singleEvent('UseMoveMessage', move, null, pokemon, target, move);

		if (move.ignoreImmunity === undefined) {
			move.ignoreImmunity = move.category === 'Status';
		}

		if (this.battle.gen !== 4 && move.selfdestruct === 'always') {
			this.battle.faint(pokemon, pokemon, move);
		}

		let damage: number | false | undefined | '' = false;
		if (
			move.target === 'all' ||
			move.target === 'foeSide' ||
			move.target === 'allySide' ||
			move.target === 'allyTeam'
		) {
			damage = this.tryMoveHit(targets, pokemon, move);
			if (damage === this.battle.NOT_FAIL) pokemon.moveThisTurnResult = null;
			if (damage || damage === 0 || damage === undefined) moveResult = true;
		} else {
			if (!targets.length) {
				this.battle.attrLastMove('[notarget]');
				this.battle.add(this.battle.gen >= 5 ? '-fail' : '-notarget', pokemon);
				this.battle.field.eclipseAfterAttack(pokemon, move);
				return false;
			}
			if (this.battle.gen === 4 && move.selfdestruct === 'always') {
				this.battle.faint(pokemon, pokemon, move);
			}
			moveResult = this.trySpreadMoveHit(targets, pokemon, move);
		}
		this.battle.field.eclipseAfterAttack(pokemon, move);
		if (move.selfBoost && moveResult)
			this.moveHit(pokemon, pokemon, move, move.selfBoost, false, true);
		if (!pokemon.hp) {
			this.battle.faint(pokemon, pokemon, move);
		}

		if (!moveResult) {
			this.battle.singleEvent('MoveFail', move, null, target, pokemon, move);
			return false;
		}

		if (
			!(move.hasSheerForce && pokemon.hasAbilityOrPassive('sheerforce')) &&
			!move.flags['futuremove']
		) {
			const originalHp = pokemon.hp;
			this.battle.singleEvent('AfterMoveSecondarySelf', move, null, pokemon, target, move);
			this.battle.runEvent('AfterMoveSecondarySelf', pokemon, target, move);
			if (pokemon && pokemon !== target && move.category !== 'Status') {
				if (pokemon.hp <= pokemon.maxhp / 2 && originalHp > pokemon.maxhp / 2) {
					this.battle.runEvent('EmergencyExit', pokemon, pokemon);
				}
			}
		}

		pokemon.m.lastSuccessfulMove = move.id;
		return true;
	}
	/** NOTE: includes single-target moves */
	trySpreadMoveHit(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove, notActive?: boolean) {
		if (targets.length > 1 && !move.smartTarget) move.spreadHit = true;

		const moveSteps: ((
			targets: Pokemon[],
			pokemon: Pokemon,
			move: ActiveMove,
		) => (number | boolean | '' | undefined)[] | undefined)[] = [
			// 0. check for semi invulnerability
			this.hitStepInvulnerabilityEvent,

			// 1. run the 'TryHit' event (Protect, Magic Bounce, Volt Absorb, etc.) (this is step 2 in gens 5 & 6, and step 4 in gen 4)
			this.hitStepTryHitEvent,

			// 2. check for type immunity (this is step 1 in gens 4-6)
			this.hitStepTypeImmunity,

			// 3. check for various move-specific immunities
			this.hitStepTryImmunity,

			// 4. check accuracy
			this.hitStepAccuracy,

			// 5. break protection effects
			this.hitStepBreakProtect,

			// 6. steal positive boosts (Spectral Thief)
			this.hitStepStealBoosts,

			// 7. loop that processes each hit of the move (has its own steps per iteration)
			this.hitStepMoveHitLoop,
		];
		if (this.battle.gen <= 6) {
			// Swap step 1 with step 2
			[moveSteps[1], moveSteps[2]] = [moveSteps[2], moveSteps[1]];
		}
		if (this.battle.gen === 4) {
			// Swap step 4 with new step 2 (old step 1)
			[moveSteps[2], moveSteps[4]] = [moveSteps[4], moveSteps[2]];
		}

		if (notActive) this.battle.setActiveMove(move, pokemon, targets[0]);

		const hitResult =
			this.battle.singleEvent('Try', move, null, pokemon, targets[0], move) &&
			this.battle.singleEvent('PrepareHit', move, {}, targets[0], pokemon, move) &&
			this.battle.runEvent('PrepareHit', pokemon, targets[0], move);
		if (!hitResult) {
			if (hitResult === false) {
				this.battle.add('-fail', pokemon);
				this.battle.attrLastMove('[still]');
			}
			return hitResult === this.battle.NOT_FAIL;
		}

		// Targets have been resolved and the move is executing, before protection/immunity/accuracy.
		this.battle.runEvent('MoveTargeted', targets, pokemon, move);
		// Check Hook can KO the attacker before its already-announced move hits.
		if ((move as any).checkHookInterrupted) return false;
		if ((move as any).checkHookTargets?.length) {
			targets = targets.filter(target => target.hp && target.isActive);
			if (!targets.length) return false;
		}
		let atLeastOneFailure = false;
		for (const step of moveSteps) {
			const hitResults: (number | boolean | '' | undefined)[] | undefined = step.call(
				this,
				targets,
				pokemon,
				move,
			);
			if (!hitResults) continue;
			if (step !== this.hitStepMoveHitLoop) {
				for (let i = 0; i < targets.length; i++) {
					if (!hitResults[i] && hitResults[i] !== 0) failedAttempt(pokemon, move, targets[i]);
				}
			}
			targets = targets.filter((val, i) => hitResults[i] || hitResults[i] === 0);
			atLeastOneFailure = atLeastOneFailure || hitResults.some(val => val === false);
			if (move.smartTarget && atLeastOneFailure) move.smartTarget = false;
			if (!targets.length) {
				// console.log(step.name);
				break;
			}
		}

		move.hitTargets = targets;
		const moveResult = !!targets.length;
		if (!moveResult && !atLeastOneFailure) pokemon.moveThisTurnResult = null;
		const hitSlot = targets.map(p => p.getSlot());
		if (move.spreadHit) this.battle.attrLastMove('[spread] ' + hitSlot.join(','));
		adaptiveAfterMove(this.battle, pokemon, move);
		// Delayed attacks do not pass through runMove's normal AfterMove boundary.
		if (notActive) {
			this.battle.runEvent('AfterTargetedMove', pokemon, targets[0], move);
		}
		return moveResult;
	}
	waterShurikenTargetHasWaterImmunity(target: Pokemon) {
		return target.hasAbility([
			'auroraresonance',
			'dryskin',
			'parasitism',
			'safeharbor',
			'zen',
			'stormdrain',
			'waterabsorb',
			'tidalwave',
		]);
	}
	canChainHitTarget(target: Pokemon, pokemon: Pokemon, move: ActiveMove) {
		move = adaptiveMoveView(move, pokemon, target);
		if (
			!target.hp ||
			target.fainted ||
			target.isProtected() ||
			target.isSemiInvulnerable() ||
			!this.battle.validTarget(target, pokemon, move.target) ||
			!target.runImmunity(move)
		)
			return false;
		if (move.ignoreAbility) return true;
		const immuneAbilities: [string, string[]][] = [
			[
				'Water',
				[
					'auroraresonance',
					'dryskin',
					'parasitism',
					'safeharbor',
					'zen',
					'stormdrain',
					'waterabsorb',
					'tidalwave',
				],
			],
			['Electric', ['lightningrod', 'motordrive', 'voltabsorb', 'livewire']],
			['Fire', ['wellbakedbody']],
			['Grass', ['sapsipper']],
			['Ground', ['eartheater', 'treasuretitan']],
		];
		if (
			immuneAbilities.some(
				([type, abilities]) => this.battle.movehasType(move, type) && target.hasAbility(abilities),
			)
		)
			return false;
		return !(
			this.battle.movehasType(move, 'Fire') &&
			!this.battle.field.isTerrain('coldeclipseterrain') &&
			target.hasAbilityOrPassive('flashfire')
		);
	}
	redirectWaterShurikenFromProtect(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		if (move.id !== 'watershuriken') return;
		for (const [i, target] of targets.entries()) {
			if (!target?.isProtected() || this.waterShurikenTargetHasWaterImmunity(target)) continue;
			const candidates = pokemon
				.foes()
				.filter(foe => foe && foe !== target && this.canChainHitTarget(foe, pokemon, move));
			if (!candidates.length) continue;
			const newTarget = this.battle.sample(candidates);
			this.battle.add('-message', `${move.name} slipped past Protect toward ${newTarget.name}!`);
			targets[i] = newTarget;
		}
	}
	focusSpiralEvolutionSpreadFromProtect(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		if (!['twineedle', 'doublehit'].includes(move.id) || !pokemon.hasAbility('spiralevolution'))
			return;
		const unprotectedTargets = targets.filter(
			target => target?.hp && !target.fainted && !target.isProtected(),
		);
		if (!unprotectedTargets.length) return;
		for (const [i, target] of targets.entries()) {
			if (target?.isProtected()) targets[i] = this.battle.sample(unprotectedTargets);
		}
	}
	focusSmartTargetFromProtect(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		if (!move.smartTarget || targets.length < 2) return;
		const unprotectedTargets = targets.filter(
			target =>
				target?.hp && !target.fainted && !target.isProtected() && !target.isSemiInvulnerable(),
		);
		if (!unprotectedTargets.length) return;
		for (const [i, target] of targets.entries()) {
			if (target?.isProtected() || target?.isSemiInvulnerable()) {
				targets[i] = this.battle.sample(unprotectedTargets);
			}
		}
	}
	hitStepInvulnerabilityEvent(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		this.focusSmartTargetFromProtect(targets, pokemon, move);
		if (move.id === 'helpinghand') return new Array(targets.length).fill(true);
		const hitResults: boolean[] = [];
		for (const [i, target] of targets.entries()) {
			if (target.volatiles['commanding']) {
				hitResults[i] = false;
			} else if (this.battle.gen >= 8 && move.id === 'toxic' && pokemon.hasType('Poison')) {
				hitResults[i] = true;
			} else {
				hitResults[i] = this.battle.runEvent('Invulnerability', target, pokemon, move);
				if (!hitResults[i] && move.name === 'Pivot Kick') (move as ActiveMove & { rebounded?: boolean }).rebounded = true;
			}
			if (hitResults[i] === false) {
				if (move.smartTarget) {
					move.smartTarget = false;
				} else {
					if (!move.spreadHit) this.battle.attrLastMove('[miss]');
					this.battle.add('-miss', pokemon, target);
				}
				this.battle.runEvent('Miss', pokemon, target, move);
			}
		}
		return hitResults;
	}
	hitStepTryHitEvent(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		this.redirectWaterShurikenFromProtect(targets, pokemon, move);
		this.focusSpiralEvolutionSpreadFromProtect(targets, pokemon, move);
		const hitResults = targets.map(target => {
			// Target-specific move views must share protection results with the executing move.
			target.getMoveHitData(move);
			return this.battle.runEvent(
				'TryHit',
				target,
				pokemon,
				adaptiveMoveView(move, pokemon, target),
			);
		});
		if (!hitResults.includes(true) && hitResults.includes(false)) {
			this.battle.add('-fail', pokemon);
			this.battle.attrLastMove('[still]');
		}
		for (const i of targets.keys()) {
			if (hitResults[i] !== this.battle.NOT_FAIL) hitResults[i] = hitResults[i] || false;
		}
		return hitResults;
	}
	hitStepTypeImmunity(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		if (move.ignoreImmunity === undefined) {
			move.ignoreImmunity = move.category === 'Status';
		}

		const hitResults = [];
		for (const i of targets.keys()) {
			const targetMove = adaptiveMoveView(move, pokemon, targets[i]);
			adaptiveCountertype(targets[i], pokemon, targetMove);
			const target = targets[i];
			hitResults[i] = target.runImmunity(targetMove, !move.smartTarget);
			const conversion = pokemon.volatiles.electrify;
			if (!hitResults[i] && conversion?.frillMove === move && conversion.frillCaster === target &&
				targetMove.type === 'Electric' && target.hasType('Ground') && target.hasAbility('frillflash') &&
				target.m.frillHealEntry !== target.m.ultraRivalryEntryToken) {
				target.m.frillHealEntry = target.m.ultraRivalryEntryToken;
				this.battle.heal(target.baseMaxhp / 8, target, target, this.dex.abilities.get('frillflash'));
			}
		}

		return hitResults;
	}
	hitStepTryImmunity(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		const hitResults = [];
		for (const [i, target] of targets.entries()) {
			if (
				this.battle.gen >= 6 &&
				move.flags['powder'] &&
				target !== pokemon &&
				!this.dex.getImmunity('powder', target)
			) {
				this.battle.debug('natural powder immunity');
				this.battle.add('-immune', target);
				hitResults[i] = false;
			} else if (!this.battle.singleEvent('TryImmunity', move, {}, target, pokemon, move)) {
				this.battle.add('-immune', target);
				hitResults[i] = false;
			} else if (
				this.battle.gen >= 7 &&
				move.pranksterBoosted &&
				(pokemon.hasAbilityOrPassive('prankster') || pokemon.hasAbility('colourlessking')) &&
				!targets[i].isAlly(pokemon) &&
				!this.dex.getImmunity('prankster', target)
			) {
				this.battle.debug('natural prankster immunity');
				if (target.illusion || !(move.status && !this.dex.getImmunity(move.status, target))) {
					this.battle.hint('Since gen 7, Dark is immune to Prankster moves.');
				}
				this.battle.add('-immune', target);
				hitResults[i] = false;
			} else {
				hitResults[i] = true;
			}
		}
		return hitResults;
	}
	applyBeatdownMissBoost(pokemon: Pokemon, move: ActiveMove) {
		if (!pokemon.hp || pokemon.fainted || pokemon.m.beatdownMissSpent) return;
		// A capped or prevented boost still spends this actual entry's one opportunity.
		pokemon.m.beatdownMissSpent = true;
		this.battle.boost({ atk: 2 }, pokemon, pokemon, move);
	}
	hitStepAccuracy(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		const hitResults = [];
		for (const [i, target] of targets.entries()) {
			this.battle.activeTarget = target;
			// calculate true accuracy
			let accuracy = adaptiveMoveView(move, pokemon, target).accuracy;
			if (move.ohko) {
				// bypasses accuracy modifiers
				if (!target.isSemiInvulnerable()) {
					accuracy = 30;
					if (move.ohko === 'Ice' && this.battle.gen >= 7 && !pokemon.hasType('Ice')) {
						accuracy = 20;
					}
					if (
						!target.volatiles['dynamax'] &&
						pokemon.level >= target.level &&
						(move.ohko === true || !target.hasType(move.ohko))
					) {
						accuracy += pokemon.level - target.level;
					} else {
						this.battle.add('-immune', target, '[ohko]');
						hitResults[i] = false;
						continue;
					}
				}
			} else {
				accuracy = this.battle.runEvent('ModifyAccuracy', target, pokemon, move, accuracy);
				if (accuracy !== true) {
					let boost = 0;
					if (!move.ignoreAccuracy) {
						const boosts = this.battle.runEvent('ModifyBoost', pokemon, null, null, {
							...pokemon.boosts,
						});
						boost = this.battle.clampIntRange(boosts['accuracy'], -6, 6);
					}
					if (!move.ignoreEvasion) {
						const boosts = this.battle.runEvent('ModifyBoost', target, null, null, {
							...target.boosts,
						});
						if (boosts.evasion > 0 && move.ignorePositiveEvasion) boosts.evasion = 0;
						boost = this.battle.clampIntRange(boost - boosts['evasion'], -6, 6);
					}
					if (boost > 0) {
						accuracy = this.battle.trunc((accuracy * (3 + boost)) / 3);
					} else if (boost < 0) {
						accuracy = this.battle.trunc((accuracy * 3) / (3 - boost));
					}
				}
			}
			if (
				move.alwaysHit ||
				(move.id === 'toxic' && this.battle.gen >= 8 && pokemon.hasType('Poison')) ||
				(move.target === 'self' && move.category === 'Status' && !target.isSemiInvulnerable())
			) {
				accuracy = true; // bypasses ohko accuracy modifiers
			} else {
				accuracy = this.battle.runEvent('Accuracy', target, pokemon, move, accuracy);
			}
			if (accuracy !== true && !this.battle.randomChance(accuracy, 100)) {
				if (move.name === 'Pivot Kick') (move as ActiveMove & { rebounded?: boolean }).rebounded = true;
				if (move.smartTarget) {
					move.smartTarget = false;
				} else {
					if (!move.spreadHit) this.battle.attrLastMove('[miss]');
					this.battle.add('-miss', pokemon, target);
				}
				if (!move.ohko && pokemon.hasItem('blunderpolicy') && pokemon.useItem()) {
					this.battle.boost({ spe: 2 }, pokemon);
				}
				this.battle.runEvent('Miss', pokemon, target, move);
				// First-hit and later-hit misses share one budget for this actual entry.
				if (move.id === 'beatdown') this.applyBeatdownMissBoost(pokemon, move);
				hitResults[i] = false;
				continue;
			}
			hitResults[i] = true;
		}
		return hitResults;
	}
	hitStepBreakProtect(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		if (move.breaksProtect) {
			const spiralMove = move as ActiveMove & {
				spiralEvolutionBreaksProtect?: boolean,
				spiralEvolutionProtectedTargets?: Pokemon[],
				fallenStarBreaksProtect?: boolean,
				fallenStarProtectedTargets?: Pokemon[],
				spitUpBreaksProtect?: boolean,
				spitUpProtectedTargets?: Pokemon[],
			};
			for (const target of targets) {
				let broke = false;
				if (spiralMove.spiralEvolutionBreaksProtect && target.isProtected()) {
					if (!spiralMove.spiralEvolutionProtectedTargets)
						spiralMove.spiralEvolutionProtectedTargets = [];
					spiralMove.spiralEvolutionProtectedTargets.push(target);
				}
				if (spiralMove.fallenStarBreaksProtect && target.isProtected()) {
					if (!spiralMove.fallenStarProtectedTargets) spiralMove.fallenStarProtectedTargets = [];
					spiralMove.fallenStarProtectedTargets.push(target);
				}
				if (spiralMove.spitUpBreaksProtect && target.isProtected()) {
					if (!spiralMove.spitUpProtectedTargets) spiralMove.spitUpProtectedTargets = [];
					spiralMove.spitUpProtectedTargets.push(target);
				}
				for (const effectid of [
					'banefulbunker',
					'burningbulwark',
					'kingsshield',
					'obstruct',
					'protect',
					'silktrap',
					'spikyshield',
				]) {
					if (target.removeVolatile(effectid)) broke = true;
				}
				if (this.battle.gen >= 6 || !target.isAlly(pokemon)) {
					for (const effectid of ['craftyshield', 'matblock', 'quickguard', 'wideguard']) {
						if (target.side.removeSideCondition(effectid)) broke = true;
					}
				}
				if (broke) {
					if (move.id === 'feint') {
						if (this.battle.gen === 9) target.getMoveHitData(move).feintBrokeProtection = true;
						this.battle.add('-activate', target, 'move: Feint');
					} else {
						this.battle.add('-activate', target, `move: ${move.name}`, '[broken]');
					}
					if (this.battle.gen >= 6) delete target.volatiles['stall'];
				}
			}
		}
		return undefined;
	}
	hitStepStealBoosts(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		const target = targets[0]; // hardcoded
		if (move.stealsBoosts) {
			const boosts: SparseBoostsTable = {};
			let stolen = false;
			let statName: BoostID;
			for (statName in target.boosts) {
				const stage = target.boosts[statName];
				if (stage > 0) {
					boosts[statName] = stage;
					stolen = true;
				}
			}
			if (stolen) {
				this.battle.attrLastMove('[still]');
				this.battle.add('-clearpositiveboost', target, pokemon, 'move: ' + move.name);
				this.battle.boost(boosts, pokemon, pokemon);

				let statName2: BoostID;
				for (statName2 in boosts) {
					boosts[statName2] = 0;
				}
				target.setBoost(boosts);
				if (move.id === 'spectralthief') {
					target.getMoveHitData(move).stoleBoosts = true;
					this.battle.addMove('-anim', pokemon, 'Spectral Thief', target);
				}
			}
		}
		return undefined;
	}
	afterMoveSecondaryEvent(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		// console.log(`${targets}, ${pokemon}, ${move}`)
		if (!(move.hasSheerForce && pokemon.hasAbilityOrPassive('sheerforce'))) {
			this.battle.singleEvent('AfterMoveSecondary', move, null, targets[0], pokemon, move);
			this.battle.runEvent('AfterMoveSecondary', targets, pokemon, move);
		}
		return undefined;
	}
	/** NOTE: used only for moves that target sides/fields rather than pokemon */
	tryMoveHit(
		targetOrTargets: Pokemon | Pokemon[],
		pokemon: Pokemon,
		move: ActiveMove,
	): number | undefined | false | '' {
		const target = Array.isArray(targetOrTargets) ? targetOrTargets[0] : targetOrTargets;
		const targets = Array.isArray(targetOrTargets) ? targetOrTargets : [target];

		this.battle.setActiveMove(move, pokemon, targets[0]);

		let hitResult =
			this.battle.singleEvent('Try', move, null, pokemon, target, move) &&
			this.battle.singleEvent('PrepareHit', move, {}, target, pokemon, move) &&
			this.battle.runEvent('PrepareHit', pokemon, target, move);
		if (!hitResult) {
			if (hitResult === false) {
				this.battle.add('-fail', pokemon);
				this.battle.attrLastMove('[still]');
			}
			return false;
		}

		const isFFAHazard = move.target === 'foeSide' && this.battle.gameType === 'freeforall';
		if (move.target === 'all') {
			hitResult = this.battle.runEvent('TryHitField', target, pokemon, move);
		} else if (isFFAHazard) {
			const hitResults: any[] = this.battle.runEvent('TryHitSide', targets, pokemon, move);
			// if some side blocked the move, prevent the move from executing against any other sides
			if (hitResults.some(result => !result)) return false;
			hitResult = true;
		} else {
			hitResult = this.battle.runEvent('TryHitSide', target, pokemon, move);
		}
		if (!hitResult) {
			if (hitResult === false) {
				this.battle.add('-fail', pokemon);
				this.battle.attrLastMove('[still]');
			}
			return false;
		}
		return this.moveHit(isFFAHazard ? targets : target, pokemon, move);
	}
	hitStepMoveHitLoop(targets: Pokemon[], pokemon: Pokemon, move: ActiveMove) {
		// Temporary name
		let damage: (number | boolean | undefined)[] = [];
		for (const i of targets.keys()) {
			damage[i] = 0;
		}
		move.totalDamage = 0;
		pokemon.lastDamage = 0;
		let targetHits = move.multihit || 1;
		if (Array.isArray(targetHits)) {
			const twinTails = targetHits[0] === 2 && targetHits[1] === 5 && pokemon.hasAbilityOrPassive('twintails');
			if ((move as any).silkenSalvo) {
				targetHits = pokemon.hasItem('loadeddice') ? 5 : this.battle.sample([2, 2, 3, 3, 4, 5]);
			} else if (pokemon.hasItem('loadeddice')) {
				targetHits = 5 + this.battle.random(2);
				// yes, it's hardcoded... meh
			} else if (targetHits[0] === 2 && targetHits[1] === 5) {
				if (this.battle.gen >= 5) {
					// 35-35-15-15 out of 100 for 2-3-4-5 hits
					targetHits = this.battle.sample([
						2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5,
					]);
				} else {
					targetHits = this.battle.sample([2, 2, 2, 3, 3, 3, 4, 5]);
				}
			} else {
				targetHits = this.battle.random(targetHits[0], targetHits[1] + 1);
			}
			// Preserve the usual hit distribution above the floor, including the five-hit ceiling with Loaded Dice.
			if (twinTails) targetHits = Math.min(5, Math.max(3, targetHits));
		}
		if (targetHits === 10 && pokemon.hasItem('loadeddice')) targetHits = 5 + this.battle.random(2);
		targetHits = Math.floor(targetHits);
		let nullDamage = true;
		let successfulDualWieldHits = 0;
		const receivedHits = new Map<Pokemon, { hits: number, damagedHP: boolean }>();
		let moveDamage: (number | boolean | undefined)[] = [];
		const originalMultihitTarget = targets.find(target => !!target) || null;
		const twinStrike = ['twincannons', 'twinblades'].includes(move.multihitType || '');
		// Snapshot identities: a switch-in must never inherit the second strike.
		const battleBondFoes = move.id === 'watershuriken' ? pokemon.foes().slice() : [];
		let battleBondHitOffset = 0;
		// There is no need to recursively check the ´sleepUsable´ flag as Sleep Talk can only be used while asleep.
		const isSleepUsable = move.sleepUsable || this.dex.moves.get(move.sourceEffect).sleepUsable;

		let targetsCopy: (Pokemon | false | null)[] = targets.slice(0);
		let hit: number;
		for (hit = 1; hit <= targetHits; hit++) {
			if (damage.includes(false)) break;
			if (
				move.angeFlower &&
				hit > 1 &&
				(!move.angeFlowerReady ||
					!pokemon.hp ||
					!pokemon.isActive ||
					!pokemon.hasAbility('ange') ||
					!originalMultihitTarget?.hp ||
					!originalMultihitTarget.isActive)
			)
				break;
			if (battleBondHitOffset && (!pokemon.hp || pokemon.fainted || !pokemon.isActive)) break;
			if (twinStrike && (!pokemon.hp || pokemon.fainted || !pokemon.isActive)) break;
			if (hit > 1 && pokemon.status === 'slp' && (!isSleepUsable || this.battle.gen === 4)) break;
			(move as any).spilloverDamageModifier = undefined;
			if (
				(twinStrike || move.fallenStarSingleTarget) &&
				hit > 1 &&
				(!originalMultihitTarget?.hp || !originalMultihitTarget.isActive)
			)
				break;
			if (
				hit > 1 &&
				move.multihitType === 'dualwield' &&
				!move.dualWieldFullPower &&
				!move.fallenStarSingleTarget
			) {
				const livingFoes = pokemon.foes().filter(foe => this.canChainHitTarget(foe, pokemon, move));
				if (!livingFoes.length) break;
				targets = [this.battle.sample(livingFoes)];
				damage = [0];
				if (targets[0] !== originalMultihitTarget) move.smartTarget = false;
			}
			if (hit > 1 && move.dualWieldFullPower && !move.fallenStarSingleTarget) {
				const livingFoes = pokemon.foes().filter(foe => this.canChainHitTarget(foe, pokemon, move));
				if (!livingFoes.length) break;
				const otherFoes = livingFoes.filter(foe => foe !== originalMultihitTarget);
				targets = [this.battle.sample(otherFoes.length ? otherFoes : livingFoes)];
				damage = [0];
				move.smartTarget = false;
			}
			if (targets.every(target => !target?.hp)) {
				const remainingFoes = battleBondHitOffset ?
					battleBondFoes.filter(
						foe =>
							foe.isActive &&
							!foe.isAlly(pokemon) &&
							this.canChainHitTarget(foe, pokemon, move),
					) :
					[];
				const spilloverTarget = battleBondHitOffset ?
					remainingFoes.length ?
						this.battle.sample(remainingFoes) :
						null :
					originalMultihitTarget &&
					this.getMultihitSpilloverTarget(
						originalMultihitTarget,
						pokemon,
						move,
						hit,
						targetHits,
					);
				if (!spilloverTarget) break;
				targets = [spilloverTarget];
				damage = [0];
				move.smartTarget = false;
			}
			move.hit = hit - battleBondHitOffset;
			move.lastHit = hit === targetHits;
			if (move.smartTarget && targets.length > 1) {
				targetsCopy = [targets[hit - 1]];
				damage = [damage[hit - 1]];
			} else {
				targetsCopy = targets.slice(0);
			}
			const targetsHadHP = targetsCopy.map(target => !!target && target.hp > 0);
			const target = targetsCopy[0]; // some relevant-to-single-target-moves-only things are hardcoded
			if (target && hit > 1 && target !== originalMultihitTarget) {
				if (this.battle.runEvent('Invulnerability', target, pokemon, move) === false) {
					this.battle.add('-miss', pokemon, target);
					this.battle.runEvent('Miss', pokemon, target, move);
					continue;
				}
				const tryHit = this.battle.runEvent('TryHit', [target], pokemon, move)[0];
				if (!tryHit || !target.runImmunity(adaptiveMoveView(move, pokemon, target), true)) continue;
			}
			if (target && typeof move.smartTarget === 'boolean') {
				if (hit > 1) {
					this.battle.addMove('-anim', pokemon, move.name, target);
				} else {
					this.battle.retargetLastMove(target);
				}
			}

			// Triple Kick checks after its first hit; Dual Wield checks both hits independently.
			const dualWieldAccuracyCheck =
				move.multihitType === 'dualwield' && move.dualWieldAccuracy !== undefined;
			if (target && ((move.multiaccuracy && hit > 1) || dualWieldAccuracyCheck)) {
				let accuracy = dualWieldAccuracyCheck ? move.dualWieldAccuracy! : move.accuracy;
				const boostTable = [1, 4 / 3, 5 / 3, 2, 7 / 3, 8 / 3, 3];
				if (accuracy !== true) {
					if (!move.ignoreAccuracy) {
						const boosts = this.battle.runEvent('ModifyBoost', pokemon, null, null, {
							...pokemon.boosts,
						});
						const boost = this.battle.clampIntRange(boosts['accuracy'], -6, 6);
						if (boost > 0) {
							accuracy *= boostTable[boost];
						} else {
							accuracy /= boostTable[-boost];
						}
					}
					if (!move.ignoreEvasion) {
						const boosts = this.battle.runEvent('ModifyBoost', target, null, null, {
							...target.boosts,
						});
						if (boosts.evasion > 0 && move.ignorePositiveEvasion) boosts.evasion = 0;
						const boost = this.battle.clampIntRange(boosts['evasion'], -6, 6);
						if (boost > 0) {
							accuracy /= boostTable[boost];
						} else if (boost < 0) {
							accuracy *= boostTable[-boost];
						}
					}
				}
				accuracy = this.battle.runEvent('ModifyAccuracy', target, pokemon, move, accuracy);
				if (!move.alwaysHit) {
					accuracy = this.battle.runEvent('Accuracy', target, pokemon, move, accuracy);
					if (accuracy !== true && !this.battle.randomChance(accuracy, 100)) {
						if (!dualWieldAccuracyCheck) {
							if (move.id === 'beatdown') {
								this.battle.add('-miss', pokemon, target);
								if (
									!target.isSemiInvulnerable() &&
									pokemon.hasItem('blunderpolicy') &&
									pokemon.useItem()
								) {
									this.battle.boost({ spe: 2 }, pokemon);
								}
								this.battle.runEvent('Miss', pokemon, target, move);
								this.applyBeatdownMissBoost(pokemon, move);
							}
							break;
						}
						this.battle.add('-miss', pokemon, target);
						if (pokemon.hasItem('blunderpolicy') && pokemon.useItem()) {
							this.battle.boost({ spe: 2 }, pokemon);
						}
						this.battle.runEvent('Miss', pokemon, target, move);
						continue;
					}
				}
			}

			const moveData = move;
			if (!moveData.flags) moveData.flags = {};

			let moveDamageThisHit;
			// Keep the original identities: Substitute hits replace their target with null.
			const hitTargets = targetsCopy.slice();
			// Modifies targetsCopy (which is why it's a copy)
			[moveDamageThisHit, targetsCopy] = this.spreadMoveHit(targetsCopy, pokemon, move, moveData);
			for (const [i, damageThisHit] of moveDamageThisHit.entries()) {
				const hitTarget = hitTargets[i];
				if (
					!hitTarget ||
					hitTarget === pokemon ||
					(typeof damageThisHit !== 'number' && damageThisHit !== true)
				)
					continue;
				const record = receivedHits.get(hitTarget) || { hits: 0, damagedHP: false };
				record.hits++;
				record.damagedHP ||= typeof damageThisHit === 'number' && !!targetsCopy[i];
				receivedHits.set(hitTarget, record);
			}
			// When Dragon Darts targets two different pokemon, targetsCopy is a length 1 array each hit
			// so spreadMoveHit returns a length 1 damage array
			if (move.smartTarget) {
				moveDamage.push(...moveDamageThisHit);
			} else {
				moveDamage = moveDamageThisHit;
			}

			if (!moveDamage.some(val => val !== false)) break;
			nullDamage = false;
			if (move.multihitType === 'dualwield') successfulDualWieldHits++;

			for (const [i, md] of moveDamage.entries()) {
				if (move.smartTarget && i !== hit - 1) continue;
				// Damage from each hit is individually counted for the
				// purposes of Counter, Metal Burst, and Mirror Coat.
				damage[i] = md === true || !md ? 0 : md;
				// Total damage dealt is accumulated for the purposes of recoil (Parental Bond).
				move.totalDamage += damage[i];
			}
			if (move.mindBlownRecoil) {
				const hpBeforeRecoil = pokemon.hp;
				this.battle.damage(
					Math.round(pokemon.maxhp / 2),
					pokemon,
					pokemon,
					this.dex.conditions.get(move.id),
					true,
				);
				move.mindBlownRecoil = false;
				if (pokemon.hp <= pokemon.maxhp / 2 && hpBeforeRecoil > pokemon.maxhp / 2) {
					this.battle.runEvent('EmergencyExit', pokemon, pokemon);
				}
			}
			this.battle.eachEvent('Update');
			if (
				move.id === 'watershuriken' &&
				!battleBondHitOffset &&
				!pokemon.bondTriggered &&
				!pokemon.transformed &&
				pokemon.hp &&
				pokemon.hasAbility('battlebond') &&
				['greninja', 'greninjabond'].includes(pokemon.species.id) &&
				this.battle.faintQueue.some(
					faint =>
						faint.source === pokemon &&
						faint.effect?.id === move.id &&
						!faint.target.isAlly(pokemon),
				)
			) {
				// Finalize the KO now so Battle Bond installs Ash's stats, ability, and passives before the next hit.
				this.battle.faintMessages(false, false, false);
				if (
					pokemon.hp &&
					pokemon.isActive &&
					pokemon.species.id === 'greninjaash' &&
					pokemon.hasAbility('shadowbond')
				) {
					const ashMove = this.dex.getActiveMove(move.id);
					this.battle.singleEvent('ModifyMove', ashMove, null, pokemon, target, ashMove, ashMove);
					move.basePower = ashMove.basePower;
					move.category = ashMove.category;
					move.multihit = ashMove.multihit;
					move.willCrit = ashMove.willCrit;
					this.battle.singleEvent(
						'ModifyMove',
						pokemon.getAbility(),
						pokemon.abilityState,
						pokemon,
						target,
						move,
						move,
					);
					battleBondHitOffset = hit;
					targetHits = hit + Number(ashMove.multihit);
					move.lastHit = false;
				}
			}
			if (
				!twinStrike &&
				!move.fallenStarSingleTarget &&
				!battleBondHitOffset &&
				hit < targetHits &&
				targets.every(defender => !defender?.hp)
			) {
				const spilloverTarget =
					originalMultihitTarget &&
					this.getMultihitSpilloverTarget(
						originalMultihitTarget,
						pokemon,
						move,
						hit + 1,
						targetHits,
					);
				if (spilloverTarget) {
					targets = [spilloverTarget];
					damage = [0];
					move.smartTarget = false;
				}
			}
			if ((move as any).shadowCurrentExtraHit && !(move as any).shadowCurrentExtraHitUsed) {
				const gotKO = targetsCopy.some((defender, i) => targetsHadHP[i] && defender && !defender.hp);
				if (gotKO) {
					(move as any).shadowCurrentExtraHitUsed = true;
					targetHits++;
					move.lastHit = false;
				}
			}
			// Singles/doubles must stop between strikes after the user faints, including split-target moves.
			// FFA multi-target continuation is intentional and remains unchanged.
			if (
				!pokemon.hp &&
				(targets.length === 1 ||
					this.battle.gameType === 'singles' ||
					this.battle.gameType === 'doubles')
			) {
				hit++; // report the correct number of hits for multihit moves
				break;
			}
		}
		if (move.multihitType === 'starboxer' && pokemon.hp && !nullDamage) {
			(move as any).starBoxerFinishing = true;
			if ((move as any).starBoxerSelfTargets)
				this.selfDrops((move as any).starBoxerSelfTargets, pokemon, move, move);
			if ((move as any).starBoxerSecondaryTargets)
				this.secondaries((move as any).starBoxerSecondaryTargets, pokemon, move, move);
		}
		finishCorneredAttack(move);
		finishRaidMove(pokemon, move);
		finishResponseMove(pokemon, move);
		// hit is 1 higher than the actual hit count
		if (hit === 1) return damage.fill(false);
		if (nullDamage) damage.fill(false);
		this.battle.faintMessages(false, false, !pokemon.hp);
		if (move.multihit && typeof move.smartTarget !== 'boolean' && !move.dualWieldFullPower) {
			const hitCount = move.multihitType === 'dualwield' ? successfulDualWieldHits : hit - 1;
			if (hitCount) this.battle.add('-hitcount', targets[0], hitCount);
		}

		if ((move.recoil || move.id === 'chloroblast') && move.totalDamage) {
			const hpBeforeRecoil = pokemon.hp;
			this.battle.damage(
				this.calcRecoilDamage(move.totalDamage, move, pokemon),
				pokemon,
				pokemon,
				'recoil',
			);
			if (pokemon.hp <= pokemon.maxhp / 2 && hpBeforeRecoil > pokemon.maxhp / 2) {
				this.battle.runEvent('EmergencyExit', pokemon, pokemon);
			}
		}

		if (move.struggleRecoil) {
			const hpBeforeRecoil = pokemon.hp;
			let recoilDamage;
			if (this.dex.gen >= 5) {
				recoilDamage = this.battle.clampIntRange(Math.round(pokemon.baseMaxhp / 4), 1);
			} else {
				recoilDamage = this.battle.clampIntRange(this.battle.trunc(pokemon.maxhp / 4), 1);
			}
			this.battle.directDamage(recoilDamage, pokemon, pokemon, {
				id: 'strugglerecoil',
			} as Condition);
			if (pokemon.hp <= pokemon.maxhp / 2 && hpBeforeRecoil > pokemon.maxhp / 2) {
				this.battle.runEvent('EmergencyExit', pokemon, pokemon);
			}
		}

		// smartTarget messes up targetsCopy, but smartTarget should in theory ensure that targets will never fail, anyway
		if (move.smartTarget) {
			targetsCopy = targets.slice(0);
		}

		for (const [i, target] of targetsCopy.entries()) {
			if (target && pokemon !== target) {
				target.gotAttacked(move, moveDamage[i] as number | false | undefined, pokemon);
			}
		}

		for (const [target, record] of receivedHits) {
			// Preserve local Substitute semantics: sub-only sequences do not add progress,
			// but successful sub hits count if this target also took HP damage.
			if (!record.damagedHP) continue;
			target.timesAttacked += record.hits;
			target.m.rageFistBonus = Math.min(100, (target.m.rageFistBonus || 0) + 20 * record.hits);
			this.battle.add('-ragefist', target, target.m.rageFistBonus);
		}

		if (move.ohko && !targets[0].hp) this.battle.add('-ohko');

		if (!damage.some(val => !!val || val === 0)) return damage;

		this.battle.eachEvent('Update');

		this.afterMoveSecondaryEvent(
			targetsCopy.filter(val => !!val),
			pokemon,
			move,
		);

		if (!(move.hasSheerForce && pokemon.hasAbilityOrPassive('sheerforce'))) {
			for (const [i, d] of damage.entries()) {
				// There are no multihit spread moves, so it's safe to use move.totalDamage for multihit moves
				// The previous check was for `move.multihit`, but that fails for Dragon Darts
				const curDamage = targets.length === 1 ? move.totalDamage : d;
				if (typeof curDamage === 'number' && targets[i].hp) {
					const targetHPBeforeDamage = (targets[i].hurtThisTurn || 0) + curDamage;
					if (
						targets[i].hp <= targets[i].maxhp / 2 &&
						targetHPBeforeDamage > targets[i].maxhp / 2
					) {
						this.battle.runEvent('EmergencyExit', targets[i], pokemon);
					}
				}
			}
		}

		return damage;
	}

	getMultihitSpilloverTarget(
		originalTarget: Pokemon,
		pokemon: Pokemon,
		move: ActiveMove,
		hit: number,
		targetHits: number,
	) {
		if (
			move.angeFlower ||
			(move as any).mycelialBond ||
			(move as any).twinCrests
		)
			return null;
		if (hit > targetHits || move.multihitType === 'starboxer') return null;
		const parentalLike = ['parentalbond', 'hydrabond'].includes(move.multihitType || '');
		if (!parentalLike && !move.multihit) return null;
		if (this.battle.gameType === 'freeforall') {
			const targets = pokemon
				.foes()
				.filter(
					target => target !== originalTarget && this.canChainHitTarget(target, pokemon, move),
				);
			if (!targets.length) return null;
			(move as any).spilloverDamageModifier = move.multihitType === 'parentalbond' ? 0.8 : 0.7;
			return this.battle.sample(targets);
		}
		if (this.battle.gameType === 'multi') {
			const targets = pokemon
				.foes()
				.filter(
					target => target !== originalTarget && this.canChainHitTarget(target, pokemon, move),
				);
			if (!targets.length) return null;
			(move as any).spilloverDamageModifier = parentalLike ?
				move.multihitType === 'hydrabond' ?
					0.3 :
					0.8 :
				0.7;
			return this.battle.sample(targets);
		}
		const ally = originalTarget.side.active.find(
			target =>
				target &&
				target !== originalTarget &&
				!target.isAlly(pokemon) &&
				this.canChainHitTarget(target, pokemon, move),
		);
		if (!ally) return null;
		(move as any).spilloverDamageModifier = parentalLike ?
			move.multihitType === 'hydrabond' ?
				0.3 :
				0.8 :
			0.7;
		return ally;
	}

	spreadMoveHit(
		targets: SpreadMoveTargets,
		pokemon: Pokemon,
		moveOrMoveName: ActiveMove,
		hitEffect?: Dex.HitEffect,
		isSecondary?: boolean,
		isSelf?: boolean,
	): [SpreadMoveDamage, SpreadMoveTargets] {
		// Hardcoded for single-target purposes
		// (no spread moves have any kind of onTryHit handler)
		const target = targets[0];
		let damage: (number | boolean | undefined)[] = [];
		for (const i of targets.keys()) {
			damage[i] = true;
		}
		const move = this.dex.getActiveMove(moveOrMoveName);
		let hitResult: boolean | number | null = true;
		let moveData = hitEffect as ActiveMove;
		if (!moveData) moveData = move;
		if (!moveData.flags) moveData.flags = {};
		if (move.target === 'all' && !isSelf) {
			hitResult = this.battle.singleEvent(
				'TryHitField',
				moveData,
				{},
				target || null,
				pokemon,
				move,
			);
		} else if (
			(move.target === 'foeSide' || move.target === 'allySide' || move.target === 'allyTeam') &&
			!isSelf
		) {
			hitResult = this.battle.singleEvent('TryHitSide', moveData, {}, target || null, pokemon, move);
		} else if (target) {
			hitResult = this.battle.singleEvent('TryHit', moveData, {}, target, pokemon, move);
		}
		if (!hitResult) {
			if (hitResult === false) {
				this.battle.add('-fail', pokemon);
				this.battle.attrLastMove('[still]');
			}
			return [[false], targets]; // single-target only
		}

		// 0. check for substitute
		if (!isSecondary && !isSelf) {
			if (
				move.target !== 'all' &&
				move.target !== 'allyTeam' &&
				move.target !== 'allySide' &&
				move.target !== 'foeSide'
			) {
				damage = this.tryPrimaryHitEvent(damage, targets, pokemon, move, moveData, isSecondary);
			}
		}

		for (const i of targets.keys()) {
			if (damage[i] === this.battle.HIT_SUBSTITUTE) {
				damage[i] = true;
				targets[i] = null;
			}
			if (targets[i] && isSecondary && !moveData.self) {
				damage[i] = true;
			}
			if (!damage[i]) targets[i] = false;
		}
		// 1. call to this.battle.getDamage
		damage = this.getSpreadDamage(damage, targets, pokemon, move, moveData, isSecondary, isSelf);

		for (const i of targets.keys()) {
			if (damage[i] === false) targets[i] = false;
		}

		// 2. call to this.battle.spreadDamage
		const calculatedDamage = damage.slice();
		const crescentSubHits = targets.map(t => t && hasCrescentSubDamage(t, move));
		damage = this.battle.spreadDamage(damage, targets, pokemon, move, false, isSecondary || isSelf ? undefined : move);

		for (const i of targets.keys()) {
			if (crescentSubHits[i] && !damage[i] && damage[i] !== 0) {
				// Blocking the HP portion cannot undo a successful Substitute hit.
				damage[i] = true;
				targets[i] = null;
			}
			if (damage[i] === false) targets[i] = false;
		}
		if (!isSecondary && !isSelf) {
			this.spreadKOSpillover(calculatedDamage, damage, targets, pokemon, move);
		}

		// 3. onHit event happens here
		damage = this.runMoveEffects(damage, targets, pokemon, move, moveData, isSecondary, isSelf);

		for (const i of targets.keys()) {
			if (!damage[i] && damage[i] !== 0) targets[i] = false;
		}

		// steps 4 and 5 can mess with this.battle.activeTarget, which needs to be preserved for Dancer
		const activeTarget = this.battle.activeTarget;

		// 4. self drops (start checking for targets[i] === false here)
		if (moveData.self && !move.selfDropped)
			this.selfDrops(targets, pokemon, move, moveData, isSecondary);

		// 5. secondary effects
		if (moveData.secondaries) this.secondaries(targets, pokemon, move, moveData, isSelf);

		this.battle.activeTarget = activeTarget;

		// 6. force switch
		if (moveData.forceSwitch) damage = this.forceSwitch(damage, targets, pokemon, move);

		for (const i of targets.keys()) {
			if (!damage[i] && damage[i] !== 0) targets[i] = false;
		}

		const damagedTargets: Pokemon[] = [];
		const damagedDamage = [];
		for (const [i, t] of targets.entries()) {
			if (typeof damage[i] === 'number' && t) {
				damagedTargets.push(t);
				damagedDamage.push(damage[i]);
			}
		}
		const pokemonOriginalHP = pokemon.hp;
		if (damagedDamage.length && !isSecondary && !isSelf) {
			for (let i = 0; i < damagedTargets.length; i++)
				grandStrategyRecordHit(this.battle, pokemon, damagedTargets[i], move, damagedDamage[i]);
			if (this.battle.gen >= 5) {
				this.battle.runEvent('DamagingHit', damagedTargets, pokemon, move, damagedDamage);
			}
			if (moveData.onAfterHit && pokemon.hp) {
				for (const t of damagedTargets) {
					this.battle.singleEvent('AfterHit', moveData, {}, t, pokemon, move);
				}
			}
			if (this.battle.gen < 5) {
				this.battle.runEvent('DamagingHit', damagedTargets, pokemon, move, damagedDamage);
			}
			if (pokemon.hp && pokemon.hp <= pokemon.maxhp / 2 && pokemonOriginalHP > pokemon.maxhp / 2) {
				this.battle.runEvent('EmergencyExit', pokemon);
			}
		}

		return [damage, targets];
	}
	spreadKOSpillover(
		calculatedDamage: SpreadMoveDamage,
		appliedDamage: SpreadMoveDamage,
		targets: SpreadMoveTargets,
		source: Pokemon,
		move: ActiveMove,
	) {
		if (!move.spreadHit || move.category === 'Status' || !(move as any).allowSpreadKOSpillover)
			return;
		let leftoverDamage = 0;
		const knockedOut = new Set<Pokemon>();
		for (const [i, target] of targets.entries()) {
			if (!target) continue;
			const calculated = calculatedDamage[i];
			const applied = appliedDamage[i];
			if (typeof calculated !== 'number' || typeof applied !== 'number') continue;
			if (target.hp) continue;
			const leftover = calculated - applied;
			if (leftover <= 0) continue;
			leftoverDamage += leftover;
			knockedOut.add(target);
		}
		if (!leftoverDamage) return;
		const spilloverTargets = targets.filter(
			(target): target is Pokemon =>
				!!target &&
				!knockedOut.has(target) &&
				!target.isAlly(source) &&
				this.canChainHitTarget(target, source, move),
		);
		if (!spilloverTargets.length) return;
		const damage = Math.max(1, Math.floor(leftoverDamage / spilloverTargets.length));
		for (const target of spilloverTargets) {
			this.battle.damage(damage, target, source, move);
		}
	}
	tryPrimaryHitEvent(
		damage: SpreadMoveDamage,
		targets: SpreadMoveTargets,
		pokemon: Pokemon,
		move: ActiveMove,
		moveData: ActiveMove,
		isSecondary?: boolean,
	): SpreadMoveDamage {
		for (const [i, target] of targets.entries()) {
			if (!target) continue;
			damage[i] = this.battle.runEvent('TryPrimaryHit', target, pokemon, moveData);
		}
		return damage;
	}
	getSpreadDamage(
		damage: SpreadMoveDamage,
		targets: SpreadMoveTargets,
		source: Pokemon,
		move: ActiveMove,
		moveData: ActiveMove,
		isSecondary?: boolean,
		isSelf?: boolean,
	): SpreadMoveDamage {
		for (const [i, target] of targets.entries()) {
			if (!target) continue;
			this.battle.activeTarget = target;
			damage[i] = undefined;
			const targetMove = adaptiveMoveView(moveData, source, target);
			if (targetMove !== moveData) {
				const allowedHits = Array.isArray(targetMove.multihit) ?
					targetMove.multihit[1] :
					targetMove.multihit || 1;
				if (
					move.hit > allowedHits ||
					(targetMove.target !== moveData.target &&
						targetMove.target === 'normal' &&
						(move as any).adaptiveOriginalTarget !== target)
				) {
					damage[i] = false;
					continue;
				}
			}
			const overflow =
				!isSecondary && !isSelf ? takeCrescentOverflow(target, targetMove) : undefined;
			const curDamage =
				overflow === undefined ? this.getHitDamage(source, target, targetMove) : overflow;
			// getDamage has several possible return values:
			//
			//   a number:
			//     means that much damage is dealt (0 damage still counts as dealing
			//     damage for the purposes of things like Static)
			//   false:
			//     gives error message: "But it failed!" and move ends
			//   null:
			//     the move ends, with no message (usually, a custom fail message
			//     was already output by an event handler)
			//   undefined:
			//     means no damage is dealt and the move continues
			//
			// basically, these values have the same meanings as they do for event
			// handlers.

			if (curDamage === false || curDamage === null) {
				if (damage[i] === false && !isSecondary && !isSelf) {
					this.battle.add('-fail', source);
					this.battle.attrLastMove('[still]');
				}
				this.battle.debug('damage calculation interrupted');
				damage[i] = false;
				continue;
			}
			damage[i] = curDamage;
		}
		return damage;
	}
	runMoveEffects(
		damage: SpreadMoveDamage,
		targets: SpreadMoveTargets,
		source: Pokemon,
		move: ActiveMove,
		moveData: ActiveMove,
		isSecondary?: boolean,
		isSelf?: boolean,
	) {
		let didAnything: number | boolean | null | undefined = damage.reduce(this.combineResults);
		for (const [i, target] of targets.entries()) {
			if (target === false) continue;
			let hitResult;
			let didSomething: number | boolean | null | undefined = undefined;

			if (target) {
				if (moveData.boosts && !target.fainted) {
					let boosts = moveData.boosts;
					if (
						(this.battle.gen === 9 && move.id === 'skittersmack' && isSecondary && boosts.spa === -1) ||
						(move.id === 'nobleroar' && moveData === move && target.getMoveHitData(move).nobleRoarEcho)
					) {
						boosts = target.getStat('atk') >= target.getStat('spa') ? { atk: -1 } : { spa: -1 };
					}
					hitResult = this.battle.boost(
						boosts,
						target,
						source,
						move,
						isSecondary,
						isSelf,
					);
					didSomething = this.combineResults(didSomething, hitResult);
				}
				if (moveData.heal && !target.fainted) {
					if (target.hp >= target.maxhp) {
						this.battle.add('-fail', target, 'heal');
						this.battle.attrLastMove('[still]');
						damage[i] = this.combineResults(damage[i], false);
						didAnything = this.combineResults(didAnything, null);
						continue;
					}
					const amount = (target.baseMaxhp * moveData.heal[0]) / moveData.heal[1];
					const d = this.battle.heal(
						(this.battle.gen < 5 ? Math.floor : Math.round)(amount),
						target,
						source,
						move,
					);
					if (!d && d !== 0) {
						if (d !== null) {
							this.battle.add('-fail', source);
							this.battle.attrLastMove('[still]');
						}
						this.battle.debug('heal interrupted');
						damage[i] = this.combineResults(damage[i], false);
						didAnything = this.combineResults(didAnything, null);
						continue;
					}
					didSomething = true;
				}
				if (moveData.status) {
					hitResult = target.trySetStatus(
						moveData.status,
						source,
						moveData.ability ? moveData.ability : move,
					);
					if (!hitResult && move.status) {
						damage[i] = this.combineResults(damage[i], false);
						didAnything = this.combineResults(didAnything, null);
						continue;
					}
					didSomething = this.combineResults(didSomething, hitResult);
				}
				if (moveData.forceStatus) {
					hitResult = target.setStatus(moveData.forceStatus, source, move);
					didSomething = this.combineResults(didSomething, hitResult);
				}
				if (moveData.volatileStatus) {
					hitResult = target.addVolatile(moveData.volatileStatus, source, move);
					didSomething = this.combineResults(didSomething, hitResult);
				}
				if (moveData.sideCondition) {
					hitResult = target.side.addSideCondition(moveData.sideCondition, source, move);
					didSomething = this.combineResults(didSomething, hitResult);
				}
				if (moveData.slotCondition) {
					hitResult = target.side.addSlotCondition(target, moveData.slotCondition, source, move);
					didSomething = this.combineResults(didSomething, hitResult);
				}
				if (moveData.weather) {
					hitResult = this.battle.field.setWeather(moveData.weather, source, move);
					didSomething = this.combineResults(didSomething, hitResult);
				}
				if (moveData.terrain) {
					hitResult = this.battle.field.setTerrain(moveData.terrain, source, move);
					didSomething = this.combineResults(didSomething, hitResult);
				}
				if (moveData.pseudoWeather) {
					hitResult = this.battle.field.addPseudoWeather(moveData.pseudoWeather, source, move);
					didSomething = this.combineResults(didSomething, hitResult);
				}
				if (moveData.forceSwitch) {
					hitResult = !!this.battle.canSwitch(target.side);
					didSomething = this.combineResults(didSomething, hitResult);
				}
				// Hit events
				//   These are like the TryHit events, except we don't need a FieldHit event.
				//   Scroll up for the TryHit event documentation, and just ignore the "Try" part. ;)
				if (move.target === 'all' && !isSelf) {
					if (moveData.onHitField) {
						hitResult = this.battle.singleEvent('HitField', moveData, {}, target, source, move);
						didSomething = this.combineResults(didSomething, hitResult);
					}
				} else if ((move.target === 'foeSide' || move.target === 'allySide') && !isSelf) {
					if (moveData.onHitSide) {
						hitResult = this.battle.singleEvent(
							'HitSide',
							moveData,
							{},
							target.side,
							source,
							move,
						);
						didSomething = this.combineResults(didSomething, hitResult);
					}
				} else {
					if (moveData.onHit) {
						hitResult = this.battle.singleEvent('Hit', moveData, {}, target, source, move);
						didSomething = this.combineResults(didSomething, hitResult);
					}
					if (!isSelf && !isSecondary) {
						this.battle.runEvent('Hit', target, source, move);
					}
				}
			}
			if (moveData.selfdestruct === 'ifHit' && damage[i] !== false) {
				this.battle.faint(source, source, move);
			}
			if (moveData.selfSwitch) {
				if (this.battle.canSwitch(source.side) && !source.volatiles['commanded']) {
					didSomething = true;
				} else {
					didSomething = this.combineResults(didSomething, false);
				}
			}
			if (isSecondary && didSomething && source.hp) {
				this.battle.runEvent('AfterSuccessfulSecondary', source, target, move);
			}
			// Move didn't fail because it didn't try to do anything
			if (didSomething === undefined) didSomething = true;
			if (
				didSomething &&
				!isSelf &&
				!isSecondary &&
				move.category === 'Status' &&
				!['self', 'all', 'foeSide', 'allySide', 'allyTeam'].includes(move.target)
			) {
				this.battle.runEvent('AfterSuccessfulStatusHit', target, source, move);
			}
			damage[i] = this.combineResults(damage[i], didSomething === null ? false : didSomething);
			didAnything = this.combineResults(didAnything, didSomething);
		}

		if (!didAnything && didAnything !== 0 && !moveData.self && !moveData.selfdestruct) {
			if (!isSelf && !isSecondary) {
				if (didAnything === false) {
					this.battle.add('-fail', source);
					this.battle.attrLastMove('[still]');
				}
			}
			this.battle.debug('move failed because it did nothing');
		} else if (move.selfSwitch && source.hp && !source.volatiles['commanded']) {
			source.switchFlag = move.id;
		}

		return damage;
	}
	selfDrops(
		targets: SpreadMoveTargets,
		source: Pokemon,
		move: ActiveMove,
		moveData: ActiveMove,
		isSecondary?: boolean,
	) {
		if (move.angeFlower && move.hit > 1) return;
		if (move.multihitType === 'starboxer' && !(move as any).starBoxerFinishing) {
			// Star Boxer defers self effects until its final hit.
			(move as any).starBoxerSelfTargets = targets;
			return;
		}
		// Split-hit abilities split damage, not Armor Cannon's self-drop or other self effects.
		if (
			((move as any).mycelialBond ||
				(move as any).twinCrests) &&
				move.hit > 1
		)
			return;
		if (['twincannons', 'twinblades'].includes(move.multihitType || '') && move.hit > 1) return;
		for (const target of targets) {
			if (target === false) continue;
			if (moveData.self && !move.selfDropped) {
				if (!isSecondary && moveData.self.boosts) {
					const secondaryRoll = this.battle.random(100);
					if (
						typeof moveData.self.chance === 'undefined' ||
						secondaryRoll < moveData.self.chance
					) {
						const self = move.name === 'Fleur Salvo' && target && !target.hp && !source.isAlly(target) &&
							(target.getMoveHitData(move).damage || 0) > 0 ? { ...moveData.self, boosts: { spa: -1 } } : moveData.self;
						this.moveHit(source, source, move, self, isSecondary, true);
					}
					if (!move.multihit || move.phalanxStrike) move.selfDropped = true;
				} else {
					this.moveHit(source, source, move, moveData.self, isSecondary, true);
				}
			}
		}
	}
	secondaries(
		targets: SpreadMoveTargets,
		source: Pokemon,
		move: ActiveMove,
		moveData: ActiveMove,
		isSelf?: boolean,
	) {
		if (move.angeFlower && move.hit > 1) return;
		if (!moveData.secondaries) return;
		if (
			((move as any).mycelialBond || (move as any).twinCrests) &&
			move.hit > 1
		)
			return;
		if ((move as any).silkenSalvo && move.hit > 2) return;
		if (move.multihitType === 'starboxer' && !(move as any).starBoxerFinishing) {
			(move as any).starBoxerSecondaryTargets = targets;
			return;
		}
		const hydraBondFollowUp = move.multihitType === 'hydrabond' && move.hit > 1;
		for (const target of targets) {
			if (target === false) continue;
			// The approved Yang status bonuses roll once per damaged opponent, not per hit.
			const yangTargets = (move as ActiveMove & { yangSecondaryTargets?: Pokemon[] })
				.yangSecondaryTargets;
			if (yangTargets && target) {
				if (
					target.isAlly(source) ||
					(target.getMoveHitData(move).damage || 0) <= 0 ||
					yangTargets.includes(target)
				)
					continue;
				yangTargets.push(target);
			}
			const secondaries: Dex.SecondaryEffect[] = this.battle.runEvent(
				'ModifySecondaries',
				target,
				source,
				moveData,
				(target ?
					adaptiveMoveView(moveData, source, target).secondaries :
					moveData.secondaries
				)?.slice() || [],
			);
			for (const secondary of secondaries) {
				// Hydra Bond repeats stat-boost effects with their normal chance, but not other effects.
				const repeatsOnHydraFollowUp = secondary.boosts || secondary.self?.boosts;
				if (hydraBondFollowUp && !repeatsOnHydraFollowUp) continue;
				const secondaryRoll = this.battle.random(100);
				// User stat boosts or target stat drops can possibly overflow if it goes beyond 256 in Gen 8 or prior
				const secondaryOverflow = (secondary.boosts || secondary.self) && this.battle.gen <= 8;
				let chance = raidSecondary(source, secondary.chance);
				if (
					((move.id === 'zapcannon' && secondary.status === 'par') ||
						(move.id === 'dynamicpunch' && secondary.volatileStatus === 'confusion')) &&
						(move.attackerGuaranteedHit || target?.getMoveHitData(move).attackerGuaranteedHit)
				) {
					chance = Math.min(chance ?? 100, 50);
				}
				if (chance === undefined || secondaryRoll < (secondaryOverflow ? chance % 256 : chance)) {
					const effect = target && !isSelf ? shieldSecondary(target, source, move, secondary) : secondary;
					if (!effect) continue;
					const guard = target && !isSelf && target.volatiles.rearguard;
					if (guard && target && target.volatiles.crossfirecount?.sides[1] === source.side.id &&
						target.hasAbility('rearguard')) {
						guard.secondarySource = source;
						try {
							this.moveHit(target, source, move, effect, true, isSelf);
						} finally {
							delete guard.secondarySource;
						}
					} else {
						this.moveHit(target, source, move, effect, true, isSelf);
					}
				}
			}
		}
	}
	forceSwitch(
		damage: SpreadMoveDamage,
		targets: SpreadMoveTargets,
		source: Pokemon,
		move: ActiveMove,
	) {
		for (const [i, target] of targets.entries()) {
			if (target && target.hp > 0 && source.hp > 0 && this.battle.canSwitch(target.side)) {
				const hitResult = this.battle.runEvent('DragOut', target, source, move);
				if (hitResult) {
					target.forceSwitchFlag = true;
				} else if (hitResult === false && move.category === 'Status') {
					this.battle.add('-fail', source);
					this.battle.attrLastMove('[still]');
					damage[i] = false;
				}
			}
		}
		return damage;
	}
	moveHit(
		targets: Pokemon | null | (Pokemon | null)[],
		pokemon: Pokemon,
		moveOrMoveName: ActiveMove,
		moveData?: Dex.HitEffect,
		isSecondary?: boolean,
		isSelf?: boolean,
	): number | undefined | false {
		if (!Array.isArray(targets)) targets = [targets];
		const retVal = this.spreadMoveHit(
			targets,
			pokemon,
			moveOrMoveName,
			moveData,
			isSecondary,
			isSelf,
		)[0][0];
		return retVal === true ? undefined : retVal;
	}

	calcRecoilDamage(damageDealt: number, move: Move, pokemon: Pokemon): number {
		if (move.id === 'chloroblast') {
			if (this.battle.field.isTerrain('forestterrain')) {
				return Math.round(pokemon.maxhp / 4);
			} else {
				return Math.round(pokemon.maxhp / 2);
			}
		}
		return this.battle.clampIntRange(
			Math.round((damageDealt * move.recoil![0]) / move.recoil![1]),
			1,
		);
	}

	getZMove(move: Move, pokemon: Pokemon, skipChecks?: boolean): string | undefined {
		const item = pokemon.getItem();
		if (!skipChecks) {
			if (pokemon.gigantamax && pokemon.species.id === 'eeveegmax') return;
			const maxGimmicks = this.battle.gimmickLimit;
			if (pokemon.side.gimmickCount >= maxGimmicks) return;
			if (!item.zMove) return;
			if (!this.isValidItemUser(pokemon, item)) return;
			const moveData = pokemon.getMoveData(move);
			// Draining the PP of the base move prevents the corresponding Z-move from being used.
			if (!moveData?.pp) return;
		}

		if (item.zMoveFrom) {
			const zMoveFrom = Array.isArray(item.zMoveFrom) ? item.zMoveFrom : [item.zMoveFrom];
			if (zMoveFrom.includes(move.name)) return item.zMove as string;
		} else if (item.zMove !== true && item.zMoveType) {
			if (move.type === item.zMoveType) {
				if (move.category === 'Status') return move.name;
				if (this.getZMoveBasePower(move)) return item.zMove!;
			}
		} else if (item.zMove === true) {
			if (move.type === item.zMoveType) {
				if (move.category === 'Status') {
					return move.name;
				} else if (this.getZMoveBasePower(move)) {
					return this.Z_MOVES[move.type];
				}
			}
		}
	}

	getActiveZMove(move: Move, pokemon: Pokemon): ActiveMove {
		if (pokemon) {
			const item = pokemon.getItem();
			const zMoveFrom =
				item.zMoveFrom && (Array.isArray(item.zMoveFrom) ? item.zMoveFrom : [item.zMoveFrom]);
			if (zMoveFrom?.includes(move.name)) {
				const zMove = this.dex.getActiveMove(item.zMove as string);
				zMove.isZOrMaxPowered = true;
				return zMove;
			}
			if (item.zMove !== true && item.zMoveType && move.type === item.zMoveType) {
				const zMove = this.dex.getActiveMove(item.zMove!);
				if (move.category === 'Status') {
					const statusZMove = this.dex.getActiveMove(move);
					statusZMove.isZ = true;
					statusZMove.isZOrMaxPowered = true;
					return statusZMove;
				}
				zMove.basePower = this.getZMoveBasePower(move);
				zMove.category = move.category;
				zMove.priority = move.priority;
				zMove.baseMove = move.id;
				zMove.baseMoveName = move.name;
				zMove.isZOrMaxPowered = true;
				return zMove;
			}
		}

		if (move.category === 'Status') {
			const zMove = this.dex.getActiveMove(move);
			zMove.isZ = true;
			zMove.isZOrMaxPowered = true;
			return zMove;
		}
		const zMove = this.dex.getActiveMove(this.Z_MOVES[move.type]);
		zMove.basePower = this.getZMoveBasePower(move);
		zMove.category = move.category;
		// copy the priority for Quick Guard
		zMove.priority = move.priority;
		zMove.baseMove = move.id;
		zMove.baseMoveName = move.name;
		zMove.isZOrMaxPowered = true;
		return zMove;
	}

	canZMove(pokemon: Pokemon) {
		const maxGimmicks = this.battle.gimmickLimit;
		if (
			pokemon.side.gimmickCount >= maxGimmicks ||
			(pokemon.transformed &&
				(pokemon.species.forme === 'Mega' ||
					pokemon.species.isPrimal ||
					pokemon.species.forme === 'Ultra'))
		)
			return;
		const item = pokemon.getItem();
		if (!item.zMove) return;
		if (!this.isValidItemUser(pokemon, item)) return;
		let atLeastOne = false;
		let mustStruggle = true;
		const zMoves: ZMoveOptions = [];
		for (const moveSlot of pokemon.moveSlots) {
			if (moveSlot.pp <= 0) {
				zMoves.push(null);
				continue;
			}
			if (!moveSlot.disabled) {
				mustStruggle = false;
			}
			const move = this.dex.moves.get(moveSlot.move);
			let zMoveName = this.getZMove(move, pokemon, true) || '';
			if (zMoveName) {
				const zMove = this.dex.moves.get(zMoveName);
				if (!zMove.isZ && zMove.category === 'Status') zMoveName = 'Z-' + zMoveName;
				const target =
					this.battle.gameType !== 'freeforall' && ['followme', 'ragepowder'].includes(move.id) ?
						'self' :
						zMove.target;
				zMoves.push({ move: zMoveName, target });
			} else {
				zMoves.push(null);
			}
			if (zMoveName) atLeastOne = true;
		}
		if (atLeastOne && !mustStruggle) return zMoves;
	}

	private isValidItemUser(pokemon: Pokemon, item: Item) {
		const itemUsers = item.itemUser;
		if (!itemUsers) return true;
		if (itemUsers.includes(pokemon.species.name)) return true;
		if (item.id === 'eeviumz' && pokemon.ability === 'unstableevo') {
			return itemUsers.includes(pokemon.baseSpecies.name);
		}
		return !!pokemon.species.isCosmeticForme && itemUsers.includes(pokemon.species.baseSpecies);
	}

	getMaxMove(move: Move, pokemon: Pokemon) {
		if (typeof move === 'string') move = this.dex.moves.get(move);
		if (move.name === 'Struggle') return move;
		const isGigantamax = pokemon.gigantamax || pokemon.species.forme?.includes('Gmax');
		if (isGigantamax && pokemon.canGigantamax && move.category !== 'Status') {
			const gMaxMove = this.dex.moves.get(pokemon.canGigantamax);
			if (
				gMaxMove.exists &&
				(gMaxMove.id === 'gmaxcuddle' ? move.type === 'Normal' : gMaxMove.type === move.type)
			)
				return gMaxMove;
		}
		const maxMove = this.dex.moves.get(
			this.MAX_MOVES[move.category === 'Status' ? move.category : move.type],
		);
		if (maxMove.exists) return maxMove;
	}

	getActiveMaxMove(move: Move, pokemon: Pokemon) {
		if (typeof move === 'string') move = this.dex.getActiveMove(move);
		if (move.name === 'Struggle') return this.dex.getActiveMove(move);
		let maxMove = this.dex.getActiveMove(
			this.MAX_MOVES[move.category === 'Status' ? move.category : move.type],
		);
		if (move.category !== 'Status') {
			const isGigantamax = pokemon.gigantamax || pokemon.species.forme?.includes('Gmax');
			if (isGigantamax && pokemon.canGigantamax) {
				const gMaxMove = this.dex.getActiveMove(pokemon.canGigantamax);
				if (
					gMaxMove.exists &&
					(gMaxMove.id === 'gmaxcuddle' ? move.type === 'Normal' : gMaxMove.type === move.type)
				)
					maxMove = gMaxMove;
			}
			if (!move.maxMove?.basePower) throw new Error(`${move.name} doesn't have a maxMove basePower`);
			if (
				![
					'gmaxdrumsolo',
					'gmaxfireball',
					'gmaxhydrosnipe',
					'gmaxfinalverdict',
					'gmaxspiritvolley',
					'gmaxdeathroll',
					'gmaxsyrupfall',
				].includes(maxMove.id)
			) {
				maxMove.basePower = move.maxMove.basePower;
			}
			if (maxMove.id !== 'gmaxsyrupfall') maxMove.category = move.category;
		}
		maxMove.baseMove = move.id;
		if (maxMove.id === 'gmaxhydrosnipe' && move.id === 'snipeshot') maxMove.tracksTarget = true;
		// copy the priority for Psychic Terrain, Quick Guard
		maxMove.priority = move.priority;
		maxMove.isZOrMaxPowered = true;
		return maxMove;
	}

	runZPower(move: ActiveMove, pokemon: Pokemon) {
		if (!this.battle.useGimmick(pokemon, 'zMove')) return false;
		if (!pokemon.volatiles.jackpot && pokemon.hasAbilityOrPassive('hotstreak')) {
			pokemon.addVolatile('jackpot', pokemon, this.dex.abilities.get('hotstreak'));
		}
		const zPower = this.dex.conditions.get('zpower');
		const zTerrains: { [moveid: string]: [string, number] } = {
			oceanicoperetta: ['watersurfaceterrain', 4],
			maliciousmoonsault: ['bigtopterrain', 4],
			sinisterarrowraid: ['hauntedterrain', 4],
			letssnuggleforever: ['bewitchedwoodsterrain', 4],
			splinteredstormshards: ['rockyterrain', 4],
			pulverizingpancake: ['holyterrain', 4],
			tectonicrage: ['desertterrain', 4],
			subzeroslammer: ['snowymountainterrain', 4],
			continentalcrush: ['mountainterrain', 4],
			infernooverdrive: ['burningterrain', 3],
		};
		let zTerrain: [string, number] | undefined = zTerrains[move.id];
		const caveTerrains = ['caveterrain', 'crystalcavernterrain', 'darkcrystalcavernterrain'];
		if (
			this.battle.field.isTerrain('coldeclipseterrain') &&
			['subzeroslammer', 'continentalcrush'].includes(move.id)
		) {
			zTerrain = undefined;
		} else if (this.battle.field.isTerrain(caveTerrains) && move.id === 'tectonicrage') {
			zTerrain = undefined;
		} else if (move.id === 'infernooverdrive') {
			if (this.battle.field.isTerrain('volcanicterrain')) {
				zTerrain = undefined;
			} else if (this.battle.field.isTerrain(caveTerrains)) {
				zTerrain = ['volcanicterrain', 3];
			}
		}
		if (zTerrain)
			(move as ActiveMove & { pendingZTerrain?: [string, number] }).pendingZTerrain = zTerrain;
		if (move.category !== 'Status') {
			this.battle.attrLastMove('[zeffect]');
		} else if (move.zMove?.boost) {
			this.battle.boost(move.zMove.boost, pokemon, pokemon, zPower);
		} else if (move.zMove?.effect) {
			switch (move.zMove.effect) {
			case 'heal':
				this.battle.heal(pokemon.maxhp, pokemon, pokemon, zPower);
				break;
			case 'healreplacement':
				pokemon.side.addSlotCondition(pokemon, 'healreplacement', pokemon, move);
				break;
			case 'clearnegativeboost':
				const boosts: SparseBoostsTable = {};
				let i: BoostID;
				for (i in pokemon.boosts) {
					if (pokemon.boosts[i] < 0) {
						boosts[i] = 0;
					}
				}
				pokemon.setBoost(boosts);
				this.battle.add('-clearnegativeboost', pokemon, '[zeffect]');
				break;
			case 'redirect':
				pokemon.addVolatile('followme', pokemon, zPower);
				break;
			case 'crit2':
				pokemon.addVolatile('focusenergy', pokemon, zPower);
				break;
			case 'curse':
				if (pokemon.hasType('Ghost')) {
					this.battle.heal(pokemon.maxhp, pokemon, pokemon, zPower);
				} else {
					this.battle.boost({ atk: 1 }, pokemon, pokemon, zPower);
				}
			}
		}
		return true;
	}

	targetTypeChoices(targetType: string) {
		return CHOOSABLE_TARGETS.has(targetType);
	}

	combineResults<
		T extends number | boolean | null | '' | undefined,
		U extends number | boolean | null | '' | undefined,
	>(left: T, right: U): T | U {
		const NOT_FAILURE = 'string';
		const NULL = 'object';
		const resultsPriorities = ['undefined', NOT_FAILURE, NULL, 'boolean', 'number'];
		if (resultsPriorities.indexOf(typeof left) > resultsPriorities.indexOf(typeof right)) {
			return left;
		} else if (left && !right && right !== 0) {
			return left;
		} else if (typeof left === 'number' && typeof right === 'number') {
			return (left + right) as T;
		} else {
			return right;
		}
	}

	/**
	 * 0 is a success dealing 0 damage, such as from False Swipe at 1 HP.
	 *
	 * Normal PS return value rules apply:
	 * undefined = success, null = silent failure, false = loud failure
	 */
	getDamage(
		source: Pokemon,
		target: Pokemon,
		move: string | number | ActiveMove,
		suppressMessages = false,
	): number | undefined | null | false {
		const previous = dualWieldContext(this.battle);
		const previousArmorHit = this.battle.armorHit;
		try {
			return this.getDamageWithAbilityPower(source, target, move, suppressMessages);
		} finally {
			const hit = this.battle.armorHit;
			if (hit && hit !== previousArmorHit)
				hit.defender.getMoveHitData(hit.move).armorFactor = hit.best;
			this.battle.armorHit = previousArmorHit;
			restoreDualWieldContext(this.battle, previous);
		}
	}
	getHitDamage(source: Pokemon, target: Pokemon, move: ActiveMove) {
		const damage = this.getDamage(source, target, move);
		if (typeof damage !== 'number' || damage <= 0 || move.category === 'Status') return damage;
		// Each target and hit can have a separate move view. Spend the mark once on the whole attack.
		const attack = (this.battle.activePokemon === source && this.battle.activeMove) || move;
		if (!attack.flameMarkSpent && source.volatiles.apocalypticflame) {
			source.removeVolatile('apocalypticflame');
			attack.flameMarkSpent = true;
		}
		return attack.flameMarkSpent ? Math.max(1, this.battle.modify(damage, 0.7)) : damage;
	}
	private getDamageWithAbilityPower(
		source: Pokemon,
		target: Pokemon,
		move: string | number | ActiveMove,
		suppressMessages = false,
	): number | undefined | null | false {
		if (typeof move === 'string') move = this.dex.getActiveMove(move);

		if (typeof move === 'number') {
			const basePower = move;
			move = new Dex.Move({
				basePower,
				type: '???',
				category: 'Physical',
				willCrit: false,
			}) as ActiveMove;
			move.hit = 0;
		}

		move = adaptiveMoveView(move, source, target);
		this.battle.armorHit = { move, defender: target, best: 4096 };
		setDualWieldContext(this.battle, move, source, target);
		if (!target.runImmunity(move, !suppressMessages)) {
			return false;
		}

		if (move.ohko)
			return guardFixedDamage(
				this.battle,
				this.battle.gen === 3 ? target.hp : target.maxhp,
				source,
				target,
				move,
			);
		if (move.damageCallback || move.damage) {
			let damage = move.damageCallback ?
				move.damageCallback.call(this.battle, source, target) :
				move.damage === 'level' ?
					source.level :
					move.damage!;
			if (move.angeFlower && move.hit > 1 && typeof damage === 'number' && damage > 0) {
				damage = Math.max(1, this.battle.modify(damage, 0.25));
			}
			return guardFixedDamage(this.battle, damage, source, target, move);
		}

		const category = this.battle.getCategory(move);

		let basePower: number | false | null = move.basePower;
		if (move.basePowerCallback) {
			const chain = (move as any).silkenSalvo && ['furycutter', 'stackingshot'].includes(move.id);
			basePower =
				chain && (move as any).silkenChainPower !== undefined ?
					(move as any).silkenChainPower :
					move.basePowerCallback.call(this.battle, source, target, move);
			if (chain) (move as any).silkenChainPower = basePower;
		}
		if (!basePower) return basePower === 0 ? undefined : basePower;
		if ((move as ActiveMove & { voiceCopy?: ID }).voiceCopy) {
			basePower = Math.min(basePower, (move as ActiveMove & { voiceFinish?: boolean }).voiceFinish ? 150 : 110);
		}
		if ((move as any).silkenSalvo) basePower = Math.max(1, Math.ceil(basePower * 0.4 - 0.5));
		basePower = this.battle.clampIntRange(basePower, 1);

		let critMult;
		let critRatio = this.battle.runEvent(
			'ModifyCritRatio',
			source,
			target,
			move,
			move.critRatio || 0,
		);
		if (this.battle.gen <= 5) {
			critRatio = this.battle.clampIntRange(critRatio, 0, 5);
			critMult = [0, 16, 8, 4, 3, 2];
		} else {
			critRatio = this.battle.clampIntRange(critRatio, 0, 4);
			if (this.battle.gen === 6) {
				critMult = [0, 16, 8, 2, 1];
			} else {
				critMult = [0, 24, 8, 2, 1];
			}
		}

		const moveHit = target.getMoveHitData(move);
		moveHit.crit = move.willCrit || false;
		if (move.willCrit === undefined) {
			if (critRatio) {
				moveHit.crit = this.battle.randomChance(1, critMult[critRatio]);
			}
		}

		if (moveHit.crit) {
			moveHit.crit = this.battle.runEvent('CriticalHit', target, null, move);
		}

		const dualContext = dualWieldContext(this.battle);
		let dualTypeMod: number | undefined;
		if (dualContext) {
			dualTypeMod = target.runEffectiveness(move);
			let previewType = dualTypeMod;
			if (
				(move as any).dissonantEchoTarget === target &&
				(move as any).dissonantEchoProvider?.hasAbility('dissonantecho') &&
				previewType < 0
			)
				previewType = 0;
			previewType = this.battle.clampIntRange(previewType, -6, 6);
			if (this.battle.movehasType(move, 'Poison') && target.hasAbilityOrPassive('rivalresolve')) {
				previewType = Math.min(previewType, -1);
			}
			if (
				this.battle.movehasType(move, 'Rock') &&
				target.volatiles['moltenguard'] && !target.isAlly(source) && target.hasAbility('infernaldominion') &&
				previewType > 0
			)
				previewType = 0;
			if (
				previewType > 0 &&
				this.battle.movehasType(move, 'Fairy') &&
				target.hasAbilityOrPassive('abyssalrebirth')
			)
				previewType = 0;
			moveHit.typeMod = target.applyEternalFlower(move, previewType);
			dualContext.typeMod = dualTypeMod;
			this.battle.runEvent('DualWieldDamageBoost', source, target, move, 4096);
		}
		// happens after crit calculation
		if (move.signatureLearnedCategory && move.signatureLearnedCategory !== move.category) {
			// Each hit and spread target gets its own comparison across power and final damage hooks.
			move.signaturePowerTotals = { Physical: 1, Special: 1, defer: true };
		}
		basePower = this.battle.runEvent('BasePower', source, target, move, basePower, true);

		if (!basePower) return 0;
		basePower = this.battle.clampIntRange(basePower, 1);
		// Hacked Max Moves have 0 base power, even if you Dynamax
		if (
			(!source.volatiles['dynamax'] && move.isMax) ||
			(move.isMax && this.dex.moves.get(move.baseMove).isMax)
		) {
			basePower = 0;
		}

		const dexMove = this.dex.moves.get(move.id);
		const battleBondStellar = source.terastallized === 'Stellar' && source.hasAbility('battlebond');
		const stellarTypeBoostAvailable =
			source.terastallized === 'Stellar' && !source.stellarBoostedTypes.includes(move.type);
		if (stellarTypeBoostAvailable && dexMove.multihit) {
			basePower = Math.floor(basePower * 1.5);
		}
		if (
			source.terastallized &&
			(source.terastallized === 'Stellar' ?
				battleBondStellar || !source.stellarBoostedTypes.includes(move.type) :
				source.hasType(move.type)) &&
				basePower < (battleBondStellar ? 80 : 60) &&
				dexMove.priority <= 0 &&
				!dexMove.multihit &&
			// Hard move.basePower check for moves like Dragon Energy that have variable BP
				!((move.basePower === 0 || move.basePower === 150) && move.basePowerCallback)
		) {
			basePower = battleBondStellar ? 80 : 60;
		}

		const level = source.level;

		const attacker = move.overrideOffensivePokemon === 'target' ? target : source;
		const defender = move.overrideDefensivePokemon === 'source' ? source : target;

		const isPhysical = move.category === 'Physical';
		let attackStat: StatIDExceptHP = move.overrideOffensiveStat || (isPhysical ? 'atk' : 'spa');
		// Direct previews may skip ModifyMove. Preserve any existing Wonder Room swap.
		if (move.id === 'darkclasp' && !move.overrideOffensiveStat && this.battle.field.isTerrain('darkcrystalcavernterrain')) {
			attackStat = 'spd';
		}
		const defenseStat: StatIDExceptHP = move.name === 'Null Burst' ?
			(target.getStat('def') < target.getStat('spd') ? 'def' : 'spd') :
			move.overrideDefensiveStat || (isPhysical ? 'def' : 'spd');

		const statTable = { atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' };

		let atkBoosts = attacker.damageStage(attackStat, attacker === source ? target : source);
		if (!suppressMessages) clearBeforeHit(source, target, move);
		let defBoosts = defender.damageStage(defenseStat, defender === target ? source : target);
		// Ego ignores its own offensive penalties against Instinct. Instinct reads
		// Ego's offensive boosts only while its first HP-damaging move guard is available.
		if (
			attacker === source &&
			(attackStat === 'atk' || attackStat === 'spa') &&
			ultraRivalry(this.battle, source, target)
		) {
			const reachesHP =
				!target.volatiles['substitute'] || move.infiltrates || move.flags['bypasssub'];
			if (
				atkBoosts < 0 ||
				(atkBoosts > 0 &&
					reachesHP &&
					ultraGuardAvailable(this.battle, source, target, move))
			)
				atkBoosts = 0;
		}
		if (move.name === 'Psi Knuckle' && defender === target && defenseStat === 'def' && defBoosts > 0) defBoosts--;

		let ignoreNegativeOffensive = !!move.ignoreNegativeOffensive;
		let ignorePositiveDefensive =
			raidMarked(source, target) ||
			grandStrategyPrepared(source, target, move) ||
			// Match Echo Break per foe, including when a spread move only hit one target.
			(source.hasAbilityOrPassive('echosense') && !source.isAlly(target) &&
				target.attackedBy.some(hit => hit.source === source && hit.soundTurn === this.battle.turn - 1)) ||
				((move as any).aimAssistTarget ?
					(move as any).aimAssistTarget === target :
					!!move.ignorePositiveDefensive);
		if (
			move.category !== 'Status' &&
			this.battle.movehasType(move, 'Fire') &&
			source.hasAbilityOrPassive('coronafurnace')
		)
			ignorePositiveDefensive = true;
		if (
			defenseStat === 'def' &&
			this.battle.movehasType(move, 'Rock') &&
			source.hasAbility('keenhunt') &&
			!source.isAlly(target)
		)
			ignorePositiveDefensive = true;
		if (defenseStat === 'def' && move.flags.kick && source.hasAbility('imperialprincess'))
			ignorePositiveDefensive = true;
		if (
			defenseStat === 'spd' &&
			move.category === 'Special' &&
			this.battle.movehasType(move, 'Electric') &&
			source.hasAbility('crosswire') &&
			(move as any).crosswireCharged
		)
			ignorePositiveDefensive = true;

		if (moveHit.crit) {
			ignoreNegativeOffensive = true;
			ignorePositiveDefensive = true;
		}
		const ignoreOffensive = !!(move.ignoreOffensive || (ignoreNegativeOffensive && atkBoosts < 0));
		if (
			defenseStat === 'spd' &&
			target.volatiles['miracleeye'] &&
			this.battle.movehasType(move, 'Psychic') &&
			source.hasAbilityOrPassive('revealinggaze')
		)
			ignorePositiveDefensive = true;
		const ignoreDefensive = !!(move.ignoreDefensive || (ignorePositiveDefensive && defBoosts > 0));

		if (ignoreOffensive) {
			this.battle.debug('Negating (sp)atk boost/penalty.');
			atkBoosts = 0;
		}
		if (ignoreDefensive) {
			this.battle.debug('Negating (sp)def boost/penalty.');
			defBoosts = 0;
		}

		// Share the pre-stage value only. Keep category-specific boosts, criticals and damage modifiers.
		const sharedOffense = attacker === source && (attackStat === 'atk' || attackStat === 'spa') &&
			source.hasAbility('protocolzgr') ? Math.max(source.storedStats.atk, source.storedStats.spa) : undefined;
		let attack = attacker.calculateStat(attackStat, atkBoosts, 1, source, sharedOffense);
		// Compare both stats after resolving per-target effects, before ordinary Attack modifiers.
		if (move.titanPincer && attacker === source && attackStat === 'atk') {
			let stage = move.ignoreOffensive ? 0 : source.damageStage('def', target);
			if (ignoreNegativeOffensive && stage < 0) stage = 0;
			const base = source.calculateStat('def', Math.min(stage, 0), 1, source);
			const pincer = Math.floor(base * (100 + 15 * Math.max(0, stage)) / 100);
			attack = Math.max(attack, pincer);
		}
		let defense = defender.calculateStat(defenseStat, defBoosts, 1, target);

		// Dark Clasp uses modified Sp. Def offensively, while remaining a special attack.
		attackStat =
			move.id === 'darkclasp' && attackStat === 'spd' ?
				'spd' :
				category === 'Physical' ?
					'atk' :
					'spa';

		// Apply Stat Modifiers
		attack = this.battle.runEvent('Modify' + statTable[attackStat], source, target, move, attack);
		defense = this.battle.runEvent('Modify' + statTable[defenseStat], target, source, move, defense);
		if (this.battle.field.terrain === 'glitchterrain') {
			if (attackStat === 'spa') attack = Math.max(attack, source.getStat('spd'));
			if (defenseStat === 'spd') defense = Math.max(defense, target.getStat('spa'));
		}
		if (['explosion', 'selfdestruct'].includes(move.id) && ['def', 'spd'].includes(defenseStat)) {
			defense = this.battle.clampIntRange(Math.floor(defense / 2), 1);
		}

		// Liquid Arsenal compares fully modified defenses per target/hit; category and offense are unchanged.
		const keenLightApplies =
			move.category === 'Special' &&
			source.hasAbilityOrPassive('starlens') &&
			qualifiesForStarLens(move);
		// Each defense's modifiers run once. Explicit move defense overrides retain precedence; ties keep normal defense.
		if (
			move.category !== 'Status' &&
			!move.overrideDefensivePokemon &&
			((source.hasAbility('liquidarsenal') &&
				this.battle.movehasType(move, 'Water') &&
				!move.overrideDefensiveStat) ||
				(source.hasAbility(['psychedominion', 'spoonbend']) && this.battle.movehasType(move, 'Psychic')) ||
				keenLightApplies ||
				move.name === 'Thin Ice Breaker' ||
				(move.name === 'Axis Break' && this.battle.field.getPseudoWeather('wonderroom')) ||
				(move.name === 'Granite Blast' && (move as ActiveMove & { fullOutput?: boolean }).fullOutput) ||
				move.id === 'petalspike' || (move.id === 'injection' && source.species.id === 'glimmoraaevianmega') ||
				(move.id === 'psystrike' &&
					['mewtwo', 'mewtwomegax', 'mewtwomegay'].includes(source.species.id)))
		) {
			const alternateStat = defenseStat === 'def' ? 'spd' : 'def';
			let alternateBoosts = defender.damageStage(alternateStat, source);
			if (
				move.ignoreDefensive ||
				(ignorePositiveDefensive && alternateBoosts > 0)
			)
				alternateBoosts = 0;
			let alternate = defender.calculateStat(alternateStat, alternateBoosts, 1, target);
			alternate = this.battle.runEvent(
				'Modify' + statTable[alternateStat],
				target,
				source,
				move,
				alternate,
			);
			if (this.battle.field.terrain === 'glitchterrain' && alternateStat === 'spd')
				alternate = Math.max(alternate, target.getStat('spa'));
			if (['explosion', 'selfdestruct'].includes(move.id))
				alternate = this.battle.clampIntRange(Math.floor(alternate / 2), 1);
			if (alternate < defense) defense = alternate;
		}

		const tr = this.battle.trunc;

		// int(int(int(2 * L / 5 + 2) * A * P / D) / 50);
		const baseDamage = tr(tr(tr(tr((2 * level) / 5 + 2) * basePower * attack) / defense) / 50);

		// Calculate damage modifiers separately (order differs between generations)
		return this.modifyDamage(baseDamage, source, target, move, suppressMessages);
	}

	modifyDamage(
		baseDamage: number,
		pokemon: Pokemon,
		target: Pokemon,
		move: ActiveMove,
		suppressMessages = false,
	) {
		const tr = this.battle.trunc;
		if (!move.type) move.type = '???';
		const type = move.type;

		baseDamage += 2;
		if (move.multihitType === 'starboxer') baseDamage = this.battle.modify(baseDamage, 0.4);

		let ffaFollowUpAttack = false;
		if (move.angeFlower && move.hit > 1) baseDamage = this.battle.modify(baseDamage, 0.25);
		if ((move as any).mycelialBond && move.hit > 1) baseDamage = this.battle.modify(baseDamage, 0.25);
		if ((move as any).twinCrests && move.hit > 1) {
			baseDamage = this.battle.modify(baseDamage, pokemon.hp * 2 <= pokemon.maxhp ? 0.3 : 0.2);
		}
		if (move.spreadHit) {
			// multi-target modifier (doubles only)
			let spreadModifier = this.battle.gameType === 'freeforall' ? 0.5 : 0.75;
			if ((move as any).fullDamageSpread || (move as any).parentalBondSpread) {
				spreadModifier = 1;
			} else if ((move as any).hydraBondSingleTargetSpread) {
				spreadModifier = 1.3;
			} else if ((move as any).hydraBondSpread) {
				spreadModifier = move.hit > 1 ? 0.3 : 1;
			}
			this.battle.debug(`Spread modifier: ${spreadModifier}`);
			baseDamage = this.battle.modify(baseDamage, spreadModifier);
		} else if (move.phalanxStrike) {
			// Keep the follow-up weight even when a KO redirects the hit to a new opponent.
			baseDamage = this.battle.modify(baseDamage, move.hit > 1 ? 0.15 : 0.6);
			ffaFollowUpAttack = this.battle.gameType === 'freeforall' && move.hit > 1;
		} else if (
			(move.multihitType === 'parentalbond' || move.multihitType === 'hydrabond') &&
			move.hit > 1
		) {
			// Parental Bond / Hydra Bond modifier
			const bondModifier =
				(move as any).spilloverDamageModifier || (move.multihitType === 'hydrabond' ? 0.3 : 0.8);
			this.battle.debug(`${move.multihitType} modifier: ${bondModifier}`);
			baseDamage = this.battle.modify(baseDamage, move.expirationCharged && bondModifier === 0.3 ? 0.5 : bondModifier);
			ffaFollowUpAttack = this.battle.gameType === 'freeforall';
		} else if ((move as any).spilloverDamageModifier) {
			this.battle.debug(`Spillover modifier: ${(move as any).spilloverDamageModifier}`);
			baseDamage = this.battle.modify(baseDamage, (move as any).spilloverDamageModifier);
			ffaFollowUpAttack = this.battle.gameType === 'freeforall';
		} else if (this.battle.gameType === 'freeforall' && move.hit > 1) {
			ffaFollowUpAttack = true;
		}
		if (ffaFollowUpAttack) {
			const targetIsMega = !!(target.species.isMega || target.species.forme === 'Mega');
			const targetIsGmax = isGigantamaxed(target);
			if (
				!move.isZ &&
				(targetIsMega ||
					targetIsGmax ||
					target.terastallized === 'Stellar' ||
					target.hasAbilityOrPassive('ultraego'))
			) {
				this.battle.debug('FFA gimmick follow-up damage reduction');
				baseDamage = this.battle.modify(baseDamage, 0.9);
			}
		}
		if (move.flags['bone'] && target.hasAbility('soulfire')) {
			this.battle.debug('Bone move vs Soul Fire boost');
			baseDamage = this.battle.modify(baseDamage, 4);
		}

		// weather modifier
		baseDamage = this.battle.runEvent('WeatherModifyDamage', pokemon, target, move, baseDamage);
		if (
			[pokemon, target].some(
				p => p.hasAbilityOrPassive('solarmimicry') && p.effectiveWeather() === 'sunnyday',
			)
		) {
			if (move.type === 'Fire' || move.id === 'hydrosteam')
				baseDamage = this.battle.modify(baseDamage, 1.5);
			else if (move.type === 'Water')
				baseDamage = this.battle.modify(baseDamage, 0.5);
		}

		// crit - not a modifier
		const isCrit = target.getMoveHitData(move).crit;
		if (isCrit) {
			baseDamage = tr(baseDamage * (move.critModifier || (this.battle.gen >= 6 ? 1.5 : 2)));
		}

		// random factor - also not a modifier
		if (!move.noDamageVariance) {
			const roll = this.battle.randomizer(baseDamage);
			const better = !!(move as ActiveMove & { luckyBreak?: boolean }).luckyBreak;
			const worse = !pokemon.isAlly(target) && target.hasAbilityOrPassive('fortunatewing');
			baseDamage = better === worse ? roll : (better ? Math.max : Math.min)(roll, this.battle.randomizer(baseDamage));
		}

		// STAB
		// Typeless moves normally skip STAB. Ascendance grants it through the ordinary STAB calculation.
		if (type !== '???' || (move.forceSTAB && pokemon.hasAbility('ascendance'))) {
			let stab: number | [number, number] = 1;

			const isSTAB =
				move.forceSTAB ||
				pokemon.hasType(type) ||
				pokemon.getTypes(false, true).includes(type) ||
				(move.types !== undefined ? pokemon.hasType(move.types) : false);
			if (isSTAB) {
				stab = 1.5;
			}

			if (pokemon.terastallized === 'Stellar') {
				stab = isSTAB ? 1.5 : pokemon.stellarBoostedTypes.includes(type) ? 1 : [4915, 4096];
				if (!isSTAB && !pokemon.stellarBoostedTypes.includes(type)) move.stellarBoosted = true;
			} else {
				if (pokemon.terastallized === type && pokemon.getTypes(false, true).includes(type)) {
					stab = 2;
				}
				stab = this.battle.runEvent('ModifySTAB', pokemon, target, move, stab);
			}

			recordClawSTAB(pokemon, target, move, stab, isSTAB);
			baseDamage = this.battle.modify(baseDamage, stab);
		}

		// types
		let typeMod = dualWieldContext(this.battle)?.typeMod ?? target.runEffectiveness(move);
		if (
			(move as any).dissonantEchoTarget === target &&
			(move as any).dissonantEchoProvider?.hasAbility('dissonantecho') &&
			typeMod < 0
		) {
			typeMod = 0;
		}
		typeMod = this.battle.clampIntRange(typeMod, -6, 6);
		if (this.battle.movehasType(move, 'Poison') && target.hasAbilityOrPassive('rivalresolve'))
			typeMod = Math.min(typeMod, -1);
		if (
			this.battle.movehasType(move, 'Rock') &&
			target.volatiles['moltenguard'] && !target.isAlly(pokemon) && target.hasAbility('infernaldominion') &&
			typeMod > 0
		) {
			if (!suppressMessages)
				this.battle.add(
					'-message',
					target.name + "'s flames melted and weakened the incoming rocks!",
				);
			typeMod = 0;
		}
		if (
			typeMod > 0 &&
			this.battle.movehasType(move, 'Fairy') &&
			target.hasAbilityOrPassive('abyssalrebirth')
		)
			typeMod = 0;
		if (!typeMod && foretold(pokemon, target)) {
			typeMod = 1;
			target.getMoveHitData(move).foretoldHit = true;
		}
		typeMod = target.applyEternalFlower(move, typeMod);
		if ((target.getMoveHitData(move) as { hallowed?: boolean }).hallowed) typeMod = -1;
		target.getMoveHitData(move).typeMod = typeMod;
		if (typeMod > 0) {
			if (!suppressMessages) this.battle.add('-supereffective', target);

			for (let i = 0; i < typeMod; i++) {
				baseDamage *= 2;
			}
		}
		if (typeMod < 0) {
			if (!suppressMessages) this.battle.add('-resisted', target);

			for (let i = 0; i > typeMod; i--) {
				baseDamage = tr(baseDamage / 2);
			}
		}

		if (isCrit && !suppressMessages) this.battle.add('-crit', target);

		if (
			pokemon.status === 'brn' &&
			move.category === 'Physical' &&
			!pokemon.hasAbility(['guts', 'sinisterblaze', 'kindledfury'])
		) {
			if (this.battle.gen < 6 || move.id !== 'facade') {
				baseDamage = this.battle.modify(baseDamage, 0.5);
			}
		}

		if (pokemon.status === 'frz' && move.category === 'Special') {
			if (this.battle.gen < 6 || move.id !== 'facade') {
				baseDamage = this.battle.modify(baseDamage, 0.5);
			}
		}
		const targetIsGmax = isGigantamaxed(target);
		const targetIsMega = !!(target.species.isMega || target.species.forme === 'Mega');
		const sourceIsGmax = isGigantamaxed(pokemon);
		const sourceIsMega = !!(pokemon.species.isMega || pokemon.species.forme === 'Mega');
		// Divineon's form is exempt from extra Stellar/Z target bonuses, regardless of ability.
		const targetIsDivineon = target.species.id === 'divineon';
		// One shared bonus, including when a Stellar user also uses a Z-Move.
		if (
			!targetIsDivineon &&
			target.hasType('???') &&
			(pokemon.terastallized === 'Stellar' || move.isZ)
		) {
			baseDamage = this.battle.modify(baseDamage, 1.5);
		}
		if (!targetIsDivineon && pokemon.terastallized === 'Stellar') {
			if (targetIsGmax) {
				baseDamage = this.battle.modify(baseDamage, 1.5);
			} else if (targetIsMega) {
				baseDamage = this.battle.modify(baseDamage, 1.3);
			}
		}
		if (!targetIsDivineon && move.isZ && targetIsGmax && pokemon.terastallized !== 'Stellar') {
			this.battle.debug('Z move Gmax damage boost');
			baseDamage = this.battle.modify(baseDamage, 1.3);
		}
		if (target.terastallized === 'Stellar' && (sourceIsGmax || sourceIsMega) && !move.isZ) {
			baseDamage = this.battle.modify(baseDamage, 0.9);
		}
		// Generation 5, but nothing later, sets damage to 1 before the final damage modifiers
		if (this.battle.gen === 5 && !baseDamage) baseDamage = 1;

		// Final modifier. Modifiers that modify damage after min damage check, such as Life Orb.
		baseDamage = this.battle.runEvent('ModifyDamage', pokemon, target, move, baseDamage);
		if (move.signaturePowerTotals?.defer) {
			const { Physical, Special } = move.signaturePowerTotals;
			baseDamage = this.battle.modify(baseDamage, Math.max(Physical, Special));
			delete move.signaturePowerTotals;
		}
		if (move.id === 'fissure' && !move.isZ && !move.isMax && target.hp * 2 <= target.maxhp) {
			baseDamage = this.battle.modify(baseDamage, 1.5);
		}
		if (!move.isZ && targetIsGmax) {
			baseDamage = this.battle.modify(baseDamage, 0.9);
		}
		if (sourceIsGmax) baseDamage = this.battle.modify(baseDamage, raidPower(pokemon, target, move));

		const { bypassProtect, gmaxGuard } = target.getMoveHitData(move);
		if (gmaxGuard) {
			// Resolve after all modifiers, once per target even through Protect.
			baseDamage = this.battle.modify(baseDamage, 0.25);
			this.battle.add('-message', move.name + ' broke through ' + gmaxGuard +
			(bypassProtect ? ' and protection' : '') + ' for quarter damage!');
		} else if (bypassProtect) {
			const shadowFeint = bypassProtect !== true && bypassProtect.id === 'shadowfeint';
			baseDamage = this.battle.modify(baseDamage, move.clockAttack ? 0.5 : shadowFeint ? [1, 3] : 0.25);
			if (bypassProtect !== true && bypassProtect.effectType === 'Ability') {
				this.battle.add('-ability', pokemon, bypassProtect.name);
			}
			this.battle.add('-zbroken', target);
		}

		// Splash is half this target's otherwise-calculated damage, after its own defenses.
		if (
			this.battle.gameType === 'freeforall' &&
			move.heavyArtilleryPrimary &&
			target.getSlot() !== move.heavyArtilleryPrimary
		)
			baseDamage = this.battle.modify(baseDamage, 0.5);

		// Generation 6-7 moves the check for minimum 1 damage after the final modifier...
		if (this.battle.gen !== 5 && !baseDamage) return 1;

		// ...but 16-bit truncation happens even later, and can truncate to 0
		return tr(baseDamage, 16);
	}

	/**
	 * Confusion damage is unique - most typical modifiers that get run when calculating
	 * damage (e.g. Huge Power, Life Orb, critical hits) don't apply. It also uses a 16-bit
	 * context for its damage, unlike the regular damage formula (though this only comes up
	 * for base damage).
	 */
	getConfusionDamage(pokemon: Pokemon, basePower: number) {
		const tr = this.battle.trunc;

		const attack = pokemon.calculateStat('atk', pokemon.boosts['atk']);
		const defense = pokemon.calculateStat('def', pokemon.boosts['def']);
		const level = pokemon.level;
		const baseDamage = tr(tr(tr(tr((2 * level) / 5 + 2) * basePower * attack) / defense) / 50) + 2;

		// Damage is 16-bit context in self-hit confusion damage
		let damage = tr(baseDamage, 16);
		damage = this.battle.randomizer(damage);
		return Math.max(1, damage);
	}

	// #endregion

	// #region MEGA EVOLUTION
	// ==================================================================

	canMegaEvo(pokemon: Pokemon) {
		if (pokemon.species.id === 'chitwo' || pokemon.m.lumineonRiftRevived) return null;
		if (pokemon.m.mewtwoDefeatUsed && pokemon.species.baseSpecies === 'Mewtwo') return null;
		if (pokemon.m.parasectMegaUsed) return null;
		const species = pokemon.baseSpecies;
		const altForme = species.otherFormes && this.dex.species.get(species.otherFormes[0]);
		const item = pokemon.getItem();
		if (species.id === 'gardevoirmegaalt') return null;
		if (species.id === 'alakazammegaalt') return null;
		if (species.id === 'alakazamalt' && item.id === 'alakazite') return 'Alakazam-Mega-Alt';
		if (species.id === 'charizardmegaxalt') return null;
		if (species.id === 'charizardalt' && item.id === 'charizarditex') return 'Charizard-Mega-X-Alt';
		if (species.id === 'gallademegaazzy') return null;
		if (species.id === 'galladeazzy' && item.id === 'galladite') return 'Gallade-Mega-Azzy';
		if (species.id === 'scolipedemegaazzy') return null;
		if (species.id === 'scolipedeazzy' && item.id === 'scolipite') return 'Scolipede-Mega-Azzy';
		// Mega Rayquaza
		if (
			(this.battle.gen <= 7 ||
				this.battle.ruleTable.has('+pokemontag:past') ||
				this.battle.ruleTable.has('+pokemontag:future')) &&
				altForme?.isMega &&
				!DisabledSpecies.has(altForme.id) &&
				altForme?.requiredMove &&
				pokemon.baseMoves.includes(toID(altForme.requiredMove)) &&
				!item.zMove
		) {
			return altForme.name;
		}
		if (!item.megaStone) return null;
		if (item.id === 'miloticide' && species.id !== 'milotic') return null;
		// Zygardite requires Power Construct to reach Complete Forme first.
		if (item.id === 'zygardite' && species.id !== 'zygardecomplete') return null;
		// TODO confirm with generation shift
		let megaEvolution = item.megaStone[species.name];
		if (
			megaEvolution &&
			megaEvolution !== species.name &&
			!DisabledSpecies.has(this.dex.species.get(megaEvolution).id)
		)
			return megaEvolution;
		// a hacked-in Megazard X can mega evolve into Megazard Y, but not into Megazard X
		// FIXME: Change to species.name when champions comes
		megaEvolution = item.megaStone[species.baseSpecies];
		if (
			megaEvolution &&
			megaEvolution !== species.name &&
			!DisabledSpecies.has(this.dex.species.get(megaEvolution).id)
		)
			return megaEvolution;
		// These two Golisopod lines use different stones. Do not fall back to a form from the wrong line.
		if (species.id === 'golisopod' || species.id === 'golisopodaevian') return null;
		const megaFormes = species.otherFormes?.filter(
			forme =>
				this.dex.species.get(forme).isMega && !DisabledSpecies.has(this.dex.species.get(forme).id),
		);
		if (megaFormes?.length && item.megaStone) {
			const fallbackMega = megaFormes
				.map(forme => this.dex.species.get(forme))
				.find(
					forme => forme.requiredItem === item.name || forme.requiredItems?.includes(item.name),
				);
			if (fallbackMega?.exists && fallbackMega.name !== species.name) return fallbackMega.name;
		}
		return null;
	}

	canMegaEvoX(pokemon: Pokemon) {
		if (pokemon.m.mewtwoDefeatUsed && pokemon.species.baseSpecies === 'Mewtwo') return null;
		const charizardFormes = ['Charizard', 'Charizard-Mega-X', 'Charizard-Mega-Y'];
		if (
			charizardFormes.includes(pokemon.baseSpecies.name) &&
			pokemon.getItem().id === 'charizarditey' &&
			pokemon.baseSpecies.name !== 'Charizard-Mega-X'
		) {
			return 'Charizard-Mega-X';
		}
		if (pokemon.baseSpecies.name === 'Banette' && pokemon.getItem().id === 'banettite') {
			return 'Banette-Mega-Z';
		}
		if (pokemon.baseSpecies.id === 'flygon' && pokemon.getItem().id === 'flygonite') {
			return 'Flygon-Mega-Z';
		}
		if (pokemon.baseSpecies.id === 'garchomp' && pokemon.getItem().id === 'garchompite') {
			return 'Garchomp-Mega-Z';
		}
		const gardevoirFormes = [
			'Gardevoir',
			'Gardevoir-Void',
			'Gardevoir-Mega-Alt',
			'Gardevoir-Mega',
			'Gardevoir-Mega-Z',
			'Gardevoir-Void-Mega',
		];
		if (
			gardevoirFormes.includes(pokemon.baseSpecies.name) &&
			pokemon.getItem().id === 'gardevoirite' &&
			pokemon.baseSpecies.name !== 'Gardevoir-Mega-Z'
		) {
			return 'Gardevoir-Mega-Z';
		}
		return null;
	}

	canMegaEvoY(pokemon: Pokemon) {
		if (pokemon.m.mewtwoDefeatUsed && pokemon.species.baseSpecies === 'Mewtwo') return null;
		const charizardFormes = ['Charizard', 'Charizard-Mega-X', 'Charizard-Mega-Y'];
		if (
			charizardFormes.includes(pokemon.baseSpecies.name) &&
			pokemon.getItem().id === 'charizarditex' &&
			pokemon.baseSpecies.name !== 'Charizard-Mega-Y'
		) {
			return 'Charizard-Mega-Y';
		}
		const sharedMegaData: Record<string, { formes: string[], normal: string, alternate: string }> = {
			sharpedonite: {
				formes: ['Sharpedo', 'Sharpedo-Mega', 'Sharpedo-Mega-Y'],
				normal: 'Sharpedo-Mega',
				alternate: 'Sharpedo-Mega-Y',
			},
			arbokite: {
				formes: ['Arbok', 'Arbok-Mega-X', 'Arbok-Mega-Y'],
				normal: 'Arbok-Mega-X',
				alternate: 'Arbok-Mega-Y',
			},
			meganiumite: {
				formes: ['Meganium', 'Meganium-Mega', 'Meganium-Mega-Y'],
				normal: 'Meganium-Mega',
				alternate: 'Meganium-Mega-Y',
			},
			torterranite: {
				formes: ['Torterra', 'Torterra-Mega-X', 'Torterra-Mega-Y'],
				normal: 'Torterra-Mega-X',
				alternate: 'Torterra-Mega-Y',
			},
			chimechite: {
				formes: ['Chimecho', 'Chimecho-Mega', 'Chimecho-Mega-Y'],
				normal: 'Chimecho-Mega',
				alternate: 'Chimecho-Mega-Y',
			},
		};
		const sharedMega = sharedMegaData[pokemon.getItem().id];
		if (sharedMega?.formes.includes(pokemon.baseSpecies.name)) {
			return pokemon.baseSpecies.name === sharedMega.alternate ?
				sharedMega.normal :
				sharedMega.alternate;
		}
		const gardevoirFormes = [
			'Gardevoir',
			'Gardevoir-Void',
			'Gardevoir-Mega-Alt',
			'Gardevoir-Mega',
			'Gardevoir-Mega-Z',
			'Gardevoir-Void-Mega',
		];
		if (
			!gardevoirFormes.includes(pokemon.baseSpecies.name) ||
			pokemon.getItem().id !== 'gardevoirite'
		)
			return null;
		if (
			[
				'Gardevoir',
				'Gardevoir-Void',
				'Gardevoir-Mega-Alt',
				'Gardevoir-Mega',
				'Gardevoir-Mega-Z',
			].includes(pokemon.baseSpecies.name)
		) {
			return 'Gardevoir-Void-Mega';
		}
		if (pokemon.baseSpecies.name === 'Gardevoir-Void-Mega') {
			return 'Gardevoir-Mega';
		}
		return null;
	}

	canUltraBurst(pokemon: Pokemon) {
		if (
			['Necrozma-Dawn-Wings', 'Necrozma-Dusk-Mane'].includes(pokemon.baseSpecies.name) &&
			pokemon.getItem().id === 'ultranecroziumz'
		) {
			return 'Necrozma-Ultra';
		}
		return null;
	}

	clearDynamaxForMega(pokemon: Pokemon) {
		if (!pokemon.volatiles['dynamax']) return;
		pokemon.removeVolatile('dynamax');
		pokemon.updateMaxHp();
	}

	refreshMegaOptions(pokemon: Pokemon) {
		const canUseAnotherGimmick =
			pokemon.side.gimmickCount < this.battle.gimmickLimit &&
			(this.battle.gameType !== 'freeforall' || pokemon.side.megaEvoCount < 2);
		pokemon.canMegaEvo = canUseAnotherGimmick ? this.canMegaEvo(pokemon) : false;
		pokemon.canMegaEvoX = canUseAnotherGimmick ? this.canMegaEvoX(pokemon) : false;
		pokemon.canMegaEvoY = canUseAnotherGimmick ? this.canMegaEvoY(pokemon) : false;
	}

	runMegaEvo(pokemon: Pokemon) {
		if (pokemon.m.mewtwoDefeatUsed && pokemon.species.baseSpecies === 'Mewtwo') return false;
		const speciesid = pokemon.canMegaEvo || pokemon.canUltraBurst;
		if (!speciesid || DisabledSpecies.has(this.dex.species.get(speciesid).id)) return false;
		const gimmick = pokemon.canMegaEvo ? 'Mega' : 'Ultraburst';
		if (!this.battle.useGimmick(pokemon, gimmick)) return false;

		if (!pokemon.checkPulseEvolution(this.dex.species.get(speciesid), pokemon.getItem()))
			return false;
		this.clearDynamaxForMega(pokemon);
		if (pokemon.species.id === 'mewtwo' && !pokemon.transformed)
			pokemon.m.mewtwoOriginalAbility ||= pokemon.baseAbility;
		if (!pokemon.formeChange(speciesid, pokemon.getItem(), true)) return false;
		if (toID(speciesid) === 'parasectmega') pokemon.m.parasectMegaUsed = true;
		if (toID(speciesid) === 'gardevoirvoidmega') {
			this.battle.add('-message', 'The Angel of Death has descended!');
		}
		this.battle.heal(
			pokemon.baseMaxhp / 8,
			pokemon,
			pokemon,
			this.battle.dex.conditions.get('megaenergy'),
		);
		this.battle.runEvent('AfterMega', pokemon);
		this.refreshMegaOptions(pokemon);
		return true;
	}

	// Let's Go
	runMegaEvoX(pokemon: Pokemon) {
		if (pokemon.m.mewtwoDefeatUsed && pokemon.species.baseSpecies === 'Mewtwo') return false;
		const speciesid = pokemon.canMegaEvoX;
		if (!speciesid || DisabledSpecies.has(this.dex.species.get(speciesid).id)) return false;
		if (!this.battle.useGimmick(pokemon, 'Mega')) return false;

		if (!pokemon.checkPulseEvolution(this.dex.species.get(speciesid), pokemon.getItem()))
			return false;
		this.clearDynamaxForMega(pokemon);
		if (pokemon.species.id === 'mewtwo' && !pokemon.transformed)
			pokemon.m.mewtwoOriginalAbility ||= pokemon.baseAbility;
		if (!pokemon.formeChange(speciesid, pokemon.getItem(), true)) return false;
		if (toID(speciesid) === 'gardevoirvoidmega') {
			this.battle.add('-message', 'The Angel of Death has descended!');
		}
		this.battle.heal(
			pokemon.baseMaxhp / 8,
			pokemon,
			pokemon,
			this.battle.dex.conditions.get('megaenergy'),
		);
		this.battle.runEvent('AfterMega', pokemon);
		this.refreshMegaOptions(pokemon);
		return true;
	}

	runMegaEvoY(pokemon: Pokemon) {
		if (pokemon.m.mewtwoDefeatUsed && pokemon.species.baseSpecies === 'Mewtwo') return false;
		const speciesid = pokemon.canMegaEvoY;
		if (!speciesid || DisabledSpecies.has(this.dex.species.get(speciesid).id)) return false;
		if (!this.battle.useGimmick(pokemon, 'Mega')) return false;

		if (!pokemon.checkPulseEvolution(this.dex.species.get(speciesid), pokemon.getItem()))
			return false;
		this.clearDynamaxForMega(pokemon);
		if (pokemon.species.id === 'mewtwo' && !pokemon.transformed)
			pokemon.m.mewtwoOriginalAbility ||= pokemon.baseAbility;
		if (!pokemon.formeChange(speciesid, pokemon.getItem(), true)) return false;
		if (toID(speciesid) === 'gardevoirvoidmega') {
			this.battle.add('-message', 'The Angel of Death has descended!');
		}
		this.battle.heal(
			pokemon.baseMaxhp / 8,
			pokemon,
			pokemon,
			this.battle.dex.conditions.get('megaenergy'),
		);
		this.battle.runEvent('AfterMega', pokemon);
		this.refreshMegaOptions(pokemon);
		return true;
	}

	canTerastallize(pokemon: Pokemon) {
		return pokemon.species.baseSpecies === 'Ogerpon' ? pokemon.teraType : 'Stellar';
	}

	terastallize(pokemon: Pokemon) {
		if (!this.battle.useGimmick(pokemon, 'Terastal')) return null;
		if (
			pokemon.species.baseSpecies === 'Ogerpon' &&
			pokemon.teraType !== 'Stellar' &&
			!['Fire', 'Grass', 'Rock', 'Water'].includes(pokemon.teraType) &&
			(!pokemon.illusion || pokemon.illusion.species.baseSpecies === 'Ogerpon')
		) {
			this.battle.hint(
				'If Ogerpon Terastallizes into a type other than Fire, Grass, Rock, or Water, the game crashes.',
				false,
				pokemon.side,
			);
			return;
		}

		if (pokemon.illusion && ['Ogerpon', 'Terapagos'].includes(pokemon.illusion.species.baseSpecies)) {
			this.battle.singleEvent(
				'End',
				this.dex.abilities.get('Illusion'),
				pokemon.abilityState,
				pokemon,
			);
		}

		const type = pokemon.species.baseSpecies === 'Ogerpon' ? pokemon.teraType : 'Stellar';
		this.battle.add('-terastallize', pokemon, type);
		pokemon.terastallized = type;
		pokemon.addedType = '';
		pokemon.knownType = true;
		pokemon.apparentType = type;
		if (type === 'Stellar') pokemon.addVolatile('stellarhealing');
		if (
			pokemon.species.baseSpecies === 'Ogerpon' &&
			['Fire', 'Grass', 'Rock', 'Water'].includes(pokemon.teraType)
		) {
			let ogerponSpecies = toID(pokemon.species.battleOnly || pokemon.species.id);
			ogerponSpecies += ogerponSpecies === 'ogerpon' ? 'tealtera' : 'tera';
			pokemon.formeChange(ogerponSpecies, null, true);
		}
		if (pokemon.species.name === 'Terapagos-Terastal') {
			pokemon.formeChange('Terapagos-Stellar', null, true);
		}
		if (
			pokemon.species.baseSpecies === 'Morpeko' &&
			!pokemon.transformed &&
			pokemon.baseSpecies.id !== pokemon.species.id
		) {
			pokemon.formeRegression = true;
			pokemon.baseSpecies = pokemon.species;
			pokemon.details = pokemon.getUpdatedDetails();
		}
		this.battle.runEvent('AfterTerastallization', pokemon);
	}

	// #endregion
}
