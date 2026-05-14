import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import { ShieldAlert, Award, AlertTriangle, Ban, CheckCircle, X, RefreshCw } from "lucide-react";
import API from "../api/api";
import { toast } from "react-hot-toast";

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
    <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 p-5 rounded-[24px] flex flex-col md:flex-row md:items-center justify-between gap-4 hover:shadow-md transition-all">
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 ${meta.color} rounded-2xl flex items-center justify-center text-white shadow-md flex-shrink-0`}>
          <Icon size={22} />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <p className="font-bold text-sm">{seller.name}</p>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.badgeClass}`}>{meta.label}</span>
            {seller.trusted_badge && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200">🏅 Badged</span>
            )}
          </div>
          <p className="text-xs text-gray-400">{seller.email}</p>
          <p className="text-xs text-gray-400 mt-0.5">{meta.sublabel}</p>
          <div className="flex gap-3 mt-2 text-xs">
            <span className="text-emerald-600 font-semibold">👍 {seller.trust_score || 0} trustworthy</span>
            <span className="text-rose-500 font-semibold">👎 {seller.untrusty_score || 0} untrustworthy</span>
            {(seller.warning_count || 0) > 0 && (
              <span className="text-orange-500 font-semibold">⚠️ {seller.warning_count} warnings</span>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-2 flex-shrink-0">
        <button
          disabled={loading}
          onClick={() => handle(meta.rejectEndpoint(seller._id), "Action dismissed")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition disabled:opacity-50 ${meta.rejectStyle}`}
        >
          <span className="flex items-center gap-1"><X size={12} /> {meta.rejectLabel}</span>
        </button>
        <button
          disabled={loading}
          onClick={() => handle(meta.approveEndpoint(seller._id), meta.approveLabel + " successful!")}
          className={`px-5 py-2 rounded-xl text-xs font-bold transition disabled:opacity-50 shadow-md ${meta.approveStyle}`}
        >
          <span className="flex items-center gap-1"><CheckCircle size={12} /> {meta.approveLabel}</span>
        </button>
      </div>
    </div>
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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              Safety & Moderation
              {pendingActions.length > 0 && (
                <span className="bg-rose-500 text-white text-[10px] px-2 py-0.5 rounded-full">{pendingActions.length} pending</span>
              )}
            </h1>
            <p className="text-sm text-gray-500">Review pending badge requests, warnings, and bans</p>
          </div>
          <button onClick={fetchAll} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 dark:border-white/10 text-sm font-semibold hover:bg-gray-50 dark:hover:bg-white/5 transition">
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        {/* Pending Approvals */}
        <div>
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Pending Approvals</h2>
          {loading ? (
            <div className="py-8 text-center text-gray-400">Loading...</div>
          ) : pendingActions.length === 0 ? (
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[24px] p-8 text-center">
              <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle size={24} />
              </div>
              <p className="font-semibold text-sm mb-1">All clear!</p>
              <p className="text-xs text-gray-500">No pending badge, warning, or ban requests.</p>
            </div>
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
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">
            Flagged Sellers
            <span className="ml-2 text-gray-400 font-normal normal-case">(untrustworthy votes, no pending action)</span>
          </h2>
          {loading ? null : reports.length === 0 ? (
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-[24px] p-8 text-center">
              <p className="text-sm text-gray-500">No flagged sellers to show.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {reports.map((seller) => (
                <div key={seller._id} className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 p-5 rounded-[24px] flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow text-white ${(seller.untrusty_score || 0) >= 6 ? "bg-rose-500" : "bg-orange-400"}`}>
                      <ShieldAlert size={22} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="font-bold text-sm">{seller.name}</p>
                        {seller.is_banned && <span className="text-[10px] bg-rose-100 text-rose-600 border border-rose-200 px-2 py-0.5 rounded-full font-bold">BANNED</span>}
                        {seller.trusted_badge && <span className="text-[10px] bg-indigo-50 text-indigo-600 border border-indigo-200 px-2 py-0.5 rounded-full font-bold">🏅 Trusted</span>}
                      </div>
                      <p className="text-xs text-gray-400">{seller.email}</p>
                      <div className="flex gap-3 mt-1 text-xs">
                        <span className="text-emerald-600 font-semibold">👍 {seller.trust_score || 0}</span>
                        <span className="text-rose-500 font-semibold">👎 {seller.untrusty_score || 0} untrustworthy</span>
                        {(seller.warning_count || 0) > 0 && <span className="text-orange-500 font-semibold">⚠️ {seller.warning_count} warnings</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {!seller.is_banned && (
                      <button onClick={() => handleBanAction(seller, "ban")} className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition flex items-center gap-1">
                        <Ban size={12} /> Ban
                      </button>
                    )}
                    <button onClick={() => handleBanAction(seller, "clear")} className="px-4 py-2 border border-gray-200 dark:border-white/10 text-gray-500 text-xs font-bold rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 transition">
                      Clear Reports
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}