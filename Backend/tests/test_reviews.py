"""
test_reviews.py

Last Edited: 3/31/2026
Developers: Leo Plute
Description: Comprehensive tests for all /reviews endpoints.
             Tests POST (create review), GET /reviews/user, and GET /reviews/manufacturer/{id}
             Any inserted reviews are cleaned up in finally blocks.
"""

# Helper functions below

def get_manufacturer_id_by_name(client, name: str) -> int:
    """look up a manufacturer_id from the manufacturers list endpoint by name."""
    all_manufacturers = client.get("/manufacturers").json()
    match = next((m for m in all_manufacturers if m["name"] == name), None)
    assert match is not None, f"Could not find manufacturer '{name}' in DB"
    return match["manufacturer_id"]


# Tests below

# POST /reviews

def test_create_review_success(client, auth_headers, test_supabase_client):
    """successfully creates a review and verifies it exists in the DB."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")

    response = client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 4,
        "review": "Great communication and quality."
    }, headers=auth_headers)

    assert response.status_code == 204

    # verify it actually got inserted
    result = test_supabase_client.table("reviews").select("*").eq("manufacturer_id", mfr_id).execute()
    inserted = [r for r in result.data if r["review"] == "Great communication and quality."]

    try:
        assert len(inserted) == 1
        assert inserted[0]["rating"] == 4
    finally:
        if inserted:
            test_supabase_client.table("reviews").delete().eq("review_id", inserted[0]["review_id"]).execute()


def test_create_review_updates_average_rating(client, auth_headers, test_supabase_client):
    """after submitting a review, the manufacturer's average_rating is updated."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer LA Men")

    response = client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 5,
        "review": "Excellent turnaround time."
    }, headers=auth_headers)

    assert response.status_code == 204

    result = test_supabase_client.table("reviews").select("*").eq("manufacturer_id", mfr_id).execute()
    inserted = [r for r in result.data if r["review"] == "Excellent turnaround time."]

    try:
        mfr = test_supabase_client.table("manufacturers").select("average_rating").eq("manufacturer_id", mfr_id).single().execute()
        assert mfr.data["average_rating"] is not None
        assert isinstance(mfr.data["average_rating"], (int, float))
    finally:
        if inserted:
            test_supabase_client.table("reviews").delete().eq("review_id", inserted[0]["review_id"]).execute()


def test_create_review_no_auth(client):
    """submitting a review without an auth header returns 422."""
    mfr_id = 1
    response = client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 3,
        "review": "No auth test."
    })
    assert response.status_code == 422


def test_create_review_invalid_token(client):
    """submitting a review with a bad token returns 401."""
    mfr_id = 1
    response = client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 3,
        "review": "Bad token test."
    }, headers={"Authorization": "Bearer faketoken123"})
    assert response.status_code == 401


def test_create_review_rating_boundary_one(client, auth_headers, test_supabase_client):
    """rating of 1 (minimum) is accepted."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer Chicago Kids")

    response = client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 1,
        "review": "Very poor experience."
    }, headers=auth_headers)

    assert response.status_code == 204

    result = test_supabase_client.table("reviews").select("*").eq("manufacturer_id", mfr_id).execute()
    inserted = [r for r in result.data if r["review"] == "Very poor experience."]

    try:
        assert len(inserted) == 1
    finally:
        if inserted:
            test_supabase_client.table("reviews").delete().eq("review_id", inserted[0]["review_id"]).execute()


def test_create_review_rating_boundary_five(client, auth_headers, test_supabase_client):
    """rating of 5 (maximum) is accepted."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer Dallas Activewear")

    response = client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 5,
        "review": "Perfect in every way."
    }, headers=auth_headers)

    assert response.status_code == 204

    result = test_supabase_client.table("reviews").select("*").eq("manufacturer_id", mfr_id).execute()
    inserted = [r for r in result.data if r["review"] == "Perfect in every way."]

    try:
        assert len(inserted) == 1
    finally:
        if inserted:
            test_supabase_client.table("reviews").delete().eq("review_id", inserted[0]["review_id"]).execute()


# GET /reviews/user

def test_get_user_reviews_returns_list(client, auth_headers):
    """GET /reviews/user returns a dict with a 'reviews' key."""
    response = client.get("/reviews/user", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "reviews" in data
    assert isinstance(data["reviews"], list)


def test_get_user_reviews_no_auth(client):
    """GET /reviews/user without auth header returns 422."""
    response = client.get("/reviews/user")
    assert response.status_code == 422


def test_get_user_reviews_invalid_token(client):
    """GET /reviews/user with a bad token returns 401."""
    response = client.get("/reviews/user", headers={"Authorization": "Bearer faketoken123"})
    assert response.status_code == 401


def test_get_user_reviews_fields_present(client, auth_headers, test_supabase_client):
    """each review returned from /reviews/user has the expected fields."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer Miami Swimwear")

    client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 3,
        "review": "Decent, could improve packaging."
    }, headers=auth_headers)

    result = test_supabase_client.table("reviews").select("*").eq("manufacturer_id", mfr_id).execute()
    inserted = [r for r in result.data if r["review"] == "Decent, could improve packaging."]

    try:
        response = client.get("/reviews/user", headers=auth_headers)
        assert response.status_code == 200
        reviews = response.json()["reviews"]
        assert len(reviews) > 0
        for review in reviews:
            assert "id" in review
            assert "manufacturer_name" in review
            assert "rating" in review
            assert "message" in review
            assert "created_at" in review
    finally:
        if inserted:
            test_supabase_client.table("reviews").delete().eq("review_id", inserted[0]["review_id"]).execute()


def test_get_user_reviews_contains_submitted_review(client, auth_headers, test_supabase_client):
    """a review just submitted by the test user appears in GET /reviews/user."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer Seattle Outerwear")

    client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 2,
        "review": "Slow delivery times."
    }, headers=auth_headers)

    result = test_supabase_client.table("reviews").select("*").eq("manufacturer_id", mfr_id).execute()
    inserted = [r for r in result.data if r["review"] == "Slow delivery times."]

    try:
        response = client.get("/reviews/user", headers=auth_headers)
        messages = [r["message"] for r in response.json()["reviews"]]
        assert "Slow delivery times." in messages
    finally:
        if inserted:
            test_supabase_client.table("reviews").delete().eq("review_id", inserted[0]["review_id"]).execute()


