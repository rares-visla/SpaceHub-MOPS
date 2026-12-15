"""Teste pentru US04 (Sign Up), US05 (Log In), US06-US08 (Favorite), US09 (Log Out) si US11 (Colectii)."""
import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from gallery.models import Collection, Favorite

User = get_user_model()


@pytest.fixture
def api():
    return APIClient()


@pytest.mark.django_db
def test_register_valid_hashes_password_and_returns_token(api):
    res = api.post(
        "/api/auth/register/",
        {
            "email": "user@example.com",
            "password": "secret123",
            "confirm_password": "secret123",
        },
        format="json",
    )
    assert res.status_code == 201
    assert "token" in res.data
    assert res.data["user"]["email"] == "user@example.com"

    user = User.objects.get(email="user@example.com")
    assert user.password != "secret123"
    assert user.check_password("secret123")


@pytest.mark.django_db
def test_register_rejects_invalid_email_and_password_mismatch(api):
    res_email = api.post(
        "/api/auth/register/",
        {
            "email": "not-an-email",
            "password": "secret123",
            "confirm_password": "secret123",
        },
        format="json",
    )
    assert res_email.status_code == 400

    res_pw = api.post(
        "/api/auth/register/",
        {
            "email": "user@example.com",
            "password": "secret123",
            "confirm_password": "other",
        },
        format="json",
    )
    assert res_pw.status_code == 400


@pytest.mark.django_db
def test_login_success_and_invalid_credentials_message(api):
    User.objects.create_user(
        username="astro@example.com", email="astro@example.com", password="password123"
    )

    bad = api.post(
        "/api/auth/login/",
        {"email": "astro@example.com", "password": "wrong"},
        format="json",
    )
    assert bad.status_code == 401
    assert bad.data["detail"] == "Credențiale incorecte"

    ok = api.post(
        "/api/auth/login/",
        {"email": "astro@example.com", "password": "password123"},
        format="json",
    )
    assert ok.status_code == 200
    assert ok.data["token"]


@pytest.mark.django_db
def test_logout_invalidates_token(api):
    res = api.post(
        "/api/auth/register/",
        {
            "email": "out@example.com",
            "password": "password123",
            "confirm_password": "password123",
        },
        format="json",
    )
    token = res.data["token"]
    api.credentials(HTTP_AUTHORIZATION=f"Token {token}")

    out = api.post("/api/auth/logout/")
    assert out.status_code == 200

    # Token-ul nu mai este valid dupa logout
    me = api.get("/api/auth/me/")
    assert me.status_code == 401


@pytest.mark.django_db
def test_favorites_add_list_paginate_and_remove(api):
    res = api.post(
        "/api/auth/register/",
        {
            "email": "fav@example.com",
            "password": "password123",
            "confirm_password": "password123",
        },
        format="json",
    )
    api.credentials(HTTP_AUTHORIZATION=f"Token {res.data['token']}")

    # Adauga 21 de favorite pentru a testa paginarea (20 pe pagina)
    for i in range(21):
        add = api.post(
            "/api/favorites/",
            {
                "item_type": "image",
                "item_id": f"NASA-{i}",
                "title": f"Nebula {i}",
                "thumbnail_url": f"https://example.com/{i}.jpg",
            },
            format="json",
        )
        assert add.status_code == 201

    chk = api.get("/api/favorites/check/?item_type=image&item_id=NASA-0")
    assert chk.status_code == 200
    assert chk.data["is_favorite"] is True

    page1 = api.get("/api/favorites/?page=1")
    assert page1.status_code == 200
    assert len(page1.data["items"]) == 20
    assert page1.data["total_pages"] == 2
    assert page1.data["has_next"] is True

    page2 = api.get("/api/favorites/?page=2")
    assert page2.status_code == 200
    assert len(page2.data["items"]) == 1

    # US08: Eliminare din favorite
    rem = api.delete("/api/favorites/image/NASA-0/")
    assert rem.status_code == 204
    assert Favorite.objects.filter(item_id="NASA-0").count() == 0


@pytest.mark.django_db
def test_collections_create_and_unique_per_user(api):
    res = api.post(
        "/api/auth/register/",
        {
            "email": "col@example.com",
            "password": "password123",
            "confirm_password": "password123",
        },
        format="json",
    )
    api.credentials(HTTP_AUTHORIZATION=f"Token {res.data['token']}")

    c1 = api.post("/api/collections/", {"name": "Galaxii"}, format="json")
    assert c1.status_code == 201
    assert c1.data["name"] == "Galaxii"

    dup = api.post("/api/collections/", {"name": "galaxii"}, format="json")
    assert dup.status_code == 400

    lst = api.get("/api/collections/")
    assert lst.status_code == 200
    assert len(lst.data["items"]) == 1
    assert Collection.objects.count() == 1
