import { CosmeticBattleCounterparts } from './cosmetic-counterparts';
import { StanceDisguisePassives } from './stance-disguise-aggron';
import { EeveeCloysterPassives } from './eeveelution-cloyster-approved';
import { StarterPassives } from './starter-passives';

/** Explicitly approved ordinary species; no evolution or battle-form inheritance. */
export const ThematicPassiveGroups = {
	cottondown: ['jumpluff'],
	cheekcapacitor: [
		'pikachu',
		'pikachucosplay',
		'pikachurockstar',
		'pikachubelle',
		'pikachupopstar',
		'pikachuphd',
		'pikachulibre',
		'pikachuoriginal',
		'pikachuhoenn',
		'pikachusinnoh',
		'pikachuunova',
		'pikachukalos',
		'pikachualola',
		'pikachupartner',
		'pikachustarter',
		'pikachuworld',
	],
	hypercutter: ['kingler', 'pinsir', 'crawdaunt', 'gliscor'],
	shielddust: ['butterfree', 'vivillon', 'dustox', 'mothim', 'masquerain'],
	overcoat: ['cacnea', 'cacturne', 'maractus'],
	liquidooze: ['swalot', 'tentacruel', 'muk', 'gulpin', 'tentacool', 'grimer'],
	keeneye: ['fearow', 'noctowl', 'watchog', 'furret'],
	sweetveil: ['alcremie', 'slurpuff', 'vespiquen', 'milcery', 'swirlix', 'combee'],
	runaway: [
		'eevee',
		'vaporeon',
		'jolteon',
		'flareon',
		'espeon',
		'umbreon',
		'leafeon',
		'glaceon',
		'sylveon',
	],
	elevate: ['weezing', 'weezinggalar'],
	levitate: [
		'baltoy',
		'claydol',
		'chimecho',
		'misdreavus',
		'mismagius',
		'duskull',
		'dusknoir',
		'cryogonal',
		'flygon',
		'solrock',
		'lunatone',
		'rotom',
		'rotomheat',
		'rotomwash',
		'rotomfrost',
		'rotomfan',
		'rotommow',
		'tynamo',
		'eelektrik',
		'koffing',
		'hydreigon',
	],
} as const;

/** Ordinary cosmetic equivalents, including the two event Vivillon patterns. */
export const PassiveCosmeticForms = {
	vivillon: [
		'archipelago',
		'continental',
		'elegant',
		'garden',
		'highplains',
		'icysnow',
		'jungle',
		'marine',
		'modern',
		'monsoon',
		'ocean',
		'polar',
		'river',
		'sandstorm',
		'savanna',
		'sun',
		'tundra',
		'fancy',
		'pokeball',
	],
	alcremie: [
		'rubycream',
		'matchacream',
		'mintcream',
		'lemoncream',
		'saltedcream',
		'rubyswirl',
		'caramelswirl',
		'rainbowswirl',
	],
} as const;

export const SpeciesPassives: { [id: string]: readonly string[] } = { ...StarterPassives };
export const ThematicPassiveIds = new Set<string>(Object.keys(ThematicPassiveGroups));
for (const [passive, ids] of Object.entries(ThematicPassiveGroups)) {
	for (const id of ids) SpeciesPassives[id] = Object.freeze([passive]);
}
for (const [base, forms] of Object.entries(PassiveCosmeticForms)) {
	for (const form of forms) SpeciesPassives[base + form] = SpeciesPassives[base];
}
/** Exact revised bug passive split; selected gimmick abilities supply Shield Dust. */
export const WingedBugPassiveForms = [
	'beedrill',
	'beedrillmega',
	'butterfree',
	'butterfreemega',
	'butterfreegmax',
] as const;
for (const id of WingedBugPassiveForms)
	SpeciesPassives[id] = Object.freeze(id === 'butterfree' ? ['shielddust'] : ['levitate']);
/** Additional exact recipients; existing Liquid Ooze remains on ordinary Grimer and Muk. */
export const AdditionalPassiveGroups = {
	stickyhold: ['grimeralola', 'mukalola', 'trubbish', 'garbodor'],
	soundproof: ['whismur', 'loudred', 'exploud'],
	suctioncups: ['inkay', 'malamar', 'grapploct'],
	maximumoutput: ['octillery'],
} as const;
for (const [passive, ids] of Object.entries(AdditionalPassiveGroups)) {
	ThematicPassiveIds.add(passive);
	for (const id of ids) SpeciesPassives[id] = Object.freeze([...(SpeciesPassives[id] || []), passive]);
}
/** Approved dance forms; Quaquaval retains only Torrent. */
export const DancerPassiveForms = [
	'ludicolo',
	'oricorio',
	'oricoriopompom',
	'oricoriopau',
	'oricoriosensu',
	'lilligant',
	'lilliganthisui',
	'bellossom',
	'meloetta',
	'meloettapirouette',
] as const;
ThematicPassiveIds.add('owntempo');
for (const id of DancerPassiveForms)
	SpeciesPassives[id] = Object.freeze([...(SpeciesPassives[id] || []), 'owntempo']);
export const RelicArmorPassiveForms = [
	'dracozolt', 'arctozolt', 'dracovish', 'arctovish',
	'laprasaevian',
	'omastar',
	'kabutops',
	'aerodactyl',
	'cradily',
	'armaldo',
	'relicanth',
	'rampardos',
	'bastiodon',
	'carracosta',
	'tyrantrum',
	'aurorus',
	'aerodactylmega',
	'tyrantrummega',
	'aurorusmega',
] as const;
ThematicPassiveIds.add('relicarmor');
for (const id of RelicArmorPassiveForms)
	SpeciesPassives[id] = Object.freeze([...(SpeciesPassives[id] || []), 'relicarmor']);
