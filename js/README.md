# Copart API and IAAI API client for JavaScript

Live Copart and IAAI lots, photos, current bids and sale history with final bids, as JSON.
This is the JavaScript client for the [NotedCar catalogue API](https://notedcar.com/en/copart-api).
It runs on Node 18+ and in any runtime with `fetch`, and has no dependencies.

NotedCar is an independent service, not affiliated with Copart or IAA. The API reads auction
data; it does not place bids.

## Install

```sh
npm install notedcar-copart-api
```

## Use

```js
import { NotedCar } from 'notedcar-copart-api'

const notedcar = new NotedCar({ apiKey: process.env.NOTEDCAR_KEY })

// Copart lots: 2020+ Toyotas. Use site: ['iaai'] for IAAI, or leave it out for both.
const { data, meta } = await notedcar.listLots({ site: ['copart'], makes: ['Toyota'], year_from: 2020 })
console.log(meta.total, 'lots')

const lot = await notedcar.getLot(data[0].id)
console.log(lot.title, lot.price_current, lot.images.length, 'photos')

// What the car did at earlier auctions: final bid, date, sold or not.
const history = await notedcar.saleHistory(lot.id)
for (const sale of history.data) console.log(sale.sale_date, sale.platform, sale.status, sale.final_bid)

// Every page, one lot at a time.
for await (const item of notedcar.iterateLots({ site: ['copart'], state: 'TX' })) console.log(item.lot_number)
```

Errors are `NotedCarError` with `status` and a stable `code` (`unauthorized`,
`subscription_inactive`, `not_found`, `rate_limited`, `provider_unavailable`). A `429` is
retried after its `Retry-After` header, twice by default (`maxRetries`).

## Key and pricing

Create an API account at <https://notedcar.com/en/api/register>, activate the catalogue
subscription ($100 USD per month, no per-request fees) and create a secret key on the
dashboard. Keep the key on your server.

## Documentation

- [Copart API integration guide](https://notedcar.com/api/docs/copart-api-integration)
- [IAAI API integration guide](https://notedcar.com/api/docs/iaai-api-integration)
- [Full reference](https://notedcar.com/api/docs/catalogue)
- [Source and issues on GitHub](https://github.com/notedcar/copart-api)
