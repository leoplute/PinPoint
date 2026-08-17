import pytest
from fastapi.testclient import TestClient
from supabase import create_client, Client
from dotenv import load_dotenv
import os

from main import app
from config.database import get_supabase_client
from security import get_current_user

load_dotenv()

@pytest.fixture(scope="session")
def test_supabase_client() -> Client:
    url = os.getenv("TEST_SUPABASE_URL")
    key = os.getenv("TEST_SUPABASE_KEY")
    return create_client(url, key)


@pytest.fixture(scope="session")
def client(test_supabase_client: Client):    
    # sign in once, reuse the user object for all requests
    auth_response = test_supabase_client.auth.sign_in_with_password({
        "email": os.getenv("TEST_USER_EMAIL"),
        "password": os.getenv("TEST_USER_PASSWORD")
    })
    test_user = auth_response.user

    async def override_get_current_user():
        return test_user

    app.dependency_overrides[get_supabase_client] = lambda: test_supabase_client
    app.dependency_overrides[get_current_user] = override_get_current_user
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()

@pytest.fixture(scope="session")
def auth_headers(test_supabase_client):
    response = test_supabase_client.auth.sign_in_with_password({
        "email": os.getenv("TEST_USER_EMAIL"),
        "password": os.getenv("TEST_USER_PASSWORD")
    })
    token = response.session.access_token
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="session")
def test_user_id(test_supabase_client):
    response = test_supabase_client.auth.sign_in_with_password({
        "email": os.getenv("TEST_USER_EMAIL"),
        "password": os.getenv("TEST_USER_PASSWORD")
    })
    return response.user.id


@pytest.fixture(scope="session", autouse=True)
def cleanup(test_supabase_client):
    yield
    test_supabase_client.auth.sign_out()