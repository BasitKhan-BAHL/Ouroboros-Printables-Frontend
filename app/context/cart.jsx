import { createContext, useContext, useEffect, useState, useMemo, useReducer, useRef } from "react";
import { formatPrice, getProduct, getCategories } from "../catalog";
import { useSettings } from "./settings";

const CartContext = createContext(null);

function cartReducer(state, action) {
  switch (action.type) {
    case "ADD_ITEM": {
      const { productId } = action;
      const existing = state.items.find((item) => item.productId === productId);
      if (existing) {
        return {
          ...state,
          items: state.items.map((item) =>
            item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item,
          ),
        };
      }
      return {
        ...state,
        items: [...state.items, { productId, quantity: 1 }],
      };
    }
    case "INCREMENT": {
      const { productId } = action;
      return {
        ...state,
        items: state.items.map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item,
        ),
      };
    }
    case "DECREMENT": {
      const { productId } = action;
      return {
        ...state,
        items: state.items
          .map((item) =>
            item.productId === productId ? { ...item, quantity: item.quantity - 1 } : item,
          )
          .filter((item) => item.quantity > 0),
      };
    }
    case "REMOVE": {
      const { productId } = action;
      return {
        ...state,
        items: state.items.filter((item) => item.productId !== productId),
      };
    }
    case "CLEAR": {
      return { ...state, items: [] };
    }
    default:
      return state;
  }
}

const initialState = { items: [] };

export function CartProvider({ children }) {
  const { currency } = useSettings();
  const [state, dispatch] = useReducer(cartReducer, initialState, (initial) => {
    if (typeof window === "undefined") return initial;
    try {
      const stored = window.localStorage.getItem("cart");
      if (!stored) return initial;
      const parsed = JSON.parse(stored);
      if (!parsed || !Array.isArray(parsed.items)) return initial;
      return { items: parsed.items };
    } catch {
      return initial;
    }
  });

  const [productsCache, setProductsCache] = useState({});
  const [categoriesCache, setCategoriesCache] = useState({});

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem("cart", JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  // Products in the cart that no longer exist in the shop. Remembered so they
  // are asked for once, not over and over.
  const [unavailableIds, setUnavailableIds] = useState([]);
  const [loadFailed, setLoadFailed] = useState(false);

  // Fetch missing products dynamically
  const missingIds = state.items
    .map((i) => i.productId)
    .filter((id) => !productsCache[id] && !unavailableIds.includes(id));
  const missingKey = missingIds.join("|");

  useEffect(() => {
    if (!missingIds.length) return;
    async function loadMissingProducts() {
      setLoadFailed(false);
      try {
        const results = await Promise.all(missingIds.map((id) => getProduct(id)));
        const found = {};
        const gone = [];
        missingIds.forEach((id, index) => {
          if (results[index]) found[id] = results[index];
          else gone.push(id);
        });
        setProductsCache((prev) => ({ ...prev, ...found }));
        setUnavailableIds((prev) => [...prev, ...gone]);
      } catch (err) {
        console.error("Failed to load products for cart:", err);
        setLoadFailed(true);
      }
    }
    loadMissingProducts();
    // missingKey stands for missingIds, which is a new array on every render.
  }, [missingKey]);

  const isLoading = missingIds.length > 0 && !loadFailed;

  // Category images are only a fallback for cart items whose product has no
  // image of its own. Fetching every category on every page cost each visitor
  // all the category images, so only fetch them when the cart needs one.
  const needsCategoryImages = state.items.some(({ productId }) => {
    const product = productsCache[productId];
    return product && !product.image;
  });
  const categoriesRequested = useRef(false);

  useEffect(() => {
    if (!needsCategoryImages || categoriesRequested.current) return;
    categoriesRequested.current = true;
    async function loadCategories() {
      try {
        const cats = await getCategories();
        const map = {};
        cats.forEach((c) => {
          map[c._id || c.slug] = c.image;
        });
        setCategoriesCache(map);
      } catch (err) {
        console.error("Failed to load categories for cart imagery:", err);
        categoriesRequested.current = false;
      }
    }
    loadCategories();
  }, [needsCategoryImages]);

  const value = useMemo(() => {
    const detailedItems = state.items
      .map(({ productId, quantity }) => {
        const product = productsCache[productId];
        if (!product) return null;
        const lineTotal = product.price * quantity;
        const categoryImage = product.image || categoriesCache[product.categoryId] || "/db-images/1.jpeg";
        return {
          productId,
          quantity,
          product,
          categoryImage,
          lineTotal,
          lineTotalFormatted: formatPrice(lineTotal, currency),
        };
      })
      .filter(Boolean);

    const subtotal = detailedItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const totalQuantity = detailedItems.reduce((sum, item) => sum + item.quantity, 0);

    return {
      items: detailedItems,
      isLoading, // products are still being fetched, so `items` is incomplete
      loadFailed,
      subtotal,
      subtotalFormatted: formatPrice(subtotal, currency),
      total: subtotal,
      totalFormatted: formatPrice(subtotal, currency),
      totalQuantity,
      addItem: (productId) => dispatch({ type: "ADD_ITEM", productId }),
      increment: (productId) => dispatch({ type: "INCREMENT", productId }),
      decrement: (productId) => dispatch({ type: "DECREMENT", productId }),
      removeItem: (productId) => dispatch({ type: "REMOVE", productId }),
      clear: () => dispatch({ type: "CLEAR" }),
    };
  }, [state, productsCache, categoriesCache, currency, isLoading, loadFailed]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}

