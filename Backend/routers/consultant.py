"""
consultant.py

Last Edited: 2/4/2026
Developers: Jacob Nguyen
Description: AI consultant chat endpoint. Relays user messages to Groq API
             for manufacturing advice and guidance
"""

import re

from fastapi import APIRouter, HTTPException
from config.database import groq_client, consultant_prompt, groq_model, supabase
from helpers.manufacturer_filtering import build_manufacturer_filter_reply

router = APIRouter()

TUTORIAL_OFFER = (
    "I can walk you through the platform page by page. "
    "Would you like a guided tutorial?"
)

TUTORIAL_STEPS = (
    {
        "label": "PinPoint",
        "route": "/",
        "description": (
            "This is the base manufacturer page where you can browse companies and "
            "use the filter options here to narrow results."
        ),
        "tip": "Use the filters on this page before reaching out so you can focus on better matches.",
    },
    {
        "label": "Profile",
        "route": "/profile",
        "description": (
            "This page holds your brand and account details so your requests have "
            "better context."
        ),
        "tip": "Complete this before sending quotes so manufacturers get clearer information.",
    },
    {
        "label": "Prototype",
        "route": "/prototype",
        "description": (
            "Use this page to build or refine a visual concept before sharing it "
            "with a manufacturer."
        ),
        "tip": "It helps when your idea still needs shape before outreach.",
    },
    {
        "label": "Tech Pack",
        "route": "/techpack",
        "description": (
            "Use this page to organize specs, sketches, and product details into "
            "a downloadable tech pack."
        ),
        "tip": "The more complete this is, the easier production conversations become.",
    },
    {
        "label": "Request a Quote",
        "route": "/request-quote",
        "description": (
            "This page is where you send project details to a manufacturer once "
            "you are ready to reach out."
        ),
        "tip": "Include quantity, materials, and timeline for better replies.",
    },
    {
        "label": "Messages",
        "route": "/messages",
        "description": (
            "This page keeps manufacturer conversations and RFQ follow-ups in one place."
        ),
        "tip": "Come back here after outreach to track replies and next steps.",
    },
)

TUTORIAL_CONTINUE_PATTERNS = (
    r"^(yes|yeah|yep|sure|ok|okay|please|next|continue)\b",
    r"\bgo ahead\b",
    r"\bgo on\b",
    r"\bkeep going\b",
    r"\bnext page\b",
    r"\bshow me the next\b",
    r"\bshow the next page\b",
    r"\bcontinue the tutorial\b",
)

TUTORIAL_COMPLETE_REPLY = (
    "That covers the main pages. If you want, I can explain any one of them in more detail."
)

TUTORIAL_INTENT_PATTERNS = (
    r"\bexplain (the )?(site|platform)\b",
    r"\bshow me around\b",
    r"\bwalk me through (the )?(site|platform)\b",
    r"\bhow does (this )?(site|platform) work\b",
    r"\bgive me a tour\b",
    r"\b(site|platform) tutorial\b",
)

TUTORIAL_CONFIRMATION_PATTERNS = (
    r"^(yes|yeah|yep|sure|ok|okay|please)\b",
    r"\blet'?s do it\b",
    r"\bgo ahead\b",
    r"\bshow me\b",
    r"\bguided tutorial\b",
    r"\bsite tutorial\b",
    r"\btour\b",
)

EMPTY_CHAT_REPLY = (
    "I can help with manufacturer search, tech packs, prototypes, quotes, and messages. "
    "What would you like to work on?"
)

FALLBACK_REPLY_PATTERNS = (
    (
        r"\btech pack\b",
        "A tech pack is the production blueprint for a garment, covering specs, measurements, materials, trims, and construction details. You can build one on the [Tech Pack](/techpack) page.",
    ),
    (
        r"\bmoq\b|\bminimum order quantity\b",
        "MOQ means Minimum Order Quantity, or the smallest production run a manufacturer will accept. It usually depends on the factory, materials, and product complexity.",
    ),
    (
        r"\bsample fee\b",
        "A sample fee is the upfront cost to make an initial sample before production. It usually covers setup, labor, and materials.",
    ),
    (
        r"\bmanufacturer\b|\bmanufacturers\b",
        "Start by narrowing manufacturers by product type, MOQ, location, and services, then send a clear RFQ when your product details are ready.",
    ),
    (
        r"\bquote\b|\brfq\b",
        "An RFQ is where you send manufacturers your product details, quantity, materials, and timeline so they can price the project accurately.",
    ),
)


def normalize_text(value: str) -> str:
    """Collapse whitespace and lowercase text for intent matching."""
    return " ".join(value.lower().strip().split())


def normalize_messages(messages: list[dict]) -> list[dict]:
    """Keep only well-formed chat messages in user/assistant format."""
    normalized: list[dict] = []
    for message in messages:
        role = message.get("role")
        content = message.get("content") or message.get("text")
        if not role or not content:
            continue
        normalized.append(
            {
                "role": role if role in {"user", "assistant"} else "user",
                "content": content,
            }
        )
    return normalized


def is_tutorial_intent(content: str) -> bool:
    """Detect when the user is asking for a site walkthrough or tour."""
    normalized = normalize_text(content)
    return any(re.search(pattern, normalized) for pattern in TUTORIAL_INTENT_PATTERNS)


