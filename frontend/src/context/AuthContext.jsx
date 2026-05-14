import API from "../api/api";
import { createContext, useContext, useState, useEffect } from "react";
import toast from "react-hot-toast";

const AuthContext = createContext();

// ─── helpers ────────────────────────────────────────────────────────────────
const LS_ORDERS = "thriftkart_orders";
const LS_USER = "thriftkart_user";

function loadOrders() {
  try { return JSON.parse(localStorage.getItem(LS_ORDERS)) || []; }
  catch { return []; }
}
function saveOrders(orders) {
  localStorage.setItem(LS_ORDERS, JSON.stringify(orders));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [orders, setOrders] = useState(loadOrders);   // ← local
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

  // ── persist orders whenever they change ──
  useEffect(() => {
    saveOrders(orders);
  }, [orders]);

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
    localStorage.removeItem(LS_USER);
  };

  const updateUser = async (data) => {
    if (!user) return;
    const res = await API.put(`/users/${user.user_id}`, data);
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
    await API.delete(`/cart/${user.email}/${id}`).catch(() => { });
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
  // ── ORDERS (fully local — no backend required) ──
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Called from Payment.jsx after the user clicks Pay.
   * Creates one order per cart item, stored in localStorage.
   */
  const placeOrder = (items, total, method) => {
    if (!user) throw new Error("Not logged in");

    const newOrders = items.map((item) => ({
      _id: `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      product_title: item.title,
      product_id: item.id,
      amount: item.price,
      method,
      buyer_email: user.email,
      seller_email: item.seller_id || "seller@example.com",
      seller_name: item.seller || "Seller",
      status: "placed",          // placed → shipped → delivered
      order_sent: false,
      payment_received: false,
      order_received: false,
      reviewed: false,
      review: null,
      created_at: new Date().toISOString(),
    }));

    setOrders((prev) => {
      const updated = [...newOrders, ...prev];
      saveOrders(updated);
      return updated;
    });

    setCart([]);
    API.delete(`/cart/${user.email}`).catch(() => { });   // best-effort backend clear

    // return a summary the Payment success screen can show
    return {
      id: newOrders[0]._id.slice(-8).toUpperCase(),
      total,
      method,
      status: "Order Placed",
    };
  };

  /**
   * Seller marks "order sent" or "payment received".
   * When both are true → status becomes "shipped".
   */
  const sellerUpdateOrder = (orderId, field, value) => {
    setOrders((prev) => {
      const updated = prev.map((o) => {
        if (o._id !== orderId) return o;
        const next = { ...o, [field]: value };
        if (next.order_sent && next.payment_received && next.status === "placed") {
          next.status = "shipped";
        }
        return next;
      });
      saveOrders(updated);
      return updated;
    });
  };

  /**
   * Buyer checks "Order Received" → status becomes "delivered".
   */
  const buyerConfirmReceived = (orderId) => {
    setOrders((prev) => {
      const updated = prev.map((o) =>
        o._id === orderId
          ? { ...o, order_received: true, status: "delivered" }
          : o
      );
      saveOrders(updated);
      return updated;
    });
  };

  /**
   * Buyer submits a review (only allowed after delivery).
   * review = { rating, review_text, is_trustworthy }
   */
  const submitReview = (orderId, review) => {
    setOrders((prev) => {
      const updated = prev.map((o) =>
        o._id === orderId ? { ...o, reviewed: true, review } : o
      );
      saveOrders(updated);
      return updated;
    });
  };

  /** Convenience: orders where I'm the buyer */
  const myPurchases = (email) => orders.filter((o) => o.buyer_email === email);

  /** Convenience: orders where I'm the seller */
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
