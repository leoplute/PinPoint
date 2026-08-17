"""
test_auth.py

Last Edited: 3/31/2026
Developers: Leo Plute
Description: Tests for the /auth/updatePFP endpoint.
             Requires a profile-pics bucket in the test Supabase project
             with matching storage policies, and a row in the users table
             for the test user with a profile_pic_url column.
"""

import io


def make_fake_png() -> bytes:
    """minimal valid PNG bytes (1x1 white pixel)."""
    return (
        b'\x89PNG\r\n\x1a\n'
        b'\x00\x00\x00\rIHDR'
        b'\x00\x00\x00\x01'
        b'\x00\x00\x00\x01'
        b'\x08\x02'
        b'\x00\x00\x00'
        b'\x90wS\xde'
        b'\x00\x00\x00\x0cIDATx'
        b'\x9cc\xf8\xff\xff?\x00\x05\xfe\x02\xfe'
        b'\xdc\xccY\xe7'
        b'\x00\x00\x00\x00IEND'
        b'\xaeB`\x82'
    )


# POST /auth/updatePFP

def test_update_pfp_success(client, auth_headers, test_user_id, test_supabase_client):
    """successfully uploads a profile picture and returns 204."""
    response = client.post(
        "/auth/updatePFP",
        files={"file": (f"{test_user_id}.png", io.BytesIO(make_fake_png()), "image/png")},
        headers=auth_headers
    )
    assert response.status_code == 204

    test_supabase_client.storage.from_("profile_pics").remove([f"{test_user_id}.png"])


def test_update_pfp_url_updated_in_db(client, auth_headers, test_supabase_client, test_user_id):
    """after uploading, the users table profile_pic_url is updated."""
    client.post(
        "/auth/updatePFP",
        files={"file": (f"{test_user_id}.png", io.BytesIO(make_fake_png()), "image/png")},
        headers=auth_headers
    )

    result = test_supabase_client.table("users").select("profile_pic_url").eq("user_id", test_user_id).single().execute()
    assert result.data["profile_pic_url"] is not None
    assert result.data["profile_pic_url"] != ""
    assert "profile_pics" in result.data["profile_pic_url"]

    test_supabase_client.storage.from_("profile_pics").remove([f"{test_user_id}.png"])


def test_update_pfp_invalid_file_type(client, auth_headers, test_user_id):
    """uploading a non-image file type returns 400."""
    response = client.post(
        "/auth/updatePFP",
        files={"file": (f"{test_user_id}.pdf", io.BytesIO(b"%PDF fake content"), "application/pdf")},
        headers=auth_headers
    )
    assert response.status_code == 400


def test_update_pfp_no_auth(client, test_user_id):
    """uploading without an auth header returns 422."""
    response = client.post(
        "/auth/updatePFP",
        files={"file": (f"{test_user_id}.png", io.BytesIO(make_fake_png()), "image/png")},
    )
    assert response.status_code == 422


def test_update_pfp_invalid_token(client, test_user_id):
    """uploading with a bad token returns 401."""
    from main import app
    from security import get_current_user

    override = app.dependency_overrides.pop(get_current_user, None)
    try:
        response = client.post(
            "/auth/updatePFP",
            files={"file": (f"{test_user_id}.png", io.BytesIO(make_fake_png()), "image/png")},
            headers={"Authorization": "Bearer faketoken123"}
        )
        assert response.status_code == 401
    finally:
        if override:
            app.dependency_overrides[get_current_user] = override


def test_update_pfp_jpeg_accepted(client, auth_headers, test_user_id, test_supabase_client):
    """JPEG file type is accepted."""
    test_supabase_client.storage.from_("profile_pics").remove([f"{test_user_id}.png"])
    response = client.post(
        "/auth/updatePFP",
        files={"file": (f"{test_user_id}.jpg", io.BytesIO(make_fake_png()), "image/jpeg")},
        headers=auth_headers
    )
    assert response.status_code == 204

    test_supabase_client.storage.from_("profile_pics").remove([f"{test_user_id}.png"])

def test_update_pfp_webp_accepted(client, auth_headers, test_user_id, test_supabase_client): 
    """WebP file type is accepted."""
    test_supabase_client.storage.from_("profile_pics").remove([f"{test_user_id}.png"])
    response = client.post(
        "/auth/updatePFP",
        files={"file": (f"{test_user_id}.webp", io.BytesIO(make_fake_png()), "image/webp")},
        headers=auth_headers
    )
    assert response.status_code == 204

    test_supabase_client.storage.from_("profile_pics").remove([f"{test_user_id}.png"])



def test_update_pfp_file_too_large(client, auth_headers, test_user_id):
    """file larger than 5MB returns 400."""
    big_file = io.BytesIO(b"\x00" * (5 * 1024 * 1024 + 1))
    response = client.post(
        "/auth/updatePFP",
        files={"file": (f"{test_user_id}.png", big_file, "image/png")},
        headers=auth_headers
    )
    assert response.status_code == 400