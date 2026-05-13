import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar({ showBack = false }) {
  const navigate = useNavigate();
  const { user, logout, cart, wishlist, darkMode, toggleDarkMode, notifications, unreadCount } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-xl border-b ${darkMode ? "bg-black/40 border-white/10" : "bg-white/60 border-black/10"}`}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/home")}>
          <img src="/thriftkart.png" alt="ThriftKart" className="h-8" />
          <span className={`font-bold text-lg tracking-tight ${darkMode ? "text-white" : "text-gray-900"}`}>ThriftKart</span>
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

          {/* Notifications */}
          {user && (
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)} className={`relative transition p-2 ${darkMode ? "text-gray-300 hover:text-white" : "text-gray-600 hover:text-gray-900"}`} title="Notifications">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className={`absolute right-0 top-12 w-72 rounded-2xl shadow-xl border py-2 z-50 ${darkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}>
                  <div className={`px-4 py-2 border-b font-semibold text-sm ${darkMode ? "border-gray-700 text-white" : "border-gray-100 text-gray-800"}`}>
                    Notifications
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications?.length > 0 ? (
                      notifications.map(n => (
                        <div 
                          key={n.id} 
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(`/chat?seller=${n.sender}&product=${n.product_id}`);
                          }}
                          className={`px-4 py-3 border-b cursor-pointer transition ${darkMode ? "border-gray-700 hover:bg-gray-700 text-gray-300" : "border-gray-50 hover:bg-gray-50 text-gray-600"}`}
                        >
                          <p className="text-sm font-medium">Message from {n.sender}</p>
                          <p className="text-xs truncate text-gray-400 mt-1">{n.text}</p>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-4 text-sm text-center text-gray-500">
                        No new messages
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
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
                  <div className="absolute right-0 top-12 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="font-semibold text-gray-800 text-sm">{user.name}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </div>
                    {[
                      { label: "👤 My Profile", path: "/profile" },
                      { label: "📦 My Orders", path: "/orders" },
                      { label: "🏷️ My Listings", path: "/my-listings" },
                      { label: "💬 My Offers", path: "/offers" },
                      { label: "⚙️ Settings", path: "/settings" },
                      { label: "❓ Help", path: "/help" },
                    ].map((item) => (
                      <button
                        key={item.path}
                        onClick={() => { navigate(item.path); setProfileOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                      >
                        {item.label}
                      </button>
                    ))}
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
