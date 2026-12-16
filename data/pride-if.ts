import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

type Attack = ActiveMove & {
	greatFireIgnition?: boolean,
	obsessionHits?: Set<Pokemon>, packHits?: Set<Pokemon>, frenzyTarget?: Pokemon, frenzySpent?: boolean,
	firstMark?: Pokemon, packStrike?: boolean, dulled?: boolean, dollCrit?: boolean,
};
function family(attack: string) {
	return ` Fallen Smile boosts ${attack} attacks by 10% with a different role, plus 5% per lost role (max 20%). ` +
		'Burning, Volcanic and Superheated add 10 percentage points, even solo. ' +
		'With at least three different roles, the last survivor heals 1/4 HP once.';
}
export const PrideText = {
	falsememories: {
		name: 'False Memories',
		shortDesc: 'Natural Cure and Water STAB. A fallen Smile ally triggers a cure and team recovery once.',
		desc: 'Natural Cure and Water STAB. Healing moves restore 1/8 more max HP below half. Heal Pulse becomes Mercy’s Debt. Once per battle, when a Fallen Smile ally faints, cure status and heal 1/4 HP now or on return. The next different teammate to enter heals 1/8 HP.' + family('Water'),
	},
	predestinedend: {
		name: 'Predestined End',
		shortDesc: 'Magician. Punishes a repeated attack once per foe per entry. Future Sight becomes Written Fate.',
		desc: 'Magician. Once per foe per entry, take 30% less from its repeated attack. Your next damaging hit against that foe becomes super effective if neutral. Future Sight becomes Written Fate.' + family('Psychic'),
	},
	merchantofdeath: {
		name: 'Merchant of Death',
		shortDesc: 'Frisk. Once per entry, mark a foe. An ally’s next hit deals 25% more and heals the ally by 1/8.',
		desc: 'Frisk. Once per entry, Oil Delivery marks the first foe to survive a hit. A teammate’s next hit ' +
			'deals 25% more damage and restores 1/8 of that teammate’s max HP. The mark ends if the foe switches.' +
			family('Normal'),
	},
	worldinashes: {
		name: 'World in Ashes',
		shortDesc: 'Infiltrator. Hits and burns build Obsession. Will-O-Wisp becomes Capital Ablaze.',
		desc: 'Infiltrator. Will-O-Wisp becomes Capital Ablaze. Gain one Obsession per foe damaged per move and ' +
			'one per foe burned. Switching banks charges. First heals 1/8 HP, second reduces attack damage by 25%. ' +
			'Third starts The Great Fire once for three turns. It and Capital Ablaze ignite Flower Garden at stage 3+ ' +
			'unless rain or Water Sport prevents it. Fire moves gain STAB and 30% power, attacks ignore ' +
			'positive defenses. Each turn foes lose 1/16 HP (1/8 if burned). Cannot heal and loses 1/16 HP. Switching ends it. ' +
			'Hits have a 20% chance to burn a Hunted foe. A fallen Smile ally grants one Obsession. If KO’d by an attack during The Great Fire, the Nameless Flame burns the attacker.' + family('Fire'),
	},
	bloodstainedsmile: {
		name: 'Bloodstained Smile',
		shortDesc: 'Super Luck. Slices drain 1/4 or 1/3 on crits. Once below 25% HP, heals half and cures status.',
		desc: 'Super Luck. Night Slash becomes Crimson Carve. Slices without existing drain heal 1/4 of damage, or 1/3 on critical hits. ' +
			'Ignores positive Defense stages against foes below half HP. Once per battle, surviving below 1/4 HP ' +
			'activates Cursed Doll, curing status, restoring 50% max HP and guaranteeing the next slicing crit. ' +
			'Slices bypass Reflect against Hunted foes.' + family('slicing'),
	},
	witchbeasttamer: {
		name: 'Witchbeast Tamer',
		shortDesc: 'Unnerve. Hunts the first foe hit for +20% damage dealt and −20% received. Beat Up changes.',
		desc: 'Unnerve. Beat Up becomes Witchbeast Parade. Hunts the first foe damaged until it faints, even across ' +
			'switches. Deal 20% more and take 20% less against it. Feeding Frenzy counts each foe damaged per attack. ' +
			'First heals 1/8 HP. Second weakens the hunted foe’s next attack by 40%. Next damaging move adds one ' +
			'50-power adaptive Dark strike. Guiltylowe clears stat drops and heals 1/4 HP on the first KO of a Hunted foe per entry. Switching banks progress.' + family('Dark'),
	},
};

