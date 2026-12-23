import { glaciationStep, courtFrost } from './colourless-court';
import type { AbilityDataTable } from '../sim/dex-abilities';
import type { ConditionDataTable } from '../sim/dex-conditions';

export const contractText = {
	frozenpromise: {
		name: 'Frozen Promise',
		shortDesc: 'First hit each entry deals 25% less. Ice and Fairy hits can frostbite and build toward hail.',
		desc: 'Immune to hail damage. The first damaging enemy hit per entry deals 25% less damage. ' +
			'Later hits from frostbitten foes deal 15% less. Ice and Fairy attacks have at least a 20% frostbite chance. ' +
			'Glaciation gains one charge per foe damaged by these moves, plus one per turn for inflicting frostbite. ' +
			'Switching saves charges. At three, Puck summons five turns of hail once per battle. For three turns or ' +
			'until switching, Ice moves gain 25% power and ignore the Ice type’s resistance, and special attacks deal ' +
			'20% less damage. Fainting before awakening instead summons hail and lowers all foes’ Speed by 1.',
	},
	spiritknight: {
		name: 'Spirit Knight',
		shortDesc: 'Inner Focus. Slices gain 20% power. Alternate attack types to ready Rainbow Sword.',
		desc: 'Inner Focus. Slicing attacks gain 20% power. Spirit Harmony adds two spirits for the first damaging ' +
			'attack against a foe and each change of attack type. Repeats and switches keep progress. At two, heal ' +
			'1/16 HP. At four, clear Attack and Sp. Atk drops. At six, Rainbow Sword empowers the next successful ' +
			'slice. It gains 50% power instead, ' +
			'ignores positive defensive stages and uses the best type among its own and the last two charged types, ' +
			'keeping original STAB. Then the cycle resets.',
	},
};

export function addContractText(entries: Record<Lowercase<string>, { shortDesc?: string, desc?: string }>) {
	for (const [id, key, summary] of [
		['auroradomain', 'frozenpromise', 'Aurora Current + Refrigerate + Frozen Promise. Fainting grants Aurora Veil.'],
		['argentdevotion', 'spiritknight',
			'Spirit Knight + Last Colour. First slicing hit readies a 30% contact parry and Veil Slash riposte.'],
	] as const) {
		const entry = entries[id];
		if (!entry.shortDesc) continue;
		entry.desc = (entry.desc || entry.shortDesc) + ' ' + contractText[key].name + ': ' + contractText[key].desc;
		entry.shortDesc = summary;
	}
}

function marker(name: string): ConditionDataTable[ID] {
	return {
		name, noCopy: true,
		onStart(p) { this.add('-start', p, name, '[silent]'); },
		onEnd(p) { this.add('-end', p, name, '[silent]'); },
	};
}

export const contractConditions: ConditionDataTable = {
	sanctuarycharge: marker('Sanctuary Charge'),
	sanctuaryready: marker('Sanctuary Ready'),
	iceaegis: marker('Ice Aegis'),
	glaciationone: marker('Glaciation One'), glaciationtwo: marker('Glaciation Two'),
	beastoftheend: { ...marker('Beast of the End'), duration: 3 },
	harmonytwo: marker('Harmony Two'), harmonyfour: marker('Harmony Four'), rainbowsword: marker('Rainbow Sword'),
};

const glaciation = ['glaciationone', 'glaciationtwo'];
const harmony = ['harmonytwo', 'harmonyfour', 'rainbowsword'];
function showMeter(p: Pokemon, states: string[], step = 0) {
	for (const id of states) {
		if (id === states[step - 1]) {
			if (!p.volatiles[id]) p.addVolatile(id);
		} else if (p.volatiles[id]) p.removeVolatile(id);
	}
}

type ContractMove = ActiveMove & {
	iceVictims?: Set<Pokemon>, harmonyHit?: boolean, rainbowSword?: boolean,
};

function summonHail(battle: Battle, p: Pokemon) {
	if (battle.field.weather === 'hail') {
		const state = battle.field.weatherState;
		if (state.duration && state.duration < 5) {
			state.duration = 5;
			battle.add('-weather', 'Hail', '[turns] 5', '[silent]');
		}
	} else {
		battle.field.setWeather('hail', p, battle.dex.abilities.get('frozenpromise'));
	}
}

