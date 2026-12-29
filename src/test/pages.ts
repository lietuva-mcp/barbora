import { readFileSync } from 'node:fs'

/** A search page trimmed from Barbora's real ones of 2026-12-29: five products, one of each offer and stock state. */
export const RESULTS_PAGE = readFileSync(
  new URL('../../fixtures/search.html', import.meta.url),
  'utf8',
)

type Fields = Record<string, unknown>

/** A product as the site's data holds it, plain: no offer. */
export const MILK: Fields = {
  id: '000000000000000001',
  title: 'Pienas, 1 l',
  price: 0.89,
  comparativeUnit: { type: 'l', price: 0.89 },
  promotion: null,
  status: 'active',
  url: 'pienas-1-l',
}

/** A search page whose data holds products, and count found in all. */
export function searchPage(products: unknown, count: unknown): string {
  return streamed({ loaderData: { search: { inventories: products, count } } })
}

export const EMPTY_PAGE = searchPage([], 0)

export const CHANGED_PAGE = streamed({ loaderData: { search: { items: [] } } })

export const CHALLENGE_PAGE =
  '<!doctype html><html><head><title>Just a moment...</title></head><body>Checking your browser.</body></html>'

/** A page carrying data the way React Router streams it: one flat array, in two pieces as a long one may come. */
export function streamed(data: unknown): string {
  const values: unknown[] = []
  const places = new Map<unknown, number>()
  const put = (value: unknown): number => {
    if (value === null) return -5
    const known = places.get(value)
    if (known !== undefined) return known
    const at = values.push(null) - 1
    places.set(value, at)
    if (Array.isArray(value)) values[at] = value.map(put)
    else if (typeof value === 'object') {
      const entries = Object.entries(value)
      values[at] = Object.fromEntries(entries.map(([key, item]) => [`_${put(key)}`, put(item)]))
    } else values[at] = value
    return at
  }
  put(data)
  const text = `${JSON.stringify(values)}\n`
  const half = Math.floor(text.length / 2)
  const scripts = [text.slice(0, half), text.slice(half)].map(
    (piece) =>
      `<script>window.__reactRouterContext.streamController.enqueue(${JSON.stringify(piece)});</script>`,
  )
  return `<!DOCTYPE html><html><body>${scripts.join('')}</body></html>`
}
