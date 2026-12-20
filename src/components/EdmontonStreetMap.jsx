import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { BedDouble, Bath, Maximize2, X, RotateCcw, Layers, ArrowRight } from 'lucide-react';
import { formatCAD } from './PropertyCard';

const EDMONTON_CENTER = [-113.4938, 53.5461];
const DARK_BASEMAP_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

function compactPrice(price) {
  const n = Number(price) || 0;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1000)}K`;
  return `$${n}`;
}

/**
 * Real Tilted Dark-Mode Edmonton Street Map (MapLibre GL + free CARTO Dark Matter tiles)
 * Renders every live CREA DDF® listing with real GPS coordinates as a clickable glowing $ pill.
 */
export default function EdmontonStreetMap({ listings = [], onOpenDetail }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  const [selectedProperty, setSelectedProperty] = useState(null);
  const [isTilted, setIsTilted] = useState(true);

  const geoListings = listings.filter(
    (l) =>
      Number.isFinite(Number(l.Latitude)) &&
      Number.isFinite(Number(l.Longitude)) &&
      Number(l.Latitude) !== 0 &&
      Number(l.Longitude) !== 0,
  );

  // Initialize MapLibre once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: DARK_BASEMAP_STYLE,
      center: EDMONTON_CENTER,
      zoom: 10.7,
      pitch: 46,
      bearing: -12,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync live CREA DDF® listing price pill markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    geoListings.forEach((item) => {
      const price = Number(item.ListPrice) || 0;
      const isLux = price >= 900_000;
      const isActive = selectedProperty?.ListingId === item.ListingId;

      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = compactPrice(price);
      el.className = [
        'realty-map-pill',
        isLux ? 'realty-map-pill-gold' : 'realty-map-pill-cyan',
        isActive ? 'realty-map-pill-active' : '',
      ].join(' ');

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        setSelectedProperty(item);
        map.flyTo({
          center: [Number(item.Longitude), Number(item.Latitude)],
          zoom: Math.max(map.getZoom(), 13.2),
          pitch: isTilted ? 52 : 0,
          duration: 850,
          essential: true,
        });
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([Number(item.Longitude), Number(item.Latitude)])
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [geoListings, selectedProperty?.ListingId, isTilted]);

  const handleToggleTilt = () => {
    const next = !isTilted;
    setIsTilted(next);
    mapRef.current?.easeTo({
      pitch: next ? 46 : 0,
      bearing: next ? -12 : 0,
      duration: 600,
    });
  };

  const handleResetView = () => {
    setSelectedProperty(null);
    mapRef.current?.flyTo({
      center: EDMONTON_CENTER,
      zoom: 10.7,
      pitch: isTilted ? 46 : 0,
      bearing: isTilted ? -12 : 0,
      duration: 800,
    });
  };

  const primaryPhoto =
    selectedProperty?.Media && selectedProperty.Media.length > 0
      ? selectedProperty.Media[0].MediaURL
      : 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80';

  return (
    <div className="relative h-[460px] w-full overflow-hidden rounded-[2rem] border border-white/15 bg-[#080C14] shadow-glass md:h-[520px]">
      {/* Live MapLibre GL Canvas */}
      <div ref={mapContainerRef} className="h-full w-full" />

      {/* Subtle top-left controls */}
      <div className="absolute left-3.5 top-3.5 z-10 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#07090E]/85 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          {geoListings.length} Live Homes on Map
        </span>

        <button
          type="button"
          onClick={handleToggleTilt}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#07090E]/85 px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-md transition-colors hover:border-cyanGlow/60 hover:text-cyanGlow"
        >
          <Layers className="h-3.5 w-3.5 text-cyanGlow" />
          {isTilted ? '3D Tilt' : '2D Flat'}
        </button>

        {selectedProperty && (
          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-[#07090E]/85 px-3 py-1.5 text-[11px] font-semibold text-gold backdrop-blur-md hover:bg-gold/15"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        )}
      </div>

      {/* Floating Property Preview Card when a $ pin is clicked */}
      {selectedProperty ? (
        <div className="obsidian-glass-strong absolute bottom-3.5 left-3.5 right-3.5 z-20 flex items-center gap-3.5 rounded-2xl border-gold/40 p-3 sm:right-auto sm:w-[360px]">
          <img
            src={primaryPhoto}
            alt={selectedProperty.UnparsedAddress}
            className="h-20 w-24 shrink-0 rounded-xl object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-base font-bold text-gold">
                {formatCAD(selectedProperty.ListPrice)}
              </p>
              <button
                type="button"
                onClick={() => setSelectedProperty(null)}
                aria-label="Close preview"
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="truncate text-xs font-semibold text-white">
              {selectedProperty.UnparsedAddress}
            </p>
            <p className="mt-0.5 flex items-center gap-2.5 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1">
                <BedDouble className="h-3 w-3 text-cyanGlow" />
                {selectedProperty.BedroomsTotal}
              </span>
              <span className="inline-flex items-center gap-1">
                <Bath className="h-3 w-3 text-cyanGlow" />
                {selectedProperty.BathroomsTotalInteger}
              </span>
              <span className="inline-flex items-center gap-1">
                <Maximize2 className="h-3 w-3 text-cyanGlow" />
                {Number(selectedProperty.LivingArea || 0).toLocaleString()}
              </span>
            </p>
            <button
              type="button"
              onClick={() => onOpenDetail && onOpenDetail(selectedProperty)}
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-cyanGlow hover:underline"
            >
              View Full Listing <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      ) : (
        <div className="pointer-events-none absolute bottom-3.5 left-3.5 right-3.5 z-10 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/15 bg-[#07090E]/82 px-3.5 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-md">
            Tap any <strong>$ price pin</strong> to preview the home
          </span>
          <span className="hidden items-center gap-3 rounded-full border border-white/10 bg-[#07090E]/82 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-md sm:inline-flex">
            <span className="inline-flex items-center gap-1">
              <i className="h-2 w-2 rounded-full bg-gold" /> $900K+
            </span>
            <span className="inline-flex items-center gap-1">
              <i className="h-2 w-2 rounded-full bg-cyanGlow" /> &lt; $900K
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
