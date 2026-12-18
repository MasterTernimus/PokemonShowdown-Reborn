import { adaptiveEnvironment } from './adaptive-cycle';
/**
 * Simulator Field
 * Pokemon Showdown - http://pokemonshowdown.com/
 *
 * @license MIT
 */

import { State } from './state';
import { type EffectState, type Pokemon } from './pokemon';
import { toID } from './dex';
import { Auras } from '../data/auras';

export class Field {
	readonly battle: Battle;
	readonly id: ID;

	weather: ID;
	weatherState: EffectState;
	terrain: ID;
	terrainState: EffectState;
	pseudoWeather: { [id: string]: EffectState };
	terrainStack: EffectState[];
	aurasEnabled = true;
	auraField: ID = '' as ID;
	auraTurns = 0;
	auraRoll: number | null = null;
	auraState: EffectState;

	constructor(battle: Battle) {
		this.battle = battle;
		const fieldScripts = this.battle.format.field || this.battle.dex.data.Scripts.field;
		if (fieldScripts) Object.assign(this, fieldScripts);
		this.id = '';

		this.weather = '';
		this.weatherState = this.battle.initEffectState({ id: '' });
		this.terrain = '';
		this.terrainState = this.battle.initEffectState({
			id: '',
			terrainChanges: new Map<string, number>(),
			prevTerrain: '',
		});
		this.pseudoWeather = {};
		this.terrainStack = [];
		this.auraState = this.battle.initEffectState({ id: 'terrainaura' });
	}

	get baseField() {
		return this.terrain;
	}

	isEclipse() {
		return ['coldeclipseterrain', 'rifteclipseterrain', 'infernaleclipseterrain'].includes(
			this.terrain,
		);
	}

	/** Rift Opening prepares an Aura over a field; a later use develops that Aura. */
	useRiftOpening(source: Pokemon, move: ActiveMove) {
		// onHitField runs before the move result is set. A blocked development must not
		// fall through to an Aura refresh or the direct full-field setter.
		if (this.isAura('riftaura')) return this.developSeedAura(source, move);
		if (this.isTerrain('rifteclipseterrain')) return false;
		const duration = source.hasItem('amplifieldrock') ? 8 : 5;
		if (this.terrain) return this.setAura('riftaura', duration, source, move);
		return this.openRiftEclipse(source, move);
	}

	/** Direct setup is still used by an empty-field move or the two-Room combination. */
	openRiftEclipse(source: Pokemon, effect: Effect) {
		if (this.isEclipse()) return this.changeTerrain('rifteclipseterrain', source, effect);
		const duration = source.hasItem('amplifieldrock') ? 8 : 5;
		return this.setFieldOrAura('rifteclipseterrain', duration, source, effect, true);
	}

	purifyEclipse(source: Pokemon, effect: Effect) {
		if (!this.isEclipse() || this.moveTransitionBlocked(source, effect as ActiveMove)) return false;
		if (this.terrain === 'rifteclipseterrain') {
			const changed = this.clearTerrain();
			if (changed) this.battle.add('-message', 'The rift was purified!');
			return changed;
		}
		const destination = this.terrain === 'coldeclipseterrain' ? 'icyterrain' : 'volcanictopterrain';
		if (!this.changeTerrain(destination, source, effect)) return false;
		this.terrainState.purifiedEclipse = true;
		this.terrainState.prevTerrain = 'caveterrain';
		if (destination === 'icyterrain') this.terrainState.underlyingTerrain = 'caveterrain';
		this.terrainState.zMoveTerrain = false;
		this.terrainState.zMoveExpired = false;
		this.setTerrainDuration(undefined);
		this.battle.add('-message', destination === 'volcanictopterrain' ? 'The hellish landscape was purified!' : 'The eclipse was purified, leaving a permanent natural field!');
		return true;
	}

	/** A prepared opposing Aura lets these attacks skip the intermediate Rift. */
	private shiftEclipseWithAura(source: Pokemon, move: ActiveMove) {
		if (this.auraTurns < 1) return false;
		const ignite =
			this.terrain === 'coldeclipseterrain' && this.isAura('ashenaura') && move.id === 'eruption';
		const freeze =
			this.terrain === 'infernaleclipseterrain' &&
			this.isAura('frozenaura') &&
			['glaciate', 'sheercold'].includes(move.id);
		if (!ignite && !freeze) return false;
		if (!this.changeTerrain(ignite ? 'infernaleclipseterrain' : 'coldeclipseterrain', source, move))
			return false;
		this.clearAura();
		this.battle.add(
			'-message',
			ignite ?
				'Eruption ignited the Ashen Aura into an Infernal Eclipse!' :
				`${move.name} crystallized the Frozen Aura into a Cold Eclipse!`,
		);
		return true;
	}

	eclipseAfterMove(source: Pokemon, move: ActiveMove) {
		// A completed charge move retains twoturnmove until its AfterMove cleanup.
		// Its successful result distinguishes completion from the charge-only turn.
		if (
			!this.isEclipse() ||
			source.moveThisTurnResult !== true ||
			this.moveTransitionBlocked(source, move)
		)
			return;
		if (
			(this.terrain === 'rifteclipseterrain' && move.id === 'seedflare') ||
			(this.terrain === 'infernaleclipseterrain' && ['judgment', 'originpulse'].includes(move.id))
		) {
			this.purifyEclipse(source, move);
			return;
		}
		if (
			['coldeclipseterrain', 'infernaleclipseterrain'].includes(this.terrain) &&
			['geomancy', 'lightofruin'].includes(move.id)
		) {
			if (this.changeTerrain('starlightarenaterrain', source, move)) {
				this.setTerrainDuration(undefined);
				this.battle.add('-message', 'Starlight broke through the eclipse!');
			}
			return;
		}
	}

	/** Count an executed attack once, after resolving its targets and hit checks. */
	eclipseAfterAttack(source: Pokemon, move: ActiveMove) {
		if (move.category === 'Status') return;
		const seedAura = this.isAura('frozenaura') || this.isAura('ashenaura');
		if (!seedAura && !this.isEclipse()) return;
		if (this.moveTransitionBlocked(source, move)) return;
		if (seedAura && (this.shiftEclipseWithAura(source, move) || this.developSeedAura(source, move))) {
			return;
		}
		if (!this.isEclipse()) return;
		const heatOne = [
			'heatwave',
			'lavaplume',
			'firepledge',
			'infernalparade',
			'ragingfury',
			'flameburst',
			'incinerate',
			'burningjealousy',
			'mysticalfire',
			'searingshot',
		];
		const heatTwo = [
			'precipiceblades',
			'eruption',
			'magmastorm',
			'infernooverdrive',
			'blastburn',
			'mindblown',
		];
		const freezeOne = [
			'blizzard',
			'coldtruth',
			'sheercold',
			'avalanche',
			'freezingglare',
			'coldsnap',
		];
		const freezeTwo = ['glaciate', 'freezeshock', 'iceburn', 'subzeroslammer'];
		const coolOne = [
			'surf',
			'muddywater',
			'sparklingaria',
			'waterpledge',
			'blizzard',
			'chillingwater',
			'hydropump',
			'sheercold',
		];
		const coolTwo = ['glaciate', 'waterspout', 'hydrovortex', 'oceanicoperetta', 'subzeroslammer'];
		if (this.terrain === 'coldeclipseterrain') {
			if (heatOne.includes(move.id) || heatTwo.includes(move.id)) {
				if (this.changeTerrain('rifteclipseterrain', source, move))
					this.battle.add('-message', 'The frozen dimension thawed into a Rift Eclipse!');
			}
			return;
		}
		const heat = heatTwo.includes(move.id) ? 2 : heatOne.includes(move.id) ? 1 : 0;
		const cold =
			this.terrain === 'infernaleclipseterrain' ?
				coolTwo.includes(move.id) ?
					2 :
					coolOne.includes(move.id) ?
						1 :
						0 :
				freezeTwo.includes(move.id) ?
					2 :
					freezeOne.includes(move.id) ?
						1 :
						0;
		if (!heat && !cold) return;
		const changes = this.terrainState.terrainChanges;
		if (this.terrain === 'infernaleclipseterrain') {
			const cooling = Math.max(0, (changes.get('eclipseCooling') || 0) + cold - heat);
			if (cooling >= 2) {
				if (this.changeTerrain('rifteclipseterrain', source, move))
					this.battle.add('-message', 'The infernal flames were extinguished!');
			} else {
				changes.set('eclipseCooling', cooling);
				this.battle.add('-message', `Infernal Eclipse cooling: ${cooling}/2.`);
			}
		} else {
			const temperature = (changes.get('eclipseTemperature') || 0) + heat - cold;
			if (Math.abs(temperature) >= 2) {
				const next = temperature > 0 ? 'infernaleclipseterrain' : 'coldeclipseterrain';
				if (this.changeTerrain(next, source, move))
					this.battle.add(
						'-message',
						temperature > 0 ?
							'The rift erupted into an Infernal Eclipse!' :
							'The rift froze into a Cold Eclipse!',
					);
			} else {
				changes.set('eclipseTemperature', temperature);
				this.battle.add(
					'-message',
					`Rift Eclipse: ${temperature < 0 ? 'Freezing' : 'Heat'} ${Math.abs(temperature)}/2.`,
				);
			}
		}
	}

	private extendedShiftDuration() {
		const { duration, permanent, zMoveExpired } = this.terrainState;
		if (zMoveExpired || permanent || !duration || duration <= 0 || duration >= 9999) return undefined;
		// 9999 is the permanent-field sentinel.
		return Math.min(duration + 2, 9998);
	}