def is_tutorial_confirmation(messages: list[dict]) -> bool:
    """Detect an affirmative reply right after the assistant offers a tutorial."""
    if len(messages) < 2:
        return False

    previous_message = messages[-2]
    latest_message = messages[-1]

    if previous_message["role"] != "assistant" or latest_message["role"] != "user":
        return False

    if normalize_text(previous_message["content"]) != normalize_text(TUTORIAL_OFFER):
        return False

    latest_content = normalize_text(latest_message["content"])
    return any(re.search(pattern, latest_content) for pattern in TUTORIAL_CONFIRMATION_PATTERNS)


def is_tutorial_continue(content: str) -> bool:
    """Detect when the user wants the next tutorial step."""
    normalized = normalize_text(content)
    return any(re.search(pattern, normalized) for pattern in TUTORIAL_CONTINUE_PATTERNS)


def build_tutorial_step_reply(index: int) -> str:
    """Render one tutorial page at a time for the chat widget."""
    step = TUTORIAL_STEPS[index]
    lines = [
        "Let's start with the base page." if index == 0 else f"Next is {step['label']}.",
        (
            f"- [{step['label']}]({step['route']}): {step['description']} "
            f"Helpful note: {step['tip']}"
        ),
    ]
    if index < len(TUTORIAL_STEPS) - 1:
        lines.append("Say next when you want the next page.")
    else:
        lines.append(TUTORIAL_COMPLETE_REPLY)
    return "\n".join(lines)


TUTORIAL_STEP_REPLIES = tuple(
    build_tutorial_step_reply(index) for index in range(len(TUTORIAL_STEPS))
)


def get_last_assistant_message(messages: list[dict]) -> str:
    """Return the latest assistant reply from normalized chat history."""
    for message in reversed(messages):
        if message["role"] == "assistant":
            return message["content"]
    return ""


def get_tutorial_next_reply(messages: list[dict]) -> str | None:
    """Advance the guided tutorial one page at a time based on chat history."""
    if not messages:
        return None

    latest_message = messages[-1]
    if latest_message["role"] != "user":
        return None

    latest_content = latest_message["content"]
    if not is_tutorial_continue(latest_content):
        return None

    last_assistant_message = get_last_assistant_message(messages[:-1])
    if not last_assistant_message:
        return None

    if normalize_text(last_assistant_message) == normalize_text(TUTORIAL_OFFER):
        return TUTORIAL_STEP_REPLIES[0]

    for index, reply in enumerate(TUTORIAL_STEP_REPLIES):
        if normalize_text(last_assistant_message) != normalize_text(reply):
            continue
        if index < len(TUTORIAL_STEP_REPLIES) - 1:
            return TUTORIAL_STEP_REPLIES[index + 1]
        return TUTORIAL_COMPLETE_REPLY

    return None


def build_fallback_consultant_reply(content: str) -> str:
    """Return a small local reply when Groq is unavailable or rate-limited."""
    normalized = normalize_text(content)
    if not normalized:
        return EMPTY_CHAT_REPLY

    for pattern, reply in FALLBACK_REPLY_PATTERNS:
        if re.search(pattern, normalized):
            return reply

    return (
        "I can help with tech packs, prototypes, manufacturer search, quotes, and messages. "
        "Tell me what step you are working on."
    )

'''
Relay chat messages to Groq AI for manufacturing consultation
Accepts conversation history and returns AI-generated advice for clothing manufacturing

@param payload: Dictionary containing 'messages' (list of chat history) and optional 'system_prompt'
@return: Dictionary with 'reply' containing AI-generated response
'''
@router.post("/chat")
async def consultant_chat(payload: dict):
    """
    Lightweight chat relay to Groq; accepts message history and optional system prompt.
    """

    # pul the messages and system prompt from the payload
    messages = payload.get("messages") or []
    system_prompt = payload.get("system_prompt") or consultant_prompt

    if not isinstance(messages, list):
        raise HTTPException(status_code=400, detail="messages must be a list")

    normalized_messages = normalize_messages(messages)
    latest_user_message = next(
        (message["content"] for message in reversed(normalized_messages) if message["role"] == "user"),
        "",
    )

    if latest_user_message and is_tutorial_intent(latest_user_message):
        return {"reply": TUTORIAL_OFFER}

    manufacturer_filter_reply = None
    if latest_user_message:
        try:
            manufacturer_filter_reply = build_manufacturer_filter_reply(latest_user_message, supabase)
        except Exception:
            manufacturer_filter_reply = None
    if manufacturer_filter_reply:
        return {"reply": manufacturer_filter_reply.reply}

    if is_tutorial_confirmation(normalized_messages):
        return {"reply": TUTORIAL_STEP_REPLIES[0]}

    tutorial_next_reply = get_tutorial_next_reply(normalized_messages)
    if tutorial_next_reply:
        return {"reply": tutorial_next_reply}

    if not normalized_messages:
        return {"reply": EMPTY_CHAT_REPLY}

    # makes sure groq client is configured
    if groq_client is None:
        return {"reply": build_fallback_consultant_reply(latest_user_message)}

    # normalize message format into to Groq format
    groq_messages = [{"role": "system", "content": system_prompt}, *normalized_messages]

    # call groq chat completion endpoint
    try:
        completion = groq_client.chat.completions.create(
            model=groq_model,
            messages=groq_messages,
            max_tokens=256,
            temperature=0.4,
        )
        # extract the reply from the completion 
        reply = completion.choices[0].message.content
        # return the completion reply
        return {"reply": reply if reply and reply.strip() else build_fallback_consultant_reply(latest_user_message)}
    except Exception:
        return {"reply": build_fallback_consultant_reply(latest_user_message)}
