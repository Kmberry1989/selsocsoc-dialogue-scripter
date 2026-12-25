const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const source=html.match(/<script>\s*\(function\(\)\{([\s\S]*?)\}\)\(\);\s*<\/script>/)[1];
const controls=new Map();
function $(id){if(!controls.has(id))controls.set(id,{textContent:'',innerHTML:'',disabled:false,hidden:false,removeAttribute(){},querySelectorAll(){return []}});return controls.get(id)}
const sandbox=vm.createContext({$,toast(){},openModal(){},faceUrlFor(){return null},esc(s){return String(s)},console});
const between=(first,last)=>source.slice(source.indexOf(first),source.indexOf(last));
vm.runInContext(between('  var emoticonMap','  var initialData')+
  between('  function inspectPack','  function validate')+
  between('  function prepareImport','  function importFile')+
  between('  function openPreview','  function toast')+
  'var previewNodeId="",previewHistory=[],previewEnded=false,scene;function currentScene(){return scene}',sandbox);
const node=(id,next='',choices=[])=>({id,next,choices,speaker:'Gideon',line:'Hello :)',advance:choices.length?'choice':'tap'});
const scene={id:'qa',title:'QA',nodes:[node('start','default',[{label:'Jump',next:'jump'},{label:'End',next:''}]),node('default','default'),node('jump')]};
sandbox.scene=scene;
vm.runInContext('var characters=[];'+between('  var initialData','  var data='),sandbox);
assert.equal(sandbox.inspectPack(sandbox.initialData).errors.length,0);
vm.runInContext('var manifestNames=["New Neighbor"];'+between('  function speakerOptions','  function nodeTargets'),sandbox);
assert.deepEqual(Array.from(sandbox.speakerOptions({characters:['Imported Character']},'Custom Speaker')),['New Neighbor','Imported Character','Custom Speaker']);
assert.match(sandbox.optionList(['New Neighbor'],'Custom Speaker'),/selected>Custom Speaker/);
const result=sandbox.inspectPack({scenes:[scene]});
assert.equal(result.errors.length,0);
assert.match(result.warnings.join(' '),/unreachable beats: default/);
sandbox.openPreview();
assert.equal($('previewNext').disabled,true);
assert.equal($('previewLine').textContent,'Hello');
sandbox.previewFollow('jump');
assert.equal(sandbox.previewNodeId,'jump');
sandbox.previewStep(1);
assert.equal($('previewSpeaker').textContent,'Scene complete');
sandbox.previewStep(-1);
assert.equal(sandbox.previewNodeId,'jump');
sandbox.previewStep(-1);
assert.equal(sandbox.previewNodeId,'start');
sandbox.previewFollow('');
assert.equal($('previewSpeaker').textContent,'Scene complete');
sandbox.openPreview();
sandbox.previewFollow('missing');
assert.equal($('previewSpeaker').textContent,'Broken branch');
scene.nodes[0].choices.push({label:'Broken',next:'missing'});
assert.match(sandbox.inspectPack({scenes:[scene]}).errors.join(' '),/missing choice 3 destination missing/);
assert.throws(()=>sandbox.prepareImport({scenes:[scene,scene]}),/Duplicate or invalid scene ID/);
assert.throws(()=>sandbox.prepareImport({scenes:[{...scene,nodes:[node('same'),node('same')]}]}),/Duplicate or invalid beat ID/);
assert.throws(()=>sandbox.prepareImport({scenes:[{...scene,nodes:[node('constructor')]}]}),/invalid beat ID/);
const cycle={id:'cycle',nodes:[node('start','loop'),node('loop','loop')]};
assert.match(sandbox.inspectPack({scenes:[cycle]}).warnings.join(' '),/no route to an ending from start, loop/);
const fixture=JSON.parse(JSON.stringify({scenes:[scene]}));fixture.extra='retain';fixture.scenes[0].nodes[0].customField={foo:1};
const prepared=sandbox.prepareImport(fixture);
assert.equal(prepared.extra,'retain');
assert.equal(prepared.scenes[0].nodes[0].customField.foo,1);
assert.equal(prepared.scenes[0].nodes[0].line,'Hello :)');
console.log('PASS: graph validation, actual preview handlers, history, branch termination, malformed-ID import rejection, preserving authored data, unreachable and cycle warnings');
for(const version of [undefined,1,'1'])assert.equal(sandbox.prepareImport({version,scenes:[structuredClone(scene)]}).version,1);
for(const version of [0,2,null,'future'])assert.throws(()=>sandbox.prepareImport({version,scenes:[structuredClone(scene)]}),/Unsupported dialogue version/);
