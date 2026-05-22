import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LayoutDashboard, Users, ShoppingBag, ShieldAlert, LogOut, Menu, X, Sun, Moon, Bell } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { darkMode, toggleDarkMode } = useAuth();
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [notifSummary, setNotifSummary] = useState(null);

  useEffect(() => {
    const adminToken = localStorage.getItem("adminToken");
    if (!adminToken) navigate("/admin/login");
  }, [navigate]);

  // Poll notification summary every 30s
  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await API.get("/admin/notifications/summary");
        setNotifSummary(res.data);
      } catch { /* silent */ }
    };
    fetchSummary();
    const interval = setInterval(fetchSummary, 30000);
    return () => clearInterval(interval);
  }, []);

  const menuItems = [
    { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
    { name: "Users & Sellers", path: "/admin/users", icon: Users },
    { name: "Products", path: "/admin/products", icon: ShoppingBag },
    { name: "Safety & Reports", path: "/admin/reports", icon: ShieldAlert },
  ];

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    navigate("/admin/login");
  };

  return (
    <div className={`min-h-screen flex ${darkMode ? "text-white" : "text-gray-900"}`}>
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transition-transform duration-300 transform ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"
          } ${darkMode ? "bg-gray-900/40 backdrop-blur-2xl border-r border-white/10" : "bg-white/70 backdrop-blur-2xl border-r border-gray-200"}`}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-gradient-to-br from-teal-400 to-indigo-500 rounded-xl flex items-center justify-center font-bold text-white shadow-lg shadow-teal-500/20">T</div>
              <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-teal-400 to-indigo-500">Admin Central</span>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-500 hover:text-gray-700 dark:hover:text-white transition-colors">
              <X size={20} />
            </button>
          </div>

          <nav className="flex-1 px-4 space-y-2 mt-4">
            {menuItems.map((item) => {
              const isReports = item.path === "/admin/reports";
              const reportsCount = notifSummary?.total || 0;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group ${location.pathname === item.path
                      ? "bg-gradient-to-r from-teal-500 to-indigo-600 text-white shadow-lg shadow-teal-500/25 scale-[1.02]"
                      : darkMode
                        ? "text-gray-400 hover:bg-white/5 hover:text-white"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                >
                  <item.icon size={20} className={location.pathname === item.path ? "text-white" : "group-hover:scale-110 transition-transform"} />
                  <span className="font-semibold text-sm flex-1">{item.name}</span>
                  {isReports && reportsCount > 0 && (
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${location.pathname === item.path
                        ? "bg-white/20 text-white"
                        : "bg-rose-500 text-white animate-pulse"
                      }`}>
                      {reportsCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="p-6 border-t border-white/5">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-4 py-3 text-red-400 hover:bg-red-400/10 rounded-2xl transition-all duration-300 group"
            >
              <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
              <span className="font-semibold text-sm">Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-300 ${isSidebarOpen ? "lg:ml-64" : ""}`}>
        <header className={`sticky top-0 z-30 h-20 flex items-center justify-between px-8 border-b backdrop-blur-xl ${darkMode ? "bg-gray-900/20 border-white/10" : "bg-white/40 border-gray-200"
          }`}>
          <div className="flex items-center gap-6">
            {!isSidebarOpen && (
              <button onClick={() => setSidebarOpen(true)} className={`p-2.5 rounded-xl transition-all ${darkMode ? "bg-white/5 hover:bg-white/10 text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-700"}`}>
                <Menu size={22} />
              </button>
            )}
            <div>
              <h2 className="font-bold text-xl tracking-tight">{menuItems.find(i => i.path === location.pathname)?.name || "Dashboard"}</h2>
              <p className="text-[10px] uppercase tracking-widest font-bold text-teal-500/80 mt-0.5">Control Panel</p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => navigate("/admin/reports")}
                title={notifSummary?.label || "No pending items"}
                className={`relative p-2.5 rounded-2xl transition-all duration-300 shadow-sm ${darkMode ? "bg-white/5 hover:bg-white/10 hover:scale-110" : "bg-white hover:bg-gray-100 border border-gray-100 hover:scale-110"
                  }`}
              >
                <Bell size={20} className={notifSummary?.total > 0 ? "text-orange-400" : "text-gray-500"} />
                {notifSummary?.total > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-lg shadow-rose-500/30 animate-pulse">
                    {notifSummary.total > 9 ? "9+" : notifSummary.total}
                  </span>
                )}
              </button>

              {/* Tooltip on hover */}
              {notifSummary?.total > 0 && (
                <div className="absolute right-0 top-full mt-2 w-56 opacity-0 group-hover:opacity-100 pointer-events-none">
                  <div className={`rounded-2xl px-4 py-3 text-xs shadow-xl border ${darkMode ? "bg-gray-900 border-white/10 text-gray-200" : "bg-white border-gray-100 text-gray-700"}`}>
                    <p className="font-black mb-1">{notifSummary.label}</p>
                    {notifSummary.pending_actions > 0 && <p className="text-[10px] text-gray-400">· {notifSummary.pending_actions} moderation action{notifSummary.pending_actions !== 1 ? "s" : ""}</p>}
                    {notifSummary.flagged_listings > 0 && <p className="text-[10px] text-orange-400">· {notifSummary.flagged_listings} condition flag{notifSummary.flagged_listings !== 1 ? "s" : ""}</p>}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={toggleDarkMode}
              className={`p-2.5 rounded-2xl transition-all duration-300 shadow-sm ${darkMode ? "bg-white/5 text-yellow-400 hover:bg-white/10 hover:scale-110" : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-100 hover:scale-110"
                }`}
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <div className="flex items-center gap-4 pl-5 border-l border-white/10">
              <div className="text-right hidden md:block">
                <p className="text-sm font-bold tracking-tight">ThriftKart Admin</p>
                <p className="text-[10px] font-bold text-gray-500 uppercase">Super Admin</p>
              </div>
              <div className="w-11 h-11 rounded-[14px] bg-gradient-to-tr from-teal-400 via-emerald-400 to-indigo-500 flex items-center justify-center text-white font-bold shadow-lg shadow-teal-500/20 relative group cursor-pointer">
                <div className="absolute inset-0 rounded-[14px] bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                A
              </div>
            </div>
          </div>
        </header>

        <div className="p-8 max-w-[1600px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}