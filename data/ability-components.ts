import { AbilityComponentExclusions } from './passive-ability-cleanup';
/** Genuine mechanical components shared by battle identity and search. */
export const AbilityComponents: { [id: string]: string[] } = {
	glacialplow: ['scrappy'], calvingarmor: ['rockhead', 'crumblingshell'],
	islandchorus: ['telepathy'], crownjewel: ['selfsufficient'], coreauthority: ['suctioncups'],
	rampartwatch: ['stalwart', 'rearguard'],
	islandcurrent: ['swiftswim', 'windrider'],
	gangleader: ['moxie', 'turnabout'],
	seasonalstride: ['overcoat'],
	piercingdrill: [],
	deepbore: ['moldbreaker', 'powerdrill'],
	grandmaster: ['innerfocus'],
	swiftvenom: ['swiftswim', 'merciless'],
	dreaddominion: ['hydrabond', 'intimidate'],
	eternalflower: ['moldbreaker'],
	ange: ['moldbreaker'],
	reservoir: ['waterabsorb', 'gluttony'],
	relicmishap: ['waterabsorb', 'voltabsorb', 'overcoat'],
	relicsurge: ['voltabsorb'], relicchill: ['voltabsorb', 'icebody'],
	relicfang: ['waterabsorb', 'strongjaw'], relicfloe: ['waterabsorb', 'icebody'],
	relicspiral: ['suctioncups'],
	relicedge: ['hypercutter'],
	relicwing: ['windrider'],
	relicroot: ['harvest'],
	relicclaw: ['toughclaws'],
	relicapex: ['toughclaws', 'relicwing'],
	relicscale: ['waterveil'],
	relicimpact: ['sturdy'],
	relicwall: ['filter'],
	relicshell: ['rockhead'],
	relicfury: [],
	reliccrown: ['sandstream', 'rockhead'],
	relicveil: ['snowwarning'],
	savageresolve: ['guts'],
	lancepoint: ['keeneye'],
	anchoredbattery: ['megalauncher', 'suctioncups'],
	shadowbond: ['battlebond', 'selfsufficient', 'proficient', 'infiltrator'],
	apexbond: ['battlebond', 'selfsufficient', 'supremeoverlord', 'roughskin'],
	sacredbond: ['battlebond', 'selfsufficient', 'magmaarmor', 'intimidate', 'flashfire'],
	battlebond: ['selfsufficient'],
	highnoon: ['dualwield', 'megalauncher', 'proficient'],
	strikersmomentum: ['proficient'],
	forestsurge: ['proficient'],
	exalt: ['defiant', 'sharpness', 'moldbreaker'],
	grandstrategy: ['moldbreaker'],
	// Brute Force delegates power/recoil callbacks; it does not grant full Reckless/Rock Head field identities.
	burningrage: ['bruteforce', 'ironfist'],
	terragift: ['hospitality', 'unaware'],
	blazingtempo: ['earlybird', 'flyingstab'],
	verdantdrake: ['proficient', 'dualwield', 'regenerator', 'lightningrod', 'limber'],
	mightyjaw: ['strongjaw', 'intimidate'],
	blazingmane: ['flashfire'],
	coronafurnace: ['flamebody'],
	furnacehide: ['flamebody'],
	steamforge: ['magmaarmor'],

	gigavolt: ['moldbreaker', 'lightningrod', 'static'],
	verdantedge: ['chlorophyll', 'grasspelt', 'sharpness'],
	permafrost: ['icebody', 'icescales', 'refrigerate'],
	glacialheart: ['icebody'],
	tidalwave: ['waterabsorb', 'hydration', 'raindish'],
	livewire: ['transistor', 'voltabsorb', 'quickfeet', 'ironbarbs'],
	kindledfury: ['fluffy', 'guts', 'flashfire'],
	verdanthospitality: ['proficient'],
	verdantsanctuary: ['grassysurge', 'hospitality', 'friendguard', 'thickfat'],
	fortressshell: ['proficient'],
	waterbarrage: ['proficient'],
	unboundblaze: ['proficient'],
	pollenbloom: ['proficient', 'thickfat'],
	ironclad: ['armorize'],
	apexpredator: ['relicarmor', 'dragonize', 'windrider'],
	tyrantdomain: ['reliccrown', 'supremeoverlord', 'strongjaw'],
	tyrantstream: ['sandstream'],
	auroradomain: ['relicveil', 'refrigerate'],
	royalscales: ['prismscale', 'dragonize'],
	aeviandream: ['baddreams', 'shedskin', 'toughclaws'],
	sunweaver: ['swarm', 'chlorophyll'],
	wingedwraith: ['innerfocus', 'infiltrator'],
	toxicsink: ['effectspore', 'invigorate'],
	ragingbeast: ['guts', 'moldbreaker'],
	lunardread: ['dishearten', 'insomnia', 'pressure'],
	stillwaters: ['cloudnine', 'magicguard', 'unaware'],
	scavenger: ['overcoat', 'bigpecks', 'regenerator'],
	toxicspines: ['toxicdebris', 'corrosion', 'merciless'],
	truedevotion: ['falsedevotion', 'naturalrecovery', 'prankster', 'technician'],
	falsedevotion: ['serenegrace', 'naturalrecovery', 'prankster'],
	witheringshell: ['crumblingshell', 'naturalrecovery', 'sturdy'],
	argentdevotion: ['spiritknight'],
	spiritknight: ['innerfocus'],
	fluffyevo: ['overcoat'],
	bonewarrior: ['battlearmor', 'cursedbody'],
	seafiend: ['toxicdebris', 'waterbubble', 'waterveil'],
	hisuianoath: ['swornduty', 'toughclaws', 'corrosion'],
	abysslure: ['voltabsorb', 'waterabsorb', 'illuminate'],
	celestialheart: ['soulheart', 'friendguard', 'serenegrace'],
	phalanxform: ['friendguard'],
	unitedfront: ['innerfocus'],
	worldaxis: ['relicbeam'],
	astralcore: ['starlens'],
	doomwarning: ['magicbounce', 'disastercall'],
	ancientbloom: ['effectspore', 'selfsufficient', 'proficient'],
	furnaceengine: ['steamengine', 'flamebody', 'solidrock'],
	apexflytrap: ['levitate'],
	forgegrit: ['guts'],
	masonsfist: ['ironfist'],
	marshconduit: ['waterabsorb'],
	swarmdrive: ['swarm'],
	mirechorus: ['liquidvoice', 'poisontouch'],
	boretunnel: ['eartheater'],
	duneterror: ['sandstream', 'shedskin', 'sandspit'],
	waterbubble: [],
	hisuianvanguard: ['rapidresponse', 'innerfocus'],
	unovavanguard: ['innerfocus'],
	hisuianresolve: ['bruteforce', 'reckless', 'rockhead', 'magmaarmor'],
	nobleconduit: ['battery', 'aftermath'],
	nobledance: ['dancer', 'hospitality', 'owntempo'],
	noblearmor: ['prismarmor', 'icebody'],
	noblerider: ['swiftswim', 'moldbreaker'],
	gooey: [],
	irondominion: ['pressure', 'mirrorarmor'],
	bewitchingmajesty: ['magicbounce', 'queenlymajesty'],
	soulstrike: [],
	mountainhunger: ['sapsipper', 'thickfat'],
	astralwatcher: ['prankster', 'defragment', 'frisk'],
	alchemistsurge: ['prankster', 'friendguard'],
	alchemistsight: ['competitive', 'superluck'],
	lunarorbit: ['magicbounce', 'serenegrace', 'triage', 'magicguard'],
	territorial: ['unnerve', 'stamina', 'guarddog'],
	treasuretitan: ['eartheater', 'heavymetal'],
	royalsun: ['supremeoverlord', 'unnerve'],
	ragingfists: ['hydrabond', 'scrappy'],
	aquashell: ['heatproof', 'frisk'],
	armoredshell: ['heatproof'],
	tripwirekick: ['hydrabond'],
	warship: ['swiftswim', 'strongjaw', 'reefbreaker'],
	sweetdecay: ['hustle', 'gluttony', 'sweetveil', 'corrosion'],
	bakedbliss: ['wellbakedbody', 'sweetveil', 'gluttony'],
	hydraheart: ['hydrabond', 'stamina'],
	truehydra: ['hydrabond', 'regenerator', 'shedskin', 'selfsufficient'],
	moonveil: ['pastelveil', 'mistysurge'],
	aevianspark: ['technician', 'static', 'earlybird'],
	aeviangrief: ['magicguard', 'cursedbody', 'wonderskin', 'levitate'],
	aeviandiscipline: ['ironfist', 'owntempo'],
	composed: ['innerfocus', 'magicguard'],
	aevianrocket: ['bruteforce', 'reckless', 'rockhead', 'regenerator', 'moldbreaker', 'swiftswim'],
	railguncircuit: ['lightningrod'],
	shatterguard: ['sturdy', 'crumblingshell'],
	swiftdrill: ['swiftswim', 'powerdrill', 'raindish'],
	bullrush: ['violentrush', 'intimidate'],
	safeharbor: ['icebody', 'waterabsorb', 'hydration'],
	ironvise: ['toughclaws', 'decoypincers'],
	razorcurrent: ['strongjaw', 'roughskin'],
	longreach: [],
	paradoxengine: [],
	greatmarsh: ['dryskin', 'toxicchain'],
	lifeguard: ['friendguard', 'swornduty', 'propellertail'],
	zen: ['waterabsorb', 'soundproof'],
	stormsong: ['damp', 'liquidvoice'],
	clinch: ['innerfocus'],
	astralward: ['magicbounce', 'telepathy', 'anticipation'],
	moonlightvigil: ['innerfocus', 'pressure', 'illuminate'],
	adaptivecore: ['download', 'defragment'],
	sweetresonance: ['supersweetsyrup', 'hydrabond'],
	sweetsanctuary: ['friendguard', 'sweetveil', 'aromaveil', 'pastelveil'],
	auroraresonance: ['liquidvoice', 'waterabsorb', 'icebody', 'raindish'],
	absolutezero: ['snowwarning', 'moldbreaker', 'filter'],
	protectiveward: ['liquidvoice', 'shellarmor', 'waterabsorb'],
	crystalresonance: ['amethystglow', 'magicbounce'],
	windchime: ['armorize', 'levitate'],
	bogbody: ['thickfat', 'levitate', 'dryskin'],
	solarhydra: [
		'hydrabond',
		'grassysurge',
		'solarpower',
		'selfrepair',
		'selfsufficient',
		'naturalcure',
	],
	astralengine: ['elevate', 'powerspot', 'analytic'],
	hauntedchime: ['cursedbody', 'restorativechime'],
	auramaster: ['dualwield', 'innerfocus', 'technician'],
	bloomingsun: ['megasol', 'invigorate', 'naturalcure', 'proficient'],
	echosense: ['echofiend'],
	froststalker: ['stakeout', 'sharpness', 'refrigerate'],
	sacredpower: ['duskilate', 'magicguard'],
	nighthunt: ['strongjaw', 'infiltrator', 'intimidate', 'frisk', 'illuminate'],
	corrosivetouch: ['technician', 'poisontouch', 'corrosion'],
	stormbell: ['mirrorarmor', 'drizzle', 'elevate'],
	apexarmor: ['bulletproof', 'roughskin', 'stalwart'],
	burningcrown: ['filter', 'selfsufficient', 'whitesmoke', 'moldbreaker', 'proficient'],
	heartofthefurnace: ['flamebody'],
	burningspirit: ['selfsufficient', 'opportunist', 'magmaarmor', 'proficient'],
	crueltag: ['shadowtag', 'infiltrator', 'baddreams'],
	emperorsresolve: ['competitive', 'slushrush', 'swiftswim', 'proficient'],
	enviousshadow: ['voidveil', 'misalignedstars', 'telepathy'],
	fallenstar: ['moldbreaker', 'dualwield', 'proficient'],
	parasitism: ['dryskin'],
	completeparasitism: ['parasitism', 'dryskin', 'filter', 'selfrepair'],
	silkendecoy: ['insomnia', 'selfsufficient', 'swarm'],
	wickedsnare: ['stakeout', 'tanglinghair', 'prankster'],
	mythicscale: ['marvelscale', 'levitate', 'compoundeyes', 'shielddust'],
	aurainstinct: ['adaptability', 'dualwield', 'secondwind'],
	wrathshield: ['bulletproof', 'dauntlessshield', 'selfrepair', 'proficient'],
	shadowcurrent: ['anticipation', 'infiltrator'],
	astralwitchcraft: ['levitate', 'magicguard', 'serenegrace'],
	ragingcurrent: ['swiftswim', 'dryskin', 'stamina', 'proficient'],
	calderacore: ['solidrock', 'magmaarmor'],
	doublestrike: ['ironfist', 'technician', 'skilllink'],
	stickyfingers: ['pickpocket'],
	siegelauncher: ['stalwart', 'proficient'],
	soulcremation: ['soulsiphon', 'flamebody'],
	malicewell: ['flamebody'],

	deserttyrant: ['sandstream'],
	desertspirit: ['sandstream', 'overcoat'],
	positivecircuit: ['battery'], negativecircuit: ['battery'], signallight: ['swarm'], guidingbeacon: ['oblivious'],
	tremor: ['resonanceforce', 'shielddust'],
	desertshell: ['skilllink', 'sandstream'],
	riptideclaws: ['swiftswim', 'toughclaws', 'shellarmor', 'moldbreaker'],
	fossilfrenzy: ['klutz'],
	phantomfist: ['unseenfist', 'selfrepair', 'shadowshield', 'aftermath'],
	alloycore: ['magicguard', 'stalwart'],
	hellfireeclipse: ['agonyflame'],
	sacrededge: ['sharpness', 'divinefavor'],
	divinefavor: ['innerfocus'],
	omenedge: ['disastercall'],
	dreadmaw: ['hugepower', 'frisk', 'invigorate'],
	cursedkeepsake: ['frisk'],
	cursedmarionette: ['prankster', 'frisk'],
	cursedarmament: ['filter', 'frisk'],
	phantombarrage: ['clearbody', 'levitate', 'hydrabond'],
	sandsovereign: ['sandstream', 'dauntlessshield', 'solidrock'],
	frostsovereign: ['snowwarning', 'icebody', 'filter'],
	freezerburn: ['slushrush', 'refrigerate', 'strongjaw', 'levitate'],
	stormfright: ['intimidate', 'stormpower', 'lightningrod'],
	enlightenment: ['purepower'],
	relentlesslink: ['skilllink', 'moldbreaker', 'powerdrill'],
	relentlesshunt: ['levitate'],
	mirrorgreed: ['magicbounce', 'analytic', 'opportunist'],
	moonlitwings: ['serenegrace'],
	uncheckedassault: ['scrappy', 'striker', 'loyalattendant', 'limber'],
	voidvoice: ['queenlymajesty', 'voidveil', 'telepathy'],
	perfectforesight: ['trace', 'insomnia'],
	dreamsickness: ['telepathy'],
	voidveil: ['levitate', 'magicguard', 'insomnia'],
	knuckletide: ['ironfist'],
	crosscurrent: ['swiftswim'],
	pearlcurrent: ['waterabsorb'],
	slipstream: ['levitate', 'keeneye'],
	smolderingshroud: ['whitesmoke'],
	springfur: ['furcoat'],
	voidhex: ['prankster', 'cursedbody'],
	breakwater: ['propellertail'],
	divinemockery: ['hydrabond', 'moldbreaker'],
	voidtyrant: ['hydrabond', 'berserk', 'selfsufficient'],
	hisuianpath: ['sapsipper', 'innerfocus', 'fluffy'],
	toxicevolution: ['moldbreaker', 'corrosion', 'dualwield', 'shielddust', 'levitate'],
	heavenlychorus: ['pixilate', 'cloudnine', 'fluffy'],
	voidomen: ['friendguard', 'serenegrace', 'moldbreaker'],
	heatcoil: ['speedboost', 'flamebody'],
	coldlogic: ['toughclaws', 'forewarn'],
	ironwill: ['prismarmor', 'secondwind', 'whiplash'],
	joyride: ['aerilate', 'violentrush', 'vitalspirit'],
	hardyskin: ['dryskin', 'vitalspirit', 'moxie'],
	noseformation: ['elevate'],
	perfectego: ['ultraego'],
	prismscale: ['friendguard', 'swiftswim', 'mutableflesh'],
	queensguard: ['contrary', 'shedskin', 'intimidate', 'infiltrator', 'proficient'],
	rainsovereign: ['drizzle'],
	riotamp: ['galvanize', 'resonanceforce', 'voltabsorb'],
	mourningsnow: ['snowwarning'],
	venombastion: ['stamina', 'selfsufficient', 'merciless'],
	draconicforce: ['dragonize', 'strongjaw', 'moldbreaker', 'proficient'],
	tidaljaw: ['strongjaw', 'swiftswim', 'proficient'],
	heavyartillery: ['shellarmor'],
	perfectstriker: ['striker', 'noguard', 'libero', 'proficient'],
	vanguard: ['intimidate'],
	royalarmament: ['powerdrill'],
	seablessing: ['waterveil', 'raindish'],
	slowclamp: ['shellarmor', 'owntempo', 'analytic'],
	solartrap: ['accumulation', 'digestivesap', 'liquidooze'],
	spiralevolution: [
		'moldbreaker',
		'adaptability',
		'levitate',
		'dualwield',
		'infiltrator',
		'shielddust',
	],
	stormsovereign: ['galewings', 'keeneye'],
	sunsovereign: ['moldbreaker', 'drought', 'unboundblaze', 'selfsufficient', 'proficient'],
	terraresolve: ['stamina', 'suctioncups', 'solidrock', 'proficient'],
	primalego: ['unaware', 'proficient', 'ultraego', 'moldbreaker'],
	toxicbloom: ['pollenbloom', 'selfsufficient'],
	toxicrenewal: ['adaptability'],
	vendetta: ['angerpoint', 'secondwind', 'selfsufficient'],
	auroracurrent: ['snowwarning'],
	dunetyrant: ['sandstream', 'strongjaw'],
	ironmountain: ['filter', 'stamina', 'heavymetal'],
	woolyconductor: ['fluffy', 'starlens'],
	plasmaeruption: ['galvanize'],
	helios: ['drought', 'moldbreaker', 'berserk', 'swiftswim'],
	rimeknuckle: ['ironfist', 'icebody'],
	ragingstorm: ['moldbreaker'],
	hegemonswill: ['ragingstorm', 'unnerve', 'supremeoverlord'],
	abysssniper: ['sniper', 'stalwart'],
	atrocity: ['moldbreaker', 'unboundblaze', 'selfsufficient', 'proficient'],
	streettyrant: ['intimidate', 'shedskin', 'moldbreaker'],
	vitalsigns: ['invigorate'],
	divineintervention: ['vitalsigns', 'falsesalvation', 'regenerator'],
	falsesalvation: ['telepathy'],
	hotstreak: ['superluck'],
	voidcraft: ['temporalshift', 'shadowshield'],
	requiem: ['cursedbody', 'filter'],
	reapersgrip: ['misalignedstars', 'cursedcollection'],
	pendulumswing: ['insomnia', 'filter'],
	nightmarepulse: ['pendulumswing', 'cursedbody', 'baddreams'],
	pulsetriad: ['hydrabond', 'levitate', 'clearbody'],
	pulsewaste: ['protean', 'poisontouch', 'regenerator'],
	rifteater: ['accumulation', 'sandstream'],
	mountainrift: ['shellarmor', 'selfsufficient'],
	desertrift: ['sandforce', 'sandstream', 'heavymetal'],
	glacialmass: ['heavymetal', 'thickfat'],
	unleashedego: ['ultraego', 'levitate'],
	moonlithide: ['shadowshield', 'magicguard'],
	supersweetsyrup: [],
	naturalrecovery: ['naturalcure', 'regenerator'],
	mossarmor: ['stamina', 'naturalrecovery'],
	stormcalling: ['drizzle', 'liquidvoice', 'tintedlens'],
	aevianfrost: ['icebody', 'guts'],
	aeviantoxin: ['strongjaw', 'layeredcoat', 'furcoat', 'overcoat', 'crimsonscorpion'],
	venominstinct: ['poisontouch', 'merciless'],
	aevianglacier: ['snowwarning', 'icebody', 'refrigerate'],
	aevianbolt: ['stormpower', 'static', 'voltabsorb'],
	riftdancer: ['chlorophyll', 'dancer', 'overgrow'],
	curseddoll: ['toughclaws', 'shadowshield', 'frisk'],
	apexvenom: ['strongjaw', 'shedskin'],
	sirius: ['apexvenom', 'whiplash'],
	neurotoxin: ['hydrabond', 'shedskin', 'regenerator'],
	patternshift: ['protean', 'shedskin'],
	venomarmor: ['poisonheal', 'dualwield'],
	toxicarmor: ['toxicboost', 'battlearmor'],
	corrosiveburn: ['corrosion', 'oblivious', 'venomignition', 'mutableflesh'],
	solarrush: ['sandrush', 'chlorophyll'],
	ultrainstinct: ['innerfocus'],
	unovawing: ['superluck', 'competitive'],
	aevianwing: ['rockhead', 'defiant'],
	resuscitation: ['selfrepair', 'magicguard'],
	shieldsdown: ['crumblingshell'],
	schooling: ['hydrabond', 'selfrepair', 'moldbreaker'],
	seviischooling: ['schooling', 'hydrabond', 'selfrepair', 'moldbreaker'],
};
Object.assign(AbilityComponents, {
	updraft: ['competitive'],
	corneredfang: ['guts'],
	nighthoard: ['thickfat'],
	stonecircle: ['rockypayload'],
	dunerunner: ['sandrush'],
	frostrunner: ['slushrush'],
	bedrockclaw: ['toughclaws'],
	rimeclaw: ['toughclaws'],
	broodguard: ['thickfat', 'friendguard'],
	suncharm: ['drought'],
	causticscales: [],
	prismwings: ['tintedlens'],
	oneiricdust: ['psychicsurge'],
	pincercrush: ['toughclaws'],
	decoypincers: [],
	toxiccocoon: ['shielddust'],
	galebloom: [],
	gemeye: ['keeneye', 'magicguard'],
	lastlaugh: ['stall'],
	openingoverture: [],
	resonantblade: [],
	finalnote: [],
	livingtangle: ['tanglinghair', 'stamina'],
	rootrenewal: ['regenerator'],
	fortunatewing: ['superluck'],
	snowpack: ['thickfat', 'icebody', 'toughclaws'],
	icemirror: [],
	wailingsnow: [],
	stonewall: ['sturdy'],
	saltbastion: ['sturdy'],
	anchorbridge: ['sturdy'],
	layeredshell: ['shellarmor'],
	breakaway: [],
	fossilram: ['rockhead'],
	rootediron: ['stamina'],
	encorearia: ['liquidvoice', 'soundproof'],
	peppersting: ['insomnia'],
	sushitrick: ['hospitality'],
	secondbrew: [],
	railsight: ['stalwart'],
});

