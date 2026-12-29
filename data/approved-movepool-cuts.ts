import { Pokedex } from './pokedex';
import { Aliases } from './aliases';
import { FormatsData } from './formats-data';
import { CosmeticBattleCounterparts } from './cosmetic-counterparts';

export const SawsbuckSeasonalMoves: Record<string, string> = {
	sawsbuck: 'aquastep', sawsbuckspring: 'aquastep', sawsbucksummer: 'blazekick',
	sawsbuckautumn: 'earthquake', sawsbuckwinter: 'tripleaxel',
};

export const ApprovedMovepoolCuts: Record<string, readonly string[]> = {
	abomasnow: ['glaciallance'],
	absol: ['aurasphere', 'mysticalfire', 'psyblade', 'tachyoncutter', 'doomdesire'],
	aegislash: ['psyblade'],
	aerodactyl: ['uturn', 'headlongrush'],
	alakazam: ['instruct', 'snarl', 'darkpulse'],
	alcremie: ['sparklyswirl'],
	alomomola: ['bodypress', 'razorshell'],
	altaria: ['bleakwindstorm', 'dragonascent', 'ficklebeam', 'drainingkiss', 'honeclaws', 'petaldance'],
	ambipom: ['beatup', 'cometpunch', 'gigadrain', 'solarblade', 'victorydance'],
	amoonguss: ['bodypress', 'closecombat', 'dazzlinggleam', 'skullbash', 'toxicspikes'],
	ampharos: ['flamethrower', 'fusionflare', 'fusionbolt', 'thundercage'],
	appletun: ['dragonenergy'],
	arbok: ['earthpower', 'fierydance'],
	arcanine: ['wideguard'],
	archaludon: ['ficklebeam', 'spikecannon'],
	ariados: ['darkestlariat', 'sonicboom', 'spikes'],
	armaldo: ['ceaselessedge', 'iciclespear', 'mightycleave', 'scaleshot'],
	aurorus: ['boomburst', 'diamondstorm'],
	banette: ['darkvoid', 'bittermalice', 'crushclaw', 'eeriespell', 'flashcannon', 'iciclespear', 'ironhead', 'magicpowder', 'meteormash', 'psychocut', 'sacredsword', 'smartstrike', 'playrough', 'slash', 'spectralthief'],
	basculegion: ['nastyplot', 'swordsdance', 'skullbash'],
	basculegionf: ['nastyplot', 'swordsdance', 'skullbash'],
	bastiodon: ['deluge', 'kingsshield', 'saltcure'],
	beautifly: ['magicpowder'],
	bellossom: ['seedflare'],
	blastoise: ['hydrosteam'],
	blaziken: ['thunderouskick'],
	braviary: ['headlongrush'],
	breloom: ['coaching', 'ironhead'],
	cacturne: ['baddybad', 'barbbarrage', 'ceaselessedge', 'earthpower', 'sludgebomb', 'smartstrike'],
	camerupt: ['steameruption'],
	ceruledge: ['psyblade'],
	clodsire: ['encore', 'landswrath'],
	cloyster: ['aquajet', 'quickguard'],
	coalossal: ['steameruption'],
	corsola: ['saltcure'],
	cradily: ['appleacid', 'deluge', 'sappyseed'],
	cryogonal: ['freezyfrost'],
	cyclizar: ['bulkup', 'collisioncourse', 'electrodrift', 'voltswitch', 'solarblade'],
	decidueye: ['pinmissile', 'rockblast', 'scaleshot'],
	decidueyehisui: ['pinmissile', 'rockblast', 'scaleshot'],
	delibird: [
		'bleakwindstorm', 'partingshot', 'destinybond', 'memento', 'milkdrink', 'flipturn', 'deluge',
		'futuresight', 'gunkshot', 'drillrun', 'dynamicpunch', 'tripleaxel', 'wideguard',
	],
	delphox: ['fakeout'],
	dhelmise: ['stealthrock'],
	donphan: ['electricterrain', 'electroball', 'voltswitch'],
	dragalge: ['clangingscales'],
	dragapult: ['ficklebeam'],
	druddigon: ['glaiverush', 'headlongrush'],
	electivire: ['fusionbolt', 'meteormash', 'fusionflare'],
	escavalier: ['bulletpunch'],
	espeon: ['aurasphere', 'flashcannon', 'freezingglare', 'psystrike'],
	farigiraf: ['instruct'],
	feraligatr: ['aquastep', 'iciclespear', 'razorshell', 'tripledive'],
	flapple: ['victorydance', 'dragonenergy'],
	flygon: ['clangingscales'],
	froslass: ['bleakwindstorm', 'magicpowder', 'bittermalice'],
	froslassaevian: ['waterspout'],
	gallade: ['cometpunch'],
	gardevoir: ['freezingglare', 'darkvoid', 'lovelykiss'],
	gengar: ['spectralthief'],
	glaceon: ['earthpower', 'hoarfrostmoon'],
	glalie: ['freezeshock', 'iceburn', 'mysticalfire'],
	gliscor: ['direclaw', 'toxicthread', 'desertsmark'],
	goodra: ['dragondance'],
	goodrahisui: ['dragondance'],
	gothitelle: ['freezingglare', 'magicpowder', 'dazzlinggleam', 'lifedew', 'teleport'],
	grapploct: ['matblock', 'surgingstrikes'],
	haxorus: ['mightycleave', 'psyblade'],
	heliolisk: ['hurricane', 'mysticalfire', 'seedbomb', 'snipeshot'],
	hippowdon: ['shoreup'],
	houndoom: ['torchsong', 'fierywrath'],
	jolteon: ['fusionbolt'],
	jynx: ['psychoboost', 'sparklingaria'],
	kabutops: ['sacredsword', 'ceaselessedge'],
	keldeo: ['stealthrock'],
	kingambit: ['psyblade', 'upperhand'],
	kingdra: ['dragonenergy', 'ficklebeam', 'spacialrend'],
	kommoo: ['shellsmash'],
	lilligant: ['calmmind', 'drainingkiss', 'earthpower', 'seedflare'],
	lilliganthisui: ['calmmind', 'drainingkiss', 'earthpower', 'seedflare'],
	lucario: ['shadowbone', 'thunderouskick'],
	lunatone: ['freezingglare', 'photongeyser', 'wideguard'],
	luxray: ['extremespeed'],
	machamp: ['meteormash'],
	magmortar: ['armorcannon', 'fusionflare', 'meteorbeam', 'steameruption'],
	magnezone: ['thundercage'],
	malamar: ['closecombat'],
	mandibuzz: ['spikes'],
	mantine: ['aquacutter', 'nastyplot'],
	maractus: ['earthpower', 'earthquake', 'nastyplot', 'quiverdance', 'rockblast', 'sizzlyslide', 'spikecannon', 'sizzleslide'],
	marowak: ['acrobatics', 'bodypress', 'dragondance', 'firelash', 'rockblast', 'shadowclaw', 'shadowsneak', 'wideguard', 'shoreup'],
	marowakalola: ['acrobatics', 'bodypress', 'dragondance', 'firelash', 'rockblast', 'shadowclaw', 'shadowsneak', 'wideguard', 'shoreup'],
	meganium: ['magicpowder', 'ragepowder'],
	metagross: ['shiftgear', 'doomdesire'],
	mightyena: ['followme', 'closecombat'],
	milotic: ['sparklingaria', 'freezingglare'],
	mimikyu: ['astralbarrage'],
	mismagius: ['springtidestorm'],
	nidoking: ['headlongrush', 'dragondance', 'shoreup'],
	nidoqueen: ['dragondance', 'headlongrush', 'shoreup'],
	ninetales: ['bittermalice', 'cosmicpower', 'eruption', 'fusionflare', 'jawlock', 'mistyexplosion', 'partingshot', 'searingshot'],
	noivern: ['clangingscales', 'overdrive', 'torchsong'],
	omastar: ['aurasphere', 'judgment', 'shelter'],
	oricorio: ['revivalblessing', 'fakeout'],
	pidgeot: ['sandsearstorm', 'wildboltstorm', 'taunt'],
	politoed: ['boomburst'],
	primarina: ['boomburst'],
	raichu: ['fusionbolt', 'freezedry', 'revivalblessing', 'thunderclap'],
	raichualola: ['fusionbolt', 'freezedry', 'revivalblessing', 'thunderclap'],
	rampardos: ['accelerock', 'mightycleave'],
	rhydon: ['mightycleave', 'saltcure', 'precipiceblades', 'shoreup'],
	rhyperior: ['mightycleave', 'saltcure', 'precipiceblades', 'shoreup'],
	roserade: ['airslash', 'appleacid', 'seedflare', 'earthpower', 'revivalblessing', 'quiverdance'],
	salamence: ['aeroblast'],
	samurott: ['shellsmash', 'psyblade'],
	samurotthisui: ['shellsmash', 'psyblade'],
	sawsbuck: ['firelash', 'aquaring', 'firespin', 'flamecharge', 'flareblitz', 'flipturn', 'heatcrash', 'icespinner', 'iciclecrash', 'rockslide', 'spikes', 'willowisp'],
	sawsbuckautumn: ['firelash', 'aquaring', 'firespin', 'flamecharge', 'flareblitz', 'flipturn', 'heatcrash', 'icespinner', 'iciclecrash', 'rockslide', 'spikes', 'willowisp'],
	sawsbuckspring: ['firelash', 'aquaring', 'firespin', 'flamecharge', 'flareblitz', 'flipturn', 'heatcrash', 'icespinner', 'iciclecrash', 'rockslide', 'spikes', 'willowisp'],
	sawsbucksummer: ['firelash', 'aquaring', 'firespin', 'flamecharge', 'flareblitz', 'flipturn', 'heatcrash', 'icespinner', 'iciclecrash', 'rockslide', 'spikes', 'willowisp'],
	sawsbuckwinter: ['firelash', 'aquaring', 'firespin', 'flamecharge', 'flareblitz', 'flipturn', 'heatcrash', 'icespinner', 'iciclecrash', 'rockslide', 'spikes', 'willowisp'],
	sceptile: ['hex', 'nastyplot', 'sacredsword', 'secretsword', 'smartstrike', 'psyblade'],
	scizor: ['meteormash'],
	scrafty: ['swordsdance'],
	silvally: ['earthquake', 'extremespeed'],
	skarmory: ['acrobatics'],
	slowbro: ['chillyreception'],
	slowbrogalar: ['chillyreception'],
	solrock: ['photongeyser', 'wideguard'],
	spinda: ['dragondance'],
	spiritomb: ['fierywrath'],
	staraptor: ['blazekick', 'extremespeed', 'headlongrush', 'tripleaxel'],
	swampert: ['auroraveil'],
	togekiss: ['springtidestorm', 'aeroblast', 'revivalblessing'],
	dusclops: ['darkvoid'],
	furret: ['extremespeed'],
	meowstic: ['aeroblast', 'revivalblessing'],
	meowsticf: ['aeroblast', 'revivalblessing'],
	torterra: ['rockwrecker', 'matblock'],
	tyrantrum: ['mightycleave', 'glaiverush'],
	ursaluna: ['ragefist'],
	ursalunabloodmoon: ['ragefist'],
	ursaring: ['ragefist'],
	vikavolt: ['meteorbeam'],
	volcarona: ['blueflare', 'fusionflare'],
	weavile: ['psyblade'],
	wishiwashi: ['earthpower', 'dragonhammer', 'flashcannon', 'foulplay', 'haze', 'hex', 'icespinner', 'iciclecrash', 'ironhead', 'mysticalfire', 'nastyplot', 'psychic', 'thunder', 'thunderbolt', 'tripledive', 'willowisp'],
	wishiwashischool: ['earthpower', 'dragonhammer', 'flashcannon', 'foulplay', 'haze', 'hex', 'icespinner', 'iciclecrash', 'ironhead', 'mysticalfire', 'nastyplot', 'psychic', 'thunder', 'thunderbolt', 'tripledive', 'willowisp'],
	wishiwashisevii: ['earthpower', 'dragonhammer', 'flashcannon', 'foulplay', 'haze', 'hex', 'icespinner', 'iciclecrash', 'ironhead', 'mysticalfire', 'nastyplot', 'psychic', 'thunder', 'thunderbolt', 'tripledive', 'willowisp'],
	wishiwashiseviischooling: ['earthpower', 'dragonhammer', 'flashcannon', 'foulplay', 'haze', 'hex', 'icespinner', 'iciclecrash', 'ironhead', 'mysticalfire', 'nastyplot', 'psychic', 'thunder', 'thunderbolt', 'tripledive', 'willowisp'],
	yanmega: ['quiverdance'],
	zangoose: ['bulletpunch', 'extremespeed', 'firstimpression', 'tripleaxel', 'uturn', 'skullbash'],
	zoroark: ['drainingkiss', 'moonblast'],
};

