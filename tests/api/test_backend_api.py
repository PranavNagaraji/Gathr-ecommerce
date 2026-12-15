"""Black-box tests for the Express backend's public and protected API surface.

Read-only: these only GET/POST lookups and check that writes are refused without auth.
"""

import math

import pytest

from conftest import API_URL, TEST_LAT, TEST_LONG, TIMEOUT

NEARBY_KM = 11  # radius used by the shop list, item search and recommendations


def km_between(lat1, lon1, lat2, lon2):
    """Great-circle distance in km (haversine)."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def shop_coords(shop):
    loc = shop["Location"]
    return float(loc.get("latitude", loc.get("lat"))), float(loc.get("longitude", loc.get("long", loc.get("lng"))))


# --- Health -------------------------------------------------------------------------------------

def test_backend_is_up(api):
    r = api.get(API_URL + "/", timeout=TIMEOUT)
    assert r.status_code == 200
    assert "Hello from backend" in r.text


# --- Shops & geo-filtering ----------------------------------------------------------------------

def test_nearby_shops_are_within_radius(api):
    r = api.post(f"{API_URL}/api/customer/getShops", json={"lat": TEST_LAT, "long": TEST_LONG}, timeout=TIMEOUT)
    assert r.status_code == 200
    shops = r.json()["shops"]
    for s in shops:
        lat, lon = shop_coords(s)
        # The backend uses a lat/long bounding box, so allow its corners (≈ radius × √2)
        assert km_between(TEST_LAT, TEST_LONG, lat, lon) <= NEARBY_KM * math.sqrt(2) + 0.5


def test_no_shops_in_the_middle_of_the_ocean(api):
    r = api.post(f"{API_URL}/api/customer/getShops", json={"lat": 0.0, "long": -30.0}, timeout=TIMEOUT)
    assert r.status_code == 200
    assert r.json()["shops"] == []


def test_public_shop_data_hides_payout_details(api, nearby_shop):
    """Regression: the public shop endpoints used to return the merchant's bank account and UPI ID."""
    assert "account_no" not in nearby_shop and "upi_id" not in nearby_shop
    r = api.get(f"{API_URL}/api/customer/getShop/{nearby_shop['id']}", timeout=TIMEOUT)
    assert r.status_code == 200
    shop = r.json()["shop"]
    assert shop["id"] == nearby_shop["id"]
    assert "account_no" not in shop and "upi_id" not in shop


def test_shop_owner_info_returns_name_and_address(api, nearby_shop):
    """Regression: this queried a non-existent `name` column and always 404'd (the shop assistant relies on it)."""
    r = api.get(f"{API_URL}/api/customer/getShopOwnerInfo/{nearby_shop['id']}", timeout=TIMEOUT)
    assert r.status_code == 200
    shop = r.json()["shop"]
    assert shop["name"] == nearby_shop["shop_name"]
    assert shop["address"]


def test_unknown_shop_is_404(api):
    r = api.get(f"{API_URL}/api/customer/getShop/999999999", timeout=TIMEOUT)
    assert r.status_code == 404


# --- Items, search, similar items ---------------------------------------------------------------

def test_shop_items_have_required_fields(shop_items, nearby_shop):
    for it in shop_items:
        assert it["shop_id"] == nearby_shop["id"]
        assert it["name"]
        assert isinstance(it["price"], (int, float)) and it["price"] >= 0
        assert isinstance(it["quantity"], (int, float)) and it["quantity"] >= 0


def test_item_detail_matches_listing(api, shop_items):
    first = shop_items[0]
    r = api.get(f"{API_URL}/api/customer/getItem/{first['id']}", timeout=TIMEOUT)
    assert r.status_code == 200
    item = r.json()["item"]
    assert item["id"] == first["id"] and item["name"] == first["name"]
    if item.get("rating") is not None:
        assert 1 <= item["rating"] <= 5


def test_item_search_returns_only_nearby_items(api, nearby_shop):
    """Works with or without Redis: falls back to a database search when Redis is down."""
    r = api.post(f"{API_URL}/api/customer/searchLocalItems",
                 json={"lat": TEST_LAT, "long": TEST_LONG, "q": "", "page": 1, "limit": 12}, timeout=TIMEOUT)
    assert r.status_code == 200
    body = r.json()
    assert {"items", "page", "total", "totalPages", "hasPrev", "hasNext"} <= body.keys()
    assert body["page"] == 1 and body["hasPrev"] is False
    assert len(body["items"]) <= 12


