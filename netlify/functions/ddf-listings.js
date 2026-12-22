/**
 * Server-Side CREA DDF® RESO Web API Integration (Netlify Function)
 * -----------------------------------------------------------------
 * Keeps CREA credentials 100% server-side.
 *
 * Environment Variables:
 *   - CREA_DDF_USERNAME : feed username (OAuth client_id)
 *   - CREA_DDF_PASSWORD : feed password (OAuth client_secret)
 *   - DDF_MODE          : "mock" | "live" (defaults to "mock" if creds missing)
 *
 * Endpoint:
 *   GET /api/ddf-listings  (proxied via netlify.toml -> /.netlify/functions/ddf-listings)
 */

const TOKEN_URL = 'https://identity.crea.ca/connect/token';
const PROPERTY_API_URL = 'https://ddfapi.realtor.ca/odata/v1/Property';

// In-memory OAuth token cache (valid for ~3600s; refresh 60s before expiry)
let cachedToken = {
  accessToken: null,
  expiresAt: 0,
};

// In-memory listing cache (30 min TTL — well within CREA's mandatory 24-hour refresh rule)
const LISTING_CACHE_TTL_MS = 30 * 60 * 1000;
let cachedListings = {
  payload: null,
  expiresAt: 0,
};

/**
 * 12 realistic Edmonton mock listings matching the exact normalized CREA DDF® schema.
 * Used when DDF_MODE=mock or credentials are not configured.
 */
