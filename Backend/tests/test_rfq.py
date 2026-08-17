"""
test_rfq.py

Last Edited: 3/26/2026
Developers: Leo Plute
Description: Comprehensive tests for all /rfq endpoints.
             Requires auth_headers fixture for valid JWT.
             All tests clean up after themselves via finally blocks.
             No emails are sent - rfq.py has no email integration.
"""


# Helpers

VALID_RFQ_PAYLOAD = {
    "contact_name": "Test User",
    "contact_email": "testuser@pinpoint.com",
    "contact_phone": "801-000-0000",
    "clothing_type": "T-Shirt",
    "quantity": 100,
    "material": "Cotton",
    "color": "Black",
    "size_range": "S-XL",
    "deadline": "2026-12-01",
    "notes": "This is a test RFQ submission",
}

def get_manufacturer_id_by_name(client, name: str) -> int:
    all_manufacturers = client.get("/manufacturers").json()
    match = next((m for m in all_manufacturers if m["name"] == name), None)
    assert match is not None, f"Could not find manufacturer '{name}'"
    return match["manufacturer_id"]


def cleanup_conversation(test_supabase_client, conversation_id: str):
    """delete messages, details, and conversation in correct FK order."""
    test_supabase_client.table("rfq_messages").delete().eq("rfq_conversation_id", conversation_id).execute()
    test_supabase_client.table("rfq_details").delete().eq("rfq_conversation_id", conversation_id).execute()
    test_supabase_client.table("rfq_conversations").delete().eq("id", conversation_id).execute()


# POST /rfq/submit

def test_submit_rfq_success(client, auth_headers, test_supabase_client):
    """submitting a valid RFQ returns a conversation ID and creates DB records."""
    mfr_id = get_manufacturer_id_by_name(client, "TEST Manufacturer NY Women")
    payload = {**VALID_RFQ_PAYLOAD, "manufacturer_id": mfr_id}

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "rfq_conversation_id" in data

    conversation_id = data["rfq_conversation_id"]

    try:
        # verify conversation was created in DB
        convo = test_supabase_client.table("rfq_conversations").select("*").eq("id", conversation_id).execute()
        assert len(convo.data) == 1
        assert convo.data[0]["manufacturer_id"] == mfr_id

        # verify details were created
        details = test_supabase_client.table("rfq_details").select("*").eq("rfq_conversation_id", conversation_id).execute()
        assert len(details.data) == 1
        assert details.data[0]["contact_name"] == "Test User"
        assert details.data[0]["clothing_type"] == "T-Shirt"
        assert details.data[0]["quantity"] == 100

        # verify initial message was created
        messages = test_supabase_client.table("rfq_messages").select("*").eq("rfq_conversation_id", conversation_id).execute()
        assert len(messages.data) == 1
        assert messages.data[0]["sender_type"] == "buyer"
        assert messages.data[0]["source"] == "web"
        assert "T-Shirt" in messages.data[0]["body"]
        assert "100" in messages.data[0]["body"]
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_submit_rfq_no_manufacturer(client, auth_headers, test_supabase_client):
    """submitting an RFQ without a manufacturer_id still succeeds."""
    payload = {**VALID_RFQ_PAYLOAD, "manufacturer_id": None}

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert response.status_code == 200
    conversation_id = response.json()["rfq_conversation_id"]

    try:
        convo = test_supabase_client.table("rfq_conversations").select("*").eq("id", conversation_id).execute()
        assert len(convo.data) == 1
        assert convo.data[0]["manufacturer_id"] is None
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_submit_rfq_with_notes_and_deadline_in_message(client, auth_headers, test_supabase_client):
    """notes and deadline appear in the initial message body when provided."""
    payload = {**VALID_RFQ_PAYLOAD, "notes": "Please use organic cotton", "deadline": "2026-06-01"}

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert response.status_code == 200
    conversation_id = response.json()["rfq_conversation_id"]

    try:
        messages = test_supabase_client.table("rfq_messages").select("body").eq("rfq_conversation_id", conversation_id).execute()
        body = messages.data[0]["body"]
        assert "Please use organic cotton" in body
        assert "2026-06-01" in body
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_submit_rfq_missing_contact_name(client, auth_headers):
    """missing contact_name returns 400 with error detail."""
    payload = {**VALID_RFQ_PAYLOAD}
    del payload["contact_name"]

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert response.status_code == 400
    assert "contact_name" in response.json()["detail"]


def test_submit_rfq_missing_contact_email(client, auth_headers):
    """missing contact_email returns 400."""
    payload = {**VALID_RFQ_PAYLOAD}
    del payload["contact_email"]

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert response.status_code == 400
    assert "contact_email" in response.json()["detail"]


def test_submit_rfq_missing_clothing_type(client, auth_headers):
    """missing clothing_type returns 400."""
    payload = {**VALID_RFQ_PAYLOAD}
    del payload["clothing_type"]

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert response.status_code == 400
    assert "clothing_type" in response.json()["detail"]


