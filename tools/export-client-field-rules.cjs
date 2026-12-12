'use strict';
// Run after `node build`. Only move-preview hooks are exported; never run battle events in the UI.
const fs = require('fs');
const path = require('path');
const {Dex} = require('../dist/sim');
const {Field} = require('../dist/sim/field');
const {Auras} = require('../dist/data/auras');
const {FieldNotes} = require('../dist/data/field-guide');
const {denCooling, mountainDestination, strongWindAttack} = require('../dist/data/terrains');
const {resolveNaturePowerMove} = require('../dist/data/nature-power');
const {CharacterMoveProfiles} = require('../dist/data/reborn-character-moves');
const {StoneSignatures} = require('../dist/data/stone-signatures');
const ts = require('typescript');
const destination = process.argv[2];
if (!destination) throw new Error('Usage: node tools/export-client-field-rules.cjs <client-root>');
const hooks = ['onBasePower', 'onModifyType', 'onModifyMove', 'onAccuracy', 'onModifyPriority', 'onTryMove'];
const rows = [];
const terrains = [...Dex.terrains.all(), ...['electricterrain', 'grassyterrain', 'mistyterrain', 'psychicterrain'].map(id => ({id, name: Dex.conditions.get(id).name, condition: Dex.conditions.get(id)}))];
const naturePowerMoves = Object.fromEntries(['', ...terrains.map(field => field.id)].map(id => [id, resolveNaturePowerMove(id)]));
for (const terrain of terrains) {
	const condition = terrain.condition || {};
	const entries = [`id: ${JSON.stringify(terrain.id)}`, `name: ${JSON.stringify(terrain.name)}`,
		`notes: ${JSON.stringify(FieldNotes[terrain.id] || [])}`];
	for (const key of hooks) {
		if (!condition[key]) continue;
		let code = condition[key].toString();
		if (terrain.id.startsWith('flowergarden')) code = code.replace(/\bstage\b/g, terrain.id.slice(-1));
		// The legacy client compiler treats spread iterables as arrays. Materialize Sets explicitly.
		const parsed = ts.createSourceFile('hook.ts', `({${code}})`, ts.ScriptTarget.Latest, true);
		const transformed = ts.transform(parsed, [context => root => {
			function visit(node) {
				if (ts.isArrayLiteralExpression(node) && node.elements.length === 1 && ts.isSpreadElement(node.elements[0])) {
					return ts.factory.createCallExpression(ts.factory.createPropertyAccessExpression(ts.factory.createIdentifier('Array'), 'from'),
						undefined, [ts.visitNode(node.elements[0].expression, visit)]);
				}
				return ts.visitEachChild(node, visit, context);
			}
			return ts.visitNode(root, visit);
		}]);
		const expression = transformed.transformed[0].statements[0].expression.expression;
		entries.push(ts.createPrinter().printNode(ts.EmitHint.Unspecified, expression.properties[0], parsed));
		transformed.dispose();
	}
	const code = entries.join(',\n');
	entries.push(`uncertain: ${JSON.stringify(/terrainChanges|terrainStack|underlyingTerrain|prevTerrain|ShortCircuitCounter|CrystalCavernCounter/.test(code))}`);
	rows.push(`{${entries.join(',\n')}}`);
}
const moveRows = [];
// The character move factory creates a separate copy of the same closure per move.
// Export its declarative fields; a move with a distinct hook follows the ordinary path.
const characterPowerHook = Dex.moves.get('blacktestament').onBasePower.toString();
const derivedMoveIDs = new Set(Object.values(StoneSignatures).map(route => Dex.moves.get(route.name).id));
for (const move of Dex.moves.all()) {
	// The client looks up converted moves by their learned move ID to preserve their field interactions.
	if (derivedMoveIDs.has(move.id)) continue;
	const entries = [];
	for (const key of ['onModifyType', 'onModifyMove', 'onModifyPriority', 'onBasePower', 'basePowerCallback']) {
		const profile = CharacterMoveProfiles[move.id];
		if (key === 'onBasePower' && profile && move.onBasePower?.toString() === characterPowerHook) {
			if (profile.powerFields?.length) {
				entries.push(`onBasePower(power, source, target) { if (this.field.isTerrain(${JSON.stringify(profile.powerFields)})) return this.chainModify(import_adaptive_cycle.adaptiveFieldMultiplier(this, source, target, ${profile.powerMultiplier})); }`);
			}
			continue;
		}
		if (move.id === 'kaboom' && key === 'onModifyMove') {
			// The tooltip already selected the staged category; preview the matching self-boost.
			entries.push("onModifyMove(move) { move.secondary = {chance: 100, self: {boosts: {[move.category === 'Physical' ? 'atk' : 'spa']: 1}}}; move.secondaries = [move.secondary]; if (this.field.isTerrainOrAura('electricterrain')) delete move.recoil; }");
			continue;
		}
		// U.M.D. needs a full battle damage calculation to select its category.
		// Preview both supported categories rather than exporting its engine-only closure.
		if (move.id === 'queensgambit' && key === 'onModifyMove') {
			// The tooltip has already selected the staged adaptive category.
			entries.push("onModifyMove(move, source) { if (this.field.isTerrain('chessboardterrain') && source.Role === 'Queen') move.willCrit = true; }");
			continue;
		}
		if (move.id === 'superumdmove' && key === 'onModifyMove') {
			entries.push("onModifyMove(move) { move.category = this.sample(['Physical', 'Special']); }");
			continue;
		}
		const handler = move[key];
		if (typeof handler !== 'function') continue;
		const native = key === 'onModifyMove' && 'nativeOnModifyMove' in handler ? handler.nativeOnModifyMove : handler;
		if (native && /field\.(?:isTerrain|terrain|getTerrain|canSetTerrain)/.test(native.toString())) {
			const hook = native.toString();
			// The tooltip resolves the adaptive category before applying move-specific field effects.
			entries.push(key === 'onModifyMove' && move.flags.adaptivecategory ?
				hook.replace(/\buseHigherOffensiveStat\(source, move\);\s*/, '') : hook);
		}
	}
	if (!entries.length) continue;
	const base = {};
	for (const key of ['boosts', 'self', 'selfBoost', 'heal', 'recoil', 'drain', 'secondaries', 'volatileStatus', 'critRatio']) {
		if (move[key] !== undefined) base[key] = move[key];
	}
	entries.push(`base: ${JSON.stringify(base)}`);
	entries.push(`uncertain: ${/terrainChanges|CrystalCavernCounter|this.sample/.test(entries.join(''))}`);
	moveRows.push(`${JSON.stringify(move.id)}: {${entries.join(',\n')}}`);
}
const {isGroundBoneMove} = require('../dist/data/ground-bone-moves');
const {categoryPower} = require('../dist/sim/signature-category-power');
const groundBonePreview = `const import_ground_bone_moves = {isGroundBoneMove: ${isGroundBoneMove.toString()}};\n`;
const auraHooks = Dex.conditions.get('terrainaura');
const auraMethods = [Field.prototype.baseAuraTypeBoost, Field.prototype.auraPowerMultiplier];
const adaptivePreview = `const import_adaptive_cycle = {
 adaptiveEnvironment(pokemon, kind, id) {
  if (!pokemon?.adaptation?.active) return false;
  let key = id ?? (kind === 'fields' ? pokemon.adaptiveField : pokemon.effectiveWeather());
  if (kind === 'fields' && /^flowergarden[1-5]$/.test(key)) key = 'flowergarden';
  return pokemon.adaptation[kind]?.[key]?.stage === 3;
 },
 adaptiveFieldMultiplier(battle, source, target, multiplier) {
  if (multiplier < 1 && import_adaptive_cycle.adaptiveEnvironment(source, 'fields')) return 1;
  if (multiplier > 1 && import_adaptive_cycle.adaptiveEnvironment(target, 'fields')) return 1;
  return multiplier;
 }
};
`;
const coolingEntries = Object.entries(denCooling).map(([move, points]) => `\t${JSON.stringify(move)}: ${points},`);
const output = '// @ts-nocheck\n// Generated by server tools/export-client-field-rules.cjs. Do not edit by hand.\n' +
	'// Functions operate only on preview snapshots, never on the live battle.\n' +
	adaptivePreview + groundBonePreview + `const signatureCategoryPower = {categoryPower: ${categoryPower.toString()}};\n` +
	`${mountainDestination.toString()}\n${strongWindAttack.toString()}\n` +
	`const denCooling = {\n${coolingEntries.join('\n')}\n};\n` +
	`const BattleFieldRules = [\n${rows.join(',\n')}\n];\n` +
	`const BattleFieldMoveRules = {${moveRows.join(',\n')}};\n` +
	`const BattleAuraRules = ${JSON.stringify(Auras)};\n` +
	`const BattleAuraMethods = {${auraMethods.map(fn => fn.toString()).join(',\n')}};\n` +
	`const BattleAuraHooks = {${[auraHooks.onModifyMove, auraHooks.onBasePower].map(fn => fn.toString()).join(',\n')}};\n` +
	`if (typeof window !== 'undefined') Object.assign(window, {BattleAuraRules, BattleAuraMethods, BattleAuraHooks});\n` +
	`if (typeof window !== 'undefined') (window as any).BattleFieldMoveRules = BattleFieldMoveRules;\n` +
	`if (typeof window !== 'undefined') (window as any).BattleFieldRules = BattleFieldRules;\n` +
	`if (typeof require === 'function') (global as any).BattleFieldRules = BattleFieldRules;\n` +
	`const BattleNaturePowerMoves = ${JSON.stringify(naturePowerMoves)};\n` +
	`if (typeof window !== 'undefined') (window as any).BattleNaturePowerMoves = BattleNaturePowerMoves;\n`;