/** Approved exact Kanto/Johto recipients. Includes the explicitly approved full local Illuminate behavior. */
export const KantoJohtoPassiveGroups = {
	illuminate: ['lanturn'],
	bigpecks: ['pidgeot', 'articuno', 'zapdos', 'moltres', 'skarmory', 'lugia', 'hooh'],
	gluttony: ['raticate', 'snorlax', 'snorlaxgmax'],
	owntempo: ['arbok', 'jynx'],
	memoryfeast: ['hypno'],
	static: ['raichu', 'ampharos', 'ampharosmega'],
	limber: ['persian', 'ditto'],
	damp: ['golduck', 'poliwrath'],
	shielddust: ['venomoth'],
	stickyhold: ['victreebel', 'ariados', 'shuckle'],
	earlybird: ['dodrio', 'xatu'],
	soundproof: ['electrode', 'mrmime'],
	zen: ['politoed'],
	harvest: ['exeggutor'],
	healer: ['kangaskhan', 'kangaskhanmega', 'blissey', 'celebi'],
	moomoomagic: ['miltank'],
	synchronize: ['mew'],
	wingedwraith: ['crobat'],
	innerfocus: ['granbull', 'raikou', 'entei', 'suicune'],
	sturdy: ['sudowoodo'],
	oblivious: ['quagsire'],
	levitate: ['unown'],
	poisonpoint: ['qwilfish'],
	hypercutter: ['scizor', 'heracross'],
	evaporate: ['magcargo'],
	pickup: ['delibird'],
	waterveil: ['mantine'],
} as const;
for (const [passive, ids] of Object.entries(KantoJohtoPassiveGroups)) {
	ThematicPassiveIds.add(passive);
	for (const id of ids) SpeciesPassives[id] = Object.freeze([...(SpeciesPassives[id] || []), passive]);
}
/** Explicit regional whitelist approved after Kanto/Johto; no automatic form inheritance. */
export const RegionalPassiveGroups = {
	sandforce: ['sandslash', 'dugtrio', 'garchompmega'],
	rivalry: ['nidoqueen', 'nidoking'],
	aromaveil: ['clefable', 'wigglytuff', 'wobbuffet', 'illumise', 'florges', 'aromatisse'],
	flamebody: ['rapidash', 'magmortar', 'talonflame'],
	cursedbody: [
		'ninetales',
		'froslass',
		'froslassmega',
		'marowak',
		'marowakalola',
		'cofagrigus',
		'runerigus',
		'mimikyu',
		'mimikyubusted',
		'dragapult',
		'annihilape',
		'houndstone',
	],
	guarddog: ['arcanine', 'arcaninehisui', 'mightyena', 'stoutland'],
	flowerveil: ['vileplume', 'sunflora'],
	dryskin: ['parasect', 'amoonguss', 'heliolisk'],
	hypercutter: ['farfetchd', 'kleavor', 'sandslashalola', 'donphan'],
	hydration: [
		'dewgong',
		'lapras',
		'dragonite',
		'laprasgmax',
		'dragonitemega',
		'azumarill',
		'lumineon',
		'floatzel',
	],
	analytic: ['slowbro', 'starmie', 'magnezone', 'porygonz', 'metagross'],
	solidrock: ['golem'],
	shellarmor: ['cloyster', 'forretress'],
	infiltrator: [
		'gengar',
		'hitmonlee',
		'hitmonchan',
		'hitmontop',
		'shiftry',
		'zangoose',
		'zangoosemega',
		'chandelure',
		'zoroark',
		'ceruledge',
	],
	ironfist: ['ledian', 'machamp', 'machampgmax'],
	naturalcure: ['corsola', 'altaria', 'altariamega', 'reuniclus', 'trevenant'],
	unnerve: [
		'houndoom',
		'houndoommega',
		'tyranitar',
		'tyranitarmega',
		'honchkrow',
		'spiritomb',
		'furfroudandy',
		'zoroarkhisui',
	],
	pickup: ['smeargle', 'pachirisu', 'ambipom', 'raticatealola'],
	wonderguard: ['shedinja'],
	shielddust: [
		'beautifly',
		'whimsicott',
		'gourgeist',
		'gourgeistsmall',
		'gourgeistlarge',
		'gourgeistsuper',
	],
	oblivious: [
		'slaking',
		'wailord',
		'grumpig',
		'whiscash',
		'bibarel',
		'lickilicky',
		'slowbrogalar',
		'spinda',
	],
	receiver: ['passimian'],
	stickyhold: [
		'delcatty',
		'kecleon',
		'gastrodon',
		'gastrodoneast',
		'purugly',
		'skuntank',
		'tangrowth',
		'goodra',
		'klefki',
		'araquanid',
		'pyukumuku',
		'dhelmise',
		'greedent',
		'centiskorch',
		'goodrahisui',
		'spidops',
		'grafaiai',
		'gholdengo',
		'sinistcha',
		'sinistchamasterpiece',
		'komala',
	],
	soundproof: [
		'aggron',
		'camerupt',
		'aggronmega',
		'cameruptmega',
		'swoobat',
		'klinklang',
		'beheeyem',
		'golurk',
		'pyroar',
		'noivern',
		'electrodehisui',
		'revavroom',
		'golemalola',
	],
	frisk: [
		'banette',
		'banettemega',
		'banettemegaz',
		'ursaluna',
		'ursalunabloodmoon',
		'sableye',
		'sableyemega',
		'gumshoos',
	],
	waterveil: ['gorebyss', 'huntail', 'furfroulareine', 'kingdra'],
	keeneye: [
		'staraptor',
		'luxray',
		'drapion',
		'yanmega',
		'braviaryhisui',
		'squawkabilly',
		'squawkabillyblue',
		'squawkabillyyellow',
		'squawkabillywhite',
		'kilowattrel',
		'espathra',
		'bombirdier',
		'flamigo',
		'veluza',
		'farigiraf',
		'braviary',
	],
	overcoat: [
		'volcarona',
		'wormadam',
		'wormadamsandy',
		'wormadamtrash',
		'drifblim',
		'hippowdon',
		'abomasnow',
		'mamoswine',
		'gigalith',
		'crustle',
		'scrafty',
		'cinccino',
		'vanilluxe',
		'sawsbuck',
		'sawsbuckspring',
		'sawsbucksummer',
		'sawsbuckautumn',
		'sawsbuckwinter',
		'ferrothorn',
		'beartic',
		'mandibuzz',
		'furfrou',
		'furfroudiamond',
		'carbink',
		'avalugg',
		'orbeetle',
		'eldegoss',
		'dubwool',
		'coalossal',
		'sandaconda',
		'grimmsnarl',
		'cursola',
		'frosmoth',
		'eiscue',
		'copperajah',
		'avalugghisui',
		'ninetalesalola',
		'dugtrioalola',
		'eiscuenoice',
	],
	limber: [
		'lopunny',
		'lopunnymega',
		'toxicroak',
		'electivire',
		'salazzle',
		'tatsugiri',
		'tatsugiridroopy',
		'tatsugiristretchy',
		'clodsire',
		'persianalola',
		'mienshao',
	],
	owntempo: [
		'simisage',
		'simisear',
		'simipour',
		'musharna',
		'throh',
		'sawk',
		'darmanitan',
		'bouffalant',
		'aegislash',
		'furfrouheart',
		'toxtricity',
		'toxtricitylowkey',
		'obstagoon',
		'mrrime',
		'morpeko',
		'darmanitangalar',
		'aegislashblade',
		'darmanitanzen',
		'darmanitangalarzen',
		'morpekohangry',
	],
	thundergod: ['zebstrika'],
	static: [
		'emolga',
		'furfroustar',
		'manectric',
		'manectricmega',
		'togedemaru',
		'boltund',
		'pawmot',
	],
	sweetveil: [
		'ribombee',
		'audino',
		'alomomola',
		'furfroudebutante',
		'shiinotic',
		'hatterene',
		'oinkologne',
		'oinkolognef',
		'dachsbun',
		'arboliva',
		'hydrapple',
		'raichualola',
	],
	innerfocus: [
		'basculin',
		'basculinbluestriped',
		'accelgor',
		'furfroukabuki',
		'basculegion',
		'basculegionf',
	],
	bigpecks: ['hawlucha', 'unfezant'],
	leafguard: ['gogoat', 'lurantis', 'tsareena', 'comfey', 'flapple', 'appletun', 'exeggutoralola'],
	suctioncups: [
		'barbaracle',
		'palossand',
		'pincurchin',
		'stonjourner',
		'wugtrio',
		'stunfiskgalar',
		'klawf',
	],
	poisonpoint: ['furfroumatron', 'sneasler', 'overqwil', 'scolipede', 'scolipedemega'],
	anticipation: [
		'furfroupharaoh',
		'rapidashgalar',
		'absol',
		'absolmega',
		'absolmegaz',
		'medicham',
		'medichammega',
	],
	steadfast: [
		'sirfetchd',
		'falinks',
		'falinksmega',
		'lucario',
		'gallade',
		'lycanroc',
		'lycanrocmidnight',
		'lycanrocdusk',
	],
	runaway: ['maushold', 'mausholdfour', 'cyclizar', 'dudunsparce', 'dudunsparcethreesegment'],
	telepathy: ['slowkinggalar', 'oranguru'],
	forewarn: ['alakazam', 'alakazammega', 'gothitelle'],
	thickfat: ['walrein', 'hariyama', 'crabominable', 'crabominablemega', 'cetitan'],
	defiant: [
		'tauros',
		'taurospaldeacombat',
		'taurospaldeablaze',
		'taurospaldeaaqua',
		'pangoro',
		'perrserker',
	],
	bruteforce: ['rhydon'],
	clearbody: [
		'steelix',
		'steelixmega',
		'minior',
		'miniororange',
		'minioryellow',
		'miniorgreen',
		'miniorblue',
		'miniorindigo',
		'miniorviolet',
		'miniormeteor',
	],
	plus: ['plusle'],
	minus: ['minun'],
	roughskin: ['sharpedo', 'sharpedomega', 'sharpedomegay', 'druddigon', 'brambleghast'],
	gluttony: ['linoone', 'pelipper', 'heatmor', 'cramorant', 'cramorantgulping', 'cramorantgorging'],
	whitesmoke: ['torkoal'],
	ripen: ['tropius'],
	earlybird: ['swellow', 'chatot'],
	illuminate: ['volbeat'],
	friendguard: ['luvdisc', 'drampa', 'wishiwashi', 'wishiwashischool', 'palafin', 'palafinhero'],
	effectspore: ['breloom', 'toedscruel'],
	compoundeyes: ['ninjask', 'galvantula'],
	strongjaw: ['mawile', 'bruxish', 'barraskewda', 'drednaw', 'mabosstiff'],
	levitate: ['glalie', 'glaliemega'],
	swarm: ['kricketune', 'durant', 'scyther'],
	sunweaver: ['leavanny'],
	serenegrace: ['togekiss'],
	sapsipper: ['carnivine', 'wyrdeer'],
	stakeout: ['thievul'],
	pickpocket: ['liepard'],
	rattled: ['archeops'],
	battlearmor: ['haxorus'],
	poisontouch: ['seismitoad'],
	damp: ['stunfisk'],
	waterabsorb: ['jellicent'],
	cheekpouch: ['diggersby'],
	symbiosis: ['dedenne'],
	liquidooze: ['dragalge', 'dragalgemega'],
	rockhead: ['toucannon'],
	battery: ['vikavolt'],
	merciless: ['toxapex'],
	stamina: ['mudsdale'],
	fluffy: ['bewear'],
	aftermath: ['turtonator'],
	striker: ['lokix'],
	sturdy: ['garganacl'],
	eartheater: ['orthworm'],
} as const;
for (const [passive, ids] of Object.entries(RegionalPassiveGroups)) {
	ThematicPassiveIds.add(passive);
	for (const id of ids) SpeciesPassives[id] = Object.freeze([...(SpeciesPassives[id] || []), passive]);
}
export const LatestPassiveGroups = {
	rattled: ['granbull'],
	defiant: ['gyarados', 'gyaradosmega'],
	aromaveil: ['milotic', 'miloticmega'],
	intimidate: ['mawilemega'],
	infiltrator: ['seviper', 'weavile'],
	clearbody: ['bronzong', 'archaludon'],
	roughskin: ['garchomp', 'garchompmegaz', 'garchompbattlebond'],
	anticipation: ['sigilyph'],
	keeneye: ['krookodile'],
	overcoat: ['escavalier'],
	steadyaim: ['clawitzer', 'clawitzermega'],
	friendguard: ['meowstic'],
	psychicsurge: ['meowsticmmega', 'meowsticfmega'],
	steadfast: ['kommoo'],
	unnerve: ['corviknight'],
	flamebody: ['armarouge'],
	stickyhold: ['tinkaton'],
	flowergift: ['cherrim', 'cherrimsunshine'],
	owntempo: ['bellibolt', 'scovillain', 'dondozo'],
} as const;
for (const [passive, ids] of Object.entries(LatestPassiveGroups)) {
	ThematicPassiveIds.add(passive);
	for (const id of ids) SpeciesPassives[id] = Object.freeze([passive]);
}
export const SettledPassiveGroups = {
	piercingdrill: ['excadrillmega'],
	steadyswimmer: ['seaking'],
	moxie: ['salamence'],
	forewarn: ['gardevoir'],
	solidrock: ['rhyperior'],
	rockypayload: ['conkeldurr'],
	overcoat: ['excadrill'],
	superluck: ['meowsticf'],
	entrenched: ['kingambit', 'baxcalibur'],
	liquidooze: ['glimmora', 'glimmoramega'],
	levitate: ['probopass'],
	poisonpoint: ['roserade', 'roserademega'],
} as const;
for (const [passive, ids] of Object.entries(SettledPassiveGroups)) {
	ThematicPassiveIds.add(passive);
	for (const id of ids) SpeciesPassives[id] = Object.freeze([passive]);
}
/** Explicit Mega migration and reviewed equivalent-form counterparts. */
export const MegaMigrationPassives: { [id: string]: readonly string[] } = {
	kangaskhan: ['friendguard'],
	kangaskhanmega: ['friendguard'],
	steelix: ['sandforce'],
	steelixmega: ['sandforce'],
	cameruptmega: ['sheerforce'],
	sharpedomega: ['speedboost'],
	froslass: ['levitate'],
	froslassmega: ['levitate'],
};
export const EquivalentPassiveForms: { [id: string]: string } = {
	charizardalt: 'charizard',
	charizardmegaxalt: 'charizardmegax',
	sandslashreborn: 'sandslash',
	ninetalesreborn: 'ninetales',
	arcaninealt: 'arcanine',
	alakazamalt: 'alakazam',
	alakazammegaalt: 'alakazammega',
	machampalt: 'machamp',
	machampgmaxalt: 'machampgmax',
	jynxalt: 'jynx',
	laprasazzy: 'lapras',
	eeveestarteralt: 'eeveestarter',
	typhlosionalt: 'typhlosion',
	crobatalt: 'crobat',
	lanturnalt: 'lanturn',
	granbullreborn: 'granbull',
	corsolareborn: 'corsola',
	gardevoirmegaalt: 'gardevoirmega',
	cacturnealt: 'cacturne',
	gastrodonazzy: 'gastrodon',
	gastrodonazzy2: 'gastrodon',
	lumineonalt: 'lumineon',
	galladeazzy: 'gallade',
	gallademegaazzy: 'gallademega',
	serperiorazzy: 'serperior',
	emboarreborn: 'emboar',
	emboarmegareborn: 'emboarmega',
	samurottalt: 'samurott',
	samurotthisuialt: 'samurotthisui',
	scolipedeazzy: 'scolipede',
	scolipedemegaazzy: 'scolipedemega',
	jellicentazzy: 'jellicent',
	florgesreborn: 'florges',
	goodrahisuialt: 'goodrahisui',
	decidueyealt: 'decidueye',
	decidueyehisuialt: 'decidueyehisui',
	incineroaralt: 'incineroar',
	primarinaalt: 'primarina',
	tsareenaalt: 'tsareena',
	grimmsnarlazzy: 'grimmsnarl',
	grimmsnarlgmaxazzy: 'grimmsnarlgmax',
	skeledirgealt: 'skeledirge',
	tentacruelreborn: 'tentacruel',
	gligaralt: 'gligar',
	gliscoralt: 'gliscor',
};
Object.assign(MegaMigrationPassives, {
	slowbromega: ['shellarmor'],
	gengarmega: ['shadowtag'],
	pinsirmega: ['aerilate'],
	pidgeotmega: ['noguard'],
	clefablemega: ['magicbounce'],
	starmiemega: ['purepower'],
	ampharosmega: ['moldbreaker'],
	heracrossmega: ['skilllink'],
	tyranitarmega: ['sandstream'],
	scizormega: ['intimidate'],
	gardevoirmega: ['pixilate'],
	sableyemega: ['magicbounce'],
	mawilemega: ['hugepower'],
	altariamega: ['pixilate'],
	banettemega: ['prankster'],
	absolmega: ['magicbounce'],
	glaliemega: ['refrigerate'],
	metagrossmega: ['toughclaws'],
	salamencemega: ['aerilate'],
	lopunnymega: ['scrappy'],
	lucariomega: ['adaptability'],
	abomasnowmega: ['snowwarning'],
	gallademega: ['sharpness'],
	audinomega: ['friendguard'],
});
MegaMigrationPassives.scovillainmega = ['spicyspray'];
MegaMigrationPassives.eeveestarter = ['scrappy'];
Object.assign(MegaMigrationPassives, {
	arbokmegax: ['regenerator'],
	arbokmegay: ['shedskin'],
	raichumegax: ['electricsurge'],
	raichumegay: ['noguard'],
	parasectmega: ['dryskin'],
	victreebelmega: ['digestivesap'],
	noctowlmega: ['telepathy'],
	ledianmega: ['ironfist'],
	ariadosmega: ['selfsufficient'],
	sunfloramega: ['solarpower'],
	skarmorymega: ['stalwart'],
	gardevoirmegaz: ['armorize'],
	gardevoirvoidmega: ['duskilate'],
	breloommega: ['technician'],
	flygonmega: ['levitate'],
	flygonmegaz: ['levitate'],
	claydolmega: ['levitate'],
	chimechomega: ['levitate'],
	chimechomegay: ['levitate'],
	staraptormega: ['contrary'],
	luxraymega: ['strongjaw'],
	mismagiusmega: ['elevate'],
	bronzongmega: ['mirrorarmor'],
	weavilemega: ['stakeout'],
	dusknoirmega: ['pressure'],
	scraftymega: ['shedskin'],
	reuniclusmega: ['telepathy'],
	eelektross: ['elevate'],
	eelektrossmega: ['elevate'],
	chandeluremega: ['cursedbody'],
	golurkmega: ['noguard'],
	lucariomegaz: ['auraguard'],
	haxorusmega: ['entrenched'],
	pyroarmega: ['firemane'],
	floettemega: ['fairyaura'],
	malamarmega: ['contrary'],
	barbaraclemega: ['moldbreaker'],
	hawluchamega: ['noguard'],
	noivernmega: ['frisk'],
	salazzlemega: ['oblivious'],
	golisopodmega: ['waterveil'],
	drampamega: ['drizzle'],
	arbolivamega: ['grassysurge'],
	belliboltmega: ['levitate'],
	tatsugiricurlymega: ['sushisavvy'],
	tatsugiridroopymega: ['sushisavvy'],
	tatsugiristretchymega: ['sushisavvy'],
	baxcaliburmega: ['thermalexchange'],
});
import { SelectedPassiveSwaps } from './selected-mega-simplification-data';
for (const [id, passive] of Object.entries(SelectedPassiveSwaps)) MegaMigrationPassives[id] = [passive];
for (const [id, passives] of Object.entries(MegaMigrationPassives)) {
	SpeciesPassives[id] = Object.freeze(passives);
	for (const passive of passives) ThematicPassiveIds.add(passive);
}
EquivalentPassiveForms.togekissalde = 'togekiss';
for (const [id, normal] of Object.entries(EquivalentPassiveForms)) {
	if (SpeciesPassives[normal]?.length) SpeciesPassives[id] = SpeciesPassives[normal];
}

