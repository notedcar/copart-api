# Copart API and IAAI API client for Python

Live Copart and IAAI lots, photos, current bids and sale history with final bids, as JSON.
This is the Python client for the [NotedCar catalogue API](https://notedcar.com/en/copart-api).
It needs Python 3.9+ and has no dependencies.

NotedCar is an independent service, not affiliated with Copart or IAA. The API reads auction
data; it does not place bids.

## Install

```sh
pip install notedcar-copart-api
```

## Use

```python
import os
from notedcar_copart_api import NotedCar

notedcar = NotedCar(os.environ["NOTEDCAR_KEY"])

# Copart lots: 2020+ Toyotas. Use site=["iaai"] for IAAI, or leave it out for both.
page = notedcar.list_lots(site=["copart"], makes=["Toyota"], year_from=2020)
print(page["meta"]["total"], "lots")

lot = notedcar.get_lot(page["data"][0]["id"])
print(lot["title"], lot["price_current"], len(lot["images"]), "photos")

# What the car did at earlier auctions: final bid, date, sold or not.
for sale in notedcar.sale_history(lot["id"])["data"]:
    print(sale["sale_date"], sale["platform"], sale["status"], sale["final_bid"])

# Every page, one lot at a time.
for item in notedcar.iterate_lots(site=["copart"], state="TX"):
    print(item["lot_number"])
```

Errors are `NotedCarError` with `status` and a stable `code` (`unauthorized`,
`subscription_inactive`, `not_found`, `rate_limited`, `provider_unavailable`). A `429` is
retried after its `Retry-After` header, twice by default (`max_retries`).

## Key and pricing

Create an API account at <https://notedcar.com/en/api/register>, activate the catalogue
subscription ($100 USD per month, no per-request fees) and create a secret key on the
dashboard. Keep the key on your server.

## Documentation

- [Copart API integration guide](https://notedcar.com/api/docs/copart-api-integration)
- [IAAI API integration guide](https://notedcar.com/api/docs/iaai-api-integration)
- [Full reference](https://notedcar.com/api/docs/catalogue)
- [Source and issues on GitHub](https://github.com/notedcar/copart-api)
