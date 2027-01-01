import { igniteSmileField } from './pride-if';
import { devotion, orderPower, passage } from './colourless-court';
import type { MoveDataTable } from '../sim/dex-moves';

import { stolenAttack, reconstructed } from './borrowed-voices';

const identity = { base: 'mimic', name: 'Stolen Identity', ability: 'patchworkheart' };
const snipe = { base: 'pinmissile', name: 'Hell’s Snipe', ability: 'crimsonscorpion' };
export const VoiceSignatures: Record<string, typeof identity> = {
	banette: identity, porygonz: identity, banettemega: { ...identity, ability: 'cursedmarionette' },
	ariados: snipe, scolipede: snipe, scolipedeazzy: snipe,
	ariadosmega: { ...snipe, ability: 'silkendecoy' },
	scolipedemega: { ...snipe, ability: 'crimsonbastion' },
	scolipedemegaazzy: { ...snipe, ability: 'crimsonbastion' },
	mimikyu: identity, zoroarkhisui: identity, silvally: identity,
	drapion: snipe, drapionrejuv: { ...snipe, ability: 'aeviantoxin' }, gliscor: snipe, gliscoralt: snipe,
};
const fire = { base: 'willowisp', name: 'Capital Ablaze', ability: 'worldinashes' };
const slice = { base: 'nightslash', name: 'Crimson Carve', ability: 'bloodstainedsmile' };
const pack = { base: 'beatup', name: 'Witchbeast Parade', ability: 'witchbeasttamer' };
const mercy = { base: 'healpulse', name: 'Mercy’s Debt', ability: 'falsememories' };
const fate = { base: 'futuresight', name: 'Written Fate', ability: 'predestinedend' };
const sphere = { base: 'flashcannon', name: 'Perfect Sphere', ability: 'perfectconstruction' };
const light = { base: 'swift', name: 'Lightfall', ability: 'radiantmalice' };

export const PrideSignatures = {
	rapidashgalar: mercy, lunatone: fate, swoobat: fate,
	aromatisse: mercy, xatu: fate, beheeyem: fate, heatmor: fire,
	gourgeist: fire, gourgeistsmall: fire, gourgeistlarge: fire, gourgeistsuper: fire,
	delcatty: mercy, indeedeef: mercy, audino: mercy, audinomega: { ...mercy, ability: 'divineintervention' },
	gothitelle: fate, delphox: fate, delphoxmega: { ...fate, ability: 'astralwitchcraft' },
	houndoom: fire, houndoomvoid: fire,
	houndoommega: { ...fire, ability: 'hellfireeclipse' }, houndoomvoidmega: { ...fire, ability: 'hellfireeclipse' },
	chandelure: fire, chandeluremega: { ...fire, ability: 'soulcremation' },
	kricketune: slice, lurantis: slice, kabutops: slice, banette: slice, seviper: slice, absol: slice,
	banettemegaz: { ...slice, ability: 'cursedarmament' },
	sevipermega: { ...slice, ability: 'sirius' }, absolmegaz: { ...slice, ability: 'omenedge' },
	weavile: pack, weavilemega: { ...pack, ability: 'froststalker' },
	raticate: pack, thievul: pack, honchkrow: pack, persianalola: pack, vespiquen: pack,
};

// These upgrades retain the source move's category, even on mixed attacking sets.
export const FixedSignatures: Record<string, typeof identity> = {
	aipom: { base: 'covet', name: 'Snatch and Dash', ability: 'stickyfingers' },
	ambipom: { base: 'doublehit', name: 'Sleight of Hand', ability: 'twintails' },
	poliwrath: { base: 'submission', name: 'Breaker Throw', ability: 'clinch' },
	politoed: { base: 'icywind', name: 'Frost Squall', ability: 'stormsong' },
};