import { GmaxPassiveSelections } from './gmax-passive-data';
for (const [id, passive] of Object.entries(GmaxPassiveSelections)) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
// Explicit base-only replacements; distinct Lapras forms retain their prior passives.
SpeciesPassives.lapras = Object.freeze(['liquidvoice']);
SpeciesPassives.yanmega = Object.freeze(['levitate']);
ThematicPassiveIds.add('liquidvoice');
// Exact recipients approved in the ordinary-species shortlist; no family propagation.
for (const [id, passive] of Object.entries({
	drifblim: 'aftermath',
	beheeyem: 'analytic',
	farigiraf: 'gluttony',
	polteageist: 'hospitality',
	polteageistantique: 'hospitality',
	dedenne: 'plus',
})) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
import { SignaturePassiveSelections } from './signature-passive-data';
for (const [id, passive] of Object.entries(SignaturePassiveSelections)) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
// Exact Lycanroc forms; preserve all other forms and pre-evolutions.
for (const [id, passive] of Object.entries({
	lycanroc: 'ultrainstinct',
	lycanrocmidnight: 'ultraego',
	lycanrocdusk: 'toughclaws',
})) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
for (const [id, passive] of Object.entries({
	conkeldurr: 'stamina',
	gyarados: 'tempestfury',
	milotic: 'waterabsorb',
	raichualola: 'static',
	wishiwashisevii: 'misalignedstars',
	wishiwashiseviischooling: 'misalignedstars',
	dragapult: 'misalignedstars',
	gliscor: 'poisonheal',
	gliscoralt: 'poisonheal',
})) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
for (const id of [
	'castform',
	'castformsunny',
	'castformrainy',
	'castformsnowy',
	'castformsandy',
	'castformwindy',
])
	SpeciesPassives[id] = Object.freeze(['forecast']);
