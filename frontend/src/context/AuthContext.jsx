import API from "../api/api";
import { createContext, useContext, useState, useEffect } from "react";
import toast from "react-hot-toast";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [orders, setOrders] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [priceAlerts, setPriceAlerts] = useState([]);
  const [offers, setOffers] = useState([]); // { productId, amount, status, buyerName }
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchNotifications = async () => {
      try {
        const res = await API.get(`/notifications/${user.email}`);
        setUnreadCount(prev => {
          if (res.data.count > prev && prev !== 0) {
            toast.success(`You have a new message!`, { icon: '💬' });
          } else if (res.data.count > prev && prev === 0) {
            toast.success(`You have ${res.data.count} unread message(s)!`, { icon: '💬' });
          }
          return res.data.count;
        });
        setNotifications(res.data.messages || []);
      } catch (err) {
        console.error(err);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  useEffect(() => {
    if (user) {
      API.get(`/cart/${user.email}`).then((res) => setCart(res.data));
      API.get(`/wishlist/${user.email}`).then((res) => setWishlist(res.data));
      API.get(`/orders/${user.email}`).then((res) => setOrders(res.data));
    }
  }, [user]);

  useEffect(() => {
    const savedUser = localStorage.getItem("thriftkart_user");
    if (savedUser) setUser(JSON.parse(savedUser));
  }, []);

  const login = async (userData) => {
    setUser(userData);
    localStorage.setItem("thriftkart_user", JSON.stringify(userData));
    const res = await API.get(`/cart/${userData.email}`);
    setCart(res.data);
    const res2 = await API.get(`/wishlist/${userData.email}`);
    setWishlist(res2.data);
    const ordersRes = await API.get(`/orders/${userData.email}`);
    setOrders(ordersRes.data);
  };

  const logout = () => {
    setUser(null);
    setCart([]);
    setWishlist([]);
    localStorage.removeItem("thriftkart_user");
  };

  const updateUser = async (data) => {
    if (!user) return;
    const res = await API.put(`/users/${user.user_id}`, data);
    if (!res.data.error) {
      const updatedUser = { ...user, ...res.data };
      setUser(updatedUser);
      localStorage.setItem("thriftkart_user", JSON.stringify(updatedUser));
      return updatedUser;
    }
    throw new Error(res.data.error || "Update failed");
  };

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const addToCart = async (product) => {
    if (!user) return;
    await API.post(`/cart/${user.email}`, product);
    setCart((prev) => prev.find((i) => i.id === product.id) ? prev : [...prev, product]);
  };

  const removeFromCart = async (id) => {
    if (!user) return;
    await API.delete(`/cart/${user.email}/${id}`);
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const moveToWishlist = (id) => {
    const item = cart.find((i) => i.id === id);
    if (item) { removeFromCart(id); addToWishlist(item); }
  };

  const addToWishlist = async (product) => {
    if (!user) return;
    await API.post(`/wishlist/${user.email}`, product);
    setWishlist((prev) => prev.find((i) => i.id === product.id) ? prev : [...prev, product]);
  };

  const removeFromWishlist = async (id) => {
    if (!user) return;
    await API.delete(`/wishlist/${user.email}/${id}`);
    setWishlist((prev) => prev.filter((i) => i.id !== id));
  };

  const isWishlisted = (id) => wishlist.some((i) => i.id === id);

  const addRecentlyViewed = (product) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      return [product, ...filtered].slice(0, 5);
    });
  };

  const togglePriceAlert = (product) => {
    setPriceAlerts((prev) =>
      prev.find((p) => p.id === product.id)
        ? prev.filter((p) => p.id !== product.id)
        : [...prev, product]
    );
  };
  const hasPriceAlert = (id) => priceAlerts.some((p) => p.id === id);

  const makeOffer = (productId, productTitle, amount, buyerName) => {
    setOffers((prev) => [...prev, {
      id: Date.now(),
      productId,
      productTitle,
      amount,
      buyerName,
      status: "Pending",
      date: new Date().toLocaleDateString("en-IN"),
    }]);
  };
  const respondOffer = (offerId, status) => {
    setOffers((prev) => prev.map((o) => o.id === offerId ? { ...o, status } : o));
  };

  const placeOrder = async (items, total, method) => {
    if (!user) return;

    const res = await API.post(`/orders`, {
      items: items.map((i) => ({
        id: i.id,
        title: i.title,
        price: i.price,
        condition: i.condition || "",
        seller_id: i.seller_id,   // ← comes from product, must be in cart item
      })),
      total,
      method,
      buyer_email: user.email,
    });

    const data = res.data;
    if (data.error) throw new Error(data.error);

    // Update local orders state
    const ordersRes = await API.get(`/orders/${user.email}`);
    setOrders(ordersRes.data);
    setCart([]);

    return {
      order_ids: data.order_ids,   // array, one per item
      total: data.total,
      method: data.method,
      status: data.status,
    };
  };

  return (
    <AuthContext.Provider value={{
      user, login, logout, updateUser,
      darkMode, toggleDarkMode,
      cart, addToCart, removeFromCart, moveToWishlist,
      wishlist, addToWishlist, removeFromWishlist, isWishlisted,
      orders, placeOrder,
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
