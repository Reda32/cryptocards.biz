/**
 * Thin-content thresholds shared by the pages (noindex) and astro.config.mjs
 * (sitemap exclusion), so the two always agree.
 */

/** Country hubs listing fewer cards than this are near-duplicates of each other. */
export const MIN_COUNTRY_CARDS = 5;

/** Company pages with a single card only repeat that card's listing. */
export const MIN_COMPANY_CARDS = 2;

/** @param {string} value */
export function slugify(value) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
