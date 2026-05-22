import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function Cart() {
  const navigate = useNavigate();
  const { cart, removeFromCart, moveToWishlist } = useAuth();
  const total = cart.reduce((sum, i) => sum + i.price, 0);

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar showBack />

      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Your Cart</h1>

        {cart.length === 0 ? (
          <motion.div className="text-center py-20 text-gray-400" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-5xl mb-4">🛒</p>
            <p className="text-lg font-medium text-gray-600 mb-2">Your cart is empty</p>
            <p className="text-sm mb-6">Browse listings and add items to your cart.</p>
            <button onClick={() => navigate("/home")} className="bg-teal-500 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-400 transition">
              Browse Listings
            </button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {cart.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.3 }}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-4"
                >
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {item.image_url ? (<img src={`http://127.0.0.1:8000${item.image_url}`} alt={item.title} className="w-full h-full object-cover" onError={(e) => { e.target.style.display = "none"; }} />) : (<span className="text-2xl text-gray-300">🖼️</span>)}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800 text-sm">{item.title}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">📍 {item.location} · {item.condition}</p>
                    <p className="text-teal-600 font-bold mt-1">₹{item.price.toLocaleString()}</p>
                  </div>
                  <div className="flex flex-col gap-2 items-end">
                    <button onClick={() => moveToWishlist(item.id)} className="text-xs text-indigo-500 hover:underline">
                      ♡ Wishlist
                    </button>
                    <button onClick={() => removeFromCart(item.id)} className="text-xs text-red-400 hover:underline">
                      Remove
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Summary */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex justify-between text-sm text-gray-500 mb-2">
                <span>Subtotal ({cart.length} items)</span>
                <span>₹{total.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-500 mb-4">
                <span>Platform Fee</span>
                <span className="text-green-600">Free</span>
              </div>
              <div className="flex justify-between font-bold text-gray-900 text-base border-t border-gray-100 pt-3">
                <span>Total</span>
                <span>₹{total.toLocaleString()}</span>
              </div>
              <button
                onClick={() => navigate("/checkout")}
                className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold text-sm transition shadow-md shadow-indigo-100"
              >
                Proceed to Checkout →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}