export const SkillSignatures = {
	...PrideSignatures,
	forretress: sphere, durant: sphere,
	scizor: sphere, wormadamtrash: sphere, scizormega: { ...sphere, ability: 'ironvise' },
	heliolisk: light, jolteon: light, zeraora: light, accelgor: light,
};

const director = { base: 'darkpulse', name: 'Curtain Fall', ability: 'finalcut' };
const idol = { base: 'alluringvoice', name: 'Starlit Lie', ability: 'perfectidol' };
const counter = { base: 'counter', name: 'Return to Zero', ability: 'endlesspursuit' };
const copy = { base: 'mimic', name: 'Pure Love', ability: 'unconditionallove' };
export const EchoSignatures = {
	pyukumuku: counter, spidops: counter, wobbuffet: counter, runerigus: counter, spiritomb: counter, clefable: counter,
	kangaskhan: copy, mrmime: copy, marowak: copy, marowakalola: copy, mimikyu: copy,
	ledian: { base: 'cometpunch', name: 'Star Barrage', ability: 'starplatinum' },
	dusknoir: { base: 'megapunch', name: 'Road Roller', ability: 'theworld' },
	spinda: { base: 'dizzypunch', name: 'Stumbling Fist', ability: 'drunkenmaster' },
};
const ruby = { base: 'dazzlinggleam', name: 'Rising Star', ability: 'idolslegacy' };
const aqua = { base: 'psychic', name: 'Dead Reckoning', ability: 'blackenedresolve' };
export const StarSignatures = {
	primarina: ruby, primarinaalt: ruby, meowsticf: ruby, indeedeef: ruby, bellossom: ruby,
	oricorio: ruby, oricoriopompom: ruby, oricoriopau: ruby, oricoriosensu: ruby,
	slowking: aqua, meowstic: aqua, indeedee: aqua, inteleon: aqua, zoroark: aqua,
	delcatty: idol, swanna: idol, altaria: idol, wigglytuff: idol,
	persian: director, liepard: director, honchkrow: director, mightyena: director,
	mightyenadeso: director, mightyenagrim: director,
};

// The first type wins equal matchups and supplies the preview before a target is known.
export const AzureSeverTypes: Record<string, [string, string]> = {
	farfetchd: ['Flying', 'Fighting'], scyther: ['Flying', 'Dark'], ninjask: ['Flying', 'Dark'],
	samurott: ['Fighting', 'Dark'], samurottalt: ['Fighting', 'Dark'],
	doublade: ['Ghost', 'Steel'], samurotthisui: ['Water', 'Fighting'], samurotthisuialt: ['Water', 'Fighting'],
	zangoose: ['Normal', 'Fighting'],
};
export const CourtSignatures: Record<string, typeof identity> = {};
for (const [ability, base, name, species] of [
	['lastcolour', 'fairywind', 'Severing Gale', 'gardevoir gardevoirvoid whimsicott florges florgesreborn sylveon'],
	['voidvoice', 'fairywind', 'Severing Gale', 'gardevoirmega gardevoirmegaalt'],
	['argentdevotion', 'fairywind', 'Severing Gale', 'gardevoirmegaz'],
	['colourlessking', 'snarl', 'Purge Order',
		'tyrantrum thievul mightyena mightyenadeso mightyenagrim kingambit honchkrow pyroar krookodile tyranitar'],
	['azureflash', 'nightslash', 'Azure Sever',
		'farfetchd scyther ninjask samurott samurottalt samurotthisui samurotthisuialt doublade zangoose'],
	['shadowretainer', 'uturn', 'Shadow Passage',
		'greninja accelgor zoroark lokix sneasler spidops toxicroak toxicroakdeso crobat crobatalt decidueye decidueyealt shedinja'],
	['loyalattendant', 'fakeout', 'Fierce Devotion',
		'lopunny purugly skuntank watchog furret indeedee cinccino cinccinodeso maushold mausholdfour'],
	['uncheckedassault', 'fakeout', 'Fierce Devotion', 'lopunnymega'],
]) {
	for (const id of species.split(' ')) CourtSignatures[id] = { ability, base, name };
}

