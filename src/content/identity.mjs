import { person, socials } from './profile.mjs'

// Pages runs under the project path. Vercel continues to serve the custom domain at its root.
export const pagesSite = 'https://aadarshaparajuli.github.io/Billu-Portfolio/'
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL
const base = new URL(process.env.SITE_URL || (productionHost ? 'https://' + productionHost : pagesSite))
if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash)
  throw Error('SITE_URL must be an HTTPS site address without credentials, query or fragment')
if (!base.pathname.endsWith('/')) base.pathname += '/'
export const site = base.href

export const cover = 'assets/img/hero_01_professional-1254.webp'
export const author = {
  '@type': 'Person',
  '@id': pagesSite + '#person',
  name: person.name,
  url: site,
  sameAs: socials.filter((s) => s.href).map((s) => s.href),
}

const website = {
  '@type': 'WebSite',
  '@id': site + '#website',
  name: person.name,
  url: site,
  publisher: { '@id': author['@id'] },
}

export function pageContext(...trail) {
  return {
    isPartOf: website,
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [['Home', site], ...trail].map(([name, item], index) => ({
        '@type': 'ListItem', position: index + 1, name, item,
      })),
    },
  }
}

export const profilePage = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  '@id': site + '#profile',
  isPartOf: website,
  url: site,
  name: person.name,
  description: person.description,
  mainEntity: {
    ...author,
    alternateName: person.alternateNames,
    image: site + cover,
    jobTitle: person.role,
    homeLocation: { '@type': 'Place', name: person.city + ', ' + person.country },
  },
}
