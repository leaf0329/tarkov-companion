import {
  createSeasonDocumentDetails,
  type PointTranslate,
} from '@/features/maps/utils/mapPointDetails';
import { bindMapPointPopup } from '@/features/maps/utils/mapPointPopup';
import {
  getSeasonDocumentPoints,
  type SeasonDocumentPoint,
  type SeasonDocumentType,
} from '@/features/maps/utils/seasonDocuments';
import { gameToLatLng } from '@/utils/mapCoordinates';
import type { TarkovMap } from '@/types/tarkov';
import type L from 'leaflet';
function conicGradient(documents: SeasonDocumentType[]): string {
  return (
    'conic-gradient(' +
    documents
      .map(
        (document, index) =>
          document.color +
          ' ' +
          (index / documents.length) * 100 +
          '% ' +
          ((index + 1) / documents.length) * 100 +
          '%'
      )
      .join(',') +
    ')'
  );
}
function documentDot(point: SeasonDocumentPoint): HTMLElement {
  const { documents, tier, status } = point;
  const element = document.createElement('span');
  element.dataset.testid = 'season-document-marker';
  element.dataset.documentTypes = documents.map((document) => document.id).join(',');
  element.dataset.tier = tier;
  element.dataset.status = status;
  if (tier === 'confirmed') {
    element.className = 'block h-3.5 w-3.5 rounded-full border-2 border-surface-950 shadow';
    element.style.background =
      documents.length === 1 ? documents[0]!.color : conicGradient(documents);
    return element;
  }
  element.style.opacity = '0.9';
  if (documents.length === 1) {
    element.className = 'block h-3.5 w-3.5 rounded-full shadow';
    element.style.background = 'rgba(10, 12, 16, 0.78)';
    element.style.border = '2.5px solid ' + documents[0]!.color;
    element.style.boxShadow = '0 0 0 1px rgba(0, 0, 0, 0.85), 0 1px 2px rgba(0, 0, 0, 0.5)';
    return element;
  }
  element.className = 'block h-3.5 w-3.5 rounded-full p-[2.5px] shadow';
  element.style.background = conicGradient(documents);
  element.style.border = '1px solid rgba(0, 0, 0, 0.85)';
  const hole = document.createElement('span');
  hole.className = 'block h-full w-full rounded-full bg-surface-950/85';
  element.appendChild(hole);
  return element;
}
export function useMapSeasonDocuments(
  map: Ref<TarkovMap>,
  instance: Ref<L.Map | null>,
  library: Ref<typeof L | null>,
  floor: Ref<string>,
  enabled: Ref<boolean>,
  t: PointTranslate
): void {
  let group: L.LayerGroup | null = null;
  const clear = () => {
    group?.remove();
    group = null;
  };
  const context = () => {
    if (!enabled.value) return null;
    const owner = instance.value,
      leaflet = library.value;
    return owner && leaflet ? { owner, leaflet } : null;
  };
  watch(
    [map, instance, library, floor, enabled],
    () => {
      clear();
      const next = context();
      if (!next) return;
      const { owner, leaflet } = next;
      const pane = owner.getPane('seasonDocuments') ?? owner.createPane('seasonDocuments');
      pane.style.zIndex = '450';
      group = leaflet.layerGroup().addTo(owner);
      for (const point of getSeasonDocumentPoints(map.value, floor.value)) {
        const dot = documentDot(point);
        dot.dataset.spawnId = point.id;
        const marker = leaflet
          .marker(gameToLatLng(point.position.x, point.position.z), {
            pane: 'seasonDocuments',
            keyboard: false,
            zIndexOffset: point.tier === 'confirmed' ? 20 : 0,
            icon: leaflet.divIcon({
              className: 'companion-season-document',
              html: dot,
              iconSize: [14, 14],
              iconAnchor: [7, 7],
            }),
          })
          .addTo(group);
        bindMapPointPopup(owner, leaflet, marker, () =>
          createSeasonDocumentDetails(map.value, point, t)
        );
      }
    },
    { immediate: true, flush: 'post' }
  );
  onScopeDispose(clear);
}
