import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BedDouble, Bath, Maximize2, Building2, ArrowUpRight, Heart } from 'lucide-react';
import RealtorBadge from './RealtorBadge';

export function formatCAD(price) {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 0,
  }).format(Number(price) || 0);
}

export default function PropertyCard({ property, index, onOpenDetail, isSaved = false, onToggleSave }) {
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
  const primaryImage =
    property.Media && property.Media.length > 0
      ? property.Media[0].MediaURL
      : 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80';

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - y) * 7,
      rotateY: (x - 0.5) * 7,
      glowX: x * 100,
      glowY: y * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.3) }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => onOpenDetail(property)}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
        transition: 'transform 0.18s ease-out',
      }}
      className="obsidian-glass group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl transition-colors hover:border-white/20"
    >
      {/* Dynamic cursor spotlight */}
      <div
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(360px circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(56, 189, 248, 0.12), transparent 60%)`,
        }}
      />

      {/* Image Header */}
      <div className="relative h-56 overflow-hidden bg-[#0C1018]">
        <img
          src={primaryImage}
          alt={property.UnparsedAddress}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090E] via-[#07090E]/20 to-transparent" />

        {/* Neighborhood & Type Pills */}
        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
          <span className="rounded-full border border-white/20 bg-[#07090E]/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
            {property.Neighborhood || property.City}
          </span>
          <span className="rounded-full border border-cyanGlow/30 bg-cyanGlow/15 px-2.5 py-1 text-[11px] font-medium text-cyanGlow backdrop-blur-md">
            {property.PropertyType}
          </span>
        </div>

        {/* Save Heart + Open Icon */}
        <div className="absolute right-3.5 top-3.5 flex items-center gap-1.5">
          {onToggleSave && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(property);
              }}
              aria-label={isSaved ? 'Remove from shortlist' : 'Save to shortlist'}
              className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all ${
                isSaved
                  ? 'border-gold bg-gold/25 text-gold shadow-gold'
                  : 'border-white/20 bg-[#07090E]/70 text-slate-200 hover:border-gold/60 hover:text-gold'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-gold' : ''}`} />
            </button>
          )}
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#07090E]/70 text-slate-200 backdrop-blur-md transition-all group-hover:border-gold group-hover:bg-gold group-hover:text-[#07090E]">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>

        {/* Price Overlay */}
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
          <p className="font-display text-2xl font-bold tracking-tight text-gold drop-shadow-sm">
            {formatCAD(property.ListPrice)}
          </p>
          <span className="rounded-md bg-[#07090E]/75 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-slate-300 backdrop-blur-md">
            MLS® #{property.ListingId}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="relative z-20 flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-semibold leading-snug text-[#F8FAFC] transition-colors group-hover:text-white">
          {property.UnparsedAddress}
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          {property.City}, {property.StateOrProvince || 'AB'} {property.PostalCode}
        </p>

        {/* Key Specs */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3 text-xs text-slate-200">
          <div className="flex items-center gap-1.5">
            <BedDouble className="h-3.5 w-3.5 text-cyanGlow" />
            <span>
              <strong>{property.BedroomsTotal}</strong> Beds
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Bath className="h-3.5 w-3.5 text-cyanGlow" />
            <span>
              <strong>{property.BathroomsTotalInteger}</strong> Baths
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Maximize2 className="h-3.5 w-3.5 text-cyanGlow" />
            <span>
              <strong>{Number(property.LivingArea || 0).toLocaleString()}</strong> sf
            </span>
          </div>
        </div>

        {/* Mandatory CREA DDF® Brokerage Attribution & REALTOR.ca Badge */}
        <div className="mt-auto pt-4">
          <div className="flex items-start gap-2 border-t border-white/[0.08] pt-3.5 text-[11px] leading-snug text-slate-400">
            <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-300">{property.ListOfficeName}</p>
              <p className="truncate text-slate-400">{property.ListAgentFullName}</p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <RealtorBadge url={property.ListingURL} mlsId={property.ListingId} compact />
            <span className="text-[11px] font-semibold text-gold transition-transform group-hover:translate-x-0.5">
              Details →
            </span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
