/** Short field-local reference text. Incoming routes belong in the transition table. */
const starlight: Record<string, string> = {
	battlefervor: 'Prevents flinching and stat drops caused by other Pokémon.',
	auroracurrent: 'On entry, +1 Defense and Sp. Def. No weather required.',
	irondominion: 'Protects your side from opposing priority moves.',
	duskilate: 'Eligible Normal attacks become Dark and get a 1.5× conversion bonus.',
	eternalflower: 'Attack and Sp. Atk ×1.5.',
	ancientbloom: 'On entry, +1 Defense and Sp. Def. Attacks deal 1.5× damage.',
	fortressshell: 'On entry, +1 Defense, Sp. Def and Sp. Atk. Attacks deal 1.5× damage.',
	imperialmandate: 'At 50% HP or more, +1 Defense and Sp. Def replaces double power. Below half, lose those stages and gain 1.5× power and 2× Speed.',
	illuminate: 'On entry, +2 Sp. Atk. An adjacent ally gets Spotlight.',
	burningcrown: 'Attacks deal 1.5× damage.',
	armorize: 'Eligible Normal attacks become Steel and get a 1.5× conversion bonus.',
	marvelscale: 'Defense ×1.5 even without status.',
	mimicry: 'Changes the holder to Dark unless an aura overrides it.',
	mirrorarmor: 'Protects against opposing priority attacks.',
	relentlesshunt: '',
	sinisterblaze: 'On entry, +1 Defense and Sp. Def.',
	solaridol: 'On entry, +1 Defense.',
	lunaridol: 'On entry, +1 Sp. Def.',
	royaldecree: 'On entry, raises Defense or Sp. Def based on opposing offenses. +2 in singles, +1 otherwise.',
	wrathshield: 'On entry, +1 Sp. Def.',
	stalwart: 'On entry, +1 Sp. Atk.',
	ultrainstinct: 'The first attack each turn deals 35% less damage (40% against Ultra Ego). After dealing damage, recover ⅛ HP once per turn.',
	victorystar: 'Attacks against foes deal 1.5× damage.',
	auroraveil: 'Works without hail.',
	camouflage: 'Changes the user to Dark unless an aura overrides it.',
	cosmicpower: '+2 Defense and Sp. Def.',
	doomdesire: '4× power without weather.',
	flash: '', geomancy: '', gravity: '',
	healingwish: 'The incoming Pokémon gets +1 Attack and Sp. Atk even at full HP.',
	lightthatburnsthesky: '1.3× power. Clears the field even on a miss.',
	lunardance: 'The incoming Pokémon gets +1 Attack and Sp. Atk even at full HP.',
	meteorbeam: '1.5× power without weather.', solarbeam: '1.5× power without weather.',
	moonlight: 'Restores ¾ HP, or ⅔ in sun and ¼ in snow.',
	solarblade: 'Becomes Fairy type.',
	takeheart: '+2 Sp. Atk and Sp. Def.',
	terrainpulse: 'Becomes Dark unless an aura overrides it.',
	wish: 'Stores ¾ of the user’s max HP when cast.',
	naturepower: 'Calls Moonblast unless an aura overrides it.',
	magicalseed: '+1 Sp. Atk and Wish on the holder.',
};
const fieldNames: Record<string, string> = {
	ashenbeach: 'Ashen Beach', bewitchedwoods: 'Bewitched Woods', bigtop: 'Big Top',
	burning: 'Burning', cave: 'Cave', chessboard: 'Chess ?Board', coldeclipse: 'Cold Eclipse',
	rifteclipse: 'Rift Eclipse', infernaleclipse: 'Infernal Eclipse', corrosivemist: 'Corrosive Mist',
	corrosive: 'Corrosive', crystalcavern: 'Crystal Cavern', darkcrystalcavern: 'Dark Crystal Cavern',
	desert: 'Desert', dragonsden: 'Dragon[’\']?s? Den', factory: 'Factory', fairytale: 'Fairy Tale',
	forest: 'Forest', glitch: 'Glitch', haunted: 'Haunted', holy: 'Holy', icy: 'Icy', inverse: 'Inverse',
	mirrorarena: 'Mirror Arena', sky: 'Sky Field', volcanictop: 'Volcanic Top', volcanic: 'Volcanic',
	mountain: 'Mountain', murkwatersurface: 'Murkwater(?: Surface)?', newworld: 'New World',
	rainbow: 'Rainbow', rocky: 'Rocky', shortcircuit: 'Short.Circuit', snowymountain: 'Snowy Mountain',
	snowy: 'Snowy', starlightarena: 'Starlight(?: Arena)?', superheated: 'Super.?heated',
	swamp: 'Swamp', midnightzone: 'Midnight Zone', underwater: 'Underwater', wasteland: 'Wasteland',
	watersurface: 'Water Surface', electric: 'Electric', misty: 'Misty', psychic: 'Psychic', grassy: 'Grassy',
};
const fieldPattern = '(?:' + Object.values(fieldNames).sort((a, b) => b.length - a.length).join('|') + ')(?: Terrain| Field)?';
const fieldList = new RegExp('\\b' + fieldPattern +
	'(?:(?:, (?:and |or )?| and | or |/)' + fieldPattern + ')+\\b', 'g');
