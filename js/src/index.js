// Client for the NotedCar catalogue API: Copart and IAAI lots, photos, bids and sale history.
// Reference: https://notedcar.com/api/docs/catalogue

const DEFAULT_BASE_URL = 'https://api.notedcar.com/partner/v1'

export class NotedCarError extends Error {
  /**
   * @param {number} status HTTP status
   * @param {string} code Stable error code, e.g. "rate_limited"
   * @param {string} message
   * @param {unknown} [details]
   */
  constructor(status, code, message, details) {
    super(message)
    this.name = 'NotedCarError'
    this.status = status
    this.code = code
    this.details = details
  }
}

function toSearch(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue
    // Array filters are sent as `site[]=copart&site[]=iaai`.
    if (Array.isArray(value)) for (const item of value) search.append(key.endsWith('[]') ? key : `${key}[]`, String(item))
    else search.append(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

export class NotedCar {
  /**
   * @param {{ apiKey: string, baseUrl?: string, fetch?: typeof fetch, maxRetries?: number }} options
   */
  constructor({ apiKey, baseUrl = DEFAULT_BASE_URL, fetch: fetchImpl = globalThis.fetch, maxRetries = 2 } = {}) {
    if (!apiKey) throw new TypeError('NotedCar: apiKey is required')
    this.apiKey = apiKey
    this.baseUrl = baseUrl.replace(/\/$/, '')
    this.fetch = fetchImpl
    this.maxRetries = maxRetries
  }

  /** One request; a 429 is retried after its Retry-After, up to maxRetries times. */
  async request(method, path, { query, body } = {}) {
    for (let attempt = 0; ; attempt++) {
      const response = await this.fetch(`${this.baseUrl}${path}${toSearch(query)}`, {
        method,
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json',
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      if (response.status === 429 && attempt < this.maxRetries) {
        const wait = Number(response.headers.get('Retry-After') ?? 1)
        await new Promise(resolve => setTimeout(resolve, Math.max(wait, 0) * 1000))
        continue
      }
      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        const error = payload?.error ?? {}
        throw new NotedCarError(response.status, error.code ?? 'unknown', error.message ?? `HTTP ${response.status}`, error.details)
      }
      return payload
    }
  }

  /** Live lots. `site: ['copart']` or `['iaai']` picks the auction; see the reference for filters. */
  listLots(filters = {}) {
    return this.request('GET', '/lots', { query: filters })
  }

  /** Every page of `listLots`, one lot at a time. */
  async* iterateLots(filters = {}) {
    for (let page = 1; ; page++) {
      const { data, meta } = await this.listLots({ per_page: 50, ...filters, page })
      yield* data
      if (page >= meta.total_pages) return
    }
  }

  /** One lot with every photo and the 360° view. */
  getLot(lotId, options = {}) {
    return this.request('GET', `/lots/${encodeURIComponent(lotId)}`, { query: options })
  }

  /** Earlier auctions of the car: final bid, date, sold or not. Secret keys only. */
  saleHistory(lotId) {
    return this.request('GET', `/lots/${encodeURIComponent(lotId)}/sale-history`)
  }

  /** Delivered price for a bid. Needs an account linked to a dealer. */
  estimate(lotId, body) {
    return this.request('POST', `/lots/${encodeURIComponent(lotId)}/estimate`, { body })
  }

  makes() {
    return this.request('GET', '/filters/makes')
  }

  models(make) {
    return this.request('GET', '/filters/models', { query: { make } })
  }

  /** A visitor's enquiry about a car. Needs an account linked to a dealer. */
  createLead(body) {
    return this.request('POST', '/leads', { body })
  }
}

export default NotedCar
