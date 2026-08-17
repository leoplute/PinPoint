"""
test_manufacturers.py

Last Edited: 3/26/2026
Developers: Leo Plute
Description: Comprehensive tests for all /manufacturers endpoints.
             All assertions are based on 10 known test manufacturers,
             or any data added to the test DB earlier in the test.
"""


# Helper functions below

def get_manufacturer_id_by_name(client, name:str) -> int:
    '''look up a manufacturer_id from the list endpoint by name'''
    all_manufacturers = client.get("/manufacturers").json()
    match = next((m for m in all_manufacturers if m["name"] == name), None)
    assert match is not None, f"Could not find manufacturer '{name}' in DB"
    return match['manufacturer_id']


def get_price_id_by_level(client, level:str) -> int:
    '''look up a price_id by price level name'''
    prices = client.get("/manufacturers/prices").json()
    match = next((p for p in prices if p["price_level"] == level), None)
    assert match is not None, f"Could not find price level '{level}' in DB"
    return match["price_id"]


# Tests below

# GET /manufacturers (list + filtering)

def test_list_manufacturers_returns_ten(client):
    '''simple test just checking we get back expected 10 manufacturers'''
    response = client.get("/manufacturers")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 10


def test_list_manufacturers_fields_present(client):
    """each manufacturer has the expected top level fields."""
    response = client.get("/manufacturers")
    expected_fields = {"manufacturer_id", "name", "location", "address", "phone", "email", "contactee", "description", "rating"}
    for m in response.json():
        assert expected_fields.issubset(m.keys()), f"Missing fields in: {m['name']}"


def test_list_manufacturers_all_names_present(client):
    """all 10 test manufacturer names are in the response."""
    expected_names = [
        "TEST Manufacturer NY Women",
        "TEST Manufacturer LA Men",
        "TEST Manufacturer Chicago Kids",
        "TEST Manufacturer Dallas Activewear",
        "TEST Manufacturer Miami Swimwear",
        "TEST Manufacturer Seattle Outerwear",
        "TEST Manufacturer Austin Denim",
        "TEST Manufacturer Boston Formal",
        "TEST Manufacturer Phoenix Budget",
        "TEST Manufacturer Portland Sustainable",
    ]
    names = [m["name"] for m in client.get("/manufacturers").json()]
    for name in expected_names:
        assert name in names, f"Expected '{name}' in response"
 
 
def test_list_manufacturers_no_null_names(client):
    """no manufacturer in the list has a null or empty name."""
    for m in client.get("/manufacturers").json():
        assert m["name"], f"manufacturer_id {m['manufacturer_id']} has no name"
 
 
def test_list_manufacturers_no_null_locations(client):
    """no manufacturer in the list has a null location."""
    for m in client.get("/manufacturers").json():
        assert m["location"], f"manufacturer_id {m['manufacturer_id']} has no location"
 
 
def test_list_manufacturers_rating_is_numeric(client):
    """rating field is a number (int or float) for all manufacturers."""
    for m in client.get("/manufacturers").json():
        assert isinstance(m["rating"], (int, float)), f"Non-numeric rating for {m['name']}"
 
 
def test_filter_by_location_new_york(client):
    """filtering by New York returns only TEST Manufacturer NY Women."""
    response = client.get("/manufacturers?location=New York")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["name"] == "TEST Manufacturer NY Women"
 
 
def test_filter_by_location_dallas(client):
    """filtering by Dallas returns only TEST Manufacturer Dallas Activewear."""
    response = client.get("/manufacturers?location=Dallas")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["name"] == "TEST Manufacturer Dallas Activewear"
 
 
def test_filter_by_location_no_results(client):
    """filtering by a location with no manufacturers returns empty list."""
    response = client.get("/manufacturers?location=Faketown")
    assert response.status_code == 200
    assert response.json() == []
 
 
