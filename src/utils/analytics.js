/**
 * Unified Analytics Layer for 1313 Realty
 * Wraps PostHog, Microsoft Clarity, and Google Analytics 4 (GA4).
 * In local dev mode, events are cleanly logged to the console.
 */

const isDev = import.meta.env.DEV;
const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY;
const POSTHOG_HOST = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com';
const CLARITY_ID = import.meta.env.VITE_CLARITY_ID;
const GA4_ID = import.meta.env.VITE_GA4_ID;
const META_PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID;

let initialized = false;

export function initAnalytics() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  // Google Analytics 4
  if (GA4_ID) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID, { send_page_view: true });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`;
    document.head.appendChild(script);
  }

  // Microsoft Clarity
  if (CLARITY_ID) {
    (function (c, l, a, r, i, t, y) {
      c[a] =
        c[a] ||
        function () {
          (c[a].q = c[a].q || []).push(arguments);
        };
      t = l.createElement(r);
      t.async = 1;
      t.src = `https://www.clarity.ms/tag/${i}`;
      y = l.getElementsByTagName(r)[0];
      y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CLARITY_ID);
  }

  // Meta (Facebook / Instagram) Pixel for Housing ads & retargeting
  if (META_PIXEL_ID) {
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  // PostHog (lightweight HTTP capture fallback if SDK isn't bundled)
  if (POSTHOG_KEY && isDev) {
    console.info('[Analytics] PostHog configured for host:', POSTHOG_HOST);
  }
}

/**
 * Track core product & conversion events:
 *  - sphere_node_click
 *  - search_filter_used
 *  - property_view
 *  - lead_submitted
 */
export function trackEvent(eventName, properties = {}) {
  const payload = {
    ...properties,
    timestamp: new Date().toISOString(),
    path: typeof window !== 'undefined' ? window.location.pathname : '/',
  };

  if (isDev) {
    console.log(`%c[1313 Analytics] ${eventName}`, 'color:#38BDF8;font-weight:600;', payload);
  }

  // GA4
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, payload);
  }

  // Microsoft Clarity custom event
  if (typeof window !== 'undefined' && typeof window.clarity === 'function') {
    window.clarity('event', eventName);
  }

  // Meta Pixel standard conversion events
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    if (eventName === 'lead_submitted') {
      window.fbq('track', 'Lead', {
        content_name: properties.source_action || 'Property Inquiry',
        content_ids: properties.clicked_mls_number ? [properties.clicked_mls_number] : undefined,
      });
    } else if (eventName === 'property_view') {
      window.fbq('track', 'ViewContent', {
        content_type: 'product',
        content_ids: properties.mls_number ? [properties.mls_number] : undefined,
        content_name: properties.address || properties.neighborhood,
        value: Number(properties.price) || undefined,
        currency: 'CAD',
      });
    } else if (eventName === 'search_filter_used' && properties.filter_key === 'query') {
      window.fbq('track', 'Search', {
        search_string: String(properties.filter_value || ''),
      });
    } else {
      window.fbq('trackCustom', eventName, payload);
    }
  }

  // PostHog direct capture API (no heavy SDK bundle required in v1)
  if (POSTHOG_KEY && typeof fetch === 'function') {
    fetch(`${POSTHOG_HOST.replace(/\/$/, '')}/capture/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: POSTHOG_KEY,
        event: eventName,
        properties: {
          distinct_id: getOrCreateDistinctId(),
          ...payload,
        },
      }),
      keepalive: true,
    }).catch(() => {});
  }
}

function getOrCreateDistinctId() {
  try {
    const key = 'realty1313_did';
    let id = localStorage.getItem(key);
    if (!id) {
      id = `anon_${Math.random().toString(36).slice(2, 11)}_${Date.now()}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'anonymous';
  }
}