function marker(name: string): ConditionDataTable[ID] {
	return {
		name, noCopy: true,
		onStart(holder) { this.add('-start', holder, name, '[silent]'); },
		onEnd(holder) { this.add('-end', holder, name, '[silent]'); },
	};
}

function canCollect(merchant: Pokemon, attacker: Pokemon, foe: Pokemon, move: Effect) {
	return merchant && attacker?.hp && attacker !== merchant && attacker.isAlly(merchant) && !attacker.isAlly(foe) &&
		move?.effectType === 'Move' && move.category !== 'Status';
}

export const PrideConditions: ConditionDataTable = {
	constructioncharge: marker('Construction Charge'),
	sphereready: marker('Sphere Ready'),
	killingintent: marker('Killing Intent'),
	sublight: marker('Sublight'),
	memorygift: {
		name: 'Memory Gift',
		onSwitchInPriority: -2,
		onSwitchIn(target) {
			if (!target.hp || target === this.effectState.source) return;
			target.side.removeSideCondition('memorygift');
			this.heal(target.baseMaxhp / 8, target, target, this.dex.abilities.get('falsememories'));
		},
	},
	oildelivery: {
		...marker('Oil Delivery'),
		onSourceModifyDamage(damage, attacker, foe, move) {
			if (canCollect(this.effectState.source, attacker, foe, move)) return this.chainModify(1.25);
		},
		onAfterDamageApplied(damage, foe, attacker, move) {
			if (!damage || !canCollect(this.effectState.source, attacker, foe, move)) return;
			foe.removeVolatile('oildelivery');
			this.heal(attacker.baseMaxhp / 8, attacker, attacker, this.effect);
		},
	},
	obsessioncharge: marker('Obsession Charge'),
	obsessionguard: marker('Obsession Guard'),
	thegreatfire: {
		...marker('The Great Fire'), onStart(holder) {
			this.effectState.remaining = 3;
			this.add('-start', holder, 'The Great Fire', '[silent]');
		},
		onTryHeal() { return false; },
		onResidualOrder: 10,
		onResidual(holder) {
			for (const foe of holder.foes()) {
				if (foe.hp) this.damage(foe.baseMaxhp / (foe.status === 'brn' ? 8 : 16), foe, holder, this.effect);
			}
			if (this.effectState.protectedTurn !== this.turn) {
				this.damage(holder.baseMaxhp / 16, holder, holder, this.effect);
			}
			if (!--this.effectState.remaining) holder.removeVolatile('thegreatfire');
		},
	},
	dollrevenge: marker('Doll Revenge'),
	hunted: marker('Hunted'),
	frenzycharge: marker('Frenzy Charge'),
	frenzyready: marker('Frenzy Ready'),
	packfear: {
		...marker('Pack Fear'),
		onModifyMove(move: Attack, holder) {
			if (move.category !== 'Status') move.dulled = true;
		},
		onModifyDamage(damage, holder, foe, move: Attack) {
			if (move.dulled && !holder.isAlly(foe)) return this.chainModify(0.6);
		},
		onAfterMove(holder, target, move: Attack) {
			if (!move.dulled) return;
			for (const p of holder.foes()) {
				if (p.m.huntedFoe === holder) delete p.m.packFear;
			}
			holder.removeVolatile('packfear');
		},
	},
};

function role(mon: Pokemon) {
	switch (mon.ability) {
	case 'falsememories': case 'divineintervention': return 'healer';
	case 'predestinedend': case 'astralwitchcraft': return 'oracle';
	case 'merchantofdeath': return 'merchant';
	case 'worldinashes': case 'soulcremation': case 'hellfireeclipse': return 'pride';
	case 'bloodstainedsmile': case 'sirius': case 'omenedge': return 'smile';
	case 'witchbeasttamer': case 'froststalker': return 'tamer';
	}
}

// A role is lost only after its last user faints. Benched partners count in singles too.
function familyPower(battle: Battle, holder: Pokemon) {
	const own = role(holder);
	const partners = new Set<string>();
	const living = new Set<string>();
	for (const member of holder.side.pokemon) {
		const other = role(member);
		if (!other || other === own) continue;
		partners.add(other);
		if (member.hp) living.add(other);
	}
	const fire = ['burningterrain', 'volcanicterrain', 'superheatedterrain'].includes(battle.field.terrain);
	const team = partners.size ? 10 + 5 * Math.min(2, partners.size - living.size) : 0;
	if (team || fire) return battle.chainModify(1 + (team + (fire ? 10 : 0)) / 100);
}

