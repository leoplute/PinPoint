from pathlib import Path
import asyncio
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from routers import consultant


class RaisingCompletions:
    def create(self, **_kwargs):
        raise Exception("rate limit")


class RaisingChat:
    completions = RaisingCompletions()


class RaisingGroqClient:
    chat = RaisingChat()


def test_build_fallback_consultant_reply_for_tech_pack():
    reply = consultant.build_fallback_consultant_reply("What is a tech pack?")

    assert "tech pack" in reply.lower()
    assert "/techpack" in reply


def test_consultant_chat_empty_messages_returns_local_reply():
    response = asyncio.run(consultant.consultant_chat({"messages": []}))

    assert "reply" in response
    assert "manufacturer search" in response["reply"].lower()


def test_consultant_chat_returns_local_reply_when_groq_fails(monkeypatch):
    monkeypatch.setattr(consultant, "groq_client", RaisingGroqClient())

    response = asyncio.run(
        consultant.consultant_chat(
            {"messages": [{"role": "user", "content": "What is a sample fee?"}]}
        )
    )

    assert "reply" in response
    assert "sample fee" in response["reply"].lower()
