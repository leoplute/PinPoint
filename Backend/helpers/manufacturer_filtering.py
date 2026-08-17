"""
manufacturer_filtering.py

Helpers for turning natural-language manufacturer requests into existing
PinPoint manufacturer filters and filtered-result links.
"""

from __future__ import annotations

from dataclasses import dataclass
import re
from urllib.parse import urlencode

from supabase import Client

SEARCH_INTENT_PATTERNS = (
    r"\b(find|show|search|browse|get|need|want|looking for)\b.*\bmanufacturers?\b",
    r"\bmanufacturers?\b.*\b(for|with|that|who|in|near)\b",
    r"\bi need\b.*\bmanufacturers?\b",
)

PRODUCT_CATEGORY_ALIASES = (
    (("sports clothes", "sports clothing", "sports apparel"), ("Sportswear", "Activewear")),
    (("sportswear",), ("Sportswear",)),
    (("activewear", "active wear", "athleticwear", "athletic wear", "gym wear", "workout clothes"), ("Activewear",)),
    (("swimwear", "swimsuits", "swim suits", "bikinis"), ("Swimwear",)),
    (("outerwear", "jackets", "coats"), ("Outerwear",)),
    (("formalwear", "formal wear", "formal", "suits"), ("Formal",)),
    (("eveningwear", "evening wear", "gowns", "cocktail"), ("Evening",)),
    (("denim", "jeans", "jean"), ("Denim",)),
)

SERVICE_ALIASES = (
    (("cutting", "cut and sew", "cut-and-sew"), ("Cutting", "Sewing")),
    (("sewing", "sewn"), ("Sewing",)),
    (("embroidery", "embroidered"), ("Embroidery",)),
    (("screen printing", "screenprinting", "screen print", "screenprint"), ("Screen Printing",)),
    (("dyeing", "garment dye", "dyed"), ("Dyeing",)),
    (("knitting", "knit", "knitwear"), ("Knitting",)),
    (("sample making", "samples", "sampling"), ("Sample Making",)),
    (("pattern making", "patterns"), ("Pattern Making",)),
)

PRICE_LEVEL_ALIASES = (
    (("budget", "affordable", "cheap", "low cost", "low-cost"), ("Budget",)),
    (("moderate", "mid range", "midrange"), ("Moderate",)),
    (("premium",), ("Better",)),
    (("designer", "luxury", "high end", "high-end"), ("Designer",)),
)

MOQ_ALIASES = (
    (("sample", "samples", "prototype", "very low moq"), ("1-10 Proto & Samples",)),
    (("low moq", "small batch", "small-batch", "startup"), ("10-50 Prod",)),
    (("medium moq",), ("100-500 Prod",)),
    (("high moq", "large batch", "bulk"), ("500-1000 Prod",)),
    (("mass production", "very high moq"), ("1000+ Prod",)),
)

LOCATION_ALIASES = {
    "nyc": "New York",
    "new york city": "New York",
    "la": "Los Angeles",
    "l a": "Los Angeles",
}

IGNORED_LOCATION_KEYS = {"the", "a", "an"}

LIMITATION_PATTERNS = (
    (r"\bhoodies?\b", "There isn't a hoodie-specific filter yet."),
    (r"\bwomen(?:\s)?s\b|\bwomens\b", "There isn't a women's-specific filter yet."),
    (r"\bmen(?:\s)?s\b|\bmens\b", "There isn't a men's-specific filter yet."),
    (r"\b(us|usa|u s|united states)\b", "The current location filter uses specific cities, not country-wide US."),
)

RATING_VALUES = ("3", "3.5", "4", "4.5", "5")


@dataclass(frozen=True)
class Option:
    """A current filter option available in the app."""

    label: str
    value: str
    key: str


@dataclass(frozen=True)
class ManufacturerFilterResult:
    """Resolved manufacturer filters plus the reply shown in the widget."""

    reply: str
    path: str
    applied_labels: tuple[str, ...]
    limitations: tuple[str, ...]


def normalize_phrase(value: str) -> str:
    """Lowercase text and collapse non-alphanumeric runs to spaces."""
    cleaned = re.sub(r"[^a-z0-9]+", " ", value.lower())
    return " ".join(cleaned.split())


def normalize_key(value: str) -> str:
    """Lowercase text and collapse it to a key for fuzzy matching."""
    return re.sub(r"[^a-z0-9]+", "", value.lower())


def phrase_in_text(text: str, phrase: str) -> bool:
    """Check whether a normalized phrase appears as whole words in normalized text."""
    pattern = rf"(?:^|\s){re.escape(normalize_phrase(phrase))}(?:$|\s)"
    return re.search(pattern, text) is not None


def is_manufacturer_search_intent(content: str) -> bool:
    """Detect manufacturer-search requests from natural language."""
    normalized = normalize_phrase(content)
    return any(re.search(pattern, normalized) for pattern in SEARCH_INTENT_PATTERNS)


def make_option(label: str, value: str | int) -> Option:
    """Create a normalized option wrapper."""
    return Option(label=label, value=str(value), key=normalize_key(label))