function gain(battle: Battle, holder: Pokemon) {
	if (!holder.hp || holder.m.greatFireUsed) return;
	const n = holder.m.obsession = (holder.m.obsession || 0) + 1;
	if (n === 1) {
		holder.addVolatile('obsessioncharge');
		battle.heal(holder.baseMaxhp / 8, holder, holder, holder.getAbility());
	} else if (n === 2) {
		holder.removeVolatile('obsessioncharge');
		holder.addVolatile('obsessionguard');
	} else {
		holder.m.greatFireUsed = true;
		holder.removeVolatile('obsessionguard');
		holder.addVolatile('thegreatfire');
		// Resolve spread moves on the original field. Inherited charges can also ignite on entry.
		if (battle.field.flowerGardenStage() >= 3) {
			if (battle.activeMove && battle.activePokemon === holder) {
				(battle.activeMove as Attack).greatFireIgnition = true;
			} else {
				battle.field.igniteFlowerGarden(holder, holder.getAbility());
			}
		}
		battle.add('-message', "If I cannot defeat the hero... then I'll burn down the world that needs one!");
	}
}

function receive(battle: Battle, mon: Pokemon) {
	if (mon.m.memoryPending && role(mon) === 'healer') {
		delete mon.m.memoryPending;
		if (mon.status) mon.cureStatus();
		battle.heal(mon.baseMaxhp / 4, mon, mon, battle.dex.abilities.get('falsememories'));
	}
	if (mon.m.familyHeal) {
		delete mon.m.familyHeal;
		battle.add('-message', 'Somewhere along the way, they had become a family.');
		battle.heal(mon.baseMaxhp / 4, mon, mon, mon.getAbility());
	}
	// Pay the survivor heal before inherited Obsession can start The Great Fire.
	while (mon.m.inheritedObsession > 0 && role(mon) === 'pride') {
		mon.m.inheritedObsession--;
		gain(battle, mon);
	}
}

function familyFaint(this: Battle, fallen: Pokemon) {
	const group = fallen.side.pokemon.filter(p => role(p));
	const alive = group.filter(p => p.hp);
	for (const mon of alive) {
		if (role(mon) === 'healer' && !mon.m.memoryUsed && (!mon.isActive || !mon.ignoringAbility())) {
			mon.m.memoryUsed = mon.m.memoryPending = true;
			mon.side.addSideCondition('memorygift', mon, this.dex.abilities.get('falsememories'));
		}
		if (role(fallen) === 'smile' && role(mon) === 'pride') {
			mon.m.inheritedObsession = (mon.m.inheritedObsession || 0) + 1;
		}
		if (alive.length === 1 && !group.some(p => p.m.familyUsed) && new Set(group.map(role)).size >= 3) {
			mon.m.familyUsed = mon.m.familyHeal = true;
		}
		if (mon.isActive && !mon.ignoringAbility()) receive(this, mon);
	}
}

function huntedByAlly(holder: Pokemon, target: Pokemon) {
	return holder.side.pokemon.some(p => p.hp && role(p) === 'tamer' && p.m.huntedFoe === target);
}

const healer: AbilityDataTable[ID] = {
	...PrideText.falsememories, num: 34204, rating: 4, flags: {},
	onFaint: familyFaint,
	onStart(holder) { receive(this, holder); },
	onModifyMove(move) {
		if (this.movehasType(move, 'Water') && move.category !== 'Status') move.forceSTAB = true;
	},
	onTryHeal(amount, target, source, effect) {
		if (effect?.effectType === 'Move' && effect.flags.heal && target.hp * 2 < target.maxhp) {
			return amount + Math.floor(target.baseMaxhp / 8);
		}
	},
	onBasePower(power, holder, target, move) {
		if (this.movehasType(move, 'Water')) return familyPower(this, holder);
	},
};