export function abilityIncludesComponent(
	ability: string,
	component: string,
	seen = new Set<string>(),
): boolean {
	const normalized = ability.toLowerCase().replace(/[^a-z0-9]/g, '');
	const rawId =
		Object.entries(NovemberAbilityNames).find(
			([, name]) => name.toLowerCase().replace(/[^a-z0-9]/g, '') === normalized,
		)?.[0] || normalized;
	const id =
		(
			{
				duskego: 'duskdrive',
				bedrockclaw: 'duneclaws',
				rimeclaw: 'glacierclaws',
				dunerunner: 'sandrush',
				frostrunner: 'slushrush',
				mineralgrip: 'barbharvest',
				royalonslaught: 'patriarchswrath',
				royalaegis: 'matriarchsvigil',
				masterptissier: 'masterpatissier',
			} as { [id: string]: string }
		)[rawId] || rawId;
	const queryID = component.toLowerCase().replace(/[^a-z0-9]/g, '');
	const query = queryID === 'duskego' ? 'duskdrive' : queryID;
	if (id === query) return true;
	if (AbilityComponentExclusions[id]?.includes(query)) return false;
	if (seen.has(id)) return false;
	seen.add(id);
	return (AbilityComponents[id] || []).some(part => abilityIncludesComponent(part, query, seen));
}