def fetch_filter_options(supabase: Client) -> dict[str, list[Option]]:
    """Load the current filter options used by the manufacturer search UI."""
    locations_response = supabase.table("manufacturers").select("location").execute()
    prices_response = supabase.table("prices").select("price_id, price_level").execute()
    categories_response = supabase.table("product_categories").select(
        "product_category_id, category_name"
    ).execute()
    services_response = supabase.table("services").select("service_id, service_name").execute()
    minimums_response = supabase.table("minimums").select("minimum_id, minimum_range").execute()

    locations = sorted(
        {
            item.get("location")
            for item in (locations_response.data or [])
            if item.get("location")
        }
    )

    return {
        "locations": [make_option(location, location) for location in locations],
        "price_levels": [
            make_option(item["price_level"], item["price_id"])
            for item in (prices_response.data or [])
            if item.get("price_id") is not None and item.get("price_level")
        ],
        "product_categories": [
            make_option(item["category_name"], item["product_category_id"])
            for item in (categories_response.data or [])
            if item.get("product_category_id") is not None and item.get("category_name")
        ],
        "services": [
            make_option(item["service_name"], item["service_id"])
            for item in (services_response.data or [])
            if item.get("service_id") is not None and item.get("service_name")
        ],
        "minimums": [
            make_option(item["minimum_range"], item["minimum_id"])
            for item in (minimums_response.data or [])
            if item.get("minimum_id") is not None and item.get("minimum_range")
        ],
    }


def find_matching_location(text: str, options: list[Option]) -> Option | None:
    """Resolve a location from direct matches or known city aliases."""
    options_by_key = {option.key: option for option in options}

    for alias, label in LOCATION_ALIASES.items():
        if phrase_in_text(text, alias):
            option = options_by_key.get(normalize_key(label))
            if option:
                return option

    for option in sorted(options, key=lambda item: len(item.label), reverse=True):
        if option.key in IGNORED_LOCATION_KEYS:
            continue
        if len(option.key) < 4 and " " not in option.label:
            continue
        if phrase_in_text(text, option.label):
            return option

    return None


def resolve_aliases(
    text: str,
    options: list[Option],
    mappings: tuple[tuple[tuple[str, ...], tuple[str, ...]], ...],
) -> list[Option]:
    """Resolve one or more current options from alias phrases."""
    options_by_key = {option.key: option for option in options}
    matches: list[Option] = []

    for aliases, targets in mappings:
        if not any(phrase_in_text(text, alias) for alias in aliases):
            continue
        for target in targets:
            option = options_by_key.get(normalize_key(target))
            if option and option not in matches:
                matches.append(option)

    return matches


def resolve_rating(text: str) -> str | None:
    """Extract a supported minimum rating from natural language."""
    match = re.search(r"\b(3(?:\.5)?|4(?:\.5)?|5)\s*\+?\s*(star|stars|rating)\b", text)
    if not match:
        match = re.search(r"\brated?\s*(3(?:\.5)?|4(?:\.5)?|5)\b", text)
    if not match:
        return None
    rating = match.group(1)
    return rating if rating in RATING_VALUES else None


def detect_limitations(text: str) -> list[str]:
    """Collect short explanations for unsupported current filters."""
    limitations: list[str] = []
    for pattern, message in LIMITATION_PATTERNS:
        if re.search(pattern, text) and message not in limitations:
            limitations.append(message)
    return limitations


def build_query_path(query: dict[str, str | list[str]]) -> str:
    """Turn resolved filters into a query-string route for the base page."""
    params: list[tuple[str, str]] = []
    for key, value in query.items():
        if isinstance(value, list):
            params.extend((key, item) for item in value)
        else:
            params.append((key, value))
    if not params:
        return "/"
    return f"/?{urlencode(params, doseq=True)}"


def format_reply(applied_labels: list[str], limitations: list[str], path: str) -> str:
    """Build the short assistant response shown in the widget."""
    if applied_labels:
        intro = f"I applied {', '.join(applied_labels)}."
    elif limitations:
        intro = "I couldn't apply a direct filter for that."
    else:
        intro = "You can start browsing manufacturers here."

    if limitations:
        intro = f"{intro} {' '.join(limitations[:2])}"

    return f"{intro}\n[Applied Filters]({path})"


def build_manufacturer_filter_reply(content: str, supabase: Client) -> ManufacturerFilterResult | None:
    """Resolve supported filters from a manufacturer search request."""
    if not is_manufacturer_search_intent(content):
        return None

    normalized = normalize_phrase(content)
    options = fetch_filter_options(supabase)

    location = find_matching_location(normalized, options["locations"])
    categories = resolve_aliases(normalized, options["product_categories"], PRODUCT_CATEGORY_ALIASES)
    services = resolve_aliases(normalized, options["services"], SERVICE_ALIASES)
    price_levels = resolve_aliases(normalized, options["price_levels"], PRICE_LEVEL_ALIASES)
    minimums = resolve_aliases(normalized, options["minimums"], MOQ_ALIASES)
    rating = resolve_rating(normalized)
    limitations = detect_limitations(normalized)

    query: dict[str, str | list[str]] = {}
    applied_labels: list[str] = []

    if location:
        query["location"] = location.value
        applied_labels.append(location.label)
    if categories:
        query["productCategory"] = [option.value for option in categories]
        applied_labels.extend(option.label for option in categories)
    if services:
        query["services"] = [option.value for option in services]
        applied_labels.extend(option.label for option in services)
    if price_levels:
        query["priceLevel"] = [option.value for option in price_levels]
        applied_labels.extend(option.label for option in price_levels)
    if minimums:
        query["moq"] = minimums[0].value
        applied_labels.append(minimums[0].label)
    if rating:
        query["rating"] = rating
        applied_labels.append(f"{rating}+ stars")

    path = build_query_path(query)
    reply = format_reply(applied_labels, limitations, path)

    return ManufacturerFilterResult(
        reply=reply,
        path=path,
        applied_labels=tuple(applied_labels),
        limitations=tuple(limitations),
    )
