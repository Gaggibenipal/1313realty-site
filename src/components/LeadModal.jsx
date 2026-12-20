import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, Send, ShieldCheck } from 'lucide-react';
import { trackEvent } from '../utils/analytics';

const WEBHOOK_URL = import.meta.env.VITE_LEAD_WEBHOOK_URL;

export default function LeadModal({ isOpen, onClose, sourceAction, property }) {
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    preferred_date: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSubmitted(false);
      setErrorMsg('');
      const defaultMsg = property
        ? `I'm interested in ${property.UnparsedAddress} (MLS® #${property.ListingId}) regarding: ${sourceAction}.`
        : `I'd like to connect with 1313 Realty regarding: ${sourceAction}.`;
      setFormState({
        name: '',
        email: '',
        phone: '',
        preferred_date: '',
        message: defaultMsg,
      });
    }
  }, [isOpen, sourceAction, property]);

  const handleChange = (e) => {
    setFormState((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    const payload = {
      'form-name': 'property-lead',
      name: formState.name,
      email: formState.email,
      phone: formState.phone,
      preferred_date: formState.preferred_date,
      message: formState.message,
      clicked_property_address: property?.UnparsedAddress || 'General Inquiry',
      clicked_mls_number: property?.ListingId || 'N/A',
      source_action: sourceAction || 'General Consult',
      page_url: typeof window !== 'undefined' ? window.location.href : '',
    };

    try {
      // Submit URL-encoded payload to Netlify Forms (works seamlessly on Netlify; gracefully succeeds locally)
      if (!import.meta.env.DEV) {
        const encoded = new URLSearchParams(payload).toString();
        const res = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: encoded,
        });
        if (!res.ok) throw new Error('Form submission failed. Please try again.');
      }

      // Optional CRM/Webhook forwarding
      if (WEBHOOK_URL) {
        fetch(WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).catch(() => {});
      }

      trackEvent('lead_submitted', {
        source_action: payload.source_action,
        clicked_mls_number: payload.clicked_mls_number,
        clicked_property_address: payload.clicked_property_address,
      });

      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err.message || 'Could not submit inquiry. Please email us directly.');
    } finally {
      setSubmitting(false);
    }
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
            className="obsidian-glass-strong relative z-10 w-full max-w-lg rounded-3xl p-6 md:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:border-gold/50 hover:text-white"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            {submitted ? (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/15 text-emerald-300">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-white">
                  Request Received
                </h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-slate-300">
                  Thank you, {formState.name || 'there'}. A 1313 Realty advisor will reach out
                  shortly with tailored details for{' '}
                  <strong className="text-gold">
                    {property ? property.UnparsedAddress : 'your Edmonton home search'}
                  </strong>
                  .
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 rounded-xl bg-gold px-6 py-2.5 text-sm font-semibold text-[#07090E] shadow-gold hover:brightness-110"
                >
                  Back to Listings
                </button>
              </div>
            ) : (
              <>
                <span className="inline-block rounded-full border border-cyanGlow/30 bg-cyanGlow/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-cyanGlow">
                  {sourceAction}
                </span>
                <h3 className="mt-3 font-display text-2xl font-bold text-white">
                  Connect with 1313 Realty
                </h3>
                {property && (
                  <p className="mt-1 text-xs text-slate-300">
                    Re: <strong className="text-gold">{property.UnparsedAddress}</strong> • MLS® #
                    {property.ListingId}
                  </p>
                )}

                <form
                  name="property-lead"
                  method="POST"
                  data-netlify="true"
                  netlify-honeypot="bot-field"
                  onSubmit={handleSubmit}
                  className="mt-5 space-y-3.5"
                >
                  {/* Required Netlify hidden fields */}
                  <input type="hidden" name="form-name" value="property-lead" />
                  <input type="hidden" name="bot-field" />
                  <input
                    type="hidden"
                    name="clicked_property_address"
                    value={property?.UnparsedAddress || 'General Inquiry'}
                  />
                  <input
                    type="hidden"
                    name="clicked_mls_number"
                    value={property?.ListingId || 'N/A'}
                  />
                  <input type="hidden" name="source_action" value={sourceAction || ''} />

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-slate-300">
                        Full Name *
                      </span>
                      <input
                        type="text"
                        name="name"
                        required
                        value={formState.name}
                        onChange={handleChange}
                        placeholder="Jordan Taylor"
                        className="w-full rounded-xl border border-white/15 bg-[#07090E]/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-slate-300">
                        Phone Number
                      </span>
                      <input
                        type="tel"
                        name="phone"
                        value={formState.phone}
                        onChange={handleChange}
                        placeholder="(780) 555-0199"
                        className="w-full rounded-xl border border-white/15 bg-[#07090E]/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-slate-300">
                        Email Address *
                      </span>
                      <input
                        type="email"
                        name="email"
                        required
                        value={formState.email}
                        onChange={handleChange}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-white/15 bg-[#07090E]/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-slate-300">
                        Preferred Date / Time
                      </span>
                      <input
                        type="text"
                        name="preferred_date"
                        value={formState.preferred_date}
                        onChange={handleChange}
                        placeholder="e.g., This Saturday PM"
                        className="w-full rounded-xl border border-white/15 bg-[#07090E]/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-gold"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-slate-300">Message</span>
                    <textarea
                      name="message"
                      rows={3}
                      value={formState.message}
                      onChange={handleChange}
                      className="w-full resize-none rounded-xl border border-white/15 bg-[#07090E]/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold"
                    />
                  </label>

                  {errorMsg && (
                    <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#E6C866] to-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#07090E] shadow-gold transition-all hover:brightness-110 disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {submitting ? 'Submitting...' : 'Submit Private Inquiry'}
                  </button>

                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                    <ShieldCheck className="h-3.5 w-3.5 text-cyanGlow" />
                    Your privacy is respected under Alberta PIPA & RECA guidelines.
                  </p>
                </form>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