Object.assign(AbilityComponents, {
	sovereignarsenal: [],
	pollenengine: ['chlorophyll'],
	titanpincer: ['hypercutter'],
	shellcracker: ['moldbreaker'],
	tidaldominion: ['swiftswim'],
	tempestfury: ['angerpoint'],
	ironlash: ['whiplash'],
	trailbreaker: [],
	armoredadvance: [],
	gritgrappler: ['guts'],
	dreadjaw: ['moxie'],
	floehunter: ['slushrush'],
	lanceguard: ['shellarmor'],
	headlongresolve: [],
	herdshelter: ['soundproof'],
	scorchsweep: [],
	opensky: [],
	tidalvoice: ['liquidvoice', 'soundproof'],
	rechargerelay: ['battery'],
	hovercannon: ['levitate'],
	keenhunt: [],
	bloodchallenge: [],
	twilightinstinct: [],
	twincannons: [],
	twinblades: [],
	heatreservoir: [],
	mourningcoat: ['fluffy'],
	gravewind: ['sandrush'],
	dozinggiant: ['oblivious'],
	quillreservoir: ['waterabsorb'],
	raisedquills: [],
});

Object.assign(AbilityComponents, {
	mountainbreaker: [],
	dreadpresence: [],
	palmmastery: ['thickfat'],
	dynamoheart: ['vitalspirit', 'voltabsorb'],
	furnaceheart: ['vitalspirit'],
	galvanicspirit: ['vitalspirit'],
	blastchamber: ['vitalspirit'],
	venomspurs: [],
	lastbrood: ['swarm'],
	venombastion: ['stamina'],
	shadowfeint: [],
	silksights: ['compoundeyes', 'keeneye'],
	livenet: ['unnerve'],
	barbharvest: ['ironbarbs'],
	currentcoil: ['swiftswim'],
	stormcircuit: ['electricsurge', 'swiftswim', 'vitalcircuit'],
	soulpyre: ['infiltrator'],
	blackviper: ['whiplash'],
	silkshuriken: [],
	hiddenscroll: [],
	toxicserenity: ['poisonheal'],
	skywarden: [],
	lockjaw: ['strongjaw'],
	rivershell: ['shellarmor'],
	territorial: ['unnerve', 'stamina', 'guarddog'],
	funeralchoir: [],
	festivalstep: [],
	saltcrust: ['clearbody'],
	beyondfear: ['innerfocus'],
	stillwater: ['waterabsorb'],
	mudmeditation: [],
});

