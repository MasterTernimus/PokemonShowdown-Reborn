import type { AbilityDataTable } from '../sim/dex-abilities';
import { composeSelectedAbility } from './selected-mega-simplifications';

export const MegaHydreigonDescriptions = {
	expiration: {
		shortDesc: 'Hydra Bond + Berserk. Berserk charges the next pair of follow-ups.',
		desc: 'Hydra Bond and Berserk. When Berserk activates, the next successful attack with standard Hydra Bond follow-ups hits at 100%, 50%, and 50% power. Switching clears the charge.',
	},
	abyssalrebirth: {
		shortDesc: 'Hydra Bond + Levitate.',
		desc: 'Hydra Bond adds its follow-up hits. Levitate grants Ground immunity.',
	},
};

export function installMegaHydreigon(abilities: AbilityDataTable) {
	abilities.expiration = { name: 'Expiration', num: 11980, rating: 5, flags: {} };
	composeSelectedAbility(abilities, 'expiration', ['hydrabond', 'berserk'], true);
	const hydraModifyMove = abilities.expiration.onModifyMove!;
	abilities.expiration.onModifyMove = function (move, source, target) {
		const nativeMultihit = !!move.multihit;
		hydraModifyMove.call(this, move, source, target);
		if (this.effectState.berserkCharge && !nativeMultihit && !move.damage && !move.damageCallback &&
			move.multihitType === 'hydrabond' && !move.hydraBondSpread) move.expirationCharged = true;
	};
	abilities.expiration.onAfterMoveSecondarySelf = function (source, target, move) {
		if (move.expirationCharged) delete this.effectState.berserkCharge;
	};
	abilities.abyssalrebirth = {
		...abilities.hydraflight,
		name: 'Abyssal Rebirth',
		num: 11981,
	};
	for (const [id, text] of Object.entries(MegaHydreigonDescriptions))
		Object.assign(abilities[id as Lowercase<string>], text);
}
