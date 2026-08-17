"""
test_designs.py

Last Edited: 3/31/2026
Developers: Leo Plute
Description: Comprehensive tests for all /designs endpoints.
             Tests POST /designs/save, GET /designs/saved_designs, and DELETE /designs/delete/{design_id}
             Any uploaded designs are cleaned up in finally blocks.
"""

import io


def make_fake_glb() -> bytes:
    """returns minimal fake GLB bytes for upload tests."""
    return b"glTF" + b"\x00" * 20


# Tests below

# POST /designs/save

def test_save_design_success(client, auth_headers, test_supabase_client):
    """successfully saves a design and verifies it exists in the DB."""
    response = client.post(
        "/designs/save",
        data={"name": "Test Hoodie", "material": "cotton", "color": "#ff0000"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
        headers=auth_headers
    )

    assert response.status_code == 204

    result = test_supabase_client.table("saved_designs").select("*").eq("name", "Test Hoodie").execute()

    try:
        assert len(result.data) == 1
        design = result.data[0]
        assert design["material_used"] == "cotton"
        assert design["color_used"] == "#ff0000"
        assert design["model_url"] is not None
    finally:
        if result.data:
            design_id = result.data[0]["design_id"]
            user_id = result.data[0]["user_id"]
            test_supabase_client.table("saved_designs").delete().eq("design_id", design_id).execute()
            try:
                test_supabase_client.storage.from_("3d-models").remove([f"{user_id}/{design_id}.glb.gz"])
            except:
                pass


def test_save_design_no_auth(client):
    """saving a design without auth returns 422."""
    response = client.post(
        "/designs/save",
        data={"name": "No Auth Design", "material": "denim", "color": "#000000"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
    )
    assert response.status_code == 422


def test_save_design_invalid_token(client):
    """saving a design with a bad token returns 401."""
    response = client.post(
        "/designs/save",
        data={"name": "Bad Token Design", "material": "polyester", "color": "#ffffff"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
        headers={"Authorization": "Bearer faketoken123"}
    )
    assert response.status_code == 401


def test_save_design_default_color(client, auth_headers, test_supabase_client):
    """saving a design without color uses default #ffffff."""
    response = client.post(
        "/designs/save",
        data={"name": "Default Color Design", "material": "linen"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
        headers=auth_headers
    )

    assert response.status_code == 204

    result = test_supabase_client.table("saved_designs").select("*").eq("name", "Default Color Design").execute()

    try:
        assert len(result.data) == 1
        assert result.data[0]["color_used"] == "#ffffff"
    finally:
        if result.data:
            design_id = result.data[0]["design_id"]
            user_id = result.data[0]["user_id"]
            test_supabase_client.table("saved_designs").delete().eq("design_id", design_id).execute()
            try:
                test_supabase_client.storage.from_("3d-models").remove([f"{user_id}/{design_id}.glb.gz"])
            except:
                pass


def test_save_design_model_url_stored(client, auth_headers, test_supabase_client):
    """saved design has a non-empty model_url in the DB."""
    response = client.post(
        "/designs/save",
        data={"name": "URL Check Design", "material": "silk", "color": "#123456"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
        headers=auth_headers
    )

    assert response.status_code == 204

    result = test_supabase_client.table("saved_designs").select("*").eq("name", "URL Check Design").execute()

    try:
        assert result.data[0]["model_url"] != ""
        assert "3d-models" in result.data[0]["model_url"]
    finally:
        if result.data:
            design_id = result.data[0]["design_id"]
            user_id = result.data[0]["user_id"]
            test_supabase_client.table("saved_designs").delete().eq("design_id", design_id).execute()
            try:
                test_supabase_client.storage.from_("3d-models").remove([f"{user_id}/{design_id}.glb.gz"])
            except:
                pass


# GET /designs/saved_designs

def test_get_saved_designs_returns_list(client, auth_headers):
    """GET /designs/saved_designs returns a dict with a 'designs' key."""
    response = client.get("/designs/saved_designs", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "designs" in data
    assert isinstance(data["designs"], list)


def test_get_saved_designs_no_auth(client):
    """GET /designs/saved_designs without auth returns 422."""
    response = client.get("/designs/saved_designs")
    assert response.status_code == 422


def test_get_saved_designs_invalid_token(client):
    """GET /designs/saved_designs with bad token returns 401."""
    response = client.get("/designs/saved_designs", headers={"Authorization": "Bearer faketoken123"})
    assert response.status_code == 401


def test_get_saved_designs_contains_saved_design(client, auth_headers, test_supabase_client):
    """a design just saved appears in GET /designs/saved_designs."""
    client.post(
        "/designs/save",
        data={"name": "Appear In List Design", "material": "wool", "color": "#abcdef"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
        headers=auth_headers
    )

    result = test_supabase_client.table("saved_designs").select("*").eq("name", "Appear In List Design").execute()

    try:
        response = client.get("/designs/saved_designs", headers=auth_headers)
        names = [d["name"] for d in response.json()["designs"]]
        assert "Appear In List Design" in names
    finally:
        if result.data:
            design_id = result.data[0]["design_id"]
            user_id = result.data[0]["user_id"]
            test_supabase_client.table("saved_designs").delete().eq("design_id", design_id).execute()
            try:
                test_supabase_client.storage.from_("3d-models").remove([f"{user_id}/{design_id}.glb.gz"])
            except:
                pass


def test_get_saved_designs_fields_present(client, auth_headers, test_supabase_client):
    """each design in the list has expected fields."""
    client.post(
        "/designs/save",
        data={"name": "Fields Check Design", "material": "denim", "color": "#ffffff"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
        headers=auth_headers
    )

    result = test_supabase_client.table("saved_designs").select("*").eq("name", "Fields Check Design").execute()

    try:
        response = client.get("/designs/saved_designs", headers=auth_headers)
        designs = response.json()["designs"]
        assert len(designs) > 0
        for design in designs:
            assert "design_id" in design
            assert "name" in design
            assert "material_used" in design
            assert "color_used" in design
            assert "model_url" in design
            assert "created_at" in design
    finally:
        if result.data:
            design_id = result.data[0]["design_id"]
            user_id = result.data[0]["user_id"]
            test_supabase_client.table("saved_designs").delete().eq("design_id", design_id).execute()
            try:
                test_supabase_client.storage.from_("3d-models").remove([f"{user_id}/{design_id}.glb.gz"])
            except:
                pass


# DELETE /designs/delete/{design_id}

def test_delete_design_success(client, auth_headers, test_supabase_client):
    """successfully deletes a design and verifies it's gone from the DB."""
    client.post(
        "/designs/save",
        data={"name": "Delete Me Design", "material": "cotton", "color": "#ffffff"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
        headers=auth_headers
    )

    result = test_supabase_client.table("saved_designs").select("*").eq("name", "Delete Me Design").execute()
    assert len(result.data) == 1
    design_id = result.data[0]["design_id"]
    user_id = result.data[0]["user_id"]

    try:
        response = client.delete(f"/designs/delete/{design_id}", headers=auth_headers)
        assert response.status_code == 204

        # verify it's gone from DB
        check = test_supabase_client.table("saved_designs").select("*").eq("design_id", design_id).execute()
        assert len(check.data) == 0
    finally:
        # safety cleanup in case delete endpoint failed
        test_supabase_client.table("saved_designs").delete().eq("design_id", design_id).execute()
        try:
            test_supabase_client.storage.from_("3d-models").remove([f"{user_id}/{design_id}.glb.gz"])
        except:
            pass


def test_delete_design_not_found(client, auth_headers):
    """deleting a non-existent design_id returns 404."""
    response = client.delete("/designs/delete/00000000-0000-0000-0000-000000000000", headers=auth_headers)
    assert response.status_code == 404


def test_delete_design_no_auth(client, test_supabase_client, auth_headers):
    """deleting a design without auth returns 422."""
    client.post(
        "/designs/save",
        data={"name": "No Auth Delete Design", "material": "cotton", "color": "#ffffff"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
        headers=auth_headers
    )

    result = test_supabase_client.table("saved_designs").select("*").eq("name", "No Auth Delete Design").execute()
    design_id = result.data[0]["design_id"]
    user_id = result.data[0]["user_id"]

    try:
        response = client.delete(f"/designs/delete/{design_id}")
        assert response.status_code == 422
    finally:
        test_supabase_client.table("saved_designs").delete().eq("design_id", design_id).execute()
        try:
            test_supabase_client.storage.from_("3d-models").remove([f"{user_id}/{design_id}.glb.gz"])
        except:
            pass


def test_delete_design_invalid_token(client, test_supabase_client, auth_headers):
    """deleting a design with a bad token returns 401."""
    client.post(
        "/designs/save",
        data={"name": "Bad Token Delete Design", "material": "cotton", "color": "#ffffff"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
        headers=auth_headers
    )

    result = test_supabase_client.table("saved_designs").select("*").eq("name", "Bad Token Delete Design").execute()
    design_id = result.data[0]["design_id"]
    user_id = result.data[0]["user_id"]

    try:
        response = client.delete(f"/designs/delete/{design_id}", headers={"Authorization": "Bearer faketoken123"})
        assert response.status_code == 401
    finally:
        test_supabase_client.table("saved_designs").delete().eq("design_id", design_id).execute()
        try:
            test_supabase_client.storage.from_("3d-models").remove([f"{user_id}/{design_id}.glb.gz"])
        except:
            pass


# Full flow test

def test_designs_full_flow(client, auth_headers, test_supabase_client):
    """save a design, verify it appears in the list, then delete it and verify it's gone."""
    save_response = client.post(
        "/designs/save",
        data={"name": "Full Flow Design", "material": "polyester", "color": "#336699"},
        files={"file": ("test.glb.gz", io.BytesIO(make_fake_glb()), "model/gltf-binary")},
        headers=auth_headers
    )
    assert save_response.status_code == 204

    result = test_supabase_client.table("saved_designs").select("*").eq("name", "Full Flow Design").execute()
    assert len(result.data) == 1
    design_id = result.data[0]["design_id"]
    user_id = result.data[0]["user_id"]

    try:
        # verify it appears in list
        list_response = client.get("/designs/saved_designs", headers=auth_headers)
        names = [d["name"] for d in list_response.json()["designs"]]
        assert "Full Flow Design" in names

        # delete it
        delete_response = client.delete(f"/designs/delete/{design_id}", headers=auth_headers)
        assert delete_response.status_code == 204

        # verify it's gone from list
        list_response = client.get("/designs/saved_designs", headers=auth_headers)
        names = [d["name"] for d in list_response.json()["designs"]]
        assert "Full Flow Design" not in names
    finally:
        test_supabase_client.table("saved_designs").delete().eq("design_id", design_id).execute()
        try:
            test_supabase_client.storage.from_("3d-models").remove([f"{user_id}/{design_id}.glb.gz"])
        except:
            pass