/** The editorial byline used on every card page and in structured data. */
export const AUTHOR = {
  name: 'CryptoCards Team',
  slug: 'cryptocards-team',
  path: '/authors/cryptocards-team',
  url: 'https://cryptocards.biz/authors/cryptocards-team',
  bio: 'The CryptoCards Team is the editorial team behind CryptoCards.biz. We document crypto cards from each provider’s published terms, check fees, limits, KYC and country availability against official sources, and re-verify listings on a schedule.',
} as const;

/** schema.org author/reviewer node for JSON-LD. A team, so an Organization rather than a Person. */
export const AUTHOR_SCHEMA = {
  '@type': 'Organization',
  name: AUTHOR.name,
  url: AUTHOR.url,
  parentOrganization: { '@type': 'Organization', name: 'CryptoCards.biz', url: 'https://cryptocards.biz' },
} as const;
