import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, ArrowRight, RotateCcw, MapPin } from 'lucide-react';

const BUDGET_OPTIONS = [
  { label: 'Under $500K', max: 500000 },
  { label: '$500K – $750K', max: 750000 },
  { label: '$750K – $1.1M', max: 1100000 },
  { label: '$1.1M+ Luxury', max: 99999999 },
];

const VIBE_OPTIONS = [
  { label: 'Modern Condo / Skyline', hint: 'Walkable & low maintenance', keyword: 'apartment' },
  { label: 'Family Detached Home', hint: 'Yard, space & schools', keyword: 'house' },
  { label: 'Row / Townhouse', hint: 'Smart starter or investment', keyword: 'row' },
  { label: 'Surprise Me', hint: 'Best active inventory', keyword: '' },
];

export default function NeighborhoodQuiz({ isOpen, onClose, listings = [], onApplyMatch }) {
  const [step, setStep] = useState(0);
  const [budget, setBudget] = useState(null);
  const [vibe, setVibe] = useState(null);
  const [match, setMatch] = useState(null);

  const reset = () => {
    setStep(0);
    setBudget(null);
    setVibe(null);
    setMatch(null);
  };

  const handleSelectVibe = (selectedVibe) => {
    setVibe(selectedVibe);

    // Find best matching live DDF® community from current Edmonton inventory
    const filtered = listings.filter((l) => {
      const priceOk = (Number(l.ListPrice) || 0) <= (budget?.max || Infinity);
      const typeOk =
        !selectedVibe.keyword ||
        (l.PropertyType || '').toLowerCase().includes(selectedVibe.keyword);
      return priceOk && typeOk;
    });

    const pool = filtered.length > 0 ? filtered : listings;
    const counts = new Map();
    pool.forEach((l) => {
      const name = (l.Neighborhood || l.City || 'Edmonton').trim();
      if (!counts.has(name)) counts.set(name, []);
      counts.get(name).push(l);
    });

    const best = Array.from(counts.entries()).sort((a, b) => b[1].length - a[1].length)[0];
    if (best) {
      const [communityName, items] = best;
      const avg = Math.round(
        items.reduce((acc, i) => acc + (Number(i.ListPrice) || 0), 0) / items.length,
      );
      setMatch({
        neighborhood: communityName,
        count: items.length,
        avgPrice: avg,
        vibeLabel: selectedVibe.label,
        budgetLabel: budget?.label || 'Any Budget',
      });
    } else {
      setMatch({
        neighborhood: 'Downtown',
        count: listings.length,
        avgPrice: 550000,
        vibeLabel: selectedVibe.label,
        budgetLabel: budget?.label || 'Any Budget',
      });
    }
    setStep(2);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.25 }}
            className="obsidian-glass-strong relative z-10 w-full max-w-md rounded-3xl p-6 md:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quiz"
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:border-gold/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-cyanGlow/30 bg-cyanGlow/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-cyanGlow">
              <Sparkles className="h-3 w-3" />
              <span>30-Second Match Quiz</span>
            </div>

            {step === 0 && (
              <div className="mt-4">
                <h3 className="font-display text-2xl font-bold text-white">
                  What’s your ideal budget?
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  We’ll match you with a real Edmonton community from live MLS® listings.
                </p>
                <div className="mt-5 grid grid-cols-1 gap-2.5">
                  {BUDGET_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setBudget(opt);
                        setStep(1);
                      }}
                      className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-left text-sm font-semibold text-slate-100 transition-all hover:border-gold/60 hover:bg-gold/10"
                    >
                      <span>{opt.label}</span>
                      <ArrowRight className="h-4 w-4 text-gold" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="mt-4">
                <h3 className="font-display text-2xl font-bold text-white">
                  Pick your home vibe
                </h3>
                <p className="mt-1 text-xs text-slate-400">Budget: {budget?.label}</p>
                <div className="mt-5 grid grid-cols-1 gap-2.5">
                  {VIBE_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handleSelectVibe(opt)}
                      className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-left transition-all hover:border-cyanGlow/60 hover:bg-cyanGlow/10"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{opt.label}</p>
                        <p className="text-xs text-slate-400">{opt.hint}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-cyanGlow" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && match && (
              <div className="mt-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/40 bg-gold/15 text-gold shadow-gold">
                  <MapPin className="h-7 w-7" />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-cyanGlow">
                  Your Edmonton Match
                </p>
                <h3 className="mt-1 font-display text-3xl font-bold text-white">
                  {match.neighborhood}
                </h3>
                <p className="mt-2 text-xs text-slate-300">
                  {match.count} active MLS® {match.count === 1 ? 'listing' : 'listings'} • Avg{' '}
                  <strong className="text-gold">
                    ${Math.round(match.avgPrice / 1000).toLocaleString()}K
                  </strong>
                </p>

                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyMatch(match.neighborhood);
                      onClose();
                    }}
                    className="w-full rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E6C866] to-[#D4AF37] py-3 text-sm font-semibold text-[#07090E] shadow-gold hover:brightness-110"
                  >
                    Zoom Sphere to {match.neighborhood}
                  </button>
                  <button
                    type="button"
                    onClick={reset}
                    className="inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-400 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Try Again
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
