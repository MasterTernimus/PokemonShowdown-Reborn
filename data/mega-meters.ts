import type { AbilityDataTable } from '../sim/dex-abilities';
import { clearEntryHazards } from './dune-carver';

// Ability, eligible form, meter, qualifying attacks, payoff.
export const megaMeters = [
	['voidvoice', 'gardevoirmega', 'Devotion', 'Fairy or Psychic',
		'Heal the user and active allies by 1/8 max HP and set Safeguard for 3 turns.'],
	['expiration', 'hydreigonmega', 'Threefold Ruin', 'Dark or Dragon',
		'Break Reflect, Light Screen and Aurora Veil after damage and Taunt one surviving foe for 2 turns.'],
	['astralcore', 'starmiemega', 'Cosmic Spin', 'Water or Psychic',
		'Clear entry hazards from the user’s side and raise Speed by one stage.'],
	['streettyrant', 'scraftymega', 'Shakedown', 'Dark or Fighting',
		'Lower one surviving foe’s Attack and Defense by one stage each.'],
	['enlightenment', 'medichammega', 'Mantra', 'Fighting or Psychic',
		'Clear the user’s negative stat stages and heal 1/6 max HP.'],
	['woolyconductor', 'ampharosmega', 'Tempest', 'Electric or Dragon',
		'Tempest Dragon heals 1/16 on each of two hits, then summons rain and Electric Aura for 5 turns ' +
		'without changing the field.'],
	['hellfireeclipse', 'houndoommega', 'Hellfire', 'Fire or Dark',
		'Sun or hitting a burned foe fills both charges. The payoff burns the foe or heals 1/4 HP if ' +
		'already burned. Void Mega also accelerates in New World.'],
	['stormfright', 'manectricmega', 'Stormfang', 'Electric',
		'Rain or hitting a paralyzed foe fills both charges. The payoff paralyzes the foe or heals 1/4 ' +
		'HP if already paralyzed.'],
	['ironvise', 'scizormega', 'Reforge', 'Bug or Steel', 'Heal 1/4 HP and clear burn.'],
	['bogbody', 'belliboltmega', 'Capacitor', 'Electric or Water', 'Paralyze the foe and heal 1/8 HP.'],
	['worldaxis', 'claydolmega', 'Orbit Shift', 'Ground or Psychic',
		'Set Light Screen for 3 turns and remove hazards from your side.'],
	['heavyartillery', 'clawitzermega', 'Salvo', 'Pulse or bullet',
		'Lower the foe’s higher attacking stat by one stage and heal 1/8 HP.'],
	['rimeknuckle', 'crabominablemega', 'Icebreaker', 'Punching',
		'Lower the foe’s Defense and Speed by one stage each.'],
	['phalanxform', 'falinksmega', 'Formation', 'Fighting or Steel',
		'Set Reflect for 3 turns and clear the user’s Defense and Sp. Def drops.'],
	['familyguardian', 'kangaskhanmega', 'Kinship', 'Normal or Fighting',
		'Heal the user and its active allies by 1/6 HP and clear their major status.'],
	['froststalker', 'weavilemega', 'Cold Snap', 'Ice or Dark',
		'Lower Speed by one stage and block healing for 3 turns.'],
	['absolutezero', 'ampharosaevianmega', 'Whiteout', 'Ice or Electric',
		'Snow or hail fills both charges. Set a 3-turn Aurora Veil in snow or hail, otherwise start snow.'],
	['stormcalling', 'froslassaevianmega', 'Monsoon', 'Water or Grass',
		'Rain fills both charges. Heal the user and active allies by 1/5 HP in rain, otherwise start rain.'],
	['desertshell', 'golisopodaevianmega', 'Sandwall', 'Ground or Bug',
		'Sandstorm fills both charges. Set a 3-turn Reflect and heal 1/8 HP in sand, otherwise start sandstorm.'],
	['helios', 'gyaradosaevianmega', 'Sunflare', 'Fire or Dragon',
		'Sun fills both charges. Burn the foe and heal 1/8 HP in sun, otherwise start sun.'],
	['adaptivecore', 'glimmoraaevianmega', 'Reboot', 'Any damaging',
		'Two attacks rearm Download’s Laser Focus and Defragment’s Lock-On for the next entry.'],
	['cursedmarionette', 'banettemega', 'Grudge', 'Ghost or Normal',
		'A cursed foe fills both charges. Curse the foe or disable its last move if already cursed.'],
	['dunecarver', 'garchompmega', 'Fault Line', 'Ground, Dragon or slicing',
		'Remove screens, lower Defense by one stage and heal 1/8 HP.'],
] as const;

