import type { AbilityDataTable } from '../sim/dex-abilities';
import { clearEntryHazards } from './dune-carver';
import { PressureSignatures } from './pressure-signatures';

// Ability, eligible form, meter, qualifying attacks, payoff.
export const megaMeters = [
	['goldentalons', 'skarmorymega', 'Razor Plume', 'Steel, Flying or slicing',
		'Scatter one layer of Spikes on the target’s side and heal 1/8 HP even if Spikes are full.'],
	['slowclamp', 'slowbromega', 'Slow Boil', 'Water or Psychic',
		'Cure the user’s major status and lower one surviving foe’s Sp. Atk by 1.'],
	['atrocity', 'charizardmegax', 'Cinderheart', 'Fire or Dragon',
		'Heal 1/6 HP after recoil and clear negative Speed stages.'],
	['sunsovereign', 'charizardmegay', 'Suncrest', 'Fire or Flying',
		'Clear Stealth Rock from your side and set Light Screen for 3 turns.'],
	['siegelauncher', 'blastoisemega', 'Breach', 'Water, pulse or bullet',
		'After damage, break Reflect, Light Screen and Aurora Veil on the target’s side and lower its Sp. Def by 1.'],
	['toxicbloom', 'venusaurmega', 'Wild Bloom', 'Grass or Poison',
		'Poison one surviving foe. If it already has a status or cannot be poisoned, lower its higher attacking stat by 1.'],
	['monarchofice', 'empoleonmegax', 'Ice Crown', 'Water, Steel or Ice',
		'Recover 1/8 HP and start 3 turns of snow unless it is already snowing or hailing.'],
	['emperorsresolve', 'empoleonmegay', 'Tide Crown', 'Water, Steel or Flying',
		'Recover 1/8 HP and start 3 turns of rain unless it is already raining.'],
	['abysssniper', 'kingdra', 'Deadeye', 'Water or Dragon',
		'Gain Laser Focus for the next attack.'],
	['deepbore', 'excadrillmega', 'Bedrock', 'Ground or Steel',
		'Set Reflect for 3 turns and lower one surviving foe’s Speed by one stage.'],
	['corrosiveburn', 'salazzlemega', 'Fever', 'Fire or Poison',
		'Badly poison one healthy foe. Against a poisoned foe, block healing for 3 turns and recover 1/6 HP.'],
	['crushingvenom', 'drapion', 'Pincer', 'Dark, Poison, Bug or biting',
		'Lower one surviving foe’s Defense and Speed by one stage each and recover 1/8 HP.'],
	['perfectform', 'machamp', 'Kiai', 'Fighting or punching',
		'Gain Laser Focus for the next attack and heal 1/8 HP.'],
	['titansknuckles', 'machampgmax', 'Titan Chi', 'Fighting or punching',
		'Set Reflect and Mist for 3 turns and heal 1/8 HP.'],
	['dynamoheart', 'electivire', 'Dynamo', 'Electric or Fighting',
		'Paralyze one surviving foe and set Light Screen for 3 turns.'],
	['furnaceheart', 'magmortar', 'Furnace', 'Fire or Fighting',
		'Burn one surviving foe and set Reflect for 3 turns.'],
	['patriarchswrath', 'nidoking', 'Siege', 'Poison or Ground',
		'Break Reflect, Light Screen and Aurora Veil after damage and lower one foe’s Defense and Sp. Def by 1.'],
	['matriarchsvigil', 'nidoqueen', 'Regency', 'Poison or Ground',
		'Set Mist for 3 turns and heal the user and active allies by 1/6 HP.'],
	['wingedwraith', 'crobat', 'Bloodwing', 'Flying, Poison or draining',
		'Poison one surviving foe and heal 1/8 HP, or heal 1/4 HP if the foe is already poisoned.'],
	['gentleembrace', 'goodra', 'Dewdrop', 'Dragon or Water',
		'Heal the user and active allies by 1/8 HP and set Safeguard for 3 turns.'],
	['shellboundfury', 'goodrahisui', 'Shellguard', 'Dragon or Steel',
		'Set Reflect for 3 turns and remove the user’s negative stat stages.'],
	['windchime', 'chimechomega', 'Peal', 'Sound or Steel',
		'Ring Heal Bell to cure party status, set Safeguard and heal 1/8 HP (1/4 if the user is cured).'],
	['hauntedchime', 'chimechomegay', 'Requiem', 'Sound or Ghost',
		'Set Light Screen and Mist for 3 turns to protect the team from special attacks and stat drops.'],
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
const defensiveMeters = new Set<Meter>(['slowclamp', 'gentleembrace', 'shellboundfury']);
type MeterMove = ActiveMove & {
	pressureVictims?: Set<Pokemon>, pressureSurvivors?: Set<Pokemon>, packStrike?: boolean,
};

function qualifies(battle: Battle, id: Meter, move: ActiveMove, types: string) {
	switch (id) {
	case 'goldentalons': return move.flags.slicing || battle.movehasType(move, ['Steel', 'Flying']);
	case 'crushingvenom': return !!move.flags.bite || battle.movehasType(move, ['Dark', 'Poison', 'Bug']);
	case 'wingedwraith': return !!move.drain || battle.movehasType(move, ['Flying', 'Poison']);
	case 'perfectform':
	case 'titansknuckles': return !!move.flags.punch || battle.movehasType(move, 'Fighting');
	case 'windchime': return !!move.flags.sound || battle.movehasType(move, 'Steel');
	case 'hauntedchime': return !!move.flags.sound || battle.movehasType(move, 'Ghost');
	case 'adaptivecore': return true;
	case 'siegelauncher': return !!(move.flags.pulse || move.flags.bullet) || battle.movehasType(move, 'Water');
	case 'heavyartillery': return !!(move.flags.pulse || move.flags.bullet);
	case 'rimeknuckle': return !!move.flags.punch;
	case 'dunecarver': return move.flags.slicing || battle.movehasType(move, ['Ground', 'Dragon']);
	default: return battle.movehasType(move, types.split(/, | or /));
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
	case 'goldentalons':
		foe.side.addSideCondition('spikes', holder, battle.effect);
		heal(8);
		break;
	case 'slowclamp':
		if (holder.status) holder.cureStatus();
		if (foe.hp) battle.boost({ spa: -1 }, foe, holder, battle.effect);
		break;
	case 'atrocity':
		if (holder.boosts.spe < 0) {
			holder.setBoost({ spe: 0 });
			battle.add('-setboost', holder, 'spe', 0, '[from] ability: Atrocity');
		}
		heal(6);
		break;
	case 'sunsovereign':
		if (holder.side.removeSideCondition('stealthrock')) {
			battle.add('-sideend', holder.side, 'move: Stealth Rock', '[from] ability: Sun Sovereign', `[of] ${holder}`);
		}
		screen(battle, holder, 'lightscreen');
		break;
	case 'siegelauncher':
		for (const barrier of ['reflect', 'lightscreen', 'auroraveil']) foe.side.removeSideCondition(barrier);
		if (foe.hp) battle.boost({ spd: -1 }, foe, holder, battle.effect);
		break;
	case 'toxicbloom':
		if (!foe.hp) return false;
		if (foe.status || !foe.trySetStatus('psn', holder, battle.effect)) {
			const stat = foe.getStat('atk') >= foe.getStat('spa') ? 'atk' : 'spa';
			battle.boost({ [stat]: -1 }, foe, holder, battle.effect);
		}
		break;
	case 'monarchofice':
		if (!['hail', 'snow', 'snowscape'].includes(battle.field.weather)) weather('snowscape');
		heal(8);
		break;
	case 'emperorsresolve':
		if (!['raindance', 'primordialsea'].includes(battle.field.weather)) weather('raindance');
		heal(8);
		break;
	case 'patriarchswrath':
		for (const barrier of ['reflect', 'lightscreen', 'auroraveil']) foe.side.removeSideCondition(barrier);
		if (foe.hp) battle.boost({ def: -1, spd: -1 }, foe, holder, battle.effect);
		break;
	case 'matriarchsvigil':
	case 'gentleembrace':
		screen(battle, holder, id === 'matriarchsvigil' ? 'mist' : 'safeguard');
		for (const ally of holder.alliesAndSelf()) if (ally.hp) heal(id === 'matriarchsvigil' ? 6 : 8, ally);
		break;
	case 'wingedwraith':
		if (foe.status === 'psn' || foe.status === 'tox') {
			heal(4);
		} else {
			if (foe.hp && !foe.status) foe.trySetStatus('psn', holder, battle.effect);
			heal(8);
		}
		break;
	case 'deepbore':
		screen(battle, holder, 'reflect');
		if (foe.hp) battle.boost({ spe: -1 }, foe, holder, battle.effect);
		break;
	case 'corrosiveburn':
		if (!foe.hp) return false;
		if (foe.status === 'psn' || foe.status === 'tox') {
			if (!foe.getVolatile('healblock') && foe.addVolatile('healblock', holder, battle.effect)) {
				foe.volatiles.healblock.duration = 3;
			}
			heal(6);
		} else if (foe.status || !foe.trySetStatus('tox', holder, battle.effect)) {
			return false;
		}
		break;
	case 'crushingvenom':
		if (foe.hp) battle.boost({ def: -1, spe: -1 }, foe, holder, battle.effect);
		heal(8);
		break;
	case 'perfectform':
	case 'abysssniper':
		holder.addVolatile('laserfocus', holder, battle.effect);
		if (id === 'perfectform') heal(8);
		break;
	case 'titansknuckles':
		screen(battle, holder, 'reflect');
		screen(battle, holder, 'mist');
		heal(8);
		break;
	case 'dynamoheart':
	case 'furnaceheart':
		if (foe.hp && !foe.status) foe.trySetStatus(id === 'dynamoheart' ? 'par' : 'brn', holder, battle.effect);
		screen(battle, holder, id === 'dynamoheart' ? 'lightscreen' : 'reflect');
		break;
	case 'windchime': {
		// Resolve the existing team effect without starting a second attack or spending PP.
		const bell = battle.dex.getActiveMove('healbell');
		battle.singleEvent('Hit', bell, null, holder, holder, bell);
		break;
	}
	case 'hauntedchime':
		screen(battle, holder, 'lightscreen');
		screen(battle, holder, 'mist');
		break;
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
	case 'shellboundfury':
	case 'enlightenment': {
		let cleared = false;
		let stat: BoostID;
		for (stat in holder.boosts) {
			if (holder.boosts[stat] >= 0) continue;
			holder.boosts[stat] = 0;
			cleared = true;
		}
		if (cleared) battle.add('-clearnegativeboost', holder, '[from] ability: ' + battle.effect.name);
		if (id === 'shellboundfury') screen(battle, holder, 'reflect');
		else heal(6);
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
		const defensive = defensiveMeters.has(id);
		if (defensive) {
			// Defer defensive credit until the whole move ends, including multi-hit and spread attacks.
			ability.onAfterDamageApplied = function (damage, target, source, effect) {
				if (!source || source.isAlly(target) || target.species.id !== species || damage <= 0 ||
					effect.effectType !== 'Move' || effect.category === 'Status' || effect.flags.futuremove) return;
				((effect as MeterMove).pressureSurvivors ||= new Set()).add(target);
			};
		}
		const oldHit = ability.onSourceAfterDamageApplied;
		ability.onSourceAfterDamageApplied = function (damage, target, source, move: MeterMove) {
			oldHit?.call(this, damage, target, source, move);
			if (source.species.id !== species &&
				!(id === 'atrocity' && source.species.id === 'charizardmegaxalt') &&
				!(id === 'wingedwraith' && source.species.id === 'crobatalt') &&
				!(id === 'perfectform' && source.species.id === 'machampalt') &&
				!(id === 'titansknuckles' && source.species.id === 'machampgmaxalt') &&
				!(id === 'hellfireeclipse' && source.species.id === 'houndoomvoidmega') &&
				!(id === 'voidvoice' && source.species.id === 'gardevoirmegaalt')) return;
			if (move.packStrike || !source.hp || damage <= 0 || source.isAlly(target) || move.effectType !== 'Move' ||
				move.category === 'Status' || move.flags.futuremove || !qualifies(this, id, move, types)) return;
			(move.pressureVictims ||= new Set()).add(target);
		};
		const resolved = ability.onAnyAfterAttackResolved;
		ability.onAnyAfterAttackResolved = function (holder, target, move: MeterMove) {
			resolved?.call(this, holder, target, move);
			const defender = this.effectState.target as Pokemon;
			if (defensive && move?.pressureSurvivors?.delete(defender) &&
				defender.hp && defender.isActive && !defender.volatiles[ready]) {
				if (defender.removeVolatile(charge)) {
					defender.addVolatile(ready);
				} else {
					this.heal(defender.baseMaxhp / 16, defender, defender, this.effect);
					defender.addVolatile(charge);
				}
			}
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
	goldentalons: 'Good as Gold + Sharpness. Razor Plume sets Spikes and heals 1/8 HP.',
	slowclamp: 'Own Tempo + Analytic. Slow Boil cures status and lowers one foe’s Sp. Atk by 1.',
	atrocity: 'Blazing Monarch + Magma Armor. Cinderheart heals 1/6 HP and clears Speed drops.',
	sunsovereign: 'Infernal Dominion + White Smoke. Drought lasts 8 turns. Suncrest clears rocks and sets Light Screen.',
	siegelauncher: 'Tidal Monarch + Stalwart. Breach breaks screens and lowers Sp. Def by 1.',
	toxicbloom: 'Verdant Monarch + Self Sufficient. Wild Bloom poisons or lowers the foe’s higher offense.',
	monarchofice: 'Ice STAB. 30% frostbite. Crit and thaw frostbitten foes. Ice Crown heals 1/8 HP and starts snow.',
	emperorsresolve: 'Competitive + Flying STAB. Water, Steel or Flying hits charge Tide Crown for rain and 1/8 HP.',
	abysssniper: 'Sniper + Stalwart. Water and Dragon hits build to Laser Focus for the next attack.',
	deepbore: 'Mold Breaker + Power Drill. Ground and Steel hits charge Reflect and a Speed drop.',
	corrosiveburn: 'Corrosion + Oblivious. Fever inflicts toxic poison or blocks healing and restores 1/6 HP.',
	crushingvenom: 'Strong Jaw, Bug STAB and first-bite Heal Block. Pincer lowers Defense and Speed and heals 1/8 HP.',
	patriarchswrath: 'Power Drill + Whiplash. Siege breaks screens and lowers both defenses.',
	matriarchsvigil: 'Thick Fat, Power Drill and Friend Guard. Regency heals active allies and sets Mist.',
	wingedwraith: 'Infiltrator + Merciless. Bloodwing poisons foes and restores HP.',
	gentleembrace: 'Hydration and 20% less contact damage. Dewdrop heals the active team and sets Safeguard.',
	shellboundfury: 'Physical hits raise Sp. Atk once a turn. Shellguard clears stat drops and sets Reflect.',
	perfectform: 'Punches gain 40% power and bypass Defense boosts. Kiai heals 1/8 HP and grants Laser Focus.',
	titansknuckles: 'Punches gain 40% power and break screens. Crits heal. Titan Chi sets Reflect and Mist.',
	dynamoheart: 'Vital Spirit and an Electric opening boost. Dynamo charges paralysis and Light Screen.',
	furnaceheart: 'Vital Spirit and a Fire opening boost. Furnace charges burn and Reflect.',
	windchime: 'Armorize. Sound or Steel hits charge a free Heal Bell.',
	hauntedchime: 'Cursed Body + Restorative Chime. Sound or Ghost hits charge Light Screen and Mist.',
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
	heavyartillery: 'Maximum Output. 2x pulse and bullet power. Counter Battery reloads on a weakness hit once per entry.',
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
	const signature = Object.values(PressureSignatures).find(route => route.ability === id);
	const extra = id === 'crushingvenom' ? ' Bug attacks also get STAB.' :
		defensiveMeters.has(id) ? ' Surviving a direct enemy attack also adds one charge.' : '';
	entry.desc = (entry.desc || entry.shortDesc || '') + extra + ' ' + title + ' Pressure: ' + types +
		' attacks build once per foe damaged per move. Switching banks progress. ' + description;
	if (signature) entry.desc += ' Signature move: ' + signature.name + '.';
	entry.shortDesc = meterSummaries[id];
}
