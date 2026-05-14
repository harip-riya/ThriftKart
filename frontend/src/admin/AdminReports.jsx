import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { ShieldAlert, Award, AlertTriangle, Ban, CheckCircle, X, RefreshCw } from "lucide-react";
import API from "../api/api";
import { toast } from "react-hot-toast";
import { motion } from "framer-motion";

const actionMeta = {
  badge: {
    label: "Badge Request",
    sublabel: "Seller reached 5+ trustworthy votes",
    icon: Award,
    color: "bg-indigo-500",
    badgeClass: "bg-indigo-50 text-indigo-600 border border-indigo-200",
    approveLabel: "Grant Badge",
    rejectLabel: "Reject",
    approveEndpoint: (id) => `/admin/users/${id}/approve-badge`,
    rejectEndpoint: (id) => `/admin/users/${id}/reject-badge`,
    approveStyle: "bg-indigo-500 hover:bg-indigo-600 text-white",
    rejectStyle: "border border-gray-200 text-gray-500 hover:bg-gray-50",
  },
  warn: {
    label: "Warning Request",
    sublabel: "Seller received multiple untrustworthy votes",
    icon: AlertTriangle,
    color: "bg-orange-500",
    badgeClass: "bg-orange-50 text-orange-600 border border-orange-200",
    approveLabel: "Issue Warning",
    rejectLabel: "Dismiss",
    approveEndpoint: (id) => `/admin/users/${id}/approve-warn`,
    rejectEndpoint: (id) => `/admin/users/${id}/dismiss-action`,
    approveStyle: "bg-orange-500 hover:bg-orange-600 text-white",
    rejectStyle: "border border-gray-200 text-gray-500 hover:bg-gray-50",
  },
  ban: {
    label: "Ban Request",
    sublabel: "Seller hit ban threshold from untrustworthy votes",
    icon: Ban,
    color: "bg-rose-600",
    badgeClass: "bg-rose-50 text-rose-600 border border-rose-200",
    approveLabel: "Ban Seller",
    rejectLabel: "Dismiss",
    approveEndpoint: (id) => `/admin/users/${id}/approve-ban`,
    rejectEndpoint: (id) => `/admin/users/${id}/dismiss-action`,
    approveStyle: "bg-rose-600 hover:bg-rose-700 text-white",
    rejectStyle: "border border-gray-200 text-gray-500 hover:bg-gray-50",
  },
};

