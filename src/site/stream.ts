import { UnreadableError } from '#errors/unreadable-error'

/** One piece of the data a React Router page streams to its own script: a JavaScript string literal, also valid JSON. */
const CHUNK = /streamController\.enqueue\(("[^"\\]*(?:\\.[^"\\]*)*")\)/g
/** Deeper than anything read from it; past it the data refers to itself. */
const MAX_DEPTH = 16

/**
 * The data a React Router page carries for its own script. Its first line is one flat JSON array holding every value
 * once: a list's items and an object's keys ("_12") and values are places in that array, and a negative one stands
 * for a value JSON lacks, null among them.
 */
export class PageData {
  private readonly values: unknown[]

  constructor(page: string) {
    const stream = [...page.matchAll(CHUNK)].map((chunk) => parsed(chunk[1] ?? '')).join('')
    const values = parsed(stream.split('\n', 1)[0] ?? '')
    if (!Array.isArray(values)) throw new UnreadableError()
    this.values = values
  }

  /** The one object holding key; none, or several, is a page that has changed. */
  objectWith(key: string): Record<string, unknown> {
    const name = `_${this.values.indexOf(key)}`
    const found = this.values.flatMap((value, at) => (isRecord(value) && name in value ? [at] : []))
    const object = found.length === 1 ? this.read(found[0], 0) : null
    if (!isRecord(object)) throw new UnreadableError()
    return object
  }

  private read(at: unknown, depth: number): unknown {
    if (typeof at !== 'number' || at >= this.values.length || depth > MAX_DEPTH) {
      throw new UnreadableError()
    }
    if (at < 0) return null
    const value = this.values[at]
    // A list opening with a word is a typed value, such as a date: nothing read here is one.
    if (Array.isArray(value)) {
      return typeof value[0] === 'string' ? null : value.map((item) => this.read(item, depth + 1))
    }
    if (!isRecord(value)) return value
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        String(this.values[Number(key.slice(1))]),
        this.read(item, depth + 1),
      ]),
    )
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parsed(json: string): unknown {
  try {
    return JSON.parse(json)
  } catch {
    throw new UnreadableError()
  }
}
