export type Site = 'copart' | 'iaai' | 'copart_canada' | 'iaai_canada'

export interface Lot {
  id: string
  site: Site
  platform: string
  title: string
  year: number | null
  make: string | null
  model: string | null
  series: string | null
  odometer: number | null
  odometer_unit: 'mi' | 'km'
  damage_primary: string | null
  damage_secondary: string | null
  document_type: string | null
  status: string | null
  auction_date: string | null
  location: string | null
  state: string | null
  price_current: string | null
  price_buy_now: string | null
  auction_currency: 'USD' | 'CAD'
  images: string[]
  images_small: string[]
  listing_status: 'listed' | 'sold' | 'delisted'
  lot_number?: string
  vin?: string
  auction_url?: string
  [field: string]: unknown
}

export interface LotList {
  data: Lot[]
  meta: { page: number, per_page: number, total: number, total_pages: number }
}

export interface Sale {
  site: Site
  platform: string | null
  lot_number: string
  sale_date: string | null
  status: 'sold' | 'not_sold' | 'on_approval' | string | null
  final_bid: string | null
  currency: 'USD' | 'CAD'
  final_bid_usd?: string
}

export interface SaleHistory {
  lot_id: string
  matched_by: 'vin' | 'lot_number'
  data: Sale[]
}

export interface LotFilters {
  site?: Site[]
  makes?: string[]
  models?: string[]
  year_from?: number
  year_to?: number
  page?: number
  per_page?: number
  sort?: 'auction_date' | 'price_current' | 'price_buy_now' | 'year' | 'odometer' | 'added'
  order?: 'asc' | 'desc'
  [filter: string]: unknown
}

export class NotedCarError extends Error {
  status: number
  code: string
  details?: unknown
}

export class NotedCar {
  constructor(options: { apiKey: string, baseUrl?: string, fetch?: typeof fetch, maxRetries?: number })
  request<T = unknown>(method: string, path: string, options?: { query?: Record<string, unknown>, body?: unknown }): Promise<T>
  listLots(filters?: LotFilters): Promise<LotList>
  iterateLots(filters?: LotFilters): AsyncGenerator<Lot>
  getLot(lotId: string, options?: Record<string, unknown>): Promise<Lot>
  saleHistory(lotId: string): Promise<SaleHistory>
  estimate(lotId: string, body: { bid_amount: string, destination?: number, currency?: 'usd' | 'uah', battery_capacity?: number }): Promise<Record<string, unknown>>
  makes(): Promise<{ data: { name: string }[] }>
  models(make: string): Promise<{ data: { name: string }[] }>
  createLead(body: Record<string, unknown>): Promise<Record<string, unknown>>
}

export default NotedCar
