import type { AbilityDataTable } from '../sim/dex-abilities';

export const CraftText = {
	cloakweave: {
		name: 'Cloak Weave',
		shortDesc: 'Overcoat. Bug attacks gain 20% power. Weather changes the cloak at turn end.',
		desc: 'Blocks powder and weather chip. Bug attacks gain 20% power. At turn end, sun or rain makes Plant Cloak, sand makes Sandy Cloak, and hail or snow makes Trash Cloak. Keeps the selected ability slot and last cloak when switching.',
	},
	perfectconstruction: {
		name: 'Perfect Construction',
		shortDesc: 'Armor blocks crits and cuts damage by 20%. Two hits turn Flash Cannon into Perfect Sphere.',
		desc: 'Battle Armor while building. Gain one charge per foe damaged per move. At two, shed the armor and turn Flash Cannon into Perfect Sphere. After firing, spend one full turn without armor or charges. Switching banks progress.',
	},
	radiantmalice: {
		name: 'Radiant Malice',
		shortDesc: 'Illuminate. Hit the same foe twice to give the next attack +1 priority and 30% power.',
		desc: 'Illuminate. Mark the first foe hit. Ignore its Speed boosts when racing it. Two hits on that foe ready Sublight. The next attack gains +1 priority and 30% power, then costs 1/8 HP on a hit. Two-turn cooldown. Switching keeps progress. Swift becomes Lightfall.',
	},
};

function weave(this: Battle, user: Pokemon) {
	if (user.species.num !== 413 || user.transformed || !user.isActive || !user.hp) return;
	const weather = user.effectiveWeather();
	const form = ['sunnyday', 'desolateland', 'raindance', 'primordialsea'].includes(weather) ? 'wormadam' :
		weather === 'sandstorm' ? 'wormadamsandy' :
		['hail', 'snow', 'snowscape'].includes(weather) ? 'wormadamtrash' : '';
	if (!form || user.species.id === form) return;
	const slots = user.species.abilities;
	const slot = (Object.keys(slots) as (keyof typeof slots)[]).find(k =>
		this.dex.abilities.get(slots[k]).id === user.baseAbility);
	const original = user.ability === user.baseAbility;
	if (!user.formeChange(form, this.effect, false, String(slot ?? '0'), '[msg]')) return;
	user.baseSpecies = user.species;
	user.details = user.getUpdatedDetails();
	if (!slot) return;
	const ability = this.dex.abilities.get(user.species.abilities[slot]);
	user.baseAbility = ability.id;
	if (original && user.ability !== ability.id) {
		user.setAbility(ability);
		this.add('-ability', user, ability.name, '[from] passive: Cloak Weave');
	}
}

type Hit = ActiveMove & {
	builtFor?: Set<Pokemon>, markedIntent?: boolean, sublightAttack?: boolean, lightHit?: boolean,
};

function armored(user: Pokemon) {
	return user.m.construction !== 2 && user.battle.turn > (user.m.rebuildUntil || 0);
}
function showArmor(user: Pokemon) {
	if (user.m.construction === 2) user.addVolatile('sphereready');
	else if (user.m.construction === 1) user.addVolatile('constructioncharge');
}
function lightReady(user: Pokemon) {
	return user.m.intentHits === 2;
}
function clearIntent(user: Pokemon) {
	delete user.m.intentFoe;
	delete user.m.intentHits;
	user.removeVolatile('killingintent');
	user.removeVolatile('sublight');
}

export function installCraft(abilities: AbilityDataTable) {
	abilities.cloakweave = {
		...abilities.overcoat, ...CraftText.cloakweave, num: 34201, onResidual: weave, onResidualOrder: 28,
		onBasePower(power, user, target, move) {
			if (move.category !== 'Status' && this.movehasType(move, 'Bug')) return this.chainModify(1.2);
		},
	};
	abilities.perfectconstruction = {
		...CraftText.perfectconstruction, num: 34202, rating: 4, flags: { breakable: 1 },
		onStart: showArmor,
		onEnd(user) {
			user.removeVolatile('constructioncharge');
			user.removeVolatile('sphereready');
		},
		onCriticalHit(target) {
			if (armored(target)) return false;
		},
		onSourceModifyDamage(damage, source, target) {
			if (armored(target)) return this.chainModify(0.8);
		},
		onSourceAfterDamageApplied(damage, foe, user, move: Hit) {
			if (!damage || !user.hp || user.isAlly(foe) || move.effectType !== 'Move' ||
				move.category === 'Status' || !armored(user) || move.builtFor?.has(foe)) return;
			(move.builtFor ||= new Set()).add(foe);
			user.m.construction = (user.m.construction || 0) + 1;
			if (user.m.construction === 2) user.removeVolatile('constructioncharge');
			showArmor(user);
		},
		onTryMove(user, target, move) {
			if (move.name !== 'Perfect Sphere' || user.m.construction !== 2) return;
			user.removeVolatile('sphereready');
			user.m.construction = 0;
			user.m.rebuildUntil = this.turn + 1;
			this.add('-message', 'A perfect sphere has no point of contact!');
		},
	};
	abilities.radiantmalice = {
		...abilities.illuminate, ...CraftText.radiantmalice, num: 34203, rating: 4, flags: {},
		onStart(user) {
			abilities.illuminate.onStart?.call(this, user);
			if (lightReady(user)) user.addVolatile('sublight');
			else if (user.m.intentFoe?.hp) user.addVolatile('killingintent');
			else clearIntent(user);
		},
		onEnd(user) {
			user.removeVolatile('killingintent');
			user.removeVolatile('sublight');
		},
		onFoeFaint(foe) {
			const user = this.effectState.target;
			if (user.m.intentFoe === foe && !lightReady(user)) clearIntent(user);
		},
		onModifyPriority(priority, user, target, move) {
			if (lightReady(user) && move.category !== 'Status' && !move.isZ && !move.isMax) return priority + 1;
		},
		onTryMove(user, target, move: Hit) {
			if (!lightReady(user) || move.category === 'Status' || move.isZ || move.isMax) return;
			move.sublightAttack = true;
			clearIntent(user);
			user.m.lightUntil = this.turn + 2;
			this.add('-message', 'The light itself bore killing intent!');
		},
		onBasePower(power, user, foe, move: Hit) {
			if (move.sublightAttack) return this.chainModify(1.3);
		},
		onSourceAfterDamageApplied(damage, foe, user, move: Hit) {
			if (!damage || !user.hp || user.isAlly(foe) || move.effectType !== 'Move' || move.category === 'Status') return;
			if (move.sublightAttack) {
				move.lightHit = true;
				return;
			}
			if (move.markedIntent || lightReady(user) || this.turn <= (user.m.lightUntil || 0)) return;
			if (!user.m.intentFoe?.hp && foe.hp) {
				user.m.intentFoe = foe;
				user.m.intentHits = 1;
				user.addVolatile('killingintent');
				this.add('-message', user.name + ' fixed its gaze on ' + foe.name + '!');
			} else if (user.m.intentFoe === foe) {
				user.m.intentHits = 2;
				user.removeVolatile('killingintent');
				user.addVolatile('sublight');
			} else {
				return;
			}
			move.markedIntent = true;
		},
		onAnyAfterAttackResolved(user, foe, move: Hit) {
			if (this.effectState.target !== user || !move?.lightHit || !user.hp) return;
			delete move.lightHit;
			this.damage(user.baseMaxhp / 8, user, user, this.effect);
		},
	};
}
