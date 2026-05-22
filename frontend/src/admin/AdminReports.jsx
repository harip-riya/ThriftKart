import { useState, useEffect } from "react";
import AdminLayout from "./AdminLayout";
import {
  ShieldAlert, Award, AlertTriangle, Ban, CheckCircle, X, RefreshCw,
  FileSearch, ExternalLink, Edit3, Trash2, Bell, ChevronDown, ChevronUp,
  Receipt, Clock, User, Tag, MessageSquareWarning, Flag,
} from "lucide-react";
import API from "../api/api";
import { toast } from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";

const IMG_BASE = "http://127.0.0.1:8000";

// ── Existing pending-action card (unchanged logic) ──────────────────────────
const actionMeta = {
  badge: {
    label: "Badge Request", sublabel: "Seller reached 5+ trustworthy votes",
    icon: Award, color: "bg-indigo-500",
    badgeClass: "bg-indigo-50 text-indigo-600 border border-indigo-200",
    approveLabel: "Grant Badge", rejectLabel: "Reject",
    approveEndpoint: (id) => `/admin/users/${id}/approve-badge`,
    rejectEndpoint: (id) => `/admin/users/${id}/reject-badge`,
    approveStyle: "bg-indigo-500 hover:bg-indigo-600 text-white",
  },
  warn: {
    label: "Warning Request", sublabel: "Seller received multiple untrustworthy votes",
    icon: AlertTriangle, color: "bg-orange-500",
    badgeClass: "bg-orange-50 text-orange-600 border border-orange-200",
    approveLabel: "Issue Warning", rejectLabel: "Dismiss",
    approveEndpoint: (id) => `/admin/users/${id}/approve-warn`,
    rejectEndpoint: (id) => `/admin/users/${id}/dismiss-action`,
    approveStyle: "bg-orange-500 hover:bg-orange-600 text-white",
  },
  ban: {
    label: "Ban Request", sublabel: "Seller hit ban threshold from untrustworthy votes",
    icon: Ban, color: "bg-rose-600",
    badgeClass: "bg-rose-50 text-rose-600 border border-rose-200",
    approveLabel: "Ban Seller", rejectLabel: "Dismiss",
    approveEndpoint: (id) => `/admin/users/${id}/approve-ban`,
    rejectEndpoint: (id) => `/admin/users/${id}/dismiss-action`,
    approveStyle: "bg-rose-600 hover:bg-rose-700 text-white",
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
    } catch { toast.error("Action failed"); }
    finally { setLoading(false); }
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
            <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${meta.badgeClass}`}>{meta.label}</span>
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
          className="px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 border border-white/10 bg-white/20 hover:bg-white/40 dark:bg-white/5 dark:hover:bg-white/10"
        >
          <span className="flex items-center gap-2"><X size={14} /> {meta.rejectLabel}</span>
        </button>
        <button
          disabled={loading}
          onClick={() => handle(meta.approveEndpoint(seller._id), meta.approveLabel + " successful!")}
          className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 shadow-lg ${meta.approveStyle}`}
        >
          <span className="flex items-center gap-2"><CheckCircle size={14} /> {meta.approveLabel}</span>
        </button>
      </div>
    </motion.div>
  );
}

// ── Condition Flag Card ────────────────────────────────────────────────────
const CONDITIONS = ["Like New", "Good", "Fair", "Poor"];