def test_submit_rfq_missing_quantity(client, auth_headers):
    """missing quantity returns 400."""
    payload = {**VALID_RFQ_PAYLOAD}
    del payload["quantity"]

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert response.status_code == 400
    assert "quantity" in response.json()["detail"]


def test_submit_rfq_missing_multiple_fields(client, auth_headers):
    """missing multiple required fields lists all of them in the error detail."""
    response = client.post("/rfq/submit", json={}, headers=auth_headers)
    assert response.status_code == 400
    detail = response.json()["detail"]
    assert "contact_name" in detail
    assert "contact_email" in detail
    assert "clothing_type" in detail
    assert "quantity" in detail


def test_submit_rfq_zero_quantity(client, auth_headers, test_supabase_client):
    """quantity of 0 returns 400."""
    payload = {**VALID_RFQ_PAYLOAD, "quantity": 0}

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)

    # clean up if it somehow got created
    if response.status_code == 200:
        cleanup_conversation(test_supabase_client, response.json()["rfq_conversation_id"])

    assert response.status_code == 400
    assert "greater than 0" in response.json()["detail"]


def test_submit_rfq_negative_quantity(client, auth_headers, test_supabase_client):
    """negative quantity returns 400."""
    payload = {**VALID_RFQ_PAYLOAD, "quantity": -50}

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)

    if response.status_code == 200:
        cleanup_conversation(test_supabase_client, response.json()["rfq_conversation_id"])

    assert response.status_code == 400


def test_submit_rfq_string_quantity(client, auth_headers, test_supabase_client):
    """non-numeric quantity string returns 400."""
    payload = {**VALID_RFQ_PAYLOAD, "quantity": "lots"}

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)

    if response.status_code == 200:
        cleanup_conversation(test_supabase_client, response.json()["rfq_conversation_id"])

    assert response.status_code == 400


def test_submit_rfq_default_status_is_draft(client, auth_headers, test_supabase_client):
    """rfq conversation status defaults to 'draft' when not specified."""
    payload = {**VALID_RFQ_PAYLOAD}

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert response.status_code == 200
    conversation_id = response.json()["rfq_conversation_id"]

    try:
        convo = test_supabase_client.table("rfq_conversations").select("status").eq("id", conversation_id).execute()
        assert convo.data[0]["status"] == "draft"
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_submit_rfq_optional_fields_stored(client, auth_headers, test_supabase_client):
    """optional fields like material, color, size_range are stored in rfq_details."""
    payload = {
        **VALID_RFQ_PAYLOAD,
        "material": "Polyester",
        "color": "Navy Blue",
        "size_range": "XS-XXL",
        "contact_phone": "555-123-4567",
    }

    response = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert response.status_code == 200
    conversation_id = response.json()["rfq_conversation_id"]

    try:
        details = test_supabase_client.table("rfq_details").select("*").eq("rfq_conversation_id", conversation_id).execute()
        d = details.data[0]
        assert d["material"] == "Polyester"
        assert d["color"] == "Navy Blue"
        assert d["size_range"] == "XS-XXL"
        assert d["contact_phone"] == "555-123-4567"
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


# GET /rfq/conversations

def test_list_conversations_returns_list(client, auth_headers):
    """conversations endpoint returns a dict with conversations key."""
    response = client.get("/rfq/conversations", headers=auth_headers)
    assert response.status_code == 200
    assert "conversations" in response.json()


def test_list_conversations_submitted_rfq_appears(client, auth_headers, test_supabase_client):
    """a submitted RFQ appears in the conversations list."""
    payload = {**VALID_RFQ_PAYLOAD}
    submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert submit.status_code == 200
    conversation_id = submit.json()["rfq_conversation_id"]

    try:
        response = client.get("/rfq/conversations", headers=auth_headers)
        assert response.status_code == 200
        ids = [c["id"] for c in response.json()["conversations"]]
        assert conversation_id in ids
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_list_conversations_has_expected_fields(client, auth_headers, test_supabase_client):
    """each conversation in the list has the expected fields."""
    payload = {**VALID_RFQ_PAYLOAD}
    submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert submit.status_code == 200
    conversation_id = submit.json()["rfq_conversation_id"]

    try:
        response = client.get("/rfq/conversations", headers=auth_headers)
        conversations = response.json()["conversations"]
        match = next((c for c in conversations if c["id"] == conversation_id), None)
        assert match is not None

        for field in ("id", "buyer_id", "manufacturer_id", "status", "created_at", "details", "details_summary"):
            assert field in match, f"Missing field: {field}"
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_list_conversations_details_summary_correct(client, auth_headers, test_supabase_client):
    """details_summary contains correct clothing_type and quantity."""
    payload = {**VALID_RFQ_PAYLOAD, "clothing_type": "Hoodie", "quantity": 250}
    submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert submit.status_code == 200
    conversation_id = submit.json()["rfq_conversation_id"]

    try:
        response = client.get("/rfq/conversations", headers=auth_headers)
        conversations = response.json()["conversations"]
        match = next((c for c in conversations if c["id"] == conversation_id), None)
        assert match is not None
        assert match["details_summary"]["clothing_type"] == "Hoodie"
        assert match["details_summary"]["quantity"] == 250
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_list_conversations_deleted_rfq_not_present(client, auth_headers, test_supabase_client):
    """a cleaned up RFQ no longer appears in the conversations list."""
    payload = {**VALID_RFQ_PAYLOAD}
    submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert submit.status_code == 200
    conversation_id = submit.json()["rfq_conversation_id"]

    cleanup_conversation(test_supabase_client, conversation_id)

    response = client.get("/rfq/conversations", headers=auth_headers)
    ids = [c["id"] for c in response.json()["conversations"]]
    assert conversation_id not in ids