	setTerrainDuration(duration: number | undefined, announce = true) {
		if (!announce) this.terrainState.publicDuration = false;
		const previous = this.terrainState.duration;
		const extendingPermanent =
			this.terrainState.permanent &&
			previous !== undefined &&
			duration !== undefined &&
			duration >= previous;
		this.terrainState.permanent = duration === undefined || duration >= 9999 || !!extendingPermanent;
		this.terrainState.duration = duration;
		if (announce && this.terrain) {
			const turns = this.terrainState.permanent ? 0 : duration;
			this.battle.add('-fieldstart', this.getTerrain().name, `[turns] ${turns}`, '[silent]');
		}
	}

	getAura() {
		return Auras[this.auraField];
	}

	isAura(id: string) {
		return this.auraField === toID(id);
	}

	isTerrainOrAura(id: string) {
		return this.isTerrain(id) || this.isAura(id);
	}

	canSupportAura(id: string, allowEmptyField = false) {
		if (
			(!this.terrain &&
				!allowEmptyField &&
				!['frozenaura', 'ashenaura', 'riftaura', 'hauntedaura', 'bewitchedaura'].includes(id)) ||
				this.terrain === id ||
				this.isFlowerGardenBase()
		)
			return false;
		if (
			['newworldterrain', 'underwaterterrain', 'midnightzoneterrain', 'dragonsdenterrain'].includes(
				this.terrain,
			)
		)
			return false;
		if (this.terrain === 'corrosivemistterrain' && id === 'mistyterrain') return false;
		return true;
	}

	setAura(
		id: string,
		turns: number,
		source: Pokemon | null = null,
		sourceEffect: Effect | null = null,
		preserveField = false,
	) {
		const aura = Auras[toID(id)];
		if (!sourceEffect) sourceEffect = this.battle.effect;
		const fromElectricMove =
			aura?.id === 'electricterrain' &&
			sourceEffect?.effectType === 'Move' &&
			['iondeluge', 'plasmafists'].includes(sourceEffect.id);
		// Same-Aura refreshes cannot launder move-created Aura provenance into a promotable Aura.
		const noTerrainPromotion =
			preserveField || fromElectricMove || (this.auraField === aura?.id && !!this.auraState.noTerrainPromotion);
		if (
			!this.aurasEnabled ||
			!aura ||
			!Number.isFinite(turns) ||
			turns < 1 ||
			!this.canSupportAura(aura.id, noTerrainPromotion)
		)
			return false;
		if (!source && this.battle.event?.target) source = this.battle.event.target;
		if (
			['frozenaura', 'ashenaura', 'riftaura', 'hauntedaura', 'bewitchedaura'].includes(aura.id) &&
			this.pulseBlockadeHolder(source, sourceEffect)
		)
			return false;
		const previousSource = this.auraState.sourceEffect?.id;
		// Forest Surge installs its companion Aura without promoting an older Grassy Aura over Forest.
		const forestCompanion =
			this.terrain === 'forestterrain' &&
			aura.id === 'grassyterrain' &&
			['forestsurge', 'grandrhythm'].includes(sourceEffect?.id || '');
		if (
			!['frozenaura', 'ashenaura', 'riftaura', 'hauntedaura', 'bewitchedaura'].includes(aura.id) &&
			!noTerrainPromotion &&
			!forestCompanion &&
			this.auraField === aura.id &&
			source &&
			sourceEffect?.id &&
			previousSource &&
			!['raindance', 'sunnyday'].includes(sourceEffect.id) &&
			sourceEffect.id !== previousSource &&
			this.promoteAura(source, sourceEffect)
		)
			return true;
		if (this.auraField) this.clearAura(false);
		this.auraField = toID(aura.id);
		this.auraTurns = Math.floor(turns);
		this.auraRoll = null;
		this.auraState = this.battle.initEffectState({
			id: 'terrainaura',
			source,
			sourceEffect,
			noTerrainPromotion,
		});
		this.battle.add('-fieldstart', aura.name, `[aura] ${this.auraTurns}`);
		this.refreshAuraAbilities();
		if (this.getPseudoWeather('gravity') && source) {
			this.promoteAura(source, sourceEffect || this.getPseudoWeather('gravity')!, true);
		}
		return true;
	}

	promoteAura(source: Pokemon, sourceEffect: Effect, gravity = false) {
		if (
			!this.auraField ||
			this.auraState.noTerrainPromotion ||
			['frozenaura', 'ashenaura', 'riftaura'].includes(this.auraField) ||
			(!gravity && ['hauntedaura', 'bewitchedaura'].includes(this.auraField))
		)
			return false;
		// Aura permission does not remove full-field replacement restrictions.
		if (
			this.isFlowerGardenBase() ||
			[
				'chessboardterrain',
				'glitchterrain',
				'bewitchedwoodsterrain',
				'newworldterrain',
				'underwaterterrain',
				'midnightzoneterrain',
				'dragonsdenterrain',
			].includes(this.terrain)
		)
			return false;
		if (this.terrain === 'hauntedterrain' && this.auraField !== 'rainbowterrain') return false;
		if (
			this.auraField === 'electricterrain' &&
			['factoryterrain', 'shortcircuitterrain'].includes(this.terrain)
		)
			return false;
		if (this.auraField === 'mistyterrain' && this.terrain === 'corrosivemistterrain') return false;
		const duration = source.hasItem('amplifieldrock') ? 8 : 5;
		const destination =
			this.auraField === 'hauntedaura' ?
				'hauntedterrain' :
				this.auraField === 'bewitchedaura' ?
					'bewitchedwoodsterrain' :
					this.auraField;
		const success = this.setFieldOrAura(destination, this.extendedShiftDuration() ?? duration, source, sourceEffect, true);
		if (success && this.auraField) this.clearAura();
		return success;
	}

	private developSeedAura(source: Pokemon, move: ActiveMove) {
		if (this.auraTurns < 1) return false;
		const frozen =
			this.isAura('frozenaura') &&
			['blizzard', 'glaciate', 'sheercold'].includes(move.id);
		const ashen =
			this.isAura('ashenaura') &&
			['infernalparade', 'eruption'].includes(move.id);
		const rift = this.isAura('riftaura') && move.id === 'riftopening';
		if ((!frozen && !ashen && !rift) || this.moveTransitionBlocked(source, move)) return false;
		// Match ordinary Aura conversion restrictions even where a direct field setter has exceptions.
		if (
			this.isFlowerGardenBase() ||
			[
				'chessboardterrain',
				'glitchterrain',
				'bewitchedwoodsterrain',
				'hauntedterrain',
				'newworldterrain',
				'underwaterterrain',
				'midnightzoneterrain',
				'dragonsdenterrain',
			].includes(this.terrain)
		)
			return false;
		if ((frozen || ashen) && !this.isEclipse()) {
			this.auraState.seedAttacks = (this.auraState.seedAttacks || 0) + 1;
			if (this.auraState.seedAttacks < 2) {
				this.battle.add(
					'-message',
					frozen ?
						'The Frozen Aura began to develop! (1/2)' :
						'The Ashen Aura began to develop! (1/2)',
				);
				return false;
			}
		}
		const aura = this.auraField,
			duration = this.extendedShiftDuration() ?? this.auraTurns;
		if (
			!this.setFieldOrAura(
				frozen ? 'coldeclipseterrain' : ashen ? 'infernaleclipseterrain' : 'rifteclipseterrain',
				duration,
				source,
				move,
				true,
			)
		)
			return false;
		if (this.auraField === aura) this.clearAura();
		this.battle.add(
			'-message',
			frozen ?
				'The Frozen Aura developed into Cold Eclipse!' :
				ashen ?
					'The Ashen Aura developed into Infernal Eclipse!' :
					'Rift Opening developed the Rift Aura into Rift Eclipse!',
		);
		return true;
	}

	clearAura(refresh = true) {
		const aura = this.getAura();
		if (!aura) return false;
		this.auraField = '' as ID;
		this.auraTurns = 0;
		this.auraRoll = null;
		this.battle.clearEffectState(this.auraState);
		this.battle.add('-fieldend', aura.name, '[aura]');
		this.battle.add('-message', aura.endMessage);
		if (refresh) this.refreshAuraAbilities();
		return true;
	}

	refreshAuraAbilities() {
		// Aura changes must not run the base field's seeds or entry effects.
		for (const pokemon of this.battle.getAllActive()) {
			for (const id of ['mimicry', 'quarkdrive']) {
				if (!pokemon.hasAbilityOrPassive(id)) continue;
				this.battle.singleEvent(
					'TerrainChange',
					this.battle.dex.abilities.get(id),
					pokemon.abilityState,
					pokemon,
				);
			}
		}
	}

	reconcileAura() {
		if (this.auraField && !this.canSupportAura(this.auraField, !!this.auraState.noTerrainPromotion))
			this.clearAura();
		else if (this.auraField)
			this.battle.add('-fieldstart', this.getAura().name, `[aura] ${this.auraTurns}`);
	}

	tickAura() {
		if (this.auraField && --this.auraTurns <= 0) this.clearAura();
	}

	setFieldOrAura(
		status: string | Effect,
		duration: number,
		source: Pokemon | null = null,
		sourceEffect: Effect | null = null,
		ignoreAuras = false,
	) {
		const id = toID(typeof status === 'string' ? status : status.id);
		if (this.aurasEnabled && Auras[id] && duration > 0 && this.terrain && !ignoreAuras) {
			return this.setAura(id, duration, source, sourceEffect);
		}
		const success = this.setTerrain(status, source, sourceEffect, false, true);
		if (success) this.setTerrainDuration(duration > 0 ? duration : 9999);
		return success;
	}

