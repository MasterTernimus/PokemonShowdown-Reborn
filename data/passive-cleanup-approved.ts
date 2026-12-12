import type { AbilityDataTable } from '../sim/dex-abilities';

export const PassiveCleanupDescriptions = {
	rivalry: {
		shortDesc:
			'1.3x power vs same-gender or genderless targets; other allies take 0.75x attack damage. Stacks.',
		desc: "Damaging moves have 1.3x power against targets of the same gender or genderless targets. All other matchups retain normal power with no penalty. Other allies take 25% less attack damage, including friendly fire, regardless of gender; the holder does not protect itself. Protection stacks with Friend Guard and with each other Rivalry holder. The same holder's active and passive Rivalry do not duplicate its effects.",
	},
	rockypayload: {
		shortDesc: 'Rock attacks use 1.5× Attack or Sp. Atk, or 2× on Mountain, Snowy Mountain and Volcanic Top.',
		desc: 'Rock attacks use 1.5× Attack or Special Attack, increased to 2× on Mountain, Snowy Mountain and Volcanic Top.',
	},

	unbridledwrath: {
		shortDesc: 'Sheer Force + Inner Focus.',
		desc: 'Full local Sheer Force removes eligible secondary effects and gives those moves approximately 1.3x power, once. Rampage moves still lock the user and cause their normal ending confusion. Full local Inner Focus prevents flinching and Intimidate Attack drops.',
	},

	venompincer: {
		shortDesc: 'Poison Touch; first opposing contact HP hit per entry lowers target Speed.',
		desc: "Full Poison Touch: contact attacks have a 30% poison chance, subject to Shield Dust, Covert Cloak and normal poison immunities. The first damaging contact hit dealing opposing HP damage each entry lowers that target's Speed by 1. Switching resets this allowance; ability changes do not. Misses, protection, immunity and Substitute-only damage do not spend it. A knockout spends it without lowering a fainted target's Speed.",
	},
	surgesurfer: {
		shortDesc:
			'Doubles Speed on Electric, Water Surface, Underwater, Murkwater Surface and Short-Circuit fields.',
		desc: "The Pokemon's Speed is doubled on Electric Terrain, Water Surface, Underwater, Murkwater Surface and Short-Circuit fields.",
	},
};

export function installPassiveCleanupApproved(abilities: AbilityDataTable) {
	const spinesHit = abilities.toxicspines.onDamagingHit!;
	abilities.toxicspines.onDamagingHitOrder = abilities.ironbarbs.onDamagingHitOrder;
	abilities.toxicspines.onDamagingHit = function (damage, target, source, move) {
		spinesHit.call(this, damage, target, source, move);
		if (!target.getPassives().includes('ironbarbs')) {
			abilities.ironbarbs.onDamagingHit!.call(this, damage, target, source, move);
		}
	};

	abilities.unbridledwrath = {
		...abilities.sheerforce,
		...abilities.innerfocus,
		name: 'Unbridled Wrath',
		num: 11441,
		rating: 4,
		flags: {},
	};
	const stormMove = abilities.ragingstorm.onModifyMove!;
	abilities.ragingstorm.onModifyMove = function (move, pokemon, target) {
		stormMove.call(this, move, pokemon, target);
		if (['outrage', 'thrash', 'petaldance', 'ragingfury'].includes(move.id)) {
			if (move.self?.volatileStatus === 'lockedmove') delete move.self;
			// End an existing rampage without triggering its confusion; leave prior confusion alone.
			delete pokemon.volatiles.lockedmove;
		}
	};

	abilities.freezerburn.onModifyDamage = function (damage, source, target, move) {
		if (target.status === 'brn' && this.movehasType(move, 'Ice')) return this.chainModify(1.2);
	};

	abilities.venompincer = {
		name: 'Venom Pincer',
		num: 11440,
		rating: 4,
		flags: {},
		onSourceDamagingHit: abilities.poisontouch.onSourceDamagingHit,
		onSourceAfterDamageApplied(damage, target, source, move) {
			if (
				!move ||
				move.effectType !== 'Move' ||
				!move.flags ||
				damage <= 0 ||
				target.isAlly(source) ||
				move.category === 'Status' ||
				source.volatiles.venompincerspent ||
				!this.checkMoveMakesContact(move, target, source)
			)
				return;
			source.addVolatile('venompincerspent', source, this.effect);
			if (target.hp) this.boost({ spe: -1 }, target, source, this.effect);
		},
	};
}
