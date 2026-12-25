import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { RefreshCw, Database, Home, Sparkles, Heart, Wand2 } from 'lucide-react';
import Navbar from './components/Navbar';
import HeroSphere from './components/HeroSphere';
import CommandBar from './components/CommandBar';
import PropertyCard from './components/PropertyCard';
import PropertyDrawer from './components/PropertyDrawer';
import LeadModal from './components/LeadModal';
import NeighborhoodQuiz from './components/NeighborhoodQuiz';
import MortgageCalculator from './components/MortgageCalculator';
import ComplianceFooter from './components/ComplianceFooter';
import { buildSphereNodes } from './utils/sphereData';
import { trackEvent } from './utils/analytics';

const INITIAL_FILTERS = {
  query: '',
  neighborhood: '',
  priceRange: 'all',
  minBeds: 0,
  minBaths: 0,
  propertyType: 'All Types',
};

function formatTimestamp(isoString) {
  if (!isoString) return 'Just now';
  try {
    return new Intl.DateTimeFormat('en-CA', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'America/Edmonton',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export default function App() {
  const [listings, setListings] = useState([]);
  const [searchResults, setSearchResults] = useState(null);
  const [searchingLive, setSearchingLive] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');
  const [feedSource, setFeedSource] = useState('mock');
  const [feedWarning, setFeedWarning] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const PAGE_SIZE = 9;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [sphereLens, setSphereLens] = useState('communities');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [activeProperty, setActiveProperty] = useState(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const [calcPrice, setCalcPrice] = useState(null);
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem('realty1313_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [leadModal, setLeadModal] = useState({
    open: false,
    sourceAction: 'Book Consult',
    property: null,
  });

  useEffect(() => {
    try {
      localStorage.setItem('realty1313_favorites', JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites]);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError('');
    setFeedWarning('');
    try {
      const res = await fetch('/api/ddf-listings');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setListings(Array.isArray(data.listings) ? data.listings : []);
      setLastUpdated(data.lastUpdated || new Date().toISOString());
      setFeedSource(data.source || 'mock');
      if (data.warning) setFeedWarning(data.warning);
    } catch (err) {
      setError('Unable to load listings right now. Please refresh or try again shortly.');
      console.error('[1313 Realty] Fetch /api/ddf-listings error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  // Ad landing-page URL filters: /?q=Allard, /?area=Windermere, /?maxPrice=750000, /?beds=3, /?type=House
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q') || '';
    const area = params.get('area') || '';
    const maxPrice = Number(params.get('maxPrice') || 0);
    const minBeds = Number(params.get('beds') || 0);
    const type = params.get('type') || '';

    if (q || area || maxPrice || minBeds || type) {
      let priceRange = 'all';
      if (maxPrice > 0) {
        if (maxPrice <= 500000) priceRange = '0-499999';
        else if (maxPrice <= 750000) priceRange = '500000-749999';
        else if (maxPrice <= 1000000) priceRange = '750000-999999';
        else if (maxPrice <= 1500000) priceRange = '1000000-1499999';
        else priceRange = '1500000-99999999';
      }

      setFilters((prev) => ({
        ...prev,
        query: q || prev.query,
        neighborhood: area || prev.neighborhood,
        priceRange,
        minBeds: minBeds > 0 ? minBeds : prev.minBeds,
        propertyType: type || prev.propertyType,
      }));

      setTimeout(() => {
        const el = document.querySelector('#listings');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 450);
    }
  }, []);

  // Live server-side CREA DDF® search so searching ANY Edmonton neighborhood (e.g. "Allard") hits full MLS® inventory
  useEffect(() => {
    const q = filters.query.trim();
    if (q.length < 2) {
      setSearchResults(null);
      setSearchingLive(false);
      return undefined;
    }

    const timer = setTimeout(async () => {
      setSearchingLive(true);
      try {
        const res = await fetch(`/api/ddf-listings?q=${encodeURIComponent(q)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setSearchResults(Array.isArray(data.listings) ? data.listings : []);
      } catch (err) {
        console.error('[1313 Realty] Live search error:', err);
        setSearchResults(null);
      } finally {
        setSearchingLive(false);
      }
    }, 380);

    return () => clearTimeout(timer);
  }, [filters.query]);

  // Deep-link support: opening /?mls=E4410281 opens that exact listing drawer automatically
  useEffect(() => {
    if (listings.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const mls = params.get('mls');
    if (mls) {
      const found = listings.find((l) => String(l.ListingId).toLowerCase() === mls.toLowerCase());
      if (found) setActiveProperty(found);
    }
  }, [listings]);

  const toggleFavorite = (property) => {
    setFavorites((prev) => {
      const exists = prev.some((id) => id === property.ListingId);
      if (exists) return prev.filter((id) => id !== property.ListingId);
      return [...prev, property.ListingId];
    });
  };

  const handleCalculateHome = (property) => {
    setCalcPrice(Number(property.ListPrice) || 750000);
    setActiveProperty(null);
    setTimeout(() => {
      const el = document.querySelector('#calculator');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  };

  const handleQuizMatch = (neighborhood) => {
    setSphereLens('communities');
    setFilters({ ...INITIAL_FILTERS, neighborhood });
    setVisibleCount(PAGE_SIZE);
    trackEvent('sphere_node_click', { lens: 'communities', node_name: neighborhood, from_quiz: true });
    setTimeout(() => {
      const el = document.querySelector('#listings');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 220);
  };

  const handleTourShortlist = () => {
    const savedListings = listings.filter((l) => favorites.includes(l.ListingId));
    const summaryProperty =
      savedListings.length > 0
        ? {
            UnparsedAddress: savedListings.map((l) => l.UnparsedAddress).join(' | '),
            ListingId: savedListings.map((l) => l.ListingId).join(', '),
          }
        : null;
    handleOpenLead(`Tour My Shortlist (${favorites.length} Homes)`, summaryProperty);
  };

  // Dynamically generate evenly-spaced 3D sphere nodes straight from live Edmonton listings
  const sphereNodes = useMemo(
    () => buildSphereNodes(listings, sphereLens, 12),
    [listings, sphereLens],
  );

  // Dynamically derive unique neighborhoods & property types for the Command Bar
  const availableNeighborhoods = useMemo(() => {
    const counts = new Map();
    listings.forEach((l) => {
      const key = (l.Neighborhood || l.City || 'Edmonton').trim();
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
  }, [listings]);

  const availablePropertyTypes = useMemo(() => {
    const set = new Set();
    listings.forEach((l) => {
      if (l.PropertyType) set.add(l.PropertyType.trim());
    });
    return Array.from(set).sort();
  }, [listings]);

  // Instant front-end filtering (uses full live server-side searchResults when typing a query)
  const filteredListings = useMemo(() => {
    const baseList =
      filters.query.trim().length >= 2 && Array.isArray(searchResults)
        ? searchResults
        : listings;

    return baseList.filter((item) => {
      if (filters.neighborhood && item.Neighborhood !== filters.neighborhood) {
        return false;
      }
      if (filters.propertyType !== 'All Types' && item.PropertyType !== filters.propertyType) {
        return false;
      }
      if (filters.minBeds > 0 && Number(item.BedroomsTotal) < filters.minBeds) {
        return false;
      }
      if (filters.minBaths > 0 && Number(item.BathroomsTotalInteger) < filters.minBaths) {
        return false;
      }
      if (filters.priceRange !== 'all') {
        const [minStr, maxStr] = filters.priceRange.split('-');
        const min = Number(minStr);
        const max = Number(maxStr);
        const price = Number(item.ListPrice);
        if (price < min || price > max) return false;
      }
      if (filters.query.trim() !== '' && !Array.isArray(searchResults)) {
        const q = filters.query.toLowerCase().trim();
        const haystack = [
          item.UnparsedAddress,
          item.Neighborhood,
          item.ListingId,
          item.PropertyType,
          item.ListOfficeName,
          String(item.ListPrice),
          `${item.BedroomsTotal} bed`,
          `${item.BathroomsTotalInteger} bath`,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [listings, searchResults, filters]);

  const handleLensChange = (nextLens) => {
    setSphereLens(nextLens);
    setSelectedNodeId(null);
    setVisibleCount(PAGE_SIZE);
    trackEvent('search_filter_used', { filter_key: 'sphere_lens', filter_value: nextLens });
  };

  const handleSelectNode = (node) => {
    const isSame = selectedNodeId === node.id;
    setSelectedNodeId(isSame ? null : node.id);
    setVisibleCount(PAGE_SIZE);

    setFilters((prev) => {
      if (isSame) {
        return {
          ...prev,
          neighborhood: node.filterType === 'neighborhood' ? '' : prev.neighborhood,
          priceRange: node.filterType === 'priceRange' ? 'all' : prev.priceRange,
          propertyType: node.filterType === 'propertyType' ? 'All Types' : prev.propertyType,
        };
      }
      return {
        ...INITIAL_FILTERS,
        [node.filterType]: node.filterValue,
      };
    });

    trackEvent('sphere_node_click', {
      lens: sphereLens,
      node_name: node.name,
      count: node.count,
      active: !isSame,
    });

    if (!isSame) {
      setTimeout(() => {
        const el = document.querySelector('#listings');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 320);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setVisibleCount(PAGE_SIZE);
    if (key === 'neighborhood') {
      const match = sphereNodes.find((n) => n.filterType === 'neighborhood' && n.filterValue === value);
      setSelectedNodeId(match ? match.id : null);
    }
    trackEvent('search_filter_used', { filter_key: key, filter_value: value });
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSelectedNodeId(null);
    setVisibleCount(PAGE_SIZE);
    trackEvent('search_filter_used', { filter_key: 'reset_all', filter_value: true });
  };

  const handleOpenDetail = (property) => {
    setActiveProperty(property);
    trackEvent('property_view', {
      mls_number: property.ListingId,
      address: property.UnparsedAddress,
      neighborhood: property.Neighborhood,
      price: property.ListPrice,
    });
  };

  const handleOpenLead = (sourceAction, property = null) => {
    setLeadModal({
      open: true,
      sourceAction,
      property,
    });
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-[#F8FAFC]">
      <Navbar onBookConsult={(action) => handleOpenLead(action, null)} />

      <main>
        {/* Hero — Real Tilted Dark-Mode Edmonton Street Map + Option A Advisor Badge */}
        <HeroSphere
          listings={filteredListings}
          nodes={sphereNodes}
          lens={sphereLens}
          onLensChange={handleLensChange}
          selectedNodeId={selectedNodeId}
          onSelectNode={handleSelectNode}
          onResetSelection={handleResetFilters}
          onBookConsult={(action) => handleOpenLead(action, null)}
          onOpenDetail={handleOpenDetail}
          feedSource={feedSource}
        />

        {/* Spotlight Command Bar & Property Grid */}
        <section id="listings" className="relative scroll-mt-24 py-10 md:py-14">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <CommandBar
              filters={filters}
              onFilterChange={handleFilterChange}
              onResetFilters={handleResetFilters}
              resultCount={filteredListings.length}
              availableNeighborhoods={availableNeighborhoods}
              availablePropertyTypes={availablePropertyTypes}
            />

            {/* Mandatory CREA DDF® Data Freshness Badge */}
            <div className="mt-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-white md:text-3xl">
                  {filters.neighborhood
                    ? `${filters.neighborhood} Residences`
                    : 'Featured Edmonton MLS® Listings'}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Fresh Edmonton MLS® listings updated automatically with full brokerage details.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setQuizOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3.5 py-1.5 text-xs font-semibold text-gold transition-colors hover:bg-gold/25"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>Match My Neighborhood</span>
                </button>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300">
                  <Database className="h-3.5 w-3.5" />
                  <span>
                    MLS® Data Last Updated: {formatTimestamp(lastUpdated)}
                    {feedSource === 'mock' ? ' (Demo Mode)' : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={fetchListings}
                  disabled={loading}
                  aria-label="Refresh MLS listings"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition-colors hover:border-cyanGlow/50 hover:text-cyanGlow disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {feedWarning && (
              <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs text-amber-200">
                {feedWarning}
              </div>
            )}

            {/* Loading / Error / 3-Column Bento Grid */}
            {loading || searchingLive ? (
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(6)].map((_, idx) => (
                  <div
                    key={idx}
                    className="obsidian-glass h-[420px] animate-pulse rounded-3xl p-5"
                  >
                    <div className="h-52 rounded-2xl bg-white/5" />
                    <div className="mt-4 h-5 w-3/4 rounded bg-white/5" />
                    <div className="mt-2 h-4 w-1/2 rounded bg-white/5" />
                    <div className="mt-6 h-12 rounded-xl bg-white/5" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="obsidian-glass mt-8 rounded-3xl p-10 text-center">
                <p className="text-sm text-red-300">{error}</p>
                <button
                  type="button"
                  onClick={fetchListings}
                  className="mt-4 rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-[#07090E]"
                >
                  Retry Loading
                </button>
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="obsidian-glass mt-8 rounded-3xl p-12 text-center">
                <Home className="mx-auto h-10 w-10 text-slate-500" />
                <h3 className="mt-4 font-display text-xl font-semibold text-white">
                  No homes match your current filters
                </h3>
                <p className="mt-2 text-sm text-slate-400">
                  Try clearing a filter or broadening your price range to explore more Edmonton
                  listings.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-5 rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-[#07090E] shadow-gold"
                >
                  Show All Listings
                </button>
              </div>
            ) : (
              <>
                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredListings.slice(0, visibleCount).map((property, index) => (
                    <PropertyCard
                      key={property.ListingKey || property.ListingId}
                      property={property}
                      index={index}
                      onOpenDetail={handleOpenDetail}
                      isSaved={favorites.includes(property.ListingId)}
                      onToggleSave={toggleFavorite}
                    />
                  ))}
                </div>

                {/* Pagination Controls so the page stays crisp & easy to scroll */}
                {filteredListings.length > PAGE_SIZE && (
                  <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <span className="text-xs text-slate-400">
                      Showing{' '}
                      <strong className="text-white">
                        {Math.min(visibleCount, filteredListings.length)}
                      </strong>{' '}
                      of <strong className="text-white">{filteredListings.length}</strong> listings
                    </span>
                    <div className="flex items-center gap-2.5">
                      {visibleCount < filteredListings.length && (
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleCount((prev) =>
                              Math.min(prev + PAGE_SIZE, filteredListings.length),
                            )
                          }
                          className="rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E6C866] to-[#D4AF37] px-5 py-2.5 text-xs font-semibold text-[#07090E] shadow-gold transition-all hover:brightness-110"
                        >
                          Show {Math.min(PAGE_SIZE, filteredListings.length - visibleCount)} More
                        </button>
                      )}
                      {visibleCount > PAGE_SIZE && (
                        <button
                          type="button"
                          onClick={() => {
                            setVisibleCount(PAGE_SIZE);
                            const el = document.querySelector('#listings');
                            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className="obsidian-glass rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-cyanGlow/50 hover:text-white"
                        >
                          Show Less
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Subtle Seller CTA Banner */}
            <div className="obsidian-glass mt-14 flex flex-col items-start justify-between gap-6 rounded-3xl border-gold/20 p-6 md:flex-row md:items-center md:p-8">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Thinking of Selling in Edmonton?</span>
                </div>
                <h3 className="mt-2 font-display text-2xl font-bold text-white">
                  Receive a Spatial Market Valuation & Launch Plan
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Hyper-local comparable sales analysis paired with modern architectural marketing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenLead('Seller Valuation & Strategy', null)}
                className="shrink-0 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E6C866] to-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#07090E] shadow-gold transition-all hover:brightness-110"
              >
                Request Home Valuation
              </button>
            </div>
          </div>
        </section>

        {/* Interactive Buying Power & Mortgage Calculator */}
        <MortgageCalculator
          onBookConsult={(action) => handleOpenLead(action, null)}
          externalPrice={calcPrice}
        />
      </main>

      {/* CREA, RAE & RECA Compliance Footer */}
      <ComplianceFooter />

      {/* Floating Shortlist Pill when user saves 1+ homes */}
      {favorites.length > 0 && (
        <button
          type="button"
          onClick={handleTourShortlist}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-gold bg-[#0B0F18]/95 px-4 py-3 text-xs font-semibold text-white shadow-gold backdrop-blur-xl transition-transform hover:scale-105"
        >
          <Heart className="h-4 w-4 fill-gold text-gold" />
          <span>Tour My Shortlist ({favorites.length})</span>
        </button>
      )}

      {/* 30-Second Neighborhood Match Quiz Modal */}
      <NeighborhoodQuiz
        isOpen={quizOpen}
        onClose={() => setQuizOpen(false)}
        listings={listings}
        onApplyMatch={handleQuizMatch}
      />

      {/* Glassmorphic Property Detail Drawer */}
      <PropertyDrawer
        property={activeProperty}
        onClose={() => setActiveProperty(null)}
        onOpenLead={(action, property) => handleOpenLead(action, property)}
        onCalculateHome={handleCalculateHome}
        isSaved={activeProperty ? favorites.includes(activeProperty.ListingId) : false}
        onToggleSave={toggleFavorite}
      />

      {/* Netlify Forms Lead Capture Modal */}
      <LeadModal
        isOpen={leadModal.open}
        onClose={() => setLeadModal((prev) => ({ ...prev, open: false }))}
        sourceAction={leadModal.sourceAction}
        property={leadModal.property}
      />
    </div>
  );
}
