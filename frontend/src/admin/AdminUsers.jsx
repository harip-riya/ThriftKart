import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { Search, ShieldCheck, ShieldAlert, Mail, Phone, AlertTriangle } from "lucide-react";
import API from "../api/api";
import { toast } from "react-hot-toast";
import { motion } from "framer-motion";

function TrustBadge({ seller }) {
  if (seller.is_banned)
    return <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">🚫 Banned</span>;
  if (seller.trusted_badge)
    return <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200">🏅 Trusted</span>;
  if (seller.pending_action === "badge")
    return <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-600 border border-purple-200">⏳ Badge Pending</span>;
  if (seller.pending_action === "warn")
    return <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200">⚠️ Warn Pending</span>;
  if (seller.pending_action === "ban")
    return <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 animate-pulse">🚫 Ban Pending</span>;
  return <span className="text-gray-300 text-xs">—</span>;
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await API.get("/admin/users", { params: { search } });
      setUsers(res.data);
    } catch {
      toast.error("Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delay = setTimeout(() => fetchUsers(), 500);
    return () => clearTimeout(delay);
  }, [search]);

  const handleToggleBan = async (user) => {
    if (!window.confirm(user.is_banned ? `Unban ${user.name}?` : `Ban ${user.name} permanently?`)) return;
    try {
      const endpoint = user.is_banned ? `/admin/users/${user._id}/unban` : `/admin/users/${user._id}/ban`;
      await API.put(endpoint);
      toast.success(user.is_banned ? "Unbanned" : "Banned");
      fetchUsers();
    } catch { toast.error("Action failed"); }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-3xl font-black tracking-tight mb-2">User Management</h1>
            <p className="text-sm text-gray-500 font-medium">Monitor and moderate all platform participants</p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            className="relative w-full md:w-96 group"
          >
            <div className="absolute inset-0 bg-teal-500/5 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-teal-500 transition-colors" size={20} />
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-white/5 backdrop-blur-xl focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all font-medium text-sm"
            />
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 rounded-[2.5rem] overflow-hidden shadow-sm"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/10 bg-white/50 dark:bg-white/5">
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">User</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Contact</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Trust Score</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Warnings</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Badge / Status</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Active</th>
                  <th className="px-8 py-5 text-[10px] font-black text-gray-500 uppercase tracking-[0.15em]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-white/10">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                        <span>Loading user data...</span>
                      </div>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr><td colSpan="7" className="px-6 py-12 text-center text-gray-500">No users found.</td></tr>
                ) : (
                  users.map((user, i) => (
                    <tr key={user._id} className="hover:bg-white/40 dark:hover:bg-white/5 transition-colors group/row">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500/10 to-indigo-500/10 flex items-center justify-center text-teal-500 font-black text-lg shadow-inner group-hover/row:scale-110 transition-transform duration-300">
                            {user.name?.[0]?.toUpperCase()}
                          </div>
                          <div>
                            <p className="font-black text-sm tracking-tight">{user.name}</p>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">ID: {user._id?.slice(-6)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-medium text-gray-500"><Mail size={14} className="text-gray-400" /> {user.email}</div>
                          {user.phone && <div className="flex items-center gap-2 text-xs font-medium text-gray-500"><Phone size={14} className="text-gray-400" /> {user.phone}</div>}
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-black text-emerald-500 uppercase tracking-wider mb-0.5">Trusty</span>
                            <span className="text-sm font-black tracking-tight">{user.trust_score || 0}</span>
                          </div>
                          <div className="w-px h-6 bg-white/10" />
                          <div className="flex flex-col">
                            <span className="text-[10px] font-black text-rose-500 uppercase tracking-wider mb-0.5">Untrusty</span>
                            <span className="text-sm font-black tracking-tight">{user.untrusty_score || 0}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        {(user.warning_count || 0) > 0
                          ? <span className="flex items-center gap-1.5 text-orange-500 font-black text-sm"><AlertTriangle size={15} /> {user.warning_count}</span>
                          : <span className="text-gray-400 text-[10px] font-black uppercase tracking-widest">None</span>}
                      </td>
                      <td className="px-8 py-5"><TrustBadge seller={user} /></td>
                      <td className="px-8 py-5">
                        {user.is_banned
                          ? <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 text-rose-500 font-black text-[10px] uppercase tracking-widest border border-rose-500/20"><ShieldAlert size={12} /> Banned</span>
                          : <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 font-black text-[10px] uppercase tracking-widest border border-emerald-500/20"><ShieldCheck size={12} /> Active</span>}
                      </td>
                      <td className="px-8 py-5">
                        <button
                          onClick={() => handleToggleBan(user)}
                          className={`px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${user.is_banned
                            ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 hover:scale-105 active:scale-95"
                            : "bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500 hover:text-white hover:shadow-lg hover:shadow-rose-500/20 active:scale-95"
                            }`}
                        >
                          {user.is_banned ? "Restore" : "Restrict"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </AdminLayout>
  );
}