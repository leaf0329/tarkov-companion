import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import mapData from '@/data/maps.json';
import {
  createExtractDetails,
  createKeyRoomDetails,
  createSeasonDocumentDetails,
  createTransitDetails,
  getPointFloor,
  isPointOnSelectedFloor,
  type PointTranslate,
} from '@/features/maps/utils/mapPointDetails';
import type { MapExtract, MapTransit, TarkovMap } from '@/types/tarkov';
const messages = JSON.parse(readFileSync('app/locales/en.json', 'utf8')) as Record<string, unknown>;
const t: PointTranslate = (key, values = {}) => {
  const message = key
    .split('.')
    .reduce<unknown>((value, part) => (value as Record<string, unknown>)?.[part], messages);
  return String(message ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));
};
const reserve = { id: 'reserve', name: 'Reserve', ...mapData.reserve } as TarkovMap;
const customs = { id: 'customs', name: 'Customs', ...mapData.customs } as TarkovMap;
const labs = { id: 'labs', name: 'Labs', ...mapData.lab } as unknown as TarkovMap;
const icebreaker = { id: 'icebreaker', name: 'Icebreaker', ...mapData.icebreaker } as unknown as TarkovMap;
describe('map point floor and extraction details', () => {
  it('shows a transit destination, its underground floor and readable conditions as text', () => {
    const transit: MapTransit = {
      id: '5',
      description: 'STR_TRANSIT_5_DESC',
      map: 'dark-lab',
      position: { x: 200, y: -7.38, z: 82.4 },
      conditions: 'Bring <img src=x> key',
    };
    const popup = createTransitDetails(
      { id: 'streets', name: 'Streets', ...mapData.streetsoftarkov } as TarkovMap,
      transit,
      'Dark Labs',
      t
    );
    expect(popup.dataset.transitId).toBe('5');
    expect(popup.textContent).toContain('Transit to Dark Labs');
    expect(popup.textContent).toContain('Underground');
    expect(popup.textContent).toContain('Bring <img src=x> key');
    expect(popup.querySelector('img')).toBeNull();
    expect(popup.textContent).not.toContain('STR_TRANSIT');
  });
  it.each(['FAC_TRANSIT_14_COND', 'tr_lighthouse_icebreaker_cond', undefined])(
    'does not display unresolved transit localization keys or claim unrestricted access: %s',
    (conditions) => {
      const popup = createTransitDetails(
        customs,
        {
          id: 'special',
          description: 'tr_woods_eol_01_DESC',
          map: 'missing',
          position: { x: 0, y: 0, z: 0 },
          conditions,
        },
        undefined,
        t
      );
      expect(popup.textContent).toContain('destination not recorded');
      expect(popup.textContent).toContain('in-game transit prompt');
      expect(popup.textContent).not.toMatch(/_TRANSIT_|_cond|_DESC/);
      if (conditions) expect(popup.textContent).toContain('additional conditions');
    }
  );
  it('uses the building footprint as well as height, and leaves elevated outdoor terrain on the base layer', () => {
    expect(getPointFloor(customs, { x: 200, y: 6, z: 160 })).toBe('3rd Floor');
    expect(getPointFloor(customs, { x: 200, y: 6, z: -400 })).toBe('Ground_Level');
    expect(getPointFloor(reserve, { x: -121.48, y: -17, z: 172.25 })).toBe('Bunkers');
    expect(getPointFloor(reserve, { x: -9.24, y: 20.93, z: 208.43 })).toBe('Ground_Level');
  });
  it('matches Labs basement and upper-level exits to the tile layers', () => {
    expect(getPointFloor(labs, { x: -111.79, y: 5.38, z: -408.55 })).toBe('Second Level');
    expect(getPointFloor(labs, { x: -112.3, y: -3.11, z: -344.04 })).toBe('Technical');
    expect(isPointOnSelectedFloor(labs, { x: -111.79, y: 5.38, z: -408.55 }, 'Second_Level')).toBe(
      true
    );
    expect(isPointOnSelectedFloor(labs, { x: -111.79, y: 5.38, z: -408.55 }, 'Technical')).toBe(
      false
    );
  });
  it('keeps a combined SVG base layer usable for building floors omitted from its selector', () => {
    const point = { x: -110, y: -2, z: 50 };
    expect(getPointFloor(reserve, point)).toBe('2nd Floor');
    expect(isPointOnSelectedFloor(reserve, point, 'Ground_Level')).toBe(true);
    expect(isPointOnSelectedFloor(reserve, point, 'Bunkers')).toBe(false);
  });
  it('shows the clicked D-2 exit conditions and underground floor', () => {
    const extract: MapExtract = {
      id: 'b166214093a289801ff6e25389caabe8c83792a5',
      name: 'D-2',
      faction: 'pmc',
      position: { x: -121.48, y: -17, z: 172.25 },
    };
    const popup = createExtractDetails(reserve, extract, extract.name, () => undefined, t);
    expect(popup.dataset.extractId).toBe(extract.id);
    expect(popup.textContent).toContain('Underground bunkers');
    expect(popup.textContent).toContain('Turn on power in the underground command bunker');
    expect(popup.textContent).toContain('PMC');
  });
  it('preserves item counts, switch requirements and localized co-op requirements without parsing them as HTML', () => {
    const extract: MapExtract = {
      id: 'co-op',
      name: '合作撤离点',
      faction: 'shared',
      position: { x: 200, y: 6, z: -400 },
      switches: ['power'],
      transferItem: { item: 'money', count: 20000 },
    };
    const map = { ...customs, switches: [{ id: 'power', name: '<img src=x>' }] };
    const popup = createExtractDetails(map, extract, '<img src=x>', () => 'Roubles', t);
    expect(popup.textContent).toContain('Roubles × 20000');
    expect(popup.textContent).toContain('Activate: <img src=x>');
    expect(popup.textContent).toContain('one PMC and one Scav');
    expect(popup.querySelector('img')).toBeNull();
  });
  it('does not turn missing conditions or floor data into a claim of unrestricted extraction', () => {
    const popup = createExtractDetails(
      { id: 'unknown', name: 'Unknown' },
      { id: 'unknown', name: 'Unknown exit' },
      'Unknown exit',
      () => undefined,
      t
    );
    expect(popup.textContent).toContain('Additional restrictions are not recorded');
    expect(popup.textContent).toContain('Floor not recorded');
  });
  it('shows the clicked key-room key, floor and power requirement', () => {
    const popup = createKeyRoomDetails(
      customs,
      {
        id: 'door-3',
        lockType: 'door',
        key: 'dorm-3',
        needsPower: true,
        position: { x: 200, y: 6, z: 160 },
      },
      () => 'Dorm room key',
      t
    );
    expect(popup.dataset.lockId).toBe('door-3');
    expect(popup.textContent).toContain('Dorm room key');
    expect(popup.textContent).toContain('Third floor');
    expect(popup.textContent).toContain('Power must be switched on');
  });
  it('resolves Icebreaker 13-deck lock heights and Patch 1.4 UN vehicle / Povodyr extract rules', () => {
    expect(getPointFloor(icebreaker, { x: 0, y: 35.64, z: 0 })).toBe("Officers' Deck (6)");
    expect(getPointFloor(icebreaker, { x: 0, y: 19.46, z: 0 })).toBe('Infirmary (0)');
    expect(getPointFloor(icebreaker, { x: 0, y: 16.76, z: 0 })).toBe('Storage/Security (-1)');
    expect(isPointOnSelectedFloor(icebreaker, { x: 0, y: 35.64, z: 0 }, "Officers' Deck (6)")).toBe(
      true
    );
    const unVex = createExtractDetails(
      customs,
      {
        id: '19695d05e08b49ce810d916a6047901797f2ae95',
        name: 'UN Dorms V-Ex',
        faction: 'pmc',
        position: { x: 181.08, y: -0.71, z: 213.25 },
      },
      'UN Dorms V-Ex',
      () => undefined,
      t
    );
    expect(unVex.textContent).toContain('UNTAR vehicle exit');
    const povodyr = createExtractDetails(
      { id: '6abfb97d7cf98258c40ebf11', name: 'End of the Line' },
      {
        id: 'e7b016f0303429f8c294783ac74c5eb8c4ef0010',
        name: "Povodyr's Path",
        faction: 'pmc',
        transferItem: { item: '6b1054ec890e372afd0ae56f', count: 1 },
        position: { x: 7.13, y: 26.49, z: 18.31 },
      },
      "Povodyr's Path",
      (id) => (id === '6b1054ec890e372afd0ae56f' ? "Povodyr's map" : undefined),
      t
    );
    expect(povodyr.textContent).toContain("Povodyr's map × 1");
  });
  it('renders Season 2 confirmed and Season 1 legacy document details with status and hints as plain text', () => {
    const factory = { id: '55f2d3fd4bdc2d5f408b4567', name: 'Factory', ...mapData.factory } as TarkovMap;
    const popup = createSeasonDocumentDetails(
      factory,
      {
        id: 'factory-s2-3',
        position: { x: 13.221, y: 1.408, z: 38.554 },
        documentIds: ['6aede7f6c40bc141ae6e05f8', '6aede7f52510c33996f99bd6'],
        status: 's2_overlap',
        tier: 'confirmed',
        note: 'Office 1F desk drawer <img src=x>',
        documents: [
          { key: 'blueprints', id: '6aede7f6c40bc141ae6e05f8', color: '#22d3ee' },
          { key: 'project', id: '6aede7f52510c33996f99bd6', color: '#fb923c' },
        ],
        source: {
          label: 'Tarkov Docs Map + tarkov.dev',
          url: 'https://tarkovdocsmap.com/',
          checkedAt: '2026-12-27',
        },
      },
      t
    );
    expect(popup.textContent).toContain('Season 2 documents');
    expect(popup.textContent).toContain('Blueprints and technical documentation');
    expect(popup.textContent).toContain('Project documentation');
    expect(popup.textContent).toContain('Season 2 verified (overlaps Season 1)');
    expect(popup.textContent).toContain('Location hint');
    expect(popup.textContent).toContain('Office 1F desk drawer <img src=x>');
    expect(popup.textContent).toContain('2026-12-27');
    expect(popup.querySelector('img')).toBeNull();
    const legacy = createSeasonDocumentDetails(
      factory,
      {
        id: 'factory-s1-5',
        position: { x: 73.711, y: 0.601, z: -34.377 },
        documentIds: ['6aede7f6c40bc141ae6e05f8'],
        status: 's1_legacy',
        tier: 'legacy',
        documents: [{ key: 'blueprints', id: '6aede7f6c40bc141ae6e05f8', color: '#22d3ee' }],
        source: {
          label: 'TarkovTracker / tarkov.dev',
          url: 'https://tarkovtracker.org/',
          checkedAt: '2026-11-23',
        },
      },
      t
    );
    expect(legacy.textContent).toContain('Season 1 official reference');
    expect(legacy.textContent).toContain('2026-11-23');
  });
});