Object.assign(AbilityComponents, {
	sirius: ['apexvenom', 'blackviper', 'whiplash'],
	coldopen: [],
	quarrycannon: ['megalauncher'],
	tundramarch: ['oblivious'],
	undertow: ['waterabsorb'],
	deadwater: [],
	vitalcircuit: [],
	ringmaster: ['toughclaws'],
	unyielding: ['innerfocus'],
	primalrhythm: [],
	setpiece: [],
	calculatedshot: ['frisk'],
	lunardread: ['dishearten', 'insomnia', 'pressure'],
	falsebouquet: [],
	voidtyrant: ['hydrabond', 'berserk'],
	meridianseal: [],
	rimeplate: [],
	darkdominion: ['darkaura'],
});

AbilityComponents.soothingpresence = ['friendguard', 'aromaveil'];

// Approved October signature revisions; no shared component is globally changed.
Object.assign(AbilityComponents, {
	steelplumage: [],
	venomcanticle: [],
	solarbud: [],
	dissonantecho: [],
	templechime: ['elevate', 'levitate'],
	solarhydra: ['hydrabond', 'grassysurge', 'solarpower', 'solarbud'],
	stormcalling: ['drizzle', 'liquidvoice', 'dissonantecho'],
	mossarmor: ['stamina', 'naturalcure'],
});

Object.assign(AbilityComponents, { searescuer: [], dreepyvanguard: ['stalwart', 'longreach'], groundingtail: [] });

// Venom Veil forwards selected Corrosion hooks; this identity enables poison-status immunity bypass.
AbilityComponents.venomveil = ['liquidooze', 'corrosion', 'waterveil'];

AbilityComponents.frightfulwings = ['intimidate', 'stormdrain'];

AbilityComponents.pulseeruption = ['sturdy'];

Object.assign(AbilityComponents, {
	scrapbreaker: ['moldbreaker'],
	toxicsignature: ['unnerve'],
	wickedweave: ['prankster'],
	vaultkeeper: ['prankster', 'stickyhold'],
	masterkey: [],
	groundingtail: [],
	flintfracture: [],
	frozenfeast: ['strongjaw'],
	cinderscales: ['flamebody', 'swarm', 'shielddust'],
	sporeshroud: ['effectspore'],
	primevalhunt: ['skilllink', 'owntempo'],
	rimebreaker: ['refrigerate'],
	twilightinstinct: [],
	duskdrive: ['battlefervor', 'precision', 'opportunist'],
	pressurekiln: [],
	shattercrust: ['crumblingshell'],
	restorativechime: [],
	dissonantchime: [],
	gravehunger: ['baddreams'],
});

AbilityComponents.primevalhunger = ['accumulation'];

AbilityComponents.razorreach = ['sharpness', 'longreach', 'keeneye'];
AbilityComponents.witheringtouch = ['poisontouch', 'corrosion'];

AbilityComponents.anchorbridge = ['sturdy', 'solidrock'];
AbilityComponents.railsight = ['innerfocus'];

AbilityComponents.kickfiend = ['striker', 'violentrush', 'limber'];

AbilityComponents.fluffycraft = ['fluffy', 'technician', 'naturalcure'];

AbilityComponents.dawnherald = ['drought'];

AbilityComponents.transfixinggaze = [];

AbilityComponents.freshplumage = ['naturalcure', 'windrider'];

AbilityComponents.pulsefiltration = ['waterabsorb', 'liquidooze'];

AbilityComponents.voltsiphon = ['voltabsorb'];
AbilityComponents.soulsiphon = ['flashfire'];

AbilityComponents.conquerorswill = ['unnerve'];

AbilityComponents.triplethreat = ['hydrabond', 'tangledfeet', 'keeneye', 'bigpecks', 'limber'];

// Its other local effects remain manually implemented; do not add identities for partial components.
AbilityComponents.parentalbond = ['moldbreaker'];

AbilityComponents.nightwatch = ['keeneye', 'insomnia'];
AbilityComponents.fruitfulbough = ['harvest'];
AbilityComponents.soulanchor = ['steelworker'];

AbilityComponents.guidinglight = ['dazzling', 'healer'];
AbilityComponents.royalescort = ['pressure', 'sweetveil'];

AbilityComponents.liquidarsenal = ['technician'];
AbilityComponents.knightsreprisal = ['bulletproof'];
AbilityComponents.voidsanctum = ['snowwarning'];
AbilityComponents.chargedtail = ['static'];
AbilityComponents.falsebouquet = ['magician'];

AbilityComponents.eldritchremedy = ['owntempo', 'curiousmedicine'];

AbilityComponents.infernaldominion = [];

AbilityComponents.hydraulicarmor = ['stamina'];

AbilityComponents.hauntingpresence = ['levitate'];

AbilityComponents.slumberinggiant = ['comatose', 'thickfat'];

