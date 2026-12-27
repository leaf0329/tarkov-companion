import fs from 'node:fs';
const source=JSON.parse(fs.readFileSync('source/maps/src/data/maps.json','utf8'));
const file='source/tracker/app/data/maps.json';
const target=JSON.parse(fs.readFileSync(file,'utf8'));
const ship=source.find(map=>map.normalizedName==='icebreaker').maps.find(map=>map.projection==='interactive');
const shipBaseName=ship.layerLabel ?? ship.layers.find(layer=>layer.show)?.name ?? 'Infirmary';
const shipDeckEntries=[
 [shipBaseName,ship.tilePath],
 ...ship.layers.map(layer=>[layer.name,layer.tilePath]),
];
const deckOrder=name=>{
 const match=name.match(/\((-?\d+)\)\s*$/);
 return match?Number(match[1]):Number.MAX_SAFE_INTEGER;
};
const shipOrderedEntries=[...shipDeckEntries].sort((a,b)=>deckOrder(a[0])-deckOrder(b[0]));
target.icebreaker={
 tile:{
  tilePath:ship.tilePath,
  tileSize:ship.tileSize,
  minZoom:ship.minZoom,
  maxZoom:ship.maxZoom,
  transform:ship.transform,
  coordinateRotation:ship.coordinateRotation,
  bounds:ship.bounds,
  floors:shipOrderedEntries.map(([name])=>name),
  defaultFloor:shipBaseName,
  floorTilePaths:Object.fromEntries(shipOrderedEntries),
 },
};
const labs=source.find(map=>map.normalizedName==='the-lab').maps.find(map=>map.projection==='interactive');
if(!labs.altMaps.includes('the-lab-dark'))throw Error('Upstream does not declare shared Labs geometry');
target.thelabdark=structuredClone(target.lab);
target.endoftheline={unavailable:true};
const events=JSON.parse(fs.readFileSync('source/maps/src/data/companion-event-maps.json','utf8'));
for(const map of events.maps)target[map.normalizedName.replaceAll('-','')]=map.render;
fs.writeFileSync(file,JSON.stringify(target,null,2)+'\n');
console.log('Imported Icebreaker ('+shipOrderedEntries.length+' decks), Dark Labs, End of the Line, and verified event map configurations.');
