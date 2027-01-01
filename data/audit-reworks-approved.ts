import type { AbilityDataTable } from '../sim/dex-abilities';
import { misalignedStarsEffect } from './nov16-balance-descriptions';
export const relentlessHuntFields = [
	'caveterrain', 'fairytaleterrain', 'volcanicterrain', 'crystalcavernterrain', 'bigtopterrain',
	'rockyterrain', 'mountainterrain', 'snowymountainterrain', 'newworldterrain', 'dragonsdenterrain',
];

function gainsHuntPriority(field: Field, move: ActiveMove) {
	return move.category !== 'Status' && move.basePower <= (field.isTerrain('coldeclipseterrain') ? 70 : 60);
}

export const AuditReworkDescriptions: Record<string, { shortDesc: string, desc: string }> = {
	cursedkeepsake: {
		shortDesc: 'Once per entry: curses an attacker. Cursed foes deal 20% less; own Curse heals.',
		desc: 'Once per entry, an opposing attack damaging its HP curses its surviving attacker if not already cursed. Its ability-applied Curse deals 1/8 max HP per turn. Cursed opponents deal 20% less attack damage. While active, heals half the actual damage its own Curse causes.',
	},
	cursedmarionette: {
		shortDesc:
			'Cursed Body. Curse foes with status moves. Deal 20% more damage to cursed foes.',
		desc: 'Cursed Body. Once per foe per entry, a successful status move curses it for 1/8 HP each turn. Attacks against cursed foes gain 20% power and have a 30% chance per move to disable their last move.',
	},
	reapersgrip: {
		shortDesc:
			'Misaligned Stars. Haunted Aura. Ghost drain doubles in Haunted Aura.',
		desc: misalignedStarsEffect +
			' Entry creates 5-turn Haunted Aura: all Ghost attacks gain 20% power. Ghost attacks drain 25% of opposing HP damage during Haunted Aura and 12.5% otherwise. Later entries can create the Aura again, but ability restarts cannot. Suppression stops new triggers and holder benefits; an existing Aura persists.',
	},
	bewitchingmajesty: {
		shortDesc: 'Priority protection, Silent Reprisal and stronger Mourning Mist. G-Max Smite can create Woods.',
		desc: 'Protects its side from priority. Silent Reprisal grants Misaligned Stars and Shared Anguish. Enhanced Mourning Mist sets Misty Aura for 5 turns on entry. Deals 15% more attack damage per fainted ally and takes 10% less per fainted foe, counting up to five each. After a faint, heals the active team by 1/8 max HP once per turn. G-Max Smite hitting an already confused foe can turn this mist into Bewitched Woods for 5 turns and cure one ally’s status, preferring a teammate.',
	},
	relentlesshunt: {
		shortDesc: 'Rough Skin. Low-power attacks gain +1 priority and field power boosts.',
		desc: 'Rough Skin. Damaging moves up to 60 base power gain +1 priority, or up to 70 on Cold Eclipse. Priority-boosted attacks gain 1.3x power in Cave, Fairy Tale, Volcanic, Crystal Cavern, Big Top, Rocky, Mountain, Snowy Mountain, New World and Dragon’s Den.',
	},
};
function entry(pokemon: Pokemon, id: string) {
	if (!pokemon.volatiles[id]) pokemon.addVolatile(id);
	return pokemon.volatiles[id];
}
function auraEntry(battle: Battle, pokemon: Pokemon, ability: string, aura: string, field: string) {
	if (pokemon.volatiles[ability]) return;
	pokemon.addVolatile(ability);
	if (battle.field.isTerrain(field)) return;
	if (battle.field.setAura(aura, 5, pokemon, battle.dex.abilities.get(ability)))
		battle.add(
			'-message',
			aura === 'hauntedaura' ?
				'Reaper’s Grip opened a passage for wandering spirits!' :
				'Bewitching Majesty filled the air with a strange hush!',
		);
}
function convert(battle: Battle, source: Pokemon, ability: string, aura: string, field: string) {
	if (!source.hp || !source.isActive || !battle.field.isAura(aura) || battle.field.isTerrain(field))
		return;
	// These custom Auras can only develop through the holder’s deliberate trigger.
	if (battle.field.changeTerrain(field, source, battle.dex.abilities.get(ability))) {
		battle.field.setTerrainDuration(5);
		if (battle.field.isAura(aura)) battle.field.clearAura(false);
		battle.add(
			'-message',
			aura === 'hauntedaura' ?
				'The claimed soul drew the battlefield into the beyond!' :
				'The bewildered foe’s thoughts drew the woods into reality!',
		);
		return true;
	}
}
function fallen(holder: Pokemon, allied: boolean) {
	let count = 0;
	for (const side of holder.battle.sides) {
		if ((side === holder.side || side === holder.side.allySide) !== allied) continue;
		for (const p of side.pokemon) {
			if (p.fainted && ++count === 5) return count;
		}
	}
	return count;
}

