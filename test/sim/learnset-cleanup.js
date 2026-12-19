'use strict';

const assert = require('./../assert');
const { Dex, TeamValidator } = require('../../dist/sim');
const { ApprovedFormMoveExclusions, ApprovedMoveGrants } = require('../../dist/data/approved-movepool-cuts');
const { CustomLearnsetRemovals } = require('./../../dist/data/learnsets');

describe('Custom learnset cleanup', () => {
	const requestedRemovals = {
		claydol: ['lightofruin', 'shoreup', 'lusterpurge'], chimecho: ['lightofruin'],
		gyarados: ['dragonascent'], archeops: ['dragonascent'], aerodactyl: ['dragonascent'],
		exploud: ['torchsong'], delphox: ['torchsong'], ninetales: ['torchsong'],
		chikorita: ['growth'], bayleef: ['growth'], meganium: ['growth'],
		lycanroc: ['precipiceblades', 'shoreup'], lycanrocmidnight: ['precipiceblades', 'shoreup'],
		lycanrocdusk: ['precipiceblades', 'shoreup'], arcanine: ['mightycleave'],
		donphan: ['mightycleave', 'shoreup'], druddigon: ['mightycleave', 'partingshot'],
		feraligatr: ['mightycleave', 'shoreup'], marowak: ['mightycleave', 'shoreup'],
		marowakalola: ['mightycleave', 'shoreup'], solrock: ['mightycleave', 'diamondstorm'],
		lucario: ['tachyoncutter', 'meteorassault'], sceptile: ['tachyoncutter'],
		gallade: ['tachyoncutter', 'bitterblade', 'triplearrows'],
		gardevoir: ['tachyoncutter', 'psychoboost', 'lunarwish', 'lunardance', 'psyblade'],
		empoleon: ['tachyoncutter'], starmie: ['diamondstorm'], lunatone: ['diamondstorm'],
		dodrio: ['triplearrows'], kabutops: ['ceaselessedge'], weavile: ['ceaselessedge'],
		drapion: ['ceaselessedge'], clawitzer: ['originpulse'],
		wailord: ['originpulse', 'sparklingaria', 'slackoff'], staraptor: ['thunderouskick'],
		garchomp: ['spacialrend', 'roaroftime'], dragonite: ['roaroftime'], kommoo: ['roaroftime'],
		altaria: ['roaroftime'], goodra: ['roaroftime', 'slackoff'],
		goodrahisui: ['roaroftime', 'slackoff'], salamence: ['roaroftime'], flygon: ['roaroftime'],
		hydreigon: ['roaroftime'], pangoro: ['ragefist'], hitmonchan: ['ragefist'],
		rhydon: ['saltcure'], rhyperior: ['saltcure'], crobat: ['direclaw'],
		toxicroak: ['direclaw', 'partingshot'], seviper: ['direclaw', 'partingshot'],
		mienshao: ['meteorassault'], escavalier: ['doubleironbash'], mawile: ['doubleironbash'],
		arcaninehisui: ['accelerock', 'shoreup'], volcanion: ['hydrosteam'],
		musharna: ['partingshot'], noivern: ['partingshot'], umbreon: ['partingshot'],
		abomasnow: ['partingshot', 'sappyseed'], vespiquen: ['partingshot'], muk: ['partingshot'],
		mukalola: ['partingshot'], spiritomb: ['partingshot'], liepard: ['partingshot'],
		manectric: ['partingshot'], nidoking: ['partingshot'], kecleon: ['partingshot'],
		parasect: ['partingshot'], dusknoir: ['partingshot'], absol: ['partingshot'],
		granbull: ['partingshot'], zangoose: ['partingshot'], scyther: ['sacredsword'],
		scizor: ['sacredsword'], kleavor: ['sacredsword'], espeon: ['fierydance', 'lusterpurge'],
		reuniclus: ['lusterpurge'], sawsbuck: ['shoreup'], seismitoad: ['shoreup'],
		crustle: ['shoreup'], stoutland: ['shoreup'], armaldo: ['shoreup'], machamp: ['shoreup'],
		omastar: ['shoreup'], simipour: ['slackoff'], simisage: ['slackoff'], simisear: ['slackoff'],
		lapras: ['bouncybubble'], milotic: ['bouncybubble'],
	};
	const removals = { ...CustomLearnsetRemovals, ...requestedRemovals };

	it('limits Boomburst and Shell Smash without removing other setup or priority moves', () => {
		for (const id of ['politoed', 'primarina']) {
			assert.false(canLearn(id, 'boomburst'));
			assert(canLearn(id, 'hypervoice'));
			assert(canLearn(id, 'sparklingaria'));
		}
		assert.false(canLearn('kommoo', 'shellsmash'));
		assert(canLearn('kommoo', 'clangoroussoul'));
		assert(canLearn('kommoo', 'boomburst'));
		assert(canLearn('torterra', 'shellsmash'));
		for (const id of ['obstagoon', 'miltank']) assert(canLearn(id, 'extremespeed'));
		assert(canLearn('cyclizar', 'shiftgear'));
	});

	function canLearn(species, move) {
		return Dex.species.getFullLearnset(species).some(data => data.learnset[move]?.length);
	}

	it('should remove every requested move from the complete evolutionary learnset', () => {
		for (const [species, moves] of Object.entries(removals)) {
			for (const move of moves) {
				assert.false(canLearn(species, move), `${species} should not learn ${move}`);
			}
		}
	});

	it('should keep the requested replacement recovery and utility moves', () => {
		assert(canLearn('omastar', 'recover'));
		for (const species of ['goodra', 'goodrahisui']) {
			assert(canLearn(species, 'allyswitch'));
			assert(canLearn(species, 'recover'));
		}
		assert(canLearn('latios', 'lusterpurge'));
		assert(canLearn('wyrdeer', 'hypervoice'));
		assert(canLearn('flareon', 'sizzlyslide'));
		for (const move of ['ember', 'fierydance', 'flamethrower', 'fireblast']) {
			assert(canLearn('maractus', move), `maractus should learn ${move}`);
		}
		assert.false(canLearn('abomasnow', 'glaciallance'));
		assert.false(canLearn('cradily', 'sappyseed'));
		for (const move of ['gyroball', 'heavyslam', 'irondefense', 'ironhead', 'metalburst', 'smartstrike', 'steelroller']) {
			assert(canLearn('falinks', move), `falinks should learn ${move}`);
		}
		for (const move of ['ragepowder', 'dazzlinggleam', 'stickyweb', 'reflecttype', 'hurricane', 'flashcannon', 'sludgebomb', 'spikes', 'weatherball']) {
			assert(canLearn('mothim', move), `mothim should learn ${move}`);
		}
		assert(canLearn('shiftry', 'weatherball'));
		const falinksGhostMoves = ['astonish', 'destinybond', 'nightshade', 'ominouswind', 'phantomforce', 'poltergeist', 'shadowball', 'shadowclaw', 'shadowpunch', 'shadowsneak', 'spectralthief'];
		for (const move of falinksGhostMoves) assert.false(canLearn('falinks', move), `falinks should not learn ${move}`);
		assert(canLearn('falinks', 'curse'));
	});

	it('removes priority and setup from Luxray and Scrafty while keeping their alternatives', () => {
		for (const id of ['luxray', 'luxraymega', 'scrafty', 'scraftymega']) {
			const luxray = id.startsWith('luxray');
			const cut = luxray ? 'extremespeed' : 'swordsdance';
			assert(ApprovedFormMoveExclusions[id].includes(cut), id);
			assert.false(canLearn(id, cut), id);
			for (const move of luxray ? ['quickattack', 'suckerpunch'] : ['dragondance', 'bulkup']) {
				assert(canLearn(id, move), id + ' ' + move);
			}
		}
	});

	it('blocks the approved cuts in direct, inherited, Sketch, and imported sources', function () {
		this.timeout(120000);
		const validator = TeamValidator.get('gen9dragonsden');
		for (const species of Dex.species.all()) {
			const cuts = ApprovedFormMoveExclusions[species.id];
			assert(cuts, species.id);
			// The Raid Boss placeholder has no source learnset.
			const pool = species.id === 'raidboss' ? new Set() : Dex.species.getMovePool(species.id, true);
			for (const id of cuts) {
				assert.false(pool.has(id), species.id + ' ' + id);
				assert.false(Dex.data.Learnsets[species.id]?.learnset?.[id], species.id + ' ' + id);
				const move = Dex.moves.get(id);
				if (move.exists) assert(validator.checkMove({ species: species.name }, move, {}), species.id + ' ' + id);
			}
		}
	});

	it('rejects pasted cuts across field formats and keeps approved move sources legal', () => {
		for (const format of Dex.formats.all()) {
			const problems = TeamValidator.get(format.id).validateSet({ species: 'Kingambit', moves: ['Psyblade'] });
			assert(problems?.some(message => message.includes("can't learn Psyblade")), format.id);
			const farigiraf = TeamValidator.get(format.id).validateSet({ species: 'Farigiraf', moves: ['Instruct'] });
			assert(farigiraf?.some(message => message.includes("can't learn Instruct")), format.id);
		}
		const validator = TeamValidator.get('gen9dragonsden');
		for (const [species, moves] of Object.entries(ApprovedMoveGrants)) {
			for (const move of moves) {
				assert(Dex.species.getMovePool(species).has(move), species + ' ' + move);
				assert.equal(validator.validateSet({ species, moves: [move] }), null, species + ' ' + move);
			}
		}
		for (const [species, move] of [
			['pikachu', 'revivalblessing'], ['flygon', 'quiverdance'], ['masquerain', 'quiverdance'],
			['torterra', 'precipiceblades'], ['shayminsky', 'seedflare'], ['bronzong', 'recover'],
			['parasectrejuv', 'stackingshot'], ['golisopodaevian', 'firstimpression'], ['froslassaevian', 'wavecrash'],
		]) {
			assert(canLearn(species, move), species + ' ' + move);
			assert.equal(validator.validateSet({ species, moves: [move] }), null, species + ' ' + move);
		}
		for (const species of ['froslassaevian', 'froslassaevianmega']) {
			const errors = validator.validateSet({ species, moves: ['Water Spout'] });
			assert(errors?.some(message => message.includes("can't learn Water Spout")), species);
		}
		assert.equal(Dex.moves.get('quicksilverspear').flags.drill, 1);
		assert.deepEqual(Dex.moves.get('quicksilverspear').secondary, { chance: 20, boosts: { spe: -1 } });
	});
});