// Follow form changes and costumes, while preserving independent regional learnsets.
const specialParents: Record<string, string> = {
	marowakalolatotem: 'marowakalola', ninetalesreborn: 'ninetales', gardevoirvoid: 'gardevoir',
	corsolareborn: 'corsola', alcremiesaltedcream: 'alcremie', mightyenagrim: 'mightyena',
};
export const ApprovedFormMoveExclusions: Record<string, readonly string[]> = {};
const speciesID = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '') as ID;
const speciesAliases = [
	...Object.keys(FormatsData).filter(id => Aliases[id as ID]),
	...Object.values(Pokedex).flatMap(species => (species.cosmeticFormes || []).map(speciesID)),
	...Object.keys(Aliases).filter(id => id.endsWith('reborn')),
];
const formIDs = new Set([
	...Object.keys(Pokedex), ...speciesAliases, ...Object.keys(ApprovedMovepoolCuts), ...Object.keys(specialParents),
]);
for (const id of formIDs) {
	const excluded = new Set<string>(['naturalgift']);
	if (!['shaymin', 'shayminsky'].includes(id)) excluded.add('seedflare');
	const visited = new Set<string>();
	let form = id;
	while (form && !visited.has(form)) {
		visited.add(form);
		for (const move of ApprovedMovepoolCuts[form] || []) excluded.add(move);
		const species = Pokedex[form as ID];
		const parent = CosmeticBattleCounterparts[form] || specialParents[form] || species?.changesFrom ||
			(typeof species?.battleOnly === 'string' && species.battleOnly) ||
			((species?.isCosmeticForme || /(^|-)Mega($|-)|^(Gmax|Totem)$/.test(species?.forme || '')) && species.baseSpecies) ||
			(!species && Aliases[form as ID]);
		form = parent ? speciesID(parent) : '';
	}
	// Ground/Fighting Roserade had Earth Power before becoming an ability form.
	if (id === 'roseradeaevian') excluded.delete('earthpower');
	if (SawsbuckSeasonalMoves[id]) {
		for (const move of Object.values(SawsbuckSeasonalMoves)) {
			if (move !== SawsbuckSeasonalMoves[id]) excluded.add(move);
		}
	}
	ApprovedFormMoveExclusions[id] = [...excluded];
}

