import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { addFavorite, checkFavorite, removeFavorite } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

/** Buton Favorite (US06 + US08) pe pagina de detalii a imaginii. */
export default function FavoriteButton({ itemType, itemId, title, thumbnailUrl }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isFavorite, setIsFavorite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || !itemId) {
      setIsFavorite(false);
      return;
    }
    let active = true;
    checkFavorite(itemType, itemId)
      .then((data) => {
        if (active) setIsFavorite(Boolean(data?.is_favorite));
      })
      .catch(() => {
        if (active) setIsFavorite(false);
      });
    return () => {
      active = false;
    };
  }, [user, itemType, itemId]);

  async function handleToggle() {
    if (!user) {
      navigate("/login");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (isFavorite) {
        await removeFavorite(itemType, itemId);
        setIsFavorite(false);
      } else {
        await addFavorite({ itemType, itemId, title, thumbnailUrl });
        setIsFavorite(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`btn btn-favorite${isFavorite ? " is-active" : ""}`}
        aria-pressed={isFavorite}
        disabled={busy}
        onClick={handleToggle}
      >
        <span aria-hidden="true">{isFavorite ? "♥" : "♡"}</span>{" "}
        {isFavorite ? "Favorite" : "Favorite"}
      </button>
      {error && (
        <span className="form-error" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
