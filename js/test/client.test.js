import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NotedCar, NotedCarError } from '../src/index.js'

function fakeFetch(responses) {
  const calls = []
  const fetch = async (url, init) => {
    calls.push({ url, init })
    const { status = 200, body = {}, headers = {} } = responses.shift()
    return { status, ok: status < 400, headers: new Headers(headers), json: async () => body }
  }
  return { fetch, calls }
}

test('lists lots with array filters and the bearer key', async () => {
  const { fetch, calls } = fakeFetch([{ body: { data: [{ id: 'lot_1' }], meta: { total_pages: 1 } } }])
  const client = new NotedCar({ apiKey: 'nc_live_x', fetch })
  const list = await client.listLots({ site: ['copart'], makes: ['Toyota'], year_from: 2020 })
  assert.equal(list.data[0].id, 'lot_1')
  assert.equal(calls[0].url, 'https://api.notedcar.com/partner/v1/lots?site%5B%5D=copart&makes%5B%5D=Toyota&year_from=2020')
  assert.equal(calls[0].init.headers.Authorization, 'Bearer nc_live_x')
})

test('reads sale history and walks every page', async () => {
  const { fetch, calls } = fakeFetch([
    { body: { lot_id: 'lot_1', matched_by: 'vin', data: [] } },
    { body: { data: [{ id: 'lot_1' }], meta: { total_pages: 2 } } },
    { body: { data: [{ id: 'lot_2' }], meta: { total_pages: 2 } } },
  ])
  const client = new NotedCar({ apiKey: 'k', fetch })
  assert.equal((await client.saleHistory('lot_1')).matched_by, 'vin')
  assert.match(calls[0].url, /\/lots\/lot_1\/sale-history$/)
  const ids = []
  for await (const lot of client.iterateLots({ site: ['iaai'] })) ids.push(lot.id)
  assert.deepEqual(ids, ['lot_1', 'lot_2'])
  assert.match(calls[2].url, /page=2/)
})

test('retries a 429 after Retry-After and raises the API error code', async () => {
  const { fetch, calls } = fakeFetch([
    { status: 429, headers: { 'Retry-After': '0' }, body: { error: { code: 'rate_limited', message: 'Too many requests.' } } },
    { body: { id: 'lot_1' } },
    { status: 403, body: { error: { code: 'subscription_inactive', message: 'No active catalogue subscription.' } } },
  ])
  const client = new NotedCar({ apiKey: 'k', fetch })
  assert.equal((await client.getLot('lot_1')).id, 'lot_1')
  assert.equal(calls.length, 2)
  await assert.rejects(client.getLot('lot_1'), error => error instanceof NotedCarError && error.code === 'subscription_inactive' && error.status === 403)
})

test('requires a key', () => {
  assert.throws(() => new NotedCar({}), TypeError)
})