	/** Only type-wide bonuses shared with an Aura belong in the overlap calculation. */
	baseAuraTypeBoost(move: ActiveMove, source: Pokemon, target: Pokemon) {
		if (adaptiveEnvironment(target, 'fields')) return 1;
		const type = move.type;
		if (
			type === 'Ice' &&
			['icyterrain', 'snowymountainterrain', 'snowyterrain'].includes(this.terrain)
		)
			return 1.5;
		if (type === 'Ice' && this.terrain === 'coldeclipseterrain') return 1.2;
		if (
			type === 'Fire' &&
			['burningterrain', 'volcanicterrain', 'infernaleclipseterrain'].includes(this.terrain)
		)
			return 1.5;
		if (
			type === 'Dark' &&
			['coldeclipseterrain', 'rifteclipseterrain', 'infernaleclipseterrain'].includes(this.terrain)
		)
			return 1.5;
		if (type === 'Ghost' && this.terrain === 'rifteclipseterrain') return 1.2;
		if (type === 'Ghost' && this.terrain === 'hauntedterrain') return 1.5;
		if (type === 'Dark' && this.terrain === 'bewitchedwoodsterrain') return 1.3;
		if (
			move.id === 'deiludicium' &&
			this.isTerrain('rainbowterrain') &&
			type === 'Normal' &&
			move.category === 'Special'
		)
			return 1.5;
		if (this.terrain === 'bewitchedwoodsterrain' && ['Fairy', 'Grass'].includes(type)) return 1.5;
		if (this.terrain === 'glitchterrain' && type === 'Psychic') return 1.2;
		if (this.terrain === 'factoryterrain' && type === 'Electric') return 1.2;
		if (this.terrain === 'fairytaleterrain' && type === 'Fairy') return 1.5;
		if (this.terrain === 'forestterrain' && type === 'Grass') return 1.5;
		if (this.terrain === 'swampterrain' && type === 'Grass') return 1.3;
		if (this.terrain === 'holyterrain') {
			if (['Fairy', 'Normal'].includes(type) && move.category === 'Special') return 1.5;
			if (type === 'Psychic') return 1.2;
		}
		if (this.terrain === 'starlightarenaterrain' && !this.weather) {
			if (type === 'Psychic' || type === 'Dark') return 1.5;
			if (type === 'Fairy') return 1.3;
		}
		if (type === 'Electric' && target.isGrounded()) {
			if (this.terrain === 'watersurfaceterrain') return 1.5;
			if (this.terrain === 'murkwatersurfaceterrain') return 5325 / 4096;
		}
		return 1;
	}

	auraPowerMultiplier(source: Pokemon, target: Pokemon, move: ActiveMove) {
		if (this.isAura('hauntedaura') || this.isAura('bewitchedaura')) {
			const haunted = this.isAura('hauntedaura');
			if (this.isTerrain(haunted ? 'hauntedterrain' : 'bewitchedwoodsterrain')) return 1;
			if (
				(move.types || [move.type]).some(type =>
					(haunted ? ['Ghost'] : ['Psychic', 'Fairy']).includes(type),
				)
			) {
				this.battle.add('-message', this.getAura().typeMessage);
				return 1.2;
			}
			return 1;
		}
		const aura = this.getAura();
		if (!aura || move.category === 'Status') return 1;
		let multiplier = aura.damageMultipliers[move.id] || 1;
		// The matching field already applies Dei Ludicium's named Rainbow boost.
		if (
			move.id === 'deiludicium' &&
			this.isAura('rainbowterrain') &&
			this.isTerrain('rainbowterrain')
		)
			multiplier = 1;
		if (this.isAura('frozenaura') && !adaptiveEnvironment(target, 'fields')) {
			let shared = 1;
			if (
				['icyterrain', 'snowymountainterrain', 'coldeclipseterrain'].includes(this.terrain) &&
				move.id === 'bittermalice'
			)
				shared = 1.5;
			if (['icyterrain', 'snowyterrain'].includes(this.terrain) && move.id === 'chillingwater')
				shared = 2;
			if (this.terrain === 'coldeclipseterrain') {
				if (
					[
						'fierywrath',
						'freezingglare',
						'lashout',
						'outrage',
						'ragingfury',
						'rage',
						'roaroftime',
						'stompingtantrum',
						'thrash',
						'bittermalice',
					].includes(move.id)
				)
					shared = 1.5;
			}
			if (shared > 1) multiplier = Math.max(shared, multiplier) / shared;
		}
		const announceBoost = (message: string) => {
			if (aura.id === 'frozenaura') {
				if (move.frozenAuraAnnounced) return;
				move.frozenAuraAnnounced = true;
			}
			this.battle.add('-message', message);
		};
		if (multiplier !== 1) announceBoost(aura.moveMessages[move.id] || aura.typeMessage);
		const types = move.types || [move.type];
		const grounded = source.canBenefitFromTerrain() && !source.isSemiInvulnerable();
		const typeAllowed =
			aura.typeCondition === 'none' ||
			(aura.typeCondition === 'special' ? move.category === 'Special' : grounded);
		if (
			!typeAllowed ||
			(this.auraField === 'electricterrain' && this.terrain === 'shortcircuitterrain')
		)
			return multiplier;
		for (const [type, boost] of Object.entries(aura.typeMultipliers)) {
			if (!types.includes(type)) continue;
			if (this.isAura('riftaura') && type === 'Fairy') {
				// Share the stronger Fairy penalty; Adaptive Cycle can ignore the base
				// field's reduction, but the independent Aura still applies its own.
				const basePenalty = adaptiveEnvironment(source, 'fields') ?
					1 :
					this.terrain === 'rifteclipseterrain' ?
						0.5 :
						this.terrain === 'infernaleclipseterrain' && move.id !== 'spiritbreak' ?
							0.5 :
							1;
				multiplier *= Math.min(basePenalty, boost) / basePenalty;
				this.battle.add('-message', aura.typeMessage);
				continue;
			}
			let baseBoost = move.type === type ? this.baseAuraTypeBoost(move, source, target) : 1;
			// Infernal Eclipse also boosts added Fire effectiveness types; Ashen Aura shares that type bonus.
			if (this.isAura('ashenaura') && type === 'Fire')
				baseBoost = this.baseAuraTypeBoost({ ...move, type: 'Fire' }, source, target);
			// Cold Eclipse likewise boosts added Ice typing, so Frozen Aura must share that bonus.
			if (this.isAura('frozenaura') && this.terrain === 'coldeclipseterrain' && type === 'Ice') {
				baseBoost = this.baseAuraTypeBoost({ ...move, type: 'Ice' }, source, target);
			}
			if (
				this.isAura('riftaura') &&
				['coldeclipseterrain', 'rifteclipseterrain', 'infernaleclipseterrain'].includes(
					this.terrain,
				)
			) {
				baseBoost = this.baseAuraTypeBoost({ ...move, type }, source, target);
			}
			const overlapFloor = this.isAura('riftaura') ? 1 : 1.5;
			multiplier *=
				baseBoost > 1 && boost > 1 ? Math.max(overlapFloor, baseBoost, boost) / baseBoost : boost;
			announceBoost(aura.typeMessage);
		}
		return multiplier;
	}

	toJSON(): AnyObject {
		return State.serializeField(this);
	}

	// In the current ruleset Snow is Hail. Normalize weather only, leaving the move and Snowy Field intact.
	private resolveWeather(status: string | Effect) {
		const id = toID(status);
		if (this.battle.gen === 9 && (id === 'snow' || id === 'snowscape')) {
			return this.battle.dex.conditions.get('hail');
		}
		return this.battle.dex.conditions.get(status);
	}

