import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { Users, ShoppingBag, ShieldAlert, TrendingUp, UserCheck, UserMinus } from "lucide-react";
import API from "../api/api";
import { motion } from "framer-motion";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    total_users: 0,
    total_sellers: 0,
    total_products: 0,
    total_banned: 0,
    total_reported: 0
  });
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, logsRes] = await Promise.all([
          API.get("/admin/stats"),
          API.get("/admin/logs")
        ]);
        setStats(statsRes.data);
        setLogs(logsRes.data);
      } catch (err) {
        console.error("Error fetching dashboard data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Auto-refresh logs every 30 seconds
    const interval = setInterval(() => {
      API.get("/admin/logs").then(res => setLogs(res.data));
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const statCards = [
    { label: "Total Users", value: stats.total_users, icon: Users, color: "bg-blue-500", trend: "+12%" },
    { label: "Active Sellers", value: stats.total_sellers, icon: UserCheck, color: "bg-emerald-500", trend: "+5%" },
    { label: "Total Products", value: stats.total_products, icon: ShoppingBag, color: "bg-indigo-500", trend: "+18%" },
    { label: "Reported Sellers", value: stats.total_reported, icon: ShieldAlert, color: "bg-orange-500", trend: "Review needed" },
    { label: "Banned Sellers", value: stats.total_banned, icon: UserMinus, color: "bg-rose-500", trend: "0.5% of total" },
  ];

  const timeAgo = (dateStr) => {
    const diff = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-1">Platform Overview</h1>
            <p className="text-sm text-gray-500">Real-time stats from across ThriftKart</p>
          </div>
          <div className="flex gap-2">
            <span className="px-3 py-1 bg-teal-500/10 text-teal-500 text-xs font-bold rounded-full border border-teal-500/20 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-ping" />
              Live Updates
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {statCards.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white dark:bg-white/5 dark:backdrop-blur-xl border border-gray-200 dark:border-white/10 p-6 rounded-[24px] shadow-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${stat.color} w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg`}>
                  <stat.icon size={24} />
                </div>
                <span className="text-[10px] font-bold text-teal-500 uppercase tracking-wider">{stat.trend}</span>
              </div>
              <p className="text-sm text-gray-500 font-medium mb-1">{stat.label}</p>
              <p className="text-3xl font-bold">{loading ? "..." : stat.value.toLocaleString()}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 p-6 rounded-[32px] h-[400px] flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-indigo-500/10 text-indigo-500 rounded-full flex items-center justify-center mb-4">
              <TrendingUp size={32} />
            </div>
            <h3 className="font-bold text-lg mb-2">Growth Analytics</h3>
            <p className="text-sm text-gray-500 max-w-xs">Detailed charts and trend analysis will appear here as more data is collected.</p>
          </div>

          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 p-6 rounded-[32px] h-[400px] flex flex-col">
            <h3 className="font-bold text-lg mb-4">Recent System Logs</h3>
            <div className="space-y-2 overflow-y-auto flex-1 pr-1">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-6 h-6 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : logs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <p className="text-sm text-gray-500">No activity logged yet.</p>
                  <p className="text-xs text-gray-400 mt-1">Actions like bans, deletions and reports will appear here.</p>
                </div>
              ) : (
                logs.map((log) => (
                  <div key={log._id} className="flex items-start gap-3 p-3 rounded-2xl hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                    <div className="w-2 h-2 mt-2 bg-teal-500 rounded-full flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium">{log.message}</p>
                      <p className="text-[10px] text-gray-500 uppercase mt-0.5">{timeAgo(log.created_at)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout >
  );
}