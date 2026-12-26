import L from 'leaflet';
import { getBariKoiApiKey } from '../../services/barikoiService';

const OSM_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTR = '&copy; OpenStreetMap contributors';

/**
 * Adds the base map to a Leaflet map.
 *  - Barikoi tiles (the Bangladesh map: lanes, buildings, shops) when a Barikoi key is set (Admin -> Integrations).
 *  - OpenStreetMap otherwise, and also automatically if the Barikoi tiles keep failing (wrong / expired / blocked key).
 */
export function addBaseLayer(map: L.Map): void {
  map.attributionControl?.setPrefix(false);
  const osm = () => L.tileLayer(OSM_URL, { maxZoom: 19, attribution: OSM_ATTR });
  const key = getBariKoiApiKey();
  if (!key) {
    osm().addTo(map);
    return;
  }
  const barikoi = L.tileLayer(`https://map.barikoi.com/tile/osm-liberty/{z}/{x}/{y}.png?key=${encodeURIComponent(key)}`, {
    maxZoom: 19,
    attribution: '&copy; Barikoi &middot; &copy; OpenStreetMap contributors',
  }).addTo(map);
  let errors = 0;
  let switched = false;
  barikoi.on('tileerror', () => {
    errors += 1;
    if (!switched && errors >= 4) {
      switched = true;
      map.removeLayer(barikoi);
      osm().addTo(map);
    }
  });
}
