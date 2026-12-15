import { createContext, useContext, useEffect, useState } from "react";
import {
  fetchMe,
  getStoredToken,
  loginUser,
  logoutUser,
  registerUser,
  setStoredToken,
} from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredToken()));

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    fetchMe()
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) {
          setStoredToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function register(payload) {
    const data = await registerUser(payload);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function login(payload) {
    const data = await loginUser(payload);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    try {
      await logoutUser();
    } catch {
      /* chiar daca serverul respinge token-ul, curatam sesiunea locala */
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, authLoading, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
