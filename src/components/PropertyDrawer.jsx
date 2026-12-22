import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  BedDouble,
  Bath,
  Maximize2,
  Calendar,
  Car,
  Building2,
  Sparkles,
  FileText,
  Bookmark,
  Calculator,
  Share2,
  Check,
  Heart,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import RealtorBadge from './RealtorBadge';
import { formatCAD } from './PropertyCard';

export default function PropertyDrawer({
  property,
  onClose,
  onOpenLead,
  onCalculateHome,
  isSaved = false,
  onToggleSave,
}) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);

  const handleShare = () => {
    if (!property) return;
    const url = `${window.location.origin}/?mls=${encodeURIComponent(property.ListingId)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    setActiveImageIdx(0);
  }, [property?.ListingKey]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (property) {
      window.addEventListener('keydown', onKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [property, onClose]);

  const images =
    property?.Media && property.Media.length > 0
      ? property.Media
      : [
          {
            MediaURL:
              'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
            ShortDescription: property?.UnparsedAddress || 'Property photo',
          },
        ];

  return (
    <AnimatePresence>
      {property && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="obsidian-glass-strong relative z-10 flex h-full w-full max-w-3xl flex-col overflow-y-auto border-l border-white/15 lg:max-w-4xl"
          >
            {/* Top Sticky Close Bar */}
            <div className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-[#07090E]/90 px-5 py-4 backdrop-blur-xl">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-cyanGlow">
                  {property.Neighborhood} • {property.PropertyType}
                </span>
                <p className="text-xs font-medium text-slate-300">
                  MLS® #{property.ListingId}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Copy shareable listing link"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-slate-200 hover:border-cyanGlow/50 hover:text-cyanGlow"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
                  {copied ? 'Copied!' : 'Share'}
                </button>
                {onToggleSave && (
                  <button
                    type="button"
                    onClick={() => onToggleSave(property)}
                    aria-label={isSaved ? 'Remove from shortlist' : 'Save to shortlist'}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                      isSaved
                        ? 'border-gold bg-gold/20 text-gold'
                        : 'border-white/15 bg-white/5 text-slate-200 hover:border-gold/50 hover:text-gold'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isSaved ? 'fill-gold' : ''}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close property drawer"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:border-gold/50 hover:text-white"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* Hero Image Gallery (Touch Swipe + Thumb-Friendly Arrows + Counter) */}
            <div
              className="relative h-72 w-full shrink-0 select-none overflow-hidden bg-[#0C1018] sm:h-80 lg:h-[420px]"
              onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchStartX === null || images.length <= 1) return;
                const delta = e.changedTouches[0].clientX - touchStartX;
                if (Math.abs(delta) > 40) {
                  setActiveImageIdx((prev) =>
                    delta < 0
                      ? (prev + 1) % images.length
                      : (prev - 1 + images.length) % images.length,
                  );
                }
                setTouchStartX(null);
              }}
            >
              <img
                src={images[activeImageIdx]?.MediaURL}
                alt={images[activeImageIdx]?.ShortDescription || property.UnparsedAddress}
                className="h-full w-full object-cover transition-opacity duration-200"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F18] via-transparent to-transparent" />

              {images.length > 1 && (
                <>
                  {/* Large thumb-friendly Prev / Next buttons */}
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length)
                    }
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#07090E]/70 text-white backdrop-blur-md transition-transform active:scale-90 hover:border-gold hover:bg-[#07090E]/90"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveImageIdx((prev) => (prev + 1) % images.length)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#07090E]/70 text-white backdrop-blur-md transition-transform active:scale-90 hover:border-gold hover:bg-[#07090E]/90"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  {/* Clean Photo Counter + Swipe Hint */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <span className="rounded-full border border-white/15 bg-[#07090E]/75 px-3 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md sm:hidden">
                      Swipe photo →
                    </span>
                    <span className="ml-auto rounded-full border border-white/20 bg-[#07090E]/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                      {activeImageIdx + 1} / {images.length}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Content */}
            <div className="flex flex-1 flex-col p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {property.UnparsedAddress}
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    {property.City}, {property.StateOrProvince || 'AB'} {property.PostalCode}
                  </p>
                </div>
                <p className="font-display text-3xl font-bold text-gold">
                  {formatCAD(property.ListPrice)}
                </p>
              </div>

              {/* Spec Tiles */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <SpecTile icon={BedDouble} label="Bedrooms" value={property.BedroomsTotal} />
                <SpecTile icon={Bath} label="Bathrooms" value={property.BathroomsTotalInteger} />
                <SpecTile
                  icon={Maximize2}
                  label="Living Area"
                  value={`${Number(property.LivingArea || 0).toLocaleString()} sq ft`}
                />
                {property.YearBuilt && (
                  <SpecTile icon={Calendar} label="Year Built" value={property.YearBuilt} />
                )}
                {Number(property.GarageSpaces) > 0 && (
                  <SpecTile
                    icon={Car}
                    label="Parking / Garage"
                    value={`${property.GarageSpaces} ${Number(property.GarageSpaces) === 1 ? 'Stall' : 'Stalls'}`}
                  />
                )}
                <SpecTile icon={Building2} label="MLS® #" value={property.ListingId} />
              </div>

              {/* Description */}
              <div className="mt-6">
                <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Property Overview
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {property.PublicRemarks ||
                    'Contact 1313 Realty for full architectural specifications, floor plans, and private showing availability.'}
                </p>
              </div>

              {/* IDX / DDF-Safe Lead Generation CTAs */}
              <div className="mt-7 space-y-2.5">
                <button
                  type="button"
                  onClick={() => onOpenLead('Book Private Tour', property)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E6C866] to-[#D4AF37] px-5 py-3.5 text-sm font-semibold text-[#07090E] shadow-gold transition-all hover:brightness-110"
                >
                  <Sparkles className="h-4 w-4" />
                  Book Private Tour
                </button>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => onOpenLead('Get Full Disclosure & Comps', property)}
                    className="obsidian-glass flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-slate-100 transition-colors hover:border-cyanGlow/50 hover:text-cyanGlow"
                  >
                    <FileText className="h-4 w-4" />
                    Get Full Disclosure & Comps
                  </button>
                  {onCalculateHome ? (
                    <button
                      type="button"
                      onClick={() => onCalculateHome(property)}
                      className="obsidian-glass flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-slate-100 transition-colors hover:border-cyanGlow/50 hover:text-cyanGlow"
                    >
                      <Calculator className="h-4 w-4 text-cyanGlow" />
                      Calculate This Home
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenLead('Save Home & Alerts', property)}
                      className="obsidian-glass flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-slate-100 transition-colors hover:border-gold/50 hover:text-gold"
                    >
                      <Bookmark className="h-4 w-4" />
                      Save Home & Alerts
                    </button>
                  )}
                </div>
              </div>

              {/* Mandatory CREA DDF® Listing Attribution */}
              <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Listing Courtesy Of
                </p>
                <p className="mt-1.5 text-sm font-semibold text-white">
                  {property.ListOfficeName}
                </p>
                <p className="text-xs text-slate-300">{property.ListAgentFullName}</p>
                <p className="mt-1 text-xs text-slate-400">
                  MLS® Number: <strong className="text-slate-200">{property.ListingId}</strong>
                </p>
                <div className="mt-3.5">
                  <RealtorBadge url={property.ListingURL} mlsId={property.ListingId} />
                </div>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function SpecTile({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3">
      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
        <Icon className="h-3.5 w-3.5 text-cyanGlow" />
        <span>{label}</span>
      </div>
      <p className="mt-1 font-display text-sm font-semibold text-[#F8FAFC]">{value}</p>
    </div>
  );
}
