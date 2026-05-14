import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-hot-toast";

export default function Payment() {
  const navigate = useNavigate();
  const { cart = [], placeOrder } = useAuth();
  const safeCart = cart || [];
  const total = safeCart.reduce((sum, i) => sum + Number(i.price), 0);
  const [method, setMethod] = useState("upi");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);

  const handlePay = async () => {
    if (safeCart.length === 0) return;
    setLoading(true);

    // Keep the 1.6s "processing" feel, but properly await the async placeOrder
    await new Promise((res) => setTimeout(res, 1600));

    try {
      const placed = await placeOrder(safeCart, total, method);
      setOrder(placed);
    } catch (err) {
      console.error(err);
      toast.error("Failed to place order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ── Success Screen ── */
  if (order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center font-sans px-4">
        <motion.div
          className="text-center max-w-sm w-full"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
        >
          <motion.div
            className="w-24 h-24 rounded-full bg-green-100 flex items-center justify-center text-5xl mx-auto mb-6"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
          >
            ✅
          </motion.div>

          <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Placed!</h2>
          <p className="text-gray-500 text-sm mb-2">Your order has been confirmed successfully.</p>
          <p className="text-xs text-gray-400 mb-6">The seller will contact you shortly.</p>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 text-left space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Order ID</span>
              <span className="font-semibold text-gray-800">#{order.id}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Payment</span>
              <span className="font-semibold text-green-600 uppercase">{order.method}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Amount</span>
              <span className="font-semibold text-gray-800">₹{order.total?.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Status</span>
              <span className="font-semibold text-teal-600">{order.status}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigate("/orders")}
              className="flex-1 border border-gray-200 text-gray-700 py-3 rounded-xl font-semibold text-sm hover:bg-gray-50 transition"
            >
              My Orders
            </button>
            <button
              onClick={() => navigate("/home")}
              className="flex-1 bg-teal-500 hover:bg-teal-400 text-white py-3 rounded-xl font-semibold text-sm transition"
            >
              Back to Home
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  /* ── Payment Form ── */
  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar showBack />

      <div className="max-w-md mx-auto px-6 pt-24 pb-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Payment</h1>
          <p className="text-gray-500 text-sm mb-8">Choose your payment method</p>

          {/* Order items */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 space-y-3">
            {safeCart.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <span className="text-2xl">{item.img || "📦"}</span>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 text-sm">{item.title}</p>
                  <p className="text-xs text-gray-400">{item.condition} · {item.location}</p>
                </div>
                <p className="font-bold text-teal-600 text-sm">₹{Number(item.price).toLocaleString()}</p>
              </div>
            ))}
          </div>

          {/* Payment Methods */}
          <div className="space-y-3 mb-6">
            {[
              { id: "upi", label: "UPI", icon: "💳", desc: "Google Pay, PhonePe, Paytm" },
              { id: "card", label: "Credit / Debit Card", icon: "🏦", desc: "Visa, Mastercard, RuPay" },
              { id: "cod", label: "Cash on Delivery", icon: "💵", desc: "Pay when you receive the item" },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setMethod(m.id)}
                className={`w-full flex items-center gap-4 p-4 rounded-2xl border transition text-left ${method === m.id
                    ? "border-teal-400 bg-teal-50"
                    : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
              >
                <span className="text-2xl">{m.icon}</span>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 text-sm">{m.label}</p>
                  <p className="text-xs text-gray-400">{m.desc}</p>
                </div>
                <div className={`w-4 h-4 rounded-full border-2 transition ${method === m.id ? "border-teal-500 bg-teal-500" : "border-gray-300"
                  }`} />
              </button>
            ))}
          </div>

          {/* Conditional input fields */}
          <AnimatePresence mode="wait">
            {method === "upi" && (
              <motion.div key="upi" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mb-6">
                <input
                  placeholder="Enter UPI ID (e.g. name@upi)"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition"
                />
              </motion.div>
            )}
            {method === "card" && (
              <motion.div key="card" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mb-6 space-y-3">
                <input placeholder="Card Number" className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition" />
                <div className="grid grid-cols-2 gap-3">
                  <input placeholder="MM / YY" className="px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition" />
                  <input placeholder="CVV" className="px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 transition" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Total summary */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4">
            <div className="flex justify-between text-sm text-gray-500 mb-2">
              <span>Subtotal</span><span>₹{total.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-500 mb-3">
              <span>Platform Fee</span><span className="text-green-600">Free</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900 border-t border-gray-100 pt-3">
              <span>Total</span><span>₹{total.toLocaleString()}</span>
            </div>
          </div>

          <button
            onClick={handlePay}
            disabled={loading || safeCart.length === 0}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-indigo-100 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              `Pay ₹${total.toLocaleString()}`
            )}
          </button>

          <p className="text-center text-xs text-gray-400 mt-4">🔒 Secure & encrypted payment</p>
        </motion.div>
      </div>
    </div>
  );
}