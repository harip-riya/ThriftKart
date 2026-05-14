import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { Users, ShoppingBag, ShieldAlert, TrendingUp, UserCheck, UserMinus } from "lucide-react";
import API from "../api/api";
import { motion } from "framer-motion";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
} from "chart.js";

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip);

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
  const [growthData, setGrowthData] = useState({
    labels: [],
    users: [],
    products: [],
    totalUsers: 0,
    totalProducts: 0,
    userGrowth: "—",
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, logsRes, growthRes] = await Promise.all([
          API.get("/admin/stats"),
          API.get("/admin/logs"),
          API.get("/admin/growth"),
        ]);
        setStats(statsRes.data);
        setLogs(logsRes.data);

        const g = growthRes.data;
        const lastU = g.users.at(-1);
        const firstU = g.users[0];
        setGrowthData({
          labels: g.labels,
          users: g.users,
          products: g.products,
          totalUsers: g.users.reduce((a, b) => a + b, 0).toLocaleString(),
          totalProducts: g.products.reduce((a, b) => a + b, 0).toLocaleString(),
          userGrowth: firstU
            ? `+${Math.round(((lastU - firstU) / firstU) * 100)}%`
            : "—",
        });
      } catch (err) {
        console.error("Error fetching dashboard data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    const interval = setInterval(() => {
      API.get("/admin/logs").then((res) => setLogs(res.data));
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

  const chartData = {
    labels: growthData.labels,
    datasets: [
      {
        label: "New users",
        data: growthData.users,
        borderColor: "#0F6E56",
        backgroundColor: "rgba(15,110,86,0.08)",
        borderWidth: 2,
        pointBackgroundColor: "#0F6E56",
        pointRadius: 4,
        pointHoverRadius: 6,
        fill: true,
        tension: 0.4,
      },
      {
        label: "Products listed",
        data: growthData.products,
        borderColor: "#5DCAA5",
        backgroundColor: "rgba(93,202,165,0.06)",
        borderWidth: 2,
        borderDash: [6, 3],
        pointBackgroundColor: "#5DCAA5",
        pointRadius: 4,
        pointHoverRadius: 6,
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#fff",
        borderColor: "rgba(0,0,0,0.08)",
        borderWidth: 1,
        titleColor: "#2C2C2A",
        bodyColor: "#5F5E5A",
        padding: 10,
        callbacks: {
          label: (ctx) => " " + ctx.dataset.label + ": " + ctx.parsed.y,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: "#888780", font: { size: 12 }, autoSkip: false },
        border: { display: false },
      },
      y: {
        grid: { color: "rgba(0,0,0,0.05)" },
        ticks: { color: "#888780", font: { size: 12 } },
        border: { display: false },
      },
    },
  };

  const timeAgo = (dateStr) => {
    const diff = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <AdminLayout>
      <div className="space-y-10">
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

        {/* Stat cards */}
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
                  <div
                    className={`${stat.color} w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-300`}
                  >
                    <stat.icon size={28} />
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] font-black text-teal-500 uppercase tracking-widest">{stat.trend}</span>
                    <div className="h-1 w-8 bg-teal-500/20 rounded-full mt-1 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: "100%" }}
                        transition={{ duration: 1, delay: 0.5 + i * 0.1 }}
                        className="h-full bg-teal-500"
                      />
                    </div>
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Growth Analytics */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="lg:col-span-7 bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 p-8 rounded-[3rem] flex flex-col relative overflow-hidden"
          >
            {/* Chart header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1">platform growth</p>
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
              </div>
            </div>

            {/* Metric cards */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {[
                { label: "total users", value: growthData.totalUsers, color: "text-gray-800 dark:text-white" },
                { label: "total products", value: growthData.totalProducts, color: "text-gray-800 dark:text-white" },
                { label: "user growth", value: growthData.userGrowth, color: "text-[#0F6E56]" },
              ].map((m) => (
                <div key={m.label} className="bg-black/5 dark:bg-white/5 rounded-2xl p-4">
                  <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1">{m.label}</p>
                  <p className={`text-2xl font-black tracking-tight ${m.color}`}>
                    {loading ? "…" : m.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Chart */}
            <div className="relative flex-1 min-h-[200px]">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <Line data={chartData} options={chartOptions} />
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