function mourningEffects(max: boolean): Pick<AbilityDataTable[ID],
	'onStart' | 'onModifyDamage' | 'onSourceModifyDamage' | 'onAnyFaint' | 'onAnyFaintPriority'> {
	const id = max ? 'bewitchingmajesty' : 'mourningmist';
	return {
		onStart(holder) {
			if (holder.volatiles[id]) return;
			holder.addVolatile(id);
			const duration = max ? 5 : 3;
			if (this.field.isAura('mistyterrain') && this.field.auraTurns >= duration) return;
			this.field.setAura('mistyterrain', duration, holder, this.dex.abilities.get(id), true);
		},
		onModifyDamage(damage, source, target) {
			if (source.isAlly(target)) return;
			const count = fallen(source, true);
			if (count) return this.chainModify(1 + count * (max ? 0.15 : 0.05));
		},
		onSourceModifyDamage(damage, source, target) {
			if (source.isAlly(target)) return;
			const count = fallen(target, false);
			if (count) return this.chainModify(1 - count * (max ? 0.10 : 0.03));
		},
		onAnyFaintPriority: max ? 1 : 0,
		onAnyFaint() {
			const holder: Pokemon = this.effectState.target;
			if (!holder.hp || holder.side.mourningHealTurn === this.turn) return;
			holder.side.mourningHealTurn = this.turn;
			for (const ally of holder.alliesAndSelf()) {
				if (ally.hp) this.heal(ally.baseMaxhp / (max ? 8 : 16), ally, holder, this.dex.abilities.get(id));
			}
		},
	};
}

