import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";

// ── Time helper ───────────────────────────────────────────────────────────────
// MongoDB isoformat() gives "2024-01-15T10:30:00" (no Z). We always treat as UTC.
function timeAgo(raw) {
    if (!raw) return "";
    const iso = (typeof raw === "string" && !raw.endsWith("Z") && !raw.includes("+"))
        ? raw + "Z"
        : raw;
    const ms = Date.now() - new Date(iso).getTime();
    if (ms < 0) return "just now";
    const s = Math.floor(ms / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

// ── Type metadata — icon, card colour, dot colour ─────────────────────────────
const TYPE_META = {
    // Offers
    offer_received: { icon: "💰", color: "bg-indigo-50 border-indigo-200", dot: "bg-indigo-500" },
    offer_accepted: { icon: "✅", color: "bg-green-50 border-green-200", dot: "bg-green-500" },
    offer_declined: { icon: "❌", color: "bg-red-50 border-red-200", dot: "bg-red-400" },
    // Order lifecycle
    order_placed: { icon: "🛍️", color: "bg-teal-50 border-teal-200", dot: "bg-teal-500" },
    order_dispatched: { icon: "🚚", color: "bg-blue-50 border-blue-200", dot: "bg-blue-500" },
    order_arrived: { icon: "📦", color: "bg-purple-50 border-purple-200", dot: "bg-purple-500" },
    rating_submitted: { icon: "⭐", color: "bg-yellow-50 border-yellow-200", dot: "bg-yellow-400" },
    // Alerts
    price_alert: { icon: "🔔", color: "bg-yellow-50 border-yellow-200", dot: "bg-yellow-400" },
    condition_warning: { icon: "⚠️", color: "bg-orange-50 border-orange-200", dot: "bg-orange-400" },
    badge_approved: { icon: "🏅", color: "bg-teal-50 border-teal-200", dot: "bg-teal-500" },
    badge_rejected: { icon: "❌", color: "bg-red-50 border-red-200", dot: "bg-red-400" },
    warning_issued: { icon: "🚫", color: "bg-red-50 border-red-200", dot: "bg-red-500" },
    // Messages
    message: { icon: "💬", color: "bg-blue-50 border-blue-200", dot: "bg-blue-500" },
};

function getMeta(type) {
    return TYPE_META[type] || { icon: "🔔", color: "bg-gray-50 border-gray-200", dot: "bg-gray-400" };
}

// ── Offer Action Modal ────────────────────────────────────────────────────────
function OfferActionModal({ item, onClose, dark: dk, navigate, addToCart }) {
    const isAccepted = item.type === "offer_accepted" || item.title?.includes("Accepted");
    const amountMatch = item.message?.match(/₹([\d,]+)/);
    const offerAmount = item.offer_amount
        ?? (amountMatch ? parseInt(amountMatch[1].replace(/,/g, ""), 10) : null);
    const [loading, setLoading] = useState(false);

    const handleYes = async () => {
        setLoading(true);
        try {
            if (isAccepted) {
                if (item.product_id) {
                    const res = await API.get(`/products/${item.product_id}`);
                    const p = res.data;
                    if (p && !p.error) {
                        await addToCart({ ...p, id: p.id || item.product_id, price: offerAmount ?? p.price });
                    }
                }
                onClose();
                navigate("/checkout");
            } else {
                onClose();
                navigate(item.product_id ? `/product/${item.product_id}` : "/home");
            }
        } catch {
            onClose();
            navigate(isAccepted ? "/checkout" : "/home");
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center px-4 pb-6 sm:pb-0"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <motion.div
                className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl ${dk ? "bg-gray-900 border border-gray-700" : "bg-white"}`}
                initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                transition={{ type: "spring", damping: 22, stiffness: 300 }}
                onClick={e => e.stopPropagation()}
            >
                <div className="text-center mb-5">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-3 ${isAccepted ? "bg-green-100" : "bg-red-100"}`}>
                        {isAccepted ? "🎉" : "😔"}
                    </div>
                    <h3 className={`text-lg font-bold mb-1 ${dk ? "text-white" : "text-gray-900"}`}>
                        {isAccepted ? "Your Offer Was Accepted!" : "Offer Declined"}
                    </h3>
                    <p className={`text-sm ${dk ? "text-gray-300" : "text-gray-500"}`}>
                        {isAccepted
                            ? `The seller accepted your offer${offerAmount ? ` of ₹${offerAmount.toLocaleString()}` : ""}. Proceed to checkout at this price?`
                            : "The seller declined your offer. Would you still like to buy at the original listed price?"}
                    </p>
                </div>

                {isAccepted && offerAmount && (
                    <div className={`rounded-2xl p-3 mb-5 flex items-center justify-between ${dk ? "bg-green-900/20 border border-green-700/30" : "bg-green-50 border border-green-100"}`}>
                        <span className={`text-xs font-medium ${dk ? "text-green-300" : "text-green-700"}`}>Your offer price</span>
                        <span className={`text-xl font-bold ${dk ? "text-green-400" : "text-green-600"}`}>₹{offerAmount.toLocaleString()}</span>
                    </div>
                )}

                {!isAccepted && (
                    <div className={`rounded-2xl p-3 mb-5 flex items-center gap-3 ${dk ? "bg-gray-800 border border-gray-700" : "bg-gray-50 border border-gray-100"}`}>
                        <span className="text-2xl">🏷️</span>
                        <p className={`text-xs ${dk ? "text-gray-300" : "text-gray-600"}`}>
                            Original listed price applies — no change
                        </p>
                    </div>
                )}

                <div className="flex gap-3">
                    <button
                        onClick={() => { onClose(); navigate("/home"); }}
                        className={`flex-1 py-3 rounded-2xl border text-sm font-semibold transition ${dk ? "border-gray-600 text-gray-300 hover:bg-gray-800" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                    >
                        {isAccepted ? "Not Now" : "Go Home"}
                    </button>
                    <button
                        onClick={handleYes}
                        disabled={loading}
                        className={`flex-1 py-3 rounded-2xl text-sm font-bold transition flex items-center justify-center gap-2 disabled:opacity-60 text-white ${isAccepted ? "bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/20" : "bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/20"}`}
                    >
                        {loading
                            ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Loading</>
                            : isAccepted ? "✓ Checkout" : "View Listing"
                        }
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function Notifications() {
    const navigate = useNavigate();
    const { user, darkMode, refreshUnreadCount, addToCart } = useAuth();
    const dk = darkMode;

    const [tab, setTab] = useState("all");
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeModal, setActiveModal] = useState(null);

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const load = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        try {
            const [notifRes, convRes] = await Promise.allSettled([
                API.get(`/user-notifications/${encodeURIComponent(user.email)}`),
                API.get(`/conversations/${encodeURIComponent(user.email)}`),
            ]);

            const appNotifs = (notifRes.status === "fulfilled" ? notifRes.value.data : []).map(n => ({
                ...n, _source: "app", _ts: n.created_at,
            }));

            const convs = (convRes.status === "fulfilled" ? convRes.value.data : [])
                .filter(c => c.unread_count > 0)
                .map(c => ({
                    id: `msg-${c.product_id}-${c.buyer}`,
                    type: "message",
                    title: "💬 New Message",
                    message: `${c.buyer === user.email ? c.seller : c.buyer}: "${c.last_message}"`,
                    read: false,
                    created_at: c.last_message_time,
                    _source: "message",
                    _ts: c.last_message_time,
                    _conv: c,
                }));

            const merged = [...appNotifs, ...convs].sort((a, b) => {
                const ta = a._ts ? new Date(a._ts.endsWith("Z") ? a._ts : a._ts + "Z") : 0;
                const tb = b._ts ? new Date(b._ts.endsWith("Z") ? b._ts : b._ts + "Z") : 0;
                return tb - ta;
            });
            setItems(merged);
        } catch (err) {
            console.error("Notifications load error:", err);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        if (!user) { navigate("/login"); return; }
        load();
    }, [user?.email]);

    // ── Mark read ─────────────────────────────────────────────────────────────
    const markRead = async (item) => {
        if (item._source === "app" && !item.read) {
            try {
                await API.put(`/admin/notifications/${item._id || item.id}/read`);
                setItems(prev => prev.map(i =>
                    (i.id === item.id || i._id === item._id) ? { ...i, read: true } : i
                ));
                refreshUnreadCount?.();
            } catch { }
        }
    };

    const markAllRead = async () => {
        const ids = items.filter(i => i._source === "app" && !i.read).map(i => i._id || i.id);
        await Promise.allSettled(ids.map(id => API.put(`/admin/notifications/${id}/read`)));
        await API.put(`/messages/read/${encodeURIComponent(user.email)}`).catch(() => { });
        setItems(prev => prev.map(i => ({ ...i, read: true })));
        refreshUnreadCount?.();
    };

    // ── Click routing ─────────────────────────────────────────────────────────
    const handleClick = async (item) => {
        await markRead(item);

        // Message thread
        if (item._source === "message") {
            const c = item._conv;
            navigate(`/chat?seller=${c.seller}&buyer=${c.buyer}&product=${c.product_id}`);
            return;
        }

        // Offer response → modal
        if (item.type === "offer_accepted" || item.type === "offer_declined") {
            setActiveModal(item);
            return;
        }

        // All other types → direct navigation
        switch (item.type) {
            case "offer_received":
                // Seller taps incoming offer → their product page with offer panel
                navigate(item.product_id ? `/product/${item.product_id}` : "/my-listings");
                break;

            case "order_placed":
                // Seller gets new order → orders page, selling tab
                navigate("/orders", { state: { tab: "selling" } });
                break;

            case "order_dispatched":
                // Buyer gets dispatch notification → orders page, buying tab
                navigate("/orders", { state: { tab: "buying" } });
                break;

            case "order_arrived":
                // Buyer → buying tab, seller → selling tab
                // Both go to /orders; use order_id to differentiate isn't reliable,
                // so we check if the notification was sent to buyer or seller via title
                if (item.title?.includes("Delivered!")) {
                    navigate("/orders", { state: { tab: "buying" } });
                } else {
                    navigate("/orders", { state: { tab: "selling" } });
                }
                break;

            case "rating_submitted":
                // "Review Submitted" (buyer confirmation) → orders
                // "New Review" (seller notification) → profile
                if (item.title?.includes("New Review")) {
                    navigate("/profile");
                } else {
                    navigate("/orders", { state: { tab: "buying" } });
                }
                break;

            case "price_alert":
            case "condition_warning":
                navigate(item.product_id ? `/product/${item.product_id}` : "/home");
                break;

            case "badge_approved":
            case "badge_rejected":
                navigate("/profile");
                break;

            case "warning_issued":
                navigate("/my-listings");
                break;

            default:
                break;
        }
    };

    // ── Filter by tab ─────────────────────────────────────────────────────────
    const filtered = items.filter(i => {
        if (tab === "messages") return i._source === "message";
        if (tab === "alerts") return i._source === "app";
        return true;
    });

    const unreadCount = items.filter(i => !i.read).length;

    const TABS = [
        { key: "all", label: "All", icon: "🔔" },
        { key: "messages", label: "Messages", icon: "💬" },
        { key: "alerts", label: "Alerts", icon: "⚡" },
    ];

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className={`min-h-screen font-sans transition-colors duration-300 ${dk ? "bg-gray-950" : "bg-gray-50"}`}>
            <Navbar showBack />

            <AnimatePresence>
                {activeModal && (
                    <OfferActionModal
                        item={activeModal}
                        onClose={() => setActiveModal(null)}
                        dark={dk}
                        navigate={navigate}
                        addToCart={addToCart}
                    />
                )}
            </AnimatePresence>

            <div className="max-w-2xl mx-auto px-4 pt-28 pb-16">

                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h1 className={`text-2xl font-bold tracking-tight ${dk ? "text-white" : "text-gray-900"}`}>
                                Notifications
                            </h1>
                            {unreadCount > 0 && (
                                <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full font-bold">
                                    {unreadCount} new
                                </span>
                            )}
                        </div>
                        <p className={`text-xs ${dk ? "text-gray-400" : "text-gray-500"}`}>
                            Messages, offers, orders and alerts
                        </p>
                    </div>
                    {unreadCount > 0 && (
                        <button
                            onClick={markAllRead}
                            className={`text-xs font-semibold px-3 py-1.5 rounded-xl border transition ${dk ? "border-teal-600/40 text-teal-400 hover:bg-teal-900/20" : "border-teal-200 text-teal-600 hover:bg-teal-50"}`}
                        >
                            Mark all read
                        </button>
                    )}
                </div>

                {/* Tabs */}
                <div className={`flex gap-1 p-1 rounded-2xl mb-5 border ${dk ? "bg-gray-900 border-gray-800" : "bg-white border-gray-100 shadow-sm"}`}>
                    {TABS.map(t => (
                        <button
                            key={t.key}
                            onClick={() => setTab(t.key)}
                            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition flex items-center justify-center gap-1.5 ${tab === t.key
                                    ? dk
                                        ? "bg-teal-500/20 text-teal-400 border border-teal-500/30"
                                        : "bg-teal-500 text-white shadow-sm"
                                    : dk
                                        ? "text-gray-400 hover:text-white hover:bg-gray-800"
                                        : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                                }`}
                        >
                            <span>{t.icon}</span>
                            <span>{t.label}</span>
                        </button>
                    ))}
                </div>

                {/* List */}
                {loading ? (
                    <div className="space-y-2">
                        {[1, 2, 3, 4].map(n => (
                            <div key={n} className={`h-[72px] rounded-2xl animate-pulse ${dk ? "bg-gray-800" : "bg-gray-100"}`} />
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className={`text-center py-20 rounded-2xl border ${dk ? "bg-gray-900 border-gray-800" : "bg-white border-gray-100 shadow-sm"}`}>
                        <p className="text-5xl mb-3">🔕</p>
                        <p className={`font-semibold ${dk ? "text-gray-300" : "text-gray-700"}`}>No notifications yet</p>
                        <p className="text-xs text-gray-400 mt-1">You're all caught up!</p>
                    </div>
                ) : (
                    <AnimatePresence initial={false}>
                        <div className="space-y-2">
                            {filtered.map((item, idx) => {
                                const m = getMeta(item.type);
                                const isUnread = !item.read;

                                const isOfferResponse = item.type === "offer_accepted" || item.type === "offer_declined";
                                const isAcceptedOffer = item.type === "offer_accepted";

                                return (
                                    <motion.button
                                        key={item.id || item._id || idx}
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.025 }}
                                        exit={{ opacity: 0 }}
                                        onClick={() => handleClick(item)}
                                        className={`w-full text-left rounded-2xl border px-4 py-3.5 flex items-start gap-3 transition-all group ${isUnread
                                                ? dk
                                                    ? "bg-gray-800 border-gray-700 hover:border-teal-600/50"
                                                    : `${m.color} hover:shadow-md`
                                                : dk
                                                    ? "bg-gray-900/50 border-gray-800 opacity-50 hover:opacity-80"
                                                    : "bg-white border-gray-100 opacity-60 hover:opacity-100 hover:shadow-sm"
                                            }`}
                                    >
                                        {/* Icon tile */}
                                        <div className="relative flex-shrink-0">
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${isUnread
                                                    ? dk ? "bg-gray-700" : "bg-white shadow-sm"
                                                    : dk ? "bg-gray-800" : "bg-gray-100"
                                                }`}>
                                                {m.icon}
                                            </div>
                                            {isUnread && (
                                                <span className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 ${dk ? "border-gray-800" : "border-white"} ${m.dot}`} />
                                            )}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-2 mb-0.5">
                                                <p className={`text-sm font-semibold leading-snug ${dk ? "text-white" : "text-gray-900"}`}>
                                                    {item.title}
                                                </p>
                                                <span className={`text-[10px] whitespace-nowrap flex-shrink-0 mt-0.5 ${dk ? "text-gray-500" : "text-gray-400"}`}>
                                                    {timeAgo(item.created_at || item._ts)}
                                                </span>
                                            </div>
                                            <p className={`text-xs line-clamp-2 ${dk ? "text-gray-400" : "text-gray-500"}`}>
                                                {item.message}
                                            </p>
                                            {/* CTA pill for offer responses */}
                                            {isOfferResponse && (
                                                <span className={`inline-flex items-center gap-1 mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${isAcceptedOffer
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-gray-100 text-gray-600"
                                                    }`}>
                                                    {isAcceptedOffer ? "✓ Tap to checkout →" : "Tap to decide →"}
                                                </span>
                                            )}
                                        </div>

                                        {/* Chevron */}
                                        <span className={`text-lg flex-shrink-0 self-center transition-transform group-hover:translate-x-0.5 ${dk ? "text-gray-600" : "text-gray-300"}`}>›</span>
                                    </motion.button>
                                );
                            })}
                        </div>
                    </AnimatePresence>
                )}
            </div>
        </div>
    );
}