import type { AbilityDataTable } from '../sim/dex-abilities';
import { composeSelectedAbility } from './selected-mega-simplifications';
import { AbilityComponents } from './ability-components';
import { entryHazards } from './dune-carver';
import { fossilText } from './fossil-text';

export function installRelicAbilities(a: AbilityDataTable) {
	let num = 35610;
	for (const id of Object.keys(fossilText) as (keyof typeof fossilText)[]) {
		if (id !== 'relicmishap') a[id] = { ...fossilText[id], flags: { breakable: 1 }, rating: 4, num: num++ };
		// Relic Apex needs the additional Relic Wing hooks installed below.
		if (id !== 'relicapex') composeSelectedAbility(a, id, AbilityComponents[id]);
	}

	// Each effect uses the actual hit, so a miss or Substitute never spends the perk.
	for (const id of ['relicspiral', 'relicedge', 'relicshell', 'reliccrown'] as const) {
		a[id].onSourceDamagingHit = function (damage, target, source, move) {
			if (!damage || !source.hp || source.isAlly(target) || this.effectState.relicTurn === this.turn) return;
			switch (id) {
			case 'relicspiral':
				if (!(this.movehasType(move, 'Water') || this.movehasType(move, 'Rock'))) return;
				for (const hazard of entryHazards) {
					const state = source.side.getSideConditionData(hazard);
					if (!state) continue;
					const layers = (state.layers || 1) - 1;
					if (layers) state.layers = layers;
					else source.side.removeSideCondition(hazard);
					const name = this.dex.conditions.get(hazard).name;
					this.add('-sideend', source.side, name, '[from] ability: Relic Spiral', `[of] ${source}`);
					for (let i = 0; i < layers; i++) this.add('-sidestart', source.side, name);
					break;
				}
				break;
			case 'relicedge':
				if (!move.flags.slicing && move.id !== 'ancientpower') return;
				this.heal(source.baseMaxhp / (source.hp * 2 <= source.maxhp ? 4 : 8), source, source, this.effect);
				break;
			case 'relicshell':
				if (!move.recoil && move.id !== 'ancientpower') return;
				this.boost({ def: 1 }, source, source, this.effect);
				break;
			case 'reliccrown':
				if (!target.hp || source.effectiveWeather() !== 'sandstorm' ||
					(!move.flags.bite && move.id !== 'ancientpower')) return;
				this.boost({ def: -1 }, target, source, this.effect);
				break;
			}
			this.effectState.relicTurn = this.turn;
		};
	}
	a.relicwing.onSourceAfterFaint = function (length, target, source, effect) {
		if (!source.hp || source.isAlly(target) || effect?.effectType !== 'Move' ||
			!(this.movehasType(effect, 'Rock') || this.movehasType(effect, 'Flying'))) return;
		source.side.addSideCondition('tailwind', source, this.effect);
	};
	composeSelectedAbility(a, 'relicapex', AbilityComponents.relicapex, true);
	a.relicroot.onModifySTAB = function (stab, source, target, move) {
		if (move.type === 'Ground') return Math.max(stab, 1.5);
	};
	a.relicroot.onSourceModifyDamage = function (damage, source, holder, move) {
		if (['Rock', 'Poison'].includes(move.type)) return this.chainModify(0.5);
	};
	a.relicclaw.onModifySTAB = a.abyssalclaws.onModifySTAB;
	a.relicclaw.onSourceModifyDamage = a.abyssalclaws.onSourceModifyDamage;
	a.primevalhunt.onSourceDamagingHit = function (damage, target, source, move) {
		if (damage && target.hp && !source.isAlly(target) && typeof move.multihit === 'number' &&
			move.multihit > 1 && move.hit === move.multihit) this.boost({ def: -1 }, target, source, this.effect);
	};
	a.relicscale.onSourceModifyDamage = function (damage, source, holder, move) {
		if (holder.hp > holder.maxhp / 2 && !holder.isAlly(source) && holder.getMoveHitData(move).typeMod > 0) {
			return this.chainModify(0.6);
		}
	};
	a.relicscale.onDamagingHit = function (damage, holder, source, move) {
		if (!damage || !holder.hp || holder.isAlly(source) || this.effectState.relicUsed ||
			holder.getMoveHitData(move).typeMod <= 0) return;
		this.effectState.relicUsed = true;
		this.heal(holder.baseMaxhp / 6, holder, holder, this.effect);
	};
	for (const id of ['relicimpact', 'relicfury', 'relicwall'] as const) {
		a[id].onDamagingHit = function (damage, holder, source) {
			if (!damage || !holder.hp || source.isAlly(holder) || this.effectState.relicUsed) return;
			if (id === 'relicwall') {
				holder.side.addSideCondition('mist', holder, this.effect);
				this.heal(holder.baseMaxhp / 16, holder, holder, this.effect);
			} else {
				if (holder.hp * 2 > holder.maxhp) return;
				if (id === 'relicimpact' && holder.boosts.atk < 0) {
					holder.setBoost({ atk: 0 });
					this.add('-setboost', holder, 'atk', 0, '[from] ability: Relic Impact');
				}
				const boosts: SparseBoostsTable = { spe: 1 };
				if (id === 'relicfury') boosts[holder.getStat('atk') >= holder.getStat('spa') ? 'atk' : 'spa'] = 1;
				this.boost(boosts, holder, holder, this.effect);
			}
			this.effectState.relicUsed = true;
		};
	}
	a.relicveil.onStart = function (holder) {
		this.field.setWeather('hail', holder, this.effect);
		holder.side.addSideCondition('mist', holder, this.effect);
	};
	a.relicveil.onModifySTAB = a.auroracurrent.onModifySTAB;
	a.relicveil.onModifyMove = a.auroracurrent.onModifyMove;

	const absorb = a.relicsurge.onTryHit;
	if (typeof absorb !== 'function') throw new Error('Relic Surge requires Volt Absorb');
	a.relicsurge.onTryHit = function (target, source, move) {
		const result = absorb.call(this, target, source, move);
		if (result === null) {
			target.addVolatile('charge', target, this.effect);
			this.boost({ spe: 1 }, target, target, this.effect);
		}
		return result;
	};
	a.relicchill.onSourceDamagingHit = function (damage, target, source, move) {
		if (!damage || !target.hp || source.isAlly(target) || !this.movehasType(move, 'Electric') ||
			!['hail', 'snow'].includes(source.effectiveWeather())) return;
		if (this.effectState.chillMove !== move) {
			this.effectState.chillMove = move;
			this.effectState.chilled = new Set<Pokemon>();
		}
		if (this.effectState.chilled.has(target)) return;
		this.effectState.chilled.add(target);
		this.boost({ spe: -1 }, target, source, this.effect);
	};
	a.relicfang.onSourceDamagingHit = function (damage, target, source, move) {
		if (!damage || !source.hp || source.isAlly(target) || !move.flags.bite ||
			this.effectState.fangTurn === this.turn) return;
		this.effectState.fangTurn = this.turn;
		this.heal(source.baseMaxhp / 16, source, source, this.effect);
	};
	a.relicfloe.onSourceModifyDamage = function (damage, source, holder, move) {
		if (!holder.moveThisTurn && !holder.isAlly(source) && move.category !== 'Status') return this.chainModify(0.8);
	};
}
