const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const getToken = () => window.localStorage.getItem("token");

// The orders fetched last, so the profile can show them at once and then check
// for new ones. Only in memory, and only for the sign-in they belong to.
let saved = null; // { token, orders }

/** The orders fetched earlier for the customer who is signed in, or null. */
export const savedOrders = () => (saved && saved.token === getToken() ? saved.orders : null);

export const forgetOrders = () => {
  saved = null;
};

/** The customer's orders as they are now, or null when nobody is signed in. */
export async function fetchOrders() {
  const token = getToken();
  if (!token) return null;
  const res = await fetch(`${API_BASE}/orders/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Failed to load orders");
  if (token === getToken()) saved = { token, orders: data.orders };
  return data.orders;
}