	setWeather(
		status: string | Condition,
		source: Pokemon | 'debug' | null = null,
		sourceEffect: Effect | null = null,
	) {
		status = this.resolveWeather(status);
		if (this.terrain === 'skyterrain' &&
			this.battle.getAllActive().some(p => p.hp && p.hasAbilityOrPassive('cloudnine'))) return false;
		if (this.terrain === 'volcanictopterrain' && ['hail', 'snow', 'snowscape'].includes(status.id)) {
			this.battle.add('-message', status.id === 'hail' ? 'The hail melted away!' : 'The snow melted away!');
			return false;
		}
		if (this.terrain === 'dragonsdenterrain' && ['hail', 'snow', 'snowscape'].includes(status.id)) {
			this.battle.add('-message', 'The ice melted in the heat!');
			return false;
		}
		if (
			this.terrain === 'infernaleclipseterrain' &&
			['raindance', 'primordialsea', 'hail'].includes(status.id)
		) {
			this.battle.add('-message', 'The infernal heat consumed the rain or hail!');
			return false;
		}
		if (!sourceEffect && this.battle.effect) sourceEffect = this.battle.effect;
		if (!source && this.battle.event?.target) source = this.battle.event.target;
		if (source === 'debug') source = this.battle.sides[0].active[0];

		if (this.weather === status.id) {
			if (sourceEffect && sourceEffect.effectType === 'Ability') {
				if (this.battle.gen > 5 || this.weatherState.duration === 0) {
					return false;
				}
			} else if (this.battle.gen > 2 || status.id === 'sandstorm') {
				return false;
			}
		}
		if (this.isTerrain('midnightzoneterrain')) {
			this.battle.add('-message', "You're too deep to notice the weather!");
			return false;
		}
		if (this.isTerrain('underwaterterrain') || this.isTerrain('newworldterrain')) {
			this.battle.add(
				'-message',
				'The weather was annihilated by the crushing weight of the field!',
			);
			return false;
		}
		// Automatic field weather has no Pokemon source, but must still consult
		// active abilities such as Desolate Land before replacing their weather.
		const weatherTarget = source || this.battle.getAllActive()[0] || this.battle;
		const result = this.battle.runEvent('SetWeather', weatherTarget, source, status);
		if (!result) {
			if (result === false && source) {
				if ((sourceEffect as Move)?.weather) {
					this.battle.add('-fail', source, sourceEffect, '[from] ' + this.weather);
				} else if (sourceEffect && sourceEffect.effectType === 'Ability') {
					this.battle.add('-ability', source, sourceEffect, '[from] ' + this.weather, '[fail]');
				}
			}
			return null;
		}
		const prevWeather = this.weather;
		const prevWeatherState = this.weatherState;
		this.weather = status.id;
		this.weatherState = this.battle.initEffectState({ id: status.id, previousWeather: prevWeather });
		if (source) {
			this.weatherState.source = source;
			this.weatherState.sourceSlot = source.getSlot();
		}
		if (status.duration) {
			this.weatherState.duration = status.duration;
		}
		if (status.durationCallback) {
			this.weatherState.duration = status.durationCallback.call(
				this.battle,
				source!,
				source!,
				sourceEffect,
			);
		}
		if (
			!this.battle.singleEvent('FieldStart', status, this.weatherState, this, source, sourceEffect)
		) {
			this.weather = prevWeather;
			this.weatherState = prevWeatherState;
			return false;
		}
		this.battle.eachEvent('WeatherChange', sourceEffect);
		if (['raindance', 'primordialsea'].includes(status.id) && this.terrainState.gardenBurnStage) {
			this.douseFlowerGarden(source || undefined);
		}
		if (this.isAura('frozenaura') && this.weather !== 'hail') this.auraState.hailTurns = 0;
		return true;
	}

	/** Pressure releases count as weather setters, independently of the attack that triggered them. */
	setPressureWeather(status: string, source: Pokemon, effect: Effect) {
		const started = this.setWeather(status, source, effect);
		if (started && (status === 'sunnyday' || status === 'raindance')) {
			// Check after weather starts so rain can restore a burning garden first.
			this.growFlowerGarden(source, effect);
		}
		return started;
	}

	changeWeather(
		status: string | Effect,
		source: Pokemon | 'debug' | null = null,
		sourceEffect: Effect | null = null,
	) {
		status = this.resolveWeather(status);
		if (this.terrain === 'volcanictopterrain' && status.id === 'hail') {
			this.battle.add('-message', 'The hail melted away!');
			return false;
		}
		if (this.terrain === 'dragonsdenterrain' && ['hail', 'snow', 'snowscape'].includes(status.id)) {
			this.battle.add('-message', 'The ice melted in the heat!');
			return false;
		}
		if (
			this.terrain === 'infernaleclipseterrain' &&
			['raindance', 'primordialsea', 'hail'].includes(status.id)
		) {
			this.battle.add('-message', 'The infernal heat consumed the rain or hail!');
			return false;
		}
		if (!sourceEffect && this.battle.effect) sourceEffect = this.battle.effect;
		if (this.weather === status.id) {
			return false;
		}
		// const prevWeather = this.weather;
		const prevWeatherState = this.weatherState;
		this.weather = status.id;
		this.weatherState = this.battle.initEffectState({
			id: status.id,
			origin: sourceEffect,
			turn: this.battle.turn,
			prevWeather: prevWeatherState.id,
			duration: prevWeatherState.duration,
		});
		this.battle.singleEvent('FieldStart', status, this.weatherState, this, source, sourceEffect);
		this.battle.add('-fieldstart', status.name);
		if (this.isAura('frozenaura') && this.weather !== 'hail') this.auraState.hailTurns = 0;
		this.battle.eachEvent('WeatherChange', sourceEffect);
	}

	clearWeather() {
		if (!this.weather) return false;
		const prevWeather = this.getWeather();
		this.battle.singleEvent('FieldEnd', prevWeather, this.weatherState, this);
		this.weather = '';
		if (this.isAura('frozenaura')) this.auraState.hailTurns = 0;
		this.battle.clearEffectState(this.weatherState);
		this.battle.eachEvent('WeatherChange');
		this.restoreFormatHail();
		return true;
	}

	restoreFormatHail() {
		const terrain = this.getFormatHailTerrain();
		if (terrain && this.weather !== 'hail') {
			if (this.setWeather('hail')) {
				this.weatherState.fieldStartedTerrain = terrain;
				if (terrain === 'fairytaleterrain') (this.battle as any).adriennFairyTaleHailStarted = true;
			}
		}
	}

	getFormatHailTerrain() {
		if (this.terrain === 'coldeclipseterrain' && this.terrainState.startingField)
			return 'coldeclipseterrain';
		if (
			this.battle.format.terrain === 'adriennterrain' &&
			this.terrain === 'fairytaleterrain' &&
			!(this.battle as any).adriennFairyTaleHailStarted
		) {
			return 'fairytaleterrain';
		}
		return '';
	}

	clearFieldStartedWeather(previousTerrain?: ID) {
		if (!previousTerrain || !this.weather) return;
		if (this.weatherState.fieldStartedTerrain !== previousTerrain) return;
		if (this.terrain === previousTerrain) return;
		this.clearWeather();
	}

	startFieldWeather(weather: string | Condition, terrain: ID) {
		if (this.setWeather(weather)) {
			this.weatherState.fieldStartedTerrain = terrain;
		}
	}

	effectiveWeather() {
		if (this.suppressingWeather()) return '';
		return this.weather;
	}

	suppressingWeather() {
		for (const side of this.battle.sides) {
			for (const pokemon of side.active) {
				if (!pokemon || pokemon.fainted) continue;
				if (pokemon.getPassives().includes('airlock')) return true;
				if (pokemon.ignoringAbility() || pokemon.abilityState.ending) continue;
				const ability = pokemon.getAbility();
				if (ability.suppressWeather) return true;
				if (ability.id === 'rkssystem' && pokemon.hasAbilityOrPassive('airlock')) return true;
				if (
					['perfectforesight'].includes(ability.id) &&
					pokemon.m.perfectForesightAbility &&
					!pokemon.m.perfectForesightAbilityState?.ending &&
					this.battle.dex.abilities.get(pokemon.m.perfectForesightAbility).suppressWeather
				)
					return true;
			}
		}
		return false;
	}

	isWeather(weather: string | string[]) {
		const ourWeather = this.effectiveWeather();
		if (!Array.isArray(weather)) {
			return ourWeather === toID(weather);
		}
		return weather.map(toID).includes(ourWeather);
	}

	getWeather() {
		return this.battle.dex.conditions.getByID(this.weather);
	}

	createBaseTerrainState(id: string, startingField = false) {
		// Restoring an underlying field must not replay its entry effects.
		return this.battle.initEffectState({
			id,
			startingField,
			permanent: true,
			terrain_type: 'Base',
			terrainChanges: new Map<string, number>(),
			turn: this.battle.turn,
			duration: 9999,
			durationUpdatedTurn: Math.max(0, this.battle.turn - 1),
			...(id === 'wastelandterrain' ?
				{ toxicspikes: [], spikes: [], stickyweb: [], stealthrock: [] } :
				{}),
		});
	}

	startTerrain(status: string | Effect) {
		if (this.isFlowerGardenBase()) return;
		status = this.battle.dex.conditions.get(status);
		this.terrain = status.id;
		this.terrainState = this.createBaseTerrainState(status.id, true);
		this.terrainStack.unshift(this.terrainState);
		this.battle.singleEvent('FieldStart', status, this.terrainState, this);
		this.reconcileAura();
		this.battle.eachEvent('TerrainChange');
		this.restoreFormatHail();
	}

	/** Read-only lock check for power granted by a Cave/Icy move transition. */
	moveTransitionBlocked(source: Pokemon, move: ActiveMove) {
		return (
			this.neutralizingTerrainEffects() ||
			!!this.pulseBlockadeHolder(source, move) ||
			this.badSeedsLocksField()
		);
	}

	badSeedsLocksField() {
		const ability =
			this.terrain === 'coldeclipseterrain' ?
				'badseeds' :
				this.terrain === 'infernaleclipseterrain' ?
					'ashenseeds' :
					'';
		return (
			!!ability &&
			this.battle.getAllActive().some(p => p.hp > 0 && p.isActive && p.hasAbility(ability))
		);
	}

	private pulseBlockadeHolder(source: Pokemon | 'debug' | null, sourceEffect: Effect | null) {
		for (const pokemon of this.battle.getAllActive()) {
			if (
				!pokemon.hp ||
				!pokemon.isActive ||
				!pokemon.hasAbilityOrPassive('pulseblockade') ||
				this.battle.suppressingAbility(pokemon)
			)
				continue;
			if (pokemon === source && sourceEffect?.id === 'pulseblockade') continue;
			return pokemon;
		}
		return null;
	}

	applyIcySpikesDamage(pokemon: Pokemon) {
		if (
			this.terrain !== 'icyterrain' ||
			!pokemon.isGrounded() ||
			pokemon.hasAbilityOrPassive('magicguard')
		)
			return false;
		const layers = Math.min(pokemon.side.sideConditions.spikes?.layers ?? 0, 3);
		const damageFractions = [1 / 8, 1 / 8, 1 / 6, 1 / 4];
		const damage = pokemon.maxhp * damageFractions[layers];
		this.battle.add('-message', `${pokemon.name} was hurt by icy Spikes!`);
		return this.battle.damage(damage, pokemon, pokemon, this.battle.effect);
	}