type Meter = typeof megaMeters[number][0];
type MeterMove = ActiveMove & { pressureVictims?: Set<Pokemon>, packStrike?: boolean };

function qualifies(battle: Battle, id: Meter, move: ActiveMove, types: string) {
	switch (id) {
	case 'adaptivecore': return true;
	case 'heavyartillery': return !!(move.flags.pulse || move.flags.bullet);
	case 'rimeknuckle': return !!move.flags.punch;
	case 'dunecarver': return move.flags.slicing || battle.movehasType(move, ['Ground', 'Dragon']);
	default: return battle.movehasType(move, types.split(' or '));
	}
}

function fastCharge(battle: Battle, id: Meter, holder: Pokemon, foe: Pokemon) {
	const weather = holder.effectiveWeather();
	switch (id) {
	case 'hellfireeclipse':
		return foe.status === 'brn' ||
			(holder.species.id === 'houndoomvoidmega' && battle.field.isTerrain('newworldterrain')) ||
			['sunnyday', 'desolateland'].includes(weather);
	case 'stormfright':
		return foe.status === 'par' || ['raindance', 'primordialsea'].includes(weather);
	case 'absolutezero': return ['snow', 'snowscape', 'hail'].includes(weather);
	case 'helios': return ['sunnyday', 'desolateland'].includes(weather);
	case 'desertshell': return weather === 'sandstorm';
	case 'stormcalling': return ['raindance', 'primordialsea'].includes(weather);
	case 'cursedmarionette': return !!foe.volatiles.curse;
	default: return false;
	}
}

function screen(battle: Battle, holder: Pokemon, id: string) {
	if (!holder.side.getSideCondition(id) && holder.side.addSideCondition(id, holder, battle.effect)) {
		holder.side.sideConditions[id].duration = 3;
		battle.add('-sidestart', holder.side, battle.dex.moves.get(id).name, '[turns] 3', '[silent]');
	}
}

function payoff(battle: Battle, id: Meter, holder: Pokemon, foe: Pokemon) {
	const heal = (fraction: number, recipient = holder) =>
		battle.heal(recipient.baseMaxhp / fraction, recipient, holder, battle.effect);
	const weather = (name: string) => battle.field.setWeather(name, holder, battle.effect);
	switch (id) {
	case 'voidvoice':
		for (const ally of holder.alliesAndSelf()) {
			if (ally.hp) heal(8, ally);
		}
		screen(battle, holder, 'safeguard');
		break;
	case 'expiration':
		for (const barrier of ['reflect', 'lightscreen', 'auroraveil']) foe.side.removeSideCondition(barrier);
		if (foe.hp && !foe.getVolatile('taunt') && foe.addVolatile('taunt', holder, battle.effect)) {
			foe.volatiles.taunt.duration = 2;
		}
		break;
	case 'astralcore':
		clearEntryHazards(battle, holder, 'ability: Astral Core');
		battle.boost({ spe: 1 }, holder, holder, battle.effect);
		break;
	case 'streettyrant':
		if (!foe.hp) return false;
		battle.boost({ atk: -1, def: -1 }, foe, holder, battle.effect);
		break;
	case 'enlightenment': {
		let cleared = false;
		let stat: BoostID;
		for (stat in holder.boosts) {
			if (holder.boosts[stat] >= 0) continue;
			holder.boosts[stat] = 0;
			cleared = true;
		}
		if (cleared) battle.add('-clearnegativeboost', holder, '[from] ability: Enlightenment');
		heal(6);
		break;
	}
	case 'woolyconductor':
		heal(16);
		if (weather('raindance') || battle.field.weather === 'raindance') {
			battle.field.weatherState.duration = Math.max(5, battle.field.weatherState.duration || 0);
		}
		battle.field.setAura('electricterrain', 5, holder, battle.effect, true);
		battle.add('-message', 'The Tempest Dragon called down a thunderstorm!');
		break;
	case 'hellfireeclipse':
	case 'stormfright': {
		const status = id === 'hellfireeclipse' ? 'brn' : 'par';
		if (foe.status === status) heal(4);
		else if (!foe.hp || !foe.trySetStatus(status, holder, battle.effect)) return false;
		break;
	}
	case 'ironvise':
		if (holder.status === 'brn') holder.cureStatus();
		heal(4);
		break;
	case 'bogbody':
		if (foe.hp && !foe.status) foe.trySetStatus('par', holder, battle.effect);
		heal(8);
		break;
	case 'worldaxis':
		screen(battle, holder, 'lightscreen');
		clearEntryHazards(battle, holder, 'ability: World Axis');
		break;
	case 'heavyartillery':
		if (foe.hp) {
			const stat = foe.getStat('atk') >= foe.getStat('spa') ? 'atk' : 'spa';
			battle.boost({ [stat]: -1 }, foe, holder, battle.effect);
		}
		heal(8);
		break;
	case 'rimeknuckle':
		if (!foe.hp) return false;
		battle.boost({ def: -1, spe: -1 }, foe, holder, battle.effect);
		break;
	case 'phalanxform':
		screen(battle, holder, 'reflect');
		for (const stat of ['def', 'spd'] as const) {
			if (holder.boosts[stat] >= 0) continue;
			holder.setBoost({ [stat]: 0 });
			battle.add('-setboost', holder, stat, 0, '[from] ability: Phalanx Form');
		}
		break;
	case 'familyguardian':
		for (const ally of holder.alliesAndSelf()) {
			if (!ally.hp) continue;
			if (ally.status) ally.cureStatus();
			heal(6, ally);
		}
		break;
	case 'froststalker':
		if (!foe.hp) return false;
		battle.boost({ spe: -1 }, foe, holder, battle.effect);
		if (!foe.getVolatile('healblock') && foe.addVolatile('healblock', holder, battle.effect)) {
			foe.volatiles.healblock.duration = 3;
		}
		break;
	case 'absolutezero':
		if (fastCharge(battle, id, holder, foe)) screen(battle, holder, 'auroraveil');
		else if (!weather('snowscape')) return false;
		break;
	case 'stormcalling':
		if (fastCharge(battle, id, holder, foe)) {
			for (const ally of holder.alliesAndSelf()) if (ally.hp) heal(5, ally);
		} else if (!weather('raindance')) return false;
		break;
	case 'desertshell':
		if (fastCharge(battle, id, holder, foe)) {
			screen(battle, holder, 'reflect');
			heal(8);
		} else if (!weather('sandstorm')) return false;
		break;
	case 'helios':
		if (fastCharge(battle, id, holder, foe)) {
			if (foe.hp && !foe.status) foe.trySetStatus('brn', holder, battle.effect);
			heal(8);
		} else if (!weather('sunnyday')) return false;
		break;
	case 'cursedmarionette':
		if (!foe.hp) return false;
		if (foe.volatiles.curse) {
			if (!foe.lastMove || !foe.addVolatile('disable', holder, battle.effect)) return false;
		} else if (!foe.addVolatile('curse', holder, battle.effect)) return false;
		break;
	case 'dunecarver':
		for (const barrier of ['reflect', 'lightscreen', 'auroraveil']) foe.side.removeSideCondition(barrier);
		if (foe.hp) battle.boost({ def: -1 }, foe, holder, battle.effect);
		heal(8);
		break;
	}
	return true;
}