type Prediction = { foe: Pokemon, last: ID, spent?: boolean, ready?: boolean };
function predictions(user: Pokemon): Prediction[] {
	user.abilityState.predictions ||= [];
	return user.abilityState.predictions;
}
const oracle: AbilityDataTable[ID] = {
	...PrideText.predestinedend, num: 34205, rating: 4, flags: {},
	onFaint: familyFaint,
	onStart(holder) { receive(this, holder); },
	onBasePower(power, holder, target, move) {
		if (this.movehasType(move, 'Psychic')) return familyPower(this, holder);
	},
	onSourceModifyDamage(damage, foe, holder, move: ActiveMove & { predictedBy?: Set<Pokemon> }) {
		const record = predictions(holder).find(p => p.foe === foe);
		if (record && !record.spent && record.last === move.id && (move.hit || 1) === 1) {
			(move.predictedBy ||= new Set()).add(holder);
		}
		if (move.predictedBy?.has(holder)) return this.chainModify(0.7);
	},
	onAfterDamageApplied(damage, holder, foe, move) {
		if (!damage || !holder.hp || !foe || holder.isAlly(foe) || move.effectType !== 'Move' ||
			move.category === 'Status' || (move.hit || 1) > 1) return;
		const records = predictions(holder);
		const record = records.find(p => p.foe === foe);
		if (!record) records.push({ foe, last: move.id });
		else if (!record.spent && record.last === move.id) {
			record.spent = record.ready = true;
			this.add('-activate', holder, 'ability: Predestined End', `[of] ${foe}`);
		} else record.last = move.id;
	},
	onSourceAfterDamageApplied(damage, target, holder, move) {
		if (!damage || move.effectType !== 'Move' || move.category === 'Status') return;
		const record = predictions(holder).find(p => p.foe === target);
		if (record) record.ready = false;
	},
};

export function foretold(holder: Pokemon, target: Pokemon) {
	return holder.abilityState.predictions?.some((p: Prediction) => p.foe === target && p.ready) &&
		holder.hasAbility('predestinedend');
}

const merchant: AbilityDataTable[ID] = {
	...PrideText.merchantofdeath, num: 33987, rating: 3.5, flags: {},
	onFaint: familyFaint,
	onStart(holder) { receive(this, holder); },
	onBasePower(power, holder, target, move) {
		if (this.movehasType(move, 'Normal')) return familyPower(this, holder);
	},
	onSourceAfterDamageApplied(damage, foe, holder, move: Attack) {
		if (this.effectState.delivered || !damage || !foe.hp || !holder.hp || holder.isAlly(foe) ||
			move.effectType !== 'Move' || move.category === 'Status' || foe.volatiles.oildelivery) return;
		if (foe.addVolatile('oildelivery', holder, this.effect)) this.effectState.delivered = true;
	},
};

const pride: AbilityDataTable[ID] = {
	...PrideText.worldinashes, num: 33984, rating: 4, flags: {},
	onFaint(holder, attacker, effect) {
		familyFaint.call(this, holder);
		if (!holder.volatiles.thegreatfire || !attacker?.hp || holder.isAlly(attacker) ||
			effect?.effectType !== 'Move' || effect.category === 'Status') return;
		if (attacker.trySetStatus('brn', holder, this.effect)) {
			this.add('-message', 'The Nameless Flame lingered in the ashes!');
		}
	},
	onAnyAfterAttackResolved(holder, target, move: Attack) {
		if (holder === this.effectState.target && move?.greatFireIgnition) this.field.igniteFlowerGarden(holder, move);
	},
	onStart(holder) {
		if (holder.m.obsession === 1) holder.addVolatile('obsessioncharge');
		if (holder.m.obsession === 2) holder.addVolatile('obsessionguard');
		receive(this, holder);
	},
	onEnd(holder) {
		holder.removeVolatile('obsessioncharge');
		holder.removeVolatile('obsessionguard');
		if (holder.beingCalledBack || !holder.hp) holder.removeVolatile('thegreatfire');
	},
	onModifyMove(move, holder) {
		if (holder.volatiles.thegreatfire && move.category !== 'Status') {
			move.ignorePositiveDefensive = true;
			if (this.movehasType(move, 'Fire')) move.forceSTAB = true;
		}
	},
	onBasePower(power, holder, target, move) {
		if (!this.movehasType(move, 'Fire')) return;
		if (holder.volatiles.thegreatfire) this.chainModify(1.3);
		return familyPower(this, holder);
	},
	onSourceModifyDamage(damage, source, holder) {
		if (holder.volatiles.obsessionguard && !holder.isAlly(source)) return this.chainModify(0.75);
	},
	onAnyAfterSetStatus(status, target, source) {
		if (status.id === 'brn' && source === this.effectState.target && !source.isAlly(target)) gain(this, source);
	},
	onSourceAfterDamageApplied(damage, target, holder, move: Attack) {
		if (!damage || !holder.hp || holder.isAlly(target) || move.effectType !== 'Move' ||
			move.category === 'Status' || move.obsessionHits?.has(target)) return;
		(move.obsessionHits ||= new Set()).add(target);
		gain(this, holder);
		const isVoid = holder.species.id === 'houndoomvoidmega';
		if (holder.ability === 'hellfireeclipse' && (isVoid || holder.species.id === 'houndoommega')) {
			if (!holder.m.greatFireUsed && holder.m.obsessionBonusTurn !== this.turn &&
				(['sunnyday', 'desolateland'].includes(holder.effectiveWeather()) ||
					(isVoid && this.field.isTerrain('newworldterrain')))) {
				holder.m.obsessionBonusTurn = this.turn;
				gain(this, holder);
			}
			// Check before this hit's secondary effect or Agony Flame can inflict a new burn.
			const fire = holder.volatiles.thegreatfire;
			if (fire && target.status === 'brn' && fire.protectedTurn !== this.turn) {
				fire.protectedTurn = this.turn;
				this.add('-message', holder.name + ' fed The Great Fire with its foe’s burn!');
			}
		}
		if (target.hp && !target.status && huntedByAlly(holder, target) && this.randomChance(1, 5)) {
			target.trySetStatus('brn', holder, this.effect);
		}
	},
};

