// Toate cererile merg catre backend-ul nostru (/api), niciodata direct la NASA.

const TOKEN_KEY = "spacehub_token";

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore storage errors */
  }
}

async function requestJson(path, { method = "GET", body, auth = false } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (auth) {
    const token = getStoredToken();
    if (token) headers["Authorization"] = `Token ${token}`;
  }

  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Serverul nu poate fi contactat.");
  }

  if (response.status === 204) return null;

  let data = null;
  try {
    data = await response.json();
  } catch {
    /* raspuns fara JSON */
  }
  if (!response.ok) {
    const error = new Error(data?.detail || "A apărut o eroare.");
    error.status = response.status;
    throw error;
  }
  return data;
}

export function fetchApod(date) {
  return requestJson(date ? `/api/apod/?date=${encodeURIComponent(date)}` : "/api/apod/");
}

export function searchImages({ q, yearStart, yearEnd, page = 1 }) {
  const params = new URLSearchParams({ q, page: String(page) });
  if (yearStart) params.set("year_start", yearStart);
  if (yearEnd) params.set("year_end", yearEnd);
  return requestJson(`/api/images/search/?${params}`);
}

export function fetchImage(nasaId) {
  return requestJson(`/api/images/${encodeURIComponent(nasaId)}/`);
}

export function imageDownloadUrl(nasaId) {
  return `/api/images/${encodeURIComponent(nasaId)}/download/`;
}

export function apodDownloadUrl(date) {
  return `/api/apod/download/?date=${encodeURIComponent(date)}`;
}

// --- Auth (US04, US05, US09) ---

export function registerUser({ email, password, confirmPassword }) {
  return requestJson("/api/auth/register/", {
    method: "POST",
    body: { email, password, confirm_password: confirmPassword },
  });
}

export function loginUser({ email, password }) {
  return requestJson("/api/auth/login/", {
    method: "POST",
    body: { email, password },
  });
}

export function logoutUser() {
  return requestJson("/api/auth/logout/", { method: "POST", auth: true });
}

export function fetchMe() {
  return requestJson("/api/auth/me/", { auth: true });
}

// --- Favorites (US06, US07, US08) ---

export function fetchFavorites(page = 1) {
  return requestJson(`/api/favorites/?page=${page}`, { auth: true });
}

export function checkFavorite(itemType, itemId) {
  const params = new URLSearchParams({ item_type: itemType, item_id: itemId });
  return requestJson(`/api/favorites/check/?${params}`, { auth: true });
}

export function addFavorite({ itemType, itemId, title, thumbnailUrl }) {
  return requestJson("/api/favorites/", {
    method: "POST",
    auth: true,
    body: {
      item_type: itemType,
      item_id: itemId,
      title: title || "",
      thumbnail_url: thumbnailUrl || "",
    },
  });
}

export function removeFavorite(itemType, itemId) {
  return requestJson(
    `/api/favorites/${encodeURIComponent(itemType)}/${encodeURIComponent(itemId)}/`,
    { method: "DELETE", auth: true }
  );
}

// --- Collections (US11 / #9) ---

export function fetchCollections() {
  return requestJson("/api/collections/", { auth: true });
}

export function createCollection(name) {
  return requestJson("/api/collections/", {
    method: "POST",
    auth: true,
    body: { name },
  });
}
