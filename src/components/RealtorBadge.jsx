import React from 'react';
import { ExternalLink } from 'lucide-react';

/**
 * Mandatory CREA DDF® "Powered by REALTOR.ca" attribution badge & link.
 * Enforces minimum 90px width and opens the corresponding listing on REALTOR.ca.
 */
export default function RealtorBadge({ url, mlsId, compact = false }) {
  const safeUrl =
    url ||
    `https://www.realtor.ca/map#view=list&Currency=CAD&PropertyIds=${encodeURIComponent(mlsId || '')}`;

  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      aria-label={`View MLS ${mlsId || ''} on REALTOR.ca`}
      className={`group inline-flex min-w-[118px] items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 text-[11px] font-medium text-slate-200 transition-all hover:border-cyanGlow/50 hover:bg-cyanGlow/10 hover:text-white ${
        compact ? 'py-1' : 'py-1.5'
      }`}
    >
      <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm bg-[#D9232E] text-[9px] font-bold leading-none text-white">
        R
      </span>
      <span className="whitespace-nowrap tracking-tight">
        Powered by <strong className="font-semibold text-white">REALTOR.ca</strong>
      </span>
      <ExternalLink className="h-3 w-3 shrink-0 text-slate-400 transition-colors group-hover:text-cyanGlow" />
    </a>
  );
}
