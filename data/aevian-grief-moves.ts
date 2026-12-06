export const AEVIAN_GRIEF_MOVE_IDS = [
	'aerialace', 'airslash', 'allyswitch', 'ancientpower', 'astonish', 'aurasphere', 'calmmind', 'chargebeam',
	'cosmicpower', 'curse', 'darkpulse', 'dazzlinggleam', 'defog', 'drainingkiss', 'dreameater', 'dualwingbeat',
	'energyball', 'fairywind', 'firespin', 'flamethrower', 'flash', 'flashcannon', 'fly', 'futuresight', 'gigaimpact',
	'gravity', 'guardswap', 'heatwave', 'hex', 'hyperbeam', 'hypnosis', 'icebeam', 'icywind', 'incinerate', 'irritation',
	'frustration', 'lightscreen', 'luckychant', 'magiccoat', 'magicroom', 'mindreader', 'miracleeye', 'mistyexplosion',
	'mistyterrain', 'moonblast', 'mysticalfire', 'nightshade', 'nightmare', 'ominouswind', 'painsplit', 'phantomforce',
	'poltergeist', 'powerswap', 'psychoshift', 'psychic', 'reflect', 'roost', 'safeguard', 'shadowball',
	'shadowclaw', 'shockwave', 'signalbeam', 'skillswap', 'solarbeam', 'spite', 'steelwing', 'storedpower',
	'tailwind', 'thief', 'thunderwave', 'trick', 'trickroom', 'whirlwind', 'willowisp', 'wonderroom',
] as const;

export const AEVIAN_GRIEF_MOVES = new Set<string>(AEVIAN_GRIEF_MOVE_IDS);