	canSetTerrain(
		status: string | Effect,
		source: Pokemon | 'debug' | null = null,
		sourceEffect: Effect | null = null,
	) {
		if (this.badSeedsLocksField()) return false;
		if (this.isFlowerGardenBase()) return false;
		status = this.battle.dex.conditions.get(status);
		if (!sourceEffect && this.battle.effect) sourceEffect = this.battle.effect;
		if (!source && this.battle.event?.target) source = this.battle.event.target;
		if (source === 'debug') source = this.battle.sides[0].active[0];
		if (!source) throw new Error(`setting terrain without a source`);
		if (this.terrain === status.id) return false;
		if (
			!(this.aurasEnabled && this.terrain && Auras[status.id]) &&
			this.pulseBlockadeHolder(source, sourceEffect)
		)
			return false;
		if (
			this.isTerrain(['underwaterterrain', 'midnightzoneterrain']) ||
			this.isTerrain('newworldterrain') ||
			this.isTerrain('dragonsdenterrain')
		) {
			this.battle.add(
				'-message',
				'The new field was annihilated by the crushing weight of the existing one!',
			);
			return false;
		}
		const hauntedBlockedTerrains = [
			'electricterrain',
			'grassyterrain',
			'mistyterrain',
			'psychicterrain',
			'coldeclipseterrain',
		];
		if (
			this.terrain === 'hauntedterrain' &&
			hauntedBlockedTerrains.includes(status.id) &&
			!Auras[status.id]
		) {
			this.battle.add('-message', 'The evil spirits prevent the new field from forming!');
			return false;
		}
		return true;
	}

	neutralizeTerrainChange() {
		const neutralizer = this.battle
			.getAllActive()
			.find(
				pokemon =>
					pokemon?.isActive && !pokemon.fainted && pokemon.hasAbilityOrPassive('neutralization'),
			);
		if (!neutralizer) return false;
		this.battle.add('-message', `${neutralizer.side.name}'s Pokemon neutralizes the field change`);
		this.terrainState.observedFieldLock = neutralizer;
		return true;
	}

	neutralizingTerrainEffects() {
		return this.battle
			.getAllActive()
			.some(
				pokemon =>
					pokemon?.isActive && !pokemon.fainted && pokemon.hasAbilityOrPassive('neutralization'),
			);
	}

	neutralizingTerrainEffectsExcept(excluded: Pokemon) {
		return this.battle
			.getAllActive()
			.some(
				pokemon =>
					pokemon !== excluded &&
					pokemon?.isActive &&
					!pokemon.fainted &&
					pokemon.hasAbilityOrPassive('neutralization'),
			);
	}

	releaseNeutralizedTerrain(excluded: Pokemon) {
		if (!this.terrain || !this.terrainState.neutralizationHeldExpired) return false;
		if (this.neutralizingTerrainEffectsExcept(excluded)) return false;
		return this.clearTerrain('neutralization');
	}

	canBypassNeutralizationForTerrainChange(statusid: ID) {
		const waterDepthTerrains = ['watersurfaceterrain', 'underwaterterrain', 'midnightzoneterrain'];
		if (waterDepthTerrains.includes(this.terrain) && waterDepthTerrains.includes(statusid))
			return true;
		if (statusid === 'bewitchedwoodsterrain') return true;
		return false;
	}

	applyGravityTerrainChange(source: Pokemon, sourceEffect: Effect) {
		if (this.isTerrain('skyterrain')) {
			if (!this.changeTerrain('mountainterrain', source, sourceEffect)) return false;
			this.setTerrainDuration(undefined);
			this.battle.add('-message', 'The battle has been brought down to the mountains!');
			return true;
		}
		if (this.isTerrain('newworldterrain')) return false;
		if (this.isTerrain('watersurfaceterrain')) {
			this.battle.add('-message', 'The battle sank into the depths!');
			return this.changeTerrain('underwaterterrain', source, sourceEffect);
		}
		if (this.isTerrain('underwaterterrain')) {
			return this.changeTerrain('midnightzoneterrain', source, sourceEffect);
		}
		if (this.isTerrain('corrosivemistterrain')) {
			return this.changeTerrain('corrosiveterrain', source, sourceEffect);
		}
		if (
			sourceEffect &&
			['gravity', 'lunarorbit', 'gravitywell', 'gmaxgravitas'].includes(sourceEffect.id) &&
			this.auraField
		) {
			return this.promoteAura(source, sourceEffect, true);
		}
		return false;
	}

	setTerrain(
		status: string | Effect,
		source: Pokemon | 'debug' | null = null,
		sourceEffect: Effect | null = null,
		ignoreNeutralization = false,
		ignoreAuras = false,
	) {
		if (this.badSeedsLocksField()) return false;
		const gardenSource = source && source !== 'debug' ? source : this.battle.event?.target;
		const gardenEffect = sourceEffect || this.battle.effect;
		if (
			this.flowerGardenStage() &&
			['grassyterrain', 'forestterrain'].includes(toID(status)) &&
			gardenSource &&
			['grassyterrain', 'grassysurge', 'seedsower', 'forestsurge'].includes(gardenEffect?.id)
		) {
			if (this.pulseBlockadeHolder(gardenSource, gardenEffect)) return false;
			// Move growth is applied after successful execution; entry abilities grow after SwitchIn.
			if (gardenEffect.id === 'seedsower') this.growFlowerGarden(gardenSource, gardenEffect);
			return true;
		}
		if (this.isFlowerGardenBase()) {
			this.battle.add('-message', 'The Flower Garden prevents a new field from being generated!');
			return false;
		}
		status = this.battle.dex.conditions.get(status);
		if (!sourceEffect && this.battle.effect) sourceEffect = this.battle.effect;
		if (!source && this.battle.event?.target) source = this.battle.event.target;
		if (source === 'debug') source = this.battle.sides[0].active[0];
		if (!source) throw new Error(`setting terrain without a source`);
		if (this.terrain === status.id) return false;
		// Pledge rainbows and terrain-setting Z-Moves replace the base field.
		// Rainbow Auras are reserved for transitions between rain and sunlight.
		if (
			['stokedsparksurfer', 'bloomdoom', 'genesissupernova'].includes(sourceEffect?.id || '') ||
			(status.id === 'rainbowterrain' && !['raindance', 'sunnyday'].includes(sourceEffect?.id || ''))
		) {
			ignoreAuras = true;
		}
		if (this.aurasEnabled && this.terrain && Auras[status.id] && !ignoreAuras) {
			const duration = status.durationCallback ?
				status.durationCallback.call(this.battle, source, source, sourceEffect) :
				status.duration;
			if (duration && duration < 9999)
				return this.setAura(status.id, duration, source, sourceEffect);
		}
		const blockade = this.pulseBlockadeHolder(source, sourceEffect);
		if (blockade) {
			this.battle.add('-activate', blockade, 'ability: Pulse Blockade');
			return false;
		}
		if (this.terrain === 'chessboardterrain') {
			this.battle.add('-message', 'The chessboard prevents a new field from being generated!');
			return false;
		}
		if (this.terrain === 'glitchterrain') {
			this.battle.add('-message', 'The glitch prevents a new field from being generated!');
			return false;
		}
		const bewitchedBlockedTerrains = [
			'electricterrain',
			'grassyterrain',
			'psychicterrain',
			'mistyterrain',
			'forestterrain',
			'rainbowterrain',
			'coldeclipseterrain',
		];
		if (this.terrain === 'bewitchedwoodsterrain' && bewitchedBlockedTerrains.includes(status.id)) {
			this.battle.add('-message', 'The fields magic prevents it');
			return false;
		}
		const hauntedBlockedTerrains = [
			'electricterrain',
			'grassyterrain',
			'mistyterrain',
			'psychicterrain',
			'coldeclipseterrain',
		];
		if (this.terrain === 'hauntedterrain' && hauntedBlockedTerrains.includes(status.id)) {
			this.battle.add('-message', 'The evil spirits prevent the new field from forming!');
			return false;
		}
		if (ignoreNeutralization) {
			if (this.neutralizingTerrainEffects())
				this.battle.add('-message', 'you cant neutralize this evil spirit');
		} else if (this.neutralizeTerrainChange()) {
			return false;
		}
		if (
			this.isTerrain([
				'underwaterterrain',
				'midnightzoneterrain',
				'newworldterrain',
				'dragonsdenterrain',
			])
		) {
			this.battle.add(
				'-message',
				'The new field was annihilated by the crushing weight of the existing one!',
			);
			return false;
		}
		if (status.id === 'mistyterrain' && this.terrain === 'corrosivemistterrain') {
			this.battle.add('-message', 'The additional mist also became toxic!');
			return false;
		}
		let new_terrain_type = '';

		const core_terrains = ['mistyterrain', 'psychicterrain', 'grassyterrain', 'electricterrain'];
		if (core_terrains.includes(status.id)) {
			new_terrain_type = 'Core';
		}
		if (
			status.id === 'rainbowterrain' &&
			(sourceEffect?.id === 'raindance' || sourceEffect?.id === 'sunnyday')
		) {
			new_terrain_type = 'Temp';
		}
		// Preserve suspended-field counters when placing an overlay.
		const prevTerrain = this.terrain;
		const prevTerrainState = this.terrainState;
		this.terrain = status.id;
		this.terrainState = this.battle.initEffectState({
			id: status.id,
			terrain_type: new_terrain_type,
			origin: sourceEffect,
			...(status.id === 'icyterrain' && prevTerrain ? { underlyingTerrain: prevTerrain } : {}),
			...([
				'dragonsdenterrain',
				'fairytaleterrain',
				'crystalcavernterrain',
				'darkcrystalcavernterrain',
				'burningterrain',
				'swampterrain',
			].includes(status.id) && prevTerrain ?
				{ previousTerrainState: prevTerrainState } :
				{}),
			source,
			sourceSlot: source.getSlot(),
			terrainChanges: new Map<string, number>(),
			turn: this.battle.turn,
			duration: status.duration,
			durationUpdatedTurn: Math.max(0, this.battle.turn - 1),
			permanent: status.duration === undefined || status.duration >= 9999,
		});
		if (status.durationCallback) {
			this.setTerrainDuration(
				status.durationCallback.call(this.battle, source, source, sourceEffect),
				false,
			);
		}
		if (
			!this.battle.singleEvent('FieldStart', status, this.terrainState, this, source, sourceEffect)
		) {
			this.terrain = prevTerrain;
			this.terrainState = prevTerrainState;
			return false;
		}
		if (prevTerrainState.terrain_type === 'Temp' && !prevTerrainState.baseFieldTransition) {
			this.terrainStack.shift();
		}
		this.terrainStack.unshift(this.terrainState);
		this.clearDepartedWaterFieldEffects(prevTerrain);
		this.reconcileAura();
		this.battle.eachEvent('TerrainChange', sourceEffect);
		this.clearWaterHazards();
		this.clearFieldStartedWeather(prevTerrain);
		this.restoreFormatHail();
		return true;
	}