export function prideRoute(user: Pokemon, base: string) {
	const fixed = FixedSignatures[user.species.id];
	if (fixed?.base === base && user.hasAbilityOrPassive(fixed.ability)) return fixed;
	const species = user.species.id === 'mimikyubusted' ? 'mimikyu' : user.species.id;
	const court = CourtSignatures[species];
	if (court?.base === base && user.hasAbility(court.ability)) {
		if (base === 'snarl' && orderPower(user) === 105) return { ...court, name: 'Colourless End' };
		return court;
	}
	const voice = VoiceSignatures[user.species.baseSpecies === 'Silvally' ? 'silvally' : species];
	if (voice?.base === base && user.hasAbility(voice.ability)) return voice;
	const echo = EchoSignatures[species as keyof typeof EchoSignatures];
	if (echo?.base === base && user.hasAbility(echo.ability)) return echo;
	const star = StarSignatures[user.species.id as keyof typeof StarSignatures];
	const route = star?.base === base ? star : SkillSignatures[user.species.id as keyof typeof SkillSignatures];
	if (route?.name === sphere.name && user.m.construction !== 2) return;
	if (route?.base !== base) return;
	if (route === star ? user.hasAbilityOrPassive(route.ability) : user.hasAbility(route.ability)) return route;
}

export const PrideMoveText = {
	snatchanddash: { name: 'Snatch and Dash', shortDesc: 'Steals if empty-handed, then switches out on hit.' },
	sleightofhand: {
		name: 'Sleight of Hand', shortDesc: 'Hits twice. First breaks Reflect and Light Screen. Second removes the item.',
	},
	breakerthrow: { name: 'Breaker Throw', shortDesc: 'Clears positive Defense stages before damage. No recoil.' },
	frostsquall: { name: 'Frost Squall', shortDesc: 'Hits both foes and lowers their Speed by 1. Wind move.' },
	severinggale: { name: 'Severing Gale', shortDesc: 'Adaptive wind attack. 100 power against a foe marked by the King.' },
	purgeorder: { name: 'Purge Order', shortDesc: 'Adaptive. +15 BP per role. Lowers the higher offense.' },
	colourlessend: { name: 'Colourless End', shortDesc: 'Adaptive. Bypasses screens and defensive boosts.' },
	azuresever: {
		name: 'Azure Sever',
		shortDesc: 'Adaptive slice. High crit rate. Uses the more effective of the user\'s two Azure types.',
	},
	shadowpassage: { name: 'Shadow Passage', shortDesc: 'Adaptive pivot. Clears own hazards on hitting a marked foe.' },
	fiercedevotion: { name: 'Fierce Devotion', shortDesc: 'Adaptive Fake Out. Heal the most injured member by 1/8.' },
	stolenidentity: {
		name: identity.name, shortDesc: 'Adaptive STAB. Copies the last fallen attack, capped at 110 BP or 150 when ready.',
	},
	hellssnipe: {
		name: snipe.name, shortDesc: 'Adaptive Bug or Poison. High crit rate. Three hits, five with Reconstruction.',
	},
	returntozero: { name: counter.name, shortDesc: 'Returns 1.5× damage from the last foe this turn, either category.' },
	purelove: { name: copy.name, shortDesc: 'Adaptive. Copies the last eligible hit. Drains 25% during Full Bond.' },
	starbarrage: { name: 'Star Barrage', shortDesc: 'Three Bug punches. Uses Sp. Def if higher. Adds one shared charge.' },
	roadroller: { name: 'Road Roller', shortDesc: 'Adaptive. In Stopped Time, 130 BP and lowers Defense by 1.' },
	stumblingfist: { name: 'Stumbling Fist', shortDesc: 'Adaptive punch. 50% chance to confuse.' },
	starlitlie: {
		name: 'Starlit Lie', shortDesc: 'Adaptive sound. Clears the user’s negative stat stages on hit.',
	},
	curtainfall: {
		name: 'Curtain Fall', shortDesc: 'Adaptive pulse. Clears the target’s highest positive stat stage on hit.',
	},
	risingstar: { name: 'Rising Star', shortDesc: 'Adaptive. Hits both foes. Heals 1/8 HP on a KO, once per move.' },
	deadreckoning: { name: 'Dead Reckoning', shortDesc: 'Adaptive. Lowers the higher offensive stat by one stage.' },
	perfectsphere: {
		name: sphere.name, shortDesc: 'Adaptive. Ignores screens and defensive boosts. Heals 1/4 HP on hit.',
	},
	lightfall: {
		name: light.name, shortDesc: 'Adaptive. Uses the primary type. 105 BP during Sublight. Hits adjacent foes.',
	},
	mercysdebt: {
		name: mercy.name,
		shortDesc: 'Heals an ally by half and cures status. Against foes, drains 1/8 max HP and blocks healing for 3 turns.',
	},
	writtenfate: {
		name: fate.name, shortDesc: 'Adaptive. Strikes next turn. Ignores screens and bypasses Substitute on statused foes.',
	},
	capitalablaze: {
		name: fire.name, shortDesc: 'Adaptive. 50% burn. Great Fire raises power to 130 and guarantees burn.',
		desc: 'Uses the higher offense. Has a 50% chance to burn. During The Great Fire, has 130 power and always burns. ' +
			'Ignites Forest, Grassy, Superheated or Garden 3+ unless rain or Water Sport prevents it.',
	},
	crimsoncarve: {
		name: slice.name, shortDesc: 'Adaptive. High critical rate. Blocks healing below half HP for 2 turns.',
		desc: 'Uses the higher offense. High critical rate. A foe left below half HP cannot heal for 2 turns. ' +
			'Mega Absol Z breaks screens before damage only if its own Ill Omen is pending in that slot.',
	},
	witchbeastparade: {
		name: pack.name, shortDesc: '3 adaptive hits. No consecutive uses. Frenzy adds an offense drop.',
		desc: 'Uses the higher offense for three 25-power hits. Cannot be selected twice in a row. ' +
			'If Feeding Frenzy was ready, hit three lowers the target’s higher offense by 1.',
	},
};