def test_list_conversations_limit_param(client, auth_headers, test_supabase_client):
    """limit parameter is respected."""
    # submit 3 rfqs
    conversation_ids = []
    for i in range(3):
        payload = {**VALID_RFQ_PAYLOAD, "clothing_type": f"Item {i}", "quantity": 10 + i}
        submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
        assert submit.status_code == 200
        conversation_ids.append(submit.json()["rfq_conversation_id"])

    try:
        response = client.get("/rfq/conversations?limit=2", headers=auth_headers)
        assert response.status_code == 200
        assert len(response.json()["conversations"]) <= 2
    finally:
        for cid in conversation_ids:
            cleanup_conversation(test_supabase_client, cid)


# GET /rfq/conversations/{conversation_id}/messages

def test_get_messages_valid_conversation(client, auth_headers, test_supabase_client):
    """fetching messages for a valid conversation returns the initial message."""
    payload = {**VALID_RFQ_PAYLOAD}
    submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
    assert submit.status_code == 200
    conversation_id = submit.json()["rfq_conversation_id"]

    try:
        response = client.get(f"/rfq/conversations/{conversation_id}/messages", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "messages" in data
        assert len(data["messages"]) == 1
        assert data["messages"][0]["sender_type"] == "buyer"
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_get_messages_has_expected_fields(client, auth_headers, test_supabase_client):
    """each message has the expected fields."""
    payload = {**VALID_RFQ_PAYLOAD}
    submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
    conversation_id = submit.json()["rfq_conversation_id"]

    try:
        response = client.get(f"/rfq/conversations/{conversation_id}/messages", headers=auth_headers)
        messages = response.json()["messages"]
        for msg in messages:
            for field in ("id", "rfq_conversation_id", "sender_type", "source", "body", "created_at"):
                assert field in msg, f"Missing field: {field}"
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_get_messages_body_contains_rfq_info(client, auth_headers, test_supabase_client):
    """initial message body contains clothing type and quantity."""
    payload = {**VALID_RFQ_PAYLOAD, "clothing_type": "Jacket", "quantity": 75}
    submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
    conversation_id = submit.json()["rfq_conversation_id"]

    try:
        response = client.get(f"/rfq/conversations/{conversation_id}/messages", headers=auth_headers)
        body = response.json()["messages"][0]["body"]
        assert "Jacket" in body
        assert "75" in body
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_get_messages_invalid_conversation_id_format(client, auth_headers):
    """a non-UUID conversation ID returns 400."""
    response = client.get("/rfq/conversations/not-a-uuid/messages", headers=auth_headers)
    assert response.status_code == 400


def test_get_messages_nonexistent_conversation(client, auth_headers):
    """a valid UUID that doesn't exist returns 404."""
    fake_id = "00000000-0000-0000-0000-000000000000"
    response = client.get(f"/rfq/conversations/{fake_id}/messages", headers=auth_headers)
    assert response.status_code == 404


def test_get_messages_order_param_asc(client, auth_headers, test_supabase_client):
    """Order=asc param is accepted and returns 200."""
    payload = {**VALID_RFQ_PAYLOAD}
    submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
    conversation_id = submit.json()["rfq_conversation_id"]

    try:
        response = client.get(f"/rfq/conversations/{conversation_id}/messages?order=asc", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["order"] == "asc"
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_get_messages_order_param_desc(client, auth_headers, test_supabase_client):
    """Order=desc param is accepted and returns 200."""
    payload = {**VALID_RFQ_PAYLOAD}
    submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
    conversation_id = submit.json()["rfq_conversation_id"]

    try:
        response = client.get(f"/rfq/conversations/{conversation_id}/messages?order=desc", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["order"] == "desc"
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)


def test_get_messages_next_cursor_none_when_under_limit(client, auth_headers, test_supabase_client):
    """next_cursor is None when messages returned are fewer than the limit."""
    payload = {**VALID_RFQ_PAYLOAD}
    submit = client.post("/rfq/submit", json=payload, headers=auth_headers)
    conversation_id = submit.json()["rfq_conversation_id"]

    try:
        # only 1 message exists, limit defaults to 50
        response = client.get(f"/rfq/conversations/{conversation_id}/messages", headers=auth_headers)
        assert response.json()["next_cursor"] is None
    finally:
        cleanup_conversation(test_supabase_client, conversation_id)