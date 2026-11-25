import pytest
from httpx import AsyncClient

from app.services.formatting_pk import format_date_pk, format_pkr
from app.services.template_engine import (
    load_template_definitions,
    render_template_document,
    validate_form_data,
)


def test_pk_formatting_en_and_ur() -> None:
    assert "PKR 85,000" in format_pkr(85000, "en")
    assert "Eighty-Five Thousand" in format_pkr(85000, "en")
    assert "مبلغ 85,000 روپے" in format_pkr(85000, "ur")
    assert "پچاسی ہزار روپے فقط" in format_pkr(85000, "ur")
    assert format_date_pk("2026-11-25", "en") == "25 November 2026"
    assert format_date_pk("2026-11-25", "ur") == "25 نومبر 2026"


def test_all_14_templates_render_bilingual_with_same_structure() -> None:
    defs = load_template_definitions()
    assert len(defs) >= 14

    for tpl in defs:
        sample_data: dict[str, object] = {}
        for f in tpl["fields"]:
            ftype = f["type"]
            if ftype == "date":
                sample_data[f["key"]] = "2026-11-25"
            elif ftype == "currency_pkr":
                sample_data[f["key"]] = 50000
            elif ftype == "number":
                sample_data[f["key"]] = 12
            elif ftype == "cnic":
                sample_data[f["key"]] = "35202-1234567-1"
            else:
                sample_data[f["key"]] = "Sample Value"

        en_doc = render_template_document(tpl, sample_data, "en")
        ur_doc = render_template_document(tpl, sample_data, "ur")
        assert tpl["title_en"] in en_doc
        assert tpl["title_ur"] in ur_doc
        assert "DISCLAIMER:" in en_doc
        assert "دستبرداری:" in ur_doc


def test_conditional_clause_and_validation() -> None:
    defs = {d["slug"]: d for d in load_template_definitions()}
    rental = defs["residential-rental-agreement"]

    errors = validate_form_data(rental, {"landlord_cnic": "bad-cnic"}, "en")
    assert "landlord_cnic" in errors
    assert "landlord_name" in errors

    base = {
        "city": "Lahore",
        "agreement_date": "2026-11-25",
        "landlord_name": "Tariq Mahmood",
        "landlord_cnic": "35202-1234567-1",
        "tenant_name": "Sanaullah Khan",
        "tenant_cnic": "35202-7654321-3",
        "property_address": "House 12, Gulberg III, Lahore",
        "monthly_rent_pkr": 85000,
        "security_deposit_pkr": 0,
        "duration_months": 11,
        "notice_days": 30,
    }
    no_deposit = render_template_document(rental, base, "en")
    assert "Security Deposit" not in no_deposit

    with_deposit = render_template_document(rental, {**base, "security_deposit_pkr": 170000}, "en")
    assert "Security Deposit" in with_deposit
    assert "One Lakh Seventy Thousand" in with_deposit


@pytest.mark.asyncio
async def test_templates_api(client: AsyncClient) -> None:
    res = await client.get("/api/v1/templates")
    assert res.status_code == 200
    items = res.json()
    assert len(items) >= 14

    preview_res = await client.post(
        "/api/v1/templates/residential-rental-agreement/preview",
        json={"language": "ur", "form_data": {"monthly_rent_pkr": 50000}},
    )
    assert preview_res.status_code == 200
    body = preview_res.json()
    assert "رہائشی کرایہ نامہ" in body["rendered_content"]
    assert "stamp_duty_reminder" in body
