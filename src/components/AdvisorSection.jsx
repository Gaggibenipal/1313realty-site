import React, { useState } from 'react';
import { Phone, Mail, Calendar, ShieldCheck, MapPin, Award, Instagram, Facebook, Star } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';

/**
 * Reusable Avatar that gracefully falls back to Champagne Gold initials
 * until the user drops their headshot into `public/agent-photo.jpg`.
 */
export function AgentAvatar({ size = 'md', showStatus = true }) {
  const [imgError, setImgError] = useState(false);
  const dim =
    size === 'lg'
      ? 'h-28 w-28 md:h-36 md:w-36 text-3xl rounded-3xl'
      : 'h-12 w-12 text-sm rounded-full';

  return (
    <div
      className={`relative shrink-0 overflow-hidden border-2 border-gold/80 bg-gradient-to-br from-[#1B2436] to-[#0C111C] shadow-gold ${dim}`}
    >
      {!imgError && siteConfig.agentPhoto ? (
        <img
          src={siteConfig.agentPhoto}
          alt={`${siteConfig.agentName}, ${siteConfig.agentTitle}`}
          onError={() => setImgError(true)}
          style={{
            objectPosition: '76% 18%',
            transformOrigin: '76% 24%',
          }}
          className="h-full w-full scale-[2.1] object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-display font-bold tracking-wider text-gold">
          {siteConfig.agentInitials || '13'}
        </div>
      )}
      {showStatus && size !== 'lg' && (
        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#07090E] bg-emerald-400" />
      )}
    </div>
  );
}

/**
 * Option C — Dedicated "Meet Your Advisor" Editorial Glass Section
 */
export default function AdvisorSection({ onBookConsult }) {
  return (
    <section id="advisor" className="relative py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="obsidian-glass-strong relative overflow-hidden rounded-[2rem] border-gold/20 p-6 md:p-10">
          {/* Subtle corner ambient glow */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-cyanGlow/10 blur-3xl" />

          <div className="relative z-10 flex flex-col items-start gap-7 md:flex-row md:items-center md:gap-10">
            <AgentAvatar size="lg" />

            <div className="flex-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyanGlow/30 bg-cyanGlow/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-cyanGlow">
                <Award className="h-3.5 w-3.5" />
                <span>Meet Your Edmonton Advisor</span>
              </div>

              <h2 className="mt-3 font-display text-2xl font-bold text-white md:text-3xl">
                {siteConfig.agentName}{' '}
                <span className="text-lg font-medium text-gold md:text-xl">
                  • {siteConfig.agentTitle}
                </span>
              </h2>

              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-cyanGlow" />
                  {siteConfig.brokerageName} — {siteConfig.city}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                  RECA Licensed Brokerage
                </span>
              </p>

              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 md:text-base">
                {siteConfig.agentBio}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onBookConsult('Direct Consult — Meet Your Advisor')}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E6C866] to-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#07090E] shadow-gold transition-all hover:brightness-110"
                >
                  <Calendar className="h-4 w-4" />
                  Book Private Consult
                </button>

                <a
                  href={`tel:${siteConfig.phone.replace(/[^\d+]/g, '')}`}
                  className="obsidian-glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-cyanGlow/50 hover:text-white"
                >
                  <Phone className="h-4 w-4 text-cyanGlow" />
                  {siteConfig.phone}
                </a>

                <a
                  href={`mailto:${siteConfig.email}`}
                  className="obsidian-glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-gold/50 hover:text-white"
                >
                  <Mail className="h-4 w-4 text-gold" />
                  {siteConfig.email}
                </a>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-300">
                <a
                  href={siteConfig.social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="obsidian-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors hover:border-gold/50 hover:text-white"
                >
                  <Instagram className="h-3.5 w-3.5 text-gold" />
                  Instagram
                </a>
                <a
                  href={siteConfig.social.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="obsidian-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors hover:border-cyanGlow/50 hover:text-white"
                >
                  <Facebook className="h-3.5 w-3.5 text-cyanGlow" />
                  Facebook
                </a>
                <a
                  href={siteConfig.social.google}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="obsidian-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors hover:border-gold/50 hover:text-white"
                >
                  <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                  5.0 Google Reviews
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
