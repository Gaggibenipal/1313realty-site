import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calculator } from 'lucide-react';
import { formatCAD } from './PropertyCard';

export default function MortgageCalculator({ onBookConsult, externalPrice = null }) {
  const [homePrice, setHomePrice] = useState(750000);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(4.65);
  const [amortization, setAmortization] = useState(25);

  useEffect(() => {
    if (externalPrice && externalPrice > 0) {
      const clamped = Math.min(Math.max(Math.round(externalPrice / 5000) * 5000, 300000), 2500000);
      setHomePrice(clamped);
    }
  }, [externalPrice]);

  const calc = useMemo(() => {
    const downPayment = (homePrice * downPaymentPct) / 100;
    const principal = Math.max(homePrice - downPayment, 0);
    // Canadian semi-annual compounding converted to effective monthly rate
    const monthlyRate = Math.pow(1 + interestRate / 100 / 2, 2 / 12) - 1;
    const totalMonths = amortization * 12;

    const monthlyMortgage =
      monthlyRate > 0
        ? (principal * (monthlyRate * Math.pow(1 + monthlyRate, totalMonths))) /
          (Math.pow(1 + monthlyRate, totalMonths) - 1)
        : principal / totalMonths;

    const estPropertyTax = (homePrice * 0.0089) / 12; // Edmonton approx. effective rate
    const estInsuranceHeat = 240;
    const totalMonthly = monthlyMortgage + estPropertyTax + estInsuranceHeat;

    const mortgageShare = totalMonthly > 0 ? monthlyMortgage / totalMonthly : 0.8;
    const taxShare = totalMonthly > 0 ? estPropertyTax / totalMonthly : 0.15;

    return {
      downPayment,
      principal,
      monthlyMortgage,
      estPropertyTax,
      estInsuranceHeat,
      totalMonthly,
      mortgageShare,
      taxShare,
    };
  }, [homePrice, downPaymentPct, interestRate, amortization]);

  // SVG Donut Ring constants
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const mortgageDash = circumference * calc.mortgageShare;
  const taxDash = circumference * calc.taxShare;

  return (
    <section id="calculator" className="relative py-20 md:py-24">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="mb-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3.5 py-1 text-xs font-medium text-gold">
            <Calculator className="h-3.5 w-3.5" />
            <span>Interactive Buying Power</span>
          </div>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
            Model Your Monthly Investment
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-400 md:text-base">
            Calculated with Canadian semi-annual mortgage compounding and estimated Edmonton
            property taxes. For illustrative planning only.
          </p>
        </div>

        <div className="obsidian-glass-strong grid grid-cols-1 gap-8 rounded-[2rem] p-6 md:p-10 lg:grid-cols-12">
          {/* Sliders Column */}
          <div className="space-y-6 lg:col-span-7">
            <SliderField
              label="Home Price"
              valueDisplay={formatCAD(homePrice)}
              min={300000}
              max={2500000}
              step={10000}
              value={homePrice}
              onChange={(v) => setHomePrice(v)}
            />

            <SliderField
              label={`Down Payment (${downPaymentPct}%)`}
              valueDisplay={formatCAD(calc.downPayment)}
              min={5}
              max={50}
              step={1}
              value={downPaymentPct}
              onChange={(v) => setDownPaymentPct(v)}
              cyan
            />

            <SliderField
              label="Interest Rate (Annual)"
              valueDisplay={`${interestRate.toFixed(2)}%`}
              min={2.5}
              max={8.0}
              step={0.05}
              value={interestRate}
              onChange={(v) => setInterestRate(v)}
            />

            <div>
              <div className="mb-2.5 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-300">Amortization Period</span>
                <span className="font-display font-semibold text-white">{amortization} Years</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[15, 20, 25, 30].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setAmortization(yr)}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition-all ${
                      amortization === yr
                        ? 'border-gold bg-gold/20 text-gold shadow-gold'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {yr} yrs
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Animated Breakdown Ring Column */}
          <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#07090E]/70 p-6 lg:col-span-5">
            <div className="relative flex h-56 w-56 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200">
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="16"
                />
                {/* Principal + Interest segment */}
                <motion.circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="16"
                  strokeLinecap="round"
                  initial={false}
                  animate={{
                    strokeDasharray: `${mortgageDash} ${circumference}`,
                    strokeDashoffset: 0,
                  }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  style={{ filter: 'drop-shadow(0 0 10px rgba(212,175,55,0.45))' }}
                />
                {/* Property Tax segment */}
                <motion.circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="16"
                  strokeLinecap="round"
                  initial={false}
                  animate={{
                    strokeDasharray: `${taxDash} ${circumference}`,
                    strokeDashoffset: -mortgageDash,
                  }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  style={{ filter: 'drop-shadow(0 0 10px rgba(56,189,248,0.45))' }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                  Est. Monthly
                </span>
                <span className="mt-1 font-display text-3xl font-bold text-white">
                  {formatCAD(calc.totalMonthly)}
                </span>
                <span className="mt-0.5 text-[11px] text-slate-400">CAD / month</span>
              </div>
            </div>

            <div className="mt-6 w-full space-y-2.5 text-xs">
              <BreakdownRow
                dotColor="#D4AF37"
                label="Principal & Interest"
                value={formatCAD(calc.monthlyMortgage)}
              />
              <BreakdownRow
                dotColor="#38BDF8"
                label="Est. Edmonton Property Tax"
                value={formatCAD(calc.estPropertyTax)}
              />
              <BreakdownRow
                dotColor="#94A3B8"
                label="Est. Insurance & Utilities"
                value={formatCAD(calc.estInsuranceHeat)}
              />
            </div>

            <button
              type="button"
              onClick={() => onBookConsult('Mortgage Pre-Approval & Buying Power')}
              className="mt-6 w-full rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E6C866] to-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#07090E] shadow-gold transition-all hover:brightness-110"
            >
              Get Pre-Approved with a Partner
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function SliderField({ label, valueDisplay, min, max, step, value, onChange, cyan = false }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-300">{label}</span>
        <span className={`font-display text-base font-bold ${cyan ? 'text-cyanGlow' : 'text-gold'}`}>
          {valueDisplay}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`glow-slider ${cyan ? 'glow-slider-cyan' : ''}`}
      />
    </div>
  );
}

function BreakdownRow({ dotColor, label, value }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2.5">
      <div className="flex items-center gap-2 text-slate-300">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: dotColor }} />
        <span>{label}</span>
      </div>
      <span className="font-semibold text-white">{value}</span>
    </div>
  );
}
