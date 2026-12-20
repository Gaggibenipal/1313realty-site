import React from 'react';
import { Compass, MapPin, Phone, Mail, ShieldCheck } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';

export default function ComplianceFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative border-t border-white/10 bg-[#05070B] pb-12 pt-16">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="grid grid-cols-1 gap-10 pb-12 md:grid-cols-12">
          {/* Brand & Contact */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold/40 bg-gold/10 text-gold">
                <Compass className="h-4.5 w-4.5" strokeWidth={1.8} />
              </span>
              <div>
                <p className="font-display text-base font-bold tracking-[0.18em] text-white">
                  {siteConfig.brandName}
                </p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">
                  {siteConfig.domain}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 text-sm text-slate-300">
              <p className="font-semibold text-white">
                {siteConfig.brokerageName} — {siteConfig.agentName}, {siteConfig.agentTitle}
              </p>
              <p className="flex items-start gap-2 text-slate-400">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyanGlow" />
                <span>{siteConfig.brokerageAddress}</span>
              </p>
              <p className="flex items-center gap-2 text-slate-400">
                <Phone className="h-4 w-4 shrink-0 text-gold" />
                <a
                  href={`tel:${siteConfig.phone.replace(/[^\d+]/g, '')}`}
                  className="hover:text-white"
                >
                  {siteConfig.phone}
                </a>
              </p>
              <p className="flex items-center gap-2 text-slate-400">
                <Mail className="h-4 w-4 shrink-0 text-gold" />
                <a href={`mailto:${siteConfig.email}`} className="hover:text-white">
                  {siteConfig.email}
                </a>
              </p>
            </div>
          </div>

          {/* Regulatory & Browse-Wrap Terms */}
          <div className="space-y-4 md:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyanGlow">
                <ShieldCheck className="h-4 w-4" />
                <span>CREA, RAE & RECA Compliance Notice</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                The trademarks <strong className="text-slate-200">MLS®</strong>,{' '}
                <strong className="text-slate-200">Multiple Listing Service®</strong> and the
                associated logos are owned by The Canadian Real Estate Association (CREA) and
                identify the quality of services provided by real estate professionals who are
                members of CREA.
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                The trademarks <strong className="text-slate-200">REALTOR®</strong>,{' '}
                <strong className="text-slate-200">REALTORS®</strong>, and the{' '}
                <strong className="text-slate-200">REALTOR®</strong> logo are controlled by The
                Canadian Real Estate Association (CREA) and identify real estate professionals who
                are members of CREA. Used under license.
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                Data provided by The Canadian Real Estate Association’s Data Distribution Facility
                (DDF®) and REALTORS® Association of Edmonton (RAE). Data is deemed reliable but is
                not guaranteed accurate by the REALTORS® Association of Edmonton, CREA, or{' '}
                {siteConfig.brokerageName}.
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                {siteConfig.recaLicenseNote}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Legal / Browse-Wrap Bar */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-[11px] text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {year} {siteConfig.brokerageName} ({siteConfig.domain}). All rights reserved.
          </p>
          <p className="max-w-xl sm:text-right">
            By continuing to browse or use this website, you agree to our{' '}
            <a href="#sphere" className="underline decoration-slate-600 hover:text-slate-300">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="#sphere" className="underline decoration-slate-600 hover:text-slate-300">
              Privacy Policy
            </a>
            . Listings are intended for consumers’ personal, non-commercial use.
          </p>
        </div>
      </div>
    </footer>
  );
}