def test_filter_by_price_budget(client):
    """filtering by Budget returns Chicago Kids and Phoenix Budget."""
    budget_id = get_price_id_by_level(client, "Budget")
    response = client.get(f"/manufacturers?priceLevel={budget_id}")
    assert response.status_code == 200
    names = [m["name"] for m in response.json()]
    assert len(names) == 2
    assert "TEST Manufacturer Chicago Kids" in names
    assert "TEST Manufacturer Phoenix Budget" in names
 
 
def test_filter_by_price_designer(client):
    """filtering by Designer returns Seattle Outerwear and Boston Formal."""
    designer_id = get_price_id_by_level(client, "Designer")
    response = client.get(f"/manufacturers?priceLevel={designer_id}")
    assert response.status_code == 200
    names = [m["name"] for m in response.json()]
    assert len(names) == 2
    assert "TEST Manufacturer Seattle Outerwear" in names
    assert "TEST Manufacturer Boston Formal" in names
 
 
def test_filter_by_price_moderate(client):
    """filtering by Moderate returns LA Men, Dallas Activewear, and Austin Denim."""
    moderate_id = get_price_id_by_level(client, "Moderate")
    response = client.get(f"/manufacturers?priceLevel={moderate_id}")
    assert response.status_code == 200
    names = [m["name"] for m in response.json()]
    assert "TEST Manufacturer LA Men" in names
    assert "TEST Manufacturer Dallas Activewear" in names
    assert "TEST Manufacturer Austin Denim" in names
 
 
def test_filter_combined_location_and_price_match(client):
    """combining location=Los Angeles and price=Moderate returns only LA Men."""
    moderate_id = get_price_id_by_level(client, "Moderate")
    response = client.get(f"/manufacturers?location=Los Angeles&priceLevel={moderate_id}")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["name"] == "TEST Manufacturer LA Men"
 
 
def test_filter_combined_no_match(client):
    """combining Budget price + New York location returns empty (NY Women is Better)."""
    budget_id = get_price_id_by_level(client, "Budget")
    response = client.get(f"/manufacturers?location=New York&priceLevel={budget_id}")
    assert response.status_code == 200
    assert response.json() == []
 
 
def test_list_manufacturers_new_entry_reflected(client, test_supabase_client):
    """a manufacturer inserted directly into the DB shows up in the list endpoint."""
    insert = test_supabase_client.table("manufacturers").insert({
        "name": "TEMP Manufacturer Insert Test",
        "location": "Salt Lake City",
        "address": "99 Temp St, Salt Lake City, UT, 84101",
        "phone": "801-000-9999",
        "email": "temp@temptest.com",
        "contactee": "Temp Contact",
        "description": "Temporary entry for insert reflection test"
    }).execute()
 
    temp_id = insert.data[0]["manufacturer_id"]
 
    try:
        response = client.get("/manufacturers")
        names = [m["name"] for m in response.json()]
        assert "TEMP Manufacturer Insert Test" in names
        assert len(response.json()) == 11
    finally:
        test_supabase_client.table("manufacturers").delete().eq("manufacturer_id", temp_id).execute()
 
 
def test_list_manufacturers_deleted_entry_not_reflected(client, test_supabase_client):
    """a manufacturer deleted from the DB no longer shows up in the list endpoint."""
    insert = test_supabase_client.table("manufacturers").insert({
        "name": "TEMP Manufacturer Delete Test",
        "location": "Boise",
        "address": "88 Temp St, Boise, ID, 83701",
        "phone": "208-000-8888",
        "email": "tempdelete@temptest.com",
        "contactee": "Temp Delete Contact",
        "description": "Temporary entry for delete reflection test"
    }).execute()
 
    temp_id = insert.data[0]["manufacturer_id"]
    test_supabase_client.table("manufacturers").delete().eq("manufacturer_id", temp_id).execute()
 
    response = client.get("/manufacturers")
    names = [m["name"] for m in response.json()]
    assert "TEMP Manufacturer Delete Test" not in names
    assert len(response.json()) == 10
 
 
# GET /manufacturers/locations
 
