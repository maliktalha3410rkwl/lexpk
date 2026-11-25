import pytest
from httpx import AsyncClient
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole


@pytest.mark.asyncio
async def test_admin_permissions_and_metrics(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    # Regular user cannot access admin endpoints
    user_res = await client.post(
        "/api/v1/auth/signup",
        json={"email": "regular@example.pk", "full_name": "Regular", "password": "Password123!"},
    )
    user_token = user_res.json()["access_token"]
    forbidden = await client.get(
        "/api/v1/admin/metrics",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert forbidden.status_code == 403

    # Promote to admin in DB for test
    await db_session.execute(
        update(User).where(User.email == "regular@example.pk").values(role=UserRole.ADMIN)
    )
    await db_session.commit()

    metrics = await client.get(
        "/api/v1/admin/metrics",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert metrics.status_code == 200
    assert metrics.json()["total_users"] == 1

    # Admin creates an advocate, then public user can list and request handoff
    adv_res = await client.post(
        "/api/v1/admin/advocates",
        headers={"Authorization": f"Bearer {user_token}"},
        json={
            "full_name": "Adv. Tariq Javed",
            "bar_council_id": "PBC-LHR-9901",
            "city": "Lahore",
            "province": "Punjab",
            "specialties": ["Tenancy"],
            "languages": ["en", "ur"],
            "experience_years": 8,
            "bio_en": "Experienced Lahore High Court advocate.",
            "bio_ur": "لاہور ہائی کورٹ کے تجربہ کار وکیل۔",
            "consultation_fee_pkr": 4000,
            "contact_email": "tariq@chambers.pk",
        },
    )
    assert adv_res.status_code == 201
    adv_id = adv_res.json()["id"]

    handoff = await client.post(
        "/api/v1/advocates/handoff",
        headers={"Authorization": f"Bearer {user_token}"},
        json={"advocate_id": adv_id, "summary": "Need review of commercial lease in Lahore."},
    )
    assert handoff.status_code == 200
    assert handoff.json()["status"] == "queued"
