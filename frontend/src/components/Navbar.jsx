import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";
import { useAuth } from "../context/AuthContext";

export default function Navbar({ showBack = false }) {
  const navigate = useNavigate();
  const { user, logout, cart, wishlist, darkMode, toggleDarkMode, unreadCount } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [appUnread, setAppUnread] = useState(0);

  // Fetch unread app-notification count and refresh every 30s
  useEffect(() => {
    if (!user) { setAppUnread(0); return; }
    const fetchCount = async () => {
      try {
        const res = await API.get(`/user-notifications/${encodeURIComponent(user.email)}/unread-count`);
        setAppUnread(res.data?.count || 0);
      } catch { /* silent */ }
    };
    fetchCount();
    const interval = setInterval(fetchCount, 30_000);
    return () => clearInterval(interval);
  }, [user?.email]);

  const totalUnread = (unreadCount || 0) + appUnread;

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-xl border-b ${darkMode ? "bg-black/40 border-white/10" : "bg-white/60 border-black/10"}`}>
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center gap-4">
        {/* Logo */}
        <div className="flex items-center cursor-pointer" onClick={() => navigate("/home")}>
          <img src="/thriftkart.png" alt="ThriftKart" className="h-[65px] w-auto object-contain" />
        </div>

        {showBack && (
          <button onClick={() => navigate(-1)} className={`ml-2 text-sm transition ${darkMode ? "text-gray-400 hover:text-white" : "text-gray-600 hover:text-gray-900"}`}>
            ← Back
          </button>
        )}

        <div className="flex items-center gap-3 ml-auto">
          {/* Dark mode toggle */}
          <button
            onClick={toggleDarkMode}
            className={`transition p-2 rounded-xl ${darkMode ? "text-gray-400 hover:text-white hover:bg-white/10" : "text-gray-600 hover:text-gray-900 hover:bg-black/5"}`}
            title={darkMode ? "Light Mode" : "Dark Mode"}
          >
            {darkMode ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>

          {/* Wishlist */}
          <button onClick={() => !user ? navigate("/login") : navigate("/wishlist")} className={`relative transition p-2 ${darkMode ? "text-gray-300 hover:text-white" : "text-gray-600 hover:text-gray-900"}`} title="Wishlist">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill={wishlist.length > 0 ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            {wishlist.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Cart */}
          <button onClick={() => !user ? navigate("/login") : navigate("/cart")} className={`relative transition p-2 ${darkMode ? "text-gray-300 hover:text-white" : "text-gray-600 hover:text-gray-900"}`} title="Cart">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {cart.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-teal-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                {cart.length}
              </span>
            )}
          </button>

          {/* Notifications → goes to /notifications (unified) */}
          {user && (
            <button
              onClick={() => navigate("/notifications")}
              className={`relative transition p-2 ${darkMode ? "text-gray-300 hover:text-white" : "text-gray-600 hover:text-gray-900"}`}
              title="Notifications"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {totalUnread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                  {totalUnread > 9 ? "9+" : totalUnread}
                </span>
              )}
            </button>
          )}

          {user ? (
            <>
              {/* Profile Dropdown */}
              <div className="relative">
                <button onClick={() => setProfileOpen(!profileOpen)} className={`flex items-center gap-2 transition ${darkMode ? "text-gray-300 hover:text-white" : "text-gray-600 hover:text-gray-900"}`}>
                  <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center text-white text-sm font-bold">
                    {user.name?.[0]?.toUpperCase() || "U"}
                  </div>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {profileOpen && (
                  <div className={`absolute right-0 top-12 w-52 rounded-2xl shadow-xl border py-2 z-50 ${darkMode ? "bg-gray-900 border-white/10 shadow-black/50" : "bg-white border-gray-100 shadow-gray-200"}`}>
                    <div className={`px-4 py-2 border-b ${darkMode ? "border-white/10" : "border-gray-100"}`}>
                      <p className="font-semibold text-gray-800 text-sm">{user.name}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </div>
                    {[
                      { label: "👤 My Profile", path: "/profile" },
                      { label: "📦 My Orders", path: "/orders" },
                      { label: "🏷️ My Listings", path: "/my-listings" },
                      { label: "💬 My Offers", path: "/offers" },
                      { label: "💬 Messages", path: "/inbox" },
                      { label: "⚙️ Settings", path: "/settings" },
                      { label: "❓ Help", path: "/help" },
                    ].map((item) => (
                      <button
                        key={item.path}
                        onClick={() => { navigate(item.path); setProfileOpen(false); }}
                        className={`w-full text-left px-4 py-2 text-sm transition ${darkMode ? "text-gray-300 hover:bg-white/5" : "text-gray-700 hover:bg-gray-50"}`}
                      >
                        {item.label}
                      </button>
                    ))}
                    {user?.role === "admin" && (
                      <button
                        onClick={() => { navigate("/admin"); setProfileOpen(false); }}
                        className={`w-full text-left px-4 py-2 text-sm font-bold transition ${darkMode ? "text-teal-400 hover:bg-white/5" : "text-teal-600 hover:bg-teal-50"}`}
                      >
                        🛠️ Admin Panel
                      </button>
                    )}
                    <div className="border-t border-gray-100 mt-1">
                      <button
                        onClick={() => { logout(); navigate("/home"); setProfileOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 transition"
                      >
                        🚪 Log Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <button
              onClick={() => navigate("/login")}
              className={`text-sm transition border px-4 py-1.5 rounded-xl ${darkMode ? "text-gray-300 hover:text-white border-white/20 hover:border-white/40" : "text-gray-600 hover:text-gray-900 border-black/20 hover:border-black/40"}`}
            >
              Login
            </button>
          )}

          <button
            onClick={() => navigate("/sell")}
            className="bg-teal-500 hover:bg-teal-400 text-white text-sm font-semibold px-4 py-2 rounded-xl transition"
          >
            + Sell
          </button>
        </div>
      </div>
    </nav>
  );
}