# GET /reviews/manufacturer/{manufacturer_id}

def test_get_manufacturer_reviews_returns_list(client):
    """GET /reviews/manufacturer/{id} returns a dict with a 'reviews' key."""
    mfr_id = 1
    response = client.get(f"/reviews/manufacturer/{mfr_id}")
    assert response.status_code == 200
    data = response.json()
    assert "reviews" in data
    assert isinstance(data["reviews"], list)


def test_get_manufacturer_reviews_no_reviews(client):
    """manufacturer with no reviews returns empty list."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer Austin Denim")

    # NOTE: assumes Austin Denim has no seeded reviews. Adjust if seed data changes.
    response = client.get(f"/reviews/manufacturer/{mfr_id}")
    assert response.status_code == 200
    assert response.json() == {"reviews": []}


def test_get_manufacturer_reviews_fields_present(client, auth_headers, test_supabase_client):
    """each review in GET /reviews/manufacturer/{id} has expected fields."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer Boston Formal")

    client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 4,
        "review": "Great formal wear quality."
    }, headers=auth_headers)

    result = test_supabase_client.table("reviews").select("*").eq("manufacturer_id", mfr_id).execute()
    inserted = [r for r in result.data if r["review"] == "Great formal wear quality."]

    try:
        response = client.get(f"/reviews/manufacturer/{mfr_id}")
        assert response.status_code == 200
        reviews = response.json()["reviews"]
        assert len(reviews) > 0
        for review in reviews:
            assert "id" in review
            assert "user_name" in review
            assert "rating" in review
            assert "message" in review
            assert "created_at" in review
    finally:
        if inserted:
            test_supabase_client.table("reviews").delete().eq("review_id", inserted[0]["review_id"]).execute()


def test_get_manufacturer_reviews_contains_submitted_review(client, auth_headers, test_supabase_client):
    """a review submitted for a manufacturer appears in GET /reviews/manufacturer/{id}."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer Phoenix Budget")

    client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 3,
        "review": "Budget option, gets the job done."
    }, headers=auth_headers)

    result = test_supabase_client.table("reviews").select("*").eq("manufacturer_id", mfr_id).execute()
    inserted = [r for r in result.data if r["review"] == "Budget option, gets the job done."]

    try:
        response = client.get(f"/reviews/manufacturer/{mfr_id}")
        messages = [r["message"] for r in response.json()["reviews"]]
        assert "Budget option, gets the job done." in messages
    finally:
        if inserted:
            test_supabase_client.table("reviews").delete().eq("review_id", inserted[0]["review_id"]).execute()


def test_get_manufacturer_reviews_rating_is_numeric(client, auth_headers, test_supabase_client):
    """all ratings in GET /reviews/manufacturer/{id} are numeric."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer Portland Sustainable")

    client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 5,
        "review": "Eco-friendly and reliable."
    }, headers=auth_headers)

    result = test_supabase_client.table("reviews").select("*").eq("manufacturer_id", mfr_id).execute()
    inserted = [r for r in result.data if r["review"] == "Eco-friendly and reliable."]

    try:
        response = client.get(f"/reviews/manufacturer/{mfr_id}")
        for review in response.json()["reviews"]:
            assert isinstance(review["rating"], (int, float))
    finally:
        if inserted:
            test_supabase_client.table("reviews").delete().eq("review_id", inserted[0]["review_id"]).execute()


# Full flow test

def test_review_full_flow(client, auth_headers, test_supabase_client):
    """submit a review, verify it appears in both /user and /manufacturer/{id} endpoints."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")

    post_response = client.post("/reviews", json={
        "manufacturer_id": mfr_id,
        "rating": 5,
        "review": "Full flow test review."
    }, headers=auth_headers)

    assert post_response.status_code == 204

    result = test_supabase_client.table("reviews").select("*").eq("manufacturer_id", mfr_id).execute()
    inserted = [r for r in result.data if r["review"] == "Full flow test review."]

    try:
        # check it shows up in user reviews
        user_response = client.get("/reviews/user", headers=auth_headers)
        user_messages = [r["message"] for r in user_response.json()["reviews"]]
        assert "Full flow test review." in user_messages

        # check it shows up in manufacturer reviews
        mfr_response = client.get(f"/reviews/manufacturer/{mfr_id}")
        mfr_messages = [r["message"] for r in mfr_response.json()["reviews"]]
        assert "Full flow test review." in mfr_messages
    finally:
        if inserted:
            test_supabase_client.table("reviews").delete().eq("review_id", inserted[0]["review_id"]).execute()