export function addIce(battle: Battle, p: Pokemon, amount: number) {
	if (!amount || p.m.puckUsed || !p.hp || !p.isActive) return;
	p.m.glaciation = (p.m.glaciation || 0) + amount;
	glaciationStep(p, p.m.glaciation - amount, p.m.glaciation);
	showMeter(p, glaciation, p.m.glaciation);
	if (p.m.glaciation < 3) return;
	p.m.glaciation = 0;
	p.m.puckUsed = true;
	p.addVolatile('beastoftheend');
	battle.add('-message', 'Puck awakened as the Beast of the End!');
	summonHail(battle, p);
}

function installPromise(abilities: AbilityDataTable, id: 'frozenpromise' | 'auroradomain' | 'mourningsnow') {
	const base = abilities[id];
	abilities[id] = {
		...abilities.icebody, ...base,
		onStart(p) {
			base.onStart?.call(this, p);
			if (p.m.iceAegisEntry !== p.previouslySwitchedIn) p.addVolatile('iceaegis');
			showMeter(p, glaciation, p.m.glaciation);
		},
		onEnd(p) {
			base.onEnd?.call(this, p);
			showMeter(p, glaciation);
			p.removeVolatile('iceaegis');
		},
		onImmunity(type) {
			if (type === 'hail') return false;
		},
		onSourceModifyDamage(damage, source, p, move) {
			base.onSourceModifyDamage?.call(this, damage, source, p, move);
			if (!source || source.isAlly(p) || move?.effectType !== 'Move') return;
			if (p.volatiles.iceaegis) this.chainModify(0.75);
			else if (source.status === 'frz') this.chainModify(0.85);
			if (p.volatiles.beastoftheend && move.category === 'Special') this.chainModify(0.8);
		},
		onAfterDamageApplied(damage, p, source, effect) {
			base.onAfterDamageApplied?.call(this, damage, p, source, effect);
			if (damage > 0 && source && !p.isAlly(source) && effect.effectType === 'Move' && p.removeVolatile('iceaegis')) {
				p.m.iceAegisEntry = p.previouslySwitchedIn;
			}
		},
		onModifyMove(move, p, foe) {
			base.onModifyMove?.call(this, move, p, foe);
			if (id === 'mourningsnow' && move.secondaries) {
				const frost = move.secondaries.filter(s => s.status === 'frz');
				if (frost.length > 1) {
					const chance = Math.max(...frost.map(s => s.chance ?? 100));
					move.secondaries = [...move.secondaries.filter(s => s.status !== 'frz'), { status: 'frz', chance }];
				}
			}
			if (move.category === 'Status' || !this.movehasType(move, ['Ice', 'Fairy'])) return;
			const effects = move.secondaries || (move.secondary ? [move.secondary] : []);
			const frost = effects.find(s => s.status === 'frz');
			if (!frost) move.secondaries = [...effects, { chance: 20, status: 'frz' }];
			else if ((frost.chance ?? 100) < 20) {
				move.secondaries = effects.map(s => s === frost ? { ...s, chance: 20 } : s);
			}
			if (!p.volatiles.beastoftheend || !this.movehasType(move, 'Ice')) return;
			const previous = move.onEffectiveness;
			move.onEffectiveness = function (mod, target, type, hit) {
				const result = previous?.call(this, mod, target, type, hit);
				return type === 'Ice' && (result ?? mod) < 0 ? 0 : result;
			};
		},
		onBasePower(bp, p, target, move) {
			const result = base.onBasePower?.call(this, bp, p, target, move);
			if (p.volatiles.beastoftheend && this.movehasType(move, 'Ice')) this.chainModify(1.25);
			return result;
		},
		onSourceAfterDamageApplied(damage, foe, p, move: ContractMove) {
			if (damage > 0 && !p.m.puckUsed && !p.isAlly(foe) && move.effectType === 'Move' &&
				move.category !== 'Status' && !move.flags.futuremove && this.movehasType(move, ['Ice', 'Fairy'])) {
				(move.iceVictims ||= new Set()).add(foe);
			}
		},
		onSourceAfterSetStatus(status, foe, p) {
			if (status.id !== 'frz' || p.isAlly(foe) || p.m.frostTurn === this.turn) return;
			p.m.frostTurn = this.turn;
			courtFrost(p, foe);
			addIce(this, p, 1);
		},
		onAnyAfterAttackResolved(p, target, move: ContractMove) {
			base.onAnyAfterAttackResolved?.call(this, p, target, move);
			if (p !== this.effectState.target || !move?.iceVictims) return;
			addIce(this, p, move.iceVictims.size);
			delete move.iceVictims;
		},
		onFaint(p, source, effect) {
			base.onFaint?.call(this, p, source, effect);
			if (p.m.puckUsed) return;
			p.m.puckUsed = true;
			p.m.glaciation = 0;
			this.add('-message', 'You took away my reason to exist.');
			summonHail(this, p);
			for (const foe of p.foes()) if (foe.hp) this.boost({ spe: -1 }, foe, p, this.effect);
		},
	};
}

