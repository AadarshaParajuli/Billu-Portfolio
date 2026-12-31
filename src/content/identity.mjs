import { person, socials } from './profile.mjs'

// Search metadata and sitemaps share one canonical base across deployments.
export const pagesSite = 'https://aadarshaparajuli.github.io/Billu-Portfolio/'
function siteBase(address) {
  const base = new URL(address)
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash)
    throw Error('SITE_URL must be an HTTPS site address without credentials, query or fragment')
  if (!base.pathname.endsWith('/')) base.pathname += '/'
  return base.href
}
export const site = siteBase(process.env.SITE_URL || pagesSite)

// Existing RSS subscribers keep their feed address and item IDs on each host.
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL
export const deploymentSite = productionHost ? siteBase('https://' + productionHost) : site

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
