import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import {
  Users, ShoppingBag, ShieldAlert, UserCheck, UserMinus,
  Clock, Wifi
} from "lucide-react";
import API from "../api/api";
import { motion } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    total_users: 0,
    total_sellers: 0,
    total_products: 0,
    total_banned: 0,
    total_reported: 0,
  });
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);

  // 24-hour growth chart
  const [growthData, setGrowthData] = useState({
    chartData: [],
    totalUsers: 0,
    totalProducts: 0,
    soldProducts: 0,
  });

  // Live login stats (no recent logins feed — just counters)
  const [loginStats, setLoginStats] = useState({
    total24h: 0,
    uniqueUsers: 0,
    peakHour: "—",
  });

  // ── Fetch all dashboard data ──────────────────────────────────────
  const fetchAll = async () => {
    try {
      const [statsRes, logsRes] = await Promise.all([
        API.get("/admin/stats"),
        API.get("/admin/logs"),
      ]);
      setStats(statsRes.data);
      setLogs(logsRes.data);
    } catch (err) {
      console.error("Error fetching stats/logs", err);
    } finally {
      setLoading(false);
    }
  };

  // ── Fetch 24h growth chart (users + products + logins) ───────────
  const fetchGrowth24h = async () => {
    setChartLoading(true);
    try {
      const [growthRes, loginRes] = await Promise.all([
        API.get("/admin/growth/24h"),
        API.get("/admin/logins/live"),
      ]);
      const g = growthRes.data;
      const loginData = loginRes.data;

      // Build hourly login buckets from recent_logins
      // Backend labels are like "9h", "14h" (no leading zero).
      // Must parse created_at as UTC (append Z if missing).
      const loginBuckets = {};
      (loginData.recent_logins ?? []).forEach((l) => {
        const normalized = l.created_at.endsWith("Z") || l.created_at.includes("+")
          ? l.created_at : l.created_at + "Z";
        const h = new Date(normalized).getUTCHours() + "h"; // "9h", "14h" — matches backend
        loginBuckets[h] = (loginBuckets[h] ?? 0) + 1;
      });

      const chartData = g.labels.map((label, i) => ({
        name: label,
        users: g.users[i] ?? 0,
        products: g.products[i] ?? 0,
        logins: loginBuckets[label] ?? 0,
      }));

      setGrowthData({
        chartData,
        totalUsers: g.users.reduce((a, b) => a + b, 0),
        totalProducts: g.products.reduce((a, b) => a + b, 0),
        soldProducts: g.sold_24h ?? 0,
      });
    } catch (err) {
      console.error("Error fetching 24h growth", err);
    } finally {
      setChartLoading(false);
    }
  };

  // ── Fetch live login stats ────────────────────────────────────────
  const fetchLoginStats = async () => {
    try {
      const res = await API.get("/admin/logins/live");
      const data = res.data;
      setLoginStats({
        total24h: data.total_24h ?? 0,
        uniqueUsers: data.unique_users ?? 0,
        peakHour: data.peak_hour ?? "—",
      });
    } catch (err) {
      console.error("Error fetching login stats", err);
    }
  };

  useEffect(() => {
    fetchAll();
    fetchGrowth24h();
    fetchLoginStats();

    // Refresh logs every 10s for real-time feel
    const logsInterval = setInterval(() => {
      API.get("/admin/logs").then((res) => setLogs(res.data)).catch(() => { });
    }, 10000);

    // Refresh login stats every 15s
    const loginInterval = setInterval(fetchLoginStats, 15000);

    // Refresh growth chart every 5 min
    const growthInterval = setInterval(fetchGrowth24h, 300000);

    return () => {
      clearInterval(logsInterval);
      clearInterval(loginInterval);
      clearInterval(growthInterval);
    };
  }, []);

  // ── Stat cards ────────────────────────────────────────────────────
  const statCards = [
    { label: "Total Users", value: stats.total_users, icon: Users, color: "bg-blue-500" },
    { label: "Active Sellers", value: stats.total_sellers, icon: UserCheck, color: "bg-emerald-500" },
    { label: "Total Products", value: stats.total_products, icon: ShoppingBag, color: "bg-indigo-500" },
    { label: "Reported Sellers", value: stats.total_reported, icon: ShieldAlert, color: "bg-orange-500" },
    { label: "Banned Sellers", value: stats.total_banned, icon: UserMinus, color: "bg-rose-500" },
  ];

  // ── Helpers ───────────────────────────────────────────────────────
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-black/8 rounded-2xl shadow-lg px-4 py-3 text-sm">
          <p className="font-black text-gray-700 mb-1">{label}</p>
          {payload.map((p) => (
            <p key={p.dataKey} style={{ color: p.color }} className="font-semibold">
              {p.name}: {p.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const timeAgo = (dateStr) => {
    // Backend returns datetime.utcnow().isoformat() — no timezone suffix.
    // Appending "Z" forces the browser to parse it as UTC, not local time.
    const normalized = dateStr.endsWith("Z") || dateStr.includes("+") ? dateStr : dateStr + "Z";
    const diff = Math.floor((new Date() - new Date(normalized)) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  // ── Render ────────────────────────────────────────────────────────
  return (
    <AdminLayout>
      <div className="space-y-10">

        {/* Header */}
        <div className="flex items-center justify-between">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-3xl font-black tracking-tight mb-2">Platform Overview</h1>
            <p className="text-sm text-gray-500 font-medium">Real-time performance analytics & system status</p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex gap-2"
          >
            <span className="px-4 py-2 bg-teal-500/10 text-teal-500 text-[10px] font-black uppercase tracking-widest rounded-2xl border border-teal-500/20 flex items-center gap-2 shadow-sm">
              <span className="w-2 h-2 bg-teal-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(20,184,166,0.6)]" />
              System Online
            </span>
          </motion.div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {statCards.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              whileHover={{ y: -5, transition: { duration: 0.2 } }}
              className="relative group cursor-default"
            >
              <div
                className={`absolute inset-0 bg-gradient-to-br ${stat.color.replace("bg-", "from-")}/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-[2.5rem] blur-xl`}
              />
              <div className="relative bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 p-7 rounded-[2.5rem] shadow-sm overflow-hidden h-full">
                <div className="flex items-center justify-between mb-6">
                  <div className={`${stat.color} w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                    <stat.icon size={28} />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">{stat.label}</p>
                  <p className="text-3xl font-black tracking-tight">
                    {loading ? "..." : stat.value.toLocaleString()}
                  </p>
                </div>
                <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.06] transition-opacity">
                  <stat.icon size={120} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Chart + Logs row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* 24h Growth Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="lg:col-span-7 bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 p-8 rounded-[3rem] flex flex-col relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1 flex items-center gap-2">
                  <Clock size={10} />
                  Last 24 hours · hourly
                </p>
                <h3 className="font-black text-xl tracking-tight">Growth Analytics</h3>
              </div>
              <div className="flex gap-5 text-xs text-gray-400 font-medium">
                <span className="flex items-center gap-2">
                  <span className="w-5 h-0.5 bg-[#0F6E56] inline-block rounded" />
                  New users
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-5 border-t-2 border-dashed border-[#5DCAA5] inline-block" />
                  Products listed
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-5 border-t-2 border-dashed border-[#6366f1] inline-block" />
                  Logins
                </span>
              </div>
            </div>

            {/* Metric mini-cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {[
                { label: "new users (24h)", value: growthData.totalUsers, color: "text-gray-800 dark:text-white" },
                { label: "new products (24h)", value: growthData.totalProducts, color: "text-gray-800 dark:text-white" },
                { label: "products sold (24h)", value: growthData.soldProducts, color: "text-[#0F6E56]" },
                { label: "logins (24h)", value: loginStats.total24h, color: "text-indigo-500", live: true },
              ].map((m) => (
                <div key={m.label} className="bg-black/5 dark:bg-white/5 rounded-2xl p-4">
                  <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1 flex items-center gap-1">
                    {m.label}
                    {m.live && <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse inline-block" />}
                  </p>
                  <p className={`text-2xl font-black tracking-tight ${m.color}`}>
                    {chartLoading ? "…" : m.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Chart */}
            <div className="relative flex-1 min-h-[200px]">
              {chartLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthData.chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <defs>
                      <linearGradient id="usersGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0F6E56" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#0F6E56" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="productsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#5DCAA5" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#5DCAA5" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="loginsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#888780", fontSize: 11, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                      interval={2}
                    />
                    <YAxis
                      tick={{ fill: "#888780", fontSize: 11, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="users"
                      name="New users"
                      stroke="#0F6E56"
                      strokeWidth={2}
                      fill="url(#usersGrad)"
                      dot={{ fill: "#0F6E56", r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="products"
                      name="Products listed"
                      stroke="#5DCAA5"
                      strokeWidth={2}
                      strokeDasharray="6 3"
                      fill="url(#productsGrad)"
                      dot={{ fill: "#5DCAA5", r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="logins"
                      name="Logins"
                      stroke="#6366f1"
                      strokeWidth={2}
                      strokeDasharray="6 3"
                      fill="url(#loginsGrad)"
                      dot={{ fill: "#6366f1", r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </motion.div>

          {/* System Logs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="lg:col-span-5 bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 p-8 rounded-[3rem] h-[450px] flex flex-col relative overflow-hidden group"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-black text-xl tracking-tight">System Logs</h3>
              <button className="text-[10px] font-black uppercase tracking-widest text-teal-500 hover:text-indigo-500 transition-colors">
                View All
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto flex-1 pr-2 scrollbar-hide">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin shadow-[0_0_15px_rgba(20,184,166,0.2)]" />
                </div>
              ) : logs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center opacity-60">
                  <div className="w-16 h-16 bg-gray-500/10 rounded-full flex items-center justify-center mb-4 text-gray-400">
                    <ShieldAlert size={32} />
                  </div>
                  <p className="text-sm font-bold">No activity logged yet</p>
                  <p className="text-xs text-gray-400 mt-1">Real-time system events will appear here</p>
                </div>
              ) : (
                logs.map((log, i) => (
                  <motion.div
                    key={log._id || i}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.8 + i * 0.05 }}
                    className="flex items-center gap-4 p-4 rounded-3xl hover:bg-white/50 dark:hover:bg-white/5 border border-transparent hover:border-white/20 transition-all group/item"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-teal-500/10 text-teal-500 flex items-center justify-center flex-shrink-0 group-hover/item:scale-110 transition-transform">
                      <div className="w-2 h-2 bg-teal-500 rounded-full" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate group-hover/item:text-teal-500 transition-colors">
                        {log.message}
                      </p>
                      <p className="text-[9px] text-gray-500 font-black uppercase tracking-widest mt-1 flex items-center gap-2">
                        <span className="w-1 h-1 bg-gray-400 rounded-full" />
                        {timeAgo(log.created_at)}
                      </p>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-white/40 dark:from-gray-900/40 to-transparent pointer-events-none rounded-b-[3rem]" />
          </motion.div>
        </div>

      </div>
    </AdminLayout>
  );
}