function installKnight(abilities: AbilityDataTable, id: 'spiritknight' | 'argentdevotion') {
	const base = abilities[id];
	abilities[id] = {
		...base,
		onStart(p) {
			base.onStart?.call(this, p);
			showMeter(p, harmony, p.m.spiritTypes?.length);
		},
		onEnd(p) {
			base.onEnd?.call(this, p);
			showMeter(p, harmony);
		},
		onModifyMove(move: ContractMove, p, foe) {
			base.onModifyMove?.call(this, move, p, foe);
			if (move.category === 'Status' || !move.flags.slicing || p.m.spiritTypes?.length !== 3 || !foe) return;
			move.rainbowSword = move.ignorePositiveDefensive = true;
			const score = (type: string) => this.dex.getImmunity(type, foe) ? this.dex.getEffectiveness(type, foe) : -Infinity;
			let best = move.type;
			for (const type of p.m.spiritTypes.slice(-2)) if (score(type) > score(best)) best = type;
			if (best !== move.type) {
				if (p.hasType(move.type) || p.getTypes(false, true).includes(move.type)) move.forceSTAB = true;
				move.type = best;
				move.types = [best];
			}
		},
		onBasePower(bp, p, target, move: ContractMove) {
			if (move.flags.slicing && move.category !== 'Status') return this.chainModify(move.rainbowSword ? 1.5 : 1.2);
		},
		onSourceAfterDamageApplied(damage, foe, p, move: ContractMove) {
			base.onSourceAfterDamageApplied?.call(this, damage, foe, p, move);
			if (damage > 0 && !p.isAlly(foe) && move.effectType === 'Move' &&
				move.category !== 'Status' && !move.flags.futuremove) move.harmonyHit = true;
		},
		onAnyAfterAttackResolved(p, target, move: ContractMove) {
			if (p !== this.effectState.target || !move?.harmonyHit || !p.hp || !p.isActive) return;
			delete move.harmonyHit;
			const types: string[] = p.m.spiritTypes ||= [];
			if (move.rainbowSword) {
				types.length = 0;
				showMeter(p, harmony);
				this.add('-message', 'Six spirits answered their knight’s call! Al Clauseria!');
				return;
			}
			if (types.length === 3 || types[types.length - 1] === move.type) return;
			types.push(move.type);
			showMeter(p, harmony, types.length);
			if (types.length === 1) this.heal(p.baseMaxhp / 16, p, p, this.effect);
			if (types.length === 2) {
				for (const stat of ['atk', 'spa'] as const) {
					if (p.boosts[stat] >= 0) continue;
					p.setBoost({ [stat]: 0 });
					this.add('-setboost', p, stat, 0, '[from] ability: Spirit Knight');
				}
			}
		},
	};
}

export function installSpiritContracts(abilities: AbilityDataTable) {
	abilities.frozenpromise = { ...contractText.frozenpromise, num: 33996, rating: 4, flags: { breakable: 1 } };
	abilities.spiritknight = { ...abilities.innerfocus, ...contractText.spiritknight, num: 33997, rating: 4 };
	installPromise(abilities, 'frozenpromise');
	installPromise(abilities, 'auroradomain');
	installPromise(abilities, 'mourningsnow');
	installKnight(abilities, 'spiritknight');
	installKnight(abilities, 'argentdevotion');
	addContractText(abilities);
}