// The bundler can number repeated imports. Preview hooks share one local adaptive helper.
const helpers = output.replace(/\bimport_adaptive_cycle\d*(?=\.|\s*=)/g, 'adaptiveCycle')
	.replace(/\(0,\s*import_signature_category_power\d*\.categoryPower\)\(/g, 'signatureCategoryPower.categoryPower(')
	.replace(/\bimport_ground_bone_moves\b/g, 'groundBoneMoves')
	.replace(/\(0,\s*(adaptiveCycle\.(?:adaptiveEnvironment|adaptiveFieldMultiplier)|groundBoneMoves\.isGroundBoneMove)\)\(/g, '$1(');
// Compiled hooks can contain combined declarations. Emit each binding in its original order.
const preview = ts.createSourceFile('preview.ts', helpers, ts.ScriptTarget.Latest, true);
const result = ts.transform(preview, [context => root => {
	function visit(node) {
		if (ts.isVariableStatement(node) && node.declarationList.declarations.length > 1) {
			return node.declarationList.declarations.map(decl => ts.factory.updateVariableStatement(node, node.modifiers,
				ts.factory.createVariableDeclarationList([decl], node.declarationList.flags)));
		}
		const updated = ts.visitEachChild(node, visit, context);
		if (!ts.isIfStatement(updated)) return updated;
		const block = statement => ts.isBlock(statement) ? statement : ts.factory.createBlock([statement], true);
		const alternate = updated.elseStatement;
		return ts.factory.updateIfStatement(updated, updated.expression, block(updated.thenStatement),
			alternate && !ts.isIfStatement(alternate) ? block(alternate) : alternate);
	}
	return ts.visitNode(root, visit);
}]);
const printed = ts.createPrinter().printFile(result.transformed[0]);
result.dispose();
require('prettier').format(printed, {
	parser: 'typescript', printWidth: 100, useTabs: true, tabWidth: 4, singleQuote: true,
	arrowParens: 'avoid', bracketSpacing: false, trailingComma: 'es5',
}).then(formatted => {
	fs.writeFileSync(path.join(destination, 'play.pokemonshowdown.com/src/battle-field-rules.ts'), formatted);
	console.log(`Exported ${rows.length} fields and ${hooks.join(', ')}.`);
}).catch(error => { console.error(error); process.exitCode = 1; });