	private tyrantMaintainsDen() {
		return (
			this.terrain === 'dragonsdenterrain' &&
			this.battle.getAllActive().some(p => p.hp && p.hasAbilityOrPassive('tyrantdomain'))
		);
	}

	changeTerrain(
		status: string | Effect,
		source: Pokemon | 'debug' | null = null,
		sourceEffect: Effect | null = null,
		gardenTransition = false,
	) {
		if (this.badSeedsLocksField()) return false;
		status = this.battle.dex.conditions.get(status);
		if (this.tyrantMaintainsDen()) return false;
		if (this.isFlowerGardenBase() && !gardenTransition) return false;
		if (this.terrain === 'midnightzoneterrain' && status.id !== 'underwaterterrain') return false;
		if (!sourceEffect && this.battle.effect) sourceEffect = this.battle.effect;
		if (this.terrain === status.id) {
			return false;
		}
		const blockade = this.pulseBlockadeHolder(source, sourceEffect);
		if (blockade) {
			this.battle.add('-activate', blockade, 'ability: Pulse Blockade');
			return false;
		}
		if (this.terrain === 'chessboardterrain') {
			this.battle.add('-message', 'The chessboard prevents a new field from being generated!');
			return false;
		}
		if (this.terrain === 'glitchterrain') {
			this.battle.add('-message', 'The glitch prevents a new field from being generated!');
			return false;
		}
		const bewitchedBlockedTerrains = [
			'electricterrain',
			'grassyterrain',
			'psychicterrain',
			'mistyterrain',
			'forestterrain',
			'rainbowterrain',
			'coldeclipseterrain',
		];
		if (this.terrain === 'bewitchedwoodsterrain' && bewitchedBlockedTerrains.includes(status.id)) {
			this.battle.add('-message', 'The fields magic prevents it');
			return false;
		}
		const hauntedBlockedTerrains = [
			'electricterrain',
			'grassyterrain',
			'mistyterrain',
			'psychicterrain',
			'coldeclipseterrain',
		];
		if (this.terrain === 'hauntedterrain' && hauntedBlockedTerrains.includes(status.id)) {
			this.battle.add('-message', 'The evil spirits prevent the new field from forming!');
			return false;
		}
		if (!this.canBypassNeutralizationForTerrainChange(status.id) && this.neutralizeTerrainChange())
			return false;
		// Keep one field lifetime. The numbered IDs select stage effects and legacy replay artwork.
		if (gardenTransition && this.flowerGardenStage() && /^flowergarden[1-5]$/.test(status.id)) {
			this.terrain = this.terrainState.id = status.id;
			const { permanent, duration, durationUpdatedTurn, publicDuration } = this.terrainState;
			this.battle.add(
				'-fieldstart', status.name,
				...(!permanent && duration && publicDuration !== false ? [`[turns] ${duration}`] : []),
				...(durationUpdatedTurn === this.battle.turn ? ['[ticked]'] : []),
				'[silent]',
			);
			return true;
		}
		const prevTerrain = this.terrain;
		const prevTerrainState = this.terrainState;
		const mistBallOverlay =
			prevTerrain === 'dragonsdenterrain' &&
			status.id === 'fairytaleterrain' &&
			sourceEffect?.id === 'mistball';
		const shiftedDuration = this.extendedShiftDuration();
		const gravityOverlay = prevTerrain === 'newworldterrain' &&
			status.id === 'starlightarenaterrain' && sourceEffect?.id === 'gravity';
		const eclipseTransition = this.isEclipse() || !!prevTerrainState.purifiedEclipse;
		const zMoveTerrain = !!prevTerrainState.zMoveTerrain;
		const gardenBase = this.isFlowerGardenBase();
		const riftGardenTransition =
			!!prevTerrainState.riftGarden &&
			gardenTransition &&
			(/^flowergarden[1-5]$/.test(status.id) || status.id === 'burningterrain');
		// Preserve the field actually frozen, even when older history remains below it.
		const underlyingTerrain = status.id === 'icyterrain' ? this.terrain : undefined;
		this.terrain = status.id;
		this.terrainState = this.battle.initEffectState({
			id: status.id,
			terrainChanges: new Map<string, number>(),
			terrain_type: prevTerrainState.terrain_type,
			// Natural transitions keep their base-field identity even when timed (Mist Ball).
			baseFieldTransition:
				prevTerrainState.terrain_type === 'Base' || !!prevTerrainState.baseFieldTransition,
			origin: sourceEffect,
			duration: prevTerrainState.zMoveExpired ?
				1 :
				shiftedDuration ?? prevTerrainState.duration,
			durationUpdatedTurn: prevTerrainState.durationUpdatedTurn ?? this.battle.turn - 1,
			permanent: !prevTerrainState.zMoveExpired && !!prevTerrainState.permanent,
			turn: this.battle.turn,
			prevTerrain: prevTerrainState.id,
			...(([
				'dragonsdenterrain',
				'fairytaleterrain',
				'crystalcavernterrain',
				'darkcrystalcavernterrain',
				'burningterrain',
				'swampterrain',
			].includes(status.id) && prevTerrain) || gravityOverlay ?
				{ previousTerrainState: prevTerrainState } :
				{}),
			gardenBase,
			...(riftGardenTransition ? { riftGarden: true } : {}),
			...(prevTerrainState.purifiedEclipse ? { purifiedEclipse: true } : {}),
			...(gardenTransition && status.id === 'burningterrain' ?
				{
					gardenBurnStage: Number(prevTerrain.slice(-1)),
					gardenBurnTurns: 0,
				} :
				{}),
			...(underlyingTerrain ? { underlyingTerrain } : {}),
		});
		if (mistBallOverlay) {
			Object.assign(this.terrainState, {
				terrain_type: 'Temp',
				permanent: false,
				duration: shiftedDuration ?? (source && source !== 'debug' && source.hasItem('amplifieldrock') ? 8 : 5),
				durationUpdatedTurn: this.battle.turn - 1,
			});
		} else if (zMoveTerrain) {
			this.terrainState.zMoveTerrain = true;
			this.terrainState.zMoveExpired = !!prevTerrainState.zMoveExpired;
		}
		// Changes need the same initialization as newly set fields: weather cleanup,
		// per-field counters, entry effects, and rejection checks live in FieldStart.
		if (
			!this.battle.singleEvent('FieldStart', status, this.terrainState, this, source, sourceEffect)
		) {
			this.terrain = prevTerrain;
			this.terrainState = prevTerrainState;
			return false;
		}
		// Rift Garden stages share one lifetime instead of stacking obsolete stages.
		if (mistBallOverlay) this.setTerrainDuration(this.terrainState.duration);
		if (
			!mistBallOverlay &&
			(prevTerrainState.terrain_type === 'Base' || prevTerrainState.riftGarden || gardenTransition || eclipseTransition)
		) {
			this.terrainStack[0] = this.terrainState;
		} else {
			this.terrainStack.unshift(this.terrainState);
		}
		this.clearDepartedWaterFieldEffects(prevTerrain);
		this.reconcileAura();
		this.battle.eachEvent('TerrainChange', sourceEffect);
		this.clearWaterHazards();
		this.clearFieldStartedWeather(prevTerrainState.id as ID);
		this.restoreFormatHail();
		return true;
	}

	private clearDepartedWaterFieldEffects(previousTerrain: ID) {
		if (
			previousTerrain === this.terrain ||
			![
				'watersurfaceterrain',
				'underwaterterrain',
				'murkwatersurfaceterrain',
				'midnightzoneterrain',
			].includes(previousTerrain)
		)
			return;
		for (const side of this.battle.sides) side.removeSideCondition('tailwind');
		for (const room of ['trickroom', 'magicroom', 'wonderroom']) this.removePseudoWeather(room);
	}

