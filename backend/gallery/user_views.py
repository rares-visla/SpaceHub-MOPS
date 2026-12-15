"""Endpoint-uri pentru autentificare (US04, US05, US09), favorite (US06-US08) si colectii (US11)."""
from __future__ import annotations

import math

from django.contrib.auth import authenticate, get_user_model
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Collection, Favorite
from .views import BadRequest, handle_errors, parse_page

User = get_user_model()
FAVORITES_PAGE_SIZE = 20
VALID_ITEM_TYPES = {Favorite.ITEM_TYPE_IMAGE, Favorite.ITEM_TYPE_APOD}


def _serialize_user(user) -> dict:
    return {"id": user.id, "email": user.email}


def _serialize_favorite(fav: Favorite) -> dict:
    return {
        "id": fav.id,
        "item_type": fav.item_type,
        "item_id": fav.item_id,
        "title": fav.title,
        "thumbnail_url": fav.thumbnail_url,
        "created_at": fav.created_at.isoformat(),
    }


def _serialize_collection(col: Collection) -> dict:
    return {
        "id": col.id,
        "name": col.name,
        "created_at": col.created_at.isoformat(),
    }


# --------------------------------------------------------------- Auth (US04, US05, US09)

@api_view(["POST"])
@handle_errors
def register(request):
    """US04 - POST /api/auth/register/"""
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""
    confirm_password = request.data.get("confirm_password") or ""

    if not email:
        raise BadRequest("Adresa de email este obligatorie.")
    try:
        validate_email(email)
    except ValidationError:
        raise BadRequest("Formatul adresei de email este invalid.")

    if len(password) < 6:
        raise BadRequest("Parola trebuie să aibă cel puțin 6 caractere.")
    if password != confirm_password:
        raise BadRequest("Parolele nu coincid.")

    if User.objects.filter(username=email).exists() or User.objects.filter(email=email).exists():
        raise BadRequest("Există deja un cont cu această adresă de email.")

    # create_user cripteaza automat parola (PBKDF2-SHA256) in baza de date
    user = User.objects.create_user(username=email, email=email, password=password)
    token, _ = Token.objects.get_or_create(user=user)
    return Response(
        {"token": token.key, "user": _serialize_user(user)},
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@handle_errors
def login_view(request):
    """US05 - POST /api/auth/login/"""
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or ""

    user = authenticate(username=email, password=password)
    if user is None:
        return Response(
            {"detail": "Credențiale incorecte"},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "user": _serialize_user(user)})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """US09 - POST /api/auth/logout/"""
    Token.objects.filter(user=request.user).delete()
    return Response({"detail": "Deconectare reușită."})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    """Returneaza utilizatorul autentificat curent."""
    return Response({"user": _serialize_user(request.user)})


# --------------------------------------------------------------- Favorite (US06, US07, US08)

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@handle_errors
def favorites_list_create(request):
    """US06 (POST) si US07 (GET cu paginare la 20 imagini)."""
    if request.method == "GET":
        page = parse_page(request.query_params.get("page"))
        qs = Favorite.objects.filter(user=request.user)
        total_count = qs.count()
        total_pages = max(1, math.ceil(total_count / FAVORITES_PAGE_SIZE))
        start = (page - 1) * FAVORITES_PAGE_SIZE
        end = start + FAVORITES_PAGE_SIZE
        items = [_serialize_favorite(fav) for fav in qs[start:end]]
        return Response(
            {
                "items": items,
                "page": page,
                "page_size": FAVORITES_PAGE_SIZE,
                "total_count": total_count,
                "total_pages": total_pages,
                "has_next": page < total_pages,
                "has_prev": page > 1,
            }
        )

    # POST - US06: Adaugare la Favorite
    item_type = (request.data.get("item_type") or Favorite.ITEM_TYPE_IMAGE).strip()
    item_id = (request.data.get("item_id") or "").strip()
    title = (request.data.get("title") or "").strip()
    thumbnail_url = (request.data.get("thumbnail_url") or "").strip()

    if item_type not in VALID_ITEM_TYPES:
        raise BadRequest("Tip de imagine invalid.")
    if not item_id:
        raise BadRequest("item_id este obligatoriu.")

    fav, created = Favorite.objects.get_or_create(
        user=request.user,
        item_type=item_type,
        item_id=item_id,
        defaults={"title": title, "thumbnail_url": thumbnail_url},
    )
    return Response(
        _serialize_favorite(fav),
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
@handle_errors
def favorite_check(request):
    """Verifica daca o imagine este deja in favoritele utilizatorului."""
    item_type = (request.query_params.get("item_type") or Favorite.ITEM_TYPE_IMAGE).strip()
    item_id = (request.query_params.get("item_id") or "").strip()
    if not item_id:
        raise BadRequest("item_id este obligatoriu.")
    exists = Favorite.objects.filter(
        user=request.user,
        item_type=item_type,
        item_id=item_id,
    ).exists()
    return Response({"is_favorite": exists})


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def favorite_delete(request, item_type: str, item_id: str):
    """US08 - DELETE /api/favorites/<item_type>/<item_id>/"""
    deleted, _ = Favorite.objects.filter(
        user=request.user,
        item_type=item_type,
        item_id=item_id,
    ).delete()
    if not deleted:
        return Response(
            {"detail": "Imaginea nu se află în lista de favorite."},
            status=status.HTTP_404_NOT_FOUND,
        )
    return Response(status=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------- Colectii (US11 / #9)

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
@handle_errors
def collections_list_create(request):
    """US11 - GET/POST /api/collections/"""
    if request.method == "GET":
        cols = Collection.objects.filter(user=request.user)
        return Response({"items": [_serialize_collection(c) for c in cols]})

    name = (request.data.get("name") or "").strip()
    if not name:
        raise BadRequest("Numele colecției este obligatoriu.")
    if len(name) > 120:
        raise BadRequest("Numele colecției nu poate depăși 120 de caractere.")

    if Collection.objects.filter(user=request.user, name__iexact=name).exists():
        raise BadRequest("Ai deja o colecție cu acest nume.")

    try:
        col = Collection.objects.create(user=request.user, name=name)
    except IntegrityError:
        raise BadRequest("Ai deja o colecție cu acest nume.")

    return Response(_serialize_collection(col), status=status.HTTP_201_CREATED)
