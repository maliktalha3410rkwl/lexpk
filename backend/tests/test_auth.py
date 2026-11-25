import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health(client: AsyncClient) -> None:
    res = await client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_signup_signin_refresh_and_reuse_detection(client: AsyncClient) -> None:
    # 1. Signup
    signup_res = await client.post(
        "/api/v1/auth/signup",
        json={
            "email": "ayesha.khan@example.pk",
            "full_name": "Ayesha Khan",
            "password": "StrongPassword123!",
            "preferred_language": "ur",
            "role": "admin",  # Should be downgraded to individual
        },
    )
    assert signup_res.status_code == 201
    data = signup_res.json()
    assert data["user"]["role"] == "individual"
    assert data["user"]["preferred_language"] == "ur"
    access_token = data["access_token"]
    refresh_token = data["refresh_token"]

    # 2. Me endpoint
    me_res = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {access_token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "ayesha.khan@example.pk"

    # 3. Refresh token rotation
    refresh_res = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert refresh_res.status_code == 200
    new_refresh = refresh_res.json()["refresh_token"]
    assert new_refresh != refresh_token

    # 4. Reusing old refresh token must fail and revoke session
    reuse_res = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert reuse_res.status_code == 401

    # 5. New refresh token is now also revoked because reuse was detected
    revoked_res = await client.post("/api/v1/auth/refresh", json={"refresh_token": new_refresh})
    assert revoked_res.status_code == 401

    # 6. Signin with valid credentials
    signin_res = await client.post(
        "/api/v1/auth/signin",
        json={"email": "ayesha.khan@example.pk", "password": "StrongPassword123!"},
    )
    assert signin_res.status_code == 200


@pytest.mark.asyncio
async def test_password_reset_flow(client: AsyncClient) -> None:
    await client.post(
        "/api/v1/auth/signup",
        json={
            "email": "bilal@example.pk",
            "full_name": "Bilal Ahmed",
            "password": "OldPassword123!",
        },
    )
    req_res = await client.post("/api/v1/auth/password-reset/request", json={"email": "bilal@example.pk"})
    assert req_res.status_code == 200
    token = req_res.json()["reset_token_preview"]
    assert token is not None

    confirm_res = await client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"token": token, "new_password": "NewPassword456!"},
    )
    assert confirm_res.status_code == 200

    signin_res = await client.post(
        "/api/v1/auth/signin",
        json={"email": "bilal@example.pk", "password": "NewPassword456!"},
    )
    assert signin_res.status_code == 200
