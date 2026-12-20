import React from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  RotateCcw,
  Phone,
  Mail,
  Calendar,
  Instagram,
  Facebook,
  Star,
} from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { AgentAvatar } from './AdvisorSection';
import EdmontonStreetMap from './EdmontonStreetMap';

export default function HeroSphere({
  listings = [],
  selectedNodeId,
  onResetSelection,
  onBookConsult,
  onOpenDetail,
  feedSource,
}) {
  return (
    <section
      id="sphere"
      className="relative overflow-hidden bg-radial-obsidian pb-12 pt-28 md:pb-16 md:pt-32"
    >
      <div className="spatial-grid-bg pointer-events-none absolute inset-0 opacity-45" />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 md:px-6 lg:grid-cols-12">
        {/* Left Headline + Compact Advisor Badge + Social Links */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-cyanGlow/30 bg-cyanGlow/10 px-3.5 py-1.5 text-xs font-medium text-cyanGlow">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {feedSource === 'live'
                ? 'Interactive Edmonton MLS® Map'
                : 'Edmonton MLS® Map (Demo)'}
            </span>
          </div>

          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F8FAFC] sm:text-5xl xl:text-[54px]">
            Edmonton Homes,{' '}
            <span className="bg-gradient-to-r from-[#D4AF37] via-[#F2D980] to-[#38BDF8] bg-clip-text text-transparent">
              Right on the Map.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 md:text-base">
            Zoom right into real Edmonton streets, parks, and neighborhoods in sleek dark mode. Tap
            any price pin to preview photos and open the full listing instantly.
          </p>

          {/* Option A — Compact Hero Advisor Badge */}
          <div className="obsidian-glass-strong mt-6 max-w-md rounded-2xl border-white/15 p-4">
            <div className="flex items-center gap-3.5">
              <AgentAvatar size="md" showStatus />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-bold text-white">
                  {siteConfig.agentName}, {siteConfig.agentTitle}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {siteConfig.brokerageName} • {siteConfig.city}
                </p>
              </div>
            </div>
            <div className="mt-3.5 grid grid-cols-3 gap-2 text-xs font-semibold">
              <a
                href={`tel:${siteConfig.phone.replace(/[^\d+]/g, '')}`}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-slate-200 transition-colors hover:border-cyanGlow/50 hover:text-white"
              >
                <Phone className="h-3.5 w-3.5 text-cyanGlow" />
                Call
              </a>
              <a
                href={`mailto:${siteConfig.email}`}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-slate-200 transition-colors hover:border-gold/50 hover:text-white"
              >
                <Mail className="h-3.5 w-3.5 text-gold" />
                Email
              </a>
              <button
                type="button"
                onClick={() => onBookConsult('Book Consult — Hero Badge')}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E6C866] to-[#D4AF37] py-2 text-[#07090E] shadow-gold transition-all hover:brightness-110"
              >
                <Calendar className="h-3.5 w-3.5" />
                Book
              </button>
            </div>

            {/* Social Links Row */}
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] font-medium text-slate-300">
              <a
                href={siteConfig.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] py-1.5 transition-colors hover:border-gold/50 hover:text-white"
              >
                <Instagram className="h-3.5 w-3.5 text-gold" />
                Instagram
              </a>
              <a
                href={siteConfig.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] py-1.5 transition-colors hover:border-cyanGlow/50 hover:text-white"
              >
                <Facebook className="h-3.5 w-3.5 text-cyanGlow" />
                Facebook
              </a>
              <a
                href={siteConfig.social.google}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] py-1.5 transition-colors hover:border-gold/50 hover:text-white"
              >
                <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                5.0 Google
              </a>
            </div>
          </div>

          {selectedNodeId && (
            <div className="mt-4">
              <button
                type="button"
                onClick={onResetSelection}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyanGlow hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
              </button>
            </div>
          )}
        </motion.div>

        {/* Right Real Tilted Dark-Mode Edmonton Street Map */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="relative lg:col-span-7"
        >
          <EdmontonStreetMap listings={listings} onOpenDetail={onOpenDetail} />
        </motion.div>
      </div>
    </section>
  );
}
