/**
 * Dynamic CREA DDF® -> 3D Fibonacci Sphere Clustering Utility
 * -----------------------------------------------------------
 * Transforms live (or mock) listing arrays into evenly-spaced 3D sphere nodes
 * across three interactive lenses: "communities" | "prices" | "types".
 */

const PRICE_TIERS = [
  { key: 'under-500k', label: 'Under $500K', min: 0, max: 499999 },
  { key: '500k-750k', label: '$500K–$750K', min: 500000, max: 749999 },
  { key: '750k-1m', label: '$750K–$1M', min: 750000, max: 999999 },
  { key: '1m-1.5m', label: '$1M–$1.5M', min: 1000000, max: 1499999 },
  { key: '1.5m-plus', label: '$1.5M+', min: 1500000, max: Infinity },
];

/**
 * Evenly distributes `count` points on a sphere of radius `radius`
 * using the golden-angle Fibonacci lattice (zero node overlap).
 */
export function fibonacciPoint(index, count, radius = 2.45) {
  if (count <= 1) return [0, 0, radius];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - (index / (count - 1)) * 2; // 1 down to -1
  // Slightly soften polar extremes so labels stay comfortably in frame
  const clampedY = y * 0.78;
  const rAtY = Math.sqrt(Math.max(1 - clampedY * clampedY, 0));
  const theta = goldenAngle * index;

  return [
    Math.cos(theta) * rAtY * radius,
    clampedY * radius,
    Math.sin(theta) * rAtY * radius,
  ];
}

function formatCompactPrice(amount) {
  if (!amount || Number.isNaN(amount)) return '$0';
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(2)}M`;
  return `$${Math.round(amount / 1000)}K`;
}

/**
 * Build sphere nodes dynamically from live listing records.
 * @param {Array} listings Normalized CREA DDF® listings
 * @param {'communities' | 'prices' | 'types'} lens
 * @param {number} maxNodes Cap visible 3D nodes for readability (default 10)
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
    // Default: Communities (subdivisions) derived straight from DDF®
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

    return {
      id: group.id,
      name: group.name,
      filterType: group.filterType,
      filterValue: group.filterValue,
      count: group.items.length,
      avgPriceNum,
      avgPrice: formatCompactPrice(avgPriceNum),
      coords: fibonacciPoint(idx, groups.length, 2.48),
      color: isLuxury ? '#D4AF37' : '#38BDF8',
      tagline: `${group.items.length} Active ${group.items.length === 1 ? 'Listing' : 'Listings'} • ${formatCompactPrice(avgPriceNum)} Avg`,
    };
  });
}