ThematicPassiveIds.add('forecast');
SpeciesPassives.zoroark = Object.freeze(['illusion']);
SpeciesPassives.zoroarkhisui = Object.freeze(['illusion']);
ThematicPassiveIds.add('keeneye');
SpeciesPassives.arcaninehisui = Object.freeze(['sturdy']);
SpeciesPassives.dragonite = Object.freeze(['overcoat']);
SpeciesPassives.dragonitemega = Object.freeze(['multiscale']);
SpeciesPassives.duraludon = Object.freeze(['keeneye']);
SpeciesPassives.murkrow = Object.freeze(['infiltrator']);
SpeciesPassives.porygon2 = Object.freeze(['analytic']);
SpeciesPassives.dusclops = Object.freeze(['unnerve']);
SpeciesPassives.gligar = Object.freeze(['poisontouch']);
SpeciesPassives.rabsca = Object.freeze(['broodkeeper']);
ThematicPassiveIds.add('broodkeeper');
SpeciesPassives.corsolagalar = Object.freeze(['infiltrator']);
SpeciesPassives.mightyena = Object.freeze(['rattled']);
ThematicPassiveIds.add('rattled');
SpeciesPassives.mightyenagrim = SpeciesPassives.mightyena;
SpeciesPassives.mightyenamega = Object.freeze(['darkaura']);
ThematicPassiveIds.add('darkaura');
SpeciesPassives.mightyenadeso = Object.freeze(['rattled']);
SpeciesPassives.toxicroakdeso = Object.freeze(['limber']);
SpeciesPassives.cinccino = Object.freeze(['shielddust']);
SpeciesPassives.cinccinodeso = Object.freeze(['shielddust']);
ThematicPassiveIds.add('shielddust');
SpeciesPassives.ursaring = Object.freeze(['quickfeet']);
ThematicPassiveIds.add('quickfeet');
import { FinalPassiveMigrations } from './final-passive-migrations';
import { FamilyReplacementPassives } from './family-replacements';
for (const [id, passives] of Object.entries({
	...FinalPassiveMigrations,
	...FamilyReplacementPassives,
})) {
	SpeciesPassives[id] = Object.freeze(passives);
	for (const passive of passives) ThematicPassiveIds.add(passive);
}
SpeciesPassives.mudsdale = Object.freeze(['stamina']);
SpeciesPassives.rhydon = Object.freeze(['powerdrill']);
ThematicPassiveIds.add('stamina');
ThematicPassiveIds.add('powerdrill');
// Ordinary Honchkrow only; Murkrow and distinct counterparts retain their own passives.
SpeciesPassives.honchkrow = Object.freeze(['stakeout']);
SpeciesPassives.emboarego = Object.freeze([...(SpeciesPassives.emboar || [])]);
SpeciesPassives.emboarmegaego = Object.freeze([...(SpeciesPassives.emboarmega || [])]);
SpeciesPassives.corviknight = Object.freeze(['mirrorarmor']);
ThematicPassiveIds.add('mirrorarmor');
ThematicPassiveIds.add('multiscale');
SpeciesPassives.beartic = Object.freeze(['thickfat']);
SpeciesPassives.overqwil = Object.freeze(['aftermath']);
SpeciesPassives.rapidashgalar = Object.freeze(['pastelveil']);
ThematicPassiveIds.add('pastelveil');
SpeciesPassives.clefable = Object.freeze(['friendguard']);
ThematicPassiveIds.add('magicguard');
SpeciesPassives.hitmonlee = Object.freeze(['bruteforce']);
SpeciesPassives.hitmonchan = Object.freeze(['ironfist']);
ThematicPassiveIds.add('bruteforce');
ThematicPassiveIds.add('ironfist');
for (const id of ['milotic', 'miloticterajuma', 'miloticmega', 'miloticaevian']) {
	SpeciesPassives[id] = Object.freeze(['marvelscale']);
}
ThematicPassiveIds.add('marvelscale');
SpeciesPassives.kecleon = Object.freeze(['stickyhold']);
ThematicPassiveIds.add('protean');
SpeciesPassives.drifblim = Object.freeze(['flareboost']);
ThematicPassiveIds.add('flareboost');
SpeciesPassives.golisopod = Object.freeze(['innerfocus']);
ThematicPassiveIds.add('toughclaws');
SpeciesPassives.mightyenagrim = Object.freeze([...(SpeciesPassives.mightyena || [])]);
SpeciesPassives.mightyenamegagrim = Object.freeze([...(SpeciesPassives.mightyenamega || [])]);
SpeciesPassives.hitmontop = Object.freeze(['scrappy']);
ThematicPassiveIds.add('scrappy');
SpeciesPassives.trapinch = Object.freeze(['arenatrap']);
ThematicPassiveIds.add('arenatrap');
SpeciesPassives.wailord = Object.freeze(['leviathanwake']);
ThematicPassiveIds.add('leviathanwake');
SpeciesPassives.furret = Object.freeze(['sheddecoy']);
SpeciesPassives.probopass = Object.freeze(['noseformation']);
ThematicPassiveIds.add('sheddecoy');
ThematicPassiveIds.add('noseformation');
for (const id of ['sawsbuck', 'sawsbuckspring', 'sawsbucksummer', 'sawsbuckautumn', 'sawsbuckwinter'])
	SpeciesPassives[id] = Object.freeze(['seasonalstride']);