AbilityComponents.oceanlullaby = ['shellarmor'];

AbilityComponents.shadowscreen = ['infiltrator'];

AbilityComponents.voiddrift = ['levitate', 'overcoat'];

AbilityComponents.voidguile = ['magician', 'infiltrator'];

AbilityComponents.voidwrath = ['moldbreaker'];

AbilityComponents.creepingbloom = ['infiltrator'];

AbilityComponents.dreadwings = ['intimidate', 'unnerve'];

Object.assign(AbilityComponents, {
	causticchamber: ['owntempo'],
	demolitiontrunk: ['sheerforce'],
	deepresonance: ['soundproof'],
	siegemagnet: ['magnetpull'],
	patientmarksman: ['sniper'],
	cradleward: ['sweetveil'],
	sunreserve: ['flashfire'],
	silentreprisal: ['misalignedstars', 'sharedanguish'],
	dreamrefuge: ['telepathy'],
	closedcircuit: ['clearbody'],
	immutable: ['clearbody'],
});

Object.assign(AbilityComponents, {
	pridecall: [],
	hydroelectric: ['dryskin'],
	solarstride: ['chlorophyll'],
	frillflash: ['dazzling'],
});

Object.assign(AbilityComponents, {
	stokebelly: ['gluttony'],
	rousingfeast: ['gluttony', 'cudchew'],
	invisiblewall: ['soundproof'],
	sentinelfist: ['ironfist', 'sturdy'],
	pursuitwake: ['infiltrator'],
	gentlegiant: ['cloudnine'],
	ringcraft: ['limber'],
	constrictingheat: ['whitesmoke'],
});

AbilityComponents.voidreprisal = ['guts'];
AbilityComponents.wreckingcrew = ['ironfist'];

Object.assign(AbilityComponents, {
	evergreen: ['overcoat', 'ripen'],
	battlegrip: ['moxie'],
	scentscout: ['frisk'],
	surefoot: [],
	baitedbloom: ['gluttony', 'stickyhold'],
	guidinggallop: ['pastelveil'],
	carrionwatch: ['frisk', 'overcoat'],
});

Object.assign(AbilityComponents, {
	scaleshelter: ['shielddust', 'overcoat'],
	stagesweep: ['screencleaner'],
	icebreaker: ['hypercutter'],
	cactuschorus: ['windpower'],
	crushingvenom: ['strongjaw'],
	crosswire: ['ironfist'],
	deepchill: ['oblivious'],
	climatereserve: [],
});

Object.assign(AbilityComponents, {
	tunnelclearance: ['hypercutter'],
	crystalbastion: ['filter', 'sturdy'],
	kindredfury: ['friendguard', 'berserk'],
	dunechorus: ['sandforce'],
	abyssalgrip: ['suctioncups', 'infiltrator'],
	siegebeak: ['rockhead'],
	buriedcoil: ['sandspit'],
	staticreserve: ['static'],
	lockinggrip: ['hypercutter'],
	garlandgift: ['flowerveil'],
});

AbilityComponents.riotstance = ['defiant'];

AbilityComponents.drumguard = ['soundproof'];
AbilityComponents.measuredcounsel = ['owntempo'];

AbilityComponents.raincourier = ['raindish'];

AbilityComponents.disorientingmind = ['infiltrator'];
AbilityComponents.wisecounsel = ['innerfocus'];
AbilityComponents.mindcurrent = ['innerfocus'];

AbilityComponents.voidcrossing = ['magicguard', 'infiltrator'];

AbilityComponents.orchardbond = ['hydrabond', 'harvest'];

// Previously implicit components are explicit for shared-package search and form-aware displays.
AbilityComponents.venomheal = [...(AbilityComponents.venomheal || []), 'hypercutter'];
AbilityComponents.elevate = [...(AbilityComponents.elevate || []), 'levitate'];
for (const [id, excluded] of Object.entries(AbilityComponentExclusions)) {
	AbilityComponents[id] = (AbilityComponents[id] || []).filter(part => !excluded.includes(part));
}

AbilityComponents.gentlescales = ['compoundeyes'];

AbilityComponents.vendetta = [];

AbilityComponents.spiralevolution = ['moldbreaker', 'adaptability', 'dualwield', 'shielddust'];
AbilityComponents.toxicevolution = ['moldbreaker', 'corrosion', 'dualwield', 'shielddust'];
AbilityComponents.mythicscale = ['marvelscale', 'compoundeyes', 'shielddust'];

AbilityComponents.voidomen = ['friendguard'];

AbilityComponents.hauntingveil = ['cursedbody', 'infiltrator'];

AbilityComponents.solartrap = ['accumulation', 'liquidooze'];
AbilityComponents.auraprecision = ['ultrainstinct', 'shielddust', 'mindseye'];
AbilityComponents.insight = ['telepathy', 'innerfocus'];

import {
	SelectedComponentRemovals,
	SelectedExactComponents,
} from './selected-mega-simplification-data';
for (const [id, removed] of Object.entries(SelectedComponentRemovals)) {
	AbilityComponents[id] = (AbilityComponents[id] || []).filter(part => !removed.includes(part));
}
Object.assign(AbilityComponents, SelectedExactComponents);
AbilityComponents.uncheckedassault = [...AbilityComponents.uncheckedassault, 'vitalspirit'];
// These primitives already dispatch these components; record their genuine ownership.
AbilityComponents.waterbarrage = ['dualwield', 'stalwart'];
AbilityComponents.pollenbloom = ['thickfat', 'aromaveil'];

import { GmaxExtractedComponents } from './gmax-passive-data';
for (const [id, components] of Object.entries(GmaxExtractedComponents)) {
	AbilityComponents[id] = [...new Set([...(AbilityComponents[id] || []), ...components])];
}
AbilityComponents.crushingdepths = ['swiftswim', 'shellarmor'];
AbilityComponents.reefarmor = ['shellarmor'];
AbilityComponents.afterlifegate = ['shadowshield'];

AbilityComponents.grapplingclaws = ['toughclaws'];

AbilityComponents.baitedbloom = ['gluttony', 'regenerator'];
AbilityComponents.sunsovereign = [...AbilityComponents.sunsovereign, 'intimidate'];
import { SovereignPairs } from './sovereign-approved-data';
AbilityComponents.stormsovereign = SovereignPairs.stormsovereign;
AbilityComponents.sandsovereign = ['sandstream', ...SovereignPairs.sandsovereign];
AbilityComponents.frostsovereign = ['snowwarning', ...SovereignPairs.frostsovereign];

AbilityComponents.burningspirit = ['ultrainstinct', 'magmaarmor'];
AbilityComponents.venompincer = ['poisontouch'];
AbilityComponents.punchfiend = ['keeneye', 'innerfocus', 'unseenfist'];

AbilityComponents.unbridledwrath = ['sheerforce', 'innerfocus'];

AbilityComponents.toxicspines = [...AbilityComponents.toxicspines, 'ironbarbs'];

AbilityComponents.patriarchswrath = ['powerdrill', 'whiplash'];
AbilityComponents.matriarchsvigil = ['thickfat', 'powerdrill', 'sweetveil'];

AbilityComponents.heatcoil = [...AbilityComponents.heatcoil, 'longreach'];
AbilityComponents.inversion = [...(AbilityComponents.inversion || []), 'infiltrator'];
AbilityComponents.ironmountain = [...AbilityComponents.ironmountain, 'hypercutter'];

import { FinalPassiveComponents } from './final-passive-migrations';
import { FamilyReplacementComponents } from './family-replacements';
Object.assign(AbilityComponents, FinalPassiveComponents, FamilyReplacementComponents);

AbilityComponents.knightsguard = ['swornduty'];

AbilityComponents.ruinedsky = ['moldbreaker'];
AbilityComponents.apocalypticflame = [];
AbilityComponents.rupturedheaven = ['sharpness'];
AbilityComponents.burningquake = ['superluck'];

AbilityComponents.wintersmalice = ['refrigerate', 'berserk', 'cursedbody'];

