import pytest

from app.auth.service import sync_admin_password
from app.core.config import get_config


async def login(client, password: str):
    return await client.post("/api/auth/login", json={"password": password})


@pytest.mark.asyncio
async def test_login_rejects_wrong_password(make_client):
    client = make_client()
    assert (await login(client, "nope")).status_code == 401
    assert (await client.get("/api/auth/me")).status_code == 401


@pytest.mark.asyncio
async def test_admin_manages_passwords_and_revoke_logs_out(make_client):
    admin, guest = make_client(), make_client()
    assert (await login(admin, "admin-secret")).json()["is_admin"] is True

    created = await admin.post("/api/passwords", json={"label": "Guest", "password": "guest-pass"})
    assert created.status_code == 201
    assert (await admin.post("/api/passwords", json={"label": "Dup", "password": "guest-pass"})).status_code == 409

    assert (await login(guest, "guest-pass")).json()["is_admin"] is False
    assert (await guest.get("/api/passwords")).status_code == 403
    assert (await guest.post("/api/passwords", json={"label": "x", "password": "123456"})).status_code == 403

    assert (await admin.delete(f"/api/passwords/{created.json()['id']}")).status_code == 204
    assert (await guest.get("/api/auth/me")).status_code == 401

    admin_id = (await admin.get("/api/auth/me")).json()["id"]
    assert (await admin.delete(f"/api/passwords/{admin_id}")).status_code == 400


@pytest.mark.asyncio
async def test_changing_env_password_revokes_admin_sessions(make_client, db, monkeypatch):
    admin = make_client()
    await login(admin, "admin-secret")

    monkeypatch.setattr(get_config(), "admin_password", "rotated-secret")
    await sync_admin_password(db)

    assert (await admin.get("/api/auth/me")).status_code == 401
    assert (await login(make_client(), "admin-secret")).status_code == 401
    assert (await login(make_client(), "rotated-secret")).status_code == 200
