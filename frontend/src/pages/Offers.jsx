import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

const statusColors = {
  Pending: "bg-yellow-50 text-yellow-600 border-yellow-200",
  Accepted: "bg-green-50 text-green-600 border-green-200",
  Declined: "bg-red-50 text-red-500 border-red-200",
};

export default function Offers() {
  const navigate = useNavigate();
  const { offers, respondOffer, user, darkMode } = useAuth();
  const dk = darkMode;

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${dk ? "bg-gray-900" : "bg-gray-50"}`}>
      <Navbar showBack />

      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">
        <h1 className={`text-2xl font-bold mb-6 ${dk ? "text-white" : "text-gray-900"}`}>My Offers</h1>

        {offers.length === 0 ? (
          <motion.div className="text-center py-20 text-gray-400" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-5xl mb-4">💰</p>
            <p className={`text-lg font-medium mb-2 ${dk ? "text-gray-300" : "text-gray-600"}`}>No offers yet</p>
            <p className="text-sm mb-6">Offers you make or receive will appear here.</p>
            <button onClick={() => navigate("/home")} className="bg-teal-500 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-400 transition">
              Browse Listings
            </button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {offers.map((offer, i) => (
              <motion.div key={offer.id}
                initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                className={`rounded-2xl border shadow-sm p-5 ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className={`font-semibold text-sm ${dk ? "text-white" : "text-gray-800"}`}>{offer.productTitle}</p>
                    <p className="text-xs text-gray-400 mt-0.5">By {offer.buyerName} · {offer.date}</p>
                  </div>
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${statusColors[offer.status]}`}>
                    {offer.status}
                  </span>
                </div>

                <p className="text-2xl font-bold text-indigo-500 mb-3">₹{offer.amount.toLocaleString()}</p>

                {offer.status === "Pending" && user?.role === "seller" && (
                  <div className="flex gap-3">
                    <button onClick={() => respondOffer(offer.id, "Accepted")}
                      className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-xl text-sm font-semibold transition">
                      ✓ Accept
                    </button>
                    <button onClick={() => respondOffer(offer.id, "Declined")}
                      className="flex-1 border border-red-200 text-red-500 hover:bg-red-50 py-2 rounded-xl text-sm font-semibold transition">
                      ✕ Decline
                    </button>
                  </div>
                )}

                {offer.status === "Accepted" && (
                  <button onClick={() => navigate("/checkout")}
                    className="w-full bg-teal-500 hover:bg-teal-400 text-white py-2 rounded-xl text-sm font-semibold transition">
                    Proceed to Checkout
                  </button>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