ThematicPassiveIds.add('seasonalstride');
SpeciesPassives.swalot = Object.freeze(['causticooze']);
ThematicPassiveIds.add('causticooze');
SpeciesPassives.vespiquen = Object.freeze(['royalhive']);
ThematicPassiveIds.add('accumulation');
ThematicPassiveIds.add('royalhive');
SpeciesPassives.shiinotic = Object.freeze(['fairyring']);
SpeciesPassives.gothitelle = Object.freeze(['eclipsevision']);
SpeciesPassives.reuniclus = Object.freeze(['adaptivecell']);
SpeciesPassives.arbok = Object.freeze(['constrictingcoils']);
SpeciesPassives.masquerain = Object.freeze(['prismskimmer']);
ThematicPassiveIds.add('constrictingcoils');
ThematicPassiveIds.add('prismskimmer');
ThematicPassiveIds.add('adaptivecell');
ThematicPassiveIds.add('fairyring');
ThematicPassiveIds.add('eclipsevision');
for (const id of ['mrrime', 'mrmimegalar']) SpeciesPassives[id] = Object.freeze(['mimecraft']);
ThematicPassiveIds.add('mimecraft');
SpeciesPassives.zangoose = Object.freeze(['rivalresolve']);
SpeciesPassives.zangoosemega = Object.freeze(['counterclaw']);
for (const id of ['seviper', 'sevipermega']) SpeciesPassives[id] = Object.freeze(['rivalmalice']);
for (const id of ['parasect', 'parasectrejuv', 'parasectparasite'])
	SpeciesPassives[id] = Object.freeze(['mycelialbond']);
SpeciesPassives.tinkaton = Object.freeze(['moldbreaker']);
for (const id of ['rivalresolve', 'counterclaw', 'rivalmalice', 'mycelialbond', 'moldbreaker'])
	ThematicPassiveIds.add(id);
SpeciesPassives.klinklang = Object.freeze(['aimassist']);
ThematicPassiveIds.add('aimassist');
for (const id of ['haxorus', 'haxorusmega']) SpeciesPassives[id] = Object.freeze(['twincrests']);
ThematicPassiveIds.add('twincrests');
SpeciesPassives.gorebyss = Object.freeze(['pixilate']);
SpeciesPassives.huntail = Object.freeze(['duskilate']);
ThematicPassiveIds.add('pixilate');
ThematicPassiveIds.add('duskilate');
for (const id of ['alakazam', 'alakazammega']) SpeciesPassives[id] = Object.freeze(['revealinggaze']);
ThematicPassiveIds.add('forewarn');
for (const id of ['marowak', 'marowakalola']) SpeciesPassives[id] = Object.freeze(['bonewarrior']);
SpeciesPassives.perrserker = Object.freeze(['battlespoils']);
ThematicPassiveIds.add('bonewarrior');
ThematicPassiveIds.add('battlespoils');
for (const id of ['tauros', 'taurospaldeacombat', 'taurospaldeablaze', 'taurospaldeaaqua'])
	SpeciesPassives[id] = Object.freeze(['unbrokencharge']);
ThematicPassiveIds.add('unbrokencharge');
SpeciesPassives.tyranitar = Object.freeze(['sandstream']);
SpeciesPassives.abomasnow = Object.freeze(['snowwarning']);
SpeciesPassives.lucario = Object.freeze(['aurasight']);
ThematicPassiveIds.add('aurasight');
ThematicPassiveIds.add('revealinggaze');
SpeciesPassives.dragonite = Object.freeze(['championscommand']);
SpeciesPassives.metagross = Object.freeze(['meteorcore']);
ThematicPassiveIds.add('championscommand');
ThematicPassiveIds.add('meteorcore');
SpeciesPassives.garchomp = Object.freeze(['roughskin']);
ThematicPassiveIds.add('championspoise');
for (const id of ['cramorant', 'cramorantgulping', 'cramorantgorging'])
	SpeciesPassives[id] = Object.freeze(['gulpmissile']);
ThematicPassiveIds.add('gulpmissile');
SpeciesPassives.goodra = Object.freeze(['thickfat']);
SpeciesPassives.kommoo = Object.freeze(['overcoat']);
SpeciesPassives.wigglytuff = Object.freeze(['friendguard']);
SpeciesPassives.lurantis = Object.freeze(['solarmimicry']);
SpeciesPassives.spiritomb = Object.freeze(['mourningvessel']);
ThematicPassiveIds.add('fluffy');
ThematicPassiveIds.add('solarmimicry');
ThematicPassiveIds.add('mourningvessel');
SpeciesPassives.dewgong = Object.freeze(['polarrest']);
SpeciesPassives.walrein = Object.freeze(['glacierbreaker']);
ThematicPassiveIds.add('polarrest');
ThematicPassiveIds.add('glacierbreaker');
for (const id of ['roserade', 'roserademega'])
	SpeciesPassives[id] = Object.freeze(['beguilingbouquet']);
for (const id of ['scolipede', 'scolipedeazzy']) SpeciesPassives[id] = Object.freeze(['merciless']);
ThematicPassiveIds.add('beguilingbouquet');
ThematicPassiveIds.add('merciless');
SpeciesPassives.rapidashgalar = Object.freeze(['guidinggallop']);
ThematicPassiveIds.add('guidinggallop');
SpeciesPassives.rapidash = Object.freeze(['racingspirit']);
ThematicPassiveIds.add('racingspirit');
SpeciesPassives.parasectmega = Object.freeze(['mycelialbond']);
SpeciesPassives.victreebel = Object.freeze(['digestivesap']);
SpeciesPassives.laprasazzy = Object.freeze([...SpeciesPassives.lapras]);
SpeciesPassives.lanturnalt = Object.freeze([...SpeciesPassives.lanturn]);
SpeciesPassives.poliwrath = Object.freeze(['reservoir']);
ThematicPassiveIds.add('reservoir');
SpeciesPassives.ninetalesalola = Object.freeze(['crystalward']);
ThematicPassiveIds.add('crystalward');
for (const id of ['houndoom', 'houndoommega']) SpeciesPassives[id] = Object.freeze(['agonyflame']);
ThematicPassiveIds.add('agonyflame');
SpeciesPassives.golurk = Object.freeze(['aftermath']);
SpeciesPassives.ferrothorn = Object.freeze(['ironbarbs']);
ThematicPassiveIds.add('ironbarbs');
SpeciesPassives.froslassmega = Object.freeze(['rimeboundspirit']);
ThematicPassiveIds.add('rimeboundspirit');
for (const id of ['floetteeternal', 'floettemega'])
	SpeciesPassives[id] = Object.freeze(['eternalflower']);
SpeciesPassives.cacturne = Object.freeze(['scarecrow']);
ThematicPassiveIds.add('eternalflower');
ThematicPassiveIds.add('scarecrow');
SpeciesPassives.annihilape = Object.freeze(['beyondfear']);
ThematicPassiveIds.add('beyondfear');
SpeciesPassives.talonflame = Object.freeze(['flamebody']);
ThematicPassiveIds.add('galewings');
/** Approved ordinary replacements; Bellibolt-Mega keeps its distinct Levitate passive. */
export const GuardPassiveGroups = {
	venomthread: ['ariados', 'ariadosmega'],
	innerfocus: ['swellow'],
	threadshelter: ['spidops'],
	buriedtrio: ['wugtrio'],
	elasticbelly: ['bellibolt'],
	comfortingpresence: ['delcatty'],
	rattled: ['purugly'],
	feedback: [
		'toxtricity',
		'toxtricitylowkey',
		'toxtricitygmax',
		'toxtricitylowkeygmax',
		'toxtricityaevian',
		'toxtricityaeviangmax',
	],
} as const;
for (const [passive, ids] of Object.entries(GuardPassiveGroups)) {
	ThematicPassiveIds.add(passive);
	for (const id of ids) SpeciesPassives[id] = Object.freeze([passive]);
}
SpeciesPassives.donphan = Object.freeze(['battlearmor']);
for (const id of ['scolipedemega', 'scolipedemegaazzy'])
	SpeciesPassives[id] = Object.freeze(['merciless']);