def test_get_locations_returns_list(client):
    """locations endpoint returns a non-empty list of strings."""
    response = client.get("/manufacturers/locations")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert all(isinstance(loc, str) for loc in data)
 
 
def test_get_locations_contains_seeded_cities(client):
    """all 10 seeded cities are present in the locations list."""
    expected = ["New York", "Los Angeles", "Chicago", "Dallas", "Miami",
                "Seattle", "Austin", "Boston", "Phoenix", "Portland"]
    data = client.get("/manufacturers/locations").json()
    for loc in expected:
        assert loc in data, f"Expected location '{loc}' not found"
 
 
def test_get_locations_sorted(client):
    """locations are returned in sorted alphabetical order."""
    data = client.get("/manufacturers/locations").json()
    assert data == sorted(data)
 
 
def test_get_locations_no_duplicates(client):
    """locations list contains no duplicate values."""
    data = client.get("/manufacturers/locations").json()
    assert len(data) == len(set(data))
 
 
def test_get_locations_new_location_appears(client, test_supabase_client):
    """a new unique location inserted into the DB appears in the locations list."""
    insert = test_supabase_client.table("manufacturers").insert({
        "name": "TEMP Manufacturer Location Test",
        "location": "Albuquerque",
        "address": "77 Temp St, Albuquerque, NM, 87101",
        "phone": "505-000-7777",
        "email": "temploc@temptest.com",
        "contactee": "Temp Loc Contact",
        "description": "Temporary entry for location test"
    }).execute()
 
    temp_id = insert.data[0]["manufacturer_id"]
 
    try:
        data = client.get("/manufacturers/locations").json()
        assert "Albuquerque" in data
    finally:
        test_supabase_client.table("manufacturers").delete().eq("manufacturer_id", temp_id).execute()
 
 
def test_get_locations_deleted_location_removed(client, test_supabase_client):
    """a location that no longer has any manufacturers is removed from the list."""
    insert = test_supabase_client.table("manufacturers").insert({
        "name": "TEMP Manufacturer Location Delete Test",
        "location": "Reno",
        "address": "66 Temp St, Reno, NV, 89501",
        "phone": "775-000-6666",
        "email": "templocdel@temptest.com",
        "contactee": "Temp Loc Del Contact",
        "description": "Temporary entry for location delete test"
    }).execute()
 
    temp_id = insert.data[0]["manufacturer_id"]
    test_supabase_client.table("manufacturers").delete().eq("manufacturer_id", temp_id).execute()
 
    data = client.get("/manufacturers/locations").json()
    assert "Reno" not in data
 
 
# GET /manufacturers/prices
 
def test_get_prices_returns_list(client):
    """prices endpoint returns a non-empty list."""
    response = client.get("/manufacturers/prices")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
    assert len(response.json()) > 0
 
 
def test_get_prices_contains_seeded_levels(client):
    """all 4 seeded price levels are present."""
    levels = [p["price_level"] for p in client.get("/manufacturers/prices").json()]
    for level in ["Budget", "Moderate", "Better", "Designer"]:
        assert level in levels, f"Expected price level '{level}' not found"
 
 
def test_get_prices_have_ids(client):
    """each price object has price_id and price_level."""
    for p in client.get("/manufacturers/prices").json():
        assert "price_id" in p
        assert "price_level" in p
 
 
def test_get_prices_new_level_appears(client, test_supabase_client):
    """a new price level inserted directly appears in the prices endpoint."""
    insert = test_supabase_client.table("prices").insert({"price_level": "TEMP Ultra Budget"}).execute()
    temp_id = insert.data[0]["price_id"]
 
    try:
        levels = [p["price_level"] for p in client.get("/manufacturers/prices").json()]
        assert "TEMP Ultra Budget" in levels
    finally:
        test_supabase_client.table("prices").delete().eq("price_id", temp_id).execute()
 
 
# GET /manufacturers/product-categories
 
def test_get_product_categories_returns_list(client):
    """product categories endpoint returns a non-empty list."""
    response = client.get("/manufacturers/product-categories")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
    assert len(response.json()) > 0
 
 