export function installPrideMoves(moves: MoveDataTable) {
	moves.snatchanddash = {
		...moves.covet, ...PrideMoveText.snatchanddash, num: 34407, isNonstandard: 'Custom',
		basePower: 65, selfSwitch: true,
	};
	moves.sleightofhand = {
		...moves.doublehit, ...PrideMoveText.sleightofhand, num: 34408, isNonstandard: 'Custom',
		basePower: 40, flags: { tail: 1, contact: 1, protect: 1, mirror: 1 },
		onTryHit(target) {
			target.side.removeSideCondition('reflect');
			target.side.removeSideCondition('lightscreen');
		},
		onAfterHit(target, source, move) {
			if (move.hit !== 2 || !source.hp) return;
			const item = target.takeItem(source);
			if (item) this.add('-enditem', target, item.name, '[from] move: Sleight of Hand', `[of] ${source}`);
		},
	};
	moves.breakerthrow = {
		...moves.submission, ...PrideMoveText.breakerthrow, num: 34409, isNonstandard: 'Custom',
		basePower: 95, accuracy: 100, recoil: undefined, flags: { contact: 1, protect: 1, mirror: 1 },
		onTryHit(target, source, move) {
			if (target.boosts.def <= 0 || (target.volatiles['substitute'] && !move.infiltrates)) return;
			target.setBoost({ def: 0 });
			this.add('-setboost', target, 'def', 0, '[from] move: Breaker Throw', `[of] ${source}`);
		},
	};
	moves.frostsquall = {
		...moves.icywind, ...PrideMoveText.frostsquall, num: 34410, isNonstandard: 'Custom',
		basePower: 70, accuracy: 100, flags: { wind: 1, protect: 1, mirror: 1 },
	};
	moves.severinggale = {
		...moves.fairywind, ...PrideMoveText.severinggale, num: 34406, isNonstandard: 'Custom',
		type: 'Fairy', category: 'Special', basePower: 90, accuracy: 100, secondary: null,
		flags: { ...moves.fairywind.flags, wind: 1, adaptivecategory: 1 },
	};
	moves.purgeorder = {
		...PrideMoveText.purgeorder, num: 34401, isNonstandard: 'Custom', category: 'Special', type: 'Dark',
		basePower: 55, accuracy: 100, pp: 15, target: 'normal', priority: 0,
		flags: { sound: 1, protect: 1, mirror: 1, bypasssub: 1, adaptivecategory: 1 },
		onAfterHit(foe, p, move) {
			if (!foe.hp || p.isAlly(foe)) return;
			this.boost(foe.getStat('atk') >= foe.getStat('spa') ? { atk: -1 } : { spa: -1 }, foe, p, move);
		},
	};
	moves.colourlessend = {
		...moves.purgeorder, ...PrideMoveText.colourlessend, num: 34402, basePower: 105, onAfterHit: undefined,
		ignorePositiveDefensive: true, onModifyMove(move) { move.ignoreScreens = true; },
	};
	moves.azuresever = {
		...moves.nightslash, ...PrideMoveText.azuresever, num: 34403, isNonstandard: 'Custom', basePower: 85,
		flags: { ...moves.nightslash.flags, slicing: 1, adaptivecategory: 1 },
		onModifyType(move, user, foe) {
			const pair = AzureSeverTypes[user.species.id];
			if (!pair) return;
			const score = (type: string) => foe && this.dex.getImmunity(type, foe) ?
				this.dex.getEffectiveness(type, foe) : -Infinity;
			move.type = score(pair[1]) > score(pair[0]) ? pair[1] : pair[0];
		},
	};
	moves.shadowpassage = {
		...moves.uturn, ...PrideMoveText.shadowpassage, num: 34404, isNonstandard: 'Custom', basePower: 80,
		flags: { ...moves.uturn.flags, adaptivecategory: 1 },
		onAfterHit(foe, p) { passage(p, foe); },
	};
	moves.fiercedevotion = {
		...moves.fakeout, ...PrideMoveText.fiercedevotion, num: 34405, isNonstandard: 'Custom', basePower: 55,
		flags: { ...moves.fakeout.flags, adaptivecategory: 1 },
		onAfterHit(foe, p) { if (!p.isAlly(foe)) devotion(p); },
	};
	moves.stolenidentity = {
		...PrideMoveText.stolenidentity, num: 34301, isNonstandard: 'Custom', category: 'Special', type: 'Ghost',
		basePower: 95, accuracy: 100, pp: 10, target: 'normal', priority: 0,
		flags: { protect: 1, mirror: 1, adaptivecategory: 1, failmimic: 1 },
	};
	moves.hellssnipe = {
		...PrideMoveText.hellssnipe, num: 34302, isNonstandard: 'Custom', category: 'Physical', type: 'Bug',
		basePower: 30, accuracy: 100, pp: 20, target: 'normal', priority: 0, multihit: 3, critRatio: 2,
		flags: { protect: 1, mirror: 1, adaptivecategory: 1, bullet: 1, failmimic: 1 },
		onModifyMove(move, user, foe) {
			const score = (type: string) => foe && this.dex.getImmunity(type, foe) ?
				this.dex.getEffectiveness(type, foe) : -Infinity;
			move.type = score('Poison') > score('Bug') ? 'Poison' : 'Bug';
			move.category = user.getStat('atk', false, true) > user.getStat('spa', false, true) ? 'Physical' : 'Special';
			if (move.multihit && reconstructed(user)) move.multihit = 5;
		},
	};
	moves.returntozero = {
		...moves.counter, ...PrideMoveText.returntozero, num: 34208, isNonstandard: 'Custom', ignoreImmunity: true,
	};
	moves.purelove = {
		...PrideMoveText.purelove, num: 34209, isNonstandard: 'Custom', category: 'Special', type: 'Fairy',
		basePower: 85, accuracy: 100, pp: 10, target: 'normal', priority: 0,
		flags: { protect: 1, mirror: 1, adaptivecategory: 1 },
		onModifyMove(move, user) {
			if (user.volatiles.fullbond) move.drain = [1, 4];
		},
	};
	moves.starbarrage = {
		...PrideMoveText.starbarrage, num: 34210, isNonstandard: 'Custom', category: 'Physical', type: 'Bug',
		basePower: 30, accuracy: 100, pp: 15, target: 'normal', priority: 0, multihit: 3,
		flags: { contact: 1, protect: 1, mirror: 1, punch: 1 },
	};
	moves.roadroller = {
		...PrideMoveText.roadroller, num: 34212, isNonstandard: 'Custom', category: 'Physical', type: 'Ghost',
		basePower: 100, accuracy: 100, pp: 20, target: 'normal', priority: 0, critRatio: 1,
		flags: { contact: 1, protect: 1, mirror: 1, punch: 1, adaptivecategory: 1 },
	};
	moves.stumblingfist = {
		...PrideMoveText.stumblingfist, num: 34211, isNonstandard: 'Custom', category: 'Physical', type: 'Normal',
		basePower: 90, accuracy: 100, pp: 10, target: 'normal', priority: 0,
		flags: { contact: 1, protect: 1, mirror: 1, punch: 1, adaptivecategory: 1 },
		secondary: { chance: 50, volatileStatus: 'confusion' },
	};
	moves.starlitlie = {
		...moves.alluringvoice, ...PrideMoveText.starlitlie, num: 34206, isNonstandard: 'Custom',
		basePower: 90, flags: { ...moves.alluringvoice.flags, adaptivecategory: 1 }, secondary: null,
		onAfterHit(target, user) {
			if (!Object.values(user.boosts).some(stage => stage < 0)) return;
			for (const stat of Object.keys(user.boosts) as BoostID[]) {
				if (user.boosts[stat] < 0) user.boosts[stat] = 0;
			}
			this.add('-clearnegativeboost', user, '[from] move: Starlit Lie');
		},
	};
	moves.curtainfall = {
		...moves.darkpulse, ...PrideMoveText.curtainfall, num: 34207, isNonstandard: 'Custom',
		basePower: 90, flags: { ...moves.darkpulse.flags, adaptivecategory: 1 }, secondary: null,
		onAfterHit(target) {
			if (!target.hp) return;
			const stat = (Object.keys(target.boosts) as BoostID[]).reduce((a, b) => target.boosts[a] >= target.boosts[b] ? a : b);
			if (target.boosts[stat] <= 0) return;
			target.boosts[stat] = 0;
			this.add('-setboost', target, stat, 0, '[from] move: Curtain Fall');
		},
	};
	moves.risingstar = {
		...moves.dazzlinggleam, ...PrideMoveText.risingstar, num: 34281, isNonstandard: 'Custom',
		basePower: 85, flags: { ...moves.dazzlinggleam.flags, adaptivecategory: 1 },
	};
	moves.deadreckoning = {
		...moves.psychic, ...PrideMoveText.deadreckoning, num: 34282, isNonstandard: 'Custom',
		basePower: 90, flags: { ...moves.psychic.flags, adaptivecategory: 1 }, secondary: null,
		onAfterHit(target, user, move) {
			if (!target.hp) return;
			const physical = target.getStat('atk', false, true) >= target.getStat('spa', false, true);
			this.boost(physical ? { atk: -1 } : { spa: -1 }, target, user, move);
		},
	};
	moves.perfectsphere = {
		...PrideMoveText.perfectsphere, num: 34201, isNonstandard: 'Custom', type: 'Steel', category: 'Special',
		pp: 10, accuracy: true, basePower: 120, priority: 0, target: 'normal',
		flags: { protect: 1, mirror: 1, adaptivecategory: 1, bullet: 1 },
		ignorePositiveDefensive: true,
		onModifyMove(move) { move.ignoreScreens = true; },
	};
	moves.lightfall = {
		...PrideMoveText.lightfall, num: 34202, isNonstandard: 'Custom', type: 'Normal', category: 'Special',
		pp: 20, accuracy: true, basePower: 85, priority: 0, target: 'allAdjacentFoes',
		flags: { protect: 1, mirror: 1, adaptivecategory: 1 },
	};
	moves.mercysdebt = {
		...PrideMoveText.mercysdebt, num: 34203, isNonstandard: 'Custom', type: 'Water', category: 'Status',
		pp: 10, accuracy: true, basePower: 0, priority: 0, target: 'any',
		flags: { protect: 1, distance: 1, heal: 1, pulse: 1 },
		onHit(target, source) {
			if (target.isAlly(source)) {
				const cured = !!target.status && target.cureStatus();
				return !!this.heal(target.baseMaxhp / 2, target, source, this.effect) || !!cured;
			}
			const block = target.volatiles.healblock;
			if (block) block.duration = Math.max(3, block.duration || 0);
			else if (target.addVolatile('healblock', source, this.effect)) target.volatiles.healblock.duration = 3;
			const loss = this.damage(target.baseMaxhp / 8, target, source, this.effect);
			if (loss) this.heal(loss, source, source, 'drain');
		},
	};
	moves.writtenfate = {
		...moves.futuresight, ...PrideMoveText.writtenfate, num: 34204, isNonstandard: 'Custom',
		flags: { ...moves.futuresight.flags, adaptivecategory: 1 },
		onTry(source, target, move) {
			if (!target.side.addSlotCondition(target, 'futuremove')) return false;
			Object.assign(target.side.slotConditions[target.position].futuremove, {
				move: 'writtenfate', source, endingTurn: this.turn + 1,
				moveData: {
					id: 'futuresight', name: fate.name, accuracy: 100, basePower: 120, category: move.category,
					priority: 0, flags: { futuremove: 1 }, ignoreImmunity: false, effectType: 'Move', type: 'Psychic',
				},
			});
			this.add('-start', source, 'move: Written Fate');
			return this.NOT_FAIL;
		},
	};
	moves.capitalablaze = {
		...PrideMoveText.capitalablaze, num: 33974, isNonstandard: 'Custom', type: 'Fire', category: 'Special',
		pp: 15, accuracy: 100, basePower: 100, priority: 0, target: 'normal',
		flags: { protect: 1, mirror: 1, adaptivecategory: 1 }, secondary: { chance: 50, status: 'brn' },
		onAfterHit(foe, user, move) {
			if (!user.isAlly(foe)) igniteSmileField(user, move);
		},
		onModifyMove(move, user) {
			if (user.volatiles.thegreatfire || user.side.sideConditions.greatfire?.shared) {
				move.basePower = 130;
				move.secondaries = [{ chance: 100, status: 'brn' }];
			}
		},
	};
	const omen = moves.crimsoncarve;
	moves.crimsoncarve = {
		onModifyMove(move, user) {
			if (user.species.id === 'absolmegaz') (move as { id: ID }).id = 'nightslash' as ID;
		},
		...PrideMoveText.crimsoncarve, num: 32971, isNonstandard: 'Custom', type: 'Dark', category: 'Physical',
		pp: 15, accuracy: 100, basePower: 85, priority: 0, target: 'normal', critRatio: 2,
		flags: { protect: 1, mirror: 1, adaptivecategory: 1, megasignature: 1, slicing: 1, contact: 1 },
		onBasePower(power, user, target, move) {
			if (user.species.id === 'absolmegaz') {
				return omen.onBasePower?.call(this, power, user, target, move);
			}
		},
		onAfterHit(target, user, move) {
			if (target.hp && target.hp * 2 < target.maxhp && !target.isAlly(user) &&
				!target.getVolatile('healblock') && target.addVolatile('healblock', user, move)) {
				target.volatiles.healblock.duration = 2;
			}
		},
	};
	moves.witchbeastparade = {
		...PrideMoveText.witchbeastparade, num: 33976, isNonstandard: 'Custom', type: 'Dark', category: 'Physical',
		pp: 10, accuracy: 100, basePower: 25, priority: 0, target: 'normal', multihit: 3,
		flags: { protect: 1, mirror: 1, adaptivecategory: 1, cantusetwice: 1 },
		onAfterHit(target, user, move) {
			if (move.hit !== 3 || !target.hp || target.isAlly(user) ||
				(move as ActiveMove & { frenzyTarget?: Pokemon }).frenzyTarget !== target) return;
			const physical = target.getStat('atk', false, true) >= target.getStat('spa', false, true);
			this.boost(physical ? { atk: -1 } : { spa: -1 }, target, user, move);
		},
	};
}

