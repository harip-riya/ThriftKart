import { createContext, useContext, useState, useEffect } from "react";
import API from "../api/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [orders, setOrders] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [priceAlerts, setPriceAlerts] = useState([]);
  const [offers, setOffers] = useState([]);
  const [darkMode, setDarkMode] = useState(false);

  // Restore user from localStorage on refresh
  useEffect(() => {
    const savedUser = localStorage.getItem("thriftkart_user");
    if (savedUser) setUser(JSON.parse(savedUser));
  }, []);

  // Fetch cart from DB whenever user changes
  useEffect(() => {
    if (user) {
      API.get(`/cart/${user.email}`).then((res) => setCart(res.data));
    }
  }, [user]);

  const login = async (userData) => {
    setUser(userData);
    localStorage.setItem("thriftkart_user", JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    setCart([]);
    setWishlist([]);
    localStorage.removeItem("thriftkart_user");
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

  const addToWishlist = (product) =>
    setWishlist((prev) => prev.find((i) => i.id === product.id) ? prev : [...prev, product]);
  const removeFromWishlist = (id) => setWishlist((prev) => prev.filter((i) => i.id !== id));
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

  const placeOrder = (items, total, method) => {
    const order = {
      id: `TK${Math.floor(Math.random() * 90000) + 10000}`,
      items, total, method,
      status: "Placed",
      date: new Date().toLocaleDateString("en-IN"),
    };
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    return order;
  };

  return (
    <AuthContext.Provider value={{
      user, login, logout,
      darkMode, toggleDarkMode,
      cart, addToCart, removeFromCart, moveToWishlist,
      wishlist, addToWishlist, removeFromWishlist, isWishlisted,
      orders, placeOrder,
      recentlyViewed, addRecentlyViewed,
      priceAlerts, togglePriceAlert, hasPriceAlert,
      offers, makeOffer, respondOffer,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);