function buildMockListings() {
  const nowIso = new Date().toISOString();

  const listings = [
    {
      ListingKey: 'EDM-2025-1001',
      ListingId: 'E4410281',
      ListPrice: 1249000,
      UnparsedAddress: '1824 Windermere Ridge SW',
      Neighborhood: 'Windermere',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T6W 0N4',
      PropertyType: 'Detached',
      BedroomsTotal: 5,
      BathroomsTotalInteger: 4,
      LivingArea: 3280,
      YearBuilt: 2022,
      GarageSpaces: 3,
      PublicRemarks:
        'Architectural river-valley estate in Upper Windermere featuring double-height glazing, chef’s walnut kitchen with waterfall quartz island, spice kitchen, radiant heated garage, and professionally landscaped ravine lot.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Front Elevation at Dusk',
        },
        {
          MediaURL:
            'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Open-Concept Living Room',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4410281/1824-windermere-ridge-sw-edmonton',
      ListOfficeName: '1313 Realty',
      ListAgentFullName: 'Alex Mercer, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1002',
      ListingId: 'E4410942',
      ListPrice: 879000,
      UnparsedAddress: '4120 Washburn Drive SW',
      Neighborhood: 'Windermere',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T6W 2B9',
      PropertyType: 'Detached',
      BedroomsTotal: 4,
      BathroomsTotalInteger: 4,
      LivingArea: 2560,
      YearBuilt: 2020,
      GarageSpaces: 2,
      PublicRemarks:
        'Contemporary two-storey backing onto tranquil pond trails in Windermere. Floor-to-ceiling black-framed windows, main-floor office, vaulted bonus room, and finished walkout basement.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Modern Exterior',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4410942/4120-washburn-drive-sw-edmonton',
      ListOfficeName: 'RE/MAX River City',
      ListAgentFullName: 'Sarah Jenkins, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1003',
      ListingId: 'E4411408',
      ListPrice: 1580000,
      UnparsedAddress: '10315 Clifton Place NW',
      Neighborhood: 'Glenora',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T5N 3J2',
      PropertyType: 'Detached',
      BedroomsTotal: 4,
      BathroomsTotalInteger: 5,
      LivingArea: 3650,
      YearBuilt: 2023,
      GarageSpaces: 3,
      PublicRemarks:
        'Bespoke luxury infill on a quiet tree-lined street in prestigious Glenora. Limestone façade, floating steel-and-oak staircase, wine wall, smart home automation, and private rooftop patio.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Architectural Residence',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4411408/10315-clifton-place-nw-edmonton',
      ListOfficeName: '1313 Realty',
      ListAgentFullName: 'Alex Mercer, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1004',
      ListingId: 'E4411873',
      ListPrice: 1125000,
      UnparsedAddress: '13618 102 Avenue NW',
      Neighborhood: 'Glenora',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T5N 0N9',
      PropertyType: 'Detached',
      BedroomsTotal: 4,
      BathroomsTotalInteger: 3,
      LivingArea: 2740,
      YearBuilt: 2019,
      GarageSpaces: 2,
      PublicRemarks:
        'Refined Glenora modern steps from the River Valley promenade and 124 Street boutiques. White oak millwork, triple-pane glass, heated terrazzo floors, and sun-drenched south backyard.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'South-Facing Courtyard',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4411873/13618-102-avenue-nw-edmonton',
      ListOfficeName: 'Sotheby’s International Realty Canada',
      ListAgentFullName: 'David Chen, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1005',
      ListingId: 'E4412210',
      ListPrice: 649000,
      UnparsedAddress: '3112 Chappelle Way SW',
      Neighborhood: 'Chapelle',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T6W 3G1',
      PropertyType: 'Detached',
      BedroomsTotal: 4,
      BathroomsTotalInteger: 3,
      LivingArea: 2210,
      YearBuilt: 2023,
      GarageSpaces: 2,
      PublicRemarks:
        'Move-in-ready Chappelle Gardens detached home with solar rough-in, separate side entrance, quartz countertops, walk-through pantry, and access to the Residents Association clubhouse and trails.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Front Curb Appeal',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4412210/3112-chappelle-way-sw-edmonton',
      ListOfficeName: '1313 Realty',
      ListAgentFullName: 'Maya Patel, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1006',
      ListingId: 'E4412655',
      ListPrice: 439900,
      UnparsedAddress: '4820 Cripps Way SW',
      Neighborhood: 'Chapelle',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T6W 4R8',
      PropertyType: 'Townhouse',
      BedroomsTotal: 3,
      BathroomsTotalInteger: 3,
      LivingArea: 1580,
      YearBuilt: 2024,
      GarageSpaces: 2,
      PublicRemarks:
        'Low-maintenance end-unit townhome in Chapelle featuring double attached garage, 9-foot ceilings, sleek matte-black fixtures, balcony with gas line, and quick access to Anthony Henday Drive.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Modern Townhome Exterior',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4412655/4820-cripps-way-sw-edmonton',
      ListOfficeName: 'Royal LePage Noralta',
      ListAgentFullName: 'Liam O’Connor, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1007',
      ListingId: 'E4413019',
      ListPrice: 924000,
      UnparsedAddress: '11024 85 Avenue NW',
      Neighborhood: 'Garneau',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T6G 0W6',
      PropertyType: 'Duplex',
      BedroomsTotal: 4,
      BathroomsTotalInteger: 4,
      LivingArea: 2340,
      YearBuilt: 2022,
      GarageSpaces: 2,
      PublicRemarks:
        'Elevated executive half-duplex steps from the University of Alberta and Old Strathcona. Legal basement suite offers turnkey rental income alongside a striking Scandinavian-modern main residence.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Contemporary Infill Duplex',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4413019/11024-85-avenue-nw-edmonton',
      ListOfficeName: '1313 Realty',
      ListAgentFullName: 'Alex Mercer, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1008',
      ListingId: 'E4413488',
      ListPrice: 549000,
      UnparsedAddress: '8615 112 Street NW #904',
      Neighborhood: 'Garneau',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T6G 1K8',
      PropertyType: 'Condo',
      BedroomsTotal: 2,
      BathroomsTotalInteger: 2,
      LivingArea: 1185,
      YearBuilt: 2018,
      GarageSpaces: 2,
      PublicRemarks:
        'Corner sky-residence overlooking the river valley and U of A campus. Wrap-around glass balcony, European integrated appliances, concierge security, and two titled underground stalls.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Bright Corner Condo Living',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4413488/8615-112-street-nw-904-edmonton',
      ListOfficeName: 'RE/MAX Elite',
      ListAgentFullName: 'Elena Novak, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1009',
      ListingId: 'E4414022',
      ListPrice: 735000,
      UnparsedAddress: '14812 Sir Arthur Currie Way NW',
      Neighborhood: 'Griesbach',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T5E 6Y3',
      PropertyType: 'Detached',
      BedroomsTotal: 4,
      BathroomsTotalInteger: 4,
      LivingArea: 2420,
      YearBuilt: 2021,
      GarageSpaces: 2,
      PublicRemarks:
        'Award-winning Village at Griesbach home across from Patricia Lake park. Wrap-around veranda, chef’s kitchen with gas range, upstairs laundry, and fully finished lower level with wet bar.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Griesbach Park-Facing Home',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4414022/14812-sir-arthur-currie-way-nw-edmonton',
      ListOfficeName: '1313 Realty',
      ListAgentFullName: 'Maya Patel, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1010',
      ListingId: 'E4414590',
      ListPrice: 489000,
      UnparsedAddress: '14504 McCrae Avenue NW',
      Neighborhood: 'Griesbach',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T5E 6T1',
      PropertyType: 'Townhouse',
      BedroomsTotal: 3,
      BathroomsTotalInteger: 3,
      LivingArea: 1690,
      YearBuilt: 2020,
      GarageSpaces: 2,
      PublicRemarks:
        'No-condo-fee Griesbach rowhome featuring brick accents, sunlit south kitchen, quartz island, fenced courtyard, and steps to Major General Griesbach School and Central Hill.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Classic Brick Townhome',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4414590/14504-mccrae-avenue-nw-edmonton',
      ListOfficeName: 'Exp Realty',
      ListAgentFullName: 'Jordan Blake, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1011',
      ListingId: 'E4415104',
      ListPrice: 1395000,
      UnparsedAddress: '10220 103 Avenue NW #PH02',
      Neighborhood: 'Downtown',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T5J 0K4',
      PropertyType: 'Condo',
      BedroomsTotal: 3,
      BathroomsTotalInteger: 3,
      LivingArea: 2290,
      YearBuilt: 2021,
      GarageSpaces: 2,
      PublicRemarks:
        'Panoramic ICE District penthouse with 12-foot ceilings, private elevator foyer, 650 sq ft heated terrace, Gaggenau appliances, hotel-level wellness amenities, and unobstructed skyline views.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Penthouse Skyline Salon',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4415104/10220-103-avenue-nw-ph02-edmonton',
      ListOfficeName: '1313 Realty',
      ListAgentFullName: 'Alex Mercer, REALTOR®',
    },
    {
      ListingKey: 'EDM-2025-1012',
      ListingId: 'E4415687',
      ListPrice: 615000,
      UnparsedAddress: '10136 100 Street NW #1806',
      Neighborhood: 'Downtown',
      City: 'Edmonton',
      StateOrProvince: 'AB',
      PostalCode: 'T5J 0P1',
      PropertyType: 'Condo',
      BedroomsTotal: 2,
      BathroomsTotalInteger: 2,
      LivingArea: 1310,
      YearBuilt: 2022,
      GarageSpaces: 1,
      PublicRemarks:
        'Sculptural high-rise suite overlooking the North Saskatchewan River Valley in Downtown Edmonton. Floor-to-ceiling triple glass, automated blinds, private study, and direct pedway access.',
      Media: [
        {
          MediaURL:
            'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85',
          ShortDescription: 'Contemporary Downtown Suite',
        },
      ],
      ListingURL: 'https://www.realtor.ca/real-estate/E4415687/10136-100-street-nw-1806-edmonton',
      ListOfficeName: 'Century 21 Masters',
      ListAgentFullName: 'Chloe Bennett, REALTOR®',
    },
  ];

  return {
    source: 'mock',
    lastUpdated: nowIso,
    total: listings.length,
    listings,
  };
}

