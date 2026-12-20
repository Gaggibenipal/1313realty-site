import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Compass } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';

const NAV_LINKS = [
  { label: 'Explore Sphere', href: '#sphere' },
  { label: 'Search Homes', href: '#listings' },
  { label: 'Buying Power', href: '#calculator' },
  { label: 'Sell', action: 'sell' },
];

export default function Navbar({ onBookConsult }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (link) => {
    setMobileOpen(false);
    if (link.action === 'sell') {
      onBookConsult('Seller Valuation & Strategy');
      return;
    }
    const target = document.querySelector(link.href);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 px-4 pt-4 md:px-6">
      <motion.nav
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={`mx-auto flex max-w-7xl items-center justify-between rounded-2xl px-4 py-3 transition-all duration-300 md:px-6 ${
          scrolled
            ? 'obsidian-glass-strong border-white/15'
            : 'obsidian-glass border-white/10'
        }`}
      >
        {/* Brand Logo */}
        <a
          href="#sphere"
          className="group flex items-center gap-3 focus:outline-none"
          aria-label="1313 Realty Home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-gold/40 bg-gold/10 text-gold shadow-gold transition-transform duration-300 group-hover:scale-105">
            <Compass className="h-4.5 w-4.5" strokeWidth={1.8} />
          </span>
          <div className="leading-none">
            <span className="block font-display text-base font-bold tracking-[0.18em] text-[#F8FAFC]">
              {siteConfig.brandName}
            </span>
            <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.22em] text-slate-400">
              Edmonton • Alberta
            </span>
          </div>
        </a>

        {/* Desktop Links */}
        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <button
              key={link.label}
              type="button"
              onClick={() => handleLinkClick(link)}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-[#F8FAFC]"
            >
              {link.label}
            </button>
          ))}
        </div>

        {/* Desktop CTA + Mobile Toggle */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onBookConsult('Book Consult — Navbar')}
            className="hidden rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E6C866] to-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#07090E] shadow-gold transition-all duration-200 hover:brightness-110 active:scale-[0.98] sm:inline-flex"
          >
            Book Consult
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </motion.nav>

      {/* Mobile Dropdown */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="obsidian-glass-strong mx-auto mt-2 max-w-7xl rounded-2xl p-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => handleLinkClick(link)}
                  className="rounded-xl px-4 py-3 text-left text-sm font-medium text-slate-200 hover:bg-white/5"
                >
                  {link.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onBookConsult('Book Consult — Mobile Menu');
                }}
                className="mt-2 rounded-xl bg-gold px-4 py-3 text-center text-sm font-semibold text-[#07090E] shadow-gold"
              >
                Book Consult
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
