import * as L from '../vendor/leaflet/leaflet-src.esm.js';
import { KINDS } from './reports.js';

const START = { lat: 32.0775, lng: 34.7745, zoom: 16 };

export function createMap(element, { onPick, onOpen }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = L.map(element, { zoomControl: false, zoomAnimation: !calm, fadeAnimation: !calm }).setView(
    [START.lat, START.lng], START.zoom,
  );
  L.control.zoom({ position: 'topright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  const pins = L.layerGroup().addTo(map);
  let draft = null;

  map.on('click', (event) => {
    if (draft) place(event.latlng, true);
  });

  function place(latlng, tell) {
    draft.setLatLng(latlng);
    if (tell) onPick({ lat: latlng.lat, lng: latlng.lng });
  }

  return {
    show(reports, selected) {
      pins.clearLayers();
      for (const report of reports) {
        const classes = ['pin', `kind-${report.kind}`];
        if (report.fixed) classes.push('fixed');
        if (report.id === selected) classes.push('selected');
        L.marker([report.lat, report.lng], {
          icon: L.divIcon({ className: classes.join(' '), iconSize: [30, 30], iconAnchor: [15, 30] }),
          title: KINDS[report.kind] + (report.fixed ? ', fixed' : ''),
          alt: KINDS[report.kind],
          zIndexOffset: report.id === selected ? 1000 : 0,
        }).on('click', () => onOpen(report.id)).addTo(pins);
      }
    },
    startDraft() {
      const at = map.getCenter();
      draft = L.marker(at, {
        draggable: true,
        autoPan: true,
        icon: L.divIcon({ className: 'pin draft', iconSize: [38, 38], iconAnchor: [19, 38] }),
        title: 'Drag to the exact place',
        zIndexOffset: 2000,
      }).addTo(map);
      draft.on('dragend', () => onPick({ lat: draft.getLatLng().lat, lng: draft.getLatLng().lng }));
      onPick({ lat: at.lat, lng: at.lng });
    },
    moveDraft(point) {
      map.setView([point.lat, point.lng], 18);
      place(L.latLng(point.lat, point.lng), true);
    },
    endDraft() {
      draft?.remove();
      draft = null;
    },
    goTo(report) {
      map.setView([report.lat, report.lng], Math.max(map.getZoom(), 17));
    },
    fitAll(reports) {
      if (reports.length) map.fitBounds(L.latLngBounds(reports.map((r) => [r.lat, r.lng])).pad(0.25), { maxZoom: 17 });
    },
    resized: () => map.invalidateSize(),
  };
}
