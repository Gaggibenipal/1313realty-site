import React from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';

const PRICE_RANGES = [
  { label: 'Any Price', value: 'all' },
  { label: 'Under $500K', value: '0-499999' },
  { label: '$500K – $750K', value: '500000-749999' },
  { label: '$750K – $1M', value: '750000-999999' },
  { label: '$1M – $1.5M', value: '1000000-1499999' },
  { label: '$1.5M+', value: '1500000-99999999' },
];

export default function CommandBar({
  filters,
  onFilterChange,
  onResetFilters,
  resultCount,
  availableNeighborhoods = [],
  availablePropertyTypes = [],
}) {
  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.neighborhood !== '' ||
    filters.priceRange !== 'all' ||
    filters.minBeds > 0 ||
    filters.minBaths > 0 ||
    filters.propertyType !== 'All Types';

  const propertyTypes = ['All Types', ...availablePropertyTypes];

  return (
    <div className="obsidian-glass-strong relative z-20 mx-auto max-w-7xl rounded-3xl p-4 md:p-5">
      {/* Main Spotlight Search Row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-cyanGlow" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => onFilterChange('query', e.target.value)}
            placeholder="Search Edmonton neighborhoods, price, beds, or MLS® #..."
            className="w-full rounded-2xl border border-white/10 bg-[#07090E]/80 py-3.5 pl-12 pr-10 text-sm text-[#F8FAFC] placeholder-slate-400 outline-none transition-all focus:border-cyanGlow/60 focus:shadow-[0_0_24px_rgba(56,189,248,0.18)]"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => onFilterChange('query', '')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Compact Filter Selects */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:flex lg:items-center">
          <select
            aria-label="Price Range"
            value={filters.priceRange}
            onChange={(e) => onFilterChange('priceRange', e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0C1018] px-3 py-3 text-xs font-medium text-slate-200 outline-none transition-colors hover:border-white/25 focus:border-gold"
          >
            {PRICE_RANGES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Minimum Bedrooms"
            value={filters.minBeds}
            onChange={(e) => onFilterChange('minBeds', Number(e.target.value))}
            className="rounded-xl border border-white/10 bg-[#0C1018] px-3 py-3 text-xs font-medium text-slate-200 outline-none transition-colors hover:border-white/25 focus:border-gold"
          >
            <option value={0}>Any Beds</option>
            <option value={2}>2+ Beds</option>
            <option value={3}>3+ Beds</option>
            <option value={4}>4+ Beds</option>
            <option value={5}>5+ Beds</option>
          </select>

          <select
            aria-label="Minimum Bathrooms"
            value={filters.minBaths}
            onChange={(e) => onFilterChange('minBaths', Number(e.target.value))}
            className="rounded-xl border border-white/10 bg-[#0C1018] px-3 py-3 text-xs font-medium text-slate-200 outline-none transition-colors hover:border-white/25 focus:border-gold"
          >
            <option value={0}>Any Baths</option>
            <option value={2}>2+ Baths</option>
            <option value={3}>3+ Baths</option>
            <option value={4}>4+ Baths</option>
          </select>

          <select
            aria-label="Property Type"
            value={filters.propertyType}
            onChange={(e) => onFilterChange('propertyType', e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0C1018] px-3 py-3 text-xs font-medium text-slate-200 outline-none transition-colors hover:border-white/25 focus:border-gold"
          >
            {propertyTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bottom Status & Dynamic Neighborhood Quick Filter Row */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <SlidersHorizontal className="h-3 w-3" /> District:
          </span>
          <button
            type="button"
            onClick={() => onFilterChange('neighborhood', '')}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
              filters.neighborhood === ''
                ? 'bg-cyanGlow/20 text-cyanGlow border border-cyanGlow/40'
                : 'border border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            All
          </button>
          {availableNeighborhoods.slice(0, 10).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() =>
                onFilterChange('neighborhood', filters.neighborhood === name ? '' : name)
              }
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                filters.neighborhood === name
                  ? 'border border-gold bg-gold/20 text-gold'
                  : 'border border-white/10 text-slate-400 hover:border-white/25 hover:text-white'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-400">
            Showing <strong className="text-[#F8FAFC]">{resultCount}</strong>{' '}
            {resultCount === 1 ? 'listing' : 'listings'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-gold/40 hover:text-gold"
            >
              Reset All
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
