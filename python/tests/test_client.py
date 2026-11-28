import io
import json
import unittest
import urllib.error

from notedcar_copart_api import NotedCar, NotedCarError


class FakeResponse(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


class FakeOpener:
    def __init__(self, responses):
        self.responses = list(responses)
        self.requests = []

    def __call__(self, request, timeout=None):
        self.requests.append(request)
        status, body, headers = self.responses.pop(0)
        if status >= 400:
            raise urllib.error.HTTPError(request.full_url, status, "error", headers, io.BytesIO(json.dumps(body).encode()))
        return FakeResponse(json.dumps(body).encode())


class ClientTest(unittest.TestCase):
    def test_lists_lots_with_list_filters_and_the_bearer_key(self):
        opener = FakeOpener([(200, {"data": [{"id": "lot_1"}], "meta": {"total_pages": 1}}, {})])
        client = NotedCar("nc_live_x", opener=opener)
        self.assertEqual(client.list_lots(site=["copart"], makes=["Toyota"], year_from=2020)["data"][0]["id"], "lot_1")
        request = opener.requests[0]
        self.assertEqual(request.full_url, "https://api.notedcar.com/partner/v1/lots?site%5B%5D=copart&makes%5B%5D=Toyota&year_from=2020")
        self.assertEqual(request.get_header("Authorization"), "Bearer nc_live_x")

    def test_reads_sale_history_and_walks_every_page(self):
        opener = FakeOpener([
            (200, {"lot_id": "lot_1", "matched_by": "vin", "data": []}, {}),
            (200, {"data": [{"id": "lot_1"}], "meta": {"total_pages": 2}}, {}),
            (200, {"data": [{"id": "lot_2"}], "meta": {"total_pages": 2}}, {}),
        ])
        client = NotedCar("k", opener=opener)
        self.assertEqual(client.sale_history("lot_1")["matched_by"], "vin")
        self.assertTrue(opener.requests[0].full_url.endswith("/lots/lot_1/sale-history"))
        self.assertEqual([lot["id"] for lot in client.iterate_lots(site=["iaai"])], ["lot_1", "lot_2"])
        self.assertIn("page=2", opener.requests[2].full_url)

    def test_retries_a_429_and_raises_the_api_error_code(self):
        opener = FakeOpener([
            (429, {"error": {"code": "rate_limited", "message": "Too many requests."}}, {"Retry-After": "0"}),
            (200, {"id": "lot_1"}, {}),
            (403, {"error": {"code": "subscription_inactive", "message": "No active catalogue subscription."}}, {}),
        ])
        client = NotedCar("k", opener=opener)
        self.assertEqual(client.get_lot("lot_1")["id"], "lot_1")
        self.assertEqual(len(opener.requests), 2)
        with self.assertRaises(NotedCarError) as raised:
            client.get_lot("lot_1")
        self.assertEqual((raised.exception.status, raised.exception.code), (403, "subscription_inactive"))

    def test_requires_a_key(self):
        with self.assertRaises(ValueError):
            NotedCar("")


if __name__ == "__main__":
    unittest.main()
