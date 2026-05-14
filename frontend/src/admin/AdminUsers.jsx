import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { Search, ShieldCheck, ShieldAlert, Mail, Phone, AlertTriangle } from "lucide-react";
import API from "../api/api";
import { toast } from "react-hot-toast";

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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">User Management</h1>
            <p className="text-sm text-gray-500">Monitor and moderate all platform participants</p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all"
            />
          </div>
        </div>

        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[32px] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-white/5">
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Trust Score</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Warnings</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Badge / Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Active</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Action</th>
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
                  users.map((user) => (
                    <tr key={user._id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500/20 to-indigo-500/20 flex items-center justify-center text-teal-600 font-bold">
                            {user.name?.[0]?.toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-sm">{user.name}</p>
                            <p className="text-xs text-gray-400">ID: {user._id?.slice(-6)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs text-gray-500"><Mail size={12} /> {user.email}</div>
                          {user.phone && <div className="flex items-center gap-2 text-xs text-gray-500"><Phone size={12} /> {user.phone}</div>}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-emerald-600 font-bold">👍 {user.trust_score || 0}</span>
                          <span className="text-rose-500 font-bold">👎 {user.untrusty_score || 0}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {(user.warning_count || 0) > 0
                          ? <span className="flex items-center gap-1 text-orange-500 font-bold text-xs"><AlertTriangle size={13} /> {user.warning_count}</span>
                          : <span className="text-gray-300 text-xs">—</span>}
                      </td>
                      <td className="px-6 py-4"><TrustBadge seller={user} /></td>
                      <td className="px-6 py-4">
                        {user.is_banned
                          ? <span className="flex items-center gap-1.5 text-rose-500 font-bold text-xs uppercase"><ShieldAlert size={14} /> Banned</span>
                          : <span className="flex items-center gap-1.5 text-emerald-500 font-bold text-xs uppercase"><ShieldCheck size={14} /> Active</span>}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleToggleBan(user)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${user.is_banned
                              ? "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white"
                              : "bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white"
                            }`}
                        >
                          {user.is_banned ? "Unban" : "Ban"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}