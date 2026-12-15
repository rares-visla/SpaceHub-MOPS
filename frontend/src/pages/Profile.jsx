import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { createCollection, fetchCollections } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

/** Profil utilizator + US11: Creare colectie noua (nume unic per utilizator). */
export default function Profile() {
  const { user, authLoading } = useAuth();
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    fetchCollections()
      .then((res) => {
        if (active) setCollections(res.items || []);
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
  }, [user]);

  if (authLoading) return <p className="message">Se încarcă…</p>;
  if (!user) return <Navigate to="/login" replace />;

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Introdu un nume pentru colecție.");
      return;
    }
    setSubmitting(true);
    try {
      const created = await createCollection(trimmed);
      setCollections((prev) => [created, ...prev]);
      setName("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <h1>Profil</h1>
      <p className="muted">Conectat ca {user.email}</p>

      <div className="collection-panel">
        <h2>Colecțiile mele</h2>
        <form className="collection-form" onSubmit={handleCreate} noValidate>
          <input
            type="text"
            placeholder="Nume colecție (ex. Galaxii)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            aria-label="Nume colecție"
          />
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "Se salvează…" : "Creare colecție"}
          </button>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </form>

        {loading ? (
          <p className="message">Se încarcă…</p>
        ) : collections.length === 0 ? (
          <p className="muted">Nu ai creat încă nicio colecție.</p>
        ) : (
          <ul className="collection-list">
            {collections.map((col) => (
              <li key={col.id} className="collection-item">
                <span>{col.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