def test_get_product_categories_contains_seeded(client):
    """all seeded product categories are present."""
    data = client.get("/manufacturers/product-categories").json()
    names = [c["category_name"] if isinstance(c, dict) else c for c in data]
    for cat in ["Evening", "Sportswear", "Denim", "Activewear", "Outerwear", "Swimwear", "Formal"]:
        assert cat in names, f"Expected category '{cat}' not found"
 
 
def test_get_product_categories_new_category_appears(client, test_supabase_client):
    """a new product category inserted directly appears in the endpoint."""
    insert = test_supabase_client.table("product_categories").insert({"category_name": "TEMP Loungewear"}).execute()
    temp_id = insert.data[0]["product_category_id"]
 
    try:
        data = client.get("/manufacturers/product-categories").json()
        names = [c["category_name"] if isinstance(c, dict) else c for c in data]
        assert "TEMP Loungewear" in names
    finally:
        test_supabase_client.table("product_categories").delete().eq("product_category_id", temp_id).execute()
 
 
# GET /manufacturers/services
 
def test_get_services_returns_list(client):
    """services endpoint returns a non-empty list."""
    response = client.get("/manufacturers/services")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
    assert len(response.json()) > 0
 
 
def test_get_services_contains_seeded(client):
    """all seeded services are present in the response."""
    names = [s["service_name"] for s in client.get("/manufacturers/services").json()]
    for service in ["Cutting", "Sewing", "Embroidery", "Screen Printing", "Dyeing", "Knitting"]:
        assert service in names, f"Expected service '{service}' not found"
 
 
def test_get_services_have_ids(client):
    """each service object has service_id and service_name."""
    for s in client.get("/manufacturers/services").json():
        assert "service_id" in s
        assert "service_name" in s
 
 
def test_get_services_new_service_appears(client, test_supabase_client):
    """a new service inserted directly appears in the services endpoint."""
    insert = test_supabase_client.table("services").insert({"service_name": "TEMP Laser Cutting"}).execute()
    temp_id = insert.data[0]["service_id"]
 
    try:
        names = [s["service_name"] for s in client.get("/manufacturers/services").json()]
        assert "TEMP Laser Cutting" in names
    finally:
        test_supabase_client.table("services").delete().eq("service_id", temp_id).execute()
 
 
# GET /manufacturers/minimums
 
def test_get_minimums_returns_list(client):
    """minimums endpoint returns a non-empty list."""
    response = client.get("/manufacturers/minimums")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
    assert len(response.json()) > 0
 
 
def test_get_minimums_contains_seeded(client):
    """all seeded minimum ranges are present."""
    ranges = [m["minimum_range"] for m in client.get("/manufacturers/minimums").json()]
    for r in ["1-10 Proto & Samples", "10-50 Prod", "50-100 Prod", "100-500 Prod", "500-1000 Prod", "1000+ Prod"]:
        assert r in ranges, f"Expected minimum range '{r}' not found"
 
 
def test_get_minimums_have_ids(client):
    """each minimum object has minimum_id and minimum_range."""
    for m in client.get("/manufacturers/minimums").json():
        assert "minimum_id" in m
        assert "minimum_range" in m
 
 
def test_get_minimums_new_minimum_appears(client, test_supabase_client):
    """a new minimum range inserted directly appears in the minimums endpoint."""
    insert = test_supabase_client.table("minimums").insert({"minimum_range": "TEMP 9999+"}).execute()
    temp_id = insert.data[0]["minimum_id"]
 
    try:
        ranges = [m["minimum_range"] for m in client.get("/manufacturers/minimums").json()]
        assert "TEMP 9999+" in ranges
    finally:
        test_supabase_client.table("minimums").delete().eq("minimum_id", temp_id).execute()
 
 
# GET /manufacturers/{manufacturer_id}  (profile)
 