for (const id of ['sandslash', 'sandslashreborn'])
	SpeciesPassives[id] = Object.freeze(['sandrush']);
SpeciesPassives.sandslashalola = Object.freeze(['slushrush']);
for (const [id, passive] of Object.entries(EeveeCloysterPassives)) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
for (const [id, passive] of Object.entries(StanceDisguisePassives)) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
SpeciesPassives.hydreigon = Object.freeze(['levitate']);
ThematicPassiveIds.add('hydraflight');
SpeciesPassives.hydreigonmega = Object.freeze(['levitate']);
ThematicPassiveIds.add('abyssalrebirth');
for (const id of ['meloetta', 'meloettapirouette', 'meloettaencore'])
	SpeciesPassives[id] = Object.freeze(['serenegrace']);
ThematicPassiveIds.add('serenegrace');
SpeciesPassives.mewtwo = Object.freeze(['absolutepressure']);
SpeciesPassives.mewtwomegax = SpeciesPassives.mewtwomegay = Object.freeze(['psychicpressure']);
ThematicPassiveIds.add('psychicpressure');
ThematicPassiveIds.add('absolutepressure');
for (const [id, passive] of Object.entries({
	zapdos: 'springpressure',
	moltres: 'summerpressure',
	articuno: 'winterpressure',
})) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
for (const id of ['jirachi', 'jirachimega']) SpeciesPassives[id] = Object.freeze(['serenegrace']);
for (const id of ['regirock', 'regice', 'registeel', 'regieleki', 'regidrago'])
	SpeciesPassives[id] = Object.freeze(['selfrepair']);
ThematicPassiveIds.add('selfrepair');
SpeciesPassives.regigigas = Object.freeze(['slowstart', 'ancientassembly']);
ThematicPassiveIds.add('slowstart');
ThematicPassiveIds.add('ancientassembly');
SpeciesPassives.regigigasprimordial = Object.freeze(['primordialconstruct', 'ancientassembly']);
ThematicPassiveIds.add('primordialconstruct');
SpeciesPassives.gyaradosmega = Object.freeze(['tempestfury']);
ThematicPassiveIds.add('tempestfury');
for (const id of ['dudunsparce', 'dudunsparcethreesegment'])
	SpeciesPassives[id] = Object.freeze(
		(SpeciesPassives[id] || []).map(passive => (passive === 'runaway' ? 'powerdrill' : passive)),
	);
ThematicPassiveIds.add('powerdrill');
SpeciesPassives.maractus = Object.freeze(['cactuschorus']);
for (const id of ['corsola', 'corsolareborn']) SpeciesPassives[id] = Object.freeze(['reefguard']);
ThematicPassiveIds.add('reefguard');
SpeciesPassives.linoone = Object.freeze(['trailguard']);
ThematicPassiveIds.add('trailguard');
ThematicPassiveIds.add('cactuschorus');
ThematicPassiveIds.add('naturalrecovery');
SpeciesPassives.electivire = Object.freeze(['static']);
SpeciesPassives.magmortar = Object.freeze(['flamebody']);
ThematicPassiveIds.add('static');
ThematicPassiveIds.add('flamebody');
SpeciesPassives.dusknoir = Object.freeze(['soulescort']);
ThematicPassiveIds.add('soulescort');
SpeciesPassives.garchompmegaz = Object.freeze(['levitate']);
SpeciesPassives.ninetalesalola = Object.freeze(['cursedbody']);
SpeciesPassives.grafaiai = Object.freeze(['prankster']);
SpeciesPassives.jynx = Object.freeze(['icebody']);
SpeciesPassives.heracross = Object.freeze(['swarm']);
for (const id of ['scolipedemega', 'scolipedemegaazzy'])
	SpeciesPassives[id] = Object.freeze(['shellarmor']);
SpeciesPassives.krookodile = Object.freeze(['angerpoint']);
ThematicPassiveIds.add('angerpoint');
SpeciesPassives.grimmsnarl = Object.freeze(['tanglinghair']);
SpeciesPassives.raichualola = Object.freeze(['surgesurfer']);
ThematicPassiveIds.add('surgesurfer');
SpeciesPassives.vanilluxe = Object.freeze(['icebody']);
SpeciesPassives.skarmory = Object.freeze(['thorntempered']);
ThematicPassiveIds.add('thorntempered');
SpeciesPassives.houndoommega = Object.freeze(['solarpower']);
SpeciesPassives.pelipper = Object.freeze(['hydration']);
SpeciesPassives.pidgeot = Object.freeze(['infiltrator']);
for (const id of [
	'tauros',
	'taurospaldeacombat',
	'taurospaldeablaze',
	'taurospaldeaaqua',
	'bouffalant',
]) {
	SpeciesPassives[id] = Object.freeze(['controlledfury']);
}
ThematicPassiveIds.add('controlledfury');
SpeciesPassives.hitmonlee = Object.freeze(['limber']);
SpeciesPassives.mamoswine = Object.freeze(['thickfat']);
ThematicPassiveIds.add('illusion');
ThematicPassiveIds.add('solarpower');
ThematicPassiveIds.add('drizzle');
for (const id of ['palafin', 'palafinhero']) SpeciesPassives[id] = Object.freeze(['zerotohero']);
ThematicPassiveIds.add('zerotohero');
SpeciesPassives.hydrapple = Object.freeze(['supersweetsyrup']);
ThematicPassiveIds.add('supersweetsyrup');
SpeciesPassives.golisopodmega = Object.freeze(['toughclaws']);
for (const id of [
	'minior',
	'miniororange',
	'minioryellow',
	'miniorgreen',
	'miniorblue',
	'miniorindigo',
	'miniorviolet',
	'miniormeteor',
])
	SpeciesPassives[id] = Object.freeze(['shieldsdown']);
ThematicPassiveIds.add('shieldsdown');
ThematicPassiveIds.add('steadfast');
SpeciesPassives.hariyama = Object.freeze(['thickfat']);
ThematicPassiveIds.add('suctioncups');
SpeciesPassives.garchomp = Object.freeze(['serratedscales']);
ThematicPassiveIds.add('serratedscales');
SpeciesPassives.ribombee = Object.freeze(['sweetveil']);
ThematicPassiveIds.add('sweetveil');
SpeciesPassives.vileplume = Object.freeze(['effectspore']);
ThematicPassiveIds.add('effectspore');
// Klefki's status priority is independent of its selected ability.
SpeciesPassives.klefki = Object.freeze(['prankster']);
ThematicPassiveIds.add('prankster');
SpeciesPassives.krookodile = Object.freeze(['controlledfury']);
SpeciesPassives.annihilape = Object.freeze(['controlledfury']);

// Approved Rivalry passives; Mega Haxorus retains its separate Twin Crests passive.
for (const id of [
	'beautifly',
	'dustox',
	'pyroar',
	'unfezant',
	'unfezantrejuv',
	'haxorus',
	'braviary',
	'braviaryhisui',
	'mandibuzz',
	'scrafty',
	'mightyena',
	'mightyenagrim',
	'mightyenadeso',
]) {
	SpeciesPassives[id] = Object.freeze(['rivalry']);
}
ThematicPassiveIds.add('rivalry');

// Venomoth retains Bug STAB after its local typing change, alongside Shield Dust.
SpeciesPassives.venomoth = Object.freeze(['mothborn']);
ThematicPassiveIds.add('mothborn');

// Delcatty gains Moonlit Prowl as its passive; Skitty stays unchanged.
SpeciesPassives.delcatty = Object.freeze(['moonlitprowl']);
SpeciesPassives.swanna = Object.freeze(['hydration']);
ThematicPassiveIds.add('moonlitprowl');

// Individually approved Mamoswine innate package; pre-evolutions stay unchanged.
SpeciesPassives.mamoswine = Object.freeze(['coldexpertise']);
ThematicPassiveIds.add('coldexpertise');