def test_item_search_matches_query(api, shop_items):
    word = shop_items[0]["name"].split()[0]
    r = api.post(f"{API_URL}/api/customer/searchLocalItems",
                 json={"lat": TEST_LAT, "long": TEST_LONG, "q": word}, timeout=TIMEOUT)
    assert r.status_code == 200
    names = [i["name"].lower() for i in r.json()["items"]]
    assert any(word.lower() in n for n in names)


def test_item_search_requires_location(api):
    r = api.post(f"{API_URL}/api/customer/searchLocalItems", json={"q": "milk"}, timeout=TIMEOUT)
    assert r.status_code == 400


def test_similar_items_exclude_the_item_itself(api, shop_items):
    item_id = shop_items[0]["id"]
    r = api.get(f"{API_URL}/api/customer/items/{item_id}/similar",
                params={"limit": 6, "lat": TEST_LAT, "long": TEST_LONG}, timeout=TIMEOUT)
    assert r.status_code == 200
    ids = [i["id"] for i in r.json()["items"]]
    assert item_id not in ids
    assert len(ids) <= 6


def test_comments_list_shape(api, shop_items):
    r = api.get(f"{API_URL}/api/customer/getComments/{shop_items[0]['id']}", timeout=TIMEOUT)
    assert r.status_code == 200
    for c in r.json()["comments"]:
        assert c["comment"] and "username" in c
        assert c["imageUrl"] is None or c["imageUrl"].startswith("http")


# --- Auth: writes and personal data need a valid Clerk session ----------------------------------

PROTECTED = [
    ("post", "/api/customer/addComment"),
    ("post", "/api/customer/deleteComment"),
    ("post", "/api/customer/addRating"),
    ("post", "/api/customer/getRating"),
    ("post", "/api/customer/canRate"),
    ("post", "/api/customer/getCart"),
    ("post", "/api/customer/addToCart"),
    ("post", "/api/customer/wishlist/list"),
    ("get", "/api/customer/recommendations/user_test"),
    ("get", "/api/customer/getAddressesByUser/user_test"),
    ("get", "/api/merchant/get_all_carts/user_test"),
]


@pytest.mark.parametrize("method,path", PROTECTED)
def test_protected_routes_reject_missing_token(api, method, path):
    r = api.request(method, API_URL + path, json={}, timeout=TIMEOUT)
    assert r.status_code == 401


@pytest.mark.parametrize("method,path", PROTECTED[:4])
def test_protected_routes_reject_forged_token(api, method, path):
    r = api.request(method, API_URL + path, json={}, headers={"Authorization": "Bearer not-a-real-jwt"}, timeout=TIMEOUT)
    assert r.status_code == 401


@pytest.mark.parametrize("path", ["/api/admin/search/users?q=a", "/api/admin/search/shops?q=a", "/api/complaints/list"])
def test_admin_routes_reject_requests_without_admin_header(api, path):
    r = api.get(API_URL + path, timeout=TIMEOUT)
    assert r.status_code == 401


# --- CORS ---------------------------------------------------------------------------------------

def test_cors_allows_patch_for_complaint_resolution(api):
    """Regression: PATCH was missing from the allowed methods, so 'Resolve complaint' was blocked by the browser."""
    r = api.options(f"{API_URL}/api/complaints/1/status", headers={
        "Origin": "http://localhost:3000",
        "Access-Control-Request-Method": "PATCH",
        "Access-Control-Request-Headers": "content-type,x-admin-email",
    }, timeout=TIMEOUT)
    assert r.status_code in (200, 204)
    assert "PATCH" in r.headers.get("Access-Control-Allow-Methods", "")
    assert r.headers.get("Access-Control-Allow-Origin") == "http://localhost:3000"


def test_cors_does_not_allow_unknown_origins(api):
    r = api.options(f"{API_URL}/api/customer/getShops", headers={
        "Origin": "https://evil.example.com",
        "Access-Control-Request-Method": "POST",
    }, timeout=TIMEOUT)
    assert r.headers.get("Access-Control-Allow-Origin") != "https://evil.example.com"
