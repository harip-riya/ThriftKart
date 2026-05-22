import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";
import { toast } from "react-hot-toast";

export default function Profile() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user: currentUser, darkMode } = useAuth();
  const dk = darkMode;

  // Check if viewing someone else's profile via query params (?email=...)
  const params = new URLSearchParams(location.search);
  const viewEmail = params.get("email") || currentUser?.email; // FIX: was `currentprofileUser`
  const isOwnProfile = viewEmail === currentUser?.email;       // FIX: was `currentprofileUser`

  const [profileUser, setProfileUser] = useState(null);
  const [tab, setTab] = useState("listings");
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (viewEmail) {
      API.get(`/users/${viewEmail}`).then(res => {
        setProfileUser(res.data);
      }).catch(() => setProfileUser(currentUser));

      API.get(`/products/seller/${viewEmail}`).then(res => {
        setListings(res.data);
        setLoading(false);
      });
    }
  }, [viewEmail, currentUser]);

  const handleReport = async () => {
    if (!currentUser) { navigate("/login"); return; }
    if (!window.confirm(`Report ${profileUser?.name} as untrustworthy?`)) return;

    try {
      // Look up seller's MongoDB _id, then call the correct report endpoint
      const userRes = await API.get(`/admin/users`);
      const seller = userRes.data.find(u => u.email === viewEmail);
      if (!seller) { toast.error("Seller not found."); return; }
      const res = await API.post(`/admin/users/${seller._id}/report`);
      toast.success(res.data.msg || "Reported successfully");
      const updated = await API.get(`/users/${viewEmail}`);
      setProfileUser(updated.data);
    } catch {
      toast.error("Failed to report.");
    }
  };

  // FIX: all four were `profileprofileUser`
  const trustScore = profileUser?.trust_score || 0;
  const untrustyScore = profileUser?.untrusty_score || 0;
  const totalReviews = trustScore + untrustyScore;
  const trustPercentage = totalReviews > 0 ? Math.round((trustScore / totalReviews) * 100) : 0;

  // A user is a seller if they have any listings or a store_name set
  const isSeller = listings.length > 0 || !!profileUser?.store_name;

  // Tabs: buyers don't see the Reviews & Trust tab
  const tabs = [
    { id: "listings", label: `My Listings (${listings.length})` },
    ...(isSeller ? [{ id: "reviews", label: "Reviews & Trust" }] : []),
  ];

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${dk ? "bg-gray-900" : "bg-gray-50"}`}>
      <Navbar showBack />

      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>

          {/* Profile Card */}
          <div className={`rounded-3xl shadow-sm border p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-8 relative overflow-hidden ${dk ? "bg-gray-800/80 border-gray-700/50 backdrop-blur-xl" : "bg-white border-gray-100"}`}>

            {/* Background decoration */}
            <div className={`absolute top-0 right-0 w-64 h-64 rounded-full mix-blend-multiply filter blur-3xl opacity-20 -mr-20 -mt-20 ${dk ? "bg-teal-600 mix-blend-screen" : "bg-teal-200"}`} />

            <div className={`w-24 h-24 sm:w-32 sm:h-32 shrink-0 rounded-full border-4 shadow-lg flex items-center justify-center text-4xl font-bold overflow-hidden relative z-10 ${dk ? "bg-gray-700 border-gray-600 text-teal-400" : "bg-teal-50 border-white text-teal-600"}`}>
              {profileUser?.avatar_url ? (
                // FIX: was `user.avatar_url`
                <img src={`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}${profileUser.avatar_url}`} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                profileUser?.name?.[0]?.toUpperCase() || "U"
              )}
            </div>

            <div className="flex-1 text-center sm:text-left relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                <h2 className={`text-2xl font-bold ${dk ? "text-white" : "text-gray-900"}`}>
                  {profileUser?.store_name || profileUser?.name || "User"}
                </h2>
                {trustScore >= 3 && untrustyScore < 2 && (
                  <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-600 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider mx-auto sm:mx-0">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                    Verified Seller
                  </span>
                )}
              </div>

              {/* FIX: was `user.name` */}
              {profileUser?.store_name && profileUser?.name && (
                <p className={`text-sm mb-1 ${dk ? "text-gray-400" : "text-gray-500"}`}>
                  Managed by <span className="font-semibold">{profileUser.name}</span>
                </p>
              )}

              <div className={`flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs mt-2 ${dk ? "text-gray-400" : "text-gray-500"}`}>
                <span className="flex items-center gap-1">✉️ {profileUser?.email}</span>
                {/* FIX: was `user.location` */}
                {profileUser?.location && <span className="flex items-center gap-1">📍 {profileUser.location}</span>}
                <span className="flex items-center gap-1">🕒 Joined {profileUser?.created_at ? new Date(profileUser.created_at).getFullYear() : "2025"}</span>
              </div>

              {/* FIX: was `user.bio` */}
              {profileUser?.bio && (
                <p className={`text-sm mt-4 italic max-w-xl mx-auto sm:mx-0 ${dk ? "text-gray-300" : "text-gray-600"}`}>
                  "{profileUser.bio}"
                </p>
              )}
            </div>

            {isOwnProfile ? (
              <button
                onClick={() => navigate("/settings")}
                className={`absolute top-4 right-4 text-xs font-semibold px-4 py-2 rounded-xl transition z-20 shadow-sm ${dk ? "bg-gray-700 text-gray-200 hover:bg-gray-600" : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"}`}
              >
                Edit Profile
              </button>
            ) : (
              <button
                onClick={handleReport}
                className="absolute top-4 right-4 text-xs font-bold px-4 py-2 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500 hover:text-white transition z-20"
              >
                🚩 Report Seller
              </button>
            )}
          </div>

          {/* Tabs — Reviews & Trust only shown for sellers */}
          <div className="flex gap-2 mb-6 overflow-x-auto pb-2 scrollbar-hide">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`whitespace-nowrap px-5 py-2.5 rounded-xl text-sm font-semibold transition ${tab === t.id
                  ? "bg-teal-500 text-white shadow-md shadow-teal-500/20"
                  : dk ? "bg-gray-800 text-gray-400 border border-gray-700 hover:text-white" : "bg-white text-gray-500 border border-gray-200 hover:border-teal-300"
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {tab === "listings" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {loading ? (
                    <p className={`col-span-2 text-center py-10 ${dk ? "text-gray-500" : "text-gray-400"}`}>Loading listings...</p>
                  ) : listings.length === 0 ? (
                    <div className="col-span-2 text-center py-12">
                      <p className={`text-4xl mb-3 opacity-50 ${dk ? "text-gray-600" : "text-gray-300"}`}>📦</p>
                      <p className={`text-sm ${dk ? "text-gray-400" : "text-gray-500"}`}>No listings posted yet.</p>
                      {isOwnProfile && (
                        <button onClick={() => navigate("/sell")} className="mt-4 bg-teal-500 text-white px-6 py-2 rounded-xl text-sm font-semibold hover:bg-teal-400 transition">
                          Create a Listing
                        </button>
                      )}
                    </div>
                  ) : (
                    listings.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => navigate(`/product/${item.id}`)}
                        className={`rounded-2xl shadow-sm hover:shadow-md transition cursor-pointer overflow-hidden border ${dk ? "bg-gray-800 border-gray-700" : "bg-white border-gray-100"}`}
                      >
                        <div className={`h-40 flex items-center justify-center text-5xl overflow-hidden ${dk ? "bg-gray-700/50" : "bg-gradient-to-br from-gray-100 to-gray-200"}`}>
                          {item.image_url ? (
                            <img src={`${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}${item.image_url}`} className="w-full h-full object-cover" />
                          ) : "📦"}
                        </div>
                        <div className="p-4">
                          <div className="flex items-center justify-between">
                            <h3 className={`font-semibold text-sm truncate pr-2 ${dk ? "text-gray-200" : "text-gray-800"}`}>{item.title}</h3>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide shrink-0 ${item.status === "Sold" ? "bg-gray-100 text-gray-500" : "bg-teal-500/10 text-teal-500"}`}>
                              {item.status || "Active"}
                            </span>
                          </div>
                          <p className="text-teal-500 font-bold mt-1">₹{Number(item.price).toLocaleString()}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Reviews & Trust tab — only reachable by sellers */}
              {tab === "reviews" && isSeller && (
                <div className={`rounded-3xl p-8 border ${dk ? "bg-gray-800/50 border-gray-700" : "bg-white border-gray-100 shadow-sm"}`}>
                  <h3 className={`text-xl font-bold mb-6 ${dk ? "text-white" : "text-gray-900"}`}>Seller Trust Profile</h3>

                  {totalReviews === 0 ? (
                    <div className="text-center py-10">
                      <p className={`text-5xl mb-4 ${dk ? "text-gray-700" : "text-gray-200"}`}>⚖️</p>
                      <p className={`text-sm font-medium ${dk ? "text-gray-400" : "text-gray-500"}`}>No reviews or ratings yet.</p>
                      <p className={`text-xs mt-2 ${dk ? "text-gray-500" : "text-gray-400"}`}>Complete transactions to start building your trust score!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      <div className={`col-span-1 rounded-2xl p-6 flex flex-col items-center justify-center text-center ${dk ? "bg-gray-700/50" : "bg-gray-50"}`}>
                        <div className="relative w-24 h-24 mb-4">
                          <svg viewBox="0 0 36 36" className={`w-24 h-24 ${trustPercentage >= 80 ? "text-emerald-500" : trustPercentage >= 50 ? "text-yellow-500" : "text-red-500"}`}>
                            <path
                              className="text-gray-200 dark:text-gray-600"
                              strokeWidth="3" stroke="currentColor" fill="none"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                            <path
                              strokeWidth="3" strokeDasharray={`${trustPercentage}, 100`} stroke="currentColor" fill="none"
                              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                            />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center flex-col">
                            <span className={`text-2xl font-bold ${dk ? "text-white" : "text-gray-900"}`}>{trustPercentage}%</span>
                          </div>
                        </div>
                        <p className={`text-xs font-bold uppercase tracking-wider ${dk ? "text-gray-400" : "text-gray-500"}`}>Trusted Rating</p>
                      </div>

                      <div className="col-span-1 sm:col-span-2 flex flex-col justify-center gap-4">
                        <div className={`p-4 rounded-xl border flex items-center justify-between ${dk ? "bg-emerald-900/10 border-emerald-500/20" : "bg-emerald-50 border-emerald-100"}`}>
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">👍</span>
                            <div>
                              <p className={`font-bold ${dk ? "text-emerald-400" : "text-emerald-700"}`}>Trusted</p>
                              <p className={`text-xs ${dk ? "text-emerald-500/70" : "text-emerald-600/70"}`}>Buyers had a positive experience</p>
                            </div>
                          </div>
                          <span className={`text-2xl font-black ${dk ? "text-emerald-500" : "text-emerald-600"}`}>{trustScore}</span>
                        </div>

                        <div className={`p-4 rounded-xl border flex items-center justify-between ${dk ? "bg-rose-900/10 border-rose-500/20" : "bg-rose-50 border-rose-100"}`}>
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">👎</span>
                            <div>
                              <p className={`font-bold ${dk ? "text-rose-400" : "text-rose-700"}`}>Untrusty</p>
                              <p className={`text-xs ${dk ? "text-rose-500/70" : "text-rose-600/70"}`}>Reported issues or spam</p>
                            </div>
                          </div>
                          <span className={`text-2xl font-black ${dk ? "text-rose-500" : "text-rose-600"}`}>{untrustyScore}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}