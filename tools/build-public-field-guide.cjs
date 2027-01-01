/** Build a direct-reference index, never infer mechanics from matching source text. */
const fs=require('fs'),ts=require('typescript'),crypto=require('crypto');
const {calculatorMetadata}=require('../dist/sim/custom-calculator');
const fields=calculatorMetadata().fields.filter(f=>f.id),index={};
for(const f of fields)index[f.id]={abilities:[],moves:[],items:[]};
const fieldStartMessages={};
const hash=crypto.createHash('sha256');
for(const kind of ['terrains','abilities','moves','items','conditions']){
 const path='data/'+kind+'.ts',text=fs.readFileSync(path,'utf8');hash.update(path).update(text);const source=ts.createSourceFile(path,text,ts.ScriptTarget.Latest,true);
 if(kind==='terrains') {
  function starts(node){
   if(ts.isPropertyAssignment(node)&&ts.isObjectLiteralExpression(node.initializer)&&node.parent.parent?.name?.getText(source)==='Terrains') {
    const id=node.name.getText(source).replace(/['"]/g,''),condition=node.initializer.properties.find(p=>p.name?.getText(source)==='condition');
    const start=condition&&ts.isPropertyAssignment(condition)&&ts.isObjectLiteralExpression(condition.initializer)&&condition.initializer.properties.find(p=>p.name?.getText(source)==='onFieldStart');
    if(start&&ts.isMethodDeclaration(start)&&start.body) for(const statement of start.body.statements) {
     if(!ts.isExpressionStatement(statement)||!ts.isCallExpression(statement.expression))continue;
     const call=statement.expression,args=call.arguments;
     if(call.expression.getText(source)==='this.add'&&args[0]&&ts.isStringLiteral(args[0])&&args[0].text==='-message'&&args[1]&&ts.isStringLiteral(args[1]))(fieldStartMessages[id]||=[]).push(args[1].text);
    }
   }
   ts.forEachChild(node,starts);
  }starts(source);
 }
 if(!['abilities','moves','items'].includes(kind))continue;
 function visit(node){if(ts.isPropertyAssignment(node)&&ts.isObjectLiteralExpression(node.initializer)&&node.parent.parent?.name?.getText(source)===kind[0].toUpperCase()+kind.slice(1)){
  const literals=[];function strings(n){if(ts.isStringLiteral(n))literals.push(n.text);ts.forEachChild(n,strings);}strings(node.initializer);
  for(const field of fields)if(literals.includes(field.id))index[field.id][kind].push(node.name.getText(source).replace(/['"]/g,''));
 }ts.forEachChild(node,visit);}visit(source);
}
// Nature Power's mapping now lives in an explicitly shared helper; retain its direct references.
{
 const path='data/nature-power.ts',text=fs.readFileSync(path,'utf8'),source=ts.createSourceFile(path,text,ts.ScriptTarget.Latest,true),literals=[];
 function strings(n){if(ts.isStringLiteral(n))literals.push(n.text);ts.forEachChild(n,strings);}strings(source);
 for(const field of fields)if(literals.includes(field.id)&&!index[field.id].moves.includes('naturepower'))index[field.id].moves.push('naturepower');
}
const {CharacterMoveProfiles, getCharacterMoveFieldEffects} = require('../dist/data/reborn-character-moves');
for (const [move, profile] of Object.entries(CharacterMoveProfiles)) {
 for (const field of Object.keys(getCharacterMoveFieldEffects(profile))) {
  if (index[field] && !index[field].moves.includes(move)) index[field].moves.push(move);
 }
}
// Include imported data helpers, shared simulator rules and format setup in freshness evidence.
for(const field of ['volcanicterrain','dragonsdenterrain']) for(const ability of ['whitesmoke','smolderingshroud','constrictingheat']) {
 if(!index[field].abilities.includes(ability)) index[field].abilities.push(ability);
}
for(const field of ['volcanicterrain','dragonsdenterrain']) for(const move of Object.keys(require('../dist/data/field-cooling').FieldCoolingMoves)) {
 if(!index[field].moves.includes(move)) index[field].moves.push(move);
}
// Fallen Smile handles its shared terrain checks outside the individual ability hooks.
for (const field of ['burningterrain', 'volcanicterrain', 'superheatedterrain']) {
 for (const id of ['worldinashes', 'bloodstainedsmile', 'witchbeasttamer', 'merchantofdeath']) {
  if (!index[field].abilities.includes(id)) index[field].abilities.push(id);
 }
}
// Effects in shared helpers and stage checks are invisible to the literal scan.
function reference(field, kind, ...ids) {
 const list = index[field][kind];
 for (const id of ids) if (!list.includes(id)) list.push(id);
}
for (const field of require('../dist/data/audit-reworks-approved').relentlessHuntFields) {
 reference(field, 'abilities', 'relentlesshunt');
}
for (const field of ['ashenbeachterrain','psychicterrain','icyterrain','snowymountainterrain','coldeclipseterrain']) {
 reference(field, 'abilities', 'zenmode');
}
for (let stage=1;stage<=5;stage++) reference('flowergarden'+stage,'abilities','eternalflower');
reference('flowergarden1','abilities','flowergift','swarm');
reference('flowergarden1','moves','growth','rototiller','secretpower');
reference('flowergarden1','items','syntheticseed');
reference('flowergarden2','abilities','harvest','leafguard');
reference('flowergarden2','moves','ingrain');
reference('flowergarden3','abilities','flowerveil');
reference('flowergarden3','moves','floralhealing','sweetscent');
reference('flowergarden4','abilities','chlorophyll');
reference('flowergarden4','moves','ingrain');
reference('flowergarden5','moves','secretpower');
reference('newworldterrain','moves','gravity');
reference('starlightarenaterrain','moves','gravity');
reference('corrosivemistterrain','abilities','coldlogic');
reference('fairytaleterrain','abilities','auroradomain');
reference('glitchterrain','moves','hyperbeam');
reference('mirrorarenaterrain','moves','mirrorshot');
// Mountain also references components directly in its terrain callback.
for (const id of ['longreach', 'windpower', 'windrider', 'galewings', 'rockypayload']) {
 if (!index.mountainterrain.abilities.includes(id)) index.mountainterrain.abilities.push(id);
}
if (!index.mountainterrain.moves.includes('vorpalblade')) index.mountainterrain.moves.push('vorpalblade');
for(const [id,message] of Object.entries(require('../dist/data/field-messages').FieldArrivalMessages)) {
 (fieldStartMessages[id]||=[]).push(message);
}
for(const dir of ['data','sim','config']) for(const name of fs.readdirSync(dir).filter(n=>n.endsWith('.ts')).sort()){const path=dir+'/'+name;hash.update(path).update(fs.readFileSync(path));}
hash.update(fs.readFileSync('server/field-guide.ts'));
hash.update(fs.readFileSync('server/field-guide-transitions.ts'));
fs.writeFileSync('data/field-guide-index.json',JSON.stringify({fingerprint:hash.digest('hex'),fields:index,fieldStartMessages},null,2)+'\n');console.log('Indexed '+fields.length+' fields; only direct code references, no generated effect claims.');