def test_get_manufacturer_by_id_valid(client):
    """fetching NY Women by ID returns correct data."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    response = client.get(f"/manufacturers/{mfr_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "TEST Manufacturer NY Women"
    assert data["location"] == "New York"
    assert data["email"] == "test1@testmanufacturer.com"
 
 
def test_get_manufacturer_by_id_has_price_range(client):
    """manufacturer profile includes price_range field with correct value."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    data = client.get(f"/manufacturers/{mfr_id}").json()
    assert "price_range" in data
    assert "Better" in data["price_range"]
 
 
def test_get_manufacturer_by_id_has_rating(client):
    """manufacturer profile includes a rating field."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    data = client.get(f"/manufacturers/{mfr_id}").json()
    assert "rating" in data
 
 
def test_get_manufacturer_by_id_invalid(client):
    """fetching a non-existent manufacturer ID returns 404."""
    response = client.get("/manufacturers/99999")
    assert response.status_code == 404
 
 
def test_get_manufacturer_profile_temp_inserted(client, test_supabase_client):
    """a manufacturer inserted directly is fetchable by ID via the profile endpoint."""
    insert = test_supabase_client.table("manufacturers").insert({
        "name": "TEMP Manufacturer Profile Test",
        "location": "Denver",
        "address": "55 Temp St, Denver, CO, 80201",
        "phone": "720-000-5555",
        "email": "tempprofile@temptest.com",
        "contactee": "Temp Profile Contact",
        "description": "Temporary entry for profile fetch test"
    }).execute()
 
    temp_id = insert.data[0]["manufacturer_id"]
 
    try:
        response = client.get(f"/manufacturers/{temp_id}")
        assert response.status_code == 200
        assert response.json()["name"] == "TEMP Manufacturer Profile Test"
    finally:
        test_supabase_client.table("manufacturers").delete().eq("manufacturer_id", temp_id).execute()
 
 
def test_get_manufacturer_profile_after_delete_returns_404(client, test_supabase_client):
    """after deleting a manufacturer, fetching its profile returns 404."""
    insert = test_supabase_client.table("manufacturers").insert({
        "name": "TEMP Manufacturer 404 Test",
        "location": "Tampa",
        "address": "44 Temp St, Tampa, FL, 33601",
        "phone": "813-000-4444",
        "email": "temp404@temptest.com",
        "contactee": "Temp 404 Contact",
        "description": "Temporary entry for 404 test"
    }).execute()
 
    temp_id = insert.data[0]["manufacturer_id"]
    test_supabase_client.table("manufacturers").delete().eq("manufacturer_id", temp_id).execute()
 
    response = client.get(f"/manufacturers/{temp_id}")
    assert response.status_code == 404
 
 
# GET /manufacturers/{manufacturer_id}/categories
 
def test_get_manufacturer_categories_valid(client):
    """returns correct categories for NY Women."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    response = client.get(f"/manufacturers/{mfr_id}/categories")
    assert response.status_code == 200
    data = response.json()
    assert "categories" in data
    names = [c["category_name"] for c in data["categories"]]
    assert "Women's" in names
 
 
def test_get_manufacturer_categories_multi(client):
    """a manufacturer with multiple categories returns all of them."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer Miami Swimwear")
    data = client.get(f"/manufacturers/{mfr_id}/categories").json()
    names = [c["category_name"] for c in data["categories"]]
    assert "Women's" in names
    assert "Men's" in names
 
 
def test_get_manufacturer_categories_invalid_id(client):
    """returns empty categories for non-existent manufacturer."""
    response = client.get("/manufacturers/99999/categories")
    assert response.status_code == 200
    assert response.json() == {"categories": []}
 
 
def test_get_manufacturer_categories_temp_link(client, test_supabase_client):
    """a category linked via junction table is returned in the manufacturer's categories."""
    mfr_insert = test_supabase_client.table("manufacturers").insert({
        "name": "TEMP Manufacturer Cat Link Test",
        "location": "Nashville",
        "address": "33 Temp St, Nashville, TN, 37201",
        "phone": "615-000-3333",
        "email": "tempcatlink@temptest.com",
        "contactee": "Temp Cat Link Contact",
        "description": "Temporary entry for category link test"
    }).execute()
    temp_mfr_id = mfr_insert.data[0]["manufacturer_id"]
 
    cat_result = test_supabase_client.table("categories").select("category_id").eq("category_name", "Women's").execute()
    cat_id = cat_result.data[0]["category_id"]
 
    test_supabase_client.table("manufacturer_categories").insert({
        "manufacturer_id": temp_mfr_id,
        "category_id": cat_id
    }).execute()
 
    try:
        data = client.get(f"/manufacturers/{temp_mfr_id}/categories").json()
        names = [c["category_name"] for c in data["categories"]]
        assert "Women's" in names
    finally:
        test_supabase_client.table("manufacturer_categories").delete().eq("manufacturer_id", temp_mfr_id).execute()
        test_supabase_client.table("manufacturers").delete().eq("manufacturer_id", temp_mfr_id).execute()
 
 
