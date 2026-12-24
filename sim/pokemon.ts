import { voiceChoices } from '../data/borrowed-voices';
import { collectDisable, techniqueChanged, techniqueName } from '../data/technique-families';
import { smileSupport } from '../data/pride-if';
import { formSignature, signatureTarget } from '../data/form-signatures';
import { rewardIslandWatch } from '../data/legendary-abilities';
import { tryRotomEject } from '../data/rotom-eject';
import { refillMewtwoShield } from '../data/mewtwo-approved';
import { DisabledSpecies } from '../data/disabled-species';
import { clearGrandStrategyMarks } from '../data/grand-strategy';
import { arsenalType } from './adaptive-arsenal';
import {
	getAbilityComponentExclusions,
	getAbilityComponentAdditions,
} from '../data/passive-ability-cleanup';
import { PULSE_FIXED_MOVES } from '../data/pulse-fixed-moves';
import {
	adaptiveIgnoresAbility,
	adaptiveSuppressionException,
	adaptiveBlocksCondition,
	adaptiveStatus,
} from './adaptive-cycle';
import { AbilityComponents, unstableEvoComponents } from '../data/ability-components';
import { passiveEffect, passiveState, startGainedPassives, thematicPassives } from './species-passives';
import { RKSSystemMemoryAbilities } from '../data/rks-system-memory';
import { SignaturePassiveComponents } from '../data/signature-passive-data';
import { getGigantamaxForm, getGigantamaxSignature } from './gigantamax';
import { raidStatus } from './gmax-raid';
/**
 * Simulator Pokemon
 * Pokemon Showdown - http://pokemonshowdown.com/
 *
 * @license MIT license
 */

import type { RKSSystemAbility } from '../data/abilities';
import { State } from './state';
import { toID } from './dex';
import type {
	DynamaxOptions,
	MoveRequestData,
	PokemonMoveRequestData,
	PokemonSwitchRequestData,
} from './side';

/** A Pokemon's move slot. */
interface MoveSlot {
	id: ID;
	move: string;
	pp: number;
	maxpp: number;
	target?: string;
	disabled: boolean | 'hidden';
	disabledSource?: string;
	used: boolean;
	virtual?: boolean;
}

interface Attacker {
	source: Pokemon;
	damage: number;
	contact?: boolean;
	soundTurn?: number;
	thisTurn: boolean;
	move?: ID;
	slot: PokemonSlot;
	damageValue?: number | boolean | undefined;
}

type Roles = 'Queen' | 'King' | 'Pawn' | 'Bishop' | 'Knight' | 'Rook' | 'UsedPawn';

export interface EffectState {
	id: string;
	effectOrder: number;
	// TODO: set this to be an actual number after converting data/ to .ts
	duration?: number;
	[k: string]: any;
}

// Berries which restore PP/HP and thus inflict external staleness when given to an opponent as
// there are very few non-malicious competitive reasons to do so
export const RESTORATIVE_BERRIES = new Set([
	'leppaberry',
	'aguavberry',
	'enigmaberry',
	'figyberry',
	'iapapaberry',
	'magoberry',
	'sitrusberry',
	'wikiberry',
	'oranberry',
] as ID[]);

const ABILITY_REGIONAL_FORMS: { [ability: string]: [string, string] } = {
	aeviandiscipline: ['alakazam', 'alakazamrejuv'],
	aevianking: ['politoed', 'politoedrejuv'],
	aevianascendance: ['poliwrath', 'poliwrathrejuv'],
	aevianweb: ['galvantula', 'galvantularejuv'],
	aevianwing: ['unfezant', 'unfezantrejuv'],
	aeviandream: ['musharna', 'musharnarejuv'],
	aevianfrost: ['donphan', 'donphanrejuv'],
	aeviantoxin: ['drapion', 'drapionrejuv'],
	aevianspark: ['breloom', 'breloomrejuv'],
	aeviangrief: ['sigilyph', 'sigilyphrejuv'],
	aevianrocket: ['veluza', 'veluzarejuv'],
	aevianglacier: ['turtonator', 'turtonatorrejuv'],
	aevianbolt: ['druddigon', 'druddigonrejuv'],
	parasitism: ['parasect', 'parasectrejuv'],
	completeparasitism: ['parasect', 'parasectrejuv'],
	reflector: ['bronzong', 'bronzongrejuv'],
};

export class Pokemon {
	readonly side: Side;
	readonly battle: Battle;

	readonly set: PokemonSet;
	readonly name: string;
	/** `` `${sideid}: ${name}` `` - used to refer to pokemon in the protocol */
	readonly fullname: string;
	readonly level: number;
	readonly gender: GenderName;
	readonly happiness: number;
	readonly pokeball: ID;
	readonly dynamaxLevel: number;
	readonly gigantamax: boolean;

	/** Transform keeps the original pre-transformed Hidden Power in Gen 2-4. */
	readonly baseHpType: string;
	readonly baseHpPower: number;

	readonly baseMoveSlots: MoveSlot[];
	moveSlots: MoveSlot[];
	/** Only track for base move slots */
	ppUps: number[];

	hpType: string;
	hpPower: number;

	/**
	 * Index of `pokemon.side.pokemon` and `pokemon.side.active`, which are
	 * guaranteed to be the same for active pokemon. Note that this isn't
	 * its field position in multi battles - use `getSlot()` for that.
	 */
	position: number;
	/**
	 * Information about this pokemon visible to opponents when in battle
	 * (species, gender, level, shininess, tera state).
	 * @see https://github.com/smogon/pokemon-showdown/blob/master/sim/SIM-PROTOCOL.md#identifying-pok%C3%A9mon
	 */
	details: string;

	baseSpecies: Species;
	species: Species;
	speciesState: EffectState;
	passiveStates: { [id: string]: EffectState } = {};
	swappedPassives?: readonly string[];
	tracedPassives?: readonly string[];
	// Scoped to one Mimic resolution. Selected ability and native passives stay in place.
	borrowedTraits?: { ability?: ID, state?: EffectState, passives: string[] };

	status: ID;
	statusState: EffectState;
	volatiles: { [id: string]: EffectState };
	showCure?: boolean;

	/**
	 * These are the basic stats that appear on the in-game stats screen:
	 * calculated purely from the species base stats, level, IVs, EVs,
	 * and Nature, before modifications from item, ability, etc.
	 *
	 * Forme changes affect these, but Transform doesn't.
	 */
	baseStoredStats: StatsTable;
	/**
	 * These are pre-modification stored stats in-battle. At switch-in,
	 * they're identical to `baseStoredStats`, but can be temporarily changed
	 * until switch-out by effects such as Power Trick and Transform.
	 *
	 * Stat multipliers from abilities, items, and volatiles, such as
	 * Solar Power, Choice Band, or Swords Dance, are not stored in
	 * `storedStats`, but applied on top and accessed by `pokemon.getStat`.
	 *
	 * (Except in Gen 1, where stat multipliers are stored, leading
	 * to several famous glitches.)
	 */
	storedStats: StatsExceptHPTable;
	boosts: BoostsTable;

	baseAbility: ID;
	ability: ID;
	abilityState: EffectState;

	item: ID;
	itemState: EffectState;
	lastItem: ID;
	usedItemThisTurn: boolean;
	ateBerry: boolean;
	// Gens 3-4 only
	itemKnockedOff: boolean;

	trapped: boolean | 'hidden';
	maybeTrapped: boolean;
	maybeDisabled: boolean;
	/** true = locked,  */
	maybeLocked: boolean | null;

	illusion: Pokemon | null;
	transformed: boolean;

	maxhp: number;
	/** This is the max HP before Dynamaxing; it's updated for Power Construct etc */
	baseMaxhp: number;
	hp: number;
	/** Tracks entry and team-history triggers independently of volatile resets. */
	replacedFainted = false;
	previouslyFainted = false;
	fainted: boolean;
	faintQueued: boolean;
	subFainted: boolean | null;

	/** If this Pokemon should revert to its set species when it faints */
	formeRegression: boolean;

	types: string[];
	addedType: string;
	knownType: boolean;
	/** Keeps track of what type the client sees for this Pokemon. */
	apparentType: string;
	/** Battle-local visual state used by Z Protean; it never changes the saved species. */
	zProteanForme?: number;
	zProteanVisualSpecies?: string;

	/**
	 * If the switch is called by an effect with a special switch
	 * message, like U-turn or Baton Pass, this will be the ID of
	 * the calling effect.
	 */
	switchFlag: ID | boolean;
	forceSwitchFlag: boolean;
	skipBeforeSwitchOutEventFlag: boolean;
	draggedIn: number | null;
	newlySwitched: boolean;
	beingCalledBack: boolean;

	lastMove: ActiveMove | null;
	lastMoveDamage?: { turn: number, targets: Pokemon[] };
	// Gen 2 only
	lastMoveEncore?: ActiveMove | null;
	lastMoveUsed: ActiveMove | null;
	lastMoveTargetLoc?: number;
	moveThisTurn: string | boolean;
	statsRaisedThisTurn: boolean;
	statsLoweredThisTurn: boolean;
	/**
	 * The result of the last move used on the previous turn by this
	 * Pokemon. Stomping Tantrum checks this property for a value of false
	 * when determine whether to double its power, but it has four
	 * possible values:
	 *
	 * undefined indicates this Pokemon was not active last turn. It should
	 * not be used to indicate that a move was attempted and failed, either
	 * in a way that boosts Stomping Tantrum or not.
	 *
	 * null indicates that the Pokemon's move was skipped in such a way
	 * that does not boost Stomping Tantrum, either from having to recharge
	 * or spending a turn trapped by another Pokemon's Sky Drop.
	 *
	 * false indicates that the move completely failed to execute for any
	 * reason not mentioned above, including missing, the target being
	 * immune, the user being immobilized by an effect such as paralysis, etc.
	 *
	 * true indicates that the move successfully executed one or more of
	 * its effects on one or more targets, including hitting with an attack
	 * but dealing 0 damage to the target in cases such as Disguise, or that
	 * the move was blocked by one or more moves such as Protect.
	 */
	moveLastTurnResult: boolean | null | undefined;
	/**
	 * The result of the most recent move used this turn by this Pokemon.
	 * At the start of each turn, the value stored here is moved to its
	 * counterpart, moveLastTurnResult, and this property is reinitialized
	 * to undefined. This property can have one of four possible values:
	 *
	 * undefined indicates that this Pokemon has not yet finished an
	 * attempt to use a move this turn. As this value is only overwritten
	 * after a move finishes execution, it is not sufficient for an event
	 * to examine only this property when checking if a Pokemon has not
	 * moved yet this turn if the event could take place during that
	 * Pokemon's move.
	 *
	 * null indicates that the Pokemon's move was skipped in such a way
	 * that does not boost Stomping Tantrum, either from having to recharge
	 * or spending a turn trapped by another Pokemon's Sky Drop.
	 *
	 * false indicates that the move completely failed to execute for any
	 * reason not mentioned above, including missing, the target being
	 * immune, the user being immobilized by an effect such as paralysis, etc.
	 *
	 * true indicates that the move successfully executed one or more of
	 * its effects on one or more targets, including hitting with an attack
	 * but dealing 0 damage to the target in cases such as Disguise. It can
	 * also mean that the move was blocked by one or more moves such as
	 * Protect. Uniquely, this value can also be true if this Pokemon mega
	 * evolved or ultra bursted this turn, but in that case the value should
	 * always be overwritten by a move action before the end of that turn.
	 */
	moveThisTurnResult: boolean | null | undefined;
	/**
	 * The undynamaxed HP value this Pokemon was reduced to by damage this turn,
	 * or false if it hasn't taken damage yet this turn
	 *
	 * Used for Assurance, Emergency Exit, and Wimp Out
	 */
	hurtThisTurn: number | null;
	lastDamage: number;
	attackedBy: Attacker[];
	timesAttacked: number;

	isActive: boolean;
	activeTurns: number;
	/**
	 * This is for Fake-Out-likes specifically - it mostly counts how many move
	 * actions you've had since the last time you switched in, so 1/turn normally,
	 * +1 for Dancer/Instruct, -1 for shifting/Sky Drop.
	 *
	 * Incremented before the move is used, so the first move use has
	 * `activeMoveActions === 1`.
	 *
	 * Unfortunately, Truant counts Mega Evolution as an action and Fake
	 * Out doesn't, meaning that Truant can't use this number.
	 */
	activeMoveActions: number;
	previouslySwitchedIn: number;
	truantTurn: boolean;
	bondTriggered: boolean;
	battleFervorBoosted: boolean;
	// Gen 9 only
	heroMessageDisplayed: boolean;
	swordBoost: boolean;
	shieldBoost: boolean;
	stellarBoostedTypes: string[];

	/** Have this pokemon's Start events run yet? (Start events run every switch-in) */
	isStarted: boolean;
	duringMove: boolean;

	weighthg: number;
	speed: number;

	canMegaEvo: string | false | null | undefined;
	canMegaEvoX: string | false | null | undefined;
	canMegaEvoY: string | false | null | undefined;
	canUltraBurst: string | null | undefined;
	canDynamax: string | false | undefined;
	readonly canGigantamax: string | null;
	/**
	 * A Pokemon's Tera type if it can Terastallize, false if it is temporarily unable to tera and should have its
	 * ability restored upon switching out, or null if its inability to tera is permanent.
	 */
	canTerastallize: string | false | null;
	teraType: string;
	baseTypes: string[];
	terastallized?: string;

	/** A Pokemon's currently 'staleness' with respect to the Endless Battle Clause. */
	staleness?: 'internal' | 'external';
	/** Staleness that will be set once a future action occurs (eg. eating a berry). */
	pendingStaleness?: 'internal' | 'external';
	/** Temporary staleness that lasts only until the Pokemon switches. */
	volatileStaleness?: 'external';

	// Gen 1 only
	modifiedStats?: StatsExceptHPTable;
	modifyStat?: (this: Pokemon, statName: StatIDExceptHP, modifier: number) => void;
	// Stadium only
	recalculateStats?: (this: Pokemon) => void;

	/**
	 * An object for storing untyped data, for mods to use.
	 */
	m: {
		innate?: string, // Partners in Crime
		originalSpecies?: string, // Mix and Mega
		[key: string]: any,
	};

