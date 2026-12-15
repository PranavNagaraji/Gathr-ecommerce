"""Shared pytest configuration for the Gathr test suite.

Targets running servers (nothing is mocked):
  GATHR_API_URL  backend (Express)       default http://localhost:5000
  GATHR_WEB_URL  frontend (Next.js)      default http://localhost:3000
  GATHR_TEST_LAT / GATHR_TEST_LONG       a location with at least one shop nearby
                                         (default: Kurnool, where the seed shop "Fresh Mart" is)

Every test is read-only: nothing is created, changed or deleted in the database.
A test group is skipped (not failed) when its server isn't reachable.
"""

import os

import pytest
import requests

API_URL = os.environ.get("GATHR_API_URL", "http://localhost:5000").rstrip("/")
WEB_URL = os.environ.get("GATHR_WEB_URL", "http://localhost:3000").rstrip("/")
TEST_LAT = float(os.environ.get("GATHR_TEST_LAT", "15.8082687"))
TEST_LONG = float(os.environ.get("GATHR_TEST_LONG", "78.035948"))
TIMEOUT = 30


def _reachable(url: str) -> bool:
    try:
        requests.get(url, timeout=5)
        return True
    except requests.RequestException:
        return False


@pytest.fixture(scope="session")
def api():
    if not _reachable(API_URL + "/"):
        pytest.skip(f"backend not reachable at {API_URL}")
    session = requests.Session()
    session.headers["Origin"] = "http://localhost:3000"
    return session


@pytest.fixture(scope="session")
def web_url():
    if not _reachable(WEB_URL + "/"):
        pytest.skip(f"frontend not reachable at {WEB_URL}")
    return WEB_URL


@pytest.fixture(scope="session")
def nearby_shop(api):
    """First shop listed near the test location, or skip if the data has none."""
    r = api.post(f"{API_URL}/api/customer/getShops", json={"lat": TEST_LAT, "long": TEST_LONG}, timeout=TIMEOUT)
    r.raise_for_status()
    shops = r.json().get("shops") or []
    if not shops:
        pytest.skip("no shops near the test location; set GATHR_TEST_LAT / GATHR_TEST_LONG")
    return shops[0]


@pytest.fixture(scope="session")
def shop_items(api, nearby_shop):
    r = api.get(f"{API_URL}/api/customer/getShopItem/{nearby_shop['id']}", timeout=TIMEOUT)
    r.raise_for_status()
    items = r.json().get("items") or []
    if not items:
        pytest.skip("the nearby shop has no items")
    return items


# Run Playwright against the locally installed Chrome, so no browser download is needed.
@pytest.fixture(scope="session")
def browser_type_launch_args(browser_type_launch_args):
    return {**browser_type_launch_args, "channel": os.environ.get("GATHR_BROWSER_CHANNEL", "chrome")}
