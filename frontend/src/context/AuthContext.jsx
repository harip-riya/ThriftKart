import API from "../api/api";
import { createContext, useContext, useState, useEffect } from "react";
import toast from "react-hot-toast";

const AuthContext = createContext();

// ─── helpers ────────────────────────────────────────────────────────────────
const LS_USER = "thriftkart_user";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [orders, setOrders] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [priceAlerts, setPriceAlerts] = useState([]);
  const [offers, setOffers] = useState([]);
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // ── dark mode ──
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  // ── restore session ──
  useEffect(() => {
    const saved = localStorage.getItem(LS_USER);
    if (saved) setUser(JSON.parse(saved));
  }, []);

  // ── load cart + wishlist after login ──
  useEffect(() => {
    if (!user) return;
    API.get(`/cart/${user.email}`).then((r) => setCart(r.data)).catch(() => { });
    API.get(`/wishlist/${user.email}`).then((r) => setWishlist(r.data)).catch(() => { });
  }, [user]);

  // ── load orders from DB after login ──
  useEffect(() => {
    if (!user) { setOrders([]); return; }
    const fetchOrders = async () => {
      try {
        const [buyRes, sellRes] = await Promise.all([
          API.get(`/orders/${user.email}`),
          API.get(`/seller-orders/${user.email}`),
        ]);
        // Merge buyer + seller orders, deduplicate by _id
        const merged = [...buyRes.data, ...sellRes.data];
        const unique = Array.from(new Map(merged.map((o) => [o._id, o])).values());
        // Sort newest first
        unique.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setOrders(unique);
      } catch {
        // silently fail — orders just show empty
      }
    };
    fetchOrders();
  }, [user]);

  // ── notifications polling ──
  useEffect(() => {
    if (!user) return;
    const fetchN = async () => {
      try {
        const res = await API.get(`/notifications/${user.email}`);
        setUnreadCount((prev) => {
          if (res.data.count > prev && prev !== 0)
            toast.success("You have a new message!", { icon: "💬" });
          return res.data.count;
        });
        setNotifications(res.data.messages || []);
      } catch { }
    };
    fetchN();
    const id = setInterval(fetchN, 5000);
    return () => clearInterval(id);
  }, [user]);

  // ── auth ──
  const login = async (userData) => {
    setUser(userData);
    localStorage.setItem(LS_USER, JSON.stringify(userData));
    API.get(`/cart/${userData.email}`).then((r) => setCart(r.data)).catch(() => { });
    API.get(`/wishlist/${userData.email}`).then((r) => setWishlist(r.data)).catch(() => { });
  };

  const logout = () => {
    setUser(null);
    setCart([]);
    setWishlist([]);
    setOrders([]);
    localStorage.removeItem(LS_USER);
  };

  const updateUser = async (data) => {
    if (!user) return;
    const res = await API.put(`/users/${user.email}`, data);
    if (!res.data.error) {
      const updated = { ...user, ...res.data };
      setUser(updated);
      localStorage.setItem(LS_USER, JSON.stringify(updated));
      return updated;
    }
    throw new Error(res.data.error || "Update failed");
  };

  // ── cart ──
  const addToCart = async (product) => {
    if (!user) return;
    await API.post(`/cart/${user.email}`, product).catch(() => { });
    setCart((prev) => prev.find((i) => i.id === product.id) ? prev : [...prev, product]);
  };

  const removeFromCart = async (id) => {
    if (!user) return;
    await cart.forEach(item => API.delete(`/cart/${user.email}/${item.id}`).catch(() => { }));
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const moveToWishlist = (id) => {
    const item = cart.find((i) => i.id === id);
    if (item) { removeFromCart(id); addToWishlist(item); }
  };

  // ── wishlist ──
  const addToWishlist = async (product) => {
    if (!user) return;
    await API.post(`/wishlist/${user.email}`, product).catch(() => { });
    setWishlist((prev) => prev.find((i) => i.id === product.id) ? prev : [...prev, product]);
  };

  const removeFromWishlist = async (id) => {
    if (!user) return;
    await API.delete(`/wishlist/${user.email}/${id}`).catch(() => { });
    setWishlist((prev) => prev.filter((i) => i.id !== id));
  };

  const isWishlisted = (id) => wishlist.some((i) => i.id === id);

  // ── recently viewed ──
  const addRecentlyViewed = (product) => {
    setRecentlyViewed((prev) => [product, ...prev.filter((p) => p.id !== product.id)].slice(0, 5));
  };

  // ── price alerts ──
  const togglePriceAlert = (product) => {
    setPriceAlerts((prev) =>
      prev.find((p) => p.id === product.id)
        ? prev.filter((p) => p.id !== product.id)
        : [...prev, product]
    );
  };
  const hasPriceAlert = (id) => priceAlerts.some((p) => p.id === id);

  // ── offers ──
  const makeOffer = (productId, productTitle, amount, buyerName) => {
    setOffers((prev) => [...prev, {
      id: Date.now(), productId, productTitle, amount, buyerName,
      status: "Pending", date: new Date().toLocaleDateString("en-IN"),
    }]);
  };
  const respondOffer = (offerId, status) => {
    setOffers((prev) => prev.map((o) => o.id === offerId ? { ...o, status } : o));
  };

  // ─────────────────────────────────────────────────────────────────────────
  // ── ORDERS (DB-backed via FastAPI) ──
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Called from Payment.jsx after the user clicks Pay.
   * Saves each cart item as an order in MongoDB.
   */
  const placeOrder = async (items, total, method) => {
    if (!user) throw new Error("Not logged in");

    const placed = await Promise.all(
      items.map((item) =>
        API.post("/orders", {
          buyer_email: user.email,
          seller_email: item.seller_id || "seller@example.com",
          product_id: item.id,
          product_title: item.title,
          amount: item.price,
          method,
        }).then((r) => ({
          ...r.data,
          seller_name: item.seller || "Seller", // attach locally for display
        }))
      )
    );

    setOrders((prev) => [...placed, ...prev]);

    setCart([]);
    API.delete(`/cart/${user.email}`).catch(() => { });

    return {
      id: placed[0]._id.slice(-8).toUpperCase(),
      total,
      method,
      status: "Order Placed",
    };
  };

  /**
   * Seller marks "order_sent" or "payment_received".
   * Optimistic UI update + persists to DB.
   * When both are true → status becomes "shipped".
   */
  const sellerUpdateOrder = async (orderId, field, value) => {
    // Optimistic update so UI feels instant
    setOrders((prev) =>
      prev.map((o) => {
        if (o._id !== orderId) return o;
        const next = { ...o, [field]: value };
        if (next.order_sent && next.payment_received && next.status === "placed")
          next.status = "shipped";
        return next;
      })
    );

    try {
      const res = await API.put(`/orders/${orderId}/seller-update`, { [field]: value });
      // Sync with server response (authoritative status)
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId
            ? { ...res.data, seller_name: o.seller_name } // keep local seller_name
            : o
        )
      );
    } catch {
      toast.error("Failed to save update — please retry");
      // Roll back optimistic change
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, [field]: !value } : o))
      );
    }
  };

  /**
   * Buyer checks "Order Received" → status becomes "delivered".
   */
  const buyerConfirmReceived = async (orderId) => {
    // Optimistic
    setOrders((prev) =>
      prev.map((o) =>
        o._id === orderId ? { ...o, order_received: true, status: "delivered" } : o
      )
    );

    try {
      await API.put(`/orders/${orderId}/deliver`);
    } catch {
      toast.error("Failed to confirm receipt — please retry");
      // Roll back
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId ? { ...o, order_received: false, status: "shipped" } : o
        )
      );
    }
  };

  /**
   * Buyer submits a review after delivery.
   * review = { rating, review_text, is_trustworthy }
   */
  const submitReview = async (orderId, review) => {
    // Optimistic
    setOrders((prev) =>
      prev.map((o) => (o._id === orderId ? { ...o, reviewed: true, review } : o))
    );

    try {
      const order = orders.find((o) => o._id === orderId);
      await API.post("/reviews/", {
        order_id: orderId,
        buyer_email: user.email,
        seller_email: order?.seller_email,
        ...review,
      });
    } catch {
      toast.error("Review save failed — please retry");
    }
  };

  /** Orders where I'm the buyer */
  const myPurchases = (email) => orders.filter((o) => o.buyer_email === email);

  /** Orders where I'm the seller */
  const mySales = (email) => orders.filter((o) => o.seller_email === email);

  return (
    <AuthContext.Provider value={{
      user, login, logout, updateUser,
      darkMode, toggleDarkMode: () => setDarkMode((p) => !p),
      cart, addToCart, removeFromCart, moveToWishlist,
      wishlist, addToWishlist, removeFromWishlist, isWishlisted,
      orders, placeOrder, sellerUpdateOrder, buyerConfirmReceived,
      submitReview, myPurchases, mySales,
      recentlyViewed, addRecentlyViewed,
      priceAlerts, togglePriceAlert, hasPriceAlert,
      offers, makeOffer, respondOffer,
      notifications, unreadCount,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);