	// Chess field specific
	Role?: Roles;
	constructor(set: string | AnyObject, side: Side) {
		this.side = side;
		this.battle = side.battle;

		this.m = {};

		const pokemonScripts = this.battle.dex.data.Scripts.pokemon;
		if (pokemonScripts) Object.assign(this, pokemonScripts);

		if (this.battle.format.pokemon) Object.assign(this, this.battle.format.pokemon);

		if (typeof set === 'string') set = { name: set };

		this.baseSpecies = this.battle.dex.species.get(set.species || set.name);
		if (!this.baseSpecies.exists) {
			throw new Error(`Unidentified species: ${this.baseSpecies.name}`);
		}
		// Ability-driven Rejuv forms begin with ordinary stats, types and preview details.
		const regional = Object.values(ABILITY_REGIONAL_FORMS).find(
			forms => forms[1] === this.baseSpecies.id,
		);
		if (regional) {
			set.ability ||= this.baseSpecies.abilities[0];
			if (set.name === set.species) set.name = '';
			this.baseSpecies = this.battle.dex.species.get(regional[0]);
			set.species = this.baseSpecies.name;
		}
		if (this.baseSpecies.requiredItem === 'Anomaly Core' && toID(set.item) !== 'anomalycore') {
			const baseSpecies = this.battle.dex.species.get(
				this.baseSpecies.changesFrom || this.baseSpecies.baseSpecies,
			);
			if (baseSpecies.exists) {
				this.baseSpecies = baseSpecies;
				set.species = baseSpecies.name;
				if (!Object.values(baseSpecies.abilities).includes(set.ability))
					set.ability = baseSpecies.abilities['0'];
			}
		}
		this.set = set as PokemonSet;
		if (this.baseSpecies.baseSpecies === 'Silvally') this.set.shiny = true;

		if (DisabledSpecies.has(this.baseSpecies.id))
			throw new Error(this.baseSpecies.name + ' is disabled.');
		this.species = this.baseSpecies;
		if (set.name === set.species || !set.name) {
			set.name = this.baseSpecies.baseSpecies;
		}
		this.speciesState = this.battle.initEffectState({ id: this.species.id });

		this.name = set.name.substr(0, 20);
		this.fullname = `${this.side.id}: ${this.name}`;

		set.level = this.battle.clampIntRange(set.adjustLevel || set.level || 100, 1, 9999);
		this.level = set.level;
		const genders: { [key: string]: GenderName | null } = { __proto__: null, M: 'M', F: 'F', N: 'N' };
		this.gender = genders[set.gender] || this.species.gender || this.battle.sample(['M', 'F']);
		if (this.gender === 'N') this.gender = '';
		this.happiness =
			typeof set.happiness === 'number' ? this.battle.clampIntRange(set.happiness, 0, 255) : 255;
		if (this.battle.format.mod === 'gen7letsgo') this.happiness = 70;
		this.pokeball = toID(this.set.pokeball) || ('pokeball' as ID);
		this.dynamaxLevel =
			typeof set.dynamaxLevel === 'number' ? this.battle.clampIntRange(set.dynamaxLevel, 0, 10) : 10;
		this.gigantamax = this.set.gigantamax || false;

		this.baseMoveSlots = [];
		this.moveSlots = [];
		this.ppUps = [];
		if (!this.set.moves?.length) {
			throw new Error(`Set ${this.name} has no moves`);
		}
		for (const moveid of this.set.moves) {
			let move = this.battle.dex.moves.get(moveid);
			if (!move.id) continue;
			if (move.id === 'hiddenpower' && move.type !== 'Normal') {
				if (!set.hpType) set.hpType = move.type;
				move = this.battle.dex.moves.get('hiddenpower');
			}
			const ppUps = move.noPPBoosts || move.id === 'trumpcard' ? 0 : 3;
			const basePP = this.battle.calculatePP(move, ppUps);
			this.baseMoveSlots.push({
				move: move.name,
				id: move.id,
				pp: basePP,
				maxpp: basePP,
				target: move.target,
				disabled: false,
				disabledSource: '',
				used: false,
			});
			this.ppUps.push(ppUps);
		}

		this.position = 0;
		this.details = this.getUpdatedDetails();

		this.status = '';
		this.statusState = this.battle.initEffectState({});
		this.volatiles = {};
		this.showCure = undefined;

		if (!this.set.evs) {
			this.set.evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
		}
		if (!this.set.ivs) {
			this.set.ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
		}
		const stats: StatsTable = { hp: 31, atk: 31, def: 31, spe: 31, spa: 31, spd: 31 };
		let stat: StatID;
		for (stat in stats) {
			if (!this.set.evs[stat]) this.set.evs[stat] = 0;
			if (!this.set.ivs[stat] && this.set.ivs[stat] !== 0) this.set.ivs[stat] = 31;
		}
		for (stat in this.set.evs) {
			this.set.evs[stat] = this.battle.clampIntRange(this.set.evs[stat], 0, 255);
		}
		for (stat in this.set.ivs) {
			this.set.ivs[stat] = this.battle.clampIntRange(this.set.ivs[stat], 0, 31);
		}
		if (this.battle.gen && this.battle.gen <= 2) {
			// We represent DVs using even IVs. Ensure they are in fact even.
			for (stat in this.set.ivs) {
				this.set.ivs[stat] &= 30;
			}
		}

		const hpData = this.battle.dex.getHiddenPower(this.set.ivs);
		this.hpType = set.hpType || hpData.type;
		this.hpPower = hpData.power;

		this.baseHpType = this.hpType;
		this.baseHpPower = this.hpPower;

		// initialized in this.setSpecies(this.baseSpecies)
		this.baseStoredStats = null!;
		this.storedStats = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
		this.boosts = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, accuracy: 0, evasion: 0 };

		this.baseAbility = this.battle.dex.abilities.get(set.ability).id;
		this.ability = this.baseAbility;
		this.abilityState = this.battle.initEffectState({ id: this.ability, target: this });

		this.item = toID(set.item);
		this.itemState = this.battle.initEffectState({ id: this.item, target: this });
		this.lastItem = '';
		this.usedItemThisTurn = false;
		this.ateBerry = false;
		this.itemKnockedOff = false;

		this.trapped = false;
		this.maybeTrapped = false;
		this.maybeDisabled = false;
		this.maybeLocked = false;

		this.illusion = null;
		this.transformed = false;

		this.fainted = false;
		this.faintQueued = false;
		this.subFainted = null;

		this.formeRegression = false;

		this.types = this.baseSpecies.types;
		this.baseTypes = this.types;
		this.addedType = '';
		this.knownType = true;
		this.apparentType = this.baseSpecies.types.join('/');
		// Every Pokemon has a Terastal type
		this.teraType =
			this.baseSpecies.baseSpecies === 'Ogerpon' ? this.set.teraType || this.types[0] : 'Stellar';

		this.switchFlag = false;
		this.forceSwitchFlag = false;
		this.skipBeforeSwitchOutEventFlag = false;
		this.draggedIn = null;
		this.newlySwitched = false;
		this.beingCalledBack = false;

		this.lastMove = null;
		// This is used in gen 2 only, here to avoid code repetition.
		// Only declared if gen 2 to avoid declaring an object we aren't going to need.
		if (this.battle.gen === 2) this.lastMoveEncore = null;
		this.lastMoveUsed = null;
		this.moveThisTurn = '';
		this.statsRaisedThisTurn = false;
		this.statsLoweredThisTurn = false;
		this.hurtThisTurn = null;
		this.lastDamage = 0;
		this.attackedBy = [];
		this.timesAttacked = 0;

		this.isActive = false;
		this.activeTurns = 0;
		this.activeMoveActions = 0;
		this.previouslySwitchedIn = 0;
		this.truantTurn = false;
		this.bondTriggered = false;
		this.battleFervorBoosted = false;
		this.heroMessageDisplayed = false;
		this.swordBoost = false;
		this.shieldBoost = false;
		this.stellarBoostedTypes = [];
		this.isStarted = false;
		this.duringMove = false;

		this.weighthg = 1;
		this.speed = 0;

		this.canMegaEvo = this.battle.actions.canMegaEvo(this);
		this.canMegaEvoX = this.battle.actions.canMegaEvoX?.(this);
		this.canMegaEvoY = this.battle.actions.canMegaEvoY?.(this);
		this.canUltraBurst = this.battle.actions.canUltraBurst(this);
		this.canGigantamax = getGigantamaxSignature(this.battle.dex, this.baseSpecies);
		this.canTerastallize = this.battle.actions.canTerastallize(this);
		const originalSpecies = toID(this.set.species);
		this.canDynamax = getGigantamaxForm(this.battle.dex, this.baseSpecies, originalSpecies);
		// This is used in gen 1 only, here to avoid code repetition.
		// Only declared if gen 1 to avoid declaring an object we aren't going to need.
		if (this.battle.gen === 1) this.modifiedStats = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