	private clearWaterHazards() {
		const submerged = ['underwaterterrain', 'midnightzoneterrain'].includes(this.terrain);
		if (!submerged && !['watersurfaceterrain', 'murkwatersurfaceterrain'].includes(this.terrain))
			return;
		const hazards = submerged ?
			['spikes', 'toxicspikes', 'stealthrock', 'stickyweb'] :
			['spikes', 'toxicspikes', 'stealthrock'];
		for (const side of this.battle.sides) {
			for (const sideCondition of hazards) {
				if (!side.removeSideCondition(sideCondition)) continue;
				this.battle.add(
					'-message',
					submerged ?
						'The hazards were swept away into the depths!' :
						sideCondition === 'stealthrock' ?
							'...The pointed stones sank into the water and vanished!' :
							'...The spikes sank into the water and vanished!',
				);
				this.battle.add('-sideend', side, this.battle.dex.conditions.get(sideCondition).name);
			}
		}
	}

	/** Undo a reversible field replacement; native fields retain their normal fallback. */
	restorePreviousTerrain(fallback: string, source: Pokemon | null = null, move: Effect | null = null) {
		if (this.terrainState.previousTerrainState?.id) return this.clearTerrain('restoreprevious');
		return fallback ? this.changeTerrain(fallback, source, move) : this.clearTerrain();
	}

	private gravityReturnState(state: EffectState) {
		return state.id === 'starlightarenaterrain' && state.origin?.id === 'gravity' &&
			state.previousTerrainState?.id === 'newworldterrain' ? state.previousTerrainState as EffectState : null;
	}

	endGravityField() {
		// An overlay may cover the arena for the rest of Gravity, even across a second use of Gravity.
		const visited = new Set<EffectState>();
		const uncovered = (state: EffectState): EffectState => {
			const original = this.gravityReturnState(state);
			if (original) return original;
			if (!visited.has(state) && state.previousTerrainState) {
				visited.add(state);
				state.previousTerrainState = uncovered(state.previousTerrainState);
			}
			return state;
		};
		if (this.gravityReturnState(this.terrainState)) {
			this.clearTerrain('restoreprevious');
		} else {
			this.terrainStack = this.terrainStack.map(uncovered);
		}
	}

	/** The field underneath the current timed layer, accounting for elapsed covered turns. */
	getPublicFieldReturn() {
		const current = this.terrainState;
		if (this.gravityReturnState(current) && this.pseudoWeather.gravity) return 'gravity-active';
		if (!this.terrain) return '';
		if (current.permanent || !current.duration || current.duration >= 9999 || this.isFlowerGardenBase() ||
			this.isTerrain(['newworldterrain', 'midnightzoneterrain']) ||
			(this.isTerrain('underwaterterrain') && !current.zMoveTerrain)) return 'persistent';
		const holder: Pokemon | undefined = current.observedFieldLock;
		if (holder?.isActive && holder.hp && (holder.hasAbilityOrPassive('neutralization') ||
			(this.terrain === 'dragonsdenterrain' && holder.hasAbilityOrPassive('tyrantdomain')))) return 'held';
		const covered = this.terrainStack.filter(state => state !== current);
		if (current.zMoveTerrain) {
			while (covered[0]?.zMoveTerrain) covered.shift();
		} else if (current.previousTerrainState?.id && covered[0] !== current.previousTerrainState) {
			covered.unshift(current.previousTerrainState);
		}
		const tick = current.durationUpdatedTurn === this.battle.turn ? this.battle.turn : this.battle.turn - 1;
		const possible: string[] = [];
		let guaranteedReturn = false;
		for (const state of covered) {
			const lastTick = state.durationUpdatedTurn ?? current.turn - 1;
			const age = Math.max(0, tick + current.duration - lastTick);
			const permanent = state.permanent || state.duration === undefined;
			if (!permanent && state.publicDuration && state.duration! <= tick - lastTick) continue;
			const uncertain = !permanent && !(current.publicDuration && state.publicDuration);
			if (!permanent && !uncertain && state.duration! <= age) continue;
			const name = this.gravityReturnState(state) && this.pseudoWeather.gravity ?
				'gravity-covered' : this.battle.dex.conditions.get(state.id).name;
			if (!possible.includes(name)) possible.push(name);
			if (!uncertain) {
				guaranteedReturn = true;
				break;
			}
		}
		if (!guaranteedReturn) possible.push('No Field');
		return possible.length === 1 ? possible[0] : 'possible:' + possible.join('/');
	}

	clearTerrain(power: string | null = null) {
		if (power === 'mid' && this.auraField && !this.terrainState.purifiedEclipse)
			return this.clearAura();
		if (
			(power === 'mid' || power === 'move' || power === 'terraform') &&
			(this.terrainState.terrain_type === 'Base' || this.terrainState.baseFieldTransition)
		)
			return false;
		if (this.tyrantMaintainsDen()) {
			if (this.terrainState.duration === 0) {
				this.terrainState.observedFieldLock = this.battle.getAllActive()
					.find(p => p.hp && p.hasAbilityOrPassive('tyrantdomain'));
				this.setTerrainDuration(1);
			}
			return false;
		}
		// Ordinary duration expiry remains allowed; this lock is not permanence.
		if (
			this.badSeedsLocksField() &&
			!((power === null || power === this.terrain) && this.terrainState.duration === 0)
		)
			return false;
		if (this.isFlowerGardenBase()) return false;
		if (!this.terrain || this.terrain === 'newworldterrain') return false;
		const clearedTerrain = this.terrain;
		const clearedTerrainState = this.terrainState;
		if (this.isTerrain(['underwaterterrain', 'midnightzoneterrain'])) {
			const timedZUnderwaterExpired = this.isTerrain('underwaterterrain') &&
				this.terrainState.zMoveTerrain && this.terrainState.duration === 0 && power === this.terrain;
			if (!timedZUnderwaterExpired) {
				if (this.terrainState.zMoveTerrain) this.terrainState.zMoveExpired = true;
				return false;
			}
		}
		if (power !== 'neutralization' && power !== 'mid' && this.neutralizeTerrainChange()) {
			this.terrainState.neutralizationHeldExpired = true;
			this.setTerrainDuration(1);
			if (this.terrainState.zMoveTerrain) this.terrainState.zMoveExpired = true;
			return false;
		}
		if (power === 'mid') {
			if (this.terrainState.purifiedEclipse) {
				this.battle.singleEvent('FieldEnd', this.getTerrain(), this.terrainState, this);
				this.terrainStack.shift();
			} else if (this.terrainState?.terrain_type === 'Core') {
				const prevTerrain = this.getTerrain();
				this.battle.singleEvent('FieldEnd', prevTerrain, this.terrainState, this);
				while (this.terrainStack.length > 0 && this.terrainStack[0]?.terrain_type !== 'Base') {
					this.terrainStack.shift();
				}
			} else if (
				this.terrainState?.zMoveTerrain ||
				(typeof this.terrainState?.duration === 'number' &&
					this.terrainState.duration < 9999 &&
					this.terrainState.terrain_type !== 'Base')
			) {
				const prevTerrain = this.getTerrain();
				this.battle.singleEvent('FieldEnd', prevTerrain, this.terrainState, this);
				if (this.terrainState.zMoveTerrain) {
					while (this.terrainStack.length > 0 && this.terrainStack[0]?.zMoveTerrain) {
						this.terrainStack.shift();
					}
				} else {
					this.terrainStack.shift();
				}
			} else {
				return false;
			}
		} else if (power === '9001' && this.terrainState?.terrain_type === 'Base') {
			const prevTerrain = this.getTerrain();
			this.battle.singleEvent('FieldEnd', prevTerrain, this.terrainState, this);
			this.terrainStack.shift();
			while (
				this.terrainStack.length > 0 &&
				this.terrainStack[0]?.terrain_type === 'Base' &&
				this.terrainStack[0].id === this.battle.format.terrain
			) {
				this.terrainStack.shift();
			}
		} else if (power === 'terraform') {
			if (this.terrainState?.terrain_type !== 'Base') {
				const prevTerrain = this.getTerrain();
				this.battle.singleEvent('FieldEnd', prevTerrain, this.terrainState, this);
				while (this.terrainStack.length > 0 && this.terrainStack[0]?.terrain_type !== 'Base') {
					this.terrainStack.shift();
				}
			}
		} else {
			const prevTerrain = this.getTerrain();
			this.battle.singleEvent('FieldEnd', prevTerrain, this.terrainState, this);
			if (this.terrainState.zMoveTerrain) {
				while (this.terrainStack.length > 0 && this.terrainStack[0]?.zMoveTerrain) {
					this.terrainStack.shift();
				}
			} else {
				this.terrainStack.shift();
			}
		}
		// A transformed base can replace its stack entry. Restore the exact saved
		// state rather than falling through to an older field or a default.
		const previous = clearedTerrainState.previousTerrainState;
		if (
			previous?.id &&
			!clearedTerrainState.zMoveTerrain &&
			(power === null || power === clearedTerrain || power === 'restoreprevious') &&
			this.terrainStack[0] !== previous
		) {
			this.terrainStack.unshift(previous);
		}
		const updateThroughTurn =
			clearedTerrainState.durationUpdatedTurn === this.battle.turn ?
				this.battle.turn :
				this.battle.turn - 1;
		while (this.terrainStack.length) {
			const terrainState = this.terrainStack[0];
			if (!terrainState.permanent && terrainState.duration !== undefined) {
				// Each suspended field was last active at a different time. Age it from
				// its own last tick, including this turn only if its replacement ticked.
				const elapsedTurns = Math.max(
					0,
					updateThroughTurn - (terrainState.durationUpdatedTurn ?? clearedTerrainState.turn - 1),
				);
				terrainState.duration = Math.max(0, terrainState.duration - elapsedTurns);
				terrainState.durationUpdatedTurn = updateThroughTurn;
				if (!terrainState.duration) {
					this.terrainStack.shift();
					continue;
				}
			}
			break;
		}
		if (this.terrainStack.length !== 0) {
			this.terrain = this.terrainStack[0].id as ID;
			this.terrainState = this.terrainStack[0];
			const current_terrain = this.battle.dex.conditions.get(this.terrain);
			this.battle.add(
				'-fieldstart',
				current_terrain.id === 'icyterrain' ? 'Icy Field' : current_terrain.name,
				`[turns] ${this.terrainState.permanent ? 0 : this.terrainState.duration ?? 0}`,
				...(this.terrainState.durationUpdatedTurn === this.battle.turn ? ['[ticked]'] : []),
				...(this.terrain === 'crystalcavernterrain' ?
					[
						'[crystal] ' +
						['Fire', 'Water', 'Grass', 'Psychic'][this.battle.CrystalCavernCounter],
					] :
					[]),
			);
		} else {
			this.terrain = '';
			this.terrainState = this.battle.initEffectState({
				id: '',
				terrainChanges: new Map<string, number>(),
				prevTerrain: '',
			});
		}
		this.clearDepartedWaterFieldEffects(clearedTerrain);
		// Restored fields do not replay FieldStart, but Infernal's weather restriction remains active.
		if (
			this.terrain === 'infernaleclipseterrain' &&
			['raindance', 'primordialsea', 'hail'].includes(this.weather)
		) {
			this.clearWeather();
		}
		this.reconcileAura();
		this.battle.eachEvent('TerrainChange');
		this.clearWaterHazards();
		this.clearFieldStartedWeather(clearedTerrain);
		this.restoreFormatHail();
		return true;
	}

