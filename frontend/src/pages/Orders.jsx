import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-hot-toast";

/* ── Status pill colours ── */
const statusStyle = {
  placed: "bg-blue-50   text-blue-600   border-blue-100",
  shipped: "bg-yellow-50 text-yellow-600 border-yellow-100",
  delivered: "bg-green-50  text-green-600  border-green-100",
};

/* ── Star picker ── */
function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          onMouseEnter={() => setHovered(s)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(s)}
          className={`text-2xl transition-transform hover:scale-110 ${s <= (hovered || value) ? "text-yellow-400" : "text-gray-200"
            }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

/* ── Review form (unlocked only after delivery) ── */
function ReviewForm({ order, onDone }) {
  const { submitReview } = useAuth();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [trustVote, setTrustVote] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!rating) { toast.error("Please give a star rating"); return; }
    if (!text.trim()) { toast.error("Please write a short review"); return; }
    if (trustVote === null) { toast.error("Please mark the seller as Trustworthy or Untrustworthy"); return; }

    setLoading(true);
    try {
      await submitReview(order._id, { rating, review_text: text, is_trustworthy: trustVote });
      toast.success("Review submitted! Thank you 🎉");
      onDone();
    } catch {
      toast.error("Failed to submit review. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="mt-4 p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-4"
    >
      <p className="text-sm font-bold text-gray-700">Rate this seller</p>

      <div>
        <p className="text-xs text-gray-500 mb-1">Overall rating <span className="text-red-400">*</span></p>
        <StarPicker value={rating} onChange={setRating} />
      </div>

      <div>
        <p className="text-xs text-gray-500 mb-2">Was this seller trustworthy? <span className="text-red-400">*</span></p>
        <div className="flex gap-3">
          {[
            { val: true, label: "👍 Trustworthy", active: "bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-100" },
            { val: false, label: "👎 Untrustworthy", active: "bg-rose-500 text-white border-rose-500 shadow-md shadow-rose-100" },
          ].map(({ val, label, active }) => (
            <button
              key={String(val)}
              type="button"
              onClick={() => setTrustVote(val)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-semibold transition ${trustVote === val ? active : "border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs text-gray-500 mb-1">Your review <span className="text-red-400">*</span></p>
        <textarea
          rows={3}
          placeholder="Share your experience with this seller..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none"
        />
      </div>

      <button
        onClick={submit}
        disabled={loading}
        className="w-full bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-white py-2.5 rounded-xl text-sm font-semibold transition"
      >
        {loading ? "Submitting..." : "Submit Review"}
      </button>
    </motion.div>
  );
}

/* ── Seller checklist card ── */
function SellerOrderCard({ order }) {
  const { sellerUpdateOrder } = useAuth();
  const locked = order.status === "shipped" || order.status === "delivered";

  const toggle = (field, current) => {
    if (locked) return;
    sellerUpdateOrder(order._id, field, !current);
    if (field === "order_sent" && !current && order.payment_received)
      toast.success("Both confirmed — order marked as Shipped! 🚚");
    if (field === "payment_received" && !current && order.order_sent)
      toast.success("Both confirmed — order marked as Shipped! 🚚");
  };

  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Seller checklist</p>

      {[
        {
          field: "order_sent",
          checked: order.order_sent,
          icon: "📦",
          label: "Order Sent",
          sub: "Mark once you've dispatched the item",
          accent: "yellow",
        },
        {
          field: "payment_received",
          checked: order.payment_received,
          icon: "💳",
          label: "Payment Received",
          sub: "Confirm once payment is in your account",
          accent: "emerald",
        },
      ].map(({ field, checked, icon, label, sub, accent }) => (
        <label
          key={field}
          onClick={() => toggle(field, checked)}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition select-none ${locked
            ? "opacity-60 cursor-not-allowed bg-gray-50 border-gray-100"
            : checked
              ? `bg-${accent}-50 border-${accent}-200`
              : `bg-gray-50 border-gray-200 hover:border-${accent}-200`
            }`}
        >
          <div
            className={`w-5 h-5 rounded border-2 flex items-center justify-center transition ${checked ? `bg-${accent}-500 border-${accent}-500` : "border-gray-300 bg-white"
              }`}
          >
            {checked && <span className="text-white text-xs font-bold">✓</span>}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-700">{icon} {label}</p>
            <p className="text-xs text-gray-400">{sub}</p>
          </div>
          {checked && <span className={`text-${accent}-600 text-xs font-bold`}>✓ Done</span>}
        </label>
      ))}

      {order.order_sent && order.payment_received && order.status === "placed" && (
        <p className="text-xs text-center text-teal-600 font-medium py-1 animate-pulse">
          ⏳ Updating status to Shipped...
        </p>
      )}
      {order.status === "shipped" && (
        <p className="text-xs text-center text-yellow-600 font-semibold py-1">
          🚚 Shipped — waiting for buyer to confirm receipt
        </p>
      )}
      {order.status === "delivered" && (
        <p className="text-xs text-center text-green-600 font-semibold py-1">
          ✅ Delivered — order complete
        </p>
      )}
    </div>
  );
}

