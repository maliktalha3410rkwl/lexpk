import pytest
from httpx import AsyncClient


async def _signup(client: AsyncClient, email: str) -> str:
    res = await client.post(
        "/api/v1/auth/signup",
        json={"email": email, "full_name": "Test User", "password": "Password123!"},
    )
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_document_crud_versions_permissions_and_docx_export(client: AsyncClient) -> None:
    token_a = await _signup(client, "usera@example.pk")
    token_b = await _signup(client, "userb@example.pk")

    # Create
    create_res = await client.post(
        "/api/v1/documents",
        headers={"Authorization": f"Bearer {token_a}"},
        json={
            "template_slug": "non-disclosure-agreement",
            "title": "Indus AI NDA",
            "language": "en",
            "form_data": {
                "city": "Karachi",
                "effective_date": "2026-11-25",
                "disclosing_party": "Indus AI Pvt Ltd",
                "receiving_party": "Crescent Labs",
                "purpose": "Product Integration",
                "survival_years": 3,
            },
        },
    )
    assert create_res.status_code == 201
    doc_id = create_res.json()["id"]

    # Permission check: User B cannot access User A's document
    forbidden_res = await client.get(
        f"/api/v1/documents/{doc_id}",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert forbidden_res.status_code == 403

    # Update & create version
    patch_res = await client.patch(
        f"/api/v1/documents/{doc_id}",
        headers={"Authorization": f"Bearer {token_a}"},
        json={
            "status": "final",
            "create_version": True,
            "change_note": "Finalized after review",
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["current_version"] == 2

    versions_res = await client.get(
        f"/api/v1/documents/{doc_id}/versions",
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert versions_res.status_code == 200
    assert len(versions_res.json()) == 2

    # DOCX Export
    docx_res = await client.get(
        f"/api/v1/documents/{doc_id}/export/docx",
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert docx_res.status_code == 200
    assert docx_res.content[:2] == b"PK"  # Valid ZIP/DOCX magic header

    # PDF Export (now supported with fallback on Windows native)
    pdf_res = await client.get(
        f"/api/v1/documents/{doc_id}/export/pdf",
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert pdf_res.status_code == 200
    assert pdf_res.content[:4] == b"%PDF"