function PendingActionCard({ seller, onRefresh }) {
  const meta = actionMeta[seller.pending_action];
  if (!meta) return null;
  const Icon = meta.icon;
  const [loading, setLoading] = useState(false);

  const handle = async (endpoint, successMsg) => {
    setLoading(true);
    try {
      await API.put(endpoint);
      toast.success(successMsg);
      onRefresh();
    } catch {
      toast.error("Action failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 p-7 rounded-[2.5rem] flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-lg transition-all group"
    >
      <div className="flex items-center gap-6">
        <div className={`w-16 h-16 ${meta.color} rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-500 flex-shrink-0`}>
          <Icon size={30} />
        </div>
        <div>
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <p className="font-black text-lg tracking-tight">{seller.name}</p>
            <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${meta.badgeClass.replace('bg-', 'bg-')}`}>{meta.label}</span>
            {seller.trusted_badge && (
              <span className="text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">🏅 Trusted Seller</span>
            )}
          </div>
          <p className="text-xs text-gray-500 font-medium">{seller.email}</p>
          <p className="text-xs text-teal-500 font-bold mt-1 uppercase tracking-wider">{meta.sublabel}</p>
          <div className="flex gap-4 mt-3">
            <div className="flex flex-col">
              <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mb-0.5">Trusty</span>
              <span className="text-sm font-black tracking-tight">{seller.trust_score || 0}</span>
            </div>
            <div className="w-px h-6 bg-white/10" />
            <div className="flex flex-col">
              <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest mb-0.5">Untrusty</span>
              <span className="text-sm font-black tracking-tight">{seller.untrusty_score || 0}</span>
            </div>
            {(seller.warning_count || 0) > 0 && (
              <>
                <div className="w-px h-6 bg-white/10" />
                <div className="flex flex-col">
                  <span className="text-[9px] font-black text-orange-500 uppercase tracking-widest mb-0.5">Warnings</span>
                  <span className="text-sm font-black tracking-tight">{seller.warning_count}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-3 flex-shrink-0">
        <button
          disabled={loading}
          onClick={() => handle(meta.rejectEndpoint(seller._id), "Action dismissed")}
          className={`px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 border border-white/10 bg-white/20 hover:bg-white/40 dark:bg-white/5 dark:hover:bg-white/10`}
        >
          <span className="flex items-center gap-2 group-hover:scale-105 transition-transform"><X size={14} /> {meta.rejectLabel}</span>
        </button>
        <button
          disabled={loading}
          onClick={() => handle(meta.approveEndpoint(seller._id), meta.approveLabel + " successful!")}
          className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 shadow-lg ${meta.approveStyle} shadow-${meta.color.split('-')[1]}-500/20`}
        >
          <span className="flex items-center gap-2 group-hover:scale-105 transition-transform"><CheckCircle size={14} /> {meta.approveLabel}</span>
        </button>
      </div>
    </motion.div>
  );
}

export default function AdminReports() {
  const [pendingActions, setPendingActions] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [pendingRes, reportsRes] = await Promise.all([
        API.get("/admin/pending-actions"),
        API.get("/admin/reports"),
      ]);
      setPendingActions(pendingRes.data);
      setReports(reportsRes.data.filter((r) => !r.pending_action));
    } catch {
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleBanAction = async (seller, action) => {
    if (!window.confirm(`${action === "ban" ? "Ban" : "Clear reports for"} ${seller.name}?`)) return;
    try {
      const endpoint = action === "ban" ? `/admin/users/${seller._id}/ban` : `/admin/users/${seller._id}/clear-reports`;
      await API.put(endpoint);
      toast.success(action === "ban" ? "Banned" : "Reports cleared");
      fetchAll();
    } catch { toast.error("Action failed"); }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3">
              Safety & Moderation
              {pendingActions.length > 0 && (
                <span className="bg-rose-500 text-white text-[10px] px-3 py-1 rounded-full shadow-lg shadow-rose-500/30 animate-pulse">{pendingActions.length} PENDING</span>
              )}
            </h1>
            <p className="text-sm text-gray-500 font-medium">Review pending badge requests, warnings, and bans</p>
          </motion.div>
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            onClick={fetchAll}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/40 dark:bg-white/5 backdrop-blur-xl border border-white/20 dark:border-white/10 text-sm font-black uppercase tracking-widest hover:bg-white/60 dark:hover:bg-white/10 transition-all active:scale-95 shadow-sm"
          >
            <RefreshCw size={18} className="text-teal-500" /> Refresh
          </motion.button>
        </div>

        {/* Pending Approvals */}
        <div>
          <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-4 ml-2">Pending Approvals</h2>
          {loading ? (
            <div className="py-8 text-center text-gray-400">Loading...</div>
          ) : pendingActions.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 rounded-[2.5rem] p-12 text-center"
            >
              <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-inner">
                <CheckCircle size={32} />
              </div>
              <p className="font-black text-xl tracking-tight mb-2">All Clear!</p>
              <p className="text-sm text-gray-500 font-medium">No pending badge requests, warnings, or ban reviews.</p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              {pendingActions.map((seller) => (
                <PendingActionCard key={seller._id} seller={seller} onRefresh={fetchAll} />
              ))}
            </div>
          )}
        </div>

        {/* Flagged Sellers */}
        <div>
          <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-4 ml-2">
            Flagged Sellers
            <span className="ml-3 text-teal-500/60 font-black normal-case">(Untrustworthy activity)</span>
          </h2>
          {loading ? null : reports.length === 0 ? (
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[24px] p-8 text-center">
              <p className="text-sm text-gray-500">No flagged sellers to show.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {reports.map((seller, i) => (
                <motion.div
                  key={seller._id}
                  initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                  className="bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 p-7 rounded-[2.5rem] flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-lg transition-all group"
                >
                  <div className="flex items-center gap-6">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg text-white group-hover:scale-110 transition-transform duration-500 flex-shrink-0 ${(seller.untrusty_score || 0) >= 6 ? "bg-rose-600 shadow-rose-500/20" : "bg-orange-500 shadow-orange-500/20"}`}>
                      <ShieldAlert size={30} />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 flex-wrap mb-2">
                        <p className="font-black text-lg tracking-tight">{seller.name}</p>
                        {seller.is_banned && <span className="text-[9px] bg-rose-500 text-white px-3 py-1 rounded-full font-black uppercase tracking-widest shadow-md shadow-rose-500/20">Banned</span>}
                        {seller.trusted_badge && <span className="text-[9px] bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 px-3 py-1 rounded-full font-black uppercase tracking-widest">🏅 Trusted</span>}
                      </div>
                      <p className="text-xs text-gray-500 font-medium">{seller.email}</p>
                      <div className="flex gap-4 mt-3">
                        <div className="flex flex-col">
                          <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mb-0.5">Trusty</span>
                          <span className="text-sm font-black tracking-tight">{seller.trust_score || 0}</span>
                        </div>
                        <div className="w-px h-6 bg-white/10" />
                        <div className="flex flex-col">
                          <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest mb-0.5">Untrusty</span>
                          <span className="text-sm font-black tracking-tight">{seller.untrusty_score || 0}</span>
                        </div>
                        {(seller.warning_count || 0) > 0 && (
                          <>
                            <div className="w-px h-6 bg-white/10" />
                            <div className="flex flex-col">
                              <span className="text-[9px] font-black text-orange-500 uppercase tracking-widest mb-0.5">Warnings</span>
                              <span className="text-sm font-black tracking-tight">{seller.warning_count}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3 flex-shrink-0">
                    {!seller.is_banned && (
                      <button
                        onClick={() => handleBanAction(seller, "ban")}
                        className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-rose-600/20 active:scale-95 flex items-center gap-2 group/btn"
                      >
                        <Ban size={14} className="group-hover/btn:scale-110 transition-transform" /> Ban Seller
                      </button>
                    )}
                    <button
                      onClick={() => handleBanAction(seller, "clear")}
                      className="px-5 py-3 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/20 dark:border-white/10 text-gray-500 hover:text-gray-700 dark:hover:text-white text-[10px] font-black uppercase tracking-widest transition-all active:scale-95"
                    >
                      Clear Reports
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}