export function ignorePackReflect(user: Pokemon, target: Pokemon, move: ActiveMove) {
	return move.flags.slicing && user.hasAbility('bloodstainedsmile') && huntedByAlly(user, target);
}

const smile: AbilityDataTable[ID] = {
	...PrideText.bloodstainedsmile, num: 33985, rating: 4, flags: {},
	onFaint: familyFaint,
	onStart(holder) {
		if (holder.m.dollCrit) holder.addVolatile('dollrevenge');
		receive(this, holder);
	},
	onEnd(holder) { holder.removeVolatile('dollrevenge'); },
	onBasePower(power, holder, target, move) {
		if (move.flags.slicing) return familyPower(this, holder);
	},
	onAfterDamageApplied(damage, holder) {
		if (damage && holder.hp && holder.hp * 4 < holder.maxhp && !holder.m.dollUsed) holder.m.dollPending = true;
	},
	onUpdate(holder) {
		if (!holder.m.dollPending) return;
		delete holder.m.dollPending;
		if (!holder.hp || holder.m.dollUsed) return;
		holder.m.dollUsed = holder.m.dollCrit = true;
		this.add('-message', 'Oh my... I was hoping we could play a little longer.');
		if (holder.status) holder.cureStatus();
		this.heal(holder.baseMaxhp / 2, holder, holder, this.effect);
		holder.addVolatile('dollrevenge');
	},
	onModifyMove(move: Attack, holder, target) {
		if (target && target.hp * 2 < target.maxhp && (move.overrideDefensiveStat === 'def' ||
			(!move.overrideDefensiveStat && move.category === 'Physical'))) move.ignorePositiveDefensive = true;
		if (move.flags.slicing && holder.m.dollCrit) move.dollCrit = move.willCrit = true;
	},
	onSourceAfterDamageApplied(damage, foe, holder, move: Attack) {
		if (!damage || !holder.hp || holder.isAlly(foe) || move.effectType !== 'Move' || !move.flags.slicing) return;
		if (move.dollCrit) {
			delete holder.m.dollCrit;
			holder.removeVolatile('dollrevenge');
		}
		// Native drain and Venam's 1/3 Poison drain already cover these hits.
		if (move.drain || (holder.ability === 'sirius' && this.movehasType(move, 'Poison'))) return;
		this.heal(damage / (foe.getMoveHitData(move).crit ? 3 : 4), holder, holder, this.effect);
	},
};

function refreshHunt(foe: Pokemon, leaving?: Pokemon) {
	if (!foe.hp || !foe.isActive) return;
	const hunters = foe.foes().filter(p =>
		p !== leaving && p.hp && p.m.huntedFoe === foe && role(p) === 'tamer' && !p.ignoringAbility());
	if (hunters.length) foe.addVolatile('hunted');
	else foe.removeVolatile('hunted');
	if (hunters.some(p => p.m.packFear)) foe.addVolatile('packfear');
	else foe.removeVolatile('packfear');
}