SpeciesPassives.lucario = Object.freeze(['mindseye']);
ThematicPassiveIds.add('mindseye');

import { RejuvPassives } from './rejuv-passives';
for (const [id, passives] of Object.entries(RejuvPassives)) {
	SpeciesPassives[id] = Object.freeze([...passives]);
	for (const passive of passives) ThematicPassiveIds.add(passive);
}

for (const [species, passive] of [
	['hitmonchan', 'punchfiend'],
	['hitmonlee', 'kickfiend'],
	['hitmontop', 'spinfiend'],
]) {
	SpeciesPassives[species] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}

ThematicPassiveIds.add('oraclesrefrain');

SpeciesPassives.chatot = Object.freeze(['opencage']);
ThematicPassiveIds.add('opencage');

SpeciesPassives.gardevoir = Object.freeze(['breakingnews']);
ThematicPassiveIds.add('breakingnews');

SpeciesPassives.alakazamrejuv = Object.freeze(['composed']);
ThematicPassiveIds.add('composed');

for (const id of ['goodra', 'goodrahisui', 'goodrahisuialt'])
	SpeciesPassives[id] = Object.freeze(['gooey']);
ThematicPassiveIds.add('gooey');

for (const id of ['armarouge', 'ceruledge']) SpeciesPassives[id] = Object.freeze(['soulforgedarmor']);
ThematicPassiveIds.add('soulforgedarmor');

SpeciesPassives.absol = Object.freeze(['omensight']);
ThematicPassiveIds.add('omensight');
for (const id of ['absolmega', 'absolmegaz']) SpeciesPassives[id] = Object.freeze(['omensightmega']);
ThematicPassiveIds.add('omensightmega');

SpeciesPassives.garchompmega = Object.freeze(['sharpness']);
ThematicPassiveIds.add('sharpness');

SpeciesPassives.banette = Object.freeze(['tatteredmemory']);
ThematicPassiveIds.add('tatteredmemory');

SpeciesPassives.qwilfish = Object.freeze(['quillguard']);
ThematicPassiveIds.add('quillguard');

SpeciesPassives.dodrio = Object.freeze(['hydrabond']);
ThematicPassiveIds.add('hydrabond');

SpeciesPassives.shelgon = Object.freeze(['shellarmor']);
SpeciesPassives.pupitar = Object.freeze(['eartheater']);
SpeciesPassives.zweilous = Object.freeze(['hydrabond']);
ThematicPassiveIds.add('shellarmor');
ThematicPassiveIds.add('eartheater');

SpeciesPassives.golemalola = Object.freeze(['galvanize']);
ThematicPassiveIds.add('galvanize');

SpeciesPassives.laprasgmax = Object.freeze(['liquidvoice']);
ThematicPassiveIds.add('liquidvoice');