export function installMegaMeters(
	abilities: AbilityDataTable,
	bank: (ability: AbilityDataTable[ID], charge: string, ready: string) => void,
) {
	for (const [id, species, title, types, reward] of megaMeters) {
		const ability = abilities[id];
		const prefix = title.toLowerCase().replace(/ /g, '');
		const charge = prefix + 'charge', ready = prefix + 'ready';
		if (ability.shortDesc) addMeterText(ability, id, title, types, reward);
		bank(ability, charge, ready);
		if (id === 'adaptivecore') {
			// Only a real switch-out banks the ready marker. Suppression ending cannot rearm the perks.
			const start = ability.onStart!;
			ability.onStart = function (holder) {
				if (holder.species.id === species && holder.m.bankedSignaturePressure === ready) {
					delete holder.m.bankedSignaturePressure;
					delete holder.m.downloadLaserFocusUsed;
					delete holder.m.defragmentLockOnUsed;
					this.add('-activate', holder, 'Reboot');
				}
				start.call(this, holder);
			};
		}
		const oldHit = ability.onSourceAfterDamageApplied;
		ability.onSourceAfterDamageApplied = function (damage, target, source, move: MeterMove) {
			oldHit?.call(this, damage, target, source, move);
			if (source.species.id !== species &&
				!(id === 'hellfireeclipse' && source.species.id === 'houndoomvoidmega') &&
				!(id === 'voidvoice' && source.species.id === 'gardevoirmegaalt')) return;
			if (move.packStrike || !source.hp || damage <= 0 || source.isAlly(target) || move.effectType !== 'Move' ||
				move.category === 'Status' || move.flags.futuremove || !qualifies(this, id, move, types)) return;
			(move.pressureVictims ||= new Set()).add(target);
		};
		const resolved = ability.onAnyAfterAttackResolved;
		ability.onAnyAfterAttackResolved = function (holder, target, move: MeterMove) {
			resolved?.call(this, holder, target, move);
			if (holder !== this.effectState.target || !move?.pressureVictims?.size || !holder.hp || !holder.isActive) return;
			const foes = [...move.pressureVictims];
			delete move.pressureVictims;
			const foe = foes.find(p => p.hp && p.isActive) || foes[0];
			const charged = !!holder.volatiles[ready];
			if (id === 'adaptivecore' && charged) return;
			if (charged || (id === 'woolyconductor' && holder.volatiles[charge])) {
				if (payoff(this, id, holder, foe)) {
					holder.removeVolatile(charged ? ready : charge);
					this.add('-activate', holder, 'ability: ' + ability.name);
				}
				return;
			}
			const partial = holder.removeVolatile(charge);
			if (!partial && id !== 'adaptivecore') this.heal(holder.baseMaxhp / 16, holder, holder, this.effect);
			if (id === 'woolyconductor' && foes.length >= 2) {
				if (payoff(this, id, holder, foe)) this.add('-activate', holder, 'ability: ' + ability.name);
				else holder.addVolatile(charge);
				return;
			}
			holder.addVolatile(partial || foes.length >= 2 || fastCharge(this, id, holder, foe) ? ready : charge);
		};
	}
}