AbilityComponents.bloomingsun = ['flowerveil'];
AbilityComponents.skywarden = ['windrider'];
AbilityComponents.steelwingescort = ['swornduty', 'pressure'];
AbilityComponents.holycow = ['aromaveil'];
AbilityComponents.moomoomagic = ['sapsipper', 'scrappy'];
AbilityComponents.dairyduty = ['thickfat'];
AbilityComponents.barnstormer = ['rockhead'];
AbilityComponents.pastureguard = ['stamina'];
AbilityComponents.mimecraft = ['technician'];
AbilityComponents.frozenpromise = ['icebody'];
AbilityComponents.soulreaver = ['infiltrator'];
AbilityComponents.wickedsnare = ['intimidate'];
AbilityComponents.sweetsanctuary = ['ripen'];

AbilityComponents.silenthunter = ['superluck'];

AbilityComponents.abyssalclaws = ['toughclaws'];
delete AbilityComponents.grapplingclaws;
AbilityComponents.antlioninstinct = ['sheerforce'];
AbilityComponents.burrowambush = ['eartheater'];

AbilityComponents.plushwhiplash = ['whiplash', 'technician', 'fluffy'];
AbilityComponents.silkensalvo = ['fluffy'];
delete AbilityComponents.fluffycraft;

AbilityComponents.magneticcommand = ['frisk', 'stalwart'];

AbilityComponents.adhesivearmor = ['stickyhold'];
AbilityComponents.causticooze = ['accumulation', 'liquidooze'];
AbilityComponents.royalpresence = ['pressure', 'battlearmor'];
AbilityComponents.hivesanctuary = ['sweetveil', 'friendguard'];
delete AbilityComponents.royalescort;

AbilityComponents.guidingglow = ['illuminate', 'sweetveil'];
AbilityComponents.rainlitgrowth = ['raindish'];
AbilityComponents.astralconcord = ['forewarn', 'competitive'];
AbilityComponents.cellularconcord = ['naturalcure', 'analytic'];
AbilityComponents.trickperformer = ['technician', 'prankster'];
AbilityComponents.taptempo = ['owntempo'];

AbilityComponents.venomarmor = ['dualwield', 'battlearmor'];
AbilityComponents.toxicarmor = ['toxicboost', 'battlearmor'];
AbilityComponents.sirius = ['whiplash', 'venamsstrike'];
AbilityComponents.whiplash = ['superluck'];
AbilityComponents.rivalmalice = ['shedskin', 'strongjaw'];
AbilityComponents.mycelialbond = ['dryskin'];
AbilityComponents.scrapbreaker = [];

AbilityComponents.silentact = ['soundproof'];
AbilityComponents.curtaincall = ['icebody', 'filter'];
AbilityComponents.stagesweep = ['screencleaner', 'infiltrator'];

AbilityComponents.pearlsiphon = ['competitive'];
AbilityComponents.pearltide = ['hydration'];
AbilityComponents.abyssalfang = ['strongjaw'];
AbilityComponents.abyssalcurrent = ['waterabsorb'];

AbilityComponents.soothingbouquet = ['friendguard', 'infiltrator'];

AbilityComponents.mountainhide = ['innerfocus'];
AbilityComponents.rimebark = ['thickfat', 'icebody'];
AbilityComponents.blademastery = ['sharpness', 'superluck'];
AbilityComponents.goldentalons = ['stalwart', 'goodasgold', 'sharpness'];

AbilityComponents.pyrousdominion = ['pressure'];

AbilityComponents.bottomlessgullet = ['gluttony', 'cheekpouch'];
AbilityComponents.divefisher = ['waterveil'];
AbilityComponents.scatterbrain = ['oblivious', 'unaware'];

AbilityComponents.reinflate = ['punkrock'];
AbilityComponents.cushionchorus = ['friendguard', 'aromaveil'];
AbilityComponents.perfectapple = ['purepower', 'angershell'];
AbilityComponents.boundspirits = ['prankster', 'magicguard'];
AbilityComponents.keystoneseal = ['cursedbody', 'pressure'];

AbilityComponents.polarrest = ['earlybird', 'icebody'];
AbilityComponents.glacierbreaker = ['moldbreaker'];
AbilityComponents.deepchill = ['oblivious', 'intimidate'];

AbilityComponents.accumulation = [...(AbilityComponents.accumulation || []), 'thickfat'];

AbilityComponents.beguilingbouquet = ['aromaveil'];
AbilityComponents.venomspurs = ['corrosion'];
AbilityComponents.lastbrood = ['swarm'];

AbilityComponents.racingspirit = ['rockhead', 'flashfire'];

AbilityComponents.soothingcream = ['ripen'];
AbilityComponents.masterpatissier = ['aromaveil'];
AbilityComponents.sweetsanctuary = ['stamina'];

AbilityComponents.tirelessmuscle = ['innerfocus'];

AbilityComponents.bloodsickle = ['hypercutter'];
AbilityComponents.graspingcurrent = ['suctioncups'];

AbilityComponents.barbharvest = ['suctioncups'];

AbilityComponents.rimeboundspirit = ['heatproof'];

Object.assign(AbilityComponents, {
	livewiretrap: ['static'],
	mudflatdynamo: ['battlearmor'],
	ironclamp: ['battlearmor'],
	baitedcounter: ['filter'],
});

AbilityComponents.blackviper = [...new Set([...(AbilityComponents.blackviper || []), 'shedskin'])];

AbilityComponents.magneticbulwark = ['filter'];

AbilityComponents.blademastery = ['sharpness'];
AbilityComponents.ange = ['fairyaura'];
AbilityComponents.lastingpromise = ['friendguard'];
AbilityComponents.desertvigil = ['overcoat'];

AbilityComponents.imperialprincess = ['striker', 'vitalspirit'];
AbilityComponents.ragingcurrent = ['swiftswim', 'dryskin', 'stamina'];

AbilityComponents.beyondfear = [];
AbilityComponents.unboundspirit = ['vitalspirit'];
AbilityComponents.ragingheart = ['innerfocus'];
AbilityComponents.silkendecoy = ['selfsufficient', 'swarm'];

Object.assign(AbilityComponents, {
	rollingfortress: ['rockhead'],
	siegetusks: ['moldbreaker'],
	floehunter: ['slushrush'],
	headlongresolve: ['reckless'],
	scorchsweep: ['rockhead'],
	keenhunt: ['keeneye'],
	hyperdrill: ['powerdrill'],
	venombastion: ['stamina'],
});
delete AbilityComponents.armoredadvance;
delete AbilityComponents.trailbreaker;

Object.assign(AbilityComponents, { duneclaws: ['toughclaws'], glacierclaws: ['toughclaws'] });
for (const id of ['bedrockclaw', 'rimeclaw', 'dunerunner', 'frostrunner']) delete AbilityComponents[id];

import { EeveeCloysterComponents } from './eeveelution-cloyster-approved';
Object.assign(AbilityComponents, EeveeCloysterComponents);

AbilityComponents.ironmountain = ['hypercutter', 'bruteforce'];
AbilityComponents.disguise = [];
AbilityComponents.stancechange = [];

Object.assign(AbilityComponents, {
	hydraflight: ['levitate', 'hydrabond'],
	stringsofruin: ['berserk', 'duskilate'],
	falseliberation: ['moldbreaker'],
});

AbilityComponents.performer = ['dancer', 'songstress'];

import { MewtwoComponents } from './mewtwo-approved';
Object.assign(AbilityComponents, MewtwoComponents);

import { SeasonalBirdComponents } from './seasonal-birds';
Object.assign(AbilityComponents, SeasonalBirdComponents);

import { JirachiComponents } from './jirachi-approved';
Object.assign(AbilityComponents, JirachiComponents);

import { RegiComponents } from './regi-approved';
Object.assign(AbilityComponents, RegiComponents);

import { PrimordialComponents } from './primordial-approved';
Object.assign(AbilityComponents, PrimordialComponents);

AbilityComponents.twindrills = ['dualwield', 'powerdrill'];

