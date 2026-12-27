import extractRules from '@/data/companionExtractRequirements.json';
import floorData from '@/data/companionLandmarks.json';
import seasonDocumentData from '@/data/companionSeasonDocuments.json';
import { isCoopExtract } from '@/features/maps/composables/useLeafletMapControls';
import type { CultistCircle } from '@/features/maps/utils/cultistAreas';
import type { SeasonDocumentPoint } from '@/features/maps/utils/seasonDocuments';
import type { MapExtract, MapLock, MapPosition, MapTransit, TarkovMap } from '@/types/tarkov';
interface FloorExtent {
  height: number[];
  bounds?: Array<[number[], number[], string?]>;
}
interface FloorDefinition {
  regions: Record<string, FloorExtent[]>;
}
export type PointTranslate = (key: string, values?: Record<string, string | number>) => string;
export type ItemNameLookup = (id: string) => string | undefined;
const definitions = floorData as unknown as Record<string, FloorDefinition>;
const rules = extractRules.extracts as Record<string, string[]>;
const floorToken = (floor?: string) => (floor ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const floorNames: Record<string, string> = {
  groundlevel: 'ground',
  groundfloor: 'ground',
  firstlevel: 'first',
  '2ndfloor': 'second',
  secondlevel: 'second',
  '3rdfloor': 'third',
  '4thfloor': 'fourth',
  '5thfloor': 'fifth',
  bunkers: 'bunkers',
  underground: 'underground',
  tunnels: 'tunnels',
  technical: 'technical',
  garage: 'garage',
  engineroom3: 'icebreaker_engine',
  fuelpumps2: 'icebreaker_fuel',
  storagesecurity1: 'icebreaker_storage',
  infirmary0: 'icebreaker_infirmary',
  helipad1: 'icebreaker_helipad',
  gymcanteen2: 'icebreaker_gym',
  archives3: 'icebreaker_archives',
  conferenceroom4: 'icebreaker_conference',
  cabins5: 'icebreaker_cabins',
  officersdeck6: 'icebreaker_officers',
  stairsblocked7: 'icebreaker_stairs',
  bridge8: 'icebreaker_bridge',
  bridgeroof9: 'icebreaker_bridge_roof',
};
function getMapConfig(map: TarkovMap) {
  return typeof map.svg === 'object' ? map.svg : map.tile;
}
function getDefinition(map: TarkovMap): FloorDefinition | undefined {
  const asset = typeof map.svg === 'object' ? map.svg.file : map.tile?.tilePath;
  return asset ? definitions[asset] : undefined;
}
function inHeight(y: number, range: number[]): boolean {
  return y >= range[0]! && y < range[1]!;
}
function inRectangle(point: MapPosition, bounds: [number[], number[], string?]): boolean {
  const [a, b] = bounds;
  const axes: Array<[number, number, number]> = [
    [point.x, a[0]!, b[0]!],
    [point.z, a[1]!, b[1]!],
  ];
  return axes.every(
    ([value, start, end]) => value >= Math.min(start, end) && value <= Math.max(start, end)
  );
}
function inExtent(point: MapPosition, extent: FloorExtent): boolean {
  if (!inHeight(point.y, extent.height)) return false;
  return !extent.bounds?.length || extent.bounds.some((bounds) => inRectangle(point, bounds));
}
export function getPointFloor(map: TarkovMap, point: MapPosition): string | undefined {
  const config = getMapConfig(map);
  const definition = getDefinition(map);
  if (!config || !definition) return undefined;
  // Upper floors overlap the broad ground range, and some buildings have their own height bands.
  const region = Object.entries(definition.regions)
    .reverse()
    .find(([, extents]) => extents.some((extent) => inExtent(point, extent)));
  if (region) return region[0];
  // Outdoor terrain can be higher than an indoor floor's range without belonging to that floor.
  return config.defaultFloor;
}
export function isPointOnSelectedFloor(
  map: TarkovMap,
  point: MapPosition,
  selected: string
): boolean {
  const config = getMapConfig(map);
  if (!config) return false;
  const actual = getPointFloor(map, point);
  const visibleFloor = config.floors?.find((floor) => floorToken(floor) === floorToken(actual));
  // Some SVGs combine every above-ground building floor into a single base layer.
  return floorToken(visibleFloor ?? config.defaultFloor) === floorToken(selected);
}
export function getPointFloorLabel(
  map: TarkovMap,
  point: MapPosition | undefined,
  t: PointTranslate
): string {
  const floor = point ? getPointFloor(map, point) : undefined;
  if (!floor) return t('companion.floor_unknown');
  const name = floorNames[floorToken(floor)];
  return name ? t(`companion.floor_names.${name}`) : floor.replace(/_/g, ' ');
}
function getActivationConditions(map: TarkovMap, extract: MapExtract, t: PointTranslate): string[] {
  return (extract.switches ?? []).map((id) => {
    const name =
      map.switches?.find((sw) => sw.id === id)?.name ?? t('companion.activation_unknown');
    return t('companion.activation_required', { name });
  });
}
function getTransferConditions(
  extract: MapExtract,
  itemName: ItemNameLookup,
  t: PointTranslate
): string[] {
  const required = extract.transferItem;
  if (!required) return [];
  const name = itemName(required.item) ?? t('companion.item_unknown');
  return [t('companion.extract_item_required', { name, count: required.count })];
}
export function getExtractConditions(
  map: TarkovMap,
  extract: MapExtract,
  itemName: ItemNameLookup,
  t: PointTranslate
): string[] {
  const conditions = (rules[extract.id] ?? []).map((rule) => t(`companion.extract_rules.${rule}`));
  conditions.push(
    ...getActivationConditions(map, extract, t),
    ...getTransferConditions(extract, itemName, t)
  );
  if (isCoopExtract(extract)) conditions.push(t('companion.extract_rules.coop'));
  return conditions.length ? [...new Set(conditions)] : [t('companion.extract_conditions_unknown')];
}
function row(parent: HTMLElement, label: string, value: string): void {
  const element = document.createElement('p');
  element.className = 'm-0! mb-2! text-xs! leading-relaxed';
  element.textContent = label ? label + '：' + value : value;
  parent.appendChild(element);
}
function content(title: string): HTMLElement {
  const element = document.createElement('section');
  element.className = 'min-w-44 text-surface-100!';
  const heading = document.createElement('strong');
  heading.className = 'mb-3 block pr-4 text-sm';
  heading.textContent = title;
  element.appendChild(heading);
  return element;
}
export function createExtractDetails(
  map: TarkovMap,
  extract: MapExtract,
  name: string,
  itemName: ItemNameLookup,
  t: PointTranslate
): HTMLElement {
  const element = content(name);
  element.dataset.testid = 'extract-details';
  element.dataset.extractId = extract.id;
  row(
    element,
    t('companion.extract_faction'),
    t(`companion.extract_factions.${extract.faction ?? 'unknown'}`)
  );
  row(element, t('companion.point_floor'), getPointFloorLabel(map, extract.position, t));
  const heading = document.createElement('strong');
  heading.className = 'mb-1 block text-xs';
  heading.textContent = t('companion.extract_conditions');
  element.appendChild(heading);
  const list = document.createElement('ul');
  list.className = 'm-0! space-y-1 pl-4 text-xs';
  for (const condition of getExtractConditions(map, extract, itemName, t)) {
    const item = document.createElement('li');
    item.textContent = condition;
    list.appendChild(item);
  }
  element.appendChild(list);
  row(element, '', t('companion.extract_availability'));
  return element;
}
export function createKeyRoomDetails(
  map: TarkovMap,
  lock: MapLock,
  itemName: ItemNameLookup,
  t: PointTranslate
): HTMLElement {
  const name = itemName(lock.key) ?? t('companion.key_unknown');
  const element = content(t('companion.key_rooms'));
  element.dataset.testid = 'key-room-details';
  element.dataset.lockId = lock.id;
  row(element, t('companion.required_key'), name);
  row(element, t('companion.point_floor'), getPointFloorLabel(map, lock.position, t));
  if (lock.needsPower) row(element, t('companion.activation_label'), t('companion.power_required'));
  return element;
}
function isUntranslatedTransitText(text: string): boolean {
  return /(?:_TRANSIT_\d+_(?:DESC|COND)|^tr_\w+_(?:desc|cond)$)/i.test(text);
}
export function getTransitLabel(
  transit: MapTransit,
  destination: string | undefined,
  t: PointTranslate
): string {
  if (destination) return t('companion.transit_to', { name: destination });
  if (transit.description && !isUntranslatedTransitText(transit.description)) {
    return transit.description;
  }
  return t('companion.transit_unknown');
}
export function createTransitDetails(
  map: TarkovMap,
  transit: MapTransit,
  destination: string | undefined,
  t: PointTranslate
): HTMLElement {
  const element = content(getTransitLabel(transit, destination, t));
  element.dataset.testid = 'transit-details';
  element.dataset.transitId = transit.id;
  row(element, t('companion.point_floor'), getPointFloorLabel(map, transit.position, t));
  const condition = transit.conditions?.trim();
  const fallback = condition ? 'transit_conditions_unknown' : 'transit_availability';
  row(
    element,
    t('companion.transit_conditions'),
    condition && !isUntranslatedTransitText(condition) ? condition : t(`companion.${fallback}`)
  );
  return element;
}
export function createCultistDetails(circle: CultistCircle, t: PointTranslate): HTMLElement {
  const element = content(t('companion.cultist_locations.' + circle.area.location));
  element.dataset.testid = 'cultist-details';
  element.dataset.areaId = circle.area.id;
  row(element, t('companion.cultist_time_label'), '22:00–07:00');
  row(element, '', t('companion.cultist_reference'));
  if (circle.area.anyScavSpawn) row(element, '', t('companion.cultist_any_scav'));
  if (circle.singlePoint) row(element, '', t('companion.cultist_single_point'));
  row(element, t('companion.cultist_sources_date'), circle.area.sourceDate);
  const source = document.createElement('a');
  source.href = circle.area.source;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = t('companion.cultist_source');
  source.className = 'text-xs! text-sky-200!';
  element.appendChild(source);
  return element;
}
export function createSeasonDocumentDetails(map: TarkovMap, point: SeasonDocumentPoint, t: PointTranslate): HTMLElement {
  const element = content(t('companion.season_documents'));
  element.dataset.testid = 'season-document-details';
  element.dataset.spawnId = point.id;
  for (const fileType of point.documents) {
    const line = document.createElement('div');
    line.className = 'mb-2 flex items-center gap-2 text-sm';
    const dot = document.createElement('span');
    dot.className = 'h-2.5 w-2.5 shrink-0 rounded-full';
    dot.style.backgroundColor = fileType.color;
    line.append(dot, document.createTextNode(t('companion.season_document_types.' + fileType.key)));
    element.appendChild(line);
  }
  row(element, t('companion.point_floor'), getPointFloorLabel(map, point.position, t));
  row(
    element,
    t('companion.season_document_status'),
    t(`companion.season_document_statuses.${point.status}`)
  );
  if (point.note) row(element, t('companion.season_document_note'), point.note);
  if (point.documents.length > 1) row(element, '', t('companion.season_document_mixed'));
  row(element, '', t('companion.season_document_reference'));
  row(
    element,
    t('companion.season_document_checked'),
    point.source.checkedAt ?? seasonDocumentData.checkedAt
  );
  const source = document.createElement('a');
  source.href = point.source.url;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = t('companion.season_document_source') + ' · ' + point.source.label;
  source.className = 'text-xs! text-sky-200!';
  element.appendChild(source);
  return element;
}