const meterSummaries: Record<Meter, string> = {
	voidvoice: 'Sky Fold, Queenly Majesty and Void Veil. Devotion heals allies and sets Safeguard.',
	expiration: 'Hydra Bond + Berserk. Dark and Dragon hits build to break screens and Taunt.',
	astralcore: 'Star Lens, Misaligned Stars and Victory Star. Cosmic Spin clears hazards and raises Speed.',
	streettyrant: 'Intimidate + Mold Breaker. Dark and Fighting hits build to lower Attack and Defense.',
	enlightenment: 'Limber + Apophyll Mind. Fighting and Psychic hits build to heal 1/6 HP and clear stat drops.',
	woolyconductor: 'Fluffy + Star Lens. Two Electric or Dragon hits summon rain and Electric Aura for 5 turns.',
	hellfireeclipse: 'Dark Aura + Agony Flame. Fire or Dark hits build to a burn or 1/4 HP heal. Sun speeds this up.',
	stormfright: 'Storm Power + Lightning Rod. Electric hits build to paralysis or a 1/4 HP heal. Faster in rain.',
	ironvise: 'Tough Claws + Decoy Pincers. Bug or Steel hits build up to heal 1/4 HP and cure burn.',
	bogbody: 'Rain healing and Fire/Ice protection. Electric or Water hits charge paralysis and a 1/8 HP heal.',
	worldaxis: 'Starts Wonder Room. Ground or Psychic hits build to clear hazards and set Light Screen.',
	heavyartillery: 'Unaware. 2x pulse and bullet power. Salvo heals 1/8 HP and lowers the foe’s higher offense.',
	rimeknuckle: 'Frostbite chance; KO healing. Punches charge a drop to Defense and Speed.',
	phalanxform: 'Hydra Bond + Friend Guard + Battle Armor. Fighting or Steel hits charge a 3-turn Reflect.',
	familyguardian: 'Friend Guard + Healer. Normal or Fighting hits build to a team cure and 1/6 HP heal.',
	froststalker: 'Stakeout + Sharpness + Refrigerate + Witchbeast Tamer. Cold Snap slows foes and blocks healing.',
	absolutezero: 'Snow Warning + Mold Breaker + Filter. Ice or Electric hits charge snow or Aurora Veil.',
	stormcalling: 'Drizzle + Liquid Voice. Water or Grass hits build to summon rain or heal active allies in rain.',
	desertshell: 'Skill Link + Sand Stream. Ground or Bug hits charge sand or a 3-turn Reflect and heal in sand.',
	helios: 'Summons sun and ignores abilities. Fire or Dragon hits charge sun or a burn and heal in sun.',
	adaptivecore: 'Download + Defragment. Two damaging hits rearm Laser Focus and Lock-On for the next entry.',
	cursedmarionette: 'Misaligned Stars. Curses foes and deals 30% more to them. Grudge can disable their last move.',
	dunecarver: 'Takes 20% less physical damage. Slices clear hazards. Fault Line breaks screens and heals 1/8 HP.',
};

export function addMeterText(
	entry: { desc?: string, shortDesc?: string }, id: Meter, title: string, types: string, reward: string,
) {
	const twoHits = id === 'woolyconductor' || id === 'adaptivecore';
	const description = twoHits ? reward :
		'The first heals 1/16 HP. After two charges the next qualifying hit releases the effect. ' + reward;
	entry.desc = (entry.desc || entry.shortDesc || '') + ' ' + title + ' Pressure: ' + types +
		' attacks build once per foe damaged per move. Switching banks progress. ' + description;
	entry.shortDesc = meterSummaries[id];
}
