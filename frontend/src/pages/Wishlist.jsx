import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

const BASE_URL = "http://127.0.0.1:8000";

export default function Wishlist() {
  const navigate = useNavigate();
  const { wishlist, removeFromWishlist, addToCart } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar showBack />

      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Wishlist</h1>

        {wishlist.length === 0 ? (
          <motion.div className="text-center py-20 text-gray-400" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-5xl mb-4">♡</p>
            <p className="text-lg font-medium text-gray-600 mb-2">Your wishlist is empty</p>
            <p className="text-sm mb-6">Save items you love and come back to them later.</p>
            <button onClick={() => navigate("/home")} className="bg-teal-500 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-400 transition">
              Browse Listings
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AnimatePresence>
              {wishlist.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
                >
                  <div
                    className="bg-gradient-to-br from-gray-100 to-gray-200 h-40 cursor-pointer overflow-hidden"
                    onClick={() => navigate(`/product/${item.id}`)}
                  >
                    {item.image_url ? (
                      <img
                        src={`${BASE_URL}${item.image_url}`}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        onError={(e) => { e.target.style.display = "none"; }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl text-gray-300">🖼️</div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-800 text-sm mb-1">{item.title}</h3>
                    <p className="text-teal-600 font-bold">₹{item.price.toLocaleString()}</p>
                    <p className="text-xs text-gray-400 mt-1">📍 {item.location} · {item.condition}</p>
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => { addToCart(item); navigate("/cart"); }}
                        className="flex-1 bg-teal-500 hover:bg-teal-400 text-white py-2 rounded-xl text-xs font-semibold transition"
                      >
                        Add to Cart
                      </button>
                      <button
                        onClick={() => removeFromWishlist(item.id)}
                        className="px-3 py-2 rounded-xl border border-gray-200 hover:border-red-300 hover:text-red-400 text-gray-400 transition"
                      >
                        ♥
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}