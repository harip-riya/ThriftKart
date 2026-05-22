import API from "../api/api";
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";

const AuthContext = createContext();

const LS_USER = "thriftkart_user";
const IMG_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [orders, setOrders] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [priceAlerts, setPriceAlerts] = useState([]);   // [{product_id, ...}]
  const [offers, setOffers] = useState([]);   // from db.offers
  const [darkMode, setDarkMode] = useState(false);

  // ── unified unread count: messages + app notifications ──
  const [unreadCount, setUnreadCount] = useState(0);  // unread messages
  const [appUnread, setAppUnread] = useState(0);  // unread db.notifications
  const totalUnread = unreadCount + appUnread;

  // ── dark mode ──────────────────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  // ── restore session ────────────────────────────────────────────────────────
  useEffect(() => {
    const saved = localStorage.getItem(LS_USER);
    if (saved) setUser(JSON.parse(saved));
  }, []);

  // ── load everything from DB after login ───────────────────────────────────
  useEffect(() => {
    if (!user) {
      setCart([]); setWishlist([]); setOrders([]);
      setRecentlyViewed([]); setPriceAlerts([]); setOffers([]);
      setUnreadCount(0); setAppUnread(0);
      return;
    }

    // cart + wishlist
    API.get(`/cart/${user.email}`).then(r => setCart(r.data)).catch(() => { });
    API.get(`/wishlist/${user.email}`).then(r => setWishlist(r.data)).catch(() => { });

    // orders (buyer + seller merged)
    fetchOrders();

    // recently viewed from DB
    API.get(`/recently-viewed/${encodeURIComponent(user.email)}`)
      .then(r => setRecentlyViewed(r.data || []))
      .catch(() => { });

    // price alerts from DB
    API.get(`/price-alerts/user/${encodeURIComponent(user.email)}`)
      .then(r => setPriceAlerts(r.data || []))
      .catch(() => { });

    // offers from DB
    API.get(`/offers/user/${encodeURIComponent(user.email)}`)
      .then(r => setOffers(r.data || []))
      .catch(() => { });
  }, [user]);

  // ── unread counts polling (every 15s) ─────────────────────────────────────
  const refreshUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      // message unread count
      const msgRes = await API.get(`/notifications/${user.email}`);
      setUnreadCount(msgRes.data.count || 0);
    } catch { }
    try {
      // app notification unread count
      const appRes = await API.get(`/user-notifications/${encodeURIComponent(user.email)}/unread-count`);
      setAppUnread(appRes.data.count || 0);
    } catch { }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    refreshUnreadCount();
    const id = setInterval(refreshUnreadCount, 15_000);
    return () => clearInterval(id);
  }, [user, refreshUnreadCount]);

  // ── orders fetch helper ────────────────────────────────────────────────────
  const fetchOrders = async () => {
    if (!user) return;
    try {
      const [buyRes, sellRes] = await Promise.all([
        API.get(`/orders/${user.email}`),
        API.get(`/seller-orders/${user.email}`),
      ]);
      const merged = [...buyRes.data, ...sellRes.data];
      const unique = Array.from(new Map(merged.map(o => [o._id, o])).values());
      unique.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setOrders(unique);
    } catch { }
  };

  // ── auth ───────────────────────────────────────────────────────────────────
  const login = async (userData) => {
    setUser(userData);
    localStorage.setItem(LS_USER, JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    setCart([]); setWishlist([]); setOrders([]);
    setRecentlyViewed([]); setPriceAlerts([]); setOffers([]);
    setUnreadCount(0); setAppUnread(0);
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

  // ── cart ───────────────────────────────────────────────────────────────────
  const addToCart = async (product) => {
    if (!user) return;
    await API.post(`/cart/${user.email}`, product).catch(() => { });
    setCart(prev => prev.find(i => i.id === product.id) ? prev : [...prev, product]);
  };

  // FIX: was deleting ALL cart items from backend, only filtering one from UI
  const removeFromCart = async (id) => {
    if (!user) return;
    await API.delete(`/cart/${user.email}/${id}`).catch(() => { });
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const moveToWishlist = (id) => {
    const item = cart.find(i => i.id === id);
    if (item) { removeFromCart(id); addToWishlist(item); }
  };

  // ── wishlist ───────────────────────────────────────────────────────────────
  const addToWishlist = async (product) => {
    if (!user) return;
    await API.post(`/wishlist/${user.email}`, product).catch(() => { });
    setWishlist(prev => prev.find(i => i.id === product.id) ? prev : [...prev, product]);
  };

  const removeFromWishlist = async (id) => {
    if (!user) return;
    await API.delete(`/wishlist/${user.email}/${id}`).catch(() => { });
    setWishlist(prev => prev.filter(i => i.id !== id));
  };

  const isWishlisted = (id) => wishlist.some(i => i.id === id);

  // ── recently viewed — DB-backed ────────────────────────────────────────────
  const addRecentlyViewed = async (product) => {
    // Optimistic UI
    setRecentlyViewed(prev =>
      [product, ...prev.filter(p => p.id !== product.id)].slice(0, 10)
    );
    if (!user) return;
    try {
      await API.post(`/recently-viewed/${encodeURIComponent(user.email)}`, {
        product_id: product.id,
        title: product.title,
        price: product.price,
        image_url: product.image_url || "",
        location: product.location || "",
        img: product.img || "",
      });
    } catch { }
  };

  // ── price alerts — DB-backed ───────────────────────────────────────────────
  const togglePriceAlert = (product) => {
    // Optimistic toggle — actual API call is in ProductDetail.jsx handlePriceAlert
    setPriceAlerts(prev =>
      prev.find(p => p.product_id === product.id || p.id === product.id)
        ? prev.filter(p => p.product_id !== product.id && p.id !== product.id)
        : [...prev, { ...product, product_id: product.id }]
    );
  };

  const hasPriceAlert = (id) =>
    priceAlerts.some(p => p.product_id === id || p.id === id);

  // ── offers — DB-backed ─────────────────────────────────────────────────────
  // makeOffer is now done directly via API in OfferModal (ProductDetail.jsx)
  // This just refreshes the local list after an offer is made
  const refreshOffers = async () => {
    if (!user) return;
    try {
      const res = await API.get(`/offers/user/${encodeURIComponent(user.email)}`);
      setOffers(res.data || []);
    } catch { }
  };

  // ── orders ─────────────────────────────────────────────────────────────────
  // FIX: seller_email fallback was "seller@example.com" — now throws if missing
  const placeOrder = async (items, total, method) => {
    if (!user) throw new Error("Not logged in");

    const placed = await Promise.all(
      items.map((item) => {
        if (!item.seller_id) throw new Error(`Missing seller_id for item: ${item.title}`);
        return API.post("/orders", {
          buyer_email: user.email,
          seller_email: item.seller_id,
          product_id: item.id,
          product_title: item.title,
          amount: item.price,
          method,
        }).then(r => ({ ...r.data, seller_name: item.seller || "Seller" }));
      })
    );

    setOrders(prev => [...placed, ...prev]);
    setCart([]);
    API.delete(`/cart/${user.email}`).catch(() => { });

    return {
      id: placed[0]._id.slice(-8).toUpperCase(),
      total,
      method,
      status: "Order Placed",
    };
  };

  const sellerUpdateOrder = async (orderId, field, value) => {
    setOrders(prev => prev.map(o => {
      if (o._id !== orderId) return o;
      const next = { ...o, [field]: value };
      if (next.order_sent && next.payment_received && next.status === "placed")
        next.status = "shipped";
      return next;
    }));
    try {
      const res = await API.put(`/orders/${orderId}/seller-update`, { [field]: value });
      setOrders(prev =>
        prev.map(o => o._id === orderId ? { ...res.data, seller_name: o.seller_name } : o)
      );
    } catch {
      toast.error("Failed to save update — please retry");
      setOrders(prev =>
        prev.map(o => o._id === orderId ? { ...o, [field]: !value } : o)
      );
    }
  };

  const buyerConfirmReceived = async (orderId) => {
    setOrders(prev =>
      prev.map(o => o._id === orderId ? { ...o, order_received: true, status: "delivered" } : o)
    );
    try {
      await API.put(`/orders/${orderId}/deliver`);
    } catch {
      toast.error("Failed to confirm receipt — please retry");
      setOrders(prev =>
        prev.map(o => o._id === orderId ? { ...o, order_received: false, status: "shipped" } : o)
      );
    }
  };

  // FIX: was calling POST /reviews/ — correct endpoint is POST /orders/{id}/review
  const submitReview = async (orderId, review) => {
    setOrders(prev =>
      prev.map(o => o._id === orderId ? { ...o, reviewed: true, review } : o)
    );
    try {
      await API.post(`/orders/${orderId}/review`, {
        buyer_email: user.email,
        ...review,
      });
    } catch {
      toast.error("Review save failed — please retry");
    }
  };

  const myPurchases = (email) => orders.filter(o => o.buyer_email === email);
  const mySales = (email) => orders.filter(o => o.seller_email === email);

  return (
    <AuthContext.Provider value={{
      user, login, logout, updateUser,
      darkMode, toggleDarkMode: () => setDarkMode(p => !p),
      cart, addToCart, removeFromCart, moveToWishlist,
      wishlist, addToWishlist, removeFromWishlist, isWishlisted,
      orders, placeOrder, sellerUpdateOrder, buyerConfirmReceived,
      submitReview, myPurchases, mySales, fetchOrders,
      recentlyViewed, addRecentlyViewed,
      priceAlerts, togglePriceAlert, hasPriceAlert,
      offers, refreshOffers,
      unreadCount, appUnread, totalUnread, refreshUnreadCount,
      IMG_BASE,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);