/**
 * Retrieve and cache OAuth 2.0 Bearer access token from CREA Identity Server.
 */
async function getCreaAccessToken(username, password) {
  const now = Date.now();
  if (cachedToken.accessToken && now < cachedToken.expiresAt - 60_000) {
    return cachedToken.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: username,
    client_secret: password,
    scope: 'DDFApi_Read',
  });

  const tokenRes = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => '');
    throw new Error(`CREA OAuth token request failed (${tokenRes.status}): ${errText}`);
  }

  const tokenJson = await tokenRes.json();
  const expiresInMs = (Number(tokenJson.expires_in) || 3600) * 1000;

  cachedToken = {
    accessToken: tokenJson.access_token,
    expiresAt: Date.now() + expiresInMs,
  };

  return cachedToken.accessToken;
}

// In-memory lookup caches for Office & Member names (reduces upstream DDF calls drastically)
const officeNameCache = new Map();
const memberNameCache = new Map();

function ensureHttpsUrl(rawUrl, mlsNumber) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return `https://www.realtor.ca/map#view=list&Currency=CAD&PropertyIds=${encodeURIComponent(mlsNumber)}`;
  }
  const trimmed = rawUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

async function resolveOfficeName(officeKey, accessToken) {
  if (!officeKey) return 'Listing Brokerage';
  if (officeNameCache.has(officeKey)) return officeNameCache.get(officeKey);
  try {
    const res = await fetch(`https://ddfapi.realtor.ca/odata/v1/Office/${encodeURIComponent(officeKey)}`, {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
    });
    if (!res.ok) return 'Listing Brokerage';
    const data = await res.json();
    const name = data.OfficeName || 'Listing Brokerage';
    officeNameCache.set(officeKey, name);
    return name;
  } catch {
    return 'Listing Brokerage';
  }
}

