import { November16BalanceDescriptions } from './nov16-balance-descriptions';
/** Explicit Gmax approvals; base forms and excluded branches are not recipients. */
export const GmaxPassiveSelections: Record<string, string> = {
	pikachugmax: 'static', meowthgmax: 'pickup', kinglergmax: 'titanpincer', gengargmax: 'cursedbody',
	eeveegmax: 'overcoat', garbodorgmax: 'stickyhold', aegislashgmax: 'owntempo',
	corviknightgmax: 'frisk', orbeetlegmax: 'frisk', drednawgmax: 'strongjaw',
	coalossalgmax: 'flamebody', flapplegmax: 'gluttony', appletungmax: 'gluttony',
	sandacondagmax: 'shedskin', toxtricitygmax: 'voltabsorb', toxtricitylowkeygmax: 'voltabsorb',
	centiskorchgmax: 'flamebody', hatterenegmax: 'sweetveil', grimmsnarlgmax: 'prankster',
	grimmsnarlgmaxazzy: 'prankster', alcremiegmax: 'friendguard', copperajahgmax: 'heavymetal',
	duraludongmax: 'stalwart', dragapultgmax: 'levitate', dipplingmax: 'stickyhold',
};

/** Recipient-dependent extraction preserves shared abilities on nonrecipients. */
export const GmaxExtractedComponents: Record<string, string[]> = {
	gigavolt: ['static'], fluffyevo: ['overcoat'], astralwatcher: ['frisk'],
	warship: ['strongjaw'], furnaceengine: ['flamebody'], sweetdecay: ['gluttony'], bakedbliss: ['gluttony'],
	duneterror: ['shedskin'], riotamp: ['voltabsorb'], heatcoil: ['flamebody'], wickedsnare: ['prankster'],
	sweetsanctuary: ['friendguard'], treasuretitan: ['heavymetal'], alloycore: ['stalwart'],
	phantombarrage: ['levitate'],
};

export const GmaxRedesignDescriptions: Record<string, { shortDesc: string, desc: string }> = {
	crushingdepths: {
		shortDesc: 'Swift Swim + Shell Armor. Physical Water lowers Defense. Steel exploits drops to heal.',
		desc: 'Swift Swim and Shell Armor. Once per turn, a physical Water attack lowers one surviving foe\'s Defense by 1. Physical Steel hits deal 30% more damage to foes with lowered Defense and restore 1/8 max HP once per turn.',
	},
	afterlifegate: {
		shortDesc: November16BalanceDescriptions.afterlifegate.shortDesc,
		desc: November16BalanceDescriptions.afterlifegate.desc,
	},
};
