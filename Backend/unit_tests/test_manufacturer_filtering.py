from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from helpers import manufacturer_filtering as mf


def stub_filter_options():
    return {
        "locations": [
            mf.make_option("Los Angeles", "Los Angeles"),
            mf.make_option("New York", "New York"),
        ],
        "price_levels": [
            mf.make_option("Budget", 1),
            mf.make_option("Moderate", 2),
            mf.make_option("Better", 3),
            mf.make_option("Designer", 4),
        ],
        "product_categories": [
            mf.make_option("Sportswear", 11),
            mf.make_option("Activewear", 12),
            mf.make_option("Denim", 13),
        ],
        "services": [
            mf.make_option("Embroidery", 21),
            mf.make_option("Screen Printing", 22),
        ],
        "minimums": [
            mf.make_option("1-10 Proto & Samples", 31),
            mf.make_option("10-50 Prod", 32),
            mf.make_option("100-500 Prod", 33),
        ],
    }


def test_build_manufacturer_filter_reply_maps_sports_clothes(monkeypatch):
    monkeypatch.setattr(mf, "fetch_filter_options", lambda _: stub_filter_options())

    result = mf.build_manufacturer_filter_reply(
        "Show me manufacturers that work with sports clothes",
        None,
    )

    assert result is not None
    assert "Sportswear" in result.applied_labels
    assert "Activewear" in result.applied_labels
    assert "productCategory=11" in result.path
    assert "productCategory=12" in result.path


def test_build_manufacturer_filter_reply_keeps_supported_filters_and_notes_limitations(monkeypatch):
    monkeypatch.setattr(mf, "fetch_filter_options", lambda _: stub_filter_options())

    result = mf.build_manufacturer_filter_reply(
        "Find me low MOQ hoodie manufacturers in the US",
        None,
    )

    assert result is not None
    assert "10-50 Prod" in result.applied_labels
    assert "moq=32" in result.path
    assert any("hoodie-specific" in limitation for limitation in result.limitations)
    assert any("country-wide US" in limitation for limitation in result.limitations)


def test_build_manufacturer_filter_reply_maps_supported_category_and_skips_unsupported_one(monkeypatch):
    monkeypatch.setattr(mf, "fetch_filter_options", lambda _: stub_filter_options())

    result = mf.build_manufacturer_filter_reply(
        "I need women's athleticwear manufacturers",
        None,
    )

    assert result is not None
    assert "Activewear" in result.applied_labels
    assert "productCategory=12" in result.path
    assert any("women's-specific" in limitation for limitation in result.limitations)
