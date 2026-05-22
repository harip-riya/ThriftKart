import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";
import { Clock, ShieldAlert } from "lucide-react";

// ── helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns the display state for a listing from the seller's POV:
 *   "under_review"  – flagged, no admin action yet  → greyed, locked
 *   "sold"          – marked sold                   → greyed, locked
 *   "active"        – live on marketplace
 */
function getListingState(item) {
  const v = item.verification;
  if (v && v.flagged && !v.admin_action) return "under_review";
  if (item.status === "sold") return "sold";
  return "active";
}

const STATUS_BADGE = {
  active: "bg-green-50 text-green-600 border-green-100",
  sold: "bg-gray-100 text-gray-500 border-gray-200",
  under_review: "bg-amber-50 text-amber-600 border-amber-200",
};

const STATUS_LABEL = {
  active: "Active",
  sold: "Sold",
  under_review: "Under Review",
};

// ── component ─────────────────────────────────────────────────────────────────

export default function MyListings() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    API.get(`/products/seller/${user.email}`)
      .then((res) => setListings(res.data))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [user]);

  const remove = async (id) => {
    await API.delete(`/products/${id}`);
    setListings((prev) => prev.filter((l) => l.id !== id));
  };

  const markAsSold = async (id) => {
    await API.put(`/products/${id}/mark-sold`);
    setListings((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status: "sold" } : l))
    );
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Loading...
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar showBack />
      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">

        {/* ── Header ── */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Listings</h1>
          <button
            onClick={() => navigate("/sell")}
            className="bg-teal-500 hover:bg-teal-400 text-white px-4 py-2 rounded-xl text-sm font-semibold transition"
          >
            + New Listing
          </button>
        </div>

        {/* ── Empty state ── */}
        {listings.length === 0 ? (
          <motion.div
            className="text-center py-20 text-gray-400"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <p className="text-5xl mb-4">📦</p>
            <p className="text-lg font-medium text-gray-600 mb-2">No listings yet</p>
            <p className="text-sm mb-6">Start selling your electronics today.</p>
            <button
              onClick={() => navigate("/sell")}
              className="bg-teal-500 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-400 transition"
            >
              Post a Listing
            </button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {listings.map((item, i) => {
                const state = getListingState(item);
                const isLocked = state === "under_review" || state === "sold";
                const v = item.verification || {};

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 40 }}
                    transition={{ delay: i * 0.07 }}
                    className={`relative bg-white rounded-2xl border shadow-sm p-4 flex items-center gap-4 transition-all duration-300 ${state === "under_review"
                        ? "border-amber-200 opacity-70"
                        : state === "sold"
                          ? "border-gray-100 opacity-50 grayscale"
                          : "border-gray-100"
                      }`}
                  >
                    {/* ── Dimming overlay for locked states ── */}
                    {isLocked && (
                      <div className="absolute inset-0 rounded-2xl bg-white/40 pointer-events-none z-10" />
                    )}

                    {/* ── Product image ── */}
                    <div
                      className={`w-16 h-16 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-3xl shrink-0 overflow-hidden ${isLocked ? "cursor-default" : "cursor-pointer"
                        }`}
                      onClick={() => !isLocked && navigate(`/product/${item.id}`)}
                    >
                      {item.image_url ? (
                        <img
                          src={`http://127.0.0.1:8000${item.image_url}`}
                          className="w-full h-full object-cover"
                          alt={item.title}
                        />
                      ) : (
                        item.img || "📦"
                      )}
                    </div>

                    {/* ── Info ── */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold text-gray-800 text-sm truncate">
                          {item.title}
                        </h3>
                        {/* Status badge */}
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full border font-medium flex items-center gap-1 ${STATUS_BADGE[state]}`}
                        >
                          {state === "under_review" && <Clock size={10} />}
                          {STATUS_LABEL[state]}
                        </span>
                      </div>

                      <p className="text-teal-600 font-bold">
                        ₹{Number(item.price).toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        📍 {item.location} · {item.condition}
                      </p>

                      {/* ── Under-review notice ── */}
                      {state === "under_review" && (
                        <div className="mt-2 flex items-start gap-1.5 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
                          <ShieldAlert size={13} className="text-amber-500 mt-0.5 shrink-0" />
                          <div>
                            <p className="text-[11px] font-semibold text-amber-700 leading-tight">
                              Pending admin approval — not visible to buyers
                            </p>
                            {v.reason && (
                              <p className="text-[10px] text-amber-500 mt-0.5 leading-snug">
                                {v.reason}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* ── Sold notice ── */}
                      {state === "sold" && (
                        <p className="text-[11px] text-gray-400 mt-1.5 italic">
                          This listing has been marked as sold.
                        </p>
                      )}
                    </div>

                    {/* ── Actions ── */}
                    <div className="flex flex-col gap-2 items-end shrink-0 z-20">
                      {state === "active" ? (
                        <>
                          <button
                            onClick={() => navigate(`/sell?edit=${item.id}`)}
                            className="text-xs text-indigo-500 border border-indigo-200 px-3 py-1 rounded-lg hover:bg-indigo-50 transition"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => markAsSold(item.id)}
                            className="text-xs text-teal-600 border border-teal-200 px-3 py-1 rounded-lg hover:bg-teal-50 transition"
                          >
                            Mark Sold
                          </button>
                          <button
                            onClick={() => remove(item.id)}
                            className="text-xs text-red-400 border border-red-200 px-3 py-1 rounded-lg hover:bg-red-50 transition"
                          >
                            Delete
                          </button>
                        </>
                      ) : state === "under_review" ? (
                        /* Only allow delete while under review — seller can withdraw */
                        <button
                          onClick={() => remove(item.id)}
                          className="text-xs text-red-400 border border-red-200 px-3 py-1 rounded-lg hover:bg-red-50 transition"
                        >
                          Withdraw
                        </button>
                      ) : (
                        /* sold — no actions */
                        <span className="text-[11px] text-gray-300 italic px-2">
                          No actions
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}