import { type Offer, readOffer } from '#barbora/offer'
import { UnreadableError } from '#errors/unreadable-error'
import { isRecord, PageData } from '#site/stream'

/** Barbora's own site in Lithuania. */
export const BARBORA = new URL('https://barbora.lt')

/** An amount in euros, and what it comes to per kilogram, litre or piece where the site says. */
export type Price = { amount: number; per: { amount: number; unit: string } | null }

/** One product of the search, in the site's own words. */
export type Product = {
  id: string
  name: string
  /** What anyone pays, without a loyalty card. */
  price: Price
  offer: Offer | null
  /** The site's own word: "active" is one it sells now, "outOfStock" one it has run out of. */
  status: string
  url: string
}

/** A search's products, and how many the site says it found, of which its first page holds up to 60. */
export type Found = { total: number; products: Product[] }

const SEARCH_PATH = '/search'
const SLUG = /^[\w.~%-]+$/

/** The site's search page for query: its first page, in the site's own order. */
export function searchUrl(site: URL, query: string): URL {
  const url = new URL(SEARCH_PATH, site)
  url.searchParams.set('q', query)
  return url
}

/** The first limit products of a search page, in the page's order. Only the site's own count of 0 is an empty search. */
export function readSearch(page: string, site: URL, limit: number): Found {
  const { inventories, count } = new PageData(page).objectWith('inventories')
  if (!Array.isArray(inventories) || typeof count !== 'number') throw new UnreadableError()
  if (inventories.length === 0 && count !== 0) throw new UnreadableError()
  return {
    total: count,
    products: inventories.slice(0, limit).map((entry) => readProduct(entry, site)),
  }
}

function readProduct(entry: unknown, site: URL): Product {
  if (!isRecord(entry)) throw new UnreadableError()
  const { id, title, price, status, url } = entry
  const name = typeof title === 'string' ? title.replace(/\s+/g, ' ').trim() : ''
  if (typeof id !== 'string' || name === '' || typeof status !== 'string') {
    throw new UnreadableError()
  }
  if (typeof price !== 'number' || typeof url !== 'string' || !SLUG.test(url)) {
    throw new UnreadableError()
  }
  const shown: Price = { amount: price, per: perUnit(entry.comparativeUnit) }
  return {
    id,
    name,
    status,
    url: `${site.origin}/p/${url}`,
    ...readOffer(entry.promotion, shown),
  }
}

function perUnit(rate: unknown): Price['per'] {
  if (!isRecord(rate) || typeof rate.price !== 'number' || typeof rate.type !== 'string')
    return null
  return { amount: rate.price, unit: rate.type }
}
