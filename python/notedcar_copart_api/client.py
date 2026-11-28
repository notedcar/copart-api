import json
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, Iterator, Optional

DEFAULT_BASE_URL = "https://api.notedcar.com/partner/v1"


class NotedCarError(Exception):
    """An error answer from the API: `status` is the HTTP status, `code` the stable error code."""

    def __init__(self, status: int, code: str, message: str, details: Any = None):
        super().__init__(message)
        self.status = status
        self.code = code
        self.details = details


def _query(params: Optional[Dict[str, Any]]) -> str:
    pairs = []
    for key, value in (params or {}).items():
        if value is None:
            continue
        # List filters are sent as `site[]=copart&site[]=iaai`.
        if isinstance(value, (list, tuple)):
            name = key if key.endswith("[]") else f"{key}[]"
            pairs.extend((name, str(item)) for item in value)
        else:
            pairs.append((key, str(value)))
    return f"?{urllib.parse.urlencode(pairs)}" if pairs else ""


class NotedCar:
    def __init__(self, api_key: str, base_url: str = DEFAULT_BASE_URL, timeout: float = 30, max_retries: int = 2, opener=None):
        if not api_key:
            raise ValueError("NotedCar: api_key is required")
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.max_retries = max_retries
        self._open = opener or urllib.request.urlopen

    def request(self, method: str, path: str, query: Optional[Dict[str, Any]] = None, body: Any = None) -> Any:
        """One request; a 429 is retried after its Retry-After, up to max_retries times."""
        headers = {"Authorization": f"Bearer {self.api_key}", "Accept": "application/json"}
        data = None
        if body is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(body).encode()
        attempt = 0
        while True:
            request = urllib.request.Request(f"{self.base_url}{path}{_query(query)}", data=data, headers=headers, method=method)
            try:
                with self._open(request, timeout=self.timeout) as response:
                    return json.loads(response.read() or b"null")
            except urllib.error.HTTPError as error:
                if error.code == 429 and attempt < self.max_retries:
                    attempt += 1
                    time.sleep(max(float(error.headers.get("Retry-After", 1)), 0))
                    continue
                try:
                    payload = json.loads(error.read() or b"{}").get("error", {})
                except ValueError:
                    payload = {}
                raise NotedCarError(error.code, payload.get("code", "unknown"), payload.get("message", f"HTTP {error.code}"), payload.get("details")) from None

    def list_lots(self, **filters: Any) -> Dict[str, Any]:
        """Live lots. `site=["copart"]` or `["iaai"]` picks the auction; see the reference for filters."""
        return self.request("GET", "/lots", query=filters)

    def iterate_lots(self, **filters: Any) -> Iterator[Dict[str, Any]]:
        """Every page of `list_lots`, one lot at a time."""
        page = 1
        while True:
            body = self.list_lots(**{"per_page": 50, **filters, "page": page})
            yield from body["data"]
            if page >= body["meta"]["total_pages"]:
                return
            page += 1

    def get_lot(self, lot_id: str, **options: Any) -> Dict[str, Any]:
        """One lot with every photo and the 360° view."""
        return self.request("GET", f"/lots/{urllib.parse.quote(lot_id)}", query=options)

    def sale_history(self, lot_id: str) -> Dict[str, Any]:
        """Earlier auctions of the car: final bid, date, sold or not. Secret keys only."""
        return self.request("GET", f"/lots/{urllib.parse.quote(lot_id)}/sale-history")

    def estimate(self, lot_id: str, bid_amount: str, **options: Any) -> Dict[str, Any]:
        """Delivered price for a bid. Needs an account linked to a dealer."""
        return self.request("POST", f"/lots/{urllib.parse.quote(lot_id)}/estimate", body={"bid_amount": bid_amount, **options})

    def makes(self) -> Dict[str, Any]:
        return self.request("GET", "/filters/makes")

    def models(self, make: str) -> Dict[str, Any]:
        return self.request("GET", "/filters/models", query={"make": make})

    def create_lead(self, **body: Any) -> Dict[str, Any]:
        """A visitor's enquiry about a car. Needs an account linked to a dealer."""
        return self.request("POST", "/leads", body=body)
