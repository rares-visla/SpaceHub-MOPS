"""Modele pentru Favorite (US06-US08) si Colectii (US11)."""
from django.conf import settings
from django.db import models


class Favorite(models.Model):
    ITEM_TYPE_IMAGE = "image"
    ITEM_TYPE_APOD = "apod"
    ITEM_TYPE_CHOICES = [
        (ITEM_TYPE_IMAGE, "NASA Image"),
        (ITEM_TYPE_APOD, "APOD"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="favorites",
    )
    item_type = models.CharField(
        max_length=16,
        choices=ITEM_TYPE_CHOICES,
        default=ITEM_TYPE_IMAGE,
    )
    item_id = models.CharField(max_length=255)
    title = models.CharField(max_length=500, blank=True, default="")
    thumbnail_url = models.URLField(max_length=1000, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "item_type", "item_id"],
                name="unique_user_favorite",
            )
        ]

    def __str__(self) -> str:
        return f"{self.user_id}:{self.item_type}:{self.item_id}"


class Collection(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="collections",
    )
    name = models.CharField(max_length=120)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "name"],
                name="unique_user_collection_name",
            )
        ]

    def __str__(self) -> str:
        return f"{self.user_id}:{self.name}"
