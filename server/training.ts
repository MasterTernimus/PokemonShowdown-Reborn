import { Battle } from '../sim/battle';
import { Dex } from '../sim/dex';
import { Teams } from '../sim/teams';
import { calculatorFormats } from '../sim/custom-calculator';
import type { Side } from '../sim/side';

type Option = { label: string, choice: string };
const limit = 40;

function practiceTeam(text: unknown, size: number) {
	if (typeof text !== 'string' || !text || text.length > 6000) throw new Error('Enter a team for each side.');
	const sets = Teams.import(text);
	if (!sets || sets.length < size || sets.length > 6)
		throw new Error('Choose ' + String(size) + ' to 6 Pokémon per team.');
	for (const set of sets) {
		const species = Dex.species.get(set.species);
		if (!species.exists) throw new Error('Unknown Pokémon. Check your imported sets.');
		set.name = set.species = species.name;
		if (!set.ability) set.ability = species.abilities[0];
		if (!Dex.abilities.get(set.ability).exists || (set.item && !Dex.items.get(set.item).exists)) {
			throw new Error('Check the ability and item on ' + species.name + '.');
		}
		if (!set.moves?.length || set.moves.length > 4 || set.moves.some(id => {
			const move = Dex.moves.get(id);
			return !move.exists || move.isZ || move.isMax;
		})) throw new Error('Give ' + species.name + ' one to four known moves. Select Z and Max moves during play.');
		if ((set.level && (!Number.isInteger(set.level) || set.level < 1 || set.level > 100)) ||
			(set.nature && !Dex.natures.get(set.nature).exists) || (set.teraType && !Dex.types.get(set.teraType).exists)) {
			throw new Error('Check level, nature and Tera type on ' + species.name + '.');
		}
		for (const [table, max] of [[set.evs, 252], [set.ivs, 31]] as const) {
			if (table && Object.values(table).some(n => !Number.isInteger(n) || n < 0 || n > max)) {
				throw new Error('Check EVs and IVs on ' + species.name + '.');
			}
		}
	}
	return sets;
}

function choices(side: Side) {
	const request = side.activeRequest;
	if (!request || request.wait || request.teamPreview || side.battle.ended) return [];
	return side.active.map((p, slot) => {
		const options: Option[] = [];
		const pass = { label: 'Wait', choice: 'pass' };
		const action = !request.forceSwitch && request.active[slot];
		if (request.forceSwitch ? !request.forceSwitch[slot] : !p?.hp) return [pass];
		if (action) {
			const add = (index: number, label: string, target: string, mode = '') => {
				const choice = 'move ' + String(index + 1) + (mode ? ' ' + mode : '');
				if (side.active.length === 1 || !side.battle.actions.targetTypeChoices(target)) {
					options.push({ choice, label });
					return;
				}
				for (const mon of [...side.foe.active, ...side.active]) {
					if (!mon?.hp) continue;
					const loc = p.getLocOf(mon);
					if (!side.battle.validTargetLoc(loc, p, target)) continue;
					const position = (loc > 0 ? 'foe ' : 'ally ') + String(mon.position + 1);
					options.push({ choice: choice + ' ' + String(loc), label: label + ' → ' + position + ' ' + mon.species.name });
				}
			};
			for (const [i, m] of action.moves.entries()) {
				const target = m.target || Dex.moves.get(m.id).target;
				if (!m.disabled) {
					add(i, m.move, target);
					for (const [mode, allowed, aim] of [
						['mega', action.canMegaEvo, m.megaTarget],
						['megax', action.canMegaEvoX, m.megaXTarget],
						['megay', action.canMegaEvoY, m.megaYTarget],
					] as const) {
						if (allowed) add(i, (action.megaForms?.[mode] || mode) + ' · ' + m.move, aim || target, mode);
					}
					if (action.canTerastallize) add(i, 'Tera ' + action.canTerastallize + ' · ' + m.move, target, 'terastallize');
				}
				const z = action.canZMove?.[i];
				if (z) add(i, 'Z · ' + z.move, z.target || target, 'zmove');
				const max = action.maxMoves?.maxMoves[i];
				if (action.canDynamax && max && !max.disabled) add(i, 'Max · ' + max.move, max.target, 'dynamax');
			}
		}
		if (!action || !action.trapped) {
			for (const [i, mon] of side.pokemon.entries()) {
				if (!mon.isActive && mon.hp)
					options.push({ label: 'Switch to ' + mon.species.name, choice: 'switch ' + String(i + 1) });
			}
		}
		if (request.forceSwitch && side.pokemon.filter(mon => !mon.isActive && mon.hp).length <
			request.forceSwitch.filter(Boolean).length) options.push(pass);
		return options.length ? options : [pass];
	});
}

// Replay a bounded choice history in an isolated worker. No room, ladder, shared state or public log.
export function runTraining(input: { format: string, teams: string[], seed: number, history: unknown[] }) {
	const format = calculatorFormats().find(f => f.id === input?.format && f.gameType !== 'freeforall');
	if (!format || !Number.isSafeInteger(input.seed) || input.seed < 1 || input.seed > 2147483647 ||
		!Array.isArray(input.teams) || input.teams.length !== 2 ||
		!Array.isArray(input.history) || input.history.length > limit) throw new Error('Invalid training setup.');
	const teams = input.teams.map(team => practiceTeam(team, format.gameType === 'doubles' ? 2 : 1));
	const seed = input.seed;
	const battle = new Battle({ formatid: format.id, format,
		seed: `gen5,${seed >>> 16},${seed & 65535},${(seed ^ 0xa5a5) & 65535},${(seed ^ 0x5a5a) >>> 16}` });
	try {
		battle.setPlayer('p1', { name: 'Blue', team: teams[0] });
		battle.setPlayer('p2', { name: 'Red', team: teams[1] });
		if (battle.requestState === 'teampreview') battle.makeChoices();
		let offset = 0;
		for (const step of input.history) {
			if (battle.ended || !Array.isArray(step) || step.length !== 2) throw new Error('Restart this training battle.');
			offset = battle.log.length;
			for (const [i, side] of battle.sides.entries()) {
				const valid = choices(side);
				const selected = step[i];
				if (!Array.isArray(selected) || selected.length !== valid.length ||
					valid.some((options, j) => !options.some(o => o.choice === selected[j]))) {
					throw new Error('That action is unavailable. Check the target, or restart after an engine update.');
				}
				if (!valid.length) continue;
				if (!side.choose(selected.join(', ')) || !side.isChoiceDone()) {
					throw new Error(side.choice.error || 'Choose a valid action for each active Pokémon.');
				}
			}
			battle.commitChoices();
		}
		const log = battle.log.slice(offset).filter((line, i, all) =>
			!line.startsWith('|split|') && !all[i - 2]?.startsWith('|split|')).slice(-160);
		return {
			training: true, turn: battle.turn, ended: battle.ended, winner: battle.winner,
			field: battle.field.terrain, weather: battle.field.weather, aura: battle.field.auraField, log, limit,
			sides: battle.sides.map(side => ({
				options: choices(side),
				party: side.pokemon.map(mon => ({
					name: mon.species.name, active: mon.isActive, hp: mon.hp, maxhp: mon.maxhp, status: mon.status,
					ability: mon.getAbility().name, boosts: mon.boosts, item: mon.getItem().name,
					effects: Object.keys(mon.volatiles).filter(id => !id.startsWith('ability:')),
				})),
			})),
		};
	} finally {
		battle.destroy();
	}
}