ThematicPassiveIds.add('innerfocus');
SpeciesPassives.sableye = Object.freeze(['prankster']);
ThematicPassiveIds.add('prankster');
SpeciesPassives.magneton = Object.freeze(['hydrabond']);
SpeciesPassives.kingdra = Object.freeze(['swiftswim']);
SpeciesPassives.honchkrow = Object.freeze(['superluck']);
ThematicPassiveIds.add('swiftswim');
ThematicPassiveIds.add('moxie');
SpeciesPassives.drapion = Object.freeze(['battlearmor']);
SpeciesPassives.toxicroak = Object.freeze(['anticipation']);
ThematicPassiveIds.add('poisontouch');
ThematicPassiveIds.add('anticipation');
SpeciesPassives.conkeldurr = Object.freeze(['rockypayload']);
ThematicPassiveIds.add('rockypayload');
for (const id of ['maushold', 'mausholdfour']) SpeciesPassives[id] = Object.freeze(['friendguard']);
SpeciesPassives.dachsbun = Object.freeze(['wellbakedbody']);
ThematicPassiveIds.add('friendguard');
ThematicPassiveIds.add('wellbakedbody');
SpeciesPassives.revavroom = Object.freeze(['overcoat']);
ThematicPassiveIds.add('overcoat');
SpeciesPassives.farigiraf = Object.freeze(['armortail']);
ThematicPassiveIds.add('armortail');
SpeciesPassives.greattusk = Object.freeze(['protosynthesis']);
SpeciesPassives.screamtail = Object.freeze(['protosynthesis']);
SpeciesPassives.brutebonnet = Object.freeze(['protosynthesis']);
SpeciesPassives.fluttermane = Object.freeze(['protosynthesis']);
SpeciesPassives.slitherwing = Object.freeze(['protosynthesis']);
SpeciesPassives.sandyshocks = Object.freeze(['protosynthesis']);
SpeciesPassives.roaringmoon = Object.freeze(['protosynthesis']);
SpeciesPassives.walkingwake = Object.freeze(['protosynthesis']);
SpeciesPassives.gougingfire = Object.freeze(['protosynthesis']);
SpeciesPassives.ragingbolt = Object.freeze(['protosynthesis']);
SpeciesPassives.irontreads = Object.freeze(['quarkdrive']);
SpeciesPassives.ironbundle = Object.freeze(['quarkdrive']);
SpeciesPassives.ironhands = Object.freeze(['quarkdrive']);
SpeciesPassives.ironjugulis = Object.freeze(['quarkdrive']);
SpeciesPassives.ironmoth = Object.freeze(['quarkdrive']);
SpeciesPassives.ironthorns = Object.freeze(['quarkdrive']);
SpeciesPassives.ironvaliant = Object.freeze(['quarkdrive']);
SpeciesPassives.ironleaves = Object.freeze(['quarkdrive']);
SpeciesPassives.ironboulder = Object.freeze(['quarkdrive']);
SpeciesPassives.ironcrown = Object.freeze(['quarkdrive']);
ThematicPassiveIds.add('protosynthesis');
ThematicPassiveIds.add('quarkdrive');
SpeciesPassives.starmie = Object.freeze(['illuminate']);
ThematicPassiveIds.add('illuminate');
import { AevianMinorPassives } from './aevian-minor-passives';
for (const [id, passive] of Object.entries(AevianMinorPassives)) {
	if (!SpeciesPassives[id]?.length) SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
import { NovemberRosterPassives } from './november-roster';
for (const [id, passives] of Object.entries(NovemberRosterPassives)) {
	SpeciesPassives[id] = Object.freeze([...passives]);
	for (const passive of passives) ThematicPassiveIds.add(passive);
}
SpeciesPassives.centiskorch = Object.freeze(['flashfire']);
ThematicPassiveIds.add('flashfire');
for (const id of ['machamp', 'machampalt', 'machampgmax', 'machampgmaxalt']) {
	SpeciesPassives[id] = Object.freeze(['perfectform']);
}
ThematicPassiveIds.add('perfectform');
SpeciesPassives.electabuzz = Object.freeze(['static']);
SpeciesPassives.magmar = Object.freeze(['flamebody']);
for (const id of ['noguard', 'static', 'flamebody']) ThematicPassiveIds.add(id);
SpeciesPassives.sneasel = SpeciesPassives.sneaselhisui = Object.freeze(['sharpness']);
SpeciesPassives.bellossom = Object.freeze(['petalrhythm']);
SpeciesPassives.forretress = Object.freeze(['splintershell']);
for (const id of ['sharpness', 'petalrhythm', 'splintershell']) ThematicPassiveIds.add(id);
for (const id of [
	'ninetales',
	'ninetalesreborn',
	'arcanine',
	'arcaninehisui',
	'houndoom',
	'heatmor',
	'coalossal',
	'coalossalgmax',
]) {
	SpeciesPassives[id] = Object.freeze(['flashfire']);
}
SpeciesPassives.chandelure = Object.freeze(['infiltrator']);
ThematicPassiveIds.add('soulsiphon');
// Synchronize final passives after all base-form revisions.
for (const [skin, base] of Object.entries(CosmeticBattleCounterparts)) {
	SpeciesPassives[skin] = Object.freeze([...(SpeciesPassives[base] || [])]);
}
SpeciesPassives.froslassaevianmega = Object.freeze(['hydration']);
ThematicPassiveIds.add('hydration');
SpeciesPassives.metagross = Object.freeze(['clearbody']);
SpeciesPassives.accelgor = Object.freeze(['frameperfect']);
ThematicPassiveIds.add('clearbody');
ThematicPassiveIds.add('frameperfect');
SpeciesPassives.starmie = Object.freeze(['starlens']);
SpeciesPassives.pinsir = Object.freeze(['hypercutter']);
ThematicPassiveIds.add('starlens');
ThematicPassiveIds.add('hypercutter');
SpeciesPassives.garchomp = Object.freeze(['roughskin']);
ThematicPassiveIds.add('roughskin');
for (const [skin, base] of Object.entries(CosmeticBattleCounterparts)) {
	if (base === 'garchomp') SpeciesPassives[skin] = SpeciesPassives.garchomp;
}
import { revisedPassives } from './nov18-roster';
for (const [id, passive] of Object.entries(revisedPassives)) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
for (const [id, passive] of Object.entries({
	abysseon: 'unnerve', divineon: 'shielddust', gothorita: 'emptylibrary',
	vigoroth: 'vitalspirit', farfetchd: 'leekguard', bayleef: 'aromaveil', wartortle: 'hydration',
	grovyle: 'limber', dewott: 'hypercutter',
	drampa: 'kindredfury', gigalith: 'mineralheart', grapploct: 'abyssalgrip', toucannon: 'siegebeak',
	heatran: 'flashfire', heatranmega: 'watercompaction',
	tatsugiri: 'sushisavvy', tatsugiridroopy: 'sushisavvy', tatsugiristretchy: 'sushisavvy',
})) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
import { reservePassives } from './legendary-reserves';
for (const [id, passive] of Object.entries(reservePassives)) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
import { legendaryPassiveGroups } from './legendary-roster';
for (const [passive, species] of Object.entries(legendaryPassiveGroups)) {
	ThematicPassiveIds.add(passive);
	for (const id of species) SpeciesPassives[id] = Object.freeze([passive]);
}
for (const [id, passive] of Object.entries({
	venusaurmega: 'toxicsink',
	charizardmegax: 'toughclaws', charizardmegaxalt: 'toughclaws', charizardmegay: 'drought',
	blastoisemega: 'megalauncher', meganiummega: 'megasol', meganiummegay: 'megasol',
	typhlosionmega: 'galvanize', feraligatrmega: 'dragonize',
	torterramegax: 'ultraego', torterramegay: 'stamina', infernapemega: 'ultrainstinct',
	empoleonmegax: 'slushrush', empoleonmegay: 'swiftswim', serperiormega: 'contrary',
	emboarmega: 'ultraego', emboarmegareborn: 'ultraego', chesnaughtmega: 'bulletproof',
	delphoxmega: 'levitate', greninjamega: 'protean', cinderacemega: 'noguard',
})) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
for (const [id, passive] of Object.entries({
	doublade: 'dualwield',
	magikarp: 'leapoffaith', gyaradosaevian: 'ashenwake', gyaradosaevianmega: 'afterglow',
	gyarados: 'stormcall', gyaradosmega: 'shipwreck',
	elekid: 'static', electabuzz: 'static', electivire: 'static',
	magby: 'flamebody', magmar: 'flamebody', magmortar: 'flamebody',
	dratini: 'marvelscale', dragonair: 'marvelscale', larvitar: 'rockhead',
	bagon: 'rockhead', beldum: 'clearbody', metang: 'clearbody',
	gible: 'roughskin', gabite: 'roughskin', deino: 'keeneye',
	goomy: 'gooey', sliggoo: 'gooey', sliggoohisui: 'gooey',
	jangmoo: 'bulletproof', hakamoo: 'bulletproof', dreepy: 'infiltrator', drakloak: 'infiltrator',
	frigibax: 'icebody', arctibax: 'icebody',
})) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
for (const [id, passives] of Object.entries(SpeciesPassives)) {
	if (passives.includes('anticipation')) {
		SpeciesPassives[id] = Object.freeze(passives.map(p => p === 'anticipation' ? 'misalignedstars' : p));
	}
}
SpeciesPassives.houndoomvoid = SpeciesPassives.houndoom;
SpeciesPassives.houndoomvoidmega = SpeciesPassives.houndoommega;
for (const id of ['wormadam', 'wormadamsandy', 'wormadamtrash']) {
	SpeciesPassives[id] = Object.freeze(['cloakweave']);
}
ThematicPassiveIds.add('cloakweave');
SpeciesPassives.dedenne = Object.freeze(['emergencybattery']);
ThematicPassiveIds.add('emergencybattery');
SpeciesPassives.weavile = Object.freeze(['pressure']);
SpeciesPassives.scrafty = Object.freeze(['gangleader']);
ThematicPassiveIds.add('gangleader');
for (const [id, passive] of Object.entries({
	darmanitan: 'vitalspirit', darmanitanzen: 'vitalspirit',
	darmanitangalar: 'vitalspirit', darmanitangalarzen: 'vitalspirit',
	scolipede: 'venombrood', scolipedeazzy: 'venombrood',
	hippowdon: 'ruinjaw', espathra: 'frisk', swellow: 'innerfocus',
	barbaracle: 'solidrock', umbreonperfect: 'innerfocus',
	charjabug: 'powercell', slowking: 'measuredcounsel', indeedee: 'friendguard', indeedeef: 'friendguard',
	klawf: 'shellarmor', stonjourner: 'powerspot', komala: 'comatose', pincurchin: 'ironbarbs',
	squawkabilly: 'windrider', squawkabillyblue: 'windrider', squawkabillyyellow: 'windrider', squawkabillywhite: 'windrider',
	watchog: 'frisk', ninjask: 'mountaineer', purugly: 'thickfat', skuntank: 'toxicfallout',
	sneasler: 'stickyhold', sneasleraevian: 'stickyhold',
	greedent: 'gluttony', palossand: 'watercompaction', grumpig: 'thickfat',
	kilowattrel: 'voltabsorb', pachirisu: 'cheekpouch', raticate: 'streetrunner', raticatealola: 'hoardinstinct', kecleon: 'prismskin',
	bombirdier: 'rockypayload', luxray: 'intimidate', flamigo: 'scrappy',
	garbodor: 'byxbysiontouch', garbodorgmax: 'byxbysiontouch',
	crawdaunt: 'crackback', melmetal: 'ironfist', sawk: 'scrappy', throh: 'stamina',
	oricorio: 'idolslegacy', oricoriopompom: 'idolslegacy', oricoriopau: 'idolslegacy', oricoriosensu: 'idolslegacy',
	obstagoon: 'bruteforce', revavroom: 'filter',
	wobbuffet: 'shadowtag', shuckle: 'sturdy',
	carbink: 'sturdy', tapukoko: 'electricsurge', tapulele: 'psychicsurge', tapubulu: 'grassysurge', tapufini: 'mistysurge',
	onix: 'sturdy', chansey: 'naturalcure', blissey: 'friendguard', tangela: 'overcoat',
	quagsire: 'steadybank', clodsire: 'steadybank', piloswine: 'thickfat',
	vigoroth: 'vigorguard', skarmory: 'ironbarbs', donphan: 'tuskarmor',
	nosepass: 'levitate', lairon: 'battlearmor', camerupt: 'solidrock', dusclops: 'frisk',
	buneary: 'fluffy', riolu: 'vitalspirit', mantine: 'multiscale', lickitung: 'owntempo', lickilicky: 'stickyhold',
	dialga: 'timekeeper', dialgaorigin: 'timekeeper', palkia: 'spaceweaver', palkiaorigin: 'spaceweaver',
	giratina: 'distortionlord', giratinaorigin: 'distortionlord', cresselia: 'crescentmoon', darkrai: 'moonlessnight',
	simisage: 'scrappy', simisear: 'scrappy', simipour: 'scrappy', scraftymega: 'gangleader',
	amoonguss: 'sporeshroud', hawlucha: 'innerfocus', falinks: 'battlearmor', falinksmega: 'unitedfront', pawmot: 'thundergod',
})) {
	SpeciesPassives[id] = Object.freeze([passive]);
	ThematicPassiveIds.add(passive);
}
Object.freeze(SpeciesPassives);
