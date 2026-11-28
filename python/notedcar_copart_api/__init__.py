"""Client for the NotedCar catalogue API: Copart and IAAI lots, photos, bids and sale history.

Reference: https://notedcar.com/api/docs/catalogue
"""

from .client import NotedCar, NotedCarError

__all__ = ["NotedCar", "NotedCarError"]
__version__ = "0.1.0"
