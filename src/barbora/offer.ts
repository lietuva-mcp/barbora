import type { Price } from '#barbora/search'
import { UnreadableError } from '#errors/unreadable-error'
import { isRecord } from '#site/stream'

/** What an offer gives: a lower price, several for one price, a share off from some quantity, or one not known here. */
type Deal =
  | { kind: 'price'; price: Price }
  | { kind: 'reduced'; from: number }
  | { kind: 'bundle'; quantity: number; amount: number }
  | { kind: 'percentage'; quantity: number; orMore: boolean; percentage: number }
  | { kind: 'other'; type: string }

/** An offer on a product, whether it needs the AČIŪ loyalty card, and the last day the site gives for it. */
export type Offer = { deal: Deal; card: boolean; until: string | null }

const DAY = /^\d{4}-\d{2}-\d{2}(?=T)/

/**
 * A product's regular price and its offer. The site gives a discounted product's lower price as its price: when that
 * one needs the AČIŪ card, what anyone pays is the old price beside it.
 */
export function readOffer(promotion: unknown, shown: Price): { price: Price; offer: Offer | null } {
  if (promotion === null || promotion === undefined) return { price: shown, offer: null }
  if (!isRecord(promotion) || typeof promotion.loyaltyCardRequired !== 'boolean') {
    throw new UnreadableError()
  }
  const card = promotion.loyaltyCardRequired
  const until = DAY.exec(String(promotion.validTo))?.[0] ?? null
  if (promotion.type !== 'Discount') {
    return { price: shown, offer: { deal: dealOf(promotion), card, until } }
  }
  const old = promotion.oldPrice
  if (typeof old !== 'number') throw new UnreadableError()
  if (!card) return { price: shown, offer: { deal: { kind: 'reduced', from: old }, card, until } }
  const rate = promotion.oldComparativeRateGross
  const per = shown.per && typeof rate === 'number' ? { ...shown.per, amount: rate } : null
  return {
    price: { amount: old, per },
    offer: { deal: { kind: 'price', price: shown }, card, until },
  }
}

/** The deal of an offer that leaves the product's own price as it is. */
function dealOf(promotion: Record<string, unknown>): Deal {
  const { type, quantity, promotionPrice, minQuantity, percentage, orMore } = promotion
  if (type === 'XForY' && positive(quantity) && positive(promotionPrice)) {
    return { kind: 'bundle', quantity, amount: promotionPrice }
  }
  if (type === 'CategoryPercentage' && positive(minQuantity) && positive(percentage)) {
    return { kind: 'percentage', quantity: minQuantity, orMore: orMore === true, percentage }
  }
  return { kind: 'other', type: typeof type === 'string' ? type : 'unnamed' }
}

function positive(value: unknown): value is number {
  return typeof value === 'number' && value > 0
}
