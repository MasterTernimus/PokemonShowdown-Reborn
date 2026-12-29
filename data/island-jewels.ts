import type { AbilityDataTable } from '../sim/dex-abilities';

function summary(name: string, shortDesc: string, desc = shortDesc) {
	return { name, shortDesc, desc };
}

export const islandText = {
	stonecircle: summary('Stone Circle',
		'Rocky Payload. Opposing spread attacks deal 25% less damage to you and your allies.'),
	raincrown: summary('Rain Crown',
		'Damage foes in rain on two different turns to become Manaphy with Heart Current.'),
	unboundcrown: summary('Unbound Crown',
		'Survive a super-effective hit with a Memory to become Silvally. Slot 1 gains Multi-Attack.',
		'Hold a Memory and survive a super-effective attack from a foe. Become the matching Silvally with RKS System after the attack. Multi-Attack replaces the first move, or swaps places with it if already known.'),
	glacialplow: summary('Glacial Plow', 'Scrappy. Removes one layer of Spikes from your side on entry.'),
	calvingarmor: summary('Calving Armor',
		'Rock Head + Crumbling Shell. Physical hits set Stealth Rock unless a water field prevents it.'),
	crystalfacet: summary('Crystal Facet',
		'First weakness hit deals 25% less. Diamond Storm heals your side once per entry.',
		'Each entry, reduce the first super-effective hit by 25%. The first Diamond Storm to damage a foe heals active allies and the user by 1/8 HP. Taking Rock damage clears Defense drops once.'),
	crownjewel: summary('Crown Jewel',
		'Self Sufficient. A direct KO turns Carbink into Diancie with Clear Body for the battle.'),
	reefbreaker: summary('Reef Breaker', 'Water or Rock hits break opposing screens after damage.'),
	warship: summary('War Ship', 'Swift Swim + Reef Breaker. Water or Rock hits break screens after damage.'),
	islandwatch: summary('Island Watch',
		'Starts the Tapu’s full terrain instead of an Aura. An ally’s status cure heals 1/16 once.',
		'Starts the full matching terrain for 5 turns, or 8 with Amplifield Rock. Field locks still apply. The first ally cured each entry heals the holder by 1/16 HP.'),
	islandchorus: summary('Island Chorus',
		'Telepathy. In your Tapu’s terrain or Aura, active teammates and you heal 1/16 HP each turn.'),
	aurabreak: summary('Aura Break',
		'Reverses Fairy and Dark Aura. Against boosted foes, deal 20% more and take 20% less.',
		'Dark Aura and Fairy Aura give 0.75× power. Deal 20% more damage to foes with a positive stat stage and take 20% less from them.'),
	powerconstruct: summary('Power Construct',
		'End of turn: 10% becomes 50% at 75% HP. At half HP, either form becomes Complete.',
		'At turn end, 10% Forme becomes 50% Forme at 75% HP or less. At half HP or less, either form goes straight to Complete, clears negative stat stages and resists forced switches. Missing HP stays the same. Only Complete can Mega Evolve with Zygardite.'),
	coreauthority: summary('Core Authority',
		'Suction Cups. Mega Evolution removes one layer of Spikes from your side.'),
	corrosivetouch: summary('Corrosive Touch',
		'Grass STAB + Poison Touch. Poisoning a foe with Poison Touch clears your stat drops.'),
	unbridledflight: summary('Unbridled Flight',
		'Flying moves avoid contact. First Flying hit clears one Spikes layer. Blocks Speed drops.'),
	sevenfoldgrip: summary('Sevenfold Grip',
		'Water STAB. Alternate Water, Rock or Fighting hits to heal 1/8 or clear Speed drops at full HP.'),
	garlandgift: summary('Garland Gift',
		'Flower Veil. First Floral Healing each entry clears status, confusion and stat drops.'),
};

const homes: Record<string, string> = {
	tapukoko: 'electricterrain', tapufini: 'mistyterrain', tapubulu: 'grassyterrain', tapulele: 'psychicterrain',
};
function clearDrops(battle: Battle, holder: Pokemon) {
	if (!Object.values(holder.boosts).some(stage => stage < 0)) return;
	for (const stat of Object.keys(holder.boosts) as BoostID[]) if (holder.boosts[stat] < 0) holder.boosts[stat] = 0;
	battle.add('-clearnegativeboost', holder, '[from] ability: ' + holder.getAbility().name);
}

