import { localEffects } from './field-guide-local';
import { ReviewedReferenceDetails } from '../data/field-guide-reviewed-reference-data';
import { FieldMessageTriggers } from '../data/field-message-triggers';
import { CheckedFieldReferences } from '../data/field-guide-reference-details';
import {
	FieldSeedNotes,
	FieldMoveMappings,
	FieldSecretPowerNotes,
	SharedFieldGuideRules,
} from '../data/public-field-guide-shared';
import { fieldGuideGroup, FieldGuideGroupingNotes } from '../data/field-guide-groups';
import { FS } from '../lib';
import { Dex } from '../sim/dex';
import { calculatorMetadata } from '../sim/custom-calculator';
import { Auras } from '../data/auras';
import { FieldNotes } from '../data/field-guide';
import { ReviewedFieldGuide } from '../data/public-field-guide';
import { RoomReference } from '../data/room-reference';
import { FieldCoolingMoves } from '../data/field-cooling';
import { fieldTransitionRoutes, type FieldTransitionRoute } from './field-guide-transitions';
import {
	conciseFieldNotes,
	FieldTransitionNotes,
	FieldTransitionExtraNotes,
	FieldAbilityComponents,
	ConciseFieldAbilityNotes,
} from '../data/field-guide-presentation';
const index = JSON.parse(FS('data/field-guide-index.json').readSync());
export function publicFieldGuide() {
	const fields = calculatorMetadata()
		.fields.filter(f => f.id)
		.map(field => ({
			...field,
			name: field.id === 'skyterrain' ? 'Sky Field' : field.id === 'volcanictopterrain' ? 'Volcanic Top' :
			field.id === 'adriennterrain' ? 'Adrienn Mixed Field' : field.name,
			kind: 'field',
			group: fieldGuideGroup(field.id),
			groupingNote: FieldGuideGroupingNotes[field.id] || '',
			sections: {
				...(ReviewedFieldGuide[field.id] || {}),
				...(ReviewedFieldGuide[field.id]?.['Battle messages'] ||
					FieldMessageTriggers[field.id] ||
					index.fieldStartMessages?.[field.id] ?
					{
						'Battle messages':
								FieldMessageTriggers[field.id] ||
								[
									...new Set<string>([
										...(ReviewedFieldGuide[field.id]?.['Battle messages'] || []),
										...(index.fieldStartMessages?.[field.id] || []),
									]),
								].map(message =>
									index.fieldStartMessages?.[field.id]?.includes(message) ?
										'“' + message + '” — appears when the field starts.' :
										'“' + message + '” is a battle message; it adds no separate effect.',
								),
					} :
					{}),
			},
			review: ReviewedFieldGuide[field.id] ?
				'Field effects and move, ability and item interactions.' :
				'Detailed effects are not available yet.',
			legacyNotes:
				ReviewedFieldGuide[field.id] || field.id === 'newworldterrain' ?
					[] :
					FieldNotes[field.id] || [],
			transitions: {
				incoming: [] as FieldTransitionRoute[],
				outgoing: [] as FieldTransitionRoute[],
				notes: [] as string[],
			},
			referenceDetails: fieldReferenceDetails(field.id),
			references: Object.fromEntries(
				Object.entries(index.fields[field.id] || {}).map(([kind, ids]) => [
					kind,
					(ids as string[]).map(
						id =>
							(kind === 'abilities' ?
								Dex.abilities :
								kind === 'moves' ?
									Dex.moves :
									Dex.items
							).get(id).name,
					),
				]),
			),
		}));
	const auras = Object.values(Auras).map(aura => {
		const frozen = aura.id === 'frozenaura',
			ashen = aura.id === 'ashenaura',
			rift = aura.id === 'riftaura';
		const sections: Record<string, string[]> = {
			'Boosts and general effects': [
				...Object.entries(aura.typeMultipliers).map(
					([type, n]) =>
						`${type} attacks: ${n < 1 ? 'weakened to ' : ''}${n}x power` +
						(aura.typeCondition === 'none' ?
							', including airborne users.' :
							aura.typeCondition === 'special' ?
								', for special attacks only.' :
								', while the attacker is grounded and not semi-invulnerable.'),
				),
				'Matching field and aura type bonuses do not multiply together. Named move bonuses are separate.',
				...(frozen ?
					[
						'On both sides, Frozen Aura neutralizes weaknesses from Ice typing. A second type keeps its usual weaknesses and resistances.',
					] :
					[]),
				...(aura.id === 'electricterrain' ?
					['Electric Aura adds no type-wide bonus over Short-Circuit.'] :
					[]),
				...(frozen || ashen || rift ?
					[
						"This aura does not grant the full Eclipse field's defenses, weather rules, field lock or seed-ability contact effects.",
					] :
					[]),
				...(rift ?
					[
						"Both sides receive the Dark and Ghost attack bonuses and the Fairy power reduction. Rift Aura does not apply the full field's sleeping damage, entry bonuses or extended Room and Gravity duration.",
						"Matching Fairy penalties do not multiply together: Fairy attacks remain at the stronger 0.5x on full Rift Eclipse or Infernal Eclipse. Spirit Break avoids Infernal Eclipse's Fairy penalty, so Rift Aura applies its own 0.75x penalty to that move.",
					] :
					[]),
			],
			Moves: Object.entries(aura.damageMultipliers).map(
				([id, n]) => `${Dex.moves.get(id).name}: ${n}x power from its named move bonus.`,
			),
			'Seeds and other effects': [
				`Mimicry selects ${aura.mimicryType}. An active aura also controls Camouflage and Terrain Pulse typing.`,
			],
			Duration: [
				`Normally ${aura.turns} turns; the source can change this duration. The aura has a separate timer and does not replace the main field.`,
			],
			'Battle messages': [...new Set(Object.values(aura.moveMessages))]
				.map(
					message =>
						'"' +
						message +
						'" - the named power bonus applies to ' +
						Object.entries(aura.moveMessages)
							.filter(([, text]) => text === message)
							.map(([id]) => Dex.moves.get(id).name)
							.join(', ') +
							'. This does not confirm a hit.',
				)
				.concat([
					'"' +
					aura.typeMessage +
					'" - a matching attack receives an aura power modifier. Matching field bonuses can reduce the extra multiplier.',
					'"' +
					aura.endMessage +
					'" - the aura ends or is cleared. This message causes no damage.',
				]),
		};
		if (frozen || ashen || rift) {
			sections.Duration = [
				`${frozen ? 'Bad Seeds' : ashen ? 'Ashen Seeds' : 'Rift Herald'} creates this aura on entry for 5 turns, or 8 with Amplifield Rock. An existing matching aura or Eclipse is not refreshed.`,
				rift ?
					'On no field, Rift Herald instead creates full Rift Eclipse. Over other fields, it creates Rift Aura without replacing the base field. Field restrictions still apply.' :
					`On no field or ${frozen ? 'Icy' : 'Volcanic'} Field, the ability instead creates full ${frozen ? 'Cold' : 'Infernal'} Eclipse. Field restrictions still apply.`,
				...(rift ?
					[
						'Rift Opening also creates Rift Aura over another field for 5 turns, or 8 with Amplifield Rock. On an empty field without Rift Aura, it creates full Rift Eclipse instead. It does not refresh an existing full Rift Eclipse.',
					] :
					[]),
				'The aura and main field have separate timers. Cold Eclipse does not pause the aura timer.',
			];
			sections.Transitions = [
				frozen ?
					'Either side can develop Frozen Aura into Cold Eclipse using Blizzard, Glaciate or Sheer Cold.' :
					ashen ?
						'Either side can develop Ashen Aura into Infernal Eclipse using Infernal Parade or Eruption.' :
						'Any user can develop an existing Rift Aura into Rift Eclipse with successful Rift Opening. Rift Herald is not required.',
				rift ?
					'Development consumes the aura. Use the temporary field’s remaining turns plus two, or the remaining aura turns over a permanent or empty field.' :
					'Development uses the temporary field’s remaining turns plus two, or the remaining aura turns over a permanent or empty field. It takes two uses, or one on an Eclipse field. Misses, immunities and Protect count.',
				...(rift ?
					[
						'Over another field, use Rift Opening once to create Rift Aura, then again to develop it. Rift Herald can prepare the aura on entry so that only one move use is needed.',
					] :
					[
						frozen ?
							'Direct Eclipse change: on Infernal Eclipse, any user can use Glaciate or Sheer Cold with Frozen Aura to create Cold Eclipse. This consumes the aura and adds two turns to a temporary field timer.' :
							'Direct Eclipse change: on Cold Eclipse, any user can use Eruption with Ashen Aura to create Infernal Eclipse. This consumes the aura and adds two turns to a temporary field timer.',
					]),
				rift ?
					'Field locks still apply. Failed or blocked conversions leave the aura intact. Gravity, weather and repeated ability entry do not develop this aura.' :
					'Field locks still apply. Failed or blocked conversions leave the aura intact. Gravity, weather and repeated aura-setting attempts do not develop this aura.',
				"Ordinary development is blocked by a Flower Garden base, Chessboard, Glitch, Bewitched Woods, Haunted, New World, Underwater, Midnight Zone and Dragon's Den.",
			];
			sections.Moves.push(
				`Nature Power calls ${Dex.moves.get(aura.naturePowerMove).name}, overriding the main field. Terrain Pulse becomes ${aura.mimicryType} and gains its aura-based 2x power bonus.`,
			);
			sections.Moves.push(
				`Secret Power uses the ${Dex.moves.get(aura.secretPowerMove).name} animation; this does not turn it into that move.`,
			);
			if (frozen)
				sections.Moves.push(
					'Dragon Rage deals 140 fixed damage. Freeze Shock and Ice Burn skip their charging turn.',
					'Overlapping Frozen Aura and Cold Eclipse bonuses to the same named move are not applied twice. Bitter Malice also avoids a duplicate bonus on Icy or Snowy Mountain; Chilling Water does so on Icy or Snowy Field.',
				);
		}
		return {
			id: aura.id,
			name: aura.name,
			kind: 'aura',
			group: fieldGuideGroup(aura.id),
			groupingNote: '',
			review: 'Aura bonuses and interactions.',
			legacyNotes: [],
			references: {},
			sections,
		};
	});
	const rooms = Object.entries(RoomReference).map(([id, entry]) => ({
		id,
		name: Dex.moves.get(id).name,
		kind: 'effect',
		group: 'Rooms & Gravity',
		summary: entry.summary,
		review:
			'Applies to all sides. Cold Eclipse blocks new uses and pauses existing timers for all four effects; their effects remain active. Rift Eclipse gives new uses eight turns.',
		groupingNote: '',
		sections: {
			...entry.sections,
			'Eclipse interactions': [
				'Cold Eclipse blocks new uses. Existing rooms and Gravity remain active, but their timers pause until Cold Eclipse ends.',
				'Rift Eclipse gives new uses 8 turns. It does not extend effects that were already active.',
				'Infernal Eclipse does not add a special room or Gravity duration. These effects coexist with the main field and aura.',
			],
			...(id === 'gravity' ?
				{
					'Impact moves': [
						Dex.moves
							.all()
							.filter(move => move.flags.gravityboost)
							.map(move => move.name)
							.join(', ') + '.',
					],
				} :
				{}),
		},
		legacyNotes: [],
		references: {},
		referenceDetails: {} as ReturnType<typeof fieldReferenceDetails>,
	}));
	// Keep all field-specific rules available, with one fact per line and transitions
	// on every field. Composite aliases remain searchable, not duplicate ability rows.
	for (const entry of [...fields, ...auras]) {
		const sections = entry.sections as Record<string, string[]>;
		if (entry.id === 'starlightarenaterrain') {
			sections.Moves = [
				'No weather: 4× power for Doom Desire.',
				'No weather: 2× power for Draco Meteor, Meteor Mash, Comet Punch, Spacial Rend, Swift, Hyperspace Hole, Hyperspace Fury, Moongeist Beam, Sunsteel Strike, Black Hole Eclipse, Searing Sunraze Smash and Menacing Moonraze Maelstrom.',
				'No weather: 1.5× power for Aurora Beam, Signal Beam, Flash Cannon, Luster Purge, Dazzling Gleam, Mirror Shot, Techno Blast, Solar Beam, Photon Geyser, Moonblast, Meteor Beam, Mirror Beam and Lightfall.',
				'Meteor Assault: No recharge, even during weather.',
				'Black Testament: Power is 1.2\u00d7.',
				'Secret Power: 30% chance to lower Sp. Def by one stage.',
			];
			sections.Abilities = ['Misaligned Stars: On surviving a repeated attack, heal 1/3 HP once per turn. ' +
				'The first repeat after switching back in heals 1/6 instead.'];
			sections['Boosts and general effects'] = ['No weather: Dark and Psychic attacks gain 1.5× power.',
				'No weather: Fairy attacks gain 1.3× power. Nostra\u2019s Wish gains 2× instead.',
				'Dark attacks also count as Fairy, even in weather.'];
		}

		if (entry.kind === 'field') {
			sections.Transitions = FieldTransitionNotes[entry.id] || sections.Transitions || [];
		}
		for (const [section, lines] of Object.entries(sections)) {
			sections[section] =
				section === 'Battle messages' ?
					lines.map(line =>
						line
							.replace(/ The [^.]*misspelled[^.]*\./g, '')
							.replace(/requests Volcanic Summit/g, 'changes the field to Volcanic'),
					) :
					conciseFieldNotes(lines);
		}
	}
	const routes = fieldTransitionRoutes();
	for (const field of fields) {
		field.transitions.incoming = routes.filter(
			route => route.to === field.id || route.alsoTo?.includes(field.id),
		);
		field.transitions.outgoing = routes.filter(route => route.from === field.id);
		field.transitions.notes = conciseFieldNotes(
			FieldTransitionExtraNotes[field.id] ??
			(field.sections as Record<string, string[]>).Transitions ??
			[],
		);
	}
	return {
		fingerprint: index.fingerprint,
		sharedRules: conciseFieldNotes(SharedFieldGuideRules),
		entries: [...fields, ...auras, ...rooms],
		coverage: {
			fields: fields.length,
			auras: auras.length,
			rooms: rooms.length,
			reviewedFields: Object.keys(ReviewedFieldGuide).length,
			exhaustive: false,
		},
		notice:
			'Browse field effects, moves, abilities and items. These notes describe current battle rules; some interactions may not be listed.',
	};
}