export function installAuditReworks(a: AbilityDataTable) {
	a.cursedkeepsake = {
		name: 'Cursed Keepsake',
		num: a.cursedkeepsake.num,
		rating: 3,
		flags: {},
		condition: { noCopy: true },
		onDamagingHit(damage, target, source, move) {
			if (
				!source?.hp ||
				source.isAlly(target) ||
				damage <= 0 ||
				!target.hp ||
				source.volatiles.curse
			)
				return;
			const state = entry(target, 'cursedkeepsake');
			if (state.spent) return;
			if (source.addVolatile('curse', target, this.dex.abilities.get('cursedkeepsake'))) {
				state.spent = true;
				this.add('-message', 'The discarded keepsake clung to its attacker!');
			}
		},
		onSourceModifyDamage(damage, source, target, move) {
			if (!source.isAlly(target) && source.volatiles.curse && move.category !== 'Status')
				return this.chainModify(0.8);
		},
	};
	a.cursedmarionette = {
		name: 'Cursed Marionette',
		num: a.cursedmarionette.num,
		rating: 4,
		flags: {},
		condition: { noCopy: true },
		onAnyAfterSuccessfulStatusHit(target, source, move) {
			if (this.effectState.target !== source) return;
			if (
				!target?.hp ||
				!source.hp ||
				target.isAlly(source) ||
				target.volatiles.curse ||
				move.hasBounced
			)
				return;
			const state = entry(source, 'cursedmarionette');
			const targets: Pokemon[] = (state.targets ||= []);
			if (targets.includes(target)) return;
			if (target.addVolatile('curse', source, this.dex.abilities.get('cursedmarionette'))) {
				targets.push(target);
				this.add('-message', 'The marionette’s strings caught another soul!');
			}
		},
		onBasePower(basePower, source, target, move) {
			if (!target.isAlly(source) && target.volatiles.curse && move.category !== 'Status')
				return this.chainModify(1.2);
		},
		onDamagingHit: a.cursedbody.onDamagingHit,
		onFaint: a.cursedbody.onFaint,
		onSourceDamagingHit(damage, target, source, move) {
			if (!damage || !target.hp || source.isAlly(target) || !target.volatiles.curse ||
				target.volatiles.disable || move.flags.futuremove) return;
			const last = target.lastMove;
			if (!last || last.id === 'struggle' || last.isMax || last.isZOrMaxPowered || !target.getMoveData(last.id)?.pp) return;
			const hit = target.getMoveHitData(this.activeMove || move);
			if (hit.marionetteChecked) return;
			hit.marionetteChecked = true;
			if (this.randomChance(3, 10)) target.addVolatile('disable', source, this.effect);
		},
	};
	a.reapersgrip = {
		name: "Reaper's Grip",
		num: a.reapersgrip.num,
		rating: 5,
		flags: {},
		condition: { noCopy: true },
		onStart(pokemon) {
			auraEntry(this, pokemon, 'reapersgrip', 'hauntedaura', 'hauntedterrain');
		},
		onSourceDamagingHit(damage, target, source, move) {
			if (damage > 0 && source.hp && !source.isAlly(target) && this.movehasType(move, 'Ghost'))
				this.heal(damage / (this.field.isAura('hauntedaura') ? 4 : 8), source, target, 'drain');
		},

	};
	a.mourningmist = {
		name: 'Mourning Mist', num: 47633, rating: 3.5, flags: { breakable: 1 },
		condition: { noCopy: true },
		...mourningEffects(false),
	};
	a.bewitchingmajesty = {
		name: 'Bewitching Majesty',
		num: a.bewitchingmajesty.num,
		rating: 5,
		flags: { breakable: 1 },
		condition: { noCopy: true },
		...mourningEffects(true),
		onFoeTryMove: a.queenlymajesty.onFoeTryMove,
		onModifyMove(move, source) {
			if (move.id === 'gmaxsmite')
				(move as ActiveMove & { bewitchedTargets?: Pokemon[] }).bewitchedTargets = source
					.foes()
					.filter(p => !!p.volatiles.confusion);
		},
		onSourceDamagingHit(damage, target, source, move) {
			if (
				damage > 0 &&
				!source.isAlly(target) &&
				(move as ActiveMove & { bewitchedTargets?: Pokemon[] }).bewitchedTargets?.includes(target)
			)
				(move as ActiveMove & { bewitchedReady?: boolean }).bewitchedReady = true;
		},
		onAfterMove(source, target, move) {
			if (!(move as ActiveMove & { bewitchedReady?: boolean }).bewitchedReady ||
				this.field.auraState.sourceEffect?.id !== 'bewitchingmajesty' ||
				!convert(this, source, 'bewitchingmajesty', 'mistyterrain', 'bewitchedwoodsterrain')) return;
			const recipient = source.adjacentAllies().find(p => p.hp && p.status) || source;
			if (recipient.status) recipient.cureStatus();
		},
	};
	a.relentlesshunt.onModifyPriority = function (priority, source, target, move) {
		if (gainsHuntPriority(this.field, move)) return priority + 1;
	};
	a.relentlesshunt.onBasePower = function (bp, source, target, move) {
		if (!gainsHuntPriority(this.field, move) || !this.field.isTerrain(relentlessHuntFields)) return;
		const attack = this.activeMove;
		if (this.activePokemon === source && attack?.id === move.id && !attack.relentlessHuntAnnounced) {
			attack.relentlessHuntAnnounced = true;
			this.add('-message', `Relentless Hunt powered up ${move.name}!`);
		}
		return this.chainModify(1.3);
	};
	for (const [id, text] of Object.entries(AuditReworkDescriptions))
		Object.assign(a[id as keyof AbilityDataTable], text);
}
