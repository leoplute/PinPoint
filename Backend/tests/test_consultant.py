"""
test_consultant.py

Last Edited: 3/31/2026
Developers: Leo Plute
Description: Tests for the /consultant/chat endpoint.
             Hits the real Groq API (free tier) to verify the endpoint works end to end.
"""

from routers.consultant import TUTORIAL_OFFER


# POST /consultant/chat

def test_consultant_chat_tutorial_offer(client):
    """tutorial-style prompts should ask permission before starting the walkthrough."""
    response = client.post("/consultant/chat", json={
        "messages": [
            {"role": "user", "content": "show me around the site"}
        ]
    })
    assert response.status_code == 200
    assert response.json()["reply"] == TUTORIAL_OFFER


def test_consultant_chat_tutorial_starts_with_base_page_only(client):
    """confirming the tutorial should start with the PinPoint base page only."""
    response = client.post("/consultant/chat", json={
        "messages": [
            {"role": "user", "content": "show me around the site"},
            {"role": "assistant", "content": TUTORIAL_OFFER},
            {"role": "user", "content": "yes"},
        ]
    })
    assert response.status_code == 200
    reply = response.json()["reply"]
    assert "[PinPoint](/)" in reply
    assert "[Home](/)" not in reply
    assert "[Find Manufacturers](/filter)" not in reply
    assert "filter options" in reply
    assert "Say next when you want the next page." in reply


def test_consultant_chat_tutorial_advances_one_page_at_a_time(client):
    """saying next should move the tutorial forward by one page."""
    response = client.post("/consultant/chat", json={
        "messages": [
            {"role": "user", "content": "show me around the site"},
            {"role": "assistant", "content": TUTORIAL_OFFER},
            {"role": "user", "content": "yes"},
            {
                "role": "assistant",
                "content": (
                    "Let's start with the base page.\n"
                    "- [PinPoint](/): This is the base manufacturer page where you can browse companies "
                    "and use the filter options here to narrow results. Helpful note: Use the filters "
                    "on this page before reaching out so you can focus on better matches.\n"
                    "Say next when you want the next page."
                ),
            },
            {"role": "user", "content": "next"},
        ]
    })
    assert response.status_code == 200
    reply = response.json()["reply"]
    assert "[Profile](/profile)" in reply
    assert "[PinPoint](/)" not in reply
    assert "Say next when you want the next page." in reply

def test_consultant_chat_returns_reply(client):
    """valid message list returns a response with a 'reply' key."""
    response = client.post("/consultant/chat", json={
        "messages": [
            {"role": "user", "content": "What is a tech pack?"}
        ]
    })
    assert response.status_code == 200
    data = response.json()
    assert "reply" in data
    assert isinstance(data["reply"], str)
    assert len(data["reply"]) > 0


def test_consultant_chat_reply_is_nonempty(client):
    """Groq returns a non-empty string for a basic manufacturing question."""
    response = client.post("/consultant/chat", json={
        "messages": [
            {"role": "user", "content": "How do I find a clothing manufacturer?"}
        ]
    })
    assert response.status_code == 200
    assert len(response.json()["reply"].strip()) > 0


def test_consultant_chat_messages_not_list(client):
    """passing messages as a non-list returns 400."""
    response = client.post("/consultant/chat", json={
        "messages": "this should be a list"
    })
    assert response.status_code == 400


def test_consultant_chat_empty_messages(client):
    """empty messages list is accepted and returns a reply."""
    response = client.post("/consultant/chat", json={
        "messages": []
    })
    assert response.status_code == 200
    assert "reply" in response.json()


def test_consultant_chat_multi_turn(client):
    """multi-turn conversation history is accepted and returns a reply."""
    response = client.post("/consultant/chat", json={
        "messages": [
            {"role": "user", "content": "What is a MOQ?"},
            {"role": "assistant", "content": "MOQ stands for Minimum Order Quantity."},
            {"role": "user", "content": "What is a typical MOQ for t-shirts?"}
        ]
    })
    assert response.status_code == 200
    assert "reply" in response.json()


def test_consultant_chat_malformed_messages_skipped(client):
    """messages missing role or content are skipped and endpoint still returns a reply."""
    response = client.post("/consultant/chat", json={
        "messages": [
            {"role": "user"},
            {"content": "no role here"},
            {"role": "user", "content": "What is a sample fee?"}
        ]
    })
    assert response.status_code == 200
    assert "reply" in response.json()