function fieldReferenceDetails(field: string) {
	const sections = ReviewedFieldGuide[field] || {};
	return Object.fromEntries(
		Object.entries(index.fields[field] || {}).map(([kind, ids]) => [
			kind,
			[
				...new Set(
					(ids as string[]).flatMap(id =>
						kind === 'abilities' ? FieldAbilityComponents[field]?.[id] || [id] : [id],
					),
				),
			].map(id => {
				const effect = (
					kind === 'abilities' ? Dex.abilities : kind === 'moves' ? Dex.moves : Dex.items
				).get(id);
				let notes =
					(kind === 'abilities' ? ConciseFieldAbilityNotes[field]?.[id] : undefined) ||
					CheckedFieldReferences[field]?.[kind]?.[id] ||
					(ReviewedReferenceDetails as Record<string, Record<string, Record<string, string[]>>>)[
						field
					]?.[kind]?.[id];
				if (
					kind === 'moves' &&
					FieldCoolingMoves[id] &&
					['dragonsdenterrain', 'volcanicterrain'].includes(field)
				) {
					const cooling =
						field === 'volcanicterrain' || FieldCoolingMoves[id] === 2 ?
							'One use changes the field to Cave, even on a miss, immunity or Protect.' :
							id === 'sparklingaria' ?
								'One use changes the field to Volcanic, even on a miss, immunity or Protect.' :
								'Adds one cooling step, even on a miss, immunity or Protect. Two steps change Dragon’s Den to Volcanic.';
					notes = [cooling];
				}
				if (!notes && kind === 'items' && FieldSeedNotes[field]?.includes(effect.name))
					notes = [FieldSeedNotes[field]];
				const mapping = FieldMoveMappings[field];
				if (!notes && mapping && kind === 'moves') {
					if (id === 'camouflage')
						notes = [
							'Changes the user to ' +
							mapping.camouflage +
							'. An active aura overrides the type; type-change restrictions apply.',
						];
					if (id === 'naturepower')
						notes = [
							'Calls ' +
							mapping.nature +
							'. Frozen Aura, Ashen Aura and Rift Aura override this lookup with their own Nature Power moves.',
						];
					if (id === 'terrainpulse')
						notes = [
							'Becomes ' +
							mapping.pulse +
							'. An active aura overrides its type. Only Electric, Grassy, Misty, Psychic, Mountain, Snowy Mountain, Sky, Volcanic Top and Rainbow full fields activate its separate doubled-power check, with no aura and no adaptive protection on the target.',
						];
					if (id === 'secretpower' && FieldSecretPowerNotes[field])
						notes = [FieldSecretPowerNotes[field]];
				}
				if (
					mapping &&
					kind === 'abilities' &&
					id === 'mimicry' &&
					(!notes ||
						!['coldeclipseterrain', 'crystalcavernterrain', 'newworldterrain'].includes(field))
				) {
					notes = [
						'Changes the holder to ' +
						mapping.mimicry +
						'. An active aura supplies its own type instead.',
					];
					if (field === 'coldeclipseterrain')
						notes.push('A successful type change also grants +1 Defense and Sp. Def.');
				}
				if (!notes) {
					const sectionNames =
						kind === 'abilities' ?
							['Abilities'] :
							kind === 'moves' ?
								['Moves', 'Transitions'] :
								['Seeds and other effects'];
					notes = [
						...new Set(
							sectionNames
								.flatMap(section => sections[section] || [])
								.filter(text => text.toLowerCase().includes(effect.name.toLowerCase())),
						),
					];
				}
				return {
					id,
					name: effect.name,
					reviewed: !!notes.length,
					fieldEffects: conciseFieldNotes(notes),
					localEffects: localEffects(field, id, conciseFieldNotes(notes)),
					generalSummary: '',
					...(kind === 'moves' ?
						{
							moveStats: (() => {
								const move = Dex.moves.get(id);
								return {
									type: move.type,
									category: move.category,
									power: move.basePower,
									accuracy: move.accuracy,
									pp: move.pp,
								};
							})(),
						} :
						{}),
				};
			}),
		]),
	);
}