	flowerGardenStage() {
		return /^flowergarden[1-5]$/.test(this.terrain) ? Number(this.terrain.slice(-1)) : 0;
	}

	isFlowerGardenBase() {
		return (
			!!this.terrainState.gardenBase ||
			this.terrainStack.some(
				state => state.terrain_type === 'Base' && /^flowergarden[1-5]$/.test(state.id),
			)
		);
	}

	growFlowerGarden(source: Pokemon, effect: Effect) {
		const stage = this.flowerGardenStage();
		if (!stage || stage >= 5) return false;
		const amount = stage <= 3 && source.hasAbilityOrPassive('ripen') ? 2 : 1;
		const changed = this.changeTerrain(
			`flowergarden${Math.min(5, stage + amount)}`,
			source,
			effect,
			true,
		);
		if (changed) this.battle.add('-message', 'The garden grew a little!');
		return changed;
	}

	flowerGardenSwitchIn(pokemon: Pokemon) {
		if (!pokemon.hp || !this.flowerGardenStage()) return;
		// One growth per entrant, not per component of a composite ability such as Ancient Bloom.
		if (
			pokemon.hasAbilityOrPassive([
				'drizzle',
				'drought',
				'flowergift',
				'flowerveil',
				'orichalcumpulse',
				'megasol',
				'searingpetals',
				'grassysurge',
				'forestsurge',
				'grandrhythm',
				'pollenbloom',
				'toxicbloom',
				'ancientbloom',
			])
		) {
			this.growFlowerGarden(pokemon, pokemon.getAbility());
		}
	}

	douseFlowerGarden(source?: Pokemon, grow = false) {
		if (!this.terrainState.gardenBurnStage) return false;
		const stage = Math.max(1, this.terrainState.gardenBurnStage - this.terrainState.gardenBurnTurns);
		const changed = this.changeTerrain(`flowergarden${stage}`, source || null, null, true);
		if (changed && grow && source) this.growFlowerGarden(source, this.battle.effect);
		return changed;
	}

	igniteFlowerGarden(source: Pokemon, effect: Effect) {
		if (
			this.flowerGardenStage() < 3 || this.isWeather(['raindance', 'primordialsea']) ||
			this.pseudoWeather.watersport || this.battle.getAllActive().some(pokemon => pokemon.volatiles.watersport)
		) return;
		if (this.changeTerrain('burningterrain', source, effect, true)) {
			this.battle.add('-message', 'The garden caught fire!');
		}
	}

	flowerGardenAfterMove(source: Pokemon, move: ActiveMove) {
		if (this.terrainState.gardenBurnStage) {
			const dousing = [
				'raindance',
				'waterspout',
				'watersport',
				'defog',
				'gust',
				'winddance',
				'airstreamassault',
				'hurricane',
				'muddywater',
				'sandtomb',
				'razorwind',
				'sludgewave',
				'sparklingaria',
				'surf',
				'waterpledge',
				'hydrovortex',
				'tailwind',
				'twister',
				'whirlwind',
				'oceanicoperetta',
				'continentalcrush',
				'supersonicskystrike',
				'gmaxwindrage',
			];
			if (dousing.includes(move.id))
				this.douseFlowerGarden(source, ['raindance', 'waterspout', 'watersport'].includes(move.id));
			return;
		}
		const stage = this.flowerGardenStage();
		if (!stage) return;
		if (
			[
				'growth',
				'flowershield',
				'raindance',
				'sunnyday',
				'rototiller',
				'ingrain',
				'grassyterrain',
				'watersport',
				'bloomdoom',
			].includes(move.id)
		) {
			this.growFlowerGarden(source, move);
		} else if (['cut', 'xscissor', 'breakingswipe', 'aciddownpour'].includes(move.id)) {
			this.changeTerrain(
				`flowergarden${move.id === 'aciddownpour' ? 1 : Math.max(1, stage - 1)}`,
				source,
				move,
				true,
			);
		} else if (
			stage >= 3 &&
			[
				'heatwave',
				'eruption',
				'searingshot',
				'flameburst',
				'lavaplume',
				'firepledge',
				'mindblown',
				'incinerate',
				'burningjealousy',
				'infernooverdrive',
			].includes(move.id)
		) {
			this.igniteFlowerGarden(source, move);
		}
	}

	effectiveTerrain(target?: Pokemon | Side | Battle) {
		if (this.battle.event && !target) target = this.battle.event.target;
		return this.battle.runEvent('TryTerrain', target) ? this.terrain : '';
	}

	isTerrain(terrain: string | string[], target?: Pokemon | Side | Battle) {
		const ourTerrain = this.effectiveTerrain(target);
		if (!Array.isArray(terrain)) {
			return ourTerrain === toID(terrain);
		}
		return terrain.map(toID).includes(ourTerrain);
	}

	getTerrain() {
		return this.battle.dex.conditions.getByID(this.terrain);
	}

	addPseudoWeather(
		status: string | Condition,
		source: Pokemon | 'debug' | null = null,
		sourceEffect: Effect | null = null,
	): boolean {
		if (!source && this.battle.event?.target) source = this.battle.event.target;
		if (source === 'debug') source = this.battle.sides[0].active[0];
		status = this.battle.dex.conditions.get(status);

		if (
			this.isTerrain('coldeclipseterrain') &&
			['trickroom', 'magicroom', 'wonderroom', 'gravity'].includes(status.id)
		)
			return false;
		let state = this.pseudoWeather[status.id];
		if (state) {
			if (!(status as any).onFieldRestart) return false;
			return this.battle.singleEvent('FieldRestart', status, state, this, source, sourceEffect);
		}
		state = this.pseudoWeather[status.id] = this.battle.initEffectState({
			id: status.id,
			source,
			sourceSlot: source?.getSlot(),
			duration: status.duration,
		});
		if (status.durationCallback) {
			if (!source) throw new Error(`setting fieldcond without a source`);
			state.duration = status.durationCallback.call(this.battle, source, source, sourceEffect);
		}
		if (
			this.isTerrain('rifteclipseterrain') &&
			['trickroom', 'magicroom', 'wonderroom', 'gravity'].includes(status.id)
		)
			state.duration = 8;
		if (!this.battle.singleEvent('FieldStart', status, state, this, source, sourceEffect)) {
			delete this.pseudoWeather[status.id];
			return false;
		}
		if (
			this.isTerrain('rifteclipseterrain') &&
			['trickroom', 'magicroom', 'wonderroom', 'gravity'].includes(status.id)
		) {
			this.battle.add(
				'-fieldstart',
				`move: ${status.name}`,
				`[turns] ${state.duration}`,
				'[silent]',
			);
		}
		if (
			source &&
			sourceEffect?.effectType === 'Move' &&
			['trickroom', 'magicroom'].includes(status.id) &&
			!this.isEclipse()
		) {
			this.terrainState.terrainChanges.set(`riftRoom:${status.id}`, 1);
			if (
				this.terrainState.terrainChanges.get('riftRoom:trickroom') &&
				this.terrainState.terrainChanges.get('riftRoom:magicroom')
			)
				this.openRiftEclipse(source, sourceEffect);
		}
		this.battle.runEvent('PseudoWeatherChange', source, source, status);
		return true;
	}

	getPseudoWeather(status: string | Effect) {
		status = this.battle.dex.conditions.get(status);
		return this.pseudoWeather[status.id] ? status : null;
	}

	removePseudoWeather(status: string | Effect) {
		status = this.battle.dex.conditions.get(status);
		const state = this.pseudoWeather[status.id];
		if (!state) return false;
		this.battle.singleEvent('FieldEnd', status, state, this);
		delete this.pseudoWeather[status.id];
		return true;
	}

	destroy() {
		// deallocate ourself

		// get rid of some possibly-circular references
		(this as any).battle = null!;
	}
}
