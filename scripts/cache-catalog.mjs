import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {applyScreenshotTaskSupplements} from './screenshot-task-supplements.mjs';
import {applyTaskCatalogSupplements} from './task-catalog-supplements.mjs';
const endpoints=['bootstrap','tasks-core','tasks-objectives','tasks-rewards','hideout','items-lite','map-spawns','editions','prestige'];
const folder=path.resolve('data/catalog');fs.mkdirSync(folder,{recursive:true});
function fetchJson(name,tmpFile){
 const url='https://tarkovtracker.org/api/tarkov/'+name+'?lang=zh&gameMode=pve';
 return new Promise((resolve,reject)=>{
  const child=spawn('curl.exe',['--silent','--show-error','--fail','--location','--compressed','--connect-timeout','8','--max-time','60','--retry','2','--output',tmpFile,url],{windowsHide:true,stdio:['ignore','ignore','pipe']});
  let error='';child.stderr.on('data',chunk=>error+=chunk);child.on('exit',code=>code===0?resolve(url):reject(Error(name+': '+error.trim())));
 });
}
function resolveLocalizedString(value,strings){
 if(typeof value!=='string'||!value.startsWith('@tt:'))return value;
 if(Object.hasOwn(strings,value))return strings[value];
 if(value.startsWith('@tt:pve:')){
  const fallback='@tt:regular:'+value.slice(8);
  if(Object.hasOwn(strings,fallback))return strings[fallback];
 }
 return value;
}
function hydrateStrings(value,strings,unresolved){
 if(typeof value==='string'){
  const resolved=resolveLocalizedString(value,strings);
  if(typeof resolved==='string'&&resolved.startsWith('@tt:'))unresolved.add(resolved);
  return resolved;
 }
 if(Array.isArray(value))return value.map(item=>hydrateStrings(item,strings,unresolved));
 if(value&&typeof value==='object'){
  const result={};
  for(const [key,item] of Object.entries(value))result[key]=hydrateStrings(item,strings,unresolved);
  return result;
 }
 return value;
}
async function loadStrings(){
 const tmpFile=path.join(folder,'strings.json.tmp');
 const url=await fetchJson('strings',tmpFile);
 try{
  const payload=JSON.parse(fs.readFileSync(tmpFile,'utf8'));
  const strings=payload?.data?.strings&&typeof payload.data.strings==='object'?payload.data.strings:{};
  return {url,strings,overlay:payload?.dataOverlay?.version,count:Object.keys(strings).length};
 }finally{
  fs.rmSync(tmpFile,{force:true});
 }
}
async function download(name,strings){
 const target=path.join(folder,name+'.json');
 const tmpFile=target+'.tmp';
 const url=await fetchJson(name,tmpFile);
 const raw=JSON.parse(fs.readFileSync(tmpFile,'utf8'));
 if(!raw.data)throw Error(name+': invalid metadata response');
 const unresolved=new Set();
 const data=hydrateStrings(raw,strings,unresolved);
 if(unresolved.size>0)throw Error(name+': unresolved localization tokens ('+unresolved.size+'): '+[...unresolved].slice(0,3).join(', '));
 if(Array.isArray(data.data.tasks))data.data.tasks=data.data.tasks.filter(task=>!task.id.startsWith('placeholder_'));
 const verified=applyTaskCatalogSupplements(data,name,folder);
 const merged=applyScreenshotTaskSupplements(verified,name,folder);
 fs.writeFileSync(tmpFile,JSON.stringify(merged));
 if(name==='tasks-core'){
  const maps=merged.data.maps;
  if(!Array.isArray(maps)||!maps.every(map=>typeof map.id==='string'&&typeof map.nameId==='string'))throw Error('tasks-core: invalid monitor map catalog');
  const mapsFile=path.resolve('data/maps.json');
  fs.writeFileSync(mapsFile+'.tmp',JSON.stringify({data:{maps:Object.fromEntries(maps.map(map=>[map.id,map]))}}));
  fs.renameSync(mapsFile+'.tmp',mapsFile);
 }
 fs.renameSync(tmpFile,target);
 return {name,language:'zh',url,fetchedAt:new Date().toISOString(),bytes:fs.statSync(target).size,...(merged.dataOverlay?.version?{overlay:merged.dataOverlay.version}:{})};
}
const stringTable=await loadStrings();
const reports=[];
for(let offset=0;offset<endpoints.length;offset+=3){
 const batch=await Promise.allSettled(endpoints.slice(offset,offset+3).map(name=>download(name,stringTable.strings)));
 for(const result of batch){if(result.status==='fulfilled'){reports.push(result.value);console.log(result.value.name+': cached');}else{console.error(result.reason.message);process.exitCode=1;}}
}
const supplementFile=path.join(folder,'verified-pve-task-supplements.json');
const supplementMeta=fs.existsSync(supplementFile)?JSON.parse(fs.readFileSync(supplementFile,'utf8')):null;
const latestOverlay=reports.find(record=>record.overlay)?.overlay ?? stringTable.overlay;
const sources={
 scope:'public game metadata only; no player progress or account identifiers sent',
 checkedAt:new Date().toISOString().slice(0,10),
 stringHydration:{url:stringTable.url,entries:stringTable.count,...(stringTable.overlay?{overlay:stringTable.overlay}:{})},
 records:reports,
 excluded:'Unverified placeholder_* rows, standalone Arena chores, and Shifting Balance temporary quests are not imported as permanent quests. Seasonal guides retain their own verification dates.',
 ...(supplementMeta?{taskSupplement:{name:'verified-pve-task-supplements',verifiedAt:supplementMeta.verifiedAt,upstreamCompared:latestOverlay?'TarkovTracker overlay '+latestOverlay:'TarkovTracker live',addedRealTaskIds:supplementMeta.tasks.filter(task=>!supplementMeta.replaceTaskIds.includes(task.id)).length,correctedExistingTaskIds:supplementMeta.replaceTaskIds.length,source:'https://www.eftarkov.com/task-tree',details:'verified-pve-task-supplements.json',note:'Existing upstream real records are retained when available; no live player data was sent to any source.'}}:{})
};
fs.writeFileSync(path.join(folder,'sources.json'),JSON.stringify(sources,null,2)+'\n');
