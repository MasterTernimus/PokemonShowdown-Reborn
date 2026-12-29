import type { AbilityData, AbilityDataTable } from '../sim/dex-abilities';
import { skipPassiveComponent } from './passive-ability-cleanup';

const foeHit = (damage: number, target: Pokemon, source: Pokemon) => damage > 0 && !target.isAlly(source);

export function applyRosterWave4(base: AbilityDataTable) {
	let num = 10580;
	const add = (id: string, name: string, data: Partial<AbilityData>) => {
		base[id as ID] = { flags: {}, rating: 4, ...data, name, num: num++ };
	};
	base.sirius.onStart = base.blackviper.onStart;
	base.sirius.onSourceDamagingHit = base.blackviper.onSourceDamagingHit;
	// Black Viper retains Whiplash's power hook; keep Sirius's existing Apex Venom combination.
	add('coldopen', 'Cold Open', {
		onModifyMove(move, source) {
			if (source.m.coldOpenEntry !== source.previouslySwitchedIn && move.category !== 'Status') {
				move.ignorePositiveDefensive = true;
				move.ignoreScreens = true;
			}
		},
		onAfterMoveSecondarySelf(source, target, move) {
			if (move.category !== 'Status' && move.totalDamage) source.m.coldOpenEntry = source.previouslySwitchedIn;
		},
	});
	add('quarrycannon', 'Quarry Cannon', {
		...base.megalauncher,
		onModifyMove(move) {
			if (!move.isZ && !move.isMax && move.category !== 'Status' && (move.flags.pulse || move.flags.bullet)) {
				move.category = 'Physical';
			}
		},
	});
	add('tundramarch', 'Tundra March', {
		...base.oblivious,
		onSourceDamagingHit(damage, target, source, move) {
			if (!foeHit(damage, target, source) || move.type !== 'Ground') return;
			for (const id of ['spikes', 'toxicspikes', 'stickyweb']) source.side.removeSideCondition(id);
		},
	});
	add('undertow', 'Undertow', {
		...base.waterabsorb,
		onSourceDamagingHit(damage, target, source, move) {
			if (foeHit(damage, target, source) && target.hp && move.type === 'Water') {
				target.addVolatile('smackdown', source, this.effect);
			}
		},
	});
	add('deadwater', 'Deadwater', {
		onBasePower(power, source, target, move) {
			if (target?.status && !source.isAlly(target) && this.movehasType(move, ['Water', 'Ghost'])) {
				return this.chainModify(1.25);
			}
		},
		onAnyResidualHeal(amount, target, source, effect) {
			const holder: Pokemon = this.effectState.target;
			if (typeof amount !== 'number' || target.isAlly(holder) || !holder.hp ||
				['drain', 'leechseed', 'wish', 'deadwater'].includes(effect?.id)) return;
			// Multiple holders do not repeatedly halve the same recovery.
			if (this.getAllActive().find(p => !p.isAlly(target) && p.hasAbility('deadwater')) !== holder) return;
			const reduced = Math.floor(amount / 2);
			const missing = target.maxhp - target.hp;
			const prevented = Math.min(amount, missing) - Math.min(reduced, missing);
			if (this.effectState.healTurn !== this.turn) {
				this.effectState.healTurn = this.turn;
				this.effectState.healed = 0;
			}
			const allowance = Math.max(0, Math.floor(holder.baseMaxhp / 8) - this.effectState.healed);
			if (prevented > 0 && allowance > 0) {
				const recipient = holder.hp < holder.maxhp ? holder : holder.adjacentAllies()
					.filter(ally => ally.hp && ally.hp < ally.maxhp)
					.sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0];
				if (recipient) {
					const healed = this.heal(Math.min(prevented, allowance), recipient, holder, this.effect);
					if (healed) this.effectState.healed += healed;
				}
			}
			return reduced;
		},
	});
	add('vitalcircuit', 'Vital Circuit', {
		onModifyMove(move) {
			if (move.id === 'coil') move.boosts = { ...move.boosts, spa: (move.boosts?.spa || 0) + 1 };
			if (move.type === 'Electric' && move.category !== 'Status' && !move.drain) {
				move.drain = [1, 4];
				move.vitalCircuitDrain = true;
			}
		},
		onTryHealPriority: -100,
		onTryHeal(amount, target, source, effect) {
			if (effect.id !== 'drain' || !this.activeMove?.vitalCircuitDrain || this.activePokemon !== target) return;
			if (target.isAlly(source)) return false;
			if (this.effectState.healTurn !== this.turn) {
				this.effectState.healTurn = this.turn;
				this.effectState.healed = 0;
			}
			const allowance = Math.max(0, Math.floor(target.baseMaxhp / 4) - this.effectState.healed);
			return Math.min(this.finalModify(amount), allowance);
		},
		onHeal(amount, target, source, effect) {
			if (effect.id === 'drain' && this.activeMove?.vitalCircuitDrain && this.activePokemon === target) {
				this.effectState.healed += amount;
			}
		},
	});
	add('ringmaster', 'Ringmaster', {
		...base.toughclaws,
		onStart() { this.effectState.used = false; },
		onSourceDamagingHit(damage, target, source, move) {
			if (!foeHit(damage, target, source) || !target.hp || move.type !== 'Dark' || this.effectState.used) return;
			this.effectState.used = true;
			if (target.addVolatile('taunt', source, this.effect)) target.volatiles['taunt'].duration = 2;
		},
	});
	add('unyielding', 'Unyielding', {
		...base.innerfocus,
		onDragOutPriority: 1,
		onDragOut(pokemon, source) {
			if (!source?.isAlly(pokemon)) {
				this.add('-activate', pokemon, 'ability: Unyielding');
				return null;
			}
		},
	});
	add('primalrhythm', 'Primal Rhythm', {
		onModifyMove(move) {
			if (!move.flags['sound'] || move.category === 'Status') return;
			move.category = 'Physical';
			if (move.target === 'allAdjacent') move.target = 'allAdjacentFoes';
			const previous = move.onTryHit;
			move.onTryHit = function (target, source, activeMove) {
				if (target !== source && target.isAlly(source)) return null;
				return typeof previous === 'function' ? previous.call(this, target, source, activeMove) : previous;
			};
		},
	});
	add('setpiece', 'Set Piece', {
		onStart() { this.effectState.charged = false; },
		onModifyPriority(priority, source, target, move) {
			if (this.effectState.charged && move.type === 'Fire' && move.category !== 'Status') return priority + 1;
		},
		onModifyMove(move) {
			if (this.effectState.charged && move.type === 'Fire' && move.category !== 'Status') {
				move.accuracy = true;
				this.effectState.charged = false;
			}
		},
		onAfterMoveSecondarySelf(source, target, move) {
			if (move.id === 'courtchange' || (move.id === 'feint' && move.totalDamage)) this.effectState.charged = true;
		},
	});
	add('calculatedshot', 'Calculated Shot', {
		onModifyMove(move) {
			if (move.type === 'Water' && move.category !== 'Status') {
				move.critRatio = (move.critRatio || 0) + 1;
				move.noDamageVariance = true;
			}
		},
	});
	base.lunardread = {
		...base.insomnia,
		...base.pressure,
		flags: { breakable: 1 }, name: 'Lunar Dread', num: base.lunardread.num, rating: 4,
		onStart(pokemon) {
			base.dishearten.onStart?.call(this, pokemon);
			base.pressure.onStart?.call(this, pokemon);
		},
	};
	add('falsebouquet', 'False Bouquet', {
		onSourceDamagingHit(damage, target, source, move) {
			if (!foeHit(damage, target, source) || !target.hp || move.id !== 'flowertrick' || target.hasType('Grass') ||
				target.volatiles.leechseed || source.m.masqueradeSeedEntry === source.m.ultraRivalryEntryToken) return;
			if (target.addVolatile('leechseed', source, this.effect)) {
				source.m.masqueradeSeedEntry = source.m.ultraRivalryEntryToken;
			}
		},
	});
	base.funeralchoir.onModifyMove = function (move, source) {
		if (move.type === 'Ghost' && move.category !== 'Status' && source.side.pokemon.some(p => p !== source && p.fainted)) {
			move.flags['sound'] = 1;
			move.flags['bypasssub'] = 1;
		}
	};
	base.funeralchoir.onModifyMovePriority = 1;
	base.funeralchoir.onDisableMove = function (pokemon) {
		if (!pokemon.volatiles['throatchop'] || !pokemon.side.pokemon.some(p => p !== pokemon && p.fainted)) return;
		for (const slot of pokemon.moveSlots) {
			const move = this.dex.moves.get(slot.id);
			if (move.type === 'Ghost' && move.category !== 'Status') pokemon.disableMove(slot.id);
		}
	};
	delete base.voidtyrant.onImmunity;
	delete base.voidtyrant.onResidual;
	base.voidtyrant.onAfterEachBoost = function (boost, target, source, effect) {
		if (source === target && effect.id === 'dracometeor' && boost.spa && boost.spa < 0) {
			this.effectState.dracoDropMove = this.activeMove;
		}
	};
	base.voidtyrant.onAfterMove = function (source, target, move) {
		if (source.m.hydraTyrantRestoreUsed || move.id !== 'dracometeor' ||
			this.effectState.dracoDropMove !== move || source.boosts.spa >= 0) return;
		source.m.hydraTyrantRestoreUsed = true;
		const boosts: SparseBoostsTable = {};
		for (const stat of Object.keys(source.boosts) as BoostID[]) if (source.boosts[stat] < 0) boosts[stat] = 0;
		source.setBoost(boosts);
		this.add('-clearnegativeboost', source, '[from] ability: Void Tyrant');
	};
	// Called moves also complete here, even when they do not run the outer turn's AfterMove event.
	base.voidtyrant.onAfterMoveSecondarySelf = base.voidtyrant.onAfterMove;
	add('meridianseal', 'Meridian Seal', {
		onStart() { this.effectState.used = false; },
		onSourceDamagingHit(damage, target, source, move) {
			if (!foeHit(damage, target, source) || !target.hp || move.type !== 'Fighting' || this.effectState.used) return;
			this.effectState.used = true;
			if (target.getAbility().flags['cantsuppress']) return;
			if (target.hasItem('Ability Shield')) return;
			target.addVolatile('meridianseal', source, this.effect);
		},
		condition: {
			duration: 2,
			noCopy: true,
			onStart(pokemon, source) {
				this.add('-start', pokemon, 'Meridian Seal', '[from] ability: Meridian Seal', `[of] ${source}`);
				this.add('-endability', pokemon);
				this.singleEvent('End', pokemon.getAbility(), pokemon.abilityState, pokemon);
				pokemon.revertSuppressedRegionalForm();
			},
			onResidualOrder: 28,
			onEnd(pokemon) {
				delete pokemon.volatiles['meridianseal'];
				this.add('-end', pokemon, 'Meridian Seal');
				if (!pokemon.hp || pokemon.ignoringAbility()) return;
				this.add('-ability', pokemon, pokemon.getAbility().name, '[silent]');
				const event = pokemon.ability === 'neutralizinggas' ? 'SwitchIn' : 'Start';
				this.singleEvent(event, pokemon.getAbility(), pokemon.abilityState, pokemon);
			},
		},
	});
	add('rimeplate', 'Rimeplate', {
		onSourceModifyDamage(damage, source, target, move) {
			if (move.multihit && move.hit > 1) return this.chainModify(0.25);
		},
	});
	add('darkdominion', 'Dark Dominion', {
		...base.darkaura,
		onSourceDamagingHit(damage, target, source, move) {
			if (!foeHit(damage, target, source) || !target.hp || move.type !== 'Dark') return;
			const existing = target.volatiles['healblock'];
			if (existing) {
				existing.duration = Math.max(existing.duration || 0, 2);
			} else if (target.addVolatile('healblock', source, this.effect)) {
				target.volatiles['healblock'].duration = 2;
			}
		},
	});
	add('stormscales', 'Storm Scales', {
		flags: { breakable: 1 },
		onDamage(damage, target, source, effect) {
			if (skipPassiveComponent(this, target, 'stormscales')) return;
			if (damage > 0 && source && !target.isAlly(source) && effect?.effectType === 'Move' &&
				target.m.stormScalesEntry !== target.previouslySwitchedIn && target.getMoveHitData(effect).typeMod > 0) {
				return this.chainModify(0.75);
			}
		},
		onDamagingHit(damage, target, source, move) {
			if (foeHit(damage, target, source) && target.getMoveHitData(move).typeMod > 0) {
				target.m.stormScalesEntry = target.previouslySwitchedIn;
			}
		},
	});
	add('dreadwake', 'Dread Wake', {
		onSourceDamagingHit(damage, target, source, move) {
			if (!foeHit(damage, target, source) || !target.hp || source.m.dreadWakeEntry === source.previouslySwitchedIn ||
				!this.checkMoveMakesContact(move, source, target)) return;
			source.m.dreadWakeEntry = source.previouslySwitchedIn;
			this.boost({ spa: -1 }, target, source, this.effect);
		},
	});
	for (const [id, name, type] of [
		['dynamoheart', 'Dynamo Heart', 'Electric'],
		['furnaceheart', 'Furnace Heart', 'Fire'],
	] as const) {
		add(id, name, {
			...base.vitalspirit,
			onSourceDamagingHit(damage, target, source, move) {
				if (move.type !== type || !source.hp || !foeHit(damage, target, source) ||
					source.m.elementalHeartEntry === source.previouslySwitchedIn) return;
				source.m.elementalHeartEntry = source.previouslySwitchedIn;
				const stat = source.getStat('atk', false, true) >= source.getStat('spa', false, true) ? 'atk' : 'spa';
				this.boost({ [stat]: 1 }, source, source, this.effect);
			},
		});
	}
	add('leapoffaith', 'Leap of Faith', {
		onAfterMoveSecondarySelf(source, target, move) {
			if (move.id !== 'splash' || !source.hp || source.trapped || source.volatiles.commanded ||
				source.volatiles.puppetsnare || !this.canSwitch(source.side) ||
				source.m.leapOfFaithEntry === source.previouslySwitchedIn) return;
			source.m.leapOfFaithEntry = source.previouslySwitchedIn;
			source.switchFlag = true;
			this.add('-activate', source, 'ability: Leap of Faith');
		},
	});
	add('ashenwake', 'Ashen Wake', {
		onSourceDamagingHit(damage, target, source, move) {
			if (!foeHit(damage, target, source) || move.category !== 'Special' ||
				source.m.ashenWakeEntry === source.previouslySwitchedIn) return;
			for (const id of ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'gmaxsteelsurge', 'dragonrend']) {
				if (!source.side.removeSideCondition(id)) continue;
				source.m.ashenWakeEntry = source.previouslySwitchedIn;
				this.add('-sideend', source.side, 'move: ' + this.dex.conditions.get(id).name, '[from] ability: Ashen Wake');
				break;
			}
		},
	});
	add('afterglow', 'Afterglow', {
		onStart() {
			this.effectState.hadSun = ['sunnyday', 'desolateland'].includes(this.field.weather);
		},
		onWeatherChange(holder) {
			const hadSun = this.effectState.hadSun;
			this.effectState.hadSun = ['sunnyday', 'desolateland'].includes(this.field.weather);
			if (!hadSun || this.effectState.hadSun || !holder.hp || holder.beingCalledBack ||
				holder.m.afterglowEntry === holder.previouslySwitchedIn) return;
			if (this.heal(holder.baseMaxhp / 6, holder, holder, this.effect)) {
				holder.m.afterglowEntry = holder.previouslySwitchedIn;
			}
		},
	});
	function callStorm(this: Battle, source: Pokemon) {
		if (!source.hp || source.side.getSideCondition('mist') ||
			source.m.stormcallEntry === source.previouslySwitchedIn) return;
		if (source.side.addSideCondition('mist', source, this.dex.abilities.get('stormcall'))) {
			source.m.stormcallEntry = source.previouslySwitchedIn;
		}
	}
	add('stormcall', 'Stormcall', {
		onAfterMoveSecondarySelf(source, target, move) {
			if (move.id === 'dragondance') callStorm.call(this, source);
		},
		onSourceDamagingHit(damage, target, source, move) {
			if (foeHit(damage, target, source) && ['Water', 'Flying'].includes(move.type)) callStorm.call(this, source);
		},
	});
	add('shipwreck', 'Shipwreck', {
		onSourceDamagingHit(damage, target, source, move) {
			if (!foeHit(damage, target, source) || (move.type !== 'Water' && move.type !== 'Dark') ||
				source.m.shipwreckUsedEntry === source.previouslySwitchedIn) return;
			if (source.m.shipwreckEntry !== source.previouslySwitchedIn) {
				source.m.shipwreckEntry = source.previouslySwitchedIn;
				source.m.shipwreckHits = [];
			}
			const hits: { target: Pokemon, type: string }[] = source.m.shipwreckHits;
			const previous = hits.find(hit => hit.target === target);
			if (!previous) {
				hits.push({ target, type: move.type });
				return;
			}
			if (previous.type === move.type) return;
			previous.type = move.type;
			const item = target.takeItem(source);
			if (!item) return;
			source.m.shipwreckUsedEntry = source.previouslySwitchedIn;
			this.add('-enditem', target, item.name, '[from] ability: Shipwreck', `[of] ${source}`);
		},
	});
	add('crossguard', 'Crossguard', {
		flags: { breakable: 1 },
		onSourceDamagingHit(damage, target, source, move) {
			if (source.hp && foeHit(damage, target, source) && move.flags['slicing']) {
				source.addVolatile('crossguard', source, this.effect);
			}
		},
		onDamagePriority: -5,
		onDamage(damage, target, source, effect) {
			const guard = target.volatiles['crossguard'];
			if (!guard || damage <= 0 || !source || target.isAlly(source) ||
				effect?.effectType !== 'Move' || effect.category === 'Status') return;
			guard.guardedHit = effect;
			return this.modifyAbilityGuard(damage, 0.75);
		},
		onEnd(holder) {
			holder.removeVolatile('crossguard');
		},
		condition: {
			noCopy: true,
			onStart(holder) { this.add('-start', holder, 'Crossguard'); },
			onAfterDamageApplied(damage, target, source, effect) {
				if (damage > 0 && this.effectState.guardedHit === effect) target.removeVolatile('crossguard');
			},
			onEnd(holder) { this.add('-end', holder, 'Crossguard'); },
		},
	});
}
