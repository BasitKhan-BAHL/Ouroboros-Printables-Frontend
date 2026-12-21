import { useEffect, useState } from "react";

// The admin portal has its own sign-in, separate from the customer one in
// auth.jsx. Each keeps its own token, so an admin is never signed in to the
// shop, and signing in or out of one leaves the other alone.
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const ADMIN_TOKEN_KEY = "adminToken";

export const getAdminToken = () =>
  typeof window !== "undefined" ? window.localStorage.getItem(ADMIN_TOKEN_KEY) : null;

// The admin already checked since this page was loaded, so going to the shop and
// back doesn't check again. Set in the browser only: the server renders pages
// for every visitor.
let knownAdmin = null;

export function useAdminSession() {
  const [admin, setAdmin] = useState(() => (getAdminToken() ? knownAdmin : null));
  const [isInitializing, setIsInitializing] = useState(!admin);

  const remember = (nextAdmin) => {
    knownAdmin = nextAdmin;
    setAdmin(nextAdmin);
  };

  // On mount: restore the admin from the stored token
  useEffect(() => {
    if (admin) return;
    const init = async () => {
      const token = getAdminToken();
      if (token) {
        try {
          const res = await fetch(`${API_BASE}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = res.ok ? await res.json() : null;
          if (data?.user?.isAdmin) {
            remember(data.user);
          } else {
            window.localStorage.removeItem(ADMIN_TOKEN_KEY);
          }
        } catch {
          // Network unavailable — show the login form
        }
      }
      setIsInitializing(false);
    };
    init();
  }, []);

  const login = async (email, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    // A customer's details are correct for the shop, but not here.
    if (!res.ok || !data.user?.isAdmin) throw new Error("Invalid admin credentials");
    window.localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
    remember(data.user);
  };

  const logout = () => {
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    remember(null);
  };

  return { admin, isInitializing, login, logout };
}
