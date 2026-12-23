// @ts-check
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

import { MIN_COMPANY_CARDS, MIN_COUNTRY_CARDS, slugify } from './src/lib/indexing.mjs';

/**
 * Build the set of URLs that must stay out of the sitemap. These match the pages
 * that noindex themselves: unverified imported cards, coupon pages with no
 * offer, countries pages with no country list, and thin country/company hubs.
 */
const cardsDir = join(process.cwd(), 'src/content/cards');
const excluded = new Set();
/** @type {Map<string, number>} */
const countryCounts = new Map();
/** @type {Map<string, { cards: number, verified: number }>} */
const companyCounts = new Map();

for (const file of readdirSync(cardsDir).filter((f) => f.endsWith('.json'))) {
  const card = JSON.parse(readFileSync(join(cardsDir, file), 'utf8'));
  const company = slugify(card.company ?? '');
  const entry = companyCounts.get(company) ?? { cards: 0, verified: 0 };
  entry.cards += 1;
  if (card.verified !== false) entry.verified += 1;
  companyCounts.set(company, entry);

  if (card.verified === false) {
    excluded.add(`/cards/${card.slug}`);
    excluded.add(`/cards/${card.slug}/countries`);
  }
  if (card.verified === false || !card.referral) excluded.add(`/coupons/${card.slug}`);
  if (!Array.isArray(card.countries) || card.countries.length === 0) {
    excluded.add(`/cards/${card.slug}/countries`);
  }
  for (const country of card.countries ?? []) {
    const slug = slugify(country);
    countryCounts.set(slug, (countryCounts.get(slug) ?? 0) + 1);
  }
}

for (const [slug, count] of countryCounts) {
  if (count < MIN_COUNTRY_CARDS) excluded.add(`/countries/${slug}`);
}
for (const [slug, { cards, verified }] of companyCounts) {
  if (cards < MIN_COMPANY_CARDS || verified === 0) excluded.add(`/company/${slug}`);
}

/**
 * Renamed card slugs (old -> new). Every per-card URL of the old slug answers with a
 * 301 to the new one, so links and rankings carry over. Add a line when renaming a card.
 */
const SLUG_REDIRECTS = {
  'rizon-standard-visa-platinum': 'rizon',
  'zexocard-everyday-virtual-card': 'zexocard',
};

/** @type {import('astro').AstroUserConfig['redirects']} */
const redirects = Object.fromEntries(
  Object.entries(SLUG_REDIRECTS).flatMap(([from, to]) =>
    [
      ['/cards/', ''],
      ['/cards/', '/countries'],
      ['/coupons/', ''],
      ['/go/', ''],
      // Old cached pages and image search still request the old logo file.
      ...(existsSync(join(process.cwd(), 'public/logos/imported', `${to}.webp`))
        ? [['/logos/imported/', '.webp']]
        : []),
    ].map(([prefix, suffix]) => [
      `${prefix}${from}${suffix}`,
      { status: 301, destination: `${prefix}${to}${suffix}` },
    ]),
  ),
);

/** Renamed company slugs (old -> new) for /company pages. */
const COMPANY_REDIRECTS = {
  'zexocard-everyday': 'zexocard',
};
for (const [from, to] of Object.entries(COMPANY_REDIRECTS)) {
  redirects[`/company/${from}`] = { status: 301, destination: `/company/${to}` };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://cryptocards.biz',
  // Static-first. Routes that must run on the server opt out with
  // `export const prerender = false` (e.g. /go/[slug]).
  output: 'static',
  // Keep URLs, canonical tags and the sitemap in agreement: no trailing slash.
  trailingSlash: 'never',
  adapter: node({ mode: 'standalone' }),
  redirects,
  // Serve redirects from the server as real 301s instead of meta-refresh HTML pages.
  build: { redirects: false },
  // Behind Coolify's proxy, trust X-Forwarded-Host/Proto for our own domains so
  // request URLs (and the form origin check on /admin) see https://cryptocards.biz.
  security: {
    allowedDomains: [
      { hostname: 'cryptocards.biz', protocol: 'https' },
      { hostname: 'www.cryptocards.biz', protocol: 'https' },
    ],
  },
  integrations: [
    preact(),
    mdx(),
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname.replace(/\/$/, '');
        if (pathname === '/admin' || pathname.startsWith('/admin/')) return false;
        return !excluded.has(pathname);
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    build: {
      rollupOptions: {
        output: {
          // Emit CSS with a stable (unhashed) name. A stale cached HTML then
          // always resolves the stylesheet instead of 404ing on a changed hash.
          assetFileNames: (assetInfo) => {
            const name = assetInfo.names?.[0] ?? assetInfo.name ?? '';
            if (name.endsWith('.css')) return 'styles/[name][extname]';
            return '_astro/[name].[hash][extname]';
          },
        },
      },
    },
  },
  markdown: {
    shikiConfig: { theme: 'github-dark' },
  },
});
