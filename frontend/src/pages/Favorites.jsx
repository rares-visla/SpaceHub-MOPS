import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { fetchFavorites, removeFavorite } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

/** US07 (lista de favorite cu paginare la 20) + US08 (eliminare imediata fara refresh). */
export default function Favorites() {
  const { user, authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError("");
    fetchFavorites(page)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, page]);

  if (authLoading) return <p className="message">Se încarcă…</p>;
  if (!user) return <Navigate to="/login" replace />;

  async function handleRemove(fav) {
    try {
      await removeFavorite(fav.item_type, fav.item_id);
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.filter(
            (i) => !(i.item_type === fav.item_type && i.item_id === fav.item_id)
          ),
          total_count: Math.max(0, prev.total_count - 1),
        };
      });
    } catch (err) {
      setError(err.message);
    }
  }

  function goToPage(nextPage) {
    setSearchParams({ page: String(nextPage) });
  }

  return (
    <section>
      <h1>My Favorites</h1>
      {loading && <p className="message">Se încarcă…</p>}
      {error && (
        <p className="message" role="alert">
          {error}
        </p>
      )}
      {!loading && data && data.items.length === 0 && (
        <p className="message">Nu ai salvat încă nicio imagine la favorite.</p>
      )}
      {!loading && data && data.items.length > 0 && (
        <>
          <ul className="grid">
            {data.items.map((fav) => {
              const detailPath =
                fav.item_type === "apod"
                  ? `/apod/${encodeURIComponent(fav.item_id)}`
                  : `/image/${encodeURIComponent(fav.item_id)}`;
              return (
                <li key={`${fav.item_type}:${fav.item_id}`} className="favorite-card-wrap">
                  <Link to={detailPath} className="card">
                    {fav.thumbnail_url ? (
                      <img src={fav.thumbnail_url} alt={fav.title} loading="lazy" />
                    ) : (
                      <div className="card-placeholder" aria-hidden="true" />
                    )}
                    <span className="card-title">{fav.title || fav.item_id}</span>
                  </Link>
                  <button
                    type="button"
                    className="btn-favorite-icon is-active"
                    aria-label={`Elimină ${fav.title || fav.item_id} din favorite`}
                    title="Elimină din favorite"
                    onClick={() => handleRemove(fav)}
                  >
                    ♥
                  </button>
                </li>
              );
            })}
          </ul>

          {data.total_pages > 1 && (
            <nav className="pagination" aria-label="Paginare favorite">
              <button
                type="button"
                className="btn"
                disabled={!data.has_prev}
                onClick={() => goToPage(page - 1)}
              >
                Înapoi
              </button>
              <span>
                Pagina {data.page} din {data.total_pages}
              </span>
              <button
                type="button"
                className="btn"
                disabled={!data.has_next}
                onClick={() => goToPage(page + 1)}
              >
                Înainte
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