		this.maxhp = 0;
		this.baseMaxhp = 0;
		this.hp = 0;
		this.clearVolatile();
		this.hp = this.maxhp;
	}

	toJSON(): AnyObject {
		return State.serializePokemon(this);
	}

	get moves(): readonly string[] {
		return this.moveSlots.map(moveSlot => moveSlot.id);
	}

	get baseMoves(): readonly string[] {
		return this.baseMoveSlots.map(moveSlot => moveSlot.id);
	}

	getSlot(): PokemonSlot {
		const positionOffset = Math.floor(this.side.n / 2) * this.side.active.length;
		const positionLetter = 'abcdef'.charAt(this.position + positionOffset);
		return (this.side.id + positionLetter) as PokemonSlot;
	}

	getFieldPositionValue() {
		// p1a, p2a, p3a, ..., p1b, p2b, p3b, ...
		return this.side.n + this.battle.sides.length * this.position;
	}

	toString() {
		const fullname = this.illusion ? this.illusion.fullname : this.fullname;
		return this.isActive ? this.getSlot() + fullname.slice(2) : fullname;
	}

	getUpdatedDetails(level?: number) {
		let name = this.species.name;
		if (this.species.id === 'delibird' && (this.ability ?? toID(this.set.ability)) === 'evilsanta') {
			name = 'Delibird-EvilSanta';
		}
		if (['Greninja-Bond', 'Rockruff-Dusk'].includes(name)) name = this.species.baseSpecies;
		if (!level) level = this.level;
		return (
			name +
			(level === 100 ? '' : `, L${level}`) +
			(this.gender === '' ? '' : `, ${this.gender}`) +
			(this.set.shiny ? ', shiny' : '')
		);
	}

	getFullDetails = () => {
		const health = this.getHealth();
		let details = this.details;
		if (this.illusion) {
			details = this.illusion.getUpdatedDetails(
				this.battle.ruleTable.has('illusionlevelmod') ? this.illusion.level : this.level,
			);
		}
		if (this.terastallized) details += `, tera:${this.terastallized}`;
		return {
			side: health.side,
			secret: `${details}|${health.secret}`,
			shared: `${details}|${health.shared}`,
		};
	};

	updateSpeed() {
		this.speed = this.getActionSpeed();
	}

	calculateStat(statName: StatIDExceptHP, boost: number, modifier?: number, statUser?: Pokemon, baseOverride?: number) {
		statName = toID(statName) as StatIDExceptHP;
		// @ts-expect-error type checking prevents 'hp' from being passed, but we're paranoid
		if (statName === 'hp') throw new Error('Please read `maxhp` directly');

		// base stat
		let stat = baseOverride ?? this.storedStats[statName];
		if (statName === 'spa' && this.hasAbilityOrPassive('twincrests')) stat = this.storedStats.atk;

		// Wonder Room swaps defenses before calculating anything else
		if ('wonderroom' in this.battle.field.pseudoWeather) {
			if (statName === 'def') {
				stat = this.storedStats['spd'];
			} else if (statName === 'spd') {
				stat = this.storedStats['def'];
			}
		}

		// stat boosts
		let boosts: SparseBoostsTable = {};
		const boostName = statName as BoostID;
		boosts[boostName] = boost;
		boosts = this.battle.runEvent('ModifyBoost', statUser || this, null, null, boosts);
		boost = boosts[boostName]!;
		const boostTable = [1, 1.5, 2, 2.5, 3, 3.5, 4];
		if (boost > 6) boost = 6;
		if (boost < -6) boost = -6;
		if (boost >= 0) {
			stat = Math.floor(stat * boostTable[boost]);
		} else {
			stat = Math.floor(stat / boostTable[-boost]);
		}

		// stat modifier
		return this.battle.modify(stat, modifier || 1);
	}

	getStat(statName: StatIDExceptHP, unboosted?: boolean, unmodified?: boolean) {
		statName = toID(statName) as StatIDExceptHP;
		// @ts-expect-error type checking prevents 'hp' from being passed, but we're paranoid
		if (statName === 'hp') throw new Error('Please read `maxhp` directly');

		// base stat
		let stat = this.storedStats[statName];
		if (statName === 'spa' && this.hasAbilityOrPassive('twincrests')) stat = this.storedStats.atk;

		// Download ignores Wonder Room's effect, but this results in
		// stat stages being calculated on the opposite defensive stat
		if (unmodified && 'wonderroom' in this.battle.field.pseudoWeather) {
			if (statName === 'def') {
				statName = 'spd';
			} else if (statName === 'spd') {
				statName = 'def';
			}
		}

		// stat boosts
		if (!unboosted) {
			let boosts = this.boosts;
			if (!unmodified) {
				boosts = this.battle.runEvent('ModifyBoost', this, null, null, { ...boosts });
			}
			let boost = boosts[statName];
			const boostTable = [1, 1.5, 2, 2.5, 3, 3.5, 4];
			if (boost > 6) boost = 6;
			if (boost < -6) boost = -6;
			if (boost >= 0) {
				stat = Math.floor(stat * boostTable[boost]);
			} else {
				stat = Math.floor(stat / boostTable[-boost]);
			}
		}

		// stat modifier effects
		if (!unmodified) {
			const statTable: { [s in StatIDExceptHP]: string } = {
				atk: 'Atk',
				def: 'Def',
				spa: 'SpA',
				spd: 'SpD',
				spe: 'Spe',
			};
			stat = this.battle.runEvent('Modify' + statTable[statName], this, null, null, stat);
		}

		if (statName === 'spe' && stat > 10000 && !this.battle.format.battle?.trunc) stat = 10000;
		return stat;
	}

	getActionSpeed() {
		let speed = this.getStat('spe', false, false);
		const trickRoomCheck = this.battle.ruleTable.has('twisteddimensionmod') ?
			!this.battle.field.getPseudoWeather('trickroom') :
			this.battle.field.getPseudoWeather('trickroom');
		if (trickRoomCheck) {
			speed = 10000 - speed;
		}
		return this.battle.trunc(speed, 13);
	}

	/**
	 * Gets the Pokemon's best stat.
	 * Moved to its own method due to frequent use of the same code.
	 * Used by Beast Boost, Quark Drive, and Protosynthesis.
	 */
	getBestStat(unboosted?: boolean, unmodified?: boolean): StatIDExceptHP {
		let statName: StatIDExceptHP = 'atk';
		let bestStat = 0;
		const stats: StatIDExceptHP[] = ['atk', 'def', 'spa', 'spd', 'spe'];
		for (const i of stats) {
			if (this.getStat(i, unboosted, unmodified) > bestStat) {
				statName = i;
				bestStat = this.getStat(i, unboosted, unmodified);
			}
		}

		return statName;
	}

	/* Commented out for now until a use for Combat Power is found in Let's Go
	getCombatPower() {
		let statSum = 0;
		let awakeningSum = 0;
		for (const stat in this.stats) {
			statSum += this.calculateStat(stat, this.boosts[stat as BoostName]);
			awakeningSum += this.calculateStat(
				stat, this.boosts[stat as BoostName]) + this.set.evs[stat];
		}
		const combatPower = Math.floor(Math.floor(statSum * this.level * 6 / 100) +
			(Math.floor(awakeningSum) * Math.floor((this.level * 4) / 100 + 2)));
		return this.battle.clampIntRange(combatPower, 0, 10000);
	}
	*/

	getWeight() {
		const weighthg = this.battle.runEvent('ModifyWeight', this, null, null, this.weighthg);
		return Math.max(1, weighthg);
	}

	getMoveData(move: string | Move) {
		const slot = typeof move === 'string' ? undefined : (move as ActiveMove).ppSlot;
		move = this.battle.dex.moves.get(move);
		if (slot !== undefined) return this.moveSlots[slot]?.id === move.id ? this.moveSlots[slot] : null;
		for (const moveSlot of this.moveSlots) {
			if (moveSlot.id === move.id) {
				return moveSlot;
			}
		}
		return null;
	}

	getMoveSlot(slotIndex: number) {
		// used by Gen 1
		if (slotIndex < 0 || slotIndex >= this.moveSlots.length) return null;
		return this.moveSlots[slotIndex];
	}

	getMoveHitData(move: ActiveMove) {
		if (!move.moveHitData) move.moveHitData = {};
		const slot = this.getSlot();
		return (
			move.moveHitData[slot] ||
			(move.moveHitData[slot] = {
				crit: false,
				typeMod: 0,
				bypassProtect: false,
			})
		);
	}

	alliesAndSelf(): Pokemon[] {
		return this.side.allies();
	}

	allies(): Pokemon[] {
		return this.side.allies().filter(ally => ally !== this);
	}

	adjacentAllies(): Pokemon[] {
		return this.side.allies().filter(ally => this.isAdjacent(ally));
	}

	foes(all?: boolean): Pokemon[] {
		return this.side.foes(all);
	}

	adjacentFoes(): Pokemon[] {
		if (this.battle.activePerHalf <= 2) return this.side.foes();
		return this.side.foes().filter(foe => this.isAdjacent(foe));
	}

	isAlly(pokemon: Pokemon | null) {
		return !!pokemon && (this.side === pokemon.side || this.side.allySide === pokemon.side);
	}

	isAdjacent(pokemon2: Pokemon) {
		if (this.fainted || pokemon2.fainted) return false;
		if (this.battle.activePerHalf <= 2) return this !== pokemon2;
		if (this.side === pokemon2.side) return Math.abs(this.position - pokemon2.position) === 1;
		return Math.abs(this.position + pokemon2.position + 1 - this.side.active.length) <= 1;
	}

	getUndynamaxedHP(amount?: number) {
		const hp = amount || this.hp;
		if (this.volatiles['dynamax']) {
			return Math.ceil((hp * this.baseMaxhp) / this.maxhp);
		}
		return hp;
	}

	/** Get targets for Dragon Darts */
	getSmartTargets(target: Pokemon, move: ActiveMove) {
		const target2 = target.adjacentAllies().find(ally => !ally.volatiles['commanding']);
		if (!target2 || target2 === this || !target2.hp) {
			move.smartTarget = false;
			return [target];
		}
		if (!target.hp) {
			move.smartTarget = false;
			return [target2];
		}
		return [target, target2];
	}

	getAtLoc(targetLoc: number) {
		if (this.battle.gameType === 'freeforall') {
			for (const side of this.battle.sides) {
				for (const target of side.active) {
					if (target && this.getLocOf(target) === targetLoc) return target;
				}
			}
			return undefined;
		}
		let side = this.battle.sides[targetLoc < 0 ? this.side.n % 2 : (this.side.n + 1) % 2];
		targetLoc = Math.abs(targetLoc);
		if (targetLoc > side.active.length) {
			targetLoc -= side.active.length;
			side = this.battle.sides[side.n + 2];
		}
		if (!side) return undefined;
		return side.active[targetLoc - 1];
	}

	/**
	 * Returns a relative location: 1-3, positive for foe, and negative for ally.
	 * Use `getAtLoc` to reverse.
	 */
	getLocOf(target: Pokemon) {
		const positionOffset = Math.floor(target.side.n / 2) * target.side.active.length;
		const position = target.position + positionOffset + 1;
		const sameHalf = this.side.n % 2 === target.side.n % 2;
		return sameHalf ? -position : position;
	}

	getMoveTargets(
		move: ActiveMove,
		target: Pokemon,
	): { targets: Pokemon[], pressureTargets: Pokemon[] } {
		let targets: Pokemon[] = [];

		switch (move.target) {
		case 'all':
		case 'foeSide':
		case 'allySide':
		case 'allyTeam':
			if (!move.target.startsWith('foe')) {
				targets.push(...this.alliesAndSelf());
			}
			if (!move.target.startsWith('ally')) {
				targets.push(...this.foes(true));
			}
			if (targets.length && !targets.includes(target)) {
				this.battle.retargetLastMove(targets[targets.length - 1]);
			}
			break;
		case 'allAdjacent':
			targets.push(...this.adjacentAllies());
			// falls through
		case 'allAdjacentFoes':
			targets.push(...this.adjacentFoes());
			targets = targets.filter(pokemon => !pokemon.volatiles['commanding']);
			if (targets.length && !targets.includes(target)) {
				this.battle.retargetLastMove(targets[targets.length - 1]);
			}
			break;
		case 'allies':
			targets = this.alliesAndSelf();
			break;
		default:
			const selectedTarget = target;
			if (
				!target ||
				(target.fainted && !target.isAlly(this) && this.battle.gameType !== 'freeforall')
			) {
				// If a targeted foe faints, the move is retargeted
				const possibleTarget = this.battle.getRandomTarget(this, move);
				if (!possibleTarget) return { targets: [], pressureTargets: [] };
				target = possibleTarget;
			}
			// A foe aiming at a swallowed Tatsugiri targets its current Dondozo instead.
			const host = target.volatiles['commanding']?.source;
			if (host?.hp && host.isActive && !this.isAlly(target)) target = host;
			if (this.battle.activePerHalf > 1 && !move.tracksTarget) {
				const isCharging =
						move.flags['charge'] &&
						!this.volatiles['twoturnmove'] &&
						!(
							move.id === 'dive' &&
							this.battle.field.isTerrain([
								'watersurfaceterrain',
								'underwaterterrain',
								'midnightzoneterrain',
							])
						) &&
						!(
							move.id.startsWith('solarb') &&
							['sunnyday', 'desolateland'].includes(this.effectiveWeather())
						) &&
						!(
							move.id === 'electroshot' &&
							['raindance', 'primordialsea'].includes(this.effectiveWeather())
						) &&
						!(this.hasItem('powerherb') && move.id !== 'skydrop');
				if (
					!isCharging &&
					!(move.id === 'pursuit' && (target.beingCalledBack || target.switchFlag))
				) {
					target = this.battle.priorityEvent('RedirectTarget', this, this, move, target);
				}
			}
			if (move.smartTarget) {
				targets = this.getSmartTargets(target, move);
				target = targets[0];
			} else {
				targets.push(target);
			}
			if (target.fainted && !move.flags['futuremove']) {
				return { targets: [], pressureTargets: [] };
			}
			if (selectedTarget !== target) {
				this.battle.retargetLastMove(target);
			}
		}

		if (move.id === 'nobleroar' && this.battle.crossfireActive) {
			const count = this.volatiles.crossfirecount;
			if (count?.sides?.length >= 2 && count.attackers) {
				const echo = (count.attackers as Pokemon[]).slice().reverse().find(foe =>
					foe !== target && foe.hp && foe.isActive && !foe.isAlly(this)
				);
				if (echo) {
					echo.getMoveHitData(move).nobleRoarEcho = true;
					targets.push(echo);
				}
			}
		}

		// Resolve apparent targets for Pressure.
		let pressureTargets = targets;
		if (move.target === 'foeSide') {
			pressureTargets = [];
		}
		if (move.flags['mustpressure']) {
			pressureTargets = this.foes();
		}

		return { targets, pressureTargets };
	}

	ignoringAbility() {
		if (this.battle.gen >= 5 && !this.isActive) return true;
		if (this.ability === 'adaptivecycle') return false;

		// Certain Abilities won't activate while Transformed, even if they ordinarily couldn't be suppressed (e.g. Disguise)
		if (this.getAbility().flags['notransform'] && this.transformed) return true;
		const resistsSuppression = this.getAbility().flags['cantsuppress'];
		if (resistsSuppression && this.ability !== 'ragingstorm') return false;
		if (!resistsSuppression && (this.volatiles['gastroacid'] || this.volatiles['meridianseal'])) {
			if (this.ability === 'cursedarmament') delete this.abilityState.charged;
			return true;
		}

		// Check if any active pokemon have the ability Neutralizing Gas
		if (this.hasItem('Ability Shield') || this.ability === ('neutralizinggas' as ID)) return false;
		for (const pokemon of this.battle.getAllActive()) {
			// can't use hasAbility because it would lead to infinite recursion
			if (adaptiveSuppressionException(this, pokemon)) continue;
			if (
				pokemon.ability === ('neutralizinggas' as ID) &&
				!pokemon.volatiles['gastroacid'] &&
				!pokemon.volatiles['meridianseal'] &&
				!pokemon.transformed &&
				!pokemon.abilityState.ending &&
				!this.volatiles['commanding']
			) {
				if (this.ability === 'cursedarmament') delete this.abilityState.charged;
				return true;
			}
		}

		return false;
	}

	/** Keep ability-driven regional typing aligned with the active ability. */
	revertSuppressedRegionalForm() {
		if (!this.isActive || !this.hp || this.transformed) return false;
		const forms = ABILITY_REGIONAL_FORMS[this.ability];
		const current = Object.values(ABILITY_REGIONAL_FORMS).find(pair => pair[1] === this.species.id);
		if (!forms?.includes(this.species.id)) {
			if (!current) return false;
			this.baseSpecies = this.battle.dex.species.get(current[0]);
			this.formeChange(current[0], null, false);
			this.updateMaxHp(true);
			delete this.m.regionalFormSuppressed;
			return true;
		}
		if (this.ignoringAbility()) {
			this.m.regionalFormSuppressed = true;
			if (this.species.id === forms[1]) {
				this.formeChange(forms[0], this.battle.dex.conditions.get('gastroacid'), false);
				this.updateMaxHp(true);
			}
			return true;
		}
		if (this.m.regionalFormSuppressed) {
			delete this.m.regionalFormSuppressed;
			this.formeChange(forms[1], this.getAbility(), false);
			this.updateMaxHp(true);
			return true;
		}
		return false;
	}

	ignoringItem(isFling = false) {
		if (this.getItem().isPrimalOrb) return false;
		if (this.battle.gen >= 5 && !this.isActive) return true;
		if (this.volatiles['embargo'] || this.battle.field.pseudoWeather['magicroom']) return true;
		// check Fling first to avoid infinite recursion
		if (isFling) return this.battle.gen >= 5 && this.hasAbility(['klutz', 'fossilfrenzy']);
		return !this.getItem().ignoreKlutz && this.hasAbility(['klutz', 'fossilfrenzy']);
	}

	deductPP(move: string | Move, amount?: number | null, target?: Pokemon | null | false) {
		const ppData = this.getMoveData(move);
		if (!ppData) return 0;
		ppData.used = true;
		if (!ppData.pp) return 0;

		if (!amount) amount = 1;
		ppData.pp -= amount;
		if (ppData.pp < 0) {
			amount += ppData.pp;
			ppData.pp = 0;
		}
		return amount;
	}

	moveUsed(move: ActiveMove, targetLoc?: number) {
		this.lastMove = move;
		delete this.lastMoveDamage;
		if (this.battle.gen === 2) this.lastMoveEncore = move;
		this.lastMoveTargetLoc = targetLoc;
		this.moveThisTurn = move.id;
	}

	gotAttacked(move: string | Move, damage: number | false | undefined, source: Pokemon) {
		const damageNumber = typeof damage === 'number' ? damage : 0;
		if (damageNumber > 0 && !this.isAlly(source)) {
			if (source.species.id === 'infernapemega' || source.species.id === 'infernape') {
				const type = typeof move === 'string' ? this.battle.dex.moves.get(move).type : move.type;
				source.m.blazingFuryComboEntry = type === 'Fighting' ? source.m.ultraRivalryEntryToken : undefined;
			}
			const turns = source.m.lastDamagedSideTurn ||= {};
			turns[this.side.id] = this.battle.turn;
			if (this.side.allySide) turns[this.side.allySide.id] = this.battle.turn;
		}
		move = this.battle.dex.moves.get(move);
		if (damageNumber > 0 && ['sableye', 'sableyemega'].includes(this.species.id) && !this.isAlly(source)) {
			this.addVolatile('greedgospelmemory');
			const memory = this.volatiles.greedgospelmemory;
			if (memory) {
				const foes: Pokemon[] = memory.foes ||= [];
				if (!foes.includes(source)) foes.push(source);
			}
		}
		this.attackedBy.push({
			source,
			damage: damageNumber,
			contact: damageNumber > 0 && this.battle.checkMoveMakesContact(move, source, this),
			soundTurn: damageNumber > 0 && move.flags.sound ? this.battle.turn : undefined,
			move: move.id,
			thisTurn: true,
			slot: source.getSlot(),
			damageValue: damage,
		});
	}

	getLastAttackedBy() {
		if (this.attackedBy.length === 0) return undefined;
		return this.attackedBy[this.attackedBy.length - 1];
	}

	getLastDamagedBy(filterOutSameSide: boolean) {
		const damagedBy: Attacker[] = this.attackedBy.filter(
			attacker =>
				typeof attacker.damageValue === 'number' &&
				(filterOutSameSide === undefined || !this.isAlly(attacker.source)),
		);
		if (damagedBy.length === 0) return undefined;
		return damagedBy[damagedBy.length - 1];
	}

	/**
	 * This refers to multi-turn moves like SolarBeam and Outrage and
	 * Sky Drop, which remove all choice (no dynamax, switching, etc).
	 * Don't use it for "soft locks" like Choice Band.
	 */
	getLockedMove(): ID | null {
		const lockedMove = this.battle.priorityEvent('LockMove', this);
		return lockedMove === true ? null : lockedMove;
	}

	/**
	 * Moves that lock you when you select the Fight button, but don't prevent you from switching out.
	 * Those are Gen 1 trapping moves, Gen 1 and 2 Bide, and Gen 2-4 Encore. Gen 1 freeze and sleep also semi-lock you.
	 */
	getSemiLockedMove(restrictData?: boolean): ID | null {
		if (restrictData && this.maybeLocked) return null;
		const lockedMove = this.battle.priorityEvent('SemiLockMove', this);
		return lockedMove === true ? null : lockedMove;
	}

	signatureMoveTarget(move: Move) {
		if (move.id === 'snarl' && this.hasAbility('colourlessking')) return 'normal';
		if (formSignature(this, move.id)?.name === 'Tide Aria') return 'allAdjacentFoes';
		return signatureTarget(this.species.id, move.id) || move.target;
	}

	usesFallenStarTarget(move: Move) {
		return (
			this.battle.gameType === 'freeforall' &&
			!!move.flags.arrow &&
			this.hasAbilityOrPassive('fallenstar')
		);
	}

	getMoves(lockedMove?: ID | null, restrictData?: boolean): MoveRequestData[] {
		if (lockedMove) {
			lockedMove = toID(lockedMove);
			if (lockedMove === 'recharge') {
				return [
					{
						move: 'Recharge',
						id: 'recharge' as ID,
					},
				];
			}
			for (const moveSlot of this.moveSlots) {
				if (moveSlot.id !== lockedMove) continue;
				return [
					{
						move: formSignature(this, moveSlot.id)?.name || moveSlot.move,
						id: moveSlot.id,
						target:
							lockedMove === 'petaldance' && this.battle.field.isTerrain('flowergarden5') ?
								'allAdjacentFoes' :
								this.volatiles.lockedmove?.move === lockedMove ?
									'randomNormal' :
									undefined,
					},
				];
			}
			// does this happen?
			return [
				{
					move: this.battle.dex.moves.get(lockedMove).name,
					id: lockedMove,
				},
			];
		}
		const moves = [];
		let hasValidMove = false;
		for (const moveSlot of this.moveSlots) {
			let moveName = techniqueName(this, moveSlot.id) || formSignature(this, moveSlot.id)?.name || moveSlot.move;
			if (moveSlot.id === 'powerwhip' && this.species.id === 'victreebelmega') moveName = 'Snare Vine';
			if (moveSlot.id === 'firstimpression' && ['golisopodmega', 'golisopodaevianmega'].includes(this.species.id)) {
				moveName = 'F.M. Impression';
			}
			if (moveSlot.id === 'steelwing' && this.species.id === 'skarmorymega') moveName = 'Gilded Wing';
			if (moveSlot.id === 'wavecrash' && this.hasAbilityOrPassive('monarchofice'))
				moveName = 'Crown Crash';
			if (moveSlot.id === 'relicsong') {
				if (this.species.id === 'meloettaencore') moveName = 'Encore Aria';
				else if (this.species.id === 'meloettapirouette') moveName = 'Pirouette Dance';
			}
			if (moveSlot.id === 'hiddenpower') {
				moveName = `Hidden Power ${this.hpType}`;
				if (this.battle.gen < 6) moveName += ` ${this.hpPower}`;
			} else if (moveSlot.id === 'return' || moveSlot.id === 'frustration') {
				const basePowerCallback = this.battle.dex.moves.get(moveSlot.id).basePowerCallback as (
					pokemon: Pokemon,
				) => number;
				moveName += ` ${basePowerCallback(this)}`;
			}
			const move = this.battle.dex.moves.get(moveSlot.id);
			let target = this.usesFallenStarTarget(move) ?
				'adjacentFoe' :
				moveName === 'Purge Order' || moveName === 'Colourless End' ? 'normal' :
				moveName === 'Tide Aria' ? 'allAdjacentFoes' : signatureTarget(this.species.id, move.id) || moveSlot.target;
			if (moveSlot.id === 'decorate' && this.hasAbility('masterpatissier')) target = 'normalOrSelf';
			if (moveSlot.id === 'bide' && this.battle.crossfireActive) target = 'adjacentFoe';
			switch (moveSlot.id) {
			case 'expandingforce':
				if (this.battle.field.isAura('psychicterrain') ||
					(this.battle.field.isTerrain('psychicterrain') && this.canBenefitFromTerrain())) {
					target = 'allAdjacentFoes';
				}
				break;
			case 'petaldance':
			case 'petalblizzard':
				if (this.battle.field.isTerrain('flowergarden5')) target = 'allAdjacentFoes';
				break;
			case 'followme':
			case 'ragepowder':
				target = this.battle.gameType === 'freeforall' ? 'normal' : 'self';
				break;
			case 'curse':
				if (!this.usesGhostCurse()) {
					target = this.battle.dex.moves.get('curse').nonGhostTarget;
				}
				break;
			case 'pollenpuff':
				// Heal Block only prevents Pollen Puff from targeting an ally when the user has Heal Block
				if (this.volatiles['healblock']) {
					target = 'adjacentFoe';
				}
				break;
			case 'terastarstorm':
				if (this.species.name === 'Terapagos-Stellar') {
					target = 'allAdjacentFoes';
				}
				break;
			}
			if (
				this.battle.gameType !== 'freeforall' &&
				move.multihit &&
				target &&
				['allAdjacent', 'allAdjacentFoes'].includes(target)
			) {
				target = 'normal';
			}
			let disabled = moveSlot.disabled;
			if (this.volatiles['dynamax']) {
				// if each of a Pokemon's base moves are disabled by one of these effects, it will Struggle
				const canCauseStruggle = [
					'Encore',
					'Disable',
					'Taunt',
					'Assault Vest',
					'Belch',
					'Stuff Cheeks',
				];
				disabled =
					this.maxMoveDisabled(moveSlot.id) ||
					(disabled && canCauseStruggle.includes(moveSlot.disabledSource!));
			} else if (moveSlot.pp <= 0) {
				disabled = true;
			}

			if (disabled === 'hidden') {
				disabled = !restrictData;
			}
			if (!disabled) {
				hasValidMove = true;
			}

			const slot: MoveRequestData = {
				move: moveName,
				id: moveSlot.id,
				pp: moveSlot.pp,
				maxpp: moveSlot.maxpp,
				target,
				disabled,
			};
			for (const [key, form] of [
				['megaTarget', this.canMegaEvo], ['megaXTarget', this.canMegaEvoX], ['megaYTarget', this.canMegaEvoY],
			] as const) {
				const nextTarget = form && signatureTarget(toID(form), move.id);
				if (nextTarget && nextTarget !== target) slot[key] = nextTarget;
			}
			moves.push(slot);
		}
		if (this.species.id === 'gardevoirmegaz' && !this.transformed) this.showVeilSlashSlot(moves);
		return hasValidMove ? moves : [];
	}

	/** This should be passed the base move and not the corresponding max move so we can check how much PP is left. */
	maxMoveDisabled(baseMove: Move | string) {
		baseMove = this.battle.dex.moves.get(baseMove);
		if (!this.getMoveData(baseMove.id)?.pp) return true;
		return !!(
			baseMove.category === 'Status' &&
			(this.hasItem('assaultvest') || this.volatiles['taunt'])
		);
	}

	getDynamaxRequest(skipChecks?: boolean) {
		// {gigantamax?: string, maxMoves: {[k: string]: string} | null}[]
		if (!skipChecks) {
			// Directly loaded G-Max forms already have their signature moves on entry.
			// Offering another transformation makes clients target the base moves instead.
			if (this.volatiles['dynamax']) return;
			if (!this.side.canDynamaxNow() || !this.canDynamax || !this.canGigantamax) return;
			// Some pokemon species are unable to dynamax
			if (this.species.cannotDynamax || this.illusion?.species.cannotDynamax) return;
		}
		const result: DynamaxOptions = { maxMoves: [] };
		// Non-signature moves stay ordinary in this fork. Match their regular
		// request restrictions, including PP and hidden-information handling.
		const regularMoves = this.getMoves(null, this.isLastActive());
		let atLeastOne = false;
		const protectVolatiles = [
			'protect',
			'detect',
			'maxguard',
			'kingsshield',
			'spikyshield',
			'banefulbunker',
			'obstruct',
			'silktrap',
			'burningbulwark',
		];
		for (const [index, moveSlot] of this.moveSlots.entries()) {
			const move = this.battle.dex.moves.get(moveSlot.id);
			let protectMove = false;
			if (move.volatileStatus && protectVolatiles.includes(move.volatileStatus)) protectMove = true;
			if (this.species.id === 'aegislashgmax' && move.id === 'kingsshield') protectMove = false;
			let actualTarget = this.usesFallenStarTarget(move) ? 'adjacentFoe' : this.signatureMoveTarget(move);
			if (move.id === 'decorate' && this.hasAbility('masterpatissier'))
				actualTarget = 'normalOrSelf';
			switch (moveSlot.id) {
			case 'curse':
				if (!this.usesGhostCurse()) {
					actualTarget = this.battle.dex.moves.get('curse').nonGhostTarget!;
				}
				break;
			case 'pollenpuff':
				// Heal Block only prevents Pollen Puff from targeting an ally when the user has Heal Block
				if (this.volatiles['healblock']) {
					actualTarget = 'adjacentFoe';
				}
				break;
			case 'terastarstorm':
				if (this.species.name === 'Terapagos-Stellar') {
					actualTarget = 'allAdjacentFoes';
				}
				break;
			case 'expandingforce':
				if (this.battle.field.isTerrain('psychicterrain') && this.isGrounded()) {
					actualTarget = 'allAdjacentFoes';
				}
				break;
			case 'firespin':
				if (this.battle.field.isTerrain('hauntedterrain')) {
					actualTarget = 'allAdjacentFoes';
				}
				break;
			case 'meanlook':
				if (this.battle.field.isTerrain('hauntedterrain')) {
					actualTarget = 'allAdjacentFoes';
				}
				break;
			}
			if (
				this.battle.gameType !== 'freeforall' &&
				move.multihit &&
				['allAdjacent', 'allAdjacentFoes'].includes(actualTarget)
			) {
				actualTarget = 'normal';
			}
			const maxMove = this.battle.actions.getMaxMove(move, this);
			// Keep one entry per original slot, including typeless moves with no Max form.
			if (!maxMove || maxMove.name !== this.canGigantamax) {
				const disabled = protectMove || !regularMoves[index] || !!regularMoves[index].disabled;
				result.maxMoves.push({ move: move.id, target: actualTarget, disabled });
				atLeastOne = atLeastOne || !disabled;
				continue;
			}
			const disabled = this.maxMoveDisabled(move);
			result.maxMoves.push({
				move: maxMove.id,
				target: maxMove.target,
				...(disabled ? { disabled: true } : {}),
			});
			atLeastOne = atLeastOne || !disabled;
		}
		if (!atLeastOne) return;
		if (this.canGigantamax && this.canDynamax) result.gigantamax = this.canGigantamax;
		return result;
	}

	getMoveRequestData() {
		let lockedMove = this.getLockedMove();
		const hardLocked = !!lockedMove;
		if (lockedMove) {
			this.trapped = true;
		} else {
			lockedMove = this.maybeLocked ? null : this.getSemiLockedMove(true);
		}

		// Information should be restricted for the last active Pokémon
		const isLastActive = this.isLastActive();
		const canSwitchIn = this.battle.canSwitch(this.side) > 0;
		let moves = this.getMoves(lockedMove, isLastActive);

		// actions that don't hard lock out of switching, but can't bypass the Fight button
		// partially trapped causes maybeLocked, so it shouldn't be revealed
		if (
			this.battle.gen === 1 &&
			!lockedMove &&
			(['frz', 'slp'].includes(this.status) ||
				(this.volatiles['partiallytrapped'] && !this.maybeLocked))
		) {
			moves = [{ move: 'Fight', id: 'fight' as ID }];
			lockedMove = 'fight' as ID;
		} else if (!moves.length) {
			moves = [{ move: 'Struggle', id: 'struggle' as ID, target: 'randomNormal', disabled: false }];
			lockedMove = 'struggle' as ID;
		}

		const data: PokemonMoveRequestData = {
			moves,
		};

		if (!lockedMove && moves.some(slot => slot.id === 'mimic' && !slot.disabled)) {
			const options = voiceChoices(this);
			if (options) data.voiceOptions = options.map(rec => ({
				move: this.battle.dex.moves.get(rec.id).name, species: this.battle.dex.species.get(rec.species).name,
				target: this.battle.dex.moves.get(rec.id).target,
			}));
		}

		if (hardLocked || !isLastActive) {
			this.maybeDisabled = false;
			this.maybeLocked = false;
			this.maybeTrapped = false;
			if (hardLocked || canSwitchIn) {
				// Discovered by selecting a valid Pokémon as a switch target and cancelling.
				if (this.trapped) data.trapped = true;
			}
		} else {
			this.maybeLocked = this.maybeLocked || this.maybeDisabled;
			if (this.maybeDisabled) {
				data.maybeDisabled = this.maybeDisabled;
			}
			if (this.maybeLocked) {
				data.maybeLocked = this.maybeLocked;
			}
			if (canSwitchIn) {
				if (this.trapped === true) {
					data.trapped = true;
				} else if (this.maybeTrapped) {
					data.maybeTrapped = true;
				}
			}
		}

		if (!lockedMove) {
			for (const [choice, flag] of [
				['mega', 'canMegaEvo'], ['megax', 'canMegaEvoX'], ['megay', 'canMegaEvoY'],
			] as const) {
				const form = this[flag];
				if (!form) continue;
				data[flag] = true;
				(data.megaForms ||= {})[choice] = form;
				const { atk, spa } = this.battle.spreadModify(this.battle.dex.species.get(form).baseStats, this.set);
				(data.megaFormStats ||= {})[choice] = { atk, spa };
			}
			const pulseMoves = this.getPulseEvolutionMoves();
			if (pulseMoves) data.pulseMoves = pulseMoves;
			if (toID(this.canMegaEvoX) === 'gardevoirmegaz') data.megaXMoves = this.getPulseEvolutionMoves(this.canMegaEvoX);
			if (this.canUltraBurst) data.canUltraBurst = true;
			const canZMove = this.battle.actions.canZMove(this);
			if (canZMove) data.canZMove = canZMove;

			if (this.getDynamaxRequest()) data.canDynamax = true;
			if (data.canDynamax || this.volatiles['dynamax']) data.maxMoves = this.getDynamaxRequest(true);
			if (this.canTerastallize) data.canTerastallize = this.canTerastallize;
		}

		return data;
	}

	getSwitchRequestData(forAlly?: boolean): PokemonSwitchRequestData {
		const entry: PokemonSwitchRequestData = {
			ident: this.fullname,
			details: this.details,
			condition: this.getHealth().secret,
			active: this.position < this.side.active.length,
			stats: {
				atk: this.baseStoredStats['atk'],
				def: this.baseStoredStats['def'],
				spa: this.baseStoredStats['spa'],
				spd: this.baseStoredStats['spd'],
				spe: this.baseStoredStats['spe'],
			},
			moves: this[forAlly ? 'baseMoves' : 'moves'].map(move => {
				if (move === 'hiddenpower') {
					return `${move}${toID(this.hpType)}${this.battle.gen < 6 ? '' : this.hpPower}` as ID;
				}
				if (move === 'frustration' || move === 'return') {
					const basePowerCallback = this.battle.dex.moves.get(move).basePowerCallback as (
						pokemon: Pokemon,
					) => number;
					return `${move}${basePowerCallback(this)}` as ID;
				}
				return move as ID;
			}),
			baseAbility: this.baseAbility,
			passives: this.getPassives(),
			rageFistBonus: this.m.rageFistBonus || 0,
			item: this.item,
			pokeball: this.pokeball,
		};
		if (!forAlly && !this.isActive && this.hp > 0) {
			const bank = this.m.bankedSignaturePressure || this.m.bankedIronPressure ||
				this.m.bankedCaldera || this.m.razorcurrentBanked || this.m.heavenlychorusBanked;
			const pressure = this.m.bankedPlasma || this.m.delphoxHexPressure || (bank ? (bank.endsWith('ready') ? 2 : 1) : 0);
			if (pressure === 1 || pressure === 2) entry.bankedPressure = pressure;
			if (this.ability === 'hellfireeclipse' && !this.m.greatFireUsed && this.m.obsession) {
				entry.bankedPressure = this.m.obsession;
				entry.bankedPressureMax = 3;
			}
			if (this.ability === 'holycow' && this.m.holyCharge) entry.bankedPressure = this.m.holyCharge;
			if (this.ability === 'froststalker' && this.m.frenzy) entry.bankedPressure = this.m.frenzy;
			if (['ironvise', 'perfectconstruction'].includes(this.ability) && this.m.construction) {
				entry.bankedPressure = this.m.construction;
			}
			if (this.ability === 'radiantmalice' && (this.m.intentFoe?.hp || this.m.intentHits === 2)) {
				entry.bankedPressure = this.m.intentHits;
			}
			const spirits = ['spiritknight', 'argentdevotion'].includes(this.ability) ? this.m.spiritTypes?.length :
				['frozenpromise', 'auroradomain', 'mourningsnow'].includes(this.ability) ? this.m.glaciation : 0;
			if (spirits) {
				entry.bankedPressure = spirits;
				entry.bankedPressureMax = 3;
			}
		}
		if (!forAlly && ['sableye', 'sableyemega'].includes(this.species.id)) {
			const attackers: Pokemon[] = this.volatiles.greedgospelmemory?.foes || [];
			entry.greedGospelTargets = attackers.filter(foe => foe.isActive && foe.hp && !this.isAlly(foe))
				.map(foe => foe.getSlot());
		}
		if (!forAlly && this.isActive && this.illusion && !this.fainted) {
			entry.disguise = {
				name: this.illusion.name,
				species: this.illusion.species.name,
				mode: this.m.perfectIllusion ? 'perfectillusion' : 'illusion',
			};
		}
		if (this.battle.gen > 6) entry.ability = this.ability;
		if (!forAlly && this.species.id === 'seviper' && this.canMegaEvo === 'Seviper-Mega') {
			entry.megaStats = this.battle.spreadModify(
				this.battle.dex.species.get(this.canMegaEvo).baseStats,
				this.set,
			);
		}
		if (this.battle.gen >= 9) {
			entry.commanding = !!this.volatiles['commanding'] && !this.fainted;
			entry.reviving = this.isActive && !!this.side.slotConditions[this.position]['revivalblessing'];
		}
		if (this.battle.gen === 9 && this.battle.dex.currentMod !== 'champions') {
			entry.teraType = this.teraType;
			entry.terastallized = this.terastallized || '';
		}
		return entry;
	}

	isLastActive() {
		if (!this.isActive) return false;
		const allyActive = this.side.active;
		for (let i = this.position + 1; i < allyActive.length; i++) {
			if (allyActive[i] && !allyActive[i].fainted) return false;
		}
		return true;
	}

	positiveBoosts() {
		let boosts = 0;
		let boost: BoostID;
		for (boost in this.boosts) {
			if (this.boosts[boost] > 0) boosts += this.boosts[boost];
		}
		return boosts;
	}

	getCappedBoost(boosts: SparseBoostsTable) {
		const cappedBoost: SparseBoostsTable = {};
		let boostName: BoostID;
		for (boostName in boosts) {
			const boost = boosts[boostName];
			if (!boost) continue;
			cappedBoost[boostName] =
				this.battle.clampIntRange(this.boosts[boostName] + boost, -6, 6) - this.boosts[boostName];
		}
		return cappedBoost;
	}

	// A drop spends temporary stages first. An absolute reset or copied stage replaces their owner.
	updatePressureCredits(stat: BoostID, delta?: number) {
		if (stat !== 'atk' && stat !== 'spa' && stat !== 'spe') return;
		const credits = this.m.delphoxHexPressureCredits;
		const credit = credits?.[stat];
		if (!credit) return;
		if (delta === undefined) delete credits[stat];
		else if (credit > 0 && delta < 0) credits[stat] = Math.max(0, credit + delta);
		else if (credit < 0 && delta > 0) credits[stat] = Math.min(0, credit + delta);
	}

	boostBy(boosts: SparseBoostsTable, ultraStage = false) {
		boosts = this.getCappedBoost(boosts);
		let delta = 0;
		let boostName: BoostID;
		for (boostName in boosts) {
			delta = boosts[boostName]!;
			this.updatePressureCredits(boostName, delta);
			const core = this.volatiles.plasmacore;
			if (core && (boostName === 'atk' || boostName === 'spa' || boostName === 'spe')) {
				const key = `${boostName}Credit`,
					credit = core[key] || 0;
				if (credit > 0 && delta < 0) core[key] = Math.max(0, credit + delta);
				if (credit < 0 && delta > 0) core[key] = Math.min(0, credit + delta);
			}
			if (ultraStage && delta > 0) {
				const credit = this.m.ultraStages ||= {};
				credit[boostName] = (credit[boostName] || 0) + Math.min(delta, Math.max(0, this.boosts[boostName] + delta));
			} else if (delta < 0 && this.m.ultraStages?.[boostName]) {
				this.m.ultraStages[boostName] = Math.max(0, this.m.ultraStages[boostName] + delta);
			}
			this.boosts[boostName] += delta;
		}
		return delta;
	}

	damageStage(stat: StatIDExceptHP, opponent: Pokemon) {
		const stage = this.boosts[stat];
		const credit = this.m.ultraStages?.[stat];
		if (stage > 0 && credit && !this.isAlly(opponent) && opponent.hasAbilityOrPassive('misalignedstars')) {
			return Math.max(0, stage - credit);
		}
		return stage;
	}

	clearBoosts() {
		delete this.m.ultraStages;
		if (this.volatiles.plasmacore) {
			for (const stat of ['atk', 'spa', 'spe']) this.volatiles.plasmacore[`${stat}Credit`] = 0;
		}
		this.removeVolatile('artilleryreload');
		this.removeVolatile('artilleryfired');
		let boostName: BoostID;
		for (boostName in this.boosts) {
			this.updatePressureCredits(boostName);
			this.boosts[boostName] = 0;
		}
	}

	setBoost(boosts: SparseBoostsTable) {
		if (boosts.def !== undefined || boosts.spd !== undefined) {
			this.removeVolatile('artilleryreload');
			this.removeVolatile('artilleryfired');
		}
		let boostName: BoostID;
		for (boostName in boosts) {
			if (this.volatiles.plasmacore && (boostName === 'atk' || boostName === 'spa' || boostName === 'spe')) {
				this.volatiles.plasmacore[`${boostName}Credit`] = 0;
			}
			if (this.m.ultraStages) delete this.m.ultraStages[boostName];
			this.updatePressureCredits(boostName);
			this.boosts[boostName] = boosts[boostName]!;
		}
	}

	getPulseFixedMoveSlots(speciesid: string): MoveSlot[] | undefined {
		if (speciesid === 'gardevoirmegaz') {
			const slots = this.baseMoveSlots.slice();
			const learned = slots.findIndex(slot => slot.id === 'slash');
			const fourth = slots[3];
			const move = this.battle.dex.moves.get('slash');
			const maxpp = this.battle.calculatePP(move, 3);
			const slash: MoveSlot = learned >= 0 ? slots[learned] : this.m.argentSlashSlot ||
				{ move: move.name, id: move.id, pp: maxpp, maxpp, target: move.target, disabled: false, used: false };
			if (learned >= 0 && learned < 3) {
				if (fourth) slots[learned] = fourth;
				else slots.splice(learned, 1);
			}
			slots.splice(Math.min(slots.length, 3), 1, slash);
			return slots;
		}
		const moves = PULSE_FIXED_MOVES[speciesid];
		if (!moves) return;
		const saved: MoveSlot[] | undefined = this.m.pulseFixedMoveSlots?.[speciesid];
		return saved ?
			saved.map(slot => ({ ...slot })) :
			moves.map((id, index) => {
				const move = this.battle.dex.moves.get(id);
				const current =
						this.baseMoveSlots.find(slot => slot.id === move.id) || this.baseMoveSlots[index];
				const maxpp = this.battle.calculatePP(move, 3);
				return {
					move: move.name,
					id: move.id,
					maxpp,
					pp: Math.max(0, maxpp - (current ? current.maxpp - current.pp : 0)),
					target: move.target,
					disabled: false,
					disabledSource: '',
					used: false,
				};
			});
	}

	/** Project choices without evolving or spending PP; run the usual move-disable checks. */
	getPulseEvolutionMoves(form = this.canMegaEvo) {
		if (!form || this.getLockedMove() || this.getSemiLockedMove()) return;
		const slots = this.getPulseFixedMoveSlots(toID(form));
		if (!slots) return;
		const originalSlots = this.moveSlots;
		const maybeDisabled = this.maybeDisabled;
		const maybeLocked = this.maybeLocked;
		try {
			this.moveSlots = slots.map(slot => ({ ...slot }));
			for (const slot of this.moveSlots) {
				slot.disabled = false;
				slot.disabledSource = '';
			}
			this.battle.runEvent('DisableMove', this);
			for (const slot of this.moveSlots) {
				this.battle.singleEvent('DisableMove', this.battle.dex.getActiveMove(slot.id), null, this);
			}
			const moves = this.getMoves();
			if (toID(form) === 'gardevoirmegaz' && this.species.id !== 'gardevoirmegaz') {
				this.showVeilSlashSlot(moves);
			}
			return moves.length ?
				moves :
				[{ move: 'Struggle', id: 'struggle' as ID, target: 'randomNormal', disabled: false }];
		} finally {
			this.moveSlots = originalSlots;
			this.maybeDisabled = maybeDisabled;
			this.maybeLocked = maybeLocked;
		}
	}

	/** Keep gaps on a short set in the request only so random-move effects never select empty slots. */
	private showVeilSlashSlot(moves: MoveRequestData[]) {
		const index = moves.findIndex(slot => slot.id === 'slash');
		if (index < 0) return;
		moves[index].move = 'Veil Slash';
		for (let i = index; i < 3; i++) {
			moves.splice(index, 0, { id: '' as ID, move: '—', pp: 0, maxpp: 0, disabled: true });
		}
	}

	/** Install once per form, keeping spent PP on re-entry. */
	applyPulseFixedMoves() {
		const slots = this.getPulseFixedMoveSlots(this.species.id);
		if (!slots) return;
		if (this.species.id === 'gardevoirmegaz') {
			if (this.m.preArgentSlots) return;
			this.m.preArgentSlots = this.baseMoveSlots.slice();
			this.m.preArgentPPUps = this.ppUps.slice();
			this.m.argentSlashSlot = slots.find(slot => slot.id === 'slash');
		}
		if (this.species.id !== 'gardevoirmegaz') {
			this.m.pulseFixedMoveSlots ||= {};
			this.m.pulseFixedMoveSlots[this.species.id] = slots;
		}
		this.baseMoveSlots.splice(0, this.baseMoveSlots.length, ...slots);
		this.moveSlots = slots.slice();
		const previousSlots: MoveSlot[] = this.m.preArgentSlots || [];
		this.ppUps = slots.map(slot => this.m.preArgentPPUps?.[previousSlots.indexOf(slot)] ?? 3);
		this.set.moves = slots.map(slot => slot.move);
	}

	/** These are species forms, independent of the holder's current ability. */
	isPulseOrRift() {
		return this.species.forme.split('-').some(part => part === 'Pulse' || part === 'Rift');
	}

	/** Check before any HP normalization (including ending Dynamax). */
	checkPulseEvolution(species: Species, source: Effect | null = this.battle.effect) {
		if (species.id !== 'cameruptpulse' || this.species.id === 'cameruptpulse' || !this.maxhp)
			return true;
		if (this.hp === this.maxhp) return true;
		if (this.hp && !this.faintQueued) {
			this.battle.add('-message', 'Camerupt must be at full HP to undergo Pulse Evolution!');
			this.faint(this, source);
		}
		return false;
	}

	copyVolatileFrom(pokemon: Pokemon, switchCause?: string | boolean) {
		this.clearVolatile();
		if (switchCause !== 'shedtail') {
			this.boosts = pokemon.boosts;
			if (pokemon.m.ultraStages) this.m.ultraStages = { ...pokemon.m.ultraStages };
		}
		for (const i in pokemon.volatiles) {
			if (switchCause === 'shedtail' && i !== 'substitute') continue;
			if (this.battle.dex.conditions.getByID(i as ID).noCopy) continue;
			// shallow clones
			this.volatiles[i] = this.battle.initEffectState({ ...pokemon.volatiles[i], target: this });
			if (this.volatiles[i].linkedPokemon) {
				delete pokemon.volatiles[i].linkedPokemon;
				delete pokemon.volatiles[i].linkedStatus;
				for (const linkedPoke of this.volatiles[i].linkedPokemon) {
					const linkedPokeLinks =
						linkedPoke.volatiles[this.volatiles[i].linkedStatus].linkedPokemon;
					linkedPokeLinks[linkedPokeLinks.indexOf(pokemon)] = this;
				}
			}
		}
		// Transfers happen before the switch message. Remove now; the caller logs after switching.
		const brokeSubstitute = !!this.volatiles['substitute'] && this.isPulseOrRift();
		if (brokeSubstitute) delete this.volatiles['substitute'];
		pokemon.clearVolatile();
		for (const i in this.volatiles) {
			const volatile = this.getVolatile(i) as Condition;
			this.battle.singleEvent('Copy', volatile, this.volatiles[i], this);
		}
		return brokeSubstitute;
	}

	transformInto(pokemon: Pokemon, effect?: Effect) {
		const species = pokemon.species;
		if (
			pokemon.fainted ||
			this.illusion ||
			pokemon.illusion ||
			(pokemon.volatiles['substitute'] && this.battle.gen >= 5) ||
			(pokemon.transformed && this.battle.gen >= 2) ||
			(this.transformed && this.battle.gen >= 5) ||
			species.name === 'Eternatus-Eternamax' ||
			(['Ogerpon', 'Terapagos'].includes(species.baseSpecies) &&
				(this.terastallized || pokemon.terastallized)) ||
				this.terastallized === 'Stellar'
		) {
			return false;
		}

		if (
			this.battle.dex.currentMod === 'gen1stadium' &&
			(species.name === 'Ditto' ||
				(this.species.name === 'Ditto' && pokemon.moves.includes('transform')))
		) {
			return false;
		}

		const previousPassives = this.getPassives();
		if (!this.setSpecies(species, effect, true)) return false;

		this.transformed = true;
		this.weighthg = pokemon.weighthg;

		const types = pokemon.getTypes(true, true);
		this.setType(pokemon.volatiles['roost'] ? pokemon.volatiles['roost'].typeWas : types, true);
		this.addedType = pokemon.addedType;
		this.knownType = this.isAlly(pokemon) && pokemon.knownType;
		this.apparentType = pokemon.apparentType;

		let statName: StatIDExceptHP;
		for (statName in this.storedStats) {
			this.storedStats[statName] = pokemon.storedStats[statName];
			if (this.modifiedStats) this.modifiedStats[statName] = pokemon.modifiedStats![statName]; // Gen 1: Copy modified stats.
		}
		this.moveSlots = [];
		this.hpType = this.battle.gen >= 5 ? this.hpType : pokemon.hpType;
		this.hpPower = this.battle.gen >= 5 ? this.hpPower : pokemon.hpPower;
		this.timesAttacked = pokemon.timesAttacked;
		this.m.rageFistBonus = pokemon.m.rageFistBonus || 0;
		for (const [i, moveSlot] of pokemon.moveSlots.entries()) {
			let moveName = moveSlot.move;
			if (moveSlot.id === 'hiddenpower') {
				moveName = 'Hidden Power ' + this.hpType;
			}
			const move = this.battle.dex.moves.get(moveSlot.id);
			const pp = Math.min(5, move.pp);
			this.moveSlots.push({
				move: moveName,
				id: moveSlot.id,
				pp,
				maxpp: this.battle.gen >= 5 ? pp : this.battle.calculatePP(move, this.ppUps[i] || 0),
				target: moveSlot.target,
				disabled: false,
				used: false,
				virtual: true,
			});
		}
		let boostName: BoostID;
		delete this.m.ultraStages;
		for (boostName in pokemon.boosts) {
			this.updatePressureCredits(boostName);
			this.boosts[boostName] = pokemon.boosts[boostName];
		}
		if (this.battle.gen >= 6) {
			// we need to remove all of the overlapping crit volatiles before adding any of them
			const volatilesToCopy = ['dragoncheer', 'focusenergy', 'gmaxchistrike', 'laserfocus'];
			for (const volatile of volatilesToCopy) this.removeVolatile(volatile);
			for (const volatile of volatilesToCopy) {
				if (pokemon.volatiles[volatile]) {
					this.addVolatile(volatile);
					if (volatile === 'gmaxchistrike')
						this.volatiles[volatile].layers = pokemon.volatiles[volatile].layers;
					if (volatile === 'dragoncheer')
						this.volatiles[volatile].hasDragonType = pokemon.volatiles[volatile].hasDragonType;
				}
			}
		}
		if (effect) {
			this.battle.add('-transform', this, pokemon, '[from] ' + effect.fullname);
		} else {
			this.battle.add('-transform', this, pokemon);
		}
		if (this.terastallized) {
			this.knownType = true;
			this.apparentType = this.terastallized;
		}
		if (this.battle.gen > 2) this.setAbility(pokemon.ability, this, null, true, true);

		// Change formes based on held items (for Transform)
		// Only ever relevant in Generation 4 since Generation 3 didn't have item-based forme changes
		if (this.battle.gen === 4) {
			if (this.species.num === 487) {
				// Giratina formes
				if (this.species.name === 'Giratina' && this.item === 'griseousorb') {
					this.formeChange('Giratina-Origin');
				} else if (this.species.name === 'Giratina-Origin' && this.item !== 'griseousorb') {
					this.formeChange('Giratina');
				}
			}
			if (this.species.num === 493) {
				// Arceus formes
				const item = this.getItem();
				const targetForme = item?.onPlate ? 'Arceus-' + item.onPlate : 'Arceus';
				if (this.species.name !== targetForme) {
					this.formeChange(targetForme);
				}
			}
		}

		// Pokemon transformed into Ogerpon cannot Terastallize
		// restoring their ability to tera after they untransform is handled ELSEWHERE
		if (['Ogerpon', 'Terapagos'].includes(this.species.baseSpecies) && this.canTerastallize)
			this.canTerastallize = false;
		startGainedPassives(this, previousPassives);
		this.showTransferredPassives();
		return true;
	}

	/**
	 * Changes this Pokemon's species to the given speciesId (or species).
	 * This function only handles changes to stats and type.
	 * Use formeChange to handle changes to ability and sending client messages.
	 */
	setSpecies(rawSpecies: Species, source: Effect | null = this.battle.effect, isTransform = false) {
		const species = this.battle.runEvent('ModifySpecies', this, null, source, rawSpecies);
		if (!species || DisabledSpecies.has(species.id)) return null;
		if (!isTransform && !this.checkPulseEvolution(species, source)) return null;
		this.species = species;
		if (!isTransform) this.syncDrakeFang();
		if (this.isPulseOrRift() && this.volatiles['substitute']) this.removeVolatile('substitute');
		if (!isTransform && this.m.preArgentSlots && species.id !== 'gardevoirmegaz') {
			const slots: MoveSlot[] = this.m.preArgentSlots;
			this.baseMoveSlots.splice(0, this.baseMoveSlots.length, ...slots);
			this.moveSlots = slots.slice();
			this.set.moves = slots.map(slot => slot.move);
			this.ppUps = this.m.preArgentPPUps;
			delete this.m.preArgentPPUps;
			delete this.m.preArgentSlots;
		}
		if (!isTransform) this.applyPulseFixedMoves();

		this.setType(species.types, true);
		this.apparentType = rawSpecies.types.join('/');
		this.addedType = species.addedType || '';
		this.knownType = true;
		this.weighthg = species.weighthg;

		const stats = this.battle.spreadModify(this.species.baseStats, this.set);
		if (this.species.maxHP) stats.hp = this.species.maxHP;

		if (!this.maxhp) {
			this.baseMaxhp = stats.hp;
			this.maxhp = stats.hp;
			this.hp = stats.hp;
		}

		if (!isTransform) this.baseStoredStats = stats;
		let statName: StatIDExceptHP;
		for (statName in this.storedStats) {
			this.storedStats[statName] = stats[statName];
			if (this.modifiedStats) this.modifiedStats[statName] = stats[statName]; // Gen 1: Reset modified stats.
		}
		if (this.battle.gen <= 1) {
			// Gen 1: Re-Apply burn and para drops.
			if (this.status === 'par') this.modifyStat!('spe', 0.25);
			if (this.status === 'brn') this.modifyStat!('atk', 0.5);
		}
		this.speed = this.storedStats.spe;
		return species;
	}

	/**
	 * Changes this Pokemon's forme to match the given speciesId (or species).
	 * This function handles all changes to stats, ability, type, species, etc.
	 * as well as sending all relevant messages sent to the client.
	 */
	formeChange(
		speciesId: string | Species,
		source: Effect | null = this.battle.effect,
		isPermanent?: boolean,
		abilitySlot = '0',
		message?: string,
		visualSpecies?: string,
	) {
		const rawSpecies = this.battle.dex.species.get(speciesId);
		const previousPassives = this.getPassives();
		const fireBoost =
			isPermanent &&
			rawSpecies.isMega &&
			this.volatiles['flashfire'] &&
			this.hasAbilityOrPassive(['flashfire', 'livinglegend', 'kindledfury']);
		if (
			this.m.regionalFormSuppressed &&
			source?.effectType === 'Ability' &&
			ABILITY_REGIONAL_FORMS[source.id]?.[1] === rawSpecies.id
		)
			return false;
		const species = this.setSpecies(rawSpecies, source);
		if (!species) return false;
		if (fireBoost) this.volatiles['flashfire'].retainedByMega = true;

		if (this.battle.gen <= 2) return true;

		// The species the opponent sees
		const apparentSpecies = this.illusion ? this.illusion.species.name : species.baseSpecies;
		if (isPermanent) {
			this.baseSpecies = rawSpecies;
			this.details = this.getUpdatedDetails();
			let details = (this.illusion || this).details;
			if (this.terastallized) details += `, tera:${this.terastallized}`;
			this.battle.add('detailschange', this, details);
			this.updateMaxHp();
			if (!source) {
				// Tera forme
				// Ogerpon/Terapagos text goes here
				this.formeRegression = true;
			} else if (source.effectType === 'Item') {
				this.canTerastallize = null; // National Dex behavior
				if (source.zMove) {
					this.battle.add('-burst', this, apparentSpecies, species.requiredItem);
					this.moveThisTurnResult = true; // Ultra Burst counts as an action for Truant
				} else if (source.isPrimalOrb) {
					if (this.illusion) {
						this.ability = '';
						this.battle.add('-primal', this.illusion, species.requiredItem);
					} else {
						this.battle.add('-primal', this, species.requiredItem);
					}
				} else {
					this.battle.add('-mega', this, apparentSpecies, species.requiredItem);
					this.moveThisTurnResult = true; // Mega Evolution counts as an action for Truant
				}
				this.formeRegression = true;
			} else if (source.effectType === 'Status') {
				// Shaymin-Sky -> Shaymin
				this.battle.add('-formechange', this, species.name, message);
			}
		} else {
			const clientSpecies = visualSpecies || species.name;
			if (source?.effectType === 'Ability') {
				this.battle.add(
					'-formechange',
					this,
					clientSpecies,
					message,
					`[from] ability: ${source.name}`,
				);
			} else {
				this.battle.add(
					'-formechange',
					this,
					this.illusion ? this.illusion.species.name : clientSpecies,
					message,
				);
			}
		}
		// Acquired Electric Surge establishes the field before the new Lightning Rod entry callback.
		if (!previousPassives.includes('electricsurge') && this.getPassives().includes('electricsurge')) {
			startGainedPassives(this, previousPassives, ['electricsurge']);
		}
		if (
			isPermanent &&
			(!source ||
				![
					'disguise',
					'speciespassivedisguise',
					'iceface',
					'zerotohero',
					'speciespassivezerotohero',
				].includes(source.id))
		) {
			if (this.illusion && source) {
				// Tera forme by Ogerpon or Terapagos breaks the Illusion
				this.ability = ''; // Don't allow Illusion to wear off
			}
			const ability = species.abilities[abilitySlot] || species.abilities['0'];
			// Ogerpon's forme change doesn't override permanent abilities
			if (source || !this.getAbility().flags['cantsuppress'])
				this.setAbility(ability, null, null, true);
			// However, its ability does reset upon switching out
			this.baseAbility = this.battle.dex.abilities.get(ability).id;
		}
		if (this.terastallized) {
			this.knownType = true;
			this.apparentType = this.terastallized;
		}
		startGainedPassives(
			this,
			[...previousPassives, 'electricsurge'],
			undefined,
			!!isPermanent && (species.isMega || species.forme.includes('Gmax')),
		);
		this.showTransferredPassives();
		return true;
	}

	syncDrakeFang() {
		if (this.transformed) return;
		const mega = this.species.id === 'sevipermega';
		for (const slots of [this.moveSlots, this.baseMoveSlots])
			for (const slot of slots || []) {
				if ((mega && slot.id === 'poisonfang') || (!mega && slot.id === 'drakefang')) {
					const move = this.battle.dex.moves.get(mega ? 'drakefang' : 'poisonfang');
					slot.id = move.id;
					slot.move = move.name;
				}
			}
	}

	updateMaxHp(preserveRatio = false) {
		const newBaseMaxHp =
			this.species.maxHP || this.battle.statModify(this.species.baseStats, this.set, 'hp');
		if (newBaseMaxHp === this.baseMaxhp) return;
		this.baseMaxhp = newBaseMaxHp;
		const newMaxHP = this.volatiles['dynamax'] ? 2 * this.baseMaxhp : this.baseMaxhp;
		// Temporary regional reversion preserves health proportion, not missing HP:
		// clamping a damage deficit to 1 would otherwise heal on restoration.
		this.hp =
			this.hp <= 0 ?
				0 :
				Math.max(
					1,
					preserveRatio ?
						Math.floor((this.hp * newMaxHP) / this.maxhp) :
						newMaxHP - (this.maxhp - this.hp),
				);
		this.maxhp = newMaxHP;
		if (this.hp) this.battle.add('-heal', this, this.getHealth, '[silent]');
	}

	clearVolatile(includeSwitchFlags = true) {
		// A Black Star earned while benched counts toward the upcoming entry.
		delete this.m.blackStars;
		delete this.m.delphoxHexPressureCredits;
		delete this.m.ultraStages;
		this.illusion = null;
		delete this.m.perfectIllusion;
		delete this.tracedPassives;
		delete this.swappedPassives;
		this.passiveStates = {};
		this.boosts = {
			atk: 0,
			def: 0,
			spa: 0,
			spd: 0,
			spe: 0,
			accuracy: 0,
			evasion: 0,
		};

		this.moveSlots = this.baseMoveSlots.slice();

		this.transformed = false;
		this.zProteanForme = undefined;
		this.zProteanVisualSpecies = undefined;
		this.ability = this.baseAbility;
		this.hpType = this.baseHpType;
		this.hpPower = this.baseHpPower;
		if (this.canTerastallize === false) this.canTerastallize = this.teraType;
		for (const i in this.volatiles) {
			if (this.volatiles[i].linkedStatus) {
				this.removeLinkedVolatiles(this.volatiles[i].linkedStatus, this.volatiles[i].linkedPokemon);
			}
		}
		if (this.species.name === 'Eternatus-Eternamax' && this.volatiles['dynamax']) {
			this.volatiles = { dynamax: this.volatiles['dynamax'] };
		} else {
			this.volatiles = {};
		}
		if (includeSwitchFlags) {
			this.switchFlag = false;
			this.forceSwitchFlag = false;
		}

		this.lastMove = null;
		if (this.battle.gen === 2) this.lastMoveEncore = null;
		this.lastMoveUsed = null;
		this.moveThisTurn = '';
		this.moveLastTurnResult = undefined;
		this.moveThisTurnResult = undefined;

		this.lastDamage = 0;
		this.attackedBy = [];
		this.hurtThisTurn = null;
		this.newlySwitched = true;
		this.beingCalledBack = false;

		this.volatileStaleness = undefined;

		delete this.abilityState.started;
		delete this.itemState.started;

		this.setSpecies(this.baseSpecies);
		if (this.m.regionalFormSuppressed) {
			delete this.m.regionalFormSuppressed;
			this.updateMaxHp(true);
		}
		if (this.baseSpecies.id === 'delibird') this.details = this.getUpdatedDetails();
	}

	hasType(type: string | string[]) {
		const thisTypes = this.getTypes();
		if (typeof type === 'string') {
			return thisTypes.includes(type);
		}

		for (const typeName of type) {
			if (thisTypes.includes(typeName)) return true;
		}
		return false;
	}

	/**
	 * This function only puts the pokemon in the faint queue;
	 * actually setting of this.fainted comes later when the
	 * faint queue is resolved.
	 *
	 * Returns the amount of damage actually dealt
	 */
	faint(source: Pokemon | null = null, effect: Effect | null = null) {
		if (this.fainted || this.faintQueued) return 0;
		if (tryRotomEject(this)) return 0;
		// Final Gambit requests its self-KO both in damageCallback and after the hit.
		// Suppress only that duplicate request, not later damage in the same attack.
		const activeMove = this.battle.activeMove;
		if (
			source === this &&
			effect?.id === activeMove?.id &&
			(activeMove as any)?.mewtwoRefusedSelfKO === this
		)
			return 0;
		// All faint causes enter here, including residual damage and self-KO effects.
		// Transform copies neither this Pokemon's identity nor its one-use allowance.
		if (
			!this.transformed &&
			!this.m.mewtwoDefeatUsed &&
			['mewtwomegax', 'mewtwomegay'].includes(this.species.id)
		) {
			this.m.mewtwoDefeatUsed = true;
			if (this.battle.activePokemon === this && activeMove?.selfdestruct) {
				(activeMove as any).mewtwoRefusedSelfKO = this;
			}
			const original =
				this.m.mewtwoOriginalAbility || this.battle.dex.abilities.get(this.set.ability).id;
			const base = this.battle.dex.species.get('Mewtwo');
			const slot =
				Object.keys(base.abilities).find(
					key =>
						this.battle.dex.abilities.get(base.abilities[key as keyof Species['abilities']])
							.id === original,
				) || '0';
			this.hp = Math.max(1, this.hp);
			this.formeChange(base, null, true, slot);
			this.hp = Math.max(1, Math.floor(this.maxhp / 2));
			this.canMegaEvo = this.canMegaEvoX = this.canMegaEvoY = null;
			this.battle.add('-message', 'The ultimate life-form refuses to fall!');
			refillMewtwoShield(this.battle, this);
			this.battle.add('-heal', this, this.getHealth, '[from] passive: Absolute Pressure');
			return 0;
		}
		const d = this.hp;
		this.hp = 0;
		this.switchFlag = false;
		this.faintQueued = true;
		this.battle.faintQueue.push({
			target: this,
			source,
			effect,
		});
		return d;
	}

	damage(d: number, source: Pokemon | null = null, effect: Effect | null = null) {
		if (this.m.ejectWaiting) return 0;
		if (!this.hp || isNaN(d) || d <= 0) return 0;
		if (d < 1 && d > 0) d = 1;
		d = this.battle.trunc(d);
		// Species phase checkpoint also covers direct costs/Struggle; no other ability modifiers run here.
		if (this.species.id === 'chitwo' && !this.transformed && !this.m.chiTwoAwakened) {
			const half = Math.floor(this.maxhp / 2);
			if (this.hp >= half && this.hp - d < half) {
				this.m.chiTwoAwakened = true;
				d = this.hp - half;
				this.battle.add('-message', 'The King of Water brought out the BIG GUNS!!!!!!! UH OH!!!!');
				this.battle.boost({ atk: 1 }, this, this);
				this.addVolatile('activenoguard');
			}
		}
		if (d >= this.hp) {
			const previousHP = this.hp;
			if (tryRotomEject(this)) return Math.max(0, previousHP - this.hp);
		}
		this.hp -= d;
		if (this.hp <= 0) {
			d += this.hp;
			this.faint(source, effect);
		}
		return d;
	}

	tryTrap(isHidden = false) {
		if (!this.runStatusImmunity('trapped')) return false;
		if (this.trapped && isHidden) return true;
		this.trapped = isHidden ? 'hidden' : true;
		return true;
	}

	hasMove(moveid: string) {
		moveid = toID(moveid);
		if (moveid.substr(0, 11) === 'hiddenpower') moveid = 'hiddenpower';
		for (const moveSlot of this.moveSlots) {
			if (moveid === moveSlot.id) {
				return moveid;
			}
		}
		return false;
	}

	disableMove(moveid: string, isHidden?: boolean, sourceEffect?: Effect) {
		if (!sourceEffect && this.battle.event) {
			sourceEffect = this.battle.effect;
		}
		moveid = toID(moveid);

		for (const moveSlot of this.moveSlots) {
			if (moveSlot.id === moveid && moveSlot.disabled !== true) {
				moveSlot.disabled = isHidden ? 'hidden' : true;
				moveSlot.disabledSource = sourceEffect?.name || moveSlot.move;
			}
		}
	}

	/** Returns the amount of damage actually healed */
	heal(d: number, source: Pokemon | null = null, effect: Effect | null = null) {
		if (!this.hp) return false;
		d = this.battle.trunc(d);
		if (isNaN(d)) return false;
		if (d <= 0) return false;
		if (this.hp >= this.maxhp) return false;
		this.hp += d;
		if (this.hp > this.maxhp) {
			d -= this.hp - this.maxhp;
			this.hp = this.maxhp;
		}
		return d;
	}

	/** Sets HP, returns delta */
	sethp(d: number) {
		if (!this.hp) return 0;
		d = this.battle.trunc(d);
		if (isNaN(d)) return;
		if (d < 1) d = 1;
		d -= this.hp;
		this.hp += d;
		if (this.hp > this.maxhp) {
			d -= this.hp - this.maxhp;
			this.hp = this.maxhp;
		}
		return d;
	}

	trySetStatus(
		status: string | Condition,
		source: Pokemon | null = null,
		sourceEffect: Effect | null = null,
	) {
		return this.setStatus(this.status || status, source, sourceEffect);
	}

	/** Unlike clearStatus, gives cure message */
	cureStatus(silent = false) {
		if (!this.hp || !this.status) return false;
		this.battle.add('-curestatus', this, this.status, silent ? '[silent]' : '[msg]');
		if (
			this.status === 'slp' &&
			!this.battle.field.isTerrain('infernaleclipseterrain') &&
			this.removeVolatile('nightmare')
		) {
			this.battle.add('-end', this, 'Nightmare', '[silent]');
		}
		this.setStatus('');
		if (this.battle.activeMove?.category === 'Status') smileSupport(this.battle.activePokemon, this);
		return true;
	}

	setStatus(
		status: string | Condition,
		source: Pokemon | null = null,
		sourceEffect: Effect | null = null,
		ignoreImmunities = false,
	) {
		if (!this.hp) return false;
		status = this.battle.dex.conditions.get(status);
		if (this.battle.event) {
			if (!source) source = this.battle.event.source;
			if (!sourceEffect) sourceEffect = this.battle.effect;
		}
		if (!source) source = this;

		if (status.id && adaptiveBlocksCondition(this, status.id, source, sourceEffect)) return false;
		if (this.status === status.id) {
			if ((sourceEffect as Move)?.status === this.status) {
				this.battle.add('-fail', this, this.status);
			} else if ((sourceEffect as Move)?.status) {
				this.battle.add('-fail', source);
				this.battle.attrLastMove('[still]');
			}
			return false;
		}

		const soulFireBurn =
			status.id === 'brn' &&
			!!source?.hasAbility('soulfire') &&
			!!(sourceEffect as any)?.soulFireBurn;
		const soulFireBypassedBurnBlock =
			soulFireBurn &&
			(!this.runStatusImmunity('brn') ||
				!!this.side.sideConditions['mist'] ||
				(this.battle.field.isTerrain('mistyterrain') &&
					this.isGrounded() &&
					!this.isSemiInvulnerable()) ||
					this.hasAbilityOrPassive([
						'comatose',
						'purifyingsalt',
						'ragingcurrent',
						'thermalexchange',
						'waterbubble',
						'waterveil',
					]));
		if (
			!ignoreImmunities &&
			!soulFireBurn &&
			status.id &&
			!(
				source?.hasAbility(['corrosion', 'ancientbloom', 'toxicspines']) &&
				['tox', 'psn'].includes(status.id)
			)
		) {
			// the game currently never ignores immunities
			const statusType = status.id === 'tox' ? 'psn' : status.id;
			if (!this.runStatusImmunity(statusType)) {
				this.battle.debug('immune to status');
				if ((sourceEffect as Move)?.status) {
					this.battle.add('-immune', this);
				}
				return false;
			}
		}
		const prevStatus = this.status;
		const prevStatusState = this.statusState;
		if (status.id) {
			const result: boolean =
				soulFireBurn || this.battle.runEvent('SetStatus', this, source, sourceEffect, status);
			if (!result) {
				this.battle.debug('set status [' + status.id + '] interrupted');
				return result;
			}
			if (soulFireBypassedBurnBlock) this.battle.add('-message', 'Soul Fire haunted wisp burned');
		}

		this.status = status.id;
		this.statusState = this.battle.initEffectState({ id: status.id, target: this });
		if (source) this.statusState.source = source;
		if (status.duration) this.statusState.duration = status.duration;
		if (status.durationCallback) {
			this.statusState.duration = status.durationCallback.call(
				this.battle,
				this,
				source,
				sourceEffect,
			);
		}

		if (
			status.id &&
			!this.battle.singleEvent('Start', status, this.statusState, this, source, sourceEffect)
		) {
			this.battle.debug('status start [' + status.id + '] interrupted');
			// cancel the setstatus
			this.status = prevStatus;
			this.statusState = prevStatusState;
			return false;
		}
		if (!status.id && prevStatus) rewardIslandWatch(this);
		adaptiveStatus(this, status.id, sourceEffect);
		if (status.id && !this.battle.runEvent('AfterSetStatus', this, source, sourceEffect, status)) {
			return false;
		}
		if (status.id && this.status === status.id && source?.m.raid) raidStatus(this, source);
		return true;
	}

	/**
	 * Unlike cureStatus, does not give cure message
	 */
	clearStatus() {
		if (!this.hp || !this.status) return false;
		if (
			this.status === 'slp' &&
			!this.battle.field.isTerrain('infernaleclipseterrain') &&
			this.removeVolatile('nightmare')
		) {
			this.battle.add('-end', this, 'Nightmare', '[silent]');
		}
		this.setStatus('');
		return true;
	}

	getStatus() {
		return this.battle.dex.conditions.getByID(this.status);
	}

	eatItem(force?: boolean, source?: Pokemon, sourceEffect?: Effect) {
		if (!this.item) return false;
		if ((!this.hp && this.item !== 'jabocaberry' && this.item !== 'rowapberry') || !this.isActive)
			return false;

		if (!sourceEffect && this.battle.effect) sourceEffect = this.battle.effect;
		if (!source && this.battle.event?.target) source = this.battle.event.target;
		const item = this.getItem();
		if (sourceEffect?.effectType === 'Item' && this.item !== sourceEffect.id && source === this) {
			// if an item is telling us to eat it but we aren't holding it, we probably shouldn't eat what we are holding
			return false;
		}
		if (
			this.battle.runEvent('UseItem', this, null, null, item) &&
			(force || this.battle.runEvent('TryEatItem', this, null, null, item))
		) {
			this.battle.add('-enditem', this, item, '[eat]');

			this.battle.singleEvent('Eat', item, this.itemState, this, source, sourceEffect);
			this.battle.runEvent('EatItem', this, source, sourceEffect, item);

			if (RESTORATIVE_BERRIES.has(item.id)) {
				switch (this.pendingStaleness) {
				case 'internal':
					if (this.staleness !== 'external') this.staleness = 'internal';
					break;
				case 'external':
					this.staleness = 'external';
					break;
				}
				this.pendingStaleness = undefined;
			}

			this.lastItem = this.item;
			this.item = '';
			this.battle.clearEffectState(this.itemState);
			this.usedItemThisTurn = true;
			this.ateBerry = true;
			this.battle.runEvent('AfterUseItem', this, null, null, item);
			return true;
		}
		return false;
	}

	useItem(source?: Pokemon, sourceEffect?: Effect) {
		if ((!this.hp && !this.getItem().isGem) || !this.isActive) return false;
		if (!this.item) return false;

		if (!sourceEffect && this.battle.effect) sourceEffect = this.battle.effect;
		if (!source && this.battle.event?.target) source = this.battle.event.target;
		const item = this.getItem();
		if (sourceEffect?.effectType === 'Item' && this.item !== sourceEffect.id && source === this) {
			// if an item is telling us to eat it but we aren't holding it, we probably shouldn't eat what we are holding
			return false;
		}
		if (this.battle.runEvent('UseItem', this, null, null, item)) {
			switch (item.id) {
			case 'redcard':
				this.battle.add('-enditem', this, item, `[of] ${source}`);
				break;
			default:
				if (item.isGem) {
					this.battle.add('-enditem', this, item, '[from] gem');
				} else {
					this.battle.add('-enditem', this, item);
				}
				break;
			}
			if (item.boosts) {
				this.battle.boost(item.boosts, this, source, item);
			}

			this.battle.singleEvent('Use', item, this.itemState, this, source, sourceEffect);

			this.lastItem = this.item;
			this.item = '';
			this.battle.clearEffectState(this.itemState);
			this.usedItemThisTurn = true;
			this.battle.runEvent('AfterUseItem', this, null, null, item);
			return true;
		}
		return false;
	}

	takeItem(source?: Pokemon) {
		if (!source) source = this;
		if (this.battle.gen <= 4 && (this.itemKnockedOff || source.itemKnockedOff)) return false;
		if (!this.item) return;
		const item = this.getItem();
		if (this.battle.runEvent('TakeItem', this, source, null, item)) {
			const memory = this.getRKSMemoryPassive();
			this.item = '';
			const oldItemState = this.itemState;
			this.battle.clearEffectState(this.itemState);
			this.pendingStaleness = undefined;
			this.battle.singleEvent('End', item, oldItemState, this);
			this.updateRKSMemoryPassive(memory);
			this.battle.runEvent('AfterTakeItem', this, null, null, item);
			return item;
		}
		return false;
	}

	setItem(item: string | Item, source?: Pokemon, effect?: Effect) {
		if (!this.hp || !this.isActive) return false;
		if (typeof item === 'string') item = this.battle.dex.items.get(item);

		const effectid = this.battle.effect ? this.battle.effect.id : '';
		if (RESTORATIVE_BERRIES.has('leppaberry' as ID)) {
			const inflicted = ['trick', 'switcheroo'].includes(effectid);
			const external = inflicted && source && !source.isAlly(this);
			this.pendingStaleness = external ? 'external' : 'internal';
		} else {
			this.pendingStaleness = undefined;
		}
		const memory = this.getRKSMemoryPassive();
		const oldItem = this.getItem();
		const oldItemState = this.itemState;
		this.item = item.id;
		this.itemState = this.battle.initEffectState({ id: item.id, target: this });
		if (oldItem.exists) this.battle.singleEvent('End', oldItem, oldItemState, this);
		if (item.id) {
			this.battle.singleEvent('Start', item, this.itemState, this, source, effect);
		}
		this.updateRKSMemoryPassive(memory);
		return true;
	}

	getItem() {
		return this.battle.dex.items.getByID(this.item);
	}

	hasItem(item: string | string[]) {
		if (Array.isArray(item)) {
			if (!item.map(toID).includes(this.item)) return false;
		} else {
			if (toID(item) !== this.item) return false;
		}
		return !this.ignoringItem();
	}

	clearItem() {
		return this.setItem('');
	}

	setAbility(
		ability: string | Ability,
		source?: Pokemon | null,
		sourceEffect?: Effect | null,
		isFromFormeChange = false,
		isTransform = false,
	) {
		if (!this.hp) return false;
		if (typeof ability === 'string') ability = this.battle.dex.abilities.get(ability);
		if (!sourceEffect && this.battle.effect) sourceEffect = this.battle.effect;
		if (
			!isFromFormeChange &&
			sourceEffect?.effectType === 'Ability' &&
			adaptiveBlocksCondition(this, 'ability', source, sourceEffect)
		)
			return false;
		if (
			!isFromFormeChange &&
			sourceEffect?.effectType === 'Move' &&
			adaptiveBlocksCondition(this, 'ability', source, sourceEffect)
		)
			return false;
		const oldAbility = this.battle.dex.abilities.get(this.ability);
		if (!isFromFormeChange) {
			if (ability.flags['cantsuppress'] || this.getAbility().flags['cantsuppress']) return false;
		}
		if (!isFromFormeChange && !isTransform) {
			const setAbilityEvent: boolean | null = this.battle.runEvent(
				'SetAbility',
				this,
				source,
				sourceEffect,
				ability,
			);
			if (!setAbilityEvent) return setAbilityEvent;
		}
		if (
			this.m.perfectIllusion &&
			this.volatiles.illusioncopy?.copiedAbility &&
			ability.id !== this.ability
		) {
			this.battle.singleEvent(
				'End',
				this.battle.dex.abilities.get('illusion'),
				this.abilityState,
				this,
			);
		}
		const trace = source && source !== this && sourceEffect?.id === 'trace';
		const previousPassives = trace ? this.getPassives() : undefined;
		const gained = trace ? source.getPassives().filter(id =>
			id !== 'wonderguard' && !this.battle.dex.abilities.get(id).flags.notrace
		) : [];
		this.battle.singleEvent('End', oldAbility, this.abilityState, this, source);
		if (trace) this.tracedPassives = [...new Set([...(this.tracedPassives || []), ...gained])];
		this.ability = ability.id;
		if (oldAbility.id === 'grandstrategy' && ability.id !== oldAbility.id)
			clearGrandStrategyMarks(this.battle, this);
		// Luxray's passive already triggered on entry. Night Hunt should not trigger it again on Mega Evolution.
		const keepIntimidate = isFromFormeChange && !isTransform && ability.id === 'nighthunt' &&
			this.abilityState.intimidateActivated;
		this.abilityState = this.battle.initEffectState({ id: ability.id, target: this });
		if (keepIntimidate) this.abilityState.intimidateActivated = true;
		if (sourceEffect && !isFromFormeChange && !isTransform) {
			switch (sourceEffect.id) {
			case 'mummy':
			case 'lingeringaroma':
				this.battle.add(
					'-activate',
					source,
					sourceEffect.fullname,
					this,
					'[ability] ' + oldAbility.name,
				);
				break;
			default:
				if (source) {
					this.battle.add(
						'-ability',
						this,
						ability.name,
						oldAbility.name,
						`[from] ${sourceEffect.fullname}`,
						`[of] ${source}`,
					);
				} else {
					this.battle.add(
						'-ability',
						this,
						ability.name,
						oldAbility.name,
						`[from] ${sourceEffect.fullname}`,
					);
				}
				break;
			}
		}
		if (
			ability.id &&
			this.battle.gen > 3 &&
			!this.transferredAbilityHandledByPassive('onSwitchIn') &&
			(!isTransform || oldAbility.id !== ability.id || this.battle.gen <= 4)
		) {
			// New form abilities receive their entry effects without replaying SwitchIn
			// (which would also reapply hazards). Copying an ability is not evolution.
			const state = this.abilityState;
			state.startingFromFormeChange = isFromFormeChange && !isTransform;
			try {
				this.battle.singleEvent('Start', ability, state, this, source);
			} finally {
				delete state.startingFromFormeChange;
			}
		}
		if (previousPassives && gained.length) {
			this.finishPassiveTransfer(previousPassives);
		}
		this.revertSuppressedRegionalForm();
		this.updateAbilityAppearance();
		techniqueChanged(this, oldAbility.id);
		return oldAbility.id;
	}

	updateAbilityAppearance() {
		if (this.transformed || this.species.id !== 'delibird') return;
		const details = this.getUpdatedDetails();
		if (details === this.details) return;
		this.details = details;
		if (this.isActive && !this.illusion)
			this.battle.add('detailschange', this, details, '[cosmetic]', '[silent]');
	}

	getAbility() {
		return this.battle.dex.abilities.getByID(this.ability);
	}

	/** Current mechanical form, including Transform; independent of ability suppression. */
	getPassives(): readonly string[] {
		const native = (this.m.perfectIllusion && this.illusion ? this.illusion.species : this.species).passives;
		const memory = this.getRKSMemoryPassive();
		const base = this.swappedPassives ?? (memory && !native.includes(memory) ? [...native, memory] : native);
		const borrowed = this.borrowedTraits?.passives;
		const current = !this.tracedPassives?.length && !borrowed?.length ? base :
			[...new Set([...base, ...(this.tracedPassives || []), ...(borrowed || [])])];
		// A copied form or temporary traits must not grant Wonder Guard to a full HP pool.
		if (current.includes('wonderguard') && this.baseSpecies?.id !== 'shedinja') {
			return current.filter(id => id !== 'wonderguard');
		}
		return current;
	}

	transferredAbilityHandledByPassive(callback: string) {
		if ((!this.swappedPassives && !this.tracedPassives) || !thematicPassives(this).includes(this.ability)) return false;
		return typeof (passiveEffect(this.battle, this.ability) as any)[callback] === 'function';
	}

	finishPassiveTransfer(previous: readonly string[]) {
		const current = this.getPassives();
		for (const id of previous) {
			if (current.includes(id)) continue;
			this.battle.singleEvent('End', passiveEffect(this.battle, id), passiveState(this, id), this);
			delete this.passiveStates[id];
		}
		startGainedPassives(this, previous, undefined, true);
		this.showTransferredPassives();
	}

	showTransferredPassives() {
		if (this.swappedPassives || this.tracedPassives) {
			this.battle.add('-start', this, 'Transferred Passives', '[passives] ' + (this.getPassives().join(',') || 'none'), '[silent]');
		}
	}

	getRKSMemoryPassive() {
		if (this.ability === 'rkssystem' && this.species.baseSpecies === 'Silvally' &&
			this.baseSpecies.baseSpecies === 'Silvally') return RKSSystemMemoryAbilities[this.item]?.[0];
	}

	private updateRKSMemoryPassive(previous: string | undefined) {
		const next = this.getRKSMemoryPassive();
		if (previous === next || !this.isActive) return;
		if (previous) {
			this.battle.singleEvent('End', passiveEffect(this.battle, previous), passiveState(this, previous), this);
			delete this.passiveStates[previous];
		}
		if (next) this.battle.singleEvent('SwitchIn', passiveEffect(this.battle, next), passiveState(this, next), this);
	}

	getPassiveWithEffect(id: string) {
		return this.getPassives().find(
			passive => passive === id || SignaturePassiveComponents[passive]?.includes(id),
		);
	}

	/** Mechanical helper; selected ability identity remains separate from species traits. */
	hasAbilityOrPassive(ability: string | string[]) {
		const ids = (Array.isArray(ability) ? ability : [ability]).map(toID);
		return ids.some(id => {
			const passive = this.getPassiveWithEffect(id);
			if (!passive) return this.hasAbility(id);
			const useComponent =
				id === 'levitate' ||
				(passive === 'seasonalstride' && id === 'overcoat') ||
				(passive === 'serratedscales' && id === 'limber') ||
				(['absolutepressure', 'psychicpressure'].includes(passive) && ['innerfocus', 'insomnia'].includes(id));
			const component = this.battle.dex.abilities.get(useComponent ? id : passive);
			return !component.flags.breakable || !this.battle.suppressingAbility(this, component);
		});
	}

	getAbilityComponentExclusions(): readonly string[] {
		const species = (this.m.perfectIllusion && this.illusion ? this.illusion.species : this.species)
			.id;
		return [
			...getAbilityComponentExclusions(this.ability, this.getPassives(), species),
			...(this.ability === 'perfectforesight' && this.m.perfectForesightAbility ?
				getAbilityComponentExclusions(this.m.perfectForesightAbility, this.getPassives(), species) :
				[]),
		];
	}

	hasAbility(ability: string | string[]) {
		if (
			this.battle.activeMove &&
			![
				'ModifyMove',
				'ModifyType',
				'PrepareHit',
				'SwitchOut',
				'SwitchIn',
				'Start',
				'End',
				'Residual',
				'Update',
			].includes(this.battle.event?.id || '')
		) {
			if (
				adaptiveIgnoresAbility(this.battle.activePokemon, this) ||
				adaptiveIgnoresAbility(this.battle.activeTarget, this)
			)
				return false;
		}
		const abilityAliases = AbilityComponents;
		const excluded = this.getAbilityComponentExclusions();
		const abilityids = (Array.isArray(ability) ? ability.map(toID) : [toID(ability)]).map(
			id => this.battle.dex.abilities.get(id).id,
		);
		const memoryComponents: string[] =
			this.ability === 'rkssystem' ?
				(this.getAbility() as RKSSystemAbility).memoryAbilities.call(this.battle, this) :
				[];
		// Identity lookup only: composites still dispatch their own component callbacks.
		const components = new Set<string>();
		const pending: string[] = [
			this.ability,
			...(this.species.id === 'zangoose' && this.ability === 'venomarmor' ? ['runaway'] : []),
			...(this.species.id === 'gardevoir' && this.ability === 'dreamsickness' ?
				['insomnia', 'swornduty'] :
				[]),
			...(this.species.id === 'gardevoir' && this.ability === 'voidveil' ? ['telepathy'] : []),
			...(this.ability === 'carryon' && !this.transformed && this.m.carryOnAbility ?
				[this.m.carryOnAbility] :
				[]),
			...memoryComponents,
			...getAbilityComponentAdditions(this.ability, this.getPassives(), this.species.id),
		];
		if (this.ability === 'unstableevo') pending.push(...unstableEvoComponents(this));
		if (this.borrowedTraits?.ability) pending.push(this.borrowedTraits.ability);
		if (this.ability === 'patchworkheart' || this.ability === 'cursedmarionette') {
			if (this.volatiles.borrowedtalent?.talent) pending.push(this.volatiles.borrowedtalent.talent);
			if (this.m.voiceInherited) pending.push('sniper', 'longreach');
		}
		if (this.ability === 'perfectforesight' && this.m.perfectForesightAbility) {
			pending.push(this.m.perfectForesightAbility);
		}
		while (pending.length) {
			const id = pending.pop()!;
			if (components.has(id) || (id !== this.ability && excluded.includes(id))) continue;
			components.add(id);
			if (
				['schooling', 'seviischooling'].includes(id) &&
				!['wishiwashischool', 'wishiwashiseviischooling'].includes(this.species.id)
			) {
				components.add('schooling');
				continue;
			}
			pending.push(...(abilityAliases[id] || []));
		}
		if (!abilityids.some(id => components.has(id))) return false;
		return !this.ignoringAbility();
	}

	clearAbility() {
		return this.setAbility('');
	}

	getNature() {
		return this.battle.dex.natures.get(this.set.nature);
	}

	addVolatile(
		status: string | Condition,
		source: Pokemon | null = null,
		sourceEffect: Effect | null = null,
		linkedStatus: string | Condition | null = null,
	): boolean | any {
		let result;
		status = this.battle.dex.conditions.get(status);
		if (status.id === 'substitute' && this.isPulseOrRift()) return false;
		if (!this.hp && !status.affectsFainted) return false;
		if (linkedStatus && source && !source.hp) return false;
		if (this.battle.event) {
			if (!source) source = this.battle.event.source;
			if (!sourceEffect) sourceEffect = this.battle.effect;
		}
		if (!source) source = this;

		if (status.id && adaptiveBlocksCondition(this, status.id, source, sourceEffect)) return false;
		if (this.volatiles[status.id]) {
			if (!status.onRestart) return false;
			return this.battle.singleEvent(
				'Restart',
				status,
				this.volatiles[status.id],
				this,
				source,
				sourceEffect,
			);
		}
		if (!this.runStatusImmunity(status.id)) {
			this.battle.debug('immune to volatile status');
			if ((sourceEffect as Move)?.status) {
				this.battle.add('-immune', this);
			}
			return false;
		}
		result = this.battle.runEvent('TryAddVolatile', this, source, sourceEffect, status);
		if (!result) {
			this.battle.debug('add volatile [' + status.id + '] interrupted');
			return result;
		}
		this.volatiles[status.id] = this.battle.initEffectState({
			id: status.id,
			name: status.name,
			target: this,
		});
		if (source) {
			this.volatiles[status.id].source = source;
			this.volatiles[status.id].sourceSlot = source.getSlot();
		}
		if (sourceEffect) this.volatiles[status.id].sourceEffect = sourceEffect;
		if (status.duration) this.volatiles[status.id].duration = status.duration;
		if (status.durationCallback) {
			this.volatiles[status.id].duration = status.durationCallback.call(
				this.battle,
				this,
				source,
				sourceEffect,
			);
		}
		result = this.battle.singleEvent(
			'Start',
			status,
			this.volatiles[status.id],
			this,
			source,
			sourceEffect,
		);
		if (!result) {
			// cancel
			delete this.volatiles[status.id];
			return result;
		}
		adaptiveStatus(this, status.id, sourceEffect);
		if (status.id === 'disable') collectDisable(source, this);
		if (status.id === 'confusion' && source?.m.raid) raidStatus(this, source, true);
		if (linkedStatus && source) {
			if (!source.volatiles[linkedStatus.toString()]) {
				source.addVolatile(linkedStatus, this, sourceEffect);
				source.volatiles[linkedStatus.toString()].linkedPokemon = [this];
				source.volatiles[linkedStatus.toString()].linkedStatus = status;
			} else {
				source.volatiles[linkedStatus.toString()].linkedPokemon.push(this);
			}
			this.volatiles[status.toString()].linkedPokemon = [source];
			this.volatiles[status.toString()].linkedStatus = linkedStatus;
		}
		return true;
	}

	getVolatile(status: string | Effect) {
		status = this.battle.dex.conditions.get(status) as Effect;
		if (!this.volatiles[status.id]) return null;
		return status;
	}

	removeVolatile(status: string | Effect) {
		if (!this.hp) return false;
		status = this.battle.dex.conditions.get(status) as Effect;
		if (!this.volatiles[status.id]) return false;
		const { linkedPokemon, linkedStatus } = this.volatiles[status.id];
		this.battle.singleEvent('End', status, this.volatiles[status.id], this);
		delete this.volatiles[status.id];
		if (linkedPokemon) {
			this.removeLinkedVolatiles(linkedStatus, linkedPokemon);
		}
		return true;
	}

	removeLinkedVolatiles(linkedStatus: string | Effect, linkedPokemon: Pokemon[]) {
		linkedStatus = linkedStatus.toString();
		for (const linkedPoke of linkedPokemon) {
			const volatileData = linkedPoke.volatiles[linkedStatus];
			if (!volatileData) continue;
			volatileData.linkedPokemon.splice(volatileData.linkedPokemon.indexOf(this), 1);
			if (volatileData.linkedPokemon.length === 0) {
				linkedPoke.removeVolatile(linkedStatus);
			}
		}
	}

	getHealth = (): { side: SideID, secret: string, shared: string } => {
		if (!this.hp) return { side: this.side.id, secret: '0 fnt', shared: '0 fnt' };
		let secret = `${this.hp}/${this.maxhp}`;
		let hp = this.hp,
			maxhp = this.maxhp,
			status = this.status;
		const disguise = this.illusion && this.m.illusionHealth;
		if (disguise) {
			// Snapshot the teammate on entry; later teammate changes cannot move this bar.
			// Damage/healing moves the disguise by the holder's actual percentage change.
			maxhp = disguise.maxhp;
			hp = Math.max(
				1,
				Math.min(
					maxhp,
					Math.round(
						maxhp * (disguise.hp / maxhp + this.hp / this.maxhp - disguise.entryFraction),
					),
				),
			);
			status = disguise.status;
		}
		let shared;
		if (this.battle.reportExactHP) {
			shared = `${hp}/${maxhp}`;
		} else if (this.battle.reportPercentages || this.battle.gen >= 7) {
			// HP Percentage Mod mechanics
			let percentage = Math.ceil((100 * hp) / maxhp);
			if (percentage === 100 && hp < maxhp) {
				percentage = 99;
			}
			shared = `${percentage}/100`;
		} else {
			/**
			 * In-game accurate pixel health mechanics
			 * PS doesn't use pixels after Gen 6, but for reference:
			 * - [Gen 7] SM uses 99 pixels
			 * - [Gen 7] USUM uses 86 pixels
			 * */
			const pixels = Math.floor((48 * hp) / maxhp) || 1;
			shared = `${pixels}/48`;
			if (this.battle.gen >= 5) {
				if (pixels === 9) {
					shared += hp * 5 > maxhp ? 'y' : 'r';
				} else if (pixels === 24) {
					shared += hp * 2 > maxhp ? 'g' : 'y';
				}
			}
		}
		if (this.status) {
			secret += ` ${this.status}`;
		}
		if (status) shared += ` ${status}`;
		return { side: this.side.id, secret, shared };
	};

	/** Protean and Libero change type after target selection, before Curse hits. */
	usesGhostCurse() {
		return (
			this.hasType('Ghost') ||
			(this.battle.gen >= 9 &&
				!this.terastallized &&
				this.species.num !== 493 &&
				this.species.num !== 773 &&
				this.hasAbilityOrPassive(['protean', 'libero']))
		);
	}

	/**
	 * Sets a type (except on Arceus, who resists type changes)
	 */
	setType(newType: string | string[], enforce = false) {
		if (!enforce) {
			// No Pokemon should be able to have Stellar as a base type
			if (typeof newType === 'string' ? newType === 'Stellar' : newType.includes('Stellar'))
				return false;
			// First type of Arceus, Silvally cannot be normally changed
			if (
				(this.battle.gen >= 5 && (this.species.num === 493 || this.species.num === 773)) ||
				(this.battle.gen === 4 && this.hasAbility('multitype'))
			) {
				return false;
			}
			// Terastallized Pokemon cannot have their base type changed except via forme change
			if (this.terastallized) return false;
		}

		if (!newType) throw new Error('Must pass type to setType');
		this.types = typeof newType === 'string' ? [newType] : newType;
		this.addedType = '';
		this.knownType = true;
		this.apparentType = this.types.join('/');

		return true;
	}

	/** Removes any types added previously and adds another one. */
	addType(newType: string) {
		if (this.terastallized) return false;
		this.addedType = newType;
		return true;
	}

	getTypes(excludeAdded?: boolean, preterastallized?: boolean): string[] {
		const temporary = arsenalType(this);
		if (temporary && !preterastallized) return [temporary];
		if (!preterastallized && this.terastallized && this.terastallized !== 'Stellar') {
			return [this.terastallized];
		}
		const types = this.battle.runEvent('Type', this, null, null, this.types);
		if (!types.length) types.push(this.battle.gen >= 5 ? 'Normal' : '???');
		if (!excludeAdded && this.addedType) return types.concat(this.addedType);
		return types;
	}

	hasGravityExemption() {
		return (
			(this.hasAbility(['voidvoice', 'enviousshadow']) ||
				(this.species.id === 'gardevoir' && this.hasAbility('voidveil'))) &&
				!this.battle.suppressingAbility(this)
		);
	}

	canBenefitFromTerrain() {
		return !!this.isGrounded() || this.hasGravityExemption();
	}

	isGrounded(negateImmunity = false, ignoreGravity = false) {
		if (!ignoreGravity && 'gravity' in this.battle.field.pseudoWeather && !this.hasGravityExemption()) return true;
		if ('ingrain' in this.volatiles && this.battle.gen >= 4) return true;
		if ('smackdown' in this.volatiles) return true;
		const item = this.ignoringItem() ? '' : this.item;
		if (item === 'ironball') return true;
		// If a Fire/Flying type uses Burn Up and Roost, it becomes ???/Flying-type, but it's still grounded.
		if (
			!negateImmunity &&
			this.hasType('Flying') &&
			!(this.hasType('???') && 'roost' in this.volatiles)
		)
			return false;
		if (this.getPassiveWithEffect('levitate') && this.hasAbilityOrPassive('levitate')) return null;
		if (this.getPassiveWithEffect('elevate') && this.hasAbilityOrPassive('elevate')) return null;
		if (
			!this.getAbilityComponentExclusions().includes('levitate') &&
			this.hasAbility([
				'levitate',
				'elevate',
				'solaridol',
				'lunaridol',
				'burningcrown',
				'astralwitchcraft',
				'phantombarrage',
				'silentflight',
			]) &&
			!this.battle.suppressingAbility(this)
		)
			return null;
		if ('magnetrise' in this.volatiles) return false;
		if ('plasmaairborne' in this.volatiles) return false;
		if ('telekinesis' in this.volatiles) return false;
		return item !== 'airballoon';
	}

	isSemiInvulnerable() {
		return (
			this.volatiles['fly'] ||
			this.volatiles['bounce'] ||
			this.volatiles['dive'] ||
			this.volatiles['dig'] ||
			this.volatiles['phantomforce'] ||
			this.volatiles['shadowforce'] ||
			this.isSkyDropped()
		);
	}

	isSkyDropped() {
		if (this.volatiles['skydrop']) return true;
		for (const foeActive of this.side.foe.active) {
			if (foeActive?.volatiles['skydrop'] && foeActive.volatiles['skydrop'].source === this) {
				return true;
			}
		}
		return false;
	}

	/** Specifically: is protected against a single-target damaging move */
	isProtected() {
		return !!(
			this.volatiles['protect'] ||
			this.volatiles['detect'] ||
			this.volatiles['maxguard'] ||
			this.volatiles['kingsshield'] ||
			this.volatiles['spikyshield'] ||
			this.volatiles['banefulbunker'] ||
			this.volatiles['obstruct'] ||
			this.volatiles['silktrap'] ||
			this.volatiles['burningbulwark']
		);
	}

	/**
	 * Like Field.effectiveWeather(), but ignores sun and rain if
	 * the Utility Umbrella is active for the Pokemon.
	 */
	effectiveWeather(message?: string | boolean) {
		// Personal sunlight must also exist between actions (form changes and defensive stats).
		if (this.isActive && this.hasAbility('everlastingbloom') && !this.hasItem('utilityumbrella'))
			return 'sunnyday' as ID;
		if (
			this.hasAbilityOrPassive('solarmimicry') &&
			!this.hasItem('utilityumbrella') &&
			!this.battle.field.suppressingWeather()
		)
			return 'sunnyday' as ID;
		const weather = this.battle.field.effectiveWeather();
		switch (weather) {
		case 'sunnyday':
		case 'raindance':
		case 'desolateland':
		case 'primordialsea':
			if (this.hasItem('utilityumbrella')) return '';
		}
		// TODO: check interactions of Mega Sol with Utility Umbrella and Desolate Land
		if (
			this.hasAbilityOrPassive('megasol') &&
			this.battle.activePokemon === this &&
			weather !== 'sunnyday'
		) {
			if (message) this.battle.add('-activate', this, 'ability: Mega Sol');
			return 'sunnyday' as ID;
		}
		return weather;
	}

	/** Cap the final matchup once, including dual-typed moves and late weakness overrides. */
	applyEternalFlower(move: ActiveMove, typeMod: number) {
		if (move.category === 'Status' || !this.hasAbilityOrPassive('eternalflower')) return typeMod;
		if (this.battle.movehasType(move, ['Grass', 'Poison'])) return Math.min(typeMod, -1);
		return this.battle.field.flowerGardenStage() ? Math.min(typeMod, 0) : typeMod;
	}

	runEffectiveness(move: ActiveMove) {
		let totalTypeMod = 0;
		// Bone moves that pierce an immunity use one neutral matchup for the whole target.
		const piercesImmunity = move.flags.bone &&
			!(this.battle.field.isTerrain('skyterrain') && this.hasType('Flying') &&
				(move.id === 'bonemerang' || this.battle.activePokemon?.hasAbilityOrPassive('longreach'))) && (
			(move.type === 'Ground' && !this.isGrounded()) ||
			(move.type === 'Ghost' && this.hasType('Normal'))
		);
		if (this.terastallized && move.type === 'Stellar') {
			totalTypeMod = 1;
		} else if (!piercesImmunity) {
			for (const type of this.getTypes()) {
				let typeMod = this.battle.dex.getEffectiveness(move, type);
				typeMod = this.battle.singleEvent('Effectiveness', move, null, this, type, move, typeMod);
				typeMod = this.battle.runEvent('Effectiveness', this, type, move, typeMod);
				if (type === 'Ice' && typeMod > 0 && this.battle.field.isAura('frozenaura')) continue;
				totalTypeMod += typeMod;
			}
		}
		if (
			this.species.name === 'Terapagos-Terastal' &&
			this.hasAbility('Tera Shell') &&
			!this.battle.suppressingAbility(this)
		) {
			if (move.hit === 1) delete this.abilityState.resisted; // reset for first hit
			if (this.abilityState.resisted) return -1; // all hits of multi-hit move should be not very effective
			if (
				move.category === 'Status' ||
				move.id === 'struggle' ||
				!this.runImmunity(move) ||
				totalTypeMod < 0 ||
				this.hp < this.maxhp
			) {
				return totalTypeMod;
			}

			this.battle.add('-activate', this, 'ability: Tera Shell');
			this.abilityState.resisted = true;
			return -1;
		}
		if (
			this.hasAbilityOrPassive('solarmimicry') &&
			!this.hasType('Bug') &&
			this.battle.dex.getEffectiveness(move.type, 'Bug') < 0
		)
			totalTypeMod--;
		if (
			this.hasAbility('canopyarcher') &&
			!this.battle.suppressingAbility(this) &&
			!this.hasType('Flying') &&
			this.battle.dex.getEffectiveness(move.type, 'Flying') < 0
		)
			totalTypeMod--;
		if (this.hasAbility('armoredshell') && !this.hasType('Water') && !this.battle.suppressingAbility(this)) {
			totalTypeMod += Math.min(0, this.battle.dex.getEffectiveness(move, 'Water'));
		}
		return this.applyEternalFlower(move, totalTypeMod);
	}

	/** false = immune, true = not immune */
	runImmunity(source: ActiveMove | string, message?: string | boolean) {
		if (!source) return true;
		const types: string[] =
			typeof source !== 'string' ?
				source.types !== undefined ?
					[...source.types] :
					[source.type] :
				[source];
		for (const type of types) {
			if (typeof source !== 'string') {
				if (
					source.ignoreImmunity &&
					(source.ignoreImmunity === true || source.ignoreImmunity[type])
				) {
					return true;
				}
				if (source.flags?.['bone'] && (type === 'Ground' || type === 'Ghost')) {
					return true;
				}
			}
			if (!type || type === '???') continue;
			if (!this.battle.dex.types.isName(type)) {
				throw new Error('Use runStatusImmunity for ' + type);
			}

			if (type === 'Ground' && this.hasType('Flying') && this.battle.field.isTerrain('skyterrain') &&
				this.battle.activePokemon?.hasAbilityOrPassive('longreach') &&
				typeof source !== 'string' && source.category !== 'Status') continue;
			const negateImmunity = !this.battle.runEvent('NegateImmunity', this, type);
			const notImmune =
				type === 'Ground' ?
					this.isGrounded(negateImmunity) :
					negateImmunity || this.battle.dex.getImmunity(type, this);
			if (notImmune) continue;
			if (!message) return false;
			if (notImmune === null) {
				const airbornePassive =
					this.getPassiveWithEffect('levitate') || this.getPassiveWithEffect('elevate');
				if (airbornePassive) {
					if (this.illusion) this.battle.add('-immune', this);
					else
						this.battle.add(
							'-immune',
							this,
							`[from] passive: ${this.battle.dex.abilities.get(airbornePassive).name}`,
						);
				} else {
					this.battle.add('-immune', this, '[from] ability: Levitate');
				}
			} else {
				this.battle.add('-immune', this);
			}
			return false;
		}
		return true;
	}

	runStatusImmunity(type: string, message?: string) {
		if (this.fainted) return false;
		if (!type) return true;

		if (!this.battle.dex.getImmunity(type, this)) {
			this.battle.debug('natural status immunity');
			if (message) {
				this.battle.add('-immune', this);
			}
			return false;
		}
		const immunity = this.battle.runEvent('Immunity', this, null, null, type);
		if (!immunity) {
			this.battle.debug('artificial status immunity');
			if (message && immunity !== null) {
				this.battle.add('-immune', this);
			}
			return false;
		}
		return true;
	}

	destroy() {
		// deallocate ourself
		// get rid of some possibly-circular references
		(this as any).battle = null!;
		(this as any).side = null!;
	}
}
