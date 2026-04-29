import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";

const mockListings = [
  { id: 1, title: "iPhone 13 Pro", price: 52000, img: "📱", condition: "Good", location: "Mumbai", status: "Active", views: 142 },
  { id: 2, title: "iPad Air", price: 32000, img: "📟", condition: "Like New", location: "Bangalore", status: "Sold", views: 89 },
  { id: 5, title: "Canon EOS M50", price: 28000, img: "📷", condition: "Good", location: "Hyderabad", status: "Active", views: 67 },
];

const statusColors = {
  Active: "bg-green-50 text-green-600 border-green-100",
  Sold: "bg-gray-100 text-gray-500 border-gray-200",
  Paused: "bg-yellow-50 text-yellow-600 border-yellow-100",
};

export default function MyListings() {
  const navigate = useNavigate();
  const [listings, setListings] = useState(mockListings);

  const remove = (id) => setListings((prev) => prev.filter((l) => l.id !== id));

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar showBack />

      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">My Listings</h1>
          <button
            onClick={() => navigate("/sell")}
            className="bg-teal-500 hover:bg-teal-400 text-white px-4 py-2 rounded-xl text-sm font-semibold transition"
          >
            + New Listing
          </button>
        </div>

        {listings.length === 0 ? (
          <motion.div className="text-center py-20 text-gray-400" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-5xl mb-4">📦</p>
            <p className="text-lg font-medium text-gray-600 mb-2">No listings yet</p>
            <p className="text-sm mb-6">Start selling your electronics today.</p>
            <button onClick={() => navigate("/sell")} className="bg-teal-500 text-white px-6 py-3 rounded-xl font-semibold hover:bg-teal-400 transition">
              Post a Listing
            </button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {listings.map((item, i) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 40 }}
                  transition={{ delay: i * 0.07 }}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-4"
                >
                  <div
                    className="w-16 h-16 rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-3xl shrink-0 cursor-pointer"
                    onClick={() => navigate(`/product/${item.id}`)}
                  >
                    {item.img}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-800 text-sm">{item.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${statusColors[item.status]}`}>
                        {item.status}
                      </span>
                    </div>
                    <p className="text-teal-600 font-bold">₹{item.price.toLocaleString()}</p>
                    <p className="text-xs text-gray-400 mt-0.5">📍 {item.location} · 👁 {item.views} views</p>
                  </div>
                  <div className="flex flex-col gap-2 items-end">
                    <button
                      onClick={() => navigate("/sell")}
                      className="text-xs text-indigo-500 border border-indigo-200 px-3 py-1 rounded-lg hover:bg-indigo-50 transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => remove(item.id)}
                      className="text-xs text-red-400 border border-red-200 px-3 py-1 rounded-lg hover:bg-red-50 transition"
                    >
                      Delete
                    </button>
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
