import { describe, expect, it } from 'vitest';
import mapsData from '@/data/maps.json';
describe('maps static data', () => {
  it('keeps reserve floor controls aligned with the shared SVG', () => {
    expect(mapsData.reserve.svg).toMatchObject({
      floors: ['Bunkers', 'Ground_Level'],
      stackFloors: false,
    });
  });
  it('exposes terminal as a multi-floor SVG map', () => {
    expect(mapsData.terminal.svg).toMatchObject({
      floors: ['Ground_Level', '2nd Floor'],
      defaultFloor: 'Ground_Level',
    });
  });
  it('exposes recalibrated 13-deck icebreaker tiles and registers end of the line as unavailable', () => {
    expect(mapsData.icebreaker.tile.floors).toHaveLength(13);
    expect(mapsData.icebreaker.tile.floors[0]).toBe('Engine Room (-3)');
    expect(mapsData.icebreaker.tile.floors.at(-1)).toBe('Bridge Roof (9)');
    expect(mapsData.icebreaker.tile.defaultFloor).toBe('Infirmary (0)');
    expect(mapsData.icebreaker.tile.tilePath).toBe(
      'https://maps.tarkov.dev/icebreaker/0_infirmary/{z}/{x}/{y}.png'
    );
    expect(mapsData.endoftheline).toEqual({ unavailable: true });
  });
});