const tamer: AbilityDataTable[ID] = {
	...PrideText.witchbeasttamer, num: 33986, rating: 4, flags: {},
	onFaint: familyFaint,
	onBasePower(power, holder, target, move) {
		if (this.movehasType(move, 'Dark')) return familyPower(this, holder);
	},
	onStart(holder) {
		receive(this, holder);
		if (holder.m.frenzy) holder.addVolatile(holder.m.frenzy === 2 ? 'frenzyready' : 'frenzycharge');
		if (holder.m.huntedFoe) refreshHunt(holder.m.huntedFoe);
	},
	onEnd(holder) {
		holder.removeVolatile('frenzycharge');
		holder.removeVolatile('frenzyready');
		const foe = holder.m.huntedFoe;
		if (foe) refreshHunt(foe, holder);
	},
	onUpdate(holder) {
		const foe = holder.m.huntedFoe;
		if (foe?.isActive && !foe.volatiles.hunted) refreshHunt(foe);
	},
	onFoeFaint(foe, attacker, effect) {
		const holder = this.effectState.target;
		if (holder.m.huntedFoe === foe) {
			if (attacker === holder && holder.hp && effect?.effectType === 'Move' &&
				effect.category !== 'Status' && !holder.abilityState.packReward) {
				holder.abilityState.packReward = true;
				this.add('-message', 'Guiltylowe emerged from the shadows!');
				for (const stat of Object.keys(holder.boosts) as BoostID[]) {
					if (holder.boosts[stat] < 0) holder.boosts[stat] = 0;
				}
				this.add('-clearnegativeboost', holder, '[from] ability: Witchbeast Tamer');
				this.heal(holder.baseMaxhp / 4, holder, holder, this.effect);
			}
			delete holder.m.huntedFoe;
			delete holder.m.packFear;
		}
	},
	onModifyDamage(damage, holder, foe, move: Attack) {
		if (holder.m.huntedFoe === foe && move.firstMark !== foe) return this.chainModify(1.2);
	},
	onSourceModifyDamage(damage, foe, holder) {
		if (holder.m.huntedFoe === foe) return this.chainModify(0.8);
	},
	onSourceAfterDamageApplied(damage, foe, holder, move: Attack) {
		if (!damage || !holder.hp || holder.isAlly(foe) || move.effectType !== 'Move' || move.category === 'Status') return;
		if (move.packStrike) {
			if (holder.species.id === 'weavilemega' && holder.ability === 'froststalker' && foe.hp) {
				const block = foe.volatiles.healblock;
				if (block) block.duration = Math.max(block.duration ?? 0, 3);
				else if (foe.addVolatile('healblock', holder, this.effect)) foe.volatiles.healblock.duration = 3;
			}
			return;
		}
		if (move.packHits?.has(foe)) return;
		const count = (move.packHits ||= new Set()).size;
		move.packHits.add(foe);
		if (!holder.m.huntedFoe?.hp && foe.hp) {
			delete holder.m.packFear;
			move.firstMark = holder.m.huntedFoe = foe;
			refreshHunt(foe);
		}
		if (holder.m.frenzy === 2) {
			if (!count || move.frenzyTarget) {
				if (!move.frenzyTarget?.hp) move.frenzyTarget = foe;
			}
		} else if (holder.m.frenzy === 1) {
			holder.m.frenzy = 2;
			holder.removeVolatile('frenzycharge');
			holder.addVolatile('frenzyready');
			if (holder.m.huntedFoe?.hp) {
				holder.m.packFear = true;
				refreshHunt(holder.m.huntedFoe);
			}
		} else {
			holder.m.frenzy = 1;
			holder.addVolatile('frenzycharge');
			this.heal(holder.baseMaxhp / 8, holder, holder, this.effect);
		}
	},
	onAnyAfterAttackResolved(holder, target, move: Attack) {
		const foe = move?.frenzyTarget;
		if (holder !== this.effectState.target || !foe || move.frenzySpent || !holder.hp || !holder.isActive) return;
		move.frenzySpent = true;
		holder.m.frenzy = 0;
		holder.removeVolatile('frenzyready');
		if (!foe.isActive || !foe.hp) return;
		this.add('-message', "Everyone's here now! You weren't thinking of running away, were you?");
		const strike = this.dex.getActiveMove('witchbeastparade') as Attack;
		Object.assign(strike, {
			name: 'Feeding Frenzy', basePower: 50, multihit: undefined, packStrike: true,
			category: holder.getStat('atk', false, true) > holder.getStat('spa', false, true) ? 'Physical' : 'Special',
			onModifyMove: undefined, onAfterHit: undefined,
		});
		const previous = this.activeTarget;
		const original = holder.lastMoveUsed;
		this.actions.useMove(strike, holder, { target: foe, sourceEffect: this.effect });
		holder.lastMoveUsed = original;
		this.setActiveMove(move, holder, previous);
	},
};

