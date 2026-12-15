from django.urls import path

from . import user_views, views

urlpatterns = [
    path("apod/", views.apod, name="apod"),
    path("apod/download/", views.apod_download, name="apod-download"),
    path("images/search/", views.image_search, name="image-search"),
    path("images/<str:nasa_id>/", views.image_detail, name="image-detail"),
    path(
        "images/<str:nasa_id>/download/",
        views.image_download,
        name="image-download",
    ),
    # Auth (US04, US05, US09)
    path("auth/register/", user_views.register, name="auth-register"),
    path("auth/login/", user_views.login_view, name="auth-login"),
    path("auth/logout/", user_views.logout_view, name="auth-logout"),
    path("auth/me/", user_views.me, name="auth-me"),
    # Favorites (US06, US07, US08)
    path("favorites/", user_views.favorites_list_create, name="favorites-list-create"),
    path("favorites/check/", user_views.favorite_check, name="favorites-check"),
    path(
        "favorites/<str:item_type>/<path:item_id>/",
        user_views.favorite_delete,
        name="favorites-delete",
    ),
    # Collections (US11 / #9)
    path(
        "collections/",
        user_views.collections_list_create,
        name="collections-list-create",
    ),
]