function ConditionFlagCard({ product, onRefresh }) {
  const [loading, setLoading] = useState(false);
  const [showBill, setShowBill] = useState(false);
  const [editCondition, setEditCondition] = useState(false);
  const [selectedCondition, setSelectedCondition] = useState(product.verification?.max_allowed_condition || "Good");

  const v = product.verification || {};
  const seller = product.seller_info || {};

  const call = async (fn, successMsg) => {
    setLoading(true);
    try { await fn(); toast.success(successMsg); onRefresh(); }
    catch { toast.error("Action failed"); }
    finally { setLoading(false); }
  };

  const handleApprove = () =>
    call(() => API.put(`/admin/verification/${product._id}/approve`), "Listing approved as-is");

  const handleChangeCondition = () =>
    call(
      () => API.put(`/admin/verification/${product._id}/change-condition`, null, { params: { new_condition: selectedCondition } }),
      `Condition updated to "${selectedCondition}"`
    );

  const handleRemove = () => {
    if (!window.confirm(`Remove listing "${product.title}"? This cannot be undone.`)) return;
    call(() => API.delete(`/admin/verification/${product._id}/remove`), "Listing removed");
  };

  const handleWarnSeller = () =>
    call(() => API.post(`/admin/verification/${product._id}/warn-seller`), `Warning sent to ${seller.name || "seller"}`);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-orange-400/20 rounded-[2.5rem] overflow-hidden hover:shadow-xl transition-all group"
    >
      <div className="h-1 w-full bg-gradient-to-r from-orange-400 to-rose-500" />
      <div className="p-7">
        <div className="flex flex-col md:flex-row md:items-start gap-5 mb-6">
          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-white/30 dark:bg-white/5 border border-white/10 flex-shrink-0 group-hover:scale-105 transition-transform duration-500">
            {product.image_url
              ? <img src={`${IMG_BASE}${product.image_url}`} alt="" className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center text-gray-300 text-3xl">📦</div>}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3 flex-wrap mb-1">
              <h3 className="font-black text-lg tracking-tight truncate max-w-xs group-hover:text-orange-500 transition-colors">{product.title}</h3>
              <span className="text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/20 flex-shrink-0">
                🚩 Condition Mismatch
              </span>
            </div>
            <p className="text-xs text-gray-500 font-medium mb-3">{product.description?.slice(0, 80)}{product.description?.length > 80 ? "..." : ""}</p>
            <div className="flex flex-wrap gap-4 text-xs">
              <div className="flex items-center gap-1.5 text-gray-500">
                <Tag size={13} className="text-teal-500" />
                <span className="font-bold">{product.category}</span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-500">
                <span className="font-black text-rose-400">Claimed:</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 font-bold border border-rose-500/20">{product.condition}</span>
              </div>
              {v.max_allowed_condition && (
                <div className="flex items-center gap-1.5 text-gray-500">
                  <span className="font-black text-emerald-500">Max Allowed:</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-bold border border-emerald-500/20">{v.max_allowed_condition}</span>
                </div>
              )}
              {v.age_years != null && (
                <div className="flex items-center gap-1.5 text-gray-500">
                  <Clock size={13} className="text-indigo-400" />
                  <span className="font-bold">{v.age_years.toFixed(1)} yrs old</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-orange-500/5 border border-orange-500/10 rounded-2xl px-5 py-3.5 mb-5">
          <p className="text-[10px] font-black text-orange-500 uppercase tracking-wider mb-1">Flag Reason</p>
          <p className="text-xs text-gray-600 dark:text-gray-300 font-medium leading-relaxed">{v.reason || "Condition does not match product age."}</p>
          {!v.is_likely_genuine && (
            <p className="text-[10px] text-rose-500 font-bold mt-2 uppercase tracking-wide">⚠ Bill authenticity questionable</p>
          )}
        </div>

        <div className="flex items-center gap-3 mb-6 px-1">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-500 font-black text-sm flex-shrink-0">
            {seller.name?.[0]?.toUpperCase() || "?"}
          </div>
          <div>
            <p className="text-xs font-black tracking-tight">{seller.name || "Unknown Seller"}</p>
            <p className="text-[10px] text-gray-400">{seller.email}</p>
          </div>
          {(product.gst_bill_url || product.verification?.is_likely_genuine === false) && (
            <button
              onClick={() => setShowBill(!showBill)}
              className="ml-auto flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-teal-500 hover:text-teal-400 transition-colors"
            >
              <Receipt size={14} />
              {showBill ? "Hide Bill" : "View Bill"}
              {showBill ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          )}
        </div>

        <AnimatePresence>
          {showBill && product.gst_bill_url && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-5"
            >
              <div className="rounded-2xl overflow-hidden border border-white/10 bg-black/5">
                <img src={`${IMG_BASE}${product.gst_bill_url}`} alt="GST Bill" className="w-full max-h-80 object-contain" />
              </div>
              {v.product_name_on_bill && (
                <p className="text-[10px] text-gray-400 mt-2 ml-1">
                  Gemini extracted product: <span className="font-bold text-gray-600 dark:text-gray-300">{v.product_name_on_bill}</span>
                  {v.purchase_year && <> &nbsp;·&nbsp; Purchased: <span className="font-bold text-gray-600 dark:text-gray-300">{v.purchase_year}</span></>}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {editCondition && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-4"
            >
              <div className="flex items-center gap-3 bg-white/50 dark:bg-white/5 border border-white/20 dark:border-white/10 rounded-2xl px-5 py-4">
                <p className="text-xs font-black text-gray-500 uppercase tracking-wider flex-shrink-0">Set condition to:</p>
                <select
                  value={selectedCondition}
                  onChange={(e) => setSelectedCondition(e.target.value)}
                  className="flex-1 bg-transparent text-sm font-bold focus:outline-none cursor-pointer"
                >
                  {CONDITIONS.map(c => <option key={c}>{c}</option>)}
                </select>
                <button
                  disabled={loading}
                  onClick={handleChangeCondition}
                  className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all active:scale-95 disabled:opacity-50"
                >
                  Confirm
                </button>
                <button onClick={() => setEditCondition(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <X size={16} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-wrap gap-3">
          <button disabled={loading} onClick={handleApprove}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-emerald-500/0 hover:shadow-emerald-500/20">
            <CheckCircle size={14} /> Approve As-Is
          </button>
          <button disabled={loading} onClick={() => setEditCondition(!editCondition)}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-teal-500/10 text-teal-600 border border-teal-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-teal-500 hover:text-white transition-all active:scale-95 disabled:opacity-50">
            <Edit3 size={14} /> Fix Condition
          </button>
          <button disabled={loading} onClick={handleWarnSeller}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-orange-500/10 text-orange-500 border border-orange-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-orange-500 hover:text-white transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-orange-500/0 hover:shadow-orange-500/20">
            <Bell size={14} /> Warn Seller
          </button>
          <button disabled={loading} onClick={handleRemove}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-rose-500/10 text-rose-500 border border-rose-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-rose-500/0 hover:shadow-rose-500/20">
            <Trash2 size={14} /> Remove Listing
          </button>
          <button onClick={() => window.open(`/product/${product._id}`, "_blank")}
            className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/20 dark:border-white/10 text-gray-400 hover:text-teal-500 hover:bg-teal-500/10 text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 ml-auto">
            <ExternalLink size={14} /> View
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ── Chat User Report Card ─────────────────────────────────────────────────────
const REPORT_REASON_COLORS = {
  "Spam or scam": "bg-rose-500/10 text-rose-500 border-rose-500/20",
  "Harassment or abuse": "bg-orange-500/10 text-orange-500 border-orange-500/20",
  "Fake listing": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "Inappropriate content": "bg-purple-500/10 text-purple-500 border-purple-500/20",
  "Other": "bg-gray-500/10 text-gray-500 border-gray-500/20",
};

function ChatReportCard({ report, onRefresh }) {
  const [loading, setLoading] = useState(false);
  const reasonColor = REPORT_REASON_COLORS[report.reason] || REPORT_REASON_COLORS["Other"];

  const updateStatus = async (status) => {
    setLoading(true);
    try {
      await API.put(`/report-user/${report.id}/status`, null, { params: { status } });
      toast.success(status === "reviewed" ? "Marked as reviewed" : "Report dismissed");
      onRefresh();
    } catch { toast.error("Action failed"); }
    finally { setLoading(false); }
  };

  const timeAgo = (dateStr) => {
    const normalized = dateStr?.endsWith("Z") || dateStr?.includes("+") ? dateStr : dateStr + "Z";
    const diff = Math.floor((new Date() - new Date(normalized)) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 rounded-[2.5rem] overflow-hidden hover:shadow-lg transition-all group"
    >
      {/* top accent stripe */}
      <div className="h-1 w-full bg-gradient-to-r from-rose-400 via-orange-400 to-amber-400" />

      <div className="p-7">
        <div className="flex flex-col md:flex-row md:items-start gap-6">
          {/* Icon */}
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-500 flex-shrink-0 group-hover:scale-110 transition-transform duration-500 shadow-inner">
            <Flag size={24} />
          </div>

          {/* Main info */}
          <div className="flex-1 min-w-0">
            {/* Reported user */}
            <div className="flex items-center gap-3 flex-wrap mb-1">
              <p className="font-black text-base tracking-tight">{report.reported}</p>
              <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${reasonColor}`}>
                {report.reason}
              </span>
              <span className="text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full bg-sky-500/10 text-sky-500 border border-sky-500/20">
                via Chat
              </span>
            </div>

            {/* Reporter */}
            <p className="text-xs text-gray-500 font-medium mb-3">
              Reported by <span className="font-bold text-gray-700 dark:text-gray-300">{report.reporter}</span>
              {report.product_id && (
                <> &nbsp;·&nbsp; Product: <span className="font-mono text-[10px] text-teal-500">{report.product_id}</span></>
              )}
            </p>

            {/* Context / details */}
            {report.context && (
              <div className="bg-black/5 dark:bg-white/5 border border-white/10 rounded-2xl px-4 py-3 mb-3">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Reporter's note</p>
                <p className="text-xs text-gray-600 dark:text-gray-300 font-medium leading-relaxed italic">"{report.context}"</p>
              </div>
            )}

            {/* Timestamp */}
            <p className="text-[10px] text-gray-400 flex items-center gap-1.5 font-medium">
              <Clock size={11} />
              {timeAgo(report.created_at)}
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 flex-shrink-0">
            <button
              disabled={loading}
              onClick={() => updateStatus("reviewed")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-teal-500/10 text-teal-600 border border-teal-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-teal-500 hover:text-white transition-all active:scale-95 disabled:opacity-50"
            >
              <CheckCircle size={13} /> Mark Reviewed
            </button>
            <button
              disabled={loading}
              onClick={() => updateStatus("dismissed")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/20 dark:border-white/10 text-gray-400 hover:text-gray-700 dark:hover:text-white text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50"
            >
              <X size={13} /> Dismiss
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Main AdminReports page ─────────────────────────────────────────────────
export default function AdminReports() {
  const [tab, setTab] = useState("moderation");  // "moderation" | "flags" | "chat_reports"
  const [pendingActions, setPendingActions] = useState([]);
  const [reports, setReports] = useState([]);
  const [flaggedProducts, setFlaggedProducts] = useState([]);
  const [chatReports, setChatReports] = useState([]);
  const [chatReportFilter, setChatReportFilter] = useState("pending"); // pending | reviewed | dismissed | all
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [pendingRes, reportsRes, flagsRes, chatRes] = await Promise.all([
        API.get("/admin/pending-actions"),
        API.get("/admin/reports"),
        API.get("/admin/verification-flags"),
        API.get("/report-user/admin?status=pending"),
      ]);
      setPendingActions(pendingRes.data);
      setReports(reportsRes.data.filter((r) => !r.pending_action));
      setFlaggedProducts(flagsRes.data);
      setChatReports(chatRes.data);
    } catch { toast.error("Failed to fetch data"); }
    finally { setLoading(false); }
  };

  const fetchChatReports = async (status = chatReportFilter) => {
    try {
      const res = await API.get(`/report-user/admin?status=${status}`);
      setChatReports(res.data);
    } catch { toast.error("Failed to fetch chat reports"); }
  };

  useEffect(() => { fetchAll(); }, []);

  useEffect(() => {
    if (tab === "chat_reports") fetchChatReports(chatReportFilter);
  }, [chatReportFilter]);

  const handleBanAction = async (seller, action) => {
    if (!window.confirm(`${action === "ban" ? "Ban" : "Clear reports for"} ${seller.name}?`)) return;
    try {
      const endpoint = action === "ban" ? `/admin/users/${seller._id}/ban` : `/admin/users/${seller._id}/clear-reports`;
      await API.put(endpoint);
      toast.success(action === "ban" ? "Banned" : "Reports cleared");
      fetchAll();
    } catch { toast.error("Action failed"); }
  };

  const totalPending = pendingActions.length + flaggedProducts.length + chatReports.length;

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3">
              Safety & Moderation
              {totalPending > 0 && (
                <span className="bg-rose-500 text-white text-[10px] px-3 py-1 rounded-full shadow-lg shadow-rose-500/30 animate-pulse">
                  {totalPending} PENDING
                </span>
              )}
            </h1>
            <p className="text-sm text-gray-500 font-medium">Review pending badge requests, warnings, bans, condition flags, and user reports from chat</p>
          </motion.div>
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            onClick={fetchAll}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/40 dark:bg-white/5 backdrop-blur-xl border border-white/20 dark:border-white/10 text-sm font-black uppercase tracking-widest hover:bg-white/60 dark:hover:bg-white/10 transition-all active:scale-95 shadow-sm"
          >
            <RefreshCw size={18} className="text-teal-500" /> Refresh
          </motion.button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 p-1.5 bg-white/30 dark:bg-white/5 backdrop-blur-xl border border-white/20 dark:border-white/10 rounded-2xl w-fit flex-wrap">
          {/* Moderation tab */}
          <button
            onClick={() => setTab("moderation")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${tab === "moderation"
              ? "bg-gradient-to-r from-teal-500 to-indigo-600 text-white shadow-lg shadow-teal-500/25"
              : "text-gray-500 hover:text-gray-700 dark:hover:text-white"
              }`}
          >
            <ShieldAlert size={15} />
            Moderation
            {pendingActions.length > 0 && (
              <span className={`text-[9px] px-2 py-0.5 rounded-full font-black ${tab === "moderation" ? "bg-white/20 text-white" : "bg-rose-500 text-white"}`}>
                {pendingActions.length}
              </span>
            )}
          </button>

          {/* Condition Flags tab */}
          <button
            onClick={() => setTab("flags")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${tab === "flags"
              ? "bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-lg shadow-orange-500/25"
              : "text-gray-500 hover:text-gray-700 dark:hover:text-white"
              }`}
          >
            <FileSearch size={15} />
            Condition Flags
            {flaggedProducts.length > 0 && (
              <span className={`text-[9px] px-2 py-0.5 rounded-full font-black ${tab === "flags" ? "bg-white/20 text-white" : "bg-orange-500 text-white"}`}>
                {flaggedProducts.length}
              </span>
            )}
          </button>

          {/* Chat Reports tab — NEW */}
          <button
            onClick={() => setTab("chat_reports")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${tab === "chat_reports"
              ? "bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-lg shadow-rose-500/25"
              : "text-gray-500 hover:text-gray-700 dark:hover:text-white"
              }`}
          >
            <MessageSquareWarning size={15} />
            Chat Reports
            {chatReports.length > 0 && (
              <span className={`text-[9px] px-2 py-0.5 rounded-full font-black ${tab === "chat_reports" ? "bg-white/20 text-white" : "bg-rose-500 text-white"}`}>
                {chatReports.length}
              </span>
            )}
          </button>
        </div>

        {/* ── TAB: MODERATION ────────────────────────────────────────── */}
        <AnimatePresence mode="wait">
          {tab === "moderation" && (
            <motion.div key="moderation" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-8">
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
            </motion.div>
          )}

          {/* ── TAB: CONDITION FLAGS ─────────────────────────────────── */}
          {tab === "flags" && (
            <motion.div key="flags" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] ml-2">
                  Condition Verification Flags
                  <span className="ml-3 text-orange-500/70 font-black normal-case">(GST Bill Analysis)</span>
                </h2>
                {flaggedProducts.length > 0 && (
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                    {flaggedProducts.length} listing{flaggedProducts.length !== 1 ? "s" : ""} need attention
                  </span>
                )}
              </div>

              {loading ? (
                <div className="py-8 text-center text-gray-400">Loading...</div>
              ) : flaggedProducts.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 rounded-[2.5rem] p-12 text-center"
                >
                  <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-3xl flex items-center justify-center mx-auto mb-5">
                    <CheckCircle size={32} />
                  </div>
                  <p className="font-black text-xl tracking-tight mb-2">All listings verified!</p>
                  <p className="text-sm text-gray-500 font-medium">No condition mismatches found. The marketplace is clean.</p>
                </motion.div>
              ) : (
                <div className="space-y-5">
                  {flaggedProducts.map((product) => (
                    <ConditionFlagCard key={product._id} product={product} onRefresh={fetchAll} />
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ── TAB: CHAT REPORTS ──────────────────────────────────────── */}
          {tab === "chat_reports" && (
            <motion.div key="chat_reports" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              {/* Sub-header with filter */}
              <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                <div className="ml-2">
                  <h2 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">
                    User Reports
                    <span className="ml-3 text-rose-500/60 font-black normal-case">(Submitted via Chat)</span>
                  </h2>
                </div>
                {/* Filter pills */}
                <div className="flex gap-1.5 p-1 bg-white/30 dark:bg-white/5 rounded-xl border border-white/20 dark:border-white/10">
                  {["pending", "reviewed", "dismissed", "all"].map((f) => (
                    <button
                      key={f}
                      onClick={() => setChatReportFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${chatReportFilter === f
                          ? "bg-rose-500 text-white shadow"
                          : "text-gray-400 hover:text-gray-700 dark:hover:text-white"
                        }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="py-8 text-center text-gray-400">Loading...</div>
              ) : chatReports.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="bg-white/40 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 rounded-[2.5rem] p-12 text-center"
                >
                  <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-3xl flex items-center justify-center mx-auto mb-5">
                    <CheckCircle size={32} />
                  </div>
                  <p className="font-black text-xl tracking-tight mb-2">
                    {chatReportFilter === "pending" ? "No pending reports!" : `No ${chatReportFilter} reports.`}
                  </p>
                  <p className="text-sm text-gray-500 font-medium">
                    {chatReportFilter === "pending"
                      ? "All user reports from chat have been reviewed."
                      : "Try a different filter to see more reports."}
                  </p>
                </motion.div>
              ) : (
                <div className="space-y-4">
                  {chatReports.map((report) => (
                    <ChatReportCard key={report.id} report={report} onRefresh={() => fetchChatReports(chatReportFilter)} />
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AdminLayout>
  );
}