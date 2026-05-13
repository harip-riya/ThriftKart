import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";

export default function Profile() {
  const navigate = useNavigate();
  const { user, wishlist } = useAuth();
  const [tab, setTab] = useState("listings");
  const [listings, setListings] = useState([]);

  useEffect(() => {
    if (user?.email) {
      API.get(`/products/seller/${user.email}`).then(res => setListings(res.data));
    }
  }, [user]);

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Navbar showBack />

      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>

          {/* Profile Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex items-center gap-5 mb-6">
            <div className="w-16 h-16 rounded-full bg-teal-100 flex items-center justify-center text-teal-600 text-2xl font-bold">
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-gray-800">{user?.name || "User"}</h2>
              <p className="text-sm text-gray-400">{user?.email || "—"}</p>
              <p className="text-sm text-gray-400 capitalize">
                🏷️ {user?.role || "buyer"}
                <span className="text-teal-500 text-xs ml-2">✓ Verified</span>
              </p>
            </div>
            <button
              onClick={() => navigate("/settings")}
              className="text-sm text-teal-600 border border-teal-200 px-4 py-2 rounded-xl hover:bg-teal-50 transition"
            >
              Edit Profile
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            {["listings", "saved"].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-5 py-2 rounded-xl text-sm font-medium transition ${tab === t ? "bg-teal-500 text-white" : "bg-white text-gray-500 border border-gray-200 hover:border-teal-300"
                  }`}
              >
                {t === "listings" ? `My Listings (${listings.length})` : `Saved Items (${wishlist.length})`}
              </button>
            ))}
          </div>

          {/* Content */}
          {tab === "listings" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {listings.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/product/${item.id}`)}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition cursor-pointer overflow-hidden"
                >
                  <div className="bg-gradient-to-br from-gray-100 to-gray-200 h-36 flex items-center justify-center text-5xl overflow-hidden">
                    {item.image_url ? (
                      <img
                        src={`http://127.0.0.1:8000${item.image_url}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      "📦"
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-800 text-sm">{item.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${item.status === "Sold" ? "bg-gray-100 text-gray-400" : "bg-teal-50 text-teal-600"}`}>
                        {item.status}
                      </span>
                    </div>
                    <p className="text-teal-600 font-bold mt-1">
                      ₹{Number(item.price).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "saved" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {wishlist.length === 0 ? (
                <div className="col-span-2 text-center py-12 text-gray-400">
                  <p className="text-4xl mb-3">♡</p>
                  <p className="text-sm">No saved items yet.</p>
                  <button onClick={() => navigate("/home")} className="mt-4 text-teal-600 text-sm hover:underline">
                    Browse listings
                  </button>
                </div>
              ) : (
                wishlist.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition cursor-pointer overflow-hidden"
                  >
                    <div className="bg-gradient-to-br from-gray-100 to-gray-200 h-36 flex items-center justify-center text-5xl">
                      {item.img}
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-800 text-sm">{item.title}</h3>
                      <p className="text-teal-600 font-bold mt-1">₹{item.price.toLocaleString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