// Convert before BeforeMove (including Taunt). Retain the learned ID for PP and field checks.
export function preparePrideMove(move: ActiveMove, user: Pokemon) {
	const route = prideRoute(user, move.id);
	if (!route || route.name === move.name || move.isZ || move.isMax) return;
	if (route.base === 'mimic' || route.base === 'counter' || route.base === 'cometpunch' || route.base === 'dizzypunch') {
		const stolen = route.name === identity.name ? stolenAttack(user) : undefined;
		const recorded = stolen?.id || (route === copy && user.m.loveCopy);
		const replacement = user.battle.dex.getActiveMove(recorded || route.name);
		// Keep the priority already decided by the queue for Quick Guard and Psychic Terrain.
		if (route.ability === 'starplatinum') replacement.priority = move.priority;
		if (recorded || replacement.flags.adaptivecategory) {
			replacement.category = user.getStat('atk', false, true) > user.getStat('spa', false, true) ? 'Physical' : 'Special';
		}
		if (recorded) {
			replacement.forceSTAB = true;
			replacement.flags = { ...replacement.flags, adaptivecategory: 1 };
		}
		// Leave no Mimic onHit or Comet Punch power callback on the replacement.
		for (const key of Object.keys(move)) {
			if (typeof move[key as keyof ActiveMove] === 'function') Reflect.deleteProperty(move, key);
		}
		Object.assign(move, replacement, { id: move.id, loveCopy: recorded });
		if (route === identity) {
			move.forceSTAB = true;
			if (recorded) Object.assign(move, { voiceCopy: recorded });
		}
		return;
	}
	const signature = user.battle.dex.getActiveMove(route.name);
	if (route === FixedSignatures[user.species.id]) {
		Object.assign(move, signature, { id: move.id });
		return;
	}
	if (route.ability === 'theworld') signature.priority = move.priority;
	const category = user.getStat('atk', false, true) > user.getStat('spa', false, true) ? 'Physical' : 'Special';
	Object.assign(move, signature, {
		id: move.id,
		category: signature.category === 'Status' ? 'Status' : category,
		status: undefined, onModifyMove: signature.onModifyMove, secondaries: signature.secondaries,
	});
	if (route.name === 'Purge Order' || route.name === 'Colourless End') {
		move.basePower = orderPower(user);
		move.secondary = null;
		move.secondaries = null;
	}
	if (route.name === 'Azure Sever') move.type = AzureSeverTypes[user.species.id]?.[0] || user.getTypes()[0];
	if (route.name === light.name) {
		move.type = user.getTypes()[0];
		if (user.m.intentHits === 2) move.basePower = 105;
	}
}