async function resolveMemberName(memberKey, accessToken) {
  if (!memberKey) return 'REALTOR®';
  if (memberNameCache.has(memberKey)) return memberNameCache.get(memberKey);
  try {
    const res = await fetch(`https://ddfapi.realtor.ca/odata/v1/Member/${encodeURIComponent(memberKey)}`, {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
    });
    if (!res.ok) return 'REALTOR®';
    const data = await res.json();
    const full =
      data.MemberFullName ||
      `${data.MemberFirstName || ''} ${data.MemberLastName || ''}`.trim() ||
      'REALTOR®';
    memberNameCache.set(memberKey, full);
    return full;
  } catch {
    return 'REALTOR®';
  }
}

/**
 * Normalize a single RESO Web API Property record into our consistent frontend schema.
 */
function normalizeResoProperty(item) {
  const mlsNumber = item.ListingId || item.ListingKey || 'N/A';
  const address =
    item.UnparsedAddress ||
    `${item.StreetNumber || ''} ${item.StreetName || ''}`.trim() ||
    'Edmonton, AB';
  const neighborhood =
    item.SubdivisionName ||
    item.MLSAreaMinor ||
    item.CityRegion ||
    inferNeighborhood(address);

  const structureType =
    Array.isArray(item.StructureType) && item.StructureType.length > 0
      ? item.StructureType[0]
      : null;

  const mediaList = Array.isArray(item.Media)
    ? item.Media.filter((m) => m && m.MediaURL).map((m) => ({
        MediaURL: m.MediaURL,
        ShortDescription: m.ShortDescription || address,
      }))
    : [];

  return {
    ListingKey: item.ListingKey || mlsNumber,
    ListingId: mlsNumber,
    ListPrice: Number(item.ListPrice) || 0,
    UnparsedAddress: address,
    Neighborhood: neighborhood,
    City: item.City || 'Edmonton',
    StateOrProvince: item.StateOrProvince || 'AB',
    PostalCode: item.PostalCode || '',
    PropertyType: structureType || item.PropertySubType || item.PropertyType || 'Residential',
    BedroomsTotal: Number(item.BedroomsTotal) || 0,
    BathroomsTotalInteger: Number(item.BathroomsTotalInteger) || 0,
    LivingArea: Number(item.LivingArea) || 0,
    YearBuilt: Number(item.YearBuilt) || null,
    GarageSpaces: Number(item.GarageSpaces) || Number(item.ParkingTotal) || 0,
    Latitude: item.Latitude ? Number(item.Latitude) : null,
    Longitude: item.Longitude ? Number(item.Longitude) : null,
    PublicRemarks: item.PublicRemarks || '',
    Media: mediaList,
    ListingURL: ensureHttpsUrl(item.ListingURL, mlsNumber),
    ListOfficeKey: item.ListOfficeKey || null,
    ListAgentKey: item.ListAgentKey || null,
    ListOfficeName: item.ListOfficeName || 'Listing Brokerage',
    ListAgentFullName: item.ListAgentFullName || 'REALTOR®',
  };
}

function inferNeighborhood(address) {
  const known = ['Windermere', 'Glenora', 'Chapelle', 'Garneau', 'Griesbach', 'Downtown'];
  const lower = address.toLowerCase();
  const match = known.find((n) => lower.includes(n.toLowerCase()));
  return match || 'Downtown';
}

/**
 * Fetch live Edmonton listings from CREA DDF® RESO Web API.
 * - Default (no searchQuery): returns the newest 100 active Edmonton listings (cached 30 min).
 * - With searchQuery (?q=Allard): searches ALL active Edmonton inventory via OData contains().
 */