// Preserve the Mega's own hooks and the original return conventions for vetoes and modifiers.
function extend(base: AbilityDataTable[ID], addition: AbilityDataTable[ID]) {
	for (const [key, value] of Object.entries(addition)) {
		if (!key.startsWith('on')) continue;
		const old = Reflect.get(base, key);
		if (typeof old !== 'function' || typeof value !== 'function') {
			Reflect.set(base, key, value);
			continue;
		}
		Reflect.set(base, key, function (this: Battle, ...args: unknown[]) {
			const result = old.apply(this, args);
			if (result === false || result === null || result === 0) return result;
			const second = value.apply(this, args);
			return second === undefined ? result : second;
		});
	}
}

export function installPrideAbilities(abilities: AbilityDataTable) {
	abilities.falsememories = { ...healer };
	extend(abilities.falsememories, abilities.naturalcure);
	extend(abilities.divineintervention, abilities.falsememories);
	abilities.predestinedend = { ...oracle };
	extend(abilities.predestinedend, abilities.magician);
	// Aegis Flame already includes Magician. Only add the new hooks once.
	extend(abilities.astralwitchcraft, oracle);
	abilities.merchantofdeath = { ...merchant };
	extend(abilities.merchantofdeath, abilities.frisk);
	abilities.worldinashes = { ...pride };
	extend(abilities.worldinashes, abilities.infiltrator);
	extend(abilities.soulcremation, abilities.worldinashes);
	extend(abilities.hellfireeclipse, abilities.worldinashes);
	extend(abilities.sirius, smile); // Whiplash already supplies Super Luck.
	abilities.bloodstainedsmile = { ...smile, onModifyCritRatio: abilities.superluck.onModifyCritRatio };
	extend(abilities.omenedge, abilities.bloodstainedsmile);
	abilities.witchbeasttamer = { ...tamer };
	extend(abilities.witchbeasttamer, abilities.unnerve);
	extend(abilities.froststalker, abilities.witchbeasttamer);
	addPrideText(abilities);
}

export function addPrideText(entries: Record<Lowercase<string>, { shortDesc?: string, desc?: string }>) {
	for (const [id, extra, short] of [
		['divineintervention', healer, 'Vital Signs + False Salvation + Regenerator + False Memories.'],
		['astralwitchcraft', oracle, 'Magic Guard + Predestined End. Status and Hexfire drops build Hex Pressure.'],
		['soulcremation', pride, 'Soul Siphon + Flame Body + World in Ashes.'],
		['hellfireeclipse', pride, 'Dark Aura + Agony Flame + World in Ashes. Sun speeds up Obsession.'],
		['sirius', smile, 'Whiplash, Venam’s Strike and Bloodstained Smile. Poison Fang becomes Drake Fang.'],
		['omenedge', smile, 'Sharpness + Disaster Call + Bloodstained Smile. Razor Wind, bites and slices build Ill Omen.'],
		['froststalker', tamer,
			'Stakeout + Sharpness + Refrigerate + Witchbeast Tamer. Feeding Frenzy blocks healing.'],
	] as const) {
		const entry = entries[id];
		if (!entry?.shortDesc) continue;
		entry.shortDesc = short;
		if (!entry.desc?.includes(extra.name + ': ')) {
			entry.desc = (entry.desc || '') + ' ' + extra.name + ': ' + (extra.desc || '');
			if (id === 'hellfireeclipse') {
				entry.desc += ' The first damaging hit each turn in sun grants one extra Obsession. Void Mega also ' +
					'gets this bonus on New World. Hitting an already burned foe during The Great Fire prevents ' +
					'its self-damage that turn.';
			}
			if (id === 'froststalker') entry.desc += ' Feeding Frenzy’s extra hit blocks healing for 3 turns.';
		}
	}
}
