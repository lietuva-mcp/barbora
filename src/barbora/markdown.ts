import type { Search } from '#barbora/args'
import type { Offer } from '#barbora/offer'
import type { Found, Price } from '#barbora/search'
import { link, sourceLine, table } from '#site/markdown'

const SITE = 'barbora.lt'
const MISSING = '—'
const STOCK: Record<string, string> = { active: 'in stock', outOfStock: 'out of stock' }

/** A search's answer: a heading naming the search, a row per product, and the source; nothing found is a sentence. */
export function searchMarkdown(search: Search, found: Found, read: Date): string {
  const source = sourceLine(`${SITE}, public pages`, read)
  if (found.products.length === 0)
    return `No products for "${search.query}" on ${SITE}.\n\n${source}`
  const rows = found.products.map((product) => [
    product.name,
    euros(product.price.amount),
    perUnit(product.price),
    product.offer === null ? MISSING : offerText(product.offer),
    STOCK[product.status] ?? product.status,
    link(product.url),
  ])
  return [
    `## ${SITE}: "${search.query}", ${rows.length} of ${found.total}`,
    table(['Name', 'Regular price', 'Per unit', 'Offer', 'Stock', 'Link'], rows),
    source,
  ].join('\n\n')
}

function euros(amount: number): string {
  return `${amount} €`
}

function perUnit({ per }: Price): string {
  if (per === null) return MISSING
  return `${euros(per.amount)}/${per.unit === 'units' ? 'piece' : per.unit}`
}

function offerText({ deal, card, until }: Offer): string {
  const terms = card ? `${dealText(deal)} with the AČIŪ card` : dealText(deal)
  return until === null ? terms : `${terms}, until ${until}`
}

function dealText(deal: Offer['deal']): string {
  switch (deal.kind) {
    case 'price':
      return deal.price.per === null
        ? euros(deal.price.amount)
        : `${euros(deal.price.amount)} (${perUnit(deal.price)})`
    case 'reduced':
      return `reduced from ${euros(deal.from)}`
    case 'bundle':
      return `${deal.quantity} for ${euros(deal.amount)}`
    case 'percentage':
      return `${deal.percentage}% off ${deal.quantity}${deal.orMore ? ' or more' : ''}`
    case 'other':
      return `an offer of the site's type "${deal.type}"`
  }
}