async function fetchLiveCreaListings(username, password, searchQuery = '') {
  const cleanQuery = String(searchQuery || '').trim().replace(/'/g, "''").slice(0, 60);
  const isSearch = cleanQuery.length >= 2;

  const now = Date.now();
  if (!isSearch && cachedListings.payload && now < cachedListings.expiresAt) {
    return cachedListings.payload;
  }

  const accessToken = await getCreaAccessToken(username, password);

  const filterExpr = isSearch
    ? `City eq 'Edmonton' and (contains(CityRegion,'${cleanQuery}') or contains(UnparsedAddress,'${cleanQuery}') or contains(ListingId,'${cleanQuery}'))`
    : "City eq 'Edmonton'";

  const query = new URLSearchParams({
    $filter: filterExpr,
    $orderby: 'ModificationTimestamp desc',
    $top: isSearch ? '50' : '100',
  });

  const apiRes = await fetch(`${PROPERTY_API_URL}?${query.toString()}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (!apiRes.ok) {
    const errText = await apiRes.text().catch(() => '');
    throw new Error(`CREA DDF Property API failed (${apiRes.status}): ${errText}`);
  }

  const data = await apiRes.json();
  const rawList = Array.isArray(data.value) ? data.value : [];
  const listings = rawList.map(normalizeResoProperty);

  // Batch-resolve unique Office & Member names so every card shows authentic CREA DDF® attribution
  const uniqueOfficeKeys = [...new Set(listings.map((l) => l.ListOfficeKey).filter(Boolean))];
  const uniqueMemberKeys = [...new Set(listings.map((l) => l.ListAgentKey).filter(Boolean))];

  await Promise.all([
    ...uniqueOfficeKeys.map((k) => resolveOfficeName(k, accessToken)),
    ...uniqueMemberKeys.map((k) => resolveMemberName(k, accessToken)),
  ]);

  const enrichedListings = listings.map((l) => ({
    ...l,
    ListOfficeName:
      l.ListOfficeKey && officeNameCache.has(l.ListOfficeKey)
        ? officeNameCache.get(l.ListOfficeKey)
        : l.ListOfficeName,
    ListAgentFullName:
      l.ListAgentKey && memberNameCache.has(l.ListAgentKey)
        ? memberNameCache.get(l.ListAgentKey)
        : l.ListAgentFullName,
  }));

  const payload = {
    source: 'live',
    searchQuery: isSearch ? cleanQuery : null,
    lastUpdated: new Date().toISOString(),
    total: enrichedListings.length,
    listings: enrichedListings,
  };

  if (!isSearch) {
    cachedListings = {
      payload,
      expiresAt: Date.now() + LISTING_CACHE_TTL_MS,
    };
  }

  return payload;
}

/**
 * Standard Netlify Function handler
 */
export async function handler(event) {
  const headers = {
    'Content-Type': 'application/json',
    // Refresh CDN cache every 30 minutes (well inside CREA's 24-hour refresh rule)
    'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=3600',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  if (event && event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const searchQuery = event?.queryStringParameters?.q || '';
  const username = process.env.CREA_DDF_USERNAME || '';
  const password = process.env.CREA_DDF_PASSWORD || '';
  const requestedMode = (process.env.DDF_MODE || 'mock').toLowerCase();
  const useLive = requestedMode === 'live' && Boolean(username) && Boolean(password);

  if (!useLive) {
    const mock = buildMockListings();
    if (searchQuery.trim().length >= 2) {
      const q = searchQuery.toLowerCase().trim();
      const filtered = mock.listings.filter((l) =>
        `${l.UnparsedAddress} ${l.Neighborhood} ${l.ListingId}`.toLowerCase().includes(q),
      );
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ ...mock, searchQuery, total: filtered.length, listings: filtered }),
      };
    }
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(mock),
    };
  }

  try {
    const payload = await fetchLiveCreaListings(username, password, searchQuery);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(payload),
    };
  } catch (error) {
    console.error('[CREA DDF Function Error]:', error);
    // Graceful fallback to avoid breaking the UI if upstream DDF is momentarily unreachable
    return {
      statusCode: 200,
      headers: {
        ...headers,
        'X-DDF-Fallback': 'mock-after-error',
      },
      body: JSON.stringify({
        ...buildMockListings(),
        warning: 'Live CREA DDF® feed temporarily unavailable; displaying cached demo inventory.',
      }),
    };
  }
}