import { AuditCleanupComponents } from './audit-cleanup-approved';
Object.assign(AbilityComponents, AuditCleanupComponents);

AbilityComponents.aevianking = ['guardianpresence', 'soundproof', 'waterabsorb'];

AbilityComponents.serratedscales = ['roughskin', 'limber'];

AbilityComponents.aevianascendance = ['cloudnine', 'mindseye', 'waterabsorb'];

AbilityComponents.aevianweb = ['guts', 'keeneye', 'solidrock'];

AbilityComponents.canopyarcher = ['scrappy', 'longreach'];

AbilityComponents.silentflight = ['levitate'];

AbilityComponents.toxicsink = [];
AbilityComponents.toxicbloom = [...new Set([...AbilityComponents.toxicbloom, 'toxicsink'])];

AbilityComponents.siegelauncher = ['megalauncher', 'waterbarrage', 'shellarmor'];

AbilityComponents.livinglegend = ['flashfire', 'download'];

AbilityComponents.venamsstrike = ['corrosion'];

// Explicit approved Gale Bloom Shield Dust and Twin Crests revisions.
AbilityComponents.galebloom = ['shielddust'];
AbilityComponents.twincrests = [];

AbilityComponents.nightforager = [];
AbilityComponents.blazemastery = ['striker', 'flyingstab', 'flamebody'];
AbilityComponents.flyingstab = [];
AbilityComponents.primalego = ['hospitality', 'aromaveil'];
AbilityComponents.terraresolve = ['suctioncups', 'solidrock'];
AbilityComponents.burningspirit = ['magmaarmor', 'flamebody'];
AbilityComponents.skytyrant = ['intimidate'];
AbilityComponents.monarchofice = [];
AbilityComponents.emperorsresolve = ['competitive'];
AbilityComponents.queensguard = ['shedskin', 'intimidate'];
AbilityComponents.shadowcurrent = ['anticipation', 'infiltrator'];
AbilityComponents.perfectstriker = ['striker', 'libero'];
AbilityComponents.falsebouquet = ['magician', 'prankster'];
AbilityComponents.plasmaeruption = [];
AbilityComponents.unboundblaze = ['dragonize', 'berserk'];
AbilityComponents.atrocity = ['unboundblaze', 'magmaarmor'];
AbilityComponents.sunsovereign = ['infernaldominion', 'whitesmoke'];
AbilityComponents.wrathshield = ['dauntlessshield', 'selfrepair'];

AbilityComponents.mothborn = ['shielddust'];

AbilityComponents.pastelsanctuary = ['pastelveil'];

AbilityComponents.moonlitprowl = ['infiltrator', 'limber'];

AbilityComponents.duskdrive = ['keeneye', 'ultraego'];
AbilityComponents.twilightinstinct = ['ultrainstinct', 'opportunist'];
AbilityComponents.forsakensleeper = ['comatose', 'soundproof', 'rattled'];
AbilityComponents.coldexpertise = ['oblivious', 'thickfat'];
AbilityComponents.oldnorth = ['icebody', 'icescales', 'technician'];
AbilityComponents.glacialprime = ['slushrush', 'refrigerate'];

AbilityComponents.apexpredator = ['windrider', 'toughclaws'];

AbilityComponents.carryon = ['innerfocus', 'healer'];
AbilityComponents.expiration = ['hydrabond', 'berserk'];
AbilityComponents.abyssalrebirth = ['hydrabond', 'levitate'];
AbilityComponents.primevalskull = ['rockhead'];
AbilityComponents.primevalshield = [];
AbilityComponents.wraithprocession = [];
AbilityComponents.freeflight = ['moxie'];
AbilityComponents.rightfulexalt = ['serenegrace', 'innerfocus', 'windpower'];

AbilityComponents.royalremedy = ['naturalcure', 'healer'];

import { HitmonComponents } from './hitmon-rework';
Object.assign(AbilityComponents, HitmonComponents);

AbilityComponents.oraclesrefrain = ['soundproof'];

AbilityComponents.imperialedge = AbilityComponents.exalt;
delete AbilityComponents.exalt;

import { LoreComponents } from './lore-pairs';
Object.assign(AbilityComponents, LoreComponents);

import { TidalPoiseComponents } from './terajuma-poise';
AbilityComponents.tidalpoise = TidalPoiseComponents;

AbilityComponents.omensight = ['misalignedstars', 'forewarn'];
AbilityComponents.omensightmega = ['misalignedstars', 'frisk'];
AbilityComponents.gentleembrace = ['hydration'];
AbilityComponents.shellboundfury = [];
AbilityComponents.soulforgedarmor = ['flashfire'];
AbilityComponents.dunecarver = [];
AbilityComponents.tatteredmemory = ['cursedbody', 'frisk'];
AbilityComponents.quillguard = ['roughskin', 'poisonpoint'];
AbilityComponents.reefguard = ['naturalrecovery'];
AbilityComponents.trailguard = ['gluttony'];
AbilityComponents.triplethreat = ['innerfocus', 'keeneye', 'earlybird'];
AbilityComponents.longstride = ['striker'];
AbilityComponents.safeharbor = ['waterabsorb', 'hydration'];
AbilityComponents.oceanlullaby = ['shellarmor', 'icebody'];
AbilityComponents.auroraresonance = [];
AbilityComponents.canopymastery = ['dualwield'];
AbilityComponents.tidalmastery = ['damp'];

AbilityComponents.gritandglory = ['guts'];
// Fourth Hold Guard grants only critical-hit immunity.
AbilityComponents.fourthholdguard = ['innerfocus'];
AbilityComponents.perfectform = ['ironfist'];
AbilityComponents.titansknuckles = ['innerfocus'];

AbilityComponents.cursedkeepsake = [];
AbilityComponents.cursedmarionette = ['cursedbody'];
AbilityComponents.bewitchingmajesty = ['magicbounce', 'queenlymajesty'];

AbilityComponents.shelteringbreeze = ['friendguard', 'windrider'];
AbilityComponents.acquiredtaste = ['frisk'];

for (const id of [
	'ancientbloom',
	'fortressshell',
	'burningcrown',
	'royalscales',
	'atrocity',
	'ragingstorm',
]) {
	AbilityComponents[id] = AbilityComponents[id].filter(component => component !== 'selfsufficient');
}

AbilityComponents.twinfocus = [];

if (!AbilityComponents.lunarorbit.includes('serenegrace'))
	AbilityComponents.lunarorbit.push('serenegrace');

AbilityComponents.cosmicanalysis = ['analytic', 'naturalcure'];

AbilityComponents.evergreen = ['harvest'];
AbilityComponents.scavenger = [];

Object.assign(AbilityComponents, {
	risingstriker: [],
	risingrhythm: [],
	risingmarksman: [],
	grandstriker: ['striker', 'risingstriker'],
	grandrhythm: ['forestsurge', 'risingrhythm'],
	grandmarksman: ['megalauncher', 'dualwield', 'risingmarksman'],
	calculatedshot: ['frisk'],
});

import { UnstableEvoForms } from './unstable-evo';
export function unstableEvoComponents(pokemon: { species: { id: string } }): IDEntry[] {
	return UnstableEvoForms[pokemon.species.id]?.components || [];
}

import { SeasonalStrikers } from './seasonal-strikers';
for (const [id, ability] of Object.entries(SeasonalStrikers)) AbilityComponents[id] = ['striker', ability.absorb];

import { NovemberRosterComponents, NovemberAbilityNames } from './november-roster';
Object.assign(AbilityComponents, NovemberRosterComponents);
AbilityComponents.ironmountain = ['stamina', 'bruteforce'];

AbilityComponents.bewitchingmajesty = ['queenlymajesty', 'silentreprisal', 'mourningmist'];
AbilityComponents.solareruption = ['flamebody'];