const restoredBronzongMoves = [
	'afteryou', 'assurance', 'eerieimpulse', 'icebeam', 'magicalleaf', 'magiccoat', 'magicroom',
	'mefirst', 'mirrorbeam', 'mirrorcoat', 'mirrorshot', 'reflecttype', 'roleplay', 'selfdestruct',
	'shockwave', 'snatch', 'snowscape', 'synchronoise', 'terrainpulse', 'thunderwave', 'torment',
	'triattack', 'waterpulse',
];

export const ApprovedMoveGrants: Record<string, readonly string[]> = {
	gothorita: ['dazzlinggleam', 'lifedew', 'teleport'],
	typhlosion: ['voltswitch'],
	haxorus: ['sacredsword'], bronzong: restoredBronzongMoves, bronzongrejuv: restoredBronzongMoves,
	beedrill: ['quicksilverspear'], empoleon: ['quicksilverspear'], excadrill: ['quicksilverspear'],
	escavalier: ['quicksilverspear'], sirfetchd: ['quicksilverspear'], skarmory: ['quicksilverspear'],
	nidoking: ['quicksilverspear'], golisopod: ['quicksilverspear'],
	solrock: ['solarflare'], arcaninehisui: ['solarflare'], pyroar: ['solarflare'],
	lunatone: ['hoarfrostmoon', 'coldsnap', 'dazzlinggleam'], froslass: ['hoarfrostmoon'], aurorus: ['hoarfrostmoon', 'moonblast', 'dazzlinggleam'], tyrantrum: ['hardpress'],
	chesnaught: ['matblock'], greninja: ['matblock'], delphox: ['matblock'],
	donphan: ['stackingshot'], cradily: ['uproot'], marowak: ['wish'], marowakalola: ['wish'], marowakalolatotem: ['wish'],
	rhydon: ['slackoff'], rhyperior: ['slackoff'], metagross: ['tachyoncutter'],
};
