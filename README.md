# 1313 Realty (1313realty.ca) — Version 1

A futuristic, **CREA DDF® & RECA-compliant** real estate web application for Edmonton, Alberta built with **React 18 + Vite + Tailwind CSS + Framer Motion + Three.js (`@react-three/fiber` / `@react-three/drei`)** and a server-side **Netlify Function** for the CREA DDF® RESO Web API.

## Quick Start (Local Testing)

```bash
npm install
cp .env.example .env
npm run dev
```

By default, `DDF_MODE=mock` returns 12 realistic Edmonton listings (*Windermere*, *Glenora*, *Chapelle*, *Garneau*, *Griesbach*, *Downtown*) via `/api/ddf-listings` using the exact same JSON schema as live CREA DDF®.

To test with the Netlify CLI runtime locally:

```bash
npx netlify dev
```

## Live CREA DDF® Integration

Set the following **server-side** environment variables in Netlify (`Site configuration → Environment variables`) or your local `.env` (**never commit `.env`**):

- `CREA_DDF_USERNAME` — CREA DDF® feed username (`client_id`)
- `CREA_DDF_PASSWORD` — CREA DDF® feed password (`client_secret`)
- `DDF_MODE=live`

Credentials are read **exclusively** inside `netlify/functions/ddf-listings.js` and are never exposed to client-side code. The function automatically:
1. Authenticates via OAuth 2.0 Client Credentials (`https://identity.crea.ca/connect/token`) with in-memory token caching (1-hour lifetime).
2. Queries `https://ddfapi.realtor.ca/odata/v1/Property` with `$filter=City eq 'Edmonton'` and `$top=50`.
3. Caches normalized listings server-side and emits CDN `Cache-Control` headers well within CREA's mandatory 24-hour refresh rule.

## Optional Analytics & Webhook Variables

Safe client-side variables (prefixed with `VITE_`):
- `VITE_POSTHOG_KEY` / `VITE_POSTHOG_HOST`
- `VITE_CLARITY_ID`
- `VITE_GA4_ID`
- `VITE_LEAD_WEBHOOK_URL`

Events tracked in `src/utils/analytics.js`:
- `sphere_node_click`
- `search_filter_used`
- `property_view`
- `lead_submitted`

## Deployment (GitHub → Netlify → GoDaddy DNS)

1. Push this repository to **GitHub**.
2. Connect the repo in **Netlify** — `netlify.toml` auto-configures:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
   - `/api/ddf-listings` proxy redirect + SPA fallback
   - Netlify Forms (`property-lead` form in `index.html`)
3. Add your `CREA_DDF_*` and optional `VITE_*` environment variables in Netlify.
4. Keep your domain registered at **GoDaddy** and point the `A` / `CNAME` DNS records to Netlify.

## Compliance Checklist

- Update brokerage/agent details in `src/config/siteConfig.js`.
- Mandatory **"MLS® Data Last Updated"** timestamp badge above the property grid.
- Every property card & detail drawer displays `MLS® #`, Listing Brokerage/Agent, and a **"Powered by REALTOR.ca"** badge/link (min 90px wide).
- Footer displays official uppercase `MLS®` and `REALTOR®` trademark statements, CREA/RAE accuracy disclaimer, RECA licensing note, and browse-wrap Terms/Privacy notice.