function clearSpikesLayer(battle: Battle, source: Pokemon) {
	const spikes = source.side.sideConditions.spikes;
	if (!spikes) return;
	// The client counts layers through side-start messages. Repaint only the remaining layers.
	battle.add('-sideend', source.side, 'move: Spikes', '[silent]');
	if (spikes.layers > 1) {
		spikes.layers--;
		for (let i = 0; i < spikes.layers; i++) battle.add('-sidestart', source.side, 'move: Spikes', '[silent]');
	} else {
		source.side.removeSideCondition('spikes');
	}
	battle.add('-message', source.getAbility().name + ' swept away a layer of Spikes!');
}

export function installIslandAbilities(a: AbilityDataTable) {
	const crown = { rating: 4, flags: { failroleplay: 1, notrace: 1, noreceiver: 1, noentrain: 1 } } as const;
	a.raincrown = {
		...crown, ...islandText.raincrown, num: 36610,
		onSourceAfterDamageApplied(damage, foe, user, move) {
			if (move.effectType !== 'Move' || !damage || user.isAlly(foe) ||
				!this.field.isWeather(['raindance', 'primordialsea'])) return;
			if (user.species.id !== 'phione' || user.transformed || user.m.rainCrownTurn === this.turn) return;
			user.m.rainCrownTurn = this.turn;
			if (user.m.rainCrownPrimed) {
				this.effectState.ready = true;
			} else {
				user.m.rainCrownPrimed = true;
				this.add('-message', user.name + ' needs to hit a foe on one more rainy turn!');
			}
		},
		onAfterMove(user) {
			if (this.effectState.ready && user.hp && !user.transformed && user.species.id === 'phione') {
				user.formeChange('Manaphy', this.effect, true, 'H');
			}
		},
	};
	a.unboundcrown = {
		...crown, ...islandText.unboundcrown, num: 36612,
		onDamagingHit(damage, holder, attacker, move) {
			if (!damage || holder.ignoringItem() || !holder.getItem().onMemory ||
				holder.isAlly(attacker) || holder.getMoveHitData(move).typeMod <= 0) return;
			this.effectState.attack = move;
		},
		onAnyAfterMove(source, target, move) {
			const user: Pokemon = this.effectState.target;
			if (this.effectState.attack !== move || !user.hp || user.transformed || user.species.id !== 'typenull') return;
			delete this.effectState.attack;
			const memory = user.getItem().onMemory;
			if (!memory || user.ignoringItem() || !user.formeChange('Silvally-' + memory, this.effect, true)) return;
			const attack = this.dex.moves.get('multiattack');
			const index = user.baseMoveSlots.findIndex(slot => slot.id === attack.id);
			if (index === 0) return;
			const queued = this.queue.willMove(user);
			if (index > 0) {
				// Move existing PP and slot metadata together, including the selected move this turn.
				for (const slots of [user.baseMoveSlots, user.moveSlots, user.ppUps, user.set.moves]) {
					[slots[0], slots[index]] = [slots[index], slots[0]];
				}
				if (queued?.moveSlot === 0) queued.moveSlot = index;
				else if (queued?.moveSlot === index) queued.moveSlot = 0;
			} else {
				const maxpp = this.calculatePP(attack, 3);
				user.baseMoveSlots[0] = {
					id: attack.id, move: attack.name, target: attack.target, pp: maxpp, maxpp,
					disabled: false, disabledSource: '', used: false,
				};
				user.set.moves[0] = attack.name;
				user.ppUps[0] = 3;
				// Keep a move already chosen this turn usable, even when the attacker went first.
				if (queued?.move.id === user.moveSlots[0].id) user.addVolatile('unboundcrown');
				else user.moveSlots[0] = user.baseMoveSlots[0];
			}
			this.add('-message', user.name + ' gained Multi-Attack in its first move slot!');
		},
		condition: {
			duration: 1,
			noCopy: true,
			onAfterMove(user) {
				user.removeVolatile('unboundcrown');
			},
			onEnd(user) {
				if (!user.transformed) user.moveSlots[0] = user.baseMoveSlots[0];
			},
		},
	};
	a.stonecircle = {
		...a.rockypayload, ...islandText.stonecircle, num: 36616, rating: 4,
		onAnyModifyDamage(damage, source, target, move) {
			const holder: Pokemon = this.effectState.target;
			if (move.spreadHit && target.isAlly(holder) && !source.isAlly(holder)) return this.chainModify(0.75);
		},
	};
	a.glacialplow = {
		...a.scrappy, ...islandText.glacialplow, num: 36614,
		onStart(holder) {
			clearSpikesLayer(this, holder);
		},
	};
	a.calvingarmor = {
		...a.rockhead, ...islandText.calvingarmor, num: 36615, onDamagingHit: a.crumblingshell.onDamagingHit,
	};
	a.crownjewel = {
		...a.selfsufficient, ...islandText.crownjewel, num: 36600, rating: 4,
		flags: { failroleplay: 1, notrace: 1, noreceiver: 1 },
		onSourceAfterFaint(length, target, source, effect) {
			if (effect?.effectType !== 'Move' || !source.hp || source.transformed || source.isAlly(target) ||
				source.species.id !== 'carbink' || source.bondTriggered) return;
			if (!source.formeChange('Diancie', this.effect, true, '0')) return;
			source.bondTriggered = true;
			source.canMegaEvo = null;
		},
	};
	a.crystalfacet.onSourceModifyDamage = function (damage, source, target, move) {
		if (this.effectState.facetGuard || source.isAlly(target) || target.getMoveHitData(move).typeMod <= 0) return;
		this.effectState.facetGuard = true;
		this.add('-activate', target, 'ability: Crystal Facet');
		return this.chainModify(0.75);
	};
	a.crystalfacet.onSourceAfterDamageApplied = function (damage, target, user, move) {
		if (this.effectState.facetHeal || !damage || move.id !== 'diamondstorm' || user.isAlly(target)) return;
		this.effectState.facetHeal = true;
		for (const ally of user.alliesAndSelf()) if (ally.hp) this.heal(ally.baseMaxhp / 8, ally, user, this.effect);
	};
	a.reefbreaker = {
		...islandText.reefbreaker, num: 36601, rating: 3.5, flags: {},
		onSourceAfterDamageApplied(damage, target, user, move) {
			if (!damage || user.isAlly(target) || move.effectType !== 'Move' || !['Rock', 'Water'].includes(move.type)) return;
			for (const screen of ['reflect', 'lightscreen', 'auroraveil']) target.side.removeSideCondition(screen);
		},
	};
	a.warship.onSourceAfterDamageApplied = a.reefbreaker.onSourceAfterDamageApplied;
	for (const key of ['electricsurge', 'mistysurge', 'grassysurge', 'psychicsurge'] as const) {
		const start = a[key].onStart!;
		a[key].onStart = function (source) {
			if (homes[source.species.id] && source.hasAbility('islandwatch')) return;
			return start.call(this, source);
		};
	}
	a.islandwatch.onStart = function (holder) {
		const home = homes[holder.species.id];
		if (home) this.field.setFieldOrAura(home, holder.hasItem('amplifieldrock') ? 8 : 5, holder, this.effect, true);
	};
	a.islandchorus = {
		...a.telepathy, ...islandText.islandchorus, num: 36602,
		onResidualOrder: 6,
		onResidual(holder) {
			const home = homes[holder.species.id];
			if (!home || !holder.hp || !(this.field.isTerrain(home) || this.field.isAura(home))) return;
			for (const ally of holder.alliesAndSelf()) if (ally.hp) this.heal(ally.baseMaxhp / 16, ally, holder, this.effect);
		},
	};
	a.aurabreak.onBasePower = function (power, user, foe) {
		if (!user.isAlly(foe) && foe.positiveBoosts()) return this.chainModify(1.2);
	};
	a.aurabreak.onSourceModifyDamage = function (damage, foe, user) {
		if (!user.isAlly(foe) && foe.positiveBoosts()) return this.chainModify(0.8);
	};
	a.coreauthority = {
		...a.suctioncups, ...islandText.coreauthority, num: 36603, rating: 3,
		onStart(holder) {
			if (holder.species.id !== 'zygardemega' || holder.transformed || holder.m.coreAuthorityUsed) return;
			holder.m.coreAuthorityUsed = true;
			clearSpikesLayer(this, holder);
		},
	};
	const poison = a.corrosivetouch.onSourceDamagingHit!;
	a.corrosivetouch.onSourceDamagingHit = function (damage, target, source, move) {
		const prior = target.status;
		poison.call(this, damage, target, source, move);
		if (!prior && target.status === 'psn' && !source.isAlly(target)) clearDrops(this, source);
	};
	a.unbridledflight.onSourceAfterDamageApplied = function (damage, target, source, move) {
		if (!damage || source.isAlly(target) || move.effectType !== 'Move' || !this.movehasType(move, 'Flying') ||
			this.effectState.flightUsed) return;
		this.effectState.flightUsed = true;
		clearSpikesLayer(this, source);
	};
	for (const [id, text] of Object.entries(islandText)) Object.assign(a[id as ID], text);
}
