# Copart API and IAAI API clients

Live Copart and IAAI lots, photos, current bids and sale history with final bids, as JSON.
These are the official JavaScript and Python clients for the
[NotedCar catalogue API](https://notedcar.com/en/copart-api). Neither has runtime dependencies.

NotedCar is an independent service, not affiliated with Copart or IAA. The API reads auction
data; it does not place bids.

| Language | Package | Install | Docs |
| --- | --- | --- | --- |
| JavaScript (Node 18+) | [notedcar-copart-api on npm](https://www.npmjs.com/package/notedcar-copart-api) | `npm install notedcar-copart-api` | [js/](js/) |
| Python 3.9+ | [notedcar-copart-api on PyPI](https://pypi.org/project/notedcar-copart-api/) | `pip install notedcar-copart-api` | [python/](python/) |

## Example

```python
import os
from notedcar_copart_api import NotedCar

notedcar = NotedCar(os.environ["NOTEDCAR_KEY"])

# Copart lots: 2020+ Toyotas. Use site=["iaai"] for IAAI, or leave it out for both.
page = notedcar.list_lots(site=["copart"], makes=["Toyota"], year_from=2020)
lot = notedcar.get_lot(page["data"][0]["id"])

# What the car did at earlier auctions: final bid, date, sold or not.
for sale in notedcar.sale_history(lot["id"])["data"]:
    print(sale["sale_date"], sale["platform"], sale["status"], sale["final_bid"])
```

The JavaScript client has the same methods in camelCase; see [js/README.md](js/README.md).

## Key and pricing

Create an API account at <https://notedcar.com/en/api/register>, activate the catalogue
subscription ($100 USD per month, no per-request fees) and create a secret key on the
dashboard. Keep the key on your server.

## Documentation

- [Copart API integration guide](https://notedcar.com/api/docs/copart-api-integration)
- [IAAI API integration guide](https://notedcar.com/api/docs/iaai-api-integration)
- [Full reference](https://notedcar.com/api/docs/catalogue)

## Development

Tests: `cd js && node --test`, and `cd python && python -m unittest discover -s tests`.

Publishing: `cd js && npm publish`, and `cd python && python -m build && twine upload dist/*`.
