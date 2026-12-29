import type { AbilityDataTable } from '../sim/dex-abilities';
import { composeSelectedAbility } from './selected-mega-simplifications';

export const AwakeningDragonDescriptions = {
	skytyrant: {
		shortDesc: 'Intimidate. Wind boosts higher offense once per turn. Jetstream sets Tailwind and cuts foes’ Atk.',
		desc: 'Intimidate lowers adjacent foes’ Attack on entry. Absorbs all wind moves. Once per turn, the first absorption gives +1 to the higher of Attack and Sp. Atk, including stages (Attack wins ties). During Strong Winds, Dragon and Flying attacks ignore positive defensive stages. Jetstream Pressure: damage opposing HP with Flying and Dragon attacks in either order. The first clears Attack and Sp. Atk drops. After both, the next Dragon or Flying attack ignores screens. On damaging a foe, it lowers all active foes’ Attack by 1 and starts two turns of Tailwind if absent. Jetstream calls Strong Winds for 6 turns on Mountain, Snowy Mountain or Volcanic Top, or 8 on Sky Field, even if Tailwind is already active. Existing Tailwind keeps its timer. Aerilate conversions count. Switching banks progress.',
	},
	rightfulexalt: {
		shortDesc: 'Serene Grace + Inner Focus + Wind Power.',
		desc: 'Doubles eligible secondary chances and blocks flinching and Intimidate. Wind Power absorbs wind moves for +1 Sp. Atk and grants +1 Sp. Atk when Tailwind starts or on entry under Tailwind. Setting Tailwind clears confusion and accuracy drops. Strong Winds boost Sp. Atk each turn on Mountain, Snowy Mountain and Volcanic Top, both offenses elsewhere except Sky.',
	},
};

export function installAwakeningDragons(abilities: AbilityDataTable) {
	abilities.skytyrant = {
		name: 'Sky Tyrant', num: 11986, rating: 3, flags: {},
		...AwakeningDragonDescriptions.skytyrant,
	};
	composeSelectedAbility(abilities, 'skytyrant', ['intimidate'], true);
	abilities.skytyrant.onTryHit = function (target, source, move) {
		if (target === source || !move.flags.wind) return;
		if (this.pierceGmaxGuard(target, move, 'Sky Tyrant')) return;
		if (target.m.skyTyrantBoostTurn === this.turn) {
			this.add('-immune', target, '[from] ability: Sky Tyrant');
			return null;
		}
		target.m.skyTyrantBoostTurn = this.turn;
		const stat = target.getStat('atk', false, true) >= target.getStat('spa', false, true) ? 'atk' : 'spa';
		if (!this.boost({ [stat]: 1 }, target, target, this.effect)) {
			this.add('-immune', target, '[from] ability: Sky Tyrant');
		}
		return null;
	};
	abilities.skytyrant.onModifyMove = function (move, holder) {
		if (move.category === 'Status' || !this.movehasType(move, ['Dragon', 'Flying'])) return;
		if (holder.effectiveWeather() === 'deltastream') move.ignorePositiveDefensive = true;
		if (holder.volatiles.jetstreamready) move.ignoreScreens = true;
	};
	abilities.rightfulexalt = {
		name: 'Rightful Exalt', num: 11985, rating: 4, flags: {},
		...AwakeningDragonDescriptions.rightfulexalt,
	};
	composeSelectedAbility(abilities, 'rightfulexalt', ['serenegrace', 'innerfocus', 'windpower'], true);
}