AbilityComponents.convergence = ['keeneye'];
AbilityComponents.limitless = ['convergence'];
AbilityComponents.misalignedstars = ['anticipation'];
export const starsCompositeIds = [
	'wraithprocession', 'shadowdouble', 'cursedarmament', 'mourningsnow',
] as const;
for (const id of starsCompositeIds) (AbilityComponents[id] ??= []).push('misalignedstars');
AbilityComponents.temporalshift = ['misalignedstars'];
for (const [id, part] of Object.entries({
	cursedmarionette: 'patchworkheart', crimsonbastion: 'crimsonscorpion',
	silkendecoy: 'crimsonscorpion',
})) {
	AbilityComponents[id] = [...(AbilityComponents[id] || []), part];
}
AbilityComponents.tomeofavarice = ['misalignedstars', 'immutable'];
AbilityComponents.frameperfect = ['innerfocus'];
AbilityComponents.insight = ['limitless', 'ultrainstinct'];
AbilityComponents.coldlogic = [...AbilityComponents.coldlogic, 'limitless'];

AbilityComponents.starlens = ['illuminate'];
AbilityComponents.splintershell = ['shellarmor', 'aftermath'];
Object.assign(AbilityComponents, {
	caltropcase: ['sturdy'], kilnshell: ['heatproof'], streetrunner: ['quickfeet'], hoardinstinct: ['gluttony', 'ripen'],
	plunderfang: ['strongjaw'], scrapfighter: ['hustle', 'scrappy'], prismskin: ['stickyhold'], shedandseek: ['shedskin', 'technician'],
});
AbilityComponents.ironmaiden = ['moxie'];
AbilityComponents.siegegrip = ['moldbreaker'];

AbilityComponents.voidpromise = AbilityComponents.moonveil;
delete AbilityComponents.moonveil;

AbilityComponents.verdanthospitality = ['friendguard', 'naturalcure'];
AbilityComponents.waterbarrage = ['shellarmor', 'raindish'];
AbilityComponents.siegelauncher = ['waterbarrage', 'stalwart'];
AbilityComponents.toxicbloom = ['pollenbloom', 'selfsufficient'];
AbilityComponents.draconicforce = ['strongjaw', 'roughskin'];
AbilityComponents.astralwitchcraft = ['magicguard', 'predestinedend'];
AbilityComponents.predestinedend = ['magician'];
AbilityComponents.falsememories = ['naturalcure'];
AbilityComponents.divineintervention.push('falsememories');
AbilityComponents.perfectconstruction = ['battlearmor'];
AbilityComponents.ironvise.push('perfectconstruction');
AbilityComponents.cloakweave = ['overcoat'];
AbilityComponents.gildedgrace = ['technician'];
AbilityComponents.perfectidol = ['dazzling', 'wonderskin'];
AbilityComponents.agonyflame = ['unnerve'];
AbilityComponents.alleyambush = ['unburden'];
AbilityComponents.finalcut = ['infiltrator', 'superluck'];
AbilityComponents.idolslegacy = ['competitive', 'owntempo'];
AbilityComponents.blackenedresolve = ['innerfocus', 'frisk'];
AbilityComponents.fortressshell = ['waterbarrage', 'stalwart', 'friendguard'];

AbilityComponents.cruelshell = [];

for (const id of ['giftofknowledge', 'giftofemotion', 'giftofwill'])
	AbilityComponents[id] = ['levitate'];

AbilityComponents.maximumoutput = ['innerfocus'];
AbilityComponents.skyfold = ['windpower'];
AbilityComponents.thundergod = ['static'];
(AbilityComponents.heavyartillery ??= []).push('maximumoutput');

for (const id of ['argentdevotion', 'voidvoice']) AbilityComponents[id].push('lastcolour');

AbilityComponents.merchantofdeath = ['frisk'];
AbilityComponents.worldinashes = ['infiltrator'];
AbilityComponents.bloodstainedsmile = ['superluck'];
AbilityComponents.witchbeasttamer = ['unnerve'];
AbilityComponents.soulcremation.push('worldinashes');
AbilityComponents.hellfireeclipse.push('worldinashes');
AbilityComponents.cursedarmament.push('bloodstainedsmile');
AbilityComponents.sirius.push('bloodstainedsmile');
AbilityComponents.omenedge.push('bloodstainedsmile');
AbilityComponents.froststalker.push('witchbeasttamer');
AbilityComponents.goldentyrant = ['technician', 'unnerve'];
AbilityComponents.liquidfortress = ['sheerforce', 'heatproof'];
AbilityComponents.unseentyrant = ['guts', 'unseenfist'];
AbilityComponents.endlesstorrent = ['quickfeet', 'unseenfist'];
AbilityComponents.bakedbliss.push('ripen');
AbilityComponents.auroradomain.push('frozenpromise');
Object.assign(AbilityComponents, {
	crimsonscorpion: ['sniper', 'longreach'],
	endlesspursuit: ['sturdy', 'misalignedstars'], hollowhero: ['innerfocus'], frozendevotion: ['icebody'],
	emptylibrary: ['telepathy'], brokensanctuary: ['battlearmor'], witchscounsel: ['forewarn'],
	unconditionallove: ['infiltrator'], drunkenmaster: ['scrappy'], emergencybattery: ['cheekpouch'],
	lastspring: ['naturalcure'], kingscurse: ['mummy'],
});
AbilityComponents.alchemistsight.push('emptylibrary');
AbilityComponents.mourningsnow.push('frozenpromise');
Object.assign(AbilityComponents, {
	colourlessking: ['frisk'], azureflash: ['sharpness'], shadowretainer: ['infiltrator'], loyalattendant: ['naturalcure'],
});

AbilityComponents.cursedcollection = ['cursedbody'];
AbilityComponents.leekguard = ['sharpness'];
AbilityComponents.cleansweep = ['innerfocus'];
AbilityComponents.clockworkcore = ['filter'];
AbilityComponents.heavenlyrestriction = ['defiant'];

AbilityComponents.stampede = ['intimidate', 'scrappy'];
AbilityComponents.oceanicwings = ['waterabsorb', 'hydration', 'friendguard'];

AbilityComponents.powercell = ['battery'];
AbilityComponents.venombrood = ['swarm', 'poisonpoint'];
AbilityComponents.venombastion = ['stamina', 'barbedcharge'];
AbilityComponents.crimsonbastion = ['venombastion', 'crimsonscorpion'];

AbilityComponents.oasisthorns = ['ironbarbs', 'stormdrain'];
AbilityComponents.toxicrenewal = ['adaptability', 'blackwatervenom'];

AbilityComponents.eclipsemirror = ['magicbounce'];
AbilityComponents.berrycask = ['gluttony'];

Object.assign(AbilityComponents, {
	nighthunt: ['intimidate', 'infiltrator', 'illuminate'], blazinglance: ['firemane', 'powerdrill'],
	radiantmalice: ['infiltrator'], guidinggallop: ['pastelveil', 'innerfocus'],
	vigorguard: ['vitalspirit'], tuskarmor: ['battlearmor', 'sturdy'],
	aevianmask: ['dryskin', 'falsedevotion'], aeviandirge: ['venomcanticle'], gardengrace: ['flowerveil'],
	timekeeper: ['oblivious'], spaceweaver: ['suctioncups'], distortionlord: ['infiltrator'],
	crescentmoon: ['healer'], moonlessnight: ['earlybird'],
	falsecrown: ['unnerve'], unseenhands: ['longreach'],
	memoryfeast: ['gluttony'], sharedanguish: ['synchronize'], mutableflesh: ['stickyhold'], secondpour: ['naturalcure'],
	lastcolour: ['clearbody'], patchworkheart: ['oblivious'],
});

AbilityComponents.broodkeeper = ['owntempo', 'aromaveil'];
AbilityComponents.astralorb = ['telepathy'];
AbilityComponents.palereef = ['waterabsorb'];
AbilityComponents.twinscoops = ['competitive'];
AbilityComponents.unbridledflight = ['limber'];
AbilityComponents.siegeclaw = ['hypercutter'];
AbilityComponents.toxicfallout = ['liquidooze', 'aftermath'];
AbilityComponents.crackback = ['angershell', 'shellarmor'];
