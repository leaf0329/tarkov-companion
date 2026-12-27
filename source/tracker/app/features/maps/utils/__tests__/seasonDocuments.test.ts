import { describe, expect, it } from 'vitest';
import definitions from '@/data/companionSeasonDocuments.json';
import mapData from '@/data/maps.json';
import {
  getMapSeasonDocumentTypes,
  getSeasonDocumentPoints,
} from '@/features/maps/utils/seasonDocuments';
import type { TarkovMap } from '@/types/tarkov';
const factory = {
  id: '55f2d3fd4bdc2d5f408b4567',
  name: 'Factory',
  ...mapData.factory,
} as TarkovMap;
const season2Maps = [
  factory,
  { id: '56f40101d2720b2a4d8b45d6', name: 'Customs', ...mapData.customs } as TarkovMap,
  { id: '5704e3c2d2720bac5b8b4567', name: 'Woods', ...mapData.woods } as TarkovMap,
  { id: '5704e4dad2720bb55b8b4567', name: 'Lighthouse', ...mapData.lighthouse } as unknown as TarkovMap,
  { id: '5704e554d2720bac5b8b456e', name: 'Shoreline', ...mapData.shoreline } as TarkovMap,
  { id: '5704e5fad2720bc05b8b4567', name: 'Reserve', ...mapData.reserve } as TarkovMap,
  { id: '5714dbc024597771384a510d', name: 'Interchange', ...mapData.interchange } as unknown as TarkovMap,
  { id: '5714dc692459777137212e12', name: 'Streets', ...mapData.streetsoftarkov } as TarkovMap,
  { id: '5b0fc42d86f7744a585f9105', name: 'The Lab', ...mapData.lab } as unknown as TarkovMap,
  { id: '653e6760052c01c1c805532f', name: 'Ground Zero', ...mapData.groundzero } as TarkovMap,
  { id: '6733700029c367a3d40b02af', name: 'The Labyrinth', ...mapData.labyrinth } as unknown as TarkovMap,
];
describe('Season 2 document positions', () => {
  it('assigns every Season 2 and legacy reference position across all 11 maps to exactly one selectable floor', () => {
    expect(definitions.maps).toHaveLength(season2Maps.length);
    let confirmed = 0;
    let legacy = 0;
    for (const map of season2Maps) {
      const config = typeof map.svg === 'object' ? map.svg : map.tile!;
      const floors = config.floors?.length ? config.floors : [config.defaultFloor ?? ''];
      const points = floors.flatMap((floor) => getSeasonDocumentPoints(map, floor));
      const source = definitions.maps.find((entry) => entry.mapIds.includes(map.id))!;
      expect(points).toHaveLength(source.spawns.length);
      expect(new Set(points.map((point) => point.id)).size).toBe(points.length);
      for (const point of points) {
        expect(point.documents).toHaveLength(point.documentIds.length);
        if (point.tier === 'confirmed') {
          confirmed++;
          expect(point.note?.trim().length).toBeGreaterThan(0);
          expect(point.source.checkedAt).toBe('2026-12-27');
        } else {
          legacy++;
          expect(point.status).toBe('s1_legacy');
          expect(point.source.checkedAt).toBe('2026-11-23');
        }
      }
    }
    expect(confirmed).toBe(85);
    expect(legacy).toBe(294);
  });
  it('shows shared positions once when day/night or Ground Zero 21+ map IDs are merged', () => {
    const floor = 'Ground_Floor';
    const ordinary = getSeasonDocumentPoints(factory, floor).map((point) => point.id);
    const merged = getSeasonDocumentPoints(
      { ...factory, mergedIds: ['59fc81d786f774390775787e'] },
      floor
    );
    const night = getSeasonDocumentPoints({ ...factory, id: '59fc81d786f774390775787e' }, floor);
    expect(merged.map((point) => point.id)).toEqual(ordinary);
    expect(night.map((point) => point.id)).toEqual(ordinary);
    const gz = season2Maps.find((m) => m.id === '653e6760052c01c1c805532f')!;
    const gz21 = getSeasonDocumentPoints({ ...gz, id: '65b8d6f5cdde2479cb2a3125' }, '2nd Floor');
    expect(gz21.map((point) => point.id)).toEqual(
      getSeasonDocumentPoints(gz, '2nd Floor').map((point) => point.id)
    );
  });
  it('retains multiple document types at shared reference positions and excludes unverified maps', () => {
    const points = mapData.factory.svg.floors.flatMap((floor) =>
      getSeasonDocumentPoints(factory, floor)
    );
    const shared = points.find((point) => point.documentIds.length > 1)!;
    expect(shared.documents.map((document) => document.id)).toEqual(shared.documentIds);
    expect(new Set(shared.documents.map((document) => document.color)).size).toBe(
      shared.documents.length
    );
    expect(getMapSeasonDocumentTypes(factory).map((document) => document.id)).toEqual(
      expect.arrayContaining(shared.documentIds)
    );
    for (const unverified of [
      { ...factory, id: '6a8dd1325e15a5ea2e010820' },
      { id: '6abfb97d7cf98258c40ebf11', name: 'End of the Line' } as TarkovMap,
      { id: '6894a8bb6f30e274c005375d', name: 'Icebreaker', ...mapData.icebreaker } as unknown as TarkovMap,
    ]) {
      expect(getSeasonDocumentPoints(unverified, 'Ground_Floor')).toEqual([]);
      expect(getMapSeasonDocumentTypes(unverified)).toEqual([]);
    }
  });
});