# GET /manufacturers/{manufacturer_id}/services
 
def test_get_manufacturer_services_valid(client):
    """returns correct services for NY Women."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    data = client.get(f"/manufacturers/{mfr_id}/services").json()
    assert "services" in data
    names = [s["service_name"] for s in data["services"]]
    assert "Cutting" in names
    assert "Sewing" in names
    assert "Sample Making" in names
 
 
def test_get_manufacturer_services_invalid_id(client):
    """returns empty services for non-existent manufacturer."""
    response = client.get("/manufacturers/99999/services")
    assert response.status_code == 200
    assert response.json() == {"services": []}
 
 
def test_get_manufacturer_services_temp_link(client, test_supabase_client):
    """a service linked via junction table is returned in the manufacturer's services."""
    mfr_insert = test_supabase_client.table("manufacturers").insert({
        "name": "TEMP Manufacturer Svc Link Test",
        "location": "Charlotte",
        "address": "22 Temp St, Charlotte, NC, 28201",
        "phone": "704-000-2222",
        "email": "tempsvclink@temptest.com",
        "contactee": "Temp Svc Link Contact",
        "description": "Temporary entry for service link test"
    }).execute()
    temp_mfr_id = mfr_insert.data[0]["manufacturer_id"]
 
    svc_result = test_supabase_client.table("services").select("service_id").eq("service_name", "Embroidery").execute()
    svc_id = svc_result.data[0]["service_id"]
 
    test_supabase_client.table("manufacturer_services").insert({
        "manufacturer_id": temp_mfr_id,
        "service_id": svc_id
    }).execute()
 
    try:
        data = client.get(f"/manufacturers/{temp_mfr_id}/services").json()
        names = [s["service_name"] for s in data["services"]]
        assert "Embroidery" in names
    finally:
        test_supabase_client.table("manufacturer_services").delete().eq("manufacturer_id", temp_mfr_id).execute()
        test_supabase_client.table("manufacturers").delete().eq("manufacturer_id", temp_mfr_id).execute()
 
 
# GET /manufacturers/{manufacturer_id}/minimums
 