const names = Object.fromEntries(Object.entries(fieldNames).map(([key, value]) =>
	[key, new RegExp('^' + value + '(?: Terrain| Field)?$')]));
function belongs(list: string, field: string) {
	return list.split(/, (?:and |or )?| and | or |\//).some(part => names[field]?.test(part));
}

export function localEffects(field: string, id: string, effects: string[]): string[] {
	if (field === 'starlightarenaterrain' && Object.prototype.hasOwnProperty.call(starlight, id)) {
		return starlight[id] ? [starlight[id]] : [];
	}
	const key = field.replace(/terrain$/, '');
	if (id === 'flash' && effects.every(t => !/\bFlash\b(?! Cannon| Fire)/.test(t))) return [];
	if (id === 'battlefervor') return key === 'holy' ? ['Battle Fervor is inactive.'] :
		[starlight.battlefervor, ...(key === 'coldeclipse' ? ['On entry, foes lose 1 Speed unless behind Substitute.'] : [])];
	if (id === 'ultrainstinct') return [key === 'holy' ? 'Ultra Instinct is inactive.' : starlight.ultrainstinct];
	if (id === 'perfectforesight') {
		const priority: Record<string, string> = {
			desert: 'Sand Rush', ashenbeach: 'Sand Rush', icy: 'Slush Rush', snowymountain: 'Slush Rush',
			coldeclipse: 'Slush Rush', electric: 'Surge Surfer or Quick Feet', psychic: 'Telepathy',
			shortcircuit: 'Surge Surfer', midnightzone: 'Swift Swim',
		};
		return ['On entry, prioritizes foes with ' + (priority[key] || 'Swift Swim or Surge Surfer') +
			' or Speed Boost. Ties favor the higher attacking stat.'];
	}
	if (id === 'imperialmandate' || id === 'auroracurrent') return [starlight[id]];
	if (id === 'zenmode') return [
		(['icy', 'snowymountain', 'coldeclipse'].includes(key) ? 'Galarian Darmanitan' : 'Darmanitan') +
		' enters Zen Mode regardless of HP. Checked on entry, field change and turn end.'];
	if (id === 'echofiend') return ['Eligible sound moves become ' +
		(key === 'volcanic' ? 'Fire' : key === 'crystalcavern' ? 'Crystal' : 'Flying') +
		' and get ' + (key.endsWith('mountain') ? '1.5×' : '2×') + ' power.'];
	if (id === 'mirrorarmor' || id === 'irondominion') {
		if (key === 'coldeclipse') return ['Pressure lowers both opposing defenses by 2 stages. Substitute blocks the drops.'];
		return [key === 'mirrorarena' ? 'On entry, +1 evasion.' : 'On entry, +1 Defense and Sp. Def.'];
	}
	if (id === 'royaldecree') {
		const notes = [];
		if (['fairytale', 'chessboard', 'newworld'].includes(key)) notes.push(starlight.royaldecree);
		if (key === 'chessboard') notes.push('Both defenses ×1.5 unless Neutralization is active.');
		const retained = [];
		if (['desert', 'fairytale', 'cave', 'crystalcavern', 'newworld', 'volcanic'].includes(key)) {
			retained.push('Relic Armor and Defeatist defenses');
		}
		if (['fairytale', 'bewitchedwoods', 'haunted', 'misty', 'newworld'].includes(key)) retained.push('Magician Sp. Atk');
		if (['newworld', 'fairytale', 'chessboard'].includes(key)) retained.push('Stalwart Sp. Atk');
		if (retained.length) notes.push('The reset preserves these field boosts: ' + retained.join(', ') + '.');
		return notes.length ? notes :
			['On entry, resets stat stages and screens unless blocked by Neutralization or Safeguard.'];
	}
	if (id === 'fortressshell') {
		if (key === 'newworld') return [starlight.fortressshell];
		if (key === 'coldeclipse') return [starlight.ancientbloom];
		if (key === 'fairytale') return [
			'On entry, +1 Sp. Atk and Sp. Def. Defense also rises from both Shell Armor and the field bonus.'];
		return ['Draws in and absorbs Electric attacks to raise Attack and Sp. Atk.'];
	}
	if (id === 'pressure') return [key === 'underwater' ? 'On entry, tries to change the field to Midnight Zone.' :
		key === 'midnightzone' ? 'Moves targeting the holder cost 2 extra PP.' :
		'On each entry, opposing Pokémon lose 2 Defense and Sp. Def stages. Substitute and stat protection apply.'];
	if (id === 'download' && key !== 'glitch') return [key === 'factory' ?
		'On entry, doubles the usual stat increase.' : 'On entry, +1 Attack and Sp. Atk.'];
	if (id === 'dryskin') {
		const weather: Record<string, string> = {
			corrosivemist: 'Poison types heal ⅛ HP each turn. Steel types are unaffected. Others lose ⅛ HP.',
			desert: 'Lose ⅛ HP each turn.', murkwatersurface: 'Grounded Poison types heal ⅛ HP each turn.',
			watersurface: 'Heal 1/16 HP each turn while grounded.',
		};
		return [weather[key] || 'Heal 1/16 HP each turn. This stacks with weather recovery.'];
	}
	if (id === 'sapsipper' && ['grassy', 'forest'].includes(key)) {
		return ['Heal ' + (key === 'forest' ? '⅛' : '1/16') + ' HP each turn.'];
	}
	if (id === 'swarm' && field.startsWith('flowergarden')) return ['At any HP, Bug attacks gain ' +
		(['', '1.5', '1.5', '1.8', '1.8', '2'][Number(field.slice(-1))]) + '× power.'];
	if (id === 'sinisterblaze') return [
		...(!['icy', 'snowymountain'].includes(key) ? [starlight.sinisterblaze] : []),
		...(['snowymountain', 'icy', 'coldeclipse'].includes(key) ?
			['Adds Ice typing as an active ability, except on Abysseon and Divineon.'] : []),
	];
	if (id === 'terrainpulse' && effects[0]?.startsWith('Becomes ')) {
		const doubles = [
			'electric', 'grassy', 'misty', 'psychic', 'mountain', 'snowymountain', 'sky', 'volcanictop', 'rainbow'].includes(key);
		return [effects[0], 'An active aura overrides the type.',
			...(doubles ? ['2× power without an aura unless the target has adaptive protection.'] : [])];
	}
	if (id === 'auroraveil' && effects.some(line => line.includes('without hail'))) {
		return ['Works without hail.',
			...(key === 'mirrorarena' ? ['Lasts 8 turns. Also grants +1 evasion after a successful move that turn.'] : [])];
	}
	if (id === 'relentlesshunt') return effects.some(line => line.includes('1.3× power only')) ?
		(['cave', 'fairytale', 'volcanic', 'crystalcavern',
			'bigtop', 'rocky', 'mountain', 'snowymountain', 'newworld', 'dragonsden'].includes(key) ?
			['Attacks that gain priority from this ability get 1.3× power.'] :
			key === 'coldeclipse' ? effects.filter(line => !line.includes('1.3× power only')) : []) : effects;
	if (id === 'duskilate' && effects.length > 1) {
		const type = ['holy', 'rainbow'].includes(key) ? 'Fairy' : 'Dark';
		return ['Eligible Normal moves become ' + type + ' and gain 1.5× power.', ...(key === 'coldeclipse' ?
			['Immune to hail and the Speed penalty. Both defenses ×1.5.'] : [])];
	}
	const out: string[] = [];
	for (const line of effects) {
		// Keep destinations, trigger names and type lists intact. Scope lists of fields only.
		if (/changes? (?:the |this )?field|(?:becomes?|turns? into|transforms? into) /i.test(line) ||
			/(?:moves|attacks) (?:gain|deal)|^(?:To |From )/i.test(line)) {
			out.push(line);
			continue;
		}
		const lists = line.match(fieldList) || [];
		if (lists.length && names[key]) {
			const relevant = lists.filter(list => belongs(list, key));
			if (!relevant.length && lists.some(list =>
				/New World|Fairy Tale|Eclipse|Cavern|Arena|Mountain|Surface|Chess|Haunted/.test(list) ||
				/Woods|Volcanic|Underwater|Cave|Terrain|Field|Beach|Desert|Holy|Rocky|Wasteland/.test(list))) continue;
			if (relevant.length === lists.length) {
				out.push(line.replace(fieldList, 'this field')
					.replace(/^this field (grant|give|add|increase|enable|boost) /, 'This field $1s ')
					.replace(/^this field /, 'This field '));
				continue;
			}
		}
		out.push(line);
	}
	return [...new Set(out)];
}