/* ── Buyer action card ── */
function BuyerOrderCard({ order, reviewingId, setReviewingId }) {
  const { buyerConfirmReceived } = useAuth();
  const [marking, setMarking] = useState(false);

  const handleReceived = async () => {
    setMarking(true);
    try {
      await buyerConfirmReceived(order._id);
      toast.success("Order marked as Received! You can now leave a review ⭐");
    } catch {
      toast.error("Failed to confirm receipt. Please try again.");
    } finally {
      setMarking(false);
    }
  };

  return (
    <div className="mt-3 space-y-3">
      {/* "Order Received" checkbox — visible once shipped */}
      {(order.status === "shipped" || order.status === "delivered") && (
        <label
          onClick={!order.order_received && !marking ? handleReceived : undefined}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition select-none ${order.order_received
            ? "bg-emerald-50 border-emerald-200"
            : "bg-blue-50 border-blue-200 hover:border-emerald-300"
            } ${order.order_received || marking ? "cursor-default" : ""}`}
        >
          <div
            className={`w-5 h-5 rounded border-2 flex items-center justify-center transition ${order.order_received ? "bg-emerald-500 border-emerald-500" : "border-gray-300 bg-white"
              }`}
          >
            {marking ? (
              <span className="w-3 h-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            ) : (
              order.order_received && <span className="text-white text-xs font-bold">✓</span>
            )}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-700">✅ Order Received</p>
            <p className="text-xs text-gray-400">
              {order.order_received
                ? "You've confirmed receipt — review unlocked!"
                : "Check this once you've received the item"}
            </p>
          </div>
          {order.order_received && (
            <span className="ml-auto text-emerald-600 text-xs font-bold">✓ Done</span>
          )}
        </label>
      )}

      {/* Review button */}
      {order.status === "delivered" && !order.reviewed && (
        <button
          onClick={() => setReviewingId(reviewingId === order._id ? null : order._id)}
          className="w-full border border-teal-300 text-teal-600 hover:bg-teal-50 py-2.5 rounded-xl text-sm font-semibold transition"
        >
          {reviewingId === order._id ? "✕ Cancel Review" : "⭐ Leave a Review"}
        </button>
      )}

      {/* Reviewed state */}
      {order.status === "delivered" && order.reviewed && (
        <div className="text-center py-2 space-y-1">
          <p className="text-xs text-gray-400 font-medium">✅ Review submitted — thank you!</p>
          <div className="flex justify-center gap-0.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <span
                key={s}
                className={`text-lg ${s <= (order.review?.rating || 0) ? "text-yellow-400" : "text-gray-200"}`}
              >
                ★
              </span>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {reviewingId === order._id && (
          <ReviewForm order={order} onDone={() => setReviewingId(null)} />
        )}
      </AnimatePresence>

      {/* Placed — waiting for seller */}
      {order.status === "placed" && (
        <p className="text-xs text-center text-blue-500 font-medium py-1">
          ⏳ Waiting for seller to dispatch &amp; confirm payment
        </p>
      )}
    </div>
  );
}

/* ── Main Orders page ── */
export default function Orders() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, myPurchases, mySales } = useAuth();

  // If navigated from a notification, honour the requested tab
  const initialTab = location.state?.tab === "selling" ? "selling" : "buying";
  const [tab, setTab] = useState(initialTab);
  const [reviewingId, setReviewingId] = useState(null);

  // Fix: navigate inside useEffect, not during render
  useEffect(() => {
    if (!user) navigate("/login");
  }, [user, navigate]);

  if (!user) return null;

  const displayOrders = tab === "buying" ? myPurchases(user.email) : mySales(user.email);

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar showBack />
      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Orders</h1>

        {/* Tab switcher */}
        <div className="flex gap-2 mb-6">
          {[
            { id: "buying", label: "🛒 My Purchases" },
            { id: "selling", label: "📦 My Sales" },
          ].map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition ${tab === id
                ? "bg-teal-500 text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
            >
              {label}
            </button>
          ))}
        </div>

        {displayOrders.length === 0 ? (
          <motion.div
            className="text-center py-20 text-gray-400"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <p className="text-5xl mb-4">📦</p>
            <p className="text-lg font-medium text-gray-600 mb-2">
              {tab === "buying" ? "No purchases yet" : "No sales yet"}
            </p>
            <p className="text-sm mb-6">
              {tab === "buying"
                ? "Your placed orders will appear here."
                : "Orders from buyers will appear here."}
            </p>
            {tab === "buying" && (
              <button
                onClick={() => navigate("/home")}
                className="bg-teal-500 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-400 transition"
              >
                Browse Listings
              </button>
            )}
          </motion.div>
        ) : (
          <div className="space-y-4">
            {displayOrders.map((order, i) => (
              <motion.div
                key={order._id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
              >
                {/* Order header */}
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-bold text-gray-800 text-sm">{order.product_title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(order.created_at).toLocaleDateString("en-IN")} · {order.method?.toUpperCase()}
                    </p>
                    {tab === "buying" && (
                      <p className="text-xs text-gray-400 mt-0.5">Seller: {order.seller_name}</p>
                    )}
                    {tab === "selling" && (
                      <p className="text-xs text-gray-400 mt-0.5">Buyer: {order.buyer_email}</p>
                    )}
                  </div>
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full border capitalize whitespace-nowrap ${statusStyle[order.status] || statusStyle.placed
                      }`}
                  >
                    {order.status}
                  </span>
                </div>

                <p className="text-sm font-bold text-teal-600 mb-1">
                  ₹{Number(order.amount).toLocaleString()}
                </p>
                <p className="text-xs text-gray-300 mb-2">
                  #{order._id.slice(-10).toUpperCase()}
                </p>

                <button
                  onClick={() => navigate(`/product/${order.product_id}`)}
                  className="text-xs text-indigo-500 border border-indigo-100 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition mb-3"
                >
                  🔗 View Product
                </button>

                {tab === "selling" && <SellerOrderCard order={order} />}
                {tab === "buying" && (
                  <BuyerOrderCard
                    order={order}
                    reviewingId={reviewingId}
                    setReviewingId={setReviewingId}
                  />
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}