def test_get_manufacturer_minimums_valid(client):
    """returns correct minimums for NY Women."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    data = client.get(f"/manufacturers/{mfr_id}/minimums").json()
    assert "minimums" in data
    ranges = [m["minimum_range"] for m in data["minimums"]]
    assert "1-10 Proto & Samples" in ranges
    assert "10-50 Prod" in ranges
 
 
def test_get_manufacturer_minimums_invalid_id(client):
    """returns empty minimums for non-existent manufacturer."""
    response = client.get("/manufacturers/99999/minimums")
    assert response.status_code == 200
    assert response.json() == {"minimums": []}
 
 
def test_get_manufacturer_minimums_temp_link(client, test_supabase_client):
    """a minimum linked via junction table is returned in the manufacturer's minimums."""
    mfr_insert = test_supabase_client.table("manufacturers").insert({
        "name": "TEMP Manufacturer Min Link Test",
        "location": "Indianapolis",
        "address": "11 Temp St, Indianapolis, IN, 46201",
        "phone": "317-000-1111",
        "email": "tempminlink@temptest.com",
        "contactee": "Temp Min Link Contact",
        "description": "Temporary entry for minimum link test"
    }).execute()
    temp_mfr_id = mfr_insert.data[0]["manufacturer_id"]
 
    min_result = test_supabase_client.table("minimums").select("minimum_id").eq("minimum_range", "1000+ Prod").execute()
    min_id = min_result.data[0]["minimum_id"]
 
    test_supabase_client.table("manufacturer_minimums").insert({
        "manufacturer_id": temp_mfr_id,
        "minimum_id": min_id
    }).execute()
 
    try:
        data = client.get(f"/manufacturers/{temp_mfr_id}/minimums").json()
        ranges = [m["minimum_range"] for m in data["minimums"]]
        assert "1000+ Prod" in ranges
    finally:
        test_supabase_client.table("manufacturer_minimums").delete().eq("manufacturer_id", temp_mfr_id).execute()
        test_supabase_client.table("manufacturers").delete().eq("manufacturer_id", temp_mfr_id).execute()
 
 
# GET /manufacturers/{manufacturer_id}/products
 
def test_get_manufacturer_products_valid(client):
    """returns products grouped by category for NY Women."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    response = client.get(f"/manufacturers/{mfr_id}/products")
    assert response.status_code == 200
    data = response.json()
    assert "products" in data
    assert len(data["products"]) > 0
 
 
def test_get_manufacturer_products_structure(client):
    """each product group has category_name and a products list with id and name."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    data = client.get(f"/manufacturers/{mfr_id}/products").json()
    for group in data["products"]:
        assert "category_name" in group
        assert "products" in group
        assert isinstance(group["products"], list)
        for product in group["products"]:
            assert "product_type_id" in product
            assert "product_type_name" in product
 
 
def test_get_manufacturer_products_contains_expected_categories(client):
    """NY Women has Evening and Sportswear product categories."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    data = client.get(f"/manufacturers/{mfr_id}/products").json()
    category_names = [c["category_name"] for c in data["products"]]
    assert "Evening" in category_names
    assert "Sportswear" in category_names
 
 
def test_get_manufacturer_products_contains_expected_items(client):
    """NY Women has the correct specific product types."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    data = client.get(f"/manufacturers/{mfr_id}/products").json()
    all_products = [p["product_type_name"] for group in data["products"] for p in group["products"]]
    assert "Cocktail Dresses" in all_products
    assert "Evening Dresses" in all_products
    assert "Blouses" in all_products
    assert "Skirts" in all_products
 
 
def test_get_manufacturer_products_invalid_id(client):
    """returns 404 for a non-existent manufacturer's products."""
    response = client.get("/manufacturers/99999/products")
    assert response.status_code == 404



# Save manufacturers flow

def test_saved_manufacturers_flow(client, auth_headers):
    """Save a manufacturer, verify it appears in saved list, then unsave and verify it's gone."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")

    # save
    save_response = client.post(f"/manufacturers/{mfr_id}/save", headers=auth_headers)
    assert save_response.status_code == 200
    assert save_response.json()["saved"] == True

    # verify it's in the saved list
    saved_response = client.get("/manufacturers/saved", headers=auth_headers)
    assert saved_response.status_code == 200
    saved_ids = [m["manufacturer_id"] for m in saved_response.json()["manufacturers"]]
    assert mfr_id in saved_ids

    # unsave
    unsave_response = client.post(f"/manufacturers/{mfr_id}/save", headers=auth_headers)
    assert unsave_response.status_code == 200
    assert unsave_response.json()["saved"] == False

    # verify it's gone
    saved_response = client.get("/manufacturers/saved", headers=auth_headers)
    assert saved_response.status_code == 200
    saved_ids = [m["manufacturer_id"] for m in saved_response.json()["manufacturers"]]
    assert mfr_id not in saved_ids
