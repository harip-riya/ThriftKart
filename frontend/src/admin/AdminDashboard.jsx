import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { Users, ShoppingBag, ShieldAlert, TrendingUp, UserCheck, UserMinus } from "lucide-react";
import API from "../api/api";
import { motion } from "framer-motion";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalSellers: 0,
    totalProducts: 0,
    totalBanned: 0,
    totalReported: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await API.get("/admin/stats");
        setStats(res.data);
      } catch (err) {
        console.error("Error fetching stats", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const statCards = [
    { label: "Total Users", value: stats.totalUsers, icon: Users, color: "bg-blue-500", trend: "+12%" },
    { label: "Active Sellers", value: stats.totalSellers, icon: UserCheck, color: "bg-emerald-500", trend: "+5%" },
    { label: "Total Products", value: stats.totalProducts, icon: ShoppingBag, color: "bg-indigo-500", trend: "+18%" },
    { label: "Reported Sellers", value: stats.totalReported, icon: ShieldAlert, color: "bg-orange-500", trend: "Review needed" },
    { label: "Banned Sellers", value: stats.totalBanned, icon: UserMinus, color: "bg-rose-500", trend: "0.5% of total" },
  ];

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
                <div className={`${stat.color} w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-${stat.color.split('-')[1]}-500/20`}>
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

          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 p-6 rounded-[32px] h-[400px]">
            <h3 className="font-bold text-lg mb-4">Recent System Logs</h3>
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-2xl hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                  <div className="w-2 h-2 mt-2 bg-teal-500 rounded-full" />
                  <div>
                    <p className="text-sm font-medium">New seller registered: User #{Math.floor(Math.random()*1000)}</p>
                    <p className="text-[10px] text-gray-500 uppercase mt-0.5">2 minutes ago</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
