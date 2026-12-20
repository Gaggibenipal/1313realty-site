/**
 * Dynamic CREA DDF® -> 3D Edmonton City Map & Area Clustering Utility
 * -------------------------------------------------------------------
 * Maps real Edmonton GPS coordinates (Latitude / Longitude) from live listings
 * onto a tilted 3D Obsidian city slab featuring the North Saskatchewan River
 * and Anthony Henday Drive ring road.
 */

export const EDMONTON_CENTER = { lat: 53.5461, lng: -113.4938 };
const KM_PER_DEG_LAT = 111.3;
const KM_PER_DEG_LNG = 66.2; // cos(53.55°) * 111.3
const UNITS_PER_KM = 1 / 5.4; // Anthony Henday spans ~5.2 x 5.2 units

/** Convert real [lat, lng] into 3D scene [x, z] coordinates (North = -z, East = +x) */
export function geoToMapXZ(lat, lng) {
  const x = (lng - EDMONTON_CENTER.lng) * KM_PER_DEG_LNG * UNITS_PER_KM;
  const z = -(lat - EDMONTON_CENTER.lat) * KM_PER_DEG_LAT * UNITS_PER_KM;
  // Clamp gently inside the slab perimeter so outliers never float off the map
  return [Math.max(-3.1, Math.min(3.1, x)), Math.max(-2.7, Math.min(2.7, z))];
}

/** Real North Saskatchewan River waypoints (SW -> Downtown -> NE) */
export const RIVER_WAYPOINTS = [
  [53.432, -113.655],
  [53.462, -113.612],
  [53.488, -113.575],
  [53.512, -113.562],
  [53.532, -113.535],
  [53.528, -113.505],
  [53.536, -113.485],
  [53.548, -113.462],
  [53.556, -113.428],
  [53.578, -113.388],
  [53.606, -113.356],
  [53.635, -113.325],
];

/** Real Anthony Henday Drive ring road waypoints (closed loop) */
export const HENDAY_WAYPOINTS = [
  [53.442, -113.615], // SW
  [53.438, -113.525], // South
  [53.436, -113.445], // SE
  [53.462, -113.382], // East-South
  [53.528, -113.368], // East
  [53.596, -113.385], // NE
  [53.628, -113.462], // North
  [53.626, -113.545], // NW
  [53.595, -113.622], // West-North
  [53.528, -113.642], // West
  [53.478, -113.632], // SW-West
  [53.442, -113.615], // Close loop
];

const PRICE_TIERS = [
  { key: 'under-500k', label: 'Under $500K', min: 0, max: 499999 },
  { key: '500k-750k', label: '$500K–$750K', min: 500000, max: 749999 },
  { key: '750k-1m', label: '$750K–$1M', min: 750000, max: 999999 },
  { key: '1m-1.5m', label: '$1M–$1.5M', min: 1000000, max: 1499999 },
  { key: '1.5m-plus', label: '$1.5M+', min: 1500000, max: Infinity },
];

/** Clean fallback placement on a ring if a listing lacks Latitude/Longitude */
function fallbackRingXZ(index, count) {
  const angle = (index / Math.max(count, 1)) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(angle) * 1.45, Math.sin(angle) * 1.15];
}

function formatCompactPrice(amount) {
  if (!amount || Number.isNaN(amount)) return '$0';
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(2)}M`;
  return `$${Math.round(amount / 1000)}K`;
}

/**
 * Build dynamic Edmonton map nodes directly from live listing records.
 * @param {Array} listings Normalized CREA DDF® listings
 * @param {'communities' | 'prices' | 'types'} lens
 * @param {number} maxNodes Cap visible floating labels for readability
 */
export function buildSphereNodes(listings = [], lens = 'communities', maxNodes = 10) {
  if (!Array.isArray(listings) || listings.length === 0) return [];

  let groups = [];

  if (lens === 'prices') {
    groups = PRICE_TIERS.map((tier) => {
      const items = listings.filter((l) => {
        const p = Number(l.ListPrice) || 0;
        return p >= tier.min && p <= tier.max;
      });
      return {
        id: tier.key,
        name: tier.label,
        filterType: 'priceRange',
        filterValue: `${tier.min}-${tier.max === Infinity ? 99999999 : tier.max}`,
        items,
      };
    }).filter((g) => g.items.length > 0);
  } else if (lens === 'types') {
    const map = new Map();
    listings.forEach((l) => {
      const label = (l.PropertyType || 'Residential').trim();
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(l);
    });
    groups = Array.from(map.entries())
      .map(([name, items]) => ({
        id: `type-${name.toLowerCase().replace(/\s+/g, '-')}`,
        name,
        filterType: 'propertyType',
        filterValue: name,
        items,
      }))
      .sort((a, b) => b.items.length - a.items.length)
      .slice(0, maxNodes);
  } else {
    // Default: Communities derived straight from live MLS® listings
    const map = new Map();
    listings.forEach((l) => {
      const label = (l.Neighborhood || l.City || 'Edmonton').trim();
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(l);
    });
    groups = Array.from(map.entries())
      .map(([name, items]) => ({
        id: `comm-${name.toLowerCase().replace(/\s+/g, '-')}`,
        name,
        filterType: 'neighborhood',
        filterValue: name,
        items,
      }))
      .sort((a, b) => b.items.length - a.items.length)
      .slice(0, maxNodes);
  }

  return groups.map((group, idx) => {
    const prices = group.items.map((i) => Number(i.ListPrice) || 0).filter((p) => p > 0);
    const avgPriceNum = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
    const isLuxury = avgPriceNum >= 900_000;

    // Average real GPS coordinates for the group
    const geoItems = group.items.filter(
      (i) => Number.isFinite(i.Latitude) && Number.isFinite(i.Longitude) && i.Latitude !== 0,
    );

    let x;
    let z;
    let hasGeo = false;

    if (geoItems.length > 0 && lens === 'communities') {
      const avgLat = geoItems.reduce((a, i) => a + i.Latitude, 0) / geoItems.length;
      const avgLng = geoItems.reduce((a, i) => a + i.Longitude, 0) / geoItems.length;
      [x, z] = geoToMapXZ(avgLat, avgLng);
      hasGeo = true;
    } else {
      [x, z] = fallbackRingXZ(idx, groups.length);
    }

    return {
      id: group.id,
      name: group.name,
      filterType: group.filterType,
      filterValue: group.filterValue,
      count: group.items.length,
      avgPriceNum,
      avgPrice: formatCompactPrice(avgPriceNum),
      coords: [x, 0, z],
      hasGeo,
      color: isLuxury ? '#D4AF37' : '#38BDF8',
      tagline: `${group.items.length} Active ${group.items.length === 1 ? 'Home' : 'Homes'} • ${formatCompactPrice(avgPriceNum)} Avg`,
    };
  });
}
